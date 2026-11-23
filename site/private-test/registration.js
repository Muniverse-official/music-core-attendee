const form = byId('consent-form');
const country = byId('country');
const fields = byId('registration-fields');
const checkboxes = [byId('collect-consent'),byId('disclose-consent')];
const ticket = stored(ticketKey);
let winner;
let gateKey = 'loading';
let message = '';
let busy = false;

function syncFields(copy = consentCopy[lang.value]) {
  const other = form.elements['nationality-mode'].value === 'OTHER';
  const koreanPhone = form.elements['phone-mode'].value === 'KR';
  byId('country-wrap').hidden = !other;
  country.disabled = !other;
  country.required = other;
  for (const [prefix,show] of [['korean',koreanPhone],['intl',!koreanPhone]]) {
    byId(`${prefix}-phone-wrap`).hidden = !show;
    byId(`${prefix}-phone`).disabled = !show;
    byId(`${prefix}-phone`).required = show;
  }
  byId('phone-hint').textContent = koreanPhone ? copy.krHint : copy.intlHint;
  const unlocked = checkboxes.every(box => box.checked);
  fields.hidden = !unlocked;
  fields.disabled = !unlocked;
  byId('agree').disabled = busy || Boolean(winner?.preview);
  byId('lookup-again').setAttribute('aria-disabled',String(busy));
}

function renderTerms(id, terms) {
  byId(id).replaceChildren(...terms.map(([label,value]) => {
    const row=document.createElement('div'), name=document.createElement('dt'), content=document.createElement('dd');
    name.textContent=label; content.textContent=value; row.append(name,content);
    return row;
  }));
}

function renderAttendance(copy) {
  const scheduleTimes = ['16:40–18:00','18:00–18:50','18:50–19:20','19:30–21:30'];
  renderTerms('guide-schedule', scheduleTimes.map((time, i) => [time,copy.guideSchedule[i]]));
  byId('attendance-list').replaceChildren(...copy.guideSections.map(([label,items]) => {
    const group=document.createElement('div');
    if (label) {const heading=document.createElement('h4'); heading.textContent=label; group.append(heading);}
    const list=document.createElement('ul');
    for (const text of items) {const item=document.createElement('li'); item.textContent=text; list.append(item);}
    group.append(list);
    return group;
  }));
}

function render() {
  const copy = {...translations[lang.value],...consentCopy[lang.value],...consentTerms[lang.value],...winnerGuide[lang.value],...confirmationCopy[lang.value]};
  document.documentElement.lang = lang.value;
  document.querySelectorAll('[data-copy]').forEach(el => {el.textContent=copy[el.dataset.copy] || '';});
  byId('title').textContent = copy[winner?.checkIn ? 'confirmationTitle' : 'registrationTitle'];
  byId('winner-heading').textContent = copy[winner?.checkIn ? 'confirmationHeading' : 'winnerHeading'];
  byId('gate').textContent = copy[gateKey] || '';
  const reserve = winner?.selection === 'reserve';
  const primary = winner?.selection === 'primary';
  byId('selection-badge').hidden = !winner;
  byId('selection-badge').textContent = copy[primary ? 'primaryBadge' : 'reserveBadge'] || '';
  byId('selection-badge').dataset.selection = winner?.selection || '';
  byId('reserve-notice').hidden = !reserve || winner.agreed;
  byId('reserve-notice').textContent = winner?.checkIn ? copy.reservePending : copy.reserveRegistration;
  byId('number').textContent = winner?.number || '';
  byId('winner-nickname').textContent = winner?.nickname ? `${copy.nickname} · ${winner.nickname}` : '';
  byId('number-card').hidden = !primary || !winner.number;
  byId('number-help').hidden = !winner?.agreed;
  byId('download-confirmation').hidden = !primary || !winner.agreed || !winner.number || winner.preview;
  byId('winner-section').hidden = !winner;
  byId('attendance-info').hidden = reserve;
  byId('consent-requirement').hidden = Boolean(winner?.checkIn);
  byId('eligibility-notice').hidden = Boolean(winner?.checkIn);
  form.hidden = !winner || winner.checkIn || winner.agreed || winner.expired;
  const statusKey = winner?.agreed ? (reserve ? 'reserveAccepted' : 'accepted') : winner?.checkIn && primary ? 'primaryPending' : winner?.expired ? 'expired' : '';
  byId('winner-status').textContent = copy[message || statusKey] || '';
  byId('winner-status').dataset.pending = String(primary && winner.checkIn && !winner.agreed);
  byId('deadline').textContent = winner?.deadline && !winner.agreed ? `${copy.deadlineText} · ${new Intl.DateTimeFormat(lang.value,{timeZone:'Asia/Seoul',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(winner.deadline))} (KST)` : '';
  byId('japan-safeguards').hidden = lang.value !== 'ja';
  byId('us-notice').hidden = lang.value !== 'en';
  byId('preview-note').hidden = !winner?.preview;
  renderTerms('collection-terms',copy.collectionTerms);
  renderTerms('disclosure-terms',copy.disclosureTerms);
  renderAttendance(copy);
  if (country.dataset.language !== lang.value) {
    const selected=country.value;
    const names=new Intl.DisplayNames([lang.value],{type:'region'}), sort=new Intl.Collator(lang.value);
    const regions=countryCodes.filter(code=>code !== 'KR').map(code=>[code,names.of(code) || code]);
    regions.sort((a,b)=>sort.compare(a[1],b[1]));
    country.replaceChildren(new Option(copy.country,''),...regions.map(([code,label])=>new Option(label,code)));
    country.value=selected;
    country.dataset.language=lang.value;
  }
  syncFields(copy);
}

async function openRegistration() {
  if (!ticket) {gateKey='registrationExpired'; render(); return;}
  try {
    winner = await request({action:'registration',ticket},true);
    gateKey = winner.preview ? 'preview' : '';
    if (winner.contactEmail) byId('contact-email').value = winner.contactEmail;
    void request({action:'preview'},true).then(showPoster).catch(()=>{});
  } catch (error) {
    gateKey=error.message==='ANNOUNCEMENT_CLOSED' ? await closedGate() : ['SESSION_EXPIRED','UNAUTHORIZED','WINNER_MISSING'].includes(error.message) ? 'registrationExpired' : 'failed';
  }
  render();
}

form.addEventListener('change',()=>syncFields());
byId('lookup-again').onclick = event => { if (busy) event.preventDefault(); else save(ticketKey,''); };
byId('download-confirmation').onclick = async () => {
  const button = byId('download-confirmation');
  if (button.disabled || !ticket) return;
  button.disabled = true;
  byId('download-status').textContent = '';
  let refreshed = false;
  try {
    // A saved image may outlive a withdrawal. Check the live roster each time.
    const fresh = await request({action:'registration',ticket},true);
    winner = fresh;
    refreshed = true;
    render();
    if (fresh.selection !== 'primary' || !fresh.agreed || !fresh.number || fresh.preview) throw new Error('NOT_CONFIRMED');
    const copy = {...translations[lang.value],...confirmationCopy[lang.value]};
    await downloadConfirmationImage(fresh,copy);
  } catch {
    if (!refreshed) { winner = undefined; render(); }
    byId('download-status').textContent = confirmationCopy[lang.value].confirmationUnavailable;
  } finally { button.disabled = false; }
};
form.onsubmit = async event => {
  event.preventDefault();
  if (!winner || winner.preview || winner.agreed || winner.expired || busy || fields.disabled) return;
  busy=true; message=''; syncFields();
  try {
    const phoneMode=form.elements['phone-mode'].value;
    await request({action:'consent',ticket,name:byId('legal-name').value,phoneMode,
      phone:byId(phoneMode==='KR'?'korean-phone':'intl-phone').value,birthDate:byId('birth-date').value,
      contactEmail:byId('contact-email').value,nationality:form.elements['nationality-mode'].value==='KR'?'KR':country.value,
      xAccount:byId('x-account').value,language:lang.value,collectionAgreed:checkboxes[0].checked,agreed:checkboxes[1].checked,version:'2026-11-19-v3'});
    winner.agreed=true;
    form.reset();
  } catch (error) {
    if (error.message==='CONSENT_DEADLINE') winner.expired=true;
    else message={SESSION_EXPIRED:'registrationExpired',ANNOUNCEMENT_CLOSED:'closed',RATE_LIMITED:'rate',INVALID_FIELDS:'formInvalid',INVALID_PHONE:'phoneInvalid',INVALID_X:'xInvalid'}[error.message] || 'failed';
  } finally {busy=false; render(); byId('winner-status').focus();}
};

setupLanguage(render);
render();
void openRegistration();
