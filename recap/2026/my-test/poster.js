const plum='#8c4462',deep='#4e2238',ink='#2a2025',muted='#705865';
const family='"Outfit", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

async function image(src){
  const img=new Image();img.src=src;await img.decode();return img;
}
function crop(ctx,img,x,y,w,h,align=.42){
  const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight);
  const dw=img.naturalWidth*scale,dh=img.naturalHeight*scale;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  ctx.drawImage(img,x+(w-dw)/2,y+(h-dh)*align,dw,dh);ctx.restore();
}
export async function paint(c,r){
  const logo=document.querySelector('#logo');
  const sample=JSON.stringify(r)+'올해의 노래 기억에 남는 순간 무대 다시 꺼내 들은 곡 나의 리캡 함께한 공연';
  const [photo,art]=await Promise.all([image(r.img),image(r.song.img),logo.decode(),
    Promise.allSettled([500,700,800].map(weight=>document.fonts.load(weight+' 34px '+family,sample)))]);
  const story=r.story;
  c.width=1080;c.height=story?1920:1350;
  const g=c.getContext('2d');
  g.imageSmoothingQuality='high';g.textBaseline='middle';
  function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
  function rule(y){rect(54,y,972,2,'#eedde5')}
  function text(str,x,y,width,size,weight=700,color=ink,align='left'){
    g.textAlign=align;g.fillStyle=color;
    do{g.font=weight+' '+size--+'px '+family}while(g.measureText(str).width>width&&size>22);
    g.fillText(str,x,y,width);
  }
  function wrap(str,x,y,width,size,color){
    const chars=Array.from(str.replace(/\s+/g,' ').trim());
    g.font='700 '+size+'px '+family;
    if(g.measureText(chars.join('')).width<=width)return text(chars.join(''),x,y,width,size,700,color,'center');
    let cut=Math.ceil(chars.length/2);
    for(let j=0;j<5;j++){
      const at=[cut+j,cut-j].find(k=>chars[k]===' ');
      if(at){cut=at;break}
    }
    [chars.slice(0,cut),chars.slice(cut)].forEach((s,i)=>text(s.join('').trim(),x,y+(i-.5)*(size+9),width,size,700,color,'center'));
  }
  rect(0,0,c.width,c.height,'#fff');
  const header=story?172:104,hero=story?654:407;
  g.drawImage(logo,46,header-100,194,88);
  text('MY SEEYA   /   2026',1026,header-49,720,32,700,plum,'right');
  // Preserve the whole photo on the shorter print and for portrait uploads.
  const split=!story||photo.naturalWidth/photo.naturalHeight<1.34;
  if(split){
    rect(0,header,1080,hero,deep);
    const scale=Math.min(670/photo.naturalWidth,hero/photo.naturalHeight);
    const w=photo.naturalWidth*scale,h=photo.naturalHeight*scale,x=1080-w;
    g.drawImage(photo,x,header+(hero-h)/2,w,h);
    text('✦   2026',48,header+hero*.26,x-80,38,700,'#f1d4e0');
    wrap(r.name+'의 리캡',x/2,header+hero*.51,x-72,48,'white');
    text(r.who,x/2,header+hero*.78,x-66,26,500,'#f1d4e0','center');
  }else crop(g,photo,0,header,1080,hero,.19);
  const edge=header+hero;
  if(!split){
  const shade=g.createLinearGradient(0,edge-hero*.56,0,edge);
  shade.addColorStop(0,'rgba(28,10,21,0)');shade.addColorStop(1,'rgba(28,10,21,.83)');
  rect(0,edge-hero*.56,1080,hero*.56,shade);
  text(r.name+'의 리캡',54,edge-104,972,62,800,'white');
  text(r.who,56,edge-41,965,29,500,'white');
  }
  const band=story?215:156;
  rect(0,edge,1080,band,'#fcf5f8');
  const mid=edge+band/2,sz=story?154:114;
  crop(g,art,54,mid-sz/2,sz,sz);
  text('올해의 노래   /   '+r.song.sub.split(' · ')[0],78+sz,mid-30,934-sz,28,700,plum);
  text(r.song.title,78+sz,mid+24,934-sz,story?53:47,800,deep);
  let y=edge+band;
  const row=story?109:88;
  text('4집 TOP 3',54,y+row/2,158,29,700,plum);
  r.top.forEach((song,j)=>{
    const x=231+j*269;
    text('0'+(j+1),x,y+row/2,40,24,700,plum);
    text(song,x+44,y+row/2,212,31,700,ink);
  });
  y+=row;rule(y);
  const items=[['기억에 남는 순간',r.moment],['올해의 무대',r.stage],['다시 꺼내 들은 곡',r.again],['THE FAN',r.tour]];
  const cell=story?134:110;
  items.forEach(([k,v],i)=>{
    const x=i%2?563:54,top=y+Math.floor(i/2)*cell;
    text(k,x,top+cell*.3,466,26,700,plum);
    text(v,x,top+cell*.7,466,story?36:33);
  });
  y+=cell*2;rule(y);
  if(r.cities.length){
    const stops=r.cities;
    const h=story?114:91;
    text('함께한 공연',54,y+h/2,170,27,700,plum);
    const lines=stops.length>4?[stops.slice(0,4),stops.slice(4)]:[stops];
    lines.forEach((line,i)=>text(line.join('   ·   '),230,y+h/2+(i-(lines.length-1)/2)*36,800,27,500,muted));
    y+=h;rule(y);
  }
  const mh=story?156:117;
  r.members.forEach(([n,v],j)=>{
    const x=210+j*330;
    text(n,x,y+mh*.32,300,26,700,plum,'center');text(v,x,y+mh*.68,303,29,700,ink,'center');
  });
  y+=mh;
  rect(0,y,1080,c.height-y,deep);
  const end=c.height-y-(story?68:0);
  text('✦    DEAR SEEYA    ✦',540,y+end*.22,962,23,700,'#f1d4e0','center');
  wrap(r.note,540,y+end*.63,960,story?39:35,'white');
}
export function download(canvas,format){
  const a=document.createElement('a');
  a.href=canvas.toDataURL('image/png');a.download='MY-SEEYA-2026-'+format+'.png';
  document.body.append(a);a.click();a.remove();
}
