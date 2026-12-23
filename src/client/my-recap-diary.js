'use strict';
const P=require('../shared/passport');
const {tourEntries}=require('../shared/passport-extra');
const id='my-recap-2026';
function plan(adapter,selection){
  const storage=P.storage(adapter),state=storage.get();
  const {note,visits,year}=selection;
  const missing=visits.filter(t=>!tourEntries(t,state.entries).length);
  const since=state.profile.since?'':year;
  const previous=state.entries.find(e=>e.entryId===id);
  function commit(){
    const entries=state.entries.filter(e=>e.entryId!==id);
    const now=new Date().toISOString();
    entries.push(P.entry({...previous,entryId:id,title:'2026 나의 씨야 리캡',kind:'story',
      date:P.today(),members:['seeya'],status:'done',note,
      createdAt:previous?.createdAt||now,updatedAt:now}));
    for(const show of missing){
      const title='THE FAN · '+show.city+' '+show.date.slice(5).replace('-','.');
      entries.push(P.entry({entryId:id+'-tour-'+show.date+'-'+crypto.randomUUID(),
        kind:'concert',title,status:'done',date:show.date,members:['seeya'],
        archiveId:show.archiveId,eventId:show.eventId,snapshot:{title,place:show.venue},
        createdAt:now,updatedAt:now}));
    }
    const profile=since?{...state.profile,since}:state.profile;
    storage.save({...state,entries,profile});
  }
  return {missing,since,commit};
}
window.myRecapDiary={plan};
