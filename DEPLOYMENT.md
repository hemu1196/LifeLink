# 🚀 LifeLink — Production Deployment Guide for Render

This guide provides step-by-step instructions to deploy the complete **LifeLink** emergency blood management application to **[Render](https://render.com)** using Infrastructure-as-Code via `render.yaml`.

---

## 🏗️ Architecture Overview

The Render Blueprint deploys three interconnected services:

```
┌────────────────────────────────────────────────────────┐
│  React 18 Frontend SPA (Render Static Site)            │
│  Service: lifelink-web                                 │
│  URL: https://lifelink-web.onrender.com                │
└──────────────────────────┬─────────────────────────────┘
                           │ (HTTPS / CORS)
┌──────────────────────────▼─────────────────────────────┐
│  FastAPI Backend (Render Web Service)                  │
│  Service: lifelink-api                                 │
│  URL: https://lifelink-api.onrender.com                │
└──────────────────────────┬─────────────────────────────┘
                           │ (Internal Connection String)
┌──────────────────────────▼─────────────────────────────┐
│  Managed PostgreSQL 16 (Render Managed Database)       │
│  Service: lifelink-db                                  │
│  Database: lifelink                                    │
└────────────────────────────────────────────────────────┘
```

---

## 📋 Prerequisites

1. A **GitHub account** with access to [https://github.com/hemu1196/LifeLink](https://github.com/hemu1196/LifeLink).
2. A **Render account** ([render.com](https://render.com)). You can sign in using your GitHub account for automatic repository linking.

---

## 🛠️ Step-by-Step Deployment Instructions

### Step 1: Connect GitHub to Render
1. Log in to the [Render Dashboard](https://dashboard.render.com).
2. If prompted, authorize Render to access your GitHub repositories. Ensure `hemu1196/LifeLink` is accessible.

---

### Step 2: Create a Blueprint Instance
1. In the top-right corner of the Render Dashboard, click **New +** and select **Blueprint**.
2. Select the repository: **`hemu1196/LifeLink`**.
3. Choose the branch: **`main`**.
4. Click **Connect**.
5. Render will automatically parse the `render.yaml` configuration in the root directory.

---

### Step 3: Review the Blueprint Specification
Render will display the plan for creating the 3 services:
- **`lifelink-db`**: Managed PostgreSQL Database.
- **`lifelink-api`**: Python Web Service running FastAPI.
- **`lifelink-web`**: Static Site hosting the compiled React Vite application.

Click **Apply** to begin provisioning.

---

### Step 4: Database Storage & Plan Considerations
> [!NOTE]
> - **Free Tier Plan**: Render's free PostgreSQL tier provides 1 GB of storage and is free for 30 days. After 30 days, Render requires upgrading to a paid database tier or recreating the instance.
> - **Production Starter Plan ($7/month)**: Recommended for permanent healthcare deployments. Includes persistent SSD storage, automated daily backups, and zero downtime maintenance.

---

### Step 5: Automatic Build & Migration Execution
Render will execute the services in dependency order:
1. **`lifelink-db`** spins up and provides a secure internal connection string.
2. **`lifelink-api`** runs:
   ```bash
   pip install --upgrade pip && pip install -r requirements.txt && alembic upgrade head
   ```
   All 11 relational tables and `alembic_version` are automatically applied to the fresh PostgreSQL database.
3. **`lifelink-web`** runs:
   ```bash
   npm ci && npm run build
   ```
   and serves `dist/` with client-side SPA routing (`/* -> /index.html`).

---

### Step 6: Environment Variables & Security Secrets
The Blueprint securely handles all sensitive credentials automatically:

| Environment Variable | Service | Origin / Generation | Description |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | `lifelink-api` | `fromDatabase: lifelink-db` | Internal connection string |
| `SECRET_KEY` | `lifelink-api` | `generateValue: true` | Cryptographically random 256-bit JWT secret |
| `ALGORITHM` | `lifelink-api` | `HS256` | JWT signing algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `lifelink-api` | `1440` | Session lifetime (24 hours) |
| `INITIAL_ADMIN_EMAIL` | `lifelink-api` | `admin@lifelink.com` | Default admin email |
| `INITIAL_ADMIN_PASSWORD` | `lifelink-api` | `generateValue: true` | Auto-generated secure Argon2id password |
| `CORS_ORIGINS` | `lifelink-api` | Configured | Allowed frontend origins |
| `VITE_API_BASE_URL` | `lifelink-web` | `fromService: lifelink-api` | Injected backend host |

---

### Step 7: Bootstrap the Initial Administrator Account

Once the backend is live, you can bootstrap the administrator account using either of two methods:

#### Method A: Using Render Shell (Recommended)
1. In the Render Dashboard, navigate to **`lifelink-api`**.
2. Click on the **Shell** tab.
3. Run the secure interactive CLI tool:
   ```bash
   python3 -m app.cli create-admin --email your_email@domain.com
   ```
4. Enter your secure password when prompted. The account is created with Argon2id cryptographic hashing.

#### Method B: Using Auto-Generated Blueprint Credentials
1. In the Render Dashboard, open **`lifelink-api`** -> **Environment**.
2. Locate the generated value for `INITIAL_ADMIN_PASSWORD`.
3. Open the **Shell** tab and run:
   ```bash
   python3 -m app.cli bootstrap-admin
   ```
4. Sign in at `https://lifelink-web.onrender.com/login` using the Admin tab with `admin@lifelink.com` and the generated password. Immediately update your password.

---

### Step 8: Verify the Live Deployment

1. **Verify Backend Health:**
   Visit: `https://<your-api-url>.onrender.com/health`
   Expected response:
   ```json
   {
     "status": "healthy",
     "database": "healthy",
     "environment": "production"
   }
   ```

2. **Verify Interactive API Documentation:**
   Visit: `https://<your-api-url>.onrender.com/docs`

3. **Verify Frontend Application:**
   Visit: `https://<your-web-url>.onrender.com`
   - Test the Live Emergency Board.
   - Test the Geographic Map view (`/map`).
   - Register a volunteer donor account.
   - Register a hospital account (verifies `PENDING` state).
   - Log in as Admin to verify the hospital.

---

### Step 9: Post-Deployment Custom Domain & CORS (Optional)
If you bind custom domains (e.g. `api.lifelink.org` and `lifelink.org`):
1. In `lifelink-api` settings, add your custom domain to `CORS_ORIGINS`.
2. In `lifelink-web` settings, update `VITE_API_BASE_URL` to point to `https://api.lifelink.org`.
3. Trigger a manual deploy of `lifelink-web` so Vite compiles with the new API endpoint.

---

### Step 10: Update Repository README
Once live, update the top section of `README.md` with your live verified deployment URLs:
- **Web Application:** `https://<your-app>.onrender.com`
- **API Health Check:** `https://<your-api>.onrender.com/health`
