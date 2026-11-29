import pytest
import jwt
import uuid
from datetime import timedelta
from backend.app.config import SECRET_KEY, ALGORITHM, resolve_cors_origins
from backend.app.security.auth import hash_password, verify_password, create_access_token
from backend.app.models.all_models import User, Donor, Hospital, BloodBank, BloodRequest, DonorResponse
from backend.app.cli import create_or_update_admin

def unique_email(prefix="user"):
    return f"{prefix}_{uuid.uuid4().hex[:8]}@lifelink.com"

def unique_license(prefix="LIC"):
    return f"{prefix}-{uuid.uuid4().hex[:6].upper()}"


def test_argon2_hashing_and_verification():
    """Verify Argon2id password hashing is secure, salted, and verifies correctly."""
    plain = "LifeLinkSecret2026!"
    hashed1 = hash_password(plain)
    hashed2 = hash_password(plain)

    # Must start with standard Argon2id signature
    assert hashed1.startswith("$argon2id$")
    assert hashed2.startswith("$argon2id$")

    # Salted: identical passwords produce distinct hashes
    assert hashed1 != hashed2

    # Verification
    assert verify_password(plain, hashed1) is True
    assert verify_password("WrongPassword123!", hashed1) is False
    assert verify_password(plain, hashed2) is True


def test_jwt_token_generation_and_validation():
    """Verify JWT tokens are properly signed with environment secret and decode accurately."""
    payload_data = {"sub": "donor_test@lifelink.com", "role": "donor", "user_id": 99}
    token = create_access_token(payload_data, expires_delta=timedelta(minutes=30))

    assert isinstance(token, str)
    decoded = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    assert decoded["sub"] == "donor_test@lifelink.com"
    assert decoded["role"] == "donor"
    assert decoded["user_id"] == 99
    assert "exp" in decoded


def test_health_check_endpoint(client):
    """Verify /health endpoint returns HTTP 200 with database status."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["database"] == "healthy"


def test_public_registration_blocks_admin_role(client):
    """Verify public registration rejects requests attempting to create an admin account."""
    payload = {
        "email": unique_email("malicious_admin"),
        "password": "Password123!",
        "role": "admin",
        "name": "Attacker"
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 403
    assert "Administrator accounts cannot be registered publicly" in response.json()["detail"]


def test_donor_registration_validation(client, db):
    """Verify donor registration requires mandatory fields and creates database records."""
    # Incomplete request - missing phone and city
    bad_payload = {
        "email": unique_email("bad_donor"),
        "password": "Password123!",
        "role": "donor",
        "name": "Jane Donor",
        "blood_group": "A+"
    }
    bad_resp = client.post("/api/auth/register", json=bad_payload)
    assert bad_resp.status_code == 422

    # Complete valid request
    email = unique_email("valid_donor")
    good_payload = {
        "email": email,
        "password": "Password123!",
        "role": "donor",
        "name": "Jane Donor",
        "blood_group": "A+",
        "age": 28,
        "gender": "Female",
        "phone": "+91-9876543210",
        "city": "Coimbatore",
        "area": "RS Puram"
    }
    resp = client.post("/api/auth/register", json=good_payload)
    assert resp.status_code == 200
    res_data = resp.json()
    assert "access_token" in res_data
    assert res_data["role"] == "donor"

    # Verify user in database
    user = db.query(User).filter(User.email == email).first()
    assert user is not None
    assert user.role == "donor"
    assert user.hashed_password.startswith("$argon2id$")

    donor = db.query(Donor).filter(Donor.user_id == user.id).first()
    assert donor is not None
    assert donor.blood_group == "A+"
    assert donor.city == "Coimbatore"


def test_hospital_registration_defaults_to_pending(client, db):
    """Verify hospital registration sets verification_status to PENDING by default."""
    email = unique_email("city_hosp")
    license_no = unique_license("MED-CBE")
    payload = {
        "email": email,
        "password": "Password123!",
        "role": "hospital",
        "name": "City General Hospital",
        "license_number": license_no,
        "hospital_type": "Private",
        "phone": "+91-422-2345678",
        "city": "Coimbatore",
        "contact_person": "Dr. Ramesh",
        "address": "123 Avinashi Road"
    }
    resp = client.post("/api/auth/register", json=payload)
    assert resp.status_code == 200

    user = db.query(User).filter(User.email == email).first()
    assert user is not None
    hospital = db.query(Hospital).filter(Hospital.user_id == user.id).first()
    assert hospital is not None
    assert hospital.verification_status == "PENDING"


def test_blood_bank_verification_enforcement(client, db):
    """Verify unverified blood banks are forbidden from adding inventory."""
    email = unique_email("bb")
    license_no = unique_license("BB-CBE")
    payload = {
        "email": email,
        "password": "Password123!",
        "role": "blood_bank",
        "name": "LifeCare Blood Center",
        "license_number": license_no,
        "phone": "+91-422-998877",
        "city": "Coimbatore",
        "contact_person": "S. Kumar"
    }
    reg_resp = client.post("/api/auth/register", json=payload)
    assert reg_resp.status_code == 200
    token = reg_resp.json()["access_token"]

    # Attempt to add inventory while PENDING
    headers = {"Authorization": f"Bearer {token}"}
    inv_payload = {
        "blood_group": "O-",
        "units": 5,
        "collection_date": "2026-11-01",
        "expiry_date": "2026-12-05",
        "status": "AVAILABLE"
    }
    inv_resp = client.post("/api/blood-bank/add", json=inv_payload, headers=headers)
    assert inv_resp.status_code == 403
    assert "PENDING verification" in inv_resp.json()["detail"]


def test_hospital_response_ownership_enforcement(client, db):
    """Verify Hospital B cannot accept/modify donor responses for requests belonging to Hospital A."""
    email_a = unique_email("hosp_a")
    email_b = unique_email("hosp_b")
    email_d = unique_email("donor_d")

    # 1. Register Hospital A & verify it in DB
    user_a = User(email=email_a, hashed_password=hash_password("Pass123!"), role="hospital", status="ACTIVE")
    db.add(user_a)
    db.commit()
    hosp_a = Hospital(user_id=user_a.id, hospital_name="Hospital Alpha", license_number=unique_license("HA"), phone="111", city="CBE", verification_status="VERIFIED")
    db.add(hosp_a)

    # 2. Register Hospital B & verify it in DB
    user_b = User(email=email_b, hashed_password=hash_password("Pass123!"), role="hospital", status="ACTIVE")
    db.add(user_b)
    db.commit()
    hosp_b = Hospital(user_id=user_b.id, hospital_name="Hospital Beta", license_number=unique_license("HB"), phone="222", city="CBE", verification_status="VERIFIED")
    db.add(hosp_b)
    db.commit()

    # 3. Create Blood Request for Hospital A
    req_a = BloodRequest(
        hospital_id=hosp_a.id,
        patient_reference="PT-TEST-01",
        blood_group="B+",
        units_required=2,
        priority="CRITICAL",
        required_date="2026-11-10",
        location="CBE",
        contact_dept="ICU",
        status="ACTIVE"
    )
    db.add(req_a)
    db.commit()

    # 4. Create Donor & Response to Request A
    user_d = User(email=email_d, hashed_password=hash_password("Pass123!"), role="donor", status="ACTIVE")
    db.add(user_d)
    db.commit()
    donor = Donor(user_id=user_d.id, name="Donor X", blood_group="B+", phone="333", city="CBE", availability="AVAILABLE")
    db.add(donor)
    db.commit()

    donor_resp = DonorResponse(request_id=req_a.id, donor_id=donor.id, status="INTERESTED")
    db.add(donor_resp)
    db.commit()

    # 5. Login as Hospital B
    token_b = create_access_token({"sub": user_b.email, "role": "hospital", "user_id": user_b.id})
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # 6. Hospital B attempts to update response belonging to Hospital A's request
    update_payload = {"status": "ACCEPTED"}
    action_resp = client.put(f"/api/hospital/responses/{donor_resp.id}/status", json=update_payload, headers=headers_b)

    # Must be 403 Forbidden
    assert action_resp.status_code == 403
    assert "Not authorized to manage responses for this request" in action_resp.json()["detail"]


def test_admin_bootstrap_cli(db):
    """Verify admin CLI correctly provisions administrator account with Argon2."""
    cli_email = unique_email("cli_admin")
    cli_pass = "SuperAdminPassword2026!"

    create_or_update_admin(cli_email, cli_pass)

    admin_user = db.query(User).filter(User.email == cli_email).first()
    assert admin_user is not None
    assert admin_user.role == "admin"
    assert admin_user.status == "ACTIVE"
    assert verify_password(cli_pass, admin_user.hashed_password) is True


def test_atomic_registration_and_validation(client, db):
    """Verify atomic registration transactions and informative validation error messages."""
    # 1. Invalid blood group produces clear 422 error
    bad_bg_email = unique_email("bad_bg")
    bad_bg_resp = client.post("/api/auth/register", json={
        "email": bad_bg_email,
        "password": "Password123!",
        "role": "donor",
        "name": "Invalid BG User",
        "blood_group": "XYZ",
        "phone": "+91-9876543210",
        "city": "Coimbatore"
    })
    assert bad_bg_resp.status_code == 422
    assert "Invalid blood group" in bad_bg_resp.json()["detail"]

    # Verify atomic rollback: no orphaned user record
    orphaned_user = db.query(User).filter(User.email == bad_bg_email).first()
    assert orphaned_user is None

    # 2. Duplicate email rejection produces clear 400 error
    valid_email = unique_email("dup_test")
    valid_payload = {
        "email": valid_email,
        "password": "Password123!",
        "role": "donor",
        "name": "Valid User",
        "blood_group": "O+",
        "phone": "+91-9876543210",
        "city": "Coimbatore"
    }
    first_resp = client.post("/api/auth/register", json=valid_payload)
    assert first_resp.status_code == 200

    # Second registration with identical email
    second_resp = client.post("/api/auth/register", json=valid_payload)
    assert second_resp.status_code == 400
    assert "Email address is already registered" in second_resp.json()["detail"]


def test_cors_preflight_allows_production_origins(client):
    """Verify CORS preflight allows authorized LifeLink origins and strictly rejects unrelated domains."""
    # 1. Authorized LifeLink origins must succeed
    allowed_origins = [
        "https://lifelink-theta-sand.vercel.app",
        "https://lifelink-web.onrender.com",
    ]
    for origin in allowed_origins:
        resp = client.options(
            "/api/auth/register",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            }
        )
        assert resp.status_code == 200, f"Expected 200 for allowed origin {origin}, got {resp.status_code}"
        assert resp.headers.get("access-control-allow-origin") == origin
        assert resp.headers.get("access-control-allow-credentials") == "true"

    # 2. Unrelated Vercel, Render, and external origins must be rejected
    rejected_origins = [
        "https://unrelated-project.vercel.app",
        "https://attacker-app.vercel.app",
        "https://unrelated-service.onrender.com",
        "https://malicious-site.com",
    ]
    for origin in rejected_origins:
        resp = client.options(
            "/api/auth/register",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            }
        )
        assert resp.status_code == 400, f"Expected 400 rejection for unauthorized origin {origin}, got {resp.status_code}"
        assert "Disallowed CORS origin" in resp.text


def test_cors_environment_resolution():
    """Verify localhost origins are strictly excluded in production and allowed in development."""
    raw = "https://lifelink-theta-sand.vercel.app,https://lifelink-web.onrender.com,http://localhost:3000,http://127.0.0.1:5173"

    # Production resolution
    prod_origins = resolve_cors_origins("production", raw, frontend_url="https://lifelink-theta-sand.vercel.app")
    assert "https://lifelink-theta-sand.vercel.app" in prod_origins
    assert "https://lifelink-web.onrender.com" in prod_origins
    assert not any("localhost" in o for o in prod_origins), f"Found localhost in prod origins: {prod_origins}"
    assert not any("127.0.0.1" in o for o in prod_origins), f"Found 127.0.0.1 in prod origins: {prod_origins}"

    # Development resolution
    dev_origins = resolve_cors_origins("development", raw, frontend_url="http://localhost:3000")
    assert "http://localhost:3000" in dev_origins
    assert "http://127.0.0.1:5173" in dev_origins
    assert "https://lifelink-theta-sand.vercel.app" in dev_origins


def test_duplicate_api_prefix_normalization(client):
    """Verify backend gracefully normalizes /api/api paths from misconfigured clients."""
    resp = client.post(
        "/api/api/auth/login",
        json={"email": "nonexistent@lifelink.com", "password": "WrongPassword123!", "role": "donor"}
    )
    # Must reach auth handler and return 401 Unauthorized, NOT 404 Not Found
    assert resp.status_code == 401
    assert "Invalid email address or password" in resp.json()["detail"]



