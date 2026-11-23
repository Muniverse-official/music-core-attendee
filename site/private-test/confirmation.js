const confirmationCopy = {
  ko: {
    confirmationTitle:'현장 방청 확인', confirmationHeading:'방청 당첨 확인', primaryBadge:'본 당첨', reserveBadge:'예비 당첨',
    reservePending:'예비 당첨 상태입니다. 아직 본 당첨으로 전환되지 않아 개인 당첨 번호가 없습니다.',
    primaryPending:'본 당첨 대상이지만 방청 정보 등록·동의가 확인되지 않습니다. 현장 담당자에게 문의해 주세요.',
    venuePresent:'현장에서 이 화면과 신분증, 공식 방청 안내 문자(또는 DM)를 제시해 주세요.',
    downloadConfirmation:'당첨 확인증 이미지 저장', confirmationUnavailable:'최신 당첨 상태를 확인하지 못했습니다. 인터넷 연결 후 다시 조회해 주세요.',
    confirmationCheckInTime:'2026.11.25 · 본인 확인 16:30–18:00 KST', confirmationCheckInVenue:'MBC 경영센터 로비 투썸플레이스 앞', confirmationVenue:'녹화: MBC 미디어센터 1층 공개홀 · 19:30', confirmationCaution:'신분증·공식 방청 안내와 함께 제시', confirmationLiveCheck:'최종 입장은 현장 명단 확인 기준',
  },
  en: {
    confirmationTitle:'Check in at the venue', confirmationHeading:'Attendance confirmation', primaryBadge:'Selected', reserveBadge:'Reserve list',
    reservePending:'You are still on the reserve list. A personal winner number has not been assigned.',
    primaryPending:'You were selected, but attendee details and consent are not confirmed. Please ask event staff.',
    venuePresent:'Show this screen, your photo ID and the official attendance text or DM to staff.',
    downloadConfirmation:'Save confirmation image', confirmationUnavailable:'Could not verify your current status. Connect to the internet and check again.',
    confirmationCheckInTime:'2026.11.25 · Check-in 16:30–18:00 KST', confirmationCheckInVenue:'MBC Management Center, A Twosome Place', confirmationVenue:'Recording: Media Center Public Hall · 19:30', confirmationCaution:'Show with photo ID and official notice', confirmationLiveCheck:'Entry follows the live check-in list',
  },
  ja: {
    confirmationTitle:'会場での当選確認', confirmationHeading:'観覧当選確認', primaryBadge:'本当選', reserveBadge:'補欠当選',
    reservePending:'現在は補欠当選です。本当選への繰り上げ前のため、個別当選番号はありません。',
    primaryPending:'本当選ですが、観覧者情報と同意の登録が確認できません。会場スタッフにお問い合わせください。',
    venuePresent:'この画面と身分証、公式の観覧案内メッセージをスタッフにご提示ください。',
    downloadConfirmation:'当選確認画像を保存', confirmationUnavailable:'最新の当選状況を確認できません。通信環境を確認し、再度照会してください。',
    confirmationCheckInTime:'2026.11.25 · 本人確認 16:30–18:00 KST', confirmationCheckInVenue:'MBC経営センター「A TWOSOME PLACE」前', confirmationVenue:'収録：MBCメディアセンター 公開ホール · 19:30', confirmationCaution:'身分証と公式案内もご提示ください', confirmationLiveCheck:'入場は会場の最新名簿に基づきます',
  },
  'zh-TW': {
    confirmationTitle:'現場中選確認', confirmationHeading:'觀賞中選確認', primaryBadge:'正式中選', reserveBadge:'候補名單',
    reservePending:'目前仍為候補，尚未遞補為正式中選者，因此沒有個人中選編號。',
    primaryPending:'你已正式中選，但未查到觀賞者資料及同意紀錄。請向現場工作人員確認。',
    venuePresent:'請向工作人員出示此畫面、身分證明文件及官方觀賞通知簡訊或私訊。',
    downloadConfirmation:'儲存中選確認圖片', confirmationUnavailable:'無法確認最新中選狀態。請連上網路後重新查詢。',
    confirmationCheckInTime:'2026.11.25 · 身分核對 16:30–18:00 KST', confirmationCheckInVenue:'MBC 經營中心 TWOSOME PLACE 前', confirmationVenue:'錄影：MBC 媒體中心公開廳 · 19:30', confirmationCaution:'請同時出示證件及官方通知', confirmationLiveCheck:'入場以現場最新名單為準',
  },
  'zh-CN': {
    confirmationTitle:'现场入选确认', confirmationHeading:'观看资格确认', primaryBadge:'正式入选', reserveBadge:'候补名单',
    reservePending:'目前仍为候补，尚未递补为正式入选者，因此没有个人入选编号。',
    primaryPending:'你已正式入选，但未查到观看者信息及同意记录。请向现场工作人员确认。',
    venuePresent:'请向工作人员出示此页面、身份证明和官方观看通知短信或私信。',
    downloadConfirmation:'保存入选确认图片', confirmationUnavailable:'无法确认最新入选状态。请连接网络后重新查询。',
    confirmationCheckInTime:'2026.11.25 · 身份核验 16:30–18:00 KST', confirmationCheckInVenue:'MBC 经营中心 TWOSOME PLACE 前', confirmationVenue:'录制：MBC 媒体中心公开厅 · 19:30', confirmationCaution:'请同时出示证件及官方通知', confirmationLiveCheck:'入场以现场最新名单为准',
  },
};

// An image for offline reference at the venue. Entry still requires the live roster,
// the official notification and a matching photo ID.
async function downloadConfirmationImage(winner, copy) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1440;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('CANVAS_UNAVAILABLE');

  context.fillStyle = '#f7f2ea';
  context.fillRect(0,0,1080,1440);
  context.fillStyle = '#271d19';
  context.fillRect(44,44,992,1352);
  context.strokeStyle = '#d7ac7d';
  context.lineWidth = 3;
  context.strokeRect(70,70,940,1300);
  context.textAlign = 'center';
  context.fillStyle = '#e8c39b';
  context.font = '700 34px Arial, "Malgun Gothic", sans-serif';
  context.fillText('MBC ENHYPEN’S SPECIAL SHOW',540,185,850);
  context.font = '800 70px Arial, "Malgun Gothic", sans-serif';
  context.fillText('MIDNIGHT LOVE SONG',540,276,895);

  context.fillStyle = '#f7f2ea';
  context.font = '700 52px Arial, "Malgun Gothic", sans-serif';
  context.fillText(copy.confirmationHeading,540,412,860);
  context.fillStyle = '#e8c39b';
  context.font = '600 39px Arial, "Malgun Gothic", sans-serif';
  context.fillText(copy.number,540,559,870);
  let size = 184;
  do { context.font = `900 ${size}px Arial, sans-serif`; size -= 4; }
  while (context.measureText(winner.number).width > 840 && size > 52);
  context.fillStyle = '#fff8ed';
  context.fillText(winner.number,540,756);
  context.fillStyle = '#e8c39b';
  context.fillRect(180,835,720,2);
  context.font = '600 36px Arial, "Malgun Gothic", sans-serif';
  context.fillText(`${copy.nickname} · ${winner.nickname || ''}`,540,915,850);
  context.fillStyle = '#fff8ed';
  context.font = '700 38px Arial, "Malgun Gothic", sans-serif';
  context.fillText(copy.confirmationCheckInTime,540,1035,880);
  context.font = '500 34px Arial, "Malgun Gothic", sans-serif';
  context.fillText(copy.confirmationCheckInVenue,540,1100,870);
  context.fillText(copy.confirmationVenue,540,1160,870);
  context.fillStyle = '#e8c39b';
  context.font = '500 30px Arial, "Malgun Gothic", sans-serif';
  context.fillText(copy.confirmationCaution,540,1242,875);
  context.fillText(copy.confirmationLiveCheck,540,1295,875);

  const blob = await new Promise((resolve,reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('IMAGE_FAILED')),'image/png'));
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ENHYPEN-confirmation-${winner.number}.png`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url),30000);
}
