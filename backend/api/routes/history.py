"""
Analysis History Route: /api/history
Stores real completed analyses in results/analysis_history.json.
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List

from fastapi import APIRouter

router = APIRouter(prefix="/history", tags=["Analysis History"])

PROJECT_ROOT = Path(__file__).resolve().parents[3]
HISTORY_FILE = PROJECT_ROOT / "results" / "analysis_history.json"


def load_history_records() -> List[Dict[str, Any]]:
    if not HISTORY_FILE.exists():
        return []
    try:
        return json.loads(HISTORY_FILE.read_text(encoding="utf-8"))
    except Exception:
        return []


def append_history_record(record: Dict[str, Any]) -> None:
    HISTORY_FILE.parent.mkdir(parents=True, exist_ok=True)
    records = load_history_records()
    records = [record] + [r for r in records if r.get("case_id") != record.get("case_id")]
    HISTORY_FILE.write_text(json.dumps(records[:100], indent=2), encoding="utf-8")


@router.get("")
async def get_history():
    cases = load_history_records()
    return {
        "total_cases": len(cases),
        "cases": cases,
    }
