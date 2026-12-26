<div align="center">
  <img src="assets/grade-12-entrance-exam-banner.png" alt="Ethiopian Grade 12 Entrance Exam banner" width="100%">
  <h1>ETHIOPIAN GRADE 12 ENTRANCE EXAM</h1>
  <p><strong>Your preparation. Your progress. Your future.</strong></p>
  <p>Free to use &nbsp;·&nbsp; Web application &nbsp;·&nbsp; Open source</p>
  <p><a href="https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/"><strong>Open the live demo →</strong></a></p>
<p><strong>Android app:</strong> <a href="https://github.com/keyrulebell/Ethiopian-Grade-12-entrance-exam/raw/main/release/grade12-entrance-exam-1.0-release.apk"><strong>download the signed APK</strong></a> (12.98 MB) — or <a href="https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/release/grade12-entrance-exam-1.0-release.apk">grab it from the site</a>.</p>
</div>

A browser-based study tool for students preparing for Ethiopia's Grade 12 university entrance exam.

The published app carries 170 original practice questions across all ten subjects. The sourced
past-paper sets are built, answer-checked and ready, and they go live in one build the moment a
written permission to reuse the temari.et material is on file — see
[Sources and permissions](#sources-and-permissions).

## Contents

1. [Project overview](#project-overview)
2. [Live demo](#live-demo)
3. [Application screenshots](#application-screenshots)
4. [Features](#features)
5. [Subjects and question bank](#subjects-and-question-bank)
6. [Installation](#installation)
7. [How to use](#how-to-use)
8. [AI tutor configuration](#ai-tutor-configuration)
9. [Roadmap](#roadmap)
10. [Contributing](#contributing)

## Project overview

Ethiopian Grade 12 Entrance Exam is a free web application for exam practice and revision. Choose a study stream, work through subject and year sets, and use feedback and progress tools to focus your preparation.

The app runs in a modern browser. Study progress is kept on the device and browser where you use it.

## Live demo

**[Launch the app](https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/)**

It is a PWA: it installs on a phone, it works offline, and it refreshes itself when a new
version is published.

## Application screenshots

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
- Ethiopian-calendar practice sets by subject and year
- Answer feedback, explanations, difficulty labels, and review of missed questions
- On-device study dashboard with accuracy, streaks, XP, badges, progress trends, and a topic map
- Optional AI tutor for explanations, topic lessons, similar questions, and revision prompts
- Responsive layout, light and dark mode, and unlockable color themes

## Subjects and question bank

The app currently covers 10 subjects:

**Mathematics · English Language · Physics · Chemistry · Biology · Economics · Geography · Civics & Government · Scholastic Aptitude Test · History**

| Question set | Count | Details |
| --- | ---: | --- |
| Original practice questions | 170 | Written for this app and modelled on the entrance-exam format. Published. |
| Sourced past-paper questions | 4,380 | Sourced from published papers and answer keys on Temari.et, covering 2010–2018 E.C. **Not published** while written permission is pending. |
| **Total in the canonical bank** | **4,550** | Across the 10 subjects. |

**The published site serves the 170 original practice questions only.** The 4,380 sourced
questions stay in the canonical bank at `bank/questions.js` until written permission from
temari.et is on file. The build enforces this, so it cannot be switched off by editing code.

The app labels original practice questions separately from sourced past-paper questions. Past-paper entries include their year, paper reference, question number, and source link. Difficulty labels for past-paper questions are estimates, not ratings from the original papers.

Sourced past-paper coverage currently spans 9 of the 10 subjects. **Civics & Government has no sourced past-paper questions yet** and is covered by 21 original practice questions only. The subject picker labels the practice-only subjects and the bank metadata records per-subject practice and sourced-past counts, so the gap stays visible. Original practice questions are answer-checked and their option positions are balanced across A–D in every subject.

### Accuracy of the question bank

**Every past-paper answer in this bank has been checked against the published answer key for its paper. All 4,380 agree.** The check reads the answer-key PDF for each paper, matches every question by its option wording and its original paper number, and compares the published letter with the stored one. Where the PDF's text layer is too damaged to match automatically - formulas rendered as images, tables, superscripts - the question was read by hand from the published key.

| How the answer was checked | Questions |
| --- | ---: |
| Option wording, stem and original number all matched the published key | 4,074 |
| Original number and stem matched; option text damaged in the PDF text layer | 134 |
| Matched by original number only | 66 |
| Re-anchored on the option wording after a first pass matched a neighbouring question | 74 |
| Read by hand from the published key | 32 |
| **Total** | **4,380** |
| **Disagreements with the published key** | **0** |

The full method and the per-question results are in [`docs/question-bank-verification.md`](docs/question-bank-verification.md) and [`docs/answer-verification.csv`](docs/answer-verification.csv).

A teacher verification round is open: [`docs/teacher-check.md`](docs/teacher-check.md) is the packet, covering the six new Civics questions, the 66 answers that matched the published key by question number alone, and a seeded random sample of 100 of the rest. Mark it up and hand it back; `node tools/teacher-check.js --verify <sheet>` reports every disagreement and every item left blank.

Every question is filed by subject, by topic and by difficulty, and every question carries an explanation. The formulas that the first scrape of the papers dropped have been recovered from the source answer keys: 328 past-paper questions in the bank have been repaired across two recovery passes, and the answers were re-checked against the published keys afterwards - all 4,380 still agree. The difficulty labels on past-paper questions are estimates rather than ratings from the papers.

### Sources and permissions

Past questions come from published entrance-exam papers and answer keys on [temari.et](https://temari.et/exam-prep/grade-12), where each paper is published as a free question paper and an answer key with worked explanations. Every past-paper question links to the paper it came from, including the specific booklet, round or stream when a paper has more than one version.

**Permission status: not granted.** No written permission to reuse the temari.et material is on
file, and nothing this project holds states that the papers may be redistributed. The ruling is
therefore plain: nothing sourced from temari.et is distributed until a permission in writing
exists.

| Surface | State while the permission is pending |
| --- | --- |
| Published question bank | The 170 original practice questions only |
| Past-paper pages under `papers/` | Not published at all |
| `sitemap.xml` | The site root only; the paper pages are left out |
| `robots.txt` | `Disallow: /papers/` |
| Per-question answer mapping | Withheld (`bank/answer-verification.csv`, not published) |
| Canonical bank | Kept at `bank/questions.js`, the only place questions are edited |

The record is `docs/source-permission.json`, the reasoning is in
[`docs/source-permission.md`](docs/source-permission.md), and the request that has to go out is
drafted in [`docs/permission-request.md`](docs/permission-request.md). `build.js` reads the
record on every run: it publishes the sourced questions only when the status is `granted` **and**
at least one piece of written evidence is recorded, and it fails the build if the status says
`granted` with nothing behind it. Recording the permission and running `node build.js` restores
the full site in one step.

## Installation

No package installation is needed to use the app locally.

1. Clone the repository:

   ```sh
   git clone https://github.com/keyrulebell/Ethiopian-Grade-12-entrance-exam.git
   ```

2. Open the project folder and launch `index.html` in a modern browser.

`questions.js` holds the published question bank and sits next to `index.html`; the page loads it as a separate file, along with `styles.css` and `app.js`, so keep those files together (or serve the folder over a local web server). It is generated by `node build.js` from the canonical bank in `bank/questions.js`, so edit that file and rebuild.

## Project layout

| Path | What it is |
| --- | --- |
| `bank/questions.js` | The canonical question bank. The only place questions are edited. |
| `questions.js` | The published bank, generated by `build.js` from `bank/questions.js`. It is what `index.html` loads and what the site serves. Never edit it by hand. |
| `docs/source-permission.json` | The source-permission record. The build reads it and withholds the temari.et-sourced questions while it shows no written permission. |
| `index.html` | The app markup and landing section. Loads `styles.css`, `app.js` and the bank from `questions.js`. |
| `styles.css` | App styles: main interface and gamified progress dashboard. |
| `app.js` | App logic: state, exam flow, dashboard, AI tutor UI and service worker registration. |
| `build.js` | Generates the static paper pages, `sitemap.xml` and `robots.txt`, and mirrors the deployable files into `dist/`. |
| `papers/` | Generated while a written permission is on file: one static page per subject+year past paper, plus an index. |
| `404.html` | The page an unknown path returns. It links back into the app. |
| `sitemap.xml`, `robots.txt` | Generated. The site root while the permission is pending; every paper page once it is granted. |
| `dist/` | A mirror of the deployable subset, for hosting somewhere other than the repository root. |
| `dist-android/` | The same deployable subset without `docs/`, and the source of the app's web assets. The Android build packages this, so the maintainer papers stay out of the APK and the app bundle. |
| `privacy.html` | The privacy policy. Google Play requires one for the app, live and public, so it is published at the site root, listed in the sitemap and linked from the app. |
| `docs/play-listing.md` | The Play store listing: app name, short and full descriptions, category, content rating, target audience, app access and the data safety answers. |
| `docs/play-launch.md` | The order of the Google Play account gates - identity and device verification, the 12-tester closed test, the production application and package-name registration - and who each step needs. |
| `play/` | The Play store graphics: the 1024x500 feature graphic and the 16:9 phone screenshots, captured from the shipped build. |
| `assets/fonts/` | The bundled Inter and Outfit typefaces. They are served from the app, not from fonts.googleapis.com, so the app makes no request to a font host. |

Run `node build.js` after any change to `questions.js`, `index.html`, `styles.css`, `app.js` or the assets. It rewrites the published bank, `sitemap.xml`, `robots.txt` and `dist/` – and `papers/` once a written permission is on file – and fails if `index.html` has drifted from the canonical origin it expects.

You do not have to bump service worker caches by hand. `build.js` derives two cache names in `service-worker.js` from SHA-256 hashes of what each cache holds: the shell cache covers the app (`index.html`, `styles.css`, `app.js`), tutor, manifest, icons, any other file in `SHELL_ASSETS` and the generated paper pages, while the bank cache covers exactly the files in `BANK_ASSETS` (`questions.js`). Those two arrays in `service-worker.js` are the single source of truth: a new precached asset is hashed automatically once it is added there, and the build fails if a listed file is missing or the lists are invalid. An app-only change rotates the shell cache without re-downloading the bank, and the bank rotates only when `questions.js` changes. `sitemap.xml` and `robots.txt` are crawler metadata, not offline assets, so they are not hashed; the sitemap also carries no build-date `<lastmod>`, so rebuilding on a different day produces byte-identical output. Identical content always produces the same cache names, so repeated builds do not churn visitors' caches. Old caches are deleted on activation.

The app files themselves are fetched from the network first and cached for offline use, so a
visitor is never left on an old shell after a deploy. A new worker also asks the open page
whether it is safe to refresh it: an idle tab updates itself, and a running exam is never
interrupted.

## Past paper pages

Each subject+year paper has its own static page under `papers/`, for example `papers/biology-2018/index.html`. The pages carry the questions, the published answers and the worked explanations as ordinary HTML, so search engines can read them, and they link back to the app and to the source paper on temari.et. They are generated only while a written permission is on file: until then the site publishes no past-paper page at all and `sitemap.xml` lists the site root only.

## Getting found by search engines

The site is crawlable already: every page has a title, a meta description, a canonical URL, Open Graph tags and JSON-LD, `robots.txt` points at `sitemap.xml`, and the paper URLs are listed there while they carry content (while the source permission is pending, only the site root is listed). Two things help the pages get picked up.

**IndexNow** tells Bing (and the engines that read from it) that the pages changed, so they are re-crawled within minutes instead of on the next scheduled crawl. The key lives in `indexnow.txt` at the repository root and is also declared in every page head. It is published a second time at the root of the host - `https://keyrulebell.github.io/indexnow.txt`, from the `keyrulebell.github.io` profile repository - which is where IndexNow looks first; the submission falls back to naming the key file inside the site (`keyLocation`) when the engine still rejects the host-root form, and every URL in the sitemap is covered either way. After deploying, run:

```sh
node tools/submit-indexing.js
```

**Google Search Console** is where you watch what actually happens: whether Google has indexed the site, which queries bring impressions, and what needs fixing. It needs your Google account, so this part is yours:

1. Open [Search Console](https://search.google.com/search-console) and add a property of type **URL prefix**: `https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/`.
2. Choose the **HTML file** verification method. Google shows you a file named `googleXXXX.html`.
3. Run `node tools/gsc-verify.js XXXX` (or `node tools/gsc-verify.js --file /path/to/googleXXXX.html`), then `node build.js`, and commit the result. The file is served at the site root, which is what Google checks.
4. Back in Search Console, the property becomes **Verified**. Add `sitemap.xml` under **Sitemaps** if it is not already picked up from `robots.txt`.

DNS verification is not available here, because `keyrulebell.github.io` is not a domain you control. If the project ever moves to a custom domain, switch to a **Domain** property, which is the stronger option.

## How to use

1. Open the [live demo](https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/).
2. Choose Practice, Mock Examination, Revision, or Adaptive Practice.
3. Select a stream, subject, year, and paper when those choices are available.
4. Set the question count and timing, then begin.
5. Review explanations and use Revision to revisit questions you missed.

Your progress is stored in the current browser on your device; it does not sync automatically between devices.

## AI tutor configuration

The AI tutor is optional. Without an AI connection, the app still provides its built-in explanations and answer key.

1. Open **AI Settings** in the app.
2. Choose a preset or enter an endpoint and model for OpenAI-compatible, Anthropic, or local Ollama service.
3. For a hosted provider, enter your API key. Leave it blank for a local Ollama endpoint.
4. Test the connection, save the settings, and optionally turn on automatic AI replies.

The API key is kept in the current tab's memory and is not saved to browser storage. A provider may charge for API use. External AI replies are labelled as AI-generated and are not the official answer key.

**Never commit an API key.** There is no key in this repository, in its history, or in the public JavaScript: the tutor takes the key from the person using the app and holds it in memory only. If you add a key anywhere, put it in an untracked local file, check it with `git status` before committing, and rotate it if it was ever pushed.

## Privacy

The app has no server and no account. Your study progress, statistics, recorded questions and
settings stay in your device's own browser storage; there is no copy on any server to sync or
delete. Clearing the app's data, clearing site data in your browser, or uninstalling the Android
app removes all of it.

Two things leave your device, and only one of them is under your control:

- **The optional AI tutor.** If you connect a provider in **AI Settings** — OpenAI or Anthropic by
  default, or any OpenAI-compatible endpoint such as a local Ollama model — your prompt and the
  API key you type are sent from your device to that provider, and the provider applies its own
  privacy policy and retention terms. The key itself is held in the tab's memory only and is never
  written to storage. Without connecting a provider, nothing is sent anywhere.
- **The typefaces.** They used to be fetched from Google Fonts at runtime, which sent a visitor's
  IP address and user agent to Google every time the app opened. They are now bundled in
  `assets/fonts/`, so the app asks no font host for anything and the policy does not have to name
  one. The web version is still hosted on GitHub Pages, which receives ordinary web server logs.

The full policy is at
[`privacy.html`](privacy.html), published at
<https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/privacy.html> and linked from the
app footer and the AI Settings panel. It names the developer shown in the listing (**KeyRuleBell**),
gives a contact address, and describes exactly the above, so the Play Console Data safety form can
be answered the same way: the app itself collects nothing, and the only data transfer is one the
user starts themselves, with their own provider and their own key.

## Android app

The APK lives at [`release/grade12-entrance-exam-1.0-release.apk`](release/grade12-entrance-exam-1.0-release.apk) in the repository. The direct download links are:

- <https://github.com/keyrulebell/Ethiopian-Grade-12-entrance-exam/releases/download/v1.0/grade12-entrance-exam-1.0-release.apk> (the v1.0 release)
- <https://github.com/keyrulebell/Ethiopian-Grade-12-entrance-exam/raw/main/release/grade12-entrance-exam-1.0-release.apk> (always the newest file in the repository)
- <https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/release/grade12-entrance-exam-1.0-release.apk> (served by the site)

On the website, the same file is offered as **Get the Android app (.apk)** in the landing hero and as **Android app (signed APK)** in the footer. Inside the app itself the links stay hidden, because downloading an APK from inside an app makes no sense.

The app ships as a signed release APK:

| File | Size | SHA-256 |
| --- | ---: | --- |
| [`release/grade12-entrance-exam-1.0-release.apk`](release/grade12-entrance-exam-1.0-release.apk) | 12.98 MB | `86102a36701be9477f2032af11f48154b9e1ab4db21b84948137d50b114f9105` |

It is signed with the release certificate rather than the debug one, so it installs on a phone and
can be updated in place. Check the file before you install it:

```sh
sha256sum release/grade12-entrance-exam-1.0-release.apk
```

[`release/CHECKSUMS.txt`](release/CHECKSUMS.txt) carries the same details along with the signing
certificate fingerprint. Rebuild the file with `npm run android:apk:release`; the keystore itself
lives outside this repository and is described in
[`android/keystore.properties.example`](android/keystore.properties.example).

The app carries the same question set the website publishes, and none of the maintainer
papers. The Android build packages `dist-android/`, which is the website mirror without `docs/`:
the source-permission record, the permission request and the question-bank verification stay on the
website, where they explain where the published questions came from, and stay out of the app that a
store reviewer would unzip.

Google Play will not take an APK for a new app: it wants an **Android App Bundle** (`.aab`). That
bundle is built with `npm run android:aab:release`, and the key that signs it becomes the **upload
key** once [Play App Signing](docs/play-app-signing.md) is enabled - Google then holds the key that
signs the app on the device. The enrolment steps, the key fingerprints and the keystore backup are
in [`docs/play-app-signing.md`](docs/play-app-signing.md).

## Testing and deployment

The project has no build dependencies and nothing to install. What it does have is a test suite
that runs against the built app itself:

| Command | What it checks |
| --- | --- |
| `npm test` | The question bank, the tutor, the service worker, the generated paper pages, the exam flows and the privacy policy. |
| `npm run test:browser` | The app in a real browser: blocked storage, the mobile layout, keyboard control, the offline start and a live worker update. |
| `npm run test:android` | The debug APK: packaging, archive integrity, and that the bundled web assets match `dist-android/` exactly, without the docs folder. |
| `npm run test:android:bundle` | The release bundle (`.aab`): its contents, the web assets it carries (and the absence of the docs folder), its signature files, and that the upload key is never tracked in the repository. |
| `npm run test:android:version` | The version: the Gradle file, the committed release APK and the checksum file all carry the same versionCode and versionName. |
| `npm run android:aab:release` | The signed release bundle (`.aab`) that Play takes: Gradle `bundleRelease`, then a check that it carries the release certificate and not the debug one. |
| `npm run test:all` | All of them in one go. |

| Check | How |
| --- | --- |
| The bank is valid | `node build.js` loads `bank/questions.js`, counts the questions and regenerates the pages; a question with a missing field or a broken source link fails the build. |
| Nothing unpermitted is published | `node build.js` reads `docs/source-permission.json` and withholds the temari.et-sourced questions and the per-question answer mapping, and publishes no past-paper page at all, until a written permission is recorded. |
| The answers are right | The published answer keys are compared against every question in the bank - see [Accuracy of the question bank](#accuracy-of-the-question-bank). |
| Nothing is broken in the app | The app is exercised end to end in a browser after each deploy: open a set, answer a question, read the explanation, check the dashboard. |
| The site works on a phone | The layout is built mobile-first: a single column, large tap targets, and the exam navigation moved into the thumb zone, with breakpoints at 640 px and below. A pass on real handsets is still to do. |
| Nothing stale is served | The app files are served network-first and precached for offline use, so a visitor never gets an old shell, and a new build refreshes an open tab by itself. The question bank stays cache-first: its cache name is a hash of its content, so a cache hit is always the current bytes. |
| The pictures are current | `node tools/screenshots.js` regenerates the screenshots in this file from the local build. |

The deployment target is GitHub Pages, publishing the repository root. `dist/` is a mirror of the deployable subset for anyone hosting it elsewhere.

## Android release signing

The debug APK carries the Android **debug certificate**. It is for local testing only and must never
be distributed or uploaded to a store: Google Play rejects it, and every install has to be
uninstalled by hand before a properly signed build can take its place.

A signed release build:

```sh
npm run android:apk:release
```

That runs the web build, syncs the Capacitor web assets, builds `assembleRelease`, and then verifies
the result with `apksigner`. The script fails the build if the finished APK carries the debug
certificate.

**Where the signing key lives.** The keystore is kept outside this repository, and
`android/keystore.properties` (git-ignored) points the build at it. Copy
[`android/keystore.properties.example`](android/keystore.properties.example) to
`android/keystore.properties` and fill in the four values, or set the equivalent environment
variables `GRADE12_KEYSTORE`, `GRADE12_KEY_ALIAS`, `GRADE12_STORE_PASSWORD` and
`GRADE12_KEY_PASSWORD`. The Gradle build refuses to produce a release APK when no keystore is
configured, so a debug-signed release cannot be shipped by accident.

> **Back the keystore up.** If the release key is lost, the app can never be updated on Google Play:
> a new key means a new application listing. Keep a copy somewhere safe and never commit it. The
> current backup sits in `%USERPROFILE%\android-release-keys\backups\`, with SHA-256 sums and a
> restore note. Keep one copy off this machine as well: a backup on the same disk does not survive
> a lost laptop.

### Google Play: bundles and Play App Signing

Play requires a new app to ship as an **Android App Bundle** (`.aab`), not an APK:

```sh
npm run android:aab:release
```

That runs Gradle `bundleRelease` and then checks the signer: the bundle has to carry the release
certificate, never the debug one. It uses the same keystore as the APK build.

With **Play App Signing** enabled, Google generates and holds the *app-signing key* that signs the
app on the device, and the keystore above becomes the *upload key*, which only authorises uploads.
The enrolment steps, the key fingerprints, the upload-key reset path and the backup routine are in
[`docs/play-app-signing.md`](docs/play-app-signing.md).

The APK path stays for sideloading: it installs on a phone and updates in place, but it is not what
Play accepts. `npm run android:install` puts that APK on a connected device over adb.

Every upload to Google Play needs a higher `versionCode` than the one already on the listing; the
first upload is `1`. Raise it in `android/app/build.gradle`, rebuild, and update the checksum file
and the README row - `npm run test:android:version` fails if those three drift apart.

The account gates that stand between the account and a public listing - identity and device
verification, the closed test with 12 testers for 14 days, the production application and the
Android developer verification registration - are written out in
[`docs/play-launch.md`](docs/play-launch.md).

The store listing itself is written out in [`docs/play-listing.md`](docs/play-listing.md): the name,
the short and full descriptions, the category, the content rating, the target audience, the app
access statement and the data safety answers. The graphics live in `play/` - the 1024x500 feature
graphic and four 16:9 phone screenshots captured from the shipped build with `npm run play:assets`.

The web assets inside the APK come from `dist/`, so the app ships exactly what the source-permission
record allows — while the temari.et material is withheld, the APK carries the original practice
questions only.

### The system back button

The system back gesture used to close the app, including in the middle of an
exam. `MainActivity` now asks the web layer before anything is closed: while an
exam or its results are on screen the app shows a **Leave this exam?** confirmation
with **Keep working** and **Leave exam**, and only a confirmed leave returns to the
subject list. Your answers are saved before the leave, so nothing is lost. The
browser back button on the web asks the same question.

### Exports on Android

The record export and the CSV study report are written by a small native plugin in the app
(`android/app/src/main/java/com/keyrulebell/grade12exam/ExportFilePlugin.java`), which puts the file in
the device's public **Downloads** folder and reports the real result back. This matters because a
browser download link does nothing in the Android WebView: the WebView has no download handler, so
the click was dropped and the app reported success while no file was written. On the web the same
exports still download through the browser.

## Roadmap

Possible next steps for the project:

- Obtain written permission from temari.et and republish the 69 past-paper sets
- Expand past-paper coverage while preserving source links and answer verification
- Improve accessibility and add more language support
- Add more guided examples for study modes and question-bank provenance
- Keep the recovered formulas in step with any re-published paper on temari.et

## Contributing

Issues and pull requests are welcome. For larger changes, open an issue first to discuss the idea.

When contributing questions, keep original practice questions distinct from past-paper questions. Include source details for sourced items and independently check answers against the published key. Do not label an item as an authentic past-paper question unless its paper source and answer have been verified.

After editing `bank/questions.js`, run `node build.js` so the published bank, the generated paper pages, `sitemap.xml` and the `dist/` mirror stay in sync.

Sourced questions may only be added to the canonical bank under the provenance rules above.
Publishing them additionally requires written permission from temari.et recorded in
`docs/source-permission.json`; until that exists the build keeps them out of the published site,
and the app must not describe them as sourced with permission. The build also fails if `index.html` stops loading `styles.css`, `app.js` or `questions.js`, or if its canonical URL drifts from the origin the build expects, so those mistakes cannot reach production unnoticed.
