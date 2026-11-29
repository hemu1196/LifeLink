import os
from typing import List
from pathlib import Path

# Load .env file if present
ENV_PATH = Path(__file__).resolve().parent.parent / ".env"
if ENV_PATH.exists():
    with open(ENV_PATH) as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, val = line.split("=", 1)
                os.environ.setdefault(key.strip(), val.strip())

ENVIRONMENT = os.getenv("ENVIRONMENT", "development")

RAW_DB_URL = os.getenv("DATABASE_URL", "postgresql://localhost:5432/lifelink")
if RAW_DB_URL.startswith("postgres://"):
    DATABASE_URL = RAW_DB_URL.replace("postgres://", "postgresql://", 1)
else:
    DATABASE_URL = RAW_DB_URL

# Security Configuration
SECRET_KEY = os.getenv("SECRET_KEY", "lifelink_prod_jwt_secret_change_me_in_render_2026")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440")) # 24 hours

# CORS Configuration
FRONTEND_URL = os.getenv("FRONTEND_URL", "https://lifelink-theta-sand.vercel.app").rstrip("/")
DEFAULT_CORS = (
    "https://lifelink-theta-sand.vercel.app,"
    "https://lifelink-web.onrender.com,"
    "http://localhost:3000,"
    "http://localhost:5173,"
    "http://127.0.0.1:3000,"
    "http://127.0.0.1:5173"
)
raw_cors = os.getenv("CORS_ORIGINS", DEFAULT_CORS)
CORS_ORIGINS: List[str] = [origin.strip().rstrip("/") for origin in raw_cors.split(",") if origin.strip()]
for origin in [FRONTEND_URL, "https://lifelink-theta-sand.vercel.app", "https://lifelink-web.onrender.com"]:
    if origin and origin not in CORS_ORIGINS:
        CORS_ORIGINS.append(origin)

# Initial Admin Bootstrap defaults (can be set via env or CLI)
INITIAL_ADMIN_EMAIL = os.getenv("INITIAL_ADMIN_EMAIL", "admin@lifelink.com")
INITIAL_ADMIN_PASSWORD = os.getenv("INITIAL_ADMIN_PASSWORD", "AdminSecurePass2026!")
