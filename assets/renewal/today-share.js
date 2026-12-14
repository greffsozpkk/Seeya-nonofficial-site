(()=>{
'use strict';
// Same export path as the concert poster: draw offscreen at full size, then encode once.
async function todayCard(d,shape){
 const story=shape==='story',canvas=document.createElement('canvas');
 canvas.width=1080;canvas.height=story?1920:1080;
 const g=canvas.getContext('2d'),pic=new Image();
 const ink='#2a2025',deep='#4e2238',plum='#8c4462',muted='#6f6168',light='#f1d4e0';
 const kr='"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
 const latin='"Outfit",'+kr;
 const weekday='일월화수목금토'[new Date(d.date+'T00:00:00Z').getUTCDay()]+'요일';
 const day=d.date.slice(5).replace('-','.'),r=d.record;
 if(story&&d.cover&&new URL(d.cover,location.href).origin===location.origin)pic.src=d.cover;
 const fonts=document.fonts;
 if(fonts){
  const sample=[r?.title,r?.source,r?.type,d.fortune,...d.keywords,d.song,d.album,weekday,'오늘의 씨야 이번 주의 기록 「」'].join(' ');
  await Promise.allSettled([fonts.load('700 48px Outfit','12.09 TODAY'),fonts.load('600 32px Outfit','SEEYA ARCHIVE'),
   ...[400,700,800].map(w=>fonts.load(w+' 44px '+kr,sample))]);
  await fonts.ready;
 }
 if(pic.src)await pic.decode().catch(()=>{});
 g.textBaseline='middle';
 function box(x,y,w,h,color,r=40,line=false){
  g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill();
  if(line){g.strokeStyle='#eedde5';g.lineWidth=3;g.stroke();}
 }
 function font(size,weight,en){g.font=weight+' '+size+'px '+(en?latin:kr);}
 function text(str,x,y,size,weight,color,width,en=false,spacing=0,center=false){
  font(size,weight,en);g.fillStyle=color;g.letterSpacing=spacing+'px';g.textAlign=center?'center':'left';
  while(g.measureText(str).width>width&&size>26)font(--size,weight,en);
  g.fillText(str,x,y,width);g.letterSpacing='0px';
 }
 function heading(str,x,y,color=plum){text(str,x,y,28,600,color,835,true,4);}
 function title(str,x,y,width){
  let lines,size=46;
  do{
   lines=[''];font(size,800,false);
   for(const token of str.split(/\s+/)){
    const joined=(lines.at(-1)+' '+token).trim();
    if(g.measureText(joined).width<=width)lines[lines.length-1]=joined;
    else{
     if(lines.at(-1))lines.push('');
     for(const ch of token){
      if(g.measureText(lines.at(-1)+ch).width>width)lines.push('');
      lines[lines.length-1]+=ch;
     }
    }
   }
   if(lines.length<=2||size<=30)break;
   size-=2;
  }while(true);
  if(lines.length>2)lines=[lines[0],lines.slice(1).join(' ')];
  lines.forEach((l,i)=>text(l,x,y+(i-(lines.length-1)/2)*size*1.35,size,800,ink,width));
 }
 const memory=d.exact?'ON THIS DAY':'이번 주의 씨야';
 const recTitle=r?.title||'다시 만나고 싶은 씨야의 순간을 찾아봐요';
 const brand='SEEYA ARCHIVE · UNOFFICIAL FAN ARCHIVE';
 box(0,0,1080,canvas.height,'#fcf5f8',0);
 if(story){
  box(0,0,1080,500,deep,0);
  heading("TODAY’S SEEYA",72,104,light);
  text(day,64,248,192,700,'white',920,true,-4);
  text(weekday+' · 오늘의 씨야',72,404,40,700,light,920);
  box(60,560,960,340,'white',42,true);
  heading(memory+(r?' · '+r.year:''),108,628);
  title(recTitle,108,730,864);
  text(r?r.type+' · '+r.source:'SEEYA ARCHIVE',108,834,34,400,muted,864);
  box(60,940,960,348,'white',42,true);
  heading("TODAY’S FORTUNE",108,1008);
  text(d.fortune,108,1098,52,800,ink,860);
  let left=108;
  const chipMax=(864-(d.keywords.length-1)*18)/Math.max(1,d.keywords.length);
  d.keywords.forEach(k=>{
   font(33,700,false);const w=Math.min(chipMax,g.measureText(k).width+48);
   box(left,1168,w,68,'#f6e6ee',18);
   text(k,left+24,1200,33,700,plum,w-48);left+=w+18;
  });
  box(60,1328,960,270,deep,42);
  const hasArt=pic.naturalWidth>0;
  if(hasArt){
   g.save();g.beginPath();g.roundRect(108,1382,162,162,28);g.clip();g.drawImage(pic,108,1382,162,162);g.restore();
  }
  const x=hasArt?308:108;
  heading('SONG FOR TODAY',x,1393,light);
  text('「'+d.song+'」',x,1465,46,800,'white',973-x);
  text(d.album,x,1536,34,400,light,973-x);
  text(brand,540,1742,27,600,plum,945,true,3,true);
  text('seeya-fanpage.com',540,1810,34,600,muted,920,true,0,true);
 }else{
  heading("TODAY’S SEEYA",70,87);
  text(day,64,201,142,700,deep,620,true,-2);
  text(weekday,705,230,36,700,plum,310);
  box(70,316,940,200,'white',35,true);
  heading("TODAY’S FORTUNE",110,376);
  text(d.fortune,110,454,46,800,ink,860);
  box(70,548,940,206,deep,35);
  heading('SONG FOR TODAY',110,605,light);
  text('「'+d.song+'」',110,667,43,800,'white',860);
  text(d.album,110,718,30,400,light,860);
  text((d.exact?'그날의 씨야':memory)+(r?' · '+r.year:''),70,822,30,700,plum,920);
  text(recTitle,70,872,34,700,ink,940);
  text(brand,70,964,24,600,plum,940,true,2);
  text('seeya-fanpage.com',70,1012,29,600,muted,920,true);
 }
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG')),'image/png'));
}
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
