"""Render narration documentation from the manifest; never change audio/catalog."""
import csv
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
manifest = json.loads((ROOT / "data/narration.json").read_text())
records = manifest["records"]
intro = """# COSMOS · Реестр озвучки Stanislav

Все 20 MP3 предоставлены владельцем, голос Stanislav / ElevenLabs.
Файлы интегрированы без перекодирования, нормализации или синтеза. Имена сохранены,
URL включают хеш всего набора для исключения старого кеша.

Текст — согласованная инструкция к записи; автоматическая расшифровка и результаты
технической проверки находятся отдельно в отчёте аудио. Незначительные различия
между устной формулировкой и экранной цитатой допустимы только без изменения смысла.
В обращении к охране сотрудник подставляет своё имя и фактическую компанию.
Конкретные организации не заданы. GREEN 5 произносится «Грин пять».

Сохранены остальные оригинальные записи: step-01, step-02, step-04 (архив),
step-05, step-06, step-07, step-08, step-09, step-10. step-03 заменена новой записью.
Автоматический синтез отсутствует.

## Записи

"""
parts, cards = [], []
for index, record in enumerate(records, 1):
    uses = "; ".join(f"{use['routeName']} — шаг {use['step']}, «{use['stepTitle']}»" for use in record["uses"])
    name = Path(record["file"]).name
    parts.append(f"### {index:02} · {record['uses'][0]['stepTitle']}\n\n"
                 f"- **Маршрут и шаг:** {uses}.\n- **Файл:** `{name}`.\n"
                 f"- **URL:** `{record['file']}`.\n- **Статус:** интегрирован.\n\n"
                 f"**Текст инструкции:**\n\n> {record['text']}\n")
    cards.append(f"<section><h2>{index:02} · {html.escape(record['uses'][0]['stepTitle'])}</h2>"
                 f"<p>{html.escape(uses)}</p><p><code>{html.escape(name)}</code> · Интегрирован</p>"
                 f"<blockquote>{html.escape(record['text'])}</blockquote>"
                 f'<audio controls preload="none" src="../{html.escape(record["file"].removeprefix("./"))}"></audio></section>')
(ROOT / "docs/NARRATION_SCRIPT.md").write_text(intro + "\n".join(parts))
with (ROOT / "docs/NARRATION_SCRIPT.csv").open("w", newline="", encoding="utf-8-sig") as file:
    writer = csv.writer(file, lineterminator="\n")
    writer.writerow(["Номер", "Маршрут", "Шаг", "Название", "Текст инструкции", "Файл", "Статус"])
    for index, record in enumerate(records, 1):
        for use in record["uses"]:
            writer.writerow([index, use["routeName"], use["step"], use["stepTitle"], record["text"],
                             Path(record["file"]).name, record["status"]])
page = """<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>COSMOS · Озвучка Stanislav</title><style>
body{margin:0;padding:24px 18px;font:16px/1.65 system-ui,sans-serif;background:#f1f6f4;color:#12383c}
main{max-width:900px;margin:auto}h1{line-height:1.2}h2{font-size:21px}section{margin:20px 0;padding:20px;background:white;border-radius:16px}
blockquote{margin:16px 0;padding-left:16px;border-left:3px solid #c3a25a;font-size:18px}audio{width:100%}code{overflow-wrap:anywhere}a{color:#006068}
@media print{body{background:white}section{break-inside:avoid;border:1px solid #ddd}}
</style><main><h1>COSMOS · Все 20 записей Stanislav</h1>
<p>Предоставлены владельцем / ElevenLabs. Без генерации и перекодирования. Старые неизменённые записи сохранены,
обе записи охраны обновлены. Сотрудник называет своё имя и свою компанию.</p>
<p>Воспроизведение — только по нажатию. Тексты ниже отражают инструкции;
результаты проверки аудио приведены в отчёте.</p>
<p><a href="NARRATION_SCRIPT.md" download>Реестр Markdown</a> · <a href="NARRATION_SCRIPT.csv" download>CSV</a> ·
<a href="../reports/staff-route-2/">Отчёт</a></p>"""
(ROOT / "docs/NARRATION_SCRIPT.html").write_text(page + "\n".join(cards) + "</main></html>")
print(f"Rendered {len(records)} integrated recording records; no catalog/audio changes.")
