import os
from fastapi import FastAPI, Depends, status, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import text

from backend.app.config import CORS_ORIGINS, ENVIRONMENT
from backend.app.database import get_db
from backend.app.routers import (
    auth, emergency_board, donor, hospital,
    blood_bank, admin, matching, analytics, notifications
)

app = FastAPI(
    title="LifeLink API - Emergency Blood Management Platform",
    description="Production REST API connecting Donors, Hospitals, Blood Banks, and Administrators.",
    version="2.0.0"
)

# Normalize duplicate /api/api paths from misconfigured clients before route dispatch
@app.middleware("http")
async def normalize_api_prefix_middleware(request: Request, call_next):
    path = request.scope.get("path", "")
    if path.startswith("/api/api/"):
        request.scope["path"] = path[4:]
    return await call_next(request)

# Configure CORS Middleware with strict explicit allowed origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=["*"],
)

# Register Routers
app.include_router(auth.router)
app.include_router(emergency_board.router)
app.include_router(donor.router)
app.include_router(hospital.router)
app.include_router(blood_bank.router)
app.include_router(admin.router)
app.include_router(matching.router)
app.include_router(analytics.router)
app.include_router(notifications.router)

@app.get("/", tags=["System"])
def root():
    return {
        "status": "online",
        "service": "LifeLink Emergency Blood Management System API",
        "version": "2.0.0",
        "environment": ENVIRONMENT,
        "docs_url": "/docs"
    }

@app.get("/health", tags=["System"])
def health_check(db: Session = Depends(get_db)):
    """Health check validating application and database connectivity."""
    try:
        db.execute(text("SELECT 1"))
        db_status = "healthy"
    except Exception as e:
        db_status = f"unhealthy: {str(e)}"

    return {
        "status": "healthy" if db_status == "healthy" else "degraded",
        "database": db_status,
        "environment": ENVIRONMENT
    }

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=port, reload=True)
