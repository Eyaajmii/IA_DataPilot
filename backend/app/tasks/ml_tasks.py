import uuid

import pandas as pd

from app.db.session import SessionLocal
from app.models.analysis import Analysis
from app.models.dataset import Dataset
from app.services.clustering import ClusteringError, run_clustering
from app.services.file_loader import read_parquet_bytes, to_parquet_bytes
from app.services.storage import storage
from app.services.anomaly import run_anomaly


def run_clustering_task(analysis_id: uuid.UUID, user_id: uuid.UUID) -> None:
    with SessionLocal() as db:
        analysis = db.get(Analysis, analysis_id)
        if analysis is None:          # jeu supprimé entre-temps
            return
        dataset = db.get(Dataset, analysis.dataset_id)
        if dataset is None:
            return
        try:
            df = read_parquet_bytes(storage.read(f"{user_id}/{dataset.id}/data.parquet"))
            p = analysis.params
            result, labels = run_clustering(
                df, dataset.column_types, p.get("columns", []), p.get("k"), p.get("k_max", 8)
            )
            storage.save(
                f"{user_id}/{dataset.id}/analyses/{analysis.id}.parquet",
                to_parquet_bytes(pd.DataFrame({"cluster": labels})),
            )
            analysis.result, analysis.status = result, "done"
        except ClusteringError as exc:
            analysis.status, analysis.error = "error", str(exc)
        except Exception:
            analysis.status, analysis.error = "error", "Erreur interne pendant le calcul."
        db.commit()


def run_anomaly_task(analysis_id: uuid.UUID, user_id: uuid.UUID) -> None:
    with SessionLocal() as db:
        analysis = db.get(Analysis, analysis_id)
        if analysis is None:
            return
        dataset = db.get(Dataset, analysis.dataset_id)
        if dataset is None:
            return
        try:
            df = read_parquet_bytes(storage.read(f"{user_id}/{dataset.id}/data.parquet"))
            p = analysis.params
            result, score, flags = run_anomaly(
                df, dataset.column_types, p.get("columns", []),
                p.get("contamination", 0.05), p.get("n_estimators", 100),
            )
            storage.save(
                f"{user_id}/{dataset.id}/analyses/{analysis.id}.parquet",
                to_parquet_bytes(pd.DataFrame({"score": score, "is_anomaly": flags})),
            )
            analysis.result, analysis.status = result, "done"
        except ClusteringError as exc:  # AnomalyError en hérite
            analysis.status, analysis.error = "error", str(exc)
        except Exception:
            analysis.status, analysis.error = "error", "Erreur interne pendant le calcul."
        db.commit()