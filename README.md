<div align="center">
  <img src="assets/grade-12-entrance-exam-banner.png" alt="Ethiopian Grade 12 Entrance Exam banner" width="100%">
  <h1>ETHIOPIAN GRADE 12 ENTRANCE EXAM</h1>
  <p><strong>Your preparation. Your progress. Your future.</strong></p>
  <p>Free to use &nbsp;·&nbsp; Web app and Android &nbsp;·&nbsp; Original practice questions</p>
  <p><a href="https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/"><strong>Open the live app →</strong></a></p>
  <p><strong>Android app:</strong> <a href="https://github.com/keyrulebell/Ethiopian-Grade-12-entrance-exam/releases/download/v1.0/grade12-entrance-exam-1.0-release.apk"><strong>download the signed APK</strong></a> (12.98 MB).<br>
  Not yet listed on Google Play or Samsung Galaxy Store.</p>
</div>

A study tool for students preparing for Ethiopia's Grade 12 university entrance exam
(EUEE / matric), built by **KeyRuleBell**. KeyRuleBell is an independent brand, not a
registered company.

The published app carries **170 original practice questions** across all ten subjects.
No third-party exam papers, published answer keys or sourced past-paper questions are
included in this repository, its history, the published site or the Android build.

## Contents

1. [Project overview](#project-overview)
2. [Live app](#live-app)
3. [Screenshots](#screenshots)
4. [Features](#features)
5. [Subjects and question bank](#subjects-and-question-bank)
6. [Licence](#licence)
7. [Installation](#installation)
8. [Project layout](#project-layout)
9. [How to use](#how-to-use)
10. [AI tutor configuration](#ai-tutor-configuration)
11. [Privacy](#privacy)
12. [Android app](#android-app)
13. [Testing and deployment](#testing-and-deployment)
14. [Roadmap](#roadmap)
15. [Contributing](#contributing)

## Project overview

Ethiopian Grade 12 Entrance Exam is a free web application for exam practice and revision.
Choose a study stream, work through subject and practice-year sets, and use feedback and
progress tools to focus your preparation. It installs as a PWA and works offline. The
Android app is built from the same web app with Capacitor.

The app runs entirely in the browser or in the app on the device. Study progress is kept
on the device where you use it.

## Live app

**[Launch the web app](https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/)**

It is a PWA: it installs on a phone, it works offline, and it refreshes itself when a new
version is published.

**Store availability:** the Android app is distributed as a signed APK through
[GitHub Releases](https://github.com/keyrulebell/Ethiopian-Grade-12-entrance-exam/releases/tag/v1.0).
It is **not yet live on Google Play** and **not yet available on Samsung Galaxy Store**.
The launch gates are described in [Google Play launch](docs/play-launch.md) and
[Galaxy Store launch](docs/galaxy-launch.md).

## Screenshots

### Landing page

![Screenshot of the landing page with the hero, live question counts, and the subject picker](assets/app-preview.png)

### Study dashboard and exam setup

![Screenshot of the study dashboard, practice modes, stream selection, and exam setup](assets/app-dashboard.png)

### A question with its answer and explanation

![Screenshot of an original practice question showing the correct answer and the worked explanation](assets/app-question-feedback.png)

### Dark mode

![Screenshot of the app in dark mode](assets/app-dark-mode.png)

## Features

- Natural Science and Social Science study streams, with shared core subjects
- Practice, Mock Examination, Revision, and Adaptive Practice modes
- Ethiopian-calendar practice-year sets by subject and year
- Answer feedback, explanations, difficulty labels, and review of missed questions
- On-device study dashboard with accuracy, streaks, XP, badges, progress trends, and a topic map
- Optional AI tutor for explanations, topic lessons, similar questions, and revision prompts
- Responsive layout, light and dark mode, and unlockable colour themes

## Subjects and question bank

The app covers 10 subjects:

**Mathematics · English Language · Physics · Chemistry · Biology · Economics · Geography · Civics & Government · Scholastic Aptitude Test · History**

| Question set | Count | Status |
| --- | ---: | --- |
| Original practice questions | 170 | Published across the 10 subjects |
| Third-party sourced questions | 0 | Not in this repository |

Every question is an original practice question written for this app in the entrance-exam
format, with four options, a correct answer and a worked explanation. Each question is
labelled as an original practice question, and practice-year sets are study labels only,
not reproductions of official papers. Difficulty labels are authored for the practice
bank. Original practice questions are answer-checked and their option positions are
balanced across A–D in every subject.

### Content policy

Third-party sourced material is not published here. When a written permission is not on
file, nothing from a third-party source is distributed. The public repository holds
original practice questions only, and `build.js` enforces that on every build: it accepts
only `source: "practice"` questions with no past-paper fields or source links.

The record of the permission request and its status is in
[`docs/source-permission.json`](docs/source-permission.json) and
[`docs/source-permission.md`](docs/source-permission.md); the draft request is in
[`docs/permission-request.md`](docs/permission-request.md). Any material received under a
future permission would be prepared for a release from outside this repository, not
committed to it.

### Verification

- `npm test` checks the canonical and published banks, the app logic and exam flows, the
  service worker, the static site, the privacy policy, the store listings, the Play and
  Galaxy launch docs, and public-claim guardrails.
- `npm run test:browser` drives the app in a real browser.
- `npm run test:android`, `npm run test:android:bundle` and `npm run test:android:version`
  check the packaged Android artifacts.

## Licence

- The **software** in this repository (application and build source, tests, scripts and
  documentation) is released under the [MIT License](LICENSE).
- The **content** is not covered by the MIT License: the original practice questions,
  answer options, correct answers and worked explanations in `bank/questions.js`,
  `questions.js` and their generated copies; the KeyRuleBell name, logo, app icons, splash
  art, screenshots and other brand assets; and the README and site copy remain all rights
  reserved by KeyRuleBell. See [CONTENT-LICENSE.md](CONTENT-LICENSE.md).
- The bundled **Inter** and **Outfit** typefaces in `assets/fonts/` are distributed under
  the SIL Open Font License 1.1; see `assets/fonts/OFL-Inter.txt` and
  `assets/fonts/OFL-Outfit.txt`.

## Installation

No package installation is needed to use the app locally.

1. Clone the repository:

   ```sh
   git clone https://github.com/keyrulebell/Ethiopian-Grade-12-entrance-exam.git
   ```

2. Open the project folder and launch `index.html` in a modern browser.

`questions.js` holds the published question bank and sits next to `index.html`; the page
loads it as a separate file, along with `styles.css` and `app.js`, so keep those files
together (or serve the folder over a local web server). It is generated by `node build.js`
from the canonical bank in `bank/questions.js`, so edit that file and rebuild.

## Project layout

| Path | What it is |
| --- | --- |
| `bank/questions.js` | The canonical question bank: 170 original practice questions. The only place questions are edited. |
| `questions.js` | The published bank, generated by `build.js` from `bank/questions.js`. It is what `index.html` loads and what the site serves. Never edit it by hand. |
| `index.html` | The app markup and landing section. Loads `styles.css`, `app.js` and the bank from `questions.js`. |
| `styles.css` | App styles: main interface and gamified progress dashboard. |
| `app.js` | App logic: state, exam flow, dashboard, AI tutor UI and service worker registration. |
| `build.js` | Validates the original-only bank and the permission record, publishes `questions.js`, writes `sitemap.xml` and `robots.txt`, and mirrors the deployable files into `dist/` and `dist-android/`. |
| `404.html` | The page an unknown path returns. It links back into the app. |
| `sitemap.xml`, `robots.txt` | Generated crawler metadata. The sitemap lists the site root and privacy policy only. |
| `dist/` | A mirror of the deployable web subset, for hosting somewhere other than the repository root. Maintainer docs are not mirrored. |
| `dist-android/` | The copy of `dist/` packaged as the Android web assets. It carries no `docs/` folder. |
| `privacy.html` | The privacy policy, published at the site root, listed in the sitemap and linked from the app. |
| `docs/play-listing.md` | The Google Play listing: app name, descriptions, category, content rating, target audience, app access and Data safety answers. |
| `docs/play-launch.md` | The Google Play account gates: identity and device verification, the closed test, production access and package-name registration. |
| `docs/play-app-signing.md` | Play App Signing, the upload key and the Data safety answers. |
| `docs/galaxy-listing.md` | The Galaxy Store listing fields, description, content declaration and review checklist. |
| `docs/galaxy-app-signing.md` | Why the Galaxy build uses its own package name and signed APK, and its technical answers. |
| `docs/galaxy-launch.md` | The Galaxy Store account gates: Samsung account, Seller Portal, commercial seller status and review. |
| `docs/source-permission.json` / `.md` | The source-permission record and reasoning. |
| `docs/permission-request.md` | The draft permission request. |
| `LICENSE` | MIT License for the software. |
| `CONTENT-LICENSE.md` | The carve-out for original questions, brand assets and site copy. |
| `play/` | The store graphics: the 1024x500 feature graphic and the 16:9 phone screenshots. |
| `assets/fonts/` | The bundled Inter and Outfit typefaces, served from the app rather than a font host. |

Run `node build.js` after any change to `bank/questions.js`, `index.html`, `styles.css`,
`app.js` or the assets. It rewrites the published bank, `sitemap.xml`, `robots.txt`,
`dist/` and `dist-android/`. It fails if `index.html` drifts from the canonical origin it
expects, if the canonical bank carries anything other than original practice questions, or
if the permission record claims a grant with no recorded evidence.

You do not have to bump service worker caches by hand. `build.js` derives two cache names
in `service-worker.js` from SHA-256 hashes of what each cache holds: the shell cache covers
the app shell, styles, app logic, tutor, manifest, fonts and icons, while the bank cache
covers exactly `questions.js`. Those two arrays (`SHELL_ASSETS` and `BANK_ASSETS`) in
`service-worker.js` are the single source of truth: a new precached asset is hashed
automatically once it is added there, and the build fails if a listed file is missing or
the lists are invalid. An app-only change rotates the shell cache without re-downloading
the bank, and the bank rotates only when `questions.js` changes. `sitemap.xml` and
`robots.txt` are crawler metadata, not offline assets, so they are not hashed; the sitemap
also carries no build-date `<lastmod>`, so rebuilding on a different day produces
byte-identical output.

The app files are fetched network-first and cached for offline use, so a visitor is never
left on an old shell after a deploy. A new worker also asks the open page whether it is
safe to refresh it: an idle tab updates itself, and a running exam is never interrupted.

## How to use

1. Open the [live app](https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/).
2. Choose Practice, Mock Examination, Revision, or Adaptive Practice.
3. Select a stream, subject and practice year.
4. Set the question count and timing, then begin.
5. Review explanations and use Revision to revisit questions you missed.

Your progress is stored in the current browser or app on your device; it does not sync
automatically between devices.

## AI tutor configuration

The AI tutor is optional. Without an AI connection, the app still provides its built-in
explanations and answer key.

1. Open **AI Settings** in the app.
2. Choose a preset or enter an endpoint and model for OpenAI-compatible, Anthropic, or
   local Ollama service.
3. For a hosted provider, enter your API key. Leave it blank for a local Ollama endpoint.
4. Test the connection, save the settings, and optionally turn on automatic AI replies.

The API key is kept in the current tab's memory and is not saved to browser storage. A
provider may charge for API use. External AI replies are labelled as AI-generated and are
not the official answer key.

**Never commit an API key.** There is no key in this repository or its history. The tutor
takes the key from the person using the app and holds it in memory only.

## Privacy

The app has no server and no account. Study progress, statistics, recorded questions and
settings stay in your device's own storage; there is no copy on any server to sync or
delete. Clearing the app's data, clearing site data in your browser, or uninstalling the
Android app removes all of it.

Two things can leave your device, and only one of them is under your control:

- **The optional AI tutor.** If you connect a provider in **AI Settings** — OpenAI,
  Anthropic or any OpenAI-compatible endpoint such as a local Ollama model — your prompt
  and the API key you type are sent from your device to that provider, which applies its
  own privacy policy and retention terms. The key is held in the tab's memory only and is
  never written to storage. Without connecting a provider, nothing is sent anywhere.
- **The typefaces.** They are bundled in `assets/fonts/`, so the app asks no font host
  for anything. The web version is hosted on GitHub Pages, which receives ordinary web
  server logs.

The full policy is at [`privacy.html`](privacy.html), published at
<https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/privacy.html> and linked
from the app footer and the AI Settings panel. It names the developer (**KeyRuleBell**), a
brand rather than a registered company, and gives a contact address.

## Android app

The signed APK lives at
[`release/grade12-entrance-exam-1.0-release.apk`](release/grade12-entrance-exam-1.0-release.apk).
The download links are:

- <https://github.com/keyrulebell/Ethiopian-Grade-12-entrance-exam/releases/download/v1.0/grade12-entrance-exam-1.0-release.apk> (the v1.0 release)
- <https://github.com/keyrulebell/Ethiopian-Grade-12-entrance-exam/raw/main/release/grade12-entrance-exam-1.0-release.apk> (always the newest file in the repository)
- <https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/release/grade12-entrance-exam-1.0-release.apk> (served by the site)

On the website, the same file is offered as **Get the Android app (.apk)** in the landing
hero and as **Android app (signed APK)** in the footer. Inside the app itself the links
stay hidden.

| File | Size | SHA-256 |
| --- | ---: | --- |
| [`release/grade12-entrance-exam-1.0-release.apk`](release/grade12-entrance-exam-1.0-release.apk) | 12.98 MB | `d73d688904b4b59028c81186781faf29a48aad7be9c37a553b9a72cb7d5ef668` |

It is signed with the release certificate rather than the debug one, so it installs on a
phone and can be updated in place. Check the file before you install it:

```sh
sha256sum release/grade12-entrance-exam-1.0-release.apk
```

[`release/CHECKSUMS.txt`](release/CHECKSUMS.txt) carries the same details along with the
signing certificate fingerprint. Rebuild the file with `npm run android:apk:release`; the
keystore itself lives outside this repository and is described in
[`android/keystore.properties.example`](android/keystore.properties.example).

The app carries the same 170 original practice questions the website publishes. The
Android build packages `dist-android/`, which is the website mirror without the
maintainer docs.

Google Play will not take an APK for a new app: it wants an **Android App Bundle**
(`.aab`), built with `npm run android:aab:release`. The enrolment steps, key fingerprints
and keystore backup are in [`docs/play-app-signing.md`](docs/play-app-signing.md).

### Samsung Galaxy Store build

The Galaxy Store build is a second listing of the same app under its own package name,
`com.keyrulebell.grade12exam.samsung`, so it can sit on a phone beside a Google Play
install. It is built as an APK signed with the same release keystore:

```sh
npm run android:apk:galaxy
```

The script reads the package name back out of the APK and checks the signer, failing if
either is wrong. The output is
`android/app/build/outputs/apk/galaxy/app-release-samsung.apk`. The listing copy and the
launch gates are in [`docs/galaxy-listing.md`](docs/galaxy-listing.md),
[`docs/galaxy-app-signing.md`](docs/galaxy-app-signing.md) and
[`docs/galaxy-launch.md`](docs/galaxy-launch.md).

### The system back button

`MainActivity` asks the web layer before anything is closed: while an exam or its results
are on screen the app shows a **Leave this exam?** confirmation with **Keep working** and
**Leave exam**, and only a confirmed leave returns to the subject list. Your answers are
saved before the leave, so nothing is lost. The browser back button on the web asks the
same question.

### Exports on Android

The record export and the CSV study report are written by a small native plugin in the app
(`android/app/src/main/java/com/keyrulebell/grade12exam/ExportFilePlugin.java`), which puts
the file in the device's public **Downloads** folder and reports the real result back. On
the web the same exports download through the browser.

## Testing and deployment

The project has no build dependencies and nothing to install. The test suite runs against
the built app itself:

| Command | What it checks |
| --- | --- |
| `npm test` | The question bank, tutor, service worker, static site, exam flows, privacy policy, Play listing, Play and Galaxy launch docs, Galaxy public docs and licence claims. |
| `npm run test:browser` | The app in a real browser: blocked storage, mobile layout, keyboard control, offline start and a live worker update. |
| `npm run test:android` | The debug APK: packaging, archive integrity, and that bundled web assets match `dist-android/` exactly, without a docs folder. |
| `npm run test:android:bundle` | The release bundle (`.aab`): contents, web assets, signature files, and that the upload key is never tracked. |
| `npm run test:android:version` | The Gradle version, the committed release APK and the checksum file agree. |
| `npm run test:all` | All of the above. |

The deployment target is GitHub Pages, publishing the repository root. `dist/` is a mirror
of the deployable subset for anyone hosting it elsewhere; maintainer docs stay out of it.

## Roadmap

- Increase the number of original practice questions and keep improving explanations.
- Obtain written permission from the source publisher before any third-party material is
  ever considered for a release; until then, keep the public app original-only.
- Complete the Google Play closed-test and production gates for v1.0.
- Register a business entity and complete the Galaxy Store commercial-seller gates.
- Grow KeyRuleBell into a trusted standard for Ethiopian exam preparation.

## Contributing

Issues and pull requests are welcome. For larger changes, open an issue first.

All questions contributed to this repository must be original practice questions written
for the project. Do not submit past-paper questions, answer keys or other third-party
material here. Keep each question labelled as original practice, and make sure it has four
options, a correct answer and a worked explanation.

After editing `bank/questions.js`, run `node build.js` so the published bank, `sitemap.xml`,
`robots.txt`, `dist/` and `dist-android/` stay in sync.
