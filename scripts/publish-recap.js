'use strict';
const fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const {render}=require('../src/renewal/shell');
const {links}=require('../src/renewal/public-release');
const read=p=>fs.readFileSync(p,'utf8');
const write=(p,value)=>fs.writeFileSync(p,value+'\n');
const notice='이 페이지는 아티스트 씨야(SeeYa)를 응원하는 팬이 제작한 비영리 팬 페이지입니다. 어떠한 형태의 영리적 목적이나 상업적 수수료 취득, 광고 수익 창출 행위를 하지 않습니다.';
const template=name=>read('src/recap/'+name+'.html').replace('{{notice}}',notice);
const origin='https://seeya-fanpage.com';
const home=read('index.html').split('</head>')[0];
const analytics=[...home.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/g)]
 .map(m=>m[0]).filter(t=>/googletagmanager|\/assets\/analytics\.js/.test(t)).join('\n');
if(!analytics.includes('analytics.js'))throw Error('Missing analytics');
const fonts=render({}).match(/<link href="https:\/\/fonts.googleapis.com[^>]*>/)[0];
// Remove the indexing restriction when the home recap banner returns.
const reviewMeta='<meta name="robots" content="noindex">';
function redirect(title,target){
 return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
${reviewMeta}
<title>${title}</title><link rel="canonical" href="${origin}${target}">
<script>location.replace('${target}'+location.search+location.hash)</script>
<noscript><meta http-equiv="refresh" content="0;url=${target}"></noscript>
</head><body><a href="${target}">${title}</a></body></html>`;
}
function head(monthly){
 const name=monthly?'monthly':'recap';
 const base=monthly?'monthly/monthly':'recap';
 const hash=createHash('sha256');
 for(const file of [base+'.css',base+'.js','months.json','year.json']){
  hash.update(read('recap/2026/'+file).replaceAll('\r\n','\n'));
 }
 const revision=hash.digest('hex').slice(0,12);
 const title=monthly?'월별 리캡 | 2026 씨야 리캡':'2026 씨야 리캡 | 씨야 아카이브';
 const desc=monthly?'1월부터 12월까지, 그달의 주요 영상과 스틸컷을 모았어요.':'데뷔 20주년, 다시 모인 씨야의 한 해';
 const url=origin+'/recap/2026/'+(monthly?'monthly/':'');
 const image=origin+'/recap/2026/media/'+name+'.jpg';
 return `<title>${title}</title>
${reviewMeta}
<meta name="theme-color" content="${monthly?'#ffffff':'#f6e6ee'}"><meta name="description" content="${desc}">
<link rel="canonical" href="${url}"><meta property="og:url" content="${url}">
<meta property="og:type" content="website"><meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}"><meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${image}">
<link rel="stylesheet" href="./${name}.css?v=${revision}"><script defer src="./${name}.js?v=${revision}"></script>
${analytics}`;
}
function publish(){
 require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'recap-media.js')],{stdio:'inherit'});
 const monthly=links(render({key:'recap',content:template('monthly'),extraHead:head(true)}))
  .replace(/<meta name="robots"[^>]*><title>.*?<\/title>/,'')
  .replace('<strong data-page-label>공통 디자인</strong>','<a data-page-label href="/recap/">2026 리캡</a><span aria-hidden="true">/</span><strong data-subpage>월별 리캡</strong>')
  .replace('id="renewal-navigation">[','id="renewal-navigation">[{"key":"recap","label":"2026 리캡"},');
 write('recap/test/index.html',redirect('2026 씨야 리캡','/recap/2026/'));
 write('recap/monthly/index.html',redirect('월별 리캡','/recap/2026/monthly/'));
 write('recap/2026/monthly/index.html',monthly);
 write('recap/2026/index.html',`<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${fonts}<link rel="stylesheet" href="/assets/renewal/tokens.css">
${head(false)}</head><body>${template('cards')}
</body></html>`);
}
module.exports=publish;
if(require.main===module)publish();
