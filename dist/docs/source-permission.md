# Source permission record — temari.et

**Status: not granted.** The past-paper questions and published answers taken from
[temari.et](https://temari.et/exam-prep/grade-12) are withheld from the published
site until written permission is on file.

| Field | Value |
| --- | --- |
| Source | temari.et |
| Material | Grade 12 university entrance exam (EUEE / matric) question papers and published answer keys, 2010–2018 E.C. |
| Decision | Not granted — no written permission on file |
| Decided | 2026-12-25 |
| Scope requested | Reuse of the question text and the published answers, with attribution and a link back to each source paper |
| Evidence | None |
| Request draft | [`docs/permission-request.md`](permission-request.md) |

## What was checked before deciding

- The repository contains no licence file, no permission notice and no correspondence with temari.et.
- `git log -S "sourced with permission" -- questions.js` shows the wording was introduced in the
  initial commit (`21e5197`) and was never backed by a recorded permission.
- The published pages claimed the whole question bank "can be read, checked and reused".
- Nothing on temari.et that this project has consulted states that the papers may be redistributed.

No evidence either way was found, so the ruling is: **no distribution until written permission exists.**

## What the hold covers

| Surface | Before | While the hold is on |
| --- | --- | --- |
| Published bank (`questions.js`) | 170 practice + 4,380 sourced questions | 170 practice questions only |
| Paper pages (`papers/**`) | 69 sets with question text and answers | Short notice pages, no question text, no answers |
| `sitemap.xml` | root + papers index + 69 paper pages | root only |
| `robots.txt` | allow all | `Disallow: /papers/` |
| `docs/answer-verification.csv` | published per-question answer mapping | withheld; kept at `bank/answer-verification.csv` |
| Canonical bank | `questions.js` at the site root | `bank/questions.js` (canonical, not published as the site bank) |

The published site is switched by this record alone: `build.js` reads
`docs/source-permission.json` and refuses to publish the sourced questions unless the
status is `granted` **and** at least one piece of written evidence is recorded.

## How to lift the hold

1. Get the written permission (a reply to the request in `docs/permission-request.md` is enough).
2. Put it in `docs/source-permission.json`:
   - `status`: `"granted"`
   - `evidence`: one or more entries describing the written grant (sender, date, what it says, where it is stored)
   - `grantedOn`, `grantedBy`, `grantReference`: who granted it, when, and how it can be re-read
3. Run `node build.js`. The sourced questions, the 69 paper pages and the full sitemap come back automatically.

The build fails loudly if `status` is `granted` but `evidence` is empty, so the site cannot
be switched back to full distribution without a record of the actual permission.

## Known residual exposure

The repository on GitHub is public, so the canonical bank and the earlier commit history
are reachable there regardless of what the site serves. Parking the site stops the
indexable, redistributable channel; it does not un-publish what is already in the repository
and its history. Making the repository private, or rewriting that history, is a separate
decision that has not been taken.
