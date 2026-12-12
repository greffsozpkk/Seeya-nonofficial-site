'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const {games}=require('../src/renewal/play');
const scripts=s=>[...s.matchAll(/<script[^>]*src="([^"]+)"/g)].map(m=>m[1]);
const styles=s=>[...s.matchAll(/<link[^>]*href="(\/assets\/[^"?]+\.css)"/g)].map(m=>m[1]);
assert.equal(games.length,6);
assert(read('home/test/index.html').includes('href="/renewal/test/play/"'));
assert(!read('home/test/index.html').includes('게임 로비는 4단계'));
const lobby=read('renewal/test/play/index.html');
for(const game of games){
 const base=`renewal/test/play/${game.id}/`,entry=read(base+'index.html'),runtime=read(base+'runtime/index.html'),original=read(`game/${game.id}/index.html`);
 assert(lobby.includes(`href="/${base}"`));
 assert.equal((entry.match(/<h1\b/g)||[]).length,1);
 assert(entry.includes('content="noindex,nofollow"')&&runtime.includes('content="noindex,nofollow"'));
 assert(!/googletagmanager|\/analytics\.js|\/visitor-count\.js|\/pwa\.[^" ]+\.js|\/offline\.[^" ]+\.js/.test(runtime));
 const keep=scripts(original).filter(s=>!/(googletagmanager|analytics|visitor-count|\/pwa\.|\/offline\.)/.test(s));
 const boundary=require('../src/renewal/preview-boundary');
 for(const url of keep){
  const copy='/renewal/test/assets/game-'+path.basename(url);
  assert(scripts(runtime).some(s=>s.split('?')[0]===copy),`${game.id}: preview game bundle missing`);
  assert.equal(read(copy.slice(1)),require('../src/renewal/release-copy')(boundary.storage(boundary.links(require('../src/renewal/concert-adapter')(read(url.slice(1)))))).replaceAll('location.origin+pageUrl()', "location.origin+pageUrl().replace('/runtime/', '/')").replaceAll('new URL(location.pathname,location.origin)', "new URL(location.pathname.replace('/runtime/', '/'),location.origin)"),`${game.id}: only approved preview corrections, routes and storage may change`);
 }
 assert.deepEqual(styles(runtime),styles(original),`${game.id}: original game styles must be reused`);
 for(const url of [...keep,...styles(original),game.art])if(url.startsWith('/'))assert(fs.existsSync(path.join(root,url.split('?')[0])),url);
 assert(entry.includes(game.art));
 assert(runtime.includes('id="renewal-entry-style"'));
 assert(runtime.includes('/renewal/test/assets/play-frame.css'),`${game.id}: missing outer frame styles`);
 if(['my-concert','our-stage'].includes(game.id)){assert(entry.includes(`data-src="/${base}runtime/"`));assert(!entry.includes(` src="/${base}runtime/"`),'No game/state initialization until explicit start');}
 if(game.id==='worldcup'){const data=JSON.parse(runtime.match(/id="worldcupData">([\s\S]*?)<\/script>/)[1]);assert.deepEqual(data.stats,JSON.parse(original.match(/id="worldcupData">([\s\S]*?)<\/script>/)[1]).stats);assert.deepEqual(data.collections,JSON.parse(boundary.links(original.match(/id="worldcupData">([\s\S]*?)<\/script>/)[1])).collections);}
}
assert(lobby.includes('/images/game/our-stage/seeya-pixel-base.png'));
for(const file of ['play-client.js','play-runtime.js'])new vm.Script(read('src/renewal/'+file),{filename:file});
// Entry styles must never leak into running games or exports.
const runtimeSource=read('src/renewal/play-runtime.js');assert(runtimeSource.includes('style.disabled=!entry'));
assert(!runtimeSource.includes("opt.checked=false"),'Keep the original statistics participation control');
// Palette adapters must inherit tokens rather than creating invalid self references.
for(const file of fs.readdirSync(path.join(root,'renewal/test/assets')).filter(f=>f.endsWith('.css'))){
 assert(!/(--[\w-]+)\s*:\s*var\(\1\)/.test(read('renewal/test/assets/'+file)),`${file}: circular color token`);
}
console.log('PLAY passed: 6 entries, gameplay/result logic and CSS preserved with preview routes/shared public storage, real artwork, lazy game start, public statistics, no tracking/PWA, syntax.');
