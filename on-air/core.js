(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.SeeyaOnAir=factory();})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 const VIDEO=/^[A-Za-z0-9_-]{11}$/;
 function validate(config){
  if(!config||!Array.isArray(config.playlist)||!config.playlist.length)throw Error('편성표가 비어 있어요.');
  for(const v of config.playlist)if(!VIDEO.test(v.videoId)||!v.title||!Number.isFinite(v.duration)||v.duration<=0)throw Error('영상 정보와 길이를 확인해 주세요.');
  return config;
 }
 function position(event,list,now){
  const start=Number(event?.startsAt),end=Number(event?.endsAt);
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return {phase:'unscheduled'};
  if(now<start)return {phase:'before',remaining:Math.ceil((start-now)/1000)};
  if(now>=end)return {phase:'ended'};
  if(!list.length)return {phase:'unscheduled'};
  const anchor=event.playback,anchorIndex=anchor?list.findIndex(v=>v.id===anchor.itemId):0;
  const base=anchor&&anchorIndex>=0?anchor.startedAt:start,first=Math.max(0,anchorIndex);
  const total=list.reduce((s,v)=>s+v.duration,0),elapsed=Math.max(0,(now-base)/1000),cycle=Math.floor(elapsed/total);
  let offset=elapsed-cycle*total,index=first,prior=0,walked=0;
  while(walked<list.length-1&&offset>=list[index].duration){offset-=list[index].duration;prior+=list[index].duration;index=(index+1)%list.length;walked++;}
  const slotStart=base+(cycle*total+prior)*1000,slotEnd=Math.min(end,slotStart+list[index].duration*1000);
  return {phase:'live',index,offset,cycle,slotStart,slotEnd,slotKey:(list[index].id||index)+':'+slotStart,next:slotEnd<end?(index+1)%list.length:null};
 }
 function upcoming(event,list,now,count=5){
  const p=position(event,list,now);if(['ended','unscheduled'].includes(p.phase))return [];
  const out=[];let cursor=p.phase==='before'?event.startsAt:p.slotStart;
  for(let n=0;n<count&&cursor<event.endsAt;n++){
   const item=position(event,list,cursor);out.push({...item,video:list[item.index],startsAt:cursor});cursor=item.slotEnd;
  }return out;
 }
 const clock=n=>{n=Math.max(0,Math.floor(n));return (n>=3600?Math.floor(n/3600)+':':'')+String(Math.floor(n%3600/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');};
 function messageError(nickname,text){
  if(!nickname.trim()||Array.from(nickname.trim()).length>12)return '닉네임은 1~12자로 입력해 주세요.';
  if(!text.trim()||Array.from(text.trim()).length>200)return '메시지는 1~200자로 입력해 주세요.';
  if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text))return '사용할 수 없는 문자가 있어요.';
  return '';
 }
 function validEvent(e){
  if(!e)return null;
  if(typeof e.title!=='string'||!e.title.trim()||e.title.length>100||!Number.isFinite(e.startsAt)||!Number.isFinite(e.endsAt)||e.endsAt<=e.startsAt||e.endsAt-e.startsAt>21600000)throw Error('방송 제목과 예약 시간을 확인해 주세요.');
  if(e.description!=null&&(typeof e.description!=='string'||e.description.length>400))throw Error('설명은 400자 이내로 입력해 주세요.');
  if(e.playlist){validate(e);if(e.playlist.length>100||new Set(e.playlist.map(v=>v.id)).size!==e.playlist.length||e.playlist.some(v=>!/^[-\w]{1,80}$/.test(v.id)||v.title.length>200||!Number.isInteger(v.duration)||v.duration>43200))throw Error('재생 목록 형식을 확인해 주세요.');
   if(e.playback&&(!e.playlist.some(v=>v.id===e.playback.itemId)||!Number.isFinite(e.playback.startedAt)))throw Error('현재 영상 정보가 목록과 일치하지 않습니다.');
  }
  return e;
 }
 return {validate,position,upcoming,clock,messageError,validEvent};
});
