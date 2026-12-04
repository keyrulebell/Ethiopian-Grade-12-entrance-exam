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
| A | Option wording, stem and original number all matched the published key | 4088 |
| B | Original number and stem matched; the option text is mangled in the PDF text layer | 135 |
| C | Matched by original number only | 66 |
| D | Re-anchored on the option wording after a first pass matched a neighbouring question | 74 |
| M | Read by hand from the published key | 32 |

Per-question results are in [`answer-verification.csv`](answer-verification.csv).

## Known limits

- The formulas that the first scrape of the papers dropped have been recovered from the
  source answer keys. Every formula that could be read out of the PDF text layer was put
  back into the question it belongs to: 296 past-paper questions changed,
  and the holes a reader can see - a lone `.` where a formula belongs, or an empty
  `( )` - are closed. The wording around each restored formula was left as the paper
  has it, and every answer was re-checked against the published key afterwards.
- 6 questions still show a lone `.`; in every one of them that is the
  bank's own spacing before a full stop, not a missing formula - the empty `( )` holes are all
  filled. Where the source PDF draws a formula as stacked glyphs or as an image (a radical, a
  fraction, a superscript) the formula cannot be read from the text layer; those were read by
  hand from the page, and anything that could not be read with confidence was left alone
  rather than filled with a guess. The original PDF is linked on every question.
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
