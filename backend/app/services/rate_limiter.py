import time
from collections import defaultdict, deque
from fastapi import HTTPException, Request, status

_REQUEST_BUCKETS: dict[str, deque[float]] = defaultdict(deque)


def rate_limit(max_requests: int = 30, window_seconds: int = 60):
    """Lightweight sliding-window rate limiter dependency for sensitive API endpoints."""

    def _dependency(request: Request):
        client_ip = request.client.host if request.client else "unknown"
        key = f"{client_ip}:{request.url.path}"
        now = time.time()
        bucket = _REQUEST_BUCKETS[key]

        while bucket and now - bucket[0] > window_seconds:
            bucket.popleft()

        if len(bucket) >= max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please wait a moment and try again.",
                headers={"Retry-After": str(window_seconds)},
            )

        bucket.append(now)

    return _dependency
