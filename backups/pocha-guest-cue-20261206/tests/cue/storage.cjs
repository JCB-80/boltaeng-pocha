const {chromium}=require('C:/Users/seo44/AppData/Local/Programs/Python/Python314/Lib/site-packages/playwright/driver/package');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const original='I:/Projects/pocha-lobby-scene-20261206/www/index.html';
const candidate=path.resolve(__dirname,'../../www/index.html');
const guest=n=>'.guest[data-num="'+n+'"]';
async function main(){
  const browser=await chromium.launch({headless:true,
    executablePath:process.env.ProgramFiles+'/Google/Chrome/Application/chrome.exe',
    args:['--mute-audio','--disable-breakpad']});
  const result={method:'Offline Chrome with real entry points and a clean isolated profile. No saved state injected.'};
  try{
    const page=await browser.newPage({locale:'ko-KR',offline:true,isMobile:true,hasTouch:true,
      viewport:{width:360,height:780}});
    page.setDefaultTimeout(10000);
    await page.clock.install({time:0});await page.clock.pauseAt(1000);
    await page.addInitScript(()=>{let seed=638;Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);});
    async function open(file){await page.goto(pathToFileURL(file).href,{waitUntil:'domcontentloaded',timeout:20000});}
    async function tap(selector){await page.locator(selector).first().tap();}
    async function cook(n){
      await tap(guest(n));
      const items=await page.locator('#recipe li').evaluateAll(nodes=>nodes.map(x=>x.dataset.item));
      await tap((await page.locator('#normal-fire').isVisible())?'#normal-fire':'#pan-button');
      for(const id of items)await tap('#tray [data-item="'+id+'"]');
    }
    async function serve(n){
      for(let i=0;i<200&&!await page.locator('#now').isVisible();i++)await page.clock.runFor(16);
      assert(await page.locator('#now').isVisible());
      await tap(guest(n));
    }
    await open(original);
    await tap('.lobby-profile summary');
    await page.locator('.lobby-form input').fill('별밤');
    await tap('.lobby-form button');
    assert.equal(await page.locator('.lobby-name').innerText(),'별밤');
    await tap('.lobby-play');
    await cook(1);
    await tap(guest(1));
    assert.equal(await page.locator('#satisfaction-score').innerText(),'95');
    await serve(1);
    assert.equal(await page.locator('#income').innerText(),'350');
    await tap('#pause');await tap('#to-lobby');
    const before=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage)
      .filter(k=>k.startsWith('pocha-satisfaction-v1:')).map(k=>[k,localStorage.getItem(k)])));
    await open(candidate);
    assert.equal(await page.locator('.lobby-name').innerText(),'별밤');
    assert.equal(await page.locator('.lobby-total').innerText(),'₩350');
    assert.equal(await page.locator('.lobby-play').innerText(),'계속하기');
    await tap('.lobby-play');
    assert.equal(await page.locator('#satisfaction-score').innerText(),'95');
    await cook(2);
    await serve(2);
    assert.equal(await page.locator('#income').innerText(),'763');
    assert.equal(await page.locator('#satisfaction-score').innerText(),'95');
    await tap('#pause');await tap('#to-lobby');
    assert.equal(await page.locator('.lobby-total').innerText(),'₩763');
    const after=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage)
      .filter(k=>k.startsWith('pocha-satisfaction-v1:')).map(k=>[k,localStorage.getItem(k)])));
    assert.deepEqual(after,before,'Candidate should never overwrite prior saved data');
    await open(original);
    assert.equal(await page.locator('.lobby-total').innerText(),'₩350');
    await tap('.lobby-play');
    assert.equal(await page.locator('#satisfaction-score').innerText(),'95');
    result.pass=true;
    result.initialIncome=350;result.candidateIncome=763;result.originalIncome=350;result.satisfaction=95;
  }finally{
    await browser.close();
    fs.writeFileSync(path.join(__dirname,'storage.json'),JSON.stringify(result,null,2));
  }
  console.log('PASS isolated save and original-data preservation');
}
main().catch(e=>{console.error(e);process.exitCode=1});
