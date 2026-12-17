"""Publish a lightweight screenshot gallery after browser tests pass."""
import html
import json
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
source = root / "output/staff-route-2"
destination = root / "reports/staff-route-2"
destination.mkdir(parents=True, exist_ok=True)
results = json.loads((source / "test-results.json").read_text())
for name in ("update-results.json", "layout-results.json"):
    results.extend(json.loads((source / name).read_text()))
catalog = json.loads((root / "data/route.json").read_text())
banquet = next(route for route in catalog["routes"] if route["id"] == "banquet-green-5")
cards = [("start-390", "Выбор направления")]
for index, entry in enumerate(banquet["steps"], 1):
    key = entry if isinstance(entry, str) else entry["ref"]
    cards.append((f"banquet-{index:02}", f"{index:02} · {catalog['stepLibrary'][key]['shortTitle']}"))
cards.append(("finish-green-5", "Маршрут завершён · GREEN 5"))
figures = []
for name, title in cards:
    image = Image.open(source / f"{name}.png").convert("RGB")
    image.save(destination / f"{name}.webp", quality=86, method=6)
    figures.append(f'<figure><a href="{name}.webp"><img loading="lazy" src="{name}.webp" width="390" height="844" alt="{html.escape(title)}"></a><figcaption>{html.escape(title)}</figcaption></figure>')
(destination / "test-results.json").write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n")
document = """<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>COSMOS · STAFF ROUTE 2.0 · Визуальный отчёт</title>
<style>*{box-sizing:border-box}body{margin:0;padding:32px 20px;background:#f1f6f4;color:#12383c;font:16px/1.65 system-ui,sans-serif}
main{max-width:1280px;margin:auto}h1{font-size:clamp(28px,5vw,48px);line-height:1.15;letter-spacing:-.04em}
.eyebrow{color:#006068;font-size:12px;letter-spacing:.15em}section{margin:36px 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:24px}
figure{margin:0;padding:12px;border:1px solid #d5e0da;background:white;border-radius:20px}img{display:block;width:100%;height:auto;border-radius:12px}
figcaption{padding:14px 4px 4px;font-weight:600}a{color:#006068}.status{border-left:3px solid #c3a25a;padding:12px 20px;background:white}
</style><main><p class="eyebrow">COSMOS · STAFF ROUTE 2.0</p><h1>Два направления.<br>Одна система навигации.</h1>
<p>Шведская линия · Банкет → GREEN 5</p>
<p><strong>Статус: подготовлено к выпуску в отдельной ветке.</strong> Рабочий сайт не обновлён до проверки на реальных телефонах.</p>
<section class="status"><strong>Реализовано</strong><ul>
<li>Выбор направления после фирменной заставки, проверка формы, отдельный прогресс и восстановление.</li>
<li>19 экранов банкетного маршрута, 14 фотографий, стрелки и контур кнопки второго этажа.</li>
<li>Общие ориентиры без дублирования; первый маршрут сохранён, добавлены камеры хранения.</li>
<li>Новые локальные русские MP3 (Milena), остановка звука при переходах.</li>
<li>Оба маршрута, фото и аудио доступны офлайн после подтверждённой загрузки.</li></ul></section>
<section><h2>Проверки</h2><p>Chromium и WebKit: 320, 375, 390, 430 px, все банкетные шаги,
прогресс, переключение направлений, отсутствие горизонтального переполнения и ошибок консоли.
Дополнительно — офлайн-перезапуск, фото обеих веток, MP3 Range, миграция старого прогресса и обновление установленной PWA v71 → v72.</p>
<p><a href="test-results.json">Машиночитаемые результаты</a> · <a href="../../docs/STAFF_ROUTE_2.md">Технический отчёт</a></p>
<p><strong>Физические iPhone и Android не использовались.</strong> Проверка выполнена в браузерных движках с мобильными размерами экрана.
Новые записи синтезированы локально, это не голос Stanislav. Аппаратную установку PWA и субъективное качество речи нужно подтвердить на устройствах.</p></section>
<section><h2>Все экраны · 390 px</h2><div class="grid">"""
document += "\n".join(figures)
document += '</div></section><p><a href="../../">Открыть навигацию COSMOS</a></p></main></html>'
(destination / "index.html").write_text(document)
print(destination / "index.html")
