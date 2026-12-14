(()=>{
'use strict';
const $=id=>document.getElementById(id),sheet=$('today-sheet'),send=$('share-send'),copy=$('share-copy');
const event=(name,fields={})=>window.gtag?.('event',name,fields);
let toastTimeout;
function toast(message){
 const box=$('share-toast');box.textContent=message;box.hidden=false;
 clearTimeout(toastTimeout);
 toastTimeout=setTimeout(()=>{box.hidden=true;box.textContent='';},2000);
}
function shareURL(){
 const id=new URLSearchParams(location.search).get('record');
 const path=sheet?'/today/':'/archive/record/'+encodeURIComponent(id)+'/';
 return 'https://seeya-fanpage.com'+path+'?utm_source=fan_share&utm_medium='+(sheet?'today_card':'record');
}
copy.onclick=async()=>{
 const url=shareURL();
 try{
  if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(url);
  else{
   const field=document.createElement('textarea');
   field.value=url;copy.parentElement.append(field);field.select();
   try{if(!document.execCommand('copy'))throw Error('clipboard');}
   finally{field.remove();copy.focus();}
  }
  toast('링크를 복사했어요');event('link_copy',{page:sheet?'today':'record'});
 }catch{window.prompt('이 링크를 복사해 주세요.',url);}
};
if(!sheet){
 send.hidden=typeof navigator.share!=='function';
 send.onclick=async()=>{
  try{await navigator.share({title:$('detail-title').textContent,url:shareURL()});}
  catch(e){if(e.name!=='AbortError')toast('링크 복사를 이용해 주세요.');}
 };
}else{
 const opener=$('today-card-open'),save=$('today-save'),img=$('today-image'),state=$('today-card-state');
 const choices=[...sheet.querySelectorAll('[role=radio]')],cache=new Map();
 const d=JSON.parse($('today-share-data').textContent);
 let shape='story',revision=0,url,shared;
 async function render(next){
  shape=next;
  const token=++revision;
  choices.forEach(b=>{
   const selected=b.dataset.shape===next;
   b.setAttribute('aria-checked',String(selected));b.tabIndex=selected?0:-1;
  });
  save.disabled=true;send.hidden=true;shared=null;img.hidden=true;
  state.parentElement.setAttribute('aria-busy','true');
  state.hidden=false;state.textContent='카드를 만들고 있어요…';
  try{
   if(!cache.has(next))cache.set(next,todayCard(d,next));
   const blob=await cache.get(next);
   if(token!==revision||!sheet.open)return;
   if(url)URL.revokeObjectURL(url);
   url=URL.createObjectURL(blob);
   img.src=url;img.alt=`${d.date} 오늘의 씨야 · ${d.fortune} · 「${d.song}」 · ${d.record?.title||''}`;
   img.hidden=false;state.hidden=true;save.disabled=false;
   const name=`seeya-today-${d.date.replaceAll('-','')}-${next}.png`;
   save.dataset.filename=name;
   if(navigator.share&&navigator.canShare&&typeof File==='function'){
    const files=[new File([blob],name,{type:'image/png'})];
    if(navigator.canShare({files})){shared={files,url:shareURL()};send.hidden=false;}
   }
  }catch{
   if(token!==revision)return;
   cache.delete(next);state.hidden=false;state.textContent='카드를 만들지 못했어요. 모양을 다시 선택해 주세요.';
  }finally{if(token===revision)state.parentElement.setAttribute('aria-busy','false');}
 }
 opener.onclick=()=>{
  sheet.showModal();$('today-close').focus();sheet.scrollTop=0;
  event('today_card_open');render('story');
 };
 $('today-close').onclick=()=>sheet.close();
 sheet.onclose=()=>{
  revision++;if(url)URL.revokeObjectURL(url);url=null;
  img.removeAttribute('src');shared=null;$('share-toast').hidden=true;
  opener.focus({preventScroll:true});
 };
 choices.forEach((b,i)=>{
  b.onclick=()=>render(b.dataset.shape);
  b.onkeydown=e=>{
   if(!['ArrowLeft','ArrowUp','ArrowRight','ArrowDown','Home','End'].includes(e.key))return;
   e.preventDefault();const target=choices[e.key==='Home'?0:e.key==='End'?1:1-i];
   target.focus();target.click();
  };
 });
 send.onclick=async()=>{
  if(!shared)return;
  const current=shape;send.disabled=true;
  try{await navigator.share(shared);event('today_card_share',{shape:current,method:'web_share'});}
  catch(e){if(e.name!=='AbortError')toast('이미지 저장이나 링크 복사를 이용해 주세요.');}
  finally{send.disabled=false;}
 };
 save.onclick=()=>{
  const a=document.createElement('a');
  const ios=/iPhone|iPod|iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(ios||!('download' in a)){
   const popup=window.open('','_blank');
   if(popup){
    popup.opener=null;
    const doc=popup.document;doc.documentElement.lang='ko';doc.title='오늘의 씨야';
    const viewport=doc.createElement('meta');viewport.name='viewport';viewport.content='width=device-width,initial-scale=1';doc.head.append(viewport);
    const p=doc.createElement('p');p.textContent='길게 눌러 저장하세요';p.style.cssText='text-align:center;color:#4e2238;font:600 16px sans-serif';
    const photo=doc.createElement('img');photo.alt=img.alt;photo.src=url;photo.style.cssText='display:block;max-width:100%;max-height:88vh;margin:auto';
    doc.body.append(p,photo);
   }else{state.hidden=false;state.textContent='이미지를 길게 눌러 저장하세요.';}
  }else{
   a.href=url;a.download=save.dataset.filename;document.body.append(a);a.click();a.remove();
  }
  event('today_card_save',{shape});
 };
}

})();
