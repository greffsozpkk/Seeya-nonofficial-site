const assert=require('node:assert/strict');
const rows=require('../data/archive.json');
const {mergeArchive}=require('../src/shared/archive-data');
const {getFilteredArchive,archiveView,archiveDateLabel,archiveSourceAction}=require('../src/shared/views');
// Labels follow each destination, even when a card mixes video, press and event links.
for(const [url,label,type,eventState,expected] of [
 ['https://www.youtube.com/watch?v=example','출연 영상','news','scheduled','영상 보기'],
 ['https://gall.dcinside.com/board/view/?id=seeya&no=1','자료 글','variety','','게시글 보기'],
 ['https://v.daum.net/v/example','당시 보도','variety','','기사 읽기'],
 ['https://tickets.example.com/event/1','예매처 안내','concert','scheduled','안내 보기'],
 ['https://www.melon.com/album/detail.htm?albumId=1','앨범','album','','음원 듣기'],
 ['https://programs.sbs.co.kr/enter/show/vod/1/2','SBS','variety','','영상 보기'],
 ['https://example.com/reference','출연 자료','interview','','자료 보기']
])assert.equal(archiveSourceAction({url,label},{type,eventState}),expected);
assert(Array.isArray(rows));
assert.equal(new Set(rows.map(x=>x.id)).size,rows.length,'Duplicate record IDs');
assert.deepEqual(mergeArchive(rows),rows,'Loading must not alter canonical records');
for(const x of rows){
 assert(x.id&&x.title&&Array.isArray(x.members));
 assert(/^\d{4}-\d{2}-\d{2}$/.test(x.date),x.id+' missing date');
 assert.equal(new Date(x.date).toISOString().slice(0,10),x.date,x.id+' invalid date');
 for(const s of [x.source,...(x.additionalSources||[])])assert(['https:','http:'].includes(new URL(s.url).protocol),x.id+' source');
 if(x.dateBasis==='video-published'&&x.publishedDate)assert.equal(x.date,x.publishedDate,x.id+' publication date');
}
const state={query:'',year:'all',member:'all',type:'all',sort:'newest',page:1};
const sbs12=rows.filter(r=>r.id==='20260917-gyuri-yeonji-sbs12n');assert.equal(sbs12.length,1);assert.equal(sbs12[0].eventState,'completed');assert(!sbs12[0].title.includes('예정'));assert.equal(sbs12[0].songs.length,3);
const ena24=rows.find(r=>r.id==='20260929-gyuri-ena-kpopup-24');
assert.equal(ena24.eventState,'completed');
assert.equal(ena24.date,'2026-09-29');assert.equal(ena24.recordedDate,'2026-09-16');
assert(ena24.source.url.includes('YMRvsqIF7QM'),'Completed ENA broadcast must link the official performance clip');
for(const id of ['DQXhiJZBxX8','eNQWfc3T39U','nx2S5EZn24U'])assert(ena24.additionalSources.some(s=>s.url.includes(id)));
const charity=rows.find(r=>r.id==='20260920-gyuri-gwangju-charity');
assert.equal(charity.dateStatus,'confirmed');assert.equal(charity.eventState,'completed');
assert.equal(charity.songs.length,5);assert(charity.source.url.includes('PLVueUxApK8ng'));
assert.equal(rows.find(r=>r.id==='20260921-gyuri-mbc-noon-dj').eventState,'completed');
for(let day=22;day<=25;day++)assert.equal(rows.find(r=>r.id===`202609${day}-gyuri-mbc-noon-dj`).eventState,'completed');
assert.equal(rows.find(r=>r.id==='20260921-woosuk-festival').eventState,'completed');
assert.equal(rows.find(r=>r.id==='20260923-boram-btn-dream-22').episode,22);
for(let day=26;day<=27;day++)assert.equal(rows.find(r=>r.id===`202609${day}-gyuri-mbc-noon-dj`).eventState,'completed');
assert.equal(rows.find(r=>r.id==='20261004-gyuri-kbs-radioshow').eventState,'completed');
const busking=rows.find(r=>r.id==='20260928-yeonji-suseong-busking');
assert.equal(busking.eventState,'completed');assert(!busking.title.includes('예정'));
assert.equal(busking.date,'2026-09-28');assert.equal(busking.dateBasis,'event');
assert.equal(rows.find(r=>r.id==='20261002-seeya-yeongwol-garden').eventState,'completed');
const ghost39=rows.find(r=>r.id==='20260928-boram-sbsplus-ghost39');
assert.equal(ghost39.eventState,'completed');assert.equal(ghost39.date,'2026-09-28');
assert.equal(ghost39.source.publishedDate,'2026-09-29','Clip publication must not replace the broadcast date');
assert(rows.find(r=>r.id==='20260928-gyuri-double-film21').date==='2026-09-28','Use original reel date, not the later gallery repost');
// Live event records may progress from announced to completed, changed or cancelled.
for(const id of ['20261006-boram-dst-autumn','20261228-yeonji-avahair']){
 const event=rows.find(r=>r.id===id);assert(event);
 assert(['scheduled','completed','changed','cancelled'].includes(event.eventState));
 if(event.eventState==='completed')assert(!event.title.includes('출연 예정'));
}
assert.deepEqual(rows.find(r=>r.id==='20260929-boram-song-cover').members,['이보람'],'Credit the performer, not the original song singer');
assert(rows.find(r=>r.id==='20260921-gyuri-mbc-noon-dj').additionalSources.some(s=>s.url.includes('gMFepYmwpXk')&&s.publishedDate==='2026-09-28'));
assert(archiveDateLabel({date:'2021-02-22',dateBasis:'post-published'}).includes('게시글 작성일'));
const visible=rows.filter(r=>!r.hidden&&!r.mergedInto);
for(const sort of ['newest','oldest','added'])for(let page=1;page<=Math.ceil(visible.length/9);page++){
 const html=archiveView(rows,{...state,sort,page}).grid;
 assert(!html.includes('undefined'));assert(!html.includes('>null<'));
 assert.equal((html.match(/<article class="archive-card"/g)||[]).length,Math.min(9,visible.length-(page-1)*9),'Keep nine records per page');
}
// Every source must remain reachable after collapsing the long card body.
for(const record of visible){
 const html=archiveView(rows,{...state,record:record.id}).grid;
 assert(html.includes('<details class="archive-details">'),'Native disclosure must work without JavaScript');
 for(const source of [record.source,...(record.additionalSources||[])]){
  const url=new URL(source.url);
  if(url.hostname==='docs.google.com'&&url.pathname.startsWith('/spreadsheets/'))continue;
  const escaped=source.url.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  assert(html.includes(`href="${escaped}"`),record.id+' missing source after compact layout');
 }
}
const cultwo=rows.filter(x=>x.date==='2026-04-02'&&x.type==='radio'&&x.program.includes('컬투쇼'));
assert.equal(cultwo.length,1);assert.equal(cultwo[0].members.length,3);assert(cultwo[0].source.url.includes('ghw-gqpjAD8'));
assert.equal(rows.find(x=>x.id==='20260525-gyuri-namgyeoseo').members.length,3);
const btn=rows.filter(x=>x.date>='2026-01-01'&&x.date<='2026-09-12'&&x.title.includes('한밤의 꿈'));
assert.deepEqual(btn.map(x=>x.episode).sort((a,b)=>a-b),Array.from({length:20},(_,i)=>i+1));
assert(archiveDateLabel(btn.find(x=>x.episode===18)).includes('영상 게시일'));
const articles=rows.filter(x=>x.id.startsWith('v485-'));
assert(articles.length>=154,'Consolidated historic press records are missing');
// These reports are dated by the verified appearance. Keep the original publication dates.
const datedReports=new Map([
 ['v485-news-6bef923475de',['2009-05-14','방송일','2009-05-14']],
 ['v485-news-5c040a4e1e45',['2010-06-20','행사일','2010-06-20']],
 ['v485-news-4d629503882f',['2006-09-17','방송일','2006-09-17']],
 ['v485-news-859c35986984',['2006-11-12','행사일','2006-11-14']],
 ['v485-news-3f2d73537ddc',['2007-04-08','녹화일','2007-04-09']],
 ['v485-news-4005184fe592',['2007-04-30','행사일','2007-04-30']],
 ['v485-news-5221f5e2e956',['2007-07-09','행사일','2007-07-09']],
 ['v485-news-4b2a3cadad7b',['2007-12-25','행사일','2007-12-26']],
 ['v485-news-a1e8b4dec3ed',['2007-12-22','행사일','2007-12-23']]
]);
for(const [id,[date,label,published]] of datedReports){
 const x=articles.find(row=>row.id===id);
 assert.equal(x.date,date);
 assert.equal(x.publishedDate,published);
 assert(archiveDateLabel(x).includes(label));
}
for(const x of articles)if(!datedReports.has(x.id))assert(archiveDateLabel(x).includes('기사 게시일'));
// Keep each original article reachable under the verified activity category.
for(const type of new Set(articles.map(x=>x.type))){
 const seen=new Set();
 const press=getFilteredArchive(rows,{...state,type});
 for(let page=1;page<=Math.ceil(press.length/9);page++){
  for(const m of archiveView(rows,{...state,type,page}).grid.matchAll(/class="archive-source" href="([^"]+)"/g))seen.add(m[1].replace(/&amp;/g,'&'));
 }
 for(const x of articles.filter(x=>x.type===type))assert(seen.has(x.source.url),x.id+' unreachable through pagination');
}
assert.equal(rows.find(x=>x.id==='20260605-seeya-powerfm-environment').recordedDate,'2026-06-02');
assert.equal(rows.find(x=>x.id==='v487-2026-011').recordedDate,'2026-05-23');
console.log(`PASS: ${rows.length} canonical records; dates, sources, filters, pagination and preserved key appearances`);
