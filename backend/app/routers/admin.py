from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from backend.app.database import get_db
from backend.app.models.all_models import User, Donor, Hospital, BloodBank, BloodRequest, BloodInventory, AuditLog, Notification
from backend.app.schemas.schemas import HospitalOut, DonorOut, BloodBankOut, BloodRequestOut, AuditLogOut, HospitalVerifyAction, BloodBankVerifyAction
from backend.app.security.auth import get_current_user
from backend.app.services.audit import log_audit

router = APIRouter(prefix="/api/admin", tags=["Admin Portal"])

def verify_admin_role(user: User):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin authorization required.")

@router.get("/stats")
def get_admin_stats(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    verify_admin_role(current_user)

    total_donors = db.query(Donor).count()
    available_donors = db.query(Donor).filter(Donor.availability == "AVAILABLE").count()
    active_requests = db.query(BloodRequest).filter(BloodRequest.status == "ACTIVE").count()
    critical_requests = db.query(BloodRequest).filter(BloodRequest.status == "ACTIVE", BloodRequest.priority == "CRITICAL").count()
    fulfilled_requests = db.query(BloodRequest).filter(BloodRequest.status == "FULFILLED").count()
    total_blood_units = db.query(func.sum(BloodInventory.units)).filter(BloodInventory.status == "AVAILABLE").scalar() or 0
    verified_hospitals = db.query(Hospital).filter(Hospital.verification_status == "VERIFIED").count()
    pending_hospitals = db.query(Hospital).filter(Hospital.verification_status == "PENDING").count()
    verified_blood_banks = db.query(BloodBank).filter(BloodBank.verification_status == "VERIFIED").count()
    pending_blood_banks = db.query(BloodBank).filter(BloodBank.verification_status == "PENDING").count()

    return {
        "total_donors": total_donors,
        "available_donors": available_donors,
        "active_requests": active_requests,
        "critical_requests": critical_requests,
        "fulfilled_requests": fulfilled_requests,
        "total_blood_units": total_blood_units,
        "verified_hospitals": verified_hospitals,
        "pending_hospitals": pending_hospitals,
        "verified_blood_banks": verified_blood_banks,
        "pending_blood_banks": pending_blood_banks
    }

@router.get("/hospitals", response_model=List[HospitalOut])
def get_all_hospitals(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    verify_admin_role(current_user)
    return db.query(Hospital).order_by(Hospital.id.desc()).all()

@router.put("/hospitals/{hospital_id}/verify")
def verify_hospital(
    hospital_id: int,
    payload: Optional[HospitalVerifyAction] = None,
    status_str: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    verify_admin_role(current_user)

    hospital = db.query(Hospital).filter(Hospital.id == hospital_id).first()
    if not hospital:
        raise HTTPException(status_code=404, detail="Hospital not found.")

    new_status = payload.status.upper() if payload else (status_str.upper() if status_str else None)
    if not new_status or new_status not in ["VERIFIED", "REJECTED", "PENDING"]:
        raise HTTPException(status_code=400, detail="Status must be VERIFIED, REJECTED, or PENDING.")

    rejection_reason = payload.rejection_reason if payload else None

    hospital.verification_status = new_status
    if rejection_reason:
        hospital.rejection_reason = rejection_reason
    db.commit()

    # Log audit
    log_audit(
        db,
        action=f"HOSPITAL_{new_status}",
        entity_type="HOSPITAL",
        entity_id=hospital.id,
        user_id=current_user.id,
        details=f"Hospital '{hospital.hospital_name}' verification set to {new_status}. {rejection_reason or ''}".strip()
    )

    # Notify hospital user
    if hospital.user_id:
        notif = Notification(
            user_id=hospital.user_id,
            title="🏥 Account Verification Update",
            message=f"Your hospital account verification status has been updated to: {new_status}. " + (f"Reason: {rejection_reason}" if rejection_reason else "")
        )
        db.add(notif)
        db.commit()

    return {"message": f"Hospital '{hospital.hospital_name}' status set to {hospital.verification_status}"}

@router.get("/blood-banks", response_model=List[BloodBankOut])
def get_all_blood_banks(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    verify_admin_role(current_user)
    return db.query(BloodBank).order_by(BloodBank.id.desc()).all()

@router.put("/blood-banks/{blood_bank_id}/verify")
def verify_blood_bank(
    blood_bank_id: int,
    payload: Optional[BloodBankVerifyAction] = None,
    status_str: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    verify_admin_role(current_user)

    bb = db.query(BloodBank).filter(BloodBank.id == blood_bank_id).first()
    if not bb:
        raise HTTPException(status_code=404, detail="Blood bank not found.")

    new_status = payload.status.upper() if payload else (status_str.upper() if status_str else None)
    if not new_status or new_status not in ["VERIFIED", "REJECTED", "PENDING"]:
        raise HTTPException(status_code=400, detail="Status must be VERIFIED, REJECTED, or PENDING.")

    rejection_reason = payload.rejection_reason if payload else None

    bb.verification_status = new_status
    if rejection_reason:
        bb.rejection_reason = rejection_reason
    db.commit()

    # Log audit
    log_audit(
        db,
        action=f"BLOOD_BANK_{new_status}",
        entity_type="BLOOD_BANK",
        entity_id=bb.id,
        user_id=current_user.id,
        details=f"Blood bank '{bb.name}' verification set to {new_status}. {rejection_reason or ''}".strip()
    )

    # Notify blood bank user
    if bb.user_id:
        notif = Notification(
            user_id=bb.user_id,
            title="🩸 Account Verification Update",
            message=f"Your blood bank account verification status has been updated to: {new_status}. " + (f"Reason: {rejection_reason}" if rejection_reason else "")
        )
        db.add(notif)
        db.commit()

    return {"message": f"Blood bank '{bb.name}' status set to {bb.verification_status}"}

@router.get("/donors", response_model=List[DonorOut])
def get_all_donors(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    verify_admin_role(current_user)
    return db.query(Donor).order_by(Donor.id.desc()).all()

@router.get("/requests", response_model=List[BloodRequestOut])
def get_all_requests(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    verify_admin_role(current_user)
    requests = db.query(BloodRequest).order_by(BloodRequest.created_at.desc()).all()
    out = []
    for r in requests:
        out.append({
            "id": r.id,
            "hospital_id": r.hospital_id,
            "hospital_name": r.hospital.hospital_name if r.hospital else "Unknown Hospital",
            "patient_reference": r.patient_reference,
            "blood_group": r.blood_group,
            "component_type": r.component_type,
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
    return out

@router.get("/audit-logs", response_model=List[AuditLogOut])
def get_audit_logs(
    limit: int = Query(50, le=200),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    verify_admin_role(current_user)
    return db.query(AuditLog).order_by(AuditLog.timestamp.desc()).offset(offset).limit(limit).all()
