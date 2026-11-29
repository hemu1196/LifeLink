from typing import Optional
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from backend.app.models.all_models import AuditLog

def log_audit(
    db: Session,
    action: str,
    entity_type: str,
    entity_id: int,
    user_id: Optional[int] = None,
    details: Optional[str] = None,
    ip_address: Optional[str] = None
) -> AuditLog:
    """Create a structured audit log entry for regulatory and administrative tracking."""
    log_entry = AuditLog(
        user_id=user_id,
        action=action.upper(),
        entity_type=entity_type.upper(),
        entity_id=entity_id,
        details=details,
        ip_address=ip_address,
        timestamp=datetime.now(timezone.utc)
    )
    db.add(log_entry)
    db.commit()
    return log_entry
