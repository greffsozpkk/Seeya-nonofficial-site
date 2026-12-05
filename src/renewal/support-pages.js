'use strict';
const fs=require('node:fs'),path=require('node:path');
const {links}=require('./preview-boundary');
const {concerts}=require('../shared/concert-data');
const head=(eye,title,desc)=>`<header class="sa-page-heading"><p class="sa-eyebrow">${eye}</p><h1 class="sa-h1">${title}</h1><p class="sa-lede">${desc}</p></header>`;
const guideNav=()=>`<nav class="sa-chips" aria-label="이용 안내"><a class="sa-chip" href="/renewal/test/about/">사이트 소개</a><a class="sa-chip" href="/renewal/test/about/install/">홈 화면에 추가</a><a class="sa-chip" href="/renewal/test/about/notifications/">일정 알림</a><a class="sa-chip" href="/renewal/test/diary/privacy/">개인정보 안내</a></nav>`;
function privacy(){return links(require('../pages/diary-privacy')()
 .replace(/<header class="pp-hero">[\s\S]*?<\/header>/,head('SEEYA DIARY','개인정보 처리 안내','다이어리의 저장·백업·공유 안내예요.')+guideNav()));}

function concertHtml(id,allRows){let html=id?require('../pages/concert')({concertId:id},allRows):require('../pages/concerts')({},allRows);
 html=html.replace(/^<div class="page">/,'').replace(/<\/div>$/,'').replace(/class="eye"/g,'class="sa-eyebrow"').replace(/<h1>/g,'<h1 class="sa-h1">');
 return links(html);
}
function build({allRows,writePage,render,bundle,output,read}){
 fs.writeFileSync(path.join(output,'assets/support.css'),read('src/renewal/support.css'));
 fs.writeFileSync(path.join(output,'assets/support-client.js'),bundle('src/renewal/support-client.js'));
 const page=(url,key,content,label)=>writePage('renewal/test/'+url+'index.html',render({key,content,script:'support-client.js',featureCss:'support.css'}).replace('<body class="sa-root"',`<body data-support-title="${label}" class="sa-root"`));
 page('archive/concerts/','archive',concertHtml(null,allRows),'콘서트 기록관');
 for(const c of concerts(allRows,'9999-12-31'))page('archive/concerts/'+c.id+'/','archive',concertHtml(c.id,allRows),c.name);
 writePage('renewal/test/about/install/index.html',render({key:'about',content:require('./about-page')({panel:'about-install'}),script:'extra-client.js',featureCss:'about.css'}));
 writePage('renewal/test/about/notifications/index.html',render({key:'about',content:require('./about-page')({panel:'about-alert'}),script:'extra-client.js',featureCss:'about.css'}));
 page('diary/privacy/','diary',privacy(),'개인정보 처리 안내');
}
module.exports={build};
