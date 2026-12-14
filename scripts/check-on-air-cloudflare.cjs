// Run only with a disposable, loopback-only local room started via npm run dev.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url='http://127.0.0.1:8207/on-air/cloudflare-test/';
const wait=(p,id,value)=>p.waitForFunction(([id,value])=>document.querySelector(id)?.textContent.includes(value),[id,value]);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const errors=[],pages=[];
 async function page(admin=false,width=1300){
  const p=await browser.newPage({viewport:{width,height:850}});
  pages.push(p);p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(e.stack));
  p.on('console',msg=>{if(msg.type()==='error'&&!msg.text().includes('Failed to load resource'))console.log(msg.text().slice(0,140));});
  await p.route('**/*',r=>/^http:\/\/127\.0\.0\.1:(8207|8794)\//.test(r.request().url())?r.continue():r.abort());
  await p.addInitScript(()=>{
   const WS=WebSocket;
   window.WebSocket=class extends WS {constructor(...args){super(...args);window.socket=this;}};
   window.YT={Player:class {
    constructor(el,opt){this.opt=opt;setTimeout(()=>{opt.events.onReady();if(opt.videoId)this.loadVideoById({videoId:opt.videoId,startSeconds:opt.playerVars.start});},10);}
    loadVideoById(v){window.playing=v.videoId;this.opt.events.onStateChange({data:1});}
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
  await wait(a,'#oaPresence','2명');
  const join=async(p,n)=>{await p.fill('#oaNickname',n);await p.click('#oaJoin button');};
  await join(a,'씨 야!');await wait(a,'#oaSendError','다른 닉네임');
  await join(a,'단관팬');await wait(a,'#oaMe','단관팬');
  await join(b,'단관팬');await wait(b,'#oaMe','단관팬2');
  await a.click('#oaStart');await a.waitForFunction(()=>window.playing);
  const current=await a.evaluate(()=>playing);
  await a.fill('#oaMessage','<b>첫 무대</b>');await a.click('#oaSend');
  await wait(b,'#oaMessages','<b>첫 무대</b>');assert.equal(await b.locator('#oaMessages p b').count(),0);
  await b.click('#oaMessages button');await b.click('#oaReportForm button[type="submit"]');
  await wait(m,'#omReports','첫 무대');
  await m.fill('#omNotice','공지입니다');await m.click('#omPin button');
  await wait(b,'#oaNotice','공지입니다');
  await m.click('#omChatClosed');await wait(b,'#oaChatStatus','잠시 닫았어요');
  await m.click('#omChatClosed');await wait(m,'#omChatClosed','잠그기');
  await m.click('#omMessages button:text-is("차단")');await wait(a,'#oaChatStatus','제한');
  await a.evaluate(()=>window.socket.close());await wait(a,'#oaChatStatus','끊겼어요');
  assert.equal(await a.evaluate(()=>playing),current);
  await wait(a,'#oaChatStatus','제한');
  await m.click('#omBlocks button');await a.waitForFunction(()=>!document.querySelector('#oaChatStatus').textContent);
  await confirm('#omMessages button:text-is("삭제")');await wait(b,'#oaMessages','아직 메시지');
  await confirm('#omQueue li:nth-child(2) button:text-is("지금 재생")');
  await a.waitForFunction(v=>window.playing&&window.playing!==v,current);
  console.log('PASS admin, start, 2 viewers, reserved + duplicate names, literal text, report, notice, lock, block, reconnect, player mock, delete, switch');
  assert.equal(await b.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
  await confirm('#omStop');await wait(b,'#oaStatus','방송 종료');
  await wait(m,'#omPhase','방송 종료');
  assert.equal(await m.inputValue('#omMinutes'),'180');
  await m.reload();await m.click('#omLogin');await m.waitForSelector('#omWorkspace');
  assert.equal(await m.inputValue('#omMinutes'),'180');
  await m.fill('#omMinutes','0');await m.click('#omStart');
  await wait(m,'#omStatus','진행 시간');assert.equal(await m.isVisible('#omConfirm'),false);
  await confirm('#omClear');await wait(m,'#omClearResult','삭제했습니다');
  assert.deepEqual(errors,[]);console.log('PASS end and clear');
 }catch(e){
  console.error(e.message,errors);
  for(const p of pages)console.log(await p.locator('#omStatus,#omPhase,#oaStatus,#oaPresence,#oaChatStatus,#oaSendError').allTextContents());
  process.exitCode=1;
 }finally{await browser.close();}
})();
