async function draw({image,title,subtitle,width=480}){
 const pic=new Image();
 pic.src=image;
 await pic.decode();
 const c=document.createElement('canvas');
 width=Math.min(width,pic.naturalWidth);
 c.width=title?1200:width;
 c.height=title?630:Math.round(width*pic.height/pic.width);
 const g=c.getContext('2d');
 if(title){
  g.fillStyle='#4e2238';
  g.fillRect(0,0,1200,630);
  const side=Math.min(pic.width,pic.height);
  g.drawImage(pic,(pic.width-side)/2,(pic.height-side)/2,side,side,570,0,630,630);
  g.fillStyle='#f1d4e0';
  g.font='600 28px Outfit';
  g.fillText('SEEYA   /   2026 RECAP',44,210);
  g.fillStyle='#fff';
  g.font='800 66px Noto';
  g.fillText(title,44,327,480);
  g.font='400 26px Noto';
  g.fillText(subtitle,44,410,480);
 }else{
  g.imageSmoothingQuality='high';
  g.drawImage(pic,0,0,c.width,c.height);
 }
 return {loaded:true,url:c.toDataURL(title?'image/jpeg':'image/webp',title?.88:.78)};
}