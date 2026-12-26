$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $repoRoot

# Release signing: the keystore comes from android/keystore.properties (git-ignored)
# or from the GRADE12_* environment variables. Never from the debug keystore.

$sdkCandidates = @(
    $env:ANDROID_HOME,
    $env:ANDROID_SDK_ROOT,
    (Join-Path $env:LOCALAPPDATA 'Android/Sdk')
) | Where-Object { $_ }
$sdkPath = $sdkCandidates | Where-Object { Test-Path (Join-Path $_ 'platforms') } | Select-Object -First 1
if (-not $sdkPath) {
    throw 'Android SDK not found. Install it in Android Studio or set ANDROID_HOME.'
}

$javaCandidates = @(
    $env:JAVA_HOME,
    (Join-Path $(if ($env:ProgramFiles) { $env:ProgramFiles } else { 'C:/Program Files' }) 'Android/Android Studio/jbr')
) | Where-Object { $_ }
$javaPath = $javaCandidates | Where-Object { Test-Path (Join-Path $_ 'bin/java.exe') } | Select-Object -First 1
if (-not $javaPath) {
    throw 'Java not found. Install Android Studio or set JAVA_HOME to a supported JDK.'
}

$env:JAVA_HOME = $javaPath
$env:ANDROID_HOME = $sdkPath
$env:ANDROID_SDK_ROOT = $sdkPath
$env:Path = (Join-Path $javaPath 'bin') + ';' + (Join-Path $sdkPath 'platform-tools') + ';' + $env:Path

& npm run android:sync
if ($LASTEXITCODE -ne 0) {
    throw "Android web asset sync failed with exit code $LASTEXITCODE."
}

Push-Location (Join-Path $repoRoot 'android')
try {
    & ./gradlew.bat assembleRelease
    if ($LASTEXITCODE -ne 0) {
        throw "Gradle release APK build failed with exit code $LASTEXITCODE."
    }
} finally {
    Pop-Location
}

$apkPath = Join-Path $repoRoot 'android/app/build/outputs/apk/release/app-release.apk'
if (-not (Test-Path $apkPath)) {
    throw "Gradle completed without producing the expected APK: $apkPath"
}

# Verify the signature. A release APK must carry the release certificate, not the
# debug one, so compare both fingerprints before handing the file over.
$apksigner = Get-ChildItem (Join-Path $sdkPath 'build-tools') -Directory |
    Sort-Object Name -Descending |
    ForEach-Object { Join-Path $_.FullName 'apksigner.bat' } |
    Where-Object { Test-Path $_ } |
    Select-Object -First 1
if (-not $apksigner) {
    throw "apksigner not found under the build-tools directory."
}

# apksigner and keytool write JVM warnings to stderr, which PowerShell would
# otherwise turn into a terminating error, so their exit code is checked instead.
$previousAction = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
$certText = (& $apksigner verify --print-certs $apkPath 2>&1 | Out-String)
$verifyExit = $LASTEXITCODE
$ErrorActionPreference = $previousAction
if ($verifyExit -ne 0) {
    throw "apksigner could not verify the release APK: $apkPath"
}
Write-Output $certText

$releaseSha = $null
if ($certText -match 'certificate SHA-256 digest:\s*([0-9a-fA-F]+)') {
    $releaseSha = $Matches[1].ToLower()
} else {
    throw 'apksigner did not report a SHA-256 certificate digest.'
}

$debugKeystore = Join-Path $env:USERPROFILE '.android/debug.keystore'
if (Test-Path $debugKeystore) {
    $previousAction = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    $debugList = (& keytool -list -v -keystore $debugKeystore -storepass android -alias androiddebugkey 2>&1 | Out-String)
    $ErrorActionPreference = $previousAction
    if ($debugList -match 'SHA256:\s*([0-9A-F:]+)') {
        $debugSha = ($Matches[1] -replace ':', '').ToLower()
        if ($debugSha -eq $releaseSha) {
            throw "The release APK carries the debug certificate ($releaseSha). Aborting."
        }
        Write-Output "debug certificate   : $debugSha"
    }
}
Write-Output "release certificate : $releaseSha"


# The version this build carries. Google Play rejects an upload whose
# versionCode is not higher than the one already on the listing, so this is
# printed on every release build.
$gradleText = Get-Content (Join-Path $repoRoot 'android\app\build.gradle') -Raw
$versionCode = [regex]::Match($gradleText, 'versionCode\s+(\d+)').Groups[1].Value
$versionName = [regex]::Match($gradleText, 'versionName\s+"([^"]+)"').Groups[1].Value
Write-Output ("version   : " + $versionCode + " (" + $versionName + ")")

$sizeKb = [Math]::Round((Get-Item $apkPath).Length / 1KB, 1)
Write-Output "Signed release APK ready: $apkPath ($sizeKb KB)"