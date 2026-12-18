// In-memory Postgres and synthetic data only; never connects to production.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { PGlite } from '@electric-sql/pglite';

const root = new URL('../', import.meta.url);
const db = new PGlite();
const secret = crypto.randomUUID() + crypto.randomUUID();
await db.exec(`create role anon; create role authenticated;
  create table public.attendee_console_accounts (username text primary key, active boolean, updated_at timestamptz);
  create table public.attendee_console_sessions (token_hash text primary key, username text, expires_at timestamptz, created_at timestamptz);`);
await db.exec(await readFile(new URL('supabase/migrations/20261116000401_finger_king_operations.sql', root), 'utf8'));
await db.exec(await readFile(new URL('supabase/migrations/20261214000303_finger_king_of_kings_kind.sql', root), 'utf8'));
await db.exec(await readFile(new URL('supabase/migrations/20261214005422_finger_king_reserve_winners.sql', root), 'utf8'));
await db.exec((await readFile(new URL('supabase/migrations/20261218235900_finger_king_delivery_retention.sql', root), 'utf8')).split('select cron.schedule')[0]);
const adminToken = 'a'.repeat(64);
const digest = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(adminToken))).toString('hex');
await db.query("insert into public.attendee_console_accounts values ('local-qa',true,now()-interval '1 hour')");
await db.query("insert into public.attendee_console_sessions values ($1,'local-qa',now()+interval '1 hour',now())", [digest]);
const connection = {
  async unsafe(query, args) {
    const result = await db.query(query, args);
    return Object.assign(result.rows, { count: result.affectedRows });
  },
  async begin(callback) {
    await db.exec('begin');
    try { const result = await callback(connection); await db.exec('commit'); return result; }
    catch (error) { await db.exec('rollback'); throw error; }
  },
};
globalThis.fingerTestDatabase = () => connection;
globalThis.fingerTestKeyset = async () => ({ fingerSecret: secret });
let handler;
globalThis.Deno = { env: { get: () => 'local-test-only' }, serve: fn => { handler = fn; } };
const source = (await readFile(new URL('supabase/functions/finger-king/index.ts', root), 'utf8'))
  .replace("import { keyset } from '../_shared/privacy.ts';", 'const keyset = globalThis.fingerTestKeyset;')
  .replace('import postgres from "npm:postgres@3.4.7";', 'const postgres = globalThis.fingerTestDatabase;')
  .replace('"./service.ts"', JSON.stringify(new URL('supabase/functions/finger-king/service.ts', root).href));
await import('data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(source, { mode: 'transform' })).toString('base64'));
let requests = 0;
async function call(action, input = {}, expected = 200, authenticated = action.startsWith('admin-')) {
  const headers = { origin: 'https://muniverse-official.github.io', 'content-type': 'application/json', 'x-real-ip': '192.0.2.' + ++requests,
    ...(authenticated ? { authorization: 'Bearer ' + adminToken } : {}) };
  const request = new Request('https://local.invalid/?action=' + action,
    action === 'status' ? { headers } : { method: 'POST', headers, body: JSON.stringify(input) });
  const response = await handler(request), body = await response.json();
  assert.equal(response.status, expected, action + ': ' + JSON.stringify(body));
  return body;
}
const encoder = new TextEncoder();
const aes = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', encoder.encode('ifk-aes-v1:' + secret)), 'AES-GCM', false, ['encrypt', 'decrypt']);
async function plaintext(row) {
  const [iv, ciphertext] = row.delivery_box.split('.').map(s => Buffer.from(s, 'base64url'));
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: encoder.encode('delivery:' + row.id) }, aes, ciphertext)));
}
try {
  assert.equal((await call('status')).kingUnavailable, 'pending');
  await call('admin-export', {}, 403, false);
  await call('admin-winners', {}, 403, false);
  const kst = offset => new Date(Date.now() + 32400000 + offset).toISOString().slice(0, 16);
  const { id } = await call('admin-save', { title: 'Contact fields QA', announce: kst(-240000), close: kst(3600000) });
  const roster = ['blank', 'with-x', 'no-at', 'legacy', 'unsubmitted'].map(name => [name + '@example.invalid', name, 'Synthetic prize']);
  assert.equal((await call('admin-import', { id, selectionType: 'reserve', rows: roster }, 400)).error, 'selection');
  await call('admin-import', { id, rows: roster });
  await call('admin-publish', { id });
  const tokens = {};
  for (const [account, nickname] of roster) {
    const { result } = await call('lookup', { groupId: id, account, nickname });
    tokens[nickname] = result.token;
    assert(!('contactEmail' in result) && !('xAccount' in result));
  }
  const fields = { consent: true, recipient: 'Contact QA', phone: '010-1234-5678', country: 'KR', postal: '04524', address1: 'Synthetic address' };
  for (const value of [undefined, '', 'missing-at', 'person@', 'person@example', 'line\nbreak@example.invalid']) {
    assert.equal((await call('submit', { ...fields, token: tokens.blank, contactEmail: value }, 400)).error, 'contact_email');
  }
  for (const value of ['@', 'bad handle', '@toolongusername16', 'https://x.com/test', '한글', 123]) {
    assert.equal((await call('submit', { ...fields, token: tokens.blank, contactEmail: 'contact@example.invalid', xAccount: value }, 400)).error, 'x_account');
  }
  assert.equal((await db.query('select count(*)::int n from finger_king.winners where delivery_box is not null')).rows[0].n, 0);
  await call('submit', { ...fields, token: tokens.blank, contactEmail: ' contact@example.invalid ' });
  await call('submit', { ...fields, token: tokens['with-x'], contactEmail: 'with-x-contact@example.invalid', xAccount: '@qa_contact' });
  await call('submit', { ...fields, token: tokens['no-at'], contactEmail: 'no-at-contact@example.invalid', xAccount: 'qa_no_at' });
  await call('submit', { ...fields, token: tokens.legacy, contactEmail: 'legacy-contact@example.invalid', xAccount: '   ' });
  assert.equal((await call('submit', { ...fields, token: tokens.blank, contactEmail: 'contact@example.invalid' }, 409)).error, 'duplicate');
  const saved = (await db.query('select id, delivery_box from finger_king.winners where delivery_box is not null order by registration_order')).rows;
  const decoded = await Promise.all(saved.map(plaintext));
  assert.equal(decoded[0].contactEmail, 'contact@example.invalid');
  assert.equal(decoded[0].xAccount, '');
  assert.equal(decoded[1].xAccount, '@qa_contact');
  assert.equal(decoded[2].xAccount, '@qa_no_at');
  assert.equal(decoded[3].xAccount, '');
  assert(decoded.every(value => value.consentVersion === 3));
  assert(saved.every(row => !row.delivery_box.includes('contact@example.invalid') && !row.delivery_box.includes('@qa_contact')));
  let winners = (await call('admin-winners', { id })).winners;
  assert.equal(winners.find(row => row.nickname === 'blank').contactEmail, 'contact@example.invalid');
  assert.equal(winners.find(row => row.nickname === 'with-x').xAccount, '@qa_contact');
  const csv = (await call('admin-export', { id })).csv;
  assert(!csv.includes('발송 시각'));
  assert(csv.includes('"연락 가능한 이메일","X(트위터) 계정"'));
  assert(csv.includes('"contact@example.invalid",""'));
  assert(csv.includes('"with-x-contact@example.invalid","\'@qa_contact"'));
  // Existing v2 submissions must still be readable without invented contact data.
  const old = { ...decoded[3], consentVersion: 2 };
  delete old.contactEmail; delete old.xAccount;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encoder.encode('delivery:' + saved[3].id) }, aes, encoder.encode(JSON.stringify(old)));
  await db.query('update finger_king.winners set delivery_box=$1 where id=$2', [Buffer.from(iv).toString('base64url') + '.' + Buffer.from(ciphertext).toString('base64url'), saved[3].id]);
  winners = (await call('admin-winners', { id })).winners;
  assert.equal(winners.find(row => row.nickname === 'legacy').contactEmail, '');
  assert.equal(winners.find(row => row.nickname === 'legacy').xAccount, '');
  await call('admin-export', { id });
  await call('admin-ship', { id: saved[1].id, shipped: true }, 404);
  await call('admin-delivered', { id: saved[1].id }, 400);
  await call('admin-delete-personal-data', { id: saved[1].id, confirm: true }, 403, false);
  assert.equal((await call('admin-delete-personal-data', { id: saved[1].id }, 400)).error, 'confirm');
  assert((await call('admin-winners', { id })).winners.find(row => row.id === saved[1].id).hasPersonalData);
  await call('admin-delete-personal-data', { id: saved[1].id, confirm: true });
  await call('admin-delete-personal-data', { id: saved[1].id, confirm: true }, 409);
  assert(!(await call('admin-export', { id })).csv.includes('with-x-contact@example.invalid'));
  const purged = (await call('admin-winners', { id })).winners.find(row => row.id === saved[1].id);
  assert.equal(purged.contactEmail, ''); assert.equal(purged.xAccount, '');
  assert.equal(purged.account, ''); assert.equal(purged.nickname, '');
  assert.equal(purged.hasPersonalData, false); assert.equal(purged.hasDelivery, false);
  const other = (await call('admin-winners', { id })).winners.find(row => row.nickname === 'blank');
  assert.equal(other.contactEmail, 'contact@example.invalid');
  const pending = (await call('admin-winners', { id })).winners.find(row => row.nickname === 'unsubmitted');
  await call('admin-delete-personal-data', { id: pending.id, confirm: true });
  assert.equal((await call('lookup', { groupId: id, account: 'unsubmitted@example.invalid', nickname: 'unsubmitted' })).result, null);
  assert.equal((await call('submit', { ...fields, token: tokens.unsubmitted, contactEmail: 'blocked@example.invalid' }, 409)).error, 'closed');
  const pendingRecord = (await db.query('select identity_box, delivery_box, account_key, match_key from finger_king.winners where id=$1', [pending.id])).rows[0];
  assert.equal(pendingRecord.identity_box, null); assert.equal(pendingRecord.delivery_box, null);
  assert.equal(pendingRecord.account_key, pending.id); assert.equal(pendingRecord.match_key, pending.id);
  const kingRound = (await call('admin-save', { kind: 'king', title: '11월의 핑거왕', announce: kst(-240000), close: kst(3600000) })).id;
  await call('admin-import', { id: kingRound, selectionType: 'reserve', rows: [
    ['reserve@example.invalid', '예비 검수', '초대권 굿즈'], ['waiting@example.invalid', '예비 미제출', '초대권 굿즈'],
  ] });
  assert.equal((await call('admin-publish', { id: kingRound }, 409)).error, 'publish');
  await call('admin-import', { id: kingRound, rows: [['king@example.invalid', '왕중왕', '초대권 굿즈']] });
  assert.deepEqual(await call('admin-import', { id: kingRound, rows: [['reserve@example.invalid', '예비 검수', '초대권 굿즈']] }), { inserted: 0, skipped: 1 });
  await call('admin-publish', { id: kingRound });
  await call('admin-update-close', { id: kingRound, close: kst(5400000) }, 403, false);
  assert.equal((await call('admin-update-close', { id: kingRound, close: kst(-60000) }, 400)).error, 'date');
  await call('admin-update-close', { id: kingRound, close: kst(5400000) });
  assert((await call('admin-rounds')).rounds.find(row => row.id === kingRound).close_at > Date.now() + 3600000);
  assert.equal((await call('admin-update-close', { id, close: kst(5400000) }, 409)).error, 'locked');
  const kingListing = (await call('status')).groups.find(group => group.id === kingRound);
  assert.equal(kingListing.kind, 'king');
  await call('admin-pause', { id: kingRound, paused: true });
  const paused = await call('status');
  assert.equal(paused.kingUnavailable, 'paused');
  assert(!paused.groups.some(group => group.id === kingRound));
  assert(paused.groups.some(group => group.id === id));
  await call('admin-pause', { id: kingRound, paused: false });
  assert((await call('status')).groups.some(group => group.id === kingRound));
  assert.equal((await call('admin-rounds')).rounds.find(round => round.id === id).kind, 'prediction');
  const kingMatch = (await call('lookup', { groupId: kingRound, account: 'king@example.invalid', nickname: '왕중왕' })).result;
  assert.equal(kingMatch.prize, '초대권 굿즈');
  assert.equal(kingMatch.selectionType, 'primary');
  assert.equal((await call('submit', { ...fields, token: kingMatch.token, contactEmail: 'king-contact@example.invalid', xAccount: '@unneeded' }, 400)).error, 'x_account');
  await call('submit', { ...fields, consent: undefined, token: kingMatch.token, contactEmail: 'king-contact@example.invalid' });
  const kingSaved = (await db.query('select id, delivery_box from finger_king.winners where id=$1', [
    (await call('admin-winners', { id: kingRound })).winners.find(row => row.nickname === '왕중왕').id,
  ])).rows[0];
  const kingDecoded = await plaintext(kingSaved);
  assert.equal(kingDecoded.noticeVersion, 1);
  assert.equal(kingDecoded.legalBasis, 'prize-shipping-contract');
  assert.equal(kingDecoded.xAccount, '');
  const reserveLookup = { groupId: kingRound, account: 'reserve@example.invalid', nickname: '예비 검수' };
  const reserveMatch = (await call('lookup', reserveLookup)).result;
  assert.equal(reserveMatch.selectionType, 'reserve');
  const reserveDelivery = { ...fields, token: reserveMatch.token, contactEmail: 'reserve-contact@example.invalid' };
  assert.equal((await call('submit', reserveDelivery, 409)).error, 'reserve');
  const kingWinners = (await call('admin-winners', { id: kingRound })).winners;
  assert.equal(kingWinners.find(row => row.nickname === '왕중왕').contactEmail, 'king-contact@example.invalid');
  const reserve = kingWinners.find(row => row.nickname === '예비 검수');
  assert.equal(reserve.selectionType, 'reserve');
  assert.equal(reserve.hasDelivery, false);
  assert.equal((await call('admin-rounds')).rounds.find(row => row.id === kingRound).reserve_total, 2);
  assert(!(await call('admin-export', { id: kingRound })).csv.includes('reserve-contact@example.invalid'));
  const reserveCsv = (await call('admin-export', { id: kingRound, selectionType: 'reserve' })).csv;
  assert(reserveCsv.includes('"당첨 구분"') && !reserveCsv.includes('reserve-contact@example.invalid'));
  const promotion = { id: reserve.id, roundId: kingRound, confirm: true };
  await call('admin-promote', promotion, 403, false);
  await call('admin-promote', { ...promotion, confirm: false }, 400);
  await call('admin-promote', { ...promotion, roundId: id }, 409);
  await call('admin-promote', promotion);
  const promotedLookup = (await call('lookup', reserveLookup)).result;
  assert.equal(promotedLookup.selectionType, 'primary');
  await call('submit', { ...reserveDelivery, token: promotedLookup.token });
  const arrivalDate = new Date(Date.now() + 32400000).toISOString().slice(0, 10);
  const primary = kingWinners.find(row => row.nickname === '왕중왕');
  await call('admin-delivered', { id: primary.id, deliveredDate: arrivalDate, confirm: true }, 403, false);
  assert.equal((await call('admin-delivered', { id: primary.id, deliveredDate: arrivalDate }, 400)).error, 'confirm');
  assert.equal((await call('admin-delivered', { id: primary.id, deliveredDate: '2099-01-01', confirm: true }, 400)).error, 'date');
  await call('admin-delivered', { id: primary.id, deliveredDate: arrivalDate, confirm: true });
  assert((await call('admin-winners', { id: kingRound })).winners.find(row => row.id === primary.id).deliveredAt);
  assert(!(await call('admin-export', { id: kingRound })).csv.includes('king-contact@example.invalid'));
  await db.query('update finger_king.winners set delivered_at=$1 where id=$2', [Date.now() - 14 * 86400000, primary.id]);
  const purgedKing = (await call('admin-winners', { id: kingRound })).winners.find(row => row.id === primary.id);
  assert.equal(purgedKing.hasPersonalData, false);
  assert(!(await call('admin-export', { id: kingRound })).csv.includes('king-contact@example.invalid'));
  await db.query('update finger_king.rounds set close_at=$1 where id=$2', [Date.now() - 1000, kingRound]);
  const closed = await call('status');
  assert.equal(closed.kingUnavailable, 'closed');
  assert(!closed.groups.some(group => group.id === kingRound));
  await call('admin-promote', { ...promotion, id: kingWinners.find(row => row.nickname === '예비 미제출').id }, 409);
  await call('admin-promote', promotion, 409);
  const promoted = (await call('admin-winners', { id: kingRound })).winners.find(row => row.id === reserve.id);
  assert.equal(promoted.selectionType, 'primary');
  assert(promoted.submittedAt);
  assert.equal(promoted.contactEmail, 'reserve-contact@example.invalid');
  assert((await call('admin-export', { id: kingRound })).csv.includes('reserve-contact@example.invalid'));
  assert(!(await call('admin-export', { id: kingRound, selectionType: 'reserve' })).csv.includes('reserve-contact@example.invalid'));
  await db.query('update finger_king.winners set delivered_at=$1 where id=$2', [Date.now() - 14 * 86400000, reserve.id]);
  const retentionMigration = await readFile(new URL('supabase/migrations/20261218235900_finger_king_delivery_retention.sql', root), 'utf8');
  const scheduledPurgeSql = retentionMigration.match(/\$job\$\s*([\s\S]*?)\s*\$job\$/)?.[1];
  assert(scheduledPurgeSql);
  await db.exec(scheduledPurgeSql);
  assert.equal((await db.query('select delivery_box from finger_king.winners where id=$1', [reserve.id])).rows[0].delivery_box, null);
  await db.query('delete from public.attendee_console_sessions where token_hash=$1', [digest]);
  await call('admin-winners', { id }, 403);
  await call('admin-delete-personal-data', { id: saved[0].id, confirm: true }, 403);
  console.log('PASS contact validation/encryption, legacy records, King of Kings reserves, CSV separation, promotion, deletion and authorization');
} finally {
  await db.close();
  delete globalThis.fingerTestDatabase;
  delete globalThis.fingerTestKeyset;
  delete globalThis.Deno;
}
