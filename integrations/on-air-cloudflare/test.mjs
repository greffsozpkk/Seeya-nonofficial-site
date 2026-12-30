import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {totp,verify,initialAuth,settings} from './auth.js';
import {randomUUID,createHash,createHmac} from 'node:crypto';
const require=createRequire(import.meta.url);
const wrangler=require.resolve('wrangler/package.json',{paths:['.','../push-test']});
const {Miniflare,convertV4MiniflareOptions}=createRequire(wrangler)('miniflare');
const {buildSync}=createRequire(wrangler)('esbuild');
const script=buildSync({entryPoints:['worker.js'],platform:'neutral',bundle:true,format:'esm',external:['cloudflare:workers'],write:false}).outputFiles[0].text;
const origin='https://seeya-fanpage.com',base='https://unit.test';
test('room permissions, schedule, moderation, data retention and reconnect',async t=>{
 const secret='GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
 const backups=Array.from({length:5},()=>randomUUID().replaceAll('-',''));
 const config={secret,id:randomUUID().replaceAll('-',''),backups:backups.map(x=>createHash('sha256').update(x).digest('hex'))};
 const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const mac=createHmac('sha1','12345678901234567890').update(counter).digest();
 const otp=String((mac.readUInt32BE(mac[19]&15)&0x7fffffff)%1000000).padStart(6,'0');
 const mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:"room",modules:true,script,compatibilityDate:'2026-10-01',
  bindings:{ADMIN_OTP:JSON.stringify({...config,backups:[]}),ADMIN_RECOVERY:JSON.stringify({id:config.id,backups:config.backups})},durableObjects:{CHAT_ROOM:{className:'ChatRoom',useSQLite:true}}}]}));
 t.after(()=>mf.dispose());
 const request=(path,site=origin)=>mf.dispatchFetch(base+path,{headers:{Origin:site,...(path==='/schedule'?{}:{Upgrade:'websocket'})}});
 assert.equal((await request('/schedule','https://other.example')).status,403);
 assert.equal((await request('/manage','http://127.0.0.1:8207')).status,403);
 const schedule=await request('/schedule');assert.equal(schedule.status,200,await schedule.clone().text());assert.equal((await schedule.json()).event,null);
 let req=0;
 async function socket(path,identity){
  const {webSocket:ws}=await request(path);
  const inbox=[],waiters=[];
  ws.addEventListener('message',e=>{const p=e.data==='pong'?{type:'pong'}:JSON.parse(e.data);inbox.push(p);waiters.slice().forEach(f=>f());});
  ws.addEventListener('close',e=>{inbox.push({type:'closed',code:e.code});waiters.slice().forEach(f=>f());});
  ws.accept();
  function next(type,id){
   return new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error('timeout '+type)),3000);
    function check(){
     const i=inbox.findIndex(p=>id?p.req===id:p.type===type);
     if(i<0)return;
     clearTimeout(timeout);waiters.splice(waiters.indexOf(check),1);resolve(inbox.splice(i,1)[0]);
    }
    waiters.push(check);check();
   });
  }
  if(identity)ws.send(JSON.stringify({type:'hello',...identity}));
  return {ws,next,call:(type,data={})=>{ws.send(JSON.stringify({type,...data,req:++req}));return next(null,req);}};
 }
 const closed=await socket('/socket');await closed.next('outside');
 const wrong=await socket('/manage',{token:randomUUID()});assert.equal((await wrong.next('closed')).code,4001);
 const login=await socket('/manage',{otp});
 const {ticket,until,now}=await login.next('welcome');
 assert.equal(until-now<=21600000,true);assert.equal(ticket.length,64);
 login.ws.close();
 const denied=async (input,code)=>assert.equal((await (await socket('/manage',input)).next('closed')).code,code);
 await denied({otp},4006);
 const recovery=backups[0],backup=await socket('/manage',{recovery});
 const old=(await backup.next('welcome')).ticket;
 assert.equal((await backup.call('logout')).type,'ack');
 await denied({recovery},4006);await denied({session:old},4007);
 const m=await socket('/manage',{session:ticket});assert.equal((await m.next('welcome')).until,until);
 for(let i=0;i<5;i++)await denied({recovery:'bad'},i===4?4005:4001);
 await denied({recovery:backups[1]},4005);
 assert.equal((await m.call('edit',{revision:0,command:{type:'start',minutes:120}})).type,'ack');
 const start=(await m.next('welcome')).event.startsAt;
 const client=randomUUID(),a=await socket('/socket',{client}),b=await socket('/socket',{client:randomUUID()});
 const me=await a.next('welcome');assert.equal(me.blocks,undefined);assert.equal(me.ticket,undefined);assert.equal(me.until,undefined);await b.next('welcome');
 a.ws.send('ping');await a.next('pong');
 const say=(text,nickname='봄날')=>a.call('chat',{start,text,nickname});
 assert.equal((await a.call('edit',{command:{type:'stop'}})).type,'error');
 assert.equal((await say('a','s.e.E yA')).code,'nickname');
 assert.equal((await say('a\nb\nc\nd')).code,'invalid');
 assert.equal((await say('a'.repeat(201))).code,'invalid');
 assert.equal((await say('사랑의 인사')).type,'ack');
 assert.equal((await say('추가')).code,'rate_limited');
 const {message}=await b.next('chat');
 assert.equal((await b.call('join',{start,nickname:'봄날'})).nickname,'봄날2');
 assert.equal((await b.call('report',{start,id:message.id,reason:'spam'})).type,'ack');await m.next('report');
 await m.call('block',{uid:me.uid,enabled:true});
 const again=await socket('/socket',{client});assert.equal((await again.next('welcome')).muted,true);
 await m.call('delete',{id:message.id});await again.next('delete');
 await m.call('lock',{closed:true});await b.next('lock');
 await m.call('edit',{revision:1,command:{type:'stop'}});const end=(await b.next('welcome')).event.endsAt;
 assert.equal((await m.next('welcome')).event.endsAt,end);
 const summary=await mf.dispatchFetch(base+'/summary?start='+start,{headers:{Origin:origin}});
 assert.equal(summary.status,200);assert.equal((await summary.json()).peak,2);
 await m.call('lock',{closed:false});
 assert.equal((await b.next('closed')).code,4004);
 const outside=await socket('/socket');await outside.next('outside');
 assert.equal((await m.call('clear',{end})).type,'ack');
 const empty=await m.next('welcome');assert.equal(empty.total,0);assert.deepEqual(empty.reports,{});
 const upcoming=Date.now()+550000;
 assert.equal((await m.call('edit',{revision:2,command:{type:'schedule',startsAt:upcoming,minutes:10}})).type,'ack');
 const room=await (await request('/schedule')).json();
 assert.equal(room.last.startsAt,start);
 const lobby=await socket('/socket',{client:randomUUID()});await lobby.next('welcome');
 assert.equal((await lobby.call('chat',{start:upcoming,nickname:'봄',text:'안녕하세요'})).type,'ack');
 // Only the active MEGA item is available, never an upcoming or expired one.
 const id=randomUUID(),link='https://mega.nz/file/'+'A'.repeat(8)+'#'+'b'.repeat(43);
 const item={id,channel:'MEGA · MP4',title:'test',duration:90,mega:true,link};
 const edit=(revision,command)=>m.call('edit',{revision,command});
 const media=(start)=>mf.dispatchFetch(base+'/media?id='+id+'&start='+start,{headers:{Origin:origin}});
 assert.equal((await edit(3,{type:'append',item:{...item,link:'https://example.com/'}})).type,'error');
 assert.equal((await edit(3,{type:'append',item})).type,'ack');
 assert.equal((await media(upcoming)).status,404);
 assert.ok(!(await (await request('/schedule')).text()).includes(link));
 assert.equal((await edit(4,{type:'start',minutes:30})).type,'ack');
 const current=(await (await request('/schedule')).json()).event;
 assert.equal((await media(current.startsAt)).status,404);
 assert.equal((await edit(5,{type:'play',id})).type,'ack');
 assert.equal((await media(upcoming)).status,404);
 const res=await media(current.startsAt);
 assert.equal(res.status,200);assert.match(res.headers.get('Cache-Control'),/no-store/);
 assert.equal((await res.json()).link,link);
 assert.ok(!(await (await request('/schedule')).text()).includes(link));
 assert.equal((await edit(6,{type:'stop'})).type,'ack');
 assert.equal((await media(current.startsAt)).status,404);
 assert.equal((await edit(7,{type:'remove',id})).type,'ack');
 for(const s of [a,b,again,m,lobby])s.ws.close();
});

test('RFC 6238 six digits, timed lockout and absolute session lifetime',async()=>{
 assert.equal(settings('bad'),null);
 assert.equal(await totp('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ',1),'287082');
 const state=initialAuth('test');
 for(let i=0;i<5;i++)verify(state,{},0);
 const proof={step:5,hash:'xyz'};
 assert.equal(verify(state,proof,599999).error,4005);
 const s=verify(state,proof,600000);
 assert.equal(s.until,22200000);
 assert.equal(verify(state,{resume:'xyz'},s.until-1).until,s.until);
 assert.equal(verify(state,{resume:'xyz'},s.until).error,4007);
});

test('independent recovery rotation keeps OTP and replay state, never falls back to old codes',()=>{
 const old={id:'a'.repeat(32),secret:'A'.repeat(32),backups:[1,2,3,4,5].map(i=>String(i).repeat(64))};
 const raw=JSON.stringify(old);
 const next={id:'b'.repeat(32),backups:[5,6,7,8,9].map(i=>String(i).repeat(64))};
 const cfg=settings(raw,JSON.stringify(next));
 assert.equal(cfg.secret,old.secret);
 assert.equal(cfg.id,old.id);
 assert.deepEqual(cfg.backups,next.backups);
 assert.deepEqual(settings(raw).backups,[]);
 assert.deepEqual(settings(raw,'invalid').backups,[]);
 const state=initialAuth(old.id);
 state.used=[0,old.id+'-0'];state.last=100;
 const proof={backup:cfg.recoveryId+'-0',hash:'temporary'};
 assert.ok(verify(state,proof,0).until);
 assert.equal(verify(state,proof,0).error,4006);
 assert.equal(verify(state,{step:100,hash:'x'},0).error,4006);
});
