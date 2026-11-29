# 🩸 LIFELINK
### Smart Blood Donor, Hospital & Emergency Blood Management System
**Enterprise Full-Stack Architecture — React (Vite) • FastAPI • PostgreSQL 16 • SQLAlchemy 2.0 • Alembic**

[![Python Version](https://img.shields.io/badge/python-3.11%20%7C%203.12%20%7C%203.13-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688.svg?logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18.2+-61DAFB.svg?logo=react)](https://react.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791.svg?logo=postgresql)](https://www.postgresql.org/)
[![Security: Argon2id](https://img.shields.io/badge/Password%20Hashing-Argon2id-critical.svg)](https://www.rfc-editor.org/rfc/rfc9106)
[![Tests: Pytest](https://img.shields.io/badge/Tests-16%20Passed%20(100%25)-success.svg)](https://docs.pytest.org/)

---

## 📌 Executive Summary

**LifeLink** is a mission-critical emergency blood coordination ecosystem designed to eliminate fatal delays in emergency transfusions. Verified hospitals publish immediate blood requirements with patient reference anonymization to the **LifeLink Emergency Board**. Compatible and eligible donors receive real-time notifications and can respond with one click (**"❤️ I Can Donate"**). Blood banks manage biological component inventories (Whole Blood, PRBC, Platelets, Plasma) with automated reservation holding and lifespan tracking.

---

## 🏗️ System Architecture

```
                                  [ Web Clients / Browsers ]
                                              │
                                              ▼ (HTTPS / JSON)
                                [ React 18 + Vite Frontend SPA ]
                                              │
                      ┌───────────────────────┴───────────────────────┐
                      ▼                                               ▼
         [ Public Live Board ]                            [ Role-Based Portals ]
     (Anonymized Requests, Smart Filters)         (Donor, Hospital, Blood Bank, Admin)
                      │                                               │
                      └───────────────────────┬───────────────────────┘
                                              │
                                              ▼ (JWT Bearer Token / REST API)
                                    [ FastAPI Backend ]
                       ┌──────────────────────┴──────────────────────┐
                       │  • Argon2id Password Security               │
                       │  • Role-Based Access Control (RBAC)         │
                       │  • Component Matching & Compatibility Engine│
                       │  • Inventory Reservation with TTL           │
                       │  • Immutable Regulatory Audit Logger        │
                       └──────────────────────┬──────────────────────┘
                                              │
                                              ▼ (SQLAlchemy 2.0 ORM / Connection Pool)
                                    [ PostgreSQL 16 Database ]
                             (11 Relational Tables + Alembic Migrations)
```

---

## 👥 Core User Roles & Workflows

### 1. 👤 Volunteer Donors
- Register securely with contact details, location, and blood group.
- View real-time **Compatible Emergency Requests** matching biological donation rules.
- Check interval eligibility (Whole Blood: 90 days, Platelets: 7 days, Plasma: 28 days, PRBC: 112 days).
- Respond **"❤️ I Can Donate"** to active emergency requests.
- Track fulfilled donation history and receive recognition.

### 2. 🏥 Verified Hospitals
- Register with hospital accreditation & license number (created in `PENDING` status).
- Receive official approval through the **Administrative Licensing Desk**.
- Publish urgent blood requirements with priority (`CRITICAL`, `URGENT`, `NORMAL`).
- Review volunteer donor responses in real-time (`Accept`, `Contacted`, `Complete`, `Decline`).
- Complete donations: automatically logs donation records, increments fulfilled units, and updates donor recovery dates.

### 3. 🩸 Blood Banks
- Manage inventories of biological blood components (`WHOLE_BLOOD`, `RED_BLOOD_CELLS`, `PLATELETS`, `PLASMA`).
- Automated expiry date calculations based on component standards.
- Reserve units for emergency requests with lifecycle tracking (`ACTIVE`, `FULFILLED`, `RELEASED`).

### 4. 🛡️ System Administrators
- Oversee global telemetry and system KPIs.
- Verify or reject hospital and blood bank operating licenses.
- Inspect immutable regulatory **Audit Logs** tracking all emergency actions and inventory adjustments.
- Initial admin account securely bootstrapped via CLI (Argon2id).

---

## 🔒 Security Architecture

1. **Argon2id Hashing:** High-memory, time-cost salted password hashing (`PasswordHasher(time_cost=2, memory_cost=65536, parallelism=2)`), completely eliminating insecure SHA-256 salts.
2. **JWT Authentication:** Strict secret key signing with expiration enforcement (`HS256`).
3. **Role-Based Access Control (RBAC):** Backend route guards (`require_roles`) and frontend `<ProtectedRoute>`. Public admin registration is strictly forbidden (HTTP 403).
4. **CORS Restrictions:** Restricts requests strictly to authorized frontend origins.
5. **Patient Privacy:** Patient identifying information is anonymized using unique reference codes (e.g., `PT1025`).
6. **Regulatory Audit Trail:** Every critical state change (verification, request creation, donation completion, inventory reservation) generates an immutable timestamped log.

---

## 📁 Repository Structure

```
LifeLink/
│
├── frontend/                     # React (Vite) Single Page Application
│   ├── src/
│   │   ├── components/           # Navbar, Sidebar, EmergencyCard, ProtectedRoute, LoadingSpinner
│   │   ├── pages/
│   │   │   ├── Donor/            # Donor Dashboard, Profile, Eligibility, Responses, History
│   │   │   ├── Hospital/         # Hospital Dashboard, Create Request, Manage Requests, Responses
│   │   │   ├── BloodBank/        # Stock Overview, Add Stock, Inventory & Reservation Manager
│   │   │   └── Admin/            # Admin Overview, Organization Verification & Audit Desk
│   │   ├── services/
│   │   │   └── api.js            # Axios client with JWT interceptor & route bindings
│   │   ├── context/
│   │   │   └── AuthContext.jsx   # Authentication context & session persistence
│   │   ├── App.jsx               # Protected routing hierarchy
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── backend/                      # FastAPI Python REST Backend
│   ├── app/
│   │   ├── main.py               # FastAPI app, CORS middleware, router registrations
│   │   ├── config.py             # Centralized environment variable loader
│   │   ├── database.py           # SQLAlchemy PostgreSQL pooled engine (pool_size=10)
│   │   ├── cli.py                # Admin bootstrap CLI (create-admin / bootstrap-admin)
│   │   ├── models/               # 11 Relational SQLAlchemy models (all_models.py)
│   │   ├── schemas/              # Pydantic v2 validation models with ConfigDict
│   │   ├── routers/              # Auth, Board, Donor, Hospital, BloodBank, Admin, Matching, Analytics
│   │   ├── services/
│   │   │   ├── compatibility.py  # Cellular & Plasma blood compatibility matrices
│   │   │   ├── eligibility.py    # Component interval calculator
│   │   │   ├── matching.py       # Multi-factor smart matching engine
│   │   │   └── audit.py          # Regulatory audit logging service
│   │   └── security/             # Argon2 password hashing & JWT token services
│   ├── alembic/                  # Database migration configuration & versions
│   ├── tests/                    # Automated Pytest test suite (15 passed)
│   ├── requirements.txt
│   └── .env.example
│
├── render.yaml                   # Production deployment blueprint for Render
└── README.md
```

---

## 🚀 Local Development Setup

### Prerequisites
- Python 3.11+
- Node.js 18+ and npm
- PostgreSQL 16+

### 1. Database Setup
```bash
# Create local database
createdb -h localhost -p 5432 -U postgres lifelink
```

### 2. Backend Setup
```bash
cd backend

# Create and activate virtualenv
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy environment configuration
cp .env.example .env
# Edit .env with your local PostgreSQL credentials

# Execute Alembic migrations
python3 -m alembic upgrade head

# Bootstrap the initial administrator account
PYTHONPATH=.. python3 -m backend.app.cli bootstrap-admin

# Start FastAPI server
PYTHONPATH=.. uvicorn backend.app.main:app --reload --port 8000
```
- Interactive Swagger API Documentation: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health`

### 3. Frontend Setup
```bash
cd frontend

# Install dependencies
npm install

# Start Vite development server
npm run dev
```
- Web Application: `http://localhost:5173`

---

## 🧪 Automated Testing & Verification

Run the full automated test suite covering security, authentication, component compatibility, inventory reservations, and audit logging:

```bash
cd LifeLink
PYTHONPATH=. python3 -m pytest backend/tests -v
```

**Verification Results:**
```text
backend/tests/test_e2e_full_lifecycle.py::test_complete_18_step_lifecycle PASSED
backend/tests/test_phase1_security.py::test_argon2_hashing_and_verification PASSED
backend/tests/test_phase1_security.py::test_jwt_token_generation_and_validation PASSED
backend/tests/test_phase1_security.py::test_health_check_endpoint PASSED
backend/tests/test_phase1_security.py::test_public_registration_blocks_admin_role PASSED
backend/tests/test_phase1_security.py::test_donor_registration_validation PASSED
backend/tests/test_phase1_security.py::test_hospital_registration_defaults_to_pending PASSED
backend/tests/test_phase1_security.py::test_blood_bank_verification_enforcement PASSED
backend/tests/test_phase1_security.py::test_hospital_response_ownership_enforcement PASSED
backend/tests/test_phase1_security.py::test_admin_bootstrap_cli PASSED
backend/tests/test_phase2_business_logic.py::test_component_compatibility_rules PASSED
backend/tests/test_phase2_business_logic.py::test_component_eligibility_intervals PASSED
backend/tests/test_phase2_business_logic.py::test_organization_verification_workflow PASSED
backend/tests/test_phase2_business_logic.py::test_inventory_reservation_workflow PASSED
backend/tests/test_phase2_business_logic.py::test_donor_respond_and_donation_completion PASSED
backend/tests/test_phase2_business_logic.py::test_audit_logs_recorded_and_retrievable PASSED

======================== 16 passed in 1.13s (100%) ========================
```

Verify frontend build:
```bash
cd frontend
npm run build
```

---

## 🌐 Production Deployment (Render)

The project includes an Infrastructure-as-Code `render.yaml` configuration:

1. Connect your repository (`https://github.com/hemu1196/LifeLink`) in Render.
2. Select **Blueprints** and choose `render.yaml`.
3. Render automatically provisions:
   - **`lifelink-db`**: Managed PostgreSQL database.
   - **`lifelink-api`**: FastAPI Web Service with automatic migrations and health checks.
   - **`lifelink-web`**: React Static Site with SPA client routing.

---

## 📄 License
MIT License. LifeLink Emergency Blood Management System.
