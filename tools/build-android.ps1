$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $repoRoot

$sdkCandidates = @(
    $env:ANDROID_HOME,
    $env:ANDROID_SDK_ROOT,
    (Join-Path $env:LOCALAPPDATA 'Android\Sdk')
) | Where-Object { $_ }
$sdkPath = $sdkCandidates | Where-Object { Test-Path (Join-Path $_ 'platforms') } | Select-Object -First 1
if (-not $sdkPath) {
    throw 'Android SDK not found. Install it in Android Studio or set ANDROID_HOME.'
}

$javaCandidates = @(
    $env:JAVA_HOME,
    (Join-Path $(if ($env:ProgramFiles) { $env:ProgramFiles } else { 'C:\Program Files' }) 'Android\Android Studio\jbr')
) | Where-Object { $_ }
$javaPath = $javaCandidates | Where-Object { Test-Path (Join-Path $_ 'bin\java.exe') } | Select-Object -First 1
if (-not $javaPath) {
    throw 'Java not found. Install Android Studio or set JAVA_HOME to a supported JDK.'
}

$env:JAVA_HOME = $javaPath
$env:ANDROID_HOME = $sdkPath
$env:ANDROID_SDK_ROOT = $sdkPath
$env:Path = "$javaPath\bin;$sdkPath\platform-tools;$env:Path"

& npm run android:sync
if ($LASTEXITCODE -ne 0) {
    throw "Android web asset sync failed with exit code $LASTEXITCODE."
}

Push-Location (Join-Path $repoRoot 'android')
try {
    & .\gradlew.bat assembleDebug
    if ($LASTEXITCODE -ne 0) {
        throw "Gradle APK build failed with exit code $LASTEXITCODE."
    }
} finally {
    Pop-Location
}

$apkPath = Join-Path $repoRoot 'android\app\build\outputs\apk\debug\app-debug.apk'
if (-not (Test-Path $apkPath)) {
    throw "Gradle completed without producing the expected APK: $apkPath"
}
Write-Output "APK ready: $apkPath"
