'use strict';
const T=require('../shared/christmas-tree');
// One visible grapheme per submitted grapheme, never repeat a message to fill the cone.
const TURNS=14;
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ko',{granularity:'grapheme'}):null;
function messageChars(text){return (segmenter?Array.from(segmenter.segment(text),s=>s.segment):Array.from(text)).filter(ch=>ch.trim());}
function model(entries){
 const glyphs=[],points=[];
 for(const e of entries){
  const start=glyphs.length,chars=messageChars(e.message);
  chars.forEach((ch,j)=>{
   // The first spiral grows from tip to base. Offset later spirals and
   // distribute even a short new line across the existing silhouette.
   const layer=Math.floor(glyphs.length/T.TREE_GOAL),index=glyphs.length%T.TREE_GOAL;
   const slot=layer?(index*137)%T.TREE_GOAL:index;
   const t=Math.sqrt((slot+(.5+layer*Math.SQRT2)%1)/T.TREE_GOAL);
   const r=18+Math.pow(t,.92)*318,a=t*Math.PI*2*TURNS+layer*2.39996323;
   glyphs.push({id:e.id,ch,t,r,a,row:Math.floor(t*TURNS),j});
  });
  const anchor=glyphs[start+Math.floor(chars.length/2)];
  if(anchor)points.push({id:e.id,t:anchor.t,r:anchor.r,a:anchor.a,glyphIndex:start+Math.floor(chars.length/2)});
 }
 const size=Math.max(9,44*Math.sqrt(T.TREE_GOAL/Math.max(T.TREE_GOAL,glyphs.length)));
 return {glyphs,points,size,complete:glyphs.length>=T.TREE_GOAL};
}
function countLabel(lines,count){
 const status=count<T.TREE_GOAL?`완성까지 ${T.TREE_GOAL-count}자`:'트리 완성';
 return `${status} · ${lines.toLocaleString('ko-KR')}소절 · 누적 ${count.toLocaleString('ko-KR')}자`;
}
function project(t,r,a){const z=Math.cos(a)*r,scale=1+z/1800;return {x:500+Math.sin(a)*r*scale,y:210+t*590+z*.13,z,scale,front:(Math.cos(a)+1)/2};}
// A double-sided folded star. Rotate its tips and raised centres about the
// same vertical axis as the letters, without adding any selectable glyphs.
function starFacets(angle){
 const cos=Math.cos(angle),sin=Math.sin(angle);
 function turn(x,y,z){return {x:x*cos+z*sin,y,z:z*cos-x*sin};}
 const rim=Array.from({length:10},(_,i)=>{
  const a=i*Math.PI/5,r=i%2?22:49;
  return turn(r*Math.sin(a),-r*Math.cos(a),0);
 });
 const facets=[];
 for(const side of [1,-1]){
  const center=turn(0,0,side*27);
  for(let i=0;i<10;i++){
   const a=rim[i],b=rim[(i+side+10)%10];
   const dx=a.x-center.x,dz=a.z-center.z,ex=b.x-center.x,ez=b.z-center.z;
   const nx=a.y*ez-dz*b.y,ny=dz*ex-dx*ez,nz=dx*b.y-a.y*ex;
   if(nz<=0)continue;
   const light=Math.max(0,(-.55*nx-.62*ny+.56*nz)/Math.hypot(nx,ny,nz));
   facets.push({a,b,center,light,depth:a.z+b.z+center.z});
  }
 }
 return facets.sort((a,b)=>a.depth-b.depth);
}
function drawStar(c,angle){
 c.save();c.translate(500,157);
 const halo=c.createRadialGradient(0,0,0,0,0,94);
 halo.addColorStop(0,'#ffda806b');halo.addColorStop(.48,'#ffc66824');halo.addColorStop(1,'#ffb64100');
 c.fillStyle=halo;c.fillRect(-94,-94,188,188);
 c.lineJoin='round';c.lineWidth=.85;c.strokeStyle='#ffe8a4aa';
 for(const {a,b,center,light} of starFacets(angle)){
  const gold=c.createLinearGradient(center.x,0,(a.x+b.x)/2,(a.y+b.y)/2);
  gold.addColorStop(0,`hsl(44 100% ${61+light*34}%)`);
  gold.addColorStop(1,`hsl(${32+light*15} 90% ${42+light*35}%)`);
  c.fillStyle=gold;c.beginPath();c.moveTo(center.x,0);c.lineTo(a.x,a.y);c.lineTo(b.x,b.y);c.closePath();
  c.fill();c.stroke();
 }
 c.restore();
}
const letterSprites=new Map();
function sprite(ch,color){
 const key=ch+color;if(letterSprites.has(key))return letterSprites.get(key);
 const tile=document.createElement('canvas');tile.width=48;tile.height=48;const pen=tile.getContext('2d');pen.textAlign='center';pen.textBaseline='middle';pen.fillStyle=color;pen.font='500 36px "Malgun Gothic", sans-serif';pen.fillText(ch,24,24);letterSprites.set(key,tile);return tile;
}
function scene(canvas,entries,songs,{exporting=false,highlight=null,angle=0,time=0,geometry=null}={}){
 const c=canvas.getContext('2d'),w=1000,h=1000;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 c.clearRect(0,0,w,h);c.fillStyle='#060b10';c.fillRect(0,0,w,h);
 const haze=c.createRadialGradient(500,650,20,500,620,510);haze.addColorStop(0,'#143b303d');haze.addColorStop(.65,'#0e201e15');haze.addColorStop(1,'#060b1000');c.fillStyle=haze;c.fillRect(0,0,w,h);
 let seed=28;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<130;i++){const x=rand()*w,y=(rand()*h+time*(4+rand()*9))%h,r=rand()*1.4+.4;c.globalAlpha=.18+rand()*.4;c.fillStyle='#e7eef5';c.beginPath();c.arc(x+Math.sin(time*.2+i)*5,y,r,0,Math.PI*2);c.fill();}c.globalAlpha=1;
 const ground=c.createRadialGradient(500,870,15,500,870,360);ground.addColorStop(0,'#b9dec916');ground.addColorStop(1,'#b9dec900');c.save();c.translate(0,655);c.scale(1,.25);c.fillStyle=ground;c.fillRect(0,0,1000,1000);c.restore();
 drawStar(c,angle);
 const g=geometry||model(entries),paint=[];
 for(const letter of g.glyphs){const a=letter.a+angle,p=project(letter.t,letter.r,a);paint.push({...p,letter,a});}
 const points=g.points.map(p=>({...project(p.t,p.r,p.a+angle),id:p.id}));
 paint.sort((a,b)=>a.z-b.z);const hits=[];
 c.textAlign='center';c.textBaseline='middle';
 for(const p of paint){
  const l=p.letter,ink=l.id===highlight?'#ffe5a5':(l.j%13===0?'#dfcfa0':l.row%4===0?'#b2e1bd':'#70ba98');
  c.globalAlpha=(entries.length?.12+.88*Math.pow(p.front,1.3):.15);
  const th=g.size*p.scale,tw=th*Math.max(.32,Math.abs(Math.cos(p.a)));
  c.drawImage(sprite(l.ch,ink),p.x-tw/2,p.y-th/2,tw,th);c.globalAlpha=1;
  if(p.front>.45&&l.id&&l.ch.trim())hits.push({id:l.id,x:p.x,y:p.y,r:Math.max(9,tw/2)});
 }
 c.textAlign='center';c.textBaseline='alphabetic';c.font='italic 30px Georgia';c.fillStyle='#e8dbbf';c.fillText('Our songs, our little Christmas.',500,925);
 if(!entries.length){c.font='19px "Malgun Gothic", sans-serif';c.fillStyle='#c8d6d0';c.fillText('가사를 추가하면 트리가 채워집니다.',500,650);}
 if(exporting){c.font='24px "Malgun Gothic", sans-serif';c.fillStyle='#eee7d9';c.fillText('씨야 크리스마스 트리',500,64);c.font='15px "Malgun Gothic", sans-serif';c.fillStyle='#a6b8ad';c.fillText(`2026 · 가사 ${entries.length}소절`,500,971);}
 points.hits=hits;return points;
}
function messageCard(canvas,e,song){
 canvas.width=1080;canvas.height=1350;const c=canvas.getContext('2d');c.fillStyle='#fcf6e9';c.fillRect(0,0,1080,1350);c.strokeStyle='#b89662';c.lineWidth=2;c.strokeRect(55,55,970,1240);c.textAlign='center';c.fillStyle='#345b4a';c.font='28px Georgia';c.fillText('SEEYA LYRIC TREE',540,160);c.font='bold 42px "Malgun Gothic", sans-serif';
 const title=Array.from(song.title),titleLines=[];let row='';
 for(const ch of title){if(c.measureText(row+ch).width>880){titleLines.push(row);row='';}row+=ch;}
 titleLines.push(row);titleLines.forEach((s,i)=>c.fillText(s,540,310+(i-(titleLines.length-1)/2)*54,880));
 c.fillStyle='#354c40';c.font='40px "Malgun Gothic", sans-serif';let line='',lines=[];for(const ch of e.message){if(ch==='\n'||c.measureText(line+ch).width>820){lines.push(line);line=ch==='\n'?'':ch;}else line+=ch;}if(line)lines.push(line);lines.forEach((s,i)=>c.fillText(s,540,520+i*64));
 c.fillStyle='#6b5c48';c.font='24px "Malgun Gothic", sans-serif';if(song.artist)c.fillText(song.artist,540,1095,880);c.fillText('From. '+e.nickname,540,1190,880);
}
module.exports={scene,messageCard,model,project,messageChars,countLabel,starFacets};
