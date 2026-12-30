// The schedule only identifies the slot. Transfer and decoding happen on the viewer's device.
const failures={
 format:'지원하지 않는 영상 형식이에요.',network:'개인 영상을 불러오지 못했어요.',quota:'개인 영상의 전송 한도에 도달했어요.',
 probe:'영상 길이를 확인할 수 없어요.',worker:'영상 처리 도구를 불러오지 못했어요.',
 unsupported:'이 브라우저에서는 개인 영상을 재생할 수 없어요. Safari 또는 Chrome에서 열어 주세요.',
 slot:'지금 재생 중인 영상 정보를 다시 확인해 주세요.',seek:'이 영상은 현재 위치를 찾기 어려워요.',
 convert:'이 기기에서 영상 변환을 완료하지 못했어요.',empty:'이 구간을 읽지 못했어요.'
};
export const message=e=>failures[e.message]||'영상 재생에 실패했어요. 연결 상태를 확인해 주세요.';
const interval=8;
function decode(url,signal){
 signal.throwIfAborted();
 const worker=new Worker(new URL('./decode.js?v=cb2451fb78ea',import.meta.url));
 let pending;
 function finish(data,error){
  if(!pending)return;
  const job=pending;pending=null;clearTimeout(job.timer);
  if(error)job.reject(Error(error));else job.resolve(data);
 }
 worker.onmessage=({data})=>finish(data,data.type==='error'?data.reason:null);
 worker.onerror=e=>{e.preventDefault();finish(null,'worker');};
 signal.addEventListener('abort',()=>{worker.terminate();finish(null,'cancel');},{once:true});
 function request(data){
  signal.throwIfAborted();
  return new Promise((resolve,reject)=>{
   pending={resolve,reject,timer:setTimeout(()=>finish(null,'network'),100000)};
   worker.postMessage(data);
  });
 }
 return {info:request({type:'init',url}),part:(start,length)=>request({type:'part',start,length})};
}
export async function inspect(url,signal){
 const stream=decode(url,signal);
 const info=await stream.info;
 const {data}=await stream.part(0,Math.min(info.duration,4));
 signal.throwIfAborted();
 return {...info,preview:URL.createObjectURL(new Blob([data],{type:'video/mp4'}))};
}
async function media(worker,start,id,signal){
 const endpoint=new URL('/media',worker);
 endpoint.searchParams.set('start',start);endpoint.searchParams.set('id',id);
 for(let n=0;n<3;n++){
  signal.throwIfAborted();
  const r=await fetch(endpoint,{cache:'no-store',credentials:'omit',signal,referrerPolicy:'no-referrer'});
  if(r.ok){
   const link=window.SeeyaOnAir.megaFile((await r.json()).link);
   if(link)return link;
  }
  if(r.status!==404)break;
  await new Promise(resolve=>setTimeout(resolve,400));
 }
 throw Error('slot');
}
function updated(target,event,signal,action){
 return new Promise((resolve,reject)=>{
  const ok=()=>done(),fail=()=>done(Error('media'));
  function done(error){
   target.removeEventListener(event,ok);target.removeEventListener('error',fail);
   signal.removeEventListener('abort',fail);
   error?reject(error):resolve();
  }
  signal.throwIfAborted();
  target.addEventListener(event,ok);target.addEventListener('error',fail);
  signal.addEventListener('abort',fail,{once:true});
  try{action();}catch{fail();}
 });
}
// Prepare one segment only. Ownership passes to the live player at the slot boundary.
export async function prepareMega(link,signal){
 signal.throwIfAborted();
 const url=window.SeeyaOnAir.megaFile(link);
 if(!url)throw Error('slot');
 const stream=decode(url,signal),info=await stream.info;
 const first=await stream.part(0,Math.min(interval,info.duration));
 return {stream,info,first};
}
export function openMega({video,worker,start,item,clock,status,playing,blocked,failed,prepared}){
 const ctl=new AbortController(),{signal}=ctl;
 let src,timer,busy=false,manual=false,started=false,duration=0;
 const on=(name,cb)=>video.addEventListener(name,cb,{signal});
 const active=()=>!signal.aborted&&clock()!=null;
 function ahead(t){
  const b=video.buffered;
  for(let i=0;i<b.length;i++)if(t>=b.start(i)-.04&&t<b.end(i))return b.end(i)-t;
  return 0;
 }
 function sync(force=false){
  if(!active()||!duration||video.seeking)return;
  const t=clock(),buffer=ahead(t);
  if(!buffer||t>=duration||(!started&&!force&&buffer<2.5&&t+2.5<duration))return;
  const d=t-video.currentTime;
  if(Math.abs(d)>(force?.07:.32)||(!started&&Math.abs(d)>.07)){
   video.playbackRate=1;video.currentTime=t;
  }else{
   const rate=Math.abs(d)<.06?1:1+Math.sign(d)*(Math.abs(d)>.25?.04:.015);
   if(video.playbackRate!==rate)video.playbackRate=rate;
  }
  if(video.paused&&!busy&&!manual){
   busy=true;
   video.play().catch(err=>{
    if(!active()||err.name==='AbortError')return;
    if(!video.muted){video.muted=true;return;}
    manual=true;blocked();
   }).finally(()=>busy=false);
  }
 }
 function destroy(){
  clearInterval(timer);ctl.abort();prepared?.ctl.abort();video.pause();video.removeAttribute('src');video.load();
  if(src)URL.revokeObjectURL(src);
 }
 function fail(e){if(active()){destroy();failed(message(e));}}
 on('playing',()=>{if(active()){started=true;playing();}});
 on('waiting',()=>{if(active()&&started)status('다음 구간을 준비하고 있어요.');});
 on('error',()=>fail(Error('media')));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync(true);},{signal});
 async function run(){
  const MS=window.ManagedMediaSource||window.MediaSource;
  if(!MS)throw Error('unsupported');
  status('개인 영상을 준비하고 있어요.');
  const warm=await prepared?.result;
  if(!active())return;
  const stream=warm?.stream||decode(await media(worker,start,item.id,signal),signal);
  const info=warm?.info||await stream.info;
  if(!active())return;
  duration=info.duration;
  const mime='video/mp4; codecs="avc1.42C01F'+(info.audio?',mp4a.40.2':'')+'"';
  if(!MS.isTypeSupported(mime))throw Error('unsupported');
  const ms=new MS();
  video.disableRemotePlayback=true;
  await updated(ms,'sourceopen',signal,()=>{video.src=src=URL.createObjectURL(ms);});
  ms.duration=duration;
  const sb=ms.addSourceBuffer(mime);
  timer=setInterval(()=>sync(),350);
  let next=warm&&clock()<interval?0:-1;
  while(active()){
   const t=clock();
   if(t>=duration)break;
   if(next<0||t>next+interval*3){
    const lead=t>2&&info.size/duration>1200000?9:0;
    next=Math.floor(Math.min(duration-.01,t+lead)/interval)*interval;
   }
   if(next>=duration-.001)break;
   if(next-t>20){await new Promise(resolve=>setTimeout(resolve,500));continue;}
   const {data}=next===0&&warm?warm.first:await stream.part(next,Math.min(interval,duration-next));
   if(warm)warm.first=null;
   if(!active())return;
   if(next>40&&sb.buffered.length&&sb.buffered.start(0)<t-22){
    await updated(sb,'updateend',signal,()=>sb.remove(0,t-16));
   }
   sb.timestampOffset=next;
   await updated(sb,'updateend',signal,()=>sb.appendBuffer(data));
   next+=interval;sync();
  }
  if(active()&&ms.readyState==='open')ms.endOfStream();
 }
 run().catch(fail);
 const resume=()=>{manual=false;sync(true);};
 return {mega:true,destroy,playVideo:resume,seekTo:resume,isMuted:()=>video.muted,
  getVolume:()=>Math.round(video.volume*100),setVolume:n=>{video.volume=n/100;},
  mute(){video.muted=true;},unMute(){video.muted=false;}};
}
