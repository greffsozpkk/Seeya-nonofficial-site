'use strict';
const assert=require('node:assert/strict');
const {applyContent,sourceKey,correctRecord}=require('./apply-archive-content');
const {removeAutomaticSources}=require('./apply-archive-content');
const autoLinks={id:'reviewed-links',source:{url:'https://youtu.be/primary',autoDiscovery:true},additionalSources:[{url:'https://youtu.be/other',autoDiscovery:true},{url:'https://youtu.be/manual'},{url:'https://youtu.be/keep',autoDiscovery:true}]};
const cleanLinks=removeAutomaticSources(autoLinks,['https://www.youtube.com/watch?v=other','https://youtu.be/manual','https://youtu.be/primary']);
assert.deepEqual(cleanLinks.additionalSources.map(s=>s.url),['https://youtu.be/manual','https://youtu.be/keep']);
assert.deepEqual(cleanLinks.source,autoLinks.source);
assert.equal(autoLinks.additionalSources.length,3);
assert.deepEqual(removeAutomaticSources({...autoLinks,hidden:true},['https://youtu.be/other']),{...autoLinks,hidden:true});
const batches=require('../src/data/archive-content-updates.json');
const batch=batches[0],first=batch.additions[0];
const fixture=batch.updates.map(p=>({id:p.id,date:'2006-01-01',note:'운영자가 작성한 설명',source:{url:'https://example.org/'+p.id},custom:'preserve'}));
fixture.push({id:'user-record',date:'2026-10-01',note:'keep'});
const before=JSON.stringify(fixture),result=applyContent(fixture);
assert.equal(JSON.stringify(fixture),before,'Must not mutate input');
assert.equal(result.rows.length,fixture.length+batches.reduce((n,b)=>n+b.additions.length,0));
assert.deepEqual(applyContent(result.rows,result.applied),result,'Ledger makes import idempotent');
assert.deepEqual(applyContent(result.rows).rows,result.rows,'Sources and notes must not duplicate');
for(const patch of batch.updates){const row=result.rows.find(r=>r.id===patch.id);assert.equal(row.date,'2006-01-01');assert.equal(row.custom,'preserve');assert(row.note.startsWith('운영자가 작성한 설명'));}
const deleted=result.rows.filter(r=>r.id!==first.id);
assert.deepEqual(applyContent(deleted,result.applied).rows,deleted,'Later manager deletions must persist');
const auto={...first,id:'auto-import',title:'관리자 제목',source:{...first.source,url:first.source.url.replace('www.youtube.com/watch?v=','youtu.be/')}};
const merged=applyContent([...fixture,auto]);
assert.equal(merged.rows.length,result.rows.length);assert(!merged.rows.some(r=>r.id===first.id));assert.equal(merged.rows.find(r=>r.id==='auto-import').title,'관리자 제목');
const hidden={...auto,hidden:true};assert.deepEqual(applyContent([...fixture,hidden]).rows.find(r=>r.id===hidden.id),hidden);
assert.equal(sourceKey('https://www.instagram.com/name/reel/ABC/?utm_source=test'),sourceKey('https://instagram.com/p/ABC/'));
assert.equal(sourceKey('https://youtube.com/shorts/ABC?si=x'),sourceKey('https://youtu.be/ABC'));
assert(!applyContent([]).rows.some(r=>r.id===batch.updates[0].id),'Do not recreate deleted supplement targets');
console.log('PASS: archive content import, URL deduplication, preserved edits/deletions, one-time ledger.');
const original={id:'date-review',date:'2020-02-29',dateBasis:'video-published',publishedDate:'2020-02-29',note:'keep',source:{url:'https://youtu.be/-sBEvFr5Rs0'}};
const correction={sourceUrl:'https://www.youtube.com/watch?v=-sBEvFr5Rs0',expected:{date:'2020-02-29',dateBasis:'video-published'},values:{date:'2008-12-19',dateBasis:'broadcast',dateStatus:'tentative'}};
const fixed=correctRecord(original,correction,'2026-10-03');
assert.equal(fixed.date,'2008-12-19');assert.equal(fixed.publishedDate,'2020-02-29');assert.equal(fixed.note,'keep');assert.equal(original.date,'2020-02-29');
assert.deepEqual(correctRecord(fixed,correction,'2026-10-03'),fixed);
for(const changes of [{date:'2008-12-20'},{dateBasis:'broadcast'},{hidden:true},{source:{url:'https://example.com/changed'}}]){
 const edited={...original,...changes};assert.deepEqual(correctRecord(edited,correction,'2026-10-03'),edited,'Preserve manager changes and unrelated sources');
}
assert.throws(()=>correctRecord(original,{...correction,values:{id:'changed'}},'2026-10-03'),/Unsupported/);
const hidePatch={sourceUrl:original.source.url,expected:{date:original.date},values:{hidden:true}};
assert.equal(correctRecord(original,hidePatch,'2026-10-16').hidden,true);
assert.equal(original.hidden,undefined,'Reviewed exclusion must not mutate the source');
assert.deepEqual(correctRecord({...original,date:'2026-10-16'},hidePatch,'2026-10-16'),{...original,date:'2026-10-16'},'Do not hide a later manager correction');
console.log('PASS: guarded broadcast-date correction, publication date preservation and repeat application.');
const scheduled={id:'completed-review',title:'공연',eventState:'scheduled',calendar:{time:'18:00'},source:{url:'https://example.com/event'}};
for(const [field,value] of [['eventState','completed'],['calendar',{time:'18:50'}]]){
 const patch={sourceUrl:scheduled.source.url,expected:{[field]:scheduled[field]},values:{[field]:value}};
 assert.deepEqual(correctRecord(scheduled,patch,'2026-10-05')[field],value);
 const managerEdit={...scheduled,[field]:field==='eventState'?'cancelled':{time:'19:00'}};
 assert.deepEqual(correctRecord(managerEdit,patch,'2026-10-05'),managerEdit,'Later schedule edits take precedence');
}

const review=batches.find(b=>b.id==='archive-2026-10-05-review');
for(const m of review.merges){
 const child={id:m.id,autoDiscovery:true,...m.expected},parent={id:m.targetId,source:{url:m.parentSource},note:'keep'};
 const mergeResult=applyContent([child,parent]);
 const merged=mergeResult.rows.find(r=>r.id===m.id),target=mergeResult.rows.find(r=>r.id===m.targetId);
 assert.equal(merged.mergedInto,m.targetId);assert.equal(merged.hidden,true);
 assert(target.additionalSources.some(s=>sourceKey(s.url)===sourceKey(child.source.url)));
 assert(!applyContent([child]).rows.find(r=>r.id===m.id).hidden,'Do not hide without surviving parent');
 const edited={...child,title:'Later manager edit'};
 assert(!applyContent([edited,parent]).rows.find(r=>r.id===m.id).hidden,'Preserve later edits');
}
assert.equal(review.additions.length,8);
assert.equal(new Set(review.additions.map(r=>r.date+' '+r.calendar.time)).size,8);
console.log('PASS: reviewed clip merges preserve IDs, sources, edits and deleted parents; eight distinct SIX performances.');

// A completed event can lead with the actual recording, retaining its announcement.
const latest=batches.find(b=>b.id==='archive-2026-10-12-fans-and-live');
for(const patch of latest.updates.filter(p=>p.correction?.values.source)){
 const fixture={id:patch.id,...patch.correction.expected};
 const earlier=batches.filter(b=>b.id!==latest.id).map(b=>b.id);
 const updated=applyContent([fixture],earlier).rows.find(r=>r.id===fixture.id);
 assert.equal(updated.source.url,patch.correction.values.source.url);
 assert(updated.additionalSources.some(s=>sourceKey(s.url)===sourceKey(fixture.source.url)),'Preserve original announcement');
 const edited={...fixture,source:{label:'Manager choice',url:'https://example.org/newer'}};
 assert.deepEqual(applyContent([edited],earlier).rows.find(r=>r.id===fixture.id).source,edited.source,'Keep manager-selected primary source');
}
console.log('PASS: completed event recording promotion retains announcement and newer manager choice.');

// Keep the original shared URL while moving a video entry to the verified performance date.
const baekmaId='20061119-ssu-baekma-video';
const baekma=result.rows.filter(row=>row.id===baekmaId);
assert.equal(baekma.length,1);
assert.deepEqual([baekma[0].type,baekma[0].date,baekma[0].dateBasis,baekma[0].publishedDate],['event','2006-10-11','event','2006-11-19']);
const campusEvents=require('../src/shared/calendar-data').buildEvents(baekma);
assert.deepEqual(campusEvents.map(e=>[e.date,e.type]),[['2006-10-11','performance']]);
const priorBaekma=batches.flatMap(b=>b.additions).find(row=>row.id===baekmaId);
const baekmaPatch=batches.flatMap(b=>b.updates).find(p=>p.id===baekmaId&&p.correction?.values?.type==='event');
const manuallyEdited={...priorBaekma,type:'concert'};
assert.equal(correctRecord(manuallyEdited,baekmaPatch.correction,'2026-12-25'),manuallyEdited);
