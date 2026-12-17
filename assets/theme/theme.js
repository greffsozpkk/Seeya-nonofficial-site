'use strict';
// 폰 테마 페이지: 키트 받기·배경화면 원본 열기 집계.
// gtag는 /assets/analytics.js가 운영 도메인에서만 만들어서, 로컬 미리보기에서는 아무것도 보내지 않아요.
(() => {
  document.addEventListener('click', (event) => {
    const link = event.target.closest ? event.target.closest('[data-theme-event]') : null;
    if (!link || typeof window.gtag !== 'function') return;
    const params = { theme_version: 'v1', file_name: (link.getAttribute('href') || '').split('/').pop() };
    if (link.dataset.themeItem) params.item = link.dataset.themeItem;
    window.gtag('event', link.dataset.themeEvent, params);
  });
})();
