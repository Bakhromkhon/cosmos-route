const {chromium,webkit}=require("playwright");
const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const assert=require("node:assert/strict");
const root=path.resolve(__dirname,"..");
let missing=true;
const server=http.createServer((request,response)=>{
  const file=decodeURIComponent(new URL(request.url,"http://localhost").pathname).slice(1)||"index.html";
  if(request.url.split("?")[0]==="/index.html"){
    response.writeHead(308,{Location:"/"}).end();return;
  }
  if(file.includes("..")||(missing&&file.endsWith("/welcome.mp3"))){response.writeHead(404).end();return;}
  try{
    const bytes=fs.readFileSync(path.join(root,file));
    const types={".html":"text/html",".js":"application/javascript",".json":"application/json",".css":"text/css",".mp3":"audio/mpeg"};
    response.writeHead(200,{"Content-Type":types[path.extname(file)]||"application/octet-stream"}).end(bytes);
  }catch{response.writeHead(404).end();}
});
const results=[];
(async()=>{
  await new Promise(resolve=>server.listen(8770,"127.0.0.1",resolve));
  for(const engine of [chromium,webkit]){
    missing=true;
    const executablePath=engine===chromium?process.env.CHROMIUM_PATH:process.env.WEBKIT_PATH;
    const browser=await engine.launch({headless:true,...(executablePath?{executablePath}:{})});
    const page=await browser.newPage({reducedMotion:"reduce"});
    await page.goto("http://127.0.0.1:8770/");
    await page.waitForFunction(()=>document.body.classList.contains("is-ready"));
    await page.waitForFunction(()=>document.getElementById("offlineStatus").textContent.includes("прервана"),null,{timeout:60000});
    assert.equal(await page.evaluate(()=>offlineReady),false);
    missing=false;
    await page.locator("#offlineRetry").click();
    await page.waitForFunction(()=>offlineReady,null,{timeout:60000});
    assert((await page.locator("#offlineStatus").textContent()).includes("фото и аудио сохранены"));
    await page.context().setOffline(true);
    await page.reload();
    await page.waitForFunction(()=>document.body.classList.contains("is-ready"));
    await page.locator("#cosmosSplash").waitFor({state:"hidden"});
    assert(await page.locator("#selectionScreen").isVisible());
    results.push({engine:engine.name(),missingSpecialAudioBlocksReady:true,retryCompletes:true,
      staticHostingRedirectOffline:true,passed:true});
    await browser.close();
  }
  fs.writeFileSync("output/staff-route-2/audio-cache-failure-results.json",JSON.stringify(results,null,2));
  console.log("PASS missing welcome retry:",results);server.close();
})().catch(error=>{console.error(error);server.close();process.exit(1);});
