import argparse
import sys
import getpass
from backend.app.database import SessionLocal
from backend.app.models.all_models import User
from backend.app.security.auth import hash_password
from backend.app.config import INITIAL_ADMIN_EMAIL, INITIAL_ADMIN_PASSWORD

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

def main():
    parser = argparse.ArgumentParser(description="LifeLink Backend Management CLI")
    subparsers = parser.add_subparsers(dest="command", help="Available commands")

    # create-admin command
    admin_parser = subparsers.add_parser("create-admin", help="Create or update an admin user")
    admin_parser.add_argument("--email", required=False, help="Admin email address")
    admin_parser.add_argument("--password", required=False, help="Admin password (min 8 chars)")

    # bootstrap-admin command
    subparsers.add_parser("bootstrap-admin", help="Bootstrap admin from environment configuration")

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
    else:
        parser.print_help()

if __name__ == "__main__":
    main()
