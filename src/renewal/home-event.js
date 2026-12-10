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
function render(){return `<dialog class="sa-home-event" id="homeEvent" aria-labelledby="homeEventTitle" aria-describedby="homeEventPeriod">
 <button class="sa-icon-button sa-home-event-close" type="button" data-event-dismiss="close" aria-label="이벤트 안내 닫기" autofocus>×</button>
 <div class="sa-home-event-body"><p class="sa-eyebrow">NAM GYU RI · EVENT</p><p class="sa-home-event-song">첫눈이 뭐길래</p><h2 id="homeEventTitle">강남에서 만나는 남규리<br>전광판 인증 이벤트</h2><p class="sa-home-event-period" id="homeEventPeriod">2026.12.07 – 12.21</p>
 <p>서로 다른 전광판 9곳 이상에서 남규리를 찾아<br>인증샷을 남겨주세요.</p><p class="sa-meta">참여 방법과 선물 안내는 공식 공지에서 확인해 주세요.</p>
 <a class="sa-btn sa-btn--primary" href="${EVENT.url}" target="_blank" rel="noopener noreferrer">인스타그램 이벤트 보러 가기 ↗</a></div>
 <div class="sa-home-event-actions"><button type="button" data-event-dismiss="today">오늘 하루 보지 않기</button><button type="button" data-event-dismiss="never">다시 보지 않기</button></div>
</dialog>`;}
module.exports={EVENT,STORAGE_KEY,koreaDay,active,suppressed,render};
