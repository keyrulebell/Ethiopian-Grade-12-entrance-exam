# Question bank verification

Updated on 2026-12-19 from `questions.js` and the published answer keys on temari.et.

## What is in the bank

| | Count |
| --- | ---: |
| Original practice questions (written for this app) | 164 |
| Past-paper questions sourced from published papers | 4380 |
| **Total** | **4544** |

Past papers cover 9 subjects across 2010-2018 E.C.
Every past-paper question carries its original paper number, the paper it came from and a link to that paper.

## Answer verification

Every past-paper question was compared with the published answer key for its paper. The key was
read from the answer-key PDF for that paper and matched against the question's own option wording
and its original number.

| Result | Count | Share |
| --- | ---: | ---: |
| Agrees with the published key | 4380 | 100.0% |
| Disagrees | 0 | 0.00% |
| Not located automatically | 0 | 0.00% |

**No question has an answer that contradicts its published key.**

The evidence tier records how each answer was checked:

| Tier | How it was checked | Count |
| --- | --- | ---: |
| A | Option wording, stem and original number all matched the published key | 4074 |
| B | Original number and stem matched; the option text is mangled in the PDF text layer | 134 |
| C | Matched by original number only | 66 |
| D | Re-anchored on the option wording after a first pass matched a neighbouring question | 74 |
| M | Read by hand from the published key | 32 |

Per-question results are in [`answer-verification.csv`](answer-verification.csv).

## Known limits

- The formulas that the first scrape of the papers dropped have been recovered from the
  source answer keys. Across two recovery passes, 328 of the past-paper questions still in
  the bank were repaired: 295 from the first pass and 33 more in a follow-up audit. Every
  formula that could be read out of the PDF text layer was put back into the question it
  belongs to. The wording around each restored formula was left as the paper has it, and
  every answer was re-checked against the published key afterwards.
- Where the source PDF draws a formula as stacked glyphs or as an image (a radical, a
  fraction, a superscript) the formula cannot be read from the text layer; those were read by
  hand from the page, and anything that could not be read with confidence was left alone
  rather than filled with a guess. Some remaining spacing quirks, such as a lone `.` before
  the bank's own full stop, are typographic rather than missing formulas. The original PDF is
  linked on every question.
- 15 past-paper entries were removed rather than kept with defective source text: three
  exact duplicate entries (Chemistry 2013 #38 and #40; Mathematics 2017 #40) and twelve
  questions whose printed options duplicate one another (Biology 2018 #80, 2017 #52,
  2016 #81; Chemistry 2017 #6, 2012 #2 and #50; Physics 2014 #5, 2016 #28; English 2014 #6,
  2010 #95; Geography 2015 #16; Mathematics 2013 #17). Their rows were removed from
  `answer-verification.csv`.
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
