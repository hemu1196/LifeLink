from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import Optional, List
from datetime import datetime

# --- AUTH SCHEMAS ---
class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, description="Password must be at least 8 characters")
    role: str = Field(..., description="Role must be one of: donor, hospital, blood_bank")
    name: Optional[str] = None
    blood_group: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    phone: Optional[str] = None
    city: Optional[str] = None
    area: Optional[str] = None
    license_number: Optional[str] = None
    hospital_type: Optional[str] = None
    address: Optional[str] = None
    contact_person: Optional[str] = None
    emergency_contact: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str
    role: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user_id: int
    email: str
    profile: Optional[dict] = None

class PasswordResetRequest(BaseModel):
    email: EmailStr
    new_password: str = Field(..., min_length=8)

# --- DONOR SCHEMAS ---
class DonorUpdate(BaseModel):
    name: str
    phone: str
    city: str
    area: Optional[str] = ""
    last_donation: Optional[str] = ""
    availability: Optional[str] = "AVAILABLE"
    date_of_birth: Optional[str] = None

class DonorOut(BaseModel):
    id: int
    user_id: int
    name: str
    blood_group: str
    age: Optional[int] = None
    gender: Optional[str] = None
    phone: str
    city: str
    area: Optional[str] = None
    last_donation: Optional[str] = None
    availability: str
    date_of_birth: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

# --- HOSPITAL SCHEMAS ---
class HospitalOut(BaseModel):
    id: int
    user_id: int
    hospital_name: str
    license_number: str
    hospital_type: Optional[str] = None
    address: Optional[str] = None
    city: str
    contact_person: Optional[str] = None
    phone: str
    emergency_contact: Optional[str] = None
    verification_status: str
    rejection_reason: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class HospitalVerifyAction(BaseModel):
    status: str = Field(..., description="VERIFIED or REJECTED")
    rejection_reason: Optional[str] = None

# --- BLOOD BANK SCHEMAS ---
class BloodBankOut(BaseModel):
    id: int
    user_id: int
    name: str
    license_number: Optional[str] = None
    address: Optional[str] = None
    city: str
    contact_person: Optional[str] = None
    phone: str
    verification_status: str
    rejection_reason: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class BloodBankVerifyAction(BaseModel):
    status: str = Field(..., description="VERIFIED or REJECTED")
    rejection_reason: Optional[str] = None

# --- BLOOD REQUEST SCHEMAS ---
class BloodRequestCreate(BaseModel):
    patient_reference: str = Field(..., min_length=2)
    blood_group: str
    component_type: Optional[str] = "WHOLE_BLOOD"
    units_required: int = Field(..., gt=0, description="Units required must be greater than zero")
    priority: str = Field(..., description="CRITICAL, URGENT, or NORMAL")
    required_date: str
    location: str
    contact_dept: str
    notes: Optional[str] = None

class BloodRequestOut(BaseModel):
    id: int
    hospital_id: int
    hospital_name: Optional[str] = None
    patient_reference: str
    blood_group: str
    component_type: Optional[str] = "WHOLE_BLOOD"
    units_required: int
    units_fulfilled: Optional[int] = 0
    priority: str
    required_date: str
    location: str
    contact_dept: Optional[str] = None
    notes: Optional[str] = None
    created_at: Optional[datetime] = None
    status: str
    response_count: Optional[int] = 0

    model_config = ConfigDict(from_attributes=True)

# --- DONOR RESPONSE SCHEMAS ---
class ResponseStatusUpdate(BaseModel):
    status: str = Field(..., description="ACCEPTED, CONTACTED, DECLINED, or COMPLETED")

class DonorResponseOut(BaseModel):
    id: int
    request_id: int
    donor_id: int
    donor_name: Optional[str] = None
    blood_group: Optional[str] = None
    phone: Optional[str] = None
    city: Optional[str] = None
    response_date: Optional[datetime] = None
    status: str
    patient_reference: Optional[str] = None
    hospital_name: Optional[str] = None
    required_date: Optional[str] = None
    location: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

# --- BLOOD INVENTORY SCHEMAS ---
class BloodInventoryCreate(BaseModel):
    blood_group: str
    component_type: Optional[str] = "WHOLE_BLOOD"
    units: int = Field(..., gt=0)
    collection_date: str
    expiry_date: str

class BloodInventoryOut(BaseModel):
    id: int
    blood_bank_id: int
    blood_bank_name: Optional[str] = None
    blood_group: str
    component_type: Optional[str] = "WHOLE_BLOOD"
    units: int
    collection_date: str
    expiry_date: str
    status: str

    model_config = ConfigDict(from_attributes=True)

# --- BLOOD RESERVATION SCHEMAS ---
class BloodReservationCreate(BaseModel):
    inventory_id: int
    request_id: Optional[int] = None
    units: int = Field(..., gt=0)
    notes: Optional[str] = None

class BloodReservationOut(BaseModel):
    id: int
    blood_bank_id: int
    inventory_id: int
    request_id: Optional[int] = None
    units: int
    status: str
    reserved_at: Optional[datetime] = None
    notes: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

# --- NOTIFICATION SCHEMAS ---
class NotificationOut(BaseModel):
    id: int
    user_id: int
    request_id: Optional[int] = None
    title: Optional[str] = None
    message: str
    created_at: Optional[datetime] = None
    read_status: int

    model_config = ConfigDict(from_attributes=True)

# --- AUDIT LOG SCHEMAS ---
class AuditLogOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    action: str
    entity_type: str
    entity_id: int
    details: Optional[str] = None
    ip_address: Optional[str] = None
    timestamp: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)
