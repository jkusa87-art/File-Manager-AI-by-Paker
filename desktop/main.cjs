'use strict';
const {app,BrowserWindow,ipcMain,Menu,shell,nativeImage,screen}=require('electron');
require('./starsze.cjs'); // Electron 22 w wydaniu dla starszych Windows
require('./menu-pol.js'); // Wklej pod prawym przyciskiem
const idle = require('./zajete.js'); // przed pierwszym ipcMain.handle
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const O=require('./ops.cjs'),Pasek=require('./pasek.cjs'),Schowek=require('./schowek.cjs'),Okno=require('./okno.cjs');
const web=url=>{try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}};
/** Pulpit, Dokumenty, Pobrane, Obrazy, folder domowy i dyski. */
function places(){
 const out=[],home=app.getPath('home');
 for(const id of ['desktop','documents','downloads','pictures','home'])try{const p=app.getPath(id);if((id==='home'||p!==home)&&fs.existsSync(p))out.push({id,path:p});}catch{/* nie ma takiego folderu */}
 const roots=process.platform==='win32'?[...'CDEFGHIJKLMNOPQRSTUVWXYZAB'].map(c=>c+':\\').filter(p=>{try{fs.readdirSync(p);return true;}catch{return false;}}):['/'];
 for(const p of roots)out.push({id:'disk',path:p});
 return out;
}
const icons=new Map(),OWN=/\.(exe|lnk|ico|url|msi|scr|cpl)$/i;
async function icon(p,big){const k=(big?'L:':'')+(OWN.test(p)?p:path.extname(p).toLowerCase()||'*');if(!icons.has(k)){if(icons.size>3000)icons.clear();icons.set(k,app.getFileIcon(p,{size:big?'normal':'small'}).then(i=>i.isEmpty()?'':i.toDataURL(),()=>''));}return icons.get(k);}
/** Miniatura z systemu Windows (zdjęcie, klatka filmu, strona PDF, okładka); na Linuksie tylko obrazy. */
async function thumb(p){try{let i;if(process.platform==='linux'){if(!/\.(png|jpe?g|gif|webp|bmp)$/i.test(p)||(await fs.promises.stat(p)).size>4e7)return '';i=nativeImage.createFromPath(p);if(i.isEmpty())return '';const z=i.getSize();i=i.resize(z.width>z.height?{width:Math.min(192,z.width)}:{height:Math.min(192,z.height)});}else i=await nativeImage.createThumbnailFromPath(p,{width:192,height:192});return i.isEmpty()?'':i.toDataURL();}catch{return '';}}
Menu.setApplicationMenu(null);
/** Folder albo plik podany przy uruchomieniu, np. FileManager.exe "D:\\Zdjęcia". */
const wanted=()=>({args:process.argv.slice(1).filter(a=>a&&!a.startsWith('-')&&(app.isPackaged||path.resolve(a)!==app.getAppPath())).slice(0,20),cwd:process.cwd()});
const target=async w=>{if(Array.isArray(w?.args))for(const a of w.args)try{return await O.resolve(String(a),String(w.cwd||''));}catch{/* to nie jest ścieżka */}return null;};
if(!app.requestSingleInstanceLock(wanted()))app.quit();
else app.whenReady().then(()=>{
 const seat=path.join(app.getPath('userData'),'okno.json'),was=Okno.load(seat);
 const win=new BrowserWindow({...Okno.fit(was,screen.getAllDisplays().map(d=>d.workArea)),icon:path.join(__dirname,'../shared/paker.png'),minWidth:760,minHeight:480,backgroundColor:'#f4f6fa',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
 if(was?.max===true)win.maximize();win.on('close',()=>Okno.save(seat,win));
 win.webContents.setWindowOpenHandler(({url})=>{const u=web(url);if(u)shell.openExternal(u).catch(()=>{});return {action:'deny'};});
 win.webContents.on('will-navigate',e=>e.preventDefault());
 app.on('second-instance',async(_e,_argv,_cwd,w)=>{if(win.isDestroyed())return;if(win.isMinimized())win.restore();win.focus();const t=await target(w);if(t)send({type:'goto',...t});});
 const send=m=>{if(!win.isDestroyed())win.webContents.send('fm',m);};
 const pasek=Pasek.start(path.join(app.getPath('appData'),'Paker','Taskbar'),r=>send({type:'pasek',pasek:r}));win.on('focus',()=>pasek.look()); // wygląd wspólny z Paskiem Zadań by Paker
 let job=null,last=[];const watch=[null,null];
 /* jedna długa operacja naraz; postęp co 100 ms */
 async function run(kind,fn){
  if(job)throw Object.assign(Error('busy'),{code:'busy'});
  let at=0;const j=job={errors:[],total:0,done:0,files:0,ready:0,name:'',stopped:false,all:'',wait:null,
   tell(){const n=Date.now();if(n-at<100)return;at=n;send({type:'progress',kind,total:j.total,done:j.done,files:j.files,ready:j.ready,name:j.name});},
   ask(i){if(j.all)return Promise.resolve(j.all);send({type:'ask',...i});return new Promise(r=>{j.wait=r;});}};
  try{const value=await fn(j);return {value,errors:j.errors.slice(0,200),count:j.errors.length,ready:j.ready};}
  catch(e){return {fail:e.code==='stopped'?'stopped':O.codeOf(e),file:e.file||'',errors:j.errors.slice(0,200),count:j.errors.length,ready:j.ready};}
  finally{job=null;}
 }
 const texts=a=>{if(!Array.isArray(a)||!a.length||a.some(x=>typeof x!=='string'))throw Error('args');return a;};
 const actions={
  pasek:()=>pasek.read(),start:()=>target(wanted()),resolve:(t,base)=>O.resolve(t,base),
  clipWrite:(l,move)=>Schowek.write(texts(l).map(O.full),move===true),clipRead:()=>Schowek.read(),clipRelease:l=>Schowek.release(texts(l).map(O.full)),
  places,home:()=>({desktop:app.getPath('desktop'),documents:app.getPath('documents'),sep:path.sep,windows:process.platform==='win32'}),
  list:p=>O.list(p),free:p=>O.free(p),exists:p=>fs.existsSync(O.full(p)),
  icons:(list,big)=>Promise.all(texts(list).slice(0,200).map(p=>icon(O.full(p),big===true))),thumbs:list=>Promise.all(texts(list).slice(0,12).map(p=>thumb(O.full(p)))),
  open:async p=>{const e=await shell.openPath(O.full(p));if(e)throw Object.assign(Error(e),{code:'open'});return true;},
  edit:p=>{p=O.full(p);if(process.platform!=='win32')return actions.open(p);return new Promise((ok,no)=>{const c=spawn('notepad.exe',[p],{detached:true,stdio:'ignore'});c.on('spawn',()=>{c.unref();ok(true);});c.on('error',no);});},
  reveal:p=>{shell.showItemInFolder(O.full(p));return true;},
  props:p=>O.full(p)&&fs.statSync(O.full(p)).size,
  mkdir:(p,n)=>O.mkdir(p,n),mkfile:(p,n)=>O.mkfile(p,n),
  rename:async(p,n)=>{last=await O.rename(p,n);return true;},renameMany:async(d,l)=>{last=await O.renameMany(d,l);return last.length;},
  undo:async()=>{const l=last;last=[];return O.undo(l);},canUndo:()=>last.length,
  transfer:(src,dst,move)=>run(move?'move':'copy',async j=>{const m=await O.transfer(texts(src),dst,move===true,j);if(m.length)last=m;return m.length;}),
  trash:src=>run('trash',async j=>{const l=texts(src);j.files=l.length;for(const p of l){if(j.stopped)break;j.name=p;try{await shell.trashItem(O.full(p));}catch{j.errors.push({file:p,code:'trash'});}j.ready++;j.tell();}return true;}),
  pack:(src,zip)=>run('pack',j=>O.pack(texts(src),zip,j)),extract:(f,dst)=>run('extract',j=>O.extract(f,dst,j)),
  search:(d,o)=>run('search',j=>O.search(d,{name:String(o.name||''),text:String(o.text||'')},j,f=>send({type:'found',...f}))),
  analyze:d=>run('analyze',j=>O.analyze(d,j)),sizeOf:src=>run('size',j=>O.sizeOf(texts(src),j)),
  sizesOf:src=>run('size',async j=>{const l=texts(src),out=[];j.files=l.length;for(const p of l){j.name=p;j.tell();const v=await O.sizeOf([p],j);if(j.stopped)break;out.push([p,v.bytes]);j.ready++;}return out;}),
  view:p=>O.view(p),
  answer:(a,all)=>{if(job?.wait&&['over','skip','both','stop'].includes(a)){if(all)job.all=a;const w=job.wait;job.wait=null;w(a);}return true;},
  stop:()=>{if(job){job.stopped=true;if(job.wait){const w=job.wait;job.wait=null;w('stop');}}return true;},
  watch:(i,p)=>{i=i===1?1:0;watch[i]?.close();watch[i]=null;try{let t;watch[i]=fs.watch(O.full(p),()=>{clearTimeout(t);t=setTimeout(()=>send({type:'changed',pane:i}),400);});watch[i].on('error',()=>{watch[i]?.close();watch[i]=null;});}catch{/* np. dysk sieciowy */}return true;},
  bin:()=>{if(process.platform==='win32')spawn('explorer.exe',['shell:RecycleBinFolder'],{detached:true,stdio:'ignore'}).unref();return true;},
  terminal:p=>{p=O.full(p);if(process.platform==='win32')spawn('cmd.exe',['/c','start','','cmd.exe'],{cwd:p,detached:true,stdio:'ignore'}).unref();return true;}
 };
 ipcMain.handle('fm',async(event,method,args)=>{
  if(event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame||typeof method!=='string'||!Object.hasOwn(actions,method)||!Array.isArray(args)||args.length>3)return {err:'request'};
  try{return {ok:await actions[method](...args)};}catch(e){return {err:O.codeOf(e)};}
 });
 win.loadFile(path.join(__dirname,'ui/index.html'));
 const work=require('./praca.js')({app,window:()=>win,idle,may:()=>!job,end:()=>Okno.save(seat,win)});work.restore(); // aktualizacja otwartego programu
 require('./wznowienie.js')(app,work.save);
});
app.on('window-all-closed',()=>app.quit());
