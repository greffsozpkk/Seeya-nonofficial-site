'use strict';
const {esc,href,calendar}=require('./model');

function weekDays(events,today){
 const {weekStart}=calendar.weekBounds(today);
 return Array.from({length:7},(_,i)=>{
  const day=new Date(weekStart+'T00:00:00Z');day.setUTCDate(day.getUTCDate()+i);
  const date=day.toISOString().slice(0,10);
  return {date,label:['월','화','수','목','금','토','일'][i],events:events.filter(e=>e.date<=date&&(e.endDate||e.date)>=date)};
 });
}
function selectedDay(days,today){
 return days.find(d=>d.date===today&&d.events.length)?.date
  ||days.find(d=>d.date>today&&d.events.length)?.date
  ||[...days].reverse().find(d=>d.events.length)?.date||today;
}
function renderWeek(events,today){
 const days=weekDays(events,today),selected=selectedDay(days,today);
 return `<div class="sa-home-week"><div class="sa-week-strip" role="tablist" aria-label="이번 주 날짜 선택">${days.map(d=>`<button type="button" role="tab" id="week-tab-${d.date}" data-week-date="${d.date}" aria-controls="week-panel-${d.date}" aria-selected="${d.date===selected}" tabindex="${d.date===selected?'0':'-1'}"${d.date===today?' aria-current="date"':''}><span class="sa-week-weekday">${d.label}</span><strong>${Number(d.date.slice(8))}</strong><span class="sa-week-count">${d.events.length?d.events.length+'건':'—'}</span><span class="sa-visually-hidden">${d.date===today?'오늘 · ':''}${d.date.slice(0,7).replace('-','년 ')}월</span></button>`).join('')}</div>
 ${days.map(d=>`<div class="sa-week-panel" id="week-panel-${d.date}" role="tabpanel" aria-labelledby="week-tab-${d.date}" tabindex="0"${d.date===selected?'':' hidden'}><div class="sa-week-heading"><h3>${Number(d.date.slice(5,7))}월 ${Number(d.date.slice(8))}일 ${d.label}요일${d.date===today?' · 오늘':''}</h3><span class="sa-meta">${d.events.length}개 일정</span></div>${d.events.length?`<ul class="sa-week-events">${d.events.map(e=>`<li><a href="${href('calendar',{month:d.date.slice(0,7),date:d.date,event:e.id})}"><span class="sa-week-time">${esc(e.annual?'기념일':e.time||'시간 미정')}</span><span class="sa-week-event-body"><strong>${esc(e.title)}</strong><span class="sa-meta">${esc(calendar.timeText(e))}${e.members?.length?' · '+esc(e.members.join(' · ')):''}</span></span><span class="sa-week-arrow" aria-hidden="true">→</span></a></li>`).join('')}</ul>`:'<p class="sa-week-empty">등록된 일정이 없어요.</p>'}</div>`).join('')}</div>`;
}
module.exports={weekDays,selectedDay,renderWeek};
