import logging
import os
import threading
from pathlib import Path
from typing import Any
from bson import json_util
from pymongo import MongoClient, ASCENDING, DESCENDING
from pymongo.errors import PyMongoError
from app.config import settings

logger = logging.getLogger("nutriscan.db")

_MOCK_DB_PATH = Path(__file__).resolve().parent.parent / "data" / "mock_db.json"
_COLLECTIONS = (
    "Users",
    "Meals",
    "FoodItems",
    "NutritionHistory",
    "BloodGlucoseLogs",
    "WaterLogs",
    "UserGoals",
    "ChatHistory",
)
_MUTATING_METHODS = {
    "insert_one",
    "insert_many",
    "update_one",
    "update_many",
    "replace_one",
    "delete_one",
    "delete_many",
    "find_one_and_update",
    "find_one_and_delete",
    "find_one_and_replace",
}


class _PersistentMockCollection:
    """Proxies a mongomock collection and persists mutations to disk."""

    def __init__(self, collection: Any, on_mutate: Any) -> None:
        self._collection = collection
        self._on_mutate = on_mutate

    def __getattr__(self, name: str) -> Any:
        attr = getattr(self._collection, name)
        if name in _MUTATING_METHODS and callable(attr):
            def wrapped(*args: Any, **kwargs: Any) -> Any:
                result = attr(*args, **kwargs)
                self._on_mutate()
                return result
            return wrapped
        return attr


class DatabaseManager:
    """Manages MongoDB connection and exposes the CalorieBuddy collections."""

    def __init__(self) -> None:
        self.client: Any = None
        self.db: Any = None
        self.is_mock: bool = False
        self._save_lock = threading.Lock()

    def _should_persist_mock(self) -> bool:
        return self.is_mock and os.environ.get("ENVIRONMENT", settings.ENVIRONMENT) != "test"

    def _load_mock_db(self) -> None:
        if not self._should_persist_mock() or not _MOCK_DB_PATH.exists():
            return
        try:
            raw = _MOCK_DB_PATH.read_text(encoding="utf-8")
            if not raw.strip():
                return
            data = json_util.loads(raw)
            for col_name in _COLLECTIONS:
                docs = data.get(col_name) or []
                if docs:
                    self.db[col_name].insert_many(docs)
            logger.info("Loaded persisted mock database from %s.", _MOCK_DB_PATH)
        except Exception as exc:
            logger.warning("Failed to load persisted mock database: %s", exc)

    def _save_mock_db(self) -> None:
        if self.db is None or not self._should_persist_mock():
            return
        with self._save_lock:
            try:
                _MOCK_DB_PATH.parent.mkdir(parents=True, exist_ok=True)
                snapshot = {col: list(self.db[col].find({})) for col in _COLLECTIONS}
                tmp_path = _MOCK_DB_PATH.with_suffix(".json.tmp")
                tmp_path.write_text(json_util.dumps(snapshot, indent=2), encoding="utf-8")
                os.replace(tmp_path, _MOCK_DB_PATH)
            except Exception as exc:
                logger.warning("Failed to persist mock database: %s", exc)

    def connect(self) -> None:
        if settings.USE_MOCK_DB:
            import mongomock
            self.client = mongomock.MongoClient()
            self.db = self.client[settings.MONGO_DB_NAME]
            self.is_mock = True
            self._load_mock_db()
            logger.warning("Connected to mongomock database (USE_MOCK_DB=true).")
            self._ensure_indexes()
            return

        try:
            self.client = MongoClient(
                settings.MONGO_URI,
                serverSelectionTimeoutMS=15000,
                connectTimeoutMS=15000,
                retryWrites=True,
                retryReads=True,
            )
            self.client.admin.command("ping")
            self.db = self.client[settings.MONGO_DB_NAME]
            self.is_mock = False
            logger.info("Connected to MongoDB database '%s'.", settings.MONGO_DB_NAME)
            self._ensure_indexes()
        except PyMongoError as exc:
            logger.error(
                "Could not connect to MongoDB at %s: %s. "
                "Start MongoDB (e.g. `docker compose up -d`) or set USE_MOCK_DB=true for local testing.",
                settings.MONGO_URI,
                exc,
            )
            raise

    def close(self) -> None:
        if self.client is not None:
            self._save_mock_db()
            self.client.close()

    def _get_collection(self, name: str):
        col = self.db[name]
        if self._should_persist_mock():
            return _PersistentMockCollection(col, self._save_mock_db)
        return col

    def _ensure_indexes(self) -> None:
        if self.db is None:
            return
        self.users.create_index([("email", ASCENDING)], unique=True)
        self.meals.create_index([("user_id", ASCENDING), ("meal_date", DESCENDING)])
        self.food_items.create_index([("name", ASCENDING)])
        self.nutrition_history.create_index([("user_id", ASCENDING), ("date", DESCENDING)], unique=True)
        self.blood_glucose_logs.create_index([("user_id", ASCENDING), ("recorded_at", DESCENDING)])
        self.water_logs.create_index([("user_id", ASCENDING), ("date", DESCENDING)], unique=True)
        self.user_goals.create_index([("user_id", ASCENDING)], unique=True)
        self.chat_history.create_index([("user_id", ASCENDING), ("created_at", ASCENDING)])

    @property
    def users(self):
        return self._get_collection("Users")

    @property
    def meals(self):
        return self._get_collection("Meals")

    @property
    def food_items(self):
        return self._get_collection("FoodItems")

    @property
    def nutrition_history(self):
        return self._get_collection("NutritionHistory")

    @property
    def blood_glucose_logs(self):
        return self._get_collection("BloodGlucoseLogs")

    @property
    def water_logs(self):
        return self._get_collection("WaterLogs")

    @property
    def user_goals(self):
        return self._get_collection("UserGoals")

    @property
    def chat_history(self):
        return self._get_collection("ChatHistory")


db_manager = DatabaseManager()
