'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {songByTitle,songPath}=require('../src/shared/stage-data');
const dir=path.resolve(__dirname,'../recap/2026/my-test');
const tracks=require('../recap/2026/my-test/tracks.json');
const editorial=require('../recap/2026/months.json');

// Only public completed activities present in this year's archive statistics.
function stageVideos(activities,stops){
  const {sources}=require('../src/shared/concert-data');
  const {mappings,songs,videoId}=require('../src/shared/stage-data');
  const archive=require('../data/archive.json');
  const rows=new Map(archive.map(row=>[row.id,row]));
  const indexed=new Map(mappings.map(m=>[videoId(m.url),m.songIds.map(id=>songs.find(s=>s.id===id)?.name).filter(Boolean)]));
  const unavailable=new Set(require('../data/archive-link-checks.json').issues.filter(x=>x.state==='down').map(x=>x.url));
  const tour=new Map(stops.map(t=>[t.archiveId,t.city]));
  const live=require('../src/shared/live-data').catalog(archive);
  const dates=new Map();
  for(const event of live.evidence){
    const session=live.sessions.find(s=>s.id===event.sessionId);
    for(const link of event.sources)if(link.videoId)dates.set(link.videoId,session.date);
  }
  const catalog=new Map();
  const knownStages=new Set(require('../game/updown/videos.json').videos.filter(v=>v.category==='stage').map(v=>v.youtubeId));
  const performance=/무대|직캠|버스킹|커튼콜|커버|듀엣|노래 뺏기|라이브|\blive\b|가창|모음곡|메들리|앵콜|앙코르|불러보|부를텐데 전체/i;
  const offstage=/생일축하|콘서트 사진|퇴장|무대 뒤에서|무대 전 |무대 치른 일화|무대부터 재결합|무대에 서는 이유|출신 이수근|사랑 고백인 줄|레전드 무대 모아보기|공개재판 43 무삭제/;
  const unrelated=/출근길|퇴근길|출퇴근|입국|출국|대기실|리액션|예고|티저|챌린지|촬영 현장|시구|시상자|예매|홍보|포토월|레드카펫|비하인드|커피차|서포트|현장 스케치|인터뷰|인사말|인사 영상|직후 소감|인스타그램 라이브|라이브 방송|라이브 채팅|(?:무대 |수미와 |데뷔 이야기 )?토크\s*(?:\d부|\(\d|$)|멘트|출근|퇴근|포토타임|기념촬영|공개재판|리허설|브이로그|관객 입장|VCR|공연 후기|팬사인회 후기|메이킹|춤 연습|뮤직비디오|공식 MV/i;
  // Keep previous selections available even when the source has only a channel label.
  const retained=new Set(['QKNH-IrU78U','NC5uSxRT1fw','FKaESb9DTSM','ij94SHzCzfo','0w_viJPsbOk','lRZJ7ax22mw','7nKwMVlEvYg','DzVxR_ALqV0','Tm2OdWE8KBc','XZOKi5OMtAs','xfY6TOljeOY','_ZCscAar_sU','8xHvh2ETk6c','UDRoJbm1dSY','EqsLBqQ0jtQ','X6AllgM6ix4','flGKOYKC1GQ','_qtM-1O_fpE','5N8ci6Rh03g','l9qd-YFAaHk']);
  for(const {id,title,date} of activities){
    const r=rows.get(id),city=tour.get(id);
    if(!r||r.hidden||r.mergedInto||r.eventState==='cancelled')continue;
    const stageEvent=['music-show','concert'].includes(r.type)||r.type==='event'&&!/시구|시상자|촬영 현장|팬 초대/.test(title);
    for(const src of sources(r)){
      const video=videoId(src.url)||src.url.match(/^https?:\/\/(?:www\.|m\.)?youtube\.com\/(?:shorts|live|embed)\/([\w-]{11})(?:[?#/]|$)/)?.[1];
      if(!video||unavailable.has(src.url)||catalog.has(video)&&!city)continue;
      const label=src.label||'',tracks=indexed.get(video);
      if(offstage.test(label)||/인기가요 역대 무대 모음/.test(title))continue;
      const strong=tracks||dates.has(video)||knownStages.has(video)||retained.has(video);
      if(!strong){
        if(unrelated.test(label)||!stageEvent&&unrelated.test(title))continue;
        const inSet=!['album','news'].includes(r.type)&&!/(?:Official|Teaser)\s*(?:MV|M\/V)|뮤비|발매|공식 음원/i.test(title)&&(r.type==='radio'||performance.test(title))&&(r.songs||[]).some(song=>song.length>1&&label.replace(/\s/g,'').toLowerCase().includes(song.replace(/\s/g,'').toLowerCase()));
        const mainLive=performance.test(title)&&(src===r.source||/버스킹/.test(title)||/전체 영상|본편|풀버전/.test(label));
        if(!stageEvent&&!performance.test(label)&&!mainLive&&!inSet)continue;
      }
      const detail=label.split(' · ').slice(1).join(' · ');
      const name=tracks?.join(' · ')||detail||title;
      const keywords=[label,...(src.chapters||[]).map(x=>x.title)].filter(Boolean).join(' ');
      const seoul=city==='서울';
      const second=seoul&&/08[.\-/월 ]*30|둘째|2일차/.test(label);
      const day=dates.get(video)||(second?r.endDate:date);
      const range=seoul&&!dates.has(video)&&!second&&!/08[.\-/월 ]*29|첫날|1일차/.test(label);
      catalog.set(video,{video,record:id,date:day,title:name,source:keywords,...city&&{city},...range&&{end:r.endDate}});
    }
  }
  return [...catalog.values()].sort((a,b)=>b.date.localeCompare(a.date));
}

module.exports=function buildMyRecap(stats,year,tour){
  // The stats page already groups all clips belonging to one archive record.
  const active=new Set(stats.years['2026']);
  const membership=Object.entries(stats.members).map(([name,items])=>[name,new Set(items)]);
  const activities=[...active].map(i=>{
    const {id,date,title}=stats.records[i];
    const members=membership.filter(([,items])=>items.has(i)).map(([name])=>name);
    return {id,date,title,members};
  }).sort((a,b)=>b.date.localeCompare(a.date));
  const counts=new Map(stats.songs.map(s=>[s.id,s.items.filter(i=>active.has(i)).length]));
  function info(id,title,releaseYear,solo=false){
    const song=solo?null:songByTitle(title);
    const rank=song?year.top.findIndex(t=>t.name===song.name)+1:0;
    const count=song?counts.get(song.id):0;
    if(!Number.isInteger(count)||!releaseYear||rank&&year.top[rank-1].count!==count)throw Error('Check stage stats '+title);
    return {id,title,year:releaseYear,count,rank:rank||null,url:song?songPath(song):''};
  }
  const songs=tracks.map(t=>info('song-'+t.video,t.title,Number(t.album.slice(-4))));
  const releases=editorial.releases.flatMap(r=>{
    if(r.title==='First, Again')return songs.filter(t=>t.year===2026&&t.title!=='그럼에도, 우린')
      .map(t=>({...t,id:'release-'+t.id,date:r.date}));
    return (r.parts||[r]).map(p=>({
      ...info(r.id+(p.name||''),r.title+(p.name?' '+p.name:''),Number(r.date.slice(0,4)),r.artist!=='씨야'),date:r.date
    }));
  });
  const stops=year.stops.map(({date,city})=>{
    const show=tour.find(t=>t.date===date);
    const event=stats.activity.tour.find(t=>t.date===date);
    if(!show||!event||stats.records[event.i].id!==show.archiveId)throw Error('Check tour session '+date);
    return {...show,city,url:'/archive/record/'+show.archiveId+'/'};
  });
  if(songs.length!==75||releases.length!==18||new Set([...songs,...releases].map(t=>t.id)).size!==93)
    throw Error('Check personal recap song catalog');
  const videos=stageVideos(activities,stops);
  const base=JSON.stringify({until:year.until,songs,releases,stops,activities},null,2);
  // Keep one clip per line so changes to the video index stay reviewable.
  const clips=videos.map(v=>JSON.stringify(v)).join(',\n    ');
  fs.writeFileSync(path.join(dir,'song-stats.json'),base.slice(0,-2)+',\n  "videos": [\n    '+clips+'\n  ]\n}\n');
};
