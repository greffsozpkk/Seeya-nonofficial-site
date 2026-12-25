'use strict';
const EVENT={
 id:'seeya-season-greetings-2027',
 start:'2026-12-24T00:00:00+09:00',
 end:'2027-01-11T00:00:00+09:00',
 url:'https://smartstore.naver.com/seeyaent/products/13971919387'
};
const STORAGE_KEY='seeya-home-event:'+EVENT.id;
function koreaDay(date){return new Date(date.getTime()+9*60*60*1000).toISOString().slice(0,10);}
function active(date){const time=date.getTime();return Number.isFinite(time)&&time>=Date.parse(EVENT.start)&&time<Date.parse(EVENT.end);}
function suppressed(value,date){return value==='never'||value===koreaDay(date);}
function render(){return `<dialog class="sa-home-event" id="homeEvent" aria-labelledby="homeEventTitle">
 <h2 class="sa-visually-hidden" id="homeEventTitle">씨야 2027 시즌그리팅 예약판매</h2>
 <button class="sa-icon-button sa-home-event-close" type="button" data-event-dismiss="close" aria-label="예약판매 안내 닫기" autofocus>×</button>
 <a class="sa-home-event-image-link" href="${EVENT.url}" target="_blank" rel="noopener noreferrer" aria-label="씨야 2027 시즌그리팅 예약판매 페이지 열기 (새 창)"><img src="/images/events/seeya-season-greetings-2027.jpg" width="1440" height="1800" alt="씨야 2027 시즌그리팅 THE FAN 패키지"><span class="sa-home-event-caption">씨야 2027 시즌그리팅 예약하러 가기 ↗</span></a>
 <div class="sa-home-event-actions"><button type="button" data-event-dismiss="today">오늘 하루 보지 않기</button><button type="button" data-event-dismiss="never">다시 보지 않기</button></div>
</dialog>`;}
module.exports={EVENT,STORAGE_KEY,koreaDay,active,suppressed,render};
