'use strict';
/* Motywy i kolory te same, co w Menu Start i Pasku Zadań by Paker (src/motywy.h w tamtym repozytorium). */
(root=>{
const SKIN=[ // tło ciemne (dwa kolory), jasne (dwa kolory), kolor wyróżniony w ciemnym i jasnym
 ['#141b2a','#141b2a','#ffffff','#ffffff','#f97316','#f97316'],['#321a4e','#1c163e','#f7eeff','#fff3e2','#f4b43a','#8438b8'],['#28282b','#18181a','#f3f2f0','#e5e4e2','#f78018','#be4c08'],
 ['#08324e','#06223e','#e4f4fc','#deeefa','#40c8e2','#006892'],['#143426','#0e2420','#ecf7eb','#e2f0e6','#86d464','#247430'],['#521c38','#2a1842','#ffeee2','#fce6f0','#ff8862','#be3642']],
 ACC=['#f97316','#2563c9','#c02a6b','#0f7c80','#6a4bc4'];
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),hex=c=>'#'+c.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const x=rgb(a),y=rgb(b);return hex(x.map((v,i)=>v+(y[i]-v)*t));};
const lum=h=>{const l=rgb(h).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return .2126*l[0]+.7152*l[1]+.0722*l[2];},ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
/* kolor zostaje, tylko jaśnieje albo ciemnieje, aż będzie czytelny na podanych tłach */
const fit=(c,on,min)=>{const to=lum(on[0])>.3?'#000000':'#ffffff';for(let t=0;t<=1;t+=.05){const x=mix(c,to,t);if(on.every(b=>ratio(x,b)>=min))return x;}return to;};
/** Zmienne CSS okna; pusty obiekt = zwykły wygląd programu. */
function vars({motyw=0,kolor=0,wlasny=1}={},dark=false){
 const s=SKIN[motyw]||SKIN[0],a=motyw&&wlasny?s[dark?4:5]:ACC[kolor]||ACC[0],v={};if(!motyw&&!kolor)return v;
 const btn=ratio('#ffffff',a)>=4.5?'#ffffff':'#101828';v['--pri']=ratio(btn,a)>=4.5?a:fit(a,[btn],4.5);v['--onpri']=btn;
 if(!motyw){const on=dark?['#141b2a','#1f283a','#0b101b']:['#ffffff','#eef1f7','#f6f7fa'];v['--acc']=fit(a,on,4.5);v['--tile']=mix(on[0],a,dark?.28:.16);v['--cur']=v['--acc'];v['--sel']=mix(on[0],a,dark?.32:.22);v['--mark']=fit(dark?'#ff9d8a':'#c21f1f',[v['--sel']],4.5);return v;}
 const p=dark?mix(s[0],'#000000',.3):mix(s[2],'#ffffff',.6),bg=dark?mix(s[1],'#000000',.3):s[3],head=dark?mix(s[0],a,.08):mix(s[2],a,.1);
 Object.assign(v,{'--panel':p,'--bg':bg,'--head':head,'--line':dark?mix(p,a,.26):mix(s[3],a,.24),'--hov':mix(p,a,dark?.14:.07),'--sel':mix(p,a,dark?.32:.22),'--tile':mix(p,a,dark?.28:.16),'--top1':dark?s[0]:s[2],'--top2':dark?s[1]:s[3]});
 v['--ink']=dark?'#f3f5fa':'#1d2433';v['--acc']=v['--cur']=fit(a,[p,bg,head],4.5);v['--mut']=fit(dark?'#b3bdd0':'#46516a',[p,bg,head,v['--hov'],v['--sel']],4.5);v['--mark']=fit(dark?'#ff9d8a':'#c21f1f',[v['--sel']],4.5);return v;
}
const NAMES=['--bg','--panel','--ink','--mut','--line','--acc','--sel','--cur','--head','--hov','--mark','--tile','--pri','--onpri','--top1','--top2'];
const api={SKIN,ACC,vars,ratio,NAMES,apply(pasek,dark){const v=pasek?vars(pasek,dark):{},st=document.documentElement.style;for(const n of NAMES)v[n]?st.setProperty(n,v[n]):st.removeProperty(n);}};
if(typeof module==='object')module.exports=api;else root.FM_MOTYWY=api;
})(globalThis);
