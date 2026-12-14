import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {randomUUID} from 'node:crypto';
const require=createRequire(import.meta.url);
const wrangler=require.resolve('wrangler/package.json',{paths:['.','../push-test']});
const {Miniflare,convertV4MiniflareOptions}=createRequire(wrangler)('miniflare');
const {buildSync}=createRequire(wrangler)('esbuild');
const script=buildSync({entryPoints:['worker.js'],platform:'neutral',bundle:true,format:'esm',external:['cloudflare:workers'],write:false}).outputFiles[0].text;
const origin='https://seeya-fanpage.com',base='https://unit.test';
test('room permissions, schedule, moderation, data retention and reconnect',async t=>{
 const token=randomUUID();
 const mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:"room",modules:true,script,compatibilityDate:'2026-10-01',
  bindings:{ADMIN_TOKEN:token},durableObjects:{CHAT_ROOM:{className:'ChatRoom',useSQLite:true}}}]}));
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
 const m=await socket('/manage',{token});await m.next('welcome');
 assert.equal((await m.call('edit',{revision:0,command:{type:'start',minutes:120}})).type,'ack');
 const start=(await m.next('welcome')).event.startsAt;
 const client=randomUUID(),a=await socket('/socket',{client}),b=await socket('/socket',{client:randomUUID()});
 const me=await a.next('welcome');assert.equal(me.blocks,undefined);await b.next('welcome');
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
 await m.call('edit',{revision:1,command:{type:'stop'}});const end=(await b.next('schedule')).event.endsAt;
 assert.equal((await m.call('clear',{end})).type,'ack');
 const empty=await m.next('welcome');assert.equal(empty.total,0);assert.deepEqual(empty.reports,{});
 for(const s of [a,b,again,m])s.ws.close();
});
