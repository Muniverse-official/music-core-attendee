// Browser smoke test with synthetic identities and intercepted API responses.
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const playwrightPath = process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const { chromium } = await import(playwrightPath ? path.join(playwrightPath, 'playwright/index.mjs') : 'playwright');
const base = path.resolve(import.meta.dirname, '..');
const host = 'https://muniverse-official.github.io';
const origin = 'https://kkaoerbblpuszptiibvo.supabase.co';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
const browser = await chromium.launch({headless:true,executablePath});
const context = await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,acceptDownloads:true});
const page = await context.newPage();
const errors = [];
let selection = 'primary';
let reads = 0;
page.on('pageerror', error => errors.push(error.message));
const respond = (route, body, status=200) => route.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':host},body:JSON.stringify(body)});

await context.route('**/*', route => route.abort());
await context.route(host+'/music-core-attendee/enhypen/**', async route => {
  const relative = decodeURIComponent(new URL(route.request().url()).pathname.replace('/music-core-attendee/enhypen/','')) || 'index.html';
  const file = path.resolve(base,'site/private-test',relative);
  if (!file.startsWith(path.resolve(base,'site/private-test')+path.sep)) return route.abort();
  try {
    return route.fulfill({body:await readFile(file),contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css'})[path.extname(file)] || 'text/plain'});
  } catch { return route.fulfill({status:404}); }
});
await context.route(origin+'/functions/v1/attendee-private-test', route => {
  if (route.request().method()==='OPTIONS') return route.fulfill({status:204,headers:{'access-control-allow-origin':host,'access-control-allow-headers':'authorization,content-type,x-admin-request','access-control-allow-methods':'POST,OPTIONS'}});
  const action = route.request().postDataJSON().action;
  if (action==='preview') return respond(route,{ok:true,open:true,ended:false,preview:false});
  if (action==='lookup') return respond(route,{ok:true,selection,ticket:'synthetic-ticket',number:selection==='primary'?'452':undefined});
  if (action==='registration') {
    reads++;
    if (selection==='withdrawn') return respond(route,{ok:false,code:'WINNER_MISSING'},403);
    return respond(route,{ok:true,selection,number:selection==='primary'?'452':undefined,nickname:'Synthetic Fan',agreed:true,expired:true,preview:false,checkIn:true});
  }
  return route.abort();
});

async function lookup() {
  await page.goto(host+'/music-core-attendee/enhypen/');
  await page.locator('#lookup').waitFor({state:'visible'});
  await page.locator('#email').fill('synthetic@example.invalid');
  await page.locator('#nickname').fill('Synthetic Fan');
  await page.locator('#submit').click();
  await page.waitForURL('**/registration.html');
  await page.locator('#selection-badge').waitFor({state:'visible'});
}

try {
  await lookup();
  await page.locator('#lang').selectOption('ko');
  assert.equal(await page.locator('#number').textContent(),'452');
  assert.equal(await page.locator('#download-confirmation').isVisible(),true);
  assert.equal(await page.locator('#consent-form').isVisible(),false);
  assert.match(await page.locator('.guide-checkin-venue').textContent(),/경영센터.*투썸플레이스/);
  assert.match(await page.locator('.guide-venue').textContent(),/미디어센터.*공개홀/);
  assert.match(await page.locator('#guide-schedule').textContent(),/16:30–18:00.*451~500번/s);
  assert.doesNotMatch(await page.locator('#attendance-list').textContent(),/정보 입력 기한/);
  await mkdir(path.join(base,'qa-screenshots'),{recursive:true});
  await page.screenshot({path:path.join(base,'qa-screenshots/enhypen-venue.png')});
  const priorReads = reads;
  const download = page.waitForEvent('download');
  await page.locator('#download-confirmation').click();
  const image = await download;
  const bytes = await readFile(await image.path());
  assert.equal(image.suggestedFilename(),'ENHYPEN-confirmation-452.png');
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[1080,1440]);
  assert(reads>priorReads,'download revalidates the current winner record');

  selection='reserve';
  await lookup();
  assert.equal(await page.locator('#number-card').isVisible(),false);
  assert.equal(await page.locator('#download-confirmation').isVisible(),false);
  selection='primary';
  await lookup();
  assert.equal(await page.locator('#number').textContent(),'452');
  selection='withdrawn';
  await page.locator('#download-confirmation').click();
  await page.locator('#download-status').waitFor({state:'visible'});
  assert.equal(await page.locator('#number-card').isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log('PASS ENHYPEN venue result, promoted reserve, current-roster check and PNG download');
} finally {
  await browser.close();
}
