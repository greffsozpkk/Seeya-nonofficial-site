// Single socket per page. The player uses only the schedule, never the chat connection.
const $=id=>document.getElementById(id);
let clientId;
function endpoint(config){
 const local=['localhost','127.0.0.1'].includes(location.hostname);
 const url=new URL(config.worker);
 if(!(local&&url.origin==='http://127.0.0.1:8794')&&url.protocol!=='https:')throw Error('단관 서버 주소를 확인하세요.');
 return url.origin;
}
function identity(){
 if(!clientId){
  const key='seeya-oa-device-v1';
  try{clientId=localStorage.getItem(key);}catch{}
  if(!/^[a-f0-9-]{36}$/.test(clientId)){
   clientId=crypto.randomUUID();
   try{localStorage.setItem(key,clientId);}catch{}
  }
 }
 return clientId;
}
export async function loadEvent(config,offset,history){
 const start=Date.now();
 const r=await fetch(endpoint(config)+'/schedule',{cache:'no-store',signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error('예약 조회 실패');
 const data=await r.json();
 const server=Number.isFinite(data.now)?data.now:Date.parse(r.headers.get('Date'));
 if(!Number.isFinite(server))throw Error('시각 확인 실패');
 offset?.(server-(start+Date.now())/2);
 history?.(data.last||null);
 return data.event;
}
function socket(config,admin,hello,packet,disconnect){
 const ws=new WebSocket(endpoint(config).replace(/^http/,'ws')+(admin?'/manage':'/socket'));
 let req=0,ping,waiting=false;
 const pending=new Map();
 const timer=setTimeout(()=>ws.close(4000),10000);
 ws.onopen=()=>{
  ws.send(JSON.stringify({type:'hello',...hello}));hello=null;
  ping=setInterval(()=>{
   if(waiting)return ws.close(4000);
   if(ws.readyState===1){waiting=true;ws.send('ping');}
  },25000);
 };
 ws.onmessage=e=>{
  waiting=false;
  if(e.data==='pong')return;
  const p=JSON.parse(e.data);
  if(p.type==='welcome')clearTimeout(timer);
  if(p.type==='ack'||p.type==='error'){
   const entry=pending.get(p.req);
   if(!entry)return;
   clearTimeout(entry.timeout);pending.delete(p.req);
   if(p.type==='error')entry.reject(Object.assign(Error(p.message),{feedback:p.message,code:p.code,retryAfter:p.retryAfter}));
   else entry.resolve(p);
  }else packet(p);
 };
 ws.onclose=e=>{
  clearTimeout(timer);clearInterval(ping);
  for(const entry of pending.values()){clearTimeout(entry.timeout);entry.reject(Error('연결이 종료되었습니다.'));}
  pending.clear();disconnect(e.code);
 };
 return {
  close(){ws.close(1000);},
  call(type,data={}){
   return new Promise((resolve,reject)=>{
    if(ws.readyState!==1)throw Error('서버 연결을 확인하세요.');
    const id=++req;
    ws.send(JSON.stringify({type,req:id,...data}));
    const timeout=setTimeout(()=>{pending.delete(id);reject(Error('전송 결과를 확인하지 못했습니다.'));},8000);
    pending.set(id,{resolve,reject,timeout});
   });
  }
 };
}

let watch,chat,session,room,backoff=0,retry,blocked=false;
function notice(text){
 const box=$('oaNotice');
 if(!box)return;
 box.hidden=!text;(box.querySelector('span')||box).textContent=text?'공지 · '+text:'';
}
function syncChat(){
 if(!chat?.active()||!room)return;
 chat.state({connected:true,muted:room.muted,closed:room.closed,uid:room.uid});
 chat.messages(room.messages);
 chat.count(room.count||0);
 notice(room.notice);
}
function changeMessages(state,p){
 if(p.type==='chat')state.messages=[...state.messages.filter(m=>m.id!==p.evicted),p.message].slice(-100);
 else if(p.type==='delete')state.messages=state.messages.filter(m=>m.id!==p.id);
 else return false;
 return true;
}
function receive(p){
 if(p.type==='ejected'){blocked=true;watch?.ejected?.(p.banned);return;}
 if(p.type==='full'||p.type==='outside'){
  blocked=true;
  if(watch?.unavailable)watch.unavailable(p);
  else if(p.type==='outside')watch?.event(p.event);
  else $('oaSendError').textContent='접속 한도에 도달했습니다. 영상은 계속 볼 수 있습니다.';
  return;
 }
 if(p.type==='welcome'){backoff=0;room=p;}
 if(p.type==='welcome'||p.type==='schedule'){
  watch?.offset(p.now-Date.now());watch?.event(p.event);
  if(p.type==='welcome')syncChat();
  return;
 }
 if(!room)return;
 if(changeMessages(room,p)){if(chat?.active())chat.messages(room.messages);return;}
 if(p.type==='nickname'){if(chat?.active())chat.renamed?.(p.nickname);return;}
 if(p.type==='online'){room.count=p.count;if(chat?.active())chat.count(p.count);return;}
 if(p.type==='notice'){room.notice=p.text;if(chat?.active())notice(p.text);return;}
 if(p.type==='lock')room.closed=p.closed;
 if(p.type==='block')room.muted=p.enabled;
 syncChat();
}
function ensure(config){
 lastConfig=config;
 if(session||retry||blocked||(!watch&&!chat))return;
 const instance=socket(config,false,{client:identity()},p=>{
  if(session===instance)receive(p);
 },code=>{
  if(session!==instance)return;
  if(code===4010||code===4011){blocked=true;watch?.ejected?.(code===4011);return;}
  session=null;room=null;
  chat?.error();
  if(!chat&&watch)watch.offline?.();
  if(blocked){watch?.error();return;}
  const delay=Math.min(30000,1000*2**backoff++)+Math.random()*350;
  retry=setTimeout(()=>{retry=null;ensure(config);},delay);
 });
 session=instance;
}
function retryOnFocus(){
 if(document.hidden||!retry)return;
 clearTimeout(retry);retry=null;ensure(lastConfig);
}
let lastConfig;
window.addEventListener('online',retryOnFocus);
document.addEventListener('visibilitychange',retryOnFocus);
function release(){
 if(watch||chat)return;
 clearTimeout(retry);retry=null;backoff=0;blocked=false;
 session?.close();session=room=null;
}
export function watchEvent(config,callbacks){
 watch=callbacks;blocked=false;ensure(config);
 return ()=>{if(watch===callbacks)watch=null;release();};
}
export function connectChat(config,callbacks){
 chat=callbacks;callbacks.interval(3000);ensure(config);syncChat();
 const call=(type,data)=>session.call(type,{start:callbacks.start,...data});
 return {
  get ready(){return !!room&&chat===callbacks;},
  close(){if(chat===callbacks){chat=null;notice('');}release();},
  prepare:(id,at)=>call('prepare',{id,at}),
  async join(nickname,rename=false){return (await call('join',{nickname,rename})).nickname;},
  send:(nickname,text)=>call('chat',{nickname,text}),
  report:(id,reason)=>call('report',{id,reason})
 };
}

const adminKey='seeya-oa-admin-session-v1';
export function savedSession(){
 try{return sessionStorage.getItem(adminKey);}catch{return null;}
}
function remember(ticket){
 try{if(ticket)sessionStorage.setItem(adminKey,ticket);else sessionStorage.removeItem(adminKey);}catch{}
}
export function setupGate(config,current){
 const local=endpoint(config)==='http://127.0.0.1:8794';
 $('omStep').textContent='Cloudflare · 방송 관리';
 $('omEmail').disabled=true;$('omEmail').parentElement.hidden=true;
 const input=$('omPassword');
 const help=$('omCredentials').querySelector('p');
 input.disabled=local;input.parentElement.hidden=local;
 if(local)help.textContent='이 컴퓨터의 테스트 방송만 관리합니다.';
 else{
  input.value='';input.type='password';input.dataset.mode='otp';
  input.parentElement.firstChild.textContent='Google OTP 인증번호';
  input.autocomplete='one-time-code';input.inputMode='numeric';input.maxLength=6;
  input.pattern='[0-9]{6}';input.placeholder='6자리';
  help.textContent='이 탭에서 최대 6시간 로그인됩니다. 5회 연속 오류 시 10분간 로그인이 제한됩니다.';
 }
 $('omLogin').textContent=local?'로컬 관리자 열기':'로그인';
 $('omPin').onsubmit=async e=>{
  e.preventDefault();
  try{await current().notice($('omNotice').value);$('omStatus').textContent='공지를 변경했습니다.';}
  catch(err){$('omStatus').textContent=err.message;}
 };
}
export async function logoutAdmin(){remember(null);}
export function openManager(config,cb,code){
 return new Promise((resolve,reject)=>{
  let state,active=true,expiry;
  const credentials=code===undefined?{session:savedSession()}:{otp:code};
  const conn=socket(config,true,credentials,p=>{
   if(!active)return;
   if(p.type==='welcome'){
    if(p.ticket){remember(p.ticket);delete p.ticket;}
    if(p.until){
     clearTimeout(expiry);
     expiry=setTimeout(()=>{remember(null);conn.close();},Math.max(0,p.until-p.now));
    }
    state=p;
    cb.offset(p.now-Date.now());cb.event(p.event);cb.messages(p.messages);cb.closed(p.closed);
    cb.blocks(p.blocks);cb.reports([p.reports]);cb.counts({room:p.total});
    $('omNotice').value=p.notice;
    resolve({
     authorized:true,email:'Cloudflare · 방송 관리자',
     close(){active=false;clearTimeout(expiry);conn.close();},
     async logout(){remember(null);await conn.call('logout').catch(()=>{});},
     usage:async()=>(await conn.call('usage')).usage,
     edit:(command,revision)=>conn.call('edit',{command,revision}),
     kick:(uid,start)=>conn.call('kick',{uid,start}),
     ban:(uid,enabled,start)=>conn.call('ban',{uid,enabled,start}),
     remove:id=>conn.call('delete',{id}),block:(uid,enabled)=>conn.call('block',{uid,enabled}),
     clearChat:end=>conn.call('clear',{end}),setClosed:closed=>conn.call('lock',{closed}),
     sendChat:(start,nickname,text)=>conn.call('chat',{start,nickname,text}),
     notice:text=>conn.call('notice',{text})
    });
   }else if(p.type==='full')reject(Error('관리 연결 한도에 도달했습니다.'));
   else if(p.type==='schedule'){cb.offset(p.now-Date.now());cb.event(p.event);}
   else if(p.type==='roster')cb.roster(p.people,p.bans);
   else if(p.type==='online')cb.online(p.count,p.tabs);
   else if(p.type==='lock')cb.closed(p.closed);
   else if(p.type==='block'){state.blocks[p.uid]=p.enabled;cb.blocks(state.blocks);}
   else if(p.type==='report'){state.reports[p.id]=p.report;cb.reports([state.reports]);}
   else if(p.type==='notice')$('omNotice').value=p.text;
   else if(changeMessages(state,p)){cb.messages(state.messages);if(p.total)cb.counts({room:p.total});}
  },code=>{
   if(!active)return;
   clearTimeout(expiry);
   if(code===4007)remember(null);
   if(state)cb.revoked();
   else reject(Error(({
    4001:'입력한 코드를 확인해 주세요.',
    4005:'5회 연속 인증에 실패했습니다. 10분 후 다시 시도하세요.',
    4006:'이미 사용한 코드입니다. 새 코드를 입력해 주세요.',
    4007:'로그인이 만료되었습니다. 다시 로그인하세요.',
    4008:'서버에 관리자 인증 설정이 필요합니다.'
   })[code]||'관리 서버에 연결하지 못했습니다.'));
  });
 });
}
