'use strict';

// Reuse a single cluster of trails around each firework.
const rays=Array.from({length:12},(_,i)=>`<use href="#recap-rays" transform="rotate(${30*i})"/>`).join('');
module.exports=`<a class="sa-recap-banner" href="/recap/">
  <svg class="year-sky" aria-hidden="true" focusable="false" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="recap-flash">
        <stop stop-color="#fffce2"/><stop offset=".1" stop-color="#ffdc85" stop-opacity=".78"/>
        <stop offset=".35" stop-color="#ff9360" stop-opacity=".3"/><stop offset="1" stop-color="#ff8473" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="recap-gold" x1="0" y1="1" x2="0" y2="0">
        <stop stop-color="#ffb38b" stop-opacity=".15"/><stop offset=".65" stop-color="#ffda91"/><stop offset="1" stop-color="#fffade"/>
      </linearGradient>
      <path id="recap-star" d="M0-10Q.9-.8 8 0Q.8.8 0 10Q-.8.8-8 0Q-.8-.8 0-10" fill="#fff3c9"/>
      <g id="recap-rays" fill="none" stroke-linecap="round">
        <path d="M0-7Q-2-36 0-62M2-9Q10-32 12-46M5-12Q24-50 31-73" stroke="url(#recap-gold)" stroke-width="1.4"/>
        <path d="M0-66v-12M13-49l2-8M19-60l4-14M32-76l3-7" stroke="#ffe49d" stroke-width="1.8" stroke-dasharray=".5 4.6"/>
        <path d="M-1-80v-1M14-60v-.5M30-71l1-2" stroke="#fff9dc" stroke-width="2.5"/>
        <path d="M1-4l5-24M6-12l12-20" stroke="#fff2ba" stroke-width=".85"/>
      </g>
      <g id="recap-firework">
        <circle r="87" fill="url(#recap-flash)" opacity=".8"/>${rays}
        <use href="#recap-star" transform="scale(1.3)"/>
        <use href="#recap-star" transform="translate(-56 -37) scale(.55)"/>
        <use href="#recap-star" transform="translate(42 60) scale(.48)"/>
        <use href="#recap-star" transform="translate(70 -18) scale(.42)"/>
      </g>
      <pattern id="recap-sparks" width="265" height="146" patternUnits="userSpaceOnUse">
        <path fill="none" stroke="#ffd193" stroke-width="1.7" stroke-linecap="round" opacity=".72" d="M13 32h.1M46 88h.1M105 125h.1M121 42h.1M147 5h.1M192 77h.1M224 38h.1M242 121h.1M210 132h.1M4 111h.1M75 18h.1"/>
        <use href="#recap-star" transform="translate(35 14) scale(.32)"/>
        <use href="#recap-star" transform="translate(157 109) scale(.38)"/>
        <circle cx="85" cy="115" r="7" fill="url(#recap-flash)"/>
        <circle cx="191" cy="24" r="5" fill="url(#recap-flash)"/>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#recap-sparks)"/>
    <use href="#recap-firework" class="year-left"/>
    <use href="#recap-firework" class="year-right"/>
    <use href="#recap-firework" class="year-small"/>
    <use href="#recap-star" x="95%" y="85%"/>
    <use href="#recap-star" x="14%" y="75%"/>
  </svg>
  <span class="year-copy"><strong><span>2026</span> 씨야 리캡</strong><span>데뷔 20주년, 다시 모인 씨야의 한 해</span></span>
  <span class="year-link">리캡 보기 <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M2 10h15m-6-6 6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
</a>`;
