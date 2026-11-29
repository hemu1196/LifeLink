from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.app.database import get_db
from backend.app.models.all_models import User, Donor, BloodRequest, DonorResponse, Donation, Notification
from backend.app.schemas.schemas import DonorOut, DonorUpdate, DonorResponseOut, BloodRequestOut
from backend.app.security.auth import get_current_user
from backend.app.services.compatibility import is_blood_compatible
from backend.app.services.eligibility import get_donor_eligibility
from backend.app.services.audit import log_audit

router = APIRouter(prefix="/api/donor", tags=["Donor Portal"])

@router.get("/profile", response_model=DonorOut)
def get_donor_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    donor = db.query(Donor).filter(Donor.user_id == current_user.id).first()
    if not donor:
        raise HTTPException(status_code=404, detail="Donor profile not found.")
    return donor

@router.put("/profile", response_model=DonorOut)
def update_donor_profile(payload: DonorUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    donor = db.query(Donor).filter(Donor.user_id == current_user.id).first()
    if not donor:
        raise HTTPException(status_code=404, detail="Donor profile not found.")

    donor.name = payload.name.strip()
    donor.phone = payload.phone.strip()
    donor.city = payload.city.strip()
    donor.area = payload.area.strip() if payload.area else ""
    donor.last_donation = payload.last_donation or ""
    donor.availability = payload.availability or "AVAILABLE"

    db.commit()
    db.refresh(donor)
    return donor

@router.post("/respond/{request_id}")
def respond_to_request(request_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    donor = db.query(Donor).filter(Donor.user_id == current_user.id).first()
    if not donor:
        raise HTTPException(status_code=403, detail="Only registered Donors can respond.")

    req = db.query(BloodRequest).filter(BloodRequest.id == request_id).first()
    if not req or req.status != "ACTIVE":
        raise HTTPException(status_code=404, detail="Blood request not active or not found.")

    # 1. Compatibility Check (including component type)
    component = req.component_type or "WHOLE_BLOOD"
    if not is_blood_compatible(donor.blood_group, req.blood_group, component_type=component):
        raise HTTPException(
            status_code=400,
            detail=f"Incompatible blood group. Your group is {donor.blood_group}, but request requires {req.blood_group} ({component})."
        )

    # 2. Eligibility Check
    elig = get_donor_eligibility(donor.last_donation, component_type=component)
    if not elig["eligible"]:
        raise HTTPException(status_code=400, detail=elig["message"])

    # 3. Check Duplicate Response
    existing = db.query(DonorResponse).filter(
        DonorResponse.request_id == request_id,
        DonorResponse.donor_id == donor.id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="You have already submitted a response for this request.")

    resp = DonorResponse(request_id=request_id, donor_id=donor.id, status="INTERESTED")
    db.add(resp)

    # Notify hospital user
    if req.hospital:
        h_user_id = req.hospital.user_id
        notif = Notification(
            user_id=h_user_id,
            request_id=request_id,
            title="❤️ New Donor Response",
            message=f"Donor {donor.name} ({donor.blood_group}) responded 'I Can Donate' to request {req.patient_reference}."
        )
        db.add(notif)

    db.commit()

    log_audit(
        db,
        action="DONOR_RESPOND",
        entity_type="DONOR_RESPONSE",
        entity_id=resp.id,
        user_id=current_user.id,
        details=f"Donor #{donor.id} responded to request #{req.id} ({req.patient_reference})"
    )

    return {
        "message": "Response submitted successfully! Thank you for offering to save a life.",
        "patient_reference": req.patient_reference,
        "request_id": req.id,
        "response_id": resp.id
    }

@router.get("/responses", response_model=List[DonorResponseOut])
def get_donor_responses(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    donor = db.query(Donor).filter(Donor.user_id == current_user.id).first()
    if not donor:
        return []

    responses = db.query(DonorResponse).filter(DonorResponse.donor_id == donor.id).order_by(DonorResponse.response_date.desc()).all()
    out = []
    for r in responses:
        out.append({
            "id": r.id,
            "request_id": r.request_id,
            "donor_id": r.donor_id,
            "donor_name": donor.name,
            "blood_group": donor.blood_group,
            "phone": donor.phone,
            "city": donor.city,
            "response_date": r.response_date,
            "status": r.status,
            "patient_reference": r.request.patient_reference if r.request else "",
            "hospital_name": r.request.hospital.hospital_name if r.request and r.request.hospital else "",
            "required_date": r.request.required_date if r.request else "",
            "location": r.request.location if r.request else ""
        })
    return out

@router.get("/compatible-requests", response_model=List[BloodRequestOut])
def get_compatible_requests(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    donor = db.query(Donor).filter(Donor.user_id == current_user.id).first()
    if not donor:
        return []

    active_requests = db.query(BloodRequest).filter(BloodRequest.status == "ACTIVE").order_by(BloodRequest.created_at.desc()).all()
    result = []
    for r in active_requests:
        comp = r.component_type or "WHOLE_BLOOD"
        if is_blood_compatible(donor.blood_group, r.blood_group, component_type=comp):
            result.append({
                "id": r.id,
                "hospital_id": r.hospital_id,
                "hospital_name": r.hospital.hospital_name if r.hospital else "Hospital",
                "patient_reference": r.patient_reference,
                "blood_group": r.blood_group,
                "component_type": comp,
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

@router.get("/donations")
def get_donor_donations(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    donor = db.query(Donor).filter(Donor.user_id == current_user.id).first()
    if not donor:
        return []
    donations = db.query(Donation).filter(Donation.donor_id == donor.id).order_by(Donation.donation_date.desc()).all()
    out = []
    for d in donations:
        hosp = d.hospital
        out.append({
            "id": d.id,
            "hospital_name": hosp.hospital_name if hosp else "LifeLink Partner Hospital",
            "donation_date": d.donation_date,
            "units": d.units,
            "created_at": d.created_at
        })
    return out

@router.get("/eligibility")
def check_eligibility(component_type: Optional[str] = Query("WHOLE_BLOOD"), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    donor = db.query(Donor).filter(Donor.user_id == current_user.id).first()
    if not donor:
        return {"eligible": True, "message": "Eligible"}
    return get_donor_eligibility(donor.last_donation, component_type=component_type)
