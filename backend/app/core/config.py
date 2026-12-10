from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Application
    APP_NAME: str = "AI DataPilot"
    ENVIRONMENT: str = "development"
    FRONTEND_URL: str = "http://localhost:5173"

    # Base de données
    DATABASE_URL: str

    # JWT
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # Stockage
    #STORAGE_BACKEND: str = "local"
    #STORAGE_DIR: str = "./storage"
    # Neon Object Storage (S3 compatible)
    AWS_ENDPOINT_URL_S3: str | None = None
    AWS_ACCESS_KEY_ID: str | None = None
    AWS_SECRET_ACCESS_KEY: str | None = None
    AWS_REGION: str = "us-east-2"
    S3_BUCKET: str | None = None

    # Limites d'import
    MAX_FILE_SIZE_MB: int = 20
    MAX_COLUMNS: int = 100
    MAX_ROWS: int = 500000
    USER_QUOTA_MB: int = 200
    ALLOWED_EXTENSIONS: str = "csv,xlsx,xls"

    # Ollama
    OLLAMA_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "qwen2.5:3b"
    OLLAMA_TIMEOUT_SECONDS: int = 60

    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[2] / ".env",  # backend/.env
        extra="ignore",
    )

    @property
    def max_file_size_bytes(self) -> int:
        return self.MAX_FILE_SIZE_MB * 1024 * 1024

    @property
    def user_quota_bytes(self) -> int:
        return self.USER_QUOTA_MB * 1024 * 1024

    @property
    def allowed_extensions_list(self) -> list[str]:
        return [e.strip().lower() for e in self.ALLOWED_EXTENSIONS.split(",")]


settings = Settings()