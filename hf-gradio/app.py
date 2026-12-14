"""Hugging Face Gradio Space entrypoint for the EchoVoice backend.

A Gradio Space normally serves a Gradio UI; this launcher instead downloads
the HuBERT checkpoint (once per container start) and serves the project's
FastAPI backend with uvicorn on port 7860. The Space proxy forwards board
traffic to that port, so the API behaves exactly like the local/Render
backend. The frontend (Vercel) talks to it as a plain cross-origin API.
"""

import importlib.util
import os
import sys

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(BASE_DIR, "backend")
MODEL_DIR = os.path.join(BASE_DIR, "asr-model")

sys.path.insert(0, BACKEND_DIR)
os.environ.setdefault("ECHOVOICE_MODEL_DIR", MODEL_DIR)
os.environ.setdefault("ECHOVOICE_ENABLE_ASR", "1")
os.environ.setdefault("ECHOVOICE_ASR_ENGINE", "numpy")


# ZeroGPU Spaces refuse to start without at least one @spaces.GPU function
# ("No @spaces.GPU function detected during startup"). Inference here runs
# on CPU via uvicorn, so this probe is never called - it only needs to exist.
try:
    import spaces as _spaces

    @_spaces.GPU
    def _gpu_probe():
        return "ok"
except Exception:
    pass


def _ensure_model() -> None:
    marker = os.path.join(MODEL_DIR, "model.safetensors")
    if os.path.isfile(marker) and os.path.getsize(marker) > 100 * 1024 * 1024:
        print("EchoVoice checkpoint already present, skipping download.", flush=True)
        return
    print("Downloading EchoVoice checkpoint from the GitHub release...", flush=True)
    import fetch_model

    os.makedirs(MODEL_DIR, exist_ok=True)
    for name in fetch_model.FILES:
        target = os.path.join(MODEL_DIR, name)
        if os.path.isfile(target) and os.path.getsize(target) > 0:
            print(f"skip {name} (already present)", flush=True)
            continue
        url = f"https://github.com/{fetch_model.REPO}/releases/download/{fetch_model.TAG}/{name}"
        fetch_model.download(url, target)
    print("EchoVoice checkpoint ready.", flush=True)


_ensure_model()

# Load backend/app.py under a distinct module name (the Space entrypoint is
# also called app.py, so a plain `import app` would find this launcher).
_spec = importlib.util.spec_from_file_location(
    "echo_backend", os.path.join(BACKEND_DIR, "app.py")
)
_backend = importlib.util.module_from_spec(_spec)
sys.modules["echo_backend"] = _backend
_spec.loader.exec_module(_backend)

app = _backend.app

if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", "7860"))
    uvicorn.run(app, host="0.0.0.0", port=port)
