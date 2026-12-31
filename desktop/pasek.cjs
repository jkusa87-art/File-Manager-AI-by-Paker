'use strict';
/* Wspólny wygląd z Paskiem Zadań by Paker: czyta jego plik ustawień i pilnuje zmian. Niczego w nim nie zapisuje. */
const fs=require('node:fs'),path=require('node:path');
function parse(text){
 const v={};for(const l of String(text).split(/\r?\n/)){const i=l.indexOf('=');if(i>0)v[l.slice(0,i)]=l.slice(i+1);}
 const n=(k,hi,d=0)=>{const x=/^-?\d{1,9}$/.test(v[k]||'')?+v[k]:d;return Math.max(0,Math.min(hi,x));};
 return 'theme' in v||'skin' in v?{tryb:n('theme',2),motyw:n('skin',5),kolor:n('color',4),wlasny:n('own',1,1)}:null;
}
module.exports={parse,start(folder,changed){
 const file=path.join(folder,'settings.txt');let last,watch=null,t;
 const read=()=>{let r=null;try{if(fs.statSync(file).size<4e6)r=parse(fs.readFileSync(file,'utf8'));}catch{/* paska nie ma */}return r;};
 const look=()=>{const r=read(),s=JSON.stringify(r);if(s!==last){last=s;changed(r);}if(!watch)try{watch=fs.watch(folder,()=>{clearTimeout(t);t=setTimeout(look,150);});watch.on('error',()=>{watch?.close();watch=null;});}catch{watch=null;}};
 look();return {look,read,stop(){clearTimeout(t);watch?.close();}};
}};
