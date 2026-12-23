-- Separate encrypted attendance records for the 2026 MBC Drama Awards.
alter table public.attendee_rounds drop constraint attendee_rounds_program_check;
alter table public.attendee_rounds add constraint attendee_rounds_program_check
  check (program in ('music_core','fans_pick','annual_m_pick','drama_awards'));
alter table public.attendee_rate_buckets drop constraint attendee_rate_buckets_program_check;
alter table public.attendee_rate_buckets add constraint attendee_rate_buckets_program_check
  check (program in ('music_core','fans_pick','annual_m_pick','drama_awards'));

create table public.drama_awards_winners (
  id uuid primary key default gen_random_uuid(),
  identity_hash text not null check (identity_hash ~ '^[0-9a-f]{64}$'),
  email_hash text not null check (email_hash ~ '^[0-9a-f]{64}$'),
  nickname_hash text not null check (nickname_hash ~ '^[0-9a-f]{64}$'),
  event_date date not null,
  submitted boolean not null default false,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  round_id uuid not null references public.attendee_rounds(id) on delete restrict,
  selection_type text not null default 'primary' check (selection_type in ('primary','reserve'))
);
create unique index drama_awards_winners_round_identity_uq on public.drama_awards_winners(round_id, identity_hash);
create index drama_awards_winners_lookup_idx on public.drama_awards_winners(identity_hash,email_hash,nickname_hash,event_date);

create table public.drama_awards_winner_directory (
  winner_id uuid primary key references public.drama_awards_winners(id) on delete cascade,
  email text,
  nickname text,
  created_at timestamptz not null default now(),
  pii_box text not null,
  constraint drama_awards_directory_encrypted check (email is null and nickname is null and pii_box like 'pii:v1:%')
);

create table public.drama_awards_attendees (
  id uuid primary key default gen_random_uuid(),
  winner_id uuid not null unique references public.drama_awards_winners(id) on delete cascade,
  account_email text,
  muniverse_nickname text,
  name text,
  nationality text,
  birth_date date,
  phone text,
  x_account text,
  contact_email text,
  event_date date not null,
  consent_version text not null,
  consented_at timestamptz not null,
  created_at timestamptz not null default now(),
  pii_box text not null,
  constraint drama_awards_attendees_encrypted check (
    account_email is null and muniverse_nickname is null and name is null and
    nationality is null and birth_date is null and phone is null and
    x_account is null and contact_email is null and pii_box like 'pii:v1:%'
  )
);

-- Retained for the existing administrator session invalidation contract.
-- Public verification uses a short-lived signed token and does not create these rows.
create table public.drama_awards_verification_sessions (
  id uuid primary key default gen_random_uuid(),
  winner_id uuid not null references public.drama_awards_winners(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  used boolean not null default false,
  ip_hash text,
  user_agent_hash text,
  consent_version text not null,
  consented_at timestamptz not null,
  created_at timestamptz not null default now(),
  account_email text,
  muniverse_nickname text,
  pii_box text,
  constraint drama_awards_sessions_encrypted check (
    account_email is null and muniverse_nickname is null and
    (pii_box is null or pii_box like 'pii:v1:%')
  )
);
create index drama_awards_sessions_winner_open_idx on public.drama_awards_verification_sessions(winner_id,used,expires_at desc);

create table public.drama_awards_runtime_config (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

create table public.drama_awards_audit_log (
  id bigint generated always as identity primary key,
  event text not null,
  winner_id uuid,
  ip_hash text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.drama_awards_winners enable row level security;
alter table public.drama_awards_winner_directory enable row level security;
alter table public.drama_awards_attendees enable row level security;
alter table public.drama_awards_verification_sessions enable row level security;
alter table public.drama_awards_runtime_config enable row level security;
alter table public.drama_awards_audit_log enable row level security;

revoke all on public.drama_awards_winners, public.drama_awards_winner_directory,
  public.drama_awards_attendees, public.drama_awards_verification_sessions,
  public.drama_awards_runtime_config, public.drama_awards_audit_log
  from public, anon, authenticated;
grant all on public.drama_awards_winners, public.drama_awards_winner_directory,
  public.drama_awards_attendees, public.drama_awards_verification_sessions,
  public.drama_awards_runtime_config, public.drama_awards_audit_log
  to service_role;

create trigger attendee_round_winner_guard before insert or update on public.drama_awards_winners
  for each row execute function public.attendee_round_winner_guard('drama_awards');
create trigger attendee_round_registration_guard before insert on public.drama_awards_attendees
  for each row execute function public.attendee_round_registration_guard('drama_awards');
create trigger attendee_round_registration_guard before insert on public.drama_awards_verification_sessions
  for each row execute function public.attendee_round_registration_guard('drama_awards');
create trigger zz_encrypt_personal_data before insert or update on public.drama_awards_winner_directory
  for each row execute function attendee_privacy.encrypt_row('["email","nickname"]');
create trigger zz_encrypt_personal_data before insert or update on public.drama_awards_attendees
  for each row execute function attendee_privacy.encrypt_row('["account_email","muniverse_nickname","name","nationality","birth_date","phone","x_account","contact_email"]');
create trigger zz_encrypt_personal_data before insert or update on public.drama_awards_verification_sessions
  for each row execute function attendee_privacy.encrypt_row('["account_email","muniverse_nickname"]');

CREATE OR REPLACE FUNCTION public.attendee_check_winner(p_program text, p_identity_hash text, p_email_hash text, p_nickname_hash text, p_rate_identity text, p_rate_fingerprint text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  r public.attendee_rounds;
  o timestamptz;
  cl timestamptz;
  d date;
  v_id uuid;
  v_submitted boolean;
  v_selection_type text='primary';
  v_bucket timestamptz;
  n_identity integer;
  n_fingerprint integer;
  v_email_exists boolean := false;
  v_nickname_exists boolean := false;
begin
  if p_program not in ('music_core','fans_pick','annual_m_pick','drama_awards') then return jsonb_build_object('ok',false,'code','INVALID_PROGRAM'); end if;
  select * into r from public.attendee_rounds where program=p_program and is_public and not archived limit 1;
  if not found then return jsonb_build_object('ok',false,'code','UNAVAILABLE'); end if;
  begin perform public.attendee_round_check_config(r.config,true); exception when others then return jsonb_build_object('ok',false,'code','UNAVAILABLE'); end;
  o=(r.config->>'registration_open_at')::timestamptz;
  cl=(r.config->>'registration_close_at')::timestamptz;
  if r.config->>'registration_paused'='true' then return jsonb_build_object('ok',false,'code','PAUSED'); end if;
  if clock_timestamp()>=cl then return jsonb_build_object('ok',false,'code','CLOSED'); end if;
  if r.config->>'test_mode'<>'true' and clock_timestamp()<o then return jsonb_build_object('ok',false,'code','NOT_OPEN'); end if;
  d=case when r.config->>'event_date_tba'='true' then date '2099-12-31' else (r.config->>'event_date')::date end;

  if p_program='music_core' then
    select id,submitted,selection_type into v_id,v_submitted,v_selection_type from public.music_core_winners
     where round_id=r.id and identity_hash=p_identity_hash and email_hash=p_email_hash and nickname_hash=p_nickname_hash limit 1;
    if v_id is null then
      select exists(select 1 from public.music_core_winners where round_id=r.id and email_hash=p_email_hash) into v_email_exists;
      select exists(select 1 from public.music_core_winners where round_id=r.id and nickname_hash=p_nickname_hash) into v_nickname_exists;
    end if;
  elsif p_program='annual_m_pick' then
    select id,submitted,selection_type into v_id,v_submitted,v_selection_type from public.annual_m_pick_winners
     where round_id=r.id and identity_hash=p_identity_hash and email_hash=p_email_hash and nickname_hash=p_nickname_hash limit 1;
    if v_id is null then
      select exists(select 1 from public.annual_m_pick_winners where round_id=r.id and email_hash=p_email_hash) into v_email_exists;
      select exists(select 1 from public.annual_m_pick_winners where round_id=r.id and nickname_hash=p_nickname_hash) into v_nickname_exists;
    end if;
  elsif p_program='drama_awards' then
    select id,submitted,selection_type into v_id,v_submitted,v_selection_type from public.drama_awards_winners
     where round_id=r.id and identity_hash=p_identity_hash and email_hash=p_email_hash and nickname_hash=p_nickname_hash limit 1;
    if v_id is null then
      select exists(select 1 from public.drama_awards_winners where round_id=r.id and email_hash=p_email_hash) into v_email_exists;
      select exists(select 1 from public.drama_awards_winners where round_id=r.id and nickname_hash=p_nickname_hash) into v_nickname_exists;
    end if;
  else
    select id,submitted,selection_type into v_id,v_submitted,v_selection_type from public.cover_pick_winners
     where round_id=r.id and identity_hash=p_identity_hash limit 1;
  end if;

  if v_id is null then
    v_bucket=to_timestamp(floor(extract(epoch from clock_timestamp())/600)*600);
    insert into public.attendee_rate_buckets(program,action,rate_key,bucket_start,attempts,updated_at)
    values(p_program,'verify','i:'||p_rate_identity,v_bucket,1,clock_timestamp())
    on conflict(program,action,rate_key,bucket_start) do update set attempts=public.attendee_rate_buckets.attempts+1,updated_at=excluded.updated_at
    returning attempts into n_identity;
    insert into public.attendee_rate_buckets(program,action,rate_key,bucket_start,attempts,updated_at)
    values(p_program,'verify','f:'||p_rate_fingerprint,v_bucket,1,clock_timestamp())
    on conflict(program,action,rate_key,bucket_start) do update set attempts=public.attendee_rate_buckets.attempts+1,updated_at=excluded.updated_at
    returning attempts into n_fingerprint;
    if n_identity>12 or n_fingerprint>100 then return jsonb_build_object('ok',false,'code','TOO_MANY_ATTEMPTS'); end if;
    if p_program in ('music_core','annual_m_pick','drama_awards') then
      if v_email_exists or v_nickname_exists then
        return jsonb_build_object('ok',false,'code','WINNER_PARTIAL_MISMATCH');
      end if;
      return jsonb_build_object('ok',false,'code','WINNER_NOT_LISTED');
    end if;
    return jsonb_build_object('ok',false,'code','IDENTITY_MISMATCH');
  end if;

  if v_submitted then return jsonb_build_object('ok',false,'code','ALREADY_SUBMITTED','selection_type',v_selection_type); end if;
  return jsonb_build_object('ok',true,'selection_type',v_selection_type,'winner_id',v_id,'round_id',r.id,'round_title',r.title,'event_date',case when r.config->>'event_date_tba'='true' then null else d::text end,'event_date_tba',r.config->>'event_date_tba'='true','show_event_date',r.config->>'show_event_date'='true');
end
$function$;


CREATE OR REPLACE FUNCTION public.attendee_commit_registration(p_program text, p_winner_id uuid, p_identity_hash text, p_account_email text, p_nickname text, p_name text, p_nationality text, p_birth_date date, p_phone text, p_x_account text, p_contact_email text, p_ip_hash text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  r public.attendee_rounds;
  o timestamptz;
  cl timestamptz;
  d date;
  w record;
  v_age integer;
  v_now timestamptz=clock_timestamp();
  v_selection_type text='primary';
begin
  if p_program not in ('music_core','fans_pick','annual_m_pick','drama_awards') then return jsonb_build_object('ok',false,'code','INVALID_PROGRAM'); end if;
  perform pg_advisory_xact_lock_shared(hashtextextended('attendee-round:'||p_program,0));
  select * into r from public.attendee_rounds where program=p_program and is_public and not archived limit 1;
  if not found then return jsonb_build_object('ok',false,'code','UNAVAILABLE'); end if;
  begin perform public.attendee_round_check_config(r.config,true); exception when others then return jsonb_build_object('ok',false,'code','UNAVAILABLE'); end;
  o=(r.config->>'registration_open_at')::timestamptz; cl=(r.config->>'registration_close_at')::timestamptz;
  if r.config->>'registration_paused'='true' then return jsonb_build_object('ok',false,'code','PAUSED'); end if;
  if v_now>=cl then return jsonb_build_object('ok',false,'code','CLOSED'); end if;
  if r.config->>'test_mode'<>'true' and v_now<o then return jsonb_build_object('ok',false,'code','NOT_OPEN'); end if;
  d=case when r.config->>'event_date_tba'='true' then date '2099-12-31' else (r.config->>'event_date')::date end;

  if p_program='music_core' then select * into w from public.music_core_winners where id=p_winner_id for update;
  elsif p_program='annual_m_pick' then select * into w from public.annual_m_pick_winners where id=p_winner_id for update;
  elsif p_program='drama_awards' then select * into w from public.drama_awards_winners where id=p_winner_id for update;
  else select * into w from public.cover_pick_winners where id=p_winner_id for update; end if;
  if not found or w.round_id<>r.id or w.identity_hash<>p_identity_hash or w.event_date<>d then return jsonb_build_object('ok',false,'code','SESSION_INVALID'); end if;
  v_selection_type=w.selection_type;
  if w.submitted then return jsonb_build_object('ok',false,'code','ALREADY_SUBMITTED','selection_type',v_selection_type); end if;
  if coalesce(trim(p_account_email),'')='' or coalesce(trim(p_nickname),'')='' then return jsonb_build_object('ok',false,'code','SESSION_INVALID'); end if;
  if coalesce(trim(p_name),'')='' or p_nationality !~ '^[A-Z]{2}$' or p_phone !~ '^(010-[0-9]{4}-[0-9]{4}|[+][0-9]{8,15})$' or p_contact_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' or p_x_account !~ '^@[A-Za-z0-9_]{1,15}$' then return jsonb_build_object('ok',false,'code','INVALID_FIELDS'); end if;
  v_age=extract(year from age(case when d=date '2099-12-31' then (v_now at time zone 'Asia/Seoul')::date else d end,p_birth_date));
  if v_age<15 then return jsonb_build_object('ok',false,'code','UNDER_15'); end if;
  if v_age>120 then return jsonb_build_object('ok',false,'code','INVALID_FIELDS'); end if;

  begin
    if p_program='music_core' then
      insert into public.music_core_attendees(winner_id,account_email,muniverse_nickname,name,nationality,birth_date,phone,x_account,contact_email,event_date,consent_version,consented_at)
      values(w.id,p_account_email,p_nickname,p_name,p_nationality,p_birth_date,p_phone,p_x_account,p_contact_email,d,'music_core-audience-admin-v5',v_now);
      update public.music_core_winners set submitted=true,submitted_at=v_now where id=w.id;
      insert into public.music_core_audit_log(event,winner_id,ip_hash,metadata) values('submit_success',w.id,p_ip_hash,jsonb_build_object('round_id',r.id,'selection_type',v_selection_type,'delivery_queued',false,'stateless_token',true));
    elsif p_program='annual_m_pick' then
      insert into public.annual_m_pick_attendees(winner_id,account_email,muniverse_nickname,name,nationality,birth_date,phone,x_account,contact_email,event_date,consent_version,consented_at)
      values(w.id,p_account_email,p_nickname,p_name,p_nationality,p_birth_date,p_phone,p_x_account,p_contact_email,d,'annual-m-pick-audience-v2',v_now);
      update public.annual_m_pick_winners set submitted=true,submitted_at=v_now where id=w.id;
      insert into public.annual_m_pick_audit_log(event,winner_id,ip_hash,metadata) values('submit_success',w.id,p_ip_hash,jsonb_build_object('round_id',r.id,'selection_type',v_selection_type,'delivery_queued',false,'stateless_token',true));
    elsif p_program='drama_awards' then
      insert into public.drama_awards_attendees(winner_id,account_email,muniverse_nickname,name,nationality,birth_date,phone,x_account,contact_email,event_date,consent_version,consented_at)
      values(w.id,p_account_email,p_nickname,p_name,p_nationality,p_birth_date,p_phone,p_x_account,p_contact_email,d,'drama-awards-audience-v1',v_now);
      update public.drama_awards_winners set submitted=true,submitted_at=v_now where id=w.id;
      insert into public.drama_awards_audit_log(event,winner_id,ip_hash,metadata) values('submit_success',w.id,p_ip_hash,jsonb_build_object('round_id',r.id,'selection_type',v_selection_type,'delivery_queued',false,'stateless_token',true));
    else
      insert into public.cover_pick_attendees(winner_id,name,nationality,birth_date,phone,contact_email,consent_version,consented_at,account_email,muniverse_nickname,x_account)
      values(w.id,p_name,p_nationality,p_birth_date,p_phone,p_contact_email,'fans_pick-audience-admin-v5',v_now,p_account_email,p_nickname,p_x_account);
      update public.cover_pick_winners set submitted=true,submitted_at=v_now where id=w.id;
      insert into public.cover_pick_register_audit_log(event,metadata) values('attendee_registration_success',jsonb_build_object('winner_id',w.id,'round_id',r.id,'selection_type',v_selection_type,'delivery_queued',false,'stateless_token',true));
    end if;
  exception
    when unique_violation then return jsonb_build_object('ok',false,'code','ALREADY_SUBMITTED','selection_type',v_selection_type);
    when others then
      if sqlerrm like '%REGISTRATION_DEADLINE_EXPIRED%' then return jsonb_build_object('ok',false,'code','CLOSED'); end if;
      if sqlerrm like '%REGISTRATION_NOT_OPEN%' then return jsonb_build_object('ok',false,'code','NOT_OPEN'); end if;
      if sqlerrm like '%REGISTRATION_PAUSED%' then return jsonb_build_object('ok',false,'code','PAUSED'); end if;
      raise;
  end;


  return jsonb_build_object('ok',true,'registered',true,'selection_type',v_selection_type,'round_id',r.id,'round_title',r.title,'event_date',case when r.config->>'event_date_tba'='true' then null else d::text end,'event_date_tba',r.config->>'event_date_tba'='true','show_event_date',r.config->>'show_event_date'='true','delivery_queued',false);
end
$function$;


CREATE OR REPLACE FUNCTION public.attendee_round_data(p_program text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare pre text; rs jsonb; wl jsonb; active_id uuid;c jsonb;begin
 if p_program not in ('music_core','fans_pick','annual_m_pick','drama_awards') then raise exception 'INVALID_PROGRAM';end if;
 pre=case when p_program='music_core' then 'music_core' when p_program='annual_m_pick' then 'annual_m_pick' when p_program='drama_awards' then 'drama_awards' else 'cover_pick' end;
 select coalesce(jsonb_agg(to_jsonb(r) order by is_public desc,archived,created_at desc),'[]'::jsonb) into rs from public.attendee_rounds r where program=p_program;
 select id,config into active_id,c from public.attendee_rounds where program=p_program and is_public;
 execute format('select coalesce(jsonb_agg(z),''[]''::jsonb) from (select w.id,w.round_id,%s selection_type,r.title round_title,w.event_date,d.email,d.nickname,d.pii_box _directory_pii,a.pii_box _registration_pii,(w.submitted or a.id is not null) submitted,w.submitted_at,w.created_at,a.name,a.birth_date,a.nationality,a.phone,a.x_account,a.contact_email,a.account_email registration_email,a.muniverse_nickname registration_nickname,coalesce(w.submitted_at,a.consented_at) registered_at from public.%I w join public.attendee_rounds r on r.id=w.round_id left join public.%I d on d.winner_id=w.id left join public.%I a on a.winner_id=w.id where r.program=$1 order by w.created_at desc) z','w.selection_type',pre||'_winners',pre||'_winner_directory',pre||'_attendees') into wl using p_program;
 return jsonb_build_object('active_round_id',active_id,'config',c,'rounds',rs,'winners',wl);
end $function$;


CREATE OR REPLACE FUNCTION public.attendee_round_data_scoped(p_program text, p_round_id uuid, p_include_winners boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  pre text;
  rs jsonb;
  wl jsonb := '[]'::jsonb;
  active_id uuid;
  loaded_id uuid;
  c jsonb;
begin
  if p_program not in ('music_core','fans_pick','annual_m_pick','drama_awards') then
    raise exception 'INVALID_PROGRAM';
  end if;
  pre := case when p_program = 'music_core' then 'music_core' when p_program = 'annual_m_pick' then 'annual_m_pick' when p_program = 'drama_awards' then 'drama_awards' else 'cover_pick' end;

  select id, config into active_id, c
    from public.attendee_rounds
   where program = p_program and is_public and not archived
   limit 1;

  if p_include_winners then
    loaded_id := coalesce(
      p_round_id,
      active_id,
      (select id from public.attendee_rounds
        where program = p_program and not archived
        order by created_at desc limit 1),
      (select id from public.attendee_rounds
        where program = p_program
        order by created_at desc limit 1)
    );
    if loaded_id is not null and not exists (
      select 1 from public.attendee_rounds
       where id = loaded_id and program = p_program
    ) then
      raise exception 'ROUND_NOT_FOUND';
    end if;
  end if;

  execute format($sql$
    select coalesce(jsonb_agg(
      to_jsonb(r) || jsonb_build_object(
        'primary_count', counts.primary_count,
        'reserve_count', counts.reserve_count,
        'registered_count', counts.registered_count
      ) order by r.is_public desc, r.archived, r.created_at desc
    ), '[]'::jsonb)
      from public.attendee_rounds r
      cross join lateral (
        select count(*) filter (where w.selection_type = 'primary') as primary_count,
               count(*) filter (where w.selection_type = 'reserve') as reserve_count,
               count(*) filter (where w.submitted or a.id is not null) as registered_count
          from public.%I w
          left join public.%I a on a.winner_id = w.id
         where w.round_id = r.id
      ) counts
     where r.program = $1
  $sql$, pre || '_winners', pre || '_attendees') into rs using p_program;

  if loaded_id is not null then
    execute format($sql$
      select coalesce(jsonb_agg(z), '[]'::jsonb)
        from (
          select w.id, w.round_id, w.selection_type, r.title round_title,
                 w.event_date, d.email, d.nickname,
                 d.pii_box _directory_pii, a.pii_box _registration_pii,
                 (w.submitted or a.id is not null) submitted,
                 w.submitted_at, w.created_at,
                 a.name, a.birth_date, a.nationality, a.phone,
                 a.x_account, a.contact_email,
                 a.account_email registration_email,
                 a.muniverse_nickname registration_nickname,
                 coalesce(w.submitted_at, a.consented_at) registered_at
            from public.%I w
            join public.attendee_rounds r on r.id = w.round_id
            left join public.%I d on d.winner_id = w.id
            left join public.%I a on a.winner_id = w.id
           where r.program = $1 and w.round_id = $2
           order by w.created_at desc
        ) z
    $sql$, pre || '_winners', pre || '_winner_directory', pre || '_attendees')
      into wl using p_program, loaded_id;
  end if;

  return jsonb_build_object(
    'active_round_id', active_id,
    'loaded_round_id', loaded_id,
    'config', c,
    'rounds', rs,
    'winners', wl
  );
end;
$function$;


CREATE OR REPLACE FUNCTION public.attendee_round_mutate(p_program text, p_action text, p_data jsonb, p_username text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare r public.attendee_rounds;src public.attendee_rounds;rid uuid;prev uuid;pre text;c jsonb;entry jsonb;wid uuid;d date;n integer=0;submitted boolean;selection text;existing_selection text;outcome jsonb;begin
 if p_program not in ('music_core','fans_pick','annual_m_pick','drama_awards') then raise exception 'INVALID_PROGRAM';end if;
 perform pg_advisory_xact_lock(hashtextextended('attendee-round:'||p_program,0));
 pre=case when p_program='music_core' then 'music_core' when p_program='annual_m_pick' then 'annual_m_pick' when p_program='drama_awards' then 'drama_awards' else 'cover_pick' end;
 if p_action='create_round' then
  if length(btrim(coalesce(p_data->>'title',''))) not between 1 and 120 then raise exception 'ROUND_TITLE_REQUIRED';end if;
  c=jsonb_build_object('event_date','','event_date_tba','true','registration_open_at','','registration_close_at','','show_event_date','false','test_mode','false','registration_paused','false');
  if nullif(p_data->>'source_round_id','') is not null then
   select * into src from public.attendee_rounds where id=(p_data->>'source_round_id')::uuid and program=p_program;
   if not found then raise exception 'ROUND_NOT_FOUND';end if;
   c=src.config||jsonb_build_object('test_mode','false','registration_paused','false');
  end if;
  insert into public.attendee_rounds(program,title,config) values(p_program,btrim(p_data->>'title'),c) returning id into rid;
  outcome=jsonb_build_object('ok',true,'round_id',rid);
 else
  rid=nullif(p_data->>'round_id','')::uuid;
  if rid is null then raise exception 'ROUND_REQUIRED';end if;
  select * into r from public.attendee_rounds where id=rid and program=p_program for update;
  if not found then raise exception 'ROUND_NOT_FOUND';end if;
  if r.archived and p_action<>'restore_round' then raise exception 'ROUND_ARCHIVED';end if;
  if p_action in ('save_config','publish_round','archive_round','restore_round') and (p_data->>'expected_version')::integer is distinct from r.version then raise exception 'ROUND_CONFLICT';end if;
  if p_action='save_config' then
   if length(btrim(coalesce(p_data->>'title',''))) not between 1 and 120 then raise exception 'ROUND_TITLE_REQUIRED';end if;
   select jsonb_object_agg(k,p_data->>k) into c from unnest(array['event_date','event_date_tba','registration_open_at','registration_close_at','show_event_date','test_mode','registration_paused']) k;
   perform public.attendee_round_check_config(c,r.is_public);
   d=case when c->>'event_date_tba'='true' then date '2099-12-31' else (c->>'event_date')::date end;
   update public.attendee_rounds set title=btrim(p_data->>'title'),config=c,version=version+1,updated_at=now() where id=rid;
   execute format('update public.%I set event_date=$1 where round_id=$2 and event_date is distinct from $1',pre||'_winners') using d,rid;
   if p_program in ('music_core','annual_m_pick','drama_awards') then execute format('update public.%I a set event_date=$1 from public.%I w where a.winner_id=w.id and w.round_id=$2 and a.event_date is distinct from $1',pre||'_attendees',pre||'_winners') using d,rid;end if;
   execute format('update public.%I set used=true where not used and winner_id in(select id from public.%I where round_id=$1)',pre||'_verification_sessions',pre||'_winners') using rid;
   perform public.attendee_round_sync_runtime(rid);
   outcome=jsonb_build_object('ok',true,'round_id',rid,'version',r.version+1);
  elsif p_action='publish_round' then
   perform public.attendee_round_check_config(r.config,true);
   if p_program='annual_m_pick' and not exists (
     select 1 from public.annual_m_pick_winners where round_id=rid and selection_type='primary'
   ) then raise exception 'ROUND_INCOMPLETE'; end if;
   if p_program='drama_awards' and not exists (
     select 1 from public.drama_awards_winners where round_id=rid and selection_type='primary'
   ) then raise exception 'ROUND_INCOMPLETE'; end if;
   select id into prev from public.attendee_rounds where program=p_program and is_public;
   if prev is distinct from rid then
    update public.attendee_rounds set is_public=false,version=version+1,updated_at=now() where program=p_program and is_public;
    update public.attendee_rounds set is_public=true,version=version+1,updated_at=now() where id=rid;
    execute format('update public.%I set used=true where not used',pre||'_verification_sessions');
   end if;
   perform public.attendee_round_sync_runtime(rid);
   outcome=jsonb_build_object('ok',true,'round_id',rid);
  elsif p_action in ('archive_round','restore_round') then
   if r.is_public then raise exception 'PUBLIC_ROUND_CANNOT_ARCHIVE';end if;
   update public.attendee_rounds set archived=(p_action='archive_round'),version=version+1,updated_at=now() where id=rid;
   outcome=jsonb_build_object('ok',true,'round_id',rid);
  elsif p_action='promote_reserve' then
   if p_data->>'confirm' is distinct from 'true' then raise exception 'CONFIRM_REQUIRED';end if;
   wid=(p_data->>'id')::uuid;
   execute format('select selection_type from public.%I where id=$1 and round_id=$2 for update',pre||'_winners') into selection using wid,rid;
   if selection is null then raise exception 'WINNER_NOT_FOUND';end if;
   if selection<>'reserve' then raise exception 'NOT_RESERVE_WINNER';end if;
   execute format('update public.%I set selection_type=''primary'' where id=$1 and round_id=$2',pre||'_winners') using wid,rid;
   outcome=jsonb_build_object('ok',true,'round_id',rid);
  elsif p_action='add_winners' then
   selection=coalesce(p_data->>'selection_type','primary');
   if selection not in ('primary','reserve') then raise exception 'INVALID_SELECTION_TYPE';end if;
   if jsonb_typeof(p_data->'winners')<>'array' or jsonb_array_length(p_data->'winners') not between 1 and 500 then raise exception 'WINNER_LIMIT';end if;
   d=case when r.config->>'event_date_tba'='true' then date '2099-12-31' else (r.config->>'event_date')::date end;
   for entry in select value from jsonb_array_elements(p_data->'winners') loop
    execute format('select id from public.%I where round_id=$1 and identity_hash=$2',pre||'_winners') into wid using rid,entry->>'identity_hash';
    if wid is not null then
     execute format('select selection_type from public.%I where id=$1',pre||'_winners') into existing_selection using wid;
     if existing_selection<>selection then raise exception 'WINNER_LIST_CONFLICT';end if;
    end if;
    if wid is null then
     if p_program='music_core' then insert into public.music_core_winners(round_id,event_date,selection_type,identity_hash,email_hash,nickname_hash) values(rid,d,selection,entry->>'identity_hash',entry->>'email_hash',entry->>'nickname_hash') returning id into wid;
     elsif p_program='annual_m_pick' then insert into public.annual_m_pick_winners(round_id,event_date,selection_type,identity_hash,email_hash,nickname_hash) values(rid,d,selection,entry->>'identity_hash',entry->>'email_hash',entry->>'nickname_hash') returning id into wid;
     elsif p_program='drama_awards' then insert into public.drama_awards_winners(round_id,event_date,selection_type,identity_hash,email_hash,nickname_hash) values(rid,d,selection,entry->>'identity_hash',entry->>'email_hash',entry->>'nickname_hash') returning id into wid;
     else insert into public.cover_pick_winners(round_id,event_date,identity_hash,selection_type) values(rid,d,entry->>'identity_hash',selection) returning id into wid;end if;
     n=n+1;
    end if;
    execute format('insert into public.%I(winner_id,email,nickname) values($1,$2,$3) on conflict(winner_id) do update set email=excluded.email,nickname=excluded.nickname,pii_box=excluded.pii_box',pre||'_winner_directory') using wid,entry->>'email',entry->>'nickname';
   end loop;
   outcome=jsonb_build_object('ok',true,'round_id',rid,'added',n,'duplicates',jsonb_array_length(p_data->'winners')-n);
  elsif p_action in ('update_winner','delete_winner') then
   wid=(p_data->>'id')::uuid;
   execute format('select submitted from public.%I where id=$1 and round_id=$2 for update',pre||'_winners') into submitted using wid,rid;
   if submitted is null then raise exception 'WINNER_NOT_FOUND';end if;
   if p_action='delete_winner' then
    if p_data->>'confirm_delete' is distinct from 'true' then raise exception 'CONFIRM_REQUIRED';end if;
    execute format('delete from public.%I where id=$1 and round_id=$2',pre||'_winners') using wid,rid;
   else
    if p_program='music_core' then update public.music_core_winners set identity_hash=p_data->>'identity_hash',email_hash=p_data->>'email_hash',nickname_hash=p_data->>'nickname_hash' where id=wid and round_id=rid;
    elsif p_program='annual_m_pick' then update public.annual_m_pick_winners set identity_hash=p_data->>'identity_hash',email_hash=p_data->>'email_hash',nickname_hash=p_data->>'nickname_hash' where id=wid and round_id=rid;
    elsif p_program='drama_awards' then update public.drama_awards_winners set identity_hash=p_data->>'identity_hash',email_hash=p_data->>'email_hash',nickname_hash=p_data->>'nickname_hash' where id=wid and round_id=rid;
    else update public.cover_pick_winners set identity_hash=p_data->>'identity_hash' where id=wid and round_id=rid;end if;
    execute format('insert into public.%I(winner_id,email,nickname) values($1,$2,$3) on conflict(winner_id) do update set email=excluded.email,nickname=excluded.nickname,pii_box=excluded.pii_box',pre||'_winner_directory') using wid,p_data->>'email',p_data->>'nickname';
    execute format('update public.%I set used=true where winner_id=$1',pre||'_verification_sessions') using wid;
   end if;
   outcome=jsonb_build_object('ok',true,'round_id',rid,'was_submitted',submitted);
  else raise exception 'INVALID_ACTION';end if;
 end if;
 insert into public.attendee_console_audit(username,program,action,winner_id,detail) values(p_username,p_program,p_action,wid,jsonb_build_object('round_id',rid,'added',n,'selection_type',selection));
 return outcome;
end $function$;


CREATE OR REPLACE FUNCTION public.attendee_round_public_context(p_program text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare r public.attendee_rounds;rt text;h jsonb;begin
 if p_program not in ('music_core','fans_pick','annual_m_pick','drama_awards') then raise exception 'INVALID_PROGRAM';end if;
 select * into r from public.attendee_rounds where program=p_program and is_public and not archived;
 if not found then return null;end if;
 rt=case when p_program='music_core' then 'music_core_runtime_config' when p_program='annual_m_pick' then 'annual_m_pick_runtime_config' when p_program='drama_awards' then 'drama_awards_runtime_config' else 'cover_pick_runtime_config' end;
 execute format('select coalesce(jsonb_object_agg(key,value),''{}''::jsonb) from public.%I where key=any($1)',rt) into h using array['webhook_token','apps_script_url'];
 return r.config||h||jsonb_build_object('round_id',r.id,'round_title',r.title,'version',r.version);
end $function$;


CREATE OR REPLACE FUNCTION public.attendee_round_sync_runtime(p_round_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare r public.attendee_rounds;rt text;k text;begin
 select * into r from public.attendee_rounds where id=p_round_id;
 if not found or not r.is_public then return;end if;
 rt=case when r.program='music_core' then 'music_core_runtime_config' when r.program='annual_m_pick' then 'annual_m_pick_runtime_config' when r.program='drama_awards' then 'drama_awards_runtime_config' else 'cover_pick_runtime_config' end;
 foreach k in array array['event_date','event_date_tba','registration_open_at','registration_close_at','show_event_date','test_mode','registration_paused'] loop
 execute format('insert into public.%I(key,value,updated_at) values($1,$2,now()) on conflict(key) do update set value=excluded.value,updated_at=excluded.updated_at',rt) using k,coalesce(r.config->>k,'');
 end loop;
end $function$;


CREATE OR REPLACE FUNCTION public.attendee_round_registration_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare rid uuid;r public.attendee_rounds;p text=TG_ARGV[0];o timestamptz;cl timestamptz;begin
 perform pg_advisory_xact_lock_shared(hashtextextended('attendee-round:'||p,0));
 if p='music_core' then select round_id into rid from public.music_core_winners where id=new.winner_id;
 elsif p='annual_m_pick' then select round_id into rid from public.annual_m_pick_winners where id=new.winner_id;
 elsif p='drama_awards' then select round_id into rid from public.drama_awards_winners where id=new.winner_id;
 else select round_id into rid from public.cover_pick_winners where id=new.winner_id;end if;
 select * into r from public.attendee_rounds where id=rid and program=p;
 if not found or not r.is_public or r.archived then raise exception 'ROUND_NOT_PUBLIC';end if;
 perform public.attendee_round_check_config(r.config,true);
 o=(r.config->>'registration_open_at')::timestamptz;cl=(r.config->>'registration_close_at')::timestamptz;
 if r.config->>'registration_paused'='true' then raise exception 'REGISTRATION_PAUSED';end if;
 if clock_timestamp()>=cl then raise exception 'REGISTRATION_DEADLINE_EXPIRED';end if;
 if r.config->>'test_mode'<>'true' and clock_timestamp()<o then raise exception 'REGISTRATION_NOT_OPEN';end if;
 return new;
end $function$;


CREATE OR REPLACE FUNCTION attendee_privacy.encrypt_row()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare j jsonb=to_jsonb(new); pii jsonb='{}'; cleared jsonb='{}'; k text; any_plain boolean=false; ctx text;
begin
 for k in select jsonb_array_elements_text(TG_ARGV[0]::jsonb) loop
   pii=pii||jsonb_build_object(k,j->k); cleared=cleared||jsonb_build_object(k,null);
   any_plain=any_plain or (j->k is not null and j->k<>'null'::jsonb);
 end loop;
 if any_plain then
   if TG_TABLE_NAME like '%winner_directory' or TG_TABLE_NAME='enhypen_winner_list' then
     if j->>'email' is null or j->>'nickname' is null then raise exception 'INVALID_IDENTITY'; end if;
   elsif TG_TABLE_NAME in ('music_core_attendees','cover_pick_attendees','annual_m_pick_attendees','drama_awards_attendees') then
     if j->>'name' is null or j->>'nationality' is null or j->>'birth_date' is null or j->>'phone' is null or j->>'contact_email' is null or j->>'account_email' is null or j->>'muniverse_nickname' is null then raise exception 'INVALID_REGISTRATION'; end if;
     if TG_TABLE_NAME='cover_pick_attendees' and not (length(j->>'name') between 1 and 100 and length(j->>'nationality')=2 and length(j->>'phone') between 8 and 40 and length(j->>'contact_email') between 3 and 254 and length(j->>'account_email') between 3 and 254 and length(j->>'muniverse_nickname') between 1 and 80) then raise exception 'INVALID_REGISTRATION'; end if;
     if j->>'x_account' is not null and j->>'x_account' !~ '^@[A-Za-z0-9_]{1,15}$' then raise exception 'INVALID_X_ACCOUNT'; end if;
   elsif TG_TABLE_NAME='enhypen_winner_consent' then
     if j->>'legal_name' is null or j->>'phone' is null then raise exception 'INVALID_REGISTRATION'; end if;
     if j->>'notice_version' in ('2026-11-13-v2','2026-11-19-v3') and not coalesce((j->>'birth_date')::date<=date '2026-11-25' and j->>'contact_email' is not null and j->>'nationality' ~ '^[A-Z]{2}$' and j->>'phone_mode' in ('KR','INTL') and j->>'x_account' ~ '^@[A-Za-z0-9_]{1,15}$',false) then raise exception 'INVALID_REGISTRATION'; end if;
   end if;
   ctx=TG_TABLE_NAME||':'||coalesce(j->>'winner_id',j->>'id');
   new=jsonb_populate_record(new,cleared||jsonb_build_object('pii_box',attendee_privacy.seal(pii,ctx)));
 end if;
 return new;
end $function$;


-- The attendance date is confirmed; the roster and announcement window remain unpublished.
insert into public.attendee_rounds(program,title,config,is_public)
values ('drama_awards','2026 MBC 연기대상 방청권',
  jsonb_build_object('event_date','2026-12-30','event_date_tba','false',
    'registration_open_at','','registration_close_at','',
    'show_event_date','false','test_mode','false','registration_paused','false'),false)
on conflict (program,title) do nothing;
