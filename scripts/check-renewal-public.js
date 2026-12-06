'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const manifest=JSON.parse(read('build-manifest.json')),release=manifest.renewalRelease;
assert(release,'Public renewal must be generated');
const {links}=require('../src/renewal/public-release');
assert.equal(links('/renewal/test/play/worldcup/?type=group&winner=x'),'/game/worldcup/?type=group&winner=x');
assert.equal(links('/renewal/test/fans/'),'/gallery/fans/');
assert.equal(links('/renewal/test/magazine/'),'/archive/magazine/first-again/');
for(const file of [...release.pages,...release.runtime]){
 const html=read(file),runtime=release.runtime.includes(file);
 assert(!html.includes('/renewal/test/')&&!html.includes('/home/test/'),file+' contains preview navigation');
 assert(html.includes(runtime?'data-renewal-game':'class="sa-root"'),file+' missing renewal shell');
 if(!runtime){
  assert.equal((html.match(/<dl class="sa-home-days"/g)||[]).length,1,file+' shared day counters');
  assert(html.includes('sa-topbar sa-topbar--with-days'),file+' counter header layout');
  assert(!/<meta name="robots" content="noindex/.test(html),file+' incorrectly hidden from search');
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
require('./check-deployment');
console.log(`PASS public renewal: ${release.pages.length} pages, ${release.runtime.length} original game runtimes, local links/assets, home-only footer, public data, share URLs and offline diary.`);
