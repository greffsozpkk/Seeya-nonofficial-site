import * as transport from './socket.js?v=0a39732da557';
const {loadEvent,watchEvent}=transport;
const localTest=document.body.dataset.screen==='on-air-test';
const Core=window.SeeyaOnAir,$=id=>document.getElementById(id),root=$('onAir');
let config,event,backend=null,phase='',slot='',player=null,playerReady=false,started=false,userPaused=false,playerGeneration=0;
let demo=true,broken=false,chatClosed=false,admin=false,muted=false,connecting=false,connectionGeneration=0,offset=0;
let sending=false,nickname='',messages=[],lastSent=0,lastText='',reportTarget=null,newUnread=false;
let eventUnsubscribe=null,preview=null,fallback=[];
let uid='local-me',timer,disposed=false,apiPromise=null,internalUntil=0,liveNotice='';
const params=new URLSearchParams(location.search),offline=localTest&&params.get('offline')==='1';
const personal=!localTest&&params.get('demo')==='1';
let sendInterval=Core.sendInterval;
let waiting=false,watchGeneration=0,watchFailed=false,checking=false,solo=false,failed=false,refreshAfter=0;
const cacheKey=()=> 'seeya-oa-schedule:'+(config.worker||config.firebase.databaseURL)+':'+config.eventId;
const now=()=>Date.now()+offset;
const fmtDate=t=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',weekday:'short'}).format(t);
const fmtTime=t=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hour12:false}).format(t);
const setText=(id,v)=>{if($(id).textContent!==String(v))$(id).textContent=v;};
const say=t=>setText('oaPlayerNotice',t);
// Scheduled Cloudflare room only. Leave personal playback and admin previews unrestricted.
const sound=root.querySelector('[data-oa-audio]'),mute=sound.querySelector('button'),volume=sound.querySelector('input');
const broadcast=()=>!!config?.worker&&!solo;
let level=null,mutedHere=false,volumeCheck=0,lastNonzero=100,correctAfter=0,checkStartAfter=0;
function displayVolume(n,silent){
 mute.setAttribute('aria-pressed',String(silent));
 mute.title=silent?'음소거 해제':'음소거';
 mute.setAttribute('aria-label',mute.title);
 volume.value=n;
 volume.setAttribute('aria-valuetext',silent?'음소거, 설정 음량 '+n+'%':n+'%');
 sound.querySelector('span').textContent=silent?'음소거':n+'%';
}
function reflectVolume(){
 if(!playerReady||!broadcast())return;
 const actual=player.getVolume?.();
 const n=Number.isFinite(actual)?Math.round(actual):level??100;
 if(n>0)lastNonzero=n;
 displayVolume(n,(player.isMuted?.()??mutedHere)||n===0);
}
function applyVolume(){
 if(!playerReady||!broadcast())return;
 if(level===null){reflectVolume();return;}
 player.setVolume?.(level);
 if(mutedHere||level===0)player.mute?.();else player.unMute?.();
 displayVolume(level,mutedHere||level===0);
 clearTimeout(volumeCheck);
 const expected=level;
 volumeCheck=setTimeout(()=>{
  if(!playerReady||!broadcast())return;
  const actual=player.getVolume?.();
  // Some mobile players only allow hardware volume adjustments.
  if(expected>0&&Number.isFinite(actual)&&Math.abs(expected-actual)>1){
   sound.querySelector('label').hidden=true;
   sound.querySelector('span').hidden=true;
   sound.querySelector('small').hidden=false;
  }
  reflectVolume();
 },650);
}
volume.oninput=()=>{
 level=volume.valueAsNumber;mutedHere=level===0;
 if(level>0)lastNonzero=level;
 applyVolume();
};
mute.onclick=()=>{
 const silent=mute.getAttribute('aria-pressed')==='true';
 level=volume.valueAsNumber||lastNonzero;mutedHere=!silent;
 applyVolume();
};
function checkPlayback(p){
 if(!broadcast()||!playerReady||userPaused||document.hidden||p.phase!=='live')return;
 const state=player.getPlayerState?.();
 // Some embeds remain unstarted without reporting onAutoplayBlocked.
 if(checkStartAfter&&Date.now()>=checkStartAfter&&(state===-1||state===5)){
  resumePrompt('재생 대기 중입니다. ‘현재 방송에 합류’를 눌러 영상을 다시 불러오세요.');
 }else if(state===1)alignPlayback(p);
}
function alignPlayback(p,immediate=false){
 if(!broadcast()||!playerReady||userPaused||p.phase!=='live'||document.hidden||player.getPlayerState?.()!==1)return;
 if(!immediate&&Date.now()<correctAfter)return;
 const target=config.playlist[p.index];
 const playing=Core.youtubeId(player.getVideoUrl?.()||'');
 if(playing!==target.videoId)return;
 const currentTime=player.getCurrentTime?.();
 if(!Number.isFinite(currentTime)||p.slotEnd-now()<1500)return;
 if(player.getPlaybackRate?.()&&player.getPlaybackRate()!==1)player.setPlaybackRate?.(1);
 if(Math.abs(currentTime-p.offset)>(immediate?0.75:3)){
  correctAfter=Date.now()+5000;
  player.seekTo(p.offset,true);
 }
}
function stopPlayer(){
 clearTimeout(volumeCheck);sound.hidden=true;
 playerGeneration++;try{player?.destroy();}catch{}
 player=null;playerReady=false;started=false;userPaused=false;
 $('oaPlayer').replaceChildren();$('oaCover').hidden=false;
}
function getApi(){
 if(window.YT?.Player)return Promise.resolve(window.YT);
 if(apiPromise)return apiPromise;
 apiPromise=new Promise((resolve,reject)=>{
  const previous=window.onYouTubeIframeAPIReady,script=document.createElement('script');let settled=false;
  const done=ok=>{if(settled)return;settled=true;clearTimeout(timeout);if(window.onYouTubeIframeAPIReady===ready)window.onYouTubeIframeAPIReady=previous;if(ok)resolve(window.YT);else{apiPromise=null;script.remove();reject(Error('YouTube 플레이어를 불러오지 못했어요. 다시 시작하거나 원본 링크를 이용해 주세요.'));}};
  const ready=()=>{try{previous?.();}finally{done(!!window.YT?.Player);}};
  window.onYouTubeIframeAPIReady=ready;script.src='https://www.youtube.com/iframe_api';script.onerror=()=>done(false);const timeout=setTimeout(()=>done(false),20000);document.head.append(script);
 });return apiPromise;
}
function current(){return Core.position(event,config.playlist,now());}
function loadSlot(force=false){
 const p=current();if(p.phase!=='live'||!playerReady)return;
 const video=config.playlist[p.index];internalUntil=Date.now()+1500;
 try{
  if(force||!userPaused)player.loadVideoById({videoId:video.videoId,startSeconds:p.offset});
  else player.cueVideoById({videoId:video.videoId,startSeconds:p.offset});
  checkStartAfter=correctAfter=Date.now()+3500;
  applyVolume();
  say(userPaused&&!force?'일시정지 중이에요. 재생하면 현재 방송 위치에서 함께 볼 수 있어요.':'공통 편성 위치에 맞춰 재생합니다. 광고·연결 상태에 따라 차이가 생길 수 있어요.');
 }catch{say('영상 제어가 연결되지 않았어요. 원본 링크를 이용해 주세요.');}
}
function resumePrompt(message){
 checkStartAfter=0;userPaused=true;
 $('oaSync').hidden=false;say(message);
}
function handlePlayerState(state){
 if(state===1){
  checkStartAfter=0;
  const resumed=userPaused;
  userPaused=false;
  if(broadcast()){
   $('oaSync').hidden=true;
   alignPlayback(current(),resumed);
   say('현재 방송에 맞춰 재생 중입니다. 음량은 내 기기에서만 바뀝니다.');
  }else say(solo?'개인 시청 중입니다. 채팅과 접속 집계에는 연결하지 않습니다.':'함께 시청 중입니다. 영상 안의 버튼으로 음량과 재생을 조절할 수 있어요.');
 }else if(state===2&&(broadcast()||Date.now()>internalUntil)){
  resumePrompt(broadcast()?'일시정지했습니다. 다시 재생하면 현재 방송 위치로 이동합니다.':'일시정지 중이에요. 다른 분들의 편성 시간은 계속 흐릅니다.');
 }else if(state===0)say('이 영상이 끝났어요. 공통 편성의 다음 무대 시간에 이어집니다.');
}
async function start(){
 if(current().phase!=='live')return;
 if(playerReady){
  if(broadcast()&&userPaused&&[2,5].includes(player.getPlayerState?.())){
   // Resume on this user gesture. Align on PLAYING instead of reloading the iframe.
   player.playVideo();
   return;
  }
  userPaused=false;loadSlot(true);return;
 }
 if(started)return;
 started=true;const generation=++playerGeneration;$('oaStart').disabled=true;say('YouTube 플레이어를 연결하고 있어요.');
 try{
  const YT=await getApi();if(generation!==playerGeneration||current().phase!=='live')return;
  const mount=document.createElement('div');$('oaPlayer').replaceChildren(mount);
  $('oaCover').hidden=true;
  const initial=current(),videoId=config.playlist[initial.index].videoId;
  const vars=broadcast()?{controls:0,disablekb:1,fs:0,autoplay:1,start:Math.floor(initial.offset)}:{controls:1};
  player=new YT.Player(mount,{width:'100%',height:'100%',...(broadcast()?{videoId}:{}),playerVars:{playsinline:1,...vars,rel:0,origin:location.origin},events:{
   onReady(){
    if(generation!==playerGeneration)return;
    playerReady=true;$('oaStart').disabled=false;sound.hidden=!broadcast();
    if(!broadcast()||current().slotKey!==initial.slotKey)loadSlot(true);
    else{
     checkStartAfter=correctAfter=Date.now()+3500;
     applyVolume();
     if(!userPaused)say('현재 방송에 연결하고 있습니다.');
     if(player.getPlayerState?.()===1)handlePlayerState(1);
    }
   },
   onStateChange(e){if(generation===playerGeneration)handlePlayerState(e.data);},
   onAutoplayBlocked(){if(generation===playerGeneration)resumePrompt('자동 재생이 차단되었습니다. 영상의 재생 버튼을 눌러 방송에 합류하세요.');},
   onError(e){
    if(generation!==playerGeneration)return;
    checkStartAfter=0; $('oaSync').hidden=false;
    say('이 영상은 현재 재생할 수 없어요'+([100,101,150].includes(e.data)?' (삭제·비공개·삽입 제한 가능)':'')+'. 원본 링크를 확인해 주세요. 다음 무대는 정해진 편성 시간에 시작됩니다.');
   }
  }});
 }catch(e){if(generation!==playerGeneration)return;stopPlayer();$('oaStart').disabled=false;say(e.message);}
}
function renderSchedule(){
 const list=$('oaSchedule');list.replaceChildren();const p=current();
 let rows=Core.upcoming(event,config.playlist,now(),5);
 if(!rows.length)rows=config.playlist.map((video,index)=>({video,index,startsAt:null}));
 for(const row of rows){const li=document.createElement('li'),time=document.createElement('time'),body=document.createElement('div'),title=document.createElement('strong'),meta=document.createElement('p'),tag=document.createElement('span');
  const isCurrent=p.phase==='live'&&row.slotKey===p.slotKey;
  li.classList.toggle('oa-current',isCurrent);time.textContent=row.startsAt?fmtTime(row.startsAt):String(row.index+1).padStart(2,'0');title.textContent=row.video.title;meta.textContent=[row.video.program,row.video.channel].filter(Boolean).join(' · ');tag.textContent=isCurrent?'ON AIR':Core.clock(row.video.duration);body.append(title,meta);li.append(time,body,tag);list.append(li);
 }
 setText('oaListMeta',config.playlist.length+'편 · '+Core.clock(config.playlist.reduce((s,v)=>s+v.duration,0))+' 순환');
}
function chatAvailable(){return phase==='live'&&!solo&&!broken&&!chatClosed&&!muted&&(demo||!!backend?.ready);}
function updateChat(){
 const available=chatAvailable();$('oaNickname').disabled=!available;$('oaJoin').querySelector('button').disabled=!available;$('oaMessage').disabled=!available;$('oaSend').disabled=!available||sending||now()-lastSent<sendInterval;
 $('oaJoin').hidden=!!nickname;$('oaCompose').hidden=!nickname;
 const status=solo?'개인 시청 중에는 채팅이 연결되지 않습니다.':phase==='live'&&broken?'채팅 연결이 끊겼어요. 영상은 계속 볼 수 있습니다.':phase==='ended'?'오늘의 단관이 끝났어요. 새로운 메시지는 보낼 수 없어요.':phase!=='live'?'시작 시간이 되면 채팅도 함께 열립니다.':muted?'운영자가 채팅 참여를 제한했습니다. 영상은 계속 볼 수 있어요.':chatClosed?'운영자가 채팅을 잠시 닫았어요.':!demo&&!backend?.ready?'채팅에 연결하고 있어요. 영상은 먼저 시청할 수 있습니다.':'';
 setText('oaChatStatus',status||liveNotice);setText('oaMe',nickname);
 $('oaSimulate').hidden=!demo||phase!=='live';
 if(demo){setText('oaSimulate',broken?'채팅 다시 연결':'채팅 장애 체험');setText('oaPresence',broken?'채팅 미연결':'로컬 체험');}
 else if(solo||phase!=='live')setText('oaPresence','채팅 미연결');
}
function tick(){
 if(!config||disposed)return;const p=current(),changed=p.phase!==phase;
 manageWatch();
 if(changed){phase=p.phase;
  $('oaSync').hidden=broadcast();
  if(config.worker){
   $('oaSync').textContent=broadcast()?'현재 방송에 합류':'현재 방송 위치로 이동';
   root.querySelector('[data-oa-tip]').textContent=broadcast()?'재생을 다시 시작하면 현재 방송 위치로 돌아옵니다.':'차이가 느껴지면 ‘현재 방송 위치로 이동’을 눌러주세요.';
  }
  $('oaStart').disabled=false;
  setText('oaStatus',{before:'방송 대기',live:'방송 중',ended:'방송 종료',unscheduled:'예약 없음'}[phase]);$('oaStatus').dataset.phase=phase;
  $('oaStart').hidden=phase!=='live';$('oaSync').disabled=phase!=='live';
  if(phase!=='live'){stopPlayer();closeBackend();broken=false;preview?.pause(false);
   messages=[];renderMessages();setText('oaCoverTitle',phase==='ended'?'방송이 종료되었습니다':phase==='unscheduled'?'예정된 방송이 없습니다':'방송 시작 대기');setText('oaCoverText',phase==='ended'?'다음 무대에서 다시 만나요.':phase==='unscheduled'?'관리자가 방송을 예약하면 시간이 표시됩니다.':'예약 시간에 방송과 채팅이 시작됩니다.');say(phase==='ended'?'단관이 종료되어 영상과 채팅 연결을 마쳤습니다.':'영상 재생은 시작 버튼을 누른 뒤 연결됩니다.');}
  else{setText('oaCoverTitle','방송 중');setText('oaCoverText','시청하기를 누르면 현재 방송 위치에서 재생됩니다.');if(!demo&&!solo&&!offline)openBackend();}
 }
 if(solo&&phase==='live'){
  setText('oaStatus','개인 시청');setText('oaCoverTitle','개인 미리보기');
  setText('oaCoverText','시청하기를 누르면 이 기기에서만 재생됩니다.');
 }
 const connected=Core.inWindow(event,now())&&!solo;
 $('oaRefresh').hidden=demo||offline||personal||connected&&!watchFailed&&!failed&&!broken;
 $('oaRefresh').disabled=checking||Date.now()<refreshAfter;
 $('oaSolo').hidden=!!event||!failed;
 setText('oaConnection',solo?'개인 시청 · 채팅 미연결':checking?'예약 확인 중…':liveNotice||(demo?'로컬 체험 · Firebase 미연결':connected?'실시간 편성 연결 시간입니다.':'시작 10분 전부터 종료 5분 후까지 실시간 편성을 연결합니다.'));
 setText('oaDate',solo?'개인 재생 목록':event?fmtDate(event.startsAt)+' · '+fmtTime(event.startsAt)+'–'+fmtTime(event.endsAt)+' (한국 시간)':'예약 시간 미정');
 setText('oaCountdown',solo?'':phase==='before'?'시작까지 '+Core.clock(p.remaining):phase==='live'?'종료까지 '+Core.clock(Math.ceil((event.endsAt-now())/1000)):phase==='ended'?'예약된 방송 시간이 종료되었습니다.':'');
 const index=p.phase==='live'?p.index:0,v=config.playlist[index];
 setText('oaNowLabel',phase==='live'?'NOW PLAYING · 현재 편성':phase==='ended'?'재생 목록':'첫 번째 영상');setText('oaNowTitle',v.title);setText('oaNowMeta',[v.artist,v.program,v.channel].filter(Boolean).join(' · '));$('oaOriginal').href='https://www.youtube.com/watch?v='+v.videoId;
 setText('oaElapsed',Core.clock(p.offset||0));setText('oaDuration',Core.clock(v.duration));$('oaProgress').max=v.duration;$('oaProgress').value=p.offset||0;
 const next=p.phase==='live'?p.next:phase==='before'?0:null;
 setText('oaNext',next===null?'다음 영상 없음':config.playlist[next].title);setText('oaNextTime',next===null?'':fmtTime(p.phase==='live'?p.slotEnd:event.startsAt));
 const nextSlot=p.slotKey||phase;if(slot!==nextSlot||changed){slot=nextSlot;renderSchedule();if(phase==='live'&&started)loadSlot();}
 else if(started)checkPlayback(p);
 updateChat();
}
// Keep the iframe and both forms mounted. Moving the iframe can reset YouTube.
const expand=root.querySelector('.oa-expand'),layout=root.querySelector('.oa-layout');
const chatLog=$('oaMessages');
let wide=false,restoreScroll=0;
const obscured=[];
let followingChat=true;
chatLog.addEventListener('scroll',()=>{
 followingChat=chatLog.scrollHeight-chatLog.clientHeight-chatLog.scrollTop<32;
 if(followingChat&&newUnread){newUnread=false;$('oaNewMessages').hidden=true;}
});
new ResizeObserver(()=>{
 if(followingChat)chatLog.scrollTop=chatLog.scrollHeight;
}).observe(chatLog);
function fitViewport(){
 const view=window.visualViewport;
 if(!wide||!view)return;
 layout.style.setProperty('--oa-height',view.height+'px');
 layout.style.setProperty('--oa-top',view.offsetTop+'px');
}
function toggleView(){
 const atEnd=chatLog.scrollHeight-chatLog.clientHeight-chatLog.scrollTop<32;
 const logTop=chatLog.getBoundingClientRect().top;
 const anchor=atEnd?null:[...chatLog.children].find(row=>row.getBoundingClientRect().bottom>logTop);
 const before=anchor&&anchor.getBoundingClientRect().top-logTop;
 wide=!wide;
 if(wide){
  restoreScroll=window.scrollY;
  for(let node=root;node!==document.body;node=node.parentElement){
   for(const sibling of node.parentElement.children){
    if(sibling!==node&&!sibling.inert&&sibling instanceof HTMLElement&&!['SCRIPT','STYLE','LINK'].includes(sibling.tagName)){
     sibling.inert=true;obscured.push(sibling);
    }
   }
  }
 }else{
  for(const el of obscured.splice(0))el.inert=false;
 }
 document.documentElement.classList.toggle('oa-theater',wide);
 expand.setAttribute('aria-pressed',String(wide));
 expand.querySelector('span').textContent=wide?'작게 보기':'크게 보기';
 fitViewport();
 if(!wide)window.scrollTo({top:restoreScroll,behavior:'instant'});
 if(atEnd)chatLog.scrollTop=chatLog.scrollHeight;
 else if(anchor)chatLog.scrollTop+=anchor.getBoundingClientRect().top-chatLog.getBoundingClientRect().top-before;
}
expand.onclick=toggleView;
window.visualViewport?.addEventListener('resize',fitViewport);
window.visualViewport?.addEventListener('scroll',fitViewport);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&wide&&!e.isComposing&&!e.defaultPrevented&&!$('oaReportDialog').open){
  e.preventDefault();toggleView();expand.focus({preventScroll:true});
 }
});
function renderMessages(){
 const log=$('oaMessages'),near=log.scrollHeight-log.scrollTop-log.clientHeight<65,old=log.scrollTop;log.replaceChildren();
 if(!messages.length){const p=document.createElement('p');p.className='oa-muted';p.textContent='아직 메시지가 없습니다.';log.append(p);}
 for(const m of messages.slice(-100)){
  const article=document.createElement('article');
  article.className='oa-message'+(m.uid===uid?' oa-mine':'');
  const line=document.createElement('p'),name=document.createElement('strong'),body=document.createElement('span');
  const sentAt=fmtTime(m.at);
  name.textContent=m.nickname;name.dir='auto';
  body.textContent=m.text.replace(/\s*\n\s*/g,' ');
  line.title=sentAt;
  line.append(name,' : ',body);
  if(m.example)line.prepend('예시 · ');
  const report=document.createElement('button');
  report.type='button';report.className='oa-report';report.title=sentAt+' · 신고';
  report.setAttribute('aria-label',m.nickname+'님의 메시지 신고');
  report.onclick=()=>openReport(m);
  article.append(line,report);log.append(article);
 }
 if(near){log.scrollTop=log.scrollHeight;newUnread=false;}else{log.scrollTop=old;newUnread=true;}$('oaNewMessages').hidden=!newUnread;

}
function openReport(m){if(!chatAvailable()){$('oaSendError').textContent='채팅이 열려 있을 때 신고할 수 있어요.';return;}reportTarget=m;setText('oaReportPreview',fmtTime(m.at)+' · '+m.nickname+' : '+m.text);$('oaReportDialog').showModal();}
function closeBackend(){connectionGeneration++;connecting=false;backend?.close();backend=null;if(!demo)setText('oaPresence','접속 집계 종료');}
async function openBackend(){
 if(demo||offline||solo||connecting||backend||phase!=='live'||disposed)return;
 connecting=true;const generation=++connectionGeneration;
 try{
  const connected=await (transport.connectChat||transport.connectFirebase)(config,{
   interval:v=>{
    if(generation!==connectionGeneration)return;
    sendInterval=v;setText('oaChatInfo','최근 100개 표시 · '+v/1000+'초마다 1회 전송 · 같은 내용은 30초 후 전송');
   },
   start:event.startsAt,active:()=>generation===connectionGeneration&&!disposed&&current().phase==='live',
   messages:v=>{if(generation!==connectionGeneration)return;messages=v;renderMessages();},
   count:n=>{if(generation===connectionGeneration)setText('oaPresence',n+'명 함께 접속 중');},
   offset:v=>{if(generation===connectionGeneration){offset=v;setText('oaSyncState','서버 시각으로 편성 보정');}},
   state:s=>{if(generation!==connectionGeneration)return;broken=!s.connected;muted=s.muted;chatClosed=s.closed;uid=s.uid;renderMessages();updateChat();},
   error:()=>{if(generation!==connectionGeneration)return;broken=true;setText('oaPresence','접속 인원 확인 불가');updateChat();}
  });
  if(generation!==connectionGeneration||phase!=='live'){connected.close();return;}
  backend=connected;connecting=false;updateChat();
 }catch{if(generation!==connectionGeneration)return;connecting=false;broken=true;setText('oaPresence','접속 인원 확인 불가');updateChat();}
}
function stopWatch(){
 watchGeneration++;waiting=false;eventUnsubscribe?.();eventUnsubscribe=null;
}
async function manageWatch(){
 if(demo||solo||disposed||offline||personal)return;
 if(!Core.inWindow(event,now())){
  if(waiting||eventUnsubscribe)stopWatch();
  watchFailed=false;return;
 }
 if(waiting||eventUnsubscribe||watchFailed)return;
 waiting=true;
 const generation=++watchGeneration;
 const active=()=>!disposed&&generation===watchGeneration;
 function failure(){
  if(!active())return;
  stopWatch();watchFailed=true;liveNotice='편성 변경을 받지 못했습니다. 마지막 편성을 유지합니다.';
 }
 try{
  const stop=await watchEvent(config,{active,event:v=>{if(active())receiveEvent(v);},
   offset:v=>{if(active())offset=v;},offline:()=>{if(active())liveNotice='편성 연결을 복구하고 있습니다. 마지막 편성을 유지합니다.';},error:failure});
  if(!active()){stop();return;}
  eventUnsubscribe=stop;waiting=false;
 }catch{failure();}
}
function receiveEvent(value,source='server'){
 try{
  const e=Core.validEvent(Core.playableEvent(value,fallback));
  if(e&&!e.playlist&&e.playlistVersion!==config.playlistVersion)throw Error('편성표 버전을 확인해 주세요.');
  if(event?.startsAt!==e?.startsAt||solo){
   if(!demo)closeBackend();
   if(event?.startsAt!==e?.startsAt){lastSent=0;lastText='';preview?.pause(false);}
   messages=[];renderMessages();broken=muted=chatClosed=false;
   if(solo)stopPlayer();
   phase='';slot='';
  }
  solo=source==='solo';event=e;config.playlist=e?.playlist||fallback;
  if(source==='server'){
   liveNotice='';failed=false;
   if(!demo)try{if(e)localStorage.setItem(cacheKey(),JSON.stringify(e));else localStorage.removeItem(cacheKey());}catch{}
  }
  setText('oaEventTitle',solo?'개인 시청':e?.title&&e.title!=='다시 만난 우리의 목소리'?e.title:config.title);
  setText('oaDescription',solo?'단관에 연결하지 않고 기본 목록을 재생합니다.':e?.description??config.description);tick();renderSchedule();
 }catch(e){liveNotice='편성 정보를 적용하지 못했습니다. '+e.message;failed=true;updateChat();}
}
async function refreshEvent(){
 if(demo||personal||disposed||checking||Date.now()<refreshAfter)return;
 checking=true;refreshAfter=Date.now()+3000;
 const known=event;
 try{
  if(offline)throw Error();
  const e=await loadEvent(config,v=>{if(event===known&&!disposed)offset=v;});
  if(disposed||event!==known)return;
  watchFailed=false;receiveEvent(e);
  if(broken&&phase==='live'){closeBackend();openBackend();}
 }catch{
  if(disposed||event!==known)return;
  failed=true;
  if(!event&&!offline)try{
   const cached=Core.validEvent(JSON.parse(localStorage.getItem(cacheKey())));
   if(cached&&cached.endsAt>now())receiveEvent(cached,'cache');
  }catch{}
  liveNotice=event?'예약 조회 실패 · 마지막 편성을 유지합니다.':'예약 조회 실패 · 기본 영상을 개인 시청할 수 있습니다.';
 }finally{checking=false;if(!disposed)tick();}
}
$('oaSimulate').onclick=()=>{
 if(!demo||phase!=='live')return;
 broken=!broken;preview.pause(broken);updateChat();
};
$('oaRefresh').onclick=refreshEvent;
$('oaSolo').onclick=()=>{
 if(!failed||event)return;
 const startsAt=now(),length=Math.min(21600,fallback.reduce((n,v)=>n+v.duration,0));
 receiveEvent({title:config.title,playlistVersion:config.playlistVersion,startsAt,endsAt:startsAt+length*1000},'solo');
 start();
};
async function init(){
 try{const response=await fetch('./config.json',{cache:'no-store'});if(!response.ok)throw Error();config=Core.validate(await response.json());}
 catch{setText('oaEventTitle','편성표를 불러오지 못했어요');say('페이지를 새로고침해 주세요.');$('oaJoin').querySelector('button').disabled=true;return;}
 demo=localTest&&!offline&&(params.get('demo')==='1'||config.mode!=='firebase');fallback=config.playlist;document.querySelector('.oa-preview').textContent=personal?'개인 미리보기':demo?'로컬 체험':localTest?'테스트 채널':'예약 단관';
 setText('oaEventTitle',config.title);setText('oaDescription',config.description);
 if(config.worker&&config.preview)document.querySelector('.oa-preview').textContent=personal?'개인 미리보기':'Cloudflare 테스트';
 try{nickname=sessionStorage.getItem('seeya-on-air-test-nickname')||'';}catch{}$('oaNickname').value=nickname;
 messages=[];renderMessages();tick();
 if(personal){
  // This link selects a track from the public list only, without any Firebase calls.
  const selected=fallback.findIndex(v=>v.videoId===params.get('video'));
  if(selected>0)fallback=[...fallback.slice(selected),...fallback.slice(0,selected)];
  const startsAt=now();
  receiveEvent({title:config.title,playlistVersion:config.playlistVersion,startsAt,endsAt:startsAt+config.durationMinutes*60000},'solo');
 }else if(demo){
  const {previewStore}=await import('./on-air-preview.js');
  preview=previewStore(config,{event:receiveEvent,messages:v=>{messages=phase==='live'?v:[];renderMessages();}},false);}
 else refreshEvent();
 timer=setInterval(tick,1000);tick();
}
$('oaStart').onclick=start;$('oaSync').onclick=start;
$('oaJoin').onsubmit=async e=>{e.preventDefault();if(!chatAvailable())return;const n=$('oaNickname').value.trim();const error=Core.messageError(n,'확인');if(error){setText('oaSendError',error);return;}try{nickname=backend?.join?await backend.join(n):n;}catch(e){setText('oaSendError',e.message);return;}try{sessionStorage.setItem('seeya-on-air-test-nickname',nickname);}catch{}setText('oaSendError','');updateChat();$('oaMessage').focus();};
$('oaRename').onclick=()=>{nickname='';try{sessionStorage.removeItem('seeya-on-air-test-nickname');}catch{}updateChat();$('oaNickname').focus();};
$('oaMessage').oninput=()=>setText('oaChars',Array.from($('oaMessage').value).length+' / 200');
$('oaMessage').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('oaCompose').requestSubmit();}};
$('oaCompose').onsubmit=async e=>{
 e.preventDefault();if(sending||!chatAvailable())return;const text=$('oaMessage').value.trim();let error=Core.messageError(nickname,text);
 if(config.worker&&text.split(/\r\n?|\n/).length>3)error='메시지는 세 줄까지 입력해 주세요.';
 if(now()-lastSent<sendInterval)error='잠시만요. 메시지는 '+sendInterval/1000+'초 간격으로 보낼 수 있어요.';if(text===lastText&&now()-lastSent<30000)error='같은 메시지는 잠시 뒤에 보내주세요.';
 if(error){setText('oaSendError',error);return;}
 sending=true;$('oaSend').disabled=true;const prior=lastSent;lastSent=now();
 try{if(demo){preview.send({id:crypto.randomUUID(),uid,nickname,text,at:Date.now()});}else {const reply=await backend.send(nickname,text);if(reply?.nickname)nickname=reply.nickname;}lastText=text;if($('oaMessage').value.trim()===text)$('oaMessage').value='';setText('oaChars',Array.from($('oaMessage').value).length+' / 200');setText('oaSendError','');}
 catch(e){lastSent=prior;setText('oaSendError',e?.feedback||'전송하지 못했어요. 연결·전송 간격·채팅 종료 여부를 확인해 주세요. 입력한 내용은 남겨두었습니다.');}sending=false;updateChat();
 setTimeout(()=>{if(!disposed)updateChat();},Math.max(0,lastSent+sendInterval-now()));
};
$('oaNewMessages').onclick=()=>{$('oaMessages').scrollTop=$('oaMessages').scrollHeight;$('oaNewMessages').hidden=true;newUnread=false;};
$('oaReportCancel').onclick=()=>$('oaReportDialog').close();
$('oaReportForm').onsubmit=async e=>{e.preventDefault();if(!reportTarget||!chatAvailable())return;try{if(!demo)await backend.report(reportTarget.id,$('oaReason').value);setText('oaSendError',demo?'로컬 체험에서는 신고가 전송되지 않습니다.':'신고가 접수되었습니다.');}catch{setText('oaSendError','이미 신고했거나 신고를 전송하지 못했어요.');}$('oaReportDialog').close();};
function resume(){
 if(disposed)return;
 tick();
 if(phase==='live'&&started&&!userPaused){if(broadcast())checkPlayback(current());else loadSlot();}
 if(!demo&&!offline&&!solo&&((!waiting&&!eventUnsubscribe)||broken||failed))refreshEvent();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume();});
window.addEventListener('online',resume);
window.addEventListener('pagehide',()=>{disposed=true;clearInterval(timer);closeBackend();stopWatch();preview?.close();stopPlayer();});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
init();
