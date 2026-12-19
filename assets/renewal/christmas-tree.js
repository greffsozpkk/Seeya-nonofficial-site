(function(){'use strict';const modules={"src/client/christmas-tree.js":function(module,exports,__require){
'use strict';
const T=__require("src/shared/christmas-tree.js"),Art=__require("src/client/christmas-art.js"),Portrait=__require("src/client/christmas-portrait.js"),songs=T.catalog();
const $=id=>document.getElementById(id),E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='seeya-christmas-test-2026-v1';
const endpoint=__require("src/data/christmas-connection.json").endpoint;
const shared=endpoint&&!new URLSearchParams(location.search).has('personal')
 ?__require("src/client/christmas-service.js")(endpoint,songs):null;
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

},
"src/shared/christmas-tree.js":function(module,exports,__require){
'use strict';
const COLORS={'rose':'#ef9bb3','gold':'#edcf84','ice':'#b4dce7','lilac':'#c4b2ec','white':'#fff2d6','red':'#d96c77'};
const SHAPES={ball:'공',star:'별',heart:'하트',bell:'종',snow:'눈꽃'};
const TREE_GOAL=450;
function catalog(){
 const group=__require("src/data/worldcup-songs.json").candidates;
 const solo=__require("src/data/worldcup-solo-songs.json").candidates;
 const seen=new Set(),ids=new Set();
 return [...group.map(v=>({...v,artist:'씨야'})),...solo].flatMap(v=>{
  const title=v.songRef||v.title||v.videoTitle,artist=v.artist||'씨야',id=v.youtubeId;
  const key=artist+'|'+title;
  if(!title||!/^[-\w]{11}$/.test(id)||seen.has(key)||ids.has(id))return [];
  seen.add(key);ids.add(id);return [{id,title,artist}];
 });
}
function songFields(input,songs,selectedId){
 const title=input.trim();
 const matches=songs.filter(s=>s.title===title);
 const match=matches.find(s=>s.id===selectedId)||(matches.length===1?matches[0]:null);
 return match?{songId:match.id}:{songTitle:title};
}
function songFor(entry,songs){
 if(entry.songId!==undefined)return songs.find(s=>s.id===entry.songId);
 if(typeof entry.songTitle==='string'&&entry.songTitle.trim()&&entry.songTitle.length<=80){
  return {title:entry.songTitle.trim(),artist:''};
 }
}
function validate(entry,songs){
 return !!entry&&typeof entry.id==='string'&&/^[\w-]{1,60}$/.test(entry.id)&&
 typeof entry.message==='string'&&entry.message.trim().length>0&&Array.from(entry.message).length<=80&&
 typeof entry.nickname==='string'&&entry.nickname.length<=20&&
 (entry.color===undefined||Object.hasOwn(COLORS,entry.color))&&(entry.shape===undefined||Object.hasOwn(SHAPES,entry.shape))&&
 !!songFor(entry,songs)&&Number.isFinite(Date.parse(entry.createdAt));
}
function playlist(entries,songs){
 const map=new Map();
 for(const e of entries){
  const song=songFor(e,songs);if(!song)continue;
  const key=song.id||'title:'+song.title.normalize().toLowerCase().replace(/\s+/g,' ');
  const prior=map.get(key)||{...song,count:0};prior.count++;map.set(key,prior);
 }
 return [...map.values()].sort((a,b)=>b.count-a.count||a.title.localeCompare(b.title,'ko'));
}
function daysUntilChristmas(now=new Date()){
 const kst=new Date(now.getTime()+9*3600000),year=kst.getUTCFullYear();
 return Math.ceil((Date.UTC(year,11,25)-Date.UTC(year,kst.getUTCMonth(),kst.getUTCDate()))/86400000);
}
module.exports={COLORS,SHAPES,TREE_GOAL,catalog,songFields,songFor,validate,playlist,daysUntilChristmas};

},
"src/data/worldcup-songs.json":function(module,exports,__require){
module.exports={"version":"songs-20261021-v2","checkedAt":"2026-10-21","rounds":[32,64],"scopeNote":"씨야 앨범 수록곡과 OST·협업곡을 포함합니다. 멤버의 별도 솔로 발매곡·반주곡·중복 수록곡은 제외합니다.","candidates":[{"id":"track-001","songRef":"여인의 향기","youtubeId":"YKW0KSHTF1k","videoTitle":"여인의 향기","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_lyJ-tB1LJGJfsBVbV0lzZFaPM7AlEbBKk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:48"},{"id":"track-002","songRef":"구두","youtubeId":"yu2GPWuI4oI","videoTitle":"구두","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_lyJ-tB1LJGJfsBVbV0lzZFaPM7AlEbBKk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:11"},{"id":"track-003","songRef":"사랑하기 때문에 (feat. SG 워너비)","youtubeId":"Qq5vnQOAo70","videoTitle":"사랑하기때문에","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_lyJ-tB1LJGJfsBVbV0lzZFaPM7AlEbBKk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:56"},{"id":"track-004","songRef":"접시꽃","youtubeId":"3AokMjrjDD4","videoTitle":"접시꽃","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_lyJ-tB1LJGJfsBVbV0lzZFaPM7AlEbBKk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:52"},{"id":"track-005","songRef":"Promise U","youtubeId":"xWVlz_ThGTk","videoTitle":"Promise U","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_lyJ-tB1LJGJfsBVbV0lzZFaPM7AlEbBKk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:42"},{"id":"track-006","songRef":"처음부터 또다시","youtubeId":"sgpSPvBDUlI","videoTitle":"처음부터 또다시","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_lyJ-tB1LJGJfsBVbV0lzZFaPM7AlEbBKk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:25"},{"id":"track-007","songRef":"유죄","youtubeId":"Sv123H1lVI0","videoTitle":"유죄","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_lyJ-tB1LJGJfsBVbV0lzZFaPM7AlEbBKk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:06"},{"id":"track-008","songRef":"이별해보기","youtubeId":"2923ZP17xVA","videoTitle":"이별해보기","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_lyJ-tB1LJGJfsBVbV0lzZFaPM7AlEbBKk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:59"},{"id":"track-009","songRef":"Tearsandfears","youtubeId":"gCc_mJwuZTs","videoTitle":"TearsandFears","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_lyJ-tB1LJGJfsBVbV0lzZFaPM7AlEbBKk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:29"},{"id":"track-010","songRef":"사랑했다면","youtubeId":"6JQ1KkBQZDw","videoTitle":"사랑했다면","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_lyJ-tB1LJGJfsBVbV0lzZFaPM7AlEbBKk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:26"},{"id":"track-011","songRef":"그냥","youtubeId":"bA8F0v603OM","videoTitle":"그냥","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_lyJ-tB1LJGJfsBVbV0lzZFaPM7AlEbBKk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:25"},{"id":"track-012","songRef":"내 잘못입니다","youtubeId":"DQ_9e-iKRtA","videoTitle":"내 잘못입니다","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_lyJ-tB1LJGJfsBVbV0lzZFaPM7AlEbBKk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:13"},{"id":"track-013","songRef":"사랑의 인사","youtubeId":"wRdNZKsh_a0","videoTitle":"사랑의 인사","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_mt80dMhgflNhbmoK-sEZpvpfKodHY4UME","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:36"},{"id":"track-014","songRef":"결혼할까요","youtubeId":"0ROaJ2Rp9UU","videoTitle":"결혼할까요","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_mt80dMhgflNhbmoK-sEZpvpfKodHY4UME","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:14"},{"id":"track-015","songRef":"너는 내 남자","youtubeId":"A9RgzfE7_os","videoTitle":"너는 내 남자","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_mt80dMhgflNhbmoK-sEZpvpfKodHY4UME","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:31"},{"id":"track-016","songRef":"Dirty Dancing","youtubeId":"Swo_UcXurL8","videoTitle":"Dirty Dancing","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_mt80dMhgflNhbmoK-sEZpvpfKodHY4UME","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:59"},{"id":"track-017","songRef":"어떻게 널 잊겠니","youtubeId":"RShXr9We_DA","videoTitle":"어떻게 널 잊겠니","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_mt80dMhgflNhbmoK-sEZpvpfKodHY4UME","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:16"},{"id":"track-018","songRef":"사랑아","youtubeId":"iIgUm9J3csg","videoTitle":"사랑아","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_mt80dMhgflNhbmoK-sEZpvpfKodHY4UME","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:22"},{"id":"track-019","songRef":"그 사람이 나를 사랑해요","youtubeId":"-cdNcji7uow","videoTitle":"그 사람이 나를 사랑해요","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_mt80dMhgflNhbmoK-sEZpvpfKodHY4UME","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:18"},{"id":"track-020","songRef":"Summer Dream","youtubeId":"qJQQQi5Tdx8","videoTitle":"Summer Dream","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_mt80dMhgflNhbmoK-sEZpvpfKodHY4UME","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:16"},{"id":"track-021","songRef":"사랑이 간다","youtubeId":"alI0-z40e1U","videoTitle":"사랑이 간다","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_mt80dMhgflNhbmoK-sEZpvpfKodHY4UME","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"2:52"},{"id":"track-022","songRef":"감동을 주세요","youtubeId":"jnRBe9IktFs","videoTitle":"감동을 주세요","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_mt80dMhgflNhbmoK-sEZpvpfKodHY4UME","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:07"},{"id":"track-023","songRef":"얼음인형","youtubeId":"k9nKPduDfUg","videoTitle":"얼음인형","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_mt80dMhgflNhbmoK-sEZpvpfKodHY4UME","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:38"},{"id":"track-024","songRef":"순애보","youtubeId":"zK-pL3A1MeM","videoTitle":"순애보","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_mt80dMhgflNhbmoK-sEZpvpfKodHY4UME","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:56"},{"id":"track-025","songRef":"남","youtubeId":"IwU9XiTITMs","videoTitle":"남","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_mt80dMhgflNhbmoK-sEZpvpfKodHY4UME","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:58"},{"id":"track-026","songRef":"슬픈 발걸음","youtubeId":"cFEE7KZZUy0","videoTitle":"슬픈 발걸음 (구두 II)","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_n6gM5PVWMiUtpfUfUiTCYq3IisHGZikrA","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:30"},{"id":"track-027","songRef":"그래도 좋아","youtubeId":"Wu2mflg_tyk","videoTitle":"그래도 좋아","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_n6gM5PVWMiUtpfUfUiTCYq3IisHGZikrA","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:28"},{"id":"track-028","songRef":"Classic","youtubeId":"cav_38-1kBU","videoTitle":"Classic","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_n6gM5PVWMiUtpfUfUiTCYq3IisHGZikrA","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:21"},{"id":"track-029","songRef":"연가","youtubeId":"tDFsPmjW3uc","videoTitle":"연가","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_n6gM5PVWMiUtpfUfUiTCYq3IisHGZikrA","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:51"},{"id":"track-030","songRef":"미워요","youtubeId":"N4z5AUvKkaw","videoTitle":"미워요","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_n6gM5PVWMiUtpfUfUiTCYq3IisHGZikrA","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:19"},{"id":"track-031","songRef":"요즘 나는","youtubeId":"_l_DW2CkTz8","videoTitle":"씨야 (SeeYa) - 요즘 나는 (I Lately)","channel":"씨야 [Seeya]","channelUrl":"https://www.youtube.com/@seeyafantr","checkedAt":"2026-10-21"},{"id":"track-032","songRef":"깊은 밤을 날아서","youtubeId":"Sn7YYiXgQ6Y","videoTitle":"깊은 밤을 날아서","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_n6gM5PVWMiUtpfUfUiTCYq3IisHGZikrA","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"2:02"},{"id":"track-033","songRef":"처음 그 자리에","youtubeId":"OXB3-lYDQic","videoTitle":"처음 그 자리에","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_n6gM5PVWMiUtpfUfUiTCYq3IisHGZikrA","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:47"},{"id":"track-034","songRef":"미친 사랑의 노래","youtubeId":"tnjV-wOYok8","videoTitle":"미친 사랑의 노래","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_n6gM5PVWMiUtpfUfUiTCYq3IisHGZikrA","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:00"},{"id":"track-035","songRef":"The Day","youtubeId":"3aGZFjkZZsY","videoTitle":"The Day","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_n6gM5PVWMiUtpfUfUiTCYq3IisHGZikrA","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:00"},{"id":"track-036","songRef":"정","youtubeId":"p8vMZP9T1t4","videoTitle":"정","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_n6gM5PVWMiUtpfUfUiTCYq3IisHGZikrA","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:50"},{"id":"track-037","songRef":"가니 (feat. SG워너비 - 김용준, 황정음, Mario)","youtubeId":"4aQEJqWtSzs","videoTitle":"가니 (Feat. SG워너비 김용준, 황정음, Mario)","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_l5jBVGbk_7ivpN_n_kPLlkRK1Gj-qryVk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:22"},{"id":"track-038","songRef":"Hot Girl","youtubeId":"VYvKqDIxERQ","videoTitle":"Hot girl","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_l5jBVGbk_7ivpN_n_kPLlkRK1Gj-qryVk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:16"},{"id":"track-039","songRef":"Turn It Up","youtubeId":"3MlJembFD7s","videoTitle":"Turn it up","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_l5jBVGbk_7ivpN_n_kPLlkRK1Gj-qryVk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:43"},{"id":"track-040","songRef":"집으로 돌아오는 길 (feat. SG워너비 - 김진호)","youtubeId":"d25C3kMqdps","videoTitle":"집으로 돌아오는길 (Feat. SG워너비 김진호)","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_l5jBVGbk_7ivpN_n_kPLlkRK1Gj-qryVk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:34"},{"id":"track-041","songRef":"내가 울더라도","youtubeId":"6EWtPi95ytY","videoTitle":"내가 울더라도","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_l5jBVGbk_7ivpN_n_kPLlkRK1Gj-qryVk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:21"},{"id":"track-042","songRef":"덩그러니","youtubeId":"87lN0cAX-FY","videoTitle":"덩그러니","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_l5jBVGbk_7ivpN_n_kPLlkRK1Gj-qryVk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:34"},{"id":"track-043","songRef":"사모곡","youtubeId":"MzfMWx7hTuE","videoTitle":"사모곡","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_l5jBVGbk_7ivpN_n_kPLlkRK1Gj-qryVk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:34"},{"id":"track-044","songRef":"I Wish","youtubeId":"0d6qNoyLVII","videoTitle":"I wish","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_l5jBVGbk_7ivpN_n_kPLlkRK1Gj-qryVk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:55"},{"id":"track-045","songRef":"남자는 그래요","youtubeId":"6kOSSc2Sk4s","videoTitle":"남자는 그래요","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_l5jBVGbk_7ivpN_n_kPLlkRK1Gj-qryVk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:30"},{"id":"track-046","songRef":"그 사람 (구두 Ⅲ)","youtubeId":"GM8MyJ7ejJ4","videoTitle":"그 사람 (구두 Ⅲ)","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_l5jBVGbk_7ivpN_n_kPLlkRK1Gj-qryVk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:32"},{"id":"track-047","songRef":"솜사탕","youtubeId":"haW2RdDxZJM","videoTitle":"솜사탕","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_l5jBVGbk_7ivpN_n_kPLlkRK1Gj-qryVk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:11"},{"id":"track-048","songRef":"나 없이도","youtubeId":"1zsvEKsRU3s","videoTitle":"나 없이도","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_l5jBVGbk_7ivpN_n_kPLlkRK1Gj-qryVk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:42"},{"id":"track-049","songRef":"Loving You","youtubeId":"O80eQwDaEuI","videoTitle":"Loving you","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_l5jBVGbk_7ivpN_n_kPLlkRK1Gj-qryVk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:28"},{"id":"track-050","songRef":"그 놈 목소리","youtubeId":"678GDIWAgPg","videoTitle":"그 놈 목소리","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_lz273nVKz_ydnmOkl1HCZ4BuG-S0A7w88","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:05"},{"id":"track-051","songRef":"앗차!","youtubeId":"TTEB9BXpMuk","videoTitle":"앗차!","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_nbDqa39mA0KSGBWvWlAH8bwjYk8KaRODk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"2:56"},{"id":"track-052","songRef":"눈물의 여왕","youtubeId":"QiSUtXJY_ws","videoTitle":"눈물의 여왕","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_nbDqa39mA0KSGBWvWlAH8bwjYk8KaRODk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:23"},{"id":"track-053","songRef":"바람핀다 믿었니","youtubeId":"kfgEH8WBpsc","videoTitle":"바람핀다 믿었니","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_nbDqa39mA0KSGBWvWlAH8bwjYk8KaRODk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:14"},{"id":"track-054","songRef":"T-Gana (티가나)","youtubeId":"FyN34Vw1SAw","videoTitle":"T-Gana","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_nbDqa39mA0KSGBWvWlAH8bwjYk8KaRODk","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:25"},{"id":"track-055","songRef":"내겐 너무 멋진 그대","youtubeId":"kkjuZvmpLFo","videoTitle":"내겐 너무 멋진 그대","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_lz273nVKz_ydnmOkl1HCZ4BuG-S0A7w88","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:50"},{"id":"track-056","songRef":"The Last","youtubeId":"wGRlWbfddJk","videoTitle":"The last","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_lz273nVKz_ydnmOkl1HCZ4BuG-S0A7w88","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:24"},{"id":"track-057","songRef":"Stay","youtubeId":"I1zhkwIuZ0A","videoTitle":"씨야 SEEYA - Stay Official MV (SEEYA Ver.)","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_ndKr22WA9B67agh0uk9hMQPLg3jjy0J7U","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:23"},{"id":"track-058","songRef":"계절은 돌고 돌아","youtubeId":"Uq9Tw4NERmQ","videoTitle":"Returning to You","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_ndKr22WA9B67agh0uk9hMQPLg3jjy0J7U","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:38"},{"id":"track-059","songRef":"봄처럼 그댄","youtubeId":"JeNLPdkh6FM","videoTitle":"씨야 SEEYA - 봄처럼 그댄 Official MV","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_ndKr22WA9B67agh0uk9hMQPLg3jjy0J7U","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:28"},{"id":"track-060","songRef":"I Believe","youtubeId":"_CGekO1IRGc","videoTitle":"씨야 SEEYA - I Believe Official MV","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_ndKr22WA9B67agh0uk9hMQPLg3jjy0J7U","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:21"},{"id":"track-061","songRef":"그럼에도, 우린","youtubeId":"dmsw-tEenZ0","videoTitle":"씨야 SEEYA - 그럼에도 우린 Official MV","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_mgw4Q-pPJTVHXVL2inWmZ0MEYkXVBdGvI","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:43"},{"id":"track-062","songRef":"안돼요","youtubeId":"aECHa9GVJok","videoTitle":"Please Don't","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_ndKr22WA9B67agh0uk9hMQPLg3jjy0J7U","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:02"},{"id":"track-063","songRef":"잔향","youtubeId":"nFo1grp3Bjw","videoTitle":"Traces of You","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_ndKr22WA9B67agh0uk9hMQPLg3jjy0J7U","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:56"},{"id":"track-064","songRef":"끝내 꺾이지 않는 것","youtubeId":"iOQddZHdcLQ","videoTitle":"The Unbroken","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_ndKr22WA9B67agh0uk9hMQPLg3jjy0J7U","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:44"},{"id":"track-065","songRef":"우리 Live Ver.","youtubeId":"OfaMxNJlD_I","videoTitle":"씨야 SEEYA - 우리 Live Ver. Official MV","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_ndKr22WA9B67agh0uk9hMQPLg3jjy0J7U","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"4:39"},{"id":"track-066","songRef":"바보","youtubeId":"ANUSI5FfWFM","videoTitle":"[MV] 씨야 _ 바보","channel":"1theK (원더케이)","channelUrl":"https://www.youtube.com/@1theK","checkedAt":"2026-10-21","alternateAudio":{"youtubeId":"uSSAV-0-Ng4","channel":"Release - Topic","channelUrl":"https://www.youtube.com/channel/UCN2w4EFC4qHwJyNHWFWa5gA","provider":"Kakao Entertainment","checkedAt":"2026-10-21"}},{"id":"track-068","songRef":"여성시대","youtubeId":"JQ-5-HjuSv0","videoTitle":"여성시대","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_lAAT0FjvekLhm7SzKi39dYBynR9mriOxQ","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:33"},{"id":"track-070","songRef":"원더우먼","youtubeId":"HuTfUAuwkdU","videoTitle":"원더우먼","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_lZqAxU4u8LRYXViPITKxL-HHSzmDoG_74","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:38"},{"id":"track-071","songRef":"가슴이 뭉클","youtubeId":"mhmDf1o1hw0","videoTitle":"Personal Taste (Original Television Soundtrack) Pt. 2 - My heart is touched (개인의 취향...","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","officialReleaseUrl":"https://www.youtube.com/playlist?list=OLAK5uy_kHLTaeOB90Yvsyg2Mv-pZQj8NTvxEQgN8","releaseListingUrl":"https://www.youtube.com/@SEEYA_Ent_Official/releases","duration":"3:51"},{"id":"track-072","songRef":"미쳤나봐","youtubeId":"NObuBFWx9RM","videoTitle":"미쳤나봐","channel":"SeeYa - Topic","channelUrl":"https://www.youtube.com/channel/UCXh-QU9pBl7UgJQaFjbA6gQ","checkedAt":"2026-10-21"},{"id":"track-073","songRef":"이별이 오지 못하게","youtubeId":"rTIDmR0Zf04","videoTitle":"이별이 오지 못하게 - 씨야(SeeYa)","channel":"귀머거리 촌딱","channelUrl":"https://www.youtube.com/@loveis4rang","checkedAt":"2026-10-21"},{"id":"track-074","songRef":"다 컸잖아","youtubeId":"hpPNSxHK2Mw","videoTitle":"씨야 그리고 다비치 - 다 컸잖아 (다 컸잖아)","channel":"SeeYa - Topic","channelUrl":"https://www.youtube.com/channel/UCXh-QU9pBl7UgJQaFjbA6gQ","checkedAt":"2026-10-21"},{"id":"track-075","songRef":"시차 (With 다비치, 블랙펄)","youtubeId":"5xVPQKrZ-yI","videoTitle":"시차 (With DAVICHI, Black Pearl) (시차)","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","originalTopicChannelUrl":"https://www.youtube.com/channel/UCcZrxE5zk2zKYmMe9lg9xKA","officialChannelEvidenceUrl":"https://www.youtube.com/watch?v=5xVPQKrZ-yI","sourceVerification":"watch-page-official-artist-channel"},{"id":"track-076","songRef":"용기를 주세요","youtubeId":"7rs0gK-ahIg","videoTitle":"씨야 SeeYa - 용기를 주세요","channel":"MusicActionPlus","channelUrl":"https://www.youtube.com/@MusicActionPlus","checkedAt":"2026-10-21"},{"id":"fate-one-person","title":"가슴속에 한사람","album":"숙명 OST · 2008","scope":"PROJECT","catalogUrl":"https://music.bugs.co.kr/album/101865","youtubeId":"oqNMOWPuEW0","videoTitle":"가슴속에 한사람 (가슴속에 한사람)","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg","checkedAt":"2026-10-21","originalTopicChannelUrl":"https://www.youtube.com/channel/UCcZrxE5zk2zKYmMe9lg9xKA","officialChannelEvidenceUrl":"https://www.youtube.com/watch?v=oqNMOWPuEW0","sourceVerification":"watch-page-official-artist-channel"}],"preferredChannel":"https://www.youtube.com/channel/UCn6SB-9q1gNfGhx9_fFxIxg"};
},
"src/data/worldcup-solo-songs.json":function(module,exports,__require){
module.exports={"id":"solo","title":"멤버 솔로곡 월드컵","description":"남규리 · 김연지 · 이보람의 솔로곡·OST·공개 자작곡","version":"solo-20261022-v1","checkedAt":"2026-10-23","rounds":[16,32],"scopeNote":"솔로 발매곡·OST·정식 리메이크와 공식 영상에서 공개한 자작곡을 담았습니다. 같은 곡은 한 번만 포함합니다.","candidates":[{"id":"solo-xHB6Pn5rNxo","title":"그 남자","artist":"남규리","album":"그 남자","scope":"SOLO","youtubeId":"xHB6Pn5rNxo","videoTitle":"Nam Gyu Ri (남규리) - 그 남자 (That Man)","channel":"Bích Ngọc Phan","channelUrl":"https://www.youtube.com/@bichngoc22031992","checkedAt":"2026-10-22","sourceType":"fan-audio","catalogUrl":"https://music.bugs.co.kr/album/329556","archiveId":"v490-album-329556","videoKind":"audio"},{"id":"solo-MiUAHBTO55g","title":"남자","artist":"남규리","album":"고사: 피의 중간고사 OST","scope":"SOLO","youtubeId":"MiUAHBTO55g","videoTitle":"고사: 피의 중간고사 (Original Motion Picture Soundtrack) - 남자 (남자 (男子))","channel":"Nam Gyu ri - Topic","channelUrl":"https://www.youtube.com/channel/UCKRsSjFGndJb9VrTisc60ig","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/329556","archiveId":"v490-album-329556","videoKind":"audio"},{"id":"solo-Sn7YYiXgQ6Y","title":"깊은 밤을 날아서","artist":"남규리","album":"California Dream · 못말리는 결혼 OST","scope":"SOLO","youtubeId":"Sn7YYiXgQ6Y","videoTitle":"깊은 밤을 날아서","channel":"SEEYA Official","channelUrl":"https://www.youtube.com/channel/UCcZrxE5zk2zKYmMe9lg9xKA","checkedAt":"2026-10-22","sourceType":"official-video","videoKind":"audio"},{"id":"solo-cjuv_qVAgRA","title":"HALO","artist":"남규리","album":"기적:奇跡","scope":"SOLO","youtubeId":"cjuv_qVAgRA","videoTitle":"[MV] Nam Kyu Ri(남규리) _ HALO","channel":"1theK (원더케이)","channelUrl":"https://www.youtube.com/@1theK","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/4096435","archiveId":"v491-album-4096435","videoKind":"music-video"},{"id":"solo-siyf1bcO5Gc","title":"그래도 좋아해요","artist":"남규리","album":"그래도 좋아해요","scope":"SOLO","youtubeId":"siyf1bcO5Gc","videoTitle":"[MV] Nam Gyu ri(남규리) _ Still, I Like You(그래도 좋아해요)","channel":"1theK (원더케이)","channelUrl":"https://www.youtube.com/@1theK","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/4125418","archiveId":"v491-album-4125418","videoKind":"music-video"},{"id":"solo-9klPsmjNPDw","title":"December Dream","artist":"남규리","album":"December Dream","scope":"SOLO","youtubeId":"9klPsmjNPDw","videoTitle":"남규리 - 디셈버드림 (December Dream) Official Music Video","channel":"남규리 Nam Gyu Ri","channelUrl":"https://www.youtube.com/@namgyuri_official","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/4136527","archiveId":"v491-album-4136527","videoKind":"music-video"},{"id":"solo-nN7NV5FBhBw","title":"슬픔이 찾아와서 그래","artist":"남규리","album":"슬픔이 찾아와서 그래","scope":"SOLO","youtubeId":"nN7NV5FBhBw","videoTitle":"LIVE CLIP | 남규리(Nam Gyu Ri) - 슬픔이 찾아와서 그래(Prod. 로코베리)","channel":"에잇 8recordz x studio8","channelUrl":"https://www.youtube.com/@studio88888","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/20758654","archiveId":"v491-album-20758654","videoKind":"live-clip"},{"id":"solo-5USUHmWpPcg","title":"가슴앓이","artist":"남규리","album":"기억","scope":"SOLO","youtubeId":"5USUHmWpPcg","videoTitle":"[MV] Nam Gyu Ri(남규리) _ Love, Unspoken(가슴앓이)","channel":"1theK (원더케이)","channelUrl":"https://www.youtube.com/@1theK","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/4120228","archiveId":"v491-album-4120228","videoKind":"music-video"},{"id":"solo-Mjl8tBDX5Ik","title":"고백하는 거 맞아","artist":"남규리","album":"고백하는 거 맞아","scope":"SOLO","youtubeId":"Mjl8tBDX5Ik","videoTitle":"[Special Clip] 남규리(Nam Gyu Ri)_고백하는 거 맞아(I'm in love with you)","channel":"뮤직카우","channelUrl":"https://www.youtube.com/@Musicow","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/4099893","archiveId":"v491-album-4099893","videoKind":"live-clip"},{"id":"solo-06MOxzzMPvI","title":"우리 사랑 그런 거 해요 Part.1","artist":"남규리","album":"우리 사랑 그런 거 해요 Part.1","scope":"SOLO","youtubeId":"06MOxzzMPvI","videoTitle":"남규리 - 우리 사랑 그런 거 해요 Part.1 Official MV","channel":"남규리 Nam Gyu Ri","channelUrl":"https://www.youtube.com/@namgyuri_official","checkedAt":"2026-10-22","sourceType":"official-video","videoKind":"music-video"},{"id":"solo-DFBk5oSn72Y","title":"우리 사랑 그런 거 해요 Part.2 (feat. KoN)","artist":"남규리","album":"우리 사랑 그런 거 해요 Part.2 (feat. KoN)","scope":"SOLO","youtubeId":"DFBk5oSn72Y","videoTitle":"남규리 - 우리 사랑 그런 거 해요 Part.2 (feat.KoN) Official MV","channel":"남규리 Nam Gyu Ri","channelUrl":"https://www.youtube.com/@namgyuri_official","checkedAt":"2026-10-22","sourceType":"official-video","videoKind":"music-video"},{"id":"solo-8UAxgcnvk2E","title":"잊었니","artist":"김연지","album":"잊었니","scope":"SOLO","youtubeId":"8UAxgcnvk2E","videoTitle":"[M/V] 잊었니(Forgot) - 김연지(KIMYEONJI)","channel":"SUPER SOUND Bugs!","channelUrl":"https://www.youtube.com/@Bugscorporation","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/494375","archiveId":"v490-album-494375","videoKind":"music-video"},{"id":"solo-lOvBRahMvtQ","title":"바람이 불면","artist":"김연지","album":"바람이 불면","scope":"SOLO","youtubeId":"lOvBRahMvtQ","videoTitle":"김연지 - 바람이 불면 [유희열의 스케치북/You Heeyeol's Sketchbook] 20200306","channel":"KBS Kpop","channelUrl":"https://www.youtube.com/@KBSKpop","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/20307775","archiveId":"v491-album-20307775","videoKind":"live-clip"},{"id":"solo-_FJkNLkV82U","title":"내 맘","artist":"김연지","album":"내 맘","scope":"SOLO","youtubeId":"_FJkNLkV82U","videoTitle":"[Live Clip] 내 맘(Mom) - 김연지 Official","channel":"김연지 Official","channelUrl":"https://www.youtube.com/@Official-eu4ex","checkedAt":"2026-10-22","sourceType":"official-video","videoKind":"live-clip"},{"id":"solo-JIpU0HXvc_E","title":"노래","artist":"김연지","album":"미친 사랑의 노래","scope":"SOLO","youtubeId":"JIpU0HXvc_E","videoTitle":"목소리를 되찾은 김연지의 진짜 이야기 | 김연지 (Kim Yeon Ji) - 노래ㅣ숲세권 라이브 (For:Rest LIVE)","channel":"숲세권 라이브 (For:Rest LIVE)","channelUrl":"https://www.youtube.com/@ForRestLIVE","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/4090311","archiveId":"v491-album-4090311","videoKind":"live-clip"},{"id":"solo-Uko7Y-Tfj-8","title":"당신은 천사와 커피를 마셔본 적이 있습니까","artist":"김연지","album":"당신은 천사와 커피를 마셔본 적이 있습니까 (청설 X 김연지)","scope":"SOLO","youtubeId":"Uko7Y-Tfj-8","videoTitle":"[Official] '김연지 - 당신은 천사와 커피를 마셔본 적이 있습니까' Special Clip (Full ver.)","channel":"TOON STUDIO","channelUrl":"https://www.youtube.com/@toonstudio3500","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/20686184","archiveId":"v491-album-20686184","videoKind":"music-video"},{"id":"solo-arm2c6NH9vg","title":"비가 오면 마음껏 울어도 되니까","artist":"김연지","album":"비가 오면 마음껏 울어도 되니까","scope":"SOLO","youtubeId":"arm2c6NH9vg","videoTitle":"[MV] KIM YEON JI(김연지) _ You can cry when it rains(비가 오면 마음껏 울어도 되니까)","channel":"1theK (원더케이)","channelUrl":"https://www.youtube.com/@1theK","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/4088070","archiveId":"v491-album-4088070","videoKind":"music-video"},{"id":"solo-gwRkvYc59_s","title":"사랑의 인사","artist":"김연지","album":"사랑의 인사","scope":"SOLO","youtubeId":"gwRkvYc59_s","videoTitle":"[Live Clip] 사랑의인사 - 김연지","channel":"김연지 Official","channelUrl":"https://www.youtube.com/@Official-eu4ex","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/4084635","archiveId":"v491-album-4084635","videoKind":"live-clip"},{"id":"solo-atp-TU4Xezs","title":"가슴으로 운다","artist":"김연지","album":"가슴으로 운다","scope":"SOLO","youtubeId":"atp-TU4Xezs","videoTitle":"[Live Clip] 가슴으로운다 - 김연지","channel":"김연지 Official","channelUrl":"https://www.youtube.com/@Official-eu4ex","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/4082994","archiveId":"v491-album-4082994","videoKind":"live-clip"},{"id":"solo-8k-YrZ5Gg2g","title":"빨간풍선","artist":"김연지","album":"빨간풍선 OST Part.1","scope":"SOLO","youtubeId":"8k-YrZ5Gg2g","videoTitle":"[Live Clip] 빨간풍선 (빨간풍선ost) - 김연지","channel":"김연지 Official","channelUrl":"https://www.youtube.com/@Official-eu4ex","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/4082589","archiveId":"v491-album-4082589","videoKind":"live-clip"},{"id":"solo-7h3ndp05JN0","title":"Whisky on the Rock","artist":"김연지","album":"우리들의 블루스 OST Part 1","scope":"SOLO","youtubeId":"7h3ndp05JN0","videoTitle":"[MV] 김연지(Kim Yeon-Ji) - Whisky on the Rock | 우리들의 블루스(Our Blues) OST Part 1","channel":"냠냠엔터테인먼트 YAMYAM ENTERTAINMENT","channelUrl":"https://www.youtube.com/@yamyamentertainment","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/20461118","archiveId":"v491-album-20461118","videoKind":"music-video"},{"id":"solo-_lTZCnkpoyQ","title":"10년이나 버티니","artist":"김연지","album":"10년이나 버티니","scope":"SOLO","youtubeId":"_lTZCnkpoyQ","videoTitle":"[MV] Kim Yeon Ji(김연지) _ 10 years without you…(10년이나 버티니)","channel":"1theK (원더케이)","channelUrl":"https://www.youtube.com/@1theK","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/20235951","archiveId":"v490-album-20235951","videoKind":"music-video"},{"id":"solo-PHQbDyffSTw","title":"계절사이","artist":"김연지","album":"군주 - 가면의 주인 (MBC 수목드라마) OST - Part.5","scope":"SOLO","youtubeId":"PHQbDyffSTw","videoTitle":"[MV] 김연지 \"군주 - 가면의 주인 OST Part.5\" (Ruler: Master Of The Mask OST Part 5) - 계절사이 (Between Seasons)","channel":"DanalEntertainment","channelUrl":"https://www.youtube.com/@DanalEntertainment","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/20100389","archiveId":"v490-album-20100389","videoKind":"music-video"},{"id":"solo-6yrrTYk4sMs","title":"너만 있으면 다였는데","artist":"김연지","album":"너만 있으면 다였는데.. - RBW 아티스트 다이어리 시즌2","scope":"SOLO","youtubeId":"6yrrTYk4sMs","videoTitle":"[RBW 아티스트 다이어리 시즌2] 김연지 '너만 있으면 다였는데' Live","channel":"RainbowbridgeWorld (RBW Inc.)","channelUrl":"https://www.youtube.com/@RainbowbridgeWorldRBWInc","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/20144193","archiveId":"v490-album-20144193","videoKind":"live-clip"},{"id":"solo-ppe9vyChKLs","title":"흩어지는 중","artist":"이보람","album":"흩어지는 중","scope":"SOLO","youtubeId":"ppe9vyChKLs","videoTitle":"[Full ver.] 흩어지는 중 (음원ver.) - 이보람 (Lee Boram) / [보람씨야]","channel":"보람씨야","channelUrl":"https://www.youtube.com/@BoramSEEYA","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/909796","archiveId":"v490-album-909796","videoKind":"audio"},{"id":"solo-2WyOq7IMEnc","title":"처음 그 자리에","artist":"이보람","album":"풀하우스 OST","scope":"SOLO","youtubeId":"2WyOq7IMEnc","videoTitle":"처음 그 자리에","channel":"Lee Boram - Topic","channelUrl":"https://www.youtube.com/channel/UCO_OtqR33fYqev4XIZ69jvQ","checkedAt":"2026-10-22","sourceType":"official-video","videoKind":"audio"},{"id":"solo-L5Cn7BpkEeQ","title":"FREAK (Korean Version)","artist":"이보람","album":"하이에나 OST · Korean Version","scope":"SOLO","youtubeId":"L5Cn7BpkEeQ","videoTitle":"FREAK (Korean Version)","channel":"Lee Boram - Topic","channelUrl":"https://www.youtube.com/channel/UCO_OtqR33fYqev4XIZ69jvQ","checkedAt":"2026-10-22","sourceType":"official-video","videoKind":"audio"},{"id":"solo-yjvTqgRzcXY","title":"빛의 반대편에서","artist":"이보람","album":"빛의 반대편에서","scope":"SOLO","youtubeId":"yjvTqgRzcXY","videoTitle":"이보람 (씨야) Lee Boram - 빛의 반대편에서 Beyond the light Official M/V","channel":"GENIE MUSIC","channelUrl":"https://www.youtube.com/@genie","checkedAt":"2026-10-22","sourceType":"official-video","videoKind":"music-video"},{"id":"solo-7VGw30BGkyw","title":"매일 이렇게 비가 내려","artist":"이보람","album":"IONY의 오선지 : Project #01","scope":"SOLO","youtubeId":"7VGw30BGkyw","videoTitle":"매일 이렇게 비가 내려 -이보람 (IONY의 오선지 : Project #01)","channel":"보람씨야","channelUrl":"https://www.youtube.com/@BoramSEEYA","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/20734762","archiveId":"v491-album-20734762","videoKind":"music-video"},{"id":"solo-pwdQrpNpFyA","title":"너를 사랑하니까","artist":"이보람","album":"너를 사랑하니까","scope":"SOLO","youtubeId":"pwdQrpNpFyA","videoTitle":"[OFFICIAL SPECIAL VIDEO] 이보람(Lee Bo-Ram) - 너를 사랑하니까(Love, Always) 녹음실 버전","channel":"냠냠엔터테인먼트 YAMYAM ENTERTAINMENT","channelUrl":"https://www.youtube.com/@yamyamentertainment","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/20645846","archiveId":"v491-album-20645846","videoKind":"live-clip"},{"id":"solo-oukYixC1ldo","title":"형 (兄)","artist":"이보람","album":"형 (兄)","scope":"SOLO","youtubeId":"oukYixC1ldo","videoTitle":"[최초 공개] 이보람 (씨야) - 형 (兄) Special Clip #이보람 #형","channel":"방구석 캐스팅","channelUrl":"https://www.youtube.com/@%EB%B0%A9%EA%B5%AC%EC%84%9D%EC%BA%90%EC%8A%A4%ED%8C%85","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/4096397","archiveId":"v491-album-4096397","videoKind":"live-clip"},{"id":"solo-c6MlQvbbZw0","title":"한 밤의 꿈처럼","artist":"이보람","album":"한 밤의 꿈처럼","scope":"SOLO","youtubeId":"c6MlQvbbZw0","videoTitle":"이보람 (LEE BORAM) (씨야 (SeeYa)) - 한 밤의 꿈처럼 (Dream) MV","channel":"STONE MUSIC","channelUrl":"https://www.youtube.com/@officialstonemusic","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/20489851","archiveId":"v491-album-20489851","videoKind":"music-video"},{"id":"solo-q4jtpVDemFE","title":"사랑하니까","artist":"이보람","album":"너를 사랑하니까","scope":"SOLO","youtubeId":"q4jtpVDemFE","videoTitle":"[뮤비] 이보람 - 사랑하니까","channel":"보람씨야","channelUrl":"https://www.youtube.com/@BoramSEEYA","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/20645846","archiveId":"v491-album-20645846","videoKind":"music-video"},{"id":"solo-DujKGd4aA60","title":"이렇게 좋은날","artist":"이보람","album":"이렇게 좋은날","scope":"SOLO","youtubeId":"DujKGd4aA60","videoTitle":"▶Live clip◀ 이렇게 좋은 날 - 이보람 (Lee Boram) / [보람씨야]","channel":"보람씨야","channelUrl":"https://www.youtube.com/@BoramSEEYA","checkedAt":"2026-10-22","sourceType":"official-video","catalogUrl":"https://music.bugs.co.kr/album/875192","archiveId":"v490-album-875192","videoKind":"live-clip"},{"id":"solo-gwanaksan","title":"관악산","artist":"남규리","album":"부를텐데 · 공개 자작곡","scope":"SOLO","youtubeId":"pXHDS6tqN5Q","videoTitle":"성시경의 부를텐데 l 박재정, 남규리","channel":"성시경 SUNG SI KYUNG","channelUrl":"https://www.youtube.com/channel/UCl23-Cci_SMqyGXE1T_LYUg","checkedAt":"2026-10-23","sourceType":"official-live","catalogUrl":"https://www.youtube.com/watch?v=pXHDS6tqN5Q","archiveId":"20261023-gyuri-sungsikyung-sing","videoKind":"공개 자작곡 라이브","startSeconds":2338,"duration":"42:53","detail":"관악산 · 38:58부터 재생 · 정식 음원 발매일 미확인","embedCheck":"initialized"}]};
},
"src/client/christmas-art.js":function(module,exports,__require){
'use strict';
const T=__require("src/shared/christmas-tree.js");
// One visible grapheme per submitted grapheme, never repeat a message to fill the cone.
const TURNS=14;
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ko',{granularity:'grapheme'}):null;
function messageChars(text){return (segmenter?Array.from(segmenter.segment(text),s=>s.segment):Array.from(text)).filter(ch=>ch.trim());}
function model(entries){
 const glyphs=[],points=[];
 for(const e of entries){
  const start=glyphs.length,chars=messageChars(e.message);
  chars.forEach((ch,j)=>{
   // The first spiral grows from tip to base. Offset later spirals and
   // distribute even a short new line across the existing silhouette.
   const layer=Math.floor(glyphs.length/T.TREE_GOAL),index=glyphs.length%T.TREE_GOAL;
   const slot=layer?(index*137)%T.TREE_GOAL:index;
   const t=Math.sqrt((slot+(.5+layer*Math.SQRT2)%1)/T.TREE_GOAL);
   const r=18+Math.pow(t,.92)*318,a=t*Math.PI*2*TURNS+layer*2.39996323;
   glyphs.push({id:e.id,ch,t,r,a,row:Math.floor(t*TURNS),j});
  });
  const anchor=glyphs[start+Math.floor(chars.length/2)];
  if(anchor)points.push({id:e.id,t:anchor.t,r:anchor.r,a:anchor.a,glyphIndex:start+Math.floor(chars.length/2)});
 }
 const size=Math.max(9,44*Math.sqrt(T.TREE_GOAL/Math.max(T.TREE_GOAL,glyphs.length)));
 return {glyphs,points,size,complete:glyphs.length>=T.TREE_GOAL};
}
function countLabel(lines,count){
 const status=count<T.TREE_GOAL?`완성까지 ${T.TREE_GOAL-count}자`:'트리 완성';
 return `${status} · ${lines.toLocaleString('ko-KR')}소절 · 누적 ${count.toLocaleString('ko-KR')}자`;
}
function project(t,r,a){const z=Math.cos(a)*r,scale=1+z/1800;return {x:500+Math.sin(a)*r*scale,y:210+t*590+z*.13,z,scale,front:(Math.cos(a)+1)/2};}
// A double-sided folded star. Rotate its tips and raised centres about the
// same vertical axis as the letters, without adding any selectable glyphs.
function starFacets(angle){
 const cos=Math.cos(angle),sin=Math.sin(angle);
 function turn(x,y,z){return {x:x*cos+z*sin,y,z:z*cos-x*sin};}
 const rim=Array.from({length:10},(_,i)=>{
  const a=i*Math.PI/5,r=i%2?22:49;
  return turn(r*Math.sin(a),-r*Math.cos(a),0);
 });
 const facets=[];
 for(const side of [1,-1]){
  const center=turn(0,0,side*27);
  for(let i=0;i<10;i++){
   const a=rim[i],b=rim[(i+side+10)%10];
   const dx=a.x-center.x,dz=a.z-center.z,ex=b.x-center.x,ez=b.z-center.z;
   const nx=a.y*ez-dz*b.y,ny=dz*ex-dx*ez,nz=dx*b.y-a.y*ex;
   if(nz<=0)continue;
   const light=Math.max(0,(-.55*nx-.62*ny+.56*nz)/Math.hypot(nx,ny,nz));
   facets.push({a,b,center,light,depth:a.z+b.z+center.z});
  }
 }
 return facets.sort((a,b)=>a.depth-b.depth);
}
function drawStar(c,angle){
 c.save();c.translate(500,157);
 const halo=c.createRadialGradient(0,0,0,0,0,94);
 halo.addColorStop(0,'#ffda806b');halo.addColorStop(.48,'#ffc66824');halo.addColorStop(1,'#ffb64100');
 c.fillStyle=halo;c.fillRect(-94,-94,188,188);
 c.lineJoin='round';c.lineWidth=.85;c.strokeStyle='#ffe8a4aa';
 for(const {a,b,center,light} of starFacets(angle)){
  const gold=c.createLinearGradient(center.x,0,(a.x+b.x)/2,(a.y+b.y)/2);
  gold.addColorStop(0,`hsl(44 100% ${61+light*34}%)`);
  gold.addColorStop(1,`hsl(${32+light*15} 90% ${42+light*35}%)`);
  c.fillStyle=gold;c.beginPath();c.moveTo(center.x,0);c.lineTo(a.x,a.y);c.lineTo(b.x,b.y);c.closePath();
  c.fill();c.stroke();
 }
 c.restore();
}
const letterSprites=new Map();
function sprite(ch,color){
 const key=ch+color;if(letterSprites.has(key))return letterSprites.get(key);
 const tile=document.createElement('canvas');tile.width=48;tile.height=48;const pen=tile.getContext('2d');pen.textAlign='center';pen.textBaseline='middle';pen.fillStyle=color;pen.font='500 36px "Malgun Gothic", sans-serif';pen.fillText(ch,24,24);letterSprites.set(key,tile);return tile;
}
function scene(canvas,entries,songs,{exporting=false,highlight=null,angle=0,time=0,geometry=null}={}){
 const c=canvas.getContext('2d'),w=1000,h=1000;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 c.clearRect(0,0,w,h);c.fillStyle='#060b10';c.fillRect(0,0,w,h);
 const haze=c.createRadialGradient(500,650,20,500,620,510);haze.addColorStop(0,'#143b303d');haze.addColorStop(.65,'#0e201e15');haze.addColorStop(1,'#060b1000');c.fillStyle=haze;c.fillRect(0,0,w,h);
 let seed=28;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<130;i++){const x=rand()*w,y=(rand()*h+time*(4+rand()*9))%h,r=rand()*1.4+.4;c.globalAlpha=.18+rand()*.4;c.fillStyle='#e7eef5';c.beginPath();c.arc(x+Math.sin(time*.2+i)*5,y,r,0,Math.PI*2);c.fill();}c.globalAlpha=1;
 const ground=c.createRadialGradient(500,870,15,500,870,360);ground.addColorStop(0,'#b9dec916');ground.addColorStop(1,'#b9dec900');c.save();c.translate(0,655);c.scale(1,.25);c.fillStyle=ground;c.fillRect(0,0,1000,1000);c.restore();
 drawStar(c,angle);
 const g=geometry||model(entries),paint=[];
 for(const letter of g.glyphs){const a=letter.a+angle,p=project(letter.t,letter.r,a);paint.push({...p,letter,a});}
 const points=g.points.map(p=>({...project(p.t,p.r,p.a+angle),id:p.id}));
 paint.sort((a,b)=>a.z-b.z);const hits=[];
 c.textAlign='center';c.textBaseline='middle';
 for(const p of paint){
  const l=p.letter,ink=l.id===highlight?'#ffe5a5':(l.j%13===0?'#dfcfa0':l.row%4===0?'#b2e1bd':'#70ba98');
  c.globalAlpha=(entries.length?.12+.88*Math.pow(p.front,1.3):.15);
  const th=g.size*p.scale,tw=th*Math.max(.32,Math.abs(Math.cos(p.a)));
  c.drawImage(sprite(l.ch,ink),p.x-tw/2,p.y-th/2,tw,th);c.globalAlpha=1;
  if(p.front>.45&&l.id&&l.ch.trim())hits.push({id:l.id,x:p.x,y:p.y,r:Math.max(9,tw/2)});
 }
 c.textAlign='center';c.textBaseline='alphabetic';c.font='italic 30px Georgia';c.fillStyle='#e8dbbf';c.fillText('Our songs, our little Christmas.',500,925);
 if(!entries.length){c.font='19px "Malgun Gothic", sans-serif';c.fillStyle='#c8d6d0';c.fillText('가사를 추가하면 트리가 채워집니다.',500,650);}
 if(exporting){c.font='24px "Malgun Gothic", sans-serif';c.fillStyle='#eee7d9';c.fillText('씨야 크리스마스 트리',500,64);c.font='15px "Malgun Gothic", sans-serif';c.fillStyle='#a6b8ad';c.fillText(`2026 · 가사 ${entries.length}소절`,500,971);}
 points.hits=hits;return points;
}
function messageCard(canvas,e,song){
 canvas.width=1080;canvas.height=1350;const c=canvas.getContext('2d');c.fillStyle='#fcf6e9';c.fillRect(0,0,1080,1350);c.strokeStyle='#b89662';c.lineWidth=2;c.strokeRect(55,55,970,1240);c.textAlign='center';c.fillStyle='#345b4a';c.font='28px Georgia';c.fillText('SEEYA LYRIC TREE',540,160);c.font='bold 42px "Malgun Gothic", sans-serif';
 const title=Array.from(song.title),titleLines=[];let row='';
 for(const ch of title){if(c.measureText(row+ch).width>880){titleLines.push(row);row='';}row+=ch;}
 titleLines.push(row);titleLines.forEach((s,i)=>c.fillText(s,540,310+(i-(titleLines.length-1)/2)*54,880));
 c.fillStyle='#354c40';c.font='40px "Malgun Gothic", sans-serif';let line='',lines=[];for(const ch of e.message){if(ch==='\n'||c.measureText(line+ch).width>820){lines.push(line);line=ch==='\n'?'':ch;}else line+=ch;}if(line)lines.push(line);lines.forEach((s,i)=>c.fillText(s,540,520+i*64));
 c.fillStyle='#6b5c48';c.font='24px "Malgun Gothic", sans-serif';if(song.artist)c.fillText(song.artist,540,1095,880);c.fillText('From. '+e.nickname,540,1190,880);
}
module.exports={scene,messageCard,model,project,messageChars,countLabel,starFacets};

},
"src/client/christmas-portrait.js":function(module,exports,__require){
'use strict';
const Art=__require("src/client/christmas-art.js");
const {TREE_GOAL}=__require("src/shared/christmas-tree.js");
const RECT={x:44,y:180,w:912,h:912*562/767};
function grid(tree){
 const count=tree.glyphs.length;
 const capacity=Math.max(TREE_GOAL,count);
 const cols=Math.round(Math.sqrt(capacity*RECT.w/RECT.h)),rows=Math.ceil(capacity/cols);
 // Give each lyric its own lines while there is room. Once crowded, wrap
 // continuously in reading order so the photo never loses any letters.
 const lengths=[];
 for(const g of tree.glyphs){
  if(g.j===0)lengths.push(0);
  lengths[lengths.length-1]++;
 }
 const lineCount=lengths.reduce((sum,n)=>sum+Math.ceil(n/cols),0);
 const lines=[];
 for(const length of lineCount<=rows?lengths:[count]){
  const n=Math.ceil(length/cols);
  for(let i=0;i<n;i++)lines.push(Math.floor(length/n)+(i<length%n?1:0));
 }
 const slots=cols*rows,positions=[],indices=new Map();
 const top=Math.floor((rows-lines.length)/2);
 lines.forEach((width,row)=>{
  const start=(top+row)*cols+Math.floor((cols-width)/2);
  for(let i=0;i<width;i++){
   indices.set(start+i,positions.length);
   positions.push(start+i);
  }
 });
 return {cols,rows,slots,positions,indices,step:Math.min(RECT.w/cols,RECT.h/rows)};
}
function glyphTarget(index,layout){
 const {cols,rows,positions}=layout,slot=positions[index];
 return {x:RECT.x+(slot%cols+.5)*RECT.w/cols,y:RECT.y+(Math.floor(slot/cols)+.5)*RECT.h/rows,slot};
}
function entryAt(portrait,x,y){
 const {cols,rows,indices}=portrait.layout;
 const col=Math.floor((x-RECT.x)*cols/RECT.w),row=Math.floor((y-RECT.y)*rows/RECT.h);
 if(col<0||row<0||col>=cols||row>=rows)return null;
 return portrait.nodes[indices.get(row*cols+col)]?.id??null;
}
// Soft regions protect the original eyes, nose and mouth in the clarity-first view.
const FACES=[{x:.29,y:.245,rx:.105,ry:.16},{x:.52,y:.16,rx:.11,ry:.16},{x:.70,y:.50,rx:.115,ry:.18}];
function faceWeight(x,y){return Math.max(...FACES.map(f=>Math.exp(-2*((x-f.x)**2/f.rx**2+(y-f.y)**2/f.ry**2))));}
const clamp=n=>Math.max(0,Math.min(1,n));
function ease(n){n=clamp(n);return n*n*(3-2*n);}
function transitionPoint(from,to,progress,index){
 const q=ease(progress),burst=Math.sin(Math.PI*q),a=index*2.399963;
 return {x:from.x+(to.x-from.x)*q+Math.sin(a)*(90+index%130)*burst,y:from.y+(to.y-from.y)*q+Math.cos(a)*(70+index%100)*burst};
}
// Sample at stroke resolution. The coarse pass supplies the surrounding tone,
// so small dark features stand out even when only a few letters span a face.
const inkSources=new WeakMap();
function inkSource(image,w,h){
 const cached=inkSources.get(image);
 if(cached)return cached;
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,w,h);
 const pixels=ctx.getImageData(0,0,w,h).data;
 const small=document.createElement('canvas');small.width=64;small.height=Math.round(64*h/w);
 const low=small.getContext('2d');low.imageSmoothingQuality='high';
 low.drawImage(image,0,0,small.width,small.height);
 ctx.drawImage(small,0,0,w,h);
 const near=ctx.getImageData(0,0,w,h).data;
 for(let i=0;i<pixels.length;i+=4){
  const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
  const light=.25*r+.65*g+.10*b;
  const local=.25*near[i]+.65*near[i+1]+.10*near[i+2];
  const tone=light+(light-local)*.85;
  const ink=Math.min(212,Math.max(16,(tone-18)*.95));
  pixels[i]=ink+(r-light)*1.12;
  pixels[i+1]=ink+(g-light)*1.12;
  pixels[i+2]=ink+(b-light)*1.12;
  pixels[i+3]=255*clamp((222-tone+Math.max(0,local-light)*.7)/190);
 }
 canvas.width=0;
 inkSources.set(image,pixels);
 return pixels;
}
function drawLetters(ctx,image,nodes,step){
 if(!nodes.length)return;
 const x=RECT.x*2,y=RECT.y*2,w=RECT.w*2,h=Math.round(RECT.h*2);
 const source=inkSource(image,w,h);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
 ctx.font=`700 ${step*1.96}px "Malgun Gothic",sans-serif`;
 // Encode three nested stroke widths in one mask. There is no photo layer
 // between letters, and the same glyphs are used in light and dark regions.
 for(const [color,width] of [['#0000ff',.125],['#00ffff',.058]]){
  ctx.strokeStyle=color;
  for(const n of nodes){
   // A wider contour preserves small facial features, but only dark ink
   // can reveal it. Keep the narrow contour until the tree is complete.
   ctx.lineWidth=step*2*(width*n.strokeScale+(color==='#0000ff' ? .23 : .035)*n.focus);
   ctx.strokeText(n.glyph.ch,n.x*2,n.y*2,step*2);
  }
 }
 ctx.fillStyle='#fff';
 for(const n of nodes)ctx.fillText(n.glyph.ch,n.x*2,n.y*2,step*2);
 const mask=ctx.getImageData(x,y,w,h),data=mask.data;
 for(let i=0;i<data.length;i+=4){
  if(!data[i+3])continue;
  const depth=source[i+3]/255;
  const middle=clamp((depth-.12)*1.5)*.88;
  const outer=clamp((depth-.58)*2.45)*.78;
  const coverage=data[i]+(data[i+1]-data[i])*middle+(data[i+2]-data[i+1])*outer;
  data[i+3]*=coverage/255;
  data[i]=source[i];data[i+1]=source[i+1];data[i+2]=source[i+2];
 }
 ctx.clearRect(0,0,2000,2000);
 ctx.putImageData(mask,x,y);
}
function prepare(image,tree){
 const layout=grid(tree),{cols,rows,step}=layout;
 const sample=document.createElement('canvas');sample.width=cols;sample.height=rows;const sc=sample.getContext('2d',{willReadFrequently:true});sc.drawImage(image,0,0,cols,rows);const pixels=sc.getImageData(0,0,cols,rows).data;
 // Use the very same submitted glyphs in both shapes, including the transition.
 const nodes=tree.glyphs.map((glyph,i)=>{
  const {x,y,slot}=glyphTarget(i,layout),p=slot*4;
  const face=faceWeight((x-RECT.x)/RECT.w,(y-RECT.y)/RECT.h);
  // Thin only the extra outlines on dark cells, keeping the base glyph and
  // the original contours over the faces and their immediate surroundings.
  const light=.25*pixels[p]+.65*pixels[p+1]+.10*pixels[p+2];
  const strokeScale=1-.56*ease((139-light)/100)*(1-ease(face/.075));
  return {x,y,glyph,id:glyph.id,strokeScale,focus:tree.complete?clamp(face*3):0,color:`rgb(${pixels[p]},${pixels[p+1]},${pixels[p+2]})`};
 });
 const letters=document.createElement('canvas');letters.width=2000;letters.height=2000;
 drawLetters(letters.getContext('2d',{willReadFrequently:true}),image,nodes,step);
 if(!tree.complete)return {letters,clear:null,nodes,layout};
 // Explicit reference-photo option only; it never adds invented message letters.
 const clear=document.createElement('canvas');clear.width=2000;clear.height=2000;
 const cc=clear.getContext('2d');cc.imageSmoothingQuality='high';cc.drawImage(image,RECT.x*2,RECT.y*2,RECT.w*2,RECT.h*2);
 cc.textAlign='center';cc.textBaseline='middle';cc.font=`700 ${step*1.75}px "Malgun Gothic",sans-serif`;
 for(const n of nodes){
  const protect=faceWeight((n.x-RECT.x)/RECT.w,(n.y-RECT.y)/RECT.h);
  cc.fillStyle=`rgba(5,15,18,${.20*(1-protect)+.015})`;cc.fillText(n.glyph.ch,n.x*2,n.y*2);
 }
 return {letters,clear,nodes,layout};
}
function points(tree,angle,progress,layout=grid(tree)){return tree.points.map(p=>{
 const from=Art.project(p.t,p.r,p.a+angle),to=glyphTarget(p.glyphIndex,layout);
 return {...transitionPoint(from,to,progress,p.glyphIndex),z:from.z*(1-ease(progress)),front:from.front+(1-from.front)*ease(progress),scale:1,id:p.id};
});}
function render(canvas,portrait,tree,{progress=1,angle=0,photoHint=false,highlight=null,exporting=false,entries=[]}={}){
 photoHint=photoHint&&tree.complete&&!!portrait.clear;
 const c=canvas.getContext('2d'),q=ease(progress);c.save();c.globalAlpha=q;c.fillStyle=photoHint?'#060b10':'#fff';c.fillRect(0,0,1000,1000);c.restore();
 // Clarity mode uses the intact source; letters-only mode uses a photographic glyph mask.
 if(progress>=.999){c.drawImage(photoHint?portrait.clear:portrait.letters,0,0,1000,1000);}
 else {
  c.save();c.globalAlpha=Math.min(1,progress*4);
  const size=tree.size*.75*(1-q)+portrait.layout.step*.98*q;
  c.font=`700 ${size}px "Malgun Gothic",sans-serif`;c.textAlign='center';c.textBaseline='middle';
  for(let i=0;i<portrait.nodes.length;i++){
   const n=portrait.nodes[i],g=n.glyph,from=Art.project(g.t,g.r,g.a+angle),p=transitionPoint(from,n,progress,i);
   c.fillStyle=n.color;c.fillText(g.ch,p.x,p.y);
  }c.restore();
  if(q>.70){c.save();c.globalAlpha=(q-.70)/.30;c.drawImage(photoHint?portrait.clear:portrait.letters,0,0,1000,1000);c.restore();}
 }
 if(!exporting&&progress===1&&highlight){
  const {cols,rows,step}=portrait.layout,w=RECT.w/cols,h=RECT.h/rows;
  c.save();c.textAlign='center';c.textBaseline='middle';c.font=`bold ${step*.91}px "Malgun Gothic",sans-serif`;
  for(const n of portrait.nodes){
   if(n.id!==highlight)continue;
   c.fillStyle='#713752';c.fillRect(n.x-w/2,n.y-h/2,w,h);
   c.fillStyle='#fff';c.fillText(n.glyph.ch,n.x,n.y,w);
  }
  c.restore();
 }
 const projected=points(tree,angle,progress,portrait.layout);
 c.save();c.globalAlpha=q;
 c.textAlign='center';c.fillStyle=photoHint?'#e9d6b2':'#5c3342';c.font='26px "Malgun Gothic",sans-serif';c.fillText('씨야 글자 사진',500,133);c.font='italic 27px Georgia';c.fillText('Together, we become SEEYA.',500,931);
 if(exporting){c.font='18px "Malgun Gothic",sans-serif';c.fillText('SEEYA CHRISTMAS · 2026',500,63);c.font='14px "Malgun Gothic",sans-serif';c.fillStyle='#9cafa4';c.fillText(`${photoHint?'사진 + 글자':'글자만'} · 가사 ${entries.length}소절`,500,971);}
 c.restore();return projected;
}
module.exports={prepare,render,points,entryAt,transitionPoint,ease,RECT,faceWeight};

},
"src/data/christmas-connection.json":function(module,exports,__require){
module.exports={"endpoint":"https://script.google.com/macros/s/AKfycbxCX0lihXcgdn1NC0uPXX7xDPB6kpXRVkLfyupGVgR9SFgoDn-nqp2yNKIfN2Fg7kij/exec"};
},
"src/client/christmas-service.js":function(module,exports,__require){
'use strict';
const T=__require("src/shared/christmas-tree.js");
const SERVICE='seeya-christmas-test-2026-v1';
const messages={
 PASSWORD:'가사 비밀번호가 맞지 않습니다.',
 LIMIT:'비밀번호를 여러 번 틀렸습니다. 1분 뒤 다시 시도해 주세요.',
 MISSING:'이미 삭제되었거나 숨겨진 가사입니다.',
 CONFLICT:'다른 곳에서 먼저 수정했습니다. 최신 가사를 다시 열어 주세요.',
 INVALID:'제목, 가사, 작성자 이름을 확인해 주세요.',
 SETUP:'공동 트리 저장소를 준비 중입니다.',
 BUSY:'다른 가사를 저장 중입니다. 잠시 후 다시 시도해 주세요.'
};
async function proofFor(id,password){
 const encoder=new TextEncoder();
 const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
 const salt=encoder.encode(SERVICE+'|'+id);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},key,256);
 return Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,'0')).join('');
}
function connect(endpoint,songs,request=fetch){
 const local=endpoint==='/christmas/test/api';
 if(!local&&!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint))throw Error('공동 트리 주소를 확인해 주세요.');
 function parse(entry){
  // A changed catalog must not erase a title or attach an unrelated video.
  if(typeof entry?.songTitle!=='string'||!entry.songTitle.trim()||entry.songTitle.length>80)throw Error();
  const {id,songTitle,message,nickname,createdAt,revision}=entry;
  const clean={id,songTitle,message,nickname,createdAt,revision};
  if(songs.some(s=>s.id===entry.songId&&s.title===songTitle))clean.songId=entry.songId;
  if(!T.validate(clean,songs)||!Number.isSafeInteger(revision)||revision<1)throw Error();
  return clean;
 }
 async function call(payload){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),35000);
  try{
   const options={credentials:'omit',signal:controller.signal};
   if(payload)Object.assign(options,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({...payload,service:SERVICE})});
   const response=await request(payload?endpoint:endpoint+'?t='+Date.now(),options);
   if(!response.ok)throw Error();
   const data=await response.json();
   if(data.service!==SERVICE)throw Error();
   if(!data.ok)throw Object.assign(Error(messages[data.code]||'저장소에서 요청을 처리하지 못했습니다.'),{code:data.code});
   if(!payload){
    const entries=data.entries.map(parse);
    if(new Set(entries.map(e=>e.id)).size!==entries.length)throw Error();
    return entries;
   }
   if(payload.action==='delete'&&data.id===payload.id)return null;
   if(data.entry?.id!==payload.id)throw Error();
   return parse(data.entry);
  }catch(e){
   if(Object.hasOwn(messages,e.code))throw e;
   throw Error(payload?'저장 결과를 확인하지 못했습니다. 같은 내용으로 다시 시도해 주세요.':'공동 트리를 불러오지 못했습니다. 다시 불러와 주세요.');
  }finally{clearTimeout(timer);}
 }
 return {local,list:()=>call(),async change(payload,password){
  if(!crypto.subtle)throw Error('보안 연결에서만 가사를 저장할 수 있습니다.');
  const proof=await proofFor(payload.id,password);
  return call({...payload,proof});
 }};
}
module.exports=connect;

}};const cache={};function __require(id){if(cache[id])return cache[id].exports;const m=cache[id]={exports:{}};modules[id](m,m.exports,__require);return m.exports;}__require("src/client/christmas-tree.js");})();