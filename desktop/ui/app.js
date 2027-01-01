'use strict';
(async()=>{
const {T,lang,NAMES}=window.FM_I18N,$=s=>document.querySelector(s),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
document.documentElement.lang=lang;document.title=$('#title').textContent=NAMES[lang];$('#ver').textContent='0.17.5';
const ERR={ENOENT:'Nie ma takiego folderu ani pliku.',access:'Brak dostępu. Plik jest w użyciu albo folder wymaga uprawnień administratora.',read:'Brak dostępu. Plik jest w użyciu albo folder wymaga uprawnień administratora.',space:'Za mało miejsca na dysku.',exists:'Taka nazwa już istnieje.',EEXIST:'Taka nazwa już istnieje.',name:'Ta nazwa ma niedozwolone znaki.',into:'Nie można włożyć folderu do niego samego.',archive:'Nie udało się otworzyć archiwum.',password:'Archiwum ma hasło. Otwórz je programem Paker.'};
const errText=c=>T(ERR[c]||'Nie udało się wykonać tej operacji.');
const call=async(m,...a)=>{const r=await window.fm.call(m,...a);if('err' in r)throw Object.assign(Error(r.err),{code:r.err});return r.ok;};
let toastT;function toast(s){const t=$('#toast');t.textContent=s;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,3500);}
const safe=fn=>async(...a)=>{try{return await fn(...a);}catch(e){toast(errText(e.code));}};
const store=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('fm-'+k));localStorage.setItem('fm-'+k,JSON.stringify(v));}catch{return null;}};

/* ───── ikony: jeden zestaw, kolor mówi, co robi przycisk ───── */
const A='#2f7de1',G='#1f9d55',O='#e0851b',R='#d64545',M='#7a8798',Y='#f2b84b';
const S=(b,w=20)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const p=(d,c,f)=>`<path d="${d}" stroke="${c}"${f?` fill="${f}"`:''}/>`;
const FOLDER=p('M3 6.5A1.5 1.5 0 0 1 4.500 5h5l2 2.500h8A1.500 1.500 0 0 1 21 9v9.500a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 18.500z','#c98f1e',Y),PAGE=(x,y)=>p(`M${x} ${y}h7l4 4v10h-11z`,A,'#dcebff')+p(`M${x+7} ${y}v4h4`,A);
const I={
 refresh:S(p('M20 11a8 8 0 0 0-14.500-4L3 9.500M4 13a8 8 0 0 0 14.500 4l2.500-2.500M3 4.500v5h5M21 19.500v-5h-5',G)),back:S(p('M20 12H4M10 6l-6 6 6 6',A)),fwd:S(p('M4 12h16M14 6l6 6-6 6',A)),up:S(p('M12 20V5M6 11l6-6 6 6',A)),
 folder:S(FOLDER),newdir:S(FOLDER+p('M12 10.500v6M9 13.500h6','#7a4b00')),newfile:S(PAGE(6,4)+p('M11.500 11v5M9 13.500h5',G)),
 view:S(p('M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z',A)+`<circle cx="12" cy="12" r="3" stroke="${A}" fill="#dcebff"/>`),edit:S(p('M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z',O,'#ffe7c9')+p('M13.500 7l3.500 3.500',O)),
 copy:S(PAGE(4,3)+PAGE(9,7)),move:S(PAGE(3,5)+p('M12 14h9M17.500 10.500L21 14l-3.500 3.500',O)),del:S(p('M5 7h14M10 4h4M7 7l1 13h8l1-13M10.500 10.500v6M13.500 10.500v6',R)),rename:S(p('M3 8h18v8H3z',M)+p('M7 10.500v3M12 5v14M10 5h4M10 19h4',O)),many:S(p('M4 5h11v4H4zM4 11h11v4H4zM4 17h11v3H4z',M)+p('M19 5v14M17 5h4M17 19h4',O)),
 zip:S(p('M4 8h16v12H4zM4 8l2-4h12l2 4',O,'#ffe7c9')+p('M12 4v16M9.500 12h5',O)),unzip:S(p('M4 11h16v9H4z',O,'#ffe7c9')+p('M12 16V3M8.500 6.500L12 3l3.500 3.500',G)),
 search:S(`<circle cx="10.500" cy="10.500" r="6.500" stroke="${A}" fill="#dcebff"/>`+p('M15.500 15.500L21 21',A)),chart:S(p('M4 20h16',M)+p('M6 20v-7h3v7M11 20V5h3v15M16 20v-10h3v10',G,'#c9f0d8')),swap:S(p('M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4',A)),hidden:S(p('M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z',M)+p('M4 20L20 4',R)),undo:S(p('M8 5L4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3',O)),
 bin:S(p('M6 7l1.500 13h9L18 7zM4 7h16M9 7V4h6v3',M,'#e6ebf2')),desk:S(p('M3 5h18v11H3zM9 20h6M12 16v4',A,'#dcebff'),16),doc:S(PAGE(6,3),16),down:S(p('M12 4v11M7.500 11L12 15.500 16.500 11M5 20h14',G),16),pic:S(p('M3 5h18v14H3z',A,'#dcebff')+p('M4 17l5-5 4 4 3-3 4 4',G),16),home:S(p('M4 11l8-7 8 7v9H4zM10 20v-6h4v6',O,'#ffe7c9'),16),disk:S(p('M3 9h18v8H3z',M,'#e6ebf2')+`<circle cx="17.500" cy="13" r="1" stroke="${G}" fill="${G}"/>`,16),
 cut:S(`<circle cx="6" cy="18" r="2.500" stroke="${R}"/><circle cx="18" cy="18" r="2.500" stroke="${R}"/>`+p('M7.500 16L17 4M16.500 16L7 4',M)),paste:S(p('M6 5h12v16H6zM9 3h6v4H9z',O,'#ffe7c9')),open:S(p('M10 5H5v14h14v-5M14 4h6v6M20 4l-9 9',A)),info:S(`<circle cx="12" cy="12" r="8.500" stroke="${A}" fill="#dcebff"/>`+p('M12 11v5M12 8v.1',A)),term:S(p('M3 5h18v14H3z',M)+p('M7 9l3 3-3 3M12.500 15h4',G)),all:S(p('M4 12l4 4 8-9M12 15l1.500 1.500L21 8',G)),link:S(p('M9 15l6-6M10.500 6.500l1.500-1.500a4 4 0 0 1 6 6l-1.500 1.500M13.500 17.500L12 19a4 4 0 0 1-6-6l1.500-1.500',A)),upr:S(p('M7 20h7V7M9.500 11L14 6.500l4.500 4.500',G),16),
 tab:S(p('M3 8h7l2-3h9v15H3z',A,'#dcebff')+p('M12 11v6M9 14h6',G)),drawer:S(p('M3 5h18v14H3zM3 12h18',O,'#ffe7c9')+p('M10 8.500h4M10 15.500h4','#7a4b00')),grid:S(p('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',A,'#dcebff')),sizes:S(FOLDER+p('M8 17v-3M12 17v-6M16 17v-4.500',G))
};
/* ───── wygląd wspólny z Paskiem Zadań by Paker ───── */
let pasek=await call('pasek').catch(()=>null);
function look(){
 const on=!!pasek&&store('pasek')!==false,root=document.documentElement;window.FM_MOTYWY.apply(on?pasek:null,root.dataset.theme==='dark');
 if(on&&store('tryb')!==pasek.tryb&&window.PakerTheme){store('tryb',pasek.tryb);window.PakerTheme.set(['system','light','dark'][pasek.tryb]);} // tryb idzie za paskiem przy każdej zmianie w pasku; potem można go tu zmienić osobno
 if(pasek)window.PakerProgramSettings={mount(box){const l=el('label'),c=el('input');l.id='fm-pasek';c.type='checkbox';c.checked=store('pasek')!==false;c.onchange=()=>{store('pasek',c.checked);if(c.checked)store('tryb',null);look();};l.append(c,T('Motyw, kolor i tryb jak w Pasku Zadań by Paker'));box.append(l);}};
}
new MutationObserver(look).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});look();if(document.readyState==='loading')addEventListener('DOMContentLoaded',look);
const env=await call('home'),sep=env.sep,RH=20;
const join=(d,n)=>d.endsWith(sep)?d+n:d+sep+n,baseOf=x=>{const t=x.replace(/[\\/]+$/,'');return t.slice(Math.max(t.lastIndexOf('/'),t.lastIndexOf('\\'))+1)||x;};
const norm=x=>env.windows?x.replace(/[\\/]+$/,'').toLowerCase():x.replace(/\/+$/,'')||'/';
const parent=x=>{const t=x.replace(/[\\/]+$/,''),i=t.lastIndexOf(sep);if(!t||i<0)return '';const d=t.slice(0,i);return env.windows?(/^[a-z]:$/i.test(d)?d+sep:/^\\\\[^\\]*$/.test(d)||d===''?'':d):d||(t===''?'':'/');};
const extOf=e=>{if(e.dir)return '';const i=e.name.lastIndexOf('.');return i>0?e.name.slice(i+1):'';},stem=e=>{const x=extOf(e);return x?e.name.slice(0,-x.length-1):e.name;};
const nf=new Intl.NumberFormat(lang),num=n=>n<0?'':n<1e6?nf.format(n):short(n),df=new Intl.DateTimeFormat(lang,{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}),date=t=>t?df.format(t).replace(',',''):'';
function short(n){let i=0;while(n>=1024&&i<4){n/=1024;i++;}return new Intl.NumberFormat(lang,{maximumFractionDigits:n<100&&i?1:0}).format(n)+' '+['B','KB','MB','GB','TB'][i];}
const col=new Intl.Collator(lang,{numeric:true,sensitivity:'base'});

/* ───── panele ───── */
let act=0,drag=null,places=[],hidden=!!store('hidden'),clip=null,working=false;const iconCache=new Map();
const P=[0,1].map(i=>({i,path:'',hist:[],at:-1,items:[],view:[],sel:new Set(),cur:0,anchor:0,sort:store('sort'+i)||'name',desc:!!store('desc'+i),box:$(`.pane[data-p="${i}"]`),sizes:new Map(),trail:'',grid:!!store('grid'+i),tabs:[],tab:0}));
/* widok ikon: ten sam spis plików ułożony w kafelki */
const TW=116,TH=118,geo=q=>q.grid?{n:Math.max(1,Math.floor(q.list.clientWidth/TW)),h:TH}:{n:1,h:RH};
const cur=()=>P[act],other=()=>P[1-act],item=(q=cur())=>q.view[q.cur],chosen=(q=cur())=>{const l=q.view.filter(e=>!e.up&&q.sel.has(e.name));if(l.length)return l;const e=item(q);return e&&!e.up?[e]:[];},paths=(q=cur(),l=chosen(q))=>l.map(e=>join(q.path,e.name));
for(const q of P){
 q.tabbar=el('div','tabs');q.drives=el('div','drives');q.crumbs=el('div','path');q.cols=el('div','cols');q.list=el('div','list');q.list.tabIndex=0;q.space=el('div','space');q.list.append(q.space);q.foot=el('div','foot');q.box.append(q.tabbar,q.drives,q.crumbs,q.cols,q.list,q.foot);
 for(const [k,t] of [['name','Nazwa'],['ext','Typ'],['size','Rozmiar'],['time','Data']]){const b=el('button');b.dataset.k=k;b.dataset.t=T(t);b.onclick=()=>{if(q.sort===k)q.desc=!q.desc;else{q.sort=k;q.desc=k==='size'||k==='time';}store('sort'+q.i,q.sort);store('desc'+q.i,q.desc);build(q);};q.cols.append(b);}
 q.crumbs.onclick=e=>{if(e.target===q.crumbs)typePath(q);};q.list.onscroll=()=>draw(q);new ResizeObserver(()=>{if(drag?.from!==q)draw(q);}).observe(q.list); // nowe wiersze przerwałyby przeciąganie
 for(const ev of ['pointerdown','focusin'])q.box.addEventListener(ev,()=>activate(q.i),true);
}
function activate(i){if(act===i&&P[i].box.classList.contains('act'))return;act=i;for(const q of P)q.box.classList.toggle('act',q.i===i);buttons();}
function build(q,keep){
 const f=q.desc?-1:1,by={name:(a,b)=>f*col.compare(a.name,b.name),ext:(a,b)=>f*col.compare(extOf(a),extOf(b))||col.compare(a.name,b.name),size:(a,b)=>f*((q.sizes.get(a.name)??a.size)-(q.sizes.get(b.name)??b.size))||col.compare(a.name,b.name),time:(a,b)=>f*(a.time-b.time)||col.compare(a.name,b.name)}[q.sort];
 const name=keep??item(q)?.name;
 q.view=q.items.filter(e=>hidden||!/^\.|^(desktop\.ini|thumbs\.db|\$recycle\.bin|system volume information)$/i.test(e.name)).sort((a,b)=>b.dir-a.dir||(a.dir&&q.sort==='ext'?col.compare(a.name,b.name):by(a,b)));
 if(parent(q.path))q.view.unshift({name:'..',dir:true,up:true,size:-1,time:0});
 const names=new Set(q.view.map(e=>e.name));for(const n of q.sel)if(!names.has(n))q.sel.delete(n);
 const k=q.view.findIndex(e=>e.name===name);q.cur=k>=0?k:Math.min(q.cur,Math.max(0,q.view.length-1));
 for(const b of q.cols.children)b.textContent=b.dataset.t+(b.dataset.k===q.sort?(q.desc?' ↓':' ↑'):'');
 show(q);draw(q);foot(q);buttons();
}
function show(q){const g=geo(q);q.space.style.height=Math.ceil(q.view.length/g.n)*g.h+'px';const y=Math.floor(q.cur/g.n)*g.h,h=q.list.clientHeight;if(y<q.list.scrollTop)q.list.scrollTop=y;else if(y+g.h>q.list.scrollTop+h)q.list.scrollTop=y+g.h-h;}
function draw(q){
 const g=geo(q),a=Math.max(0,Math.floor(q.list.scrollTop/g.h)-(q.grid?1:3))*g.n,b=Math.min(q.view.length,a+(Math.ceil(q.list.clientHeight/g.h)+(q.grid?2:7))*g.n),need=[],pics=[];q.space.replaceChildren();q.space.style.height=Math.ceil(q.view.length/g.n)*g.h+'px';
 for(let i=a;i<b;i++){
  const e=q.view[i],r=el('div','row'+(q.grid?' tile':'')+(q.sel.has(e.name)?' sel':'')+(i===q.cur?' cur':'')+(/^\./.test(e.name)&&!e.up?' hid':'')+(clip?.move&&clip.paths.includes(join(q.path,e.name))?' cut':''));r.style.top=Math.floor(i/g.n)*g.h+'px';if(q.grid)r.style.left=i%g.n*TW+'px';r.dataset.i=i;r.draggable=!e.up;
  const n=el('span','n'),full=join(q.path,e.name);if(e.up)n.innerHTML=I.upr;else if(e.dir)n.innerHTML=I.folder;else{const k=(q.grid?'L:':'')+(/\.(exe|lnk|ico|url|msi|scr)$/i.test(e.name)?full:extOf(e).toLowerCase()||'*'),src=iconCache.get(k),t=q.grid&&THUMB.test(e.name)?full+'|'+e.time+'|'+e.size:'',pic=t&&thumbs.get(t);if(t&&pic===undefined)pics.push([t,full]);if(pic||src){const im=el('img',pic?'th':'');im.src=pic||src;im.alt='';im.draggable=false;n.append(im);}else n.innerHTML=I.doc;if(!pic&&src===undefined)need.push([k,full]);}
  const nm=el('b',null,e.up?'..':env.windows&&/\.lnk$/i.test(e.name)?stem(e):e.dir||q.grid?e.name:stem(e)||e.name);n.append(nm);n.title=e.up?'':e.name+(q.grid&&!e.dir?'\n'+num(e.size)+' B · '+date(e.time):'');
  const z=q.sizes.get(e.name);if(q.grid)r.append(n);else r.append(n,el('span','x',extOf(e)),el('span','s',e.up?'':e.dir?(z!=null?num(z):'<DIR>'):num(e.size)),el('span','d',date(e.time)));q.space.append(r);
 }
 if(!q.view.length||q.view.length===1&&q.view[0].up){const x=el('div','none',T('Ten folder jest pusty.'));x.style.paddingTop=q.view.length*g.h+12+'px';q.space.append(x);}
 if(need.length)loadIcons(need,q.grid);
 if(pics.length)loadThumbs(q,pics);
}
/* miniatury tylko dla widocznych plików, po kilka naraz i dopiero gdy lista przestanie się przewijać */
const THUMB=/\.(png|jpe?g|gif|webp|bmp|tiff?|heic|avif|mp4|mkv|avi|mov|wmv|webm|m4v|mpe?g|pdf|mp3|flac|m4a|wma|docx?|xlsx?|pptx?|psd|svg)$/i,thumbs=new Map();
function loadThumbs(q,l){clearTimeout(q.thT);q.thT=setTimeout(async()=>{const at=q.path;if(q.thBusy)return;q.thBusy=true;l=l.filter(([k])=>!thumbs.has(k)).slice(0,8);try{const r=await call('thumbs',l.map(x=>x[1]));if(thumbs.size>1200)thumbs.clear();l.forEach(([k],i)=>thumbs.set(k,r[i]||''));}catch{l.forEach(([k])=>thumbs.set(k,''));}q.thBusy=false;if(q.grid)draw(q);},q.path?60:200);}
const loadIcons=async(need,big)=>{const l=need.filter(([k])=>!iconCache.has(k)).slice(0,120);if(!l.length)return;for(const [k] of l)iconCache.set(k,'');try{const r=await call('icons',l.map(x=>x[1]),big===true);l.forEach(([k],i)=>iconCache.set(k,r[i]||''));P.forEach(draw);}catch{/* zostają ikony zastępcze */}};
function foot(q){const real=q.view.filter(e=>!e.up),s=real.filter(e=>q.sel.has(e.name)),sum=l=>l.reduce((a,e)=>a+Math.max(0,e.dir?q.sizes.get(e.name)??0:e.size),0);q.foot.textContent=s.length?T('Zaznaczone: {0} z {1} · {2}',s.length,real.length,short(sum(s))):T('Foldery: {0} · Pliki: {1} · {2}',real.filter(e=>e.dir).length,real.filter(e=>!e.dir).length,short(sum(real)));}
const PN={desktop:['Pulpit','desk'],documents:['Dokumenty','doc'],downloads:['Pobrane','down'],pictures:['Obrazy','pic'],home:['Folder domowy','home']};
function bars(q){
 q.drives.replaceChildren();for(const x of places){const b=el('button');b.innerHTML=I[PN[x.id]?.[1]||'disk'];if(x.id==='disk')b.append(env.windows?x.path.slice(0,2):x.path);else if(x.id!=='home')b.append(T(PN[x.id][0]));b.title=x.id==='disk'?x.path:T(PN[x.id][0])+' · '+x.path;b.onclick=()=>go(q,x.path);b.className=norm(x.path)===norm(q.path)||x.id==='disk'&&!places.some(y=>y.id!=='disk'&&norm(y.path)===norm(q.path))&&norm(q.path).startsWith(norm(x.path))?'on':'';q.drives.append(b);}
 const fr=el('span','free');q.drives.append(fr);const at=q.path;call('free',at).then(f=>{if(f&&q.path===at)fr.textContent=T('{0} wolne z {1}',short(f.free),short(f.total));}).catch(()=>{});
 /* ścieżka jako kafelki; po cofnięciu dalsze foldery zostają, żeby wrócić jednym kliknięciem */
 const chain=x=>{const l=[];for(let y=x;y;y=parent(y))l.unshift(y);return l;};
 if(!q.trail||!norm(q.trail+sep).startsWith(norm(q.path)+(q.path.endsWith(sep)?'':sep).toLowerCase())&&norm(q.trail)!==norm(q.path))q.trail=q.path;
 if(q.typing)return;/* podłączony pendrive odświeża pasek dysków, ale nie może zabrać pola z wpisywaną ścieżką */
 q.crumbs.replaceChildren();for(const x of chain(q.trail)){const b=el('button',norm(x)===norm(q.path)?'on':'',baseOf(x)||x);const here=norm(x)===norm(q.path);b.title=here?x+'\n'+T('Wpisz ścieżkę')+'  (Alt+D)':x;b.onclick=()=>here?typePath(q):go(q,x);q.crumbs.append(b);if(norm(x)===norm(q.path))setTimeout(()=>b.scrollIntoView({block:'nearest',inline:'nearest'}));}
}
/* wpisywanie ścieżki: klik w bieżący folder albo w puste miejsce obok, Alt+D */
function typePath(q){
 if(q.crumbs.querySelector('input'))return;activate(q.i);const i=el('input');i.type='text';i.value=q.path;i.spellcheck=false;i.setAttribute('aria-label',T('Wpisz ścieżkę'));let off=false;
 const close=()=>{if(off)return;off=true;q.typing=false;bars(q);};
 i.onkeydown=async e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();q.list.focus();}else if(e.key==='Enter'){e.preventDefault();try{const r=await call('resolve',i.value,q.path);if(off)return;if(await go(q,r.path,{focus:r.focus})){close();q.list.focus();}}catch(x){toast(errText(x.code));i.select();}}};
 i.onblur=()=>setTimeout(()=>{if(i.isConnected&&document.hasFocus()&&document.activeElement!==i)close();});/* z opóźnieniem: starszy Chromium zgłasza blur w trakcie usuwania pola */q.typing=true;q.crumbs.replaceChildren(i);i.focus();i.select();
}
async function go(q,path,{hist=true,focus}={}){
 const tab=q.tabs[q.tab];
 let l;try{l=await call('list',path);}catch(e){toast(errText(e.code==='ENOENT'?'ENOENT':'access'));return false;}
 const from=q.path;q.path=path;q.items=l;q.sel.clear();q.sizes.clear();q.cur=0;q.list.scrollTop=0;
 if(hist){q.hist=q.hist.slice(0,q.at+1);q.hist.push(path);if(q.hist.length>60)q.hist.shift();q.at=q.hist.length-1;}
 if(q.tabs[q.tab]===tab)q.tabs[q.tab]={path,hist:q.hist,at:q.at};tabs(q);store('path'+q.i,path);q.typing=false;bars(q);build(q,focus??(norm(parent(from)||'')===norm(path)?baseOf(from):undefined));q.anchor=q.cur;call('watch',q.i,path).catch(()=>{});return true;
}
/* ───── karty: kilka folderów w jednym panelu ───── */
function tabs(q){
 store('tabs'+q.i,{list:q.tabs.map(t=>t.path),tab:q.tab});q.tabbar.replaceChildren();
 q.tabs.forEach((t,i)=>{const b=el('button',i===q.tab?'on':''),x=el('span','x','×');b.append(el('span',null,baseOf(t.path)||t.path));b.title=t.path;x.title=T('Zamknij kartę')+'  (Ctrl+W)';x.onclick=e=>{e.stopPropagation();closeTab(q,i);};if(q.tabs.length>1)b.append(x);b.onmousedown=e=>{if(e.button===1)e.preventDefault();};b.onclick=()=>openTab(q,i);b.onauxclick=e=>{if(e.button===1)closeTab(q,i);};
  b.ondragenter=()=>{clearTimeout(q.tabT);if(drag&&drag.from!==q&&i!==q.tab)q.tabT=setTimeout(()=>openTab(q,i),600);};b.ondragleave=()=>clearTimeout(q.tabT);q.tabbar.append(b);});
 const a=el('button','add','+');a.title=T('Nowa karta')+'  (Ctrl+T)';a.setAttribute('aria-label',T('Nowa karta'));a.onclick=()=>newTab(q);q.tabbar.append(a);
}
const openTab=safe(async(q,i)=>{if(i===q.tab||!q.tabs[i])return;const old=q.tab,t=q.tabs[i],was=[q.hist,q.at];q.tab=i;q.hist=t.hist?.length?t.hist:[t.path];q.at=t.hist?.length?t.at:0;q.trail='';if(!await go(q,t.path,{hist:false})){q.tab=old;[q.hist,q.at]=was;q.tabs.splice(i,1);if(i<q.tab)q.tab--;tabs(q);}q.list.focus();});
const newTab=safe(async(q,path=q.path)=>{if(q.tabs.length>=20)return;q.tabs.splice(q.tab+1,0,{path,hist:[path],at:0});await openTab(q,q.tab+1);});
const closeTab=safe(async(q,i=q.tab)=>{if(q.tabs.length<2)return;if(i!==q.tab){q.tabs.splice(i,1);if(i<q.tab)q.tab--;tabs(q);return;}await openTab(q,i?i-1:1);q.tabs.splice(i,1);if(q.tab>i)q.tab--;tabs(q);});

/* ───── szuflada: pliki z różnych folderów, które potem idą razem w jedno miejsce ───── */
let box=(store('drawer')||[]).filter(x=>typeof x==='string').slice(0,2000);const drawer=$('#drawer');
function drawBox(){
 store('drawer',box);drawer.hidden=!box.length&&!drag;drawer.classList.toggle('float',!box.length);/* w trakcie przeciągania nad oknem: zmiana układu przerwałaby przeciąganie */drawer.replaceChildren();const h=el('div','dh');h.innerHTML=I.drawer;h.append(el('b',null,T('Szuflada: {0}',box.length)));drawer.append(h);
 const l=el('div','chips');if(!box.length)l.append(el('span','hint',T('Upuść tutaj, aby zebrać pliki z różnych folderów')));
 for(const x of box.slice(0,150)){const c=el('button','chip'),k=el('span','x','×');c.append(el('span',null,baseOf(x)),k);c.title=x;c.onclick=()=>go(cur(),parent(x)||x,{focus:baseOf(x)});k.title=T('Usuń z szuflady');k.onclick=e=>{e.stopPropagation();box=box.filter(y=>y!==x);drawBox();};l.append(c);}
 if(box.length>150)l.append(el('span','hint','+'+(box.length-150)));drawer.append(l);
 if(box.length)for(const [t,f,c] of [['Kopiuj tutaj',()=>empty(false),'pri'],['Przenieś tutaj',()=>empty(true)],['Wyczyść',()=>{box=[];drawBox();}]]){const b=el('button',c||'',T(t));b.onmousedown=e=>e.preventDefault();b.onclick=f;drawer.append(b);}
}
const collect=l=>{const have=new Set(box.map(norm));for(const x of l)if(!have.has(norm(x))){have.add(norm(x));box.push(x);}box=box.slice(0,2000);drawBox();};
const alive=async l=>{const r=[];for(const x of l)if(await call('exists',x).catch(()=>false))r.push(x);return r;};
const empty=safe(async move=>{const dst=cur().path;box=await alive(box);const src=box.filter(x=>norm(parent(x)||'')!==norm(dst));if(src.length)await doTransfer(src,dst,move);if(move)box=await alive(box);drawBox();});
drawer.ondragover=e=>{if(!drag&&![...e.dataTransfer.types].includes('Files'))return;e.preventDefault();e.dataTransfer.dropEffect='copy';drawer.classList.add('over');};drawer.ondragleave=()=>drawer.classList.remove('over');
drawer.ondrop=e=>{e.preventDefault();drawer.classList.remove('over');const l=drag?drag.paths:[...e.dataTransfer.files].map(f=>window.fm.pathOf(f)).filter(Boolean);drag=null;collect(l);};

async function reload(q,name){const at=q.path;try{const l=await call('list',at);if(q.path!==at)return;/* w międzyczasie otwarto inny folder */q.items=l;}catch{if(q.path!==at)return;for(let x=parent(q.path);x;x=parent(x))if(await call('exists',x).catch(()=>false))return go(q,x);return go(q,env.desktop);}build(q,name);}
const both=async name=>{await reload(cur(),name);await reload(other());};
const back=(q,d)=>{const n=q.at+d;if(n<0||n>=q.hist.length)return;q.at=n;return go(q,q.hist[n],{hist:false});};
const upDir=q=>{const u=parent(q.path);if(u)return go(q,u);};
const enter=safe(async q=>{const e=item(q);if(!e)return;if(e.up)return upDir(q);const f=join(q.path,e.name);if(e.dir)return go(q,f);await call('open',f);});

/* ───── okna ───── */
const dlg=$('#dlg');
function ask({title,body=[],ok,extra=[],big,cancel=true}){
 return new Promise(res=>{dlg.className=big?'big':'';dlg.replaceChildren(el('h2',null,title),...body);const bt=el('div','btns');let done=false;const end=v=>{if(done)return;done=true;dlg.close();res(v);cur().list.focus();};
  if(cancel)bt.append(Object.assign(el('button',null,T('Anuluj')),{onclick:()=>end(null)}));for(const [v,t] of extra)bt.append(Object.assign(el('button',null,t),{onclick:()=>end(v)}));const b=el('button','pri',ok||'OK');b.onclick=()=>{if(!b.disabled)end(true);};bt.append(b);dlg.append(bt);
  dlg.oncancel=e=>{e.preventDefault();end(null);};dlg.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();b.click();}};dlg.end=end;dlg.okBtn=b;if(!dlg.open)dlg.showModal();const f=dlg.querySelector('input[type=text]');if(f){f.focus();if(f.dataset.stem)f.setSelectionRange(0,+f.dataset.stem);else f.select();}else b.focus();});
}
const field=(label,value='',st)=>{const l=el('label',null,label),i=el('input');i.type='text';i.value=value;i.spellcheck=false;if(st)i.dataset.stem=st;l.append(i);l.input=i;return l;};
async function prompt(title,value,st){const f=field(T('Nazwa'),value,st);return await ask({title,body:[f]})?f.input.value.trim():null;}
/* postęp długiej operacji */
const work=$('#work');let wk=null;
const KIND={copy:'Kopiowanie',move:'Przenoszenie',pack:'Pakowanie',extract:'Rozpakowywanie',trash:'Usuwanie',search:'Szukanie…',analyze:'Liczenie…',size:'Liczenie…'};
async function long(kind,...a){
 if(working)return null;working=true;
 work.replaceChildren(el('h2',null,T(KIND[kind])));const n=el('p'),b=el('progress'),s=el('p'),st=Object.assign(el('button',null,T('Zatrzymaj')),{onclick:()=>{st.disabled=true;call('stop');}}),bt=el('div','btns');bt.append(st);work.append(n,b,s,bt);wk={n,b,s,t:Date.now()};work.oncancel=e=>{e.preventDefault();st.click();};
 const show=setTimeout(()=>{if(!work.open&&!dlg.open)work.showModal();},350);let r;
 try{r=await call(...a);}finally{clearTimeout(show);if(work.open)work.close();working=false;wk=null;cur().list.focus();}
 if(r.fail&&r.fail!=='stopped')toast(errText(r.fail)+(r.file?' '+r.file:''));
 if(r.count){const d=el('div','scroll');for(const e of r.errors)d.append(el('div',null,e.file+' – '+errText(e.code)));await ask({title:T('Niektórych plików nie udało się przetworzyć ({0})',r.count),body:[d],cancel:false});}
 return r;
}
let onFound=null;
/* folder podany przy uruchomieniu programu: otwarta karta z tym folderem albo nowa */
const show2=safe(async m=>{const q=cur(),i=q.tabs.findIndex(t=>norm(t.path)===norm(m.path));if(i>=0)await openTab(q,i);else await newTab(q,m.path);if(m.focus&&norm(q.path)===norm(m.path))build(q,m.focus);q.list.focus();});
window.fm.on(async m=>{
 if(m.type==='progress'&&wk){wk.n.textContent=m.name;if(m.total){wk.b.max=m.total;wk.b.value=Math.min(m.done,m.total);const sec=(Date.now()-wk.t)/1000;wk.s.textContent=short(m.done)+' / '+short(m.total)+(sec>1?' · '+short(m.done/sec)+'/s':'')+(m.files?' · '+m.ready+' / '+m.files:'');}else{wk.b.removeAttribute('value');wk.s.textContent='';}}
 else if(m.type==='pasek'){pasek=m.pasek;look();}
 else if(m.type==='goto')show2(m);
 else if(m.type==='found')onFound?.(m);
 else if(m.type==='changed'){const q=P[m.pane];if(q&&!working&&!dlg.open)reload(q);}
 else if(m.type==='ask'){if(work.open)work.close();const all=el('label','chk'),c=el('input');c.type='checkbox';all.append(c,T('Zrób tak ze wszystkimi'));
  const r=await ask({title:T('Plik już istnieje'),body:[el('p',null,m.to),el('p',null,T('W folderze docelowym')+': '+short(m.toSize)+' · '+date(m.toTime)),el('p',null,T('Kopiowany')+': '+short(m.fromSize)+' · '+date(m.fromTime)),all],ok:T('Zastąp'),extra:[['skip',T('Pomiń')],['both',T('Zachowaj oba')]]});
  await call('answer',r===true?'over':r||'stop',c.checked);if(working&&!work.open)work.showModal();}
});

/* ───── czynności ───── */
function toClip(move){const l=paths();if(!l.length)return;clip={paths:l,move,sys:env.windows?call('clipWrite',l,move).catch(()=>false):Promise.resolve(false)};P.forEach(draw);}
const doTransfer=safe(async(src,dst,move)=>{const r=await long(move?'move':'copy','transfer',src,dst,move);if(!r)return;for(const q of P)q.sel.clear();await both();if(!r.fail&&!r.count)toast(T('Gotowe'));});
const copyMove=safe(async(move,to=other().path)=>{const q=cur(),l=chosen(q);if(!l.length)return;const f=field(T('Do folderu:'),to);if(!await ask({title:T(move?'Przenieś':'Kopiuj')+': '+(l.length===1?l[0].name:T('Elementy: {0}',l.length)),body:[f],ok:T(move?'Przenieś':'Kopiuj')}))return;await doTransfer(paths(q,l),f.input.value.trim(),move);});
const X={
 view:safe(async()=>{const e=item();if(!e||e.up)return;if(e.dir)return X.size();const f=join(cur().path,e.name),v=await call('view',f);let b;if(v.kind==='image'){b=el('img','pic');b.src=v.data;b.alt=e.name;}else if(v.kind==='text')b=el('pre',null,v.text+(v.cut?'\n…':''));else b=el('p',null,T('Tego pliku nie da się tu pokazać. Otwórz go w programie.'));const r=await ask({title:e.name,body:[b,el('p',null,short(e.size)+' · '+date(e.time))],big:v.kind!=='none',ok:T('Zamknij'),cancel:false,extra:[['open',T('Otwórz')]]});if(r==='open')await call('open',f);}),
 edit:safe(async()=>{const e=item();if(e&&!e.dir)await call('edit',join(cur().path,e.name));}),
 copy:()=>copyMove(false),move:()=>copyMove(true),
 newdir:safe(async()=>{const n=await prompt(T('Nowy folder'),'');if(n)await both(await call('mkdir',cur().path,n));}),
 newfile:safe(async()=>{const n=await prompt(T('Nowy plik'),'.txt',0);if(n)await both(await call('mkfile',cur().path,n));}),
 del:safe(async()=>{const q=cur(),l=chosen(q);if(!l.length)return;const d=el('div','scroll');for(const e of l.slice(0,50))d.append(el('div',null,e.name));if(l.length>50)d.append(el('div',null,'…'));if(!await ask({title:T('Przenieść do Kosza?')+' '+T('Elementy: {0}',l.length),body:[d],ok:T('Usuń')}))return;const r=await long('trash','trash',paths(q,l));q.sel.clear();await both();if(r&&!r.fail&&!r.count)toast(T('Gotowe'));}),
 rename:safe(async()=>{const q=cur();if(chosen(q).length>1)return X.many();const e=chosen(q)[0];if(!e)return;const n=await prompt(T('Zmień nazwę'),e.name,e.dir?e.name.length:stem(e).length);if(!n||n===e.name)return;await call('rename',join(q.path,e.name),n);await both(n);}),
 many:safe(async()=>{const q=cur(),l=chosen(q);if(!l.length)return;const a=field(T('Znajdź')),b=field(T('Zamień na')),c=field(T('Dodaj na początku')),d=field(T('Dodaj na końcu')),g=el('div','two'),num=el('label','chk'),k=el('input'),box=el('div','scroll');k.type='checkbox';num.append(k,T('Numeruj 01, 02…'));g.append(a,b,c,d);
  const plan=()=>l.map((e,i)=>{let s=e.dir?e.name:stem(e);if(a.input.value)s=s.split(a.input.value).join(b.input.value);s=c.input.value+s+d.input.value+(k.checked?(s?' ':'')+String(i+1).padStart(Math.max(2,String(l.length).length),'0'):'');return {from:e.name,to:s+(extOf(e)?'.'+extOf(e):'')};});
  const upd=()=>{const pl=plan(),seen=new Set(),rest=new Set(q.items.map(e=>e.name.toLowerCase()));for(const x of pl)rest.delete(x.from.toLowerCase());let bad=false;box.replaceChildren();for(const x of pl){const w=!x.to||/[\\/:*?"<>|]/.test(x.to)||seen.has(x.to.toLowerCase())||rest.has(x.to.toLowerCase());seen.add(x.to.toLowerCase());bad||=w;box.append(el('div',w?'bad':'',x.from+'  →  '+x.to));}if(dlg.okBtn)dlg.okBtn.disabled=bad||pl.every(x=>x.from===x.to);};
  g.oninput=k.onchange=upd;const w=ask({title:T('Zmień wiele nazw'),body:[g,num,box],big:true,ok:T('Zmień nazwę')});upd();if(!await w)return;const pl=plan();await call('renameMany',q.path,pl);q.sel=new Set(pl.map(x=>x.to));await both(pl[0].to);}),
 zip:safe(async()=>{const q=cur(),l=chosen(q);if(!l.length)return;const base=(l.length===1?(l[0].dir?l[0].name:stem(l[0])):baseOf(q.path).replace(/[:\\/]/g,'')||'Paker')+'.zip',f=field(T('Nazwa'),join(other().path===q.path?q.path:q.path,base));if(!await ask({title:T('Spakuj do ZIP')+': '+(l.length===1?l[0].name:T('Elementy: {0}',l.length)),body:[f]}))return;let z=f.input.value.trim();if(!/\.zip$/i.test(z))z+='.zip';const r=await long('pack','pack',paths(q,l),z);await both(baseOf(z));if(r&&!r.fail)toast(T('Gotowe'));}),
 unzip:safe(async()=>{const q=cur(),e=item(q);if(!e||e.dir)return;const f=field(T('Do folderu:'),join(q.path,stem(e).replace(/\.tar$/i,'')));if(!await ask({title:T('Rozpakuj')+': '+e.name,body:[f],ok:T('Rozpakuj')}))return;const r=await long('extract','extract',join(q.path,e.name),f.input.value.trim());if(r?.value)await both(baseOf(r.value));else await both();if(r&&!r.fail)toast(T('Gotowe'));}),
 search:safe(async()=>{const q=cur(),a=field(T('Nazwa pliku (np. *.pdf)')),b=field(T('Tekst w środku pliku'));if(!await ask({title:T('Szukaj')+': '+q.path,body:[a,b],ok:T('Szukaj')})||!a.input.value.trim()&&!b.input.value)return;
  const box=el('div','scroll'),head=el('p',null,T('Szukanie…'));let n=0,run=true;onFound=f=>{n++;head.textContent=T('Znaleziono: {0}',n);const r=el('button');r.append(el('span',null,f.path),el('span',null,f.dir?'<DIR>':short(f.size)+' · '+date(f.time)));r.title=f.path;r.onclick=()=>{dlg.end(f.path);};box.append(r);};
  const job=call('search',q.path,{name:a.input.value,text:b.input.value}).then(()=>{run=false;head.textContent=T('Znaleziono: {0}',n);});const to=await ask({title:T('Szukaj')+': '+(a.input.value||b.input.value),body:[head,box],big:true,ok:T('Zamknij'),cancel:false});if(run)await call('stop');await job;onFound=null;if(typeof to==='string')await go(q,parent(to)||to,{focus:baseOf(to)});}),
 chart:safe(async()=>{const q=cur(),r=await long('analyze','analyze',q.path);if(!r?.value)return;const v=r.value,line=(x,s)=>{const b=el('button');b.append(el('span',null,x),el('span',null,short(s)));b.title=x;b.onclick=()=>dlg.end(x);return b;},sec=(t,l)=>{const d=el('div','scroll');d.style.maxHeight='22vh';d.append(...l);return [el('h3',null,t),d];};
  const g=el('div','two'),a=el('div'),b=el('div');a.append(...sec(T('Podfoldery'),v.subs.map(s=>line(s.path,s.size))));b.append(...sec(T('Największe pliki'),v.files.map(s=>line(s.path,s.size))));g.append(a,b);
  const to=await ask({title:q.path+' · '+short(v.bytes)+' · '+T('Elementy: {0}',nf.format(v.count)),body:[g,...sec(T('Takie same pliki')+' ('+v.same.length+')',v.same.flatMap((s,i)=>s.paths.map(x=>line((i%2?'▪ ':'▫ ')+x,s.size)).map((b,j)=>{b.onclick=()=>dlg.end(s.paths[j]);return b;})))],big:true,ok:T('Zamknij'),cancel:false});if(typeof to==='string')await go(q,parent(to),{focus:baseOf(to)});}),
 size:safe(async()=>{const q=cur(),l=chosen(q).filter(e=>e.dir);for(const e of l){const r=await long('size','sizeOf',[join(q.path,e.name)]);if(!r?.value)break;q.sizes.set(e.name,r.value.bytes);draw(q);foot(q);}}),
 props:safe(async()=>{const q=cur(),l=chosen(q);if(!l.length)return;const r=await long('size','sizeOf',paths(q,l));if(!r?.value)return;const v=r.value,e=l[0];await ask({title:l.length===1?e.name:T('Elementy: {0}',l.length),body:[el('p',null,q.path),el('p',null,T('Rozmiar')+': '+short(v.bytes)+' ('+nf.format(v.bytes)+' B)'),...(l.length>1||e.dir?[el('p',null,T('Foldery: {0} · Pliki: {1} · {2}',v.dirs,v.files,short(v.bytes)))]:[]),...(l.length===1?[el('p',null,T('Data')+': '+date(e.time))]:[])],cancel:false});}),
 sizes:safe(async()=>{const q=cur(),at=q.path,l=q.items.filter(e=>e.dir);if(l.length){const r=await long('size','sizesOf',l.map(e=>join(at,e.name)));if(!r?.value||q.path!==at)return;for(const [x,v] of r.value)q.sizes.set(baseOf(x),v);}q.sort='size';q.desc=true;store('sort'+q.i,'size');store('desc'+q.i,true);build(q);}),
 grid:()=>{const q=cur();q.grid=!q.grid;store('grid'+q.i,q.grid);q.box.classList.toggle('icons',q.grid);build(q);q.list.focus();},
 drawer:()=>{const l=paths();if(l.length)collect(l);},newtab:()=>newTab(cur()),closetab:()=>closeTab(cur()),nexttab:()=>{const q=cur();return openTab(q,(q.tab+1)%q.tabs.length);},prevtab:()=>{const q=cur();return openTab(q,(q.tab-1+q.tabs.length)%q.tabs.length);},
 openTab:()=>{const e=item();if(e?.dir)return newTab(cur(),e.up?parent(cur().path):join(cur().path,e.name));},
 refresh:safe(()=>both()),back:()=>back(cur(),-1),fwd:()=>back(cur(),1),up:()=>upDir(cur()),
 swap:safe(async()=>{const a=P[0].path,b=P[1].path;await go(P[0],b);await go(P[1],a);}),
 hidden:()=>{hidden=!hidden;store('hidden',hidden);P.forEach(q=>build(q));},
 undo:safe(async()=>{if(await call('canUndo')){await call('undo');await both();toast(T('Gotowe'));}}),bin:()=>call('bin'),
 open:()=>enter(cur()),openOther:safe(async()=>{const e=item();if(e)await go(other(),e.up?parent(cur().path):e.dir?join(cur().path,e.name):cur().path,e.dir?{}:{focus:e.name});}),
 clipCopy:()=>toClip(false),clipCut:()=>toClip(true),
 paste:safe(async()=>{
  /* na Windows liczy się schowek systemu, bo pliki mogły zostać skopiowane w Eksploratorze; własny tylko wtedy, gdy systemowy zawiódł */
  const dst=cur().path;let c=clip;if(env.windows&&(!c||await c.sys)){const r=await call('clipRead');if(r)c=r.files.length?{paths:r.files,move:r.move,sys:Promise.resolve(true)}:null;}
  if(!c){if(env.windows)toast(T('W schowku nie ma plików.'));return;}
  if(clip&&(c.move||clip.move)){clip=null;P.forEach(draw);}
  await doTransfer(c.paths,dst,c.move);if(c.move&&await c.sys)await call('clipRelease',c.paths);
 }),typePath:()=>typePath(cur()),
 path:safe(async()=>{const l=paths();await navigator.clipboard.writeText((l.length?l:[cur().path]).join('\n'));toast(T('Gotowe'));}),
 reveal:safe(async()=>{const l=paths();await call('reveal',l[0]||cur().path);}),term:()=>call('terminal',cur().path),
 all:()=>{const q=cur();q.sel=new Set(q.view.filter(e=>!e.up).map(e=>e.name));draw(q);foot(q);buttons();}
};
const has=()=>chosen().length>0,isFile=()=>{const e=item();return !!e&&!e.dir;},isZip=()=>isFile()&&/\.(zip|7z|rar|tar|t?gz|tgz|t?bz2|t?xz|cab|iso|jar)$/i.test(item().name),any=()=>{const e=item();return !!e&&!e.up;};
/* [ikona, tekst, czynność, klawisz, kiedy] */
const D={open:['open','Otwórz','open','Enter',any],view:['view','Podgląd','view','F3',any],edit:['edit','Edycja','edit','F4',isFile],copy:['copy','Kopiuj','copy','F5',has],move:['move','Przenieś','move','F6',has],newdir:['newdir','Nowy folder','newdir','F7'],newfile:['newfile','Nowy plik','newfile','Shift+F4'],del:['del','Usuń','del','F8',has],rename:['rename','Zmień nazwę','rename','F2',has],many:['many','Zmień wiele nazw','many','Ctrl+M',has],zip:['zip','Spakuj do ZIP','zip','Alt+F5',has],unzip:['unzip','Rozpakuj','unzip','Alt+F9',isZip],search:['search','Szukaj','search','Alt+F7'],chart:['chart','Analiza folderu','chart',''],refresh:['refresh','Odśwież','refresh','Ctrl+R'],back:['back','Wstecz','back','Alt+←',()=>cur().at>0],fwd:['fwd','Dalej','fwd','Alt+→',()=>cur().at<cur().hist.length-1],up:['up','Folder wyżej','up','Backspace',()=>!!parent(cur().path)],swap:['swap','Zamień panele','swap','Ctrl+U'],hidden:['hidden','Ukryte pliki','hidden','Ctrl+H'],undo:['undo','Cofnij zmianę nazwy lub przeniesienie','undo','Ctrl+Z'],bin:['bin','Kosz','bin',''],grid:['grid','Widok ikon','grid','Ctrl+I'],sizes:['sizes','Policz rozmiary folderów','sizes','Ctrl+L'],drawer:['drawer','Dodaj do szuflady','drawer','Ctrl+B',has]};
function icoBtn(k){const d=D[k],b=el('button');b.type='button';b.innerHTML=I[d[0]];b.title=T(d[1])+(d[3]?'  ('+d[3]+')':'');b.setAttribute('aria-label',T(d[1]));b.dataset.k=k;b.onmousedown=e=>e.preventDefault();b.onclick=()=>{X[d[2]]();};return b;}
for(const k of ['refresh','back','fwd','up','|','newdir','newfile','|','zip','unzip','|','search','chart','sizes','many','|','grid','hidden','swap','undo','|','bin'])$('#tools').append(k==='|'?el('i'):icoBtn(k));
if(!env.windows)$('#tools [data-k=bin]').remove();
for(const k of ['view','edit','rename','|','copy','move','del','|','drawer','zip','newdir'])$('#mid').append(k==='|'?el('hr'):icoBtn(k));
for(const k of ['rename','view','edit','copy','move','newdir','del']){const d=D[k],b=el('button');b.dataset.k=k;b.append(el('b',null,d[3]),T(d[1]));b.onmousedown=e=>e.preventDefault();b.onclick=()=>X[d[2]]();$('#keys').append(b);}
function buttons(){for(const b of document.querySelectorAll('[data-k]'))if(D[b.dataset.k])b.disabled=!!D[b.dataset.k][4]&&!D[b.dataset.k][4]();$('#tools [data-k=hidden]')?.classList.toggle('on',hidden);$('#tools [data-k=grid]').classList.toggle('on',cur().grid);
 /* strzałki w ikonach kopiowania i przenoszenia pokazują stronę, w którą pójdą pliki */
 for(const k of ['copy','move'])$(`#mid [data-k=${k}] svg`).style.transform=act?'scaleX(-1)':'';}

/* ───── menu pod prawym przyciskiem ───── */
const menu=$('#menu');function closeMenu(){menu.hidden=true;}
function openMenu(x,y,empty){
 menu.replaceChildren();const add=(k,t,i,key,on=true)=>{const b=el('button');b.setAttribute('role','menuitem');b.innerHTML=I[i]||'';b.append(el('span',null,T(t)),el('kbd',null,key||''));b.disabled=!on;b.onclick=()=>{closeMenu();X[k]();};menu.append(b);},line=()=>menu.append(el('hr'));
 const e=item();
 if(!empty&&e&&!e.up){const n=chosen().length;
  if(n===1){add('open','Otwórz','open','Enter');if(e.dir){add('openTab','Otwórz w nowej karcie','tab');add('openOther','Otwórz w drugim panelu','folder');}else{add('view','Podgląd','view','F3');add('edit','Edycja','edit','F4');}line();}
  add('copy','Kopiuj do drugiego panelu','copy','F5');add('move','Przenieś do drugiego panelu','move','F6');add('drawer','Dodaj do szuflady','drawer','Ctrl+B');line();
  add('clipCut','Wytnij','cut','Ctrl+X');add('clipCopy','Kopiuj','copy','Ctrl+C');add('paste','Wklej','paste','Ctrl+V',env.windows||!!clip);line();
  add(n>1?'many':'rename',n>1?'Zmień wiele nazw':'Zmień nazwę','rename','F2');add('del','Usuń','del','F8');line();
  add('zip','Spakuj do ZIP','zip','Alt+F5');if(isZip())add('unzip','Rozpakuj','unzip','Alt+F9');line();
  add('path','Kopiuj ścieżkę','link');if(env.windows)add('reveal','Pokaż w Eksploratorze','folder');add('props','Właściwości','info','Alt+Enter');
 }else{add('newdir','Nowy folder','newdir','F7');add('newfile','Nowy plik','newfile','Shift+F4');add('paste','Wklej','paste','Ctrl+V',env.windows||!!clip);line();add('all','Zaznacz wszystko','all','Ctrl+A');add('refresh','Odśwież','refresh','Ctrl+R');add('search','Szukaj','search','Alt+F7');add('chart','Analiza folderu','chart');add('sizes','Policz rozmiary folderów','sizes','Ctrl+L');add('newtab','Nowa karta','tab','Ctrl+T');line();add('path','Kopiuj ścieżkę','link');if(env.windows){add('reveal','Pokaż w Eksploratorze','folder');add('term','Wiersz poleceń tutaj','term');}}
 menu.hidden=false;const w=menu.offsetWidth,h=menu.offsetHeight;menu.style.left=Math.max(4,Math.min(x,innerWidth-w-4))+'px';menu.style.top=Math.max(4,Math.min(y,innerHeight-h-4))+'px';menu.querySelector('button:enabled')?.focus({preventScroll:true});
}
addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target))closeMenu();},true);addEventListener('blur',closeMenu);
menu.onkeydown=e=>{const l=[...menu.querySelectorAll('button:enabled')],i=l.indexOf(document.activeElement);if(e.key==='ArrowDown'||e.key==='ArrowUp'){l[(i+(e.key==='ArrowDown'?1:-1)+l.length)%l.length].focus();e.preventDefault();}else if(e.key==='Escape'){closeMenu();cur().list.focus();}e.stopPropagation();};

/* ───── mysz: zaznaczanie, otwieranie, przeciąganie ───── */
const rowAt=e=>e.target.closest?.('.row');
function range(q,a,b){q.sel=new Set();for(let i=Math.min(a,b);i<=Math.max(a,b);i++)if(q.view[i]&&!q.view[i].up)q.sel.add(q.view[i].name);}
for(const q of P){
 let lazy=false;const after=()=>{draw(q);foot(q);buttons();};
 q.list.onpointerdown=e=>{const r=rowAt(e);if(e.button!==0&&e.button!==2||e.offsetX>q.list.clientWidth&&!r)return;lazy=false;if(!r){if(e.button===0){q.sel.clear();after();}return;}
  const i=+r.dataset.i,x=q.view[i];if(e.button===2){if(!q.sel.has(x.name))q.sel.clear();q.cur=q.anchor=i;after();return;}
  if(e.shiftKey){range(q,q.anchor,i);q.cur=i;}else if(e.ctrlKey||e.metaKey){if(!q.sel.size&&!q.view[q.cur]?.up&&q.cur!==i)q.sel.add(q.view[q.cur].name);if(!x.up)q.sel.has(x.name)?q.sel.delete(x.name):q.sel.add(x.name);q.cur=q.anchor=i;}
  else{if(q.sel.has(x.name)&&q.sel.size>1)lazy=true;else{q.sel.clear();if(!x.up)q.sel.add(x.name);}q.cur=q.anchor=i;}
  /* odświeżamy same klasy: nowe wiersze przerwałyby przeciąganie i podwójne kliknięcie */
  for(const y of q.space.querySelectorAll('.row')){const v=q.view[+y.dataset.i];y.classList.toggle('sel',q.sel.has(v.name));y.classList.toggle('cur',+y.dataset.i===q.cur);}foot(q);buttons();};
 q.list.onclick=e=>{const r=rowAt(e);if(lazy&&r&&!drag){lazy=false;q.sel=new Set([q.view[+r.dataset.i].name]);after();}};
 q.list.ondblclick=e=>{const r=rowAt(e);if(r&&!e.ctrlKey&&!e.shiftKey){q.cur=+r.dataset.i;enter(q);}else if(!r)upDir(q);};
 q.list.onmousedown=e=>{if(e.button===1)e.preventDefault();};
 q.list.onauxclick=e=>{const r=rowAt(e);if(e.button===1&&r){const x=q.view[+r.dataset.i];if(x.dir)newTab(q,x.up?parent(q.path):join(q.path,x.name));return;}if(e.button===3)X.back();if(e.button===4)X.fwd();};
 q.list.oncontextmenu=e=>{e.preventDefault();const r=rowAt(e);openMenu(e.clientX,e.clientY,!r||q.view[+r.dataset.i].up);};
 q.list.ondragstart=e=>{const r=rowAt(e);if(!r)return;const x=q.view[+r.dataset.i];if(x.up){e.preventDefault();return;}lazy=false;if(!q.sel.has(x.name)){q.sel=new Set([x.name]);}const l=q.view.filter(y=>q.sel.has(y.name));drag={from:q,paths:paths(q,l),l};e.dataTransfer.effectAllowed='copyMove';e.dataTransfer.setData('text/plain',drag.paths.join('\n'));
  const g=el('div','row sel',l.length===1?l[0].name:T('Elementy: {0}',l.length));g.style.cssText='position:fixed;top:-60px;left:0;width:auto;right:auto;padding:3px 10px;display:block';document.body.append(g);e.dataTransfer.setDragImage(g,-10,10);setTimeout(()=>{g.remove();if(drawer.hidden)drawBox();});};
 q.list.ondragend=()=>{drag=null;clearOver();drawBox();P.forEach(draw);};
 const spot=e=>{const r=rowAt(e),x=r&&q.view[+r.dataset.i];if(x?.up)return {r,path:parent(q.path)};if(x?.dir&&!(drag?.from===q&&q.sel.has(x.name)))return {r,path:join(q.path,x.name)};return {r:null,path:q.path};};
 const ext=e=>!drag&&[...e.dataTransfer.types].includes('Files');
 q.list.ondragover=e=>{if(!drag&&!ext(e))return;const s=spot(e);clearOver();if(drag&&norm(s.path)===norm(drag.from.path))return;e.preventDefault();e.dataTransfer.dropEffect=e.shiftKey?'move':'copy';(s.r||q.list).classList.add('over');};
 q.list.ondragleave=e=>{if(!q.list.contains(e.relatedTarget))clearOver();};
 q.list.ondrop=safe(async e=>{e.preventDefault();const s=spot(e),d=drag,shift=e.shiftKey,src=d?d.paths:[...e.dataTransfer.files].map(f=>window.fm.pathOf(f)).filter(Boolean);drag=null;clearOver();if(!src.length||d&&norm(s.path)===norm(d.from.path))return;activate(q.i);
  const names=el('div','scroll');names.style.maxHeight='120px';for(const x of src.slice(0,30))names.append(el('div',null,baseOf(x)));
  const r=await ask({title:T('Do folderu:')+' '+s.path,body:[names],ok:T(shift?'Przenieś':'Kopiuj'),extra:[['alt',T(shift?'Kopiuj':'Przenieś')]]});if(r)await doTransfer(src,s.path,shift?r===true:r==='alt');});
}
function clearOver(){for(const x of document.querySelectorAll('.over'))x.classList.remove('over');}
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>e.preventDefault());

/* ───── klawiatura jak w Total Commanderze ───── */
let typed='',typedT;
addEventListener('keydown',e=>{
 if(dlg.open||work.open||!menu.hidden||document.getElementById('paker-set')||e.target.tagName==='INPUT')return;
 const q=cur(),k=e.key,ctrl=e.ctrlKey||e.metaKey,g=geo(q),page=Math.max(1,Math.floor(q.list.clientHeight/g.h)-1)*g.n;
 const step=n=>{const old=q.cur;q.cur=Math.max(0,Math.min(q.view.length-1,n));if(e.shiftKey)range(q,q.anchor,q.cur);else{q.sel.clear();q.anchor=q.cur;}if(old!==q.cur||e.shiftKey){show(q);draw(q);foot(q);buttons();}};
 const map={ArrowDown:()=>step(q.cur+g.n),ArrowUp:()=>step(q.cur-g.n),...(q.grid?{ArrowRight:()=>step(q.cur+1),ArrowLeft:()=>step(q.cur-1)}:{}),PageDown:()=>step(q.cur+page),PageUp:()=>step(q.cur-page),Home:()=>step(0),End:()=>step(q.view.length-1),Tab:()=>{activate(1-act);cur().list.focus();},Backspace:X.up,F2:X.rename,F3:X.view,F4:X.edit,F5:X.copy,F6:X.move,F7:X.newdir,F8:X.del,Delete:X.del,Insert:mark,' ':()=>{const x=item(q);if(x?.dir&&!x.up&&!q.sel.has(x.name)){q.sel.add(x.name);const s=q.sel;q.sel=new Set([x.name]);X.size().finally(()=>{q.sel=s;draw(q);foot(q);});}else mark(true);},Escape:()=>{q.sel.clear();if(clip){const c=clip;if(c.move)c.sys.then(ok=>ok&&call('clipRelease',c.paths)).catch(()=>{});clip=null;P.forEach(draw);}draw(q);foot(q);}};
 function mark(stay){const x=item(q);if(x&&!x.up)q.sel.has(x.name)?q.sel.delete(x.name):q.sel.add(x.name);if(stay!==true)q.cur=Math.min(q.view.length-1,q.cur+1);show(q);draw(q);foot(q);buttons();}
 let f;
 if(k==='Enter')f=e.altKey?X.props:()=>enter(q);
 else if(e.altKey)f={F5:X.zip,F9:X.unzip,F7:X.search,ArrowLeft:X.back,ArrowRight:X.fwd,ArrowUp:X.up,d:X.typePath,D:X.typePath}[k];
 else if(ctrl)f={a:X.all,c:X.clipCopy,x:X.clipCut,v:X.paste,r:X.refresh,u:X.swap,h:X.hidden,z:X.undo,m:X.many,f:X.search,t:X.newtab,w:X.closetab,b:X.drawer,i:X.grid,l:X.sizes,tab:e.shiftKey?X.prevtab:X.nexttab}[k.toLowerCase()];
 else if(e.shiftKey&&k==='F4')f=X.newfile;else if(e.shiftKey&&k==='F6')f=X.rename;
 else f=map[k];
 if(!f&&!ctrl&&!e.altKey&&k.length===1){clearTimeout(typedT);typed+=k.toLowerCase();typedT=setTimeout(()=>typed='',900);const i=q.view.findIndex(x=>x.name.toLowerCase().startsWith(typed));if(i>=0){q.sel.clear();q.cur=q.anchor=i;show(q);draw(q);foot(q);buttons();}e.preventDefault();return;}
 if(f){e.preventDefault();f();}
});

places=await call('places');
for(const q of P){ // karty z poprzedniego razu
 q.box.classList.toggle('icons',q.grid);const t=store('tabs'+q.i),l=(Array.isArray(t?.list)?t.list:[]).filter(x=>typeof x==='string'&&x).slice(0,20),old=store('path'+q.i);q.tab=Math.max(0,Math.min(l.length-1,+t?.tab||0));q.tabs=l.map(path=>({path}));
 const first=l[q.tab]||old||(q.i?env.desktop:env.documents);if(!q.tabs.length)q.tabs=[{path:first}];await go(q,first)||await go(q,env.desktop)||await go(q,places.at(-1).path);
}
drawBox();alive(box).then(l=>{if(l.length!==box.length){box=l;drawBox();}});
activate(0);P[0].list.focus();{const s=await call('start').catch(()=>null);if(s)await show2(s);}setInterval(async()=>{const l=await call('places').catch(()=>places);if(JSON.stringify(l)!==JSON.stringify(places)){places=l;P.forEach(bars);}},5000);
/* aktualizacja otwartego programu (praca.js): karty, foldery i półka są już zapamiętane; false = trwa operacja albo jest otwarte okienko z polem do wypełnienia */
window.pakerZapiszPrace=()=>working||dlg.open&&dlg.querySelector('input,textarea')?false:{act};
window.pakerWroc=async k=>{for(let i=0;i<100&&!P[1].path;i++)await new Promise(r=>setTimeout(r,100));activate(k.act===1?1:0);P[act].list.focus();};
window.fmTest={P,X,go,bars,call,box:()=>box,collect,empty,openTab};
})();
