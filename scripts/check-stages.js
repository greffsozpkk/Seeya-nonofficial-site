const assert=require('node:assert/strict');
const archive=require('../data/archive.json'),routes=require('../src/data/routes.json');
const {songs,mappings,songPath,songByTitle,performances,videoId,videoPlatform,stories}=require('../src/shared/stage-data');
const cutoff=require('../src/data/site.json').snapshotDate.slice(0,10);
{
 const row=archive.find(r=>r.id==='20261218-boram-moifin-live');
 const tracks=require('../src/shared/stage-chapters').chaptersFor(row.source);
 assert.deepEqual(tracks.map(t=>t.title),row.songs);
 assert.deepEqual(tracks.map(t=>new URL(t.url).searchParams.get('t')),['5s','163s','509s','582s','810s','1017s','1286s','1821s','2260s','2376s']);
 assert.deepEqual(performances(archive,'love-greeting',cutoff).find(r=>r.id===row.id).clips.map(c=>c.url),['https://www.youtube.com/watch?v=l9qd-YFAaHk&t=810s']);
}
const busking=performances(archive,'crazy-love-song',cutoff).find(r=>r.id==='20260928-yeonji-suseong-busking');
assert.deepEqual(busking.clips.map(c=>c.url),['https://www.instagram.com/juxxu_k/reel/Dd1EkwLTInB/'],'Arrival and event announcement links are not performances');
const byId=new Map(archive.map(x=>[x.id,x]));
assert.equal(new Set(songs.map(s=>s.id)).size,songs.length);
for(const s of songs){assert(routes.some(r=>r.path===songPath(s)&&r.songId===s.id));assert(performances(archive,s.id,cutoff).length>0,s.id+' requires a performance');}
for(const m of mappings){const row=byId.get(m.archiveId);assert(row,'Unknown archive reference');assert(['broadcast','concert','live'].includes(m.category));assert(['single','multi','compilation','excerpt'].includes(m.scope));assert(videoPlatform(m.url));assert([row.source,...(row.additionalSources||[])].some(s=>s?.url===m.url),'Must reference an existing source');for(const id of m.songIds)assert(songs.some(s=>s.id===id));}
assert.equal(songByTitle('그놈 목소리').id,'his-voice');assert.equal(songByTitle('sTaY').id,'stay');assert.equal(songByTitle('사랑의 인사 2026'),undefined,'Different editions must not merge automatically');
const stay=performances(archive,'stay',cutoff),spring=performances(archive,'like-spring',cutoff);
const charity=performances(archive,'love-greeting',cutoff).find(r=>r.id==='20260920-gyuri-gwangju-charity');
assert.deepEqual(charity.clips.map(c=>videoId(c.url)),['qFqV6u-IJiA'],'A playlist must not mix other songs into Love Greeting');
const green=performances(archive,'love-greeting',cutoff).find(r=>r.id==='v491-green');
const sbs12=performances(archive,'love-greeting',cutoff).find(r=>r.id==='20260917-gyuri-yeonji-sbs12n');
assert.deepEqual(sbs12.clips.map(c=>videoId(c.url)),['zWtgqg1RoQA'],'Radio solo songs must not appear under Love Greeting');
assert.deepEqual(sbs12.members,['남규리','김연지']);
assert.deepEqual(green.clips.map(c=>videoId(c.url)),['mPRYInVlUzM'],'Other songs at the same concert must not leak into Love Greeting');
assert.equal(performances(archive,'still-like-you',cutoff).find(r=>r.id==='20260330-rebloom-fanmeeting').clips[0].url,'https://www.youtube.com/watch?v=QKNH-IrU78U');
const picnic=stay.find(r=>r.id==='v475-sheet2-row74');assert.equal(picnic.clips.length,2);assert.equal(stay.filter(r=>r.id===picnic.id).length,1);assert(!picnic.clips.some(c=>videoId(c.url)==='umxr2fEgcas'));assert.equal(spring.find(r=>r.id===picnic.id).clips[0].url,'https://www.youtube.com/watch?v=umxr2fEgcas');
for(const replacement of [{eventState:'scheduled'},{date:'2099-01-01'},{source:{},additionalSources:[]}])assert(!performances(archive.map(r=>r.id===picnic.id?{...r,...replacement}:r),'stay',cutoff).some(r=>r.id===picnic.id));
const {getFilteredArchive}=require('../src/shared/views');assert.deepEqual(getFilteredArchive(archive,{query:'',year:'all',member:'all',type:'all',sort:'newest',record:picnic.id}).map(r=>r.id),[picnic.id]);
console.log(`PASS: ${songs.length} songs, ${mappings.length} source mappings; route coverage, explicit aliases, per-song source isolation, event deduplication, scheduled/missing-source exclusion, exact archive links.`);

assert.equal(videoPlatform('https://www.instagram.com/ramirang_/reel/DdtPK8NSyGa/'),'Instagram');
assert(!mappings.some(m=>m.url.includes('DdvUjJyTHzr')),'A fan edit hashtag must not override the full performance song list');
for(const url of ['https://instagram.com/p/photo/','https://evil.example/reel/x/','http://www.youtube.com/watch?v=q3--9xMqPew'])assert.equal(videoPlatform(url),'');
assert.equal(new Set(stories.map(s=>s.id)).size,stories.length);
for(const story of stories){assert(songs.some(s=>s.id===story.songId));assert(story.paragraphs.length&&story.sources.length);if(story.archiveId)assert(byId.has(story.archiveId));for(const source of story.sources)assert.equal(new URL(source.url).protocol,'https:');}
const woosuk=performances(archive,'love-greeting',cutoff).find(r=>r.id==='20260921-woosuk-festival');
assert(woosuk.clips.some(c=>c.url.includes('DdnVqr1OFjV')));assert(!woosuk.clips.some(c=>c.url.includes('DdtPK8NSyGa')));
const render=require('../src/pages/song');const love=render({songId:'love-greeting'},archive),shoes=render({songId:'shoes'},archive);
assert(love.includes('data-song-tab="story"')&&love.includes('클래식 선율과 만난 사랑의 인사'));assert(!shoes.includes('data-song-tab="story"'));
assert(!love.includes('/vi//'));console.log(`PASS: ${stories.length} sourced song stories, Instagram clip isolation, HTTPS media allowlist, static story rendering.`);
const goyangFool=performances(archive,'fool',cutoff).find(r=>r.id==='20261004-the-fan-goyang');
assert(goyangFool.clips.some(c=>videoId(c.url)==='si3VEPvpr9A'));
assert(!goyangFool.clips.some(c=>['sSQloydNONo','V0T_q1nsyqU','QY-F5iSN8aM'].includes(videoId(c.url))),'Other songs and departures are not Fool performances');
const cotton=performances(archive,'cotton-candy',cutoff).find(r=>r.id==='20261004-the-fan-goyang');
const cottonMappings=mappings.filter(m=>m.archiveId===cotton.id&&m.songIds.includes('cotton-candy'));
assert.deepEqual(new Set(cotton.clips.map(c=>c.url)),new Set(cottonMappings.map(m=>m.url)), 'All reviewed Cotton Candy sources are included without unrelated concert clips');
assert(cotton.clips.filter(c=>c.url.includes('instagram.com')).length>=2,'Previously reviewed Instagram clips remain available');
assert(!cotton.clips.some(c=>['sSQloydNONo','V0T_q1nsyqU','QY-F5iSN8aM'].includes(videoId(c.url))),'Other songs and departures are not Cotton Candy performances');
