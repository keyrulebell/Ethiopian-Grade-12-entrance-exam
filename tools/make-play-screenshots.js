'use strict';
// Captures the phone screenshots for the Play store listing from the build the
// app actually ships: the web assets in dist-android/.
//
//   node build.js && node tools/make-play-screenshots.js
//
// The raw captures land in play/raw/. tools/make-play-assets.ps1 turns them
// into the 16:9 store screenshots and draws the feature graphic.

const fs = require('fs');
const path = require('path');
const {
  findBrowser, startStaticServer, launchBrowser, waitForApp, delay
} = require('../tests/helpers/edge-cdp.cjs');

const root = path.resolve(__dirname, '..');
const buildDir = path.join(root, 'dist-android');
const rawDir = path.join(root, 'play', 'raw');

// A phone-sized viewport, captured at 2x so the picture stays sharp when it
// is placed on a 1920x1080 canvas.
const PHONE = { width: 412, height: 915, deviceScaleFactor: 2, mobile: true };
const USER_AGENT = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';

async function shot(cdp, name) {
  const image = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(rawDir, name), Buffer.from(image.data, 'base64'));
  console.log('wrote play/raw/' + name);
}

async function scrollTo(cdp, selector) {
  await cdp.evaluate(`(() => {
    const el = document.querySelector('${selector}');
    if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70);
    return true;
  })()`);
  await delay(400);
}

(async () => {
  if (!fs.existsSync(path.join(buildDir, 'index.html'))) {
    throw new Error('dist-android/ is missing. Run node build.js first.');
  }
  const browserPath = findBrowser();
  if (!browserPath) {
    throw new Error('No Edge or Chrome found. Set EDGE_PATH or BROWSER_PATH and run it again.');
  }
  fs.mkdirSync(rawDir, { recursive: true });
  const server = await startStaticServer(buildDir);
  let browser = null;
  try {
    browser = await launchBrowser({ browserPath });
    const cdp = browser.cdp;
    await cdp.send('Emulation.setDeviceMetricsOverride', PHONE);
    await cdp.send('Emulation.setUserAgentOverride', { userAgent: USER_AGENT });
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });

    const open = async () => {
      await cdp.send('Page.navigate', { url: server.origin + '/index.html' });
      await waitForApp(cdp, 20000);
      await delay(1200);
    };

    // 1. The home screen with the subject picker.
    await open();
    await cdp.evaluate('(() => { window.scrollTo(0, 0); return true; })()');
    await delay(400);
    await shot(cdp, '01-home.png');

    // 2. A question with its answer and the worked explanation.
    await cdp.evaluate("(() => { startExam('mathematics', { mode: 'practice' }); return true; })()");
    await delay(1200);
    await cdp.evaluate("(() => { document.querySelectorAll('#options button')[0].click(); return true; })()");
    // Wait for the badge toasts to fade, so the screenshot shows the question
    // and its explanation rather than a notification on top of them.
    await delay(6500);
    await shot(cdp, '02-question.png');

    // 3. The study dashboard after three recorded answers.
    for (let i = 0; i < 2; i += 1) {
      await cdp.evaluate("(() => { document.querySelectorAll('#options button')[0].click(); return true; })()");
      await delay(450);
      await cdp.evaluate("(() => { nextQuestion(); return true; })()");
      await delay(450);
    }
    await cdp.evaluate('(() => { goHome(); return true; })()');
    await delay(1000);
    await scrollTo(cdp, '#dashTop');
    await shot(cdp, '03-dashboard.png');

    // 4. A mock examination in progress, with the timer running.
    await cdp.evaluate("(() => { startExam('mathematics', { mode: 'mock' }); return true; })()");
    await delay(1400);
    await shot(cdp, '04-mock-exam.png');
  } finally {
    if (browser) await browser.close();
    await server.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
