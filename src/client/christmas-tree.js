'use strict';
const T=require('../shared/christmas-tree'),Art=require('./christmas-art'),Portrait=require('./christmas-portrait'),songs=T.catalog();
const $=id=>document.getElementById(id),E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='seeya-christmas-test-2026-v1';
const endpoint=require('../data/christmas-connection.json').endpoint;
const shared=endpoint&&!new URLSearchParams(location.search).has('personal')
 ?require('./christmas-service')(endpoint,songs):null;
const mineKey=KEY+'-mine-'+endpoint;
let loading=false,writing=false,loaded=false,generation=0,draft=null,opened=null,removing=null;
function myIds(){
 try{const ids=JSON.parse(localStorage.getItem(mineKey)||'[]');return new Set(Array.isArray(ids)?ids:[]);}
 catch(_){return new Set();}
}
function myEntries(){
 if(!shared)return users;
 const ids=myIds();return users.filter(e=>ids.has(e.id));
}
function markMine(id,remove){
 const ids=myIds();if(remove)ids.delete(id);else ids.add(id);
 try{localStorage.setItem(mineKey,JSON.stringify([...ids]));}catch(_){/* Search remains available. */}
}
// Keep the existing storage key and message field so earlier entries remain editable.
let users=[],selected=null,editing=null,highlight=null,storageOK=true,corrupt=false,exportUrl;
function read(){
 try{const raw=localStorage.getItem(KEY);if(!raw)return [];const value=JSON.parse(raw);if(value.version!==1||!Array.isArray(value.entries)||value.entries.some(e=>!T.validate(e,songs)||e.demo)||new Set(value.entries.map(e=>e.id)).size!==value.entries.length)throw Error('invalid');return value.entries;}
 catch(_){storageOK=false;corrupt=true;return users;}
}
if(!shared)users=read();
function persist(next){users=next;try{localStorage.setItem(KEY,JSON.stringify({version:1,entries:users}));storageOK=true;return true;}catch(_){storageOK=false;return false;}}
function visible(){return users;}
function byId(id){return users.find(e=>e.id===id);}
function say(s){$('ctStatus').textContent=s;}
function connectionStatus(){
 $('ctConnection').textContent='모든 참여자가 같은 트리를 봅니다. '+
  '등록된 가사 '+users.length.toLocaleString('ko-KR')+'소절 · 자동 갱신';
}
async function refresh(){
 if(!shared||loading||writing)return;
 const started=generation;
 loading=true;$('ctRefresh').disabled=true;
 try{
  const entries=await shared.list();
  if(started!==generation)return;
  if(!loaded||JSON.stringify(entries)!==JSON.stringify(users)){users=entries;draw();}
  loaded=true;$('ctCompose').disabled=false;connectionStatus();
 }catch(e){
  if(started===generation)$('ctConnection').textContent=e.message+(loaded?' 마지막으로 받은 내용을 표시합니다.':'');
 }finally{loading=false;$('ctRefresh').disabled=false;}
}
function sharedSetup(){
 if(!endpoint)return;
 $('ctSwitch').hidden=false;$('ctSwitch').href=shared?'?personal=1':location.pathname;
 $('ctSwitch').textContent=shared?'내 기기 트리 보기':'공동 트리 보기';
 if(!shared){
  $('ctMode').textContent='내 기기 트리';
  $('ctConnection').textContent='추가한 가사는 이 브라우저에만 저장됩니다. 다른 사람과 공유되지 않아요.';
  return;
 }
 $('ctMode').textContent='공동 트리';
 $('ctConnection').textContent='공동 트리를 불러오는 중입니다.';
 $('ctRefresh').hidden=false;$('ctRefresh').addEventListener('click',refresh);
 $('ctCompose').disabled=true;$('ctFind').hidden=false;$('ctOptional').hidden=true;
 $('ctNickname').required=true;$('ctNickname').placeholder='트리에 표시할 닉네임';
 $('ctLock').hidden=false;$('ctPassword').disabled=false;$('ctPassword').required=true;
 $('ctPrivacy').textContent='노래 제목, 가사, 작성자 이름이 공동 트리에 공개됩니다. 다른 기기에서는 전체 가사 검색으로 찾을 수 있어요.';
 refresh();
 setInterval(()=>{if(!document.hidden)refresh();},60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
}
const motionQuery=matchMedia('(prefers-reduced-motion: reduce)');
let angle=0,sceneTime=0,geometry,sceneEntries=[],hitButtons=[],lastPoints=[],paused=motionQuery.matches,dragging=false,inView=true;
let portraitImage=null,portrait=null,portraitProgress=0,portraitTarget=0,transitioning=false,portraitLoading=false,transitionStarted=0,transitionFrom=0,portraitFocus=null;
function paint(){
 lastPoints=renderScene($('ctCanvas'));
 $('ctCanvas').parentElement.classList.toggle('ct-paper-portrait',portraitProgress>.9&&!$('ctPhotoHint').checked);
 lastPoints.forEach((p,i)=>{const b=hitButtons[i];if(!b)return;b.style.left=p.x/10+'%';b.style.top=p.y/10+'%';b.style.zIndex=Math.round(p.z+400);b.style.opacity=.35+.65*p.front;});
}
function renderScene(canvas,exporting=false){
 const size=exporting&&portraitProgress===1?2000:1000;
 if(canvas.width!==size||canvas.height!==size){canvas.width=size;canvas.height=size;}
 const context=canvas.getContext('2d');context.save();context.scale(size/1000,size/1000);
 let points=[];
 if(portraitProgress<1||!portrait){points=Art.scene(canvas,sceneEntries,songs,{highlight,angle,time:sceneTime,geometry,exporting});}
 if(portraitProgress>0&&portrait){points=Portrait.render(canvas,portrait,geometry,{progress:portraitProgress,angle,photoHint:$('ctPhotoHint').checked,highlight:portraitFocus,exporting,entries:sceneEntries});}
 context.restore();return points;
}
function portraitLabels(){
 $('ctOrnaments').style.pointerEvents=transitioning?'none':'';
 $('ctTransform').disabled=transitioning||portraitLoading;
 $('ctTransform').textContent=portraitLoading?'사진 준비 중…':transitioning?(portraitTarget?'사진으로 전환 중…':'트리로 전환 중…'):portraitTarget?'트리로 보기':'사진으로 보기';
 $('ctTransform').setAttribute('aria-pressed',String(!!portraitTarget));
 $('ctPhotoOption').hidden=!portraitTarget||transitioning||!geometry.complete;
 $('ctRotationControls').hidden=!!portraitTarget||transitioning;
 $('ctSave').disabled=transitioning;
 $('ctSave').textContent=portraitTarget?'글자 사진 저장':'트리 이미지 저장';
 $('ctSceneHint').textContent=portraitTarget?'글자를 누르면 해당 소절 전체와 곡명이 열립니다.':'글자를 눌러 읽기 · 좌우로 밀어 돌리기';
 $('ctCanvas').setAttribute('aria-label',portraitTarget?'팬들의 글자가 모여 만든 씨야 세 멤버의 초상화':'한 줄 가사 글자가 입체적으로 회전하는 씨야 크리스마스 트리');
 $('ctCanvas').parentElement.classList.toggle('ct-is-portrait',!!portraitTarget);
 if(!transitioning&&!portraitLoading){
  let status='입력한 글자를 사진 모양으로 배치합니다.';
  if(portraitTarget)status=geometry.complete?'가사가 늘어나면 사진도 더 많이 채워집니다.':'트리가 완성되면 원본 사진을 겹쳐 볼 수 있어요.';
  $('ctPortraitStatus').textContent=status;
 }
}
$('ctTransform').addEventListener('click',async()=>{
 if(transitioning||portraitLoading)return;
 if(!portraitImage){
  portraitLoading=true;portraitLabels();
  try{const img=new Image();img.src='/images/christmas/seeya-christmas-original.png';await img.decode();portraitImage=img;portrait=Portrait.prepare(img,geometry);}
  catch(_){portraitLoading=false;portraitLabels();$('ctPortraitStatus').textContent='사진을 불러오지 못했어요. 다시 눌러 주세요.';return;}
  portraitLoading=false;
 }
 portraitFocus=null;portraitTarget=portraitTarget?0:1;
 if(motionQuery.matches){portraitProgress=portraitTarget;paint();}else {transitioning=true;transitionFrom=portraitProgress;transitionStarted=performance.now();}
 portraitLabels();resumeFrames();
 $('ctCanvas').scrollIntoView({behavior:motionQuery.matches?'auto':'smooth',block:'center'});
});
$('ctPhotoHint').addEventListener('change',paint);
function motionLabel(){ $('ctMotion').textContent=paused?'회전 시작':'회전 멈춤';$('ctMotion').setAttribute('aria-pressed',String(!paused));}
function draw(){
 portraitFocus=null;
 sceneEntries=visible();geometry=Art.model(sceneEntries);if(portraitImage)portrait=Portrait.prepare(portraitImage,geometry);
 $('ctPhotoHint').disabled=!geometry.complete;
 if(!geometry.complete)$('ctPhotoHint').checked=false;
 $('ctOrnaments').innerHTML=sceneEntries.map(e=>`<button type="button" data-entry="${E(e.id)}" class="ct-hit ${e.id===highlight?'ct-highlight':''}" aria-label="${E(e.nickname+'님이 추가한 가사')} · ${E(T.songFor(e,songs).title)}"><span class="ct-sr">${E(e.message)}</span></button>`).join('');
 hitButtons=Array.from($('ctOrnaments').children);paint();portraitLabels();
 $('ctCount').textContent=Art.countLabel(users.length,geometry.glyphs.length);
 $('ctMine').textContent=`내가 추가한 가사 · ${myEntries().length}`;
 if(corrupt)say('저장된 기록을 읽지 못했어요. 기존 데이터 보호를 위해 새 저장을 중단했습니다.');
}
let lastFrame=0,frameRequest=0,lastRotation=performance.now();
function advanceRotation(now){
 const elapsed=Math.max(0,now-lastRotation)/1000;
 lastRotation=now;
 if(!paused&&!dragging&&!transitioning&&!portraitTarget){
  angle=(angle+elapsed*.18)%(2*Math.PI);
  sceneTime+=elapsed;
 }
}
function animate(now){
 frameRequest=0;
 if(now-lastFrame>=40){lastFrame=now;
  advanceRotation(now);
  if(transitioning){const elapsed=Math.min(1,(now-transitionStarted)/2400);portraitProgress=transitionFrom+(portraitTarget-transitionFrom)*elapsed;paint();if(portraitProgress===portraitTarget){transitioning=false;portraitLabels();}}
  else if(!portraitTarget&&!paused&&!dragging)paint();
 }
 if(!document.hidden&&(inView||transitioning))frameRequest=requestAnimationFrame(animate);
}
function resumeFrames(){if(!document.hidden&&(inView||transitioning)&&!frameRequest){lastFrame=performance.now();frameRequest=requestAnimationFrame(animate);}}
new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;if(inView||transitioning)resumeFrames();else{cancelAnimationFrame(frameRequest);frameRequest=0;}},{rootMargin:'80px'}).observe($('ctCanvas'));
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frameRequest);frameRequest=0;}else resumeFrames();});
$('ctMotion').addEventListener('click',()=>{advanceRotation(performance.now());paused=!paused;motionLabel();});
motionQuery.addEventListener('change',e=>{advanceRotation(performance.now());paused=e.matches;if(e.matches&&transitioning){portraitProgress=portraitTarget;transitioning=false;paint();portraitLabels();}motionLabel();});
const surface=$('ctOrnaments');let pointerStart=null,moved=false,suppressClick=false;
function photoEntry(e){
 const rect=surface.getBoundingClientRect();
 return Portrait.entryAt(portrait,(e.clientX-rect.left)*1000/rect.width,(e.clientY-rect.top)*1000/rect.height);
}
function focusLyric(id){
 if(!portraitTarget||transitioning||portraitFocus===id)return;
 portraitFocus=id;paint();
}
surface.addEventListener('pointerleave',()=>focusLyric(null));
surface.addEventListener('focusin',e=>focusLyric(e.target.closest('button')?.dataset.entry||null));
surface.addEventListener('focusout',()=>focusLyric(null));
// Hold the letters still from press to release, including a slow tap on a moving lyric.
surface.addEventListener('pointerdown',e=>{
 if(e.button!==0||!e.isPrimary)return;
 suppressClick=false;
 if(portraitTarget||transitioning)return;
 pointerStart={x:e.clientX,y:e.clientY,angle,id:e.pointerId};
 moved=false;dragging=true;
 (e.target.closest('button')||surface).setPointerCapture(e.pointerId);
});
surface.addEventListener('pointermove',e=>{
 if(portraitTarget&&!transitioning&&e.pointerType==='mouse')focusLyric(photoEntry(e));
 if(pointerStart?.id!==e.pointerId)return;
 const dx=e.clientX-pointerStart.x,dy=e.clientY-pointerStart.y;
 if(!moved&&Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>8){
  pointerStart=null;dragging=false;suppressClick=true;return;
 }
 if(moved||Math.abs(dx)>7){moved=true;angle=pointerStart.angle+dx*.008;paint();}
});
function finishPointer(e){
 if(pointerStart?.id!==e.pointerId)return;
 suppressClick=moved&&e.type==='pointerup';pointerStart=null;dragging=false;
}
surface.addEventListener('pointerup',finishPointer);
surface.addEventListener('pointercancel',finishPointer);
surface.addEventListener('lostpointercapture',finishPointer);
surface.addEventListener('click',e=>{
 if(transitioning){e.stopImmediatePropagation();return;}
 if(suppressClick&&e.detail){suppressClick=false;e.preventDefault();e.stopImmediatePropagation();return;}
 if(e.target.closest('button'))return;
 if(portraitTarget){
  const id=photoEntry(e);
  if(id&&!writing)openEntry(id);
  return;
 }
 const rect=surface.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*1000,y=(e.clientY-rect.top)/rect.height*1000;
 const hit=[...(lastPoints.hits||[])].reverse().find(p=>Math.abs(p.x-x)<p.r&&Math.abs(p.y-y)<p.r);
 if(hit)openEntry(hit.id);
},true);
motionLabel();
function renderSongs(){
 const q=$('ctSearch').value.trim().toLowerCase();
 const found=q&&!selected?songs.filter(s=>(s.title+' '+s.artist).toLowerCase().includes(q)).slice(0,4):[];
 $('ctSongs').hidden=!found.length;
 $('ctSongs').innerHTML=found.map(s=>`<button type="button" data-song="${s.id}"><span>${E(s.title)}</span><small>${E(s.artist)}</small></button>`).join('');
}
function listenLink(song,label){
 return song.id?`<a href="https://www.youtube.com/watch?v=${song.id}" target="_blank" rel="noopener noreferrer">${label}</a>`:'';
}
function resetForm(){editing=null;draft=null;selected=null;$('ctForm').reset();$('ctPassword').autocomplete='new-password';$('ctMessage').setCustomValidity('');$('ctFormTitle').textContent='가사 입력';$('ctSubmit').textContent='트리에 쌓기';$('ctCancelEdit').hidden=true;$('ctError').textContent='';$('ctLength').textContent='0 / 80';renderSongs();}
function focusForm(){ $('ctComposePanel').hidden=false; $('ctComposePanel').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});$('ctFormTitle').focus({preventScroll:true});}
function dialog(title,html){$('ctDialogTitle').textContent=title;$('ctDialogBody').innerHTML=html;if(!$('ctDialog').open)$('ctDialog').showModal();}
function openEntry(id){
 const e=byId(id);if(!e){dialog('가사 보기','<p>이미 삭제되었거나 숨겨진 가사입니다.</p>');return;}
 opened=e;highlight=id;portraitFocus=null;paint();const song=T.songFor(e,songs);
 dialog('가사 보기',`<div class="ct-letter"><p class="ct-letter-message">${E(e.message)}</p><p class="ct-sign">From. ${E(e.nickname)}</p><div class="ct-letter-song"><span>노래 제목</span><strong>${E(song.title)}</strong>${song.artist?`<span>${E(song.artist)}</span>`:''}${listenLink(song,'YouTube에서 듣기')}</div></div><div class="ct-modal-actions"><button type="button" data-card="${e.id}" class="ct-primary">가사 카드 저장</button><button type="button" data-edit="${e.id}">수정하기</button><button type="button" data-remove="${e.id}">삭제하기</button></div>`);
}
function entryList(entries){
 return entries.map(e=>`<button type="button" data-entry="${e.id}"><strong>${E(e.message)}</strong><small>${E(T.songFor(e,songs).title)} · ${E(e.nickname)}</small></button>`).join('');
}
function mine(){
 const entries=myEntries();
 dialog('내가 추가한 가사',`<p class="ct-note">이 브라우저에서 추가한 가사 ${entries.length}개</p>`+
  (entries.length?`<div class="ct-entry-list">${entryList(entries)}</div>`:'<div class="ct-empty"><p>이 기기에서 추가한 가사가 없습니다.</p><button type="button" data-compose class="ct-primary">가사 입력</button></div>')+
  (shared?'<div class="ct-modal-actions"><button type="button" data-find>다른 기기에서 쓴 가사 찾기</button></div>':''));
}
function findEntries(){
 dialog('전체 가사 검색','<label for="ctQuery">작성자 이름, 노래 제목 또는 가사</label><input type="search" id="ctQuery" maxlength="80" autocomplete="off"><div class="ct-entry-list" id="ctResults"></div>');
 const search=()=>{
  const query=$('ctQuery').value.trim().toLowerCase();
  const matches=users.filter(e=>[e.nickname,e.message,T.songFor(e,songs).title].some(s=>s.toLowerCase().includes(query)));
  $('ctResults').innerHTML=entryList(matches.reverse())||'<p class="ct-note">검색 결과가 없습니다.</p>';
 };
 $('ctQuery').addEventListener('input',search);search();$('ctQuery').focus();
}
function showPlaylist(){
 const list=T.playlist(visible(),songs);
 dialog('노래 목록',`<p class="ct-note">${shared?'공동 트리에 등록된':'내가 추가한'} 가사 ${users.length}개에 담긴 곡입니다.</p><div class="ct-playlist">${list.length?list.map((s,i)=>`<article><span>${String(i+1).padStart(2,'0')}</span><div><strong>${E(s.title)}</strong><small>${s.artist?E(s.artist)+' · ':''}가사 ${s.count}개</small></div>${listenLink(s,'듣기')}</article>`).join(''):'<p>등록된 노래가 없습니다.</p>'}</div>`);
}
async function exportImage(entry){
 if(transitioning)return;
 const button=entry?null:$('ctSave');if(button)button.disabled=true;
 try{if(document.fonts?.ready)await document.fonts.ready;const canvas=document.createElement('canvas');entry?Art.messageCard(canvas,entry,T.songFor(entry,songs)):renderScene(canvas,true);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('image');if(exportUrl)URL.revokeObjectURL(exportUrl);exportUrl=URL.createObjectURL(blob);
  dialog(entry?'가사 카드 저장':portraitTarget?'글자 사진 저장':'트리 이미지 저장',`<p class="ct-note">${entry?'노래 제목과 가사를 이미지로 저장합니다.':'현재 화면의 글자를 이미지로 저장합니다.'}</p><img class="ct-export" src="${exportUrl}" alt="${entry?'씨야 크리스마스 가사 카드':portraitTarget?'글자로 만든 씨야':'씨야 크리스마스 트리'} 미리보기"><div class="ct-modal-actions"><a class="ct-primary" href="${exportUrl}" download="seeya-christmas-${entry?'message':portraitTarget?'portrait':'tree'}.png">이미지 내려받기</a><button type="button" data-close>닫기</button></div>`);
 }catch(_){say('이미지를 만들지 못했어요. 잠시 후 다시 시도해 주세요.');}finally{if(button)button.disabled=false;}
}
async function changeShared(payload,password){
 if(writing)throw Error('저장 중입니다.');
 writing=true;generation++;
 try{
  const entry=await shared.change(payload,password);
  const {id}=payload;
  if(entry){
   users=byId(id)?users.map(e=>e.id===id?entry:e):[...users,entry];
  }else users=users.filter(e=>e.id!==id);
  markMine(id,!entry);connectionStatus();
 }finally{writing=false;}
}
async function submitShared(entry,title){
 const password=$('ctPassword').value;
 if(!loaded||writing)return;
 if(!$('ctNickname').value.trim()){$('ctError').textContent='작성자 이름을 입력해 주세요.';return;}
 if(password.trim().length<6){$('ctError').textContent='비밀번호를 6자 이상 입력해 주세요.';return;}
 if(!draft)draft={id:entry.id};
 const fields={nickname:entry.nickname,message:entry.message,songTitle:title,songId:entry.songId};
 const signature=JSON.stringify(fields);
 if(draft.signature!==signature){draft.signature=signature;draft.requestId=crypto.randomUUID();}
 const payload={...fields,action:editing?'edit':'create',id:draft.id,revision:draft.revision,requestId:draft.requestId};
 $('ctError').textContent='공동 트리에 저장 중입니다…';$('ctComposePanel').inert=true;$('ctDialog').inert=true;
 try{
  await changeShared(payload,password);
  highlight=payload.id;resetForm();draw();say('공동 트리에 저장했습니다.');
  $('ctComposePanel').hidden=true;$('ctCanvas').scrollIntoView({behavior:motionQuery.matches?'auto':'smooth',block:'center'});
 }catch(err){
  $('ctError').textContent=err.message;
  if(err.code==='CONFLICT'||err.code==='MISSING')refresh();
 }finally{$('ctComposePanel').inert=false;$('ctDialog').inert=false;}
}
$('ctForm').addEventListener('submit',event=>{
 event.preventDefault();$('ctError').textContent='';
 if(writing)return;
 if(corrupt){$('ctError').textContent='기존 저장 내용을 읽지 못해 덮어쓰기를 중단했습니다.';return;}
 const fresh=shared||!storageOK?users:read();if(corrupt)return;
 const title=$('ctSearch').value.trim();
 if(!title){$('ctError').textContent='노래 제목을 입력해 주세요.';$('ctSearch').focus();return;}
 const message=$('ctMessage').value.trim().replace(/\s+/g,' '),nickname=$('ctNickname').value.trim()||'익명의 씨야 팬';
 if(!message||Array.from(message).length>80){$('ctError').textContent='가사는 1~80자로 입력해 주세요.';$('ctMessage').focus();return;}
 const old=editing&&fresh.find(e=>e.id===editing);if(editing&&!old){$('ctError').textContent='다른 창에서 삭제한 가사입니다. 수정 취소 후 다시 입력해 주세요.';return;}
 const entry={id:old?old.id:crypto.randomUUID(),...T.songFields(title,songs,selected),message,nickname,createdAt:old?old.createdAt:new Date().toISOString()};
 if(!T.validate(entry,songs)){ $('ctError').textContent='입력한 내용을 다시 확인해 주세요.';return;}
 if(shared)return submitShared(entry,title);
 const saved=persist(old?fresh.map(e=>e.id===old.id?entry:e):[...fresh,entry]);highlight=entry.id;resetForm();draw();say(saved?'가사를 저장했습니다. 새로고침 후에도 유지됩니다.':'가사를 추가했지만 저장하지 못했습니다. 새로고침하면 사라집니다.');$('ctComposePanel').hidden=true;$('ctCanvas').scrollIntoView({behavior:motionQuery.matches?'auto':'smooth',block:'center'});
});
$('ctMessage').addEventListener('input',()=>{const n=Array.from($('ctMessage').value).length;$('ctLength').textContent=`${n} / 80`;$('ctMessage').setCustomValidity(n>80?'80자 이내로 적어 주세요.':'');});
$('ctSearch').addEventListener('input',()=>{selected=null;renderSongs();});
$('ctSearch').addEventListener('keydown',event=>{
 if(event.key==='Escape')$('ctSongs').hidden=true;
});
$('ctCompose').addEventListener('click',focusForm);$('ctMine').addEventListener('click',mine);$('ctPlaylist').addEventListener('click',showPlaylist);$('ctSave').addEventListener('click',()=>exportImage());$('ctCancelEdit').addEventListener('click',resetForm);
$('ctFind').addEventListener('click',findEntries);
function askRemove(e){
 removing={action:'delete',id:e.id,revision:e.revision,requestId:crypto.randomUUID()};
 dialog('이 가사를 삭제할까요?',`<p class="ct-delete-preview">${E(e.message)}</p>
  <form id="ctRemoveForm">${shared?'<label for="ctRemovePassword">가사 비밀번호</label><input type="password" id="ctRemovePassword" required minlength="6" maxlength="64" autocomplete="current-password">':''}
  <p role="alert" id="ctRemoveError"></p><div class="ct-modal-actions"><button type="submit" class="ct-primary">가사 삭제</button><button type="button" data-entry="${e.id}">취소</button></div></form>`);
 $('ctRemoveForm').addEventListener('submit',async event=>{
  event.preventDefault();if(writing||corrupt)return;
  const form=event.currentTarget,target=removing;
  if(shared){
   form.inert=true;$('ctRemoveError').textContent='삭제 중입니다…';
   try{await changeShared(target,$('ctRemovePassword').value);}
   catch(err){
    form.inert=false;$('ctRemoveError').textContent=err.message;
    if(err.code==='CONFLICT'||err.code==='MISSING')refresh();
    return;
   }
  }else{
   const fresh=storageOK?read():users;if(corrupt)return;
   persist(fresh.filter(e=>e.id!==target.id));
  }
  if(editing===target.id)resetForm();
  $('ctDialog').close();highlight=null;draw();
  say(shared?'공동 트리에서 삭제했습니다.':storageOK?'가사를 삭제했습니다.':'저장하지 못했어요. 새로고침하면 다시 보일 수 있습니다.');
 });
}
$('christmasTree').addEventListener('click',event=>{
 const b=event.target.closest('button');if(!b)return;
 if(writing)return;
 if(b.hasAttribute('data-find'))findEntries();
 if(b.dataset.song){selected=b.dataset.song;$('ctSearch').value=songs.find(s=>s.id===selected).title;renderSongs();$('ctMessage').focus();}
 if(b.dataset.entry)openEntry(b.dataset.entry);
 if(b.hasAttribute('data-close'))$('ctDialog').close();
 if(b.hasAttribute('data-compose')){$('ctDialog').close();focusForm();}
 if(b.dataset.card)exportImage(opened);
 if(b.dataset.edit){
  const e=opened;resetForm();editing=e.id;draft={id:e.id,revision:e.revision};selected=e.songId||null;
  $('ctSearch').value=T.songFor(e,songs).title;$('ctMessage').value=e.message;$('ctNickname').value=e.nickname;
  $('ctPassword').autocomplete='current-password';$('ctLength').textContent=`${Array.from(e.message).length} / 80`;
  $('ctFormTitle').textContent='가사 수정';$('ctSubmit').textContent='수정 내용 저장';$('ctCancelEdit').hidden=false;
  $('ctDialog').close();focusForm();
 }
 if(b.dataset.remove)askRemove(opened);
});
$('ctDialog').addEventListener('click',e=>{if(!writing&&e.target===$('ctDialog'))$('ctDialog').close();});
$('ctDialog').addEventListener('cancel',e=>{if(writing)e.preventDefault();});
$('ctDialog').addEventListener('close',()=>{if($('ctRemovePassword'))$('ctRemovePassword').value='';});
window.addEventListener('storage',e=>{if(!shared&&e.key===KEY){users=read();draw();}else if(shared&&e.key===mineKey)refresh();});
const days=T.daysUntilChristmas();$('ctDays').textContent=days>0?'CHRISTMAS D−'+days:days===0?'MERRY CHRISTMAS':'OUR WINTER MEMORIES';
renderSongs();draw();sharedSetup();

$('ctComposeClose').addEventListener('click',()=>{$('ctPassword').value='';$('ctComposePanel').hidden=true;$('ctCompose').focus();});
