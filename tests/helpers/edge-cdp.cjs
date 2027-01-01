'use strict';

/**
 * Minimal local HTTP server + headless Edge/CDP helpers for browser smoke tests.
 * Uses only Node built-ins (http, child_process, fs, WebSocket, fetch).
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawn, spawnSync } = require('child_process');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
};

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function findBrowser() {
  const candidates = [
    process.env.EDGE_PATH,
    process.env.BROWSER_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/microsoft-edge',
    '/usr/bin/google-chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].filter(Boolean);
  return candidates.find(candidate => fs.existsSync(candidate)) || null;
}

function startStaticServer(rootDir) {
  const rootResolved = path.resolve(rootDir);
  let serviceWorkerOverride = null;
  let simulatedOffline = false;
  const sockets = new Set();
  const requests = [];

  const server = http.createServer((req, res) => {
    if (simulatedOffline) {
      req.socket.destroy();
      return;
    }
    try {
      const parsed = new URL(req.url, 'http://127.0.0.1');
      const urlPath = decodeURIComponent(parsed.pathname);
      requests.push(urlPath);

      if (urlPath === '/service-worker.js' && serviceWorkerOverride) {
        res.writeHead(200, {
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'no-store, no-cache, must-revalidate'
        });
        res.end(serviceWorkerOverride);
        return;
      }

      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const file = path.resolve(rootResolved, rel);
      if (file !== rootResolved && !file.startsWith(rootResolved + path.sep)) {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('forbidden');
        return;
      }
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('not found');
        return;
      }

      const ext = path.extname(file).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': urlPath === '/service-worker.js'
          ? 'no-store, no-cache, must-revalidate'
          : 'no-cache'
      });
      fs.createReadStream(file).pipe(res);
    } catch (error) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('server error: ' + error.message);
    }
  });

  server.on('connection', socket => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      resolve({
        server,
        port,
        origin: `http://127.0.0.1:${port}`,
        requests,
        setServiceWorkerOverride(source) {
          serviceWorkerOverride = source;
        },
        goOffline() {
          simulatedOffline = true;
          for (const socket of sockets) socket.destroy();
        },
        goOnline() {
          simulatedOffline = false;
        },
        close() {
          for (const socket of sockets) socket.destroy();
          return new Promise(done => server.close(() => done()));
        }
      });
    });
  });
}

class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.ws = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      const timer = setTimeout(() => {
        try { ws.close(); } catch (error) { /* ignore */ }
        reject(new Error('Timed out connecting to browser CDP WebSocket'));
      }, 10000);

      ws.addEventListener('open', () => {
        clearTimeout(timer);
        resolve();
      });
      ws.addEventListener('error', () => {
        clearTimeout(timer);
        reject(new Error('Browser CDP WebSocket connection error'));
      });
      ws.addEventListener('close', () => {
        for (const entry of this.pending.values()) {
          entry.reject(new Error(`CDP socket closed while waiting for ${entry.method}`));
        }
        this.pending.clear();
      });
      ws.addEventListener('message', event => {
        let message;
        try {
          const raw = typeof event.data === 'string'
            ? event.data
            : Buffer.from(event.data).toString('utf8');
          message = JSON.parse(raw);
        } catch (error) {
          return;
        }
        if (message.id !== undefined) {
          const entry = this.pending.get(message.id);
          if (!entry) return;
          this.pending.delete(message.id);
          clearTimeout(entry.timer);
          if (message.error) {
            entry.reject(new Error(`CDP ${entry.method} failed: ${message.error.message || JSON.stringify(message.error)}`));
          } else {
            entry.resolve(message.result);
          }
          return;
        }
        if (message.method) {
          const handlers = this.listeners.get(message.method);
          if (handlers) {
            for (const handler of handlers) {
              try { handler(message.params); } catch (error) { /* ignore listener errors */ }
            }
          }
        }
      });
    });
  }

  on(method, handler) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(handler);
  }

  send(method, params, timeoutMs) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP ${method} timed out after ${timeoutMs || 20000}ms`));
      }, timeoutMs || 20000);
      this.pending.set(id, { resolve, reject, timer, method });
      try {
        this.ws.send(JSON.stringify({ id, method, params: params || {} }));
      } catch (error) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(error);
      }
    });
  }

  async evaluate(expression, options) {
    const result = await this.send('Runtime.evaluate', Object.assign({
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true
    }, options || {}));
    if (result.exceptionDetails) {
      const details = result.exceptionDetails;
      const text = (details.exception && (details.exception.description || details.exception.value)) ||
        details.text || 'unknown page exception';
      throw new Error('Page evaluation failed: ' + text);
    }
    return result.result ? result.result.value : undefined;
  }

  async waitForExpression(expression, label, timeoutMs) {
    const timeout = timeoutMs || 15000;
    const deadline = Date.now() + timeout;
    let lastError = '';
    while (Date.now() < deadline) {
      try {
        const value = await this.evaluate(expression);
        if (value) return value;
      } catch (error) {
        lastError = error.message;
      }
      await delay(100);
    }
    throw new Error(`Timed out after ${timeout}ms waiting for ${label || expression}` +
      (lastError ? ` (last evaluation error: ${lastError})` : ''));
  }

  close() {
    try { this.ws.close(); } catch (error) { /* ignore */ }
  }
}

function killBrowserTree(child) {
  if (!child || child.exitCode !== null) return;
  if (process.platform === 'win32') {
    try {
      spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
      return;
    } catch (error) { /* fall through */ }
  }
  try { child.kill(); } catch (error) { /* ignore */ }
}

async function removeProfileDir(dir) {
  for (let attempt = 0; attempt < 15; attempt += 1) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
      return;
    } catch (error) {
      await delay(200);
    }
  }
}

async function launchBrowser(options) {
  const opts = options || {};
  const browserPath = opts.browserPath || findBrowser();
  if (!browserPath) throw new Error('No Edge/Chrome executable found; set EDGE_PATH or BROWSER_PATH.');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'g12-smoke-'));
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--metrics-recording-only',
    '--mute-audio',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--window-size=1280,900',
    'about:blank'
  ];
  const child = spawn(browserPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  let stdout = '';
  child.stdout.on('data', chunk => {
    stdout += chunk.toString();
    if (stdout.length > 10000) stdout = stdout.slice(-10000);
  });
  child.stderr.on('data', chunk => {
    stderr += chunk.toString();
    if (stderr.length > 20000) stderr = stderr.slice(-20000);
  });

  let port = null;
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) {
        throw new Error(`Browser exited before DevTools was ready (code ${child.exitCode}). ${stderr}`);
      }
      if (fs.existsSync(portFile)) {
        const lines = fs.readFileSync(portFile, 'utf8').trim().split(/\r?\n/);
        if (lines[0] && Number(lines[0]) > 0) {
          port = Number(lines[0]);
          break;
        }
      }
      await delay(100);
    }
    if (!port) throw new Error('Timed out waiting for browser DevTools port. ' + stderr);

    let target = null;
    const targetDeadline = Date.now() + 10000;
    while (Date.now() < targetDeadline) {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (response.ok) {
        const list = await response.json();
        target = list.find(item => item.type === 'page' && item.webSocketDebuggerUrl);
        if (target) break;
      }
      await delay(100);
    }
    if (!target) throw new Error('Timed out waiting for a browser page target');

    const cdp = new CdpClient(target.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    // Keep tests fast and deterministic: no animations, no external font fetch.
    await cdp.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }]
    });
    await cdp.send('Network.setBlockedURLs', {
      urls: ['*://fonts.googleapis.com/*', '*://fonts.gstatic.com/*']
    });

    return {
      cdp,
      child,
      profile,
      browserPath,
      async close() {
        try {
          await Promise.race([
            cdp.send('Browser.close', {}, 2000),
            delay(1500)
          ]);
        } catch (error) { /* ignore */ }
        cdp.close();
        await delay(200);
        killBrowserTree(child);
        await delay(200);
        await removeProfileDir(profile);
      }
    };
  } catch (error) {
    killBrowserTree(child);
    await delay(200);
    await removeProfileDir(profile);
    throw error;
  }
}

const KEY_SPECIAL = {
  ArrowRight: { code: 'ArrowRight', vk: 39 },
  ArrowLeft: { code: 'ArrowLeft', vk: 37 },
  Escape: { code: 'Escape', vk: 27 },
  Tab: { code: 'Tab', vk: 9 },
  Enter: { code: 'Enter', vk: 13 }
};

async function pressKey(cdp, key, modifiers) {
  const mods = modifiers || 0;
  let code;
  let vk;
  let text;
  if (KEY_SPECIAL[key]) {
    code = KEY_SPECIAL[key].code;
    vk = KEY_SPECIAL[key].vk;
    if (key === 'Enter') text = '\r';
  } else if (/^[a-z]$/.test(key)) {
    code = 'Key' + key.toUpperCase();
    vk = key.toUpperCase().charCodeAt(0);
    text = key;
  } else if (/^[0-9]$/.test(key)) {
    code = 'Digit' + key;
    vk = key.charCodeAt(0);
    text = key;
  } else {
    throw new Error('Unsupported key for pressKey: ' + key);
  }
  const base = {
    key,
    code,
    modifiers: mods,
    windowsVirtualKeyCode: vk,
    nativeVirtualKeyCode: vk
  };
  if (text !== undefined && !(mods & (2 | 4 | 8))) {
    await cdp.send('Input.dispatchKeyEvent', Object.assign({ type: 'keyDown', text, unmodifiedText: text }, base));
  } else {
    await cdp.send('Input.dispatchKeyEvent', Object.assign({ type: 'rawKeyDown' }, base));
  }
  await cdp.send('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, base));
  await delay(40);
}

async function navigate(cdp, url) {
  const loaded = new Promise(resolve => {
    const handler = () => resolve();
    cdp.on('Page.loadEventFired', handler);
  });
  await cdp.send('Page.navigate', { url });
  await Promise.race([loaded, delay(15000)]);
}

async function waitForApp(cdp, timeoutMs) {
  return cdp.waitForExpression(`(() => {
    if (document.readyState !== 'complete') return false;
    if (typeof startExam !== 'function') return false;
    const home = document.getElementById('homeScreen');
    if (!home) return false;
    if (getComputedStyle(home).display === 'none') return false;
    if (document.getElementById('startupSplash')) return false;
    return true;
  })()`, 'app home screen with splash removed', timeoutMs || 20000);
}

module.exports = {
  delay,
  findBrowser,
  startStaticServer,
  launchBrowser,
  pressKey,
  navigate,
  waitForApp
};
