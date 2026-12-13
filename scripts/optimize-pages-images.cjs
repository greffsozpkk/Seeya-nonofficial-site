'use strict';
// Optional maintenance command, not a Pages build dependency. Requires sharp.
// node scripts/optimize-pages-images.cjs [--write]
const sharp=require('sharp'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
process.chdir(path.resolve(__dirname,'..'));
const write=process.argv.includes('--write');
const index='scripts/pages-image-sources.json';
const aliases=require('../src/data/our-stage-optimized-images.json');
const prefix='images/game/our-stage/';
const tracked=execFileSync('git',['ls-files','-z','--','images'],{encoding:'utf8'}).split('\0').filter(Boolean);
const archived=require('./pages-image-sources.json').archived;
const originals={},stats={checked:0,compressed:0,saved:0};
const hash=data=>createHash('sha256').update(data).digest('hex');
async function rgba(bytes){
 const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 // Ignore only hidden RGB under fully transparent pixels. Preserve every alpha value.
 for(let i=3;i<data.length;i+=4)if(!data[i])data[i-3]=data[i-2]=data[i-1]=0;
 return {data,width:info.width,height:info.height};
}
function same(a,b){
 return a.width===b.width&&a.height===b.height&&a.data.equals(b.data);
}
async function optimize(file){
 const bytes=fs.readFileSync(file);
 const target=aliases['/'+file]?.slice(1);
 if(target){
  if(!tracked.includes(target))throw Error('Missing WebP '+target);
  const webp=fs.readFileSync(target);
  if(!same(await rgba(bytes),await rgba(webp)))throw Error('WebP is different '+file);
  originals[file.slice(prefix.length)]=[hash(bytes),hash(webp)];
  stats.checked++;return;
 }
 if((file.startsWith(prefix)&&archived.includes(file.slice(prefix.length)))||bytes.length<150000||file.startsWith('images/app/'))return;
 const meta=await sharp(bytes).metadata();
 if(meta.hasProfile||meta.isPalette||meta.pages||meta.exif||meta.xmp||meta.depth!=='uchar'||meta.space!=='srgb')return;
 const before=await rgba(bytes),{width,height}=before;
 const out=await sharp(before.data,{raw:{width,height,channels:4}})
  .png({compressionLevel:9,adaptiveFiltering:true}).toBuffer();
 if(out.length>=bytes.length*.98)return;
 if(!same(before,await rgba(out)))throw Error('PNG verification failed '+file);
 if(write){
  if(!fs.readFileSync(file).equals(bytes))throw Error('Modified during encoding '+file);
  fs.writeFileSync(file,out);
 }
 stats.saved+=bytes.length-out.length;stats.compressed++;
}
async function main(){
 const queue=tracked.filter(p=>p.endsWith('.png'));
 sharp.concurrency(1);
 await Promise.all(Array.from({length:4},async()=>{while(queue.length)await optimize(queue.shift());}));
 const verified=Object.fromEntries(Object.keys(originals).sort().map(name=>[name,originals[name]]));
 if(write)fs.writeFileSync(index,JSON.stringify({archived,verified},null,2)+'\n');
 console.log(write?'Updated':'Dry run',stats);
}
main().catch(e=>{console.error(e);process.exitCode=1;});
