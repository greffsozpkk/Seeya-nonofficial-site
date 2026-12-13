import assert from 'node:assert/strict';
import {messageRows,adminStage,otpChallenge} from '../src/client/on-air-firebase.js';
import fs from 'node:fs';

// Model Firebase DataSnapshot.forEach's early-termination contract.
const snapshot=entries=>({forEach(callback){for(const [key,value] of entries){if(callback({key,val:()=>value}))return true;}return false;}});
const entries=[['a',{text:'first',at:1}],['b',{text:'second\nline',at:2}],['c',{text:'third',at:3}]];
assert.deepEqual(messageRows(snapshot(entries)),entries.map(([id,value])=>({id,...value})));
assert.deepEqual(messageRows(snapshot([])),[]);
const hundred=Array.from({length:100},(_,n)=>[String(n),{text:'message '+n,at:n}]);
assert.equal(messageRows(snapshot(hundred)).length,100);
console.log('PASS Firebase message snapshots: all rows, ordered messages, multiline text and empty results.');

const token={signInProvider:'password',signInSecondFactor:'totp',claims:{email_verified:true}};
assert.equal(adminStage(token,false,true),'access');
assert.equal(adminStage({...token,claims:{email_verified:false}},true,false),'verify');
assert.equal(adminStage({...token,signInSecondFactor:null},true,false),'enroll');
assert.equal(adminStage({...token,signInSecondFactor:null},true,true),'login');
assert.equal(adminStage({...token,signInProvider:'anonymous'},true,true),'login');
assert.equal(adminStage(token,true,true),'ready');
const H={TotpMultiFactorGenerator:{FACTOR_ID:'totp',assertionForSignIn:(uid,code)=>({uid,code})}};
const calls=[];
const resolver={hints:[{factorId:'phone'},{factorId:'totp',uid:'first'},{factorId:'totp',uid:'second'}],
 async resolveSignIn(input){calls.push(input);if(input.code!=='012345')throw Error('invalid');}};
const challenge=otpChallenge(H,resolver);
await assert.rejects(challenge.confirm('1234',0));
assert.equal(calls.length,0);
await assert.rejects(challenge.confirm('987654',0),/invalid/);
await challenge.confirm('012345',1);
assert.deepEqual(calls.at(-1),{uid:'second',code:'012345'});
assert.throws(()=>otpChallenge(H,{hints:[{factorId:'phone'}]}));
const rules=JSON.parse(fs.readFileSync('integrations/on-air/database.rules.json')).rules.onAir;
const room=rules.rooms.$roomId;
for(const expression of [rules.events.$roomId['.write'],room.closed['.write'],room.blocks.$uid['.write'],room.reports['.read'],room.messages.$message['.write']]){
 assert.match(expression,/sign_in_second_factor === 'totp'/);
 assert.match(expression,/sign_in_provider === 'password'/);
 assert.match(expression,/email_verified === true/);
 assert.match(expression,/onAir\/admins/);
}
console.log('PASS admin MFA: account allowlist, verification, enrollment, factor selection, retry, leading zeros and mandatory rule checks.');
