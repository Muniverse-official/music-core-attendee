(() => {
  'use strict';

  const guides = {
    ko: {
      title: '2026 가요대제전 방청 안내',
      intro: '당첨자 정보 등록 전, 티켓 수령과 현장 입장 일정을 확인해 주세요.',
      sections: [
        { title: '정보 등록 및 좌석', items: [
          '본 공연은 만 15세 이상 관람 가능하며, 지정좌석제로 운영됩니다.',
          '방청객 본인의 이름·생년월일·전화번호를 정확히 입력해 주세요. 필수 인적 사항이 전달되지 않으면 티켓 배정이 취소될 수 있습니다.',
          '제출한 명단 외 다른 사람에게 티켓을 양도하거나 판매할 수 없습니다. 양도가 확인되면 현장 입장이 제한됩니다.'
        ] },
        { title: '티켓 수령', items: [
          '사전 방문 수령 대상자에게는 12월 23일(수)부터 29일(화) 사이 순차적으로 연락드립니다. 연락받은 분은 경영센터 4층 예능운영부에서 종이 티켓을 수령해 주세요.',
          '사전 수령이 어려운 분은 12월 31일(목) 일산 MBC 드림센터 로비 티켓 부스에서 본인 신분증 확인 후 티켓을 수령할 수 있습니다.'
        ] },
        { title: '현장 교환 및 입장', items: [
          '12월 31일(목) 17:30~19:00, 일산 MBC 드림센터 로비 티켓 부스에서 본인 확인 후 팔찌형 티켓으로 교환해 드립니다.',
          '생년월일을 확인할 수 있는 본인의 사진 신분증을 반드시 지참해 주세요.',
          '입장은 19:00부터 시작됩니다. 20:30 전까지 착석해 주세요. 이후 도착하면 입장이 제한될 수 있습니다.'
        ] },
        { title: '관람 및 귀가', items: [
          '공연은 다음 날인 1월 1일 새벽 1시 이후에 종료될 예정입니다. 귀가 교통편을 미리 확인해 주세요.',
          '지정좌석이 비지 않도록 참석 여부를 꼭 확인해 주세요. 참석이 어려워지면 미리 support@muniverse.io로 알려 주세요.',
          '현장 사진·영상 촬영은 금지됩니다. 자세한 현장 안내는 종이 티켓 뒷면에서 확인할 수 있습니다.'
        ] }
      ]
    },
    en: {
      title: '2026 Gayo Daejejeon attendance guide',
      intro: 'Please check ticket collection and entry details before registering your information.',
      sections: [
        { title: 'Registration and seating', items: [
          'Admission is for ages 15 and over. Seats are assigned.',
          'Enter your name, date of birth and phone number accurately. Ticket allocation may be canceled if required personal details are missing.',
          'Tickets cannot be transferred or sold to anyone outside the submitted attendee list. A transfer may result in denied entry.'
        ] },
        { title: 'Ticket collection', items: [
          'Advance pickup is for those contacted individually between 23 and 29 December. If contacted, collect your paper ticket at the Entertainment Operations Department on the 4th floor of the MBC Management Center.',
          'If advance pickup is difficult, collect your ticket on 31 December at the ticket booth in the MBC Dream Center lobby in Ilsan after an ID check.'
        ] },
        { title: 'Wristband exchange and entry', items: [
          'On 31 December, verify your identity and exchange your ticket for a wristband at the lobby ticket booth from 17:30 to 19:00.',
          'Bring your own photo ID showing your date of birth.',
          'Entry begins at 19:00. Please be seated by 20:30. Late arrival may result in denied entry.'
        ] },
        { title: 'During and after the show', items: [
          'The show is expected to end after 01:00 on 1 January. Plan your trip home in advance.',
          'Please confirm that you can attend so your assigned seat is not left empty. If you can no longer attend, contact support@muniverse.io in advance.',
          'Photo and video recording are prohibited. Further instructions are printed on the back of the paper ticket.'
        ] }
      ]
    },
    ja: {
      title: '2026 MBC歌謡大祭典 観覧案内',
      intro: '観覧者情報を登録する前に、チケットの受取方法と入場時間をご確認ください。',
      sections: [
        { title: '情報登録・座席', items: [
          '満15歳以上の方が観覧できます。座席は指定席です。',
          '観覧者本人の氏名・生年月日・電話番号を正確に入力してください。必要な情報が届かない場合、チケットの割当てが取り消されることがあります。',
          '提出された名簿以外の方への譲渡・販売はできません。譲渡が確認された場合、入場をお断りします。'
        ] },
        { title: 'チケット受取', items: [
          '事前受取の対象者には12月23日（水）から29日（火）の間に順次ご連絡します。連絡を受けた方は、経営センター4階の芸能運営部で紙のチケットをお受け取りください。',
          '事前受取が難しい場合は、12月31日（木）に一山MBCドリームセンターのロビーにあるチケットブースで、身分証明書の確認後に受け取れます。'
        ] },
        { title: 'リストバンド交換・入場', items: [
          '12月31日（木）17:30〜19:00、ロビーのチケットブースで本人確認を行い、リストバンド型チケットに交換します。',
          '生年月日を確認できる本人の顔写真付き身分証明書を必ずお持ちください。',
          '入場は19:00からです。20:30までにご着席ください。それ以降の到着は入場をお断りする場合があります。'
        ] },
        { title: '観覧・帰宅', items: [
          '公演は翌1月1日の午前1時以降に終了する予定です。帰宅手段を事前にご確認ください。',
          '指定席に空席が出ないよう、参加可否を必ずご確認ください。参加できなくなった場合は、事前にsupport@muniverse.ioへご連絡ください。',
          '会場内での写真・動画撮影は禁止です。詳しい案内は紙のチケット裏面をご確認ください。'
        ] }
      ]
    },
    'zh-TW': {
      title: '2026 MBC 歌謠大祭典觀覽指南',
      intro: '登記觀覽者資料前，請先確認領票與入場安排。',
      sections: [
        { title: '資料登記與座位', items: [
          '本活動限年滿15歲者入場，採指定座位制。',
          '請準確填寫觀覽者本人的姓名、出生日期及電話號碼。若未提供必要資料，票券分配可能被取消。',
          '票券不得轉讓或出售給提交名單以外的人士。經查證轉讓者，現場可能拒絕入場。'
        ] },
        { title: '領取票券', items: [
          '事先領票僅限12月23日（三）至29日（二）期間收到個別聯絡者。收到通知後，請至經營中心4樓綜藝運營部領取紙本票券。',
          '無法事先領票者，可於12月31日（四）至一山MBC Dream Center大廳的票券服務台，出示身分證件確認後領票。'
        ] },
        { title: '兌換手環與入場', items: [
          '12月31日（四）17:30–19:00，請於大廳票券服務台確認身分並兌換手環式票券。',
          '請務必攜帶可核對出生日期的本人附照片身分證件。',
          '19:00開始入場，請於20:30前入座；遲到可能無法入場。'
        ] },
        { title: '觀覽與返程', items: [
          '演出預計於隔日1月1日凌晨1點後結束，請事先安排返程交通。',
          '請確認能如期出席，避免指定座位空置。若無法出席，請提前聯絡support@muniverse.io。',
          '現場禁止拍照及錄影。其他詳細事項請參閱紙本票券背面。'
        ] }
      ]
    },
    'zh-CN': {
      title: '2026 MBC 歌谣大祭典观演指南',
      intro: '登记观众信息前，请先确认领票和入场安排。',
      sections: [
        { title: '信息登记与座位', items: [
          '本活动限年满15周岁者入场，采用指定座位制。',
          '请准确填写观众本人的姓名、出生日期和电话号码。如未提供必要信息，票券分配可能被取消。',
          '票券不得转让或出售给提交名单以外的人。经核实转让者，现场可能拒绝入场。'
        ] },
        { title: '领取票券', items: [
          '提前领票仅限12月23日（三）至29日（二）期间接到单独通知的人员。收到通知后，请到经营中心4楼综艺运营部领取纸质票券。',
          '无法提前领票者，可于12月31日（四）在一山MBC Dream Center大厅的票务服务台出示身份证件，核验后领票。'
        ] },
        { title: '兑换手环与入场', items: [
          '12月31日（四）17:30–19:00，请在大厅票务服务台核验身份并兑换手环式票券。',
          '请务必携带可核对出生日期的本人附照片身份证件。',
          '19:00开始入场，请于20:30前入座；迟到可能无法入场。'
        ] },
        { title: '观演与返程', items: [
          '演出预计于次日1月1日凌晨1点后结束，请提前安排返程交通。',
          '请确认能够到场，避免指定座位空置。如无法出席，请提前联系support@muniverse.io。',
          '现场禁止拍照和录像。其他详细事项请查看纸质票券背面。'
        ] }
      ]
    }
  };

  const language = document.getElementById('lang');
  const add = (parent, tag, text, className) => {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    parent.appendChild(node);
    return node;
  };
  const render = () => {
    const guide = guides[language?.value] || guides.ko;
    for (const container of document.querySelectorAll('[data-annual-guidance]')) {
      container.replaceChildren();
      container.setAttribute('aria-label', guide.title);
      add(container, 'h2', guide.title);
      add(container, 'p', guide.intro, 'annual-guidance-intro');
      for (const section of guide.sections) {
        const group = add(container, 'div', '', 'annual-guidance-group');
        add(group, 'h3', section.title);
        const list = add(group, 'ul', '');
        for (const item of section.items) add(list, 'li', item);
      }
    }
  };
  language?.addEventListener('change', render);
  render();
})();
