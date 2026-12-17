"""Build a mobile-friendly acceptance gallery from real automated screenshots."""
import html
import json
import subprocess
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
source = root / "output/staff-route-2"
destination = root / "reports/staff-route-2"
destination.mkdir(parents=True, exist_ok=True)
results = []
for name in ("test-results.json","update-results.json","layout-results.json",
             "cache-safety-results.json","comparison-results.json","audio-results.json",
             "preview-update-results.json","audio-cache-failure-results.json"):
    value = json.loads((source/name).read_text())
    results.extend(value if isinstance(value,list) else [value])
catalog = json.loads((root / "data/route.json").read_text())
public_results = source / "preview-smoke-results.json"
if public_results.exists():
    results.extend(item for item in json.loads(public_results.read_text()) if item.get("release") == catalog["releaseId"])
for image in source.glob("*.png"):
    if image.name.startswith("debug"):
        continue
    Image.open(image).convert("RGB").save(destination/f"{image.stem}.webp",quality=86,method=6)
(destination/"test-results.json").write_text(json.dumps(results,ensure_ascii=False,indent=2)+"\n")
def figure(name,title):
    return f'<figure><a href="{name}.webp"><img loading="lazy" src="{name}.webp" width="390" height="844" alt="{html.escape(title)}"></a><figcaption>{html.escape(title)}</figcaption></figure>'
def grid(items):
    return '<div class="grid">' + "".join(figure(*item) for item in items) + "</div>"
def heading(title):
    return "<h2>"+html.escape(title)+"</h2>"

page = """<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>COSMOS · Приёмка STAFF ROUTE 2.0</title><style>
*{box-sizing:border-box}body{margin:0;padding:28px 18px;background:#f1f6f4;color:#12383c;font:16px/1.65 system-ui,sans-serif}
main{max-width:1280px;margin:auto}h1{font-size:clamp(28px,5vw,46px);line-height:1.15;letter-spacing:-.04em}h2{line-height:1.3}
section{margin:36px 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:22px}
figure{margin:0;padding:10px;border:1px solid #d5e0da;background:white;border-radius:18px}img{display:block;width:100%;height:auto;border-radius:10px}
figcaption{padding:12px 4px 4px;font-weight:600}a{color:#006068}.status,blockquote{border-left:3px solid #c3a25a;padding:14px 20px;background:white}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.pair figure{padding:6px}.pair figcaption{font-size:13px}
.comparison{margin:24px 0;max-width:850px}audio{display:block;max-width:100%;margin:12px 0}.photo{margin:22px 0;max-width:900px}
code{overflow-wrap:anywhere}.eyebrow{letter-spacing:.15em;font-size:12px;color:#006068}li{margin:5px 0}
</style><main><p class="eyebrow">COSMOS · STAFF ROUTE 2.0 · v74</p>
<h1>Финальная приёмка.<br>Рабочий сайт не изменён.</h1>
<div class="status">Это временный предпросмотр PR №1.
<strong>Все 20 MP3 Stanislav предоставлены владельцем и интегрированы.</strong> Milena и автоматический TTS не используются.
Реальных мобильных устройств в выполненных проверках: <strong>0</strong>.</div>
<p><a href="../../">Открыть тестовую навигацию</a> · <a href="audio.html">Все 20 записей: прослушивание и измерения</a> ·
<a href="../../docs/NARRATION_SCRIPT.html">Привязка записей к шагам</a></p>
<p><a href="../../docs/ACCEPTANCE_AUDIT.md">Независимый аудит</a> · <a href="../../docs/DEVICE_ACCEPTANCE.md">Приёмка на телефонах</a> ·
<a href="../../docs/RELEASE_AND_ROLLBACK.md">План выпуска и отката</a></p>
<section><h2>Проверено</h2><ul><li>Chromium/WebKit: 320, 375, 390, 430 px, короткий экран, landscape и desktop.</li>
<li>Оба маршрута, фото/увеличения и все MP3 офлайн после подтверждённой загрузки, SHA-256 и Range двадцати файлов.</li>
<li>Изоляция прогресса, миграция, просмотр фото без потери завершённости, отсутствие ошибок консоли и горизонтального переполнения.</li>
<li>v71 → v74 и v73 → v74 с устаревшей записью охраны; активная оболочка не меняется при смене сервера; ожидающее поколение не удаляется;
ошибка установки не заменяет активную версию; несколько вкладок, активация офлайн, forward rollback.</li>
<li>Повороты и цели указателей проверены по всем 14 кадрам, без утверждения физической проходимости.</li></ul>
<p><a href="test-results.json">Машиночитаемые результаты</a>. <strong>Не проверено на реальных телефонах:</strong>
Safari/iPhone, Chrome/Android, аппаратная установка PWA, ограничения ОС и субъективная оценка речи.
Не выполнен проход по отелю.</p></section>
<section><h2>Единый аудиогид Stanislav</h2>
<p>Все20 MP3 полностью декодируются без ошибок. Громкость −24,5…−20,6 LUFS, максимальный true peak −3,2 dBTP:
без перегрузки. Файлы не перекодировались, SHA-256 совпадает с исходниками.
Две записи охраны проверены локальным ASR: конкретные компании отсутствуют.
Ниже — сохранённые записи фасада/лифта и новая универсальная запись охраны.
<a href="audio.html">Все записи и отчёт качества</a>. Прослушивание человеком не подменяется ASR.</p>"""
for num,label in [(1,"Фасад"),(3,"Охрана: ресторан"),(8,"Лифт: первый этаж")]:
    audio = catalog["stepLibrary"]["security"]["audio"] if num == 3 else f"./assets/audio/step-{num:02}.mp3"
    page += f'<p>{label} · step-{num:02}.mp3</p><audio controls preload="none" src="../../{audio.removeprefix("./")}"></audio>'
page += "</section><section>"+heading("До / после · старт")
page += '<div class="pair">'+figure("old-start","До: готовность и один маршрут")+figure("start-390","После: выбор двух направлений")+"</div></section>"
page += "<section>"+heading("Подготовка и завершение обоих маршрутов")
page += grid([("ready-swedish","Готовность · Шведская линия"),("ready-banquet","Готовность · Банкет"),
              ("finish-swedish","Завершение · ресторан"),("finish-green-5","Завершение · GREEN 5")])+"</section>"
page += "<section>"+heading("Банкет · все 19 экранов")
banquet = next(route for route in catalog["routes"] if route["id"]=="banquet-green-5")
items=[]
for index,entry in enumerate(banquet["steps"],1):
    key=entry if isinstance(entry,str) else entry["ref"]
    items.append((f"banquet-{index:02}",f"{index:02} · {catalog['stepLibrary'][key]['shortTitle']}"))
page += grid(items)+"</section>"
page += "<section>"+heading("Шведская линия · все 11 экранов после обновления")
first=next(route for route in catalog["routes"] if route["id"]=="swedish-line")
page += grid([(f"swedish-{i:02}",f"{i:02} · {catalog['stepLibrary'][key]['shortTitle']}") for i,key in enumerate(first["steps"],1)])+"</section>"
page += "<section>"+heading("Один и тот же ориентир · до / после")
for old,new in enumerate([1,2,3,5,6,7,8,9,10,11],1):
    page += f'<div class="comparison"><h3>Ориентир {old}: порядок и направление сохранены</h3><div class="pair">'
    page += figure(f"old-{old:02}",f"До · экран {old}")+figure(f"swedish-{new:02}",f"После · экран {new}")+"</div></div>"
page += "<p>Камеры хранения — новый экран 4. Шкафчик уточнён: верхняя одежда внизу, ценности в оранжевых камерах.</p></section>"
page += "<section>"+heading("Исправление указателей · исходный PR / приёмочный кандидат")
for n,label in [(5368,"Первая дверь справа"),(5374,"Правая ветка на втором этаже")]:
    before=destination/f"arrow-before-{n}.webp"
    before.write_bytes(subprocess.check_output(["git","show",f"cc97e43:assets/images/IMG_{n}-1400.webp"],cwd=root))
    page += f'<h3>{label}</h3><div class="pair"><figure><img src="{before.name}" alt="Указатель до исправления"><figcaption>До: конец на стене</figcaption></figure>'
    page += f'<figure><img src="../../assets/images/IMG_{n}-1400.webp" alt="Исправленный указатель"><figcaption>После: в видимый проход</figcaption></figure></div>'
page += "</section><section>"+heading("Все 14 фотографий · сверка с точным текстом")
for n in range(5364,5378):
    key=next(key for key,step in catalog["stepLibrary"].items() if step["image"].endswith(f"IMG_{n}.jpg"))
    step=catalog["stepLibrary"][key]
    index=next(i for i,entry in enumerate(banquet["steps"],1) if entry==key)
    page += f'<div class="photo"><h3>IMG_{n} · шаг {index} · {html.escape(step["shortTitle"])}</h3>'
    page += f'<a href="../../assets/images/IMG_{n}-1400.webp"><img loading="lazy" src="../../assets/images/IMG_{n}-1000.webp" alt="{html.escape(step["alt"])}"></a>'
    page += f'<blockquote>{html.escape(step["action"])}</blockquote></div>'
page += "<p>Зелёная эвакуационная стрелка на 5373 не относится к нашему маршруту. На 5377 читается номер 5 рядом с зелёной отметкой; название GREEN 5 и назначение места сбора предоставлены владельцем.</p></section>"
page += "<section>"+heading("Финальная анимация")
page += grid([("completion-motion","Печать успеха · движение"),("completion-settled","После завершения")])
page += "<p>Анимация печати 900 мс; reduced-motion её отключает. Светлые старт/финал и общий тёмный фото-маршрут используют одну бирюзово-золотую систему.</p></section></main></html>"
page = page.replace("v74", "v" + catalog["releaseId"])
(destination/"index.html").write_text(page)
print(destination/"index.html")
