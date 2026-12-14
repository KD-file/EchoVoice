---
title: EchoVoice Backend
emoji: 🎤
colorFrom: indigo
colorTo: blue
sdk: gradio
app_port: 7860
pinned: false
license: mit
---

# EchoVoice Backend (Hugging Face Space, Gradio SDK)

FastAPI backend for the EchoVoice speech-practice app, served by uvicorn on
port 7860 from the standard backend code (`backend/app.py`): HuBERT
(fine-tuned, NumPy engine) transcription at `POST /api/transcribe`,
phonemization at `POST /api/phonemize`, accounts/OTP at `/api/auth/*`,
profiles/attempts at `/api/me/*`. Health check: `GET /api/health`.

The checkpoint is downloaded from the EchoVoice GitHub release on first
start (`fetch_model.py`). Configuration comes from Space **Secrets/Variables**
(Settings → Variables and secrets): `ECHOVOICE_DATABASE_URL` (Neon pooled
connection string) and the email transport (`RESEND_API_KEY` +
`ECHOVOICE_EMAIL_FROM`, or the `ECHOVOICE_SMTP_*` settings). The frontend is
hosted separately on Vercel; this Space is API-only.
