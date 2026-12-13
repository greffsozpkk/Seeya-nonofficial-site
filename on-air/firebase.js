// The viewer and admin use separate authentication sessions. No SDK/network in preview mode.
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
async function sdk(config,administrator=false){
 databaseUrl(config);
 if(!libs)libs=await Promise.all(['app','auth','database'].map(name=>import('https://www.gstatic.com/firebasejs/13.4.0/firebase-'+name+'.js')));
 const [A,H,D]=libs,name=administrator?'seeya-on-air-admin':'seeya-on-air-test';
 const existing=A.getApps().find(a=>a.name===name),app=existing||A.initializeApp(config.firebase,name);
 const auth=administrator&&!existing?H.initializeAuth(app,{persistence:H.inMemoryPersistence}):H.getAuth(app);
 return {H,D,auth,db:D.getDatabase(app)};
}
export async function loadEvent(config){
 if(!/^[a-zA-Z0-9_-]{1,80}$/.test(config.eventId))throw Error('단관 ID를 확인해 주세요.');
 const response=await fetch(databaseUrl(config)+'/onAir/events/'+config.eventId+'.json',{cache:'no-store',signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('예약 조회 실패');const e=await response.json();
 if(!e)return null;if(!Number.isFinite(e.startsAt)||!Number.isFinite(e.endsAt)||e.endsAt<=e.startsAt||e.endsAt-e.startsAt>6*3600000||typeof e.title!=='string')throw Error('예약 형식 오류');return e;
}
export async function loginAdmin(config,email,password){
 const {H,auth}=await sdk(config,true);
 try{await H.signInWithEmailAndPassword(auth,email,password);return null;}
 catch(e){
  if(e.code!=='auth/multi-factor-auth-required')throw e;
  return otpChallenge(H,H.getMultiFactorResolver(auth,e));
 }
}
export function otpChallenge(H,resolver){
 const generator=H.TotpMultiFactorGenerator;
 const factors=resolver.hints.filter(f=>f.factorId===generator.FACTOR_ID);
 if(!factors.length)throw Error('등록된 인증 앱이 없습니다. 관리자 계정의 인증 설정을 확인하세요.');
 return {labels:factors.map((f,i)=>f.displayName||'인증 앱 '+(i+1)),async confirm(code,index){
  if(!factors[index]||!/^\d{6}$/.test(code))throw Error('인증 앱의 숫자 6자리를 입력하세요.');
  await resolver.resolveSignIn(generator.assertionForSignIn(factors[index].uid,code));
 }};
}
export async function verifyAdminEmail(config,send){
 const {H,auth}=await sdk(config,true),user=auth.currentUser;
 if(!user)throw Error('다시 로그인하세요.');
 if(send){auth.languageCode='ko';await H.sendEmailVerification(user);return;}
 await H.reload(user);
 await user.getIdToken(true);
}
export async function enrollAdmin(config){
 const {H,auth}=await sdk(config,true),user=auth.currentUser;
 if(!user?.emailVerified)throw Error('이메일 인증이 필요합니다.');
 const multi=H.multiFactor(user),generator=H.TotpMultiFactorGenerator;
 const secret=await generator.generateSecret(await multi.getSession());
 return {key:secret.secretKey,uri:secret.generateQrCodeUrl(user.email,'SEEYA ON AIR'),async confirm(code){
  await multi.enroll(generator.assertionForEnrollment(secret,code),'SEEYA ON AIR');
  // Enrollment alone is not proof of an MFA sign-in.
  await H.signOut(auth);
 }};
}
export function adminStage(token,allowed,enrolled){
 if(!allowed)return 'access';
 if(token.signInProvider!=='password')return 'login';
 if(token.claims.email_verified!==true)return 'verify';
 if(token.signInSecondFactor==='totp')return 'ready';
 return enrolled?'login':'enroll';
}
export async function logoutAdmin(config){const {H,auth}=await sdk(config,true);await H.signOut(auth);}
export async function watchEvent(config,callbacks){
 const {D,db}=await sdk(config);if(!callbacks.active())return ()=>{};
 const release=retain(D,db),off=[D.onValue(D.ref(db,'onAir/events/'+config.eventId),s=>callbacks.event(s.val()),callbacks.error),D.onValue(D.ref(db,'.info/serverTimeOffset'),s=>callbacks.offset(Number(s.val())||0),callbacks.error)];
 return ()=>{off.forEach(f=>f());release();};
}
export async function connectFirebase(config,callbacks){
 const {H,D,auth,db}=await sdk(config);await auth.authStateReady();if(!auth.currentUser)await H.signInAnonymously(auth);
 if(!callbacks.active())return {close(){}};
 const uid=auth.currentUser.uid,base='onAir/rooms/'+config.eventId,session=crypto.randomUUID(),presence=D.ref(db,base+'/presence/'+uid+'/'+session);
 // Old rules allow paired message + sender writes only. Detect support before sending,
 // without submitting a message twice or treating a rejected write as successful.
 const countPath='counts/'+callbacks.start+'/'+uid;
 let counted=false;
 if(callbacks.active()){
  try{await D.get(D.ref(db,base+'/'+countPath));counted=true;}
  catch(e){if(!/permission[ _-]?denied/i.test(String(e?.code||'')+' '+e?.message))throw e;}
 }
 if(!callbacks.active())return {close(){}};
 callbacks.interval(counted?window.SeeyaOnAir.sendInterval:5000);
 let dead=false;const unsub=[],state={uid,connected:false,muted:false,closed:false,admin:false,blocked:[]};
 const emit=()=>{if(!dead)callbacks.state({...state});};const fail=e=>{if(!dead)callbacks.error(e);};
 const watch=(ref,fn)=>unsub.push(D.onValue(ref,s=>{if(!dead)fn(s);},fail));const release=retain(D,db);
 watch(D.ref(db,'.info/serverTimeOffset'),s=>callbacks.offset(Number(s.val())||0));
 watch(D.ref(db,'.info/connected'),async s=>{
  state.connected=s.val()===true;emit();if(!state.connected)return;
  try{await D.onDisconnect(presence).remove();if(dead)return;await D.set(presence,{at:D.serverTimestamp()});if(dead)await D.remove(presence);}catch(e){fail(e);}
 });
 watch(D.query(D.ref(db,base+'/messages'),D.orderByChild('at'),D.startAt(callbacks.start),D.limitToLast(100)),s=>callbacks.messages(messageRows(s)));
 watch(D.ref(db,base+'/presence'),s=>callbacks.count(Object.keys(s.val()||{}).length));
 watch(D.ref(db,base+'/closed'),s=>{state.closed=s.val()===true;emit();});
 watch(D.ref(db,base+'/blocks/'+uid),s=>{state.muted=s.val()===true;emit();});
 function close(){if(dead)return;dead=true;unsub.forEach(fn=>fn());D.remove(presence).catch(()=>{});release();}
 return {
  get ready(){return state.connected&&!dead;},close,
  async send(nickname,text){if(dead)throw Error('연결 종료');const id=D.push(D.ref(db,base+'/messages')).key;const message={uid,nickname,text,at:D.serverTimestamp()};const changes={['messages/'+id]:message,['senders/'+uid]:{id,at:D.serverTimestamp()}};
   if(counted)changes[countPath]=D.increment(1);
   await D.update(D.ref(db,base),changes);},
  async report(id,reason){const m=await D.get(D.ref(db,base+'/messages/'+id));if(!m.exists())throw Error('삭제된 메시지');const v=m.val();await D.set(D.ref(db,base+'/reports/'+id+'/'+uid),{reason,at:D.serverTimestamp(),nickname:v.nickname,text:v.text,author:v.uid});},
  remove:id=>D.remove(D.ref(db,base+'/messages/'+id)),
  block:(user,value)=>D.set(D.ref(db,base+'/blocks/'+user),value),
  setClosed:value=>D.set(D.ref(db,base+'/closed'),value)
 };
}
export async function openManager(config,callbacks){
 const {H,D,auth,db}=await sdk(config,true);await auth.authStateReady();
 const user=auth.currentUser;
 if(!user)return {authorized:false,stage:'login'};
 const token=await user.getIdTokenResult();
 const release=retain(D,db),base='onAir/rooms/'+config.eventId,off=[];
 const permitted=(await D.get(D.ref(db,'onAir/admins/'+user.uid)).catch(e=>{release();throw e;})).val()===true;
 const stage=adminStage(token,permitted,H.multiFactor(user).enrolledFactors.length>0);
 if(stage!=='ready'){release();return {authorized:false,stage,uid:user.uid,email:user.email};}
 const watch=(path,fn)=>off.push(D.onValue(D.ref(db,path),s=>fn(s.val()),callbacks.error));
 watch('onAir/admins/'+user.uid,v=>{if(v!==true)callbacks.revoked();});
 let uncount=null,countStart=null;
 watch('onAir/events/'+config.eventId,v=>{
  callbacks.event(v);
  if(countStart===v?.startsAt)return;
  uncount?.();countStart=v?.startsAt;callbacks.counts({});
  if(countStart)uncount=D.onValue(D.ref(db,base+'/counts/'+countStart),s=>callbacks.counts(s.val()||{}),()=>callbacks.counts(null));
 });
 watch(base+'/presence',v=>callbacks.presence(v||{}));
 watch('.info/serverTimeOffset',v=>callbacks.offset(Number(v)||0));
 watch(base+'/closed',v=>callbacks.closed(v===true));watch(base+'/blocks',v=>callbacks.blocks(v||{}));
 watch(base+'/reports',v=>callbacks.reports(v||{}));
 off.push(D.onValue(D.query(D.ref(db,base+'/messages'),D.orderByChild('at'),D.limitToLast(100)),s=>callbacks.messages(messageRows(s)),callbacks.error));
 let dead=false;
 return {authorized:true,uid:user.uid,email:user.email,
  async edit(command,expected,time){
   let conflict=false;
   const result=await D.runTransaction(D.ref(db,'onAir/events/'+config.eventId),current=>{
    if((Number(current?.revision)||0)!==expected){conflict=true;return;}
    return window.SeeyaOnAir.editEvent(current,command,time,config);
   },{applyLocally:false});
   if(!result.committed)throw Error(conflict?'다른 관리 화면에서 변경되었습니다. 최신 목록을 확인하고 다시 시도해 주세요.':'저장하지 못했습니다.');
  },
  close(){if(dead)return;dead=true;uncount?.();off.forEach(f=>f());release();},
  async clearChat(endsAt){
   if(dead)throw Error('관리 연결이 종료되었습니다.');
   await D.update(D.ref(db,base),{messages:null,senders:null,counts:null,reports:null,clearedAt:endsAt});
  },
  remove:id=>D.remove(D.ref(db,base+'/messages/'+id)),block:(uid,value)=>D.set(D.ref(db,base+'/blocks/'+uid),value),setClosed:value=>D.set(D.ref(db,base+'/closed'),value)
 };
}
