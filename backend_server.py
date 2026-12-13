import base64
import json
import mimetypes
import os
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

import cv2
import numpy as np

from emotion_mapper import EMOTION_GENRES
from movie_database import (
    DEFAULT_DATASET_PATH,
    MovieDatabaseError,
    load_movie_catalog,
    recommend_movies_from_csv,
)

PROJECT_DIR = Path(__file__).resolve().parent
FRONTEND_DIST = Path(
    os.environ.get("FRONTEND_DIST", str(PROJECT_DIR / "projapoti" / "projapoti" / "dist"))
).resolve()
CORS_ORIGIN = os.environ.get("CORS_ORIGIN", "*")
MAX_REQUEST_BYTES = 10 * 1024 * 1024

MODEL = None
MODEL_LOCK = threading.Lock()
CATALOG_CACHE = None
CATALOG_LOCK = threading.Lock()

_CASCADE_PATH = PROJECT_DIR / "haarcascade_frontalface_default.xml"
FACE_CASCADE = cv2.CascadeClassifier(
    str(_CASCADE_PATH if _CASCADE_PATH.exists() else Path(cv2.data.haarcascades) / "haarcascade_frontalface_default.xml")
)
EMOTION_LABELS = ["Angry", "Disgust", "Fear", "Happy", "Sad", "Surprise", "Neutral"]

for _ext, _mime in (
    (".html", "text/html; charset=utf-8"),
    (".js", "application/javascript; charset=utf-8"),
    (".mjs", "application/javascript; charset=utf-8"),
    (".css", "text/css; charset=utf-8"),
    (".svg", "image/svg+xml"),
    (".json", "application/json; charset=utf-8"),
    (".png", "image/png"),
    (".jpg", "image/jpeg"),
    (".jpeg", "image/jpeg"),
    (".webp", "image/webp"),
    (".ico", "image/x-icon"),
    (".woff2", "font/woff2"),
):
    mimetypes.add_type(_mime, _ext)


def get_model():
    global MODEL
    with MODEL_LOCK:
        if MODEL is None:
            from model_loader import load_emotion_model

            MODEL = load_emotion_model(PROJECT_DIR / "best_model.keras")
        return MODEL


def get_catalog():
    global CATALOG_CACHE
    with CATALOG_LOCK:
        if CATALOG_CACHE is None:
            CATALOG_CACHE = load_movie_catalog(DEFAULT_DATASET_PATH)
        return CATALOG_CACHE


def warm_up() -> None:
    try:
        get_model()
        get_catalog()
    except Exception as error:
        print(f"Warm-up warning: {error}", flush=True)


def json_response(handler: BaseHTTPRequestHandler, status: int, payload: dict) -> None:
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Content-Length", str(len(body)))
    handler.send_header("Access-Control-Allow-Origin", CORS_ORIGIN)
    handler.send_header("Access-Control-Allow-Headers", "Content-Type")
    handler.end_headers()
    if handler.command != "HEAD":
        handler.wfile.write(body)


def serve_static(handler: BaseHTTPRequestHandler, req_path: str) -> bool:
    if not FRONTEND_DIST.is_dir():
        return False

    clean_path = unquote(req_path).lstrip("/")
    target = (FRONTEND_DIST / clean_path).resolve() if clean_path else (FRONTEND_DIST / "index.html")
    if not target.is_relative_to(FRONTEND_DIST) or not target.is_file():
        if clean_path.startswith("assets/"):
            return False
        target = FRONTEND_DIST / "index.html"
        if not target.is_file():
            return False

    mime_type, _ = mimetypes.guess_type(str(target))
    content_type = mime_type or "application/octet-stream"
    data = target.read_bytes()

    handler.send_response(200)
    handler.send_header("Content-Type", content_type)
    handler.send_header("Content-Length", str(len(data)))
    if target.name == "index.html":
        handler.send_header("Cache-Control", "no-cache")
    elif "assets" in target.relative_to(FRONTEND_DIST).parts:
        handler.send_header("Cache-Control", "public, max-age=31536000, immutable")
    else:
        handler.send_header("Cache-Control", "public, max-age=3600")
    handler.end_headers()
    if handler.command != "HEAD":
        handler.wfile.write(data)
    return True


def detect_emotion(image_data: str) -> dict:
    model = get_model()

    encoded = image_data.split(",", 1)[-1]
    image = cv2.imdecode(
        np.frombuffer(base64.b64decode(encoded), dtype=np.uint8),
        cv2.IMREAD_GRAYSCALE,
    )
    if image is None:
        raise ValueError("The camera frame could not be decoded.")

    if FACE_CASCADE.empty():
        raise RuntimeError("Face detection cascade failed to load.")

    faces = FACE_CASCADE.detectMultiScale(
        image, scaleFactor=1.3, minNeighbors=5, minSize=(30, 30)
    )
    if len(faces) == 0:
        return {"faceDetected": False}

    x, y, width, height = max(faces, key=lambda face: face[2] * face[3])
    roi = cv2.resize(image[y : y + height, x : x + width], (48, 48))
    model_input = np.expand_dims(roi.astype("float32") / 255.0, axis=(0, -1))
    with MODEL_LOCK:
        predictions = model.predict(model_input, verbose=0)[0]
    index = int(np.argmax(predictions))
    return {
        "faceDetected": True,
        "emotion": EMOTION_LABELS[index],
        "confidence": round(float(predictions[index] * 100), 2),
    }


class ApiHandler(BaseHTTPRequestHandler):
    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", CORS_ORIGIN)
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, HEAD, OPTIONS")
        self.end_headers()

    def do_HEAD(self) -> None:
        self.do_GET()

    def do_GET(self) -> None:
        req_path = urlsplit(self.path).path
        if req_path in ("/health", "/api/health"):
            json_response(self, 200, {"status": "ok"})
            return

        if req_path == "/api/catalog":
            try:
                movies = get_catalog()
                json_response(self, 200, {"movies": movies})
            except MovieDatabaseError as error:
                json_response(self, 500, {"error": str(error)})
            except Exception as error:
                json_response(self, 500, {"error": f"Server error: {error}"})
            return

        if req_path.startswith("/api/"):
            json_response(self, 404, {"error": "Endpoint not found."})
            return

        if not serve_static(self, req_path):
            json_response(self, 404, {"error": "Endpoint not found."})

    def do_POST(self) -> None:
        req_path = urlsplit(self.path).path
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            json_response(self, 400, {"error": "Invalid Content-Length header."})
            return

        if length < 0 or length > MAX_REQUEST_BYTES:
            json_response(self, 413, {"error": "Request payload is too large."})
            return

        try:
            payload = json.loads(self.rfile.read(length))
            if not isinstance(payload, dict):
                raise ValueError("Request body must be a JSON object.")
            if req_path == "/api/analyze-frame":
                result = detect_emotion(payload.get("image", ""))
                json_response(self, 200, result)
            elif req_path == "/api/recommendations":
                emotion = payload.get("emotion")
                genres = EMOTION_GENRES.get(emotion)
                if not genres:
                    raise ValueError("A supported emotion is required.")
                movies = recommend_movies_from_csv(
                    genres, DEFAULT_DATASET_PATH, limit=10
                )
                json_response(
                    self,
                    200,
                    {"emotion": emotion, "genres": genres, "movies": movies},
                )
            else:
                json_response(self, 404, {"error": "Endpoint not found."})
        except (ValueError, KeyError, json.JSONDecodeError) as error:
            json_response(self, 400, {"error": str(error)})
        except MovieDatabaseError as error:
            json_response(self, 500, {"error": str(error)})
        except Exception as error:
            json_response(self, 500, {"error": f"Server error: {error}"})

    def log_message(self, format: str, *args: object) -> None:
        return


if __name__ == "__main__":
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer((host, port), ApiHandler)
    threading.Thread(target=warm_up, daemon=True).start()
    print(f"Projapoti MoodFlix server running at http://{host}:{port}", flush=True)
    server.serve_forever()
