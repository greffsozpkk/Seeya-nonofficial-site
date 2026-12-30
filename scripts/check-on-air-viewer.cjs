// Run with Playwright and Chrome. All external services are stubbed, including time.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
// Direct links only while the channel is being previewed.
for(const path of ['index.html','src/renewal/navigation.js','sitemap.xml']){
 assert.doesNotMatch(fs.readFileSync(path,'utf8'),/\/on-air\//,path);
}
for(const path of ['on-air/index.html','on-air/manage/index.html']){
 assert.match(fs.readFileSync(path,'utf8'),/<meta name="robots" content="noindex">/,path);
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 page.setDefaultTimeout(3500);
 const origin='http://127.0.0.1:8207',cfg=require('../on-air/config.json');
 const start=Date.UTC(2026,11,19,11),event={startsAt:start,endsAt:start+600000,title:'SEEYA ON AIR',revision:1,playlist:cfg.playlist.map((v,i)=>({...v,id:'v'+i}))};
 let now=start-900000,current=null,enabled=false,fail=false;
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),p=u.pathname;
  if(u.origin===origin){
   const f='.'+p+(p.endsWith('/')?'index.html':'');
   return fs.existsSync(f)?r.fulfill({path:f}):r.abort();
  }
  if(p==='/schedule')return r.fulfill({status:fail?503:200,json:{event:current,now}});
  if(p==='/summary')return r.fulfill({json:{peak:18}});
  if(p==='/api/onair-key')return r.fulfill({json:{publicKey:'YQ'}});
  if(p==='/api/subscribe')return r.fulfill({json:{token:'demo'}});
  if(p==='/api/onair'){enabled=r.request().postDataJSON().enabled??enabled;return r.fulfill({json:{enabled}});}
  return r.abort();
 });
 await page.addInitScript(({event,start})=>{
  Object.defineProperty(navigator,'serviceWorker',{value:{register:async()=>({active:true,pushManager:{getSubscription:async()=>null,subscribe:async()=>({toJSON:()=>({})})}})}});
  window.Notification={permission:'default',requestPermission:async()=>'granted'};window.PushManager=class{};
  window.WebSocket=class{
   constructor(){this.readyState=1;window.recv=p=>this.onmessage({data:JSON.stringify(p)});setTimeout(()=>this.onopen(),5);}
   send(s){
    if(s==='ping'){this.onmessage({data:'pong'});return;}
    const m=JSON.parse(s);
    if(m.type==='hello'){recv({type:'welcome',uid:'me',event,now:window.serverTime||start-600000,messages:[],notice:'오늘도 함께 즐겨요.'});recv({type:'online',count:12});}
    else{
     if(m.type==='chat')recv({type:'chat',message:{id:'own',nickname:m.nickname,text:m.text,uid:'me'}});
     setTimeout(()=>recv({type:'ack',req:m.req,nickname:m.nickname}),2);
    }
   }
   close(){this.readyState=3;}
  };
  window.YT={Player:class{
   constructor(_,o){this.o=o;window.testPlayer=this;setTimeout(()=>o.events.onReady({target:this}),1);}
   playVideo(){window.started=true;this.o.events.onStateChange({data:1,target:this});}
   getPlayerState(){return 1;}isMuted(){return false;}getDuration(){return 336;}
   getVideoData(){return {video_id:event.playlist[0].videoId};}
   getCurrentTime(){return window.playAt?(Date.now()-window.playAt)/1000:0;}seekTo(t){window.playAt=Date.now()-1000*t;}
   destroy(){}loadVideoById(){}
  }};
 },{event,start});
 const wait=s=>page.waitForSelector(s),click=s=>page.click(s),check=async s=>assert.ok(await page.isVisible(s),s);
 const shot=async name=>{if(process.env.AIR_SHOTS)await page.screenshot({path:process.env.AIR_SHOTS+'/'+name+'.png'});};
 const goto=()=>page.goto(origin+'/on-air/');
 const advance=async n=>{now+=n;await page.clock.fastForward(n);await page.waitForTimeout(80);};
 try{
  await page.clock.install();await goto();await wait('#alertToggle');await check('.sa-tabbar');
  assert.equal(await page.locator('#player').count(),0);
  fail=true;await goto();await wait('[data-do=retry]');fail=false;current=event;await click('[data-do=retry]');
  await wait('#airTimer');assert.match(await page.innerText('#airTimer'),/15분/);
  assert.ok(await page.isDisabled('#alertToggle'));
  assert.ok(await page.isDisabled('[data-do=calendar]'));
  const simpleLineup=async selector=>{
   const rows=page.locator(selector+' .lineup li');
   assert.equal(await rows.count(),event.playlist.length);
   assert.equal(await rows.locator('a,small,b,.record,.tag').count(),0);
   assert.deepEqual(await rows.locator('strong').allTextContents(),event.playlist.map(v=>v.title));
   assert.deepEqual(await rows.locator('time').allTextContents(),event.playlist.map(v=>require('../src/shared/on-air').clock(v.duration)));
  };
  await simpleLineup('#air');
  await shot('wait');
  await page.fill('[name=nickname]','씨 야');assert.match(await page.innerText('#nickHelp'),/멤버/);
  await page.fill('[name=nickname]','봄처럼');await click('#airName button.primary');
  await advance(300100);await wait('[data-do=enter]');assert.equal(await page.locator('.air-dot:not([hidden])').count(),2);
  await click('[data-menu-open]');await check('#renewal-menu .air-dot');await page.keyboard.press('Escape');
  await click('[data-do=enter]');await wait('#waiting');await wait('#oaNotice');
  await page.evaluate(()=>window.serverTime=Date.now());
  await advance(600100);await wait('#playing');await page.waitForFunction(()=>window.started);
  assert.ok(!await page.isVisible('.sa-tabbar'));await check('#message');await check('#stage');
  await page.fill('#message','첫 무대 너무 좋아요');await page.press('#message','Enter');await check('#sendButton:disabled');
  await page.fill('#message','다음 곡');await page.press('#message','Enter');assert.match(await page.innerText('#sendError'),/잠시/);
  await page.evaluate(()=>{for(let i=0;i<32;i++)recv({type:'chat',message:{uid:'x',nickname:'봄날',id:'v'+i,text:'이 무대 정말 오랜만이에요!'}});});
  await page.evaluate(()=>document.querySelector('#log').scrollTop=0);
  await page.evaluate(()=>recv({type:'chat',message:{uid:'x',id:'extra',nickname:'씨야바라기',text:'반가워요!'}}));
  await check('#unread');await click('#unread');await shot('live');
  await click('[data-do=list]');await check('#sheetList');await simpleLineup('#watchList');await simpleLineup('#sheetList');await page.keyboard.press('Escape');
  await advance(10500);await wait('#drift');await click('[data-do=sync]');await advance(2100);
  assert.ok(!await page.isVisible('#drift'));
  for(const [width,height] of [[390,500],[320,568],[820,1040],[1440,900]]){
   await page.setViewportSize({width,height});await page.evaluate(()=>document.documentElement.classList.add('sa-large-type'));await page.waitForTimeout(120);
   const info=await page.evaluate(()=>{const rect=id=>document.getElementById(id).getBoundingClientRect();return [document.documentElement.scrollWidth-innerWidth,rect('message').bottom,rect('log').height,getComputedStyle(document.getElementById('message')).fontSize];});
   console.log(width,info);assert.equal(info[0],0);if(width<768)assert.ok(info[1]<=height&&info[2]>0);
   await shot('screen'+width);
   await click('#expand');
   await check('#message');await check('#stage');
   assert.equal(await page.isVisible('#watchList'),false);
   const room=await page.locator('.chat').boundingBox(),screen=await page.locator('#stage').boundingBox();
   assert(room.height>90&&screen.height>=150);
   assert(room.y+room.height<=height+1);
   await shot('theater'+width);await click('#expand');
  }
  await page.setViewportSize({width:390,height:844});
  // Simulate a personal video without connecting to any file service.
  const personal={...event,revision:2,playlist:[{id:'personal',title:'개인 소장 무대',mega:true,channel:'MEGA · AVI',duration:480}]};
  let release;
  const pending=new Promise(resolve=>{release=resolve;});
  await page.route('**/media?*',async r=>{await pending;await r.fulfill({status:403,headers:{'access-control-allow-origin':origin}});});
  await page.evaluate(({event,now})=>recv({type:'schedule',event,now}),{event:personal,now});
  await wait('#megaStatus');
  assert.equal(await page.innerText('#program'),'개인 영상');
  assert.match(await page.innerText('#megaStatus'),/개인 영상을 준비/);
  assert.doesNotMatch(await page.innerText('#air'),/MEGA/i);
  assert.ok(!await page.isVisible('#youtube'));
  release();await wait('#resume');
  assert.doesNotMatch(await page.innerText('#air'),/MEGA/i);
  now=event.endsAt+1000;await page.evaluate(({event,now})=>recv({type:'schedule',event,now}),{event,now});await check('#airToast');
  assert.ok(await page.isDisabled('#message'));assert.ok(await page.isDisabled('#sendButton'));
  await advance(3200);await wait('.ended');await wait('#peak:not(:empty)');await check('.sa-tabbar');assert.equal(await page.locator('[data-do=backChat],#send').count(),0);assert.ok(await page.isDisabled('#alertToggle'));
  await shot('end');for(const href of await page.locator('.lineup a').evaluateAll(els=>els.map(a=>a.pathname)))assert.ok(fs.existsSync('.'+href+'index.html'));
  assert.equal(await page.locator('.lineup a').count(),4);
  await advance(300100);assert.equal(await page.locator('[data-do=backChat]').count(),0);
  assert.equal(await page.locator('.air-dot:not([hidden])').count(),0);
  current=null;await goto();await wait('#alertToggle');
  assert.ok(!/[↗→]/u.test(await page.innerText('#air')));
  assert.deepEqual(errors,[]);console.log('PASS five states, menu, disabled reminders and calendar, entry, chat, drift, viewports, exit, peak and records');
 }catch(e){console.error(e.message,(await page.locator('#air').innerText()).slice(0,300));await shot('failure');process.exitCode=1;}finally{await browser.close();}
})();
