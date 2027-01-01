$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$renderer = Join-Path $PSScriptRoot 'render-android-splash.py'
$python = Get-Command python.exe -ErrorAction SilentlyContinue
if (-not $python) { throw 'Python 3 is required to render Android splash artwork.' }

& $python.Source $renderer $repoRoot
if ($LASTEXITCODE -ne 0) {
    throw "Splash rendering failed with exit code $LASTEXITCODE. Ensure Python Playwright is installed and Microsoft Edge is available."
}
