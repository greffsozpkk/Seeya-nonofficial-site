'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const library=require('../src/renewal/library-pages'),songs=require('../src/shared/stage-data').songs;
const read=p=>fs.readFileSync(p,'utf8');
for(const route of Object.values(library.paths)){
 const html=read(route.slice(1)+'index.html');
 assert(html.includes('noindex,nofollow'),route);
 assert.equal((html.match(/<h1\b/g)||[]).length,1,route);
 for(const [,url] of html.matchAll(/(?:src|href)="(\/[^"?#]+)(?:[?#][^"]*)?"/g))assert(fs.existsSync(decodeURI(url.slice(1)+(url.endsWith('/')?'index.html':''))),url);
}
for(const song of songs){
 const html=read(library.paths.stages.slice(1)+song.id+'/index.html');
 assert(html.includes('/renewal/test/music/stages/'));
 assert(!/href="\/music\//.test(html));
 assert(!/href="\/archive\/\?/.test(html));
}
const chants=read(library.paths.fanchant.slice(1)+'index.html');
assert.equal((chants.match(/data-chant="\d+"/g)||[]).length,require('../src/data/fanchant.json').length);
const mag=read(library.paths.magazine.slice(1)+'index.html');
assert.equal((mag.match(/<figure\b/g)||[]).length,13);
for(let i=1;i<=13;i++)assert(mag.includes(`id="page-${i}"`));
const live=read(library.paths.live.slice(1)+'index.html');assert(live.includes('seeya-renewal-passport-'));
const letters=read('renewal/test/assets/letters-client.js');
assert(letters.includes('seeya-renewal-galaxy-v1'));assert(letters.includes('seeya-renewal-passport-'));
assert(!letters.includes("'seeya-passport-"));assert(!letters.includes('seeya-galaxy-prototype-v1'));
assert(letters.includes("document.body.dataset.page==='fan-letters'"));
assert(!read(library.paths.letters.slice(1)+'index.html').includes('data-page="fan-letters"'));
for(const name of ['library-client','letters-client'])new vm.Script(read(`renewal/test/assets/${name}.js`));
assert.equal(library.links('href="https://example.com/music/stages/"'),'href="https://example.com/music/stages/"');
console.log(`Library passed: 5 routes, ${songs.length} song details, 12 chants, 13 magazine pages, separate test letter/diary storage, safe links and bundle syntax.`);
