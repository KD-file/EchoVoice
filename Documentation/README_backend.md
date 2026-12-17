# EchoVoice ASR Backend

A small FastAPI service that puts the HuBERT model fine-tuned in
`hubert_percept_final.py` (PERCEPT-GFTA children's speech) behind an HTTP API,
so `index.html` can send a recorded audio clip and get back a transcript
instead of relying on the browser's built-in Web Speech API.

```
Browser (index.html)  --MediaRecorder audio-->  POST /api/transcribe  -->  HuBERT (fine-tuned)  -->  {"transcript": "..."}
```

Everything downstream of the transcript — WER, PER, phoneme alignment,
history, the PDF report — runs client-side in `index.html`, exactly as
before. The backend turns audio into text with the child-speech model
instead of a generic browser ASR, and owns accounts and saved progress, so
a child's attempts follow the login rather than the browser (see
[Accounts and saved progress](#6-accounts-and-saved-progress)).

## 1. Get the fine-tuned checkpoint out of the notebook

`hubert_percept_final.py` trains with:

```python
training_args = TrainingArguments(output_dir="./asr-model", ...)
trainer = Trainer(model=model, args=training_args, ...)
trainer.train()
```

`load_best_model_at_end=True` means the best checkpoint is already loaded
into `trainer.model` after `trainer.train()` finishes. Add this once, at the
end of the notebook (before/after evaluation), to save a clean, loadable
checkpoint:

```python
trainer.save_model("./asr-model")       # weights + config
processor.save_pretrained("./asr-model")  # tokenizer/feature extractor
```

Then download the whole `./asr-model` folder from Colab (zip it, or copy it
to Google Drive) onto the machine that will run this backend, as
`Source_Code/asr-model/`. The already-trained weights are also published as
the `asr-model-v1` GitHub release, so on Windows you can fetch them with:

```powershell
python Build_Config_Scripts\fetch_model.py
```

> This folder is about 1.2 GB, over GitHub's 100 MB per-file limit, so it is
> ignored by Git and is not included in the repository. After cloning, copy it
> in manually or point `ECHOVOICE_MODEL_DIR` at wherever it already lives.

## 2. Install dependencies

```bash
cd Source_Code/backend                      # app.py lives here
python -m venv ../../.venv && source ../../.venv/bin/activate   # optional but recommended
pip install -r ../../Dependencies_Environment/requirements.txt
```

You'll also need `ffmpeg` on the system PATH (used to decode the
webm/opus audio the browser records):

```bash
# Debian/Ubuntu
sudo apt-get install -y ffmpeg
# macOS
brew install ffmpeg
```

## 3. Run the server

```bash
export ECHOVOICE_MODEL_DIR=../asr-model   # the folder from step 1
export ECHOVOICE_ASR_ENGINE=numpy         # default; torch/auto to prefer transformers
export ECHOVOICE_CORS_ORIGINS="*"   # or e.g. "https://your-frontend-domain.com"
uvicorn app:app --host 0.0.0.0 --port 8000   # run from inside Source_Code/backend/
```

If `ECHOVOICE_MODEL_DIR` isn't set or doesn't contain a checkpoint, the
server logs a warning and falls back to the public
`facebook/hubert-large-ls960-ft` weights so it still starts up — but those
weights were **not** trained on children's speech, so transcripts will be
noticeably worse. Always point it at your fine-tuned checkpoint for real use.

Check it's up:

```bash
curl http://localhost:8000/api/health
# {"status":"ok","engine":"numpy","device":"cpu (numpy)","model_source":"/abs/path/asr-model","fine_tuned":true}
```

## 4. Point the frontend at it

The frontend calls this API from `Source_Code/frontend/core.js`:

```js
const ECHOVOICE_BACKEND_URL = `${location.protocol}//${location.hostname || '127.0.0.1'}:8000`;
```

That means opening the app on `localhost:5500` or `127.0.0.1:5500` both reach
the backend on the same host at port 8000. If you deploy the backend
elsewhere (e.g. an EC2/Render/Fly.io URL), change that line to its URL. If the
frontend is served from a different origin than the backend, make sure
`ECHOVOICE_CORS_ORIGINS` on the server includes that origin.

## 5. Deploying

- **GPU strongly recommended** for low-latency inference with HuBERT-Large;
  CPU works but each transcription can take a few seconds.
- Put this behind HTTPS (e.g. via a reverse proxy like nginx/Caddy, or a
  managed host) before using it outside `localhost`, since the manuscript's
  data-handling requirements call for TLS in transit.
- Audio uploads are analysed in memory and never written to disk. What *is*
  stored is the SQLite database at `ECHOVOICE_DB_PATH`
  (`Source_Code/backend/echovoice.db` by default): accounts, login sessions,
  learner profiles and practice attempts. Back that file up with the rest of
  the project; deleting it removes every account.

## 6. Accounts and saved progress

The frontend cannot be used without an account. Signing up stores a salted
PBKDF2-SHA256 password hash in `app_user` and returns a random bearer token;
only its SHA-256 is kept in `auth_session`, with a 30-day expiry. Every
`/api/me/*` request is scoped to the token's user, so two children on one
computer see only their own profile and attempts.

| Table | Holds |
|---|---|
| `app_user` | `user_id`, unique username/email, password hash |
| `auth_session` | token hash, user, expiry |
| `user_profile` | display name, age, gender, birthdate |
| `user_attempt` | word, accuracy, stars, transcript, PER/WER, timestamp |

## API reference

### `POST /api/auth/signup`
`{ "email", "username", "password" }` → `201` with a bearer token, the
account, its profile and attempts. Duplicate usernames/emails return `409`,
invalid input `400`.

### `POST /api/auth/login`
`{ "username", "password" }` → `200` with a fresh bearer token. Wrong
credentials return `401`.

### `POST /api/auth/logout`
Revokes the token in the `Authorization: Bearer <token>` header.

### `GET /api/auth/me`
Returns the account, profile and attempts for the token.

### `PUT /api/me/profile` · `GET/POST/DELETE /api/me/attempts`
Update the learner profile, list attempts, append one attempt
(`{ word_id, accuracy, stars, heard, per?, wer?, ts? }`) or clear them.
All require a valid bearer token.

### `GET /api/health`
Returns service status, inference device, which model is loaded, and whether
it's the fine-tuned checkpoint or the fallback base model.

### `POST /api/transcribe`
Multipart form upload, field name `audio` (any format ffmpeg/soundfile can
decode — webm, ogg, wav, m4a, ...).

Response:
```json
{
  "transcript": "kaet",
  "model_source": "/abs/path/asr-model",
  "fine_tuned": true
}
```

Errors return `400` with a `detail` message (e.g. empty upload, undecodable
audio).
