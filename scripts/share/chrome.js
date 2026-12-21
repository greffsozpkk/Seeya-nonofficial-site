'use strict';
// Render only missing previews. No npm dependencies or third-party scripts.
const {spawn}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const sleep=ms=>new Promise(done=>setTimeout(done,ms));
const fonts={
 Noto:'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanskr/NotoSansKR%5Bwght%5D.ttf',
 Outfit:'https://raw.githubusercontent.com/google/fonts/main/ofl/outfit/Outfit%5Bwght%5D.ttf'
};
async function remote(url){
 for(let i=0;i<3;i++){
  try{
   const r=await fetch(url,{signal:AbortSignal.timeout(16000)});
   if(!r.ok)throw Error(String(r.status));
   const b=Buffer.from(await r.arrayBuffer());
   if(!b.length||b.length>16000000)throw Error('Unexpected asset length');
   return b;
  }catch(e){if(i===2)throw e;await sleep(500);}
 }
}
async function run(tasks,draw,renderer=path.join(__dirname,'draw.js')){
 if(!tasks.length)return;
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'seeya-og-'));
 const chrome=process.env.CHROME_PATH|| (process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'google-chrome');
 const proc=spawn(chrome,['--headless','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-extensions','--disable-gpu','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:'ignore',windowsHide:true});
 let ws,failed;
 proc.on('error',e=>failed=e);
 const closed=new Promise(resolve=>proc.once('close',resolve));
 try{
  const marker=path.join(dir,'DevToolsActivePort');
  for(let i=0;!fs.existsSync(marker)&&i<160;i++){
   if(failed)throw failed;
   await sleep(100);
  }
  if(!fs.existsSync(marker))throw Error('Set CHROME_PATH to a Chrome executable for new previews');
  const port=Number(fs.readFileSync(marker,'utf8').split('\n')[0]);
  const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no;});
  let id=0;
  function evaluate(expression){
   return new Promise((ok,no)=>{
    const seq=++id,t=setTimeout(()=>no(Error('Preview timed out')),30000);
    ws.onmessage=e=>{
     const packet=JSON.parse(e.data);
     if(packet.id!==seq)return;
     clearTimeout(t);
     if(packet.error||packet.result.exceptionDetails)return no(Error(packet.error?.message||packet.result.exceptionDetails.exception.description));
     ok(packet.result.result.value);
    };
    ws.send(JSON.stringify({id:seq,method:'Runtime.evaluate',params:{expression,awaitPromise:true,returnByValue:true}}));
   });
  }
  await evaluate(fs.readFileSync(renderer,'utf8'));
  for(const [family,url] of Object.entries(fonts)){
   const bytes=await remote(url);
   await evaluate(`(async()=>{const face=await new FontFace('${family}',Uint8Array.from(atob('${bytes.toString('base64')}'),v=>v.charCodeAt(0)),{weight:'100 900'}).load();document.fonts.add(face);await document.fonts.ready})()`);
  }
  const cache=new Map();
  const allowed=new Set(['img.youtube.com','cdnimg.melon.co.kr','image.bugsm.co.kr','www.bntnews.co.kr','i.scdn.co','coverartarchive.org','image.genie.co.kr','is1-ssl.mzstatic.com']);
  async function source(file){
   if(!file)return '';
   if(!cache.has(file))cache.set(file,(async()=>{
    let b;
    if(/^https:/.test(file)){
     const url=new URL(file);
     if(!allowed.has(url.hostname))return '';
     try{b=await remote(url);}catch{
      if(url.hostname==='img.youtube.com')b=await remote(file.replace(/maxresdefault|sddefault/,'hqdefault')).catch(()=>null);
     }
    }else if(/^\/?images\/[\w./-]+$/.test(file)&&!file.includes('..')){
     const f=file.replace(/^\//,'');if(fs.existsSync(f))b=fs.readFileSync(f);
    }
    return b?'data:image/'+(file.endsWith('.png')?'png':file.endsWith('.webp')?'webp':'jpeg')+';base64,'+b.toString('base64'):'';
   })());
   return cache.get(file);
  }
  const images=tasks.filter(t=>t.image);
  const preload=Promise.all(Array.from({length:6},async()=>{while(images.length)await source(images.shift().image);}));
  for(const [i,task] of tasks.entries()){
   const data=await source(task.image);
   const {url,loaded}=await evaluate('draw('+JSON.stringify({...task,image:data})+')');
   if(task.image&&!loaded)console.warn('Image unavailable:',task.out);
   draw(task,Buffer.from(url.split(',')[1],'base64'),loaded);
   if(i%250===0)console.log('OG',i+1,'/',tasks.length);
  }
  await preload;
 }finally{
  ws?.close();
  if(proc.exitCode===null&&!proc.signalCode)proc.kill();
  // Chrome may still flush its disposable profile after the last frame.
  let timer;
  await Promise.race([closed,new Promise(resolve=>{timer=setTimeout(resolve,5000);})]);
  clearTimeout(timer);
  try{fs.rmSync(dir,{recursive:true,force:true,maxRetries:6,retryDelay:250});}
  catch(e){
   if(!['ENOTEMPTY','EBUSY','EPERM'].includes(e.code))throw e;
   console.warn('Temporary Chrome profile still busy:',dir,e.code);
  }
 }
}
module.exports=run;
