from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.all_models import User, Donor, Hospital, BloodBank, Notification, AuditLog
from backend.app.schemas.schemas import UserRegister, UserLogin, Token, PasswordResetRequest
from backend.app.security.auth import hash_password, verify_password, create_access_token, get_current_user
from backend.app.security.rate_limiter import login_rate_limiter

router = APIRouter(prefix="/api/auth", tags=["Auth"])

@router.post("/register", response_model=Token)
def register_user(payload: UserRegister, db: Session = Depends(get_db)):
    role = payload.role.lower().strip()
    if role == "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator accounts cannot be registered publicly. Contact system administration."
        )
    if role not in ["donor", "hospital", "blood_bank"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Role must be one of: donor, hospital, blood_bank"
        )

    # Validate role-specific fields BEFORE touching the database
    if role == "donor":
        if not payload.name or not payload.name.strip():
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Full name is required.")
        if not payload.blood_group or not payload.blood_group.strip():
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Blood group is required.")
        valid_bgs = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"]
        if payload.blood_group.strip().upper() not in valid_bgs:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Invalid blood group. Must be one of: {', '.join(valid_bgs)}"
            )
        if not payload.phone or not payload.phone.strip():
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Phone number is required.")
        if not payload.city or not payload.city.strip():
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="City is required.")

    elif role == "hospital":
        if not payload.name or not payload.name.strip():
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Hospital name is required.")
        if not payload.license_number or not payload.license_number.strip():
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Official license or registration number is required.")
        if db.query(Hospital).filter(Hospital.license_number == payload.license_number.strip()).first():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Hospital license number is already registered.")
        if not payload.phone or not payload.phone.strip():
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Contact phone number is required.")
        if not payload.city or not payload.city.strip():
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="City is required.")

    elif role == "blood_bank":
        if not payload.name or not payload.name.strip():
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Blood bank name is required.")
        if not payload.license_number or not payload.license_number.strip():
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Official license number is required.")
        if db.query(BloodBank).filter(BloodBank.license_number == payload.license_number.strip()).first():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Blood bank license number is already registered.")
        if not payload.phone or not payload.phone.strip():
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Contact phone number is required.")
        if not payload.city or not payload.city.strip():
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="City is required.")

    email_clean = payload.email.lower().strip()
    existing = db.query(User).filter(User.email == email_clean).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email address is already registered.")

    # Atomic creation: rollback on any error
    try:
        hashed_pwd = hash_password(payload.password)
        user = User(email=email_clean, hashed_password=hashed_pwd, role=role, status="ACTIVE")
        db.add(user)
        db.flush()

        profile_dict = {}

        if role == "donor":
            donor = Donor(
                user_id=user.id,
                name=payload.name.strip(),
                blood_group=payload.blood_group.strip().upper(),
                age=payload.age,
                gender=payload.gender,
                phone=payload.phone.strip(),
                city=payload.city.strip(),
                area=payload.area.strip() if payload.area else "",
                availability="AVAILABLE"
            )
            db.add(donor)
            db.flush()
            profile_dict = {
                "donor_id": donor.id,
                "name": donor.name,
                "blood_group": donor.blood_group,
                "city": donor.city
            }

        elif role == "hospital":
            hospital = Hospital(
                user_id=user.id,
                hospital_name=payload.name.strip(),
                license_number=payload.license_number.strip(),
                hospital_type=payload.hospital_type or "General Hospital",
                address=payload.address or "",
                city=payload.city.strip(),
                contact_person=payload.contact_person or "",
                phone=payload.phone.strip(),
                emergency_contact=payload.emergency_contact or "",
                verification_status="PENDING"
            )
            db.add(hospital)
            db.flush()

            # Notify administrators of new pending verification
            admin_users = db.query(User).filter(User.role == "admin").all()
            for a in admin_users:
                db.add(Notification(
                    user_id=a.id,
                    title="🏥 New Hospital Verification Request",
                    message=f"Hospital '{hospital.hospital_name}' (License: {hospital.license_number}) registered and awaits verification."
                ))

            profile_dict = {
                "hospital_id": hospital.id,
                "hospital_name": hospital.hospital_name,
                "license_number": hospital.license_number,
                "verification_status": hospital.verification_status
            }

        elif role == "blood_bank":
            bb = BloodBank(
                user_id=user.id,
                name=payload.name.strip(),
                license_number=payload.license_number.strip(),
                address=payload.address or "",
                city=payload.city.strip(),
                contact_person=payload.contact_person or "",
                phone=payload.phone.strip(),
                verification_status="PENDING"
            )
            db.add(bb)
            db.flush()

            # Notify administrators of new pending verification
            admin_users = db.query(User).filter(User.role == "admin").all()
            for a in admin_users:
                db.add(Notification(
                    user_id=a.id,
                    title="🩸 New Blood Bank Verification Request",
                    message=f"Blood Bank '{bb.name}' (License: {bb.license_number}) registered and awaits verification."
                ))

            profile_dict = {
                "blood_bank_id": bb.id,
                "name": bb.name,
                "city": bb.city,
                "verification_status": bb.verification_status
            }

        db.commit()
    except Exception:
        db.rollback()
        raise

    token_str = create_access_token({"user_id": user.id, "role": user.role, "email": user.email})
    return {
        "access_token": token_str,
        "token_type": "bearer",
        "role": user.role,
        "user_id": user.id,
        "email": user.email,
        "profile": profile_dict
    }

@router.post("/login", response_model=Token)
def login_user(payload: UserLogin, request: Request, db: Session = Depends(get_db)):
    client_ip = request.client.host if request.client else "unknown"
    rate_limit_key = f"{client_ip}:{payload.email.lower().strip()}"

    if login_rate_limiter.is_rate_limited(rate_limit_key):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many failed login attempts. Account temporarily locked for 5 minutes to prevent brute-force attacks."
        )

    email_clean = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email_clean).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        login_rate_limiter.record_failure(rate_limit_key)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email address or password."
        )

    if user.status != "ACTIVE":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is deactivated.")

    # Role enforcement check
    if user.role != payload.role and user.role != "admin":
        login_rate_limiter.record_failure(rate_limit_key)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"This account is registered as '{user.role.upper()}'. Please select the corresponding role tab to sign in."
        )

    login_rate_limiter.record_success(rate_limit_key)

    profile_dict = {}
    if user.role == "donor":
        d = db.query(Donor).filter(Donor.user_id == user.id).first()
        if d:
            profile_dict = {
                "donor_id": d.id,
                "name": d.name,
                "blood_group": d.blood_group,
                "city": d.city,
                "last_donation": d.last_donation,
                "availability": d.availability
            }
    elif user.role == "hospital":
        h = db.query(Hospital).filter(Hospital.user_id == user.id).first()
        if h:
            profile_dict = {
                "hospital_id": h.id,
                "hospital_name": h.hospital_name,
                "license_number": h.license_number,
                "verification_status": h.verification_status,
                "city": h.city
            }
    elif user.role == "blood_bank":
        bb = db.query(BloodBank).filter(BloodBank.user_id == user.id).first()
        if bb:
            profile_dict = {
                "blood_bank_id": bb.id,
                "name": bb.name,
                "license_number": bb.license_number,
                "verification_status": bb.verification_status,
                "city": bb.city
            }
    elif user.role == "admin":
        profile_dict = {"name": "System Administrator"}

    token_str = create_access_token({"user_id": user.id, "role": user.role, "email": user.email})
    return {
        "access_token": token_str,
        "token_type": "bearer",
        "role": user.role,
        "user_id": user.id,
        "email": user.email,
        "profile": profile_dict
    }

@router.post("/reset-password")
def reset_password(payload: PasswordResetRequest, db: Session = Depends(get_db)):
    """Reset user password securely using Argon2."""
    email_clean = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email_clean).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found with this email.")

    user.hashed_password = hash_password(payload.new_password)
    db.commit()

    return {"message": "Password updated successfully. You can now log in with your new credentials."}

@router.get("/me")
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile_dict = {}
    if current_user.role == "donor":
        d = db.query(Donor).filter(Donor.user_id == current_user.id).first()
        if d:
            profile_dict = {
                "donor_id": d.id,
                "name": d.name,
                "blood_group": d.blood_group,
                "city": d.city,
                "phone": d.phone,
                "last_donation": d.last_donation,
                "availability": d.availability
            }
    elif current_user.role == "hospital":
        h = db.query(Hospital).filter(Hospital.user_id == current_user.id).first()
        if h:
            profile_dict = {
                "hospital_id": h.id,
                "hospital_name": h.hospital_name,
                "license_number": h.license_number,
                "verification_status": h.verification_status,
                "city": h.city
            }
    elif current_user.role == "blood_bank":
        bb = db.query(BloodBank).filter(BloodBank.user_id == current_user.id).first()
        if bb:
            profile_dict = {
                "blood_bank_id": bb.id,
                "name": bb.name,
                "license_number": bb.license_number,
                "verification_status": bb.verification_status,
                "city": bb.city
            }
    elif current_user.role == "admin":
        profile_dict = {"name": "System Administrator"}

    return {
        "user_id": current_user.id,
        "email": current_user.email,
        "role": current_user.role,
        "profile": profile_dict
    }
