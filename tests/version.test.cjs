const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('Paker Manager is the only update channel, with no second Electron update feed',()=>{
 const pkg=require('../package.json');
 assert.equal(pkg.build.publish,null);
 assert.equal(pkg.dependencies?.['electron-updater'],undefined);
 assert.equal(pkg.devDependencies?.['electron-updater'],undefined);
});
test('Jeden numer wersji w programie, instalatorze i na Androidzie',()=>{
 const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8'),v=require('../package.json').version,[a,b,c]=v.split('.').map(Number);
 assert.ok(read('shared/index.html').includes(`<small>${v}</small>`));
 assert.ok(read('desktop/ui/app.js').includes(`'${v}'`));
 assert.ok(read('installer/filemanager.nsi').includes(`!define VERSION "${v}"`));
 assert.ok(read('android/app/build.gradle').includes(`versionName '${v}'`));
 assert.ok(read('android/app/build.gradle').includes(`versionCode ${a*10000+b*100+c}\n`));
});
