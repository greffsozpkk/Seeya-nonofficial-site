const format=value=>{if(!value)return '';const d=new Date(value);return Number.isNaN(d.getTime())?'':d.toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});};
function combinedStatus(categories){
 const states=Object.values(categories||{}).map(c=>c.status);
 if(!states.length)return '';
 if(states.every(s=>s==='error'))return 'error';
 if(states.some(s=>s==='partial'||s==='error'))return 'partial';
 if(states.includes('changed'))return 'changed';
 return states.every(s=>s==='empty')?'empty':'unchanged';
}
function newsStatus(data,category){
 const dates=data.categoryContentUpdatedAt||{};
 const latest=Math.max(0,...Object.values(dates).map(value=>Date.parse(value)||0));
 const checked=format(data.lastCheckedAt||data.updatedAt),changed=format(category?dates[category]:latest);
 const status=category?data.categoryStatus?.[category]?.status:combinedStatus(data.categoryStatus);
 const hint={error:'검색 연결 실패 · 이전 기사 표시',partial:'일부 검색 연결 실패',empty:'검색된 새 기사 없음',unchanged:'추가 기사 없음'}[status]||'';
 return [checked&&'최근 확인 '+checked,changed&&'기사 반영 '+changed,hint].filter(Boolean).join(' · ');
}
module.exports={newsStatus};
