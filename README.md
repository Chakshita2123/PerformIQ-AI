# PerformIQ AI

> **Student performance prediction and early-intervention management system.**  
> Full-stack academic capstone integrating a React frontend, Node.js/Express REST API, MongoDB Atlas database, and a Python FastAPI machine-learning inference service.

---

## What it does

Educational institutions often spot struggling students only after they fail an exam or drop out. **PerformIQ AI** supports a continuous **prediction → identification → intervention → monitoring** loop:

1. **Module 1 — Exam Score Prediction (Live API):** A `HistGradientBoostingRegressor` pipeline trained on 37 pre-exam academic, study-habit, wellbeing, and background features predicts a student's exam score (`0–100`), assigns a risk level (`High` < 50, `Medium` 50–59.99, `Low` ≥ 60), and generates up to 4 rule-based recommendations.
2. **Module 3 — OULAD Early Warning (Pre-computed Benchmarks):** Stores and visualizes early-warning risk cohorts, cutoff-day ROC-AUC benchmarks, and weekly Virtual Learning Environment (VLE) engagement patterns from the Open University Learning Analytics Dataset.
3. **Teacher & Admin Workflow:** Teachers manage their assigned students, bulk import/export CSV rosters, record assessments, assign interventions (`planned` → `ongoing` → `completed`), and measure pre/post score impact. Admins oversee all teachers and students across the institution.

---

## Architecture

```mermaid
flowchart LR
    Browser["Frontend\nReact + Vite (:5173)"]
    API["Backend API\nNode.js + Express 4 (:5000)"]
    ML["ML Service\nPython + FastAPI (:8000)"]
    DB["MongoDB Atlas\n(performiq / performiq_test)"]

    Browser -->|"REST + Bearer JWT"| API
    API -->|"POST /predict\nPOST /predict-batch"| ML
    API -->|"Mongoose ODM"| DB
    ML -->|"joblib pipeline"| Model["performiq_model.joblib"]
```

| Service | Directory | Responsibility |
|---------|-----------|----------------|
| **Backend** | `backend/` | JWT auth, RBAC (`admin` / `teacher`), Mongoose models, `express-validator`, Multer CSV import, streaming CSV export, aggregation dashboard, ML proxy |
| **Frontend** | `frontend/` | React 18 SPA, protected routes, Axios JWT interceptors, Recharts visualizations, CSV import/export UI |
| **ML Service** | `ml-service/` | Stateless FastAPI server loading `performiq_model.joblib` at startup (`POST /predict`, `POST /predict-batch`, `GET /health`) |

---

## Tech stack

| Layer | Technologies |
|-------|-------------|
| **Frontend** | React 18, Vite, Tailwind CSS, React Router v6, Recharts, Axios, Lucide icons |
| **Backend** | Node.js, Express 4 (`^4.19.2`), Mongoose 8, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, `multer`, `csv-parse`, `helmet`, `cors`, `morgan`, `express-rate-limit`, `axios` |
| **ML Service** | Python 3.11+, FastAPI, Uvicorn, scikit-learn `1.9.0`, pandas `3.0.5`, numpy `2.5.1`, joblib `1.5.3` |
| **Database** | MongoDB Atlas |

---

## Setup instructions

### Prerequisites
- Node.js 20+ and npm
- Python 3.11+ and `pip`
- A MongoDB Atlas cluster (Free Tier M0 works)

### 1. MongoDB Atlas setup
1. Create a free cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, add your IP address (or `0.0.0.0/0` for development).
4. Copy the **Drivers** connection string (`mongodb+srv://...`) and create two database URIs using the same cluster:
   - `MONGO_URI` pointing to `/performiq`
   - `MONGO_URI_TEST` pointing to `/performiq_test` (strictly isolated for tests)

### 2. ML service setup (`ml-service/`)
```bash
cd ml-service
python -m venv venv

# Windows PowerShell:
venv\Scripts\Activate.ps1
# macOS / Linux:
# source venv/bin/activate

pip install -r requirements.txt
```
See [ml-service/.env.example](ml-service/.env.example) for CLI launch options (the ML service does not require a `.env` file).

### 3. Backend setup (`backend/`)
```bash
cd backend
cp .env.example .env
npm install
```
Edit `backend/.env` and fill in `MONGO_URI`, `MONGO_URI_TEST`, a strong random `JWT_SECRET`, and your demo passwords.

Generate a strong `JWT_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 4. Frontend setup (`frontend/`)
```bash
cd frontend
cp .env.example .env
npm install
```

---

## Environment variables

### Backend ([backend/.env.example](backend/.env.example))
| Variable | Description | Default / Example |
|----------|-------------|-------------------|
| `NODE_ENV` | Runtime environment (`development`, `test`, `production`) | `development` |
| `MONGO_URI` | MongoDB Atlas URI for the main database | `mongodb+srv://.../performiq` |
| `MONGO_URI_TEST` | MongoDB Atlas URI for isolated test runs | `mongodb+srv://.../performiq_test` |
| `JWT_SECRET` | Secret key used to sign/verify JWTs | *(generate 64 random bytes)* |
| `JWT_EXPIRES_IN` | JWT expiration window | `7d` |
| `PORT` | Express HTTP port | `5000` |
| `CORS_ORIGIN` | Comma-separated allowed frontend origins | `http://localhost:5173` |
| `AUTH_RATE_LIMIT` | Max auth requests per 15 min per IP | `10` |
| `ML_SERVICE_URL` | Base URL of the FastAPI ML service | `http://localhost:8000` |
| `SEED_RANDOM_SEED` | Seed for deterministic data generation | `42` |
| `DEMO_ADMIN_PASSWORD` | Password used by the seed script for the demo admin | *(set in `.env`)* |
| `DEMO_TEACHER_PASSWORD` | Password used by the seed script for demo teachers | *(set in `.env`)* |

> **Production guard:** When `NODE_ENV=production`, `backend/server.js` refuses to start if `JWT_SECRET`, `DEMO_ADMIN_PASSWORD`, or `DEMO_TEACHER_PASSWORD` still use placeholder/default values.

### Frontend ([frontend/.env.example](frontend/.env.example))
| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | Base URL of the Express API | `http://localhost:5000/api` |
| `VITE_SHOW_DEMO_LOGINS` | Show demo account hints on the login screen (`true`/`false`) | `true` |

---

## How to run

Start each service in its own terminal from the repository root:

```bash
# Terminal 1 — ML Service (port 8000)
cd ml-service
uvicorn main:app --host 127.0.0.1 --port 8000

# Terminal 2 — Backend API (port 5000)
cd backend
npm run dev

# Terminal 3 — Frontend (port 5173)
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

### Running with Docker (optional)
Ensure `backend/.env` and `frontend/.env` exist locally (copied from `.env.example` — MongoDB remains on Atlas, and `.dockerignore` prevents `.env` from being baked into images):

```bash
# Build and start all 3 containers (ml-service :8000, backend :5000, frontend nginx :5173)
docker compose up --build

# Stop and remove containers
docker compose down
```

### Optional: seed demo data
Ensure the ML service is running first, then run from `backend/` (refuses to run if `NODE_ENV=test`):
```bash
cd backend
npm run seed
```
This upserts the 4 demo users, imports 5,000 sampled students (`isSeeded: true`), runs batch ML predictions, generates simulated assessments and interventions (`isSimulated: true`), and imports the Module 3 OULAD CSVs.

---

## Demo accounts

After running `npm run seed` (or creating accounts via `POST /api/auth/register`), these demo user emails exist in the database:

| Role | Email | Password source |
|------|-------|-----------------|
| **Admin** | `admin@performiq.ai` | `DEMO_ADMIN_PASSWORD` in `backend/.env` |
| **Teacher 1** | `teacher1@performiq.ai` | `DEMO_TEACHER_PASSWORD` in `backend/.env` |
| **Teacher 2** | `teacher2@performiq.ai` | `DEMO_TEACHER_PASSWORD` in `backend/.env` |
| **Teacher 3** | `teacher3@performiq.ai` | `DEMO_TEACHER_PASSWORD` in `backend/.env` |

> Never commit `.env` or real credentials to Git. Set `VITE_SHOW_DEMO_LOGINS=false` and change demo passwords before any public deployment.

---

## How to test

### Automated backend tests
`npm test` in `backend/` runs [backend/scripts/run-tests.js](backend/scripts/run-tests.js), which forces `NODE_ENV=test`, connects strictly to `performiq_test` (`MONGO_URI_TEST`), verifies database isolation via `GET /api/health`, and executes the Phase 1 and Phase 2/3 integration suites:
```bash
cd backend
npm test
```

### Frontend production build check
```bash
cd frontend
npm run build
```

### Postman & CSV testing
- Import [docs/PerformIQ.postman_collection.json](docs/PerformIQ.postman_collection.json) into Postman. Running **Auth → Login** automatically saves `{{token}}` for subsequent requests.
- Use [docs/sample_students.csv](docs/sample_students.csv) to test `POST /api/students/import` (or the **Import CSV** button on `/students`).
- Full endpoint documentation is in [docs/API.md](docs/API.md).

---

## ML results & data transparency

- **Module 1 (Exam Score Prediction):** `HistGradientBoostingRegressor` evaluated on an 80/20 split of `data/final_student_exam_performance.csv` achieved **R² = 0.66** and **MAE = 7.3**. Demographic columns (`gender`, `family_income`, `urban_rural`, etc.) are never used in recommendation rules.
- **Module 3 (OULAD Early Warning):** Cutoff-day ROC-AUC benchmarks — **0.81** at Day 40, **0.84** at Day 60, and **0.94** at Day 180.
- **Real vs. Simulated Data:** Seeded student feature rows and Module 3 OULAD records come from the datasets in `data/`; generated assessment histories and intervention outcomes created by `seed.js` are flagged `isSimulated: true` for demonstration only.
