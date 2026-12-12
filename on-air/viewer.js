import {connectFirebase,loadEvent,watchEvent} from './firebase.js?v=b229d8b74428';
const Core=window.SeeyaOnAir,$=id=>document.getElementById(id),root=$('onAir');
let config,event,backend=null,phase='',slot='',player=null,playerReady=false,started=false,userPaused=false,playerGeneration=0;
let demo=true,broken=false,chatClosed=false,muted=false,connecting=false,connectionGeneration=0,offset=0;
let nickname='',messages=[],lastSent=0,lastText='',reportTarget=null,newUnread=false;
let eventUnsubscribe=null,fallback=[];
let uid='local-me',timer,pollTimer,disposed=false,apiPromise=null,internalUntil=0,liveNotice='';
const now=()=>Date.now()+offset;
const fmtDate=t=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',weekday:'short'}).format(t);
const fmtTime=t=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hour12:false}).format(t);
const setText=(id,v)=>{if($(id).textContent!==String(v))$(id).textContent=v;};
const say=t=>setText('oaPlayerNotice',t);
function stopPlayer(){playerGeneration++;try{player?.destroy();}catch{}player=null;playerReady=false;started=false;userPaused=false;$('oaPlayer').replaceChildren();$('oaCover').hidden=false;}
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
  say(userPaused&&!force?'일시정지 중이에요. 현재 방송 위치로 이동하면 함께 볼 수 있어요.':'공통 편성 위치에 맞춰 재생합니다. 광고·연결 상태에 따라 차이가 생길 수 있어요.');
 }catch{say('영상 제어가 연결되지 않았어요. 영상 안의 기본 버튼이나 원본 링크를 이용해 주세요.');}
}
async function start(){
 if(current().phase!=='live')return;
 if(playerReady){userPaused=false;loadSlot(true);return;}
 if(started)return;
 started=true;const generation=++playerGeneration;$('oaStart').disabled=true;say('YouTube 플레이어를 연결하고 있어요.');
 try{
  const YT=await getApi();if(generation!==playerGeneration||current().phase!=='live')return;
  const mount=document.createElement('div');$('oaPlayer').replaceChildren(mount);
  player=new YT.Player(mount,{width:'100%',height:'100%',playerVars:{playsinline:1,controls:1,rel:0,origin:location.origin},events:{
   onReady(){if(generation!==playerGeneration)return;playerReady=true;$('oaCover').hidden=true;$('oaStart').disabled=false;loadSlot(true);},
   onStateChange(e){if(generation!==playerGeneration)return;if(e.data===1){userPaused=false;say('함께 시청 중입니다. 영상 안의 버튼으로 음량과 재생을 조절할 수 있어요.');}if(e.data===2&&Date.now()>internalUntil){userPaused=true;say('일시정지 중이에요. 다른 분들의 편성 시간은 계속 흐릅니다.');}if(e.data===0)say('이 영상이 끝났어요. 공통 편성의 다음 무대 시간에 이어집니다.');},
   onAutoplayBlocked(){if(generation!==playerGeneration)return;userPaused=true;say('브라우저가 자동 재생을 멈췄어요. 영상의 재생 버튼 또는 ‘현재 방송 위치로 이동’을 눌러주세요.');},
   onError(e){if(generation!==playerGeneration)return;say('이 영상은 현재 재생할 수 없어요'+([100,101,150].includes(e.data)?' (삭제·비공개·삽입 제한 가능)':'')+'. 원본 링크를 확인해 주세요. 다음 무대는 정해진 편성 시간에 시작됩니다.');}
  }});
 }catch(e){if(generation!==playerGeneration)return;started=false;$('oaStart').disabled=false;say(e.message);}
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
function chatAvailable(){return phase==='live'&&!broken&&!chatClosed&&!muted&&(demo||!!backend?.ready);}
function updateChat(){
 const available=chatAvailable();$('oaNickname').disabled=!available;$('oaJoin').querySelector('button').disabled=!available;$('oaMessage').disabled=!available;$('oaSend').disabled=!available||now()-lastSent<5000;
 $('oaJoin').hidden=!!nickname;$('oaCompose').hidden=!nickname;
 const status=broken?'채팅 연결이 끊겼어요. 영상은 계속 볼 수 있습니다.':phase==='ended'?'방송이 종료되었습니다. 새로운 메시지는 보낼 수 없어요.':phase!=='live'?'시작 시간이 되면 채팅도 함께 열립니다.':muted?'운영자가 채팅 참여를 제한했습니다. 영상은 계속 볼 수 있어요.':chatClosed?'운영자가 채팅을 잠시 닫았어요.':!demo&&!backend?.ready?'채팅에 연결하고 있어요. 영상은 먼저 시청할 수 있습니다.':'';
 setText('oaChatStatus',status||liveNotice);setText('oaMe',nickname);
 if(demo)setText('oaPresence','미리보기');
}
function tick(){
 if(!config||disposed)return;const p=current(),changed=p.phase!==phase;
 if(changed){phase=p.phase;
  setText('oaStatus',{before:'방송 대기',live:'방송 중',ended:'방송 종료',unscheduled:'예약 없음'}[phase]);$('oaStatus').dataset.phase=phase;
  $('oaStart').hidden=phase!=='live';$('oaSync').disabled=phase!=='live';
  if(phase!=='live'){stopPlayer();closeBackend();setText('oaCoverTitle',phase==='ended'?'방송이 종료되었습니다':phase==='unscheduled'?'예정된 방송이 없습니다':'방송 시작 대기');setText('oaCoverText',phase==='ended'?'다음 방송은 예약 후에 확인할 수 있습니다.':phase==='unscheduled'?'관리자가 방송을 예약하면 시간이 표시됩니다.':'예약 시간에 방송과 채팅이 시작됩니다.');say(phase==='ended'?'단관이 종료되어 영상과 채팅 연결을 마쳤습니다.':'영상 재생은 시작 버튼을 누른 뒤 연결됩니다.');}
  else{setText('oaCoverTitle','방송 중');setText('oaCoverText','시청하기를 누르면 현재 방송 위치에서 재생됩니다.');if(!demo)openBackend();}
 }
 setText('oaDate',event?fmtDate(event.startsAt)+' · '+fmtTime(event.startsAt)+'–'+fmtTime(event.endsAt)+' (한국 시간)':'예약 시간 미정');
 setText('oaCountdown',phase==='before'?'시작까지 '+Core.clock(p.remaining):phase==='live'?'종료까지 '+Core.clock(Math.ceil((event.endsAt-now())/1000)):phase==='ended'?'예약된 방송 시간이 종료되었습니다.':'');
 const index=p.phase==='live'?p.index:0,v=config.playlist[index];
 setText('oaNowLabel',phase==='live'?'NOW PLAYING · 현재 편성':phase==='ended'?'재생 목록':'첫 번째 영상');setText('oaNowTitle',v.title);setText('oaNowMeta',[v.artist,v.program,v.channel].filter(Boolean).join(' · '));$('oaOriginal').href='https://www.youtube.com/watch?v='+v.videoId;
 setText('oaElapsed',Core.clock(p.offset||0));setText('oaDuration',Core.clock(v.duration));$('oaProgress').max=v.duration;$('oaProgress').value=p.offset||0;
 const next=p.phase==='live'?p.next:phase==='before'?0:null;
 setText('oaNext',next===null?'다음 영상 없음':config.playlist[next].title);setText('oaNextTime',next===null?'':fmtTime(p.phase==='live'?p.slotEnd:event.startsAt));
 const nextSlot=p.slotKey||phase;if(slot!==nextSlot||changed){slot=nextSlot;renderSchedule();if(phase==='live'&&started)loadSlot();}
 updateChat();
}
function renderMessages(){
 const log=$('oaMessages'),near=log.scrollHeight-log.scrollTop-log.clientHeight<65,old=log.scrollTop;log.replaceChildren();
 if(!messages.length){const p=document.createElement('p');p.className='oa-muted';p.textContent='아직 메시지가 없습니다.';log.append(p);}
 for(const m of messages.slice(-100)){
  const article=document.createElement('article');article.className='oa-message'+(m.uid===uid?' oa-mine':'');const head=document.createElement('div');head.className='oa-message-head';const name=document.createElement('b'),time=document.createElement('time');name.textContent=m.nickname;time.textContent=fmtTime(m.at);head.append(name,time);if(m.example){const ex=document.createElement('span');ex.textContent='예시';head.append(ex);}const body=document.createElement('p');body.textContent=m.text;const actions=document.createElement('div');actions.className='oa-message-actions';
  function button(label,action){const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',m.nickname+'님의 메시지 '+label);b.onclick=()=>action(m);actions.append(b);}
  if(!demo)button('신고',openReport);
  article.append(head,body,actions);log.append(article);
 }
 if(near){log.scrollTop=log.scrollHeight;newUnread=false;}else{log.scrollTop=old;newUnread=true;}$('oaNewMessages').hidden=!newUnread;

}
function openReport(m){if(!chatAvailable()){$('oaSendError').textContent='채팅이 열려 있을 때 신고할 수 있어요.';return;}reportTarget=m;setText('oaReportPreview',m.nickname+': '+m.text);$('oaReportDialog').showModal();}
function closeBackend(){connectionGeneration++;connecting=false;backend?.close();backend=null;if(!demo)setText('oaPresence','접속 집계 종료');}
async function openBackend(){
 if(demo||connecting||backend||phase!=='live'||disposed)return;
 connecting=true;const generation=++connectionGeneration;
 try{
  const connected=await connectFirebase(config,{
   messages:v=>{if(generation!==connectionGeneration)return;messages=v;renderMessages();},
   count:n=>{if(generation===connectionGeneration)setText('oaPresence',n+'명 함께 접속 중');},
   offset:v=>{if(generation===connectionGeneration){offset=v;setText('oaSyncState','서버 시각으로 편성 보정');}},
   state:s=>{if(generation!==connectionGeneration)return;broken=!s.connected;muted=s.muted;chatClosed=s.closed;uid=s.uid;renderMessages();updateChat();},
   error:()=>{if(generation!==connectionGeneration)return;broken=true;setText('oaPresence','접속 인원 확인 불가');updateChat();}
  });
  if(generation!==connectionGeneration||phase!=='live'){connected.close();return;}
  backend=connected;connecting=false;broken=false;updateChat();
 }catch{if(generation!==connectionGeneration)return;connecting=false;broken=true;setText('oaPresence','접속 인원 확인 불가');updateChat();}
}
function receiveEvent(value){
 try{const e=Core.validEvent(value);if(e&&!e.playlist&&e.playlistVersion!==config.playlistVersion)throw Error('편성표 버전을 확인해 주세요.');event=e;config.playlist=e?.playlist||fallback;liveNotice='';
 setText('oaEventTitle',e?.title&&e.title!=='다시 만난 우리의 목소리'?e.title:config.title);setText('oaDescription',e?.description??config.description);tick();renderSchedule();
 }catch(e){liveNotice='편성 정보를 적용하지 못했습니다. '+e.message;updateChat();}
}
async function refreshEvent(){
 if(demo||disposed)return;
 try{const e=await loadEvent(config);if(!disposed)receiveEvent(e);}catch{liveNotice='예약 정보를 확인하지 못했습니다. 마지막 편성을 유지합니다.';updateChat();}
}
async function init(){
 try{const response=await fetch('./config.json',{cache:'no-store'});if(!response.ok)throw Error();config=Core.validate(await response.json());}
 catch{setText('oaEventTitle','편성표를 불러오지 못했어요');say('페이지를 새로고침해 주세요.');$('oaJoin').querySelector('button').disabled=true;return;}
 demo=new URLSearchParams(location.search).get('demo')==='1'||config.mode!=='firebase';fallback=config.playlist;document.querySelector('.oa-preview').textContent=demo?'개인 미리보기':'테스트 채널';
 setText('oaEventTitle',config.title);setText('oaDescription',config.description);
 try{nickname=sessionStorage.getItem('seeya-on-air-test-nickname')||'';}catch{}$('oaNickname').value=nickname;
 messages=[];renderMessages();tick();
 if(demo){const t=Date.now();receiveEvent({title:config.title,description:'이 기기에서만 재생됩니다. 채팅은 다른 사람에게 전송되지 않습니다.',startsAt:t,endsAt:t+3*3600000,playlistVersion:config.playlistVersion});}
 else{await refreshEvent();pollTimer=setInterval(refreshEvent,60000);try{eventUnsubscribe=await watchEvent(config,{event:receiveEvent,offset:v=>{offset=v;},error:()=>{liveNotice='실시간 편성 연결이 끊겼습니다. 예약 정보를 다시 확인하고 있습니다.';updateChat();}});}catch{liveNotice='실시간 편성 연결을 확인해 주세요.';updateChat();}}
 timer=setInterval(tick,1000);tick();
}
$('oaStart').onclick=start;$('oaSync').onclick=()=>{userPaused=false;start();};
$('oaJoin').onsubmit=e=>{e.preventDefault();if(!chatAvailable())return;const n=$('oaNickname').value.trim();const error=Core.messageError(n,'확인');if(error){setText('oaSendError',error);return;}nickname=n;try{sessionStorage.setItem('seeya-on-air-test-nickname',nickname);}catch{}setText('oaSendError','');updateChat();$('oaMessage').focus();};
$('oaRename').onclick=()=>{nickname='';try{sessionStorage.removeItem('seeya-on-air-test-nickname');}catch{}updateChat();$('oaNickname').focus();};
$('oaMessage').oninput=()=>setText('oaChars',Array.from($('oaMessage').value).length+' / 200');
$('oaMessage').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('oaCompose').requestSubmit();}};
$('oaCompose').onsubmit=async e=>{
 e.preventDefault();if(!chatAvailable())return;const text=$('oaMessage').value.trim();let error=Core.messageError(nickname,text);
 if(now()-lastSent<5000)error='잠시만요. 메시지는 5초 간격으로 보낼 수 있어요.';if(text===lastText&&now()-lastSent<30000)error='같은 메시지는 잠시 뒤에 보내주세요.';
 if(error){setText('oaSendError',error);return;}
 $('oaSend').disabled=true;const prior=lastSent;lastSent=now();
 try{if(demo){messages.push({id:crypto.randomUUID(),uid,nickname,text,at:Date.now()});messages=messages.slice(-100);renderMessages();}else await backend.send(nickname,text);lastText=text;if($('oaMessage').value.trim()===text)$('oaMessage').value='';setText('oaChars',Array.from($('oaMessage').value).length+' / 200');setText('oaSendError','');}
 catch{lastSent=prior;setText('oaSendError','전송하지 못했어요. 연결·전송 간격·채팅 종료 여부를 확인해 주세요. 입력한 내용은 남겨두었습니다.');}updateChat();
};
$('oaNewMessages').onclick=()=>{$('oaMessages').scrollTop=$('oaMessages').scrollHeight;$('oaNewMessages').hidden=true;newUnread=false;};
$('oaReportCancel').onclick=()=>$('oaReportDialog').close();
$('oaReportForm').onsubmit=async e=>{e.preventDefault();if(!reportTarget||!chatAvailable())return;try{if(demo){setText('oaSendError','개인 미리보기에서는 신고가 전송되지 않습니다.');}else await backend.report(reportTarget.id,$('oaReason').value);setText('oaSendError',demo?'미리보기에서는 신고가 전송되지 않습니다.':'신고가 접수되었습니다.');}catch{setText('oaSendError','이미 신고했거나 신고를 전송하지 못했어요.');}$('oaReportDialog').close();};
document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();if(phase==='live'&&started&&!userPaused)loadSlot();if(!demo){refreshEvent();if(!backend)openBackend();}}});
window.addEventListener('online',()=>{if(!demo){refreshEvent();if(phase==='live'&&!backend)openBackend();}});
window.addEventListener('pagehide',()=>{disposed=true;clearInterval(timer);clearInterval(pollTimer);closeBackend();eventUnsubscribe?.();stopPlayer();});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
init();
