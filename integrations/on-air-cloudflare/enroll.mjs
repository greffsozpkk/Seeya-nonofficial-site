// Operator only, on Windows. No seed, QR or recovery code is written to disk.
// Run from this directory after authenticating Wrangler. Choose full enrollment or recovery-only replacement.
import {randomBytes,createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {settings,recoverySettings} from './auth.js';
const require=createRequire(import.meta.url);
const {QrCode}=require('../../src/vendor/qrcodegen.js');
const hex=n=>randomBytes(n).toString('hex');

function kit(recoveryOnly){
 const codes=Array.from({length:5},()=>hex(16));
 const recovery=JSON.stringify({id:hex(16),backups:codes.map(c=>createHash('sha256').update(c).digest('hex'))});
 if(!recoverySettings(recovery))throw Error('Invalid recovery kit');
 const display={lines:[],codes:codes.map(s=>s.toUpperCase().match(/.{8}/g).join('-'))};
 const secrets={ADMIN_RECOVERY:recovery};
 if(recoveryOnly)return {secrets,display};
 // 32 independent base32 characters encode a 160-bit key.
 const secret=[...randomBytes(32)].map(b=>'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[b&31]).join('');
 secrets.ADMIN_OTP=JSON.stringify({id:hex(16),secret});
 const issuer=encodeURIComponent('SEEYA ON AIR');
 const qr=QrCode.encodeText(`otpauth://totp/${issuer}:admin?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`,QrCode.Ecc.MEDIUM);
 display.lines=Array.from({length:qr.size},(_,y)=>Array.from({length:qr.size},(_,x)=>qr.getModule(x,y)?'1':'0').join(''));
 if(!settings(secrets.ADMIN_OTP,recovery))throw Error('Invalid configuration');
 return {secrets,display};
}

async function enroll(){
 const action=process.argv[2];
 const check=['--check','--check-recovery'].includes(action);
 const recoveryOnly=['--replace-recovery','--check-recovery'].includes(action);
 if(!check&&!recoveryOnly&&action!=='--replace-admin')throw Error('Use --check, --check-recovery, --replace-recovery or --replace-admin');
 const wrangler=require.resolve('wrangler/package.json',{paths:['.','../push-test']}).replace(/package[.]json$/,'bin/wrangler.js');
 const {secrets,display}=kit(recoveryOnly);
 if(recoveryOnly&&('ADMIN_OTP' in secrets||display.lines.length))throw Error('Unexpected OTP change');
 const view=spawn('python',['-I','-B','registration.py',...(check?['--check']:[])],
  {windowsHide:true,stdio:['pipe','pipe','ignore']});
 const exited=once(view,'exit');
 view.stdin.on('error',()=>{});
 view.stdin.write(JSON.stringify(display)+'\n');
 try{
  const [line]=await Promise.race([once(view.stdout,'data'),exited.then(()=>[])]);
  if(line?.toString().trim()!=='ready')throw Error('Cannot prepare private setup window');
  if(!check){
   const args=recoveryOnly?['put','ADMIN_RECOVERY']:['bulk'];
   const put=spawnSync(process.execPath,[wrangler,'secret',...args,'--config','wrangler.jsonc'],
    {input:recoveryOnly?secrets.ADMIN_RECOVERY:JSON.stringify(secrets),stdio:['pipe','ignore','ignore'],windowsHide:true,
     env:{...process.env,WRANGLER_SEND_METRICS:'false',WRANGLER_LOG:'error',WRANGLER_LOG_SANITIZE:'true'}});
   if(put.status!==0)throw Error('Failed to configure admin credentials');
  }
  view.stdin.end('show\n');
  const [status]=await exited;
  if(status!==0)throw Error('Could not display the enrollment window');
  console.log(check?'Enrollment UI self-check passed':'Enrollment window closed');
 }finally{view.stdin.end();}
}
enroll().catch(e=>{console.error(e.message);process.exitCode=1;});
