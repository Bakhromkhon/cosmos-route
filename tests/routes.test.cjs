const assert = require("node:assert/strict");
const fs = require("node:fs");
require("../js/routes.js");
const catalog = require("../data/route.json");
const legacy = require("./fixtures/route-v1.json");
const {resolve, progressKey, restoreIndex, migrate} = globalThis.CosmosRoutes;
const first = resolve(catalog, "swedish-line");
const banquet = resolve(catalog, "banquet-green-5");
assert.equal(first.steps.length, 11);
assert.equal(banquet.steps.length, 19);
assert.equal(banquet.estimatedMinutes, null);
assert.equal(banquet.object.supervisor, null);
assert.equal(banquet.steps.at(-1).id, "green-five");
assert.equal(first.steps.at(-1).image, legacy.steps.at(-1).image);
// Every original landmark stays in the same order, with identical directions
// except the explicitly requested valuables/outerwear distinction.
const originals = first.steps.filter(s => s.id !== "valuables");
originals.forEach((s, i) => {
  for (const field of ["image", "title", "shortTitle", "icon", "alt"]) {
    assert.deepEqual(s[field], legacy.steps[i][field], `${i}: ${field}`);
  }
  if (s.id !== "lockers") {
    for (const field of ["action", "description", "details", ...(s.id === "security" ? [] : ["script"])]) {
      assert.deepEqual(s[field], legacy.steps[i][field], `${i}: ${field}`);
    }
  }
});
assert(banquet.steps.find(s => s.id === "security").script.includes("банкетную"));
assert(first.steps.find(s => s.id === "security").script.includes("Шведская"));
assert(!banquet.steps.some(s => s.action.includes("Не сворачивайте")));
assert(!banquet.steps.some(s => s.id === "swedish-lift"));
assert.equal(banquet.steps.find(s => s.id === "floor-two").narration.includes("два"), true);
assert(!/гримёр|гример/i.test(JSON.stringify(catalog)));
assert.equal(restoreIndex(first.steps, {stepId:"swedish-lift"}), 8);
assert.equal(restoreIndex(first.steps, {stepId:"deleted-step"}), 0);
const storage = new Map([["green-route-current-step", 7]]);
migrate(k => storage.get(k) ?? null, (k,v) => storage.set(k,v));
assert.equal(storage.get(progressKey("swedish-line")).stepId, "swedish-lift");
assert(!storage.has(progressKey("banquet-green-5")));
storage.set("green-route-current-step", 1);
migrate(k => storage.get(k) ?? null, (k,v) => storage.set(k,v));
assert.equal(storage.get(progressKey("swedish-line")).stepId, "swedish-lift");
for (const route of [first, banquet]) {
  for (const step of route.steps) {
    assert(fs.existsSync(step.image), step.image);
    assert(step.audio && fs.existsSync(step.audio), step.audio);
    assert(!step.pendingAudio);
    if (step.detailImage) assert(fs.existsSync(step.detailImage), step.detailImage);
    for (const size of [1000, 1400]) assert(fs.existsSync(step.image.replace(".jpg", `-${size}.webp`)));
  }
}
const vm = require("node:vm");
const context = {window:{}};
vm.runInNewContext(fs.readFileSync("data/route.js","utf8"), context);
assert.equal(JSON.stringify(context.window.ROUTE_DATA), JSON.stringify(catalog));
console.log("PASS: original route invariants, 19 banquet steps, audio/assets, catalog sync, migration and isolation");
const narration = require("../data/narration.json");
assert.equal(narration.records.filter(record => record.required).length,18);
assert.equal(narration.records.length,20);
assert.equal(catalog.audioStatus.pendingRequired,0);
const crypto = require("node:crypto");
for (const record of narration.records) {
  assert(record.text && record.file && record.uses.length);
  assert(!record.text.includes("Грин 5"));
  assert.equal(record.status,"integrated");
  assert.equal(crypto.createHash("sha256").update(fs.readFileSync(record.file)).digest("hex"), record.sha256);
  assert(record.file.includes("/approved/stanislav-"));
}
for (const route of [first,banquet]) {
  const security = route.steps.find(s => s.id === "security");
  assert(security.script.includes("[ваше имя]"));
  assert(security.script.includes("[название вашей компании]"));
  assert(security.script.includes("ключ от шкафчика"));
  assert(!/АКМЭ|ACME/i.test(JSON.stringify(route)));
}
assert(!/АКМЭ|ACME/i.test(JSON.stringify(catalog)));
assert.equal(first.steps[2].audio.endsWith("/step-03.mp3"),true);
assert.equal(banquet.steps[2].audio.endsWith("/banquet-security.mp3"),true);
for (const file of Object.values(catalog.screenAudio)) assert(fs.existsSync(file));
assert(!fs.readFileSync("js/main.js","utf8").includes("speechSynthesis.speak"));
