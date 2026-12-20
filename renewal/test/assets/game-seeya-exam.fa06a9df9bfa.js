(function(){'use strict';const modules={
"src/client/exam.js":function(module,exports,__require){
'use strict';
const {banks,esc,answered,answerText,grade,shuffledChoices,printQuestions}=__require("src/shared/exam.js");
const {papers,report}=__require("src/shared/exam-layout.js");
const welcome=__require("src/shared/exam-welcome.js");
const {reportImage}=__require("src/client/exam-export.js");
const Passport=__require("src/client/play-passport.js");
const root=document.getElementById('examScreen');
if(root){
 const preview=root.dataset.preview==='true';
 let data=banks[0];
 let phase='welcome',mode='paper',index=0,answers={},order=shuffledChoices(Math.random,data),confirming=false,candidateName='';
 let printKind='paper',playId='',playResult=null;
 function passportBlock(record){if(preview)return;const host=document.createElement('div');root.querySelector('.exam-welcome-body,.exam-review')?.prepend(host);Passport.mount(host,record);}
 function preparePrint(){const target=document.querySelector('.exam-print');target.classList.toggle('exam-report-print',printKind==='report');if(printKind==='report'){target.innerHTML='<img class="exam-saved-report" alt="씨야 모의고사 성적표">';target.querySelector('img').src=reportImage(answers,candidateName,data);}else target.innerHTML=printQuestions(phase==='welcome'?undefined:order,candidateName,data);}
 window.addEventListener('beforeprint',preparePrint);
 window.addEventListener('afterprint',()=>{printKind=phase==='result'?'report':'paper';});
 const count=()=>data.questions.filter(q=>answered(q,answers[q.id])).length;
 const answerLabel=q=>q.answerDisplay||answerText(q,q.answer);
 const jumpFocus=()=>{const h=root.querySelector('[data-focus]');if(h){h.focus({preventScroll:true});h.scrollIntoView({block:'start',behavior:'auto'});}};
 const status=()=>{const el=root.querySelector('#examProgress');if(el)el.textContent=`${count()} / 25문제 답변`;root.querySelectorAll('[data-jump]').forEach(b=>{const n=Number(b.dataset.jump),q=data.questions[n],done=answered(q,answers[q.id]);b.classList.toggle('is-answered',done);b.setAttribute('aria-label',`${n+1}번 문제${done?' · 답변 완료':' · 미응답'}`);});};
 function question(q,i){return `<fieldset class="exam-question" id="exam-q-${i}" ${mode==='card'?'':'tabindex="-1"'}><legend><span class="exam-q-meta">${q.multiple?'객관식 · 복수정답':q.type==='choice'?'객관식':'주관식'} · 4점</span><span class="exam-q-title">${i+1}. ${esc(q.prompt)}</span></legend>${q.multiple?'<p class="exam-multiple-help">복수정답 · 정답을 모두 선택해야 4점입니다. 부분 점수는 없습니다.</p>':''}${q.type==='choice'?`<div class="exam-options">${order[i].map((v,n)=>`<label class="exam-option"><input type="${q.multiple?'checkbox':'radio'}" name="${q.id}" value="${v}" ${(q.multiple?(answers[q.id]||[]).includes(v):answers[q.id]===v)?'checked':''}><span class="exam-option-number">${n+1}</span><span>${esc(q.choices[v])}</span></label>`).join('')}</div>`:`<label class="exam-input-label" for="answer-${q.id}">정답 입력</label><input class="exam-input" id="answer-${q.id}" name="${q.id}" type="text" maxlength="150" autocomplete="off" value="${esc(answers[q.id]||'')}" placeholder="답을 적어주세요"><p class="exam-help">띄어쓰기·영어 대소문자는 구분하지 않아요.</p>`}</fieldset>`;}
 function render(){
  printKind=phase==='result'?'report':'paper';
  if(phase==='welcome'){root.innerHTML=welcome(data,candidateName,preview);passportBlock(null);document.querySelector('.exam-print').innerHTML=printQuestions(undefined,candidateName,data);return;}
  if(phase==='result'){const result=grade(answers,data);root.innerHTML=report(answers,candidateName,data)+`<section class="exam-review"><h2>정답과 해설</h2><p>문항을 펼쳐 내 답과 해설을 확인하세요.</p>${data.questions.map((q,i)=>{const row=result.rows[i],mine=answerText(q,answers[q.id]);return `<details id="review-${q.id}" class="exam-review-item ${row.correct?'is-correct':'is-wrong'}"><summary><span class="exam-mark">${row.correct?'정답':row.answered?'오답':'미응답'}</span><span>${i+1}. ${esc(q.prompt)}</span></summary><div><p>내 답: ${esc(mine)}</p><p><b>정답: ${esc(answerLabel(q))}</b></p><p>${esc(q.explanation)}</p>${[q.source,...(q.additionalSources||[])].map((url,n)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">근거 자료${q.additionalSources?' '+(n+1):''} 보기 ↗</a>`).join('<br>')}</div></details>`;}).join('')}</section>`;passportBlock(playResult);jumpFocus();return;}
  root.innerHTML=`<header class="exam-heading"><div class="exam-kicker">SEEYA EXAM · ${esc(data.area)} 영역 · 난이도 ${esc(data.level)}</div><h1 tabindex="-1" data-focus>씨야 모의고사</h1><p>객관식 20문제 · 주관식 5문제 / 각 4점</p></header><div class="exam-toolbar"><div class="exam-mode" aria-label="풀이 방식"><button type="button" data-mode="paper" aria-pressed="${mode==='paper'}">시험지형</button><button type="button" data-mode="card" aria-pressed="${mode==='card'}">카드형</button></div><span id="examProgress" role="status">${count()} / 25문제 답변</span><button type="button" class="exam-text-button" data-print>시험지 인쇄</button></div><details class="exam-map"><summary>문제 바로가기 · 답변 현황</summary><div>${data.questions.map((q,i)=>`<button type="button" data-jump="${i}">${i+1}</button>`).join('')}</div><p class="exam-help">분홍색으로 채워진 번호는 답변한 문제예요.</p></details><form id="examForm" class="exam-sheet ${mode==='card'?'exam-card-mode':'exam-paper-mode'}">${mode==='card'?`<p class="exam-sheet-label">${index+1} / 25</p>${question(data.questions[index],index)}`:papers(question,candidateName,data)}${mode==='card'?`<div class="exam-card-nav"><button type="button" class="exam-secondary" data-step="-1" ${index===0?'disabled':''}>이전 문제</button><span>${index+1} / 25</span><button type="button" data-step="1" ${index===24?'disabled':''}>다음 문제</button></div>`:''}<div class="exam-submit"><button type="button" data-submit>답안 제출하기</button><p class="exam-help">제출 전까지 답을 수정할 수 있어요.</p></div></form><div id="examConfirm" class="exam-confirm" ${confirming?'':'hidden'} aria-label="답안 제출 확인"><h2 tabindex="-1">답안을 제출할까요?</h2><p>${25-count()?`아직 ${25-count()}문제가 비어 있어요. 미응답은 0점으로 처리됩니다.`:'25문제에 모두 답했어요. 제출하면 정답과 해설이 공개됩니다.'}</p><div class="exam-actions"><button type="button" data-finish>제출하고 결과 보기</button><button type="button" class="exam-secondary" data-cancel>계속 풀기</button></div></div>`;status();
 }
 root.addEventListener('input',e=>{const q=data.questions.find(q=>q.id===e.target.name);if(!q||phase!=='exam')return;if(q.multiple){const selected=new Set(answers[q.id]||[]),v=Number(e.target.value);if(e.target.checked)selected.add(v);else selected.delete(v);answers[q.id]=[...selected];}else answers[q.id]=q.type==='choice'?Number(e.target.value):e.target.value;confirming=false;const box=root.querySelector('#examConfirm');if(box)box.hidden=true;status();});
 root.addEventListener('submit',e=>e.preventDefault());
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(phase==='result'&&(b.hasAttribute('data-report-pdf')||b.hasAttribute('data-report-image'))){
   const status=root.querySelector('#examExportStatus');
   try{
    if(b.hasAttribute('data-report-pdf')){printKind='report';preparePrint();window.print();status.textContent='인쇄 창에서 PDF로 저장을 선택하면 성적표 한 장을 저장할 수 있어요.';}
    else{const preview=root.querySelector('.exam-image-preview'),url=reportImage(answers,candidateName,data),a=preview.querySelector('a');preview.querySelector('img').src=url;a.href=url;a.download='SEEYA-'+data.key+'-성적표.png';preview.hidden=false;a.click();status.textContent='PNG 파일을 준비했어요. 저장되지 않았다면 아래 이미지 보기를 펼쳐주세요.';}
   }catch(err){status.textContent='성적표를 저장하지 못했어요. 다시 시도하거나 브라우저의 인쇄 기능을 이용해주세요.';console.error('Exam export failed',err);}
   return;
  }
  if(b.hasAttribute('data-print')){if(phase==='welcome')candidateName=(root.querySelector('#candidateName')?.value||'').trim();printKind='paper';preparePrint();window.print();return;}
  if(b.dataset.area&&phase==='welcome'){const selected=banks.find(x=>x.key===b.dataset.area);if(!selected)return;candidateName=(root.querySelector('#candidateName')?.value||'').trim();data=selected;render();root.querySelector('[data-area="'+data.key+'"]').focus({preventScroll:true});return;}
  if(b.hasAttribute('data-welcome')&&phase==='result'){phase='welcome';answers={};index=0;confirming=false;render();jumpFocus();return;}
  if(b.dataset.review){const d=root.querySelector('#review-'+b.dataset.review);if(d){d.open=true;d.querySelector('summary').focus();d.scrollIntoView({block:'start'});}return;}
  if(b.dataset.start){candidateName=(root.querySelector('#candidateName')?.value||'').trim();phase='exam';playId=crypto.randomUUID();playResult=null;mode=b.dataset.start;answers={};index=0;confirming=false;order=shuffledChoices(Math.random,data);render();jumpFocus();return;}
  if(b.dataset.mode){mode=b.dataset.mode;confirming=false;render();jumpFocus();return;}
  if(b.dataset.step){index+=Number(b.dataset.step);index=Math.max(0,Math.min(24,index));confirming=false;render();jumpFocus();return;}
  if(b.dataset.jump!==undefined){index=Number(b.dataset.jump);if(mode==='card'){confirming=false;render();jumpFocus();}else{const q=root.querySelector('#exam-q-'+index);q.focus();q.scrollIntoView({block:'start'});}return;}
  if(b.hasAttribute('data-submit')){confirming=true;render();const box=root.querySelector('#examConfirm');box.querySelector('h2').focus();box.scrollIntoView({block:'center'});return;}
  if(b.hasAttribute('data-cancel')){confirming=false;root.querySelector('#examConfirm').hidden=true;root.querySelector('[data-submit]').focus();return;}
  if(b.hasAttribute('data-finish')&&phase==='exam'){const score=grade(answers,data);playResult=Passport.result(playId,{game:'exam',level:data.area+' · 난이도 '+data.level,mode:mode==='paper'?'시험지형':'카드형',score:score.score,maxScore:data.questions.length*data.points,correct:score.count,total:data.questions.length});phase='result';confirming=false;render();return;}
  if(b.hasAttribute('data-retry')){phase='exam';playId=crypto.randomUUID();playResult=null;answers={};index=0;confirming=false;order=shuffledChoices(Math.random,data);render();jumpFocus();}
 });
 passportBlock(null);
 window.addEventListener('beforeunload',e=>{if(phase==='exam'&&count()>0){e.preventDefault();e.returnValue='';}});
}

},
"src/shared/exam.js":function(module,exports,__require){
'use strict';
const data=__require("src/data/exam-hard.json");
const banks=[__require("src/data/exam-reunion.json"),__require("src/data/exam-memory.json"),data];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=s=>String(s??'').normalize('NFKC').toLocaleLowerCase('en').replace(/\s+/g,'').trim();
const validIndex=(q,value)=>Number.isInteger(value)&&value>=0&&value<q.choices.length;
function validSelection(q,value){return Array.isArray(value)&&value.length>0&&new Set(value).size===value.length&&value.every(v=>validIndex(q,v));}
function correct(q,value){
 if(q.type==='choice')return q.multiple?validSelection(q,value)&&value.length===q.answer.length&&q.answer.every(v=>value.includes(v)):validIndex(q,value)&&value===q.answer;
 const n=normalize(value);return n!==''&&[q.answer,...(q.aliases||[])].some(a=>normalize(a)===n);
}
function answered(q,value){return q.type==='choice'?(q.multiple?validSelection(q,value):validIndex(q,value)):normalize(value)!=='';}
function answerText(q,value){if(!answered(q,value))return '미응답';return q.type==='choice'?(q.multiple?[...value].sort((a,b)=>a-b).map(v=>q.choices[v]).join(' / '):q.choices[value]):String(value);}
function grade(answers,bank=data){const rows=bank.questions.map(q=>({id:q.id,answered:answered(q,answers[q.id]),correct:correct(q,answers[q.id])}));return {rows,count:rows.filter(r=>r.correct).length,score:rows.filter(r=>r.correct).length*bank.points,blank:rows.filter(r=>!r.answered).length};}
function shuffledChoices(random=Math.random,bank=data){return bank.questions.map(q=>{const a=(q.choices||[]).map((_,i)=>i);for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;});}
function printQuestions(order,name='',bank=data){return __require("src/shared/exam-layout.js").papers((q,i)=>`<section class="exam-print-question"><h3>${i+1}. ${esc(q.prompt)} <small>[4점]</small></h3>${q.multiple?'<p class="exam-multiple-help">복수정답 · 정답을 모두 선택해야 4점입니다. 부분 점수는 없습니다.</p>':''}${q.type==='choice'?(order?order[i]:q.choices.map((_,n)=>n)).map((v,n)=>`<p>${['①','②','③','④'][n]} ${esc(q.choices[v])}</p>`).join(''):'<p class="exam-print-answer">답: <span></span></p>'}</section>`,name,bank);}
module.exports={data,banks,esc,normalize,correct,answered,answerText,grade,shuffledChoices,printQuestions};

},
"src/data/exam-hard.json":function(module,exports,__require){
module.exports={"key":"hard","title":"씨야 모의고사","area":"종합 탐구","level":"상","period":"2006–2026","points":4,"questions":[{"id":"h01","type":"choice","prompt":"다음 중 두 앨범 모두 2008년에 발매된 조합은 무엇일까요?","choices":["The First Mind · Lovely Sweet Heart","California Dream · Brilliant Change","Brilliant Change · Rebloom","Rebloom · See You Again"],"answer":1,"explanation":"California Dream과 Brilliant Change는 모두 2008년에 발매되었습니다.","source":"https://music.bugs.co.kr/album/100005"},{"id":"h02","type":"choice","prompt":"「사랑아」에서 빈칸 ㄱ·ㄴ에 들어갈 말을 올바르게 연결한 것은 무엇일까요?\n\n어색한 (ㄱ)로 (ㄴ)도 해봐요","choices":["말투 — 인사","미소 — 농담","말투 — 농담","미소 — 인사"],"answer":2,"explanation":"도입부 가사에서 빈칸에 들어갈 두 단어를 순서대로 연결한 조합입니다.","source":"https://music.bugs.co.kr/track/80331369"},{"id":"h03","type":"choice","prompt":"이보람이 2022년 WSG워너비 블라인드 오디션에서 부른 곡은 무엇일까요?","choices":["체념","살다가","기억을 걷는 시간","인연"],"answer":1,"explanation":"이보람은 블라인드 오디션에서 「살다가」를 불렀습니다.","source":"https://enews.imbc.com/M/Detail/346538"},{"id":"h04","type":"choice","prompt":"김연지의 「마음의 말」은 어떤 드라마의 OST일까요?","choices":["너도 인간이니?","너의 목소리가 들려","로봇이 아니야","주군의 태양"],"answer":2,"explanation":"「마음의 말」은 「로봇이 아니야」 OST입니다.","source":"https://www.genie.co.kr/detail/albumInfo?axnm=81015291"},{"id":"h05","type":"choice","prompt":"「얼음인형」에서 다음 표현들이 곡의 처음부터 등장하는 순서로 올바른 것은 무엇일까요?\n\nㄱ. 차가운 하룰\nㄴ. 힘겨운 하룰\nㄷ. 후회로 하룰","choices":["ㄴ → ㄱ → ㄷ","ㄷ → ㄴ → ㄱ","ㄱ → ㄷ → ㄴ","ㄴ → ㄷ → ㄱ"],"answer":3,"explanation":"등장 순서는 ㄴ → ㄷ → ㄱ입니다. 비슷한 문장 속 표현이 바뀌는 순서를 기준으로 합니다.","source":"https://music.bugs.co.kr/track/80331374"},{"id":"h06","type":"choice","prompt":"씨야가 2007년 첫 단독 콘서트에서 안무와 함께 선보인 팝송은 무엇일까요?","choices":["Toxic","Crazy in Love","Lady Marmalade","Poker Face"],"answer":0,"explanation":"첫 단독 콘서트에서 「Toxic」을 안무와 함께 선보였습니다.","source":"https://www.nocutnews.co.kr/news/4113602"},{"id":"h07","type":"choice","prompt":"「구두Ⅲ」라는 부제가 붙은 곡은 무엇일까요?","choices":["그 사람","슬픈 발걸음","내 잘못입니다","이별해보기"],"answer":0,"explanation":"「그 사람」은 「구두Ⅲ」라는 부제가 붙은 정규 3집 수록곡입니다.","source":"https://open.spotify.com/album/5oLFtuiqV44VmUVPbyQf1W"},{"id":"h08","type":"choice","prompt":"2020년 2월 21일 「슈가맨3」 공식 ‘히트곡 메들리’ 리허설 풀캠에서 씨야가 부른 세 곡의 순서는 무엇일까요?","choices":["구두 → 결혼할까요 → 미친 사랑의 노래","미친 사랑의 노래 → 구두 → 결혼할까요","결혼할까요 → 미친 사랑의 노래 → 구두","결혼할까요 → 구두 → 미친 사랑의 노래"],"answer":2,"explanation":"해당 리허설 풀캠의 순서는 「결혼할까요」 → 「미친 사랑의 노래」 → 「구두」입니다. 다른 무대가 함께 묶인 편집 영상이 아닌, JTBC가 공개한 7분 15초 길이의 세 곡 메들리를 기준으로 합니다.","source":"https://tv.jtbc.co.kr/vod/pr10011122/pm10056338/vo10354871/view?site_preference=normal"},{"id":"h09","type":"choice","prompt":"정규 1집에 연속으로 수록된 세 곡의 순서로 올바른 것은 무엇일까요?","choices":["Promise U → 접시꽃 → 처음부터 또다시","접시꽃 → Promise U → 처음부터 또다시","처음부터 또다시 → Promise U → 접시꽃","접시꽃 → 처음부터 또다시 → Promise U"],"answer":1,"explanation":"1집에는 「접시꽃」, 「Promise U」, 「처음부터 또다시」 순서로 수록되어 있습니다.","source":"https://music.bugs.co.kr/album/8016131"},{"id":"h10","type":"choice","prompt":"2020년 2월 21일 「슈가맨3」에서 씨야가 녹음할 때 가장 힘들었다고 회상한 곡은 무엇일까요?","choices":["사랑의 인사","미친 사랑의 노래","미워요","구두"],"answer":3,"explanation":"이날 씨야는 「구두」를 녹음하던 때의 어려움을 이야기했습니다. 고음이 많은 곡을 반복해서 녹음했던 일화로, 당시 방송에서 회상한 내용을 묻는 문제입니다.","source":"https://mvod.jtbc.co.kr/player/clip/vo10354832"},{"id":"h11","type":"choice","prompt":"다음 멤버 활동을 시간 순서대로 나열한 것은 무엇일까요?","choices":["김연지 뮤지컬 데뷔 → 남규리 「카이로스」 → 이보람 WSG워너비","남규리 「카이로스」 → 김연지 뮤지컬 데뷔 → 이보람 WSG워너비","이보람 WSG워너비 → 김연지 뮤지컬 데뷔 → 남규리 「카이로스」","김연지 뮤지컬 데뷔 → 이보람 WSG워너비 → 남규리 「카이로스」"],"answer":0,"explanation":"김연지의 뮤지컬 데뷔는 2019년, 남규리의 「카이로스」는 2020년, 이보람의 WSG워너비 활동은 2022년입니다.","source":"https://www.themusical.co.kr/Magazine/Detail?num=4217"},{"id":"h12","type":"choice","prompt":"김연지가 「복면가왕」에서 가왕에 올랐을 때의 가면 이름은 무엇일까요?","choices":["나이팅게일","음악대장","불광동 휘발유","동방불패"],"answer":2,"explanation":"김연지는 「불광동 휘발유」로 가왕에 올랐습니다.","source":"https://music.bugs.co.kr/artist/80015694"},{"id":"h13","type":"choice","prompt":"이보람이 「복면가왕」에서 가왕에 올랐을 때의 가면 이름은 무엇일까요?","choices":["불광동 휘발유","나이팅게일","진주","장미여사"],"answer":1,"explanation":"이보람은 「나이팅게일」로 가왕에 올랐습니다.","source":"https://enews.imbc.com/M/Detail/335818"},{"id":"h14","type":"choice","prompt":"이보람이 WSG워너비 블라인드 오디션에서 사용한 가명은 무엇일까요?","choices":["김태리","전지현","손예진","이성경"],"answer":3,"explanation":"이보람은 「이성경」이라는 가명으로 블라인드 오디션에 참가했습니다.","source":"https://enews.imbc.com/News/RetrieveNewsInfo/349246"},{"id":"h15","type":"choice","prompt":"김연지가 부른 「Whisky on the Rock」은 어떤 드라마의 OST일까요?","choices":["우리들의 블루스","나의 해방일지","재벌집 막내아들","호텔 델루나"],"answer":0,"explanation":"김연지의 「Whisky on the Rock」은 「우리들의 블루스」 OST입니다.","source":"https://music.bugs.co.kr/album/20461118"},{"id":"h16","type":"choice","prompt":"남규리가 「카이로스」에서 연기한 강현채의 직업은 무엇일까요?","choices":["피아니스트","발레리나","바이올리니스트","첼리스트"],"answer":2,"explanation":"강현채는 바이올리니스트입니다.","source":"https://m.imbc.com/program/cast/1005063100000100000?pid=394673"},{"id":"h17","type":"choice","prompt":"「너는 나의 봄」에서 남규리가 연기한 인물은 누구일까요?","choices":["강다정","안가영","신지현","류희선"],"answer":1,"explanation":"남규리는 「너는 나의 봄」에서 안가영 역을 맡았습니다.","source":"https://enews.imbc.com/M/Detail/323570"},{"id":"h18","type":"choice","prompt":"First, Again에 인스트루멘털 트랙으로도 수록된 두 곡은 무엇일까요?","choices":["봄처럼 그댄 · 우리","Stay · 잔향","우리 · 그럼에도, 우린","Stay · 그럼에도, 우린"],"answer":3,"explanation":"10번 트랙은 Stay Inst., 11번은 그럼에도, 우린 Inst. (To My Fan)입니다.","source":"https://music.bugs.co.kr/album/4147431"},{"id":"h19","type":"choice","prompt":"2016년 7월 31일 「복면가왕」에서 김연지가 3라운드에 부른 곡은 무엇일까요?","choices":["헤어지는 중입니다","어떤가요","그립고 그립고 그립다","잘 부탁드립니다"],"answer":0,"explanation":"김연지는 이날 3라운드에서 「헤어지는 중입니다」를 불렀습니다.","source":"https://www.youtube.com/watch?v=4nOFSFZO6PI"},{"id":"h20","type":"choice","prompt":"김연지가 「미스트롯2」 마스터 오디션에서 올하트를 받은 곡은 무엇일까요?","choices":["타인","여인의 눈물","10분 내로","천상재회"],"answer":0,"explanation":"김연지는 「미스트롯2」 마스터 오디션에서 「타인」을 불러 올하트를 받았습니다. 공식 올하트 모음 영상의 43분 11초부터 해당 무대를 볼 수 있습니다.","source":"https://www.youtube.com/watch?v=A-WL17b4aB4&t=2591s"},{"id":"h21","type":"text","prompt":"정규 1집 The First Mind의 마지막 트랙 제목을 적어주세요.","answer":"내 잘못입니다","aliases":[],"explanation":"정규 1집의 마지막 트랙은 「내 잘못입니다」입니다.","source":"https://music.bugs.co.kr/album/8016131"},{"id":"h22","type":"text","prompt":"정규 2집에서 「사랑의 인사」, 「결혼할까요」 다음에 나오는 3번 트랙 제목을 적어주세요.","answer":"너는 내 남자","aliases":[],"explanation":"정규 2집의 3번 트랙은 「너는 내 남자」입니다.","source":"https://music.bugs.co.kr/album/8026965"},{"id":"h23","type":"text","prompt":"2019년 뮤지컬 「마리 앙투아네트」에서 김연지가 맡은 역할의 이름을 적어주세요.","answer":"마그리드 아르노","aliases":["마그리드"],"explanation":"김연지는 마그리드 아르노 역으로 출연했습니다.","source":"https://www.themusical.co.kr/Magazine/Detail?num=4217"},{"id":"h24","type":"text","prompt":"김연지가 2020년 「슈가맨3」에서 소개한 자작곡의 제목을 적어주세요.","answer":"바람이 불면","aliases":[],"explanation":"김연지는 「슈가맨3」에서 자작곡 「바람이 불면」을 소개했습니다.","source":"https://tv.jtbc.co.kr/clip/pr10011122/pm10055652/vo10354847/view"},{"id":"h25","type":"text","prompt":"2019년 7월 7일 「복면가왕」에서 이보람이 3연승에 성공한 가왕 방어전의 곡 제목을 적어주세요.","answer":"Lie","aliases":["라이","Lie (라이)","라이 (Lie)"],"explanation":"이보람은 105대 가왕전에서 「Lie」를 선곡해 3연승에 성공했습니다.","source":"https://enews.imbc.com/News/RetrieveNewsInfo/263027"}]};
},
"src/data/exam-reunion.json":function(module,exports,__require){
module.exports={"key":"reunion","title":"씨야 모의고사","area":"재회 탐구","level":"하","period":"2026","points":4,"questions":[{"id":"r01","type":"choice","prompt":"2026년은 씨야의 데뷔 몇 주년일까요?","choices":["10주년","15주년","20주년","25주년"],"answer":2,"explanation":"씨야는 2006년에 데뷔하여 2026년에 20주년을 맞았습니다.","source":"https://music.bugs.co.kr/album/4147431"},{"id":"r02","type":"choice","prompt":"씨야가 2026년에 발매한 정규 앨범의 이름은 무엇일까요?","choices":["First, Again","First Love","Again Spring","Our First Day"],"answer":0,"explanation":"2026년 발매한 정규 앨범은 First, Again입니다.","source":"https://music.bugs.co.kr/album/4147431"},{"id":"r03","type":"choice","prompt":"First, Again은 씨야의 몇 번째 정규 앨범일까요?","choices":["2집","3집","5집","4집"],"answer":3,"explanation":"First, Again은 씨야의 정규 4집입니다.","source":"https://music.bugs.co.kr/album/4147431"},{"id":"r04","type":"choice","prompt":"2026년 3월 열린 씨야 재결합 기념 팬미팅의 이름은 무엇일까요?","choices":["THE FAN","RE:BLOOM","LUX","SPARKLE"],"answer":1,"explanation":"재결합 기념 팬미팅의 이름은 RE:BLOOM입니다.","source":"https://www.edaily.co.kr/News/Read?mediaCodeNo=257&newsId=02197606645388568"},{"id":"r05","type":"choice","prompt":"First, Again의 타이틀곡은 무엇일까요?","choices":["Promise U","Hot Girl","Stay","Blue Moon"],"answer":2,"explanation":"정규 4집의 타이틀곡은 「Stay」입니다.","source":"https://music.bugs.co.kr/album/4147431"},{"id":"r06","type":"choice","prompt":"4집 발매 당시 타이틀곡과 함께 소개된 곡은 무엇일까요?","choices":["계절은 돌고 돌아","봄처럼 그댄","안돼요","잔향"],"answer":1,"explanation":"「봄처럼 그댄」은 타이틀곡 「Stay」와 함께 소개된 곡입니다.","source":"https://music.bugs.co.kr/album/4147431"},{"id":"r07","type":"choice","prompt":"First, Again의 발매일은 언제일까요?","choices":["2026년 3월 14일","2026년 4월 14일","2026년 6월 14일","2026년 5월 14일"],"answer":3,"explanation":"First, Again은 2026년 5월 14일 발매되었습니다.","source":"https://music.bugs.co.kr/album/4147431"},{"id":"r08","type":"choice","prompt":"2026년 씨야가 대표곡 메들리를 선보인 딩고뮤직 콘텐츠는 무엇일까요?","choices":["비긴어게인","더 시즌즈","킬링보이스","피크닉 라이브 소풍"],"answer":2,"explanation":"씨야는 딩고뮤직 「킬링보이스」에서 대표곡 메들리를 선보였습니다.","source":"https://www.bntnews.co.kr/article/view/bnt202605200099"},{"id":"r09","type":"choice","prompt":"2026년 씨야엔터테인먼트의 대표를 맡은 멤버는 누구일까요?","choices":["남규리","김연지","이보람","세 멤버가 번갈아 맡는다"],"answer":0,"explanation":"남규리가 씨야엔터테인먼트의 대표를 맡았습니다.","source":"https://v.daum.net/v/20260530060353704"},{"id":"r10","type":"choice","prompt":"2026년 이보람이 진행하는 BTN라디오 프로그램의 이름은 무엇일까요?","choices":["한밤의 꿈 이보람입니다","별이 빛나는 밤에","밤을 잊은 그대에게","볼륨을 높여요"],"answer":0,"explanation":"이보람은 BTN라디오 「한밤의 꿈 이보람입니다」의 DJ로 청취자들과 만나고 있습니다.","source":"https://www.youtube.com/watch?v=cy5YGx7i39k"},{"id":"r11","type":"choice","prompt":"다음 중 First, Again에 수록되지 않은 곡은 무엇일까요?","choices":["잔향","안돼요","끝내 꺾이지 않는 것","그래도 좋아"],"answer":3,"explanation":"「그래도 좋아」는 First, Again의 수록곡이 아닙니다.","source":"https://music.bugs.co.kr/album/4147431"},{"id":"r12","type":"choice","prompt":"「Stay」의 다음 빈칸에 들어가는 단어는 무엇일까요?\n\nstay in the (　　　)","choices":["moonlight","twilight","sunlight","starlight"],"answer":1,"explanation":"반복되는 후렴에 사용된 단어를 고르는 문제입니다.","source":"https://music.bugs.co.kr/track/6464992"},{"id":"r13","type":"choice","prompt":"「I Believe」의 다음 빈칸에 들어가는 말은 무엇일까요?\n\n나는 나를 (　　　)","choices":["잊지 않아","탓하지 않아","놓지 않아","숨기지 않아"],"answer":2,"explanation":"후렴에 실제로 사용된 표현을 고르는 문제입니다.","source":"https://music.bugs.co.kr/track/6464995"},{"id":"r14","type":"choice","prompt":"씨야의 2026년 전국투어 콘서트 이름은 무엇일까요?","choices":["THE VOICE","THE MEMORY","THE FAN","THE FIRST"],"answer":2,"explanation":"2026년 전국투어 콘서트의 이름은 THE FAN입니다.","source":"https://m.ticket.yes24.com/Notice/Detail.aspx?bid=17950&order=1"},{"id":"r15","type":"choice","prompt":"2026년 THE FAN 전국투어의 첫 공연 도시는 어디일까요?","choices":["부산","대구","인천","서울"],"answer":3,"explanation":"THE FAN 전국투어는 서울에서 시작했습니다.","source":"https://m.ticket.yes24.com/Notice/Detail.aspx?bid=17950&order=1"},{"id":"r16","type":"choice","prompt":"THE FAN 서울 공연이 열린 장소는 어디일까요?","choices":["올림픽홀","경희대학교 평화의 전당","장충체육관","세종문화회관 대극장"],"answer":1,"explanation":"서울 공연은 경희대학교 평화의 전당에서 열렸습니다.","source":"https://m.ticket.yes24.com/Notice/Detail.aspx?bid=17950&order=1"},{"id":"r17","type":"choice","prompt":"2026년 9월 「남규리의 귤멍」 Ep.63 구독자 Q&A 영상에서 언박싱한 물건은 무엇일까요?","choices":["실버버튼","한돈 삼겹살 선물 세트","콘서트 기념 포토북","팬들이 보낸 손편지 상자"],"answer":0,"explanation":"Ep.63은 채널 구독자 10만 명을 기념한 실버버튼 언박싱과 구독자 Q&A 영상입니다.","source":"https://www.youtube.com/watch?v=PQuBCS74HxM"},{"id":"r18","type":"choice","prompt":"이보람이 2026년 5월 부산에서 개최한 단독 콘서트의 이름은 무엇일까요?","choices":["LUX","THE FAN","Still singing","SPARKLE"],"answer":3,"explanation":"이보람의 2026년 5월 부산 단독 콘서트는 SPARKLE입니다.","source":"https://ticket.interpark.com/OtherSite/Ticket/Ticket_GoodsInfo.asp?Ca=01003&GroupCode=26004739"},{"id":"r19","type":"choice","prompt":"남규리가 2026년 9월 스페셜 DJ를 맡은 라디오 프로그램은 무엇일까요?","choices":["두시탈출 컬투쇼","배성재의 텐","볼륨을 높여요","정오의 희망곡"],"answer":3,"explanation":"남규리는 2026년 9월 「정오의 희망곡」 스페셜 DJ를 맡았습니다.","source":"https://www.youtube.com/watch?v=pOqhfoHhW9A"},{"id":"r20","type":"choice","prompt":"2026년 9월 21일 우석대 대동제에서 씨야가 마지막으로 선보인 커버곡은 무엇일까요?","choices":["한 페이지가 될 수 있게","예뻤어","행복했던 날들이었다","Welcome to the Show"],"answer":0,"explanation":"우석대 대동제 무대는 「사랑의 인사」, 「미친 사랑의 노래」, 「Stay」, 「봄처럼 그댄」에 이어 「한 페이지가 될 수 있게」로 마무리됐습니다.","source":"https://www.youtube.com/watch?v=EqsLBqQ0jtQ&t=1364s"},{"id":"r21","type":"text","prompt":"2026년 3월 30일 공개된 씨야의 재결합 선공개곡 제목을 적어주세요.","answer":"그럼에도, 우린","aliases":["그럼에도 우린"],"explanation":"재결합 선공개곡은 「그럼에도, 우린」입니다.","source":"https://www.youtube.com/watch?v=dmsw-tEenZ0"},{"id":"r22","type":"text","prompt":"4집 수록곡 제목 「계절은 ____」의 빈칸을 채워주세요.","answer":"돌고 돌아","aliases":["계절은 돌고 돌아"],"explanation":"곡의 전체 제목은 「계절은 돌고 돌아」입니다.","source":"https://music.bugs.co.kr/album/4147431"},{"id":"r23","type":"text","prompt":"4집 마지막 트랙 「그럼에도, 우린 Inst. (____)」의 괄호 안 영문을 적어주세요.","answer":"To My Fan","aliases":[],"explanation":"마지막 트랙은 「그럼에도, 우린 Inst. (To My Fan)」입니다.","source":"https://music.bugs.co.kr/album/4147431"},{"id":"r24","type":"text","prompt":"4집 수록곡 제목 「끝내 ○○○ 않는 것」의 빈칸을 채워주세요.","answer":"꺾이지","aliases":["끝내 꺾이지 않는 것"],"explanation":"곡의 전체 제목은 「끝내 꺾이지 않는 것」입니다.","source":"https://music.bugs.co.kr/album/4147431"},{"id":"r25","type":"text","prompt":"First, Again에서 세 멤버 모두 작사·작곡에 참여했으며 Live Ver.로 수록된 곡의 제목을 적어주세요.","answer":"우리","aliases":["우리 Live Ver.","우리 (Live Ver.)"],"explanation":"「우리 (Live Ver.)」에는 남규리·김연지·이보람이 모두 작사·작곡에 참여했습니다.","source":"https://music.bugs.co.kr/album/4147431"}]};
},
"src/data/exam-memory.json":function(module,exports,__require){
module.exports={"key":"memory","title":"씨야 모의고사","area":"기억 탐구","level":"중","period":"2006–2011","points":4,"questions":[{"id":"m01","type":"choice","prompt":"앨범과 타이틀곡이 올바르게 연결된 것을 모두 고르세요.","choices":["The First Mind — 여인의 향기","Lovely Sweet Heart — 사랑의 인사","Brilliant Change — 그 놈 목소리","Rebloom — Hot Girl"],"answer":[0,1],"explanation":"The First Mind의 타이틀곡은 「여인의 향기」, Lovely Sweet Heart는 「사랑의 인사」입니다. Brilliant Change는 「Hot Girl」, Rebloom은 「그 놈 목소리」이므로 나머지 두 연결은 틀렸습니다.","source":"https://music.bugs.co.kr/album/8016131","multiple":true,"additionalSources":["https://music.bugs.co.kr/album/8026965","https://open.spotify.com/album/5oLFtuiqV44VmUVPbyQf1W","https://music.bugs.co.kr/album/203741"]},{"id":"m02","type":"choice","prompt":"데뷔 당시 소개된 그룹명 SeeYa의 뜻에 해당하는 영문 표현은 무엇일까요?","choices":["See You Always","Sing Your Anthem","Stay Young Again","Share Your Art"],"answer":0,"explanation":"데뷔 당시 인터뷰에서 SeeYa는 See You Always, 즉 언제나 팬들과 함께하겠다는 뜻으로 소개됐습니다.","source":"https://news.nate.com/view/20060307n05279"},{"id":"m03","type":"choice","prompt":"씨야가 「미친 사랑의 노래」로 2006년 MKMF에서 수상한 부문은 무엇일까요?","choices":["최우수 OST상","최우수 댄스음악상","최우수 록음악상","뮤직비디오 작품상"],"answer":0,"explanation":"씨야는 2006년 MKMF에서 「미친 사랑의 노래」로 최우수 OST상을 받았습니다.","source":"https://www.osen.co.kr/article/G0611260007"},{"id":"m04","type":"choice","prompt":"씨야의 2007년 첫 단독 콘서트가 열린 공연장은 어디일까요?","choices":["멜론 악스홀","올림픽홀","세종문화회관 대극장","경희대학교 평화의전당"],"answer":0,"explanation":"첫 단독 콘서트는 2007년 11월 24일 서울 광장동 멜론 악스홀에서 열렸습니다.","source":"https://www.nocutnews.co.kr/news/4113602"},{"id":"m05","type":"choice","prompt":"씨야가 2008년 「Hot Girl」 활동에서 전면에 내세운 음악 스타일은 무엇일까요?","choices":["일렉트로 하우스","어쿠스틱 포크","재즈 스윙","국악 발라드"],"answer":0,"explanation":"「Hot Girl」은 일렉트로 하우스 스타일의 곡으로, 씨야는 3집 활동에서 음악과 무대의 변화를 선보였습니다.","source":"https://sports.khan.co.kr/article/200809292056186"},{"id":"m06","type":"choice","prompt":"씨야가 2006년 「여인의 향기」에 이어 후속곡으로 활동한 곡은 무엇일까요?","choices":["접시꽃","처음부터 또다시","구두","Promise U"],"answer":2,"explanation":"씨야는 데뷔곡 「여인의 향기」에 이어 「구두」로 후속 활동을 펼쳤습니다. 2006년 4월 당시 기사에서도 「구두」를 씨야의 후속곡으로 소개했습니다.","source":"https://www.starnewskorea.com/sports/2006/04/10/2006041009480267702/"},{"id":"m07","type":"choice","prompt":"See You Again이 발매된 해는 언제일까요?","choices":["2008년","2009년","2010년","2011년"],"answer":3,"explanation":"See You Again은 2011년에 발매되었습니다.","source":"https://www.youtube.com/watch?v=Yax4nGDtkW4"},{"id":"m08","type":"choice","prompt":"「구두Ⅱ」라는 부제가 붙은 곡은 무엇일까요?","choices":["슬픈 발걸음","그 사람","미워요","그래도 좋아"],"answer":0,"explanation":"「슬픈 발걸음」에는 「구두Ⅱ」라는 부제가 붙습니다.","source":"https://music.bugs.co.kr/album/100005"},{"id":"m09","type":"choice","prompt":"「미친 사랑의 노래」는 어떤 드라마의 OST일까요?","choices":["풀하우스","투명인간 최장수","49일","천국의 계단"],"answer":1,"explanation":"「미친 사랑의 노래」는 드라마 「투명인간 최장수」 OST입니다.","source":"https://music.bugs.co.kr/album/100005"},{"id":"m10","type":"choice","prompt":"California Dream에도 수록된 이보람의 「처음 그 자리에」는 원래 어떤 드라마의 OST일까요?","choices":["궁","마이걸","풀하우스","파리의 연인"],"answer":2,"explanation":"이보람의 「처음 그 자리에」는 「풀하우스」 OST입니다.","source":"https://music.bugs.co.kr/album/100005"},{"id":"m11","type":"choice","prompt":"남규리의 「깊은 밤을 날아서」는 어떤 영화의 OST일까요?","choices":["못말리는 결혼","미녀는 괴로워","클래식","과속스캔들"],"answer":0,"explanation":"남규리는 영화 「못말리는 결혼」 OST로 「깊은 밤을 날아서」를 불렀습니다.","source":"https://music.bugs.co.kr/album/100005"},{"id":"m12","type":"choice","prompt":"씨야가 데뷔 후 첫 음악방송 1위를 기록한 날짜와 프로그램의 조합은 무엇일까요?","choices":["2006년 3월 12일 · SBS 인기가요","2006년 4월 23일 · SBS 인기가요","2006년 3월 12일 · Mnet 엠카운트다운","2006년 4월 23일 · Mnet 엠카운트다운"],"answer":1,"explanation":"씨야는 2006년 4월 23일 SBS 「인기가요」에서 「여인의 향기」로 첫 음악방송 1위인 뮤티즌상을 받았습니다. 3월 12일은 첫 방송 데뷔일입니다.","source":"https://sports.khan.co.kr/article/200604242153023"},{"id":"m13","type":"choice","prompt":"이보람이 2011년 뮤지컬 배우로 데뷔한 작품은 무엇일까요?","choices":["폴링 포 이브","드림하이","그리스","맘마미아!"],"answer":0,"explanation":"이보람은 2011년 뮤지컬 「폴링 포 이브」에서 이브 역을 맡으며 뮤지컬 무대에 데뷔했습니다.","source":"https://mobile.newsis.com/view/NISX20110718_0008703271"},{"id":"m14","type":"choice","prompt":"남규리가 주연으로 출연한 2008년 공포 영화는 무엇일까요?","choices":["여고괴담 두 번째 이야기","장화, 홍련","고死: 피의 중간고사","화이트: 저주의 멜로디"],"answer":2,"explanation":"남규리는 「고死: 피의 중간고사」에서 강이나를 연기했습니다.","source":"https://host.cine21.com/news/view/?idx=0&mag_id=52523"},{"id":"m15","type":"choice","prompt":"드라마 「49일」에서 남규리가 연기한 인물은 누구일까요?","choices":["신지현","송이경","신인정","강현채"],"answer":0,"explanation":"남규리는 「49일」에서 신지현 역을 맡았습니다.","source":"https://programs.sbs.co.kr/programTemplate/amp/vod/49days/22000264991"},{"id":"m16","type":"choice","prompt":"「결혼할까요」의 빈칸 ㄱ·ㄴ을 올바르게 연결한 것은 무엇일까요?\n\n한 (ㄱ)에 (ㄴ)이 내릴때까지","choices":["겨울날 — 비","여름날 — 눈","여름날 — 비","겨울날 — 눈"],"answer":1,"explanation":"가사에 등장하는 계절과 날씨를 순서대로 연결한 조합입니다.","source":"https://music.bugs.co.kr/track/80331365"},{"id":"m17","type":"choice","prompt":"California Dream의 재킷 촬영이 진행된 두 도시는 어디일까요?","choices":["뉴욕 · 보스턴","LA · 라스베이거스","런던 · 파리","도쿄 · 오사카"],"answer":1,"explanation":"California Dream의 재킷은 LA와 라스베이거스에서 촬영했습니다.","source":"https://music.bugs.co.kr/album/100005"},{"id":"m18","type":"choice","prompt":"정규 1집에 수록된, 꽃 이름을 제목으로 한 곡은 무엇일까요?","choices":["해바라기","들국화","접시꽃","수선화"],"answer":2,"explanation":"「접시꽃」은 정규 1집의 4번 트랙입니다.","source":"https://music.bugs.co.kr/album/8016131"},{"id":"m19","type":"choice","prompt":"2007년 7월 6일 「윤도현의 러브레터」에서 씨야가 「사랑의 인사」와 함께 선보인 커버곡은 무엇일까요?","choices":["행복한 나를","사랑스러워","페스티벌","너를 사랑해"],"answer":2,"explanation":"씨야는 「윤도현의 러브레터」 254회에서 「사랑의 인사」와 「페스티벌」을 불렀습니다. KBS 공식 무대 모음의 곡목과 방송일 안내에서 확인할 수 있으며, 「페스티벌」은 33분 10초부터 이어집니다.","source":"https://www.youtube.com/watch?v=Cu2s2DCmK6A&t=1990s"},{"id":"m20","type":"choice","prompt":"「사랑의 인사」에서 다음 가사 구절들이 처음 등장하는 순서로 올바른 것은 무엇일까요?\n\nㄱ. 버릇처럼 말했죠\nㄴ. 그댄 어디 있나요\nㄷ. 우산없이 나와 함께 걸었죠","choices":["ㄱ → ㄷ → ㄴ","ㄷ → ㄴ → ㄱ","ㄴ → ㄱ → ㄷ","ㄷ → ㄱ → ㄴ"],"answer":3,"explanation":"처음 등장하는 순서는 ㄷ → ㄱ → ㄴ입니다. 이후 반복되는 부분은 순서에 다시 포함하지 않습니다.","source":"https://music.bugs.co.kr/track/80331364"},{"id":"m21","type":"text","prompt":"씨야가 2006년 3월 12일 첫 방송 데뷔 무대를 선보인 음악 프로그램의 이름을 적어주세요.","answer":"SBS 인기가요","aliases":["인기가요"],"explanation":"씨야는 2006년 3월 12일 SBS 「인기가요」에서 첫 방송 무대를 선보였습니다.","source":"https://www.kookje.co.kr/news2011/asp/newsbody.asp?code=0500&key=20060310.22035155435"},{"id":"m22","type":"text","prompt":"씨야가 2007년에 개최한 첫 단독 콘서트의 이름을 적어주세요.","answer":"여신","aliases":["女神","女神"],"explanation":"씨야의 첫 단독 콘서트는 「여신(女神)」입니다.","source":"https://www.nocutnews.co.kr/news/4113602"},{"id":"m23","type":"text","prompt":"드라마 「인생은 아름다워」에서 남규리가 연기한 막내딸의 이름을 적어주세요.","answer":"양초롱","aliases":["초롱"],"explanation":"남규리는 양초롱 역으로 출연했습니다.","source":"https://www.nocutnews.co.kr/news/4178913"},{"id":"m24","type":"text","prompt":"Rebloom에서 「그 놈 목소리」 바로 다음에 수록된 곡의 제목을 적어주세요.","answer":"앗차!","aliases":["앗차"],"explanation":"Rebloom의 2번 트랙은 「앗차!」입니다.","source":"https://music.bugs.co.kr/album/203741"},{"id":"m25","type":"text","prompt":"2011년 「See You Again」의 더블 타이틀곡 중 한 곡의 제목을 적어주세요.","answer":"내겐 너무 멋진 그대","aliases":["The Last","더 라스트"],"answerDisplay":"내겐 너무 멋진 그대 또는 The Last (둘 중 한 곡)","explanation":"「See You Again」의 더블 타이틀곡은 「내겐 너무 멋진 그대」와 「The Last」입니다. 두 곡 중 한 곡을 적으면 정답입니다.","source":"https://music.bugs.co.kr/album/259909"}]};
},
"src/shared/exam-layout.js":function(module,exports,__require){
'use strict';
const {data,esc,grade}=__require("src/shared/exam.js");
// Read each physical sheet down the left column, then down the right column.
const sheets=[[[0,1,2,3],[4,5,6,7]],[[8,9,10,11],[12,13,14,15]],[[16,17,18,19],[20,21,22,23,24]]];
function paperHeader(page,name,bank){return `<header class="exam-paper-header"><div class="exam-paper-top"><span>SEEYA ARCHIVE · ${esc(bank.area)} 영역</span><span>${esc(bank.period)} · 난이도 ${esc(bank.level)}</span></div><p class="exam-paper-subtitle">씨야와 함께한 시간에 관한 스물다섯 가지 질문</p><h2>씨야 모의고사</h2><div class="exam-candidate"><div><b>성명</b><span>${name?esc(name):'________________'}</span></div><div><b>문항</b><span>25문항 / 100점</span></div><div><b>시험 시간</b><span>제한 없음</span></div></div><p class="exam-paper-instructions">${page===2?'[17–20] 객관식 · [21–25] 주관식':bank.questions.some(q=>q.multiple)?'복수정답 문항은 맞는 보기를 모두, 나머지 문항은 하나씩 고르세요.':'알맞은 답을 하나씩 고르세요.'}　모든 문항의 배점은 4점입니다.</p></header>`;}
function papers(renderQuestion,name='',bank=data){return sheets.map((cols,i)=>`<section class="exam-paper" data-compact="${(bank.key==='hard'&&i===1)||(bank.key==='memory'&&i===0)}" aria-label="시험지 ${i+1}쪽">${paperHeader(i,name,bank)}<div class="exam-paper-columns">${cols.map(col=>`<div class="exam-paper-column">${col.map(n=>renderQuestion(bank.questions[n],n)).join('')}</div>`).join('')}</div><footer class="exam-paper-footer"><span>SEEYA ARCHIVE</span><span>${i+1} / ${sheets.length}</span><span>${i===2?'수고하셨습니다.':'다음 쪽에 계속됩니다.'}</span></footer></section>`).join('');}
function level(score){return score>=90?1:score>=80?2:score>=60?3:score>=40?4:5;}
function report(answers,name,bank=data){const r=grade(answers,bank),choice=r.rows.slice(0,20).filter(x=>x.correct).length,text=r.count-choice;return `<section class="exam-report" aria-labelledby="reportTitle"><header><div class="exam-paper-top"><span>SEEYA ARCHIVE</span><span>팬메이드 모의고사</span></div><p class="exam-report-subtitle">씨야 모의고사 · 난이도 ${esc(bank.level)}</p><h1 id="reportTitle" tabindex="-1" data-focus>성적 통지서</h1></header><dl class="exam-report-person"><div><dt>응시자</dt><dd>${esc(name||'응시자')}</dd></div><div><dt>시험 영역</dt><dd>${esc(bank.area)}</dd></div><div><dt>총 문항</dt><dd>25문항</dd></div></dl><div class="exam-report-score"><div><span>종합 점수</span><p><strong>${r.score}</strong> / 100점</p></div><div><span>성취 등급</span><p><strong>${level(r.score)}</strong> 등급</p></div></div><table class="exam-report-table"><caption>영역별 성적</caption><thead><tr><th scope="col">영역</th><th scope="col">문항 수</th><th scope="col">정답 수</th><th scope="col">점수</th></tr></thead><tbody><tr><th scope="row">객관식</th><td>20</td><td>${choice}</td><td>${choice*4} / 80</td></tr><tr><th scope="row">주관식</th><td>5</td><td>${text}</td><td>${text*4} / 20</td></tr><tr><th scope="row">합계</th><td>25</td><td>${r.count}</td><td>${r.score} / 100</td></tr></tbody></table><h2 class="exam-mark-title">문항별 정오표</h2><p class="exam-help">정답 ${r.count} · 오답 ${25-r.count-r.blank} · 미응답 ${r.blank}<br>번호를 누르면 해당 문항의 해설로 이동합니다.</p><div class="exam-report-marks">${r.rows.map((row,i)=>`<button type="button" data-review="${row.id}" class="${row.correct?'correct':row.answered?'wrong':'blank'}" aria-label="${i+1}번 ${row.correct?'정답':row.answered?'오답':'미응답'} 해설 보기"><span>${i+1}</span><b>${row.correct?'O':row.answered?'X':'—'}</b></button>`).join('')}</div><p class="exam-report-comment">${r.score>=80?'오래 간직한 씨야의 순간들이 답안에 가득합니다.':r.score>=40?'기억하던 순간과 새로 알게 된 이야기를 함께 간직해주세요.':'오늘 새로 만난 이야기만큼 씨야와 조금 더 가까워졌습니다.'}</p><footer class="exam-report-footer"><span>당신의 마음에 남아 있는 씨야를 응원합니다.<br><b>SEEYA ARCHIVE</b></span><span class="exam-seal" aria-label="씨야 아카이브 기념 도장">씨야<br>기록실</span></footer><p class="exam-grade-guide">등급 기준: 1등급 90점 이상 · 2등급 80점 이상 · 3등급 60점 이상 · 4등급 40점 이상 · 5등급 40점 미만<br>팬게임 자체 기준이며 상대평가가 아닙니다.</p></section><div class="exam-actions exam-save-actions"><button type="button" data-report-pdf>성적표 PDF 저장</button><button type="button" class="exam-secondary" data-report-image>성적표 이미지 저장</button></div><p class="exam-save-help exam-help">PDF는 인쇄 창에서 ‘PDF로 저장’을 선택하세요.<br>이미지는 PNG 파일로 저장됩니다.</p><p id="examExportStatus" class="exam-save-help exam-help" role="status"></p><details class="exam-image-preview" hidden><summary>저장용 성적표 이미지 보기</summary><p class="exam-help">다운로드가 시작되지 않으면 아래 저장 링크를 누르거나 이미지를 길게 눌러 저장하세요.</p><a class="exam-image-download" download>PNG 파일 저장</a><img alt="저장용 모의고사 성적표" width="1400" height="1900"></details><div class="exam-actions exam-result-actions"><button type="button" data-retry>다시 풀기</button><button type="button" class="exam-secondary" data-welcome>영역 선택으로</button><button type="button" class="exam-secondary" data-print>빈 시험지 인쇄 / PDF 저장</button></div>`;}
module.exports={sheets,papers,level,report};

},
"src/shared/exam-welcome.js":function(module,exports,__require){
'use strict';
const {banks,esc}=__require("src/shared/exam.js");
const descriptions={memory:'첫 무대부터 함께 쌓은 기억까지.\n2006–2011년 씨야의 음악과 멤버들의 활동을 돌아봅니다.',reunion:'다시 만나 시작된 우리의 다음 장.\n2026년 재회와 4집, 새로운 무대를 살펴봅니다.',hard:'함께한 모든 시간을 한 권으로.\n그룹과 멤버들의 음악·방송·무대를 깊이 탐구합니다.'};
module.exports=function welcome(bank=banks[0],name='',preview=false){return `<section class="exam-welcome" aria-labelledby="examTitle"><div class="exam-kicker">SEEYA EXAM${preview?' · PREVIEW':''}</div><h1 id="examTitle" tabindex="-1" data-focus>씨야 모의고사</h1><p class="exam-lead">함께한 시간을 펼치고,<br>마음속 씨야를 꺼내볼 시간.</p>
<img class="exam-art" src="/images/game/seeya-exam.png?v=4.100" alt="교실에서 모의고사를 푸는 씨야 세 멤버" width="1402" height="1122">
<div class="exam-welcome-body"><h2 class="exam-area-heading">응시 영역 선택</h2><div class="exam-areas" role="group" aria-label="응시 영역">${banks.map(b=>`<button type="button" data-area="${b.key}" aria-pressed="${bank.key===b.key}"><strong>${esc(b.area)}</strong><span>${esc(b.period)}</span><small>난이도 ${esc(b.level)}</small></button>`).join('')}</div><div class="exam-area-summary" aria-live="polite"><span class="exam-level">${esc(bank.area)} 영역 · 난이도 ${esc(bank.level)}</span><p>${esc(descriptions[bank.key]).replace(/\n/g,'<br>')}</p></div><dl class="exam-facts"><div><dt>문제</dt><dd>객관식 20 + 주관식 5</dd></div><div><dt>배점</dt><dd>문항당 4점 · 총 100점</dd></div><div><dt>시간</dt><dd>제한 없음</dd></div></dl>
${bank.questions.some(q=>q.multiple)?'<p class="exam-help">복수정답 문항은 정답을 모두 고르고 오답은 고르지 않아야 4점입니다.<br>부분 점수는 없습니다.</p>':''}<p class="exam-help">풀이 중에는 시험지형과 카드형을 자유롭게 바꿀 수 있어요.<br>주관식은 띄어쓰기·영어 대소문자를 구분하지 않습니다.<br>답안은 새로고침하거나 페이지를 닫으면 초기화됩니다.</p>
<div class="exam-name-field"><label for="candidateName">응시자 이름 <small>선택</small></label><input id="candidateName" type="text" maxlength="24" autocomplete="off" placeholder="성적표에 표시할 이름" value="${esc(name)}"><p class="exam-help">입력한 이름은 이번 응시에만 사용되며 저장되지 않습니다.</p></div><div class="exam-actions"><button type="button" data-start="paper">시험지형으로 시작</button><button type="button" class="exam-secondary" data-start="card">카드형으로 시작</button></div><button type="button" class="exam-text-button" data-print>선택 영역 시험지 인쇄 / PDF 저장</button><p class="exam-help">인쇄 창에서 ‘PDF로 저장’을 선택할 수 있어요.<br>2026년 관련 문항은 9월 24일까지의 내용을 기준으로 합니다.</p><noscript><style>.exam-print{display:block}</style>영역 선택과 문제 풀이에는 JavaScript가 필요합니다. 아래에는 재회 탐구 인쇄용 시험지가 표시됩니다.</noscript></div></section>`;};

},
"src/client/exam-export.js":function(module,exports,__require){
'use strict';
const {grade}=__require("src/shared/exam.js");
const {level}=__require("src/shared/exam-layout.js");

// Draw locally with system fonts; no screenshot service, remote images or uploads.
function reportImage(answers,name,bank){
 const r=grade(answers,bank),choice=r.rows.slice(0,20).filter(x=>x.correct).length;
 const canvas=document.createElement('canvas');canvas.width=1400;canvas.height=1900;
 const c=canvas.getContext('2d');if(!c)throw new Error('Canvas unavailable');c.scale(2,2);
 const ink='#352b31',pink='#8e4969',line='#d8c6cf';
 function text(s,x,y,size=14,color=ink,align='left',bold=false){c.font=`${bold?'700':'400'} ${size}px Arial,"Malgun Gothic","Apple SD Gothic Neo",sans-serif`;c.fillStyle=color;c.textAlign=align;c.textBaseline='top';c.fillText(String(s),x,y);}
 function rule(y){c.strokeStyle=line;c.lineWidth=1;c.beginPath();c.moveTo(44,y);c.lineTo(656,y);c.stroke();}
 function wrapped(s,x,y,width){let row='',n=0;c.font='14px Arial,"Malgun Gothic","Apple SD Gothic Neo",sans-serif';for(const ch of s){if(c.measureText(row+ch).width>width){text(row,x,y+n*19,14,ink,'center');row='';n++;}row+=ch;}text(row,x,y+n*19,14,ink,'center');}
 c.fillStyle='#fff';c.fillRect(0,0,700,950);c.strokeStyle=line;c.strokeRect(20.5,20.5,659,909);
 text('SEEYA ARCHIVE',44,43,11,pink);text('팬메이드 모의고사',656,43,11,pink,'right');
 text(`씨야 모의고사 · 난이도 ${bank.level}`,350,80,14,pink,'center');text('성적 통지서',350,110,38,ink,'center',true);rule(168);
 [['응시자',name||'응시자'],['시험 영역',bank.area],['총 문항','25문항']].forEach(([label,value],i)=>{const x=146+i*204;text(label,x,187,11,pink,'center');wrapped(value,x,207,182);});rule(260);
 text('종합 점수',197,279,13,pink,'center');text('성취 등급',503,279,13,pink,'center');
 text(r.score,197,305,56,pink,'center',true);text(level(r.score),503,305,56,pink,'center',true);
 text('/ 100점',197,370,12,pink,'center');text('등급',503,370,12,pink,'center');rule(404);
 text('영역별 성적',44,421,15,ink,'left',true);
 const rows=[['영역','문항 수','정답 수','점수'],['객관식','20',choice,`${choice*4} / 80`],['주관식','5',r.count-choice,`${(r.count-choice)*4} / 20`],['합계','25',r.count,`${r.score} / 100`]];
 rows.forEach((row,i)=>{const y=450+i*34;if(i===0||i===3){c.fillStyle='#f8eff3';c.fillRect(44,y,612,34);}row.forEach((v,j)=>text(v,120+j*153,y+10,13,ink,'center',i===0||i===3));rule(y+34);});
 text('문항별 정오표',44,609,15,ink,'left',true);text(`정답 ${r.count} · 오답 ${25-r.count-r.blank} · 미응답 ${r.blank}`,656,611,12,pink,'right');
 r.rows.forEach((row,i)=>{const x=44+(i%5)*122.4,y=641+Math.floor(i/5)*32;c.strokeStyle=line;c.strokeRect(x,y,122.4,32);text(i+1,x+33,y+9,12,pink,'center');text(row.correct?'O':row.answered?'X':'—',x+79,y+7,16,row.correct?pink:ink,'center',true);});
 text('당신의 마음에 남아 있는 씨야를 응원합니다.',350,824,14,pink,'center');text('SEEYA ARCHIVE',350,852,13,ink,'center',true);
 text('1등급 90점 이상 · 2등급 80점 이상 · 3등급 60점 이상',350,884,10,pink,'center');
 text('4등급 40점 이상 · 5등급 40점 미만  |  팬게임 자체 기준',350,900,10,pink,'center');
 return canvas.toDataURL('image/png');
}
module.exports={reportImage};

},
"src/client/play-passport.js":function(module,exports,__require){
'use strict';
const S=__require("src/shared/passport-play-save.js");
function mount(host,record=null,{manualOnly=false,game='',mode=''}={}){
 const newRecord=game==='updown'?'#new?kind=play&game=updown&mode='+encodeURIComponent(mode):'#new?kind=play';
 const preference=manualOnly?'<p>중간에 종료한 판은 직접 저장할 수 있어요.</p>':`<label><input type="checkbox" data-play-auto> 씨야 플레이 완료 결과를 다이어리에 자동 저장</label><p>이 브라우저의 모의고사·가사 퀴즈·조회수 업다운에 함께 적용돼요. 이름과 답안은 저장하지 않아요.${record?' 지금 켜면 이 결과부터 저장해요.':''}</p>`;
 host.innerHTML=`<section class="play-passport">${preference}${record?'<button type="button" data-play-save>이 결과만 다이어리에 저장</button>':''}<a href="/renewal/test/diary/${record?'':newRecord}">${record?'다이어리 보기':'플레이 기록 직접 남기기'} →</a><p data-play-status role="status"></p></section>`;
 const check=host.querySelector('[data-play-auto]'),button=host.querySelector('[data-play-save]'),status=host.querySelector('[data-play-status]');let busy=false;
 if(check)try{check.checked=S.enabled(localStorage);}catch{check.disabled=true;status.textContent='이 브라우저의 저장소를 사용할 수 없어요.';}
 async function save(){
  if(!record||busy)return;busy=true;if(button)button.disabled=true;
  try{
   const task=()=>S.save(localStorage,record),saved=navigator.locks?await navigator.locks.request('seeya-passport-save',task):task();
   status.textContent=saved.already?'이미 저장한 결과입니다.':'다이어리에 결과를 저장했어요.';
   const a=host.querySelector('a');a.href='/renewal/test/diary/#entry='+encodeURIComponent(saved.id);a.textContent='저장한 기록 보기 →';
   if(button)button.textContent='저장 완료';
  }catch(e){status.textContent='저장하지 못했어요. '+e.message;if(button)button.disabled=false;}finally{busy=false;}
 }
 check?.addEventListener('change',()=>{try{S.preference(localStorage,check.checked);status.textContent=check.checked?'완료 결과 자동 저장을 켰어요.':'앞으로의 자동 저장을 껐어요. 기존 기록은 유지됩니다.';if(check.checked&&record)save();}catch{check.checked=false;status.textContent='설정을 저장하지 못했어요. 브라우저의 사이트 저장 허용 여부를 확인해 주세요.';}});
 button?.addEventListener('click',save);
 if(record&&check?.checked)save();
}
module.exports={mount,result:S.result};

},
"src/shared/passport-play-save.js":function(module,exports,__require){
'use strict';
const P=__require("src/shared/passport.js"),Play=__require("src/shared/passport-play.js");
const PREF='seeya-passport-play-auto-v1';
const enabled=adapter=>adapter.getItem(PREF)==='true';
const preference=(adapter,value)=>adapter.setItem(PREF,value?'true':'false');
function result(id,details,at=new Date()){
 const play=Play.clean({...details,source:'result'}),date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(at),time=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit'}).format(at);
 return P.entry({entryId:'play-'+id,kind:'play',status:'done',title:Play.GAMES[play.game]+(play.level?' · '+play.level:''),date,time,members:['seeya'],play,snapshot:{},createdAt:at.toISOString(),updatedAt:at.toISOString()});
}
// Read the newest notebook on each save. A result ID belongs to one completed run.
function save(adapter,record){
 const checked=P.entry(record),store=P.storage(adapter),state=store.get();
 if(state.entries.some(e=>e.entryId===checked.entryId))return {id:checked.entryId,already:true};
 store.save({...state,entries:[...state.entries,checked]});return {id:checked.entryId,already:false};
}
module.exports={PREF,enabled,preference,result,save};

},
"src/shared/passport.js":function(module,exports,__require){
'use strict';
const G=__require("src/shared/passport-goods.js"),Play=__require("src/shared/passport-play.js"),Concert=__require("src/shared/concert-diary.js");
const KEY='seeya-passport-v1';
const DEBUT='2006-03-12';
const defaultStatus=(date,day=today())=>date&&date<day.slice(0,date.length)?'done':'planned';
const beforeDebut=since=>!!since&&since<DEBUT.slice(0,since.length);
const KINDS={concert:'공연 관람',visit:'장소 방문',event:'팬 행사',story:'나의 씨야 이야기',goods:'굿즈 구매',play:'씨야 플레이'};
const MEMBERS={seeya:'씨야 완전체',gyuri:'남규리',yeonji:'김연지',boram:'이보람'};
const COLORS={rose:'#ac365f',violet:'#6856af',teal:'#267866',ink:'#29242d'};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
function text(x,max=200){if(typeof x!=='string'||x.length>max)throw Error('글자 수나 입력 형식이 맞지 않습니다.');return x.trim();}
function date(value){
 if(value==='')return '';
 if(typeof value!=='string'||!/^\d{4}(-\d{2}){0,2}$/.test(value))throw Error('날짜 형식을 확인해 주세요.');
 const [y,m,d]=value.split('-').map(Number);if(y<1900||y>2100||m!==undefined&&(m<1||m>12)||d!==undefined&&(d<1||d>new Date(Date.UTC(y,m,0)).getUTCDate()))throw Error('실제 존재하는 날짜를 입력해 주세요.');return value;
}
const precision=d=>['none','year','month','day'][d?d.split('-').length:0];
const dateLabel=d=>d?d.split('-').map((x,i)=>Number(x)+['년','월','일'][i]).join(' '):'날짜 미상';
function profile(p={},allowLegacy=false){if(!p||typeof p!=='object'||Array.isArray(p))throw Error('신분 카드 형식이 올바르지 않습니다.');const since=date(p.since||'');if(!allowLegacy&&beforeDebut(since))throw Error('처음 좋아한 날은 데뷔일인 2006년 3월 12일부터 입력할 수 있어요.');if(since>today().slice(0,since.length))throw Error('입덕일은 오늘 이전으로 입력해 주세요.');return {nickname:text(p.nickname||'',30),since,motto:text(p.motto||'',120),favMember:Object.hasOwn(MEMBERS,p.favMember)?p.favMember:'seeya',favSong:text(p.favSong||'',160),color:Object.hasOwn(COLORS,p.color)?p.color:'rose'};}
function entry(e){
 if(!e||typeof e!=='object'||!Object.hasOwn(KINDS,e.kind)||!['planned','done'].includes(e.status)||typeof e.entryId!=='string'||!/^[-a-zA-Z0-9]{8,80}$/.test(e.entryId))throw Error('기록 형식이 올바르지 않습니다.');
 const title=text(e.title,160);if(!title)throw Error('제목을 입력해 주세요.');
 const dt=date(e.date||'');if(!Array.isArray(e.members)||e.members.length>4||e.members.some(m=>!Object.hasOwn(MEMBERS,m)))throw Error('멤버 정보가 올바르지 않습니다.');
 if(e.status==='done'&&dt>today().slice(0,dt.length))throw Error('미래 날짜는 예정 상태로 저장해 주세요.');
 const time=text(e.time||'',5);if(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('시간을 확인해 주세요.');
 for(const k of ['createdAt','updatedAt'])if(typeof e[k]!=='string'||!/^\d{4}-/.test(e[k])||!Number.isFinite(Date.parse(e[k])))throw Error('기록 저장 시각이 올바르지 않습니다.');
 const snap=e.snapshot||{};
 const songs=e.songs||[],links=e.links||[];
 if(!Array.isArray(songs)||songs.length>400||songs.some(s=>typeof s!=='string'||s.length>180))throw Error('곡 목록을 확인해 주세요.');
 if(!Array.isArray(links)||links.length>8)throw Error('링크는 최대 8개까지 저장할 수 있어요.');
 const checkedLinks=links.map(l=>{const raw=text(l.url,2000),u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password)throw Error('링크는 https:// 주소로 입력해 주세요.');return {url:u.href,label:text(l.label||'',120)};});
 return {entryId:e.entryId,kind:e.kind,status:e.status,title,date:dt,datePrecision:precision(dt),time,members:[...new Set(e.members)],eventId:text(e.eventId||'',160),placeId:text(e.placeId||'',160),archiveId:text(e.archiveId||'',160),songs:e.kind==='concert'?[...new Set(songs)]:[],links:checkedLinks,seat:text(e.seat||'',100),companions:text(e.companions||'',120),note:text(e.note||'',4000),...(e.kind==='goods'?{goods:G.clean(e.goods)}:{}),...(e.kind==='play'?{play:Play.clean(e.play),...(e.concertPoster?{concertPoster:Concert.clean(e.concertPoster)}:{})}:{}),snapshot:{title:text(snap.title||'',300),place:text(snap.place||'',300),address:text(snap.address||'',400)},createdAt:e.createdAt,updatedAt:e.updatedAt};
}
function validate(input,allowLegacyProfile=false){
 if(!input||input.schemaVersion!==1||!Array.isArray(input.entries)||input.entries.length>2000)throw Error('지원하지 않는 백업이거나 기록이 2,000건을 넘습니다.');
 const entries=input.entries.map(entry);if(new Set(entries.map(e=>e.entryId)).size!==entries.length)throw Error('파일 안에 동일한 기록 ID가 반복됩니다.');
 return {schemaVersion:1,profile:profile(input.profile,allowLegacyProfile),entries};
}
const empty=()=>({schemaVersion:1,profile:profile(),entries:[]});
function duplicate(a,b){if(a.kind==='goods'||b.kind==='goods')return a.kind===b.kind&&a.date===b.date&&G.same(a,b);return a.kind===b.kind&&a.date===b.date&&a.time===b.time&&((a.eventId&&a.eventId===b.eventId)||(a.archiveId&&a.archiveId===b.archiveId)||(a.placeId&&a.placeId===b.placeId)||(!a.eventId&&!a.placeId&&!b.eventId&&!b.placeId&&a.title===b.title));}
function review(current,incoming){return {added:incoming.entries.filter(e=>!current.entries.some(x=>x.entryId===e.entryId)).length,conflicts:incoming.entries.filter(e=>current.entries.some(x=>x.entryId===e.entryId)).length,suspected:incoming.entries.filter(e=>current.entries.some(x=>x.entryId!==e.entryId&&duplicate(x,e))).length};}
function merge(current,incoming,replace=false,replaceProfile=false){const rows=new Map(current.entries.map(e=>[e.entryId,e]));for(const e of incoming.entries)if(replace||!rows.has(e.entryId))rows.set(e.entryId,e);return validate({schemaVersion:1,profile:replaceProfile?incoming.profile:current.profile,entries:[...rows.values()]});}
function completed(e,day=today()){return e.status==='done'&&(!e.date||e.date<=day.slice(0,e.date.length));}
function summary(entries,day=today()){const done=entries.filter(e=>completed(e,day));return {concert:done.filter(e=>e.kind==='concert').length,visit:done.filter(e=>e.kind==='visit').length,event:done.filter(e=>e.kind==='event').length,story:done.filter(e=>e.kind==='story').length,goods:done.filter(e=>e.kind==='goods').length,play:done.filter(e=>e.kind==='play').length};}
function storage(adapter){let raw=adapter.getItem(KEY),state=raw?validate(JSON.parse(raw),true):empty();return {get:()=>state,raw:()=>raw,save(next){const checked=validate(next);if(adapter.getItem(KEY)!==raw)throw Error('다른 창에서 수첩이 변경됐습니다. 입력 내용을 복사한 뒤 새로고침해 주세요.');const value=JSON.stringify(checked);adapter.setItem(KEY,value);raw=value;state=checked;return state;}};}
module.exports={KEY,DEBUT,defaultStatus,beforeDebut,KINDS,MEMBERS,COLORS,esc,today,date,precision,dateLabel,profile,entry,validate,empty,duplicate,review,merge,completed,summary,storage};

},
"src/shared/passport-goods.js":function(module,exports,__require){
'use strict';
function clean(value={}){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('굿즈 정보를 확인해 주세요.');
 const str=(v,max)=>{if(typeof v!=='string'||v.length>max)throw Error('굿즈 정보의 글자 수를 확인해 주세요.');return v.trim();};
 const quantity=value.quantity??1,amount=value.amount??null;
 if(!Number.isInteger(quantity)||quantity<1||quantity>999)throw Error('수량은 1~999개의 정수로 입력해 주세요.');
 if(amount!==null&&(!Number.isInteger(amount)||amount<0||amount>999999999))throw Error('결제금액은 0~999,999,999원의 정수로 입력해 주세요.');
 return {catalogId:str(value.catalogId||'',80),quantity,amount,shop:str(value.shop||'',160),variant:str(value.variant||'',100)};
}
function same(a,b){
 const x=a.goods||{},y=b.goods||{};
 return (x.catalogId&&y.catalogId?x.catalogId===y.catalogId:a.title===b.title)&&(x.variant||'')===(y.variant||'')&&(x.shop||'')===(y.shop||'');
}
function totals(entries,day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date())){const rows=entries.filter(e=>e.kind==='goods'&&e.status==='done'&&(!e.date||e.date<=day.slice(0,e.date.length)));return {records:rows.length,quantity:rows.reduce((n,e)=>n+(e.goods?.quantity||1),0)};}
function eventValues(event){return {eventId:event.id,placeId:event.placeId||'',archiveId:event.archiveId||'',snapshot:{title:event.title,place:event.venue||'',address:''}};}
module.exports={clean,same,totals,eventValues};

},
"src/shared/passport-play.js":function(module,exports,__require){
'use strict';
const GAMES={lyrics:'가사 보고 제목 맞히기',exam:'씨야 모의고사',updown:'씨야 조회수 업다운',other:'기타 씨야 플레이'};
function clean(p={}){
 if(!p||typeof p!=='object'||!Object.hasOwn(GAMES,p.game))throw Error('플레이 종류를 선택해 주세요.');
 const text=(s,n)=>{if(typeof s!=='string'||s.length>n)throw Error('플레이 정보를 확인해 주세요.');return s.trim();};
 const number=v=>{if(v==null||v==='')return null;if(!Number.isInteger(v)||v<0||v>10000)throw Error('점수·정답 수는 0 이상의 정수로 입력해 주세요.');return v;};
 const score=number(p.score),maxScore=number(p.maxScore),correct=number(p.correct),total=number(p.total);
 if((score!==null&&maxScore===null)||maxScore===0||score>maxScore)throw Error('점수와 만점을 함께 확인해 주세요.');
 if(p.game==='updown'){
  if(total===0||(total!==null&&correct>total))throw Error('연속 정답 수와 영상 비교 횟수를 확인해 주세요.');
 }else if((correct!==null&&total===null)||total===0||correct>total)throw Error('정답 수와 전체 문항 수를 함께 확인해 주세요.');
 return {game:p.game,level:text(p.level||'',80),mode:text(p.mode||'',30),score,maxScore,correct,total,source:p.source==='result'?'result':'manual'};
}
function summary(p){
 if(!p)return '';
 if(p.game==='updown')return [p.mode,p.correct==null?'':`연속 정답 ${p.correct}개`,p.total==null?'':`영상 비교 ${p.total}회`].filter(Boolean).join(' · ');
 return [p.level,p.mode,p.score==null?'':`${p.score} / ${p.maxScore}점`,p.correct==null?'':`정답 ${p.correct} / ${p.total}개`].filter(Boolean).join(' · ');}
module.exports={GAMES,clean,summary};

},
"src/shared/concert-diary.js":function(module,exports,__require){
'use strict';
const D=__require("src/shared/my-concert-design.js");
const sections={opening:3,main:25,encore:4};
function clean(value){
 if(!value||value.version!==1)throw Error('콘서트 포스터 형식을 확인해 주세요.');
 const text=(v,max)=>{if(typeof v!=='string'||v.length>max)throw Error('콘서트 포스터 내용을 확인해 주세요.');return v;};
 const d=value.draft;if(!d||!Object.hasOwn(D.themes,d.theme)||!Object.hasOwn(D.fonts,d.font))throw Error('포스터 배경·글꼴을 확인해 주세요.');
 const ids=[];const checked={};
 for(const [key,max] of Object.entries(sections)){
  const list=d.sections?.[key];if(!Array.isArray(list)||!list.length||list.length>max)throw Error('포스터 곡 수를 확인해 주세요.');
  checked[key]=list.map(id=>{text(id,100);if(!/^[-a-zA-Z0-9_]+$/.test(id)||ids.includes(id))throw Error('포스터 곡 정보를 확인해 주세요.');ids.push(id);return id;});
 }
 if(!Array.isArray(value.songs)||value.songs.length>32)throw Error('포스터 곡 목록을 확인해 주세요.');
 const songs=value.songs.map(s=>({id:text(s.id,100),title:text(s.title,300),artistType:s.artistType==='solo'?'solo':'group',artistNames:Array.isArray(s.artistNames)&&s.artistNames.length<=4?s.artistNames.map(n=>text(n,100)):[]}));
 if(new Set(songs.map(s=>s.id)).size!==songs.length||ids.some(id=>!/^hidden-[0-9a-z-]+$/.test(id)&&!songs.some(s=>s.id===id)))throw Error('포스터의 곡 제목이 빠져 있어요.');
 if(!Array.isArray(d.vcrs)||d.vcrs.length>64||d.vcrs.some(v=>!Number.isInteger(v.after)||v.after<1||v.after>=ids.length))throw Error('포스터 VCR 위치를 확인해 주세요.');
 return {version:1,draft:{title:text(d.title,120),planner:text(d.planner,80),theme:d.theme,font:d.font,format:D.outputFormat(d.theme,d.format),sections:checked,vcrs:d.vcrs.map(v=>({after:v.after}))},songs};
}
function snapshot(d,songs){const ids=Object.values(d.sections).flat();return clean({version:1,draft:d,songs:songs.filter(s=>ids.includes(s.id))});}
module.exports={clean,snapshot};

},
"src/shared/my-concert-design.js":function(module,exports,__require){
'use strict';
// Coordinates are in the exported 1080 × 1350 poster.
const themes = {
  curtain: {label:'커튼콜', left:102, right:978, top:152, bottom:1030, centered:true},
  skyline: {label:'도시의 밤', left:84, right:996, top:82, bottom:910, dark:true},
  blossom: {label:'벚꽃 무대', left:165, right:915, top:140, bottom:934, centered:true},
  paper: {label:'종이 셋리스트', left:108, right:972, top:106, bottom:1210},
  breeze: {label:'봄빛 편지', left:126, right:954, top:178, bottom:1160, centered:true},
  spotlight: {label:'세 개의 스포트라이트', left:96, right:984, top:128, bottom:1120, dark:true, centered:true},
  pressed: {label:'장미 편지', left:120, right:960, top:330, bottom:1010, centered:true},
  ribbon: {label:'핑크 리본', left:108, right:972, top:154, bottom:1190, centered:true},
  blueTicket: {label:'블루 티켓', left:114, right:978, top:120, bottom:1160, centered:true},
  rose: {label:'로즈 티켓', left:86, right:994, top:96, bottom:1170},
  night: {label:'나이트 스테이지', left:86, right:994, top:96, bottom:1170, dark:true}
};
const fonts = {
  dodum: {label:'고운돋움', family:'"Passport Dodum", sans-serif'},
  jua: {label:'배민 주아체', family:'"Concert Jua", sans-serif'},
  yeonsung: {label:'배민 연성체', family:'"Concert Yeon Sung", serif'},
  gaegu: {label:'개구체', family:'"Concert Gaegu", cursive'},
  pen: {label:'나눔손글씨 펜', family:'"Passport Pen", cursive'},
  batang: {label:'고운바탕', family:'"Passport Batang", serif'}
};
const formats={poster:'한 장 포스터',long:'읽기 편한 긴 이미지'};
const backdrop = key => ['curtain','skyline','blossom','paper','breeze','spotlight','pressed','ribbon','blueTicket'].includes(key) ? '/images/game/concert-poster-'+key+'.png' : '';
const allowsLong=theme=>!['curtain','blossom','pressed'].includes(theme);
const outputFormat=(theme,format)=>format==='long'&&allowsLong(theme)?'long':'poster';
module.exports = {themes, fonts, formats, backdrop, allowsLong, outputFormat};


}
};const cache={};function __require(id){if(cache[id])return cache[id].exports;const m=cache[id]={exports:{}};modules[id](m,m.exports,__require);return m.exports;}__require("src/client/exam.js");})();
