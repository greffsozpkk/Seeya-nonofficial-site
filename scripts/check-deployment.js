'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'build-manifest.json'),'utf8'));
const publicOutputs=['og/home.jpg','og/today/20261215.png','og/record/sample.jpg','archive/record/sample/index.html','assets/renewal/today-share.js',...manifest.files,...manifest.assets,...manifest.auxiliary,'build-manifest.json','_config.yml'];
// Stage actual generated paths in an isolated Git index using each workflow's command.
// A locally successful build does not prove newly generated files will be deployed.
for(const name of fs.readdirSync(path.join(root,'.github/workflows'))){
 const source=fs.readFileSync(path.join(root,'.github/workflows',name),'utf8');
 if(!source.includes('node build.js'))continue;
 const previewFiles=dir=>fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(e=>e.isDirectory()?previewFiles(dir+'/'+e.name):[dir+'/'+e.name]);
 const outputs=[...publicOutputs,...(source.includes('node scripts/check-archive-links.js')?['data/archive-link-checks.json']:[]),...(source.includes('node scripts/build-renewal.js')?['home/test/index.html',...previewFiles('renewal/test'),'recap/2026/index.html','recap/2026/monthly/index.html','recap/2026/year.json',...previewFiles('recap/2026/media')]:[])];
 if(source.includes('node scripts/build-renewal.js'))outputs.push('recap/2026/my-test/song-stats.json');
 if(source.includes('node scripts/recap-views.js'))outputs.push('src/recap/youtube.json');
 const lines=[...source.matchAll(/^\s+git add (.+)$/gm)];
 assert(lines.length,name+' must save generated outputs');
 const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'seeya-deploy-'));
 try{
  for(const file of new Set([...outputs,'data/archive.json','data/archive-update-log.json','data/news.json','data/visitors.json'])){
   const dest=path.join(scratch,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,'fixture\n');
  }
  const {GIT_DIR,GIT_WORK_TREE,GIT_INDEX_FILE,...env}=process.env;
  const git=args=>execFileSync('git',args,{cwd:scratch,env,encoding:'utf8',stdio:['ignore','pipe','pipe']});
  git(['init','--quiet']);
  for(const line of lines){const args=line[1].trim().match(/'[^']*'|"[^"]*"|\S+/g).map(x=>x.replace(/^(['"])(.*)\1$/,'$2'));git(['add','--',...args]);}
  const staged=new Set(git(['diff','--cached','--name-only','-z']).split('\0'));
  assert.deepEqual(outputs.filter(f=>!staged.has(f)),[],name+' is missing generated deployment files');
 }finally{
  assert.equal(path.dirname(path.resolve(scratch)),path.resolve(os.tmpdir()));
  assert(path.basename(scratch).startsWith('seeya-deploy-'));
  fs.rmSync(scratch,{recursive:true,force:true});
 }
}
console.log('PASS deployment: all generated pages, assets and auxiliary JSON are staged by build workflows.');
