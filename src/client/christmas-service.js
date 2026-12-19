'use strict';
const T=require('../shared/christmas-tree');
const SERVICE='seeya-christmas-test-2026-v1';
const messages={
 PASSWORD:'가사 비밀번호가 맞지 않습니다.',
 LIMIT:'비밀번호를 여러 번 틀렸습니다. 1분 뒤 다시 시도해 주세요.',
 MISSING:'이미 삭제되었거나 숨겨진 가사입니다.',
 CONFLICT:'다른 곳에서 먼저 수정했습니다. 최신 가사를 다시 열어 주세요.',
 INVALID:'제목, 가사, 작성자 이름을 확인해 주세요.',
 SETUP:'공동 트리 저장소를 준비 중입니다.',
 BUSY:'다른 가사를 저장 중입니다. 잠시 후 다시 시도해 주세요.'
};
async function proofFor(id,password){
 const encoder=new TextEncoder();
 const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
 const salt=encoder.encode(SERVICE+'|'+id);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},key,256);
 return Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,'0')).join('');
}
function connect(endpoint,songs,request=fetch){
 const local=endpoint==='/christmas/test/api';
 if(!local&&!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint))throw Error('공동 트리 주소를 확인해 주세요.');
 function parse(entry){
  // A changed catalog must not erase a title or attach an unrelated video.
  if(typeof entry?.songTitle!=='string'||!entry.songTitle.trim()||entry.songTitle.length>80)throw Error();
  const {id,songTitle,message,nickname,createdAt,revision}=entry;
  const clean={id,songTitle,message,nickname,createdAt,revision};
  if(songs.some(s=>s.id===entry.songId&&s.title===songTitle))clean.songId=entry.songId;
  if(!T.validate(clean,songs)||!Number.isSafeInteger(revision)||revision<1)throw Error();
  return clean;
 }
 async function call(payload){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),35000);
  try{
   const options={credentials:'omit',signal:controller.signal};
   if(payload)Object.assign(options,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({...payload,service:SERVICE})});
   const response=await request(payload?endpoint:endpoint+'?t='+Date.now(),options);
   if(!response.ok)throw Error();
   const data=await response.json();
   if(data.service!==SERVICE)throw Error();
   if(!data.ok)throw Object.assign(Error(messages[data.code]||'저장소에서 요청을 처리하지 못했습니다.'),{code:data.code});
   if(!payload){
    const entries=data.entries.map(parse);
    if(new Set(entries.map(e=>e.id)).size!==entries.length)throw Error();
    return entries;
   }
   if(payload.action==='delete'&&data.id===payload.id)return null;
   if(data.entry?.id!==payload.id)throw Error();
   return parse(data.entry);
  }catch(e){
   if(Object.hasOwn(messages,e.code))throw e;
   throw Error(payload?'저장 결과를 확인하지 못했습니다. 같은 내용으로 다시 시도해 주세요.':'공동 트리를 불러오지 못했습니다. 다시 불러와 주세요.');
  }finally{clearTimeout(timer);}
 }
 return {local,list:()=>call(),async change(payload,password){
  if(!crypto.subtle)throw Error('보안 연결에서만 가사를 저장할 수 있습니다.');
  const proof=await proofFor(payload.id,password);
  return call({...payload,proof});
 }};
}
module.exports=connect;
