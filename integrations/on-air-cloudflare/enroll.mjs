// Operator only, on Windows. No seed, QR or recovery code is written to disk.
// Run from this directory after authenticating Wrangler. Replaces ALL admin credentials.
import {randomBytes,createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {settings} from './auth.js';
const require=createRequire(import.meta.url);
const {QrCode}=require('../../src/vendor/qrcodegen.js');
const hex=n=>randomBytes(n).toString('hex');

function kit(){
 // 32 independent base32 characters encode a 160-bit key.
 const secret=[...randomBytes(32)].map(b=>'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[b&31]).join('');
 const codes=Array.from({length:5},()=>hex(16));
 const config={id:hex(16),secret,backups:codes.map(c=>createHash('sha256').update(c).digest('hex'))};
 const issuer=encodeURIComponent('SEEYA ON AIR');
 const qr=QrCode.encodeText(`otpauth://totp/${issuer}:admin?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`,QrCode.Ecc.MEDIUM);
 const lines=Array.from({length:qr.size},(_,y)=>Array.from({length:qr.size},(_,x)=>qr.getModule(x,y)?'1':'0').join(''));
 if(!settings(JSON.stringify(config)))throw Error('Invalid configuration');
 return {config,display:{lines,codes:codes.map(s=>s.toUpperCase().match(/.{8}/g).join('-'))}};
}

async function enroll(){
 const check=process.argv[2]==='--check';
 if(!check&&process.argv[2]!=='--replace-admin')throw Error('Use --check or --replace-admin');
 const wrangler=require.resolve('wrangler/package.json',{paths:['.','../push-test']}).replace(/package[.]json$/,'bin/wrangler.js');
 const {config,display}=kit();
 const view=spawn('python',['-I','-B','registration.py',...(check?['--check']:[])],
  {windowsHide:true,stdio:['pipe','pipe','ignore']});
 const exited=once(view,'exit');
 view.stdin.on('error',()=>{});
 view.stdin.write(JSON.stringify(display)+'\n');
 try{
  const [line]=await Promise.race([once(view.stdout,'data'),exited.then(()=>[])]);
  if(line?.toString().trim()!=='ready')throw Error('Cannot prepare private setup window');
  if(!check){
   const put=spawnSync(process.execPath,[wrangler,'secret','put','ADMIN_OTP','--config','wrangler.jsonc'],
    {input:JSON.stringify(config),stdio:['pipe','ignore','ignore'],windowsHide:true,
     env:{...process.env,WRANGLER_SEND_METRICS:'false',WRANGLER_LOG:'error',WRANGLER_LOG_SANITIZE:'true'}});
   if(put.status!==0)throw Error('Failed to set ADMIN_OTP');
  }
  view.stdin.end('show\n');
  const [status]=await exited;
  if(status!==0)throw Error('Could not display the enrollment window');
  console.log(check?'Enrollment UI self-check passed':'Enrollment window closed');
 }finally{view.stdin.end();}
}
enroll().catch(e=>{console.error(e.message);process.exitCode=1;});
