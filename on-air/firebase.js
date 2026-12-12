// Imported only by the ON AIR viewer. No SDK/network in demo mode.
let libs;
const connections=new Map();
function retain(D,db){connections.set(db,(connections.get(db)||0)+1);D.goOnline(db);return ()=>{const n=Math.max(0,(connections.get(db)||1)-1);connections.set(db,n);if(!n)D.goOffline(db);};}
export function messageRows(snapshot){
 const rows=[];
 // Firebase stops iteration when the callback returns a truthy value.
 snapshot.forEach(child=>{rows.push({id:child.key,...child.val()});});
 return rows;
}
function databaseUrl(config){const url=new URL(config.firebase?.databaseURL||'');if(url.protocol!=='https:'||!/(?:\.firebaseio\.com|\.firebasedatabase\.app)$/.test(url.hostname))throw Error('Firebase 데이터베이스 주소를 확인해 주세요.');return url.origin;}
async function sdk(config){
 databaseUrl(config);
 if(!libs)libs=await Promise.all(['app','auth','database'].map(name=>import('https://www.gstatic.com/firebasejs/13.4.0/firebase-'+name+'.js')));
 const [A,H,D]=libs,name='seeya-on-air-test';
 const existing=A.getApps().find(a=>a.name===name),app=existing||A.initializeApp(config.firebase,name);
 const auth=H.getAuth(app);
 return {H,D,auth,db:D.getDatabase(app)};
}
export async function loadEvent(config){
 if(!/^[a-zA-Z0-9_-]{1,80}$/.test(config.eventId))throw Error('단관 ID를 확인해 주세요.');
 const response=await fetch(databaseUrl(config)+'/onAir/events/'+config.eventId+'.json',{cache:'no-store',signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('예약 조회 실패');const e=await response.json();
 if(!e)return null;if(!Number.isFinite(e.startsAt)||!Number.isFinite(e.endsAt)||e.endsAt<=e.startsAt||e.endsAt-e.startsAt>6*3600000||typeof e.title!=='string')throw Error('예약 형식 오류');return e;
}
export async function watchEvent(config,callbacks){
 const {H,D,auth,db}=await sdk(config);await auth.authStateReady();if(!auth.currentUser)await H.signInAnonymously(auth);
 const release=retain(D,db),off=[D.onValue(D.ref(db,'onAir/events/'+config.eventId),s=>callbacks.event(s.val()),callbacks.error),D.onValue(D.ref(db,'.info/serverTimeOffset'),s=>callbacks.offset(Number(s.val())||0),callbacks.error)];
 return ()=>{off.forEach(f=>f());release();};
}
export async function connectFirebase(config,callbacks){
 const {H,D,auth,db}=await sdk(config);await auth.authStateReady();if(!auth.currentUser)await H.signInAnonymously(auth);
 const uid=auth.currentUser.uid,base='onAir/rooms/'+config.eventId,session=crypto.randomUUID(),presence=D.ref(db,base+'/presence/'+uid+'/'+session);
 let dead=false;const unsub=[],state={uid,connected:false,muted:false,closed:false};
 const emit=()=>{if(!dead)callbacks.state({...state});};const fail=e=>{if(!dead)callbacks.error(e);};
 const watch=(ref,fn)=>unsub.push(D.onValue(ref,s=>{if(!dead)fn(s);},fail));const release=retain(D,db);
 watch(D.ref(db,'.info/serverTimeOffset'),s=>callbacks.offset(Number(s.val())||0));
 watch(D.ref(db,'.info/connected'),async s=>{
  state.connected=s.val()===true;emit();if(!state.connected)return;
  try{await D.onDisconnect(presence).remove();if(dead)return;await D.set(presence,{at:D.serverTimestamp()});if(dead)await D.remove(presence);}catch(e){fail(e);}
 });
 watch(D.query(D.ref(db,base+'/messages'),D.orderByChild('at'),D.limitToLast(100)),s=>callbacks.messages(messageRows(s)));
 watch(D.ref(db,base+'/presence'),s=>callbacks.count(Object.keys(s.val()||{}).length));
 watch(D.ref(db,base+'/closed'),s=>{state.closed=s.val()===true;emit();});
 watch(D.ref(db,base+'/blocks/'+uid),s=>{state.muted=s.val()===true;emit();});
 function close(){if(dead)return;dead=true;unsub.forEach(fn=>fn());D.remove(presence).catch(()=>{});release();}
 return {
  get ready(){return state.connected&&!dead;},close,
  async send(nickname,text){if(dead)throw Error('연결 종료');const id=D.push(D.ref(db,base+'/messages')).key;const message={uid,nickname,text,at:D.serverTimestamp()};await D.update(D.ref(db,base),{['messages/'+id]:message,['senders/'+uid]:{id,at:D.serverTimestamp()}});},
  async report(id,reason){const m=await D.get(D.ref(db,base+'/messages/'+id));if(!m.exists())throw Error('삭제된 메시지');const v=m.val();await D.set(D.ref(db,base+'/reports/'+id+'/'+uid),{reason,at:D.serverTimestamp(),nickname:v.nickname,text:v.text,author:v.uid});}
 };
}
