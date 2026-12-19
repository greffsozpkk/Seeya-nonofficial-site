'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const connect=require('../src/client/christmas-service');
const T=require('../src/shared/christmas-tree'),songs=T.catalog();
const {SERVICE,validateRequest_,changeRow_,publicList_}=require('../integrations/christmas/Code.gs');
const preview=require('./christmas-preview-api');
const uuid=()=>crypto.randomUUID();
async function check(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tree-qa-')),file=path.join(dir,'tree.json');
 let handler=preview(file);
 const server=http.createServer((req,res)=>handler(req,res));
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const origin='http://127.0.0.1:'+server.address().port;
  const secret=uuid(),api='/christmas/test/api';
  async function transport(url,options){
   assert(!options.body?.includes(secret),'No cleartext password in POST');
   return fetch(origin+url,{...options,headers:{...options.headers,Origin:origin}});
  }
  const a=connect(api,songs,transport),b=connect(api,songs,transport);
  const request={id:uuid(),requestId:uuid(),action:'create',nickname:'0012',songTitle:'=1+2',message:'테스트 가사'};
  assert.deepEqual(await a.list(),[]);
  const [first,replayed]=await Promise.all([a.change(request,secret),a.change(request,secret)]);
  assert.deepEqual(first,replayed);
  handler=preview(file);
  assert.deepEqual(await b.list(),[first]);
  assert.equal(first.nickname,'0012');assert.equal(first.songTitle,'=1+2');
  const saved=JSON.parse(fs.readFileSync(file,'utf8'));
  assert(!JSON.stringify(saved).includes(secret));
  assert.equal(saved.rows[0][2][0],'\u200b');
  const result=await (await fetch(origin+api)).json();
  for(const v of [saved.key,saved.rows[0][9],request.requestId])assert(!JSON.stringify(result).includes(v));
  const edit={...request,action:'edit',requestId:uuid(),revision:1,message:'수정 확인',songTitle:songs[0].title,songId:songs[0].id};
  await assert.rejects(b.change(edit,'incorrect'),{code:'PASSWORD'});
  const edited=await b.change(edit,secret);
  assert.equal(edited.createdAt,first.createdAt);assert.equal(edited.revision,2);
  assert.equal(edited.songId,songs[0].id);
  assert.deepEqual(await a.list(),[edited]);
  await assert.rejects(a.change({...edit,requestId:uuid()},secret),{code:'CONFLICT'});
  const remove={id:first.id,requestId:uuid(),action:'delete',revision:2};
  await assert.rejects(b.change(remove,'incorrect'),{code:'PASSWORD'});
  assert.deepEqual(await a.list(),[edited]);
  await b.change(remove,secret);await b.change(remove,secret);
  await assert.rejects(a.change(request,secret),{code:'MISSING'});
  assert.deepEqual(await a.list(),[]);
  assert(!fs.readFileSync(file,'utf8').includes(edited.message));
  const q={...request,service:SERVICE,proof:'a'.repeat(64)};
  for(const invalid of [{service:'other'},{nickname:' '},{message:'가'.repeat(81)},{songId:'not a video'},{songTitle:''},{requestId:'x'}]){
   assert.throws(()=>validateRequest_({...q,...invalid}),/INVALID/);
  }
  const hidden=changeRow_(q,null,'digest',()=>{},new Date().toISOString());
  hidden[10]='숨김';assert.deepEqual(publicList_([hidden]),[]);
  assert.throws(()=>changeRow_(edit,hidden,'digest',()=>{},new Date().toISOString()),/MISSING/);
  console.log('Shared tree OK: concurrent retries, two clients, persistence, password checks, edit conflict, deletion, privacy and hidden rows.');
 }finally{
  server.close();fs.rmSync(file,{force:true});fs.rmdirSync(dir);
 }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
