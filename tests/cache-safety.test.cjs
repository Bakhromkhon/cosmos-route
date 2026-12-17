const {chromium,webkit} = require("playwright");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root=path.resolve(__dirname,"..");
const initial = require("../data/route.json").releaseId;
const next = String(Number(initial)+1), failed = String(Number(initial)+2), rollback = String(Number(initial)+3);
let release=initial, broken=false;
const results=[];
function transform(text) {
  return text.replaceAll(`?v=${initial}`,`?v=${release}`)
    .replaceAll(`APP_RELEASE = "${initial}"`,`APP_RELEASE = "${release}"`)
    .replaceAll(`RELEASE_ID = '${initial}'`,`RELEASE_ID = '${release}'`)
    .replaceAll(`"releaseId": "${initial}"`,`"releaseId": "${broken ? "invalid" : release}"`);
}
const server=http.createServer((req,res)=>{
  const file=decodeURIComponent(new URL(req.url,"http://localhost").pathname).slice(1)||"index.html";
  if(file.includes("..")) {res.writeHead(404).end();return;}
  try {
    let bytes=fs.readFileSync(path.join(root,file));
    const ext=path.extname(file);
    if([".html",".js",".json",".css"].includes(ext)) bytes=Buffer.from(transform(bytes.toString()));
    const types={".html":"text/html",".js":"application/javascript",".json":"application/json",".css":"text/css",".mp3":"audio/mpeg"};
    res.writeHead(200,{"Content-Type":types[ext]||"application/octet-stream","Cache-Control":"no-store"}).end(bytes);
  }catch{res.writeHead(404).end();}
});
async function ready(page,id,preload=true) {
  await page.waitForFunction(id=>typeof APP_RELEASE!=="undefined"&&APP_RELEASE===id&&document.body.classList.contains("is-ready"),id);
  await page.locator("#cosmosSplash").waitFor({state:"hidden"});
  if(preload) await page.waitForFunction(()=>offlineReady,null,{timeout:60000});
}
(async()=>{
  await new Promise(resolve=>server.listen(8768,"127.0.0.1",resolve));
  for(const engine of [chromium,webkit]) {
    release=initial;broken=false;
    const executablePath=engine===chromium?process.env.CHROMIUM_PATH:process.env.WEBKIT_PATH;
    const browser=await engine.launch({headless:true,...(executablePath?{executablePath}:{})});
    const context=await browser.newContext({reducedMotion:"reduce"});
    const page=await context.newPage();
    await page.goto("http://127.0.0.1:8768/");
    await ready(page,initial);
    const sibling=await context.newPage();
    await sibling.goto("http://127.0.0.1:8768/");
    await ready(sibling,initial);
    release=next;
    assert.equal(await page.evaluate(async()=> (await (await fetch("./data/route.json")).json()).releaseId),initial);
    assert.equal(await page.evaluate(async()=> (await (await fetch("./data/route.json?network-probe")).json()).releaseId),next);
    assert((await page.evaluate(async()=> (await (await fetch("./index.html")).text()))).includes(`?v=${initial}`));
    await page.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update();});
    await page.locator("#updateBanner").waitFor({state:"visible"});
    await page.evaluate(()=>{offlineReady=false;navigator.serviceWorker.controller.postMessage({type:"WARM_UP",releaseId:APP_RELEASE});});
    await page.waitForFunction(()=>offlineReady);
    assert((await page.evaluate(async()=>await caches.keys())).includes(`cosmos-route-v${next}-shell`));
    await context.setOffline(true);
    await page.locator("#refreshAppButton").click();
    await ready(page,next,false);
    await page.evaluate(()=>{selectRoute("banquet-green-5");showScreen("nav");renderStep();});
    await page.waitForFunction(()=>stepImage.complete&&stepImage.naturalWidth>1);
    assert.equal(await sibling.evaluate(()=>APP_RELEASE),initial,"already-open tab retains its loaded UI");
    // A bad installation must not replace the active release.
    await context.setOffline(false);
    await page.evaluate(()=>requestBackgroundWarmUp());
    await page.waitForFunction(()=>offlineReady,null,{timeout:60000});
    release=failed;broken=true;
    await page.evaluate(async()=>{
      window.failedInstall=false;
      const registration=await navigator.serviceWorker.getRegistration();
      registration.addEventListener("updatefound",()=>{
        const worker=registration.installing;
        worker.addEventListener("statechange",()=>{if(worker.state==="redundant") window.failedInstall=true;});
      });
      await registration.update();
    });
    await page.waitForFunction(()=>window.failedInstall);
    await context.setOffline(true);
    await page.reload();
    await ready(page,next);
    // Forward rollback: older accepted payload is served under a NEW generation.
    await context.setOffline(false);
    release=rollback;broken=false;
    await page.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update();});
    await page.locator("#updateBanner").waitFor({state:"visible"});
    await page.locator("#refreshAppButton").click();
    await ready(page,rollback);
    await context.setOffline(true);
    await page.reload();
    await ready(page,rollback);
    results.push({engine:engine.name(),immutableShell:true,waitingGenerationRetained:true,
      failedInstallRetainsActive:true,multipleTabs:true,offlineActivation:true,forwardRollback:true,passed:true});
    await browser.close();
  }
  fs.writeFileSync("output/staff-route-2/cache-safety-results.json",JSON.stringify(results,null,2));
  console.log("PASS cache safety:",results);
  server.close();
})().catch(error=>{console.error(error);server.close();process.exit(1);});
