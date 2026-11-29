from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.app.database import get_db
from backend.app.models.all_models import Donor, BloodRequest, BloodInventory, Hospital, Donation

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])

@router.get("/summary")
def get_analytics_summary(db: Session = Depends(get_db)):
    total_donors = db.query(Donor).count()
    available_donors = db.query(Donor).filter(Donor.availability == "AVAILABLE").count()
    total_inventory_units = db.query(func.sum(BloodInventory.units)).filter(BloodInventory.status == "AVAILABLE").scalar() or 0
    active_requests = db.query(BloodRequest).filter(BloodRequest.status == "ACTIVE").count()
    critical_requests = db.query(BloodRequest).filter(BloodRequest.status == "ACTIVE", BloodRequest.priority == "CRITICAL").count()
    fulfilled_requests = db.query(BloodRequest).filter(BloodRequest.status == "FULFILLED").count()
    total_donations = db.query(Donation).count()

    # Inventory by Blood Group
    inv_by_bg = db.query(
        BloodInventory.blood_group,
        func.sum(BloodInventory.units).label("total_units")
    ).filter(
        BloodInventory.status == "AVAILABLE"
    ).group_by(BloodInventory.blood_group).all()

    inv_list = [{"blood_group": i.blood_group, "total_units": int(i.total_units or 0)} for i in inv_by_bg]

    # Donors by Blood Group
    donors_by_bg = db.query(
        Donor.blood_group,
        func.count(Donor.id).label("count")
    ).group_by(Donor.blood_group).all()
    donor_bg_list = [{"blood_group": d.blood_group, "count": int(d.count)} for d in donors_by_bg]

    # Requests by Priority
    req_by_p = db.query(
        BloodRequest.priority,
        func.count(BloodRequest.id).label("count")
    ).group_by(BloodRequest.priority).all()

    p_list = [{"priority": r.priority, "count": int(r.count)} for r in req_by_p]

    # Inventory by Component Type
    comp_dist = db.query(
        BloodInventory.component_type,
        func.sum(BloodInventory.units).label("total_units")
    ).filter(
        BloodInventory.status == "AVAILABLE"
    ).group_by(BloodInventory.component_type).all()
    comp_list = [{"component_type": c.component_type or "WHOLE_BLOOD", "total_units": int(c.total_units or 0)} for c in comp_dist]

    return {
        "kpis": {
            "total_donors": total_donors,
            "available_donors": available_donors,
            "total_inventory_units": int(total_inventory_units or 0),
            "active_requests": active_requests,
            "critical_requests": critical_requests,
            "fulfilled_requests": fulfilled_requests,
            "total_donations": total_donations
        },
        "inventory_distribution": inv_list,
        "donors_distribution": donor_bg_list,
        "request_priorities": p_list,
        "component_distribution": comp_list
    }
