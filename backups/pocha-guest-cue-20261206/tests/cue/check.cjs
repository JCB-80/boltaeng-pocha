const {chromium}=require('C:/Users/seo44/AppData/Local/Programs/Python/Python314/Lib/site-packages/playwright/driver/package');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const root=path.resolve(__dirname,'../../www');

async function main(){
  const browser=await chromium.launch({headless:true,
    executablePath:process.env.ProgramFiles+'/Google/Chrome/Application/chrome.exe',
    args:['--mute-audio','--disable-breakpad']});
  const report={scope:'Offline Chrome with a clean profile, virtual clock and touchscreen. No stored game state injected.',cases:[],errors:[]};
  try{
    const page=await browser.newPage({locale:'ko-KR',offline:true,isMobile:true,hasTouch:true,
      viewport:{width:320,height:568}});
    page.setDefaultTimeout(4000);
    page.on('pageerror',error=>report.errors.push(error.message));
    await page.clock.install({time:0});
    await page.clock.pauseAt(1000);
    await page.addInitScript(()=>{
      let seed=638;
      Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    });
    await page.goto(pathToFileURL(path.join(root,'index.html')).href);
    await page.locator('.lobby-play').tap();
    await page.locator('.guest[data-num="1"]').tap();
    const steps=await page.locator('#recipe li').evaluateAll(nodes=>nodes.map(n=>n.dataset.item));
    await page.locator('#normal-fire').tap();
    for(const id of steps)await page.locator('#tray [data-item="'+id+'"]').tap();
    let found=false;
    for(let i=0;i<120;i++){
      await page.clock.runFor(16);
      const state=await page.evaluate(()=>{
        const app=document.querySelector('#app');
        const guest=document.querySelector('.guest[data-num="1"]');
        const cue=guest.querySelector('.guest-cue');
        const now=document.querySelector('#now');
        return {good:app.dataset.heat==='good',
          cue:cue?.dataset.state??null,text:cue?.innerText??'',
          lowerVisible:getComputedStyle(now).visibility==='visible'};
      });
      if(state.good){
        assert.equal(state.cue,'now','The selected customer must show the same signal as the lower bar');
        assert(state.lowerVisible);
        assert.match(state.text,/지금/);
        found=true;
        break;
      }
    }
    assert(found,'Green target was never seen');
    report.cases.push({locale:'ko-KR',width:320,pass:true});
    assert.deepEqual(report.errors,[]);
    report.pass=true;
    await page.close();
  }finally{
    await browser.close();
    fs.writeFileSync(path.join(__dirname,'result.json'),JSON.stringify(report,null,2));
  }
  console.log('PASS');
}
main().catch(error=>{console.error(error);process.exitCode=1});
