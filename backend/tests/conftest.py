import os
import sys

# Configure test database before any backend imports
TEST_DB_URL = os.getenv("DATABASE_URL_TEST", "postgresql://localhost:5432/lifelink_test")
os.environ["DATABASE_URL"] = TEST_DB_URL
os.environ["TESTING"] = "true"

# Ensure project root is in path
project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if project_root not in sys.path:
    sys.path.insert(0, project_root)

import pytest
from fastapi.testclient import TestClient

from backend.app.database import SessionLocal, engine
from backend.app.models.all_models import Base
from backend.app.main import app

@pytest.fixture(scope="session", autouse=True)
def initialize_test_database():
    """Ensure test database schema is created prior to test execution."""
    Base.metadata.create_all(bind=engine)
    yield

@pytest.fixture(scope="session")
def client():
    with TestClient(app) as test_client:
        yield test_client

@pytest.fixture(scope="function")
def db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()
