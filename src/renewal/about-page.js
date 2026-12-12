'use strict';
const {esc}=require('./model');
const {officialLinks,disclosure}=require('./footer');
const {installContent,notificationContent}=require('./about-content');
const letterPaper=()=>'<div id="seeya-makers-letter">'+require('../pages/letter')().match(/<article class="letter-paper"[\s\S]*?<\/article>/)[0].replace(/<h1 /g,'<h2 ').replace('</h1>','</h2>')+'</div>';
module.exports=(options={})=>`<header class="sa-page-heading" data-default-about-panel="${esc(options.panel||'about-intro')}"><p class="sa-eyebrow">ABOUT THIS ARCHIVE</p><h1 class="sa-h1">씨야 아카이브 소개</h1><p class="sa-lede">씨야를 좋아하는 마음으로, 함께 간직하는 기록.</p></header>
<div class="sa-music-tabs sa-chips" role="tablist" aria-label="사이트 이용 안내">${[['about-intro','사이트 소개'],['about-letter','제작자의 편지'],['about-install','홈 화면에 추가'],['about-alert','일정 알림']].map(([id,title],i)=>`<button class="sa-chip" data-panel="${id}" id="tab-${id}" role="tab" aria-controls="${id}" aria-selected="${i===0}" tabindex="${i===0?0:-1}">${title}</button>`).join('')}</div>
<div id="about-intro" role="tabpanel" aria-labelledby="tab-about-intro" data-panel-body class="sa-about-content">
 <section class="sa-card sa-card--soft sa-about-purpose"><img src="/renewal/test/assets/seeya-archive-logo.svg" alt="SEEYA UNOFFICIAL ARCHIVE"><div><h2 class="sa-h2">팬이 모으고, 함께 이어가는 씨야의 시간</h2><p>씨야와 남규리·김연지·이보람의 음악, 무대와 활동 기록을 모으는 비공식 팬 아카이브예요. 아티스트·소속사가 운영하는 공식 사이트가 아닙니다.</p><p>오래된 순간을 다시 찾고, 앞으로 만날 날을 확인하고, 나만의 추억을 남길 수 있도록 만들었어요.</p></div></section>
 <div class="sa-two-grid"><section class="sa-card"><h2 class="sa-h2--sm">기록과 원본 출처</h2><p>방송·공연·기사·공식 게시물 등 확인한 자료를 날짜와 출처 링크로 연결해요. 팬이 담은 사진과 영상은 원본 게시물의 작성자와 함께 안내합니다.</p><p>외부 영상이나 게시물은 원본의 공개 상태에 따라 열리지 않을 수 있어요. 잘못된 정보나 자료 수정·삭제 요청은 제작자에게 알려 주세요.</p><a class="sa-link" href="/renewal/test/archive/">기록 찾아보기 →</a></section><section class="sa-card"><h2 class="sa-h2--sm">내 기록과 함께 남기는 마음</h2><p>다이어리와 게임 진행은 이 브라우저에 저장돼요. 기기를 바꾸거나 브라우저 데이터를 지우기 전에 백업해 주세요. Google Drive 백업은 연결이 활성화된 경우 선택해서 사용할 수 있어요.</p><p>FAN LETTERS에 보낸 편지는 다른 팬들과 함께 보는 밤하늘에 올라가요. 월드컵 통계는 참여를 선택한 게임만 전송합니다.</p><div class="sa-chips"><a class="sa-link" href="/renewal/test/diary/#settings">백업·복원 →</a><a class="sa-link" href="/renewal/test/diary/privacy/">개인정보 안내 →</a></div></section></div>
 <section class="sa-card sa-about-policy"><h2 class="sa-h2--sm">운영 안내</h2><div class="sa-footer-disclosure">${disclosure}</div><a class="sa-btn sa-btn--secondary" href="https://www.instagram.com/seeya_archive_page/" target="_blank" rel="noopener noreferrer">제작자에게 연락하기 ↗</a></section>
 <section class="sa-card"><h2 class="sa-h2--sm">씨야 공식 채널</h2><p>아티스트의 새로운 소식은 공식 채널에서도 확인해 주세요.</p>${officialLinks()}</section>
</div>
<div id="about-letter" role="tabpanel" aria-labelledby="tab-about-letter" data-panel-body hidden>${letterPaper()}</div>
<section id="about-install" role="tabpanel" aria-labelledby="tab-about-install" data-panel-body hidden class="sa-about-content">${installContent()}</section>
<section id="about-alert" role="tabpanel" aria-labelledby="tab-about-alert" data-panel-body hidden class="sa-about-content">${notificationContent()}</section>`;
