'use strict';
module.exports=function sourceCheck({$,esc,link}) {
  const panel=$('source-check'), output=$('source-results'), refresh=$('source-refresh');
  const state=$('source-state'), kind=$('source-kind');
  const labels={down:'내려감',missing:'재확인 대기',unknown:'접속 확인 필요'};
  const perPage=20;
  let report, items=[], page=1;
  function draw() {
    if (!report) return;
    const {counts,total,checkedAt}=report;
    const date=new Date(checkedAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'});
    const matches=items.filter(x=>(!state.value || x.state===state.value) && (!kind.value || x.kind===kind.value));
    const pages=Math.max(1,Math.ceil(matches.length/perPage));
    const list=matches.slice((page-1)*perPage,page*perPage).map(x=>
      `<li class="checks-item"><b>${labels[x.state]} · ${x.kind==='youtube'?'유튜브':'기사'}</b> · ${esc(x.reason)}
        ${x.records.map(({row,source})=>`<div>${link(location.origin+'/archive/record/'+encodeURIComponent(row.id)+'/',row.date+' · '+row.title)} · ${link(source.url,source.label||'원본')}</div>`).join('')}
      </li>`).join('');
    output.innerHTML=`<p>${esc(date)} 기준 · 중복 제외 ${total}개 중 응답 정상 ${counts.ok}개</p>
      <p>내려감 ${counts.down} · 재확인 대기 ${counts.missing} · 접속 확인 필요 ${counts.unknown}</p>
      <p>선택한 조건에 맞는 원본 ${matches.length}개</p><ul>${list}</ul>
      ${pages>1?`<div class="actions"><button data-step="-1" ${page===1?'disabled':''}>이전</button>${page} / ${pages}<button data-step="1" ${page===pages?'disabled':''}>다음</button></div>`:''}`;
  }
  async function load() {
    if (refresh.disabled) return;
    refresh.disabled=true;
    output.textContent='원본 점검 결과를 불러오고 있어요.';
    report=null;
    try {
      const [result,rows]=await Promise.all(['archive-link-checks','archive'].map(async name=>{
        const response=await fetch('/data/'+name+'.json',{cache:'no-store',credentials:'omit'});
        if (!response.ok) throw Error();
        return response.json();
      }));
      if (!result.checkedAt) { output.textContent='아직 첫 점검 전입니다.'; return; }
      const byUrl=new Map();
      for (const row of rows) {
        if (row.hidden || row.status==='hidden') continue;
        for (const source of [row.source,...(row.additionalSources||[])]) {
          if (!source?.url) continue;
          if (!byUrl.has(source.url)) byUrl.set(source.url,[]);
          byUrl.get(source.url).push({row,source});
        }
      }
      const order=['down','missing','unknown'];
      items=result.issues.map(x=>({...x,records:x.links.flatMap(url=>byUrl.get(url)||[])}))
        .filter(x=>x.records.length).sort((a,b)=>order.indexOf(a.state)-order.indexOf(b.state));
      report=result;
      page=1;
      draw();
    } catch { output.textContent='점검 결과를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'; }
    finally { refresh.disabled=false; }
  }
  panel.ontoggle=()=>{if (panel.open && !report) load();};
  refresh.onclick=load;
  state.onchange=kind.onchange=()=>{page=1;draw();};
  output.onclick=e=>{
    const step=e.target.closest('button[data-step]');
    if (!step) return;
    page+=Number(step.dataset.step);
    draw();
    panel.scrollIntoView({block:'start'});
  };
};
