'use strict';
module.exports=()=>`<section class="ud-shell" aria-label="씨야 조회수 업다운">
 <div class="ud-top"><a href="/game/" class="sa-link">← SEEYA PLAY</a></div>
 <div id="updownApp" aria-busy="true"><div class="ud-loading"><p class="eye">SEEYA · UP & DOWN</p><h1>씨야 조회수 업다운</h1><p>영상 목록을 불러오고 있어요.</p></div></div>
 <noscript><p>게임을 진행하려면 브라우저에서 자바스크립트를 켜 주세요.</p></noscript>
 <p class="ud-footnote">비교 기준은 곡 전체가 아닌, 화면에 표시된 유튜브 영상 한 편의 조회수입니다.<br>최고 기록은 이 브라우저에 저장됩니다. 전체 이용자 순위에는 전송하지 않습니다.</p>
 <dialog id="updownExport" class="ud-export" aria-labelledby="udExportTitle"><header><h2 id="udExportTitle">결과 이미지 저장</h2><button type="button" data-close-export aria-label="결과 이미지 창 닫기">닫기</button></header><p>나의 연속 정답 기록을 한 장에 담았어요.</p><img id="udExportImage" alt="씨야 조회수 업다운 결과 이미지"><div class="ud-actions"><a id="udDownload" class="ud-primary" download="seeya-updown.png">이미지 내려받기</a><button type="button" data-close-export>닫기</button></div><p class="ud-small">저장 메뉴가 열리면 ‘이미지 저장’을 선택해 주세요.</p></dialog>
</section>`;
