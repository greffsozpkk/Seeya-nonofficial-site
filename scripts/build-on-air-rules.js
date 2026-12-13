'use strict';
// Keep security rules readable here; generated JSON is the deployment artifact.
const fs=require('node:fs'),path=require('node:path');
const admin="auth != null && auth.token.email_verified === true && auth.token.firebase.sign_in_provider === 'password' && auth.token.firebase.sign_in_second_factor === 'totp' && root.child('onAir/admins').child(auth.uid).val() === true";
const live="auth != null && root.child('onAir/events').child($roomId).child('startsAt').isNumber() && root.child('onAir/events').child($roomId).child('startsAt').val() <= now && root.child('onAir/events').child($roomId).child('endsAt').val() > now";
const canSend=live+" && root.child('onAir/rooms').child($roomId).child('closed').val() !== true && root.child('onAir/rooms').child($roomId).child('blocks').child(auth.uid).val() !== true";
const oldSender="root.child('onAir/rooms').child($roomId).child('senders').child(auth.uid)";
const lastMessage="root.child('onAir/rooms').child($roomId).child('messages').child("+oldSender+".child('id').val())";
const str=max=>({'.validate':`newData.isString() && newData.val().length > 0 && newData.val().length <= ${max} && !newData.val().matches(/^[ \\t\\n\\r　 ]*$/)`});
const unknown={'.validate':false};
const rules={rules:{'.read':false,'.write':false,onAir:{
 admins:{'$uid':{'.read':`auth != null && (auth.uid === $uid || (${admin}))`} },
 events:{'$roomId':{'.read':true,'.write':admin,'.validate':"newData.hasChildren(['title','startsAt','endsAt','playlistVersion']) && newData.child('endsAt').val() > newData.child('startsAt').val() && newData.child('endsAt').val() - newData.child('startsAt').val() <= 21600000",title:str(100),startsAt:{'.validate':'newData.isNumber()'},endsAt:{'.validate':'newData.isNumber()'},playlistVersion:str(80),'$other':unknown}},
 rooms:{'$roomId':{
  closed:{'.read':"auth != null",'.write':admin,'.validate':'newData.isBoolean()'},
  blocks:{'.read':admin,'$uid':{'.read':`auth != null && (auth.uid === $uid || (${admin}))`,'.write':admin,'.validate':'newData.isBoolean()'}},
  messages:{'.read':`(${admin}) || ((${live}) && query.orderByChild === 'at' && query.limitToLast > 0 && query.limitToLast <= 100)`,'.indexOn':['at'],'$message':{
   '.read':`(${admin}) || (${live})`,
   '.write':`(${admin}) || ((${canSend}) && !data.exists() && newData.exists() && newData.child('uid').val() === auth.uid && newData.child('at').val() === now && newData.parent().parent().child('senders').child(auth.uid).child('id').val() === $message && newData.parent().parent().child('senders').child(auth.uid).child('at').val() === now && (!${oldSender}.exists() || now - ${oldSender}.child('at').val() >= 3000) && (!${oldSender}.exists() || now - ${oldSender}.child('at').val() >= 30000 || ${lastMessage}.child('text').val() !== newData.child('text').val()))`,
   '.validate':"newData.hasChildren(['uid','nickname','text','at'])",uid:str(128),nickname:str(12),text:str(200),at:{'.validate':'newData.isNumber()'},'$other':unknown
  }},
  senders:{'$uid':{
   '.read':`auth != null && (auth.uid === $uid || (${admin}))`,
   '.write':`(${admin}) || ((${canSend}) && auth.uid === $uid && newData.exists() && newData.child('at').val() === now && (!data.exists() || now - data.child('at').val() >= 3000) && !root.child('onAir/rooms').child($roomId).child('messages').child(newData.child('id').val()).exists() && newData.parent().parent().child('messages').child(newData.child('id').val()).child('uid').val() === auth.uid && newData.parent().parent().child('messages').child(newData.child('id').val()).child('at').val() === now)`,
   '.validate':"newData.hasChildren(['id','at'])",id:str(40),at:{'.validate':'newData.isNumber()'},'$other':unknown
  }},
  presence:{'.read':`(${admin}) || (${live})`,'$uid':{'$connection':{
   '.write':`auth != null && auth.uid === $uid && (!newData.exists() || (${live}))`,
   '.validate':"newData.hasChildren(['at']) && newData.child('at').val() === now",at:{'.validate':'newData.isNumber()'},'$other':unknown
  }}},
  reports:{'.read':admin,'$message':{'$uid':{
   '.write':`(${admin}) || ((${canSend}) && auth.uid === $uid && !data.exists() && newData.exists() && root.child('onAir/rooms').child($roomId).child('messages').child($message).exists())`,
   '.validate':"newData.hasChildren(['reason','at','text','nickname','author']) && newData.child('at').val() === now && newData.child('text').val() === root.child('onAir/rooms').child($roomId).child('messages').child($message).child('text').val() && newData.child('nickname').val() === root.child('onAir/rooms').child($roomId).child('messages').child($message).child('nickname').val() && newData.child('author').val() === root.child('onAir/rooms').child($roomId).child('messages').child($message).child('uid').val()",
   reason:{'.validate':"newData.val() === 'spam' || newData.val() === 'abuse' || newData.val() === 'privacy' || newData.val() === 'other'"},at:{'.validate':'newData.isNumber()'},text:str(200),nickname:str(12),author:str(128),'$other':unknown
  }}}
 }}
}}};
// Dynamic scheduling is writable only by an explicitly registered administrator.
const eventRule=rules.rules.onAir.events.$roomId;
eventRule.description={'.validate':'newData.isString() && newData.val().length <= 400'};
eventRule.revision={'.validate':'newData.isNumber() && newData.val() >= 1 && newData.val() % 1 === 0'};
// RTDB rules have no numChildren(). Canonical keys 0..99 bound this list.
eventRule.playlist={'.validate':'newData.hasChildren()','$index':{
 '.validate':"$index.matches(/^(0|[1-9][0-9]?)$/) && newData.hasChildren(['id','videoId','title','duration'])",
 id:str(80),videoId:{'.validate':"newData.isString() && newData.val().matches(/^[a-zA-Z0-9_-]{11}$/)"},title:str(200),
 duration:{'.validate':'newData.isNumber() && newData.val() >= 1 && newData.val() <= 43200 && newData.val() % 1 === 0'},
 artist:str(100),program:str(200),channel:{'.validate':'newData.isString() && newData.val().length <= 100'},'$other':unknown
}};
eventRule.playback={'.validate':"newData.hasChildren(['itemId','startedAt'])",itemId:str(80),startedAt:{'.validate':'newData.isNumber() && newData.val() >= 0'},'$other':unknown};
// Keep server-side counts compact. A receipt must accompany a fresh message by the same UID.
const room=rules.rules.onAir.rooms.$roomId;
const booking="root.child('onAir/events').child($roomId)";
const ended=`(${admin}) && ${booking}.child('endsAt').isNumber() && ${booking}.child('endsAt').val() <= now`;
room.counts={
 '$start':{'.read':admin,'$uid':{
  '.read':`(${live}) && auth.uid === $uid`,
  '.write':`(${canSend}) && auth.uid === $uid && $start === ('' + ${booking}.child('startsAt').val()) && newData.parent().parent().parent().child('senders').child(auth.uid).child('at').val() === now && (!${oldSender}.exists() || ${oldSender}.child('at').val() < now) && newData.isNumber() && ((!data.exists() && newData.val() === 1) || newData.val() === data.val() + 1)`
 }}
};
// A stale confirmation must fail even if another broadcast has since ended.
room.clearedAt={'.read':admin,'.write':`(${ended}) && newData.val() === ${booking}.child('endsAt').val()`};
for(const key of ['messages','senders','counts','reports']){
 room[key]['.write']=`(${ended}) && !newData.exists() && newData.parent().child('clearedAt').val() === ${booking}.child('endsAt').val()`;
}
const target=path.join(__dirname,'../integrations/on-air/database.rules.json');fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,JSON.stringify(rules,null,2)+'\n');console.log('Generated ON AIR deny-by-default rules.');
