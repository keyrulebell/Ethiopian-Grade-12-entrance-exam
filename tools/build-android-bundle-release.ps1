$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $repoRoot

# Google Play requires an Android App Bundle (.aab), not an APK. The bundle is
# signed with the release key, which becomes the *upload* key once Play App
# Signing is enabled. The same keystore as the APK build is used, so
# android/keystore.properties (git-ignored) or the GRADE12_* environment
# variables drive the signing here too.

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
    & ./gradlew.bat bundleRelease
    if ($LASTEXITCODE -ne 0) {
        throw "Gradle release bundle build failed with exit code $LASTEXITCODE."
    }
} finally {
    Pop-Location
}

$bundlePath = Join-Path $repoRoot 'android/app/build/outputs/bundle/release/app-release.aab'
if (-not (Test-Path $bundlePath)) {
    throw "Gradle completed without producing the expected bundle: $bundlePath"
}

# ---------- Signing verification ----------
#
# An app bundle is JAR-signed rather than APK-signed, so the signer is read
# out of the bundle itself: jarsigner checks that the JAR signature is intact,
# and keytool prints the signer certificate, whose SHA-256 fingerprint must
# match the release certificate. It must never be the debug certificate.

$keystorePropsPath = Join-Path $repoRoot 'android/keystore.properties'
$storeFile = $env:GRADE12_KEYSTORE
$keyAlias = $env:GRADE12_KEY_ALIAS
$storePassword = $env:GRADE12_STORE_PASSWORD

if (Test-Path $keystorePropsPath) {
    # Properties files written on Windows often carry a UTF-8 byte-order mark.
    # Properties.load would fold that mark into the first key name, so the
    # keystore path would silently read as missing. Strip it and read as UTF-8.
    $props = New-Object System.Collections.Specialized.OrderedDictionary
    $bytes = [System.IO.File]::ReadAllBytes($keystorePropsPath)
    if ($bytes.Length -gt 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF) {
        $bytes = $bytes[3..($bytes.Length - 1)]
    }
    $text = [System.Text.Encoding]::UTF8.GetString($bytes)
    foreach ($line in ($text -split "`r?`n")) {
        $trimmed = $line.Trim()
        if (-not $trimmed -or $trimmed.StartsWith('#')) { continue }
        $separator = $trimmed.IndexOf('=')
        if ($separator -lt 1) { continue }
        $name = $trimmed.Substring(0, $separator).Trim()
        $value = $trimmed.Substring($separator + 1).Trim()
        if ($name -eq 'storeFile' -and -not $storeFile) { $storeFile = $value }
        if ($name -eq 'keyAlias' -and -not $keyAlias) { $keyAlias = $value }
        if ($name -eq 'storePassword' -and -not $storePassword) { $storePassword = $value }
    }
}

if (-not $storeFile -or -not $keyAlias -or -not $storePassword) {
    throw 'Release keystore details not found. Set android/keystore.properties or the ' +
        'GRADE12_KEYSTORE, GRADE12_KEY_ALIAS and GRADE12_STORE_PASSWORD environment variables.'
}

$jarsigner = Join-Path $javaPath 'bin/jarsigner.exe'
$keytool = Join-Path $javaPath 'bin/keytool.exe'
if (-not (Test-Path $jarsigner) -or -not (Test-Path $keytool)) {
    throw "jarsigner/keytool not found under $javaPath\bin."
}

# keytool and jarsigner write JVM warnings to stderr, which PowerShell would
# otherwise turn into a terminating error, so their exit codes are checked.
$previousAction = $ErrorActionPreference
$ErrorActionPreference = 'Continue'

$keystoreList = (& $keytool -list -v -keystore $storeFile -storepass $storePassword -alias $keyAlias 2>&1 | Out-String)
$keytoolExit = $LASTEXITCODE
$ErrorActionPreference = $previousAction
if ($keytoolExit -ne 0) {
    throw "keytool could not read the release keystore: $storeFile"
}

$releaseSha = $null
if ($keystoreList -match 'SHA256:[ \t]*([0-9A-F:]+)') {
    $releaseSha = ($Matches[1] -replace ':', '').ToLower()
} else {
    throw 'keytool did not report a SHA-256 fingerprint for the release key.'
}

$previousAction = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
$bundleVerify = (& $jarsigner -verify $bundlePath 2>&1 | Out-String)
$jarsignerExit = $LASTEXITCODE
$ErrorActionPreference = $previousAction
if ($jarsignerExit -ne 0) {
    throw "jarsigner could not verify the release bundle: $bundlePath"
}
if ($bundleVerify -notmatch 'jar verified') {
    throw "jarsigner did not report the bundle as verified: $bundlePath"
}

# keytool prints the signer's certificate straight out of the signed bundle,
# which is the same fingerprint format the keystore listing uses, so the two
# can be compared without reformatting anything by hand.
$previousAction = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
$bundleCert = (& $keytool -printcert -jarfile $bundlePath 2>&1 | Out-String)
$printcertExit = $LASTEXITCODE
$ErrorActionPreference = $previousAction
if ($printcertExit -ne 0) {
    throw "keytool could not read the signer certificate from the bundle: $bundlePath"
}

$bundleSha = $null
if ($bundleCert -match 'SHA256:[ \t]*([0-9A-F:]+)') {
    $bundleSha = ($Matches[1] -replace ':', '').ToLower()
} else {
    throw 'keytool did not report a SHA-256 fingerprint for the bundle signer.'
}

if ($bundleSha -ne $releaseSha) {
    throw ("The bundle is signed with $bundleSha but the release key is $releaseSha. Aborting.")
}

$debugKeystore = Join-Path $env:USERPROFILE '.android/debug.keystore'
if (Test-Path $debugKeystore) {
    $previousAction = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    $debugList = (& $keytool -list -v -keystore $debugKeystore -storepass android -alias androiddebugkey 2>&1 | Out-String)
    $ErrorActionPreference = $previousAction
    if ($debugList -match 'SHA256:[ \t]*([0-9A-F:]+)') {
        $debugSha = ($Matches[1] -replace ':', '').ToLower()
        if ($debugSha -eq $bundleSha) {
            throw "The bundle carries the debug certificate ($bundleSha). Aborting."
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

$sizeKb = [Math]::Round((Get-Item $bundlePath).Length / 1KB, 1)
$sha256 = (Get-FileHash -Path $bundlePath -Algorithm SHA256).Hash.ToLower()
Write-Output "bundle sha256      : $sha256"
Write-Output "Signed release bundle ready: $bundlePath ($sizeKb KB)"
