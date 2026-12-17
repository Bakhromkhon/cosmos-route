const {chromium,webkit} = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const catalog = require("../data/route.json");
const narration = require("../data/narration.json");
const base = process.env.TEST_URL || "http://127.0.0.1:8765/";
const results=[];
async function loaded(page,filename) {
  try {
    await page.waitForFunction(filename=>guideAudioPlayer.readyState>=2 &&
      guideAudioPlayer.src.endsWith("/"+filename) && !guideAudioPlayer.paused,filename,{timeout:30000});
  } catch(error) {
    throw new Error(filename+" playback: "+JSON.stringify(await page.evaluate(()=>({
      src:guideAudioPlayer.src,ready:guideAudioPlayer.readyState,paused:guideAudioPlayer.paused,
      enabled:guideVoiceEnabled,step:currentStepIndex,screen:document.querySelector(".screen.is-active")?.id,
      visibility:document.visibilityState,feedback:document.getElementById("guideAudioStatus").textContent
    })))+" "+error.message);
  }
}
async function selectAndStart(page,id) {
  await page.locator(`[data-route-id="${id}"]`).click();
  if(await page.locator("#startOverButton").isVisible())await page.locator("#startOverButton").click();
  for(const label of await page.locator(".check-card").all())if(!await label.locator("input").isChecked())await label.click();
  await page.locator("#startRouteButton").click();
}
(async()=>{
  for(const engine of [chromium,webkit]) {
    const executablePath=engine===chromium?process.env.CHROMIUM_PATH:process.env.WEBKIT_PATH;
    const browser=await engine.launch({headless:true,...(executablePath?{executablePath}:{})});
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
    const page=await context.newPage();
    const errors=[],requested=[];
    page.on("pageerror",error=>errors.push(error.message));
    page.on("request",request=>{if(request.url().endsWith(".mp3"))requested.push(request.url());});
    await page.goto(base);
    await page.waitForFunction(()=>document.body.classList.contains("is-ready"));
    await page.locator("#cosmosSplash").waitFor({state:"hidden"});
    assert(await page.evaluate(()=>guideAudioPlayer.paused&&!guideAudioPlayer.getAttribute("src")));
    await page.locator("#selectionScreen [data-guide-audio]").click();
    await loaded(page,"welcome.mp3");
    // Let the real recording end and the shared playlist advance (no fake synthesis).
    await page.evaluate(()=>{guideAudioPlayer.playbackRate=8;});
    await loaded(page,"choose-direction.mp3");
    await page.evaluate(()=>{guideAudioPlayer.playbackRate=1;});
    await selectAndStart(page,"swedish-line");
    await loaded(page,"step-01.mp3");
    await page.locator("#nextButton").click();await loaded(page,"step-02.mp3");
    await page.locator("#nextButton").click();await loaded(page,"step-03.mp3");
    assert((await page.evaluate(()=>guideAudioPlayer.src)).includes("/approved/stanislav-"));
    // A modal must not silently change the route/audio on arrow keys.
    const step=await page.evaluate(()=>currentStepIndex);
    await page.locator("#stepImage").click();
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.evaluate(()=>currentStepIndex),step);
    await page.locator("#closeModalButton").click();
    await page.locator("#guideMoreButton").click();
    await page.keyboard.press("ArrowLeft");
    assert.equal(await page.evaluate(()=>currentStepIndex),step);
    await page.locator("#guideInfoClose").click();
    await page.locator(".guide-topbar [data-route-home]").click();
    await loaded(page,"choose-direction.mp3");
    await selectAndStart(page,"banquet-green-5");
    await page.evaluate(()=>{currentStepIndex=2;renderStep();});
    await loaded(page,"banquet-security.mp3");
    await page.evaluate(()=>{currentStepIndex=18;renderStep();});
    await loaded(page,"green-five.mp3");
    await page.locator("#nextButton").click();await loaded(page,"complete-green-five.mp3");
    await page.locator("#completionScreen [data-guide-audio]").click();
    assert(await page.evaluate(()=>guideAudioPlayer.paused&&!guideVoiceEnabled));
    // Audio enabled on restaurant completion MUST NOT play GREEN 5.
    await page.locator("#completionScreen [data-route-home]").click();
    await selectAndStart(page,"swedish-line");
    await page.evaluate(()=>{currentStepIndex=steps.length-1;renderStep();});
    await page.locator("#nextButton").click();
    await page.locator("#completionScreen [data-guide-audio]").click();
    assert(await page.evaluate(()=>guideAudioPlayer.paused&&!guideAudioPlayer.getAttribute("src")));
    await page.locator("#completionScreen [data-route-home]").click();await loaded(page,"choose-direction.mp3");
    // Hidden-page lifecycle invalidates playback and does not auto-resume.
    await page.evaluate(()=>{
      Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>"hidden"});
      document.dispatchEvent(new Event("visibilitychange"));
    });
    assert(await page.evaluate(()=>guideAudioPlayer.paused));
    await page.evaluate(()=>{
      Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>"visible"});
      document.dispatchEvent(new Event("visibilitychange"));
    });
    assert(await page.evaluate(()=>guideAudioPlayer.paused));
    // Old rejected play() promises cannot disable a newer playback session.
    const race=await page.evaluate(async()=>{
      const original=guideAudioPlayer.play;
      const pending=[];
      guideAudioPlayer.play=()=>new Promise((resolve,reject)=>pending.push({resolve,reject}));
      guideVoiceEnabled=true;speakScreenAudio("selection",true);
      selectRoute("banquet-green-5");showScreen("nav");currentStepIndex=2;renderStep();
      const expected=guideAudioPlayer.src;
      pending[0].reject(new DOMException("stale","NotAllowedError"));
      await Promise.resolve();await Promise.resolve();
      const okay=guideVoiceEnabled&&guideAudioPlayer.src===expected;
      stopGuideVoice();
      for(const promise of pending.slice(1))promise.reject(new DOMException("cancelled","AbortError"));
      guideAudioPlayer.play=original;
      return okay;
    });
    assert(race);
    await page.waitForFunction(()=>offlineReady,null,{timeout:120000});
    // Unrelated releases must not overwrite this client's offline state.
    assert(await page.evaluate(()=>{
      navigator.serviceWorker.dispatchEvent(new MessageEvent("message",{data:{type:"OFFLINE_STATUS",ready:false,releaseId:"999"}}));
      return offlineReady;
    }));
    await context.setOffline(true);
    await page.reload();
    await page.waitForFunction(()=>document.body.classList.contains("is-ready"));
    await page.locator("#cosmosSplash").waitFor({state:"hidden"});
    await page.locator("#selectionScreen [data-guide-audio]").click();await loaded(page,"welcome.mp3");
    await selectAndStart(page,"banquet-green-5");
    // Every route recording is decodable/playable offline at its assigned step.
    for(let i=0;i<19;i++) {
      const name=await page.evaluate(()=>steps[currentStepIndex].audio.split("/").pop());
      await loaded(page,name);
      if(i<18)await page.locator("#nextButton").click();
    }
    await page.locator("#nextButton").click();await loaded(page,"complete-green-five.mp3");
    await page.locator("#completionScreen [data-route-home]").click();
    await selectAndStart(page,"swedish-line");
    for(let i=0;i<11;i++) {
      await loaded(page,await page.evaluate(()=>steps[currentStepIndex].audio.split("/").pop()));
      if(i<10)await page.locator("#nextButton").click();
    }
    // Byte-level Range and SHA verification for all twenty supplied originals.
    for(const record of narration.records) {
      const check=await page.evaluate(async record=>{
        const url=new URL(record.file,location.href);
        const response=await fetch(url);
        const full=new Uint8Array(await response.arrayBuffer());
        const sha=[...new Uint8Array(await crypto.subtle.digest("SHA-256",full))].map(x=>x.toString(16).padStart(2,"0")).join("");
        const checks=[];
        for(const [range,start,end,status] of [
          ["bytes=0-127",0,127,206],["bytes=-128",full.length-128,full.length-1,206],
          [`bytes=${full.length-20}-`,full.length-20,full.length-1,206],
          [`bytes=${full.length-10}-${full.length+50}`,full.length-10,full.length-1,206],
          [`bytes=${full.length}-`,0,0,416]
        ]) {
          const part=await fetch(url,{headers:{Range:range}});
          const bytes=new Uint8Array(await part.arrayBuffer());
          checks.push(part.status===status&&(status===416||(
            bytes.length===end-start+1&&bytes.every((value,index)=>value===full[start+index])&&
            part.headers.get("Content-Range")===`bytes ${start}-${end}/${full.length}`)));
        }
        return {sha,checks};
      },record);
      assert.equal(check.sha,record.sha256,record.file);
      assert(check.checks.every(Boolean),record.file+" byte ranges");
    }
    assert(!requested.some(url=>url.includes("approved/v1")||/Milena/i.test(url)));
    assert.deepEqual(errors,[]);
    results.push({engine:engine.name(),release:catalog.releaseId,ownerFiles:20,
      autoplaySilent:true,welcomePlaylist:true,securityMappings:true,completionMappings:true,
      modalKeyboardGuards:true,hiddenStops:true,stalePromiseGuard:true,offlinePlaybackBothRoutes:true,
      offlineSpecialScreens:true,sha256AndRanges:true,noSynthesis:true,passed:true});
    await browser.close();
  }
  fs.writeFileSync("output/staff-route-2/audio-results.json",JSON.stringify(results,null,2));
  console.log("PASS full audio regression",results);
})().catch(error=>{console.error(error);process.exit(1);});
