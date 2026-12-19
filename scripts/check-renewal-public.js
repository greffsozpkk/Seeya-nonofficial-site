'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const manifest=JSON.parse(read('build-manifest.json')),release=manifest.renewalRelease;
assert(release,'Public renewal must be generated');
const {links}=require('../src/renewal/public-release');
assert.equal(links('/renewal/test/play/worldcup/?type=group&winner=x'),'/game/worldcup/?type=group&winner=x');
assert.equal(links('/renewal/test/fans/'),'/gallery/fans/');
assert.equal(links('/renewal/test/magazine/'),'/archive/magazine/first-again/');
assert.equal(links('/renewal/test/stats/'),'/archive/stats/');
const statsPage=read('archive/stats/index.html');
const tabs=statsPage.match(/<nav class="ed-nav"[^>]*>(.*?)<\/nav>/)[1];
assert.deepEqual([...tabs.matchAll(/href="(#\w+)"/g)].map(m=>m[1]),['#archive','#activity']);
const statsData=JSON.parse(statsPage.match(/id="stats-data">([\s\S]*?)<\/script>/)[1]);
assert(!statsData.youtube&&!statsData.genie&&!statsData.edition);
assert(statsData.records.length>0&&statsData.records.every(r=>r.date<=statsData.today));
for(const field of ['years','types','dates']){
 const ids=Object.values(statsData[field]).flat();
 assert.equal(new Set(ids).size,statsData.records.length);
 assert.equal(ids.length,statsData.records.length);
}
assert(statsData.activity.events.every(e=>statsData.records[e.i]&&e.date<=statsData.today));
assert.deepEqual(statsData.activity.tour.filter(t=>t.city==='서울').map(t=>t.date),['2026-08-29','2026-08-30']);
for(const file of [...release.pages,...release.runtime]){
 const html=read(file),runtime=release.runtime.includes(file);
 assert(!html.includes('/renewal/test/')&&!html.includes('/home/test/'),file+' contains preview navigation');
 assert(html.includes(runtime?'data-renewal-game':'class="sa-root"'),file+' missing renewal shell');
 if(!runtime){
  assert.equal((html.match(/<dl class="sa-home-days"/g)||[]).length,1,file+' shared day counters');
  assert(html.includes('sa-topbar sa-topbar--with-days'),file+' counter header layout');
  assert(!/<meta name="robots" content="noindex/.test(html),file+' incorrectly hidden from search');
  assert(!/<h2[^>]*(sa-nav-group|sa-sidebar-title|menu-title)/.test(html),file+' navigation pollutes headings');
  assert(html.includes('rel="canonical"'),file+' missing canonical');
  assert.equal((html.match(/class="sa-preview-footer sa-site-footer"/g)||[]).length,file==='index.html'?1:0,file+' footer visibility');
 }else assert(!html.includes('googletagmanager')&&!html.includes('/assets/analytics.js'),file+' duplicate analytics');
 for(const m of html.matchAll(/(?:src|href|data-src)="(\/[^"#]*)"/g)){
  const url=m[1];if(url.startsWith('//'))continue;
  let target=path.join(root,decodeURIComponent(url.split(/[?#]/)[0]));
  if(fs.existsSync(target)&&fs.statSync(target).isDirectory())target=path.join(target,'index.html');
  assert(fs.existsSync(target),file+' missing '+url);
 }
}
for(const file of manifest.assets.filter(p=>p.startsWith('assets/renewal/')&&p.endsWith('.js'))){
 execFileSync(process.execPath,['--check',file],{cwd:root});
 const source=read(file);assert(!source.includes('/renewal/test/')&&!source.includes('/home/test/'),file+' uses preview URL');
}
assert(!read('diary/index.html').includes('googletagmanager'),'Diary must not gain analytics');
const diary=read('assets/renewal/diary-client.js');assert(diary.includes("register('/diary/sw.js'"),'Diary worker registration restored');
assert(!diary.includes('seeya-renewal-passport'),'Diary must use original storage');
const worker=read('diary/sw.js'),scope={self:{addEventListener(){}}};
vm.runInNewContext(worker+';globalThis.files=FILES;',scope);
assert(scope.files.includes('/diary/'));
assert(scope.files.some(f=>f.startsWith('/assets/renewal/diary-client.js?v=')));
for(const file of scope.files)assert(fs.existsSync(path.join(root,file.split('?')[0])),'Missing offline file '+file);
assert(worker.includes('cache.match(asset)'),'Query-versioned offline assets must be matched');
assert(read('assets/renewal/play-client.js').includes('u.search=location.search;u.hash=location.hash'),'Shared results must reach game runtime');
assert(read('assets/renewal/letters-client.js').includes('fa11e77e-'),'Public letter IDs must be preserved');
assert(read('home/test/index.html').includes('noindex,nofollow'),'Preview must remain private from search indexing');
const archive=JSON.parse(read('archive/index.html').match(/id="renewal-page-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
const model=require('../src/renewal/model');
for(const row of archive.details){
 const key=model.archiveType(row.type);
 assert(key!=='all'&&Object.hasOwn(model.types,key),'Unfilterable archive type: '+row.type+' on '+row.id);
}
for(const type of ['video','etc']){
 const matches=archive.rows.filter(r=>r.type===type||(type==='etc'&&r.type==='other'));
 assert.equal(model.archiveFilter(archive.rows,{type}).total,matches.length);
 assert(matches.every(r=>model.recordRows([r]).includes('>'+model.types[type]+'</span>')));
}
const featured=[...read('index.html').matchAll(/<p class="sa-eyebrow">([^<]+)<\/p><h3>([^<]+)<\/h3><p class="sa-meta">(\d{4}\.\d\d\.\d\d)<\/p>/g)];
assert.equal(featured.length,3);
for(const [,name,title,date] of featured){
 assert(read('music/index.html').includes('>'+name+' · '+date+'</p><h3>'+title+'</h3>'),name+' music mismatch');
 const member=read('members/index.html').split('>'+name+'</h2>')[1]?.split('</article>')[0]||'';
 assert(member.includes('<dd>'+title+'<small>'+date+'</small>'),name+' profile mismatch');
}
assert(!read('members/index.html').includes('사랑한다는 말로도 채울 수 없던 우리'));
const fans=read('gallery/fans/index.html');
assert.equal((fans.match(/class="fan-photo-credit"/g)||[]).length,6);
assert(fans.includes('원본 게시물 보기'));
const theme=read('theme/index.html'),example=read('theme/example/index.html');
for(const file of release.pages){
 const nav=read(file);
 assert.equal((nav.match(/href="\/archive\/stats\/" data-nav-key="stats"/g)||[]).length,2,file+' stats in sidebar and menu');
 assert.equal((nav.match(/data-nav-key="theme"/g)||[]).length,2,file+' theme in sidebar and menu');
 assert(nav.includes('"key":"theme","label":"폰 테마","path":"/theme/"'),file+' theme navigation data');
}
for(const html of [theme,example]){
 assert(!html.includes('-v1.zip')&&!html.includes('-v1.apk')&&!html.includes('적용방법.txt'));
 assert(html.includes('/assets/theme/theme.js?v=')&&html.includes('/assets/theme/theme.css?v='));
}
assert(theme.includes('href="/theme/example/"')&&theme.includes('id="tp-howto"'));
assert(example.includes('href="/theme/#tp-packs"')&&theme.includes('id="tp-packs"'));
assert.equal((theme.match(/data-theme-event="theme_download"/g)||[]).length,4);
for(const device of ['galaxy','iphone']){
 assert(theme.includes('href="#tp-'+device+'-guide"')&&theme.includes('id="tp-'+device+'-guide"'));
 for(const style of ['Light','Dark']){
  const file=device==='galaxy'?'SEEYA-'+style+'-v5.apk':'SEEYA-iPhone-'+style+'-v5.zip';
  assert(theme.includes('href="/downloads/'+file+'" download="'+file+'" data-theme-event="theme_download" data-theme-item="'+device+'-'+style.toLowerCase()+'"'),file);
  assert(fs.statSync(path.join(root,'downloads',file)).size>0,file+' missing');
 }
}
assert.equal(new Set([...theme.matchAll(/href="(\/images\/theme\/wallpapers\/[^"]+\.png)"/g)].map(m=>m[1])).size,16);
assert.equal(new Set([...example.matchAll(/src="(\/images\/theme\/example\/[^"]+\.webp)"/g)].map(m=>m[1])).size,11);
require('./check-deployment');
console.log(`PASS public renewal: ${release.pages.length} pages, ${release.runtime.length} original game runtimes, local links/assets, home-only footer, public data, share URLs and offline diary.`);
