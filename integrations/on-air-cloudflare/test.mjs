import {readUsage,roomUsage} from './usage.js';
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
  outboundService:async request=>{
   if(request.url!=='https://api.cloudflare.com/client/v4/graphql'||request.headers.get('Authorization')!=='Bearer test-only')
    return new Response(null,{status:403});
   return Response.json({data:{viewer:{accounts:[{
    todayWorkers:[{sum:{requests:105}}],todayRequests:[],todayMetrics:[],
    showWorkers:[{sum:{requests:7}}],showRequests:[],showMetrics:[]
   }]}}});
  },
  bindings:{CF_ACCOUNT_ID:'a'.repeat(32),CF_CHAT_NAMESPACE:'b'.repeat(32),CF_ANALYTICS_TOKEN:'test-only',ADMIN_OTP:JSON.stringify({...config,backups:[]}),ADMIN_RECOVERY:JSON.stringify({id:config.id,backups:config.backups})},durableObjects:{CHAT_ROOM:{className:'ChatRoom',useSQLite:true}}}]}));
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
 const me=await a.next('welcome');assert.equal(me.bans,undefined);assert.equal(me.people,undefined);assert.equal(me.blocks,undefined);assert.equal(me.ticket,undefined);assert.equal(me.until,undefined);await b.next('welcome');
 a.ws.send('ping');await a.next('pong');
 assert.equal((await a.call('usage')).code,'forbidden');
 const usage=(await m.call('usage')).usage;
 assert.equal(usage.today.workers,105);
 assert.equal(JSON.stringify(usage).includes('test-only'),false);
 const say=(text,nickname='봄날')=>a.call('chat',{start,text,nickname});
 assert.equal((await a.call('edit',{command:{type:'stop'}})).type,'error');
 assert.equal((await say('a','s.e.E yA')).code,'nickname');
 assert.equal((await say('a\nb\nc\nd')).code,'invalid');
 assert.equal((await say('a'.repeat(201))).code,'invalid');
 assert.equal((await a.call('chat',{start,nickname:'봄날',text:'사랑의 인사',admin:true,uid:'admin'})).type,'ack');
 assert.equal((await say('추가')).code,'rate_limited');
 const {message}=await b.next('chat');
 assert.equal(message.admin,undefined);assert.equal(message.uid,me.uid);
 assert.equal((await b.call('join',{start,nickname:'봄날'})).nickname,'봄날2');
 assert.equal((await b.call('report',{start,id:message.id,reason:'spam'})).type,'ack');await m.next('report');
 await m.call('block',{uid:me.uid,enabled:true});
 const again=await socket('/socket',{client});assert.equal((await again.next('welcome')).muted,true);
 await m.call('delete',{id:message.id});await again.next('delete');await b.next('delete');
 await m.call('lock',{closed:true});await b.next('lock');
 const announce=(text,extra={})=>m.call('chat',{start,nickname:'씨야지기',text,...extra});
 assert.equal((await b.call('chat',{start,nickname:'팬',admin:true,text:'잠금 테스트'})).code,'closed');
 assert.equal((await announce('이전 방송',{start:start-1})).code,'closed');
 assert.equal((await announce(' '.repeat(10))).code,'invalid');
 assert.equal((await announce('x'.repeat(201))).code,'invalid');
 assert.equal((await announce('닉네임 중복',{nickname:'봄날'})).code,'nickname');
 assert.equal((await announce('관리 안내')).type,'ack');
 const official=await b.next('chat');
 assert.equal(official.total,2);assert.equal(official.message.admin,true);
 assert.equal(official.message.nickname,'씨야지기');assert.equal(official.message.uid,'admin');
 assert.equal((await announce('연속 메시지')).code,'rate_limited');
 assert.equal((await m.call('block',{uid:'admin',enabled:true})).code,'invalid');
 const reconnect=await socket('/socket',{client});
 assert.equal((await reconnect.next('welcome')).messages.at(-1).admin,true);
 await m.call('delete',{id:official.message.id});
 assert.equal((await b.next('delete')).id,official.message.id);
 await m.call('edit',{revision:1,command:{type:'stop'}});const end=(await b.next('welcome')).event.endsAt;
 assert.equal((await m.next('welcome')).event.endsAt,end);
 assert.equal((await announce('종료 후')).code,'closed');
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
 const testClient=randomUUID();
 const guest=await socket('/socket',{client:testClient}),tab=await socket('/socket',{client:testClient});
 const person=await guest.next('welcome');await tab.next('welcome');
 assert.equal((await guest.call('ban',{uid:person.uid,enabled:true,start:current.startsAt})).type,'error');
 assert.equal((await guest.call('prepare',{id,start:current.startsAt,at:current.startsAt+1000})).type,'error');
 assert.equal((await m.call('ban',{uid:person.uid,enabled:true,start:current.startsAt})).type,'ack');
 for(const conn of [guest,tab])assert.equal((await conn.next('ejected')).banned,true);
 assert.equal((await edit(5,{type:'play',id})).type,'ack');
 assert.equal((await media(upcoming)).status,404);
 const res=await media(current.startsAt);
 assert.equal(res.status,200);assert.match(res.headers.get('Cache-Control'),/no-store/);
 assert.equal((await res.json()).link,link);
 assert.ok(!(await (await request('/schedule')).text()).includes(link));
 const playing=(await (await request('/schedule')).json()).event;
 for(const title of [' ','x'.repeat(201),null,'a\nb'])assert.equal((await edit(6,{type:'rename',id,title})).type,'error');
 assert.equal((await edit(6,{type:'rename',id:'unknown',title:'수정'})).type,'error');
 assert.equal((await edit(6,{type:'rename',id,title:'  새 영상 제목  '})).type,'ack');
 const changed=(await (await request('/schedule')).json()).event;
 assert.deepEqual(changed,{...playing,revision:7,playlist:playing.playlist.map(v=>v.id===id?{...v,title:'새 영상 제목'}:v)});
 assert.equal((await (await media(current.startsAt)).json()).link,link);
 assert.equal((await edit(6,{type:'rename',id,title:'다른 편집'})).type,'error');
 assert.equal((await edit(7,{type:'stop'})).type,'ack');
 assert.equal((await media(current.startsAt)).status,404);
 const short={id:randomUUID(),duration:19,channel:'YouTube',videoId:'abcdefghijk',title:'short'};
 assert.equal((await edit(8,{type:'append',item:short})).type,'ack');
 assert.equal((await edit(9,{type:'reorder',id,to:0})).type,'ack');
 assert.equal((await edit(10,{type:'reorder',id:short.id,to:0})).type,'ack');
 assert.equal((await edit(11,{type:'start',minutes:30})).type,'ack');
 const fresh=(await (await request('/schedule')).json()).event;
 const blocked=await socket('/socket',{client:testClient});
 assert.equal((await blocked.next('ejected')).banned,true);
 assert.equal((await m.call('ban',{uid:person.uid,enabled:false})).type,'ack');
 const restored=await socket('/socket',{client:testClient});await restored.next('welcome');
 const prep={id,start:fresh.startsAt,at:fresh.startsAt+19000};
 assert.equal((await restored.call('prepare',{...prep,at:prep.at+1})).type,'error');
 assert.equal((await restored.call('prepare',prep)).link,link);
 assert.equal((await media(fresh.startsAt)).status,404);
 assert.equal((await edit(12,{type:'remove',id})).type,'ack');
 assert.equal((await restored.call('prepare',prep)).type,'error');
 restored.ws.close();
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

test('analytics separates account day and programme, redacts failures and shares lookups',async()=>{
 const env={CF_ACCOUNT_ID:'1'.repeat(32),CF_CHAT_NAMESPACE:'2'.repeat(32),CF_ANALYTICS_TOKEN:'test-only'};
 const at=Date.parse('2026-12-31T12:30:00Z'),event={startsAt:at-3600000,endsAt:at-60000};
 let query;
 const sample={todayWorkers:[{sum:{requests:1000}}],todayRequests:[{sum:{requests:77}}],
  todayMetrics:[{sum:{duration:0.125,rowsRead:80,rowsWritten:22}}],
  showWorkers:[{sum:{requests:5}}],showRequests:[],showMetrics:[]};
 const request=async(url,init)=>{
  assert.equal(url,'https://api.cloudflare.com/client/v4/graphql');
  query=JSON.parse(init.body).query;
  assert(!query.includes(env.CF_ANALYTICS_TOKEN));
  return Response.json({data:{viewer:{accounts:[sample]}}});
 };
 const data=await readUsage(env,event,at,request);
 assert(query.includes('2026-12-31T00:00:00Z'));
 assert(query.includes('2026-12-31T11:30:00Z'));
 assert(query.includes('2026-12-31T12:29:00Z'));
 assert.equal(query.split('namespaceId:').length-1,2);
 assert.equal(query.split('scriptName:').length-1,1);
 assert.equal(data.show.workers,5);assert.equal(data.today.writes,22);
 assert.equal(data.show.duration,0);assert.equal(data.end,event.endsAt);
 assert.equal((await readUsage(env,null,at,request)).show,null);
 assert(!query.includes('namespaceId:'));
 assert.deepEqual(await readUsage({},null,at,request),{error:'setup'});
 await assert.rejects(readUsage(env,null,at,async(url,init)=>{
  assert.equal(init.redirect,'manual');
  return Response.redirect('https://example.org/');
 }),/Analytics unavailable/);
 assert.deepEqual(await readUsage(env,null,at,async()=>new Response(null,{status:403})),{error:'access'});
 await assert.rejects(readUsage(env,event,at,async()=>Response.json({errors:[{message:'private'}]})),/Analytics unavailable/);
 delete sample.todayMetrics;
 await assert.rejects(readUsage(env,null,at,request),/Missing metrics/);
 const room={env:{},event};
 const first=roomUsage(room,at);
 assert.equal(roomUsage(room,at+10000),first);
 assert.notEqual(roomUsage(room,at+60000),first);
 room.event=null;assert.notEqual(roomUsage(room,at+61000),first);
});
