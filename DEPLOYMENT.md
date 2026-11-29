# 🚀 LifeLink — Production Deployment & Operations Guide

This guide provides complete instructions for deploying and running **LifeLink** — Smart Blood Donor, Hospital & Emergency Blood Management System.

---

## 🌐 Production Environment Overview

The application is deployed with a split-cloud architecture:
- **Production Frontend (Vercel):** [https://lifelink-theta-sand.vercel.app](https://lifelink-theta-sand.vercel.app)
- **Production Backend (Render):** [https://lifelink-62ms.onrender.com](https://lifelink-62ms.onrender.com)
- **API Health Check:** [https://lifelink-62ms.onrender.com/health](https://lifelink-62ms.onrender.com/health)
- **Interactive OpenAPI Documentation:** [https://lifelink-62ms.onrender.com/docs](https://lifelink-62ms.onrender.com/docs)
- **GitHub Repository:** [https://github.com/hemu1196/LifeLink](https://github.com/hemu1196/LifeLink)

```
┌────────────────────────────────────────────────────────┐
│  React 18 Frontend SPA (Vercel Edge Network)          │
│  Live URL: https://lifelink-theta-sand.vercel.app      │
│  Config: vercel.json (SPA rewrite: /* -> /index.html) │
└──────────────────────────┬─────────────────────────────┘
                           │ (HTTPS REST API / CORS)
┌──────────────────────────▼─────────────────────────────┐
│  FastAPI Backend (Render Web Service)                  │
│  Live URL: https://lifelink-62ms.onrender.com          │
│  Service: lifelink-api                                 │
└──────────────────────────┬─────────────────────────────┘
                           │ (PostgreSQL Connection Pooling)
┌──────────────────────────▼─────────────────────────────┐
│  Managed PostgreSQL 16 (Render Managed Database)       │
│  Service: lifelink-db                                  │
│  Database: lifelink                                    │
└────────────────────────────────────────────────────────┘
```

---

## 🔑 Crucial Production Environment Variables

### 1. Vercel Frontend Configuration (Project Settings -> Environment Variables)

Vite bakes environment variables into the client bundle at build time (`import.meta.env.*`).

| Variable Name | Required Value | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | `https://lifelink-62ms.onrender.com` | Primary API endpoint URL |
| `VITE_API_BASE_URL` | `https://lifelink-62ms.onrender.com` | Fallback API endpoint variable |

> [!NOTE]
> `frontend/src/services/api.js` has built-in smart resolution:
> 1. It checks `import.meta.env.VITE_API_URL`
> 2. It checks `import.meta.env.VITE_API_BASE_URL`
> 3. If running in a remote non-localhost browser, it automatically falls back to `https://lifelink-62ms.onrender.com`
> 4. It strips any accidental trailing slashes (e.g. `https://api.../` becomes `https://api...`) and enforces `https://`.
> 5. It automatically strips any trailing `/api` suffix (e.g. `https://lifelink-62ms.onrender.com/api` becomes `https://lifelink-62ms.onrender.com`), preventing duplicate `/api/api` route calls.

### 2. Render Backend Configuration (Service `lifelink-api` -> Environment)

| Variable Name | Required Value | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | *(Render internal database connection string)* | Provided automatically by `lifelink-db` |
| `ENVIRONMENT` | `production` | Production mode |
| `SECRET_KEY` | *(Strong cryptographically random 256-bit string)* | Signs JWT session tokens |
| `ALGORITHM` | `HS256` | JWT signing algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `1440` | Session expiration (24 hours) |
| `FRONTEND_URL` | `https://lifelink-theta-sand.vercel.app` | Primary frontend domain |
| `CORS_ORIGINS` | `https://lifelink-theta-sand.vercel.app,https://lifelink-web.onrender.com` | Comma-separated trusted origins |
| `INITIAL_ADMIN_EMAIL` | `admin@lifelink.com` | Initial administrator email |
| `INITIAL_ADMIN_PASSWORD` | *(Secure custom password)* | Admin bootstrap password |

> [!IMPORTANT]
> **Strict Production CORS Security:**
> - In `ENVIRONMENT=production`, only explicitly configured trusted origins from `CORS_ORIGINS` are permitted.
> - Broad domain regexes have been removed to prevent unauthorized cross-origin requests from unrelated Vercel or Render instances.
> - Localhost and 127.0.0.1 addresses are strictly blocked in production and permitted only when `ENVIRONMENT=development`.

---

## 🗄️ Database Tier & Persistence (Render PostgreSQL)

> [!WARNING]
> - **Render Free Tier Limitations:** Free Render PostgreSQL instances expire automatically after **30 days**. Once expired, the database instance is suspended, causing HTTP 500 database connection errors on the live site.
> - **Recommended Production Solution:** Upgrade the database instance in Render to the **Starter Plan ($7/month)**:
>   - Permanent persistent SSD storage (no 30-day expiration).
>   - Automated daily backups.
>   - Continuous replication and zero-downtime maintenance.

---

## 🛠️ Step-by-Step Deployment & Syncing Instructions

### Step 1: Deploy Backend Updates to Render
1. Push all code to the `main` branch on GitHub:
   ```bash
   git push origin main
   ```
2. In the [Render Dashboard](https://dashboard.render.com):
   - Navigate to the **`lifelink-api`** service.
   - Go to **Environment**:
     - Verify `CORS_ORIGINS` contains `https://lifelink-theta-sand.vercel.app`.
     - Verify `FRONTEND_URL` is set to `https://lifelink-theta-sand.vercel.app`.
   - Click **Manual Deploy** -> **Deploy latest commit** (or let auto-deploy trigger).
3. The build command will execute:
   ```bash
   pip install --upgrade pip && pip install -r requirements.txt && alembic upgrade head
   ```

### Step 2: Redeploy Frontend on Vercel
1. In the [Vercel Dashboard](https://vercel.com):
   - Open the **`lifelink`** project.
   - Go to **Settings** -> **Environment Variables**.
   - Add/verify:
     - `VITE_API_URL` = `https://lifelink-62ms.onrender.com`
     - `VITE_API_BASE_URL` = `https://lifelink-62ms.onrender.com`
   - Navigate to **Deployments** -> Click the three dots on the latest deployment -> **Redeploy**.
   - This ensures Vite compiles the latest production API URL into the production assets.

### Step 3: SPA Routing Verification (`vercel.json`)
LifeLink uses client-side routing with React Router. To prevent HTTP 404 errors when users refresh or directly load deep routes (e.g., `/register`, `/emergency-board`, `/map`, `/donor/dashboard`), `vercel.json` provides rewrite rules:
```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

---

## 👤 Admin Account Bootstrap

If you need to bootstrap or reset the administrator account in production:

### Option A: Using Render Web Shell
1. In the Render Dashboard, open **`lifelink-api`** -> **Shell**.
2. Run the secure interactive CLI:
   ```bash
   python3 -m app.cli create-admin --email admin@lifelink.com
   ```
3. Enter your desired password when prompted. The account is created with Argon2id cryptographic hashing.

### Option B: Automated Bootstrap from Environment Variables
1. Ensure `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` are configured in Render Environment.
2. In the Render Shell, run:
   ```bash
   python3 -m app.cli bootstrap-admin
   ```
3. Sign in at `https://lifelink-theta-sand.vercel.app/login` via the **Admin Portal** tab.

---

## 🔍 Database Integrity & Orphaned Record Audit

Earlier versions of the application created user records prior to profile validation, which could leave orphaned user records if profile creation failed. While the backend now enforces atomic transactions (pre-validation and rollback), you can safely inspect your live database:

### Safe Audit Command (Read-Only)
In Render Shell:
```bash
python3 -m app.cli audit-orphans
```
This inspects the database and outputs any users with `donor`, `hospital`, or `blood_bank` roles that lack corresponding profile records. It runs in read-only mode and **never deletes any records**.

### Manual SQL Query for Direct Database Inspection
If inspecting via `psql` or database GUI:
```sql
-- Find orphaned donors
SELECT id, email, role, created_at FROM users 
WHERE role = 'donor' AND id NOT IN (SELECT user_id FROM donors);

-- Find orphaned hospitals
SELECT id, email, role, created_at FROM users 
WHERE role = 'hospital' AND id NOT IN (SELECT user_id FROM hospitals);

-- Find orphaned blood banks
SELECT id, email, role, created_at FROM users 
WHERE role = 'blood_bank' AND id NOT IN (SELECT user_id FROM blood_banks);
```

---

## 🧪 Automated Verification Suite

Run all local verification tests before deploying any new changes:

```bash
# 1. Run all 18 FastAPI backend security, transaction & business logic tests
./run_tests.sh

# 2. Compile frontend production bundle
cd frontend && npm run build && cd ..

# 3. Run Playwright browser end-to-end suite
python3 tests/test_browser_e2e.py
```
