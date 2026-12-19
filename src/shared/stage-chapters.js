'use strict';
// Timestamps belong to a specific recording. Never reuse them for another camera.
function chaptersFor(source) {
 if (!Array.isArray(source?.chapters) || !/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(source.url)) return [];
 const pad = n => String(n).padStart(2, '0');
 return source.chapters.filter(c => c?.title && Number.isSafeInteger(c.start) && c.start >= 0)
  .map(({title,start}) => ({title, time:pad(Math.floor(start/60))+':'+pad(start%60), url:source.url+'&t='+start+'s'}));
}
module.exports={chaptersFor};
