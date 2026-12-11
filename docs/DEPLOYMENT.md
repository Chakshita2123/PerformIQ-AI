# PerformIQ AI — Deployment Guide (Render + MongoDB Atlas)

This guide covers deploying the three PerformIQ AI services (`ml-service/`, `backend/`, `frontend/`) on **Render** with **MongoDB Atlas**.

> **Important:** Never commit `.env` files or real credentials. All configuration values below are entered directly in the Render dashboard.

---

## Deployment Order

1. **MongoDB Atlas** — provision the database cluster and obtain the connection string.
2. **ML Service (`ml-service/`)** — deploy as a Render Web Service (Python) so its live URL is ready for the backend.
3. **Backend API (`backend/`)** — deploy as a Render Web Service (Node.js ≥ 18) pointing to Atlas and the ML service.
4. **Frontend (`frontend/`)** — deploy as a Render Static Site pointing to the backend API URL.
5. **Final wiring** — set `CLIENT_URL` on the backend to the deployed frontend URL and verify all health checks.

---

## 1. MongoDB Atlas Setup

1. Create a cluster in MongoDB Atlas (M0 Free Tier works).
2. Under **Database Access**, create a database user with read/write permissions for your application database.
3. Under **Network Access**, allow Render's outbound connections (or add `0.0.0.0/0` if dynamic outbound IPs are used on your Render plan).
4. Open **Connect → Drivers** and copy the `mongodb+srv://...` connection string for use as `MONGO_URI`.

---

## 2. ML Service (`ml-service/`) on Render

Create a new **Web Service** on Render connected to this repository:

| Setting | Value |
|---------|-------|
| **Root Directory** | `ml-service` |
| **Runtime** | Python 3 |
| **Build Command** | `pip install -r requirements.txt` |
| **Start Command** | `uvicorn main:app --host 0.0.0.0 --port $PORT` |
| **Health Check Path** | `/health` |

### Environment Variable Names (`ml-service`)

- `PORT` *(automatically injected by Render at runtime)*
- `PYTHON_VERSION` *(optional, if you need to match the local Python version used to train `performiq_model.joblib`)*

### Notes

- `ml-service/main.py` loads `performiq_model.joblib` using a path relative to `main.py`.
- `ml-service/requirements.txt` pins `scikit-learn`, `pandas`, `numpy`, and `joblib` to match the trained model pipeline.
- `GET /health` returns HTTP `200` once the model is loaded.

---

## 3. Backend API (`backend/`) on Render

Create a new **Web Service** on Render connected to this repository:

| Setting | Value |
|---------|-------|
| **Root Directory** | `backend` |
| **Runtime** | Node (`>=18`, declared in `package.json` `engines`) |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` *(runs `node server.js`)* |
| **Health Check Path** | `/api/health` |

### Environment Variable Names (`backend`)

| Variable Name | Purpose |
|---------------|---------|
| `NODE_ENV` | Runtime mode (set to production mode on Render; enables strict startup checks and production logging) |
| `PORT` | HTTP listen port *(automatically injected by Render at runtime)* |
| `MONGO_URI` | MongoDB Atlas connection string for the application database |
| `JWT_SECRET` | Cryptographic secret used to sign and verify JWTs (server refuses to start in production if missing or default) |
| `JWT_EXPIRES_IN` | Token lifetime window |
| `CLIENT_URL` | Comma-separated list of allowed frontend origins for CORS |
| `AUTH_RATE_LIMIT` | Maximum auth requests per 15-minute window per IP |
| `ML_SERVICE_URL` | Base URL of the deployed FastAPI ML service (no trailing slash) |
| `SEED_RANDOM_SEED` | Deterministic seed used by the database seed script |
| `DEMO_ADMIN_PASSWORD` | Admin password used when running the seed script (must not be left at default in production) |
| `DEMO_TEACHER_PASSWORD` | Teacher password used when running the seed script (must not be left at default in production) |
| `MONGO_URI_TEST` | Isolated test database URI (used only when running automated tests, not needed for production runtime) |

### Notes

- `backend/server.js` configures `app.set('trust proxy', 1)` so `express-rate-limit` reads client IP addresses accurately behind Render's reverse proxy.
- In production mode, `backend/server.js` refuses to start if `JWT_SECRET` is missing or left at its placeholder value, or if demo passwords use placeholder values.

---

## 4. Frontend (`frontend/`) on Render

Create a new **Static Site** on Render connected to this repository:

| Setting | Value |
|---------|-------|
| **Root Directory** | `frontend` |
| **Build Command** | `npm install && npm run build` |
| **Publish Directory** | `dist` |

### SPA Fallback

- `frontend/public/_redirects` contains `/* /index.html 200`, which Vite copies into `dist/_redirects` during the build so client-side React Router paths work on direct load and browser refresh.

### Environment Variable Names (`frontend`)

| Variable Name | Purpose |
|---------------|---------|
| `VITE_API_URL` | Base URL of the deployed Express backend API including the `/api` path (baked into the static bundle at build time) |
| `VITE_SHOW_DEMO_LOGINS` | Controls whether demo credential buttons appear on the login screen |

> **Note:** Because Vite embeds `VITE_*` variables into the JavaScript bundle during `npm run build`, any change to `VITE_API_URL` or `VITE_SHOW_DEMO_LOGINS` requires triggering a new build on Render.

---

## 5. Post-Deployment Wiring & Verification

1. Copy the deployed **Frontend** Static Site URL and set it as `CLIENT_URL` in the **Backend** service environment variables on Render (Render will restart the backend).
2. Check the **ML Service** health endpoint: `GET https://<ml-service-url>/health` → expects HTTP `200` with `"model_loaded": true`.
3. Check the **Backend** health endpoint: `GET https://<backend-url>/api/health` → expects HTTP `200` with `"dbState": "connected"`.
4. Open the **Frontend** URL, sign in, navigate to a nested route such as `/students`, and refresh the browser to verify the SPA `_redirects` fallback works.
5. *(Optional)* To populate demo data in Atlas, run `npm run seed` from `backend/` locally against your Atlas `MONGO_URI` and running `ML_SERVICE_URL` (never run with `NODE_ENV=test`).
