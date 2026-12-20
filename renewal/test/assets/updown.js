(function(){'use strict';const modules={"src/client/updown.js":function(module,exports,__require){
'use strict';
const G=__require("src/shared/updown.js");
const Passport=__require("src/client/play-passport.js");
const app=document.getElementById('updownApp');
const modal=document.getElementById('updownExport');
const KEY='seeya-updown-best-v1';
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=n=>n.toLocaleString('ko-KR');
const date=s=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(s));
let playId,data,mode='all',game,best={},storageOK=true,imageUrl;
try{const saved=JSON.parse(localStorage.getItem(KEY)||'{}');for(const k of Object.keys(G.MODES))if(Number.isSafeInteger(saved?.[k])&&saved[k]>=0)best[k]=saved[k];}catch(_){storageOK=false;}
function saveBest(){if(game.score>(best[mode]||0)){best[mode]=game.score;try{localStorage.setItem(KEY,JSON.stringify(best));}catch(_){storageOK=false;}}}
function pool(){return G.poolFor(data.videos,mode);}
function expired(){return Date.now()>Date.parse(data.expiresAt);}
function stamp(){return `${data.offline?'<p class="ud-warning" role="status">최신 목록을 가져오지 못해 저장된 조회수로 진행합니다.</p>':''}<p class="ud-stamp">조회수 확인 ${E(date(data.snapshotAt))} KST · 한 판 동안 같은 기준으로 비교해요.</p>`;}
function render(html,focus){app.innerHTML=html;app.setAttribute('aria-busy','false');if(focus){const el=app.querySelector(focus);if(el)el.focus({preventScroll:true});}app.querySelectorAll('img').forEach(img=>img.addEventListener('error',()=>{img.hidden=true;img.parentElement.classList.add('ud-no-image');},{once:true}));}
function thumb(v){return `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`;}
function welcome(){
 game=null;const choices=Object.entries(G.MODES).map(([key,label])=>{const n=G.poolFor(data.videos,key).length;return `<button type="button" data-mode="${key}" aria-pressed="${mode===key}" ${n<2?'disabled':''}><span>${label}</span><small>${n}편</small></button>`;}).join('');
 const featured=data.videos.filter(v=>v.category==='music').slice(0,3);
 render(`<header class="ud-heading"><p class="eye">SEEYA · UP & DOWN</p><h1>씨야 조회수 업다운</h1><p>어느 영상이 더 많이 재생됐을까요?<br>익숙한 노래도, 의외의 무대도. 나의 감으로 골라보세요.</p></header>
 <div class="ud-welcome"><div class="ud-art" aria-hidden="true"><div class="ud-art-label">MORE <span>OR</span> LESS</div><div class="ud-filmstrip">${featured.map(v=>`<figure><img src="${thumb(v)}" alt=""><figcaption>${E(v.title)}</figcaption></figure>`).join('')}</div><p>얼마나 많이 봤을까,<br><strong>얼마나 오래 기억할까.</strong></p></div>
 <div class="ud-start"><span class="ud-pill">조회수로 만나는 씨야</span><h2>나의 감은 몇 번까지<br>맞을까요?</h2><p>비교 영상의 조회수가 기준보다 많은지, 적은지 골라주세요.<br>맞히면 다음 영상으로 이어집니다.</p><fieldset><legend>영상 범위</legend><div class="ud-modes">${choices}</div></fieldset><div class="ud-best">이 범위의 내 최고 기록 <strong>${best[mode]||0} 연속 정답</strong></div><button class="ud-primary ud-start-button" data-action="start" ${expired()?'disabled':''}>${expired()?'조회수 갱신이 필요해요':'도전 시작하기'}</button><p class="ud-small">매번 새로운 순서 · 새 후보는 중복 없이 등장<br>조회수가 같으면 어느 쪽을 골라도 정답이에요.</p></div></div>${stamp()}${expired()?'<p class="ud-warning" role="status">확인한 지 30일이 지난 데이터입니다. 새 조회수로 갱신한 뒤 플레이할 수 있어요.</p>':''}${!storageOK?'<p class="ud-warning">브라우저 저장소를 사용할 수 없어 최고 기록은 이번 접속 동안만 유지됩니다.</p>':''}<details class="ud-diary"><summary>다이어리 자동 저장</summary><div data-ud-diary></div></details>`);
 Passport.mount(app.querySelector('[data-ud-diary]'),null,{game:'updown',mode});
}
function playVideo(button){
 const id=button.dataset.play;
 const video=game && G.pair(game).find(v=>v.youtubeId===id);
 if(!video)return;
 // Keep only one player alive. Replacing the round removes it too.
 stopVideo();
 const card=button.closest('.ud-card');
 const iframe=document.createElement('iframe');
 iframe.title=video.videoTitle+' · YouTube';
 iframe.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
 iframe.referrerPolicy='strict-origin-when-cross-origin';
 iframe.allowFullscreen=true;
 iframe.src='https://www.youtube.com/embed/'+id+'?autoplay=1&playsinline=1&rel=0';
 button.hidden=true;
 card.classList.add('ud-playing');
 button.after(iframe);
 iframe.focus({preventScroll:true});
}
function stopVideo(restoreFocus=false){
 const active=app.querySelector('.ud-playing');
 if(!active)return;
 active.querySelector('iframe').remove();
 active.classList.remove('ud-playing');
 const button=active.querySelector('[data-play]');
 button.hidden=false;
 if(restoreFocus)button.focus({preventScroll:true});
}
function card(v,reference,revealed){
 const seconds=v.durationSeconds, minutes=Math.floor(seconds/60);
 const duration=(minutes>=60?Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0'):minutes)+':'+String(seconds%60).padStart(2,'0');
 return `<article class="ud-card ${reference?'ud-reference':'ud-challenger'}"><div class="ud-thumbnail"><button type="button" data-play="${v.youtubeId}" aria-label="${reference?'기준':'비교'} 영상 재생 · ${E(v.videoTitle)}"><img src="${thumb(v)}" alt="${E(v.videoTitle)} 영상 썸네일" referrerpolicy="strict-origin-when-cross-origin"><span class="ud-video-tag">${reference?'기준 영상':'비교 영상'}</span><span class="ud-duration">${duration}</span><span class="ud-play" aria-hidden="true">▶</span></button></div><div class="ud-card-body"><div class="ud-controls"><button type="button" data-action="stop">영상 닫기</button><a href="https://www.youtube.com/watch?v=${v.youtubeId}" target="_blank" rel="noopener noreferrer">YouTube에서 열기 ↗</a></div><p class="ud-channel">${E(v.channel)}</p><h2>${E(v.videoTitle)}</h2><p class="ud-artist">${E(v.artist)}</p><div class="ud-count"><span>YouTube 조회수</span><strong>${reference||revealed?number(v.viewCount):'?'}</strong><span>${reference||revealed?'회':'기준 영상보다 많을까요?'}</span></div>${reference||revealed?`<a class="ud-source" href="https://www.youtube.com/watch?v=${v.youtubeId}" target="_blank" rel="noopener noreferrer">YouTube에서 영상 보기</a>`:''}${!reference&&!revealed?'<div class="ud-choices"><button data-choice="more" class="ud-more">더 많다 <span aria-hidden="true">↑</span></button><button data-choice="less" class="ud-less">더 적다 <span aria-hidden="true">↓</span></button></div>':''}</div></article>`;
}
function round(focus){
 const [a,b]=G.pair(game),revealed=game.phase==='revealed',last=game.index===game.deck.length-1;
 const same=a.viewCount===b.viewCount;
 const feedback=revealed?`<div class="ud-feedback ${game.correct?'is-correct':'is-wrong'}"><p id="udFeedback" tabindex="-1" role="status"><strong>${same?'같은 조회수! 정답이에요.':game.correct?'정답이에요!':'아쉬워요!'}</strong> ${same?'어느 쪽을 골라도 정답으로 인정해요.':`비교 영상의 조회수가 ${b.viewCount>a.viewCount?'더 많아요.':'더 적어요.'}`}</p><button class="ud-primary" data-action="next">${!game.correct||last?'결과 보기':'다음 영상'}</button></div>`:'<p class="ud-prompt">썸네일을 누르면 영상을 재생할 수 있어요.</p>';
 render(`<div class="ud-scoreboard"><div><span>연속 정답</span><strong>${game.score}</strong></div><p>${G.MODES[mode]}<br><span>내 최고 ${best[mode]||0}개</span></p><button class="ud-text-button" data-action="finish">이 판 종료</button></div><div class="ud-pair">${card(a,true,revealed)}<div class="ud-vs" aria-hidden="true">VS</div>${card(b,false,revealed)}</div>${feedback}${stamp()}`,focus);
}
function titleForScore(){return game.score>=20?'조회수 감별사':game.score>=10?'무대 탐정':game.score>=5?'씨야 감각 충전 완료':'다음엔 더 멀리!';}
function result(){
 saveBest();const complete=game.score===game.deck.length-1;
 render(`<section class="ud-result"><p class="eye">SEEYA · UP & DOWN</p><h1 tabindex="-1">${complete?'모든 영상을 맞혔어요!':titleForScore()}</h1><p class="ud-result-caption">나의 연속 정답 기록</p><div class="ud-result-score">${game.score}<span>개</span></div><p>${G.MODES[mode]} · 내 최고 기록 ${best[mode]||0}개</p><div class="ud-actions"><button class="ud-primary" data-action="start">다시 도전하기</button><button data-action="export">결과 이미지 저장</button><button data-action="home">영상 범위 바꾸기</button></div><div data-ud-diary></div>${!storageOK?'<p class="ud-warning">최고 기록을 브라우저에 저장하지 못했어요. 결과 이미지로 남겨 주세요.</p>':''}<details><summary>이번에 만난 영상 ${game.history.length}쌍</summary><ol class="ud-history">${game.history.map(h=>{const a=data.videos.find(v=>v.youtubeId===h.left),b=data.videos.find(v=>v.youtubeId===h.right);return `<li><span class="${h.correct?'ud-correct':'ud-wrong'}">${h.correct?'정답':'오답'}</span><div><a href="https://www.youtube.com/watch?v=${a.youtubeId}" target="_blank" rel="noopener noreferrer">${E(a.videoTitle)}</a><small>${E(a.channel)} · ${number(a.viewCount)}회</small><span class="ud-history-vs">VS</span><a href="https://www.youtube.com/watch?v=${b.youtubeId}" target="_blank" rel="noopener noreferrer">${E(b.videoTitle)}</a><small>${E(b.channel)} · ${number(b.viewCount)}회</small></div></li>`;}).join('')}</ol></details>${stamp()}</section>`,'h1');
 const entry=G.diaryResult(game,mode);
 if(entry)Passport.mount(app.querySelector('[data-ud-diary]'),Passport.result(playId,entry.details),{manualOnly:entry.manualOnly});
}
async function exportImage(){
 const button=app.querySelector('[data-action="export"]');button.disabled=true;
 try{
  if(document.fonts?.ready)await document.fonts.ready;
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;const c=canvas.getContext('2d');
  const bg=c.createLinearGradient(0,0,1080,1350);bg.addColorStop(0,'#fff8fb');bg.addColorStop(1,'#f1e7f5');c.fillStyle=bg;c.fillRect(0,0,1080,1350);
  c.strokeStyle='#dcc1cf';c.lineWidth=2;c.strokeRect(55,55,970,1240);c.textAlign='center';c.fillStyle='#874362';
  const text=(s,y,size,weight=500)=>{c.font=`${weight} ${size}px "Pretendard", "Noto Sans KR", "Malgun Gothic", sans-serif`;c.fillText(s,540,y,920);};
  text('SEEYA PLAY',165,32,700);text('씨야 조회수 업다운',270,60,700);text(titleForScore(),350,32);c.fillStyle='#773a59';text(String(game.score),700,260,800);text('연속 정답',785,44,700);
  c.fillStyle='#5d4a58';text(G.MODES[mode],900,36);text(`내 최고 기록 ${best[mode]||0}개`,965,32);text(`조회수 확인 ${date(data.snapshotAt)} KST`,1130,24);text('seeya-fanpage.com · 비공식 팬 게임',1210,24);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('image');
  if(imageUrl)URL.revokeObjectURL(imageUrl);imageUrl=URL.createObjectURL(blob);document.getElementById('udExportImage').src=imageUrl;document.getElementById('udDownload').href=imageUrl;modal.showModal();
 }catch(_){button.textContent='이미지 만들기 다시 시도';}finally{button.disabled=false;}
}
app.addEventListener('click',event=>{
 const play=event.target.closest('[data-play]');if(play){playVideo(play);return;}
 const modeButton=event.target.closest('[data-mode]');if(modeButton){mode=modeButton.dataset.mode;welcome();return;}
 const choice=event.target.closest('[data-choice]');if(choice&&game){if(G.answer(game,choice.dataset.choice)){saveBest();round('#udFeedback');}return;}
 const action=event.target.closest('[data-action]')?.dataset.action;
 if(action==='stop'){stopVideo(true);return;}
 if(action==='start'){if(expired()){load();return;}playId=crypto.randomUUID();game=G.createGame(pool());round();app.scrollIntoView({behavior:'smooth',block:'start'});}
 if(action==='next'&&game){G.advance(game)?round():result();}
 if(action==='home')welcome();
 if(action==='finish'&&game){game.phase='finished';result();}
 if(action==='export'&&game)exportImage();
 if(action==='retry')load();
});
modal.addEventListener('click',e=>{if(e.target.closest('[data-close-export]')||e.target===modal)modal.close();});
const DAILY='https://raw.githubusercontent.com/greffsozpkk/Seeya-nonofficial-site/codex/updown-data/videos.json';
async function snapshot(url){
 const ctrl=new AbortController();
 const timer=setTimeout(()=>ctrl.abort(),6000);
 try{
  const response=await fetch(url,{cache:'no-cache',signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('http');
  const value=await response.json();
  if(value.schemaVersion!==1||!Array.isArray(value.videos)||!Number.isFinite(Date.parse(value.snapshotAt))||!(Date.parse(value.expiresAt)>Date.parse(value.snapshotAt)))throw Error('schema');
  if(url===DAILY&&value.videos.some(v=>!Number.isFinite(Date.parse(v.publishedAt))))throw Error('unverified');
  const videos=G.poolFor(value.videos,'all');
  if(videos.length!==value.videos.length||videos.length<12||Object.keys(G.MODES).some(k=>G.poolFor(videos,k).length<2))throw Error('videos');
  return {videos,snapshotAt:value.snapshotAt,expiresAt:value.expiresAt};
 }finally{clearTimeout(timer);}
}
async function load(){
 app.setAttribute('aria-busy','true');
 const [remote,local]=await Promise.all([snapshot(DAILY).catch(()=>null),snapshot('/game/updown/videos.json').catch(()=>null)]);
 if(!remote&&!local){render('<div class="ud-loading"><h1>영상 목록을 불러오지 못했어요.</h1><p>인터넷 연결을 확인하고 다시 시도해 주세요.</p><button class="ud-primary" data-action="retry">다시 불러오기</button></div>');return;}
 data=remote&&(!local||Date.parse(remote.snapshotAt)>=Date.parse(local.snapshotAt))?remote:local;
 data.offline=!remote;
 welcome();
}
load();

},
"src/shared/updown.js":function(module,exports,__require){
'use strict';
const MODES = {all:'전체 영상',music:'음원 · 뮤직비디오',stage:'커버 · 라이브',content:'방송·유튜브 콘텐츠'};
function validVideo(v) {
 return v && typeof v.youtubeId==='string' && /^[\w-]{11}$/.test(v.youtubeId) && typeof v.videoTitle==='string' && v.videoTitle.length>0 &&
  typeof v.channel==='string' && Number.isInteger(v.durationSeconds) && v.durationSeconds>0 &&
   Number.isSafeInteger(v.viewCount) && v.viewCount>=0 &&
  ['music','stage','content'].includes(v.category) && Number.isFinite(Date.parse(v.checkedAt));
}
function poolFor(videos, mode) {
 const seen=new Set();
 return videos.filter(v=>validVideo(v)&&(!seen.has(v.youtubeId))&&(mode==='all'||v.category===mode)&&(seen.add(v.youtubeId),true));
}
function createGame(videos, random=Math.random) {
 if(videos.length<2)throw Error('비교할 영상이 두 편 이상 필요합니다.');
 const deck=[...videos];
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
 return {deck,index:1,score:0,phase:'question',history:[],correct:null};
}
function pair(game){return [game.deck[game.index-1],game.deck[game.index]];}
function answer(game, choice) {
 if(game.phase!=='question'||!['more','less'].includes(choice))return null;
 const [a,b]=pair(game),equal=a.viewCount===b.viewCount;
 const correct=equal||(choice==='more'?b.viewCount>a.viewCount:b.viewCount<a.viewCount);
 game.correct=correct;game.phase='revealed';if(correct)game.score++;
 game.history.push({left:a.youtubeId,right:b.youtubeId,choice,correct,equal});
 return {correct,equal};
}
function advance(game) {
 if(game.phase!=='revealed')return false;
 if(!game.correct||game.index===game.deck.length-1){game.phase='finished';return false;}
 game.index++;game.phase='question';game.correct=null;return true;
}
function diaryResult(game,mode) {
 if(game.phase!=='finished'||!game.history.length)return null;
 const last=game.history[game.history.length-1];
 return {
  details:{game:'updown',mode:MODES[mode],correct:game.score,total:game.history.length},
  manualOnly:last.correct&&game.history.length<game.deck.length-1
 };
}
module.exports={MODES,diaryResult,validVideo,poolFor,createGame,pair,answer,advance};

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


}};const cache={};function __require(id){if(cache[id])return cache[id].exports;const m=cache[id]={exports:{}};modules[id](m,m.exports,__require);return m.exports;}__require("src/client/updown.js");})();