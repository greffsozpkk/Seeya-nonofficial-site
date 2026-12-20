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
 // Static record pages only exist on the public site. In previews, open the archive detail dialog.
 source=source.replace(/href="\/archive\/record\/([^/"?#]+)\/"/g,'href="/archive/?record=$1"');
 return source.replace(/(["'`])\/(?:passport\/test|diary|archive|map|calendar|music|radio|about|game\/test|game|fan-letters)\//g,(match,quote,offset)=>{
  // Read-only data endpoints are shared; only page navigation enters the preview.
  const tail=source.slice(offset+match.length);
  if(/^[^"'`\r\n]*\.json(?:[?#][^"'`\r\n]*)?["'`]/.test(tail))return match;
  return quote+routes[match.slice(1)];
 })
  .replace(/(["'`])(\/(?:guide\/dictionary|guide|news|history|members|gallery\/fans|gallery|today)\/)(?=["'`])/g,(_,quote,url)=>quote+pages[url]);
}
// Preview changes presentation/routes only. Use the public storage namespace as-is.
// Never copy old renewal test records into a visitor's existing public diary/game.
function storage(source){return source;}

module.exports={links,storage,routes};
