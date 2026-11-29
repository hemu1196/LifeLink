from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any
from backend.app.database import get_db
from backend.app.models.all_models import BloodRequest, Hospital, BloodBank
from backend.app.schemas.schemas import BloodRequestOut

router = APIRouter(prefix="/api/emergency-board", tags=["Emergency Board"])

CITY_COORDINATES = {
    "coimbatore": (11.0168, 76.9558),
    "chennai": (13.0827, 80.2707),
    "bangalore": (12.9716, 77.5946),
    "bengaluru": (12.9716, 77.5946),
    "hyderabad": (17.3850, 78.4867),
    "mumbai": (19.0760, 72.8777),
    "delhi": (28.6139, 77.2090),
    "kolkata": (22.5726, 88.3639),
    "madurai": (9.9252, 78.1198),
    "salem": (11.6643, 78.1460),
    "tiruppur": (11.1085, 77.3411),
    "erode": (11.3410, 77.7172),
    "trichy": (10.7905, 78.7047),
    "tiruchirappalli": (10.7905, 78.7047),
    "kochi": (9.9312, 76.2673),
    "trivandrum": (8.5241, 76.9366),
    "peelamedu": (11.0287, 77.0135),
    "gandhipuram": (11.0183, 76.9656),
    "rs puram": (11.0089, 76.9482),
}

def resolve_coords(city: str, location: str = "") -> tuple:
    target = (city or "").lower().strip()
    loc_lower = (location or "").lower().strip()
    
    # Check neighborhood/area first
    for key, coords in CITY_COORDINATES.items():
        if key in loc_lower:
            return coords

    # Check city
    for key, coords in CITY_COORDINATES.items():
        if key in target:
            return coords

    # Default fallback to center of Coimbatore
    return (11.0168, 76.9558)


@router.get("", response_model=List[BloodRequestOut], include_in_schema=False)
@router.get("/", response_model=List[BloodRequestOut])
def get_emergency_board(
    priority: Optional[str] = Query(None),
    blood_group: Optional[str] = Query(None),
    component_type: Optional[str] = Query(None),
    city: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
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


@router.get("/map-markers")
def get_map_markers(
    category: Optional[str] = Query("ALL"),
    db: Session = Depends(get_db)
):
    """
    Returns verified spatial coordinates for Leaflet map integration:
    - Emergency blood requests
    - Verified hospitals
    - Verified blood banks
    (Donor home locations are protected and strictly excluded for privacy)
    """
    markers = []

    # 1. Emergency Blood Requests
    if category in ["ALL", "REQUESTS"]:
        requests = db.query(BloodRequest).join(Hospital).filter(BloodRequest.status == "ACTIVE").all()
        for r in requests:
            h_city = r.hospital.city if r.hospital else ""
            lat, lng = resolve_coords(h_city, r.location)
            # Add small jitter so multiple requests at same hospital don't overlap completely
            jitter_lat = lat + ((r.id % 5) - 2) * 0.002
            jitter_lng = lng + ((r.id % 7) - 3) * 0.002

            markers.append({
                "id": f"req_{r.id}",
                "type": "REQUEST",
                "request_id": r.id,
                "title": f"🚨 {r.priority}: {r.blood_group} ({r.units_required} Units)",
                "hospital_name": r.hospital.hospital_name if r.hospital else "Hospital",
                "blood_group": r.blood_group,
                "component_type": r.component_type or "WHOLE_BLOOD",
                "units_required": r.units_required,
                "priority": r.priority,
                "location": r.location,
                "city": h_city,
                "patient_reference": r.patient_reference,
                "lat": jitter_lat,
                "lng": jitter_lng
            })

    # 2. Verified Hospitals
    if category in ["ALL", "HOSPITALS"]:
        hospitals = db.query(Hospital).filter(Hospital.verification_status == "VERIFIED").all()
        for h in hospitals:
            lat, lng = resolve_coords(h.city, h.address or "")
            markers.append({
                "id": f"hosp_{h.id}",
                "type": "HOSPITAL",
                "title": f"🏥 {h.hospital_name}",
                "hospital_name": h.hospital_name,
                "license_number": h.license_number,
                "phone": h.phone,
                "address": h.address,
                "city": h.city,
                "lat": lat,
                "lng": lng
            })

    # 3. Verified Blood Banks
    if category in ["ALL", "BLOOD_BANKS"]:
        blood_banks = db.query(BloodBank).filter(BloodBank.verification_status == "VERIFIED").all()
        for bb in blood_banks:
            lat, lng = resolve_coords(bb.city, bb.address or "")
            markers.append({
                "id": f"bb_{bb.id}",
                "type": "BLOOD_BANK",
                "title": f"🩸 {bb.name}",
                "blood_bank_name": bb.name,
                "phone": bb.phone,
                "city": bb.city,
                "address": bb.address,
                "lat": lat + 0.003,
                "lng": lng + 0.003
            })

    return markers
