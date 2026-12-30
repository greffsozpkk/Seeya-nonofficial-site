'use strict'
// A dedicated worker per active video. Keep the top-level page compatible
// with YouTube embeds (no cross-origin isolation or SharedArrayBuffer).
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
let core,input,preRoll,source,size,duration,missing
const block=4*1024*1024,cache=new Map(),pending=new Map()
function load(start){
 if(cache.has(start))return Promise.resolve(cache.get(start))
 if(pending.has(start))return pending.get(start)
 const end=Math.min(start+block,size)-1
 const task=source.downloadBuffer({start,end,forceHttps:true,maxConnections:3,
  initialChunkSize:1024*1024,maxChunkSize:2*1024*1024})
 .then(bytes=>{
  if(bytes.length!==end-start+1)throw Error('network')
  cache.set(start,bytes)
  if(cache.size>18)for(const key of cache.keys()){
   if(key>0&&key+block<size){cache.delete(key);break}
  }
  return bytes
 }).catch(e=>{throw Error(/quota|bandwidth|509/i.test(e.message)?'quota':'network')})
 .finally(()=>pending.delete(start))
 pending.set(start,task)
 return task
}
function mount(ext){
 const fs=core.FS
 input='/input/video.'+ext
 fs.mkdir('/input')
 fs.mount(fs.filesystems.WORKERFS,{blobs:[{name:'video.'+ext,data:{size}}]},'/input')
 const node=fs.lookupPath(input).node
 node.stream_ops={...node.stream_ops,read(stream,buffer,offset,length,pos){
  if(pos>=size||!length)return 0
  const start=Math.floor(pos/block)*block,bytes=cache.get(start)
  if(!bytes){
   missing??=start
   throw new fs.ErrnoError(29)
  }
  cache.delete(start);cache.set(start,bytes)
  const from=pos-start,n=Math.min(length,bytes.length-from)
  buffer.set(bytes.subarray(from,from+n),offset)
  return n
 }}
}
// Seek tables need not be adjacent to the data. Retry only the current
// short part after an out-of-window seek; never fill missing bytes with zeroes.
async function run(args){
 for(let attempt=0;attempt<14;attempt++){
  missing=null
  core.reset()
  core.setTimeout(90000)
  const code=core.exec('-nostdin','-hide_banner','-protocol_whitelist','file','-format_whitelist','mov,avi,flv,mpegts,asf,matroska,webm,mpeg,mpegvideo,m4v,3gp,3g2,mj2,mp4',...args)
  if(missing===null)return code
  await load(missing)
 }
 throw Error('seek')
}
async function init({url}){
 const {File}=await import('/on-air/direct/mega.js')
 source=File.fromURL(url)
 const request=source.api.fetch.bind(source.api)
 source.api.fetch=(u,opts={})=>request(u,{...opts,credentials:'omit',referrerPolicy:'no-referrer'})
 await source.loadAttributes()
 size=source.size
 const ext=source.name.split('.').pop().toLowerCase()
 if(!/^(ts|mts|m2ts|avi|flv|wmv|asf|mp4|mkv|webm|mov|mpg|mpeg|vob|3gp|m4v)$/.test(ext)||!size)throw Error('format')
 preRoll=ext==='avi'?10:0
 ;[core]=await Promise.all([loadCore(),load(0),load(Math.floor((size-1)/block)*block)])
 mount(ext)
 let video='',audio=''
 core.setLogger(({message:s})=>{
  const t=/Duration: (\d+):(\d+):([\d.]+)/.exec(s)
  if(t)duration=+t[1]*3600 + +t[2]*60 + +t[3]
  video ||= /Stream #0:.*Video: (\w+)/.exec(s)?.[1]||''
  audio ||= /Stream #0:.*Audio: (\w+)/.exec(s)?.[1]||''
 })
 await run(['-i',input])
 core.setLogger(()=>{})
 if(!video||!Number.isFinite(duration)||duration<=0||duration>43200)throw Error('probe')
 postMessage({type:'info',title:source.name.slice(0,200),ext,size,video,audio,duration})
}
async function segment({start,length}){
 const rate=size/duration
 const first=Math.floor(Math.max(0,start-preRoll-2)*rate/block)*block
 const end=Math.min(size,(start+length+2)*rate)
 if(end-first>56*1024*1024)throw Error('seek')
 for(let i=first;i<end;i+=block*3){
  await Promise.all([i,i+block,i+2*block].filter(at=>at<end).map(load))
 }
 // Overlap the next high-bitrate window with conversion. Skip the manager preview.
 if(length>=8&&rate>1200000){
  const ahead=Math.ceil(end/block)*block
  for(let at=ahead;at<Math.min(size,ahead+Math.min(4,Math.ceil(length*rate/block))*block);at+=block)load(at).catch(()=>{})
 }
 const result='part.mp4'
 const lead=Math.min(start,preRoll)
 const rc=await run(['-loglevel','error','-ss',String(start-lead),'-i',input,...(lead?['-ss',String(lead)]:[]),'-t',String(length),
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
 try{if(data.type==='init')await init(data);else await segment(data)}
 catch(e){postMessage({type:'error',reason:['network','quota','format','probe','convert','empty','seek'].includes(e.message)?e.message:'worker'})}
}
