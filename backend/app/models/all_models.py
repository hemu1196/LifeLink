from sqlalchemy import (
    Column, Integer, String, Float, ForeignKey, DateTime, Text,
    UniqueConstraint, CheckConstraint, func
)
from sqlalchemy.orm import relationship
from backend.app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False)  # donor, hospital, blood_bank, admin
    status = Column(String(50), default="ACTIVE")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    donor = relationship("Donor", back_populates="user", uselist=False, cascade="all, delete-orphan")
    hospital = relationship("Hospital", back_populates="user", uselist=False, cascade="all, delete-orphan")
    blood_bank = relationship("BloodBank", back_populates="user", uselist=False, cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="user")


class Donor(Base):
    __tablename__ = "donors"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    name = Column(String(255), nullable=False)
    blood_group = Column(String(10), nullable=False, index=True)
    age = Column(Integer, nullable=True)
    gender = Column(String(20), nullable=True)
    phone = Column(String(50), nullable=False)
    city = Column(String(100), nullable=False, index=True)
    area = Column(String(100), nullable=True)
    last_donation = Column(String(50), default="")
    availability = Column(String(50), default="AVAILABLE")
    date_of_birth = Column(String(50), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)

    user = relationship("User", back_populates="donor")
    responses = relationship("DonorResponse", back_populates="donor", cascade="all, delete-orphan")
    donations = relationship("Donation", back_populates="donor")


class Hospital(Base):
    __tablename__ = "hospitals"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    hospital_name = Column(String(255), nullable=False)
    license_number = Column(String(100), unique=True, nullable=False, index=True)
    hospital_type = Column(String(100), nullable=True)
    address = Column(String(255), nullable=True)
    city = Column(String(100), nullable=False, index=True)
    contact_person = Column(String(255), nullable=True)
    phone = Column(String(50), nullable=False)
    emergency_contact = Column(String(50), nullable=True)
    verification_status = Column(String(50), default="PENDING", index=True)  # PENDING, VERIFIED, REJECTED
    rejection_reason = Column(Text, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)

    user = relationship("User", back_populates="hospital")
    requests = relationship("BloodRequest", back_populates="hospital", cascade="all, delete-orphan")
    donations = relationship("Donation", back_populates="hospital")


class BloodBank(Base):
    __tablename__ = "blood_banks"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    name = Column(String(255), nullable=False)
    license_number = Column(String(100), unique=True, nullable=False, index=True)
    address = Column(String(255), nullable=True)
    city = Column(String(100), nullable=False, index=True)
    contact_person = Column(String(255), nullable=True)
    phone = Column(String(50), nullable=False)
    verification_status = Column(String(50), default="PENDING", index=True)  # Defaults to PENDING for admin review
    rejection_reason = Column(Text, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)

    user = relationship("User", back_populates="blood_bank")
    inventory = relationship("BloodInventory", back_populates="blood_bank", cascade="all, delete-orphan")
    reservations = relationship("BloodReservation", back_populates="blood_bank", cascade="all, delete-orphan")


class BloodRequest(Base):
    __tablename__ = "blood_requests"

    id = Column(Integer, primary_key=True, index=True)
    hospital_id = Column(Integer, ForeignKey("hospitals.id", ondelete="CASCADE"), nullable=False, index=True)
    patient_reference = Column(String(100), nullable=False, index=True)
    blood_group = Column(String(10), nullable=False, index=True)
    component_type = Column(String(50), default="WHOLE_BLOOD")  # WHOLE_BLOOD, PACKED_RED_CELLS, PLATELETS, PLASMA, CRYOPRECIPITATE
    units_required = Column(Integer, nullable=False)
    units_fulfilled = Column(Integer, default=0)
    priority = Column(String(50), nullable=False, index=True)  # CRITICAL, URGENT, NORMAL
    required_date = Column(String(50), nullable=False)
    location = Column(String(255), nullable=False)
    contact_dept = Column(String(255), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    status = Column(String(50), default="ACTIVE", index=True)  # ACTIVE, FULFILLED, CANCELLED, EXPIRED

    hospital = relationship("Hospital", back_populates="requests")
    responses = relationship("DonorResponse", back_populates="request", cascade="all, delete-orphan")
    reservations = relationship("BloodReservation", back_populates="request")

    __table_args__ = (
        CheckConstraint("units_required > 0", name="chk_positive_units_required"),
    )


class DonorResponse(Base):
    __tablename__ = "donor_responses"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, ForeignKey("blood_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    donor_id = Column(Integer, ForeignKey("donors.id", ondelete="CASCADE"), nullable=False, index=True)
    response_date = Column(DateTime(timezone=True), server_default=func.now())
    status = Column(String(50), default="INTERESTED")  # INTERESTED, ACCEPTED, CONTACTED, DECLINED, COMPLETED, WITHDRAWN

    request = relationship("BloodRequest", back_populates="responses")
    donor = relationship("Donor", back_populates="responses")

    __table_args__ = (
        UniqueConstraint("request_id", "donor_id", name="uq_request_donor"),
    )


class Donation(Base):
    __tablename__ = "donations"

    id = Column(Integer, primary_key=True, index=True)
    donor_id = Column(Integer, ForeignKey("donors.id", ondelete="CASCADE"), nullable=False, index=True)
    hospital_id = Column(Integer, ForeignKey("hospitals.id", ondelete="SET NULL"), nullable=True)
    request_id = Column(Integer, ForeignKey("blood_requests.id", ondelete="SET NULL"), nullable=True)
    donation_date = Column(String(50), nullable=False)
    units = Column(Integer, default=1)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    donor = relationship("Donor", back_populates="donations")
    hospital = relationship("Hospital", back_populates="donations")


class BloodInventory(Base):
    __tablename__ = "blood_inventory"

    id = Column(Integer, primary_key=True, index=True)
    blood_bank_id = Column(Integer, ForeignKey("blood_banks.id", ondelete="CASCADE"), nullable=False, index=True)
    donor_id = Column(Integer, ForeignKey("donors.id", ondelete="SET NULL"), nullable=True)
    blood_group = Column(String(10), nullable=False, index=True)
    component_type = Column(String(50), default="WHOLE_BLOOD", index=True)
    units = Column(Integer, default=1)
    collection_date = Column(String(50), nullable=False)
    expiry_date = Column(String(50), nullable=False, index=True)
    status = Column(String(50), default="AVAILABLE", index=True)  # AVAILABLE, RESERVED, EXPIRED, USED, DISCARDED
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    blood_bank = relationship("BloodBank", back_populates="inventory")
    reservations = relationship("BloodReservation", back_populates="inventory", cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint("units >= 0", name="chk_non_negative_inventory_units"),
    )


class BloodReservation(Base):
    __tablename__ = "blood_reservations"

    id = Column(Integer, primary_key=True, index=True)
    blood_bank_id = Column(Integer, ForeignKey("blood_banks.id", ondelete="CASCADE"), nullable=False, index=True)
    inventory_id = Column(Integer, ForeignKey("blood_inventory.id", ondelete="CASCADE"), nullable=False, index=True)
    request_id = Column(Integer, ForeignKey("blood_requests.id", ondelete="SET NULL"), nullable=True, index=True)
    units = Column(Integer, default=1)
    status = Column(String(50), default="RESERVED", index=True)  # RESERVED, RELEASED, FULFILLED, CANCELLED
    reserved_at = Column(DateTime(timezone=True), server_default=func.now())
    notes = Column(Text, nullable=True)

    blood_bank = relationship("BloodBank", back_populates="reservations")
    inventory = relationship("BloodInventory", back_populates="reservations")
    request = relationship("BloodRequest", back_populates="reservations")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    request_id = Column(Integer, nullable=True)
    title = Column(String(255), nullable=True)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    read_status = Column(Integer, default=0)  # 0 for unread, 1 for read

    user = relationship("User", back_populates="notifications")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    action = Column(String(100), nullable=False, index=True)
    entity_type = Column(String(100), nullable=False, index=True)
    entity_id = Column(Integer, nullable=False)
    details = Column(Text, nullable=True)
    ip_address = Column(String(100), nullable=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="audit_logs")
