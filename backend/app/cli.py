import argparse
import sys
import getpass
try:
    from backend.app.database import SessionLocal
    from backend.app.models.all_models import User, Donor, Hospital, BloodBank
    from backend.app.security.auth import hash_password
    from backend.app.config import INITIAL_ADMIN_EMAIL, INITIAL_ADMIN_PASSWORD
except ImportError:
    from app.database import SessionLocal
    from app.models.all_models import User, Donor, Hospital, BloodBank
    from app.security.auth import hash_password
    from app.config import INITIAL_ADMIN_EMAIL, INITIAL_ADMIN_PASSWORD

def create_or_update_admin(email: str, password: str):
    """Create or update a secure administrator account with Argon2id credentials."""
    if not email or "@" not in email:
        print("Error: A valid email address is required.")
        sys.exit(1)
    if not password or len(password) < 8:
        print("Error: Password must be at least 8 characters.")
        sys.exit(1)

    db = SessionLocal()
    try:
        clean_email = email.lower().strip()
        user = db.query(User).filter(User.email == clean_email).first()
        hashed = hash_password(password)

        if user:
            user.hashed_password = hashed
            user.role = "admin"
            user.status = "ACTIVE"
            print(f"Updated existing user '{clean_email}' to administrator with new Argon2id credentials.")
        else:
            user = User(
                email=clean_email,
                hashed_password=hashed,
                role="admin",
                status="ACTIVE"
            )
            db.add(user)
            print(f"Created new administrator account '{clean_email}' with Argon2id credentials.")

        db.commit()
        print("Administrator account successfully configured.")
    except Exception as e:
        db.rollback()
        print(f"Failed to create/update administrator: {e}")
        sys.exit(1)
    finally:
        db.close()

def find_orphaned_users(db):
    """Identify any user records with donor/hospital/blood_bank roles lacking a corresponding profile row."""
    orphans = []

    # Donors without profile
    donor_orphans = db.query(User).filter(
        User.role == "donor",
        ~User.id.in_(db.query(Donor.user_id))
    ).all()
    for u in donor_orphans:
        orphans.append({
            "id": u.id,
            "email": u.email,
            "role": u.role,
            "status": u.status,
            "issue": "Missing Donor profile"
        })

    # Hospitals without profile
    hospital_orphans = db.query(User).filter(
        User.role == "hospital",
        ~User.id.in_(db.query(Hospital.user_id))
    ).all()
    for u in hospital_orphans:
        orphans.append({
            "id": u.id,
            "email": u.email,
            "role": u.role,
            "status": u.status,
            "issue": "Missing Hospital profile"
        })

    # Blood Banks without profile
    bb_orphans = db.query(User).filter(
        User.role == "blood_bank",
        ~User.id.in_(db.query(BloodBank.user_id))
    ).all()
    for u in bb_orphans:
        orphans.append({
            "id": u.id,
            "email": u.email,
            "role": u.role,
            "status": u.status,
            "issue": "Missing BloodBank profile"
        })

    return orphans


def audit_orphaned_users(delete: bool = False, confirm_delete: bool = False):
    """Audit database for orphaned user records. Never deletes unless explicitly requested and confirmed."""
    db = SessionLocal()
    try:
        orphans = find_orphaned_users(db)
        print("=" * 60)
        print("🔍 LifeLink Database Orphaned Records Audit")
        print("=" * 60)
        if not orphans:
            print("✓ Database integrity clean: 0 orphaned user records found.")
            return

        print(f"⚠️  Found {len(orphans)} orphaned user record(s):")
        for idx, o in enumerate(orphans, 1):
            print(f"  {idx}. [ID: {o['id']}] {o['email']} (Role: {o['role']}, Status: {o['status']}) -> {o['issue']}")

        if delete:
            if not confirm_delete:
                print("\nDeletion requested but '--confirm-delete' was omitted. No records were deleted.")
                return
            for o in orphans:
                db.query(User).filter(User.id == o["id"]).delete()
            db.commit()
            print(f"\n✓ Successfully removed {len(orphans)} orphaned user record(s).")
        else:
            print("\nAudit only mode. No records were modified or deleted.")
    except Exception as e:
        db.rollback()
        print(f"Audit failed with error: {e}")
    finally:
        db.close()


def main():
    parser = argparse.ArgumentParser(description="LifeLink Backend Management CLI")
    subparsers = parser.add_subparsers(dest="command", help="Available commands")

    # create-admin command
    admin_parser = subparsers.add_parser("create-admin", help="Create or update an admin user")
    admin_parser.add_argument("--email", required=False, help="Admin email address")
    admin_parser.add_argument("--password", required=False, help="Admin password (min 8 chars)")

    # bootstrap-admin command
    subparsers.add_parser("bootstrap-admin", help="Bootstrap admin from environment configuration")

    # audit-orphans command
    orphan_parser = subparsers.add_parser("audit-orphans", help="Audit database for orphaned user records")
    orphan_parser.add_argument("--delete", action="store_true", help="Delete identified orphaned records")
    orphan_parser.add_argument("--confirm-delete", action="store_true", help="Confirm deletion of orphaned records")

    args = parser.parse_args()

    if args.command == "create-admin":
        email = args.email
        if not email:
            email = input("Enter admin email address: ").strip()

        password = args.password
        if not password:
            password = getpass.getpass("Enter admin password (min 8 characters): ")
            confirm = getpass.getpass("Confirm admin password: ")
            if password != confirm:
                print("Error: Passwords do not match.")
                sys.exit(1)

        create_or_update_admin(email, password)
    elif args.command == "bootstrap-admin":
        print(f"Bootstrapping administrator from environment config: {INITIAL_ADMIN_EMAIL}")
        create_or_update_admin(INITIAL_ADMIN_EMAIL, INITIAL_ADMIN_PASSWORD)
    elif args.command == "audit-orphans":
        audit_orphaned_users(delete=args.delete, confirm_delete=args.confirm_delete)
    else:
        parser.print_help()

if __name__ == "__main__":
    main()
