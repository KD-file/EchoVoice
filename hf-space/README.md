---
title: EchoVoice Backend
emoji: 🎤
colorFrom: indigo
colorTo: sky
sdk: docker
app_port: 7860
pinned: false
license: mit
---

# EchoVoice Backend (Hugging Face Space)

FastAPI backend for the EchoVoice speech-practice app: HuBERT (fine-tuned,
NumPy engine) transcription at `POST /api/transcribe`, phonemization at
`POST /api/phonemize`, and the account/profile/attempt APIs under
`/api/auth/*` and `/api/me/*`. Health check: `GET /api/health`.

Configuration comes from Space **Secrets/Variables** (Settings → Variables
and secrets), notably `ECHOVOICE_DATABASE_URL` (Neon pooled connection
string) and the email transport (`RESEND_API_KEY` +
`ECHOVOICE_EMAIL_FROM`, or the `ECHOVOICE_SMTP_*` settings). The frontend is
hosted separately on Vercel; this Space is API-only.

The checkpoint is downloaded from the EchoVoice GitHub release during the
Docker build (`fetch_model.py`), so restarts do not re-download it.
