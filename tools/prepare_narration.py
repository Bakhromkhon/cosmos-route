"""Export an owner's recording sheet. This script NEVER synthesizes speech."""
import csv
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
path = ROOT / "data/route.json"
catalog = json.loads(path.read_text())
catalog["releaseId"] = "73"
catalog["stepLibrary"]["approach-green"]["narration"] = catalog["stepLibrary"]["approach-green"]["narration"].replace("номером 5", "номером пять")
for key, photo, label in [("floor-two", 5371, "Кнопка «2»"), ("green-five",5377,"Отметка зала 5")]:
    catalog["stepLibrary"][key]["detailImage"] = f"./assets/images/IMG_{photo}-detail.webp"
    catalog["stepLibrary"][key]["detailLabel"] = label
records = []
entries = list(catalog["stepLibrary"].values())
entries += [entry["overrides"] for route in catalog["routes"] for entry in route["steps"] if isinstance(entry, dict)]
for step in entries:
    if not step.get("narration"):
        continue  # Stanislav: unchanged existing recording.
    key = "banquet-security" if "банкетную" in step.get("script", "") else step["id"]
    future = f"./assets/audio/approved/v1/{key}.mp3"
    step["audio"] = None
    step["pendingAudio"] = future
    uses = []
    for route in catalog["routes"]:
        for number, ref in enumerate(route["steps"], 1):
            step_id = ref if isinstance(ref, str) else ref["ref"]
            if step_id != step["id"]:
                continue
            override = ref.get("overrides") if isinstance(ref, dict) else None
            if (key == "banquet-security") != bool(override):
                if step["id"] == "security":
                    continue
            uses.append(dict(route=route["id"], routeName=route["title"], step=number, stepTitle=step["shortTitle"]))
    records.append(dict(id=key, file=future, text=step["narration"], required=True,
                        status="awaiting-owner", uses=uses))
for key, title, text, required, step in [
    ("welcome", "Приветствие", "Космос. Навигация для сотрудников. Спокойно. Ты на месте.", False, "До выбора"),
    ("choose-direction", "Выбор направления", "Выбери, куда направляешься сегодня. Шведская линия — ресторан на первом этаже. Банкет — место сбора официантов в зале «Грин пять» на втором этаже.", False, "Выбор"),
    ("complete-green-five", "Завершение GREEN 5", "Ты на месте. Грин пять. Зал на втором этаже. Место сбора официантов. Ожидай здесь. Дальнейший маршрут указан на навигационной стойке. Хорошей смены!", True, "Финал после 19"),
]:
    records.append(dict(id=key, file=f"./assets/audio/approved/v1/{key}.mp3", text=text,
                        required=required, status="awaiting-owner",
                        uses=[dict(route="banquet-green-5" if required else "both",
                                   routeName="Банкет" if required else "Оба маршрута",
                                   step=step, stepTitle=title)]))
records.sort(key=lambda record: (-2 if record["id"] == "welcome" else -1 if record["id"] == "choose-direction"
                                else min((u["step"] for u in record["uses"] if isinstance(u["step"], int)), default=20)))
manifest = dict(version=1, policy="owner-recordings-only", records=records)
catalog["audioStatus"] = dict(policy="owner-recordings-only", pendingRequired=17)
(ROOT / "data/narration.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
text = json.dumps(catalog, ensure_ascii=False, indent=2)
path.write_text(text + "\n")
(ROOT / "data/route.js").write_text("// Generated from route.json. Do not edit separately.\nwindow.ROUTE_DATA = " + text + ";\n")

intro = """# COSMOS · Ведомость записей для диктора

**17 обязательных новых записей + 2 необязательные.** Новую озвучку готовит владелец.
Ничего не синтезировать автоматически. Существующие неизменённые записи Stanislav сохраняем.
Рекомендуется записывать новые фрагменты тем же диктором и в той же манере.

## Как записывать

- Спокойная профессиональная интонация; короткие естественные паузы между предложениями.
- GREEN 5 произносить **«Грин пять»**. В точных текстах ниже название уже записано словами.
- Произносить «направо», «первая дверь справа» и «два» отчётливо, без добавления новых указаний.
- Читать только блок «Точный текст». Не читать номера шагов, имена файлов и служебные пометки.
- Не озвучивать «шаг N из M»: общие записи используются в нескольких маршрутах, нумерация может расширяться.
- Отдельный MP3 для каждой записи, без фоновой музыки и длинной тишины. Желательно единые громкость,
  формат и микрофон; MP3 44,1/48 кГц, 128–192 кбит/с достаточно. Исходные WAV можно передать дополнительно.
- Имена файлов — точно как указано ниже. Папка назначения `assets/audio/approved/v1/`.
- Приветствие и выбор направления необязательны: до нажатия пользователя звук не запускается.
- Фраза охране сохраняет согласованную компанию АКМЭ; при смене компании текст сначала согласовать.

## Что не перезаписываем

| Текущий файл | Шведская линия: шаг | Банкет: шаг | Ориентир |
|---|---:|---:|---|
| step-01.mp3 | 1 | 1 | Фасад |
| step-02.mp3 | 2 | 2 | Служебный вход |
| step-03.mp3 | 3 | — | Охрана: ресторанная смена |
| step-05.mp3 | 6 | 6 | Раздевалки |
| step-06.mp3 | 7 | — | Зелёный коридор ресторанного маршрута |
| step-07.mp3 | 8 | — | Прачечная |
| step-08.mp3 | 9 | — | Лифт на первый этаж |
| step-09.mp3 | 10 | — | Коричневая дверь |
| step-10.mp3 | 11 | — | Вход в ресторан |

`step-04.mp3` остаётся в исходном архиве, но в новой версии не используется:
инструкция о вещах уточнена и заменяется записью `lockers.mp3`.
Номера выше — номера экранов **версии 2.0**, не старые бейджи 1–11.
Тексты существующих MP3 здесь не выдаются за новую дословную расшифровку.

## Новые записи

"""
sections = []
for index, record in enumerate(records, 1):
    uses = "; ".join(f"{u['routeName']} — шаг {u['step']}, «{u['stepTitle']}»" for u in record["uses"])
    sections.append(f"### Запись {index:02} · {record['uses'][0]['stepTitle']}\n\n"
                    f"- **Маршрут и номер шага:** {uses}.\n"
                    f"- **Будущий файл:** `{Path(record['file']).name}`.\n"
                    f"- **Статус:** {'обязательная' if record['required'] else 'необязательная'}; ожидается от владельца.\n\n"
                    f"**Точный текст:**\n\n> {record['text']}\n")
document = intro + "\n".join(sections)
(ROOT / "docs/NARRATION_SCRIPT.md").write_text(document)
cards = []
for index, record in enumerate(records, 1):
    uses = "; ".join(f"{u['routeName']} · шаг {u['step']} · {u['stepTitle']}" for u in record["uses"])
    cards.append(f"<section><h2>{index:02} · {html.escape(record['uses'][0]['stepTitle'])}</h2>"
                 f"<p>{html.escape(uses)}</p><p><code>{html.escape(Path(record['file']).name)}</code> · "
                 f"{'Обязательная' if record['required'] else 'Необязательная'}</p><blockquote>{html.escape(record['text'])}</blockquote></section>")
page = """<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>COSMOS · Тексты для озвучивания</title><style>
body{margin:0;padding:24px 18px;font:16px/1.65 system-ui,sans-serif;background:#f1f6f4;color:#12383c}
main{max-width:900px;margin:auto}h1{line-height:1.2}h2{font-size:21px}section{margin:20px 0;padding:20px;background:white;border-radius:16px}
blockquote{margin:16px 0 0;padding-left:16px;border-left:3px solid #c3a25a;font-size:18px}code{overflow-wrap:anywhere}a{color:#006068}
@media print{body{background:white}section{break-inside:avoid;border:1px solid #ddd}}
</style><main><h1>COSMOS · Тексты для диктора</h1>
<p>17 обязательных записей и 2 необязательные. Новую озвучку готовит владелец; автоматического синтеза нет.
GREEN 5 произносить «Грин пять». Читать только текст с золотой линией, не читать номер записи/шага или имя файла.</p>
<p>Записывать спокойным профессиональным голосом, желательно тем же диктором, что и сохранённые записи Stanislav.
Отдельный MP3 для каждой записи, без музыки и длинной тишины. Файлы ожидаются в assets/audio/approved/v1/.</p>
<p>Приветствие и выбор направления необязательны, до действия пользователя звук не запускается.
Существующие step-01,02,03,05,06,07,08,09,10.mp3 не перезаписываем; step-04.mp3 остаётся архивным.</p>
<p><a href="NARRATION_SCRIPT.md" download>Подробная ведомость Markdown</a> · <a href="NARRATION_SCRIPT.csv" download>Скачать CSV</a> ·
<a href="../reports/staff-route-2/">Отчёт и исходные образцы Stanislav</a></p>"""
page += "\n".join(cards) + "</main></html>"
(ROOT / "docs/NARRATION_SCRIPT.html").write_text(page)
with (ROOT / "docs/NARRATION_SCRIPT.csv").open("w", newline="", encoding="utf-8-sig") as file:
    writer = csv.writer(file)
    writer.writerow(["Номер записи", "Маршрут", "Номер шага", "Название шага", "Точный текст", "Название файла", "Обязательная"])
    for index, record in enumerate(records, 1):
        for use in record["uses"]:
            writer.writerow([index, use["routeName"], use["step"], use["stepTitle"], record["text"],
                             Path(record["file"]).name, "Да" if record["required"] else "Нет"])
print("Prepared", len(records), "recording scripts; no speech generated.")
