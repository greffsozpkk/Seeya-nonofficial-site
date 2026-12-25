// The private manager independently refreshes the full list, including older
// videos that no longer appear in YouTube's recent long-form uploads feed.
const channel = 'UC_naRJKw5Isgpv5nF8yNXLw';
const api = 'https://raw.githubusercontent.com/greffsozpkk/Seeya-nonofficial-site/codex/first-look-data/status.json';
const latest='https://api.github.com/repos/greffsozpkk/Seeya-nonofficial-site/contents/status.json?ref=codex%2Ffirst-look-data';
// Playlist feeds sometimes return 503 while the official channel still works.
// The long-form list also covers looks displaced by unrelated Shorts.
const feeds = [
  'https://www.youtube.com/feeds/videos.xml?channel_id='+channel,
  'https://www.youtube.com/feeds/videos.xml?playlist_id=UULF'+channel.slice(2)
];
const uploads='https://www.youtube.com/feeds/videos.xml?playlist_id=UU'+channel.slice(2);
const key = 'likes-v1';
const watch = /^\[남규리\s*첫눈이\s*뭐길래\s*L[^\]]{0,15}K\s*#(\d{1,2})\]\s*(.+)$/iu;
const valid = r => Number.isInteger(r.no) && r.no>=1 && r.no<=15 &&
  /^[a-zA-Z0-9_-]{11}$/.test(r.id) && typeof r.title==='string' && r.title.length>0 &&
  Number.isSafeInteger(r.likes) && r.likes>=0;
export function parseFeed(xml) {
  const rows=[];
  for(const [,entry] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)){
    if(!entry.includes('<yt:channelId>'+channel+'</yt:channelId>'))continue;
    const match=entry.match(/<title>([^<]+)<\/title>/)?.[1].match(watch);
    const id=entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1];
    const count=entry.match(/<media:starRating\b[^>]*\bcount="(\d+)"/)?.[1];
    if(!match || !id || !count) continue;
    const title=match[2].replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'");
    const row={id,no:Number(match[1]),title,likes:Number(count)};
    if(valid(row) && row.likes>0)rows.push(row);
  }
  return rows;
}
export function combine(prior,verified,feedRows,now) {
  const byNumber=new Map();
  function insert(r,at){
    if(!valid(r)||!Number.isFinite(Date.parse(at)))return;
    const prev=byNumber.get(r.no);
    if(prev && (prev.id!==r.id||Date.parse(prev.asOf)>=Date.parse(at)))return;
    byNumber.set(r.no,{no:r.no,id:r.id,title:r.title,likes:r.likes,asOf:at});
  }
  for (const r of prior?.rows||[])insert(r,r.asOf||prior.asOf);
  for (const r of verified?.rows||[])insert(r,r.asOf||verified.asOf);
  for (const r of feedRows){
    // A fresh Data API reading takes priority over conflicting, cached feed data.
    const apiRow=verified?.rows?.find(v=>v.no===r.no && v.id===r.id);
    if(apiRow && apiRow.likes!==r.likes && Date.parse(now)-Date.parse(verified.asOf)<300000)continue;
    insert(r,now);
  }
  const rows=[...byNumber.values()].sort((a,b)=>a.no-b.no);
  if(rows.length<9 || new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('Incomplete feed');
  const times=rows.map(r=>Date.parse(r.asOf));
  return {asOf:new Date(Math.max(...times)).toISOString(),oldest:new Date(Math.min(...times)).toISOString(),rows};
}
async function get(url,headers={}){
  const res=await fetch(url,{headers:{'User-Agent':'SeeyaFanArchive/1.0 (+https://seeya-fanpage.com/)',...headers},signal:AbortSignal.timeout(9500)});
  if(!res.ok)throw Error('Upstream status '+res.status);
  return res;
}
async function readFeed(url){
  try{
    const rows=parseFeed(await (await get(url)).text());
    if(!rows.length)throw Error('No matching counts');
    return rows;
  }catch(e){
    console.warn('First Look',url===uploads?'uploads':url.includes('channel_id')?'channel':'playlist',e.message);
    return [];
  }
}
async function readBackup(){
  // Raw GitHub files may still serve the old revision for five minutes.
  try{
    const data=await (await get(latest,{Accept:'application/vnd.github.raw+json'})).json();
    if(Array.isArray(data?.rows)&&data.rows.length>=9&&data.rows.every(valid)&&Number.isFinite(Date.parse(data.asOf)))return data;
  }catch(e){console.warn('First Look latest',e.message)}
  return get(api).then(r=>r.json()).catch(e=>{console.warn('First Look backup',e.message);return null});
}
async function refresh(env){
  const [prior,verified,...sources]=await Promise.all([
    env.LOOKS.get(key,'json'),
    readBackup(),
    ...feeds.map(readFeed)
  ]);
  const rows=sources.flat();
  if(!rows.length)rows.push(...await readFeed(uploads));
  const merged=combine(prior,verified,rows,new Date().toISOString());
  if(merged.asOf!==prior?.asOf || JSON.stringify(merged.rows)!==JSON.stringify(prior?.rows)){
    await env.LOOKS.put(key,JSON.stringify(merged));
  }else{
    throw Error('No new First Look readings, retaining previous snapshot');
  }
  return merged;
}
export default {
  async scheduled(event,env){await refresh(env)},
  async fetch(req,env){
    if(new URL(req.url).pathname!='/status.json'||req.method!=='GET')return new Response(null,{status:404});
    const headers={'Access-Control-Allow-Origin':'*','Cache-Control':'public, max-age=30','X-Robots-Tag':'noindex'};
    try {
      const data=await env.LOOKS.get(key,{type:'json',cacheTtl:60})||await refresh(env);
      return Response.json(data,{headers});
    } catch {
      return Response.json({error:'unavailable'},{status:503,headers});
    }
  }
};
