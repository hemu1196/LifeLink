from typing import List, Dict, Any
from backend.app.services.compatibility import is_blood_compatible
from backend.app.services.eligibility import get_donor_eligibility

def calculate_donor_match_score(
    donor_dict: dict,
    req_bg: str,
    req_location: str,
    req_city: str,
    component_type: str = "WHOLE_BLOOD",
    urgency_level: str = "NORMAL"
) -> dict:
    """Calculate intelligent multi-factor match score for a donor against a blood request."""
    donor_bg = (donor_dict.get("blood_group") or "").upper().strip()
    donor_city = (donor_dict.get("city") or "").lower().strip()
    donor_area = (donor_dict.get("area") or "").lower().strip()
    target_city = req_city.lower().strip() if req_city else ""
    target_loc = req_location.lower().strip() if req_location else ""
    norm_comp = (component_type or "WHOLE_BLOOD").upper().strip()
    norm_urgency = (urgency_level or "NORMAL").upper().strip()

    # 1. Compatibility Check
    compatible = is_blood_compatible(donor_bg, req_bg, component_type=norm_comp)
    if not compatible:
        return {
            "eligible": False,
            "match_score": 0,
            "reasons": [f"Incompatible blood group ({donor_bg} for {req_bg} {norm_comp})"]
        }

    # Blood Group / Compatibility Score
    if donor_bg == req_bg:
        bg_score = 100
        bg_desc = f"Exact match ({donor_bg})"
    elif norm_comp != "PLASMA" and donor_bg == "O-":
        bg_score = 95
        bg_desc = "Universal cellular donor (O-)"
    elif norm_comp == "PLASMA" and "AB" in donor_bg:
        bg_score = 95
        bg_desc = f"Universal plasma donor ({donor_bg})"
    else:
        bg_score = 80
        bg_desc = f"Compatible match ({donor_bg} -> {req_bg})"

    # 2. Availability Check
    if (donor_dict.get("availability") or "AVAILABLE").upper() != "AVAILABLE":
        return {
            "eligible": False,
            "match_score": 0,
            "reasons": ["Donor currently marked unavailable"]
        }

    # 3. Eligibility Check with Component-Aware Interval
    eligibility_info = get_donor_eligibility(donor_dict.get("last_donation"), component_type=norm_comp)
    if not eligibility_info["eligible"]:
        return {
            "eligible": False,
            "match_score": 0,
            "reasons": [eligibility_info["message"]]
        }
    eligibility_score = 100

    # 4. Location Proximity Score
    if target_city and donor_city and donor_city == target_city:
        if donor_area and donor_area in target_loc:
            loc_score = 100
            loc_desc = f"Exact neighborhood match ({donor_dict.get('area')}, {donor_dict.get('city')})"
        else:
            loc_score = 85
            loc_desc = f"Same city ({donor_dict.get('city')})"
    elif target_city and donor_city and (donor_city in target_city or target_city in donor_city):
        loc_score = 75
        loc_desc = f"Metro area match ({donor_dict.get('city')})"
    else:
        loc_score = 45
        loc_desc = f"Regional donor ({donor_dict.get('city')})"

    # Urgency weighting
    if norm_urgency == "CRITICAL":
        # Critical requests prioritize immediate location and exact compatibility
        overall_score = round(0.50 * bg_score + 0.35 * loc_score + 0.15 * eligibility_score)
    elif norm_urgency == "URGENT":
        overall_score = round(0.55 * bg_score + 0.30 * loc_score + 0.15 * eligibility_score)
    else:
        overall_score = round(0.55 * bg_score + 0.25 * loc_score + 0.20 * eligibility_score)

    return {
        "eligible": True,
        "match_score": overall_score,
        "bg_desc": bg_desc,
        "loc_desc": loc_desc,
        "eligibility_desc": eligibility_info["message"],
        "reasons": [bg_desc, loc_desc, "Eligible & Available"]
    }
