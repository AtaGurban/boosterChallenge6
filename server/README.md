# PDF Generator Backend (NestJS + BullMQ)

Это backend-часть для приложения "PDF Generator".
Сервер принимает текстовые запросы, помещает их в очередь задач (BullMQ) и асинхронно генерирует PDF-файлы для скачивания, сохраняя историю и статусы в базу данных PostgreSQL.

## 🚀 Технологический стек

- **Фреймворк:** [NestJS](https://nestjs.com/) v11
- **База данных:** [PostgreSQL](https://www.postgresql.org/) (Инструмент: [Prisma ORM](https://www.prisma.io/))
- **Очереди задач:** [BullMQ](https://docs.bullmq.io/) (работает поверх Redis)
- **Генерация PDF:** [PDFKit](https://pdfkit.org/)
- **Логирование:** Winston (с ротацией логов по дням)

---

## 🛠️ Требования для запуска

Перед запуском сервера убедитесь, что в вашей системе установлены и работают:

1. [Node.js](https://nodejs.org/) (версия 18+)
2. Менеджер пакетов [pnpm](https://pnpm.io/) (`npm install -g pnpm`)
3. Сервер [Redis](https://redis.io/) (нужен для работы BullMQ)
4. База данных [PostgreSQL](https://www.postgresql.org/)

---

## 🏃‍♂️ Как запустить локально

### 1. Установка зависимостей

Перейдите в папку сервера и установите все необходимые пакеты:

```bash
cd server
pnpm install
```

### 2. Настройка переменных окружения

Создайте файл `.env` в корневой папке `server` (если его нет) или скопируйте из `.env.example`.
Вам обязательно понадобятся параметры для Postgres и Redis:

```env
# Подключение к PostgreSQL
DATABASE_URL="postgresql://user:password@localhost:5432/booster_db_name?schema=public"

# Подключение к Redis (BullMQ)
REDIS_HOST="127.0.0.1"
REDIS_PORT=6379

# Настройки сервера (опционально)
PORT=3000
```

### 3. Настройка и запуск базы данных

После настройки `DATABASE_URL`, примените миграции, чтобы создать таблицу `JobRecord`:

```bash
pnpm prisma db push
# или, если вы используете стандартные миграции:
# pnpm prisma migrate dev
```
Также сгенерируйте типы Prisma Client:
```bash
pnpm prisma generate
```

### 4. Запуск сервера

Для локальной разработки (сервер будет сам перезагружаться при изменении файлов) используйте:

```bash
pnpm start:dev
```

Для сборки и запуска в production:

```bash
pnpm build
pnpm start
```

Сервер запустится на `http://localhost:3000/api`.

---

## 🗂 Структура папок

Главные компоненты лежат в папке `src/`:

- `jobs/` - Контроллеры, сервис работы с Prisma (БД) и Воркеры BullMQ. Здесь реализуется логика API `GET /pdf-jobs`.
- `services/` - `pdf-generator.service.ts` — Непосредственно код, генерирующий *.pdf* файл с помощью PDFKit и сохраняющий его в папку.
- `files/generated-files/` - Директория (создается автоматически), куда складываются все готовые PDF файлы. Она также раздается статически по пути `/api/static/generated-files/`.
- `logs/` - В эту папку складываются файлы логов ротации Winston (`application-YYYY-MM-DD.log` и `error-YYYY-MM-DD.log`).

---

## 🔌 API Endpoints
Глобальный префикс для API: `/api`

| Метод | Путь | Описание |
|---|---|---|
| `GET` | `/api/pdf-jobs` | Получить весь список задач с сортировкой от новых к старым (лимит 100) |
| `POST` | `/api/pdf-jobs` | Создать новую задачу на генерацию (Отправить `{"text": "Ваш текст"}`) |
| `GET` | `/api/pdf-jobs/:id` | Проверить статус конкретной задачи по её UUID |
| `GET` | `/api/static/generated-files/*.pdf` | Скачать сгенерированный PDF |
