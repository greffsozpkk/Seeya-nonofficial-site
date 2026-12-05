'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const calendar=require('../src/renewal/model').calendar;
const payload=file=>JSON.parse(fs.readFileSync(file,'utf8').match(/id="renewal-page-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
const archive=payload('renewal/test/archive/index.html'),schedule=payload('renewal/test/calendar/index.html');
const rows=JSON.parse(fs.readFileSync('data/archive.json','utf8'));
const ids=values=>values.map(r=>r.id).sort();
assert.deepEqual(ids(archive.details),ids(rows.filter(r=>!r.hidden)),'Rebuild the preview after changing archive data');
assert.deepEqual(ids(archive.rows),ids(rows.filter(r=>!r.hidden && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.date<=schedule.today && !['scheduled','upcoming','hidden'].includes(r.status) && !['scheduled','upcoming'].includes(r.eventState))));
const expectedEvents=JSON.parse(require('../src/renewal/preview-boundary').links(JSON.stringify([...calendar.buildEvents(rows),...(JSON.parse(fs.readFileSync('calendar/events.json','utf8')).anniversaries||[])])));
assert.deepEqual(schedule.events,expectedEvents,'Preview calendar is stale');

// Exercise the preview's actual event handlers: errors must stay local and clear
// when the user corrects an input, chooses a video, or closes the dialog.
const source=fs.readFileSync('src/client/my-concert-specials.js','utf8');
const adapted=require('../src/renewal/concert-adapter')(source);
const nodes=new Map();
function node(id){if(!nodes.has(id))nodes.set(id,{value:'',textContent:'',handlers:{},addEventListener(type,fn){(this.handlers[type]??=[]).push(fn);},emit(type,event={target:{id:'test'}}){for(const fn of this.handlers[type]||[])fn(event);},querySelector(){return null;},querySelectorAll(){return [];},close(){this.emit('close');}});return nodes.get(id);}
const Show={vcrLibrary:[],vcrTypes:{},media:{channels:{},vcr:[]}};
const moduleContext={module:{exports:{}},require:ref=>ref.endsWith('my-concert-show')?Show:{}};
vm.runInNewContext(adapted,moduleContext);
const announcements=[];
moduleContext.module.exports({root:node('root'),$:node,esc:s=>s,getDraft:()=>({vcrs:[]}),getSongs:()=>[],getTarget:()=>'',apply(){},announce:s=>announcements.push(s)});
node('mcMode').value='fixed';node('mcGap').value='1';
const click=dataset=>({target:{closest:()=>({dataset})}});
const invalid=()=>{node('root').emit('click',click({special:'save'}));assert.equal(node('mcSpecialError').textContent,'영상을 선택해 주세요.');assert.equal(announcements.length,0);};
invalid();node('mcSpecialFields').emit('input');assert.equal(node('mcSpecialError').textContent,'');
invalid();node('mcSpecialFields').emit('change');assert.equal(node('mcSpecialError').textContent,'');
invalid();node('mcSpecialFields').emit('click',click({video:'example-video'}));assert.equal(node('mcSpecialError').textContent,'');
node('mcSpecialError').textContent='test';node('root').emit('click',click({special:'cancel'}));assert.equal(node('mcSpecialError').textContent,'');
const members=fs.readFileSync('renewal/test/members/index.html','utf8');
assert(!members.includes('최근 솔로'));assert(members.includes('사랑한다는 말로도 채울 수 없던 우리'));assert(members.includes('2026.11.16'));
console.log(`Final fixes passed: ${archive.rows.length} archive rows, ${archive.details.length} details, ${schedule.events.length} calendar events, corrected member introduction, VCR errors and recovery.`);
