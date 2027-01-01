'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function loadBank(rel) {
  const source = fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(source + `
    ;globalThis.__bank = { EXAM, BANK_GUIDE, QUESTION_BANK };
  `, ctx);
  return ctx.__bank;
}

const { EXAM, BANK_GUIDE, QUESTION_BANK } = loadBank('bank/questions.js');

const EXPECTED_SUBJECTS = [
  'mathematics', 'english', 'physics', 'chemistry', 'biology',
  'economics', 'geography', 'civics', 'aptitude', 'history'
];
const DIFFICULTIES = new Set(['Foundation', 'Intermediate', 'Advanced']);
const LEGACY_FIELDS = ['examYear', 'examRef', 'questionNumber', 'sourceUrl', 'pastPapers', 'VERIFIED_PAST'];

function assertBaseQuestion(q, where) {
  assert.equal(typeof q, 'object', `${where}: question must be an object`);
  assert.equal(typeof q.q, 'string', `${where}: stem must be a string`);
  assert.ok(q.q.trim().length > 0, `${where}: stem is empty`);
  assert.ok(Array.isArray(q.options), `${where}: options must be an array`);
  assert.equal(q.options.length, 4, `${where}: must have exactly 4 options`);
  q.options.forEach((opt, i) => {
    assert.equal(typeof opt, 'string', `${where}: option ${i} must be a string`);
    assert.ok(opt.trim().length > 0, `${where}: option ${i} is empty`);
  });
  assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3,
    `${where}: answer must be an integer 0..3`);
  assert.equal(typeof q.explanation, 'string', `${where}: explanation must be a string`);
  assert.ok(q.explanation.trim().length > 0, `${where}: explanation is empty`);
  assert.doesNotMatch(q.explanation, /END OF THE MARKING KEY/i,
    `${where}: explanation contains an accidental answer-key scraper tail`);
  assert.equal(typeof q.topic, 'string', `${where}: topic must be a string`);
  assert.ok(q.topic.trim().length > 0, `${where}: topic is empty`);
  assert.ok(DIFFICULTIES.has(q.difficulty),
    `${where}: difficulty must be Foundation, Intermediate or Advanced`);
  assert.equal(q.source, 'practice', `${where}: the public bank carries original practice questions only`);
}

test('question bank schema: every item is a complete original practice question', () => {
  assert.deepEqual(Object.keys(EXAM).sort(), EXPECTED_SUBJECTS.slice().sort());
  assert.ok(Array.isArray(BANK_GUIDE.provenance));
  assert.equal(BANK_GUIDE.provenance.length, 1, 'only the original practice provenance is published');
  assert.equal(BANK_GUIDE.provenance[0].key, 'practice');

  let total = 0;
  for (const [subject, section] of Object.entries(EXAM)) {
    assert.equal(typeof section.label, 'string', `${subject}: label`);
    assert.ok(section.label.trim(), `${subject}: empty label`);
    assert.equal(typeof section.focus, 'string', `${subject}: focus`);
    assert.ok(section.focus.trim(), `${subject}: empty focus`);
    assert.ok(Array.isArray(section.questions) && section.questions.length > 0,
      `${subject}: must contain practice questions`);
    total += section.questions.length;

    section.questions.forEach((q, index) => {
      const where = `${subject}[${index}]`;
      assertBaseQuestion(q, where);
      for (const field of LEGACY_FIELDS) {
        assert.equal(Object.prototype.hasOwnProperty.call(q, field), false,
          `${where}: practice item must not carry ${field}`);
      }
    });
  }
  assert.equal(total, 170, 'the public bank must carry exactly 170 original practice questions');

  const canonical = fs.readFileSync(path.join(__dirname, '..', 'bank', 'questions.js'), 'utf8');
  assert.doesNotMatch(canonical, /\bVERIFIED_PAST\b/, 'canonical bank must not define VERIFIED_PAST');
  assert.doesNotMatch(canonical, /verified-past/, 'canonical bank must not label anything verified-past');
  assert.doesNotMatch(canonical, /temari/i, 'canonical bank must not name a third-party source');
  assert.doesNotMatch(canonical, /sourceUrl|examYear|examRef|questionNumber|pastPapers/,
    'canonical bank must carry no past-paper provenance fields');
});

test('question bank metadata: counts, coverage and provenance describe the practice-only bank', () => {
  const practiceQuestions = Object.values(EXAM).flatMap(section => section.questions);

  // Generated practice IDs cannot collide across subjects.
  const ids = new Set();
  for (const [subject, section] of Object.entries(EXAM)) {
    section.questions.forEach((q, i) => {
      const id = q.id || `${subject}-${i}`;
      assert.ok(!ids.has(id), `duplicate generated practice id: ${id}`);
      ids.add(id);
    });
  }

  assert.equal(QUESTION_BANK.totalQuestions, practiceQuestions.length);
  assert.equal(QUESTION_BANK.practiceQuestions, practiceQuestions.length);
  assert.equal(QUESTION_BANK.verifiedPastQuestions, 0);
  assert.deepEqual(Array.from(QUESTION_BANK.subjects), Object.keys(EXAM));

  assert.ok(QUESTION_BANK.coverage && typeof QUESTION_BANK.coverage === 'object');
  assert.deepEqual(Object.keys(QUESTION_BANK.coverage), Object.keys(EXAM));
  for (const [subject, section] of Object.entries(EXAM)) {
    const coverage = QUESTION_BANK.coverage[subject];
    assert.equal(coverage.practice, section.questions.length, `${subject}: coverage practice count`);
    assert.equal(coverage.verifiedPast, 0, `${subject}: coverage past count`);
    assert.deepEqual(Array.from(coverage.sourcedPastYears), [], `${subject}: coverage years`);
    assert.equal(coverage.coverageStatus, 'practice-only', `${subject}: coverage status`);
    assert.match(coverage.disclosure,
      new RegExp(`covered by ${section.questions.length} original practice questions`));
  }

  assert.equal(BANK_GUIDE.practiceReview.status, 'answer-checked');
  assert.match(BANK_GUIDE.practiceReview.detail, /answer-checked/i);
  assert.match(BANK_GUIDE.practiceReview.detail, /option/i);
  assert.doesNotMatch(JSON.stringify(BANK_GUIDE.practiceReview), /\b(?:human|expert|teacher|peer)\b/i,
    'practice review metadata must not claim external human review');
  assert.match(BANK_GUIDE.practiceReview.optionBalance, /balanced across A–D/i);
  assert.match(BANK_GUIDE.coverageNote, /original practice questions only/i);
  assert.match(BANK_GUIDE.coverageNote, /QUESTION_BANK\.coverage/);

  const provenance = new Map(BANK_GUIDE.provenance.map(entry => [entry.key, entry]));
  assert.ok(provenance.has('practice'));
  assert.equal(provenance.has('verified-past'), false, 'no sourced provenance is published');
  assert.match(provenance.get('practice').label, /^Original practice question/i);
  assert.match(provenance.get('practice').detail, /NOT copied/i);
  assert.match(provenance.get('practice').detail, /NOT copied from, or verified against, an authentic past examination paper/i);
  assert.match(BANK_GUIDE.note, /original practice questions/i);
  assert.match(BANK_GUIDE.difficultyNote, /Difficulty labels on original practice questions are authored/i);
  assert.equal(BANK_GUIDE.pastPapers, undefined, 'no third-party paper list may be published');
});

test('practice answer positions are balanced within every subject', () => {
  const totals = [0, 0, 0, 0];
  for (const [subject, section] of Object.entries(EXAM)) {
    const counts = [0, 0, 0, 0];
    section.questions.forEach(q => {
      counts[q.answer] += 1;
      totals[q.answer] += 1;
    });
    const min = Math.min(...counts);
    const max = Math.max(...counts);
    assert.ok(max - min <= 1,
      `${subject}: answer positions ${counts.join('/')} differ by more than one`);
    assert.ok(min >= 3,
      `${subject}: every answer position must be used at least three times (${counts.join('/')})`);
    assert.equal(counts.reduce((a, b) => a + b, 0), section.questions.length);
  }
  assert.ok(Math.max(...totals) - Math.min(...totals) <= 1,
    `overall practice answer positions should stay balanced: ${totals.join('/')}`);
});

test('audited practice fixes and ordering-sensitive options stay intact', () => {
  const findOne = (subject, pattern) => {
    const matches = EXAM[subject].questions.filter(q => pattern.test(q.q));
    assert.equal(matches.length, 1, `${subject}: expected exactly one question matching ${pattern}`);
    return matches[0];
  };

  const constitution = findOne('civics', /current constitution came into force in/i);
  assert.equal(constitution.options[constitution.answer], '1995');
  assert.match(constitution.explanation, /adopted on 8 December 1994/i);

  const regions = findOne('civics', /how many regional states/i);
  assert.equal(regions.options[regions.answer], '12');
  assert.match(regions.explanation, /12 regional states/i);

  const phrasal = findOne('english', /outdoor concert was ___/i);
  assert.equal(phrasal.options[phrasal.answer], 'called off');
  assert.match(phrasal.q, /never took place/i);

  const errorItem = findOne('english', /Identify the error: 'Each of the students have a textbook\.'/i);
  assert.deepEqual(Array.from(errorItem.options),
    ['Each of the students', 'have', 'a textbook', 'no error']);
  assert.equal(errorItem.options[errorItem.answer], 'have');

  const federation = findOne('civics', /Which federal body represents the nations/i);
  assert.equal(federation.options[federation.answer], 'House of Federation');

  const humanRights = findOne('civics', /Universal Declaration of Human Rights/i);
  assert.equal(humanRights.options[humanRights.answer], '1948');
});

test('the published bank matches the original-only canonical bank and the permission record', () => {
  const record = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'source-permission.json'), 'utf8'));
  const published = loadBank('questions.js');
  const publishedSource = fs.readFileSync(path.join(__dirname, '..', 'questions.js'), 'utf8');

  assert.equal(record.status, 'not-granted', 'the permission record must state the current status truthfully');
  assert.deepEqual(record.evidence, [], 'no written evidence is on file');

  assert.equal(published.QUESTION_BANK.totalQuestions, 170);
  assert.equal(published.QUESTION_BANK.practiceQuestions, 170);
  assert.equal(published.QUESTION_BANK.verifiedPastQuestions, 0);
  assert.equal(JSON.stringify(published.EXAM), JSON.stringify(EXAM), 'the published bank must match the canonical bank');
  assert.equal(published.QUESTION_BANK.sourcePermission, undefined,
    'permission-record metadata belongs in docs/, not in the published bank');
  assert.doesNotMatch(JSON.stringify(published.BANK_GUIDE), /sourced with permission/i,
    'the bank must never claim a permission that is not on file');
  assert.doesNotMatch(publishedSource, /sourceUrl|temari/i,
    'the published bank must carry no third-party source links or names');
  for (const field of ['verification.csv', 'teacher-check', 'answer-verification']) {
    assert.equal(fs.existsSync(path.join(__dirname, '..', 'docs', field)), false,
      `${field} must not be in the public docs`);
  }
});
