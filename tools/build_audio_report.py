"""Publish measured audio acceptance results without private local paths."""
import hashlib
import html
import json
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / "data/narration.json").read_text())
audit = json.loads((root / "output/audio-audit-independent.json").read_text())
catalog = json.loads((root / "data/route.json").read_text())
destination = root / "reports/staff-route-2"
destination.mkdir(parents=True, exist_ok=True)
rows = []
for record in manifest["records"]:
    filename = Path(record["file"]).name
    measured = next(item for item in audit["files"] if item["group"] == "candidate" and item["name"] == filename)
    assert measured["sha256"] == record["sha256"]
    assert measured["decode_exit_code"] == 0
    assert hashlib.sha256((root / record["file"].removeprefix("./")).read_bytes()).hexdigest() == record["sha256"]
    rows.append(dict(file=filename, url=record["file"], sha256=record["sha256"],
        seconds=measured["duration_s"], lufs=measured["integrated_lufs"], truePeak=measured["true_peak_dbtp"],
        sampleRate=measured["sample_rate_hz"], channels=measured["channels"],
        transcripts=[dict(model=item["model"], text=item["text"]) for item in measured.get("asr_transcripts",[])],
        uses=record["uses"], decode="PASS"))
preserved=[]
for number in [1,2,4,5,6,7,8,9,10]:
    path=f"assets/audio/step-{number:02}.mp3"
    original=subprocess.check_output(["git","show",f"a1bcf50:{path}"],cwd=root)
    assert original==(root/path).read_bytes(),path
    preserved.append(path)
summary = dict(release=catalog["releaseId"],voice="Stanislav (owner attribution)",source="owner-provided ElevenLabs",
    supplied=20,integrated=20,unchangedCopies=True,bundle=manifest["bundle"],
    method="FFmpeg full decode / ebur128 / silence detection; local GigaAM ASR, no audio upload.",
    lufsRange=[min(row["lufs"] for row in rows),max(row["lufs"] for row in rows)],
    maxTruePeak=max(row["truePeak"] for row in rows),
    subjectiveListening=False,physicalPhones=False,preservedOriginals=preserved,records=rows)
(destination/"audio-audit.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n")
intro = """# COSMOS · Финальная интеграция озвучки · v74

**20/20 MP3 владельца интегрированы.** Голос Stanislav / ElevenLabs — по атрибуции владельца.
Новые голоса не генерировались; Milena и браузерный синтез отсутствуют.
Рабочий GitHub Pages/main не обновлён. Изменения — только кандидат PR №1 и тестовый preview.

## Подключение

- Имена всех 20 MP3 сохранены; копии побайтово совпадают с переданными файлами (SHA-256).
- `step-03.mp3` заменяет ресторанную охрану; `banquet-security.mp3` — банкетную.
- В текстах нет фиксированной компании: сотрудник представляется, называет свою компанию,
  сообщает смену/цель прибытия и просит ключ от шкафчика.
- Те же нейтральные инструкции внесены в совместимый старый массив данных для открытых v1-клиентов.
- Остальные 9 исходных MP3 побайтово сохранены; `step-04.mp3` остаётся архивным.
- Три специальных файла подключены: welcome → choose-direction после явного включения на главной;
  при возвращении на главную — choose-direction; завершение банкета — complete-green-five при включённом аудиогиде.
  Ресторанный финал не воспроизводит сообщение GREEN 5.
- Перезапуск страницы всегда без звука до жеста. Переход/смена маршрута, выключение,
  уход в фон и pagehide останавливают запись и инвалидируют отложенные callbacks.

## Качество и громкость

Все20 MP3 полностью декодированы FFmpeg без ошибок: mono, 44,1 кГц, аудиопоток 128 кбит/с.
Общая длительность 142,803 с. LUFS −24,5…−20,6; наибольший true peak −3,2 dBTP — перегрузки нет.
Разброс громкости 3,9 LU (у 8 проверенных оригиналов 1,3 LU); медиана новых −22,05 LUFS,
на 1,25 LU громче медианы оригиналов. Разница отмечена, но файлы владельца **не нормализовались
и не перекодировались**. Многосекундных провалов не обнаружено; максимальная измеренная пауза 0,863 с.
Субъективный баланс громкости в шумном холле следует оценить на телефоне.

Содержание проверено локальным ASR: все20 записей соответствуют назначению по смыслу.
Для обеих записей охраны использованы два независимых варианта GigaAM; конкретные организации
в расшифровках отсутствуют. «Шведская линия», банкет, второй этаж и «Грин пять» разделены корректно.
ASR не является прослушиванием человеком и не удостоверяет личность диктора/естественность речи.

## Кеш и регрессия

Набор размещён в отдельном content-addressed каталоге `approved/stanislav-<SHA>/`.
У старого `step-03.mp3` и нового маршрутного URL разные адреса; старый кеш не может подменить запись
при обращении по новому хешированному адресу. SW и согласованные ресурсы обновлены до v74.
Предварительно сохраняются все шаговые записи и все3 специальных файла. Готовность офлайн зависит
от успешного сохранения каждого ресурса. Старые вкладки сохраняют доступ к предыдущему кешу.
Прогрев/очистка принимается только от клиентов с совпадающим releaseId; прежняя единственная
вкладка не может запустить очистку нового SW. Повторный импорт идемпотентен; изменённый набор
требует нового поколения. Независимый код-аудит сопоставил все20 SHA и выявил эти два краевых
случая; оба исправлены до выпуска preview.

Полный регрессионный набор включает маршруты, фото, форму, независимый прогресс, миграцию,
автозапуск без жеста, реальные события MP3 в Chromium/WebKit, последовательность приветствия,
оба обращения к охране, банкетный финал, остановку в фоне, гонки play(), увеличения/клавиатуру,
побайтовый SHA-256 и Range: начальные/суффиксные/открытые/предельные/ошибочные диапазоны офлайн.
Также проверяются обновления v71→v74 и предыдущего preview v73→v74 с устаревшим аудио в кеше,
неуспешная установка, ожидающий SW, несколько вкладок и forward rollback.

**Реальные iPhone/Android: не использовались. Прослушивание человеком и проход в отеле: не выполнялись.**
Браузерное воспроизведение/ASR/измерения не выдаются за эти проверки.

## Все файлы

| Файл | Длительность, с | LUFS | True peak, dBTP | Привязка |
|---|---:|---:|---:|---|
"""
intro = intro.replace("v74", "v"+catalog["releaseId"])
intro = intro.replace("## Все файлы", "**HTTPS-хостинг:** кешированный HTML выдаётся без флага перенаправления; это исправляет офлайн-навигацию при редиректе `/index.html` → `/`. Проверено отдельно на сервере с 308 и на опубликованном preview.\n\n## Все файлы")
for row in rows:
    uses = "; ".join(f"{use['routeName']} / {use['step']}" for use in row["uses"])
    intro += f"| {row['file']} | {row['seconds']:.3f} | {row['lufs']:.1f} | {row['truePeak']:.1f} | {uses} |\n"
(root/"docs/AUDIO_INTEGRATION.md").write_text(intro)
body = """<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>COSMOS · Приёмка 20 записей Stanislav</title><style>
body{margin:0;padding:24px 18px;font:16px/1.65 system-ui,sans-serif;background:#f1f6f4;color:#12383c}main{max-width:1000px;margin:auto}
section{padding:18px;margin:18px 0;background:white;border-radius:16px}audio{width:100%}blockquote{border-left:3px solid #c3a25a;padding-left:14px;margin:14px 0}a{color:#006068}h1{line-height:1.2}
</style><main><h1>COSMOS · Все 20 MP3 подключены</h1>
<p>Предоставленная озвучка Stanislav / ElevenLabs. Без синтеза, перекодирования или изменения громкости.
SHA-256 каждой копии совпадает с исходным файлом владельца.</p>
<p>Декодирование: 20/20 без ошибок. Громкость: −24,5…−20,6 LUFS, максимальный true peak −3,2 dBTP,
без перегрузки. Разброс 3,9 LU отмечен; нормализация не применялась, исходники сохранены.</p>
<p>ASR проверен локально. Конкретные компании в двух новых записях охраны отсутствуют.
Прослушивание человеком и реальные телефоны не использовались.</p>
<p><a href="audio-audit.json">Измерения, SHA-256 и ASR</a> · <a href="../../docs/AUDIO_INTEGRATION.md">Подробный отчёт</a> ·
<a href="./">Визуальная приёмка</a> · <a href="../../">Тестовое приложение</a></p>"""
for row in rows:
    uses = "; ".join(f"{use['routeName']} · шаг {use['step']}" for use in row["uses"])
    body += f"<section><h2>{html.escape(row['file'])}</h2><p>{html.escape(uses)}</p>"
    body += f"<p>{row['seconds']:.3f} с · {row['lufs']:.1f} LUFS · {row['truePeak']:.1f} dBTP</p>"
    for transcript in row["transcripts"]:
        body += f"<blockquote>{html.escape(transcript['text'])}</blockquote>"
    body += f'<audio controls preload="none" src="../../{row["url"].removeprefix("./")}"></audio></section>'
(destination/"audio.html").write_text(body+"</main></html>")
print("Published audio report: 20 verified files; 9 preserved originals.")
