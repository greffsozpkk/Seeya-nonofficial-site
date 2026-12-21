'use strict';
const {daysSince}=require('./home-days');
const {songs, performances} = require('../shared/stage-data');
const {all, ...labels} = require('../data/archive-types.json');

const aliases = [
  [/^(?:(?:SBS|남규리)\s*)?인기가요/, 'SBS 인기가요'],
  [/소유진의 FM\s*인기가요/, '소유진의 FM 인기가요'],
  [/불후의 명곡/, 'KBS 불후의 명곡'],
  [/한밤의 꿈\s*이보람/, '한밤의 꿈 이보람입니다'],
  [/음악중심/, 'MBC 쇼! 음악중심'],
  [/뮤직뱅크/, 'KBS 뮤직뱅크'],
  [/엠카운트다운|M COUNTDOWN/i, 'Mnet 엠카운트다운'],
  [/복면가왕/, 'MBC 복면가왕'],
  [/놀면 뭐하니/, 'MBC 놀면 뭐하니?'],
  [/정오의 희망곡/, '정오의 희망곡'],
  [/이은지의 가요광장/, '이은지의 가요광장'],
  [/골 때리는 그녀들/, 'SBS 골 때리는 그녀들'],
  [/게임광규리/, '게임광규리'],
  [/친한친구/, '친한친구'],
  [/두시탈출 컬투쇼/, '두시탈출 컬투쇼'],
  [/최화정의 파워타임/, '최화정의 파워타임'],
  [/배성재의 텐/, '배성재의 텐']
];
function program(r) {
  if (!['music-show','radio','variety'].includes(r.type)) return '';
  const name = (r.program || '').trim().replace(/\s+/g,' ');
  return aliases.find(([pattern]) => pattern.test(name))?.[1] || name.replace(/\s*(?:·\s*)?\d+회$/, '').trim();
}

// First, Again, p. 9. Each city links to its archive entry, including both nights in Seoul.
const tour=[
  ['08-29','서울','seoul',3039],['08-30','서울','seoul',2647],['09-05','부산','busan',2312],
  ['09-12','대구','daegu',2559],['10-04','고양','goyang',1290],['10-10','청주','cheongju',1907],
  ['10-17','수원','suwon',2071],['10-31','인천','incheon',2267]
];
function activities(rows,today){
  const events=[], add=(kind,i,date,name)=>events.push({kind,i,date,name});
  const tourRows=tour.map(([md,city,slug,tickets])=>{
    const i=rows.findIndex(x=>x.id.endsWith('-the-fan-'+slug)&&x.type==='concert');
    const date='2026-'+md;
    if(i<0||date>today) return null;
    add('concert',i,date,'THE FAN · '+city);
    return {date,city,tickets,i};
  }).filter(Boolean);
  const onTour=new Set(tourRows.map(t=>t.i));
  rows.forEach((r,i)=>{
    if(onTour.has(i)||['tentative','unknown'].includes(r.dateStatus)) return;
    const legacy=!r.dateBasis;
    const show=program(r);
    // Older Korean TV/radio entries precede the dateBasis field. Only include named formats.
    const legacyTV=legacy&&/^(SBS |KBS |MBC |Mnet |ENA |Simply K-Pop|불후의 명곡)/.test(r.program);
    if(r.id==='20200221-sugarman3-reunion') add('tv',i,r.date,'JTBC 슈가맨3');
    else if(show && (r.dateBasis==='broadcast'||legacyTV||(legacy&&r.type==='radio')) &&
        !/비하인드|예고편|선공개|리허설/.test(r.title)){
      add(r.type==='radio'?'radio':'tv',i,r.date,show);
    } else if(r.type==='concert'&&(r.dateBasis==='event'||legacy)&&!r.endDate) {
      add('concert',i,r.date,r.title);
    } else if(r.type==='album'&&(r.dateBasis==='release'||(legacy&&r.program==='DISCOGRAPHY'))) {
      add('release',i,r.date,r.title);
    } else if(r.type==='milestone'&&r.awardName) add('award',i,r.date,r.awardName);
  });
  return {tour:tourRows,events:events.sort((a,b)=>b.date.localeCompare(a.date))};
}

function buildData({rows:input,today}){
  const rows=input.slice().sort((a,b)=>b.date.localeCompare(a.date));
  const index = new Map(rows.map((r,i) => [r.id,i]));
  function group(key) {
    const groups = new Map();
    rows.forEach((r,i) => {
      const label = key(r);
      if (!label) return;
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(i);
    });
    return Object.fromEntries(groups);
  }
  const data = {
    today, labels,
    records: rows.map(r => ({id:r.id, title:r.title, date:r.date, end:r.endDate, basis:r.dateBasis, type:labels[r.type]?r.type:'etc'})),
    members: Object.fromEntries(['남규리','김연지','이보람'].map(m => [m,rows.flatMap((r,i) => r.members?.includes(m)?[i]:[])])),
    years: group(r => r.date.slice(0,4)), dates: group(r => r.date), types: group(r => labels[r.type]?r.type:'etc'),
    programs: group(program),
    songs: songs.map(({id,name}) => ({id,name,items:[...new Set(performances(rows,id,today).map(p => index.get(p.id)))]}))
  };
  if (index.size !== rows.length || data.songs.some(s => s.items.includes(undefined))) throw Error('Check record ids');
  data.activity=activities(rows,today);
  return data;
}

module.exports=function stats({rows,today},data=buildData({rows,today})){
  const panels = [
    ['years','연도별 기록',''],
    ['types','활동 종류별 기록',''],
    ['songs','무대에서 가장 많이 부른 노래','곡별 무대에 연결된 기록 기준이에요. 한 무대의 여러 영상은 한 번만 세요.'],
    ['shows','자주 출연한 방송 프로그램','음악방송·무대, 예능, 라디오 중 프로그램명이 있는 기록을 모았어요.'],
    ['calendar','씨야의 활동 달력',''],
    ['dates','기록이 가장 많은 날','']
  ];
  const icons = [
    'M4 5h16v4H4zM6 9v11h12V9M10 13h4',
    'M4 5h16v15H4zM4 10h16M8 3v4m8-4v4M9 15l2 2 4-4',
    'M9 17V6l11-2v11M9 9l11-2M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    'M3 9h18v11H3zM4 9l14-6M6 13h4m-4 3h3M18 14.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0'
  ];
  const sections = {archive:'아카이브',activity:'활동 기록'};
  const content = `<div class="numbers">
  <nav class="ed-nav" aria-label="통계 섹션">${Object.entries(sections).map(([key,label])=>`<a href="#${key}">${label}</a>`).join('')}</nav>
  <div id="ed-stats">
  <header class="n-head"><div><p class="n-eyebrow">SEEYA IN NUMBERS</p><h1>숫자로 보는 씨야</h1></div>
  <p class="n-asof"><time>${today.replaceAll('-','.')}</time> 기준</p></header>
  <div class="n-tools"><div role="group" aria-label="멤버별 기록">${['전체',...Object.keys(data.members)].map((m,i)=>`<button type="button" data-member="${i?m:''}" aria-pressed="${!i}">${m}</button>`).join('')}</div>
  <select aria-label="기간 선택" id="n-period"><option value="">전체 기간</option>${Object.keys(data.years).reverse().map(y=>`<option value="${y}">${y}년</option>`).join('')}</select></div>
  <section id="ed-activity" hidden></section>
  <section id="ed-archive">
  <div class="n-metrics" aria-live="polite">${['전체 기록','데뷔 후 함께한 날','음악방송·무대','라디오'].map((m,i)=>{
   const tag=i===1?'div':'button';
   return `<${tag} class="n-metric" id="n-m${i}"><span>${m}<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[i]}"/></svg></span>
   <span><strong ${i===1?'data-home-day-start="2006-03-12"':''}>${i===1?daysSince('2006-03-12',today).toLocaleString('ko-KR'):''}</strong>${i===1?'일째':'건'}</span></${tag}>`;
  }).join('')}</div>
  <p class="n-note" id="n-note"></p>
  <div class="n-panels">${panels.map(([key,title,hint],i)=>`<section class="n-panel n-${key}" aria-labelledby="n-${key}-title">
  <div class="n-heading"><h2 id="n-${key}-title"><small>0${i+1}</small><span>${title}</span></h2>${i===2||i===3||i===5?`<b>TOP ${i===5?5:10}</b>`:''}</div>
  <div id="n-${key}"></div>${hint?`<p class="n-caption">${hint}</p>`:''}</section>`).join('')}</div>
  <p class="n-foot">기록 찾기에 공개된 자료를 기준으로 집계했어요. 영상 게시일과 기사 발행일이 포함되어 실제 활동일이나 출연 횟수와 다를 수 있어요. 예정 일정은 제외했어요.</p>
  </section></div>
  <dialog id="n-dialog" aria-labelledby="n-title"><div class="n-dialog-head"><div><p id="n-sub"></p><h2 id="n-title"></h2></div><button aria-label="닫기" autofocus>×</button></div><div id="n-list"></div><div id="n-pages"></div></dialog>
  </div>`;
  return content+'<script type="application/json" id="stats-data">'+JSON.stringify(data).replaceAll('<','\\u003c')+'</script>';
};
module.exports.buildData=buildData;
