'use strict';
// Emits a single event object for a Firebase Console import; never writes remotely.
const config=require('../src/data/on-air-test.json');
const args=Object.fromEntries(process.argv.slice(2).map(v=>{const i=v.indexOf('=');return [v.slice(2,i),v.slice(i+1)];}));
if(!args.start||!/(Z|[+-]\d{2}:\d{2})$/.test(args.start))throw Error('Use --start=YYYY-MM-DDTHH:mm:ss+09:00 with an explicit timezone.');
const startsAt=Date.parse(args.start),minutes=Number(args.minutes||180);
if(!Number.isFinite(startsAt)||!Number.isInteger(minutes)||minutes<1||minutes>360)throw Error('Invalid date or duration (1–360 minutes).');
console.log(JSON.stringify({title:config.title,startsAt,endsAt:startsAt+minutes*60000,playlistVersion:config.playlistVersion},null,2));
