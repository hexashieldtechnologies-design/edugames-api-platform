param(
  [string]$Root = "C:\Users\91996\Music\GAME"
)

$ErrorActionPreference = "Continue"
$logDir = Join-Path $Root "logs"
$logPath = Join-Path $logDir "build-games.log"
$manifestPath = Join-Path $Root "data\playable-games.json"
$publicGamesRoot = Join-Path $Root "public\games"

New-Item -ItemType Directory -Force -Path $logDir, $publicGamesRoot | Out-Null
"[$(Get-Date -Format o)] Starting game builds" | Set-Content -LiteralPath $logPath

$env:Path = (Join-Path $Root "scripts") + ";" + $env:Path

function Write-Log {
  param([string]$Message)
  "[$(Get-Date -Format o)] $Message" | Add-Content -LiteralPath $logPath
}

function Get-Slug {
  param([string]$Value)
  $slug = $Value.ToLowerInvariant()
  $slug = $slug -replace '\.zip$', ''
  $slug = $slug -replace '\((\d+)\)', '-$1'
  $slug = $slug -replace '[^a-z0-9]+', '-'
  $slug = $slug.Trim('-')
  if ([string]::IsNullOrWhiteSpace($slug)) { return "game" }
  return $slug
}

function Get-PrettyName {
  param([string]$ArchiveSlug, [string]$ArtifactSlug)
  $source = if ($ArtifactSlug -eq "3d-game") { "$ArchiveSlug 3d game" } else { $ArtifactSlug }
  $words = $source -split '-'
  $textInfo = (Get-Culture).TextInfo
  return ($words | Where-Object { $_ } | ForEach-Object { $textInfo.ToTitleCase($_) }) -join ' '
}

function Convert-ToSourceUrl {
  param([string]$FullPath)
  if (-not $FullPath) { return $null }
  $rootFull = (Resolve-Path -LiteralPath $Root).Path.TrimEnd('\', '/')
  $pathFull = (Resolve-Path -LiteralPath $FullPath).Path
  if (-not $pathFull.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase)) {
    return $null
  }
  $relative = $pathFull.Substring($rootFull.Length).TrimStart('\', '/')
  $parts = $relative -split '[\\/]'
  return "/source/" + (($parts | ForEach-Object { [uri]::EscapeDataString($_) }) -join '/')
}

function Find-Thumbnail {
  param([string]$WorkspaceRoot)
  $imageExtensions = @(".png", ".jpg", ".jpeg", ".svg")
  $attached = Join-Path $WorkspaceRoot "attached_assets"
  if (Test-Path -LiteralPath $attached) {
    $image = Get-ChildItem -LiteralPath $attached -File -ErrorAction SilentlyContinue |
      Where-Object { $imageExtensions -contains $_.Extension.ToLowerInvariant() } |
      Sort-Object Name |
      Select-Object -First 1
    if ($image) { return $image.FullName }
  }

  $frames = Get-ChildItem -LiteralPath $WorkspaceRoot -Directory -Filter frames -Recurse -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -notmatch '\\node_modules\\|\\.git\\|\\.local\\|\\dist\\' } |
    Select-Object -First 1
  if ($frames) {
    $frame = Get-ChildItem -LiteralPath $frames.FullName -File -ErrorAction SilentlyContinue |
      Where-Object { $imageExtensions -contains $_.Extension.ToLowerInvariant() } |
      Sort-Object Name |
      Select-Object -First 1
    if ($frame) { return $frame.FullName }
  }

  return $null
}

function Assert-ChildPath {
  param([string]$Parent, [string]$Child)
  $parentFull = [System.IO.Path]::GetFullPath($Parent)
  $childFull = [System.IO.Path]::GetFullPath($Child)
  if (-not $childFull.StartsWith($parentFull, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "Unsafe path outside expected parent: $childFull"
  }
}

$games = New-Object System.Collections.Generic.List[object]

foreach ($subject in @("math", "eng")) {
  $subjectId = if ($subject -eq "eng") { "english" } else { "math" }
  $extractRoot = Join-Path $Root (Join-Path $subject "extracted")
  if (-not (Test-Path -LiteralPath $extractRoot)) { continue }

  foreach ($archiveDir in Get-ChildItem -LiteralPath $extractRoot -Directory | Sort-Object Name) {
    $workspaceRoot = Get-ChildItem -LiteralPath $archiveDir.FullName -Directory | Select-Object -First 1
    if (-not $workspaceRoot) { continue }

    $artifactRoot = Join-Path $workspaceRoot.FullName "artifacts"
    if (-not (Test-Path -LiteralPath $artifactRoot)) { continue }

    foreach ($artifactDir in Get-ChildItem -LiteralPath $artifactRoot -Directory | Sort-Object Name) {
      $packagePath = Join-Path $artifactDir.FullName "package.json"
      $vitePath = Join-Path $artifactDir.FullName "vite.config.ts"
      $indexPath = Join-Path $artifactDir.FullName "index.html"
      if (-not ((Test-Path -LiteralPath $packagePath) -and (Test-Path -LiteralPath $vitePath) -and (Test-Path -LiteralPath $indexPath))) {
        continue
      }
      if ($artifactDir.Name -in @("mockup-sandbox", "api-server")) {
        continue
      }

      $archiveSlug = $archiveDir.Name
      $artifactSlug = Get-Slug -Value $artifactDir.Name
      $id = "$subjectId-$archiveSlug-$artifactSlug"
      $basePath = "/games/$id/"
      $target = Join-Path $publicGamesRoot $id
      $dist = Join-Path $artifactDir.FullName "dist\public"
      $package = Get-Content -LiteralPath $packagePath -Raw | ConvertFrom-Json
      $thumbnailPath = Find-Thumbnail -WorkspaceRoot $workspaceRoot.FullName

      $record = [ordered]@{
        id = $id
        name = Get-PrettyName -ArchiveSlug $archiveSlug -ArtifactSlug $artifactSlug
        packageName = $package.name
        subject = $subjectId
        archiveSlug = $archiveSlug
        artifactSlug = $artifactSlug
        workspaceRoot = $workspaceRoot.FullName
        artifactDir = $artifactDir.FullName
        sourceArchive = $null
        sourceFolder = Convert-ToSourceUrl -FullPath $artifactDir.FullName
        thumbnail = Convert-ToSourceUrl -FullPath $thumbnailPath
        demo = $basePath
        buildOutput = $target
        status = "pending"
        buildStatus = "pending"
        installStatus = "pending"
        notes = @()
      }

      $archiveZipName = if ($archiveSlug -match '-1$') {
        ($archiveSlug -replace '-1$', ' (1)') + ".zip"
      } else {
        $archiveSlug + ".zip"
      }
      $possibleArchive = Join-Path (Join-Path $Root $subject) $archiveZipName
      if (Test-Path -LiteralPath $possibleArchive) {
        $record.sourceArchive = Convert-ToSourceUrl -FullPath $possibleArchive
      }

      try {
        Write-Log "Installing workspace for $id"
        Push-Location -LiteralPath $workspaceRoot.FullName
        & pnpm.cmd install --no-frozen-lockfile
        if ($LASTEXITCODE -ne 0) {
          throw "pnpm install failed with code $LASTEXITCODE"
        }
        $record.installStatus = "ok"

        Write-Log "Building $id"
        $env:PORT = "4$($games.Count + 200)"
        $env:BASE_PATH = $basePath
        & pnpm.cmd --filter "./artifacts/$($artifactDir.Name)" run build
        if ($LASTEXITCODE -ne 0) {
          throw "build failed with code $LASTEXITCODE"
        }
        $record.buildStatus = "ok"

        if (-not (Test-Path -LiteralPath (Join-Path $dist "index.html"))) {
          throw "build output index.html missing"
        }

        Assert-ChildPath -Parent $publicGamesRoot -Child $target
        if (Test-Path -LiteralPath $target) {
          Remove-Item -LiteralPath $target -Recurse -Force
        }
        New-Item -ItemType Directory -Force -Path $target | Out-Null
        Copy-Item -Path (Join-Path $dist "*") -Destination $target -Recurse -Force
        $record.status = "playable"
        Write-Log "Playable $id -> $target"
      } catch {
        $record.status = "build-failed"
        $record.notes += $_.Exception.Message
        Write-Log "FAILED ${id}: $($_.Exception.Message)"
      } finally {
        Pop-Location
        Remove-Item Env:\PORT -ErrorAction SilentlyContinue
        Remove-Item Env:\BASE_PATH -ErrorAction SilentlyContinue
      }

      $games.Add([pscustomobject]$record)
      $games | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $manifestPath
    }
  }
}

$games | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $manifestPath
Write-Log "Build run finished"
