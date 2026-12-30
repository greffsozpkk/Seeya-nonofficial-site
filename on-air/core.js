(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.SeeyaOnAir=factory();})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 const maxMinutes=24*60;
 const VIDEO=/^[A-Za-z0-9_-]{11}$/;
 function megaFile(input){
  const value=String(input||'').trim();
  const match=value.match(/^https:\/\/(?:www\.)?mega\.(?:nz|co\.nz|io)\/(?:(?:file|embed)\/([\w-]{8})#|#!([\w-]{8})!)([\w-]{43})(?:[!/]\d+s)?$/);
  return match?'https://mega.nz/file/'+(match[1]||match[2])+'#'+match[3]:null;
 }
 function validate(config){
  if(!config||!Array.isArray(config.playlist)||!config.playlist.length)throw Error('편성표가 비어 있어요.');
  for(const v of config.playlist)if((v.mega===true?v.videoId!==undefined:v.mega!==undefined||typeof v.videoId!=='string'||!VIDEO.test(v.videoId))||typeof v.title!=='string'||!v.title.trim()||!Number.isFinite(v.duration)||v.duration<=0)throw Error('영상 정보와 길이를 확인해 주세요.');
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
 function youtubeId(input){
  try{const u=new URL(input.trim());if(!['https:','http:'].includes(u.protocol))return null;const host=u.hostname.toLowerCase().replace(/^www\./,'');let id;
   if(host==='youtu.be')id=u.pathname.split('/')[1];
   else if(['youtube.com','m.youtube.com','music.youtube.com'].includes(host))id=u.pathname==='/watch'?u.searchParams.get('v'):/^\/(shorts|embed|live)\//.test(u.pathname)?u.pathname.split('/')[2]:null;
   return VIDEO.test(id||'')?id:null;
  }catch{return null;}
 }
 // Older saved schedules may include the KBS clip which returns YouTube error 150.
 function playableEvent(e,defaults){
  const replacement=defaults.find(v=>v.videoId==='I6yE2PFlSaU');
  if(!replacement||!Array.isArray(e?.playlist))return e;
  return {...e,playlist:e.playlist.map(v=>v.videoId==='L0plLJw2v-I'?{...v,...replacement,id:v.id}:v)};
 }
 function validEvent(e){
  if(!e)return null;
  if(typeof e.title!=='string'||!e.title.trim()||e.title.length>100||!Number.isFinite(e.startsAt)||!Number.isFinite(e.endsAt)||e.endsAt<=e.startsAt||e.endsAt-e.startsAt>maxMinutes*60000)throw Error('방송 제목과 예약 시간을 확인해 주세요.');
  if(e.description!=null&&(typeof e.description!=='string'||e.description.length>400))throw Error('설명은 400자 이내로 입력해 주세요.');
  if(e.playlist){validate(e);if(e.playlist.length>100||new Set(e.playlist.map(v=>v.id)).size!==e.playlist.length||e.playlist.some(v=>!/^[-\w]{1,80}$/.test(v.id)||v.title.length>200||!Number.isInteger(v.duration)||v.duration>43200))throw Error('재생 목록 형식을 확인해 주세요.');
   if(e.playback&&(!e.playlist.some(v=>v.id===e.playback.itemId)||!Number.isFinite(e.playback.startedAt)))throw Error('현재 영상 정보가 목록과 일치하지 않습니다.');
  }
  return e;
 }
 function editEvent(current,command,time,config){
  current=playableEvent(current,config.playlist);
  const fallback=config.playlist.map((v,i)=>({...v,id:'initial-'+i}));
  const e=JSON.parse(JSON.stringify(current||{title:config.title,description:config.description,startsAt:time+600000,endsAt:time+11400000,playlistVersion:config.playlistVersion}));
  e.playlist=e.playlist||fallback;
  const p=position(e,e.playlist,time);
  // Rename by stable id. Do not touch the clock, active slot or media source.
  if(command.type==='rename'){
   if(!current||p.phase==='ended')throw Error('예약하거나 방송을 시작한 뒤 제목을 수정할 수 있어요.');
   const item=e.playlist.find(v=>v.id===command.id);
   if(!item)throw Error('목록이 변경되었습니다. 다시 선택해 주세요.');
   const title=typeof command.title==='string'?command.title.trim():'';
   if(!title||title.length>200||/[\u0000-\u001f\u007f]/.test(title))throw Error('영상 제목을 한 줄로 1~200자 입력해 주세요.');
   item.title=title;
   e.revision=(Number(current.revision)||0)+1;
   return validEvent(e);
  }
  // Editing the end time never rebases the running playlist or starts a new room.
  if(command.type==='duration'){
   if(p.phase!=='live')throw Error('방송 중에만 진행 시간을 바꿀 수 있어요.');
   const minutes=command.minutes;
   if(!Number.isInteger(minutes)||minutes<1||minutes>maxMinutes)throw Error('총 진행 시간은 1~1,440분으로 입력해 주세요.');
   e.endsAt=e.startsAt+minutes*60000;
   if(e.endsAt<=time)throw Error('이미 지난 시간이에요. 지금 끝내려면 방송 종료를 눌러 주세요.');
   e.revision=(Number(current.revision)||0)+1;
   return validEvent(e);
  }
  if(p.phase==='live')e.playback={itemId:e.playlist[p.index].id,startedAt:p.slotStart};
  else e.playback=e.playback||{itemId:e.playlist[0].id,startedAt:e.startsAt};
  const find=id=>{const i=e.playlist.findIndex(v=>v.id===id);if(i<0)throw Error('목록이 변경되었습니다. 다시 선택해 주세요.');return i;};
  switch(command.type){
   case 'metadata':e.title=command.title.trim();e.description=command.description.trim();break;
   case 'append':case 'append-play':
    if(e.playlist.length>=100)throw Error('최대 100편까지 추가할 수 있습니다.');
    if(e.playlist.some(v=>v.id===command.item.id))throw Error('이미 추가된 항목입니다.');
    e.playlist.push(command.item);
    if(command.type==='append')break;
    command={...command,id:command.item.id};
   case 'play':
    if(p.phase!=='live')throw Error('방송 시작 후 지금 재생을 사용할 수 있습니다.');
    find(command.id);e.playback={itemId:command.id,startedAt:time};break;
   case 'move':case 'reorder':{
    const from=find(command.id);
    if(command.type==='move'&&![-1,1].includes(command.direction))throw Error('이동할 수 없는 위치입니다.');
    const to=command.type==='move'?from+command.direction:command.to;
    if(!Number.isInteger(to)||to<0||to>=e.playlist.length)throw Error('이동할 수 없는 위치입니다.');
    const [video]=e.playlist.splice(from,1);
    e.playlist.splice(to,0,video);
    break;
   }
   case 'remove':{const i=find(command.id);if(e.playlist.length===1)throw Error('영상은 최소 1편이 필요합니다.');if(p.phase==='live'&&i===p.index)throw Error('다른 영상을 재생한 뒤 현재 영상을 삭제해 주세요.');e.playlist.splice(i,1);break;}
   case 'start':case 'schedule':{
    const start=command.type==='start'?time:command.startsAt,minutes=Number(command.minutes);
    if(!Number.isFinite(start)||!Number.isInteger(minutes)||minutes<1||minutes>maxMinutes||command.type==='schedule'&&start<=time)throw Error('미래 시작 시간과 1~1,440분의 진행 시간을 입력해 주세요.');
    e.startsAt=start;e.endsAt=start+minutes*60000;e.playback={itemId:e.playlist[0].id,startedAt:start};break;
   }
   case 'stop':e.startsAt=Math.min(e.startsAt,time-1);e.endsAt=time;break;
   default:throw Error('지원하지 않는 편성 작업입니다.');
  }
  if(p.phase!=='live'&& !['start','schedule','play','append-play'].includes(command.type))e.playback={itemId:e.playlist[0].id,startedAt:e.startsAt};
  e.revision=(Number(current?.revision)||0)+1;e.playlistVersion='dynamic-v1';return validEvent(e);
 }
 function inWindow(event,time){
  return !!event && time>=event.startsAt-600000 && time<event.endsAt;
 }
 function chatUsage(presence,counts){
  const viewers=Object.values(presence||{}).filter(v=>v&&Object.keys(v).length);
  const total=Object.values(counts||{}).reduce((n,v)=>n+v,0);
  return {people:viewers.length,tabs:viewers.reduce((n,v)=>n+Object.keys(v).length,0),total,estimatedKB:total*30};
 }
 return {megaFile,maxMinutes,playableEvent,inWindow,chatUsage,sendInterval:3000,validate,position,upcoming,clock,messageError,youtubeId,validEvent,editEvent};
});
