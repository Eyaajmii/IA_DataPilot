import shutil
from pathlib import Path

from app.core.config import settings
from app.services.storage.base import StorageBackend

BACKEND_DIR = Path(__file__).resolve().parents[3]  # backend/


class LocalStorage(StorageBackend):
    def __init__(self) -> None:
        root = Path(settings.STORAGE_DIR)
        self.root = (root if root.is_absolute() else BACKEND_DIR / root).resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    def _path(self, key: str) -> Path:
        path = (self.root / key).resolve()
        if self.root not in path.parents and path != self.root:
            raise ValueError("Chemin de stockage invalide")  # anti path-traversal
        return path

    def save(self, key: str, content: bytes) -> None:
        path = self._path(key)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)

    def read(self, key: str) -> bytes:
        try:
            return self._path(key).read_bytes()
        except FileNotFoundError:
            raise FileNotFoundError(key) from None
    
    def delete_prefix(self, prefix: str) -> None:
        shutil.rmtree(self._path(prefix), ignore_errors=True)

    def total_size(self, prefix: str) -> int:
        folder = self._path(prefix)
        if not folder.exists():
            return 0
        return sum(f.stat().st_size for f in folder.rglob("*") if f.is_file())
    
    def delete(self, key: str) -> None:
        self._path(key).unlink(missing_ok=True)