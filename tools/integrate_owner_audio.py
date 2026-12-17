"""Import the supplied Stanislav recordings unchanged under immutable URLs.

No synthesis, transcoding, normalization or automatic speech substitutions.
"""
import argparse
import hashlib
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("directory", type=Path)
parser.add_argument("--release", default="75", help="New shell generation; never reuse for a changed bundle")
args = parser.parse_args()
catalog = json.loads((ROOT / "data/route.json").read_text())
manifest = json.loads((ROOT / "data/narration.json").read_text())
expected = {Path(record["file"]).name for record in manifest["records"]} | {"step-03.mp3"}
supplied = {file.name: file for file in args.directory.glob("*.mp3")}
if set(supplied) != expected:
    raise SystemExit(f"MP3 set mismatch: missing={expected-set(supplied)}, extra={set(supplied)-expected}")
digests = {name: hashlib.sha256(file.read_bytes()).hexdigest() for name, file in sorted(supplied.items())}
bundle = hashlib.sha256(json.dumps(digests, sort_keys=True).encode()).hexdigest()[:16]
if manifest.get("bundle") and manifest["bundle"] != bundle and int(args.release) <= int(catalog["releaseId"]):
    raise SystemExit("Changed audio bundle requires --release greater than the current releaseId.")
relative = f"./assets/audio/approved/stanislav-{bundle}"
destination = ROOT / relative.removeprefix("./")
destination.mkdir(parents=True, exist_ok=True)
for name, file in supplied.items():
    shutil.copyfile(file, destination / name)
    if hashlib.sha256((destination / name).read_bytes()).hexdigest() != digests[name]:
        raise SystemExit(f"Copy verification failed: {name}")
# Replace the obsolete direct URL too; the app references only the immutable path.
shutil.copyfile(supplied["step-03.mp3"], ROOT / "assets/audio/step-03.mp3")
security_script = (
    "Здравствуйте! Меня зовут [ваше имя]. Я из компании [название вашей компании]. "
    "Приехал(а) на смену в ресторан «Шведская линия». Выдайте, пожалуйста, ключ от шкафчика."
)
banquet_script = (
    "Здравствуйте! Меня зовут [ваше имя]. Я из компании [название вашей компании]. "
    "Приехал(а) на банкетную смену. Место сбора — зал «Грин 5» на втором этаже. "
    "Выдайте, пожалуйста, ключ от шкафчика."
)
security_narration = (
    "Подойдите к охране и представьтесь. Назовите свою компанию. "
    "Сообщите, что приехали на смену в ресторан «Шведская линия». Попросите ключ от шкафчика."
)
banquet_narration = (
    "Подойдите к охране и представьтесь. Назовите свою компанию. "
    "Сообщите, что приехали на банкетную смену. Место сбора — зал «Грин пять» на втором этаже. "
    "Попросите ключ от шкафчика."
)
catalog["stepLibrary"]["security"].update(script=security_script, narration=security_narration,
                                          audio=f"{relative}/step-03.mp3")
for step in catalog["steps"]:  # compatibility for already-open v1 clients
    if step.get("icon") == "security":
        step["script"] = security_script
for step in catalog["stepLibrary"].values():
    old_path = step.pop("pendingAudio", None) or step.get("audio")
    if old_path and Path(old_path).name in supplied:
        step["audio"] = f"{relative}/{Path(old_path).name}"
for route in catalog["routes"]:
    for entry in route["steps"]:
        if isinstance(entry, dict):
            step = entry["overrides"]
            if entry["ref"] == "security":
                step.update(script=banquet_script, narration=banquet_narration)
            old_path = step.pop("pendingAudio", None) or step.get("audio")
            if old_path and Path(old_path).name in supplied:
                step["audio"] = f"{relative}/{Path(old_path).name}"
catalog["screenAudio"] = {key: f"{relative}/{key}.mp3"
                          for key in ["welcome", "choose-direction", "complete-green-five"]}
catalog["releaseId"] = args.release
catalog["audioStatus"] = dict(policy="owner-recordings-only", pendingRequired=0,
                             voice="Stanislav", provider="ElevenLabs", suppliedFiles=20, bundle=bundle)
for record in manifest["records"]:
    filename = Path(record["file"]).name
    record.update(file=f"{relative}/{filename}", status="integrated", sha256=digests[filename])
    if record["id"] == "banquet-security":
        record["text"] = banquet_narration
    elif record["id"] == "step-03":
        record["text"] = security_narration
if not any(record["id"] == "step-03" for record in manifest["records"]):
    manifest["records"].insert(2, dict(id="step-03", file=f"{relative}/step-03.mp3",
        text=security_narration, required=True, status="integrated", sha256=digests["step-03.mp3"],
        uses=[dict(route="swedish-line", routeName="Шведская линия", step=3, stepTitle="Охрана")]))
manifest.update(version=2, voice="Stanislav", provider="ElevenLabs", suppliedFiles=20,
                bundle=bundle, sourceHashes=digests)
for file, data in [("route.json", catalog), ("narration.json", manifest)]:
    (ROOT / "data" / file).write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
(ROOT / "data/route.js").write_text("// Generated from route.json. Do not edit separately.\nwindow.ROUTE_DATA = "
                                   + json.dumps(catalog, ensure_ascii=False, indent=2) + ";\n")
print(f"Verified and integrated {len(supplied)} unchanged MP3: {relative}")
