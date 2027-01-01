'use strict';
// Regenerates the README screenshots from the local build, so the pictures in
// the repository always show what the app actually looks like.
//
//   node tools/screenshots.js
//
// It serves the repository over a local server, drives the app in a headless
// Edge/Chrome and writes the PNGs into assets/.

const fs = require('fs');
const path = require('path');
const {
  findBrowser, startStaticServer, launchBrowser, waitForApp, delay
} = require('../tests/helpers/edge-cdp.cjs');

const root = path.resolve(__dirname, '..');
const assetsDir = path.join(root, 'assets');

async function shot(cdp, name) {
  const image = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(assetsDir, name), Buffer.from(image.data, 'base64'));
  console.log('wrote assets/' + name);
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
  const browserPath = findBrowser();
  if (!browserPath) {
    throw new Error('No Edge or Chrome found. Set EDGE_PATH or BROWSER_PATH and run it again.');
  }
  const server = await startStaticServer(root);
  let browser = null;
  try {
    browser = await launchBrowser({ browserPath });
    const cdp = browser.cdp;
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280, height: 900, deviceScaleFactor: 1, mobile: false
    });

    const open = async () => {
      await cdp.send('Page.navigate', { url: server.origin + '/index.html' });
      await waitForApp(cdp, 20000);
      await delay(1200);
    };

    // 1. The landing page.
    await open();
    await cdp.evaluate('(() => { window.scrollTo(0, 0); return true; })()');
    await delay(300);
    await shot(cdp, 'app-preview.png');

    // 2. A question with its answer and the worked explanation.
    await cdp.evaluate("(() => { startExam('mathematics', { mode: 'practice' }); return true; })()");
    await delay(900);
    await cdp.evaluate("(() => { document.querySelectorAll('#options button')[0].click(); return true; })()");
    await delay(800);
    await shot(cdp, 'app-question-feedback.png');

    // 3. The study dashboard after three recorded answers.
    for (let i = 0; i < 3; i += 1) {
      await cdp.evaluate("(() => { document.querySelectorAll('#options button')[0].click(); return true; })()");
      await delay(450);
      await cdp.evaluate("(() => { nextQuestion(); return true; })()");
      await delay(450);
    }
    await cdp.evaluate('(() => { goHome(); return true; })()');
    await delay(900);
    await scrollTo(cdp, '#dashTop');
    await shot(cdp, 'app-dashboard.png');

    // 4. Dark mode.
    await cdp.evaluate('(() => { window.scrollTo(0, 0); return true; })()');
    await cdp.evaluate('(() => { toggleUiTheme(); return true; })()');
    await delay(700);
    await shot(cdp, 'app-dark-mode.png');
  } finally {
    if (browser) await browser.close();
    await server.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
