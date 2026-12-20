'use strict';
const MODES = {all:'전체 영상',music:'음원 · 뮤직비디오',stage:'커버 · 라이브',content:'방송·유튜브 콘텐츠'};
function validVideo(v) {
 return v && typeof v.youtubeId==='string' && /^[\w-]{11}$/.test(v.youtubeId) && typeof v.videoTitle==='string' && v.videoTitle.length>0 &&
  typeof v.channel==='string' && Number.isInteger(v.durationSeconds) && v.durationSeconds>0 &&
   Number.isSafeInteger(v.viewCount) && v.viewCount>=0 &&
  ['music','stage','content'].includes(v.category) && Number.isFinite(Date.parse(v.checkedAt));
}
function poolFor(videos, mode) {
 const seen=new Set();
 return videos.filter(v=>validVideo(v)&&(!seen.has(v.youtubeId))&&(mode==='all'||v.category===mode)&&(seen.add(v.youtubeId),true));
}
function createGame(videos, random=Math.random) {
 if(videos.length<2)throw Error('비교할 영상이 두 편 이상 필요합니다.');
 const deck=[...videos];
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
 return {deck,index:1,score:0,phase:'question',history:[],correct:null};
}
function pair(game){return [game.deck[game.index-1],game.deck[game.index]];}
function answer(game, choice) {
 if(game.phase!=='question'||!['more','less'].includes(choice))return null;
 const [a,b]=pair(game),equal=a.viewCount===b.viewCount;
 const correct=equal||(choice==='more'?b.viewCount>a.viewCount:b.viewCount<a.viewCount);
 game.correct=correct;game.phase='revealed';if(correct)game.score++;
 game.history.push({left:a.youtubeId,right:b.youtubeId,choice,correct,equal});
 return {correct,equal};
}
function advance(game) {
 if(game.phase!=='revealed')return false;
 if(!game.correct||game.index===game.deck.length-1){game.phase='finished';return false;}
 game.index++;game.phase='question';game.correct=null;return true;
}
function diaryResult(game,mode) {
 if(game.phase!=='finished'||!game.history.length)return null;
 const last=game.history[game.history.length-1];
 return {
  details:{game:'updown',mode:MODES[mode],correct:game.score,total:game.history.length},
  manualOnly:last.correct&&game.history.length<game.deck.length-1
 };
}
module.exports={MODES,diaryResult,validVideo,poolFor,createGame,pair,answer,advance};
