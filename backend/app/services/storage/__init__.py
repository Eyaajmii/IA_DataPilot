from app.core.config import settings
from app.services.storage.base import StorageBackend
from app.services.storage.local import LocalStorage

storage: StorageBackend = LocalStorage()
