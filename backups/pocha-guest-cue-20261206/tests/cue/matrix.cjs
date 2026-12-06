const {chromium}=require('C:/Users/seo44/AppData/Local/Programs/Python/Python314/Lib/site-packages/playwright/driver/package');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const mode=process.argv[2]||'after';
const root=mode==='before'?'I:/Projects/pocha-lobby-scene-20261206/www':path.resolve(__dirname,'../../www');
const sizes=[{width:320,height:568,scale:100},{width:360,height:780,scale:100},
  {width:412,height:915,scale:100},{width:320,height:568,scale:200}];
const words={ko:{soon:'곧!',now:'지금!',retry:'다시'},en:{soon:'Soon!',now:'Now!',retry:'retry'},
  ja:{soon:'もうすぐ！',now:'今！',retry:'もう一度'}};
const report={scope:'Offline Chrome, clean profile, virtual clock, real local entry and touchscreen. A four-person queue is reached in the ordinary game.',mode,cases:[],errors:[]};
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const hashes=()=>Object.fromEntries(fs.readdirSync(root).filter(f=>/\.(html|css|js)$/.test(f)).map(f=>[f,hash(path.join(root,f))]));
const guest=n=>'.guest[data-num="'+n+'"]';

async function main(){
  const browser=await chromium.launch({headless:true,executablePath:process.env.ProgramFiles+'/Google/Chrome/Application/chrome.exe',
    args:['--mute-audio','--disable-breakpad']});
  report.browser=browser.version();
  report.source=hashes();
  try{
    const locales=process.argv[3]?[process.argv[3]]:['ko-KR','en-US','ja-JP'];
    const selectedSizes=process.argv[4]?sizes.filter(s=>s.width===Number(process.argv[4])&&s.scale===Number(process.argv[5]||100)):sizes;
    for(const locale of locales)for(const config of selectedSizes){
      const page=await browser.newPage({locale,offline:true,isMobile:true,hasTouch:true,viewport:{width:config.width,height:config.height}});
      page.setDefaultTimeout(12000);
      page.on('pageerror',e=>report.errors.push(e.message));
      await page.clock.install({time:0});
      await page.clock.pauseAt(1000);
      await page.addInitScript(()=>{
        let seed=638;Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
      });
      await page.goto(pathToFileURL(path.join(root,'index.html')).href,{waitUntil:'domcontentloaded',timeout:20000});
      await page.evaluate(scale=>{document.documentElement.style.fontSize=scale+'%';},config.scale);
      const text=words[locale.slice(0,2)];
      const entry={locale,...config,screens:[],seen:{forwardSoon:false,forwardNow:false,backwardSoon:false,backwardNow:false}};
      async function tap(selector){
        const n=page.locator(selector).first();
        await n.scrollIntoViewIfNeeded();
        const r=await n.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
        assert(await n.evaluate((el,p)=>el.contains(document.elementFromPoint(p.x,p.y)),{x,y}),'Blocked '+selector);
        await page.touchscreen.tap(x,y);
      }
      async function picture(name){
        const file=[mode,locale,config.width,config.scale,name].join('-')+'.png';
        await page.evaluate(()=>Promise.all(Array.from(document.images)
          .filter(img=>img.src&&img.getBoundingClientRect().width).map(img=>img.decode())));
        await page.screenshot({path:path.join(__dirname,file),animations:'disabled'});
        entry.screens.push({name,file,sha256:hash(path.join(__dirname,file))});
      }
      await tap('.lobby-play');
      await tap(guest(1));
      const steps=await page.locator('#recipe li').evaluateAll(nodes=>nodes.map(n=>n.dataset.item));
      await tap('#normal-fire');
      await page.clock.fastForward(5000);
      await page.clock.fastForward(8000);
      assert.equal(await page.locator('#queue .guest').count(),4);
      for(const id of steps)await tap('#tray [data-item="'+id+'"]');
      assert.equal(await page.locator('#app').getAttribute('data-phase'),'heat');
      await tap(guest(2));
      assert.equal(await page.locator('#satisfaction-score').innerText(),'100');
      await tap(guest(1));
      assert.equal(await page.locator('#satisfaction-score').innerText(),'95');
      if(mode==='after')assert((await page.locator('#notice').innerText()).includes(text.retry));
      await picture('miss');
      let previous=0,soonPhoto=false,nowPhoto=false;
      for(let i=0;i<220;i++){
        await page.clock.runFor(16);
        const state=await page.evaluate(()=>{
          const app=document.querySelector('#app'),track=document.querySelector('#heat-track');
          const lower=document.querySelector('#now'),cue=document.querySelector('.guest[data-num="1"] .guest-cue');
          const value=key=>Number.parseFloat(track.style.getPropertyValue('--'+key));
          const box=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
          const overlap=(a,b)=>a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y;
          const labels=Array.from(document.querySelectorAll('#queue .seconds,#queue .number,#queue .order-name,#time,#income,#combo,#satisfaction,#pause'))
            .filter(el=>el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0);
          const cb=cue?box(cue):null;
          return {good:app.dataset.heat==='good',lowerVisible:getComputedStyle(lower).visibility==='visible',
            position:value('position'),start:value('start'),width:value('zone'),
            cue:cue?.dataset.state??null,cueText:cue?.textContent??'',cueBox:cb,
            cueShape:cue?getComputedStyle(cue,'::before').content:null,
            collisions:cb&&cb.width>0?labels.filter(el=>overlap(cb,box(el))).map(el=>({id:el.id,classes:el.className,box:box(el)})):[],
            otherCues:Array.from(document.querySelectorAll('.guest:not([data-num="1"]) .guest-cue'))
              .filter(el=>getComputedStyle(el).display!=='none').length};
        });
        assert.equal(state.good,state.lowerVisible);
        const forward=state.position>=previous;
        const distance=forward?state.start-state.position:state.position-(state.start+state.width);
        const near=distance>0&&distance*1.32/100<=.25;
        if(mode==='after'){
          assert.equal(state.cue,state.good?'now':near?'soon':'none','Customer cue timing');
          assert.equal(state.otherCues,0,'Only selected customer displays cue');
          if(state.cue==='soon')assert.equal(state.cueText,text.soon);
          if(state.cue==='now')assert.equal(state.cueText,text.now);
          if(state.cue!=='none'){
            const r=state.cueBox;
            assert(r.x>=0&&r.right<=config.width&&r.y>=0&&r.bottom<=config.height,'Cue inside window '+locale+' '+config.width+' '+config.scale+' '+JSON.stringify(r));
            if(state.collisions.length)await picture('collision');
            assert.deepEqual(state.collisions,[],'No overlap with customer number, time, order or HUD: '+JSON.stringify({locale,config,cue:state.cue,cueBox:state.cueBox}));
          }
        }
        if(near){entry.seen[forward?'forwardSoon':'backwardSoon']=true;if(!soonPhoto){await picture('soon');soonPhoto=true;}}
        if(state.good){entry.seen[forward?'forwardNow':'backwardNow']=true;if(!nowPhoto){await picture('now');nowPhoto=true;}}
        previous=state.position;
        if(Object.values(entry.seen).every(Boolean)&&state.good&&!forward)break;
      }
      assert(Object.values(entry.seen).every(Boolean),'Both directions');
      assert.equal(await page.locator('#app').getAttribute('data-heat'),'good');
      await tap(guest(1));
      assert.equal(await page.locator('#income').innerText(),'350');
      assert.equal(await page.locator('#combo').innerText(),'1');
      assert.equal(await page.locator('#satisfaction-score').innerText(),'95');
      assert.equal(await page.locator('#app').getAttribute('data-phase'),'pick');
      await picture('served');
      entry.pass=true;
      report.cases.push(entry);
      await page.close();
    }
    assert.deepEqual(report.errors,[]);
    assert.deepEqual(hashes(),report.source);
    report.pass=true;
  }finally{
    await browser.close();
    fs.writeFileSync(path.join(__dirname,mode+'.json'),JSON.stringify(report,null,2));
  }
  console.log('PASS '+mode+' '+report.cases.length+' views');
}
main().catch(error=>{console.error(error);process.exitCode=1});
