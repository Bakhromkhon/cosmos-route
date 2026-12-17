const {chromium}=require("playwright");
const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const {execFileSync}=require("node:child_process");
const assert=require("node:assert/strict");
const root=path.resolve(__dirname,".."),out=path.join(root,"output/staff-route-2");
const legacy=new Map(["index.html","css/app.css","js/main.js","data/route.js","data/route.json","sw.js","manifest.webmanifest.json"].map(file=>
  [file,execFileSync("git",["show",`a1bcf50:${file}`],{cwd:root})]));
const server=http.createServer((req,res)=>{
  const file=decodeURIComponent(new URL(req.url,"http://localhost").pathname).slice(1)||"index.html";
  if(file.includes("..")){res.writeHead(404).end();return;}
  try{
    const bytes=legacy.get(file)||fs.readFileSync(path.join(root,file));
    const mime={".html":"text/html",".css":"text/css",".js":"application/javascript",".json":"application/json",
      ".svg":"image/svg+xml",".webp":"image/webp",".jpg":"image/jpeg",".woff2":"font/woff2",".mp3":"audio/mpeg"};
    res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream"}).end(bytes);
  }catch{res.writeHead(404).end();}
});
async function shot(page,name){
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  await page.screenshot({path:path.join(out,`${name}.png`)});
}
async function ready(page){await page.waitForFunction(()=>document.body.classList.contains("is-ready"));await page.locator("#cosmosSplash").waitFor({state:"hidden"});}
async function checks(page){for(const label of await page.locator(".check-card").all())if(!await label.locator("input").isChecked())await label.click();}
async function photo(page){await page.waitForFunction(()=>{
  const img=document.getElementById("stepImage");
  return img.complete&&img.naturalWidth>1&&img.currentSrc.includes(steps[currentStepIndex].image.split("/").pop().replace(".jpg",""));
});await page.locator("#stepImage").evaluate(img=>img.decode());}
(async()=>{
  await new Promise(resolve=>server.listen(8767,"127.0.0.1",resolve));
  const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:"reduce"});
  const page=await context.newPage();
  await page.goto("http://127.0.0.1:8767/");await ready(page);await shot(page,"old-start");
  await checks(page);await page.locator("#startRouteButton").click();
  for(let i=0;i<10;i++){await photo(page);await shot(page,`old-${String(i+1).padStart(2,"0")}`);if(i<9)await page.locator("#nextButton").click();}
  await page.goto("http://127.0.0.1:8765/");await ready(page);
  await page.locator('[data-route-id="swedish-line"]').click();await shot(page,"ready-swedish");
  await checks(page);await page.locator("#startRouteButton").click();
  for(let i=0;i<11;i++){await photo(page);await shot(page,`swedish-${String(i+1).padStart(2,"0")}`);await page.locator("#nextButton").click();}
  await shot(page,"finish-swedish");
  await page.locator("#completionScreen [data-route-home]").click();
  await page.locator('[data-route-id="banquet-green-5"]').click();await shot(page,"ready-banquet");
  const motion=await browser.newPage({viewport:{width:390,height:844},reducedMotion:"no-preference"});
  await motion.goto("http://127.0.0.1:8765/");await ready(motion);
  await motion.evaluate(()=>{selectRoute("banquet-green-5");showScreen("nav");currentStepIndex=18;renderStep();});
  await photo(motion);
  await motion.evaluate(()=>showCompletion());
  const animations=await motion.locator(".completion-icon").evaluate(e=>e.getAnimations().map(a=>a.effect.getTiming().duration));
  assert(animations.includes(900),"completion seal animation present");
  await shot(motion,"completion-motion");
  await motion.evaluate(async()=>{await Promise.all(document.getAnimations().map(a=>a.finished.catch(()=>{})));});
  await shot(motion,"completion-settled");
  fs.writeFileSync(path.join(out,"comparison-results.json"),JSON.stringify({engine:"chromium",width:390,legacyScreens:11,
    swedishScreens:11,readinessScreens:2,completionScreens:2,animationDurationMs:900,physicalDevice:false,passed:true},null,2));
  await browser.close();server.close();console.log("PASS full old/new screenshots and completion animation");
})().catch(error=>{console.error(error);server.close();process.exit(1);});
