'use strict';
/* Rozmiar i miejsce okna z poprzedniego razu. Okno, które wypadłoby poza ekrany (np. odłączony monitor), dostaje zwykłe miejsce. */
const fs=require('node:fs');
const SIZE={width:1240,height:800};
function fit(s,areas){
 const n=k=>Number.isFinite(s?.[k])?Math.round(s[k]):null,w=n('width'),h=n('height'),x=n('x'),y=n('y');if(!w||!h||w<200||h<200)return {...SIZE};
 const a=x===null||y===null?null:areas.find(r=>x+w/2>=r.x&&x+w/2<r.x+r.width&&y>=r.y-10&&y<r.y+r.height-40);
 return a?{x,y,width:Math.min(w,a.width+20),height:Math.min(h,a.height+20)}:{...SIZE};
}
const load=file=>{try{return JSON.parse(fs.readFileSync(file,'utf8'));}catch{return null;}};
const save=(file,win)=>{try{fs.writeFileSync(file,JSON.stringify({...win.getNormalBounds(),max:win.isMaximized()}));}catch{/* następnym razem zwykły rozmiar */}};
module.exports={fit,load,save,SIZE};
