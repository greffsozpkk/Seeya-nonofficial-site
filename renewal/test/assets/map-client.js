(function(){'use strict';const modules={"src/client/seeya-map.js":function(module,exports,__require){
'use strict';
const {filterPlaces,cards,detail,groupPins,esc,tone}=__require("src/shared/seeya-map.js");
const {mountKakaoMap,isDomestic}=__require("src/client/kakao-map.js");
const data=JSON.parse(document.getElementById('mapData').textContent);
const $=id=>document.getElementById(id),workspace=document.querySelector('.map-workspace');
const state={query:'',member:'전체',region:'전체',category:'전체',relation:'전체',sort:'tour',bounds:null};
const UI=window.RenewalUI,query=new URLSearchParams(location.search);
 for(const k of ['query','member','region','category','relation','sort'])if(query.has(k))state[k]=query.get(k);
 function saveFilters(){UI.query({...state,bounds:state.bounds?JSON.stringify(state.bounds):null,place:screen.selected,view:screen.view,origin:screen.origin});}
 try{if(query.get('bounds'))state.bounds=JSON.parse(query.get('bounds'));}catch{}
 UI.watch('mapList',{reset});
 const mobile=window.matchMedia('(max-width: 850px)'),sidebar=document.querySelector('.map-sidebar');
let selected=null,map=null,rows=data.places;
let screen={view:query.get('view')==='list'?'list':'map',selected:null,origin:query.get('origin')==='list'?'list':'map',listScroll:0},steps=[screen],step=0;
const historyToken='seeya-map-'+Date.now();
let nativeHistory=false;
try{window.history.replaceState({...window.history.state,seeyaMap:{token:historyToken,step:0}},'');nativeHistory=true;}catch{}
function rememberScroll(){if(screen.view==='list'&&sidebar){screen={...screen,listScroll:sidebar.scrollTop};steps[step]=screen;}}
function navigate(next,{replace=false}={}){
 rememberScroll();screen={...screen,...next};
 if(replace)steps[step]=screen;else{steps=steps.slice(0,step+1);steps.push(screen);step++;}
 if(nativeHistory)try{window.history[replace?'replaceState':'pushState']({...window.history.state,seeyaMap:{token:historyToken,step}},'');}catch{nativeHistory=false;}
 paintScreen();saveFilters();
}
function goBack(){
 if(step>0){if(nativeHistory){window.history.back();return;}screen=steps[--step];}
 else screen={...screen,view:screen.origin,selected:screen.origin==='map'?selected:null};
 paintScreen(true);saveFilters();
}
window.addEventListener?.('popstate',e=>{
 const saved=e.state?.seeyaMap;
 if(saved?.token!==historyToken||!steps[saved.step])return;
 rememberScroll();step=saved.step;screen=steps[step];paintScreen(true);saveFilters();
});
function view(which){if(screen.view===which)return;navigate({view:which,origin:which},{replace:true});}
function dismissSelection(){
 const prior=steps[step-1];
 if(screen.view==='map'&&selected&&prior?.view==='map'&&!prior.selected){goBack();return;}
 navigate({selected:null},{replace:true});
}
function closeDetail(){navigate({view:screen.view==='detail'?screen.origin:screen.view,selected:null},{replace:true});}
function paintScreen(returning=false){
 const previous=selected;
 if(returning&&screen.view==='list'&&rows.some(p=>p.id===previous))screen={...screen,selected:previous};
 if(screen.selected&&!rows.some(p=>p.id===screen.selected))screen={...screen,selected:null,view:screen.view==='detail'?screen.origin:screen.view};
 selected=screen.selected;const p=rows.find(p=>p.id===selected),expanded=screen.view==='detail'&&p;
 steps[step]=screen;
 const base=expanded?screen.origin:screen.view;
 workspace.dataset.view=screen.view;workspace.dataset.detailOrigin=screen.origin;workspace.dataset.selected=String(Boolean(p));
 $('mapBrowse').hidden=Boolean(expanded);$('mapDetail').hidden=!expanded;
 const canvas=document.querySelector('.map-canvas-panel');if(canvas)canvas.inert=Boolean(mobile.matches&&expanded);
 document.querySelectorAll('[data-map-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mapView===base)));
 if(expanded){
  $('mapDetail').innerHTML=detail(p,new Date());
  $('mapBack').textContent=screen.origin==='map'?'← 지도 보기':'← 장소 목록';$('mapBack').onclick=goBack;$('mapCopy').onclick=()=>copyAddress(p);
  const handle=$('mapSheetHandle');if(handle){
   handle.hidden=screen.origin!=='map';
   let start=null,dragged=false;handle.onclick=()=>{if(!dragged)goBack();dragged=false;};
   handle.onpointerdown=e=>{start={x:e.clientX,y:e.clientY};dragged=false;handle.setPointerCapture?.(e.pointerId);};
   handle.onpointerup=e=>{if(start&&e.clientY-start.y>55&&Math.abs(e.clientX-start.x)<70){dragged=true;goBack();}start=null;};
   handle.onpointercancel=()=>{start=null;};
  }
  if(sidebar)sidebar.scrollTop=0;
 }
 $('mapSelectedMobile').hidden=!(p&&screen.view==='map');
 if(p){$('mapSelectedName').textContent=p.name;$('mapSelectedMeta').textContent=p.city+' · '+p.category+' · '+p.date.replaceAll('-','.');$('mapSelectedAddress').textContent=p.address;$('mapSelectedOpen').setAttribute('aria-label',p.name+' 상세 보기');}
 $('mapHint').textContent=p?p.name+' · '+p.date:'장소를 선택하면 씨야와 관련된 기록과 방문 정보를 볼 수 있어요.';
 renderList();renderPins();
 if(!expanded&&sidebar&&base==='list')sidebar.scrollTop=screen.listScroll;
 if(map)requestAnimationFrame(()=>map.invalidateSize());
 if(expanded)$('mapDetailTitle').focus({preventScroll:true});
 else if(returning&&base==='map'&&p&&mobile.matches)$('mapSelectedOpen').focus({preventScroll:true});
 else if(returning&&base==='list')document.querySelector('[data-place="'+(selected||previous)+'"]')?.focus({preventScroll:true});
}
async function copyAddress(p){
 try{if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(p.address);$('mapCopyStatus').textContent='주소를 복사했어요.';}
 catch{const range=document.createRange();range.selectNodeContents($('mapAddress'));const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);$('mapCopyStatus').textContent='자동 복사가 지원되지 않아요. 선택된 주소를 길게 눌러 복사해 주세요.';}
}
function selectPlace(id,{from='list',pan=true}={}){
 const p=rows.find(x=>x.id===id);if(!p)return;
 navigate({selected:id,origin:from,view:from==='map'&&mobile.matches?'map':'detail'},{replace:from==='map'&&screen.view==='map'&&Boolean(selected)});
 // Pin taps keep the user's map scale and position; list selections locate the place.
 if(map&&pan&&from==='list'&&isDomestic(p.coordinates))map.setView(p.coordinates,Math.max(map.getZoom(),12),{animate:false});
}
function renderList(){
 $('mapList').innerHTML=cards(rows,selected,new Date());UI.ready('mapList');$('mapEmpty').hidden=rows.length>0;
 $('mapCount').innerHTML=(state.bounds?'이 지역 장소':'전체 장소')+' <em>'+rows.length+'</em>';$('mapMobileCount').textContent=rows.length;$('mapClearArea').hidden=!state.bounds;
}
function renderPins(){
 if(!map)return;map.clearPins();
 const groups=groupPins(rows.filter(p=>isDomestic(p.coordinates)),c=>map.latLngToContainerPoint(c),map.getZoom()>=13?0:46);
 for(const group of groups){
  const many=group.items.length>1,p=group.items[0],active=group.items.some(p=>p.id===selected);
  const center=many?[group.items.reduce((n,p)=>n+p.coordinates[0],0)/group.items.length,group.items.reduce((n,p)=>n+p.coordinates[1],0)/group.items.length]:p.coordinates;
  const label=many?[...new Set(group.items.map(p=>p.city))].join(' · ')+' 장소 '+group.items.length+'곳 확대':p.name+' 장소 선택';
  map.addPin({coordinates:center,label,html:`<span class="${many?'map-cluster':'map-pin map-pin-'+tone(p)} ${active?'is-active':''}">${many?group.items.length:'<svg class="sa-map-icon" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 21-7-9a8 8 0 1 1 14 0zM12 7v.01"/></svg>'}</span>`,onClick:()=>{if(many)map.fitBounds(group.items.map(p=>p.coordinates),{padding:[65,65],maxZoom:13});else selectPlace(p.id,{from:'map',pan:false});}});
 }

}
function filter(){saveFilters();rows=filterPlaces(data.places,state);if(selected&&!rows.some(p=>p.id===selected))closeDetail();renderList();renderPins();}
function reset(){Object.assign(state,{query:'',member:'전체',region:'전체',category:'전체',relation:'전체',bounds:null,sort:'tour'});$('mapSearch').value='';$('mapRegion').value='전체';$('mapRelation').value='전체';$('mapSort').value='tour';document.querySelectorAll('[data-member],[data-category]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.member||b.dataset.category)==='전체')));filter();}
$('mapSearch').addEventListener('input',e=>{state.query=e.target.value;state.bounds=null;filter();});
$('mapRegion').addEventListener('change',e=>{state.region=e.target.value;state.bounds=null;filter();if(map&&rows.length)map.fitBounds(rows.map(p=>p.coordinates),{padding:[70,70],maxZoom:10});if(rows.length&&!rows.some(p=>isDomestic(p.coordinates))&&mobile.matches)view('list');});
$('mapRelation').addEventListener('change',e=>{state.relation=e.target.value;state.bounds=null;filter();});
$('mapSort').addEventListener('change',e=>{state.sort=e.target.value;filter();});
document.querySelectorAll('[data-member],[data-category]').forEach(b=>b.addEventListener('click',()=>{const key=b.dataset.member?'member':'category';state[key]=b.dataset[key];document.querySelectorAll('[data-'+key+']').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));filter();}));
$('mapList').addEventListener('click',e=>{const b=e.target.closest('[data-place]');if(b)selectPlace(b.dataset.place);});
$('mapReset').onclick=reset;UI.watch('mapEmpty',{reset});$('mapEmpty').innerHTML=UI.empty('이 조건에 맞는 장소가 없어요','지역이나 멤버를 바꿔 보세요.');$('mapClearArea').onclick=()=>{state.bounds=null;filter();};
document.querySelectorAll('[data-map-view]').forEach(b=>b.onclick=()=>view(b.dataset.mapView));
$('mapSelectedOpen').onclick=()=>navigate({view:'detail',origin:'map'});
$('mapSelectedClose').onclick=dismissSelection;
$('mapSearchOpen').onclick=()=>{view('list');$('mapSearch').focus();};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&selected){if(screen.view==='detail')goBack();else dismissSelection();}});
function mapFailure(){document.querySelector('.map-loading')?.remove();$('mapError').hidden=false;$('mapError').innerHTML=UI.empty('지도를 불러오지 못했어요','목록에서 주소와 길찾기는 계속 이용할 수 있어요.','다시 시도','retry');UI.watch('mapError');}
function national(){state.bounds=null;filter();map.fitBounds([[33.05,125.5],[38.55,130.1]],{padding:[25,25],animate:false});}
document.querySelector('.map-canvas-panel').insertAdjacentHTML('beforeend','<div class="map-loading">'+UI.skeleton()+'</div><p class="map-disabled-note" role="status">지도를 불러오면 지도 위 버튼을 사용할 수 있어요.</p>');
 mountKakaoMap(data.mapProvider,{
 onReady(controller){
  document.querySelector('.map-loading')?.remove();document.querySelector('.map-disabled-note')?.remove();map=controller;map.on('moveend zoomend',renderPins);map.on('click',()=>{if(mobile.matches&&screen.view==='map'&&selected)dismissSelection();});map.fitBounds([[33.05,125.5],[38.55,130.1]],{padding:[25,25],animate:false});
  $('mapNation').disabled=false;$('mapArea').disabled=false;$('mapNation').onclick=national;
  $('mapArea').onclick=()=>{const b=map.getBounds();state.bounds={south:b.getSouth(),north:b.getNorth(),west:b.getWest(),east:b.getEast()};filter();};
  const observer=new ResizeObserver(()=>map.invalidateSize());observer.observe($('seeyaMap'));
  paintScreen();
  if(selected){const p=rows.find(p=>p.id===selected);if(p&&isDomestic(p.coordinates))map.setView(p.coordinates,12,{animate:false});}
 },
 onError(){mapFailure();if(!map&&!selected)navigate({view:'list',origin:'list'},{replace:true});}
});
$('mapSearch').value=state.query;$('mapRegion').value=state.region;$('mapRelation').value=state.relation;$('mapSort').value=state.sort;document.querySelectorAll('[data-member],[data-category]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.member||b.dataset.category)===(b.dataset.member?state.member:state.category))));filter();

paintScreen();
mobile.addEventListener?.('change',()=>{const canvas=document.querySelector('.map-canvas-panel');if(canvas)canvas.inert=mobile.matches&&screen.view==='detail';});

// A link from an archive record opens the exact venue, including with a failed map SDK.
if(typeof location!=='undefined'&&typeof URLSearchParams!=='undefined'){
 const requested=query.get('place');
 if(requested&&rows.some(p=>p.id===requested)){navigate({view:'list',origin:'list'},{replace:true});navigate({view:'detail',origin:query.get('origin')==='map'?'map':'list',selected:requested},{replace:true});}
}

},
"src/shared/seeya-map.js":function(module,exports,__require){
'use strict';
const {recordsByPlace}=__require("src/shared/map-archive.js");
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(url,label)=>/^https?:\/\//.test(url||'')?`<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)} ↗</a>`:'';
function resolvePlaces(config,archive){
 const byId=new Map(archive.map(row=>[row.id,row])),grouped=recordsByPlace(archive);
 return config.places.flatMap(({archiveExclusion,...place})=>{
  const records=grouped.get(place.id)||[];
  if(!Array.isArray(place.coordinates)||place.coordinates.length!==2||!place.coordinates.every(Number.isFinite))throw Error('Invalid place coordinates: '+place.id);
  if(place.archiveOnly){
   if(!records.length)return [];
   const current=records[0],members=[...new Set(records.flatMap(r=>r.members))];
   return [{...place,recordId:current.id,title:current.title,date:current.date,dateBasis:current.dateBasis,eventState:current.eventState,members,group:records.some(r=>r.members.length===3)?'씨야':'멤버',source:current.source,records,checkedAt:config.checkedAt}];
  }
  const row=byId.get(place.recordId);
  // Concert metadata stays joined to the archive. Other places retain their own identity.
  if(!place.name&&(!row||row.hidden||row.mergedInto))return [];
  if(!Array.isArray(place.coordinates)||place.coordinates.length!==2||!place.coordinates.every(Number.isFinite))throw Error('Invalid place coordinates: '+place.id);
  if(place.name)return [{...place,recordId:row&&!row.hidden&&!row.mergedInto?row.id:null,records,checkedAt:config.checkedAt}];
  return [{...place,tourVenue:true,name:row.venue,title:row.title,date:row.date,dateBasis:'공연일',time:row.calendar?.time||'',eventState:row.eventState||'',members:row.members||[],group:'씨야',category:'공연장',relations:['공연'],source:row.source,records,checkedAt:config.checkedAt}];
 });
}
function filterPlaces(rows,{query='',member='전체',region='전체',category='전체',relation='전체',bounds=null,sort='tour'}={}){
 const words=query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
 return rows.filter(p=>words.every(w=>[p.name,p.city,p.locality,p.address,p.title,p.story,...(p.records||[]).flatMap(r=>[r.title,r.venue]),...p.members,...p.relations].join(' ').toLocaleLowerCase().includes(w))&&(member==='전체'||(member==='씨야'?p.group==='씨야':p.members.includes(member)))&&(region==='전체'||p.region===region)&&(category==='전체'||p.category===category)&&(relation==='전체'||p.relations.includes(relation))
  &&(relation!=='멤버 추천'||member==='전체'||!p.recommendedBy||p.recommendedBy.includes(member))&&(!bounds||(p.coordinates[0]>=bounds.south&&p.coordinates[0]<=bounds.north&&p.coordinates[1]>=bounds.west&&p.coordinates[1]<=bounds.east))).sort((a,b)=>sort==='name'?a.name.localeCompare(b.name,'ko'):sort==='newest'?b.date.localeCompare(a.date):a.date.localeCompare(b.date));
}
function promoStatus(p,now=p.checkedAt+'T12:00:00+09:00'){
 if(!p.promotion)return '';
 const t=new Date(now).getTime(),start=new Date(p.promotion.start+'T00:00:00+09:00').getTime(),end=new Date(p.promotion.endsAt||p.promotion.end+'T23:59:59+09:00').getTime();
 return t<start?'혜택 예정':t>end?'혜택 종료':'혜택 기간';
}
function badge(p,now){return p.operatingStatus==='closed'?'영업 종료 · 과거 기록':p.historical?'과거 방문 · 영업 확인 필요':p.promotion?promoStatus(p,now):p.category==='공연장'?(p.eventState==='cancelled'?'공연 취소':p.eventState==='scheduled'?'공연 예정':p.relations.includes('팬 행사')?'팬 행사 기록':'공연 기록'):p.relations.join(' · ');}
const tone=p=>({'공연장':'venue','카페':'cafe','식당':'food','문화공간':'culture','여행·자연':'nature','쇼핑':'shopping'}[p.category]||'culture');
function cards(rows,selected,now){return rows.map(p=>`<li><button type="button" class="map-place-card ${p.id===selected?'is-selected':''}" data-place="${esc(p.id)}" aria-pressed="${p.id===selected}"><span class="map-card-copy"><strong>${esc(p.name)}</strong><span class="map-location"><svg class="sa-map-icon" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a7 7 0 0 0-7 7c0 5 7 11 7 11s7-6 7-11a7 7 0 0 0-7-7M12 8v4"/></svg> ${esc(p.locality||p.address.split(' ').slice(0,2).join(' '))}</span><span class="map-card-meta"><span class="map-tag map-tag-${tone(p)}">${esc(p.category)}</span><span class="map-card-status">${esc(badge(p,now))}</span></span><span class="map-card-date">${esc(p.date.replaceAll('-','.'))} · ${esc(p.dateBasis)}</span></span><span class="map-card-arrow" aria-hidden="true">›</span></button></li>`).join('');}
function detail(p,now){
 const concert=p.tourVenue===true,area=p.locationPrecision==='area',closed=p.operatingStatus==='closed',historical=closed||p.historical===true,overseas=p.country&&p.country!=='KR',directions=overseas?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.coordinates.join(',')):'https://map.kakao.com/link/'+(area||historical?'map/':'to/')+encodeURIComponent(p.name)+','+p.coordinates.join(','),record=p.relatedRecordId||p.recordId;
 const activities=(p.records||[]).length?`<section class="map-activities" aria-label="이곳의 씨야 기록"><h3>이곳의 씨야 기록 <span>${p.records.length}</span></h3><ul>${p.records.map(r=>`<li><span class="map-activity-date">${esc(r.date)} · ${esc(r.dateBasis)}${r.eventState==='scheduled'?' · 예정':r.eventState==='cancelled'?' · 취소':''}</span><a class="map-activity-title" href="/renewal/test/archive/?record=${encodeURIComponent(r.id)}">${esc(r.title)}</a>${r.venue?`<p>${esc(r.venue)}</p>`:''}<div>${link(r.source?.url,r.source?.label||'원본 자료 보기')}</div></li>`).join('')}</ul></section>`:'';
 const promotion=p.promotion?`<section class="map-promotion ${promoStatus(p,now)==='혜택 종료'?'is-ended':''}"><strong>${esc(promoStatus(p,now))}</strong><p>${esc(p.promotion.benefit)}</p><p>${esc(p.promotion.start)}${p.promotion.end!==p.promotion.start?' ~ '+esc(p.promotion.end):''}${p.promotion.endsAt?' · 10월 11일 새벽 1시 종료':''}</p><p>${esc(p.promotion.condition)}</p>${link(p.promotion.sourceUrl,'혜택 원문 확인')}</section>`:'';
 return `<button type="button" id="mapSheetHandle" class="map-sheet-handle" aria-label="장소 요약으로 접기"><span></span></button><button type="button" id="mapBack" class="map-back">← 장소 목록</button><header class="map-place-heading"><div class="map-place-meta"><span class="map-tag map-tag-${tone(p)}">${esc(badge(p,now))}</span><span class="map-place-region">${esc(p.city)}</span></div><h2 id="mapDetailTitle" tabindex="-1">${esc(p.name)}</h2><p class="map-place-date">${esc(p.date.replaceAll('-','.'))} · ${esc(p.dateBasis)}</p></header><p class="map-story">${esc(p.story||`씨야 20주년 전국 투어 ‘THE FAN’ ${p.city} 공연이 연결된 장소입니다.`).replace(/\n/g,'<br>')}</p><dl><dt>${concert?'공연':'멤버'}</dt><dd>${concert?esc(p.date)+(p.time?' · '+esc(p.time):'')+'<br>':''}${esc(p.members.join(' · '))}</dd><dt>주소</dt><dd id="mapAddress">${esc(p.address)}</dd></dl><div class="map-detail-actions"><button id="mapCopy" type="button">주소 복사</button><a href="${esc(directions)}" target="_blank" rel="noopener">${historical?'옛 위치 보기':overseas?'지도 보기':area?'지역 지도':'길찾기'} ↗</a></div><p id="mapCopyStatus" class="map-small" role="status"></p><div class="map-passport-action"><a href="/renewal/test/diary/#new?place=${encodeURIComponent(p.id)}">다이어리에 방문 기록 남기기 →</a><small>나의 방문 날짜와 기억을 기기에 저장해요.</small></div>${promotion}${activities}${p.note?'<p class="map-place-note">'+esc(p.note)+'</p>':''}<div class="map-record-links">${record&&!activities?`<a href="/renewal/test/archive/?record=${encodeURIComponent(record)}" target="_blank" rel="noopener">관련 아카이브 보기 ↗</a>`:''}${link(p.source?.url,p.source?.label||'기록 출처')}${(p.evidence||[]).map(e=>link(e.url,e.label)).join('')}${concert?'<a href="/renewal/test/archive/concerts/the-fan-2026/" target="_blank" rel="noopener">20주년 콘서트 기록관 ↗</a>':''}</div><details class="map-evidence"><summary>장소 정보 출처</summary>${link(p.addressSource,'주소 확인 자료')}${link(p.coordinateSource,'지도 위치 확인 자료')}<p>자료 확인 ${esc(p.checkedAt)} · ${area?'지역·시설의 대표 위치이며 정확한 촬영 지점은 아닙니다.':'건물·매장 단위의 위치입니다.'} ${concert?'입장 시간과 출입구는 공연 안내를 확인해 주세요.':['식당','카페'].includes(p.category)?'영업 시간·이전·휴무 여부는 방문 전 매장 안내를 확인해 주세요.':'방문 가능한 구역과 운영 안내는 해당 장소의 최신 안내를 확인해 주세요.'}</p></details>`;
}
function groupPins(rows,project,radius=44){
 const groups=[];
 for(const p of rows){const point=project(p.coordinates);const g=groups.find(g=>Math.hypot(point.x-g.x,point.y-g.y)<radius);if(g)g.items.push(p);else groups.push({x:point.x,y:point.y,items:[p]});}
 return groups;
}
module.exports={resolvePlaces,filterPlaces,cards,detail,groupPins,esc,promoStatus,tone};

},
"src/shared/map-archive.js":function(module,exports,__require){
'use strict';
const registry=__require("src/data/map-archive-links.json");
const normalizeVenue=value=>String(value||'').normalize('NFKC').replace(/\s+/g,' ').trim();
const venues=new Map(Object.entries(registry.venues).map(([name,id])=>[normalizeVenue(name),id]));
// A related recommendation or concert benefit is not the activity's venue.
function venuePlaceIdForRecord(row){
 if(!row||row.hidden||row.mergedInto)return '';
 return venues.get(normalizeVenue(row.venue))||'';
}
function placeIdsForRecord(row){
 if(!row||row.hidden||row.mergedInto)return [];
 return [...new Set([...(registry.records[row.id]||[]),venues.get(normalizeVenue(row.venue))].filter(Boolean))];
}
const dateLabel=row=>({'release':'공개일','event':'활동일','broadcast':'방송일','season':'공연 시작일','recording':'촬영일','schedule':'예정일','post-published':'게시일','video-published':'영상 게시일','article-published':'기사 게시일','published':'게시일'}[row.dateBasis]||'기록일');
function recordsByPlace(archive){
 const result=new Map();
 for(const row of archive){for(const id of placeIdsForRecord(row)){
  if(!result.has(id))result.set(id,[]);
  result.get(id).push({id:row.id,title:row.title,date:row.date,dateBasis:dateLabel(row),members:row.members||[],eventState:row.eventState||'',venue:row.venue||'',source:row.source});
 }}
 for(const rows of result.values())rows.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
 return result;
}
function coverage(archive,places,pending){
 const ids=new Set(places.map(p=>p.id)),rows=[];
 for(const record of archive){
  if(record.hidden||record.mergedInto||!record.venue)continue;
  const linked=placeIdsForRecord(record).filter(id=>ids.has(id)),reason=pending[normalizeVenue(record.venue)];
  rows.push({recordId:record.id,title:record.title,venue:record.venue,placeIds:linked,status:linked.length?'linked':reason?'pending':'unreviewed',...(!linked.length?{reason:reason||'새 장소의 위치와 연결을 확인해 주세요.'}:{})});
 }
 return {summary:{records:rows.length,venues:new Set(rows.map(r=>normalizeVenue(r.venue))).size,linked:rows.filter(r=>r.status==='linked').length,pending:rows.filter(r=>r.status==='pending').length,unreviewed:rows.filter(r=>r.status==='unreviewed').length},rows};
}
module.exports={normalizeVenue,venuePlaceIdForRecord,placeIdsForRecord,recordsByPlace,coverage};

},
"src/data/map-archive-links.json":function(module,exports,__require){
module.exports={"venues":{"인천남동체육관":"namdong-gymnasium","경희대학교 국제캠퍼스 선승관":"khu-seonseung","청주대학교 석우문화체육관":"cju-seokwoo","킨텍스 제2전시장 10홀":"kintex-second","대구 엑스코 5층 컨벤션홀":"exco-west","부산 KBS홀":"kbs-busan-hall","경희대학교 평화의 전당":"khu-grand-peace-palace","경희대학교 평화의전당":"khu-grand-peace-palace","룰리커피 가창점":"rully-gachang","음악역1939 야외무대":"music-station-1939","영화의전당 하늘연극장":"busan-cinema-haneul","고척스카이돔":"gocheok-skydome","서울 종로구 이들스(EDLS)":"edls","성신여자대학교 운정그린캠퍼스 대강당":"sungshin-unjeong","성암아트홀":"seongam-hall","SMTOWN THEATER 코엑스아티움":"smtown-theater-historic","대학로 SH아트홀":"sh-art-hall","디큐브아트센터":"dcube-historic","봉산문화회관 가온홀":"bongsan-gaon","ICT밸리컨벤션 B1 플로리아홀":"ict-valley-floria","옛 김유정역":"old-kim-you-jeong-station","도산정육 본점":"dosan-butcher","유지카페":"yoozzy","공간양":"gonggan-yang","우리는 정육가든 수성구점":"woorineun-suseong","익커피 홍대점 · 과거 행사":"ikcoffee-historic","금돼지식당":"geumdwaeji-sikdang","양재 엘타워":"eltower","홍익대 대학로 아트센터 대극장":"hongik-daehakro","송도컨벤시아 프리미어볼룸 A룸 (센트럴로 123)":"songdo-convensia","대전과학기술대학교 중앙광장":"dst-campus","영월 동서강정원 청령포원":"cheongnyeongpo-garden","우석대학교 전주캠퍼스 농구장 주무대":"woosuk-jeonju","광주교육대학교 제1운동장":"gnue-campus","한국경제신문사 다산홀":"hankyung-dasan","익산 원광대학교 문화체육관":"wonkwang-campus","여수 엑스포 광장":"yeosu-expo","부산 다대포해수욕장":"dadaepo-beach","동해문화예술회관 야외 공연장":"donghae-arts","콘래드 서울 3층 그랜드볼룸":"conrad-seoul","울산문화예술회관 야외공연장":"ulsan-arts","한강공원 신사잠원지구 다목적운동장":"jamwon-hangang","기아 챔피언스 필드":"kia-champions","더현대 서울":"hyundai-seoul","국립극장 해오름극장":"national-theater","고려대학교 화정체육관":"korea-hwajeong","경기아트센터 대극장":"gyeonggi-arts","천마아트센터":"chunma-arts","올림픽공원 올림픽홀":"olympic-hall","세종문화회관 대극장":"sejong-center","블루스퀘어 인터파크홀":"blue-square","동덕여자대학교 백주년기념관":"dongduk-campus","상암 MBC 특설무대":"mbc-sangam","의령중학교 체육관":"uiryeong-school","김대중컨벤션센터 다목적홀":"kimdaejung-center","부산시청":"busan-cityhall","서울 잠실야구장":"jamsil-baseball","서울 목동 SBS홀":"sbs-mokdong","서울 잠실 실내체육관":"jamsil-gym","일본 구마모토성":"kumamoto-castle","창원실내체육관":"changwon-gym","미국 뉴욕 맨해튼 센터 해머스타인 볼룸":"hammerstein-ballroom","서울 올림픽공원 체조경기장":"kspo-dome","서울 소공동 롯데호텔 에메랄드룸":"lotte-hotel-seoul","서울 코엑스 대서양홀":"coex","서울 올림픽주경기장":"olympic-main-stadium","SBS 등촌동 공개홀":"sbs-deungchon","그랜드 하얏트 서울":"grand-hyatt-seoul","KBS 신관 공개홀":"kbs-new-building","대구 닭동가리 수성못 본점":"dakdonggari-suseong","제천한방엑스포공원 한방무대(주무대)":"jecheon-hanbang-expo","서울 올림픽공원 올림픽홀":"olympic-hall","엘타워":"eltower","송도컨벤시아":"songdo-convensia","대전과학기술대학교":"dst-campus","동서강정원 청령포원":"cheongnyeongpo-garden","우석대학교 전주캠퍼스":"woosuk-jeonju","광주교육대학교":"gnue-campus","원광대학교":"wonkwang-campus","여수세계박람회장":"yeosu-expo","다대포해수욕장":"dadaepo-beach","동해문화예술회관":"donghae-arts","콘래드 서울":"conrad-seoul","울산문화예술회관":"ulsan-arts","잠원한강공원":"jamwon-hangang","광주 기아 챔피언스 필드":"kia-champions","국립극장":"national-theater","경기아트센터":"gyeonggi-arts","세종문화회관":"sejong-center","블루스퀘어":"blue-square","동덕여자대학교":"dongduk-campus","상암 MBC":"mbc-sangam","의령중학교":"uiryeong-school","김대중컨벤션센터":"kimdaejung-center","부산광역시청":"busan-cityhall","잠실야구장":"jamsil-baseball","SBS 목동 방송센터":"sbs-mokdong","잠실 실내체육관":"jamsil-gym","구마모토성":"kumamoto-castle","창원체육관":"changwon-gym","맨해튼 센터 해머스타인 볼룸":"hammerstein-ballroom","올림픽공원 체조경기장 · KSPO DOME":"kspo-dome","롯데호텔 서울":"lotte-hotel-seoul","코엑스":"coex","잠실 올림픽주경기장":"olympic-main-stadium","KBS 신관":"kbs-new-building","닭동가리 수성못 본점":"dakdonggari-suseong","제천한방엑스포공원":"jecheon-hanbang-expo","우석대 전주캠퍼스":"woosuk-jeonju","홍익대학교 대학로 아트센터 대극장":"hongik-daehakro","대전과기대 중앙광장":"dst-campus","잠실종합운동장 올림픽주경기장":"olympic-main-stadium","정식카페":"jungsik-cafe-historic","블랙랩":"blacklab","스튜디오 콘크리트":"studio-concrete-historic","캔디드샷 커피앤브레드":"candydeshot-cafe-historic","유하제과 압구정점":"yuha-apgujeong-historic","미숙이네 생갈비":"misukine-unnam","미숙이네 운남동":"misukine-unnam","피지피지 PZPZ":"pzpz-hongdae","파이프그라운드 서울숲점":"pipeground-seoul-forest","언더스탠드에비뉴":"understand-avenue","방산 종합시장":"bangsan-market","방산시장":"bangsan-market","델루나 카페&갤러리":"deluna-cafe-gallery","펠리칸 카페":"pelican-cafe-sangsu","델루나카페&갤러리":"deluna-cafe-gallery","펠리칸카페":"pelican-cafe-sangsu","국수화 남동구 본점":"guksuhwa-namdong","이당 비스트로 인천점":"idang-bistro-incheon","대패신화":"daepae-sinhwa-seochang","오묘 로스터스":"omyo-roasters-seochang","태양식자재마트 신당점":"taeyang-mart-sindang","서울중앙시장":"seoul-jungang-market","모이핀 오션점 1층 전시관":"yeosu-moifin-ocean","카페데이지크":"cafe-dasique-seongsu","오푸":"oafu-seongsu","소문난 성수감자탕":"somunnan-seongsu-gamjatang","영월 서부시장":"yeongwol-seobu-market","영월 서부아침시장":"yeongwol-seobu-market","모이핀 스카이 특별무대":"yeosu-moifin-sky","양평군청 앞 남한강 테라스":"yangpyeong-namhangang-terrace","코엑스 동측광장":"coex","서울 롯데호텔 월드 크리스탈 볼룸":"lotte-hotel-world","롯데월드 어드벤처":"lotte-world-adventure","급한마음탕수육 서면직영점":"82mind-seomyeon","언카인드홈":"unkind-home-hannam","강남스퀘어 (강남역 11번 출구)":"gangnam-square","서울 잠실실내체육관":"jamsil-gym","KBS부산홀":"kbs-busan-hall","서울 코엑스 오디토리움":"coex","서울 여의도 KBS 신관 공개홀":"kbs-new-building","서울 코엑스 그랜드볼룸":"coex","서울 목동 SBS 사옥":"sbs-mokdong","서울 세종문화회관":"sejong-center","서울어린이대공원 숲속의무대":"children-park","어린이대공원 돔 아트홀":"children-park","서울 어린이대공원 돔아트홀":"children-park","일산 빛마루센터":"bitmaru","대구 두류공원 코오롱 야외음악당":"duryu-amphi","국립 4.19 민주묘지 주차장":"april19","송도달빛축제공원":"songdo-moonlight","더 러버사이드호텔 6층 몽블랑홀":"riverside-hotel","건국대학교 새천년관 대공연장":"konkuk-millennium","광화문광장 놀이마당":"gwanghwamun-square","샤롯데씨어터":"charlotte-theater","CGV 용산아이파크몰":"yongsan-ipark","롯데시네마 건대입구":"lotte-konkuk","롯데시네마 건대입구점":"lotte-konkuk","영화의전당":"busan-cinema-center","서울 상암동 누리꿈스퀘어":"nuritkum","인천국제공항 출국장 3층 신세계백화점":"incheon-t1","한강시민공원 잠원지구 프라디아":"fradia","경북 경주 황성공원":"hwangseong-park","서울 등촌동 88체육관":"kbs-arena","서울 여의도 KBS 별관 공개홀":"kbs-annex","대구 시민회관 대극장":"daegu-concert-house","서울 멜론 악스홀":"yes24-live","서울 광장동 멜론악스홀":"yes24-live","서울 동성고등학교 대강당":"dongsung-school","천안종합운동장":"cheonan-stadium","인천 서구 서곶근린공원 야외무대":"seogot-park","미국 라스베이거스 시저스 팰리스 더 콜로세움":"caesars-colosseum","일본 도쿄 NHK홀":"nhk-hall","국립 익산대학":"iksan-campus","곤지암 도자공원 대공연장":"gonjiam-ceramics","한라수목원":"halla-arboretum","박수근미술관":"park-soogeun","진주 MBC컨벤션 1층 대연회장":"jinju-mbc-convention","광주여자대학교":"kwu","부산 경성대학교":"kyungsung","서울 전쟁기념관 평화의 광장":"war-memorial","서울광장":"seoul-plaza","서울광장 특설무대":"seoul-plaza","광주 옛 전남도청 앞 특설무대":"may18-square","청주대학교 종합운동장":"cju-stadium","서울 성균관대학교 600주년기념관 새천년홀":"skku-600","강원도 속초 청초호변":"cheongcho-lake","안양대학교":"anyang-univ","광주월드컵경기장":"gwangju-stadium","서울 홍대 앞 롤링홀":"rolling-hall","한양대학교 서울캠퍼스 노천극장":"hanyang-amphi","중국 상하이대무대(上海大舞臺)":"shanghai-indoor","한양대학교 안산캠퍼스 노천극장":"erica-amphi","경남대학교 대운동장 특설무대":"kyungnam-campus","울진 엑스포공원":"wangpicheon","숭실대학교":"soongsil-campus","서울 노원구 미래산업과학고등학교":"mirae-school","중앙대학교 아트센터 대극장":"cau-seoul","시흥시체육관":"siheung-gym","서울 장충체육관":"jangchung-gym","서울 여의도 KBS홀":"kbs-hall","경기 연천군 전곡리 선사유적지":"jeongok","대전 한밭대학교 대운동장":"hanbat-campus","원주 치악체육관":"chiak-gym","대구월드컵경기장":"daegu-stadium","서울월드컵경기장":"seoul-stadium","서울 양천공원":"yangcheon-park","홍천종합운동장":"hongcheon-stadium","용인 에버랜드 그랜드 스테이지":"everland","대구 호텔인터불고":"interburgo-daegu","천안 남서울대학교 성암문화체육관":"nsu-gym","제주 한라체육관":"halla-gym","경기 여주대학":"yeoju-campus","전북 고창 선운사":"seonunsa","전주 한국소리문화의전당 야외극장":"sori-outdoor","의정부 경민대학교 실내체육관":"kyungmin-campus","여수 진남실내체육관":"jinnam-gym","강릉대학교":"gangneung-campus","창원전문대학":"changwon-moonsung","서울 여의도 63빌딩 주니퍼룸":"building-63","강원 철원 고석정 광장":"goseokjeong","경기 용인 경희대학교 국제캠퍼스 평화노천극장":"khu-peace-amphi","서울 뚝섬 서울숲":"seoul-forest-park","경기 용인 경희대학교 국제캠퍼스 대운동장":"khu-global","서울 상암동 DMS":"dmc-dms","경기 가평종합운동장 보조경기장":"gapyeong-stadium","서울 연세대학교 백주년기념관":"yonsei-centennial","서울 왕십리 CGV":"cgv-wangsimni","충남 보령 대천해수욕장 머드광장":"daecheon-mud","계룡문화예술의전당":"gyeryong-arts","연천수레울아트홀 대공연장":"sureul","서원밸리CC":"seowon-valley","의성문화회관":"uiseong-hall","서울 상암동 CJ E&M센터":"cj-enm","서울 상암동 CJ E&M 센터":"cj-enm","의정부체육관":"uijeongbu-gym","창원종합운동장 만남의 광장":"changwon-stadium","흰물결아트센터 B1 화이트홀":"whitehall","광주시청 야외음악당":"gwangju-city-hall","부산 동의대학교":"dongeui","삼성서울병원 대강당":"samsung-medical","용인시실내체육관":"yongin-gym","부산경남경마공원 승리의 광장 일대":"letsrun-busan","대전 CMB엑스포아트홀":"cmb-expo","경기 용인 죽전 레스피아공원":"suji-respia","오크밸리":"oak-valley","괴산유기농엑스포광장":"goesan-expo","부엉이산장 압구정로데오":"owl-apgujeong","부산 해운대해수욕장 특설무대":"haeundae-beach","충남 홍성 홍주성 특설무대":"hongju-fortress","서울 역삼동 리츠칼튼호텔 에덴 클럽":"ritz-seoul","안계면 위천 생태공원":"wicheon-park","태백 문화광장 메인무대":"taebaek-plaza","홍제폭포 주차장":"hongje-falls","러쉬 성수점":"lush-seongsu","목포 북항노을공원 야외무대":"mokpo-sunset","숲세권 라이브 카인드스퀘어점":"forrest-live","서울 정동길 분수대 광장":"jeongdong-fountain","목포 예술웨딩컨벤션 6층 연회장":"mokpo-yesul","화천 선등거리 특설무대":"hwacheon-lights"},"records":{"20260829-the-fan-seoul":["khu-grand-peace-palace"],"20260905-the-fan-busan":["kbs-busan-hall"],"20260912-the-fan-daegu":["exco-west"],"20261004-the-fan-goyang":["kintex-second","grandma-sister","gogichanggo","dowon","kitsuki","hibi","thailicious"],"20261010-the-fan-cheongju":["cju-seokwoo","elephant","pyeonbaek","dalma","stonefalls","ohji"],"20261017-the-fan-suwon":["khu-seonseung"],"20261031-the-fan-incheon":["namdong-gymnasium","guksuhwa-namdong","idang-bistro-incheon","daepae-sinhwa-seochang","omyo-roasters-seochang"],"20260531-seeya-baekban":["aengdu","baekhap","chowon"],"v4145-NIeNbStvYa0":["byeongang","maboklim","yupdduk"],"v488-audit-041":["mother","choding","ijinri"],"v4145-60dNYPs5RJ4":["fingers-hotdog","pongdang-ramyeon","eq-table","sinchang-coast"],"v4145-jVCa6jPn3JA":["chunmihyang","jeopjjak","dufore-jeju"],"v4145-pmhw1lyc0M4":["geumak-noodles","innisfree-jeju","mippeun-bakery","geum-oreum","isidore-farm"],"v4145-UHwGZGI-nyE":["joyang-bangjik"],"v475-sheet2-row31":["rully-gachang"],"v4145-frUkQQcK6iQ":["about-project-jamsil"],"v4145-WsyxwPl55wQ":["ulsan-art-museum"],"v4145-D2g3gaQdqVI":["dongmyo-area"],"v4145-DEEQmmrQLgs":["apgujeong-haru"],"v4145-_AbFDbCDAHI":["jungmun-byeoljang","shilla-jeju-parkview","sukseongdo-jungmun"],"20240906-yeonji-dosan-photo":["dosan-butcher"],"20250728-yeonji-yoozzy-live":["yoozzy"],"20240727-gyuri-gonggan-photo":["gonggan-yang"],"20260914-seeya-woorineun-photo":["woorineun-suseong"],"20240215-boram-birthday-fancafe":["ikcoffee-historic"],"20260330-rebloom-fanmeeting":["edls"],"20260312-reunion-announced":["express-bus-terminal-fan-ad"],"v4145-c8NnJNnkvt0":["haeundae-busking"],"v4145-b8d3lpKFLrE":["gwangalli","myeongga-milmyeon-hwamyeong"],"v488-audit-046":["gukje-market","bupyeong-market"],"20260405-gyuri-first-pitch":["gocheok-skydome"],"v4145-5CD4IThQet0":["avenue-of-stars"],"v4145-05rfQa2tRYw":["cheonjiyeon","shilla-jeju-parkview"],"v4145-HQQl-3OPp0U":["yeonjuam","yeonjudae"],"v490-marie-press":["dcube-historic"],"v491-lux":["seongam-hall"],"v490-hug2019":["smtown-theater-historic"],"v490-boramhada":["sh-art-hall"],"v490-daegu2017":["bongsan-gaon"],"v491-still-singing":["sungshin-unjeong"],"20260502-boram-sparkle-busan":["busan-cinema-haneul"],"v487-2026-008":["music-station-1939"],"v475-sheet2-row17":["hannam-gamjatang"],"20190120-boram-geumdwaeji-photo":["geumdwaeji-sikdang"],"20261009-boram-worldmom-yongin":["ict-valley-floria"],"20240503-gyuri-sbs-chuncheon":["old-kim-you-jeong-station","uiam-lake"],"20200618-seeya-cafe-pilgrimage":["jungsik-cafe-historic","blacklab","studio-concrete-historic","candydeshot-cafe-historic","yuha-apgujeong-historic"],"20261014-boram-btn-dream-25":["misukine-unnam","sushibora-unseo","dokkaebi-hotteok-yeongjong"],"20261016-yeonji-younghyun-ep08":["pzpz-hongdae"],"20261021-boram-seongsu-vlog":["pipeground-seoul-forest","understand-avenue"],"20261025-gyuri-gyulmung68":["bangsan-market"],"20261030-yeonji-birthday-fancafe":["deluna-cafe-gallery"],"20270213-boram-birthday-fancafe":["pelican-cafe-sangsu"],"20261108-gyuri-gyulmung69":["taeyang-mart-sindang","seoul-jungang-market"],"20261115-gyuri-gyulmung70":["cafe-dasique-seongsu","oafu-seongsu","somunnan-seongsu-gamjatang"],"20261122-gyuri-gyulmung71":["banpo-hangang","ttukseom-hangang"],"20261129-gyuri-gyulmung72":["yeongwol-seobu-market"],"20261218-boram-moifin-live":["yeosu-moifin-ocean"],"20261206-gyuri-gyulmung-schedule":["yeongwol-moonlight-zoo","yeongwol-cheongnyeongpo"],"20261213-gyuri-gyulmung-schedule":["lotte-world-adventure"],"20261213-yeonji-seomyeon-82mind":["82mind-seomyeon"],"20261217-gyuri-unkind-home":["unkind-home-hannam"],"v475-sheet2-row10":["seongsu-jokbal"],"20261104-boram-btn-dream-schedule":["maekmundong-gwangju"],"v488-audit-009":["sungsimdang-daejeon"],"v475-sheet2-row5":["aengdu","baekhap","chowon"],"v475-sheet2-row48":["baekhap"],"20200918-yeonji-food-stories":["menya-miko-cheongdam","dangok-sinsa"],"20061201-seoul-music-awards-rookie":["kintex-first"],"20060916-seeya-sg-ilsan":["kintex-first"],"20061014-seeya-bexco-cj":["bexco-first"],"v475-sheet2-row24":["gimpo-ara"],"20061229-sbs-gayo-rookie":["kintex-first"],"20070615-fradia":["fradia"]}};
},
"src/client/kakao-map.js":function(module,exports,__require){
'use strict';
// SDK-only adapter. Search/filter operates on our saved places, never Local APIs.
const isDomestic=coordinates=>Array.isArray(coordinates)&&coordinates[0]>=32&&coordinates[0]<=39.5&&coordinates[1]>=124&&coordinates[1]<=132;
function mountKakaoMap(config,{onReady,onError}){
 if(!/^[a-f0-9]{32}$/i.test(config?.javascriptKey||'')){onError('configuration');return;}
 let settled=false,timer;
 const fail=()=>{if(settled)return;settled=true;clearTimeout(timer);onError('unavailable');};
 const initialize=()=>{
  if(settled)return;
  try{
   const k=window.kakao.maps,el=document.getElementById('seeyaMap');
   const point=c=>new k.LatLng(c[0],c[1]);
   const nativeMap=new k.Map(el,{center:point([36,127.8]),level:12});
   nativeMap.setMinLevel(1);nativeMap.setMaxLevel(14);
   // Keep the provider's logo/copyright and standard controls unobstructed.
   nativeMap.addControl(new k.ZoomControl(),k.ControlPosition.RIGHT);
   let overlays=[],tileTimer;
   const watchTiles=()=>{clearTimeout(tileTimer);tileTimer=setTimeout(()=>onError('tiles'),15000);};
   k.event.addListener(nativeMap,'tilesloaded',()=>{clearTimeout(tileTimer);document.getElementById('mapError').hidden=true;});
   // All zoom values exposed to the UI increase as you zoom in.
   const controller={
    setView(c,z){if(!isDomestic(c))return;nativeMap.setLevel(Math.max(1,Math.min(14,19-z)));nativeMap.setCenter(point(c));},
    getZoom:()=>19-nativeMap.getLevel(),
    fitBounds(coords,options={}){
     const points=coords.filter(isDomestic);if(!points.length)return;
     const b=new k.LatLngBounds();points.forEach(c=>b.extend(point(c)));
     const padding=options.padding?.[0]??40;nativeMap.setBounds(b,padding,padding,padding,padding);
     if(options.maxZoom&&controller.getZoom()>options.maxZoom)nativeMap.setLevel(19-options.maxZoom);
    },
    latLngToContainerPoint:c=>nativeMap.getProjection().containerPointFromCoords(point(c)),
    invalidateSize(){const center=nativeMap.getCenter();nativeMap.relayout();nativeMap.setCenter(center);},
    getBounds(){const b=nativeMap.getBounds(),sw=b.getSouthWest(),ne=b.getNorthEast();return {getSouth:()=>sw.getLat(),getNorth:()=>ne.getLat(),getWest:()=>sw.getLng(),getEast:()=>ne.getLng()};},
    on(events,fn){k.event.addListener(nativeMap,events==='click'?'click':'idle',fn);},
    clearPins(){overlays.forEach(o=>o.setMap(null));overlays=[];},
    addPin({coordinates,label,html,onClick}){
     const button=document.createElement('button');button.type='button';button.className='map-kakao-pin';button.title=label;button.setAttribute('aria-label',label);button.innerHTML=html;
     button.addEventListener('click',e=>{e.stopPropagation();k.event.preventMap();onClick();});
     const overlay=new k.CustomOverlay({map:nativeMap,position:point(coordinates),content:button,xAnchor:.5,yAnchor:1,clickable:true,zIndex:3});overlays.push(overlay);
    }
   };
   settled=true;clearTimeout(timer);watchTiles();onReady(controller);
  }catch(error){fail();}
 };
 const loaded=()=>{if(settled)return;try{if(!window.kakao?.maps?.load)throw Error('Missing SDK');window.kakao.maps.load(initialize);}catch{fail();}};
 timer=setTimeout(fail,15000);
 if(window.kakao?.maps?.load){loaded();return;}
 // One SDK request per page. No retry loops and no services/Places/geocoder library.
 const script=document.createElement('script');script.id='seeyaKakaoSdk';script.async=true;
 script.src='https://dapi.kakao.com/v2/maps/sdk.js?autoload=false&appkey='+encodeURIComponent(config.javascriptKey);
 script.onload=loaded;script.onerror=fail;document.head.appendChild(script);
}
module.exports={mountKakaoMap,isDomestic};

}};const cache={};function __require(id){if(cache[id])return cache[id].exports;const m=cache[id]={exports:{}};modules[id](m,m.exports,__require);return m.exports;}__require("src/client/seeya-map.js");})();