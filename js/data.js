/* ==========================================================================
   Season Brew — данные сайта
   Меню, секретные напитки, фразы экрана загрузки, предсказания,
   реплики бариста. Цены в тенге, все напитки и цены вымышлены.
   ========================================================================== */
(function () {
  'use strict';
  var SB = (window.SB = window.SB || {});

  /* Слои напитка: [вид слоя, доля в процентах]. Цвета слоёв — в js/cup.js.
     stats: крепость, сладость, горечь, насыщенность — от 0 до 5. */
  var drinks = [
    /* ---------- Зима ---------- */
    { id: 'w1', season: 'winter', name: 'Первый снег', desc: 'Ванильный латте с маршмеллоу', price: 1690,
      vessel: 'mug', temp: 'hot', layers: [['espresso', 22], ['vanilla', 6], ['milk', 48], ['foam', 24]], top: ['marshmallow'],
      stats: [2, 4, 1, 3], deg: 65, ml: 350, tint: '#e2edf8', words: 'ваниль маршмеллоу латте молоко' },
    { id: 'w2', mug: 'winter2', season: 'winter', name: 'Полночь декабря', desc: 'Мокко, тёмный шоколад, корица', price: 1790,
      vessel: 'mug', temp: 'hot', layers: [['chocolate', 22], ['espresso', 24], ['milk', 32], ['cream', 22]], top: ['cream', 'cinnamon', 'shavings'],
      stats: [3, 3, 3, 5], deg: 68, ml: 350, tint: '#dedbf0', words: 'мокко шоколад корица сливки' },
    { id: 'w3', season: 'winter', name: 'Рождественское чудо', desc: 'Пряничный капучино', price: 1750,
      vessel: 'mug', temp: 'hot', layers: [['espresso', 30], ['ginger', 6], ['milk', 30], ['foam', 34]], top: ['gingerbread', 'cinnamon'],
      stats: [3, 3, 2, 4], deg: 65, ml: 300, tint: '#f4e3d7', words: 'пряник имбирь капучино специи' },
    { id: 'w4', mug: 'winter2', season: 'winter', name: 'Северное сияние', desc: 'Мятный мокко с белым шоколадом', price: 1850,
      vessel: 'mug', temp: 'hot', layers: [['whitechoc', 18], ['espresso', 22], ['mint', 6], ['milk', 32], ['cream', 22]], top: ['cream', 'aurora'],
      stats: [2, 4, 1, 4], deg: 64, ml: 350, tint: '#d9efe8', words: 'мята белый шоколад мокко сливки' },

    /* ---------- Весна ---------- */
    { id: 's1', mug: 'spring2', season: 'spring', name: 'Пробуждение', desc: 'Лавандовый раф', price: 1790,
      vessel: 'mug', temp: 'hot', layers: [['espresso', 18], ['raf-lavender', 60], ['foam', 22]], top: ['lavender'],
      stats: [2, 4, 1, 4], deg: 62, ml: 350, tint: '#ece3f8', words: 'лаванда раф сливки' },
    { id: 's2', season: 'spring', name: 'Цветение', desc: 'Латте с розовым сиропом', price: 1690,
      vessel: 'mug', temp: 'hot', layers: [['espresso', 22], ['rose', 6], ['milk', 48], ['foam-rose', 24]], top: ['petals'],
      stats: [2, 4, 1, 3], deg: 63, ml: 350, tint: '#f9e0e8', words: 'роза латте сироп лепестки' },
    { id: 's3', mug: 'spring2', season: 'spring', name: 'Первый дождь', desc: 'Медовый капучино', price: 1590,
      vessel: 'mug', temp: 'hot', layers: [['espresso', 32], ['honey', 6], ['milk', 28], ['foam', 34]], top: ['honey'],
      stats: [3, 3, 2, 3], deg: 65, ml: 300, tint: '#f6ecd0', words: 'мёд капучино' },
    { id: 's4', season: 'spring', name: 'Сад снов', desc: 'Ванильно-лавандовый латте', price: 1750,
      vessel: 'mug', temp: 'hot', layers: [['espresso', 20], ['vanilla', 5], ['lavender', 5], ['milk', 46], ['foam', 24]], top: ['lavender', 'heart'],
      stats: [2, 4, 1, 3], deg: 63, ml: 350, tint: '#efe6f7', words: 'ваниль лаванда латте' },

    /* ---------- Лето ---------- */
    { id: 'u1', season: 'summer', name: 'Солнечное затмение', desc: 'Апельсиновый эспрессо-тоник', price: 1690,
      vessel: 'glass', temp: 'cold', layers: [['orange', 30], ['tonic', 44], ['espresso', 26]], top: ['ice', 'orange'],
      stats: [3, 2, 3, 2], deg: 4, ml: 400, tint: '#fde5c4', words: 'апельсин тоник эспрессо лёд' },
    { id: 'u2', season: 'summer', name: 'Северный ветер', desc: 'Мятный айс-латте', price: 1650,
      vessel: 'glass', temp: 'cold', layers: [['mint', 8], ['milk', 58], ['espresso', 34]], top: ['ice', 'mint'],
      stats: [2, 3, 2, 3], deg: 5, ml: 400, tint: '#dcf2e9', words: 'мята айс латте молоко лёд' },
    { id: 'u3', season: 'summer', name: 'Кофейный океан', desc: 'Кокосовый холодный кофе', price: 1750,
      vessel: 'glass', temp: 'cold', layers: [['coconut', 46], ['coldbrew', 42], ['foam', 12]], top: ['ice', 'coconut'],
      stats: [3, 2, 2, 3], deg: 5, ml: 400, tint: '#d5edf0', words: 'кокос колд брю холодный' },
    { id: 'u4', season: 'summer', name: 'Мираж', desc: 'Карамельный фраппе', price: 1850,
      vessel: 'glass', temp: 'cold', layers: [['caramel', 8], ['frappe', 62], ['cream', 30]], top: ['cream', 'caramel'],
      stats: [2, 5, 1, 4], deg: 3, ml: 450, tint: '#f6e5c8', words: 'карамель фраппе сливки лёд' },

    /* ---------- Осень ---------- */
    { id: 'a1', season: 'autumn', name: 'Последний лист', desc: 'Карамельный латте с корицей', price: 1690,
      vessel: 'mug', temp: 'hot', layers: [['espresso', 22], ['caramel', 6], ['milk', 48], ['foam', 24]], top: ['leaf', 'cinnamon'],
      stats: [2, 4, 1, 3], deg: 65, ml: 350, tint: '#f7dfca', words: 'карамель корица латте' },
    { id: 'a2', mug: 'autumn2', season: 'autumn', name: 'Октябрьский туман', desc: 'Ореховый раф', price: 1790,
      vessel: 'mug', temp: 'hot', layers: [['espresso', 18], ['raf-nut', 60], ['foam', 22]], top: ['nuts'],
      stats: [2, 4, 1, 4], deg: 62, ml: 350, tint: '#e8e4de', words: 'орех раф сливки фундук' },
    { id: 'a3', season: 'autumn', name: 'Дождливый вечер', desc: 'Шоколадно-ореховый мокко', price: 1790,
      vessel: 'mug', temp: 'hot', layers: [['chocolate', 20], ['espresso', 26], ['nut', 6], ['milk', 26], ['foam', 22]], top: ['shavings', 'nuts'],
      stats: [3, 3, 3, 5], deg: 66, ml: 350, tint: '#e6ddd6', words: 'шоколад орех мокко' },
    { id: 'a4', mug: 'autumn2', season: 'autumn', name: 'Тыквенный фонарь', desc: 'Пряный тыквенный латте', price: 1850,
      vessel: 'mug', temp: 'hot', layers: [['pumpkin', 10], ['espresso', 22], ['milk', 46], ['cream', 22]], top: ['cream', 'spice'],
      stats: [2, 4, 1, 4], deg: 65, ml: 350, tint: '#f9dcc2', words: 'тыква специи латте сливки' },

    /* ---------- Классика: доступна круглый год ---------- */
    { id: 'c1', season: 'classic', name: 'Эспрессо', desc: 'Двойная порция, плотная крема', price: 790,
      vessel: 'espresso', temp: 'hot', layers: [['espresso', 82], ['crema', 18]], top: [],
      stats: [5, 0, 4, 4], deg: 70, ml: 60, tint: '#e9e2da', words: 'эспрессо крепкий' },
    { id: 'c2', season: 'classic', name: 'Американо', desc: 'Эспрессо и горячая вода', price: 890,
      vessel: 'mug', temp: 'hot', layers: [['americano', 86], ['crema', 14]], top: [],
      stats: [4, 0, 3, 2], deg: 70, ml: 300, tint: '#e6e8e1', words: 'американо вода чёрный' },
    { id: 'c3', season: 'classic', name: 'Капучино', desc: 'Эспрессо, молоко и густая пена', price: 1290,
      vessel: 'mug', temp: 'hot', layers: [['espresso', 32], ['milk', 32], ['foam', 36]], top: ['heart'],
      stats: [3, 1, 2, 3], deg: 65, ml: 300, tint: '#ece6dc', words: 'капучино молоко пена' },
    { id: 'c4', season: 'classic', name: 'Латте', desc: 'Мягкий: много молока, немного пены', price: 1390,
      vessel: 'mug', temp: 'hot', layers: [['espresso', 22], ['milk', 56], ['foam', 22]], top: ['rosetta'],
      stats: [2, 1, 1, 3], deg: 65, ml: 350, tint: '#efe9df', words: 'латте молоко' },
    { id: 'c5', season: 'classic', name: 'Флэт уайт', desc: 'Двойной эспрессо и тонкий слой молока', price: 1390,
      vessel: 'mug', temp: 'hot', layers: [['espresso', 42], ['milk', 48], ['foam', 10]], top: ['heart'],
      stats: [4, 1, 3, 4], deg: 65, ml: 250, tint: '#e8e1d6', words: 'флэт уайт молоко двойной' },
    { id: 'c6', season: 'classic', name: 'Раф', desc: 'Эспрессо, взбитый со сливками и ванилью', price: 1490,
      vessel: 'mug', temp: 'hot', layers: [['espresso', 18], ['raf', 60], ['foam', 22]], top: [],
      stats: [2, 3, 1, 4], deg: 62, ml: 350, tint: '#f1ead9', words: 'раф сливки ваниль' },
    { id: 'c7', season: 'classic', name: 'Какао', desc: 'Без кофе: какао на молоке', price: 1190,
      vessel: 'mug', temp: 'hot', layers: [['cocoa', 76], ['foam', 24]], top: ['marshmallow'],
      stats: [0, 4, 1, 4], deg: 60, ml: 350, tint: '#eadbd0', words: 'какао шоколад без кофе' },
    { id: 'c8', season: 'classic', name: 'Айс-американо', desc: 'Эспрессо и холодная вода со льдом', price: 990,
      vessel: 'glass', temp: 'cold', layers: [['water', 58], ['espresso', 42]], top: ['ice'],
      stats: [4, 0, 3, 2], deg: 5, ml: 400, tint: '#dfe9ec', words: 'американо холодный лёд' }
  ];

  /* Секретное меню (открывается пятью кликами по логотипу) */
  var secret = [
    { id: 'x1', season: 'secret', name: 'Ошибка 404', desc: 'Кофе без кофе. Его просто не нашли', price: 404,
      vessel: 'mug', temp: 'hot', layers: [['milk', 70], ['foam', 30]], top: ['code404'], stats: [0, 1, 0, 2], deg: 60, ml: 300, tint: '#e6e8ee', words: 'ошибка молоко' },
    { id: 'x2', season: 'secret', name: 'Бессонница', desc: 'Четверной эспрессо. Спать не придётся', price: 1600,
      vessel: 'espresso', temp: 'hot', layers: [['espresso', 100]], top: [], stats: [5, 0, 5, 5], deg: 72, ml: 120, tint: '#e2dcd5', words: 'эспрессо четверной' },
    { id: 'x3', season: 'secret', name: 'Абсолютный ноль', desc: 'Очень холодный кофе. Минус 273 по Цельсию', price: 1273,
      vessel: 'glass', temp: 'cold', layers: [['coldbrew', 60], ['water', 40]], top: ['ice', 'ice2'], stats: [3, 0, 3, 2], deg: -273, ml: 400, tint: '#dbeaf6', words: 'холодный лёд' },
    { id: 'x4', season: 'secret', name: 'Последняя капля', desc: 'Крошечная порция эспрессо', price: 99,
      vessel: 'espresso', temp: 'hot', layers: [['espresso', 12]], top: [], stats: [1, 0, 1, 1], deg: 70, ml: 5, tint: '#ece6df', words: 'эспрессо капля' },
    { id: 'x5', season: 'secret', name: 'Чай', desc: 'Просьба никому не рассказывать', price: 690,
      vessel: 'mug', temp: 'hot', layers: [['tea', 92], ['tea-light', 8]], top: ['teabag'], stats: [0, 1, 1, 1], deg: 80, ml: 350, tint: '#f1ead2', words: 'чай' },
    { id: 'x6', season: 'secret', name: 'Java', desc: 'Напиток для программистов', price: 1024,
      vessel: 'mug', temp: 'hot', layers: [['espresso', 56], ['milk', 22], ['foam', 22]], top: ['code'], stats: [5, 1, 4, 4], deg: 68, ml: 350, tint: '#e0e6ef', words: 'java код программист' },
    { id: 'x7', season: 'secret', name: 'Null', desc: 'Пустая кружка. Ничего лишнего', price: 0,
      vessel: 'mug', temp: 'none', layers: [], top: [], stats: [0, 0, 0, 0], deg: 22, ml: 0, tint: '#ececec', words: 'пустая кружка' },
    { id: 'x8', season: 'secret', name: 'Бесконечный цикл', desc: 'Сам предлагает заказать себя снова', price: 1111,
      vessel: 'mug', temp: 'hot', layers: [['espresso', 30], ['milk', 40], ['foam', 30]], top: ['loop'], stats: [3, 2, 2, 3], deg: 65, ml: 350, tint: '#e6e2f2', words: 'цикл повтор' }
  ];

  /* Напитки, которые появятся позже (календарь кофейни) */
  var upcoming = [
    { holiday: 'newyear', hint: 'Новогодний напиток', month: 12, day: 25 },
    { holiday: 'newyear', hint: 'Напиток к бою курантов', month: 12, day: 31 },
    { holiday: 'valentine', hint: 'Напиток на двоих', month: 2, day: 14 },
    { holiday: 'nauryz', hint: 'Весенний напиток к Наурызу', month: 3, day: 21 },
    { holiday: 'birthday', hint: 'Торт в чашке', month: 10, day: 1 },
    { holiday: 'halloween', hint: 'Очень страшный латте', month: 10, day: 31 }
  ];

  /* ---------- Фразы экрана загрузки ---------- */
  var phrases = {
    common: [
      'Готовим зёрна…', 'Достаём молоко из холодильника…', 'Пересчитываем зёрна…', 'Вычищаем пыль из углов…',
      'Протираем столики…', 'Ищем чистую кружку…', 'Будим второго бариста…', 'Уговариваем кофемашину работать…',
      'Загружаем аромат кофе…', 'Удаляем чай из исходного кода…', 'Проверяем срок годности интернета…',
      'Компилируем капучино…', 'Исправляем ошибки в рецептуре…', 'Добавляем щепотку уюта…',
      'Отгоняем программиста от кофемашины…', 'Проверяем, не выпил ли бариста ваш кофе…',
      'Пытаемся передать запах через интернет…', 'Устанавливаем обновление кофемолки…',
      'Загружаем 200 МБ кофейных зёрен…', 'Согласовываем температуру с чашкой…'
    ],
    winter: ['Готовим маршмеллоу…', 'Отогреваем бариста…', 'Распутываем гирлянду…', 'Торгуемся с Дедом Морозом…', 'Размораживаем кофемашину…'],
    spring: ['Собираем лепестки…', 'Будим пчёл…', 'Выращиваем лаванду…', 'Отменяем зимнюю спячку…', 'Поливаем кофейное дерево…'],
    summer: ['Колем лёд…', 'Спасаем мороженое…', 'Охлаждаем стаканы…', 'Ловим солнечные лучи…', 'Ищем работающий кондиционер…'],
    autumn: ['Достаём корицу…', 'Нагоняем туман…', 'Собираем листья…', 'Заворачиваем бариста в плед…', 'Загружаем меланхолию…'],
    rare: [
      'Ищем смысл жизни на дне чашки…', 'Кот снова уснул на клавиатуре. Ждём…',
      'Вы нашли редкую фразу. Загадайте желание', 'Бариста репетирует улыбку…'
    ]
  };

  /* ---------- Кофейные предсказания ---------- */
  var fortunes = [
    'Сегодня вы решите проблему, которую откладывали неделю.',
    'Вас ждёт важная встреча. Возможно, с кроватью.',
    'Сегодня компилятор простит вам одну ошибку.',
    'Ваши проблемы растворятся, как сахар. Но не все.',
    'Не доверяйте людям, которые называют кофе супом из зёрен.',
    'Лучшая идея дня придёт к вам между вторым и третьим глотком.',
    'Скоро кто-то скажет вам «спасибо». Скажите в ответ «пожалуйста».',
    'Звёзды советуют не открывать почту до первого глотка.',
    'Сегодня отличный день, чтобы ничего не ломать.',
    'Дедлайн дальше, чем кажется. Но ближе, чем хочется.',
    'Вы проснётесь. Это неизбежно.',
    'Ваша чашка наполовину полна. Проверено бариста.',
    'В ближайшие сутки вас ждёт тёплый напиток. Этот.',
    'Тот, кто пьёт кофе медленно, успевает больше.',
    'Сегодня вам повезёт с погодой. Хотя бы за окном кофейни.'
  ];

  /* ---------- Реплики бариста ---------- */
  var lines = {
    hello: ['Добро пожаловать! Чашечку чего-нибудь?', 'О, новый гость! Проходите, у окна свободно.'],
    back: ['С возвращением! Как обычно?', 'Снова вы. Я уже грею молоко.'],
    idle: ['Вы ещё выбираете или уже уснули?', 'Не торопитесь. Кофе подождёт. Я тоже.'],
    remove: ['Что ж… выпью сам.', 'Понял. Этот кофе уходит в мои руки.'],
    syrup: ['Кофе там ещё остался?', 'Это уже не кофе. Это десерт с характером.'],
    tea: ['Этого разговора не было.'],
    nightOrder: ['Вы тоже не спите?', 'Ночной кофе? Уважаю.'],
    secret: ['Вы вообще зачем туда нажимали?'],
    seasonSpam: ['Пожалуйста, определитесь с погодой.', 'У меня от вас сезонная простуда.'],
    expensive: ['Теперь это предмет роскоши.'],
    cozy: ['Тишина, тепло, кофе. Не буду мешать.'],
    added: ['Отличный выбор!', 'Записал. Уже тянусь за чашкой.', 'Хороший вкус. Как у меня.'],
    random: ['Доверьтесь мне. Я знаю, что делаю. Почти всегда.'],
    click: [
      'Меня зовут Бо. Я тут варю кофе и болтаю.', 'Пять раз по логотипу… Нет, я ничего не говорил.',
      'Говорят, ночью за окном пролетают звёзды.', 'Иногда мимо окна проходит кот. Он здесь главный.',
      'Попробуйте конструктор. Я ко всему готов.', 'Штампы в паспорт ставлю я. Лично.'
    ],
    page: {
      menu: 'Сезонное меню на месте. Наведите на чашку — покажу, что внутри.',
      constructor: 'Смелее. Я ко всему готов. Почти.',
      cart: 'Проверим заказ и начнём варить?',
      about: 'Это про нас. Читайте, а я пока протру столы.',
      contacts: 'Пишите! Отвечаю быстро. Когда не варю кофе.'
    }
  };

  SB.data = {
    drinks: drinks,
    secret: secret,
    upcoming: upcoming,
    phrases: phrases,
    fortunes: fortunes,
    lines: lines,
    all: drinks.concat(secret),
    byId: function (id) {
      for (var i = 0; i < this.all.length; i++) if (this.all[i].id === id) return this.all[i];
      return null;
    }
  };
})();
