'use strict';
const schedules=require('../src/data/regular-schedules.json');
const {koreaDate,addDays}=require('../src/shared/calendar-data');
// Extend through the next calendar month on every scheduled site rebuild.
// Actual episode records keep their IDs; an untouched placeholder is replaced.
function applyRegularSchedules(rows,today=koreaDate(),rules=schedules){
 let result=[...rows];
 const end=new Date(Date.UTC(Number(today.slice(0,4)),Number(today.slice(5,7))+1,0)).toISOString().slice(0,10);
 for(const rule of rules){
  const actual=new Map(result.filter(r=>!r.hidden&&r.recurringSchedule!==rule.id&&r.status==='available'&&r.dateStatus==='confirmed'&&r.dateBasis==='video-published'&&r.program?.startsWith(rule.program)&&/EP\.?\s*\d+/i.test(r.program)&&/^https:\/\/(?:www\.)?youtube\.com\/watch\?v=/.test(r.source?.url||'')).map(r=>[r.date,r]));
  const untouched=r=>r.recurringSchedule===rule.id&&r.eventState==='scheduled'&&r.status==='documented'&&!r.hidden&&r.title===rule.title&&r.updatedAt===r.addedAt&&!(r.additionalSources||[]).length&&r.calendar?.time===rule.time&&!r.calendar?.state;
  const replaced=new Set(result.filter(r=>untouched(r)&&actual.has(r.date)).map(r=>r.date));
  result=result.filter(r=>!(untouched(r)&&actual.has(r.date)));
  // Publishing an episode replaces the planned slot, without claiming its filming date.
  result=result.map(r=>replaced.has(r.date)&&actual.get(r.date)?.id===r.id?{...r,calendar:{...r.calendar,enabled:true,type:'broadcast',time:rule.time,timeLabel:'정기 공개 시각',title:r.title,note:r.note+'\n캘린더 날짜는 영상 공개일이며 촬영일이 아닙니다.'}}:r);
  for(let day=today>rule.startsOn?today:rule.startsOn;day<=end;day=addDays(day,1)){
   if(new Date(day+'T00:00:00Z').getUTCDay()!==rule.weekday)continue;
   const id=day.replaceAll('-','')+'-'+rule.id+'-schedule';
   if(result.some(r=>r.id===id)||actual.has(day))continue;
   result.push({id,date:day,addedAt:today,updatedAt:today,title:rule.title,program:rule.program,type:'official',members:rule.members,songs:[],album:'',thumbnail:'',source:rule.source,additionalSources:[],status:'documented',dateStatus:'confirmed',dateBasis:'broadcast',tags:[day.slice(0,4),'예정','정기 공개'],note:rule.note,eventState:'scheduled',recurringSchedule:rule.id,calendar:{enabled:true,type:'broadcast',time:rule.time,timeLabel:'매주 일요일 · 정기 공개'},homeActions:{watch:rule.source.url,notice:rule.source.url}});
  }
 }
 return result;
}
module.exports=applyRegularSchedules;
