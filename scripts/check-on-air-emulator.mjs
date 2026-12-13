// Isolated RTDB emulator only. No external URLs, production credentials or project data.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const ns='demo-seeya',base='http://127.0.0.1:9285/';
const asEmulatorUser=(user,admin=false)=>{
 const enc=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
 const iat=Math.floor(Date.now()/1000);
 return enc({alg:'none',typ:'JWT'})+'.'+enc({sub:user,user_id:user,aud:ns,iss:'https://securetoken.google.com/'+ns,iat,exp:iat+3600,auth_time:iat,email_verified:admin,firebase:admin?{sign_in_provider:'password',sign_in_second_factor:'totp'}:{sign_in_provider:'anonymous'}})+'.';
};
const viewer=asEmulatorUser('guest'),admin=asEmulatorUser('operator',true);
async function call(path,method,token,body,expected=true){
 const url=base+path+'.json?ns='+ns+(token==='owner'?'':'&auth='+encodeURIComponent(token));
 const res=await fetch(url,{redirect:'error',method,headers:{...(token==='owner'?{Authorization:'Bearer owner'}:{}),'Content-Type':'application/json'},body:JSON.stringify(body)});
 const value=await res.json();
 assert.equal(res.ok,expected,method+' '+path+' '+JSON.stringify(value).slice(0,130));
 if(!expected)assert([401,403].includes(res.status));
 return value;
}
await call('.settings/rules','PUT','owner',JSON.parse(fs.readFileSync('integrations/on-air/database.rules.json')));
const start=Date.now()-10000,end=start+90000;
const event={title:'demo',startsAt:start,endsAt:end,playlistVersion:'v1'};
const room='onAir/rooms/test',booking='onAir/events/test';
await call('onAir','PUT','owner',{admins:{operator:true},events:{test:event},rooms:{test:{blocks:{blocked:true}}}});
const at={'.sv':'timestamp'},counter='counts/'+start+'/guest';
const send=(id,text,ok=true)=>call(room,'PATCH',viewer,{['messages/'+id]:{nickname:'팬',text,at,uid:'guest'},'senders/guest':{id,at},[counter]:{'.sv':{increment:1}}},ok);
await call(room+'/counts/'+start,'GET',viewer,undefined,false);
await send('blank','  ',false);
await send('a','반가워요\n씨야!');
assert.equal(await call(room+'/'+counter,'GET',viewer),1);
await call(room+'/counts/'+start+'/other','GET',viewer,undefined,false);
await send('b','다음',false);
await call(room+'/'+counter,'PUT',viewer,2,false);
await call(room+'/counts/'+start,'GET',viewer,undefined,false);
const erase=(time,who=admin,ok=false)=>call(room,'PATCH',who,{messages:null,senders:null,counts:null,reports:null,clearedAt:time},ok);
await erase(end);
await new Promise(resolve=>setTimeout(resolve,3050));
await send('c','반가워요\n씨야!',false);
await send('d','다음');
assert.equal((await call(room+'/counts/'+start,'GET',admin)).guest,2);
const endsAt=Date.now();
await call(booking,'PUT',admin,{...event,endsAt});
await send('e','종료 후',false);
await erase(endsAt,viewer);
await erase(end);
await erase(endsAt,admin,true);
const result=await call(room,'GET','owner');
assert.deepEqual(result,{blocks:{blocked:true},clearedAt:endsAt});
console.log('PASS emulator: multiline, blank, cooldown, duplicate, count, unauthorized access, active/stale/ended cleanup, retained blocks.');
