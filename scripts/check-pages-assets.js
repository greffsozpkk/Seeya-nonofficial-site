'use strict';
const assert=require('node:assert/strict'),{plan,inventory}=require('./prepare-pages-assets');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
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
// A source image must come back if a published route needs it, its
// replacement disappears, or either image has changed since pixel verification.
const {imageExclusions}=require('./prepare-pages-assets');
const prefix='images/game/our-stage/',png=prefix+'head.png',webp=prefix+'head.webp',legacy=prefix+'legacy.png';
const hash=v=>require('node:crypto').createHash('sha256').update(v).digest('hex');
const sources={archived:['legacy.png'],verified:{'head.png':[hash('source'),hash('derived')]}};
const demoImages={[png]:'source',[webp]:'derived',[legacy]:'old','index.html':'<img src="/'+webp+'">'};
const omitted=()=>imageExclusions(Object.keys(demoImages),p=>demoImages[p],p=>demoImages[p],sources);
assert.deepEqual(omitted(),[png,legacy]);
demoImages['index.html']='<img src="/'+png+'"><img src="/'+legacy+'">';
assert.deepEqual(omitted(),[]);
demoImages['index.html']='';demoImages[webp]='different';
assert.deepEqual(omitted(),[legacy]);
delete demoImages[webp];assert.deepEqual(omitted(),[legacy]);
demoImages[webp]='derived';demoImages[png]='newer';
assert.deepEqual(omitted(),[legacy]);
const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'seeya-asset-inventory-'));
try{
 const write=(p,s)=>{fs.mkdirSync(path.dirname(path.join(scratch,p)),{recursive:true});fs.writeFileSync(path.join(scratch,p),s);};
 const git=args=>execFileSync('git',args,{cwd:scratch,stdio:'pipe'});
 git(['init','--quiet']);write(ancient,'tracked old file');git(['add','--',ancient]);
 write(old,'untracked work from another task');write(app,'new generated file');
 const copy='renewal/test/'+app;write(copy,'new preview copy');
 write('build-manifest.json',JSON.stringify({files:[],assets:[app],auxiliary:[]}));
 const files=inventory(scratch);
 assert(files.includes(ancient));assert(files.includes(app));assert(files.includes(copy));
 assert(!files.includes(old),'Untracked old bundles must not change the deployed exclusion configuration');
}finally{
 assert.equal(path.dirname(path.resolve(scratch)),path.resolve(os.tmpdir()));
 assert(path.basename(scratch).startsWith('seeya-asset-inventory-'));
 fs.rmSync(scratch,{recursive:true,force:true});
}
console.log('PASS Pages assets: live/preview/offline/transitive dependencies, prior-build compatibility, rollback, idempotence and unrelated files preserved.');
