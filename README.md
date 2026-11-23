# AI DataPilot

Plateforme web d'assistance à l'analyse de données : elle prend en charge un fichier CSV ou Excel de bout en bout (profilage, qualité, nettoyage, visualisation, machine learning) et répond en français aux questions de l'utilisateur, avec des calculs réalisés par du **code vérifié** et non par l'IA.

> Projet développé avec la méthode Scrum.
> Équipe : **Ajmi Eya** et **Mhimdi Aya**.

---

## Problématique

Exploiter un fichier CSV ou Excel reste une tâche longue et technique. Les assistants IA « chat avec ses données » simplifient l'accès, mais posent des problèmes de fiabilité (hallucinations), de sécurité (code libre exécuté sur le serveur) et de confidentialité (envoi de fichiers à des API externes).

AI DataPilot propose une plateforme unique, simple et fiable, qui permet à un utilisateur non spécialiste de nettoyer, analyser et interroger ses données, tout en protégeant ses fichiers.

## Fonctionnalités

- **Authentification** : création de compte et connexion sécurisée (JWT + bcrypt).
- **Import** de fichiers CSV et Excel (limites de taille, de colonnes et de formats).
- **Profilage automatique** : détection du type de chaque colonne (numérique, catégorielle, temporelle, identifiant).
- **Rapport de qualité** : valeurs manquantes, doublons, valeurs atypiques, corrélations.
- **Nettoyage guidé** avec journal des modifications (traçabilité).
- **Visualisations** adaptées au type de chaque colonne.
- **Machine learning** : clustering K-Means (nombre de clusters choisi par le score de silhouette) et détection d'anomalies Isolation Forest.
- **Assistant de questions** en français, anglais ou arabe.
- **Export** des rapports (PDF / HTML) et des tables de résultats (CSV, Parquet) compatibles Power BI.
- **Historique** des jeux de données, analyses et questions, avec suppression à la demande.
- **Administration** : gestion des comptes et supervision de l'usage.

## Sécurité de l'assistant IA

Le modèle de langage (LLM) ne calcule rien et n'exécute aucun code :

1. Il comprend la question et choisit **une opération dans une liste blanche** (moyenne, top N, évolution, comparaison entre groupes), sous forme d'un **JSON validé** par Pydantic.
2. Le calcul est réalisé par du **code Python déterministe**.
3. Le résultat est reformulé en langage naturel.

Le LLM tourne **en local** (Ollama) : aucune donnée n'est envoyée à un service externe.

## Architecture

```
Navigateur (React / SPA)
        | HTTPS / REST + JWT
API FastAPI (backend Python)
        |
PostgreSQL (métadonnées) + stockage fichiers (dossier local isolé par utilisateur)
        |
Tâches longues (BackgroundTasks / Celery + Redis) + Ollama (LLM local)
```

## Technologies

| Couche | Technologie |
|---|---|
| Frontend | React, TypeScript, Vite |
| Graphiques | Recharts, Plotly |
| Internationalisation | react-i18next (FR / EN / AR) |
| API | FastAPI, Pydantic v2 |
| ORM / migrations | SQLAlchemy 2, Alembic |
| Base de données | PostgreSQL 16 |
| Données | pandas, NumPy, openpyxl, chardet |
| Machine learning | scikit-learn |
| LLM local | Ollama (qwen2.5) |
| Sécurité | PyJWT, bcrypt |
| Rapports | Jinja2, WeasyPrint, PyArrow |
| Tests | pytest, httpx |
| Outils | Git / GitHub, VS Code, Figma, Trello |

## Prérequis

- Windows 10/11 (les commandes ci-dessous sont en PowerShell)
- [Git](https://git-scm.com/download/win)
- [Python 3.12](https://www.python.org/downloads/) (cocher *Add python.exe to PATH*)
- [Node.js LTS](https://nodejs.org)
- [PostgreSQL 16](https://www.postgresql.org/download/windows/)
- [Ollama](https://ollama.com/download)
- [VS Code](https://code.visualstudio.com) (recommandé)

Installation rapide avec winget (PowerShell en administrateur) :

```powershell
winget install Git.Git
winget install Python.Python.3.12
winget install OpenJS.NodeJS.LTS
winget install Microsoft.VisualStudioCode
winget install Ollama.Ollama
winget install PostgreSQL.PostgreSQL.16
```

## Installation

### 1. Cloner le dépôt

```powershell
git clone <url-du-depot>
cd ai-datapilot
```

### 2. Base de données

Ouvrir **SQL Shell (psql)** et exécuter :

```sql
CREATE USER datapilot WITH PASSWORD 'datapilot';
CREATE DATABASE datapilot OWNER datapilot;
```

### 3. Backend

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

Contenu type du fichier `.env` :

```env
DATABASE_URL=postgresql+psycopg2://datapilot:datapilot@localhost:5432/datapilot
SECRET_KEY=change-me(faire : python -c "import secrets; print(secrets.token_urlsafe(48))")
UPLOAD_DIR=uploads
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5:3b
```

> Ne jamais publier le fichier `.env` sur GitHub.

Appliquer les migrations :

```powershell
alembic upgrade head
```

### 4. Modèle de langage

```powershell
ollama pull qwen2.5:3b ( N oublier pas de le faire ceci dans powershell )
```

Le modèle 3b convient aux PC avec 8 Go de RAM. Avec 16 Go ou plus, `qwen2.5:7b` est possible.

### 5. Frontend

```powershell
cd ..\frontend
npm install
```

## Lancement

Deux terminaux :

```powershell
# Terminal 1 : API
cd backend
venv\Scripts\activate
uvicorn app.main:app --reload
```

```powershell
# Terminal 2 : interface
cd frontend
npm run dev
```

- API et documentation Swagger : http://localhost:8000/docs
- Interface : http://localhost:5173

## Structure du projet

```
ai-datapilot/
├── .env
├── .env.example
├── .gitignore
├── README.md
├── .github/workflows/ci.yml
│
├── backend/
│   ├── requirements.txt
│   ├── alembic.ini
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/
│   ├── storage/
│   ├── app/
│   │   ├── main.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   ├── security.py
│   │   │   └── deps.py
│   │   ├── db/
│   │   │   ├── base.py
│   │   │   └── session.py
│   │   ├── models/
│   │   │   ├── user.py
│   │   │   ├── dataset.py
│   │   │   ├── analysis.py
│   │   │   ├── cleaning_log.py
│   │   │   ├── question.py
│   │   │   └── activity_log.py
│   │   ├── schemas/
│   │   │   ├── user.py
│   │   │   ├── dataset.py
│   │   │   ├── analysis.py
│   │   │   ├── assistant.py
│   │   │   └── admin.py
│   │   ├── api/routes/
│   │   │   ├── auth.py
│   │   │   ├── datasets.py
│   │   │   ├── profiling.py
│   │   │   ├── cleaning.py
│   │   │   ├── visualizations.py
│   │   │   ├── ml.py
│   │   │   ├── assistant.py
│   │   │   ├── exports.py
│   │   │   ├── history.py
│   │   │   └── admin.py
│   │   ├── services/
│   │   │   ├── file_loader.py
│   │   │   ├── type_detection.py
│   │   │   ├── profiling.py
│   │   │   ├── quality_report.py
│   │   │   ├── cleaning.py
│   │   │   ├── visualization.py
│   │   │   ├── clustering.py
│   │   │   ├── anomaly.py
│   │   │   ├── export.py
│   │   │   └── storage/
│   │   │       ├── __init__.py
│   │   │       ├── base.py
│   │   │       └── local.py
│   │   ├── assistant/
│   │   │   ├── llm_client.py
│   │   │   ├── prompts.py
│   │   │   ├── whitelist.py
│   │   │   ├── executor.py
│   │   │   └── formatter.py
│   │   ├── tasks/
│   │   │   ├── profiling_tasks.py
│   │   │   ├── ml_tasks.py
│   │   │   └── report_tasks.py
│   │   └── templates/
│   │       └── report.html
│   └── tests/
│       ├── conftest.py
│       ├── test_auth.py
│       ├── test_file_loader.py
│       ├── test_profiling.py
│       ├── test_cleaning.py
│       ├── test_clustering.py
│       ├── test_anomaly.py
│       ├── test_assistant.py
│       └── assistant_eval/questions_reference.json
│
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   ├── public/
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── api/
│       │   ├── client.js
│       │   ├── auth.js
│       │   ├── datasets.js
│       │   ├── analysis.js
│       │   ├── assistant.js
│       │   └── admin.js
│       ├── context/AuthContext.jsx
│       ├── hooks/useAuth.js
│       ├── i18n/
│       │   ├── index.js
│       │   └── locales/{fr.json, en.json, ar.json}
│       ├── routes/{ProtectedRoute.jsx, AdminRoute.jsx}
│       ├── components/
│       │   ├── layout/{Navbar.jsx, Sidebar.jsx, LanguageSwitcher.jsx}
│       │   ├── common/{Loader.jsx, ErrorMessage.jsx, ConfirmDialog.jsx}
│       │   ├── upload/FileDropzone.jsx
│       │   ├── quality/{QualityReport.jsx, MissingValuesCard.jsx, CorrelationMatrix.jsx}
│       │   ├── cleaning/{CleaningPanel.jsx, ChangeLog.jsx}
│       │   ├── charts/{Histogram.jsx, BarChart.jsx, LineChart.jsx}
│       │   ├── ml/{ClusteringResult.jsx, AnomalyTable.jsx}
│       │   └── assistant/{ChatBox.jsx, MessageBubble.jsx}
│       ├── pages/
│       │   ├── HomePage.jsx
│       │   ├── RegisterPage.jsx
│       │   ├── LoginPage.jsx
│       │   ├── DashboardPage.jsx
│       │   ├── UploadPage.jsx
│       │   ├── DatasetPage.jsx
│       │   ├── HistoryPage.jsx
│       │   ├── AdminUsersPage.jsx
│       │   ├── AdminLogsPage.jsx
│       │   └── NotFoundPage.jsx
│       └── styles/index.css
```
(ATTENTION!!!! Ces fichiers sont générés par une commande. Dans le terminal, depuis backend/ avec le venv activé :
CMD:alembic init alembic )
## Tests

```powershell
cd backend
venv\Scripts\activate
pytest
```

## Organisation du travail (Scrum)

Projet de 14 semaines, découpé en sprints de deux semaines.

| Sprint | Contenu |
|---|---|
| Sprint 1 | Import, détection des types, rapport de qualité, visualisations, nettoyage guidé, journal |
| Sprint 2 | Clustering, détection d'anomalies, liste blanche du LLM, assistant de questions, authentification |
| Sprint 3 | Administration, exports, historique, suppression des données, fonctionnalités optionnelles |

## Workflow Git

- Une branche par fonctionnalité : `git checkout -b feature/nom-fonctionnalite`
- Toujours faire `git pull` avant de commencer.
- Ne jamais commiter : `venv/`, `node_modules/`, `uploads/`, `.env`.

## Auteurs

- **Ajmi Eya**
- **Mhimdi Aya**