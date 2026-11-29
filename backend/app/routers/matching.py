from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from backend.app.database import get_db
from backend.app.models.all_models import Donor, BloodRequest, BloodInventory
from backend.app.services.compatibility import is_blood_compatible, CELLULAR_COMPATIBILITY_RECIPIENT_TO_DONORS, PLASMA_COMPATIBILITY_RECIPIENT_TO_DONORS
from backend.app.services.matching import calculate_donor_match_score

router = APIRouter(prefix="/api/matching", tags=["Smart Matching"])

@router.get("/find-donors")
def find_matched_donors(
    blood_group: str = Query(...),
    city: str = Query("Coimbatore"),
    area: Optional[str] = Query("Peelamedu"),
    component_type: Optional[str] = Query("WHOLE_BLOOD"),
    urgency: Optional[str] = Query("NORMAL"),
    request_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    norm_comp = (component_type or "WHOLE_BLOOD").upper().strip()
    norm_urgency = (urgency or "NORMAL").upper().strip()
    norm_bg = blood_group.upper().strip()

    donors = db.query(Donor).all()
    matched_donors = []

    req_location = f"{area or ''}, {city}"
    for d in donors:
        d_dict = {
            "id": d.id,
            "name": d.name,
            "blood_group": d.blood_group,
            "age": d.age,
            "phone": d.phone,
            "city": d.city,
            "area": d.area,
            "last_donation": d.last_donation,
            "availability": d.availability
        }
        res = calculate_donor_match_score(
            d_dict,
            norm_bg,
            req_location,
            city,
            component_type=norm_comp,
            urgency_level=norm_urgency
        )
        if res["eligible"]:
            d_dict["match_score"] = res["match_score"]
            d_dict["match_details"] = res
            matched_donors.append(d_dict)

    matched_donors.sort(key=lambda x: x["match_score"], reverse=True)

    compat_matrix = PLASMA_COMPATIBILITY_RECIPIENT_TO_DONORS if norm_comp == "PLASMA" else CELLULAR_COMPATIBILITY_RECIPIENT_TO_DONORS

    return {
        "blood_group_required": norm_bg,
        "component_type": norm_comp,
        "urgency": norm_urgency,
        "compatible_donor_groups": compat_matrix.get(norm_bg, []),
        "matched_donors": matched_donors
    }

@router.get("/stock-check")
def check_blood_bank_stock(
    blood_group: str = Query(...),
    component_type: Optional[str] = Query("WHOLE_BLOOD"),
    db: Session = Depends(get_db)
):
    norm_bg = blood_group.upper().strip()
    norm_comp = (component_type or "WHOLE_BLOOD").upper().strip()

    compat_matrix = PLASMA_COMPATIBILITY_RECIPIENT_TO_DONORS if norm_comp == "PLASMA" else CELLULAR_COMPATIBILITY_RECIPIENT_TO_DONORS
    compatible_groups = compat_matrix.get(norm_bg, [])

    summary = db.query(
        BloodInventory.blood_group,
        BloodInventory.component_type,
        func.sum(BloodInventory.units).label("total_units")
    ).filter(
        BloodInventory.status == "AVAILABLE"
    ).group_by(BloodInventory.blood_group, BloodInventory.component_type).all()

    exact_units = 0
    compatible_units = 0

    for s in summary:
        bg = s.blood_group
        comp = s.component_type or "WHOLE_BLOOD"
        if comp == norm_comp:
            units = s.total_units or 0
            if bg == norm_bg:
                exact_units += units
            if bg in compatible_groups:
                compatible_units += units

    return {
        "blood_group": norm_bg,
        "component_type": norm_comp,
        "exact_units": exact_units,
        "compatible_units": compatible_units,
        "has_stock": compatible_units > 0
    }
