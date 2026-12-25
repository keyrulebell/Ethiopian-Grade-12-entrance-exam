'use strict';
/**
 * Builds the teacher verification packet and checks a filled-in sheet.
 *
 *   node tools/teacher-check.js                 write docs/teacher-check.md and .csv
 *   node tools/teacher-check.js --verify <csv>  check a filled-in sheet
 *
 * The packet covers three groups:
 *   1. the six Civics & Government practice questions added during the last
 *      audit round (they have not been through a review round of their own);
 *   2. the past-paper questions whose answer matched the published key by
 *      question number alone - the weakest evidence in the bank;
 *   3. a seeded random sample of the remaining questions, so the review is
 *      not only about the questions that look weakest.
 *
 * The sample is seeded, so the same packet comes out of the same bank.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const BANK = path.join(root, 'bank', 'questions.js');
const VERIFICATION = path.join(root, 'bank', 'answer-verification.csv');
const PACKET_MD = path.join(root, 'docs', 'teacher-check.md');
const PACKET_CSV = path.join(root, 'docs', 'teacher-check.csv');

const SEED = 20261225;
const SAMPLE_SIZE = 100;
const LETTERS = ['A', 'B', 'C', 'D'];

const TIER_NOTE = {
  A: 'option wording, stem and number matched the published key',
  B: 'number and stem matched; the option text was damaged in the PDF',
  C: 'question number only',
  D: 're-anchored on the option wording',
  M: 'read by hand from the published key'
};

// The questions added in the last audit round, named by what they cover.
const NEW_CIVICS = [
  { match: /federal body represents the nations/i, covers: 'House of Federation' },
  { match: /African Union \(AU\)/i, covers: 'African Union' },
  { match: /Universal Declaration of Human Rights/i, covers: 'Universal Declaration of Human Rights' },
  { match: /Sustainable development is best defined/i, covers: 'sustainable development' },
  { match: /example of a civic responsibility/i, covers: 'civic responsibilities' },
  { match: /demands a bribe/i, covers: 'corruption' }
];

function loadBank() {
  const src = fs.readFileSync(BANK, 'utf8');
  const ctx = { console, module: {}, exports: {} };
  vm.createContext(ctx);
  vm.runInContext(src + ';globalThis.__bank = { EXAM, VERIFIED_PAST, QUESTION_BANK };', ctx);
  return ctx.__bank;
}

function loadVerification() {
  const lines = fs.readFileSync(VERIFICATION, 'utf8').trim().split(/\r?\n/);
  const head = lines[0].split(',');
  return lines.slice(1).filter(Boolean).map(line => {
    const cells = line.split(',');
    const row = {};
    head.forEach((key, i) => { row[key] = cells[i]; });
    return row;
  });
}

// A small seeded generator, so the sample is the same on every run.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function csvCell(value) {
  const text = String(value == null ? '' : value);
  return /[",\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function buildPacket() {
  const { EXAM, VERIFIED_PAST } = loadBank();
  const verification = loadVerification();
  const byId = new Map();
  for (const list of Object.values(VERIFIED_PAST)) {
    for (const q of list || []) byId.set(q.id, q);
  }
  const rows = [];
  const take = [];

  const civics = (EXAM.civics && EXAM.civics.questions) || [];
  const chosen = [];
  for (const spec of NEW_CIVICS) {
    // Practice questions carry no stored id, so use the id the app generates
    // for them: the subject key and the position in the set.
    const index = civics.findIndex(q => spec.match.test(q.q || ''));
    if (index >= 0) chosen.push({ q: civics[index], covers: spec.covers, id: 'civics-' + index });
  }
  if (chosen.length !== NEW_CIVICS.length) {
    throw new Error('expected ' + NEW_CIVICS.length + ' new Civics questions, found ' + chosen.length);
  }
  const civicsLabel = (EXAM.civics && EXAM.civics.label) || 'Civics & Government';
  for (const item of chosen) {
    rows.push({ group: 'new-civics', id: item.id, question: item.q, covers: item.covers, subject: civicsLabel });
    take.push(item.id);
  }

  const numberOnly = verification.filter(r => r.evidence_tier === 'C');
  for (const r of numberOnly) {
    const q = byId.get(r.id);
    if (!q) continue;
    rows.push({ group: 'number-only', id: r.id, question: q });
    take.push(r.id);
  }

  // Practice questions carry no stored id, so use the id the app generates for
  // them: the subject key and the position in the set.
  const pool = [];
  for (const [key, section] of Object.entries(EXAM)) {
    (section.questions || []).forEach((q, i) => pool.push({ q, id: q.id || key + '-' + i, subject: section.label || key }));
  }
  for (const [key, list] of Object.entries(VERIFIED_PAST)) {
    for (const q of list || []) pool.push({ q, id: q.id, subject: (EXAM[key] && EXAM[key].label) || key });
  }
  const taken = new Set(take);
  const remaining = pool.filter(item => !taken.has(item.id));
  const rand = seeded(SEED);
  for (let i = remaining.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = remaining[i]; remaining[i] = remaining[j]; remaining[j] = tmp;
  }
  const sample = remaining.slice(0, SAMPLE_SIZE).sort((a, b) => a.id.localeCompare(b.id));
  for (const item of sample) {
    rows.push({ group: 'sample', id: item.id, question: item.q, subject: item.subject });
    take.push(item.id);
  }

  return { rows, verificationById: new Map(verification.map(r => [r.id, r])) };
}

function writePacket() {
  const { rows, verificationById } = buildPacket();
  const header = ['group', 'id', 'subject', 'year', 'paper_question_number', 'source_paper',
    'question', 'option_a', 'option_b', 'option_c', 'option_d',
    'stored_answer', 'published_answer', 'evidence_tier', 'teacher_answer', 'verdict', 'notes'];
  const lines = [header.join(',')];
  for (const row of rows) {
    const q = row.question;
    const v = verificationById.get(row.id);
    lines.push([
      row.group, row.id, row.subject || '', q.examYear || '', q.questionNumber || '',
      v ? v.source_paper : '',
      (q.q || '').replace(/\s+/g, ' ').trim(),
      ...[0, 1, 2, 3].map(i => (q.options[i] || '').replace(/\s+/g, ' ').trim()),
      LETTERS[q.answer], v ? v.published_answer.toUpperCase() : '', v ? v.evidence_tier : '',
      '', '', ''
    ].map(csvCell).join(','));
  }
  fs.writeFileSync(PACKET_CSV, lines.join('\r\n') + '\r\n');

  const groups = [
    { key: 'new-civics', title: 'Group 1 - the six new Civics & Government questions', note: 'These were added during the last audit round and have not been through a review round of their own.' },
    { key: 'number-only', title: 'Group 2 - the 66 number-only matches', note: 'For these the stored answer matched the published key by question number alone, with no independent match on the option wording. They carry the weakest evidence in the bank.' },
    { key: 'sample', title: 'Group 3 - a random sample of 100 of the remaining questions', note: 'Seeded sample (seed ' + SEED + '), so the same packet comes out of the same bank. These are ordinary questions, checked to find anything the first two groups would miss.' }
  ];

  let md = '# Teacher verification packet\r\n\r\n';
  md += 'This packet asks for an independent review of the question bank. Nobody has to install or run\r\n';
  md += 'anything: each item below shows the question, its four options, the answer stored in the app,\r\n';
  md += 'and, where it comes from a past paper, the answer printed in the published key.\r\n\r\n';
  md += '**How to mark it.** Work through the items in order. For each one, write down the answer you\r\n';
  md += 'believe is correct, then mark it agree if it matches the stored answer or disagree if it does\r\n';
  md += 'not. If you disagree, say what the right answer is in the notes.\r\n\r\n';
  md += '**Where to put it.** docs/teacher-check.csv has the same items with empty columns for\r\n';
  md += 'teacher_answer, verdict and notes. Fill that in and hand it back; running\r\n';
  md += 'node tools/teacher-check.js --verify docs/teacher-check.csv reports every disagreement and\r\n';
  md += 'every item left blank.\r\n\r\n';
  md += 'The questions are the study material students answer, so the stored answer and the explanation\r\n';
  md += 'have to be right together: if an answer is wrong, the explanation is wrong with it, and the\r\n';
  md += 'source link for each past-paper item is given so the published paper can be checked directly.\r\n';

  for (const group of groups) {
    const items = rows.filter(r => r.group === group.key);
    md += '\r\n## ' + group.title + '\r\n\r\n' + group.note + '\r\n\r\n';
    items.forEach((row, i) => {
      const q = row.question;
      md += '### ' + (i + 1) + '. ' + row.id + (row.covers ? ' - ' + row.covers : '') + '\r\n\r\n';
      md += (q.q || '').trim() + '\r\n\r\n';
      [0, 1, 2, 3].forEach(k => {
        const mark = LETTERS[q.answer] === LETTERS[k] ? '**' : '';
        md += mark + LETTERS[k] + '. ' + (q.options[k] || '').trim() + mark + '  \r\n';
      });
      md += '\r\n';
      md += '- Stored answer: **' + LETTERS[q.answer] + '**';
      const v = verificationById.get(q.id);
      if (v) {
        md += ' - Published key: **' + v.published_answer.toUpperCase() + '** (matched by ' + (TIER_NOTE[v.evidence_tier] || v.evidence_tier) + ')';
      }
      md += '\r\n';
      if (v) md += '- Source paper: ' + v.source_paper + '\r\n';
      md += '- Teacher answer: ______   Verdict: agree / disagree\r\n';
    });
  }

  md += '\r\n## Sign-off\r\n\r\n';
  md += '- Reviewer: ______________________  \r\n';
  md += '- Date: ______________________  \r\n';
  md += '- Items reviewed: ____ of ' + rows.length + '  \r\n';
  md += '- Disagreements: ____  \r\n';

  fs.writeFileSync(PACKET_MD, md);
  console.log('wrote ' + path.relative(root, PACKET_MD) + ' and ' + path.relative(root, PACKET_CSV));
  console.log('  new civics questions : ' + rows.filter(r => r.group === 'new-civics').length);
  console.log('  number-only matches  : ' + rows.filter(r => r.group === 'number-only').length);
  console.log('  random sample        : ' + rows.filter(r => r.group === 'sample').length);
}

function verifySheet(csvPath) {
  const lines = fs.readFileSync(csvPath, 'utf8').trim().split(/\r?\n/);
  const head = lines[0].split(',');
  const rows = lines.slice(1).filter(Boolean).map(line => {
    const cells = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') { cur += '"'; i++; }
        else quoted = !quoted;
      } else if (ch === ',' && !quoted) { cells.push(cur); cur = ''; }
      else cur += ch;
    }
    cells.push(cur);
    const row = {};
    head.forEach((key, i) => { row[key] = (cells[i] || '').trim(); });
    return row;
  });

  const disagreements = [];
  const blank = [];
  let answered = 0;
  for (const row of rows) {
    const given = (row.teacher_answer || '').toUpperCase().trim();
    const verdict = (row.verdict || '').toLowerCase().trim();
    if (!given && !verdict) { blank.push(row.id); continue; }
    answered++;
    if (!given) { blank.push(row.id + ' (verdict only)'); continue; }
    if (given !== (row.stored_answer || '').toUpperCase().trim()) {
      disagreements.push({ id: row.id, group: row.group, stored: row.stored_answer, teacher: given, notes: row.notes || '' });
    }
  }
  console.log('items in sheet : ' + rows.length);
  console.log('marked         : ' + answered);
  console.log('left blank    : ' + blank.length);
  console.log('disagreements  : ' + disagreements.length);
  for (const d of disagreements) {
    console.log('  ' + d.id + ' [' + d.group + '] stored=' + d.stored + ' teacher=' + d.teacher + (d.notes ? ' notes=' + d.notes : ''));
  }
  if (blank.length) console.log('  still to mark: ' + blank.slice(0, 10).join(', ') + (blank.length > 10 ? ' ...' : ''));
  return { rows: rows.length, answered, blank: blank.length, disagreements };
}

const args = process.argv.slice(2);
if (args[0] === '--verify') {
  if (!args[1]) { console.error('usage: node tools/teacher-check.js --verify <filled.csv>'); process.exit(1); }
  verifySheet(path.resolve(args[1]));
} else {
  writePacket();
}