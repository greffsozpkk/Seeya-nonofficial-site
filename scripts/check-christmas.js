'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),T=require('../src/shared/christmas-tree');
const songs=T.catalog();assert(songs.length>60);assert.equal(new Set(songs.map(s=>s.id)).size,songs.length);
const Art=require('../src/client/christmas-art');
const entry={id:'local-test',songId:songs[0].id,message:'따뜻한 겨울 보내요.',nickname:'테스트',shape:'star',color:'gold',createdAt:'2026-11-27T00:00:00Z'};
assert(T.validate(entry,songs));assert(T.validate({...entry,message:'🎄'.repeat(80)},songs));assert(!T.validate({...entry,message:'🎄'.repeat(81)},songs));
const plainEntry={...entry};delete plainEntry.shape;delete plainEntry.color;
assert(T.validate(plainEntry,songs),'New lyric entries do not require decorations');
assert.deepEqual(Art.model([plainEntry]),Art.model([entry]),'Legacy decoration settings cannot change letter layout');
for(const bad of [{message:' '},{id:'<script>'},{songId:'missing'},{color:'url(x)'},{shape:'constructor'},{createdAt:'invalid'}])assert(!T.validate({...entry,...bad},songs));
const full=Array.from({length:100},(_,i)=>({...entry,id:'entry-'+i}));
assert.equal(T.playlist(full,songs)[0].count,100);assert.equal(T.playlist([],songs).length,0);
const custom={...plainEntry,...T.songFields('  겨울 & 봄  ',songs,entry.songId)};
delete custom.songId;
assert(T.validate(custom,songs));
assert.deepEqual(T.songFor(custom,songs),{title:'겨울 & 봄',artist:''});
assert(!T.validate({...custom,songTitle:'   '},songs));
assert(!T.validate({...custom,songTitle:'가'.repeat(81)},songs));
assert.equal(T.playlist([entry,custom,{...custom,songTitle:'겨울  & 봄'}],songs)[0].count,2);
const versions=[{id:'group',title:'동명곡'},{id:'solo',title:'동명곡'}];
assert.deepEqual(T.songFields('동명곡',versions),{songTitle:'동명곡'});
assert.deepEqual(T.songFields('동명곡',versions,'solo'),{songId:'solo'});
assert.deepEqual(T.songFields('동명곡 수정',versions,'solo'),{songTitle:'동명곡 수정'});
assert.deepEqual(T.songFields('동명곡',versions.slice(0,1)),{songId:'group'});
const cone=Art.model(full);assert.equal(cone.points.length,100);assert.equal(new Set(cone.glyphs.map(g=>g.id)).size,100,'Every message must be part of the rotating tree');
assert.deepEqual(Art.model(full),cone,'The same messages retain their layout');
for(const point of cone.points){const front=Art.project(point.t,point.r,0),back=Art.project(point.t,point.r,Math.PI);assert(front.front>back.front);assert(front.scale>back.scale);assert(front.y>=200&&front.y<900);}
assert.notEqual(Art.project(.5,150,0).x,Art.project(.5,150,Math.PI/2).x,'Rotation changes projected positions');
assert.equal(Art.starFacets(0).length,10);
assert.notDeepEqual(Art.starFacets(0),Art.starFacets(Math.PI/2));
for(let i=0;i<72;i++){
 const facets=Art.starFacets(i*Math.PI/36);
 const xs=facets.flatMap(f=>[f.a.x,f.b.x,f.center.x]);
 assert(Math.max(...xs)-Math.min(...xs)>=45,'The topper stays visible even edge-on');
 assert(facets.every(f=>Number.isFinite(f.light)&&157+Math.max(f.a.y,f.b.y)<200));
}
assert.equal(Art.model([]).points.length,0,'An empty preview must not invent participants');
assert.equal(Art.model([]).glyphs.length,0,'An empty tree must have no filler text');
const shortEntry={...entry,message:'씨야 좋아요 🎄'};
const shortTree=Art.model([shortEntry]);
assert.deepEqual(shortTree.glyphs.map(g=>g.ch),['씨','야','좋','아','요','🎄'],'Draw each submitted character once');
const grown=Art.model([shortEntry,{...entry,id:'second',message:'함께해요'}]);
assert.deepEqual(grown.glyphs.slice(0,shortTree.glyphs.length),shortTree.glyphs,'New messages fill new positions without stretching existing letters');
assert.equal(grown.glyphs.length,10);
assert.deepEqual(Art.messageChars('👨‍👩‍👧‍👦  e\u0301'),['👨‍👩‍👧‍👦','e\u0301'],'Keep composed characters together');
const lines=full.slice(0,15).map(e=>({...e,message:'가나다 라마'.repeat(6)}));
const complete=Art.model(lines),extra=Art.model([...lines,{...entry,message:'봄'}]);
assert.equal(complete.glyphs.length,450);
assert(complete.glyphs[0].t<.05&&complete.glyphs.at(-1).t>.999);
assert.match(Art.countLabel(15,449),/완성까지 1자/);
assert.match(Art.countLabel(15,450),/트리 완성.*450자/);
assert.match(Art.countLabel(16,extra.glyphs.length),/트리 완성.*451자/);
assert.deepEqual(extra.glyphs.slice(0,450),complete.glyphs);
const many=Art.model(Array.from({length:130},(_,i)=>({...entry,id:'many-'+i,message:'가'.repeat(80)})));
assert.equal(many.glyphs.length,10400);
assert.equal(many.points.length,130);
assert(many.glyphs.every(g=>g.t>0&&g.t<1));
assert.equal(new Set(many.glyphs.map(g=>g.t+','+g.a)).size,10400);
const Portrait=require('../src/client/christmas-portrait');
// Count actual drawing calls without browser storage or real user data.
const surfaces=[];
global.document={createElement(){const painted=[];const ctx={fillText(ch){painted.push(ch);},strokeText(){},drawImage(){},fillRect(){},clearRect(){},putImageData(){},getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4)};}};const canvas={painted,getContext(){return ctx;}};surfaces.push(canvas);return canvas;}};
const almost=Art.model([...lines.slice(0,-1),{...entry,message:'가'.repeat(29)+'   '}]);
assert.equal(almost.glyphs.length,449);
const photo={};
for(const tree of [Art.model([]),shortTree,almost,complete,extra,many]){
 surfaces.length=0;const picture=Portrait.prepare(photo,tree);
 const unlocked=tree.glyphs.length>=450;
 assert.equal(tree.complete,unlocked);
 assert.equal(!!picture.clear,unlocked,'Only a completed tree prepares the original overlay');
 assert.equal(picture.nodes.some(n=>n.focus>.9),unlocked,'Stronger facial detail starts at completion');
 if(tree===complete){
  assert(picture.nodes.filter(n=>n.focus>.25).every(n=>n.strokeScale===1),'Keep the previous facial contours');
  assert(picture.nodes.some(n=>n.focus<.01&&n.strokeScale<.5),'Reduce the extra outline in deep shadows');
 }
 const frames=[],labels=[];
 const ctx={save(){},restore(){},fillRect(){},drawImage(image){frames.push(image);},fillText(text){labels.push(text);}};
 Portrait.render({getContext:()=>ctx},picture,tree,{photoHint:true,exporting:true});
 assert.deepEqual(frames,[unlocked?picture.clear:picture.letters]);
 assert(labels.at(-1).startsWith(unlocked?'사진 + 글자':'글자만'));
 assert.equal(picture.nodes.length,tree.glyphs.length,'The transition must not clone letters');
 assert.deepEqual(picture.letters.painted,tree.glyphs.map(g=>g.ch),'Portrait also draws each real letter once');
 if(tree===complete)assert.equal(picture.layout.slots,450);
 assert(picture.nodes.every(n=>n.x>Portrait.RECT.x&&n.x<Portrait.RECT.x+Portrait.RECT.w&&n.y>Portrait.RECT.y&&n.y<Portrait.RECT.y+Portrait.RECT.h));
 assert.equal(new Set(picture.nodes.map(n=>n.x+','+n.y)).size,tree.glyphs.length,'Every photo glyph has its own position');
 const anchors=Portrait.points(tree,0,1,picture.layout);
 for(const p of anchors)assert.equal(Portrait.entryAt(picture,p.x,p.y),p.id);
 for(const [i,n] of picture.nodes.entries()){
  assert.equal(Portrait.entryAt(picture,n.x,n.y),n.id);
  const prev=picture.nodes[i-1];
  if(!prev)continue;
  assert(n.y>prev.y||n.y===prev.y&&n.x>prev.x,'Read the lyrics left to right, top to bottom');
  if(n.id===prev.id&&n.y===prev.y)assert(Math.abs(n.x-prev.x-Portrait.RECT.w/picture.layout.cols)<1e-6);
 }
 assert.equal(Portrait.entryAt(picture,0,0),null);
 if(tree===shortTree)assert.equal(Portrait.entryAt(picture,Portrait.RECT.x+1,Portrait.RECT.y+1),null);
}
const separate=Portrait.prepare({},grown);
assert(separate.nodes[shortTree.glyphs.length].y>separate.nodes[0].y,'Separate short lyrics on different rows');
delete global.document;
const start={x:120,y:300},end={x:700,y:800};
assert.deepEqual(Portrait.transitionPoint(start,end,0,5),start);
const finish=Portrait.transitionPoint(start,end,1,5);assert(Math.abs(finish.x-end.x)<1e-8&&Math.abs(finish.y-end.y)<1e-8);
for(const progress of [0,.25,.5,.75,1])assert(Portrait.points(cone,.7,progress).every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
assert.equal(new Set(Portrait.points(cone,0,1).map(p=>p.x.toFixed(5)+','+p.y.toFixed(5))).size,100,'Portrait ornaments have distinct resting positions');
assert(fs.existsSync(path.resolve(__dirname,'../images/christmas/seeya-christmas-original.png')));
assert.equal(T.daysUntilChristmas(new Date('2026-12-24T14:59:59Z')),1);assert.equal(T.daysUntilChristmas(new Date('2026-12-24T15:00:00Z')),0);
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read('game/christmas/index.html');
assert(!html.includes('noindex')&&!html.includes('>테스트<'));
assert(html.includes('rel="canonical" href="https://seeya-fanpage.com/game/christmas/"'));
assert(html.includes('class="sa-root"'),'Use the current renewal shell');
assert(html.includes('트리가 될 가사')&&html.includes('트리에 쌓기'));
assert(!html.includes('id="ctShapes"')&&!html.includes('id="ctColors"')&&!html.includes('id="ctDemo"'),'No decoration or synthetic lyric controls');
assert(html.includes('id="renewal-menu"')&&html.includes('data-font-toggle'),'Shared menu and text size are available');
assert(!html.includes('/renewal/test/'),'Navigation must use public destinations');
for(const page of ['index.html','game/index.html','sitemap.xml'])assert(read(page).includes('/game/christmas/'),page);
for(const ext of ['js','css']){
 const asset='assets/renewal/christmas-tree.'+ext;
 assert(html.includes('/'+asset+'?v=')&&read(asset).length>100);
}
const endpoint=require('../src/data/christmas-connection.json').endpoint;
assert(endpoint.startsWith('https://script.google.com/macros/s/')&&read('assets/renewal/christmas-tree.js').includes(endpoint));
console.log(`Christmas tree: ${songs.length} unique songs, 450-letter goal, 10,400 cumulative letters, portrait, playlist, KST date, public route OK.`);

assert(Math.abs(Portrait.RECT.w/Portrait.RECT.h-767/562)<1e-10,'Keep the source aspect ratio');
assert(Portrait.faceWeight(.52,.16)>.99);
assert(Portrait.faceWeight(.05,.95)<.01);
