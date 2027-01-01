# Source permission record — temari.et

**Status: not granted.** The past-paper material whose questions and published answers
come from [temari.et](https://temari.et/exam-prep/grade-12) is not distributed until
written permission is on file.

| Field | Value |
| --- | --- |
| Source | temari.et |
| Material | Grade 12 university entrance exam (EUEE / matric) question papers and published answer keys, 2010–2018 E.C. |
| Decision | Not granted — no written permission on file |
| Decided | 2026-12-25 |
| Scope requested | Reuse of the question text and the published answers, with attribution and a link back to each source paper |
| Evidence | None |
| Request draft | [`docs/permission-request.md`](permission-request.md) |

## What is in the public repository

The public repository, its history, the published site and the Android builds carry
**original practice questions only** (170 at the time of writing). No sourced past-paper
question text, published answer key, per-question answer mapping or teacher verification
packet is present in them. The sourced material is kept in a private archive outside
this repository and is not distributed.

The public repository history was rebuilt on 1 January 2027 so that no earlier commit
retains the previously committed sourced material. The canonical public bank is
`bank/questions.js`, and `node build.js` publishes that bank to `questions.js` at the
site root.

| Surface | State while the permission is pending |
| --- | --- |
| Public repository and its history | Original practice questions, code and public docs only |
| Published bank (`questions.js`) | The 170 original practice questions only |
| Past-paper pages (`papers/**`) | Not present and not published |
| `sitemap.xml` | The site root and privacy policy only |
| `robots.txt` | `Allow: /` with the sitemap link; no paper section is advertised |
| Per-question answer mapping | Not in this repository; kept in the private archive |
| Android builds and `dist/` | Original practice questions only; no maintainer docs |

## What was checked before deciding

- No licence, permission notice or correspondence granting redistribution from temari.et
  is on file.
- Nothing on temari.et that this project has consulted states that the papers may be
  redistributed.
- The previous wording that described the questions as sourced with permission was not
  backed by a recorded permission.

No evidence of permission was found, so the ruling is: **no distribution until written
permission exists.**

## How to lift the hold

1. Get the written permission (a reply to the request in
   [`docs/permission-request.md`](permission-request.md) is enough).
2. Put it in `docs/source-permission.json`:
   - `status`: `"granted"`
   - `evidence`: one or more entries describing the written grant (sender, date, what it
     says, where it is stored)
   - `grantedOn`, `grantedBy`, `grantReference`: who granted it, when, and how it can be
     re-read
3. Only after the evidence is recorded can a deliberate release built from the private
   archive include the licensed material. It stays out of this public repository and its
   history; preserve the attribution and source links required by the permission, and
   follow the version-bump and listing-update steps in the Play and Galaxy Store docs.

The build reads `docs/source-permission.json` on every run and fails if the record claims
a grant with no recorded evidence, so a release cannot claim permission without a record
of the actual grant. The public bank check separately rejects any question that is not
marked `practice`, so sourced questions cannot enter this repository even after a grant.
