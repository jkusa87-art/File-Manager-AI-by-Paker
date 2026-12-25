const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');

test('Paker catalog avatar, native icon and local animation match reviewed assets',()=>{
 const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p));
 const hash=p=>crypto.createHash('sha256').update(read(p)).digest('hex');
 assert.equal(hash('shared/paker.png'),'5bd14c758e1f9ef969ead837910f8cfb41d87178435b246590a93cab0666cdf5');
 assert.equal(hash('shared/paker-anim.webp'),'c75eb5be5db16ace39479d40e9b828420812b3c18ebc74eaf8db701d3efe505e');
 assert.equal(hash(require('../package.json').build.win.icon),'8821bf1d9c1714822aaad04657da144f82578028a4537c3c941f4d39eae3e44f');
 assert.equal(hash('android/app/src/main/res/drawable-nodpi/paker.png'),hash('shared/paker.png'));
 assert.ok(read('android/app/src/main/AndroidManifest.xml').toString().includes('android:icon="@mipmap/paker_launcher"'));
});
