const {chromium,webkit} = require("playwright");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root=path.resolve(__dirname,"..");
let release="73", broken=false;
const results=[];
function transform(text) {
  return text.replaceAll("?v=73",`?v=${release}`)
    .replaceAll('APP_RELEASE = "73"',`APP_RELEASE = "${release}"`)
    .replaceAll("RELEASE_ID = '73'",`RELEASE_ID = '${release}'`)
    .replaceAll('"releaseId": "73"',`"releaseId": "${broken ? "invalid" : release}"`);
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
    release="73";broken=false;
    const executablePath=engine===chromium?process.env.CHROMIUM_PATH:process.env.WEBKIT_PATH;
    const browser=await engine.launch({headless:true,...(executablePath?{executablePath}:{})});
    const context=await browser.newContext({reducedMotion:"reduce"});
    const page=await context.newPage();
    await page.goto("http://127.0.0.1:8768/");
    await ready(page,"73");
    const sibling=await context.newPage();
    await sibling.goto("http://127.0.0.1:8768/");
    await ready(sibling,"73");
    release="74";
    assert.equal(await page.evaluate(async()=> (await (await fetch("./data/route.json")).json()).releaseId),"73");
    assert.equal(await page.evaluate(async()=> (await (await fetch("./data/route.json?network-probe")).json()).releaseId),"74");
    assert((await page.evaluate(async()=> (await (await fetch("./index.html")).text()))).includes("?v=73"));
    await page.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update();});
    await page.locator("#updateBanner").waitFor({state:"visible"});
    await page.evaluate(()=>{offlineReady=false;navigator.serviceWorker.controller.postMessage({type:"WARM_UP"});});
    await page.waitForFunction(()=>offlineReady);
    assert((await page.evaluate(async()=>await caches.keys())).includes("cosmos-route-v74-shell"));
    await context.setOffline(true);
    await page.locator("#refreshAppButton").click();
    await ready(page,"74",false);
    await page.evaluate(()=>{selectRoute("banquet-green-5");showScreen("nav");renderStep();});
    await page.waitForFunction(()=>stepImage.complete&&stepImage.naturalWidth>1);
    assert.equal(await sibling.evaluate(()=>APP_RELEASE),"73","already-open tab retains its loaded UI");
    // A bad installation must not replace the active release.
    await context.setOffline(false);
    await page.evaluate(()=>requestBackgroundWarmUp());
    await page.waitForFunction(()=>offlineReady,null,{timeout:60000});
    release="75";broken=true;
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
    await ready(page,"74");
    // Forward rollback: older accepted payload is served under a NEW generation.
    await context.setOffline(false);
    release="76";broken=false;
    await page.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update();});
    await page.locator("#updateBanner").waitFor({state:"visible"});
    await page.locator("#refreshAppButton").click();
    await ready(page,"76");
    await context.setOffline(true);
    await page.reload();
    await ready(page,"76");
    results.push({engine:engine.name(),immutableShell:true,waitingGenerationRetained:true,
      failedInstallRetainsActive:true,multipleTabs:true,offlineActivation:true,forwardRollback:true,passed:true});
    await browser.close();
  }
  fs.writeFileSync("output/staff-route-2/cache-safety-results.json",JSON.stringify(results,null,2));
  console.log("PASS cache safety:",results);
  server.close();
})().catch(error=>{console.error(error);server.close();process.exit(1);});
