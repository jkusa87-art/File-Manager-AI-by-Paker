import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const root=path.join(os.homedir(),'Documents','Paker petla'),A=path.join(root,'A'),C=path.join(root,'C');fs.mkdirSync(A,{recursive:true});fs.mkdirSync(C,{recursive:true});for(let i=0;i<40;i++)fs.writeFileSync(path.join(A,'p'+i),'x');fs.writeFileSync(path.join(A,'obraz.png'),'x');
const wait=ms=>new Promise(r=>setTimeout(r,ms)),p=spawn(process.argv[2],['.','--remote-debugging-port=9444','--lang=pl','--no-sandbox'],{stdio:'ignore'});
let t;for(let i=0;i<60&&!t;i++){await wait(500);try{t=(await(await fetch('http://127.0.0.1:9444/json')).json()).find(x=>x.type==='page');}catch{}}
const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>{ws.onopen=r;});let n=0;const q=new Map();ws.onmessage=m=>{const d=JSON.parse(m.data);q.get(d.id)?.(d.result);q.delete(d.id);};
const cdp=(method,params={})=>new Promise(r=>{q.set(++n,r);ws.send(JSON.stringify({id:n,method,params}));}),js=async e=>{const r=await cdp('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails).slice(0,500));return r.result.value;},J=JSON.stringify;
console.log(await js('navigator.userAgent'));
const until=async f=>{for(let i=0;i<12;i++){if(await js(f))return true;await wait(100);}return false;};
await until("!!window.fmTest");await wait(3000);
await js(`window.__l=[];for(const t of ['keydown','focusin','focusout','blur'])addEventListener(t,e=>__l.push([performance.now()|0,t,e.key||'',(e.target.tagName||'win')+'.'+(e.target.className||''),e.target.isConnected].join(' ')),true)`);
const key=async(k,o={})=>{for(const type of ['keyDown','keyUp'])await cdp('Input.dispatchKeyEvent',{type,key:k,...o});},ent={windowsVirtualKeyCode:13,code:'Enter',text:'\r'};
await js(`fmTest.go(fmTest.P[0],${J(A)})`);await js("document.querySelector('.pane[data-p=\"0\"] .list').focus()");let zle=0;const ile=+process.argv[3];
for(let i=0;i<ile;i++){const cel=i%2?A:C;await js('__l.length=0');if(i%50===0)console.log(i);await key('d',{modifiers:1,windowsVirtualKeyCode:68,code:'KeyD'});
 if(!await until("document.activeElement.matches('.pane[data-p=\"0\"] .path input')")){zle++;if(zle<6)console.log(i,'BRAK POLA',await js("JSON.stringify({a:document.activeElement.outerHTML.slice(0,120),f:document.hasFocus(),inp:!!document.querySelector('.path input'),l:__l})"));await js("document.querySelector('.pane[data-p=\"0\"] .list').focus()");continue;}
 await cdp('Input.insertText',{text:cel});await key('Enter',ent);if(!await until(`fmTest.P[0].path===${J(cel)}`)){zle++;if(zle<6)console.log(i,'BRAK FOLDERU',await js("JSON.stringify({p:fmTest.P[0].path,v:document.querySelector('.path input')?.value,l:__l})"));await key('Escape',{windowsVirtualKeyCode:27,code:'Escape'});}}
console.log('prob',ile,'zle',zle);ws.close();p.kill();setTimeout(()=>process.exit(),500);
