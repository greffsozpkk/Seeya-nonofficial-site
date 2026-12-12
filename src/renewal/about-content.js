'use strict';
function installContent(){return require('../shared/install-guide')()+`<div class="sa-about-actions"><a class="sa-btn sa-btn--secondary" href="/renewal/test/diary/#settings">다이어리 백업·복원</a><a class="sa-link" href="/renewal/test/play/our-stage/">씨야 키우기</a></div>`;}
function notificationContent(){
 const original=require('../pages/notifications')();
 const settings=original.slice(original.indexOf('<div class="notification-grid">'),original.lastIndexOf('</section>'))
  .replaceAll('href="/about/install/"','href="?tab=about-install" data-about-panel="about-install"')
  .replaceAll('href="/calendar/"','href="/renewal/test/calendar/"')
  .replace('알림을 지원하는 환경인지 확인하고 있어요.','아래에서 이 기기의 알림 설정을 불러와 주세요.')
  .replace('알림 서버를 연결하고 있어요.','설정을 불러온 뒤 원하는 종류와 시간을 선택할 수 있어요.')
  .replace('일정을 확인하고 있어요.','설정을 불러오면 알림 예시를 볼 수 있어요.')
  .replaceAll('테스트 알림','미리보기 알림')
  .replace('id="pushRefresh"','id="pushRefresh" disabled');
 return `<div class="notification-page sa-about-notifications"><div class="sa-card sa-about-connect"><h2 class="sa-h2">씨야의 일정을 놓치지 않도록</h2><p>이 화면에서 알림 종류와 시간을 선택하고, 신청·변경·해제할 수 있어요.</p><button class="sa-btn sa-btn--primary" id="aboutPushConnect" type="button">이 기기의 알림 설정 불러오기</button><p id="aboutPushNote" role="status">알림 권한은 ‘알림 허용하고 신청하기’를 눌렀을 때 요청합니다.</p></div>${settings}</div>
 <section class="sa-card sa-calendar-feeds"><h2 class="sa-h2">내 캘린더에서 일정 보기</h2><p>구독 주소를 캘린더 앱에 등록하면 변경된 일정도 가져와요. 내려받은 파일을 한 번 가져온 사본은 자동 갱신되지 않아요.</p>${[['activities','활동 일정'],['anniversaries','기념일']].map(([id,title])=>`<div class="sa-feed-group"><label class="rs-feed">${title} 구독 주소<input readonly aria-label="${title} 구독 주소" value="https://seeya-fanpage.com/calendar/${id}.ics"></label><div class="sa-about-actions"><button class="sa-btn sa-btn--secondary" data-feed="${id}">${title} 주소 복사</button><a class="sa-link" href="https://seeya-fanpage.com/calendar/${id}.ics" download>달력 파일 내려받기</a></div></div>`).join('')}<p id="rsCopyStatus" role="status"></p><a class="sa-btn sa-btn--primary" href="/renewal/test/calendar/">일정 보기</a></section>`;
}
module.exports={installContent,notificationContent};
