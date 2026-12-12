'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');process.chdir(root);
const B=require('../src/renewal/preview-boundary');
assert.equal(B.links('href="https://example.org/archive/a"'),'href="https://example.org/archive/a"');
assert.equal(B.links(B.links('href="/archive/concerts/the-fan-2026/"')),'href="/renewal/test/archive/concerts/the-fan-2026/"');
// Data requests keep the shared endpoint while page links enter the preview.
for(const url of ['/game/my-concert/catalog.json','/game/worldcup/catalog.json?v=1','/archive/records.json']){
 assert.equal(B.links(`fetch('${url}')`),`fetch('${url}')`);
}
assert.equal(B.links('href="/game/my-concert/"'),'href="/renewal/test/play/my-concert/"');
// Run the same transformed saving modules as the generated games, without browser state.
const cache={};function load(file){file=path.resolve(file);if(cache[file])return cache[file].exports;const m={exports:{}};cache[file]=m;
 if(file.endsWith('.json'))m.exports=JSON.parse(fs.readFileSync(file));else vm.runInThisContext('(function(require,module,exports){'+B.storage(B.links(fs.readFileSync(file,'utf8')))+'\n})',{filename:file})(ref=>load(path.resolve(path.dirname(file),ref)+(path.extname(ref)?'':'.js')),m,m.exports);return m.exports;}
const S=load('src/shared/passport-play-save.js');
const P=load('src/shared/passport.js');
const values=new Map([['seeya-renewal-passport-v1','OLD_PREVIEW_SENTINEL'],['seeya-passport-play-auto-v1','false']]);
const store={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};
const OriginalP=require('../src/shared/passport');
const existing=S.result('existing-public-game',{game:'exam',score:60,maxScore:100,total:25});
S.save(store,existing);
assert.equal(P.KEY,OriginalP.KEY);
assert.equal(P.storage(store).get().entries[0].entryId,existing.entryId);
S.preference(store,true);assert.equal(values.get('seeya-passport-play-auto-v1'),'true');
const record=S.result('renewal-shared-check',{game:'exam',score:80,maxScore:100,total:25});
S.save(store,record);assert(S.save(store,record).already);
assert.deepEqual(OriginalP.storage(store).get().entries.map(e=>e.entryId).sort(),[existing.entryId,record.entryId].sort());
assert.equal(values.get('seeya-renewal-passport-v1'),'OLD_PREVIEW_SENTINEL');
assert(!values.has('seeya-renewal-passport-play-auto-v1'));
const keys="seeya-passport-v1 seeya-diary-image-draft-v1 seeya-radio-v1 'seeya-my-concert-test-v1' 'seeya-our-stage-public-v1' 'seeya-worldcup-v1'";
assert.equal(B.storage(keys),keys);
// Every static preview destination and quoted dynamic directory must resolve.
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);}
const htmls=['home/test/index.html',...files('renewal/test').filter(f=>f.endsWith('.html'))];
for(const f of htmls){const s=fs.readFileSync(f,'utf8');for(const [,url] of s.matchAll(/(?:href|src)="(\/renewal\/test\/[^"?#]*)(?:[?#][^"]*)?"/g))assert(fs.existsSync('.'+url+(url.endsWith('/')?'index.html':'')),`${f}: ${url}`);}
for(const f of ['map-client.js','diary-client.js','library-client.js']){const s=fs.readFileSync('renewal/test/assets/'+f,'utf8');assert(!/href=["']\/(?:game|archive\/concerts|about\/install|diary\/privacy)\//.test(s),f);}
for(const id of require('../src/data/concerts.json').map(c=>c.id))assert(fs.existsSync('renewal/test/archive/concerts/'+id+'/index.html'));
for(const url of ['about/install','about/notifications','diary/privacy'])assert(fs.existsSync('renewal/test/'+url+'/index.html'));
console.log('Boundary passed: shared public result save, deduplication, shared preferences, preserved existing records, all preview links and concert/guide routes.');
