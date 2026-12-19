'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {target,collect,probe,report} = require('./check-archive-links');
const {recordDetail}=require('../src/renewal/model');
const clip='https://www.youtube.com/watch?v=l9qd-YFAaHk';
const article='https://www.hankyung.com/article/123';
const sample={id:'demo',date:'2019-01-01',members:['씨야'],source:{label:'기사',url:article},
  additionalSources:[{label:'공연 영상',url:clip}]};
const response=(code,body='')=>new Response(body,{status:code});
test('check both source lists, deduplicate time links, skip hidden or unrelated records',()=>{
  const items=collect([sample,{source:{url:clip+'&t=15s'}},{source:{url:'https://youtu.be/l9qd-YFAaHk'}},
    {hidden:true,source:{url:article+'hidden'}},{source:{url:'https://www.youtube.com/channel/abc'}}]);
  assert.equal(items.length,2);
  assert.equal(items[1].links.size,3);
  for(const url of ['http://localhost/admin','https://www.hankyung.com@evil.invalid/','file:///etc','https://www.youtube.com.evil.invalid/watch?v=l9qd-YFAaHk'])
    assert.equal(target(url),undefined);
});
test('only explicit private or removed videos count, not embedding, age or login restrictions',async()=>{
  const video=target(clip);
  for (const [status,reason,state] of [
    ['LOGIN_REQUIRED','Private video','missing'],['ERROR','This video has been removed by the uploader','missing'],
    ['LOGIN_REQUIRED','Sign in to confirm your age','unknown'],['OK','','ok']
  ]) {
    const result=await probe(video,async url=>url.includes('oembed')?response(403):
      response(200,' '.repeat(850000)+JSON.stringify({playabilityStatus:{status,reason,playableInEmbed:false}})));
    assert.equal(result.state,state);
  }
  assert.equal((await probe(video,async()=>response(404))).state,'unknown');
  assert.equal((await probe(video,async()=>response(200,'{"title":"live"}'))).state,'ok');
});
test('blocked, redirected and unavailable articles stay distinct',async()=>{
  for(const code of [200,401,403,404,410,429,500]) {
    const result=await probe(target(article),async()=>response(code));
    assert.equal(result.state,code===200?'ok':([404,410].includes(code)?'missing':'unknown'));
  }
  assert.equal((await probe(target(article),async()=>response(200,'<title>삭제된 기사</title>'))).state,'unknown');
  let calls=0;
  const result=await probe(target(article),async()=>{calls++;return Response.redirect('https://other.invalid/news');});
  assert.equal(result.state,'unknown');
  assert.equal(calls,1);
  assert.equal((await probe(target(article),async()=>{throw Error();})).state,'unknown');
});
test('independent confirmations, recovery and a single contextual warning',()=>{
  const items=collect([sample]);
  items[0].result={state:'ok'};
  items[1].result={state:'missing',reason:'비공개 영상'};
  const check=(day,prev={})=>report(items,prev,new Date(Date.UTC(2026,11,day)).toISOString());
  const first=check(1);
  assert.equal(first.counts.missing,1);
  assert.equal(check(1,first).counts.down,0);
  const confirmed=check(8,first);
  assert.equal(confirmed.counts.down,1);
  const html=recordDetail(sample,new Set(confirmed.issues.flatMap(i=>i.links)));
  assert.equal(html.match(/원본이 내려간 자료예요\./g).length,1);
  assert.ok(html.includes('공연 영상 (내려감)') && html.includes(article));
  assert.ok(!recordDetail(sample).includes('원본이 내려간'));
  items[1].result={state:'unknown'};
  const uncertain=check(8,first);
  items[1].result={state:'missing'};
  assert.equal(check(15,uncertain).counts.down,0);
  items[1].result={state:'ok'};
  assert.equal(check(15,confirmed).issues.length,0);
});
test('solo history links resolve chronologically and the reunion period still targets 2020',()=>{
  const archive=new Map(require('../data/archive.json').map(r=>[r.id,r]));
  const html=require('../src/renewal/pages').history();
  const groups=[...html.matchAll(/<details class="solo-member"[^>]*>(.*?)<\/details>/gs)];
  assert.equal(groups.length,3);
  const years=new Set();
  for(const [,body] of groups) {
    const name=body.match(/<b>(.*?)<\/b>/)[1];
    let last='2011-01-30';
    for(const [,id] of body.matchAll(/href="\/archive\/record\/([^/]+)\/"/g)) {
      const row=archive.get(id);
      assert.ok(row && row.members.includes(name) && !row.hidden && row.date>=last && row.date<'2020',id);
      last=row.date;
      years.add(last.slice(0,4));
    }
    assert.ok(last.startsWith('2019'));
  }
  assert.equal(years.size,9);
  for(const kind of ['음원','OST','뮤지컬','영화','드라마']) assert.ok(html.includes('class="solo-kind">'+kind));
  assert.match(html,/from=2020-01-01&to=2020-12-31/);
});
