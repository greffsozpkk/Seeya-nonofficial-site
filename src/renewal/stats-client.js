(() => {
  'use strict';
  const $ = id => document.getElementById('n-'+id);
  const data = JSON.parse(document.getElementById('stats-data').textContent);
  const {records,labels,years,dates,types,members,programs,songs,today} = data;
  const all = records.map((_,i)=>i);
  const num = n => n.toLocaleString('ko-KR');
  const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const pad = n => String(n).padStart(2,'0');
  const pretty = date => date.replaceAll('-','.');
  const basis = {'video-published':'영상 게시일','article-published':'기사 발행일','post-published':'게시일',published:'게시일',broadcast:'방송일',event:'행사일',release:'발매일',recording:'녹화일',schedule:'일정일','series-start':'첫 방송일',interview:'인터뷰일'};
  const colors = ['#853859','#c96684','#db936b','#9a86ba','#588e90','#ccaa58','#91abc3','#af7c70','#7d9672','#e69fae','#8c8390','#b8b1ab'];
  const palette = Object.fromEntries(Object.keys(labels).map((key,i)=>[key,colors[i]]));
  let member='', year='', calendarYear=today.slice(0,4), active, results=[], page=0;
  const subset = (ids=[]) => ids.filter(i => active.has(i));
  const ranked = groups => Object.entries(groups).map(([name,ids])=>({name,ids:subset(ids)}))
    .filter(x=>x.ids.length).sort((a,b)=>b.ids.length-a.ids.length || a.name.localeCompare(b.name,'ko'));
  const empty = '<p class="n-empty">이 조건에 해당하는 기록이 없어요.</p>';
  const dialog = $('dialog');
  function showPage() {
    const size=8, pages=Math.ceil(results.length/size);
    $('list').innerHTML = results.slice(page*size,(page+1)*size).map(i=>{
      const r=records[i];
      const dateLabel=pretty(r.date)+(r.end&&r.end!==r.date?' – '+pretty(r.end):'');
      return `<a href="/archive/record/${encodeURIComponent(r.id)}/"><span>${esc(dateLabel)} · ${basis[r.basis] || '기록일'} · ${labels[r.type]}</span><strong>${esc(r.title)}</strong></a>`;
    }).join('');
    $('list').scrollTop=0;
    $('pages').hidden=pages<2;
    $('pages').innerHTML=`<button ${page===0?'disabled':''}>이전</button><span aria-live="polite">${page+1} / ${pages}</span><button ${page+1===pages?'disabled':''}>다음</button>`;
    $('pages').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
      page+=i?1:-1;
      showPage();
      const buttons=$('pages').querySelectorAll('button');
      (buttons[i].disabled?buttons[1-i]:buttons[i]).focus();
    });
  }
  function open(label,ids,song='') {
    if(!ids.length) return;
    results=ids;
    page=0;
    $('title').textContent=label;
    $('sub').innerHTML=`${member||'전체'} · ${year?year+'년':'전체 기간'} · ${num(ids.length)}건`+
      (song?` <a href="/music/stages/${encodeURIComponent(song)}/">곡별 무대 ↗</a>`:'');
    showPage();
    dialog.showModal();
  }
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog) return;
    const b=dialog.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom) dialog.close();
  });

  function drawYears() {
    const bars = year?Array.from({length:12},(_,i)=>({
      label:(i+1)+'월',name:year+'년 '+(i+1)+'월',ids:[...active].filter(n=>records[n].date.slice(5,7)===pad(i+1))
    })):Object.keys(years).map(y=>({label:y.slice(-2),name:y+'년',ids:subset(years[y])}));
    $('years-title').lastElementChild.textContent=year?year+'년 월별 기록':'연도별 기록';
    const max=Math.max(1,...bars.map(x=>x.ids.length));
    const peak=bars.find(x=>x.ids.length===max);
    $('years').innerHTML=`<div class="n-summary">${peak?`가장 많은 기록 <strong>${peak.name} · ${max}건</strong>`:'기록 없음'}</div>
      <div class="n-bars">${bars.map(({name,ids,label},i)=>{
        const n=ids.length, title=name+' '+n+'건';
        return `<button class="${max===n?'n-peak':''}" aria-label="${title}" title="${title}" ${n?'':'disabled'}>
          <span style="height:${100*n/max}%"><b>${n||''}</b></span><small>${year?i+1:label}</small></button>`;
      }).join('')}</div><div class="n-axis"><span>${year?'1월':bars[0].name}</span><span>${year?'12월':bars.at(-1).name}</span></div>`;
    $('years').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>open(bars[i].name,bars[i].ids));
  }
  function drawTypes() {
    const parts=ranked(types);
    let p=0;
    const gradient=parts.map(({name,ids})=>{
      const start=p;
      p+=ids.length*100/active.size;
      return `${palette[name]} ${start}% ${p}%`;
    }).join(',');
    $('types').innerHTML=parts.length?`<div class="n-ring" style="background:conic-gradient(${gradient})"><div><strong>${num(active.size)}</strong><span>전체 기록</span></div></div>
      <div class="n-legend">${parts.map(({name,ids})=>`<button style="--swatch:${palette[name]}"><span>${labels[name]}</span><b>${ids.length}</b></button>`).join('')}</div>`:empty;
    if (!parts.length) return;
    const ring=$('types').querySelector('.n-ring');
    const legend=$('types').querySelectorAll('button');
    // Conic gradients start at twelve o'clock and advance clockwise.
    function segment(e){
      const rect=ring.getBoundingClientRect();
      const dx=e.clientX-rect.left-rect.width/2, dy=e.clientY-rect.top-rect.height/2;
      const r=Math.hypot(dx,dy)/rect.width;
      if(r<.36 || r>.5) return null;
      let offset=((Math.atan2(dx,-dy)/(Math.PI*2)+1)%1)*active.size;
      return legend[parts.findIndex(part=>(offset-=part.ids.length)<0)];
    }
    let current;
    function highlight(button){
      if(current===button) return;
      current?.onmouseleave();
      current=button;
      current?.onmouseenter();
    }
    ring.onmousemove=e=>highlight(segment(e));
    ring.onmouseleave=()=>highlight(null);
    ring.onclick=e=>segment(e)?.click();
    legend.forEach((btn,i)=>{
      const {name,ids}=parts[i];
      const percent=(ids.length*100/active.size).toFixed(1)+'%';
      btn.title=labels[name]+' · '+percent;
      btn.onclick=()=>open(labels[name]+' · '+percent,ids);
      const update=hover=>{
        const center=ring.firstElementChild;
        center.firstElementChild.textContent=hover?percent:num(active.size);
        center.lastElementChild.textContent=hover?labels[name]:'전체 기록';
        btn.classList.toggle('n-hover',hover);
      };
      btn.onfocus=btn.onmouseenter=()=>update(true);
      btn.onblur=btn.onmouseleave=()=>update(false);
    });
  }
  function rankList(key, rows) {
    rows=rows.slice(0,10);
    $(key).innerHTML=rows.map(({name,ids},i)=>`<button class="n-rank"><small>${pad(i+1)}</small><span>${esc(name)}</span><i><i style="width:${100*ids.length/rows[0].ids.length}%"></i></i><b>${ids.length}건</b></button>`).join('')||empty;
    $(key).querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>open(rows[i].name,rows[i].ids,rows[i].song));
  }

  const weekday = date => new Date(date+'T00:00:00Z').getUTCDay();
  const week = '일월화수목금토';
  function calendar() {
    const y=Number(calendarYear);
    const blocks=[];
    let days=0, total=0;
    for(let month=1;month<=12;month++){
      let cells='';
      const monthKey=calendarYear+'-'+pad(month);
      const length=new Date(Date.UTC(y,month,0)).getUTCDate();
      for(let day=1;day<=length;day++){
        const date=monthKey+'-'+pad(day);
        const n=subset(dates[date]).length;
        if(n){days++;total+=n;}
        const label=pretty(date)+' ('+week[weekday(date)]+') · '+n+'건';
        if(day===1) cells+='<i></i>'.repeat(weekday(date));
        cells+=n?`<button data-date="${date}" aria-label="${label}" title="${label}" class="n-l${Math.min(n,4)}"></button>`:
          `<i class="${date>today?'':'n-l0'}"></i>`;
      }
      blocks.push(`<div><button class="n-month" data-month="${monthKey}" ${cells.includes('data-date')?'':'disabled'}>${month}월</button><div class="n-grid">${cells}</div></div>`);
    }
    $('calendar').innerHTML=`<div class="n-caltools">${year?`<strong>${year}년</strong>`:`<select aria-label="달력 연도">${Object.keys(years).reverse().map(val=>`<option value="${val}" ${calendarYear===val?'selected':''}>${val}년</option>`).join('')}</select>`}<span>${days}일 · ${total}건</span></div>
      <div class="n-months">${blocks.join('')}</div><div class="n-scale"><span>일요일 시작</span>${['0','1','2','3','4건 이상'].map((v,i)=>`<i class="n-l${i}"></i>${v}`).join('')}</div>`;
    const select=$('calendar').querySelector('select');
    if(select) select.onchange=()=>{calendarYear=select.value;calendar();$('calendar').querySelector('select').focus({preventScroll:true});};
    $('calendar').querySelectorAll('[data-date]').forEach(btn=>btn.onclick=()=>open(pretty(btn.dataset.date),subset(dates[btn.dataset.date])));
    $('calendar').querySelectorAll('[data-month]').forEach(btn=>btn.onclick=()=>open(calendarYear+'년 '+btn.textContent,[...active].filter(i=>records[i].date.startsWith(btn.dataset.month))));
  }
  function drawDates(){
    const rows=ranked(dates).sort((a,b)=>b.ids.length-a.ids.length||b.name.localeCompare(a.name)).slice(0,5);
    $('dates').innerHTML=rows.map(({name,ids},i)=>{
      const published=ids.filter(j=>records[j].basis==='video-published').length;
      return `<button class="n-date"><small>${pad(i+1)}</small><span><strong>${pretty(name)} (${week[weekday(name)]})</strong><span>${published?'영상 게시일 기준 '+published+'건 포함':esc(records[ids[0]].title)}</span></span><b>${ids.length}건</b></button>`;
    }).join('')||empty;
    $('dates').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>open(pretty(rows[i].name),rows[i].ids));
  }
  const edition=activityView({data,esc,num,pretty,open});
  function draw() {
    active=new Set(year?years[year]:all);
    if(member) active=new Set(subset(members[member]));
    edition.filter(active);
    $('note').textContent=(member?member+'의 그룹·개인 기록을 함께 세었어요. ':'')+'막대나 항목, 달력의 색칠된 날짜를 누르면 해당 기록을 볼 수 있어요.';
    for(const [i,key] of [[0,''],[2,'music-show'],[3,'radio']]){
      const el=$('m'+i), ids=key?subset(types[key]):[...active];
      el.querySelector('strong').textContent=num(ids.length);
      el.disabled=!ids.length;
      el.onclick=()=>open(labels[key]||'전체 기록',ids);
    }
    drawYears();
    drawTypes();
    rankList('songs',songs.map(s=>({name:s.name,ids:subset(s.items).sort((a,b)=>a-b),song:s.id}))
      .filter(x=>x.ids.length).sort((a,b)=>b.ids.length-a.ids.length));
    rankList('shows',ranked(programs));
    calendar();
    drawDates();
  }
  const buttons=document.querySelectorAll('.numbers [data-member]');
  buttons.forEach(btn=>btn.onclick=()=>{
    member=btn.dataset.member;
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    draw();
  });
  $('period').onchange=e=>{
    year=e.target.value;
    calendarYear=year||today.slice(0,4);
    draw();
  };
  draw();
  edition.start();

  function activityView({data,esc,num,pretty,open}){
    const {tour,events}=data.activity,records=data.records;
    const el=id=>document.getElementById('ed-'+id);
    const issue=p=>'/archive/magazine/first-again/#page-'+p;
    const record=i=>'/archive/record/'+encodeURIComponent(records[i].id)+'/';
    const more=(url,text)=>`<a class="ed-more" href="${url}">${text}<span aria-hidden="true">↗</span></a>`;
    const credit=(page,label)=>more(issue(page),'First, Again · '+label+' p.'+pad(page));
    const part=(n,title)=>`<h2 class="ed-part"><small>${n}</small>${title}</h2>`;
    const nav=document.querySelector('.ed-nav');
    const filterTitle=document.querySelector('.n-head h1');
    const groups=[['tv','음악·예능 방송','회'],['radio','라디오','회'],['concert','공연일','일'],['release','발매일','일'],['award','수상','건']];
    let active,selected="tv",page=0;
    function activity(){
      const index=new Map(groups.map(([key])=>[key,new Map()]));
      for(const e of events){
        if(!active.has(e.i)) continue;
        const map=index.get(e.kind);
        // Several clips from a single broadcast must not count as separate appearances.
        const key=['concert','release'].includes(e.kind)?e.date:e.date+'|'+e.name;
        if(!map.has(key)) map.set(key,{...e,ids:[]});
        map.get(key).ids.push(e.i);
      }
      const matched=tour.filter(t=>active.has(t.i));
      const total=matched.reduce((n,t)=>n+t.tickets,0);
      const list=[...index.get(selected).values()];
      const [,label,unit]=groups.find(g=>g[0]===selected);
      const size=8, pages=Math.ceil(list.length/size);
      const items=list.slice(page*size,(page+1)*size);
      el('activity').innerHTML=`
        <div class="ed-kpis" role="group" aria-label="활동 종류">${groups.map(([key,title,unit])=>`<button data-kind="${key}" aria-pressed="${key===selected}"><span>${title}</span><strong>${index.get(key).size}</strong>${unit}</button>`).join('')}</div>
        <p class="ed-note">방송은 같은 날 같은 프로그램을 한 번, 공연과 발매는 날짜별로 한 번 셉니다. 수상은 시상식과 음악방송 1위를 포함합니다.</p>
        <details class="ed-method"><summary>집계 범위와 제외 기준</summary>방송일·공연일·발매일이 확인된 자료와 기존 방송명·음반 목록으로 날짜를 구분할 수 있는 기록을 사용했어요. 날짜가 불확실한 기록, 영상 게시일만 있는 자료, 회차를 특정하기 어려운 기간 공연은 제외했어요. 한 기록에 담긴 서울 투어 이틀은 따로 반영했어요. 멤버 선택 시 그룹 활동도 포함해요. 실제 활동 전체를 보장하는 수치는 아니에요.</details>
        <div class="ed-split">
          <section class="ed-log">${part('01',label+' · '+list.length+unit)}
            <div class="ed-log-items">${items.map(({date,name,ids},j)=>{
              const description=['tv','radio'].includes(selected)?name:records[ids[0]].title;
              return `<button data-row="${j}"><time>${pretty(date)}</time><span>${esc(description)}${ids.length>1?` <small>관련 기록 ${ids.length}건</small>`:''}</span><i>›</i></button>`;
            }).join('')||'<p class="n-empty">이 조건에 해당하는 활동이 없어요.</p>'}</div>
            ${pages>1?`<div class="ed-pages"><button ${page?'':'disabled'}>이전</button><span aria-live="polite">${page+1} / ${pages}</span><button ${page+1===pages?'disabled':''}>다음</button></div>`:''}
          </section>
          ${matched.length?`<section class="ed-tour"><p class="ed-kicker">THE FAN &nbsp; / &nbsp; 2026</p>
            <h2>${new Set(matched.map(t=>t.city)).size}개 도시, ${matched.length}회 공연</h2>
            <p>확정 예매 <strong>${num(total)}</strong>건</p>
            ${matched.map(t=>`<a href="${record(t.i)}"><time>${pretty(t.date).slice(5)}</time><b>${t.city}</b><i><i style="width:${t.tickets/Math.max(...matched.map(x=>x.tickets))*100}%"></i></i><span>${num(t.tickets)}건</span></a>`).join('')}
            <p class="ed-note">회차별 예매 합계로, 실제 입장 인원과 다를 수 있어요.</p>${credit(9,'전국 투어')}</section>`:
            `<section class="ed-offyear">${part('02','활동이 있던 달')}${Array.from({length:12},(_,m)=>{const n=list.filter(x=>Number(x.date.slice(5,7))===m+1).length;return `<div>${m+1}월 <b>${n}${unit}</b></div>`;}).join('')}</section>`}
        </div>`;
      const pane=el('activity');
      pane.querySelectorAll('[data-kind]').forEach(btn=>btn.onclick=()=>{
        selected=btn.dataset.kind;page=0;activity();pane.querySelector('[aria-pressed=true]').focus({preventScroll:true});
      });
      pane.querySelectorAll('[data-row]').forEach((btn,j)=>btn.onclick=()=>{
        const e=items[j];open(pretty(e.date)+' · '+label,e.ids);
      });
      pane.querySelectorAll('.ed-pages button').forEach((btn,i)=>btn.onclick=()=>{
        page+=i?1:-1;activity();
        const controls=pane.querySelectorAll('.ed-pages button');
        (controls[i].disabled?controls[1-i]:controls[i]).focus({preventScroll:true});
        if(pane.querySelector('.ed-log').getBoundingClientRect().top<60) pane.querySelector('.ed-log').scrollIntoView({block:'start'});
      });
    }
    function route(scroll){
      const links=[...nav.querySelectorAll('a')];
      const chosen=links.find(a=>a.hash===location.hash)||links[0];
      const key=chosen.hash.slice(1);
      links.forEach(a=>a===chosen?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
      for(const name of ['activity','archive']) el(name).hidden=name!==key;
      filterTitle.textContent=key==='activity'?'활동 기록':'숫자로 보는 씨야';
      document.querySelector('.n-head .n-eyebrow').textContent=key==='activity'?'ON STAGE & ON AIR':'SEEYA IN NUMBERS';
      if(key==='activity') activity();
      if(scroll) window.scrollTo(0,0);
    }
    return {
      filter(ids){active=ids;page=0;if(!el('activity').hidden) activity();},
      start(){
        route(false);
        window.addEventListener('hashchange',()=>route(true));
      }
    };
  }

})();
