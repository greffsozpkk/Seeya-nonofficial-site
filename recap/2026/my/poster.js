const family='"Outfit","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const brand='MY SEEYA · 2026',domain='seeya-fanpage.com';
const palette=getComputedStyle(document.documentElement);
const token=name=>palette.getPropertyValue('--'+name).trim();
const [white,soft,deep,plum,ink,muted,pink,line,warm]=
  ['surface','surface-soft','plum-deep','plum','ink','ink-muted','on-plum-muted','line','photo-warm'].map(token);

async function loadImage(src,remote=false){
  const img=new Image();
  let timer;
  if(remote){
    // Cross-origin thumbnails must be readable by canvas before PNG export.
    img.crossOrigin='anonymous';
    img.referrerPolicy='no-referrer';
    timer=setTimeout(()=>img.removeAttribute('src'),3500);
  }
  img.src=src;
  try{await img.decode();return img}catch{return null}
  finally{clearTimeout(timer)}
}
async function canvasImage(src){
  if(!src)return null;
  const url=new URL(src,location.href);
  if(url.origin===location.origin)return loadImage(src);
  if(url.origin!=='https://i.ytimg.com'||!/^\/vi\/[\w-]{11}\/hq(default|[0-3])\.jpg$/.test(url.pathname))return null;
  // Keep a selected frame. Only the default thumbnail has a larger equivalent.
  if(url.pathname.endsWith('/hqdefault.jpg')){
    const large=await loadImage(src.replace('/hqdefault.jpg','/maxresdefault.jpg'),true);
    if(large?.naturalWidth>=640)return large;
  }
  return loadImage(src,true);
}
const marks=Promise.all(['/assets/logo/seeya-logo-official.svg','/assets/renewal/seeya-archive-logo.svg'].map(canvasImage));
// All previews and exports of one set of answers share the same font loads.
const resources=new WeakMap();
function prepare(r){
  if(resources.has(r))return resources.get(r);
  const sample=JSON.stringify(r)+'올해의 노래 무대 기록 건 위 년부터 년째 함께한 공연 다시 꺼내 들은 곡 기억에 남는 순간 아카이브 기록 가장 많이 부른 노래 회 중 나의 씨야 리캡';
  const fonts=Promise.all([500,600,700,800].map(w=>document.fonts.load(w+' 32px '+family,sample).catch(()=>[])));
  const images=new Map();
  function image(src){
    if(!images.has(src)){
      images.set(src,canvasImage(src).then(img=>{
        if(!img)images.delete(src);
        return img;
      }));
    }
    return images.get(src);
  }
  const prepared={fonts,image};
  resources.set(r,prepared);
  return prepared;
}
async function surface(canvas,r,urls,height,scale=1){
  const {fonts,image}=prepare(r);
  const [images,logos]=await Promise.all([Promise.all(urls.map(image)),marks,fonts]);
  canvas.width=1080*scale;canvas.height=height*scale;
  const g=canvas.getContext('2d');
  g.scale(scale,scale);
  g.textBaseline='middle';
  function box(x,y,w,h,color,radius=0){
    g.beginPath();g.roundRect(x,y,w,h,radius);g.fillStyle=color;g.fill();
  }
  function picture(i,x,y,w,h,radius=0,align=.42,focusX=.5){
    box(x,y,w,h,warm,radius);
    const img=images[i];if(!img)return false;
    const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight);
    const dw=img.naturalWidth*scale,dh=img.naturalHeight*scale;
    g.save();g.clip();g.drawImage(img,x+(w-dw)*focusX,y+(h-dh)*align,dw,dh);g.restore();
    return true;
  }
  function font(size,weight=800){
    g.font=weight+' '+size+'px '+family;
  }
  function text(value,x,y,size,width,color=ink,weight=800,align='left'){
    let str=String(value).replace(/\s+/g,' ').trim();
    g.letterSpacing=size>=34?'-0.6px':'0px';
    font(size,weight);
    while(size>30&&g.measureText(str).width>width)font(--size,weight);
    if(g.measureText(str).width>width){
      const chars=Array.from(str);
      while(chars.length&&g.measureText(chars.join('')+'…').width>width)chars.pop();
      str=chars.join('')+'…';
    }
    g.fillStyle=color;g.textAlign=align;g.fillText(str,x,y);g.letterSpacing="0px";
  }
  function wrap(value,x,y,width,size,min,maxLines,color=ink,weight=800){
    const chars=Array.from(value.replace(/\s+/g,' ').trim());
    let lines;
    do{
      font(size,weight);lines=[''];
      for(const ch of chars){
        if(g.measureText(lines.at(-1)+ch).width>width)lines.push('');
        lines[lines.length-1]+=ch;
      }
      if(lines.length<=maxLines||size===min)break;
      size--;
    }while(size>=min);
    if(lines.length>maxLines)lines[maxLines-1]=Array.from(lines[maxLines-1]).slice(0,-1).join('')+'…';
    lines.slice(0,maxLines).forEach((s,i)=>text(s,x,y+(i-(Math.min(lines.length,maxLines)-1)/2)*size*1.21,size,width,color,weight));
  }
  function mark(img,x,cy,w,light,opacity=1){
    const layer=document.createElement('canvas');
    layer.width=w;layer.height=Math.round(w*img.naturalHeight/img.naturalWidth);
    const ctx=layer.getContext('2d');
    ctx.drawImage(img,0,0,w,layer.height);
    if(light){
      ctx.globalCompositeOperation='source-in';
      ctx.fillStyle=white;ctx.fillRect(0,0,w,layer.height);
    }
    g.save();g.globalAlpha=opacity;
    g.drawImage(layer,x,Math.round(cy-layer.height/2));g.restore();
  }
  const logo=(x,y,width,opacity)=>mark(logos[0],x,y,width,true,opacity);
  function cardLogo(dark,overPhoto){
    g.save();
    if(overPhoto){
      g.shadowColor='rgba(35,14,35,.85)';
      g.shadowBlur=8*scale;
      g.shadowOffsetY=2*scale;
    }
    mark(logos[1],1024-146,68,146,dark);
    g.restore();
  }
  function signature(y,dark,width=142){
    text(domain,1024,y,24,240,dark?white:plum,500,'right');
    mark(logos[1],1024-width,y+20+width*.23,width,dark);
  }
  box(0,0,1080,height,white);
  return {g,text,wrap,box,picture,logo,font,signature,cardLogo,markImage:(i,x,y,w)=>images[i]&&mark(images[i],x,y,w,true)};
}

export async function paint(canvas,r){
  const {g,text,wrap,box,picture,logo,font,signature}=await surface(canvas,r,[r.photo,r.song.img],1440);
  const {song,top,visits,members,note,name,year}=r;
  const {rank,count,date}=song.info;
  const cells=[['내가 기억하는 순간',r.moment&&r.moment.sub+' '+r.moment.title],['다시 보고 싶은 무대',r.stage?.title],
    ['다시 꺼내 들은 곡',r.again?.title],['내가 고른 투어 무대',r.tourSong?.title]].filter(x=>x[1]);
  const topH=top?118:0,cellH=144,cellsH=Math.ceil(cells.length/2)*cellH;
  const visitsH=visits.length?112:0,membersH=members?166:0;
  const room=canvas.height-topH-cellsH-visitsH-membersH-(note?160:150);
  const head=Math.min(room-176,560),h=room-head;
  const title=name?name+'의':'나의',suffix=name?'리캡':'씨야 리캡',since=year+'년부터 '+(2027-Number(year))+'년째';
  {
    box(0,0,430,head,deep);picture(0,430,0,650,head,0,.35);
    const cy=head/2;
    logo(56,cy-150,154);text(brand,56,cy-92,26,352,pink,600);
    let size=72;font(size);
    while(size>48&&g.measureText(title).width>352)font(--size);
    wrap(title,56,cy-16,352,size,48,2,white);
    text(suffix,56,cy+78,72,350,white);
    if(year)text(since,56,cy+155,30,352,white,500);
  }
  let y=head;
  box(0,y,1080,h,soft);
  const big=h>=360,art=Math.min(h-52,380),x=56+art+28,cy=y+h/2;
  picture(1,56,cy-art/2,art,art,14,.5,song.squareCrop?0:.5);
  const released=date.slice(5).replace('-','.')+'에 나온 노래예요.';
  const titleSize=Math.min(96,Math.floor(h*.38));
  const songLabel='내가 선택한 올해의 노래';
  if(big){
    const w=1024-x,cy1=cy-75;
    text(songLabel,x,cy1-72,30,w,plum,600);
    text(song.title,x,cy1+4,titleSize,w,deep);
    text(song.artist+' · '+song.album,x,cy1+83,32,w,muted,500);
    box(x,cy+46,w,rank?128:104,white,20);
    text('아카이브 기록',x+18,cy+72,30,w-36,plum,700);
    text(count?'올해 무대 기록 '+count+'건':released,x+18,cy+112,38,w-36);
    if(rank)text('무대에서 가장 많이 부른 노래 '+rank+'위',x+18,cy+152,30,w-36,muted,500);
  }else{
    text(songLabel,x,cy-titleSize*.55,29,400,plum,600);
    text(song.title,x,cy+27,titleSize,794-x,deep);
    if(count){
      text('올해 무대 기록',1024,cy-28,30,220,muted,500,'right');
      const end='건'+(rank?' · '+rank+'위':'');font(30,700);
      text(count,1024-g.measureText(end).width-4,cy+23,48,104,deep,800,'right');
      text(end,1024,cy+27,30,170,ink,700,'right');
    }else{
      text(released.slice(0,6),1024,cy-20,30,220,muted,500,'right');
      text('나온 노래예요.',1024,cy+20,30,220,muted,500,'right');
    }
  }
  y+=h;
  function separate(space){y+=space;box(0,y-1,1080,2,line)}
  if(top){
    text('4집 TOP 3',56,y+topH/2,30,166,plum,700);
    let left=236;
    font(37,700);
    const widths=top.map(t=>g.measureText(t.title).width);
    const total=widths.reduce((a,b)=>a+b);
    top.forEach((t,i)=>{
      const w=total<600?widths[i]+(600-total)/3:600*widths[i]/total;
      text('0'+(i+1),left,y+topH/2,26,45,plum,600);
      text(t.title,left+44,y+topH/2,37,w+6,ink,700);left+=w+64;
    });
    separate(topH);
  }
  if(cells.length){
    cells.forEach(([label,value],i)=>{
      const x=i%2?560:56,top=y+cellH*Math.floor(i/2),w=i%2===0&&i===cells.length-1?968:464;
      text(label,x,top+36,28,w,plum,600);
      font(30,700);
      if(g.measureText(value).width<=w)text(value,x,top+90,38,w,ink,700);
      else wrap(value,x,top+90,w,29,26,2,ink,700);
    });
    separate(cellsH);
  }
  if(visits.length){
    const mid=y+visitsH/2;
    text('함께한 공연',56,mid,30,180,plum,700);
    r.stops.forEach((s,i)=>{
      box(252+49*i,mid-20,40,40,line,20);
      if(visits.includes(s))box(252+49*i,mid-20,40,40,deep,20);
      else box(254+49*i,mid-18,36,36,white,18);
    });
    text('8회 중 '+visits.length+'회',660,mid,36,170);
    text(r.visitLabel,1024,mid,30,194,muted,500,'right');separate(visitsH);
  }
  if(members){
    members.forEach((m,i)=>{
      text(m.name,56+i*332,y+43,28,304,plum,600);
      wrap(m.title,56+i*332,y+102,304,34,28,2,ink,700);
    });
    separate(membersH);
  }
  box(0,y,1080,canvas.height-y,deep);
  {
    text(note?'DEAR SEEYA':brand,56,y+(note?34:75),26,540,pink,600);
    signature(y+34,true);
    if(note){
      font(48);
      wrap(note,56,y+98,782,g.measureText(note).width>782?36:48,30,2,white);
    }
  }
}
export function fileFor(canvas,id){
  return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(new File([b],'seeya-my-recap-2026-'+id+'.png',{type:'image/png'})):reject(Error('PNG')),'image/png'));
}
export function download(file){
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
export async function paintCard(canvas,r,c,scale=1){
  const {i,title,item,sub,fact,counters,label,dark}=c;
  const imgs=i===7?r.members.map(m=>m.img):[i===3?r.top[0].img:c.tourTitle||item?.img||r.photo];
  const {text,wrap,box,picture,signature,logo,cardLogo,markImage}=await surface(canvas,r,imgs,1350,scale);
  const bg=dark?deep:c.soft?soft:white,fg=dark?white:ink,accent=dark?pink:plum;
  box(0,0,1080,1350,bg);
  const center=(value,y,size,color=fg,w=800)=>text(value,540,y,size,952,color,w,'center');
  if(i===0){
    picture(0,0,0,1080,805,0,.34);
    text(label,56,865,30,968,pink,600);
    text(title,56,944,74,968,white);
    text('씨야와 함께한 한 해',56,1020,34,968,pink,500);
    box(56,1070,968,2,plum);
    const w=968/counters.length;
    counters.forEach(([k,v],j)=>{
      text(k,56+j*w,1128,30,w-12,pink,500);
      text(v,56+j*w,1193,56,w-12,white);
    });
  }else{
    text(label,56,68,28,968,accent,600);
    text(i===2?'내가 선택한 올해의 노래':title,56,152,64,968,fg,700);
    if(i===1||i===4){
      const landscape=i===4||item.wide;
      const h=landscape?544:786,y=landscape?335:220;
      if(!picture(0,56,y,968,h,28,i===4 ? .5 : .42)){
        box(56,y,968,h,deep,28);
        logo(350,y+h/2,380);
      }
      if(i===4)wrap(item.title,56,y+h+130,968,50,30,3,ink,700);
      else center(item.title,y+h+86,58);
      center(sub,y+h+(i===4?272:167),40,muted,500);
    }else if(i===2||i===5){
      picture(0,155,218,770,770,26,.5,item.squareCrop?0:.5);
      center(item.title,1045,64);center(sub,1118,35,muted,500);
      box(56,1165,968,96,soft,24);wrap(fact,80,1212,920,36,30,2,deep);
    }else if(i===3||i===7){
      (i===3?r.top:r.members).forEach((m,j)=>{
        const y=235+345*j;
        box(56,y,968,312,white,28);
        picture(i===3?0:j,80,y+24,264,264,18,.28);
        text(i===3?String(j+1).padStart(2,'0'):m.name,384,y+80,40,604,plum,700);
        if(i===7)wrap(m.title,384,y+199,604,48,26,4);
        else text(m.title,384,y+156,54,604);
        if(m.info?.count)text('올해 무대 기록 '+m.info.count+'건',384,y+238,34,604,muted,500);
      });
    }else if(i===6){
      if(sub)text(sub,56,242,40,960,pink,500);
      r.stops.forEach((s,j)=>{
        const x=177+(j%4)*242,y=407+Math.floor(j/4)*242,on=r.visits.includes(s);
        box(x-100,y-100,200,200,on?white:plum,100);
        if(!on)box(x-97,y-97,194,194,deep,97);
        text(s.date.slice(5).replace('-','.'),x,y-28,34,185,on?deep:white,700,'center');
        text(s.city,x,y+27,44,185,on?deep:white,800,'center');
      });
      markImage(0,56,item?964:1010,968);
      if(item)wrap(item.title,56,1208,968,42,30,3,white,700);
    }else{
      picture(0,56,220,968,r.note?747:906,24,.33);
      if(r.note)wrap(r.note,56,1086,968,60,30,3);
      text(sub,56,1228,32,968,muted,500);
    }
  }
  cardLogo(dark,i===0);
  text(brand,56,1300,26,540,accent,600);signature(1280,dark,98);
}
