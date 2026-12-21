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
let scheduled = false;
let configUnavailable = false;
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
    configUnavailable ? route.fulfill({ status: 503, body: '{}' }) : (published || scheduled) ? route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': host },
      body: JSON.stringify({ ok: true, program: 'annual_m_pick', openAt: new Date(Date.now()+(scheduled ? 3600000 : -3600000)).toISOString(),
        closeAt: new Date(Date.now()+86400000).toISOString(), publishedAt: new Date().toISOString(),
        paused: false, testMode: false, showEventDate: true, eventDateTba: false, eventDate: '2026-12-31' }) }) :
      route.fulfill({ status: 400, contentType: 'application/json',
        body: JSON.stringify({ statusCode: '404', error: 'not_found', message: 'Object not found', code: 'NoSuchKey' }) }));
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
  assert.equal(await draft.evaluate(() => window.AttendeeAvailability.state()), 'UNPUBLISHED');
  assert.equal(await draft.locator('.annual-winner-notice:visible').count(), 0);
  assert.equal(await draft.locator('.annual-guidance:visible').count(), 0);
  assert.equal(await draft.locator('.annual-stepper:visible').count(), 0);
  assert.doesNotMatch(await draft.locator('main').innerText(), /일산 MBC|입장 시각/);
  assert.equal(await draft.locator('#verifyBtn').isVisible(), false);
  assert.equal(await draft.locator('.annual-mark').count(), 0);
  assert.match(await draft.locator('.hero').evaluate(element => getComputedStyle(element).backgroundImage), /annual-m-pick-prelim\.jpg/);
  const hero = await draft.locator('.hero').boundingBox();
  const title = await draft.locator('#heroTitle').boundingBox();
  assert(hero && title);
  const titlePosition = (title.y + title.height / 2 - hero.y) / hero.height;
  const titleCenter = (title.x + title.width / 2 - hero.x) / hero.width;
  assert(Math.abs(titleCenter - 0.5) < 0.025, `Hero title must be horizontally centered: ${titleCenter}`);
  assert(titlePosition > 0.54 && titlePosition < 0.64, `Hero title must sit below the poster logo: ${titlePosition}`);
  assert.match(await draft.locator('#heroTitle').innerHTML(), /가요대제전<br>방청권 당첨 확인/);
  assert(Number.parseFloat(await draft.locator('#heroTitle').evaluate(element => getComputedStyle(element).fontSize)) >= 32);
  assert.equal(await draft.evaluate(async () => { await document.fonts.ready; return document.fonts.check('900 20px Pretendard'); }), true);
  if (process.env.ANNUAL_UI_DRAFT_SCREENSHOT) await draft.screenshot({ path: process.env.ANNUAL_UI_DRAFT_SCREENSHOT, fullPage: true });
  await draft.close();

  configUnavailable = true;
  const unavailable = await context.newPage();
  await unavailable.goto(`${base}annual/`);
  await unavailable.locator('#closedTitle').getByText('지금은 페이지를 확인할 수 없습니다.').waitFor();
  assert.equal(await unavailable.evaluate(() => window.AttendeeAvailability.state()), 'UNAVAILABLE');
  await unavailable.close();
  configUnavailable = false;
  scheduled = true;
  const beforeOpen = await context.newPage();
  await beforeOpen.goto(`${base}annual/`);
  await beforeOpen.locator('#closedSchedule:visible').waitFor();
  assert.equal(await beforeOpen.evaluate(() => window.AttendeeAvailability.state()), 'NOT_OPEN');
  assert.match(await beforeOpen.locator('#closedSchedule').textContent(), /당첨 결과 발표.*KST/);
  assert.equal(await beforeOpen.locator('.annual-winner-notice:visible').count(), 0);
  await beforeOpen.close();
  scheduled = false;
  published = true;
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${base}annual/`);
  await page.waitForFunction(() => document.documentElement.dataset.availability === 'open');
  assert.equal(await page.locator('.annual-winner-notice:visible').count(), 0);
  assert.equal(await page.locator('.annual-guidance:visible').count(), 0);
  assert.match(await page.locator('#verifyDesc').textContent(), /참여한\n뮤니버스 계정의/);
  assert.equal(await page.locator('#verifyDesc').evaluate(element => getComputedStyle(element).whiteSpace), 'pre-line');
  assert.equal(await page.locator('#availabilityDate:visible').count(), 0);
  assert.equal(await page.locator('.annual-stepper .step.active').getAttribute('data-step'), '1');
  await page.locator('.lookup-help summary').click();
  assert.equal(await page.locator('.lookup-help-steps').isVisible(), true);
  await page.locator('.lookup-help summary').click();
  if (process.env.ANNUAL_UI_LOOKUP_SCREENSHOT) await page.screenshot({ path: process.env.ANNUAL_UI_LOOKUP_SCREENSHOT, fullPage: true });
  await page.locator('#email').fill('loser@example.invalid');
  await page.locator('#nickname').fill('Not Winner');
  await page.locator('#verifyBtn').click();
  await page.locator('#verifyMessage strong').getByText('당첨되지 않았습니다.').waitFor();
  assert.equal(await page.locator('.annual-winner-notice:visible').count(), 0);
  assert.equal(await page.locator('.annual-guidance:visible').count(), 0);
  if (process.env.ANNUAL_UI_NOT_SELECTED_SCREENSHOT) await page.screenshot({ path: process.env.ANNUAL_UI_NOT_SELECTED_SCREENSHOT, fullPage: true });
  await page.locator('#email').fill('winner@example.invalid');
  await page.locator('#nickname').fill('Annual Winner');
  await page.locator('#verifyBtn').click();
  await page.locator('#step2').waitFor({ state: 'visible' });
  assert.match(await page.locator('#step2 .annual-winner-notice').innerText(), /2026-12-31.*일산 MBC 드림센터 공개홀.*17:30~19:00.*입장 시작.*19:00.*정보 입력 마감/s);
  assert.equal(await page.locator('#step2 .annual-guidance-group').count(), 3);
  assert.match(await page.locator('#step2 .annual-guidance').innerText(), /17:30~19:00.*20:30 전.*1월 1일 새벽 1시 이후/s);
  assert.equal(await page.locator('#step2 .annual-guidance-sms').innerText(), '별도 안내 문자를 한 번 더 보내드립니다.');
  assert.doesNotMatch(await page.locator('#step2 .annual-guidance').innerText(), /사전 방문 수령|경영센터|12월 23일/);
  assert.equal(await page.locator('#step2 details.privacy').getAttribute('open'), '');
  assert.match(await page.locator('#privacyText').innerText(), /㈜티앤케이팩토리.*X 계정\(모두 필수\).*방청 종료 시까지 보유·이용하며, 종료 후 즉시 파기.*동의하지 않으면 방청자 정보 등록과 방청 안내가 불가능하여 방청이 제한됩니다/s);
  assert.match(await page.locator('#xAccountHint').textContent(), /모든 당첨자의 방청 안내와 비상 연락/);
  assert.match(await page.locator('#contactHint').textContent(), /이메일·X DM/);
  assert.equal(await page.locator('.annual-stepper .step.active').getAttribute('data-step'), '2');
  assert.match(await page.locator('#infoDesc').textContent(), /행사 당일/);
  assert.equal(await page.locator('#step2 .important-note').isVisible(), false);
  assert.equal(await page.locator('.choice-card:has(input:checked)').first().evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(28, 41, 62)');
  if (process.env.ANNUAL_UI_SCREENSHOT) await page.screenshot({ path: process.env.ANNUAL_UI_SCREENSHOT, fullPage: true });
  await page.setViewportSize({ width: 320, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  if (process.env.ANNUAL_UI_KO_NARROW_SCREENSHOT) await page.screenshot({ path: process.env.ANNUAL_UI_KO_NARROW_SCREENSHOT, fullPage: true });
  await page.locator('#lang').selectOption('en');
  assert.equal(await page.locator('[data-annual-result-title]').textContent(), 'You won an audience ticket.');
  assert.equal(await page.locator('#step2 .annual-guidance h2').textContent(), '2026 Gayo Daejejeon attendance guide');
  assert.match(await page.locator('#privacyText').innerText(), /Data controller.*X account.*then deleted immediately.*attendance will be restricted/s);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  if (process.env.ANNUAL_UI_NARROW_SCREENSHOT) await page.screenshot({ path: process.env.ANNUAL_UI_NARROW_SCREENSHOT, fullPage: true });
  for (const language of ['ja', 'zh-TW', 'zh-CN']) {
    await page.locator('#lang').selectOption(language);
    const layout = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: innerWidth, offenders: [...document.querySelectorAll('body *')].filter(element => { const box = element.getBoundingClientRect(); return box.width && box.right > innerWidth + 1; }).slice(0, 5).map(element => `${element.tagName}#${element.id}.${element.className}: ${element.textContent?.slice(0, 55)}`) }));
    assert.equal(layout.width <= layout.viewport, true, `${language} must fit at 320px: ${JSON.stringify(layout)}`);
  }
  await page.locator('#lang').selectOption('ko');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#name').fill('Annual QA');
  await page.locator('#birthDate').fill('2000-01-01');
  await page.locator('#koreanPhone').fill('010-1234-5678');
  await page.locator('#xAccount').fill('@annualqa');
  await page.locator('.consent-card').click();
  assert.equal(await page.locator('#consent').isChecked(), true);
  await page.locator('#submitBtn').click();
  await page.locator('#done').waitFor({ state: 'visible' });
  assert.equal(await page.locator('.annual-stepper .step.active').getAttribute('data-step'), '3');
  assert.match(await page.locator('#done .annual-winner-notice').innerText(), /일산 MBC/);
  assert.match(await page.locator('#doneSub').textContent(), /현장 교환과 입장 시간/);
  assert.equal(await page.locator('#done .annual-guidance:visible').count(), 1);
  if (process.env.ANNUAL_UI_DONE_SCREENSHOT) await page.screenshot({ path: process.env.ANNUAL_UI_DONE_SCREENSHOT, fullPage: true });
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
  assert.equal(await already.locator('.annual-stepper .step.active').getAttribute('data-step'), '3');
  assert.match(await already.locator('#already .annual-winner-notice').innerText(), /일산 MBC/);
  assert.equal(await already.locator('#already .annual-guidance:visible').count(), 1);
  if (process.env.ANNUAL_UI_ALREADY_SCREENSHOT) await already.screenshot({ path: process.env.ANNUAL_UI_ALREADY_SCREENSHOT, fullPage: true });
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
  assert.equal(await reserve.locator('.annual-guidance:visible').count(), 0);
  assert.equal(await reserve.locator('#step2 .important-note').isVisible(), true);
  if (process.env.ANNUAL_UI_RESERVE_SCREENSHOT) await reserve.screenshot({ path: process.env.ANNUAL_UI_RESERVE_SCREENSHOT, fullPage: true });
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
