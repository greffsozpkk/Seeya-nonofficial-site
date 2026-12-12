'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const pages=require('../src/renewal/extra-pages');
const record=(id,date)=>({id,date,title:id,type:'broadcast',members:['씨야']});
let html=pages.today({today:'2026-12-03',rows:[record('older','2006-12-03'),record('newer','2020-12-03'),record('other','2020-12-02')]});
assert.equal((html.match(/is-featured/g)||[]).length,1);
assert(html.includes('같은 날의 다른 기록'));
assert(html.indexOf('record=newer')<html.indexOf('record=older'));
assert(!html.includes('record=other'));
html=pages.today({today:'2026-01-01',rows:[record('year-end','2024-12-31'),record('year-start','2025-01-02'),record('outside','2025-01-09')]});
assert(html.includes('이번 주의 씨야'));
assert(html.includes('record=year-end')&&html.includes('record=year-start'));
assert(!html.includes('record=outside'));

// A shared placeholder mounts before the page controller. Updating its callback
// must not retain the placeholder's reload handler or register a second listener.
const listeners=[],node={addEventListener:(event,fn)=>listeners.push(fn),removeAttribute(){},setAttribute(){}};
let href='https://example.test/renewal/test/archive/?q=씨야&member=김연지',state={detail:false},replaces=0;
const context={window:{},document:{body:{dataset:{}},getElementById:id=>id==='list'?node:{},querySelectorAll:()=>[],addEventListener(){}},
 location:{get href(){return href;}},history:{get state(){return state;},replaceState:(s,title,url)=>{state=s;href=String(url);replaces++;}},
 URL,URLSearchParams,Map,MutationObserver:class{observe(){}},addEventListener(){},setTimeout,clearTimeout};
vm.runInNewContext(fs.readFileSync('src/renewal/ui.js','utf8'),context);
const UI=context.window.RenewalUI;let old=0,current=0;
UI.watch('list',{reset:()=>old++});UI.watch('list',{reset:()=>current++});
assert.equal(listeners.length,1);
listeners[0]({preventDefault(){},target:{closest:()=>({dataset:{stateAction:'reset'}})}});
assert.equal(old,0);assert.equal(current,1);
UI.query({page:2,member:null});
assert.equal(replaces,1);assert.equal(new URL(href).searchParams.get('q'),'씨야');
assert.equal(new URL(href).searchParams.get('page'),'2');assert.equal(new URL(href).searchParams.has('member'),false);
assert.equal(state.detail,false);
assert.equal((UI.skeleton(true).match(/class="sa-skeleton"/g)||[]).length,3);
assert.equal((UI.empty().match(/<button /g)||[]).length,1);
for(const file of ['ui.js','client.js','pages-client.js','extra-client.js','radio-client.js','map-client.js','diary-client.js'])new vm.Script(fs.readFileSync('renewal/test/assets/'+file,'utf8'),{filename:file});
console.log('Review regressions passed: same-day records, week/year boundary, reset callbacks, filter URL preservation, state UI, generated JavaScript.');
