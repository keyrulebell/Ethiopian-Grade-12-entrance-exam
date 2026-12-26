'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const {
  findBrowser, startStaticServer, launchBrowser, pressKey, delay
} = require('./helpers/edge-cdp.cjs');

const root = path.resolve(__dirname, '..');
const browserPath = findBrowser();

// The served bank carries only the temari.et questions while no written
// permission is on file, so coverage assertions follow the permission record.
const permissionRecord = JSON.parse(
  fs.readFileSync(path.join(root, 'docs', 'source-permission.json'), 'utf8'));
const pastPapersPublished = permissionRecord.status === 'granted';

function readConstant(source, name) {
  const match = new RegExp(`const ${name} = '([^']+)';`).exec(source);
  assert.ok(match, `service-worker.js must declare ${name}`);
  return match[1];
}

const serviceWorkerSource = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
const SHELL_CACHE = readConstant(serviceWorkerSource, 'SHELL_CACHE_NAME');
const BANK_CACHE = readConstant(serviceWorkerSource, 'BANK_CACHE_NAME');
const EXPECTED_SHELL_PATHS = [
  '/', '/app.js', '/assets/apple-touch-icon.png', '/assets/favicon-32.png',
  // The typefaces are bundled and precached, so the app opens offline with
  // its own fonts and never asks a font host for them.
  '/assets/fonts/fonts.css', '/assets/fonts/inter-latin.woff2', '/assets/fonts/outfit-latin.woff2',
  '/assets/hidden-sa-monogram.png', '/assets/ic_launcher.png',
  '/assets/icon-192.png', '/assets/icon-512.png',
  '/assets/icon-maskable-192.png', '/assets/icon-maskable-512.png',
  '/icon.svg', '/index.html', '/manifest.json', '/styles.css', '/tutor.js'
].sort();

async function navigateToApp(cdp, url) {
  await cdp.evaluate(`(() => { window.__navMarker = 'before'; return true; })()`).catch(() => {});
  await cdp.send('Page.navigate', { url });
  await cdp.waitForExpression(`(() => {
    if (window.__navMarker) return false;
    if (document.readyState !== 'complete') return false;
    if (typeof startExam !== 'function') return false;
    const home = document.getElementById('homeScreen');
    if (!home || getComputedStyle(home).display === 'none') return false;
    if (document.getElementById('startupSplash')) return false;
    return true;
  })()`, `app loaded at ${url}`, 20000);
}

async function reloadApp(cdp) {
  await cdp.evaluate(`(() => { window.__reloadMarker = 'before'; return true; })()`);
  await cdp.send('Page.reload', { ignoreCache: false });
  await cdp.waitForExpression(`(() => {
    if (window.__reloadMarker) return false;
    if (document.readyState !== 'complete') return false;
    if (typeof startExam !== 'function') return false;
    const home = document.getElementById('homeScreen');
    if (!home || getComputedStyle(home).display === 'none') return false;
    if (document.getElementById('startupSplash')) return false;
    return true;
  })()`, 'app loaded after reload', 20000);
}

async function layoutReport(cdp) {
  return cdp.evaluate(`(() => {
    const vw = window.innerWidth;
    const doc = document.documentElement;
    const boxes = {};
    const addBoxes = (key, selector) => {
      const els = [...document.querySelectorAll(selector)].filter(el => {
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return false;
        const style = getComputedStyle(el);
        return style.display !== 'none' && style.visibility !== 'hidden';
      });
      if (!els.length) return;
      const rects = els.map(el => el.getBoundingClientRect());
      boxes[key] = {
        count: els.length,
        minLeft: Math.min(...rects.map(r => r.left)),
        maxRight: Math.max(...rects.map(r => r.right))
      };
    };
    addBoxes('headerInner', '.header-inner');
    addBoxes('homeSections', '#homeScreen .landing-hero, #homeScreen .wizard-shell, #homeScreen #dashSetup');
    addBoxes('wizardShell', '.wizard-shell');
    addBoxes('activePanel', '.wizard-panel.active');
    addBoxes('activeCards', '.wizard-panel.active .pick-card');
    addBoxes('homeControls', '#homeScreen button, #homeScreen a');
    addBoxes('examBar', '#examScreen .exam-bar');
    addBoxes('examQCard', '#examScreen .q-card');
    addBoxes('examOptions', '#examScreen #options button');
    addBoxes('examNavButtons', '#examScreen .nav-row button');
    addBoxes('resultCard', '#resultScreen .result-card');
    addBoxes('resultButtons', '#resultScreen #resultActionRow button');
    return {
      vw,
      innerWidth: window.innerWidth,
      docScrollWidth: doc.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      overflow: Math.max(doc.scrollWidth, document.body.scrollWidth) - vw,
      boxes
    };
  })()`);
}

function assertNoHorizontalOverflow(report, label) {
  assert.ok(report.vw >= 360 && report.vw <= 420,
    `${label}: expected a 390px mobile viewport, got ${report.vw}px`);
  assert.ok(report.overflow <= 1,
    `${label}: page overflows horizontally by ${report.overflow}px ` +
    `(documentElement ${report.docScrollWidth}px, body ${report.bodyScrollWidth}px, viewport ${report.vw}px)`);
}

function assertBoxesFit(report, keys, label) {
  for (const key of keys) {
    const box = report.boxes[key];
    if (!box) continue;
    assert.ok(box.minLeft >= -1, `${label}: ${key} starts off-screen at ${box.minLeft.toFixed(1)}px`);
    assert.ok(box.maxRight <= report.vw + 1,
      `${label}: ${key} extends to ${box.maxRight.toFixed(1)}px beyond the ${report.vw}px viewport`);
  }
}

async function headerCompactReport(cdp) {
  return cdp.evaluate(`(() => {
    const header = document.querySelector('.header');
    const actions = document.querySelector('.header-actions');
    const buttons = [...actions.querySelectorAll('button')].map(btn => {
      const rect = btn.getBoundingClientRect();
      const label = btn.querySelector('.header-btn-label');
      return {
        id: btn.id,
        ariaLabel: btn.getAttribute('aria-label') || '',
        top: rect.top,
        left: rect.left,
        right: rect.right,
        height: rect.height,
        labelDisplay: label ? getComputedStyle(label).display : null
      };
    });
    return {
      vw: window.innerWidth,
      docScrollWidth: document.documentElement.scrollWidth,
      headerHeight: header.getBoundingClientRect().height,
      buttons
    };
  })()`);
}

const BLOCKED_STORAGE_SCRIPT = `window.__smokeErrors = [];
window.addEventListener('error', function (event) {
  if (event && event.target === window) {
    window.__smokeErrors.push(String(event.message || (event.error && event.error.message) || 'window error'));
  }
});
try {
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    get: function () { throw new DOMException('Storage access denied', 'SecurityError'); }
  });
} catch (error) {
  window.__smokeErrors.push('failed to block storage: ' + error);
}`;

test('browser smoke: blocked storage startup, mobile layout, keyboard controls, and elapsed resume', {
  skip: !browserPath && 'No Edge/Chrome browser found; set EDGE_PATH or BROWSER_PATH.',
  timeout: 120000
}, async () => {
  const server = await startStaticServer(root);
  let browser = null;
  try {
    browser = await launchBrowser({ browserPath });
    const cdp = browser.cdp;
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390, height: 844, deviceScaleFactor: 1, mobile: true
    });

    // ---------- Blocked-storage startup and in-memory exam ----------
    const { identifier: blockedScriptId } = await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: BLOCKED_STORAGE_SCRIPT
    });
    await navigateToApp(cdp, server.origin + '/');

    const blocked = await cdp.evaluate(`(() => {
      const home = document.getElementById('homeScreen');
      let storageBlocked = false;
      try { localStorage.getItem('probe'); } catch (error) { storageBlocked = true; }
      return {
        errors: window.__smokeErrors.slice(),
        storageBlocked,
        homeDisplay: getComputedStyle(home).display,
        homeWidth: home.getBoundingClientRect().width,
        mode: examMode,
        stream: selectedStream,
        feedback: feedbackCfg,
        year: practiceYear,
        format: { perSubject: formatCfg.perSubject, minutes: formatCfg.minutes },
        bankSize: Object.keys(ALL_QUESTIONS).length,
        bankTotal: QUESTION_BANK.totalQuestions,
        bannerDisplay: getComputedStyle(document.getElementById('resumeBanner')).display
      };
    })()`);
    assert.equal(blocked.storageBlocked, true, 'the test must actually block localStorage');
    assert.deepEqual(blocked.errors, [], 'no uncaught startup errors when storage is blocked');
    assert.notEqual(blocked.homeDisplay, 'none');
    assert.ok(blocked.homeWidth > 100);
    assert.equal(blocked.mode, 'practice');
    assert.equal(blocked.stream, 'natural');
    assert.equal(blocked.feedback, 'mode');
    assert.equal(blocked.year, 2018);
    assert.deepEqual(blocked.format, { perSubject: 10, minutes: 1 });
    // The served bank is whatever the source-permission record allows: the full
    // bank once permission is on file, the original practice questions only while
    // it is withheld. It must load offline-ready and match what the page reports.
    assert.ok(blocked.bankSize > 0, `question bank should load offline-ready, got ${blocked.bankSize}`);
    assert.equal(blocked.bankSize, blocked.bankTotal);
    assert.equal(blocked.bannerDisplay, 'none');

    const blockedExam = await cdp.evaluate(`(() => {
      try {
        formatCfg = { perSubject: 10, minutes: 1 };
        startExam('mathematics', { mode: 'practice', limit: 2 });
        answer(state.questions[0].answer);
        nextQuestion();
        answer(state.questions[1].answer);
        nextQuestion();
        const modalOpen = getComputedStyle(document.getElementById('submitModal')).display !== 'none';
        doSubmit();
        let stored = 'missing';
        try { stored = localStorage.getItem('ee_progress_v2'); } catch (error) { stored = 'blocked'; }
        return {
          thrown: null,
          errors: window.__smokeErrors.slice(),
          modalOpen,
          resultVisible: getComputedStyle(document.getElementById('resultScreen')).display !== 'none',
          resultScore: document.getElementById('resultScore').textContent,
          score: state.score,
          total: state.questions.length,
          submitted: state.submitted,
          stored
        };
      } catch (error) {
        return { thrown: String(error && (error.stack || error)) };
      }
    })()`);
    assert.equal(blockedExam.thrown, null, `in-memory exam threw with blocked storage: ${blockedExam.thrown}`);
    assert.deepEqual(blockedExam.errors, []);
    assert.equal(blockedExam.modalOpen, true);
    assert.equal(blockedExam.resultVisible, true);
    assert.equal(blockedExam.resultScore, '2 / 2');
    assert.equal(blockedExam.score, 2);
    assert.equal(blockedExam.total, 2);
    assert.equal(blockedExam.submitted, true);
    assert.equal(blockedExam.stored, 'blocked');

    await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: blockedScriptId });
    await navigateToApp(cdp, server.origin + '/');

    // ---------- Mobile layout on the home screen and wizard ----------
    const homeLayout = await layoutReport(cdp);
    assertNoHorizontalOverflow(homeLayout, 'home screen');
    assertBoxesFit(homeLayout, ['headerInner', 'homeSections', 'wizardShell', 'activePanel', 'activeCards', 'homeControls'],
      'home screen');
    assert.ok(homeLayout.boxes.activeCards && homeLayout.boxes.activeCards.count >= 2,
      'stream picker cards should be visible on the first wizard step');

    const stepStream = await cdp.evaluate(`(() => {
      const card = [...document.querySelectorAll('#streamPickGrid .pick-card')]
        .find(el => /Natural Science/i.test(el.textContent || ''));
      if (!card) return { clicked: false };
      card.click();
      const active = document.querySelector('.wizard-panel.active');
      return { clicked: true, activeId: active && active.id, year: practiceYear };
    })()`);
    assert.equal(stepStream.clicked, true);
    assert.equal(stepStream.activeId, 'stepSubject');
    const subjectLayout = await layoutReport(cdp);
    assertNoHorizontalOverflow(subjectLayout, 'subject step');
    assertBoxesFit(subjectLayout, ['activePanel', 'activeCards', 'wizardShell'], 'subject step');
    assert.ok(subjectLayout.boxes.activeCards && subjectLayout.boxes.activeCards.count >= 5);

    const subjectCoverage = await cdp.evaluate(`(() => {
      const cards = [...document.querySelectorAll('#subjectPickGrid .pick-card')];
      const info = cards.map(card => ({
        title: ((card.querySelector('h3') || {}).textContent || '').trim(),
        coverage: card.dataset.coverage,
        className: card.className,
        text: (card.textContent || '').replace(/\\s+/g, ' ').trim()
      }));
      return {
        count: info.length,
        civics: info.find(card => /Civics/i.test(card.title)) || null,
        biology: info.find(card => /Biology/i.test(card.title)) || null,
        practiceOnly: info.filter(card => card.coverage === 'practice-only').length
      };
    })()`);
    assert.ok(subjectCoverage.civics, 'the Civics subject card should be visible');
    assert.equal(subjectCoverage.civics.coverage, 'practice-only');
    assert.match(subjectCoverage.civics.className, /practice-only/);
    assert.match(subjectCoverage.civics.text, /21 questions/);
    assert.match(subjectCoverage.civics.text, /21 original practice/);
    assert.doesNotMatch(subjectCoverage.civics.text, /0 sourced past-paper/,
      'a subject card should not advertise a zero count as if it were a defect');
    if (pastPapersPublished) {
      assert.equal(subjectCoverage.practiceOnly, 1, 'only Civics should be marked practice-only');
    } else {
      assert.equal(subjectCoverage.practiceOnly, subjectCoverage.count,
        'every subject on show is practice-only while the sourced papers are not published');
      assert.doesNotMatch(subjectCoverage.civics.text, /temari/i,
        'a subject card must not point at an outside source');
    }
    const outsideLinks = await cdp.evaluate(`[...document.querySelectorAll('a[href]')]
      .map(a => a.getAttribute('href'))
      .filter(h => /temari[.]et/i.test(h))`);
    assert.deepEqual(outsideLinks, [],
      'the app must not link to an outside source');
    assert.ok(subjectCoverage.biology, 'the Biology subject card should be visible');
    if (pastPapersPublished) {
      assert.equal(subjectCoverage.biology.coverage, 'practice-and-sourced-past');
      assert.match(subjectCoverage.biology.text, /sourced past-paper/);
    } else {
      assert.equal(subjectCoverage.biology.coverage, 'practice-only');
    }

    const civicsWizard = await cdp.evaluate(`(() => {
      const card = [...document.querySelectorAll('#subjectPickGrid .pick-card')]
        .find(el => /Civics/i.test((el.querySelector('h3') || {}).textContent || ''));
      if (!card) return { clicked: false };
      card.click();
      const active = document.querySelector('.wizard-panel.active');
      const crumb = document.getElementById('crumbYear').textContent;
      const pills = [...document.querySelectorAll('#yearPickGrid .year-practice-pill')]
        .map(el => (el.textContent || '').trim());
      const yearCount = document.querySelectorAll('#yearPickGrid .year-card').length;
      const stepId = active && active.id;
      wizardGo(2);
      return {
        clicked: true,
        stepId,
        crumb,
        yearCount,
        pillCount: pills.length,
        practiceOnlyLabels: pills.filter(text => /Practice set only/i.test(text)).length
      };
    })()`);
    assert.equal(civicsWizard.clicked, true);
    assert.equal(civicsWizard.stepId, 'stepYear');
    assert.match(civicsWizard.crumb, /Original practice only/);
    assert.doesNotMatch(civicsWizard.crumb, /temari/i,
      'the wizard crumb must not point at an outside source');
    assert.ok(civicsWizard.yearCount >= 5);
    assert.ok(civicsWizard.pillCount > 0);
    assert.equal(civicsWizard.practiceOnlyLabels, civicsWizard.pillCount,
      'Civics year cards must be labelled practice set only');

    const stepSubject = await cdp.evaluate(`(() => {
      const card = [...document.querySelectorAll('#subjectPickGrid .pick-card')]
        .find(el => /Biology/i.test((el.querySelector('h3') || {}).textContent || ''));
      if (!card) return { clicked: false };
      card.click();
      const active = document.querySelector('.wizard-panel.active');
      return { clicked: true, activeId: active && active.id };
    })()`);
    assert.equal(stepSubject.clicked, true);
    assert.equal(stepSubject.activeId, 'stepYear');
    const yearLayout = await layoutReport(cdp);
    assertNoHorizontalOverflow(yearLayout, 'year step');
    assertBoxesFit(yearLayout, ['activePanel', 'activeCards', 'wizardShell'], 'year step');
    assert.ok(yearLayout.boxes.activeCards && yearLayout.boxes.activeCards.count >= 5);

    const stepYear = await cdp.evaluate(`(() => {
      const card = [...document.querySelectorAll('#yearPickGrid .year-card')]
        .find(el => ((el.querySelector('.year-num') || {}).textContent || '').trim() === '2017');
      if (!card) return { clicked: false };
      card.click();
      const active = document.querySelector('.wizard-panel.active');
      const titles = [...document.querySelectorAll('#paperPickGrid .paper-card')]
        .map(el => (el.querySelector('h3') || {}).textContent || '');
      return {
        clicked: true,
        activeId: active && active.id,
        titles,
        hasQuickSet: titles.some(title => /Quick set/i.test(title)),
        hasPastPaper: titles.some(title => /past paper/i.test(title))
      };
    })()`);
    assert.equal(stepYear.clicked, true);
    assert.equal(stepYear.activeId, 'stepPaper');
    assert.equal(stepYear.hasQuickSet, true);
    // A past-paper card only exists while the sourced papers are published.
    assert.equal(stepYear.hasPastPaper, pastPapersPublished);
    const paperLayout = await layoutReport(cdp);
    assertNoHorizontalOverflow(paperLayout, 'paper step');
    assertBoxesFit(paperLayout, ['activePanel', 'activeCards', 'wizardShell'], 'paper step');
    assert.ok(paperLayout.boxes.activeCards &&
      paperLayout.boxes.activeCards.count >= (pastPapersPublished ? 4 : 3));

    const started = await cdp.evaluate(`(() => {
      const card = [...document.querySelectorAll('#paperPickGrid .paper-card')]
        .find(el => /Quick set/i.test((el.querySelector('h3') || {}).textContent || ''));
      if (!card) return { clicked: false };
      card.click();
      return {
        clicked: true,
        examVisible: getComputedStyle(document.getElementById('examScreen')).display !== 'none',
        total: state.questions.length,
        scope: state.scope,
        mode: state.mode,
        year: state.practiceYear,
        subject: document.getElementById('examSubject').textContent
      };
    })()`);
    assert.equal(started.clicked, true);
    assert.equal(started.examVisible, true);
    assert.ok(started.total > 0 && started.total <= 10, `Quick set should be a small set, got ${started.total}`);
    assert.equal(started.scope, 'biology');
    assert.equal(started.mode, 'practice');
    assert.equal(started.year, 2017);
    assert.match(started.subject, /Practice/i);
    assert.match(started.subject, /Biology/i);
    const examLayout = await layoutReport(cdp);
    assertNoHorizontalOverflow(examLayout, 'exam screen');
    assertBoxesFit(examLayout, ['examBar', 'examQCard', 'examOptions', 'examNavButtons'], 'exam screen');
    assert.ok(examLayout.boxes.examOptions && examLayout.boxes.examOptions.count === 4,
      'all four options should be visible and fit the mobile viewport');

    // ---------- Keyboard controls ----------
    await cdp.evaluate(`(() => {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      return true;
    })()`);
    await pressKey(cdp, '1');
    let keys = await cdp.evaluate(`({
      current: state.current,
      answer: state.userAnswers[state.current],
      answered: [...state.answered]
    })`);
    assert.equal(keys.answer, 0, 'pressing 1 selects option A');
    assert.deepEqual(keys.answered, [0]);

    await pressKey(cdp, 'ArrowRight');
    assert.equal(await cdp.evaluate('state.current'), 1, 'ArrowRight moves to the next question');
    await pressKey(cdp, 'b');
    assert.equal(await cdp.evaluate('state.userAnswers[1]'), 1, 'pressing b selects option B');
    await pressKey(cdp, 'n');
    assert.equal(await cdp.evaluate('state.current'), 2, 'n moves forward');
    await pressKey(cdp, 'p');
    assert.equal(await cdp.evaluate('state.current'), 1, 'p moves back');

    await pressKey(cdp, 'f');
    assert.equal(await cdp.evaluate('state.flagged.has(1)'), true, 'f flags the current question');
    assert.match(await cdp.evaluate(`document.getElementById('flagBtn').textContent`), /Flagged/i);
    await pressKey(cdp, 'f');
    assert.equal(await cdp.evaluate('state.flagged.has(1)'), false, 'f toggles the flag off');
    await pressKey(cdp, 'f');
    assert.equal(await cdp.evaluate('state.flagged.has(1)'), true);

    await pressKey(cdp, 's');
    assert.equal(await cdp.evaluate('isBookmarked(state.questions[1].id)'), true, 's saves the current question');
    assert.equal(await cdp.evaluate(`document.getElementById('bookmarkBtn').getAttribute('aria-pressed')`), 'true');
    const savedBookmarkId = await cdp.evaluate('state.questions[1].id');
    let storedBookmarks = JSON.parse(await cdp.evaluate(`localStorage.getItem('ee_bookmarks_v1')`));
    assert.ok(storedBookmarks.includes(savedBookmarkId));
    await pressKey(cdp, 's');
    assert.equal(await cdp.evaluate('isBookmarked(state.questions[1].id)'), false);
    await pressKey(cdp, 's');
    assert.equal(await cdp.evaluate('isBookmarked(state.questions[1].id)'), true, 's can re-save the bookmark');

    // Typing inside an input must not answer or navigate.
    await cdp.evaluate(`(() => {
      const input = document.createElement('input');
      input.id = 'smokeTmpInput';
      input.type = 'text';
      document.body.appendChild(input);
      input.focus();
      return document.activeElement === input;
    })()`);
    await pressKey(cdp, '4');
    keys = await cdp.evaluate(`({
      tag: document.activeElement && document.activeElement.tagName,
      answer: state.userAnswers[1],
      current: state.current
    })`);
    assert.equal(keys.tag, 'INPUT');
    assert.equal(keys.answer, 1, 'typing 4 in an input must not change the selected answer');
    assert.equal(keys.current, 1);
    await cdp.evaluate(`(() => {
      const input = document.getElementById('smokeTmpInput');
      if (input) input.remove();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      return true;
    })()`);

    // Modifier-key shortcuts are ignored.
    const modified = await cdp.evaluate(`(() => {
      const event = new KeyboardEvent('keydown', { key: '3', altKey: true, bubbles: true, cancelable: true });
      document.dispatchEvent(event);
      return { answer: state.userAnswers[1], current: state.current };
    })()`);
    assert.equal(modified.answer, 1);
    assert.equal(modified.current, 1);

    // Open modals suppress exam shortcuts; Escape closes them.
    await cdp.evaluate(`confirmSubmit()`);
    assert.equal(await cdp.evaluate(`getComputedStyle(document.getElementById('submitModal')).display !== 'none'`), true);
    await pressKey(cdp, '3');
    await pressKey(cdp, 'ArrowRight');
    keys = await cdp.evaluate(`({ answer: state.userAnswers[1], current: state.current, answered2: state.answered.has(2) })`);
    assert.equal(keys.answer, 1, 'shortcuts inside an open modal must not answer');
    assert.equal(keys.current, 1, 'shortcuts inside an open modal must not navigate');
    assert.equal(keys.answered2, false);
    await pressKey(cdp, 'Escape');
    assert.equal(await cdp.evaluate(`getComputedStyle(document.getElementById('submitModal')).display === 'none'`), true,
      'Escape closes the submit modal');
    await pressKey(cdp, 'n');
    assert.equal(await cdp.evaluate('state.current'), 2, 'navigation works again after Escape');
    await pressKey(cdp, '3');
    assert.equal(await cdp.evaluate('state.userAnswers[2]'), 2, 'number keys work again after Escape');

    // Escape also closes the bookmarks modal.
    await cdp.evaluate(`openBookmarksModal()`);
    assert.equal(await cdp.evaluate(`getComputedStyle(document.getElementById('bookmarksModal')).display !== 'none'`), true);
    await pressKey(cdp, 'Escape');
    assert.equal(await cdp.evaluate(`getComputedStyle(document.getElementById('bookmarksModal')).display === 'none'`), true);
    assert.equal(await cdp.evaluate(`getComputedStyle(document.getElementById('examScreen')).display !== 'none'`), true);

    // ---------- Resume after navigating away and reloading ----------
    const beforeAway = await cdp.evaluate(`(() => {
      const saved = JSON.parse(localStorage.getItem('ee_progress_v2'));
      return {
        ids: state.questions.map(q => q.id),
        current: state.current,
        deadline: saved.deadline,
        savedCurrent: saved.current,
        savedIds: saved.questionIds,
        savedFlagged: saved.flagged,
        savedAnswers: saved.userAnswers
      };
    })()`);
    assert.deepEqual(beforeAway.savedIds, beforeAway.ids);
    assert.equal(beforeAway.savedCurrent, 2);
    assert.deepEqual(beforeAway.savedFlagged, [1]);

    await cdp.evaluate(`document.querySelector('.header-brand').click()`);
    await cdp.waitForExpression(`(() => {
      const home = document.getElementById('homeScreen');
      const banner = document.getElementById('resumeBanner');
      return home && getComputedStyle(home).display !== 'none' &&
        getComputedStyle(banner).display !== 'none';
    })()`, 'home screen resume banner after leaving exam', 10000);
    const bannerText = await cdp.evaluate(`document.getElementById('resumeText').textContent`);
    assert.match(bannerText, /unfinished exam/i);
    assert.match(bannerText, /question 3 of/i);
    assert.match(bannerText, /3 answered/i);
    const homeAfterAway = await layoutReport(cdp);
    assertNoHorizontalOverflow(homeAfterAway, 'home with resume banner');
    assertBoxesFit(homeAfterAway, ['homeSections', 'wizardShell', 'homeControls'], 'home with resume banner');

    await reloadApp(cdp);
    await cdp.waitForExpression(`getComputedStyle(document.getElementById('resumeBanner')).display !== 'none'`,
      'resume banner after reload', 10000);
    const reloadedBanner = await cdp.evaluate(`document.getElementById('resumeText').textContent`);
    assert.match(reloadedBanner, /unfinished exam/i);
    assert.match(reloadedBanner, /question 3 of/i);

    const afterReload = await cdp.evaluate(`(() => {
      const saved = JSON.parse(localStorage.getItem('ee_progress_v2'));
      return {
        saved,
        beforeStateSubmitted: state.submitted,
        beforeTotal: state.questions.length
      };
    })()`);
    assert.deepEqual(afterReload.saved.questionIds, beforeAway.ids);
    assert.equal(afterReload.saved.current, 2);
    assert.equal(afterReload.saved.deadline, beforeAway.deadline);

    // Pull the saved deadline closer to simulate elapsed time away.
    const shortened = await cdp.evaluate(`(() => {
      const saved = JSON.parse(localStorage.getItem('ee_progress_v2'));
      const deadline = Date.now() + 2500;
      saved.deadline = deadline;
      saved.timeLeft = 3;
      localStorage.setItem('ee_progress_v2', JSON.stringify(saved));
      return { deadline, ids: saved.questionIds, current: saved.current };
    })()`);
    await delay(700);
    const resumed = await cdp.evaluate(`(() => {
      const button = document.querySelector('#resumeBanner .rb-actions button');
      if (!button) return { clicked: false };
      button.click();
      return {
        clicked: true,
        examVisible: getComputedStyle(document.getElementById('examScreen')).display !== 'none',
        deadline: state.deadline,
        timeLeft: state.timeLeft,
        current: state.current,
        ids: state.questions.map(q => q.id),
        answered: [...state.answered],
        flagged: [...state.flagged],
        bookmarked: isBookmarked(state.questions[1].id),
        submitted: state.submitted,
        timer: document.getElementById('timer').textContent
      };
    })()`);
    assert.equal(resumed.clicked, true);
    assert.equal(resumed.examVisible, true);
    assert.equal(resumed.deadline, shortened.deadline, 'resume must keep the saved absolute deadline');
    assert.ok(resumed.timeLeft <= 2 && resumed.timeLeft >= 1,
      `resume should deduct elapsed time (expected 1-2s left, got ${resumed.timeLeft}s)`);
    assert.deepEqual(resumed.ids, beforeAway.ids, 'resume restores the exact question IDs');
    assert.equal(resumed.current, 2);
    assert.deepEqual(resumed.answered, [0, 1, 2]);
    assert.deepEqual(resumed.flagged, [1]);
    assert.equal(resumed.bookmarked, true);
    assert.equal(resumed.submitted, false);
    assert.match(resumed.timer, /^0:0[1-2]$/);

    await cdp.waitForExpression(`state.submitted === true && state.reason === 'Time expired' &&
      getComputedStyle(document.getElementById('resultScreen')).display !== 'none'`,
      'countdown to expire and show results', 8000);
    const expired = await cdp.evaluate(`({
      reason: state.reason,
      submitted: state.submitted,
      score: state.score,
      total: state.questions.length,
      title: document.getElementById('resultTitle').textContent,
      saved: localStorage.getItem('ee_progress_v2'),
      resultVisible: getComputedStyle(document.getElementById('resultScreen')).display !== 'none'
    })`);
    assert.equal(expired.reason, 'Time expired');
    assert.equal(expired.submitted, true);
    assert.equal(expired.resultVisible, true);
    assert.match(expired.title, /Time expired/i);
    assert.equal(expired.total, beforeAway.ids.length);
    assert.equal(expired.saved, null, 'progress must be cleared after expiry');

    const resultLayout = await layoutReport(cdp);
    assertNoHorizontalOverflow(resultLayout, 'results screen');
    assertBoxesFit(resultLayout, ['resultCard', 'resultButtons'], 'results screen');
  } finally {
    if (browser) await browser.close();
    await server.close();
  }
});

test('browser smoke: offline service-worker start, scoped caches, and a live worker update', {
  skip: !browserPath && 'No Edge/Chrome browser found; set EDGE_PATH or BROWSER_PATH.',
  timeout: 120000
}, async () => {
  const server = await startStaticServer(root);
  let browser = null;
  try {
    browser = await launchBrowser({ browserPath });
    const cdp = browser.cdp;
    await navigateToApp(cdp, server.origin + '/');

    await cdp.waitForExpression(`(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.getRegistration();
      return !!(reg && reg.active && reg.active.state === 'activated' &&
        navigator.serviceWorker.controller);
    })()`, 'service worker install, activate, and claim', 25000);

    const initial = await cdp.evaluate(`(async () => {
      const list = async name => {
        const cache = await caches.open(name);
        return (await cache.keys()).map(request => new URL(request.url).pathname).sort();
      };
      return {
        keys: (await caches.keys()).sort(),
        shell: await list(${JSON.stringify(SHELL_CACHE)}),
        bank: await list(${JSON.stringify(BANK_CACHE)}),
        controllerUrl: navigator.serviceWorker.controller && navigator.serviceWorker.controller.scriptURL,
        registeredScope: (await navigator.serviceWorker.getRegistration()).scope
      };
    })()`);
    assert.deepEqual(initial.keys, [BANK_CACHE, SHELL_CACHE].sort(),
      'only the current shell and bank caches should exist');
    assert.deepEqual(initial.shell, EXPECTED_SHELL_PATHS);
    assert.deepEqual(initial.bank, ['/questions.js'], 'the bank cache holds only questions.js');
    assert.ok(!initial.shell.includes('/questions.js'), 'the shell cache must not contain the bank');
    assert.ok(!initial.shell.some(file => /app\\.js|styles\\.css|index\\.html/.test(file)) &&
      initial.bank.every(file => file === '/questions.js'));
    assert.equal(initial.controllerUrl, server.origin + '/service-worker.js');
    assert.equal(initial.registeredScope, server.origin + '/');

    // ---------- Offline reload and offline exam start ----------
    const requestsBeforeOffline = server.requests.length;
    // CDP offline emulation covers the page target only; the worker target can
    // still reach the server, so shut the server down for workers too.
    server.goOffline();
    await cdp.send('Network.emulateNetworkConditions', {
      offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0, connectionType: 'none'
    });
    await reloadApp(cdp);
    assert.equal(server.requests.length, requestsBeforeOffline,
      'an offline reload must be served by the service worker, not the server');

    // A missing script/image request while offline must fail as a network
    // error, never silently resolve with the cached HTML app shell.
    const offlineSubresource = await cdp.evaluate(`(async () => {
      try {
        const response = await fetch('/offline-missing-script.js?probe=1', { cache: 'no-store' });
        const text = await response.text();
        return {
          rejected: false,
          status: response.status,
          type: response.type,
          looksLikeHtml: /<!doctype html/i.test(text)
        };
      } catch (error) {
        return { rejected: true, name: error && error.name };
      }
    })()`);
    assert.equal(offlineSubresource.rejected, true,
      'offline subresource requests must reject instead of receiving app HTML: ' +
      JSON.stringify(offlineSubresource));

    const offlineStart = await cdp.evaluate(`(() => {
      try {
        formatCfg = { perSubject: 10, minutes: 1 };
        startExam('biology', { mode: 'practice', limit: 3 });
        const total = state.questions.length;
        const answer0 = state.questions[0].answer;
        answer(answer0);
        nextQuestion();
        const answered0 = state.answered.has(0);
        return {
          thrown: null,
          controller: !!(navigator.serviceWorker && navigator.serviceWorker.controller),
          title: document.title,
          bankSize: Object.keys(ALL_QUESTIONS).length,
          bankTotal: QUESTION_BANK.totalQuestions,
          homeDisplay: getComputedStyle(document.getElementById('homeScreen')).display,
          examVisible: getComputedStyle(document.getElementById('examScreen')).display !== 'none',
          total,
          answer0,
          selected: state.userAnswers[0],
          answered0,
          current: state.current
        };
      } catch (error) {
        return { thrown: String(error && (error.stack || error)) };
      }
    })()`);
    assert.equal(offlineStart.thrown, null, `offline exam start threw: ${offlineStart.thrown}`);
    assert.equal(offlineStart.controller, true);
    assert.match(offlineStart.title, /Ethiopian Grade 12/);
    // The served bank is whatever the source-permission record allows: the
    // full bank once permission is on file, the original practice questions
    // only while it is withheld. Either way the page must serve what it says.
    assert.ok(offlineStart.bankSize > 0);
    assert.equal(offlineStart.bankSize, offlineStart.bankTotal);
    assert.equal(offlineStart.homeDisplay, 'none');
    assert.equal(offlineStart.examVisible, true);
    assert.equal(offlineStart.total, 3);
    assert.equal(offlineStart.answered0, true);
    assert.equal(offlineStart.selected, offlineStart.answer0);
    assert.equal(offlineStart.current, 1);

    // ---------- Back online: ship a new worker with new cache names ----------
    server.goOnline();
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1, connectionType: 'wifi'
    });
    await delay(200);

    const NEW_SHELL_CACHE = 'g12-entrance-shell-0123456789ab';
    const NEW_BANK_CACHE = 'g12-entrance-bank-ba9876543210';
    let updatedServiceWorker = serviceWorkerSource
      .replace(/const SHELL_CACHE_NAME = '[^']+';/, `const SHELL_CACHE_NAME = '${NEW_SHELL_CACHE}';`)
      .replace(/const BANK_CACHE_NAME = '[^']+';/, `const BANK_CACHE_NAME = '${NEW_BANK_CACHE}';`);
    updatedServiceWorker += `
// browser-smoke-test update marker
self.addEventListener('message', function (event) {
  if (event.data === 'smoke-version' && event.ports && event.ports[0]) {
    event.ports[0].postMessage(SHELL_CACHE_NAME + '|' + BANK_CACHE_NAME);
  }
});
`;
    assert.notEqual(updatedServiceWorker, serviceWorkerSource);
    server.setServiceWorkerOverride(updatedServiceWorker);

    const update = await cdp.evaluate(`(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) return { error: 'no registration' };
      const askVersion = worker => new Promise(resolve => {
        if (!worker) return resolve(null);
        const channel = new MessageChannel();
        const timer = setTimeout(() => resolve(null), 400);
        channel.port1.onmessage = event => { clearTimeout(timer); resolve(event.data); };
        try { worker.postMessage('smoke-version', [channel.port2]); }
        catch (error) { clearTimeout(timer); resolve(null); }
      });
      const beforeKeys = (await caches.keys()).sort();
      try {
        await reg.update();
      } catch (error) {
        return { error: 'update threw: ' + String(error && (error.message || error)) };
      }
      const deadline = Date.now() + 25000;
      let keys = (await caches.keys()).sort();
      let controllerVersion = null;
      while (Date.now() < deadline) {
        keys = (await caches.keys()).sort();
        const basicReady = keys.includes(${JSON.stringify(NEW_SHELL_CACHE)}) &&
          keys.includes(${JSON.stringify(NEW_BANK_CACHE)}) &&
          !reg.installing && !reg.waiting &&
          reg.active && reg.active.state === 'activated';
        if (basicReady) {
          controllerVersion = await askVersion(navigator.serviceWorker.controller);
          if (controllerVersion === ${JSON.stringify(NEW_SHELL_CACHE + '|' + NEW_BANK_CACHE)}) break;
        }
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      return {
        beforeKeys,
        keys,
        controllerVersion,
        activeState: reg.active && reg.active.state,
        installing: !!reg.installing,
        waiting: !!reg.waiting,
        controller: !!navigator.serviceWorker.controller
      };
    })()`);
    assert.equal(update.error, undefined, update.error);
    assert.deepEqual(update.beforeKeys, [BANK_CACHE, SHELL_CACHE].sort());
    assert.deepEqual(update.keys, [NEW_BANK_CACHE, NEW_SHELL_CACHE].sort(),
      'activating the updated worker must remove stale app caches');
    assert.equal(update.controllerVersion, NEW_SHELL_CACHE + '|' + NEW_BANK_CACHE,
      'the updated worker must control the page');
    assert.equal(update.activeState, 'activated');
    assert.equal(update.controller, true);
    assert.equal(update.installing, false);
    assert.equal(update.waiting, false);

    const updatedCaches = await cdp.evaluate(`(async () => {
      const list = async name => {
        const cache = await caches.open(name);
        return (await cache.keys()).map(request => new URL(request.url).pathname).sort();
      };
      return {
        shell: await list(${JSON.stringify(NEW_SHELL_CACHE)}),
        bank: await list(${JSON.stringify(NEW_BANK_CACHE)})
      };
    })()`);
    assert.deepEqual(updatedCaches.shell, EXPECTED_SHELL_PATHS);
    assert.deepEqual(updatedCaches.bank, ['/questions.js']);

    // The updated worker must serve an offline reload from its new caches.
    const requestsBeforeSecondOffline = server.requests.length;
    server.goOffline();
    await cdp.send('Network.emulateNetworkConditions', {
      offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0, connectionType: 'none'
    });
    await reloadApp(cdp);
    assert.equal(server.requests.length, requestsBeforeSecondOffline,
      'the second offline reload must also be served by the worker cache');

    const afterUpdate = await cdp.evaluate(`(async () => ({
      keys: (await caches.keys()).sort(),
      controller: !!(navigator.serviceWorker && navigator.serviceWorker.controller),
      title: document.title,
      bankSize: Object.keys(ALL_QUESTIONS).length,
      bankTotal: QUESTION_BANK.totalQuestions,
      homeVisible: getComputedStyle(document.getElementById('homeScreen')).display !== 'none',
      examVisible: getComputedStyle(document.getElementById('examScreen')).display !== 'none'
    }))()`);
    assert.deepEqual(afterUpdate.keys, [NEW_BANK_CACHE, NEW_SHELL_CACHE].sort());
    assert.equal(afterUpdate.controller, true);
    assert.match(afterUpdate.title, /Ethiopian Grade 12/);
    assert.ok(afterUpdate.bankSize > 0);
    assert.equal(afterUpdate.bankSize, afterUpdate.bankTotal);
    assert.equal(afterUpdate.homeVisible, true);
    assert.equal(afterUpdate.examVisible, false);
  } finally {
    if (browser) await browser.close();
    await server.close();
  }
});

test('browser smoke: narrow header, keyboard format cards, live feedback, dialog focus and PWA links', {
  skip: !browserPath && 'No Edge/Chrome browser found; set EDGE_PATH or BROWSER_PATH.',
  timeout: 120000
}, async () => {
  const server = await startStaticServer(root);
  let browser = null;
  try {
    browser = await launchBrowser({ browserPath });
    const cdp = browser.cdp;
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 320, height: 640, deviceScaleFactor: 1, mobile: true
    });
    await navigateToApp(cdp, server.origin + '/');

    // ---------- Narrow header fits on one compact row ----------
    for (const width of [320, 360, 390, 480]) {
      if (width !== 320) {
        await cdp.send('Emulation.setDeviceMetricsOverride', {
          width, height: width === 360 ? 720 : 844, deviceScaleFactor: 1, mobile: true
        });
        await delay(100);
      }
      const header = await headerCompactReport(cdp);
      assert.equal(header.vw, width);
      assert.ok(header.docScrollWidth <= width + 1,
        `header at ${width}px overflows horizontally: ${header.docScrollWidth}px`);
      assert.ok(header.headerHeight <= 130,
        `header at ${width}px should stay compact, got ${header.headerHeight}px`);
      assert.ok(header.buttons.length >= 5, 'all header controls should be present');
      const rowTop = header.buttons[0].top;
      for (const btn of header.buttons) {
        assert.ok(btn.left >= -0.5 && btn.right <= width + 0.5,
          `${btn.id || 'header button'} at ${width}px extends beyond the viewport [${btn.left}, ${btn.right}]`);
        assert.ok(btn.height >= 34, `${btn.id || 'header button'} should keep a 34px+ touch target`);
        assert.ok(Math.abs(btn.top - rowTop) <= 1.5,
          `${btn.id || 'header button'} should stay on the same row at ${width}px`);
        if (btn.labelDisplay !== null) {
          assert.equal(btn.labelDisplay, 'none',
            `${btn.id || 'header button'} labels should collapse on narrow screens`);
        }
        assert.ok(btn.ariaLabel.trim().length > 0,
          `${btn.id || 'header button'} must keep an accessible name when its label is hidden`);
      }
    }

    // ---------- PWA links and manifest are exposed by the loaded page ----------
    const pwa = await cdp.evaluate(`(async () => {
      const manifestLink = document.querySelector('link[rel="manifest"]');
      const apple = document.querySelector('link[rel="apple-touch-icon"]');
      const favicon = document.querySelector('link[rel="icon"][type="image/png"]');
      const manifest = await (await fetch('manifest.json')).json();
      return {
        manifestHref: manifestLink && manifestLink.getAttribute('href'),
        appleHref: apple && apple.getAttribute('href'),
        appleSizes: apple && apple.getAttribute('sizes'),
        faviconHref: favicon && favicon.getAttribute('href'),
        display: manifest.display,
        icons: manifest.icons.map(icon => ({
          src: icon.src, sizes: icon.sizes, type: icon.type, purpose: icon.purpose
        }))
      };
    })()`);
    assert.equal(pwa.manifestHref, 'manifest.json');
    assert.equal(pwa.appleHref, 'assets/apple-touch-icon.png');
    assert.equal(pwa.appleSizes, '180x180');
    assert.equal(pwa.faviconHref, 'assets/favicon-32.png');
    assert.equal(pwa.display, 'standalone');
    assert.ok(pwa.icons.some(i => i.src === './assets/icon-192.png' && i.sizes === '192x192' && i.type === 'image/png'));
    assert.ok(pwa.icons.some(i => i.src === './assets/icon-512.png' && i.sizes === '512x512' && i.type === 'image/png'));
    assert.ok(pwa.icons.some(i => i.src === './assets/icon-maskable-192.png' && i.purpose === 'maskable'));
    assert.ok(pwa.icons.some(i => i.src === './assets/icon-maskable-512.png' && i.purpose === 'maskable'));

    // ---------- Multi-subject format cards are real keyboard-operable buttons ----------
    const cards = await cdp.evaluate(`(() => {
      const nodes = [...document.querySelectorAll('#formatGrid .format-card')];
      const first = nodes[0];
      if (first) {
        first.scrollIntoView({ block: 'center' });
        first.focus();
      }
      return {
        count: nodes.length,
        allButtons: nodes.every(el => el.tagName === 'BUTTON' && el.type === 'button'),
        disabled: nodes.filter(el => el.disabled).length,
        firstFocused: Boolean(first && document.activeElement === first),
        ctaTexts: nodes.map(el => ((el.querySelector('.format-cta') || {}).textContent || '').trim())
      };
    })()`);
    assert.ok(cards.count >= 2, `expected multi-subject format cards, found ${cards.count}`);
    assert.equal(cards.allButtons, true, 'format cards must be native buttons');
    assert.equal(cards.disabled, 0);
    assert.equal(cards.firstFocused, true);
    assert.ok(cards.ctaTexts.every(text => /Start practice/i.test(text)),
      'practice format cards should expose their action text');

    await pressKey(cdp, 'Enter');
    await cdp.waitForExpression(
      `getComputedStyle(document.getElementById('examScreen')).display !== 'none'`,
      'exam started from the keyboard-focused format card', 10000);
    const startedByKeyboard = await cdp.evaluate(`({
      visible: getComputedStyle(document.getElementById('examScreen')).display !== 'none',
      mode: state.mode,
      total: state.questions.length,
      feedback: effectiveFeedback()
    })`);
    assert.equal(startedByKeyboard.visible, true);
    assert.equal(startedByKeyboard.mode, 'practice');
    assert.ok(startedByKeyboard.total > 1);

    // ---------- Feedback live region is persistent and announced ----------
    const liveBefore = await cdp.evaluate(`(() => {
      const fb = document.getElementById('feedback');
      const style = getComputedStyle(fb);
      return {
        role: fb.getAttribute('role'),
        live: fb.getAttribute('aria-live'),
        atomic: fb.getAttribute('aria-atomic'),
        relevant: fb.getAttribute('aria-relevant'),
        display: style.display,
        height: fb.getBoundingClientRect().height,
        text: (fb.textContent || '').trim(),
        className: fb.className
      };
    })()`);
    assert.equal(liveBefore.role, 'status');
    assert.equal(liveBefore.live, 'polite');
    assert.equal(liveBefore.atomic, 'true');
    assert.equal(liveBefore.relevant, 'text');
    assert.notEqual(liveBefore.display, 'none', 'the live region must stay in the accessibility tree');
    assert.equal(liveBefore.text, '');
    assert.ok(liveBefore.height <= 2, 'an empty live region should not take visual space');

    const correctFeedback = await cdp.evaluate(`(() => {
      const q = state.questions[state.current];
      answer(q.answer);
      const fb = document.getElementById('feedback');
      const style = getComputedStyle(fb);
      return {
        className: fb.className,
        text: (fb.textContent || '').replace(/\\s+/g, ' ').trim(),
        display: style.display,
        height: fb.getBoundingClientRect().height,
        role: fb.getAttribute('role'),
        live: fb.getAttribute('aria-live'),
        atomic: fb.getAttribute('aria-atomic')
      };
    })()`);
    assert.match(correctFeedback.className, /\bshow\b/);
    assert.match(correctFeedback.className, /\bcorrect\b/);
    assert.match(correctFeedback.text, /Correct!/);
    assert.match(correctFeedback.text, /Correct answer:/);
    assert.notEqual(correctFeedback.display, 'none');
    assert.ok(correctFeedback.height > 20);
    assert.equal(correctFeedback.role, 'status');
    assert.equal(correctFeedback.live, 'polite');
    assert.equal(correctFeedback.atomic, 'true');

    const wrongFeedback = await cdp.evaluate(`(() => {
      formatCfg = { perSubject: 10, minutes: 1 };
      feedbackCfg = 'mode';
      startExam('mathematics', { mode: 'practice', limit: 2 });
      const q = state.questions[0];
      answer((q.answer + 1) % 4);
      const fb = document.getElementById('feedback');
      const style = getComputedStyle(fb);
      return {
        className: fb.className,
        text: (fb.textContent || '').replace(/\\s+/g, ' ').trim(),
        display: style.display,
        height: fb.getBoundingClientRect().height
      };
    })()`);
    assert.match(wrongFeedback.className, /\bshow\b/);
    assert.match(wrongFeedback.className, /\bwrong\b/);
    assert.match(wrongFeedback.text, /Incorrect/);
    assert.match(wrongFeedback.text, /Correct answer:/);
    assert.notEqual(wrongFeedback.display, 'none');
    assert.ok(wrongFeedback.height > 20);

    const deferredFeedback = await cdp.evaluate(`(() => {
      feedbackCfg = 'deferred';
      startExam('mathematics', { mode: 'practice', limit: 2 });
      const q = state.questions[0];
      answer(q.answer);
      const fb = document.getElementById('feedback');
      const style = getComputedStyle(fb);
      return {
        className: fb.className,
        text: (fb.textContent || '').replace(/\\s+/g, ' ').trim(),
        display: style.display,
        height: fb.getBoundingClientRect().height,
        live: fb.getAttribute('aria-live'),
        atomic: fb.getAttribute('aria-atomic'),
        role: fb.getAttribute('role')
      };
    })()`);
    assert.match(deferredFeedback.className, /\bshow\b/);
    assert.match(deferredFeedback.className, /\bdeferred\b/);
    assert.match(deferredFeedback.text, /Answer recorded\. Feedback is shown after submission\./);
    assert.notEqual(deferredFeedback.display, 'none');
    assert.ok(deferredFeedback.height > 20);
    assert.equal(deferredFeedback.live, 'polite');
    assert.equal(deferredFeedback.atomic, 'true');
    assert.equal(deferredFeedback.role, 'status');

    // Reset to an immediate-feedback practice exam for dialog tests.
    await cdp.evaluate(`
      feedbackCfg = 'mode';
      startExam('mathematics', { mode: 'practice', limit: 2 });
    `);

    // ---------- Dialog semantics, focus trap, nesting, Escape and backdrop ----------
    const dialogs = await cdp.evaluate(`(() => {
      const ids = ['submitModal', 'resetModal', 'tutorModal', 'aiSettingsModal',
        'badgesModal', 'themesModal', 'bookmarksModal'];
      return ids.map(id => {
        const overlay = document.getElementById(id);
        const dialog = overlay ? overlay.querySelector('[role="dialog"]') : null;
        const labelledBy = dialog ? dialog.getAttribute('aria-labelledby') : null;
        const title = labelledBy ? document.getElementById(labelledBy) : null;
        const describedBy = dialog ? dialog.getAttribute('aria-describedby') : null;
        return {
          id,
          overlayDisplay: overlay ? getComputedStyle(overlay).display : null,
          hasDialog: Boolean(dialog),
          ariaModal: dialog ? dialog.getAttribute('aria-modal') : null,
          tabIndex: dialog ? dialog.getAttribute('tabindex') : null,
          labelledBy,
          titleText: title ? (title.textContent || '').trim() : '',
          descriptionsValid: describedBy
            ? describedBy.split(/\\s+/).every(ref => Boolean(document.getElementById(ref)))
            : true
        };
      });
    })()`);
    for (const dialog of dialogs) {
      assert.equal(dialog.overlayDisplay, 'none', `${dialog.id} should start closed`);
      assert.equal(dialog.hasDialog, true, `${dialog.id} needs a role="dialog" panel`);
      assert.equal(dialog.ariaModal, 'true', `${dialog.id} needs aria-modal="true"`);
      assert.equal(dialog.tabIndex, '-1', `${dialog.id} panel should be programmatically focusable`);
      assert.ok(dialog.titleText.length > 0, `${dialog.id} needs a non-empty aria-labelledby title`);
      assert.equal(dialog.descriptionsValid, true,
        `${dialog.id} aria-describedby must reference existing elements`);
    }

    const bookmarksOpen = await cdp.evaluate(`(() => {
      const trigger = document.getElementById('bookmarksBtn');
      trigger.focus();
      trigger.click();
      const overlay = document.getElementById('bookmarksModal');
      return {
        display: getComputedStyle(overlay).display,
        activeInside: overlay.contains(document.activeElement)
      };
    })()`);
    assert.equal(bookmarksOpen.display, 'flex');
    assert.equal(bookmarksOpen.activeInside, true, 'opening a dialog must move focus inside it');
    await pressKey(cdp, 'Tab');
    assert.equal(await cdp.evaluate(
      `document.getElementById('bookmarksModal').contains(document.activeElement)`), true,
      'Tab must stay inside the open dialog');
    await pressKey(cdp, 'Escape');
    const bookmarksClosed = await cdp.evaluate(`({
      display: getComputedStyle(document.getElementById('bookmarksModal')).display,
      restored: document.activeElement === document.getElementById('bookmarksBtn')
    })`);
    assert.equal(bookmarksClosed.display, 'none');
    assert.equal(bookmarksClosed.restored, true, 'closing a dialog must restore focus to its trigger');

    const tutorOpen = await cdp.evaluate(`(() => {
      const trigger = document.getElementById('examTutorBtn');
      trigger.focus();
      trigger.click();
      const overlay = document.getElementById('tutorModal');
      return {
        display: getComputedStyle(overlay).display,
        activeId: document.activeElement && document.activeElement.id,
        activeInside: overlay.contains(document.activeElement)
      };
    })()`);
    assert.equal(tutorOpen.display, 'flex');
    assert.equal(tutorOpen.activeId, 'tutorInput', 'the tutor dialog should focus its question input');
    assert.equal(tutorOpen.activeInside, true);

    const tutorFocusables = await cdp.evaluate(`(() => {
      const dialog = document.querySelector('#tutorModal [role="dialog"]');
      const nodes = [...dialog.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), ' +
        'select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
      )].filter(el => {
        const style = getComputedStyle(el);
        const closedDetails = el.closest('details:not([open])');
        if (closedDetails && !(el.tagName === 'SUMMARY' && el.parentElement === closedDetails)) return false;
        if (typeof el.checkVisibility === 'function' &&
          !el.checkVisibility({ checkVisibilityCSS: true, contentVisibilityAuto: true })) return false;
        return style.display !== 'none' && style.visibility !== 'hidden' && el.getClientRects().length > 0;
      });
      window.__tutorFocusables = nodes;
      nodes[nodes.length - 1].focus();
      return { count: nodes.length };
    })()`);
    assert.ok(tutorFocusables.count > 2, 'tutor dialog should have several focusable controls');
    await pressKey(cdp, 'Tab');
    assert.equal(await cdp.evaluate(
      `document.activeElement === window.__tutorFocusables[0]`), true,
      'Tab on the last dialog control must wrap to the first');
    await cdp.evaluate(`window.__tutorFocusables[0].focus()`);
    await pressKey(cdp, 'Tab', 8);
    assert.equal(await cdp.evaluate(
      `document.activeElement === window.__tutorFocusables[window.__tutorFocusables.length - 1]`), true,
      'Shift+Tab on the first dialog control must wrap to the last');

    const nestedOpen = await cdp.evaluate(`(() => {
      const tutor = document.getElementById('tutorModal');
      const aiButton = [...tutor.querySelectorAll('button')]
        .find(btn => /AI Settings/i.test((btn.textContent || '').trim()));
      aiButton.focus();
      aiButton.click();
      const ai = document.getElementById('aiSettingsModal');
      return {
        aiDisplay: getComputedStyle(ai).display,
        activeId: document.activeElement && document.activeElement.id,
        activeInsideAi: ai.contains(document.activeElement),
        tutorInert: tutor.hasAttribute('inert'),
        tutorAriaHidden: tutor.getAttribute('aria-hidden'),
        aiInert: ai.hasAttribute('inert'),
        stackIds: dialogStack.map(entry => entry.id)
      };
    })()`);
    assert.equal(nestedOpen.aiDisplay, 'flex');
    assert.equal(nestedOpen.activeId, 'modalAiEndpoint');
    assert.equal(nestedOpen.activeInsideAi, true);
    assert.equal(nestedOpen.tutorInert, true, 'the dialog underneath a nested dialog should be inert');
    assert.equal(nestedOpen.tutorAriaHidden, 'true');
    assert.equal(nestedOpen.aiInert, false);
    assert.deepEqual(nestedOpen.stackIds, ['tutorModal', 'aiSettingsModal']);

    await pressKey(cdp, 'Escape');
    const nestedClosed = await cdp.evaluate(`(() => {
      const tutor = document.getElementById('tutorModal');
      return {
        aiDisplay: getComputedStyle(document.getElementById('aiSettingsModal')).display,
        tutorDisplay: getComputedStyle(tutor).display,
        tutorInert: tutor.hasAttribute('inert'),
        tutorAriaHidden: tutor.getAttribute('aria-hidden'),
        activeInsideTutor: tutor.contains(document.activeElement),
        activeText: ((document.activeElement && document.activeElement.textContent) || '').trim(),
        stackIds: dialogStack.map(entry => entry.id)
      };
    })()`);
    assert.equal(nestedClosed.aiDisplay, 'none');
    assert.equal(nestedClosed.tutorDisplay, 'flex');
    assert.equal(nestedClosed.tutorInert, false);
    assert.equal(nestedClosed.tutorAriaHidden, null);
    assert.equal(nestedClosed.activeInsideTutor, true);
    assert.match(nestedClosed.activeText, /AI Settings/);
    assert.deepEqual(nestedClosed.stackIds, ['tutorModal']);

    await pressKey(cdp, 'Escape');
    const tutorClosed = await cdp.evaluate(`({
      display: getComputedStyle(document.getElementById('tutorModal')).display,
      restored: document.activeElement === document.getElementById('examTutorBtn')
    })`);
    assert.equal(tutorClosed.display, 'none');
    assert.equal(tutorClosed.restored, true, 'Escape should close the tutor and restore its trigger');

    const backdropClosed = await cdp.evaluate(`(() => {
      const openers = [
        ['submitModal', () => confirmSubmit()],
        ['resetModal', () => openResetModal()],
        ['tutorModal', () => openTutor()],
        ['aiSettingsModal', () => openAiSettingsModal()],
        ['badgesModal', () => openBadgesModal()],
        ['themesModal', () => openThemesModal()],
        ['bookmarksModal', () => openBookmarksModal()]
      ];
      return openers.map(([id, open]) => {
        open();
        const overlay = document.getElementById(id);
        const before = getComputedStyle(overlay).display;
        overlay.click();
        return {
          id,
          before,
          after: getComputedStyle(overlay).display,
          stackLen: dialogStack.length
        };
      });
    })()`);
    for (const item of backdropClosed) {
      assert.equal(item.before, 'flex', `${item.id} should open before the backdrop click`);
      assert.equal(item.after, 'none', `${item.id} should close when its backdrop is clicked`);
      assert.equal(item.stackLen, 0, `${item.id} should be removed from the dialog stack`);
    }
  } finally {
    if (browser) await browser.close();
    await server.close();
  }
});

test('browser smoke: every visible button is at least a 44px tap target', {
  skip: !browserPath && 'No Edge/Chrome browser found; set EDGE_PATH or BROWSER_PATH.',
  timeout: 120000
}, async () => {
  const server = await startStaticServer(root);
  let browser = null;
  try {
    browser = await launchBrowser({ browserPath });
    const cdp = browser.cdp;
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390, height: 844, deviceScaleFactor: 1, mobile: true
    });
    await navigateToApp(cdp, server.origin + '/');

    const measure = async (label) => {
      const small = await cdp.evaluate(`(() => {
        const out = [];
        // The header keeps its compact icon buttons and the footer keeps its
        // text link; the floor applies to the content screens and the modals.
        for (const b of document.querySelectorAll('#homeScreen button, #examScreen button, #resultScreen button, .modal-overlay button')) {
          const r = b.getBoundingClientRect();
          const s = getComputedStyle(b);
          if (!(r.width > 0 && r.height > 0) || s.visibility === 'hidden' || s.display === 'none') continue;
          if (r.height < 44) out.push((b.id || b.className) + ' :: ' + Math.round(r.height * 10) / 10 + 'px');
        }
        return JSON.stringify(out);
      })()`);
      return label + ': ' + small;
    };

    const findings = [];
    findings.push(await measure('home'));

    await cdp.evaluate(`(async () => {
      startExam('mathematics', { mode: 'practice', limit: 3 });
      await new Promise(r => setTimeout(r, 400));
    })()`);
    await delay(400);
    findings.push(await measure('exam'));

    await cdp.evaluate(`(async () => {
      for (let i = 0; i < 2; i++) { answer(state.questions[i].answer); nextQuestion(); }
      finishExam('Submitted');
      await new Promise(r => setTimeout(r, 1200));
    })()`);
    await delay(600);
    findings.push(await measure('results'));

    for (const line of findings) {
      const offenders = JSON.parse(line.slice(line.indexOf(': ') + 2));
      assert.deepEqual(offenders, [], 'buttons under 44px: ' + line);
    }
  } finally {
    if (browser) await browser.close();
    await server.close();
  }
});
