'use strict';
module.exports=(mega=false)=>`<section class="oa oa-manager" id="oaManager">
 <header class="oa-heading"><div><p class="sa-eyebrow">SEEYA ON AIR</p><h1>방송 관리</h1><p class="oa-lede">예약 · 재생 목록 · 채팅 관리</p></div><a id="omViewer" class="oa-secondary" href="../" target="_blank" rel="noopener">시청 화면 열기 ↗</a></header>
 <p id="omDemo" class="oa-demo" hidden>로컬 체험입니다. 편성 변경은 이 브라우저의 체험 화면에만 적용되며 실제 Firebase 방송에는 반영되지 않습니다.</p>
 <section class="om-card" id="omGate">
  <p class="oa-kicker" id="omStep">1 / 2 · 계정 확인</p>
  <h2 id="omHeading">관리자 로그인</h2>
  <p id="omIdentity" hidden></p>
  <form id="omCredentials" method="post">
   <label>이메일<input id="omEmail" type="email" autocomplete="username" autocapitalize="none" required></label>
   <label>비밀번호<input id="omPassword" type="password" autocomplete="current-password" required></label>
   <button class="oa-primary" id="omLogin" disabled>다음</button>
   <p class="oa-muted">다음 단계에서 Google OTP 앱의 6자리 코드를 입력합니다.</p>
  </form>
  <div id="omAccess" hidden><p>관리자로 등록된 계정만 이용할 수 있습니다.</p><label>내 계정 UID <input id="omUid" readonly></label><button class="oa-secondary" id="omRecheck">권한 다시 확인</button></div>
  <div id="omVerify" hidden><p>이메일로 받은 링크를 열어 인증한 뒤, 아래에서 완료 여부를 확인하세요.</p><div class="om-actions"><button id="omSend" class="oa-primary">인증 메일 받기</button><button id="omVerified" class="oa-secondary">인증 완료 확인</button></div></div>
  <div id="omSetup" hidden><p>Google OTP 앱에서 + 버튼을 누르고 ‘QR 코드 스캔’을 선택하세요.</p>
   <canvas id="omQr" aria-label="인증 앱 등록용 QR 코드"></canvas>
   <details id="omManual"><summary>설정 키 직접 입력</summary><code id="omKey"></code></details>
   <p class="oa-muted">QR 코드와 설정 키는 본인만 볼 수 있도록 보관하세요.</p>
  </div>
  <form id="omChallenge" method="post" hidden>
   <label id="omFactorLabel" hidden>인증 앱 선택<select id="omFactor"></select></label>
   <label>Google OTP 코드<input id="omOtp" type="text" inputmode="numeric" autocomplete="one-time-code" placeholder="000000" maxlength="6" pattern="[0-9]{6}" required></label>
   <button id="omSubmitOtp" class="oa-primary">로그인</button>
  </form>
  <button class="oa-secondary" id="omBack" hidden>로그인으로 돌아가기</button>
 </section>
 <p id="omStatus" class="om-status" role="status">로그인 상태를 확인하고 있습니다.</p>
 <div id="omWorkspace" hidden>
 <div class="om-session"><strong id="omAccount"></strong><button id="omLogout" class="oa-secondary">로그아웃</button></div>
 <section class="om-card om-usage" aria-labelledby="omUsageTitle">
  <div class="om-section-heading"><h2 id="omUsageTitle">채팅 사용량</h2><button type="button" class="oa-secondary" id="omClear" disabled>채팅 기록 일괄 삭제</button></div>
  <dl><div><dt>현재 접속</dt><dd id="omPeople">—</dd></div><div><dt>이번 방송 누적</dt><dd id="omTotal">—</dd></div><div><dt>30명 기준 예상 전송량</dt><dd id="omTransfer">—</dd></div></dl>
  <p class="oa-muted">접속 인원은 계정 기준입니다. 채팅 1건을 1KB씩 30명에게 보낸다고 가정한 추정치로, 재접속과 편성·접속 정보 등은 제외합니다.</p>
  <p class="oa-muted" id="omClearInfo">방송 종료 후에만 이 채널의 기록을 삭제할 수 있습니다.</p>
  <p id="omClearResult" role="status"></p>
  <details id="omCloud" hidden>
   <summary>Cloudflare 무료 한도 <span id="omPeak"></span></summary>
   <p id="omCloudStatus" class="oa-muted" role="status"></p>
   <table hidden id="omCloudTable">
    <thead><tr><th scope="col">항목<small>하루 무료 한도</small></th><th scope="col">이번 방송<small id="omWindow"></small></th><th scope="col">오늘 계정 전체<small>오전 9시 초기화</small></th></tr></thead>
    <tbody id="omMetrics"></tbody>
   </table>
   <p class="oa-muted">한국 시간 기준 · 화면을 보고 있을 때 1분마다 조회해요. 실제 사용량 반영은 늦어질 수 있어요.</p>
   <p class="oa-muted">오늘 계정 전체에는 다른 서비스도 포함돼요. 채팅 서버 요청은 수신 메시지 20건을 1건으로 환산하기 전의 통계라 실제 차감량과 다를 수 있어요.</p>
  </details>
 </section>
 <div class="om-grid">
 <section class="om-card"><h2>방송 설정</h2><form id="omDetails"><label>방송 제목<input id="omTitle" maxlength="100" required></label><label>설명<textarea id="omDescription" rows="2" maxlength="400"></textarea></label><button class="oa-secondary">제목·설명 저장</button></form><hr><form id="omReservation"><label>시작 시간 (한국 시간)<input id="omStarts" type="datetime-local" required></label><label>총 진행 시간 (분) · 최대 24시간<input id="omMinutes" type="number" required min="1" max="1440" step="1" value="180" aria-describedby="omDurationHint"></label><p class="oa-muted" id="omDurationHint" role="status"></p><div class="om-actions"><button type="submit" id="omSaveSchedule" class="oa-secondary">예약 저장</button><button id="omStart" type="button" class="oa-primary">지금 방송 시작</button><button id="omStop" type="button" class="oa-secondary">방송 종료</button></div></form><p id="omScheduleInfo" class="oa-muted"></p></section>
 <section class="om-card">${mega?'<h2>영상 추가</h2><form id="omVideo"><label>YouTube 또는 MEGA 파일 링크<input id="omUrl" type="url" autocomplete="off" spellcheck="false" placeholder="https://youtu.be/… 또는 https://mega.nz/file/…#…" required></label><button class="oa-secondary" id="omInspect">영상 확인</button></form><p class="oa-muted">YouTube 라이브와 삽입 제한 영상은 추가할 수 없어요. MEGA는 키가 포함된 공유 파일 링크를 입력하세요. 재생 목록에서 빼기 전까지 서버에 저장하며, 현재 파일과 전환 25초 전부터 다음 파일의 링크가 시청자 기기에 전달돼요. 공유 가능한 영상만 사용해 주세요.</p>':'<h2>YouTube 영상 추가</h2><form id="omVideo"><label>YouTube 링크<input id="omUrl" type="url" placeholder="https://www.youtube.com/watch?v=…" required></label><button class="oa-secondary" id="omInspect">영상 확인</button></form><p class="oa-muted">영상을 확인하면 제목과 길이를 불러옵니다. 라이브 방송·삽입 제한 영상은 추가할 수 없습니다.</p>'}<div class="om-preview" id="omPreview" hidden><div id="omPlayer"></div></div><div id="omCandidate" hidden><label>영상 제목<input id="omVideoTitle" maxlength="200" autocomplete="off"></label><p id="omVideoMeta"></p><div class="om-actions"><button id="omAppend" class="oa-primary">대기 목록에 추가</button><button id="omPlayNew" class="oa-secondary">지금 재생</button></div><p class="oa-muted">지금 재생은 모든 시청자의 영상을 전환합니다.</p></div><p id="omVideoStatus" role="status"></p></section>
 </div>
 <section class="om-card"><div class="om-section-heading om-list-head"><h2 id="omListTitle">재생 목록 <span id="omCount"></span></h2><span id="omPhase"></span>${mega?'<a class="oa-secondary" href="#omModeration">채팅 관리로 이동 ↓</a>':''}</div><p class="oa-muted">왼쪽 손잡이를 끌어 원하는 순서로 옮기세요. 한 칸씩 옮길 때는 화살표를 눌러주세요. 순서를 바꾸거나 영상을 추가해도 현재 영상은 이어서 재생됩니다. 마지막 영상 다음에는 첫 영상으로 돌아갑니다.</p><ol id="omQueue" class="om-queue" tabindex="0" aria-labelledby="omListTitle"></ol></section>
 <section class="om-card" id="omAudience"${mega?'':' hidden'}>
  <div class="om-section-heading"><h2>현재 접속자 <span id="omAudienceCount"></span></h2></div>
  <p class="oa-muted">같은 브라우저의 탭은 한 명으로 묶어요. 채팅 없이 시청하면 임시 이름으로 표시해요.</p>
  <ul id="omViewers" class="om-audience"></ul>
  <h3>입장 차단 목록</h3>
  <p class="oa-muted">입장 차단은 해제할 때까지 다음 방송에도 적용돼요. 강퇴한 시청자는 직접 다시 입장할 수 있어요.</p>
  <ul id="omBans" class="om-audience"></ul>
  <p id="omAudienceStatus" role="status"></p>
 </section>
 <section class="om-card" id="omModeration" tabindex="-1"><div class="om-section-heading"><h2>채팅 관리</h2><button id="omChatClosed" class="oa-secondary">채팅 잠그기</button></div><p class="oa-muted">채팅 차단은 이번 방송의 채팅에만 적용돼요. 입장 차단은 현재 접속자 목록에서 설정하세요.</p><div id="omMessages"></div>
 <form id="omChatForm" hidden>
  <div class="om-chat-head"><span class="om-admin-badge">관리자</span><input id="omChatName" aria-label="관리자 닉네임" placeholder="닉네임" autocomplete="off" value="씨야지기" required><span id="omChatCount">0 / 200</span></div>
  <div class="om-chat-entry"><input id="omChatInput" aria-label="관리자 채팅 메시지" autocomplete="off" placeholder="메시지를 입력해 주세요" aria-describedby="omChatHint omChatError" required disabled><button type="submit" id="omChatSend" class="oa-primary" disabled>보내기</button></div>
  <p class="oa-muted" id="omChatHint"></p><p id="omChatError" role="alert"></p>
 </form><h3>차단된 계정</h3><div id="omBlocks"></div><h3>신고 접수</h3><div id="omReports"></div></section>
 </div>
 <dialog id="omRename" class="oa-dialog" aria-labelledby="omRenameHeading"><form id="omRenameForm">
  <h2 id="omRenameHeading">영상 제목 수정</h2>
  <label>시청자에게 보일 제목<input id="omRenameInput" type="text" maxlength="200" required autocomplete="off"></label>
  <p class="oa-muted">재생 위치는 그대로 유지되고 편성표와 시청 화면에 바로 반영됩니다.</p>
  <p id="omRenameError" role="alert"></p>
  <div class="om-actions"><button type="button" id="omRenameCancel" class="oa-secondary">취소</button><button type="submit" id="omRenameSave" class="oa-primary">저장</button></div>
 </form></dialog>
 <dialog id="omConfirm" class="oa-dialog"><form method="dialog"><h2 id="omConfirmTitle">작업 확인</h2><p id="omConfirmText"></p><div class="om-actions"><button value="cancel" class="oa-secondary">취소</button><button value="ok" class="oa-primary">확인</button></div></form></dialog>
 </section>`;
