'use strict';
const {exactDate,koreaDate}=require('../shared/calendar-data');
const DAY=86400000;
const milestones=[
 {label:'데뷔',date:'2006-03-12',note:'첫 방송'},
 // Public reunion announcement, not the March 30 single/fan meeting.
 // Source: https://www.khan.co.kr/article/202603121616001
 {label:'다시 함께',date:'2026-03-12',note:'재결합 공식 발표'}
];

// Count calendar dates in Korea, including the starting date as day one.
function daysSince(start,today=koreaDate()){
 if(!exactDate(start)||!exactDate(today))return null;
 return Math.max(0,Math.round((Date.parse(today+'T00:00:00Z')-Date.parse(start+'T00:00:00Z'))/DAY)+1);
}
function untilNextKoreaDay(now=new Date()){
 const next=Date.parse(koreaDate(now)+'T00:00:00+09:00')+DAY;
 return Math.max(1000,next-now.getTime()+100);
}
function refreshHomeDays(root=document){
 const today=koreaDate();
 root.querySelectorAll('[data-home-day-start]').forEach(item=>{
  const days=daysSince(item.dataset.homeDayStart,today);
  if(days!==null)item.textContent=days.toLocaleString('ko-KR');
 });
}
function renderHomeDays(today=koreaDate()){
 return `<dl class="sa-home-days" aria-label="씨야와 함께한 시간 · 시작일을 1일째로 계산">${milestones.map(m=>`<div title="${m.date.replaceAll('-','.')} · ${m.note}"><dt>${m.label}</dt><dd><span class="sa-home-day-value"><strong data-home-day-start="${m.date}">${daysSince(m.date,today).toLocaleString('ko-KR')}</strong>일째</span><span class="sa-visually-hidden"> · <time datetime="${m.date}">${m.date.replaceAll('-','.')}</time> ${m.note} 기준</span></dd></div>`).join('')}</dl>`;
}
module.exports={daysSince,untilNextKoreaDay,refreshHomeDays,renderHomeDays};
