# ═══════════════════════════════════════════════════════════════════════════
#                          HIZLI OTOMASYON
# ═══════════════════════════════════════════════════════════════════════════

param(
  [ValidateSet('check', 'desktop', 'ship', 'sync')]
  [string]$Mode = 'sync'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$desktopDir = Join-Path $root 'apps\desktop'
$frontendDir = Join-Path $root 'apps\desktop\frontend'
$desktopExe = Join-Path $root 'target\release\rollid.exe'
$desktopOut = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Rollid.exe'

# ─────────────────── Adım çalıştır ───────────────────
function Invoke-Step {
  param([string]$Name, [scriptblock]$Action)
  Write-Host "==> $Name"
  & $Action
  if ($LASTEXITCODE -ne 0) {
    throw "$Name başarısız (exit $LASTEXITCODE)"
  }
}

# ─────────────────── Frontend hazırla ───────────────────
function Ensure-Frontend {
  if (-not (Test-Path (Join-Path $frontendDir 'node_modules'))) {
    Invoke-Step 'frontend npm ci' { Push-Location $frontendDir; try { npm ci } finally { Pop-Location } }
  }
}

# ─────────────────── Kontrol ───────────────────
function Run-Check {
  Invoke-Step 'cargo check (rollid-desktop)' { Push-Location $root; try { cargo check -p rollid-desktop --manifest-path apps/desktop/Cargo.toml } finally { Pop-Location } }
  Ensure-Frontend
  Invoke-Step 'frontend build' { Push-Location $frontendDir; try { npm run build } finally { Pop-Location } }
}

# ─────────────────── Masaüstü exe ───────────────────
function Run-DesktopBuild {
  Ensure-Frontend
  if (-not (Test-Path (Join-Path $desktopDir 'node_modules'))) {
    Invoke-Step 'desktop npm ci' { Push-Location $desktopDir; try { npm ci } finally { Pop-Location } }
  }
  Invoke-Step 'tauri build' { Push-Location $desktopDir; try { npm run build } finally { Pop-Location } }
  if (-not (Test-Path $desktopExe)) {
    throw "Exe bulunamadı: $desktopExe"
  }
  Copy-Item $desktopExe $desktopOut -Force
  $size = (Get-Item $desktopOut).Length
  Write-Host "==> masaüstü exe hazır: $desktopOut ($size byte)"
}

# ─────────────────── Otomatik commit/push ───────────────────
function Run-Sync {
  Push-Location $root
  try {
    $status = git status --porcelain
    if (-not $status) {
      $ahead = git rev-list --count '@{u}..HEAD' 2>$null
      if ($LASTEXITCODE -eq 0 -and [int]$ahead -gt 0) {
        Invoke-Step 'git push' { git push }
      } else {
        Write-Host '==> temiz (commit/push yok)'
      }
      return
    }
    Invoke-Step 'git add -A' { git add -A }
    $msg = "chore: auto sync $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
    git commit -m $msg
    if ($LASTEXITCODE -ne 0) {
      throw "git commit başarısız (exit $LASTEXITCODE)"
    }
    Invoke-Step 'git push' { git push }
  }
  finally {
    Pop-Location
  }
}

if ($Mode -eq 'check') { Run-Check; exit 0 }
if ($Mode -eq 'desktop') { Run-DesktopBuild; exit 0 }
if ($Mode -eq 'sync') { Run-Sync; exit 0 }
if ($Mode -eq 'ship') { Run-Check; Run-DesktopBuild; Run-Sync; exit 0 }
