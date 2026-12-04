'use strict';
require('../client/concerts').initConcerts();
const title=document.body.dataset.supportTitle;
if(title){document.title=title+' · 리뉴얼 테스트 | 씨야 아카이브';document.querySelector('[data-page-label]').textContent=title;}
document.querySelectorAll('[data-feed]').forEach(button=>button.addEventListener('click',async()=>{
 const status=document.getElementById('rsCopyStatus');
 try{await navigator.clipboard.writeText('https://seeya-fanpage.com/calendar/'+button.dataset.feed+'.ics');status.textContent='구독 주소를 복사했어요.';}
 catch{status.textContent='복사하지 못했어요. 위 입력창의 주소를 선택해 복사해 주세요.';}
}));
