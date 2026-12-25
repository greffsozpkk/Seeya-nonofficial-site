import worker,{parseFeed,combine} from './worker.mjs';
import assert from 'node:assert/strict';
const now='2026-12-24T07:00:00Z',old='2026-12-24T05:00:00Z';
const rows=Array.from({length:9},(_,i)=>({id:'test-look-'+i,no:i+1,title:'a',likes:12}));
const xml='<entry><yt:channelId>UC_naRJKw5Isgpv5nF8yNXLw</yt:channelId><yt:videoId>test-look-9</yt:videoId><title>[남규리 첫눈이 뭐길래 L👀K #10] test</title><media:starRating count="71" average="5.00"/></entry>';
const next=parseFeed(xml);
assert.equal(next.length,1);
assert.equal(parseFeed(xml.replace('UC_na','OTHER')).length,0);
assert.equal(parseFeed(xml.replace('count="71"','count="0"')).length,0);
const one=combine(null,{asOf:old,rows},next,now);
assert.equal(one.rows.length,10);
assert.equal(one.rows.at(-1).likes,71);
assert.equal(Date.parse(one.oldest),Date.parse(old));
assert.deepEqual(combine(one,null,[],now),one);
assert.equal(combine(one,null,[{...rows[0],id:'test-look-X',likes:3}],now).rows[0].likes,12);
assert.throws(()=>combine(null,null,[],now));
console.log('PASS: matching, incomplete responses, new entries, changed IDs, old counts');

const recent={asOf:new Date().toISOString(),rows};
assert.equal(combine(null,recent,[{...rows[0],likes:1}],recent.asOf).rows[0].likes,12);
const original=globalThis.fetch;
let snapshot=combine(null,{asOf:old,rows},[],now);
const env={LOOKS:{get:async()=>snapshot,put:async(_,value)=>{snapshot=JSON.parse(value)}}};
try{
  for (const [source,likes] of [['channel_id',89],['playlist_id=UULF',87],['playlist_id=UU_',93]]){
    globalThis.fetch=async url=>url.includes(source)
      ?new Response(xml.replace('71',String(likes)))
      :new Response('',{status:503});
    await worker.scheduled({},env);
    assert.equal(snapshot.rows.length,10);
    assert.equal(snapshot.rows[9].likes,likes);
    assert.equal(Date.parse(snapshot.oldest),Date.parse(old));
    await new Promise(resolve=>setTimeout(resolve,5));
  }
  globalThis.fetch=async url=>url.includes('githubusercontent')?Response.json({asOf:old,rows}):
    url.includes('channel_id')?new Response(xml):new Response(xml.replace('71','42'));
  await worker.scheduled({},env);
  assert.equal(snapshot.rows[9].likes,71);
  const before=snapshot;
  globalThis.fetch=async()=>new Response('',{status:503});
  await assert.rejects(worker.scheduled({},env),/No new/);
  assert.equal(snapshot,before);
  const res=await worker.fetch(new Request('https://example.org/status.json'),env);
  assert.deepEqual(await res.json(),before);
  globalThis.fetch=async url=>url.includes('githubusercontent')?Response.json(recent):new Response('<feed/>');
  await worker.scheduled({},env);
  assert.equal(Date.parse(snapshot.rows[0].asOf),Date.parse(recent.asOf));
  assert.equal(snapshot.rows.length,10);
  const newest={asOf:new Date().toISOString(),rows:rows.map(r=>({...r,likes:19}))};
  globalThis.fetch=async (url,opts)=>{
    if(url.includes('api.github.com')&&opts.headers.Accept==='application/vnd.github.raw+json')return Response.json(newest);
    return url.includes('githubusercontent')?Response.json(recent):new Response('',{status:503});
  };
  await worker.scheduled({},env);
  assert.equal(snapshot.rows[0].likes,19);
  assert.equal(snapshot.rows.length,10);
  console.log('PASS: channel, playlist, uploads, source priority, retained snapshot, recovery from API');
}finally{globalThis.fetch=original}
