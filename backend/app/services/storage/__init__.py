
from app.core.config import settings
from app.services.storage.base import StorageBackend
from app.services.storage.local import LocalStorage

#storage: StorageBackend = LocalStorage()

backend = settings.STORAGE_BACKEND.strip().lower()

if backend == "local":
    storage: StorageBackend = LocalStorage()

elif backend == "neon":
    from app.services.storage.neon import NeonStorage

    storage = NeonStorage()

else:
    raise ValueError(
        f"Backend de stockage non supporté : {settings.STORAGE_BACKEND}"
    )
