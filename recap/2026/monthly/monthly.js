(()=>{
'use strict';
const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2,'0');
const safe = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const link = (href,text) => href.startsWith('/archive/')
 ? `<a href="${safe(href)}">${safe(text)}</a>`
 : `<a href="${safe(href)}" target="_blank" rel="noopener">${safe(text)} ↗</a>`;
const yt = v => 'https://www.youtube.com/watch?v=' + v.video;
const thumbnail = v => `https://i.ytimg.com/vi/${v.video}/maxresdefault.jpg`;
// frame 1–3 selects a YouTube still. 0 keeps the uploader's thumbnail.
const art = (v,large=false,preview=false) => {
  const zoom=preview && Number.isFinite(v.stillZoom) ? v.stillZoom : 1;
  const src=v.stillImage || `https://i.ytimg.com/vi/${v.video}/${large||zoom>1?'maxres':'hq'}${v.frame||'default'}.jpg`;
  const focus=zoom>1 ? ` style="transform:scale(${zoom});transform-origin:50% 30%"`
    : !large && Number.isFinite(v.stillY) ? ` style="object-position:50% ${v.stillY}%"` : '';
  return `<img loading="lazy" decoding="async" src="${safe(src)}" alt="${safe(v.stillCredit || v.title)}"${focus}>`;
};
const duration = n => (n>=3600 ? Math.floor(n/3600)+':' : '') + pad(Math.floor(n/60)%60) + ':' + pad(n%60);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const behavior = () => reduce.matches ? 'instant' : 'smooth';
let data, month, issue, images, picture;

// Keep the original archive and video links available even when thumbnails fail.
document.addEventListener('error', e => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement) || !img.src.startsWith('https://i.ytimg.com/')) return;
  if (img.src.includes('/maxres')) img.src = img.src.replace('/maxres','/hq');
  else if (!img.src.endsWith('/hqdefault.jpg')) img.src = img.src.replace(/\/[^/]+$/, '/hqdefault.jpg');
  else img.hidden = true;
},true);

// The embedded player remains usable even if the optional state API is blocked.
let player, apiReady;
function trackPlayback(frame, label) {
  if (!window.YT?.Player && !apiReady) {
    apiReady = new Promise(resolve => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        try { previous?.(); } finally { resolve(); }
      };
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.onerror = () => { apiReady = null; resolve(); };
      document.head.append(script);
    });
  }
  Promise.resolve(apiReady).then(() => {
    if (!frame.isConnected || !window.YT?.Player) return;
    const update = playing => {
      if (frame.isConnected) label.textContent = playing ? '재생 중' : '선택됨';
    };
    player = new YT.Player(frame, {events:{
      onReady: e => update(e.target.getPlayerState() === YT.PlayerState.PLAYING),
      onStateChange: e => update(e.data === YT.PlayerState.PLAYING),
      onError: () => update(false)
    }});
  });
}

function showVideo(index, play = false) {
  const v = issue.videos[index];
  const title = safe(v.title);
  const screen = $('screen');
  player?.destroy();
  player = null;
  [...$('list').children].forEach((el,i) => {
    el.setAttribute('aria-pressed',i===index);
    el.querySelector('.playing').textContent = '선택됨';
  });
  if (play) {
    screen.innerHTML = `<iframe title="${title}" src="https://www.youtube.com/embed/${v.video}?autoplay=1&amp;playsinline=1&amp;rel=0&amp;enablejsapi=1&amp;origin=${encodeURIComponent(location.origin)}"
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
    trackPlayback(screen.firstElementChild, $('list').children[index].querySelector('.playing'));
  } else {
    screen.innerHTML = `<button aria-label="${title} 재생"><img src="${thumbnail(v)}" alt="" fetchpriority="high">
      <span class="play"></span><span class="time">${duration(v.seconds)}</span></button>`;
    screen.firstElementChild.onclick = () => showVideo(index,true);
  }
  $('credit').innerHTML = `<div><strong>${title}</strong><small>${pad(month)}.${pad(v.day)} · ${safe(v.channel)}</small></div>
    ${link(yt(v),'YouTube에서 열기')}
    ${link('/archive/record/'+encodeURIComponent(v.id)+'/','기록 보기')}`;
}

function select(index) {
  if (issue.videos[index].external) {
    window.open(yt(issue.videos[index]),'_blank','noopener');
    return;
  }
  showVideo(index,true);
  const rect = $('screen').getBoundingClientRect();
  if (rect.top < 0 || rect.bottom > innerHeight) $('screen').scrollIntoView({behavior:behavior(),block:'start'});
}

function drawAlbum() {
  images = issue.videos.filter(v => v.showStill !== false);
  $('amount').textContent = images.length+'장';
  $('strip').innerHTML = images.map((a,i) =>
    `<button data-open="${i}" aria-label="${safe(a.title)} 크게 보기">${art(a,false,true)}<span>STILL &nbsp; ${pad(i+1)}</span></button>`
  ).join('');
  $('strip').scrollLeft = 0;
  const peek = $('peek');
  peek.innerHTML = '<span>'+images.slice(0,3).map(a=>art(a)).join('')+'</span>'+month+'월 스틸컷 '+images.length+'장 보기 →';
  requestAnimationFrame(updateStrip);
}

function updateStrip() {
  const el = $('strip');
  document.querySelector('[data-scroll="-1"]').disabled = el.scrollLeft <= 1;
  document.querySelector('[data-scroll="1"]').disabled = el.scrollWidth - el.clientWidth - el.scrollLeft < 2;
}

function openImage(index) {
  picture = (index+images.length)%images.length;
  const a = images[picture];
  $('position').textContent = month+'월  /  '+pad(picture+1)+' of '+pad(images.length);
  $('photo').innerHTML = art(a,true);
  $('caption').innerHTML = `<b>${safe(a.stillCredit || a.title)}</b><button id="source">${a.external ? 'YouTube에서 보기 ↗' : safe(a.stillAction || '영상 보기 ▶')}</button>`;
  $('source').onclick = () => {
    $('lightbox').close();
    select(issue.videos.indexOf(a));
  };
  if (!$('lightbox').open) $('lightbox').showModal();
}

$('criteria-toggle').onclick = () => {
  const panel = $('criteria');
  panel.hidden = !panel.hidden;
  $('criteria-toggle').setAttribute('aria-expanded',String(!panel.hidden));
};

function render() {
  $('lightbox').close();
  month = /^#(0?[1-9]|1[0-2])$/.test(location.hash) ? Number(location.hash.slice(1)) : 1;
  issue = data.months[month-1];
  $('issue').hidden = false;
  const mm = pad(month);
  const last = month===12 ? data.until : `2026-${mm}-${new Date(2026,month,0).getDate()}`;
  $('records').href = `/archive/?from=2026-${mm}-01&to=${last}`;
  $('records').textContent = month+'월 기록 '+data.counts[month-1]+'건';
  [...$('months').children].forEach((a,i)=>a.setAttribute('aria-current',month===i+1?'true':'false'));
  $('number').textContent = mm;
  $('english').textContent = new Date(2026,month-1,1).toLocaleString('en-US',{month:'long'});
  $('title').textContent = issue.title;
  $('story').textContent = issue.story;
  document.title = `${month}월 · ${issue.title} | 2026 씨야 리캡`;
  $('total').textContent = issue.videos.length+'편';
  $('list').innerHTML = issue.videos.map((v,i) => `<button data-video="${i}">
    <time datetime="2026-${mm}-${pad(v.day)}">${mm}.${pad(v.day)}</time>
    ${v.showStill === false ? '' : `<span class="thumb"><img alt="" loading="lazy" decoding="async" src="https://i.ytimg.com/vi/${v.video}/mqdefault.jpg"></span>`}
    <span class="label">${safe(v.title)}<small>${duration(v.seconds)}${v.external?' · YouTube에서 보기 ↗':''}</small></span><span class="playing">선택됨</span></button>`).join('');
  showVideo(issue.lead);
  drawAlbum();
  document.querySelector('[data-step="-1"]').disabled=month===1;
  document.querySelector('[data-step="1"]').disabled=month===12;
  $('pager').innerHTML=(month===1?'':`<a href="#${pad(month-1)}">‹ ${month-1}월 · ${safe(data.months[month-2].title)}</a>`)
    +(month===12?'<a href="/recap/2026/my-test/"><span><small>나의 씨야 리캡</small>내 리캡 만들기</span><b>›</b></a>':
     `<a href="#${pad(month+1)}"><span><small>다음 이야기</small>${month+1}월 · ${safe(data.months[month].title)}</span><b>›</b></a>`);
  $('title').focus({preventScroll:true});
  window.scrollTo({top:0,behavior:'instant'});
}
const step=delta=>{
 const next=month+delta;
 if(next>=1&&next<=12) location.hash=pad(next);
};
document.querySelector('.monthly').addEventListener('click',e=>{
  const button=e.target.closest('button');
  if (!button || !issue) return;
  const d=button.dataset;
  if (d.step) step(+d.step);
  if (d.video) select(+d.video);
  if (d.open && images.length) openImage(+d.open);
  if (d.photo) openImage(picture + Number(d.photo));
  if (d.scroll && images.length) $('strip').scrollBy({left:Number(d.scroll)*($('strip').firstElementChild.offsetWidth+14)*2,behavior:behavior()});
});
$('close').onclick = ()=>$('lightbox').close();
$('lightbox').onclick = e=>{ if(e.target===$('lightbox')) $('lightbox').close(); };
let touch;
$('photo').ontouchstart=e=>{touch=e.touches[0].clientX;};
$('photo').ontouchend=e=>{
  const dx=e.changedTouches[0].clientX-touch;
  if(Math.abs(dx)>45) openImage(picture-Math.sign(dx));
};
$('strip').onscroll=updateStrip;
window.addEventListener('resize',updateStrip);
window.addEventListener('keydown',e=>{
  if (document.querySelector('dialog[open]:not(#lightbox)') || !issue || e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
  const delta=e.key==='ArrowRight'?1:-1;
  if ($('lightbox').open) openImage(picture+delta);
  else if (!$('screen').querySelector('iframe') && !e.target.closest('#strip')) step(delta);
});
const revision=new URL(document.currentScript.src).search;
Promise.all(['months','year'].map(name=>fetch('../'+name+'.json'+revision,{cache:'no-cache'}).then(resp=>resp.json()))).then(([editorial,year])=>{
  data={...editorial,...year};
  $('months').innerHTML=data.months.map((m,i)=>`<a href="#${pad(i+1)}" aria-label="${i+1}월 ${safe(m.title)}">${i+1}월</a>`).join('');
  $('basis').textContent = data.until.replaceAll('-','.')+'까지 공개된 아카이브 기록 기준';
  render();
  window.addEventListener('hashchange',render);
  $('notice').hidden=true;
}).catch(err=>{
  console.error(err);
  $('notice').textContent='월별 기록을 불러오지 못했어요. 잠시 후 새로고침해 주세요.';
});

})();
