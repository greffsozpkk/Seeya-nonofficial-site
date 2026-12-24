'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {daysSince}=require('../src/renewal/home-days');
const {songs}=require('../src/shared/stage-data');
const root=path.resolve(__dirname,'..');
const yearEnd='2026-12-31';
function hasVideo(record,video){
 return [record.source,...(record.additionalSources||[])].some(source=>{
  if(!source?.url||!URL.canParse(source.url))return false;
  const url=new URL(source.url);
  return /(^|\.)(?:youtube\.com|youtu\.be)$/.test(url.hostname) &&
    (url.searchParams.get('v')===video||url.pathname.split('/').includes(video));
 });
}
function numbers({rows,today,statsData},editorial){
 const index=new Map(rows.map(row=>[row.id,row]));
 for(const {scenes} of editorial.members){
  for(const [,,id,video] of scenes){
   const r=index.get(id);
   if(!r||video&&!hasVideo(r,video))throw Error('Check member source '+id);
  }
 }
 if(editorial.months.length!==12)throw Error('Expected 12 recap months');
 for(const [i,m] of editorial.months.entries()){
  if(!m.videos[m.lead])throw Error('Missing featured video for month '+(i+1));
  for(const {id,video} of m.videos){
   const r=index.get(id);
   if(!r||!hasVideo(r,video))
    throw Error('Missing archive video source: '+id+' / '+video);
  }
 }
 for(const release of editorial.releases){
  const r=index.get(release.id);
  for(const part of release.parts||[]){
   const item=index.get(part.id);
   if(!item||item.date!==release.date||!item.title.includes(part.name))throw Error('Check release part '+part.id);
  }
  if(!r||r.date!==release.date||!r.title.includes(release.title)||release.artist!=='씨야'&&!r.members.includes(release.artist))throw Error('Check release '+release.id);
 }
 const active=new Set(statsData.years['2026']);
 const dates=[...active].map(i=>statsData.records[i].date).sort();
 const until=today>yearEnd?yearEnd:dates.at(-1);
 const days=Array.from({length:12},(_,i)=>Array(new Date(Date.UTC(2026,i+1,0)).getUTCDate()).fill(0));
 for(const d of dates)days[Number(d.slice(5,7))-1][Number(d.slice(8))-1]++;
 const counts=days.map(month=>month.reduce((sum,n)=>sum+n,0));
 const {events,tour}=statsData.activity;
 const shows=kind=>new Set(events.filter(e=>e.kind===kind&&active.has(e.i)).map(e=>e.date+'|'+e.name)).size;
 const stops=tour.filter(t=>active.has(t.i)).map(({date,city,tickets})=>({date,city,tickets}));
 const top=statsData.songs.map(({id,name,items})=>({
  name,album:songs.find(s=>s.id===id).album,count:items.filter(i=>active.has(i)).length
 })).filter(s=>s.count).sort((a,b)=>b.count-a.count).slice(0,5);
 const youtube=require('../src/recap/youtube.json');
 return {until,yearEnd,counts,days,total:active.size,youtube,reunion:daysSince('2026-03-12',yearEnd),
  debut:daysSince('2006-03-12',yearEnd),tv:shows('tv'),radio:shows('radio'),top,stops,
  tickets:stops.reduce((n,s)=>n+s.tickets,0),cities:new Set(stops.map(s=>s.city)).size,
  releases:editorial.releases.length,group:editorial.releases.filter(r=>r.artist==='씨야').length};
}
function build(input){
 const editorial=require('../recap/2026/months.json');
 const data=numbers(input,editorial);
 const out=path.join(root,'recap/2026');
 fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'year.json'),JSON.stringify(data,null,2)+'\n');
}
module.exports=Object.assign(build,{numbers});
