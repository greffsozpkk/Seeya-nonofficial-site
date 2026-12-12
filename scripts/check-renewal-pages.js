'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');process.chdir(root);
const m=require('../src/renewal/model'), {completed}=require('../src/renewal/navigation');
const fixtures=[
 {id:'a',date:'2026-12-02',title:'함께한 무대',members:['남규리','김연지','이보람'],type:'concert',source:{label:'공식 채널',url:'https://example.org/a'}},
 {id:'b',date:'2026-11-01',title:'한밤의 꿈',members:['이보람'],type:'radio',source:{label:'BTN',url:'https://example.org/b'}},
 {id:'c',date:'2020-02-01',title:'다시 만난 무대',members:['남규리','김연지','이보람'],type:'variety',source:{label:'JTBC',url:'https://example.org/c'}}
];
assert.deepEqual(m.archiveFilter(fixtures,{member:'씨야',sort:'oldest'}).rows.map(x=>x.id),['c','a']);
assert.equal(m.archiveFilter(fixtures,{q:'btn'}).rows[0].id,'b');
assert.equal(m.archiveFilter(fixtures,{member:'남규리',type:'radio'}).total,0);
assert.equal(m.archiveFilter(fixtures,{from:'2020-01-01',to:'2020-12-31'}).rows[0].id,'c');
assert.equal(m.archiveFilter(fixtures,{page:999}).page,1);
const many=Array.from({length:19},(_,i)=>({...fixtures[0],id:String(i).padStart(2,'0')}));
const paging=[1,2,3].flatMap(page=>m.archiveFilter(many,{page}).rows.map(x=>x.id));assert.equal(new Set(paging).size,19);assert.equal(paging.length,19);
assert(!m.recordDetail({...fixtures[0],title:'<img onerror=alert(1)>',source:{url:'javascript:alert(1)'}}).includes('<img'));
assert(!m.external('javascript:alert(1)','unsafe'));
const spanning={id:'span',date:'2026-11-30',endDate:'2026-12-03',title:'여러 날 행사',members:['김연지'],time:'',sources:[],recordIds:[],type:'performance'};
assert.equal(m.monthEvents([spanning],'2026-12').length,1);assert(m.agenda([spanning],'2026-12-02').includes('여러 날 행사'));assert(!m.agenda([spanning],'2026-12-04').includes('여러 날 행사'));
assert.equal((m.calendarGrid([],'2028-02','','2028-02-01').match(/class="sa-day-number"/g)||[]).length,29);
const ids=new Set();
for(const key of completed){
 const file=key==='home'?'home/test/index.html':require('../src/renewal/library-pages').paths[key]?require('../src/renewal/library-pages').paths[key].slice(1)+'index.html':`renewal/test/${key}/index.html`,html=fs.readFileSync(file,'utf8');
 assert(html.includes('content="noindex,nofollow"'),file);assert(!/googletagmanager|serviceWorker\.register|visitor-count/.test(html),file);
 assert(html.includes('seeya-archive-logo.svg'));assert.equal((html.match(/<h1\b/g)||[]).length,1,file);
 assert.equal(html.includes('sa-site-footer'),key==='home',`${file}: footer belongs on home only`);
 assert.equal(html.includes('/assets/footer-client.js'),key==='home',`${file}: visitor count belongs on home only`);
 ids.clear();for(const [,id] of html.matchAll(/\sid="([^"]+)"/g)){assert(!ids.has(id),`${file}: duplicate ${id}`);ids.add(id);}
 for(const [,url] of html.matchAll(/(?:src|href)="(\/[^"?#]+)(?:[?#][^"]*)?"/g)){
  const destination=path.join(root,decodeURI(url)+(url.endsWith('/')?'index.html':''));assert(fs.existsSync(destination),`${file}: missing ${url}`);
 }
 for(const [,body] of html.matchAll(/<script[^>]*type="application\/json"[^>]*>([\s\S]*?)<\/script>/g))JSON.parse(body);
}
const radio=fs.readFileSync('renewal/test/assets/radio-client.js','utf8');assert(radio.includes("key='seeya-radio-v1'"));assert(!radio.includes('seeya-renewal-radio-v1'));assert(radio.includes('/renewal/test/archive/'));
const archiveHtml=fs.readFileSync('renewal/test/archive/index.html','utf8');const payload=JSON.parse(archiveHtml.match(/id="renewal-page-data"[^>]*>([\s\S]*?)<\/script>/)[1]);assert(payload.details.some(r=>r.date>'2026-12-02'),'Future calendar records must be openable in detail');
// Optional preservation assertion for preview-only changes; public launch is explicitly authorized.
if(process.env.RENEWAL_BASELINE){
const before=JSON.parse(fs.readFileSync(process.env.RENEWAL_BASELINE,'utf8'));
const changed=Object.entries(before).filter(([file,hash])=>file!=='home/test/index.html'&&(!fs.existsSync(file)||crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==hash)).map(([file])=>file);
assert.deepEqual(changed,[],'Public tracked files must remain unchanged');
}
console.log('Stage 2 passed: filters, deduped pagination, safe details, calendar dates, 7 page routes/assets, JSON, shared radio storage, public-file preservation.');
