FROM python:3.13-slim
WORKDIR /srv/backend
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ .
COPY shared/ /srv/shared/
RUN useradd -r app && mkdir -p /data/media && chown app /data/media
ENV MEDIA_DIR=/data/media
USER app
CMD ["sh", "-c", "alembic upgrade head && python -m app.services.seed && uvicorn app.main:app --host 0.0.0.0 --port 8000"]
