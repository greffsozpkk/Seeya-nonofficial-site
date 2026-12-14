'use strict';
// One source for the page, daily OG image and both local card formats.
module.exports=function selectToday(rows,today){
 let memories=rows.filter(r=>r.date.slice(0,4)<today.slice(0,4)&&r.date.slice(5)===today.slice(5));
 const exact=memories.length>0;
 if(!exact){const anchor=new Date(today+'T00:00:00Z'),md=new Set();for(let i=-3;i<=3;i++){const d=new Date(anchor);d.setUTCDate(d.getUTCDate()+i);md.add(d.toISOString().slice(5,10));}memories=rows.filter(r=>r.date.slice(0,4)<today.slice(0,4)&&md.has(r.date.slice(5)));}
 memories.sort((a,b)=>b.date.localeCompare(a.date));
 const common=require('../shared/common'),moods=Object.entries(common.TODAY_MOODS),seed=Number(today.replaceAll('-','')),mood=moods[seed%moods.length],pool=common.TODAY_SONGS.filter(s=>(s.moods||[]).includes(mood[0])),song=pool[seed%pool.length]||common.TODAY_SONGS[0];
 return {memories,exact,mood,song};
};
