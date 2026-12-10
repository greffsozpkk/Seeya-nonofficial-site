'use strict';
const assert=require('node:assert/strict'),{plan}=require('./prepare-pages-assets');
const file=(name,n,ext='js')=>`assets/${name}.${String(n).padStart(12,'0')}.${ext}`;
const app=file('site',4),old=file('site',3),older=file('site',2),ancient=file('site',1),child=file('chunk',5),font=file('font',6,'woff2'),preview=file('preview',7),stable='assets/renewal/client.js';
const fixture={
 'index.html':`<script src="/${app}?v=1"></script><script src="/${stable}"></script>`,
 'diary/sw.js':`const FILES=['/${font}'];`,
 'home/test/index.html':`<script src="/${preview}"></script>`,
 'six-the-musical/index.html':'<img src="photos/aragon_1.jpg">',
 'six-the-musical/photos/aragon_1.jpg':'photo',
 'src/old-list.json':JSON.stringify([ancient]),
 [app]:`import('/${child}')`,[child]:'', [old]:`import('/${child}')`,[older]:'',[ancient]:'', [font]:'font',[preview]:'',
 [stable]:`fetch('/${child}')`,'images/original.png':'image'
};
const run=config=>plan(Object.keys(fixture),p=>fixture[p],config);
const result=run({title:'Preserved setting',exclude:['private-notes'],seeya_asset_retention:{history:[[old],[older],[ancient]]}});
assert.deepEqual(result.excluded,[ancient]);
for(const p of [app,child,font,preview,old,older])assert(result.kept.includes(p),p);
assert.equal(result.config.title,'Preserved setting');assert(result.config.exclude.includes('private-notes'));
assert(!result.config.exclude.includes(stable));assert(!result.config.exclude.includes('six-the-musical/index.html'));
assert.deepEqual(run(result.config).config,result.config,'Repeated builds must not consume retention slots');
fixture['index.html']=`<script src="/${ancient}"></script>`;
const rollback=run(result.config);assert(rollback.kept.includes(ancient),'Rollback must restore an excluded active asset');
assert(!rollback.config.exclude.includes(ancient));assert(rollback.excluded.includes(older),'Only two prior distinct builds retained');
console.log('PASS Pages assets: live/preview/offline/transitive dependencies, prior-build compatibility, rollback, idempotence and unrelated files preserved.');
