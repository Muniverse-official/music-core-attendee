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
const errors = [];
const requests = [];
const draftId = '44444444-4444-4444-8444-444444444444';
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
    const contentType = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }[path.extname(file)];
      return route.fulfill({ body, contentType });
    } catch { return route.fulfill({ status: 404 }); }
  });
  await context.route(`${api}/storage/v1/object/public/attendee-public-config/drama_awards.json`, route => published ?
    route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': host },
      body: JSON.stringify({ ok: true, program: 'drama_awards', openAt: new Date(Date.now()-3600000).toISOString(),
        closeAt: new Date(Date.now()+86400000).toISOString(), publishedAt: new Date().toISOString(),
        paused: false, testMode: false, showEventDate: false, eventDateTba: true, eventDate: null }) }) :
    route.fulfill({ status: 400, contentType: 'application/json',
      body: JSON.stringify({ statusCode: '404', error: 'not_found', code: 'NoSuchKey' }) }));
  await context.route(`${api}/functions/v1/attendee-public?*`, route => {
    const url = new URL(route.request().url());
    assert.equal(url.searchParams.get('program'), 'drama_awards');
    const headers = { 'access-control-allow-origin': host,
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': 'content-type,x-drama-awards-request,x-request-id' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (url.searchParams.get('action') === 'clock') return route.fulfill({ contentType: 'application/json', headers,
      body: JSON.stringify({ ok: true, serverTime: new Date().toISOString() }) });
    assert.equal(route.request().headers()['x-drama-awards-request'], '1');
    const body = route.request().postDataJSON();
    requests.push({ action: url.searchParams.get('action'), body });
    if (url.searchParams.get('action') === 'verify') {
      const match = body.email === 'winner@example.invalid' && body.nickname === 'Drama Winner';
      const result = match ? submitted ? { ok: false, code: 'ALREADY_SUBMITTED', selectionType: 'primary' } :
        { ok: true, token: 'qa-token', selectionType: 'primary', eventDateTba: true } :
        { ok: false, code: 'WINNER_NOT_LISTED' };
      return route.fulfill({ status: match ? submitted ? 409 : 200 : 404, headers,
        contentType: 'application/json', body: JSON.stringify(result) });
    }
    assert.equal(url.searchParams.get('action'), 'submit');
    assert.equal(body.token, 'qa-token');
    assert.equal(body.privacy_consent, true);
    submitted = true;
    return route.fulfill({ headers, contentType: 'application/json', body: JSON.stringify({ ok: true, registered: true, eventDateTba: true }) });
  });
  await context.route(`${api}/functions/v1/attendee-admin`, route => {
    const headers = { 'access-control-allow-origin': host,
      'access-control-allow-methods': 'POST,OPTIONS',
      'access-control-allow-headers': 'authorization,content-type,x-admin-request' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const body = route.request().postDataJSON();
    requests.push({ action: body.action, program: body.program, body });
    let result;
    if (body.action === 'login') result = { ok: true, token: 'a'.repeat(64), username: 'qa', expiresAt: new Date(Date.now()+7200000).toISOString() };
    else if (body.action === 'get_scoped') {
      const round = { id: draftId, title: '2026 MBC 연기대상 방청권', program: 'drama_awards',
        config: { event_date: '2026-12-30', event_date_tba: 'false', registration_open_at: '',
          registration_close_at: '', show_event_date: 'false', test_mode: 'false', registration_paused: 'false' },
        version: 1, is_public: false, archived: false, primary_count: winners.length,
        reserve_count: 0, registered_count: 0 };
      const empty = { active_round_id: null, loaded_round_id: null, rounds: [], winners: [] };
      result = { ok: true, username: 'qa', expiresAt: new Date(Date.now()+7200000).toISOString(),
        serverTime: new Date().toISOString(), music_core: empty, fans_pick: empty, annual_m_pick: empty, history: [], delivery: {},
        drama_awards: { active_round_id: null, loaded_round_id: body.program === 'drama_awards' ? draftId : null,
          rounds: [round], winners: body.program === 'drama_awards' ? winners : [] } };
    } else if (body.action === 'add_winners') {
      assert.equal(body.program, 'drama_awards');
      assert.equal(body.round_id, draftId);
      winners = body.winners.map((w, index) => ({ ...w, id: `winner-${index}`, round_id: draftId,
        submitted: false, selection_type: 'primary' }));
      result = { ok: true, added: winners.length, duplicates: 0 };
    } else assert.fail(`Unexpected admin action: ${body.action}`);
    return route.fulfill({ headers, contentType: 'application/json', body: JSON.stringify(result) });
  });
  const draft = await context.newPage();
  draft.on('pageerror', e => errors.push(e.message));
  await draft.goto(`${base}drama/`);
  await draft.waitForFunction(() => window.AttendeeAvailability?.state() === 'UNPUBLISHED');
  assert.equal(await draft.locator('#verifyBtn').isVisible(), false);
  assert.equal(await draft.locator('.annual-guidance:visible').count(), 0);
  assert.match(await draft.locator('.drama-poster').getAttribute('src'), /drama-poster\.png/);
  assert.equal(await draft.locator('.drama-poster').evaluate(e => e.complete && e.naturalWidth > 0), true);
  assert.equal(await draft.locator('.drama-wordmark').count(), 0);
  assert.equal(await draft.locator('.drama-title-label').textContent(), '방청권 당첨 확인');
  if (process.env.DRAMA_UI_DRAFT_SCREENSHOT) await draft.screenshot({ path: process.env.DRAMA_UI_DRAFT_SCREENSHOT, fullPage: true });
  await draft.close();

  published = true;
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${base}drama/`);
  await page.waitForFunction(() => document.documentElement.dataset.availability === 'open');
  await page.locator('#email').fill('winner@example.invalid');
  await page.locator('#nickname').fill('Drama Winner');
  await page.locator('#verifyBtn').click();
  await page.locator('#step2').waitFor({ state: 'visible' });
  const smsMessage = '최종 방청 안내는 발송되는 안내 문자를 반드시 확인하세요.';
  assert.equal(await page.locator('#step2 [data-annual-notice-title]').innerText(), smsMessage);
  assert.doesNotMatch(await page.locator('#step2 .annual-result-banner').innerText(), /문자/);
  const guidance = await page.locator('#step2 .annual-guidance').innerText();
  assert.match(guidance, /만 15세.*실물 신분증 원본.*여권 원본/s);
  assert.doesNotMatch(guidance, /문자/);
  assert.doesNotMatch(guidance, /17:30|19:00|일산|드림센터/);
  assert.match(await page.locator('#privacyText').innerText(), /㈜티앤케이팩토리.*X 계정.*종료 후 즉시 파기/s);
  assert.equal(await page.locator('#step2 .annual-guidance-group').count(), 3);
  if (process.env.DRAMA_UI_WINNER_SCREENSHOT) await page.screenshot({ path: process.env.DRAMA_UI_WINNER_SCREENSHOT, fullPage: true });
  await page.setViewportSize({ width: 320, height: 844 });
  for (const language of ['en', 'ja', 'zh-TW', 'zh-CN', 'ko']) {
    await page.locator('#lang').selectOption(language);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${language}: horizontal overflow`);
    assert.match(await page.locator('#privacyText').innerText(), /Muniverse|뮤니버스/);
    assert.equal(await page.locator('#step2 .annual-guidance-group').count(), 3);
    assert.equal(await page.locator('#step2 [data-annual-notice-title]').innerText(), {
      en: 'For final attendance instructions, be sure to check the text message we send.',
      ja: '最終観覧案内は、送信される案内SMSを必ずご確認ください。',
      'zh-TW': '最終觀覽資訊請務必查看發送的通知簡訊。',
      'zh-CN': '最终观演须知请务必查看发送的通知短信。',
      ko: smsMessage
    }[language]);
    assert.equal(await page.locator('#step2 .annual-guidance-sms').count(), 0);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#name').fill('Drama QA');
  await page.locator('#birthDate').fill('2000-01-01');
  await page.locator('#koreanPhone').fill('010-1234-5678');
  await page.locator('#xAccount').fill('@dramaqa');
  await page.locator('.consent-card').click();
  await page.locator('#submitBtn').click();
  await page.locator('#done').waitFor({ state: 'visible' });
  assert.equal(await page.locator('#done [data-annual-notice-title]').innerText(), smsMessage);
  assert.doesNotMatch(await page.locator('#doneSub').innerText(), /문자/);
  assert.match(await page.locator('#done .annual-guidance').innerText(), /여권 원본/);
  assert(requests.some(r => r.action === 'submit'));
  const admin = await context.newPage();
  admin.on('pageerror', e => errors.push(e.message));
  await admin.goto(`${base}admin/`);
  await admin.locator('#username').fill('qa');
  await admin.locator('#password').fill('synthetic-password');
  await admin.locator('#loginButton').click();
  await admin.locator('#dashboard').waitFor({ state: 'visible' });
  await admin.locator('[data-program="drama_awards"]').click();
  await admin.locator('#selectedRoundTitle').getByText('2026 MBC 연기대상 방청권').waitFor();
  if (process.env.DRAMA_UI_ADMIN_SCREENSHOT) await admin.screenshot({ path: process.env.DRAMA_UI_ADMIN_SCREENSHOT, fullPage: true });
  assert.equal(await admin.locator('#eventDate').inputValue(), '2026-12-30');
  assert.match(await admin.locator('#operatingStatus').textContent(), /미공개/);
  await admin.locator('#winnersTab').click();
  await admin.locator('#winnerInput').fill('winner@example.invalid, Drama Winner');
  await admin.locator('#addButton').click();
  await admin.locator('#winnerRows tr').first().waitFor();
  assert(requests.some(r => r.action === 'add_winners' && r.program === 'drama_awards'));
  assert.deepEqual(errors, []);
  console.log('PASS drama draft, winner, five languages, privacy, mobile layout, registration, admin roster');
} finally {
  await browser.close();
}
