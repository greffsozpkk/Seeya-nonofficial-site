'use strict';
const {esc} = require('./common');

// One archive entry per production. Label press events explicitly, not as opening dates.
const works = {
  'v482-event-011': ['드라마','49일 · 제작발표회'],
  'v485-news-d3d5595a7e86': ['뮤지컬','폴링 포 이브 · 프레스콜'],
  'v490-barber': ['드라마','칼잡이 이발사'],
  'v490-acting-haeundae': ['드라마','해운대 연인들'],
  'v490-oolala': ['드라마','울랄라부부 · 특별출연'],
  'v490-acting-heartless': ['드라마','무정도시'],
  'v490-acting-zombie': ['영화','신촌좀비만화'],
  'v490-press-gyuri-china': ['드라마','천금보모 · 출연 기사'],
  'v490-whispering': ['영화','속삭임 · 단편 연출'],
  'v490-housemate': ['드라마','하우스, 메이트'],
  'v490-acting-midnight': ['드라마','심야식당 · 특별출연'],
  'v490-press-gyuri-swan': ['드라마','스완 · 캐스팅 소식'],
  'v490-acting-yeah': ['드라마','그래, 그런거야'],
  'v490-sabita': ['뮤지컬','사랑은 비를 타고 · 미리 역'],
  'v490-acting-anna': ['드라마','애나야 밥먹자'],
  'v490-acting-dejavu': ['영화','데자뷰'],
  'v490-acting-terius': ['드라마','내 뒤에 테리우스 · 특별출연'],
  'v490-acting-redmoon': ['드라마','붉은 달 푸른 해'],
  'v490-acting-jealousy': ['영화','질투의 역사'],
  'v490-acting-differentdreams': ['드라마','이몽'],
  'v490-marie-season': ['뮤지컬','마리 앙투아네트 · 마그리드 아르노 역']
};
function release(row) {
  const title = row.songs?.[0] || row.album || row.title;
  if (row.album==='기생령' || /OST|빠담빠담/.test(row.album)) {
    const work = row.album.split(/\s*(?:\(|OST)/)[0];
    return ['OST', title===work ? title : title+' · '+work];
  }
  if (row.members.length===2) return ['듀엣',title+' · '+row.members.join('·')];
  if (row.id==='v490-album-20260166') return ['음원',title+' · 마리 앙투아네트'];
  return ['음원',title];
}
function soloHistory(rows) {
  const selected=rows.filter(r=>!r.hidden && !['hidden','scheduled','upcoming'].includes(r.status)
    && r.date>='2011-01-31' && r.date<'2020-01-01' && (Object.hasOwn(works,r.id) || r.type==='album'))
    .sort((a,b)=>a.date.localeCompare(b.date));
  return ['남규리','김연지','이보람'].map(member=>{
    const entries=selected.filter(r=>r.members.includes(member));
    const list=entries.map(row=>{
      const [kind,title]=works[row.id] || release(row);
      const date=row.date.slice(0,row.dateStatus==='tentative'?4:10).replaceAll('-','.');
      return `<a class="milestone" href="/archive/record/${encodeURIComponent(row.id)}/"><span class="m-date">${esc(date)}</span><span class="solo-kind">${esc(kind)}</span><span class="m-text">${esc(title)}</span></a>`;
    }).join('');
    return `<details class="solo-member"><summary><b>${member}</b> · ${entries.length}건</summary>${list}</details>`;
  }).join('');
}
module.exports=soloHistory;
