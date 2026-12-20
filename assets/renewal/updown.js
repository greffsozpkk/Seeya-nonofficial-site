(function(){'use strict';const modules={"src/client/updown.js":function(module,exports,__require){
'use strict';
const G=__require("src/shared/updown.js");
const app=document.getElementById('updownApp');
const modal=document.getElementById('updownExport');
const KEY='seeya-updown-best-v1';
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=n=>n.toLocaleString('ko-KR');
const date=s=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(s));
let data,mode='all',game,best={},storageOK=true,imageUrl;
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
 <div class="ud-start"><span class="ud-pill">조회수로 만나는 씨야</span><h2>나의 감은 몇 번까지<br>맞을까요?</h2><p>비교 영상의 조회수가 기준보다 많은지, 적은지 골라주세요.<br>맞히면 다음 영상으로 이어집니다.</p><fieldset><legend>영상 범위</legend><div class="ud-modes">${choices}</div></fieldset><div class="ud-best">이 범위의 내 최고 기록 <strong>${best[mode]||0} 연속 정답</strong></div><button class="ud-primary ud-start-button" data-action="start" ${expired()?'disabled':''}>${expired()?'조회수 갱신이 필요해요':'도전 시작하기'}</button><p class="ud-small">매번 새로운 순서 · 새 후보는 중복 없이 등장<br>조회수가 같으면 어느 쪽을 골라도 정답이에요.</p></div></div>${stamp()}${expired()?'<p class="ud-warning" role="status">확인한 지 30일이 지난 데이터입니다. 새 조회수로 갱신한 뒤 플레이할 수 있어요.</p>':''}${!storageOK?'<p class="ud-warning">브라우저 저장소를 사용할 수 없어 최고 기록은 이번 접속 동안만 유지됩니다.</p>':''}`);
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
 render(`<section class="ud-result"><p class="eye">SEEYA · UP & DOWN</p><h1 tabindex="-1">${complete?'모든 영상을 맞혔어요!':titleForScore()}</h1><p class="ud-result-caption">나의 연속 정답 기록</p><div class="ud-result-score">${game.score}<span>개</span></div><p>${G.MODES[mode]} · 내 최고 기록 ${best[mode]||0}개</p><div class="ud-actions"><button class="ud-primary" data-action="start">다시 도전하기</button><button data-action="export">결과 이미지 저장</button><button data-action="home">영상 범위 바꾸기</button></div>${!storageOK?'<p class="ud-warning">최고 기록을 브라우저에 저장하지 못했어요. 결과 이미지로 남겨 주세요.</p>':''}<details><summary>이번에 만난 영상 ${game.history.length}쌍</summary><ol class="ud-history">${game.history.map(h=>{const a=data.videos.find(v=>v.youtubeId===h.left),b=data.videos.find(v=>v.youtubeId===h.right);return `<li><span class="${h.correct?'ud-correct':'ud-wrong'}">${h.correct?'정답':'오답'}</span><div><a href="https://www.youtube.com/watch?v=${a.youtubeId}" target="_blank" rel="noopener noreferrer">${E(a.videoTitle)}</a><small>${E(a.channel)} · ${number(a.viewCount)}회</small><span class="ud-history-vs">VS</span><a href="https://www.youtube.com/watch?v=${b.youtubeId}" target="_blank" rel="noopener noreferrer">${E(b.videoTitle)}</a><small>${E(b.channel)} · ${number(b.viewCount)}회</small></div></li>`;}).join('')}</ol></details>${stamp()}</section>`,'h1');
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
 if(action==='start'){if(expired()){load();return;}game=G.createGame(pool());round();app.scrollIntoView({behavior:'smooth',block:'start'});}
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
module.exports={MODES,validVideo,poolFor,createGame,pair,answer,advance};

}};const cache={};function __require(id){if(cache[id])return cache[id].exports;const m=cache[id]={exports:{}};modules[id](m,m.exports,__require);return m.exports;}__require("src/client/updown.js");})();