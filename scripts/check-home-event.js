'use strict';
const assert=require('node:assert/strict');
const {EVENT,STORAGE_KEY,active,koreaDay,suppressed,render}=require('../src/renewal/home-event');
const {initHomeEvent}=require('../src/renewal/home-event-client');
assert(!active(new Date('2026-12-23T14:59:59Z')));
assert(active(new Date('2026-12-23T15:00:00Z')));
assert(active(new Date('2027-01-10T14:59:59.999Z')));
assert(!active(new Date('2027-01-10T15:00:00Z')));
assert(!active(new Date('invalid')));
assert.equal(koreaDay(new Date('2026-12-25T15:00:00Z')),'2026-12-26');
assert(!suppressed('2026-12-25',new Date('2026-12-25T15:00:00Z')));
function setup({saved=null,blocked=false,present=true,date='2026-12-25T12:00:00+09:00'}={}){
 const node=()=>({events:{},addEventListener(k,fn){this.events[k]=fn;}});
 let current=new Date(date),value=saved;
 const buttons=['today','never','close'].map(mode=>({...node(),dataset:{eventDismiss:mode}}));
 const dialog={...node(),open:false,showModal(){this.open=true;},close(){this.open=false;this.events.close?.();},querySelectorAll(){return buttons;}};
 const classes=new Set(),doc={...node(),getElementById(){return present?dialog:null;},documentElement:{classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}}};
 const win={...node(),localStorage:{getItem(){if(blocked)throw Error('blocked');return value;},setItem(k,v){assert.equal(k,STORAGE_KEY);if(blocked)throw Error('blocked');value=v;}},setTimeout(){return 1;},clearTimeout(){}};
 initHomeEvent(doc,win,()=>current);
 return {dialog,doc,win,classes,click(mode){buttons.find(b=>b.dataset.eventDismiss===mode).events.click();},saved:()=>value,at(date){current=new Date(date);doc.events.visibilitychange?.();}};
}
for(const mode of ['today','never','close']){
 const s=setup();assert(s.dialog.open);s.click(mode);assert(!s.dialog.open);assert(!s.classes.size);
 assert.equal(s.saved(),mode==='today'?'2026-12-25':mode==='never'?'never':null);
}
assert(!setup({saved:'2026-12-25'}).dialog.open);
assert(setup({saved:'2026-12-24'}).dialog.open);
assert(!setup({saved:'never'}).dialog.open);
assert(!setup({present:false}).dialog.open);
assert(!setup({date:EVENT.end}).dialog.open);
const blocked=setup({blocked:true});blocked.click('today');assert(!blocked.dialog.open);
const expiry=setup();expiry.at(EVENT.end);assert(!expiry.dialog.open);assert(!expiry.classes.size);
const escape=setup();escape.dialog.events.cancel({preventDefault(){}});assert(!escape.dialog.open);assert.equal(escape.saved(),null);
const record=require('../data/archive.json').find(r=>r.id==='20261224-seeya-season-greetings-preorder');
assert(record.additionalSources.some(s=>s.url===EVENT.url));
assert.equal(STORAGE_KEY,'seeya-home-event:seeya-season-greetings-2027');
assert(render().includes('src="/images/events/seeya-season-greetings-2027.jpg"'));
assert(require('node:fs').existsSync(require('node:path').join(__dirname,'../images/events/seeya-season-greetings-2027.jpg')));
assert(render().includes(EVENT.url));assert(render().includes('오늘 하루 보지 않기'));assert(render().includes('다시 보지 않기'));
console.log('PASS home event: KST period/midnight, today/never/close, storage failure, expiry, Escape and home-only dialog.');
