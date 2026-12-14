#!/usr/bin/env python3
"""Download the fine-tuned HuBERT checkpoint from the GitHub release.

The checkpoint is ~1.2 GB, which is over GitHub's 100 MiB per-file limit for
normal Git, so it is published as release assets instead of being committed.

    python Build_Config_Scripts/fetch_model.py                  # skip existing files
    python Build_Config_Scripts/fetch_model.py --force          # re-download
    python Build_Config_Scripts/fetch_model.py --dest /some/dir

This script is intentionally dependency-free (standard library only) so the
deployment container can run it during `docker build`.
"""

from __future__ import annotations

import argparse
import os
import sys
import time
import urllib.error
import urllib.request

REPO = "KD-file/EchoVoice"
TAG = "asr-model-v1"
FILES = (
    "config.json",
    "model.safetensors",
    "processor_config.json",
    "tokenizer_config.json",
    "vocab.json",
)


def download(url: str, target: str, attempts: int = 3) -> None:
    partial = target + ".part"
    for attempt in range(1, attempts + 1):
        try:
            print(f"downloading {os.path.basename(target)} (attempt {attempt}) ...")
            with urllib.request.urlopen(url, timeout=120) as response:
                expected = response.headers.get("Content-Length")
                expected = int(expected) if expected else None
                written = 0
                with open(partial, "wb") as handle:
                    while True:
                        chunk = response.read(1024 * 1024)
                        if not chunk:
                            break
                        handle.write(chunk)
                        written += len(chunk)
            if expected is not None and written != expected:
                raise IOError(f"expected {expected} bytes, wrote {written}")
            os.replace(partial, target)
            print(f"  saved {target} ({written / (1024 * 1024):.1f} MiB)")
            return
        except Exception as exc:  # noqa: BLE001 - retry any network failure
            print(f"  failed: {exc}", file=sys.stderr)
            if os.path.exists(partial):
                os.remove(partial)
            if attempt == attempts:
                raise
            time.sleep(2 * attempt)


def main() -> int:
    default_dest = os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        "Source_Code",
        "asr-model",
    )
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dest", default=default_dest, help="checkpoint directory")
    parser.add_argument("--repo", default=REPO, help="GitHub owner/repository")
    parser.add_argument("--tag", default=TAG, help="release tag")
    parser.add_argument("--force", action="store_true", help="re-download every file")
    args = parser.parse_args()

    os.makedirs(args.dest, exist_ok=True)
    for name in FILES:
        target = os.path.join(args.dest, name)
        if os.path.isfile(target) and os.path.getsize(target) > 0 and not args.force:
            print(f"skip {name} (already present)")
            continue
        url = f"https://github.com/{args.repo}/releases/download/{args.tag}/{name}"
        download(url, target)

    print(f"\nCheckpoint ready in {args.dest}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
