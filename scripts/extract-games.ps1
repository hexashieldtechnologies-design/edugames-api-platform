param(
  [string]$Root = "C:\Users\91996\Music\GAME"
)

$ErrorActionPreference = "Stop"
$logDir = Join-Path $Root "logs"
$logPath = Join-Path $logDir "extract-games.log"
$summaryPath = Join-Path $logDir "extract-summary.json"

New-Item -ItemType Directory -Force -Path $logDir | Out-Null
"[$(Get-Date -Format o)] Starting extraction" | Set-Content -LiteralPath $logPath

function Write-Log {
  param([string]$Message)
  "[$(Get-Date -Format o)] $Message" | Add-Content -LiteralPath $logPath
}

function Get-SafeName {
  param([string]$Name)
  $safe = $Name.ToLowerInvariant()
  $safe = $safe -replace '\.zip$', ''
  $safe = $safe -replace '\((\d+)\)', '-$1'
  $safe = $safe -replace '[^a-z0-9]+', '-'
  $safe = $safe.Trim('-')
  if ([string]::IsNullOrWhiteSpace($safe)) { return "game" }
  return $safe
}

$archives = Get-ChildItem -Path (Join-Path $Root "math"), (Join-Path $Root "eng") -File -Filter *.zip |
  Sort-Object FullName

$results = New-Object System.Collections.Generic.List[object]

foreach ($archive in $archives) {
  $subjectFolder = Split-Path -Leaf $archive.DirectoryName
  $safeName = Get-SafeName -Name $archive.Name
  $target = Join-Path $archive.DirectoryName (Join-Path "extracted" $safeName)
  $marker = Join-Path $target ".extract-complete"

  New-Item -ItemType Directory -Force -Path $target | Out-Null

  $result = [ordered]@{
    archive = $archive.FullName
    subjectFolder = $subjectFolder
    target = $target
    status = "pending"
    extractedAt = $null
    error = $null
  }

  if (Test-Path -LiteralPath $marker) {
    Write-Log "Skipping existing extraction: $($archive.FullName)"
    $result.status = "skipped-existing"
    $result.extractedAt = (Get-Item -LiteralPath $marker).LastWriteTimeUtc.ToString("o")
    $results.Add([pscustomobject]$result)
    continue
  }

  try {
    Write-Log "Extracting $($archive.FullName) -> $target"
    & tar -xf $archive.FullName -C $target
    if ($LASTEXITCODE -ne 0) {
      throw "tar exited with code $LASTEXITCODE"
    }
    "archive=$($archive.FullName)`ncompleted=$((Get-Date).ToUniversalTime().ToString("o"))" |
      Set-Content -LiteralPath $marker
    $result.status = "extracted"
    $result.extractedAt = (Get-Date).ToUniversalTime().ToString("o")
    Write-Log "Done $($archive.Name)"
  } catch {
    $result.status = "failed"
    $result.error = $_.Exception.Message
    Write-Log "FAILED $($archive.FullName): $($result.error)"
  }

  $results.Add([pscustomobject]$result)
  $results | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $summaryPath
}

$results | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $summaryPath
Write-Log "Extraction finished"
