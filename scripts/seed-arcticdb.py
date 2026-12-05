"""Pre-warm Man Group ArcticDB with default US equities & ETFs daily OHLCV bars.

Usage:
    cd backend && .venv/Scripts/python.exe ../scripts/seed-arcticdb.py
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from jastx.data.yahoo import POPULAR_US_SYMBOLS, fetch_equity_ohlcv_with_meta


def main() -> None:
    end_dt = datetime.now(timezone.utc).date()
    start_dt = end_dt - timedelta(days=730)
    start_str, end_str = start_dt.isoformat(), end_dt.isoformat()

    print(f"Seeding Man Group ArcticDB ({start_str} -> {end_str})...")
    for item in POPULAR_US_SYMBOLS:
        sym = item["symbol"]
        try:
            df, meta = fetch_equity_ohlcv_with_meta(sym, start_str, end_str, use_cache=True)
            print(
                f"  [OK] {sym:<6} | bars={len(df):<4} | storage={meta.get('engine')} "
                f"v{meta.get('version', 0)} ({meta.get('latency_ms', 0)}ms)"
            )
        except Exception as exc:
            print(f"  [ERR] {sym:<6} | {exc}")


if __name__ == "__main__":
    main()
