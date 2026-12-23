'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {songByTitle,songPath}=require('../src/shared/stage-data');
const dir=path.resolve(__dirname,'../recap/2026/my-test');
const tracks=require('../recap/2026/my-test/tracks.json');
const editorial=require('../recap/2026/months.json');

module.exports=function buildMyRecap(stats,year,tour){
  // The stats page already groups all clips belonging to one archive record.
  const active=new Set(stats.years['2026']);
  const membership=Object.entries(stats.members).map(([name,items])=>[name,new Set(items)]);
  const activities=[...active].map(i=>{
    const {id,date,title}=stats.records[i];
    const members=membership.filter(([,items])=>items.has(i)).map(([name])=>name);
    return {id,date,title,members};
  }).sort((a,b)=>b.date.localeCompare(a.date));
  const counts=new Map(stats.songs.map(s=>[s.id,s.items.filter(i=>active.has(i)).length]));
  function info(id,title,releaseYear,solo=false){
    const song=solo?null:songByTitle(title);
    const rank=song?year.top.findIndex(t=>t.name===song.name)+1:0;
    const count=song?counts.get(song.id):0;
    if(!Number.isInteger(count)||!releaseYear||rank&&year.top[rank-1].count!==count)throw Error('Check stage stats '+title);
    return {id,title,year:releaseYear,count,rank:rank||null,url:song?songPath(song):''};
  }
  const songs=tracks.map(t=>info('song-'+t.video,t.title,Number(t.album.slice(-4))));
  const releases=editorial.releases.flatMap(r=>{
    if(r.title==='First, Again')return songs.filter(t=>t.year===2026&&t.title!=='그럼에도, 우린')
      .map(t=>({...t,id:'release-'+t.id,date:r.date}));
    return (r.parts||[r]).map(p=>({
      ...info(r.id+(p.name||''),r.title+(p.name?' '+p.name:''),Number(r.date.slice(0,4)),r.artist!=='씨야'),date:r.date
    }));
  });
  const stops=year.stops.map(({date,city})=>{
    const show=tour.find(t=>t.date===date);
    const event=stats.activity.tour.find(t=>t.date===date);
    if(!show||!event||stats.records[event.i].id!==show.archiveId)throw Error('Check tour session '+date);
    return {...show,city,url:'/archive/record/'+show.archiveId+'/'};
  });
  if(songs.length!==75||releases.length!==18||new Set([...songs,...releases].map(t=>t.id)).size!==93)
    throw Error('Check personal recap song catalog');
  fs.writeFileSync(path.join(dir,'song-stats.json'),JSON.stringify({until:year.until,songs,releases,stops,activities},null,2)+'\n');
};
