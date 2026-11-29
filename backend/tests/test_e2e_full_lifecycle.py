import pytest
import uuid
from backend.app.models.all_models import User, Donor, Hospital, BloodBank, BloodRequest, DonorResponse, Donation, BloodInventory, AuditLog
from backend.app.cli import create_or_update_admin
from backend.app.security.auth import verify_password

def uid(prefix="e2e"):
    return f"{prefix}_{uuid.uuid4().hex[:8]}"

def test_complete_18_step_lifecycle(client, db):
    """
    Comprehensive End-to-End Integration Verification:
    Tests the complete 18-step lifecycle across all actors (Admin, Hospital, Blood Bank, Donor)
    and validates regulatory barriers, state transitions, security, and analytics.
    """
    # -------------------------------------------------------------------------
    # STEP 1: Admin Bootstrap via CLI with Argon2id credentials
    # -------------------------------------------------------------------------
    admin_email = f"{uid('admin')}@lifelink.org"
    admin_pass = "SecureAdminPass2026!"
    create_or_update_admin(admin_email, admin_pass)

    admin_record = db.query(User).filter(User.email == admin_email).first()
    assert admin_record is not None
    assert admin_record.role == "admin"
    assert verify_password(admin_pass, admin_record.hashed_password) is True

    # -------------------------------------------------------------------------
    # STEP 2: Admin Login & JWT Token generation
    # -------------------------------------------------------------------------
    admin_login_resp = client.post("/api/auth/login", json={
        "email": admin_email,
        "password": admin_pass,
        "role": "admin"
    })
    assert admin_login_resp.status_code == 200
    admin_token = admin_login_resp.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # -------------------------------------------------------------------------
    # STEP 3: Hospital Public Registration (Must default to PENDING)
    # -------------------------------------------------------------------------
    hosp_email = f"{uid('hospital')}@generalmed.org"
    hosp_pass = "HospitalPass2026!"
    hosp_lic = f"HOSP-LIC-{uuid.uuid4().hex[:6].upper()}"
    hosp_reg_payload = {
        "email": hosp_email,
        "password": hosp_pass,
        "role": "hospital",
        "name": "Metropolitan General Hospital",
        "license_number": hosp_lic,
        "hospital_type": "Private Multi-Specialty",
        "address": "456 Healthcare Blvd",
        "city": "Coimbatore",
        "contact_person": "Dr. Sarah Adams",
        "phone": "+91-9876543201",
        "emergency_phone": "+91-9876543202"
    }
    hosp_reg_resp = client.post("/api/auth/register", json=hosp_reg_payload)
    assert hosp_reg_resp.status_code == 200

    # Verify hospital defaults to PENDING in DB
    hosp_user = db.query(User).filter(User.email == hosp_email).first()
    assert hosp_user is not None
    hospital_profile = db.query(Hospital).filter(Hospital.user_id == hosp_user.id).first()
    assert hospital_profile is not None
    assert hospital_profile.verification_status == "PENDING"

    # Authenticate as the hospital
    hosp_login_resp = client.post("/api/auth/login", json={"email": hosp_email, "password": hosp_pass, "role": "hospital"})
    hosp_token = hosp_login_resp.json()["access_token"]
    hosp_headers = {"Authorization": f"Bearer {hosp_token}"}

    # -------------------------------------------------------------------------
    # STEP 4: Hospital attempts to publish emergency request while PENDING (Rejected 403)
    # -------------------------------------------------------------------------
    req_payload = {
        "patient_reference": f"PT-{uuid.uuid4().hex[:4].upper()}",
        "blood_group": "O-",
        "component_type": "WHOLE_BLOOD",
        "units_required": 2,
        "priority": "CRITICAL",
        "required_date": "2026-12-15",
        "location": "ICU Ward 3",
        "contact_dept": "Emergency Trauma",
        "notes": "Severe blood loss in motor vehicle trauma."
    }
    unverified_req_resp = client.post("/api/hospital/requests", json=req_payload, headers=hosp_headers)
    assert unverified_req_resp.status_code == 403
    assert "PENDING" in unverified_req_resp.json()["detail"]

    # -------------------------------------------------------------------------
    # STEP 5: Admin retrieves pending organizations list
    # -------------------------------------------------------------------------
    pending_list_resp = client.get("/api/admin/hospitals", headers=admin_headers)
    assert pending_list_resp.status_code == 200
    pending_hospitals = [h for h in pending_list_resp.json() if h["id"] == hospital_profile.id]
    assert len(pending_hospitals) == 1
    assert pending_hospitals[0]["verification_status"] == "PENDING"

    # -------------------------------------------------------------------------
    # STEP 6: Admin verifies the hospital (status=VERIFIED)
    # -------------------------------------------------------------------------
    verify_hosp_resp = client.put(
        f"/api/admin/hospitals/{hospital_profile.id}/verify?status_str=VERIFIED",
        headers=admin_headers
    )
    assert verify_hosp_resp.status_code == 200
    db.refresh(hospital_profile)
    assert hospital_profile.verification_status == "VERIFIED"

    # -------------------------------------------------------------------------
    # STEP 7: Blood Bank Public Registration (Must default to PENDING)
    # -------------------------------------------------------------------------
    bb_email = f"{uid('bb')}@citybloodbank.org"
    bb_pass = "BloodBankPass2026!"
    bb_lic = f"BB-LIC-{uuid.uuid4().hex[:6].upper()}"
    bb_reg_payload = {
        "email": bb_email,
        "password": bb_pass,
        "role": "blood_bank",
        "name": "Apex Regional Blood Bank",
        "license_number": bb_lic,
        "category": "Charitable",
        "address": "120 Red Cross Road",
        "city": "Coimbatore",
        "phone": "+91-9876543301"
    }
    bb_reg_resp = client.post("/api/auth/register", json=bb_reg_payload)
    assert bb_reg_resp.status_code == 200

    bb_user = db.query(User).filter(User.email == bb_email).first()
    bb_profile = db.query(BloodBank).filter(BloodBank.user_id == bb_user.id).first()
    assert bb_profile.verification_status == "PENDING"

    bb_login_resp = client.post("/api/auth/login", json={"email": bb_email, "password": bb_pass, "role": "blood_bank"})
    bb_token = bb_login_resp.json()["access_token"]
    bb_headers = {"Authorization": f"Bearer {bb_token}"}

    # -------------------------------------------------------------------------
    # STEP 8: Blood Bank attempts to add stock while PENDING (Rejected 403)
    # -------------------------------------------------------------------------
    unverified_stock_resp = client.post("/api/blood-bank/add", json={
        "blood_group": "O-",
        "component_type": "WHOLE_BLOOD",
        "units": 5,
        "collection_date": "2026-11-29",
        "expiry_date": "2026-12-30"
    }, headers=bb_headers)
    assert unverified_stock_resp.status_code == 403
    assert "PENDING" in unverified_stock_resp.json()["detail"]

    # -------------------------------------------------------------------------
    # STEP 9: Admin verifies the Blood Bank (status=VERIFIED)
    # -------------------------------------------------------------------------
    verify_bb_resp = client.put(
        f"/api/admin/blood-banks/{bb_profile.id}/verify?status_str=VERIFIED",
        headers=admin_headers
    )
    assert verify_bb_resp.status_code == 200
    db.refresh(bb_profile)
    assert bb_profile.verification_status == "VERIFIED"

    # -------------------------------------------------------------------------
    # STEP 10: Verified Blood Bank adds 5 units of O- Whole Blood to inventory
    # -------------------------------------------------------------------------
    add_stock_resp = client.post("/api/blood-bank/add", json={
        "blood_group": "O-",
        "component_type": "WHOLE_BLOOD",
        "units": 5,
        "collection_date": "2026-11-29",
        "expiry_date": "2026-12-30"
    }, headers=bb_headers)
    assert add_stock_resp.status_code == 200
    assert add_stock_resp.json()["units"] == 5

    # -------------------------------------------------------------------------
    # STEP 11: Verified Hospital publishes CRITICAL emergency request
    # -------------------------------------------------------------------------
    create_req_resp = client.post("/api/hospital/requests", json=req_payload, headers=hosp_headers)
    assert create_req_resp.status_code == 200
    created_request = create_req_resp.json()
    request_id = created_request["id"]
    assert created_request["patient_reference"] == req_payload["patient_reference"]
    assert created_request["status"] == "ACTIVE"

    # -------------------------------------------------------------------------
    # STEP 12: Public Emergency Board displays request with anonymized reference ID
    # -------------------------------------------------------------------------
    board_resp = client.get("/api/emergency-board")
    assert board_resp.status_code == 200
    board_data = board_resp.json()
    matched_req = next((r for r in board_data if r["id"] == request_id), None)
    assert matched_req is not None
    assert matched_req["patient_reference"] == req_payload["patient_reference"]
    assert matched_req["priority"] == "CRITICAL"
    assert matched_req["hospital_name"] == "Metropolitan General Hospital"
    # Anonymity verification: patient name is never in the public payload
    assert "patient_name" not in matched_req

    # -------------------------------------------------------------------------
    # STEP 13: Emergency Map Markers endpoint includes request & organizations
    # -------------------------------------------------------------------------
    map_resp = client.get("/api/emergency-board/map-markers")
    assert map_resp.status_code == 200
    markers = map_resp.json()
    # Verify request marker exists
    req_marker = next((m for m in markers if m["id"] == f"req_{request_id}"), None)
    assert req_marker is not None
    assert req_marker["type"] == "REQUEST"
    assert req_marker["priority"] == "CRITICAL"
    assert "lat" in req_marker and "lng" in req_marker

    # -------------------------------------------------------------------------
    # STEP 14: Donor Public Registration (blood group O-)
    # -------------------------------------------------------------------------
    donor_email = f"{uid('donor')}@lifelink.org"
    donor_pass = "DonorPass2026!"
    donor_name = f"Alex Mercer {uuid.uuid4().hex[:4]}"
    donor_reg_payload = {
        "email": donor_email,
        "password": donor_pass,
        "role": "donor",
        "name": donor_name,
        "blood_group": "O-",
        "age": 30,
        "gender": "Male",
        "phone": "+91-9876543401",
        "city": "Coimbatore",
        "area": "Gandhipuram",
        "availability": "AVAILABLE"
    }
    donor_reg_resp = client.post("/api/auth/register", json=donor_reg_payload)
    assert donor_reg_resp.status_code == 200

    donor_login_resp = client.post("/api/auth/login", json={"email": donor_email, "password": donor_pass, "role": "donor"})
    donor_token = donor_login_resp.json()["access_token"]
    donor_headers = {"Authorization": f"Bearer {donor_token}"}

    # -------------------------------------------------------------------------
    # STEP 15: Donor retrieves compatible emergency requests
    # -------------------------------------------------------------------------
    compat_resp = client.get("/api/donor/compatible-requests", headers=donor_headers)
    assert compat_resp.status_code == 200
    compat_requests = compat_resp.json()
    assert any(r["id"] == request_id for r in compat_requests)

    # -------------------------------------------------------------------------
    # STEP 16: Donor responds "I Can Donate"
    # -------------------------------------------------------------------------
    respond_resp = client.post(f"/api/donor/respond/{request_id}", headers=donor_headers)
    assert respond_resp.status_code == 200
    response_data = respond_resp.json()
    response_id = response_data["response_id"]
    assert response_id is not None

    # Duplicate response prevention check
    dup_resp = client.post(f"/api/donor/respond/{request_id}", headers=donor_headers)
    assert dup_resp.status_code == 400
    assert "already submitted a response" in dup_resp.json()["detail"]

    # -------------------------------------------------------------------------
    # STEP 17: Hospital manages response lifecycle: ACCEPTED -> COMPLETED
    # -------------------------------------------------------------------------
    # Hospital reviews incoming donor responses
    hosp_responses_resp = client.get("/api/hospital/responses", headers=hosp_headers)
    assert hosp_responses_resp.status_code == 200
    h_resp_list = [r for r in hosp_responses_resp.json() if r["id"] == response_id]
    assert len(h_resp_list) == 1
    assert h_resp_list[0]["donor_name"] == donor_name

    # Hospital accepts the donor response
    accept_resp = client.put(
        f"/api/hospital/responses/{response_id}/status",
        json={"status": "ACCEPTED"},
        headers=hosp_headers
    )
    assert accept_resp.status_code == 200

    # Hospital marks donation as COMPLETED upon successful blood collection
    complete_resp = client.put(
        f"/api/hospital/responses/{response_id}/status",
        json={"status": "COMPLETED"},
        headers=hosp_headers
    )
    assert complete_resp.status_code == 200

    # -------------------------------------------------------------------------
    # STEP 18: System records verified donation & telemetry metrics update
    # -------------------------------------------------------------------------
    # Verify donation record created
    donor_user = db.query(User).filter(User.email == donor_email).first()
    assert donor_user is not None
    donor_profile = db.query(Donor).filter(Donor.user_id == donor_user.id).first()
    assert donor_profile is not None
    assert donor_profile.last_donation is not None

    donations = db.query(Donation).filter(Donation.donor_id == donor_profile.id).all()
    assert len(donations) >= 1
    assert donations[0].hospital_id == hospital_profile.id

    # Verify donor history endpoint reflects donation
    donor_history_resp = client.get("/api/donor/donations", headers=donor_headers)
    assert donor_history_resp.status_code == 200
    assert len(donor_history_resp.json()) >= 1
    assert donor_history_resp.json()[0]["units"] == 1

    # Verify analytics telemetry reflects completed donation
    analytics_resp = client.get("/api/analytics/summary")
    assert analytics_resp.status_code == 200
    analytics_data = analytics_resp.json()
    assert analytics_data["kpis"]["total_donations"] >= 1
    assert analytics_data["kpis"]["active_requests"] >= 1

    # Verify audit logs captured key events
    admin_logs_resp = client.get("/api/admin/audit-logs", headers=admin_headers)
    assert admin_logs_resp.status_code == 200
    actions = [log["action"] for log in admin_logs_resp.json()]
    assert "HOSPITAL_VERIFIED" in actions
    assert "BLOOD_BANK_VERIFIED" in actions
    assert "DONOR_RESPOND" in actions
