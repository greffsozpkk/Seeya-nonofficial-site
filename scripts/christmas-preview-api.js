'use strict';
const fs=require('node:fs'),crypto=require('node:crypto');
const {SERVICE,validateRequest_,changeRow_,publicList_,result_}=require('../integrations/christmas/Code.gs');

// Only for the loopback preview. The private store is outside both web roots.
module.exports=function previewApi(file){
 const failures=new Map();
 function read(){
  if(!fs.existsSync(file))return {key:crypto.randomBytes(32).toString('hex'),rows:[]};
  return JSON.parse(fs.readFileSync(file,'utf8'));
 }
 function save(q){
  validateRequest_(q);
  const store=read(),index=store.rows.findIndex(r=>r[0]===q.id);
  const prev=store.rows[index],last=failures.get(q.id);
  const attempts=last&&last.until>Date.now()?last.count:0;
  if(attempts>=8)throw Error('LIMIT');
  const digest=crypto.createHmac('sha256',store.key).update(q.id+'|'+q.proof).digest('base64');
  const row=changeRow_(q,prev,digest,()=>failures.set(q.id,{count:attempts+1,until:Date.now()+60000}),new Date().toISOString());
  if(row!==prev){
   store.rows[index<0?store.rows.length:index]=row;
   fs.writeFileSync(file+'.tmp',JSON.stringify(store),{mode:0o600});
   fs.renameSync(file+'.tmp',file);
  }
  return result_(row);
 }
 return async function handle(req,res){
  res.setHeader('Content-Type','application/json; charset=utf-8');
  const host=req.headers.host;
  if(!/^(?:localhost|127\.0\.0\.1):\d+$/.test(host) ||
     (req.method==='POST'&&req.headers.origin!=='http://'+host)){
   res.writeHead(403);res.end();return;
  }
  try{
   let body;
   if(req.method==='GET')body={entries:publicList_(read().rows)};
   else if(req.method==='POST'){
    let raw='';req.setEncoding('utf8');
    for await(const chunk of req){raw+=chunk;if(raw.length>5000)throw Error('INVALID');}
    body=save(JSON.parse(raw));
   }else throw Error('INVALID');
   res.end(JSON.stringify({ok:true,service:SERVICE,...body}));
  }catch(err){
   const code=['INVALID','MISSING','PASSWORD','LIMIT','CONFLICT'].includes(err.message)?err.message:'SERVER';
   res.end(JSON.stringify({ok:false,service:SERVICE,code}));
  }
 };
};
