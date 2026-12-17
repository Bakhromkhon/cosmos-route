"""Validate owner-supplied files without synthesizing or modifying anything."""
import argparse
import json
import subprocess
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("directory", type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / "data/narration.json").read_text())
errors = []
for record in manifest["records"]:
    file = args.directory / Path(record["file"]).name
    if not file.exists():
        if record["required"]:
            errors.append(f"Отсутствует обязательная запись: {file.name}")
        continue
    result = subprocess.run(["ffprobe","-v","error","-show_entries",
                             "format=duration:stream=codec_name,sample_rate","-of","json",str(file)],
                            capture_output=True,text=True)
    if result.returncode:
        errors.append(f"Не читается: {file.name}")
        continue
    info = json.loads(result.stdout)
    duration = float(info.get("format",{}).get("duration",0))
    if not 1 <= duration <= 120 or not any(s.get("codec_name") == "mp3" for s in info.get("streams",[])):
        errors.append(f"Проверьте MP3/длительность: {file.name}")
    else:
        print(f"OK {file.name}: {duration:.1f} с")
print("Файлы не изменялись. Содержимое и интонацию необходимо прослушать.")
if errors:
    print("\n".join(errors))
    raise SystemExit(1)
