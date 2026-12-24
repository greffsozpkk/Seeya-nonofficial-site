'use strict';
const $=s=>document.querySelector(s);
const scene=$('#scene'), dialog=$('dialog[aria-label="목차"]'), zoom=$('#zoom');
const chapters={
 cover:'프롤로그',reunion:'다시 만난 씨야',
 releases:'올해 나온 노래',album:'First, Again',stage:'올해의 무대',songs:'가장 많이 부른 노래',
 youtube:'가장 많이 본 씨야',tour:'THE FAN',members:'세 사람의 시간',
 months:'월별 리캡',calendar:'씨야로 채워진 365일',card:'나의 한 장'
};
const slugs=Object.keys(chapters),titles=Object.values(chapters);
const art={room:'group-room',red:'group-02',black:'group-01',blue:'blue',tour:'tour',album:'cover'};
for(const [key,val] of Object.entries(art)){
 art[key]=key==='blue'?'/images/gallery/2026-still-here-still-us.jpg':key==='tour'?'/images/music/the-fan-official-poster.jpg':
 '/images/gallery/2026-first-again-'+val+(key==='album'?'.webp':'.jpg');
}
const pad=n=>String(n).padStart(2,'0');
const fmt=n=>n.toLocaleString('ko-KR');
const thumb=path=>'./media/'+path.split('/').pop().replace(/\.\w+$/,'.webp');
const yt=id=>'https://www.youtube.com/watch?v='+id;
const link=(url,label,cls='pill')=>`<a class="${cls}" href="${url}"${url.startsWith('https:')?' target="_blank" rel="noopener"':''}>${label}</a>`;
const record=(id,text,cls)=>link('/archive/record/'+id+'/',text,cls);
const row=(date,title,id)=>record(id,`<time>${date}</time><strong>${title}</strong> ›`,'record');
const video=id=>`<span class="video"><img src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt=""><i>▶</i></span>`;
const head=(tag,title,sub='')=>`<div class="tag">${tag}</div><h1 tabindex="-1">${title}</h1>${sub?'<p>'+sub+'</p>':''}`;
let data,y,index=0,month=3,picked='room',startPoint;
function releaseRow(r){
 const label=`<span class="cover"><img src="./media/${r.cover}.webp" alt=""></span>
  <strong>${r.title}<small>${r.date.slice(5).replace('-','.')} · ${r.kind}</small></strong>`;
 const artist=`<small class="${r.artist==='씨야'?'group':''}">${r.artist}</small>`;
 if(!r.parts)return record(r.id,label+artist,'release');
 return `<div class="split-release">${record(r.id,label+artist,'release')}
  <div class="parts">${r.parts.map(part=>record(part.id,part.name+' ›','')).join('')}</div></div>`;
}
function selection(){
 const m=data.months[month-1],mm=pad(month);
 const to=month===12?y.until:'2026-'+mm+'-'+new Date(2026,month,0).getDate();
 const name=new Date(2026,month-1,1).toLocaleString('en-US',{month:'long'});
 return `<div class="tag">${name}</div><h2>${m.title}</h2><p>${m.story.split(/(?<=\.)\s+/).slice(0,2).join(' ')}</p>
 <div class="actions">${link('./monthly/#'+mm,`▶ ${month}월 영상 ${m.videos.length}편`,'pill primary')}
 ${link('/archive/?from=2026-'+mm+'-01&amp;to='+to,'기록 '+y.counts[month-1]+'건 ›','')}</div>`;
}
const escapeText=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function youtube(){
 const {top,views,count,asOf}=y.youtube;
 return `${head('YOUTUBE · TOP 5',chapters.youtube)}
  <div class="view-total"><span>올해 공개한 영상 ${fmt(count)}편<br>누적 조회수</span><div><b>${fmt(views)}</b>회</div></div>
  <div class="chart-videos">${top.map((v,i)=>link(yt(v.id),
   `<span class="place">${pad(i+1)}</span>${video(v.id)}<div><strong>${escapeText(v.title.replace(/^남규리 - /,'').replace(/ Official MV$/,''))}</strong>
   <small>${escapeText(v.channel)}</small><b>${fmt(v.views)}회</b></div>`,'top-video')).join('')}</div>
  <small class="end">조회수 업다운에 수집된 씨야와 멤버 공식 채널 5곳의 2026년 공개 영상 기준이에요. 쇼츠도 포함해요.</small>
  <small class="basis">${asOf.replaceAll('-','.')} 기준</small>`;
}
const dayLevel=n=>n===0?0:n===1?1:n<=3?2:n<=5?3:4;
function monthGrid(n,expanded=false){
 const first=new Date(Date.UTC(2026,n-1,1)).getUTCDay();
 const days=y.days[n-1].map((count,d)=>{
  const label=`${n}월 ${d+1}일 · ${count}건`;
  const attrs=`data-level="${dayLevel(count)}"${d===0?' style="grid-column:'+(first+1)+'"':''}`;
  if(!expanded)return `<i ${attrs} title="${label}"></i>`;
  if(!count)return `<span ${attrs}>${d+1}</span>`;
  const date='2026-'+pad(n)+'-'+pad(d+1);
  return `<a ${attrs} href="/archive/?from=${date}&amp;to=${date}" aria-label="${label}">${d+1}<small>${count}건</small></a>`;
 }).join('');
 if(!expanded)return `<span class="day-grid" aria-hidden="true">${days}</span>`;
 return `<div class="month-detail">${[...'일월화수목금토'].map(s=>'<b>'+s+'</b>').join('')}${days}</div>
  <p>분홍색 날짜를 누르면 그날의 기록을 볼 수 있어요.</p>`;
}
function calendar(){
 const peak=Math.max(...y.days.flat()), busiest=Math.max(...y.counts);
 const dates=[], busiestMonths=[];
 const months=y.days.map((days,m)=>{
  if(y.counts[m]===busiest)busiestMonths.push((m+1)+'월');
  days.forEach((n,d)=>{if(n===peak)dates.push(`${m+1}월 ${d+1}일`)});
  return `<button data-month="${m+1}" aria-haspopup="dialog" aria-label="${m+1}월 달력 크게 보기 · 기록 ${y.counts[m]}건">
   <span class="month-label">${m+1}월 <span>${y.counts[m]}건</span></span>${monthGrid(m+1)}</button>`;
 }).join('');
 const legend=['0','1','2–3','4–5','6+'].map((name,i)=>`<span><i data-level="${i}"></i>${name}건</span>`).join('');
 return `${head('ACTIVITY CALENDAR',chapters.calendar,'달을 누르면 날짜별 기록을 볼 수 있어요.')}
  <div class="day-legend">${legend}</div>
  <div class="year-grid">${months}</div>
  <div class="peaks">
   <div class="row">기록이 가장 많은 달 <b>${busiestMonths.join(' · ')} · ${busiest}건</b></div>
   <div class="row">기록이 가장 많은 날 <b>${dates.join(' · ')} · ${peak}건</b></div>
  </div>
  <small class="basis">씨야와 멤버 개인 기록 · ${y.until.replaceAll('-','.')} 기준</small>`;
}
let zoomMonth;
function openMonth(n){
 if(n<1||n>12)return;
 zoomMonth=n;
 const body=$('#zoom-body'), title=$('#zoom-title');
 const photo=slugs[index]==='months';
 zoom.classList.toggle('zoom-photo',photo);
 if(photo){
  month=n;
  for(const el of scene.querySelectorAll('[data-month]'))el.setAttribute('aria-pressed',Number(el.dataset.month)===n);
  $('#selected').innerHTML=selection();
  const m=data.months[n-1],v=m.videos[m.lead];
  title.textContent=n+'월 · '+m.title;
  const img=new Image();
  img.alt=v.title;
  img.src=scene.querySelector('[aria-pressed="true"] img').src;
  body.replaceChildren(img);
  const caption=document.createElement('p');
  caption.textContent=v.title;
  body.append(caption);
  // Keep the thumbnail visible when YouTube has no full-size image.
  const large=new Image();
  large.onload=large.onerror=()=>{
   if(img.isConnected)img.src=large.naturalWidth>480?large.src:`https://i.ytimg.com/vi/${v.video}/hqdefault.jpg`;
  };
  large.src=`https://i.ytimg.com/vi/${v.video}/maxresdefault.jpg`;
 }else{
  title.textContent=n+'월 · 기록 '+y.counts[n-1]+'건';
  body.innerHTML=monthGrid(n,true);
 }
 $('#prev-month').disabled=n===1;
 $('#next-month').disabled=n===12;
 if(!zoom.open)zoom.showModal();
 zoom.scrollTop=0;
}
function pages(){
 const basis=`<small class="basis">${y.until.replaceAll('-','.')} 기준</small>`;
 const cities=new Map();
 for(const stop of y.stops)cities.set(stop.city,[...(cities.get(stop.city)||[]),stop.date.slice(5).replace('-','.')]);
 return {
 youtube,
 cover:()=>`<img class="hero" src="${art.room}" alt=""><div class="panel">
 ${head('SEEYA · 20TH ANNIVERSARY','2026 씨야 리캡','데뷔 20주년, 다시 모인 씨야의 한 해')}
 <div class="numbers"><div>다시 함께<b>${fmt(y.reunion)}<small>일째</small></b></div><div>데뷔<b>${fmt(y.debut)}<small>일째</small></b></div></div>
 <div class="row"><small>${y.yearEnd.replaceAll('-','.')} 기준</small><small>옆으로 넘겨 보세요 ›</small></div></div>`,
 reunion:()=>`${head('MARCH · THE REUNION','15년 만에, <br>다시 씨야')}
 <div class="photo"><img src="${art.blue}" alt=""><span>STILL HERE, STILL US</span></div>
 ${row('03.12','완전체 재결합 발표','20260312-reunion-announced')}
 ${row('03.30','「그럼에도, 우린」 발매','20260330-nevertheless-we')}
 ${row('03.30','첫 팬미팅 RE:BLOOM','20260330-rebloom-fanmeeting')}
 <div class="actions">${link(yt('dmsw-tEenZ0'),'▶ 뮤직비디오','pill primary')}${link(yt('QKNH-IrU78U'),'그래도 좋아 직캠 ›','')}</div>`,
 releases:()=>`${head('NEW RELEASES','올해 나온 노래',`정규 4집과 싱글 ${y.releases-1}장이 나왔어요.`)}
 ${data.releases.map(releaseRow).join('')}
 <small class="end">씨야 ${y.group}장, 솔로 ${y.releases-y.group}장이에요.</small>${basis}`,
 album:()=>`${head('4TH ALBUM · 2026.05.14','First, Again','15년 만의 정규앨범 · 11곡')}
 <div class="album"><div class="sleeve"><img src="${thumb(art.album)}" alt="First, Again 앨범 커버"></div><div><small>타이틀곡</small><strong>Stay · 봄처럼 그댄</strong><small>선공개곡</small><strong>그럼에도, 우린</strong></div></div>
 <div class="mv"><iframe src="https://www.youtube.com/embed/I1zhkwIuZ0A?rel=0&amp;playsinline=1" title="Stay 공식 뮤직비디오" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
 <div class="row"><strong>Stay 공식 뮤직비디오</strong>${link(yt('I1zhkwIuZ0A'),'YouTube ↗','')}</div></div>
 <div class="actions">${record('20260514-first-again','앨범 기록')}${link('/archive/magazine/first-again/','4집 매거진')}</div>`,
 stage:()=>`${head('LIVE · MAY — NOVEMBER','다시 보고 싶은 <br>올해의 무대')}
 ${[['0w_viJPsbOk','사랑의 인사','05.29 · 더 시즌즈'],['DzVxR_ALqV0','Stay','06.18 · 엠카운트다운'],['X6AllgM6ix4','사랑하고 싶어','11.14 · 불후의 명곡']].map(([id,title,date])=>link(yt(id),video(id)+`<strong>${title}<small>${date}</small></strong>›`,'live')).join('')}
 <div class="numbers"><div>음악·예능 방송<b>${y.tv}<small>회</small></b></div><div>라디오<b>${y.radio}<small>회</small></b></div></div>
 ${row('08.27','리스너 초이스상<small>K-WORLD DREAM AWARDS</small>','20260827-kwda-listener-choice')}
 <small class="end">방송과 라디오 횟수에는 멤버 개인 출연도 포함돼요.</small>${basis}`,
 songs:()=>`${head('ON STAGE','무대에서 가장 <br>많이 부른 노래')}
 ${y.top.map((s,i)=>i?`<div class="rank">${i+1}<strong>${s.name}</strong><b>${s.count}건</b><span><i style="width:${s.count/y.top[0].count*100}%"></i></span></div>`:
 `<div class="winner">1 ${s.name==='Stay'?link(yt('I1zhkwIuZ0A'),video('I1zhkwIuZ0A'),''):''}<strong>${s.name}<small>${s.album}</small></strong><b>${s.count}건</b></div>`).join('')}
 <small>곡별 무대에 연결된 기록 기준이에요. 한 무대의 여러 영상은 한 번만 세요.</small>${basis}
 <div class="actions">${link('/music/stages/','곡별 무대 보기 ›')}</div>`,
 tour:()=>`<div class="poster"><img src="${art.tour}" alt="씨야 20주년 전국 투어 THE FAN 포스터"></div><div class="panel">
 ${head('20TH ANNIVERSARY TOUR','THE FAN',`${y.cities}개 도시, ${y.stops.length}회 공연`)}
 <div class="cities">${[...cities].map(([name,dates])=>`<div class="row"><strong>${name}</strong><time>${dates.join(' · ')}</time></div>`).join('')}</div>
 <small>확정 예매</small><b class="big">${fmt(y.tickets)}<small>건</small></b>
 <small>회차별 예매 합계로, 실제 입장 인원과 다를 수 있어요.</small>${basis}
 <div class="actions">${link(yt('Sqfu6BzSj-k'),'▶ 투어 VCR','pill primary')}${link('/archive/concerts/the-fan-2026/','공연 기록')}</div></div>`,
 members:()=>`${head('THREE VOICES','세 사람의 시간','봄에는 각자의 목소리로 씨야의 노래를 다시 불렀고,<br>겨울에는 저마다의 무대에서 팬들을 만났어요.')}
 ${data.members.map(m=>`<div class="member"><img src="${thumb(m.image)}" alt=""><div><div class="row"><h2>${m.name}</h2><span class="tag">${m.english}</span></div>
 ${m.scenes.map(([date,title,id,vid])=>`<div class="scene-row">${record(id,`<time>${date}</time> ${title}`,'')}${vid?link(yt(vid),`<span aria-label="${title} YouTube에서 열기">▶</span>`,'watch'):''}</div>`).join('')}</div></div>`).join('')}
 <small class="end">제목을 누르면 기록으로, ▶를 누르면 영상으로 이동해요.</small>`,
 months:()=>`${head('JAN — DEC','월별 리캡','사진을 누르면 크게 볼 수 있어요.')}
 <div class="tiles">${data.months.map((m,i)=>{const v=m.videos[m.lead];return `<button data-month="${i+1}" aria-pressed="${month===i+1}" aria-haspopup="dialog" aria-label="${i+1}월 사진 크게 보기"><img alt="" src="https://i.ytimg.com/vi/${v.video}/mqdefault.jpg"><span>${i+1}월</span></button>`}).join('')}</div>
 <section id="selected" aria-live="polite">${selection()}</section>
 <small class="basis">씨야와 멤버 개인 기록 · ${y.until.replaceAll('-','.')} 기준</small>`,
 calendar,
 card:()=>`${head('ENCORE','내가 고른 올해의 한 장')}<canvas width="1080" height="1350"></canvas>
 <div class="picks"><button data-pick="custom" aria-pressed="${picked==='custom'}">＋ 내 사진</button>${Object.entries(data.memories).map(([k,[,,song]])=>`<button data-pick="${k}" aria-pressed="${picked===k}">${song}</button>`).join('')}</div>
 <div id="custom" hidden>
  <div class="photo-options"><button type="button" id="presets">기본 사진으로</button><button type="button" id="choose-photo">사진 선택</button></div>
  <input type="file" accept="image/*" id="upload" hidden>
  <div class="fields">
   <label>제목<input id="custom-title" placeholder="올해의 한 장" maxlength="24"></label>
   <label>날짜<input id="custom-date" type="date"></label>
  </div>
  <label>문구<input id="custom-note" placeholder="사진에 담고 싶은 한마디" maxlength="50"></label>
 </div>
 <small id="notice" role="status"></small>${basis}<button id="download" class="primary" disabled>이미지 저장</button>
 <div class="card-options"><button id="restart">처음부터 다시 보기</button><a href="./my-test/">내 리캡 만들기 →</a></div>`
 };
}
// Drafts stay in this tab. Never put personal text or photo data in the URL.
const draft={photo:null,title:'',date:'',note:''};
let lastPreset='room',uploadVersion=0,paintVersion=0,reading=false;
async function readPhoto(file){
 if(!file)return;
 const version=++uploadVersion;
 reading=true;
 drawCard();
 const url=URL.createObjectURL(file);
 let error='';
 try{
  const image=new Image();
  image.src=url;
  await image.decode();
  if(version!==uploadVersion)return;
  // Retain only a print-sized copy even for large phone photos.
  const scale=Math.min(1,1600/Math.max(image.naturalWidth,image.naturalHeight));
  const reduced=document.createElement('canvas');
  reduced.width=Math.max(1,Math.round(image.naturalWidth*scale));
  reduced.height=Math.max(1,Math.round(image.naturalHeight*scale));
  const g=reduced.getContext('2d');
  g.imageSmoothingQuality='high';
  g.drawImage(image,0,0,reduced.width,reduced.height);
  draft.photo=reduced;
 }catch{
  error='사진을 읽지 못했어요. 다른 사진을 선택해 주세요.';
 }finally{
  URL.revokeObjectURL(url);
  if(version===uploadVersion){
   reading=false;
   if(index===9&&picked==='custom'){
    prepareCard();
    if(error)$('#notice').textContent=error;
   }
  }
 }
}
function prepareCard(){
 const custom=picked==='custom';
 $('#custom').hidden=!custom;
 if(custom){
  $('#presets').onclick=()=>scene.querySelector('[data-pick="'+lastPreset+'"]').click();
  $('#choose-photo').textContent=draft.photo?'사진 바꾸기':'사진 선택';
  $('#choose-photo').onclick=()=>$('#upload').click();
  $('#upload').onchange=e=>{
   const file=e.target.files[0];
   e.target.value='';
   readPhoto(file);
  };
  for(const key of ['title','date','note']){
   const input=$('#custom-'+key);
   input.value=draft[key];
   input.oninput=()=>{draft[key]=input.value;drawCard()};
  }
 }
 drawCard();
}
function printCaption(ctx,caption,color){
 const chars=Array.from(caption);
 ctx.textAlign='center';ctx.fillStyle=color;
 ctx.font='48px "Noto Sans KR", sans-serif';
 if(ctx.measureText(caption).width<=942){
  ctx.fillText(caption,540,1126);
  return;
 }
 const mid=Math.ceil(chars.length/2);
 let split=mid;
 for(let i=0;i<5;i++){
  const space=[mid+i,mid-i].find(n=>chars[n]===' ');
  if(space!==undefined){split=space;break}
 }
 const lines=[chars.slice(0,split).join('').trim(),chars.slice(split).join('').trim()];
 const width=Math.max(...lines.map(l=>ctx.measureText(l).width));
 ctx.font=Math.min(44,Math.floor(48*942/width))+'px "Noto Sans KR", sans-serif';
 lines.forEach((line,i)=>ctx.fillText(line,540,1101+i*51,942));
}
async function drawCard(){
 const version=++paintVersion;
 const canvas=$('canvas'), chosen=picked, notice=$('#notice'), save=$('#download');
 const custom=chosen==='custom';
 const [title,when,song]=custom?[draft.note.trim(),draft.date.replaceAll('-','.'),draft.title.trim()]:data.memories[chosen];
 const logo=$('.brand img');
 const img=custom?draft.photo:new Image();
 if(!custom)img.src=art[chosen];
 save.disabled=true;
 notice.textContent=custom&&reading?'사진을 불러오고 있어요.':'';
 try{
  await Promise.all([
   logo.decode(),
   custom?null:img.decode(),
   document.fonts.load('48px "Noto Sans KR"',title+'발매건공연회기록사진을 선택해 주세요'),
   document.fonts.load('800 86px "Noto Sans KR"',song||'씨야'),
   document.fonts.load('56px Outfit','20th Anniversary 0123456789')
  ]);
  if(canvas!==$('canvas')||version!==paintVersion)return;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,1080,1350);
  const ink='#2a2025', red='#8c4462';
  const text=(str,x,y,font,color=ink,align='left')=>{
   ctx.fillStyle=color;ctx.textAlign=align;ctx.font=font;ctx.fillText(str,x,y,942);
  };
  ctx.drawImage(logo,62,19,220,100);
  text('2026   /   20th Anniversary',1018,96,'38px Outfit, sans-serif',red,'right');
  ctx.fillStyle=red;ctx.fillRect(62,138,956,4);
  if(img){
   const ratio=Math.min(952/img.width,700/img.height);
   const w=img.width*ratio,h=img.height*ratio;
   ctx.imageSmoothingQuality='high';
   ctx.drawImage(img,540-w/2,512-h/2,w,h);
  }else{
   ctx.fillStyle='#fcf5f8';ctx.fillRect(64,162,952,700);
   text('사진을 선택해 주세요',540,535,'48px "Noto Sans KR", sans-serif',red,'center');
  }
  text(when,540,934,'42px Outfit, sans-serif',red,'center');
  ctx.font='800 86px "Noto Sans KR", sans-serif';
  const size=Math.min(86,Math.floor(86*942/Math.max(1,ctx.measureText(song).width)));
  text(song,540,1040,'800 '+size+'px "Noto Sans KR", sans-serif',ink,'center');
  printCaption(ctx,title,red);
  ctx.fillStyle=red;ctx.fillRect(62,1203,956,4);
  text(`발매 ${y.releases}건 · 공연 ${y.stops.length}회 · 기록 ${fmt(y.total)}건`,62,1290,'32px "Noto Sans KR", sans-serif',red);
  text('seeya-fanpage.com',1018,1282,'35px Outfit, sans-serif',ink,'right');
  canvas.setAttribute('aria-label',[song,title].filter(Boolean).join(' · ')||'내 사진');
  save.disabled=custom&&(!img||reading);
 }catch{
  if(version===paintVersion)notice.textContent='카드를 그리지 못했어요. 다른 장면을 선택해 주세요.';
 }
}
scene.addEventListener('touchstart',e=>{
   startPoint=!e.target.closest('#custom')&&e.touches.length===1?e.touches[0]:null;
 },{passive:true});
 scene.addEventListener('touchend',e=>{
  if(!startPoint||dialog.open||zoom.open||window.visualViewport?.scale>1)return;
  const end=e.changedTouches[0],dx=end.clientX-startPoint.clientX;
  if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(end.clientY-startPoint.clientY)*1.6)go(index+(dx<0?1:-1));
  startPoint=null;
 },{passive:true});

function go(i){
 if(i<0||i>=slugs.length)return;
 if(zoom.open)zoom.close();
 index=i;
 const slug=slugs[i];
 history.replaceState(null,'','#'+slug);
 document.title=(i?titles[i]+' · ':'')+'2026 씨야 리캡 | 씨야 아카이브';
 scene.className=slug+' '+(['cover','tour','card'].includes(slug)?'dark':['releases','stage','members'].includes(slug)?'soft':'');
 scene.innerHTML=`<div class="progress" aria-hidden="true">${slugs.map((_,j)=>`<i class="${j<=i?'done':''}"></i>`).join('')}</div>`+pages()[slug]();
 $('#prev').disabled=i===0;
 $('#next').disabled=i===slugs.length-1;
 $('#counter').innerHTML=`${i+1} / ${slugs.length}<span> · ${titles[i]}</span>`;
 scene.scrollTop=0;
 $('h1').focus({preventScroll:true});
 if(slug==='card')prepareCard();
}
function fromHash(){
 go(Math.max(0,slugs.indexOf(location.hash==='#year'?'months':location.hash.slice(1))));
}
try{ document.documentElement.classList.toggle('sa-large-type',localStorage.getItem('seeya-renewal-font-size')==='large'); }catch{}
document.addEventListener('error',e=>{
 const img=e.target;
 if(img instanceof HTMLImageElement){
  if(img.src.includes('i.ytimg.com')&&!img.src.endsWith('/hqdefault.jpg'))img.src=img.src.replace(/\/[^/]+$/,'/hqdefault.jpg');
  else img.hidden=true;
 }
},true);
const revision=new URL(document.currentScript.src).search;
Promise.all(['months','year'].map(key=>fetch('./'+key+'.json'+revision,{cache:'no-cache'}).then(res=>res.json()))).then(values=>{
 [data,y]=values;
 $('#contents').onclick=()=>dialog.showModal();
 $('#dismiss').onclick=()=>dialog.close();
 $('#close-zoom').onclick=()=>zoom.close();
 $('#prev-month').onclick=()=>openMonth(zoomMonth-1);
 $('#next-month').onclick=()=>openMonth(zoomMonth+1);
 $('nav').innerHTML=titles.map((t,i)=>`<button data-go="${i}">${pad(i+1)}　${t}</button>`).join('');
 $('nav').onclick=e=>{
  if(e.target.dataset.go!=null){dialog.close();go(+e.target.dataset.go)}
 };
 $('#prev').onclick=()=>go(index-1);
 $('#next').onclick=()=>go(index+1);
 scene.onclick=e=>{
  const button=e.target.closest('button');
  if(!button)return;
  if(button.dataset.month)openMonth(Number(button.dataset.month));
  if(button.dataset.pick){
   picked=button.dataset.pick;
   if(picked!=='custom')lastPreset=picked;
   for(const el of scene.querySelectorAll('[data-pick]'))el.setAttribute('aria-pressed',el===button);
   prepareCard();
  }
  if(button.id==='restart')go(0);
  if(button.id==='download'){
   const a=document.createElement('a');
   a.href=$('canvas').toDataURL('image/png');a.download='seeya-2026-'+picked+'.png';a.click();
  }
 };
 window.addEventListener('keydown',e=>{
  if(e.target.closest?.('input,textarea,select')||dialog.open||e.ctrlKey||e.altKey||e.metaKey)return;
  if(zoom.open){
   if(e.key==='ArrowRight')openMonth(zoomMonth+1);
   if(e.key==='ArrowLeft')openMonth(zoomMonth-1);
   return;
  }
  if(e.key==='ArrowRight')go(index+1);
  if(e.key==='ArrowLeft')go(index-1);
 });
 window.addEventListener('hashchange',fromHash);
 fromHash();
}).catch(err=>{console.error(err);scene.textContent='리캡을 불러오지 못했어요. 잠시 후 새로고침해 주세요.'});
