# EchoVoice backend — production image (Render, or any Docker host).
#
# Build from the repository root:
#   docker build -t echovoice-backend .
#   docker run --rm -p 8000:8000 \
#     -e ECHOVOICE_DATABASE_URL=postgresql://... \
#     -e RESEND_API_KEY=... \
#     -e ECHOVOICE_EMAIL_FROM="EchoVoice <login@yourdomain>" \
#     echovoice-backend
#
# The HuBERT checkpoint (~1.2 GB) is downloaded from the GitHub release during
# the build, so the running container needs no model download and no writable
# disk. PostgreSQL holds accounts and progress; the container filesystem is
# treated as disposable.

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    NLTK_DATA=/usr/local/share/nltk_data \
    ECHOVOICE_ENABLE_ASR=1 \
    ECHOVOICE_ASR_ENGINE=numpy \
    ECHOVOICE_MODEL_DIR=/app/Source_Code/asr-model

WORKDIR /app

# ffmpeg decodes the browser's webm/opus recordings; libsndfile backs
# soundfile for wav/flac input.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg libsndfile1 curl \
    && rm -rf /var/lib/apt/lists/*

COPY Dependencies_Environment/requirements-deploy.txt /tmp/requirements-deploy.txt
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

COPY Build_Config_Scripts/fetch_model.py /app/Build_Config_Scripts/fetch_model.py

# Bake the checkpoint into the image BEFORE copying the backend sources, so
# ordinary code deploys reuse this cached layer instead of re-downloading
# 1.2 GB on every push.
RUN python /app/Build_Config_Scripts/fetch_model.py --dest /app/Source_Code/asr-model \
    && python -c "import os; p='/app/Source_Code/asr-model/model.safetensors'; s=os.path.getsize(p); assert s > 100*1024*1024, f'checkpoint too small: {s}'; print(f'checkpoint ok: {s/(1024*1024):.0f} MiB')"

COPY Source_Code/backend /app/Source_Code/backend

WORKDIR /app/Source_Code/backend
EXPOSE 8000

# Render supplies PORT. exec keeps uvicorn as PID 1 so it receives SIGTERM.
CMD ["sh", "-c", "exec uvicorn app:app --host 0.0.0.0 --port ${PORT:-8000}"]
