"""Build route catalog and optimized original photographs. Never generate audio.

Run once with --photos ~/Downloads; subsequent runs keep the catalog.
No generative image editing: only resize/compress and navigation annotations.
"""
import argparse
import copy
import json
import math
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
        script="Здравствуйте! Меня зовут [ваше имя]. Я из компании [название вашей компании]. Приехал(а) на банкетную смену. Место сбора — зал «Грин 5» на втором этаже. Выдайте, пожалуйста, ключ от шкафчика.",
        audio="./assets/audio/banquet-security.mp3",
        narration="Подойдите к охране и представьтесь. Назовите свою компанию. Сообщите, что приехали на банкетную смену. Место сбора — зал Грин пять на втором этаже. Попросите ключ от шкафчика.")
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
            points = [(.32, .83), (.40, .83), (.50, .65)] if n == 5368 else [(.35, .83), (.49, .83), (.60, .66)]
            points = [(int(x*w), int(y*h)) for x, y in points]
            stroke = max(8, round(w*.012))
            draw.line(points, fill="#173d40", width=stroke+max(4, w//300), joint="curve")
            draw.line(points, fill="#edce8c", width=stroke, joint="curve")
            (x0,y0),(x1,y1) = points[-2:]
            angle = math.atan2(y1-y0, x1-x0)
            length = w*.052
            head = [(x1,y1)] + [(x1-length*math.cos(angle+a), y1-length*math.sin(angle+a)) for a in (-.48,.48)]
            draw.polygon(head, fill="#edce8c", outline="#173d40", width=max(3,w//450))
        if n == 5371:
            draw = ImageDraw.Draw(original)
            w, h = original.size
            draw.ellipse((int(.406*w), int(.524*h), int(.448*w), int(.581*h)),
                         outline="#efca78", width=max(4, w//300))
        if n == 5377:
            draw = ImageDraw.Draw(original)
            w, h = original.size
            draw.rounded_rectangle((int(.602*w),int(.287*h),int(.643*w),int(.340*h)),
                                   radius=max(4,w//500), outline="#efca78", width=max(4,w//400))
        if n in (5371, 5377):
            w, h = original.size
            box = (.385,.44,.505,.65) if n == 5371 else (.58,.265,.68,.39)
            detail = original.crop(tuple(round(v*(w if i%2==0 else h)) for i,v in enumerate(box)))
            detail = detail.resize((600, round(600*detail.height/detail.width)), Image.Resampling.LANCZOS)
            detail.save(dest/f"IMG_{n}-detail.webp", quality=90, method=6)
        for width in (1000, 1400):
            image = original.copy()
            image.thumbnail((width, round(width * original.height / original.width)))
            image.save(dest / f"IMG_{n}-{width}.webp", quality=86, method=6)
        # JPEG fallback/background must not download full 48-megapixel phone files.
        original.thumbnail((1600, 1600))
        original.save(dest / f"IMG_{n}.jpg", quality=86, optimize=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--photos", type=Path)
    args = parser.parse_args()
    data = build_catalog()
    text = json.dumps(data, ensure_ascii=False, indent=2)
    (ROOT / "data/route.json").write_text(text + "\n")
    (ROOT / "data/route.js").write_text("// Generated from route.json. Do not edit separately.\nwindow.ROUTE_DATA = " + text + ";\n")
    if args.photos:
        photos(args.photos)
