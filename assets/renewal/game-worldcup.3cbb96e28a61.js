(function(){'use strict';const modules={
"src/client/worldcup.js":function(module,exports,__require){
'use strict';
const G=__require("src/shared/worldcup.js"),{esc:E}=__require("src/shared/common.js"),P=__require("src/shared/worldcup-presentation.js");
const app=document.getElementById('worldcupApp');
if(app){
const payload=JSON.parse(document.getElementById('worldcupData').textContent),collections=payload.collections||[{...payload,id:'group',title:'씨야 노래 월드컵',description:'앨범 수록곡부터 OST·협업곡까지 준비했어요.'}];
const stats=__require("src/client/worldcup-stats.js").create(payload.stats||{}),Diary=__require("src/shared/passport-play-save.js");
const storagePrefix=payload.stats?.environment==='production'?'seeya-worldcup-production':'seeya-worldcup-test';
let data=collections[0],rows=data.candidates,ids=rows.map(r=>r.id),byId=Object.fromEntries(rows.map(r=>[r.id,r])),KEY=storagePrefix+'-v1',HISTORY=KEY+'-results';
const unit=()=>data.unit||'곡',roundName=n=>n==='all'?'전체 참가':n+'강',mode=()=>game.full?'all':game.size;
const newId=()=>crypto.randomUUID?crypto.randomUUID():'game-'+Date.now()+'-'+Math.random().toString(36).slice(2);
const pageUrl=()=>location.pathname+'?type='+encodeURIComponent(data.id);
function selectCollection(id){const selected=collections.find(c=>c.id===id);if(!selected)return false;stop();notice('');data=selected;rows=data.candidates;ids=rows.map(r=>r.id);byId=Object.fromEntries(rows.map(r=>[r.id,r]));KEY=data.id==='group'?storagePrefix+'-v1':storagePrefix+'-'+data.id+'-v1';HISTORY=KEY+'-results';game=null;rankSize=data.rounds[0];rankPage=1;storageFailed=false;const saved=read(KEY,null);if(saved){try{G.replay(saved,ids,data.version);if(!data.rounds.includes(saved.full?'all':saved.size))throw Error();game=saved;}catch{notice('후보 구성이 바뀌었거나 이전 기록을 읽을 수 없어 새 게임으로 시작합니다.');}}return true;}
function hub(){stop();notice('');app.innerHTML=`<section class="wc-type-select"><p class="wc-label">CHOOSE YOUR WORLD CUP</p><h2 tabindex="-1">어떤 월드컵을 해볼까요?</h2><p>앨범과 방송 무대, 뮤직비디오와 오래 기억에 남은 배역까지.</p><div class="wc-type-grid">${P.hubCollections(collections).map((c,i)=>`<button class="wc-type-card" data-worldcup="${E(c.id)}"><span class="wc-type-number">0${i+1}</span><span class="wc-label">${E(c.tag||(c.id==='solo'?'SOLO SONGS':'SEEYA SONGS'))}</span><strong>${E(P.title(c))}</strong><span>${E(P.isCover(c)?"방송·유튜브·라이브·챌린지 중 후보 범위를 골라보세요.":c.description)}</span><small>${c.candidates.length}${E(c.unit||'곡')} · ${c.rounds.map(roundName).join(' / ')}</small>${P.isCover(c)?'<small>전체 / 방송 무대만 선택</small>':''}<b>이 월드컵 선택 →</b></button>`).join('')}</div><p class="wc-small">이어하기와 내 우승 기록은 월드컵별로 따로 저장됩니다.</p></section>`;focus();}
let game=null,players=[],generation=0,locked=false,rankSize=32,rankPage=1,apiPromise,storageFailed=false;
function notice(text){const n=document.getElementById('wcNotice');n.textContent=text;n.hidden=!text;}
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback;}catch{return fallback;}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{storageFailed=true;notice('기기에 저장하지 못했어요. 게임은 계속할 수 있지만 새로고침하면 진행 상황이 사라질 수 있어요.');return false;}}
function storedResults(){const r=read(HISTORY,[]);return Array.isArray(r)?[...new Map(r.filter(x=>x&&typeof x.id==='string'&&x.version===data.version&&data.rounds.includes(x.size)&&ids.includes(x.winner)&&typeof x.at==='string').map(x=>[x.id,x])).values()].slice(-100):[];}
function persist(){save(KEY,game);}
function stop(){generation++;players.forEach(p=>{try{p.destroy();}catch{}});players=[];}
function focus(){const h=app.querySelector('[tabindex="-1"]');h?.focus({preventScroll:true});app.scrollIntoView({behavior:'auto',block:'start'});}
function loadAPI(){if(window.YT?.Player)return Promise.resolve();if(apiPromise)return apiPromise;apiPromise=new Promise((resolve,reject)=>{const old=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{old?.();clearTimeout(timer);resolve();};const timer=setTimeout(()=>reject(Error('YouTube 연결 지연')),12000),s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{clearTimeout(timer);reject(Error('YouTube 연결 실패'));};document.head.append(s);});apiPromise.catch(()=>{apiPromise=null;});return apiPromise;}
function playerError(i,text){const n=document.getElementById('wcVideoStatus'+i);if(n)n.textContent=text;}
function videoStart(r){return Number.isSafeInteger(r.startSeconds)&&r.startSeconds>0?r.startSeconds:0;}
function startLabel(r){const n=videoStart(r);return n?Math.floor(n/60)+':'+String(n%60).padStart(2,'0')+'부터 · ':'';}
function mountVideos(candidates){if(!candidates.some(r=>r.youtubeId))return;const token=generation;loadAPI().then(()=>{if(token!==generation)return;candidates.forEach((r,i)=>{
 if(!r.youtubeId)return;const p=new window.YT.Player('wcVideo'+i,{width:'100%',height:'100%',videoId:r.youtubeId,playerVars:{playsinline:1,rel:0,origin:location.origin,start:videoStart(r)},events:{onReady:event=>{if(token!==generation){event.target.destroy();return;}event.target.getIframe().title=r.title+' · YouTube';event.target.getIframe().setAttribute('referrerpolicy','strict-origin-when-cross-origin');playerError(i,startLabel(r)+'영상의 재생 버튼을 눌러 감상해 보세요.');},onStateChange:event=>{if(token!==generation)return;if(event.data===1)players.forEach(other=>{if(other!==event.target)try{other.pauseVideo();}catch{}});},onError:()=>{if(token===generation)playerError(i,'이 영상은 여기에서 재생할 수 없어요. 아래 YouTube 원본을 열어 주세요.');}}});players.push(p);
 });}).catch(()=>{if(token!==generation)return;candidates.forEach((r,i)=>playerError(i,'YouTube에 연결하지 못했어요. 아래 원본 링크로 감상할 수 있어요.'));});}
function source(r){return (r.youtubeId?`<a href="https://www.youtube.com/watch?v=${E(r.youtubeId)}${videoStart(r)?'&amp;t='+videoStart(r)+'s':''}" target="_blank" rel="noopener noreferrer">YouTube에서 보기 ↗</a>`:'')+(r.imageSourceUrl?`<a href="${E(r.imageSourceUrl)}" target="_blank" rel="noopener noreferrer">사진 출처 ↗</a>`:'')+(r.sourceUrl?`<a href="${E(r.sourceUrl)}" target="_blank" rel="noopener noreferrer">출연 정보 ↗</a>`:'');}
function rolePhoto(r,compact=false){return `<a class="wc-role-photo${compact?' wc-role-thumb':''}" href="${E(r.image)}" target="_blank" rel="noopener noreferrer" aria-label="${E(r.title)} 배역 사진 크게 보기"><img src="${E(r.image)}" width="${r.imageWidth}" height="${r.imageHeight}" alt="${E(r.imageAlt)}" ${compact?'loading="lazy"':''}><span>사진 크게 보기 ↗</span></a>`;}
function video(r,i){if(!r.youtubeId&&r.image)return `<div class="wc-role-card wc-role-card--photo">${rolePhoto(r)}</div><p class="wc-photo-credit">${E(r.imageKind)} · ${E(r.imageCredit)}</p>`;if(!r.youtubeId)return `<div class="wc-role-card"><span>NAM GYU RI · FILMOGRAPHY</span><strong>${E(r.title)}</strong><p>${E(r.work||r.album)}</p><small>${E(r.detail||'')}</small></div><p class="wc-video-status">배역 사진 확인 중 · 아직 해당 작품의 장면을 찾지 못했어요.</p>`;return `<div class="wc-video"><div id="wcVideo${i}"></div></div><p id="wcVideoStatus${i}" class="wc-video-status" role="status">${E(r.videoKind?r.videoKind+' · ':'')}YouTube 플레이어를 불러오는 중이에요.</p>`;}
let nicknameDraft='',exportUrl=null;
app.addEventListener('input',event=>{if(event.target.id==='wcNickname')nicknameDraft=event.target.value;});
function welcome(){stop();locked=false;const counts=P.memberCounts(rows);app.innerHTML=`<button class="wc-text-button wc-change-type" data-action="types">← 월드컵 종류 선택</button><div class="wc-welcome">
<header class="wc-intro"><div class="wc-art"><img src="/images/game/seeya-worldcup.png" alt="두 무대 사이에서 노래를 고르는 씨야 캐릭터" width="1672" height="941"></div><div class="wc-intro-copy"><p class="wc-label">${rows.length}${E(unit())} · ${E(data.tag||'SEEYA SONGS')}</p><h2 tabindex="-1">${E(P.title(data))}</h2><p>${E(data.description)}</p>${P.isCover(data)?`<div class="wc-member-summary" aria-label="멤버별 참가 후보 수">${counts.map(c=>`<span>${E(c.member)} <b>${c.count}곡</b></span>`).join('')}</div><p class="wc-balance-note">${data.id==='covers-all'?'보람씨야 영상이 많아 멤버별 후보 수가 다릅니다.':'현재 수록된 방송 무대 기준이며 멤버별 후보 수가 다릅니다.'}<br>듀엣·합동 무대 포함 · 후보 전체에서 무작위로 뽑습니다.</p>`:''}</div></header>
<section class="wc-start" aria-label="월드컵 시작 설정"><div class="wc-name-field"><label for="wcNickname">닉네임 <small>선택</small></label><input id="wcNickname" type="text" maxlength="24" autocomplete="off" placeholder="결과 이미지에 표시할 닉네임" value="${E(nicknameDraft)}" aria-describedby="wcNameHelp"><p id="wcNameHelp" class="wc-small">결과 화면과 저장 이미지에 표시합니다.<br>통계 참여 시 운영자용 비공개 기록에도 저장되며, 공개 순위에는 표시하지 않습니다.</p></div>${P.isCover(data)?`<div class="wc-cover-scope" role="group" aria-label="후보 범위"><p class="wc-label">후보 범위</p><div>${['covers-all','covers'].map(id=>collections.find(c=>c.id===id)).filter(Boolean).map(c=>`<button type="button" data-cover-scope="${c.id}" aria-pressed="${c.id===data.id}"><b>${E(P.scopeLabel(c))}</b><small>${c.candidates.length}편</small></button>`).join('')}</div><p class="wc-small">${data.id==='covers-all'?'방송·공식 채널·라이브·짧은 챌린지까지 포함합니다.':'방송 공식 채널의 커버 무대만 포함합니다.'}<br>이어하기와 우승 통계는 후보 범위별로 따로 저장됩니다.</p></div>`:''}<fieldset><legend>라운드 선택</legend>${data.rounds.map((n,i)=>`<label><input type="radio" name="wcSize" value="${n}" ${i===0?'checked':''}><b>${roundName(n)}</b><small>${n==='all'?rows.length+unit()+' 모두 참가':'매번 랜덤 '+n+unit()}</small></label>`).join('')}</fieldset>
${stats.enabled?'<label class="wc-stat-opt"><input type="checkbox" id="wcJoinStats" checked><span>전체 우승 통계에 이 게임 반영<small>입력한 닉네임도 운영자용 비공개 기록에 함께 저장됩니다.</small></span></label>':'<p class="wc-small">전체 통계 연결 준비 중 · 지금은 내 우승 기록만 저장됩니다.</p>'}
<div class="wc-start-actions"><button class="wc-primary" data-action="start">새 월드컵 시작하기</button>${game?`<button class="wc-secondary" data-action="resume">${G.replay(game,ids,data.version).winner?'지난 결과 보기':`${G.roundProgress(G.replay(game,ids,data.version)).text} 이어하기`}</button>`:''}</div>
<div class="wc-start-links"><button class="wc-text-button" data-action="rank">내 우승 기록 보기</button><button class="wc-text-button" data-action="global-rank">전체 우승 순위</button>${stats.pending().length?`<button class="wc-text-button" data-action="outbox">통계 등록 대기 ${stats.pending().length}건</button>`:''}</div>
<div class="wc-guidance">${P.descriptionLines(data).map(t=>`<p>${E(t)}</p>`).join('')}</div></section></div><details class="wc-catalog"><summary>참가 후보 ${rows.length}${E(unit())} 확인하기</summary><div class="wc-song-list">${rows.map(r=>`<div>${r.image?rolePhoto(r,true):''}<strong>${E(r.title)}</strong><small>${E(r.artist?r.artist+' · '+r.album:r.album)}</small>${r.detail?`<small>${E(r.detail)}</small>`:''}${r.videoKind?`<small>${E(r.videoKind)} · ${E(r.channel)}</small>`:''}${source(r)}</div>`).join('')}</div></details>${data.pending?.length?`<details class="wc-catalog"><summary>추가 확인 중인 작품 ${data.pending.length}개</summary>${data.pending.map(r=>`<p><strong>${E(r.title)}</strong> · ${E(r.reason)} <a href="${E(r.source)}" target="_blank" rel="noopener noreferrer">확인한 보도 ↗</a></p>`).join('')}</details>`:''}`;}
function battle(){stop();locked=false;const s=G.replay(game,ids,data.version);if(s.winner)return result(s.winner,false);const pair=s.pair.map(id=>byId[id]),progress=G.roundProgress(s),label=progress.label;app.innerHTML=`<div class="wc-match-head"><div><p class="wc-label">${E(P.title(data,true))}</p><h2 tabindex="-1">${label} <span class="wc-match-counter">${progress.current}/${progress.matches}</span></h2></div><button class="wc-text-button" data-action="home">잠깐 쉬기</button></div><ol class="wc-round-path" aria-label="라운드 진행">${[256,128,64,32,16,8,4,2].filter(n=>n<=game.size).map(n=>`<li class="${n===s.round?'current':n>s.round?'finished':''}" ${n===s.round?'aria-current="step"':''}>${n===2?'결승':n+'강'}</li>`).join('')}</ol>${s.byes?`<p class="wc-bye-note">${rows.length}${E(unit())} 전체 참가 · 이 라운드 ${s.byes}${E(unit())} 부전승<br>진행 번호는 실제 선택하는 ${progress.matches}대결 기준입니다.</p>`:''}<div class="wc-progress"><progress aria-label="${label} 완료한 대결" max="${progress.matches}" value="${progress.completed}">${progress.completed}/${progress.matches}</progress></div><div class="wc-pair">${pair.map((r,i)=>`<article class="wc-contender" data-side="${i}"><div class="wc-contender-heading"><span class="wc-side-label">${i===0?'A':'B'}</span><div><h3>${E(r.title)}</h3><p>${E(r.artist?r.artist+' · '+r.album:r.album)}</p></div></div>${video(r,i)}<div class="wc-source">${r.officialReleaseUrl?`<a href="${E(r.officialReleaseUrl)}" target="_blank" rel="noopener noreferrer">SEEYA Official · 발표곡</a>`:`<span>${E([r.videoKind,r.channel].filter(Boolean).join(' · '))}</span>`}${source(r)}</div><button class="wc-pick" data-pick="${r.id}">${E(data.pickLabel||'이 곡 선택')} <span>♥</span><span class="sr-only"> · ${E(r.title)}</span></button></article>`).join('<span class="wc-vs" aria-hidden="true">VS</span>')}</div><p class="wc-hint">재생과 선택은 따로 할 수 있어요. 한 영상을 재생하면 다른 영상은 멈춥니다.</p>`;mountVideos(pair);focus();}
function result(id,shared){stop();const r=byId[id],resultName=shared?'':G.nickname(game?.nickname);app.innerHTML=`<section class="wc-result"><p class="wc-label">${shared?'SHARED CHOICE':'MY FINAL CHOICE'}</p><p>${E(P.title(data,true))}</p><div class="wc-crown" aria-hidden="true">♛</div><h2 tabindex="-1">${shared?'공유된 최종 선택':resultName?E(resultName)+' 님의 최종 선택':'나의 최종 선택'}</h2><h3>${E(r.title)}</h3><p>${E(r.artist?r.artist+' · '+r.album:r.album)}</p><div class="wc-result-player">${video(r,0)}</div><div class="wc-actions">${source(r)}${r.stagePath?`<a href="${r.stagePath}">이 곡의 무대 모아보기</a>`:''}<button data-export="${r.id}">결과 이미지 저장</button><button data-share="${r.id}">결과 링크 복사</button></div><p class="wc-small">${shared?'공유 링크를 열어도 우승 횟수는 추가되지 않습니다.':storageFailed?'현재 결과를 기기에 저장하지 못했습니다.':'내 우승 기록은 이 브라우저에 저장됩니다.'}</p>${!shared?'<div id="wcSyncStatus" class="wc-sync" role="status"></div>':''}<div class="wc-actions"><button class="wc-primary" data-action="home">다시 골라보기</button><button class="wc-secondary" data-action="rank">내 우승 기록</button><button class="wc-secondary" data-action="global-rank">전체 우승 순위</button>${!shared?'<button class="wc-secondary" data-action="diary">이 결과 다이어리에 저장</button>':''}</div>${!shared?`<details><summary>최종 선택의 대결 여정</summary><ol class="wc-journey">${G.replay(game,ids,data.version).history.filter(h=>h.winner===id).map(h=>`<li><span>${h.round===2?'결승':h.round+'강'}</span> ${E(byId[h.pair.find(x=>x!==id)].title)}와의 대결에서 선택</li>`).join('')}</ol></details>`:''}</section>`;mountVideos([r]);focus();if(!shared)syncResult();}
function ranks(){stop();const list=G.ranking(storedResults(),rankSize,data.version),pages=Math.max(1,Math.ceil(list.rows.length/20));rankPage=Math.min(rankPage,pages);app.innerHTML=`<section class="wc-ranking"><p class="wc-label">ON THIS BROWSER</p><h2 tabindex="-1">내 우승 기록</h2><p>${E(P.title(data,true))}</p><p>이 브라우저의 최근 100판 안에서 집계합니다. 전체 이용자 순위가 아니에요.</p><div class="wc-actions">${data.rounds.map(n=>`<button data-rank-size="${n}" aria-pressed="${n===rankSize}">${roundName(n)}</button>`).join('')}</div><p>집계된 게임 <b>${list.total}판</b> · 우승 비율은 완료한 게임 수 기준입니다.</p>${list.total?`<table><thead><tr><th>순위</th><th>${data.id==='film'?'배역':data.id==='mv'?'뮤비':['covers','covers-all'].includes(data.id)?'무대':'곡'}</th><th>우승</th><th>비율</th></tr></thead><tbody>${list.rows.slice((rankPage-1)*20,rankPage*20).map(r=>`<tr><td>${r.rank}</td><th>${E(byId[r.id].title)}${byId[r.id].artist?`<small> · ${E(byId[r.id].artist)}</small>`:''}</th><td>${r.wins}회</td><td>${r.percent.toFixed(1)}%</td></tr>`).join('')}</tbody></table><div class="wc-actions"><button data-rank-page="${rankPage-1}" ${rankPage===1?'disabled':''}>이전</button><span>${rankPage} / ${pages}</span><button data-rank-page="${rankPage+1}" ${rankPage===pages?'disabled':''}>다음</button></div>`:'<div class="wc-empty">첫 번째 우승 기록을 기다리고 있어요.</div>'}<button class="wc-primary" data-action="home">시작 화면으로</button></section>`;focus();}
async function exportImage(id,button){
 if(button.disabled)return;button.disabled=true;const oldLabel=button.textContent;button.textContent='이미지 만드는 중…';
 const row=byId[id],title=P.title(data,true),nickname=new URLSearchParams(location.search).has('winner')?'':G.nickname(game?.nickname);
 try{const output=await __require("src/client/worldcup-export.js").render({row,title,nickname});
  if(exportUrl)URL.revokeObjectURL(exportUrl);exportUrl=URL.createObjectURL(output.blob);
  document.getElementById('wcImagePreview')?.remove();const dialog=document.createElement('dialog');dialog.id='wcImagePreview';dialog.className='wc-image-preview';
  dialog.innerHTML=`<h2>결과 이미지</h2><img src="${exportUrl}" alt="월드컵 우승 결과 이미지"><p>${output.hasImage?'이미지를 저장해 나의 선택을 공유해 보세요.':'썸네일을 불러오지 못해 기본 디자인으로 만들었어요.'}</p><div><a class="wc-primary" href="${exportUrl}" download="seeya-worldcup-${E(id)}.png">PNG 이미지 저장</a><button type="button">닫기</button></div>`;
  dialog.querySelector('button').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{dialog.remove();if(exportUrl){URL.revokeObjectURL(exportUrl);exportUrl=null;}button.focus();});document.body.append(dialog);dialog.showModal();
 }catch(e){notice('결과 이미지를 만들지 못했어요. 잠시 후 다시 시도해 주세요.');}finally{button.disabled=false;button.textContent=oldLabel;}
}
app.addEventListener('click',async event=>{const b=event.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.coverScope){
  if(b.dataset.coverScope===data.id)return;
  const previousSize=app.querySelector('[name="wcSize"]:checked')?.value,join=app.querySelector('#wcJoinStats')?.checked;
  if(selectCollection(b.dataset.coverScope)){history.replaceState(null,'',pageUrl());welcome();
   const size=previousSize==='all'?'all':Number(previousSize);if(data.rounds.includes(size)){const radio=app.querySelector('[name="wcSize"][value="'+previousSize+'"]');if(radio)radio.checked=true;}
   const consent=app.querySelector('#wcJoinStats');if(consent&&typeof join==='boolean')consent.checked=join;
   app.querySelector('[data-cover-scope="'+data.id+'"]')?.focus({preventScroll:true});
  }return;
 }
 if(b.dataset.worldcup){if(selectCollection(b.dataset.worldcup)){history.replaceState(null,'',pageUrl());welcome();focus();}return;}
 if(b.dataset.action==='types'){history.replaceState(null,'',location.pathname);hub();return;}
 if(b.dataset.pick){if(locked)return;locked=true;app.querySelectorAll('[data-pick]').forEach(n=>n.disabled=true);stop();try{game=G.choose(game,b.dataset.pick,ids,data.version);persist();const s=G.replay(game,ids,data.version);if(s.winner)save(HISTORY,G.recordResult(storedResults(),game,ids,data.version,new Date().toISOString()));const nextGeneration=generation;setTimeout(()=>{if(generation===nextGeneration)battle();},420);}catch{locked=false;notice('선택을 처리하지 못했어요. 새로고침해 이어하기를 눌러 주세요.');}return;}
 if(b.dataset.action==='start'){await startGame(false,b);}
 else if(b.dataset.action==='local-start'){await startGame(true,b);}
 else if(b.dataset.action==='resume')battle();else if(b.dataset.action==='home'){history.replaceState(null,'',pageUrl());welcome();focus();}else if(b.dataset.action==='rank'){rankPage=1;ranks();}
 else if(b.dataset.rankSize){rankSize=b.dataset.rankSize==='all'?'all':Number(b.dataset.rankSize);rankPage=1;ranks();}else if(b.dataset.rankPage){rankPage=Number(b.dataset.rankPage);ranks();}
 else if(b.dataset.action==='global-rank'){globalPage=1;globalRanks();}
 else if(b.dataset.globalSize){globalSize=b.dataset.globalSize==='all'?'all':Number(b.dataset.globalSize);globalPage=1;globalRanks();}
 else if(b.dataset.globalPage){globalPage=Number(b.dataset.globalPage);globalRanks(true);}
 else if(b.dataset.action==='outbox')outbox();
 else if(b.dataset.retry){b.disabled=true;await stats.submitAuto(b.dataset.retry,()=>{if(document.getElementById("wcSyncStatus"))renderSync(b.dataset.retry);},true);if(document.getElementById('wcSyncStatus'))renderSync(b.dataset.retry);else outbox();}
 else if(b.dataset.action==='diary'){await saveDiary(b);}
 else if(b.dataset.export)await exportImage(b.dataset.export,b);
 else if(b.dataset.share){const url=location.origin+pageUrl().replace('/runtime/', '/')+'&winner='+encodeURIComponent(b.dataset.share);try{await navigator.clipboard.writeText(url);notice('결과 링크를 복사했어요.');}catch{notice('결과 링크: '+url);}}
});

let globalPage=1,globalSize=null,globalCache=null,startBusy=false;
async function startGame(localOnly,button){
 if(startBusy)return;
 if(game&&!G.replay(game,ids,data.version).winner&&!window.confirm('진행 중인 게임 대신 새 대진으로 시작할까요?'))return;
 const value=app.querySelector('[name="wcSize"]:checked')?.value,size=value==='all'?'all':Number(value);if(!data.rounds.includes(size))return;
 notice('');startBusy=true;button.disabled=true;const token=generation,c=data,nickname=G.nickname(app.querySelector('#wcNickname')?.value);nicknameDraft=nickname;
 try{
  const join=stats.enabled&&!localOnly&&app.querySelector('#wcJoinStats')?.checked;
  if(join){const requestKey=KEY+'-start-'+size;let requestId=read(requestKey,null);if(!requestId){requestId=newId();if(!save(requestKey,requestId))throw Error('진행 정보를 저장할 수 없어 통계 게임을 시작하지 못했어요.');}
   const d=await stats.start(c,size,requestId,nickname);if(token!==generation||c!==data)return;
   const checked=G.replay(d.game,ids,c.version);if(checked.done||(size==='all'?!d.game.full:d.game.full||d.game.size!==size))throw Error('발급된 대진 조건이 일치하지 않아요.');
   if(typeof d.token!=='string'||!Number.isFinite(d.expires)||d.expires<=Date.now())throw Error('게임 확인 정보가 올바르지 않아요.');
   game={...d.game,nickname:typeof d.game.nickname==='string'?G.nickname(d.game.nickname):nickname,remote:{token:d.token,expires:d.expires,environment:stats.environment}};save(requestKey,null);
  }else{const id=newId();game=size==='all'?G.createAll(ids,c.version,id):G.create(ids,size,c.version,id);game.nickname=nickname;}
  persist();history.replaceState(null,'',pageUrl());battle();
 }catch(e){if(token===generation){if(['EXPIRED','CONFLICT','VERSION'].includes(e.code))save(KEY+'-start-'+size,null);notice(e.message+' 통계 없이도 게임을 즐길 수 있어요.');if(!app.querySelector('[data-action="local-start"]')){const extra=document.createElement('button');extra.className='wc-secondary';extra.dataset.action='local-start';extra.textContent='통계 없이 시작하기';button.insertAdjacentElement('afterend',extra);}}}
 finally{startBusy=false;button.disabled=false;}
}
const statusLabel=r=>!r?'등록 대기':r.status==='saved'?(r.already?'이미 반영된 결과입니다.':'통계 반영 완료'):r.status==='excluded'?'집계에서 제외된 결과입니다.':r.status==='sending'?'통계 등록 중…':r.status==='expired'?'등록 기한이 지났습니다. 내 결과는 유지됩니다.':r.status==='rejected'?'등록 정보를 확인하지 못했습니다.':'연결 문제로 등록 대기 중입니다.';
function renderSync(id){const host=document.getElementById('wcSyncStatus');if(!host)return;const r=stats.get(id);host.innerHTML=`<strong>${E(statusLabel(r))}</strong>${r?.message?`<p>${E(r.message)}</p>`:''}${r&&r.status==='pending'?`<button class="wc-secondary" data-retry="${E(id)}">통계 등록 다시 시도</button>`:''}${r?.acceptedAt?`<small>접수: ${E(new Date(r.acceptedAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}))}</small>`:''}`;}
async function syncResult(){const current=game,token=generation;const host=document.getElementById('wcSyncStatus');if(!host)return;if(!current?.remote){host.textContent='통계 집계 없이 즐긴 게임입니다. 내 우승 기록은 기기에 남습니다.';return;}
 try{const state=G.replay(current,ids,data.version);stats.queue(data,current,state.winner);renderSync(current.id);await stats.submitAuto(current.id,()=>{if(token===generation&&game?.id===current.id)renderSync(current.id);});globalCache=null;if(token===generation&&game?.id===current.id)renderSync(current.id);}catch(e){if(token===generation)host.textContent='통계 등록을 준비하지 못했어요. '+e.message;}
}
function outbox(){stop();app.innerHTML=`<section class="wc-ranking"><h2 tabindex="-1">통계 등록 대기</h2><p>새로고침이나 재시도로 같은 게임이 두 번 집계되지 않습니다. 등록은 게임 시작 후 24시간 이내에 가능합니다.</p>${stats.pending().map(r=>`<div class="wc-outbox-row"><strong>${E(collections.find(c=>c.id===r.collection)?.title||r.collection)}</strong><span>${E(roundName(r.size))} · ${E(collections.find(c=>c.id===r.collection)?.candidates.find(x=>x.id===r.winner)?.title||r.winner)}</span><p>${E(statusLabel(r))}</p><button class="wc-secondary" data-retry="${E(r.id)}">다시 등록</button></div>`).join('')||'<p>대기 중인 결과가 없습니다.</p>'}<button class="wc-primary" data-action="home">돌아가기</button></section>`;focus();}
async function globalRanks(useCache=false){
 stop();if(!data.rounds.includes(globalSize))globalSize=data.rounds[0];const c=data,size=globalSize,token=generation;
 const head=`<section class="wc-ranking"><p class="wc-label">WORLD CUP RANKING</p><h2 tabindex="-1">전체 우승 순위</h2><p>${E(P.title(c,true))}</p><div class="wc-actions">${c.rounds.map(n=>`<button data-global-size="${n}" aria-pressed="${n===size}">${roundName(n)}</button>`).join('')}</div>`;
 const tail='<div class="wc-actions"><button class="wc-secondary" data-action="rank">내 우승 기록</button><button class="wc-primary" data-action="home">시작 화면으로</button></div></section>';
 app.innerHTML=head+'<p role="status">순위를 불러오는 중…</p>'+tail;focus();
 if(!stats.enabled){app.innerHTML=head+'<div class="wc-empty"><strong>전체 통계 연결을 준비 중이에요.</strong><p>현재 결과는 내 우승 기록에서 확인할 수 있어요. 연결 전 게임은 전체 통계에 소급 합산하지 않습니다.</p></div>'+tail;return;}
 try{const key=c.id+'|'+c.version+'|'+size;let d=useCache&&globalCache?.key===key?globalCache.data:await stats.ranks(c,size);if(token!==generation)return;
  if(d.collection!==c.id||d.version!==c.version||d.size!==size||!Array.isArray(d.rows)||!Number.isInteger(d.total)||d.total<0||!Number.isFinite(Date.parse(d.updatedAt))||d.rows.some(x=>!byId[x.id]||!Number.isInteger(x.wins)||x.wins<0||!Number.isFinite(x.percent)||!Number.isInteger(x.rank)))throw Error('순위 응답을 확인하지 못했어요.');
  globalCache={key,data:d};const pages=Math.max(1,Math.ceil(d.rows.length/20));globalPage=Math.min(Math.max(1,globalPage),pages);
  app.innerHTML=head+`<p>집계된 게임 <b>${d.total}판</b> · 사람 수가 아닌 완료한 게임 수입니다.</p><p class="wc-small">${E(new Date(d.updatedAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}))} 기준<br>우승 비율 = 우승 횟수 ÷ 해당 라운드 완료 게임 수. 출전 대비 승률은 아닙니다.</p>${d.total?`<div class="wc-table-scroll"><table><thead><tr><th>순위</th><th>후보</th><th>우승</th><th>비율</th></tr></thead><tbody>${d.rows.slice((globalPage-1)*20,globalPage*20).map(x=>`<tr><td>${x.wins?x.rank:'—'}</td><th>${E(byId[x.id].title)}</th><td>${x.wins}회</td><td>${x.percent.toFixed(1)}%</td></tr>`).join('')}</tbody></table></div><div class="wc-actions"><button data-global-page="${globalPage-1}" ${globalPage===1?'disabled':''}>이전</button><span>${globalPage} / ${pages}</span><button data-global-page="${globalPage+1}" ${globalPage===pages?'disabled':''}>다음</button></div>`:'<p class="wc-empty">아직 집계된 게임이 없습니다.</p>'}<button class="wc-text-button" data-action="global-rank">최신 순위 새로고침</button>`+tail;
 }catch(e){if(token===generation)app.innerHTML=head+`<div class="wc-empty"><p>순위를 불러오지 못했어요. ${E(e.message)}</p><button class="wc-secondary" data-action="global-rank">다시 불러오기</button></div>`+tail;}
}
async function saveDiary(button){if(!game)return;const state=G.replay(game,ids,data.version);if(!state.winner)return;button.disabled=true;try{const r=byId[state.winner],at=storedResults().find(x=>x.id===game.id)?.at||new Date().toISOString();const record=Diary.result('wc-'+game.id,{game:'other',level:P.title(data,true),mode:roundName(mode())},new Date(at));record.title=P.title(data,true)+' · '+r.title;record.note=(G.nickname(game.nickname)?'닉네임: '+G.nickname(game.nickname)+'\n':'')+'나의 최종 선택: '+r.title+'\n'+(r.artist||'씨야')+' · '+r.album+'\n'+roundName(mode());record.members=data.id==='film'?['gyuri']:['seeya'];const saveResult=()=>Diary.save(localStorage,record);const saved=navigator.locks?await navigator.locks.request('seeya-passport-save',saveResult):saveResult();button.textContent=saved.already?'이미 다이어리에 저장됨':'다이어리에 저장 완료';notice('같은 게임 결과는 다이어리에 한 번만 저장됩니다.');}catch(e){notice('다이어리에 저장하지 못했어요. '+e.message);button.disabled=false;}}

window.addEventListener('pagehide',stop);
function openFromUrl(){const params=new URLSearchParams(location.search),shared=params.get('winner'),type=params.get('type');if(type&&collections.some(c=>c.id===type)){selectCollection(type);if(shared&&byId[shared])result(shared,true);else welcome();}else if(shared&&collections[0].candidates.some(r=>r.id===shared)){selectCollection(collections[0].id);result(shared,true);}else if(!payload.collections){selectCollection(collections[0].id);welcome();}else hub();}
window.addEventListener('pageshow',event=>{if(event.persisted)openFromUrl();});
window.addEventListener('popstate',openFromUrl);
openFromUrl();
}

},
"src/shared/worldcup.js":function(module,exports,__require){
'use strict';
// Deterministic bracket replay keeps saved progress verifiable; it is not an anti-bot server.
function nickname(value){return typeof value==='string'?[...value.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim()].slice(0,24).join(''):'';}
function shuffle(ids,random=Math.random){const a=[...ids];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function create(ids,size,version,id,random=Math.random){if(![16,32,64].includes(size)||new Set(ids).size!==ids.length||ids.length<size)throw Error('후보 수를 확인해 주세요.');return {schema:1,id,version,size,initial:shuffle(ids,random).slice(0,size),picks:[]};}
function replay(game,ids,version){
 if(game?.schema===2)return replayAll(game,ids,version);
 if(!game||game.schema!==1||game.version!==version||typeof game.id!=='string'||!/^[\w-]{8,100}$/.test(game.id)||![16,32,64].includes(game.size)||!Array.isArray(game.initial)||game.initial.length!==game.size||new Set(game.initial).size!==game.size||!game.initial.every(x=>ids.includes(x))||!Array.isArray(game.picks)||game.picks.length>game.size-1)throw Error('이전 게임을 불러올 수 없어요. 새 게임을 시작해 주세요.');
 let round=[...game.initial],winners=[],match=0;const history=[];
 for(const pick of game.picks){const pair=round.slice(match*2,match*2+2);if(round.length===1||!pair.includes(pick))throw Error('잘못된 선택 기록');history.push({round:round.length,pair,winner:pick});winners.push(pick);match++;if(match===round.length/2){round=winners;winners=[];match=0;}}
 return {round:round.length,match,pair:round.length>1?round.slice(match*2,match*2+2):[],winner:round.length===1?round[0]:null,history,done:game.picks.length,total:game.size-1};
}
function choose(game,pick,ids,version){const state=replay(game,ids,version);if(!state.pair.includes(pick))throw Error('현재 대결의 곡을 선택해 주세요.');return {...game,picks:[...game.picks,pick]};}
function recordResult(history,game,ids,version,now){const state=replay(game,ids,version);if(!state.winner)throw Error('완료되지 않은 게임');const old=Array.isArray(history)?history:[];if(old.some(r=>r.id===game.id))return old;return [...old,{id:game.id,version,size:game.full?'all':game.size,winner:state.winner,at:now,nickname:nickname(game.nickname)}].slice(-100);}
function ranking(history,size,version){const rows=history.filter(r=>r.version===version&&r.size===size),counts=new Map();rows.forEach(r=>counts.set(r.winner,(counts.get(r.winner)||0)+1));let prev=-1,rank=0;return {total:rows.length,rows:[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([id,wins],i)=>{if(wins!==prev)rank=i+1;prev=wins;return {id,wins,rank,percent:rows.length?wins/rows.length*100:0};})};}
function roundProgress(state){const label=state.round===2?'결승':state.round+'강',matches=state.matches??state.round/2,completed=state.completed??state.match;return {label,matches,current:completed+1,completed,text:label+' '+(completed+1)+'/'+matches};}
// All entrants participate. Random first-round byes complete the power-of-two bracket.
function createAll(ids,version,id,random=Math.random){
 if(ids.length<2||ids.length>256||new Set(ids).size!==ids.length)throw Error('후보 수를 확인해 주세요.');
 const size=2**Math.ceil(Math.log2(ids.length)),order=shuffle(ids,random),paired=2*(ids.length-size/2),initial=order.slice(0,paired);
 for(const entrant of order.slice(paired))initial.push(entrant,null);
 return {schema:2,full:true,id,version,size,initial,picks:[]};
}
function replayAll(game,ids,version){
 const valid=Array.isArray(game.initial)?game.initial.filter(x=>x!==null):[];
 if(!game.full||game.version!==version||typeof game.id!=='string'||!/^[\w-]{8,100}$/.test(game.id)||game.size!==2**Math.ceil(Math.log2(ids.length))||game.initial?.length!==game.size||valid.length!==ids.length||new Set(valid).size!==ids.length||!valid.every(x=>ids.includes(x))||!Array.isArray(game.picks)||game.picks.length>ids.length-1)throw Error('전체 참가 기록을 읽을 수 없어요.');
 let round=[...game.initial],winners=[],match=0,completed=0,cursor=0;const history=[];
 while(round.length>1){
  const pair=round.slice(match*2,match*2+2),byes=round.filter(x=>x===null).length,matches=round.length/2-byes;
  if(pair.every(x=>x===null))throw Error('잘못된 부전승 대진');
  if(pair.includes(null))winners.push(pair.find(x=>x!==null));
  else {
   if(cursor===game.picks.length)return {round:round.length,match,pair,winner:null,history,done:cursor,total:ids.length-1,matches,completed,byes};
   const pick=game.picks[cursor++];if(!pair.includes(pick))throw Error('잘못된 선택 기록');
   winners.push(pick);completed++;history.push({round:round.length,pair,winner:pick});
  }
  match++;if(match===round.length/2){round=winners;winners=[];match=0;completed=0;}
 }
 if(cursor!==game.picks.length)throw Error('종료 이후 선택');
 return {round:1,match:0,pair:[],winner:round[0],history,done:cursor,total:ids.length-1};
}
module.exports={nickname,shuffle,create,createAll,replay,choose,recordResult,ranking,roundProgress};

},
"src/shared/common.js":function(module,exports,__require){
const albums=__require("src/data/albums.json");
const history=__require("src/data/history.json");
const tarot=__require("src/data/tarot.json");
const TODAY_SONGS=__require("src/data/today-songs.json");
const TODAY_MOODS=__require("src/data/today-moods.json");
const fanChantImages=__require("src/data/fanchant.json");
const archiveTypes=__require("src/data/archive-types.json");
const W=x=>`<div class="page">${x}</div>`;
function esc(s){
  return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))
}
function archivePageItems(current,total){
  if(total<=7)return Array.from({length:total},(_,i)=>i+1);
  const items=[1];
  if(current>4)items.push("…");
  const start=Math.max(2,current-1);
  const end=Math.min(total-1,current+1);
  for(let i=start;i<=end;i++)items.push(i);
  if(current<total-3)items.push("…");
  items.push(total);
  return items;
}
function archiveSearchText(x){return [x.date,x.title,x.program,x.type,x.album,x.releaseType,x.genre,x.style,x.distributor,x.agency,x.note,x.venue,x.awardName,x.awardCategory,x.eventState,x.stageKind,...(x.members||[]),...(x.titleTracks||[]),...(x.songs||[]),...(x.tags||[]),...(x.collaborators||[])].join(" ").toLowerCase();}
function galleryCard(x,index){
  const image=x.image||"";
  const title=esc(x.title||"SEEYA PHOTO");
  const member=esc(x.member||"씨야");
  const media=image?`<img class="gallery-image" src="${esc(image)}" alt="${title}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=&quot;gallery-image-fallback&quot;><b>${member}</b><span>ADD PHOTO</span></div>'">`:`<div class="gallery-image-fallback"><b>${member}</b><span>ADD PHOTO</span></div>`;
  return `<article class="gallery-card">
    <button type="button" class="gallery-image-wrap" onclick="openGalleryLightbox(${index})" aria-label="${title} 크게 보기" style="border:0;padding:0;width:100%;font:inherit;text-align:inherit">${media}<span class="gallery-badge">${member}</span></button>
  </article>`;
}
function pickTodayMoment(items,now=new Date()){if(!items.length)return null;const pool=items.filter(x=>x.featured!==false);const list=pool.length?pool:items;const key=Number(`${now.getFullYear()}${String(now.getMonth()+1).padStart(2,"0")}${String(now.getDate()).padStart(2,"0")}`);return list[key%list.length];}
function newsDateParts(pubDate){
  const d=new Date(pubDate);
  if(isNaN(d))return {day:"--",ym:""};
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).map(p=>[p.type,p.value]));
  return {day:parts.day,ym:parts.year+'.'+parts.month};
}
module.exports={albums,history,tarot,TODAY_SONGS,TODAY_MOODS,fanChantImages,archiveTypes,W,esc,archivePageItems,archiveSearchText,galleryCard,pickTodayMoment,newsDateParts};

},
"src/data/albums.json":function(module,exports,__require){
module.exports=[{"name":"The First Mind","type":"1ST ALBUM · 2006.02.24","meta":"여인의 향기 · 구두 · Promise U","cover":"https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/4f/90/b7/4f90b7bb-17a4-9989-4ec0-f5e5ea8eb807/8806163340067_cover.jpg/1200x1200bf-60.jpg","url":"https://www.melon.com/album/detail.htm?albumId=314286"},{"name":"Lovely Sweet Heart","type":"2ND ALBUM · 2007.05.25","meta":"사랑의 인사 · 결혼할까요 · 얼음인형","cover":"https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/3d/5c/cd/3d5ccd4e-facb-5d08-bb32-0fe1d50ed182/8806163340050_cover.jpg/1200x1200bb.jpg","url":"https://www.melon.com/album/detail.htm?albumId=352046"},{"name":"California Dream","type":"2.5 ALBUM · 2008.01.02","meta":"슬픈 발걸음 · 그래도 좋아 · 미워요","cover":"https://image.genie.co.kr/Y/IMAGE/IMG_ALBUM/055/420/850/55420850_1405324372412_1_600x600.JPG","url":"https://www.melon.com/album/detail.htm?albumId=362767"},{"name":"Brilliant Change","type":"3RD ALBUM · 2008.09.26","meta":"Hot Girl · 가니 · 그 사람 (구두 III)","cover":"https://coverartarchive.org/release/dc732f97-ca67-4325-b575-54cebd35a969/front-500","url":"https://www.melon.com/album/detail.htm?albumId=398227"},{"name":"Rebloom","type":"MINI ALBUM · 2009.10.26","meta":"그 놈 목소리 · 눈물의 여왕 · 여성시대","cover":"https://image.bugsm.co.kr/album/images/500/2037/203741.jpg","url":"https://www.melon.com/album/detail.htm?albumId=703853"},{"name":"See You Again","type":"BEST ALBUM · 2011.01.21","meta":"내겐 너무 멋진 그대 · The Last · 사모곡","cover":"https://i.scdn.co/image/ab67616d0000b273190e0c6930ae2521e1c0688a","url":"https://www.melon.com/album/detail.htm?albumId=1150052"},{"name":"그럼에도, 우린","type":"PRE-RELEASE SINGLE · 2026.03.30","meta":"그럼에도, 우린 · 그럼에도, 우린 (Inst.)","cover":"https://www.bntnews.co.kr/data/bnt/image/2026/03/30/bnt202603300083.jpeg","url":"https://www.melon.com/album/detail.htm?albumId=13299661"},{"name":"First, Again","type":"4TH ALBUM · 2026.05.14","meta":"Stay · 봄처럼 그댄 · 그럼에도, 우린","cover":"https://image.bugsm.co.kr/album/images/500/41474/4147431.jpg","url":"https://www.melon.com/album/detail.htm?albumId=13391243&ref=copyurl&snsGate=Y"}];
},
"src/data/history.json":function(module,exports,__require){
module.exports=[["2006","씨야 데뷔 — 세 사람의 이야기가 시작됩니다."],["2007","2집 활동."],["2008","2.5집과 3집으로 활동을 이어갑니다."],["2011","씨야 활동 종료와 긴 공백."],["2020","재결합이 논의되었으나 성사되지 않았습니다."],["2026","원년 세 멤버가 다시 씨야라는 이름으로 팬들 앞에 섭니다."],["2026.03.30","‘그럼에도, 우린’과 함께 새로운 이야기가 시작됩니다."],["2026.05.14","4집 앨범 발매."],["2026.08.29–30","20주년 콘서트 투어 서울 공연."]];
},
"src/data/tarot.json":function(module,exports,__require){
module.exports=[{"n":0,"name":"The Fool","theme":"새로운 시작","song":"그럼에도, 우린","related":["그때가 좋았어","See You Again"],"meaning":"다시 시작하는 용기와 첫걸음","match":"대표곡은 '다시 시작'의 상징, 관련곡은 과거와 현재를 잇는 재회의 정서","detail":"새로운 출발 앞에서 과거의 무게를 잠시 내려놓는 카드입니다. 준비가 완벽하지 않아도 마음이 향하는 쪽으로 한 걸음 내딛는 힘을 뜻합니다.","shadow":"성급함 · 방향 없는 시작 · 과거를 지우려는 조급함","message":"끝났다고 생각했던 이야기도 다시 시작할 수 있습니다. 오늘은 작게라도 먼저 움직여 보세요.","story":"긴 공백 이후 다시 '씨야'라는 이름으로 시작하는 서사와 연결되는 카드.","motif":"새벽빛 · 열린 문 · 길 위의 세 실루엣","keywords":"재시작 · 설렘 · 용기","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":1,"name":"The Magician","theme":"가능성·실현","song":"결혼할까요","related":["여인의 향기","Promise U"],"meaning":"마음속 바람을 현실로 만드는 의지","match":"원하는 미래를 스스로 만들어가는 능력","detail":"내 안에 이미 가진 능력과 자원을 꺼내 실제 결과로 만드는 카드입니다. 가능성을 꿈으로만 두지 않고 행동으로 연결하는 순간을 뜻합니다.","shadow":"과신 · 보여주기식 행동 · 능력을 쓰지 못함","message":"이미 필요한 것은 꽤 많이 갖고 있습니다. 오늘은 생각보다 실행에 힘을 주세요.","story":"노래와 무대라는 도구로 감정을 현실의 작품으로 바꾸는 씨야의 이미지와 연결.","motif":"마이크 · 빛나는 손끝 · 네 가지 상징물","keywords":"실행 · 자신감 · 창조","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":2,"name":"The High Priestess","theme":"숨겨진 마음","song":"얼음인형","related":["그 사람","사랑하는 사람에게"],"meaning":"말하지 못한 감정과 내면의 비밀","match":"겉으로 드러나지 않는 마음을 읽는 카드","detail":"겉으로 드러난 말보다 안쪽의 감정과 직감을 읽는 카드입니다. 표현되지 못한 마음, 조용히 간직한 기억을 상징합니다.","shadow":"감정 억압 · 지나친 추측 · 마음을 닫음","message":"오늘은 남의 답보다 내 마음이 무엇을 말하는지 먼저 들어보세요.","story":"말하지 못한 사랑과 숨겨둔 감정을 노래해온 씨야의 발라드 정서와 연결.","motif":"달 · 얼음 결정 · 봉인된 편지","keywords":"직감 · 침묵 · 내면","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":3,"name":"The Empress","theme":"사랑·포용·풍요","song":"사랑하기 때문에","related":["사랑의 인사","미친 사랑의 노래"],"meaning":"사랑이 주는 따뜻함과 감정의 풍요","match":"사랑의 감정 자체를 넓게 품는 카드","detail":"돌보고 품고 키워내는 사랑의 카드입니다. 관계와 감정이 풍성해지고, 누군가에게 따뜻함을 건네는 힘을 뜻합니다.","shadow":"과보호 · 감정 소모 · 사랑받고 싶은 집착","message":"오늘은 받는 것보다 따뜻함을 먼저 건네보세요.","story":"사랑 그 자체의 풍요로움과 씨야의 부드럽고 따뜻한 정서를 담는 카드.","motif":"만개한 꽃 · 진주빛 천 · 따뜻한 햇살","keywords":"포용 · 풍요 · 애정","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":4,"name":"The Emperor","theme":"버팀·책임·보호","song":"Promise U","related":["순애보","결혼할까요"],"meaning":"흔들려도 지키는 약속과 책임","match":"관계와 마음을 단단하게 지키는 힘","detail":"흔들리는 순간에도 기준과 책임을 지키는 카드입니다. 감정보다 중심을 세우고 약속을 지켜내는 힘을 의미합니다.","shadow":"통제 · 완고함 · 감정을 억누름","message":"오늘 정한 기준 하나는 끝까지 지켜보세요.","story":"오랜 시간 관계와 이름을 지켜내는 '버팀'의 이미지와 연결.","motif":"단단한 의자 · 봉인된 약속 · 정돈된 무대","keywords":"책임 · 안정 · 보호","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":5,"name":"The Hierophant","theme":"약속·인연·헌신","song":"결혼할까요","related":["사랑의 인사","Promise U"],"meaning":"오래 지키고 싶은 약속","match":"공식적인 약속과 오래 이어지는 인연","detail":"오래된 약속, 전통, 함께 공유하는 가치와 인연을 뜻하는 카드입니다. 관계를 더 깊은 약속으로 이어가는 순간과 맞닿아 있습니다.","shadow":"형식에 갇힘 · 타인의 기준 · 의미 없는 약속","message":"오늘은 관계에서 '왜 이 약속이 중요한가'를 떠올려보세요.","story":"팬과 가수, 멤버 사이에 오랫동안 이어진 약속과 인연을 상징.","motif":"두 손 · 서약서 · 진주 장식","keywords":"약속 · 신뢰 · 인연","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":6,"name":"The Lovers","theme":"사랑·선택·관계","song":"사랑의 인사","related":["사랑하기 때문에","미친 사랑의 노래"],"meaning":"사랑하는 마음과 관계의 선택","match":"연애뿐 아니라 사람과 사람 사이의 연결","detail":"사랑뿐 아니라 '무엇을 선택할 것인가'를 묻는 카드입니다. 서로에게 끌리는 마음과 그 관계를 선택하는 책임이 함께 존재합니다.","shadow":"갈등 · 우유부단 · 관계의 불균형","message":"마음을 숨기기보다 내가 진짜 원하는 관계를 솔직히 바라보세요.","story":"씨야의 수많은 사랑 노래와 팬-가수 사이의 연결까지 넓게 해석하는 카드.","motif":"마주 선 두 사람 · 이어진 리본 · 꽃잎","keywords":"사랑 · 선택 · 연결","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":7,"name":"The Chariot","theme":"전진·결단·이동","song":"슬픈 발걸음","related":["구두","미워요"],"meaning":"상처를 안고서도 앞으로 나아가는 발걸음","match":"멈추지 않고 자신의 길을 선택하는 힘","detail":"상처와 미련이 있어도 자신의 방향으로 나아가는 카드입니다. 결단과 추진력, 멈추지 않는 움직임을 뜻합니다.","shadow":"폭주 · 조급한 전진 · 방향 상실","message":"오늘은 생각만 하던 것을 실제 행동 하나로 옮겨보세요.","story":"'발걸음'과 '구두'의 이미지처럼 떠남과 전진을 씨야식으로 표현.","motif":"길 · 높은 구두 · 멀어지는 빛","keywords":"전진 · 결단 · 독립","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":8,"name":"Strength","theme":"인내·감정의 힘","song":"미친 사랑의 노래","related":["그래도 좋아","사랑하기 때문에"],"meaning":"강한 감정을 견디고 품는 힘","match":"사랑을 억누르는 것이 아니라 감당하는 힘","detail":"강함은 감정을 없애는 것이 아니라 다룰 수 있는 힘이라는 카드입니다. 아픔과 사랑을 품고도 무너지지 않는 내면의 용기를 뜻합니다.","shadow":"감정 폭발 · 억지 인내 · 자기 소모","message":"감정을 부정하지 말고 이름 붙여보세요. 그것만으로도 힘이 생깁니다.","story":"격한 사랑의 감정을 견뎌내는 씨야 특유의 애절한 정서와 연결.","motif":"붉은 장미 · 손 · 작은 불꽃","keywords":"용기 · 인내 · 감정 조절","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":9,"name":"The Hermit","theme":"고독·성찰·기억","song":"여인의 향기","related":["구두","슬픈 발걸음"],"meaning":"혼자 남은 시간에 기억을 돌아보는 마음","match":"외로운 시간을 통해 자신을 바라보는 카드","detail":"혼자만의 시간 속에서 답을 찾는 카드입니다. 외로움 자체보다 그 시간을 통해 자신과 기억을 돌아보는 성찰에 가깝습니다.","shadow":"고립 · 지나친 회상 · 세상과 단절","message":"잠깐 조용한 시간을 만들어 마음을 정리해보세요.","story":"떠난 뒤 남은 향기와 흔적처럼, 씨야의 그리움 정서를 상징.","motif":"빈 거리 · 작은 등불 · 희미한 향기","keywords":"고독 · 성찰 · 기억","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":10,"name":"Wheel of Fortune","theme":"순환·운명·귀환","song":"그럼에도, 우린","related":["See You Again","봄처럼 그댄"],"meaning":"돌고 돌아 다시 만나는 운명","match":"씨야의 2006→2026 서사와 특히 강하게 연결","detail":"삶의 흐름이 다시 돌아오는 카드입니다. 예상치 못한 전환, 반복되는 인연, 돌고 돌아 다시 만나는 순간을 뜻합니다.","shadow":"변화에 끌려감 · 같은 실수의 반복 · 운에만 의존","message":"변화가 찾아왔다면 과거의 경험을 이번에는 다르게 써보세요.","story":"2006에서 2026으로 이어지는 씨야의 긴 순환과 귀환 서사를 대표.","motif":"원형 필름 · 시계 · 2006↔2026","keywords":"운명 · 전환 · 귀환","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":11,"name":"Justice","theme":"진실·선택·결과","song":"미워요","related":["사랑의 인사","그 사람"],"meaning":"감정과 현실을 직시하고 내려놓는 선택","match":"사랑의 결과를 받아들이는 카드","detail":"감정과 사실을 분리해 공정하게 바라보는 카드입니다. 선택에는 결과가 따르며, 자신에게도 솔직해야 한다는 메시지를 담습니다.","shadow":"자기합리화 · 편견 · 책임 회피","message":"오늘 결정할 일이 있다면 감정과 사실을 따로 적어보세요.","story":"사랑의 끝에서 상대를 놓아주거나 결과를 받아들이는 씨야의 이별 정서와 연결.","motif":"저울 · 편지 · 거울","keywords":"진실 · 균형 · 책임","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":12,"name":"The Hanged Man","theme":"기다림·멈춤·관점 전환","song":"그래도 좋아","related":["봄처럼 그댄","여전히"],"meaning":"움직이지 못하는 시간 속에서 다른 시선으로 바라보기","match":"기다림 자체가 의미를 갖는 카드","detail":"멈춤은 실패가 아니라 다른 시선을 얻기 위한 시간일 수 있다는 카드입니다. 기다림과 희생, 관점 전환을 뜻합니다.","shadow":"무기력 · 의미 없는 희생 · 끝없는 기다림","message":"당장 답을 내리지 않아도 괜찮습니다. 시선을 한 번 바꿔보세요.","story":"오랜 기다림과 멈춰 있던 시간, 재결합을 기다린 팬의 감정과도 연결.","motif":"멈춘 시계 · 거꾸로 놓인 사진 · 빗방울","keywords":"기다림 · 정지 · 관점","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":13,"name":"Death","theme":"끝·이별·변화","song":"구두","related":["슬픈 발걸음","미워요","그 사람"],"meaning":"한 시대의 끝과 그 뒤에 남은 변화","match":"끝났지만 기억까지 사라지지는 않는다는 의미","detail":"무언가를 완전히 끝내야 새로운 변화가 들어올 수 있음을 뜻합니다. 죽음 자체가 아니라 종결과 변환의 카드입니다.","shadow":"끝을 인정하지 못함 · 과거에 매임 · 변화 거부","message":"끝난 것을 붙잡기보다 그 경험이 나를 어떻게 바꿨는지 바라보세요.","story":"'구두'가 가진 이별의 상징성과 활동 종료 후 긴 공백이라는 서사에 맞닿는 카드.","motif":"빈 구두 · 밤길 · 떨어지는 꽃잎","keywords":"종결 · 변화 · 이별","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":14,"name":"Temperance","theme":"회복·조화·재생","song":"봄처럼 그댄","related":["그럼에도, 우린","See You Again"],"meaning":"서로 다른 시간을 지나 다시 맞춰가는 마음","match":"상처 이후 균형을 되찾는 과정","detail":"서로 다른 감정과 시간을 천천히 섞어 균형을 만드는 카드입니다. 치유, 조율, 관계 회복을 뜻합니다.","shadow":"균형 깨짐 · 성급한 화해 · 감정의 과잉","message":"오늘은 극단적인 선택보다 중간 지점을 찾아보세요.","story":"오랜 시간을 지나 다시 호흡을 맞추는 재회의 이미지와 연결.","motif":"두 잔 사이의 물 · 봄꽃 · 세 줄기 빛","keywords":"조화 · 회복 · 재생","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":15,"name":"The Devil","theme":"미련·집착·욕망","song":"미친 사랑의 노래","related":["구두","사랑의 인사"],"meaning":"잊으려 해도 놓지 못하는 감정","match":"사랑이 집착으로 변하는 순간까지 포함","detail":"강한 끌림과 미련, 끊기 어려운 감정의 연결을 뜻합니다. 무엇이 나를 붙잡고 있는지 바라보게 하는 카드입니다.","shadow":"집착 · 의존 · 반복되는 상처","message":"놓지 못하는 것이 사랑인지 습관인지 한 번 구분해보세요.","story":"잊으려 해도 다시 찾게 되는 씨야의 애절한 사랑 노래 정서를 응축.","motif":"붉은 실 · 거울 · 어두운 무대","keywords":"집착 · 유혹 · 미련","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":16,"name":"The Tower","theme":"붕괴·충격·예상 밖의 변화","song":"흩어지는 중","related":["구두","미워요"],"meaning":"붙잡고 있던 것이 한순간에 무너지는 경험","match":"관계의 붕괴와 예기치 못한 이별","detail":"내가 믿었던 구조가 갑자기 무너지는 충격을 뜻합니다. 아프지만 거짓된 안정에서 벗어나게 하는 변화이기도 합니다.","shadow":"붕괴에 대한 공포 · 충격에 머무름 · 회복 거부","message":"계획이 무너졌다면 '무엇을 새로 세울 수 있는가'를 생각해보세요.","story":"관계의 붕괴와 재결합이 무산되었던 시간처럼 예상 밖의 상실을 상징.","motif":"금 간 유리 · 흩어진 사진 · 번개","keywords":"붕괴 · 충격 · 각성","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":17,"name":"The Star","theme":"희망·치유·기다림","song":"봄처럼 그댄","related":["그럼에도, 우린","See You Again"],"meaning":"긴 기다림 끝에 다시 찾아온 빛","match":"씨야 재결합 서사의 희망을 상징하는 핵심 카드","detail":"긴 어둠 이후 다시 믿을 수 있게 되는 희망의 카드입니다. 치유와 회복, 미래에 대한 조용한 확신을 뜻합니다.","shadow":"희망 상실 · 과도한 기대 · 회복을 서두름","message":"아직 끝나지 않은 것이 있다면 오늘 하루만 더 믿어보세요.","story":"'봄처럼 그댄'과 오랜 기다림 끝에 다시 찾아온 씨야의 봄을 대표하는 핵심 카드.","motif":"별빛 · 연분홍 봄꽃 · 오래된 사진","keywords":"희망 · 치유 · 재회","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":18,"name":"The Moon","theme":"불안·그리움·혼란","song":"그 사람","related":["여전히","얼음인형"],"meaning":"확실하지 않은 마음과 깊어지는 그리움","match":"보이는 것과 실제 마음 사이의 간극","detail":"보이지 않는 것 때문에 마음이 흔들리는 카드입니다. 불안, 그리움, 착각과 직감이 한꺼번에 섞여 있는 상태를 뜻합니다.","shadow":"오해 · 불안 증폭 · 현실 회피","message":"확인되지 않은 생각을 사실처럼 단정하지 마세요.","story":"그리움과 불확실한 관계를 노래해온 씨야의 어두운 정서와 연결.","motif":"달 · 안개 · 물 위의 구두","keywords":"불안 · 그리움 · 직감","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":19,"name":"The Sun","theme":"기쁨·활력·행복","song":"그래도 좋아","related":["여성시대","결혼할까요"],"meaning":"상처가 있어도 지금의 행복을 온전히 즐기는 마음","match":"밝고 에너지 넘치는 씨야의 순간","detail":"숨김없는 기쁨과 생명력, 함께 웃는 순간의 행복을 뜻합니다. 결과보다 지금의 빛을 온전히 누리는 카드입니다.","shadow":"과한 낙관 · 들뜸 · 타인의 감정 무시","message":"오늘 즐거운 순간이 있다면 이유를 따지지 말고 충분히 누려보세요.","story":"밝은 무대와 함께 노래하는 세 사람, 팬들과 공유하는 기쁨을 상징.","motif":"햇빛 · 무대 조명 · 진주빛 반짝임","keywords":"기쁨 · 활력 · 성공","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":20,"name":"Judgement","theme":"재생·부름·두 번째 기회","song":"그럼에도, 우린","related":["봄처럼 그댄","See You Again"],"meaning":"끝난 줄 알았던 이야기가 다시 시작되는 순간","match":"2026 재결합을 가장 직접적으로 상징하는 카드","detail":"과거를 돌아본 뒤 다시 부름을 받고 일어서는 카드입니다. 재생, 두 번째 기회, '다시 해야 할 일'을 뜻합니다.","shadow":"과거에 대한 죄책감 · 기회를 외면함 · 결단 회피","message":"예전에 포기했던 것 중 아직 마음에 남아 있는 하나를 다시 바라보세요.","story":"'그럼에도, 우린'과 2026년 재결합 서사를 가장 직접적으로 담는 핵심 카드.","motif":"새벽빛 · 울리는 종 · 세 사람의 실루엣","keywords":"재생 · 소명 · 두 번째 기회","lyric":"추후 실제 가사·출처 검증 후 입력"},{"n":21,"name":"The World","theme":"완성·귀환·다음 장","song":"The Last","related":["그럼에도, 우린","봄처럼 그댄"],"meaning":"하나의 긴 이야기를 완성하고 다음 장으로 넘어가는 순간","match":"20년의 시간을 하나의 원으로 묶는 마지막 카드","detail":"하나의 사이클이 완성되고 그 경험을 품은 채 다음 단계로 넘어가는 카드입니다. 끝과 시작이 연결되는 완성을 의미합니다.","shadow":"마무리 미룸 · 성취를 인정하지 못함 · 다음 단계 두려움","message":"오늘 끝낼 수 있는 작은 목표 하나를 완성해보세요.","story":"씨야의 20년을 하나의 원으로 묶고, '다시 만남' 이후의 다음 장을 여는 마지막 카드.","motif":"원형 화환 · 열린 무대 · 진주빛 테두리","keywords":"완성 · 통합 · 다음 장","lyric":"추후 실제 가사·출처 검증 후 입력"}];
},
"src/data/today-songs.json":function(module,exports,__require){
module.exports=[{"song":"여인의 향기","album":"The First Mind · 2006","url":"https://www.melon.com/album/detail.htm?albumId=314286","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["longing"]},{"song":"구두","album":"The First Mind · 2006","url":"https://www.melon.com/album/detail.htm?albumId=314286","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["breakup"]},{"song":"사랑하기 때문에 (feat. SG 워너비)","album":"The First Mind · 2006","url":"https://www.melon.com/album/detail.htm?albumId=314286","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["love"]},{"song":"접시꽃","album":"The First Mind · 2006","url":"https://www.melon.com/album/detail.htm?albumId=314286","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["comfort"]},{"song":"Promise U","album":"The First Mind · 2006","url":"https://www.melon.com/album/detail.htm?albumId=314286","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["love","connection"]},{"song":"처음부터 또다시","album":"The First Mind · 2006","url":"https://www.melon.com/album/detail.htm?albumId=314286","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["start"]},{"song":"유죄","album":"The First Mind · 2006","url":"https://www.melon.com/album/detail.htm?albumId=314286","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["reflection"]},{"song":"이별해보기","album":"The First Mind · 2006","url":"https://www.melon.com/album/detail.htm?albumId=314286","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["breakup"]},{"song":"Tearsandfears","album":"The First Mind · 2006","url":"https://www.melon.com/album/detail.htm?albumId=314286","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["reflection"]},{"song":"사랑했다면","album":"The First Mind · 2006","url":"https://www.melon.com/album/detail.htm?albumId=314286","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["breakup"]},{"song":"그냥","album":"The First Mind · 2006","url":"https://www.melon.com/album/detail.htm?albumId=314286","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["reflection"]},{"song":"내 잘못입니다","album":"The First Mind · 2006","url":"https://www.melon.com/album/detail.htm?albumId=314286","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["reflection"]},{"song":"사랑의 인사","album":"Lovely Sweet Heart · 2007","url":"https://www.melon.com/album/detail.htm?albumId=352046","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["love","connection"]},{"song":"결혼할까요","album":"Lovely Sweet Heart · 2007","url":"https://www.melon.com/album/detail.htm?albumId=352046","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["love","connection"]},{"song":"너는 내 남자","album":"Lovely Sweet Heart · 2007","url":"https://www.melon.com/album/detail.htm?albumId=352046","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["love"]},{"song":"Dirty Dancing","album":"Lovely Sweet Heart · 2007","url":"https://www.melon.com/album/detail.htm?albumId=352046","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["energy"]},{"song":"어떻게 널 잊겠니","album":"Lovely Sweet Heart · 2007","url":"https://www.melon.com/album/detail.htm?albumId=352046","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["breakup"]},{"song":"사랑아","album":"Lovely Sweet Heart · 2007","url":"https://www.melon.com/album/detail.htm?albumId=352046","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["love"]},{"song":"그 사람이 나를 사랑해요","album":"Lovely Sweet Heart · 2007","url":"https://www.melon.com/album/detail.htm?albumId=352046","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["love","connection"]},{"song":"Summer Dream","album":"Lovely Sweet Heart · 2007","url":"https://www.melon.com/album/detail.htm?albumId=352046","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["love"]},{"song":"사랑이 간다","album":"Lovely Sweet Heart · 2007","url":"https://www.melon.com/album/detail.htm?albumId=352046","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["breakup"]},{"song":"감동을 주세요","album":"Lovely Sweet Heart · 2007","url":"https://www.melon.com/album/detail.htm?albumId=352046","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["love","connection"]},{"song":"얼음인형","album":"Lovely Sweet Heart · 2007","url":"https://www.melon.com/album/detail.htm?albumId=352046","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["longing"]},{"song":"순애보","album":"Lovely Sweet Heart · 2007","url":"https://www.melon.com/album/detail.htm?albumId=352046","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["love"]},{"song":"남","album":"Lovely Sweet Heart · 2007","url":"https://www.melon.com/album/detail.htm?albumId=352046","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["reflection"]},{"song":"슬픈 발걸음","album":"California Dream · 2008","url":"https://www.melon.com/album/detail.htm?albumId=362767","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["breakup"]},{"song":"그래도 좋아","album":"California Dream · 2008","url":"https://www.melon.com/album/detail.htm?albumId=362767","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["comfort"]},{"song":"Classic","album":"California Dream · 2008","url":"https://www.melon.com/album/detail.htm?albumId=362767","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["longing"]},{"song":"연가","album":"California Dream · 2008","url":"https://www.melon.com/album/detail.htm?albumId=362767","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["breakup"]},{"song":"미워요","album":"California Dream · 2008","url":"https://www.melon.com/album/detail.htm?albumId=362767","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["breakup"]},{"song":"요즘 나는","album":"California Dream · 2008","url":"https://www.melon.com/album/detail.htm?albumId=362767","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["longing"]},{"song":"깊은 밤을 날아서","album":"California Dream · 2008","url":"https://www.melon.com/album/detail.htm?albumId=362767","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["comfort"]},{"song":"처음 그 자리에","album":"California Dream · 2008","url":"https://www.melon.com/album/detail.htm?albumId=362767","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["comfort"]},{"song":"미친 사랑의 노래","album":"California Dream · 2008","url":"https://www.melon.com/album/detail.htm?albumId=362767","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["longing"]},{"song":"The Day","album":"California Dream · 2008","url":"https://www.melon.com/album/detail.htm?albumId=362767","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["longing"]},{"song":"정","album":"California Dream · 2008","url":"https://www.melon.com/album/detail.htm?albumId=362767","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["longing"]},{"song":"가니 (feat. SG워너비 - 김용준, 황정음, Mario)","album":"Brilliant Change · 2008","url":"https://www.melon.com/album/detail.htm?albumId=398227","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["energy"]},{"song":"Hot Girl","album":"Brilliant Change · 2008","url":"https://www.melon.com/album/detail.htm?albumId=398227","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["energy"]},{"song":"Turn It Up","album":"Brilliant Change · 2008","url":"https://www.melon.com/album/detail.htm?albumId=398227","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["energy"]},{"song":"집으로 돌아오는 길 (feat. SG워너비 - 김진호)","album":"Brilliant Change · 2008","url":"https://www.melon.com/album/detail.htm?albumId=398227","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["longing"]},{"song":"내가 울더라도","album":"Brilliant Change · 2008","url":"https://www.melon.com/album/detail.htm?albumId=398227","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["longing"]},{"song":"덩그러니","album":"Brilliant Change · 2008","url":"https://www.melon.com/album/detail.htm?albumId=398227","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["longing"]},{"song":"사모곡","album":"Brilliant Change · 2008","url":"https://www.melon.com/album/detail.htm?albumId=398227","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["longing"]},{"song":"I Wish","album":"Brilliant Change · 2008","url":"https://www.melon.com/album/detail.htm?albumId=398227","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["longing"]},{"song":"남자는 그래요","album":"Brilliant Change · 2008","url":"https://www.melon.com/album/detail.htm?albumId=398227","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["reflection"]},{"song":"그 사람 (구두 Ⅲ)","album":"Brilliant Change · 2008","url":"https://www.melon.com/album/detail.htm?albumId=398227","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["breakup"]},{"song":"솜사탕","album":"Brilliant Change · 2008","url":"https://www.melon.com/album/detail.htm?albumId=398227","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["love"]},{"song":"나 없이도","album":"Brilliant Change · 2008","url":"https://www.melon.com/album/detail.htm?albumId=398227","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["breakup"]},{"song":"Loving You","album":"Brilliant Change · 2008","url":"https://www.melon.com/album/detail.htm?albumId=398227","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["love"]},{"song":"그 놈 목소리","album":"Rebloom · 2009","url":"https://www.melon.com/album/detail.htm?albumId=703853","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["reflection"]},{"song":"앗차!","album":"Rebloom · 2009","url":"https://www.melon.com/album/detail.htm?albumId=703853","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["energy"]},{"song":"눈물의 여왕","album":"Rebloom · 2009","url":"https://www.melon.com/album/detail.htm?albumId=703853","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["breakup"]},{"song":"바람핀다 믿었니","album":"Rebloom · 2009","url":"https://www.melon.com/album/detail.htm?albumId=703853","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["breakup","reflection"]},{"song":"T-Gana (티가나)","album":"Rebloom · 2009","url":"https://www.melon.com/album/detail.htm?albumId=703853","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["energy"]},{"song":"내겐 너무 멋진 그대","album":"See You Again · 2011","url":"https://www.melon.com/album/detail.htm?albumId=1150052","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["start"]},{"song":"The Last","album":"See You Again · 2011","url":"https://www.melon.com/album/detail.htm?albumId=1150052","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["breakup","reflection"]},{"song":"Stay","album":"First, Again · 2026","url":"https://www.melon.com/album/detail.htm?albumId=13391243","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["start","energy"]},{"song":"계절은 돌고 돌아","album":"First, Again · 2026","url":"https://www.melon.com/album/detail.htm?albumId=13391243","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["start","comfort"]},{"song":"봄처럼 그댄","album":"First, Again · 2026","url":"https://www.melon.com/album/detail.htm?albumId=13391243","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["start","connection"]},{"song":"I Believe","album":"First, Again · 2026","url":"https://www.melon.com/album/detail.htm?albumId=13391243","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["start","comfort"]},{"song":"그럼에도, 우린","album":"First, Again · 2026","url":"https://www.melon.com/album/detail.htm?albumId=13391243","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["start","connection"]},{"song":"안돼요","album":"First, Again · 2026","url":"https://www.melon.com/album/detail.htm?albumId=13391243","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["breakup"]},{"song":"잔향","album":"First, Again · 2026","url":"https://www.melon.com/album/detail.htm?albumId=13391243","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["comfort","reflection"]},{"song":"끝내 꺾이지 않는 것","album":"First, Again · 2026","url":"https://www.melon.com/album/detail.htm?albumId=13391243","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["start","comfort"]},{"song":"우리 Live Ver.","album":"First, Again · 2026","url":"https://www.melon.com/album/detail.htm?albumId=13391243","linkLabel":"Melon 앨범에서 듣기","scope":"SEEYA","moods":["start","comfort","connection"]},{"song":"바보","album":"All Star 2집 Vol.4 · 2008","url":"https://music.bugs.co.kr/album/151202","linkLabel":"Bugs에서 듣기","scope":"PROJECT","moods":["love"]},{"song":"Blue Moon","album":"Color Pink · 2008","url":"https://music.bugs.co.kr/album/155708","linkLabel":"Bugs에서 듣기","scope":"PROJECT","moods":["love","connection"]},{"song":"여성시대","album":"여성시대 / 영원한 사랑 · 2009","url":"https://music.bugs.co.kr/album/183422","linkLabel":"Bugs에서 듣기","scope":"PROJECT","moods":["energy"]},{"song":"영원한 사랑","album":"여성시대 / 영원한 사랑 · 2009","url":"https://music.bugs.co.kr/album/183422","linkLabel":"Bugs에서 듣기","scope":"PROJECT","moods":["energy","connection"]},{"song":"원더우먼","album":"원더우먼 · 2010","url":"https://music.bugs.co.kr/album/214161","linkLabel":"Bugs에서 듣기","scope":"PROJECT","moods":["energy","connection"]},{"song":"가슴이 뭉클","album":"개인의 취향 OST Part.2 · 2010","url":"https://music.bugs.co.kr/album/220428","linkLabel":"Bugs에서 듣기","scope":"PROJECT","moods":["comfort"]},{"song":"미쳤나봐","album":"안영민 Baby Brown · 2010","url":"https://music.bugs.co.kr/album/236654","linkLabel":"Bugs에서 듣기","scope":"PROJECT","moods":["breakup"]},{"song":"이별이 오지 못하게","album":"TWENTYth Urban · 2010","url":"https://music.bugs.co.kr/album/240729","linkLabel":"Bugs에서 듣기","scope":"PROJECT","moods":["breakup"]},{"song":"다 컸잖아","album":"씨야 그리고 다비치 · 2010","url":"https://music.bugs.co.kr/album/241289","linkLabel":"Bugs에서 듣기","scope":"PROJECT","moods":["breakup","connection"]},{"song":"시차 (With 다비치, 블랙펄)","album":"숙명 OST · 2008","url":"https://music.bugs.co.kr/album/101865","linkLabel":"Bugs에서 듣기","scope":"PROJECT","moods":["longing","reflection"]},{"song":"용기를 주세요","album":"쿵야 어드벤처 OST · 2007","url":"https://music.bugs.co.kr/album/8031630","linkLabel":"Bugs에서 듣기","scope":"PROJECT","moods":["start","energy"]},{"song":"우리 사랑 그런 거 해요 Part.1","album":"남규리 Solo Single · 2026","url":"https://www.melon.com/album/detail.htm?albumId=14521264","linkLabel":"Melon에서 듣기","scope":"SOLO","moods":["love"]},{"song":"우리 사랑 그런 거 해요 Part.2 (feat. KoN)","album":"남규리 Solo Single · 2026","url":"https://www.melon.com/album/detail.htm?albumId=14521264","linkLabel":"Melon에서 듣기","scope":"SOLO","moods":["energy"]},{"song":"노래","album":"김연지 Solo Single · 2026","url":"https://www.melon.com/album/detail.htm?albumId=14493829","linkLabel":"Melon에서 듣기","scope":"SOLO","moods":["energy","comfort"]},{"song":"빛의 반대편에서","album":"이보람 Solo Single · 2026","url":"https://www.melon.com/album/detail.htm?albumId=14335999","linkLabel":"Melon에서 듣기","scope":"SOLO","moods":["start","comfort"]}];
},
"src/data/today-moods.json":function(module,exports,__require){
module.exports={"start":{"title":"다시 움직이기 좋은 날","text":"완벽한 준비보다 작은 시작 하나가 더 힘이 되는 날이에요. 멈춰 있던 일에 아주 작게라도 손을 대보세요.","keywords":["시작","전진","가능성"],"message":"오늘은 지나간 장면보다 다음 장면에 마음을 두어도 좋아요.","detail":"새로운 시작은 거창할 필요가 없습니다. 다시 움직이기 시작했다는 사실 자체가 오늘의 의미가 될 수 있어요."},"love":{"title":"마음을 표현하기 좋은 날","text":"좋아하는 사람과 좋아하는 것을 조금 더 솔직하게 표현해도 좋은 하루예요. 따뜻한 말 한마디가 오래 남을 수 있어요.","keywords":["애정","표현","설렘"],"message":"마음이 향하는 곳을 너무 오래 숨기지 않아도 괜찮아요.","detail":"오늘은 관계의 정답보다 진심을 전하는 방식에 집중해보세요. 작은 표현이 생각보다 큰 온기를 만들 수 있습니다."},"energy":{"title":"분위기를 바꾸기 좋은 날","text":"평소보다 한 박자 빠르게 움직여보세요. 밝은 음악과 가벼운 행동 하나가 하루 전체의 흐름을 바꿀 수 있어요.","keywords":["활력","자신감","기분전환"],"message":"오늘은 고민보다 리듬을 먼저 타도 좋은 날입니다.","detail":"기분이 가라앉아 있다면 억지로 답을 찾기보다 몸을 움직여보세요. 에너지가 생각을 따라오게 해도 괜찮습니다."},"comfort":{"title":"스스로에게 조금 다정해도 되는 날","text":"오늘만큼은 잘한 것보다 버틴 것을 먼저 알아주세요. 쉬어가는 시간도 앞으로 나아가는 과정의 일부예요.","keywords":["위로","회복","여유"],"message":"조금 느려져도 괜찮아요. 오늘 필요한 건 속도보다 회복일 수 있습니다.","detail":"모든 일을 한 번에 해결하지 않아도 됩니다. 마음이 따라올 시간을 주는 것도 충분히 좋은 선택이에요."},"longing":{"title":"오래된 기억이 문득 떠오르는 날","text":"예전의 사람이나 장면이 생각날 수 있어요. 그리움을 밀어내기보다 잠깐 꺼내보고 다시 잘 넣어두는 것도 괜찮습니다.","keywords":["기억","그리움","추억"],"message":"떠오른 기억을 굳이 지우지 않아도 괜찮아요. 오늘은 잠시 함께 걸어보세요.","detail":"과거를 돌아보는 것이 반드시 뒤로 가는 것은 아닙니다. 지금의 내가 얼마나 달라졌는지 확인하는 시간이 될 수도 있어요."},"breakup":{"title":"놓아줄 것은 조금씩 놓아도 되는 날","text":"계속 마음을 잡아끄는 것이 있다면 오늘은 거리를 조금 두어보세요. 정리한다는 건 잊는 것과는 다른 일이에요.","keywords":["정리","이별","전환"],"message":"끝난 장면을 인정하는 순간 다음 장면이 보이기 시작할 수 있어요.","detail":"아쉬움이 남는다고 해서 잘못된 선택은 아닙니다. 오늘은 무엇을 더 붙잡을지보다 무엇을 내려놓을지 생각해보세요."},"reflection":{"title":"내 마음을 천천히 읽어보기 좋은 날","text":"밖의 소리보다 내 안의 생각이 더 크게 들릴 수 있는 하루예요. 결론을 서두르지 말고 감정의 이름부터 찾아보세요.","keywords":["성찰","마음","균형"],"message":"답을 바로 내리지 않아도 괜찮아요. 먼저 내가 무엇을 느끼는지 확인해보세요.","detail":"복잡한 감정은 빠르게 정리할수록 정확해지는 것이 아닙니다. 오늘은 판단보다 관찰에 조금 더 시간을 써보세요."},"connection":{"title":"함께일 때 힘이 커지는 날","text":"혼자 해결하려 하기보다 가까운 사람에게 먼저 말을 걸어보세요. 생각보다 쉽게 마음의 거리가 가까워질 수 있어요.","keywords":["인연","함께","신뢰"],"message":"오늘의 좋은 순간은 누군가와 나눌 때 더 오래 남을 수 있어요.","detail":"오래 이어지는 관계는 거창한 약속보다 작은 안부에서 시작됩니다. 오늘 떠오르는 사람이 있다면 먼저 연락해보세요."}};
},
"src/data/fanchant.json":function(module,exports,__require){
module.exports=[{"title":"남규리 · 첫눈이 뭐길래","image":"images/fanchant/gyuri-first-snow.jpg","source":"https://gall.dcinside.com/board/view/?id=seeya&no=261851","version":"2026-12-10"},{"title":"Hot Girl","image":"images/fanchant/hot-girl.png"},{"title":"Stay","image":"images/fanchant/stay.png"},{"title":"결혼할까요","image":"images/fanchant/marry-me.png"},{"title":"그 놈 목소리","image":"images/fanchant/that-guys-voice.png"},{"title":"그 사람 (구두 III)","image":"images/fanchant/that-person-shoes-iii.png"},{"title":"그래도 좋아","image":"images/fanchant/still-like-you.png"},{"title":"내겐 너무 멋진 그대","image":"images/fanchant/wonderful-you.png"},{"title":"미워요","image":"images/fanchant/hate-you.png"},{"title":"미친 사랑의 노래","image":"images/fanchant/crazy-love-song.png"},{"title":"봄처럼 그댄","image":"images/fanchant/spring-like-you.png"},{"title":"사랑의 인사","image":"images/fanchant/love-greeting.png"},{"title":"얼음 인형","image":"images/fanchant/ice-doll.png"}];
},
"src/data/archive-types.json":function(module,exports,__require){
module.exports={"all":"전체","album":"앨범·음원","music-show":"음악방송·무대","concert":"공연","video":"영상","milestone":"주요 기록","event":"행사","variety":"예능","radio":"라디오","interview":"인터뷰","news":"기사","official":"공식","etc":"기타"};
},
"src/shared/worldcup-presentation.js":function(module,exports,__require){
'use strict';
function memberCounts(rows){return ['남규리','김연지','이보람'].map(member=>({member,count:rows.filter(r=>r.members?.includes(member)||String(r.artist||'').includes(member)).length}));}
function descriptionLines(data){const notes={
 group:['씨야 앨범 수록곡과 OST·협업곡을 담았습니다.','솔로 발매곡과 반주곡은 제외했습니다.'],
 solo:['멤버들의 솔로곡·OST·정식 리메이크·공개 자작곡을 담았습니다.','같은 곡은 한 번만 포함했습니다.'],
 mv:['씨야 뮤직비디오를 담았습니다.','Stay는 연출이 다른 두 버전을 포함합니다.','일부 과거 영상은 팬 업로드입니다.'],
 film:['드라마·영화·연극의 배역을 담았습니다.','특별출연을 포함하며, 가명은 같은 배역으로 묶었습니다.'],
 album4:['4집 보컬곡 9곡이 모두 참여합니다.','반주곡은 제외하며, 8번의 선택으로 우승곡을 정합니다.'],
 covers:['방송 공식 채널의 커버 무대와 듀엣·합동 무대를 담았습니다.','같은 멤버의 같은 곡은 한 번만 포함했습니다.'],
 'covers-all':['방송·공식 채널·라이브·짧은 커버 챌린지를 담았습니다.','같은 멤버의 같은 곡은 한 번만 포함했습니다.']
};return [...(notes[data.id]||String(data.scopeNote||'').split(/(?<=[.!?])\s+|\n/).filter(Boolean)),'새 게임의 후보와 대진은 무작위입니다.',...(data.rounds.includes('all')?['전체 참가는 모든 후보가 참여하며, 필요한 부전승은 무작위로 정합니다.']:[])];}
function isCover(c){return ['covers','covers-all'].includes(c?.id);}
function scopeLabel(c){return c.id==='covers'?'방송 무대만':'전체';}
function title(c,includeScope=false){return isCover(c)?'씨야 커버곡 월드컵'+(includeScope?' · '+scopeLabel(c):''):c.title;}
function hubCollections(list){return list.filter(c=>c.id!=='covers'||!list.some(x=>x.id==='covers-all'));}
module.exports={memberCounts,descriptionLines,isCover,scopeLabel,title,hubCollections};

},
"src/client/worldcup-stats.js":function(module,exports,__require){
'use strict';
function create(config,{fetch:request=(...args)=>window.fetch(...args),storage=localStorage,uuid=()=>crypto.randomUUID(),now=()=>Date.now(),sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
 const environment=config?.environment||'test',endpoint=config?.endpoint||'',enabled=/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint);
 const key='seeya-worldcup-'+environment+'-outbox-v1';let inflight=new Map();
 function read(){try{const a=JSON.parse(storage.getItem(key)||'[]');return Array.isArray(a)?a.map(r=>r.status==='sending'&&!inflight.has(r.id)?{...r,status:'pending',message:'이전 등록 결과를 다시 확인합니다.'}:r):[];}catch{return [];}}
 function write(rows){storage.setItem(key,JSON.stringify(rows));}
 function client(){const k='seeya-worldcup-anonymous-v1';let value=storage.getItem(k);if(!/^[\w-]{8,100}$/.test(value||'')){value=uuid();storage.setItem(k,value);}return value;}
 async function call(q){if(!enabled)throw Object.assign(Error('전체 통계 연결을 준비 중이에요.'),{code:'UNCONFIGURED'});const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),Math.min(Math.max(config.timeoutMs||35000,35000),45000));
  try{const response=await request(endpoint,{method:'POST',credentials:'omit',redirect:'follow',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({...q,environment}),signal:controller.signal});if(!response.ok||response.type==='opaque')throw Error('서버 응답을 확인하지 못했어요.');const d=await response.json();if(!d.ok)throw Object.assign(Error(d.message||'통계 요청을 처리하지 못했어요.'),{code:d.code||'SERVER'});if(d.environment!==environment)throw Object.assign(Error('통계 서버 연결 설정이 서로 달라요.'),{code:'ENVIRONMENT'});return d;
  }catch(e){if(e.name==='AbortError')throw Object.assign(Error('응답이 늦어 결과 확인을 기다리고 있어요.'),{code:'NETWORK'});throw e;}finally{clearTimeout(timer);}
 }
 function scope(c,size){return {collection:c.id,version:c.version,size};}
 async function start(c,size,requestId,nickname){return call({action:'start',...scope(c,size),client:client(),requestId,nickname});}
 function queue(c,game,winner){if(!game.remote||game.remote.environment!==environment)return null;const id=game.id,all=read(),old=all.find(r=>r.id===id);if(old)return old;if(all.filter(r=>!['saved','excluded','expired','rejected'].includes(r.status)).length>=20)throw Error('등록 대기 결과가 20개예요. 먼저 대기 결과를 다시 등록해 주세요.');
  const row={id,...scope(c,game.full?'all':game.size),token:game.remote.token,picks:game.picks,winner,expires:game.remote.expires,status:'pending',attempts:0,nextTry:0};write([...all.filter(r=>!['saved','excluded','expired','rejected'].includes(r.status)).slice(-19),...all.filter(r=>['saved','excluded','expired','rejected'].includes(r.status)).slice(-80),row]);return row;
 }
 function update(id,patch){const all=read(),r=all.find(r=>r.id===id);if(r){Object.assign(r,patch);write(all);}return r;}
 function get(id){return read().find(r=>r.id===id);}
 async function submit(id,manual=false){if(inflight.has(id))return inflight.get(id);const row=get(id);if(!row||['saved','excluded','expired','rejected'].includes(row.status))return row;if(!manual&&(row.attempts>=3||row.nextTry>now()))return row;
  // Even after local expiry one explicit retry may recover a receipt saved before a lost response.
  const task=(async()=>{update(id,{status:'sending',attempts:row.attempts+1,nextTry:now()+Math.min(60000*2**row.attempts,900000)});try{const d=await call({action:'finish',...row});if(d.id!==row.id||d.winner!==row.winner||typeof d.already!=='boolean'||typeof d.excluded!=='boolean'||!Number.isFinite(Date.parse(d.acceptedAt)))throw Error('저장 확인 응답이 올바르지 않아 다시 확인해야 해요.');return update(id,{status:d.excluded?'excluded':'saved',already:d.already,acceptedAt:d.acceptedAt,message:''});}catch(e){const terminal=['EXPIRED','TOKEN','PATH','CONFLICT','INCOMPLETE','VERSION','ENVIRONMENT','SESSION'].includes(e.code);return update(id,{status:terminal?(e.code==='EXPIRED'?'expired':'rejected'):'pending',message:e.message,code:e.code||'NETWORK'});}})();inflight.set(id,task);try{return await task;}finally{inflight.delete(id);}
 }
 const autoRuns=new Map();
 async function submitAuto(id,onChange=()=>{},manual=false){
  if(autoRuns.has(id))return autoRuns.get(id);
  const task=(async()=>{let r=get(id);if(!r||(!manual&&r.attempts>=3))return r;
   for(let i=0;i<3;i++){const request=submit(id,true);onChange(get(id));r=await request;onChange(r);if(!r||r.status!=='pending')return r;
    if(['PAUSED','RATE_LIMIT'].includes(r.code))return r;
    if(i<2)await sleep(r.code==='TOO_FAST'?15000:(i+1)*2500);
   }return r;
  })();autoRuns.set(id,task);try{return await task;}finally{autoRuns.delete(id);}
 }
 return {enabled,environment,call,start,queue,get,submit,submitAuto,pending:()=>read().filter(r=>!['saved','excluded','expired','rejected'].includes(r.status)),ranks:(c,size)=>call({action:'ranks',...scope(c,size)})};
}
module.exports={create};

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
function text(x,max=200){if(typeof x!=='string'||x.length>max)throw Error('글자 수나 입력 형식이 맞지 않아요.');return x.trim();}
function date(value){
 if(value==='')return '';
 if(typeof value!=='string'||!/^\d{4}(-\d{2}){0,2}$/.test(value))throw Error('날짜 형식을 확인해 주세요.');
 const [y,m,d]=value.split('-').map(Number);if(y<1900||y>2100||m!==undefined&&(m<1||m>12)||d!==undefined&&(d<1||d>new Date(Date.UTC(y,m,0)).getUTCDate()))throw Error('실제 존재하는 날짜를 입력해 주세요.');return value;
}
const precision=d=>['none','year','month','day'][d?d.split('-').length:0];
const dateLabel=d=>d?d.split('-').map((x,i)=>Number(x)+['년','월','일'][i]).join(' '):'날짜 미상';
function profile(p={},allowLegacy=false){if(!p||typeof p!=='object'||Array.isArray(p))throw Error('신분 카드 형식이 올바르지 않아요.');const since=date(p.since||'');if(!allowLegacy&&beforeDebut(since))throw Error('처음 좋아한 날은 데뷔일인 2006년 3월 12일부터 입력할 수 있어요.');if(since>today().slice(0,since.length))throw Error('입덕일은 오늘 이전으로 입력해 주세요.');return {nickname:text(p.nickname||'',30),since,motto:text(p.motto||'',120),favMember:Object.hasOwn(MEMBERS,p.favMember)?p.favMember:'seeya',favSong:text(p.favSong||'',160),color:Object.hasOwn(COLORS,p.color)?p.color:'rose'};}
function entry(e){
 if(!e||typeof e!=='object'||!Object.hasOwn(KINDS,e.kind)||!['planned','done'].includes(e.status)||typeof e.entryId!=='string'||!/^[-a-zA-Z0-9]{8,80}$/.test(e.entryId))throw Error('기록 형식이 올바르지 않아요.');
 const title=text(e.title,160);if(!title)throw Error('제목을 입력해 주세요.');
 const dt=date(e.date||'');if(!Array.isArray(e.members)||e.members.length>4||e.members.some(m=>!Object.hasOwn(MEMBERS,m)))throw Error('멤버 정보가 올바르지 않아요.');
 if(e.status==='done'&&dt>today().slice(0,dt.length))throw Error('미래 날짜는 예정 상태로 저장해 주세요.');
 const time=text(e.time||'',5);if(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('시간을 확인해 주세요.');
 for(const k of ['createdAt','updatedAt'])if(typeof e[k]!=='string'||!/^\d{4}-/.test(e[k])||!Number.isFinite(Date.parse(e[k])))throw Error('기록 저장 시각이 올바르지 않아요.');
 const snap=e.snapshot||{};
 const songs=e.songs||[],links=e.links||[];
 if(!Array.isArray(songs)||songs.length>400||songs.some(s=>typeof s!=='string'||s.length>180))throw Error('곡 목록을 확인해 주세요.');
 if(!Array.isArray(links)||links.length>8)throw Error('링크는 최대 8개까지 저장할 수 있어요.');
 const checkedLinks=links.map(l=>{const raw=text(l.url,2000),u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password)throw Error('링크는 https:// 주소로 입력해 주세요.');return {url:u.href,label:text(l.label||'',120)};});
 return {entryId:e.entryId,kind:e.kind,status:e.status,title,date:dt,datePrecision:precision(dt),time,members:[...new Set(e.members)],eventId:text(e.eventId||'',160),placeId:text(e.placeId||'',160),archiveId:text(e.archiveId||'',160),songs:e.kind==='concert'?[...new Set(songs)]:[],links:checkedLinks,seat:text(e.seat||'',100),companions:text(e.companions||'',120),note:text(e.note||'',4000),...(e.kind==='goods'?{goods:G.clean(e.goods)}:{}),...(e.kind==='play'?{play:Play.clean(e.play),...(e.concertPoster?{concertPoster:Concert.clean(e.concertPoster)}:{})}:{}),snapshot:{title:text(snap.title||'',300),place:text(snap.place||'',300),address:text(snap.address||'',400)},createdAt:e.createdAt,updatedAt:e.updatedAt};
}
function validate(input,allowLegacyProfile=false){
 if(!input||input.schemaVersion!==1||!Array.isArray(input.entries)||input.entries.length>2000)throw Error('지원하지 않는 백업이거나 기록이 2,000건을 넘어요.');
 const entries=input.entries.map(entry);if(new Set(entries.map(e=>e.entryId)).size!==entries.length)throw Error('파일 안에 동일한 기록 ID가 반복돼요.');
 return {schemaVersion:1,profile:profile(input.profile,allowLegacyProfile),entries};
}
const empty=()=>({schemaVersion:1,profile:profile(),entries:[]});
function duplicate(a,b){if(a.kind==='goods'||b.kind==='goods')return a.kind===b.kind&&a.date===b.date&&G.same(a,b);return a.kind===b.kind&&a.date===b.date&&a.time===b.time&&((a.eventId&&a.eventId===b.eventId)||(a.archiveId&&a.archiveId===b.archiveId)||(a.placeId&&a.placeId===b.placeId)||(!a.eventId&&!a.placeId&&!b.eventId&&!b.placeId&&a.title===b.title));}
function review(current,incoming){return {added:incoming.entries.filter(e=>!current.entries.some(x=>x.entryId===e.entryId)).length,conflicts:incoming.entries.filter(e=>current.entries.some(x=>x.entryId===e.entryId)).length,suspected:incoming.entries.filter(e=>current.entries.some(x=>x.entryId!==e.entryId&&duplicate(x,e))).length};}
function merge(current,incoming,replace=false,replaceProfile=false){const rows=new Map(current.entries.map(e=>[e.entryId,e]));for(const e of incoming.entries)if(replace||!rows.has(e.entryId))rows.set(e.entryId,e);return validate({schemaVersion:1,profile:replaceProfile?incoming.profile:current.profile,entries:[...rows.values()]});}
function completed(e,day=today()){return e.status==='done'&&(!e.date||e.date<=day.slice(0,e.date.length));}
function summary(entries,day=today()){const done=entries.filter(e=>completed(e,day));return {concert:done.filter(e=>e.kind==='concert').length,visit:done.filter(e=>e.kind==='visit').length,event:done.filter(e=>e.kind==='event').length,story:done.filter(e=>e.kind==='story').length,goods:done.filter(e=>e.kind==='goods').length,play:done.filter(e=>e.kind==='play').length};}
function storage(adapter){let raw=adapter.getItem(KEY),state=raw?validate(JSON.parse(raw),true):empty();return {get:()=>state,raw:()=>raw,save(next){const checked=validate(next);if(adapter.getItem(KEY)!==raw)throw Error('다른 창에서 수첩이 변경됐어요. 입력 내용을 복사한 뒤 새로고침해 주세요.');const value=JSON.stringify(checked);adapter.setItem(KEY,value);raw=value;state=checked;return state;}};}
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
  paper: {label:'종이 세트리스트', left:108, right:972, top:106, bottom:1210},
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


},
"src/client/worldcup-export.js":function(module,exports,__require){
'use strict';
function imageUrls(row){return row.image?[row.image]:/^[\w-]{11}$/.test(row.youtubeId||'')?[`https://i.ytimg.com/vi/${row.youtubeId}/maxresdefault.jpg`,`https://i.ytimg.com/vi/${row.youtubeId}/hqdefault.jpg`]:[];}
function loadImage(url){return new Promise(resolve=>{const img=new Image();let done=false;const end=value=>{if(done)return;done=true;clearTimeout(timer);img.onload=img.onerror=null;resolve(value);};const timer=setTimeout(()=>end(null),7000);img.crossOrigin='anonymous';img.referrerPolicy='no-referrer';img.onload=()=>end(img.naturalWidth>120?img:null);img.onerror=()=>end(null);img.src=url;});}
function lines(ctx,text,width,maxLines){const result=[];let line='';for(const ch of String(text||'')){if(ctx.measureText(line+ch).width>width&&line){result.push(line);line='';}line+=ch;}if(line)result.push(line);if(result.length>maxLines){result.length=maxLines;let last=result[maxLines-1];while(last&&ctx.measureText(last+'…').width>width)last=last.slice(0,-1);result[maxLines-1]=last+'…';}return result;}
async function render({row,title,nickname}){
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;const ctx=canvas.getContext('2d');
 const images=await Promise.all(imageUrls(row).map(loadImage)),photo=images.find(Boolean);
 ctx.fillStyle='#fff9fb';ctx.fillRect(0,0,1080,1350);ctx.strokeStyle='#d493ab';ctx.lineWidth=3;ctx.strokeRect(40,40,1000,1270);ctx.textAlign='center';ctx.fillStyle='#9b4267';ctx.font='22px sans-serif';ctx.fillText('SEEYA PLAY · WORLD CUP',540,108);
 ctx.fillStyle='#35252e';ctx.font='bold 32px sans-serif';lines(ctx,title,900,2).forEach((s,i)=>ctx.fillText(s,540,170+i*42));
 ctx.font='28px sans-serif';lines(ctx,nickname?nickname+' 님의 최종 선택':'나의 최종 선택',900,2).forEach((s,i)=>ctx.fillText(s,540,255+i*36));
 ctx.fillStyle='#f4e6ed';ctx.fillRect(80,320,920,470);
 if(photo){const scale=Math.min(920/photo.naturalWidth,470/photo.naturalHeight),w=photo.naturalWidth*scale,h=photo.naturalHeight*scale;ctx.drawImage(photo,80+(920-w)/2,320+(470-h)/2,w,h);}else{ctx.fillStyle='#a15879';ctx.font='bold 70px serif';ctx.fillText('SEEYA',540,555);ctx.font='24px sans-serif';ctx.fillText('MY FAVORITE',540,605);}
 ctx.fillStyle='#98687d';ctx.font='19px sans-serif';lines(ctx,photo?(row.image?row.imageCredit||'배역 이미지':'YouTube · '+(row.channel||'')):'',900,1).forEach(s=>ctx.fillText(s,540,825));
 ctx.fillStyle='#9b4267';ctx.font='22px sans-serif';ctx.fillText('MY WINNER',540,880);ctx.fillStyle='#35252e';ctx.font='bold 52px sans-serif';lines(ctx,row.title,900,3).forEach((s,i)=>ctx.fillText(s,540,955+i*68));ctx.font='25px sans-serif';lines(ctx,[row.artist||'씨야',row.album].filter(Boolean).join(' · '),900,2).forEach((s,i)=>ctx.fillText(s,540,1170+i*34));ctx.font='19px sans-serif';ctx.fillStyle='#98687d';ctx.fillText('seeya-fanpage.com',540,1270);
 const blob=await new Promise((resolve,reject)=>{try{canvas.toBlob(b=>b?resolve(b):reject(Error('이미지를 저장하지 못했어요. 다시 시도해 주세요.')),'image/png');}catch(e){reject(e);}});
 return {blob,hasImage:!!photo};
}
module.exports={render,imageUrls,lines};

}
};const cache={};function __require(id){if(cache[id])return cache[id].exports;const m=cache[id]={exports:{}};modules[id](m,m.exports,__require);return m.exports;}__require("src/client/worldcup.js");})();
