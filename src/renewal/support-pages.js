'use strict';
const fs=require('node:fs'),path=require('node:path');
const {links}=require('./preview-boundary');
const {concerts}=require('../shared/concert-data');
const head=(eye,title,desc)=>`<header class="sa-page-heading"><p class="sa-eyebrow">${eye}</p><h1 class="sa-h1">${title}</h1><p class="sa-lede">${desc}</p></header>`;
const guideNav=()=>`<nav class="sa-chips" aria-label="이용 안내"><a class="sa-chip" href="/renewal/test/about/">사이트 소개</a><a class="sa-chip" href="/renewal/test/about/install/">홈 화면에 추가</a><a class="sa-chip" href="/renewal/test/about/notifications/">일정 알림</a><a class="sa-chip" href="/renewal/test/diary/privacy/">개인정보 안내</a></nav>`;
function install(){return head('ALWAYS NEARBY','홈 화면에서 씨야를 만나요','기기에 맞는 방법으로 아카이브를 가까이 두세요.')+guideNav()+`<aside class="sa-preview-note"><strong>리뉴얼 화면 미리보기</strong><p>이 테스트 페이지는 웹 앱으로 등록하지 않아요. 설치할 때는 공개 사이트의 홈을 열어 주세요.</p><a class="sa-link" href="/">설치할 공개 홈 열기</a></aside>`+require('../shared/install-guide')()+`<a class="sa-btn sa-btn--secondary" href="/renewal/test/diary/#settings">다이어리 백업·복원으로</a>`;}
function notifications(){
 const original=require('../pages/notifications')();
 const guide=original.slice(original.indexOf('<section class="notification-panel notification-guide">'),original.lastIndexOf('</section>'))
  .replace('위에서 연결 상태를 확인하고','공개 사이트의 일정 알림 화면에서 연결 상태를 확인하고')
  .replace('자동 알림 체크를 끄면','공개 알림 화면에서 자동 알림 체크를 끄면')
  .replace('기기 설정에서 차단한 권한은 여기서 다시 허용할 수 없어요.','기기 설정에서 차단한 권한은 기기 설정에서 다시 허용해 주세요.');
 return head('A LITTLE REMINDER','씨야의 일정을 놓치지 않도록','기기 알림과 캘린더 구독, 나에게 맞는 방법을 확인해요.')+guideNav()+`<aside class="sa-preview-note"><strong>알림 안내 테스트 화면</strong><p>여기서는 알림을 신청하거나 기존 구독을 변경하지 않아요. 실제 알림 신청은 공개 사이트의 일정 알림 화면에서 할 수 있어요.</p></aside><section class="sa-card"><h2 class="sa-h2">내 캘린더에서 일정 보기</h2><p>구독 주소를 캘린더 앱에 등록하면 변경된 일정도 가져와요. 파일을 한 번 내려받아 가져온 사본은 자동 갱신되지 않아요.</p>${[['activities','활동 일정'],['anniversaries','기념일']].map(([id,title])=>`<label class="rs-feed">${title} 구독 주소<input readonly aria-label="${title} 구독 주소" value="https://seeya-fanpage.com/calendar/${id}.ics"></label><div class="sa-chips"><button class="sa-btn sa-btn--secondary" data-feed="${id}">${title} 주소 복사</button><a class="sa-link" href="https://seeya-fanpage.com/calendar/${id}.ics" download>달력 파일 내려받기</a></div>`).join('')}<p id="rsCopyStatus" role="status"></p><a class="sa-btn sa-btn--primary" href="/renewal/test/calendar/">일정 보기</a></section>`+links(guide);
}
function privacy(){let html=require('../pages/diary-privacy')();
 html=html.replace(/<section class="pp-panel"><h2>선택적인 Google Drive 백업<\/h2>[\s\S]*?<\/section>/,'<section class="pp-panel"><h2>테스트 기록과 파일 백업</h2><p>이 테스트에서는 Google Drive를 연결하지 않아요. 공개 다이어리와 별도의 저장 공간을 사용하며, 파일 백업과 복원으로 기록을 옮길 수 있어요.</p><p>테스트 게임에서 저장한 결과와 콘서트 포스터, 테스트 방명록에서 쓴 편지도 이 테스트 다이어리로 모여요. 공개 다이어리의 기록과 설정은 바뀌지 않아요.</p></section>')
 .replace('파일 백업과 Google Drive 백업에는','파일 백업에는')
 .replace(/<p>기기 내 기록은[\s\S]*?<\/section>/,'<p>기기 내 기록은 테스트 다이어리의 ‘이 브라우저의 수첩 비우기’로 지울 수 있어요. 이 작업은 공개 다이어리를 지우지 않아요. 브라우저의 사이트 데이터 전체를 삭제하면 공개 기록도 함께 지워질 수 있으니 먼저 백업해 주세요.</p></section>')
 .replace(/<header class="pp-hero">[\s\S]*?<\/header>/,head('SEEYA DIARY','개인정보 처리 안내','리뉴얼 테스트 다이어리의 저장·백업·공유 안내예요.')+guideNav());
 return links(html);
}
function concertHtml(id,allRows){let html=id?require('../pages/concert')({concertId:id},allRows):require('../pages/concerts')({},allRows);
 html=html.replace(/^<div class="page">/,'').replace(/<\/div>$/,'').replace(/class="eye"/g,'class="sa-eyebrow"').replace(/<h1>/g,'<h1 class="sa-h1">');
 return links(html);
}
function build({allRows,writePage,render,bundle,output,read}){
 fs.writeFileSync(path.join(output,'assets/support.css'),read('src/renewal/support.css'));
 fs.writeFileSync(path.join(output,'assets/support-client.js'),bundle('src/renewal/support-client.js'));
 const page=(url,key,content,label)=>writePage('renewal/test/'+url+'index.html',render({key,content,script:'support-client.js',featureCss:'support.css'}).replace('<body class="sa-root"',`<body data-support-title="${label}" class="sa-root"`));
 page('archive/concerts/','archive',concertHtml(null,allRows),'콘서트 기록관');
 for(const c of concerts(allRows,'9999-12-31'))page('archive/concerts/'+c.id+'/','archive',concertHtml(c.id,allRows),c.name);
 page('about/install/','about',install(),'홈 화면에 추가');
 page('about/notifications/','about',notifications(),'일정 알림 안내');
 page('diary/privacy/','diary',privacy(),'개인정보 처리 안내');
}
module.exports={build};
