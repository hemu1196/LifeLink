from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from datetime import datetime, timezone
from backend.app.database import get_db
from backend.app.models.all_models import User, BloodBank, BloodInventory, BloodReservation, BloodRequest
from backend.app.schemas.schemas import BloodInventoryCreate, BloodInventoryOut, BloodReservationCreate, BloodReservationOut
from backend.app.security.auth import get_current_user
from backend.app.services.audit import log_audit

router = APIRouter(prefix="/api/blood-bank", tags=["Blood Bank Portal"])

def get_verified_blood_bank(current_user: User, db: Session) -> BloodBank:
    bb = db.query(BloodBank).filter(BloodBank.user_id == current_user.id).first()
    if not bb:
        raise HTTPException(status_code=404, detail="Blood bank profile not found.")
    return bb

@router.get("/summary")
def get_inventory_summary(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    bb = get_verified_blood_bank(current_user, db)

    summary = db.query(
        BloodInventory.blood_group,
        BloodInventory.component_type,
        func.sum(BloodInventory.units).label("total_units")
    ).filter(
        BloodInventory.blood_bank_id == bb.id,
        BloodInventory.status == "AVAILABLE"
    ).group_by(BloodInventory.blood_group, BloodInventory.component_type).all()

    return [
        {
            "blood_group": s.blood_group,
            "component_type": s.component_type or "WHOLE_BLOOD",
            "total_units": s.total_units
        }
        for s in summary
    ]

@router.get("/inventory", response_model=List[BloodInventoryOut])
def get_inventory_items(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    bb = get_verified_blood_bank(current_user, db)
    items = db.query(BloodInventory).filter(BloodInventory.blood_bank_id == bb.id).order_by(BloodInventory.expiry_date.asc()).all()
    out = []
    for item in items:
        out.append({
            "id": item.id,
            "blood_bank_id": item.blood_bank_id,
            "blood_bank_name": bb.name,
            "blood_group": item.blood_group,
            "component_type": item.component_type or "WHOLE_BLOOD",
            "units": item.units,
            "collection_date": item.collection_date,
            "expiry_date": item.expiry_date,
            "status": item.status
        })
    return out

@router.post("/add", response_model=BloodInventoryOut)
def add_inventory(payload: BloodInventoryCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    bb = get_verified_blood_bank(current_user, db)

    if bb.verification_status != "VERIFIED":
        raise HTTPException(
            status_code=403,
            detail="Blood Bank account is PENDING verification. Only VERIFIED blood banks can manage inventory."
        )

    item = BloodInventory(
        blood_bank_id=bb.id,
        blood_group=payload.blood_group.upper().strip(),
        component_type=payload.component_type or "WHOLE_BLOOD",
        units=payload.units,
        collection_date=payload.collection_date,
        expiry_date=payload.expiry_date,
        status="AVAILABLE"
    )
    db.add(item)
    db.commit()
    db.refresh(item)

    log_audit(
        db,
        action="ADD_INVENTORY",
        entity_type="BLOOD_INVENTORY",
        entity_id=item.id,
        user_id=current_user.id,
        details=f"Added {item.units} units of {item.blood_group} ({item.component_type}) to {bb.name}"
    )

    return {
        "id": item.id,
        "blood_bank_id": item.blood_bank_id,
        "blood_bank_name": bb.name,
        "blood_group": item.blood_group,
        "component_type": item.component_type,
        "units": item.units,
        "collection_date": item.collection_date,
        "expiry_date": item.expiry_date,
        "status": item.status
    }

@router.post("/reserve", response_model=BloodReservationOut)
def reserve_inventory(payload: BloodReservationCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    bb = get_verified_blood_bank(current_user, db)

    if bb.verification_status != "VERIFIED":
        raise HTTPException(status_code=403, detail="Only VERIFIED blood banks can manage blood reservations.")

    inv = db.query(BloodInventory).filter(BloodInventory.id == payload.inventory_id, BloodInventory.blood_bank_id == bb.id).first()
    if not inv or inv.status != "AVAILABLE":
        raise HTTPException(status_code=404, detail="Inventory item not found or not available.")

    if inv.units < payload.units:
        raise HTTPException(status_code=400, detail=f"Insufficient units available. Requested: {payload.units}, Available: {inv.units}")

    # Deduct available units or mark reserved
    inv.units -= payload.units
    if inv.units == 0:
        inv.status = "RESERVED"

    reservation = BloodReservation(
        blood_bank_id=bb.id,
        inventory_id=inv.id,
        request_id=payload.request_id,
        units=payload.units,
        status="ACTIVE",
        notes=payload.notes,
        reserved_at=datetime.now(timezone.utc)
    )
    db.add(reservation)
    db.commit()
    db.refresh(reservation)

    log_audit(
        db,
        action="RESERVE_UNITS",
        entity_type="BLOOD_RESERVATION",
        entity_id=reservation.id,
        user_id=current_user.id,
        details=f"Reserved {payload.units} units of {inv.blood_group} for request #{payload.request_id or 'N/A'}"
    )

    return reservation

@router.post("/reservations/{reservation_id}/release")
def release_reservation(reservation_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    bb = get_verified_blood_bank(current_user, db)

    reservation = db.query(BloodReservation).filter(
        BloodReservation.id == reservation_id,
        BloodReservation.blood_bank_id == bb.id
    ).first()
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found.")

    if reservation.status != "ACTIVE":
        raise HTTPException(status_code=400, detail=f"Cannot release reservation with status: {reservation.status}")

    # Return units to inventory
    inv = db.query(BloodInventory).filter(BloodInventory.id == reservation.inventory_id).first()
    if inv:
        inv.units += reservation.units
        inv.status = "AVAILABLE"

    reservation.status = "RELEASED"
    db.commit()

    log_audit(
        db,
        action="RELEASE_RESERVATION",
        entity_type="BLOOD_RESERVATION",
        entity_id=reservation.id,
        user_id=current_user.id,
        details=f"Released {reservation.units} units back to inventory"
    )

    return {"message": "Reservation successfully released back to inventory.", "reservation_id": reservation.id}

@router.post("/reservations/{reservation_id}/fulfill")
def fulfill_reservation(reservation_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    bb = get_verified_blood_bank(current_user, db)

    reservation = db.query(BloodReservation).filter(
        BloodReservation.id == reservation_id,
        BloodReservation.blood_bank_id == bb.id
    ).first()
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found.")

    if reservation.status != "ACTIVE":
        raise HTTPException(status_code=400, detail=f"Cannot fulfill reservation with status: {reservation.status}")

    reservation.status = "FULFILLED"

    # If associated with a blood request, increment fulfilled units
    if reservation.request_id:
        req = db.query(BloodRequest).filter(BloodRequest.id == reservation.request_id).first()
        if req:
            req.units_fulfilled = (req.units_fulfilled or 0) + reservation.units
            if req.units_fulfilled >= req.units_required:
                req.status = "FULFILLED"

    db.commit()

    log_audit(
        db,
        action="FULFILL_RESERVATION",
        entity_type="BLOOD_RESERVATION",
        entity_id=reservation.id,
        user_id=current_user.id,
        details=f"Fulfilled {reservation.units} units for request #{reservation.request_id or 'N/A'}"
    )

    return {"message": "Reservation marked as fulfilled.", "reservation_id": reservation.id}

@router.get("/reservations", response_model=List[BloodReservationOut])
def get_reservations(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    bb = get_verified_blood_bank(current_user, db)
    return db.query(BloodReservation).filter(BloodReservation.blood_bank_id == bb.id).order_by(BloodReservation.reserved_at.desc()).all()
