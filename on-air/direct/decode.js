'use strict'
// Pin the same @ffmpeg/core 0.12.10 files as the local playback test.
// Load only on play. No video URL, file key or referrer is sent to the CDN.
async function asset(name,hash){
 for(const host of ['https://cdn.jsdelivr.net/npm','https://unpkg.com']){
  try{
   const r=await fetch(host+'/@ffmpeg/core@0.12.10/dist/umd/ffmpeg-core.'+name,{
    integrity:'sha256-'+hash,credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(45000)
   })
   if(r.ok)return await r.arrayBuffer()
  }catch{}
 }
 throw Error('worker')
}
async function loadCore(){
 const [script,wasmBinary]=await Promise.all([
  asset('js','smarW5UlVYgd1jEGY5hplKGCrLK3/yXPEKJfejesKyE='),
  asset('wasm','n1eUelvVMNjwDFs/LLKjSS+qfl2CMxU0LWqGVtCmt7c=')
 ])
 const url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}))
 try{importScripts(url)}finally{URL.revokeObjectURL(url)}
 return createFFmpegCore({wasmBinary})
}
let core,input,remoteError,preRoll
// FFmpeg's synchronous, seekable input backed by byte ranges fetched by the viewer.
function mount(size,box,ext){
 const fs=core.FS
 const status=new Int32Array(box,0,2), data=new Uint8Array(box,8)
 let start=-1,limit=0
 fs.mkdir('/input')
 input='/input/video.'+ext
 fs.mount(fs.filesystems.WORKERFS,{blobs:[{name:'video.'+ext,data:{size}}]},'/input')
 const node=fs.lookupPath(input).node
 node.stream_ops={...node.stream_ops,read(stream,buffer,offset,length,pos){
  if(pos>=size||!length)return 0
  if(pos<start||pos>=limit){
   start=Math.floor(pos/data.length)*data.length
   Atomics.store(status,0,0)
   postMessage({type:'range',start})
   if(Atomics.wait(status,0,0,90000)==='timed-out'||Atomics.load(status,0)!==1){
    remoteError=true;throw new fs.ErrnoError(29)
   }
   limit=start+status[1]
  }
  const n=Math.min(length,limit-pos)
  buffer.set(data.subarray(pos-start,pos-start+n),offset)
  return n
 }}
}
function run(args){
 core.reset()
 core.setTimeout(90000)
 const code=core.exec('-nostdin','-hide_banner','-protocol_whitelist','file','-format_whitelist','mov,avi,flv,mpegts,asf,matroska,webm,mpeg,mpegvideo,m4v,3gp,3g2,mj2,mp4',...args)
 if(remoteError)throw Error('network')
 return code
}
async function init({size,box,ext,blob}){
 preRoll=ext==='avi'?10:0
 core=await loadCore()
 if(blob){
  const fs=core.FS
  input='/input/video.'+ext
  fs.mkdir('/input')
  fs.mount(fs.filesystems.WORKERFS,{blobs:[{name:'video.'+ext,data:blob}]},'/input')
 }else mount(size,box,ext)
 let video='',audio='',duration=0
 core.setLogger(({message:s})=>{
  const t=/Duration: (\d+):(\d+):([\d.]+)/.exec(s)
  if(t)duration=+t[1]*3600 + +t[2]*60 + +t[3]
  video ||= /Stream #0:.*Video: (\w+)/.exec(s)?.[1]||''
  audio ||= /Stream #0:.*Audio: (\w+)/.exec(s)?.[1]||''
 })
 run(['-i',input])
 core.setLogger(()=>{})
 if(!video||!Number.isFinite(duration)||duration<=0)throw Error('probe')
 postMessage({type:'info',video,audio,duration})
}
function segment({start,length,audio}){
 const result='part.mp4'
 // AVI indexes may start on an undecodable frame. Decode from an earlier keyframe.
 const lead=Math.min(start,preRoll)
 const rc=run(['-loglevel','error','-ss',String(start-lead),'-i',input,...(lead?['-ss',String(lead)]:[]),'-t',String(length),
 '-map','0:v:0','-map','0:a:0?','-map_metadata','-1','-map_chapters','-1',
 '-vf',(preRoll?'fps=30:start_time=0,':'')+'scale=min(640\\,iw):-2,format=yuv420p','-c:v','libx264','-threads','1','-preset','ultrafast','-crf','23','-profile:v','baseline','-level:v','3.1','-bf','0','-g','60',
 '-af','aresample=async=1:first_pts=0','-c:a','aac','-ar','48000','-ac','2','-b:a','128k',
 '-movflags','+empty_moov+frag_keyframe+default_base_moof','-y',result])
 if(rc)throw Error('convert')
 const data=core.FS.readFile(result)
 core.FS.unlink(result)
 if(data.length<1500)throw Error('empty')
 postMessage({type:'part',start,data},[data.buffer])
}
onmessage=async({data})=>{
 try{if(data.type==='init')await init(data);else segment(data)}
 catch(e){postMessage({type:'error',reason:['network','probe','convert','empty'].includes(e.message)?e.message:'worker'})}
}
