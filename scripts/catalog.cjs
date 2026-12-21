// Build tool only. No network, URLs, release instructions or usage data in the app.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const source=require('./catalog-source.json');
const capabilities={
 'pdf-reader':'pdf-read','pdf-editor':'pdf-edit',office:'documents','print-to-pdf':'pdf-print',
 scan:'scan',photo:'photo-edit',paker:'archive','disk-tools':'disk-health','partition-tools':'partition',
 hardcheck:'hardware','battery-info':'battery','system-repair':'repair','wifi-scanner':'network',
 'ip-scanner':'network',backup:'backup','phone-backup':'backup',recorder:'record',video:'video-stream',
 radio:'radio','gamepad-calibration':'gamepad',monitor:'hardware',speedtest:'network',iptv:'video-stream'
};
const languages='pl en de fr es it pt nl cs sk uk ru tr zh'.split(' ');
function compileCatalog(bytes){
 if(!/^[a-f0-9]{40}$/.test(source.commit) || crypto.createHash('sha256').update(bytes).digest('hex')!==source.sha256)
  throw Error('Review catalog revision and checksum first');
 const {apps}=JSON.parse(bytes.toString('utf8'));
 const index=new Map(apps.map(a=>[a.id,a]));
 if(index.size!==apps.length)throw Error('Duplicate catalog ID');
 const rows=Object.entries(capabilities).map(([id,capability])=>{
  const app=index.get(id);
  if(!app || (app.smartCapabilities!==undefined && (!Array.isArray(app.smartCapabilities)||!app.smartCapabilities.includes(capability))))
   throw Error('No matching catalog capability for '+id);
  const names={};
  for(const lang of languages){
   const label=app.names?.[lang];
   if(typeof label!=='string'||!label.trim()||label.length>160||/[\x00-\x1f<>]/.test(label))throw Error('Invalid localized name for '+id);
   names[lang]=label;
  }
  // tests/sdk/Program.cs verifies these declarations with ReleaseIntegrity.
  const windows=!!app.repo&&!!app.asset,android=!!app.android?.package&&!!app.android.asset;
  if(!windows&&!android)throw Error('No declared platform for '+id);
  return {id,capability,windows,android,names};
 });
 return [
  '/* Offline snapshot of approved Paker IDs and labels at website revision '+source.commit.slice(0,7)+'.',
  '   Generated with scripts/catalog.cjs. Availability is resolved by Paker Manager. */',
  '(function(root,factory){',
  " if(typeof module==='object')module.exports=factory();else root.PakerCatalog=factory();",
  '})(globalThis,function(){',
  ' const rows=[',
  ...rows.map(row=>'  '+JSON.stringify(row)+','),
  ' ];',
  ' return Object.freeze(rows.map(row=>Object.freeze({...row,names:Object.freeze(row.names)})));',
  '});',''
 ].join('\n');
}
module.exports={compileCatalog};
if(require.main===module){
 const [, , mode, file]=process.argv;
 if(!['--check','--write'].includes(mode)||!file)throw Error('Expected --check or --write followed by a local apps.json');
 const compiled=compileCatalog(fs.readFileSync(file));
 const output=path.resolve(__dirname,'../shared/catalog.js');
 if(mode==='--write')fs.writeFileSync(output,compiled);
 else if(fs.readFileSync(output,'utf8').replaceAll('\r\n','\n')!==compiled)throw Error('Refresh the reviewed offline snapshot');
 console.log('PASS: reviewed catalog '+source.commit.slice(0,7)+', '+Object.keys(capabilities).length+' apps, '+languages.length+' locales');
}
