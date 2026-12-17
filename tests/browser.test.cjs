/* NODE_PATH=<directory containing playwright> node tests/browser.test.cjs */
const { chromium, webkit } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const url = process.env.TEST_URL || "http://127.0.0.1:8765/";
const output = "output/staff-route-2";
fs.mkdirSync(output, { recursive:true });
const results = [];
async function ready(page) {
  await page.waitForFunction(() => document.body.classList.contains("is-ready"));
  await page.locator("#cosmosSplash").waitFor({state:"hidden"});
}
async function start(page, id) {
  await page.locator(`[data-route-id="${id}"]`).click();
  for (const label of await page.locator(".check-card").all()) {
    if (!(await label.locator("input").isChecked())) await label.click();
  }
  await page.locator("#startRouteButton").click();
}
async function photo(page) {
  await page.waitForFunction(() => {
    const img = document.getElementById("stepImage");
    const expected = steps[currentStepIndex].image.split("/").pop().replace(".jpg","");
    return img.complete && img.naturalWidth > 1 && img.currentSrc.includes(expected);
  });
  await page.evaluate(async () => {
    await document.getElementById("stepImage").decode();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}
async function noOverflow(page, label) {
  const widths = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  assert(widths[0] <= widths[1], `${label}: overflow ${widths}`);
}
(async () => {
  for (const engine of [chromium, webkit]) {
    const executablePath = engine === chromium ? process.env.CHROMIUM_PATH : process.env.WEBKIT_PATH;
    const browser = await engine.launch({headless:true, ...(executablePath ? {executablePath} : {})});
    for (const width of [320,375,390,430]) {
      const context = await browser.newContext({viewport:{width,height:844}, deviceScaleFactor:1,
        isMobile:true, hasTouch:true, reducedMotion:"reduce"});
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
      await page.goto(url);
      await ready(page);
      await noOverflow(page, "selection");
      if (width === 390 && engine === chromium) {
        await page.screenshot({path:`${output}/start-390.png`});
      }
      await start(page, "banquet-green-5");
      for (let i=0; i<19; i++) {
        await photo(page);
        assert.equal(await page.locator("#stepTitle").textContent(),
          await page.evaluate(() => steps[currentStepIndex].title));
        await noOverflow(page, `banquet ${i+1}`);
        const bounds = await page.evaluate(() => {
          const image = stepImage.getBoundingClientRect();
          const frame = stepImage.closest(".stage__frame").getBoundingClientRect();
          return {imageHeight:image.height,frameHeight:frame.height,imageTop:image.top,frameTop:frame.top};
        });
        assert(Math.abs(bounds.imageTop - bounds.frameTop) <= 2 && bounds.imageHeight >= bounds.frameHeight - 3,
          "photo element fills frame, no unexpected picture grid tracks");
        const footer = await page.locator("#nextButton").boundingBox();
        assert(footer && footer.y >= 0 && footer.y + footer.height <= 844, "next button visible");
        if (width === 390 && engine === chromium) {
          await page.screenshot({path:`${output}/banquet-${String(i+1).padStart(2,"0")}.png`});
        }
        await page.locator("#nextButton").click();
      }
      assert(await page.locator("#completionScreen").isVisible());
      assert.equal(await page.locator("#completionDestination").textContent(), "GREEN 5");
      await page.locator("#backToLandmark").click();
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem(CosmosRoutes.progressKey(activeRouteId))).complete),true);
      await page.locator("#nextButton").click();
      await noOverflow(page, "completion");
      if (width === 390 && engine === chromium) await page.screenshot({path:`${output}/finish-green-5.png`});
      await page.locator("#completionScreen [data-route-home]").click();
      await start(page, "swedish-line");
      assert.equal(await page.locator("#guideStepCounter").innerText(), "01 / 11");
      await page.locator("#nextButton").click();
      await page.locator("#nextButton").click();
      assert((await page.evaluate(() => steps[currentStepIndex].script)).includes("Шведская"));
      // Separate progress and required readiness after reload.
      await page.reload();
      await ready(page);
      await page.locator('[data-route-id="swedish-line"]').click();
      assert.equal(await page.locator("#startRouteButton").isDisabled(), true);
      assert.equal(await page.evaluate(() => currentStepIndex), 2);
      await page.locator("#introScreen [data-route-home]").click();
      await page.locator('[data-route-id="banquet-green-5"]').click();
      assert.equal(await page.evaluate(() => currentStepIndex), 18);
      assert.equal(await page.evaluate(() => restoredComplete), true);
      assert.deepEqual(errors, [], "console errors");
      results.push({engine:engine.name(),width,steps:19,passed:true});
      await context.close();
    }
    // Desktop, isolated migration, audio stop, offline restart, Range requests.
    const context = await browser.newContext({viewport:{width:1280,height:900},reducedMotion:"reduce"});
    const page = await context.newPage();
    await page.addInitScript(() => {
      if (!localStorage.getItem("test-seeded")) {
        localStorage.setItem("green-route-current-step","7");
        localStorage.setItem("test-seeded","1");
      }
    });
    await page.goto(url);
    await ready(page);
    await start(page,"swedish-line");
    assert.equal(await page.evaluate(() => steps[currentStepIndex].id), "swedish-lift");
    await noOverflow(page,"desktop nav");
    // New audio must map by landmark, never by shifted screen number.
    assert.equal(await page.evaluate(() => steps[currentStepIndex].audio), "./assets/audio/step-08.mp3");
    await page.locator(".route-panel [data-route-home]").click();
    await start(page,"banquet-green-5");
    await page.evaluate(() => { currentStepIndex=0; renderStep(); guideVoiceEnabled=true; speakGuideStep(); });
    await page.waitForFunction(() => guideAudioPlayer.readyState >= 2);
    assert((await page.evaluate(() => guideAudioPlayer.src)).includes("step-01.mp3"));
    await page.evaluate(() => { currentStepIndex=2; renderStep(); });
    assert(await page.evaluate(() => guideAudioPlayer.paused));
    assert((await page.locator("#guideAudioStatus").textContent()).includes("ожидается"));
    await page.evaluate(() => { guideVoiceEnabled=false; stopGuideVoice(); });
    await page.waitForFunction(() => offlineReady, null, {timeout:60000});
    await context.setOffline(true);
    await page.reload();
    await ready(page);
    await start(page,"banquet-green-5");
    for (let i=0;i<19;i++) {
      await page.evaluate(i => { currentStepIndex=i; renderStep(); },i);
      await photo(page);
      const code = await page.evaluate(async () => {
        if (!steps[currentStepIndex].audio) return null;
        const res = await fetch(steps[currentStepIndex].audio, {headers:{Range:"bytes=0-127"}});
        return [res.status,(await res.arrayBuffer()).byteLength];
      });
      if (code) assert.deepEqual(code,[206,128]);
      if ([12,18].includes(i)) {
        await page.locator("#landmarkDetailButton").click();
        assert(await page.locator("#imageModal").isVisible());
        await page.waitForFunction(() => modalImage.complete && modalImage.naturalWidth > 1);
        await page.locator("#closeModalButton").click();
      }
    }
    await page.locator(".route-panel [data-route-home]").click();
    await start(page,"swedish-line");
    for (let i=0;i<11;i++) {
      await page.evaluate(i => { currentStepIndex=i; renderStep(); },i);
      await photo(page);
      assert.equal(await page.evaluate(async () => steps[currentStepIndex].audio
        ? (await fetch(steps[currentStepIndex].audio)).status : "pending"), [3,4].includes(i) ? "pending" : 200);
    }
    results.push({engine:engine.name(),desktop:true,migration:true,offline:true,audioRange:true,passed:true});
    await browser.close();
  }
  fs.writeFileSync(`${output}/test-results.json`,JSON.stringify(results,null,2));
  console.log(JSON.stringify(results,null,2));
})().catch(error => {console.error(error);process.exit(1);});
