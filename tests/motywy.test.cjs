const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const M=require('../desktop/ui/motywy.js'),P=require('../desktop/pasek.cjs');
test('Każdy motyw i kolor paska jest czytelny w jasnym i ciemnym trybie',()=>{
 for(let motyw=0;motyw<6;motyw++)for(let kolor=0;kolor<5;kolor++)for(const wlasny of [0,1])for(const dark of [false,true]){
  const base=dark?{'--panel':'#141b2a','--bg':'#0b101b','--head':'#1f283a','--ink':'#f3f6fb'}:{'--panel':'#ffffff','--bg':'#f6f7fa','--head':'#eef1f7','--ink':'#101828'};
  const v=M.vars({motyw,kolor,wlasny},dark),x={...base,...v},id=JSON.stringify({motyw,kolor,wlasny,dark});for(const k of Object.keys(v)){assert.ok(M.NAMES.includes(k));assert.match(v[k],/^#[0-9a-f]{6}$/,id+k);}
  for(const b of ['--panel','--bg','--head','--sel','--hov','--tile'])if(x[b])assert.ok(M.ratio(x['--ink'],x[b])>=4.5,id+b);
  if(v['--acc'])for(const b of ['--panel','--bg','--head'])assert.ok(M.ratio(v['--acc'],x[b])>=4.5,id+' acc '+b);
  if(v['--mut'])for(const b of ['--panel','--head','--sel'])assert.ok(M.ratio(v['--mut'],x[b])>=4.5,id+' mut '+b);
  if(v['--pri'])assert.ok(M.ratio(v['--pri'],v['--onpri'])>=4.5,id+' pri');if(v['--mark'])assert.ok(M.ratio(v['--mark'],v['--sel'])>=4.5,id+' mark');
 }
 assert.deepEqual(M.vars({motyw:0,kolor:0},true),{});
});
test('Ustawienia paska: odczyt, złe dane i zmiana na żywo',async()=>{
 assert.deepEqual(P.parse('style=1\r\ntheme=2\nskin=3\ncolor=1\nown=0\n'),{tryb:2,motyw:3,kolor:1,wlasny:0});assert.deepEqual(P.parse('theme=99\nskin=-4\ncolor=x\n'),{tryb:2,motyw:0,kolor:0,wlasny:1});assert.equal(P.parse('śmieci'),null);
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'pasek-')),f=path.join(d,'settings.txt'),seen=[];const w=P.start(d,r=>seen.push(r));assert.deepEqual(seen,[null]);
 fs.writeFileSync(f+'.tmp','theme=1\nskin=1\n');fs.renameSync(f+'.tmp',f);for(let i=0;i<40&&seen.length<2;i++)await new Promise(r=>setTimeout(r,50));assert.equal(seen[1]?.motyw,1);assert.equal(w.read().tryb,1);w.stop();fs.rmSync(d,{recursive:true,force:true});
});
