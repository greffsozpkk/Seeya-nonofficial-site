'use strict';
const {esc,external,pagination}=require('./model');
const screen=document.body.dataset.screen,$=id=>document.getElementById(id),data=JSON.parse($('renewal-extra-data')?.textContent||'{}');
const UI=window.RenewalUI;
let page=1,member='',sort='newest';
function pager(total,size){const count=Math.max(1,Math.ceil(total/size));page=Math.max(1,Math.min(page,count));$('extra-count').textContent=`${total.toLocaleString('ko-KR')}개 · ${page} / ${count} 페이지`;$('extra-pages').innerHTML=pagination(page,count);return (page-1)*size;}
let characters=screen==='gallery'&&new URL(location.href).searchParams.get('tab')==='characters';
let galleryRows=[];
function fanEmbedFailed(){
 $('fan-embed-notice').hidden=false;
 $('extra-results').classList.add('sa-embed-failed');
}
function renderFanEmbeds(){
 if(!window.instgrm?.Embeds?.process)return;
 try{window.instgrm.Embeds.process();}catch{fanEmbedFailed();}
}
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
  const {cards,PAGE_SIZE}=require('../shared/fan-gallery'),rows=data.posts.filter(p=>!member||p.label===member||p.label.includes(member));const start=pager(rows.length,PAGE_SIZE);
  $('extra-results').innerHTML=rows.length?cards(rows.slice(start,start+PAGE_SIZE)):UI.empty();
  renderFanEmbeds();
 }
 UI.ready('extra-results');
}
if(['news','gallery','fans'].includes(screen)){
 if(characters){document.querySelector('.sa-gallery-feature').hidden=true;document.querySelectorAll('.sa-music-tabs a').forEach((a,i)=>{a.removeAttribute('aria-current');if(i===1)a.setAttribute('aria-current','page');});}
 const query=new URL(location.href).searchParams;sort=query.get('sort')==='oldest'?'oldest':'newest';if($('gallery-sort'))$('gallery-sort').value=sort;member=query.get('member')||'';if(!['','씨야','남규리','김연지','이보람'].includes(member))member='';page=Math.max(1,Math.floor(Number(query.get('page')))||1);
 function selected(){document.querySelectorAll('[data-extra-member]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.extraMember===member)));}selected();UI.watch('extra-results',{reset:()=>{member='';page=1;sort='newest';selected();draw();url();},cards:screen!=='news'});
 if(screen==='fans')draw();
 else{UI.loading('extra-results');requestAnimationFrame(()=>{try{draw();}catch{UI.error('extra-results');}});}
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
if(screen==='fans'){const script=document.createElement('script');script.src='https://www.instagram.com/embed.js';script.async=true;script.onerror=fanEmbedFailed;script.onload=()=>window.instgrm?.Embeds?.process?renderFanEmbeds():fanEmbedFailed();document.head.append(script);}
const tabs=[...document.querySelectorAll('[data-panel]')];
function panel(id){const selected=tabs.find(b=>b.dataset.panel===id)||tabs[0];if(!selected)return;tabs.forEach(b=>{b.setAttribute('aria-selected',String(b===selected));b.tabIndex=b===selected?0:-1;});document.querySelectorAll('[data-panel-body]').forEach(p=>p.hidden=p.id!==selected.dataset.panel);}
panel(new URLSearchParams(location.search).get('tab')||document.querySelector('[data-default-about-panel]')?.dataset.defaultAboutPanel);
if(screen==='about')require('./about-client');
tabs.forEach((b,i)=>{b.onclick=()=>{panel(b.dataset.panel);UI.query({tab:b.dataset.panel});};b.onkeydown=e=>{const delta=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!delta&&e.key!=='Home'&&e.key!=='End')return;e.preventDefault();const next=e.key==='Home'?tabs[0]:e.key==='End'?tabs.at(-1):tabs[(i+delta+tabs.length)%tabs.length];next.click();next.focus();};});
$('term-search')?.addEventListener('input',e=>{const q=e.target.value.trim().normalize('NFKC').toLowerCase();let n=0;document.querySelectorAll('[data-term]').forEach(t=>{t.hidden=!t.dataset.term.normalize('NFKC').includes(q);if(!t.hidden)n++;});$('term-count').textContent=n+'개의 표현';UI.query({q:e.target.value});});
if($('term-search')){$('term-search').value=new URLSearchParams(location.search).get('q')||'';$('term-search').dispatchEvent(new Event('input'));}
