# EchoVoice

Self-Supervised Acoustic Modeling for Phoneme-Level Error Detection in Children's Speech

EchoVoice is a phoneme-level speech assessment web app for children. A child
practices a target word from a curated word bank, records their attempt, and
the app transcribes it with a fine-tuned **HuBERT** acoustic model and scores
pronunciation using Levenshtein alignment — reporting a pronunciation accuracy
score (`Sacc`), **Word Error Rate (WER)**, **Phoneme Error Rate (PER)**, and a
phoneme-by-phoneme breakdown — then aggregates everything into a downloadable
PDF report.

- Frontend: single-page app (`index.html` + `script.js`) whose source lives in
  `Source_Code/frontend/` — `core.js` plus one `*_page.js` file per screen
  (`home_page.js`, `session_history_page.js`, `profile_page.js`,
  `summary_report_page.js`, `settings_page.js`, and the auth/practice screens)
- Backend: FastAPI service (`Source_Code/backend/app.py`) exposing an ASR API
  backed by a HuBERT model fine-tuned on pediatric speech (PERCEPT-GFTA corpus)
- Training: `Source_Code/hubert_percept_final (1).py` (runs in Google Colab)

## Repository layout

| Folder | Contents |
|---|---|
| `Source_Code/backend/` | FastAPI ASR service (`app.py`, `hubert_numpy.py`, `phonemes.json`) + runtime SQLite DB |
| `Source_Code/frontend/` | Frontend shell (`index.html`, `script.js`, `core.js`) + one `*_page.js` file per screen |
| `Source_Code/asr-model/` | Fine-tuned HuBERT checkpoint — **not in Git** (≈1.2 GB), see below |
| `Documentation/` | SAD docs (DFD, structured chart, HIPO, structured English, pseudocode, ERD, data dictionary) + config management plan |
| `Data_Schema/` | `schema.sql`, `word_bank.json`, sample attempt + API payload examples |
| `Dependencies_Environment/` | `requirements.txt` |
| `Build_Config_Scripts/` | PowerShell setup/run scripts, ffmpeg installer, checkpoint export snippet, env templates |

## Quick start (Windows)

1. **Install dependencies**

   ```powershell
   .\Build_Config_Scripts\setup_env.ps1
   ```

2. **Get the fine-tuned checkpoint** into `Source_Code/asr-model/` (export it
   via `Build_Config_Scripts/export_checkpoint.py` from the Colab notebook, or
   download the published weights):

   ```powershell
   python Build_Config_Scripts\fetch_model.py
   ```

   If present, the backend loads it; otherwise it falls back to the base
   `facebook/hubert-large-ls960-ft` weights (worse accuracy — not trained on
   children's speech).

   > The checkpoint is about 1.2 GB, which exceeds GitHub's 100 MB per-file
   > limit, so `Source_Code/asr-model/` is listed in `.gitignore` and is not
   > part of the Git history. It is distributed as the `asr-model-v1` GitHub
   > release instead; set `ECHOVOICE_MODEL_DIR` if you keep it elsewhere.

3. **Configure** (optional)

   Copy `Build_Config_Scripts/echovoice.env.example` to
   `Build_Config_Scripts/echovoice.env` and adjust the model path, CORS
   origins, port, and database path. `run_backend.ps1` loads this file
   automatically. Child profiles are saved to
   `Source_Code/backend/echovoice.db` (a SQLite file) unless
   `ECHOVOICE_DB_PATH` is overridden.

4. **Start the backend** (FastAPI ASR service on `http://localhost:8000`)

   ```powershell
   .\Build_Config_Scripts\run_backend.ps1
   ```

   Verify it: open `http://localhost:8000/api/health`.

5. **Serve the frontend** (single-page app on `http://localhost:5500`)

   > The frontend is a static `index.html` (ES modules) and does not need a
   > build step. Use the bundled server so edits are never hidden by the
   > browser cache:

   ```powershell
   python Build_Config_Scripts/serve_frontend.py 5500 --directory Source_Code/frontend
   ```

   Then open `http://localhost:5500/index.html` in Chrome/Edge. The page
   checks the backend at startup and shows a banner if it can't reach it.

### Run the frontend only (no backend)

Accounts, word practice and reports all need the backend, so without it the app
stays on the login screen (the server check fails and shows an error). This
mode is only useful for tweaking the login/signup markup and Tailwind styling.

```powershell
python Build_Config_Scripts/serve_frontend.py 5500 --directory Source_Code/frontend
```

Open `http://localhost:5500/index.html`. The bundled server sends `no-store`
headers, so a normal reload always picks up edited JS files.


## API

| Endpoint | Description |
|---|---|
| `GET /api/health` | Service + model status (`device`, `model_source`, `fine_tuned`, `engine`) |
| `POST /api/transcribe` | Multipart `audio` upload → `{ "transcript", "model_source", "fine_tuned" }` |
| `POST /api/auth/signup` | Create an account (`{ email, username, password }`) → bearer token + profile + attempts |
| `POST /api/auth/login` | Log in with username + password → bearer token + profile + attempts |
| `POST /api/auth/logout` | Revoke the current bearer token |
| `GET /api/auth/me` | Current account, profile and practice attempts |
| `PUT /api/me/profile` | Update the logged-in learner profile |
| `GET /api/me/attempts` | List this account's practice attempts |
| `POST /api/me/attempts` | Save one practice attempt |
| `DELETE /api/me/attempts` | Clear this account's practice attempts |
| `POST /api/profile` | Create/update a child profile (`{ name, age_years?, session_date?, child_id? }`), records a session |
| `GET /api/profile` | Latest saved child profile + latest session |
| `GET /api/profiles` | List all saved child profiles |

## Accounts

Practice data belongs to an account, so two children can share one computer
without sharing progress.

- Sign up with an email, username and password (6+ characters), then log in.
  The browser remembers a random bearer token (30-day expiry), so a refresh
  stays logged in; **Exit → Log out** revokes it.
- Passwords are stored as salted PBKDF2-SHA256 hashes (210k iterations).
  The database only holds a SHA-256 of each login token.
- Profiles and attempts live in SQLite (`app_user`, `auth_session`,
  `user_profile`, `user_attempt`) under `ECHOVOICE_DB_PATH`, not in the
  browser, so the same account works from any browser that can reach the
  backend.

## Star scoring

The feedback screen converts pronunciation accuracy (Sacc) into stars:

| Accuracy | Stars | Message |
|---|---|---|
| 78–100 | ⭐⭐⭐ | Very Good! |
| 52–77 | ⭐⭐ | Good Job! |
| 26–51 | ⭐ | Nice Try! |
| 0–25 | 0 | Let's Try Again! (with replay prompt) |

## Configuration

All settings are environment variables (see `Build_Config_Scripts/echovoice.env`):

| Variable | Default | Purpose |
|---|---|---|
| `ECHOVOICE_MODEL_DIR` | `Source_Code/asr-model` | Fine-tuned checkpoint path (not in Git) |
| `ECHOVOICE_ASR_ENGINE` | `numpy` | `numpy`, `torch`, or `auto` — which HuBERT engine runs |
| `ECHOVOICE_CORS_ORIGINS` | `*` | Allowed frontend origins |
| `ECHOVOICE_DB_PATH` | `Source_Code/backend/echovoice.db` | SQLite database for saved child profiles |
| `PORT` | `8000` | Backend listen port |

## Documentation

- `Documentation/README.md` — system analysis & design overview
- `Documentation/README_backend.md` — backend setup and ASR API details
- `Documentation/01_DFD.md` … `08_configuration_management_plan.md` — full SAD
  documentation set

## Team

Kurt Daryl M. Nievera &bull; Kate Ann H. Cerezo &bull; Maica Jenish M. Doctolero &bull;
Rolando Jr. T. Gonzales &bull; Jefferson S. Paglingayen