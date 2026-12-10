# Deployment Guide (`DEPLOY.md`)

The entire MedScan-AI full-stack application (React Vite UI + FastAPI `/api/*` + `/samples/*`) is unified on **one server (`backend.main:app`)** so a single public URL serves everything end-to-end.

---

## Option 1 — Instant Live Public Tunnel (`localhost.run` over SSH)
Start the unified backend + frontend server and expose it via OpenSSH:
```powershell
$env:PYTHONUTF8=1
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
# In a second terminal:
ssh -R 80:127.0.0.1:8000 nokey@localhost.run
```
*Note: The tunnel URL stays active while both background processes remain running.*

---

## Option 2 — Permanent Cloud Hosting (Render / Hugging Face Spaces / Railway)
1. **Render.com (1-click Docker via `render.yaml`):**
   - Push this repo to GitHub -> New **Blueprint** -> connect repo -> Render builds `Dockerfile` automatically and gives a permanent `https://<app>.onrender.com` link.
2. **Hugging Face Spaces (Docker Space):**
   - Create a new Docker Space -> push this repo (update `EXPOSE 7860` / `PORT=7860` or set `app_port: 8000` in Space `README.md`) -> live `https://huggingface.co/spaces/<user>/<space>` link.
