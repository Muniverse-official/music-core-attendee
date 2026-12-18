(() => {
  'use strict';
  const copy = {
    ko: {
      heroTitle: '<span class="annual-sr-only">2026 ANNUAL M PICK </span>방청권 당첨 확인',
      heroDesc: '뮤니버스 계정으로 당첨 여부를 확인하고 방청자 정보를 등록해 주세요.',
      winnerNoticeTitle: '당첨자 방청 안내',
      eventLine: '2026 MBC 가요대제전 · 12.31 · 일산 MBC · 입장 시각 추후 안내',
      infoDesc: '행사 당일 본인 확인과 방청 안내에 사용할 정보를 입력합니다.',
      eventDate: '방청일',
      doneSub: '입장 시각 등 세부 안내는 추후 등록하신 연락처로 안내됩니다.',
      notice: '<strong>만 15세 이상</strong>만 참여할 수 있습니다. 행사 당일 유효한 사진 신분증 지참이 필수이며, 방청권 양도·판매·명의 변경은 불가합니다.',
      under15: '방청일 기준 만 15세 이상만 참여할 수 있습니다.'
    },
    en: {
      heroTitle: '<span class="annual-sr-only">2026 ANNUAL M PICK </span>Audience Ticket Results',
      heroDesc: 'Check your result with your Muniverse account and register your attendee information.',
      winnerNoticeTitle: 'Winner attendance details',
      eventLine: '2026 MBC Gayo Daejejeon · 31 Dec · MBC Ilsan · Entry time to be announced',
      eventDate: 'Attendance date',
      doneSub: 'Entry time and other details will be sent later to the contact details you registered.',
      notice: 'Only participants aged <strong>15 or older</strong> may attend. Bring a valid photo ID on the event day. Transfer, resale, or name changes are not allowed.',
      under15: 'You must be at least 15 on the attendance date.'
    },
    ja: {
      heroTitle: '<span class="annual-sr-only">2026 ANNUAL M PICK </span>観覧当選確認',
      heroDesc: 'Muniverseアカウントで当選結果を確認し、観覧者情報をご登録ください。',
      winnerNoticeTitle: '当選者向け観覧案内',
      eventLine: '2026 MBC歌謡大祭典 · 12.31 · MBC一山 · 入場時間は後日案内',
      infoDesc: 'イベント当日の本人確認と観覧案内に使用する情報を入力してください。',
      eventDate: '観覧日',
      doneSub: '入場時間などの詳細は、登録した連絡先へ後日ご案内します。',
      notice: 'イベント日時点で<strong>満15歳以上</strong>の方のみ参加できます。当日は顔写真付きの有効な身分証明書が必要です。観覧権の譲渡・販売・名義変更はできません。',
      under15: '観覧日時点で満15歳以上の方のみ参加できます。'
    },
    'zh-TW': {
      heroTitle: '<span class="annual-sr-only">2026 ANNUAL M PICK </span>觀眾中獎確認',
      heroDesc: '請使用 Muniverse 帳號確認結果並登記觀眾資料。',
      winnerNoticeTitle: '中獎者觀覽資訊',
      eventLine: '2026 MBC 歌謠大祭典 · 12.31 · MBC 一山 · 入場時間另行通知',
      infoDesc: '請填寫活動當日本人確認與觀眾通知所需資料。',
      eventDate: '觀眾活動日期',
      doneSub: '入場時間等詳情將於日後通知您登記的聯絡方式。',
      notice: '僅限活動日已滿<strong>15歲</strong>者參加。當日須攜帶有效附照片身分證件，不得轉讓、販售或變更觀眾資格姓名。',
      under15: '活動日須年滿15歲。'
    },
    'zh-CN': {
      heroTitle: '<span class="annual-sr-only">2026 ANNUAL M PICK </span>观众中奖确认',
      heroDesc: '请使用 Muniverse 账号确认结果并登记观众信息。',
      winnerNoticeTitle: '中奖者观览信息',
      eventLine: '2026 MBC 歌谣大祭典 · 12.31 · MBC 一山 · 入场时间另行通知',
      infoDesc: '请填写活动当天身份核验及观众通知所需信息。',
      eventDate: '观众活动日期',
      doneSub: '入场时间等详情将于日后通过登记的联系方式通知。',
      notice: '仅限活动日年满<strong>15周岁</strong>者参加。当天须携带附照片的有效身份证件，不得转让、出售或更改观众资格姓名。',
      under15: '活动日须年满15周岁。'
    }
  };
  for (const [lang, values] of Object.entries(copy)) Object.assign(window.MC_COPY[lang], values);
  const language = document.getElementById('lang');
  const applyNotice = () => {
    const values = copy[language?.value] || copy.ko;
    document.querySelectorAll('[data-annual-event]').forEach(node => { node.textContent = values.eventLine; });
    document.querySelectorAll('[data-annual-notice-title]').forEach(node => { node.textContent = values.winnerNoticeTitle; });
  };
  language?.addEventListener('change', applyNotice);
  applyNotice();
})();
