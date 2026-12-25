# Question bank verification

Updated on 2026-12-20 from `questions.js` and the published answer keys on temari.et.

## What is in the bank

| | Count |
| --- | ---: |
| Original practice questions (written for this app) | 170 |
| Past-paper questions sourced from published papers | 4380 |
| **Total** | **4550** |

Past papers cover 9 subjects across 2010-2018 E.C. Civics & Government has no sourced past-paper questions yet; it is covered by original practice questions only, and that gap is exposed in `QUESTION_BANK.coverage`, the subject picker and the papers index.

### What is published

The canonical bank is `bank/questions.js`. The site is served from the generated `questions.js` at
the repository root, and while `docs/source-permission.json` records no written redistribution
permission from temari.et, that published copy carries the 170 original practice questions only: the
4,380 sourced questions, the paper-page question text and the per-question answer mapping above are
withheld. See `docs/source-permission.md`.
Every past-paper question carries its original paper number, the paper it came from and a link to that paper.

## Answer verification

Every past-paper question was compared with the published answer key for its paper. All 69 paper/answer-key
PDFs were downloaded, and all 4380 bank entries map one-to-one to a published question, its original number
and its answer key.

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

Per-question results are in [`answer-verification.csv`](../bank/answer-verification.csv).

## Trust and quality repairs

The bank was repaired against the published temari.et question papers and answer-key PDFs. The final staged
repair payload covers **2417 past-paper entries**, built by comparing the bank with the published PDFs;
every changed line was matched one-to-one against its repair record:

| Field repaired | Entries |
| --- | ---: |
| Explanation | 1806 |
| Question stem | 885 |
| Options | 775 |
| Duplicate ID / question number | 8 |

An entry can have more than one field repaired, so the field counts add up to more than the 2417 entries.
That repair pass did not change any past-paper answer index or option order. The original practice questions were audited separately afterwards, as described under "Practice-bank review" below.

- **Missing formulas and dropped glyphs.** Formulas and symbols lost by the original scrape were restored
  from the published PDF text layer and, where the text layer dropped or distorted a glyph, verified against
  rendered answer-key pages. Summation/limit notation, subscripted labels and unit spacing were normalized
  only where the published rendering supports it. Where a formula was drawn as an image or stacked layout and
  could not be read with confidence, it was left alone rather than guessed.
- **Gap audit.** 93 entries flagged by the gap audit were resolved against the published PDFs: Mathematics 37,
  Chemistry 27, Physics 8, Biology 8, Aptitude 7, History 4 and Geography 2. Of these, 89 received repair
  records in the final pass and 4 already matched the staged clean state.
- **Ligatures, extraction artifacts and junk.** Dropped `ff`/`fi`/`fl`/`ffi` ligatures, private-use glyphs,
  replacement characters, watermark text and scraped footer/commentary tails were removed from questions,
  options and explanations. Watermark tokens no longer occur anywhere in the bank or generated pages.
- **Stripped or degenerate explanations.** Explanations with missing sentences, malformed formulas, repeated
  fill-in text or broken punctuation were restored from the published answer-key explanation. Published
  explanations that literally use ASCII notation (`^`, `x` for multiplication, `10^{-pOH}`) were kept as
  printed rather than rewritten.
- **Duplicate IDs.** Eight entries in two papers that shared a duplicate `id` were given their own IDs and
  question numbers: Biology 2018 questions 14, 32, 61 and 74; English 2010 questions 8, 9, 10 and 11. Their
  rows in `answer-verification.csv` were updated to match; every past-paper `id` is now unique.
- **Intentional printed quirks.** A small number of oddities are in the published papers and are preserved
  rather than "corrected": for example printed wording such as `Question Diagram`, printed equation typos,
  and the printed ASCII notation in some answer keys. Spacing around ordinary punctuation, ellipses and table
  cells was normalized without changing wording or meaning.

## Known limits

- Where the source PDF draws a formula as stacked glyphs or as an image (a radical, a fraction, a
  superscript) the formula cannot be read from the text layer; those were read by hand from the rendered
  page, and anything that could not be read with confidence was left alone rather than filled with a guess.
  The original PDF is linked on every question.
- 15 past-paper entries were removed rather than kept with defective source text: three
  exact duplicate entries (Chemistry 2013 #38 and #40; Mathematics 2017 #40) and twelve
  questions whose printed options duplicate one another (Biology 2018 #80, 2017 #52,
  2016 #81; Chemistry 2017 #6, 2012 #2 and #50; Physics 2014 #5, 2016 #28; English 2014 #6,
  2010 #95; Geography 2015 #16; Mathematics 2013 #17). Their rows were removed from
  `answer-verification.csv`.
- Difficulty labels on past-paper questions are estimates made from the question and its
  explanation, not ratings taken from the papers.
- The original practice questions are written for this app. They are labelled
  separately from past-paper questions and are never presented as authentic exam questions.

## Practice-bank review

- All 164 original practice questions were audited answer by answer. Six further original
  Civics & Government questions were added, covering the House of Federation, the African
  Union, the Universal Declaration of Human Rights, sustainable development, civic
  responsibilities and corruption, bringing the practice bank to 170 questions.
- Two Civics items were corrected during the audit: the constitution question now asks when
  the 1995 constitution came into force (adopted 8 December 1994, in force 21 August 1995),
  and the regional-states question now reflects the current 12 regional states plus two
  chartered cities. The English phrasal-verb item was tightened so "called off" (cancelled)
  is unambiguous.
- Practice option positions were rebalanced across A-D within every subject. Each subject
  now differs by at most one question between the four letters, and every subject includes
  at least three questions keyed to each letter. The correct option content was moved with
  its key and verified item by item, so no explanation points at a letter position.
- `QUESTION_BANK.coverage` records practice and sourced-past counts per subject.
  Civics & Government is marked `practice-only` with 0 sourced past-paper questions, and
  the app shows that disclosure in the subject picker and wizard instead of hiding it.

## Teacher review round (open)

A packet for an independent review of the bank is in `docs/teacher-check.md`, with the
matching sheet in `docs/teacher-check.csv`. It covers three groups:

- the six Civics & Government questions added during the last audit round, which have not
  been through a review round of their own;
- the 66 past-paper questions whose answer matched the published key by question number
  alone, which carry the weakest evidence in the bank;
- a seeded random sample of 100 of the remaining questions, so the review covers ordinary
  questions and not only the ones that look weakest.

`node tools/teacher-check.js` regenerates the packet from the bank and the sample is seeded,
so the same packet comes out of the same bank. `node tools/teacher-check.js --verify <sheet>`
reads a filled-in sheet and reports every disagreement and every item left blank.

The packet and the sheet in the repository are blank templates. The filled sheet should be
kept outside the repository and handed in with the reviewer named on it.
## Sources

Every past-paper question links to the paper it came from. The papers are published on temari.et
as a question paper and an answer key with worked explanations. Where a set comes from a specific
variant of a paper (a booklet, round or stream), the link points at that variant.

## Checks that run over the bank

- `bank/questions.js` is the canonical bank. The repaired bank parses cleanly and contains 4550 questions
  (4380 past-paper + 170 practice); every past-paper ID is unique, every question has four non-empty options
  and a valid answer index. Practice option positions are balanced within every subject and coverage metadata
  marks Civics & Government as practice-only. No private-use glyphs, replacement characters or watermark tokens
  remain in the bank or generated pages.
- The staged repair payload was verified one-to-one: 2417 repair records matched 2417 changed bank lines,
  all 93 gap-audit IDs are present in the bank, and the four IDs with no repair record are unchanged from
  their previously verified state.
- `node build.js` regenerates the 69 paper pages and papers index, `sitemap.xml`, `robots.txt` and `dist/`,
  and fails if `index.html` stops loading `styles.css`, `app.js` or `questions.js`, or if its canonical URL
  drifts from the build's.
- Generated pages mirror the canonical bank: `papers/` and `dist/papers/` are identical, as are
  `index.html`, `styles.css`, `app.js`, `questions.js`, `service-worker.js`, `sitemap.xml`, `robots.txt`
  and this document in the root and in `dist/`. The sitemap has 71 URLs and deliberately carries no
  `<lastmod>` date.
- `service-worker.js` has two separate content-hashed caches written by `build.js`: a shell cache for the app
  (`index.html`, `styles.css`, `app.js`), tutor, manifest, icon and generated paper pages, and a bank cache
  for `questions.js` only. `sitemap.xml` and `robots.txt` are excluded, so rebuilding crawler metadata does
  not invalidate the offline app cache.
- Every question is checked for the required fields and the provenance rules when the bank loads.
