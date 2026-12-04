<div align="center">
  <img src="assets/grade-12-entrance-exam-banner.png" alt="Ethiopian Grade 12 Entrance Exam banner" width="100%">
  <h1>ETHIOPIAN GRADE 12 ENTRANCE EXAM</h1>
  <p><strong>Your preparation. Your progress. Your future.</strong></p>
  <p>Free to use &nbsp;·&nbsp; Web application &nbsp;·&nbsp; Open source</p>
  <p><a href="https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/"><strong>Open the live demo →</strong></a></p>
</div>

A browser-based study tool for students preparing for Ethiopia's Grade 12 university entrance exam.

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

Ethiopian Grade 12 Entrance Exam is a free web application for exam practice and revision. Choose a study stream, work through subject and past-paper sets, and use feedback and progress tools to focus your preparation.

The app runs in a modern browser. Study progress is kept on the device and browser where you use it.

## Live demo

**[Launch the app](https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/)**

## Application screenshots

### Study dashboard and exam setup

![Screenshot of the study dashboard, practice modes, stream selection, and exam setup](assets/app-preview.png)

## Features

- Natural Science and Social Science study streams, with shared core subjects
- Practice, Mock Examination, Revision, and Adaptive Practice modes
- Ethiopian-calendar past-paper selection by subject and year
- Answer feedback, explanations, difficulty labels, and review of missed questions
- On-device study dashboard with accuracy, streaks, XP, badges, progress trends, and a topic map
- Optional AI tutor for explanations, topic lessons, similar questions, and revision prompts
- Responsive layout, themes, and dark mode

## Subjects and question bank

The app currently covers 10 subjects:

**Mathematics · English Language · Physics · Chemistry · Biology · Economics · Geography · Civics & Government · Scholastic Aptitude Test · History**

| Question set | Count | Details |
| --- | ---: | --- |
| Original practice questions | 164 | Written for this app and modelled on the entrance-exam format. |
| Sourced past-paper questions | 4,395 | Sourced from published papers and answer keys on Temari.et, covering 2010–2018 E.C. |
| **Total** | **4,559** | Across the 10 subjects. |

The app labels original practice questions separately from sourced past-paper questions. Past-paper entries include their year, paper reference, question number, and source link. Difficulty labels for past-paper questions are estimates, not ratings from the original papers.

## Installation

No package installation is needed to use the app locally.

1. Clone the repository:

   ```sh
   git clone https://github.com/keyrulebell/Ethiopian-Grade-12-entrance-exam.git
   ```

2. Open the project folder and launch `index.html` in a modern browser.

`questions.js` holds the question bank and sits next to `index.html`; the page loads it as a separate file, so keep the two together (or serve the folder over a local web server).

## Project layout

| Path | What it is |
| --- | --- |
| `questions.js` | The canonical question bank. The only place questions are edited. |
| `index.html` | The app: markup, styles and logic. Loads the bank from `questions.js`. |
| `build.js` | Generates the static paper pages, `sitemap.xml` and `robots.txt`, and mirrors the deployable files into `dist/`. |
| `papers/` | Generated: one static page per subject+year past paper, plus an index. Committed so the site is crawlable. |
| `sitemap.xml`, `robots.txt` | Generated. Point search engines at every paper page. |
| `dist/` | A mirror of the deployable subset, for hosting somewhere other than the repository root. |

Run `node build.js` after any change to `questions.js`, `index.html` or the assets. It rewrites `papers/`, `sitemap.xml`, `robots.txt` and `dist/`, and fails if `index.html` has drifted from the canonical origin it expects.

You do not have to bump the service worker cache by hand. `build.js` derives `CACHE_NAME` in `service-worker.js` from a SHA-256 hash of everything it publishes — the app, the question bank, the generated paper pages, the sitemap — so any change to the published content produces a new cache name, the browser installs the new worker, and returning visitors are given the latest build. The old cache is deleted on activation. Identical content always produces the same cache name, so repeated builds do not churn visitors' caches.

## Past paper pages

Each subject+year paper has its own static page under `papers/`, for example `papers/biology-2018/index.html`. The pages carry the questions, the published answers and the worked explanations as ordinary HTML, so search engines can read them, and they link back to the app and to the source paper on temari.et.

## Getting found by search engines

The site is crawlable already: every page has a title, a meta description, a canonical URL, Open Graph tags and JSON-LD, `robots.txt` allows everything and points at `sitemap.xml`, and all 71 URLs are listed in the sitemap. Two things help the pages get picked up.

**IndexNow** tells Bing (and the engines that read from it) that the pages changed, so they are re-crawled within minutes instead of on the next scheduled crawl. The key lives in `indexnow.txt` at the repository root and is also declared in every page head. After deploying, run:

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

## Roadmap

Possible next steps for the project:

- Expand past-paper coverage while preserving source links and answer verification
- Improve accessibility and add more language support
- Add more guided examples for study modes and question-bank provenance

## Contributing

Issues and pull requests are welcome. For larger changes, open an issue first to discuss the idea.

When contributing questions, keep original practice questions distinct from past-paper questions. Include source details for sourced items and independently check answers against the published key. Do not label an item as an authentic past-paper question unless its paper source and answer have been verified.

After editing `questions.js`, run `node build.js` so the generated paper pages, `sitemap.xml` and the `dist/` mirror stay in sync. The build also fails if `index.html` stops loading `questions.js` or if its canonical URL drifts from the origin the build expects, so those two mistakes cannot reach production unnoticed.
