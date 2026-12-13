'use strict';
// Local by default. --public writes only the unlisted viewer and gated manager.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const publish=process.argv.includes('--public');
const root=path.resolve(__dirname,'..'),target=path.join(root,publish?'on-air':'on-air/test');
const config=require('../src/data/on-air-test.json');require('../src/shared/on-air').validate(config);
const revision=crypto.createHash('sha256').update(JSON.stringify(config)).update(fs.readFileSync(__filename));
for(const file of ['src/vendor/qrcodegen.js','src/styles/on-air.css','src/shared/on-air.js','src/client/on-air-test.js','src/client/on-air-firebase.js','src/client/on-air-manage.js','src/client/on-air-preview.js'])revision.update(fs.readFileSync(path.join(root,file)));
const version=revision.digest('hex').slice(0,12);
const {render}=require('../src/renewal/shell'),{links}=require('../src/renewal/public-release');
let html=links(render({key:'on-air-test',content:require('../src/pages/on-air-test')()}));
html=html.replaceAll('공통 디자인','SEEYA ON AIR').replace('<title>SEEYA ON AIR | 씨야 아카이브</title>','<title>SEEYA ON AIR · 로컬 테스트 | 씨야 아카이브</title>')
 .replace(/<script defer src="\/assets\/renewal\/client\.js"><\/script>/,'')
 .replace('</head>',`<link rel="stylesheet" href="./on-air.css?v=${version}"><script defer src="./on-air-core.js?v=${version}"></script><script type="module" src="./on-air-test.js?v=${version}"></script></head>`);
const names=publish?{'on-air-core':'core','on-air-test':'viewer','on-air-firebase':'firebase','on-air-manage':'manager'}:{};
function screen(html){
 if(!publish)return html;
 return html.replace('data-screen="on-air-test"','data-screen="on-air"')
  .replace('SEEYA ON AIR · 로컬 테스트','SEEYA ON AIR').replace('테스트 채널','예약 단관')
  .replace('on-air-core.js','core.js').replace('on-air-test.js','viewer.js').replace('on-air-manage.js','manager.js')
  .replace(/ *<p id="omDemo"[^>]*>.*?<\/p>/,'');
}
fs.mkdirSync(target,{recursive:true});fs.writeFileSync(path.join(target,'index.html'),screen(html));
for(const [from,to] of [['src/styles/on-air.css','on-air.css'],['src/data/on-air-test.json','config.json']])fs.copyFileSync(path.join(root,from),path.join(target,to));
for(const name of ['on-air-core','on-air-test','on-air-firebase','on-air-manage',...publish?[]:['on-air-preview']]){
 const source=name==='on-air-core'?'src/shared/on-air.js':'src/client/'+name+'.js';
 let code=fs.readFileSync(path.join(root,source),'utf8');
 for(const module of ['on-air-firebase','on-air-preview'])code=code.replace(`'./${module}.js'`,`'./${names[module]||module}.js?v=${version}'`);
 fs.writeFileSync(path.join(target,(names[name]||name)+'.js'),code);
}
const manageDir=path.join(target,'manage');fs.mkdirSync(manageDir,{recursive:true});
const qr=fs.readFileSync(path.join(root,'src/vendor/qrcodegen.js'),'utf8').replace('module.exports=qrcodegen;','window.qrcodegen=qrcodegen;');
fs.writeFileSync(path.join(manageDir,'qr.js'),qr.replace(/[ \t]+$/gm,''));
let manage=links(render({key:'on-air-test',content:require('../src/pages/on-air-manage')()})).replaceAll('공통 디자인','방송 관리').replace(/<script defer src="\/assets\/renewal\/client\.js"><\/script>/,'').replace('</head>',`<link rel="stylesheet" href="../on-air.css?v=${version}"><script defer src="../on-air-core.js?v=${version}"></script><script defer src="./qr.js?v=${version}"></script><script type="module" src="../on-air-manage.js?v=${version}"></script></head>`);
fs.writeFileSync(path.join(manageDir,'index.html'),screen(manage));
if(publish){console.log('Built /on-air/ and /on-air/manage/ without local preview tools or setup.');return;}
const setupText=file=>fs.readFileSync(path.join(root,'integrations/on-air',file),'utf8').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const guide=`<section class="oa"><p class="sa-eyebrow">SEEYA ON AIR</p><h1>관리자 계정 설정</h1>
<p><a class="oa-secondary" href="./manage/?demo=1">로컬 체험 시작</a> <a class="oa-secondary" href="./?offline=1">예약 조회 실패 체험</a></p>
<p>로컬 체험은 아래 설정 없이 사용할 수 있습니다. 운영 전에는 Firebase 콘솔에서 Spark 요금제를 확인하고 Cloud Billing 계정을 연결하지 마세요. 사용량은 Realtime Database 사용량 탭에서 확인하세요.</p>
<p>시청자는 익명으로 참여합니다. 방송 관리에는 이메일과 비밀번호, 인증 앱의 6자리 코드가 필요합니다.</p>
<ol><li>Firebase Authentication 설정에서 Identity Platform을 사용하도록 업그레이드합니다. Spark 요금제를 유지하고 익명 로그인과 이메일/비밀번호를 켭니다.</li>
<li><a href="https://shell.cloud.google.com/?project=seeya-on-air" target="_blank" rel="noopener">Google Cloud Shell</a>에서 아래 명령 전체를 한 번 실행합니다. 기존 인증 방법을 유지하고 Google OTP를 켭니다. 완료되면 ‘Google OTP enabled’가 표시됩니다.
<details><summary>Google OTP 설정 명령 보기</summary><textarea readonly rows="9" aria-label="Google OTP 설정 명령">${setupText('enable-totp.sh')}</textarea></details></li>
<li>Realtime Database → 규칙에 아래 내용을 붙여 넣고 게시합니다. 기존 규칙을 따로 수정했다면 먼저 변경 사항을 비교하세요.
<details><summary>보안 규칙 보기</summary><textarea readonly rows="9" aria-label="보안 규칙">${setupText('database.rules.json')}</textarea></details></li>
<li>Authentication → 사용자에서 관리자 이메일 계정을 만들고 해당 UID를 Realtime Database의 onAir/admins 아래 키로 추가합니다. 값은 불리언 true입니다.</li>
<li>관리자 화면에서 이메일을 인증하고 QR 코드를 인증 앱에 등록한 뒤 다시 로그인합니다.</li></ol>
<p><a class="oa-secondary" href="./manage/">관리자 로그인</a></p></section>`;
fs.writeFileSync(path.join(target,'setup.html'),links(render({key:'on-air-test',content:guide})).replaceAll('공통 디자인','ON AIR 연결 안내').replace('<script defer src="/assets/renewal/client.js"></script>','').replace('</head>','<link rel="stylesheet" href="./on-air.css"></head>'));
console.log('Built isolated /on-air/test/. Public pages, menus and sitemap unchanged.');
