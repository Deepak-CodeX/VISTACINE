import hashlib
import json
import logging
import time
from collections import OrderedDict
from collections.abc import Callable
from typing import Any, TypeVar

import redis.asyncio as redis_async
from pydantic import BaseModel, ValidationError
from redis.exceptions import RedisError

from app.core.enums import DataSourceMode

logger = logging.getLogger(__name__)

ModelT = TypeVar("ModelT", bound=BaseModel)


class MovieCache:
    """
    TTL cache for validated movie provider responses.

    Uses Redis when reachable and falls back transparently to a bounded
    in-memory LRU+TTL cache if Redis is unconfigured or unavailable.
    """

    def __init__(
        self,
        *,
        redis_url: str | None,
        ttl_seconds: int = 300,
        max_entries: int = 512,
        redis_client: Any | None = None,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._ttl_seconds = max(1, ttl_seconds)
        self._max_entries = max(1, max_entries)
        self._clock = clock
        self._memory: OrderedDict[str, tuple[float, str]] = OrderedDict()

        if redis_client is not None:
            self._redis: Any | None = redis_client
        elif redis_url and redis_url.strip():
            self._redis = redis_async.from_url(
                redis_url.strip(),
                decode_responses=True,
                socket_connect_timeout=0.5,
                socket_timeout=0.5,
            )
        else:
            self._redis = None

    @staticmethod
    def build_key(
        provider: DataSourceMode | str,
        namespace: str,
        params: dict[str, Any] | None = None,
    ) -> str:
        """Build a deterministic, provider-isolated cache key."""
        provider_key = provider.value if isinstance(provider, DataSourceMode) else str(provider)
        normalized = json.dumps(params or {}, sort_keys=True, separators=(",", ":"))
        digest = hashlib.sha256(normalized.encode("utf-8")).hexdigest()[:24]
        return f"vistacine:movies:{provider_key}:{namespace}:{digest}"

    def _get_from_memory(self, key: str) -> str | None:
        entry = self._memory.get(key)
        if entry is None:
            return None
        expires_at, payload = entry
        if self._clock() >= expires_at:
            self._memory.pop(key, None)
            return None
        self._memory.move_to_end(key)
        return payload

    def _set_in_memory(self, key: str, payload: str) -> None:
        expires_at = self._clock() + self._ttl_seconds
        if key in self._memory:
            self._memory.move_to_end(key)
        self._memory[key] = (expires_at, payload)
        while len(self._memory) > self._max_entries:
            self._memory.popitem(last=False)

    async def get_model(self, key: str, model_cls: type[ModelT]) -> ModelT | None:
        raw_payload: str | None = None

        if self._redis is not None:
            try:
                raw_payload = await self._redis.get(key)
            except (RedisError, OSError, TimeoutError):
                logger.warning("Redis read failed; falling back to in-memory movie cache.")
                raw_payload = self._get_from_memory(key)
        else:
            raw_payload = self._get_from_memory(key)

        if not raw_payload:
            return None

        try:
            return model_cls.model_validate_json(raw_payload)
        except ValidationError:
            self._memory.pop(key, None)
            return None

    async def set_model(self, key: str, model: BaseModel) -> None:
        payload = model.model_dump_json()

        if self._redis is not None:
            try:
                await self._redis.set(key, payload, ex=self._ttl_seconds)
                return
            except (RedisError, OSError, TimeoutError):
                logger.warning("Redis write failed; storing movie payload in memory fallback.")

        self._set_in_memory(key, payload)

    def clear_memory(self) -> None:
        """Clear in-memory fallback cache (primarily for deterministic tests)."""
        self._memory.clear()
