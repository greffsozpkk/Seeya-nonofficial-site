'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const page='recap/2026/my/';
const stats=JSON.parse(read(page+'song-stats.json'));
const year=JSON.parse(read('recap/2026/year.json'));
const data=JSON.parse(read('archive/stats/index.html').match(/id="stats-data">([\s\S]*?)<\/script>/)[1]);
const home=read('index.html'),selection=read('recap/index.html'),sitemap=read('sitemap.xml');
assert.match(home,/<a class="sa-recap-banner" href="\/recap\/">/);
assert.deepEqual(home.match(/href="\/recap\/[^"]*"/g),['href="/recap/"']);
assert(!sitemap.includes('/recap/2026/my-test/'));
for(const route of ['','2026/','2026/monthly/','2026/my/']){
  if(route)assert(selection.includes('href="./'+route+'"'));
  const url='https://seeya-fanpage.com/recap/'+route;
  const html=read('recap/'+route+'index.html');
  assert.doesNotMatch(html,/noindex|my-test\//);
  assert(html.includes('rel="canonical" href="'+url+'"'));
  assert(sitemap.includes('<loc>'+url+'</loc>'));
}
for(const [alias,target] of [['test','2026'],['monthly','2026/monthly'],['2026/my-test','2026/my']]){
  const redirect=read('recap/'+alias+'/index.html');
  assert(!redirect.includes('noindex'));
  assert(redirect.includes("location.replace('/recap/"+target+"/'+location.search+location.hash)"));
}
assert(read('recap/2026/monthly/index.html').includes('href="/recap/2026/my/"'));
assert(read('recap/2026/monthly/monthly.js').includes('href="/recap/2026/my/"'));
assert(read('recap/2026/recap.js').includes('href="./my/"'));
assert.equal(stats.until,year.until);
assert.equal(stats.songs.length,75);
assert.equal(stats.releases.length,18);
assert.equal(stats.stops.length,8);
const active=new Set(data.years['2026']);
assert.equal(stats.activities.length,active.size);
const activities=new Map(stats.activities.map(a=>[a.id,a]));
for(const i of active){
  const {id,date,title}=data.records[i];
  const members=Object.keys(data.members).filter(name=>data.members[name].includes(i));
  assert.deepEqual(activities.get(id),{id,date,title,members});
  assert(fs.existsSync(path.join(root,'archive/record',id,'index.html')));
}
for(const r of JSON.parse(read('recap/2026/months.json')).releases){
  if(r.artist!=='씨야')assert(fs.existsSync(path.join(root,page,'covers',r.cover+'.jpg')));
}
const archive=new Map(require('../data/archive.json').map(r=>[r.id,r]));
const tour=new Map(stats.stops.map(s=>[s.archiveId,s.city]));
const ids=new Set();
for(const v of stats.videos){
  assert.match(v.video,/^[\w-]{11}$/);
  assert(!ids.has(v.video)&&activities.has(v.record)&&v.title);
  ids.add(v.video);
  const record=archive.get(v.record);
  assert([record.source,...record.additionalSources||[]].some(x=>x?.url?.includes(v.video)));
  assert(v.date>=record.date&&v.date<=(record.endDate||record.date));
  assert.equal(v.city,tour.get(v.record));
}
for(const id of tour.keys())assert(stats.videos.some(v=>v.record===id));
assert(fs.existsSync(path.join(root,page,'covers/20260906-gyuri-our-love-part2-mv.jpg')));
console.log('Personal recap videos:',ids.size,'including',stats.videos.filter(v=>v.city).length,'THE FAN clips');
const counts=new Map(data.songs.map(s=>['/music/stages/'+s.id+'/',new Set(s.items.filter(i=>active.has(i))).size]));
for(const s of [...stats.songs,...stats.releases]){
  assert.equal(s.count,s.url?counts.get(s.url):0);
  if(s.url)assert(fs.existsSync(path.join(root,s.url,'index.html')));
  if(s.rank)assert.equal(year.top[s.rank-1].count,s.count);
}
assert.deepEqual(stats.songs.filter(s=>s.rank).sort((a,b)=>a.rank-b.rank).map(s=>[s.title,s.count]),year.top.map(s=>[s.name,s.count]));
assert(stats.releases.filter(s=>!s.id.startsWith('release-')&&s.title!=='그럼에도, 우린').every(s=>!s.url&&!s.count&&s.date));
for(const t of stats.stops)assert(fs.existsSync(path.join(root,t.url,'index.html')));

// Exercise the shipped diary adapter without touching a browser's storage.
const windowStub={};
require('node:vm').runInNewContext(read(page+'diary.js'),{window:windowStub,crypto:require('node:crypto'),URL});
const P=require('../src/shared/passport'),X=require('../src/shared/passport-extra');
let raw=null;
const storage={getItem:()=>raw,setItem:(k,v)=>{assert.equal(k,P.KEY);raw=v}};
const plan=(year,note,visits)=>windowStub.myRecapDiary.plan(storage,{year,note,visits});
const first=plan('2008','처음',stats.stops.slice(0,1));
assert.equal(raw,null);
first.commit();
const original=P.storage(storage).get().entries.find(e=>e.kind==='concert');
const second=plan('2010','수정',stats.stops.slice(0,2));
assert.equal(second.missing.length,1);
second.commit();
plan('2010','다시 수정',stats.stops.slice(0,2)).commit();
const state=P.storage(storage).get();
assert.equal(state.profile.since,'2008');
assert.equal(state.entries.length,3);
assert.deepEqual(X.tourEntries(stats.stops[0],state.entries),[original]);
assert.equal(X.tourEntries(stats.stops[1],state.entries).length,1);
assert.equal(state.entries.find(e=>e.kind==='story').note,'다시 수정');
console.log('Personal recap OK:',stats.until,'· 75 tracks, 18 releases, 8 dates, diary update and stamp deduplication');
