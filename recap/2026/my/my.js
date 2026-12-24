import {paint,paintCard,download,fileFor} from './poster.js?v=tour-title-2';
const $=s=>document.querySelector(s);
const book=$('#book'), menu=$('#contents'), player=$('#player'), preview=$('#preview');
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=i=>String(i).padStart(2,'0');
const media='../media/';
const photos=['group-room','group-01','group-02'].map(v=>'/images/gallery/2026-first-again-'+v+'.jpg').concat(media+'2026-still-here-still-us.webp');
const cover='/images/gallery/2026-first-again-cover.webp',tour=media+'the-fan-official-poster.webp';
const key='seeya.my-recap.2026.test.v1';
const empty=()=>({name:'',year:'',moment:'',song:'',ranks:[],stage:'',again:'',cities:[],tourSong:'',favorites:{},note:'',photo:null,skipped:[]});
let step=0,filter="전체",albumIndex=-1,stats,groups;
let data,songs,album,releases,moments,stages,tourStages,stops,all=[],answers=empty(),reading=false,query='',custom='',timer,version=0;
const labels=['나의 2026년','기억에 남는 순간','올해의 노래','나의 4집 TOP 3','올해의 무대','다시 꺼내 들은 곡','THE FAN','세 사람의 시간','씨야에게 한마디','저장'];
const titles=['나의 씨야 리캡','가장 기억에 남는 순간은?','올해의 노래를 골라 주세요','나의 4집 TOP 3','다시 보고 싶은 무대는?','다시 꺼내 들은 씨야 노래는?','어느 공연에 함께했나요?','세 사람의 올해를 골라 봐요','씨야에게 남기는 한마디','나의 리캡이 완성됐어요'];
const guide=['올해의 노래와 무대를 고르면 나만의 리캡이 완성돼요.','올해 씨야와 함께한 한 장면을 골라 주세요.','올해 나온 18곡 중 한 곡을 골라요. 이 단계만 꼭 골라 주세요.','좋아하는 순서대로 3곡을 골라 주세요. 다시 누르면 선택이 풀려요.','올해의 무대를 검색하고 ▶로 살펴본 뒤 한 편을 골라요.','앨범을 고르면 그 앨범의 곡만 보여요.','다녀온 날을 모두 눌러 주세요. 가지 못했다면 건너뛰어도 돼요.','멤버별로 2026년 기록을 찾거나 기억에 남는 활동을 직접 적어 주세요.','마음에 드는 사진을 고르거나 한마디를 남겨 주세요.',''];
const english=['MY SEEYA','THE MOMENT','SONG OF THE YEAR','FIRST, AGAIN','ON STAGE','ON REPEAT','THE FAN','THREE VOICES','DEAR SEEYA','MY RECAP'];
const actions={1:'moment',2:'song',4:'stage',5:'again'};
const current=()=>step;
const chosen=id=>id?all.find(item=>item.id===id):undefined;
const photo=()=>custom||photos[answers.photo??0];
const cityNames=()=>stops.filter(x=>answers.cities.includes(x.date)).map(x=>x.city+' '+x.date.slice(5).replace('-','.'));
const rankTitles=()=>answers.ranks.map(id=>chosen(id).title);
function activity(m,value=answers.favorites[m.name]){
  if(typeof value?.text==='string')return {title:value.text.trim()};
  const record=stats.activities.find(x=>x.id===value&&x.members.includes(m.name));
  if(!record)return null;
  const scene=m.scenes.find(s=>s[2]===record.id);
  return {record:record.id,title:scene?.[1]||record.title.replace(m.name+' · ','')};
}
const favorites=()=>data.members.map(m=>[m.name,activity(m)?.title]);
function youtubeId(raw){
  try{
    const u=new URL(raw.trim().replace(/^(?!https?:\/\/)/i,'https://'));
    if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return '';
    const host=u.hostname.replace(/^www\./,''),[,kind,id]=u.pathname.split('/');
    let video='';
    if(host==='youtu.be')video=kind;
    else if(['youtube.com','m.youtube.com','music.youtube.com','youtube-nocookie.com'].includes(host)){
      if(kind==='watch')video=u.searchParams.get('v');
      if(['shorts','live','embed'].includes(kind))video=id;
    }
    return video&&/^[\w-]{11}$/.test(video)?video:'';
  }catch{return ''}
}
function tourClip(){
  if(!answers.tourSong)return;
  const video=answers.tourSong.slice(5);
  const indexed=stages.find(s=>s.video===video);
  const known=data.months.flatMap(m=>m.videos).find(x=>x.video===video);
  return {video,title:known?.title||indexed?.title||'내가 고른 투어 무대',url:'https://youtu.be/'+video};
}
function say(msg){
  clearTimeout(timer);$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').textContent='',3200);
}
function save(){
  try{localStorage.setItem(key,JSON.stringify(answers))}
  catch{say('이 브라우저에서는 임시 저장을 사용할 수 없어요.')}
}
function ready(i){
  if(i===3)return answers.ranks.length===3;
  if(i===6)return !!(answers.cities.length||answers.tourSong);
  if(i===7)return favorites().every(([,v])=>v);
  if(i===9)return !!answers.song;
  return !actions[i]||!!answers[actions[i]];
}
function present(i){
  if(i===8)return !!(answers.note.trim()||custom||answers.photo!==null);
  return ready(i);
}
function pages(){return labels.map((_,i)=>i).filter(i=>i===9||present(i))}
function skip(i){
  const fields={1:['moment'],3:['ranks'],4:['stage'],5:['again'],6:['cities','tourSong'],7:['favorites'],8:['photo','note']}[i];
  if(!fields)return;
  if(i===8)replacePhoto();
  for(const field of fields)answers[field]=empty()[field];
  if(!answers.skipped.includes(i))answers.skipped.push(i);
}
function touchStep(){
  answers.skipped=answers.skipped.filter(i=>i!==step);
  save();
}
function restore(){
  let s;
  try{s=JSON.parse(localStorage.getItem(key))}catch{return}
  if(!s||typeof s!=='object')return;
  const a=answers;
  for(const k of ['name','note'])if(typeof s[k]==='string')a[k]=s[k].slice(0,k==='name'?12:48);
  if(/^(200[6-9]|201\d|202[0-6])$/.test(s.year))a.year=String(s.year);
  const valid=(items,id)=>items.some(x=>x.id===id);
  for(const [field,items] of Object.entries({moment:moments,song:releases,stage:stages,again:songs}))
    if(valid(items,s[field]))a[field]=s[field];
  if(typeof s.tourSong==='string'&&/^clip-[\w-]{11}$/.test(s.tourSong))a.tourSong=s.tourSong;
  if(Array.isArray(s.ranks))a.ranks=[...new Set(s.ranks)].filter(x=>valid(album,x)).slice(0,3);
  a.cities=stops.filter(x=>Array.isArray(s.cities)&&s.cities.includes(x.date)).map(x=>x.date);
  for(const m of data.members){
    const saved=s.favorites?.[m.name],item=activity(m,saved);
    if(item?.title)a.favorites[m.name]=item.record||{text:item.title.slice(0,80)};
  }
  if(Number.isInteger(s.photo)&&photos[s.photo])a.photo=s.photo;
  if(Array.isArray(s.skipped))for(const i of s.skipped)if(Number.isInteger(i))skip(i);
}
async function start(){
  const json=async url=>{const r=await fetch(url,{cache:'no-cache'});if(!r.ok)throw Error(url);return r.json()};
  // Personal counts and ranks are already bundled together in song-stats.
  [data,songs,stats]=await Promise.all(['../months.json','tracks.json','song-stats.json'].map(json));
  stops=stats.stops;
  const infos=new Map([...stats.songs,...stats.releases].map(t=>[t.id,t]));
  const covers=['20060224-the-first-mind','20070525-lovely-sweet-heart','20080102-california-dream','20080926-brillant-change','20091026-rebloom','20110121-see-you-again','20260514-first-again','20080320-fool-allstar','20090506-womens-generation','20100107-wonder-woman','20100407-personal-taste-part2','20100906-baby-brown','20101008-twentieth-urban','20101011-seeya-davichi','20080313-fate-ost','20071115-koongya-ost'];
  const albums=[...new Set(songs.map(x=>x.album))];
  for(const s of songs){
    s.id='song-'+s.video;s.sub=s.album; s.group=Math.min(7,albums.indexOf(s.album));
    s.info=infos.get(s.id);
    s.img='/og/covers/'+covers[albums.indexOf(s.album)]+'.jpg';
  }
  groups=albums.slice(0,7).concat('OST·협업').map((name,i)=>({
    name,short:name.split(' · ')[0],items:songs.filter(s=>s.group===i)
  }));
  album=songs.filter(s=>s.album.startsWith('First, Again'));
  const videos={'구두':'w6vKt3MsnPE','결혼할까요':'ryC9V5X5pXk','사랑의 인사 2026':'sMV9vkvXV1c','빛의 반대편에서':'yjvTqgRzcXY','노래':'CGgkgRk5xEg','Part.1':'06MOxzzMPvI','Part.2':'DFBk5oSn72Y','첫눈이 뭐길래':'PdwUJOZzy-A','어린 날':'UXAaQyzW8pU'};
  releases=data.releases.flatMap(r=>{
    if(r.title==='First, Again')return album.filter(x=>x.title!=='그럼에도, 우린').map(x=>({...x,id:'release-'+x.id,img:cover,thumb:media+r.cover+'.webp',sub:'씨야 · First, Again'}));
    return (r.parts||[r]).map(p=>({id:r.id+(p.name||''),title:r.title+(p.name?' '+p.name:''),sub:r.artist+' · '+r.date.slice(5).replace('-','.'),thumb:media+r.cover+'.webp',img:r.artist==='씨야'?'/images/gallery/'+r.cover+'.jpg':'covers/'+r.cover+'.jpg',video:videos[p.name||r.title]||album.find(x=>x.title===r.title)?.video}));
  });
  for(const r of releases){
    if(r.video==='DFBk5oSn72Y'){
      r.img=r.thumb='covers/20260906-gyuri-our-love-part2-mv.jpg';
      r.squareCrop=true;
    }
    r.info=infos.get(r.id); r.artist=r.sub.split(' · ')[0];
    r.album=r.album?.split(' · ')[0]||data.releases.find(x=>r.id.startsWith(x.id))?.title;
  }
  const clip=(i,j)=>{const v=data.months[i-1].videos[j];return {record:v.id,id:'clip-'+v.video,title:v.title,sub:pad(i)+'.'+pad(v.day)+' · '+v.channel,video:v.video,img:v.stillImage||'https://i.ytimg.com/vi/'+v.video+'/hq'+(v.frame||'default')+'.jpg',wide:true}};
  // Same YouTube IDs as the linked performances. The Incheon photo comes from
  // https://www.topstarnews.net/news/articleView.html?idxno=16265792 (2026-11-02).
  const performanceImage=video=>['moments/'+video+'.jpg',video,true];
  moments=[
    ['03.12','15년 만의 완전체 재결합',photos[3]],['03.30','첫 팬미팅 RE:BLOOM',...performanceImage('QKNH-IrU78U')],
    ['05.14','정규 4집 First, Again 발매',cover,album[0].video],['06.18','엠카운트다운 컴백 무대',...performanceImage('DzVxR_ALqV0')],
    ['08.27','K-WORLD DREAM AWARDS 수상',clip(8,3).img,clip(8,3).video],['08.29','전국 투어 첫날, 서울',tour,clip(8,4).video],
    ['10.31','전국 투어 마지막 날, 인천','moments/incheon-the-fan.jpg',clip(10,5).video,true],['11.14','불후의 명곡 「사랑하고 싶어」',...performanceImage('X6AllgM6ix4')]
  ].map(([sub,title,img,video,wide])=>({id:'day-'+sub,title,sub,img,video,wide}));
  const recordsById=new Map(stats.activities.map(x=>[x.id,x]));
  const monthly=new Map(data.months.flatMap((m,i)=>m.videos.map((v,j)=>[v.video,clip(i+1,j)])));
  const day=s=>s.slice(5).replace('-','.');
  stages=stats.videos.map(v=>{
    const record=recordsById.get(v.record),known=monthly.get(v.video);
    const date=day(v.date)+(v.end?'–'+day(v.end):'');
    const title=known?.title||v.title;
    const channel=v.source.split(' · ')[0];
    const sub=date+' · '+[v.city,channel].filter(Boolean).join(' · ');
    const search=normalize([v.date,v.end,v.city,v.title,title,v.source,record.title,...record.members,v.video].join('|'));
    return {record:v.record,id:'clip-'+v.video,title,sub,video:v.video,city:v.city,search,
      event:record.title,img:known?.img||'https://i.ytimg.com/vi/'+v.video+'/hqdefault.jpg',wide:true};
  });
  tourStages=stages.filter(s=>s.city);
  all=[...songs,...releases,...moments,...stages];
  restore();$('#menu').disabled=false;render();
}

function play(x){
  if(x.video)return `<button class="play" data-play="${x.video}" aria-label="${e(x.title)} 미리 보기">▶</button>`;
  return '';
}
function choices(items,key){
  return items.map((x,i)=>{
    const rank=answers.ranks.indexOf(x.id)+1;
    const selected=key==='ranks'?!!rank:answers[key]===x.id;
    return `<div class="track"><button class="pick" data-field="${key}" data-id="${e(x.id)}" aria-pressed="${selected}">
      ${key==='again'&&!query?'':key==='ranks'?`<span class="num">${pad(i+1)}</span>`:`<img class="${x.wide?'still':x.squareCrop?'squareCrop':''}" src="${x.thumb||x.img}" alt="" loading="lazy">`}
      <span><strong>${e(x.title)}</strong>${key==='ranks'||key==='again'&&!query?'':`<small>${e(x.sub)}</small>`}</span>
      <span class="mark">${selected?(key==='ranks'?rank:'✓'):''}</span></button>${play(x)}</div>`;
  }).join('')||'<p>일치하는 곡이 없어요. 다른 제목이나 앨범명을 입력해 주세요.</p>';
}
const songsFound=()=>songs.filter(s=>(s.title+s.album+groups[s.group].short).toLowerCase().replace(/\s/g,'').includes(query.toLowerCase().replace(/\s/g,'')));
const rankSlots=()=>[0,1,2].map(i=>answers.ranks[i]?`<button data-field="ranks" data-id="${answers.ranks[i]}" aria-label="${i+1}위 해제">${i+1}. ${e(rankTitles()[i])} ×</button>`:`<span>${i+1}위</span>`).join('');
function collection(){
  if(query.trim())return `<div class="list">${choices(songsFound(),'again')}</div>`;
  const group=groups[albumIndex];
  return `<div class="albums">${groups.map((g,i)=>`<button data-album="${i}" aria-pressed="${i===albumIndex}"><img src="${g.items[0].img}" alt="">${g.short}</button>`).join('')}</div>
    ${group?`<h3 class="top section">${group.name} <small>${group.items.length}곡</small></h3><div class="list">${choices(group.items,'again')}</div>`:''}`;
}
function input(i){
  const a=answers;
  const list=items=>`<div class="list">${choices(items,actions[i])}</div>`;
  switch(i){
    case 0:return `<p class="notice"><b>올해의 노래 한 곡만 골라도 완성돼요.</b> 나머지 단계는 건너뛸 수 있어요.</p><label class="field">닉네임<small>선택</small><input id="name" autocomplete="off" maxlength="12" placeholder="씨야 팬" value="${e(a.name)}"></label>
      <label class="field">처음 좋아한 해<small>선택</small><select id="year"><option value="">언제부터였나요?</option>${Array.from({length:21},(_,j)=>`<option value="${2006+j}" ${a.year==2006+j?'selected':''}>${2006+j}년</option>`).join('')}</select></label>
      <p class="privacy">${lock} 고른 내용은 이 브라우저에만 저장돼요.</p>`;
    case 1:return list(moments);
    case 2:return `<div class="filters">${['전체','씨야',...data.members.map(m=>m.name)].map(n=>`<button data-filter="${n}" aria-pressed="${n===filter}">${n}</button>`).join('')}</div>`+list(releases.filter(r=>filter==='전체'||r.artist===filter));
    case 3:return `<div class="list">${choices(album,'ranks')}</div>`;
    case 4:return `<button class="wide lookup" data-videos="stage">올해 무대 검색 · ${stages.length.toLocaleString('ko-KR')}편</button>
      ${a.stage?list([chosen(a.stage)]):`<h3 class="section">최근 무대</h3>${list(stages.slice(0,5))}`}`;
    case 5:return collection();
    case 6:return `<div class="grid">${stops.map(s=>`<button class="ticket" data-id="${s.date}" data-field="cities" aria-pressed="${a.cities.includes(s.date)}">${s.city}<span class="date">${s.date.slice(5).replace('-','.')}</span></button>`).join('')}</div>
      <button class="wide lookup" data-videos="tourSong">투어 무대 검색 · ${tourStages.length.toLocaleString('ko-KR')}편</button>
      <label class="field" for="tourUrl">투어 영상 링크<small>선택 · 직접 입력도 가능해요</small></label>
      <div class="row tourInput"><input id="tourUrl" type="url" autocomplete="off" placeholder="YouTube 링크 붙여넣기" aria-describedby="urlHelp" value="${tourClip()?.url||''}"><span id="tourPlay">${a.tourSong?play(tourClip()):''}</span></div>
      <small id="urlHelp" role="status">${e(tourClip()?.title)}</small>`;
    case 7:return data.members.map(m=>`<div class="member"><div class="row"><img src="${memberPic(m)}" alt=""><b>${m.name}</b><span class="eyebrow">${m.english}</span>
      <button data-search="${m.name}" aria-label="${m.name} 기록 검색" aria-haspopup="dialog">기록 검색</button></div>
      <input data-person="${m.name}" aria-label="${m.name} 활동" placeholder="기억에 남는 활동 직접 입력" maxlength="80" value="${e(activity(m)?.title)}"></div>`).join('');
    case 8:return `<div class="field"><label for="note">나의 한마디</label><small id="limit">${a.note.length} / 48</small>
      <p id="noteHelp">이미지에서는 엔터가 공백으로 바뀌고, 글 길이에 맞춰 자동으로 줄이 바뀌어요.</p>
      <textarea maxlength="48" id="note" aria-describedby="noteHelp limit" placeholder="다시 함께 노래해 줘서 고마워.">${e(a.note)}</textarea></div>
      <h3 class="section">리캡 사진</h3><div class="photos">${photos.map((src,j)=>`<button data-photo="${j}" aria-pressed="${!custom&&a.photo===j}" aria-label="사진 ${j+1}"><img src="${src}" alt=""></button>`).join('')}</div>
      <button class="wide" id="upload">＋ 내 사진 ${custom?'바꾸기':'넣기'}</button><input hidden id="file" type="file" accept="image/*">
      <p style="margin-top:8px">내 사진은 이 화면에서만 사용해요. 새로고침하면 기본 사진으로 돌아가요.</p>`;
  }
}
const lock='<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="8" width="14" height="10" rx="3"/><path d="M6 8V5a4 4 0 0 1 8 0v3"/></svg>';
function memberPic(m){return media+m.image.split('/').pop().replace('.jpg','.webp')}

function visual(i){
  const x=chosen(answers[actions[i]])||(i===3&&chosen(answers.ranks[0]));
  const src=i===0?photos[0]:x?.img||[null,photos[3],cover,cover,photos[1],groups[albumIndex]?.items[0].img||photos[0],tour,photos[2],photo()][i];
  return `<aside class="visual ${x?.wide?'wideArt':x?.squareCrop?'squareCrop':''}"><img src="${src}" alt=""><div><span class="edition">${english[i]}</span>
    ${i?`<h2>${e(x?.title||(i===3?'First, Again':i===6?'전국 투어 THE FAN':labels[i]))}</h2>`:'<strong>2026</strong><p>씨야와 함께한 나의 한 해</p>'}</div></aside>`;
}
const progress=(at,total)=>`<div class="bar" aria-hidden="true">${Array.from({length:total},(_,i)=>`<i class="${i<=at?'done':''}"></i>`).join('')}</div>`;
function render(){
  releaseZoom();
  version++;
  const i=current();
  if(i===9){result();return}
  exportsView=null;
  file=null;
  book.innerHTML=`<div class="spread ${i===0?'intro':''}">${visual(i)}<section class="sheet">
    <div class="top">${progress(i,10)}<span class="step">${pad(i+1)} / 10</span></div>
    <div class="page"><div class="heading"><div class="eyebrow">${english[i]}</div><h1 tabindex="-1">${titles[i]}</h1><p>${guide[i]}</p></div>
      ${i===3?`<div class="rank" aria-live="polite">${rankSlots()}</div>`:''}
      ${i===5?`<input type="search" class="search" placeholder="곡명 또는 앨범명 검색" aria-label="곡명 또는 앨범명 검색" value="${e(query)}">`:''}
      <div class="flow">${input(i)}</div></div>
    <footer>${i?'<button id="back">‹ 이전</button>':''}
      ${i&&i!==2?'<button id="skip">건너뛰기</button>':''}
      <button id="next" class="primary" ${ready(i)?'':'disabled'}>${i?'다음':'리캡 시작하기'} →</button>
    </footer></section></div>`;
  showChosen();
}
function showChosen(){
  const last=$('.track [aria-pressed=true]');
  if(last&&matchMedia('(min-width:761px)').matches&&last.getBoundingClientRect().bottom>$('.flow').getBoundingClientRect().bottom) $('.flow').scrollTop=last.getBoundingClientRect().top-$('.flow').getBoundingClientRect().top-5;
}
function go(i){
  if(i===9&&!answers.song){i=2;say('올해의 노래를 먼저 골라 주세요.')}
  if(i<0||i>9)return;
  query='';filter='전체';step=i;
  albumIndex=chosen(answers.again)?.group??-1;
  render();window.scrollTo(0,0);$('h1')?.focus({preventScroll:true});
}
function refresh(){
  const a=answers;
  if(current()===3)$('.rank').innerHTML=rankSlots();
  for(const btn of document.querySelectorAll('.flow [data-field]')){
    const {field,id}=btn.dataset;
    const value=a[field];
    const checked=Array.isArray(value)?value.includes(id):value===id;
    btn.setAttribute('aria-pressed',checked);
    const mark=btn.querySelector('.mark');
    if(mark)mark.textContent=checked?(field==='ranks'?value.indexOf(id)+1:'✓'):'';
  }
  if(actions[current()]||step===3)$('.visual').outerHTML=visual(current());
  $('#next').disabled=!ready(current())||!!$('#tourUrl[aria-invalid="true"]');touchStep();
}
function pick({field,id}){
  const value=answers[field];
  if(Array.isArray(value)){
    if(value.includes(id))value.splice(value.indexOf(id),1);
    else if(field==='ranks'&&value.length===3)return say('바꿀 곡을 먼저 눌러 순위에서 빼 주세요.');
    else value.push(id);
  }else answers[field]=id;
  refresh();
}
const dialogTop=title=>`<div class="top"><h2>${e(title)}</h2><button data-close aria-label="닫기">×</button></div>`;
function selection(i){
  const a=answers;
  if(a.skipped.includes(i))return '건너뜀';
  const selected=i===6?tourClip()?.title:chosen(a[actions[i]])?.title;
  return [ [a.name,a.year&&a.year+'년'].filter(Boolean).join(' · '),selected,selected,rankTitles().join(' · '),selected,selected,[...cityNames(),selected].filter(Boolean).join(' · '),favorites().map(x=>x[1]).filter(Boolean).join(' · '),a.note|| (custom?'내 사진':a.photo!==null?'사진 '+(a.photo+1):''),a.song?'':'올해의 노래 선택 후'][i]||([0,9].includes(i)?'':'선택 전');
}
$('#menu').onclick=()=>{
  const seq=reading?pages():labels.map((_,i)=>i);
  menu.innerHTML=dialogTop('나의 리캡 목차')+seq.map((i,j)=>`<button class="jump" data-step="${i}" ${step===i?'aria-current="step"':''}><em>${pad(j+1)}</em>${labels[i]}<small>${e(selection(i))}</small></button>`).join('');
  menu.showModal();
};
function openVideo(id){
  const v=stages.find(x=>x.video===id)||all.find(x=>x.video===id);
  if(!/^[\w-]{11}$/.test(id))return;
  player.innerHTML=dialogTop(v?.title||'영상 미리 보기')+`<iframe title="유튜브 미리 보기" src="https://www.youtube.com/embed/${id}?playsinline=1&autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  if(!reading)player.insertAdjacentHTML('beforeend',`<a class="link" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">YouTube에서 열기 ↗</a>`);
  player.showModal();
}
player.onclose=()=>player.replaceChildren();
preview.onclose=()=>preview.replaceChildren();
function replacePhoto(url=''){
  if(custom)URL.revokeObjectURL(custom);
  custom=url;
}
const videoDialog=$('#videoDialog');
const normalize=value=>value.toLowerCase().replace(/[\s.,·_\-/()\[\]「」]/g,'');
function findVideos(field){
  const isTour=field==='tourSong',pool=isTour?tourStages:stages,perPage=16;
  videoDialog.innerHTML=dialogTop(isTour?'THE FAN 투어 무대':'2026년 무대')+
    `<input type="search" aria-label="무대 검색" placeholder="${isTour?'도시, 곡명, 채널 또는 날짜':'곡명, 가수, 공연, 채널 또는 날짜'}">
      <small role="status"></small><div class="results"></div>
      <div class="top pagination"><button data-page="-1">이전</button><span></span><button data-page="1">다음</button></div>`;
  const searchField=videoDialog.querySelector('input'),list=videoDialog.querySelector('.results');
  const pager=videoDialog.querySelector('.pagination');
  let page=0,found;
  function showPage(){
    const start=page*perPage;
    list.innerHTML=found.slice(start,start+perPage).map(x=>`<div class="track">
      <button class="pick" data-video-id="${x.video}" aria-pressed="${x.id===answers[field]}">
        <span><small>${e(x.sub)}</small><strong>${e(x.title)}</strong>
        ${x.city||x.event===x.title?'':`<small>${e(x.event)}</small>`}</span>
      </button>${play(x)}</div>`).join('');
    list.scrollTop=0;
    pager.hidden=found.length<=perPage;
    pager.firstElementChild.disabled=page===0;
    pager.lastElementChild.disabled=start+perPage>=found.length;
    pager.querySelector('span').textContent=(page+1)+' / '+Math.ceil(found.length/perPage);
  }
  searchField.oninput=()=>{
    const words=searchField.value.trim().split(/\s+/).map(normalize);
    found=pool.filter(x=>words.every(word=>x.search.includes(word)));
    videoDialog.querySelector('[role=status]').textContent=found.length?found.length.toLocaleString('ko-KR')+'편 · ▶ 미리 보기':'일치하는 무대가 없어요. 다른 검색어를 입력해 주세요.';
    page=0;showPage();
  };
  pager.onclick=ev=>{
    const delta=Number(ev.target.closest('button')?.dataset.page);
    if(delta){page+=delta;showPage()}
  };
  list.onclick=ev=>{
    const btn=ev.target.closest('[data-video-id]');
    if(!btn)return;
    answers[field]='clip-'+btn.dataset.videoId;
    videoDialog.close();touchStep();
    $('.flow').innerHTML=input(step);
    refresh();
    book.querySelector('[data-videos]').focus({preventScroll:true});
  };
  searchField.oninput();videoDialog.showModal();
}
const finder=$('#activityDialog');
function findActivities(name){
  const records=stats.activities.filter(x=>x.members.includes(name));
  finder.innerHTML=dialogTop(name+' · 2026년 기록')+`<input type="search" aria-label="활동명 또는 날짜 검색" placeholder="활동명 또는 날짜 검색"><small role="status"></small><div class="matches"></div>`;
  const field=finder.querySelector('input'),list=finder.querySelector('.matches');
  const normalize=v=>v.toLowerCase().replace(/[\s.\-/]/g,'');
  field.oninput=()=>{
    const term=normalize(field.value);
    const rows=records.filter(x=>normalize(x.date+x.title).includes(term));
    finder.querySelector('small').textContent=rows.length?rows.length+'건':'일치하는 기록이 없어요. 창을 닫고 직접 입력할 수 있어요.';
    list.innerHTML=rows.map(x=>`<button data-record="${e(x.id)}"><small>${x.date.slice(5).replace('-','.')}</small>${e(x.title)}</button>`).join('');
    list.scrollTop=0;
  };
  list.onclick=ev=>{
    const btn=ev.target.closest('[data-record]');
    if(!btn)return;
    answers.favorites[name]=btn.dataset.record;
    const field=book.querySelector(`[data-person="${name}"]`);
    field.value=activity(data.members.find(m=>m.name===name)).title;
    finder.close();refresh();
  };
  field.oninput();finder.showModal();
}
book.addEventListener('input',ev=>{
  const t=ev.target;
  if(t.id==='tourUrl'){
    const video=youtubeId(t.value),bad=!!t.value.trim()&&!video;
    answers.tourSong=video?'clip-'+video:'';
    t.setAttribute('aria-invalid',bad);
    $('#urlHelp').textContent=bad?'YouTube 영상 주소를 확인해 주세요.':tourClip()?.title||'';
    $('#tourPlay').innerHTML=video?play(tourClip()):'';
    refresh();return;
  }
  if(t.dataset.person){
    answers.favorites[t.dataset.person]={text:t.value};
    refresh();return;
  }
  if(t.matches('.search')){
    query=t.value;$('.flow').innerHTML=collection();$('.flow').scrollTop=0;return;
  }
  if(['name','year','note'].includes(t.id)){
    answers[t.id]=t.value;touchStep();
    if(t.id==='note')$('#limit').textContent=t.value.length+' / 48';
  }
});
book.addEventListener('change',async ev=>{
  if(ev.target.id!=='file'||!ev.target.files.length)return;
  const file=ev.target.files[0],url=URL.createObjectURL(file);
  const img=new Image();img.src=url;
  try{
    await img.decode();
    if(!ev.target.isConnected){URL.revokeObjectURL(url);return}
    replacePhoto(url);answers.photo=null;touchStep();render();
  }catch{URL.revokeObjectURL(url);say('사진을 읽지 못했어요. JPG나 PNG로 다시 골라 주세요.')}
});
book.addEventListener('error',ev=>{
  const t=ev.target;
  if(t instanceof HTMLImageElement&&!t.dataset.failed){
    t.dataset.failed='true';t.removeAttribute('src');t.style.background='var(--photo-warm)';
  }
},true);
document.addEventListener('click',ev=>{
  const btn=ev.target.closest('button');
  if(!btn)return;
  const d=btn.dataset;
  if('close' in d)return btn.closest('dialog').close();
  if(d.step){menu.close();return reading?openCard(+d.step):go(+d.step)}
  if(d.videos)return findVideos(d.videos);
  if(d.search)return findActivities(d.search);
  if(d.card){
    if(reading)return saveCard(+d.card);
    if($('#zoom').getBoundingClientRect().top<0)$('#zoom').scrollIntoView({block:'nearest'});
    return selectImage(d.card);
  }
  if(d.play)return openVideo(d.play);
  if(d.field)return pick(d);
  if(d.photo){replacePhoto();answers.photo=+d.photo;touchStep();render();return}
  if(d.filter){filter=d.filter;$('.flow').innerHTML=input(2);$('.flow').scrollTop=0;return}
  if(d.album){albumIndex=+d.album;$('.flow').innerHTML=collection();$('.visual').outerHTML=visual(5);return}

  switch(btn.id){
    case 'leave':askDiary();break;
    case 'commit':writeDiary();break;
    case 'read':openCard(0);break;
    case 'finish':case 'exit':openCard(9);break;
    case 'prev':turn(-1);break;
    case 'forward':turn(1);break;
    case 'skip':skip(step);save();go(step+1);break;
    case 'next':if(step===8&&!present(8)){skip(8);save()}go(step+1);break;
    case 'back':go(step-1);break;
    case 'upload':$('#file').click();break;
    case 'reset':resetDialog();break;
    case 'erase':erase();break;
    case 'save':if(file)download(file);break;
    case 'share':if(file)share();break;
    case 'zoom':
      preview.innerHTML=dialogTop('나의 씨야 리캡')+'<img alt="내가 고른 2026 씨야 리캡">';
      preview.querySelector('img').src=zoomURL;preview.showModal();break;
  }
});

function model(){
  const a=answers;
  const visits=stops.filter(t=>a.cities.includes(t.date));
  const members=ready(7)?data.members.map(m=>({name:m.name,...activity(m),img:memberPic(m)})):null;
  const visitLabel=visits.length?visits[0].city+(visits.length>1?' 외 '+(visits.length-1)+'회':''):'';
  return {name:a.name.trim(),year:a.year,photo:photo(),song:chosen(a.song),moment:chosen(a.moment),
    top:ready(3)?a.ranks.map(chosen):null,stage:chosen(a.stage),again:chosen(a.again),stops,visits,
    visitLabel,tourSong:tourClip(),members,note:a.note.trim(),
    day:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date()).replaceAll('-','.')};
}
// Keep compressed PNGs only while viewing the same answers.
let exportsView=null,file,zoomURL;
function releaseZoom(){
  if(zoomURL)URL.revokeObjectURL(zoomURL);
  zoomURL=null;
}
const captions=['표지','순간','올해의 노래','4집 TOP 3','올해의 무대','다시 들은 곡','THE FAN','세 사람','한마디'];
const slugs=['cover','moment','song','top3','stage','repeat','tour','members','letter'];
let savedNote=null,pending;
const confirmDiary=$('#diaryDialog');
function diarySelection(){
  const r=model();
  const values=[r.name,r.year&&'처음 좋아한 해 · '+r.year+'년',
    r.moment&&'기억에 남는 순간 · '+r.moment.sub+' '+r.moment.title,
    '올해의 노래 · '+r.song.artist+' · '+r.song.title,
    r.top&&'4집 TOP 3 · '+rankTitles().join(' / '),
    r.stage&&'올해의 무대 · '+r.stage.title+' https://youtu.be/'+r.stage.video,
    r.again&&'다시 꺼내 들은 곡 · '+r.again.title,
    r.visits.length&&'함께한 공연 · '+cityNames().join(' / '),
    r.tourSong&&'THE FAN 무대 · '+r.tourSong.title+' '+r.tourSong.url,
    ...(r.members||[]).map(m=>m.name+' · '+m.title),
    r.note&&'씨야에게 · '+r.note];
  return {note:values.filter(Boolean).join('\n'),visits:r.visits,year:r.year};
}
function diaryRow(){
  $('#diaryRow').innerHTML=savedNote===diarySelection().note?
    '<a class="diary" href="/diary/">다이어리에서 보기 <span>›</span></a>':
    '<button class="diary" id="leave"><span>다이어리에 남기기<small>다녀온 공연은 투어 도장으로도 찍혀요</small></span><span>›</span></button>';
}
function askDiary(){
  try{
    const selection=diarySelection();
    const plan=window.myRecapDiary.plan(localStorage,selection);
    pending={plan,selection};
    const {missing,since}=plan;
    confirmDiary.innerHTML=`<h2 id="diaryTitle">다이어리에 남길까요?</h2>
      <p>리캡 한 장과 함께 아래 내용이 다이어리에 채워져요.</p>
      <dl><dt>2026 나의 씨야 리캡</dt><dd>내 기록에 1건으로 남아요</dd>
      ${missing.length?`<dt>투어 도장 ${missing.length}개</dt><dd>${missing.map(t=>t.city+' '+t.date.slice(5).replace('-','.')).join(' · ')}<br>공연 관람 기록 ${missing.length}건을 추가해요.</dd>`:''}
      ${since?`<dt>처음 좋아한 해</dt><dd>${since}년</dd>`:''}</dl>
      <p class="notice">다이어리는 이 브라우저에만 저장돼요. 나중에 다이어리에서 고치거나 지울 수 있어요.</p>
      <div class="tools"><button data-close>취소</button><button class="primary" id="commit">남기기</button></div>`;
    confirmDiary.showModal();
  }catch{say('다이어리를 열지 못했어요. 브라우저 저장 설정을 확인해 주세요.')}
}
confirmDiary.onclose=()=>{pending=null};
function writeDiary(){
  if(!pending||!confirmDiary.open)return;
  try{
    pending.plan.commit();savedNote=pending.selection.note;diaryRow();
  }catch{say('저장하지 못했어요. 다른 창의 변경 사항과 저장 공간을 확인해 주세요.')}
  confirmDiary.close();
}
function result(){
  exportsView??={r:model(),files:new Map(),thumbs:new Map()};
  file=null;
  const list=['summary',...pages().slice(0,-1)];
  book.innerHTML=`<div class="spread result">
    <div class="top">${progress(9,10)}<span class="step">10 / 10</span></div>
    <div class="heading"><div class="eyebrow">MY RECAP</div><h1 tabindex="-1">${titles[9]}</h1></div>
    <div class="output"><button id="zoom" aria-label="이미지 크게 보기" disabled></button></div>
    <section class="controls">
      <div class="tools"><button class="primary" id="save" disabled>이미지 저장</button><button id="share" hidden>공유하기</button></div>
      <h3 class="top section">장별 카드<small>고른 이미지를 확인한 뒤 저장해요</small></h3>
      <div class="thumbs">${list.map(i=>{
        const title=i==='summary'?'전체 리캡':captions[i];
        return `<button data-card="${i}" aria-pressed="${i==='summary'}" aria-label="${title} 미리 보기"><canvas width="108" height="135"></canvas>${title}</button>`;
      }).join('')}</div>
      <div id="diaryRow"></div>
      <div class="links"><button id="read">완성된 내 리캡 보기</button><a href="/recap/">다른 리캡 보기</a><button data-step="0">선택 수정하기</button><button id="reset">처음부터 다시 만들기</button></div>
    </section></div>`;
  diaryRow();
  const id=version;
  selectImage('summary');
  thumbnails(exportsView,id).catch(()=>{if(id===version)say('카드 미리보기를 만들지 못했어요.')});
}
let drawId=0;
async function cardFile(view,key,show){
  if(view.files.has(key))return view.files.get(key);
  const {r}=view,canvas=document.createElement('canvas'),summary=key==='summary';
  const task=(async()=>{
    if(summary)await paint(canvas,r);
    else await paintCard(canvas,r,cardData(+key,r));
    show?.(canvas);
    return fileFor(canvas,summary?'post':slugs[+key]);
  })();
  view.files.set(key,task);
  try{return await task}
  catch(err){view.files.delete(key);throw err}
}
async function selectImage(key){
  const id=version,attempt=++drawId;
  const current=()=>id===version&&attempt===drawId;
  const zoom=$('#zoom');
  file=null;
  $('#save').disabled=zoom.disabled=true;
  $('#share').hidden=true;
  for(const button of document.querySelectorAll('.thumbs button'))
    button.setAttribute('aria-pressed',button.dataset.card===key);
  try{
    let image;
    const png=await cardFile(exportsView,key,canvas=>{
      if(current()){
        image=canvas;
        zoom.replaceChildren(canvas);
      }
    });
    if(!current())return;
    releaseZoom();
    zoomURL=URL.createObjectURL(png);
    if(!image){
      image=new Image();
      image.alt='';
      image.src=zoomURL;
      await image.decode();
      if(!current())return;
      zoom.replaceChildren(image);
    }
    if(key==='summary'){
      const thumb=$('.thumbs canvas');
      thumb.height=144;
      thumb.getContext('2d').drawImage(image,0,0,108,144);
    }
    file=png;$('#save').disabled=zoom.disabled=false;
    $('#share').hidden=!(navigator.share&&navigator.canShare?.({files:[file]}));
  }catch{if(current())say('이미지를 만들지 못했어요. 다시 시도해 주세요.')}
}
async function share(){
  try{await navigator.share({files:[file]})}
  catch(err){if(err.name!=='AbortError')say('이미지를 저장한 뒤 공유해 주세요.')}
}
function resetDialog(){
  preview.innerHTML=dialogTop('고른 내용을 모두 지울까요?')+'<div class="tools"><button data-close>취소</button><button id="erase" class="primary">지우기</button></div>';
  preview.showModal();
}
function erase(){
  preview.close();
  try{localStorage.removeItem(key)}catch{say('저장된 내용을 지우지 못했어요.');return}
  savedNote=null;replacePhoto();answers=empty();file=null;go(0);
}
function cardData(i,r){
  const by=r.name?r.name+'의':'나의';
  const title=[by+' 2026년','기억에 남는 순간',by+' 올해의 노래','나의 4집 TOP 3','올해의 무대','올해 다시 꺼내 들은 한 곡',
    r.visits.length?'8회 중 '+r.visits.length+'회를 함께했어요':'영상으로 만난 THE FAN','세 사람의 시간',r.name?'씨야에게, '+r.name+' 드림':'씨야에게'][i];
  const item=[null,r.moment,r.song,null,r.stage,r.again,r.tourSong][i];
  const info=item?.info;
  const counters=[];
  if(r.year)counters.push(['씨야와 함께',2027-Number(r.year)+'년째']);
  if(r.visits.length)counters.push(['함께한 공연',r.visits.length+'회']);
  counters.push(['올해의 노래',r.song.title]);
  let fact='',sub=item?.sub?.slice(0,5);
  if(i===2){
    sub=item.artist+' · '+item.album;
    fact=info.count?'올해 무대 기록 '+info.count+'건.':info.date.slice(5).replace('-','.')+'에 나온 노래예요.';
    if(info.rank)fact+=' 무대에서 가장 많이 부른 노래 '+info.rank+'위예요.';
  }
  if(i===5){
    sub=item.album.split(' · ')[0]+' · '+info.year;
    fact=info.year===2026?'올해 나온 노래예요.':(2026-info.year)+'년 전에 나온 '+(item.title==='여인의 향기'?'데뷔곡이에요.':'노래예요.');
    if(info.count)fact+=' 올해 무대 기록은 '+info.count+'건이에요.';
  }
  if(i===6)return {i,title,item,sub:r.visitLabel,label:'20TH ANNIVERSARY TOUR',dark:true,
    tourTitle:'/images/music/the-fan-title-transparent.png'};
  if(i===8)sub=[r.day,r.name].filter(Boolean).join(' · ');
  return {i,title,item,sub,fact,counters,label:i?english[i]:'MY SEEYA · 2026',dark:i===0,soft:i===3||i===7};
}
function cardBody(c,r){
  const {i,item,sub,fact,counters,title,label}=c;
  const heading=`<div class="cardTitle"><div class="eyebrow">${label}</div><h1 tabindex="-1">${e(title)}</h1></div>`;
  const panel=content=>`<div class="facts"><b>아카이브 기록</b>${content}</div>`;
  const img=(src,playItem)=>`<div class="art${item?.squareCrop?' squareCrop':i===1&&item?.wide?' landscape':''}"><img src="${src}" alt="">${playItem?play(playItem):''}</div>`;
  const caption=()=>`<div class="caption"><h2>${e(item.title)}</h2><p>${e(sub)}</p></div>`;
  if(!i)return img(r.photo)+heading+`<p>씨야와 함께한 한 해</p><div class="counters">${counters.map(([k,v])=>`<div>${k}<b>${e(v)}</b></div>`).join('')}</div>`;
  if(i===1||i===4)return heading+img(item.img,i===4?item:null)+caption();
  if(i===2||i===5)return heading+img(item.img)+caption()+panel('<p>'+fact+'</p>')+
    `<div class="cardLinks"><button class="primary" data-play="${item.video}">▶ ${i===2?'뮤직비디오':'듣기'}</button></div>`;
  if(i===3)return heading+`<div class="triplet">${r.top.map((s,j)=>`<div><b>${pad(j+1)}</b><img src="${s.img}" alt=""><div>${e(s.title)}${s.info.count?`<p>올해 무대 기록 ${s.info.count}건</p>`:''}</div></div>`).join('')}</div>`;
  if(i===6)return heading+(sub?`<p>${sub}</p>`:'')+`<div class="stamps">${r.stops.map(s=>`<div class="${r.visits.includes(s)?'attended':''}"><span>${s.date.slice(5).replace('-','.')}<b>${s.city}</b></span>${r.visits.includes(s)?'함께함':''}</div>`).join('')}</div>`+
    `<div class="art"><img src="${c.tourTitle}" alt="씨야 20주년 전국 투어 콘서트 THE FAN"></div>`+
    (item?`<div class="tour-caption">${play(item)}<strong>기억에 남는 무대　${e(item.title)}</strong></div>`:'');
  if(i===7)return heading+`<div class="triplet">${r.members.map(m=>`<div><img src="${m.img}" alt=""><div><small>${m.name}</small>${e(m.title)}</div></div>`).join('')}</div>`;
  return heading+img(r.photo)+(r.note?`<h2 class="message">${e(r.note)}</h2>`:'')+`<p>${e(sub)}</p><button class="primary" id="finish">저장하러 가기 →</button>`;
}
const header=document.querySelector('header');
header.insertAdjacentHTML('beforeend','<button id="exit" aria-label="닫기">×</button><strong class="readTitle">나의 씨야 리캡</strong>');
function openCard(i){
  const seq=pages(),j=seq.indexOf(i);
  if(j<0)return;
  reading=i!==9;
  document.body.classList.toggle('reading',reading);
  if(!reading)return go(9);
  releaseZoom();
  version++;step=i;
  const r=exportsView.r,c=cardData(i,r);
  book.innerHTML=`<article class="personal c${i} ${c.dark?'dark':c.soft?'soft':''}">${progress(j,seq.length)}${cardBody(c,r)}</article>
    <div class="pager"><button id="prev" aria-label="이전 장" ${j?'':'disabled'}>‹</button>
      <span>${j+1} / ${seq.length}</span><button data-card="${i}">↓ 이 장 저장</button>
      <button class="primary" id="forward">다음 →</button></div>`;
  $('.personal').addEventListener('touchmove',onCardMove,{passive:false});
  $('h1').focus({preventScroll:true});
}
function turn(offset){
  const seq=pages(),i=seq[seq.indexOf(step)+offset];
  if(i!==undefined)openCard(i);
}
document.addEventListener('keydown',ev=>{
  if(!reading||$('dialog[open]'))return;
  if(ev.key==='ArrowRight'||ev.key==='ArrowLeft'){ev.preventDefault();turn(ev.key==='ArrowRight'?1:-1)}
  if(ev.key==='Escape')openCard(9);
});
function cardTarget(ev){
  return reading&&!$('dialog[open]')&&ev.target.closest('.personal')&&
    !ev.target.closest('button,a,input,textarea,select')&&!(window.visualViewport?.scale>1);
}
book.addEventListener('click',ev=>{
  if(cardTarget(ev)&&!window.getSelection()?.toString())turn(1);
});
let touch;
function onCardMove(ev){
  if(!touch||!ev.cancelable||ev.touches.length!==1)return;
  const pt=ev.touches[0];
  // Stop a horizontal fling from swallowing the next tap. Keep vertical scrolling native.
  if(Math.abs(pt.clientX-touch.x)>Math.abs(pt.clientY-touch.y)*1.4)ev.preventDefault();
}
book.addEventListener('touchstart',ev=>{
  const pt=ev.touches[0];
  touch=ev.touches.length===1&&cardTarget(ev)?{x:pt.clientX,y:pt.clientY,version}:null;
},{passive:true});
book.addEventListener('touchcancel',()=>{touch=null});
book.addEventListener('touchend',ev=>{
  const start=touch;
  touch=null;
  if(!start||start.version!==version||ev.touches.length||!cardTarget(ev))return;
  const pt=ev.changedTouches[0],dx=pt.clientX-start.x,dy=pt.clientY-start.y;
  if(Math.abs(dx)<36||Math.abs(dx)<Math.abs(dy)*1.4)return;
  // A swipe must not also generate a tap on the newly displayed card.
  if(ev.cancelable)ev.preventDefault();
  turn(dx<0?1:-1);
},{passive:false});
async function thumbnails(view,id){
  for(const btn of document.querySelectorAll('.thumbs button')){
    if(id!==version)return;
    const key=btn.dataset.card;
    if(key==='summary')continue;
    let thumb=view.thumbs.get(key);
    if(!thumb){
      await new Promise(requestAnimationFrame);
      if(id!==version)return;
      thumb=document.createElement('canvas');
      await paintCard(thumb,view.r,cardData(+key,view.r),.1);
      view.thumbs.set(key,thumb);
    }
    if(id!==version)return;
    btn.replaceChild(thumb,btn.firstChild);
  }
}
async function saveCard(i){
  try{download(await cardFile(exportsView,String(i)))}
  catch{say('카드를 저장하지 못했어요. 다시 시도해 주세요.')}
}
start().catch(err=>{console.error(err);book.innerHTML='<p>리캡을 불러오지 못했어요. 잠시 후 새로고침해 주세요.</p>'});
