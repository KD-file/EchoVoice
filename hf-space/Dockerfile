# EchoVoice backend — Hugging Face Spaces (Docker) variant.
#
# The Space repository is the contents of hf-space/ (see
# Build_Config_Scripts/sync_hf_space.ps1). Differences from the repo-root
# Dockerfile (Render): flat layout and port 7860, which Spaces expects.
#
# The HuBERT checkpoint (~1.2 GB) is downloaded from the GitHub release
# during the build. CPU Basic Spaces (2 vCPU / 16 GB RAM) fit it easily.

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    NLTK_DATA=/usr/local/share/nltk_data \
    ECHOVOICE_ENABLE_ASR=1 \
    ECHOVOICE_ASR_ENGINE=numpy \
    ECHOVOICE_MODEL_DIR=/app/asr-model

WORKDIR /app

# ffmpeg decodes the browser's webm/opus recordings; libsndfile backs
# soundfile for wav/flac input.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg libsndfile1 curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements-deploy.txt /tmp/requirements-deploy.txt
RUN pip install --no-cache-dir -r /tmp/requirements-deploy.txt

# g2p_en needs NLTK's averaged-perceptron tagger and CMUdict. The old
# "averaged_perceptron_tagger" package prompts interactively in the NLTK
# downloader, so fetch the data files directly. NLTK reads the zips in place.
RUN mkdir -p "$NLTK_DATA/taggers" "$NLTK_DATA/corpora" \
    && curl -fsSL -o "$NLTK_DATA/taggers/averaged_perceptron_tagger.zip" \
       https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/taggers/averaged_perceptron_tagger.zip \
    && curl -fsSL -o "$NLTK_DATA/taggers/averaged_perceptron_tagger_eng.zip" \
       https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/taggers/averaged_perceptron_tagger_eng.zip \
    && curl -fsSL -o "$NLTK_DATA/corpora/cmudict.zip" \
       https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/corpora/cmudict.zip

COPY fetch_model.py /app/fetch_model.py

# Bake the checkpoint into the image BEFORE copying the backend sources, so
# ordinary code deploys reuse this cached layer instead of re-downloading
# 1.2 GB on every push.
RUN python /app/fetch_model.py --dest /app/asr-model \
    && python -c "import os; p='/app/asr-model/model.safetensors'; s=os.path.getsize(p); assert s > 100*1024*1024, f'checkpoint too small: {s}'; print(f'checkpoint ok: {s/(1024*1024):.0f} MiB')"

COPY backend/ /app/backend/

WORKDIR /app/backend
EXPOSE 7860

# Spaces injects PORT=7860; the fallback keeps local docker runs working.
CMD ["sh", "-c", "exec uvicorn app:app --host 0.0.0.0 --port ${PORT:-7860}"]
