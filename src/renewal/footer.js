'use strict';
const fs=require('node:fs'),path=require('node:path');
// Reuse the existing public home's official destinations and SVG icons.
const home=fs.readFileSync(path.join(__dirname,'../pages/home.js'),'utf8');
const official=home.match(/<div class="official-links">([\s\S]*?)<\/div>/)?.[1];
if(!official)throw Error('Public home official links not found');
const disclosure='<strong>UNOFFICIAL · NON-PROFIT FAN PAGE</strong><p>이 페이지는 아티스트 씨야(SeeYa)를 응원하는 팬이 제작한 <b>비영리 팬 페이지</b>입니다.</p><p>어떠한 형태의 영리적 목적이나 상업적 수수료 취득, 광고 수익 창출 행위를 하지 않습니다.</p>';
const officialLinks=()=>`<nav class="sa-official-links" aria-label="씨야 공식 채널">${official}</nav>`;
function footer(){return `<footer class="sa-preview-footer sa-site-footer" aria-label="사이트 하단 정보"><section class="sa-footer-official"><p class="sa-eyebrow">OFFICIAL LINKS</p>${officialLinks()}</section><div class="sa-footer-signoff"><p>SEE YOU ALWAYS.</p><img class="sa-footer-characters" src="/images/common/seeya-pixel-characters.png" alt="씨야 도트 캐릭터" loading="lazy"></div><a class="sa-footer-brand" href="/home/test/"><img src="/renewal/test/assets/seeya-logo.png" alt="SEEYA"><span>UNOFFICIAL ARCHIVE</span></a><div class="sa-footer-disclosure">${disclosure}</div><nav class="sa-footer-links" aria-label="제작자와 사이트 이용 안내"><a href="/renewal/test/about/?tab=about-letter">제작자의 편지</a><a href="/renewal/test/about/?tab=about-install">홈 화면에 추가</a><a href="/renewal/test/about/?tab=about-alert">일정 알림</a><a href="/renewal/test/diary/privacy/">개인정보 안내</a></nav><div class="sa-footer-meta"><div class="sa-footer-visitors" aria-live="polite">Today <strong id="today-visitors-count">—</strong><span id="today-visitors-status">집계 확인 중</span></div><a class="sa-footer-contact" href="https://www.instagram.com/seeya_archive_page/" target="_blank" rel="noopener noreferrer" aria-label="제작자 인스타그램으로 연락하기 (새 창)">contact. 제작자 Instagram ↗</a></div></footer>`;}
module.exports={footer,officialLinks,disclosure};
