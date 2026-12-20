'use strict';
const $ = selector => document.querySelector(selector);
const scene = $('#scene'), dialog = $('dialog');
const titles=['프롤로그','다시 만난 씨야','정규 4집','올해의 무대','전국 투어','세 사람의 시간','열두 달의 기록','나의 한 장'];
const slugs=['cover','reunion','album','stage','tour','members','year','card'];
const photo=name=>'/images/gallery/2026-first-again-'+name+'.jpg';
const art={room:photo('group-room'),black:photo('group-01'),red:photo('group-02'),blue:'/images/gallery/2026-still-here-still-us.jpg',tour:'/images/music/the-fan-official-poster.jpg',album:'/images/gallery/2026-first-again-cover.webp'};
const pad=n=>String(n).padStart(2,'0');
const icon=name=>`<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const stars='<svg aria-hidden="true" class="glint" viewBox="0 0 82 82"><path d="M32 1Q34 36 61 39Q35 41 32 79Q30 42 3 39Q29 37 32 1Z M67 1Q68 15 80 17Q68 19 67 34Q65 19 54 17Q65 15 67 1Z"/></svg>';
const underline='<svg class="line" aria-hidden="true" viewBox="0 0 340 38"><path d="M3 28Q145 -2 330 13Q216 12 120 34"/></svg>';
const card=(key,alt,label)=>`<figure class="print ${key}"><img src="${art[key]}" alt="${alt}"><figcaption>${label}<i>♡</i></figcaption></figure>`;
const link=(url,label,cls='')=>`<a target="_blank" rel="noopener noreferrer" class="${cls}" href="${url}">${label}<span class="out">${icon('arr')}</span></a>`;
let data, count, shows, index=0, picked='room';
const record=(key,label='기록 보기',cls='textlink')=>link('/archive/record/'+data.links[key].id+'/',label,cls);
const video=(key,label,cls='button')=>link('https://www.youtube.com/watch?v='+data.links[key].clip,icon('play')+label,cls);
const date=key=>data.links[key].date.slice(5).replace('-','.');
const eyebrow=txt=>`<div class="eyebrow">${txt}</div>`;
const row=(key,label)=>record(key,`<time>${date(key)}</time><b>${label}</b>`,'row');
const people=[
 ['남규리','busk','대구 룰리버스킹','gyuri','첫눈이 뭐길래','뮤직비디오'],
 ['김연지','shoes','구두 솔로 리메이크 녹음기','yeonji','어린 날','공식 음원'],
 ['이보람','radio','한밤의 꿈 첫 방송','boram','Heart of Stone','라이브']
];
const memories={
 room:['세 목소리가 다시 만난 봄','03.30','그럼에도, 우린'],
 album:['기다려 온 정규 4집','05.14','First, Again'],
 red:['다시 음악방송에 선 씨야','06.18','Stay'],
 tour:['일곱 도시를 이은 전국 투어','08.29 – 10.31','THE FAN'],
 black:['다시 만난 씨야엔터','12.17','씨야엔터테인먼트']
};
function pages(){
 const max=Math.max(...data.months);
 return [
 () => `<section class="spread cover">
 <div class="intro">${eyebrow('SEEYA　/　20TH ANNIVERSARY')}
 <h1 aria-label="2026 씨야 리캡">2026<em>Recap${underline}</em>${stars}</h1>
 <p>다시 모인 세 목소리, 씨야의 스무 번째 해</p>
 <button class="button" data-goto="1">리캡 시작하기 ${icon('arr')}</button></div>
 <div class="visual">${card('room','햇빛이 드는 방에서 웃고 있는 씨야 세 멤버','First, Again　 ·　 2026. 05. 14')}</div>
 </section>`,
 () => `<section class="spread reunion">
 <div>${eyebrow('MARCH　/　RE:BLOOM')}<h2>15년 만에,<br>다시 <em>씨야</em>로</h2>
 <p>3월 12일, 남규리·김연지·이보람이 재결합 소식을 전했어요. 3월 30일에는 신곡 〈그럼에도, 우린〉을 발표하고 팬미팅에서 다시 만났어요.</p>
 <div class="rows">${row('back','완전체 재결합 발표')}${row('spring','그럼에도, 우린 발매')}${row('fan','첫 팬미팅 RE:BLOOM')}</div>
 <div class="actions">${video('spring','뮤직비디오')}${video('fan','그래도 좋아 직캠','textlink')}</div></div>
 <div class="visual">${card('blue','씨야 재결합 기념 단체 사진','Still Here, Still Us')}</div></section>`,
 () => `<section class="spread album"><div>${eyebrow('MAY 14　/　4TH ALBUM')}<h2 lang="en">First, <em>Again</em></h2>
 <p>타이틀곡 〈Stay〉부터 〈우리〉 라이브 버전까지, 4집에 보컬곡 9곡과 반주곡 2곡을 담았어요.</p>
 <ol class="tracks">${data.songs.map((s,i)=>`<li><small>${pad(i+1)}</small>${s}</li>`).join('')}</ol>
 <div class="actions">${video('album','Stay MV')}${record('album','앨범 기록')}${link('/archive/magazine/first-again/','4집 매거진','textlink')}</div></div>
 <div class="visual"><div class="record"><div></div><img src="${art.album}" alt="First, Again 앨범 표지"></div></div></section>`,
 () => `<section class="spread live"><div>${eyebrow('MAY — NOVEMBER　/　LIVE')}<h2>다시 듣고 싶은<br><em>올해의 무대</em></h2>
 <p>익숙한 첫 소절부터 새롭게 부른 선배의 노래까지, 세 무대를 골랐어요.</p>
 <div class="rows">${[['season','더 시즌즈','사랑의 인사'],['stage','엠카운트다운','Stay'],['wax','불후의 명곡','사랑하고 싶어']].map(([k,show,song])=>`<div class="stage">${record(k,`<time>${date(k)}</time><b>${song}<small>${show}</small></b>`,'row')}${video(k,'영상','watch')}</div>`).join('')}</div>
 ${record('award','08.27　K-WORLD DREAM AWARDS 리스너 초이스상','textlink award')}</div>
 <div class="visual">${card('red','빨간 의상을 입은 씨야의 4집 화보','SeeYa on Stage')}</div></section>`,
 () => `<section class="spread tour"><div>${eyebrow('AUG — OCT　/　THE FAN')}<h2><em>${data.stops.length}</em>개 도시, <em>${shows}</em>번의 밤</h2>
 <p>서울에서 이틀, 그리고 인천에서의 마지막 인사까지.<br>도시를 고르면 공연 기록과 직캠이 열려요.</p>
 <div class="ticket">${data.stops.map(({city,dates})=>link('/archive/concerts/the-fan-2026/?event='+data.links[city].id,`<b>${city}</b><time>${dates.map(d=>d.slice(5).replace('-','.')).join(' · ')}</time>`)).join('')}</div>
 ${video('film','투어 VCR 다시 보기')}</div>
 <div class="visual"><img class="poster" src="${art.tour}" alt="씨야 20주년 THE FAN 전국 투어 포스터"></div></section>`,
 () => `<section class="spread members"><div>${eyebrow('SOLO　/　THREE VOICES')}<h2>세 사람의 <em>시간</em></h2>
 <p>세 사람이 각자의 이름으로 들려준 노래와 이야기. 멤버를 골라 올해의 두 장면을 만나보세요.</p>
 <div class="tabs" role="group" aria-label="멤버 선택">${people.map(([name],i)=>`<button data-member="${i}" aria-pressed="${!i}">${name}</button>`).join('')}</div>
 <div id="solo" aria-live="polite">${solo(0)}</div></div>
 <div class="visual">${card('black','First, Again 씨야 단체 화보','Three Voices, One SeeYa')}</div></section>`,
 () => `<section class="year">${eyebrow('JAN — DEC　/　ARCHIVE')}<h2>열두 달, <em>${count}</em>건의 기록</h2>
 <p>한 달을 골라 그때의 씨야를 만나보세요.</p>
 <div class="months">${data.months.map((n,i)=>{
 const from='2026-'+pad(i+1)+'-01';
 const to=i===11?data.until:from.slice(0,8)+new Date(2026,i+1,0).getDate();
 return `<a href="/archive/?from=${from}&amp;to=${to}" target="_blank" rel="noopener" aria-label="${i+1}월 ${n}건 열기" style="--n:${n/max}"><strong>${n}</strong><i></i><span>${i+1}월</span></a>`
 }).join('')}</div>
 <small>${data.until.replaceAll('-','.')} 기준 · 멤버 개인 활동과 기사, 영상 등을 포함한 ‘기록 찾기’ 공개 건수입니다.</small>
 ${link('/archive/stats/','숫자로 보는 씨야','textlink')}</section>`,
 () => `<section class="spread end"><div>${eyebrow('DECEMBER　/　ENCORE')}<h2>내가 고른<br> <em>올해의 한 장</em></h2>
 <p>기억하고 싶은 장면을 골라 사진으로 간직하세요.</p>
 <div class="picks" role="group" aria-label="카드에 넣을 장면">${Object.entries(memories).map(([k,[title]])=>`<button data-pick="${k}" aria-pressed="${k===picked}">${memories[k][2]}</button>`).join('')}</div>
 <div class="actions"><button class="button" id="download">${icon('save')} 이미지 저장</button><button class="textlink" data-goto="0">${icon('again')} 처음부터</button></div>
 <small id="notice" role="status"></small></div>
 <div class="visual"><canvas width="1080" height="1350" aria-label="나의 씨야 리캡 미리보기"></canvas></div></section>`
 ];
}
function solo(i){
 const [,first,title,last,song,tag]=people[i];
 return `<div class="rows">${row(first,title)}${row(last,song)}</div>${video(last,song+' '+tag)}`;
}
let picture;
async function drawCard(){
 const canvas=$('canvas'), chosen=picked, notice=$('#notice'), save=$('#download');
 save.disabled=true;
 notice.textContent='';
 const img=new Image();
 img.src=art[chosen];
 try{
  await Promise.all([img.decode(),document.fonts.load('48px Dodum','씨야 한 해')]);
  if(canvas!==$('canvas') || chosen!==picked)return;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#faf4e7';ctx.fillRect(0,0,1080,1350);
  const [title,when,song]=memories[chosen];
  const ink='#311e19', red='#a22b31';
  const text=(str,x,y,font,color=ink,align='left')=>{
   ctx.fillStyle=color;ctx.textAlign=align;ctx.font=font;ctx.fillText(str,x,y,942);
  };
  text('SEEYA',62,104,'66px Georgia, serif');
  text('2026   /   20th Anniversary',1018,96,'italic 38px Georgia, serif',red,'right');
  ctx.fillStyle=red;ctx.fillRect(62,138,956,4);
  const ratio=Math.min(952/img.width,700/img.height);
  const w=img.width*ratio,h=img.height*ratio;
  ctx.drawImage(img,540-w/2,512-h/2,w,h);
  text(when,540,934,'42px Georgia, serif',red,'center');
  text(song,540,1040,'bold 86px Dodum, sans-serif',ink,'center');
  text(title,540,1126,'48px Dodum, sans-serif',red,'center');
  ctx.fillStyle=red;ctx.fillRect(62,1203,956,4);
  text('2026 Recap',62,1290,'italic 56px Georgia, serif',red);
  text('seeya-fanpage.com',1018,1282,'35px Georgia, serif',ink,'right');
  canvas.setAttribute('aria-label',title+' · '+song);
  picture=canvas.toDataURL('image/png');
  save.disabled=false;
 }catch{notice.textContent='카드를 그리지 못했어요. 다른 장면을 선택해 주세요.'}
}
function go(i,moveFocus=true){
 if(i<0||i>=titles.length)return;
 index=i;
 document.title=titles[i]+' · 2026 씨야 리캡';
 const last=i===titles.length-1;
 scene.innerHTML=pages()[i]();
 $('footer').hidden=false;
 $('.counter').innerHTML=`<strong>${pad(i+1)}</strong> / ${pad(titles.length)} <span>${titles[i]}</span>`;
 $('#prev').disabled=i===0;
 $('#next').setAttribute('aria-label',last?'처음부터':'다음 장면');
 $('#next').innerHTML=icon(last?'again':'arr');
 document.querySelectorAll('nav button,#items button').forEach(b=>{
   b.classList.toggle('past',Number(b.dataset.goto)<i);
   if(Number(b.dataset.goto)===i)b.setAttribute('aria-current','step');
   else b.removeAttribute('aria-current');
 });
 if(last)drawCard();
 if(location.hash.slice(1)!==slugs[i])history.replaceState(null,'','#'+slugs[i]);
 window.scrollTo(0,0);
 if(moveFocus)scene.focus({preventScroll:true});
}
function fromHash(){go(Math.max(0,slugs.indexOf(location.hash.slice(1))),false)}
function start(){
 shows=data.stops.flatMap(stop=>stop.dates).length;
 count=data.months.reduce((a,b)=>a+b,0);
 $('nav').innerHTML=titles.map((t,i)=>`<button data-goto="${i}" aria-label="${t}" title="${t}"></button>`).join('');
 $('#items').innerHTML=titles.map((t,i)=>`<button data-goto="${i}"><time>${pad(i+1)}</time>${t}${icon('arr')}</button>`).join('');
 $('#menu').onclick=()=>dialog.showModal();
 dialog.onclick=e=>{if(e.target===dialog||e.target.closest('button'))dialog.close()};
 $('#prev').onclick=()=>go(index-1);
 $('#next').onclick=()=>go((index+1)%titles.length);
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const {goto,member,pick}=b.dataset;
  if(goto!=null)go(+goto);
  if(member!=null||pick){
   b.parentElement.querySelectorAll('button').forEach(t=>t.setAttribute('aria-pressed',t===b));
   if(pick){picked=pick;drawCard()}else $('#solo').innerHTML=solo(+member);
  }
  if(b.id==='download' && picture){
   const a=document.createElement('a');
   a.href=picture;a.download='SEEYA-Recap-2026-'+picked+'.png';a.click();
  }
 });
 document.addEventListener('keydown',e=>{
  if(dialog.open||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='ArrowLeft')go(index-1);
  if(e.key==='ArrowRight')go(index+1);
 });
 let startPoint;
 scene.addEventListener('touchstart',e=>{
   startPoint=e.touches.length===1?e.touches[0]:null;
 },{passive:true});
 scene.addEventListener('touchend',e=>{
  if(!startPoint||dialog.open||window.visualViewport?.scale>1)return;
  const end=e.changedTouches[0],dx=end.clientX-startPoint.clientX;
  if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(end.clientY-startPoint.clientY)*1.6)go(index+(dx<0?1:-1));
  startPoint=null;
 },{passive:true});
 window.addEventListener('hashchange',fromHash);
 fromHash();
}
fetch('./year.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{data=d;start()}).catch(()=>{
 scene.innerHTML='<p>기록을 불러오지 못했어요. <a href="./">다시 열기</a></p>';
});
