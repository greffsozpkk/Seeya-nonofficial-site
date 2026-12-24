'use strict';
// Run after the original build and build-renewal. Preserve original metadata and
// application data while publishing the reviewed presentation at stable URLs.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),{links}=require('../src/renewal/public-release');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const write=(p,data)=>{fs.mkdirSync(path.dirname(path.join(root,p)),{recursive:true});fs.writeFileSync(path.join(root,p),data);};
const walk=dir=>fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(dir+'/'+e.name):[dir+'/'+e.name]);
const manifest=JSON.parse(read('build-manifest.json'));
if(manifest.renewalRelease)throw Error('Rebuild original inputs with node build.js --legacy-layout before publishing.');
const preview=['home/test/index.html',...walk('renewal/test').filter(p=>p.endsWith('/index.html')&&p!=='renewal/test/index.html'&&!p.includes('/layout-preview/'))];
const pages=preview.map(from=>({from,to:links('/'+from).slice(1),html:read(from)}));
const original=new Map(pages.map(p=>[p.to,fs.existsSync(path.join(root,p.to))?read(p.to):'']));
const assets=new Set();
function collect(text){for(const m of text.matchAll(/\/renewal\/test\/assets\/([\w.-]+)/g)){const name=m[1];if(assets.has(name))continue;assets.add(name);if(/\.(?:js|css|svg)$/.test(name))collect(read('renewal/test/assets/'+name));}}
pages.forEach(p=>collect(p.html));
const offlineLine=read('src/client/passport.js').split(/\r?\n/).find(s=>s.startsWith("if('serviceWorker' in navigator"));
for(const name of assets){
 let data=fs.readFileSync(path.join(root,'renewal/test/assets',name));
 if(/\.(?:js|css|svg)$/.test(name)){
  let code=links(data.toString('utf8'));
  if(name==='diary-client.js')code=code.replace("document.getElementById('ppOffline').textContent='인터넷에 연결한 상태에서 이용해 주세요.';",offlineLine.replaceAll('/passport/sw.js','/diary/sw.js').replaceAll('/passport/test/','/diary/'));
  data=Buffer.from(code);
 }
 write('assets/renewal/'+name,data);
}
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex').slice(0,12);
const versions=html=>html.replace(/\/assets\/renewal\/[\w.-]+\.(?:css|js)(?:\?v=[\w]+)?/g,url=>{const p=url.split('?')[0];return p+'?v='+hash(p.slice(1));});
const standalonePages={
 'archive/stats/index.html':{title:'숫자로 보는 씨야 | 씨야 아카이브',description:'연도별 아카이브와 멤버별 방송 출연, 라디오, 공연, 발매, 수상 기록을 살펴보세요.',color:'#8c4462'},
 ...require('../src/renewal/theme/meta.json'),
 'game/updown/index.html':{title:'씨야 조회수 업다운 · SEEYA PLAY',description:'씨야와 멤버들의 유튜브 영상 두 편을 보고 어느 쪽 조회수가 더 높은지 맞혀 보세요.',color:'#8c4462'},
 'game/christmas/index.html':{title:'씨야 크리스마스 트리 · SEEYA PLAY',description:'좋아하는 씨야 노래 한 소절을 더해 함께 크리스마스 트리와 글자 사진을 완성해요.',color:'#060b10'}
};
function metadata(old,title,url,theme){
 const head=old.match(/<head[^>]*>([\s\S]*?)<\/head>/i)?.[1]||'';
 let tags=[...head.matchAll(/<meta\b[^>]*>|<link\b[^>]*>|<script\b[^>]*>[\s\S]*?<\/script>/gi)].map(m=>m[0]).filter(t=>
  /^<meta/i.test(t)?!/(?:charset|name="(?:viewport|robots|googlebot)")/i.test(t):
  /^<link/i.test(t)?/rel="(?:canonical|manifest|icon|shortcut icon|apple-touch-icon|apple-touch-icon-precomposed)"/.test(t):
  /application\/ld\+json|googletagmanager|\/assets\/analytics\.js/.test(t));
 if(theme){
  // These routes have no legacy HTML. Only reuse common app links and analytics.
  tags=tags.filter(t=>/^<link/i.test(t)?!t.includes('rel="canonical"'):/googletagmanager|\/assets\/analytics\.js/.test(t));
  tags.push(`<meta name="theme-color" content="${theme.color}"><meta name="description" content="${theme.description}"><link rel="canonical" href="https://seeya-fanpage.com${url}">`);
 }
 if(!tags.some(t=>t.includes('rel="canonical"')))tags.push(`<link rel="canonical" href="https://seeya-fanpage.com${url}"><meta name="description" content="${title}">`);
 tags.push('<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">');
 return tags.join('\n');
}
for(const page of pages){
 let html=versions(links(page.html));const runtime=page.to.includes('/runtime/'),url='/'+page.to.replace(/index\.html$/,'');
 if(!runtime){
  const theme=standalonePages[page.to];
  const old=original.get(theme?'about/index.html':page.to),title=theme?.title||old.match(/<title>(.*?)<\/title>/)?.[1]||html.match(/<title>(.*?)<\/title>/)?.[1]||'씨야 아카이브';
  html=html.replace(/<meta name="robots"[^>]*>/g,'').replace(/<title>.*?<\/title>/,`<title>${title}</title>`).replace('</head>',metadata(old,title,url,theme)+'</head>');
  const scripts=[...old.matchAll(/<script\b[^>]*src="\/assets\/(?:pwa|offline)\.[^"]+"[^>]*><\/script>/g)].map(m=>m[0]).join('\n');
  html=html.replace('</body>',scripts+'</body>');
 }
 write(page.to,html.replace(/[ \t]+(?=\r?$)/gm,''));
}
// Keep old bookmarks while using the consolidated page panels.
const aliases={'gallery/characters/index.html':'/gallery/?tab=characters','guide/dictionary/index.html':'/guide/?tab=guide-dictionary','letter/index.html':'/about/?tab=about-letter'};
for(const [file,target] of Object.entries(aliases))write(file,`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>씨야 아카이브</title><link rel="canonical" href="${target}"></head><body><a href="${target}">페이지로 이동</a><script>const u=new URL(${JSON.stringify(target)},location.origin);for(const [k,v]of new URLSearchParams(location.search))if(!u.searchParams.has(k))u.searchParams.append(k,v);u.hash=location.hash;location.replace(u.href);</script></body></html>`);
// Cache the actual renewal diary and its dependencies, including query-versioned assets.
const diary=read('diary/index.html'),cacheFiles=new Set(['/diary/','/manifest.webmanifest','/images/app/favicon-192.png']);
function dependencies(text){for(const m of text.matchAll(/(?:src|href)="(\/[^"#]+)"|url\(['"]?(\/[^)'"\s]+)['"]?\)/g)){const url=m[1]||m[2],p=url.split('?')[0];if(!/\.(?:css|js|woff2|png|svg)$/.test(p)||cacheFiles.has(url)||!fs.existsSync(path.join(root,p)))continue;cacheFiles.add(url);if(/\.(?:css|js)$/.test(p))dependencies(read(p));}}
dependencies(diary);
let worker=read('src/passport-worker.js').replaceAll('/passport/test/','/diary/').replaceAll('/passport/test','/diary').replaceAll('seeya-passport-shell-','seeya-diary-shell-')
 .replace("if(!document&&!FILES.includes(u.pathname))return;","const asset=FILES.find(file=>new URL(file,self.location.origin).pathname===u.pathname);if(!document&&!asset)return;")
 .replace('cache.match(u.pathname)','cache.match(asset)');
const digest=crypto.createHash('sha256').update(diary).update(worker).update([...cacheFiles].join('\n')).digest('hex').slice(0,12);
write('diary/sw.js',worker.replace('__PASSPORT_CACHE__',JSON.stringify('seeya-diary-shell-'+digest)).replace('__PASSPORT_FILES__',JSON.stringify([...cacheFiles])));
const publicFiles=pages.filter(p=>!p.to.includes('/runtime/')).map(p=>p.to);
manifest.files=[...new Set([...manifest.files,...publicFiles])];
manifest.assets=[...new Set([...manifest.assets,'assets/theme/theme.css','assets/theme/theme.js',...[...assets].map(n=>'assets/renewal/'+n)])];
manifest.auxiliary=[...new Set([...manifest.auxiliary,...pages.filter(p=>p.to.includes('/runtime/')).map(p=>p.to)])];
manifest.renewalRelease={version:1,pages:publicFiles,runtime:pages.filter(p=>p.to.includes('/runtime/')).map(p=>p.to)};
write('build-manifest.json',JSON.stringify(manifest,null,2)+'\n');
const recapFiles=['recap/index.html','recap/2026/index.html','recap/2026/monthly/index.html','recap/2026/my/index.html'];
let sitemap=read('sitemap.xml');
for(const file of [...publicFiles,...recapFiles]){
 const url='https://seeya-fanpage.com/'+file.replace(/index\.html$/,'');
 if(!sitemap.includes('<loc>'+url+'</loc>'))sitemap=sitemap.replace('</urlset>',`  <url><loc>${url}</loc></url>\n</urlset>`);
}
write('sitemap.xml',sitemap);
console.log(`Published renewal: ${publicFiles.length} pages, ${assets.size} assets, 6 original game runtimes; public storage and data retained.`);
// Metadata must be present in the GitHub Pages response, even for non-JS crawlers.
require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'share/build.js')],{stdio:'inherit'});
require('./publish-recap')();
require('./prepare-pages-assets').prepare();
