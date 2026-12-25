# LifeLink — Blood Donor, Hospital & Blood Bank Coordination Platform

A full-stack web platform connecting volunteer blood donors, verified hospitals, blood banks, and administrators to coordinate blood requests, donor matching, and component inventory.

**Links:** [Live Demo](https://lifelink-theta-sand.vercel.app) · [Source Code](https://github.com/hemu1196/LifeLink)

---

## Overview

Emergency blood coordination between hospitals, blood banks, and volunteer donors is frequently handled through ad-hoc phone calls and messaging groups. LifeLink centralizes the workflow into four role-based portals backed by FastAPI and PostgreSQL 16. Hospitals and blood banks register in a `PENDING` state until verified by an administrator, compatible donors can respond to anonymized emergency requests, and inventory reservations track component expiry and fulfillment across a relational audit log.

## Core Features

**Implemented**
- **Four role-based portals:** Volunteer Donor, Hospital, Blood Bank, and System Admin.
- **Anonymized public emergency board** with interactive **Leaflet** map discovery and filtering.
- **Blood component compatibility & eligibility engine:** checks cellular/plasma rules and donation recovery intervals (Whole Blood: 90 days, Platelets: 7 days, Plasma: 28 days, PRBC: 112 days).
- **Inventory & reservation lifecycle:** tracks `WHOLE_BLOOD`, `RED_BLOOD_CELLS`, `PLATELETS`, and `PLASMA` stock with `ACTIVE`, `FULFILLED`, and `RELEASED` reservations.
- **Organization verification & audit logging:** hospitals and blood banks require admin approval; critical state changes write audit log records.
- **Security controls:** Argon2id password hashing, HS256 JWT RBAC, blocked public admin registration (HTTP 403), restricted production CORS origins, and authentication rate limiting.
- **Render deployment blueprint** (`render.yaml`) and `DEPLOYMENT.md`.

**Planned**
- GitHub Actions workflow running `pytest` and frontend Vite builds on every pull request.
- Real-time push/WebSocket notifications for critical nearby donor alerts.
- Removal or archival of the older `legacy_streamlit/` prototype directory once no longer needed for reference.

## Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 18, Vite, Axios, Leaflet | Role-based SPA, maps, protected routing |
| Backend | FastAPI, Pydantic v2, Uvicorn | REST API, validation, rate limiting, CORS |
| Database | PostgreSQL 16, SQLAlchemy 2.0, Alembic | Relational schema (11 tables) and migrations |
| Security | Argon2id, HS256 JWT | Password hashing and RBAC |
| Testing | pytest, Playwright | Security, business logic, and E2E lifecycle tests |
| Deployment | Render Blueprint (`render.yaml`), Vercel | API/DB hosting and frontend static deployment |

## System Architecture

```mermaid
flowchart TD
    Browser["Web Client (React 18 + Vite + Leaflet)"] -->|"HTTPS / JSON + JWT"| API["FastAPI Backend"]
    subgraph Services["Backend Modules"]
        Auth["Argon2id + JWT RBAC"]
        Match["Compatibility & Eligibility Engine"]
        Inv["Inventory Reservation Service"]
        Audit["Audit Logger"]
    end
    API --> Services
    Services -->|"SQLAlchemy 2.0"| DB[("PostgreSQL 16 (11 Tables + Alembic)")]
```

## Screenshot

![LifeLink live web platform](docs/screenshots/lifelink-live.png)
*Live frontend on Vercel (`lifelink-theta-sand.vercel.app`). Additional recommended captures: Donor emergency board with Leaflet map, Hospital request modal, and Admin verification desk.*

## Getting Started

### Prerequisites
- Python 3.11+
- Node.js 18+ and npm
- PostgreSQL 16+

### 1. Database & Backend
```bash
git clone https://github.com/hemu1196/LifeLink.git
cd LifeLink

createdb -h localhost -p 5432 -U postgres lifelink

cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
# Edit .env with your local PostgreSQL URL and a strong JWT secret.

python3 -m alembic upgrade head
PYTHONPATH=.. python3 -m backend.app.cli bootstrap-admin
PYTHONPATH=.. uvicorn backend.app.main:app --reload --port 8000
```
- Swagger API docs: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/health`

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

## Testing

The backend test suite in `backend/tests/` contains **20 `def test_` functions** across 3 test modules covering security, business logic, CORS, duplicate `/api` prefix normalization, and an 18-step lifecycle, plus a browser Playwright suite in `tests/test_browser_e2e.py`:
- `backend/tests/test_phase1_security.py`
- `backend/tests/test_phase2_business_logic.py`
- `backend/tests/test_e2e_full_lifecycle.py`
- `tests/test_browser_e2e.py` (Playwright)

Run locally with your backend virtualenv active:
```bash
PYTHONPATH=. python3 -m pytest backend/tests -v
```
Frontend build check:
```bash
cd frontend && npm run build
```
*Note: GitHub Actions CI (`.github/workflows/ci.yml`) runs backend pytest against a PostgreSQL 16 service container and verifies the Vite frontend build.*

## Limitations

- `legacy_streamlit/` retains an earlier deprecated Streamlit prototype alongside the active React + FastAPI app.
- Hosted free-tier backend services may spin down on idle periods.

## Author

**Hemachandra Pinjala** ([@hemu1196](https://github.com/hemu1196))

## License

No license file is currently included in this repository. All rights remain reserved by the author unless a license is explicitly added.
