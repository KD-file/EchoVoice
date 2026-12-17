# EchoVoice - start both servers and open the app.
# Run from anywhere:  .\Build_Config_Scripts\run_app.ps1
#
# Starts the FastAPI backend (port 8000) and a static frontend server (port 5500),
# waits for both to answer, then opens the app in your default browser.
#
#   ECHOVOICE_ENABLE_ASR   1 = load HuBERT, 0/unset = browser Web Speech API
#   PORT                  backend port, default 8000
#   FRONTEND_PORT         frontend port, default 5500
#   ECHOVOICE_BROWSER     chrome (default) | edge | none

$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$SiteDir = Join-Path $Root "Source_Code\frontend"
$Python = Join-Path $Root ".venv\Scripts\python.exe"
if (-not (Test-Path $Python)) { $Python = "python" }

if (-not $env:PORT) { $env:PORT = "8000" }
if (-not $env:FRONTEND_PORT) { $env:FRONTEND_PORT = "5500" }
if (-not $env:FRONTEND_BIND) { $env:FRONTEND_BIND = "127.0.0.1" }

# Load echovoice.env (must happen before the backend reads its variables).
$EnvFile = Join-Path $PSScriptRoot "echovoice.env"
if (Test-Path $EnvFile) {
    Get-Content $EnvFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and $line -notmatch "^#") {
            $parts = $line -split "=", 2
            if ($parts.Count -eq 2 -and -not [Environment]::GetEnvironmentVariable($parts[0])) {
                Set-Item -Path "Env:$($parts[0])" -Value $parts[1].Trim()
            }
        }
    }
}
if (-not $env:ECHOVOICE_ENABLE_ASR) { $env:ECHOVOICE_ENABLE_ASR = "0" }
if (-not $env:ECHOVOICE_CORS_ORIGINS) { $env:ECHOVOICE_CORS_ORIGINS = "*" }

$BackendUrl = "http://127.0.0.1:$($env:PORT)"
# Version the URL so a browser that cached the old page before the frontend
# moved into Source_Code/frontend/ still fetches the new shell and modules instead of showing
# the stale app. The server also sends no-store, so this only matters once.
$FrontendVersion = "20261214-13"
$FrontendUrl = "http://$($env:FRONTEND_BIND):$($env:FRONTEND_PORT)/index.html?v=$FrontendVersion"

$EnginePref = if ($env:ECHOVOICE_ASR_ENGINE) { $env:ECHOVOICE_ASR_ENGINE } else { "numpy" }
Write-Host "EchoVoice"
Write-Host "  ASR engine   = $(if ($env:ECHOVOICE_ENABLE_ASR -eq '1') { "HuBERT ($EnginePref)" } else { 'browser Web Speech API' })"
Write-Host "  backend      = $BackendUrl"
Write-Host "  frontend     = $FrontendUrl"
Write-Host ""

# ---- backend ----
Write-Host "Starting backend..."
$backend = Start-Process -FilePath $Python `
    -ArgumentList "-m", "uvicorn", "app:app", "--app-dir", (Join-Path $Root "Source_Code\backend"),
                  "--host", "0.0.0.0", "--port", $env:PORT `
    -WorkingDirectory $Root -PassThru -WindowStyle Hidden

# ---- frontend ----
Write-Host "Starting frontend..."
$ServeScript = Join-Path $PSScriptRoot "serve_frontend.py"
$frontend = Start-Process -FilePath $Python `
    -ArgumentList "`"$ServeScript`"", $env:FRONTEND_PORT,
                  "--bind", $env:FRONTEND_BIND,
                  "--directory", "`"$SiteDir`"" `
    -WorkingDirectory $Root -PassThru -WindowStyle Hidden

# ---- wait for both ----
$deadline = (Get-Date).AddSeconds(90)
$backendReady = $false
$frontendReady = $false
while ((Get-Date) -lt $deadline -and (-not $backendReady -or -not $frontendReady)) {
    if (-not $backendReady) {
        try {
            $h = Invoke-RestMethod -Uri "$BackendUrl/api/health" -TimeoutSec 5
            $backendReady = $true
            Write-Host "  backend ready: status=$($h.status) asr_enabled=$($h.asr_enabled)"
        } catch { }
    }
    if (-not $frontendReady) {
        try {
            $f = Invoke-WebRequest -Uri $FrontendUrl -TimeoutSec 5 -UseBasicParsing
            if ($f.StatusCode -eq 200) { $frontendReady = $true; Write-Host "  frontend ready" }
        } catch { }
    }
    if (-not $backendReady -or -not $frontendReady) { Start-Sleep -Seconds 2 }
}

if (-not $frontendReady) { Write-Warning "Frontend did not answer yet; it may still be starting." }
if (-not $backendReady) { Write-Warning "Backend did not answer yet. If ASR is enabled the model may still be loading." }

Write-Host ""
Write-Host "Opening $FrontendUrl"

# Launch in the browser explicitly. EchoVoice needs the Web Speech API for
# transcription when HuBERT is off, which is Chrome/Edge only - so default to
# Chrome rather than whatever the OS has associated with http://.
$BrowserChoice = if ($env:ECHOVOICE_BROWSER) { $env:ECHOVOICE_BROWSER } else { "chrome" }
$Chrome = @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe"
) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
$Edge = @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1

# A dedicated profile keeps the mic permission decision stable between runs and
# avoids the "restore pages" prompt from an existing window.
$ProfileDir = Join-Path $env:LOCALAPPDATA "EchoVoice\chrome-profile"
$executable = $null
switch ($BrowserChoice.ToLower()) {
    "chrome" { $executable = $Chrome }
    "edge"   { $executable = $Edge }
    "none"   { $executable = $null }
    default   { $executable = $null }
}

if ($executable) {
    Start-Process $executable -ArgumentList @(
        "--user-data-dir=$ProfileDir",
        "--no-first-run",
        "--no-default-browser-check",
        $FrontendUrl
    )
    Write-Host "  launched $executable"
    Write-Host "  mic permission will be requested on this origin (allow it to record)."
} else {
    Write-Host "  ECHOVOICE_BROWSER=$BrowserChoice (or Chrome not found); opening the default browser."
    Start-Process $FrontendUrl
}

Write-Host ""
Write-Host "Both servers are running in the background."
Write-Host "  backend  pid $($backend.Id)"
Write-Host "  frontend pid $($frontend.Id)"
Write-Host "Stop them with:  .\Build_Config_Scripts\stop_app.ps1"
Write-Host "Press Ctrl+C to exit this script (servers keep running)."

while ($true) { Start-Sleep -Seconds 3600 }