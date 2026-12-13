// Run against the local preview, with all nonlocal requests blocked.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url='http://127.0.0.1:8207/on-air/test/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const ctx=await browser.newContext(),errors=[];
 await ctx.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:8207/')?route.continue():route.abort());
 ctx.on('page',page=>{page.setDefaultTimeout(5000);page.on('pageerror',e=>errors.push(e.message));});
 const m=await ctx.newPage(),v=await ctx.newPage();
 await m.goto(url+'manage/?demo=1');await v.goto(url+'?demo=1');
 const confirm=async selector=>{await m.click(selector);await m.click('#omConfirm button[value=ok]');};
 await confirm('#omStart');
 await v.fill('#oaNickname','봄날');await v.click('#oaJoin button');
 await v.fill('#oaMessage','다들 반가워요');await v.click('#oaSend');
 await m.waitForFunction(()=>document.querySelector('#omTotal').textContent==='1건');
 assert.equal(await m.innerText('#omTransfer'),'30 KB');
 assert(await m.isDisabled('#omClear'));assert(await v.isDisabled('#oaSend'));
 await v.fill('#oaMessage','다들 반가워요');await v.click('#oaSend');
 assert.match(await v.innerText('#oaSendError'),/같은 메시지/);
 await v.fill('#oaMessage','두 번째');await v.click('#oaSend');
 await m.waitForFunction(()=>document.querySelector('#omTotal').textContent==='2건');
 assert.match(await m.innerText('#omPeople'),/1명/);
 for(const page of [v,m])for(const width of [360,390,1280]){
  await page.setViewportSize({width,height:850});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow '+page.url()+' '+width);
 }
 await v.click('#oaSimulate');
 assert(await v.isDisabled('#oaMessage'));
 await m.waitForFunction(()=>document.querySelector('#omPeople').textContent.startsWith('0명'));
 await v.click('#oaSimulate');
 assert(!(await v.isDisabled('#oaMessage')));
 await confirm('#omStop');
 await v.waitForFunction(()=>document.querySelector('#oaStatus').dataset.phase==='ended');
 assert(await v.isDisabled('#oaMessage'));
 await m.click('#omClear');await m.keyboard.press('Escape');
 await m.waitForTimeout(150);assert.equal(await m.innerText('#omTotal'),'2건');
 await confirm('#omClear');await m.waitForFunction(()=>document.querySelector('#omTotal').textContent==='0건');
 await v.waitForFunction(()=>!document.querySelector('.oa-message'));
 console.log('PASS demo: start, presence, chat, cooldown, duplicate, statistics, 360/390/1280 layouts, stop, cancel and cleanup.');
 const mock=await ctx.newPage();
 await mock.addInitScript(()=>{
  window.YT={Player:class {constructor(mount,o){queueMicrotask(()=>o.events.onReady());}loadVideoById(v){window.playing=v.videoId;}destroy(){window.playing=null;}}};
  window.flow=[];window.clock=0;
  Date.now=()=>1700000000000+window.clock;
 });
 await mock.route('**/on-air-firebase.js*',r=>r.fulfill({contentType:'text/javascript',body:`
 export async function loadEvent(config){flow.push('rest');return {title:'demo',playlistVersion:config.playlistVersion,startsAt:1700000900000,endsAt:1700000960000};}
 export async function watchEvent(config,cb){flow.push('watch');return ()=>flow.push('unwatch');}
 export async function connectFirebase(config,cb){flow.push('chat');window.fail=cb.error;cb.state({connected:true,uid:'me'});return {ready:true,close(){flow.push('close');}};}
 `}));
 await mock.goto(url);await mock.waitForFunction(()=>flow.length);
 const step=async(time,expected)=>{
  await mock.evaluate(t=>{window.clock=t;document.dispatchEvent(new Event('visibilitychange'));},time);
  await mock.waitForTimeout(80);assert.deepEqual(await mock.evaluate(()=>flow),expected);
 };
 await step(300000,['rest','watch']);
 await step(900000,['rest','watch','chat']);
 await mock.click('#oaStart');await mock.waitForFunction(()=>window.playing);
 await mock.evaluate(()=>window.fail());assert(await mock.isDisabled('#oaNickname'));assert(await mock.evaluate(()=>window.playing));
 await mock.evaluate(()=>window.clock=960000);
 await mock.waitForFunction(()=>flow.includes('close'));assert.equal(await mock.evaluate(()=>window.playing),null);
 await mock.evaluate(()=>window.clock=1260000);
 await mock.waitForFunction(()=>flow.includes('unwatch'));
 assert.deepEqual(await mock.evaluate(()=>flow),['rest','watch','chat','close','unwatch']);
 await mock.goto(url+'?offline=1');await mock.click('#oaSolo');await mock.waitForFunction(()=>window.playing);
 assert(await mock.isDisabled('#oaNickname'));assert.deepEqual(await mock.evaluate(()=>flow),[]);
 assert.deepEqual(errors,[]);
 console.log('PASS simulated clock, connection boundaries, player stays during chat failure, offline solo without Firebase.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
