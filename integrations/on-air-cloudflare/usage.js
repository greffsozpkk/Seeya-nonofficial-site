// Analytics is queried only by the authenticated room. No caller-supplied GraphQL or filters.
const iso=ms=>new Date(ms).toISOString().slice(0,19)+'Z';
const day=86400000;

function fields(prefix,from,to,namespace){
 const time=`datetime_geq:"${iso(from)}",datetime_lt:"${iso(to)}"`;
 const worker=namespace?',scriptName:"seeya-on-air-chat"':'';
 const room=namespace?`,namespaceId:"${namespace}"`:'';
 return `
 ${prefix}Workers:workersInvocationsAdaptive(limit:1,filter:{${time}${worker}}){sum{requests}}
 ${prefix}Requests:durableObjectsInvocationsAdaptiveGroups(limit:1,filter:{${time}${room}}){sum{requests}}
 ${prefix}Metrics:durableObjectsPeriodicGroups(limit:1,filter:{${time}${room}}){sum{duration rowsRead rowsWritten}}`;
}

function totals(data,prefix){
 const value=(dataset,key)=>{
  const rows=data[prefix+dataset];
  if(!Array.isArray(rows))throw Error('Missing metrics');
  if(!rows.length)return 0;
  const n=rows[0]?.sum?.[key];
  if(!Number.isFinite(n)||n<0)throw Error('Invalid metric');
  return n;
 };
 return {workers:value('Workers','requests'),requests:value('Requests','requests'),
  duration:value('Metrics','duration'),reads:value('Metrics','rowsRead'),writes:value('Metrics','rowsWritten')};
}

export async function readUsage(env,event,at,request=fetch){
 const {CF_ANALYTICS_TOKEN:token,CF_ACCOUNT_ID:account,CF_CHAT_NAMESPACE:namespace}=env;
 if(!token||![account,namespace].every(id=>/^[a-f0-9]{32}$/.test(id)))return {error:'setup'};
 const reset=Math.floor(at/day)*day;
 const start=event?.startsAt;
 const end=Math.min(at,event?.endsAt??at);
 const show=start>0&&Math.floor(start/1000)<Math.floor(end/1000);
 if(at-reset<1000)return {error:'pending'};
 const query=`{viewer{accounts(filter:{accountTag:"${account}"}){
  ${fields('today',reset,at)}
  ${show?fields('show',start,end,namespace):''}
 }}}`;
 const response=await request('https://api.cloudflare.com/client/v4/graphql',{
  method:'POST',redirect:'manual',signal:AbortSignal.timeout(6000),
  headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
  body:JSON.stringify({query})
 });
 if([401,403].includes(response.status))return {error:'access'};
 if(!response.ok)throw Error('Analytics unavailable');
 const payload=await response.json();
 const data=payload.data?.viewer?.accounts?.[0];
 if(payload.errors?.length||!data)throw Error('Analytics unavailable');
 return {at,reset,today:totals(data,'today'),show:show?totals(data,'show'):null,
  start:show?start:null,end:show?end:null};
}

// Coalesce simultaneous requests from multiple administrator tabs, including on errors.
export function roomUsage(room,at=Date.now()){
 const event=room.event;
 const key=[Math.floor(at/day),event?.startsAt,event?.endsAt,at>=event?.startsAt,at>=event?.endsAt].join('/');
 const last=room.analytics;
 if(last?.key===key&&at-last.at<55000)return last.result;
 const result=readUsage(room.env,event,at).catch(()=>({error:'unavailable'}));
 room.analytics={key,at,result};
 return result;
}
