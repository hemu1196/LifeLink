from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timezone
from backend.app.database import get_db
from backend.app.models.all_models import User, Hospital, BloodRequest, DonorResponse, Donation, Notification, Donor
from backend.app.schemas.schemas import BloodRequestCreate, BloodRequestOut, ResponseStatusUpdate
from backend.app.security.auth import get_current_user
from backend.app.services.compatibility import is_blood_compatible
from backend.app.services.audit import log_audit

router = APIRouter(prefix="/api/hospital", tags=["Hospital Portal"])

@router.get("/dashboard")
def get_hospital_dashboard(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    hospital = db.query(Hospital).filter(Hospital.user_id == current_user.id).first()
    if not hospital:
        raise HTTPException(status_code=404, detail="Hospital profile not found.")

    requests = db.query(BloodRequest).filter(BloodRequest.hospital_id == hospital.id).all()
    active_reqs = [r for r in requests if r.status == "ACTIVE"]
    critical_reqs = [r for r in active_reqs if r.priority == "CRITICAL"]
    fulfilled_reqs = [r for r in requests if r.status == "FULFILLED"]
    
    total_responses = 0
    for r in requests:
        total_responses += len(r.responses) if r.responses else 0

    return {
        "hospital_name": hospital.hospital_name,
        "verification_status": hospital.verification_status,
        "active_requests_count": len(active_reqs),
        "critical_requests_count": len(critical_reqs),
        "donors_responded_count": total_responses,
        "requests_fulfilled_count": len(fulfilled_reqs)
    }

@router.post("/requests", response_model=BloodRequestOut)
def create_request(payload: BloodRequestCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    hospital = db.query(Hospital).filter(Hospital.user_id == current_user.id).first()
    if not hospital:
        raise HTTPException(status_code=404, detail="Hospital profile not found.")

    if hospital.verification_status != "VERIFIED":
        raise HTTPException(
            status_code=403,
            detail="Hospital verification is PENDING. Publishing emergency requests requires Admin verification."
        )

    component = (payload.component_type or "WHOLE_BLOOD").upper().strip()

    req = BloodRequest(
        hospital_id=hospital.id,
        patient_reference=payload.patient_reference.strip(),
        blood_group=payload.blood_group.upper().strip(),
        component_type=component,
        units_required=payload.units_required,
        units_fulfilled=0,
        priority=payload.priority.upper().strip(),
        required_date=payload.required_date,
        location=payload.location.strip(),
        contact_dept=payload.contact_dept.strip(),
        notes=payload.notes,
        status="ACTIVE"
    )
    db.add(req)
    db.commit()
    db.refresh(req)

    # Smart Emergency Notifications: Find compatible local donors and alert them
    donors = db.query(Donor).filter(Donor.availability == "AVAILABLE").all()
    for d in donors:
        if is_blood_compatible(d.blood_group, req.blood_group, component_type=component):
            # Same city match or critical priority alerts regional donors
            is_local = (d.city and hospital.city and d.city.lower() == hospital.city.lower())
            if is_local or req.priority == "CRITICAL":
                if d.user_id:
                    alert = Notification(
                        user_id=d.user_id,
                        request_id=req.id,
                        title=f"🚨 {req.priority} Blood Request: {req.blood_group}",
                        message=f"{hospital.hospital_name} urgently requires {req.units_required} unit(s) of {req.blood_group} ({component}) in {hospital.city}. You are an eligible compatible donor."
                    )
                    db.add(alert)
    db.commit()

    log_audit(
        db,
        action="CREATE_BLOOD_REQUEST",
        entity_type="BLOOD_REQUEST",
        entity_id=req.id,
        user_id=current_user.id,
        details=f"Created {req.priority} request {req.patient_reference} for {req.units_required} units of {req.blood_group} ({component})"
    )

    req_dict = {
        "id": req.id,
        "hospital_id": req.hospital_id,
        "hospital_name": hospital.hospital_name,
        "patient_reference": req.patient_reference,
        "blood_group": req.blood_group,
        "component_type": req.component_type,
        "units_required": req.units_required,
        "units_fulfilled": 0,
        "priority": req.priority,
        "required_date": req.required_date,
        "location": req.location,
        "contact_dept": req.contact_dept,
        "notes": req.notes,
        "created_at": req.created_at,
        "status": req.status,
        "response_count": 0
    }
    return req_dict

@router.get("/requests", response_model=List[BloodRequestOut])
def get_hospital_requests(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    hospital = db.query(Hospital).filter(Hospital.user_id == current_user.id).first()
    if not hospital:
        return []

    requests = db.query(BloodRequest).filter(BloodRequest.hospital_id == hospital.id).order_by(BloodRequest.created_at.desc()).all()
    result = []
    for r in requests:
        result.append({
            "id": r.id,
            "hospital_id": r.hospital_id,
            "hospital_name": hospital.hospital_name,
            "patient_reference": r.patient_reference,
            "blood_group": r.blood_group,
            "component_type": r.component_type or "WHOLE_BLOOD",
            "units_required": r.units_required,
            "units_fulfilled": r.units_fulfilled or 0,
            "priority": r.priority,
            "required_date": r.required_date,
            "location": r.location,
            "contact_dept": r.contact_dept,
            "notes": r.notes,
            "created_at": r.created_at,
            "status": r.status,
            "response_count": len(r.responses) if r.responses else 0
        })
    return result

@router.put("/requests/{request_id}/status")
def update_request_status(request_id: int, status_str: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    hospital = db.query(Hospital).filter(Hospital.user_id == current_user.id).first()
    req = db.query(BloodRequest).filter(BloodRequest.id == request_id, BloodRequest.hospital_id == hospital.id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found.")

    new_status = status_str.upper().strip()
    if new_status not in ["ACTIVE", "FULFILLED", "CANCELLED", "EXPIRED"]:
        raise HTTPException(status_code=400, detail="Status must be ACTIVE, FULFILLED, CANCELLED, or EXPIRED.")

    req.status = new_status
    db.commit()

    log_audit(
        db,
        action=f"REQUEST_{new_status}",
        entity_type="BLOOD_REQUEST",
        entity_id=req.id,
        user_id=current_user.id,
        details=f"Updated status of request {req.patient_reference} to {new_status}"
    )

    return {"message": f"Request status updated to {req.status}"}

@router.get("/responses")
def get_hospital_donor_responses(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    hospital = db.query(Hospital).filter(Hospital.user_id == current_user.id).first()
    if not hospital:
        return []

    requests = db.query(BloodRequest).filter(BloodRequest.hospital_id == hospital.id).all()
    req_ids = [r.id for r in requests]

    responses = db.query(DonorResponse).filter(DonorResponse.request_id.in_(req_ids)).all() if req_ids else []

    out = []
    for resp in responses:
        donor = resp.donor
        req = resp.request
        out.append({
            "id": resp.id,
            "request_id": resp.request_id,
            "patient_reference": req.patient_reference if req else "",
            "donor_id": resp.donor_id,
            "donor_name": donor.name if donor else "Unknown Donor",
            "blood_group": donor.blood_group if donor else "",
            "phone": donor.phone if donor else "",
            "city": donor.city if donor else "",
            "response_date": resp.response_date,
            "status": resp.status
        })
    return out

@router.put("/responses/{response_id}/status")
def update_response_status(response_id: int, payload: ResponseStatusUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    hospital = db.query(Hospital).filter(Hospital.user_id == current_user.id).first()
    if not hospital:
        raise HTTPException(status_code=403, detail="Hospital account profile required.")

    resp = db.query(DonorResponse).filter(DonorResponse.id == response_id).first()
    if not resp:
        raise HTTPException(status_code=404, detail="Donor response not found.")

    # Strict authorization: verify that this hospital owns the blood request
    if not resp.request or resp.request.hospital_id != hospital.id:
        raise HTTPException(status_code=403, detail="Not authorized to manage responses for this request.")

    new_status = payload.status.upper()
    valid_statuses = ["INTERESTED", "ACCEPTED", "CONTACTED", "DECLINED", "COMPLETED"]
    if new_status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid response status. Allowed: {', '.join(valid_statuses)}")

    resp.status = new_status

    # If status is COMPLETED, record donation and update donor's last donation date & request units fulfilled
    if new_status == "COMPLETED":
        today_str = datetime.now().strftime("%Y-%m-%d")
        donation = Donation(
            donor_id=resp.donor_id,
            hospital_id=hospital.id,
            request_id=resp.request_id,
            donation_date=today_str,
            units=1
        )
        db.add(donation)

        donor = db.query(Donor).filter(Donor.id == resp.donor_id).first()
        if donor:
            donor.last_donation = today_str

        # Update request fulfilled units
        if resp.request:
            resp.request.units_fulfilled = (resp.request.units_fulfilled or 0) + 1
            if resp.request.units_fulfilled >= resp.request.units_required:
                resp.request.status = "FULFILLED"

        # Notify donor user
        if donor and donor.user_id:
            notif = Notification(
                user_id=donor.user_id,
                title="❤️ Donation Completed",
                message=f"Thank you for donating blood at {hospital.hospital_name}! Your donation history has been updated."
            )
            db.add(notif)

    elif new_status == "ACCEPTED":
        donor = db.query(Donor).filter(Donor.id == resp.donor_id).first()
        if donor and donor.user_id:
            notif = Notification(
                user_id=donor.user_id,
                title="✅ Response Accepted!",
                message=f"{hospital.hospital_name} accepted your donation response for request {resp.request.patient_reference}. They may contact you shortly."
            )
            db.add(notif)

    db.commit()

    log_audit(
        db,
        action="UPDATE_RESPONSE_STATUS",
        entity_type="DONOR_RESPONSE",
        entity_id=resp.id,
        user_id=current_user.id,
        details=f"Hospital updated donor response #{resp.id} to {new_status}"
    )

    return {"message": f"Response status updated to {resp.status}"}
