import {paint,download} from './poster.js';

const $=s=>document.querySelector(s);
const book=$('#book'), menu=$('#contents'), player=$('#player'), preview=$('#preview');
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=i=>String(i).padStart(2,'0');
const media='../media/';
const photos=['group-room','group-01','group-02'].map(v=>'/images/gallery/2026-first-again-'+v+'.jpg').concat(media+'2026-still-here-still-us.webp');
const cover=media+'2026-first-again-cover.webp',tour=media+'the-fan-official-poster.webp';
const key='seeya.my-recap.2026.test.v1';
const empty=()=>({name:'',year:'',moment:'',song:'',ranks:[],stage:'',again:'',cities:[],tourSong:'',favorites:{},note:'',photo:0,format:'post',step:0});
let data,songs,album,releases,moments,stages,tourVideos,stops,all=[],answers=empty(),reading=false,query='',custom='',timer,version=0;
const labels=['나의 2026년','기억에 남는 순간','올해의 노래','나의 4집 TOP 3','올해의 무대','다시 꺼내 들은 곡','전국 투어 THE FAN','세 사람의 시간','씨야에게 한마디','나의 리캡 저장'];
const titles=['나의 씨야 리캡','가장 기억에 남는 순간은?','올해의 노래를 골라 주세요','나의 4집 TOP 3','다시 보고 싶은 무대는?','다시 꺼내 들은 씨야 노래는?','어느 공연에 함께했나요?','세 사람의 올해를 골라 봐요','씨야에게 남기는 한마디','나의 리캡이 완성됐어요'];
const guide=['올해의 노래와 무대를 고르면 나만의 리캡 10장과 공유용 이미지가 완성돼요.','올해 씨야와 함께한 한 장면을 골라 주세요.','올해 나온 씨야와 멤버들의 노래 중 한 곡을 골라요.','좋아하는 순서대로 세 곡을 골라 주세요. 다시 누르면 선택이 풀려요.','재생 버튼으로 무대를 살펴보고 한 편을 골라요.','앨범과 OST, 협업곡까지 75곡 중 한 곡을 골라요.','다녀온 날을 모두 눌러 주세요. 영상으로만 만났다면 아래에서 무대만 골라도 돼요.','멤버마다 기억에 남는 활동 하나를 골라 주세요.','사진을 고르고 마음을 남겨 보세요. 비워 두면 예시 문구가 들어가요.',''];
const english=['MY SEEYA','THE MOMENT','SONG OF THE YEAR','FIRST, AGAIN','ON STAGE','ON REPEAT','THE FAN','THREE VOICES','DEAR SEEYA','MY RECAP'];
const actions={1:'moment',2:'song',4:'stage',5:'again',6:'tourSong'};
const current=()=>answers.step;
const chosen=id=>all.find(item=>item.id===id);
const photo=()=>custom||photos[answers.photo];
const name=()=>answers.name.trim()||'씨야 팬';
const who=()=>answers.year?answers.year+'년부터 씨야와 함께':'씨야와 함께한 한 해';
const cityNames=()=>stops.filter(x=>answers.cities.includes(x.date)).map(x=>x.city+' '+x.date.slice(5).replace('-','.'));
const rankTitles=()=>answers.ranks.map(id=>chosen(id).title);
const favorites=()=>data.members.map(m=>[m.name,m.scenes.find(s=>s[2]===answers.favorites[m.name])?.[1]]);
function say(msg){
  clearTimeout(timer);$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').textContent='',3200);
}
function save(){
  try{localStorage.setItem(key,JSON.stringify(answers))}
  catch{say('이 브라우저에서는 임시 저장을 사용할 수 없어요.')}
}
function ready(i){
  if(i===3)return answers.ranks.length===3;
  if(i===7)return favorites().every(([,v])=>v);
  if(i===9)return missing()===-1;
  return !actions[i]||!!answers[actions[i]];
}
function missing(){return labels.slice(0,9).findIndex((_,i)=>!ready(i))}
function restore(){
  let s;
  try{s=JSON.parse(localStorage.getItem(key))}catch{return}
  if(!s||typeof s!=='object')return;
  const a=answers;
  for(const k of ['name','note'])if(typeof s[k]==='string')a[k]=s[k].slice(0,k==='name'?12:48);
  if(/^(200[6-9]|201\d|202[0-6])$/.test(s.year))a.year=s.year;
  const valid=(items,id)=>items.some(x=>x.id===id);
  for(const [field,items] of Object.entries({moment:moments,song:releases,stage:stages,again:songs,tourSong:tourVideos}))
    if(valid(items,s[field]))a[field]=s[field];
  if(Array.isArray(s.ranks))a.ranks=[...new Set(s.ranks)].filter(x=>valid(album,x)).slice(0,3);
  a.cities=stops.filter(x=>Array.isArray(s.cities)&&s.cities.includes(x.date)).map(x=>x.date);
  for(const m of data.members)if(m.scenes.some(x=>x[2]===s.favorites?.[m.name]))a.favorites[m.name]=s.favorites[m.name];
  if(Number.isInteger(s.photo)&&photos[s.photo])a.photo=s.photo;
  if(s.format==='story')a.format='story';
  if(Number.isInteger(s.step)&&s.step>=0&&(s.step<9||s.step===9&&ready(9)))a.step=s.step;
}
async function start(){
  const json=async url=>{const r=await fetch(url);if(!r.ok)throw Error(url);return r.json()};
  [data,songs,{stops}]=await Promise.all(['../months.json','tracks.json','../year.json'].map(json));
  const covers=['20060224-the-first-mind','20070525-lovely-sweet-heart','20080102-california-dream','20080926-brillant-change','20091026-rebloom','20110121-see-you-again','20260514-first-again','20080320-fool-allstar','20090506-womens-generation','20100107-wonder-woman','20100407-personal-taste-part2','20100906-baby-brown','20101008-twentieth-urban','20101011-seeya-davichi','20080313-fate-ost','20071115-koongya-ost'];
  const albums=[...new Set(songs.map(x=>x.album))];
  for(const s of songs){
    s.id='song-'+s.video;s.sub=s.album;
    s.img='/og/covers/'+covers[albums.indexOf(s.album)]+'.jpg';
  }
  album=songs.filter(s=>s.album.startsWith('First, Again'));
  const videos={'구두':'w6vKt3MsnPE','결혼할까요':'ryC9V5X5pXk','사랑의 인사 2026':'sMV9vkvXV1c','빛의 반대편에서':'yjvTqgRzcXY','노래':'CGgkgRk5xEg','Part.1':'06MOxzzMPvI','Part.2':'DFBk5oSn72Y','첫눈이 뭐길래':'PdwUJOZzy-A','어린 날':'UXAaQyzW8pU'};
  releases=data.releases.flatMap(r=>{
    if(r.title==='First, Again')return album.filter(x=>x.title!=='그럼에도, 우린').map(x=>({...x,id:'release-'+x.id,img:cover,sub:'씨야 · First, Again'}));
    return (r.parts||[r]).map(p=>({id:r.id+(p.name||''),title:r.title+(p.name?' '+p.name:''),sub:r.artist+' · '+r.date.slice(5).replace('-','.'),img:media+r.cover+'.webp',video:videos[p.name||r.title]||album.find(x=>x.title===r.title)?.video}));
  });
  const clip=(i,j)=>{const v=data.months[i-1].videos[j];return {id:'clip-'+v.video,title:v.title,sub:pad(i)+'.'+pad(v.day)+' · '+v.channel,video:v.video,img:v.stillImage?media+v.stillImage.split('/').pop():'https://i.ytimg.com/vi/'+v.video+'/mqdefault.jpg',wide:true}};
  moments=[
    ['03.12','15년 만의 완전체 재결합',photos[3]],['03.30','첫 팬미팅 RE:BLOOM',photos[0],clip(3,4).video],
    ['05.14','정규 4집 First, Again 발매',cover,album[0].video],['06.18','엠카운트다운 컴백 무대',photos[2],clip(6,1).video],
    ['08.27','K-WORLD DREAM AWARDS 수상',clip(8,3).img,clip(8,3).video],['08.29','전국 투어 첫날, 서울',tour,clip(8,4).video],
    ['10.31','전국 투어 마지막 날, 인천',clip(10,5).img,clip(10,5).video],['11.14','불후의 명곡 「사랑하고 싶어」',photos[1],clip(11,2).video]
  ].map(([sub,title,img,video])=>({id:'day-'+sub,title,sub,img,video}));
  const list=pairs=>pairs.map(([m,i])=>clip(m,i));
  stages=list([[3,4],[4,0],[5,3],[5,4],[5,5],[5,6],[6,0],[6,1],[6,3],[6,4],[7,0],[7,2],[7,4],[8,3],[9,4],[11,2],[11,3],[11,4],[12,4],[12,5]]);
  tourVideos=list([[8,4],[8,6],[9,0],[9,1],[10,0],[10,1],[10,3],[10,5]]);
  all=[...songs,...releases,...moments,...stages,...tourVideos];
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
      ${key==='ranks'?`<span class="num">${pad(i+1)}</span>`:`<img class="${x.wide?'still':''}" src="${x.img}" alt="" loading="lazy">`}
      <span><strong>${e(x.title)}</strong>${key==='ranks'?'':`<small>${e(x.sub)}</small>`}</span>
      <span class="mark">${selected?(key==='ranks'?rank:'✓'):''}</span></button>${play(x)}</div>`;
  }).join('')||'<p>일치하는 곡이 없어요. 다른 제목이나 앨범명을 입력해 주세요.</p>';
}
const songsFound=()=>songs.filter(s=>(s.title+s.album).toLowerCase().replace(/\s/g,'').includes(query.toLowerCase().replace(/\s/g,'')));
const rankSlots=()=>[0,1,2].map(i=>answers.ranks[i]?`<button data-field="ranks" data-id="${answers.ranks[i]}" aria-label="${i+1}위 해제">${i+1}. ${e(rankTitles()[i])} ×</button>`:`<span>${i+1}위</span>`).join('');
function input(i){
  const a=answers;
  const list=items=>`<div class="list">${choices(items,actions[i])}</div>`;
  switch(i){
    case 0:return `<label class="field">닉네임<small>선택</small><input id="name" autocomplete="off" maxlength="12" placeholder="씨야 팬" value="${e(a.name)}"></label>
      <label class="field">처음 좋아한 해<small>선택</small><select id="year"><option value="">언제부터였나요?</option>${Array.from({length:21},(_,j)=>`<option value="${2006+j}" ${a.year==2006+j?'selected':''}>${2006+j}년</option>`).join('')}</select></label>
      <p class="privacy">${lock} 선택한 내용은 이 브라우저에만 저장돼요.</p>`;
    case 1:return list(moments);
    case 2:return list(releases);
    case 3:return `<div class="list">${choices(album,'ranks')}</div>`;
    case 4:return list(stages);
    case 5:return list(songsFound());
    case 6:return `<div class="grid">${stops.map(s=>`<button class="ticket" data-id="${s.date}" data-field="cities" aria-pressed="${a.cities.includes(s.date)}">${s.city}<span class="date">${s.date.slice(5).replace('-','.')}</span></button>`).join('')}</div><h3 class="section">기억에 남는 투어 무대 한 편</h3>${list(tourVideos)}`;
    case 7:return data.members.map(m=>`<div class="member"><div class="row"><img src="${memberPic(m)}" alt=""><b>${m.name}</b><span class="eyebrow">${m.english}</span></div>
      <div class="grid">${m.scenes.map(([day,title,id])=>`<button data-field="favorites" data-person="${m.name}" data-id="${id}" aria-pressed="${a.favorites[m.name]===id}">${e(title)}</button>`).join('')}</div></div>`).join('');
    case 8:return `<label class="field">나의 한마디<small id="limit">${a.note.length} / 48</small><textarea maxlength="48" id="note" placeholder="다시 함께 노래해 줘서 고마워.">${e(a.note)}</textarea></label>
      <h3 class="section">리캡 사진</h3><div class="photos">${photos.map((src,j)=>`<button data-photo="${j}" aria-pressed="${!custom&&a.photo===j}" aria-label="사진 ${j+1}"><img src="${src}" alt=""></button>`).join('')}</div>
      <button class="wide" id="upload">＋ 내 사진 ${custom?'바꾸기':'넣기'}</button><input hidden id="file" type="file" accept="image/*">
      <p style="margin-top:8px">내 사진은 이 화면에서만 사용해요. 새로고침하면 기본 사진으로 돌아가요.</p>`;
    case 9:return `<p>이미지를 누르면 크게 볼 수 있어요.</p>
      <div class="formats">${['post','story'].map((s,j)=>`<button data-format="${s}" aria-pressed="${a.format===s}">${j?'스토리용':'게시물용'}<small>${j?'9:16 · 1080 × 1920':'4:5 · 1080 × 1350'}</small></button>`).join('')}</div>
      <button class="primary wide" id="save" disabled>이미지 준비 중…</button><div class="tools"><button id="read">10장 넘겨보기</button><button data-step="0">선택 수정하기</button></div>
      <p id="saveHint" aria-live="polite">사진 앱에 저장하려면 크게 보기에서 이미지를 길게 눌러 주세요.</p>`;
  }
}
const lock='<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="8" width="14" height="10" rx="3"/><path d="M6 8V5a4 4 0 0 1 8 0v3"/></svg>';
function memberPic(m){return media+m.image.split('/').pop().replace('.jpg','.webp')}

function visual(i){
  if(i===9)return '<div class="output"><button id="zoom" aria-label="이미지 크게 보기" disabled><canvas width="1080" height="1350"></canvas></button></div>';
  const x=chosen(answers[actions[i]]);
  const picture=[photo(),photos[3],cover,cover,photos[1],photos[0],tour,photos[2],photo()][i];
  const single=[2,3,5,6].includes(i)||!!x&&i===1&&[cover,tour].includes(x.img);
  const src=(i===6?tour:x?.img)||picture;
  const label=i===3?'First, Again':reading&&i===6?'THE FAN':x?.title||labels[i];
  return `<aside class="visual ${single?'album':(i===4&&x||i===1||i===7?'landscape':'')}"><img src="${src}" alt="" class="${single?'albumArt':''}">
    <div class="edition">${i===0?'MY SEEYA':i===3?'4TH ALBUM':reading&&i===6?'20TH ANNIVERSARY TOUR':english[i]}</div>
    ${i===0?`<div class="year">2026<sup>✦</sup></div><p>${reading?e(name())+'의 리캡':'씨야와 함께한 나의 한 해'}</p>`:
    `<h2>${e(label)}</h2>`}</aside>`;
}
function headline(i){
  const a=answers;
  const when=clip=>clip.sub.slice(0,5).split('.').map(Number).join('월 ')+'일';
  switch(i){
    case 0:return name()+'의 2026년';
    case 1:return when(chosen(a.moment))+', 내가 고른 올해의 순간';
    case 2:return name()+'의 올해의 노래';
    case 3:return '가장 먼저 고른 곡은 「'+rankTitles()[0]+'」';
    case 4:return when(chosen(a.stage))+', 다시 보고 싶은 무대';
    case 5:return '올해 다시 꺼내 들은 한 곡';
    case 6:return a.cities.length?new Set(stops.filter(s=>a.cities.includes(s.date)).map(s=>s.city)).size+'개 도시에서 함께한 '+a.cities.length+'번의 공연':'영상으로 만난 THE FAN';
    case 7:return '내가 기억하는 세 사람';
    case 8:return '씨야에게, '+name()+' 드림';
  }
}
function readPage(i){
  const a=answers;
  const line=(title,sub='',img='',x)=>`<div class="answer">${img?`<img src="${img}" alt="">`:''}<div><small>${e(sub)}</small><strong>${e(title)}</strong></div>${x?play(x):''}</div>`;
  const item=chosen(a[actions[i]]);
  switch(i){
    case 0:return line(who(),a.year?'올해로 '+(2027-Number(a.year))+'년째':'MY SEEYA')+line('「'+chosen(a.song).title+'」','올해의 노래',chosen(a.song).img,chosen(a.song));
    case 3:return a.ranks.map((id,j)=>line(chosen(id).title,'NO. 0'+(j+1),'',chosen(id))).join('');
    case 6:return (a.cities.length?line(cityNames().join(' · '),'함께한 공연 '+a.cities.length+'회'):'')+line(item.title,'기억에 남는 무대',item.img,item);
    case 7:return favorites().map(([n,title],j)=>{const m=data.members[j],scene=m.scenes.find(s=>s[2]===a.favorites[n]);return line(title,n,memberPic(m),{title,video:scene[3]||data.months.flatMap(v=>v.videos).find(v=>v.id===scene[2])?.video})}).join('');
    case 8:return line(a.note.trim()||'다시 함께 노래해 줘서 고마워.',name());
    default:return line(item.title,item.sub,'',item);
  }
}
function render(){
  const i=current(),done=i===9;
  if(done)reading=false;
  const head=`<div class="heading"><div class="eyebrow">${english[i]}</div><h1 tabindex="-1">${reading?e(headline(i)):titles[i]}</h1>${!reading&&guide[i]?`<p>${guide[i]}</p>`:''}</div>`;
  const next=reading?(i===8?'결과 이미지 보기':'다음 장'):i===8?'리캡 완성하기':i===0?'리캡 시작하기':'다음';
  book.innerHTML=`<div class="spread ${i===0?'intro':''} ${reading?'read':''} ${done?'result':''}">
    ${visual(i)}<section class="sheet">
    <div class="top"><div class="bar" aria-hidden="true">${labels.map((_,j)=>`<i class="${j===i?'here':j<i?'done':''}"></i>`).join('')}</div>
    <span class="step">${pad(i+1)} / 10</span></div>
    <div class="page">${head}
      ${!reading&&i===3?`<div class="rank" aria-live="polite">${rankSlots()}</div>`:''}
      ${!reading&&i===5?`<input type="search" class="search" placeholder="곡명 또는 앨범명 검색" aria-label="곡명 또는 앨범명 검색" value="${e(query)}">`:''}
      <div class="flow">${reading?readPage(i):input(i)}</div>
    </div>
    <footer>${i>0?'<button id="back">‹ 이전</button>':''}
      ${reading?'<button class="edit" id="edit">수정</button>':''}
      ${done?'<button class="edit" id="reset">처음부터 다시 만들기</button>':`<button id="next" class="primary" ${ready(i)?'':'disabled'}>${next}<span class="arrow">→</span></button>`}
    </footer></section></div>`;
  if(done)draw();
  else if(!reading)showChosen();
}
function showChosen(){
  const last=$('.track [aria-pressed=true]');
  if(last&&matchMedia('(min-width:761px)').matches&&last.getBoundingClientRect().bottom>$('.flow').getBoundingClientRect().bottom) $('.flow').scrollTop=last.getBoundingClientRect().top-$('.flow').getBoundingClientRect().top-5;
}
function go(i,mode=false){
  if(i===9&&missing()!==-1){i=missing();mode=false;say('아직 고르지 않은 항목을 먼저 채워 주세요.')}
  if(i<0||i>9)return;
  reading=mode;query='';answers.step=i;save();render();window.scrollTo(0,0);$('h1').focus({preventScroll:true});
}
function refresh(){
  const a=answers;
  if(current()===3)$('.rank').innerHTML=rankSlots();
  for(const btn of document.querySelectorAll('.flow [data-field]')){
    const {field,id,person}=btn.dataset;
    const value=person?a.favorites[person]:a[field];
    const checked=Array.isArray(value)?value.includes(id):value===id;
    btn.setAttribute('aria-pressed',checked);
    const mark=btn.querySelector('.mark');
    if(mark)mark.textContent=checked?(field==='ranks'?value.indexOf(id)+1:'✓'):'';
  }
  if(actions[current()])$('.visual').outerHTML=visual(current());
  $('#next').disabled=!ready(current());save();
}
function pick({field,id,person}){
  const value=answers[field];
  if(Array.isArray(value)){
    if(value.includes(id))value.splice(value.indexOf(id),1);
    else if(field==='ranks'&&value.length===3)return say('바꿀 곡을 먼저 눌러 순위에서 빼 주세요.');
    else value.push(id);
  }else if(person)value[person]=id;
  else answers[field]=id;
  refresh();
}
const dialogTop=title=>`<div class="top"><h2>${e(title)}</h2><button data-close aria-label="닫기">×</button></div>`;
$('#menu').onclick=()=>{
  menu.innerHTML=dialogTop('나의 리캡 목차')+labels.map((label,i)=>`<button class="jump" data-step="${i}" ${current()===i?'aria-current="step"':''}><em>${pad(i+1)}</em>${label}<small>${ready(i)?'':i===9?'선택 후 완성':'선택 전'}</small></button>`).join('');
  menu.showModal();
};
function openVideo(id){
  const v=all.find(x=>x.video===id);
  if(!/^[\w-]{11}$/.test(id))return;
  player.innerHTML=dialogTop(v?.title||'영상 미리 보기')+`<iframe title="유튜브 미리 보기" src="https://www.youtube.com/embed/${id}?playsinline=1&autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><a class="link" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">YouTube에서 열기 ↗</a>`;
  player.showModal();
}
player.onclose=()=>player.replaceChildren();
preview.onclose=()=>preview.replaceChildren();
function replacePhoto(url=''){
  if(custom)URL.revokeObjectURL(custom);
  custom=url;
}
book.addEventListener('input',ev=>{
  const t=ev.target;
  if(t.matches('.search')){
    query=t.value;$('.list').innerHTML=choices(songsFound(),'again');$('.flow').scrollTop=0;return;
  }
  if(['name','year','note'].includes(t.id)){
    answers[t.id]=t.value;save();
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
    replacePhoto(url);render();
  }catch{URL.revokeObjectURL(url);say('사진을 읽지 못했어요. JPG나 PNG로 다시 골라 주세요.')}
});
book.addEventListener('error',ev=>{
  const t=ev.target;
  if(t instanceof HTMLImageElement&&!t.dataset.failed){
    t.dataset.failed='true';t.src=photos[1];
  }
},true);
document.addEventListener('click',ev=>{
  const btn=ev.target.closest('button');
  if(!btn)return;
  const d=btn.dataset;
  if('close' in d)return btn.closest('dialog').close();
  if(d.step){menu.close();return go(+d.step,reading)}
  if(d.play)return openVideo(d.play);
  if(d.field)return pick(d);
  if(d.photo){replacePhoto();answers.photo=+d.photo;save();render();return}
  if(d.format){answers.format=d.format;save();render();return}
  switch(btn.id){
    case 'next':go(current()+1,reading);break;
    case 'back':go(current()-1,reading);break;
    case 'read':go(0,true);break;
    case 'edit':go(current());break;
    case 'upload':$('#file').click();break;
    case 'reset':
      if(confirm('선택한 내용과 사진을 지우고 처음부터 만들까요?')){replacePhoto();answers=empty();go(0)}
      break;
    case 'save':download($('canvas'),answers.format);break;
    case 'zoom':
      preview.innerHTML=dialogTop('나의 씨야 리캡')+'<img alt="내가 고른 2026 씨야 리캡">';
      preview.querySelector('img').src=$('canvas').toDataURL('image/png');preview.showModal();break;
  }
});
document.addEventListener('keydown',ev=>{
  if(!reading||$('dialog[open]'))return;
  if(ev.key==='ArrowRight')go(current()+1,true);
  if(ev.key==='ArrowLeft')go(current()-1,true);
});
let touch;
book.addEventListener('touchstart',ev=>{touch=ev.touches.length===1?ev.touches[0]:null},{passive:true});
book.addEventListener('touchend',ev=>{
  if(!reading||!touch||ev.target.closest('button,a'))return;
  const pt=ev.changedTouches[0],dx=pt.clientX-touch.clientX;
  if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(pt.clientY-touch.clientY)*2)go(current()+(dx<0?1:-1),true);
  touch=null;
},{passive:true});
async function draw(){
  const id=++version,canvas=$('canvas'),a=answers;
  try{
    await paint(canvas,{name:name(),who:who(),img:photo(),story:a.format==='story',
      song:chosen(a.song),moment:chosen(a.moment).title,stage:chosen(a.stage).title,
      again:chosen(a.again).title,top:rankTitles(),tour:chosen(a.tourSong).title,cities:cityNames(),
      members:favorites(),note:a.note.trim()||'다시 함께 노래해 줘서 고마워.'});
    if(id!==version||!canvas.isConnected)return;
    $('#save').textContent='이미지 저장하기 ↓';$('#save').disabled=false;$('#zoom').disabled=false;
  }catch(err){
    console.error(err);
    if(id!==version||!canvas.isConnected)return;
    $('#saveHint').textContent='사진을 읽지 못했어요. 이전 화면에서 사진을 다시 골라 주세요.';
  }
}
start().catch(err=>{console.error(err);book.innerHTML='<p>리캡을 불러오지 못했어요. 잠시 후 새로고침해 주세요.</p>'});
