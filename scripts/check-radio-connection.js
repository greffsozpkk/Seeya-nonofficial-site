'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('src/client/radio.js','utf8');
function boot(){
 const nodes={},scripts=[],players=[],timers=new Map();let now=0,seq=0;
 const element=()=>({handlers:{},parentElement:{},dataset:{},disabled:true,hidden:false,value:'',textContent:'',innerHTML:'',checked:false,addEventListener(k,f){this.handlers[k]=f;},setAttribute(){},scrollIntoView(){},focus(){},remove(){this.removed=true;}});
 const ids=[...fs.readFileSync('src/pages/radio.js','utf8').matchAll(/id="(radio\w+)"/g)].map(m=>m[1]);ids.forEach(id=>nodes[id]=element());
 const rows=[{id:'a',videoId:'aaaaaaaaaaa',title:'A',date:'2026-12-07',members:['이보람']},{id:'b',videoId:'bbbbbbbbbbb',title:'B',date:'2026-12-06',members:['남규리']}];
 nodes.radioData.textContent=JSON.stringify(rows);nodes.radioMedia.replaceChildren=()=>{};nodes.radioMedia.appendChild=el=>{nodes.radioPlayer=el;};
 const document={hidden:false,getElementById:id=>nodes[id],querySelectorAll:()=>[],querySelector:()=>element(),addEventListener(){},createElement:element,head:{appendChild:el=>scripts.push(el)}};
 const window={addEventListener(){}};
 const sandbox={require:ref=>require(ref.replace('../shared/','../src/shared/')),window,document,URL,URLSearchParams,location:{origin:'https://seeya-fanpage.com'},localStorage:{getItem:()=>null,setItem(){}},setInterval(){},setTimeout(fn,ms){const id=++seq;timers.set(id,{fn,at:now+ms});return id;},clearTimeout:id=>timers.delete(id)};
 vm.runInNewContext(source,sandbox);
 function sdk(){window.YT={Player:function(id,options){const frame=nodes[id],videoId=new URL(frame.src).pathname.split('/').pop();const player={getVideoData:()=>({video_id:videoId}),getCurrentTime:()=>0,getDuration:()=>300,getPlayerState:()=>2,getAvailablePlaybackRates:()=>[1],getPlaybackRate:()=>1,destroy(){this.destroyed=true;}};players.push({frame,player,events:options.events});return player;}};}
 function tick(ms){const end=now+ms;for(let n=0;n<1000;n++){const job=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];if(!job||job[1].at>end)break;now=job[1].at;timers.delete(job[0]);job[1].fn();}now=end;}
 const ready=p=>p.events.onReady({target:p.player});
 return {nodes,scripts,players,window,sdk,tick,ready,select:id=>nodes.radioList.handlers.click({target:{closest:()=>({dataset:{radioId:id}})}})};
}
let h=boot();h.tick(12000);assert(h.nodes.radioPlay.disabled);assert.equal(h.nodes.radioPodcastReload.hidden,false,'YouTube connection failure needs an accessible retry');
assert(h.nodes.radioSelectionStatus.textContent.includes('다시 연결'));
h.nodes.radioPodcastReload.handlers.click();assert.equal(h.scripts.length,2,'Retry a stalled SDK request');h.sdk();h.window.onYouTubeIframeAPIReady();h.ready(h.players.at(-1));assert.equal(h.nodes.radioPlay.disabled,false);
// SDK became usable without the expected global callback: recover without reloading video.
h=boot();const frame=h.nodes.radioPlayer;h.sdk();h.tick(500);assert.equal(h.players.length,1);assert.equal(h.nodes.radioPlayer,frame);h.ready(h.players[0]);assert.equal(h.nodes.radioPlay.disabled,false);
// A selection while the first player is connecting must invalidate its callbacks.
h=boot();h.sdk();h.window.onYouTubeIframeAPIReady();const stale=h.players[0];h.select('b');assert.equal(stale.player.destroyed,true);assert.notEqual(h.nodes.radioPlayer,stale.frame);assert(h.nodes.radioPlayer.src.includes('bbbbbbbbbbb'));h.ready(stale);assert(h.nodes.radioPlay.disabled);h.ready(h.players.at(-1));assert.equal(h.nodes.radioPlay.disabled,false);
// A network error permits a fresh script; an old script error cannot disable a newer connection.
h=boot();const old=h.scripts[0];old.onerror();h.nodes.radioPodcastReload.handlers.click();h.sdk();h.window.onYouTubeIframeAPIReady();h.ready(h.players.at(-1));old.onerror();assert.equal(h.nodes.radioPlay.disabled,false);
// A media error is not later overwritten by a connection-timeout message or late ready event.
h=boot();h.sdk();h.window.onYouTubeIframeAPIReady();const broken=h.players[0];broken.events.onError({data:153});const message=h.nodes.radioSelectionStatus.textContent;h.tick(13000);assert.equal(h.nodes.radioSelectionStatus.textContent,message);h.ready(broken);assert(h.nodes.radioPlay.disabled);
console.log('PASS radio connection: timeout retry, missed callback recovery, loading selection, stale script/events and distinct media errors.');
