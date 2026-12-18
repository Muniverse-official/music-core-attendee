-- Match newly recorded consent to the 2026 ANNUAL M PICK notice naming
-- ㈜티앤케이팩토리, the required X account and post-show deletion.
do $migration$
declare
  definition text;
begin
  select pg_get_functiondef(
    'public.attendee_commit_registration(text,uuid,text,text,text,text,text,date,text,text,text,text)'::regprocedure
  ) into definition;
  if definition is null or position('annual-m-pick-audience-v1' in definition) = 0 then
    raise exception 'Expected ANNUAL M PICK consent version v1';
  end if;
  execute replace(definition, 'annual-m-pick-audience-v1', 'annual-m-pick-audience-v2');
end
$migration$;
