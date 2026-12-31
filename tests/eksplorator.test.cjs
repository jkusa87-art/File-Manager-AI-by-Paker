const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const O=require('../desktop/ops.cjs'),S=require('../desktop/schowek.cjs'),K=require('../desktop/okno.cjs');
test('Wpisana ścieżka: folder, plik, względna, cudzysłowy, ~ i brak',async()=>{
 const d=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'sc-'));fs.mkdirSync(path.join(d,'ą b'));fs.writeFileSync(path.join(d,'ą b','x.txt'),'x');const ab=path.join(d,'ą b');
 assert.deepEqual(await O.resolve(ab+path.sep),{path:ab});assert.deepEqual(await O.resolve(' "'+ab+'" '),{path:ab});assert.deepEqual(await O.resolve('ą b',d),{path:ab});assert.deepEqual(await O.resolve('..',ab),{path:d});
 assert.deepEqual(await O.resolve(path.join(ab,'x.txt')),{path:ab,focus:'x.txt'});assert.equal((await O.resolve('~')).path,path.normalize(os.homedir()));const root=path.parse(d).root;assert.equal((await O.resolve(root)).path,root);
 for(const [t,b] of [['',d],['nie ma',d],['ą b',''],['a\0b',d]])await assert.rejects(O.resolve(t,b),{code:'ENOENT'});fs.rmSync(d,{recursive:true,force:true});
});
test('Schowek: tylko pewne „Wytnij” przenosi pliki',()=>{
 const l=['C:\\ą b\\x.txt','D:\\y'];assert.deepEqual(S.parse(S.pack(['2',...l])),{move:true,files:l});for(const e of ['5','1','0','3','-1',''])assert.equal(S.parse(S.pack([e,...l])).move,false);assert.deepEqual(S.parse(S.pack(['0'])),{move:false,files:[]});assert.deepEqual(S.parse(''),{move:false,files:[]});
});
test('Okno wraca na swoje miejsce, a spoza ekranów na zwykłe',()=>{
 const a=[{x:0,y:0,width:1920,height:1040},{x:1920,y:0,width:1280,height:1000}];
 assert.deepEqual(K.fit({x:2000,y:50,width:900,height:700},a),{x:2000,y:50,width:900,height:700});assert.deepEqual(K.fit({x:2000,y:50,width:900,height:700},a.slice(0,1)),K.SIZE);assert.deepEqual(K.fit(null,a),K.SIZE);assert.deepEqual(K.fit({x:'a',y:1,width:-5,height:9},a),K.SIZE);assert.equal(K.fit({x:0,y:0,width:5000,height:3000},[{x:0,y:0,width:6000,height:900}]).height,920);
});
test('Nowe napisy okna mają 14 języków',()=>{const s=fs.readFileSync(path.join(__dirname,'../desktop/ui/i18n.js'),'utf8');for(const k of ['Wpisz ścieżkę','Nie ma takiego folderu ani pliku.','W schowku nie ma plików.']){const r=s.split('\n').map(x=>x.replace('const ROWS=`','').split('|')).find(x=>x[0]===k);assert.equal(r?.length,14,k);assert.ok(r.every(Boolean));}});
