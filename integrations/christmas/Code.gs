// Use a new, standalone Apps Script project for this test. Run setupChristmas once.
const SERVICE = 'seeya-christmas-test-2026-v1';
const TAB = '공동 트리 테스트';
const HEAD = ['가사 ID','닉네임','노래 제목','가사','영상 ID','등록 시각 (UTC)','수정 시각 (UTC)','버전','마지막 요청','비밀번호 검증값','상태'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function setupChristmas() {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const props = PropertiesService.getScriptProperties();
    const id = props.getProperty('TREE_BOOK');
    const book = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.create('씨야 크리스마스 트리 · 공동 테스트');
    if (!id) props.setProperty('TREE_BOOK', book.getId());
    const tab = book.getSheetByName(TAB) || book.insertSheet(TAB);
    if (!tab.getLastRow()) {
      tab.appendRow(HEAD);
      tab.setFrozenRows(1);
      tab.getRange(1,1,1,HEAD.length).setBackground('#184837').setFontColor('#ffffff').setFontWeight('bold');
      tab.setColumnWidth(3,220);
      tab.setColumnWidth(4,400);
      tab.setColumnWidths(6,2,210);
      tab.hideColumns(9,2);
    }
    checkTable_(tab);
    if (!props.getProperty('TREE_SECRET')) {
      if (tab.getLastRow()>1) throw Error('SETUP');
      props.setProperty('TREE_SECRET',Utilities.getUuid()+Utilities.getUuid());
    }
    SpreadsheetApp.flush();
    console.log(book.getUrl());
  } finally { lock.releaseLock(); }
}

function checkTable_(tab) {
  if (!tab || tab.getRange(1,1,1,HEAD.length).getValues()[0].join('|')!==HEAD.join('|')) throw Error('SETUP');
  return tab;
}
function table_() {
  const id=PropertiesService.getScriptProperties().getProperty('TREE_BOOK');
  if (!id) throw Error('SETUP');
  return checkTable_(SpreadsheetApp.openById(id).getSheetByName(TAB));
}
function validateRequest_(q) {
  if (!q || q.service!==SERVICE || !['create','edit','delete'].includes(q.action) ||
      typeof q.id!=='string' || !UUID.test(q.id) || typeof q.requestId!=='string' || !UUID.test(q.requestId) ||
      typeof q.proof!=='string' || !/^[0-9a-f]{64}$/.test(q.proof) ||
      (q.action!=='create' && (!Number.isSafeInteger(q.revision)||q.revision<1))) throw Error('INVALID');
  if (q.action==='delete') return;
  for (const value of [q.nickname,q.songTitle,q.message]) {
    if (typeof value!=='string'||!value.trim()||/[\u0000-\u001f\u007f]/.test(value)) throw Error('INVALID');
  }
  if (q.nickname.length>20 || q.songTitle.length>80 || Array.from(q.message).length>80 ||
      (q.songId!==undefined && (typeof q.songId!=='string'||!/^[-\w]{11}$/.test(q.songId)))) throw Error('INVALID');
}
// Prefix free text to prevent spreadsheet formulas and automatic type conversion.
function textCell_(text) { return '\u200b'+text; }
function readCell_(cell) { return String(cell).replace(/^\u200b/,''); }
function publicEntry_(row) {
  const entry={id:row[0],nickname:readCell_(row[1]),songTitle:readCell_(row[2]),message:readCell_(row[3]),
    createdAt:readCell_(row[5]),revision:row[7]};
  if (row[4]) entry.songId=readCell_(row[4]);
  return entry;
}
function publicList_(rows) {
  return rows.filter(r=>r[10]==='공개').map(publicEntry_);
}
function changeRow_(q,old,digest,failed,now) {
  if (old) {
    if (old[9]!==digest) { failed(); throw Error('PASSWORD'); }
    if (old[10]==='숨김') throw Error('MISSING');
    if (old[8]===q.requestId) return old;
    if (old[10]!=='공개') throw Error('MISSING');
    if (q.action==='create'||old[7]!==q.revision) throw Error('CONFLICT');
  } else if (q.action!=='create') throw Error('MISSING');
  const revision=old?old[7]+1:1;
  if (q.action==='delete') return [q.id,'','','','','','',revision,q.requestId,digest,'삭제'];
  return [q.id,textCell_(q.nickname.trim()),textCell_(q.songTitle.trim()),textCell_(q.message.trim()),
    q.songId?textCell_(q.songId):'',old?old[5]:textCell_(now),old?textCell_(now):'',revision,q.requestId,digest,'공개'];
}
function result_(row) {
  return row[10]==='공개'?{entry:publicEntry_(row)}:{id:row[0]};
}
function respond_(task) {
  let body;
  try { body={ok:true,service:SERVICE,...task()}; }
  catch (e) {
    const allowed=['INVALID','SETUP','BUSY','LIMIT','PASSWORD','MISSING','CONFLICT'];
    body={ok:false,service:SERVICE,code:allowed.includes(e.message)?e.message:'SERVER'};
  }
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() {
  return respond_(()=>({entries:publicList_(table_().getDataRange().getValues().slice(1))}));
}
function doPost(e) {
  return respond_(()=>{
    if (!e.postData || e.postData.contents.length>5000) throw Error('INVALID');
    const q=JSON.parse(e.postData.contents);
    validateRequest_(q);
    const lock=LockService.getScriptLock();
    if (!lock.tryLock(8000)) throw Error('BUSY');
    try {
      const tab=table_(),last=tab.getLastRow();
      const cell=last>1 && tab.getRange(2,1,last-1,1).createTextFinder(q.id).matchEntireCell(true).findNext();
      const index=cell?cell.getRow():last+1;
      const old=cell && tab.getRange(index,1,1,HEAD.length).getValues()[0];
      const secret=PropertiesService.getScriptProperties().getProperty('TREE_SECRET');
      if (!secret) throw Error('SETUP');
      const cache=CacheService.getScriptCache(),tries=Number(cache.get(q.id)||0);
      if (tries>=8) throw Error('LIMIT');
      const digest=Utilities.base64Encode(Utilities.computeHmacSha256Signature(q.id+'|'+q.proof,secret));
      const row=changeRow_(q,old,digest,()=>cache.put(q.id,String(tries+1),60),new Date().toISOString());
      if (row!==old) {
        if (index>tab.getMaxRows()) tab.insertRowsAfter(last,100);
        tab.getRange(index,1,1,HEAD.length).setValues([row]);
        SpreadsheetApp.flush();
      }
      return result_(row);
    } finally {lock.releaseLock();}
  });
}

// The loopback preview runs the same validation, row and response logic.
if (typeof module!=='undefined') module.exports={SERVICE,validateRequest_,changeRow_,publicList_,result_};
