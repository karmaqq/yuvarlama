<# ═══════════════════════════════════════════════════════════════════════════ #>
<#                          YAYIN OTOMASYONU                                 #>
<# ═══════════════════════════════════════════════════════════════════════════ #>

param(
  [Parameter(Mandatory = $true)]
  [string]$Version,
  [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$root = Split-Path -Parent $PSScriptRoot
$desktop = Join-Path $root 'apps/desktop'
$stage = Join-Path $root '.release-stage'
$tag = if ($Version.StartsWith('v')) { $Version } else { "v$Version" }
$plain = $tag.TrimStart('v')

function Invoke-Checked {
  param([string]$Command, [string[]]$Arguments, [string]$WorkingDirectory = $root)
  Push-Location $WorkingDirectory
  try {
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) {
      throw "$Command $($Arguments -join ' ') başarısız (çıkış $LASTEXITCODE)"
    }
  }
  finally {
    Pop-Location
  }
}

function Get-ReleaseAsset {
  param([string]$ReleaseTag, [string]$Pattern)
  $json = & gh release view $ReleaseTag --json assets 2>$null
  if ($LASTEXITCODE -ne 0) {
    return $null
  }
  $assets = $json | ConvertFrom-Json
  return $assets.assets | Where-Object { $_.name -like $Pattern } | Select-Object -First 1
}

if (Test-Path $stage) {
  Remove-Item $stage -Recurse -Force
}
New-Item -ItemType Directory -Path $stage | Out-Null

Invoke-Checked -Command 'node' -Arguments @('scripts/version.mjs', '--check')

$fileVersion = (Get-Content (Join-Path $root 'VERSION') -Raw).Trim()
if ($plain -ne $fileVersion) {
  throw "Etiket $tag ile VERSION $fileVersion uyuşmuyor"
}

if (-not $SkipBuild) {
  Invoke-Checked -Command 'npm.cmd' -Arguments @('run', 'build') -WorkingDirectory $desktop
}

$sourceExe = Join-Path $desktop 'target/release/Yuvarlama.exe'
if (-not (Test-Path $sourceExe)) {
  throw "Derlenen uygulama bulunamadı: $sourceExe"
}

$newExe = Join-Path $stage "Yuvarlama-$plain-x86_64-pc-windows-msvc.exe"
Copy-Item $sourceExe $newExe
$assets = @($newExe)

$bundleDir = Join-Path $desktop 'target/release/bundle'
if (Test-Path $bundleDir) {
  Get-ChildItem $bundleDir -Recurse -File -Include *.exe, *.msi |
    ForEach-Object {
      $copy = Join-Path $stage ("Yuvarlama-{0}-{1}" -f $plain, $_.Name)
      Copy-Item $_.FullName $copy
      $assets += $copy
    }
}

$previous = & git describe --tags --abbrev=0 "$tag^" 2>$null
if ($LASTEXITCODE -eq 0 -and $previous) {
  $oldAsset = Get-ReleaseAsset -ReleaseTag $previous -Pattern '*x86_64-pc-windows-msvc.exe'
  if ($oldAsset) {
    $oldExe = Join-Path $stage 'previous.exe'
    Invoke-Checked -Command 'gh' -Arguments @(
      'release', 'download', $previous, '--pattern', $oldAsset.name,
      '--dir', $stage, '--clobber'
    )
    $downloaded = Join-Path $stage $oldAsset.name
    Copy-Item $downloaded $oldExe

    $patch = Join-Path $stage "delta-$($previous.TrimStart('v'))-to-$plain.bsdiff"
    Invoke-Checked -Command 'cargo' -Arguments @(
      'run', '--quiet', '-p', 'yuvarlama-delta', '--', 'diff', $oldExe, $newExe, $patch
    )
    Invoke-Checked -Command 'cargo' -Arguments @(
      'run', '--quiet', '-p', 'yuvarlama-delta', '--', 'verify', $oldExe, $patch, $newExe
    )
    $assets += $patch
    Write-Host "delta hazır: $previous -> $tag"
  }
  else {
    Write-Host 'Önceki sürümde ikili varlık yok; delta atlandı.'
  }
}
else {
  Write-Host 'İlk sürüm; delta atlandı.'
}

$sums = Join-Path $stage 'SHA256SUMS.txt'
$lines = $assets | ForEach-Object {
  $hash = (Get-FileHash -Algorithm SHA256 -Path $_).Hash.ToLowerInvariant()
  '{0}  {1}' -f $hash, (Split-Path -Leaf $_)
}
$lines | Set-Content -Path $sums -Encoding utf8
$assets += $sums

$notes = Join-Path $stage 'RELEASE_NOTES.md'
$changelog = Get-Content (Join-Path $root 'CHANGELOG.md') -Raw
$match = [regex]::Match($changelog, "(?s)## \[$([regex]::Escape($plain))\].*?(?=\n## \[|\z)")
if ($match.Success) {
  $match.Value.Trim() | Set-Content -Path $notes -Encoding utf8
}
else {
  "Yuvarlama $plain" | Set-Content -Path $notes -Encoding utf8
}

$releaseCheck = & gh release view $tag 2>$null
if ($LASTEXITCODE -eq 0) {
  $arguments = @('release', 'upload', $tag) + $assets + @('--clobber')
  Invoke-Checked -Command 'gh' -Arguments $arguments
}
else {
  $arguments = @('release', 'create', $tag) + $assets + @(
    '--verify-tag', '--title', "Yuvarlama $plain", '--notes-file', $notes
  )
  Invoke-Checked -Command 'gh' -Arguments $arguments
}

Invoke-Checked -Command 'gh' -Arguments @('release', 'edit', $tag, '--draft=false', '--prerelease=false')
Write-Host "yayın tamamlandı: $tag (taslak değil)"
