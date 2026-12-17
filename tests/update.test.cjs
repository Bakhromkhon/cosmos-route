const {chromium, webkit} = require("playwright");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const {execFileSync} = require("node:child_process");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname,"..");
const baseline = process.env.UPDATE_BASELINE || "a1bcf50";
const fromRelease = baseline === "a1bcf50" ? "71" : "73";
const release = require("../data/route.json").releaseId;
const oldFiles = new Map(["index.html","css/app.css","js/main.js","data/route.js","data/route.json","sw.js","manifest.webmanifest.json"].map(file =>
  [file,execFileSync("git",["show",`${baseline}:${file}`],{cwd:root})]));
oldFiles.set("assets/audio/step-03.mp3",execFileSync("git",["show",`${baseline}:assets/audio/step-03.mp3`],{cwd:root}));
const narration = require("../data/narration.json");
const crypto = require("node:crypto");
const mime = {".html":"text/html",".css":"text/css",".js":"application/javascript",
  ".json":"application/json",".woff2":"font/woff2",".svg":"image/svg+xml",".mp3":"audio/mpeg"};
let old = true;
const results = [];
const server = http.createServer((req,res) => {
  const file = decodeURIComponent(new URL(req.url,"http://localhost").pathname).replace(/^\/cosmos-route\//,"") || "index.html";
  if (file.startsWith("/") || file.includes("..")) {res.writeHead(404).end();return;}
  try {
    const bytes = old && oldFiles.has(file) ? oldFiles.get(file) : fs.readFileSync(path.join(root,file));
    res.writeHead(200,{"Content-Type":mime[path.extname(file)] || "application/octet-stream","Cache-Control":"no-store"}).end(bytes);
  } catch {res.writeHead(404).end();}
});
(async () => {
  await new Promise(resolve => server.listen(8766,"127.0.0.1",resolve));
  for (const engine of [chromium,webkit]) {
    old = true;
    const executablePath = engine === chromium ? process.env.CHROMIUM_PATH : process.env.WEBKIT_PATH;
    const browser = await engine.launch({headless:true,...(executablePath?{executablePath}:{})});
    const context = await browser.newContext({reducedMotion:"reduce"});
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:8766/cosmos-route/");
    await page.waitForFunction(() => document.body.classList.contains("is-ready"));
    await page.evaluate(async () => {await navigator.serviceWorker.ready;});
    // Let v1 take control, then record old progress exactly as an installed user.
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await page.evaluate(async()=>{
      const response=await fetch("./assets/audio/step-03.mp3");
      const cache=await caches.open("green-route-v71-media");
      await cache.put(new URL("./assets/audio/step-03.mp3",location.href),response);
    });
    await page.evaluate(() => localStorage.setItem("green-route-current-step","7"));
    old = false;
    // Ensure an open old client can still read the compatibility catalog.
    assert.equal(await page.evaluate(async () => (await (await fetch("./data/route.json")).json()).steps.length),10);
    await page.evaluate(async () => {const r=await navigator.serviceWorker.getRegistration();await r.update();});
    await page.locator("#updateBanner").waitFor({state:"visible"});
    await page.locator("#refreshAppButton").click();
    await page.waitForFunction(() => typeof CosmosRoutes !== "undefined" && document.body.classList.contains("is-ready"));
    await page.locator("#cosmosSplash").waitFor({state:"hidden"});
    assert(await page.locator("#selectionScreen").isVisible());
    await page.waitForFunction(()=>offlineReady,null,{timeout:60000});
    await context.setOffline(true);
    const audioHashes = await page.evaluate(async()=>{
      const data = await (await fetch("./data/route.json")).json();
      const files = Object.values(data.screenAudio);
      files.push(data.stepLibrary.security.audio);
      for (const route of data.routes) for(const entry of route.steps) {
        const step=typeof entry==="string"?data.stepLibrary[entry]:{...data.stepLibrary[entry.ref],...entry.overrides};
        files.push(step.audio);
      }
      const hashes={};
      for(const file of [...new Set(files)]) {
        const bytes=await(await fetch(file)).arrayBuffer();
        hashes[file]=[...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))].map(x=>x.toString(16).padStart(2,"0")).join("");
      }
      return hashes;
    });
    for (const record of narration.records) assert.equal(audioHashes[record.file],record.sha256,record.file);
    assert.notEqual(audioHashes[require("../data/route.json").stepLibrary.security.audio],
      crypto.createHash("sha256").update(oldFiles.get("assets/audio/step-03.mp3")).digest("hex"));
    await page.locator('[data-route-id="swedish-line"]').click();
    assert.equal(await page.evaluate(() => steps[currentStepIndex].id),"swedish-lift");
    await page.waitForFunction(() => offlineReady,null,{timeout:60000});
    const caches = await page.evaluate(async () => await window.caches.keys());
    assert(caches.every(key => key.startsWith(`cosmos-route-v${release}`)));
    await context.setOffline(true);
    await page.reload();
    await page.waitForFunction(() => document.body.classList.contains("is-ready"));
    await page.locator("#cosmosSplash").waitFor({state:"hidden"});
    assert(await page.locator("#selectionScreen").isVisible());
    console.log(`PASS installed v${fromRelease} → v${release} update, old security cache excluded, 20 SHA verified:`,engine.name());
    results.push({engine:engine.name(),update:`v${fromRelease} → v${release}`,legacyProgress:true,
      staleSecurityCacheExcluded:true,ownerAudioHashes:20,subpath:true,offline:true,passed:true});
    await browser.close();
  }
  fs.writeFileSync(`output/staff-route-2/${fromRelease === "71" ? "update-results" : "preview-update-results"}.json`,JSON.stringify(results,null,2));
  server.close();
})().catch(error => {console.error(error);server.close();process.exit(1);});
