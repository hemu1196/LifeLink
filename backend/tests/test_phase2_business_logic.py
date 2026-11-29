import pytest
import uuid
from backend.app.models.all_models import User, Donor, Hospital, BloodBank, BloodRequest, DonorResponse, BloodInventory, BloodReservation, AuditLog
from backend.app.security.auth import hash_password, create_access_token
from backend.app.services.compatibility import is_blood_compatible
from backend.app.services.eligibility import get_donor_eligibility
from backend.app.services.matching import calculate_donor_match_score

def uid(prefix="test"):
    return f"{prefix}_{uuid.uuid4().hex[:6]}"

def test_component_compatibility_rules():
    """Verify cellular vs plasma compatibility rules."""
    # Cellular: O- can donate to all, AB+ can receive from all
    assert is_blood_compatible("O-", "AB+", component_type="WHOLE_BLOOD") is True
    assert is_blood_compatible("AB+", "O-", component_type="WHOLE_BLOOD") is False
    assert is_blood_compatible("O+", "O-", component_type="WHOLE_BLOOD") is False

    # Plasma: AB is universal donor, O is universal recipient
    assert is_blood_compatible("AB+", "O-", component_type="PLASMA") is True
    assert is_blood_compatible("AB-", "A+", component_type="PLASMA") is True
    assert is_blood_compatible("O-", "AB+", component_type="PLASMA") is False


def test_component_eligibility_intervals():
    """Verify different component types have accurate recovery intervals."""
    # Platelets: 7 days
    res_platelets = get_donor_eligibility("2026-11-20", component_type="PLATELETS")
    assert res_platelets["min_interval_days"] == 7

    # Plasma: 28 days
    res_plasma = get_donor_eligibility("2026-11-20", component_type="PLASMA")
    assert res_plasma["min_interval_days"] == 28

    # Whole blood: 90 days
    res_whole = get_donor_eligibility("2026-11-20", component_type="WHOLE_BLOOD")
    assert res_whole["min_interval_days"] == 90


def test_organization_verification_workflow(client, db):
    """Verify admin verification flow for hospitals and blood banks."""
    # 1. Create admin user
    admin_user = User(email=f"{uid('admin')}@lifelink.com", hashed_password=hash_password("Pass123!"), role="admin", status="ACTIVE")
    db.add(admin_user)
    db.commit()
    admin_token = create_access_token({"sub": admin_user.email, "role": "admin", "user_id": admin_user.id})
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # 2. Register Hospital (defaults to PENDING)
    hosp_user = User(email=f"{uid('hosp')}@lifelink.com", hashed_password=hash_password("Pass123!"), role="hospital", status="ACTIVE")
    db.add(hosp_user)
    db.commit()
    hospital = Hospital(user_id=hosp_user.id, hospital_name="Mercy Hospital", license_number=uid("LIC"), phone="123", city="Coimbatore", verification_status="PENDING")
    db.add(hospital)
    db.commit()

    hosp_token = create_access_token({"sub": hosp_user.email, "role": "hospital", "user_id": hosp_user.id})
    hosp_headers = {"Authorization": f"Bearer {hosp_token}"}

    # Hospital cannot create request while PENDING
    req_payload = {
        "patient_reference": uid("PT"),
        "blood_group": "A+",
        "component_type": "WHOLE_BLOOD",
        "units_required": 2,
        "priority": "CRITICAL",
        "required_date": "2026-12-01",
        "location": "RS Puram",
        "contact_dept": "Emergency"
    }
    fail_resp = client.post("/api/hospital/requests", json=req_payload, headers=hosp_headers)
    assert fail_resp.status_code == 403
    assert "PENDING" in fail_resp.json()["detail"]

    # Admin verifies hospital
    verify_resp = client.put(f"/api/admin/hospitals/{hospital.id}/verify?status_str=VERIFIED", headers=admin_headers)
    assert verify_resp.status_code == 200

    # Hospital can now publish request
    success_resp = client.post("/api/hospital/requests", json=req_payload, headers=hosp_headers)
    assert success_resp.status_code == 200
    assert success_resp.json()["patient_reference"] == req_payload["patient_reference"]


def test_inventory_reservation_workflow(client, db):
    """Verify blood bank inventory reservation, release, and fulfillment lifecycle."""
    # 1. Create verified blood bank
    bb_user = User(email=f"{uid('bb')}@lifelink.com", hashed_password=hash_password("Pass123!"), role="blood_bank", status="ACTIVE")
    db.add(bb_user)
    db.commit()
    bb = BloodBank(user_id=bb_user.id, name="City Central Blood Bank", license_number=uid("BB"), phone="456", city="Coimbatore", verification_status="VERIFIED")
    db.add(bb)
    db.commit()

    bb_token = create_access_token({"sub": bb_user.email, "role": "blood_bank", "user_id": bb_user.id})
    bb_headers = {"Authorization": f"Bearer {bb_token}"}

    # 2. Add 10 units of O+ Whole Blood
    add_resp = client.post("/api/blood-bank/add", json={
        "blood_group": "O+",
        "component_type": "WHOLE_BLOOD",
        "units": 10,
        "collection_date": "2026-11-20",
        "expiry_date": "2026-12-25"
    }, headers=bb_headers)
    assert add_resp.status_code == 200
    inv_id = add_resp.json()["id"]

    # 3. Reserve 4 units
    reserve_resp = client.post("/api/blood-bank/reserve", json={
        "inventory_id": inv_id,
        "units": 4,
        "notes": "Emergency surgery reservation"
    }, headers=bb_headers)
    assert reserve_resp.status_code == 200
    res_data = reserve_resp.json()
    reservation_id = res_data["id"]
    assert res_data["status"] == "ACTIVE"

    # Verify inventory units decreased from 10 to 6
    inv_item = db.query(BloodInventory).filter(BloodInventory.id == inv_id).first()
    assert inv_item.units == 6

    # 4. Release 4 units back
    release_resp = client.post(f"/api/blood-bank/reservations/{reservation_id}/release", headers=bb_headers)
    assert release_resp.status_code == 200

    db.refresh(inv_item)
    assert inv_item.units == 10


def test_donor_respond_and_donation_completion(client, db):
    """Verify full end-to-end flow: Hospital creates request -> Donor responds -> Hospital completes donation."""
    # 1. Hospital
    h_user = User(email=f"{uid('h')}@lifelink.com", hashed_password=hash_password("Pass123!"), role="hospital", status="ACTIVE")
    db.add(h_user)
    db.commit()
    hospital = Hospital(user_id=h_user.id, hospital_name="Apex Care", license_number=uid("LIC"), phone="789", city="Coimbatore", verification_status="VERIFIED")
    db.add(hospital)
    db.commit()
    h_token = create_access_token({"sub": h_user.email, "role": "hospital", "user_id": h_user.id})
    h_headers = {"Authorization": f"Bearer {h_token}"}

    # 2. Donor
    d_user = User(email=f"{uid('d')}@lifelink.com", hashed_password=hash_password("Pass123!"), role="donor", status="ACTIVE")
    db.add(d_user)
    db.commit()
    donor = Donor(user_id=d_user.id, name="Rahul Sharma", blood_group="O+", phone="9876543210", city="Coimbatore", availability="AVAILABLE")
    db.add(donor)
    db.commit()
    d_token = create_access_token({"sub": d_user.email, "role": "donor", "user_id": d_user.id})
    d_headers = {"Authorization": f"Bearer {d_token}"}

    # 3. Create Blood Request
    req_resp = client.post("/api/hospital/requests", json={
        "patient_reference": uid("PT"),
        "blood_group": "O+",
        "component_type": "WHOLE_BLOOD",
        "units_required": 1,
        "priority": "CRITICAL",
        "required_date": "2026-11-30",
        "location": "Coimbatore",
        "contact_dept": "Trauma"
    }, headers=h_headers)
    assert req_resp.status_code == 200
    req_id = req_resp.json()["id"]

    # 4. Donor Responds "I Can Donate"
    resp = client.post(f"/api/donor/respond/{req_id}", headers=d_headers)
    assert resp.status_code == 200
    assert "Response submitted successfully" in resp.json()["message"]
    response_id = resp.json()["response_id"]

    # Duplicate response blocked
    dup_resp = client.post(f"/api/donor/respond/{req_id}", headers=d_headers)
    assert dup_resp.status_code == 400
    assert "already submitted" in dup_resp.json()["detail"]

    # 5. Hospital marks response as COMPLETED
    complete_resp = client.put(f"/api/hospital/responses/{response_id}/status", json={"status": "COMPLETED"}, headers=h_headers)
    assert complete_resp.status_code == 200

    # Verify donation recorded and request fulfilled
    db.refresh(donor)
    assert donor.last_donation is not None
    req = db.query(BloodRequest).filter(BloodRequest.id == req_id).first()
    assert req.units_fulfilled == 1
    assert req.status == "FULFILLED"


def test_audit_logs_recorded_and_retrievable(client, db):
    """Verify that administrative and critical actions are recorded in audit logs and retrievable by admin."""
    admin_user = User(email=f"{uid('adm')}@lifelink.com", hashed_password=hash_password("Pass123!"), role="admin", status="ACTIVE")
    db.add(admin_user)
    db.commit()
    admin_token = create_access_token({"sub": admin_user.email, "role": "admin", "user_id": admin_user.id})
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    logs_resp = client.get("/api/admin/audit-logs", headers=admin_headers)
    assert logs_resp.status_code == 200
    logs = logs_resp.json()
    assert isinstance(logs, list)
    assert len(logs) > 0
