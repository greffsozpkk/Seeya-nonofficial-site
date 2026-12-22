const fs=require('node:fs'),path=require('node:path');
const run=require('./share/chrome');
const editorial=require('../recap/2026/months.json');
const dir='recap/2026/media';
const cardImages=['/images/gallery/2026-first-again-cover.webp',...editorial.members.map(m=>m.image)];
const tasks=cardImages.map(image=>({
 image,out:dir+'/'+path.parse(image).name+'.webp'
}));
for(const release of editorial.releases){
 if(release.coverSource)tasks.push({image:release.coverSource,out:dir+'/'+release.cover+'.webp',width:120});
}
tasks.push(
 {image:'/images/gallery/2026-first-again-group-room.jpg',title:'2026 씨야 리캡',subtitle:'데뷔 20주년, 다시 모인 씨야의 한 해',out:dir+'/recap.jpg'},
 {image:'/images/gallery/2026-still-here-still-us.jpg',title:'월별 리캡',subtitle:'1월부터 12월까지, 그달의 주요 영상과 스틸컷을 모았어요.',out:dir+'/monthly.jpg'}
);
fs.mkdirSync(dir,{recursive:true});
run(tasks.filter(t=>!fs.existsSync(t.out)||fs.statSync(t.out).size===0||process.argv.includes('--refresh')),
 ({out},bytes)=>fs.writeFileSync(out,bytes),require.resolve('../src/recap/render-media.js'));