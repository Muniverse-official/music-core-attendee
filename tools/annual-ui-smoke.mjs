import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const root = path.resolve(import.meta.dirname, '..', 'site');
const host = 'https://muniverse-official.github.io';
const base = `${host}/music-core-attendee/`;
const api = 'https://kkaoerbblpuszptiibvo.supabase.co';
const chrome = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
  (process.platform === 'win32' ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : undefined);
const browser = await chromium.launch({ headless: true, executablePath: chrome });
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
const errors = [], requests = [];
const draftId = '33333333-3333-4333-8333-333333333333';
const roundConfig = { event_date: '2026-12-31', event_date_tba: 'false', registration_open_at: '',
  registration_close_at: '', show_event_date: 'true', test_mode: 'false', registration_paused: 'false' };
let published = false;
let submitted = false;
let winners = [];

try {
  await context.route(`${base}**`, async route => {
    const relative = decodeURIComponent(new URL(route.request().url()).pathname.slice('/music-core-attendee/'.length));
    const file = path.resolve(root, relative.endsWith('/') || !relative ? `${relative}index.html` : relative);
    if (!file.startsWith(root + path.sep)) return route.abort();
    try {
      const body = await readFile(file);
      const contentType = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }[path.extname(file)];
      return route.fulfill({ body, contentType });
    } catch { return route.fulfill({ status: 404 }); }
  });
  await context.route(`${api}/storage/v1/object/public/attendee-public-config/annual_m_pick.json`, route =>
    published ? route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': host },
      body: JSON.stringify({ ok: true, program: 'annual_m_pick', openAt: new Date(Date.now()-3600000).toISOString(),
        closeAt: new Date(Date.now()+86400000).toISOString(), publishedAt: new Date().toISOString(),
        paused: false, testMode: false, showEventDate: true, eventDateTba: false, eventDate: '2026-12-31' }) }) :
      route.fulfill({ status: 404, body: '{}' }));
  await context.route(`${api}/functions/v1/attendee-public?*`, async route => {
    const url = new URL(route.request().url());
    assert.equal(url.searchParams.get('program'), 'annual_m_pick');
    const headers = { 'access-control-allow-origin': host,
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': 'content-type,x-annual-m-pick-request,x-request-id' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (url.searchParams.get('action') === 'clock') return route.fulfill({ contentType: 'application/json', headers,
      body: JSON.stringify({ ok: true, serverTime: new Date().toISOString() }) });
    assert.equal(route.request().headers()['x-annual-m-pick-request'], '1');
    const body = route.request().postDataJSON();
    requests.push({ action: url.searchParams.get('action'), body });
    let result, status = 200;
    if (url.searchParams.get('action') === 'verify') {
      if (body.email === 'winner@example.invalid' && body.nickname === 'Annual Winner') {
        result = submitted ? { ok: false, code: 'ALREADY_SUBMITTED', selectionType: 'primary' } :
          { ok: true, token: 'qa-token', selectionType: 'primary', eventDate: '2026-12-31', eventDateTba: false };
        if (submitted) status = 409;
      } else if (body.email === 'reserve@example.invalid' && body.nickname === 'Annual Reserve')
        result = { ok: true, token: 'qa-token', selectionType: 'reserve', eventDate: '2026-12-31', eventDateTba: false };
      else { result = { ok: false, code: 'WINNER_NOT_LISTED' }; status = 404; }
    } else if (url.searchParams.get('action') === 'submit') {
      assert.equal(body.token, 'qa-token');
      assert.equal(body.privacy_consent, true);
      submitted = true;
      result = { ok: true, registered: true, eventDate: '2026-12-31' };
    } else assert.fail('Unexpected public action');
    return route.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify(result) });
  });
  await context.route(`${api}/functions/v1/attendee-admin`, async route => {
    const headers = { 'access-control-allow-origin': host,
      'access-control-allow-methods': 'POST,OPTIONS',
      'access-control-allow-headers': 'authorization,content-type,x-admin-request' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const body = route.request().postDataJSON();
    requests.push({ action: body.action, program: body.program, body });
    let result;
    if (body.action === 'login') result = { ok: true, token: 'a'.repeat(64), username: 'qa', expiresAt: new Date(Date.now()+7200000).toISOString() };
    else if (body.action === 'get_scoped') {
      const round = { id: draftId, title: '2026 ANNUAL M PICK 방청권', program: 'annual_m_pick',
        config: roundConfig, version: 1, is_public: false, archived: false, primary_count: winners.length,
        reserve_count: 0, registered_count: 0 };
      const empty = { active_round_id: null, loaded_round_id: null, rounds: [], winners: [] };
      result = { ok: true, username: 'qa', expiresAt: new Date(Date.now()+7200000).toISOString(),
        serverTime: new Date().toISOString(), music_core: empty, fans_pick: empty, history: [], delivery: {},
        annual_m_pick: { active_round_id: null, loaded_round_id: body.program === 'annual_m_pick' ? draftId : null,
          rounds: [round], winners: body.program === 'annual_m_pick' ? winners : [] } };
    } else if (body.action === 'add_winners') {
      assert.equal(body.program, 'annual_m_pick');
      assert.equal(body.round_id, draftId);
      winners = body.winners.map((w, index) => ({ ...w, id: `winner-${index}`, round_id: draftId,
        submitted: false, selection_type: 'primary' }));
      result = { ok: true, added: winners.length, duplicates: 0 };
    } else assert.fail(`Unexpected admin action: ${body.action}`);
    return route.fulfill({ headers, contentType: 'application/json', body: JSON.stringify(result) });
  });

  const draft = await context.newPage();
  draft.on('pageerror', e => errors.push(e.message));
  await draft.goto(`${base}annual/`);
  await draft.waitForFunction(() => document.querySelector('#closedTitle')?.textContent === '방청권 발표를 준비 중입니다.');
  assert.equal(await draft.locator('.annual-winner-notice:visible').count(), 0);
  assert.doesNotMatch(await draft.locator('main').innerText(), /일산 MBC|입장 시각/);
  assert.equal(await draft.locator('#verifyBtn').isVisible(), false);
  assert.equal(await draft.locator('.annual-mark').count(), 0);
  assert.match(await draft.locator('.hero').evaluate(element => getComputedStyle(element).backgroundImage), /annual-m-pick-prelim\.jpg/);
  assert.equal(await draft.evaluate(async () => { await document.fonts.ready; return document.fonts.check('900 20px Pretendard'); }), true);
  if (process.env.ANNUAL_UI_DRAFT_SCREENSHOT) await draft.screenshot({ path: process.env.ANNUAL_UI_DRAFT_SCREENSHOT, fullPage: true });
  await draft.close();

  published = true;
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${base}annual/`);
  await page.waitForFunction(() => document.documentElement.dataset.availability === 'open');
  assert.equal(await page.locator('.annual-winner-notice:visible').count(), 0);
  await page.locator('#email').fill('loser@example.invalid');
  await page.locator('#nickname').fill('Not Winner');
  await page.locator('#verifyBtn').click();
  await page.locator('#verifyMessage strong').getByText('당첨되지 않았습니다.').waitFor();
  assert.equal(await page.locator('.annual-winner-notice:visible').count(), 0);
  await page.locator('#email').fill('winner@example.invalid');
  await page.locator('#nickname').fill('Annual Winner');
  await page.locator('#verifyBtn').click();
  await page.locator('#step2').waitFor({ state: 'visible' });
  assert.match(await page.locator('#step2 .annual-winner-notice').innerText(), /가요대제전.*12\.31.*일산 MBC.*추후 안내/s);
  assert.match(await page.locator('#infoDesc').textContent(), /행사 당일/);
  assert.equal(await page.locator('.choice-card:has(input:checked)').first().evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(28, 41, 62)');
  if (process.env.ANNUAL_UI_SCREENSHOT) await page.screenshot({ path: process.env.ANNUAL_UI_SCREENSHOT, fullPage: true });
  await page.locator('#name').fill('Annual QA');
  await page.locator('#birthDate').fill('2000-01-01');
  await page.locator('#koreanPhone').fill('010-1234-5678');
  await page.locator('#xAccount').fill('@annualqa');
  await page.locator('.consent-card').click();
  assert.equal(await page.locator('#consent').isChecked(), true);
  await page.locator('#submitBtn').click();
  await page.locator('#done').waitFor({ state: 'visible' });
  assert.match(await page.locator('#done .annual-winner-notice').innerText(), /일산 MBC/);
  assert.match(await page.locator('#doneSub').textContent(), /입장 시각/);
  assert(requests.some(r => r.action === 'submit'));
  await page.close();

  const already = await context.newPage();
  already.on('pageerror', e => errors.push(e.message));
  await already.goto(`${base}annual/`);
  await already.waitForFunction(() => document.documentElement.dataset.availability === 'open');
  await already.locator('#email').fill('winner@example.invalid');
  await already.locator('#nickname').fill('Annual Winner');
  await already.locator('#verifyBtn').click();
  await already.locator('#already').waitFor({ state: 'visible' });
  assert.match(await already.locator('#already .annual-winner-notice').innerText(), /일산 MBC/);
  await already.close();

  const reserve = await context.newPage();
  reserve.on('pageerror', e => errors.push(e.message));
  await reserve.goto(`${base}annual/`);
  await reserve.waitForFunction(() => document.documentElement.dataset.availability === 'open');
  await reserve.locator('#email').fill('reserve@example.invalid');
  await reserve.locator('#nickname').fill('Annual Reserve');
  await reserve.locator('#verifyBtn').click();
  await reserve.locator('#step2').waitFor({ state: 'visible' });
  assert.equal(await reserve.locator('.annual-winner-notice:visible').count(), 0);
  await reserve.close();

  const admin = await context.newPage();
  admin.on('pageerror', e => errors.push(e.message));
  await admin.goto(`${base}admin/`);
  await admin.locator('#username').fill('qa');
  await admin.locator('#password').fill('synthetic-password');
  await admin.locator('#loginButton').click();
  await admin.locator('#dashboard').waitFor({ state: 'visible' });
  await admin.locator('[data-program="annual_m_pick"]').click();
  await admin.locator('#selectedRoundTitle').getByText('2026 ANNUAL M PICK 방청권').waitFor();
  assert.equal(await admin.locator('#eventDate').inputValue(), '2026-12-31');
  assert.match(await admin.locator('#operatingStatus').textContent(), /미공개/);
  await admin.locator('#winnersTab').click();
  await admin.locator('#winnerInput').fill('winner@example.invalid, Annual Winner');
  await admin.locator('#addButton').click();
  await admin.locator('#winnerRows tr').first().waitFor();
  assert(requests.some(r => r.action === 'add_winners' && r.program === 'annual_m_pick'));
  assert.deepEqual(errors, []);
  console.log('PASS ANNUAL M PICK notice placement, result, registration, and admin roster flow');
} finally {
  await browser.close();
}
