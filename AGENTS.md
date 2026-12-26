---
description: Product vision and guiding principles for the Grade 12 University Entrance Exam platform.
---

# Product Vision & Guiding Principles

Create an experience that feels like a real university entrance examination combined with a modern, intelligent learning platform.

The goal is not simply to help students answer questions. It should help them:

- **Understand** — build genuine conceptual clarity, not just rote memorization.
- **Practise** — reinforce mastery through realistic, exam-authentic repetition.
- **Improve** — turn mistakes and weak topics into targeted growth.
- **Build confidence** — reduce exam anxiety through clarity, feedback, and steady progress.
- **Prepare for university admission** — keep the experience focused on real exam readiness.

# Source Permission (standing rule)

The past-exam questions and the published answers in `bank/questions.js` come from
[temari.et](https://temari.et/exam-prep/grade-12). **No written permission to reuse them is on
file**, so none of that material is distributed.

- `docs/source-permission.json` is the single source of truth: the status, the evidence behind
  it, and the conditions for lifting the hold. `docs/source-permission.md` holds the reasoning and
  `docs/permission-request.md` holds the written request to send.
- `build.js` publishes only what the record allows. While the status is `not-granted`, the
  published bank (`questions.js` at the site root) carries the original practice questions only,
  the paper pages carry a notice instead of question text, the paper pages leave the sitemap, and
  the per-question answer mapping is not published.
- Never state or imply that the questions were "sourced with permission" while the record says
  otherwise. Say where the material came from, and whether it is published.
- To publish the sourced questions: record the written permission in `docs/source-permission.json`
  (status `granted` plus the evidence), then run `node build.js`. The build refuses to publish
  them if the status claims a permission with no evidence behind it.
- Release the sourced questions as an update of the same app, never as a second listing: raise
  `versionCode` above the version on the listing, keep the per-question source label and link,
  and credit the publisher in the release notes. The listing copy and its copyright declaration
  follow the same rule: the app ships only original practice questions until the permission is
  recorded.
- The Android app is packaged from `dist-android/`, the website mirror without `docs/`. Keep the
  maintainer papers out of the app and out of the app bundle: `docs/source-permission.json`
  inside a shipped app reads to a store reviewer as a copyright claim the app does not need to
  raise.
  The published bank in the app variant drops the provenance prose about the withheld material
  too, so the bundle names no third-party source at all. The website keeps that prose: that
  is where the hold is explained.
- The app makes no third-party request of its own. The typefaces live in `assets/fonts/`, so
  no font host is contacted, and the only network call the app can make is to the AI provider
  the user configures themselves. `privacy.html` states this, and the Play Console Data safety
  form has to agree with it: the app collects nothing, and the one transfer is started by the
  user, with their own prompt and their own key.
