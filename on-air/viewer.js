import {loadEvent,watchEvent,connectChat} from './socket.js?v=a003c6efe525';
import {phase,delay,remaining,opens,nicknameError,errors,week} from './state.js?v=da4e56b8d012';

const core=window.SeeyaOnAir,$=id=>document.getElementById(id),root=$('air'),sheet=$('airSheet');
const text=(id,s)=>{if($(id)&&$(id).textContent!==s)$(id).textContent=s;};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={muted:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',share:'M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2',back:'M15 5l-7 7 7 7',people:'M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M16 3a4 4 0 0 1 0 8m2 4q4 1 4 6',send:'M21 3 3 10l8 3 3 8 7-18Zm-10 10L21 3',calendar:'M3 5h18v16H3zM7 3v5m10-5v5M3 11h18',bell:'M6 10a6 6 0 0 1 12 0q0 5 3 7H3q3-2 3-7m4 10q2 2 4 0M12 2v2',check:'M4 12l5 5L20 6',close:'M5 5l14 14M19 5 5 19',external:'M14 3h7v7m0-7L11 13m-2-8H4v15h15v-5',full:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',pin:'M9 3h12v12l-4-2-4 4-6-6 4-4zM10 14l-7 7',list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11'};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
const btn=(action,label,cl='',attrs='')=>`<button type="button" data-do="${action}" class="${cl}" ${attrs}>${label}</button>`;
const fmt=(t,opt)=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',...opt}).format(t);
const day=(t,weekday=false)=>fmt(t,{month:'long',day:'numeric',...(weekday?{weekday:'long'}:{})});
const time=t=>fmt(t,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const endTime=e=>(day(e.startsAt)===day(e.endsAt)?'':'다음 날 ')+time(e.endsAt);
const duration=n=>[n>=3600?Math.floor(n/3600)+'시간':'',n>=60?Math.floor(n%3600/60)+'분':'',n%60+'초'].filter(Boolean).join(' ');
const track=(name,data={})=>window.gtag?.('event','onair_'+name,data);
function stored(k,v,session=false){
 try{const s=session?sessionStorage:localStorage;if(v!==undefined)s.setItem(k,v);return s.getItem(k)||'';}catch{return '';}
}
const nickKey='seeya-on-air-name',enteredKey='seeya-air-enter';
let nick=stored(nickKey)||stored('seeya-on-air-test-nickname',undefined,true);
if(nicknameError(nick))nick='';
let config,event,last,state,offset=0,view='',watching=false,silent=false;
let videos={records:{},chants:[]},timer,poll,fetching=false,serial=0;
const now=()=>Date.now()+offset;
const updateOffset=ms=>{offset=ms;};
const list=e=>e?.playlist?.length?e.playlist:config.playlist;
const position=()=>core.position(event,list(event),now());
const json=async path=>{const r=await fetch(path,{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error();return r.json();};
function apply(e){
 serial++;
 event=core.playableEvent(core.validEvent(e),config.playlist);
 tick();
}
async function refresh(){
 if(fetching)return;
 fetching=true;
 const id=serial;
 try{
  config??=core.validate(await json('./config.json'));
  const e=await loadEvent(config,ms=>{if(id===serial)updateOffset(ms);},v=>{if(id===serial)last=v;});
  if(id===serial)apply(e);
 }catch{
  if(!watching){clearTimeout(timer);document.querySelectorAll('.air-dot').forEach(el=>el.hidden=true);view='';root.innerHTML=heading()+`<div class="box soft" role="status">단관 정보를 불러오지 못했어요${btn('retry','다시 시도')}</div>`;}
 }finally{fetching=false;queuePoll();}
}
function queuePoll(){
 clearTimeout(poll);
 if(!connected&&!document.hidden)poll=setTimeout(refresh,60000);
}
function tick(){
 clearTimeout(timer);
 state=phase(event,now());
 document.querySelectorAll('.air-dot').forEach(el=>el.hidden=!['open','live'].includes(state));
 if(watching){
  if(state==='ended'){
   if(!ending){
    discardNext();stopVideo();sheet.close();closeChat();
    $('message').disabled=true;$('sendButton').disabled=true;
    $('message').closest('.compose').hidden=true;
    text('connection','채팅이 종료됐어요.');$('airToast').hidden=false;
    ending=setTimeout(()=>{leave();refresh();},3000);
   }
   return;
  }
  if(!core.inWindow(event,now())||event.startsAt!==enteredStart){leave();return;}
  updateWatch();
 }else{
  const key=JSON.stringify([state,state==='live'?position().index:null,event,last,core.inWindow(event,now()),!!last&&now()<last.endsAt+week]);
  if(key!==view){
   view=key;
   if(sheet.open&&!core.inWindow(event,now()))sheet.close();
   renderLobby();
  }
  text('airTimer',state==='live'?'방송 중':event?remaining(event.startsAt-now())+' 남았어요':'');
 }
 const wait=delay(event,now());
 const slotLeft=!watching&&state==='live'?position().slotEnd-now():Infinity;
 timer=setTimeout(tick,watching?Math.min(1000,wait):Math.min(wait,slotLeft));
}
const heading=(extra='')=>`<header class="air-head"><div><p class="kicker">WATCH TOGETHER</p><h1>SEEYA <span>ON AIR</span></h1>${extra||state==='live'?'':'<p>정해진 시간에 같은 영상을 함께 보며 이야기해요.</p>'}</div>${extra}</header>`;
const share=()=>btn('share',icon('share')+'링크 공유');
function reminder(){
 return btn('alert',icon('bell')+(state==='scheduled'?'시작하면 알림 받기':'단관 알림 받기'),'primary','id="alertToggle" disabled');
}
function nextCard(){
 if(!event||['ended','none'].includes(state))return `<section class="box soft"><p class="kicker">NEXT ON AIR</p><h2>다음 단관을 준비 중이에요</h2><p>일정이 정해지면 여기에서 확인할 수 있어요.</p>${reminder()}</section>`;
 if(state==='live'){
  const v=list(event)[position().index];
  return `<section class="box soft"><div class="row"><span class="badge">ON AIR</span>${time(event.startsAt)} – ${endTime(event)}</div>
   <h2>${esc(v?.title)}</h2><p>${esc(program(v))}</p>${btn('enter','입장하기','primary')}${share()}</section>`;
 }
 const ready=state!=='scheduled';
 return `<section class="box soft next"><div><p class="kicker">NEXT ON AIR</p><h2>${day(event.startsAt,true)}</h2>
 <p class="times"><b>${time(event.startsAt)}</b> – ${endTime(event)}</p>
 <div class="row"><span class="tag" id="airTimer" role="timer"></span>${state==='live'?'':ready?'지금 입장할 수 있어요':time(opens(event))+'부터 입장해서 채팅할 수 있어요'}</div></div>
 <div>${ready?btn('enter','입장하기','primary'):reminder()}
 <div class="actions">${btn('calendar',icon('calendar')+'캘린더에 추가','','disabled')}${share()}</div></div></section>`;
}
function nicknameForm(entry=false,inSheet=false){
 const help=inSheet?'sheetHelp':'nickHelp';
 return `<form id="${inSheet?'sheetName':'airName'}"><div class="actions"><input aria-label="닉네임" name="nickname" placeholder="닉네임 1~12자" autocomplete="nickname" value="${esc(nick)}" aria-describedby="${help}"><button class="primary">${entry?'입장하기':'저장'}</button></div>
 <p id="${help}" role="status"></p>
 <details><summary>다른 기기에서 쓰던 닉네임 불러오기</summary>
 <p>닉네임만 옮겨요. 다른 기기에서 이 메뉴를 열어 닉네임 코드를 복사해 주세요.</p>
 ${nick?btn('copyName','내 닉네임 코드 복사'):''}
 <div class="actions"><input name="code" aria-label="닉네임 코드" placeholder="닉네임 코드">${btn('import','불러오기')}</div></details>
 ${entry?btn('silent','채팅 없이 보기','wide'):''}</form>`;
}
function program(v={}){
 if(v.mega)return '개인 영상';
 const date=videos.records[v.videoId]?.[1]?.replaceAll('-','.');
 return [v.program,date&&!v.program?.includes(date)?date:''].filter(Boolean).join(' · ');
}
function playlist(e,title='오늘의 편성',index=-1){
 const rows=list(e),past=title==='함께 본 영상';
 return `<section class="box lineup"><div class="row"><h2>${title}</h2>${past?'':`<span>${rows.length}편 · ${duration(rows.reduce((s,v)=>s+v.duration,0))} · ${index>=0?endTime(e)+'까지':'끝날 때까지'} 반복해요</span>`}</div><ol>${rows.map((v,i)=>{
  if(!past)return `<li ${index===i?'aria-current="true"':''}><div><span><strong>${esc(v.title)}</strong></span><time>${core.clock(v.duration)}</time></div></li>`;
  const id=videos.records[v.videoId]?.[0];
  return `<li><${id?'a href="/archive/record/'+encodeURIComponent(id)+'/"':'div'}><b>${String(i+1).padStart(2,'0')}</b><span><strong>${esc(v.title)}</strong><small>${esc(program(v)||v.channel)}</small></span><time>${core.clock(v.duration)}</time>${id?'<span class="record">기록 보기</span>':''}</${id?'a':'div'}></li>`;
 }).join('')}</ol></section>`;
}
const guide=`<details class="box guide"><summary>단관 이용 안내</summary><p>최근 채팅 100개를 보여줘요. 3초마다 한 번, 같은 내용은 30초 뒤에 보낼 수 있어요. 메시지를 누르면 신고할 수 있어요.</p>
 <p>개인 영상은 기기에서 직접 준비하므로 시작까지 시간이 걸릴 수 있어요. YouTube 광고와 연결 상태에 따라 재생 위치가 달라질 수 있어요. 재생을 다시 시작하면 현재 방송 위치로 돌아와요. 방송 중에도 편성이 바뀔 수 있어요.</p>
 <p>닉네임, 채팅, 신고 내용과 브라우저 식별값은 방송이 끝나고 최대 7일 동안 보관해요.</p></details>`;
function renderLobby(){
 const ready=['scheduled','open','live'].includes(state);
 const past=state==='ended'?event:last;
 const showLast=past&&now()>=past.endsAt&&now()<past.endsAt+week&&state!=='live'&&state!=='open';
 const keep=$('airName'),focused=keep?.contains(document.activeElement)?document.activeElement:null;
 root.innerHTML=heading()+`<div class="lobby">${showLast?endedCard(past)+playlist(past,'함께 본 영상'):''}${nextCard()}
 <p id="airFeedback" role="status"></p>
 ${ready?`<section class="box"><h2>미리 닉네임 정하기</h2>${nicknameForm()}</section>${playlist(event)}${guide}`:''}</div>`;
 if(keep&&$('airName')){$('airName').replaceWith(keep);focused?.focus({preventScroll:true});}
 if(showLast)loadPeak(past);
 if(['open','live'].includes(state)&&!list(event)[position().index??0]?.mega)prepareVideo();
}
let restore;
function modal(title,html){
 restore=document.activeElement;
 sheet.innerHTML=`<div class="row"><h2 id="airSheetTitle">${title}</h2>${btn('dismiss',icon('close'),'plain','aria-label="닫기"')}</div>`+html;
 sheet.showModal();
}
sheet.addEventListener('close',()=>{
 if(sheet.open)return;
 sheet.replaceChildren();
 if(restore?.isConnected)restore.focus({preventScroll:true});
});
const nameCode=()=> 'SA-'+btoa(encodeURIComponent(nick));
async function copy(value){
 try{await navigator.clipboard.writeText(value);return true;}catch{prompt('복사해 주세요.',value);return false;}
}
async function shareRoom(){
 const url='https://seeya-fanpage.com/on-air/?utm_source=fan_share&utm_medium=onair';
 if(navigator.share)try{await navigator.share({title:'SEEYA ON AIR',url});track('share',{state,method:'share'});return;}catch(e){if(e.name==='AbortError')return;}
 if(await copy(url)){track('share',{state,method:'copy'});feedback('단관 링크를 복사했어요.');}
}

const brand=`SEEYA <span>ON AIR</span>`;
const count=()=>`<span class="audience">${icon('people')}<span data-count>–</span></span>`;
function watchBar(){
 return `<header class="watchbar">${btn('exit',icon('back'),'plain','aria-label="ON AIR 나가기"')}<div><b>${brand}</b><span class="badge" data-live></span></div><div>${count()}${btn('share',icon('share'),'plain','aria-label="함께 볼 사람 부르기"')}</div></header>`;
}
function playerPanel(){
 return `<div class="stage" id="stage"><div id="player"></div><div id="megaStatus" role="status" hidden></div><div id="waiting"></div>
 ${btn('play','재생하기','','id="resume" hidden')}${btn('sound',icon('muted')+'<span>소리 켜기</span>','','id="sound" title="소리 켜기" aria-label="소리 켜기" hidden')}
 <div id="videoFail" hidden><p id="videoReason" role="status"></p><div id="videoActions" hidden>
 ${btn('retryVideo','다시 재생')}<a id="videoExternal" target="_blank" rel="noopener">YouTube에서 열기 ${icon('external')}</a></div></div></div>
 <section class="now box" id="playing"><div class="row"><div class="track"><p class="kicker" id="counter"><span>NOW PLAYING · </span><span id="playIndex"></span></p>
 <h2><span id="song"></span><small id="program"></small></h2></div>${btn('list',icon('list')+'편성표','mobile','aria-label="편성표"')}${desktopControls()}</div>
 <div class="progress"><span id="elapsed"></span><progress aria-label="방송 진행" id="progress"></progress><span id="length"></span></div>
 <div class="drift" role="status" id="drift" hidden><span></span>${btn('sync','맞추기','plain')}</div>
 <div class="row following"><span id="upNext"></span><a id="chant" hidden href="/music/fanchant/">이 곡 응원법 보기</a></div></section>`;
}
let player,slot,ready=false,starting,checks,frame=0;
let pendingVideo,admitted=false;
const captionsKey='seeya-air-captions-v1';
let captionsOn=stored(captionsKey)==='on';
function captionButton(status){
 const b=$('captions');
 if(!b)return;
 // Keep the unmute prompt clear of the subtitle area.
 const sound=$('sound'),bar=captionsOn&&!status;
 if(bar&&sound.parentNode!==b.parentNode)b.before(sound);
 if(!bar&&sound.parentNode!==$('stage'))$('stage').append(sound);
 b.hidden=false;b.disabled=!!status;
 b.setAttribute('aria-pressed',String(!status&&captionsOn));
 b.title=status||('유튜브 자막 '+(captionsOn?'끄기':'켜기'));
 text('captions',status||(captionsOn?'자막 켬':'자막 끔'));
}
// YouTube can keep the last track language after the track has been cleared.
// Reapply the local preference on each video, never infer visibility from that language.
function applyCaptions(target,s,manual=false){
 if(!currentSession(s)||s.failed||target!==player||!ready)return;
 try{
  if(!target.getOption||!target.setOption){captionButton('자막 미지원');return;}
  const tracks=target.getOption('captions','tracklist');
  if(!Array.isArray(tracks)||!tracks.length){
   if(!s.captionTimer&&!s.captionChecked){
    s.captionTimer=setTimeout(()=>{
     s.captionTimer=null;s.captionChecked=true;applyCaptions(target,s);
    },3000);
   }
   if(s.captionChecked)captionButton(Array.isArray(tracks)?'자막 없음':'자막 미지원');
   return;
  }
  clearTimeout(s.captionTimer);s.captionTimer=null;
  const preferred=tracks.find(t=>t.languageCode==='ko')||tracks.find(t=>t.is_default)||tracks[0];
  const signature=[s.id,captionsOn,preferred.vss_id||preferred.languageCode].join('/');
  if(!manual&&s.captionApplied===signature)return;
  s.captionApplied=signature;
  target.setOption('captions','track',captionsOn?preferred:{});
  captionButton();
 }catch{captionButton('자막 미지원');}
}
function toggleCaptions(){
 if(!ready||player?.mega||!currentSession()||session.failed)return;
 captionsOn=!captionsOn;
 stored(captionsKey,captionsOn?'on':'off');
 applyCaptions(player,session,true);
}
const volumeKey='seeya-air-volume-v1';
let level=80,muted=true;
try{
 const pref=JSON.parse(stored(volumeKey));
 if(pref&&Number.isInteger(pref.level)&&pref.level>0&&pref.level<=100&&typeof pref.muted==='boolean'){
  level=pref.level;muted=pref.muted;
 }
}catch{}
function applyVolume(target){
 if(muted)target.mute?.();
 target.setVolume?.(level);
 if(!muted)target.unMute?.();
}
function chooseVolume(n){
 if(n>0)level=n;
 muted=n===0;
 stored(volumeKey,JSON.stringify({level,muted}));
 if(ready)applyVolume(player);
 else if(player?.mega&&$('player')){$('player').volume=level/100;$('player').muted=muted;}
 $('volume').value=muted?0:level;
 $('sound').hidden=!ready||!muted;
}
const megaModule=()=>import('./mega-player.js?v=3f8c2089dc01');
function discardNext(){
 pendingVideo?.ctl.abort();
 pendingVideo=null;
}
function prepareNext(p,rows){
 const item=rows[p.next],at=p.slotEnd;
 if(!item||p.next==null||at-now()>24500||at<=now()){discardNext();return;}
 if(!item.mega){discardNext();if(player?.mega)prepareVideo();return;}
 const key=item.id+':'+at;
 if(pendingVideo?.key===key)return;
 discardNext();
 if(!connected||!chat?.ready)return;
 const ctl=new AbortController();
 const result=Promise.all([megaModule(),chat.prepare(item.id,at)])
  .then(([mod,{link}])=>mod.prepareMega(link,ctl.signal))
  .catch(()=>{ctl.abort();return null;});
 pendingVideo={key,ctl,result};
}
// Count automatic retries per scheduled slot. Only a new slot or a manual retry resets the budget.
const retryDelays=[1000,2500,5000];
const youtubeErrors={
 2:'영상 주소나 설정을 확인해 주세요.',
 5:'브라우저에서 영상을 재생할 수 없어요.',
 100:'삭제되었거나 비공개인 영상이에요.',
 101:'이 영상은 YouTube에서만 볼 수 있어요.',
 150:'이 영상은 YouTube에서만 볼 수 있어요.',
 153:'YouTube에서 재생 요청의 출처를 확인하지 못했어요.',
 api:'YouTube 연결에 실패했어요.',
 timeout:'영상이 제때 시작되지 않았어요.',
 buffer:'영상 불러오기가 지연되고 있어요.'
};
let apiScript,session;
function prepareVideo(){
 if(apiScript||window.YT?.Player)return;
 const script=apiScript=document.createElement('script');
 script.src='https://www.youtube.com/iframe_api';
 window.onYouTubeIframeAPIReady=()=>{
  if(window.YT?.Player&&currentSession()&&!player&&!session.failed)mountPlayer();
 };
 script.onerror=()=>{
  if(script!==apiScript)return;
  script.remove();apiScript=null;
  if(!player)failVideo('api');
 };
 document.head.append(script);
}
function currentSession(s=session){
 return !!s&&session===s&&watching&&admitted&&state==='live'&&s.key===position().slotKey;
}
function stopVideo(){
 clearTimeout(session?.captionTimer);if($('captions'))$('captions').hidden=true;
 if($('sound')&&$('sound').parentNode!==$('stage'))$('stage').append($('sound'));
 frame++;clearTimeout(starting);clearInterval(checks);clearTimeout(session?.retry);
 session=null;slot=null;ready=false;
 const old=player;player=null;
 old?.destroy?.();
 if($('stage')&&!$('player')){
  const mount=document.createElement('div');mount.id='player';$('stage').prepend(mount);
 }
 if($('megaStatus'))$('megaStatus').hidden=true;
 if($('videoFail'))$('videoFail').hidden=$('resume').hidden=$('sound').hidden=true;
}
function failVideo(code){
 const s=session;
 if(!currentSession(s)||s.failed)return;
 s.failed=true;clearTimeout(s.captionTimer);$('captions').hidden=true;
 clearTimeout(starting);
 if(!window.YT?.Player){apiScript?.remove();apiScript=null;}
 const reason=(youtubeErrors[code]||'영상을 재생하지 못했어요.')+(Number.isInteger(code)?' (오류 '+code+')':'');
 const retry=s.attempt<retryDelays.length&&![2,100,101,150,153].includes(code);
 console.warn('[ON AIR] YouTube',s.id,code,'attempt',s.attempt);
 $('drift').hidden=$('resume').hidden=$('sound').hidden=true;
 $('videoFail').hidden=false;
 $('videoActions').hidden=retry;
 text('videoReason',retry?'다시 연결하고 있어요. ('+(s.attempt+1)+'/'+retryDelays.length+')':reason);
 if(retry)s.retry=setTimeout(()=>{
  if(!currentSession(s)||!s.failed)return;
  s.retry=null;
  if(document.hidden)s.pending=true;
  else startVideo(s.attempt+1);
 },retryDelays[s.attempt]);
}
function watchStart(reason='timeout'){
 const s=session;
 clearTimeout(starting);
 starting=setTimeout(()=>{
  if(!currentSession(s)||s.failed||document.hidden)return;
  if(ready&&player.getPlayerState()===1)return;
  failVideo(!player?'api':reason);
 },12000);
}
function startVideo(attempt=0,reuse=false){
 const p=position(),v=list(event)[p.index];
 if(!watching||!admitted||p.phase!=='live'||!v||v.mega)return;
 if(!reuse)stopVideo();
 else{clearTimeout(starting);clearTimeout(session?.retry);}
 slot=p.slotKey;
 clearTimeout(session?.captionTimer);
 session={key:slot,id:v.videoId,attempt,sync:true};
 captionButton('자막 확인 중');
 $('drift').hidden=$('resume').hidden=$('sound').hidden=$('videoFail').hidden=true;
 text('resume','재생하기');
 watchStart();
 if(reuse){
  applyVolume(player);
  player.loadVideoById({videoId:v.videoId,startSeconds:p.offset});
 }else if(window.YT?.Player)mountPlayer();
 else prepareVideo();
}
function mountPlayer(){
 const p=position(),gen=++frame;
 const valid=()=>gen===frame&&currentSession();
 try{
  player=new YT.Player('player',{width:'100%',height:'100%',videoId:session.id,
   playerVars:{...(captionsOn?{cc_load_policy:1,cc_lang_pref:'ko'}:{}),controls:0,playsinline:1,disablekb:1,autoplay:0,rel:0,origin:location.origin,start:Math.floor(p.offset)},
   events:{
    onReady:({target})=>{
     if(!valid()||session.failed)return;
     ready=true;applyVolume(target);target.playVideo();
    },
    onApiChange:({target})=>{if(valid())applyCaptions(target,session);},
    onAutoplayBlocked:({target})=>{
     if(!valid()||session.failed)return;
     if(!target.isMuted()&&!session.forcedMute){
      session.forcedMute=true;target.mute();target.playVideo();
     }else{
      clearTimeout(starting);session.blocked=true;
      $('sound').hidden=true;$('resume').hidden=false;
     }
    },
    onStateChange:({data,target})=>{
     if(!valid())return;
     if(data===1){
      clearTimeout(starting);clearTimeout(session.retry);
      session.failed=session.pending=session.blocked=false;
      $('resume').hidden=$('videoFail').hidden=true;
      if(!session.forcedMute)applyVolume(target);
      session.forcedMute=false;soundState();compare();
      if(!session.captionsStarted){
       session.captionsStarted=true;
       applyCaptions(target,session,true);
      }
     }else if(!session.failed&&!session.blocked){
      if(data===2){clearTimeout(starting);$('sound').hidden=true;$('resume').hidden=false;}
      if(data===3)watchStart('buffer');
      if(data===-1||data===5)watchStart();
     }
    },
    onError:({data})=>{if(valid())failVideo(data);}
   }});
  checks=setInterval(compare,2000);
 }catch{failVideo('api');}
}
function resumeVideo(){
 if(!currentSession())return;
 if(session.failed){
  if(session.pending)startVideo(session.attempt+1);
  return;
 }
 session.sync=true;
 if(!ready){
  watchStart();
  if(!player&&window.YT?.Player)mountPlayer();
  return;
 }
 const status=player.getPlayerState();
 if(status===1){compare();return;}
 if(status===0){
  if(position().slotEnd-now()>=3000)startVideo(session.attempt);
  return;}
 session.blocked=false;
 $('resume').hidden=true;
 watchStart();
 player.playVideo();
}
function compare(){
 if(!ready||!currentSession()||session.failed||player.getPlayerState()!==1)return;
 const p=position(),v=list(event)[p.index];
 // Avoid seeking through an ad or a player transition.
 if(!v||player.getVideoData?.().video_id!==v.videoId||!player.getDuration()||Math.abs(player.getDuration()-v.duration)>3)return;
 const delta=player.getCurrentTime()-p.offset,d=Math.abs(delta);
 if(session.sync){
  session.sync=false;
  if(d>2){player.seekTo(p.offset,true);$('drift').hidden=true;return;}
 }
 if(d<=2)$('drift').hidden=true;
 if(d>=5||!$('drift').hidden){
  $('drift').hidden=false;
  $('drift').querySelector('span').textContent=`방송보다 ${Math.round(d)}초 ${delta<0?'늦어요':'빨라요'}`;
 }
}
let displayKey;
async function startMega(item,p){
 const prepared=pendingVideo?.key===p.slotKey?pendingVideo:null;
 if(prepared)pendingVideo=null;
 stopVideo();
 const current=frame;
 slot=p.slotKey;
 const video=document.createElement('video');
 video.id='player';video.playsInline=true;video.muted=muted;video.volume=level/100;
 video.setAttribute('aria-label',item.title);
 $('player').replaceWith(video);
 const valid=()=>current===frame&&watching&&state==='live'&&position().slotKey===p.slotKey;
 const status=msg=>{if(valid()){text('megaStatus',msg);$('megaStatus').hidden=!msg;}};
 const failed=msg=>{if(!valid())return;ready=false;$('sound').hidden=true;status(msg);$('resume').hidden=false;text('resume','다시 시도');};
 const stub={mega:true,isMuted:()=>video.muted,getVolume:()=>video.volume*100,destroy:()=>{prepared?.ctl.abort();video.remove();}};
 player=stub;
 status('개인 영상을 준비하고 있어요.');
 try{
  const mod=await megaModule();
  if(!valid())return;
  const engine=mod.openMega({
   item,video,worker:config.worker,start:event.startsAt,prepared,
   clock:()=>valid()?position().offset:null,status,failed,
   playing(){if(!valid())return;ready=true;status('');$('resume').hidden=true;soundState();},
   blocked(){if(!valid())return;ready=true;status('');$('sound').hidden=true;$('resume').hidden=false;}
  });
  player={...engine,destroy(){engine.destroy();video.remove();}};
 }catch{prepared?.ctl.abort();failed('영상 처리 도구를 불러오지 못했어요.');}
}
function soundState(){
 if(!ready)return;
 const silentNow=muted||player.isMuted();
 $('sound').hidden=!silentNow;
 $('volume').value=silentNow?0:level;
}

function updateWatch(){
 if(!admitted){
  $('playing').hidden=true;$('waiting').hidden=false;text('waiting','단관에 연결하고 있어요.');return;
 }
 const p=position(),live=p.phase==='live',rows=list(event);
 document.querySelectorAll('[data-live]').forEach(b=>b.textContent=live?(b.closest('.watchbar')?'LIVE':'ON AIR'):state==='open'?'곧 시작':'종료');
 text('windowTime',time(event.startsAt)+' – '+endTime(event));
 $('waiting').hidden=live;$('playing').hidden=!live;
 if(!live)text('waiting',state==='open'?time(event.startsAt)+'에 시작해요 · '+remaining(event.startsAt-now())+' 남았어요':'오늘 단관이 끝났어요');
 const key=JSON.stringify([event.revision,p.slotKey,rows.length]);
 if(key!==displayKey){
  displayKey=key;
  $('watchList').innerHTML=playlist(event,'오늘의 편성',live?p.index:-1);
  if(sheet.open&&$('sheetList'))$('sheetList').innerHTML=$('watchList').innerHTML;
  if(live){
   const v=rows[p.index];
   text('playIndex',`${p.index+1} / ${rows.length}`);text('song',v.title);
   if(v.mega&&slot===p.slotKey)$('player')?.setAttribute('aria-label',v.title);
   text('program',[program(v),v.mega?'':v.channel].filter(Boolean).join(' · '));
   $('chant').hidden=!videos.chants.includes(v.title);
   $('youtube').hidden=!!v.mega;
   if(!v.mega)$('youtube').href=$('videoExternal').href='https://www.youtube.com/watch?v='+v.videoId;
   if(slot!==p.slotKey){
    $('drift').hidden=$('resume').hidden=$('videoFail').hidden=$('sound').hidden=true;
    text('resume','재생하기');
    if(v.mega)startMega(v,p);
    else startVideo(0,ready&&!player?.mega&&!session?.failed);
   }
   $('progress').max=v.duration;text('length',core.clock(v.duration));
  }
 }
 if(!live){discardNext();return;}
 prepareNext(p,rows);
 $('progress').value=p.offset;text('elapsed',core.clock(p.offset));
 text('upNext',p.next===null?'마지막 영상이에요':`다음 「${rows[p.next].title}」 · ${duration(Math.ceil((p.slotEnd-now())/1000))} 뒤`);
}
function chatPanel(){
 return `<section class="chat" aria-label="실시간 채팅"><header class="row"><h2>실시간 채팅</h2>${count()}</header>
 ${btn('notice',icon('pin')+'<span></span>','','id="oaNotice" hidden aria-expanded="false"')}
 <p id="connection" role="status"></p><div class="scroll"><div id="log" role="log" aria-live="off" tabindex="0" aria-label="채팅 목록"></div>
 <div class="unread" aria-live="polite">${btn('unread','','','id="unread" hidden')}</div></div>
 <div class="compose"><p id="sendError" role="status"></p>
 ${btn('nick','','primary','id="join"')}
 <div id="participating" hidden><p><strong id="me"></strong>으로 참여 중 · ${btn('nick','닉네임 바꾸기','plain')}</p>
 <form id="send">${btn('nick','','','id="chip" aria-label="닉네임 바꾸기"')}
 <input id="message" placeholder="메시지를 입력해 주세요" aria-label="메시지" autocomplete="off" enterkeyhint="send">
 <small id="left"></small><button class="primary" id="sendButton" aria-label="보내기">${icon('send')}</button></form></div></div></section>`;
}
let chat,disconnect,connected=false,locked=false,full=false,uid,messages=[],unread=0,sending=false,cool=0,sent=0;
let errorTimer,coolTimer,ending,enteredStart;
const bottom=()=>{const l=$('log');return l.scrollHeight-l.clientHeight-l.scrollTop<=80;};
function latest(){
 $('log').scrollTop=$('log').scrollHeight;unread=0;$('unread').hidden=true;
}
function showMessages(rows){
 const l=$('log'),follow=bottom(),old=new Set(messages.map(m=>m.id));
 const added=rows.filter(m=>!old.has(m.id));
 messages=rows;
 const ids=new Set(rows.map(m=>m.id));
 for(const el of [...l.children])if(!ids.has(el.dataset.id))el.remove();
 for(const m of added){
  const mine=m.uid===uid,node=document.createElement(mine?'div':'button');
  node.dataset.id=m.id;node.className='msg'+(mine?' mine':'');
  if(!mine){node.dataset.do='report';node.title='메시지 신고';}
  const admin=m.admin===true&&m.uid==='admin';
  if(admin)node.classList.add('admin');
  node.innerHTML=`${admin?'<span class="admin-badge">관리자</span> ':''}<b dir="auto">${esc(m.nickname)}${mine?' · 나':''}</b> <span dir="auto">${esc(m.text)}</span>`;l.append(node);
 }
 if(follow)latest();
 else if(added.length){unread+=added.length;text('unread','새 메시지 '+unread+'개');$('unread').hidden=false;}
}
function feedback(msg){
 const id=watching?'sendError':'airFeedback';text(id,msg);
 clearTimeout(errorTimer);errorTimer=setTimeout(()=>text(id,''),4000);
}
function buttons(){
 if(!watching)return;
 const sec=Math.max(0,Math.ceil((cool-Date.now())/1000)),b=$('sendButton');
 b.disabled=!!sec||sending||joining||silent||!connected||locked;
 if(sec)text('sendButton',String(sec));else if(!b.querySelector('svg'))b.innerHTML=icon('send');
 clearTimeout(coolTimer);if(sec)coolTimer=setTimeout(buttons,Math.max(20,cool-Date.now()-(sec-1)*1000));
}
function controls(){
 if(!watching)return;
 $('participating').hidden=silent;$('join').hidden=!silent;
 text('join',nick?'채팅 참여하기':'닉네임 정하고 참여하기');
 text('chip',nick);text('me',nick);
 text('connection',full?errors.full:!connected?'다시 연결하는 중이에요':locked?errors.closed:'');
 buttons();
}
let joining=false;
function acceptedName(name){
 nick=name;stored(nickKey,name);
 silent=false;stored(enteredKey,JSON.stringify([enteredStart,false]),true);controls();
}
function nameConflict(msg){
 silent=true;controls();
 if(!sheet.open)modal('닉네임 정하기',nicknameForm(false,true));
 if($('sheetHelp')){
  text('sheetHelp',msg);$('sheetName').elements.nickname.select();
 }else feedback(msg);
}
async function join(candidate=nick,form=null){
 if(joining||(!form&&silent))return;
 if(!connected||locked){
  if(form)text('sheetHelp',locked?errors.closed:'연결 후 다시 시도해 주세요.');
  return;
 }
 const current=chat;
 joining=true;buttons();
 try{
  const assigned=await current.join(candidate,!!form);
  if(current!==chat||!assigned)return;
  acceptedName(assigned);
  if(form?.isConnected)sheet.close();
 }catch(e){
  if(current!==chat||!connected)return;
  const msg=e.feedback||errors[e.code]||'닉네임을 확인해 주세요.';
  if(form?.isConnected){text('sheetHelp',msg);form.elements.nickname.select();}
  else if(!form)nameConflict(msg);
 }finally{if(current===chat){joining=false;buttons();}}
}
function admit(){
 if(!admitted&&watching){admitted=true;displayKey=undefined;tick();}
}
function connect(){
 disconnect=watchEvent(config,{offset:updateOffset,event:apply,error(){},ejected(banned){
  leave();
  modal(banned?'입장이 차단됐어요':'단관에서 퇴장했어요',banned?
   '<p>관리자가 입장 차단을 해제하면 이 브라우저에서 다시 입장할 수 있어요.</p>':
   '<p>관리자가 퇴장 처리했어요. 다시 보려면 입장하기를 눌러 주세요.</p>');
 },unavailable(p){
  if(Number.isFinite(p.now))updateOffset(p.now-Date.now());
  full=p.type==='full';controls();apply(p.event);if(full)admit();queuePoll();
 }});
 chat=connectChat(config,{start:enteredStart,interval(){},active:()=>watching,
  state(s){
   const was=connected&&!locked;
   connected=s.connected;locked=s.closed||s.muted;uid=s.uid;
   admit();controls();queuePoll();if(!was)join();
  },renamed:name=>{if(!silent)acceptedName(name);},messages:showMessages,count(n){document.querySelectorAll('[data-count]').forEach(el=>el.textContent=n);},
  error(){connected=false;admit();controls();queuePoll();}
 });
}
async function send(){
 if(silent||joining||sending||!watching||!core.inWindow(event,now()))return;
 const input=$('message'),value=input.value.trim(),session=chat;
 if(!value)return;
 if(cool>Date.now())return feedback(errors.rate_limited);
 if(!connected||locked)return feedback(errors.closed);
 if([...value].length>200)return feedback(errors.invalid);
 sending=true;cool=Date.now()+3000;buttons();
 try{
  await session.send(nick,value);sent++;
  if(session!==chat)return;
  if(input.value.trim()===value){input.value='';text('left','');}
 }catch(e){
  if(session!==chat)return;
  cool=e.retryAfter?Date.now()+e.retryAfter*1000:0;
  if(e.code==='nickname_taken')nameConflict(e.feedback);
  else feedback(errors[e.code]||'전송하지 못했어요. 다시 시도해 주세요.');
 }finally{if(session===chat){sending=false;buttons();}}
}
function flushChat(){if(sent){track('chat_send',{count:sent});sent=0;}}
setInterval(flushChat,60000);
function viewport(){
 const v=window.visualViewport;
 if(!watching||!v)return;
 root.classList.toggle('short-view',v.height<560);root.style.setProperty('--view',v.height+'px');root.style.setProperty('--top',v.offsetTop+'px');
}
window.visualViewport?.addEventListener('resize',viewport);
window.visualViewport?.addEventListener('scroll',viewport);
function enter(noChat=false){
 if(!core.inWindow(event,now())){sheet.close();return refresh();}
 if(!noChat&&!nick){modal('닉네임 정하기',nicknameForm(true,true));return;}
 sheet.close();watching=true;admitted=false;silent=noChat;enteredStart=event.startsAt;
 stored(enteredKey,JSON.stringify([enteredStart,silent]),true);
 document.body.classList.add('air-watching');
 root.innerHTML=watchBar()+desktopHeading()+`<div class="watch-grid"><div class="screen">${playerPanel()}</div>${chatPanel()}<div id="watchList"></div></div><div id="airToast" role="status" hidden>오늘 단관이 끝났어요</div>`;
 $('log').onscroll=()=>{if(bottom()&&unread){unread=0;$('unread').hidden=true;}};
 $('message').oninput=e=>{
  const chars=[...e.target.value];if(chars.length>200){e.target.value=chars.slice(0,200).join('');feedback(errors.invalid);}
  text('left',chars.length>170?String(Math.max(0,200-chars.length)):'');
 };
 $('message').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();send();}};
 viewport();scrollTo(0,0);controls();tick();connect();track('enter',{withChat:!silent});
}
function closeChat(){
 clearTimeout(coolTimer);connected=false;joining=false;
 chat?.close();disconnect?.();chat=disconnect=null;
}
function leave(){
 setTheater(false);
 clearTimeout(ending);ending=null;discardNext();stopVideo();sheet.close();watching=false;admitted=false;
 closeChat();
 view='';displayKey=undefined;messages=[];unread=cool=0;connected=locked=full=sending=false;
 document.body.classList.remove('air-watching');tick();queuePoll();
}

function desktopHeading(){
 return heading(`<div class="row status"><span class="badge" data-live></span><span><b data-count>–</b>명 함께 보는 중</span><span id="windowTime"></span>${btn('share',icon('share')+'함께 볼 사람 부르기')}</div>`);
}
// Keep both the YouTube iframe and the live log mounted across layout changes.
let wide=false,previousScroll=0;
function setTheater(next){
 if(!watching||next===wide)return;
 const log=$('log'),atEnd=bottom(),top=log.getBoundingClientRect().top;
 const anchor=!atEnd&&[...log.children].find(row=>row.getBoundingClientRect().bottom>top);
 const before=anchor&&anchor.getBoundingClientRect().top-top;
 if(next)previousScroll=scrollY;
 wide=next;
 document.documentElement.classList.toggle('air-wide',wide);
 const expand=$('expand');
 expand.setAttribute('aria-pressed',String(wide));
 expand.querySelector('span').textContent=wide?'작게 보기':'크게 보기';
 viewport();
 if(!wide)window.scrollTo({top:previousScroll,behavior:'instant'});
 if(atEnd)latest();
 else if(anchor)log.scrollTop+=anchor.getBoundingClientRect().top-log.getBoundingClientRect().top-before;
 expand.focus({preventScroll:true});
}
document.addEventListener('keydown',e=>{
 if(wide&&e.key==='Escape'&&!sheet.open&&!e.isComposing&&!e.defaultPrevented){
  e.preventDefault();setTheater(false);
 }
});
function desktopControls(){
 return `<div class="tools"><input id="volume" type="range" min="0" max="100" value="${muted?0:level}" aria-label="내 음량" title="내 음량">${btn('captions','자막','','id="captions" aria-label="유튜브 자막" aria-pressed="false" hidden disabled')}${btn('full',icon('full')+'<span>크게 보기</span>','','id="expand" aria-pressed="false"')}<a target="_blank" rel="noopener" id="youtube">YouTube에서 열기 ${icon('external')}</a></div>`;
}
function endedCard(e){
 const date=day(e.startsAt);
 return `<section class="box ended"><div class="row"><span class="tag">끝난 단관</span>${date} · ${time(e.startsAt)} – ${endTime(e)}</div>
 <h2>${day(now())===date?'오늘':date} 단관이 끝났어요</h2>
 <p>함께해 주셔서 고마워요.<span id="peak"></span></p><p>채팅 기록은 7일 뒤 지워져요.</p>
</section>`;
}
async function loadPeak(e){
 const key='air-peak-'+e.startsAt;
 try{
  let value=JSON.parse(stored(key,undefined,true)||'null');
  if(!value||value.until<now()){
   const r=await json(config.worker+'/summary?start='+e.startsAt);
   value={peak:r.peak,until:now()+600000};stored(key,JSON.stringify(value),true);
  }
  if(value.peak>0&&[last,event].some(x=>x?.startsAt===e.startsAt))text('peak',` 최대 ${Number(value.peak)}명이 함께 봤어요.`);
 }catch{/* Earlier Workers may not serve summaries yet. */}
}
function entry(){
 if(stored(enteredKey,undefined,true)===JSON.stringify([event?.startsAt,true]))enter(true);
 else enter();
}
document.addEventListener('input',e=>{
 if(e.target.id==='volume')chooseVolume(Number(e.target.value));
 if(e.target.name==='nickname')text(sheet.open?'sheetHelp':'nickHelp',nicknameError(e.target.value));
});
document.addEventListener('submit',e=>{
 if(e.target.id==='send'){e.preventDefault();send();return;}
 if(!['airName','sheetName'].includes(e.target.id))return;
 e.preventDefault();
 const input=e.target.elements.nickname,err=nicknameError(input.value);
 if(err){text(sheet.open?'sheetHelp':'nickHelp',err);input.focus();return;}
 const candidate=input.value.trim().normalize('NFC');
 if(watching){join(candidate,e.target);return;}
 nick=candidate;stored(nickKey,nick);
 if(!sheet.open){renderLobby();$('airName').elements.nickname.value=nick;text(sheet.open?'sheetHelp':'nickHelp','닉네임을 저장했어요.');return;}
 sheet.close();enter();
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-do]');if(!b||(!root.contains(b)&&!sheet.contains(b)))return;
 switch(b.dataset.do){
  case 'retry':view='';root.innerHTML='<div class="sa-skeleton air-loading"></div>';refresh();break;
  case 'share':shareRoom();break;
  case 'enter':entry();break;
  case 'silent':enter(true);break;
  case 'nick':modal('닉네임 정하기',nicknameForm(false,true));break;
  case 'dismiss':sheet.close();break;
  case 'copyName':if(await copy(nameCode()))text(sheet.open?'sheetHelp':'nickHelp','닉네임 코드를 복사했어요.');break;
  case 'import':{
   const f=b.form.elements;
   try{
    const code=f.code.value.trim();
    if(!code.startsWith('SA-')||code.length>256)throw Error();
    const name=decodeURIComponent(atob(code.slice(3)));
    if(nicknameError(name))throw Error();
    f.nickname.value=name;text(sheet.open?'sheetHelp':'nickHelp','닉네임을 불러왔어요.');f.nickname.focus();
   }catch{text(sheet.open?'sheetHelp':'nickHelp','닉네임 코드를 확인해 주세요.');}
   break;
  }
  case 'exit':
   if(document.referrer&&new URL(document.referrer).origin===location.origin&&history.length>1)history.back();else location.replace('/');
   break;
  case 'notice':b.setAttribute('aria-expanded',String(b.getAttribute('aria-expanded')!=='true'));break;
  case 'list':modal('오늘의 편성','<div id="sheetList">'+$('watchList').innerHTML+'</div>');break;
  case 'unread':latest();break;
  case 'report':{
   const item=messages.find(m=>m.id===b.dataset.id);
   if(item)modal('메시지 신고',`<p>${esc(item.nickname)} · ${esc(item.text)}</p><div class="actions">${Object.entries({spam:'도배',abuse:'욕설',privacy:'개인정보',other:'기타'}).map(([reason,title])=>btn('reason',title,'',`data-reason="${reason}" data-id="${esc(item.id)}"`)).join('')}</div>`);
   break;
  }
  case 'reason':sheet.close();try{await chat.report(b.dataset.id,b.dataset.reason);feedback('신고를 접수했어요.');}catch{feedback(errors.report);}break;
  case 'captions':toggleCaptions();break;
  case 'sound':if(ready)chooseVolume(level);break;
  case 'retryVideo':if(currentSession()&&session.failed)startVideo();break;
  case 'play':if(player?.mega){$('resume').hidden=true;text('resume','재생하기');const p=position();if(p.phase==='live'&&list(event)[p.index].mega)startMega(list(event)[p.index],p);}else resumeVideo();break;
  case 'sync':if(ready){player.seekTo(position().offset,true);player.playVideo();track('sync');}break;
  case 'full':setTheater(!wide);break;
 }
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)return;
 const previous=session;
 tick();
 if(previous&&previous===session)resumeVideo();
 if(!connected)refresh();
});
addEventListener('pagehide',()=>{flushChat();if(watching)leave();});
addEventListener('pageshow',e=>{if(e.persisted)refresh();});
json('./videos.json?v=fb9fa766ed15').then(v=>{videos=v;view='';displayKey=undefined;if(config&&state)tick();}).catch(()=>{});
refresh();
