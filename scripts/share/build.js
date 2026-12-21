'use strict';
// The published HTML (not the browser) owns every social tag.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
process.chdir(path.resolve(__dirname,'../..'));
const {typeLabel,calendar,esc,json}=require('../../src/renewal/model');
const {links}=require('../../src/renewal/public-release');
const {today:todayPage}=require('../../src/renewal/extra-pages');
const root='https://seeya-fanpage.com';
const read=file=>fs.readFileSync(file,'utf8');
const write=(file,data)=>{
 if(fs.existsSync(file)&&fs.readFileSync(file).equals(Buffer.from(data)))return;
 fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,data);
};
const hash=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,16);
const today=calendar.koreaDate(),stamp=today.replaceAll('-',''),date=today.slice(5).replace('-','.');
const rows=require('../../data/archive.json').filter(r=>!r.hidden&&r.status!=='hidden');
const visible=rows.filter(r=>/^\d{4}-\d\d-\d\d$/.test(r.date)&&r.date<=today&&!['scheduled','upcoming'].includes(r.status)&&!['scheduled','upcoming'].includes(r.eventState));
const {memories,exact,mood,song}=require('../../src/renewal/today-selection')(visible,today);
const first=memories[0],kind=r=>typeLabel(r.type);
const recordPath=r=>'/archive/record/'+r.id+'/';
const chars='images/common/seeya-pixel-characters.png';
const cachePath='og/build.json',cache=fs.existsSync(cachePath)?JSON.parse(read(cachePath)):{};
const jobs=[],next={},version=hash(read('scripts/share/draw.js'));
function add(task){
 const key=hash(version+JSON.stringify(task));
 if(key!==cache[task.out]||!fs.existsSync(task.out))jobs.push(task);
 next[task.out]=key;
 return root+'/'+task.out+(task.kind==='today'?'':'?v='+key);
}
const clean=html=>html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().replace(/&(?:amp|quot|lt|gt|#39|#x27|nbsp);/g,m=>({'&amp;':'&','&quot;':'"','&lt;':'<','&gt;':'>','&#39;':"'",'&#x27;':"'",'&nbsp;':' '})[m]);
function tags(url,title,description,image,alt,article=false){
 const values={type:article?'article':'website',site_name:'씨야 아카이브',locale:'ko_KR',url:root+url,title,description,image,'image:width':1200,'image:height':630,'image:alt':alt};
 return [`<link rel="canonical" href="${esc(root+url)}">`,
  ...Object.entries(values).map(([key,v])=>`<meta property="og:${key}" content="${esc(v)}">`),
  ...Object.entries({card:'summary_large_image',title,description,image,'image:alt':alt}).map(([k,v])=>`<meta name="twitter:${k}" content="${esc(v)}">`)].join('\n');
}
function replaceHead(html,tags){
 return html.replace(/<head\b[^>]*>[\s\S]*?<\/head>/i,head=>head
  .replace(/<(?:meta\s+(?:property|name)="(?:og|twitter):[^"]+"|link\s+rel="canonical")[^>]*>\s*/gi,'')
  .replace('</head>',()=>tags+'\n</head>'));
}
function record(r){
 if(!/^[A-Za-z0-9_-]+$/.test(r.id))throw Error('Invalid public record ID');
 const url=recordPath(r),source=r.source?.label||'씨야 아카이브',type=kind(r);
 const title=r.title+' | 씨야 아카이브',description=[r.date,type,source].join(' · ');
 const image=add({kind:'record',out:'og/record/'+r.id+'.jpg',title:r.title,type,member:r.members.join(' · '),date:r.date.replaceAll('-','.'),source,image:r.thumbnail||'',imageFit:/youtube/.test(r.thumbnail)?'fill':'contain'});
 const meta=tags(url,title,description,image,r.title+' · '+description,true);
 // Keep the large archive payload in one file. Crawlers receive a complete article;
 // people arrive in the original dialog, without an extra back-button entry.
 write(url.slice(1)+'index.html',`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
${meta}
</head><body><main><h1>${esc(r.title)}</h1><p>${esc(description)}</p><a href="/archive/?record=${r.id}">기록 보기</a></main>
<script>const u=new URL(document.querySelector('main a').href);for(const key of ['utm_source','utm_medium']){const v=new URLSearchParams(location.search).get(key);if(v)u.searchParams.set(key,v)}location.replace(u.href)</script></body></html>
`);
}
const albumIds=['20060224-the-first-mind','20070525-lovely-sweet-heart','20080102-california-dream','20080926-brillant-change','20091026-rebloom','20110121-see-you-again','20260514-first-again','20080320-fool-allstar','20080529-color-pink','20090506-womens-generation','20100107-wonder-woman','20100407-personal-taste-part2','20100906-baby-brown','20101008-twentieth-urban','20101011-seeya-davichi','20080313-fate-ost','20071115-koongya-ost','20260906-gyuri-our-love-single','20260829-yeonji-song','20260802-boram-light-opposite'];
function covers(){
 const titles=[...new Set(require('../../src/shared/common').TODAY_SONGS.map(s=>s.album))];
 const result={};
 for(const id of albumIds){
  const r=rows.find(v=>v.id===id);
  if(!r)continue;
  const key=({'20080529-color-pink':'Color Pink','20080320-fool-allstar':'All Star 2집 Vol.4','20100407-personal-taste-part2':'개인의 취향 OST Part.2','20080313-fate-ost':'숙명 OST','20071115-koongya-ost':'쿵야 어드벤처 OST','20260906-gyuri-our-love-single':'남규리 Solo Single','20260829-yeonji-song':'김연지 Solo Single','20260802-boram-light-opposite':'이보람 Solo Single'})[id]||r.album;
  const album=titles.find(t=>t.split(' · ')[0]===key);
  if(!album)continue;
  const out='og/covers/'+id+'.jpg';
  add({kind:'cover',out,title:key,image:r.thumbnail});
  result[album]='/'+out;
 }
 return result;
}
const art=covers();
const daily={date:today,exact,record:first?{title:first.title,year:first.date.slice(0,4),type:kind(first),source:first.source.label}:null,
 fortune:mood[1].title,keywords:mood[1].keywords,song:song.song,album:song.album,cover:art[song.album]||''};
function page(file){
 let html=read(file);
 const url='/'+file.replace(/index\.html$/,'');
 const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]||html;
 const h=clean(main.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1]||'');
 const eye=clean(main.match(/<p class="sa-eyebrow"[^>]*>([^<]*)/)?.[1]||'SEEYA ARCHIVE');
 const description=clean(html.match(/<meta name="description" content="([^"]*)"/)?.[1]||'씨야 아카이브');
 let desc=clean(main.match(/<p class="sa-lede"[^>]*>([\s\S]*?)<\/p>/)?.[1]||'')||description;
 let title=h+' | '+(/^\/game\/[^/]+\/$/.test(url)?'SEEYA PLAY':'씨야 아카이브'),image,alt;
 if(url==='/'||url==='/history/'){
  html=html.replace(/href="\/archive\/\?record=([^"&]+)"/g,(_,id)=>{
   const record=rows.find(r=>r.id===decodeURIComponent(id));
   if(!record)throw Error('Missing record '+id+' on '+url);
   return 'href="'+recordPath(record)+'"';
  });
 }
 // These pages have dedicated search and sharing descriptions in routes.json.
 if(['/guide/','/calendar/','/gallery/fans/','/archive/concerts/','/game/worldcup/','/about/install/','/map/'].includes(url)||/^\/music\/stages\/[^/]+\/$/.test(url))desc=description;
 const theme=require('../../src/renewal/theme/meta.json')[file];
 if(theme){
  title=theme.shareTitle;desc=theme.description;alt=theme.alt;
  image=root+'/og/theme.jpg?v='+hash(fs.readFileSync('og/theme.jpg'));
 }else if(url==='/'){
  desc=description;title='씨야 SeeYa 팬 아카이브 | SEEYA ARCHIVE';
  const summary='기록 '+visible.length.toLocaleString('ko-KR')+'개 · 일정 · 라디오 · 팬 놀이터';
  image=add({kind:'home',out:'og/home.jpg',desc:summary,image:chars});
  alt='씨야의 모든 순간을 간직한 곳 · '+summary;
 }else if(url==='/today/'){
  title=Number(today.slice(5,7))+'월 '+Number(today.slice(8))+'일, 오늘의 씨야 | 씨야 아카이브';
  desc='그날의 기록 · 오늘의 운세 · 추천곡';
  const headline=first?.title||'씨야의 지난 활동을 돌아봐요';
  image=add({kind:'today',out:'og/today/'+stamp+'.png',date,exact,title:headline,label:first?daily.record.year+' · '+kind(first):'SEEYA ARCHIVE',song:song.song});
  alt=date+' · '+headline+' · 오늘의 추천곡 「'+song.song+'」';
  const content=links(todayPage({rows:visible,today}));
  html=html.replace(/(<main\b[^>]*>)[\s\S]*?<\/main>/,(_,open)=>open+content+'</main>');
 }else{
  if(!h)throw Error('Missing H1 '+url);
  const art=main.match(/<img[^>]*src="(\/images\/[^"?]+\.(?:png|webp|jpg))[^"]*"/i)?.[1];
  const illustration=url==='/game/our-stage/'?'/images/game/our-stage/seeya-pixel-base.png':
   (url.startsWith('/game/')||url.startsWith('/archive/concerts/')||url.startsWith('/archive/magazine/'))&&art?art:chars;
  image=add({kind:'menu',out:'og/pages/'+url.slice(1,-1)+'.jpg',title:h,desc,eye,image:illustration});
  alt=eye+' · '+h+' · '+desc;
 }
 html=replaceHead(html,tags(url,title,desc,image,alt));
 if(url==='/today/'||url==='/archive/')html=controls(url,html);
 write(file,html);
}
function controls(url,html){
 const ui=require('../../src/renewal/share-ui'),isToday=url==='/today/';
 const code="(()=>{\n"+(isToday?read('src/renewal/today-card.js'):'')+read('src/renewal/share-client.js')+"\n})();\n";
 const style=read('src/renewal/share.css'),file='assets/renewal/'+(isToday?'today-share':'record-share')+'.js';
 write(file,code);write('assets/renewal/share.css',style);
 const insert=s=>'<!--share-->'+s+'<!--/share-->';
 html=html.replace(/<!--share-->[\s\S]*?<!--\/share-->/g,'');
 html=html.replace('</head>',insert(`<link rel="stylesheet" href="/assets/renewal/share.css?v=${hash(style)}"><script defer src="/${file}?v=${hash(code)}"></script>`)+'</head>');
 if(!isToday){
  const slot='<div id="renewal-detail-body"></div>';
  if(!html.includes(slot))throw Error('Missing archive dialog');
  return html.replace(slot,slot+insert(ui.record));
 }
 const notice='<p class="sa-meta">운세와 추천곡은';
 if(!html.includes(notice))throw Error('Missing daily notice');
 return html.replace(notice,insert(ui.button)+notice).replace('</body>',()=>insert(ui.sheet+`<script id="today-share-data" type="application/json">${json(daily)}</script>`)+'</body>');
}
function alias(file){
 const html=read(file),href=html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
 if(!href)return;
 const path=new URL(href,root).pathname;
 const source=read(path.slice(1)+'index.html');
 const meta=source.match(/<link rel="canonical"[^>]*>[\s\S]*?<meta name="twitter:image:alt"[^>]+>/)?.[0];
 if(meta)write(file,replaceHead(html,meta.replaceAll(root+path,root+href.replace(root,''))));
}
async function build(){
 const pages=require('../../build-manifest.json').renewalRelease.pages;
 pages.forEach(page);
 ['gallery/characters/index.html','guide/dictionary/index.html','letter/index.html'].forEach(alias);
 const ids=new Set(rows.map(r=>r.id));
 if(ids.size!==rows.length)throw Error('Duplicate archive ID');
 rows.forEach(record);
 const entries=rows.map(r=>'  <url><loc>'+root+recordPath(r)+'</loc></url>').join('\n');
 const sitemap=read('sitemap.xml').replace(/^ *<url><loc>https:\/\/seeya-fanpage\.com\/archive\/record\/[^<]+<\/loc><\/url>\r?\n/gm,'');
 write('sitemap.xml',sitemap.replace('</urlset>',()=>entries+'\n</urlset>'));
 await require('./chrome')(jobs,(task,bytes,loaded)=>{
  if(bytes.length>320*1024)throw Error('Large preview '+task.out);
  write(task.out,bytes);
  if(task.image&&!loaded)delete next[task.out];
 });
 for(const file of Object.keys(cache)){
  if(!next[file]&&/^og\/record\/[\w-]+\.jpg$/.test(file)){
   fs.rmSync(file,{force:true});
   fs.rmSync('archive/record/'+path.basename(file,'.jpg')+'/index.html',{force:true});
  }
 }
 // Keep recently shared daily images available across a date change.
 for(const f of fs.readdirSync('og/today'))if(/^\d{8}\.png$/.test(f)&&f.slice(0,8)<new Date(Date.parse(today)-31*86400000).toISOString().slice(0,10).replaceAll('-',''))fs.unlinkSync('og/today/'+f);
 write(cachePath,JSON.stringify(next,null,2)+'\n');
 console.log('Share:',pages.length,'pages,',ids.size,'records,',jobs.length,'new images,',Object.keys(art).length,'album covers,',today);
}
build().catch(e=>{console.error(e);process.exitCode=1;});
