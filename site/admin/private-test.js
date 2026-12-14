function createEnhypenAdmin({getToken, onExpired, beforeSwitch}) {
  const api = 'https://kkaoerbblpuszptiibvo.supabase.co/functions/v1/attendee-private-test';
  const dashboard = document.getElementById('dashboard');
  const tabs = dashboard.querySelector('nav[aria-label="프로그램 선택"]');
  const tab = document.createElement('button');
  tab.type = 'button';
  tab.hidden = true;
  tab.setAttribute('aria-pressed', 'false');
  tabs.append(tab);
  const fingerTab = document.createElement('button');
  fingerTab.type = 'button';
  fingerTab.textContent = '4. 아이돌 핑거왕';
  fingerTab.id = 'fingerKingTab';
  fingerTab.setAttribute('aria-pressed', 'false');
  fingerTab.setAttribute('aria-controls', 'fingerKingPanel');
  tabs.append(fingerTab);
  const kingTab = document.createElement('button');
  kingTab.type = 'button';
  kingTab.textContent = '5. 핑거왕중왕';
  kingTab.id = 'fingerKingOfKingsTab';
  kingTab.setAttribute('aria-pressed', 'false');
  kingTab.setAttribute('aria-controls', 'fingerKingOfKingsPanel');
  tabs.append(kingTab);
  const existing = document.createElement('div');
  const settings = dashboard.querySelector('.extra');
  dashboard.insertBefore(existing, tabs.nextElementSibling);
  while (existing.nextElementSibling && existing.nextElementSibling !== settings) existing.append(existing.nextElementSibling);
  const panel = document.createElement('section');
  panel.className = 'card';
  panel.hidden = true;
  panel.innerHTML = `<div class="section-head"><div><h2 id="privateTestTitle">비공개 테스트</h2><span id="enhypenTestStatus" class="badge"></span></div><button id="enhypenTestRefresh" class="secondary" type="button">새로고침</button></div>
  <div class="actions"><button id="enhypenTestOpen" type="button">당첨 발표 페이지 열기</button><button id="enhypenTestPause" class="secondary" type="button">공개로 전환</button></div>
  <p id="enhypenVisibilityNote" class="muted small"></p>
  <form id="enhypenSchedule"><div class="section-head"><h3>발표 기간</h3><span class="badge">한국시간 KST</span></div>
    <div class="form-grid"><label>공개 시작시간 (한국시간)<input id="enhypenStartAt" type="datetime-local" required></label><label>마감시간 (한국시간)<input id="enhypenEndAt" type="datetime-local" required></label></div>
    <p class="muted small">발표 기간에는 당첨 조회와 정보 제출이 가능합니다. 발표 마감 후에도 11월 25일까지 현장 확인을 위한 당첨 조회만 가능합니다. 비공개로 전환하면 조회도 중단됩니다.</p>
    <button id="enhypenScheduleSave" type="submit">발표 기간 저장</button><p id="enhypenScheduleMessage" role="status" class="message"></p>
  </form><div class="divider"></div>
  <p id="enhypenTestMessage" role="status" class="message"></p>
  <nav class="tabs" aria-label="엔하이픈 당첨 구분"><button type="button" data-enhypen-kind="primary" aria-pressed="true">본 당첨 <span id="enhypenPrimaryCount">0</span></button><button type="button" data-enhypen-kind="reserve" aria-pressed="false">예비 당첨 <span id="enhypenReserveCount">0</span>/30</button><button type="button" data-enhypen-kind="withdrawn" aria-pressed="false">방청 취소</button></nav>
  <form id="enhypenImport"><label>당첨자 명단 붙여넣기<textarea id="enhypenRows" rows="5" required></textarea></label><p id="enhypenFormat" class="muted small"></p><button type="submit">명단 추가</button></form>
  <div class="section-head"><h2 id="enhypenListTitle">본 당첨자 명단</h2><div class="actions"><button id="enhypenCsv" class="secondary" type="button">이 목록 CSV</button><button id="enhypenWeverseCsv" class="secondary" type="button">위버스 제공용 CSV</button></div></div>
  <div class="filters"><input id="enhypenSearch" type="search" aria-label="이메일·닉네임·번호 검색" placeholder="이메일·닉네임·번호 검색"><select id="enhypenFilter" aria-label="정보 등록 상태"><option value="all">전체 상태</option><option value="agreed">등록 완료</option><option value="pending">미등록</option></select><span id="enhypenVisible" class="muted" aria-live="polite"></span></div>
  <div class="table-wrap" tabindex="0" aria-label="엔하이픈 당첨자 명단"><table><thead><tr><th>가입 이메일</th><th>닉네임</th><th>개인 당첨 번호</th><th>정보 등록 상태</th><th>이름</th><th>생년월일</th><th>국적</th><th>연락처</th><th>번호 구분</th><th>안내용 이메일</th><th>X 계정</th><th>관리</th></tr></thead><tbody id="enhypenTable"></tbody></table></div>
  <p id="enhypenEmpty" class="empty">등록된 명단이 없습니다.</p>
  <dialog id="enhypenNumber" aria-labelledby="enhypenNumberTitle"><form id="enhypenNumberForm"><h2 id="enhypenNumberTitle"></h2><p id="enhypenNumberName"></p><label>개인 당첨 번호<input id="enhypenNumberValue" type="text" inputmode="text" pattern="[A-Za-z0-9]{1,16}" maxlength="16" required></label><p class="muted small">현재 본 당첨 번호와 중복되지 않는 영문·숫자 1~16자를 입력하세요. 취소된 당첨자의 번호는 다시 사용할 수 있습니다.</p><p id="enhypenPromoteNote" class="muted small" hidden></p><p id="enhypenNumberMessage" role="status" class="message"></p><div class="actions"><button id="enhypenNumberCancel" class="secondary" type="button">취소</button><button type="submit">저장</button></div></form></dialog>`;
  dashboard.insertBefore(panel, settings);
  const fingerPanel = document.createElement('section');
  fingerPanel.className = 'finger-admin-pane';
  fingerPanel.id = 'fingerKingPanel';
  fingerPanel.hidden = true;
  fingerPanel.setAttribute('aria-labelledby', 'fingerKingTitle');
  fingerPanel.innerHTML = `<div class="finger-admin-heading"><h2 id="fingerKingTitle">아이돌 핑거왕</h2><div class="actions">
      <a href="../finger-king/" target="_blank" rel="noopener noreferrer">당첨자 조회 페이지 ↗</a>
      <a href="../finger-king/?preview=delivery" target="_blank" rel="noopener noreferrer">배송지 입력창 검수 ↗</a>
    </div></div>
    <p id="fingerKingMessage" role="status" class="message error"></p>
    <div id="fingerKingWorkspace"></div>`;
  const fingerWorkspace = fingerPanel.querySelector('#fingerKingWorkspace');
  const kingPanel = document.createElement('section');
  kingPanel.className = 'finger-admin-pane';
  kingPanel.id = 'fingerKingOfKingsPanel';
  kingPanel.hidden = true;
  kingPanel.innerHTML = `<div class="finger-admin-heading"><h2>핑거왕중왕</h2><div class="actions"><a href="../finger-king-king/" target="_blank" rel="noopener noreferrer">당첨자 조회 페이지 ↗</a></div></div><p id="fingerKingOfKingsMessage" role="status" class="message error"></p><div id="fingerKingOfKingsWorkspace"></div>`;
  dashboard.insertBefore(kingPanel, settings);
  const kingWorkspace = kingPanel.querySelector('#fingerKingOfKingsWorkspace');
  let fingerModule, fingerImport, fingerOperation = 0;
  dashboard.insertBefore(fingerPanel, settings);
  const message = document.getElementById('enhypenTestMessage');
  const pause = document.getElementById('enhypenTestPause');
  const open = document.getElementById('enhypenTestOpen');
  const refresh = document.getElementById('enhypenTestRefresh');
  const get = id => document.getElementById(id);
  const schedule = get('enhypenSchedule');
  const startAt = get('enhypenStartAt');
  const endAt = get('enhypenEndAt');
  const input = get('enhypenRows');
  const dialog = get('enhypenNumber');
  const numberInput = get('enhypenNumberValue');
  const kindButtons = [...panel.querySelectorAll('[data-enhypen-kind]')];
  let kind = 'primary';
  let editing;
  let active = false;
  let state;
  let operation = 0;
  let loading = false;
  let expiryTimer;
  let statusTimer;
  const errors = {CAPACITY:'등록 가능한 인원을 초과했습니다. 한 번에 최대 500명, 예비 당첨은 총 30명까지 입력할 수 있습니다.', DUPLICATE_NUMBER:'이미 부여된 당첨 번호입니다.', DUPLICATE_WINNER:'이미 등록된 이메일·닉네임 조합이 있습니다.', INVALID_FIELDS:'이메일과 닉네임 형식을 확인해 주세요.', INVALID_NUMBER:'당첨 번호는 영문·숫자 1~16자로 입력하세요.', INVALID_DEADLINE:'정보 입력 기한을 현재 시각 이후, 11월 25일 이내로 지정해 주세요.', INVALID_WINDOW:'시작시간과 마감시간을 모두 입력하고 마감시간을 시작시간보다 늦게 지정해 주세요.', INVALID_SCHEDULE:'시작시간과 마감시간을 확인해 주세요.', INVALID_TRANSITION:'현재 상태에서는 변경할 수 없습니다. 명단을 새로고침해 주세요.', NO_PRIMARY:'본 당첨자를 추가한 뒤 공개할 수 있습니다.', WINNER_MISSING:'명단에 없는 당첨자입니다.'};

  const kstInput = value => {
    const time = Date.parse(value || '');
    return Number.isFinite(time) ? new Date(time + 9 * 3600000).toISOString().slice(0, 16) : '';
  };
  const kstTimestamp = value => `${value}:00+09:00`;
  function renderAnnouncementStatus() {
    if (!state) return;
    const published = state.published === true;
    const now = Date.now();
    const start = Date.parse(state.startAt);
    const end = Date.parse(state.endAt);
    const venueOpen = published && (!state.startAt || now >= start) && now < Date.parse('2026-11-26T00:00:00+09:00');
    const status = !published ? '비공개' : venueOpen && now >= end ? '현장 조회 가능 · 정보 입력 마감' : now >= end ? '마감' : now < start ? '공개 예약 · 시작 전' : '공개 중';
    const badge = get('enhypenTestStatus');
    badge.textContent = status;
    badge.classList.toggle('live', status === '공개 중' || status.startsWith('현장 조회'));
    pause.textContent = published ? '비공개로 전환' : '공개로 전환';
    get('enhypenVisibilityNote').textContent = published
      ? venueOpen && now >= end ? '공개 설정 · 현장 조회 가능. 개인정보 제출은 종료되었습니다.' : '공개 설정 · 공개. 발표 기간 중 당첨 조회와 정보 제출이 가능합니다.'
      : '공개 설정 · 비공개. 관리자 미리보기만 가능합니다.';
  }
  const scheduleChanged = () => Boolean(state && (startAt.value !== kstInput(state.startAt) || endAt.value !== kstInput(state.endAt)));

  function setLoading(value) {
    loading = value;
    pause.disabled = loading || !state;
    refresh.disabled = loading;
    open.disabled = loading || !state;
    startAt.disabled = endAt.disabled = get('enhypenScheduleSave').disabled = loading || !state;
    get('enhypenImport').querySelector('button').disabled = loading || !state;
    get('enhypenNumberForm').querySelectorAll('button').forEach(button => { button.disabled = loading; });
    panel.querySelectorAll('#enhypenTable button').forEach(button => { button.disabled = loading; });
  }

  async function request(body) {
    const token = getToken();
    if (!token) throw new Error('관리자 로그인이 필요합니다.');
    const result = await fetch(api, {
      method: 'POST', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
      headers: {authorization: `Bearer ${token}`, 'content-type':'application/json', 'x-admin-request':'1'},
      body: JSON.stringify(body), signal: AbortSignal.timeout(20000),
    });
    if (result.status === 401 && token === getToken()) onExpired();
    const data = await result.json();
    if (!result.ok || !data.ok) throw new Error(errors[data.code] || `명단을 불러오거나 저장하지 못했습니다. (${data.code || result.status})`);
    return data;
  }

  function render(next) {
    state = next;
    startAt.value = kstInput(state.startAt);
    endAt.value = kstInput(state.endAt);
    renderAnnouncementStatus();
    get('enhypenPrimaryCount').textContent = state.winners.filter(row => row.selection === 'primary').length;
    get('enhypenReserveCount').textContent = state.winners.filter(row => row.selection === 'reserve').length;
    renderList();
  }

  function visibleRows() {
    const query = get('enhypenSearch').value.trim().toLowerCase();
    const status = get('enhypenFilter').value;
    return state.winners.filter(row => row.selection === kind && [row.email,row.nickname,row.winner_number].some(value => value?.toLowerCase().includes(query)) && (kind === 'withdrawn' || status === 'all' || (status === 'agreed') === Boolean(row.consent)));
  }

  function registrationValues(row) {
    const c = row.consent;
    if (!c) return ['','','','','','',''];
    return [c.legal_name,c.birth_date,c.nationality,c.phone,c.phone_mode === 'KR' ? '한국 번호' : '해외 번호',c.contact_email,c.x_account];
  }

  function renderList() {
    const rows = visibleRows();
    get('enhypenListTitle').textContent = {primary:'본 당첨자 명단',reserve:'예비 당첨자 명단',withdrawn:'방청 취소 명단'}[kind];
    get('enhypenFilter').hidden = kind === 'withdrawn';
    get('enhypenVisible').textContent = `${rows.length}명`;
    get('enhypenCsv').disabled = !rows.length;
    get('enhypenWeverseCsv').hidden = kind !== 'primary';
    get('enhypenWeverseCsv').disabled = !state.winners.some(row => row.selection === 'primary' && row.consent);
    kindButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.enhypenKind === kind)));
    get('enhypenImport').hidden = kind === 'withdrawn';
    get('enhypenFormat').textContent = kind === 'primary' ? '한 줄에 이메일, 닉네임, 영문·숫자 번호를 입력하세요. 엑셀에서 세 열을 복사해 붙여넣을 수도 있습니다.' : '한 줄에 이메일, 닉네임을 입력하세요. 개인 번호는 본 당첨 전환 시 지정합니다.';
    input.placeholder = kind === 'primary' ? 'fan@example.com, 닉네임, M1' : 'fan@example.com, 닉네임';
    get('enhypenEmpty').hidden = Boolean(rows.length);
    get('enhypenTable').replaceChildren(...rows.map(row => {
      const tr = document.createElement('tr');
      for (const value of [row.email, row.nickname, row.winner_number, row.consent ? '등록 완료' : '미등록', ...registrationValues(row)]) {
        const td = document.createElement('td');
        td.textContent = value || '—';
        tr.append(td);
      }
      const actions = document.createElement('td');
      const add = (label, handler) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'secondary';
        button.textContent = label;
        button.onclick = handler;
        actions.append(button);
      };
      if (kind === 'primary') {
        add('번호 수정', () => editNumber(row, 'number'));
        add('방청 취소', () => { if (confirm(`${row.nickname} 님의 방청을 취소할까요?`)) void run({action:'withdraw', id:row.id}); });
      }
      if (kind === 'reserve') add('본 당첨 전환', () => editNumber(row, 'promote'));
      if (!state.published) add('삭제', () => { if (confirm(`${row.nickname} 님을 명단에서 삭제할까요?`)) void run({action:'remove', id:row.id}); });
      tr.append(actions);
      return tr;
    }));
  }

  function editNumber(row, action) {
    editing = {action, id:row.id};
    get('enhypenNumberTitle').textContent = action === 'promote' ? '본 당첨 전환 및 번호 지정' : '개인 당첨 번호 수정';
    get('enhypenNumberName').textContent = row.nickname;
    numberInput.value = row.winner_number || '';
    const note = get('enhypenPromoteNote');
    note.hidden = action !== 'promote';
    note.textContent = row.consent
      ? '기존에 등록한 방청자 정보가 그대로 유지됩니다.'
      : '이 예비당첨자는 방청자 정보 미등록 상태입니다. 당첨자 페이지의 신규 정보 입력 기간은 종료되었습니다.';
    get('enhypenNumberMessage').textContent = '';
    dialog.showModal();
  }

  function parseList(text) {
    const required = kind === 'primary' ? 3 : 2;
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (/^"?(이메일|email)"?\s*[,\t]/i.test(lines[0] || '')) lines.shift();
    return lines.map((line, i) => {
      const columns = line.includes('\t') ? line.split('\t') : (line.match(/(?:"(?:[^"]|"")*"|[^,]*)(?:,|$)/g) || []).filter(Boolean).map(value => value.replace(/,$/, ''));
      const [email,nickname,number] = columns.map(value => value.trim().replace(/^"(.*)"$/, '$1').replace(/""/g, '"'));
      if (columns.length !== required || !email || !nickname || (required === 3 && !/^[A-Za-z0-9]{1,16}$/.test(number || ''))) throw new Error(`${i + 1}번째 줄의 이메일·닉네임${required === 3 ? '·번호' : ''}를 확인해 주세요.`);
      return {email,nickname,number:number?.toUpperCase()};
    });
  }

  async function run(body, success) {
    if (loading || !active) return;
    const id = ++operation;
    const token = getToken();
    setLoading(true);
    const feedback = dialog.open ? get('enhypenNumberMessage') : body.action === 'schedule' ? get('enhypenScheduleMessage') : message;
    feedback.textContent = '처리 중…';
    feedback.classList.remove('error');
    try {
      if (body.action !== 'state') await request(body);
      const data = await request({action:'state'});
      if (!active || id !== operation || token !== getToken()) return;
      render(data);
      feedback.textContent = '';
      success?.();
    } catch (error) {
      if (id === operation && active) {
        feedback.textContent = error.message;
        feedback.classList.add('error');
      }
    } finally {
      if (id === operation) setLoading(false);
    }
  }

  function leave() {
    ++operation;
    ++fingerOperation;
    clearInterval(statusTimer);
    fingerModule?.unmountFingerAdmin();
    active = false;
    state = undefined;
    input.value = '';
    get('enhypenSearch').value = '';
    get('enhypenFilter').value = 'all';
    get('enhypenTable').replaceChildren();
    if (dialog.open) dialog.close();
    editing = undefined;
    setLoading(false);
    panel.hidden = true;
    fingerPanel.hidden = true;
    kingPanel.hidden = true;
    fingerPanel.querySelector('#fingerKingMessage').textContent = '';
    fingerTab.setAttribute('aria-pressed', 'false');
    kingTab.setAttribute('aria-pressed', 'false');
    existing.hidden = false;
    tab.setAttribute('aria-pressed', 'false');
  }

  tab.onclick = async () => {
    if (active || !getToken() || !await beforeSwitch()) return;
    leave();
    active = true;
    existing.hidden = true;
    panel.hidden = false;
    tab.setAttribute('aria-pressed', 'true');
    document.querySelectorAll('[data-program]').forEach(button => button.setAttribute('aria-pressed', 'false'));
    await run({action:'state'});
    if (active) statusTimer = setInterval(renderAnnouncementStatus, 30000);
  };
  fingerTab.onclick = async () => {
    if (!fingerPanel.hidden || !getToken() || !await beforeSwitch()) return;
    if (!confirmLeave()) return;
    const token = getToken();
    leave();
    const requestId = ++fingerOperation;
    existing.hidden = true;
    fingerPanel.hidden = false;
    fingerTab.setAttribute('aria-pressed', 'true');
    tabs.querySelectorAll('[data-program]').forEach(button => button.setAttribute('aria-pressed', 'false'));
    try {
      fingerModule = await (fingerImport ??= import('../finger-king/admin-embed.js').catch(error => { fingerImport = undefined; throw error; }));
      if (requestId === fingerOperation && !fingerPanel.hidden && token === getToken()) fingerModule.mountFingerAdmin(fingerWorkspace, token);
    } catch {
      if (requestId === fingerOperation) fingerPanel.querySelector('#fingerKingMessage').textContent = '핑거왕 관리 화면을 불러오지 못했습니다. 다른 탭을 선택한 뒤 다시 열어 주세요.';
    }
  };
  kingTab.onclick = async () => {
    if (!kingPanel.hidden || !getToken() || !await beforeSwitch()) return;
    if (!confirmLeave()) return;
    const token = getToken();
    leave();
    const requestId = ++fingerOperation;
    existing.hidden = true;
    kingPanel.hidden = false;
    kingTab.setAttribute('aria-pressed', 'true');
    tabs.querySelectorAll('[data-program]').forEach(button => button.setAttribute('aria-pressed', 'false'));
    try {
      fingerModule = await (fingerImport ??= import('../finger-king/admin-embed.js').catch(error => { fingerImport = undefined; throw error; }));
      if (requestId === fingerOperation && !kingPanel.hidden && token === getToken()) fingerModule.mountFingerAdmin(kingWorkspace, token, 'king');
    } catch {
      if (requestId === fingerOperation) kingPanel.querySelector('#fingerKingOfKingsMessage').textContent = '핑거왕중왕 관리 화면을 불러오지 못했습니다. 다른 탭을 선택한 뒤 다시 열어 주세요.';
    }
  };
  pause.onclick = () => {
    if (!state) return;
    if (scheduleChanged()) { get('enhypenScheduleMessage').textContent = '변경한 발표 기간을 먼저 저장해 주세요.'; get('enhypenScheduleMessage').classList.add('error'); return; }
    if (!state.published && !confirm('공개로 전환할까요? 지정한 발표 기간 동안 링크를 아는 당첨자가 결과를 확인할 수 있습니다.')) return;
    void run({action:'visibility', open:!state.published});
  };
  schedule.onsubmit = event => {
    event.preventDefault();
    const start = startAt.value;
    const end = endAt.value;
    const feedback = get('enhypenScheduleMessage');
    if (!start || !end || !Number.isFinite(Date.parse(kstTimestamp(start))) || !Number.isFinite(Date.parse(kstTimestamp(end))) || Date.parse(kstTimestamp(start)) >= Date.parse(kstTimestamp(end))) {
      feedback.textContent = errors.INVALID_WINDOW;
      feedback.classList.add('error');
      return;
    }
    feedback.classList.remove('error');
    void run({action:'schedule', startAt:kstTimestamp(start), endAt:kstTimestamp(end)}, () => { feedback.textContent = '발표 기간을 저장했습니다.'; });
  };
  refresh.onclick = () => {
    if (scheduleChanged() && !confirm('저장하지 않은 발표 기간 변경을 버리고 새로고침할까요?')) return;
    void run({action:'state'});
  };
  open.onclick = () => { location.assign('../enhypen/'); };
  kindButtons.forEach(button => { button.onclick = () => {
    if (!state || loading || kind === button.dataset.enhypenKind) return;
    if (input.value.trim() && !confirm('저장하지 않은 명단을 지우고 이동할까요?')) return;
    input.value = '';
    kind = button.dataset.enhypenKind;
    renderList();
  }; });
  get('enhypenImport').onsubmit = event => {
    event.preventDefault();
    try {
      const rows = parseList(input.value);
      if (!rows.length) throw new Error('추가할 당첨자를 입력해 주세요.');
      void run({action:'import', selection:kind, rows}, () => { input.value = ''; });
    } catch (error) { message.textContent = error.message; }
  };
  get('enhypenNumberCancel').onclick = () => dialog.close();
  dialog.addEventListener('cancel', event => { if (loading) event.preventDefault(); });
  get('enhypenNumberForm').onsubmit = event => {
    event.preventDefault();
    if (!editing) return;
    void run({...editing, number:numberInput.value.trim().toUpperCase()}, () => dialog.close());
  };
  for (const id of ['enhypenSearch','enhypenFilter']) get(id).oninput = () => { if (state) renderList(); };
  function download(rows, filename) {
    const cell = value => {
      const safe = String(value ?? '');
      return '"' + (/^[\s]*[=+@-]/.test(safe) ? "'" + safe : safe).replaceAll('"','""') + '"';
    };
    const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(row => row.map(cell).join(',')).join('\r\n')], {type:'text/csv;charset=utf-8'}));
    const anchor = document.createElement('a'); anchor.href=url; anchor.download=filename; anchor.click(); setTimeout(() => URL.revokeObjectURL(url),1000);
  }
  get('enhypenCsv').onclick = () => download([['가입 이메일','닉네임','개인 당첨 번호','정보 등록 상태','이름','생년월일','국적','연락처','번호 구분','방청 안내용 이메일','X 계정'],...visibleRows().map(row => [row.email,row.nickname,row.winner_number,row.consent?'등록 완료':'미등록',...registrationValues(row)])],`enhypen-${kind}.csv`);
  get('enhypenWeverseCsv').onclick = () => download([['이름','생년월일','연락처','개인 당첨 번호'],...state.winners.filter(row => row.selection === 'primary' && row.consent).map(row => [row.consent.legal_name,row.consent.birth_date,row.consent.phone,row.winner_number])],'enhypen-weverse.csv');

  function confirmLeave() {
    return !active || (!input.value.trim() && !scheduleChanged()) || confirm('저장하지 않은 엔하이픈 명단 또는 발표 기간을 버리고 이동할까요?');
  }

  return {
    leave,
    confirmLeave,
    get active() { return active || !fingerPanel.hidden || !kingPanel.hidden; },
    hide() { tab.hidden = true; leave(); },
    async enable() {
      if (!getToken()) return;
      tab.textContent = '3. ENHYPEN';
      document.getElementById('privateTestTitle').textContent = 'ENHYPEN';
      tab.hidden = false;
      // The private list contains personal data; fetch it only when this tab opens.
      if (location.hash === '#private-test' && !active) await tab.onclick();
    },
    expireAt(value) {
      clearTimeout(expiryTimer);
      if (!value) return;
      const delay = Date.parse(value) - Date.now();
      if (Number.isFinite(delay)) expiryTimer = setTimeout(onExpired, Math.max(0, delay));
    },
  };
}
