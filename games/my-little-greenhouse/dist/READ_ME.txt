MY LITTLE GREENHOUSE 1.1
========================

ENGLISH
-------
Genre: 3D idle arcade (farm shop). Platform: any modern browser with WebGL2, desktop and phone, portrait and landscape.
Start: open MyLittleGreenhouse.html. One file, no installation, no internet needed.

Controls
  Phone    drag a finger anywhere to walk
  Computer WASD or arrows, or drag with the mouse. E opens upgrades, Q empties the hands, Esc closes a window
  Everything else happens by itself when the farmer stands close: pick, load, serve, pay, pack

New in this update
  Chests     for time played: one for coming in, then at 3, 8, 13, 18 minutes and so on every 5. They open the game: the window
             shows the minutes played, the time to the next chest and a slider with the farmer's face; nine chests are in sight, up to minute 38.
             Pick one of three; every second chest is golden and gives everything. Inside: gems, money, a free upgrade,
             the bee, prices +50 %, a bus of VIP guests who pay x4, and two hats nobody sells: at 18 and at 38 minutes.
             A new row starts every day or after a break of 4 hours; a chest you did not open waits for you
  Mood       people are patient, and a fallen price is a rare exception. Never in the first 5 minutes, and only when several
             customers are cross because a stand has been empty for a long time or the queue is very long. Then the price of
             that vegetable falls by 5 to 20 %; a small card says why. Bring vegetables, and it is back in a second
  Windows    the farm keeps working while you look at chests, hats, medals or upgrades. Only Settings pauses the game
  Trash      the blue bin next to Upgrades (or Q) empties the hands with one tap; packed boxes go back to their pallet
  Hats       new prices, bonuses up to +300 % price and +100 % staff speed, and every hat owned adds +2 % to all prices
  Events     star guest, moles in the greenhouse, a bonus for a bus full of happy tourists
  Tasks      17 chapters and 112 tasks, three new medals
  Look       new buttons on the right side, nothing overlaps any more
  Music      starts on the title screen if the browser allows sound, otherwise with the first tap or key (a browser rule)
  Fixed      hints about giant and golden harvest name and show the crop that really grew

The first 25 minutes (measured with an automatic "newcomer" player, a person is slower)
  0-3 min    first chest, pick, load the train, sell, first picker, cashier and stocker, second chest
  3-5 min    a truck arrives, the truck yard opens, first order is sent
  5-8 min    packer, longer greenhouse, loader, first urgent order, first golden chest
  8-12 min   second till, sauce press and cook, tables for guests, star guest, second truck, moles
  12-18 min  second washer, second greenhouse with a new crop, foreman, the unicorn hat from the golden chest
  18-25 min  dispatcher, overhead rail to the trucks, big shop

Jump ahead for a quick look
  Add ?stage=N to the address, N from 1 to 17, for example MyLittleGreenhouse.html?stage=6
  Such a visit starts at that chapter and is never saved, your own progress stays untouched.

Graphics
  Three levels in Settings: Light, Medium, Beautiful. On the first start the game tests the device and picks one,
  after that only the player changes it. To compare them quickly add ?gfx=0 (Beautiful), 1 (Medium) or 2 (Light).

Good to know
  Progress is saved in the browser every few seconds. Start over: Settings, then reset.
  Languages: English and Ukrainian (title screen or Settings). Russian is hidden: add 'ru' to LANGS in js/data.js to bring it back.
  No ads, purchases, analytics or network requests in this build.
  All models, sounds, music and the font are made in code for this game. No third-party engine or assets.


РУССКИЙ
-------
Жанр: 3D idle-аркада про ферму с магазином. Работает в любом современном браузере с WebGL2, на компьютере и телефоне, вертикально и горизонтально.
Запуск: открыть MyLittleGreenhouse.html. Один файл, без установки и без интернета.

Управление
  Телефон    веди пальцем в любом месте экрана
  Компьютер  WASD или стрелки, можно тянуть мышью. E открывает улучшения, Q освобождает руки, Esc закрывает окно
  Остальное происходит само, когда фермер стоит рядом: сбор, погрузка, касса, покупка, упаковка

Новое в этом обновлении
  Сундуки     за время в игре: один за вход, дальше на 3, 8, 13, 18 минуте и так каждые 5 минут. С них начинается игра: в окне
              видно, сколько минут сыграно, сколько осталось до следующего, и ползунок с лицом фермера; сразу видно девять сундуков, до 38-й минуты.
              Выбираешь один из трёх; каждый второй сундук золотой и отдаёт всё. Внутри: кристаллы, деньги, бесплатное улучшение,
              пчела, цены +50 %, автобус VIP-гостей, которые платят x4, и две шляпы, которых нет в продаже: на 18 и на 38 минуте.
              Новый ряд начинается каждый день или после перерыва в 4 часа; неоткрытый сундук ждёт
  Настроение  люди терпеливые, а падение цены - редкое исключение. Никогда в первые 5 минут и только если несколько покупателей
              сердятся, потому что стеллаж долго пустой или очередь очень длинная. Тогда цена этого овоща падает на 5-20 %,
              маленькая плашка говорит почему. Принеси овощей, и цена вернётся через секунду
  Окна        ферма работает, пока ты смотришь сундуки, шляпы, медали или улучшения. На паузу ставят только настройки
  Корзинка    синяя кнопка рядом с улучшениями (или Q) освобождает руки одним нажатием; упакованные коробки вернутся на поддон
  Шляпы       новые цены, бонусы до +300 % к цене и +100 % к скорости рабочих, и каждая купленная шляпа добавляет +2 % ко всем ценам
  События     звёздный гость, кроты в теплице, бонус за автобус довольных туристов
  Задания     17 глав и 112 заданий, три новые медали
  Вид         новые кнопки справа, больше ничего не налезает
  Музыка      начинается на заставке, если браузер разрешает звук, иначе с первого касания или клавиши (правило браузеров)
  Исправлено  подсказки про гигантский и золотой урожай называют и показывают тот овощ, что вырос

Первые 25 минут (замерено автоматическим игроком-новичком, живой игрок медленнее)
  0-3 мин    первый сундук, сбор, поезд, продажа, первый сборщик, кассир и раскладчик, второй сундук
  3-5 мин    приезжает фура, открывается двор, уходит первый заказ
  5-8 мин    упаковщик, теплица длиннее, грузчик, первый срочный заказ, первый золотой сундук
  8-12 мин   вторая касса, соусный пресс и повар, столики, звёздный гость, вторая фура, кроты
  12-18 мин  вторая мойка, вторая теплица с новым урожаем, бригадир, шляпа-единорог из золотого сундука
  18-25 мин  логист, подвесная дорога к фурам, большой магазин

Быстрый просмотр
  Добавь к адресу ?stage=N, где N от 1 до 17, например MyLittleGreenhouse.html?stage=6
  Игра начнётся с этой главы и не будет сохраняться, твой прогресс не изменится.

Графика
  Три уровня в настройках: Лёгкая, Средняя, Красивая. При первом запуске игра проверяет устройство и выбирает сама,
  дальше уровень меняет только игрок. Для быстрого сравнения: ?gfx=0 (Красивая), 1 (Средняя), 2 (Лёгкая).

Полезно знать
  Прогресс сохраняется в браузере каждые несколько секунд. Начать заново: Настройки, сброс.
  Языки: английский и украинский (на заставке или в настройках). Русский спрятан: чтобы вернуть, добавь 'ru' в LANGS в js/data.js.
  В этой сборке нет рекламы, покупок, аналитики и сетевых запросов.
  Все модели, звуки, музыка и шрифт сделаны кодом специально для этой игры. Чужого движка и чужих материалов нет.
