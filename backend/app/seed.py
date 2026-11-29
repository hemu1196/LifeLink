import os
import sys
from datetime import datetime, timedelta
from backend.app.database import engine, Base, SessionLocal
from backend.app.models.all_models import (
    User, Donor, Hospital, BloodBank, BloodRequest, DonorResponse, Donation, BloodInventory, Notification
)
from backend.app.security.auth import hash_password
from backend.app.config import ENVIRONMENT, INITIAL_ADMIN_EMAIL, INITIAL_ADMIN_PASSWORD

def seed_backend_db():
    if ENVIRONMENT == "production" or os.getenv("ENVIRONMENT") == "production":
        raise RuntimeError("Database demo seeding is strictly prohibited in production environments.")

    db = SessionLocal()
    try:
        if db.query(User).count() > 0:
            print("Database already contains user records. Skipping test seed.")
            return

        print("Provisioning initial test environment...")

        # 1. ADMIN USER
        admin_user = User(
            email=INITIAL_ADMIN_EMAIL or "admin@lifelink.com",
            hashed_password=hash_password(INITIAL_ADMIN_PASSWORD or "AdminSecurePassword123!"),
            role="admin",
            status="ACTIVE"
        )
        db.add(admin_user)
        db.commit()
        print("Test administrator account provisioned.")
    finally:
        db.close()

if __name__ == "__main__":
    seed_backend_db()
