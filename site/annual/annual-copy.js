(() => {
  'use strict';
  const copy = {
    ko: {
      heroTitle: '<span class="annual-sr-only">2026 ANNUAL M PICK </span>가요대제전<br>방청권 당첨 확인',
      heroDesc: '뮤니버스 계정으로 당첨 여부를 확인하고 방청자 정보를 등록해 주세요.',
      steps: ['결과 확인', '정보 입력', '완료'],
      verifyTitle: '내 당첨 결과 확인',
      verifyDesc: 'ANNUAL M PICK 예선 투표에 참여한\n뮤니버스 계정의 가입 이메일과 닉네임을 입력해 주세요.',
      verifyBtn: '결과 확인하기',
      accountHelpTitle: '가입 이메일·닉네임 확인 방법',
      winnerNoticeTitle: '방청 정보',
      eventLine: '2026 MBC 가요대제전 · 12.31\n일산 MBC 드림센터 공개홀\n티켓 교환 17:30~19:00 · 입장 19:00',
      resultKicker: '당첨',
      resultTitle: '방청권 당첨을 축하합니다.',
      resultDesc: '안내 확인 후 정보를 등록해 주세요.',
      venueLabel: '장소',
      venue: '일산 MBC 드림센터 공개홀',
      ticketLabel: '티켓 교환',
      ticket: '17:30~19:00',
      entryLabel: '입장 시작',
      entry: '19:00',
      startLabel: '당첨 결과 발표',
      deadlineLabel: '정보 입력 마감',
      identityTitle: '본인 확인 정보',
      contactTitle: '방청 안내 연락처',
      contactHint: '한국 번호로 문자 안내를 드립니다. 필요한 경우 등록된 이메일·X DM으로도 연락합니다.',
      progressLabel: '진행 단계',
      infoDesc: '행사 당일 본인 확인과 방청 안내에 사용할 정보를 입력합니다.',
      eventDate: '방청일',
      doneSub: '현장 교환과 입장 시간을 아래 안내에서 확인해 주세요.',
      notice: '<strong>방청 전 확인해 주세요</strong><ul><li>방청일 기준 만 15세 이상만 입장할 수 있습니다.</li><li>추후 전달되는 입장 안내와 생년월일을 확인할 수 있는 본인 사진 신분증을 지참해 주세요.</li><li>방청권 양도·판매·명의 변경과 현장 사진·영상 촬영은 불가합니다.</li></ul>',
      under15: '방청일 기준 만 15세 이상만 참여할 수 있습니다.'
    },
    en: {
      heroTitle: '<span class="annual-sr-only">2026 ANNUAL M PICK </span>Gayo Daejejeon<br>Audience Ticket Results',
      heroDesc: 'Check your result with your Muniverse account and register your attendee information.',
      steps: ['Check result', 'Your details', 'Complete'],
      verifyTitle: 'Check your result',
      verifyDesc: 'Enter the email and nickname of the Muniverse account used for the ANNUAL M PICK preliminary vote.',
      verifyBtn: 'Check result',
      accountHelpTitle: 'Where to find your email and nickname',
      winnerNoticeTitle: 'Attendance details',
      eventLine: '2026 MBC Gayo Daejejeon · 31 Dec\nMBC Dream Center Public Hall, Ilsan\nWristband exchange 17:30–19:00 · Entry 19:00',
      resultKicker: 'Winner',
      resultTitle: 'You won an audience ticket.',
      resultDesc: 'Read the details and register your attendee information.',
      venueLabel: 'Venue',
      venue: 'MBC Dream Center Public Hall, Ilsan',
      ticketLabel: 'Wristband exchange',
      ticket: '17:30–19:00',
      entryLabel: 'Entry begins',
      entry: '19:00',
      startLabel: 'Results open',
      deadlineLabel: 'Registration closes',
      identityTitle: 'Identity details',
      contactTitle: 'Contact for attendance notices',
      contactHint: 'Notices are sent by SMS to Korean numbers. We may also contact you by email or X DM when needed.',
      progressLabel: 'Progress',
      infoDesc: 'Enter the information used for identity verification and attendance notices.',
      eventDate: 'Attendance date',
      doneSub: 'Please review the wristband exchange and entry times below.',
      notice: '<strong>Before you attend</strong><ul><li>You must be at least 15 on the attendance date.</li><li>Bring your entry notice and your own photo ID showing your date of birth.</li><li>Ticket transfer, resale, name changes, and photo or video recording are not allowed.</li></ul>',
      under15: 'You must be at least 15 on the attendance date.'
    },
    ja: {
      heroTitle: '<span class="annual-sr-only">2026 ANNUAL M PICK </span>歌謡大祭典<br>観覧当選確認',
      heroDesc: 'Muniverseアカウントで当選結果を確認し、観覧者情報をご登録ください。',
      steps: ['結果確認', '情報入力', '完了'],
      verifyTitle: '当選結果を確認',
      verifyDesc: 'ANNUAL M PICK予選投票に使用したMuniverseアカウントの登録メールアドレスとニックネームを入力してください。',
      verifyBtn: '結果を確認',
      accountHelpTitle: 'メールアドレス・ニックネームの確認方法',
      winnerNoticeTitle: '観覧案内',
      eventLine: '2026 MBC歌謡大祭典 · 12.31\n一山MBCドリームセンター公開ホール\nリストバンド交換 17:30〜19:00 · 入場 19:00',
      resultKicker: '当選',
      resultTitle: '観覧チケットの当選おめでとうございます。',
      resultDesc: '案内をご確認のうえ、観覧者情報をご登録ください。',
      venueLabel: '会場',
      venue: '一山MBCドリームセンター公開ホール',
      ticketLabel: 'リストバンド交換',
      ticket: '17:30〜19:00',
      entryLabel: '入場開始',
      entry: '19:00',
      startLabel: '当選発表',
      deadlineLabel: '情報登録期限',
      identityTitle: '本人確認情報',
      contactTitle: '観覧案内の連絡先',
      contactHint: '韓国の電話番号にはSMSでご案内します。必要に応じて登録メールやXのDMでもご連絡します。',
      progressLabel: '進行状況',
      infoDesc: 'イベント当日の本人確認と観覧案内に使用する情報を入力してください。',
      eventDate: '観覧日',
      doneSub: '以下のリストバンド交換・入場時間をご確認ください。',
      notice: '<strong>観覧前にご確認ください</strong><ul><li>観覧日時点で満15歳以上の方のみ入場できます。</li><li>後日届く入場案内と生年月日を確認できる本人の顔写真付き身分証明書をお持ちください。</li><li>観覧券の譲渡・販売・名義変更および会場での写真・動画撮影は禁止です。</li></ul>',
      under15: '観覧日時点で満15歳以上の方のみ参加できます。'
    },
    'zh-TW': {
      heroTitle: '<span class="annual-sr-only">2026 ANNUAL M PICK </span>歌謠大祭典<br>觀眾中獎確認',
      heroDesc: '請使用 Muniverse 帳號確認結果並登記觀眾資料。',
      steps: ['確認結果', '填寫資料', '完成'],
      verifyTitle: '確認中獎結果',
      verifyDesc: '請輸入參與 ANNUAL M PICK 預選投票時使用的 Muniverse 帳號註冊信箱與暱稱。',
      verifyBtn: '確認結果',
      accountHelpTitle: '如何查看信箱與暱稱',
      winnerNoticeTitle: '觀覽資訊',
      eventLine: '2026 MBC 歌謠大祭典 · 12.31\n一山 MBC Dream Center 公開廳\n手環票兌換 17:30–19:00 · 19:00 入場',
      resultKicker: '中獎',
      resultTitle: '恭喜獲得觀眾票券。',
      resultDesc: '請先閱讀資訊，再登記觀眾資料。',
      venueLabel: '地點',
      venue: '一山 MBC Dream Center 公開廳',
      ticketLabel: '手環票兌換',
      ticket: '17:30–19:00',
      entryLabel: '開始入場',
      entry: '19:00',
      startLabel: '中獎結果公告',
      deadlineLabel: '資料登記截止',
      identityTitle: '身分確認資料',
      contactTitle: '接收觀覽通知的聯絡方式',
      contactHint: '韓國號碼將收到簡訊通知；必要時也會透過登記信箱或 X 私訊聯絡。',
      progressLabel: '進度',
      infoDesc: '請填寫活動當日本人確認與觀眾通知所需資料。',
      eventDate: '觀眾活動日期',
      doneSub: '請查看下方的手環兌換與入場時間。',
      notice: '<strong>入場前請確認</strong><ul><li>活動日須年滿15歲方可入場。</li><li>請攜帶之後收到的入場通知及可核對出生日期的本人附照片身分證件。</li><li>票券不得轉讓、販售或更名，現場亦禁止拍照及錄影。</li></ul>',
      under15: '活動日須年滿15歲。'
    },
    'zh-CN': {
      heroTitle: '<span class="annual-sr-only">2026 ANNUAL M PICK </span>歌谣大祭典<br>观众中奖确认',
      heroDesc: '请使用 Muniverse 账号确认结果并登记观众信息。',
      steps: ['确认结果', '填写信息', '完成'],
      verifyTitle: '确认中奖结果',
      verifyDesc: '请输入参与 ANNUAL M PICK 预选投票时使用的 Muniverse 账号注册邮箱和昵称。',
      verifyBtn: '确认结果',
      accountHelpTitle: '如何查看邮箱和昵称',
      winnerNoticeTitle: '观众入场信息',
      eventLine: '2026 MBC 歌谣大祭典 · 12.31\n一山 MBC Dream Center 公开厅\n手环票兑换 17:30–19:00 · 19:00 入场',
      resultKicker: '中奖',
      resultTitle: '恭喜获得观众票券。',
      resultDesc: '请先阅读信息，再登记观众资料。',
      venueLabel: '地点',
      venue: '一山 MBC Dream Center 公开厅',
      ticketLabel: '手环票兑换',
      ticket: '17:30–19:00',
      entryLabel: '开始入场',
      entry: '19:00',
      startLabel: '中奖结果公布',
      deadlineLabel: '信息登记截止',
      identityTitle: '身份核验信息',
      contactTitle: '接收观众通知的联系方式',
      contactHint: '韩国号码将收到短信通知；必要时也会通过登记邮箱或 X 私信联系。',
      progressLabel: '进度',
      infoDesc: '请填写活动当天身份核验及观众通知所需信息。',
      eventDate: '观众活动日期',
      doneSub: '请查看下方的手环兑换与入场时间。',
      notice: '<strong>入场前请确认</strong><ul><li>活动日须年满15周岁方可入场。</li><li>请携带之后收到的入场通知及可核对出生日期的本人附照片身份证件。</li><li>票券不得转让、出售或更名，现场也禁止拍照及录像。</li></ul>',
      under15: '活动日须年满15周岁。'
    }
  };
  const privacy = {
    ko: '<dl class="privacy-grid"><div><dt>개인정보처리자</dt><dd>㈜티앤케이팩토리(뮤니버스)</dd></div><div><dt>수집·이용 목적</dt><dd>ANNUAL M PICK 당첨자 확인, 2026 가요대제전 방청자 등록·본인 및 연령 확인·지정좌석과 현장 입장 관리, 방청 안내와 연락(문자·이메일·필요 시 X DM)</dd></div><div><dt>수집 항목</dt><dd>뮤니버스 가입 이메일·닉네임, 이름, 국적, 생년월일, 전화번호, 방청 안내용 이메일, X 계정(모두 필수)</dd></div><div><dt>보유·이용 기간</dt><dd>2026 가요대제전 방청 종료 시까지 보유·이용하며, 종료 후 즉시 파기합니다.</dd></div><div><dt>동의 거부 및 불이익</dt><dd>동의를 거부할 수 있습니다. 다만 동의하지 않으면 방청자 정보 등록과 방청 안내가 불가능하여 방청이 제한됩니다.</dd></div></dl>',
    en: '<dl class="privacy-grid"><div><dt>Data controller</dt><dd>㈜티앤케이팩토리 (Muniverse)</dd></div><div><dt>Purpose</dt><dd>Verify ANNUAL M PICK winners; register attendees; verify identity and age; manage assigned seats and entry for the 2026 Gayo Daejejeon; and send attendance notices by SMS, email or X DM when needed.</dd></div><div><dt>Required information</dt><dd>Muniverse account email and nickname, full name, nationality, date of birth, phone number, email for attendance notices, and X account.</dd></div><div><dt>Retention</dt><dd>Retained and used until attendance at the 2026 Gayo Daejejeon ends, then deleted immediately.</dd></div><div><dt>Refusal and consequences</dt><dd>You may refuse consent. If you do, you cannot register attendee information or receive attendance instructions, so your attendance will be restricted.</dd></div></dl>',
    ja: '<dl class="privacy-grid"><div><dt>個人情報取扱事業者</dt><dd>㈜티앤케이팩토리（Muniverse）</dd></div><div><dt>取得・利用目的</dt><dd>ANNUAL M PICK当選者の確認、2026歌謡大祭典の観覧者登録・本人および年齢確認・指定席と入場の管理、SMS・メール・必要に応じたXのDMによる観覧案内。</dd></div><div><dt>取得項目（すべて必須）</dt><dd>Muniverse登録メールアドレス・ニックネーム、氏名、国籍、生年月日、電話番号、観覧案内用メールアドレス、Xアカウント。</dd></div><div><dt>保有・利用期間</dt><dd>2026歌謡大祭典の観覧終了時まで保有・利用し、終了後直ちに削除します。</dd></div><div><dt>同意の拒否と影響</dt><dd>同意を拒否できます。ただし、同意しない場合は観覧者情報の登録および観覧案内ができないため、観覧が制限されます。</dd></div></dl>',
    'zh-TW': '<dl class="privacy-grid"><div><dt>個人資料處理者</dt><dd>㈜티앤케이팩토리（Muniverse）</dd></div><div><dt>蒐集與利用目的</dt><dd>核對ANNUAL M PICK中獎者、登記2026歌謠大祭典觀眾、核對身分與年齡、管理指定座位與入場，並以簡訊、電子郵件或必要時以X私訊提供觀覽通知。</dd></div><div><dt>蒐集項目（均為必填）</dt><dd>Muniverse註冊信箱與暱稱、姓名、國籍、出生日期、電話、觀覽通知用信箱及X帳號。</dd></div><div><dt>保有與利用期間</dt><dd>保有並使用至2026歌謠大祭典觀覽結束，結束後立即刪除。</dd></div><div><dt>拒絕同意及其影響</dt><dd>您可以拒絕同意。但若不同意，將無法登記觀眾資料或接收觀覽通知，因此觀覽將受到限制。</dd></div></dl>',
    'zh-CN': '<dl class="privacy-grid"><div><dt>个人信息处理者</dt><dd>㈜티앤케이팩토리（Muniverse）</dd></div><div><dt>收集与使用目的</dt><dd>核对ANNUAL M PICK中奖者、登记2026歌谣大祭典观众、核对身份与年龄、管理指定座位及入场，并通过短信、电子邮件或必要时通过X私信提供观演通知。</dd></div><div><dt>收集项目（均为必填）</dt><dd>Muniverse注册邮箱与昵称、姓名、国籍、出生日期、电话、观演通知邮箱及X账号。</dd></div><div><dt>保存与使用期限</dt><dd>保留并使用至2026歌谣大祭典观演结束，结束后立即删除。</dd></div><div><dt>拒绝同意及其影响</dt><dd>您可以拒绝同意。但若不同意，将无法登记观众信息或接收观演通知，因此观演将受到限制。</dd></div></dl>'
  };
  for (const [lang, html] of Object.entries(privacy)) copy[lang].privacy = html;
  for (const [lang, values] of Object.entries(copy)) Object.assign(window.MC_COPY[lang], values);
  const language = document.getElementById('lang');
  const values = () => copy[language?.value] || copy.ko;
  const setAll = (selector, value) => document.querySelectorAll(selector).forEach(node => { node.textContent = value; });
  const formatKst = date => new Intl.DateTimeFormat(language?.value || 'ko', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
  const applySchedule = () => {
    const node = document.getElementById('closedSchedule');
    if (!node) return;
    const openAt = window.AttendeeAvailability?.schedule?.()?.openAt;
    const date = openAt && new Date(openAt);
    if (window.AttendeeAvailability?.state?.() !== 'NOT_OPEN' || !(date instanceof Date) || !Number.isFinite(date.getTime())) { node.hidden = true; return; }
    node.textContent = `${values().startLabel} · ${formatKst(date)} KST`;
    node.hidden = false;
  };
  const applyDeadline = () => {
    const node = document.getElementById('annualDeadline');
    if (!node) return;
    const closeAt = window.AttendeeAvailability?.schedule?.()?.closeAt;
    const date = closeAt && new Date(closeAt);
    if (window.AttendeeAvailability?.state?.() !== 'OPEN' || !(date instanceof Date) || !Number.isFinite(date.getTime())) { node.hidden = true; return; }
    const label = document.createElement('span');
    label.textContent = values().deadlineLabel;
    const time = document.createElement('time');
    time.dateTime = date.toISOString();
    time.textContent = `${formatKst(date)} KST`;
    node.replaceChildren(label, time);
    node.hidden = false;
  };
  const applyNotice = () => {
    const v = values();
    for (const [selector, value] of [
      ['[data-annual-event]', v.eventLine],
      ['[data-annual-notice-title]', v.winnerNoticeTitle],
      ['[data-annual-result-kicker]', v.resultKicker],
      ['[data-annual-result-title]', v.resultTitle],
      ['[data-annual-result-desc]', v.resultDesc],
      ['[data-annual-venue-label]', v.venueLabel],
      ['[data-annual-venue]', v.venue],
      ['[data-annual-ticket-label]', v.ticketLabel],
      ['[data-annual-ticket]', v.ticket],
      ['[data-annual-entry-label]', v.entryLabel],
      ['[data-annual-entry]', v.entry],
      ['[data-annual-identity-title]', v.identityTitle],
      ['[data-annual-contact-title]', v.contactTitle]
    ]) setAll(selector, value);
    document.querySelector('.annual-stepper')?.setAttribute('aria-label', v.progressLabel);
    applySchedule();
    applyDeadline();
  };
  language?.addEventListener('change', applyNotice);
  window.addEventListener('attendee-availability-refreshed', applySchedule);
  window.addEventListener('attendee-availability-refreshed', applyDeadline);
  applyNotice();
})();
