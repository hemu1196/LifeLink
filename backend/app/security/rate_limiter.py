import time
import os
from collections import defaultdict
from threading import Lock

class RateLimiter:
    """Thread-safe sliding window rate limiter for sensitive endpoints like authentication."""

    def __init__(self, max_attempts: int = 5, window_seconds: int = 300):
        self.max_attempts = max_attempts
        self.window_seconds = window_seconds
        self._lock = Lock()
        self._attempts = defaultdict(list)

    def is_rate_limited(self, key: str) -> bool:
        if os.getenv("TESTING", "").lower() in ("1", "true"):
            return False

        now = time.time()
        with self._lock:
            # Purge timestamps outside the window
            valid_timestamps = [t for t in self._attempts[key] if now - t < self.window_seconds]
            self._attempts[key] = valid_timestamps
            return len(valid_timestamps) >= self.max_attempts

    def record_failure(self, key: str):
        if os.getenv("TESTING", "").lower() in ("1", "true"):
            return

        now = time.time()
        with self._lock:
            self._attempts[key].append(now)

    def record_success(self, key: str):
        with self._lock:
            if key in self._attempts:
                del self._attempts[key]

    def reset(self):
        with self._lock:
            self._attempts.clear()

# Global singleton for login rate limiting
login_rate_limiter = RateLimiter(max_attempts=5, window_seconds=300)
