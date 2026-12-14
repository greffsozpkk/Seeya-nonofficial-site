const bytes=new TextEncoder();
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const sixHours=6*60*60*1000;

// The original ADMIN_OTP binding also contained hashes. Never fall back to them:
// a missing or invalid recovery binding must not reactivate retired codes.
export function recoverySettings(raw){
 try{
  const r=JSON.parse(raw);
  if(/^[a-f0-9]{32}$/.test(r.id)&&Array.isArray(r.backups)&&r.backups.length===5&&
    new Set(r.backups).size===5&&r.backups.every(b=>/^[a-f0-9]{64}$/.test(b)))return r;
 }catch{}
 return null;
}
export function settings(raw,recovery){
 try{
  const {id,secret}=JSON.parse(raw);
  if(/^[a-f0-9]{32}$/.test(id)&&/^[A-Z2-7]{32}$/.test(secret)){
   const kit=recoverySettings(recovery);
   return {id,secret,backups:kit?.backups||[],recoveryId:kit?.id};
  }
 }catch{}
 return null;
}
async function digest(value){
 const result=await crypto.subtle.digest('SHA-256',bytes.encode(value));
 return [...new Uint8Array(result)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
function decode(secret){
 const key=new Uint8Array(20);
 let acc=0,bits=0,i=0;
 for(const ch of secret){
  acc=(acc<<5)|alphabet.indexOf(ch);bits+=5;
  if(bits>=8){bits-=8;key[i++]=(acc>>>bits)&255;}
 }
 return key;
}
export async function totp(secret,step){
 const key=await crypto.subtle.importKey('raw',decode(secret),{name:'HMAC',hash:'SHA-1'},false,['sign']);
 const counter=new DataView(new ArrayBuffer(8));
 counter.setBigUint64(0,BigInt(step));
 const mac=new DataView(await crypto.subtle.sign('HMAC',key,counter));
 const value=mac.getUint32(mac.getUint8(19)&15)&0x7fffffff;
 return String(value%1000000).padStart(6,'0');
}
// Do all asynchronous work before the serialized read/check/write in the room.
export async function proofFor(config,p,now){
 if(typeof p.session==='string')return {resume:/^[a-f0-9]{64}$/.test(p.session)?await digest(p.session):''};
 const proof={};
 if(typeof p.otp==='string'&&/^[0-9]{6}$/.test(p.otp)){
  const step=Math.floor(now/30000);
  for(const n of [step-1,step,step+1]){
   const code=await totp(config.secret,n);
   if(crypto.subtle.timingSafeEqual(bytes.encode(p.otp),bytes.encode(code)))proof.step=n;
  }
 }else if(typeof p.recovery==='string'){
  const code=p.recovery.replace(/[\s-]/g,'').toLowerCase();
  if(/^[0-9a-f]{32}$/.test(code)){
   const i=config.backups.indexOf(await digest(code));
   if(i>=0)proof.backup=config.recoveryId+'-'+i;
  }
 }
 if(proof.step!==undefined||proof.backup!==undefined){
  proof.ticket=[...crypto.getRandomValues(new Uint8Array(32))].map(n=>n.toString(16).padStart(2,'0')).join('');
  proof.hash=await digest(proof.ticket);
 }
 return proof;
}
export function initialAuth(id){
 return {id,used:[],last:-1,failures:0,locked:0,sessions:[]};
}
export function verify(state,proof,now){
 state.sessions=state.sessions.filter(s=>s.until>now);
 if('resume' in proof)return state.sessions.find(s=>s.hash===proof.resume)||{error:4007};
 if(state.locked>now)return {error:4005};
 if(proof.step!==undefined&&proof.step<=state.last)return {error:4006};
 if(proof.backup!==undefined&&state.used.includes(proof.backup))return {error:4006};
 if(!proof.hash){
  if(++state.failures>=5){state.failures=0;state.locked=now+600000;return {error:4005};}
  return {error:4001};
 }
 state.locked=state.failures=0;
 if(proof.step!==undefined)state.last=proof.step;
 if(proof.backup!==undefined)state.used=state.used.slice(-49).concat(proof.backup);
 const session={hash:proof.hash,until:now+sixHours};
 state.sessions=state.sessions.slice(-4).concat(session);
 return session;
}
