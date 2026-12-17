const vm=require("node:vm");
const fs=require("node:fs");
const assert=require("node:assert/strict");
const release=require("../data/route.json").releaseId;
const handlers={};
let opens=0,waits=0;
const context={
  URL,Request,Response,Headers,Set,console,
  self:{
    registration:{scope:"https://example.test/cosmos-route/"},
    location:{origin:"https://example.test"},
    clients:{matchAll:async()=>[]},
    addEventListener:(name,handler)=>{handlers[name]=handler;}
  },
  caches:{open:async()=>{opens++;throw new Error("test cache");}},
};
vm.runInNewContext(fs.readFileSync("sw.js","utf8"),context);
const send=data=>handlers.message({data,waitUntil:promise=>{waits++;promise.catch(()=>{});}});
send({type:"WARM_UP"}); // v73 client's old message format
send({type:"WARM_UP",releaseId:String(Number(release)-1)});
assert.equal(opens,0,"old/unknown clients cannot warm or clean current generation");
assert.equal(waits,0);
send({type:"WARM_UP",releaseId:release});
assert.equal(opens,1);
assert.equal(waits,1);
console.log("PASS SW warm-up requires matching release, including a sole old client");
