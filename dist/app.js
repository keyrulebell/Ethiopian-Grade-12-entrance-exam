// Ethiopian Grade 12 Entrance Exam Practice - application logic.
// Split out of index.html so the script can be cached and maintained separately.
// Loaded after tutor.js and questions.js; top-level declarations remain global.

    // ===================== STATE =====================
    const LETTERS = ['A', 'B', 'C', 'D'];
    const SAVE_KEY = 'ee_progress_v2';
    const HISTORY_KEY = 'ee_history_v1';
    const SCORES_KEY = 'ee_scores_v1';
    const MODE_KEY = 'ee_mode_v1';
    const UI_THEME_KEY = 'ee_ui_theme';

    // ---------- Light / dark mode ----------
    function currentUiTheme() {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }

    function applyUiTheme(mode, persist) {
      const dark = mode === 'dark';
      document.documentElement.classList.toggle('dark', dark);
      document.body.classList.toggle('dark', dark);
      const btn = document.getElementById('themeToggleBtn');
      if (btn) {
        const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
        btn.setAttribute('aria-label', label);
        btn.setAttribute('title', label);
        btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      }
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', dark ? '#0B0F1D' : '#1E1B4B');
      if (persist) {
        try { localStorage.setItem(UI_THEME_KEY, dark ? 'dark' : 'light'); } catch (e) { }
      }
    }

    function toggleUiTheme() {
      applyUiTheme(currentUiTheme() === 'dark' ? 'light' : 'dark', true);
    }

    const MODES = {
      practice: {
        label: 'Practice',
        tag: 'Learn while answering',
        desc: 'Answers and full explanations appear immediately after each question. Best for learning.'
      },
      mock: {
        label: 'Mock Examination',
        tag: 'Real exam conditions',
        desc: 'No answers or explanations until you submit. Use the question grid, manage your time, and confirm before finishing.'
      },
      revision: {
        label: 'Revision',
        tag: 'Focus on your mistakes',
        desc: 'Only questions you previously answered incorrectly, with immediate feedback. Wrong answers are saved automatically.'
      },
      adaptive: {
        label: 'Adaptive Practice',
        tag: 'Study that adjusts to you',
        desc: 'Builds each question from your weak topics and missed answers, then raises the level as you improve. Easy \u2192 Medium \u2192 Hard.'
      }
    };

    // Internal data keeps the original difficulty values; students see the three
    // levels below. Easy = fundamentals, Medium = exam skills, Hard = challenge.
    const LEVEL_ORDER = ['Foundation', 'Intermediate', 'Advanced'];
    const LEVEL_LABELS = { foundation: 'Easy', intermediate: 'Medium', advanced: 'Hard' };
    function levelLabel(d) { return LEVEL_LABELS[String(d).toLowerCase()] || String(d); }
    function questionLevelLabel(q) {
      return `${levelLabel(q.difficulty)}${q.difficultyEstimated ? ' (estimated)' : ''}`;
    }
    const TREND_KEY = 'ee_trend_v1';
    const RESULTS_KEY = 'ee_results_v1';
    const FEEDBACK_KEY = 'ee_feedback_v1';
    const STREAM_KEY = 'ee_stream_v1';
    const CFG_KEY = 'ee_formatcfg_v1';
    const BOOT_KEY = 'ee_boot_v1';
    const BOOKMARKS_KEY = 'ee_bookmarks_v1';
    const PRACTICE_YEAR_KEY = 'ee_practiceyear_v1';
    // The practice year is a study label only. It starts at last year and is never
    // a claim that a question comes from an authentic paper of that year.
    // Use the same Ethiopian-calendar practice labels as the exam wizard, and
    // start at last year. Function declarations are hoisted, so this is safe here.
    const FIRST_PRACTICE_YEAR_EC = 2018;
    const PRACTICE_YEARS = ethiopianYears(9);
    const FIRST_PRACTICE_YEAR = PRACTICE_YEARS[0];

    // The published bank carries the source-permission state with it. While the
    // redistribution permission is not on file, the app serves only the original
    // practice questions and labels them as such wherever it counts them.
    const SOURCE_PERMISSION = (typeof QUESTION_BANK !== 'undefined' && QUESTION_BANK.sourcePermission) || null;
    function sourceWithheld() {
      return Boolean(SOURCE_PERMISSION && SOURCE_PERMISSION.withheld);
    }
    function sourceGapLabel() {
      // A subject with no sourced past papers is covered by this app's own
      // original practice questions.
      return 'Original practice only';
    }

    // Streams follow the app's own grouping. This is a study aid, not a verified
    // description of an official examination paper.
    const CORE_SUBJECTS = ['english', 'mathematics', 'aptitude', 'civics'];
    const STREAMS = {
      natural: { label: 'Natural Science', note: 'Core subjects + Physics, Chemistry and Biology.', group: 'Natural Science Stream' },
      social: { label: 'Social Science', note: 'Core subjects + Geography, History and Economics.', group: 'Social Science Stream' }
    };

    // Configurable mock formats assembled from this bank. The subject mix, question
    // count and timing here have NOT been verified against an official paper, so a
    // mock is never presented as a reproduction of the official examination.
    // These are labelled "paper" rather than "mock" because the exam mode (Practice,
    // Mock Examination, ...) is chosen separately -- calling them mocks too would
    // contradict the button that starts them.
    const EXAM_FORMATS = {
      natural: { label: 'Natural Science paper', subjects: CORE_SUBJECTS.concat(['physics', 'chemistry', 'biology']) },
      social: { label: 'Social Science paper', subjects: CORE_SUBJECTS.concat(['geography', 'history', 'economics']) },
      core: { label: 'Core subjects paper', subjects: CORE_SUBJECTS.slice() },
      full: { label: 'All subjects paper (extra practice)', subjects: Object.keys(EXAM), all: true }
    };

    // Long sets are shown in hours so the number stays readable.
    function pdDurationLabel(mins) {
      const m = Math.max(0, Math.round(mins));
      if (m < 60) return m + ' min';
      const h = Math.floor(m / 60), rest = m % 60;
      return h + ' h' + (rest ? ' ' + rest + ' min' : '');
    }

    function safeGet(key, fallback) {
      // Reading localStorage can itself throw when storage is blocked (private
      // mode, embedded previews or restrictive browser policies).
      try {
        const value = localStorage.getItem(key);
        return value === null || value === undefined ? (fallback === undefined ? null : fallback) : value;
      } catch (e) {
        return fallback === undefined ? null : fallback;
      }
    }
    function loadJSON(key, fallback) {
      try {
        const raw = safeGet(key, null);
        if (raw === null) return fallback;
        const v = JSON.parse(raw);
        return v && typeof v === 'object' ? v : fallback;
      } catch (e) { return fallback; }
    }
    function safeSet(key, value) {
      // Storage can be blocked (private mode, some file:// previews); the app must
      // still work for the current session when persistence is unavailable.
      try { localStorage.setItem(key, value); } catch (e) { /* session-only */ }
    }
    function loadMode() {
      const m = safeGet(MODE_KEY);
      return MODES[m] ? m : 'practice';
    }

    let examMode = loadMode();
    let history = loadJSON(HISTORY_KEY, {});
    normalizeHistory();
    let bestScores = loadJSON(SCORES_KEY, {});
    let trend = loadJSON(TREND_KEY, []);
    let resultHistory = loadJSON(RESULTS_KEY, []);
    const savedFeedback = safeGet(FEEDBACK_KEY);
    let feedbackCfg = ['mode', 'immediate', 'deferred'].includes(savedFeedback)
      ? savedFeedback : 'mode';
    let storagePersistent = false;
    let selectedStream = safeGet(STREAM_KEY) === 'social' ? 'social' : 'natural';
    const storedYear = Number(safeGet(PRACTICE_YEAR_KEY, ''));
    let practiceYear = PRACTICE_YEARS.includes(storedYear) ? storedYear : FIRST_PRACTICE_YEAR;
    let formatCfg = loadJSON(CFG_KEY, { perSubject: 10, minutes: 1 });
    if (![5, 10, 'all'].includes(formatCfg.perSubject)) formatCfg.perSubject = 10;
    if (![0.5, 1, 2].includes(formatCfg.minutes)) formatCfg.minutes = 1;
    let reviewFilter = 'all';
    let bookmarkedIds = loadJSON(BOOKMARKS_KEY, []);
    if (!Array.isArray(bookmarkedIds)) bookmarkedIds = [];
    let topicMapFilter = 'all';
    let topicMapQuery = '';

    // Set when a newer build of the app is waiting in the service worker. The
    // page reloads itself once no exam is on screen, so nobody is left on an
    // old shell after the site has moved on.
    let pendingAppReload = false;

    let state = {
      mode: 'practice', scope: 'full', questions: [], current: 0,
      score: 0, answered: new Set(), correctSet: new Set(), userAnswers: {},
      flagged: new Set(), timeLeft: 0, deadline: 0, timerId: null,
      adaptive: null, adaptiveStart: null, submitted: false, reason: '',
      practiceYear: FIRST_PRACTICE_YEAR, warmup: false,
      minutesPerQuestion: formatCfg.minutes || 1, feedback: feedbackCfg
    };

    function escHtml(s) {
      return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    }

    // ---------- Answer history (powers Revision mode and learning analytics) ----------
    // Only actual selected answers feed attempts/correct/wrong. A blank question
    // is recorded as an omission so it still counts in exam scoring without
    // lowering learning accuracy or weak-topic recommendations.
    function saveHistory() { safeSet(HISTORY_KEY, JSON.stringify(history)); }
    function normalizeHistory() {
      let changed = false;
      Object.keys(history || {}).forEach(id => {
        const h = history[id];
        if (!h || typeof h !== 'object') {
          delete history[id];
          changed = true;
          return;
        }
        // Older builds saved an unanswered submission as a wrong attempt
        // (lastAnswer: null, attempts+1, wrong+1). Move that legacy event to
        // the omission fields so existing records stop dragging down accuracy.
        if (h.lastAnswer !== null || h.omissions != null) return;
        h.omissions = 1;
        h.lastOmitted = true;
        h.lastOmittedAt = h.lastAt || Date.now();
        if ((h.attempts || 0) <= 1 && !h.correct) {
          h.attempts = 0;
          h.correct = 0;
          h.wrong = 0;
          h.streak = 0;
          h.lastCorrect = null;
        } else {
          h.attempts = Math.max(0, (h.attempts || 0) - 1);
          h.wrong = Math.max(0, (h.wrong || 0) - 1);
          if (!h.attempts) {
            h.correct = 0;
            h.lastCorrect = null;
          } else {
            h.lastCorrect = (h.wrong || 0) > 0 ? false : true;
          }
        }
        h.lastAnswer = null;
        changed = true;
      });
      if (changed) saveHistory();
      return changed;
    }
    function incorrectIds() {
      return Object.keys(history).filter(id => history[id].lastCorrect === false && ALL_QUESTIONS[id]);
    }
    function recordOmission(q) {
      const h = history[q.id] || { attempts: 0, correct: 0, wrong: 0, streak: 0 };
      h.omissions = (h.omissions || 0) + 1;
      h.lastOmitted = true;
      h.lastOmittedAt = Date.now();
      if (!h.attempts) {
        h.attempts = 0;
        h.correct = 0;
        h.wrong = 0;
        h.streak = 0;
        h.lastAnswer = null;
        h.lastCorrect = null;
      }
      history[q.id] = h;
      saveHistory();
    }
    function recordAnswer(q, choice) {
      if (choice === undefined || choice === null) {
        recordOmission(q);
        return;
      }
      const h = history[q.id] || { attempts: 0, wrong: 0, streak: 0 };
      const firstAttempt = !h.attempts;
      h.attempts = (h.attempts || 0) + 1;
      h.lastAnswer = choice;
      const ok = choice === q.answer;
      h.lastCorrect = ok;
      h.lastAt = Date.now();
      h.lastOmitted = false;
      h.correct = (h.correct || 0) + (ok ? 1 : 0);
      if (ok) h.streak = (h.streak || 0) + 1;
      else { h.wrong = (h.wrong || 0) + 1; h.streak = 0; }
      history[q.id] = h;
      saveHistory();
      // Points pay out once per question: a re-pick on the same question does
      // not score twice, and omitted questions never earn activity credit.
      pdRegisterAnswer(q, ok, firstAttempt);
    }

    // ---------- Question sets ----------
    function buildQuestions(subjectKey) {
      const sub = EXAM[subjectKey];
      // Practice questions first; genuinely verified past questions (if any) follow.
      // The two are never conflated: each keeps its own source label.
      const verified = VERIFIED_PAST[subjectKey] || [];
      return [...sub.questions, ...verified].map((q, i) => {
        const source = q.source === 'verified-past' ? 'verified-past' : 'practice';
        const sourceLabel = source === 'verified-past'
          ? `Verified past exam${q.examYear ? ' (' + q.examYear + ')' : ''}${q.examRef ? ' \u2014 ' + q.examRef : ''}`
          : 'Original practice question';
        return {
          ...q,
          id: q.id || `${subjectKey}-${i}`,
          source, sourceLabel,
          topic: q.topic || 'General',
          difficulty: q.difficulty || 'Foundation',
          subjectKey,
          subjectLabel: sub.label
        };
      });
    }

    const ALL_QUESTIONS = {};
    Object.keys(EXAM).forEach(k => buildQuestions(k).forEach(q => { ALL_QUESTIONS[q.id] = q; }));

    function resolveFormat(scope) {
      if (EXAM_FORMATS[scope]) return { key: scope, ...EXAM_FORMATS[scope] };
      if (EXAM[scope]) return { key: scope, label: EXAM[scope].label, subjects: [scope], single: true };
      return { key: 'full', ...EXAM_FORMATS.full };
    }

    function scopeLabel(scope) { return scope === 'bookmarks' ? 'Saved Bookmarks' : resolveFormat(scope).label; }

    // Feedback policy is configurable; 'mode' follows the selected mode
    // (immediate in practice/adaptive/revision, deferred in a mock exam).
    function effectiveFeedback() {
      const policy = ['immediate', 'deferred'].includes(state.feedback)
        ? state.feedback : feedbackCfg;
      if (policy === 'immediate' || policy === 'deferred') return policy;
      return state.mode === 'mock' ? 'deferred' : 'immediate';
    }
    function changeFeedback() {
      feedbackCfg = document.getElementById('cfgFeedback').value;
      safeSet(FEEDBACK_KEY, feedbackCfg);
      renderHome();
    }

    function questionsForFormat(fmt) {
      const limit = (fmt.all || fmt.single) ? null
        : (formatCfg.perSubject === 'all' ? null : Number(formatCfg.perSubject));
      return fmt.subjects.flatMap(k => {
        const list = buildQuestions(k);
        return limit ? list.slice(0, limit) : list;
      });
    }

    function getExamSet(scope, mode, topic) {
      mode = mode || examMode;
      const fmt = resolveFormat(scope);
      let questions, title, subtitle;
      if (mode === 'revision') {
        const allWrong = incorrectIds().map(id => ALL_QUESTIONS[id]).filter(Boolean);
        questions = fmt.all ? allWrong : allWrong.filter(q => fmt.subjects.includes(q.subjectKey));
        title = fmt.all ? 'Revision \u2014 Previously Incorrect' : `Revision \u2014 ${fmt.label}`;
        subtitle = `${questions.length} question${questions.length === 1 ? '' : 's'} you answered incorrectly`;
      } else {
        questions = questionsForFormat(fmt);
        title = fmt.single ? `${fmt.label} \u2014 Practice Test` : `${fmt.label} \u2014 Mock Set`;
        subtitle = `${fmt.subjects.length} subject${fmt.subjects.length === 1 ? '' : 's'} \u2022 ${questions.length} questions \u2022 ${formatCfg.minutes} min each`;
        if (fmt.all) subtitle += ' \u2022 not an official exam structure';
      }
      if (topic) {
        const filtered = questions.filter(q => q.topic === topic);
        if (filtered.length) {
          questions = filtered;
          title += ` \u2014 ${topic}`;
          subtitle = `Focused practice \u2022 ${questions.length} questions on ${topic}`;
        }
      }
      return { questions, title, subtitle };
    }

    // ---------- Adaptive engine ----------
    // The next question is chosen live from: due repeats, weak topics, past misses,
    // and a level that moves up after two correct answers and down after a miss.
    function createAdaptiveContext(scope, target) {
      const a = analytics();
      const topicWeights = {};
      a.subjects.forEach(s => s.topics.forEach(t => {
        topicWeights[t.name] = Math.max(1, Math.min(10,
          Math.round((100 - t.pct) / 12) + (t.attempts < 2 ? 2 : 0)));
      }));
      const overall = a.overall || 50;
      const level = overall < 50 ? 0 : (overall < 75 ? 1 : 2);
      return {
        scope, target: target || 15, level, streak: 0,
        topicWeights, asked: [], reviewQueue: [], wrongThisSession: [],
        subjectPool: resolveFormat(scope).subjects.slice()
      };
    }

    function pickAdaptiveQuestion(ctx) {
      if (!ctx) return null;
      // Previously missed questions are scheduled to reappear after a few questions.
      const due = ctx.reviewQueue.filter(r => r.due <= ctx.asked.length).sort((x, y) => x.due - y.due);
      for (const r of due) {
        ctx.reviewQueue = ctx.reviewQueue.filter(x => x !== r);
        const q = ALL_QUESTIONS[r.id];
        // A repeat is intentionally asked again even though it is in `asked`.
        if (q) {
          if (!ctx.asked.includes(q.id)) ctx.asked.push(q.id);
          return q;
        }
      }
      const pool = ctx.subjectPool.flatMap(k => buildQuestions(k));
      const candidates = pool.filter(q => !ctx.asked.includes(q.id));
      if (!candidates.length) return null;
      const scored = candidates.map(q => {
        let score = ctx.topicWeights[q.topic] || 1;
        const li = LEVEL_ORDER.indexOf(q.difficulty);
        score += li === ctx.level ? 6 : (Math.abs(li - ctx.level) === 1 ? 2 : 0);
        const h = history[q.id];
        if (h && h.lastCorrect === false) score += 5 + Math.min(5, h.wrong || 0);
        score += Math.random() * 2; // break ties so sets are not identical
        return { q, score };
      }).sort((x, y) => y.score - x.score);
      const chosen = scored[0].q;
      ctx.asked.push(chosen.id);
      return chosen;
    }

    function updateAdaptiveAfterAnswer(q, ok) {
      const ctx = state.adaptive;
      if (!ctx) return;
      if (ok) {
        ctx.streak++;
        if (ctx.streak >= 2 && ctx.level < LEVEL_ORDER.length - 1) {
          ctx.level++;
          ctx.streak = 0;
        }
      } else {
        ctx.streak = 0;
        if (ctx.level > 0) ctx.level--;
        ctx.reviewQueue.push({ id: q.id, due: ctx.asked.length + 3 });
        ctx.wrongThisSession.push(q.id);
        ctx.topicWeights[q.topic] = Math.min(12, (ctx.topicWeights[q.topic] || 1) + 2);
      }
    }

    function saveResultRecord() {
      const breakdown = {};
      state.questions.forEach((q, i) => {
        const fmt = resolveFormat(state.scope);
        const key = fmt.single ? q.topic : q.subjectLabel;
        breakdown[key] = breakdown[key] || { score: 0, total: 0 };
        breakdown[key].total++;
        if (state.correctSet.has(i)) breakdown[key].score++;
      });
      resultHistory.unshift({
        ts: Date.now(), mode: state.mode, scope: state.scope,
        practiceYear: state.practiceYear || practiceYear,
        scopeLabel: scopeLabel(state.scope),
        score: state.score, total: state.questions.length,
        pct: Math.round(state.score / state.questions.length * 100),
        reason: state.reason, breakdown
      });
      if (resultHistory.length > 100) resultHistory = resultHistory.slice(0, 100);
      safeSet(RESULTS_KEY, JSON.stringify(resultHistory));
    }

    function saveTrendSnapshot() {
      const a = analytics();
      if (!a.totalAttempts) return;
      trend.push({
        ts: Date.now(), overall: a.overall,
        subjects: a.subjects.map(s => ({ key: s.key, pct: s.pct, attempts: s.attempts }))
      });
      if (trend.length > 40) trend = trend.slice(-40);
      safeSet(TREND_KEY, JSON.stringify(trend));
    }

    // ---------- Progress persistence ----------
    // The deadline is absolute wall-clock time, so time away from the exam is
    // never granted back on resume. Session settings are saved with the exact
    // question IDs so resume and retry reproduce the same exam.
    function saveProgress() {
      if (state.submitted || !state.questions.length) return;
      if (Number.isFinite(state.deadline) && state.deadline > 0) {
        state.timeLeft = Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000));
      }
      const minutesRaw = Number(state.minutesPerQuestion);
      const minutesPerQuestion = [0.5, 1, 2].includes(minutesRaw)
        ? minutesRaw : (Number(formatCfg.minutes) || 1);
      safeSet(SAVE_KEY, JSON.stringify({
        version: 2,
        mode: state.mode, scope: state.scope, topicFocus: state.topicFocus || null,
        adaptive: state.adaptive || null, adaptiveStart: state.adaptiveStart || null,
        practiceYear: state.practiceYear || practiceYear,
        warmup: Boolean(state.warmup),
        minutesPerQuestion,
        feedback: state.feedback || feedbackCfg,
        questionIds: state.questions.map(q => q.id),
        current: state.current, userAnswers: state.userAnswers,
        flagged: [...state.flagged],
        timeLeft: state.timeLeft,
        deadline: Number.isFinite(state.deadline) ? state.deadline : 0
      }));
    }
    function safeRemove(key) { try { localStorage.removeItem(key); } catch (e) { /* session-only */ } }

    // ---------- Tutor knowledge (grounded in the bank, not generated on the fly) ----------
    const TRUSTED_SOURCES = [
      { label: 'Khan Academy', url: 'https://www.khanacademy.org/', note: 'free lessons and worked examples' },
      { label: 'OpenStax', url: 'https://openstax.org/', note: 'free peer-reviewed textbooks' },
      { label: 'BBC Bitesize', url: 'https://www.bbc.co.uk/bitesize', note: 'clear step-by-step explanations' }
    ];

    const FORMULA_GUIDES = [
      {
        id: 'quadratic', match: ['quadratic', 'factoris', 'roots', 'x\u00b2'],
        title: 'Solving x\u00b2 \u2212 5x + 6 = 0 by factorising',
        steps: [
          'Write the equation in the form ax\u00b2 + bx + c = 0.',
          'Find two numbers whose product is c = 6 and whose sum is b = \u22125: these are \u22122 and \u22123.',
          'Rewrite as (x \u2212 2)(x \u2212 3) = 0.',
          'Set each factor to zero: x \u2212 2 = 0 gives x = 2; x \u2212 3 = 0 gives x = 3.',
          'Check by substituting both values back into the original equation.'
        ],
        source: 'Curated study notes consistent with the bank\u2019s verified quadratic solutions.'
      },
      {
        id: 'interest', match: ['simple interest', 'compound interest', 'interest', 'prt'],
        title: 'Simple interest and compound interest',
        steps: [
          'Simple interest uses I = P \u00d7 r \u00d7 t, with r written as a decimal (5% = 0.05).',
          'For Birr 8,000 at 5% for 3 years: I = 8,000 \u00d7 0.05 \u00d7 3 = Birr 1,200.',
          'The amount after 3 years is principal + interest = Birr 9,200.',
          'Compound interest uses A = P(1 + r)\u207f, because each year earns interest on the previous interest.',
          'For Birr 10,000 at 10% for 2 years: A = 10,000 \u00d7 1.10\u00b2 = Birr 12,100.'
        ],
        source: 'Curated study notes consistent with the bank\u2019s verified finance solutions.'
      },
      {
        id: 'sequence', match: ['sequence', 'nth term', 'arithmetic', 'geometric'],
        title: 'Finding a term in a sequence',
        steps: [
          'For an arithmetic sequence, identify the first term a\u2081 and the common difference d.',
          'Use a\u2099 = a\u2081 + (n \u2212 1)d. The (n \u2212 1) matters because the first term already exists.',
          'For 3, 7, 11, 15, \u2026: a\u2081 = 3, d = 4, so a\u2081\u2080 = 3 + 9 \u00d7 4 = 39.',
          'For a geometric sequence, find the ratio r and use a\u2099 = a\u2081r\u207f\u207b\u00b9.',
          'For the geometric sum 1 + 2 + \u2026 + 64, use S\u2099 = a(r\u207f \u2212 1)/(r \u2212 1) = 2\u2077 \u2212 1 = 127.'
        ],
        source: 'Curated study notes consistent with the bank\u2019s verified sequence solutions.'
      },
      {
        id: 'ohm', match: ['ohm', 'voltage', 'current', 'resistance', 'circuit'],
        title: 'Ohm\u2019s law and series/parallel resistors',
        steps: [
          'Ohm\u2019s law: V = I \u00d7 R, where V is volts, I is amperes and R is ohms.',
          'For I = 2 A and R = 6 \u03a9: V = 2 \u00d7 6 = 12 V.',
          'In series, resistances add directly: 4 + 6 + 12 = 22 \u03a9.',
          'In parallel, 1/R = 1/R\u2081 + 1/R\u2082, and the answer is always smaller than the smallest resistor.',
          'For 6 \u03a9 and 3 \u03a9 in parallel: 1/R = 1/6 + 1/3 = 1/2, so R = 2 \u03a9.'
        ],
        source: 'Curated study notes consistent with the bank\u2019s verified circuit solutions.'
      },
      {
        id: 'energy', match: ['kinetic', 'potential', 'energy', 'work', 'power', 'force'],
        title: 'Work, energy and power',
        steps: [
          'Work = force \u00d7 distance in the direction of the force: W = F \u00d7 s \u00d7 cos\u03b8.',
          'For 20 N over 5 m in the same direction: W = 100 J.',
          'Kinetic energy = \u00bdmv\u00b2. Square the velocity but not the mass, and keep the \u00bd.',
          'For m = 2 kg and v = 3 m/s: KE = \u00bd \u00d7 2 \u00d7 9 = 9 J.',
          'Power = work \u00f7 time, so 100 J in 5 s gives 20 W (1 W = 1 J/s).'
        ],
        source: 'Curated study notes consistent with the bank\u2019s verified mechanics solutions.'
      },
      {
        id: 'ph', match: ['ph', 'acid', 'base', 'alkali', 'logarithm'],
        title: 'Calculating pH',
        steps: [
          'A strong acid dissociates completely, so [H\u207a] equals the acid concentration.',
          'pH = \u2212log[H\u207a]. For 0.001 M HCl, [H\u207a] = 10\u207b\u00b3 M, so pH = 3.',
          'A strong base gives [OH\u207b] = concentration. For 0.01 M NaOH, pOH = 2.',
          'Use pH + pOH = 14, so pH = 12 \u2014 do not stop at the pOH.',
          'Write concentrations in standard form first to avoid miscounting decimal places.'
        ],
        source: 'Curated study notes consistent with the bank\u2019s verified acid/base solutions.'
      },
      {
        id: 'moles', match: ['mole', 'molar mass', 'avogadro', 'dilution', 'balanced'],
        title: 'Moles, molar mass and dilution',
        steps: [
          'One mole contains N\u2090 \u2248 6.022 \u00d7 10\u00b2\u00b3 particles.',
          'Molar mass of H\u2082O = 2(1) + 16 = 18 g/mol \u2014 count both hydrogen atoms.',
          'Moles = mass \u00f7 molar mass, so 36 g of water is 36 \u00f7 18 = 2 mol.',
          'For dilutions, moles of solute stay constant: M\u2081V\u2081 = M\u2082V\u2082.',
          'To make 500 mL of 0.1 M HCl from 2 M HCl: V\u2081 = 0.1 \u00d7 500 \u00f7 2 = 25 mL.'
        ],
        source: 'Curated study notes consistent with the bank\u2019s verified chemistry solutions.'
      },
      {
        id: 'gradient', match: ['gradient', 'slope', 'intercept', 'line', 'coordinate'],
        title: 'Gradient and y-intercept of a straight line',
        steps: [
          'Gradient m = (y\u2082 \u2212 y\u2081)/(x\u2082 \u2212 x\u2081). Keep the same order in numerator and denominator.',
          'Through (2, 3) and (6, 11): m = (11 \u2212 3)/(6 \u2212 2) = 2.',
          'Substitute one point into y = mx + c: 3 = 2(2) + c, so c = \u22121.',
          'Check with the other point: y = 2(6) \u2212 1 = 11 \u2713.',
          'A negative gradient slopes downwards from left to right.'
        ],
        source: 'Curated study notes consistent with the bank\u2019s verified geometry solutions.'
      }
    ];

    // Two-step boot marker: a second visit with the marker intact proves storage
    // survives reloads. The in-app file preview wipes storage, so it stays "false".
    function checkStoragePersistence() {
      try {
        const seen = localStorage.getItem(BOOT_KEY);
        if (seen === 'seen') { storagePersistent = true; return; }
        if (seen === 'first') { safeSet(BOOT_KEY, 'seen'); storagePersistent = true; return; }
        safeSet(BOOT_KEY, 'first');
        storagePersistent = false;
      } catch (e) { storagePersistent = false; }
    }

    // ---------- File export ----------
    // A browser download link does nothing inside the Android WebView: the
    // WebView has no download handler, so the click is dropped and the export
    // looks like it worked while no file is written. On a device the file is
    // written by the native ExportFile plugin instead, and the result of that
    // write is what gets reported.
    function exportFileName(prefix, extension) {
      return prefix + '-' + new Date().toISOString().slice(0, 10) + '.' + extension;
    }

    function base64FromText(text) {
      if (typeof TextEncoder === 'function') {
        const bytes = new TextEncoder().encode(text);
        let binary = '';
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
          binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        }
        return btoa(binary);
      }
      // Fallback for contexts without TextEncoder: UTF-8 bytes, then base64.
      return btoa(unescape(encodeURIComponent(text)));
    }

    async function saveExportFile(fileName, text, mimeType) {
      const caps = typeof window !== 'undefined' ? window.Capacitor : null;
      const native = Boolean(caps && caps.isNativePlatform && caps.isNativePlatform());
      const plugin = native && caps.Plugins ? caps.Plugins.ExportFile : null;
      if (plugin) {
        const result = await plugin.save({ fileName: fileName, content: base64FromText(text), mimeType: mimeType });
        return { location: (result && result.location) || 'Downloads' };
      }
      const blob = new Blob([text], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return { location: 'your downloads folder' };
    }
    async function exportRecords() {
      const payload = {
        app: 'Grade 12 Examination Simulator', version: 2,
        exportedAt: new Date().toISOString(),
        data: {
          [HISTORY_KEY]: history, [SCORES_KEY]: bestScores, [TREND_KEY]: trend,
          [RESULTS_KEY]: resultHistory, [MODE_KEY]: examMode, [STREAM_KEY]: selectedStream,
          [CFG_KEY]: formatCfg, [FEEDBACK_KEY]: feedbackCfg,
          [PRACTICE_YEAR_KEY]: practiceYear,
          [GAMIFY_KEY]: gamify,
          [BOOKMARKS_KEY]: bookmarkedIds
        }
      };
      const name = exportFileName('grade12-records', 'json');
      try {
        const saved = await saveExportFile(name, JSON.stringify(payload, null, 2), 'application/json');
        const st = document.getElementById('recordStatus');
        if (st) st.textContent = 'Records exported to ' + saved.location + '.';
        pdToast('💾', 'Records exported', 'Saved to ' + saved.location + '. Keep this file to restore your progress anywhere.');
      } catch (e) {
        const st = document.getElementById('recordStatus');
        if (st) st.textContent = 'Export failed: ' + ((e && e.message) ? e.message : e);
        pdToast('⚠️', 'Export failed', (e && e.message) ? e.message : 'The file could not be written.');
      }
    }

    async function importRecords(file) {
      if (!file) return;
      const st = document.getElementById('recordStatus');
      try {
        const parsed = JSON.parse(await file.text());
        const data = parsed && parsed.data;
        if (!data || typeof data !== 'object') throw new Error('not a records file');
        const isRecord = v => v && typeof v === 'object' && !Array.isArray(v);
        const isCount = v => Number.isInteger(v) && v >= 0;
        const validHistory = v => isRecord(v) && Object.entries(v).every(([id, h]) =>
          ALL_QUESTIONS[id] && isRecord(h) && ['attempts', 'correct', 'wrong', 'streak', 'omissions'].every(k => h[k] == null || isCount(h[k])) &&
          (h.lastAnswer == null || (Number.isInteger(h.lastAnswer) && h.lastAnswer >= 0 && h.lastAnswer < LETTERS.length)) &&
          (h.lastCorrect == null || typeof h.lastCorrect === 'boolean') &&
          (h.lastOmitted == null || typeof h.lastOmitted === 'boolean') &&
          ['lastAt', 'lastOmittedAt'].every(k => h[k] == null || (Number.isFinite(h[k]) && h[k] >= 0)));
        const validScores = v => isRecord(v) && Object.values(v).every(x => isRecord(x) && isCount(x.score) && Number.isInteger(x.total) && x.total > 0 && Number.isFinite(x.pct) && x.pct >= 0 && x.pct <= 100);
        const validTrend = v => Array.isArray(v) && v.length <= 1000 && v.every(x => isRecord(x) && Number.isFinite(x.ts) && Number.isFinite(x.overall) && Array.isArray(x.subjects) && x.subjects.every(s => isRecord(s) && typeof s.key === 'string' && Number.isFinite(s.pct) && isCount(s.attempts)));
        const validResults = v => Array.isArray(v) && v.length <= 1000 && v.every(x => isRecord(x) && Number.isFinite(x.ts) && typeof x.mode === 'string' && MODES[x.mode] && isCount(x.score) && Number.isInteger(x.total) && x.total > 0 && x.score <= x.total && Number.isFinite(x.pct) && x.pct >= 0 && x.pct <= 100 && isRecord(x.breakdown));
        const validGamify = v => isRecord(v) && ['xp', 'streak', 'longest', 'goalPerDay'].every(k => v[k] == null || (Number.isFinite(v[k]) && v[k] >= 0)) && ['badges', 'announced', 'dayLog'].every(k => v[k] == null || isRecord(v[k])) && (v.unlockedThemes == null || (Array.isArray(v.unlockedThemes) && v.unlockedThemes.every(x => typeof x === 'string')));
        const validators = {
          [HISTORY_KEY]: validHistory, [SCORES_KEY]: validScores, [TREND_KEY]: validTrend,
          [RESULTS_KEY]: validResults,
          [MODE_KEY]: v => typeof v === 'string' && Boolean(MODES[v]),
          [STREAM_KEY]: v => v === 'natural' || v === 'social',
          [CFG_KEY]: v => isRecord(v) && [5, 10, 'all'].includes(v.perSubject) && [0.5, 1, 2].includes(v.minutes),
          [FEEDBACK_KEY]: v => ['mode', 'immediate', 'deferred'].includes(v),
          [PRACTICE_YEAR_KEY]: v => PRACTICE_YEARS.includes(Number(v)),
          [GAMIFY_KEY]: validGamify,
          [BOOKMARKS_KEY]: v => Array.isArray(v) && v.every(id => typeof id === 'string' && Boolean(ALL_QUESTIONS[id]))
        };
        const accepted = {};
        Object.keys(validators).forEach(k => {
          if (Object.prototype.hasOwnProperty.call(data, k) && validators[k](data[k])) accepted[k] = data[k];
        });
        if (!Object.keys(accepted).length) throw new Error('no valid records found');
        if (accepted[HISTORY_KEY]) history = accepted[HISTORY_KEY];
        if (accepted[SCORES_KEY]) bestScores = accepted[SCORES_KEY];
        if (accepted[TREND_KEY]) trend = accepted[TREND_KEY];
        if (accepted[RESULTS_KEY]) resultHistory = accepted[RESULTS_KEY];
        if (accepted[MODE_KEY]) examMode = accepted[MODE_KEY];
        if (accepted[STREAM_KEY]) selectedStream = accepted[STREAM_KEY];
        if (accepted[CFG_KEY]) formatCfg = accepted[CFG_KEY];
        if (accepted[FEEDBACK_KEY]) feedbackCfg = accepted[FEEDBACK_KEY];
        if (accepted[PRACTICE_YEAR_KEY]) practiceYear = Number(accepted[PRACTICE_YEAR_KEY]);
        if (accepted[GAMIFY_KEY]) {
          gamify = Object.assign({}, GAMIFY_DEFAULT, accepted[GAMIFY_KEY]);
          gamify.badges = Object.assign({}, gamify.badges || {});
          gamify.announced = Object.assign({}, gamify.announced || {});
          gamify.dayLog = Object.assign({}, gamify.dayLog || {});
          gamify.unlockedThemes = Array.isArray(gamify.unlockedThemes) ? gamify.unlockedThemes.slice() : ['navy'];
          if (!gamify.unlockedThemes.includes('navy')) gamify.unlockedThemes.unshift('navy');
          gamify.xp = Number(gamify.xp) || 0;
          gamify.streak = Number(gamify.streak) || 0;
          gamify.longest = Number(gamify.longest) || 0;
          gamify.goalPerDay = Number(gamify.goalPerDay) || 20;
        }
        if (accepted[BOOKMARKS_KEY]) {
          bookmarkedIds = accepted[BOOKMARKS_KEY].slice();
        }
        const rawStringKeys = new Set([MODE_KEY, STREAM_KEY, FEEDBACK_KEY, PRACTICE_YEAR_KEY]);
        Object.keys(accepted).forEach(k => {
          safeSet(k, rawStringKeys.has(k) ? String(accepted[k]) : JSON.stringify(accepted[k]));
        });
        normalizeHistory();
        applyActiveTheme();
        updateBookmarkBadge();
        renderHome();
        const done = document.getElementById('recordStatus');
        if (done) done.textContent = 'Records imported successfully.';
      } catch (e) {
        if (st) st.textContent = 'Import failed: ' + e.message;
      }
      const input = document.getElementById('importFile');
      if (input) input.value = '';
    }

    function clearProgress() { safeRemove(SAVE_KEY); }

    // ---------- Persistent Bookmarks ----------
    function saveBookmarks() { safeSet(BOOKMARKS_KEY, JSON.stringify(bookmarkedIds)); }
    function isBookmarked(id) { return bookmarkedIds.includes(id); }
    function updateBookmarkBadge() {
      const pill = document.getElementById('bookmarksCount');
      if (!pill) return;
      const valid = bookmarkedIds.filter(id => Boolean(ALL_QUESTIONS[id])).length;
      pill.textContent = String(valid);
      pill.style.display = valid > 0 ? 'inline-flex' : 'none';
      const btn = document.getElementById('bookmarksBtn');
      if (btn && btn.setAttribute) {
        btn.setAttribute('aria-label', valid > 0 ? `Bookmarks (${valid})` : 'Bookmarks');
      }
    }
    function toggleBookmark(id) {
      if (!id || !ALL_QUESTIONS[id]) return false;
      const idx = bookmarkedIds.indexOf(id);
      let saved = false;
      if (idx === -1) {
        bookmarkedIds.unshift(id);
        saved = true;
      } else {
        bookmarkedIds.splice(idx, 1);
      }
      saveBookmarks();
      updateBookmarkBadge();
      return saved;
    }
    function toggleBookmarkCurrent() {
      const q = state.questions[state.current];
      if (!q) return;
      const saved = toggleBookmark(q.id);
      const btn = document.getElementById('bookmarkBtn');
      if (btn) {
        btn.innerHTML = saved ? '&#x1F516; Saved' : '&#x1F516; Save';
        btn.classList.toggle('is-bookmarked', saved);
        btn.setAttribute('aria-pressed', saved ? 'true' : 'false');
      }
      pdToast(saved ? '🔖' : '✓', saved ? 'Question saved' : 'Removed from bookmarks',
        saved ? 'Find it anytime in Bookmarks.' : 'Removed from your saved list.', true);
    }
    function openBookmarksModal() {
      renderBookmarksModal();
      openDialog('bookmarksModal');
    }
    function closeBookmarksModal() {
      closeDialog('bookmarksModal');
    }
    function renderBookmarksModal() {
      const body = document.getElementById('bookmarksModalBody');
      if (!body) return;
      const items = bookmarkedIds.map(id => ALL_QUESTIONS[id]).filter(Boolean);
      if (!items.length) {
        body.innerHTML = '<div class="bm-empty"><p>No saved questions yet.</p>' +
          '<p class="pd-note">Tap <b>Save</b> during any practice set (or press <kbd>S</kbd>) to bookmark tricky questions for quick review.</p></div>';
        return;
      }
      body.innerHTML =
        '<div class="bm-toolbar"><span>' + items.length + ' saved question' + (items.length === 1 ? '' : 's') + '</span>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-primary" onclick="practiceBookmarked()">Practice saved set</button>' +
        '<button type="button" class="btn btn-ghost pd-danger" onclick="clearAllBookmarks()">Clear all</button></div></div>' +
        '<div class="bm-list">' + items.map(q =>
          '<div class="bm-item">' +
          '<div class="bm-item-meta">' + escHtml(q.subjectLabel) + ' &middot; ' + escHtml(q.topic) + ' &middot; ' + escHtml(questionLevelLabel(q)) + '</div>' +
          // A question that carries a table must show it as a table here too.
          '<div class="bm-item-q">' + renderStemHtml(q.q) + '</div>' +
          '<div class="bm-item-actions">' +
          '<button type="button" class="btn btn-ghost" data-id="' + escHtml(q.id) + '" onclick="tutorForBookmark(this.dataset.id)">Ask tutor</button>' +
          '<button type="button" class="btn btn-ghost" data-id="' + escHtml(q.id) + '" onclick="removeBookmarkInModal(this.dataset.id)">Remove</button>' +
          '</div></div>'
        ).join('') + '</div>';
    }
    function removeBookmarkInModal(id) {
      toggleBookmark(id);
      renderBookmarksModal();
    }
    function clearAllBookmarks() {
      bookmarkedIds = [];
      saveBookmarks();
      updateBookmarkBadge();
      renderBookmarksModal();
    }
    function tutorForBookmark(id) {
      const q = ALL_QUESTIONS[id];
      if (!q) return;
      closeBookmarksModal();
      openTutor({ q, subjectLabel: q.subjectLabel, revealed: false });
    }
    function practiceBookmarked() {
      const qs = bookmarkedIds.map(id => ALL_QUESTIONS[id]).filter(Boolean);
      if (!qs.length) return;
      closeBookmarksModal();
      clearProgress();
      state = {
        mode: 'practice', scope: 'bookmarks',
        topicFocus: null, adaptive: null, adaptiveStart: null,
        questions: qs, current: 0,
        score: 0, answered: new Set(), correctSet: new Set(), userAnswers: {},
        flagged: new Set(), timeLeft: qs.length * (formatCfg.minutes || 1) * 60,
        deadline: 0, timerId: null, submitted: false, reason: '',
        practiceYear, warmup: false,
        minutesPerQuestion: Number(formatCfg.minutes) || 1,
        feedback: feedbackCfg,
        xpAtStart: gamify.xp
      };
      launchSession();
    }

    // ---------- Dialog / modal focus management ----------
    // Every modal lives in an overlay with role="dialog". This stack keeps
    // track of the topmost dialog, traps Tab inside it, marks any nested
    // background dialog inert, and returns focus to the trigger on close.
    const dialogStack = [];
    const DIALOG_CLOSERS = {
      submitModal: () => closeSubmitModal(),
      resetModal: () => closeResetModal(),
      tutorModal: () => closeTutor(),
      aiSettingsModal: () => closeAiSettingsModal(),
      badgesModal: () => closeBadgesModal(),
      themesModal: () => closeThemesModal(),
      bookmarksModal: () => closeBookmarksModal(),
      leaveExamModal: () => closeLeaveExamModal()
    };

    function dialogParts(id) {
      const overlay = document.getElementById(id);
      if (!overlay) return null;
      let dialog = null;
      try { dialog = overlay.querySelector('[role="dialog"]'); } catch (e) { /* keep overlay */ }
      return { overlay, dialog: dialog || overlay };
    }

    function focusDialogElement(el) {
      if (!el || typeof el.focus !== 'function') return;
      try { el.focus({ preventScroll: false }); } catch (e) {
        try { el.focus(); } catch (e2) { /* ignore */ }
      }
    }

    function getFocusable(container) {
      if (!container || typeof container.querySelectorAll !== 'function') return [];
      const selector = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), ' +
        'select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
      let nodes = [];
      try { nodes = Array.from(container.querySelectorAll(selector)); } catch (e) { return []; }
      return nodes.filter(el => {
        if (!el || el.disabled) return false;
        if (el.getAttribute && el.getAttribute('aria-hidden') === 'true') return false;
        // Controls inside a collapsed <details> stay in the DOM but cannot be
        // focused or reached with Tab; only its <summary> is interactive.
        const closedDetails = typeof el.closest === 'function' ? el.closest('details:not([open])') : null;
        if (closedDetails && !(el.tagName === 'SUMMARY' && el.parentElement === closedDetails)) return false;
        if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
          try {
            const style = window.getComputedStyle(el);
            if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;
          } catch (e) { /* ignore */ }
        }
        if (typeof el.checkVisibility === 'function') {
          try {
            if (!el.checkVisibility({ checkVisibilityCSS: true, contentVisibilityAuto: true })) return false;
          } catch (e) { /* ignore */ }
        }
        if (typeof el.getClientRects === 'function') {
          try { if (el.getClientRects().length === 0) return false; } catch (e) { /* ignore */ }
        }
        return true;
      });
    }

    function setDialogInert(overlay, inert) {
      if (!overlay) return;
      if (inert) {
        if (overlay.setAttribute) {
          overlay.setAttribute('inert', '');
          overlay.setAttribute('aria-hidden', 'true');
        }
      } else if (overlay.removeAttribute) {
        overlay.removeAttribute('inert');
        overlay.removeAttribute('aria-hidden');
      }
    }

    function syncDialogInert() {
      const top = dialogStack.length - 1;
      dialogStack.forEach((entry, index) => {
        setDialogInert(entry.overlay, index !== top);
      });
    }

    function openDialog(id, options) {
      const parts = dialogParts(id);
      if (!parts) return;
      const alreadyOpen = Boolean(parts.overlay.style && parts.overlay.style.display &&
        parts.overlay.style.display !== 'none');
      if (!alreadyOpen) {
        const active = document.activeElement;
        const trigger = active && active !== document.body && active !== document.documentElement ? active : null;
        dialogStack.push({ id, overlay: parts.overlay, dialog: parts.dialog, trigger });
      }
      if (parts.overlay.style) parts.overlay.style.display = 'flex';
      if (typeof parts.overlay.addEventListener === 'function' && !parts.overlay.__g12BackdropBound) {
        parts.overlay.__g12BackdropBound = true;
        parts.overlay.addEventListener('click', (event) => {
          if (!event || event.target !== parts.overlay) return;
          const top = dialogStack[dialogStack.length - 1];
          if (top && top.overlay === parts.overlay) closeTopDialog();
        });
      }
      syncDialogInert();
      let target = null;
      const initialFocus = options && options.initialFocus;
      if (initialFocus && typeof parts.overlay.querySelector === 'function') {
        try { target = parts.overlay.querySelector(initialFocus); } catch (e) { target = null; }
      }
      if (!target && typeof parts.dialog.querySelector === 'function') {
        try { target = parts.dialog.querySelector('[autofocus]'); } catch (e) { target = null; }
      }
      if (!target) {
        const focusables = getFocusable(parts.dialog);
        target = focusables[0] || parts.dialog;
      }
      focusDialogElement(target);
    }

    function closeDialog(id) {
      const parts = dialogParts(id);
      if (!parts) return;
      const index = dialogStack.findIndex(entry => entry.id === id);
      const entry = index >= 0 ? dialogStack[index] : null;
      const wasTop = index >= 0 && index === dialogStack.length - 1;
      if (index >= 0) dialogStack.splice(index, 1);
      if (parts.overlay.style) parts.overlay.style.display = 'none';
      setDialogInert(parts.overlay, false);
      syncDialogInert();
      if (entry && wasTop && entry.trigger && typeof entry.trigger.focus === 'function') {
        const active = document.activeElement;
        let shouldRestore = !active || active === document.body || active === document.documentElement;
        if (!shouldRestore && parts.overlay.contains) {
          try { shouldRestore = parts.overlay.contains(active); } catch (e) { /* ignore */ }
        }
        const connected = typeof entry.trigger.isConnected === 'boolean' ? entry.trigger.isConnected : true;
        if (shouldRestore && connected) focusDialogElement(entry.trigger);
      }
    }

    function closeTopDialog() {
      if (!dialogStack.length) return false;
      const top = dialogStack[dialogStack.length - 1];
      const close = DIALOG_CLOSERS[top.id];
      if (typeof close === 'function') close();
      else closeDialog(top.id);
      return true;
    }

    function closeAllDialogs() {
      while (dialogStack.length) closeTopDialog();
    }

    function trapDialogFocus(event) {
      if (!dialogStack.length) return;
      const top = dialogStack[dialogStack.length - 1];
      const focusables = getFocusable(top.dialog);
      if (!focusables.length) {
        event.preventDefault();
        focusDialogElement(top.dialog);
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      const inside = Boolean(active && active !== top.dialog &&
        top.dialog.contains && top.dialog.contains(active));
      if (event.shiftKey) {
        if (!inside || active === first) {
          event.preventDefault();
          focusDialogElement(last);
        }
      } else if (!inside || active === last) {
        event.preventDefault();
        focusDialogElement(first);
      }
    }

    // ---------- Downloadable Study Report (CSV) ----------
    async function exportStudyReportCsv() {
      const a = analytics();
      const csvCell = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
      const rows = [
        ['Ethiopian Grade 12 Entrance Exam — Study Report'],
        ['Generated At', new Date().toISOString()],
        ['Note', 'All figures are calculated solely from answers recorded in this browser.'],
        [],
        ['Summary Metric', 'Value'],
        ['Total Answers Recorded', a.totalAttempts],
        ['Correct Answers', a.totalCorrect],
        ['Unique Questions Covered', a.uniqueQuestions],
        ['Overall Accuracy (%)', a.overall],
        ['XP', gamify.xp],
        ['Current Streak (days)', gamify.streak],
        ['Longest Streak (days)', gamify.longest],
        ['Completed Exams', resultHistory.length],
        ['Saved Bookmarks', bookmarkedIds.filter(id => Boolean(ALL_QUESTIONS[id])).length],
        [],
        ['Subject', 'Accuracy (%)', 'Correct', 'Attempts', 'Wrong']
      ];
      a.subjects.forEach(s => rows.push([s.label, s.pct, s.correct, s.attempts, s.wrong]));
      rows.push([], ['Subject', 'Topic', 'Accuracy (%)', 'Correct', 'Attempts']);
      a.subjects.forEach(s => s.topics.forEach(t => rows.push([s.label, t.name, t.pct, t.correct, t.attempts])));
      rows.push([], ['Date', 'Mode', 'Scope', 'Year (E.C.)', 'Score', 'Total', 'Accuracy (%)']);
      resultHistory.forEach(r => rows.push([
        new Date(r.ts).toISOString().slice(0, 10),
        r.mode, r.scopeLabel || r.scope, r.practiceYear || FIRST_PRACTICE_YEAR, r.score, r.total, r.pct
      ]));
      const csv = rows.map(r => r.map(csvCell).join(',')).join('\r\n');
      const name = exportFileName('grade12-study-report', 'csv');
      try {
        const saved = await saveExportFile(name, csv, 'text/csv');
        const st = document.getElementById('recordStatus');
        if (st) st.textContent = 'Study report saved to ' + saved.location + '.';
        pdToast('📊', 'Study report ready', 'Saved to ' + saved.location + '.');
      } catch (e) {
        const st = document.getElementById('recordStatus');
        if (st) st.textContent = 'Export failed: ' + ((e && e.message) ? e.message : e);
        pdToast('⚠️', 'Export failed', (e && e.message) ? e.message : 'The file could not be written.');
      }
    }

    // ---------- Reset everything (shared devices, or a clean restart) ----------
    function openResetModal() {
      const a = analytics();
      const bits = [];
      if (a.totalAttempts) bits.push(a.totalAttempts + ' recorded answer' + (a.totalAttempts === 1 ? '' : 's'));
      if (gamify.xp) bits.push(gamify.xp + ' XP and ' + Object.keys(gamify.badges).length + ' badge(s)');
      if (resultHistory.length) bits.push(resultHistory.length + ' saved exam result' + (resultHistory.length === 1 ? '' : 's'));
      if (bookmarkedIds.length) bits.push(bookmarkedIds.length + ' bookmark' + (bookmarkedIds.length === 1 ? '' : 's'));
      if (getSavedProgress()) bits.push('one unfinished exam');
      document.getElementById('resetSummary').textContent =
        'This deletes ' + (bits.length ? bits.join(', ') : 'all saved progress') +
        ' from this device: your answers, bookmarks, tutor stats, XP, level, badges, streak, unlocked themes and saved exams. ' +
        'The question bank itself is not affected.';
      openDialog('resetModal');
    }
    function closeResetModal() { closeDialog('resetModal'); }
    function doResetAll() {
      closeResetModal();
      [HISTORY_KEY, SCORES_KEY, TREND_KEY, RESULTS_KEY, MODE_KEY, STREAM_KEY,
        CFG_KEY, FEEDBACK_KEY, PRACTICE_YEAR_KEY, GAMIFY_KEY, BOOKMARKS_KEY, SAVE_KEY,
        'g12_tutor_topic_stats_v1', 'g12_tutor_recorded_questions_v1'].forEach(k => safeRemove(k));
      examMode = 'practice';
      selectedStream = 'natural';
      practiceYear = FIRST_PRACTICE_YEAR;
      formatCfg = { perSubject: 10, minutes: 1 };
      feedbackCfg = 'mode';
      reviewFilter = 'all';
      topicMapFilter = 'all';
      topicMapQuery = '';
      history = {};
      bestScores = {};
      trend = [];
      resultHistory = [];
      bookmarkedIds = [];
      updateBookmarkBadge();
      gamify = Object.assign({}, GAMIFY_DEFAULT, {
        badges: {},
        announced: {},
        dayLog: {},
        unlockedThemes: ['navy'],
        activeTheme: 'navy'
      });
      applyActiveTheme();
      clearInterval(state.timerId);
      state = {
        mode: 'practice', scope: 'full', questions: [], current: 0,
        score: 0, answered: new Set(), correctSet: new Set(), userAnswers: {},
        flagged: new Set(), timeLeft: 0, deadline: 0, timerId: null,
        adaptive: null, adaptiveStart: null, submitted: false, reason: '',
        practiceYear: FIRST_PRACTICE_YEAR, warmup: false,
        minutesPerQuestion: 1, feedback: 'mode'
      };
      document.body.classList.remove('exam-active');
      document.getElementById('examScreen').style.display = 'none';
      document.getElementById('resultScreen').style.display = 'none';
      const homeEl = document.getElementById('homeScreen');
      homeEl.style.display = 'block';
      window.scrollTo(0, 0);
      wipeScreen(homeEl);
      renderHome();
      pdToast('🧹', 'Progress cleared', 'All saved progress on this device has been reset.');
    }
    function getSavedProgress() {
      const p = loadJSON(SAVE_KEY, null);
      if (!p || typeof p !== 'object' || !Array.isArray(p.questionIds) || !p.questionIds.length) return null;
      return p;
    }
    function progressTimeLeft(p) {
      const deadline = Number(p && p.deadline);
      if (Number.isFinite(deadline) && deadline > 0) {
        return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      }
      const left = Number(p && p.timeLeft);
      return Number.isFinite(left) && left > 0 ? left : 0;
    }
    function questionsFromIds(ids) {
      const questions = [];
      const indexMap = {};
      (Array.isArray(ids) ? ids : []).forEach((id, oldIndex) => {
        const q = ALL_QUESTIONS[id];
        if (!q) return;
        indexMap[oldIndex] = questions.length;
        questions.push(q);
      });
      return { questions, indexMap };
    }
    function cloneAdaptiveForRetry(ctx) {
      if (!ctx || typeof ctx !== 'object') return null;
      const clone = Object.assign({}, ctx);
      ['asked', 'reviewQueue', 'wrongThisSession', 'subjectPool'].forEach(k => {
        if (Array.isArray(ctx[k])) {
          clone[k] = ctx[k].map(item =>
            item && typeof item === 'object' ? Object.assign({}, item) : item);
        }
      });
      if (ctx.topicWeights && typeof ctx.topicWeights === 'object') {
        clone.topicWeights = Object.assign({}, ctx.topicWeights);
      }
      return clone;
    }
    function restoreSavedSession(p) {
      const { questions, indexMap } = questionsFromIds(p.questionIds);
      if (!questions.length) return null;
      const userAnswers = {};
      Object.keys(p.userAnswers || {}).forEach(rawIdx => {
        const newIdx = indexMap[Number(rawIdx)];
        const choice = Number(p.userAnswers[rawIdx]);
        if (newIdx === undefined || !questions[newIdx]) return;
        if (![0, 1, 2, 3].includes(choice)) return;
        userAnswers[newIdx] = choice;
      });
      const flagged = new Set();
      (Array.isArray(p.flagged) ? p.flagged : []).forEach(rawIdx => {
        const newIdx = indexMap[Number(rawIdx)];
        if (newIdx !== undefined && questions[newIdx]) flagged.add(newIdx);
      });
      const mappedCurrent = indexMap[Number(p.current)];
      const current = Number.isFinite(mappedCurrent)
        ? Math.max(0, Math.min(questions.length - 1, mappedCurrent)) : 0;
      const minutesRaw = Number(p.minutesPerQuestion);
      const minutesPerQuestion = [0.5, 1, 2].includes(minutesRaw)
        ? minutesRaw : (Number(formatCfg.minutes) || 1);
      const yearRaw = Number(p.practiceYear);
      const sessionYear = PRACTICE_YEARS.includes(yearRaw) ? yearRaw : practiceYear;
      const feedback = ['mode', 'immediate', 'deferred'].includes(p.feedback)
        ? p.feedback : feedbackCfg;
      const deadlineRaw = Number(p.deadline);
      const hasDeadline = Number.isFinite(deadlineRaw) && deadlineRaw > 0;
      const savedLeft = Number(p.timeLeft);
      const timeLeft = hasDeadline
        ? Math.max(0, Math.ceil((deadlineRaw - Date.now()) / 1000))
        : (p.timeLeft != null && Number.isFinite(savedLeft)
          ? Math.max(0, savedLeft)
          : questions.length * minutesPerQuestion * 60);
      const restored = {
        mode: MODES[p.mode] ? p.mode : 'practice',
        scope: typeof p.scope === 'string' && p.scope ? p.scope : 'full',
        topicFocus: p.topicFocus || null,
        adaptive: p.adaptive || null,
        adaptiveStart: p.adaptiveStart || null,
        questions, current,
        score: 0, answered: new Set(), correctSet: new Set(),
        userAnswers, flagged,
        timeLeft,
        deadline: hasDeadline ? deadlineRaw : 0,
        timerId: null, submitted: false, reason: '',
        practiceYear: sessionYear,
        warmup: Boolean(p.warmup),
        minutesPerQuestion,
        feedback
      };
      Object.keys(userAnswers).forEach(rawIdx => {
        const i = Number(rawIdx);
        restored.answered.add(i);
        if (userAnswers[i] === questions[i].answer) {
          restored.score++;
          restored.correctSet.add(i);
        }
      });
      return restored;
    }
    function describeProgress(p) {
      const prefix = MODES[p.mode] ? MODES[p.mode].label + ' \u2014 ' : '';
      const answered = Object.keys(p.userAnswers || {}).length;
      const total = (p.questionIds || []).length;
      const secs = progressTimeLeft(p);
      const mins = Math.floor(secs / 60);
      const timeText = Number(p.deadline) > 0 && secs <= 0
        ? 'time expired' : `${mins} min left`;
      const topic = p.topicFocus ? ` [${p.topicFocus}]` : '';
      return `${prefix}${scopeLabel(p.scope)}${topic} \u2014 question ${(p.current || 0) + 1} of ${total}, ${answered} answered, ${timeText}`;
    }
    function checkResumeBanner() {
      const p = getSavedProgress();
      const banner = document.getElementById('resumeBanner');
      if (p) {
        banner.style.display = 'flex';
        document.getElementById('resumeText').textContent =
          'You have an unfinished exam: ' + describeProgress(p);
      } else {
        banner.style.display = 'none';
      }
    }
    function resumeExam() {
      const p = getSavedProgress();
      if (!p) { checkResumeBanner(); return; }
      const restored = restoreSavedSession(p);
      if (!restored) { clearProgress(); checkResumeBanner(); return; }
      state = restored;
      // The clock kept running while the student was away. If the deadline has
      // passed, finalise the exact saved attempt as a timed-out exam rather
      // than silently handing back time.
      if (restored.deadline && restored.deadline <= Date.now()) {
        const homeEl = document.getElementById('homeScreen');
        if (homeEl) homeEl.style.display = 'none';
        finishExam('Time expired');
        return;
      }
      showExamScreen();
      startTimer();
      saveProgress();
    }
    function discardProgress() { clearProgress(); checkResumeBanner(); }

    // ===================== HOME SCREEN =====================
    // The app's own stream grouping for practice: core subjects, then either
    // Natural (Physics/Chem/Bio) or Social (Geography/History/Economics).
    // This grouping has NOT been verified against an official paper.
    const GROUPS = [
      { title: 'Core Subjects \u2014 All Candidates', keys: CORE_SUBJECTS },
      { title: 'Natural Science Stream', keys: ['physics', 'chemistry', 'biology'], stream: 'natural' },
      { title: 'Social Science Stream', keys: ['geography', 'history', 'economics'], stream: 'social' }
    ];

    // ===================== LEARNING ANALYTICS =====================
    // Every figure below is computed from answers actually recorded in this browser.
    // No illustrative or sample results are ever presented as a student's results.
    function analytics() {
      const perSubject = {};
      const perLevel = {};
      let totalCorrect = 0, totalAttempts = 0, uniqueQuestions = 0;
      Object.keys(history).forEach(id => {
        const h = history[id];
        const q = ALL_QUESTIONS[id];
        if (!q || !h || !h.attempts) return;
        uniqueQuestions++;
        const attempts = h.attempts;
        const correct = h.correct != null ? h.correct : (h.lastCorrect ? 1 : 0);
        const wrong = h.wrong != null ? h.wrong : Math.max(0, attempts - correct);
        totalCorrect += correct;
        totalAttempts += attempts;
        const s = perSubject[q.subjectKey] || (perSubject[q.subjectKey] = {
          key: q.subjectKey, label: q.subjectLabel, correct: 0, attempts: 0, wrong: 0,
          topics: {}, difficulties: {}
        });
        s.correct += correct; s.attempts += attempts; s.wrong += wrong;
        const t = s.topics[q.topic] || (s.topics[q.topic] = { name: q.topic, correct: 0, attempts: 0 });
        t.correct += correct; t.attempts += attempts;
        const d = s.difficulties[q.difficulty] || (s.difficulties[q.difficulty] = { name: q.difficulty, correct: 0, attempts: 0 });
        d.correct += correct; d.attempts += attempts;
        const lv = perLevel[q.difficulty] || (perLevel[q.difficulty] = { name: q.difficulty, correct: 0, attempts: 0 });
        lv.correct += correct; lv.attempts += attempts;
      });
      const pct = (c, a) => a ? Math.round(c / a * 100) : 0;
      const subjects = Object.values(perSubject).map(s => ({
        ...s, pct: pct(s.correct, s.attempts),
        topics: Object.values(s.topics).map(t => ({ ...t, pct: pct(t.correct, t.attempts) })).sort((a, b) => a.pct - b.pct || b.attempts - a.attempts),
        difficulties: Object.values(s.difficulties).map(d => ({ ...d, pct: pct(d.correct, d.attempts) }))
      })).sort((a, b) => a.pct - b.pct || b.attempts - a.attempts);
      const levels = LEVEL_ORDER.map(name => {
        const l = perLevel[name];
        return l ? { name, label: levelLabel(name), correct: l.correct, attempts: l.attempts, pct: pct(l.correct, l.attempts) } : null;
      }).filter(Boolean);
      return { overall: pct(totalCorrect, totalAttempts), totalCorrect, totalAttempts, uniqueQuestions, subjects, levels };
    }

    function buildRecommendation(a) {
      if (!a.totalAttempts) {
        return {
          text: 'Complete a practice set to get a study recommendation. It will be based only on the answers you record in this browser.',
          subjectKey: null, topic: null, mode: 'practice', button: null
        };
      }
      // Require a few answers before calling an area "weak", so one slip does not
      // drive the advice. If no subject has that many, use what is available.
      const eligible = a.subjects.filter(s => s.attempts >= 3);
      const pool = eligible.length ? eligible : a.subjects;
      const weak = pool[0];
      const topics = weak.topics.filter(t => t.attempts >= 2);
      const topic = topics[0] || null;
      const foundation = weak.difficulties.find(d => d.name === 'Foundation');
      const advanced = weak.difficulties.find(d => d.name === 'Advanced');
      let text = `Your weakest recorded area is ${weak.label} (${weak.pct}% from ${weak.attempts} answers`;
      if (topic) text += `, especially "${topic.name}" (${topic.pct}%)`;
      text += '). ';
      if (foundation && foundation.pct < 70) {
        text += `Start with ${weak.label} fundamentals \u2014 ${levelLabel(foundation.name)} questions are at ${foundation.pct}%. `;
      } else if (topic && topic.pct < 60) {
        text += `Drill that topic before moving on. `;
      }
      if (advanced && advanced.attempts >= 2 && advanced.pct < 50) {
        text += `${levelLabel(advanced.name)} questions are also weak (${advanced.pct}%), so build up from simpler problems first. `;
      }
      const wrongRate = weak.attempts ? Math.round(weak.wrong / weak.attempts * 100) : 0;
      // Many misses -> first repeat them; otherwise let the adaptive engine choose.
      const mode = wrongRate >= 40 ? 'revision' : 'adaptive';
      text += wrongRate >= 40
        ? `About ${wrongRate}% of your ${weak.label} answers were wrong, so revise those first, then take another ${weak.label} practice test.`
        : `Then take another ${weak.label} practice test to confirm the improvement.`;
      if (a.overall >= 80) {
        text = `Overall accuracy is ${a.overall}% \u2014 strong work. Keep it up with a full mock exam, and use this set to close the remaining gap: ${text}`;
      }
      return {
        text, subjectKey: weak.key, topic: topic ? topic.name : null, mode,
        button: `${MODES[mode].label} \u2014 ${weak.label}`
      };
    }

    function technicalStatusHtml() {
      const bank = typeof QUESTION_BANK !== 'undefined' ? QUESTION_BANK
        : { totalQuestions: 0, subjects: [], verifiedPastQuestions: 0, coverage: {} };
      const coverage = bank.coverage || {};
      const practiceOnly = Object.keys(coverage).filter(k => coverage[k].verifiedPast === 0);
      const gapLine = practiceOnly.length && !sourceWithheld()
        ? `<li>Coverage gap: ${practiceOnly.map(k => {
            const label = (typeof EXAM !== 'undefined' && EXAM[k]) ? EXAM[k].label : k;
            return `${escHtml(label)} has 0 sourced past-paper questions (${coverage[k].practice} original practice only)`;
          }).join('; ')}</li>`
        : '';
      return `<ul class="dash-topics">
    <li>Timer: absolute wall-clock deadline \u2014 switching tabs cannot add time</li>
    <li>Feedback: ${escHtml(feedbackCfg === 'mode' ? 'follows selected mode' : feedbackCfg)}</li>
    <li>Exam years: ${PRACTICE_YEARS.join(', ')} E.C., starting at 2018.${sourceWithheld() ? ' These are original practice sets.' : ' Past questions are sourced from published papers down to 2010 E.C.'}</li>
    <li>Question bank: central registry \u2014 ${bank.totalQuestions} original practice questions${bank.verifiedPastQuestions ? `, ${bank.verifiedPastQuestions} past questions from published papers (2010\u20132018 E.C.)` : ''}</li>
    <li>Practice option positions: balanced across A\u2013D in every subject</li>
    ${gapLine}
    <li>Records: ${storagePersistent ? 'persisted in this browser' : 'not surviving reloads here \u2014 export records to keep them'} \u00b7 ${resultHistory.length} saved exam result${resultHistory.length === 1 ? '' : 's'}</li>
  </ul>`;
    }

    // ===================== PROGRESS DASHBOARD + GAMIFICATION =====================
    // Every number on this dashboard is derived from the answers this browser has
    // actually recorded. Points, levels and badges are a way of reading real
    // progress -- they never stand in for it.
    const GAMIFY_KEY = 'ee_gamify_v1';
    const XP_CORRECT = 10, XP_ATTEMPT = 2, XP_MEDIUM_BONUS = 5, XP_HARD_BONUS = 10;
    const XP_EXAM = 30, XP_PERFECT = 50, XP_GOAL_BONUS = 40;
    const PASS_PERCENT = 60;

    const LEVELS = [
      { at: 0, title: 'Starter' },
      { at: 100, title: 'Learner' },
      { at: 250, title: 'Candidate' },
      { at: 500, title: 'Scholar' },
      { at: 900, title: 'Achiever' },
      { at: 1400, title: 'Specialist' },
      { at: 2000, title: 'Ace' },
      { at: 2800, title: 'Topper' },
      { at: 3800, title: 'Distinction' },
      { at: 5000, title: 'Legend' }
    ];

    const BADGES = [
      { id: 'first-step', icon: '🌱', name: 'First Step', desc: 'Answer your first question', test: c => c.answered >= 1 },
      { id: 'ten-correct', icon: '✨', name: 'Getting It', desc: '10 correct answers', test: c => c.correct >= 10 },
      { id: 'fifty-correct', icon: '💪', name: 'Half Century', desc: '50 correct answers', test: c => c.correct >= 50 },
      { id: 'century', icon: '💯', name: 'Century', desc: '100 correct answers', test: c => c.correct >= 100 },
      { id: 'streak-3', icon: '🔥', name: 'Warming Up', desc: '3-day study streak', test: c => c.streak >= 3 },
      { id: 'streak-7', icon: '⚡', name: 'Full Week', desc: '7-day study streak', test: c => c.streak >= 7 },
      { id: 'streak-30', icon: '🏆', name: 'Unstoppable', desc: '30-day study streak', test: c => c.longest >= 30 },
      { id: 'explorer', icon: '🧭', name: 'Explorer', desc: 'Practise all 10 subjects', test: c => c.subjects >= 10 },
      { id: 'bullseye', icon: '🎯', name: 'Bullseye', desc: 'Score 100% on a practice set', test: c => c.perfectExams >= 1 },
      { id: 'full-mock', icon: '📋', name: 'Exam Veteran', desc: 'Finish a full mock exam', test: c => c.fullExams >= 1 },
      { id: 'hard-mode', icon: '🧠', name: 'Deep Thinker', desc: '80%+ on Hard questions', test: c => c.hardAttempts >= 5 && c.hardPct >= 80 },
      { id: 'comeback', icon: '📈', name: 'Comeback Kid', desc: 'Improve by 15+ points between sessions', test: c => c.trendDelta >= 15 },
      { id: 'night-owl', icon: '🌙', name: 'Night Owl', desc: 'Study after 10pm', test: c => c.lateNight },
      { id: 'goal-5', icon: '🎖️', name: 'Goal Getter', desc: 'Hit your daily goal 5 times', test: c => c.goalDays >= 5 },
      { id: 'flawless', icon: '👑', name: 'Flawless', desc: 'Reach 80%+ overall accuracy', test: c => c.answered >= 20 && c.overall >= 80 }
    ];

    const GAMIFY_DEFAULT = {
      xp: 0, streak: 0, longest: 0, lastDay: null, goalPerDay: 20,
      badges: {}, announced: {}, dayLog: {},
      unlockedThemes: ['navy'], activeTheme: 'navy'
    };
    let gamify = Object.assign({}, GAMIFY_DEFAULT, loadJSON(GAMIFY_KEY, null) || {});
    let examXpCountFrame = null;
    // Copy the nested maps so the defaults can never be written through.
    gamify.badges = Object.assign({}, gamify.badges || {});
    gamify.announced = Object.assign({}, gamify.announced || {});
    gamify.dayLog = Object.assign({}, gamify.dayLog || {});
    gamify.unlockedThemes = Array.isArray(gamify.unlockedThemes) ? gamify.unlockedThemes.slice() : ['navy'];
    if (!gamify.unlockedThemes.includes('navy')) gamify.unlockedThemes.unshift('navy');
    gamify.activeTheme = gamify.activeTheme || 'navy';
    gamify.xp = Number(gamify.xp) || 0;
    gamify.streak = Number(gamify.streak) || 0;
    gamify.longest = Number(gamify.longest) || 0;
    gamify.goalPerDay = Number(gamify.goalPerDay) || 20;

    function saveGamify() { safeSet(GAMIFY_KEY, JSON.stringify(gamify)); }

    function dayKey(d) {
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    function todayKey() { return dayKey(new Date()); }

    function levelInfo(xp) {
      let i = 0;
      for (let k = 0; k < LEVELS.length; k++) if (xp >= LEVELS[k].at) i = k;
      const cur = LEVELS[i];
      const next = LEVELS[i + 1] || null;
      const span = next ? next.at - cur.at : 1;
      const done = next ? Math.max(0, Math.min(span, xp - cur.at)) : span;
      return {
        index: i, number: i + 1, title: cur.title, next: next,
        toNext: next ? Math.max(0, next.at - xp) : 0,
        progress: next ? Math.round(done / span * 100) : 100
      };
    }

    function awardXp(amount) {
      if (!amount) return null;
      const before = levelInfo(gamify.xp).number;
      gamify.xp += amount;
      const lv = levelInfo(gamify.xp);
      saveGamify();
      if (lv.number > before) {
        const quiet = !pdCelebrateOk;
        pdLevelFlash();
        if (pdCelebrateOk) {
          pdCelebrate(65);
          burstConfetti(40);
        }
        jumpEl(document.getElementById('examXpLevel'));
        const xpBar = document.getElementById('examXpBar');
        if (xpBar && !prefersReducedMotion()) {
          xpBar.classList.remove('level-up-pop');
          void xpBar.offsetWidth;
          xpBar.classList.add('level-up-pop');
          xpBar.addEventListener('animationend', () => xpBar.classList.remove('level-up-pop'), { once: true });
        }
        pdToast('🎉', 'Level up — Level ' + lv.number,
          lv.title + '. Next stop: Level ' + (lv.number + 1) + '.', quiet, 'level-up');
      }
      return lv;
    }

    // The XP badge is held back until the results screen, so the level and the
    // total are read there instead of while a question is on screen.
    function renderResultXp() {
      const fill = document.getElementById('resultXpFill');
      const count = document.getElementById('resultXpCount');
      const level = document.getElementById('resultXpLevel');
      const bar = document.getElementById('resultXpBar');
      const earned = document.getElementById('resultXpEarned');
      if (!fill || !count || !level || !bar) return;
      const lv = levelInfo(gamify.xp);
      count.textContent = gamify.xp.toLocaleString();
      level.textContent = 'Level ' + lv.number;
      fill.style.width = lv.progress + '%';
      bar.setAttribute('aria-valuenow', String(lv.progress));
      const gained = Math.max(0, gamify.xp - (state.xpAtStart || 0));
      if (earned) earned.textContent = gained ? `+${gained} XP this exam` : '';
    }

    // The count-up that used to play mid-exam now plays out on the result.
    function animateResultXp(previousXp) {
      const count = document.getElementById('resultXpCount');
      const target = gamify.xp;
      if (!count) return;
      if (prefersReducedMotion()) { count.textContent = target.toLocaleString(); return; }
      const started = performance.now();
      const duration = 650;
      function frame(now) {
        const progress = Math.min(1, (now - started) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        count.textContent = Math.round(previousXp + (target - previousXp) * eased).toLocaleString();
        if (progress < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }

    // ---------- Question navigator ----------
    // The navigator is folded away while a question is on screen. The student
    // opens it when they want the overview, and it stays open until closed.
    function toggleNavGrid() {
      const btn = document.getElementById('navGridToggle');
      const panel = document.getElementById('navGridPanel');
      if (!btn || !panel) return;
      const open = panel.hasAttribute('hidden');
      if (open) panel.removeAttribute('hidden');
      else panel.setAttribute('hidden', '');
      btn.setAttribute('aria-expanded', String(open));
      // The navigator sits below the question, so bring it into view when it opens.
      if (open && typeof panel.scrollIntoView === 'function') {
        panel.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
      }
    }

    function collapseNavGrid() {
      const btn = document.getElementById('navGridToggle');
      const panel = document.getElementById('navGridPanel');
      if (panel) panel.setAttribute('hidden', '');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }

    function animateExamXpReward(source, previousXp, amount) {
      if (amount <= 0) return;
      const count = document.getElementById('examXpCount');
      if (!count) return;
      const reduceMotion = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduceMotion) return;

      if (examXpCountFrame !== null) cancelAnimationFrame(examXpCountFrame);
      const targetXp = gamify.xp;
      const started = performance.now();
      const countDuration = 650;
      count.textContent = previousXp.toLocaleString();
      function countFrame(now) {
        const progress = Math.min(1, (now - started) / countDuration);
        const eased = 1 - Math.pow(1 - progress, 3);
        count.textContent = Math.round(previousXp + (targetXp - previousXp) * eased).toLocaleString();
        if (progress < 1) examXpCountFrame = requestAnimationFrame(countFrame);
        else examXpCountFrame = null;
      }
      examXpCountFrame = requestAnimationFrame(countFrame);

      if (!source) return;
      const bar = document.getElementById('examXpBar');
      if (!bar) return;
      const from = source.getBoundingClientRect();
      const to = bar.getBoundingClientRect();
      const fly = document.createElement('span');
      fly.className = 'xp-fly';
      fly.textContent = '+' + amount;
      fly.setAttribute('aria-hidden', 'true');
      fly.style.left = (from.left + from.width / 2) + 'px';
      fly.style.top = (from.top + from.height / 2) + 'px';
      fly.style.setProperty('--xp-dx', (to.left + to.width / 2 - from.left - from.width / 2) + 'px');
      fly.style.setProperty('--xp-dy', (to.top + to.height / 2 - from.top - from.height / 2) + 'px');
      document.body.appendChild(fly);
      requestAnimationFrame(() => requestAnimationFrame(() => fly.classList.add('is-flying')));
      setTimeout(() => fly.remove(), 760);
    }

    // A first-time answer is what earns points: +10 for a correct answer, +2 for
    // a genuine attempt, plus a bonus for the harder tiers. Re-picking the same
    // question is free, so nothing can be farmed by clicking.
    function pdRegisterAnswer(q, ok, firstAttempt) {
      if (!firstAttempt) return;
      const previousMode = pdCelebrateOk;
      pdCelebrateOk = ok; // a miss is noted, never celebrated
      try {
        pdRegisterActivity(ok);
        let xp = ok ? XP_CORRECT : XP_ATTEMPT;
        if (ok) {
          if (q.difficulty === 'Advanced') xp += XP_HARD_BONUS;
          else if (q.difficulty === 'Intermediate') xp += XP_MEDIUM_BONUS;
        }
        awardXp(xp);
        pdCheckDailyGoal();
        pdAnnounceBadges(pdEvaluateBadges(pdBadgeContext(analytics())), true);
      } finally {
        pdCelebrateOk = previousMode;
      }
    }

    // ---------- Daily activity, streak and goal ----------
    function pdRegisterActivity(ok) {
      const today = todayKey();
      const log = gamify.dayLog[today] || (gamify.dayLog[today] = { answered: 0, correct: 0 });
      log.answered += 1;
      if (ok) log.correct += 1;
      if (gamify.lastDay !== today) {
        const yesterday = dayKey(new Date(Date.now() - 86400000));
        gamify.streak = (gamify.lastDay === yesterday) ? gamify.streak + 1 : 1;
        gamify.longest = Math.max(gamify.longest, gamify.streak);
        gamify.lastDay = today;
        if (pdCelebrateOk && (gamify.streak === 3 || gamify.streak === 7 || gamify.streak === 14)) {
          pdCelebrate(55);
          pdToast('🔥', gamify.streak + '-day streak!', 'Great consistency — keep it going.', false, 'badge-unlock');
        }
      }
      const keys = Object.keys(gamify.dayLog).sort();
      while (keys.length > 90) delete gamify.dayLog[keys.shift()];
      saveGamify();
    }

    function pdCheckDailyGoal() {
      const log = gamify.dayLog[todayKey()];
      if (!log || log.answered < gamify.goalPerDay || log.bonus) return false;
      log.bonus = true;
      saveGamify();
      awardXp(XP_GOAL_BONUS);
      pdToast('🎯', 'Daily goal complete', log.answered + ' questions today — +' + XP_GOAL_BONUS + ' XP.',
        !pdCelebrateOk);
      return true;
    }

    function pdSetGoal(value) {
      gamify.goalPerDay = Number(value) || 20;
      saveGamify();
      renderDashboard();
    }

    // ---------- Badges ----------
    function pdBadgeContext(a) {
      const ctx = {
        answered: a.totalAttempts,
        correct: a.totalCorrect,
        streak: gamify.streak,
        longest: gamify.longest,
        subjects: a.subjects.length,
        overall: a.overall,
        perfectExams: resultHistory.filter(r => r.pct >= 100).length,
        fullExams: resultHistory.filter(r => r.scope === 'full').length,
        goalDays: Object.values(gamify.dayLog).filter(d => (d.answered || 0) >= gamify.goalPerDay).length,
        trendDelta: trend.length >= 2 ? trend[trend.length - 1].overall - trend[0].overall : 0,
        lateNight: false,
        hardPct: 0,
        hardAttempts: 0
      };
      const hard = a.levels.find(l => l.name === 'Advanced');
      if (hard) { ctx.hardPct = hard.pct; ctx.hardAttempts = hard.attempts; }
      Object.keys(history).forEach(id => {
        const h = history[id];
        if (!h || !h.lastAt) return;
        const hr = new Date(h.lastAt).getHours();
        if (hr >= 22 || hr < 5) ctx.lateNight = true;
      });
      return ctx;
    }

    function pdEvaluateBadges(ctx) {
      const fresh = [];
      BADGES.forEach(b => {
        let earned = false;
        try { earned = !!b.test(ctx); } catch (e) { earned = false; }
        if (earned && !gamify.badges[b.id]) { gamify.badges[b.id] = Date.now(); fresh.push(b); }
      });
      return fresh;
    }

    // A badge is celebrated exactly once. The dashboard adopts progress that
    // already exists quietly, so an upgraded account is not hit by a burst of
    // toasts, but anything earned while studying is announced.
    function pdAnnounceBadges(fresh, announce) {
      if (!fresh.length) return;
      if (!announce) {
        fresh.forEach(b => { gamify.announced[b.id] = gamify.badges[b.id]; });
        saveGamify();
        return;
      }
      const toAnnounce = fresh.filter(b => !gamify.announced[b.id]);
      if (!toAnnounce.length) { saveGamify(); return; }
      toAnnounce.forEach(b => { gamify.announced[b.id] = Date.now(); });
      saveGamify();
      const quiet = !pdCelebrateOk;
      if (pdCelebrateOk) pdCelebrate(50);
      toAnnounce.forEach(b => pdToast(b.icon, 'Badge unlocked', b.name + ' — ' + b.desc, quiet, 'badge-unlock'));
    }

    // Wrong answers earn credit and a quiet note; confetti is reserved for results.
    let pdCelebrateOk = true;

    // ---------- Toast + confetti ----------
    function pdLevelFlash() {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const flash = document.createElement('div');
      flash.className = 'pd-level-flash';
      flash.setAttribute('aria-hidden', 'true');
      document.body.appendChild(flash);
      setTimeout(() => { if (flash.parentNode) flash.parentNode.removeChild(flash); }, 800);
    }

    function pdToast(icon, title, body, quiet, type) {
      let layer = document.querySelector('.pd-toast-layer');
      if (!layer) {
        layer = document.createElement('div');
        layer.className = 'pd-toast-layer';
        document.body.appendChild(layer);
      }
      const el = document.createElement('div');
      el.className = 'pd-toast' + (quiet ? ' quiet' : '') + (type ? ' ' + type : '');
      el.innerHTML = '<span class="pd-toast-ico">' + icon + '</span><div><b>' +
        escHtml(title) + '</b><span>' + escHtml(body) + '</span></div>';
      layer.appendChild(el);
      setTimeout(() => {
        el.classList.add('out');
        setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 450);
      }, 4200);
    }

    function pdCelebrate(count) {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const colors = ['#ffd88a', '#2a9d8f', '#ffb347', '#ffffff', '#7ec8e3'];
      const layer = document.createElement('div');
      layer.className = 'pd-confetti';
      const total = count || 40;
      for (let i = 0; i < total; i++) {
        const p = document.createElement('i');
        p.style.left = (Math.random() * 100).toFixed(2) + 'vw';
        p.style.background = colors[i % colors.length];
        p.style.animationDuration = (1.5 + Math.random() * 1.4).toFixed(2) + 's';
        p.style.animationDelay = (Math.random() * 0.5).toFixed(2) + 's';
        p.style.opacity = (0.6 + Math.random() * 0.4).toFixed(2);
        layer.appendChild(p);
      }
      document.body.appendChild(layer);
      setTimeout(() => { if (layer.parentNode) layer.parentNode.removeChild(layer); }, 3400);
    }

    // ---------- Chart helpers ----------
    function pdRingSvg(pct, opts) {
      opts = opts || {};
      const size = opts.size || 96;
      const stroke = opts.stroke || 9;
      const r = (size - stroke) / 2;
      const c = 2 * Math.PI * r;
      const p = Math.max(0, Math.min(100, Number(pct) || 0));
      const offset = c * (1 - p / 100);
      const label = opts.label != null ? String(opts.label) : Math.round(p) + '%';
      const sub = opts.sub || '';
      const centre = opts.bare ? '' :
        '<div class="pd-ring-label"><b>' + escHtml(label) + '</b>' +
        (sub ? '<small>' + escHtml(sub) + '</small>' : '') + '</div>';
      return '<div class="pd-ring-wrap" style="width:' + size + 'px;height:' + size + 'px">' +
        '<svg class="pd-ring" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" ' +
        'role="img" aria-label="' + escHtml((opts.aria || label + ' ' + sub).trim()) + '">' +
        '<circle class="pd-ring-track" cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + r + '" ' +
        'stroke-width="' + stroke + '"></circle>' +
        '<circle class="pd-ring-fill" cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + r + '" ' +
        'stroke-width="' + stroke + '" stroke="' + (opts.color || '#2a9d8f') + '" ' +
        'stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + c.toFixed(2) + '" ' +
        'data-off="' + offset.toFixed(2) + '"></circle>' +
        '</svg>' + centre + '</div>';
    }

    function pdTrendChart(points) {
      if (!points.length) {
        return '<p class="pd-chart-empty">Finish a practice set and your accuracy line appears here — ' +
          'every session you complete adds another point to the chart.</p>';
      }
      const W = 640, H = 210, L = 36, R = 14, T = 14, B = 30;
      const data = points.slice(-12);
      const innerW = W - L - R, innerH = H - T - B;
      const x = i => data.length === 1 ? L + innerW / 2 : L + (i / (data.length - 1)) * innerW;
      const y = v => T + innerH - (Math.max(0, Math.min(100, v)) / 100) * innerH;
      const pts = data.map((d, i) => [x(i), y(d.overall)]);
      const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
      const base = (T + innerH).toFixed(1);
      const area = line + ' L ' + pts[pts.length - 1][0].toFixed(1) + ' ' + base +
        ' L ' + pts[0][0].toFixed(1) + ' ' + base + ' Z';
      const grid = [0, 25, 50, 75, 100].map(v =>
        '<line class="pd-chart-grid" x1="' + L + '" y1="' + y(v).toFixed(1) + '" x2="' + (W - R) + '" y2="' + y(v).toFixed(1) + '"></line>' +
        '<text class="pd-chart-axis" x="' + (L - 7) + '" y="' + (y(v) + 3.5).toFixed(1) + '" text-anchor="end">' + v + '</text>'
      ).join('');
      const dots = pts.map((p, i) => {
        const cls = i === pts.length - 1 ? 'pd-chart-dot last' : 'pd-chart-dot';
        const when = new Date(data[i].ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        return '<circle class="' + cls + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4.5">' +
          '<title>' + escHtml(when + ' — ' + data[i].overall + '% accuracy') + '</title></circle>';
      }).join('');
      const first = data[0], last = data[data.length - 1];
      const delta = last.overall - first.overall;
      const note = data.length > 1
        ? 'Across ' + data.length + ' session' + (data.length === 1 ? '' : 's') + ' your accuracy moved from <b>' +
        first.overall + '%</b> to <b>' + last.overall + '%</b> (' + (delta >= 0 ? '+' : '') + delta + ' points).'
        : 'Your first session is logged at <b>' + first.overall + '%</b>. Take another set to see the trend line move.';
      return '<svg class="pd-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" ' +
        'aria-label="Accuracy trend across ' + data.length + ' sessions">' +
        '<defs><linearGradient id="pdGrad" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#6366F1" stop-opacity=".34"></stop>' +
        '<stop offset="100%" stop-color="#6366F1" stop-opacity="0"></stop>' +
        '</linearGradient></defs>' + grid +
        '<path class="pd-chart-area" d="' + area + '"></path>' +
        '<path class="pd-chart-line" d="' + line + '" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" ' +
        'style="animation:pdDraw 1.3s cubic-bezier(.3,.7,.3,1) forwards"></path>' +
        dots + '</svg>' +
        '<p class="pd-note" style="margin-top:10px;">' + note + '</p>';
    }

    function pdAllTopics(subjectKey) {
      const names = [];
      const push = q => {
        const t = (q && q.topic) || 'General';
        if (names.indexOf(t) === -1) names.push(t);
      };
      const sub = EXAM[subjectKey];
      if (sub && sub.questions) sub.questions.forEach(push);
      (VERIFIED_PAST[subjectKey] || []).forEach(push);
      return names;
    }

    // ---------- Dashboard sections ----------
    function pdEmptyHtml() {
      const storageOk = pdStorageCheck();
      return '<div class="pd-empty">' +
        '<div class="pd-empty-emoji" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg></div>' +
        '<h3>Your study dashboard is ready</h3>' +
        '<p>Answer your first question and this page becomes a live tracker: accuracy, study ' +
        'streak, badges, a colour-coded map of every topic in every subject, and a next step ' +
        'chosen from the questions you actually got wrong.</p>' +
        '<div class="pd-empty-btns">' +
        '<button class="btn pd-btn-light" onclick="pdScrollToStream()">Choose a subject and start</button>' +
        '<button class="btn pd-btn-outline" onclick="pdQuickStart()">Quick start — Mathematics</button>' +
        '</div>' +
        '<div class="pd-storage ' + (storageOk ? 'ok' : 'bad') + '" ' +
        'style="margin:12px auto 0;max-width:480px;padding:6px 12px;border-radius:6px;font-size:.74rem;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:rgba(255,255,255,.78);">' +
        (storageOk
          ? '✓ Saving works on this device — your XP, streak and progress will be kept here.'
          : '⚠ Saving is blocked on this device (private browsing?). Export your records before you close the app.') +
        '</div>' +
        '<div class="pd-preview">' +
        '<div class="pd-preview-card"><span class="pd-lock" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg></span><div><b>Badges</b>' +
        '<span>' + BADGES.length + ' milestones for streaks &amp; accuracy.</span></div></div>' +
        '<div class="pd-preview-card"><span class="pd-lock" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg></span><div><b>Study streak</b>' +
        '<span>Daily practice keeps your streak alive.</span></div></div>' +
        '<div class="pd-preview-card"><span class="pd-lock" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg></span><div><b>Progress trend</b>' +
        '<span>Accuracy chart after every session.</span></div></div>' +
        '<div class="pd-preview-card"><span class="pd-lock" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg></span><div><b>Topic map</b>' +
        '<span>Colour-coded strength across all topics.</span></div></div>' +
        '</div></div>';
    }

    function pdSubjectBars(a) {
      if (!a.subjects.length) return '<p class="pd-note">Subject bars appear once you answer your first question.</p>';
      return a.subjects.map(s => {
        const cls = s.pct >= 80 ? 'good' : (s.pct >= 60 ? 'mid' : 'low');
        const tag = s.pct >= 80 ? 'Strong' : (s.pct >= 60 ? 'Fair' : 'Needs work');
        return '<div class="pd-bar-row">' +
          '<div class="pd-bar-head"><b>' + escHtml(s.label) + '</b>' +
          '<small>' + s.pct + '% · ' + s.attempts + ' answers · <span class="pd-tag ' + cls + '">' + tag + '</span> ' +
          '<button type="button" class="pd-mini-btn" data-subject="' + escHtml(s.key) + '" onclick="startExam(this.dataset.subject,{mode:examMode})">Practice</button></small></div>' +
          '<div class="pd-bar"><i class="' + cls + '" data-w="' + s.pct + '%"></i></div></div>';
      }).join('');
    }

    // The weakest topics across every subject practised so far.
    function pdWeakTopics(a) {
      const all = [];
      a.subjects.forEach(s => s.topics.forEach(t =>
        all.push({ subject: s.label, name: t.name, pct: t.pct, attempts: t.attempts })));
      if (!all.length) return '<p class="pd-note">Your weakest topics appear as you answer questions.</p>';
      const weak = all.slice().sort((x, y) => x.pct - y.pct || y.attempts - x.attempts).slice(0, 12);
      return '<div class="pd-heat">' + weak.map(t => {
        const lv = t.pct >= 85 ? 4 : t.pct >= 70 ? 3 : t.pct >= 50 ? 2 : 1;
        return '<button type="button" class="pd-heat-cell pd-heat-btn lv' + lv + '" data-topic="' + escHtml(t.name) + '" ' +
          'onclick="startExam(&quot;full&quot;,{mode:&quot;practice&quot;,topic:this.dataset.topic})" title="Click to practice this topic">' +
          '<b>' + escHtml(t.name) + '</b><small>' +
          escHtml(t.subject + ' · ' + t.pct + '% · Drill →') + '</small></button>';
      }).join('') + '</div>';
    }

    // Every topic in the bank for every subject, coloured by strength.
    function setTopicMapFilter(f) {
      topicMapFilter = f;
      renderTopicMapPanel();
    }
    function setTopicMapQuery(q) {
      topicMapQuery = String(q || '').trim().toLowerCase();
      renderTopicMapPanel();
    }
    function renderTopicMapPanel() {
      const host = document.getElementById('pdTopicMapInner');
      if (host) host.innerHTML = pdTopicMap(analytics());
      document.querySelectorAll('.tm-filter-chip').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.filter === topicMapFilter);
      });
    }
    function pdInsightsStripHtml(a) {
      const today = new Date();
      let weekAns = 0, weekCorrect = 0, activeDays = 0;
      for (let i = 0; i < 7; i++) {
        const dt = new Date(today.getTime() - i * 86400000);
        const log = gamify.dayLog[dayKey(dt)];
        if (log && log.answered > 0) {
          activeDays++;
          weekAns += log.answered;
          weekCorrect += log.correct || 0;
        }
      }
      const weekAcc = weekAns ? Math.round(weekCorrect / weekAns * 100) : null;
      const totalSubjects = Object.keys(EXAM).length;
      const coveragePct = Math.round((a.subjects.length / totalSubjects) * 100);
      const hard = a.levels.find(l => l.name === 'Advanced');
      const readyOk = a.totalAttempts >= 10;
      // Readiness is explicitly an estimate combining recorded accuracy, subject breadth, and hard-tier signal.
      const readinessEst = readyOk
        ? Math.min(100, Math.round(a.overall * 0.65 + coveragePct * 0.25 + (hard ? hard.pct : a.overall) * 0.10))
        : null;
      const weeklyGoal = gamify.goalPerDay * 7;
      const weeklyPct = Math.min(100, Math.round(weekAns / weeklyGoal * 100));
      return '<div class="pd-insights-strip">' +
        '<div class="pd-insight-card">' +
          '<div class="pd-insight-kicker">Last 7 days (measured)</div>' +
          '<div class="pd-insight-value">' + weekAns + ' <small>/ ' + weeklyGoal + ' Qs</small></div>' +
          '<div class="pd-bar"><i class="good" data-w="' + weeklyPct + '%" style="width:' + weeklyPct + '%"></i></div>' +
          '<div class="pd-insight-meta">' + activeDays + ' of 7 active days' + (weekAcc !== null ? ' &middot; ' + weekAcc + '% accuracy' : '') + '</div>' +
        '</div>' +
        '<div class="pd-insight-card">' +
          '<div class="pd-insight-kicker">Exam readiness (estimate)</div>' +
          '<div class="pd-insight-value">' + (readinessEst !== null ? readinessEst + '%' : 'Need 10+ Qs') + '</div>' +
          '<div class="pd-bar"><i class="' + (readinessEst >= 75 ? 'good' : readinessEst >= 55 ? 'mid' : 'low') + '" style="width:' + (readinessEst || 0) + '%"></i></div>' +
          '<div class="pd-insight-meta">' + (readyOk
            ? 'Estimate from accuracy (' + a.overall + '%), subject breadth (' + a.subjects.length + '/' + totalSubjects + '), and hard-tier score.'
            : 'Answer ' + (10 - a.totalAttempts) + ' more question(s) to unlock this estimate.') + '</div>' +
        '</div>' +
        '<div class="pd-insight-card">' +
          '<div class="pd-insight-kicker">Saved for review</div>' +
          '<div class="pd-insight-value">' + bookmarkedIds.filter(id => Boolean(ALL_QUESTIONS[id])).length + ' <small>bookmarked</small></div>' +
          '<div class="pd-insight-actions">' +
            '<button type="button" class="pd-mini-btn" onclick="openBookmarksModal()">Open bookmarks</button>' +
            '<button type="button" class="pd-mini-btn" onclick="exportRecords()">Export records</button>' +
            '<button type="button" class="pd-mini-btn" onclick="exportStudyReportCsv()">Download CSV report</button>' +
          '</div>' +
          '<div class="pd-insight-meta">' + incorrectIds().length + ' missed question(s) queued in Revision.</div>' +
        '</div>' +
      '</div>';
    }
    function pdTopicMap(a) {
      const perf = {};
      a.subjects.forEach(s => {
        perf[s.key] = perf[s.key] || {};
        s.topics.forEach(t => { perf[s.key][t.name] = t; });
      });
      const sections = Object.keys(EXAM).map(key => {
        const label = EXAM[key].label;
        const done = perf[key] || {};
        const filtered = pdAllTopics(key).filter(n => {
          const t = done[n];
          const pct = t ? t.pct : 0;
          if (topicMapQuery && !n.toLowerCase().includes(topicMapQuery) && !label.toLowerCase().includes(topicMapQuery)) return false;
          if (topicMapFilter === 'weak') return Boolean(t && pct < 60);
          if (topicMapFilter === 'fair') return Boolean(t && pct >= 60 && pct < 80);
          if (topicMapFilter === 'mastered') return Boolean(t && pct >= 80);
          if (topicMapFilter === 'new') return !t;
          return true;
        });
        if (!filtered.length) return '';
        const cells = filtered.map(n => {
          const t = done[n];
          const pct = t ? t.pct : 0;
          const lv = !t ? 0 : (pct >= 85 ? 4 : pct >= 70 ? 3 : pct >= 50 ? 2 : 1);
          const note = !t ? 'Not started · Click to start' : pct + '% · ' + t.attempts + ' answered';
          return '<button type="button" class="pd-heat-cell pd-heat-btn lv' + lv + '" data-subject="' + escHtml(key) + '" data-topic="' + escHtml(n) + '" ' +
            'onclick="startExam(this.dataset.subject,{mode:&quot;practice&quot;,topic:this.dataset.topic})"><b>' + escHtml(n) + '</b><small>' + escHtml(note) + '</small></button>';
        }).join('');
        return '<div class="pd-heat-sub">' + escHtml(label) + '</div><div class="pd-heat">' + cells + '</div>';
      }).filter(Boolean).join('');
      return sections || '<p class="pd-note" style="margin-top:8px;">No topics match this filter.</p>';
    }

    function pdDifficultyBars(a) {
      if (!a.levels.length) return '<p class="pd-note">Difficulty bars appear once you answer your first question.</p>';
      return a.levels.map(l => {
        const cls = l.pct >= 80 ? 'good' : (l.pct >= 60 ? 'mid' : 'low');
        return '<div class="pd-bar-row">' +
          '<div class="pd-bar-head"><b>' + escHtml(l.label) + '</b>' +
          '<small>' + l.pct + '% · ' + l.attempts + ' answers</small></div>' +
          '<div class="pd-bar"><i class="' + cls + '" data-w="' + l.pct + '%"></i></div></div>';
      }).join('') + '<p class="pd-note">Past-paper difficulty labels are estimates; original practice labels are authored.</p>';
    }

    function pdBadgeProgressInfo(b, ctx) {
      switch (b.id) {
        case 'first-step': return { text: Math.min(ctx.answered, 1) + ' / 1 answered', pct: Math.min(100, ctx.answered * 100) };
        case 'ten-correct': return { text: Math.min(ctx.correct, 10) + ' / 10 correct', pct: Math.min(100, ctx.correct * 10) };
        case 'fifty-correct': return { text: Math.min(ctx.correct, 50) + ' / 50 correct', pct: Math.min(100, ctx.correct * 2) };
        case 'century': return { text: Math.min(ctx.correct, 100) + ' / 100 correct', pct: Math.min(100, ctx.correct) };
        case 'streak-3': return { text: Math.min(ctx.streak, 3) + ' / 3 days', pct: Math.min(100, Math.round(ctx.streak / 3 * 100)) };
        case 'streak-7': return { text: Math.min(ctx.streak, 7) + ' / 7 days', pct: Math.min(100, Math.round(ctx.streak / 7 * 100)) };
        case 'streak-30': return { text: Math.min(ctx.longest, 30) + ' / 30 days', pct: Math.min(100, Math.round(ctx.longest / 30 * 100)) };
        case 'explorer': return { text: Math.min(ctx.subjects, 10) + ' / 10 subjects', pct: Math.min(100, ctx.subjects * 10) };
        case 'bullseye': return { text: ctx.perfectExams + ' / 1 perfect set', pct: ctx.perfectExams >= 1 ? 100 : 0 };
        case 'full-mock': return { text: ctx.fullExams + ' / 1 full mock', pct: ctx.fullExams >= 1 ? 100 : 0 };
        case 'hard-mode': return { text: ctx.hardAttempts + ' / 5 hard (' + ctx.hardPct + '%)', pct: Math.min(100, Math.round(Math.min(ctx.hardAttempts, 5) / 5 * 100)) };
        case 'goal-5': return { text: Math.min(ctx.goalDays, 5) + ' / 5 goal days', pct: Math.min(100, ctx.goalDays * 20) };
        case 'flawless': return { text: Math.min(ctx.answered, 20) + ' / 20 (' + ctx.overall + '%)', pct: Math.min(100, Math.round(Math.min(ctx.answered, 20) / 20 * 100)) };
        default: return { text: 'Locked', pct: 0 };
      }
    }

    function pdBadgesHtml(a) {
      const ctx = pdBadgeContext(a || analytics());
      const earned = BADGES.filter(b => gamify.badges[b.id]);
      const cards = BADGES.map(b => {
        const at = gamify.badges[b.id];
        const prog = at ? null : pdBadgeProgressInfo(b, ctx);
        return '<div class="pd-badge ' + (at ? 'earned' : 'locked') + '">' +
          '<span class="pd-badge-ico">' + b.icon + '</span>' +
          '<div class="pd-badge-name">' + escHtml(b.name) + '</div>' +
          '<div class="pd-badge-desc">' + escHtml(b.desc) + '</div>' +
          (at ? '<div class="pd-badge-date">Unlocked ' + new Date(at).toLocaleDateString() + '</div>'
            : '<div class="pd-badge-prog">' + escHtml(prog.text) + '</div>' +
            '<div class="pd-badge-bar"><i style="width:' + prog.pct + '%"></i></div>') +
          '</div>';
      }).join('');
      return '<div class="pd-badges">' + cards + '</div>' +
        '<div class="pd-badge-cta"><button onclick="closeBadgesModal();var el=document.getElementById(\'pdAction\');if(el)el.scrollIntoView({behavior:\'smooth\'});">' +
        earned.length + ' of ' + BADGES.length + ' unlocked — see what to do next</button></div>';
    }

    function openBadgesModal() {
      document.getElementById('badgesModalBody').innerHTML = pdBadgesHtml(analytics());
      openDialog('badgesModal');
    }
    function closeBadgesModal() {
      closeDialog('badgesModal');
    }

    const THEMES = [
      { id: 'navy', name: 'Classic Navy', cost: 0, swatch: 'linear-gradient(135deg,#1b4965,#f4a261)' },
      { id: 'ethiopia', name: 'Ethiopian Pride', cost: 100, swatch: 'linear-gradient(90deg,#078930 33%,#fcdd09 33%,#fcdd09 66%,#da121a 66%)' },
      { id: 'sunset', name: 'Addis Sunset', cost: 200, swatch: 'linear-gradient(135deg,#b5446e,#ff9f1c)' },
      { id: 'forest', name: 'Highland Forest', cost: 300, swatch: 'linear-gradient(135deg,#1b4332,#52b788)' }
    ];

    function applyActiveTheme() {
      THEMES.forEach(t => document.body.classList.remove('theme-' + t.id));
      if (gamify.activeTheme && gamify.activeTheme !== 'navy') {
        document.body.classList.add('theme-' + gamify.activeTheme);
      }
    }

    function renderThemesModal() {
      document.getElementById('themesXpNote').textContent =
        'Your balance: ' + gamify.xp.toLocaleString() + ' XP. Unlock and equip color themes below.';
      document.getElementById('themesModalGrid').innerHTML = THEMES.map(t => {
        const owned = gamify.unlockedThemes.includes(t.id);
        const active = gamify.activeTheme === t.id;
        const label = active ? 'Equipped' : (owned ? 'Owned — Click to equip' : 'Unlock for ' + t.cost + ' XP');
        return '<button type="button" class="theme-card ' + (active ? 'active' : '') + '" onclick="unlockOrSelectTheme(\'' + t.id + '\')">' +
          '<div class="theme-swatch" style="background:' + t.swatch + '"></div>' +
          '<b>' + escHtml(t.name) + '</b>' +
          '<div class="theme-card-note">' + escHtml(label) + '</div>' +
          '</button>';
      }).join('');
    }

    function openThemesModal() {
      renderThemesModal();
      openDialog('themesModal');
    }
    function closeThemesModal() {
      closeDialog('themesModal');
    }

    function unlockOrSelectTheme(id) {
      const t = THEMES.find(x => x.id === id);
      if (!t) return;
      if (!gamify.unlockedThemes.includes(id)) {
        if (gamify.xp < t.cost) {
          pdToast('🔒', 'Need more XP', 'You need ' + (t.cost - gamify.xp) + ' more XP to unlock ' + t.name + '.', false);
          return;
        }
        gamify.xp -= t.cost;
        gamify.unlockedThemes.push(id);
        pdToast('🎨', 'Theme unlocked!', t.name + ' is now equipped.', false, 'badge-unlock');
        if (pdCelebrateOk) pdCelebrate(45);
      }
      gamify.activeTheme = id;
      saveGamify();
      applyActiveTheme();
      renderThemesModal();
      renderHome();
    }

    function pdStreakHeatmapHtml() {
      const today = new Date();
      const cols = [];
      for (let w = 11; w >= 0; w--) {
        const cells = [];
        for (let d = 6; d >= 0; d--) {
          const dt = new Date(today.getTime() - (w * 7 + d) * 86400000);
          const k = dayKey(dt);
          const cnt = (gamify.dayLog[k] && gamify.dayLog[k].answered) || 0;
          const cls = cnt >= 15 ? 'l3' : (cnt >= 5 ? 'l2' : (cnt >= 1 ? 'l1' : ''));
          cells.push('<span class="pd-cal-cell ' + cls + '" title="' + k + ': ' + cnt + ' question(s)"></span>');
        }
        cols.push('<div class="pd-cal-col">' + cells.join('') + '</div>');
      }
      return '<div class="pd-cal-wrap">' +
        '<div class="pd-cal-grid">' + cols.join('') + '</div>' +
        '<div class="pd-cal-legend"><span>Less</span>' +
        '<i class="pd-cal-cell"></i><i class="pd-cal-cell l1"></i><i class="pd-cal-cell l2"></i><i class="pd-cal-cell l3"></i>' +
        '<span>More (last 12 weeks)</span></div></div>';
    }

    function startWarmup() {
      examMode = 'practice';
      safeSet(MODE_KEY, 'practice');
      startExam('full', { mode: 'practice', limit: 5, warmup: true });
    }

    function pdNextActionHtml(a, rec) {
      const wrong = incorrectIds().length;
      const todayLog = gamify.dayLog[todayKey()] || { answered: 0 };
      const remaining = Math.max(0, gamify.goalPerDay - todayLog.answered);
      let headline = 'Keep the momentum';
      if (remaining > 0) {
        headline = remaining + ' question' + (remaining === 1 ? '' : 's') + ' from today’s goal';
      } else if (wrong > 0) {
        headline = wrong + ' question' + (wrong === 1 ? '' : 's') + ' still want another look';
      }
      const buttons = [];
      if (rec.subjectKey) {
        buttons.push('<button class="btn pd-btn-light btn-3d" id="pdRecBtn">' + escHtml(rec.button) + '</button>');
      }
      if (wrong > 0) {
        buttons.push('<button class="btn pd-btn-outline btn-3d" id="pdReviseBtn">Revise ' + wrong + ' incorrect</button>');
      }
      buttons.push('<button class="btn pd-btn-outline btn-3d" id="pdWarmupBtn">⚡ 5-Question Warm-Up</button>');
      buttons.push('<button class="btn pd-btn-outline btn-3d" id="pdAdaptiveBtn">Adaptive practice</button>');
      return '<div class="pd-action" id="pdAction">' +
        '<div class="pd-action-ico">🎯</div>' +
        '<div class="pd-action-body"><h3>' + escHtml(headline) + '</h3><p>' + escHtml(rec.text) + '</p></div>' +
        '<div class="pd-action-btns">' + buttons.join('') + '</div></div>';
    }

    function pdHeroHtml(a, lv, todayLog, goalPct) {
      const saved = getSavedProgress();
      const totalSubjects = Object.keys(EXAM).length;
      let headline;
      if (gamify.streak >= 3) headline = 'You’re on a ' + gamify.streak + '-day streak!';
      else if (a.overall >= 80) headline = 'Exam ready and still climbing';
      else if (a.overall >= 60) headline = 'Solid work — keep the rhythm';
      else headline = 'Your momentum starts here';
      let sub;
      if (a.totalAttempts) {
        sub = a.totalCorrect + ' of ' + a.totalAttempts + ' recorded answers are correct (' + a.overall + '%). ' +
          (a.subjects.length < totalSubjects
            ? 'You have touched ' + a.subjects.length + ' of ' + totalSubjects + ' subjects so far.'
            : 'You have practised every subject in the bank.');
      } else {
        sub = 'Answer a question to switch this page on.';
      }
      const flameClass = gamify.streak >= 14 ? 'flame streak-14'
        : gamify.streak >= 7 ? 'flame streak-7'
          : gamify.streak >= 3 ? 'flame streak-3' : 'flame';
      const pills = [
        '<span class="pd-pill float-tile"><span class="' + flameClass + '" aria-hidden="true">🔥</span> ' + gamify.streak + ' day streak</span>',
        '<span class="pd-pill float-tile d2">⭐ ' + gamify.xp + ' XP</span>',
        '<span class="pd-pill float-tile d3">📚 ' + a.subjects.length + ' of ' + totalSubjects + ' subjects</span>'
      ];
      if (saved) pills.push('<button class="pd-btn-light btn-3d btn-pop" style="border:none;border-radius:999px;padding:7px 15px;font-weight:700;cursor:pointer;font-family:inherit" onclick="resumeExam()">Resume your exam →</button>');
      const note = lv.next
        ? lv.toNext + ' XP to Level ' + (lv.number + 1) + ' — ' + escHtml(lv.next.title)
        : 'Top level reached — every title is yours.';
      return '<div class="pd-hero">' +
        '<div class="pd-hero-layer" aria-hidden="true"></div>' +
        pdRingSvg(lv.progress, {
          size: 118, stroke: 10, color: '#ffd88a',
          label: String(lv.number), sub: 'Level', aria: 'Level ' + lv.number + ', ' + lv.title
        }) +
        '<div>' +
        '<div class="pd-hero-eyebrow">Level ' + lv.number + ' · ' + escHtml(lv.title) + '</div>' +
        '<h2 class="pd-hero-title">' + escHtml(headline) + '</h2>' +
        '<p class="pd-hero-sub">' + escHtml(sub) + '</p>' +
        '<div class="pd-hero-stats">' + pills.join('') + '</div>' +
        '<div class="pd-xpbar"><i data-w="' + lv.progress + '%"></i></div>' +
        '<div class="pd-xpnote">' + note + '</div>' +
        '</div>' +
        pdRingSvg(goalPct, {
          size: 106, stroke: 9, color: '#9ff0dd',
          label: String(todayLog.answered), sub: 'of ' + gamify.goalPerDay + ' today',
          aria: todayLog.answered + ' of ' + gamify.goalPerDay + ' questions answered today'
        }) +
        '</div>';
    }

    function pdTilesHtml(a, todayLog, goalPct) {
      const goals = [10, 20, 30, 50].map(n =>
        '<option value="' + n + '"' + (gamify.goalPerDay === n ? ' selected' : '') + '>' + n + '</option>').join('');
      // Questions left blank are tracked as omissions, so the dashboard reports
      // actual answers and skipped questions without mixing them together.
      const answered = Object.keys(history).filter(id => {
        const h = history[id];
        return h && h.attempts && !h.lastOmitted;
      }).length;
      const skipped = Object.keys(history).filter(id => {
        const h = history[id];
        return h && h.lastOmitted;
      }).length;
      return '<div class="pd-tiles">' +
        '<div class="pd-tile">' +
        pdRingSvg(a.overall, { size: 48, stroke: 5, color: '#10B981', bare: true }) +
        '<div class="pd-tile-body"><b>' + a.overall + '%</b><span>Overall accuracy</span>' +
        '<small>' + answered + ' answered' + (skipped ? ' · ' + skipped + ' skipped' : '') + '</small></div></div>' +
        '<div class="pd-tile"><div class="pd-tile-ico" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg></div>' +
        '<div class="pd-tile-body"><b>' + gamify.streak + '</b><span>Day streak</span>' +
        '<small>best run: ' + gamify.longest + ' day' + (gamify.longest === 1 ? '' : 's') + '</small></div></div>' +
        '<div class="pd-tile"><div class="pd-tile-ico" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg></div>' +
        '<div class="pd-tile-body"><b>' + a.uniqueQuestions + '</b><span>Questions covered</span>' +
        '<small>' + resultHistory.length + ' exam' + (resultHistory.length === 1 ? '' : 's') + ' completed</small></div></div>' +
        '<div class="pd-tile">' +
        pdRingSvg(goalPct, { size: 48, stroke: 5, color: '#F59E0B', bare: true }) +
        '<div class="pd-tile-body"><b>' + todayLog.answered + '</b><span>Answered today</span>' +
        '<small>daily goal <select class="pd-goal-select" onchange="pdSetGoal(this.value)" ' +
        'title="Daily question goal">' + goals + '</select></small></div></div>' +
        '</div>';
    }

    function pdRecentExamsHtml() {
      if (!resultHistory.length) return '<p class="pd-note">No completed exams yet.</p>';
      return '<ul class="pd-tick">' + resultHistory.slice(0, 6).map(r =>
        '<li><b>' + escHtml(MODES[r.mode] ? MODES[r.mode].label : r.mode) + '</b> — ' +
        escHtml(r.scopeLabel) + ' · ' + (r.practiceYear || FIRST_PRACTICE_YEAR) + ' E.C. · ' +
        r.score + '/' + r.total + ' (' + r.pct + '%)</li>').join('') + '</ul>';
    }

    // A quick check that this browser is actually allowed to store progress.
    // On a phone this is the difference between "my XP vanished" and "it saved".
    function pdStorageCheck() {
      try {
        const k = 'ee_storageprobe';
        const token = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        localStorage.setItem(k, token);
        const ok = localStorage.getItem(k) === token;
        localStorage.removeItem(k);
        return ok;
      } catch (e) { return false; }
    }

    // ---------- Setup card: choose settings, then start ----------
    // The subject the student is working on. Kept in memory so the card survives
    // re-renders; the exam itself is what gets written to storage.
    let pdSubject = 'mathematics';

    function pdSetupCardHtml() {
      const subjects = Object.keys(EXAM).map(k =>
        '<option value="' + k + '"' + (pdSubject === k ? ' selected' : '') + '>' +
        escHtml(EXAM[k].label) + '</option>').join('');
      return '<div class="pd-panel pd-setup">' +
        '<div class="pd-panel-head"><h3 id="multiSubjectTitle">Multi-subject papers</h3></div>' +
        '<div class="format-grid" id="formatGrid"></div>' +
        '<details class="pd-custom-details">' +
        '<summary><span>Custom paper &amp; timing settings</span>' +
        '<svg class="pd-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg></summary>' +
        '<div class="pd-setup-grid">' +
        '<label class="pd-field"><span>Subject</span>' +
        '<select id="pdSubject" onchange="pdPickSubject(this.value)">' + subjects + '</select></label>' +
        '<label class="pd-field"><span>Questions per subject</span>' +
        '<select id="cfgPerSubject" onchange="changeCfg()">' +
        '<option value="5">5</option><option value="10">10</option><option value="all">All available</option>' +
        '</select></label>' +
        '<label class="pd-field"><span>Minutes per question</span>' +
        '<select id="cfgMinutes" onchange="changeCfg()">' +
        '<option value="0.5">30 seconds</option><option value="1">1 minute</option><option value="2">2 minutes</option>' +
        '</select></label>' +
        '<label class="pd-field"><span>Feedback policy</span>' +
        '<select id="cfgFeedback" onchange="changeFeedback()">' +
        '<option value="mode">Follow mode</option>' +
        '<option value="immediate">Immediate</option>' +
        '<option value="deferred">After submission</option>' +
        '</select></label>' +
        '<label class="pd-field"><span>Practice exam year (E.C.)</span>' +
        '<select id="cfgYear" onchange="changeCfg()"></select></label>' +
        '</div>' +
        '<div class="pd-start-row">' +
        '<button class="btn btn-primary pd-start-btn" id="pdStartBtn" onclick="pdStartSet()">Start practice set</button>' +
        '<span class="pd-start-hint" id="pdStartHint"></span>' +
        '</div>' +
        '</details>' +
        '</div>';
    }

    // The button tells the student exactly what pressing it will do.
    function pdUpdateStartHint() {
      const hint = document.getElementById('pdStartHint');
      const btn = document.getElementById('pdStartBtn');
      if (!hint) return;
      const per = Number(formatCfg.minutes) || 1;
      if (examMode === 'adaptive') {
        hint.textContent = 'Up to 15 questions · adapts to your weak topics as you go';
        if (btn) { btn.textContent = 'Start adaptive practice'; btn.disabled = false; }
        return;
      }
      if (examMode === 'revision') {
        const n = incorrectIds().length;
        hint.textContent = n
          ? n + ' question' + (n === 1 ? '' : 's') + ' you got wrong \u00b7 about ' + pdDurationLabel(n * per)
          : 'No incorrect questions yet \u2014 finish a set first';
        if (btn) { btn.textContent = 'Revise my mistakes'; btn.disabled = !n; }
        return;
      }
      const limit = formatCfg.perSubject === 'all' ? null : Number(formatCfg.perSubject);
      const pool = buildQuestions(pdSubject).length;
      const n = limit ? Math.min(limit, pool) : pool;
      hint.textContent = n + ' question' + (n === 1 ? '' : 's') + ' \u00b7 about ' + pdDurationLabel(n * per);
      if (btn) {
        btn.textContent = examMode === 'mock' ? 'Start mock exam' : 'Start practice set';
        btn.disabled = false;
      }
    }

    function pdPickSubject(value) {
      pdSubject = value;
      pdUpdateStartHint();
    }

    // One press starts the set the student has just configured.
    function pdStartSet() {
      if (examMode === 'revision') { reviseWrong(); return; }
      const opts = { mode: examMode };
      if (examMode !== 'adaptive') {
        opts.limit = formatCfg.perSubject === 'all' ? null : Number(formatCfg.perSubject);
      }
      startExam(pdSubject, opts);
    }

    // ---------- Main renderer ----------
    function renderDashboard() {
      const host = document.getElementById('dashTop');
      const setupHost = document.getElementById('dashSetup');
      const welcomeHost = document.getElementById('dashWelcome');
      if (!host) return;
      const a = analytics();
      const landingHero = document.getElementById('landingHero');
      if (landingHero) landingHero.style.display = a.totalAttempts ? 'none' : '';
      pdAnnounceBadges(pdEvaluateBadges(pdBadgeContext(a)), false);

      // The setup card sits between the wizard and the dashboard, so it is
      // rendered on its own rather than inside the dashboard block.
      if (setupHost) setupHost.innerHTML = pdSetupCardHtml();

      if (!a.totalAttempts) {
        if (welcomeHost) {
          welcomeHost.innerHTML = pdStorageCheck()
            ? ''
            : '<div class="notice" style="margin-bottom:10px;">⚠ Saving is blocked on this device (private browsing?). Progress won\'t be kept after closing.</div>';
        }
        host.innerHTML = '';
        pdUpdateStartHint();
        return;
      }
      if (welcomeHost) welcomeHost.innerHTML = '';

      const lv = levelInfo(gamify.xp);
      const rec = buildRecommendation(a);
      const storageOk = pdStorageCheck();
      const todayLog = gamify.dayLog[todayKey()] || { answered: 0, correct: 0 };
      const goalPct = Math.min(100, Math.round(todayLog.answered / gamify.goalPerDay * 100));

      host.innerHTML = '<div class="pd-root">' +
        pdHeroHtml(a, lv, todayLog, goalPct) +
        pdTilesHtml(a, todayLog, goalPct) +
        pdInsightsStripHtml(a) +
        '<div class="pd-grid">' +
        '<div class="pd-panel"><div class="pd-panel-head"><h3>Subject mastery</h3></div>' +
        pdSubjectBars(a) + '</div>' +
        '<div class="pd-panel"><div class="pd-panel-head"><h3>Progress over time</h3></div>' +
        pdTrendChart(trend) + '</div>' +
        '</div>' +
        '<div class="pd-grid">' +
        '<div class="pd-panel"><div class="pd-panel-head"><h3>Topic map</h3></div>' +
        pdWeakTopics(a) +
        '<details style="margin-top:10px;"><summary>Full syllabus map — all ' +
        Object.keys(EXAM).length + ' subjects</summary>' +
        '<div class="tm-controls">' +
        '<input type="search" class="tm-search" placeholder="Search topic or subject…" value="' + escHtml(topicMapQuery) + '" oninput="setTopicMapQuery(this.value)">' +
        '<div class="tm-filters">' +
        [['all', 'All'], ['weak', 'Needs work'], ['fair', 'Fair'], ['mastered', 'Mastered'], ['new', 'Not started']].map(([k, lbl]) =>
          '<button type="button" class="tm-filter-chip' + (topicMapFilter === k ? ' active' : '') + '" data-filter="' + k + '" onclick="setTopicMapFilter(this.dataset.filter)">' + lbl + '</button>'
        ).join('') + '</div></div>' +
        '<div id="pdTopicMapInner" style="margin-top:8px;">' + pdTopicMap(a) + '</div></details>' +
        '</div>' +
        '<div class="pd-panel"><div class="pd-panel-head"><h3>Difficulty &amp; recent exams</h3></div>' +
        pdDifficultyBars(a) +
        '<div class="pd-heat-sub">Recent exams</div>' + pdRecentExamsHtml() + '</div>' +
        '</div>' +
        '<div class="pd-panel" id="dashBadges"><div class="pd-panel-head"><h3>🏅 Achievements</h3></div>' +
        pdBadgesHtml(a) + '</div>' +
        pdNextActionHtml(a, buildRecommendation(a)) +
        '</div>';

      // Animate the bars and rings once they are in the document.
      requestAnimationFrame(() => {
        host.querySelectorAll('[data-w]').forEach(el => { el.style.width = el.dataset.w; });
        host.querySelectorAll('[data-off]').forEach(el => { el.style.strokeDashoffset = el.dataset.off; });
      });
      applyStaggeredEntrance(host, '.pd-hero, .pd-tile, .pd-panel, .pd-badge');
      applyWalkIn(host, '.pd-tile');
      apply3DTilt(host);
      animateDashboardNumbers(host);
      flipIn(host.querySelector('.pd-hero'));
      host.querySelectorAll('.flip-card[data-flip]').forEach(setupFlipCard);
      pdUpdateStartHint();

      const recBtn = document.getElementById('pdRecBtn');
      if (recBtn) {
        recBtn.onclick = () => {
          const topicOk = rec.topic && getExamSet(rec.subjectKey, rec.mode, rec.topic).questions.length > 0;
          startExam(rec.subjectKey, { mode: rec.mode, topic: topicOk ? rec.topic : null });
        };
      }
      const reviseBtn = document.getElementById('pdReviseBtn');
      if (reviseBtn) reviseBtn.onclick = () => reviseWrong();
      const warmupBtn = document.getElementById('pdWarmupBtn');
      if (warmupBtn) warmupBtn.onclick = () => startWarmup();
      const adaptiveBtn = document.getElementById('pdAdaptiveBtn');
      if (adaptiveBtn) adaptiveBtn.onclick = () => startExam('full', { mode: 'adaptive' });
    }

    // ---------- Empty-state actions ----------
    // "Choose a subject and start" points at Step 1, which is now the first
    // thing on the page.
    function pdScrollToStream() {
      const el = document.querySelector('.wizard-shell');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    function pdQuickStart() {
      examMode = 'practice';
      safeSet(MODE_KEY, 'practice');
      const limit = formatCfg.perSubject === 'all' ? 20 : (Number(formatCfg.perSubject) || 10);
      startExam('mathematics', { mode: 'practice', limit: limit });
    }

    // ---------- Learning tutor ----------
    let tutorQuestion = null;
    let tutorHistory = [];
    const aiSettings = {
      endpoint: 'https://api.openai.com/v1/chat/completions',
      model: 'gpt-4o-mini',
      key: '', // kept in memory only, never written to storage
      enabled: false
    };

    function getEffectiveAiSettings() {
      const c = window.tutorConfig || {};
      return {
        endpoint: String(c.endpoint || aiSettings.endpoint || '').trim(),
        model: String(c.model || aiSettings.model || '').trim(),
        key: String(c.key !== undefined ? c.key : aiSettings.key || '').trim(),
        provider: c.provider
      };
    }

    function isAiConfigured() {
      const cfg = getEffectiveAiSettings();
      return Boolean(cfg.key || (window.TutorAI && TutorAI.isLocalEndpoint(cfg.endpoint)));
    }

    function syncTutorAiInputs() {
      const ep = document.getElementById('aiEndpoint');
      const md = document.getElementById('aiModel');
      const ky = document.getElementById('aiKey');
      const tg = document.getElementById('aiUseForAsk');
      if (ep) ep.value = aiSettings.endpoint;
      if (md) md.value = aiSettings.model;
      if (ky) ky.value = aiSettings.key;
      if (tg) tg.checked = aiSettings.enabled;
    }

    function saveAiSettings() {
      aiSettings.endpoint = document.getElementById('aiEndpoint').value.trim() || aiSettings.endpoint;
      aiSettings.model = document.getElementById('aiModel').value.trim() || aiSettings.model;
      aiSettings.key = document.getElementById('aiKey').value.trim();
      aiSettings.enabled = isAiConfigured();
      syncTutorAiInputs();
      tutorAppend('tutor', '<p>AI settings saved for this tab only.</p>' + tutorSourceNote('no external request made', false));
    }

    function openAiSettingsModal() {
      const cfg = getEffectiveAiSettings();
      document.getElementById('modalAiEndpoint').value = cfg.endpoint;
      document.getElementById('modalAiModel').value = cfg.model;
      document.getElementById('modalAiKey').value = cfg.key;
      document.getElementById('modalAiEnabled').checked = aiSettings.enabled || isAiConfigured();
      const status = document.getElementById('aiTestStatus');
      status.className = 'ai-test-status';
      status.textContent = '';
      openDialog('aiSettingsModal', { initialFocus: '#modalAiEndpoint' });
    }

    function closeAiSettingsModal() {
      closeDialog('aiSettingsModal');
    }

    function applyAiPreset(preset) {
      const ep = document.getElementById('modalAiEndpoint');
      const md = document.getElementById('modalAiModel');
      if (preset === 'openai') {
        ep.value = 'https://api.openai.com/v1/chat/completions';
        md.value = 'gpt-4o-mini';
      } else if (preset === 'anthropic') {
        ep.value = 'https://api.anthropic.com/v1/messages';
        md.value = 'claude-3-5-haiku-latest';
      } else if (preset === 'ollama') {
        ep.value = 'http://localhost:11434/v1/chat/completions';
        md.value = 'llama3.2';
      }
    }

    function saveAiSettingsModal() {
      aiSettings.endpoint = document.getElementById('modalAiEndpoint').value.trim() || aiSettings.endpoint;
      aiSettings.model = document.getElementById('modalAiModel').value.trim() || aiSettings.model;
      aiSettings.key = document.getElementById('modalAiKey').value.trim();
      aiSettings.enabled = document.getElementById('modalAiEnabled').checked && isAiConfigured();
      syncTutorAiInputs();
      closeAiSettingsModal();
      if (document.getElementById('tutorModal').style.display === 'flex') {
        tutorAppend('tutor', '<p>AI settings updated for this tab.</p>' + tutorSourceNote('no external request made', false));
      }
    }

    async function testAiConnection() {
      const status = document.getElementById('aiTestStatus');
      const btn = document.getElementById('testAiBtn');
      if (!window.TutorAI || typeof window.TutorAI.testConnection !== 'function') {
        status.className = 'ai-test-status err';
        status.textContent = 'tutor.js is not loaded. Serve this page over a local web server.';
        return;
      }
      const endpoint = document.getElementById('modalAiEndpoint').value.trim();
      const model = document.getElementById('modalAiModel').value.trim();
      const key = document.getElementById('modalAiKey').value.trim();
      btn.disabled = true;
      status.className = 'ai-test-status ok';
      status.innerHTML = '<span class="tutor-spinner"></span>Testing connection\u2026';
      try {
        const res = await window.TutorAI.testConnection({ endpoint, model, key });
        status.className = 'ai-test-status ok';
        status.textContent = `Connected (${res.provider}, ${res.model}) in ${res.ms} ms \u2014 reply: "${res.reply.slice(0, 60)}"`;
      } catch (e) {
        status.className = 'ai-test-status err';
        status.textContent = 'Connection failed: ' + e.message;
      } finally {
        btn.disabled = false;
      }
    }

    function tutorSourceNote(text, bankGrounded) {
      const links = TRUSTED_SOURCES.map(s =>
        `<li><a href="${s.url}" target="_blank" rel="noopener">${escHtml(s.label)}</a> \u2014 ${escHtml(s.note)}</li>`).join('');
      return `<div class="tutor-source">
    <b>Source &amp; check:</b> ${escHtml(text)}
    ${bankGrounded ? 'Taken from this question bank, whose answer keys were checked when the bank was built.'
          : 'Curated study notes aligned with the bank\u2019s verified solutions.'}
    <div class="tutor-refs"><b>Cross-check with trusted material:</b><ul>${links}</ul></div>
    <p class="tutor-caveat">This tutor explains practice material. It is not a substitute for your textbook or teacher.</p>
  </div>`;
    }

    function tutorAppend(role, html) {
      const chat = document.getElementById('tutorChat');
      const msg = document.createElement('div');
      msg.className = 'tutor-msg ' + role;
      msg.innerHTML = html;
      chat.appendChild(msg);
      chat.scrollTop = chat.scrollHeight;
      return msg;
    }

    function openTutor(question) {
      tutorQuestion = question || null;
      tutorHistory = [];
      const chat = document.getElementById('tutorChat');
      chat.innerHTML = '';
      tutorAppend('tutor', `<p><b>Hello \u2014 I am your study tutor.</b></p>
    <p>I explain questions and topics using this question bank and curated study notes. I do not invent past-exam questions.</p>
    ${question && question.q ? `<p>Question in focus: ${renderStemHtml(question.q.q)}</p>` : ''}
    <p>Try one of the quick prompts above, or connect an AI provider below for interactive follow-ups.</p>` + tutorSourceNote('question bank and curated notes', true));
      document.getElementById('aiEndpoint').value = aiSettings.endpoint;
      document.getElementById('aiModel').value = aiSettings.model;
      document.getElementById('aiKey').value = aiSettings.key;
      const toggle = document.getElementById('aiUseForAsk');
      if (toggle) toggle.checked = aiSettings.enabled;
      openDialog('tutorModal', { initialFocus: '#tutorInput' });
    }
    function closeTutor() { closeDialog('tutorModal'); }
    function tutorForQuestion(i) {
      const q = state.questions[i];
      openTutor({ q, userAnswerIndex: state.userAnswers[i], subjectLabel: q.subjectLabel, revealed: true });
    }
    function tutorForCurrentQuestion() {
      const q = state.questions[state.current];
      if (!q) return;
      const revealed = effectiveFeedback() === 'immediate' && state.answered.has(state.current);
      openTutor({ q, userAnswerIndex: state.userAnswers[state.current], subjectLabel: q.subjectLabel, revealed });
    }
    function askTutorPrompt(text) {
      document.getElementById('tutorInput').value = text;
      sendTutor();
    }
    function tutorPracticeTopic(topic) {
      closeTutor();
      startExam('full', { mode: 'practice', topic });
    }

    function tutorExplainWrong() {
      if (!tutorQuestion || !tutorQuestion.q || tutorQuestion.userAnswerIndex === undefined) {
        return '<p>Open a question from the review screen and ask again \u2014 then I can explain your exact answer.</p>' +
          tutorSourceNote('question bank', true);
      }
      const q = tutorQuestion.q;
      const ua = tutorQuestion.userAnswerIndex;
      const ok = ua === q.answer;
      const sentences = q.explanation.split('. ');
      const trap = sentences[sentences.length - 1];
      return `<b>${ok ? 'Your answer was correct.' : 'Why your answer was wrong'}</b>
    <p>You chose <b>${LETTERS[ua]}. ${escHtml(q.options[ua])}</b>. The correct answer is
    <b>${LETTERS[q.answer]}. ${escHtml(q.options[q.answer])}</b>.</p>
    <p><b>Work through it:</b> ${escHtml(q.explanation)}</p>
    <p><b>Trap to remember:</b> ${escHtml(trap)}</p>
    <p>Topic: ${escHtml(q.topic)} (${escHtml(questionLevelLabel(q))}).</p>` +
        tutorSourceNote('the explanation for this exact question', true);
    }

    function tutorTeachTopic() {
      const topic = tutorQuestion && tutorQuestion.q ? tutorQuestion.q.topic : null;
      if (!topic) return '<p>Open a question first, then ask me to teach its topic.</p>' + tutorSourceNote('question bank', true);
      const items = Object.values(ALL_QUESTIONS).filter(q => q.topic === topic);
      const points = items.slice(0, 2).map(q => `<li>${escHtml(q.explanation.split('. ')[0])}.</li>`).join('');
      const examples = items.slice(0, 3).map(q => `<li>${renderStemHtml(q.q)}</li>`).join('');
      return `<b>Topic: ${escHtml(topic)}</b>
    <ul>${points}</ul>
    <p><b>Worked examples from the bank:</b></p><ul>${examples}</ul>
    <p>This topic has ${items.length} practice question${items.length === 1 ? '' : 's'} in the bank.</p>
    <button class="btn btn-primary" data-topic="${escHtml(topic)}" onclick="tutorPracticeTopic(this.dataset.topic)">Practice this topic</button>` +
        tutorSourceNote('explanations of the ' + items.length + ' questions on this topic', true);
    }

    function tutorSimilar() {
      const q = tutorQuestion && tutorQuestion.q;
      if (!q) return '<p>Open a question first, then ask for similar questions.</p>' + tutorSourceNote('question bank', true);
      let pool = Object.values(ALL_QUESTIONS).filter(x => x.topic === q.topic && x.id !== q.id);
      let basis = 'same topic';
      if (pool.length < 5) {
        const extra = Object.values(ALL_QUESTIONS).filter(x =>
          x.subjectKey === q.subjectKey && x.id !== q.id && !pool.includes(x));
        pool = pool.concat(extra);
        basis = 'same topic and same subject';
      }
      pool = pool.slice(0, 5);
      if (!pool.length) return '<p>There are no other questions on this topic in the bank yet.</p>' + tutorSourceNote('question bank', true);
      const list = pool.map((x, i) => `<li>${i + 1}. ${escHtml(x.q)} <span class="tutor-level">(${escHtml(questionLevelLabel(x))})</span></li>`).join('');
      return `<b>Five similar questions on ${escHtml(q.topic)} (${basis})</b><ol>${list}</ol>
    <p>These are existing bank questions, not newly generated ones.</p>
    <button class="btn btn-primary" data-topic="${escHtml(q.topic)}" onclick="tutorPracticeTopic(this.dataset.topic)">Practice this topic</button>` +
        tutorSourceNote('question bank \u2014 same topic, different questions', true);
    }

    function tutorFormula(text) {
      const term = text.toLowerCase();
      let guide = FORMULA_GUIDES.find(g => g.match.some(m => term.includes(m)));
      if (!guide && tutorQuestion && tutorQuestion.q) {
        const hay = (tutorQuestion.q.topic + ' ' + tutorQuestion.q.q).toLowerCase();
        guide = FORMULA_GUIDES.find(g => g.match.some(m => hay.includes(m)));
      }
      if (!guide) {
        return '<p>There is no curated step-by-step guide for this topic yet. Check the suggested references below, or ask me to teach the topic using the bank.</p>' +
          tutorSourceNote('no matching curated guide', false);
      }
      return `<b>${escHtml(guide.title)}</b><ol>${guide.steps.map(s => `<li>${escHtml(s)}</li>`).join('')}</ol>` +
        tutorSourceNote(guide.source, false);
    }

    function tutorRevisionLesson() {
      const a = analytics();
      if (!a.totalAttempts) {
        return '<p>No mistakes recorded yet. Complete a practice set first and I can build a lesson from your actual answers.</p>' +
          tutorSourceNote('recorded answer history', true);
      }
      const weak = a.subjects[0];
      const missed = Object.keys(history)
        .filter(id => history[id].lastCorrect === false && ALL_QUESTIONS[id])
        .slice(0, 5)
        .map(id => ALL_QUESTIONS[id]);
      const list = missed.length
        ? missed.map(q => `<li>${renderStemHtml(q.q)} <span class="tutor-level">${escHtml(q.topic)}</span></li>`).join('')
        : '<li>No outstanding wrong answers \u2014 well done.</li>';
      return `<b>Revision lesson based on your mistakes</b>
    <ol>
      <li><b>Review the idea.</b> ${escHtml(weak.label)} is your weakest recorded subject at ${weak.pct}% across ${weak.attempts} answers.</li>
      <li><b>Re-read the explanation for each missed question:</b><ul>${list}</ul></li>
      <li><b>Answer them again</b> in Revision mode, then finish with a short adaptive set.</li>
    </ol>
    <button class="btn btn-primary" onclick="closeTutor(); startExam('full',{mode:'adaptive'})">Start adaptive revision set</button>` +
        tutorSourceNote('your recorded answer history and the bank explanations', true);
    }

    function renderTutorMarkdown(text) {
      const escaped = escHtml(String(text || ''));
      return escaped
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
        .replace(/\n{2,}/g, '</p><p>')
        .replace(/\n/g, '<br>');
    }

    async function askExternalAI(overrideText) {
      const input = document.getElementById('tutorInput');
      const text = (overrideText !== undefined ? String(overrideText) : input.value).trim();
      if (!text) return;
      if (overrideText === undefined) {
        input.value = '';
        tutorAppend('you', escHtml(text));
      }
      if (!window.TutorAI || typeof window.sendMessage !== 'function') {
        tutorAppend('tutor', '<p>The <code>tutor.js</code> module is not loaded in this view. Open the page from a local web server or check that <code>tutor.js</code> is next to <code>index.html</code>.</p>' +
          tutorSourceNote('tutor.js unavailable', false));
        return;
      }
      if (!isAiConfigured()) {
        tutorAppend('tutor', '<p>Add your own API key (or a local endpoint like <code>http://localhost:11434/v1/chat/completions</code>) in the optional AI settings below first. Your key stays in memory only.</p>' +
          tutorSourceNote('no external request made', false));
        return;
      }
      const chat = document.getElementById('tutorChat');
      const msg = tutorAppend('tutor',
        '<p class="tutor-unverified"><b>AI-generated, not from the official key.</b> Check this against trusted material before relying on it.</p>' +
        '<div class="tutor-stream-body"><p><span class="tutor-spinner"></span>Contacting provider\u2026</p></div>');
      const bodyEl = msg.querySelector('.tutor-stream-body');
      const subject = tutorQuestion
        ? (tutorQuestion.subjectLabel || (tutorQuestion.q && tutorQuestion.q.subjectLabel) || '')
        : '';
      const cfg = getEffectiveAiSettings();

      try {
        const answer = await window.sendMessage(text, tutorQuestion, subject, {
          endpoint: cfg.endpoint,
          model: cfg.model,
          key: cfg.key,
          provider: cfg.provider,
          history: tutorHistory,
          onChunk: (_delta, fullText) => {
            bodyEl.innerHTML = '<p>' + renderTutorMarkdown(fullText) + '</p>';
            chat.scrollTop = chat.scrollHeight;
          }
        });
        tutorHistory.push({ role: 'user', content: text }, { role: 'assistant', content: answer });
        bodyEl.innerHTML = '<p>' + renderTutorMarkdown(answer) + '</p>';
        msg.insertAdjacentHTML('beforeend',
          tutorSourceNote('AI-generated, not from the official key \u2014 independently verify before use', false));
        chat.scrollTop = chat.scrollHeight;
      } catch (e) {
        bodyEl.innerHTML = '<p>Could not reach the AI provider from this page (' + escHtml(e.message) + '). ' +
          'The grounded tutor above works offline \u2014 or run this page from a local web server.</p>';
        msg.insertAdjacentHTML('beforeend', tutorSourceNote('external request failed', false));
      }
    }

    function tutorHint() {
      if (!tutorQuestion || !tutorQuestion.q) {
        return '<p>Open a question first, then ask for a hint.</p>' + tutorSourceNote('question bank', true);
      }
      const hintText = (window.TutorAI && typeof window.TutorAI.buildHint === 'function')
        ? window.TutorAI.buildHint(tutorQuestion, tutorQuestion.subjectLabel)
        : ('Topic: ' + tutorQuestion.q.topic + ' | Difficulty: ' + questionLevelLabel(tutorQuestion.q) + '\nHint: Re-read the key term in the question and rule out options that contradict it.');
      return '<b>Quick hint (no spoiler)</b><p>' + renderTutorMarkdown(hintText) + '</p>' +
        tutorSourceNote('offline hint from topic metadata and study notes', false);
    }

    function sendTutor() {
      const input = document.getElementById('tutorInput');
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      tutorAppend('you', escHtml(text));
      if (aiSettings.enabled && isAiConfigured()) {
        askExternalAI(text);
        return;
      }
      const lower = text.toLowerCase();
      let out;
      if (/\bhint\b|\bclue\b|nudge/.test(lower)) out = tutorHint();
      else if (/why.*wrong|explain.*wrong|my answer/.test(lower)) out = tutorExplainWrong();
      else if (/teach|topic|learn/.test(lower)) out = tutorTeachTopic();
      else if (/five|5 similar|similar question/.test(lower)) out = tutorSimilar();
      else if (/formula|step by step|steps/.test(lower)) out = tutorFormula(text);
      else if (/revision lesson|mistake|lesson/.test(lower)) out = tutorRevisionLesson();
      else {
        out = `<p>I answer from the question bank and curated notes. Try one of these:</p>
      <ul><li>Explain why my answer is wrong</li><li>Teach me this topic</li>
      <li>Give me five similar questions</li><li>Explain this formula step by step</li>
      <li>Create a revision lesson based on my mistakes</li></ul>` +
          tutorSourceNote('question bank and curated notes', true);
      }
      tutorAppend('tutor', out);
    }

    function saveStream(stream) {
      selectedStream = stream;
      safeSet(STREAM_KEY, stream);
    }
    function changeCfg() {
      formatCfg.perSubject = document.getElementById('cfgPerSubject').value;
      formatCfg.minutes = Number(document.getElementById('cfgMinutes').value);
      const yearSel = document.getElementById('cfgYear');
      if (yearSel && PRACTICE_YEARS.includes(Number(yearSel.value))) {
        practiceYear = Number(yearSel.value);
        safeSet(PRACTICE_YEAR_KEY, String(practiceYear));
      }
      safeSet(CFG_KEY, JSON.stringify(formatCfg));
      renderHome();
    }

    // ---------- Step wizard state ----------
    let wizardStep = 1; // 1 stream, 2 subject, 3 year, 4 paper
    let lastRenderedWizardStep = wizardStep;
    let wizardSubject = null;
    let wizardYear = null;

    function ethiopianYears(count) {
      // Exam years start at 2018 E.C. and go DOWN: 2018, 2017, 2016, ...
      // These are practice labels only, not verified official past-paper years.
      const years = [];
      for (let i = 0; i < (count || 5); i++) years.push(2018 - i);
      return years;
    }

    function subjectsForStream(stream) {
      const streamKeys = stream === 'social'
        ? ['geography', 'history', 'economics']
        : ['physics', 'chemistry', 'biology'];
      return CORE_SUBJECTS.concat(streamKeys);
    }

    function wizardGo(step) {
      wizardStep = Math.max(1, Math.min(4, step));
      if (wizardStep < 2) wizardSubject = null;
      if (wizardStep < 3) wizardYear = null;
      renderWizard();
    }

    function renderStepTrail() {
      const trail = document.getElementById('stepTrail');
      const labels = ['Stream', 'Subject', 'Year', 'Paper'];
      trail.innerHTML = labels.map((lab, i) => {
        const n = i + 1;
        let cls = 'step-pill';
        if (n === wizardStep) cls += ' active';
        else if (n < wizardStep) cls += ' done';
        const click = n < wizardStep ? `onclick="wizardGo(${n})"` : '';
        return `<button type="button" class="${cls}" ${click}><span class="n">${n}</span>${lab}</button>`;
      }).join('<span style="color:#9db4c9;font-size:.8rem;">\u2192</span>');
    }

    const MODE_HINTS = {
      practice: 'Immediate answers & explanations after each question.',
      mock: 'Timed exam simulation — answers hidden until you submit.',
      revision: 'Focus on questions you previously answered incorrectly.',
      adaptive: '15-question session that adapts to your weak topics and raises difficulty as you improve.'
    };

    function renderModeChips() {
      const row = document.getElementById('modeChipRow');
      if (!row) return;
      row.innerHTML = '';
      Object.entries(MODES).forEach(([key, m]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mode-chip' + (examMode === key ? ' active' : '');
        btn.textContent = m.label;
        btn.title = m.desc || m.tag || '';
        btn.onclick = () => {
          examMode = key;
          safeSet(MODE_KEY, key);
          renderHome();
        };
        row.appendChild(btn);
      });
      const ctxEl = document.getElementById('modeContext');
      if (ctxEl) ctxEl.textContent = MODE_HINTS[examMode] || '';
    }

    function renderRevisionPanel() {
      const grid = document.getElementById('revisionPickGrid');
      if (!grid) return;
      grid.innerHTML = '';
      const wrongQs = incorrectIds().map(id => ALL_QUESTIONS[id]).filter(Boolean);
      if (!wrongQs.length) {
        const empty = document.createElement('div');
        empty.style.cssText = 'grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:6px 0;';
        empty.innerHTML = '<span style="font-size:.86rem;color:var(--text-secondary);">No incorrect questions saved yet. Complete a Practice or Mock set first.</span>' +
          '<button type="button" class="btn btn-primary" style="padding:7px 14px;font-size:.8rem;" onclick="examMode=\'practice\';safeSet(MODE_KEY,\'practice\');renderHome();">Switch to Practice</button>';
        grid.appendChild(empty);
        return;
      }
      const per = Number(formatCfg.minutes) || 1;
      const allCard = document.createElement('button');
      allCard.type = 'button';
      allCard.className = 'pick-card is-selected';
      allCard.innerHTML = `
        <h3>All missed questions</h3>
        <p>${wrongQs.length} question${wrongQs.length === 1 ? '' : 's'} \u2022 ~${pdDurationLabel(Math.round(wrongQs.length * per))}</p>
        <span class="badge">Start revision \u2192</span>`;
      allCard.onclick = () => startExam('full', { mode: 'revision' });
      grid.appendChild(allCard);

      const bySubject = {};
      wrongQs.forEach(q => {
        bySubject[q.subjectKey] = (bySubject[q.subjectKey] || 0) + 1;
      });
      Object.entries(bySubject).forEach(([key, count]) => {
        const sub = EXAM[key];
        if (!sub) return;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'pick-card';
        card.innerHTML = `
          <h3>${escHtml(sub.label)}</h3>
          <p>${count} missed question${count === 1 ? '' : 's'} \u2022 ~${pdDurationLabel(Math.round(count * per))}</p>
          <span class="badge">Revise subject \u2192</span>`;
        card.onclick = () => startExam(key, { mode: 'revision' });
        grid.appendChild(card);
      });
    }

    function renderAdaptivePanel() {
      const tabs = document.getElementById('adaptiveStreamTabs');
      const grid = document.getElementById('adaptivePickGrid');
      if (!tabs || !grid) return;
      tabs.innerHTML = '';
      Object.entries(STREAMS).forEach(([key, s]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mode-chip' + (selectedStream === key ? ' active' : '');
        btn.textContent = s.label;
        btn.onclick = () => {
          saveStream(key);
          renderAdaptivePanel();
          renderFormats();
        };
        tabs.appendChild(btn);
      });

      grid.innerHTML = '';
      const per = Number(formatCfg.minutes) || 1;
      const mins = Math.round(15 * per);
      subjectsForStream(selectedStream).forEach(key => {
        const sub = EXAM[key];
        if (!sub) return;
        const isCore = CORE_SUBJECTS.includes(key);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'pick-card';
        card.innerHTML = `
          <h3>${escHtml(sub.label)}</h3>
          <p>15 adaptive questions \u2022 ~${pdDurationLabel(mins)}${isCore ? ' \u2022 Core' : ' \u2022 Stream'}</p>
          <span class="badge">Start adaptive \u2192</span>`;
        card.onclick = () => startExam(key, { mode: 'adaptive' });
        grid.appendChild(card);
      });
    }

    function renderStreams() {
      // Legacy hidden grid (kept for compatibility)
      const legacy = document.getElementById('streamGrid');
      if (legacy) legacy.innerHTML = '';

      const grid = document.getElementById('streamPickGrid');
      if (!grid) return;
      grid.innerHTML = '';
      Object.entries(STREAMS).forEach(([key, s]) => {
        const isSelected = selectedStream === key;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'pick-card stream-' + key + (isSelected ? ' is-selected' : '');
        card.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
        card.innerHTML = `
      <div class="stream-card-head">
        <h3>${escHtml(s.label)}</h3>
        ${isSelected ? '<span class="stream-check" aria-label="Selected" title="Selected stream"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></span>' : ''}
      </div>
      <p>${escHtml(s.note)}</p>`;
        card.onclick = () => {
          saveStream(key);
          wizardStep = 2;
          wizardSubject = null;
          wizardYear = null;
          renderWizard();
        };
        grid.appendChild(card);
      });
    }

    function renderSubjectStep() {
      const grid = document.getElementById('subjectPickGrid');
      const crumb = document.getElementById('crumbSubject');
      const keys = subjectsForStream(selectedStream);
      crumb.innerHTML = `Stream: <span>${escHtml(STREAMS[selectedStream].label)}</span>`;
      grid.innerHTML = '';
      keys.forEach(key => {
        const sub = EXAM[key];
        if (!sub) return;
        const allSubQs = buildQuestions(key);
        const count = allSubQs.length;
        const practiceCount = allSubQs.filter(q => q.source === 'practice').length;
        const pastCount = allSubQs.filter(q => q.source === 'verified-past').length;
        const coverage = (typeof QUESTION_BANK !== 'undefined' && QUESTION_BANK.coverage && QUESTION_BANK.coverage[key]) || null;
        const best = bestScores[key + ':' + examMode];
        const isCore = CORE_SUBJECTS.includes(key);
        const subStats = analytics().subjects.find(s => s.key === key);
        const mCls = subStats ? (subStats.pct >= 80 ? 'good' : (subStats.pct >= 60 ? 'mid' : 'low')) : '';
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'pick-card subject-pick-card' + (pastCount ? '' : ' practice-only');
        card.dataset.coverage = pastCount ? 'practice-and-sourced-past' : 'practice-only';
        card.innerHTML = `
      <div class="pick-card-top">
        <h3>${escHtml(sub.label)}</h3>
        <span class="pick-tag ${isCore ? 'core' : 'stream'}">${isCore ? 'Core' : 'Stream'}</span>
      </div>
      <p>${count} questions &middot; ${practiceCount} original practice${pastCount ? ` &middot; ${pastCount} sourced past-paper` : ''}</p>
      ${subStats ? `<div class="pick-mastery"><div class="pick-mastery-head"><span>Mastery</span><b>${subStats.pct}%</b></div><div class="pd-bar"><i class="${mCls}" style="width:${subStats.pct}%"></i></div></div>` : ''}
      ${best ? `<p style="margin-top:4px;font-weight:600;font-size:.76rem;">Best: ${best.score}/${best.total} (${best.pct}%)</p>` : ''}
      <span class="badge">Select \u2192</span>`;
        card.onclick = () => {
          wizardSubject = key;
          wizardYear = null;
          wizardStep = 3;
          // Keep the setup card in step with the wizard, so the subject the
          // student picked here is the one the Start button will use.
          pdSubject = key;
          const sel = document.getElementById('pdSubject');
          if (sel) sel.value = key;
          pdUpdateStartHint();
          renderWizard();
        };
        grid.appendChild(card);
      });
    }

    function renderYearStep() {
      const grid = document.getElementById('yearPickGrid');
      const crumb = document.getElementById('crumbYear');
      const subLabel = EXAM[wizardSubject] ? EXAM[wizardSubject].label : wizardSubject;
      const hasSourcedPast = (VERIFIED_PAST[wizardSubject] || []).length > 0;
      crumb.innerHTML = `Stream: <span>${escHtml(STREAMS[selectedStream].label)}</span> \u00b7 Subject: <span>${escHtml(subLabel)}</span>` +
        (hasSourcedPast ? '' : ' <span class="coverage-gap-inline">' + escHtml(sourceGapLabel()) + '</span>');
      grid.innerHTML = '';
      const pastByYear = {};
      (VERIFIED_PAST[wizardSubject] || []).forEach(q => {
        if (q && q.examYear) pastByYear[q.examYear] = (pastByYear[q.examYear] || 0) + 1;
      });
      ethiopianYears(9).forEach((y, idx) => {
        const pastCnt = pastByYear[y] || 0;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'pick-card year-card' + (pastCnt ? ' has-past' : '');
        card.innerHTML = `
      <div class="year-num">${y}</div>
      <div class="year-label">E.C.${idx === 0 ? ' \u00b7 Latest' : ''}</div>
      ${pastCnt ? `<span class="year-past-pill">Past paper &middot; ${pastCnt} Qs</span>` : `<span class="year-practice-pill">${hasSourcedPast ? 'Practice set' : 'Practice set only'}</span>`}
      <span class="badge">View papers \u2192</span>`;
        card.onclick = () => {
          wizardYear = y;
          practiceYear = y;
          safeSet(PRACTICE_YEAR_KEY, String(y));
          const cfgY = document.getElementById('cfgYear');
          if (cfgY) cfgY.value = String(y);
          wizardStep = 4;
          renderWizard();
        };
        grid.appendChild(card);
      });
    }

    function renderPaperStep() {
      const grid = document.getElementById('paperPickGrid');
      const crumb = document.getElementById('crumbPaper');
      const sub = EXAM[wizardSubject];
      const subLabel = sub ? sub.label : wizardSubject;
      const allQs = buildQuestions(wizardSubject);
      const total = allQs.filter(q => q.source === 'practice').length;
      const hasSourcedPast = allQs.some(q => q.source === 'verified-past');
      const half = Math.max(5, Math.ceil(total / 2));
      crumb.innerHTML = `Stream: <span>${escHtml(STREAMS[selectedStream].label)}</span> \u00b7 Subject: <span>${escHtml(subLabel)}</span> \u00b7 Year: <span>${wizardYear} E.C.</span>` +
        (hasSourcedPast ? '' : ' <span class="coverage-gap-inline">' + escHtml(sourceGapLabel()) + '</span>');
      grid.innerHTML = '';

      const papers = [];
      {
        const pastQs = allQs.filter(q => q.source === 'verified-past' && q.examYear === wizardYear);
        if (pastQs.length) {
          papers.push({
            title: `${subLabel} \u2014 ${wizardYear} E.C. past paper`,
            meta: `${pastQs.length} past-paper questions \u00b7 published key`,
            badge: 'Start past paper', past: true
          });
        }
      }
      papers.push(
        {
          title: `${subLabel} \u2014 Full practice paper`,
          meta: `All ${total} questions \u00b7 ${Math.round(total * (formatCfg.minutes || 1))} min \u00b7 ${wizardYear} E.C. style`,
          badge: `Start ${MODES[examMode].label}`,
          limit: null
        },
        {
          title: `${subLabel} \u2014 Paper A`,
          meta: `First ${Math.min(half, total)} questions \u00b7 ${Math.round(Math.min(half, total) * (formatCfg.minutes || 1))} min`,
          badge: 'Start Paper A',
          limit: Math.min(half, total)
        },
        {
          title: `${subLabel} \u2014 Paper B`,
          meta: total > half
            ? `Remaining ${total - half} questions \u00b7 ${Math.round((total - half) * (formatCfg.minutes || 1))} min`
            : `Same bank (short set) \u00b7 ${Math.round(Math.min(10, total) * (formatCfg.minutes || 1))} min`,
          badge: 'Start Paper B',
          limit: total > half ? -(total - half) : Math.min(10, total) // negative = take from end
        },
        {
          title: `Quick set (10 questions)`,
          meta: `Up to 10 questions \u00b7 ${Math.round(Math.min(10, total) * (formatCfg.minutes || 1))} min`,
          badge: 'Start quick set',
          limit: 10
        }
      );

      papers.forEach((p, i) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'pick-card paper-card';
        card.innerHTML = `
      <h3>${escHtml(p.title)}</h3>
      <p>${escHtml(p.meta)}</p>
      <span class="badge">${escHtml(p.badge)} \u2192</span>`;
        card.onclick = () => startWizardPaper(p.limit, i, p.past);
        grid.appendChild(card);
      });
    }

    function startWizardPaper(limit, paperIndex, isPast) {
      if (!wizardSubject) return;
      // Build a scoped set: optionally trim questions for Paper A/B / quick.
      const all = buildQuestions(wizardSubject);
      let subset = isPast
        ? all.filter(q => q.source === 'verified-past' && q.examYear === wizardYear)
        : all.filter(q => q.source === 'practice'); // practice papers stay practice-only
      if (typeof limit === 'number') {
        if (limit < 0) subset = subset.slice(Math.max(0, subset.length + limit)); // from end
        else subset = subset.slice(0, limit);
      }
      // Temporarily inject a single-subject set via startExam, then override questions.
      startExam(wizardSubject, { mode: examMode, practiceYear: wizardYear || practiceYear });
      state.practiceYear = wizardYear || practiceYear;
      // A sourced past paper names its own source host, so the note stays
      // accurate whichever source a published set came from.
      const sourceHost = subset && subset[0] && subset[0].sourceUrl
        ? String(subset[0].sourceUrl).replace(/^https?:\/\//, '').split('/')[0]
        : 'the published source';
      const yearNote = isPast
        ? `${state.practiceYear} E.C. past paper (sourced from ${sourceHost}; answers from its published key)`
        : `${state.practiceYear} E.C. practice label (original bank, not an official past paper)`;
      if (subset.length && subset.length !== state.questions.length) {
        state.questions = subset.map((q, i) => ({ ...q, id: q.id || `${wizardSubject}-wiz-${i}` }));
        state.timeLeft = state.questions.length * (formatCfg.minutes || 1) * 60;
        state.deadline = Date.now() + state.timeLeft * 1000;
        state.answered = new Set();
        state.correctSet = new Set();
        state.userAnswers = {};
        state.flagged = new Set();
        state.current = 0;
        state.score = 0;
        // Reflect year in the exam subtitle
        const subEl = document.getElementById('examSub');
        if (subEl) {
          const note = effectiveFeedback() === 'deferred'
            ? 'Answers hidden until submission' : 'Immediate feedback enabled';
          subEl.textContent = `${note} \u2022 ${state.questions.length} questions \u2022 ${yearNote}`;
        }
        saveProgress();
        renderQuestion();
        updateTimerDisplay();
      } else {
        const subEl = document.getElementById('examSub');
        if (subEl && wizardYear) {
          subEl.textContent = (subEl.textContent || '') + ` \u2022 ${yearNote}`;
        }
      }
    }

    function renderFormats(noRevision) {
      const titleEl = document.getElementById('multiSubjectTitle');
      if (titleEl) {
        const titles = {
          practice: 'Multi-subject papers',
          mock: 'Multi-subject mock exams',
          revision: 'Multi-subject revision',
          adaptive: 'Multi-subject adaptive sets'
        };
        titleEl.textContent = titles[examMode] || 'Multi-subject papers';
      }
      const grid = document.getElementById('formatGrid');
      if (!grid) return;
      grid.innerHTML = '';
      const wrongQs = examMode === 'revision' ? incorrectIds().map(id => ALL_QUESTIONS[id]).filter(Boolean) : [];
      // Only show multi-subject papers that belong to the student's stream.
      // The other stream's paper is hidden so it can never be tagged "Your stream"
      // while a different stream is selected.
      Object.keys(EXAM_FORMATS).forEach(key => {
        if ((key === 'natural' || key === 'social') && key !== selectedStream) return;
        const fmt = EXAM_FORMATS[key];
        const isSel = selectedStream === key;
        let statsText, metaText, ctaText, isDisabled = false;
        const per = Number(formatCfg.minutes) || 1;
        if (examMode === 'revision') {
          const matched = fmt.all ? wrongQs : wrongQs.filter(q => fmt.subjects.includes(q.subjectKey));
          const mins = Math.round(matched.length * per);
          statsText = matched.length
            ? `${fmt.subjects.length} subjects \u2022 ${matched.length} missed \u2022 ~${pdDurationLabel(mins)}`
            : `${fmt.subjects.length} subjects \u2022 0 missed questions`;
          metaText = matched.length ? 'Immediate feedback on your missed items' : 'No missed questions in this set yet';
          ctaText = matched.length ? 'Revise mistakes \u2192' : 'Nothing to revise';
          isDisabled = matched.length === 0;
        } else if (examMode === 'adaptive') {
          const mins = Math.round(15 * per);
          statsText = `${fmt.subjects.length} subjects \u2022 15 adaptive questions \u2022 ~${pdDurationLabel(mins)}`;
          metaText = 'Adapts to weak topics \u2022 Easy \u2192 Medium \u2192 Hard';
          ctaText = 'Start adaptive \u2192';
        } else if (examMode === 'mock') {
          const qs = questionsForFormat(fmt);
          const mins = Math.round(qs.length * per);
          statsText = `${fmt.subjects.length} subjects \u2022 ${qs.length} questions \u2022 ${pdDurationLabel(mins)}`;
          metaText = 'Timed exam conditions \u2022 answers hidden until submit';
          ctaText = 'Start mock examination \u2192';
        } else {
          const qs = questionsForFormat(fmt);
          const mins = Math.round(qs.length * per);
          statsText = `${fmt.subjects.length} subjects \u2022 ${qs.length} questions \u2022 ${pdDurationLabel(mins)}`;
          metaText = fmt.all ? 'Extra practice across all subjects' : 'Immediate answers & explanations';
          ctaText = 'Start practice \u2192';
        }
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'format-card' + (isSel ? ' selected' : '') + (isDisabled ? ' disabled' : '');
        card.innerHTML = `
      <span class="format-card-head">
        <span class="format-card-title">${escHtml(fmt.label)}</span>
        ${isSel ? '<span class="format-stream-tag">Your stream</span>' : ''}
      </span>
      <span class="format-stats">${statsText}</span>
      <span class="meta">${metaText}</span>
      <span class="format-cta">${ctaText}</span>`;
        if (isDisabled) {
          card.disabled = true;
          card.setAttribute('aria-disabled', 'true');
        } else {
          card.onclick = () => startExam(key);
        }
        grid.appendChild(card);
      });
      const ps = document.getElementById('cfgPerSubject');
      const cm = document.getElementById('cfgMinutes');
      const cf = document.getElementById('cfgFeedback');
      const cy = document.getElementById('cfgYear');
      if (ps) ps.value = String(formatCfg.perSubject);
      if (cm) cm.value = String(formatCfg.minutes);
      if (cf) cf.value = feedbackCfg;
      if (cy) {
        cy.innerHTML = PRACTICE_YEARS.map(y => `<option value="${y}">${y} E.C.</option>`).join('');
        cy.value = String(practiceYear);
      }
    }

    function renderWizard() {
      const previousStep = lastRenderedWizardStep;
      const stepChanged = wizardStep !== previousStep;
      lastRenderedWizardStep = wizardStep;
      renderModeChips();

      const trail = document.getElementById('stepTrail');
      const isSpecialMode = examMode === 'revision' || examMode === 'adaptive';
      if (trail) trail.style.display = isSpecialMode ? 'none' : 'flex';
      if (!isSpecialMode) renderStepTrail();

      ['stepStream', 'stepSubject', 'stepYear', 'stepPaper', 'stepRevision', 'stepAdaptive'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.classList.remove('active', 'enter-forward', 'enter-back');
        }
      });

      if (examMode === 'revision') {
        const revEl = document.getElementById('stepRevision');
        if (revEl) revEl.classList.add('active');
        renderRevisionPanel();
      } else if (examMode === 'adaptive') {
        const adEl = document.getElementById('stepAdaptive');
        if (adEl) adEl.classList.add('active');
        renderAdaptivePanel();
      } else {
        ['stepStream', 'stepSubject', 'stepYear', 'stepPaper'].forEach((id, i) => {
          const el = document.getElementById(id);
          if (!el) return;
          const isActive = wizardStep === i + 1;
          el.classList.toggle('active', isActive);
          if (isActive && stepChanged) {
            el.classList.add(wizardStep > previousStep ? 'enter-forward' : 'enter-back');
          }
        });
        if (wizardStep === 1) renderStreams();
        if (wizardStep === 2) renderSubjectStep();
        if (wizardStep === 3) renderYearStep();
        if (wizardStep === 4) renderPaperStep();
      }
      const wiz = document.querySelector('.wizard-shell');
      if (wiz) {
        applyStaggeredEntrance(wiz, '.stream-card, .format-card, .pick-card');
        applyWalkIn(wiz, '.stream-card, .format-card, .pick-card');
        apply3DTilt(wiz);
        wiz.querySelectorAll('.flip-card[data-flip]').forEach(setupFlipCard);
      }

      // The multi-subject paper shortcuts are an alternative to the wizard.
      // Once the student has picked a stream (step 2 onward), hide them so the
      // page only shows the single path they chose. They come back if the
      // student returns to the stream step, or in Revision/Adaptive mode.
      const showSetup = isSpecialMode || wizardStep === 1;
      const setupHost = document.getElementById('dashSetup');
      if (setupHost) setupHost.style.display = showSetup ? '' : 'none';
      if (showSetup) renderFormats();

      // Hide the progress dashboard while the student is stepping through
      // exam selection (Subject / Year / Paper) or picking a Revision /
      // Adaptive set so nothing distracts them from starting the exam.
      const showDashboard = !isSpecialMode && wizardStep === 1;
      const dashHost = document.getElementById('dashTop');
      if (dashHost) dashHost.style.display = showDashboard ? '' : 'none';
    }

    // The hero statistics describe what this build actually serves, so they
    // are read from the published bank rather than hard-coded in the markup.
    function renderHeroStats() {
      const host = document.getElementById('heroStats');
      if (!host || typeof host.querySelectorAll !== 'function') return;
      const bank = typeof QUESTION_BANK !== 'undefined' ? QUESTION_BANK : null;
      const total = bank && Number.isInteger(bank.totalQuestions) ? bank.totalQuestions : 0;
      const subjects = bank && Array.isArray(bank.subjects) ? bank.subjects.length : 0;
      const values = {
        questions: String(total),
        subjects: String(subjects)
      };
      host.querySelectorAll('[data-stat]').forEach(node => {
        const key = node.getAttribute('data-stat');
        if (values[key] !== undefined) node.textContent = values[key];
      });

      // The published bank carries original practice questions only while no
      // written permission is on file, so the hero says exactly what it holds.
      const questionLabel = document.getElementById('heroQuestionsLabel');
      if (questionLabel) {
        questionLabel.textContent = sourceWithheld() ? 'original practice questions' : 'questions';
      }
    }

    function renderHome() {
      renderHeroStats();
      checkResumeBanner();
      renderDashboard();
      renderWizard();

      const notice = document.getElementById('revisionNotice');
      if (notice) notice.style.display = 'none';
    }

    // ===================== EXAM FLOW =====================
    function showExamScreen() {
      const modeNote = effectiveFeedback() === 'deferred'
        ? 'Answers hidden until submission'
        : 'Immediate feedback enabled';
      document.getElementById('examSubject').textContent =
        `${MODES[state.mode].label} \u2014 ${scopeLabel(state.scope)}`;
      document.getElementById('examSub').textContent =
        (state.adaptive
          ? `Adaptive set \u2022 starts at ${levelLabel(LEVEL_ORDER[state.adaptive.level])} \u2022 up to ${state.adaptive.target} questions`
          : `${modeNote} \u2022 ${state.questions.length} questions`) +
        (state.topicFocus ? ` \u2022 Focus: ${state.topicFocus}` : '') +
        (state.mode === 'mock' ? ' \u2022 Format not verified against an official paper' : '');
      withViewTransition(() => {
        document.getElementById('homeScreen').style.display = 'none';
        document.getElementById('resultScreen').style.display = 'none';
        const examEl = document.getElementById('examScreen');
        examEl.style.display = 'block';
        document.body.classList.add('exam-active');
        window.scrollTo(0, 0);
        wipeScreen(examEl);
        renderQuestion();
        updateTimerDisplay();
      });
      collapseNavGrid();
      armExamBackGuard();
    }

    function startExam(scope, opts) {
      opts = opts || {};
      clearProgress();
      const mode = MODES[opts.mode] ? opts.mode : examMode;
      examMode = mode;
      safeSet(MODE_KEY, mode);
      let questions, ctx = null, adaptiveStart = null;
      if (mode === 'adaptive') {
        ctx = createAdaptiveContext(scope, opts.target || 15);
        const first = pickAdaptiveQuestion(ctx);
        if (!first) return;
        questions = [first]; // the set grows one question at a time as you answer
        adaptiveStart = cloneAdaptiveForRetry(ctx);
      } else {
        const set = getExamSet(scope, mode, opts.topic);
        if (!set.questions.length) return;
        questions = set.questions;
      }
      // A caller may ask for a shorter run (the dashboard quick start does).
      if (opts.limit && questions.length > opts.limit) questions = questions.slice(0, opts.limit);
      const minutesPerQuestion = Number(formatCfg.minutes) || 1;
      state = {
        mode, scope: scope === 'full' ? 'full' : scope,
        topicFocus: opts.topic || null, adaptive: ctx, adaptiveStart,
        questions, current: 0,
        score: 0, answered: new Set(), correctSet: new Set(), userAnswers: {},
        flagged: new Set(),
        timeLeft: (ctx ? ctx.target : questions.length) * minutesPerQuestion * 60,
        deadline: 0, timerId: null, submitted: false, reason: '',
        practiceYear: opts.practiceYear || practiceYear,
        warmup: Boolean(opts.warmup),
        minutesPerQuestion,
        feedback: feedbackCfg
      };
      launchSession();
    }

    function launchSession() {
      showExamScreen();
      startTimer();
      saveProgress();
    }

    // Wall-clock deadline keeps the countdown accurate even if the browser throttles
    // timers or the tab is hidden -- an exam should not hand out extra time.
    function startTimer() {
      clearInterval(state.timerId);
      if (!Number.isFinite(state.deadline) || state.deadline <= 0) {
        state.deadline = Date.now() + state.timeLeft * 1000;
      } else {
        state.timeLeft = Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000));
      }
      state.timerId = setInterval(tick, 250);
      tick();
    }
    function tick() {
      if (state.submitted) return;
      state.timeLeft = Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000));
      updateTimerDisplay();
      if (state.timeLeft === 0) {
        clearInterval(state.timerId);
        state.timerId = null;
        finishExam('Time expired');
      }
    }
    function updateTimerDisplay() {
      const m = Math.floor(state.timeLeft / 60);
      const s = state.timeLeft % 60;
      const el = document.getElementById('timer');
      el.textContent = `${m}:${String(s).padStart(2, '0')}`;
      el.classList.toggle('low', state.timeLeft <= 30);
      el.classList.toggle('under-minute', state.timeLeft < 60);
      el.classList.toggle('final-ten', state.timeLeft <= 10);
    }

    function renderGrid() {
      const grid = document.getElementById('navGrid');
      grid.innerHTML = '';
      state.questions.forEach((q, i) => {
        const b = document.createElement('button');
        b.className = 'grid-q';
        if (i === state.current) b.classList.add('current');
        if (state.answered.has(i)) {
          if (state.mode === 'mock') b.classList.add('answered');
          else b.classList.add(state.userAnswers[i] === q.answer ? 'correct' : 'wrong');
        }
        if (state.flagged.has(i)) b.classList.add('flagged');
        b.textContent = i + 1;
        b.title = `Question ${i + 1}${state.answered.has(i) ? ' (answered)' : ' (unanswered)'}`;
        b.onclick = () => {
          state.current = i;
          saveProgress();
          renderQuestion();
        };
        grid.appendChild(b);
      });
      document.getElementById('navCount').textContent =
        `${state.answered.size} of ${state.questions.length} answered`;
    }

    function animateNavDot(index, animationClass) {
      const dot = document.getElementById('navGrid').children[index];
      if (dot) dot.classList.add(animationClass);
    }

    function renderQuestion() {
      const qCard = document.querySelector('#examScreen .q-card');
      if (qCard && !prefersReducedMotion()) {
        qCard.classList.remove('q-card-enter');
        void qCard.offsetWidth;
        qCard.classList.add('q-card-enter');
      }
      const q = state.questions[state.current];
      const total = state.questions.length;
      document.getElementById('qNum').textContent = state.adaptive
        ? `Adaptive question ${state.current + 1} (up to ${state.adaptive.target})`
        : (state.scope === 'full' ? `${q.subjectLabel} \u2014 ` : '') +
        `Question ${state.current + 1} of ${total}`;
      // The adaptive level badge is held back until the results screen.
      const diffClass = String(q.difficulty || 'Foundation').toLowerCase();
      document.getElementById('qMeta').innerHTML =
        `<span class="chip topic">${escHtml(q.topic)}</span>` +
        `<span class="chip ${diffClass}">${escHtml(questionLevelLabel(q))}</span>` +
        `<span class="chip source">${escHtml(q.sourceLabel)}</span>`;
      document.getElementById('qText').innerHTML = renderStemHtml(q.q);
      document.getElementById('progressBar').style.width =
        `${((state.current + 1) / (state.adaptive ? state.adaptive.target : total)) * 100}%`;
      const shownTotal = state.adaptive ? state.adaptive.target : total;
      const revealNow = effectiveFeedback() === 'immediate';
      document.getElementById('examScore').textContent = revealNow
        ? `Score: ${state.score} / ${shownTotal}`
        : `Answered: ${state.answered.size} / ${shownTotal}`;

      const optsDiv = document.getElementById('options');
      optsDiv.innerHTML = '';
      q.options.forEach((opt, i) => {
        const btn = document.createElement('button');
        btn.className = 'opt';
        btn.innerHTML = `<b>${LETTERS[i]}.</b> ${escHtml(opt)}`;
        if (!state.answered.has(state.current)) {
          btn.onclick = () => answer(i);
        } else if (!revealNow) {
          // With deferred feedback the choice is recorded but never marked
          // right/wrong until the set is submitted.
          if (state.userAnswers[state.current] === i) btn.classList.add('selected');
          btn.onclick = () => answer(i);
        } else {
          btn.disabled = true;
          if (i === q.answer) btn.classList.add('correct');
          else if (state.userAnswers[state.current] === i) btn.classList.add('wrong');
        }
        optsDiv.appendChild(btn);
      });

      const fb = document.getElementById('feedback');
      if (revealNow && state.answered.has(state.current)) {
        const ua = state.userAnswers[state.current];
        const ok = ua === q.answer;
        fb.className = 'feedback show ' + (ok ? 'correct' : 'wrong');
        fb.innerHTML = `
      <div class="verdict">${ok ? '\u2713 Correct!' : '\u2717 Incorrect.'}</div>
      <div class="answer-line"><b>Correct answer: ${LETTERS[q.answer]}. ${escHtml(q.options[q.answer])}</b></div>
      <div class="explain"><b>Explanation:</b> ${escHtml(q.explanation)}</div>`;
      } else if (!revealNow && state.answered.has(state.current)) {
        fb.className = 'feedback show deferred';
        fb.innerHTML = '<div class="mock-note">Answer recorded. Feedback is shown after submission.</div>';
      } else {
        fb.className = 'feedback';
        fb.innerHTML = '';
      }

      document.getElementById('prevBtn').style.visibility =
        state.current === 0 ? 'hidden' : 'visible';
      const atEnd = state.current === total - 1 &&
        (!state.adaptive || state.questions.length >= state.adaptive.target);
      const nextBtn = document.getElementById('nextBtn');
      nextBtn.textContent = atEnd ? 'Submit' : 'Next \u2192';
      if (atEnd) bounceInEl(nextBtn);
      document.getElementById('flagBtn').textContent =
        state.flagged.has(state.current) ? '\u2691 Flagged' : '\u2691 Flag';
      document.getElementById('flagBtn').classList.toggle(
        'is-flagged', state.flagged.has(state.current));
      const bmBtn = document.getElementById('bookmarkBtn');
      if (bmBtn) {
        const saved = isBookmarked(q.id);
        bmBtn.innerHTML = saved ? '&#x1F516; Saved' : '&#x1F516; Save';
        bmBtn.classList.toggle('is-bookmarked', saved);
        bmBtn.setAttribute('aria-pressed', saved ? 'true' : 'false');
      }
      const examTutorBtn = document.getElementById('examTutorBtn');
      if (examTutorBtn) {
        examTutorBtn.style.display = state.mode === 'mock' ? 'none' : 'inline-flex';
      }
      renderGrid();
    }

    function answer(i) {
      if (state.submitted || !state.questions[state.current]) return;
      const q = state.questions[state.current];
      const prev = state.userAnswers[state.current];
      const xpBefore = gamify.xp;
      if (prev !== undefined && prev === q.answer) {
        state.score--;
        state.correctSet.delete(state.current);
      }
      state.userAnswers[state.current] = i;
      state.answered.add(state.current);
      if (i === q.answer) { state.score++; state.correctSet.add(state.current); }
      recordAnswer(q, i);
      const xpEarned = gamify.xp - xpBefore;
      if (state.adaptive) updateAdaptiveAfterAnswer(q, i === q.answer);
      saveProgress();
      renderQuestion();
      const selectedOption = document.getElementById('options').children[i];
      if (selectedOption) {
        const settleClass = effectiveFeedback() !== 'immediate'
          ? 'settle-press'
          : (i === q.answer ? 'settle-correct' : 'settle-wrong');
        selectedOption.classList.add(settleClass);
        animateExamXpReward(selectedOption, xpBefore, xpEarned);
      }
      animateNavDot(state.current, 'answered-pop');
    }

    function nextQuestion() {
      if (state.adaptive && state.current === state.questions.length - 1 &&
        state.questions.length < state.adaptive.target) {
        const q = pickAdaptiveQuestion(state.adaptive);
        if (q) {
          state.questions.push(q);
          state.current = state.questions.length - 1;
          saveProgress();
          renderQuestion();
          return;
        }
      }
      if (state.current < state.questions.length - 1) {
        state.current++;
        saveProgress();
        renderQuestion();
      } else {
        confirmSubmit();
      }
    }
    function prevQuestion() {
      if (state.current > 0) {
        state.current--;
        saveProgress();
        renderQuestion();
      }
    }
    function toggleFlag() {
      const i = state.current;
      const isFlagging = !state.flagged.has(i);
      if (isFlagging) state.flagged.add(i);
      else state.flagged.delete(i);
      saveProgress();
      renderQuestion();
      if (isFlagging) animateNavDot(i, 'flag-lift');
    }

    // ---------- Back button ----------
    // The WebView keeps no history of its own, so the system back button closed
    // the app in the middle of an exam. A sentinel history entry sends that
    // press here instead, where the student is asked before anything closes.
    let examBackGuard = false;
    let examBackLeaving = false;

    function armExamBackGuard() {
      if (examBackGuard) return;
      try {
        // window.history, not history: this file keeps the exam history in a
        // variable of that name, which would shadow the browser's history.
        window.history.pushState({ g12ExamGuard: true }, '');
        examBackGuard = true;
      } catch (e) {
        examBackGuard = false;
      }
    }

    function disarmExamBackGuard() {
      if (!examBackGuard) return;
      examBackGuard = false;
      try {
        window.history.back();
      } catch (e) { /* ignore */ }
    }

    function confirmLeaveExam() {
      const submitted = Boolean(state && state.submitted);
      const title = document.getElementById('leaveExamModalTitle');
      const body = document.getElementById('leaveExamSummary');
      if (title) title.textContent = submitted ? 'Leave the results?' : 'Leave this exam?';
      if (body) {
        const total = state && state.questions ? state.questions.length : 0;
        const answered = state && state.answered ? state.answered.size : 0;
        body.textContent = submitted
          ? 'Your result is saved on this device. Leaving returns you to the subject list.'
          : `You have answered ${answered} of ${total} questions so far. Your answers are saved on this device, so you can pick the exam up again later.`;
      }
      openDialog('leaveExamModal');
    }

    function closeLeaveExamModal() { closeDialog('leaveExamModal'); }

    function keepWorking() { closeLeaveExamModal(); }

    function leaveExam() {
      closeLeaveExamModal();
      examBackLeaving = true;
      disarmExamBackGuard();
      navigateHomeFromHeader();
    }

    function guardedScreenVisible() {
      const examEl = document.getElementById('examScreen');
      const resultEl = document.getElementById('resultScreen');
      const examUp = Boolean(examEl && examEl.style && examEl.style.display !== 'none');
      const resultUp = Boolean(resultEl && resultEl.style && resultEl.style.display !== 'none');
      return examUp || resultUp;
    }

    // Called by the native Android shell before the system back gesture is
    // allowed to close the app. It returns true when the press was consumed.
    window.__onAndroidBack = function () {
      if (!guardedScreenVisible()) return false;
      confirmLeaveExam();
      return true;
    };

    window.addEventListener('popstate', function () {
      if (examBackLeaving) { examBackLeaving = false; return; }
      if (!examBackGuard) return;
      // The back press consumed the sentinel. Put it back so the app stays put
      // and ask before anything is closed.
      try {
        window.history.pushState({ g12ExamGuard: true }, '');
      } catch (e) { /* ignore */ }
      confirmLeaveExam();
    });

    // ---------- Submission ----------
    function confirmSubmit() {
      const total = state.questions.length;
      const answered = state.answered.size;
      const unanswered = total - answered;
      const flagged = state.flagged.size;
      document.getElementById('submitSummary').textContent =
        `You have answered ${answered} of ${total} questions. ` +
        (unanswered ? `${unanswered} unanswered.` : 'All questions answered.');
      document.getElementById('submitNote').textContent =
        flagged ? `${flagged} question${flagged === 1 ? '' : 's'} flagged for review. You can still go back before submitting.`
          : (unanswered ? 'You can go back and answer them, or submit anyway.' : 'Ready to finish.');
      openDialog('submitModal');
    }
    function closeSubmitModal() { closeDialog('submitModal'); }
    function doSubmit() { closeSubmitModal(); finishExam('Submitted'); }

    function finishExam(reason) {
      clearInterval(state.timerId);
      state.timerId = null;
      state.submitted = true;
      state.reason = reason;
      state.score = 0;
      state.correctSet = new Set();
      state.questions.forEach((q, i) => {
        if (state.userAnswers[i] === q.answer) { state.score++; state.correctSet.add(i); }
        else if (state.userAnswers[i] === undefined) recordOmission(q);
      });
      const key = state.scope + ':' + state.mode;
      const pct = Math.round((state.score / state.questions.length) * 100);
      const prev = bestScores[key];
      const personalBest = pct > (prev ? prev.pct : 0);
      if (!prev || personalBest) {
        bestScores[key] = { score: state.score, total: state.questions.length, pct };
        safeSet(SCORES_KEY, JSON.stringify(bestScores));
      }
      saveTrendSnapshot();
      saveResultRecord();
      // Finishing a set is worth points, and a clean sweep is worth more.
      awardXp(XP_EXAM + (pct === 100 ? XP_PERFECT : 0));
      pdAnnounceBadges(pdEvaluateBadges(pdBadgeContext(analytics())), true);
      clearProgress();
      showResults(reason, { personalBest, passed: pct >= PASS_PERCENT });
    }

    // ===================== RESULTS =====================
    function animateResultPresentation(score, total, pct) {
      const scoreEl = document.getElementById('resultScore');
      const pctEl = document.getElementById('resultPct');
      const ring = document.getElementById('resultRing');
      const ringFill = ring.querySelector('.pd-ring-fill');
      const ringLabel = ring.querySelector('.pd-ring-label b');
      const finalScore = score + ' / ' + total;
      const finalPct = pct + '% correct';
      const targetOffset = ringFill.dataset.off;
      const reduceMotion = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reduceMotion) {
        scoreEl.textContent = finalScore;
        pctEl.textContent = finalPct;
        ringLabel.textContent = pct + '%';
        ringFill.style.strokeDashoffset = targetOffset;
        return;
      }

      const started = performance.now();
      const duration = 1100;
      requestAnimationFrame(() => {
        ringFill.style.strokeDashoffset = targetOffset;
        function countFrame(now) {
          const progress = Math.min(1, (now - started) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          scoreEl.textContent = Math.round(score * eased) + ' / ' + total;
          const currentPct = Math.round(pct * eased);
          pctEl.textContent = currentPct + '% correct';
          ringLabel.textContent = currentPct + '%';
          if (progress < 1) requestAnimationFrame(countFrame);
          else {
            scoreEl.textContent = finalScore;
            pctEl.textContent = finalPct;
            ringLabel.textContent = pct + '%';
          }
        }
        requestAnimationFrame(countFrame);
      });
    }

    function showResults(reason, outcome) {
      const total = state.questions.length;
      const pct = Math.round((state.score / total) * 100);
      document.getElementById('examScreen').style.display = 'none';
      const resultEl = document.getElementById('resultScreen');
      resultEl.style.display = 'block';
      document.body.classList.remove('exam-active');
      window.scrollTo(0, 0);
      wipeScreen(resultEl);
      document.getElementById('resultTitle').textContent =
        `${state.practiceYear || practiceYear} E.C. practice \u00b7 ${MODES[state.mode].label} \u2014 ${scopeLabel(state.scope)} (${reason})`;
      document.getElementById('resultRing').innerHTML = pdRingSvg(pct, {
        size: 148, stroke: 12, color: pct >= PASS_PERCENT ? '#10B981' : '#F59E0B',
        label: '0%', sub: 'correct',
        aria: `Score ${state.score} of ${total}, ${pct}% correct`
      });
      document.getElementById('resultScore').textContent = `0 / ${total}`;
      document.getElementById('resultPct').textContent = '0% correct';
      animateResultPresentation(state.score, total, pct);
      renderResultXp();
      animateResultXp(state.xpAtStart || 0);
      const levelInfoEl = document.getElementById('resultLevelInfo');
      if (levelInfoEl) {
        if (state.adaptive) {
          levelInfoEl.style.display = 'block';
          levelInfoEl.textContent = `Level: ${levelLabel(LEVEL_ORDER[state.adaptive.level])} \u2022 Streak: ${state.adaptive.streak}`;
        } else {
          levelInfoEl.style.display = 'none';
          levelInfoEl.textContent = '';
        }
      }
      document.getElementById('retryBtn').textContent = `Retake in ${MODES[state.mode].label}`;

      // Score breakdown by subject (full exam) or by topic (single subject).
      const bw = document.getElementById('breakdownWrap');
      bw.style.display = 'block';
      const bd = document.getElementById('breakdown');
      bd.innerHTML = '';
      const map = {};
      state.questions.forEach((q, i) => {
        const k = state.scope === 'full' ? q.subjectLabel : q.topic;
        map[k] = map[k] || { score: 0, total: 0 };
        map[k].total++;
        if (state.correctSet.has(i)) map[k].score++;
      });
      Object.keys(map).sort().forEach(k => {
        const v = map[k];
        const div = document.createElement('div');
        div.innerHTML = `<span>${escHtml(k)}</span><b>${v.score}/${v.total} (${Math.round(v.score / v.total * 100)}%)</b>`;
        bd.appendChild(div);
      });

      let msg;
      if (pct >= 80) msg = 'Excellent! You are well prepared for this exam.';
      else if (pct >= PASS_PERCENT) msg = 'Good effort. Review the questions you missed below.';
      else if (pct >= 40) msg = 'Fair. Focus on the topics covered in the explanations below.';
      else msg = 'Keep studying \u2014 go through each explanation carefully and try again.';
      if (state.mode === 'mock') {
        msg += ' This was a mock examination: answers and explanations are now unlocked for review.';
      }
      document.getElementById('resultMsg').textContent = msg;

      // Personalised next step, derived from the answers just recorded.
      const recBox = document.getElementById('resultRec');
      const rec = buildRecommendation(analytics());
      if (rec.subjectKey) {
        recBox.style.display = 'block';
        recBox.innerHTML = `<h4>Recommended next step</h4><p>${escHtml(rec.text)}</p>
      <button class="btn btn-primary btn-3d" id="resultRecBtn">${escHtml(rec.button)}</button>`;
        const recBtn = document.getElementById('resultRecBtn');
        bounceInEl(recBtn);
        recBtn.onclick = () => {
          const topicOk = rec.topic && getExamSet(rec.subjectKey, rec.mode, rec.topic).questions.length > 0;
          startExam(rec.subjectKey, { mode: rec.mode, topic: topicOk ? rec.topic : null });
        };
      } else {
        recBox.style.display = 'none';
        recBox.innerHTML = '';
      }

      reviewFilter = 'all'; // Review every question after submission.
      document.getElementById('reviewControls').style.display = 'flex';
      const flaggedBtn = document.getElementById('btnFlagged');
      flaggedBtn.style.display = state.flagged.size ? '' : 'none';
      if (state.flagged.size) bounceInEl(flaggedBtn);
      updateReviewButtons();
      renderReviewList();

      const wrong = state.questions.filter((q, i) => state.userAnswers[i] !== q.answer).length;
      const reviseBtn = document.getElementById('reviseBtn');
      reviseBtn.style.display = wrong ? '' : 'none';
      if (wrong) bounceInEl(reviseBtn);
      document.querySelectorAll('#resultActionRow .btn').forEach(btn => {
        if (btn.style.display !== 'none') bounceInEl(btn);
      });
      if (state.warmup) {
        awardXp(25);
        pdToast('⚡', 'Warm-Up Complete!', '+25 bonus XP for finishing today\u2019s 5-question warm-up.', !pdCelebrateOk, 'badge-unlock');
        if (pdCelebrateOk) pdCelebrate(55);
      } else if (pct >= 100 || outcome.personalBest || outcome.passed) {
        pdCelebrate(pct >= 100 ? 90 : 80);
        if (pct >= 100 && pdCelebrateOk) burstConfetti(50);
        if (outcome.personalBest && resultHistory.length > 1) {
          pdToast('🏆', 'New personal best!', pct + '% on ' + scopeLabel(state.scope) + '.', false, 'badge-unlock');
        }
      }
    }

    function updateReviewButtons() {
      const ids = { all: 'btnAll', incorrect: 'btnIncorrect', unanswered: 'btnUnanswered', flagged: 'btnFlagged' };
      Object.entries(ids).forEach(([f, id]) => {
        document.getElementById(id).className = 'btn ' + (reviewFilter === f ? 'btn-primary' : 'btn-ghost');
      });
    }
    function setReviewFilter(f) {
      reviewFilter = f;
      updateReviewButtons();
      renderReviewList();
    }
    function renderStemHtml(text) {
      const raw = String(text || '');
      if (!raw.includes('\n|') && !raw.startsWith('|')) return escHtml(raw);
      const parseRow = (line) => {
        const t = line.trim();
        if (!t.startsWith('|') || !t.endsWith('|')) return null;
        return t.slice(1, -1).split('|').map(c => c.trim());
      };
      const isSep = (line) => {
        const cells = parseRow(line);
        return Boolean(cells && cells.length > 0 && cells.every(c => /^:?-{2,}:?$/.test(c)));
      };
      const lines = raw.split(/\r?\n/);
      const parts = [];
      let para = [];
      const flushPara = () => {
        const joined = para.join(' ').trim();
        if (joined) parts.push(`<p class="stem-p">${escHtml(joined)}</p>`);
        para = [];
      };
      let i = 0;
      while (i < lines.length) {
        const line = lines[i];
        if (!line.trim()) { flushPara(); i++; continue; }
        const header = parseRow(line);
        if (header && i + 1 < lines.length && isSep(lines[i + 1])) {
          flushPara();
          const cols = header.length;
          const rows = [];
          i += 2;
          while (i < lines.length) {
            const r = parseRow(lines[i]);
            if (!r) break;
            while (r.length < cols) r.push('');
            rows.push(r.slice(0, cols));
            i++;
          }
          const thead = `<thead><tr>${header.map(h => `<th scope="col">${escHtml(h)}</th>`).join('')}</tr></thead>`;
          const tbody = `<tbody>${rows.map(r => `<tr>${r.map(c => `<td>${escHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody>`;
          parts.push(`<div class="q-table-wrap" role="region" aria-label="Question data table" tabindex="0"><table class="q-table">${thead}${tbody}</table></div>`);
          continue;
        }
        para.push(line.trim());
        i++;
      }
      flushPara();
      return parts.join('');
    }

    function renderReviewList() {
      const list = document.getElementById('reviewList');
      list.innerHTML = '';
      let shown = 0;
      state.questions.forEach((q, i) => {
        const ua = state.userAnswers[i];
        const missed = ua === undefined || ua !== q.answer;
        if (reviewFilter === 'incorrect' && !missed) return;
        if (reviewFilter === 'unanswered' && ua !== undefined) return;
        if (reviewFilter === 'flagged' && !state.flagged.has(i)) return;
        shown++;
        const yourAns = ua !== undefined ? `${LETTERS[ua]}. ${q.options[ua]}` : 'Not answered';
        const item = document.createElement('div');
        item.className = 'review-item' + (state.flagged.has(i) ? ' flagged-review' : '');
        item.innerHTML = `
      ${state.scope === 'full' ? `<div class="rs">${escHtml(q.subjectLabel)}</div>` : ''}
      <div class="rq">Q${i + 1}. ${renderStemHtml(q.q)}</div>
      <div class="review-meta">${escHtml(q.topic)} &nbsp;\u2022&nbsp; ${escHtml(questionLevelLabel(q))} &nbsp;\u2022&nbsp; ${escHtml(q.sourceLabel)}${state.flagged.has(i) ? ' &nbsp;\u2022&nbsp; \u2691 Flagged' : ''}</div>
      <div class="ra">Your answer: ${escHtml(yourAns)} &nbsp;\u2022&nbsp; <b>Correct: ${LETTERS[q.answer]}. ${escHtml(q.options[q.answer])}</b></div>
      <div class="ra" style="margin-top:4px;">${escHtml(q.explanation)}</div>
      <div class="review-actions-row">
        <button class="btn btn-ghost tutor-review-btn" onclick="tutorForQuestion(${i})">Ask tutor about this question</button>
        <button class="btn btn-ghost tutor-review-btn ${isBookmarked(q.id) ? 'is-bookmarked' : ''}" onclick="toggleBookmark('${escHtml(q.id)}');renderReviewList();">${isBookmarked(q.id) ? '&#x1F516; Saved' : '&#x1F516; Save'}</button>
      </div>`;
        list.appendChild(item);
      });
      if (!shown) {
        list.innerHTML = '<p style="color:#5a6b7d; padding:10px 0;">Nothing to show for this filter.</p>';
      } else {
        applyStaggeredEntrance(list, '.review-item');
      }
    }

    function retryExam() {
      const prev = state;
      if (!prev || !Array.isArray(prev.questions) || !prev.questions.length) return;
      const ids = prev.questions.map(q => q && q.id);
      const { questions } = questionsFromIds(ids);
      if (!questions.length) return;
      const mode = MODES[prev.mode] ? prev.mode : 'practice';
      examMode = mode;
      safeSet(MODE_KEY, mode);
      const minutesRaw = Number(prev.minutesPerQuestion);
      const minutesPerQuestion = [0.5, 1, 2].includes(minutesRaw)
        ? minutesRaw : (Number(formatCfg.minutes) || 1);
      let adaptive = null, adaptiveStart = null;
      if (prev.adaptive) {
        adaptiveStart = cloneAdaptiveForRetry(prev.adaptiveStart || prev.adaptive);
        adaptive = cloneAdaptiveForRetry(prev.adaptiveStart || prev.adaptive);
        if (adaptiveStart) adaptiveStart.target = questions.length;
        if (adaptive) adaptive.target = questions.length;
      }
      const yearRaw = Number(prev.practiceYear);
      const sessionYear = PRACTICE_YEARS.includes(yearRaw) ? yearRaw : practiceYear;
      const feedback = ['mode', 'immediate', 'deferred'].includes(prev.feedback)
        ? prev.feedback : feedbackCfg;
      clearProgress();
      state = {
        mode,
        scope: prev.scope || 'full',
        topicFocus: prev.topicFocus || null,
        adaptive, adaptiveStart,
        questions, current: 0,
        score: 0, answered: new Set(), correctSet: new Set(), userAnswers: {},
        flagged: new Set(),
        timeLeft: questions.length * minutesPerQuestion * 60,
        deadline: 0, timerId: null, submitted: false, reason: '',
        practiceYear: sessionYear,
        warmup: Boolean(prev.warmup),
        minutesPerQuestion,
        feedback
      };
      launchSession();
    }
    function reviseWrong() {
      examMode = 'revision';
      safeSet(MODE_KEY, examMode);
      startExam('full');
    }
    function shareExamResult() {
      const total = state.questions ? state.questions.length : 0;
      const pct = total ? Math.round((state.score / total) * 100) : 0;
      const subj = state.scope === 'full' ? 'Full Entrance Exam' : (EXAM[state.scope] ? EXAM[state.scope].label : state.scope);
      const text = `I scored ${pct}% (${state.score}/${total}) on Grade 12 ${subj} — can you beat me? 🎓`;
      if (navigator.share) {
        navigator.share({ title: 'Grade 12 Entrance Exam Result', text }).catch(() => { });
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          pdToast('📤', 'Result copied!', text, false);
        }).catch(() => {
          pdToast('📤', 'Shareable result', text, false);
        });
      } else {
        pdToast('📤', 'Shareable result', text, false);
      }
    }

    function navigateHomeFromHeader(event) {
      if (event && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button === 1)) {
        return true;
      }
      if (event && typeof event.preventDefault === 'function') event.preventDefault();

      closeAllDialogs();
      document.querySelectorAll('.modal-backdrop, .modal-overlay').forEach(el => {
        if (el && el.style && el.style.display && el.style.display !== 'none') {
          el.style.display = 'none';
        }
      });

      const examEl = document.getElementById('examScreen');
      const resultEl = document.getElementById('resultScreen');
      const homeEl = document.getElementById('homeScreen');
      const inExam = examEl && examEl.style.display !== 'none';

      if (inExam) {
        clearInterval(state.timerId);
        if (typeof saveProgress === 'function') saveProgress();
      } else {
        clearInterval(state.timerId);
      }
      // Home is reached here, so the back button no longer needs a guard.
      disarmExamBackGuard();

      if (!inExam) {
        wizardStep = 1;
        wizardSubject = null;
        wizardYear = null;
      }

      if (homeEl && homeEl.style.display !== 'none' && !inExam && (!resultEl || resultEl.style.display === 'none')) {
        renderHome();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return false;
      }

      withViewTransition(() => {
        if (resultEl) resultEl.style.display = 'none';
        if (examEl) examEl.style.display = 'none';
        if (homeEl) {
          homeEl.style.display = 'block';
          document.body.classList.remove('exam-active');
          window.scrollTo(0, 0);
          wipeScreen(homeEl);
        }
        renderHome();
      });
      return false;
    }

    function goHome() {
      clearInterval(state.timerId);
      clearProgress();
      disarmExamBackGuard();
      withViewTransition(() => {
        document.getElementById('resultScreen').style.display = 'none';
        document.getElementById('examScreen').style.display = 'none';
        const homeEl = document.getElementById('homeScreen');
        homeEl.style.display = 'block';
        document.body.classList.remove('exam-active');
        window.scrollTo(0, 0);
        wipeScreen(homeEl);
        renderHome();
      });
      applyPendingAppUpdate();
    }

    // A newer build of the app is waiting in the service worker. Reload as soon
    // as no exam is on screen; a running exam is never interrupted.
    function appIsBusy() {
      const exam = document.getElementById('examScreen');
      const results = document.getElementById('resultScreen');
      return Boolean((exam && getComputedStyle(exam).display !== 'none') ||
        (results && getComputedStyle(results).display !== 'none'));
    }

    function applyPendingAppUpdate() {
      if (!pendingAppReload) return;
      if (appIsBusy()) return;
      pendingAppReload = false;
      location.reload();
    }

    // ---------- Motion & 3D Helpers ----------
    function prefersReducedMotion() {
      return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function withViewTransition(fn) {
      if (!prefersReducedMotion() && typeof document.startViewTransition === 'function') {
        const transition = document.startViewTransition(fn);
        // A skipped transition (for example after a viewport resize) still
        // applies fn; ready rejects on skip, so absorb it to avoid noise.
        if (transition && transition.ready) transition.ready.catch(() => { });
      } else {
        fn();
      }
    }

    function applyStaggeredEntrance(container, selector) {
      if (!container || prefersReducedMotion()) return;
      const items = container.querySelectorAll(selector);
      items.forEach((el, idx) => {
        el.style.setProperty('--stagger-i', Math.min(idx, 18));
        el.classList.add('card-stagger');
      });
    }

    function apply3DTilt(root) {
      if (!root || prefersReducedMotion()) return;
      if (!window.matchMedia || !window.matchMedia('(hover: hover)').matches) return;
      const cards = root.querySelectorAll('.pd-tile, .pd-badge, .subject-card, .full-exam-card, .stream-card, .format-card, .pick-card');
      cards.forEach(card => {
        if (card.classList.contains('disabled') || card.dataset.tiltBound) return;
        card.dataset.tiltBound = '1';
        card.classList.add('tilt-3d');
        let rafId = 0;
        let lastEvent = null;
        card.addEventListener('mousemove', e => {
          lastEvent = e;
          if (rafId) return;
          rafId = requestAnimationFrame(() => {
            rafId = 0;
            if (!lastEvent) return;
            const r = card.getBoundingClientRect();
            if (!r.width || !r.height) return;
            const px = (lastEvent.clientX - r.left) / r.width;
            const py = (lastEvent.clientY - r.top) / r.height;
            const rx = ((0.5 - py) * 9).toFixed(2);
            const ry = ((px - 0.5) * 9).toFixed(2);
            card.style.setProperty('--rx', rx + 'deg');
            card.style.setProperty('--ry', ry + 'deg');
            card.style.setProperty('--ty', '-4px');
            card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
            card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
            card.style.setProperty('--glare-o', '1');
          });
        });
        card.addEventListener('mouseleave', () => {
          lastEvent = null;
          if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
          card.style.removeProperty('--rx');
          card.style.removeProperty('--ry');
          card.style.removeProperty('--ty');
          card.style.setProperty('--glare-o', '0');
        });
      });
    }

    function animateDashboardNumbers(host) {
      if (!host || prefersReducedMotion()) return;
      const duration = 650;
      const started = performance.now();
      const targets = [];
      host.querySelectorAll('.pd-tile-body b').forEach(el => {
        const raw = (el.textContent || '').trim();
        const match = raw.match(/^(\d+)(%?)$/);
        if (!match) return;
        const end = parseInt(match[1], 10);
        if (end <= 0) return;
        targets.push({ el, end, suffix: match[2] });
      });
      if (!targets.length) return;
      function step(now) {
        const t = Math.min(1, (now - started) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        targets.forEach(item => {
          item.el.textContent = Math.round(item.end * eased) + item.suffix;
        });
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    // ---------- Movement / Flip / Jump Helpers ----------

    // Apply staggered "walk-in" entrance to a list/grid
    function applyWalkIn(container, selector, baseDelayMs = 70) {
      if (!container || prefersReducedMotion()) return;
      const items = container.querySelectorAll(selector);
      items.forEach((el, i) => {
        el.classList.add('walk-item', `w${((i % 5) + 1)}`);
      });
    }

    // Trigger a one-off flip-in entrance (call after inserting HTML)
    function flipIn(el, dir = 'x') {
      if (!el || prefersReducedMotion()) return;
      el.classList.add('flip-in');
      if (dir === 'y') el.classList.add('y');
      el.addEventListener('animationend', () => {
        el.classList.remove('flip-in', 'y');
      }, { once: true });
    }

    // Trigger jump on level-up / badge unlock
    function jumpEl(el) {
      if (!el || prefersReducedMotion()) return;
      el.classList.add('badge-jump');
      el.addEventListener('animationend', () => el.classList.remove('badge-jump'), { once: true });
    }

    // Page-wipe transition when switching major screens
    function wipeScreen(el) {
      if (!el || prefersReducedMotion()) return;
      el.classList.remove('page-wipe');
      void el.offsetWidth;
      el.classList.add('page-wipe');
      el.addEventListener('animationend', () => el.classList.remove('page-wipe'), { once: true });
    }

    // Bounce-in entrance for action buttons when they appear
    function bounceInEl(el) {
      if (!el || prefersReducedMotion()) return;
      el.classList.remove('bounce-in');
      void el.offsetWidth;
      el.classList.add('bounce-in');
      el.addEventListener('animationend', () => el.classList.remove('bounce-in'), { once: true });
    }

    // Make a card click-flippable (toggle .is-flipped)
    function setupFlipCard(card) {
      if (!card || card.dataset.flipBound) return;
      card.dataset.flipBound = '1';
      card.addEventListener('click', () => {
        card.classList.toggle('is-flipped');
      });
    }

    // Confetti burst for celebrations (level up, perfect score)
    function burstConfetti(count = 40) {
      if (prefersReducedMotion()) return;
      const layer = document.createElement('div');
      layer.className = 'confetti';
      document.body.appendChild(layer);
      const colors = ['#fcd34d', '#818cf8', '#38bdf8', '#10b981', '#f472b6'];
      for (let i = 0; i < count; i++) {
        const p = document.createElement('div');
        p.className = 'confetti-piece';
        p.style.left = Math.random() * 100 + 'vw';
        p.style.background = colors[Math.floor(Math.random() * colors.length)];
        p.style.animationDelay = (Math.random() * 0.4) + 's';
        p.style.animationDuration = (1 + Math.random() * 1.2) + 's';
        layer.appendChild(p);
      }
      setTimeout(() => layer.remove(), 1600);
    }

    // Reduced-motion toggle check hook (call this in render functions)
    function respectsReducedMotion() {
      return prefersReducedMotion();
    }

    // ---------- Init ----------
    (function init() {
      checkStoragePersistence();
      var savedUiTheme = safeGet(UI_THEME_KEY);
      var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      applyUiTheme(savedUiTheme || (prefersDark ? 'dark' : 'light'), false);
      applyActiveTheme();
      updateBookmarkBadge();
      renderHome();
      document.addEventListener('keydown', function (e) {
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if (e.key === 'Escape') {
          if (dialogStack.length) {
            if (typeof e.preventDefault === 'function') e.preventDefault();
            closeTopDialog();
          }
          return;
        }
        if (e.key === 'Tab' && dialogStack.length) {
          trapDialogFocus(e);
          return;
        }
        if (dialogStack.length) return;
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.ctrlKey || e.metaKey || e.altKey) return;
        const examEl = document.getElementById('examScreen');
        if (!examEl || examEl.style.display !== 'block' || state.submitted) return;
        const k = e.key.toLowerCase();
        if (k === '1' || k === 'a') { answer(0); }
        else if (k === '2' || k === 'b') { answer(1); }
        else if (k === '3' || k === 'c') { answer(2); }
        else if (k === '4' || k === 'd') { answer(3); }
        else if (e.key === 'ArrowRight' || k === 'n') { nextQuestion(); }
        else if (e.key === 'ArrowLeft' || k === 'p') { prevQuestion(); }
        else if (k === 'f') { toggleFlag(); }
        else if (k === 's') { toggleBookmarkCurrent(); }
      });
      if (typeof window.finishStartupSplash === 'function') window.finishStartupSplash();
      // The signed APK is served from the site, not bundled into the app. The
      // links stay hidden inside the app itself, where downloading an APK
      // makes no sense, and appear on the website.
      const runningNative = Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
      if (!runningNative) {
        document.querySelectorAll('[data-apk-download]').forEach(link => link.removeAttribute('hidden'));
      }
      if ('serviceWorker' in navigator && location.protocol !== 'file:') {
        navigator.serviceWorker.register('./service-worker.js').catch(() => { });
        navigator.serviceWorker.addEventListener('message', (event) => {
          const data = event.data || {};
          if (data.type === 'REQUEST_STATE') {
            const channel = event.ports && event.ports[0];
            if (channel) channel.postMessage({ state: appIsBusy() ? 'busy' : 'idle' });
            return;
          }
          if (data.type !== 'APP_UPDATED') return;
          pendingAppReload = true;
          applyPendingAppUpdate();
        });
      }
    })();
