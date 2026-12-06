const {chromium}=require('C:/Users/seo44/AppData/Local/Programs/Python/Python314/Lib/site-packages/playwright/driver/package');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const builds=[['baseline','I:/Projects/pocha-lobby-scene-20261206/www'],['candidate',path.resolve(__dirname,'../../www')]];
const out={scope:'Offline Chrome, synthetic touchscreen, fixed seed and virtual clock; normal entry, no saved state injected.',builds:{}};
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.ProgramFiles+'/Google/Chrome/Application/chrome.exe',args:['--mute-audio']});
  try{
    for(const [label,root] of builds){
      const page=await browser.newPage({locale:'ko-KR',offline:true,isMobile:true,hasTouch:true,viewport:{width:360,height:780}});
      await page.clock.install({time:0});await page.clock.pauseAt(1000);
      await page.addInitScript(()=>{let seed=638;Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)});
      await page.goto(pathToFileURL(path.join(root,'index.html')).href,{waitUntil:'domcontentloaded',timeout:20000});
      async function tap(selector){await page.locator(selector).first().tap();}
      const guest='#queue .guest[data-num="1"]';
      const wait=async()=>parseInt(await page.locator(guest+' .seconds').innerText(),10);
      await tap('.lobby-play');await tap(guest);
      const steps=await page.locator('#recipe li').evaluateAll(nodes=>nodes.map(n=>n.dataset.item));
      await tap((await page.locator('#normal-fire').isVisible())?'#normal-fire':'#pan-button');
      const options=await page.locator('#tray [data-item]').evaluateAll(nodes=>nodes.map(n=>n.dataset.item));
      const late=steps.find(x=>x!==steps[0]),decoy=options.find(x=>!steps.includes(x));
      assert(late&&decoy,'Need a different recipe step and an unrelated ingredient');
      const before=await wait();
      await tap('#tray [data-item="'+late+'"]');
      const wrongStep=await page.locator('#notice').innerText(),afterStep=await wait();
      assert.match(wrongStep,/순서 실수/);assert.equal(afterStep,before-2);
      await tap('#tray [data-item="'+decoy+'"]');
      const wrongItem=await page.locator('#notice').innerText(),afterItem=await wait();
      assert.match(wrongItem,/재료 실수/);assert.equal(afterItem,afterStep-2);
      assert.equal(await page.locator('#satisfaction-score').innerText(),'100');
      for(const id of steps)await tap('#tray [data-item="'+id+'"]');
      assert.equal(await page.locator('#app').getAttribute('data-phase'),'heat');
      for(let i=0;i<200&&!await page.locator('#now').isVisible();i++)await page.clock.runFor(16);
      assert(await page.locator('#now').isVisible());await tap(guest);
      const result={steps,before,afterStep,wrongStep,afterItem,wrongItem,
        satisfaction:await page.locator('#satisfaction-score').innerText(),
        income:await page.locator('#income').innerText(),phase:await page.locator('#app').getAttribute('data-phase')};
      assert.equal(result.phase,'pick');assert.equal(result.satisfaction,'100');
      out.builds[label]=result;await page.close();
    }
    assert.deepEqual(out.builds.candidate,out.builds.baseline,'Original and candidate must behave alike');
    out.pass=true;console.log('PASS wrong order, wrong ingredient and recovery match baseline');
  }finally{
    await browser.close();fs.writeFileSync(path.join(__dirname,'wrong-input.json'),JSON.stringify(out,null,2));
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
