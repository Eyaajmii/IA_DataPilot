from fastapi import FastAPI,Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.routes import auth
from app.api.routes import datasets
from app.api.routes import profiling
from app.api.routes import cleaning
from app.api.routes import visualizations
from app.api.routes import ml
from app.api.routes import assistant

app = FastAPI(title=settings.APP_NAME)
origins=[
        "http://localhost:5173",
        "https://ia-data-pilot.vercel.app",
        "https://ia-data-pilot-mtg40gaxt-eya1.vercel.app",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}

@app.exception_handler(FileNotFoundError)
async def file_missing(request: Request, exc: FileNotFoundError):
    return JSONResponse(
        status_code=410,
        content={"detail": "Fichier introuvable : réimportez ce jeu de données."},
    )

app.include_router(auth.router, tags=["Auth"])
app.include_router(datasets.router)
app.include_router(profiling.router)
app.include_router(cleaning.router)
app.include_router(visualizations.router)
app.include_router(ml.router)
app.include_router(assistant.router)
app.include_router(assistant.meta_router)