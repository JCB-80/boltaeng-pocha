const {chromium}=require('C:/Users/seo44/AppData/Local/Programs/Python/Python314/Lib/site-packages/playwright/driver/package');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const root=path.resolve(__dirname,'../../www');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.ProgramFiles+'/Google/Chrome/Application/chrome.exe',args:['--mute-audio']});
  try{
    const page=await browser.newPage({locale:'ko-KR',offline:true,isMobile:true,hasTouch:true,viewport:{width:360,height:780}});
    await page.goto(pathToFileURL(path.join(root,'index.html')).href,{waitUntil:'load',timeout:20000});
    await page.evaluate(()=>Promise.all(Array.from(document.images).filter(img=>img.src).map(img=>img.decode().catch(()=>{}))));
    await page.screenshot({path:path.join(__dirname,'lobby-candidate-360.png'),animations:'disabled'});
    console.log('Captured candidate lobby, 360x780 CSS px, offline headless Chrome.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
