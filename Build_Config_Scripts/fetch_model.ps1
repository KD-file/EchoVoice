# EchoVoice - download the fine-tuned HuBERT checkpoint from the GitHub release.
#
# The checkpoint is ~1.2 GB, over GitHub's 100 MiB per-file limit for normal
# Git, so it is published as release assets instead of being committed.
#
#   .\Build_Config_Scripts\fetch_model.ps1            # skip files already present
#   .\Build_Config_Scripts\fetch_model.ps1 -Force     # re-download everything

param(
    [switch]$Force
)

$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$Dest = Join-Path $Root "Source_Code\asr-model"
$Repo = "KD-file/EchoVoice"
$Tag = "asr-model-v1"
$Files = @(
    "config.json",
    "model.safetensors",
    "processor_config.json",
    "tokenizer_config.json",
    "vocab.json"
)

New-Item -ItemType Directory -Path $Dest -Force | Out-Null

foreach ($file in $Files) {
    $target = Join-Path $Dest $file
    if ((Test-Path $target) -and -not $Force) {
        Write-Host "skip $file (already present)"
        continue
    }

    $url = "https://github.com/$Repo/releases/download/$Tag/$file"
    Write-Host "downloading $file ..."
    $partial = "$target.part"
    & curl.exe -L --fail --retry 3 --progress-bar -o "$partial" $url
    if ($LASTEXITCODE -ne 0) {
        Remove-Item $partial -Force -ErrorAction SilentlyContinue
        throw "Download failed: $url"
    }
    Move-Item $partial $target -Force
}

Write-Host ""
Write-Host "Checkpoint ready in $Dest"
Write-Host "Start the app with: .\Build_Config_Scripts\run_app.ps1"
