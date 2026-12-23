const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../shared/core.js');
const fs=require('node:fs/promises');
const os=require('node:os');const path=require('node:path');
test('14 names, system/manual selection and English fallback',()=>{assert.equal(Object.keys(C.names).length,14);assert.equal(C.locale(null,'pl-PL'),'pl');assert.equal(C.locale('de','pl'),'de');assert.equal(C.locale(null,'ja-JP'),'en');assert.equal(C.locale('__proto__','ja'),'en');});
test('read-only assistant searches current listing',()=>{const r=C.execute(C.intent('znajdź raport'),[{name:'Raport.pdf',kind:'file'},{name:'foto.jpg',kind:'file'}]);assert.equal(r.status,'success');assert.equal(r.messageArgs.count,1);});
test('assistant denies arbitrary commands and extra parameters',()=>{for(const i of [C.intent('delete all'),{actionId:'files.delete',parameters:{}},{actionId:'files.search',parameters:{query:'a',path:'C:'}},{actionId:'files.search',parameters:{query:77}}])assert.equal(C.execute(i,[]).status,'needsInput');});
test('name validation blocks traversal and Windows device names',()=>{for(const n of ['..','../x','x/y','x\\y','CON.txt','NUL','COM1.doc','a:stream',' a','a.','a\0'])assert.equal(C.validName(n),false,n);assert.equal(C.validName('Zażółć.pdf'),true);});
test('folder summary counts only known sizes and ranks largest files',()=>{
 const list=[{id:'a',kind:'file',size:5},{id:'b',kind:'file',size:8},{id:'c',kind:'file',size:-1},{id:'d',kind:'folder',size:99}];
 const stats=C.folderStats(list);assert.equal(stats.bytes,13);assert.equal(stats.files,3);assert.equal(stats.folders,1);assert.equal(stats.unknown,1);assert.equal(stats.largest[0].id,'b');
});
test('duplicates require same positive byte count and hash, not same names or sizes alone',async()=>{
 const A='a'.repeat(64),B='b'.repeat(64);const list=[{id:'a',kind:'file',name:'one',size:5},{id:'b',kind:'file',name:'two',size:5},{id:'c',kind:'file',name:'one',size:5},{id:'d',kind:'file',size:6},{id:'z',kind:'file',size:0}];let calls=[];
 const r=await C.duplicates(list,async id=>{calls.push(id);return {sha256:id==='c'?B:A,bytes:5};});
 assert.deepEqual(calls,['a','b','c']);assert.deepEqual(r.groups.map(g=>g.map(x=>x.id)),[['a','b']]);assert.equal(r.checked,3);
});
test('duplicate scan handles unreadable, invalid and over-budget files without false matches',async()=>{
 const list=Array.from({length:5},(_,i)=>({id:String(i),kind:'file',size:10}));const r=await C.duplicates(list,async id=>{if(id==='0')throw Error('unreadable');if(id==='1')return {sha256:'bad',bytes:10};return {sha256:'a'.repeat(64),bytes:10};},{maxHashes:3,maxBytes:30,maxFileBytes:20});assert.equal(r.errors,2);assert.equal(r.checked,1);assert.equal(r.skipped,2);assert.equal(r.groups.length,0);
});
test('duplicate cancellation stops after current file and indicates partial results',async()=>{
 let stop=false;let calls=0;
 const list=Array.from({length:3},(_,i)=>({id:String(i),kind:'file',size:10}));
 const r=await C.duplicates(list,async()=>{calls++;stop=true;return {sha256:'a'.repeat(64),bytes:10};},{shouldStop:()=>stop});
 assert.equal(calls,1);assert.equal(r.cancelled,true);assert.equal(r.skipped,2);assert.equal(r.groups.length,0);
});
test('workspace isolates tabs and panes, caps tabs and preserves hidden right pane',()=>{
 const w=C.workspace();C.activeTab(w).stack=[{id:'a',name:'A'}];C.activeTab(w).query='report';
 assert.equal(C.addTab(w,1),false);C.setDual(w,true);assert.equal(C.selectTab(w,1,2),true);assert.deepEqual(C.activeTab(w).stack,[]);C.activeTab(w).stack=[{id:'b',name:'B'}];
 assert.equal(C.addTab(w),true);assert.equal(C.activeTab(w).stack.length,0);assert.equal(C.closeTab(w,1,C.activeTab(w).id),true);assert.equal(C.activeTab(w).stack[0].id,'b');assert.equal(C.closeTab(w,1,2),false);
 C.setDual(w,false);assert.equal(w.active,0);assert.equal(C.activeTab(w).query,'report');C.setDual(w,true);assert.equal(C.activeTab(w,1).stack[0].id,'b');
 for(let i=1;i<C.MAX_TABS;i++)assert.equal(C.addTab(w,0),true);assert.equal(C.addTab(w,0),false);assert.equal(C.selectTab(w,0,999),false);
});
test('sorting preserves folder-first ordering, unknown sizes last and numeric names',()=>{
 const items=[{name:'file10',kind:'file',size:10,modified:20},{name:'file2',kind:'file',size:2,modified:30},{name:'folder',kind:'folder',size:0,modified:0},{name:'unknown',kind:'file',size:-1,modified:-1}];
 assert.deepEqual(C.ordered(items,'','name').map(i=>i.name),['folder','file2','file10','unknown']);
 assert.deepEqual(C.ordered(items,'','size').map(i=>i.name),['folder','file10','file2','unknown']);
 assert.deepEqual(C.ordered(items,'','date').map(i=>i.name),['folder','file2','file10','unknown']);assert.deepEqual(C.ordered(items,'file','size').map(i=>i.name),['file10','file2']);
});
test('bulk selection cannot include folders or hidden stale IDs and is capped',()=>{const t=C.activeTab(C.workspace());t.items=[{id:'a',kind:'file'},{id:'b',kind:'folder'},{id:'c',kind:'file'}];t.marked=new Set(['a','b','missing','c']);assert.deepEqual(C.chosenFiles(t).map(x=>x.id),['a','c']);t.items=Array.from({length:110},(_,i)=>({id:String(i),kind:'file'}));t.marked=new Set(t.items.map(x=>x.id));assert.equal(C.chosenFiles(t).length,100);});
test('copy queue pause resumes only remaining files and keeps destination fixed',async()=>{const f=['a','b','c'].map(id=>({id,kind:'file'}));const q=C.makeQueue(f,{id:'dest'});let stop=false;const calls=[];const copy=async(a,b)=>{calls.push([a,b]);stop=true;return {status:'success'};};await C.advanceQueue(q,copy,{shouldStop:()=>stop});assert.deepEqual(q.entries.map(x=>x.status),['done','pending','pending']);stop=false;await C.advanceQueue(q,async(a,b)=>{calls.push([a,b]);return {status:'success'};});assert.deepEqual(calls,[['a','dest'],['b','dest'],['c','dest']]);assert.deepEqual(q.entries.map(x=>x.status),['done','done','done']);});
test('failed or unverified copy halts queue; resume never retries failed entry',async()=>{const q=C.makeQueue(['a','b','c'].map(id=>({id,kind:'file'})),{id:'dest'});await C.advanceQueue(q,async()=>({status:'unknown'}));assert.deepEqual(q.entries.map(x=>x.status),['failed','pending','pending']);const calls=[];await C.advanceQueue(q,async(id)=>{calls.push(id);return {status:'success'};});assert.deepEqual(calls,['b','c']);assert.throws(()=>C.makeQueue([{id:'a',kind:'folder'}],{id:'d'}));assert.throws(()=>C.makeQueue([{id:'a',kind:'file'},{id:'a',kind:'file'}],{id:'d'}));});
test('recursive limits, cancellation and unreadable folders report partial results',async()=>{const root={id:'r',name:'root'};const entries=[{id:'sub',name:'folder',kind:'folder'},{id:'bad',name:'bad',kind:'folder'},{id:'x',name:'file',kind:'file'}];let r=await C.searchTree([root],'file',async id=>{if(id==='r')return entries;if(id==='bad')throw Error('denied');return [{id:'y',name:'file2',kind:'file'}];});assert.equal(r.matches.length,2);assert.equal(r.errors,1);assert.equal(r.partial,true);r=await C.searchTree([root],'file',async()=>entries,{entries:1});assert.equal(r.partial,true);assert.equal(r.entries,1);r=await C.searchTree([root],'file',async()=>entries,{shouldStop:()=>true});assert.equal(r.cancelled,true);assert.equal(r.visited,0);});
const enc=b=>({bytes:b.length,base64:b.toString('base64')});
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRfcAAAAASUVORK5CYII=','base64');
test('preview text is inert literal UTF-8; invalid encodings, controls and types are rejected',()=>{
 const text='<script>alert(1)</script> Zażółć';
 assert.deepEqual(C.decodePreview('test.HTML',enc(Buffer.from(text))),{kind:'text',value:text});
 for(const b of [Buffer.from([0]),Buffer.from([255]),Buffer.alloc(262145)])assert.throws(()=>C.decodePreview('a.txt',enc(b)));
 assert.throws(()=>C.decodePreview('a.svg',enc(Buffer.from('<svg/>'))));
 assert.throws(()=>C.decodePreview('a.txt',{bytes:1,base64:'YQ=A'}));
});
test('image preview enforces type, byte and dimension bounds, rejects animation and missing chunks',()=>{
 const r=C.decodePreview('x.png',enc(png));assert.equal(r.kind,'image');assert.equal(r.width,1);assert.equal(r.height,1);
 assert.throws(()=>C.decodePreview('x.jpg',enc(png)));
 const huge=Buffer.from(png);huge.writeUInt32BE(5000,16);assert.throws(()=>C.decodePreview('x.png',enc(huge)));
 assert.throws(()=>C.decodePreview('x.png',enc(png.subarray(0,33))));
 const animated=Buffer.concat([png.subarray(0,33),Buffer.from('000000006163544c00000000','hex'),png.subarray(33)]);
 assert.throws(()=>C.decodePreview('x.png',enc(animated)));
});
test('batch rename plans prefix, suffix and numbering while preserving extensions',()=>{
 const files=[{id:'a',kind:'file',name:'a.txt'},{id:'b',kind:'file',name:'b.tar.gz'},{id:'c',kind:'file',name:'.env'}];
 for(const [mode,value,want] of [['prefix','new-',['new-a.txt','new-b.tar.gz','new-.env']],['suffix','-v2',['a-v2.txt','b.tar-v2.gz','.env-v2']],['number','photo-',['photo-01.txt','photo-02.gz','photo-03']]]){
  const p=C.planRename(files,files,mode,value);assert.equal(p.valid,true);assert.deepEqual(p.rows.map(r=>r.name),want);
 }
 assert.equal(C.planRename(files,files,'prefix','../').valid,false);
 assert.equal(C.planRename(files,files,'prefix','').valid,false);
 assert.equal(C.planRename(files,[...files,{name:'NEW-A.TXT',kind:'folder'}],'prefix','new-').valid,false);
 assert.equal(C.planRename([{...files[0]},{...files[1],name:'A.TXT'}],files,'prefix','x').valid,false);
 assert.throws(()=>C.planRename([files[0],files[0]],files,'prefix','x'));
});
test('file suggestion adapter accepts only bounded extension and SDK capability IDs',()=>{
 assert.equal(C.fileCapability('PDF'),'pdf-read');
 assert.equal(C.fileCapability('docx'),'documents');
 assert.equal(C.fileCapability('7z'),'archive');
 assert.equal(C.fileCapability('private.pdf'),null);
 assert.equal(C.fileCapability('/tmp/report.pdf'),null);
 assert.equal(C.fileCapability('__proto__'),null);
 assert.equal(C.fileCapability('exe'),null);
 assert.equal(C.fileCapability('mp4'),null); // no verified local video-play match
 assert.deepEqual(C.taskRecommendations('pdf-read'),['pdf-reader','pdf-editor']);
 assert.deepEqual(C.taskRecommendations('private.pdf'),[]);
 assert.deepEqual(C.taskRecommendations('__proto__'),[]);
 const result=C.taskRecommendations('archive');result.push('unknown');
 assert.deepEqual(C.taskRecommendations('archive'),['paker']);
});
test('session learning explicit, bounded, clearable, counts requests not launches',()=>{
 const pref=C.createTaskPreferences();
 assert.equal(pref.record('documents'),false);
 pref.setEnabled('true');assert.equal(pref.enabled,false);
 pref.setEnabled(true);
 assert.equal(pref.record('documents'),true);assert.deepEqual(pref.hints(),[]);
 pref.record('documents');assert.deepEqual(pref.hints(),[{capability:'documents',requests:2,apps:['office','print-to-pdf']}]);
 assert.equal(pref.record('C:/private.docx'),false);
 for(let i=0;i<200;i++)pref.record('documents');
 assert.equal(pref.hints()[0].requests,100);
 pref.reset();assert.deepEqual(pref.hints(),[]);
 pref.record('archive');pref.record('archive');pref.setEnabled(false);pref.setEnabled(true);
 assert.deepEqual(pref.hints(),[]);assert.deepEqual(C.createTaskPreferences().hints(),[]);
});
