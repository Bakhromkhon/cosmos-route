// Generated from route.json. Do not edit separately.
window.ROUTE_DATA = {
  "schemaVersion": 2,
  "object": {
    "id": "cosmos-pribaltiyskaya",
    "type": "Отель",
    "name": "Космос Прибалтийская",
    "destinationType": "Ресторан",
    "destinationName": "Шведская Линия",
    "estimatedMinutes": "5–7 минут",
    "supervisor": {
      "label": "Супервайзер",
      "numbers": [
        "2753",
        "2747"
      ]
    }
  },
  "stepLibrary": {
    "facade": {
      "badge": "1",
      "icon": "facade",
      "shortTitle": "Фасад",
      "title": "Подойдите к фасаду отеля",
      "description": "Старт у фасада COSMOS.",
      "action": "Идите к входу для персонала.",
      "context": "Старт маршрута",
      "image": "./assets/images/step-1-fasad-v2.jpg",
      "alt": "Фасад отеля",
      "details": [
        "Ориентир: центральный фасад COSMOS.",
        "Не заходите через вход для гостей."
      ],
      "id": "facade",
      "audio": "./assets/audio/step-01.mp3"
    },
    "entrance": {
      "badge": "2",
      "icon": "door",
      "shortTitle": "Вход",
      "title": "Зайдите в служебную дверь",
      "description": "Ищите вход STAFF ONLY.",
      "action": "Откройте дверь и заходите.",
      "context": "Вход в здание",
      "image": "./assets/images/step-2-vhod-v2.jpg",
      "alt": "Служебный вход",
      "details": [
        "Если рядом поток гостей, вы идёте не туда.",
        "Ориентируйтесь на служебную дверь."
      ],
      "id": "entrance",
      "audio": "./assets/audio/step-02.mp3"
    },
    "security": {
      "badge": "3",
      "icon": "security",
      "shortTitle": "Охрана",
      "title": "Подойдите к охране",
      "description": "Возьмите ключ от шкафчика.",
      "action": "Подойдите к охране и представьтесь.",
      "context": "Проверка на входе",
      "image": "./assets/images/step-3-ohrana-v2.jpg",
      "alt": "Охрана и турникеты",
      "script": "Здравствуйте! Меня зовут [ваше имя]. Я из компании [название вашей компании]. Приехал(а) на смену в ресторан «Шведская линия». Выдайте, пожалуйста, ключ от шкафчика.",
      "details": [
        "Охрана слева.",
        "Возьмите ключ от шкафчика."
      ],
      "id": "security",
      "audio": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/step-03.mp3",
      "narration": "Подойдите к охране и представьтесь. Назовите свою компанию. Сообщите, что приехали на смену в ресторан «Шведская линия». Попросите ключ от шкафчика."
    },
    "lockers": {
      "badge": "4",
      "icon": "locker",
      "shortTitle": "Шкафчик",
      "title": "Найдите свой шкафчик",
      "description": "Верхнюю одежду оставьте в шкафчиках внизу.",
      "action": "Найдите шкафчик и оставьте верхнюю одежду.",
      "context": "Подготовка",
      "image": "./assets/images/step-4-shkafchik-v2.jpg",
      "alt": "Шкафчики",
      "details": [
        "Шкафчики справа.",
        "Ценные вещи оставьте в оранжевых камерах хранения."
      ],
      "id": "lockers",
      "audio": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/lockers.mp3",
      "narration": "Найдите свой шкафчик внизу. Оставьте здесь верхнюю одежду. Ценные вещи храните в оранжевых камерах хранения."
    },
    "changing": {
      "badge": "5-6",
      "icon": "changing",
      "shortTitle": "Раздевалки",
      "title": "Идите к своей раздевалке",
      "description": "Проход к раздевалкам по коридору.",
      "action": "Идите до своей раздевалки.",
      "context": "Переодевание",
      "image": "./assets/images/step-5-6-razdevalki-v2.jpg",
      "alt": "Раздевалки и коридор",
      "details": [
        "Мужская справа.",
        "Женская слева.",
        "Потом вернитесь в холл."
      ],
      "id": "changing",
      "audio": "./assets/audio/step-05.mp3"
    },
    "swedish-corridor": {
      "badge": "7",
      "icon": "corridor",
      "shortTitle": "Коридор",
      "title": "Идите по зелёному коридору",
      "description": "Здесь без поворотов.",
      "action": "Идите прямо по зелёному коридору.",
      "context": "Длинный проход",
      "image": "./assets/images/step-7-koridor-v2.jpg",
      "alt": "Зелёный коридор",
      "details": [
        "Идите только прямо.",
        "Не сворачивайте."
      ],
      "id": "swedish-corridor",
      "audio": "./assets/audio/step-06.mp3"
    },
    "laundry": {
      "badge": "8",
      "icon": "split",
      "shortTitle": "Прачечная",
      "title": "Держитесь правой стороны",
      "description": "Прачечная слева, лифт справа.",
      "action": "Если форма готова, идите к лифту справа.",
      "context": "Развилка",
      "image": "./assets/images/step-8-prachechnaya-v2.jpg",
      "alt": "Прачечная и лифт",
      "details": [
        "Прачечная слева.",
        "Лифт справа."
      ],
      "id": "laundry",
      "audio": "./assets/audio/step-07.mp3"
    },
    "swedish-lift": {
      "badge": "9",
      "icon": "lift",
      "shortTitle": "Лифт",
      "title": "Вызовите лифт",
      "description": "Подойдёт любой лифт.",
      "action": "Зайдите в лифт и нажмите 1.",
      "context": "Подъём",
      "image": "./assets/images/step-9-lift-v2.jpg",
      "alt": "Вызов лифта",
      "details": [
        "Можно любой лифт.",
        "Нужен этаж 1."
      ],
      "id": "swedish-lift",
      "audio": "./assets/audio/step-08.mp3"
    },
    "guest-door": {
      "badge": "10",
      "icon": "guest-door",
      "shortTitle": "Дверь",
      "title": "Идите к коричневой двери",
      "description": "Дальше уже гостевая зона.",
      "action": "Откройте дверь аккуратно.",
      "context": "Выход в гостевую зону",
      "image": "./assets/images/step-10-dver-v2.jpg",
      "alt": "Коричневая дверь",
      "details": [
        "Снаружи могут быть гости.",
        "Не выходите резко."
      ],
      "id": "guest-door",
      "audio": "./assets/audio/step-09.mp3"
    },
    "restaurant": {
      "badge": "11",
      "icon": "green",
      "shortTitle": "Шведская",
      "title": "Вход в Шведскую Линию",
      "description": "Финальная точка маршрута.",
      "action": "Заходите в стеклянные двери справа.",
      "context": "Финиш",
      "image": "./assets/images/step-11-green-v2.jpg",
      "alt": "Вход в ресторан Шведская Линия",
      "details": [
        "Идите прямо.",
        "Шведская Линия будет справа."
      ],
      "id": "restaurant",
      "audio": "./assets/audio/step-10.mp3"
    },
    "valuables": {
      "id": "valuables",
      "badge": "",
      "icon": "locker",
      "shortTitle": "Камеры хранения",
      "title": "Оставьте ценные вещи",
      "description": "Камеры хранения",
      "action": "После регистрации у охраны оставьте ценные личные вещи в оранжевых камерах хранения. Верхнюю одежду оставьте в шкафчиках внизу.",
      "context": "Подготовка",
      "image": "./assets/images/IMG_5364.jpg",
      "alt": "Камеры хранения",
      "details": [
        "После регистрации у охраны оставьте ценные личные вещи в оранжевых камерах хранения. Верхнюю одежду оставьте в шкафчиках внизу."
      ],
      "audio": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/valuables.mp3",
      "narration": "После регистрации у охраны оставьте ценные личные вещи в оранжевых камерах хранения. Верхнюю одежду оставьте в шкафчиках внизу."
    },
    "return-hall": {
      "id": "return-hall",
      "badge": "",
      "icon": "corridor",
      "shortTitle": "Возвращение в холл",
      "title": "Вернитесь в холл",
      "description": "Возвращение в холл",
      "action": "После переодевания вернитесь в холл и направляйтесь прямо к зелёному коридору.",
      "context": "Банкет · GREEN 5",
      "image": "./assets/images/IMG_5365.jpg",
      "alt": "Возвращение в холл",
      "details": [
        "После переодевания вернитесь в холл и направляйтесь прямо к зелёному коридору."
      ],
      "audio": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/return-hall.mp3",
      "narration": "После переодевания вернитесь в холл и направляйтесь прямо к зелёному коридору."
    },
    "green-entry": {
      "id": "green-entry",
      "badge": "",
      "icon": "door",
      "shortTitle": "Вход в зелёный коридор",
      "title": "Пройдите через открытые двери",
      "description": "Вход в зелёный коридор",
      "action": "Пройдите через открытые двери. Первая дверь справа ведёт в лифтовой холл.",
      "context": "Банкет · GREEN 5",
      "image": "./assets/images/IMG_5366.jpg",
      "alt": "Вход в зелёный коридор",
      "details": [
        "Пройдите через открытые двери. Первая дверь справа ведёт в лифтовой холл."
      ],
      "audio": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/green-entry.mp3",
      "narration": "Пройдите через открытые двери. Первая дверь справа ведёт в лифтовой холл."
    },
    "banquet-corridor": {
      "id": "banquet-corridor",
      "badge": "",
      "icon": "corridor",
      "shortTitle": "Зелёный коридор",
      "title": "До первой двери справа",
      "description": "Зелёный коридор",
      "action": "Продолжайте движение прямо до первой двери справа. Не нужно проходить весь зелёный коридор.",
      "context": "Банкет · GREEN 5",
      "image": "./assets/images/IMG_5367.jpg",
      "alt": "Зелёный коридор",
      "details": [
        "Продолжайте движение прямо до первой двери справа. Не нужно проходить весь зелёный коридор."
      ],
      "audio": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/banquet-corridor.mp3",
      "narration": "Продолжайте движение прямо до первой двери справа. Не нужно проходить весь зелёный коридор."
    },
    "right-to-lifts": {
      "id": "right-to-lifts",
      "badge": "",
      "icon": "split",
      "shortTitle": "Поворот направо",
      "title": "Войдите в первую дверь справа",
      "description": "Поворот направо",
      "action": "Войдите в первую дверь справа. Это лифтовой холл.",
      "context": "Банкет · GREEN 5",
      "image": "./assets/images/IMG_5368.jpg",
      "alt": "Поворот направо",
      "details": [
        "Войдите в первую дверь справа. Это лифтовой холл."
      ],
      "audio": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/right-to-lifts.mp3",
      "narration": "Войдите в первую дверь справа. Это лифтовой холл."
    },
    "lift-hall": {
      "id": "lift-hall",
      "badge": "",
      "icon": "lift",
      "shortTitle": "Лифтовой холл",
      "title": "Пройдите к лифтам",
      "description": "Лифтовой холл",
      "action": "Пройдите к лифтам.",
      "context": "Банкет · GREEN 5",
      "image": "./assets/images/IMG_5369.jpg",
      "alt": "Лифтовой холл",
      "details": [
        "Пройдите к лифтам."
      ],
      "audio": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/lift-hall.mp3",
      "narration": "Пройдите к лифтам."
    },
    "three-lifts": {
      "id": "three-lifts",
      "badge": "",
      "icon": "lift",
      "shortTitle": "Три лифта",
      "title": "Вызовите лифт",
      "description": "Три лифта",
      "action": "Перед вами три лифта. Нажмите кнопку вызова лифта.",
      "context": "Банкет · GREEN 5",
      "image": "./assets/images/IMG_5370.jpg",
      "alt": "Три лифта",
      "details": [
        "Перед вами три лифта. Нажмите кнопку вызова лифта."
      ],
      "audio": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/three-lifts.mp3",
      "narration": "Перед вами три лифта. Нажмите кнопку вызова лифта."
    },
    "floor-two": {
      "id": "floor-two",
      "badge": "",
      "icon": "lift",
      "shortTitle": "Второй этаж",
      "title": "Нажмите кнопку «2»",
      "description": "Второй этаж",
      "action": "Войдите в лифт и нажмите кнопку «2».",
      "context": "Банкет · GREEN 5",
      "image": "./assets/images/IMG_5371.jpg",
      "alt": "Второй этаж",
      "details": [
        "Войдите в лифт и нажмите кнопку «2»."
      ],
      "audio": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/floor-two.mp3",
      "narration": "Войдите в лифт. Нажмите кнопку второго этажа — два.",
      "detailImage": "./assets/images/IMG_5371-detail.webp",
      "detailLabel": "Кнопка «2»"
    },
    "exit-two": {
      "id": "exit-two",
      "badge": "",
      "icon": "door",
      "shortTitle": "Выход на втором этаже",
      "title": "Выйдите в коридор",
      "description": "Выход на втором этаже",
      "action": "Выйдите из лифта и пройдите через открытую дверь в коридор.",
      "context": "Банкет · GREEN 5",
      "image": "./assets/images/IMG_5372.jpg",
      "alt": "Выход на втором этаже",
      "details": [
        "Выйдите из лифта и пройдите через открытую дверь в коридор."
      ],
      "audio": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/exit-two.mp3",
      "narration": "Выйдите из лифта и пройдите через открытую дверь в коридор."
    },
    "blue-corridor": {
      "id": "blue-corridor",
      "badge": "",
      "icon": "corridor",
      "shortTitle": "Коридор второго этажа",
      "title": "Идите до развилки",
      "description": "Коридор второго этажа",
      "action": "Продолжайте движение по коридору с синим ковролином до развилки.",
      "context": "Банкет · GREEN 5",
      "image": "./assets/images/IMG_5373.jpg",
      "alt": "Коридор второго этажа",
      "details": [
        "Продолжайте движение по коридору с синим ковролином до развилки."
      ],
      "audio": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/blue-corridor.mp3",
      "narration": "Продолжайте движение по коридору с синим ковролином до развилки."
    },
    "right-on-two": {
      "id": "right-on-two",
      "badge": "",
      "icon": "split",
      "shortTitle": "Поворот направо",
      "title": "На развилке поверните направо",
      "description": "Поворот направо",
      "action": "На развилке поверните направо.",
      "context": "Банкет · GREEN 5",
      "image": "./assets/images/IMG_5374.jpg",
      "alt": "Поворот направо",
      "details": [
        "На развилке поверните направо."
      ],
      "audio": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/right-on-two.mp3",
      "narration": "На развилке поверните направо."
    },
    "straight-on-two": {
      "id": "straight-on-two",
      "badge": "",
      "icon": "corridor",
      "shortTitle": "Движение прямо",
      "title": "Продолжайте прямо",
      "description": "Движение прямо",
      "action": "После поворота продолжайте движение прямо по коридору.",
      "context": "Банкет · GREEN 5",
      "image": "./assets/images/IMG_5375.jpg",
      "alt": "Движение прямо",
      "details": [
        "После поворота продолжайте движение прямо по коридору."
      ],
      "audio": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/straight-on-two.mp3",
      "narration": "После поворота продолжайте движение прямо по коридору."
    },
    "approach-green": {
      "id": "approach-green",
      "badge": "",
      "icon": "guest-door",
      "shortTitle": "Подход к залу",
      "title": "Найдите слева зал с номером 5",
      "description": "Подход к залу",
      "action": "Продолжайте движение. Слева найдите зал с зелёной отметкой и номером 5.",
      "context": "Банкет · GREEN 5",
      "image": "./assets/images/IMG_5376.jpg",
      "alt": "Подход к залу",
      "details": [
        "Продолжайте движение. Слева найдите зал с зелёной отметкой и номером 5."
      ],
      "audio": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/approach-green.mp3",
      "narration": "Продолжайте движение. Слева найдите зал с зелёной отметкой и номером пять."
    },
    "green-five": {
      "id": "green-five",
      "badge": "",
      "icon": "green",
      "shortTitle": "GREEN 5",
      "title": "Вы прибыли к залу «Грин 5»",
      "description": "GREEN 5",
      "action": "Вы прибыли к залу «Грин 5». Это постоянное место сбора официантов перед банкетами. Ожидайте здесь. Информация о дальнейшем маршруте будет размещена на навигационной стойке.",
      "context": "Банкет · GREEN 5",
      "image": "./assets/images/IMG_5377.jpg",
      "alt": "GREEN 5",
      "details": [
        "Вы прибыли к залу «Грин 5». Это постоянное место сбора официантов перед банкетами. Ожидайте здесь. Информация о дальнейшем маршруте будет размещена на навигационной стойке."
      ],
      "audio": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/green-five.mp3",
      "narration": "Вы прибыли к залу «Грин пять». Это постоянное место сбора официантов перед банкетами. Ожидайте здесь. Информация о дальнейшем маршруте будет размещена на навигационной стойке.",
      "detailImage": "./assets/images/IMG_5377-detail.webp",
      "detailLabel": "Отметка зала 5"
    }
  },
  "routes": [
    {
      "id": "swedish-line",
      "title": "Шведская линия",
      "floor": 1,
      "destinationType": "Ресторан",
      "destinationName": "Шведская линия",
      "estimatedMinutes": "5–7 минут",
      "steps": [
        "facade",
        "entrance",
        "security",
        "valuables",
        "lockers",
        "changing",
        "swedish-corridor",
        "laundry",
        "swedish-lift",
        "guest-door",
        "restaurant"
      ]
    },
    {
      "id": "banquet-green-5",
      "title": "Банкет",
      "floor": 2,
      "destinationType": "Зал",
      "destinationName": "GREEN 5",
      "estimatedMinutes": null,
      "supervisor": null,
      "steps": [
        "facade",
        "entrance",
        {
          "ref": "security",
          "overrides": {
            "badge": "3",
            "icon": "security",
            "shortTitle": "Охрана",
            "title": "Подойдите к охране",
            "description": "Возьмите ключ от шкафчика.",
            "action": "Подойдите к охране и представьтесь.",
            "context": "Проверка на входе",
            "image": "./assets/images/step-3-ohrana-v2.jpg",
            "alt": "Охрана и турникеты",
            "script": "Здравствуйте! Меня зовут [ваше имя]. Я из компании [название вашей компании]. Приехал(а) на банкетную смену. Место сбора — зал «Грин 5» на втором этаже. Выдайте, пожалуйста, ключ от шкафчика.",
            "details": [
              "Охрана слева.",
              "Возьмите ключ от шкафчика."
            ],
            "id": "security",
            "audio": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/banquet-security.mp3",
            "narration": "Подойдите к охране и представьтесь. Назовите свою компанию. Сообщите, что приехали на банкетную смену. Место сбора — зал «Грин пять» на втором этаже. Попросите ключ от шкафчика."
          }
        },
        "valuables",
        "lockers",
        "changing",
        "return-hall",
        "green-entry",
        "banquet-corridor",
        "right-to-lifts",
        "lift-hall",
        "three-lifts",
        "floor-two",
        "exit-two",
        "blue-corridor",
        "right-on-two",
        "straight-on-two",
        "approach-green",
        "green-five"
      ]
    }
  ],
  "steps": [
    {
      "badge": "1",
      "icon": "facade",
      "shortTitle": "Фасад",
      "title": "Подойдите к фасаду отеля",
      "description": "Старт у фасада COSMOS.",
      "action": "Идите к входу для персонала.",
      "context": "Старт маршрута",
      "image": "./assets/images/step-1-fasad-v2.jpg",
      "alt": "Фасад отеля",
      "details": [
        "Ориентир: центральный фасад COSMOS.",
        "Не заходите через вход для гостей."
      ]
    },
    {
      "badge": "2",
      "icon": "door",
      "shortTitle": "Вход",
      "title": "Зайдите в служебную дверь",
      "description": "Ищите вход STAFF ONLY.",
      "action": "Откройте дверь и заходите.",
      "context": "Вход в здание",
      "image": "./assets/images/step-2-vhod-v2.jpg",
      "alt": "Служебный вход",
      "details": [
        "Если рядом поток гостей, вы идёте не туда.",
        "Ориентируйтесь на служебную дверь."
      ]
    },
    {
      "badge": "3",
      "icon": "security",
      "shortTitle": "Охрана",
      "title": "Подойдите к охране",
      "description": "Возьмите ключ от шкафчика.",
      "action": "Подойдите к охране и представьтесь.",
      "context": "Проверка на входе",
      "image": "./assets/images/step-3-ohrana-v2.jpg",
      "alt": "Охрана и турникеты",
      "script": "Здравствуйте! Меня зовут [ваше имя]. Я из компании [название вашей компании]. Приехал(а) на смену в ресторан «Шведская линия». Выдайте, пожалуйста, ключ от шкафчика.",
      "details": [
        "Охрана слева.",
        "Возьмите ключ от шкафчика."
      ]
    },
    {
      "badge": "4",
      "icon": "locker",
      "shortTitle": "Шкафчик",
      "title": "Найдите свой шкафчик",
      "description": "Оставьте вещи в шкафчике.",
      "action": "Найдите шкафчик и уберите вещи.",
      "context": "Подготовка",
      "image": "./assets/images/step-4-shkafchik-v2.jpg",
      "alt": "Шкафчики",
      "details": [
        "Шкафчики справа.",
        "Личные вещи в зал не брать."
      ]
    },
    {
      "badge": "5-6",
      "icon": "changing",
      "shortTitle": "Раздевалки",
      "title": "Идите к своей раздевалке",
      "description": "Проход к раздевалкам по коридору.",
      "action": "Идите до своей раздевалки.",
      "context": "Переодевание",
      "image": "./assets/images/step-5-6-razdevalki-v2.jpg",
      "alt": "Раздевалки и коридор",
      "details": [
        "Мужская справа.",
        "Женская слева.",
        "Потом вернитесь в холл."
      ]
    },
    {
      "badge": "7",
      "icon": "corridor",
      "shortTitle": "Коридор",
      "title": "Идите по зелёному коридору",
      "description": "Здесь без поворотов.",
      "action": "Идите прямо по зелёному коридору.",
      "context": "Длинный проход",
      "image": "./assets/images/step-7-koridor-v2.jpg",
      "alt": "Зелёный коридор",
      "details": [
        "Идите только прямо.",
        "Не сворачивайте."
      ]
    },
    {
      "badge": "8",
      "icon": "split",
      "shortTitle": "Прачечная",
      "title": "Держитесь правой стороны",
      "description": "Прачечная слева, лифт справа.",
      "action": "Если форма готова, идите к лифту справа.",
      "context": "Развилка",
      "image": "./assets/images/step-8-prachechnaya-v2.jpg",
      "alt": "Прачечная и лифт",
      "details": [
        "Прачечная слева.",
        "Лифт справа."
      ]
    },
    {
      "badge": "9",
      "icon": "lift",
      "shortTitle": "Лифт",
      "title": "Вызовите лифт",
      "description": "Подойдёт любой лифт.",
      "action": "Зайдите в лифт и нажмите 1.",
      "context": "Подъём",
      "image": "./assets/images/step-9-lift-v2.jpg",
      "alt": "Вызов лифта",
      "details": [
        "Можно любой лифт.",
        "Нужен этаж 1."
      ]
    },
    {
      "badge": "10",
      "icon": "guest-door",
      "shortTitle": "Дверь",
      "title": "Идите к коричневой двери",
      "description": "Дальше уже гостевая зона.",
      "action": "Откройте дверь аккуратно.",
      "context": "Выход в гостевую зону",
      "image": "./assets/images/step-10-dver-v2.jpg",
      "alt": "Коричневая дверь",
      "details": [
        "Снаружи могут быть гости.",
        "Не выходите резко."
      ]
    },
    {
      "badge": "11",
      "icon": "green",
      "shortTitle": "Шведская",
      "title": "Вход в Шведскую Линию",
      "description": "Финальная точка маршрута.",
      "action": "Заходите в стеклянные двери справа.",
      "context": "Финиш",
      "image": "./assets/images/step-11-green-v2.jpg",
      "alt": "Вход в ресторан Шведская Линия",
      "details": [
        "Идите прямо.",
        "Шведская Линия будет справа."
      ]
    }
  ],
  "releaseId": "74",
  "audioStatus": {
    "policy": "owner-recordings-only",
    "pendingRequired": 0,
    "voice": "Stanislav",
    "provider": "ElevenLabs",
    "suppliedFiles": 20,
    "bundle": "9c4a3f2d2c18efaa"
  },
  "screenAudio": {
    "welcome": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/welcome.mp3",
    "choose-direction": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/choose-direction.mp3",
    "complete-green-five": "./assets/audio/approved/stanislav-9c4a3f2d2c18efaa/complete-green-five.mp3"
  }
};
