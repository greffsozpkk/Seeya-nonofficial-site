import { DurableObject } from 'cloudflare:workers';
import {settings,initialAuth,proofFor,verify} from './auth.js';
import {roomUsage} from './usage.js';
import Core from '../../src/shared/on-air.js';
import defaults from '../../src/data/on-air-test.json';

const RESERVED = new Set(['남규리','김연지','이보람','씨야','seeya','관리자','운영자','admin','제작자']);
const BLOCKED = ['불법토토','대리입금문의','무료슬롯'];
const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const week = 7*86400000;
const send = (ws,obj) => { try { ws.send(JSON.stringify(obj)); } catch { /* already closed */ } };
const reject = (code,message,retryAfter) => { throw Object.assign(new Error(message),{code,retryAfter}); };
const isLocal = (url,env) => env.LOCAL_DEMO==='1' && ['127.0.0.1','localhost'].includes(url.hostname);
const open = ws => ws.readyState===1;

export default {
 async fetch(request,env){
  const url=new URL(request.url),origin=request.headers.get('Origin');
  const allowed=isLocal(url,env) ? /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/.test(origin) : origin==='https://seeya-fanpage.com';
  if(!allowed) return new Response('Forbidden',{status:403});
  if(request.method!=='GET'||!['/schedule','/socket','/manage','/summary','/media'].includes(url.pathname))return new Response(null,{status:404});
  if(!['/schedule','/summary','/media'].includes(url.pathname) && request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response(null,{status:426});
  const room=env.CHAT_ROOM.get(env.CHAT_ROOM.idFromName('seeya-on-air'));
  if(url.pathname==='/summary'){
   const start=url.searchParams.get('start');
   if(!/^\d{13}$/.test(start||''))return new Response(null,{status:400});
   const key=new Request(url.origin+'/summary?start='+start);
   const cache=isLocal(url,env)?null:caches.default;
   const cached=await cache?.match(key);
   if(cached)return cached;
   const result=await room.fetch(request);
   if(cache&&result.ok)await cache.put(key,result.clone()).catch(()=>{});
   return result;
  }
  return room.fetch(request);
 }
};

export class ChatRoom extends DurableObject {
 constructor(ctx,env){
  super(ctx,env);
  this.sql=ctx.storage.sql;
  this.sql.exec('CREATE TABLE IF NOT EXISTS room (id INTEGER PRIMARY KEY, data TEXT NOT NULL)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS chat (slot INTEGER PRIMARY KEY, seq INTEGER, data TEXT)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS nickname_holds (name TEXT PRIMARY KEY, uid TEXT UNIQUE, expires INTEGER NOT NULL)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS flags (id TEXT PRIMARY KEY, data TEXT)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS admin_auth (id INTEGER PRIMARY KEY, data TEXT NOT NULL)');
  this.config=settings(env.ADMIN_OTP,env.ADMIN_RECOVERY);
  const previous=JSON.parse(this.rows('SELECT data FROM admin_auth WHERE id=1')[0]?.data||'null');
  this.auth=previous&&previous.id===this.config?.id?previous:initialAuth(this.config?.id);
  this.state=JSON.parse(this.rows('SELECT data FROM room WHERE id=1')[0]?.data||'{"event":null}');
  const history=this.rows('SELECT seq,data FROM chat ORDER BY seq');
  this.total=history.at(-1)?.seq||0;
  this.messages=history.map(r=>r.data?JSON.parse(r.data):null);
  this.reports=Object.fromEntries(this.rows('SELECT * FROM flags').map(r=>[r.id,JSON.parse(r.data)]));
  this.blocks=new Set(this.state.blocks||[]);
  // Room bans survive new shows and the normal chat retention cleanup.
  this.bans=new Map(Object.entries(this.state.bans||{}));
  this.clients=new Map();this.deadlines=new Map();
  for(const ws of ctx.getWebSockets()){
   const c=ws.deserializeAttachment();
   if(c?.ready)this.clients.set(ws,c);
   else ws.close(4000,'reconnect');
  }
  this.prune();
  ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'));
 }
 rows(q,...args){return this.sql.exec(q,...args).toArray();}
 save(){
  this.state.blocks=[...this.blocks];
  this.state.bans=Object.fromEntries(this.bans);
  this.sql.exec('INSERT OR REPLACE INTO room VALUES(1,?)',JSON.stringify(this.state));
 }
 saveAuth(){
  this.sql.exec('INSERT OR REPLACE INTO admin_auth VALUES (1,?)',JSON.stringify(this.auth));
 }
 prune(){
  const now=Date.now();
  for(const [ws,c] of this.clients){
   if(!c.ready||c.role!=='admin'||(c.local&&this.env.LOCAL_DEMO==='1'))continue;
   if(this.config&&c.epoch===this.config.id&&this.auth.sessions.some(s=>s.hash===c.hash&&s.until>now))continue;
   this.clients.delete(ws);ws.close(4007,'expired');
  }
 }
 get event(){return this.state.event;}
 get live(){return this.event && Date.now()>=this.event.startsAt && Date.now()<this.event.endsAt;}
 get visible(){return this.messages.filter(Boolean);}
 get viewers(){return [...this.clients.values()].filter(c=>c.role==='viewer');}
 broadcast(packet,admins=false){
  this.prune();
  for(const [ws,c] of this.clients) if(c.ready&&(!admins||c.role==='admin'))send(ws,packet);
 }
 roster(){
  const entries=new Map();
  for(const c of this.viewers){
   if(!c.ready)continue;
   const row=entries.get(c.uid)||{uid:c.uid,names:[],tabs:0};
   if(c.nickname&&!row.names.includes(c.nickname))row.names.push(c.nickname);
   row.tabs++;entries.set(c.uid,row);
  }
  this.broadcast({type:'roster',people:[...entries.values()],bans:Object.fromEntries(this.bans)},true);
 }
 eject(uid,banned){
  for(const [ws,c] of this.clients){
   if(c.role!=='viewer'||c.uid!==uid)continue;
   this.clients.delete(ws);
   send(ws,{type:'ejected',banned});
   ws.close(banned?4011:4010,banned?'banned':'kicked');
  }
  this.presence();
 }
 presence(){
  const viewers=this.viewers.filter(c=>c.ready);
  const count=new Set(viewers.map(c=>c.uid)).size;
  if(this.live&&count>(this.state.peak||0)){this.state.peak=count;this.save();}
  this.broadcast({type:'online',count,tabs:viewers.length});this.roster();
 }
 snapshot(ws,c,ticket){
  const admin=c.role==='admin';
  send(ws,{type:'welcome',event:this.event,now:Date.now(),uid:c.uid,muted:this.blocks.has(c.uid),
   closed:!!this.state.closed,notice:this.state.notice||'',messages:admin||Core.inWindow(this.event,Date.now())?this.visible:[],
   ...(admin?{ticket,until:c.until,blocks:Object.fromEntries([...this.blocks].map(id=>[id,true])),reports:this.reports,total:this.total}:{})});
 }
 fetch(request){
  const url=new URL(request.url);
  const last=this.state.last&&Date.now()<this.state.last.endsAt+week?this.state.last:null;
  if(url.pathname==='/summary'){
   const start=Number(url.searchParams.get('start')),e=this.event?.startsAt===start?this.event:last;
   const found=e?.startsAt===start&&Date.now()>=e.endsAt&&Date.now()<e.endsAt+week;
   return Response.json({peak:found?(e===this.event?this.state.peak:this.state.lastPeak)||null:null},
    {status:found?200:404,headers:{'Cache-Control':found?'public, max-age=600':'no-store','Access-Control-Allow-Origin':request.headers.get('Origin')}});
  }
  if(url.pathname==='/media'){
   // Never send keys in the programme, chat, or broadcast history.
   const headers={'Cache-Control':'private, no-store','Access-Control-Allow-Origin':request.headers.get('Origin'),'Vary':'Origin'};
   const event=this.event,now=Date.now(),list=event?.playlist;
   if(list?.length){
    const pos=Core.position(event,list,now),item=list[pos.index];
    if(pos.phase==='live'&&item?.mega&&item.id===url.searchParams.get('id')&&String(event.startsAt)===url.searchParams.get('start')){
     const link=this.state.media?.[item.id];
     if(link)return Response.json({link},{headers});
    }
   }
   return new Response(null,{status:404,headers});
  }
  if(url.pathname==='/schedule')return Response.json({event:this.event,last,now:Date.now()},{headers:{
   'Cache-Control':'no-store','Access-Control-Allow-Origin':request.headers.get('Origin'),'Vary':'Origin'
  }});
  this.prune();
  const admin=url.pathname==='/manage';
  const [client,ws]=Object.values(new WebSocketPair());
  this.ctx.acceptWebSocket(ws);
  const full=admin?this.clients.size-this.viewers.length>=5:this.viewers.length>=300;
  if(full||(!admin&&!Core.inWindow(this.event,Date.now()))){
   send(ws,{type:full?'full':'outside',event:this.event,now:Date.now()});
   ws.close(full?4003:4004,'unavailable');
  }else{
   const c={role:admin?'admin':'viewer',local:isLocal(url,this.env),ready:false};
   ws.serializeAttachment(c); this.clients.set(ws,c);
   this.deadlines.set(ws,setTimeout(()=>{if(!c.ready)ws.close(4001,'timeout');},8000));
  }
  return new Response(null,{status:101,webSocket:client});
 }
 async hello(ws,c,p){
  let ticket;
  if(c.role==='admin'){
   if(!c.local){
    if(!this.config)return ws.close(4008,'unavailable');
    if(this.auth.locked>Date.now()&&typeof p.session!=='string')return ws.close(4005,'locked');
    const proof=await proofFor(this.config,p,Date.now());
    if(!open(ws)||!this.clients.has(ws))return;
    const session=verify(this.auth,proof,Date.now());
    if(!('resume' in proof)&&session.error!==4006)this.saveAuth();
    if(session.error)return ws.close(session.error,'denied');
    c.epoch=this.config.id;c.hash=session.hash;c.until=session.until;
    ticket=proof.ticket;
    this.prune();
   }
   c.uid='admin';
  }else{
   if(typeof p.client!=='string'||!/^[a-f0-9-]{36}$/.test(p.client))return ws.close(4001,'invalid');
   const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(p.client));
   if(!open(ws)||!this.clients.has(ws))return;
   c.uid=Array.from(new Uint8Array(hash).slice(0,16),x=>x.toString(16).padStart(2,'0')).join('');
  }
  clearTimeout(this.deadlines.get(ws));this.deadlines.delete(ws);
  if(c.role==='viewer'&&this.bans.has(c.uid)){
   this.clients.delete(ws);send(ws,{type:'ejected',banned:true});ws.close(4011,'banned');return;
  }
  c.ready=true;ws.serializeAttachment(c);
  this.snapshot(ws,c,ticket);this.presence();
 }
 name(c,raw){
  const base=raw.trim().normalize('NFC'),key=normalize(base);
  if(!key||Array.from(base).length>12||/[\p{Cc}\p{Cf}]/u.test(base)||RESERVED.has(key))
   reject('nickname','다른 닉네임을 입력해 주세요. 멤버명과 운영자 이름은 사용할 수 없습니다.');
  const taken=[...this.clients.values()].some(other=>other.ready&&other.uid!==c.uid&&other.nickname&&normalize(other.nickname)===key);
  const hold=this.rows('SELECT uid FROM nickname_holds WHERE name=? AND expires>?',key,Date.now())[0];
  if(taken||(hold&&hold.uid!==c.uid))
   reject(c.role==='admin'?'nickname':'nickname_taken','이미 사용 중인 닉네임이에요. 다른 이름을 입력해 주세요.');
  return base;
 }
 // A browser owns one name per broadcast. Active sockets retain it across hibernation.
 assignName(ws,c,nickname){
  if(c.nickname===nickname)return;
  this.sql.exec('DELETE FROM nickname_holds WHERE uid=?',c.uid);
  for(const [socket,peer] of this.clients){
   if(peer.uid!==c.uid||!peer.ready||(socket!==ws&&!peer.nickname))continue;
   peer.nickname=nickname;socket.serializeAttachment(peer);
   if(socket!==ws)send(socket,{type:'nickname',nickname});
  }
  this.roster();
 }
 holdName(c,now){
  if(!c.nickname||!Core.inWindow(this.event,now)||this.viewers.some(v=>v.uid===c.uid&&v.nickname))return;
  this.sql.exec('INSERT OR REPLACE INTO nickname_holds VALUES(?,?,?)',normalize(c.nickname),c.uid,Math.min(this.event.endsAt,now+300000));
 }
 chat(ws,c,p){
  const now=Date.now();
  const admin=c.role==='admin';
  if(!Core.inWindow(this.event,now)||p.start!==this.event.startsAt||(!admin&&(this.state.closed||this.blocks.has(c.uid))))
   reject('closed','현재 채팅에 참여할 수 없습니다.');
  if(p.type==='report'){
   const m=this.visible.find(v=>v.id===p.id),id=c.uid+'-'+p.id;
   if(!m||this.reports[id]||Object.keys(this.reports).length>=300||!['spam','abuse','privacy','other'].includes(p.reason)||now-c.reportAt<3000)
    reject('report','신고할 수 없습니다.');
   const r={...m,reason:p.reason};
   this.sql.exec('INSERT INTO flags VALUES(?,?)',id,JSON.stringify(r));
   this.reports[id]=r;c.reportAt=now;ws.serializeAttachment(c);
   this.broadcast({type:'report',id,report:r},true);return;
  }
  if(typeof p.nickname!=='string')reject('nickname','닉네임을 확인해 주세요.');
  // Chat cannot rename a viewer, including from an older tab with stale input.
  const existing=admin?null:c.nickname||this.viewers.find(v=>v.uid===c.uid&&v.nickname)?.nickname;
  const rename=p.type==='join'&&p.rename!==false;
  const nickname=existing&&!rename?existing:this.name(c,p.nickname);
  if(p.type==='join'){this.assignName(ws,c,nickname);return nickname;}
  if(p.type!=='chat'||typeof p.text!=='string')reject('invalid','메시지를 확인해 주세요.');
  const text=p.text.replace(/\r\n?/g,'\n').trim(),error=Core.messageError(nickname,text);
  if(error||text.split('\n').length>3)reject('invalid',error||'메시지는 세 줄까지 입력해 주세요.');
  if(BLOCKED.some(w=>normalize(text).includes(w)))reject('blocked_word','사용할 수 없는 문구가 있습니다.');
  // Keep the limiter across reconnects and tabs while the previous messages are in the ring.
  const recent=this.visible.filter(m=>m.uid===c.uid&&now-m.at<30000);
  const wait=Math.max(0,(c.last||0)+3000-now,(recent.at(-1)?.at||0)+3000-now);
  if(wait)reject('rate_limited','3초 후에 다시 보내 주세요.',Math.ceil(wait/1000));
  if(recent.some(m=>m.text===text))reject('duplicate','같은 메시지는 30초 후에 보내 주세요.');
  if(this.total>=defaults.chatLimit)reject('limit','이번 방송의 채팅 한도에 도달했습니다.');
  // Only the authenticated connection can confer the badge, never the message payload.
  const m={id:crypto.randomUUID(),uid:c.uid,nickname,text,at:now,...(admin?{admin:true}:{})};
  // One bounded row per message. Persist before acknowledging, including across hibernation.
  const seq=this.total+1;
  this.sql.exec('INSERT INTO chat VALUES(?,?,?) ON CONFLICT(slot) DO UPDATE SET seq=excluded.seq,data=excluded.data',seq%100,seq,JSON.stringify(m));
  const evicted=this.messages.length===100?this.messages[0]?.id:null;
  this.total=seq;this.messages.push(m);this.messages=this.messages.slice(-100);
  if(admin)c.nickname=nickname;
  else if(c.nickname!==nickname)this.assignName(ws,c,nickname);
  c.last=now;ws.serializeAttachment(c);
  this.broadcast({type:'chat',message:m,total:this.total,evicted});return nickname;
 }
 resetChat(resetSettings){
  this.sql.exec('DELETE FROM nickname_holds');
  this.sql.exec('DELETE FROM chat');this.sql.exec('DELETE FROM flags');
  this.total=0;this.messages=[];this.reports={};
  if(resetSettings){
   this.blocks.clear();this.state.closed=false;this.state.notice='';
   for(const [ws,c] of this.clients){delete c.last;delete c.reportAt;delete c.nickname;ws.serializeAttachment(c);}
  }
 }
 sync(){
  this.prune();
  for(const [ws,c] of this.clients)if(c.ready){
   this.snapshot(ws,c);
   if(c.role==='viewer'&&!Core.inWindow(this.event,Date.now()))ws.close(4004,'outside');
  }
  this.presence();
 }
 async alarm(){
  const now=Date.now(),end=this.event?.endsAt;
  if(!end)return;
  // Include viewers already connected when the show begins.
  if(this.live)this.presence();
  if(now>=end+week){
   this.resetChat(true);this.save();this.sync();return;
  }
  if(now>=end){
   this.sql.exec('DELETE FROM nickname_holds');
   for(const [ws,c] of this.clients)if(c.role==='viewer')ws.close(4004,'ended');
   await this.ctx.storage.setAlarm(end+week);
  }else await this.ctx.storage.setAlarm(now<this.event.startsAt?this.event.startsAt:end);
 }
 async manage(p){
  switch(p.type){
   case 'edit':{
    if(p.revision!==(this.event?.revision||0))reject('revision','다른 관리자가 먼저 변경했습니다. 다시 확인하세요.');
    const command=p.command;
    const media=new Map(Object.entries(this.state.media||{}));
    if(command?.type==='append'||command?.type==='append-play'){
     const {id,title,channel,duration,videoId,mega}=command.item||{};
     if(typeof id!=='string'||typeof channel!=='string'||channel.length>100)reject('edit','영상 정보를 확인하세요.');
     if(mega===true){
      const link=Core.megaFile(command.item.link);
      if(!link||videoId!==undefined)reject('edit','MEGA 파일 주소를 확인하세요.');
      media.set(id,link);
      command.item={id,title,channel,duration,mega:true};
     }else command.item={id,title,channel,duration,videoId};
    }
    let next;
    try{next=Core.editEvent(this.event,command,Date.now(),defaults);}
    catch(e){reject('edit',e.message);}
    if(next.endsAt>Date.now()+366*86400000)reject('invalid','1년 이내에 예약해 주세요.');
    const reset=['start','schedule'].includes(p.command.type),previousEnd=this.event?.endsAt;
    this.ctx.storage.transactionSync(()=>{
     if(reset){
      if(this.event&&this.event.endsAt<=Date.now()&&this.event.endsAt+week>Date.now()){
       this.state.last=this.event;this.state.lastPeak=this.state.peak||null;
      }
      this.state.peak=0;this.resetChat(true);
     }
     this.state.media=Object.fromEntries(next.playlist.filter(v=>v.mega).map(v=>[v.id,media.get(v.id)]));
     this.state.event=next;this.save();
    });
    if(reset||previousEnd!==next.endsAt){
     await this.ctx.storage.setAlarm(next.startsAt>Date.now()?next.startsAt:next.endsAt);
    }
    if(reset||!Core.inWindow(next,Date.now()))this.sync();
    else this.broadcast({type:'schedule',event:next,now:Date.now()});
    break;
   }
   case 'clear':
    if(!this.event||p.end!==this.event.endsAt||Date.now()<p.end)reject('live','방송이 끝난 뒤 삭제할 수 있습니다.');
    this.resetChat(false);this.sync();break;
   case 'lock':
    this.state.closed=!!p.closed;this.save();this.broadcast({type:'lock',closed:this.state.closed});break;
   case 'notice':{
    const text=p.text.trim();
    if(Array.from(text).length>200)reject('invalid','공지는 200자 이내로 작성하세요.');
    this.state.notice=text;this.save();this.broadcast({type:'notice',text});break;
   }
   case 'delete':{
    const idx=this.messages.findIndex(m=>m?.id===p.id);
    if(idx<0)reject('gone','이미 사라진 메시지입니다.');
    this.sql.exec("UPDATE chat SET data=NULL WHERE json_extract(data,'$.id')=?",p.id);
    this.messages[idx]=null;
    this.broadcast({type:'delete',id:p.id});break;
   }
   case 'kick':case 'ban':{
    if(p.type==='ban'&&p.enabled===false){
     if(!this.bans.delete(p.uid))reject('gone','이미 해제된 브라우저예요.');
     this.save();this.roster();break;
    }
    const c=this.viewers.find(v=>v.ready&&v.uid===p.uid);
    if(!c||this.event?.startsAt!==p.start)reject('gone','접속자 목록을 다시 확인해 주세요.');
    if(p.type==='ban'){
     this.bans.set(c.uid,c.nickname||'시청자');this.save();
    }
    this.eject(c.uid,p.type==='ban');break;
   }
   case 'block':
    if(p.uid==='admin')reject('invalid','관리자는 차단할 수 없습니다.');
    if(p.enabled && (this.visible.some(m=>m.uid===p.uid)||this.viewers.some(c=>c.ready&&c.uid===p.uid)))this.blocks.add(p.uid);
    else if(!p.enabled)this.blocks.delete(p.uid);
    else reject('gone','참여자를 찾을 수 없습니다.');
    this.save();
    for(const [ws,c] of this.clients)if(c.uid===p.uid||c.role==='admin')send(ws,{type:'block',uid:p.uid,enabled:!!p.enabled});
    break;
   default: reject('invalid','지원하지 않는 작업입니다.');
  }
 }
 async webSocketMessage(ws,raw){
  this.prune();
  if(!this.clients.has(ws))return;
  const c=this.clients.get(ws);
  if(!c||typeof raw!=='string'||raw.length>4096)return ws.close(4002,'invalid');
  let p;
  try{
   p=JSON.parse(raw);
   if(!c.ready){
    if(c.pending||p.type!=='hello')return ws.close(4001,'unauthorized');
    c.pending=true;
    return await this.hello(ws,c,p);
   }
   if(!Number.isSafeInteger(p.req))return ws.close(4002,'invalid');
   let nickname;
   // Only an admitted viewer can prepare the single next slot, in its last 25 seconds.
   if(c.role==='viewer'&&p.type==='prepare'){
    const e=this.event,list=e?.playlist,now=Date.now();
    if(!list?.length||p.start!==e.startsAt)reject('slot','편성이 바뀌었어요.');
    const pos=Core.position(e,list,now),next=list[pos.next];
    if(pos.phase!=='live'||pos.next==null||!next?.mega||p.id!==next.id||
       p.at!==pos.slotEnd||pos.slotEnd-now>25000||!this.state.media?.[next.id])reject('slot','다음 영상 준비 시간이 아니에요.');
    send(ws,{type:'ack',req:p.req,link:this.state.media[next.id]});return;
   }
   if(p.type==='usage'){
    if(c.role!=='admin')reject('forbidden','관리자만 확인할 수 있습니다.');
    const usage=await roomUsage(this);
    this.prune();
    if(this.clients.get(ws)===c)send(ws,{type:'ack',req:p.req,usage});
    return;
   }
   if(c.role==='admin'&&p.type==='logout'){
    this.auth.sessions=this.auth.sessions.filter(s=>s.hash!==c.hash);
    if(!c.local)this.saveAuth();
    send(ws,{type:'ack',req:p.req});this.prune();return;
   }
   if(c.role==='admin'&&p.type!=='chat')await this.manage(p);
   else nickname=this.chat(ws,c,p);
   send(ws,{type:'ack',req:p.req,nickname});
  }catch(e){
   send(ws,{type:'error',req:p?.req,code:e.code||'invalid',message:e.code?e.message:'요청을 처리할 수 없습니다.',retryAfter:e.retryAfter});
  }
 }
 webSocketClose(ws){
  clearTimeout(this.deadlines.get(ws));this.deadlines.delete(ws);
  const c=this.clients.get(ws);this.clients.delete(ws);
  try{ws.close(1000);}catch{}
  if(c?.ready&&c.role==='viewer'){this.holdName(c,Date.now());this.presence();}
 }
 webSocketError(ws){this.webSocketClose(ws);}
}
