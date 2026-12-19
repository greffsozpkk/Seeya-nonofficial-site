const assert=require('node:assert/strict');
const {newsStatus}=require('../src/shared/news-status');
assert.equal(newsStatus({},'씨야'),'');
const data={lastCheckedAt:'2026-10-05T06:00:00Z',categoryContentUpdatedAt:{'씨야':'2026-10-04T01:00:00Z'},categoryStatus:{'씨야':{status:'unchanged'}}};
const text=newsStatus(data,'씨야');
assert(text.includes('최근 확인')&&text.includes('기사 반영')&&text.includes('추가 기사 없음'));
assert(newsStatus({...data,categoryStatus:{'씨야':{status:'error'}}},'씨야').includes('검색 연결 실패'));
assert(!newsStatus({lastCheckedAt:'invalid'},'씨야').includes('Invalid'));
const more={...data,categoryContentUpdatedAt:{...data.categoryContentUpdatedAt,남규리:'2026-10-05T05:00:00Z',김연지:'invalid'},
 categoryStatus:{...data.categoryStatus,남규리:{status:'changed'}}};
assert.equal(newsStatus(more,''),newsStatus(more,'남규리'));
assert.notEqual(newsStatus(more,''),newsStatus(more,'씨야'));
assert(!newsStatus(more,'').includes('추가 기사 없음'));
assert(newsStatus({...more,categoryStatus:{씨야:{status:'error'},남규리:{status:'changed'}}},'').includes('일부 검색 연결 실패'));
assert(newsStatus({...more,categoryStatus:{씨야:{status:'error'},남규리:{status:'error'}}},'').includes('검색 연결 실패'));
assert.equal(newsStatus({},''),'');
console.log('PASS news: distinct check/content dates, empty and error status.');
