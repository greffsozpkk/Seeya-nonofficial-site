'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {calendar,esc}=require('../../src/renewal/model');
const select=require('../../src/renewal/today-selection');
process.chdir(path.resolve(__dirname,'../..'));
const read=p=>fs.readFileSync(p,'utf8');
const records=require('../../data/archive.json').filter(r=>!r.hidden&&r.status!=='hidden');
const pages=require('../../build-manifest.json').renewalRelease.pages;
const site='https://seeya-fanpage.com',map=read('sitemap.xml');
const urls=new Set([...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]));
const seen=new Set();
function size(bytes){
 if(bytes.toString('ascii',1,4)==='PNG')return [bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
 assert.equal(bytes.readUInt16BE(0),0xffd8);
 for(let i=2;i+9<bytes.length;i+=2+bytes.readUInt16BE(i+2)){
  if([0xc0,0xc1,0xc2].includes(bytes[i+1]))return [bytes.readUInt16BE(i+7),bytes.readUInt16BE(i+5)];
 }
 throw Error('JPEG header missing');
}
function check(file,r){
 const url=site+'/'+file.replace(/index\.html$/,''),head=read(file).split('</head>')[0];
 assert(urls.has(url),url);
 assert.equal(head.match(/rel="canonical"/g)?.length,1,file);
 assert(head.includes('rel="canonical" href="'+url+'"'),file);
 const props={};
 for(const [,k,v] of head.matchAll(/<meta (?:property|name)="(og:[^"]+|twitter:card)" content="([^"]+)"/g)){
  assert(!props[k],file+' duplicate '+k);props[k]=v;
 }
 for(const k of ['title','description','image','image:alt'])assert(props['og:'+k],file+' '+k);
 assert.equal(props['og:type'],r?'article':'website');
 assert.equal(props['og:locale'],'ko_KR');assert.equal(props['og:site_name'],'씨야 아카이브');
 assert.equal(props['og:url'],url);assert.equal(props['twitter:card'],'summary_large_image');
 assert.equal(props['og:image:width'],'1200');assert.equal(props['og:image:height'],'630');
 if(r){
  assert.equal(props['og:title'],esc(r.title+' | 씨야 아카이브'));
  assert(props['og:description'].startsWith(r.date+' · '));
 }
 const img=new URL(props['og:image']);
 assert.equal(img.origin,site);assert(img.pathname.startsWith('/og/'));
 if(file==='theme/index.html'||file==='theme/example/index.html'){
  assert.equal(img.pathname,'/og/theme.jpg');
  assert(head.includes('name="twitter:image" content="'+props['og:image']+'"'));
 }else{
  assert.notEqual(img.pathname,'/og/theme.jpg');
  assert(!seen.has(img.pathname),img.pathname);seen.add(img.pathname);
 }
 const b=fs.readFileSync(img.pathname.slice(1));
 assert.deepEqual(size(b),[1200,630]);assert(b.length<=320*1024);
}
for(const file of pages)check(file);
for(const r of records)check('archive/record/'+r.id+'/index.html',r);
assert.equal([...urls].filter(u=>u.startsWith(site+'/archive/record/')).length,records.length);
const html=read('today/index.html'),data=JSON.parse(html.match(/id="today-share-data" type="application\/json">([^<]+)</)[1]);
assert.equal(data.date,calendar.koreaDate());
assert(html.includes('/og/today/'+data.date.replaceAll('-','')+'.png'));
assert(fs.existsSync(data.cover.slice(1)),data.album);
assert(html.indexOf('SONG FOR TODAY')<html.indexOf('id="today-card-open"'));
assert(html.indexOf('id="today-card-open"')<html.indexOf('운세와 추천곡은'));
assert(!read('index.html').includes('today-card-open'));
assert(read('archive/index.html').includes('id="record-share"'));
const home=read('index.html');
assert(!home.includes('href="/archive/?record='));
const linked=[...home.matchAll(/href="\/archive\/record\/([^/"]+)\/"/g)];
for(const [,id] of linked)assert(records.some(r=>r.id===id),'Invalid home share link '+id);
if(home.includes('이 기록 살펴보기'))assert(linked.length);
const sample=select([{date:'2020-12-31'}],'2026-01-01');
assert(!sample.exact&&sample.memories.length===1);
console.log('PASS static social HTML, dimensions, canonical and sitemap:',pages.length,'pages,',records.length,'records,',data.date);
