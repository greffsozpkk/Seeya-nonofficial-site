'use strict';
const Art=require('./christmas-art');
const {TREE_GOAL}=require('../shared/christmas-tree');
const RECT={x:44,y:180,w:912,h:912*562/767};
function grid(tree){
 const count=tree.glyphs.length;
 const capacity=Math.max(TREE_GOAL,count);
 const cols=Math.round(Math.sqrt(capacity*RECT.w/RECT.h)),rows=Math.ceil(capacity/cols);
 // Give each lyric its own lines while there is room. Once crowded, wrap
 // continuously in reading order so the photo never loses any letters.
 const lengths=[];
 for(const g of tree.glyphs){
  if(g.j===0)lengths.push(0);
  lengths[lengths.length-1]++;
 }
 const lineCount=lengths.reduce((sum,n)=>sum+Math.ceil(n/cols),0);
 const lines=[];
 for(const length of lineCount<=rows?lengths:[count]){
  const n=Math.ceil(length/cols);
  for(let i=0;i<n;i++)lines.push(Math.floor(length/n)+(i<length%n?1:0));
 }
 const slots=cols*rows,positions=[],indices=new Map();
 const top=Math.floor((rows-lines.length)/2);
 lines.forEach((width,row)=>{
  const start=(top+row)*cols+Math.floor((cols-width)/2);
  for(let i=0;i<width;i++){
   indices.set(start+i,positions.length);
   positions.push(start+i);
  }
 });
 return {cols,rows,slots,positions,indices,step:Math.min(RECT.w/cols,RECT.h/rows)};
}
function glyphTarget(index,layout){
 const {cols,rows,positions}=layout,slot=positions[index];
 return {x:RECT.x+(slot%cols+.5)*RECT.w/cols,y:RECT.y+(Math.floor(slot/cols)+.5)*RECT.h/rows,slot};
}
function entryAt(portrait,x,y){
 const {cols,rows,indices}=portrait.layout;
 const col=Math.floor((x-RECT.x)*cols/RECT.w),row=Math.floor((y-RECT.y)*rows/RECT.h);
 if(col<0||row<0||col>=cols||row>=rows)return null;
 return portrait.nodes[indices.get(row*cols+col)]?.id??null;
}
// Soft regions protect the original eyes, nose and mouth in the clarity-first view.
const FACES=[{x:.29,y:.245,rx:.105,ry:.16},{x:.52,y:.16,rx:.11,ry:.16},{x:.70,y:.50,rx:.115,ry:.18}];
function faceWeight(x,y){return Math.max(...FACES.map(f=>Math.exp(-2*((x-f.x)**2/f.rx**2+(y-f.y)**2/f.ry**2))));}
const clamp=n=>Math.max(0,Math.min(1,n));
function ease(n){n=clamp(n);return n*n*(3-2*n);}
function transitionPoint(from,to,progress,index){
 const q=ease(progress),burst=Math.sin(Math.PI*q),a=index*2.399963;
 return {x:from.x+(to.x-from.x)*q+Math.sin(a)*(90+index%130)*burst,y:from.y+(to.y-from.y)*q+Math.cos(a)*(70+index%100)*burst};
}
// Sample at stroke resolution. The coarse pass supplies the surrounding tone,
// so small dark features stand out even when only a few letters span a face.
const inkSources=new WeakMap();
function inkSource(image,w,h){
 const cached=inkSources.get(image);
 if(cached)return cached;
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,w,h);
 const pixels=ctx.getImageData(0,0,w,h).data;
 const small=document.createElement('canvas');small.width=64;small.height=Math.round(64*h/w);
 const low=small.getContext('2d');low.imageSmoothingQuality='high';
 low.drawImage(image,0,0,small.width,small.height);
 ctx.drawImage(small,0,0,w,h);
 const near=ctx.getImageData(0,0,w,h).data;
 for(let i=0;i<pixels.length;i+=4){
  const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
  const light=.25*r+.65*g+.10*b;
  const local=.25*near[i]+.65*near[i+1]+.10*near[i+2];
  const tone=light+(light-local)*.85;
  const ink=Math.min(212,Math.max(16,(tone-18)*.95));
  pixels[i]=ink+(r-light)*1.12;
  pixels[i+1]=ink+(g-light)*1.12;
  pixels[i+2]=ink+(b-light)*1.12;
  pixels[i+3]=255*clamp((222-tone+Math.max(0,local-light)*.7)/190);
 }
 canvas.width=0;
 inkSources.set(image,pixels);
 return pixels;
}
function drawLetters(ctx,image,nodes,step){
 if(!nodes.length)return;
 const x=RECT.x*2,y=RECT.y*2,w=RECT.w*2,h=Math.round(RECT.h*2);
 const source=inkSource(image,w,h);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
 ctx.font=`700 ${step*1.96}px "Malgun Gothic",sans-serif`;
 // Encode three nested stroke widths in one mask. There is no photo layer
 // between letters, and the same glyphs are used in light and dark regions.
 for(const [color,width] of [['#0000ff',.125],['#00ffff',.058]]){
  ctx.strokeStyle=color;
  for(const n of nodes){
   // A wider contour preserves small facial features, but only dark ink
   // can reveal it. Keep the narrow contour until the tree is complete.
   ctx.lineWidth=step*2*(width*n.strokeScale+(color==='#0000ff' ? .23 : .035)*n.focus);
   ctx.strokeText(n.glyph.ch,n.x*2,n.y*2,step*2);
  }
 }
 ctx.fillStyle='#fff';
 for(const n of nodes)ctx.fillText(n.glyph.ch,n.x*2,n.y*2,step*2);
 const mask=ctx.getImageData(x,y,w,h),data=mask.data;
 for(let i=0;i<data.length;i+=4){
  if(!data[i+3])continue;
  const depth=source[i+3]/255;
  const middle=clamp((depth-.12)*1.5)*.88;
  const outer=clamp((depth-.58)*2.45)*.78;
  const coverage=data[i]+(data[i+1]-data[i])*middle+(data[i+2]-data[i+1])*outer;
  data[i+3]*=coverage/255;
  data[i]=source[i];data[i+1]=source[i+1];data[i+2]=source[i+2];
 }
 ctx.clearRect(0,0,2000,2000);
 ctx.putImageData(mask,x,y);
}
function prepare(image,tree){
 const layout=grid(tree),{cols,rows,step}=layout;
 const sample=document.createElement('canvas');sample.width=cols;sample.height=rows;const sc=sample.getContext('2d',{willReadFrequently:true});sc.drawImage(image,0,0,cols,rows);const pixels=sc.getImageData(0,0,cols,rows).data;
 // Use the very same submitted glyphs in both shapes, including the transition.
 const nodes=tree.glyphs.map((glyph,i)=>{
  const {x,y,slot}=glyphTarget(i,layout),p=slot*4;
  const face=faceWeight((x-RECT.x)/RECT.w,(y-RECT.y)/RECT.h);
  // Thin only the extra outlines on dark cells, keeping the base glyph and
  // the original contours over the faces and their immediate surroundings.
  const light=.25*pixels[p]+.65*pixels[p+1]+.10*pixels[p+2];
  const strokeScale=1-.56*ease((139-light)/100)*(1-ease(face/.075));
  return {x,y,glyph,id:glyph.id,strokeScale,focus:tree.complete?clamp(face*3):0,color:`rgb(${pixels[p]},${pixels[p+1]},${pixels[p+2]})`};
 });
 const letters=document.createElement('canvas');letters.width=2000;letters.height=2000;
 drawLetters(letters.getContext('2d',{willReadFrequently:true}),image,nodes,step);
 if(!tree.complete)return {letters,clear:null,nodes,layout};
 // Explicit reference-photo option only; it never adds invented message letters.
 const clear=document.createElement('canvas');clear.width=2000;clear.height=2000;
 const cc=clear.getContext('2d');cc.imageSmoothingQuality='high';cc.drawImage(image,RECT.x*2,RECT.y*2,RECT.w*2,RECT.h*2);
 cc.textAlign='center';cc.textBaseline='middle';cc.font=`700 ${step*1.75}px "Malgun Gothic",sans-serif`;
 for(const n of nodes){
  const protect=faceWeight((n.x-RECT.x)/RECT.w,(n.y-RECT.y)/RECT.h);
  cc.fillStyle=`rgba(5,15,18,${.20*(1-protect)+.015})`;cc.fillText(n.glyph.ch,n.x*2,n.y*2);
 }
 return {letters,clear,nodes,layout};
}
function points(tree,angle,progress,layout=grid(tree)){return tree.points.map(p=>{
 const from=Art.project(p.t,p.r,p.a+angle),to=glyphTarget(p.glyphIndex,layout);
 return {...transitionPoint(from,to,progress,p.glyphIndex),z:from.z*(1-ease(progress)),front:from.front+(1-from.front)*ease(progress),scale:1,id:p.id};
});}
function render(canvas,portrait,tree,{progress=1,angle=0,photoHint=false,highlight=null,exporting=false,entries=[]}={}){
 photoHint=photoHint&&tree.complete&&!!portrait.clear;
 const c=canvas.getContext('2d'),q=ease(progress);c.save();c.globalAlpha=q;c.fillStyle=photoHint?'#060b10':'#fff';c.fillRect(0,0,1000,1000);c.restore();
 // Clarity mode uses the intact source; letters-only mode uses a photographic glyph mask.
 if(progress>=.999){c.drawImage(photoHint?portrait.clear:portrait.letters,0,0,1000,1000);}
 else {
  c.save();c.globalAlpha=Math.min(1,progress*4);
  const size=tree.size*.75*(1-q)+portrait.layout.step*.98*q;
  c.font=`700 ${size}px "Malgun Gothic",sans-serif`;c.textAlign='center';c.textBaseline='middle';
  for(let i=0;i<portrait.nodes.length;i++){
   const n=portrait.nodes[i],g=n.glyph,from=Art.project(g.t,g.r,g.a+angle),p=transitionPoint(from,n,progress,i);
   c.fillStyle=n.color;c.fillText(g.ch,p.x,p.y);
  }c.restore();
  if(q>.70){c.save();c.globalAlpha=(q-.70)/.30;c.drawImage(photoHint?portrait.clear:portrait.letters,0,0,1000,1000);c.restore();}
 }
 if(!exporting&&progress===1&&highlight){
  const {cols,rows,step}=portrait.layout,w=RECT.w/cols,h=RECT.h/rows;
  c.save();c.textAlign='center';c.textBaseline='middle';c.font=`bold ${step*.91}px "Malgun Gothic",sans-serif`;
  for(const n of portrait.nodes){
   if(n.id!==highlight)continue;
   c.fillStyle='#713752';c.fillRect(n.x-w/2,n.y-h/2,w,h);
   c.fillStyle='#fff';c.fillText(n.glyph.ch,n.x,n.y,w);
  }
  c.restore();
 }
 const projected=points(tree,angle,progress,portrait.layout);
 c.save();c.globalAlpha=q;
 c.textAlign='center';c.fillStyle=photoHint?'#e9d6b2':'#5c3342';c.font='26px "Malgun Gothic",sans-serif';c.fillText('씨야 글자 사진',500,133);c.font='italic 27px Georgia';c.fillText('Together, we become SEEYA.',500,931);
 if(exporting){c.font='18px "Malgun Gothic",sans-serif';c.fillText('SEEYA CHRISTMAS · 2026',500,63);c.font='14px "Malgun Gothic",sans-serif';c.fillStyle='#9cafa4';c.fillText(`${photoHint?'사진 + 글자':'글자만'} · 가사 ${entries.length}소절`,500,971);}
 c.restore();return projected;
}
module.exports={prepare,render,points,entryAt,transitionPoint,ease,RECT,faceWeight};
