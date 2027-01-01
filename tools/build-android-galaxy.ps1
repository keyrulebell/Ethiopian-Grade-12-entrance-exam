param(
    [string]$AppIdSuffix = '.samsung'
)

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $repoRoot

# Galaxy Store build.
#
# The Galaxy Store copy of the app installs under its own package name, so a
# Galaxy Store install and a Google Play install can sit on the same phone
# without one overwriting the other. The suffix is passed to Gradle as
# -PappIdSuffix, which android/app/build.gradle appends to the applicationId.
#
# The build is an APK signed with the same release key as the Google Play
# build. The key never leaves this machine: the APK is signed here and
# uploaded, so Samsung never holds it. That is why this is an APK and not an
# AAB - an AAB upload would put the signing key into Galaxy Store's key
# management system, and Galaxy Store would re-sign the app itself.
#
# Output:
#   android/app/build/outputs/apk/galaxy/app-release-samsung.apk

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

# The web assets are the same for both stores. The Capacitor config keeps the
# Google Play app id in it, because the app does not use the id for anything
# that has to differ between the two stores: the Android install package is
# the applicationId, and the WebView content is served from the app itself.
& npm run android:sync
if ($LASTEXITCODE -ne 0) {
    throw "Android web asset sync failed with exit code $LASTEXITCODE."
}

Push-Location (Join-Path $repoRoot 'android')
try {
    & ./gradlew.bat assembleRelease "-PappIdSuffix=$AppIdSuffix"
    if ($LASTEXITCODE -ne 0) {
        throw "Gradle release APK build failed with exit code $LASTEXITCODE."
    }
} finally {
    Pop-Location
}

$builtApk = Join-Path $repoRoot 'android/app/build/outputs/apk/release/app-release.apk'
if (-not (Test-Path $builtApk)) {
    throw "Gradle completed without producing the expected APK: $builtApk"
}

# ---------- Package name ----------
#
# The whole point of this build is the package name, so it is read back out of
# the APK rather than assumed from the Gradle property that was passed in.

$aapt2 = Get-ChildItem (Join-Path $sdkPath 'build-tools') -Directory |
    Sort-Object Name -Descending |
    ForEach-Object { Join-Path $_.FullName 'aapt2.exe' } |
    Where-Object { Test-Path $_ } |
    Select-Object -First 1
if (-not $aapt2) {
    throw 'aapt2 not found under the build-tools directory.'
}

$badging = (& $aapt2 dump badging $builtApk 2>&1 | Out-String)
if ($LASTEXITCODE -ne 0) {
    throw "aapt2 could not read the built APK: $builtApk"
}

$expectedPackage = 'com.keyrulebell.grade12exam' + $AppIdSuffix
$packageLine = Select-String -InputObject $badging -Pattern "package: name='([^']+)'" | Select-Object -First 1
if (-not $packageLine -or $packageLine.Matches[0].Groups[1].Value -ne $expectedPackage) {
    $actual = if ($packageLine) { $packageLine.Matches[0].Groups[1].Value } else { 'unknown' }
    throw "The APK carries package $actual but the Galaxy Store build must be $expectedPackage."
}
Write-Output "package          : $expectedPackage"

$versionCode = [regex]::Match($badging, "versionCode='(\d+)'").Groups[1].Value
$versionName = [regex]::Match($badging, "versionName='([^']+)'").Groups[1].Value
Write-Output "version          : $versionCode ($versionName)"

# ---------- Signing verification ----------
#
# A release APK must carry the release certificate, never the debug one, so
# both fingerprints are compared before the file is handed over.

$apksigner = Get-ChildItem (Join-Path $sdkPath 'build-tools') -Directory |
    Sort-Object Name -Descending |
    ForEach-Object { Join-Path $_.FullName 'apksigner.bat' } |
    Where-Object { Test-Path $_ } |
    Select-Object -First 1
if (-not $apksigner) {
    throw 'apksigner not found under the build-tools directory.'
}

$previousAction = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
$certText = (& $apksigner verify --print-certs $builtApk 2>&1 | Out-String)
$verifyExit = $LASTEXITCODE
$ErrorActionPreference = $previousAction
if ($verifyExit -ne 0) {
    throw "apksigner could not verify the release APK: $builtApk"
}
Write-Output $certText

if ($certText -notmatch 'certificate SHA-256 digest:\s*([0-9a-fA-F]+)') {
    throw 'apksigner did not report a SHA-256 certificate digest.'
}
$releaseSha = $Matches[1].ToLower()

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

# ---------- Output ----------
#
# The Google Play build writes to the same Gradle output directory, so the
# Galaxy Store APK is moved out of it into a directory of its own. It is moved
# rather than copied on purpose: leaving a Galaxy Store APK in the directory
# the Google Play APK comes from would put two different apps - two different
# package names - under the same file name, and the wrong one could be
# uploaded to the wrong store. A missing file in that directory is safe,
# because the Play build regenerates it.

$galaxyDir = Join-Path $repoRoot 'android/app/build/outputs/apk/galaxy'
New-Item -ItemType Directory -Force -Path $galaxyDir | Out-Null
$galaxyApk = Join-Path $galaxyDir 'app-release-samsung.apk'
Move-Item -Path $builtApk -Destination $galaxyApk -Force

$sizeKb = [Math]::Round((Get-Item $galaxyApk).Length / 1KB, 1)
$sha256 = (Get-FileHash -Path $galaxyApk -Algorithm SHA256).Hash.ToLower()
Write-Output "apk sha256        : $sha256"
Write-Output "Signed Galaxy Store APK ready: $galaxyApk ($sizeKb KB)"
