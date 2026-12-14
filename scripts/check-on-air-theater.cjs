// Local room fixture. Never post test messages to the user's room.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base='http://127.0.0.1:8207/on-air/cloudflare-test/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:820}});
  const errors=[];page.setDefaultTimeout(6000);
  page.on('pageerror',e=>errors.push(e.message));
  const now=Date.now(),event={title:'씨야 영상 단관',startsAt:now-45000,endsAt:now+600000,playlistVersion:'official-stages-v1'};
  await page.route('**/*',r=>{
   const url=r.request().url();
   if(url.startsWith('http://127.0.0.1:8207/'))return r.continue();
   if(url==='http://127.0.0.1:8794/schedule')return r.fulfill({headers:{'access-control-allow-origin':'http://127.0.0.1:8207'},json:{now,event}});
   return r.abort();
  });
  await page.addInitScript(event=>{
   const names=['봄날','씨야바라기','스무번째봄','라벤더','연보라','노을'];
   const samples=['이 무대 진짜 오랜만이다','다들 반가워요!','오늘도 함께해요','노래 너무 좋다','이 다음 곡도 기대돼요','와 진짜 그때 그대로네요','슈가맨 보고 입덕했어요','여기서 다 같이 보니까 훨씬 좋네요 ㅎㅎ','<b>hello</b>\n반가워요'];
   const messages=Array.from({length:68},(_,i)=>({id:'s'+i,uid:'u'+i%6,nickname:names[i%6],text:i===62?'가'.repeat(180):samples[i%9],at:Date.now()-1000*(68-i)}));
   window.WebSocket=class{
    constructor(){this.readyState=1;setTimeout(()=>this.onopen(),5);}
    send(data){
     if(data==='ping')return this.onmessage({data:'pong'});
     const p=JSON.parse(data);
     const response=p.type==='hello'?{type:'welcome',event,uid:'u2',notice:'',now:Date.now(),messages,count:6}:{type:'ack',req:p.req,nickname:p.nickname};
     setTimeout(()=>this.onmessage({data:JSON.stringify(response)}),5);
    }
    close(){}
   };
   window.YT={Player:class{
    constructor(el,opt){this.opt=opt;window.mount=el;el.textContent='SEEYA';el.style='display:grid;place-items:center;color:white;font-size:4vw;background:#19151e';setTimeout(()=>opt.events.onReady(),10);}
    loadVideoById(){window.loads=(window.loads||0)+1;}
    getVolume(){return 57;}
    getPlayerState(){return 1;}
    destroy(){window.destroyed=true;}
   }};
  },event);
  await page.goto(base);
  await page.click('#oaStart');
  await page.fill('#oaNickname','스무번째봄');await page.click('#oaJoin button');
  await page.fill('#oaMessage','입력 중인 글');
  const shot=async tag=>{if(process.env.OA_SHOTS)await page.screenshot({path:process.env.OA_SHOTS+'/oa-'+tag+'.png'});};
  await shot('normal');
  assert.equal(await page.locator('.oa-message b').count(),0);
  assert.equal(await page.locator('.oa-message p').first().innerText(),'봄날 : 이 무대 진짜 오랜만이다');
  await page.click('.oa-expand');
  for(const [width,height] of [[1366,820],[390,844],[844,390],[320,568],[768,1024],[390,490]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(h=>Math.abs(document.querySelector('.oa-layout').getBoundingClientRect().height-h)<2,height);
   await page.evaluate(()=>{const log=document.querySelector('#oaMessages');log.scrollTop=log.scrollHeight;});
   await shot(width+'-'+height);
   const metrics=await page.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect();
    const log=document.querySelector('#oaMessages'),layout=document.querySelector('.oa-layout');
    return [box('.oa-screen').width,box('.oa-screen').height,box('#oaMessages').height,box('#oaSend').bottom,layout.scrollWidth-layout.clientWidth,log.scrollWidth-log.clientWidth,box('.oa-message').height,document.elementFromPoint(5,5)?.className];
   });
   console.log(width,height,metrics);
   assert.equal(metrics[4],0);assert.equal(metrics[5],0);
   assert.ok(metrics[6]<=32);assert.ok(metrics[3]<=height+1);
   assert.equal(await page.isVisible('.oa-schedule'),false);
   assert.equal(await page.isVisible('.oa-event'),false);
   assert.equal(await page.inputValue('#oaMessage'),'입력 중인 글');
   assert.ok(await page.evaluate(()=>window.mount.isConnected&&!window.destroyed&&!window.loads));
  }
  await page.locator('.oa-report').last().click();await page.waitForSelector('#oaReportDialog[open]');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#oaReportDialog',{state:'hidden'});
  assert.equal(await page.locator('.oa-expand').innerText(),'작게 보기');
  await page.keyboard.press('Escape');await page.waitForSelector('.oa-event');
  assert.equal(await page.inputValue('#oaMessage'),'입력 중인 글');
  await page.click('.oa-expand');await page.click('.oa-expand');
  assert.ok(await page.evaluate(()=>window.mount.isConnected&&!window.destroyed&&!window.loads));
  assert.deepEqual(errors,[]);console.log('PASS theater, chat lines, draft, player continuity, report and Esc');
 }finally{await browser.close();}
})();
