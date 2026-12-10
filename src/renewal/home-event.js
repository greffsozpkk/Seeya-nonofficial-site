'use strict';
const EVENT={
 id:'gyuri-billboard-20261207',
 start:'2026-12-07T00:00:00+09:00',
 end:'2026-12-22T00:00:00+09:00',
 url:'https://www.instagram.com/p/DgZxjiQGR6V/'
};
const STORAGE_KEY='seeya-home-event:'+EVENT.id;
function koreaDay(date){return new Date(date.getTime()+9*60*60*1000).toISOString().slice(0,10);}
function active(date){const time=date.getTime();return Number.isFinite(time)&&time>=Date.parse(EVENT.start)&&time<Date.parse(EVENT.end);}
function suppressed(value,date){return value==='never'||value===koreaDay(date);}
function render(){return `<dialog class="sa-home-event" id="homeEvent" aria-labelledby="homeEventTitle">
 <h2 class="sa-visually-hidden" id="homeEventTitle">남규리 강남 전광판 인증 이벤트</h2>
 <button class="sa-icon-button sa-home-event-close" type="button" data-event-dismiss="close" aria-label="이벤트 안내 닫기" autofocus>×</button>
 <a class="sa-home-event-image-link" href="${EVENT.url}" target="_blank" rel="noopener noreferrer" aria-label="남규리 인스타그램 이벤트 공지 보기 (새 창)"><img src="/images/events/gyuri-billboard-event-20261201.jpg" width="1080" height="1350" alt="남규리 첫눈이 뭐길래 신곡 발매 기념 이벤트 대표 이미지"><span class="sa-home-event-caption">전광판 인증 이벤트 · 12/21까지 참여하기 ↗</span></a>
 <div class="sa-home-event-actions"><button type="button" data-event-dismiss="today">오늘 하루 보지 않기</button><button type="button" data-event-dismiss="never">다시 보지 않기</button></div>
</dialog>`;}
module.exports={EVENT,STORAGE_KEY,koreaDay,active,suppressed,render};
