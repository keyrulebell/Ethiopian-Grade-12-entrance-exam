# Question bank verification

Generated on 2026-12-04 from `questions.js` and the published answer keys on temari.et.

## What is in the bank

| | Count |
| --- | ---: |
| Original practice questions (written for this app) | 164 |
| Past-paper questions sourced from published papers | 4395 |
| **Total** | **4559** |

Past papers cover 9 subjects across 2010-2018 E.C.
Every past-paper question carries its original paper number, the paper it came from and a link to that paper.

## Answer verification

Every past-paper question was compared with the published answer key for its paper. The key was
read from the answer-key PDF for that paper and matched against the question's own option wording
and its original number.

| Result | Count | Share |
| --- | ---: | ---: |
| Agrees with the published key | 4395 | 100.0% |
| Disagrees | 0 | 0.00% |
| Not located automatically | 0 | 0.00% |

**No question has an answer that contradicts its published key.**

The evidence tier records how each answer was checked:

| Tier | How it was checked | Count |
| --- | --- | ---: |
| A | Option wording, stem and original number all matched the published key | 4086 |
| B | Original number and stem matched; the option text is mangled in the PDF text layer | 137 |
| C | Matched by original number only | 66 |
| D | Re-anchored on the option wording after a first pass matched a neighbouring question | 74 |
| M | Read by hand from the published key | 32 |

Per-question results are in [`answer-verification.csv`](answer-verification.csv).

## Known limits

- 359 of the 4559 questions still show a dropped formula, because the
  source PDF renders that formula as an image and the extractor could not read it. The wording of
  these questions matches the published paper, but the formula itself is missing: 325 in the
  explanation, 43 in an option and 6 in the question. You can see the hole as a
  lone `.` or an empty `( )`, for example `the surface area formula is .`. The original PDF is
  linked on every question, and the answer for each of them is still the published one.
- Difficulty labels on past-paper questions are estimates made from the question and its
  explanation, not ratings taken from the papers.
- The original 164 practice questions are written for this app. They are labelled
  separately from past-paper questions and are never presented as authentic exam questions.

## Sources

Every past-paper question links to the paper it came from. The papers are published on temari.et
as a question paper and an answer key with worked explanations. Where a set comes from a specific
variant of a paper (a booklet, round or stream), the link points at that variant.

## Checks that run over the bank

- `node build.js` regenerates the paper pages, the sitemap and `dist/`, and fails if
  `index.html` stops loading `questions.js` or if its canonical URL drifts from the build's.
- Every question is checked for the required fields and the provenance rules when the bank loads.
