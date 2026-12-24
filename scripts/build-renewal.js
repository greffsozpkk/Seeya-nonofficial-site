'use strict';
// Preview routes with shared public data: never build or replace public pages here.
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'), output=path.join(root,'renewal/test');
// Remove the retired preview page when rebuilding an existing output directory.
const retiredRecap=path.join(output,'recap/index.html');
if(fs.existsSync(retiredRecap))fs.unlinkSync(retiredRecap);
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const {render}=require('../src/renewal/shell'), pages=require('../src/renewal/pages');
Object.assign(pages,require('../src/renewal/extra-pages'));
const library=require('../src/renewal/library-pages');
for(const key of Object.keys(library.paths))pages[key]=library[key];
const adapters=require('../src/renewal/feature-adapters');
const releaseCopy=require('../src/renewal/release-copy');
const play=require('../src/renewal/play');pages.play=play.play;
const {completed}=require('../src/renewal/navigation'), {calendar}=require('../src/renewal/model');
const allRows=JSON.parse(read('data/archive.json')), today=calendar.koreaDate();
const rows=allRows.filter(r=>!r.hidden && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.date<=today && !['scheduled','upcoming','hidden'].includes(r.status) && !['scheduled','upcoming'].includes(r.eventState));
const generatedCalendar=JSON.parse(read('calendar/events.json'));
const events=[...calendar.buildEvents(allRows),...(generatedCalendar.anniversaries||[])];
const homeSource=read('src/pages/home.js');
const hero=homeSource.match(/https:\/\/pub-[^'"\s<>]+\.jpg/)?.[0];
if(!hero)throw Error('Existing home hero not found');
const logo=read('src/template.html').match(/class="[^"\n]*logo-brand[^"\n]*"[\s\S]*?<img[^>]*src="data:image\/png;base64,([^"]+)"/);
if(!logo)throw Error('Existing SEEYA logo not found');
fs.mkdirSync(path.join(output,'assets'),{recursive:true});
fs.writeFileSync(path.join(output,'assets/seeya-logo.png'),Buffer.from(logo[1],'base64'));
for(const file of ['tokens.css','components.css','layout.css','pages.css','extra.css','play.css','play-entry.css','play-client.js','play-runtime.js','play-frame.css','review.css','ui.js'])fs.copyFileSync(path.join(root,'src/renewal',file),path.join(output,'assets',file));
for(const name of fs.readdirSync(path.join(root,'src/renewal/assets')))fs.copyFileSync(path.join(root,'src/renewal/assets',name),path.join(output,'assets',name));
fs.writeFileSync(path.join(output,'assets/footer-client.js'),read('assets/visitor-count.js'));
const svg=d=>`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const icons={'▶':svg('m8 5 11 7-11 7z'),'❚❚':svg('M8 5v14M16 5v14'),'↶':svg('M4 5v6h6M4 11a8 8 0 1 1 2 8'),'↷':svg('M20 5v6h-6M20 11a8 8 0 1 0-2 8'),'♫':svg('M9 18V5l10-2v13M9 18a3 3 0 1 1-3-3h3M19 16a3 3 0 1 1-3-3h3'),'◖◗':svg('M4 14v-3a8 8 0 0 1 16 0v3M4 12H2v8h4v-8zM20 12h2v8h-4v-8z'),'⌕':svg('M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM15 15l6 6'),'ıllı':svg('M4 9v6M9 4v16M14 7v10M19 10v4')};
function adaptRadio(source){
 source=source.replaceAll('/archive/','/renewal/test/archive/');
 source=source.replaceAll('♥ 저장됨','저장됨').replaceAll('♡ 저장','저장').replaceAll(' ↗','').replaceAll(' →','').replaceAll(' ↑','').replaceAll('↻ 새로고침','새로고침');
 for(const [glyph,markup] of Object.entries(icons))source=source.replaceAll(glyph,markup);
 return source;
}
function bundle(entry,transform=s=>s){
 const modules=new Map();
 function visit(file){if(modules.has(file))return;modules.set(file,'');let source=read(file);if(file.endsWith('.json'))source='module.exports='+JSON.stringify(JSON.parse(source))+';';else source=releaseCopy(transform(source)).replace(/require\(['"]([^'"]+)['"]\)/g,(_,ref)=>{if(!ref.startsWith('.'))throw Error('Only local modules supported');let dep=path.posix.normalize(path.posix.join(path.posix.dirname(file),ref));if(!path.posix.extname(dep))dep+='.js';if(dep.startsWith('../'))throw Error('Module outside project');visit(dep);return '__require('+JSON.stringify(dep)+')';});modules.set(file,source);}
 visit(entry);return `(function(){'use strict';const modules={${[...modules].map(([id,s])=>JSON.stringify(id)+':function(module,exports,__require){\n'+s+'\n}').join(',\n')}};const cache={};function __require(id){if(cache[id])return cache[id].exports;const m=cache[id]={exports:{}};modules[id](m,m.exports,__require);return m.exports;}__require(${JSON.stringify(entry)});})();`;
}
fs.writeFileSync(path.join(output,'assets/play-client.js'),require('../src/renewal/preview-boundary').storage(read('src/renewal/play-client.js')));
fs.writeFileSync(path.join(output,'assets/client.js'),bundle('src/renewal/client.js'));
fs.writeFileSync(path.join(output,'assets/pages-client.js'),bundle('src/renewal/pages-client.js'));
fs.writeFileSync(path.join(output,'assets/radio-client.js'),bundle('src/client/radio.js',s=>adapters.radio(adaptRadio(s))));
fs.writeFileSync(path.join(output,'assets/extra-client.js'),bundle('src/renewal/extra-client.js'));
const mapPlaces=require('../src/shared/seeya-map').resolvePlaces(JSON.parse(read('src/data/map-places.json')),allRows);
const diaryCatalog=require('../src/shared/passport-catalog')(allRows,events,mapPlaces,JSON.parse(read('src/data/concerts.json')).find(c=>c.id==='the-fan-2026'),today);
const examBanks=require('../src/shared/exam').banks;
diaryCatalog.playFormats={lyrics:{total:10,maxScore:10},exam:{total:examBanks[0].questions.length,maxScore:examBanks[0].questions.length*examBanks[0].points}};
const boundary=require('../src/renewal/preview-boundary'),testLinks=boundary.links;
pages.map=()=>adapters.mapIcons(testLinks(require('../src/pages/map')(allRows)));
pages.diary=()=>testLinks(require('../src/pages/passport')(diaryCatalog)).replace(/<h1>[\s\S]*?<\/h1>/,'<h1>씨야 다이어리</h1>');
function diaryTransform(source){
 source=boundary.storage(testLinks(source));
 source=source.replace(/^if\('serviceWorker' in navigator[\s\S]*?;\s*$/m,"document.getElementById('ppOffline').textContent='인터넷에 연결한 상태에서 이용해 주세요.';");
 return source;
}
fs.writeFileSync(path.join(output,'assets/map-client.js'),bundle('src/client/seeya-map.js',s=>adapters.map(testLinks(s))));
fs.writeFileSync(path.join(output,'assets/diary-client.js'),bundle('src/client/passport.js',s=>adapters.diary(diaryTransform(s))));
// Translate the inherited feature palette into the handoff tokens. Public CSS stays untouched.
function tokenCss(source){return source.replace(/#[a-f0-9]{3,8}\b/gi,hex=>{let s=hex.slice(1);if(s.length===3)s=s.split('').map(c=>c+c).join('');if(s.length!==6&&s.length!==8)return 'var(--ink)';const rgb=[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)),v=rgb.reduce((a,b)=>a+b)/3;return v>247?'var(--surface)':v>231?'var(--surface-soft)':v>209?'var(--line)':v>171?'var(--line-strong)':v>120?'var(--ink-muted)':v<60?'var(--ink)':'var(--plum)';}).replace(/Arial,'Noto Sans KR',sans-serif/g,'var(--font-sans)').replace(/(--[\w-]+)\s*:\s*var\(\1\)\s*;?/g,'');}
fs.writeFileSync(path.join(output,'assets/map.css'),adapters.typeCss(tokenCss(read('src/styles/seeya-map.css'))));
const fonts=[['Passport Dodum','GowunDodum-Regular','passport-fonts',400],['Passport Batang','GowunBatang-Regular','passport-fonts',400],['Passport Pen','NanumPenScript-Regular','passport-fonts',400],['Concert Jua','Jua-Regular','concert-fonts',400],['Concert Yeon Sung','YeonSung-Regular','concert-fonts',400],['Concert Gaegu','Gaegu-Regular','concert-fonts',400],['Concert Gaegu','Gaegu-Bold','concert-fonts',700]];
const fontCss=fonts.map(([family,name,folder,weight])=>{fs.copyFileSync(path.join(root,'src/vendor',folder,name+'.woff2'),path.join(output,'assets',name+'.woff2'));return `@font-face{font-family:'${family}';src:url('/renewal/test/assets/${name}.woff2') format('woff2');font-weight:${weight};font-display:swap}`;}).join('\n');
fs.writeFileSync(path.join(output,'assets/about.css'),fontCss+'\n'+tokenCss(read('src/styles/letter.css')).replaceAll('#seeya-makers-letter h1','#seeya-makers-letter h2')+'\n'+tokenCss(read('src/styles/notifications.css'))+'\n'+read('src/renewal/support.css')+'\n'+read('src/renewal/about.css'));
fs.writeFileSync(path.join(output,'assets/diary.css'),fontCss+'\n'+adapters.typeCss(tokenCss(read('src/styles/passport.css'))));
fs.writeFileSync(path.join(output,'assets/library-client.js'),bundle('src/renewal/library-client.js',s=>library.links(s)));
fs.writeFileSync(path.join(output,'assets/letters-client.js'),bundle('src/client/galaxy.js',s=>library.links(s)));
const libraryCss=adapters.typeCss(tokenCss(read('src/styles/stages.css')+'\n'+read('src/styles/live.css')).replace(/--(?:ink|line):var\(--(?:ink|line)\);/g,''))+'\n'+read('src/renewal/library.css');
fs.writeFileSync(path.join(output,'assets/library.css'),libraryCss);
fs.writeFileSync(path.join(output,'assets/letters.css'),read('src/styles/galaxy.css')+'\n'+read('src/renewal/letters.css'));
function writePage(target,html){
 if(target!=='home/test/index.html'&&!target.startsWith('renewal/test/'))throw Error('Refusing public output: '+target);
 html=releaseCopy(html);
 html=html.replace(/\/renewal\/test\/assets\/[\w.-]+\.(css|js)(?=")/g,url=>url+'?v='+crypto.createHash('sha256').update(fs.readFileSync(path.join(root,url))).digest('hex').slice(0,10));
 fs.mkdirSync(path.dirname(path.join(root,target)),{recursive:true});fs.writeFileSync(path.join(root,target),html);
}
fs.copyFileSync(path.join(root,'src/renewal/christmas-invite.css'),path.join(output,'assets/christmas-invite.css'));
const treeInviteHead='<link rel="stylesheet" href="/renewal/test/assets/christmas-invite.css">';
fs.copyFileSync(path.join(root,'src/renewal/recap-invite.css'),path.join(output,'assets/recap-invite.css'));
const homeHead=treeInviteHead+'<link rel="stylesheet" href="/renewal/test/assets/recap-invite.css">';
writePage('renewal/test/index.html',render({key:'home',extraHead:homeHead,content:testLinks(pages.home({rows,allRows,events,today,hero,diaryCatalog})),script:'pages-client.js'}));
// The example uses the theme navigation item, without adding another menu entry.
const themeAsset=name=>{
 const file='assets/theme/'+name;
 return '/'+file+'?v='+crypto.createHash('sha256').update(read(file)).digest('hex').slice(0,12);
};
const themeHead=`<link rel="stylesheet" href="${themeAsset('theme.css')}"><script defer src="${themeAsset('theme.js')}"></script>`;
for(const file of Object.keys(require('../src/renewal/theme/meta.json'))){
 const content=read('src/renewal/'+file.replace('/index.html','.html')).replaceAll('href="/theme/','href="/renewal/test/theme/');
 writePage('renewal/test/'+file,render({key:'theme',subpage:file==='theme/index.html'?'':'적용 예시',content,extraHead:themeHead}));
}
for(const name of ['stats.css','stats-client.js']){
 fs.copyFileSync(path.join(root,'src/renewal',name),path.join(output,'assets',name));
}
const stats=require('../src/renewal/stats');
const statsData=stats.buildData({rows,today});
require('./build-recap')({rows,today,statsData});
require('./build-my-recap')(statsData,JSON.parse(read('recap/2026/year.json')),diaryCatalog.tour);
fs.writeFileSync(path.join(root,'recap/2026/my/diary.js'),bundle('src/client/my-recap-diary.js'));
writePage('renewal/test/stats/index.html',render({
 key:'stats', content:stats({rows,today},statsData),
 featureCss:'stats.css', script:'stats-client.js'
}));
for(const key of completed.filter(k=>k!=='theme'&&k!=='stats')){let content=testLinks(pages[key]({rows,allRows,events,today,hero,diaryCatalog}));if(key==='radio')content=adaptRadio(content).replaceAll('/renewal/test/renewal/test/','/renewal/test/');const script=key==='letters'?'letters-client.js':library.paths[key]?'library-client.js':['radio','map','diary','play'].includes(key)?key+'-client.js':['home','archive','calendar','members','history','music'].includes(key)?'pages-client.js':'extra-client.js';writePage(key==='home'?'home/test/index.html':library.paths[key]?library.paths[key].slice(1)+'index.html':`renewal/test/${key}/index.html`,render({key,content,script,extraHead:key==='home'?homeHead:key==='play'?treeInviteHead:'',featureCss:key==='about'?'about.css':key==='letters'?'letters.css':library.paths[key]?'library.css':['map','diary','play'].includes(key)?key+'.css':''}));}
for(const song of require('../src/shared/stage-data').songs){writePage(`renewal/test/music/stages/${song.id}/index.html`,render({key:'stages',content:library.song(song.id,allRows),script:'library-client.js',featureCss:'library.css'}));}
fs.writeFileSync(path.join(output,'assets/christmas-tree.js'),bundle('src/client/christmas-tree.js'));
fs.writeFileSync(path.join(output,'assets/christmas-tree.css'),read('src/styles/christmas-tree.css'));
writePage('renewal/test/play/christmas/index.html',render({
 key:'play',subpage:'씨야 크리스마스 트리',content:testLinks(require('../src/pages/christmas')()),
 script:'christmas-tree.js',extraHead:'<link rel="stylesheet" href="/renewal/test/assets/christmas-tree.css">'
}));
fs.writeFileSync(path.join(output,'assets/updown.js'),bundle('src/client/updown.js',testLinks));
fs.copyFileSync(path.join(root,'src/styles/updown.css'),path.join(output,'assets/updown.css'));
writePage('renewal/test/play/updown/index.html',render({
 key:'play',subpage:'씨야 조회수 업다운',content:testLinks(require('../src/pages/updown')()),
 script:'updown.js',extraHead:'<meta name="referrer" content="strict-origin-when-cross-origin"><link rel="stylesheet" href="/renewal/test/assets/updown.css">'
}));
for(const game of play.games){
 const base=`renewal/test/play/${game.id}/`;
 let entry=render({key:'play',content:play.entry(game),script:'play-client.js',featureCss:'play.css'});
 entry=entry.replace(/<title>[^<]*<\/title>/,`<title>${game.title} · SEEYA PLAY</title>`);
 writePage(base+'index.html',entry);
 // The former layout-only URL now opens the working exam entry as well.
 if(game.id==='exam')writePage(base+'layout-preview/index.html',entry);
 // Keep gameplay/results and public storage/statistics; preview copies change presentation and routes.
 let runtime=read(`game/${game.id}/index.html`);
 runtime=runtime.replace(/<script\b[^>]*src="[^\"]*(?:googletagmanager|analytics|visitor-count|\/pwa\.|\/offline\.)[^\"]*"[^>]*>[\s\S]*?<\/script>/g,'')
 .replace(/<script\b[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g,'')
 .replace(/<link\b[^>]*rel="(?:canonical|manifest)"[^>]*>/g,'')
 .replace(/<meta\b[^>]*name="robots"[^>]*>/g,'')
 .replace('</head>','<meta name="robots" content="noindex,nofollow"><link rel="stylesheet" href="/renewal/test/assets/play-frame.css"><link id="renewal-entry-style" rel="stylesheet" href="/renewal/test/assets/play-entry.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;800&family=Outfit:wght@400;500;600;700&display=swap"></head>')
 .replace('<body ',`<body data-renewal-game="${game.id}" ${['my-concert','our-stage'].includes(game.id)?'':'data-renewal-entry'} `)
 .replace('</body>','<script defer src="/renewal/test/assets/play-runtime.js"></script></body>');
 runtime=boundary.storage(testLinks(runtime));
 runtime=runtime.replace(/(<script\b[^>]*src=")(\/assets\/[^"?]+\.js)([^"]*")/g,(_,start,url,end)=>{
  const name='game-'+path.basename(url),code=releaseCopy(boundary.storage(testLinks(require('../src/renewal/concert-adapter')(read(url.slice(1)))))).replaceAll('location.origin+pageUrl()', "location.origin+pageUrl().replace('/runtime/', '/')").replaceAll('new URL(location.pathname,location.origin)', "new URL(location.pathname.replace('/runtime/', '/'),location.origin)");
  fs.writeFileSync(path.join(output,'assets',name),code);
  return start+'/renewal/test/assets/'+name+end;
 });
 writePage(base+'runtime/index.html',runtime);
}
require('../src/renewal/support-pages').build({allRows,today,writePage,render,bundle,output,tokenCss,read});
console.log(`Built ${completed.length} renewal test pages. ${rows.length} archive records, ${events.length} calendar entries. Public pages unchanged.`);
