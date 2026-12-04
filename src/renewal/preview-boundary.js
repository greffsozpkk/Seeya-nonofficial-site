'use strict';
// Apply to preview copies only. Never rewrite absolute external source URLs.
const routes={
 '/passport/test/':'/renewal/test/diary/', '/diary/':'/renewal/test/diary/',
 '/archive/':'/renewal/test/archive/', '/map/':'/renewal/test/map/',
 '/calendar/':'/renewal/test/calendar/', '/music/':'/renewal/test/music/',
 '/radio/':'/renewal/test/radio/', '/about/':'/renewal/test/about/',
 '/game/test/':'/renewal/test/play/', '/game/':'/renewal/test/play/',
 '/fan-letters/':'/renewal/test/fan-letters/'
};
const pages={
 '/guide/dictionary/':'/renewal/test/guide/?tab=guide-dictionary',
 '/guide/':'/renewal/test/guide/', '/news/':'/renewal/test/news/',
 '/history/':'/renewal/test/history/', '/members/':'/renewal/test/members/',
 '/gallery/fans/':'/renewal/test/fans/', '/gallery/':'/renewal/test/gallery/',
 '/today/':'/renewal/test/today/'
};
function links(source){
 return source.replace(/(["'`])\/(?:passport\/test|diary|archive|map|calendar|music|radio|about|game\/test|game|fan-letters)\//g,(match,quote,offset)=>{
  // Read-only data endpoints are shared; only page navigation enters the preview.
  const tail=source.slice(offset+match.length);
  if(/^[^"'`\r\n]*\.json(?:[?#][^"'`\r\n]*)?["'`]/.test(tail))return match;
  return quote+routes[match.slice(1)];
 })
  .replace(/(["'`])(\/(?:guide\/dictionary|guide|news|history|members|gallery\/fans|gallery|today)\/)(?=["'`])/g,(_,quote,url)=>quote+pages[url]);
}
function storage(source){
 return source.replace(/seeya-(passport|diary|play)-/g,'seeya-renewal-$1-')
  .replace(/(['"`])seeya-((?:my-concert|our-stage|clinic|worldcup)-[a-z0-9-]*v\d+(?:-(?:brief|detailed))?)(['"`])/g,'$1seeya-renewal-$2$3');
}
module.exports={links,storage,routes};
