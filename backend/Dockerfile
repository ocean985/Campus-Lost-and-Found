# Production image for the Flask API (used by fly.toml). Runs app.py's create_app()
# under gunicorn; the SQLite file lives on a persistent volume at /data.
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt gunicorn==23.0.0
COPY app.py seed.py ./
ENV DATABASE_PATH=/data/lostfound.db
EXPOSE 8080
CMD ["gunicorn", "--bind", "0.0.0.0:8080", "--workers", "1", "--threads", "4", "app:create_app()"]
