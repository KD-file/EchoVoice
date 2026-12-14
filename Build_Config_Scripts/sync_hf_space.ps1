# EchoVoice - sync the Hugging Face Space bundle (hf-space/) from the real
# backend sources, so the Space never drifts from Source_Code/backend.
#
#   .\Build_Config_Scripts\sync_hf_space.ps1
#
# Then push hf-space/ to the Space repo, e.g.:
#   cd hf-space
#   git init; git add .; git commit -m "Sync EchoVoice backend"
#   git branch -M main
#   git remote add origin https://huggingface.co/spaces/<username>/echovoice-backend.git
#   git push -u origin main --force

$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$SpaceDir = Join-Path $Root "hf-space"
$BackendDest = Join-Path $SpaceDir "backend"
New-Item -ItemType Directory -Path $BackendDest -Force | Out-Null

foreach ($file in @("app.py", "db.py", "hubert_numpy.py", "phonemes.json")) {
    Copy-Item (Join-Path $Root "Source_Code\backend\$file") (Join-Path $BackendDest $file) -Force
    Write-Host "synced backend\$file"
}

Copy-Item (Join-Path $Root "Dependencies_Environment\requirements-deploy.txt") `
    (Join-Path $SpaceDir "requirements-deploy.txt") -Force
Write-Host "synced requirements-deploy.txt"

Copy-Item (Join-Path $Root "Build_Config_Scripts\fetch_model.py") `
    (Join-Path $SpaceDir "fetch_model.py") -Force
Write-Host "synced fetch_model.py"

Write-Host ""
Write-Host "hf-space/ is up to date. Push its contents to the Hugging Face Space repo."
