# Income & Expenses Tracker

REST API для учёта личных финансов, разработанное на Python с использованием FastAPI и PostgreSQL.

Приложение позволяет управлять кошельками, учитывать доходы и расходы, выполнять переводы между кошельками и отслеживать финансовые операции.

## Возможности

- Регистрация пользователей и Bearer-аутентификация.
- Создание и управление кошельками.
- Учёт доходов и расходов.
- Переводы денежных средств между кошельками.
- Получение и обработка финансовых операций через REST API.
- Веб-интерфейс для взаимодействия с приложением.

## Технологии

- **Python 3.14**
- **FastAPI** — разработка REST API.
- **PostgreSQL** — хранение данных.
- **SQLAlchemy** — ORM и работа с базой данных.
- **Pydantic** — схемы данных и валидация.
- **Psycopg** — подключение к PostgreSQL.
- **Pytest** — автоматизированное тестирование.
- **Docker** — контейнеризация приложения.
- **GitHub Actions** — CI/CD.
- **Ruff** — проверка качества и стиля кода.

## Архитектура

В проекте используется разделение ответственности между основными слоями приложения:

- **API** (`app/api`) — обработка HTTP-запросов и взаимодействие с клиентом.
- **Service** (`app/service`) — бизнес-логика приложения.
- **Repository** (`app/repository`) — взаимодействие с базой данных.
- **Models** — модели SQLAlchemy.
- **Schemas** — схемы Pydantic для валидации и передачи данных.
- **Dependencies** — зависимости FastAPI, включая подключение к БД и аутентификацию.

## Структура проекта

```text
income-expenses-tracker/
├── app/
│   ├── api/
│   │   └── v1/
│   ├── repository/
│   ├── service/
│   ├── database.py
│   ├── dependency.py
│   ├── models.py
│   └── schemas.py
├── frontend/
├── tests/
├── .github/
│   └── workflows/
│       └── tests.yml
├── main.py
├── Dockerfile
├── requirements.txt
└── pyproject.toml
```

## Локальный запуск

### Требования

- Python 3.14
- PostgreSQL
- Git

### 1. Клонирование репозитория

```bash
git clone https://github.com/iswtrim/income-expenses-tracker.git
cd income-expenses-tracker
```

### 2. Создание виртуального окружения

```bash
python -m venv .venv
```

Активация в Linux / macOS:

```bash
source .venv/bin/activate
```

Активация в Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

### 3. Установка зависимостей

```bash
pip install -r requirements.txt
```

### 4. Настройка подключения к PostgreSQL

Создайте файл `.env` в корневой директории проекта и укажите параметры подключения к основной и тестовой базам данных:

```env
DATABASE_URL=postgresql+psycopg://postgres:your_password@host.docker.internal:5432/wallet_db
TEST_DATABASE_URL=postgresql+psycopg://postgres:your_password@localhost:5432/wallet_test_db
```

- `DATABASE_URL` — подключение к основной базе данных приложения `wallet_db`.
- `TEST_DATABASE_URL` — подключение к отдельной тестовой базе `wallet_test_db`.

В приведённой конфигурации приложение подключается к PostgreSQL через `host.docker.internal`, поскольку запускается в Docker-контейнере, а PostgreSQL доступен на хост-машине. Тесты запускаются непосредственно на хост-машине и используют `localhost`.

При запуске приложения непосредственно из Python, без Docker, замените `host.docker.internal` на `localhost`, если PostgreSQL запущен на этой же машине.

Перед запуском необходимо создать обе базы данных PostgreSQL.

Не добавляйте `.env` в Git: файл содержит учётные данные для подключения к базам данных.

### 5. Запуск приложения

При локальном запуске непосредственно из Python:

```bash
uvicorn main:app --reload
```

После запуска приложение доступно по адресам:

- Веб-интерфейс: http://127.0.0.1:8000/
- Swagger UI: http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc

## Тестирование

Для автоматизированного тестирования используется отдельная база PostgreSQL `wallet_test_db`, указанная в переменной `TEST_DATABASE_URL`.

Перед запуском тестов убедитесь, что тестовая база создана и доступна.

В тестах используется FastAPI TestClient и переопределение зависимостей через `dependency_overrides`, благодаря чему API-запросы работают с тестовой базой вместо основной.

Для подготовки тестового окружения создаются необходимые таблицы. После каждого теста таблицы удаляются.

Запуск тестов:

```bash
pytest -v
```

**Важно:** в текущей реализации при импорте приложения также выполняется инициализация подключения через `DATABASE_URL`. Поэтому при запуске тестов основная база, указанная в `DATABASE_URL`, тоже должна быть доступна. API-запросы в тестах при этом используют отдельное подключение из `TEST_DATABASE_URL`.

## Docker

Сборка Docker-образа:

```bash
docker build -t income-expenses-tracker .
```

Запуск контейнера:

```bash
docker run --rm -p 8000:8000 --env-file .env income-expenses-tracker
```

PostgreSQL должен быть запущен отдельно и доступен из Docker-контейнера.

При использовании Docker Desktop для подключения к PostgreSQL на хост-машине используется адрес `host.docker.internal`.

## CI/CD

Для автоматизации проверок и сборки Docker-образа используется GitHub Actions.

Pipeline включает три этапа:

1. **Lint** — проверка Python-кода с помощью Ruff.
2. **Tests** — запуск автоматизированных тестов с использованием PostgreSQL service container.
3. **Build** — сборка Docker-образа и публикация в GitHub Container Registry (GHCR) при push в ветку `main`, если предыдущие проверки прошли успешно.

В CI используется временная база PostgreSQL `wallet_test_db`. Обе переменные подключения направлены на неё, поскольку во время импорта приложения также используется `DATABASE_URL`.

## Назначение проекта

Проект создан для практического применения Python backend-инструментов: разработки REST API, организации бизнес-логики, работы с реляционной базой данных, тестирования и контейнеризации приложения.
