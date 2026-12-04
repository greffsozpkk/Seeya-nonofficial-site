'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
const html=key=>read(`renewal/test/${key}/index.html`);
const payload=(key,id)=>JSON.parse(html(key).match(new RegExp(`id="${id}"[^>]*>([\\s\\S]*?)<\\/script>`))[1]);
const members=html('members');for(const [name,role] of [['남규리','대표'],['김연지','전무'],['이보람','상무']])assert(members.includes(`>${name}</h2><span class="sa-tag">${role}`));
assert.equal((members.match(/class="sa-member-signature"/g)||[]).length,3);
const diary=payload('diary','passportCatalog');assert(diary.playFormats.lyrics.total>0&&diary.playFormats.exam.total>0);assert.equal(diary.tour.length,8);assert(diary.tour.some(e=>e.date==='2026-08-29'));assert(diary.tour.some(e=>e.date==='2026-08-30'));
const bundle=read('renewal/test/assets/diary-client.js');assert(bundle.includes("KEY='seeya-renewal-passport-v1'"));assert(!bundle.includes("KEY='seeya-passport-v1'"));assert(!bundle.includes('serviceWorker.register'));assert(!bundle.includes('accounts.oauth2'),'No Google auth in test diary');assert(bundle.includes('seeya-renewal-diary-image-draft-v1'));
for(const file of ['client','pages-client','extra-client','radio-client','map-client','diary-client'])new vm.Script(read(`renewal/test/assets/${file}.js`));
assert(!fs.existsSync('renewal/test/recap/index.html'));
assert(!read('home/test/index.html').includes('/renewal/test/recap/'));
const gallery=payload('gallery','renewal-extra-data');for(const p of [...gallery.photos,...gallery.characters])if(p.image.startsWith('/'))assert(fs.existsSync('.'+p.image.split(/[?#]/)[0]),p.image);
const fans=payload('fans','renewal-extra-data').posts;assert.equal(new Set(fans.map(p=>p.id)).size,fans.length);
const news=payload('news','renewal-extra-data');assert.deepEqual(Object.keys(news.groups),['씨야','남규리','김연지','이보람']);
// Keep the complete maker letter, with HTML escaping, instead of inventing a new message.
const {esc}=require('../src/renewal/model');for(const line of require('../src/data/letter.json').paragraphs.flat())assert(html('about').includes(esc(line)));
console.log(`Extra pages passed: signatures/ranks, isolated diary storage, catalog, JS syntax, retired recap removed, images, ${fans.length} distinct fan posts, full original letter.`);
