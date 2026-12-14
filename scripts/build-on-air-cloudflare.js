'use strict';
// Local-only by default. A public build always uses the dedicated HTTPS Worker.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {render}=require('../src/renewal/shell'),{links}=require('../src/renewal/public-release');
const publish=process.argv.includes('--public');
const root=path.resolve(__dirname,'..'),target=path.join(root,publish?'on-air':'on-air/cloudflare-test');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const {firebase,...config}=require('../src/data/on-air-test.json');
config.worker=publish?'https://seeya-on-air-chat.seeya-push-test.workers.dev':process.env.ON_AIR_WORKER||'http://127.0.0.1:8794';
if(!publish)config.preview=true;
if(config.worker!=='http://127.0.0.1:8794'&&!/^https:\/\/[a-z0-9.-]+$/.test(config.worker))throw Error('Invalid ON_AIR_WORKER origin');
config.mode='cloudflare';
const files={'config.json':JSON.stringify(config,null,2)+'\n','core.js':read('src/shared/on-air.js'),
 'on-air.css':read('src/styles/on-air.css')+'\n#oaNotice{padding:10px 14px;background:#fff0f4;color:#72284c;border-radius:10px;overflow-wrap:anywhere} #omPin{margin:1rem 0} #omGate [hidden]{display:none!important}\n',
 'socket.js':read('src/client/on-air-cloudflare.js')};
const version=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,12);
for(const admin of [false,true]){
 const name=admin?'on-air-manage':'on-air-test',prefix=admin?'../':'./',entry=admin?'manager.js':'viewer.js';
 files[entry]=read('src/client/'+name+'.js').replace("'./on-air-firebase.js'","'./socket.js?v="+version(files['socket.js'])+"'");
 let content=require('../src/pages/'+name)();
 if(publish){
  content=content.replace('테스트 채널','예약 단관')
   .replace(/ *<p id="omDemo"[^>]*>.*?<\/p>/,'')
   .replace('1 / 2 · 계정 확인','방송 관리')
   .replace('<label>이메일<input id="omEmail"','<label hidden>이메일<input disabled id="omEmail"')
   .replace('<label>비밀번호<input id="omPassword"','<label>Google OTP 인증번호<input id="omPassword" inputmode="numeric" maxlength="6" pattern="[0-9]{6}"')
   .replace('autocomplete="current-password"','autocomplete="one-time-code"')
   .replace('다음 단계에서 Google OTP 앱의 6자리 코드를 입력합니다.','Google OTP 앱에 표시된 6자리를 입력하세요.')
   .replace('id="omLogin" disabled>다음','id="omLogin" disabled>로그인')
   .replace('</form>','<button type="button" class="oa-secondary" id="omRecovery">복구 코드 사용</button></form>');
 }
 if(admin)content=content.replace('30명 기준 예상 전송량','방송당 채팅 한도')
  .replace(/접속 인원은 계정 기준입니다\..*?제외합니다\./,'같은 브라우저의 여러 탭은 한 명으로 집계합니다. 새 방송을 시작하거나 예약하면 이전 채팅을 지웁니다.')
  .replace('차단된 계정','차단된 브라우저')
  .replace('<div id="omMessages">','<form id="omPin"><label>고정 공지<input id="omNotice" maxlength="200" placeholder="비워서 저장하면 공지가 사라집니다"></label><button class="oa-secondary">공지 저장</button></form><div id="omMessages">');
 else content=content.replace('<div class="oa-chat-status"', '<div id="oaNotice" role="status" hidden></div><div class="oa-chat-status"')
  .replace('회원가입 없이 닉네임으로 참여해요.','닉네임·채팅·신고와 브라우저 식별값은 방송 종료 후 최대 7일간 보관합니다.');
 const tag=f=>prefix+f+'?v='+version(files[f]);
 files[admin?'manage/index.html':'index.html']=links(render({key:'on-air-test',content}))
  .replace('data-screen="on-air-test"','data-screen="on-air-cloudflare"')
  .replaceAll('공통 디자인',admin?'방송 관리':'SEEYA ON AIR')
  .replace('<script defer src="/assets/renewal/client.js"></script>','')
  .replace('</head>',`<meta name="robots" content="noindex"><link rel="stylesheet" href="${tag('on-air.css')}"><script defer src="${tag('core.js')}"></script><script type="module" src="${tag(entry)}"></script></head>`);
}
fs.mkdirSync(path.join(target,'manage'),{recursive:true});
for(const [name,data] of Object.entries(files))fs.writeFileSync(path.join(target,name),data);
console.log(path.relative(root,target)+' → '+config.worker);
