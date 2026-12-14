'use strict';
const icon=path=>`<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="${path}"/></svg>`;
const share=icon('M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2');
const copy=icon('M10 13a5 5 0 0 0 7 .5l4-4a5 5 0 0 0-7-7L12 5M14 11a5 5 0 0 0-7-.5l-4 4a5 5 0 0 0 7 7l2-2');
const close=icon('M6 6l12 12M18 6 6 18');
const save=icon('M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5');
const toast='<p class="sa-toast" role="status" id="share-toast" hidden></p>';
const copyBtn=`<button type="button" id="share-copy" class="sa-btn sa-btn--secondary">${copy}링크 복사</button>`;
const record=`<div class="sa-share-actions" id="record-share"><button type="button" id="share-send" class="sa-btn sa-btn--primary" hidden>${share}공유하기</button>${copyBtn}${toast}</div>`;
const button=`<button type="button" class="sa-btn sa-btn--primary sa-btn--block" id="today-card-open" aria-haspopup="dialog" aria-controls="today-sheet">${icon('M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M16 8h.01')}오늘의 카드 만들기</button>`;
const sheet=`<dialog id="today-sheet" role="dialog" aria-modal="true" aria-labelledby="today-share-title">
 <div class="sa-share-body">
  <header><h2 id="today-share-title">오늘의 카드</h2><button type="button" aria-label="닫기" class="sa-icon-button" id="today-close" autofocus>${close}</button></header>
  <div role="radiogroup" aria-label="카드 모양">
   <button type="button" role="radio" aria-checked="true" data-shape="story" class="sa-btn">스토리 9:16</button>
   <button type="button" role="radio" aria-checked="false" data-shape="square" class="sa-btn" tabindex="-1">정사각 1:1</button>
  </div>
  <div class="sa-share-preview" aria-busy="true"><img id="today-image" alt="" hidden><p role="status" id="today-card-state">카드를 만들고 있어요…</p></div>
  <div class="sa-share-actions">
   <button type="button" id="share-send" class="sa-btn sa-btn--primary sa-btn--block" hidden>${share}공유하기</button>
   <button type="button" id="today-save" class="sa-btn sa-btn--secondary" disabled>${save}이미지 저장</button>${copyBtn}
  </div>
  <p class="sa-meta">운세와 추천곡은 재미로 즐기는 팬 콘텐츠예요. 카드는 이 기기에서만 만들어져요.</p>
  ${toast}
 </div>
</dialog>`;
module.exports={record,button,sheet};
