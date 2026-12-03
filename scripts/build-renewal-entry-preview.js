const fs=require('fs'),path=require('path');
const {render}=require('../src/renewal/shell');
const content=`<div class="entry-demo-meta"><a class="sa-link" href="/renewal/test/play/">← SEEYA PLAY</a><a class="sa-link" href="/renewal/test/play/exam/">현재 화면과 비교 ↗</a></div>
<section class="entry-demo">
 <header class="entry-demo-intro"><div class="entry-demo-title"><p class="sa-eyebrow">SEEYA EXAM</p><h1 class="sa-h1">씨야 모의고사</h1><p class="sa-lede">함께한 시간, 얼마나 기억하나요?</p></div><img src="/images/game/seeya-exam.png" alt="교실에 모인 씨야 캐릭터" class="entry-demo-art"><p class="entry-demo-note">재회의 순간부터 오래된 추억까지.<br>마음에 드는 영역으로 시작해요.</p></header>
 <div class="entry-demo-form"><div class="entry-demo-field"><h2>어떤 기억을 펼쳐볼까요?</h2><div class="entry-demo-areas" role="group" aria-label="시험 영역"><button type="button" data-area="0" aria-pressed="true"><strong>재회 탐구</strong><span>2026 · 난이도 하</span></button><button type="button" data-area="1" aria-pressed="false"><strong>기억 탐구</strong><span>2006–2011 · 중</span></button><button type="button" data-area="2" aria-pressed="false"><strong>종합 탐구</strong><span>2006–2026 · 상</span></button></div><p id="demoAreaDesc" class="sa-meta" aria-live="polite">다시 만난 씨야의 2026년 활동을 돌아봐요.</p></div>
 <p class="entry-demo-facts"><span>25문항</span><span>100점 만점</span><span>시간 제한 없음</span></p>
 <div class="entry-demo-field"><label for="demoName">닉네임 <span class="sa-meta">선택</span></label><input id="demoName" type="text" maxlength="20" placeholder="성적표에 남길 이름"><p class="sa-meta">입력하지 않아도 시작할 수 있어요.</p></div>
 <button class="sa-btn sa-btn--primary sa-btn--block" id="demoStart">재회 탐구 시작하기 <span aria-hidden="true">→</span></button>
 <div class="entry-demo-extras"><details><summary>다이어리 자동 저장 <span class="sa-meta" id="demoSaveLabel">꺼짐</span></summary><label class="entry-demo-check"><input id="demoSave" type="checkbox">완료한 결과를 이 기기의 다이어리에 남기기</label><p class="sa-meta">답안은 저장하지 않아요.</p></details><details><summary>시작 전에 알아두기</summary><ul><li>객관식 20문항과 주관식 5문항이에요.</li><li>새로고침하면 작성 중인 답안이 초기화돼요.</li><li>원하는 속도로 천천히 풀어보세요.</li></ul></details></div>
 </div></section><p class="entry-demo-preview sa-meta">입장 화면 배치 시안이에요. 선택과 입력을 눌러볼 수 있고, 기록은 저장하지 않아요.</p>
 <dialog id="demoDialog" class="entry-demo-dialog" aria-labelledby="demoDialogTitle"><h2 id="demoDialogTitle">이 순서로 시작해요</h2><p id="demoSelection"></p><p class="sa-meta">이번 시안은 입장 화면만 보여드려요.<br>게임 진행·결과 화면은 기존과 동일하게 유지할 예정이에요.</p><button class="sa-btn sa-btn--primary" id="demoClose">시안 계속 보기</button></dialog>`;
const css=`
.entry-demo-meta{display:flex;justify-content:space-between;gap:var(--space-4);font-size:var(--type-caption)}
.entry-demo{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:var(--space-8);max-width:1040px;width:100%;margin:var(--space-6) auto 0;align-items:start}
.entry-demo-intro{display:flex;flex-direction:column;gap:var(--space-5);padding-top:var(--space-4)}
.entry-demo-title{display:flex;flex-direction:column;gap:var(--space-2)}
.entry-demo-title p,.entry-demo-title h1{margin:0}.entry-demo-title .sa-h1{font-size:2.25rem}.entry-demo-title .sa-lede{font-size:var(--type-body)}
.entry-demo-art{width:100%;aspect-ratio:4/3;object-fit:contain;border-radius:var(--radius-md);background:var(--surface-soft)}
.entry-demo-note{color:var(--ink-muted);font-size:var(--type-body);line-height:1.8;margin:0}
.entry-demo-form{border:1px solid var(--line);border-radius:var(--radius-lg);padding:var(--space-6);display:flex;flex-direction:column;gap:var(--space-5);background:var(--surface)}
.entry-demo-field{display:flex;flex-direction:column;gap:var(--space-3)}
.entry-demo-field h2,.entry-demo-field label{font-size:1rem;font-weight:700;margin:0}.entry-demo-field label span{font-weight:400;margin-left:var(--space-1)}
.entry-demo-field>p{margin:0;line-height:1.7}
.entry-demo-areas{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-2)}
.entry-demo-areas button{min-height:72px;border:1px solid var(--line-strong);border-radius:var(--radius-sm);background:var(--surface);color:var(--ink);padding:var(--space-3) var(--space-1);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--space-1);font:inherit;cursor:pointer}
.entry-demo-areas strong{font-size:.875rem}.entry-demo-areas span{font-size:.6875rem;white-space:nowrap;color:var(--ink-muted)}
.entry-demo-areas button[aria-pressed=true]{background:var(--surface-tint);border:2px solid var(--plum);padding:calc(var(--space-3) - 1px) calc(var(--space-1) - 1px);color:var(--plum-deep)}
.entry-demo-areas button[aria-pressed=true] span{color:var(--plum-deep)}
.entry-demo-facts{display:flex;flex-wrap:wrap;gap:var(--space-2);font-size:.75rem;color:var(--ink-muted);margin:0;padding-bottom:var(--space-5);border-bottom:1px solid var(--line)}
.entry-demo-facts span+span:before{content:'·';margin-right:var(--space-2)}
#demoName{width:100%;min-height:48px;border:1px solid var(--line-strong);background:var(--surface);border-radius:var(--radius-sm);padding:var(--space-3);font:inherit;font-size:1rem;color:var(--ink)}
#demoStart{display:flex;justify-content:space-between;font-weight:700}
.entry-demo-extras{border-top:1px solid var(--line);font-size:.8125rem}.entry-demo-extras details+details{border-top:1px solid var(--line)}
.entry-demo-extras summary{min-height:44px;padding:var(--space-3) 0;cursor:pointer;color:var(--ink-muted)}
.entry-demo-extras summary>span{float:right}.entry-demo-extras p{margin:0 0 var(--space-3)}.entry-demo-extras ul{padding-left:var(--space-5);line-height:1.8}
.entry-demo-check{display:flex;align-items:center;gap:var(--space-2);min-height:44px}.entry-demo-check input{accent-color:var(--plum);width:18px;height:18px}
.entry-demo-preview{max-width:1040px;width:100%;margin:0 auto}.entry-demo-dialog{width:min(90vw,440px);border:1px solid var(--line);border-radius:var(--radius-lg);padding:var(--space-6);color:var(--ink);background:var(--surface);line-height:1.8}.entry-demo-dialog::backdrop{background:rgb(42 32 37 / .4)}.entry-demo-dialog h2{font-size:1.25rem}
@media(max-width:700px){.entry-demo{grid-template-columns:1fr;gap:var(--space-5);margin:0}.entry-demo-intro{display:grid;grid-template-columns:minmax(0,1fr) 96px;gap:var(--space-3);padding:0;align-items:center}.entry-demo-title .sa-h1{font-size:1.5rem}.entry-demo-title .sa-lede{font-size:.8125rem}.entry-demo-art{aspect-ratio:1;object-fit:cover}.entry-demo-note{display:none}.entry-demo-form{padding:var(--space-5);gap:var(--space-4)}.entry-demo-facts{padding-bottom:var(--space-4)}.entry-demo-areas button{min-height:68px}#demoStart{min-height:48px}.entry-demo-preview{font-size:.75rem}}
`;
const js=`const names=['재회 탐구','기억 탐구','종합 탐구'],desc=['다시 만난 씨야의 2026년 활동을 돌아봐요.','처음 씨야를 만났던 2006–2011년의 추억을 펼쳐요.','데뷔부터 재회까지, 씨야의 모든 시간을 만나봐요.'];let selected=0;document.querySelectorAll('[data-area]').forEach(b=>b.onclick=()=>{selected=Number(b.dataset.area);document.querySelectorAll('[data-area]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));document.getElementById('demoAreaDesc').textContent=desc[selected];document.getElementById('demoStart').innerHTML=names[selected]+' 시작하기 <span aria-hidden="true">→</span>';});document.getElementById('demoSave').onchange=e=>document.getElementById('demoSaveLabel').textContent=e.target.checked?'켜짐':'꺼짐';document.getElementById('demoStart').onclick=()=>{document.getElementById('demoSelection').textContent=names[selected]+' · '+(document.getElementById('demoName').value.trim()||'닉네임 없이')+' · 25문항';document.getElementById('demoDialog').showModal();};document.getElementById('demoClose').onclick=()=>document.getElementById('demoDialog').close();`;
let html=render({key:'play',content}).replace('</head>','<style>'+css+'</style></head>').replace('</body>','<script>'+js+'</script></body>');
const dest='renewal/test/play/exam/layout-preview/index.html';fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,html);console.log(dest);
