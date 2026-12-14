import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const base = path.resolve(import.meta.dirname, '..');
const host = 'https://muniverse-official.github.io';
const origin = 'https://kkaoerbblpuszptiibvo.supabase.co';
const browser = await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined});
const context = await browser.newContext({acceptDownloads:true});
const page = await context.newPage();
const requests = [], privateRequests = [], pageErrors = [];
page.on('pageerror', e => pageErrors.push(e.message));
const cfg = {event_date:'2026-11-21',event_date_tba:'false',registration_open_at:'2026-11-18T17:30:00+09:00',registration_close_at:'2026-11-19T11:00:00+09:00',show_event_date:'false',test_mode:'false',registration_paused:'false'};
const a='11111111-1111-4111-8111-111111111111', b='22222222-2222-4222-8222-222222222222', c='33333333-3333-4333-8333-333333333333';
const rounds={music_core:[{id:a,title:'971회차',program:'music_core',config:cfg,is_public:true,archived:false,version:1,primary_count:120,reserve_count:0,registered_count:120},{id:b,title:'972회차',program:'music_core',config:cfg,is_public:false,archived:false,version:1,primary_count:2,reserve_count:0,registered_count:0}],fans_pick:[{id:c,title:'2회차',program:'fans_pick',config:cfg,is_public:true,archived:false,version:1,primary_count:3,reserve_count:0,registered_count:0}]};
const winners={
 [a]:Array.from({length:120},(_,i)=>({id:'winner-'+i,round_id:a,email:`qa${i}@example.invalid`,nickname:`QA-${i}`,selection_type:'primary',submitted:true,name:`Tester ${i}`,x_account:`@qa${i}`,registered_at:'2026-11-18T03:00:00Z'})),
 [b]:Array.from({length:2},(_,i)=>({id:'draft-'+i,round_id:b,email:`draft${i}@example.invalid`,nickname:`DRAFT-${i}`,selection_type:'primary',submitted:false})),
 [c]:Array.from({length:3},(_,i)=>({id:'fan-'+i,round_id:c,email:`fan${i}@example.invalid`,nickname:`FAN-${i}`,selection_type:'primary',submitted:false}))
};
const kingId = '44444444-4444-4444-8444-444444444444';
const kingDraftId = '55555555-5555-4555-8555-555555555555';
const kingRoster = [
 { id:'60000001-6666-4666-8666-666666666666', nickname:'본 당첨 예시', selectionType:'primary', hasDelivery:true },
 { id:'60000002-6666-4666-8666-666666666666', nickname:'예비 당첨 예시 A', selectionType:'reserve', hasDelivery:true },
 { id:'60000003-6666-4666-8666-666666666666', nickname:'예비 당첨 예시 B', selectionType:'reserve', hasDelivery:false },
].map((row,index)=>({ ...row, account:`king${index+1}@example.invalid`, prize:'경품 예시', hasPersonalData:true,
 submittedAt:row.hasDelivery?Date.now()-30000:null, contactEmail:row.hasDelivery?`contact${index+1}@example.invalid`:'', xAccount:'' }));
const kingDraftRoster = [];
const kingRequests = [];
await context.route(host+'/music-core-attendee/admin/**',async route=>{
 const relative=decodeURIComponent(new URL(route.request().url()).pathname.replace('/music-core-attendee/admin/',''))||'index.html';
 const file=path.resolve(base,'site/admin',relative);
 if(!file.startsWith(path.resolve(base,'site/admin')+path.sep))return route.abort();
 try{const body=await readFile(file);return route.fulfill({body,contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css'})[path.extname(file)]||'text/plain'});}catch{return route.fulfill({status:404});}
});
await context.route(origin+'/**',route=>route.abort());
await context.route(host+'/music-core-attendee/finger-king/**',async route=>{
 const relative=decodeURIComponent(new URL(route.request().url()).pathname.replace('/music-core-attendee/finger-king/',''))||'index.html';
 const file=path.resolve(base,'site/finger-king',relative);
 if(!file.startsWith(path.resolve(base,'site/finger-king')+path.sep))return route.abort();
 try{const body=await readFile(file);return route.fulfill({body,contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css'})[path.extname(file)]||'text/plain'});}catch{return route.fulfill({status:404});}
});
await context.route(origin+'/functions/v1/finger-king?*',async route=>{
 const request=route.request();
 const headers={'access-control-allow-origin':host,'access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'POST,OPTIONS'};
 if(request.method()==='OPTIONS')return route.fulfill({status:204,headers});
 assert.equal(request.headers().authorization,'Bearer '+'a'.repeat(64));
 const action=new URL(request.url()).searchParams.get('action'), body=request.postDataJSON();
 kingRequests.push({action,body});
 let response;
 if(action==='admin-rounds'){
  const now=Date.now();
  response={rounds:[
   {id:kingId,title:'아이돌 핑거왕중왕 투표 (검수용)',kind:'king',phase:'open',published_at:now-120000,announce_at:now-120000,close_at:now+3600000,total:kingRoster.length,submitted:2,reserve_total:kingRoster.filter(row=>row.selectionType==='reserve').length},
   {id:kingDraftId,title:'예비 명단 등록 검수',kind:'king',phase:'draft',published_at:null,total:kingDraftRoster.length,submitted:0,reserve_total:kingDraftRoster.length},
  ]};
 }else if(action==='admin-winners')response={winners:body.id===kingId?kingRoster:kingDraftRoster};
 else if(action==='admin-export')response={csv:'접수번호\r\n검수용\r\n'};
 else if(action==='admin-promote'){
  const winner=kingRoster.find(row=>row.id===body.id&&row.selectionType==='reserve');
  assert(winner&&body.roundId===kingId&&body.confirm===true);
  winner.selectionType='primary'; response={id:winner.id};
 }else if(action==='admin-import'){
  assert.equal(body.id,kingDraftId); assert.equal(body.selectionType,'reserve');
  const [[account,nickname,prize]]=body.rows;
  kingDraftRoster.push({id:'76666666-6666-4666-8666-666666666666',account,nickname,prize,selectionType:'reserve',hasPersonalData:true});
  response={inserted:1,skipped:0};
 }else throw new Error('Unexpected King of Kings action: '+action);
 return route.fulfill({status:200,contentType:'application/json',headers,body:JSON.stringify(response)});
});
await context.route(origin+'/functions/v1/attendee-private-test',route=>{
 if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':host,'access-control-allow-headers':'authorization,content-type,x-admin-request'}});
 privateRequests.push(route.request().postDataJSON());
 return route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':host},body:JSON.stringify({ok:true,title:'3. ENHYPEN',open:false,published:false,startAt:null,endAt:'2026-11-26T00:00:00+09:00',winners:[]})});
});
await context.route(origin+'/functions/v1/attendee-admin',route=>{
 if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':host,'access-control-allow-headers':'authorization,content-type,x-admin-request'}});
 const body=route.request().postDataJSON(); requests.push(body);
 if(body.action==='login')return route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':host},body:JSON.stringify({ok:true,token:'a'.repeat(64),username:'admin'})});
 assert.equal(body.action,'get_scoped','The UI must not fetch full personal-data history');
 const id=body.round_id||({music_core:a,fans_pick:c})[body.program];
 const response={ok:true,username:'admin',expiresAt:new Date(Date.now()+3600000).toISOString(),serverTime:new Date().toISOString(),history:[],delivery:{}};
 for(const program of ['music_core','fans_pick'])response[program]={active_round_id:program==='music_core'?a:c,config:cfg,rounds:rounds[program],winners:program===body.program?winners[id]:[],loaded_round_id:program===body.program?id:null};
 return route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':host},body:JSON.stringify(response)});
});
try{
 await page.goto(host+'/music-core-attendee/admin/');
 await page.fill('#username','admin');await page.fill('#password','mock-only');await page.click('#loginButton');
 await page.locator('#dashboard').waitFor({state:'visible'});await page.waitForFunction(()=>document.body.getAttribute('aria-busy')==='false');
 assert.deepEqual(requests.filter(r=>r.action==='get_scoped').map(r=>r.program),['music_core']);
 assert.equal(privateRequests.length,0,'ENHYPEN data must not load on login');
 assert.equal(await page.locator('#selectedRoundTitle').textContent(),'971회차');
 assert.match(await page.locator('[data-round-id="'+b+'"] small').textContent(),/본 당첨 2명/);
 await page.click('#winnersTab');
 assert.equal(await page.locator('#winnerRows tr').count(),50);
 assert.equal(await page.locator('#winnerPageLabel').textContent(),'1 / 3');
 await page.click('#winnerNext');assert.equal(await page.locator('#winnerRows tr').count(),50);
 await page.click('#winnerNext');assert.equal(await page.locator('#winnerRows tr').count(),20);
 await page.fill('#search','QA-119');await page.waitForFunction(()=>document.querySelector('#visibleCount')?.textContent==='1명');
 assert.equal(await page.locator('#winnerRows tr').count(),1);
 await page.fill('#search','');await page.waitForFunction(()=>document.querySelector('#visibleCount')?.textContent==='120명');
 const downloaded=page.waitForEvent('download');await page.click('#exportCsv');const csv=await readFile(await (await downloaded).path(),'utf8');
 assert.equal(csv.trim().split('\r\n').length,121,'CSV keeps all filtered winners, across pages');
 await page.click('#attendeesTab');assert.equal(await page.locator('#attendeeRows tr').count(),50);
 await page.click('#attendeeNext');await page.click('#attendeeNext');assert.equal(await page.locator('#attendeeRows tr').count(),20);
 await page.fill('#attendeeSearch','@qa119');await page.waitForFunction(()=>document.querySelector('#attendeeCount')?.textContent==='1명');
 assert.equal(await page.locator('#attendeeRows tr').count(),1);
 await page.fill('#attendeeSearch','');await page.waitForFunction(()=>document.querySelector('#attendeeCount')?.textContent==='120명');
 const attendeeDownload=page.waitForEvent('download');await page.click('#exportAttendeesCsv');const attendeeCsv=await readFile(await (await attendeeDownload).path(),'utf8');
 assert.equal(attendeeCsv.trim().split('\r\n').length,121,'Attendee CSV keeps all filtered registrations, across pages');
 await page.click('[data-round-id="'+b+'"]');await page.waitForFunction(()=>document.querySelector('#selectedRoundTitle')?.textContent==='972회차'&&document.body.getAttribute('aria-busy')==='false');
 assert.equal(requests.filter(r=>r.action==='get_scoped').at(-1).round_id,b);
 await page.click('[data-program="fans_pick"]');await page.waitForFunction(()=>document.querySelector('#selectedRoundTitle')?.textContent==='2회차'&&document.body.getAttribute('aria-busy')==='false');
 assert.equal(requests.filter(r=>r.action==='get_scoped').at(-1).program,'fans_pick');
 assert.equal(privateRequests.length,0);
 await page.getByRole('button',{name:'3. ENHYPEN'}).click();await page.waitForFunction(()=>document.querySelector('#privateTestTitle')?.textContent==='ENHYPEN'&&document.querySelector('#enhypenTestStatus')?.textContent==='비공개');
 assert.equal(privateRequests.length,1,'ENHYPEN data loads only on tab open');
 await page.getByRole('button',{name:'5. 핑거왕중왕'}).click();
 const kingPanel=page.locator('#fingerKingOfKingsPanel');
 await kingPanel.waitFor({state:'visible'});
 assert.equal(await page.locator('#fingerKingPanel').isVisible(),false);
 const kingList=kingPanel.locator('.winner-table tbody');
 await kingList.getByText('본 당첨 예시',{exact:true}).waitFor();
 assert.equal(await kingList.locator('tr').count(),1);
 await Promise.all([page.waitForEvent('download'),kingPanel.getByRole('button',{name:'배송용 CSV ↓',exact:true}).click()]);
 assert.equal(kingRequests.findLast(call=>call.action==='admin-export').body.selectionType,'primary');
 await kingPanel.getByRole('button',{name:'예비 당첨자 (2)',exact:true}).click();
 assert.equal(await kingList.locator('tr').count(),2);
 assert.equal(await kingList.getByText('본 당첨 예시',{exact:true}).count(),0);
 await page.setViewportSize({width:1440,height:900});
 await mkdir(path.join(base,'qa-screenshots'),{recursive:true});
 await page.screenshot({path:path.join(base,'qa-screenshots/king-admin-reserve.png'),fullPage:true});
 await Promise.all([page.waitForEvent('download'),kingPanel.getByRole('button',{name:'예비 제출 정보 CSV ↓',exact:true}).click()]);
 assert.equal(kingRequests.findLast(call=>call.action==='admin-export').body.selectionType,'reserve');
 const reserveRow=kingList.getByRole('row').filter({hasText:'예비 당첨 예시 A'});
 page.once('dialog',dialog=>dialog.accept());
 await reserveRow.getByRole('button',{name:'본 당첨자로 전환'}).click();
 await kingPanel.getByRole('button',{name:'예비 당첨자 (1)',exact:true}).waitFor();
 assert.equal(await kingList.locator('tr').count(),1);
 await kingPanel.getByRole('button',{name:'본 당첨자 (2)',exact:true}).click();
 await kingList.getByText('예비 당첨 예시 A',{exact:true}).waitFor();
 await kingPanel.getByRole('button',{name:/예비 명단 등록 검수/}).click();
 await kingPanel.getByRole('button',{name:'예비 당첨자 (0)',exact:true}).click();
 await kingPanel.getByLabel('등록할 명단').fill('draft@example.invalid,예비 등록 예시,경품 예시');
 await kingPanel.getByRole('button',{name:'예비 당첨자 등록',exact:true}).click();
 await kingList.getByText('예비 등록 예시',{exact:true}).waitFor();
 assert.deepEqual(pageErrors,[]);
 console.log('PASS scoped admin requests, winner and attendee paging, filtered CSV, and King of Kings reserve registration, exports and promotion');
}finally{await browser.close()}
