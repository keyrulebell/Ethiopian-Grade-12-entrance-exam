[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$InputApk,
  [string]$OutputApk
)

$ErrorActionPreference = 'Stop'

# Signs an APK with the release (upload) key.
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/sign-apk.ps1 -InputApk path\to\app.apk
#
# Google Play asks for exactly this when an app's package name has to be registered
# for Android developer verification: Play provides a snippet to add to the app, the
# app is re-signed with the key that owns the package name, and the result is
# uploaded in Play Console. The passwords are passed through environment variables
# so they never appear in the process arguments.

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

$sdkCandidates = @(
    $env:ANDROID_HOME,
    $env:ANDROID_SDK_ROOT,
    (Join-Path $env:LOCALAPPDATA 'Android\Sdk')
) | Where-Object { $_ }
$sdkPath = $sdkCandidates | Where-Object { Test-Path (Join-Path $_ 'platforms') } | Select-Object -First 1
if (-not $sdkPath) {
    throw 'Android SDK not found. Install it in Android Studio or set ANDROID_HOME.'
}

$buildTools = Get-ChildItem (Join-Path $sdkPath 'build-tools') -Directory |
    Sort-Object { [version]($_.Name -replace '[^0-9.].*$', '') } -Descending |
    Select-Object -First 1
if (-not $buildTools) {
    throw 'No build-tools found under the Android SDK.'
}
# apksigner runs on Java, so point it at a JDK the way the release
# build does.
$javaCandidates = @(
    $env:JAVA_HOME,
    (Join-Path $(if ($env:ProgramFiles) { $env:ProgramFiles } else { 'C:/Program Files' }) 'Android/Android Studio/jbr')
) | Where-Object { $_ }
$javaPath = $javaCandidates | Where-Object { Test-Path (Join-Path $_ 'bin/java.exe') } | Select-Object -First 1
if (-not $javaPath) {
    throw 'Java not found. Install Android Studio or set JAVA_HOME to a supported JDK.'
}
$env:JAVA_HOME = $javaPath
$env:Path = (Join-Path $javaPath 'bin') + ';' + $env:Path

$zipalign = Join-Path $buildTools.FullName 'zipalign.exe'
$apksigner = Join-Path $buildTools.FullName 'apksigner.bat'
if (-not (Test-Path $zipalign) -or -not (Test-Path $apksigner)) {
    throw ('zipalign or apksigner is missing from ' + $buildTools.FullName)
}

$propsPath = Join-Path $repoRoot 'android\keystore.properties'
if (-not (Test-Path $propsPath)) {
    throw 'android/keystore.properties is missing. See android/keystore.properties.example.'
}
$props = @{}
foreach ($line in [System.IO.File]::ReadAllLines($propsPath, [System.Text.Encoding]::UTF8)) {
    $trimmed = $line.Trim()
    if (-not $trimmed -or $trimmed.StartsWith('#')) { continue }
    $separator = $trimmed.IndexOf('=')
    if ($separator -lt 1) { continue }
    $props[$trimmed.Substring(0, $separator).Trim()] = $trimmed.Substring($separator + 1).Trim()
}
foreach ($key in @('storeFile', 'keyAlias', 'storePassword', 'keyPassword')) {
    if (-not $props.ContainsKey($key)) {
        throw ('android/keystore.properties is missing ' + $key + '.')
    }
}
if (-not (Test-Path $props['storeFile'])) {
    throw ('Release keystore not found: ' + $props['storeFile'])
}

if (-not $OutputApk) {
    $OutputApk = [System.IO.Path]::ChangeExtension($InputApk, $null) + '-signed.apk'
}
$aligned = [System.IO.Path]::ChangeExtension($OutputApk, $null) + '-aligned.apk'

$env:GRADE12_STORE_PASSWORD = $props['storePassword']
$env:GRADE12_KEY_PASSWORD = $props['keyPassword']

Write-Output ('aligning  : ' + $InputApk)
& $zipalign -f -p 4 $InputApk $aligned
if ($LASTEXITCODE -ne 0) {
    throw ('zipalign failed with exit code ' + $LASTEXITCODE)
}

Write-Output ('signing   : ' + $OutputApk)
$signArgs = @('sign', '--ks', $props['storeFile'], '--ks-key-alias', $props['keyAlias'], '--ks-pass', 'env:GRADE12_STORE_PASSWORD', '--key-pass', 'env:GRADE12_KEY_PASSWORD', '--out', $OutputApk, $aligned)
& $apksigner @signArgs
if ($LASTEXITCODE -ne 0) {
    throw ('apksigner failed with exit code ' + $LASTEXITCODE)
}

$previousAction = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
$certText = (& $apksigner verify --print-certs $OutputApk 2>&1 | Out-String)
$verifyExit = $LASTEXITCODE
$ErrorActionPreference = $previousAction
if ($verifyExit -ne 0) {
    throw ('apksigner could not verify the signed APK: ' + $OutputApk)
}
if ($certText -match 'certificate SHA-256 digest:\s*([0-9a-fA-F]+)') {
    Write-Output ('certificate: ' + $Matches[1].ToLower())
}
Write-Output ('Signed APK ready: ' + $OutputApk)
