from contextlib import asynccontextmanager
import logging
import time
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from app.config import settings
from app.database import db_manager
from app.routers import (
    analytics,
    auth,
    blood_sugar,
    chat,
    export,
    food,
    habits,
    meals,
    notifications,
    profile,
    recommendations,
)
from app.services.seed_foods import ensure_food_items_seeded

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("nutriscan.api")


@asynccontextmanager
async def lifespan(app: FastAPI):
    db_manager.connect()
    ensure_food_items_seeded()
    yield
    db_manager.close()


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="AI-powered nutrition tracking, Gemini Vision food recognition, and wellness analytics API.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(settings.UPLOAD_DIR)), name="uploads")


@app.middleware("http")
async def request_timing_middleware(request: Request, call_next):
    start = time.perf_counter()
    try:
        response = await call_next(request)
        elapsed_ms = round((time.perf_counter() - start) * 1000, 1)
        response.headers["X-Process-Time"] = f"{elapsed_ms}ms"
        return response
    except Exception as exc:
        logger.exception("Unhandled error on %s %s: %s", request.method, request.url.path, exc)
        return JSONResponse(
            status_code=500,
            content={"detail": "An unexpected server error occurred. Please try again shortly."},
        )


app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(food.router)
app.include_router(meals.router)
app.include_router(analytics.router)
app.include_router(chat.router)
app.include_router(recommendations.router)
app.include_router(blood_sugar.router)
app.include_router(habits.router)
app.include_router(export.router)
app.include_router(notifications.router)


@app.get("/")
def root():
    return {
        "status": "ok",
        "service": settings.PROJECT_NAME,
        "message": "CalorieBuddy REST API is live.",
        "health": "/api/health",
        "docs": "/docs",
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "ai_mode": "gemini_live" if settings.GEMINI_API_KEY else "demo_mode",
        "db_mode": "mongomock" if db_manager.is_mock else "mongodb",
    }
