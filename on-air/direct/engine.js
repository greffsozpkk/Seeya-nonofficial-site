import {File} from './mega.js'
const block=4*1024*1024
export const interval=8
export async function reader(url,signal,report){
 const streaming=window.crossOriginIsolated&&!!window.SharedArrayBuffer
 const file=File.fromURL(url)
 file.api=new file.api.constructor()
 const raw=file.api.fetch.bind(file.api)
 file.api.fetch=(input,options={})=>raw(input,{...options,credentials:'omit',referrerPolicy:'no-referrer',signal:options.signal&&AbortSignal.any?AbortSignal.any([options.signal,signal]):signal})
 await file.loadAttributes()
 signal.throwIfAborted()
 const ext=file.name.split('.').pop().toLowerCase(),size=file.size
 if(!/^(ts|mts|m2ts|avi|flv|wmv|asf|mp4|mkv|webm|mov|mpg|mpeg|vob|3gp|m4v)$/.test(ext))throw Error('format')
 const cache=new Map(),last=Math.floor((size-1)/block)*block
 let bytes=0,quota=false
 function get(start){
  if(cache.has(start)){
   const data=cache.get(start);cache.delete(start);cache.set(start,data);return data
  }
  const end=Math.min(start+block,size)-1
  const job=file.downloadBuffer({start,end,forceHttps:true,maxConnections:3,initialChunkSize:1024*1024,maxChunkSize:2*1024*1024})
   .then(arr=>{
    if(arr.length!==end-start+1)throw Error('network')
    bytes+=arr.length
    if(!signal.aborted)report({bytes,size,ext})
    return arr
   }).catch(e=>{
    cache.delete(start)
    if(/quota|bandwidth|509/i.test(e.message))quota=true
    return null
   })
  cache.set(start,job)
  if(cache.size>18)for(const key of cache.keys())if(key!==0&&key!==last){cache.delete(key);break}
  return job
 }
 const box=streaming?new SharedArrayBuffer(block+8):null
 const state=streaming&&new Int32Array(box,0,2),data=streaming&&new Uint8Array(box,8)
 const worker=new Worker('./decode.js')
 let active,info,broken=false
 function reject(reason){active?.reject(Error(reason));active=null}
 signal.addEventListener('abort',()=>{worker.terminate();cache.clear();reject('cancel')},{once:true})
 worker.onerror=e=>{e.preventDefault();broken=true;reject('worker')}
 worker.onmessage=async({data:m})=>{
  if(signal.aborted)return
  if(m.type==='range'){
   const pending=get(m.start)
   // Fetch ahead only during sequential reads, leaving random seeks inexpensive.
   if(info&&m.start!==last&&!quota){
    const n=size/info.duration>1200000?4:1
    for(let i=1;i<=n&&m.start+i*block<=last;i++)get(m.start+i*block)
   }
   const arr=await pending
   if(signal.aborted)return
   if(!arr){worker.terminate();reject(quota?'quota':'network');return}
   data.set(arr)
   state[1]=arr.length
   Atomics.store(state,0,1);Atomics.notify(state,0)
  }else if(m.type==='error')reject(m.reason)
  else {active?.resolve(m);active=null}
 }
 function request(message){
  return new Promise((resolve,reject)=>{
   signal.throwIfAborted()
   if(broken)throw Error('worker')
   active={resolve,reject}
   worker.postMessage(message)
  })
 }
 let blob
 if(streaming){
  get(0)
  if(last)get(last)
 }else{
  // Some browsers cannot enable isolation. Stage a bounded Blob in the viewer only.
  if(size>512*1024*1024)throw Error('large')
  report({bytes:0,size,ext,whole:true})
  const pieces=[]
  for(let i=0;i<=last;i+=block*3){
   signal.throwIfAborted()
   const batch=await Promise.all([i,i+block,i+block*2].filter(k=>k<=last).map(get))
   if(batch.some(v=>!v))throw Error(quota?'quota':'network')
   pieces.push(new Blob(batch))
   cache.clear()
  }
  blob=new Blob(pieces)
 }
 info=await request({type:'init',ext,size,box,blob})
 return {...info,ext,size,title:file.name.slice(0,200),part:start=>request({type:'part',start,length:Math.min(interval,info.duration-start)})}
}
