'use strict';
document.querySelectorAll('[data-about-panel]').forEach(link=>link.addEventListener('click',event=>{
 event.preventDefault();const tab=document.querySelector('[data-panel="'+link.dataset.aboutPanel+'"]');tab?.click();tab?.focus();tab?.scrollIntoView({block:'center'});
}));
document.querySelectorAll('[data-feed]').forEach(button=>button.addEventListener('click',async()=>{
 const status=document.getElementById('rsCopyStatus');
 try{await navigator.clipboard.writeText('https://seeya-fanpage.com/calendar/'+button.dataset.feed+'.ics');status.textContent='구독 주소를 복사했어요.';}
 catch{status.textContent='복사하지 못했어요. 입력창의 주소를 선택해 복사해 주세요.';}
}));
const connect=document.getElementById('aboutPushConnect');
// The existing push service permits only this origin. Do not send local preview requests.
if(location.origin!=='https://seeya-fanpage.com'){
 connect.disabled=true;document.getElementById('aboutPushNote').textContent='알림 신청·변경은 seeya-fanpage.com에서 이용할 수 있어요. 아래에서 설정 항목과 설치·캘린더 구독 방법을 확인해 주세요.';
 const time=document.getElementById('pushTime');for(let minutes=0;minutes<1440;minutes+=30){const option=document.createElement('option');option.value=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');option.textContent=option.value;time.append(option);}time.value='09:00';
}else connect.addEventListener('click',()=>{
 connect.disabled=true;
 try{require('../client/notifications');connect.hidden=true;document.getElementById('aboutPushNote').textContent='아래에서 연결 상태와 알림 설정을 확인해 주세요.';}
 catch{connect.disabled=false;document.getElementById('aboutPushNote').textContent='설정을 불러오지 못했어요. 다시 눌러 주세요.';}
});
