// Run only with a disposable, loopback-only local room started via npm run dev.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const port=Number(process.env.AIR_PORT)||8207,url='http://127.0.0.1:'+port+'/on-air/cloudflare-test/';
const wait=(p,id,value)=>p.waitForFunction(([id,value])=>document.querySelector(id)?.textContent.includes(value),[id,value]);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const errors=[],pages=[];
 async function page(admin=false,width=1300){
  const p=await browser.newPage({hasTouch:admin,viewport:{width,height:850}});
  pages.push(p);p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(e.stack));
  p.on('console',msg=>{if(msg.type()==='error'&&!msg.text().includes('Failed to load resource'))console.log(msg.text().slice(0,140));});
  await p.route('**/*',r=>['http://127.0.0.1:'+port,'http://127.0.0.1:'+(Number(process.env.AIR_WORKER_PORT)||8794)].includes(new URL(r.request().url()).origin)?r.continue():r.abort());
  await p.addInitScript(()=>{
   const WS=WebSocket;
   window.WebSocket=class extends WS {constructor(...args){super(...args);window.socket=this;}};
   window.YT={Player:class {
    constructor(el,opt){this.opt=opt;setTimeout(()=>{opt.events.onReady({target:this});if(opt.videoId)this.loadVideoById({videoId:opt.videoId,startSeconds:opt.playerVars.start});},10);}
    loadVideoById(v){window.level=100;window.muted=false;window.loads=(window.loads||0)+1;window.playing=v.videoId;this.opt.events.onStateChange({data:1,target:this});}
    getOption(module,key){if(module==='captions'&&key==='tracklist')return [{languageCode:'en'},{languageCode:'ko'}];}
    setOption(module,key,value){if(module==='captions'&&key==='track'){window.cc=value.languageCode||'off';window.ccVideo=window.playing;}}
    playVideo(){} isMuted(){return window.muted;} mute(){window.muted=true;} unMute(){window.muted=false;} setVolume(n){window.level=n;} getVolume(){return window.level;} getPlayerState(){return 0;}
    destroy(){window.playing=null;}
   }};
  });
  await p.goto(url+(admin?'manage/':''));
  return p;
 }
 try{
  const m=await page(true);
  await wait(m,'#omLogin','로컬 관리자 열기');
  await m.click('#omLogin');
  await m.waitForSelector('#omWorkspace');
  async function confirm(id){await m.click(id);await m.click('#omConfirm [value="ok"]');}
  if(await m.isDisabled('#omStart')){await confirm('#omStop');await wait(m,'#omPhase','방송 종료');}
  assert.equal(await m.inputValue('#omMinutes'),'180');
  await confirm('#omStart');await wait(m,'#omPhase','방송 중');
  const a=await page(),b=await page(false,390);

  const join=async(p,n)=>{await p.fill('#airName input[name=nickname]',n);await p.click('#airName button.primary');await p.click('[data-do=enter]');};
  await a.fill('#airName input[name=nickname]','씨 야!');await wait(a,'#nickHelp','멤버명');
  await join(a,'단관팬');await wait(a,'#me','단관팬');
  await join(b,'단관팬');await wait(b,'#sheetHelp','이미 사용 중');
  assert.equal(await a.innerText('#me'),'단관팬');
  const rename=async(p,n)=>{await p.fill('#sheetName input[name=nickname]',n);await p.click('#sheetName button.primary');};
  await rename(b,'새팬');await wait(b,'#me','새팬');
  await b.click('#chip');await rename(b,'단관팬');await wait(b,'#sheetHelp','이미 사용 중');
  await b.keyboard.press('Escape');assert.equal(await b.textContent('#me'),'새팬');
  await a.waitForFunction(()=>window.cc==='off');await b.waitForFunction(()=>window.cc==='off');
  await a.click('#captions');await a.waitForFunction(()=>window.cc==='ko');
  assert.equal(await b.evaluate(()=>window.cc),'off');
  console.log('PASS duplicate prompt, rejected rename preserves name, separate caption preferences');
  await wait(a,'[data-count]','2');await a.waitForFunction(()=>window.playing);
  const current=await a.evaluate(()=>playing);
  await a.fill('#message','<b>첫 무대</b>');await a.click('#sendButton');
  await wait(b,'#log','<b>첫 무대</b>');assert.equal(await b.locator('#log span b').count(),0);
  for(const viewer of [a,b]){
   await viewer.click('#expand');
   assert.equal(await viewer.getAttribute('#expand','aria-pressed'),'true');
   const [stage,chat,send]=await Promise.all(['#stage','.chat','#message'].map(selector=>viewer.locator(selector).boundingBox()));
   assert(stage.width>200&&chat.height>120&&send.y+send.height<=851);
   assert(stage.x+stage.width<=chat.x+1||stage.y+stage.height<=chat.y+1);
   assert.equal(await viewer.isVisible('#watchList'),false);
  }
  await m.fill('#omMinutes','1440');await confirm('#omSaveSchedule');
  await wait(m,'#omStatus','저장했습니다');
  await wait(a,'#windowTime','다음 날');await wait(b,'#windowTime','다음 날');
  assert.equal(await a.evaluate(()=>playing),current);
  assert.equal(await a.getAttribute('#expand','aria-pressed'),'true');
  await m.fill('#omMinutes','25');await confirm('#omSaveSchedule');
  await wait(m,'#omStatus','저장했습니다');
  await wait(b,'#log','첫 무대');
  await a.keyboard.press('Escape');await b.click('#expand');
  assert.equal(await a.getAttribute('#expand','aria-pressed'),'false');
  assert.equal(await b.getAttribute('#expand','aria-pressed'),'false');
  console.log('PASS theater on desktop/mobile, 24h extension, live shortening and chat retention');
  const queue=m.locator('#omQueue');
  await b.click('[data-do=list]');
  const loads=await Promise.all([a,b].map(p=>p.evaluate(()=>window.loads)));
  const openTitle=selector=>queue.locator(selector+' button:text-is("제목 수정")').click();
  await openTitle('li.om-current');
  await m.fill('#omRenameInput','   ');await m.click('#omRenameSave');
  await wait(m,'#omRenameError','입력');
  await m.fill('#omRenameInput','  지금 <테스트>  ');await m.press('#omRenameInput','Enter');
  await wait(a,'#song','지금 <테스트>');await wait(b,'#sheetList','지금 <테스트>');
  await openTitle('li:nth-child(2)');await m.click('#omRenameCancel');
  await openTitle('li:nth-child(2)');await m.fill('#omRenameInput','다음 무대');await m.click('#omRenameSave');
  await wait(a,'#upNext','다음 무대');await wait(b,'#sheetList','다음 무대');
  await b.keyboard.press('Escape');
  assert.deepEqual(await Promise.all([a,b].map(p=>p.evaluate(()=>window.loads))),loads);
  assert.equal(await m.locator('#omRename[open]').count(),0);
  console.log('PASS live and upcoming title edit, invalid input, cancel, open mobile lineup and no player reload');
  const point=async selector=>{
   const box=await queue.locator(selector).boundingBox();
   return {x:box.x+box.width/2,y:box.y+box.height/2};
  };
  await queue.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  const grip=await point('li:first-child .om-grip'),end=await point('li:last-child');
  for(const cancel of [true,false]){
   await m.mouse.move(grip.x,grip.y);await m.mouse.down();
   await m.mouse.move(end.x,end.y,{steps:6});
   await wait(m,'.om-drag-preview','4번째');
   if(cancel)await m.keyboard.press('Escape');
   await m.mouse.up();
   assert.equal(await m.locator('.om-drag-preview').count(),0);
   if(cancel)assert.equal(await queue.locator('li:first-child.om-current').count(),1);
  }
  await wait(m,'#omStatus','저장했습니다');await wait(a,'#counter','4 / 4');
  assert.equal(await a.evaluate(()=>playing),current);
  await m.setViewportSize({width:390,height:850});
  await queue.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  const cdp=await m.context().newCDPSession(m);
  const touch=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
  // Start with the last handle visible and drag up through the scrollable list.
  await queue.evaluate(el=>el.scrollTop=el.scrollHeight);
  const rect=await queue.boundingBox(),outerY=await m.evaluate(()=>scrollY);
  await touch('touchStart',await point('li:last-child .om-grip'));
  await touch('touchMove',{x:rect.x+30,y:rect.y+8});
  await m.waitForFunction(()=>document.querySelector('#omQueue').scrollTop===0);
  assert.equal(await m.evaluate(()=>scrollY),outerY);
  await wait(m,'.om-drag-preview','1번째');
  await touch('touchEnd');
  await wait(m,'#omStatus','저장했습니다');await wait(b,'#counter','1 / 4');await wait(a,'#counter','1 / 4');
  assert.equal(await b.evaluate(()=>playing),current);
  await m.setViewportSize({width:1300,height:850});
  console.log('PASS desktop drag, Escape, mobile touch and live queue sync');
  await b.click('#log button');await b.click('[data-reason=spam]');
  await wait(m,'#omReports','첫 무대');
  await m.fill('#omNotice','공지입니다');await m.click('#omPin button');
  await wait(b,'#oaNotice','공지입니다');
  await m.click('#omChatClosed');await wait(b,'#connection','닫혔어요');
  await m.fill('#omChatName','진행자');
  await m.fill('#omChatInput','<b>다음 무대 안내</b>');await m.press('#omChatInput','Enter');
  for(const p of [a,b]){
   await wait(p,'#log .msg.admin','다음 무대 안내');
   assert.equal(await p.innerText('#log .admin-badge'),'관리자');
   assert.equal(await p.innerText('#log .msg.admin b'),'진행자');
   assert.equal(await p.locator('#log .msg.admin span b').count(),0);
   await wait(p,'#oaNotice','공지입니다');
  }
  await wait(m,'.om-admin-message','다음 무대 안내');
  assert.equal(await m.locator('.om-admin-message button').count(),1);
  assert.equal(await m.inputValue('#omChatInput'),'');
  await m.setViewportSize({width:390,height:850});
  assert(await m.locator('#omChatForm').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await m.setViewportSize({width:1300,height:850});
  await confirm('.om-admin-message button');await b.waitForSelector('#log .msg.admin',{state:'detached'});
  console.log('PASS moderator composer, viewer badge, lock override, independent notice, mobile and delete');
  await m.click('#omChatClosed');await wait(m,'#omChatClosed','잠그기');
  await m.click('#omMessages button:text-is("차단")');await wait(a,'#connection','닫혔어요');
  await a.evaluate(()=>window.socket.close());await wait(a,'#connection','다시 연결');
  assert.equal(await a.evaluate(()=>playing),current);
  await wait(a,'#connection','닫혔어요');
  await m.click('#omBlocks button');await a.waitForFunction(()=>!document.querySelector('#connection').textContent);
  await confirm('#omMessages button:text-is("삭제")');await b.waitForSelector('#log .msg',{state:'detached'});
  const adjust=(p,n)=>p.locator('#volume').evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));},n);
  await adjust(a,23);await adjust(b,37);await adjust(b,0);
  await confirm('#omQueue li:nth-child(2) button:text-is("지금 재생")');
  await a.waitForFunction(v=>window.playing&&window.playing!==v,current);
  await b.waitForFunction(v=>window.playing&&window.playing!==v,current);
  assert(await a.evaluate(()=>window.cc==='ko'&&window.ccVideo===window.playing));
  assert(await b.evaluate(()=>window.cc==='off'&&window.ccVideo===window.playing));
  await a.click('#captions');await a.waitForFunction(()=>window.cc==='off');
  assert.deepEqual(await a.evaluate(()=>[level,muted]),[23,false]);
  assert.deepEqual(await b.evaluate(()=>[level,muted]),[37,true]);
  await b.click('#sound');assert.deepEqual(await b.evaluate(()=>[level,muted]),[37,false]);
  console.log('PASS independent volume and mute retention');
  const s=await page(false,390);
  const enterSilent=async()=>{await s.click('[data-do=enter]');if(await s.isVisible('[data-do=silent]'))await s.click('[data-do=silent]');};
  await enterSilent();await wait(m,'#omAudienceCount','3명');
  const guest='#omViewers li:has-text("시청자 ")';
  await confirm(guest+' button:text-is("채팅 차단")');await wait(s,'#connection','닫혔어요');
  assert.ok(await s.isVisible('#stage'));
  await confirm(guest+' button:text-is("채팅 차단 해제")');
  await confirm(guest+' button:text-is("강퇴")');
  await wait(s,'#airSheetTitle','퇴장');await wait(m,'#omAudienceCount','2명');
  await s.click('[data-do=dismiss]');await enterSilent();await wait(m,'#omAudienceCount','3명');
  await confirm(guest+' button:text-is("입장 차단")');await wait(s,'#airSheetTitle','차단');
  await s.reload();await enterSilent();await wait(s,'#airSheetTitle','차단');assert.equal(await s.locator('#stage').count(),0);
  await confirm('#omBans button');await wait(m,'#omBans','없어요');
  await s.click('[data-do=dismiss]');await enterSilent();await wait(m,'#omAudienceCount','3명');
  await s.waitForFunction(()=>window.playing);await s.close();
  console.log('PASS silent guest, mute/unmute, kick, manual re-entry, ban across reload, unban');
  console.log('PASS admin, start, 2 viewers, reserved + duplicate names, literal text, report, notice, lock, block, reconnect, player mock, delete, switch');
  assert.equal(await b.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
  await confirm('#omStop');await wait(b,'.ended','끝났어요');assert.equal(await b.locator('[data-do=backChat],#send').count(),0);
  await wait(m,'#omPhase','방송 종료');
  assert(await m.isDisabled('#omChatInput'));
  assert.equal(await m.inputValue('#omMinutes'),'180');
  await m.reload();await m.click('#omLogin');await m.waitForSelector('#omWorkspace');
  assert.equal(await m.inputValue('#omMinutes'),'180');
  await m.fill('#omMinutes','0');await m.click('#omStart');
  await wait(m,'#omStatus','진행 시간');assert.equal(await m.isVisible('#omConfirm'),false);
  await confirm('#omClear');await wait(m,'#omClearResult','삭제했습니다');
  assert.deepEqual(errors,[]);console.log('PASS end and clear');
 }catch(e){
  console.error(e.message,errors);
  for(const p of pages)console.log(await p.locator('#omStatus,#omPhase,#airFeedback,[data-count],#connection,#sendError').allTextContents());
  process.exitCode=1;
 }finally{await browser.close();}
})();
