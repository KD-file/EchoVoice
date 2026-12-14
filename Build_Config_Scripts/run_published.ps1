# EchoVoice - publish the local backend through a Cloudflare quick tunnel.
#
# Prerequisite: the backend is already running (Build_Config_Scripts\run_backend.ps1
# in another window). It loads Build_Config_Scripts\echovoice.env
# (Neon DATABASE_URL + Gmail SMTP), so the published backend uses the real
# database and sends real OTP mail.
#
#   .\Build_Config_Scripts\run_published.ps1
#
# Every run creates a NEW trycloudflare.com URL (quick tunnels are disposable),
# rewrites Source_Code/frontend/config.js with it, and verifies /api/health
# through the tunnel. Afterwards commit + push config.js so Vercel redeploys
# with the new backend URL:
#   git add Source_Code/frontend/config.js
#   git commit -m "Point frontend at tunnel backend URL"
#   git push
#
# Keep this PC, the backend, and this script's tunnel running while the
# deployed app is in use.

$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$ConfigJs = Join-Path $Root "Source_Code\frontend\config.js"
$WorkDir = Join-Path $env:LOCALAPPDATA "Temp"
$OutLog = Join-Path $WorkDir "echovoice-cloudflared.log"
$ErrLog = Join-Path $WorkDir "echovoice-cloudflared.err.log"

# --- locate (or download) cloudflared -------------------------------------
$Cloudflared = $null
$cmd = Get-Command cloudflared -ErrorAction SilentlyContinue
if ($cmd) { $Cloudflared = $cmd.Source }
if (-not $Cloudflared) {
    $Cloudflared = Join-Path $env:USERPROFILE ".cache\opencode\bin\cloudflared\cloudflared.exe"
}
if (-not (Test-Path $Cloudflared)) {
    Write-Host "Downloading cloudflared ..."
    New-Item -ItemType Directory -Path (Split-Path $Cloudflared) -Force | Out-Null
    & curl.exe -L --fail --retry 3 -o "$Cloudflared" `
        "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe"
    if ($LASTEXITCODE -ne 0) { throw "cloudflared download failed" }
}

# --- backend must already be up --------------------------------------------
try {
    $null = Invoke-RestMethod "http://127.0.0.1:8000/api/health" -TimeoutSec 5
} catch {
    throw "Backend is not reachable on http://127.0.0.1:8000. Start it first with Build_Config_Scripts\run_backend.ps1 (leave that window open), then re-run this script."
}

function Find-TunnelUrl {
    foreach ($f in @($OutLog, $ErrLog)) {
        if (Test-Path $f) {
            $m = Select-String -Path $f -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' -AllMatches -ErrorAction SilentlyContinue |
                Select-Object -First 1
            if ($m) { return $m.Matches[0].Value }
        }
    }
    return $null
}

# --- start tunnel, retrying on provisioning rate limits (HTTP 429) ----------
# The previous tunnel (if any) is only stopped after a new URL is captured,
# so a failed attempt never leaves nothing running.
$Url = $null
$TunnelProc = $null
for ($attempt = 1; $attempt -le 6 -and -not $Url; $attempt++) {
    foreach ($f in @($OutLog, $ErrLog)) { if (Test-Path $f) { Remove-Item $f -Force } }
    Write-Host "Starting Cloudflare quick tunnel to http://127.0.0.1:8000 (attempt $attempt) ..."
    $TunnelProc = Start-Process -FilePath $Cloudflared `
        -ArgumentList "tunnel", "--url", "http://127.0.0.1:8000" `
        -RedirectStandardOutput $OutLog -RedirectStandardError $ErrLog `
        -WindowStyle Hidden -PassThru

    for ($i = 0; $i -lt 35 -and -not $Url; $i++) {
        Start-Sleep -Seconds 1
        $Url = Find-TunnelUrl
        if (-not $Url -and $TunnelProc.HasExited) { break }
    }
    if (-not $Url) {
        $failed = (Test-Path $ErrLog) -and (Select-String -Path $ErrLog -Pattern 'provisioning failed' -Quiet -ErrorAction SilentlyContinue)
        Write-Host "Tunnel attempt $attempt did not provision$(if ($failed) { ' (rate-limited by Cloudflare, waiting before retry)' })."
        if (-not $TunnelProc.HasExited) { Stop-Process -Id $TunnelProc.Id -Force -ErrorAction SilentlyContinue }
        if ($attempt -lt 6) { Start-Sleep -Seconds (30 * $attempt) }
    }
}
if (-not $Url) { throw "Tunnel URL did not appear after several attempts (Cloudflare may be rate-limiting quick tunnels from this network). Wait a few minutes and re-run. See $ErrLog" }
Write-Host "Tunnel URL: $Url"

# Stop any older tunnel processes now that the new one works.
Get-Process cloudflared -ErrorAction SilentlyContinue |
    Where-Object { $_.Id -ne $TunnelProc.Id } |
    Stop-Process -Force -ErrorAction SilentlyContinue

# --- verify through the tunnel (DNS can lag a few minutes) ------------------
$Healthy = $false
for ($i = 0; $i -lt 24; $i++) {
    try {
        $h = Invoke-RestMethod "$Url/api/health" -TimeoutSec 10
        Write-Host "Health via tunnel: status=$($h.status) database=$($h.database) email_transport=$($h.email_transport) model_available=$($h.model_available)"
        $Healthy = $true
        break
    } catch {
        Start-Sleep -Seconds 5
    }
}
if (-not $Healthy) {
    Write-Warning "Tunnel URL exists but /api/health has not answered yet (DNS propagation can take a few minutes). The URL is still correct - retry opening $Url/api/health shortly."
}

# --- point the frontend at the tunnel ---------------------------------------
$ConfigBody = @"
/* EchoVoice deployment configuration.
 * Published-backend URL (Cloudflare quick tunnel to the local PC backend).
 * Regenerate with Build_Config_Scripts/run_published.ps1 whenever the
 * tunnel restarts, then commit + push this file so Vercel redeploys.
 */
window.ECHOVOICE_BACKEND_URL = '$Url';
"@
Set-Content -Path $ConfigJs -Value $ConfigBody -Encoding UTF8
Write-Host "Updated $ConfigJs"

Write-Host ""
Write-Host "Next: git add Source_Code/frontend/config.js; git commit -m 'Point frontend at tunnel backend URL'; git push"
Write-Host "Keep this PC, run_backend.ps1, and the tunnel running while the app is deployed."
