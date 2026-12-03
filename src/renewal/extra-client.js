'use strict';
const {esc,external,pagination}=require('./model');
const screen=document.body.dataset.screen,$=id=>document.getElementById(id),data=JSON.parse($('renewal-extra-data')?.textContent||'{}');
const UI=window.RenewalUI;
let page=1,member='',sort='newest';
function pager(total,size){const count=Math.max(1,Math.ceil(total/size));page=Math.max(1,Math.min(page,count));$('extra-count').textContent=`${total.toLocaleString('ko-KR')}개 · ${page} / ${count} 페이지`;$('extra-pages').innerHTML=pagination(page,count);return (page-1)*size;}
let characters=screen==='gallery'&&new URL(location.href).searchParams.get('tab')==='characters';
let galleryRows=[];
function draw(){
 if(screen==='news'){
  const all=member?data.groups[member]:Object.values(data.groups).flat(),seen=new Set(),rows=all.filter(r=>{const k=r.link||r.title;if(seen.has(k))return false;seen.add(k);return true;}).sort((a,b)=>new Date(b.pubDate)-new Date(a.pubDate));
  const start=pager(rows.length,10);$('news-check').textContent=data.statuses[member||'씨야'];$('extra-results').innerHTML=rows.slice(start,start+10).map(r=>{const date=new Date(r.pubDate),label=Number.isNaN(date.getTime())?'날짜 확인 중':date.toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});return `<article class="sa-news-row"><time>${label}</time><div><p class="sa-eyebrow">${esc(r.source||'뉴스')}</p><h2>${external(r.link,r.title,'sa-news-link')}</h2></div></article>`;}).join('')||UI.empty('등록된 기사가 없어요','다른 멤버의 소식도 살펴보세요.');
 }
 if(screen==='gallery'){
  galleryRows=[...(characters?data.characters:data.photos)];if(!characters)galleryRows.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(a.order||999)-(b.order||999));if(sort==='oldest')galleryRows.reverse();
  const start=pager(galleryRows.length,8);$('extra-results').innerHTML=galleryRows.slice(start,start+8).map((p,i)=>`<article class="sa-photo-card"><button class="sa-photo-button" data-photo="${start+i}"><img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy"></button><h3>${esc(p.title)}</h3><p class="sa-meta">${esc(p.date||p.member||'씨야')}</p></article>`).join('')||UI.empty('등록된 사진이 없어요','다른 목록을 살펴보세요.','사진 목록 보기');
 }
 if(screen==='fans'){
  const {cards}=require('../shared/fan-gallery'),rows=data.posts.filter(p=>!member||p.label===member||p.label.includes(member));const start=pager(rows.length,6);$('extra-results').innerHTML=rows.length?cards(rows.slice(start,start+6)):UI.empty();window.instgrm?.Embeds?.process();
 }
 UI.ready('extra-results');
}
if(['news','gallery','fans'].includes(screen)){
 if(characters){document.querySelector('.sa-gallery-feature').hidden=true;document.querySelectorAll('.sa-music-tabs a').forEach((a,i)=>{a.removeAttribute('aria-current');if(i===1)a.setAttribute('aria-current','page');});}
 const query=new URL(location.href).searchParams;sort=query.get('sort')==='oldest'?'oldest':'newest';if($('gallery-sort'))$('gallery-sort').value=sort;member=query.get('member')||'';if(!['','씨야','남규리','김연지','이보람'].includes(member))member='';page=Math.max(1,Math.floor(Number(query.get('page')))||1);
 function selected(){document.querySelectorAll('[data-extra-member]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.extraMember===member)));}selected();UI.watch('extra-results',{reset:()=>{member='';page=1;sort='newest';selected();draw();url();},cards:screen!=='news'});UI.loading('extra-results');requestAnimationFrame(()=>{try{draw();}catch{UI.error('extra-results');}});
 function url(){const u=new URL(location.href);u.searchParams.set('page',page);if(member)u.searchParams.set('member',member);else u.searchParams.delete('member');u.searchParams.set('sort',sort);history.replaceState(history.state,'',u);}
 $('extra-pages').onclick=e=>{const b=e.target.closest('[data-page]');if(!b||b.disabled)return;page=Number(b.dataset.page);draw();url();$('extra-count').scrollIntoView({block:'center'});};
 document.querySelectorAll('[data-extra-member]').forEach(b=>b.onclick=()=>{member=b.dataset.extraMember;page=1;selected();draw();url();});
 $('gallery-sort')?.addEventListener('change',e=>{sort=e.target.value;page=1;draw();url();});
}
if(screen==='gallery'){
 document.querySelectorAll('.sa-music-tabs a').forEach(a=>{if(new URL(a.href).pathname!==location.pathname)return;a.onclick=e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();characters=new URL(a.href).searchParams.get('tab')==='characters';page=1;UI.query({tab:characters?'characters':null,page:1});document.querySelector('.sa-gallery-feature').hidden=characters;document.querySelectorAll('.sa-music-tabs a').forEach(x=>{if(x===a)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current');});draw();};});
 const dialog=$('photo-viewer');let opener;
 function openPhoto(key){const row=key==='featured'?data.photos[0]:galleryRows[Number(key)];if(!row)return;dialog.querySelector('img').src=row.image;dialog.querySelector('img').alt=row.title;dialog.querySelector('figcaption').textContent=row.title;if(!dialog.open)dialog.showModal();}
 function closePhoto(){if(history.state?.renewalPhoto)history.back();else{UI.query({photo:null});dialog.close();}}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-photo]');if(!b)return;opener=b;const key=b.closest('.sa-gallery-feature')?'featured':b.dataset.photo,u=new URL(location.href);u.searchParams.set('photo',key);history.pushState({renewalPhoto:true},'',u);openPhoto(key);});
 dialog.querySelector('[data-photo-close]').onclick=closePhoto;
 dialog.addEventListener('cancel',e=>{e.preventDefault();closePhoto();});
 dialog.addEventListener('close',()=>opener?.focus({preventScroll:true}));
 addEventListener('popstate',()=>{const key=new URLSearchParams(location.search).get('photo');if(key!==null)openPhoto(key);else dialog.close();});
 requestAnimationFrame(()=>{const key=new URLSearchParams(location.search).get('photo');if(key!==null)openPhoto(key);});
}
if(screen==='fans'){const script=document.createElement('script');script.src='https://www.instagram.com/embed.js';script.async=true;script.onload=()=>window.instgrm?.Embeds?.process();document.head.append(script);}
const tabs=[...document.querySelectorAll('[data-panel]')];
function panel(id){const selected=tabs.find(b=>b.dataset.panel===id)||tabs[0];if(!selected)return;tabs.forEach(b=>{b.setAttribute('aria-selected',String(b===selected));b.tabIndex=b===selected?0:-1;});document.querySelectorAll('[data-panel-body]').forEach(p=>p.hidden=p.id!==selected.dataset.panel);}
panel(new URLSearchParams(location.search).get('tab'));
tabs.forEach((b,i)=>{b.onclick=()=>{panel(b.dataset.panel);UI.query({tab:b.dataset.panel});};b.onkeydown=e=>{const delta=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!delta&&e.key!=='Home'&&e.key!=='End')return;e.preventDefault();const next=e.key==='Home'?tabs[0]:e.key==='End'?tabs.at(-1):tabs[(i+delta+tabs.length)%tabs.length];next.click();next.focus();};});
$('term-search')?.addEventListener('input',e=>{const q=e.target.value.trim().normalize('NFKC').toLowerCase();let n=0;document.querySelectorAll('[data-term]').forEach(t=>{t.hidden=!t.dataset.term.normalize('NFKC').includes(q);if(!t.hidden)n++;});$('term-count').textContent=n+'개의 표현';UI.query({q:e.target.value});});
if($('term-search')){$('term-search').value=new URLSearchParams(location.search).get('q')||'';$('term-search').dispatchEvent(new Event('input'));}
if(screen==='recap'){
 let slide=0;const slides=[...document.querySelectorAll('[data-recap-slide]')];
 function show(n){slide=Math.max(0,Math.min(slides.length-1,n));slides.forEach((s,i)=>s.hidden=i!==slide);document.querySelectorAll('[data-recap-go]').forEach((b,i)=>{b.removeAttribute('aria-current');if(i===slide)b.setAttribute('aria-current','step');});$('recap-prev').disabled=slide===0;$('recap-next').disabled=slide===slides.length-1;$('recap-status').textContent=`${slide+1} / ${slides.length}`;UI.query({slide:slide+1});}
 show((Number(new URLSearchParams(location.search).get('slide'))||1)-1);
 $('recap-prev').onclick=()=>show(slide-1);$('recap-next').onclick=()=>show(slide+1);document.querySelectorAll('[data-recap-go]').forEach(b=>b.onclick=()=>show(Number(b.dataset.recapGo)));
 document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==='ArrowRight'){e.preventDefault();show(slide+1);}if(e.key==='ArrowLeft'){e.preventDefault();show(slide-1);}});
 let down;const stage=document.querySelector('.sa-recap-stage');stage.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};});stage.addEventListener('pointerup',e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.5)show(slide+(dx<0?1:-1));down=null;});stage.addEventListener('pointercancel',()=>down=null);
 $('recap-share').onclick=async()=>{const text='씨야와 함께한 2026년의 기록',url=location.href.split('#')[0];try{if(navigator.share)await navigator.share({title:'2026 SEEYA RECAP',text,url});else{await navigator.clipboard.writeText(url);$('recap-feedback').textContent='링크를 복사했어요. 로컬 주소는 같은 컴퓨터에서만 열 수 있어요.';}}catch(e){if(e.name!=='AbortError')$('recap-feedback').textContent='주소창의 링크를 복사해 주세요.';}};
 $('recap-save').onclick=async()=>{try{await document.fonts.ready;const c=document.createElement('canvas');c.width=1080;c.height=1350;const ctx=c.getContext('2d'),css=getComputedStyle(document.documentElement),ink=css.getPropertyValue('--plum-deep').trim(),paper=css.getPropertyValue('--surface-soft').trim();ctx.fillStyle=paper;ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle=css.getPropertyValue('--line-strong');ctx.lineWidth=3;ctx.strokeRect(40,40,1000,1270);ctx.fillStyle=ink;ctx.textAlign='center';ctx.font='500 32px Outfit';ctx.fillText('2026 · SEEYA ARCHIVE',540,170);ctx.font='700 52px "Noto Sans KR"';ctx.fillText('올해도 씨야와 함께한 우리',540,290);const stats=[[data.total,'올해 날짜로 등록된 기록'],[data.fanCount,'팬의 공개 게시물'],[data.all,'전체 아카이브 기록']];stats.forEach(([n,label],i)=>{ctx.font='700 100px Outfit';ctx.fillText(n.toLocaleString('ko-KR'),540,490+i*230);ctx.font='400 30px "Noto Sans KR"';ctx.fillText(label,540,550+i*230);});ctx.font='400 25px "Noto Sans KR"';ctx.fillText(`${data.today} 기준 · 연말 전 중간 집계`,540,1170);ctx.fillText('재생·방문 통계가 아닌 아카이브 등록 기록 기준',540,1220);await new Promise(resolve=>c.toBlob(blob=>{if(!blob){$('recap-feedback').textContent='이미지를 만들지 못했어요. 다시 시도해 주세요.';resolve();return;}const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download='seeya-recap-2026.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);$('recap-feedback').textContent='요약 이미지를 만들었어요. 저장된 파일을 확인해 주세요.';resolve();},'image/png'));}catch{$('recap-feedback').textContent='이미지를 만들지 못했어요. 다시 시도해 주세요.';}};
}

['recap-share','recap-save'].forEach(id=>{const b=$(id);if(b){const fn=b.onclick;b.onclick=()=>UI.busy(b,id==='recap-save'?'이미지 만드는 중…':'공유하는 중…',fn);}});
