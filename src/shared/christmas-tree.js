'use strict';
const COLORS={'rose':'#ef9bb3','gold':'#edcf84','ice':'#b4dce7','lilac':'#c4b2ec','white':'#fff2d6','red':'#d96c77'};
const SHAPES={ball:'공',star:'별',heart:'하트',bell:'종',snow:'눈꽃'};
const TREE_GOAL=450;
function catalog(){
 const group=require('../data/worldcup-songs.json').candidates;
 const solo=require('../data/worldcup-solo-songs.json').candidates;
 const seen=new Set(),ids=new Set();
 return [...group.map(v=>({...v,artist:'씨야'})),...solo].flatMap(v=>{
  const title=v.songRef||v.title||v.videoTitle,artist=v.artist||'씨야',id=v.youtubeId;
  const key=artist+'|'+title;
  if(!title||!/^[-\w]{11}$/.test(id)||seen.has(key)||ids.has(id))return [];
  seen.add(key);ids.add(id);return [{id,title,artist}];
 });
}
function songFields(input,songs,selectedId){
 const title=input.trim();
 const matches=songs.filter(s=>s.title===title);
 const match=matches.find(s=>s.id===selectedId)||(matches.length===1?matches[0]:null);
 return match?{songId:match.id}:{songTitle:title};
}
function songFor(entry,songs){
 if(entry.songId!==undefined)return songs.find(s=>s.id===entry.songId);
 if(typeof entry.songTitle==='string'&&entry.songTitle.trim()&&entry.songTitle.length<=80){
  return {title:entry.songTitle.trim(),artist:''};
 }
}
function validate(entry,songs){
 return !!entry&&typeof entry.id==='string'&&/^[\w-]{1,60}$/.test(entry.id)&&
 typeof entry.message==='string'&&entry.message.trim().length>0&&Array.from(entry.message).length<=80&&
 typeof entry.nickname==='string'&&entry.nickname.length<=20&&
 (entry.color===undefined||Object.hasOwn(COLORS,entry.color))&&(entry.shape===undefined||Object.hasOwn(SHAPES,entry.shape))&&
 !!songFor(entry,songs)&&Number.isFinite(Date.parse(entry.createdAt));
}
function playlist(entries,songs){
 const map=new Map();
 for(const e of entries){
  const song=songFor(e,songs);if(!song)continue;
  const key=song.id||'title:'+song.title.normalize().toLowerCase().replace(/\s+/g,' ');
  const prior=map.get(key)||{...song,count:0};prior.count++;map.set(key,prior);
 }
 return [...map.values()].sort((a,b)=>b.count-a.count||a.title.localeCompare(b.title,'ko'));
}
function daysUntilChristmas(now=new Date()){
 const kst=new Date(now.getTime()+9*3600000),year=kst.getUTCFullYear();
 return Math.ceil((Date.UTC(year,11,25)-Date.UTC(year,kst.getUTCMonth(),kst.getUTCDate()))/86400000);
}
module.exports={COLORS,SHAPES,TREE_GOAL,catalog,songFields,songFor,validate,playlist,daysUntilChristmas};
