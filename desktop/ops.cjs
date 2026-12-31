'use strict';
/* Operacje na plikach menedżera: lista, kopiowanie, przenoszenie, pakowanie, szukanie, analiza. Bez Electrona, żeby dało się je sprawdzić w próbach. */
const fs=require('node:fs'),fsp=fs.promises,path=require('node:path'),crypto=require('node:crypto');
const win=process.platform==='win32';
const BAD=/[\\/:*?"<>|\x00-\x1f]/,RESERVED=/^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.|$)/i;
const validName=n=>typeof n==='string'&&n.length>0&&n.length<=240&&n!=='.'&&n!=='..'&&!BAD.test(n)&&!/[. ]$/.test(n)&&!(win&&RESERVED.test(n));
const full=p=>{if(typeof p!=='string'||!path.isAbsolute(p)||p.includes('\0'))throw fail('path');return path.normalize(p);};
const fail=(code,file)=>Object.assign(Error(code),{code,file});
const key=p=>win?path.normalize(p).toLowerCase():path.normalize(p);
const same=(a,b)=>key(a)===key(b);
const inside=(child,parent)=>{const r=path.relative(key(parent),key(child));return r===''||!r.startsWith('..')&&!path.isAbsolute(r);};
const lstat=p=>fsp.lstat(p).catch(()=>null);

/** To, co wpisano w pasku ścieżki: cudzysłowy, %APPDATA%, ~, „C:”, ścieżka względna, plik (otwiera się jego folder). */
async function resolve(text,base=''){
 let t=String(text).trim().replace(/"/g,'').trim();if(!t||t.length>4000||t.includes('\0'))throw fail('ENOENT');
 if(win)t=t.replace(/%([^%]+)%/g,(m,n)=>process.env[n]??m);
 if(/^~(?=$|[\\/])/.test(t))t=require('node:os').homedir()+t.slice(1);
 if(win&&/^[a-z]:$/i.test(t))t=t.toUpperCase()+'\\';
 if(!path.isAbsolute(t)){if(!base)throw fail('ENOENT');t=path.join(full(base),t);}
 t=full(t);const s=await fsp.stat(t).catch(e=>{throw fail(['EACCES','EPERM'].includes(e.code)?'access':'ENOENT');});
 if(!s.isDirectory())return {path:path.dirname(t),focus:path.basename(t)};
 const cut=t.replace(/[\\/]+$/,'');return {path:t===path.parse(t).root?t:cut};
}
async function list(dir){
 dir=full(dir);const names=await fsp.readdir(dir,{withFileTypes:true}),out=[];
 for(let i=0;i<names.length;i+=64)await Promise.all(names.slice(i,i+64).map(async e=>{
  const p=path.join(dir,e.name);let s=await lstat(p);const link=e.isSymbolicLink();
  if(link)s=await fsp.stat(p).catch(()=>s);
  const isDir=s?s.isDirectory():e.isDirectory();
  out.push({name:e.name,dir:isDir,size:isDir?-1:s?s.size:-1,time:s?s.mtimeMs:0,link});
 }));
 return out;
}
/* Electron 22 (wydanie dla starszych Windows) nie ma statfs: wolne miejsce podaje wtedy wmic */
const oldFree=dir=>new Promise(ok=>{const d=/^([a-z]:)/i.exec(full(dir));if(!win||!d)return ok(null);require('node:child_process').execFile('wmic.exe',['logicaldisk','where',`DeviceID='${d[1]}'`,'get','FreeSpace,Size','/value'],{windowsHide:true,timeout:8000},(e,out)=>{const n=k=>+(new RegExp(k+'=(\\d+)').exec(String(out||''))||[])[1];ok(!e&&n('Size')?{free:n('FreeSpace'),total:n('Size')}:null);});});
async function free(dir){if(!fsp.statfs)return oldFree(dir);try{const s=await fsp.statfs(full(dir));return {free:s.bavail*s.bsize,total:s.blocks*s.bsize};}catch{return null;}}

async function unique(p){
 const e=path.extname(p),b=p.slice(0,p.length-e.length);let n=2,q=p;
 while(await lstat(q))q=`${b} (${n++})${e}`;return q;
}
/* spis tego, co jest do zrobienia: foldery najpierw, potem pliki */
async function scan(src,job){
 const out=[];
 async function walk(p,rel){
  if(job.stopped)throw fail('stopped');
  const s=await fsp.lstat(p).catch(()=>null);if(!s){job.errors.push({file:p,code:'read'});return;}
  if(s.isSymbolicLink()){job.errors.push({file:p,code:'link'});return;}
  if(s.isDirectory()){out.push({p,rel,dir:true,time:s.mtimeMs});let l=[];try{l=await fsp.readdir(p);}catch{job.errors.push({file:p,code:'read'});}for(const n of l)await walk(path.join(p,n),path.join(rel,n));}
  else if(s.isFile()){out.push({p,rel,dir:false,size:s.size,time:s.mtimeMs,mode:s.mode});job.total+=s.size;job.files++;job.tell();}
 }
 await walk(src,path.basename(src));return out;
}
/* kopiuje do pliku tymczasowego obok celu i dopiero cały podmienia na właściwą nazwę */
async function copyFile(it,dest,job){
 const part=dest+'.paker-'+crypto.randomBytes(3).toString('hex');let a,b;
 try{
  a=await fsp.open(it.p,'r');b=await fsp.open(part,'wx');
  const buf=Buffer.allocUnsafe(Math.max(65536,Math.min(4<<20,it.size||1)));let got=0;
  for(;;){if(job.stopped)throw fail('stopped');const {bytesRead}=await a.read(buf,0,buf.length,null);if(!bytesRead)break;let w=0;while(w<bytesRead)w+=(await b.write(buf,w,bytesRead-w)).bytesWritten;got+=bytesRead;job.done+=bytesRead;job.tell();}
  await b.close();b=null;await a.close();a=null;
  if(got!==it.size)throw fail('changed',it.p);
  await fsp.utimes(part,new Date(),new Date(it.time)).catch(()=>{});if(!win)await fsp.chmod(part,it.mode&0o777).catch(()=>{});
  await fsp.rename(part,dest);
 }catch(e){await a?.close().catch(()=>{});await b?.close().catch(()=>{});await fsp.unlink(part).catch(()=>{});throw e;}
}
const codeOf=e=>e.code==='ENOSPC'?'space':['EACCES','EPERM','EBUSY'].includes(e.code)?'access':e.code||'error';

/** job: {errors,total,done,files,ready,stopped,tell(),ask(info)->'over'|'skip'|'both'|'stop'} */
async function transfer(sources,target,move,job){
 target=full(target);const s=await fsp.stat(target).catch(()=>null);if(!s||!s.isDirectory())throw fail('target');
 const roots=sources.map(full),moved=[],plans=[];
 for(const r of roots){if(inside(target,r)&&(await lstat(r))?.isDirectory())throw fail('into',r);}
 for(const r of roots){
  const to=path.join(target,path.basename(r));
  if(move&&same(r,to))continue;
  /* przeniesienie na tym samym dysku to sama zmiana nazwy */
  if(move&&!await lstat(to)){try{await fsp.rename(r,to);moved.push({from:r,to});job.ready++;job.tell();continue;}catch(e){if(e.code!=='EXDEV'){job.errors.push({file:r,code:codeOf(e)});continue;}}}
  plans.push({r,items:await scan(r,job)});
 }
 const space=await free(target);if(space&&job.total>space.free)throw fail('space');
 for(const {r,items} of plans){
  let base=path.basename(r),clean=true;
  if(!move&&same(r,path.join(target,base)))base=path.basename(await unique(path.join(target,base)));
  const swap=rel=>{const parts=rel.split(path.sep);parts[0]=base;return path.join(target,...parts);};
  const made=[];
  for(const it of items){
   if(job.stopped)throw fail('stopped');
   let to=swap(it.rel);job.name=it.p;
   try{
    const have=await lstat(to);
    if(it.dir){if(have&&!have.isDirectory())throw fail('EEXIST');if(!have)await fsp.mkdir(to);made.push({to,time:it.time});continue;}
    if(have){
     if(have.isDirectory())throw fail('EEXIST');
     const a=await job.ask({from:it.p,to,fromSize:it.size,fromTime:it.time,toSize:have.size,toTime:have.mtimeMs});
     if(a==='stop'){job.stopped=true;throw fail('stopped');}
     if(a==='skip'){clean=false;job.done+=it.size;job.ready++;continue;}
     if(a==='both')to=await unique(to);
    }
    let quick=false;
    if(move){try{await fsp.rename(it.p,to);quick=true;job.done+=it.size;}catch(e){if(e.code!=='EXDEV')throw e;}}
    if(!quick){await copyFile(it,to,job);if(move)await fsp.unlink(it.p);}
    job.ready++;job.tell();
   }catch(e){if(e.code==='stopped')throw e;clean=false;job.errors.push({file:it.p,code:codeOf(e)});if(e.code==='ENOSPC')throw fail('space');}
  }
  for(const m of made.reverse())await fsp.utimes(m.to,new Date(),new Date(m.time)).catch(()=>{});
  if(move)for(const it of items.filter(x=>x.dir).reverse())await fsp.rmdir(it.p).catch(()=>{});
  if(move&&clean)moved.push({from:r,to:path.join(target,base),merged:true});
 }
 return moved.filter(m=>!m.merged);
}
async function rename(from,name){
 from=full(from);if(!validName(name))throw fail('name');const to=path.join(path.dirname(from),name);
 if(same(from,to)?from===to:Boolean(await lstat(to)))throw fail(from===to?'same':'exists');
 await fsp.rename(from,to);return [{from,to}];
}
/** Zmiana wielu nazw: najpierw cały plan jest sprawdzany, potem nazwy przejściowe pozwalają np. zamienić a↔b. */
async function renameMany(dir,pairs){
 dir=full(dir);const names=new Set((await fsp.readdir(dir)).map(key)),from=new Set(pairs.map(p=>key(p.from))),to=new Set();
 for(const p of pairs){if(!names.has(key(p.from))||!validName(p.to))throw fail('name');const k=key(p.to);if(to.has(k)||names.has(k)&&!from.has(k))throw fail('exists');to.add(k);}
 const run=pairs.filter(p=>p.from!==p.to),tmp='.paker-'+crypto.randomBytes(3).toString('hex')+'-',done=[];
 try{for(const [i,p] of run.entries()){await fsp.rename(path.join(dir,p.from),path.join(dir,tmp+i));done.push([tmp+i,p]);}}
 catch(e){for(const [t,p] of done.reverse())await fsp.rename(path.join(dir,t),path.join(dir,p.from)).catch(()=>{});throw fail(codeOf(e));}
 for(const [t,p] of done)await fsp.rename(path.join(dir,t),path.join(dir,p.to));
 return run.map(p=>({from:path.join(dir,p.from),to:path.join(dir,p.to)}));
}
async function undo(moves){let n=0;for(const m of [...moves].reverse())if(await lstat(m.to)&&(!await lstat(m.from)||same(m.from,m.to))){await fsp.rename(m.to,m.from);n++;}return n;}
async function mkdir(dir,name){dir=full(dir);const parts=String(name).split(/[\\/]/).filter(Boolean);if(!parts.length||!parts.every(validName))throw fail('name');const p=path.join(dir,...parts);if(await lstat(p))throw fail('exists');await fsp.mkdir(p,{recursive:true});return parts[0];}
async function mkfile(dir,name){dir=full(dir);if(!validName(name))throw fail('name');await fsp.writeFile(path.join(dir,name),'',{flag:'wx'}).catch(e=>{throw fail(e.code==='EEXIST'?'exists':codeOf(e));});return name;}

const mask=q=>{q=q.trim().toLowerCase();if(!/[*?]/.test(q))return n=>n.toLowerCase().includes(q);const r=RegExp('^('+q.split(/[;|]/).map(x=>x.trim().replace(/[.+^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\?/g,'.')).join('|')+')$');return n=>r.test(n.toLowerCase());};
async function search(dir,{name='',text=''},job,found){
 const ok=mask(name),needle=text?Buffer.from(text.toLowerCase()):null;let n=0;
 async function walk(d){
  let l;try{l=await fsp.readdir(d,{withFileTypes:true});}catch{return;}
  job.name=d;job.tell();
  for(const e of l){
   if(job.stopped||n>=5000)return;const p=path.join(d,e.name);
   if(ok(e.name)&&(!needle||e.isFile()&&await has(p,text))){const s=await lstat(p);if(s){n++;found({path:p,dir:s.isDirectory(),size:s.isDirectory()?-1:s.size,time:s.mtimeMs});}}
   if(e.isDirectory())await walk(p);
  }
 }
 await walk(full(dir));return {count:n,limit:n>=5000};
}
async function has(p,text){const s=await lstat(p);if(!s||s.size>32<<20)return false;try{const b=await fsp.readFile(p),t=text.toLowerCase();return b.toString('utf8').toLowerCase().includes(t)||b.toString('utf16le').toLowerCase().includes(t);}catch{return false;}}

/** Co zajmuje miejsce: podfoldery od największego, największe pliki, powtarzające się pliki. */
async function analyze(dir,job){
 dir=full(dir);const subs=[],files=[];let bytes=0,count=0;
 async function walk(d,sub){let l;try{l=await fsp.readdir(d,{withFileTypes:true});}catch{return;}job.name=d;job.tell();
  for(const e of l){if(job.stopped)return;const p=path.join(d,e.name);if(e.isDirectory())await walk(p,sub);else if(e.isFile()){const s=await lstat(p);if(s){bytes+=s.size;count++;if(sub)sub.size+=s.size;files.push({path:p,size:s.size,time:s.mtimeMs});}}}}
 for(const e of await fsp.readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory()){const s={path:p,size:0};subs.push(s);await walk(p,s);}else if(e.isFile()){const s=await lstat(p);if(s){bytes+=s.size;count++;files.push({path:p,size:s.size,time:s.mtimeMs});}}}
 files.sort((a,b)=>b.size-a.size);subs.sort((a,b)=>b.size-a.size);
 const by=new Map();for(const f of files)if(f.size>=1024){const l=by.get(f.size);if(l)l.push(f);else by.set(f.size,[f]);}
 const same=[];for(const l of by.values()){if(job.stopped||same.length>=200)break;if(l.length<2)continue;const h=new Map();for(const f of l){if(job.stopped)break;try{job.name=f.path;job.tell();const k=await hash(f.path);const g=h.get(k);if(g)g.push(f.path);else h.set(k,[f.path]);}catch{/* nieczytelny */}}for(const g of h.values())if(g.length>1)same.push({size:l[0].size,paths:g});}
 return {bytes,count,subs:subs.slice(0,50),files:files.slice(0,50),same,stopped:job.stopped};
}
function hash(p){return new Promise((ok,no)=>{const h=crypto.createHash('sha256');fs.createReadStream(p).on('data',d=>h.update(d)).on('end',()=>ok(h.digest('hex'))).on('error',no);});}
async function sizeOf(paths,job){let bytes=0,files=0,dirs=0;async function walk(p){if(job.stopped)return;const s=await lstat(p);if(!s||s.isSymbolicLink())return;if(s.isDirectory()){dirs++;let l=[];try{l=await fsp.readdir(p);}catch{/* brak dostępu */}for(const n of l)await walk(path.join(p,n));}else{files++;bytes+=s.size;}}for(const p of paths)await walk(full(p));return {bytes,files,dirs};}

async function pack(sources,zip,job){
 const yazl=require('yazl');zip=full(zip);if(await lstat(zip))throw fail('exists');
 const items=[];for(const s of sources.map(full))items.push(...await scan(s,job));
 const part=zip+'.paker-part',z=new yazl.ZipFile(),out=fs.createWriteStream(part,{flags:'wx'});
 try{
  await new Promise((ok,no)=>{
   out.on('close',ok);out.on('error',no);z.on('error',no);z.outputStream.on('error',no);
   for(const it of items){const n=it.rel.split(path.sep).join('/');if(it.dir)z.addEmptyDirectory(n,{mtime:new Date(it.time)});else z.addReadStreamLazy(n,{mtime:new Date(it.time),size:it.size},cb=>{if(job.stopped)return cb(fail('stopped'));job.name=it.p;const r=fs.createReadStream(it.p);r.on('data',d=>{job.done+=d.length;job.tell();if(job.stopped)r.destroy(fail('stopped'));});r.on('end',()=>job.ready++);cb(null,r);});}
   z.end();z.outputStream.pipe(out);
  });
  await fsp.rename(part,zip);
 }catch(e){out.destroy();await new Promise(r=>setTimeout(r,50));await fsp.unlink(part).catch(()=>{});throw e.code?e:fail('error');}
 return zip;
}
async function unzip(file,target,job){
 const yauzl=require('yauzl');file=full(file);target=full(target);await fsp.mkdir(target,{recursive:true});
 const z=await new Promise((ok,no)=>yauzl.open(file,{lazyEntries:true,autoClose:true},(e,r)=>e?no(fail('archive')):ok(r)));job.total=(await fsp.stat(file)).size;
 await new Promise((ok,no)=>{
  z.on('error',()=>no(fail('archive')));z.on('end',ok);
  z.on('entry',e=>{(async()=>{
   if(job.stopped)throw fail('stopped');if(e.generalPurposeBitFlag&1)throw fail('password');
   const parts=e.fileName.split(/[\\/]/).filter(Boolean).map(n=>n.replace(/[:*?"<>|\x00-\x1f]/g,'_').replace(/[. ]+$/,'_'));if(parts.some(p=>p==='..'||p==='_'&&/^\.\.$/.test(p)))throw fail('archive');
   if(!parts.length){z.readEntry();return;}const to=path.join(target,...parts);if(!inside(to,target))throw fail('archive');
   if(/[\\/]$/.test(e.fileName)){await fsp.mkdir(to,{recursive:true});z.readEntry();return;}
   await fsp.mkdir(path.dirname(to),{recursive:true});job.name=e.fileName;job.done+=e.compressedSize;job.ready++;job.tell();
   const dest=await lstat(to)?await unique(to):to;
   const r=await new Promise((a,b)=>z.openReadStream(e,(x,s)=>x?b(fail('archive')):a(s)));
   await new Promise((a,b)=>{const w=fs.createWriteStream(dest,{flags:'wx'});r.on('error',()=>{w.destroy();b(fail('archive'));});w.on('error',b);w.on('close',a);r.pipe(w);});
   await fsp.utimes(dest,new Date(),e.getLastModDate()).catch(()=>{});z.readEntry();
  })().catch(x=>{z.close();no(x);});});
  z.readEntry();
 });
 return target;
}
/* pozostałe archiwa rozpakowuje tar wbudowany w Windows 10/11 (libarchive) */
async function untar(file,target){
 const {execFile}=require('node:child_process');await fsp.mkdir(full(target),{recursive:true});
 const exe=win?path.join(process.env.SystemRoot||'C:\\Windows','System32','tar.exe'):'tar';
 await new Promise((ok,no)=>execFile(exe,['-xf',full(file),'-C',full(target)],{windowsHide:true},e=>e?no(fail('archive')):ok()));return target;
}
async function extract(file,target,job){target=await lstat(target)?await unique(full(target)):full(target);try{return /\.(zip|jar|apk|docx|xlsx|pptx|epub)$/i.test(file)?await unzip(file,target,job):await untar(file,target);}catch(e){await fsp.rmdir(target).catch(()=>{});throw e;}}

const IMG={png:'png',jpg:'jpeg',jpeg:'jpeg',gif:'gif',webp:'webp',bmp:'bmp',svg:'svg+xml',ico:'x-icon',avif:'avif'};
async function view(p){
 p=full(p);const s=await fsp.stat(p),x=path.extname(p).slice(1).toLowerCase();
 if(s.isDirectory())return {kind:'none'};
 if(IMG[x])return s.size<=60<<20?{kind:'image',data:'data:image/'+IMG[x]+';base64,'+(await fsp.readFile(p)).toString('base64')}:{kind:'none'};
 const h=await fsp.open(p,'r');try{
  const b=Buffer.alloc(Math.min(s.size,2<<20));await h.read(b,0,b.length,0);
  let t;if(b[0]===0xff&&b[1]===0xfe)t=b.toString('utf16le').slice(1);
  else{if(b.subarray(0,4096).includes(0))return {kind:'none'};try{t=new TextDecoder('utf-8',{fatal:s.size<=b.length}).decode(b);}catch{t=new TextDecoder('windows-1250').decode(b);}}
  return {kind:'text',text:t,cut:s.size>b.length};
 }finally{await h.close();}
}
module.exports={list,resolve,free,transfer,rename,renameMany,undo,mkdir,mkfile,search,analyze,sizeOf,pack,extract,view,validName,full,same,inside,codeOf};
