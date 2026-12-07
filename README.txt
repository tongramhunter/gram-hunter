GRAM Hunter

1. Установите Node.js LTS (nodejs.org), версия 18 или новее.
2. Скопируйте .env.example в .env и впишите BOT_TOKEN из @BotFather.
3. В PowerShell в папке проекта: node bot.js
4. В Telegram у @gramhunterbot: /start, /topup 50, /balance
5. Для кнопки "Играть" нужен HTTPS-адрес игры. Впишите его в WEBAPP_URL и в BotFather (Menu Button / Mini App).

Баланс Stars хранится в db.json на сервере. Покупки в игре списывают Stars на сервере,
но сами уровни видеокарт и улучшений пока хранятся в браузере игрока.
Вывод GRAM в игре - только заявка внутри игры, блокчейн не подключён.
