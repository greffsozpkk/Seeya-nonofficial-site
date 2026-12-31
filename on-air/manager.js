import * as transport from './socket.js?v=6600f0c06893';
const {loginAdmin,logoutAdmin,openManager,verifyAdminEmail,enrollAdmin}=transport;
const C=window.SeeyaOnAir,$=id=>document.getElementById(id),demo=document.body.dataset.screen==='on-air-test'&&new URLSearchParams(location.search).get('demo')==='1';
let config,event=null,manager=null,offset=0,busy=false,closed=false,blocks={},messages=[],reports={},candidate=null,player=null,inspectGeneration=0,authGeneration=0,lastSlot='',timer;
const now=()=>Date.now()+offset;
const text=(id,v)=>$(id).textContent=v;
const errorText=e=>{
 const code=e?.code||'';
 if(['auth/invalid-credential','auth/user-not-found','auth/invalid-email','auth/wrong-password','auth/user-disabled'].includes(code))return '이메일과 비밀번호를 확인하세요.';
 if(['auth/invalid-verification-code','auth/code-expired','auth/invalid-totp-code','auth/invalid-code'].includes(code))return '인증 앱에서 최신 6자리 코드를 확인하세요.';
 if(code==='auth/operation-not-allowed'||code==='auth/configuration-not-found')return 'Firebase에서 이메일 로그인과 인증 앱 사용 설정을 확인하세요.';
 if(code==='auth/too-many-requests')return '요청이 많습니다. 잠시 후 다시 시도하세요.';
 if(code==='auth/network-request-failed')return '네트워크 연결을 확인하세요.';
 if(code.startsWith('auth/'))return '인증을 완료하지 못했습니다. 처음부터 다시 로그인하세요.';
 if(code==='PERMISSION_DENIED'||/permission.denied/i.test(e?.message||''))return '관리자 권한과 최신 보안 규칙을 확인해 주세요.';
 return e?.message||'작업을 완료하지 못했습니다.';
};
const list=()=>event?.playlist||config.playlist.map((v,i)=>({...v,id:'initial-'+i}));
const phase=()=>C.position(event,list(),now());
const kstInput=t=>new Date(t+9*3600000).toISOString().slice(0,16);
function receive(value){try{event=C.validEvent(C.playableEvent(value,config.playlist));text('omClearResult','');if(!['omTitle','omDescription'].includes(document.activeElement?.id)){ $('omTitle').value=event?.title&&event.title!=='다시 만난 우리의 목소리'?event.title:config.title;$('omDescription').value=event?.description??config.description; }render();}catch(e){text('omStatus',errorText(e));}}
function button(label,action,disabled=false){const b=document.createElement('button');b.type='button';b.className='oa-secondary';b.textContent=label;b.disabled=disabled;b.onclick=action;return b;}
let presence={},counts={},clearing=false,online=null;
function showUsage(){
 const {total,estimatedKB}=C.chatUsage(presence,counts);
 const {people,tabs}=online||C.chatUsage(presence,{});
 text('omPeople',people+'명 · '+tabs+'개 연결');
 text('omTotal',total.toLocaleString('ko-KR')+'건');
 text('omTransfer',config?.worker?(config.chatLimit?config.chatLimit.toLocaleString('ko-KR')+'건':'—'):estimatedKB>=1000?(estimatedKB/1000).toFixed(2)+' MB':estimatedKB+' KB');
 const ended=phase().phase==='ended';
 if(counts===null){
  text('omTotal','집계 대기');text('omTransfer','—');
  text('omClearInfo','통계와 일괄 삭제를 사용하려면 Firebase 규칙을 확인해 주세요.');
  $('omClear').disabled=true;return;
 }
 $('omClear').disabled=clearing||!ended;
 text('omClearInfo',ended?'다음 예약 전에 채팅과 신고 기록을 정리할 수 있습니다.':'방송 종료 후에만 이 채널의 기록을 삭제할 수 있습니다.');
}
// The room owns the query window. Only a visible, authenticated manager polls it.
const cloudMetrics=[
 ['workers','서버 요청',100000,'건'],['requests','채팅 서버 요청',100000,'건'],
 ['duration','서버 실행 시간',13000,'GB-s'],['reads','DB 읽기',5000000,'행'],['writes','DB 쓰기',100000,'행']
];
const cloudTime=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
const cloudPercent=n=>n>0&&n<0.001?'<0.001%':n.toLocaleString('ko-KR',{maximumFractionDigits:3})+'%';
let cloudSession,cloudWindow,cloudDue=0,cloudLast='';
function renderCloud(data){
 const rows=document.createDocumentFragment();
 let peak=-1,label='';
 for(const [key,title,limit,unit] of cloudMetrics){
  const row=document.createElement('tr');
  function cell(tag,main,sub){
   const el=document.createElement(tag);
   if(tag==='th')el.scope='row';
   el.textContent=main;
   if(sub){const note=document.createElement('small');note.textContent=sub;el.append(note);}
   row.append(el);
  }
  cell('th',title,limit.toLocaleString('ko-KR')+' '+unit);
  for(const stats of [data.show,data.today]){
   if(!stats){cell('td','—');continue;}
   const value=stats[key],pct=value*100/limit;
   if(stats===data.today&&pct>peak){peak=pct;label=title;}
   cell('td',value>0&&value<0.001?'<0.001':value.toLocaleString('ko-KR',{maximumFractionDigits:3}),cloudPercent(pct));
  }
  rows.append(row);
 }
 text('omWindow',data.show?cloudTime.format(data.start)+' – '+cloudTime.format(data.end):'방송 시작 전');
 $('omMetrics').replaceChildren(rows);
 $('omCloudTable').hidden=false;
 text('omPeak','오늘 최고 사용률 · '+label+' '+cloudPercent(peak));
 cloudLast=cloudTime.format(data.at);
 text('omCloudStatus','마지막 조회 '+cloudLast+' · 비율은 항목별 하루 한도 기준이에요.');
}
async function refreshCloud(){
 const session=manager;
 if(!session?.authorized||!session.usage||!$('omCloud')||document.hidden)return;
 const t=now(),start=event?.startsAt,end=event?.endsAt;
 const windowKey=[Math.floor(t/86400000),start,end,t>=start,t>=end].join('/');
 if(session!==cloudSession||windowKey!==cloudWindow){
  cloudSession=session;cloudWindow=windowKey;cloudDue=0;cloudLast='';
  $('omCloud').hidden=false;$('omCloudTable').hidden=true;
  $('omMetrics').replaceChildren();text('omPeak','조회 중');text('omCloudStatus','사용량을 불러오고 있어요.');
 }
 if(t<cloudDue)return;
 cloudDue=t+60000;
 const current=()=>session===manager&&cloudWindow===windowKey;
 try{
  const data=await session.usage();
  if(!current())return;
  if(data.error){
   if(data.error==='setup'||data.error==='access'){
    text('omPeak','설정 확인');text('omCloudStatus','서버의 통계 조회 키와 계정 분석 읽기 권한을 확인해 주세요.');
    $('omCloudTable').hidden=true;cloudLast='';return;
   }
   throw Error();
  }
  renderCloud(data);
 }catch{
  if(!current())return;
  text('omPeak',cloudLast?'이전 값 · '+cloudLast:'조회 대기');
  text('omCloudStatus','사용량을 갱신하지 못했어요. 1분 뒤 다시 확인할게요.');
 }
}
const usageCallbacks={
 presence:v=>{presence=v;showUsage();},
 counts:v=>{counts=v;showUsage();}
};
$('omClear').onclick=()=>{
 if(!manager?.authorized||clearing||phase().phase!=='ended')return;
 const end=event.endsAt,revision=event.revision;
 confirmAction('채팅 기록 일괄 삭제', (demo?'로컬 체험 기록만 삭제합니다. ':'')+'이 채널에 남아 있는 이전 방송을 포함한 모든 메시지, 신고, 전송 제한 기록과 채팅 집계를 삭제합니다. 편성 및 차단 목록은 유지됩니다. 삭제 후 복구할 수 없습니다.',async()=>{
  if(!manager?.authorized||clearing||event?.endsAt!==end||event?.revision!==revision||phase().phase!=='ended'){
   text('omClearResult','편성이 변경되었습니다. 다시 확인하세요.');return;
  }
  clearing=true;showUsage();
  try{await manager.clearChat(end);text('omClearResult','채팅 기록을 삭제했습니다.');}
  catch(e){text('omClearResult',errorText(e));}
  finally{clearing=false;showUsage();}
 });
};
// Completed slots describe actual runtime, not the duration of the next show.
let reservationKey=null;
function syncReservation(){
 const next=!event||now()>=event.endsAt;
 const key=next?'new':event.startsAt+'-'+event.endsAt;
 if(key===reservationKey)return;
 reservationKey=key;
 $('omStarts').value=kstInput(next?now()+600000:event.startsAt);
 $('omMinutes').value=next?(config.durationMinutes||180):Math.max(1,Math.round((event.endsAt-event.startsAt)/60000));
}
const koreaDate=t=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'medium',timeStyle:'short'}).format(t);
function durationHint(){
 const input=$('omMinutes'),minutes=input.valueAsNumber;
 const live=phase().phase==='live';
 const start=live?event.startsAt:Date.parse($('omStarts').value+':00+09:00');
 const end=start+minutes*60000;
 const error=!Number.isInteger(minutes)||minutes<1||minutes>C.maxMinutes?'진행 시간을 1~1,440분 사이의 정수로 입력해 주세요.':
  live&&end<=now()?'이미 지난 시간이에요. 지금 끝내려면 방송 종료를 눌러 주세요.':'';
 input.setCustomValidity(error);
 const total=minutes%60===0?minutes/60+'시간':minutes>=60?Math.floor(minutes/60)+'시간 '+minutes%60+'분':minutes+'분';
 text('omDurationHint',error||(Number.isFinite(end)?'총 '+total+' · 종료 예정 '+koreaDate(end):'시작 시간을 선택해 주세요.'));
 return !error;
}
$('omMinutes').oninput=$('omStarts').oninput=durationHint;
// Keep the authoritative order until the manager accepts one revision-checked edit.
const queue=$('omQueue');
let drag=null;
function cancelDrag(){
 if(!drag)return;
 const d=drag;drag=null;
 cancelAnimationFrame(d.frame);
 d.ghost?.remove();
 d.row.classList.remove('om-drag-source');
 d.target?.classList.remove('om-drop-before','om-drop-after');
 if(queue.hasPointerCapture(d.pointer))queue.releasePointerCapture(d.pointer);
}
function showDestination(d){
 const rect=queue.getBoundingClientRect();
 const inside=d.x>=rect.left-16&&d.x<=rect.right+16&&d.y>=rect.top-24&&d.y<=rect.bottom+24;
 const y=Math.max(rect.top,Math.min(d.y,rect.bottom-1));
 const to=inside?d.rows.findIndex(row=>y<row.getBoundingClientRect().bottom):-1;
 d.to=inside&&to<0?d.rows.length-1:to;
 const target=d.rows[d.to];
 if(d.target!==target){
  d.target?.classList.remove('om-drop-before','om-drop-after');
  d.target=target;
  if(target&&d.from!==d.to)target.classList.add(d.from<d.to?'om-drop-after':'om-drop-before');
  d.ghost.textContent=target?(d.to+1)+'번째 · '+d.title:'놓으면 이동 취소';
 }
 d.ghost.style.left=Math.min(Math.max(8,d.x+14),innerWidth-d.ghost.offsetWidth-8)+'px';
 d.ghost.style.top=(d.y<70?d.y+20:d.y-58)+'px';
}
function scrollDrag(){
 const d=drag;
 if(!d?.ghost)return;
 const rect=queue.getBoundingClientRect();
 const top=Math.max(0,rect.top),bottom=Math.min(innerHeight,rect.bottom);
 const edge=Math.min(64,(bottom-top)/4);
 if(edge>0&&d.to>=0){
  const speed=d.y<top+edge?d.y-top-edge:Math.max(0,d.y-bottom+edge);
  if(speed){
   const step=Math.sign(speed)*Math.ceil(Math.min(1,Math.abs(speed)/edge)*18);
   const before=queue.scrollTop;
   queue.scrollTop+=step;
   if(before===queue.scrollTop&&(step<0?rect.top<0:rect.bottom>innerHeight)){
    window.scrollBy({top:step,behavior:'instant'});
   }
   showDestination(d);
  }
 }
 d.frame=requestAnimationFrame(scrollDrag);
}
queue.addEventListener('pointerdown',e=>{
 const grip=e.target.closest('.om-grip');
 if(!grip||drag||busy||!manager?.authorized||!e.isPrimary||e.button!==0)return;
 const row=grip.closest('li'),rows=Array.from(queue.children),from=rows.indexOf(row);
 const video=list()[from];
 queue.setPointerCapture(e.pointerId);
 drag={row,rows,from,id:video.id,title:video.title,pointer:e.pointerId,x:e.clientX,y:e.clientY};
 e.preventDefault();
});
queue.addEventListener('pointermove',e=>{
 const d=drag;
 if(!d||d.pointer!==e.pointerId)return;
 if(!d.ghost){
  if(Math.hypot(d.x-e.clientX,d.y-e.clientY)<5)return;
  d.ghost=document.createElement('div');d.ghost.className='om-drag-preview';
  d.ghost.setAttribute('aria-hidden','true');document.body.append(d.ghost);
  d.row.classList.add('om-drag-source');
  d.frame=requestAnimationFrame(scrollDrag);
 }
 d.x=e.clientX;d.y=e.clientY;showDestination(d);
});
queue.addEventListener('pointerup',e=>{
 const d=drag;
 if(!d||d.pointer!==e.pointerId)return;
 if(d.ghost){d.x=e.clientX;d.y=e.clientY;showDestination(d);}
 cancelDrag();
 if(d.to>=0&&d.to!==d.from)edit({type:'reorder',id:d.id,to:d.to});
});
for(const name of ['pointercancel','lostpointercapture'])queue.addEventListener(name,e=>{
 if(drag?.pointer===e.pointerId)cancelDrag();
});
window.addEventListener('blur',cancelDrag);
window.addEventListener('keydown',e=>{if(e.key==='Escape')cancelDrag();});
function render(){
 cancelDrag();renderViewers();chatControls();
 syncReservation();
 showUsage();
 const p=phase(),videos=list();text('omCount','('+videos.length+'/100)');text('omPhase',{live:'방송 중',before:'방송 대기',ended:'방송 종료',unscheduled:'예약 없음'}[p.phase]);
 const live=p.phase==='live';
 text('omScheduleInfo',event?koreaDate(event.startsAt)+' ~ '+koreaDate(event.endsAt):'예약을 저장하거나 지금 방송을 시작하세요.');
 $('omStarts').disabled=live;
 $('omStart').hidden=live;
 $('omSaveSchedule').className=live?'oa-primary':'oa-secondary';
 text('omSaveSchedule',live?'진행 시간 변경':'예약 저장');
 durationHint();
 $('omStart').disabled=p.phase==='live';$('omStop').disabled=!['live','before'].includes(p.phase);$('omPlayNew').disabled=!candidate||p.phase!=='live';
 const scrollTop=queue.scrollTop;
 queue.replaceChildren();videos.forEach((v,i)=>{const li=document.createElement('li'),body=document.createElement('div'),title=document.createElement('strong'),meta=document.createElement('p'),actions=document.createElement('div');
 title.textContent=(i+1)+'. '+v.title;meta.textContent=[v.channel,C.clock(v.duration),p.phase==='live'&&p.index===i?'현재 재생 중':''].filter(Boolean).join(' · ');body.append(title,meta);actions.className='om-actions';
 actions.append(button('↑',()=>edit({type:'move',id:v.id,direction:-1}),i===0),button('↓',()=>edit({type:'move',id:v.id,direction:1}),i===videos.length-1),...(live||p.phase==='before'?[button('제목 수정',()=>renameVideo(v))]:[]),button('지금 재생',()=>confirmAction('지금 재생',v.title+' 영상으로 모든 시청자를 전환합니다.',()=>edit({type:'play',id:v.id})),p.phase!=='live'),button('목록에서 빼기',()=>edit({type:'remove',id:v.id}),videos.length===1||p.phase==='live'&&p.index===i));
 actions.children[0].setAttribute('aria-label',v.title+' 위로 이동');actions.children[1].setAttribute('aria-label',v.title+' 아래로 이동');li.classList.toggle('om-current',p.phase==='live'&&p.index===i);li.append(body,actions);
 if(videos.length>1){
  const grip=document.createElement('span');grip.className='om-grip';grip.title='드래그해서 순서 변경';grip.setAttribute('aria-hidden','true');
  li.classList.add('om-sortable');li.append(grip);
 }
 queue.append(li);});
 queue.scrollTop=scrollTop;
 lastSlot=p.slotKey||p.phase;
}
const renameDialog=$('omRename'),renameInput=$('omRenameInput');
function renameVideo(item){
 if(busy||!manager?.authorized)return;
 const revision=Number(event?.revision)||0;
 renameInput.value=item.title;
 text('omRenameError','');
 $('omRenameForm').onsubmit=async e=>{
  e.preventDefault();
  const title=renameInput.value.trim();
  if(!title){text('omRenameError','영상 제목을 입력해 주세요.');renameInput.focus();return;}
  if(title===item.title){renameDialog.close();return;}
  if(revision!==(Number(event?.revision)||0)){
   text('omRenameError','편성이 변경됐어요. 취소한 후 목록에서 다시 선택해 주세요.');return;
  }
  if(!manager?.authorized||busy)return;
  $('omRenameSave').disabled=$('omRenameCancel').disabled=true;
  const saved=await edit({type:'rename',id:item.id,title});
  $('omRenameSave').disabled=$('omRenameCancel').disabled=false;
  if(saved)renameDialog.close();
  else text('omRenameError',$('omStatus').textContent);
 };
 renameDialog.showModal();
 renameInput.focus();renameInput.select();
}
$('omRenameCancel').onclick=()=>renameDialog.close();
renameDialog.oncancel=e=>{if($('omRenameSave').disabled)e.preventDefault();};
async function edit(command){if(busy||!manager?.authorized)return false;busy=true;const expected=Number(event?.revision)||0;text('omStatus','저장 중…');try{await manager.edit(command,expected,now());text('omStatus',demo?'로컬 체험 화면에 반영했습니다.':'변경 사항을 저장했습니다. 시청 화면에 실시간으로 반영됩니다.');return true;}catch(e){text('omStatus',errorText(e));return false;}finally{busy=false;}}
function confirmAction(title,message,action){text('omConfirmTitle',title);text('omConfirmText',message);const dialog=$('omConfirm');dialog.returnValue='cancel';dialog.onclose=()=>{if(dialog.returnValue==='ok')action();};dialog.showModal();}
let viewers=[],bans={};
const guestName=id=>'시청자 '+id.slice(0,6).toUpperCase();
function renderViewers(){
 if(!$('omViewers'))return;
 text('omAudienceCount','('+viewers.length+'명)');
 const roomStart=event?.startsAt;
 function row(list,name,detail,buttons){
  const li=document.createElement('li'),body=document.createElement('div'),title=document.createElement('strong'),meta=document.createElement('small'),actions=document.createElement('div');
  title.textContent=name;meta.textContent=detail;body.append(title,meta);
  actions.className='om-actions';actions.append(...buttons);
  li.append(body,actions);list.append(li);
 }
 function action(label,detail,fn){
  return button(label,()=>confirmAction(label,detail,async()=>{
   try{await fn();text('omAudienceStatus',label+' 처리했어요.');}
   catch(e){text('omAudienceStatus',errorText(e));}
  }));
 }
 const list=$('omViewers'),excluded=$('omBans'),top=list.scrollTop;
 list.replaceChildren();excluded.replaceChildren();
 for(const {uid,names,tabs} of viewers){
  const name=names.join(' · ')||guestName(uid),muted=!!blocks[uid];
  row(list,name,[names.length?'채팅 참여':'시청 중',tabs+'개 탭',muted?'채팅 차단 중':''].filter(Boolean).join(' · '),[
   action(muted?'채팅 차단 해제':'채팅 차단',name+(muted?'님의 채팅을 다시 허용할까요?':'님의 이번 방송 채팅만 차단할까요? 영상은 계속 볼 수 있어요.'),()=>manager.block(uid,!muted)),
   action('강퇴',name+'님의 모든 탭을 내보낼까요? 다시 입장할 수 있어요.',()=>manager.kick(uid,roomStart)),
   action('입장 차단',name+'님을 내보내고 이 브라우저의 입장을 차단할까요? 해제할 때까지 다음 방송에도 적용돼요.',()=>manager.ban(uid,true,roomStart))
  ]);
 }
 list.scrollTop=top;
 if(!list.children.length)text('omViewers','현재 접속자가 없어요.');
 for(const [uid,label] of Object.entries(bans)){
  const name=label==='시청자'?guestName(uid):label;
  row(excluded,name,label==='시청자'?'입장 차단 중':guestName(uid),[
   action('입장 차단 해제',name+'님의 재입장을 허용할까요?',()=>manager.ban(uid,false,roomStart))
  ]);
 }
 if(!excluded.children.length)text('omBans','입장 차단된 브라우저가 없어요.');
}
let adminPending=false,adminCooldown=0,adminShow;
function chatControls(){
 const form=$('omChatForm');
 if(!manager?.sendChat||!manager.authorized)return;
 form.hidden=false;
 const t=now(),active=C.inWindow(event,t),input=$('omChatInput'),send=$('omChatSend');
 if(adminShow!==event?.startsAt){
  adminShow=event?.startsAt;input.value='';adminCooldown=0;text('omChatError','');
 }
 const count=Array.from(input.value).length,wait=Math.max(0,Math.ceil((adminCooldown-Date.now())/1000));
 const hint=!active?(event&&t>=event.endsAt?'방송이 끝나 채팅이 종료됐어요.':'방송 시작 10분 전부터 채팅할 수 있어요.'):
  closed?'채팅 잠금 중에는 관리자만 보낼 수 있어요.':'';
 input.disabled=!active;
 send.disabled=!active||adminPending||wait>0||!input.value.trim()||count>200;
 send.textContent=adminPending?'전송 중':wait?wait+'초':'보내기';
 text('omChatHint',hint);text('omChatCount',count+' / 200');
 $('omChatCount').classList.toggle('over',count>200);
}
$('omChatForm').oninput=()=>{text('omChatError','');chatControls();};
$('omChatForm').onsubmit=async e=>{
 e.preventDefault();
 const session=manager,start=event?.startsAt,input=$('omChatInput'),value=input.value.trim();
 if(!session?.authorized||adminPending||!C.inWindow(event,now())||adminCooldown>Date.now())return;
 const nickname=$('omChatName').value.trim(),error=C.messageError(nickname,value);
 if(error){text('omChatError',error);return;}
 adminPending=true;text('omChatError','');chatControls();
 try{
  await session.sendChat(start,nickname,value);
  if(manager!==session||start!==event?.startsAt)return;
  if(input.value.trim()===value)input.value='';
  adminCooldown=Date.now()+C.sendInterval;
 }catch(err){
  if(manager===session&&start===event?.startsAt){
   if(err.retryAfter)adminCooldown=Date.now()+err.retryAfter*1000;
   text('omChatError',errorText(err));
  }
 }finally{
  adminPending=false;chatControls();
 }
};
function renderChatLog(){
 const box=$('omMessages'),follow=box.scrollHeight-box.scrollTop-box.clientHeight<50;
 const rows=document.createDocumentFragment();
 for(const m of messages){
  const row=document.createElement('div'),p=document.createElement('p'),actions=document.createElement('div');
  const admin=m.admin===true&&m.uid==='admin';
  row.className='om-message'+(admin?' om-admin-message':'');
  if(admin){
   const badge=document.createElement('span');badge.className='om-admin-badge';
   badge.textContent='관리자';p.append(badge,' ');
  }
  const name=document.createElement('bdi');name.textContent=m.nickname;
  p.append(name,' : ',m.text);actions.className='om-actions';
  actions.append(button('삭제',()=>confirmAction('메시지 삭제','이 메시지를 삭제합니다.',()=>moderate(()=>manager.remove(m.id)))));
  if(!admin)actions.append(button(blocks[m.uid]?'차단 해제':'차단',()=>moderate(()=>manager.block(m.uid,!blocks[m.uid]))));
  row.append(p,actions);rows.append(row);
 }
 box.replaceChildren(rows);
 if(follow)box.scrollTop=box.scrollHeight;
 chatControls();
}
function renderModeration(){
 text('omChatClosed',closed?'채팅 열기':'채팅 잠그기');
 renderChatLog();
 const blocked=$('omBlocks');blocked.replaceChildren();for(const [uid,enabled] of Object.entries(blocks)){if(!enabled)continue;const row=document.createElement('p');row.textContent=(messages.find(m=>m.uid===uid)?.nickname||viewers.find(v=>v.uid===uid)?.names[0]||guestName(uid))+' ';row.append(button('차단 해제',()=>moderate(()=>manager.block(uid,false))));blocked.append(row);}if(!blocked.children.length)blocked.textContent='채팅 차단된 브라우저가 없어요.';
 const reportBox=$('omReports');reportBox.replaceChildren();for(const group of Object.values(reports))for(const r of Object.values(group)){const row=document.createElement('p');row.textContent=r.nickname+' · '+({spam:'도배·광고',abuse:'욕설·괴롭힘',privacy:'개인정보 노출',other:'기타'}[r.reason]||r.reason)+' · '+r.text;reportBox.append(row);}if(!reportBox.children.length)reportBox.textContent='신고 없음';
}
async function moderate(action){try{await action();text('omStatus','채팅 관리 변경 사항을 저장했습니다.');}catch(e){text('omStatus',errorText(e));}}
let pending=null,authBusy=false;
function clearChallenge(){
 pending=null;
 $('omOtp').value='';$('omPassword').value='';$('omKey').textContent='';
 $('omManual').open=false;$('omQr').width=0;$('omFactor').replaceChildren();
}
function gate(stage,identity=''){
 if(renameDialog.open)renameDialog.close();
 if($('omConfirm').open)$('omConfirm').close('cancel');
 viewers=[];bans={};renderViewers();
 cancelDrag();
 clearChallenge();
 $('omGate').hidden=false;$('omWorkspace').hidden=true;
 $('omIdentity').hidden=!identity;text('omIdentity',identity);
 $('omCredentials').hidden=stage!=='login';$('omBack').hidden=stage==='login';
 $('omAccess').hidden=stage!=='access';$('omVerify').hidden=stage!=='verify';
 $('omSetup').hidden=stage!=='enroll';$('omChallenge').hidden=!['enroll','otp'].includes(stage);
 $('omFactorLabel').hidden=true;
 text('omStep',stage==='login'?'1 / 2 · 계정 확인':stage==='otp'?'2 / 2 · 본인 확인':'계정 설정');
 text('omHeading',({login:'관리자 로그인',access:'권한 확인',verify:'이메일 인증',enroll:'인증 앱 등록',otp:'2단계 인증'})[stage]);
 text('omSubmitOtp',stage==='enroll'?'인증 앱 등록':'로그인');
}
function showCode(challenge){
 pending=challenge;
 if(challenge.key){
  text('omKey',challenge.key);
  try{
   const QR=window.qrcodegen.QrCode,qr=QR.encodeText(challenge.uri,QR.Ecc.MEDIUM);
   const canvas=$('omQr'),scale=5;
   canvas.width=canvas.height=(qr.size+8)*scale;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.fillStyle='#000';
   for(let y=0;y<qr.size;y++)for(let x=0;x<qr.size;x++)if(qr.getModule(x,y))ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale);
  }catch{$('omManual').open=true;text('omStatus','설정 키를 인증 앱에 직접 입력하세요.');}
 }else{
  challenge.labels.forEach((label,i)=>$('omFactor').add(new Option(label,String(i))));
  $('omFactorLabel').hidden=challenge.labels.length<2;
 }
 $('omOtp').focus();
}
async function authenticate(task){
 if(authBusy||demo)return;
 authBusy=true;const buttons=$('omGate').querySelectorAll('button');
 buttons.forEach(b=>b.disabled=true);text('omStatus','확인 중…');
 try{await task();}catch(e){
  if(!$('omChallenge').hidden&&!pending)gate('login');
  text('omStatus',errorText(e));
 }finally{authBusy=false;buttons.forEach(b=>b.disabled=false);}
}
async function authorize(token){
 const generation=++authGeneration;manager?.close();manager=null;$('omWorkspace').hidden=true;
 const next=await openManager(config,{
  ...usageCallbacks,
  roster:(rows,excluded)=>{viewers=rows;bans=excluded;renderViewers();},
  online:(people,tabs)=>{online={people,tabs};showUsage();},
  event:receive,offset:v=>offset=v,closed:v=>{closed=v;renderModeration();},
  blocks:v=>{blocks=v;renderModeration();renderViewers();},messages:v=>{messages=v;renderModeration();},
  reports:v=>{reports=v;renderModeration();},error:e=>text('omStatus',errorText(e)),
  revoked:()=>{authGeneration++;manager?.close();manager=null;gate('login');if(config.worker)transport.setupGate(config,()=>manager);text('omStatus',config.worker&&transport.savedSession()?'연결이 끊겼습니다. 새로고침하면 다시 연결합니다.':'연결이 종료되었습니다. 다시 로그인하세요.');}
 },token);
 if(generation!==authGeneration){next.close?.();return;}
 if(!next.authorized){
  gate(next.stage,next.email);$('omUid').value=next.uid||'';
  if(next.stage==='enroll'){
   text('omStatus','인증 앱을 처음 한 번 등록하세요.');
   showCode(await enrollAdmin(config));
  }else text('omStatus',({access:'이 계정에는 관리자 권한이 없습니다.',verify:'등록 전에 이메일 인증이 필요합니다.',login:'이메일과 비밀번호로 다시 로그인하세요.'})[next.stage]);
  return;
 }
 clearChallenge();manager=next;$('omGate').hidden=true;$('omWorkspace').hidden=false;
 refreshCloud();text('omAccount',next.email);text('omStatus','관리자 권한을 확인했습니다.');render();
}
let ytPromise;
function youtubeApi(){if(window.YT?.Player)return Promise.resolve(window.YT);if(ytPromise)return ytPromise;ytPromise=new Promise((resolve,reject)=>{const script=document.createElement('script'),old=window.onYouTubeIframeAPIReady;const end=ok=>{clearTimeout(timeout);window.onYouTubeIframeAPIReady=old;if(ok)resolve(window.YT);else{ytPromise=null;reject(Error('YouTube 플레이어를 불러오지 못했습니다.'));}};window.onYouTubeIframeAPIReady=()=>{old?.();end(true);};script.src='https://www.youtube.com/iframe_api';script.onerror=()=>end(false);const timeout=setTimeout(()=>end(false),20000);document.head.append(script);});return ytPromise;}
let inspection;
function clearPreview(){
 inspectGeneration++;
 inspection?.abort();inspection=null;
 player?.destroy();player=null;candidate=null;
 $('omPlayer').replaceChildren();
 $('omPreview').hidden=$('omCandidate').hidden=true;
 $('omInspect').disabled=false;
 text('omVideoStatus','');
}
async function inspect(){
 clearPreview();
 const link=config.worker&&C.megaFile($('omUrl').value);
 if(link){
  const ctl=inspection=new AbortController();
  $('omInspect').disabled=true;
  text('omVideoStatus','MEGA 영상 정보와 첫 장면을 확인하고 있어요.');
  try{
   const mod=await import('./mega-player.js?v=3f8c2089dc01');
   const info=await mod.inspect(link,ctl.signal);
   if(ctl.signal.aborted){URL.revokeObjectURL(info.preview);return;}
   const preview=document.createElement('video');
   preview.controls=true;preview.playsInline=true;preview.src=info.preview;preview.preload='metadata';
   player={destroy(){preview.pause();preview.removeAttribute('src');preview.load();URL.revokeObjectURL(info.preview);}};
   $('omPlayer').replaceChildren(preview);
   $('omPreview').hidden=$('omCandidate').hidden=false;
   candidate={id:crypto.randomUUID(),mega:true,link,channel:'MEGA · '+info.ext.toUpperCase(),duration:Math.ceil(info.duration)};
   $('omVideoTitle').value=info.title;
   text('omVideoMeta',candidate.channel+' · '+C.clock(candidate.duration)+' · 앞부분 미리보기');
   text('omVideoStatus','영상 확인 완료. 시청자에게 표시할 제목을 확인해 주세요.');
   render();
  }catch(e){
   if(!ctl.signal.aborted)text('omVideoStatus','MEGA 파일을 준비하지 못했어요. 공개 파일 링크, 형식과 전송 한도를 확인해 주세요.');
  }finally{
   if(!ctl.signal.aborted)$('omInspect').disabled=false;
   ctl.abort();
  }
  return;
 }
 const id=C.youtubeId($('omUrl').value);if(!id){text('omVideoStatus',config.worker?'YouTube 영상 주소나 키가 포함된 MEGA 파일 링크를 입력해 주세요.':'YouTube 영상 링크를 입력해 주세요.');return;}
 const generation=++inspectGeneration;candidate=null;$('omCandidate').hidden=true;$('omPreview').hidden=false;player?.destroy();player=null;const mount=document.createElement('div');$('omPlayer').replaceChildren(mount);text('omVideoStatus','영상 제목과 재생 길이를 확인하고 있습니다.');
 try{const YT=await youtubeApi();if(generation!==inspectGeneration)return;let checks=0,interval;
  const read=()=>{if(generation!==inspectGeneration){clearInterval(interval);return;}const data=player?.getVideoData?.()||{},duration=player?.getDuration?.();
   if(data.isLive){clearInterval(interval);text('omVideoStatus','현재 라이브 영상은 지원하지 않습니다. 길이가 정해진 영상을 선택해 주세요.');return;}
   if(data.title&&duration>0&&duration<=43200){clearInterval(interval);player.pauseVideo();candidate={id:crypto.randomUUID(),videoId:id,title:data.title.slice(0,200),channel:(data.author||'YouTube').slice(0,100),duration:Math.ceil(duration)};$('omVideoTitle').value=candidate.title;text('omVideoMeta',candidate.channel+' · '+C.clock(candidate.duration));$('omCandidate').hidden=false;text('omVideoStatus','영상 확인 완료');render();}
   else if(++checks>=40){clearInterval(interval);text('omVideoStatus','영상 정보를 확인하지 못했습니다. 미리보기의 재생 버튼을 누른 뒤 영상 확인을 다시 시도해 주세요.');}
  };
  player=new YT.Player(mount,{videoId:id,width:'100%',height:'100%',playerVars:{playsinline:1,controls:1,origin:location.origin,rel:0},events:{onReady(){if(generation!==inspectGeneration)return;player.mute();player.playVideo();interval=setInterval(read,500);read();},onError(){clearInterval(interval);if(generation!==inspectGeneration)return;candidate=null;$('omCandidate').hidden=true;text('omVideoStatus','이 영상은 삽입 재생할 수 없습니다. 다른 링크를 선택해 주세요.');}}});
 }catch(e){text('omVideoStatus',errorText(e));}
}
function append(play){if(!candidate)return;const item={...candidate,title:$('omVideoTitle').value.trim()};if(!item.title){text('omVideoStatus','영상 제목을 입력해 주세요.');return;}const action=async()=>{if(await edit({type:play?'append-play':'append',item})){if(item.mega){clearPreview();$('omUrl').value='';$('omVideoTitle').value='';}candidate=null;$('omCandidate').hidden=true;text('omVideoStatus','재생 목록에 추가했습니다. 아래 목록에서 순서를 바꾸거나 지금 재생할 수 있습니다.');}};if(play)confirmAction('추가하고 지금 재생',item.title+' 영상으로 모든 시청자를 전환합니다.',action);else action();}
$('omCredentials').onsubmit=e=>{
 e.preventDefault();
 authenticate(async()=>{
  const password=$('omPassword').value;$('omPassword').value='';
  if(config.worker)return authorize(password);
  const email=$('omEmail').value.trim();
  const challenge=await loginAdmin(config,email,password);
  if(challenge){gate('otp',email);text('omStatus','인증 앱에서 코드를 확인하세요.');showCode(challenge);}
  else await authorize();
 });
};
$('omChallenge').onsubmit=e=>{
 e.preventDefault();
 authenticate(async()=>{
  const code=$('omOtp').value;$('omOtp').value='';
  const challenge=pending;
  await challenge.confirm(code,$('omFactor').selectedIndex);
  if(challenge.key){gate('login');text('omStatus','인증 앱을 등록했습니다. 다시 로그인하고 새 코드를 입력하세요.');$('omPassword').focus();}
  else {gate('login');await authorize();}
 });
};
$('omBack').onclick=()=>authenticate(async()=>{gate('login');await logoutAdmin(config);text('omStatus','');});
$('omSend').onclick=()=>authenticate(async()=>{await verifyAdminEmail(config,true);text('omStatus','인증 메일을 보냈습니다. 받은편지함을 확인하세요.');});
$('omVerified').onclick=()=>authenticate(async()=>{await verifyAdminEmail(config,false);await authorize();});
$('omRecheck').onclick=()=>authenticate(authorize);
$('omLogout').onclick=async()=>{await manager?.logout?.();manager?.close();manager=null;await logoutAdmin(config);location.reload();};
$('omDetails').onsubmit=e=>{e.preventDefault();edit({type:'metadata',title:$('omTitle').value,description:$('omDescription').value});};
$('omReservation').onsubmit=e=>{
 e.preventDefault();
 const minutes=$('omMinutes').valueAsNumber;
 if(!durationHint())return $('omMinutes').reportValidity();
 const revision=event?.revision,live=phase().phase==='live';
 const command=live?{type:'duration',minutes}:{type:'schedule',startsAt:Date.parse($('omStarts').value+':00+09:00'),minutes};
 const message=live?'종료 시각을 '+koreaDate(event.startsAt+minutes*60000)+'로 바꿔요. 현재 영상과 채팅은 그대로 유지돼요.':'현재 편성을 새 예약으로 변경합니다.';
 confirmAction(live?'진행 시간 변경':'예약 저장',message,()=>{
  if(revision!==event?.revision||live!==(phase().phase==='live')){
   text('omStatus','방송 상태가 바뀌었어요. 시간을 다시 확인해 주세요.');render();return;
  }
  return edit(command);
 });
};
$('omStart').onclick=()=>{
 const input=$('omMinutes'),minutes=input.valueAsNumber;
 if(!durationHint()){
  text('omStatus',input.validationMessage);
  input.focus();input.reportValidity();return;
 }
 confirmAction('방송 시작','현재 목록의 첫 영상부터 '+minutes+'분 동안 방송합니다.',()=>edit({type:'start',minutes}));
};
$('omStop').onclick=()=>confirmAction('방송 종료','방송을 종료하면 채팅도 즉시 마감됩니다.',()=>edit({type:'stop'}));
$('omVideo').onsubmit=e=>{e.preventDefault();inspect();};$('omUrl').oninput=clearPreview;$('omAppend').onclick=()=>append(false);$('omPlayNew').onclick=()=>append(true);
$('omChatClosed').onclick=()=>moderate(()=>manager.setClosed(!closed));
async function init(){try{config=await (await fetch('../config.json',{cache:'no-store'})).json();C.validate(config);
 if(demo){const {previewStore}=await import('./on-air-preview.js');$('omDemo').hidden=false;$('omGate').hidden=true;$('omWorkspace').hidden=false;$('omModeration').hidden=true;$('omLogout').hidden=true;$('omViewer').href='../?demo=1';manager=previewStore(config,{event:receive,...usageCallbacks},true);text('omAccount','로컬 편성 체험');text('omStatus','실제 방송에는 반영되지 않습니다.');}else {gate('login');$('omLogin').disabled=false;text('omStatus','');
  if(config.worker){
   transport.setupGate(config,()=>manager);
   if(!config.preview&&transport.savedSession())await authenticate(authorize);
  }}
 timer=setInterval(()=>{chatControls();refreshCloud();if(manager?.authorized&&(phase().slotKey||phase().phase)!==lastSlot)render();},1000);
 }catch(e){text('omStatus',errorText(e));}}
window.addEventListener('pagehide',()=>{authGeneration++;clearPreview();clearChallenge();clearInterval(timer);manager?.close();player?.destroy();});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
init();
