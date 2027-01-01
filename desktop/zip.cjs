'use strict';
/* Pliki ZIP by Paker: zapis i odczyt napisane od zera według opisu formatu (APPNOTE), razem z ZIP64 (pliki i archiwa ponad 4 GB, ponad 65 535 pozycji). */
const fs=require('node:fs'),fsp=fs.promises,zlib=require('node:zlib'),{Readable,Transform}=require('node:stream');
const U16=0xffff,U32=0xffffffff,DUZY=0xf0000000;
const TAB=new Uint32Array(256).map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0;});
const crc32=zlib.crc32||((b,c=0)=>{c=~c;for(let i=0;i<b.length;i++)c=TAB[(c^b[i])&255]^c>>>8;return ~c>>>0;});
const zle=t=>Error('zip: '+t);

// --- czas: DOS (co 2 s, czas lokalny) i dokładny w polu 0x5455 (sekundy od 1970)
function dos(d){const r=Math.min(2107,Math.max(1980,d.getFullYear()));if(r!==d.getFullYear()||isNaN(d))return [0,r===2107?0xff9f:0x21];return [d.getHours()<<11|d.getMinutes()<<5|d.getSeconds()>>1,r-1980<<9|d.getMonth()+1<<5|d.getDate()];}
function pole(id,d){const b=Buffer.alloc(4);b.writeUInt16LE(id,0);b.writeUInt16LE(d.length,2);return Buffer.concat([b,d]);}
function poleCzasu(d){const s=Math.floor(d/1000);if(!(s>=-0x80000000&&s<=0x7fffffff))return Buffer.alloc(0);const b=Buffer.alloc(5);b[0]=1;b.writeInt32LE(s,1);return pole(0x5455,b);}
const osiem=(...l)=>{const b=Buffer.alloc(l.length*8);l.forEach((v,i)=>b.writeBigUInt64LE(BigInt(v),i*8));return b;};

/** Zapis. pozycje: [{nazwa (z „/”), folder, czas, rozmiar, otworz()→strumień}]. Otwarty plik „fh” zamyka ten, kto go otworzył. */
async function zapisz(fh,pozycje){
 let p=0;const spis=[];
 const pisz=async(b,gdzie)=>{for(let o=0;o<b.length;){const {bytesWritten}=await fh.write(b,o,b.length-o,gdzie+o);o+=bytesWritten;}};
 const naglowek=(e,miejsce64)=>{const b=Buffer.alloc(30),[t,d]=dos(e.czas),ext=Buffer.concat([miejsce64?pole(1,osiem(e.pelny,e.maly)):Buffer.alloc(0),poleCzasu(e.czas)]);
  b.writeUInt32LE(0x04034b50,0);b.writeUInt16LE(miejsce64?45:20,4);b.writeUInt16LE(0x800,6);b.writeUInt16LE(e.met,8);b.writeUInt16LE(t,10);b.writeUInt16LE(d,12);b.writeUInt32LE(e.crc,14);
  b.writeUInt32LE(miejsce64?U32:e.maly,18);b.writeUInt32LE(miejsce64?U32:e.pelny,22);b.writeUInt16LE(e.nazwa.length,26);b.writeUInt16LE(ext.length,28);return Buffer.concat([b,e.nazwa,ext]);};
 for(const z of pozycje){
  const nazwa=Buffer.from(z.folder&&!z.nazwa.endsWith('/')?z.nazwa+'/':z.nazwa,'utf8');if(nazwa.length>U16)throw zle('za długa nazwa');
  const e={nazwa,folder:!!z.folder,czas:new Date(z.czas),crc:0,maly:0,pelny:0,met:z.folder?0:8,gdzie:p},m64=!z.folder&&z.rozmiar>=DUZY;
  const puste=naglowek(e,m64);await pisz(puste,p);p+=puste.length;
  if(!z.folder){
   const we=await z.otworz(),def=zlib.createDeflateRaw();
   const licz=new Transform({transform(b,_,g){e.crc=crc32(b,e.crc);e.pelny+=b.length;g(null,b);}});
   we.on('error',x=>licz.destroy(x));licz.on('error',x=>def.destroy(x));we.pipe(licz).pipe(def);
   try{for await(const b of def){await pisz(b,p);p+=b.length;e.maly+=b.length;}}catch(x){we.destroy();throw x;}
   if(!m64&&(e.maly>=U32||e.pelny>=U32))throw zle('plik urósł podczas pakowania');
   await pisz(naglowek(e,m64),e.gdzie);
  }
  spis.push(e);
 }
 const start=p;let paczka=[],ile=0;
 const dopisz=async(b,koniec)=>{paczka.push(b);ile+=b.length;if(ile>1<<20||koniec){const c=Buffer.concat(paczka);paczka=[];ile=0;await pisz(c,p);p+=c.length;}};
 for(const e of spis){
  const du=[];if(e.pelny>=U32)du.push(e.pelny);if(e.maly>=U32)du.push(e.maly);if(e.gdzie>=U32)du.push(e.gdzie);
  const ext=Buffer.concat([du.length?pole(1,osiem(...du)):Buffer.alloc(0),poleCzasu(e.czas)]),b=Buffer.alloc(46),[t,d]=dos(e.czas);
  b.writeUInt32LE(0x02014b50,0);b.writeUInt16LE(0x33f,4);b.writeUInt16LE(du.length?45:20,6);b.writeUInt16LE(0x800,8);b.writeUInt16LE(e.met,10);b.writeUInt16LE(t,12);b.writeUInt16LE(d,14);b.writeUInt32LE(e.crc,16);
  b.writeUInt32LE(Math.min(e.maly,U32),20);b.writeUInt32LE(Math.min(e.pelny,U32),24);b.writeUInt16LE(e.nazwa.length,28);b.writeUInt16LE(ext.length,30);b.writeUInt32LE((e.folder?0o40775:0o100664)*65536+(e.folder?16:0),38);b.writeUInt32LE(Math.min(e.gdzie,U32),42);
  await dopisz(Buffer.concat([b,e.nazwa,ext]));
 }
 await dopisz(Buffer.alloc(0),true);
 const dl=p-start,n=spis.length,k=Buffer.alloc(22);
 if(n>=U16||start>=U32||dl>=U32){
  const a=Buffer.alloc(56),l=Buffer.alloc(20);a.writeUInt32LE(0x06064b50,0);a.writeBigUInt64LE(44n,4);a.writeUInt16LE(0x33f,12);a.writeUInt16LE(45,14);osiem(n,n,dl,start).copy(a,24);
  l.writeUInt32LE(0x07064b50,0);l.writeBigUInt64LE(BigInt(p),8);l.writeUInt32LE(1,16);await dopisz(Buffer.concat([a,l]),true);
 }
 k.writeUInt32LE(0x06054b50,0);k.writeUInt16LE(Math.min(n,U16),8);k.writeUInt16LE(Math.min(n,U16),10);k.writeUInt32LE(Math.min(dl,U32),12);k.writeUInt32LE(Math.min(start,U32),16);await dopisz(k,true);
}

// Nazwy bez znacznika UTF-8 są w stronie kodowej DOS 437
const DOS437='☺☻♥♦♣♠•◘○◙♂♀♪♫☼►◄↕‼¶§▬↨↑↓→←∟↔▲▼',DOS437B='⌂ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■\u00a0';
const cp437=b=>{let s='';for(const v of b)s+=v&&v<32?DOS437[v-1]:v<127?String.fromCharCode(v):DOS437B[v-127];return s;};
const liczba=(b,o)=>{const v=b.readBigUInt64LE(o);if(v>BigInt(Number.MAX_SAFE_INTEGER))throw zle('rozmiar');return Number(v);};

/** Odczyt: {pozycje() – kolejne wpisy, strumien(wpis), zamknij()}. Nazwy wychodzące poza folder są odrzucane. */
async function otworz(plik){
 const fh=await fsp.open(plik,'r');
 const czytaj=async(gdzie,ile)=>{const b=Buffer.alloc(ile);let n=0;while(n<ile){const {bytesRead}=await fh.read(b,n,ile-n,gdzie+n);if(!bytesRead)throw zle('ucięty plik');n+=bytesRead;}return b;};
 try{
  const rozm=(await fh.stat()).size,od=Math.max(0,rozm-22-U16-20),b=await czytaj(od,rozm-od);let k=-1;
  for(let i=b.length-22;i>=0;i--)if(b.readUInt32LE(i)===0x06054b50&&i+22+b.readUInt16LE(i+20)===b.length){k=i;break;}
  if(k<0)throw zle('to nie jest archiwum');
  if(b.readUInt16LE(k+4)&&b.readUInt16LE(k+4)!==U16)throw zle('archiwum w częściach');
  let ile=b.readUInt16LE(k+10),spis=b.readUInt32LE(k+16);
  if(k>=20&&b.readUInt32LE(k-20)===0x07064b50){const a=await czytaj(liczba(b,k-12),56);if(a.readUInt32LE(0)!==0x06064b50)throw zle('koniec ZIP64');ile=liczba(a,32);spis=liczba(a,48);}
  async function*pozycje(){
   let p=spis,buf=Buffer.alloc(0),o=0;
   const wez=async n=>{if(buf.length-o<n){const r=buf.subarray(o),c=Math.min(Math.max(n-r.length,1<<18),rozm-p);if(c<n-r.length)throw zle('ucięty spis');buf=Buffer.concat([r,await czytaj(p,c)]);p+=c;o=0;}const s=buf.subarray(o,o+n);o+=n;return s;};
   for(let i=0;i<ile;i++){
    const h=Buffer.from(await wez(46));if(h.readUInt32LE(0)!==0x02014b50)throw zle('spis');
    const nn=h.readUInt16LE(28),ne=h.readUInt16LE(30),r=await wez(nn+ne+h.readUInt16LE(32)),nz=r.subarray(0,nn),ext=r.subarray(nn,nn+ne);
    const e={flagi:h.readUInt16LE(8),met:h.readUInt16LE(10),maly:h.readUInt32LE(20),pelny:h.readUInt32LE(24),gdzie:h.readUInt32LE(42),czas:null,nazwa:''};
    const t=h.readUInt16LE(12),d=h.readUInt16LE(14);e.czas=new Date((d>>9)+1980,(d>>5&15)-1,d&31,t>>11,t>>5&63,(t&31)*2);let nowa=null;
    for(let x=0;x+4<=ext.length;){
     const id=ext.readUInt16LE(x),n=ext.readUInt16LE(x+2),f=ext.subarray(x+4,x+4+n);x+=4+n;if(f.length<n)break;
     if(id===1){let q=0;const w=()=>{if(q+8>n)throw zle('pole ZIP64');q+=8;return liczba(f,q-8);};if(e.pelny===U32)e.pelny=w();if(e.maly===U32)e.maly=w();if(e.gdzie===U32)e.gdzie=w();}
     else if(id===0x5455&&n>=5&&f[0]&1)e.czas=new Date(f.readInt32LE(1)*1000);
     else if(id===0x000a&&n>=32&&f.readUInt16LE(4)===1&&f.readBigUInt64LE(8))e.czas=new Date(Number(f.readBigUInt64LE(8)/10000n-11644473600000n));
     else if(id===0x7075&&n>=5&&f[0]===1&&f.readUInt32LE(1)===crc32(nz))nowa=f.subarray(5).toString('utf8');
    }
    e.nazwa=(nowa??(e.flagi&0x800?nz.toString('utf8'):cp437(nz))).replace(/\\/g,'/');
    if(/^\/|^[a-z]:/i.test(e.nazwa)||e.nazwa.split('/').includes('..'))throw zle('nazwa');
    yield e;
   }
  }
  async function strumien(e){
   const h=await czytaj(e.gdzie,30);if(h.readUInt32LE(0)!==0x04034b50)throw zle('nagłówek pliku');
   if(e.met!==0&&e.met!==8||!e.met&&e.maly!==e.pelny)throw zle('sposób kompresji');
   const od2=e.gdzie+30+h.readUInt16LE(26)+h.readUInt16LE(28);if(od2+e.maly>rozm)throw zle('ucięty plik');
   const we=e.maly?fs.createReadStream(plik,{start:od2,end:od2+e.maly-1}):Readable.from([]);let n=0;
   const licz=new Transform({transform(b,_,g){n+=b.length;g(n>e.pelny?zle('rozmiar'):null,b);},flush(g){g(n===e.pelny?null:zle('rozmiar'));}});
   if(e.met===8&&e.maly){const inf=zlib.createInflateRaw();we.on('error',x=>inf.destroy(x));inf.on('error',x=>{we.destroy();licz.destroy(x);});licz.on('close',()=>{we.destroy();inf.destroy();});return we.pipe(inf).pipe(licz);}
   we.on('error',x=>licz.destroy(x));licz.on('close',()=>we.destroy());return we.pipe(licz);
  }
  return {pozycje,strumien,zamknij:()=>fh.close()};
 }catch(x){await fh.close();throw x;}
}
module.exports={zapisz,otworz,crc32};
