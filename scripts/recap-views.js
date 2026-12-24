'use strict';
// Refresh the dated 2026 snapshot before building. Keep the previous file on failure.
const fs=require('node:fs');
const path=require('node:path');
const {poolFor}=require('../src/shared/updown');
const daily='https://raw.githubusercontent.com/greffsozpkk/Seeya-nonofficial-site/codex/updown-data/videos.json';
const channels=new Map([
 ['UCn6SB-9q1gNfGhx9_fFxIxg','SEEYA Official'],
 ['UCNbU5_rEMwaqy6PSXS1wiBA','남규리'],
 ['UC_naRJKw5Isgpv5nF8yNXLw','남규리의 귤멍'],
 ['UCjLZIdvRV7fQ3m_DA9NEkOg','김연지 Official'],
 ['UCz11CPccQ2AnizJrdp58Bog','보람씨야']
]);
const kstDate=ms=>new Date(ms+9*3600000).toISOString().slice(0,10);
function summarize(snapshot){
 const at=Date.parse(snapshot.snapshotAt);
 if(snapshot.schemaVersion!==1||!Number.isFinite(at)||!Array.isArray(snapshot.videos))throw Error('Invalid video snapshot');
 const videos=poolFor(snapshot.videos,'all').filter(v=>{
  const published=Date.parse(v.publishedAt);
  return channels.has(v.channelId)&&published<=at&&kstDate(published).startsWith('2026-');
 }).sort((a,b)=>b.viewCount-a.viewCount||a.youtubeId.localeCompare(b.youtubeId));
 if(new Set(videos.map(v=>v.channelId)).size!==channels.size)throw Error('Incomplete official channel coverage');
 return {
  asOf:kstDate(at),count:videos.length,views:videos.reduce((sum,v)=>sum+v.viewCount,0),
  top:videos.slice(0,5).map(v=>({id:v.youtubeId,title:v.title||v.videoTitle,channel:channels.get(v.channelId),views:v.viewCount}))
 };
}
module.exports=summarize;
if(require.main===module){
 (async()=>{
  const response=await fetch(daily,{signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Video snapshot HTTP '+response.status);
  const summary=summarize(await response.json());
  const file=path.join(__dirname,'../src/recap/youtube.json');
  const previous=JSON.parse(fs.readFileSync(file,'utf8'));
  if(summary.asOf<previous.asOf||!Number.isSafeInteger(summary.views)||summary.views<=0||summary.top.length!==5)
   throw Error('Stale or incomplete YouTube snapshot');
  fs.writeFileSync(file,JSON.stringify(summary,null,2)+'\n');
  console.log(summary.asOf,summary.count,summary.views);
 })().catch(error=>{console.error(error);process.exitCode=1;});
}
