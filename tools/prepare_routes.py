"""Build route catalog, optimized original photographs and offline narration.

Run once with --photos ~/Downloads; subsequent runs keep the catalog.
No generative image editing: only resize/compress and navigation annotations.
"""
import argparse
import copy
import json
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def build_catalog():
    path = ROOT / "data/route.json"
    old = json.loads(path.read_text())
    if old.get("schemaVersion") == 2:
        return old
    baseline = ROOT / "tests/fixtures/route-v1.json"
    baseline.parent.mkdir(parents=True, exist_ok=True)
    baseline.write_text(json.dumps(old, ensure_ascii=False, indent=2) + "\n")
    ids = ["facade", "entrance", "security", "lockers", "changing",
           "swedish-corridor", "laundry", "swedish-lift", "guest-door", "restaurant"]
    library = {}
    for n, (key, step) in enumerate(zip(ids, old["steps"]), 1):
        library[key] = dict(step, id=key, audio=f"./assets/audio/step-{n:02}.mp3")
    library["lockers"].update(
        description="Верхнюю одежду оставьте в шкафчиках внизу.",
        action="Найдите шкафчик и оставьте верхнюю одежду.",
        details=["Шкафчики справа.", "Ценные вещи оставьте в оранжевых камерах хранения."],
        audio="./assets/audio/lockers.mp3",
        narration="Найдите свой шкафчик внизу. Оставьте здесь верхнюю одежду. Ценные вещи храните в оранжевых камерах хранения.")
    rows = [
        (5364, "valuables", "Камеры хранения", "Оставьте ценные вещи",
         "После регистрации у охраны оставьте ценные личные вещи в оранжевых камерах хранения. Верхнюю одежду оставьте в шкафчиках внизу.", "locker"),
        (5365, "return-hall", "Возвращение в холл", "Вернитесь в холл",
         "После переодевания вернитесь в холл и направляйтесь прямо к зелёному коридору.", "corridor"),
        (5366, "green-entry", "Вход в зелёный коридор", "Пройдите через открытые двери",
         "Пройдите через открытые двери. Первая дверь справа ведёт в лифтовой холл.", "door"),
        (5367, "banquet-corridor", "Зелёный коридор", "До первой двери справа",
         "Продолжайте движение прямо до первой двери справа. Не нужно проходить весь зелёный коридор.", "corridor"),
        (5368, "right-to-lifts", "Поворот направо", "Войдите в первую дверь справа",
         "Войдите в первую дверь справа. Это лифтовой холл.", "split"),
        (5369, "lift-hall", "Лифтовой холл", "Пройдите к лифтам",
         "Пройдите к лифтам.", "lift"),
        (5370, "three-lifts", "Три лифта", "Вызовите лифт",
         "Перед вами три лифта. Нажмите кнопку вызова лифта.", "lift"),
        (5371, "floor-two", "Второй этаж", "Нажмите кнопку «2»",
         "Войдите в лифт и нажмите кнопку «2».", "lift"),
        (5372, "exit-two", "Выход на втором этаже", "Выйдите в коридор",
         "Выйдите из лифта и пройдите через открытую дверь в коридор.", "door"),
        (5373, "blue-corridor", "Коридор второго этажа", "Идите до развилки",
         "Продолжайте движение по коридору с синим ковролином до развилки.", "corridor"),
        (5374, "right-on-two", "Поворот направо", "На развилке поверните направо",
         "На развилке поверните направо.", "split"),
        (5375, "straight-on-two", "Движение прямо", "Продолжайте прямо",
         "После поворота продолжайте движение прямо по коридору.", "corridor"),
        (5376, "approach-green", "Подход к залу", "Найдите слева зал с номером 5",
         "Продолжайте движение. Слева найдите зал с зелёной отметкой и номером 5.", "guest-door"),
        (5377, "green-five", "GREEN 5", "Вы прибыли к залу «Грин 5»",
         "Вы прибыли к залу «Грин 5». Это постоянное место сбора официантов перед банкетами. Ожидайте здесь. Информация о дальнейшем маршруте будет размещена на навигационной стойке.", "green"),
    ]
    for photo, key, short, title, action, icon in rows:
        library[key] = dict(id=key, badge="", icon=icon, shortTitle=short,
                            title=title, description=short, action=action,
                            context="Подготовка" if photo == 5364 else "Банкет · GREEN 5",
                            image=f"./assets/images/IMG_{photo}.jpg",
                            alt=short, details=[action],
                            audio=f"./assets/audio/{key}.mp3",
                            narration=action.replace("«Грин 5»", "«Грин пять»"))
    library["floor-two"]["narration"] = "Войдите в лифт. Нажмите кнопку второго этажа — два."
    # Original step-five audio remains valid; all original directions stay intact.
    common = ["facade", "entrance", "security", "valuables", "lockers", "changing"]
    swedish = common + ids[5:]
    banquet = common + [row[1] for row in rows[1:]]
    security = copy.deepcopy(library["security"])
    security.update(
        script="Здравствуйте! Я официант из компании АКМЭ. Приехал на банкетную смену. Место сбора — зал «Грин 5» на втором этаже. Мне нужен ключ от шкафчика.",
        audio="./assets/audio/banquet-security.mp3",
        narration="Подойдите к охране и представьтесь. Скажите: Здравствуйте! Я официант из компании АКМЭ. Приехал на банкетную смену. Место сбора — зал Грин пять на втором этаже. Мне нужен ключ от шкафчика.")
    # Compatibility payload for already-open v1 clients using network-first JSON.
    return dict(schemaVersion=2, object=old["object"], steps=old["steps"], stepLibrary=library, routes=[
        dict(id="swedish-line", title="Шведская линия", floor=1,
             destinationType="Ресторан", destinationName="Шведская линия",
             estimatedMinutes="5–7 минут", steps=swedish),
        dict(id="banquet-green-5", title="Банкет", floor=2,
             destinationType="Зал", destinationName="GREEN 5", estimatedMinutes=None,
             supervisor=None,
             steps=[dict(ref="security", overrides=security) if x == "security" else x for x in banquet])
    ])


def photos(source):
    from PIL import Image, ImageDraw, ImageOps
    dest = ROOT / "assets/images"
    for n in range(5364, 5378):
        original = ImageOps.exif_transpose(Image.open(source / f"IMG_{n}.jpg")).convert("RGB")
        # Annotate in source-relative coordinates, never crop architecture.
        if n in (5368, 5374):
            draw = ImageDraw.Draw(original)
            w, h = original.size
            coords = [(0.36, .72), (.59, .72), (.59, .65), (.70, .76),
                      (.59, .87), (.59, .80), (.36, .80)]
            polygon = [(int(x*w), int(y*h)) for x, y in coords]
            draw.polygon(polygon, fill="#edce8c", outline="#173d40", width=max(3, w//400))
        if n == 5371:
            draw = ImageDraw.Draw(original)
            w, h = original.size
            draw.ellipse((int(.406*w), int(.524*h), int(.448*w), int(.581*h)),
                         outline="#efca78", width=max(4, w//300))
        for width in (1000, 1400):
            image = original.copy()
            image.thumbnail((width, round(width * original.height / original.width)))
            image.save(dest / f"IMG_{n}-{width}.webp", quality=86, method=6)
        # JPEG fallback/background must not download full 48-megapixel phone files.
        original.thumbnail((1600, 1600))
        original.save(dest / f"IMG_{n}.jpg", quality=86, optimize=True)


def audio(catalog):
    entries = list(catalog["stepLibrary"].values())
    entries += [x["overrides"] for r in catalog["routes"] for x in r["steps"] if isinstance(x, dict)]
    for step in entries:
        if not step.get("narration"):
            continue
        dest = ROOT / step["audio"].removeprefix("./")
        if dest.exists():
            continue
        with tempfile.TemporaryDirectory(prefix="cosmos-audio-") as directory:
            raw = Path(directory) / "voice.aiff"
            subprocess.run(["say", "-v", "Milena", "-r", "155", "-o", str(raw), step["narration"]], check=True)
            subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(raw),
                            "-codec:a", "libmp3lame", "-b:a", "96k", "-ar", "44100", str(dest)], check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--photos", type=Path)
    parser.add_argument("--audio", action="store_true")
    args = parser.parse_args()
    data = build_catalog()
    text = json.dumps(data, ensure_ascii=False, indent=2)
    (ROOT / "data/route.json").write_text(text + "\n")
    (ROOT / "data/route.js").write_text("// Generated from route.json. Do not edit separately.\nwindow.ROUTE_DATA = " + text + ";\n")
    if args.photos:
        photos(args.photos)
    if args.audio:
        audio(data)
