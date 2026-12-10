'use strict';
// Keep files in Git; exclude obsolete content-addressed bundles only from Pages.
// JSON is valid YAML. This generated _config.yml needs no custom Jekyll plugin.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const isVersioned=p=>/^(?:assets\/|renewal\/test\/assets\/)[\w/-]+\.[a-f0-9]{12}\.(?:js|css|png|woff2?)$/.test(p);
const isDevelopment=p=>/^(?:src|scripts|integrations|validation|docs|output|outputs|node_modules|\.git|\.github)\//.test(p);
const textFile=p=>/\.(?:html|js|css|json|webmanifest|svg)$/.test(p);
const defaults=['.sass-cache','.jekyll-cache','gemfiles','Gemfile','Gemfile.lock','node_modules','vendor/bundle','vendor/cache','vendor/gems','vendor/ruby'];
const sorted=values=>[...new Set(values)].sort();
function plan(files,read,config={}){
 const candidates=new Set(files.filter(isVersioned)),byName=new Map();
 for(const p of candidates){const name=path.posix.basename(p);if(!byName.has(name))byName.set(name,[]);byName.get(name).push(p);}
 const references=text=>{
  const found=new Set();
  // A bounded token avoids quadratic matching on embedded base64 images.
  for(const m of text.matchAll(/(?<![\w-])[A-Za-z][\w-]{0,100}\.[a-f0-9]{12}\.(?:js|css|png|woff2?)/g))
   for(const p of byName.get(m[0])||[])found.add(p);
  return found;
 };
 const current=new Set(),queue=[];
 const add=paths=>{for(const p of paths)if(!current.has(p)){current.add(p);queue.push(p);}};
 for(const p of files){
  if(p==='_config.yml'||isDevelopment(p)||candidates.has(p)||!textFile(p))continue;
  add(references(read(p)));
 }
 while(queue.length){const p=queue.pop();if(textFile(p))add(references(read(p)));}
 const snapshot=sorted(current);
 const oldHistory=config.seeya_asset_retention?.history||[];
 const history=[snapshot];
 for(const old of oldHistory){
  const entry=sorted(old.filter(p=>candidates.has(p)));
  if(entry.length&&!history.some(h=>JSON.stringify(h)===JSON.stringify(entry)))history.push(entry);
  if(history.length===3)break;
 }
 const kept=new Set(history.flat().flatMap(p=>byName.get(path.posix.basename(p))||[p])),retentionQueue=[...kept];
 // Old cached pages can refer to dependencies of a retained prior bundle.
 while(retentionQueue.length){const p=retentionQueue.pop();if(!textFile(p))continue;
  for(const dep of references(read(p)))if(!kept.has(dep)){kept.add(dep);retentionQueue.push(dep);}
 }
 const excluded=sorted([...candidates].filter(p=>!kept.has(p)));
 const manual=(config.exclude||[]).filter(p=>!isVersioned(p));
 return {config:{...config,exclude:sorted([...defaults,...manual,...excluded]),seeya_asset_retention:{version:1,previousBuilds:2,history}},current:snapshot,kept:sorted(kept),excluded};
}
function inventory(base){
 const names=new Set(execFileSync('git',['ls-files','-z'],{cwd:base,encoding:'utf8'}).split('\0').filter(Boolean));
 const manifest=JSON.parse(fs.readFileSync(path.join(base,'build-manifest.json'),'utf8'));
 for(const p of [...manifest.files,...manifest.assets,...(manifest.auxiliary||[])])names.add(p);
 const generatedNames=new Set(manifest.assets.map(p=>path.posix.basename(p)));
 // Include new manifest assets and their preview copies before CI stages them.
 // Untracked old bundles belong to other local work, not the deployed inventory.
 function walk(dir){if(!fs.existsSync(path.join(base,dir)))return;for(const e of fs.readdirSync(path.join(base,dir),{withFileTypes:true})){const p=dir+'/'+e.name;if(e.isDirectory())walk(p);else if(e.isFile()&&(!isVersioned(p)||generatedNames.has(e.name)))names.add(p);}}
 walk('assets');walk('renewal/test');names.add('home/test/index.html');
 return sorted([...names].filter(p=>fs.existsSync(path.join(base,p))&&fs.statSync(path.join(base,p)).isFile()));
}
function prepare({check=false,base=root}={}){
 const target=path.join(base,'_config.yml');
 const original=fs.existsSync(target)?fs.readFileSync(target,'utf8'):'';
 const config=original?JSON.parse(original):{};
 const files=inventory(base),read=p=>fs.readFileSync(path.join(base,p),'utf8');
 const result=plan(files,read,config),serialized=JSON.stringify(result.config,null,2)+'\n';
 const bytes=p=>fs.statSync(path.join(base,p)).size;
 const excludedBytes=result.excluded.reduce((n,p)=>n+bytes(p),0);
 const projected=files.reduce((n,p)=>n+bytes(p),0)-excludedBytes;
 if(projected>950*1024*1024)throw Error('Pages payload exceeds the 950 MiB safety budget; review assets before publishing.');
 if(check){if(original!==serialized)throw Error('Pages asset exclusions are stale; run node scripts/prepare-pages-assets.js.');}
 else if(original!==serialized)fs.writeFileSync(target,serialized);
 console.log(`Pages assets: ${result.excluded.length} old files excluded (${(excludedBytes/1024**2).toFixed(1)} MiB); ${result.current.length} current + ${result.kept.length-result.current.length} compatibility files kept; projected payload ${(projected/1024**2).toFixed(1)} MiB.`);
 return result;
}
if(require.main===module)prepare({check:process.argv.includes('--check')});
module.exports={plan,prepare,isVersioned,inventory};
