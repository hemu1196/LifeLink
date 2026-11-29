from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.app.database import get_db
from backend.app.models.all_models import BloodRequest, Hospital
from backend.app.schemas.schemas import BloodRequestOut

router = APIRouter(prefix="/api/emergency-board", tags=["Emergency Board"])

@router.get("/", response_model=List[BloodRequestOut])
def get_emergency_board(
    priority: Optional[str] = Query(None),
    blood_group: Optional[str] = Query(None),
    component_type: Optional[str] = Query(None),
    city: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """
    Public live blood requirements emergency board.
    Patient identifying information is strictly anonymized with patient_reference.
    """
    query = db.query(BloodRequest).join(Hospital).filter(BloodRequest.status == "ACTIVE")

    if priority and priority.upper() != "ALL":
        query = query.filter(BloodRequest.priority == priority.upper())

    if blood_group and blood_group.upper() != "ALL":
        query = query.filter(BloodRequest.blood_group == blood_group.upper().strip())

    if component_type and component_type.upper() != "ALL":
        query = query.filter(BloodRequest.component_type == component_type.upper().strip())

    if city and city.strip():
        search_city = f"%{city.strip().lower()}%"
        query = query.filter(
            (Hospital.city.ilike(search_city)) | (BloodRequest.location.ilike(search_city))
        )

    requests = query.order_by(BloodRequest.created_at.desc()).all()

    result = []
    for r in requests:
        resp_count = len(r.responses) if r.responses else 0
        r_dict = {
            "id": r.id,
            "hospital_id": r.hospital_id,
            "hospital_name": r.hospital.hospital_name if r.hospital else "Hospital",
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
            "response_count": resp_count
        }
        result.append(r_dict)

    return result
