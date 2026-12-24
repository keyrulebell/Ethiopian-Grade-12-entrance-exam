'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function loadBank() {
  // The canonical bank is the source of truth. The published copy at the site
  // root is generated from it by build.js and is checked by the gate test below.
  const source = fs.readFileSync(path.join(__dirname, '..', 'bank', 'questions.js'), 'utf8');
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(source + `
    ;globalThis.__bank = {
      EXAM,
      VERIFIED_PAST,
      BANK_GUIDE,
      QUESTION_BANK
    };
  `, ctx);
  return ctx.__bank;
}

const { EXAM, VERIFIED_PAST, BANK_GUIDE, QUESTION_BANK } = loadBank();

const EXPECTED_SUBJECTS = [
  'mathematics', 'english', 'physics', 'chemistry', 'biology',
  'economics', 'geography', 'civics', 'aptitude', 'history'
];
const DIFFICULTIES = new Set(['Foundation', 'Intermediate', 'Advanced']);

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
  assert.ok(['practice', 'verified-past'].includes(q.source),
    `${where}: source must be practice or verified-past`);
}

test('question bank schema: every practice and past item has complete, valid core fields', () => {
  assert.deepEqual(Object.keys(EXAM).sort(), EXPECTED_SUBJECTS.slice().sort());
  assert.ok(Array.isArray(BANK_GUIDE.provenance));

  for (const [subject, section] of Object.entries(EXAM)) {
    assert.equal(typeof section.label, 'string', `${subject}: label`);
    assert.ok(section.label.trim(), `${subject}: empty label`);
    assert.equal(typeof section.focus, 'string', `${subject}: focus`);
    assert.ok(section.focus.trim(), `${subject}: empty focus`);
    assert.ok(Array.isArray(section.questions) && section.questions.length > 0,
      `${subject}: must contain practice questions`);

    section.questions.forEach((q, index) => {
      const where = `${subject}[${index}]`;
      assertBaseQuestion(q, where);
      assert.equal(q.source, 'practice', `${where}: EXAM items must be labelled practice`);
      assert.equal(q.examYear, undefined, `${where}: practice item must not claim an examYear`);
      assert.equal(q.examRef, undefined, `${where}: practice item must not claim an examRef`);
      assert.equal(q.questionNumber, undefined, `${where}: practice item must not claim a past-paper number`);
      assert.equal(q.sourceUrl, undefined, `${where}: practice item must not claim a past source URL`);
    });
  }

  for (const [subject, list] of Object.entries(VERIFIED_PAST)) {
    assert.ok(EXAM[subject], `${subject}: past questions must belong to a known subject`);
    assert.ok(Array.isArray(list), `${subject}: VERIFIED_PAST entry must be an array`);
    list.forEach((q, index) => {
      const where = `VERIFIED_PAST.${subject}[${index}]`;
      assertBaseQuestion(q, where);
      assert.equal(q.source, 'verified-past', `${where}: must be labelled verified-past`);
      assert.ok(Number.isInteger(q.examYear) && q.examYear >= 2010 && q.examYear <= 2018,
        `${where}: examYear must be an integer in the sourced range 2010..2018`);
      assert.equal(typeof q.examRef, 'string', `${where}: examRef must be a string`);
      assert.ok(q.examRef.trim().length > 0, `${where}: examRef is empty`);
      assert.ok(q.examRef.includes(String(q.examYear)),
        `${where}: examRef must mention its examYear`);
      assert.ok(Number.isInteger(q.questionNumber) && q.questionNumber > 0,
        `${where}: questionNumber must be a positive integer`);
      assert.equal(typeof q.id, 'string', `${where}: id must be a string`);
      assert.ok(q.id.trim().length > 0, `${where}: id is empty`);
      assert.equal(q.id, `past-${q.examYear}-${subject}-${q.questionNumber}`,
        `${where}: id must encode year, subject and source question number`);
      assert.equal(q.difficultyEstimated, true,
        `${where}: sourced difficulty labels must be marked estimated`);
      assert.equal(typeof q.sourceUrl, 'string', `${where}: sourceUrl must be a string`);
      let url;
      assert.doesNotThrow(() => { url = new URL(q.sourceUrl); }, `${where}: sourceUrl must be a URL`);
      assert.equal(url.protocol, 'https:', `${where}: sourceUrl must use https`);
      assert.equal(url.hostname, 'temari.et', `${where}: sourceUrl must point at temari.et`);
    });
  }
});

test('question bank provenance: IDs are unique and the two sources stay clearly separated', () => {
  const practiceQuestions = Object.values(EXAM).flatMap(section => section.questions);
  const pastQuestions = Object.values(VERIFIED_PAST).flat();
  const all = practiceQuestions.concat(pastQuestions);

  assert.ok(practiceQuestions.every(q => q.source === 'practice'));
  assert.ok(pastQuestions.every(q => q.source === 'verified-past'));

  const ids = new Set();
  for (const q of pastQuestions) {
    assert.ok(!ids.has(q.id), `duplicate question id: ${q.id}`);
    ids.add(q.id);
  }
  // The app generates practice IDs at load time; make sure they cannot collide
  // with the explicitly stored past-paper ids.
  const practiceIds = new Set();
  for (const [subject, section] of Object.entries(EXAM)) {
    section.questions.forEach((q, i) => {
      const id = q.id || `${subject}-${i}`;
      assert.ok(!practiceIds.has(id), `duplicate generated practice id: ${id}`);
      assert.ok(!ids.has(id), `practice id collides with a past-paper id: ${id}`);
      practiceIds.add(id);
    });
  }

  assert.equal(QUESTION_BANK.totalQuestions, practiceQuestions.length);
  assert.equal(QUESTION_BANK.practiceQuestions, practiceQuestions.length);
  assert.equal(QUESTION_BANK.verifiedPastQuestions, pastQuestions.length);
  assert.deepEqual(Array.from(QUESTION_BANK.subjects), Object.keys(EXAM));
  assert.equal(all.length, practiceQuestions.length + pastQuestions.length);

  assert.ok(QUESTION_BANK.coverage && typeof QUESTION_BANK.coverage === 'object');
  assert.deepEqual(Object.keys(QUESTION_BANK.coverage), Object.keys(EXAM));
  for (const [subject, section] of Object.entries(EXAM)) {
    const coverage = QUESTION_BANK.coverage[subject];
    const pastList = VERIFIED_PAST[subject] || [];
    const expectedYears = [...new Set(pastList.map(q => q.examYear))].sort((a, b) => a - b);
    assert.equal(coverage.practice, section.questions.length, `${subject}: coverage practice count`);
    assert.equal(coverage.verifiedPast, pastList.length, `${subject}: coverage past count`);
    assert.deepEqual(Array.from(coverage.sourcedPastYears), expectedYears,
      `${subject}: coverage sourced-past years`);
    if (pastList.length > 0) {
      assert.equal(coverage.coverageStatus, 'practice-and-sourced-past', `${subject}: coverage status`);
      assert.match(coverage.disclosure, new RegExp(`${pastList.length} sourced past-paper questions`));
      assert.match(coverage.disclosure, new RegExp(`${section.questions.length} original practice questions`));
    } else {
      assert.equal(coverage.coverageStatus, 'practice-only', `${subject}: coverage status`);
      assert.match(coverage.disclosure, /No sourced past-paper questions yet/);
      assert.match(coverage.disclosure, new RegExp(`${section.questions.length} original practice questions only`));
    }
  }
  assert.equal(QUESTION_BANK.coverage.civics.verifiedPast, 0);
  assert.equal(QUESTION_BANK.coverage.civics.coverageStatus, 'practice-only');
  assert.deepEqual(Array.from(QUESTION_BANK.coverage.civics.sourcedPastYears), []);
  assert.ok(QUESTION_BANK.coverage.biology.verifiedPast > 0);

  assert.equal(BANK_GUIDE.practiceReview.status, 'answer-checked');
  assert.match(BANK_GUIDE.practiceReview.detail, /answer-checked/i);
  assert.match(BANK_GUIDE.practiceReview.detail, /option/i);
  assert.doesNotMatch(JSON.stringify(BANK_GUIDE.practiceReview), /\b(?:human|expert|teacher|peer)\b/i,
    'practice review metadata must not claim external human review');
  assert.match(BANK_GUIDE.practiceReview.optionBalance, /balanced across A–D/i);
  assert.match(BANK_GUIDE.coverageNote, /Civics & Government/);
  assert.match(BANK_GUIDE.coverageNote, /no sourced past-paper questions/i);
  assert.match(BANK_GUIDE.coverageNote, /QUESTION_BANK\.coverage/);

  const provenance = new Map(BANK_GUIDE.provenance.map(entry => [entry.key, entry]));
  assert.ok(provenance.has('practice'));
  assert.ok(provenance.has('verified-past'));
  assert.match(provenance.get('practice').label, /^Original practice question/i);
  assert.match(provenance.get('practice').detail, /NOT copied/i);
  assert.match(provenance.get('practice').detail, /not copied from, or verified against.*past examination paper/i);
  assert.match(provenance.get('verified-past').label, /Published past-exam question/i);
  assert.match(provenance.get('verified-past').detail, /published papers and answer keys/i);
  assert.match(BANK_GUIDE.note, /never relabelled as past papers/i);
  assert.match(BANK_GUIDE.difficultyNote, /heuristic estimates/i);

  assert.ok(Array.isArray(BANK_GUIDE.pastPapers) && BANK_GUIDE.pastPapers.length > 0);
  for (const paper of BANK_GUIDE.pastPapers) {
    assert.ok(paper.subject && paper.paper, 'pastPapers entries need subject and paper labels');
    assert.ok(Number.isInteger(paper.count) && paper.count > 0, 'pastPapers entries need a positive count');
    assert.match(paper.url, /^https:\/\/temari\.et\//);
  }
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

test('the published bank honours the source-permission gate', () => {
  const record = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'source-permission.json'), 'utf8'));
  const publishedSource = fs.readFileSync(path.join(__dirname, '..', 'questions.js'), 'utf8');
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(publishedSource + `
    ;globalThis.__published = { EXAM, VERIFIED_PAST, BANK_GUIDE, QUESTION_BANK };
  `, ctx);
  const published = ctx.__published;

  assert.ok(Array.isArray(published.BANK_GUIDE.provenance));
  assert.doesNotMatch(JSON.stringify(published.BANK_GUIDE), /sourced with permission/i,
    'the bank must never claim a permission that is not on file');
  assert.ok(published.QUESTION_BANK.sourcePermission, 'the published bank must record the permission state');

  const publishedPractice = Object.values(published.EXAM).flatMap(section => section.questions);
  const publishedPast = Object.values(published.VERIFIED_PAST).flat();

  if (record.status === 'granted') {
    assert.ok(Array.isArray(record.evidence) && record.evidence.length,
      'a granted permission must record the written evidence it rests on');
    assert.equal(published.QUESTION_BANK.verifiedPastQuestions, publishedPast.length);
    assert.equal(published.QUESTION_BANK.sourcePermission.granted, true);
  } else {
    assert.equal(published.QUESTION_BANK.verifiedPastQuestions, 0);
    assert.equal(publishedPast.length, 0);
    assert.equal(published.QUESTION_BANK.totalQuestions, publishedPractice.length);
    assert.equal(published.QUESTION_BANK.sourcePermission.withheld, true);
    assert.doesNotMatch(publishedSource, /sourceUrl/,
      'the published bank must not carry the sourced questions while no written permission is on file');
    assert.doesNotMatch(publishedSource, /temari\.et\/exam-prep\/papers/,
      'the published bank must not carry the source links while no written permission is on file');
    for (const [subject, list] of Object.entries(published.VERIFIED_PAST)) {
      assert.equal(list.length, 0, subject + ': no sourced question may be published');
    }
  }
});
