# 1. Берём готовый образ с Python
FROM python:3.14

# 2. Создаём рабочую директорию внутри контейнера
WORKDIR /app

# 3. Копируем список зависимостей
COPY requirements.txt .

# 4. Устанавливаем зависимости
RUN pip install --no-cache-dir -r requirements.txt

# 5. Копируем код приложения
COPY main.py .
COPY app ./app
COPY frontend ./frontend

# 6. Сообщаем, что приложение использует порт 8000
EXPOSE 8000

# 7. Команда запуска приложения
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]