# Galaxy Store signing, the package name and the technical requirements

The Galaxy Store copy of the app is a separate app from the Google Play copy: it installs
under its own package name, it is signed by us, and it has to clear technical requirements
that Google Play does not have. This page records each of those decisions and the reason
behind it.

## The package name

| Build | Package name | Where it runs |
| --- | --- | --- |
| Google Play | `com.keyrulebell.grade12exam` | The Play listing |
| Galaxy Store | `com.keyrulebell.grade12exam.samsung` | The Galaxy Store listing |

Samsung's [Cross-Store
Updates](https://developer.samsung.com/galaxy-store/cross-store-updates.html) guidance lays
out the four cases for an app published in more than one store:

| Case | Method | Overwrites | Recommended |
| --- | --- | --- | --- |
| 1 | Different package name | No - two versions can be installed | Yes |
| 2 | Different signing key | No - users get errors updating | |
| 3 | Higher version code | Yes - only the Galaxy Store version is overwritten | |
| 4 | None | Yes - any store can overwrite any other | |

Case 1 is the recommended one and it is the one used here. With a distinct package name a
student can keep the Play install and install the Galaxy Store copy beside it, neither
replacing the other, and neither one failing to update because the two were signed with
different keys.

This matters here because the two stores will sign with different keys anyway. Google Play
holds the app-signing key once [Play App Signing](play-app-signing.md) is enabled, and
Galaxy Store would hold a key of its own, so case 2 would have applied as well. A distinct
package name removes the problem instead of working around it.

The suffix arrives as a Gradle property, so one Gradle file builds both:

```sh
npm run android:aab:release      # Google Play
npm run android:apk:galaxy       # Galaxy Store
```

`android/app/build.gradle` appends `appIdSuffix` to the applicationId, and
`tools/build-android-galaxy.ps1` passes `.samsung`. The quoted base name stays on its own
line so the Capacitor CLI, which rewrites the applicationId line from
`capacitor.config.json`, still finds it and rewrites it to the same value.

The Java package and the namespace stay `com.keyrulebell.grade12exam` in both builds. That
is deliberate: the source package is not the install package, and only the applicationId
has to differ for the two installs to coexist.

## The signing key

The Galaxy Store upload is an **APK signed with our own release key**, not an AAB.

That choice decides who holds the key that signs the app on the device:

| Upload | Who signs the installed app |
| --- | --- |
| APK signed with our key | We do, with the release key |
| AAB with our uploaded key | Galaxy Store does, using our key |
| AAB with the Galaxy Store key | Galaxy Store does, using its own key |

Galaxy Store accepts both formats. The [FAQ](https://developer.samsung.com/galaxy-store/faq.html)
notes that it generates a universal APK from an AAB, and that [Play Asset
Delivery](https://developer.samsung.com/galaxy-store/faq.html) and Play Feature Delivery are
not supported there. None of that matters for this app: there is no asset or feature
delivery in the build, and the whole web app is inside the binary either way.

An AAB upload would put the signing key into Galaxy Store's key management system, and
Galaxy Store would re-sign the app itself. That is a key we would then have to trust
Samsung with and to be able to reclaim. An APK keeps the key here: we sign the file, we
upload the signed file, and the key never leaves this machine. It is the same release
keystore the Play build uses, described in [Play App Signing and the upload
key](play-app-signing.md), with the same SHA-256 fingerprint:

```
05:C6:CA:24:62:4B:AC:72:2D:3B:11:AF:F4:97:5C:45:5E:A6:54:A8:4C:3D:74:59:05:EA:2C:5F:08:3E:1F:AB
```

The keystore itself is at `%USERPROFILE%\android-release-keys\grade12-exam-release.keystore`,
outside this repository, with the backup rules in [Play App Signing and the upload
key](play-app-signing.md).

`npm run android:apk:galaxy` verifies the signer before handing the file over: it reads the
certificate out of the APK with `apksigner`, compares it against the release certificate
and against the debug certificate, and refuses to produce the file if either does not
match. It also reads the package name back out of the built APK with `aapt2` and fails if
it is not `com.keyrulebell.grade12exam.samsung`, because the package name is the whole
point of this build and it is worth checking rather than assuming.

Output:

```
android/app/build/outputs/apk/galaxy/app-release-samsung.apk
```

The Google Play build writes to the same Gradle output directory, so the Galaxy Store APK
is moved to a directory of its own.

## The technical requirements

Galaxy Store's rules are stricter than Google Play's in three ways, and one of them has a
deadline.

### Target API level

Galaxy Store requires `targetSdkVersion` of **API level 33 or higher** for a new app or
an update, and from **1 February 2027** it requires **API level 36 or higher**, up from 34.
Wear OS apps must target API 35 or higher from the same date, up from 33. A binary that
does not meet the requirement cannot be submitted at all: the upload is blocked.

This project targets API level 37 (`android/variables.gradle`), which clears both the
current rule and the 2027 rule, so there is nothing to do and nothing to schedule.

### The 64-bit binary

Galaxy Store requires **at least one 64-bit binary** in the registered app, and has since
1 November 2023.

This app ships no native code at all. The built APK and the built bundle both contain zero
`.so` entries, because the app is a WebView wrapper around JavaScript and the only native
code involved is the Android platform's own WebView. A build with no native libraries
carries no 32-bit-only code, so the 64-bit requirement is satisfied by construction rather
than by a flag. The rule exists to stop apps shipping 32-bit-only native libraries; there
are none here.

### The 16 KB page size

From **1 February 2027**, Galaxy Store requires Android app binaries to **support the 16 KB
memory page size**, and binaries that do not are not accepted. This follows the same change
Google Play is making, as 16 KB page support expands with Android 15.

With no native libraries there is no ELF binary to align, so the app cannot fail this
check. It is worth stating plainly: the requirement is about native code, and there is
none.

## The data the app handles

Galaxy Store asks the same kinds of questions as the Play Data safety form, and the answers
are the same, for the same reasons: **no data collected, no data shared**.

| What is asked | The answer | Why |
| --- | --- | --- |
| Does the app collect or share user data? | **No.** | No server, no account, no sign-in. Everything recorded stays in the device's own storage. |
| Is data encrypted in transit? | Not applicable. | There is no traffic to encrypt. |
| Can a user request deletion of their data? | Not applicable. | There is no account and no server-side copy to delete. "Reset all data" clears the on-device records, and uninstalling removes them. |
| Does the app contain an ad SDK? | **No.** | No advertising or analytics SDK is present. |
| Does the app use Firebase or Google Play services? | **No.** | `android/app/google-services.json` is absent, so the `com.google.gms.google-services` plugin is skipped, and the app declares no `play-services` dependency. The listing records "Google Play services: No" for the same reason. |
| What permissions does the app request? | Internet, plus a write permission capped at API 28. | No location, contacts, camera, microphone, sensors or advertising identifier. |

Two things to keep straight when the questions are answered:

- **"Analytics" in this codebase means the on-device study statistics.** The `analytics()`
  function in `app.js` computes the student's own accuracy, streaks and topic map from
  local records. It is not a tracking SDK and it sends nothing anywhere.
- **The AI tutor is a transfer, but a user-initiated one.** When the user configures a
  provider and sends a prompt, that prompt and their own API key travel to that provider.
  The developer never receives them, so they are not data this app collects or shares, and
  the declaration stays "no data collected or shared". It is described in the privacy
  policy and in the AI Settings panel anyway, because a user is entitled to know before
  typing anything. If a reviewer asks about it, point at those two places and at the fact
  that the provider is the user's own choice.

If the answers and the policy ever disagree, the policy is the description of the app, and
the answers get corrected to match it.

## Two package names in one policy

The privacy policy names the Android package, and there are now two of them. It names both,
so a reviewer reading the policy for either listing finds the package they are looking at.
