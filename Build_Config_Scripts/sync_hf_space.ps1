# EchoVoice - sync the Hugging Face Space bundles (hf-space/ for Docker
# Spaces and hf-gradio/ for Gradio Spaces) from the real backend sources, so
# neither drifts from Source_Code/backend.
#
#   .\Build_Config_Scripts\sync_hf_space.ps1
#
# Then push the chosen folder's CONTENTS to the Space repo, e.g. for Gradio:
#   cd hf-gradio
#   git init; git add .; git commit -m "Sync EchoVoice backend"
#   git branch -M main
#   git remote add origin https://huggingface.co/spaces/<username>/echovoice-backend.git
#   git push -u origin main --force

$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot

function Sync-SpaceBundle {
    param([string]$SpaceDir)

    $BackendDest = Join-Path $SpaceDir "backend"
    New-Item -ItemType Directory -Path $BackendDest -Force | Out-Null

    foreach ($file in @("app.py", "db.py", "hubert_numpy.py", "phonemes.json")) {
        Copy-Item (Join-Path $Root "Source_Code\backend\$file") (Join-Path $BackendDest $file) -Force
        Write-Host "synced $SpaceDir\backend\$file"
    }

    Copy-Item (Join-Path $Root "Build_Config_Scripts\fetch_model.py") `
        (Join-Path $SpaceDir "fetch_model.py") -Force
    Write-Host "synced $SpaceDir\fetch_model.py"
}

Sync-SpaceBundle (Join-Path $Root "hf-space")
Copy-Item (Join-Path $Root "Dependencies_Environment\requirements-deploy.txt") `
    (Join-Path $Root "hf-space\requirements-deploy.txt") -Force
Write-Host "synced hf-space\requirements-deploy.txt"

Sync-SpaceBundle (Join-Path $Root "hf-gradio")
$gradioReqs = Get-Content (Join-Path $Root "Dependencies_Environment\requirements-deploy.txt")
$gradioReqs += "gradio>=4.0"
$gradioReqs | Set-Content (Join-Path $Root "hf-gradio\requirements.txt") -Encoding UTF8
Write-Host "synced hf-gradio\requirements.txt (deploy deps + gradio)"

Write-Host ""
Write-Host "Space bundles are up to date. Push the chosen folder's contents to the Hugging Face Space repo."
