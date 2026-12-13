// Explicit local-only preview. Never imports Firebase or grants server permissions.
export function previewStore(config,callbacks,manager=false){
 const key='seeya-on-air-local-program-v2';
 const read=()=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
 const notify=()=>callbacks.event(read());
 if(manager&&!read())localStorage.setItem(key,JSON.stringify(window.SeeyaOnAir.editEvent(null,{type:'schedule',startsAt:Date.now()+600000,minutes:180},Date.now(),config)));
 const chatKey=key+'-chat',session=crypto.randomUUID(),tabKey=key+'-tab-'+session;
 const chat=()=>JSON.parse(localStorage.getItem(chatKey)||'null')||{};
 let paused=false;
 function notifyChat(){
  if(paused)return;
  const c=chat(),room=read();
  const same=room&&room.startsAt===c.start;
  callbacks.messages?.(same?c.rows:[]);
  callbacks.counts?.(same?{local:c.total}:{});
 }
 function notifyPresence(){
  if(!manager)return;
  const tabs=Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith(key+'-tab-')&&Date.now()-Number(localStorage.getItem(k))<30000).map(k=>[k,true]));
  callbacks.presence(Object.keys(tabs).length?{local:tabs}:{});
 }
 function heartbeat(){
  if(manager){notifyPresence();return;}
  const e=read(),time=Date.now();
  if(!paused&&e&&time>=e.startsAt&&time<e.endsAt)localStorage.setItem(tabKey,String(time));
  else localStorage.removeItem(tabKey);
 }
 const listener=e=>{
  if(e.key===key){notify();notifyChat();heartbeat();}
  if(e.key===chatKey)notifyChat();
  if(e.key?.startsWith(key+'-tab-'))notifyPresence();
 };
 window.addEventListener('storage',listener);notify();notifyChat();heartbeat();
 const timer=setInterval(heartbeat,5000);
 return {
  authorized:manager,uid:'local-preview',email:'로컬 체험',
  async edit(command,expected,time){
   const e=read();
   if(!manager||(e?.revision||0)!==expected)throw Error('목록이 변경되었습니다. 다시 시도해 주세요.');
   localStorage.setItem(key,JSON.stringify(window.SeeyaOnAir.editEvent(e,command,time,config)));
   notify();notifyChat();heartbeat();
  },
  pause(value){paused=value;heartbeat();if(!paused)notifyChat();},
  send(message){
   const e=read(),c=chat();
   if(!e||message.at<e.startsAt||message.at>=e.endsAt)throw Error('방송 시간이 아닙니다.');
   const prev=c.start===e.startsAt?c:{total:0,rows:[]},last=prev.rows.at(-1);
   if(last&&(message.at-last.at<3000||message.text===last.text&&message.at-last.at<30000))throw Error('전송 간격을 확인해 주세요.');
   localStorage.setItem(chatKey,JSON.stringify({start:e.startsAt,total:prev.total+1,rows:[...prev.rows.slice(-99),message]}));
   notifyChat();
  },
  async clearChat(endsAt){
   const e=read();
   if(!manager||!e||e.endsAt!==endsAt||Date.now()<endsAt)throw Error('종료된 방송을 다시 확인하세요.');
   localStorage.removeItem(chatKey);notifyChat();
  },
  close(){clearInterval(timer);localStorage.removeItem(tabKey);window.removeEventListener('storage',listener);}
 };
}
