'use strict';
// Build-time adapters keep the public map, radio and diary modules unchanged.
const svg=d=>`<svg class="sa-map-icon" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${d}"/></svg>`;
const icons={'♥':svg('m12 21-7-9a8 8 0 1 1 14 0zM12 7v.01'),'⌕':svg('M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14M15 15l6 6'),'⌖':svg('M12 3a7 7 0 0 0-7 7c0 5 7 11 7 11s7-6 7-11a7 7 0 0 0-7-7M12 8v4'),'↻':svg('M20 5v6h-6M20 11a8 8 0 1 0-2 8'),'☷':svg('M5 6h16M5 12h16M5 18h16M2 6h.01M2 12h.01M2 18h.01')};
function mapIcons(s){for(const [c,i] of Object.entries(icons))s=s.replaceAll(c,i);return s.replace(/<p id="mapEmpty"([\s\S]*?)<\/p>/g,'<div id="mapEmpty"$1</div>').replace('<p id="mapError" role="status" hidden></p>','<div id="mapError" role="status" hidden></div>');}
function map(s){
 s=mapIcons(s);if(!s.includes('function renderList()'))return s;
 s=s.replace('const mobile=',`const UI=window.RenewalUI,query=new URLSearchParams(location.search);
 for(const k of ['query','member','region','category','relation','sort'])if(query.has(k))state[k]=query.get(k);
 function saveFilters(){UI.query({...state,bounds:state.bounds?JSON.stringify(state.bounds):null,place:screen.selected,view:screen.view,origin:screen.origin});}
 try{if(query.get('bounds'))state.bounds=JSON.parse(query.get('bounds'));}catch{}
 UI.watch('mapList',{reset});
 const mobile=`);
 s=s.replace("view:'map',selected:null,origin:'map'","view:query.get('view')==='list'?'list':'map',selected:null,origin:query.get('origin')==='list'?'list':'map'");
 s=s.replace('paintScreen();\n}','paintScreen();saveFilters();\n}');
 s=s.replace("navigate({view:which,origin:which});","navigate({view:which,origin:which},{replace:true});");
 s=s.replace("$('mapList').innerHTML=cards(rows,selected,new Date());","$('mapList').innerHTML=cards(rows,selected,new Date());UI.ready('mapList');");
 s=s.replace('function filter(){rows=','function filter(){saveFilters();rows=');
 s=s.replace("$('mapReset').onclick=reset;","$('mapReset').onclick=reset;UI.watch('mapEmpty',{reset});$('mapEmpty').innerHTML=UI.empty('이 조건에 맞는 장소가 없어요','지역이나 멤버를 바꿔 보세요.');");
 s=s.replace('function mapFailure(){',"function mapFailure(){document.querySelector('.map-loading')?.remove();");
 s=s.replace("$('mapError').textContent='지도를 불러오지 못했어요. 목록에서 장소·주소·길찾기를 계속 이용할 수 있어요.';","$('mapError').innerHTML=UI.empty('지도를 불러오지 못했어요','목록에서 주소와 길찾기는 계속 이용할 수 있어요.','다시 시도','retry');UI.watch('mapError');");
 s=s.replace('mountKakaoMap(data.mapProvider,{',`document.querySelector('.map-canvas-panel').insertAdjacentHTML('beforeend','<div class="map-loading">'+UI.skeleton()+'</div><p class="map-disabled-note" role="status">지도를 불러오면 지도 위 버튼을 사용할 수 있어요.</p>');
 mountKakaoMap(data.mapProvider,{`);
 s=s.replace('map=controller;',"document.querySelector('.map-loading')?.remove();document.querySelector('.map-disabled-note')?.remove();map=controller;");
 s=s.replace('});national();','});map.fitBounds([[33.05,125.5],[38.55,130.1]],{padding:[25,25],animate:false});');
 s=s.replace('filter();\n\npaintScreen();',"$('mapSearch').value=state.query;$('mapRegion').value=state.region;$('mapRelation').value=state.relation;$('mapSort').value=state.sort;document.querySelectorAll('[data-member],[data-category]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.member||b.dataset.category)===(b.dataset.member?state.member:state.category))));filter();\n\npaintScreen();");
 s=s.replace("new URLSearchParams(location.search).get('place')","query.get('place')");
 s=s.replace("selectPlace(requested,{from:'list'});","navigate({view:'detail',origin:query.get('origin')==='map'?'map':'list',selected:requested},{replace:true});");
 s=s.replace('paintScreen(true);\n}','paintScreen(true);saveFilters();\n}');
 s=s.replace('screen=steps[step];paintScreen(true);','screen=steps[step];paintScreen(true);saveFilters();');return s;
}
function radio(s){
 if(!s.includes('function renderList()'))return s;
 s=s.replace('const continuous=',`const UI=window.RenewalUI,q=new URLSearchParams(location.search);
 Object.assign(state,{member:q.get('member')||'전체',query:q.get('q')||'',sort:q.get('sort')==='oldest'?'oldest':'newest',format:['video','podcast'].includes(q.get('format'))?q.get('format'):'all',page:Math.max(1,Number(q.get('page'))||1)});
 selected=rows.find(r=>r.id===q.get('radio'))||selected;search.value=state.query;sort.value=state.sort;byId('radioFormat').value=state.format;byId('radioSavedOnly').checked=q.get('saved')==='1';document.querySelectorAll('[data-radio-member]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.radioMember===state.member)));
 UI.watch('radioList',{reset:()=>{Object.assign(state,{query:'',member:'전체',sort:'newest',format:'all',page:1});search.value='';sort.value='newest';byId('radioFormat').value='all';byId('radioSavedOnly').checked=false;document.querySelectorAll('[data-radio-member]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.radioMember==='전체')));renderList();}});
 const continuous=`);
 s=s.replace('list.innerHTML=cards(paging.items,selected?.id,saved);',"list.innerHTML=paging.items.length?cards(paging.items,selected?.id,saved):UI.empty('이 조건에 맞는 방송이 없어요','검색어나 멤버를 바꿔 보세요.');UI.ready('radioList');UI.query({member:state.member,q:state.query,sort:state.sort,format:state.format,page:state.page,saved:byId('radioSavedOnly').checked?'1':null,radio:selected?.id});");return s;
}
function diary(s){
 if(!s.includes('function home()'))return s;
 s=s.replace('const say=s=>',`const UI=window.RenewalUI,q=new URLSearchParams(location.search);
 filterKind=q.get('kind')||'';filterYear=q.get('year')||'';filterMember=q.get('member')||'';filterStatus=q.get('status')||'';page=Math.max(1,Number(q.get('page'))||1);listMode=q.get('view')==='list';
 UI.watch('passportApp',{reset:()=>{if(state.entries.length){filterKind='';filterYear='';filterMember='';filterStatus='';page=1;home();}else go('#new');}});
 const say=s=>`);
 s=s.replace('function home(){',"function home(){UI.ready('passportApp');UI.query({kind:filterKind,year:filterYear,member:filterMember,status:filterStatus,page,view:listMode?'list':'stamp'});");
 s=s.replaceAll('class="pp-empty"','class="pp-empty sa-empty"');
 s=s.slice(0,s.indexOf('function home(){'))+s.slice(s.indexOf('function home(){')).replace("</a></div></div>`;}","</a></div></div>`;const empty=app.querySelector('.pp-empty');if(empty)empty.outerHTML=UI.empty(state.entries.length?'선택한 조건의 기록이 없어요':'아직 남긴 기록이 없어요',state.entries.length?'종류나 멤버를 바꿔 보세요.':'다녀온 공연이나 한 줄의 감상을 남겨보세요.',state.entries.length?'필터 초기화':'첫 기록 남기기');}");
 s=s.replace("app.innerHTML='<p>공유된 다이어리를 여는 중이에요.</p>';","UI.loading('passportApp');");
 s=s.replace("app.innerHTML='<section class=\"pp-panel\"><h2>기록 보호를 위해 수첩을 멈췄어요.","app.innerHTML=UI.empty('기록을 불러오지 못했어요','브라우저 저장 설정을 확인해 주세요. 기존 기록은 보존했어요.','다시 시도','retry')+'<section class=\"pp-panel\"><h2>기록 보호를 위해 수첩을 멈췄어요.");
 s=s.replace("function go(hash=''){dirty=false;if(location.hash===hash)render();else location.hash=hash;}","function go(hash=''){dirty=false;if(/^#(?:entry|edit)=/.test(hash))location.hash=hash;else{history.replaceState(history.state,'',location.pathname+location.search+hash);render();}}");
 s+=`\n document.querySelector('.pp-tabs').addEventListener('click',e=>{const a=e.target.closest('a');if(!a||e.metaKey||e.ctrlKey)return;e.preventDefault();const action=()=>go(new URL(a.href).hash);if(dirty)confirmDiscard(action);else action();});\n`;return s;
}
function typeCss(s){return s.replace(/(font-size:\s*)([\d.]+)px/g,(_,a,n)=>a+Math.max(11,Number(n))/16+'rem').replace(/(font:\s*(?:\d+\s+)?)([\d.]+)px/g,(_,a,n)=>a+Math.max(11,Number(n))/16+'rem');}
module.exports={map,mapIcons,radio,diary,typeCss};
