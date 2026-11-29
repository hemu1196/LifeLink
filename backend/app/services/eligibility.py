from datetime import datetime, timedelta

COMPONENT_MIN_DAYS = {
    "WHOLE_BLOOD": 90,
    "RED_BLOOD_CELLS": 112,
    "PLATELETS": 7,
    "PLASMA": 28
}

def get_donor_eligibility(last_donation_str: str, min_days: int = None, component_type: str = "WHOLE_BLOOD") -> dict:
    """
    Calculate donor eligibility based on last donation date and component type.
    - Whole Blood: 90 days
    - Red Blood Cells: 112 days
    - Platelets: 7 days
    - Plasma: 28 days
    """
    norm_comp = (component_type or "WHOLE_BLOOD").upper().strip()
    required_days = min_days if min_days is not None else COMPONENT_MIN_DAYS.get(norm_comp, 90)

    if not last_donation_str:
        return {
            "eligible": True,
            "days_since": 999,
            "days_remaining": 0,
            "next_eligible_date": "Immediately",
            "component_type": norm_comp,
            "min_interval_days": required_days,
            "message": "Eligible to donate! No previous donation logged."
        }
    
    try:
        last_date = datetime.strptime(last_donation_str, "%Y-%m-%d").date()
        today = datetime.now().date()
        days_since = (today - last_date).days
        
        if days_since >= required_days:
            return {
                "eligible": True,
                "days_since": days_since,
                "days_remaining": 0,
                "next_eligible_date": "Today",
                "component_type": norm_comp,
                "min_interval_days": required_days,
                "message": f"Eligible to donate! ({days_since} days since last donation)"
            }
        else:
            days_remaining = required_days - days_since
            next_date = today + timedelta(days=days_remaining)
            return {
                "eligible": False,
                "days_since": days_since,
                "days_remaining": days_remaining,
                "next_eligible_date": next_date.strftime("%Y-%m-%d"),
                "component_type": norm_comp,
                "min_interval_days": required_days,
                "message": f"Not eligible yet for {norm_comp.replace('_', ' ').title()}. Please wait {days_remaining} more days (Next eligible: {next_date.strftime('%d %b %Y')})"
            }
    except Exception:
        return {
            "eligible": True,
            "days_since": 999,
            "days_remaining": 0,
            "next_eligible_date": "Today",
            "component_type": norm_comp,
            "min_interval_days": required_days,
            "message": "Eligible to donate."
        }
