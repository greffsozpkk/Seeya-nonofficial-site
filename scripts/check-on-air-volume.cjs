// Read-only test. The schedule and player run in a private browser context, without a live room.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base='http://127.0.0.1:8207/on-air/cloudflare-test/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:375,height:812}});
  const errors=[];page.setDefaultTimeout(8000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
   const url=r.request().url();
   if(url.startsWith('http://127.0.0.1:8207/'))return r.continue();
   if(url==='http://127.0.0.1:8794/schedule'){
    const now=Date.now();
    return r.fulfill({headers:{'access-control-allow-origin':'http://127.0.0.1:8207'},json:{
     now,event:{title:'단관',startsAt:now-45000,endsAt:now+600000,playlistVersion:'official-stages-v1'}
    }});
   }
   return r.abort();
  });
  await page.addInitScript(()=>{
   window.WebSocket=class{close(){}};
   window.YT={Player:class{
    constructor(el,opt){window.video=this;this.opt=opt;this.level=64;this.state=-1;this.seeks=0;setTimeout(()=>{opt.events.onReady();if(opt.videoId)this.loadVideoById({videoId:opt.videoId,startSeconds:opt.playerVars.start});},10);}
    setState(data){this.state=data;this.opt.events.onStateChange({data});}
    loadVideoById(v){this.id=v.videoId;this.time=v.startSeconds;this.setState(1);}
    playVideo(){this.setState(1);}
    getPlayerState(){return this.state;}
    getVideoUrl(){return 'https://www.youtube.com/watch?v='+this.id;}
    getCurrentTime(){return this.time;}
    seekTo(time){this.seeks++;this.time=time;}
    getVolume(){return this.level;}
    setVolume(v){this.level=v;}
    mute(){this.silent=true;}
    unMute(){this.silent=false;}
    isMuted(){return !!this.silent;}
    destroy(){}
   }};
  });
  await page.goto(base);
  await page.click('#oaStart');
  await page.waitForSelector('.oa-audio');
  const vars=await page.evaluate(()=>video.opt.playerVars);
  assert.equal(vars.controls,0);assert.equal(vars.disablekb,1);assert.equal(vars.fs,0);
  assert.equal(await page.isVisible('#oaSync'),false);
  assert.equal(await page.inputValue('.oa-audio input'),'64');
  await page.locator('.oa-audio input').press('ArrowLeft');
  assert.equal(await page.evaluate(()=>video.level),63);
  await page.click('.oa-audio button');assert.equal(await page.evaluate(()=>video.silent),true);
  await page.click('.oa-audio button');assert.equal(await page.evaluate(()=>video.silent),false);
  await page.evaluate(()=>{video.time=0;video.setState(2);});
  assert.equal(await page.isVisible('#oaSync'),true);
  assert.equal(await page.evaluate(()=>video.seeks),0);
  await page.click('#oaSync');
  assert.equal(await page.evaluate(()=>video.seeks),1);
  assert.equal(await page.isVisible('#oaSync'),false);
  await page.evaluate(()=>{video.time=180;});
  await page.waitForFunction(()=>video.seeks===2);
  assert.ok(await page.evaluate(()=>video.time>=45&&video.time<65));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
  await page.evaluate(()=>{video.time=0;video.setState(-1);video.opt.events.onAutoplayBlocked();});
  await page.click('#oaSync');
  assert.ok(await page.evaluate(()=>video.state===1&&video.time>=45));
  await page.goto(base+'?demo=1');await page.click('#oaStart');
  await page.waitForFunction(()=>window.video?.state===1);
  assert.equal(await page.evaluate(()=>video.opt.playerVars.controls),1);
  assert.equal(await page.isVisible('.oa-audio'),false);
  assert.deepEqual(errors,[]);
  console.log('PASS room controls, mute, volume, pause, catch-up, drift, mobile width and personal mode');
 }finally{await browser.close();}
})();
