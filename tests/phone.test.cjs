const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
test('Telefon: każdy tekst jest w 14 językach',()=>{
 const s=read('phone/i18n.js'),r=s.slice(s.indexOf('ROWS=`')+6),rows=r.slice(0,r.indexOf('`')).split('\n').map(x=>x.split('|'));
 for(const x of rows){assert.equal(x.length,14,x[0]);assert.ok(x.every(Boolean),x[0]);}
 const have=new Set(rows.map(x=>x[0])),app=read('phone/app.js');
 const used=[...app.matchAll(/T\('([^']+)'/g),...app.matchAll(/(?:access|space|exists|name|into|archive|noapp|stopped): '([^']+)'/g),...app.matchAll(/work\('([^']+)'/g),...app.matchAll(/\[\w+: \['\w+', '([^']+)'\]/g),...app.matchAll(/\['(?:copy|move|bin|share|name|open|zip|back)', '([^']+)'/g)].map(m=>m[1]);
 assert.ok(used.length>40);for(const u of used)if(!/^[MmLl]\d/.test(u))assert.ok(have.has(u),'brak tłumaczenia: '+u);
});
test('Telefon: strona nie ładuje niczego spoza paczki',()=>{assert.match(read('phone/index.html'),/default-src 'none'; script-src 'self'; style-src 'self'/);});
