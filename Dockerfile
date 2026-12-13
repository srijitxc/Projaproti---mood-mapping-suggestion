FROM node:20-alpine AS frontend-builder
WORKDIR /frontend

COPY projapoti/projapoti/package.json projapoti/projapoti/package-lock.json ./
RUN npm ci

COPY projapoti/projapoti/ ./
RUN npm run build

FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000 \
    FRONTEND_DIST=/app/frontend_dist

WORKDIR /app

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY backend_server.py model_loader.py movie_database.py emotion_mapper.py emotion_analyzer.py ./
COPY best_model.keras haarcascade_frontalface_default.xml ./
COPY datasets/movies.csv datasets/poster.csv ./datasets/
COPY --from=frontend-builder /frontend/dist ./frontend_dist

EXPOSE 8000
CMD ["python", "backend_server.py"]
