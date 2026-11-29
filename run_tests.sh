#!/usr/bin/env bash
# LifeLink Unified Test Runner
# Run this from anywhere to execute the complete test suite.

set -e
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

echo "=================================================="
echo "🧪 Running LifeLink Backend Pytest Suite..."
echo "=================================================="
PYTHONPATH="$PROJECT_DIR" python3 -m pytest backend/tests -v "$@"
echo "✓ All backend tests passed successfully!"
