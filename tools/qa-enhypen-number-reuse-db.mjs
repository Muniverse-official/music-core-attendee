// Synthetic database check for replacing cancelled ENHYPEN attendance numbers.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
try {
  await db.exec(`
    create table public.enhypen_announcement (
      id boolean primary key, is_open boolean not null,
      start_at timestamptz, end_at timestamptz not null
    );
    insert into public.enhypen_announcement values (true, true, null, '2026-11-26 00:00+09');
    create table public.enhypen_winner_list (
      id uuid primary key default gen_random_uuid(),
      email text not null, nickname text not null, identity_hash text not null unique,
      selection text not null check (selection in ('primary','reserve','withdrawn')),
      winner_number text, consent_deadline timestamptz default now() + interval '2 days'
    );
    create unique index enhypen_winner_number_key on public.enhypen_winner_list
      ((case when winner_number ~ '^[0-9]+$' then (winner_number::numeric)::text else upper(winner_number) end))
      where winner_number is not null;
    insert into public.enhypen_winner_list(email,nickname,identity_hash,selection,winner_number)
      values ('a@example.invalid','A','hash-a','primary','462'),
             ('b@example.invalid','B','hash-b','primary','500'),
             ('c@example.invalid','C','hash-c','reserve',null),
             ('d@example.invalid','D','hash-d','reserve',null);
  `);
  const dir = new URL('../supabase/migrations/', import.meta.url);
  const manageFile = (await readdir(dir)).find(name => name.endsWith('_enhypen_remove_primary_winner_cap.sql'));
  assert(manageFile);
  await db.exec(await readFile(new URL(manageFile, dir), 'utf8'));

  const idFor = async hash => (await db.query('select id from public.enhypen_winner_list where identity_hash=$1',[hash])).rows[0].id;
  const manage = (action,id,number) => db.query(
    "select public.enhypen_winner_manage($1, $2::jsonb)",
    [action,JSON.stringify({id,number})],
  );
  const a=await idFor('hash-a'), b=await idFor('hash-b');
  const c=await idFor('hash-c'), d=await idFor('hash-d');
  await manage('withdraw',a);
  await manage('withdraw',b);
  await assert.rejects(manage('promote',c,'462'),/DUPLICATE_NUMBER/);

  const migrationName=(await readdir(dir)).find(name => name.endsWith('_enhypen_reuse_withdrawn_numbers.sql'));
  const migration=process.env.ENHYPEN_REUSE_MIGRATION_SQL
    ? await readFile(process.env.ENHYPEN_REUSE_MIGRATION_SQL,'utf8')
    : await readFile(new URL(migrationName,dir),'utf8');
  await db.exec(migration);
  await manage('promote',c,'462');
  await manage('promote',d,'500');
  const records=(await db.query("select selection,winner_number from public.enhypen_winner_list order by selection,winner_number")).rows;
  assert.deepEqual(records.map(row=>[row.selection,row.winner_number]),[
    ['primary','462'],['primary','500'],['withdrawn','462'],['withdrawn','500'],
  ]);
  await assert.rejects(manage('number',c,'500'),/DUPLICATE_NUMBER/);
  console.log('PASS cancelled numbers remain in history and can be assigned to active reserve winners');
} finally {
  await db.close();
}
