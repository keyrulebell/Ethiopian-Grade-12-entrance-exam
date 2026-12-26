[CmdletBinding()]
param(
  [string]$Apk,
  [switch]$Launch
)

$ErrorActionPreference = 'Stop'

# Installs the signed release APK on a connected Android device.
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/install-on-device.ps1
#
# The phone needs USB debugging enabled and has to show up in `adb devices`.
# The app bundle is not installable this way - Google Play installs that - so
# this is for the sideloaded APK.

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$apkPath = if ($Apk) { $Apk } else { Join-Path $repoRoot 'release\grade12-entrance-exam-1.0-release.apk' }

$adb = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'
if (-not (Test-Path $adb)) {
    throw 'adb not found. Install the Android SDK platform-tools or set ANDROID_HOME.'
}
if (-not (Test-Path $apkPath)) {
    throw ('APK not found: ' + $apkPath)
}

$devices = @(& $adb devices | Select-Object -Skip 1 | Where-Object { $_ -match '\sdevice$' })
if (-not $devices) {
    Write-Output 'No device is connected.'
    Write-Output 'Connect the phone with USB debugging turned on, accept the prompt on the'
    Write-Output 'phone, then run this again.'
    Write-Output ('Or sideload the APK by hand: ' + $apkPath)
    exit 1
}
Write-Output ('device: ' + ($devices -join ', '))
Write-Output ('installing: ' + $apkPath)

& $adb install -r $apkPath
if ($LASTEXITCODE -ne 0) {
    throw ('adb install failed with exit code ' + $LASTEXITCODE)
}
Write-Output 'Installed com.keyrulebell.grade12exam'

if ($Launch) {
    & $adb shell am start -n 'com.keyrulebell.grade12exam/.MainActivity'
    Write-Output 'Launched the app.'
}
