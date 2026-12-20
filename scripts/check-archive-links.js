'use strict';
// Only public archive sources. Do not send credentials or follow arbitrary redirects.
const fs = require('node:fs');
const {setTimeout: wait} = require('node:timers/promises');
const reportFile = 'data/archive-link-checks.json';
const media = new Set((
  'ad.newsen.com img.bntnews.co.kr ezday.co.kr inven.co.kr issue.daum.net circlechart.kr v.daum.net news.nate.com m.news.nate.com sports.news.nate.com news.google.com news.sbs.co.kr ent.sbs.co.kr enews.imbc.com imnews.imbc.com news.imbc.com news.coupang.com ' +
  'sports.donga.com woman.donga.com sports.khan.co.kr view.asiae.co.kr mobile.newsis.com nownews.seoul.co.kr m.nownews.seoul.co.kr ch.yes24.com biz.chosun.com biz.newdaily.co.kr v.isplus.com www4.edaily.co.kr isplus.live.joins.com ' +
  'topstarnews.net newsen.com xportsnews.com mk.co.kr hankyung.com joongang.co.kr atstar1.com news1.kr mt.co.kr sportsseoul.com yna.co.kr starnewskorea.com sportschosun.com slist.kr tvreport.co.kr bntnews.co.kr newswire.co.kr gcfct.org nocutnews.co.kr newspim.com osen.co.kr fnnews.com segye.com edaily.co.kr kmib.co.kr sedaily.com ajunews.com wowtv.co.kr donga.com kukinews.com khan.co.kr radiogfm.net tvdaily.co.kr sportsworldi.com newdaily.co.kr cnbnews.com imaeil.com ytn.co.kr chosun.com kyeonggi.com joynews24.com newsinstar.com jnilbo.com isplus.com bucheon.go.kr stardailynews.co.kr sisakoreanews.kr newscj.com purpress.com rnx.kr ksw-news.com thefairnews.co.kr mdtoday.co.kr kookminnews.com gukjenews.com newsinside.kr anewsa.com tenasia.co.kr celuvmedia.com etnews.com sagunin.com sisatoday.co.kr soraknews.co.kr stoo.com dt.co.kr famtimes.co.kr gpkorea.com jjan.kr kbsm.net mdilbo.com themusical.co.kr korea.kr'
).split(' '));
const isMedia = host => media.has(host) || media.has(host.replace(/^(www|m)\./,''));
const isVideo = host => ['www.youtube.com','youtube.com','m.youtube.com','music.youtube.com','youtu.be','www.youtube-nocookie.com'].includes(host);
function target(raw) {
  let u;
  try { u = new URL(raw); } catch { return; }
  if (!['http:','https:'].includes(u.protocol) || u.username || u.password || u.port) return;
  const host = u.hostname;
  if (isVideo(host)) {
    const id = host === 'youtu.be' ? u.pathname.slice(1) : u.pathname === '/watch' ?
      u.searchParams.get('v') : u.pathname.match(/^\/(?:live|shorts|embed)\/([^/]+)/)?.[1];
    if (id && /^[\w-]{11}$/.test(id)) return {kind:'youtube', url:'https://www.youtube.com/watch?v='+id};
  } else if (isMedia(host) && (u.pathname !== '/' || u.search)) {
    u.hash = '';
    return {kind:'article', url:u.href};
  }
}
function collect(rows) {
  const groups = new Map();
  for (const row of rows) {
    if (row.hidden || row.status === 'hidden') continue;
    for (const source of [row.source,...(row.additionalSources || [])]) {
      const t = target(source?.url);
      if (!t) continue;
      if (!groups.has(t.url)) groups.set(t.url,{...t,links:new Set()});
      groups.get(t.url).links.add(source.url);
    }
  }
  return [...groups.values()];
}
const unknown = reason => ({state:'unknown',reason});
const gone = reason => ({state:'missing',reason});
const live = {state:'ok'};
async function request(url, fetcher, size=0) {
  const r = await fetcher(url,{redirect:'manual',signal:AbortSignal.timeout(9000),
    headers:{'User-Agent':'SeeyaArchiveLinkCheck/1.0 (+https://seeya-fanpage.com/)','Accept-Language':'en-US,en;q=0.9'}});
  const chunks = [];
  try {
    if (size && r.ok && r.body) {
      for await (const chunk of r.body) {
        chunks.push(chunk.subarray(0,size));
        size -= chunk.length;
        if (size <= 0) break;
      }
    }
    return {status:r.status,location:r.headers.get('location'),text:Buffer.concat(chunks).toString()};
  } finally { await r.body?.cancel().catch(()=>{}); }
}
async function youtube(url, fetcher) {
  const r = await request('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(url),fetcher,16384);
  if (r.status === 200) {
    try { if (JSON.parse(r.text).title) return live; } catch {}
    return unknown('응답 확인 필요');
  }
  // Embedding restrictions and login/age checks are not proof of removal.
  if (![401,403,404,410].includes(r.status)) return unknown('HTTP '+r.status);
  const page = await request(url+'&hl=en',fetcher,2000000);
  if (page.status===429) return unknown('HTTP 429');
  if (page.status === 200) {
    const status = page.text.match(/"playabilityStatus"\s*:\s*\{\s*"status"\s*:\s*"([A-Z_]+)"(?:,\s*"reason"\s*:\s*"([^"]*)")?/);
    if (status?.[1]==='OK') return live;
    const reason=status?.[2] || '';
    if (/This video is private|Private video/i.test(reason)) return gone('비공개 영상');
    if (/This video has been removed|This video is no longer available because the uploader has closed|This video has been deleted/i.test(reason)) return gone('삭제된 영상');
  }
  return unknown('YouTube 확인 필요 · '+r.status);
}
async function article(url,fetcher) {
  let current = url;
  for (let hop=0;hop<=4;hop++) {
    const r = await request(current,fetcher,48000);
    if ([404,410].includes(r.status)) return gone('HTTP '+r.status);
    if (r.status===200 || r.status===206) {
      const title=r.text.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '';
      if (/접근 제한|로그인|찾을 수 없|삭제된 기사|존재하지 않|Page Not Found|Access Denied|Just a moment|captcha|^404\b/i.test(title))
        return unknown('기사 대신 안내 화면 응답');
      return live;
    }
    if (![301,302,303,307,308].includes(r.status) || !r.location) return unknown('HTTP '+r.status);
    const next = target(new URL(r.location,current).href);
    if (next?.kind !== 'article' || /\/(login|error|main|index)([.\/?#]|$)/i.test(next.url)) return unknown('다른 페이지로 이동');
    current = next.url;
  }
  return unknown('반복 이동');
}
async function probe(item,fetcher=fetch) {
  try { return await (item.kind==='youtube' ? youtube : article)(item.url,fetcher); }
  catch { return unknown('접속 실패 또는 시간 초과'); }
}
function report(items,previous,now) {
  const old = new Map((previous.issues||[]).map(x=>[x.url,x]));
  const counts = {ok:0,missing:0,down:0,unknown:0};
  const issues = [];
  for (const item of items) {
    const {kind,url,result:{reason,state}} = item;
    const prior = old.get(url);
    let status = state, since = now;
    if (state==='missing' && ['missing','down'].includes(prior?.state)) {
      since = prior.since;
      if (Date.parse(now)-Date.parse(since) >= 86400000) status='down';
    }
    counts[status]++;
    if (status!=='ok') issues.push({kind,url,links:[...item.links],state:status,reason,since});
  }
  return {checkedAt:now,total:items.length,counts,issues};
}
async function scan(items) {
  // Spread requests over time. Stop contacting a host if it rate-limits us or fails repeatedly.
  const hosts = new Map();
  for (const item of items) {
    const host = new URL(item.url).hostname;
    if (!hosts.has(host)) hosts.set(host,[]);
    hosts.get(host).push(item);
  }
  async function checkHost(group) {
    let failures=0, paused=false, start=0, cursor=0;
    const video = group[0].kind==='youtube';
    async function worker() {
      while (cursor < group.length) {
        const item=group[cursor++];
        start=Math.max(start+(video?250:650),Date.now());
        if (!paused) await wait(start-Date.now());
        if (paused) { item.result=unknown('사이트 응답 제한으로 보류'); continue; }
        const result=item.result=await probe(item);
        failures=result.state==='unknown'?failures+1:0;
        if (failures>=8 || result.reason==='HTTP 429') paused=true;
      }
    }
    await Promise.all(Array.from({length:video?3:1},worker));
  }
  const groups=[...hosts.values()].sort((a,b)=>b.length-a.length);
  await Promise.all(Array.from({length:6},async()=>{while (groups.length) await checkHost(groups.shift());}));
}
async function main() {
  const items=collect(JSON.parse(fs.readFileSync('data/archive.json','utf8')));
  const previous=fs.existsSync(reportFile)?JSON.parse(fs.readFileSync(reportFile,'utf8')):{};
  if (!items.length) throw Error('No archive sources');
  await scan(items);
  const data=report(items,previous,new Date().toISOString());
  console.log(data.checkedAt,data.total,data.counts);
  if (!data.counts.ok) throw Error('No responses verified. Keeping previous report.');
  fs.writeFileSync(reportFile,JSON.stringify(data,null,2)+'\n');
  if (data.counts.unknown) console.warn('::warning::Some links need manual verification. See /manage/.');
}
if (require.main===module) main().catch(err=>{console.error(err);process.exitCode=1;});
module.exports={target,collect,probe,report,scan};
