'use strict';
/* Schowek plików wspólny z Eksploratorem Windows (Ctrl+C, Ctrl+X, Ctrl+V). Electron nie daje dostępu do listy plików w schowku,
   więc robi to PowerShell wbudowany w Windows. Ścieżki idą przez standardowe wejście i wyjście, nigdy w treści polecenia. */
const {spawn}=require('node:child_process'),path=require('node:path');
const HEAD="$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Windows.Forms;$u=[Text.Encoding]::UTF8;$c=[Windows.Forms.Clipboard];";
const WRITE=HEAD+"$a=$u.GetString([Convert]::FromBase64String([Console]::In.ReadToEnd())).Split([char]0);$l=New-Object Collections.Specialized.StringCollection;for($i=1;$i -lt $a.Length;$i++){[void]$l.Add($a[$i])};$d=New-Object Windows.Forms.DataObject;$d.SetFileDropList($l);$m=New-Object IO.MemoryStream;$m.Write([BitConverter]::GetBytes([int]$a[0]),0,4);$d.SetData('Preferred DropEffect',$m);$c::SetDataObject($d,$true,10,100)";
const READ=HEAD+"$d=$c::GetDataObject();$r=@('0');if($d -and $d.GetDataPresent('FileDrop')){$m=$d.GetData('Preferred DropEffect');if($m -is [IO.Stream]){$r=@([string]$m.ReadByte())};$r+=@($d.GetData('FileDrop'))};[Console]::Out.Write([Convert]::ToBase64String($u.GetBytes([string]::Join([string][char]0,[string[]]$r))))";
const CLEAR=HEAD+"$c::Clear()";
const pack=l=>Buffer.from(l.join('\0'),'utf8').toString('base64'),unpack=s=>Buffer.from(String(s).trim(),'base64').toString('utf8').split('\0');
/* 2 = przeniesienie (Wytnij), 5 = kopia; w razie wątpliwości zawsze kopia */
const parse=s=>{const [e,...files]=unpack(s);return {move:+e===2,files:files.filter(Boolean)};};
let queue=Promise.resolve();
function shell(script,input=''){
 const go=()=>new Promise((ok,no)=>{
  const exe=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
  const c=spawn(exe,['-NoProfile','-NonInteractive','-STA','-Command',script],{windowsHide:true,stdio:['pipe','pipe','ignore']});let out='';
  const t=setTimeout(()=>c.kill(),60000);/* na starym komputerze pierwsze uruchomienie PowerShella trwa nawet kilkadziesiąt sekund */c.stdout.on('data',d=>{out+=d;});c.stdin.on('error',()=>{});c.on('error',e=>{clearTimeout(t);no(e);});c.on('close',code=>{clearTimeout(t);code===0?ok(out):no(Error('clipboard'));});c.stdin.end(input);
 });
 const r=queue.then(go);queue=r.catch(()=>{});return r;/* po kolei: Wklej czeka na wcześniejsze Kopiuj */
}
const on=process.platform==='win32';
module.exports={pack,parse,
 write:async(files,move)=>{if(!on)return false;const we=pack([move?'2':'5',...files]);/* schowek bywa chwilę zajęty przez inny program, stąd druga próba */try{await shell(WRITE,we).catch(()=>shell(WRITE,we));return true;}catch{return false;}},
 /** null = nie dało się odczytać (albo to nie Windows) */
 read:async()=>{if(!on)return null;try{return parse(await shell(READ));}catch{return null;}},
 /** czyści schowek tylko wtedy, gdy nadal są w nim te same wycięte pliki */
 async release(files){const r=await this.read();if(!r?.move||r.files.length!==files.length||r.files.some((f,i)=>f!==files[i]))return false;return shell(CLEAR).then(()=>true,()=>false);}
};
