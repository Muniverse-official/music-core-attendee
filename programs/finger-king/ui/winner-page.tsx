"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ClientError, fetchStatus, post } from "./finger-client";
import { countryCodes, formatKst, PRIVACY_URL, SUPPORT_EMAIL, internationalMailNotice, taiwanShippingNotice, shippingFields, type KingUnavailable, type Language, type ReleaseState, type SelectionType, type WinnerMatch } from "../../../supabase/functions/finger-king/finger";
import { reserveCopy, shippingCopy, winnerCopy } from "./winner-copy";

type DeliveryPreview = { country: string; sample: WinnerMatch };

export function Brand() {
  return <a className="brand" href={location.pathname.includes("finger-king-king") ? "/music-core-attendee/finger-king-king/" : "/music-core-attendee/finger-king/"}>
    <img src="/music-core-attendee/finger-king/assets/muniverse-logo.svg" alt="Muniverse" width={163} height={26} />
  </a>;
}

function Field({ label, children, optional }: { label: string; children: ReactNode; optional?: string }) {
  return <label className="field"><span>{label}{optional && <small> ({optional})</small>}</span>{children}</label>;
}

export function WinnerPage({ admin, initialState, preview, previewEmpty = false }: { admin: boolean; initialState: ReleaseState | null; preview?: DeliveryPreview; previewEmpty?: boolean }) {
  const king = location.pathname.includes("finger-king-king");
  const [language, setLanguage] = useState<Language>("ko");
  const t = winnerCopy[language];
  const [groups, setGroups] = useState(previewEmpty ? [{ id: "00000000-0000-4000-8000-000000000001", name: "아이돌 핑거왕중왕 투표", kind: "king" as const, announceAt: Date.now() - 60_000, closeAt: Date.now() + 86_400_000 }] : initialState?.groups.filter((group) => (group.kind === "king") === king) ?? null);
  const [kingUnavailable, setKingUnavailable] = useState<KingUnavailable>(initialState?.kingUnavailable ?? "pending");
  const [groupId, setGroupId] = useState(previewEmpty ? "00000000-0000-4000-8000-000000000001" : "");
  const [account, setAccount] = useState("");
  const [nickname, setNickname] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<WinnerMatch | null | undefined>(previewEmpty ? null : preview?.sample);
  const [view, setView] = useState<"lookup" | "delivery" | "done">(preview ? "delivery" : "lookup");
  const [error, setError] = useState("");
  const resultsAnchor = useRef<HTMLDivElement>(null);
  const selectedGroup = groups?.find((group) => group.id === groupId);
  const reserve = result?.selectionType === "reserve" ? reserveCopy[language] : null;
  const unavailableMessage = king && kingUnavailable !== "pending" ? t.unavailable[kingUnavailable] : t.pending;

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = king ? `${t.kingTitle.event} | ${t.kingTitle.announcement}` : `${t.program} | ${t.title}`;
  }, [language, t.program, t.title, t.kingTitle, king]);

  useEffect(() => {
    if (view !== "lookup") resultsAnchor.current?.focus();
  }, [view]);

  useEffect(() => {
    if (view !== "lookup" || previewEmpty) return;
    const controller = new AbortController();
    async function refreshGroups() {
      if (document.hidden) return;
      try {
        const response = await fetchStatus(controller.signal);
        if (!response.ok) return;
        const state: ReleaseState = await response.json();
        if (!controller.signal.aborted) {
          setGroups(state.groups.filter((group) => (group.kind === "king") === king));
          setKingUnavailable(state.kingUnavailable ?? "pending");
        }
      } catch {
        // Keep the current selection through transient request failures.
      }
    }
    void refreshGroups();
    const interval = window.setInterval(refreshGroups, 30_000);
    window.addEventListener("focus", refreshGroups);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshGroups);
    };
  }, [view, king, previewEmpty]);

  useEffect(() => {
    if (king && groups?.length === 1 && !groupId) setGroupId(groups[0].id);
  }, [king, groups, groupId]);

  useEffect(() => {
    if (!groupId || !groups || groups.some((group) => group.id === groupId)) return;
    setGroupId("");
    setResult(undefined);
  }, [groupId, groups]);

  useEffect(() => {
    const nextClose = groups?.reduce((next, group) => Math.min(next, group.closeAt), Infinity);
    if (nextClose === undefined || !Number.isFinite(nextClose)) return;
    const timer = window.setTimeout(() => {
      setGroups((current) => current?.filter((group) => group.closeAt > Date.now()) ?? null);
      if (king && nextClose <= Date.now()) setKingUnavailable("closed");
    }, Math.max(0, Math.min(nextClose - Date.now(), 2_147_483_647)));
    return () => window.clearTimeout(timer);
  }, [groups, king]);

  function clearResult() {
    setResult(undefined);
    setError("");
  }

  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (previewEmpty) { setResult(null); return; }
    if (!groupId || pending) return;
    clearResult();
    setPending(true);
    try {
      const data = await post<{ result: WinnerMatch | null }>("lookup", { groupId, account, nickname });
      setResult(data.result);
      if (king && data.result?.status === "open") setView("delivery");
    } catch (err) {
      const code = err instanceof ClientError ? err.code : "service";
      setError(code);
      if (code === "group_unavailable") {
        const state = await fetchStatus()
          .then((response) => response.ok ? response.json() as Promise<ReleaseState> : null)
          .catch(() => null);
        if (state) {
          const nextGroups = state.groups.filter((group) => (group.kind === "king") === king);
          setGroups(nextGroups);
          setKingUnavailable(state.kingUnavailable ?? "pending");
          if (!nextGroups.some((group) => group.id === groupId)) setGroupId("");
          if (king && !nextGroups.length) setError("");
        }
      }
    } finally {
      setPending(false);
    }
  }

  return <div className={"event-app" + (king ? " king-app" : "")}>
    <header className="event-header">
      <div className="event-wrap header-inner">
        <Brand />
        <select className="language-switch" aria-label="언어 / Language" value={language}
          onChange={(event) => setLanguage(event.target.value as Language)}>
          <option value="ko" lang="ko">한국어</option>
          <option value="ja" lang="ja">日本語</option>
          <option value="en" lang="en">English</option>
          <option value="zh-TW" lang="zh-TW">繁體中文</option>
          <option value="zh-CN" lang="zh-CN">简体中文</option>
        </select>
      </div>
    </header>
    <main className="event-wrap event-main">
      <section className="hero" aria-labelledby="event-title">
        <div className="hero-grid" aria-hidden="true" />
        <img className="finger-logo" src="/music-core-attendee/finger-king/assets/finger-king-logo.png" alt={t.program} width="153" height="147" />
        <div className="hero-copy">
          <p className="hero-kicker">{king ? "KING OF FINGER KINGS" : t.prediction}</p>
          <h1 id="event-title">{king ? <>
            <span className="copy-phrase">{t.kingTitle.event}</span>{" "}
            <span className="copy-phrase">{t.kingTitle.announcement}</span>
          </> : t.title}</h1>
        </div>
        <img className="hero-trophy" src="/music-core-attendee/finger-king/assets/golden-finger.png" alt="" width="173" height="196" />
      </section>
      <section className="event-card lookup-card" aria-labelledby="lookup-title">
        {view === "done" ? <div className="success-pane" ref={resultsAnchor} tabIndex={-1}>
          <span className="success-mark" aria-hidden="true">✓</span>
          <h2 id="lookup-title">{reserve?.sentTitle ?? t.sentTitle}</h2>
          <p>{reserve?.wait ?? t.sentText}</p>
          <button type="button" className="primary-button" onClick={() => setView("lookup")}>{t.done}</button>
        </div> : view === "delivery" && result ? <div ref={resultsAnchor} tabIndex={-1}>
          {preview ? <a className="text-button back-button" href={king ? "/music-core-attendee/finger-king-king/" : "/music-core-attendee/finger-king/"}><span aria-hidden="true">←</span> {t.lookup}</a> :
            <button type="button" className="text-button back-button" onClick={() => setView("lookup")}><span aria-hidden="true">←</span> {t.back}</button>}
          {king && <p className="selection-status"><span className={"status-chip " + (reserve ? "reserve" : "open")}>{reserve?.label ?? t.statuses.open}</span></p>}
          <h2 id="lookup-title">{reserve?.delivery ?? t.delivery}</h2>
          <p className="card-intro">{reserve ? <>{reserve.intro} {reserve.wait}</> : t.deliveryHelp}</p>
          {!(king && preview) && <div className="selected-prize"><span>{result.round}</span><strong>{result.prize}</strong>
            <small>{t.deadline} {formatKst(result.closeAt, language)}</small></div>}
          {preview && <PreviewNote language={language} />}
          <DeliveryForm winner={result} language={language} previewCountry={preview?.country} onSuccess={(selectionType) => {
            setResult({ ...result, selectionType, status: "submitted", token: undefined });
            setView("done");
          }} />
        </div> : <>
          <h2 id="lookup-title">{t.lookup}</h2>
          <p className="card-intro lookup-intro">{king ? <>
            <span className="copy-phrase">{t.kingLookupHelp.account}</span>{" "}
            <span className="copy-phrase">{t.kingLookupHelp.result}</span>
          </> : t.lookupHelp}</p>
          {previewEmpty && <PreviewNote language={language} />}
          <div className="lookup-help">
            <p className="lookup-help-title">{t.accountHelp.title}</p>
            <p className="lookup-help-steps">
              <span>{t.accountHelp.signIn}</span>
              <span className="lookup-help-follow"><span className="lookup-help-arrow" aria-hidden="true">→</span><span>{t.accountHelp.myPage}</span></span>
            </p>
          </div>
          <form className="lookup-form" onSubmit={lookup}>
            {(!king || (groups?.length ?? 0) > 1) && <Field label={t.vote}>
              <select name="groupId" value={groupId} required disabled={pending || !groups?.length} onChange={(event) => {
                setGroupId(event.target.value);
                clearResult();
              }}>
                <option value="">{t.chooseVote}</option>
                {groups?.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
              </select>
            </Field>}
            {!error && groups?.length === 0 && <p className="status-line" role="status">{unavailableMessage}</p>}
            {!error && groups === null && <p className="status-line" role="status">{t.errors.service}</p>}
            {!error && selectedGroup && selectedGroup.announceAt > Date.now() && <p className="status-line">
              {t.scheduled} {formatKst(selectedGroup.announceAt, language)}
            </p>}
            <div className="form-grid">
              <Field label={t.account}><input name="account" type="email" value={account} placeholder={t.accountPlaceholder} required maxLength={254} autoComplete="email"
                autoCapitalize="none" spellCheck={false} disabled={pending} onChange={(event) => { setAccount(event.target.value); clearResult(); }} /></Field>
              <Field label={t.nickname}><input name="nickname" value={nickname} required maxLength={100}
                autoComplete="off" disabled={pending} onChange={(event) => { setNickname(event.target.value); clearResult(); }} /></Field>
            </div>
            <button className="primary-button" type="submit" disabled={pending || !groupId}>{pending ? t.checking : t.check}<span aria-hidden="true">→</span></button>
          </form>
          <div aria-live="polite" aria-atomic="true">
            {error && <p className="form-error" role="alert">{t.errors[error as keyof typeof t.errors] ?? t.errors.service}</p>}
            {result === null && <div className="lookup-result empty-result" role="status">{king ? <>
              <span>{kingEmpty[language][0]}</span>{" "}
              <span>{kingEmpty[language][1]}</span>
            </> : t.empty}</div>}
            {result && <div className="lookup-result">
              <div className="result-header"><strong>{result.round}</strong>
                {reserve && <span className="status-chip reserve">{reserve.label}</span>}
                {(!reserve || result.status !== "open") && <span className={"status-chip " + result.status}>{t.statuses[result.status]}</span>}
              </div>
              <p>{result.prize}</p>
              {reserve && <small>{reserve.wait}</small>}
              {result.status === "open" && <>
                <small>{t.deadline} {formatKst(result.closeAt, language)}</small>
                <button type="button" className="secondary-button" onClick={() => setView("delivery")}>{reserve?.delivery ?? t.openForm} <span aria-hidden="true">→</span></button>
              </>}
            </div>}
          </div>
        </>}
      </section>
    </main>
    <footer className="event-footer event-wrap">
      <nav aria-label={t.footer}>
        <a href={PRIVACY_URL} target="_blank" rel="noreferrer">{t.privacyLink}</a>
        <a href={"mailto:" + SUPPORT_EMAIL}>{t.support}</a>
        {admin && <a href="/admin">{t.admin}</a>}
      </nav>
    </footer>
  </div>;
}

const previewNotice: Record<Language, [intro: string, details: string]> = {
  ko: ["검수용 화면입니다.", "입력한 정보는 전송되거나 저장되지 않습니다."],
  en: ["Test preview.", "Nothing you enter is sent or saved."],
  ja: ["確認用の画面です。", "入力内容は送信・保存されません。"],
  "zh-TW": ["此為測試預覽。", "輸入的資料不會傳送或儲存。"],
  "zh-CN": ["此为测试预览。", "输入的信息不会发送或保存。"],
};

function PreviewNote({ language }: { language: Language }) {
  const [intro, details] = previewNotice[language];
  return <p className="status-line preview-note" role="note">
    <span className="copy-phrase">{intro}</span>{" "}
    <span className="copy-phrase">{details}</span>
  </p>;
}

const kingEmpty: Record<Language, [result: string, hint: string]> = {
  ko: ["입력하신 Muniverse 계정으로 확인되는 당첨 내역이 없습니다.", "가입 이메일과 닉네임을 다시 확인해 주세요."],
  en: ["No winning record was found for this Muniverse account.", "Check your sign‑up email and nickname."],
  ja: ["このMuniverseアカウントの当選情報はありません。", "登録メールアドレスとニックネームをご確認ください。"],
  "zh-TW": ["查無此 Muniverse 帳號的中獎紀錄。", "請確認註冊信箱與暱稱。"],
  "zh-CN": ["未找到此 Muniverse 账号的中奖记录。", "请确认注册邮箱和昵称。"],
};

function DeliveryForm({ winner, language, onSuccess, previewCountry }: {
  winner: WinnerMatch; language: Language; onSuccess: (selectionType: SelectionType) => void; previewCountry?: string;
}) {
  const t = winnerCopy[language];
  const [country, setCountry] = useState(previewCountry ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const names = useMemo(() => {
    const name = new Intl.DisplayNames([language], { type: "region" });
    return countryCodes.map((code) => ({ code, label: name.of(code) ?? code })).sort((a, b) => a.label.localeCompare(b.label, language));
  }, [language]);
  const copy = shippingCopy[language];
  const fields = shippingFields(country, winner.krImport);
  const purpose = winner.selectionType === "reserve" ? reserveCopy[language].purpose : t.purposeText;
  const postalPattern = fields.domestic ? "[0-9]{5}" : country === "JP" ? "[0-9]{3}-?[0-9]{4}" : undefined;
  const collectedItems = [...t.collectedItems];
  if (fields.koreanClearance) collectedItems.push(copy.clearance);
  if (fields.taiwanEzWay) collectedItems.push(copy.ezWayItem);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (previewCountry || fields.suspended) return;
    const form = new FormData(event.currentTarget);
    setError("");
    setPending(true);
    try {
      const saved = await post<{ selectionType: SelectionType }>("submit", { ...Object.fromEntries(form.entries()), token: winner.token, consent: form.has("consent") });
      onSuccess(saved.selectionType ?? winner.selectionType);
    } catch (err) {
      setError(err instanceof ClientError ? err.code : "service");
    } finally {
      setPending(false);
    }
  }

  return <form method="post" onSubmit={submit} className="delivery-form">
    <Field label={t.country}>
        <select name="country" value={country} onChange={(event) => { setCountry(event.target.value); setError(""); }} required autoComplete="shipping country">
          <option value="">{t.chooseCountry}</option>{names.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
        </select>
      </Field>
    {fields.suspended && <p className="form-error" role="alert">{copy.suspended} <a href={internationalMailNotice} target="_blank" rel="noreferrer">{copy.notice} ↗</a></p>}
    {country && !fields.suspended && <div className="delivery-form" key={country}>
      <p className="field-hint">{fields.domestic ? copy.domestic : copy.international}</p>
      <div className="form-grid">
        <Field label={t.recipient}><input name="recipient" maxLength={100} required autoComplete="shipping name" /></Field>
        <Field label={t.phone}><input name="phone" type="tel" placeholder={fields.domestic ? "010-0000-0000" : "+00 0000 0000"} maxLength={38} required autoComplete="shipping tel" /></Field>
      </div>
      <Field label={t.contactEmail}><input name="contactEmail" type="email" placeholder="name@example.com" maxLength={254} required autoComplete="shipping email"
        autoCapitalize="none" spellCheck={false} aria-describedby="contact-email-help" /></Field>
      <p className="field-hint" id="contact-email-help">{t.contactEmailHelp}</p>
      <Field label={t.xAccount} optional={t.optional}><input name="xAccount" placeholder="@username" maxLength={16} pattern="@?[A-Za-z0-9_]{1,15}" autoComplete="off"
        autoCapitalize="none" spellCheck={false} aria-describedby="x-account-help" /></Field>
      <p className="field-hint" id="x-account-help">{t.xAccountHelp}</p>
      {!fields.domestic && <div className="form-grid">
        <Field label={country === "JP" ? copy.prefecture : country === "TW" ? copy.county : t.region} optional={fields.regionRequired ? undefined : t.optional}>
          <input name="region" maxLength={110} required={fields.regionRequired} autoComplete="shipping address-level1" />
        </Field>
        <Field label={country === "TW" ? copy.district : t.city}><input name="city" maxLength={110} required autoComplete="shipping address-level2" /></Field>
      </div>}
      <Field label={t.postal} optional={fields.postalRequired ? undefined : t.optional}>
        <input name="postal" maxLength={fields.domestic ? 5 : country === "JP" ? 8 : 22} placeholder={country === "JP" ? "123-4567" : undefined}
          inputMode={fields.domestic ? "numeric" : "text"} pattern={postalPattern} required={fields.postalRequired} autoComplete="shipping postal-code" />
      </Field>
      <Field label={t.address1}><input name="address1" maxLength={200} placeholder={fields.domestic ? t.koreanAddress : t.worldAddress} required autoComplete="shipping address-line1" /></Field>
      <Field label={t.address2} optional={t.optional}><input name="address2" maxLength={160} placeholder={fields.domestic ? t.koreanDetail : t.worldDetail} autoComplete="shipping address-line2" /></Field>
      {fields.koreanClearance && <Field label={copy.clearance}>
        <input name="clearanceCode" placeholder="P123456789012" maxLength={13} pattern="[Pp][0-9]{12}" required autoComplete="off"
          autoCapitalize="characters" spellCheck={false} aria-describedby="clearance-help" />
      </Field>}
      {fields.koreanClearance && <p className="field-hint" id="clearance-help">{copy.clearanceHelp}</p>}
      {country === "TW" && <p className="field-hint">{copy.ezWayHelp} <a href={taiwanShippingNotice} target="_blank" rel="noreferrer">EZ WAY ↗</a></p>}
      {fields.taiwanEzWay && <label className="checkbox-row"><input type="checkbox" name="ezWay" required /><span>{copy.ezWay}</span></label>}
    </div>}
    <section className="privacy-notice" aria-labelledby="privacy-title">
      <h3 id="privacy-title">{t.privacy}</h3>
      <dl>
        <dt>{t.purpose}</dt><dd>{purpose}{fields.koreanClearance || fields.taiwanEzWay ? " · " + copy.purpose : ""}</dd>
        <dt>{t.items}</dt>
        <dd>{collectedItems.map((item, index) => <Fragment key={item}>
          <span className="copy-phrase">{item}{index < collectedItems.length - 1 ? t.itemSeparator : ""}</span>
          {index < collectedItems.length - 1 && t.itemSeparator === "," ? " " : ""}
        </Fragment>)}</dd>
        <dt>{t.retention}</dt><dd>{winner.purgeAt ? formatKst(winner.purgeAt, language) : copy.retention}</dd>
      </dl>
      <p>{t.decline}</p>
    </section>
    <label className="checkbox-row"><input type="checkbox" key={country} name="consent" required /><span>{t.agree}</span></label>
    <button className="primary-button" type="submit" disabled={Boolean(previewCountry) || pending || !country || fields.suspended}>{pending ? t.sending : t.send}<span aria-hidden="true">→</span></button>
    {error && <p className="form-error" role="alert">{error === "shipping_unavailable" ? copy.suspended : error === "customs" ? copy.customsError : t.errors[error as keyof typeof t.errors] ?? t.errors.service}</p>}
  </form>;
}
