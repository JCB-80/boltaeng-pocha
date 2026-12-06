const {chromium}=require('C:/Users/seo44/AppData/Local/Programs/Python/Python314/Lib/site-packages/playwright/driver/package');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../www');
const guest=n=>'.guest[data-num="'+n+'"]';

async function main(){
  const browser=await chromium.launch({headless:true,
    executablePath:process.env.ProgramFiles+'/Google/Chrome/Application/chrome.exe',
    args:['--mute-audio','--disable-breakpad']});
  const result={scope:'Offline Chrome, normal game entry, virtual clock, touchscreen. No stored game state injected.',cases:[]};
  try{
    for(const scale of [100,200]){
      const page=await browser.newPage({locale:'ko-KR',offline:true,isMobile:true,hasTouch:true,
        viewport:{width:320,height:568}});
      page.setDefaultTimeout(10000);
      await page.clock.install({time:0});
      await page.clock.pauseAt(1000);
      await page.addInitScript(()=>{let seed=638;Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);});
      await page.goto(pathToFileURL(path.join(root,'index.html')).href,{waitUntil:'domcontentloaded'});
      await page.evaluate(size=>{document.documentElement.style.fontSize=size+'%';},scale);
      async function tap(selector){
        const node=page.locator(selector).first();
        await node.scrollIntoViewIfNeeded();
        const rect=await node.boundingBox();
        const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
        assert(await node.evaluate((el,p)=>el.contains(document.elementFromPoint(p.x,p.y)),{x,y}),'Blocked '+selector);
        await page.touchscreen.tap(x,y);
      }
      async function order(n){
        await tap(guest(n));
        const items=await page.locator('#recipe li').evaluateAll(nodes=>nodes.map(n=>n.dataset.item));
        if(await page.locator('#normal-fire').isVisible())await tap('#normal-fire');else await tap('#pan-button');
        for(const item of items)await tap('#tray [data-item="'+item+'"]');
      }
      async function good(n){
        for(let i=0;i<200;i++){
          await page.clock.runFor(16);
          if(await page.locator('#app').getAttribute('data-heat')==='good'){
            assert.equal(await page.locator(guest(n)+' .guest-cue').getAttribute('data-state'),'now');
            return;
          }
        }
        throw Error('Target not reached');
      }
      await tap('.lobby-play');
      await tap(guest(1));
      const items=await page.locator('#recipe li').evaluateAll(nodes=>nodes.map(n=>n.dataset.item));
      await tap('#normal-fire');
      await page.clock.fastForward(5000);
      await page.clock.fastForward(8000);
      assert.equal(await page.locator('#queue .guest').count(),4);
      for(const item of items)await tap('#tray [data-item="'+item+'"]');
      await good(1);
      await tap('#pan-button');
      assert.equal(await page.locator(guest(1)).getAttribute('data-plate'),'ready');
      assert.equal(await page.locator('#income').innerText(),'0');
      await order(4);
      await good(4);
      assert.equal(await page.locator(guest(1)+' .guest-cue').isVisible(),false);
      const cue=await page.locator(guest(4)+' .guest-cue').boundingBox();
      assert(cue.x>=0&&cue.x+cue.width<=320);
      const collisions=await page.locator(guest(4)+' .guest-cue').evaluate(cue=>{
        const r=cue.getBoundingClientRect();
        return Array.from(document.querySelectorAll('#time,#income,#combo,#satisfaction,#pause,#queue .number,#queue .seconds'))
          .filter(node=>{
            const b=node.getBoundingClientRect();
            return b.width>0&&b.height>0&&r.x<b.right&&r.right>b.x&&r.y<b.bottom&&r.bottom>b.y;
          }).map(node=>node.id||node.className);
      });
      assert.deepEqual(collisions,[],'The cue must not cover controls or customer timers');
      await page.screenshot({path:path.join(__dirname,'rightmost-'+scale+'.png'),animations:'disabled'});
      await tap(guest(1));
      assert.equal(await page.locator('#income').innerText(),'0');
      assert.equal(await page.locator('#satisfaction-score').innerText(),'100');
      await good(4);
      await tap(guest(4));
      assert.notEqual(await page.locator('#income').innerText(),'0');
      assert.equal(await page.locator(guest(1)).getAttribute('data-plate'),'ready');
      await tap(guest(1));
      await good(1);
      await tap(guest(1));
      assert.equal(await page.locator('#combo').innerText(),'2');
      assert.equal(await page.locator('#satisfaction-score').innerText(),'100');
      result.cases.push({scale,pass:true});
      await page.close();
    }
    result.pass=true;
  }finally{
    await browser.close();
    fs.writeFileSync(path.join(__dirname,'edges.json'),JSON.stringify(result,null,2));
  }
  console.log('PASS rightmost, wrong customer, held plate and cue transfer');
}
main().catch(error=>{console.error(error);process.exitCode=1});
