# Google Play store listing

Everything the Play Console asks for, written out once so the listing, the app and the
privacy policy say the same thing. The graphics are in `play/` and the copy is below.

## The fields

- **App name (30 characters max):** Ethiopian Grade 12 Exam Prep
- **Short description (80 characters max):** Free entrance-exam practice for Ethiopia: 10 subjects, mock exams, offline
- **Category:** Education
- **Tags:** Exam preparation, Study, Education
- **Support email:** kirubeltadele560@gmail.com
- **Support website:** https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/
- **Privacy policy URL:** https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/privacy.html
- **Contains ads:** No
- **In-app purchases:** No
- **Target audience and content:** 13 and over
- **App access:** All functionality is available without sign-in
- **Content rating (IARC):** Everyone

## Graphics

| Asset | File | Spec |
| --- | --- | --- |
| App icon | `assets/icon-512.png` | 512 x 512 PNG (32-bit, with alpha) |
| Feature graphic | `play/feature-graphic-1024x500.png` | 1024 x 500 PNG, 24-bit, no transparency |
| Phone screenshot 1 | `play/phone-01-home.png` | 1920 x 1080 PNG, 16:9 — the home screen |
| Phone screenshot 2 | `play/phone-02-question.png` | 1920 x 1080 PNG, 16:9 — a question with its answer and explanation |
| Phone screenshot 3 | `play/phone-03-dashboard.png` | 1920 x 1080 PNG, 16:9 — the study dashboard |
| Phone screenshot 4 | `play/phone-04-mock-exam.png` | 1920 x 1080 PNG, 16:9 — a mock examination with the timer running |

The screenshots are captured from the build the app ships (`dist-android/`) at a phone
viewport, so they show the same interface Play users get. Regenerate them with:

```sh
npm run play:assets
```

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

### The declaration to enter in Play Console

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
2. Bump `versionCode` in `android/app/build.gradle` above the version already on the
   listing.
3. Build the release from the private archive under the terms of the permission and upload
   it as an update of the same app.
4. Keep the attribution: every sourced question keeps its source label and its link to the
   paper it came from, and the release notes credit the publisher of those papers.

The full order of the launch steps is in [Getting the app live on Google Play](play-launch.md).

## Content rating (IARC)

The questionnaire answers are: no violence, no sexuality, no suggestive language, no
controlled substances, no gambling, no user-generated content or messaging, no location
sharing, no digital purchases and no advertising. The app is educational material for
secondary-school students, so the expected outcome is **Everyone**.

## Target audience and content

**13 and over.** The app is a study tool for Grade 12 students. It has no ads, no chat, no
user-generated content, no location sharing and no purchases, and it collects no personal
data. See the privacy policy for what the optional AI tutor sends.

## App access

**All functionality is available without sign-in.** No login, no account and no special
instructions are needed to use the app: open it, pick a subject and start. The optional AI
tutor is off by default, and everything works without it.

## Ads and purchases

The app contains no ads and offers no in-app purchases. It is free.

## Data safety

The Data safety form is answered as **no data collected, no data shared**, with the
evidence in the repository. The reasoning, and what to say if a reviewer asks about the AI
tutor, are in [Play App Signing and the upload key](play-app-signing.md).

## Before the first upload

The order of the account gates, and what still needs a person, is in
[Getting the app live on Google Play](play-launch.md).

1. The repository is public and GitHub Pages serves the privacy policy at the URL above;
   confirm it returns a live, public web page before submitting.
2. The first upload carries **versionCode 1**. `npm run test:android:version` keeps the
   Gradle file, the committed APK and the checksum file on the same version.
3. Build the bundle with `npm run android:aab:release` and upload
   `android/app/build/outputs/bundle/release/app-release.aab`.
4. Enrol in Play App Signing as described in
   [Play App Signing and the upload key](play-app-signing.md), so the current keystore
   becomes the upload key and Google holds the app-signing key.
