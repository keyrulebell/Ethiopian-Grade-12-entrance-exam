# Getting the app live on Google Play

The account gates come in a fixed order, and this project is on a **personal** account,
so every gate below applies. What is already built is listed at the end; what is left is
the part that needs you, other people, and time.

## Which gates apply

| Account type | Closed-test gate | Device verification |
| --- | --- | --- |
| Personal, created after 13 November 2023 | **Yes** - 12 testers, 14 continuous days | Yes |
| Personal, created on or before 13 November 2023 | No | Yes, for new accounts |
| Organization | No | Not listed for this account type |

Google's own wording: personal accounts created after 13 November 2023 must run a closed
test for their app with at least 12 testers who have been opted in continuously for at
least 14 days before the app is eligible for distribution.

- [App testing requirements for new personal developer accounts](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Device verification requirements for new developer accounts](https://support.google.com/googleplay/android-developer/answer/14316361)
- [Verify your developer identity information](https://support.google.com/googleplay/android-developer/answer/10841920)

## The gates, in order

### 1. The developer account

Play Console sign-up, the one-time USD 25 registration fee, a Google Payments profile
linked to the account, and the account type. For this project the type is **"Yourself"**:
a personal account. The Google account that owns it is the one that signs in to Play
Console and to the Play Console mobile app.

### 2. Identity verification

Legal name and address come from the linked Payments profile. If that profile is not
verified, Play Console asks for an official government identity document in the same
name. The developer email shown on Google Play is verified with a code, and the contact
email and phone are verified with one-time passwords.

For an individual account, the contact phone number can only be verified **after** identity
verification and device verification are done - the order is not flexible.

### 3. Device verification

Personal accounts must prove they can reach a real Android device before the app can be
published.

1. Sign in to Play Console on the web as the account owner.
2. On the **Home** page, find **Verify that you have access to an Android mobile device**
   and click **View details**.
3. Scan the QR code, which opens the **Play Console mobile app** on the device.
4. In the app, sign in as the account owner, select the developer account, tap **Verify**
   and follow the instructions.
5. The task disappears from the Home page once it is done.

Any non-rooted physical Android device on Android 10 or later works. The same device can
verify several accounts, and the phone number of the device is not collected.

### 4. The app setup

Everything Play asks about the app itself. It is written out and ready to paste:

- the store listing - name, descriptions, category, contact details and the privacy
  policy URL - in [play-listing.md](play-listing.md);
- the store graphics in `play/`, including the 1024x500 feature graphic and four 16:9
  phone screenshots;
- the privacy policy itself in [privacy.html](../privacy.html), published at
  <https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/privacy.html>;
- the data safety answers, with the evidence behind them, in
  [play-app-signing.md](play-app-signing.md).

The privacy policy URL only starts resolving once the repository is pushed, because GitHub
Pages publishes the repository root. Push before the app is reviewed.

### 5. Version codes

The first upload carries **versionCode 1**. Google Play rejects an upload whose versionCode is
not higher than the one already on the listing, so every later upload needs a new one:

1. Raise `versionCode` in `android/app/build.gradle`. The version name only changes when the
   release is a new one.
2. Rebuild with `npm run android:aab:release`. The build prints the version it is about to ship.
3. Update `release/CHECKSUMS.txt` and the README row with the new APK's digest, and commit the
   rebuilt APK.

`npm run test:android:version` checks that the Gradle file, the committed APK and the checksum
file all carry the same version, so a half-finished bump fails the suite rather than the console.

### 6. Upload the first bundle to a closed track

Test and release > Testing > Closed testing > create the track, then create a release and
upload the bundle:

```sh
npm run android:aab:release
# android/app/build/outputs/bundle/release/app-release.aab
```

Raise `versionCode` in `android/app/build.gradle` above the version already on the
listing (`1` today) before each upload.

### 7. Fourteen days of closed testing

This is the gate that takes real time, and the rules are precise:

- **Opted in, not invited.** An address on the tester list does not count until that
  person opens the opt-in link and joins.
- **Closed testing only.** Internal testing and emailed APKs do not count towards the
  requirement.
- **In a row.** A tester who opts out and later opts back in starts their own 14 days
  again.
- **Counted backwards.** On the day you apply, at least 12 people must be opted in, and
  each must have been opted in for the whole 14 days before it.
- **Engagement counts.** Google can send an application back if the testers did not
  really use the app, so the testers should actually practise with it.
- **Keep spares.** If somebody opts out mid-period, the replacement has to be opted in
  before the day you apply for their own 14 days to be complete.

Tell the testers about the 14-day rule when you invite them, and send a reminder before
day 14. Recruit more than 12 so a drop-out does not cost the fortnight.

### 8. Apply for production

On the **Dashboard**, **Apply for production** appears once the 14 days are complete. The
form has three sections: about the closed test, about the app or game, and about
production readiness. Answer it from the listing copy and from the real test history.

Reaching day 14 unlocks the form; it does not publish the app. Google reviews the
application, and if it decides more testing is needed - fewer than 12 opted-in testers, or
not enough engagement - the closed test keeps running and you apply again.

### 9. Publish

Production release, review, live.

## Android developer verification

Android requires apps to be registered by a verified developer before users can install
them on certified devices. Since 30 September 2026 all Play package names must be
registered, and packages that are not registered are removed from Play.

- **Most packages register themselves.** Google auto-registers 99% of Play apps, and a new
  app is registered when it is created in Play Console. Check the status on the Play
  Console **Home** page and on the **Android developer verification** page for the app.
- **Manual registration** for the rest: on the Home page, open the app and follow the
  guidance to register the package name. Choose **Add key**, select the app's public
  certificate, then **Get Started to Sign and upload an APK**. Play gives a snippet to add
  to the app, and the app is re-signed with the key that owns the package name before it is
  uploaded.
- **The key to prove ownership with** is the key Play shows as eligible for the package.
  Here that is the release key, the same one that becomes the upload key once Play App
  Signing is enabled. Its backup is described in
  [play-app-signing.md](play-app-signing.md).
- **Re-signing is a script away:**

  ```sh
  powershell -NoProfile -ExecutionPolicy Bypass -File tools/sign-apk.ps1 -InputApk path\to\app.apk
  ```

  It zipaligns the APK, signs it with the release key from `android/keystore.properties`
  and prints the certificate fingerprint so the signature can be checked. The passwords
  are passed to apksigner through environment variables, so they never appear in the
  process arguments.

- Identity verification is usually already covered: a verified Play developer identity
  meets the Android developer verification requirement, so only the package registration
  is left.

- [Registering Play package names](https://support.google.com/googleplay/android-developer/answer/16984799)
- [Android developer verification in Play Console](https://developer.android.com/developer-verification/guides/google-play-console)

## If written permission arrives before the launch

The public repository and the app stay original-practice-only regardless of the permission
record. Third-party sourced material stays outside this repository. If a written permission
arrives while the app is still in closed testing, any release that uses that material is
prepared separately from the private archive:

1. Record it in `docs/source-permission.json` - status `granted` plus the written
   evidence, which stays in the private archive - and run `node build.js` to check the
   record. The build fails if the record claims a grant with no evidence behind it, and
   the public bank check still rejects any question that is not `practice`.
2. Raise `versionCode` in `android/app/build.gradle` above the version already on the
   listing, build the release from the private archive under the permission terms with
   `npm run android:aab:release`, and upload it as an update of the same app - never as a
   second listing.
3. Keep the attribution: every sourced question keeps its source label and its link to the
   paper it came from, and the release notes credit the publisher of those papers.
4. Update the listing copy in [play-listing.md](play-listing.md): the question count
   changes and the copyright declaration has to name the source and the permission,
   because the app is no longer original practice material only.

## What is left, and who does it

| Step | Who | Blocking? |
| --- | --- | --- |
| Create the account, pay the fee | You | Yes |
| Identity verification (government ID, emails, phone) | You | Yes |
| Device verification in the Play Console mobile app | You, on an Android phone | Yes |
| Push the repository so the policy URL is live | You (or ask me) | Yes |
| Upload the bundle to a closed track | You in the console, bundle is ready | Yes |
| Recruit 12 testers and keep them opted in for 14 days | You and the testers | Yes, and it takes a fortnight |
| Apply for production and answer the form | You | Yes |
| Register the package name for Android developer verification | You in the console, script provided | Yes |
