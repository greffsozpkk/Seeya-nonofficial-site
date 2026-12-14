// Evaluated in an isolated blank Chrome tab, with the two design fonts preloaded.
async function draw(d){
 const c=document.createElement('canvas'),g=c.getContext('2d');
 const deep='#4e2238',plum='#8c4462',pink='#f6e6ee',soft='#fcf5f8',light='#f1d4e0',ink='#2a2025',muted='#6f6168';
 const cover=d.kind==='cover';
 c.width=cover?400:1200;c.height=cover?400:630;
 g.textBaseline='middle';
 function rect(x,y,w,h,r,bg,line){
  g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=bg;g.fill();
  if(line){g.strokeStyle=line;g.lineWidth=2;g.stroke();}
 }
 function font(n,w,latin){g.font=`${w} ${n}px ${latin?'Outfit,':''}Noto,sans-serif`;}
 function text(s,x,y,size,weight,color,width,latin=false,spacing=0,center=false){
  font(size,weight,latin);g.fillStyle=color;g.letterSpacing=spacing+'px';g.textAlign=center?'center':'left';
  g.fillText(s,x,y,width);g.letterSpacing='0px';
 }
 function wrap(s,width,size,weight,max){
  let lines;
  do{
   font(size,weight,false);
   lines=[''];
   for(const word of s.trim().split(/\s+/)){
    const test=(lines.at(-1)+' '+word).trim();
    if(g.measureText(test).width<=width)lines[lines.length-1]=test;
    else{
     if(lines.at(-1))lines.push('');
     for(const ch of word){
      if(g.measureText(lines.at(-1)+ch).width>width)lines.push('');
      lines[lines.length-1]+=ch;
     }
    }
   }
   if(lines.length<=max||size<=24)break;
   size-=2;
  }while(true);
  if(lines.length>max){lines.length=max;lines[max-1]=lines[max-1].slice(0,-1)+'…';}
  return {lines,size,height:lines.length*size*1.35};
 }
 function paragraph(block,x,y,color,weight,width){
  block.lines.forEach((s,i)=>text(s,x,y+(i+.5)*block.size*1.35,block.size,weight,color,width));
 }
 const img=new Image();
 if(d.image){img.src=d.image;await img.decode().catch(()=>{});}
 const loaded=img.naturalWidth>0;
 function picture(x,y,w,h,r,fill=false){
  if(!loaded)return;
  const scale=(fill?Math.max:Math.min)(w/img.width,h/img.height),a=img.width*scale,b=img.height*scale;
  g.save();g.beginPath();g.roundRect(x,y,w,h,r);g.clip();g.imageSmoothingQuality='high';
  g.drawImage(img,x+(w-a)/2,y+(h-b)/2,a,b);g.restore();
 }
 rect(0,0,c.width,c.height,0,d.kind==='home'?deep:d.kind==='today'?soft:'#fff');
 if(cover){
  if(loaded)picture(0,0,400,400,0,true);
  else{
   rect(0,0,400,400,0,deep);
   text('SEEYA',36,65,26,600,light,325,true,4);
   paragraph(wrap(d.title,330,44,800,4),35,110,'white',800,330);
  }
 }else if(d.kind==='home'){
  text('SEEYA UNOFFICIAL ARCHIVE',100,133,22,600,light,580,true,4);
  text('씨야의 모든 순간을',100,232,64,800,'white',586);
  text('간직한 곳',100,316,64,800,'white',586);
  text(d.desc,100,414,26,400,light,594);
  text('seeya-fanpage.com',100,506,22,500,light,520,true);
  rect(738,135,360,360,28,'#61384d');
  picture(750,147,336,336,0);
 }else if(d.kind==='record'){
  rect(72,157,560,315,24,loaded?'#f5ede9':'#e9d8cc');
  if(loaded)picture(72,157,560,315,24,d.imageFit==='fill');
  else text(d.type,352,313,52,800,deep,495,false,0,true);
  const block=wrap(d.title,424,46,800,5),source=wrap(d.source,424,22,400,2);
  const top=(630-block.height-source.height-212)/2;
  font(22,700,false);const w=g.measureText(d.type).width+32;
  rect(680,top,w,42,10,pink);
  text(d.type,696,top+20,22,700,plum,w-29);
  text(d.member,694+w,top+20,22,700,plum,410-w);
  text(d.date,680,top+80,30,600,muted,420,true);
  paragraph(block,680,top+116,ink,800,424);
  paragraph(source,680,top+131+block.height,muted,400,424);
  text('SEEYA ARCHIVE · 기록 찾기',680,top+194+block.height+source.height,20,600,plum,420,true,2);
 }else if(d.kind==='today'){
  text(d.exact?'ON THIS DAY':'AROUND THIS DAY',100,164,22,600,plum,420,true,4);
  text(d.date,92,297,160,700,deep,414,true,-3);
  text(d.exact?'오늘, 그때의 씨야':'이번 주의 씨야',100,438,32,800,ink,420);
  const b=wrap(d.title,472,34,800,4),top=202-b.height/2;
  rect(555,top,548,b.height+108,24,'white','#eedde5');
  text(d.label,590,top+45,22,600,muted,470,true);
  paragraph(b,590,top+75,ink,800,472);
  text('오늘의 추천곡',557,top+b.height+160,26,700,plum,156);
  text('「'+d.song+'」',720,top+b.height+160,26,400,ink,380);
  text('SEEYA ARCHIVE · seeya-fanpage.com',557,top+b.height+225,20,600,plum,536,true,2);
 }else{
  rect(0,0,1200,16,0,deep);
  const head=wrap(d.title,550,60,800,3),desc=wrap(d.desc,550,26,400,3),top=(630-head.height-desc.height-153)/2;
  text(d.eye,100,top+13,22,600,plum,550,true,3);
  paragraph(head,100,top+56,ink,800,550);
  paragraph(desc,100,top+76+head.height,muted,400,550);
  text('SEEYA ARCHIVE',100,top+133+head.height+desc.height,20,600,plum,540,true,3);
  rect(700,115,400,400,28,soft,'#eedde5');
  picture(712,127,376,376,20);
 }
 return {loaded,url:d.out.endsWith('.png')?c.toDataURL():c.toDataURL('image/jpeg',.9)};
}
