"""Man Group ArcticDB versioned financial time-series storage layer."""

from __future__ import annotations

import time
from pathlib import Path
from typing import Any

import arcticdb as adb
import pandas as pd

from jastx.config import settings

_ARCTIC_LIB = None


def _get_library():
    global _ARCTIC_LIB
    if _ARCTIC_LIB is None:
        db_dir = Path(settings.data_cache_dir) / "arcticdb"
        db_dir.mkdir(parents=True, exist_ok=True)
        uri = f"lmdb://{db_dir.as_posix()}"
        ac = adb.Arctic(uri)
        if "us_equities" not in ac.list_libraries():
            ac.create_library("us_equities")
        _ARCTIC_LIB = ac["us_equities"]
    return _ARCTIC_LIB


def read_ohlcv_from_arctic(key: str) -> tuple[pd.DataFrame | None, dict[str, Any]]:
    """Read versioned OHLCV DataFrame from Man Group ArcticDB with latency telemetry."""
    t0 = time.perf_counter()
    try:
        lib = _get_library()
        if not lib.has_symbol(key):
            return None, {"engine": "ArcticDB", "hit": False, "latency_ms": round((time.perf_counter() - t0) * 1000, 2)}
        item = lib.read(key)
        elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
        return item.data, {
            "engine": "ArcticDB",
            "hit": True,
            "version": int(item.version),
            "latency_ms": elapsed_ms,
        }
    except Exception:
        return None, {"engine": "ArcticDB", "hit": False, "latency_ms": round((time.perf_counter() - t0) * 1000, 2)}


def write_ohlcv_to_arctic(key: str, df: pd.DataFrame) -> dict[str, Any]:
    """Persist OHLCV DataFrame to Man Group ArcticDB with automatic versioning."""
    t0 = time.perf_counter()
    try:
        lib = _get_library()
        item = lib.write(key, df)
        elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
        return {
            "engine": "ArcticDB",
            "hit": False,
            "version": int(item.version),
            "latency_ms": elapsed_ms,
        }
    except Exception:
        return {"engine": "ParquetFallback", "hit": False, "latency_ms": round((time.perf_counter() - t0) * 1000, 2)}
