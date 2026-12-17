const {chromium, webkit} = require("playwright");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const {execFileSync} = require("node:child_process");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname,"..");
const baseline = "a1bcf50";
const oldFiles = new Map(["index.html","css/app.css","js/main.js","data/route.js","data/route.json","sw.js","manifest.webmanifest.json"].map(file =>
  [file,execFileSync("git",["show",`${baseline}:${file}`],{cwd:root})]));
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
    await page.locator('[data-route-id="swedish-line"]').click();
    assert.equal(await page.evaluate(() => steps[currentStepIndex].id),"swedish-lift");
    await page.waitForFunction(() => offlineReady,null,{timeout:60000});
    const caches = await page.evaluate(async () => await window.caches.keys());
    assert(caches.every(key => key.startsWith("cosmos-route-v73")));
    await context.setOffline(true);
    await page.reload();
    await page.waitForFunction(() => document.body.classList.contains("is-ready"));
    await page.locator("#cosmosSplash").waitFor({state:"hidden"});
    assert(await page.locator("#selectionScreen").isVisible());
    console.log("PASS installed v71 → v73 update, legacy progress, subpath/QR URL, offline:",engine.name());
    results.push({engine:engine.name(),update:"v71 → v73",legacyProgress:true,subpath:true,offline:true,passed:true});
    await browser.close();
  }
  fs.writeFileSync("output/staff-route-2/update-results.json",JSON.stringify(results,null,2));
  server.close();
})().catch(error => {console.error(error);server.close();process.exit(1);});
