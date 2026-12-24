(() => {
  'use strict';
  const guides = {
    ko: {
      title: '2026 MBC 연기대상 방청 안내',
      intro: '방청 자격과 본인 확인 규정을 확인해 주세요.',
      notice: '본 당첨자는 장소와 입장 시각 등 최종 입장 안내가 담긴 별도 문자를 반드시 확인해 주세요. 한국 번호가 없으면 등록한 이메일·X DM을 확인해 주세요.',
      sections: [
        { title: '방청 자격·신분증', items: [
          '방청일 기준 만 15세 이상만 입장할 수 있습니다.',
          '생년월일과 사진을 확인할 수 있는 본인의 실물 신분증 원본을 반드시 지참해 주세요. 사진이나 사본은 사용할 수 없습니다.',
          '외국 국적자는 본인의 여권 원본을 반드시 지참해 주세요.'
        ] },
        { title: '등록 정보·현장 규정', items: [
          '방청객 본인의 이름·생년월일·연락처를 정확히 등록해 주세요. 현장에서 등록 정보와 신분증을 대조합니다.',
          '방청권 양도·판매·명의 변경은 불가하며, 지정좌석제로 운영됩니다.',
          '현장 사진·영상 촬영은 금지됩니다.'
        ] },
        { title: '추가 안내', items: [
          '등록한 한국 휴대전화 번호로 최종 입장 안내 문자를 별도로 한 번 더 보내드립니다. 문자를 반드시 확인해 주세요. 한국 번호가 없는 경우 등록된 이메일 또는 X DM을 확인해 주세요.',
          '안내에 필요한 연락처가 변경되거나 참석이 어려워지면 support@muniverse.io로 알려 주세요.'
        ] }
      ]
    },
    en: {
      title: '2026 MBC Drama Awards attendance guide',
      intro: 'Please review the eligibility and identity requirements.',
      notice: 'Winners must check the separate final entry SMS for the venue and entry time. If you do not have a Korean number, check your registered email or X DM.',
      sections: [
        { title: 'Eligibility and ID', items: [
          'You must be at least 15 on the attendance date.',
          'Bring your own original physical photo ID showing your date of birth. Photos and copies are not accepted.',
          'Foreign nationals must bring their own original passport.'
        ] },
        { title: 'Registration and venue rules', items: [
          'Register your own name, date of birth and contact information accurately. Your ID will be checked against the registration at the venue.',
          'Ticket transfer, resale and name changes are not allowed. Seats are assigned.',
          'Photo and video recording are prohibited.'
        ] },
        { title: 'Further notice', items: [
          'We will send another final entry SMS to your registered Korean mobile number. You must check it. If you do not have a Korean number, check your registered email or X DM.',
          'If your contact details change or you cannot attend, tell us at support@muniverse.io.'
        ] }
      ]
    },
    ja: {
      title: '2026 MBC演技大賞 観覧案内',
      intro: '観覧資格と本人確認の条件をご確認ください。',
      notice: '本当選者は会場と入場時間を記載した最終入場案内のSMSを必ずご確認ください。韓国の電話番号がない場合は登録メールまたはXのDMをご確認ください。',
      sections: [
        { title: '観覧資格・身分証明書', items: [
          '観覧日時点で満15歳以上の方のみ入場できます。',
          '生年月日と顔写真を確認できる本人の身分証明書の原本を必ずお持ちください。写真やコピーは使用できません。',
          '外国籍の方は本人のパスポートの原本を必ずお持ちください。'
        ] },
        { title: '登録情報・会場規定', items: [
          'ご本人の氏名・生年月日・連絡先を正確に登録してください。会場で登録情報と身分証明書を照合します。',
          '観覧券の譲渡・販売・名義変更はできません。座席は指定席です。',
          '会場内での写真・動画撮影は禁止です。'
        ] },
        { title: '追加のご案内', items: [
          '登録された韓国の携帯電話番号に最終入場案内のSMSを別途もう一度お送りします。必ずご確認ください。韓国の番号がない場合は登録メールまたはXのDMをご確認ください。',
          '連絡先が変わった場合や参加できなくなった場合はsupport@muniverse.ioまでお知らせください。'
        ] }
      ]
    },
    'zh-TW': {
      title: '2026 MBC演技大賞觀覽指南',
      intro: '請確認觀覽資格與身分核驗規定。',
      notice: '正式中獎者務必查看另行發送的最終入場通知簡訊，以確認場地與入場時間。若無韓國號碼，請查看登記的電子郵件或X私訊。',
      sections: [
        { title: '觀覽資格與證件', items: [
          '觀覽當日須年滿15歲方可入場。',
          '請務必攜帶可核對出生日期與照片的本人實體身分證件正本；照片與影本恕不接受。',
          '外國籍觀眾須攜帶本人護照正本。'
        ] },
        { title: '登記資料與現場規定', items: [
          '請正確登記本人的姓名、出生日期與聯絡方式。現場將核對登記資料與證件。',
          '票券不得轉讓、販售或更名，座位採指定席。',
          '現場禁止拍照與錄影。'
        ] },
        { title: '後續通知', items: [
          '我們會向登記的韓國手機號碼另發一則最終入場通知簡訊，請務必查看。若無韓國號碼，請查看登記的電子郵件或X私訊。',
          '若聯絡方式變更或無法出席，請來信support@muniverse.io。'
        ] }
      ]
    },
    'zh-CN': {
      title: '2026 MBC演技大赏观演指南',
      intro: '请确认观演资格与身份核验规定。',
      notice: '正式中奖者务必查看另行发送的最终入场通知短信，以确认场地和入场时间。如无韩国号码，请查看登记的电子邮件或X私信。',
      sections: [
        { title: '观演资格与证件', items: [
          '观演当日须年满15周岁方可入场。',
          '请务必携带可核对出生日期与照片的本人实体身份证件原件；照片和复印件恕不接受。',
          '外国籍观众须携带本人护照原件。'
        ] },
        { title: '登记信息与现场规定', items: [
          '请准确登记本人的姓名、出生日期和联系方式。现场将核对登记信息与证件。',
          '票券不得转让、出售或更名，座位为指定席。',
          '现场禁止拍照和录像。'
        ] },
        { title: '后续通知', items: [
          '我们会向登记的韩国手机号另发一条最终入场通知短信，请务必查看。如无韩国号码，请查看登记的电子邮件或X私信。',
          '如联系方式变更或无法出席，请联系support@muniverse.io。'
        ] }
      ]
    }
  };
  const language = document.getElementById('lang');
  const add = (parent, tag, value, className) => {
    const node = document.createElement(tag);
    node.textContent = value;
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
      add(container, 'p', guide.notice, 'annual-guidance-sms');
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
