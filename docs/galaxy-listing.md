# Galaxy Store listing

Everything the Seller Portal asks for, written out once so the listing, the app and the
privacy policy say the same thing. The Galaxy Store fields are not the Play fields: the
limits below are the ones the [Content Publish
API](https://developer.samsung.com/galaxy-store/galaxy-store-developer-api/content-publish-api/reference.html)
documents, and the copy is written to fit them.

The binary behind this listing is the Galaxy Store build, which installs under its own
package name so a Galaxy Store install and a Google Play install can sit on the same phone
without one overwriting the other. See [Galaxy Store signing and the package
name](galaxy-app-signing.md).

## The fields

- **App title (100 bytes max):** Grade 12 Entrance Exam
- **Short description (40 bytes max):** Offline Grade 12 entrance exam practice
- **Long description (4000 bytes max):** the full description below
- **Category:** Education
- **Icon:** `assets/icon-512.png` - 512 x 512 PNG, under 1024 KB
- **Screenshots:** the four phone screenshots in `play/` - 1920 x 1080 PNG
- **Age rating:** 12+
- **Developer name:** KeyRuleBell
- **Copyright holder:** KeyRuleBell
- **Support email:** kirubeltadele560@gmail.com
- **Supported site URL:** https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/
- **Privacy policy URL:** https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/privacy.html
- **Source code URL:** https://github.com/keyrulebell/Ethiopian-Grade-12-entrance-exam (MIT-licensed software; original question content and branding are not covered by that licence)
- **Paid:** No
- **In-app purchases:** No
- **Google Play services:** No
- **GMS in the binary:** No
- **Price:** Free in every country

### The name and the icon have to match the installed app

Samsung's [Points to Consider Before App
Registration](https://seller.samsungapps.com/getSellerGuide.as#/0201080000) guide lists this
among the frequent reasons for app review failure:

> The name of the app and the icon that you entered when you submitted the app must be the
> same as those of the app installed on the device

So the title above is **Grade 12 Entrance Exam**, not the longer Play Store title. That is
the launcher label of the app on the device: `android/app/src/main/res/values/strings.xml`
sets `app_name` and `title_activity_main` to `Grade 12 Entrance Exam`, and that is the
name under the icon on the home screen.

The Google Play listing uses `Ethiopian Grade 12 Exam Prep` because Play does not require
the store title to be the device label. Samsung does, so the two stores carry different
titles for the same app. The title is not changed in the app to suit the store: the app on
the device is the one that is already built and signed.

The icon matches as well. The listing uses `assets/icon-512.png`, and the launcher icon in
the build is the same graduation-cap artwork from `android/app/src/main/res/mipmap-*`, at
the sizes Android expects for the device density.

The two URL fields are the same ones the Play listing publishes, so one live privacy policy
covers both stores.

## The age rating, and why 12+

Galaxy Store has one age rating where Play has a content rating and a separate target
audience, so the Play answers do not map across one for one. Play said *Everyone* for the
content and *13 and over* for the audience. Galaxy Store's buckets are 0 (all ages), 4, 12,
16 and 18.

The app is **12+**. It is exam preparation for secondary-school students with no mature
content, no advertising and no user-generated content, so it is comfortably inside the
12+ band. 12+ is also the closest Galaxy Store bucket to the Play audience of 13 and over
without being stricter than Play: choosing 16+ would lock out the 13 to 15 year olds the
Play listing deliberately admits, and choosing 0 would claim suitability for children the
Play listing does not.

## Full description

```
Prepare for Ethiopia's Grade 12 university entrance exam with a free practice app that
works offline and needs no sign-up.

PRACTICE THE WAY THE EXAM FEELS
• Practice, Mock Examination, Revision and Adaptive Practice modes
• Timed mock exams that keep the answers hidden until you submit
• Ten subjects: Mathematics, English, Physics, Chemistry, Biology, Economics,
  Geography, Civics and Ethical Education, Scholastic Aptitude Test and History
• 170 original practice questions written for this app in the entrance-exam format, each
  with the correct answer and a worked explanation
• Revision brings back the questions you got wrong, and adaptive practice targets the
  topics you keep missing

KNOW WHAT TO FIX
• A study dashboard with accuracy, streaks, XP, badges, a progress trend and a topic map
• Every answer is recorded on your device, so the dashboard reflects your own work
• Light and dark mode, plus colour themes you unlock as you go

BUILT FOR THE WAY YOU STUDY
• Works offline. Install it once and keep practising with no connection
• No account and no sign-up: your progress stays on your device
• No ads, no tracking and no analytics
• An optional AI tutor can explain a topic or set extra practice. It is off by default;
  if you turn it on, you connect your own OpenAI, Anthropic or local Ollama endpoint and
  use your own API key, which the app keeps in memory and never stores

Free to use. The app's source code is published under the MIT License; the original
practice questions and branding are not covered by that licence.
```

## Graphics

| Asset | File | Spec |
| --- | --- | --- |
| App icon | `assets/icon-512.png` | 512 x 512 PNG, 32-bit, with alpha, under 1024 KB |
| Screenshot 1 | `play/phone-01-home.png` | 1920 x 1080 PNG - the home screen |
| Screenshot 2 | `play/phone-02-question.png` | 1920 x 1080 PNG - a question with its answer and explanation |
| Screenshot 3 | `play/phone-03-dashboard.png` | 1920 x 1080 PNG - the study dashboard |
| Screenshot 4 | `play/phone-04-mock-exam.png` | 1920 x 1080 PNG - a mock examination with the timer running |

The screenshots are the same files the Play listing uses. They are captured from the build
the app ships (`dist-android/`) at a phone viewport, so they show the interface Galaxy
Store users get, and they are within Galaxy Store's own limits: 320 to 3840 pixels on the
longest edge and no more than a 2:1 aspect ratio.

Galaxy Store asks for 4 to 8 screenshots and this listing registers exactly 4, which is
the minimum. A fifth would have to be a real screen of the app rather than a re-run of the
existing four.

Samsung's guide also asks that the screenshots and the description match the app that is
actually installed, and that the app name and description are written in English. Both hold
here: the screenshots are the shipped build, and every field in this listing is in English.

Regenerate them with:

```sh
npm run play:assets
```

## Content and copyright declaration

### What the app contains

- **170 original practice questions**, written by the developer for this app in the
  entrance-exam format, each with its own answer and a worked explanation.
- The app's own interface, code, icons and graphics.

### What it does not contain

- **No third-party content.** No exam papers, no answer keys and no question material
  copied from anyone else. The shipped app does not name a third-party source at all.
- No advertising, no trackers and no third-party SDKs.
- The questions are practice material written for this app, not reproductions of official
  papers, and every question says so where it is shown.

### The declaration to enter in Seller Portal

```
All question content in this app is original practice material written by the developer
for this app. It contains no third-party exam content, no reproduced exam papers and no
answer keys from other sources.
```

### If written permission to reuse published papers arrives later

Third-party sourced material stays out of this repository and out of this release. If a
written permission arrives, any release that includes that material is prepared separately
from the private archive, with attribution, and never as a different listing:

1. Record the permission in `docs/source-permission.json` - status `granted` plus the
   written evidence, which stays in the private archive - and keep the sourced material in
   the private archive, never in this public repository.
2. Raise `versionCode` in `android/app/build.gradle` above the version already on the
   Galaxy Store listing.
3. Build the release from the private archive under the terms of the permission and upload
   it as an update of the same app.
4. Keep the attribution: every sourced question keeps its source label and its link to the
   paper it came from, and the release notes credit the publisher of those papers.
5. Update this listing: the question count changes and the copyright declaration has to
   name the source and the permission, because the app is no longer original practice
   material only.

## What a reviewer checks, and where the answer is

Samsung's [App Distribution
Guide](https://developer.samsung.com/galaxy-store/distribution-guide.html) says the
metadata must accurately show and describe the app, must be appropriate for users of all
ages, must not carry misleading keywords, and must specify an age rating and category. The
screenshots and the description above are the app's actual screens and its actual
behaviour, so they satisfy that without any separate claim.

Two guide rules are worth naming because they look like obstacles and are not:

- **"Multiple similar apps must not be submitted."** This is about submitting near-duplicates
  of one app into Galaxy Store. The same app under two different package names in two
  different stores is what Samsung's own [Cross-Store
  Updates](https://developer.samsung.com/galaxy-store/cross-store-updates.html) guidance
  recommends, and it is why this listing ships as `com.keyrulebell.grade12exam.samsung`.
- **Login details for review.** The guide asks for login information only for apps that
  require a user account. This app has no account and no sign-in, so there is nothing to
  supply and everything is usable straight after install.

## The review checklist, checked against the app

Samsung's [Points to Consider Before App
Registration](https://seller.samsungapps.com/getSellerGuide.as#/0201080000) guide lists the
frequent reasons for app review failure. Each one is checked here against what actually
ships:

| Checklist item | This app |
| --- | --- |
| The app is not forced to shut down under any operating conditions | The app has no forced-exit path. The system back button asks before leaving an exam, and an in-progress exam is never interrupted. |
| No installation or execution errors | The release APK installs and launches, verified on the signed build. |
| No resolution errors | The interface is responsive, with the light and dark themes the app ships. |
| Correct sounds under all operating conditions | The app makes no sound of its own. |
| The submitted name and icon are the same as the installed app | Title **Grade 12 Entrance Exam** is the device launcher label, and the icon is the same graduation-cap artwork. See above. |
| The screenshots and description match the installed app | The screenshots are captured from the shipped build, and the description lists the modes and subjects the app really has. |
| No words or phrases that can confuse users | The title and description are plain and describe exam practice only. |
| A test account is provided if an account is required | Not applicable: the app has no account and no sign-in. |
| The name and description are written in English | Both are, in full. |
| No intellectual property rights are violated | The questions are original practice material, the icon and artwork are the developer's own, and no third-party brand, logo or trademark is used. |

## Before the first upload

The order of the account gates, the binary to upload and what still needs a person is in
[Getting the app live on Galaxy Store](galaxy-launch.md).
