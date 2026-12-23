const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({locale:'pl-PL',viewport:{width:320,height:690}});
  await page.addInitScript(()=>{window.AndroidFiles={request(){throw new Error('No requests allowed')}}});
  await page.goto(pathToFileURL(path.resolve('shared/index.html')).href);
  await page.locator('#ai').click();
  let n=0;
  for(const lang of await page.locator('#lang option').evaluateAll(o=>o.map(x=>x.value).filter(x=>x!=='system'))){
   await page.evaluate(([i,v])=>{const s=document.getElementById(i);s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));},['lang',lang]);
   for(const theme of ['dark','light']){
    await page.evaluate(([i,v])=>{const s=document.getElementById(i);s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));},['theme',theme]);
    await page.locator('#packOpen').click();
    const m=await page.evaluate(()=>{
     const d=document.getElementById('packDialog'),list=document.querySelector('#packList');
     return [d.scrollWidth-d.clientWidth,list.scrollWidth-list.clientWidth,document.documentElement.scrollWidth-window.innerWidth,document.getElementById('packSave').getBoundingClientRect().bottom];
    });
    if(m[0]>1||m[1]>1||m[2]>1||m[3]>690)throw Error(JSON.stringify({lang,theme,overflow:m}));
    await page.locator('#packCancel').click();n++;
   }
  }
  assert.equal(n,28);
  console.log('Validated layouts',n);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
