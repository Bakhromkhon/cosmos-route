const {chromium,webkit} = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const results=[];
(async () => {
  for (const engine of [chromium,webkit]) {
    const executablePath = engine === chromium ? process.env.CHROMIUM_PATH : process.env.WEBKIT_PATH;
    const browser = await engine.launch({headless:true,...(executablePath?{executablePath}:{})});
    for (const viewport of [{width:320,height:568},{width:844,height:390},{width:1280,height:900}]) {
      const page = await browser.newPage({viewport,reducedMotion:"no-preference"});
      await page.goto("http://127.0.0.1:8765/");
      await page.waitForFunction(()=>document.body.classList.contains("is-ready"));
      await page.locator("#cosmosSplash").waitFor({state:"hidden"});
      assert(await page.locator("#selectionScreen").isVisible());
      await page.locator('[data-route-id="banquet-green-5"]').click();
      for (const label of await page.locator(".check-card").all()) await label.click();
      await page.locator("#startRouteButton").click();
      await page.evaluate(()=>{currentStepIndex=18;renderStep();});
      await page.waitForFunction(()=>stepImage.complete&&stepImage.naturalWidth>1);
      await page.locator("#nextButton").click();
      assert.equal(await page.locator("#completionDestination").textContent(),"GREEN 5");
      const color=await page.locator("#completionDestination").evaluate(e=>getComputedStyle(e).color);
      assert.notEqual(color,"rgb(255, 255, 255)");
      const widths=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
      assert(widths[0]<=widths[1]);
      await page.locator("#completionScreen [data-route-home]").click();
      assert(await page.locator("#selectionScreen").isVisible());
      results.push({engine:engine.name(),viewport,fullSplash:true,readinessReachable:true,completionReachable:true,passed:true});
      await page.close();
    }
    await browser.close();
  }
  fs.writeFileSync("output/staff-route-2/layout-results.json",JSON.stringify(results,null,2));
  console.log("PASS full animated splash, short screens, landscape, desktop:",results.length);
})().catch(error=>{console.error(error);process.exit(1);});
