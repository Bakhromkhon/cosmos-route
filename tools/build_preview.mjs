// Build an allowlisted, assets-only PREVIEW. Never deploy production triggers.
import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = path.join(root, "tmp/acceptance-preview");
const assets = path.join(target,"public");
// This exact generated staging folder is owned by this script; never keep deleted
// recordings/documents from a previous preview build.
await fs.rm(assets,{recursive:true,force:true});
await fs.mkdir(assets,{recursive:true});
for (const item of ["index.html","css","js","data","sw.js","manifest.webmanifest.json","assets","icons","reports","docs"]) {
  await fs.cp(path.join(root,item),path.join(assets,item),{recursive:true});
}
let index = await fs.readFile(path.join(assets,"index.html"),"utf8");
index = index.replace("<head>", '<head><meta name="robots" content="noindex,nofollow">')
  .replace("<title>", "<title>ТЕСТ · ")
  .replace("Навигация для персонала</span>", "Тестовая версия · не рабочий сайт</span>");
await fs.writeFile(path.join(assets,"index.html"),index);
const manifestPath = path.join(assets,"manifest.webmanifest.json");
const manifest = JSON.parse(await fs.readFile(manifestPath,"utf8"));
manifest.name = "ТЕСТ · COSMOS · Приёмка";
manifest.short_name = "ТЕСТ · COSMOS";
await fs.writeFile(manifestPath,JSON.stringify(manifest,null,2));
await fs.writeFile(path.join(assets,"_headers"),"/*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-cache\n");
const packageRoot = process.env.CF_PACKAGE_DIR;
if (!packageRoot) throw new Error("Set CF_PACKAGE_DIR to the installed cf package directory");
const utils = await import(pathToFileURL(path.join(packageRoot,"node_modules/@cloudflare/build-output-utils/dist/index.mjs")));
await utils.cleanBuildOutputDir(target);
await utils.writeRootConfig(target,undefined,{isPreview:true});
await utils.writeWorkerConfig({root:target,config:{
  name:"cosmos-route-acceptance",compatibilityDate:"2026-12-17",
  assets:{notFoundHandling:"none"}
}});
await utils.writeAssets({root:target,sourceDirectory:assets});
console.log(target);
console.log("Preview only: cf previews deploy pr-1-acceptance --prebuilt");
