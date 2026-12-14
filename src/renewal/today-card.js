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
