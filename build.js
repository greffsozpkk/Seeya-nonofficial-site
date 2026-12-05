'use strict';
process.env.TZ='Asia/Seoul';
// Generated HTML and assets are outputs. Edit src/ and data/, then run node build.js.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const root=__dirname;
const args=process.argv.slice(2);
if(args.some(arg=>!['--preview','--legacy-layout'].includes(arg)))throw new Error('Usage: node build.js [--preview] [--legacy-layout]');
const outputRoot=args.includes('--preview')?require('./scripts/preview-path')(root):root;
require('./scripts/conflict-markers')(root,['src','data','scripts','build.js']);
let archiveText;
const read=p=>p==='data/archive.json'&&archiveText!==undefined?archiveText:fs.readFileSync(path.join(root,p),'utf8');
const json=p=>JSON.parse(read(p));
const write=(p,s)=>{const dest=path.join(outputRoot,p),bytes=Buffer.isBuffer(s)?s:Buffer.from(s);if(fs.existsSync(dest)&&fs.readFileSync(dest).equals(bytes))return;fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,bytes);};
const originalArchive=read('data/archive.json');
const logPath='data/archive-update-log.json';
const oldLog=fs.existsSync(path.join(root,logPath))?JSON.parse(read(logPath)):[];
const imported=require('./scripts/apply-archive-content').applyContent(require('./scripts/apply-archive-updates')(JSON.parse(originalArchive)),oldLog);
archiveText=JSON.stringify(require('./scripts/apply-regular-schedules')(imported.rows),null,2)+'\n';
if(originalArchive!==archiveText||outputRoot!==root)write('data/archive.json',archiveText);
if(JSON.stringify(oldLog)!==JSON.stringify(imported.applied)||outputRoot!==root)write(logPath,JSON.stringify(imported.applied,null,2)+'\n');
const routes=json('src/data/routes.json'),site=json('src/data/site.json');
const pwa=json('src/data/pwa.json');
const {esc}=require('./src/shared/common');
// Small local CommonJS bundler: build-time only, no npm or browser dependency.
function bundle(entry){
 const modules=new Map();
 function visit(file){
  if(modules.has(file))return file;
  modules.set(file,'');
  let source=read(file);
  if(file.endsWith('.json'))source='module.exports='+JSON.stringify(JSON.parse(source))+';';
  else source=source.replace(/require\(['"]([^'"]+)['"]\)/g,(_,ref)=>{
   if(!ref.startsWith('.'))throw new Error('Only local modules are supported: '+ref);
   let dep=path.posix.normalize(path.posix.join(path.posix.dirname(file),ref));
   if(!path.posix.extname(dep))dep+='.js';
   if(dep.startsWith('../'))throw new Error('Module outside project');
   visit(dep);return '__require('+JSON.stringify(dep)+')';
  });
  modules.set(file,source);return file;
 }
 visit(entry);
 return `(function(){'use strict';const modules={\n${[...modules].map(([id,s])=>JSON.stringify(id)+':function(module,exports,__require){\n'+s+'\n}').join(',\n')}\n};const cache={};function __require(id){if(cache[id])return cache[id].exports;const m=cache[id]={exports:{}};modules[id](m,m.exports,__require);return m.exports;}__require(${JSON.stringify(entry)});})();\n`;
}
const assets=[];
function asset(name,ext,source){const hash=crypto.createHash('sha256').update(source).digest('hex').slice(0,12);const p=`assets/${name}.${hash}.${ext}`;write(p,source);assets.push(p);return '/'+p;}
// A content-addressed URL makes corrected Apple icons distinct from older cached exports.
const appleIconBytes=fs.readFileSync(path.join(root,'images/app/apple-touch-icon-180-v2.png'));
const appleIcon=asset('apple-touch-icon','png',appleIconBytes);
for(const name of ['apple-touch-icon.png','apple-touch-icon-precomposed.png'])write(name,appleIconBytes);
const siteCss=asset('site','css',read('src/styles/site.css')+'\n'+read('src/styles/stages.css')+'\n'+read('src/styles/concerts.css')+'\n'+read('src/styles/letter.css')+'\n'+read('src/styles/pwa.css')+'\n'+read('src/styles/home-upcoming.css')+'\n'+read('src/styles/birthday-popup.css'));
const notificationsCss=asset('notifications','css',read('src/styles/notifications.css'));
const notificationsJs=asset('notifications','js',bundle('src/client/notifications.js'));
write('about/notifications/sw.js',read('src/notifications-worker.js'));
const pwaJs=asset('pwa','js',bundle('src/client/pwa.js'));
const offlineJs=asset('offline','js',bundle('src/client/offline.js'));
// Inline the original image so the single cached fallback works without any network request.
const offlineImage=fs.readFileSync(path.join(root,'images/app/seeya-offline-characters.png'));
const offlineHtml=read('src/offline.html').replace('{{offlineIllustration}}','data:image/png;base64,'+offlineImage.toString('base64'));
const offlineHash=crypto.createHash('sha256').update(offlineHtml).digest('hex').slice(0,12);
const offlinePaths=routes.flatMap(r=>[r.path,...(r.path==='/'?['/index.html']:[r.path.slice(0,-1),r.path+'index.html'])]);
write('offline.html',offlineHtml);
write('sw.js',read('src/service-worker.js').replace('__OFFLINE_HASH__',JSON.stringify(offlineHash)).replace('__PUBLIC_PATHS__',JSON.stringify(offlinePaths)));
const quizCss=asset('lyric-quiz','css',read('src/styles/lyric-quiz.css'));
const mobileMenuJs=asset('mobile-menu','js',read('src/client/mobile-menu.js'));
const siteJs=asset('site','js',bundle('src/client/site.js'));
const quizJs=asset('lyric-quiz','js',bundle('src/client/lyric-quiz.js'));
const fanCss=asset('fan-gallery','css',read('src/styles/fan-gallery.css'));
const fanJs=asset('fan-gallery','js',bundle('src/client/fan-gallery.js'));
const examCss=asset('seeya-exam','css',read('src/styles/exam.css'));
const examJs=asset('seeya-exam','js',bundle('src/client/exam.js'));
const dictionaryCss=asset('dictionary','css',read('src/styles/dictionary.css'));
const dictionaryJs=asset('dictionary','js',bundle('src/client/dictionary.js'));
const calendarCss=asset('calendar','css',read('src/styles/calendar.css'));
const calendarJs=asset('calendar','js',bundle('src/client/calendar.js'));
const podcastCss=asset('podcasts','css',read('src/styles/podcasts.css'));
const podcastJs=asset('podcasts','js',bundle('src/client/podcasts.js'));
const radioCss=asset('radio','css',read('src/styles/radio.css'));
const radioJs=asset('radio','js',bundle('src/client/radio.js'));
const mapCss=asset('seeya-map','css',read('src/styles/seeya-map.css'));
const mapJs=asset('seeya-map','js',bundle('src/client/seeya-map.js'));
const passportFonts=[['Passport Dodum','GowunDodum-Regular'],['Passport Batang','GowunBatang-Regular'],['Passport Pen','NanumPenScript-Regular']].map(([family,name])=>({family,url:asset(name,'woff2',fs.readFileSync(path.join(root,'src/vendor/passport-fonts',name+'.woff2')))}));
const passportFontCss=passportFonts.map(f=>`@font-face{font-family:"${f.family}";src:url("${f.url}") format("woff2");font-style:normal;font-weight:400;font-display:swap}`).join('\n');
const passportCss=asset('passport','css',passportFontCss+'\n'+read('src/styles/passport.css'));
const passportBundle=bundle('src/client/passport.js');
// Retired test editor is no longer bundled separately.
// Preserve the public diary and its existing personal storage key.
const diaryJs=asset('diary','js',passportBundle.replaceAll('/passport/test/','/diary/').replaceAll('/passport/sw.js','/diary/sw.js'));
const adminCss=asset('archive-admin','css',read('src/admin/admin.css'));
const adminJs=asset('archive-admin','js',bundle('src/admin/admin.js'));
write('game/worldcup/catalog.json',JSON.stringify(require('./src/shared/worldcup-manifest').manifest())+'\n');
write('manage/index.html',read('src/admin/template.html').replace('{{adminCss}}',adminCss).replace('{{adminJs}}',adminJs).replace('{{worldcupConfig}}',esc(JSON.stringify(json('src/data/worldcup-stats.json')))));
const archiveRows=json('data/archive.json');
const mapCoverage=require('./src/shared/map-archive').coverage(archiveRows,json('src/data/map-places.json').places,json('src/data/map-archive-pending.json'));
write('map/coverage.json',JSON.stringify(mapCoverage,null,2)+'\n');
console.log('Map archive coverage: '+JSON.stringify(mapCoverage.summary));
if(mapCoverage.summary.unreviewed)console.warn('::warning::New archive venues need map review. Open /manage/ → 지도 연결 확인.');
const {buildEvents,buildAnniversaries}=require('./src/shared/calendar-data');
const {calendarICS}=require('./src/shared/calendar-ics');
const debut=archiveRows.find(row=>row.id==='20060312-inkigayo-debut');
if(!debut)throw Error('Missing debut record for calendar');
const calendarData={asOf:site.snapshotDate.slice(0,10),events:buildEvents(archiveRows),anniversaries:buildAnniversaries(json('src/data/members.json'),json('src/data/albums.json'),debut)};
write('calendar/events.json',JSON.stringify(calendarData)+'\n');
write('calendar/activities.ics',calendarICS(calendarData.events));
write('calendar/anniversaries.ics',calendarICS(calendarData.anniversaries,'씨야 기념일'));
const mapPlaces=require('./src/shared/seeya-map').resolvePlaces(json('src/data/map-places.json'),archiveRows);
const passportCatalog=require('./src/shared/passport-catalog')(archiveRows,[...calendarData.events,...calendarData.anniversaries],mapPlaces,json('src/data/concerts.json').find(c=>c.id==='the-fan-2026'),site.snapshotDate);
const examBanks=require('./src/shared/exam').banks;
if(!examBanks.every(b=>b.questions.length===examBanks[0].questions.length&&b.points===examBanks[0].points))throw Error('Diary play presets need area-specific question counts');
passportCatalog.playFormats={lyrics:{total:10,maxScore:10},exam:{total:examBanks[0].questions.length,maxScore:examBanks[0].questions.length*examBanks[0].points}};
const worldcupRoute=json('src/data/worldcup-test-route.json'),gamesTestRoute=json('src/data/games-test-route.json');
const clinicRoute=json('src/data/clinic-test-route.json'),clinicCss=asset('clinic','css',read('src/styles/clinic.css')+'\n'+read('src/styles/clinic-print.css')+'\n'+read('src/styles/clinic-summary.css')),clinicJs=asset('clinic','js',bundle('src/client/clinic.js'));
const retiredRoutes=json('src/data/retired-test-routes.json');
const worldcupCss=asset('worldcup','css',read('src/styles/worldcup.css'));
const worldcupJs=asset('worldcup','js',bundle('src/client/worldcup.js'));
const myConcertRoute=json('src/data/my-concert-test-route.json');
const concertFontCss=[
 ['Concert Jua','Jua-Regular',400],
 ['Concert Yeon Sung','YeonSung-Regular',400],
 ['Concert Gaegu','Gaegu-Regular',400],
 ['Concert Gaegu','Gaegu-Bold',700]
].map(([family,name,weight])=>{
 const file=fs.readFileSync(path.join(root,'src/vendor/concert-fonts',name+'.woff2'));
 const url=asset(name,'woff2',file);
 return `@font-face{font-family:"${family}";src:url("${url}") format("woff2");font-weight:${weight};font-display:swap}`;
}).join('\n');
const myConcertCss=asset('my-concert','css',[passportFontCss,concertFontCss,read('src/styles/my-concert.css')].join('\n'));
const myConcertJs=asset('my-concert','js',bundle('src/client/my-concert.js'));
write('game/my-concert/catalog.json',JSON.stringify(require('./src/shared/my-concert-catalog').catalog(archiveRows))+'\n');
const galaxyRoute=json('src/data/galaxy-test-route.json');
const magazineCss=asset('magazine','css',read('src/styles/magazine.css'));
const galaxyCss=asset('galaxy','css',read('src/styles/galaxy.css'));
const galaxyJs=asset('galaxy','js',bundle('src/client/galaxy.js'));
// Keep the local test route alongside the public atlas in routes.json.
const liveRoutes=outputRoot!==root?[{key:'live-test',path:'/music/live/test/',title:'씨야 라이브 도감 · SEEYA ARCHIVE',description:'THE FAN 8회차의 노래와 근거 자료를 비교하는 라이브 도감',unlisted:true,noindex:true}]:[];
const liveCss=asset('live','css',read('src/styles/live.css'));
const liveJs=asset('live','js',bundle('src/client/live.js'));
const ourStageRoute=json('src/data/our-stage-test-route.json');
const ourStageCss=asset('our-stage','css',read('src/styles/our-stage.css')+'\n'+read('src/styles/our-stage-choreo.css')+'\n'+read('src/styles/our-stage-first-release.css')+'\n'+read('src/styles/our-stage-leisure.css')+'\n'+read('src/styles/our-stage-capsule-design.css')+'\n'+read('src/styles/our-stage-room.css')+'\n'+read('src/styles/our-stage-mobile.css'));
const ourStageJs=asset('our-stage','js',bundle('src/client/our-stage.js'));
const photosRaw=json('data/photos.json');
const photos=(Array.isArray(photosRaw)?photosRaw:photosRaw.photos||[]).filter(x=>x&&x.hidden!==true).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||Number(a.order||999)-Number(b.order||999));
const template=read('src/template.html').replaceAll('{{mainNavigation}}', read('src/main-navigation.html').trim());
const files=[];
for(const route of [...routes,worldcupRoute,gamesTestRoute,clinicRoute,myConcertRoute,galaxyRoute,ourStageRoute,...liveRoutes]){
 const key=route.key;
 const render=require('./src/pages/'+(key==='fanchant'?'music':key==='fan-letters'?'galaxy-test':key==='live'?'live-test':key)+'.js');
 let content;
 if(key==='news')content=render(json('data/news.json'));
 else if(key==='live'||key==='live-test')content=render(route,archiveRows,passportCatalog);
 else if((key==='map'||key==='map-preview'))content=render(archiveRows);
 else if(key==='calendar')content=render(calendarData);
 else if(key==='passport')content=render(passportCatalog).replaceAll('/passport/test/',route.path);
 else if(key==='radio'||key==='podcasts')content=render(archiveRows,site.snapshotDate);
 else if(key==='home')content=render(archiveRows,new Date(site.snapshotDate))+
  '<script type="application/json" id="homeLinks">'+JSON.stringify(require('./src/shared/home-links').homeLinks(mapPlaces,passportCatalog.tour)).replace(/</g,'\\u003c')+'</script>';
 else if(key==='archive')content=render(require('./src/shared/archive-data').mergeArchive(json('data/archive.json')));
 else if(key==='gallery')content=render(photos,new Date(site.snapshotDate));
 else if(key==='today'){let seed=465;const random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);content=render(new Date(site.snapshotDate),random,json('data/archive.json'));}
 else if(key==='stages'||key==='song'||key==='concerts'||key==='concert')content=render(route,json('data/archive.json'));
 else if(key==='music'||key==='fanchant')content=render(route.path);
 else content=render();
 if(!content||content.includes('undefined'))throw new Error('Invalid content for '+key);
 const vars={mobileTabs:require('./src/shared/mobile-tabs')(route.path),pageHead:(key==='letter'||key==='about')?'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nanum+Pen+Script&amp;display=swap">':'',page:key,title:esc(route.title),description:esc(route.description),canonical:esc(site.origin+(key==='letter'?'/about/':route.path==='/radio/test/'?'/radio/':route.path)),content,siteCss,quizCss,scripts:(key==='quiz'?`<script defer src="${quizJs}"></script>\n`:'')+`<script defer src="${siteJs}"></script>`};
 if(key==='worldcup-test'||key==='worldcup'){vars.pageHead=`<meta name="referrer" content="strict-origin-when-cross-origin"><link rel="stylesheet" href="${worldcupCss}">`;vars.scripts=`<script defer src="${worldcupJs}"></script>`+(key==='worldcup'?`<script defer src="${siteJs}"></script>`:'');}
 if(key==='clinic'||key==='clinic-test'){vars.pageHead=`<link rel="stylesheet" href="${clinicCss}">`;vars.scripts=`<script defer src="${clinicJs}"></script>`;}
 if(key==='my-concert-test'||key==='my-concert'){vars.pageHead=`<link rel="stylesheet" href="${myConcertCss}">`;vars.scripts=`<script defer src="${myConcertJs}"></script>`;}
 if(key==='our-stage-test'||key==='our-stage'){vars.pageHead=`<link rel="stylesheet" href="${ourStageCss}">`;vars.scripts=`<script defer src="${ourStageJs}"></script>`;}
 if(key==='first-again-magazine')vars.pageHead=`<link rel="stylesheet" href="${magazineCss}">`;
 if(key==='galaxy-test'||key==='fan-letters'){vars.pageHead=`<link rel="stylesheet" href="${galaxyCss}">`;vars.scripts=`<script defer src="${galaxyJs}"></script>`;}
 if(key==='live'||key==='live-test'){vars.pageHead=`<meta name="referrer" content="strict-origin-when-cross-origin"><link rel="stylesheet" href="${liveCss}">`;vars.scripts=`<script defer src="${liveJs}"></script>`;}
 if(key==='diary-privacy')vars.pageHead+=`<link rel="stylesheet" href="${passportCss}">`;
 if(key==='passport'){vars.pageHead=`<meta name="referrer" content="no-referrer"><link rel="stylesheet" href="${passportCss}"><link rel="stylesheet" href="${myConcertCss}">`;vars.scripts=`<script defer src="${diaryJs}"></script>`;}
 if(key==='radio'){vars.pageHead+=`<link rel="stylesheet" href="${radioCss}">`;vars.scripts=`<script defer src="${radioJs}"></script>`;}
 if((key==='map'||key==='map-preview')){vars.pageHead=`<link rel="stylesheet" href="${mapCss}">`;vars.scripts=`<script defer src="${mapJs}"></script>`;}
 if(key==='podcasts'){vars.pageHead+=`<link rel="stylesheet" href="${radioCss}"><link rel="stylesheet" href="${podcastCss}">`;vars.scripts=`<script defer src="${podcastJs}"></script>`;}
 if(key==='dictionary'){vars.pageHead+=`<link rel="stylesheet" href="${dictionaryCss}">`;vars.scripts+=`\n<script defer src="${dictionaryJs}"></script>`;}
 if(key==='notifications'){vars.pageHead+=`<link rel="stylesheet" href="${notificationsCss}">`;vars.scripts+=`<script defer src="${notificationsJs}"></script>`;}
 if(key==='calendar'){vars.pageHead+=`<link rel="stylesheet" href="${calendarCss}">`;vars.scripts=`<script defer src="${calendarJs}"></script>`;}
 if(key==='fans'){vars.pageHead+=`<link rel="stylesheet" href="${fanCss}">`;vars.scripts+=`\n<script defer src="${fanJs}"></script>`;}
 if(key==='exam'||key==='exam-preview'){vars.pageHead=`<meta name="referrer" content="no-referrer"><link rel="stylesheet" href="${examCss}">`;vars.scripts=`<script defer src="${examJs}"></script>`;}
 vars.scripts+=`\n<script defer src="${mobileMenuJs}"></script>`;
 vars.themeColor=esc(pwa.theme_color);
 vars.pwaHead=route.unlisted?'':`<link rel="icon" type="image/png" sizes="192x192" href="/images/app/favicon-192.png">\n<link rel="manifest" href="/manifest.webmanifest">\n<link rel="apple-touch-icon" sizes="180x180" href="${appleIcon}">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="${esc(pwa.short_name)}">\n<meta name="apple-mobile-web-app-status-bar-style" content="default">`;
 if(!route.unlisted&&key!=='passport')vars.scripts+=`\n<script defer src="${pwaJs}"></script>\n<script defer src="${offlineJs}"></script>`;
 let output=template.replace(/\{\{(\w+)\}\}/g,(_,key)=>{if(!(key in vars))throw new Error('Unknown template key '+key);return vars[key];});
 if(route.noindex)output=output.replace(/(<meta name="(?:robots|googlebot)" content=")[^"]+/g,'$1noindex,follow');
 if(key==='passport')output=output.replace(/<script\b[^>]*src="(?:https:\/\/www\.googletagmanager\.com\/[^\"]*|\/assets\/(?:analytics|visitor-count)\.js)"[^>]*><\/script>\s*/g,'');
 if(route.unlisted){
  output=output.replace(/(<meta name="(?:robots|googlebot)" content=")[^"]+/g,'$1noindex,nofollow,noarchive,nosnippet');
  output=output.replace(/<script\b[^>]*src="(?:https:\/\/www\.googletagmanager\.com\/[^\"]*|\/assets\/(?:analytics|visitor-count)\.js)"[^>]*><\/script>\s*/g,'');
 }
 const file=route.path.slice(1)+'index.html';write(file,'<!-- Generated by node build.js. DO NOT EDIT. -->\n'+output);if(!route.unlisted)files.push(file);
}
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+routes.filter(r=>r.key!=='letter'&&!r.noindex).map(r=>'  <url><loc>'+esc(site.origin+r.path)+'</loc></url>').join('\n')+'\n</urlset>\n');
write('passport/index.html',read('src/passport-redirect.html'));
const diaryFiles=[myConcertCss,...assets.filter(p=>/\/(?:Jua-Regular|YeonSung-Regular|Gaegu-Regular|Gaegu-Bold)\./.test(p)).map(p=>'/'+p),...passportFonts.map(f=>f.url),'/diary/',siteCss,passportCss,diaryJs,mobileMenuJs,'/manifest.webmanifest','/images/app/favicon-192.png',appleIcon];
const diaryWorker=read('src/passport-worker.js').replaceAll('/passport/test/','/diary/').replaceAll('/passport/test','/diary').replaceAll('seeya-passport-shell-','seeya-diary-shell-');
const diaryDigest=crypto.createHash('sha256').update(fs.readFileSync(path.join(outputRoot,'diary/index.html'))).update(diaryWorker).digest('hex').slice(0,12);
write('diary/sw.js',diaryWorker.replace('__PASSPORT_CACHE__',JSON.stringify('seeya-diary-shell-'+diaryDigest)).replace('__PASSPORT_FILES__',JSON.stringify(diaryFiles)));
// Replace retired applications with tiny redirects, preserving bookmarks and diary hashes.
const retiredFiles=[];
for(const route of retiredRoutes){const file=route.from.slice(1)+'index.html';write(file,require('./src/shared/retired-route')(route.to));retiredFiles.push(file);}
write('passport/sw.js',read('src/retired-passport-worker.js'));
// Keep previously published hashed assets: cached HTML may still reference them.
write('manifest.webmanifest',JSON.stringify(pwa,null,2)+'\n');
write('build-manifest.json',JSON.stringify({version:site.version,baseline:site.baseline,files:[...files,'sitemap.xml','manifest.webmanifest','sw.js'],assets,auxiliary:['about/notifications/sw.js','apple-touch-icon.png','apple-touch-icon-precomposed.png',...liveRoutes.map(r=>r.path.slice(1)+'index.html'),ourStageRoute.path.slice(1)+'index.html',galaxyRoute.path.slice(1)+'index.html','game/my-concert/catalog.json',myConcertRoute.path.slice(1)+'index.html','game/worldcup/catalog.json','diary/sw.js','passport/index.html','passport/sw.js','map/coverage.json','offline.html','manage/index.html','calendar/events.json','calendar/activities.ics','calendar/anniversaries.ics',...retiredFiles,worldcupRoute.path.slice(1)+'index.html',gamesTestRoute.path.slice(1)+'index.html',clinicRoute.path.slice(1)+'index.html']},null,2)+'\n');
console.log(`Built ${routes.length} public pages, ${6+liveRoutes.length} unlisted test pages and ${assets.length} versioned assets.`);
if(outputRoot!==root)console.log('Local preview prepared. Repository HTML files were not changed.');

// Public builds always include the reviewed renewal. The legacy pass supplies original game runtimes.
if(outputRoot===root&&!args.includes('--legacy-layout')){require('./scripts/build-renewal');require('./scripts/publish-renewal');}
