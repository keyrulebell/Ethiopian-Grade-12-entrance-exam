'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createAppHarness } = require('./helpers/app-harness.cjs');

// The published bank carries only the temari.et questions while no written
// permission is on file, so the past-paper flows have nothing to exercise.
const sourcePermission = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'docs', 'source-permission.json'), 'utf8'));
const pastPapersPublished = sourcePermission.status === 'granted';

function readJSON(harness, expression) {
  return JSON.parse(harness.run(`JSON.stringify(${expression})`));
}

test('deadline persists as an absolute clock and resume keeps elapsed away time and the exact session', () => {
  const h = createAppHarness();
  h.run(`
    formatCfg = { perSubject: 10, minutes: 1 };
    startExam('mathematics', { mode: 'mock' });
  `);

  const initial = readJSON(h, `({
    ids: state.questions.map(q => q.id),
    total: state.questions.length,
    timeLeft: state.timeLeft,
    deadline: state.deadline,
    mode: state.mode,
    scope: state.scope,
    minutes: state.minutesPerQuestion,
    feedback: state.feedback
  })`);
  assert.equal(initial.mode, 'mock');
  assert.equal(initial.scope, 'mathematics');
  assert.equal(initial.minutes, 1);
  assert.equal(initial.feedback, 'mode');
  assert.equal(initial.timeLeft, initial.total * 60);
  assert.ok(Number.isFinite(initial.deadline));
  assert.equal(initial.deadline, h.clock.now + initial.timeLeft * 1000);

  const savedOnStart = JSON.parse(h.store.ee_progress_v2);
  assert.equal(savedOnStart.version, 2);
  assert.equal(savedOnStart.deadline, initial.deadline);
  assert.equal(savedOnStart.timeLeft, initial.timeLeft);
  assert.equal(savedOnStart.minutesPerQuestion, 1);
  assert.equal(savedOnStart.mode, 'mock');
  assert.equal(savedOnStart.scope, 'mathematics');
  assert.deepEqual(savedOnStart.questionIds, initial.ids);

  const firstAnswer = h.run('state.questions[0].answer');
  h.run('answer(state.questions[0].answer)');
  assert.equal(JSON.parse(h.store.ee_progress_v2).userAnswers['0'], firstAnswer);

  // Leaving the exam stops the timer and saves against the same absolute deadline.
  h.advance(120000);
  h.run('navigateHomeFromHeader({ preventDefault() {} })');
  const savedAway = JSON.parse(h.store.ee_progress_v2);
  assert.equal(savedAway.deadline, initial.deadline);
  assert.ok(Math.abs(savedAway.timeLeft - (initial.timeLeft - 120)) <= 1);
  assert.equal(h.intervals.size, 0, 'timer must stop when navigating home');
  assert.equal(h.document.getElementById('resumeBanner').style.display, 'flex');
  assert.match(h.document.getElementById('resumeText').textContent, /unfinished exam/i);
  assert.match(h.document.getElementById('resumeText').textContent, /Mock/);
  assert.match(h.document.getElementById('resumeText').textContent, /Mathematics/);
  assert.match(h.document.getElementById('resumeText').textContent, /1 answered/);

  // Reloading after another 30 seconds away must not hand back the lost time.
  const reloaded = createAppHarness({ store: h.store, clock: h.clock });
  reloaded.advance(30000);
  reloaded.run('resumeExam()');

  const resumed = readJSON(reloaded, `({
    ids: state.questions.map(q => q.id),
    timeLeft: state.timeLeft,
    deadline: state.deadline,
    mode: state.mode,
    scope: state.scope,
    minutes: state.minutesPerQuestion,
    feedback: state.feedback,
    answered: [...state.answered],
    score: state.score,
    current: state.current,
    userAnswers: state.userAnswers
  })`);
  assert.deepEqual(resumed.ids, initial.ids, 'resume must restore exact question IDs');
  assert.equal(resumed.deadline, initial.deadline, 'resume must not reset the deadline');
  assert.equal(resumed.timeLeft, initial.timeLeft - 150, 'elapsed away time is deducted');
  assert.equal(resumed.mode, 'mock');
  assert.equal(resumed.scope, 'mathematics');
  assert.equal(resumed.minutes, 1);
  assert.equal(resumed.feedback, 'mode');
  assert.deepEqual(resumed.answered, [0]);
  assert.equal(resumed.score, 1);
  assert.equal(resumed.current, 0);
  assert.equal(resumed.userAnswers['0'], firstAnswer);
  assert.equal(reloaded.intervals.size, 1, 'resuming restarts one timer');

  const savedResumed = JSON.parse(reloaded.store.ee_progress_v2);
  assert.equal(savedResumed.deadline, initial.deadline);
  assert.equal(savedResumed.timeLeft, initial.timeLeft - 150);
  assert.deepEqual(savedResumed.questionIds, initial.ids);
  reloaded.run('clearInterval(state.timerId)');
});

test('a deadline that passed while away finalises the saved attempt as Time expired', () => {
  const h = createAppHarness();
  h.run(`
    formatCfg = { perSubject: 10, minutes: 1 };
    startExam('biology', { mode: 'practice', limit: 3 });
    answer(state.questions[0].answer);
  `);
  const original = readJSON(h, `({
    ids: state.questions.map(q => q.id),
    deadline: state.deadline
  })`);
  const unansweredIds = readJSON(h, 'state.questions.slice(1).map(q => q.id)');
  assert.equal(unansweredIds.length, 2);

  h.clock.now = original.deadline + 1000;
  const reloaded = createAppHarness({ store: h.store, clock: h.clock });
  reloaded.run('resumeExam()');

  const expired = readJSON(reloaded, `({
    submitted: state.submitted,
    reason: state.reason,
    deadline: state.deadline,
    score: state.score,
    total: state.questions.length,
    ids: state.questions.map(q => q.id)
  })`);
  assert.equal(expired.submitted, true);
  assert.equal(expired.reason, 'Time expired');
  assert.equal(expired.deadline, original.deadline);
  assert.equal(expired.score, 1);
  assert.equal(expired.total, 3);
  assert.deepEqual(expired.ids, original.ids);
  assert.equal(reloaded.intervals.size, 0);
  assert.equal(reloaded.store.ee_progress_v2, undefined, 'expired progress must be cleared');

  assert.equal(reloaded.shownResults.length, 1);
  assert.equal(reloaded.shownResults[0].reason, 'Time expired');
  assert.equal(reloaded.shownResults[0].score, 1);
  assert.equal(reloaded.shownResults[0].total, 3);

  const records = JSON.parse(reloaded.store.ee_results_v1);
  assert.equal(records.length, 1);
  assert.equal(records[0].reason, 'Time expired');
  assert.equal(records[0].score, 1);
  assert.equal(records[0].total, 3);
  assert.equal(records[0].pct, 33);

  const analytics = readJSON(reloaded, 'analytics()');
  assert.equal(analytics.totalAttempts, 1, 'omissions are not answer attempts');
  assert.equal(analytics.totalCorrect, 1);
  assert.equal(analytics.overall, 100);
  const hist = JSON.parse(reloaded.store.ee_history_v1);
  for (const id of unansweredIds) {
    assert.equal(hist[id].attempts, 0);
    assert.equal(hist[id].wrong, 0);
    assert.equal(hist[id].lastCorrect, null);
    assert.ok(hist[id].omissions >= 1);
  }
});

test('the live countdown tick finishes the exam exactly at the absolute deadline', () => {
  const h = createAppHarness();
  h.run(`
    formatCfg = { perSubject: 10, minutes: 0.5 };
    startExam('chemistry', { mode: 'practice', limit: 2 });
  `);
  const before = readJSON(h, '({ deadline: state.deadline, timeLeft: state.timeLeft })');
  assert.equal(before.timeLeft, 60);
  assert.equal(before.deadline, h.clock.now + 60000);

  h.advance(30000);
  h.tickIntervals();
  assert.equal(h.run('state.submitted'), false);
  assert.equal(h.run('state.timeLeft'), 30);

  h.clock.now = before.deadline;
  h.tickIntervals();
  assert.equal(h.run('state.submitted'), true);
  assert.equal(h.run('state.reason'), 'Time expired');
  assert.equal(h.intervals.size, 0);
  assert.equal(h.store.ee_progress_v2, undefined);
  assert.equal(h.shownResults.length, 1);
  assert.equal(h.shownResults[0].reason, 'Time expired');

  // Further timer ticks cannot record a duplicate result.
  h.tickIntervals();
  assert.equal(h.shownResults.length, 1);
});

test('legacy saved sessions map surviving question IDs and gain a saved deadline', () => {
  const probe = createAppHarness();
  const qs = readJSON(probe, 'Object.values(ALL_QUESTIONS).slice(0, 3)');
  const [q1, q2, q3] = qs;
  assert.ok(q1 && q2 && q3);
  const legacy = {
    mode: 'mock',
    scope: 'physics',
    topicFocus: 'Mechanics',
    adaptive: null,
    questionIds: [q1.id, 'ghost-question-id', q2.id, q3.id],
    current: 2, // old index 2 remaps to new index 1 (q2)
    userAnswers: { '0': q1.answer, '1': 0, '3': q3.answer }, // old index 1 does not exist
    flagged: [1, 3], // old 1 disappears, old 3 remaps to new index 2
    timeLeft: 90,
    minutesPerQuestion: 2,
    practiceYear: 2015,
    feedback: 'deferred',
    warmup: true
  };

  const h = createAppHarness({ store: { ee_progress_v2: JSON.stringify(legacy) } });
  h.run('checkResumeBanner()');
  assert.equal(h.document.getElementById('resumeBanner').style.display, 'flex');
  assert.match(h.document.getElementById('resumeText').textContent, /1 min left/);

  h.run('resumeExam()');
  const restored = readJSON(h, `({
    ids: state.questions.map(q => q.id),
    current: state.current,
    answered: [...state.answered],
    flagged: [...state.flagged],
    userAnswers: state.userAnswers,
    score: state.score,
    timeLeft: state.timeLeft,
    deadline: state.deadline,
    mode: state.mode,
    scope: state.scope,
    topicFocus: state.topicFocus,
    minutes: state.minutesPerQuestion,
    practiceYear: state.practiceYear,
    feedback: state.feedback,
    effectiveFeedback: effectiveFeedback(),
    warmup: state.warmup
  })`);

  assert.deepEqual(restored.ids, [q1.id, q2.id, q3.id]);
  assert.equal(restored.current, 1);
  assert.deepEqual(restored.answered, [0, 2]);
  assert.equal(restored.userAnswers['0'], q1.answer);
  assert.equal(restored.userAnswers['2'], q3.answer);
  assert.equal(Object.prototype.hasOwnProperty.call(restored.userAnswers, '1'), false);
  assert.deepEqual(restored.flagged, [2]);
  assert.equal(restored.score, 2);
  assert.equal(restored.timeLeft, 90);
  assert.equal(restored.deadline, h.clock.now + 90000);
  assert.equal(restored.mode, 'mock');
  assert.equal(restored.scope, 'physics');
  assert.equal(restored.topicFocus, 'Mechanics');
  assert.equal(restored.minutes, 2);
  assert.equal(restored.practiceYear, 2015);
  assert.equal(restored.feedback, 'deferred');
  assert.equal(restored.effectiveFeedback, 'deferred');
  assert.equal(restored.warmup, true);

  const saved = JSON.parse(h.store.ee_progress_v2);
  assert.equal(saved.version, 2);
  assert.equal(saved.deadline, restored.deadline);
  assert.deepEqual(saved.questionIds, [q1.id, q2.id, q3.id]);
  assert.deepEqual(saved.flagged, [2]);
  assert.equal(saved.current, 1);
  assert.equal(saved.minutesPerQuestion, 2);
  assert.equal(saved.practiceYear, 2015);
  assert.equal(saved.feedback, 'deferred');
  assert.equal(saved.warmup, true);
  h.run('clearInterval(state.timerId)');
});

test('retry reproduces the exact bookmark set even after bookmarks and format change', () => {
  const h = createAppHarness();
  h.run(`
    formatCfg = { perSubject: 10, minutes: 2 };
    bookmarkedIds = Object.values(ALL_QUESTIONS).slice(0, 4).map(q => q.id);
    practiceBookmarked();
  `);
  const original = readJSON(h, `({
    ids: state.questions.map(q => q.id),
    timeLeft: state.timeLeft,
    minutes: state.minutesPerQuestion,
    mode: state.mode,
    scope: state.scope
  })`);
  assert.equal(original.ids.length, 4);
  assert.equal(original.timeLeft, 4 * 120);
  assert.equal(original.scope, 'bookmarks');
  assert.equal(original.minutes, 2);

  h.run(`
    finishExam('Submitted');
    bookmarkedIds = [];
    formatCfg = { perSubject: 'all', minutes: 0.5 };
    retryExam();
  `);
  const retried = readJSON(h, `({
    ids: state.questions.map(q => q.id),
    timeLeft: state.timeLeft,
    deadline: state.deadline,
    minutes: state.minutesPerQuestion,
    mode: state.mode,
    scope: state.scope,
    feedback: state.feedback,
    submitted: state.submitted,
    answered: [...state.answered],
    userAnswers: state.userAnswers,
    current: state.current
  })`);
  assert.deepEqual(retried.ids, original.ids, 'retry must use the original question IDs');
  assert.equal(retried.timeLeft, original.timeLeft, 'retry must keep the session duration');
  assert.equal(retried.deadline, h.clock.now + original.timeLeft * 1000);
  assert.equal(retried.minutes, 2);
  assert.equal(retried.mode, 'practice');
  assert.equal(retried.scope, 'bookmarks');
  assert.equal(retried.feedback, 'mode');
  assert.equal(retried.submitted, false);
  assert.equal(retried.current, 0);
  assert.deepEqual(retried.answered, []);
  assert.deepEqual(retried.userAnswers, {});
  assert.equal(h.intervals.size, 1);

  const saved = JSON.parse(h.store.ee_progress_v2);
  assert.deepEqual(saved.questionIds, original.ids);
  assert.equal(saved.minutesPerQuestion, 2);
  assert.equal(saved.deadline, retried.deadline);
  h.run('clearInterval(state.timerId)');
});

test('retry preserves topic focus, practice year, and the session minutes snapshot', () => {
  const h = createAppHarness();
  h.run(`
    formatCfg = { perSubject: 5, minutes: 0.5 };
    practiceYear = 2018;
    window.__topic = buildQuestions('mathematics')[0].topic;
    startExam('mathematics', { mode: 'practice', topic: window.__topic, practiceYear: 2014, limit: 3 });
  `);
  const original = readJSON(h, `({
    ids: state.questions.map(q => q.id),
    topicFocus: state.topicFocus,
    practiceYear: state.practiceYear,
    timeLeft: state.timeLeft,
    minutes: state.minutesPerQuestion,
    allMatchTopic: state.questions.every(q => q.topic === window.__topic),
    len: state.questions.length
  })`);
  assert.ok(original.len > 0 && original.len <= 3);
  assert.equal(original.allMatchTopic, true);
  assert.equal(original.practiceYear, 2014);
  assert.equal(original.minutes, 0.5);
  assert.equal(original.timeLeft, original.len * 30);

  h.run(`
    finishExam('Submitted');
    practiceYear = 2018;
    formatCfg = { perSubject: 'all', minutes: 2 };
    retryExam();
  `);
  const retried = readJSON(h, `({
    ids: state.questions.map(q => q.id),
    topicFocus: state.topicFocus,
    practiceYear: state.practiceYear,
    timeLeft: state.timeLeft,
    minutes: state.minutesPerQuestion,
    mode: state.mode,
    scope: state.scope,
    allMatchTopic: state.questions.every(q => q.topic === window.__topic)
  })`);
  assert.deepEqual(retried.ids, original.ids);
  assert.equal(retried.topicFocus, original.topicFocus);
  assert.equal(retried.practiceYear, 2014);
  assert.equal(retried.minutes, 0.5);
  assert.equal(retried.timeLeft, original.timeLeft);
  assert.equal(retried.mode, 'practice');
  assert.equal(retried.scope, 'mathematics');
  assert.equal(retried.allMatchTopic, true);

  const saved = JSON.parse(h.store.ee_progress_v2);
  assert.equal(saved.topicFocus, original.topicFocus);
  assert.equal(saved.practiceYear, 2014);
  assert.equal(saved.minutesPerQuestion, 0.5);
  h.run('renderQuestion()');
  h.run('clearInterval(state.timerId)');
});

test('retry reproduces a wizard past-paper subset without falling back to practice questions', {
  skip: pastPapersPublished ? false : 'the sourced past papers are withheld from the published bank'
}, () => {
  const h = createAppHarness();
  const available = readJSON(h, `(() => {
    const all = buildQuestions('biology');
    return all.filter(q => q.source === 'verified-past' && q.examYear === 2017).length;
  })()`);
  assert.ok(available > 0, 'biology 2017 needs sourced past questions for this check');

  h.run(`
    formatCfg = { perSubject: 10, minutes: 1 };
    selectedStream = 'natural';
    wizardSubject = 'biology';
    wizardYear = 2017;
    wizardStep = 4;
    examMode = 'practice';
    startWizardPaper(null, 0, true);
  `);
  const original = readJSON(h, `({
    ids: state.questions.map(q => q.id),
    len: state.questions.length,
    practiceYear: state.practiceYear,
    timeLeft: state.timeLeft,
    minutes: state.minutesPerQuestion,
    allPast2017: state.questions.every(q => q.source === 'verified-past' && q.examYear === 2017)
  })`);
  assert.equal(original.len, available);
  assert.equal(original.allPast2017, true);
  assert.equal(original.practiceYear, 2017);
  assert.equal(original.timeLeft, available * 60);

  h.run(`
    finishExam('Submitted');
    practiceYear = 2018;
    formatCfg = { perSubject: 10, minutes: 2 };
    retryExam();
  `);
  const retried = readJSON(h, `({
    ids: state.questions.map(q => q.id),
    practiceYear: state.practiceYear,
    timeLeft: state.timeLeft,
    minutes: state.minutesPerQuestion,
    scope: state.scope,
    allPast2017: state.questions.every(q => q.source === 'verified-past' && q.examYear === 2017)
  })`);
  assert.deepEqual(retried.ids, original.ids);
  assert.equal(retried.practiceYear, 2017);
  assert.equal(retried.minutes, 1);
  assert.equal(retried.timeLeft, original.timeLeft);
  assert.equal(retried.scope, 'biology');
  assert.equal(retried.allPast2017, true);
  h.run('clearInterval(state.timerId)');
});

test('retry reproduces an adaptive session with its exact question IDs and fixed length', () => {
  const h = createAppHarness();
  h.run(`
    formatCfg = { perSubject: 10, minutes: 1 };
    startExam('mathematics', { mode: 'adaptive', target: 4 });
    while (state.questions.length < 4) {
      const next = pickAdaptiveQuestion(state.adaptive);
      if (!next) break;
      state.questions.push(next);
    }
    answer(0);
    finishExam('Submitted');
  `);
  const original = readJSON(h, `({
    ids: state.questions.map(q => q.id),
    len: state.questions.length
  })`);
  assert.equal(original.len, 4);

  h.run(`
    formatCfg = { perSubject: 10, minutes: 2 };
    retryExam();
  `);
  const retried = readJSON(h, `({
    ids: state.questions.map(q => q.id),
    mode: state.mode,
    scope: state.scope,
    timeLeft: state.timeLeft,
    minutes: state.minutesPerQuestion,
    target: state.adaptive && state.adaptive.target,
    startTarget: state.adaptiveStart && state.adaptiveStart.target,
    wrongThisSession: state.adaptive && state.adaptive.wrongThisSession,
    reviewQueue: state.adaptive && state.adaptive.reviewQueue
  })`);
  assert.deepEqual(retried.ids, original.ids);
  assert.equal(retried.mode, 'adaptive');
  assert.equal(retried.scope, 'mathematics');
  assert.equal(retried.minutes, 1);
  assert.equal(retried.timeLeft, 4 * 60);
  assert.equal(retried.target, 4);
  assert.equal(retried.startTarget, 4);
  assert.deepEqual(retried.wrongThisSession, []);
  assert.deepEqual(retried.reviewQueue, []);
  h.run('renderQuestion()');
  h.run('clearInterval(state.timerId)');
});

test('retry keeps the feedback policy snapshot from the finished session', () => {
  const h = createAppHarness();
  h.run(`
    formatCfg = { perSubject: 10, minutes: 1 };
    feedbackCfg = 'deferred';
    startExam('mathematics', { mode: 'practice', limit: 2 });
    finishExam('Submitted');
    feedbackCfg = 'immediate';
    retryExam();
  `);
  assert.equal(h.run('state.mode'), 'practice');
  assert.equal(h.run('state.feedback'), 'deferred');
  assert.equal(h.run('effectiveFeedback()'), 'deferred');
  const saved = JSON.parse(h.store.ee_progress_v2);
  assert.equal(saved.feedback, 'deferred');
  h.run('clearInterval(state.timerId)');
});

test('omissions count in exam totals but never in learning analytics or recommendations', () => {
  const h = createAppHarness();
  const ids = readJSON(h, `(() => {
    const math = buildQuestions('mathematics')[0];
    const physics = buildQuestions('physics').slice(0, 5);
    return {
      math: { id: math.id, answer: math.answer },
      physics: physics.map(q => ({ id: q.id, answer: q.answer }))
    };
  })()`);

  h.run(`recordAnswer(ALL_QUESTIONS[${JSON.stringify(ids.math.id)}], ${ids.math.answer})`);
  for (const q of ids.physics) {
    h.run(`recordOmission(ALL_QUESTIONS[${JSON.stringify(q.id)}])`);
  }

  const analytics = readJSON(h, 'analytics()');
  assert.equal(analytics.totalAttempts, 1);
  assert.equal(analytics.totalCorrect, 1);
  assert.equal(analytics.overall, 100);
  assert.deepEqual(Array.from(analytics.subjects, s => s.key), ['mathematics']);

  const history = readJSON(h, 'history');
  for (const q of ids.physics) {
    const record = history[q.id];
    assert.equal(record.attempts, 0);
    assert.equal(record.correct, 0);
    assert.equal(record.wrong, 0);
    assert.equal(record.lastCorrect, null);
    assert.equal(record.omissions, 1);
  }
  assert.equal(readJSON(h, 'incorrectIds()').includes(ids.physics[0].id), false);
  const recommendation = readJSON(h, 'buildRecommendation(analytics())');
  assert.equal(recommendation.subjectKey, 'mathematics',
    'omitted-only physics must not become the recommended weak subject');

  // One answered question and one skipped question in a real exam flow.
  const flow = createAppHarness();
  flow.run(`
    formatCfg = { perSubject: 10, minutes: 1 };
    startExam('mathematics', { mode: 'mock', limit: 2 });
    answer(state.questions[0].answer);
    finishExam('Submitted');
  `);
  const result = readJSON(flow, `({
    score: state.score,
    total: state.questions.length,
    analytics: analytics(),
    skippedIds: state.questions.slice(1).map(q => q.id)
  })`);
  assert.equal(result.score, 1, 'the skipped question still counts in the exam total');
  assert.equal(result.total, 2);
  assert.equal(flow.shownResults.length, 1);
  assert.equal(flow.shownResults[0].score, 1);
  assert.equal(flow.shownResults[0].total, 2);
  assert.equal(result.analytics.totalAttempts, 1, 'omission must not be counted as an attempt');
  assert.equal(result.analytics.totalCorrect, 1);
  assert.equal(result.analytics.overall, 100);

  const records = JSON.parse(flow.store.ee_results_v1);
  assert.equal(records.length, 1);
  assert.equal(records[0].score, 1);
  assert.equal(records[0].total, 2);
  assert.equal(records[0].pct, 50);

  const flowHistory = JSON.parse(flow.store.ee_history_v1);
  const skipped = flowHistory[result.skippedIds[0]];
  assert.equal(skipped.attempts, 0);
  assert.equal(skipped.wrong, 0);
  assert.equal(skipped.lastCorrect, null);
  assert.equal(skipped.omissions, 1);

  const trend = JSON.parse(flow.store.ee_trend_v1);
  assert.ok(trend.length >= 1);
  assert.equal(trend[trend.length - 1].overall, 100, 'trend charts use answer accuracy, not omission penalties');
});

test('normalizeHistory migrates legacy unanswered-as-wrong records into omissions', () => {
  const probe = createAppHarness();
  const ids = readJSON(probe, 'Object.values(ALL_QUESTIONS).slice(0, 3).map(q => q.id)');
  const seed = {
    [ids[0]]: { attempts: 1, correct: 0, wrong: 1, streak: 0, lastAnswer: null, lastCorrect: false, lastAt: 1000 },
    [ids[1]]: { attempts: 2, correct: 1, wrong: 1, streak: 0, lastAnswer: null, lastCorrect: false, lastAt: 2000 },
    [ids[2]]: { attempts: 2, correct: 0, wrong: 2, streak: 0, lastAnswer: null, lastCorrect: false, lastAt: 3000 }
  };
  const h = createAppHarness({ store: { ee_history_v1: JSON.stringify(seed) } });
  const hist = readJSON(h, 'history');

  assert.equal(hist[ids[0]].attempts, 0);
  assert.equal(hist[ids[0]].correct, 0);
  assert.equal(hist[ids[0]].wrong, 0);
  assert.equal(hist[ids[0]].lastCorrect, null);
  assert.equal(hist[ids[0]].omissions, 1);
  assert.equal(hist[ids[0]].lastOmitted, true);
  assert.equal(hist[ids[0]].lastOmittedAt, 1000);

  assert.equal(hist[ids[1]].attempts, 1);
  assert.equal(hist[ids[1]].correct, 1);
  assert.equal(hist[ids[1]].wrong, 0);
  assert.equal(hist[ids[1]].lastCorrect, true);
  assert.equal(hist[ids[1]].omissions, 1);
  assert.equal(hist[ids[1]].lastOmittedAt, 2000);

  assert.equal(hist[ids[2]].attempts, 1);
  assert.equal(hist[ids[2]].correct, 0);
  assert.equal(hist[ids[2]].wrong, 1);
  assert.equal(hist[ids[2]].lastCorrect, false);
  assert.equal(hist[ids[2]].omissions, 1);
  assert.equal(hist[ids[2]].lastOmittedAt, 3000);

  const persisted = JSON.parse(h.store.ee_history_v1);
  assert.equal(persisted[ids[0]].attempts, 0);
  assert.equal(persisted[ids[0]].omissions, 1);

  const analytics = readJSON(h, 'analytics()');
  assert.equal(analytics.totalAttempts, 2);
  assert.equal(analytics.totalCorrect, 1);
  assert.equal(analytics.overall, 50);
  assert.deepEqual(readJSON(h, 'incorrectIds()'), [ids[2]]);
});

test('startup with blocked localStorage keeps working defaults and supports an in-memory exam', () => {
  let h;
  assert.doesNotThrow(() => {
    h = createAppHarness({ includeInit: true, blockedStorage: true });
  });
  assert.equal(h.run('storagePersistent'), false);
  assert.equal(h.run('examMode'), 'practice');
  assert.equal(h.run('selectedStream'), 'natural');
  assert.equal(h.run('feedbackCfg'), 'mode');
  assert.equal(Number.isInteger(h.run('practiceYear')), true);
  assert.equal(h.run('practiceYear'), 2018);
  const cfg = readJSON(h, 'formatCfg');
  assert.equal(cfg.perSubject, 10);
  assert.equal(cfg.minutes, 1);
  assert.equal(h.run('getSavedProgress()'), null);

  assert.doesNotThrow(() => {
    h.run(`
      formatCfg = { perSubject: 10, minutes: 1 };
      startExam('mathematics', { mode: 'practice', limit: 2 });
      answer(state.questions[0].answer);
      finishExam('Submitted');
    `);
  });
  assert.equal(h.shownResults.length, 1);
  assert.equal(h.shownResults[0].score, 1);
  assert.equal(h.shownResults[0].total, 2);
  assert.equal(h.shownResults[0].mode, 'practice');
  assert.equal(h.run('getSavedProgress()'), null);
  assert.doesNotThrow(() => h.run('checkResumeBanner()'));
  assert.equal(h.document.getElementById('resumeBanner').style.display, 'none');
  assert.deepEqual(Object.keys(h.store), [], 'blocked storage must not record writes');
});

test('the boot persistence marker survives a reload when storage is available', () => {
  const first = createAppHarness({ includeInit: true });
  assert.equal(first.run('storagePersistent'), false);
  assert.equal(first.store.ee_boot_v1, 'first');

  const second = createAppHarness({ includeInit: true, store: first.store });
  assert.equal(second.run('storagePersistent'), true);
  assert.equal(second.store.ee_boot_v1, 'seen');
});

test('coverage metadata exposes the coverage state in technical status', () => {
  const h = createAppHarness();
  const coverage = readJSON(h, 'QUESTION_BANK.coverage');
  const permission = readJSON(h, 'QUESTION_BANK.sourcePermission');
  assert.equal(coverage.civics.verifiedPast, 0);
  assert.equal(coverage.civics.coverageStatus, 'practice-only');
  assert.equal(coverage.civics.practice, 21);

  const status = h.run('technicalStatusHtml()');
  if (permission && permission.withheld) {
    assert.match(status, /Coverage note:/);
    assert.match(status, /the sourced papers are withheld from this build, not missing/);
  } else {
    assert.match(status, /Coverage gap:/);
  }
  assert.match(status,
    /Civics &amp; Government has 0 sourced past-paper questions \(21 original practice only\)/);
  assert.match(status, /Practice option positions: balanced across A–D in every subject/);
  if (permission && permission.withheld) {
    // No written permission on file: the sourced questions are withheld, so the
    // app must say that instead of counting them.
    assert.equal(coverage.mathematics.coverageStatus, 'practice-only');
    assert.match(status, /170 original practice questions/);
    assert.match(status, /Past papers: withheld from this build/);
    assert.doesNotMatch(status, /4380 past questions/);
  } else {
    assert.equal(coverage.mathematics.coverageStatus, 'practice-and-sourced-past');
    assert.match(status, /170 original practice questions, 4380 past questions/);
  }
});

test('exports are written through the native plugin on a device', async () => {
  const h = createAppHarness();
  h.run(`
    window.__exportCalls = [];
    window.Capacitor = {
      isNativePlatform: () => true,
      Plugins: {
        ExportFile: {
          save: (opts) => {
            window.__exportCalls.push({ fileName: opts.fileName, mimeType: opts.mimeType, content: opts.content });
            return Promise.resolve({ saved: true, location: 'Downloads/' + opts.fileName });
          }
        }
      }
    };
  `);

  await h.run('exportRecords()');
  await h.run('exportStudyReportCsv()');

  const calls = h.run('window.__exportCalls');
  assert.equal(calls.length, 2, 'both exports must reach the native plugin');

  assert.match(calls[0].fileName, /^grade12-records-\d{4}-\d{2}-\d{2}\.json$/);
  assert.equal(calls[0].mimeType, 'application/json');
  const payload = JSON.parse(Buffer.from(calls[0].content, 'base64').toString('utf8'));
  assert.equal(payload.app, 'Grade 12 Examination Simulator');
  assert.ok(payload.data, 'the exported records must carry the record data');

  assert.match(calls[1].fileName, /^grade12-study-report-\d{4}-\d{2}-\d{2}\.csv$/);
  assert.equal(calls[1].mimeType, 'text/csv');
  const csv = Buffer.from(calls[1].content, 'base64').toString('utf8');
  assert.match(csv, /Study Report/);
});

test('the system back button asks before it closes an exam', () => {
  const h = createAppHarness();
  h.run('startExam("mathematics", { mode: "practice", limit: 2 })');

  assert.equal(h.get('examBackGuard'), true, 'starting an exam must arm the back guard');
  assert.equal(h.get('window.history.pushed.length'), 1, 'the guard pushes a sentinel history entry');

  // The system back press pops that sentinel. The app must stay put and ask.
  h.fireWindowEvent('popstate', { state: null });
  assert.equal(h.get('examBackGuard'), true, 'the guard must be restored after the back press');
  assert.equal(h.get('window.history.pushed.length'), 2, 'the sentinel is pushed again');
  assert.notEqual(h.document.getElementById('leaveExamModal').style.display, 'none',
    'a confirmation must be shown before anything closes');

  // Keep working: the exam stays open and the guard stays armed.
  h.run('keepWorking()');
  assert.equal(h.document.getElementById('leaveExamModal').style.display, 'none');
  assert.equal(h.get('examBackGuard'), true);

  // Leave exam: the guard is released and the app returns home.
  h.run('leaveExam()');
  assert.equal(h.get('examBackGuard'), false, 'leaving releases the guard');
  assert.ok(h.get('window.history.backCalls') > 0, 'the sentinel is popped when leaving');
});

test('the native back handler asks before the app can close', () => {
  const h = createAppHarness();
  h.run("document.getElementById('examScreen').style.display = 'none'; document.getElementById('resultScreen').style.display = 'none';");
  assert.equal(h.run('window.__onAndroidBack()'), false,
    'with no exam on screen the back press must not be consumed');

  h.run('startExam("mathematics", { mode: "practice", limit: 2 })');
  assert.equal(h.run('window.__onAndroidBack()'), true,
    'an open exam must consume the back press');
  assert.notEqual(h.document.getElementById('leaveExamModal').style.display, 'none',
    'the confirmation must be shown instead of closing the app');
});

test('the question navigator is folded away and opens on demand', () => {
  const h = createAppHarness();
  h.run('startExam("mathematics", { mode: "practice", limit: 2 })');
  assert.equal(h.get("document.getElementById('navGridPanel').hasAttribute('hidden')"), true,
    'the navigator must start folded away');
  h.run('toggleNavGrid()');
  assert.equal(h.get("document.getElementById('navGridPanel').hasAttribute('hidden')"), false);
  assert.equal(h.get("document.getElementById('navGridToggle').getAttribute('aria-expanded')"), 'true');
  h.run('toggleNavGrid()');
  assert.equal(h.get("document.getElementById('navGridPanel').hasAttribute('hidden')"), true);
  assert.equal(h.get("document.getElementById('navGridToggle').getAttribute('aria-expanded')"), 'false');
});

test('a question that carries a table renders it as a real table', () => {
  const h = createAppHarness();
  const html = h.run('renderStemHtml("Intro:\\n\\n| Species | Area 1 |\\n| --- | --- |\\n| A | 86 |\\n\\nWhich area? (1)")');
  assert.match(html, /<table class="q-table">/, 'the stem must become a table');
  assert.match(html, /<th scope="col">Species<\/th>/);
  assert.match(html, /<td>A<\/td>/);
  assert.match(html, /<td>86<\/td>/);
  assert.doesNotMatch(html, /\| Species \|/, 'no pipe text may survive');
});
