const {chromium,webkit}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const narration=require("../data/narration.json");
const catalog=require("../data/route.json");
const url=process.env.PUBLIC_PREVIEW_URL;
if(!url)throw new Error("PUBLIC_PREVIEW_URL must be an explicitly selected test preview, never production");
if(!url.includes("cosmos-route-acceptance"))throw new Error("Refusing non-preview host");
const results=[];
(async()=>{
  for(const engine of [chromium,webkit]){
    console.log("Checking HTTPS preview:",engine.name());
    const executablePath=engine===chromium?process.env.CHROMIUM_PATH:process.env.WEBKIT_PATH;
    const browser=await engine.launch({headless:true,...(executablePath?{executablePath}:{})});
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
    const page=await context.newPage();
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.goto(url);
    await page.waitForFunction(()=>document.body.classList.contains("is-ready"));
    await page.locator("#cosmosSplash").waitFor({state:"hidden"});
    assert.equal(await page.evaluate(()=>APP_RELEASE),catalog.releaseId);
    assert((await page.title()).includes("ТЕСТ"));
    await page.waitForFunction(()=>offlineReady||document.getElementById("offlineStatus").textContent.includes("прервана"),null,{timeout:120000});
    const retried=await page.evaluate(()=>!offlineReady);
    if(retried) {
      await page.locator("#offlineRetry").click();
      await page.waitForFunction(()=>offlineReady,null,{timeout:120000});
    }
    await context.setOffline(true);
    await page.reload();
    await page.waitForFunction(()=>document.body.classList.contains("is-ready"));
    await page.locator("#cosmosSplash").waitFor({state:"hidden"});
    await page.locator("#selectionScreen [data-guide-audio]").click();
    await page.waitForFunction(()=>guideAudioPlayer.readyState>=2&&!guideAudioPlayer.paused&&guideAudioPlayer.src.endsWith("/welcome.mp3"));
    const hashes=await page.evaluate(async records=>{
      const hashes={};
      for(const record of records){
        const bytes=await(await fetch(record.file)).arrayBuffer();
        hashes[record.id]=[...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))].map(x=>x.toString(16).padStart(2,"0")).join("");
      }
      return hashes;
    },narration.records);
    for(const record of narration.records)assert.equal(hashes[record.id],record.sha256,record.file);
    await page.goto(new URL("index.html",url).href);
    await page.waitForFunction(()=>document.body.classList.contains("is-ready"));
    await page.locator("#cosmosSplash").waitFor({state:"hidden"});
    assert(await page.locator("#selectionScreen").isVisible(),"PWA manifest start_url works offline too");
    await context.setOffline(false);
    await page.goto(new URL("reports/staff-route-2/",url).href);
    assert.equal(await page.locator("figure").count(),62);
    assert((await page.textContent("body")).includes("Все 20 MP3"));
    await page.goto(new URL("reports/staff-route-2/audio.html",url).href);
    assert.equal(await page.locator("audio").count(),20);
    assert.deepEqual(errors,[]);
    results.push({engine:engine.name(),url,release:catalog.releaseId,https:true,
      offlineReload:true,manifestStartUrlOffline:true,all20Hashes:true,welcomePlayback:true,visualReport62Figures:true,audioReport20Players:true,
      networkRetry:retried,physicalDevice:false,passed:true});
    await browser.close();
  }
  fs.writeFileSync("output/staff-route-2/preview-smoke-results.json",JSON.stringify(results,null,2));
  console.log("PASS deployed HTTPS preview:",results);
})().catch(error=>{console.error(error);process.exit(1);});
