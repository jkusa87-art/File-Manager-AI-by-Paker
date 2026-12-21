const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');

test('Paker catalog avatar, native icon and local animation match reviewed assets',()=>{
 const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p));
 const hash=p=>crypto.createHash('sha256').update(read(p)).digest('hex');
 assert.equal(hash('shared/paker.png'),'3f7cf7e1ad858900571140761ab53a044c5d9c964b4a4ebcd61fc908758963ea');
 assert.equal(hash('shared/paker-anim.webp'),'9b128266cecf358c254ed78903bfaa1f6fd82d20745d71a80946f052086d6093');
 assert.equal(hash(require('../package.json').build.win.icon),'b519535b8bedfcf2a5351331f5fe9e7607eb1336cde78601f545993ec34948b8');
 assert.equal(hash('android/app/src/main/res/drawable-nodpi/paker.png'),hash('shared/paker.png'));
 assert.ok(read('android/app/src/main/AndroidManifest.xml').toString().includes('android:icon="@mipmap/paker_launcher"'));
});
