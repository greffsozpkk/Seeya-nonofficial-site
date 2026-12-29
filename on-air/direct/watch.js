import {reader,interval} from './engine.js'
 function megaFile(input){
  const value=String(input||'').trim();
  const match=value.match(/^https:\/\/(?:www\.)?mega\.(?:nz|co\.nz|io)\/(?:(?:file|embed)\/([\w-]{8})#|#!([\w-]{8})!)([\w-]{43})(?:[!/]\d+s)?$/);
  return match?'https://mega.nz/file/'+(match[1]||match[2])+'#'+match[3]:null;
 }
 const clock=n=>{n=Math.max(0,Math.floor(n));return (n>=3600?Math.floor(n/3600)+':':'')+String(Math.floor(n%3600/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');};
const $=id=>document.getElementById(id)
const v=$('player'), MS=window.ManagedMediaSource||window.MediaSource
const fmt=t=>clock(Math.max(0,Math.floor(t)))
const text=(k,t)=>$(k).textContent=t
let room
const errors={large:'이 브라우저에서는 512 MiB 이하의 영상만 사용할 수 있어요.',format:'지원하지 않는 파일 형식이에요.',probe:'영상 정보나 길이를 찾지 못했어요.',worker:'브라우저 영상 처리 모듈을 실행하지 못했어요.',isolated:'이 페이지는 보안 격리가 적용된 주소에서 열어 주세요.',network:'MEGA에서 영상을 읽지 못했어요.',quota:'MEGA 전송 한도에 도달했어요.',convert:'이 기기에서 영상을 변환하지 못했어요.',empty:'해당 구간에서 영상을 읽지 못했어요.',unsupported:'이 브라우저는 분할 영상 재생을 지원하지 않아요.',media:'브라우저에서 영상 구간을 재생하지 못했어요.'}
function show(title,hint,button=false){
 $('veil').hidden=!title;text('title',title||'');text('hint',hint||'');$('resume').hidden=!button
}
function enabled(on){
 for(const id of ['join','sync','audio','volume'])$(id).disabled=!on
 $('live').classList.toggle('on',on)
 $('codebox').hidden=!on
 $('code').value=on?room.start:''
 $('url').readOnly=$('stamp').readOnly=on||!!room
}
function stop(){
 if(room){
  room.ctl.abort();clearInterval(room.timer)
  v.pause();v.removeAttribute('src');v.load()
  if(room.src)URL.revokeObjectURL(room.src)
  room=null
 }
 enabled(false);$('start').disabled=false
}
function reset(){
 stop();v.muted=true;v.volume=.8;v.playbackRate=1
 $('volume').value=0;text('audio','소리 켜기')
 for(const id of ['bytes','format','gap','buffer'])text(id,'–')
 $('bar').value=0;text('elapsed','00:00');text('time','00:00')
 text('live','대기 중');text('name','브라우저 직접 재생');text('status','영상은 MEGA에서 직접 불러옵니다.')
 show('MEGA 영상 함께 보기','공유 링크를 입력하면 이 기기에서 영상을 준비해요.')
}
function fail(s,e){
 if(s!==room)return
 const message=errors[e.message]||'공유 주소와 MEGA 연결을 확인해 주세요.'
 stop();text('live','준비 실패');text('status',message);show('재생할 수 없어요',message)
}
function end(s){
 if(s!==room)return
 stop();text('live','종료');text('status','다시 보려면 재생 시작을 눌러 주세요.')
 text('elapsed',fmt(s.duration));$('bar').value=s.duration
 show('방송이 끝났어요','이 영상의 편성 시간이 끝났어요.')
}
function target(s){return s.start?Math.max(0,(Date.now()-s.start)/1000):0}
function ahead(t){
 for(let i=0;i<v.buffered.length;i++)if(t>=v.buffered.start(i)-.04&&t<v.buffered.end(i))return v.buffered.end(i)-t
 return 0
}
function play(s){
 if(s!==room||s.attempt||s.blocked)return
 s.attempt=true
 v.play().catch(e=>{
  if(s!==room||e.name==='AbortError')return
  s.blocked=true;show('재생 준비 완료','아래 버튼을 눌러 방송에 참여해 주세요.',true)
 }).finally(()=>s.attempt=false)
}
function sync(s,force=false){
 if(s!==room||!s.duration)return
 const t=target(s)
 if(t>=s.duration)return end(s)
 const a=ahead(t),delta=t-v.currentTime
 text('buffer',a.toFixed(1)+'초')
 if(!s.start||!a)return
 if(!s.played&&a<2.5&&t+2.5<s.duration)return
 if(!v.seeking&&(Math.abs(delta)>(force?.07:.32)||!s.played)){
  v.playbackRate=1;v.currentTime=t
 }else if(!v.seeking){
  const rate=Math.abs(delta)<.06?1:1+Math.sign(delta)*(Math.abs(delta)>.35?.04:.015)
  if(v.playbackRate!==rate)v.playbackRate=rate
 }
 if(v.paused&&!v.ended)play(s)
 if(!s.played)return
 text('elapsed',fmt(v.currentTime));$('bar').value=v.currentTime
 text('gap',Math.abs(delta).toFixed(2)+'초')
}
function waitFor(obj,event,signal,fn){
 return new Promise((resolve,reject)=>{
  const ok=()=>finish(),bad=()=>finish(Error('media'))
  function finish(error){
   obj.removeEventListener(event,ok);obj.removeEventListener('error',bad)
   signal.removeEventListener('abort',bad)
   error?reject(error):resolve()
  }
  obj.addEventListener(event,ok,{once:true});obj.addEventListener('error',bad,{once:true})
  signal.addEventListener('abort',bad,{once:true})
  try{fn()}catch{bad()}
 })
}
async function produce(s){
 const {source,sb,ms,ctl:{signal}}=s
 let next=-1
 while(!signal.aborted){
  const now=target(s)
  if(now>=s.duration)return end(s)
  if(next<0||now>next+interval*3){
   // A high bitrate source can take longer to open than the remaining part of the current segment.
   const lead=s.start&&source.size/source.duration>1200000?10:0
   next=Math.floor(Math.min(s.duration-.01,now+lead)/interval)*interval
  }
  if(next>=s.duration-.001){
   if(!sb.updating&&ms.readyState==='open')ms.endOfStream()
   return
  }
  if(next-now>24){await new Promise(r=>setTimeout(r,500));continue}
  const part=await source.part(next)
  signal.throwIfAborted()
  if(next>48&&sb.buffered.length&&sb.buffered.start(0)<now-22){
   await waitFor(sb,'updateend',signal,()=>sb.remove(0,now-16))
  }
  sb.timestampOffset=next
  await waitFor(sb,'updateend',signal,()=>sb.appendBuffer(part.data))
  next+=interval
  if(!s.start&&next>=Math.min(interval*2,s.duration)){s.start=Date.now();enabled(true)}
  if(!s.start)text('hint','첫 구간을 미리 준비하고 있어요.')
  sync(s)
 }
}
async function start(url,started=0){
 reset()
 const s=room={url,start:started,ctl:new AbortController()},signal=s.ctl.signal
 enabled(false)
 $('start').disabled=true
 text('live','준비 중');show('영상을 준비하고 있어요','MEGA에서 영상 정보를 읽고 있어요.')
 text('status','이 브라우저에서 원본을 읽고 있어요.')
 try{
  if(!MS)throw Error('unsupported')
  const source=s.source=await reader(url,signal,({bytes,size,whole})=>{if(whole)text('hint','이 브라우저에서는 영상 전체를 먼저 읽어요.');text('bytes',(bytes/1048576).toFixed(1)+' / '+(size/1048576).toFixed(1)+' MiB')})
  signal.throwIfAborted()
  s.duration=source.duration
  text('format',source.ext.toUpperCase()+' · '+source.video+(source.audio?' / '+source.audio:''))
  text('name',source.title);text('time',fmt(s.duration));$('bar').max=s.duration
  if(target(s)>=s.duration)return end(s)
  show('재생 준비 중',started?'지금 방송 중인 구간을 읽고 있어요.':'첫 화면을 준비하고 있어요.')
  const ms=s.ms=new MS()
  const mime='video/mp4; codecs="avc1.42C01F'+(source.audio?',mp4a.40.2':'')+'"'
  if(!MS.isTypeSupported(mime))throw Error('unsupported')
  v.disableRemotePlayback=true
  v.addEventListener('error',()=>fail(s,Error('media')),{signal})
  v.addEventListener('playing',()=>{
   if(room!==s)return
   s.played=true;enabled(true);show();text('live','ON AIR')
   text('status','이 기기에서 MEGA 영상을 방송 시간에 맞춰 재생하고 있어요.')
  },{signal})
  v.addEventListener('waiting',()=>{if(s.played)text('status','다음 구간을 준비하고 있어요. 준비되면 방송 위치에 맞춰요.')},{signal})
  v.addEventListener('ended',()=>end(s),{signal})
  await waitFor(ms,'sourceopen',signal,()=>{v.src=s.src=URL.createObjectURL(ms)})
  ms.duration=s.duration;s.sb=ms.addSourceBuffer(mime)
  s.timer=setInterval(()=>sync(s),350)
  await produce(s)
 }catch(e){fail(s,e)}
}
$('form').onsubmit=e=>{
 e.preventDefault()
 const url=megaFile($('url').value)
 if(!url){text('status','키가 포함된 MEGA 파일 공유 링크를 입력해 주세요.');return}
 const stamp=Number($('stamp').value)
 if(stamp>Date.now()+3000){text('status','시작 코드와 현재 기기 시각을 확인해 주세요.');return}
 start(url,stamp)
}
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('code').value);text('copy','완료');setTimeout(()=>text('copy','복사'),1700)}
 catch{$('code').select();text('status','선택한 시작 코드를 복사해 주세요.')}
}
$('clear').onclick=()=>{reset();$('url').value='';$('stamp').value=''}
$('sync').onclick=$('resume').onclick=()=>{if(room){room.blocked=false;sync(room,true)}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&room)sync(room,true)})
$('audio').onclick=()=>{v.muted=!v.muted;if(!v.muted&&v.volume===0)v.volume=.8}
$('volume').oninput=()=>{v.volume=$('volume').value/100;v.muted=v.volume===0}
v.onvolumechange=()=>{text('audio',v.muted?'소리 켜기':'소리 끄기');$('volume').value=v.muted?0:Math.round(v.volume*100)}
$('join').onclick=()=>{
 if(!room?.start)return
 const id=crypto.randomUUID(),channel=new BroadcastChannel(id)
 const s=room
 channel.onmessage=()=>{if(room===s)channel.postMessage({url:s.url,start:s.start});channel.close()}
 setTimeout(()=>channel.close(),30000)
 window.open(location.href.split('#')[0]+'#join='+id,'_blank','noopener,noreferrer')
}
window.addEventListener('pagehide',stop)
reset()
if(!window.crossOriginIsolated||!window.SharedArrayBuffer)text('hint','이 브라우저에서는 512 MiB 이하 영상 전체를 먼저 읽어요.')
const join=location.hash.match(/^#join=([a-f0-9-]{36})$/)
if(join){
 try{history.replaceState(null,'',location.pathname)}catch{}
 const channel=new BroadcastChannel(join[1])
 text('status','이전 창에서 방송 정보를 받는 중이에요.')
 channel.onmessage=({data})=>{
  channel.close()
  const url=megaFile(data.url)
  if(!url||!Number.isFinite(data.start))return
  $('url').value=url
  start(url,data.start)
 }
 channel.postMessage('join')
 setTimeout(()=>{channel.close();if(!room&&!$('url').value)text('status','연결되지 않으면 같은 영상 링크와 방송 시작 코드를 입력해 주세요.')},10000)
}
