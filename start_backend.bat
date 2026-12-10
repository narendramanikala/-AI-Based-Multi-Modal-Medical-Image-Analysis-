@echo off
title MedScan-AI - Full Stack Server (UI + FastAPI)
set PYTHONUTF8=1
echo Starting Unified MedScan-AI Server on http://localhost:8000 ...
if exist ".venv\Scripts\python.exe" (
  .venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
) else (
  python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
)
pause
