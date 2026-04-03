# Promo Code System API

Тестовое задание на реализацию системы промокодов.

## Стек технологий
- **Runtime:** Node.js
- **Framework:** Fastify (Zod Type Provider)
- **Database:** PostgreSQL 18.3
- **ORM:** Prisma 7
- **Logic:** Neverthrow (Functional Result Pattern)
- **Testing:** Vitest + Supertest

## Ключевые фишки реализации

1. **Race Condition Protection:** Активация защищена на уровне БД. Вместо простого инкремента используется атомарный `UPDATE` с условием `WHERE usedCount < limit`. Это гарантирует, что лимит никогда не будет превышен, даже при сотнях одновременных запросов.
2. **Изоляция тестов:** Интеграционные тесты запускаются в отдельной базе данных (`promo_db_test`) с использованием `dotenv-cli`. База автоматически очищается перед каждым тест-кейсом.
3. **Type Safety:** Полная типизация "от и до". Ошибки обрабатываются через тип `Result`, что исключает неконтролируемые исключения (panics) и `try/catch` блоки.
## Как запустить

### 1. Окружение
```bash
cp .env.example .env
cp .env.example .env.test # Укажите DATABASE_URL для тестовой базы
docker-compose up -d
```

### 2. Подготовка
```bash
pnpm install
pnpm prisma:migrate        # Для основной базы
pnpm prisma:test:migrate   # Для тестовой базы
```

### 3. Тесты и запуск
```bash
pnpm test                  # Запуск всех интеграционных тестов
pnpm dev                   # Запуск сервера в режиме разработки
```

## API Эндпоинты
- **POST /promos** — Создание промокода
    - Schema: `code`, `discount`, `limit`, `expiresAt`

- **GET /promos** — Список всех промокодов

- **POST /promos/activate** — Активация промокода
    - Schema: `code`, `email`
