"""Blood compatibility service supporting Whole Blood, Red Blood Cells, Platelets, and Plasma."""

# Cellular compatibility: Whole Blood and Red Blood Cells (RBC)
CELLULAR_COMPATIBILITY_RECIPIENT_TO_DONORS = {
    "O-": ["O-"],
    "O+": ["O-", "O+"],
    "A-": ["O-", "A-"],
    "A+": ["O-", "O+", "A-", "A+"],
    "B-": ["O-", "B-"],
    "B+": ["O-", "O+", "B-", "B+"],
    "AB-": ["O-", "A-", "B-", "AB-"],
    "AB+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"]
}

# Plasma compatibility (AB is universal donor; O is universal recipient)
PLASMA_COMPATIBILITY_RECIPIENT_TO_DONORS = {
    "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
    "O+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
    "A-": ["A-", "A+", "AB-", "AB+"],
    "A+": ["A-", "A+", "AB-", "AB+"],
    "B-": ["B-", "B+", "AB-", "AB+"],
    "B+": ["B-", "B+", "AB-", "AB+"],
    "AB-": ["AB-", "AB+"],
    "AB+": ["AB-", "AB+"]
}

# Alias for backward compatibility
COMPATIBILITY_RECIPIENT_TO_DONORS = CELLULAR_COMPATIBILITY_RECIPIENT_TO_DONORS

def is_blood_compatible(donor_group: str, recipient_group: str, component_type: str = "WHOLE_BLOOD") -> bool:
    """
    Check if donor blood group is compatible with recipient blood group based on component type.
    - WHOLE_BLOOD / RED_BLOOD_CELLS / PLATELETS: uses cellular compatibility matrix.
    - PLASMA: uses plasma compatibility matrix (AB is universal donor).
    """
    norm_component = (component_type or "WHOLE_BLOOD").upper().strip()
    norm_donor = (donor_group or "").upper().strip()
    norm_recipient = (recipient_group or "").upper().strip()

    if norm_component == "PLASMA":
        compatible = PLASMA_COMPATIBILITY_RECIPIENT_TO_DONORS.get(norm_recipient, [])
    else:
        compatible = CELLULAR_COMPATIBILITY_RECIPIENT_TO_DONORS.get(norm_recipient, [])

    return norm_donor in compatible
