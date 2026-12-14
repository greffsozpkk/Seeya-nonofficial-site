'use strict';
module.exports=()=>`
<section class="oa" id="onAir">
 <header class="oa-heading"><div><p class="sa-eyebrow">WATCH TOGETHER</p><h1>SEEYA <span>ON AIR</span></h1><p class="oa-lede">씨야 영상 함께 보기</p></div><span class="oa-preview">테스트 채널</span></header>
 <div class="oa-event"><div><span class="oa-status" id="oaStatus">WAITING</span><span id="oaDate"></span></div><h2 id="oaEventTitle"></h2><p id="oaDescription"></p><p id="oaCountdown" role="status"></p>
 <div class="oa-controls"><span id="oaConnection" role="status"></span><button type="button" class="oa-secondary" id="oaRefresh" hidden>예약 다시 확인</button><button type="button" class="oa-secondary" id="oaSolo" hidden>기본 영상 혼자 보기</button><button type="button" class="oa-secondary" id="oaSimulate" hidden>채팅 장애 체험</button></div></div>
 <div class="oa-layout">
  <section class="oa-watch" aria-label="함께 보는 무대">
   <div class="oa-screen"><div class="oa-player" id="oaPlayer"></div><div class="oa-cover" id="oaCover"><div class="oa-orbit" aria-hidden="true"><span>SEEYA</span></div><p class="oa-screen-eyebrow">SEEYA ON AIR</p><h3 id="oaCoverTitle">방송 시작 대기</h3><p id="oaCoverText">예약 시간에 방송과 채팅이 시작됩니다.</p><button class="oa-primary" id="oaStart" hidden>시청하기 <span aria-hidden="true">▶</span></button></div></div>
   <div class="oa-player-tools">
   <div class="oa-audio" data-oa-audio role="group" aria-label="내 음량" hidden>
    <button type="button" aria-label="음소거" title="음소거" aria-pressed="false">
     <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true">
      <path d="M11 4 5.5 9H2v6h3.5l5.5 5z"/><path class="oa-waves" d="M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/><path class="oa-silent" d="m16 9 6 6m0-6-6 6"/>
     </svg>
    </button>
    <label>음량<input type="range" min="0" max="100" step="1" value="100" aria-label="내 음량"></label>
    <span aria-hidden="true">100%</span>
    <small hidden>기기의 음량 버튼으로 조절해 주세요.</small>
   </div>
   <button class="oa-secondary" id="oaSync" disabled>현재 방송 위치로 이동 <span aria-hidden="true">↗</span></button>
   <button type="button" class="oa-expand" aria-pressed="false">
    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
     <path class="oa-expand-icon" d="M3 8V3h5m4 0h5v5m0 4v5h-5m-4 0H3v-5"/>
     <path class="oa-shrink-icon" d="M8 3v5H3m14 0h-5V3m0 14v-5h5M3 12h5v5"/>
    </svg>
    <span>크게 보기</span>
   </button>
   </div>
   <div class="oa-player-notice" id="oaPlayerNotice" role="status">영상 재생은 시작 버튼을 누른 뒤 연결됩니다.</div>
   <div class="oa-now"><div><p class="oa-kicker" id="oaNowLabel">첫 번째 영상</p><h3 id="oaNowTitle"></h3><p id="oaNowMeta"></p></div></div>
   <div class="oa-progress"><span id="oaElapsed">00:00</span><progress id="oaProgress" max="100" value="0" aria-label="공통 편성 진행 시간"></progress><span id="oaDuration">00:00</span></div><div class="oa-watch-links"><span id="oaSyncState">공통 편성 시간 기준</span><a id="oaOriginal" target="_blank" rel="noopener">YouTube에서 열기 ↗</a></div>
   <div class="oa-next"><span>UP NEXT</span><strong id="oaNext"></strong><time id="oaNextTime"></time></div>
  </section>
  <section class="oa-chat" aria-labelledby="oaChatTitle"><header><div><p class="oa-kicker">CHAT</p><h2 id="oaChatTitle">실시간 채팅</h2></div><span class="oa-presence" id="oaPresence">연결 준비 중</span></header><p class="oa-chat-info" id="oaChatInfo">최근 100개 표시 · 3초마다 1회 전송 · 같은 내용은 30초 후 전송</p><div class="oa-chat-status" id="oaChatStatus" role="status"></div><div class="oa-messages" id="oaMessages" role="log" aria-label="채팅 메시지" aria-live="polite" aria-relevant="additions"></div><button id="oaNewMessages" class="oa-new" hidden>새 메시지 보기 ↓</button>
   <form id="oaJoin" class="oa-join"><label for="oaNickname">닉네임</label><div><input id="oaNickname" maxlength="12" placeholder="닉네임 (최대 12자)" autocomplete="nickname" required><button class="oa-primary" type="submit">참여하기</button></div><small>회원가입 없이 닉네임으로 참여해요.</small></form>
   <form id="oaCompose" class="oa-compose" hidden><div class="oa-identity"><strong id="oaMe"></strong><button type="button" id="oaRename">이름 변경</button></div><label class="sa-visually-hidden" for="oaMessage">채팅 메시지</label><textarea id="oaMessage" rows="1" maxlength="200" placeholder="메시지를 입력하세요" aria-describedby="oaSendError"></textarea><div class="oa-send-row"><span id="oaChars">0 / 200</span><button class="oa-primary" id="oaSend" type="submit">보내기 ↑</button></div></form><p class="oa-field-error" id="oaSendError" role="status"></p>
  </section>
  <section class="oa-schedule"><details open><summary><span><small>PLAYLIST</small>재생 목록</span><span id="oaListMeta"></span></summary><p class="oa-muted">관리자가 등록한 영상이 순서대로 재생됩니다. 방송 중에도 목록이 변경될 수 있습니다.</p><ol id="oaSchedule"></ol></details><p class="oa-footnote">YouTube 광고와 네트워크 상태에 따라 재생 위치에 차이가 생길 수 있어요.<br><span data-oa-tip>차이가 느껴지면 ‘현재 방송 위치로 이동’을 눌러주세요.</span></p></section>
 </div>
 <dialog id="oaReportDialog" class="oa-dialog"><form id="oaReportForm"><h2>메시지 신고</h2><p id="oaReportPreview"></p><label>신고 사유<select id="oaReason"><option value="spam">도배·광고</option><option value="abuse">욕설·괴롭힘</option><option value="privacy">개인정보 노출</option><option value="other">기타</option></select></label><p class="oa-muted">신고 내용은 운영자만 확인합니다.</p><div><button type="button" id="oaReportCancel" class="oa-secondary">취소</button><button type="submit" class="oa-primary">신고 보내기</button></div></form></dialog>
 <noscript><p>함께 보기와 채팅을 사용하려면 브라우저의 자바스크립트를 켜 주세요.</p></noscript>
</section>`;
