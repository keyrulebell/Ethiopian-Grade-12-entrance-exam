'use strict';

/**
 * Dependency-light VM harness for exercising app.js exam flows in Node.
 *
 * It loads the real question bank and the real app code (up to the init IIFE)
 * into a VM with a small fake DOM, controllable wall clock, and inspectable
 * localStorage. The handful of animation/rendering entry points that need a
 * full browser are stubbed, while exam state, scoring, analytics, persistence,
 * resume, and retry logic all run unchanged.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..', '..');
const bankSource = fs.readFileSync(path.join(root, 'questions.js'), 'utf8');
const appSource = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const initMarker = '// ---------- Init ----------';
const initIndex = appSource.indexOf(initMarker);
if (initIndex === -1) throw new Error('app.js init marker not found');
const appWithoutInit = appSource.slice(0, initIndex);

function makeClassList() {
  const set = new Set();
  return {
    add(...names) { names.filter(Boolean).forEach(n => set.add(n)); },
    remove(...names) { names.filter(Boolean).forEach(n => set.delete(n)); },
    toggle(name, force) {
      const on = force === undefined ? !set.has(name) : Boolean(force);
      if (on) set.add(name); else set.delete(name);
      return on;
    },
    contains(name) { return set.has(name); },
    toString() { return [...set].join(' '); },
    _set: set
  };
}

function makeElement(tagName, ownerDocument) {
  const listeners = {};
  const attributes = {};
  const style = {
    setProperty(name, value) { this[name] = value; },
    removeProperty(name) { delete this[name]; }
  };
  const classList = makeClassList();
  const el = {
    tagName: String(tagName || 'div').toUpperCase(),
    ownerDocument,
    style,
    classList,
    children: [],
    childNodes: [],
    parentNode: null,
    dataset: {},
    attributes,
    innerHTML: '',
    textContent: '',
    value: '',
    title: '',
    disabled: false,
    checked: false,
    type: '',
    offsetWidth: 0,
    onclick: null,
    onchange: null,
    appendChild(child) {
      if (!child) return child;
      if (child.parentNode && child.parentNode !== el) {
        child.parentNode.removeChild(child);
      }
      child.parentNode = el;
      el.children.push(child);
      el.childNodes.push(child);
      return child;
    },
    removeChild(child) {
      const idx = el.children.indexOf(child);
      if (idx !== -1) el.children.splice(idx, 1);
      const nIdx = el.childNodes.indexOf(child);
      if (nIdx !== -1) el.childNodes.splice(nIdx, 1);
      if (child) child.parentNode = null;
      return child;
    },
    remove() {
      if (el.parentNode) el.parentNode.removeChild(el);
    },
    insertBefore(child, ref) {
      if (!ref) return el.appendChild(child);
      const idx = el.children.indexOf(ref);
      if (idx === -1) return el.appendChild(child);
      child.parentNode = el;
      el.children.splice(idx, 0, child);
      el.childNodes.splice(idx, 0, child);
      return child;
    },
    setAttribute(name, value) {
      attributes[name] = String(value);
      if (name === 'class') el.className = String(value);
    },
    getAttribute(name) {
      if (name === 'class') return el.className;
      return Object.prototype.hasOwnProperty.call(attributes, name) ? attributes[name] : null;
    },
    removeAttribute(name) { delete attributes[name]; },
    hasAttribute(name) { return Object.prototype.hasOwnProperty.call(attributes, name); },
    addEventListener(type, fn) {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(fn);
    },
    removeEventListener(type, fn) {
      if (!listeners[type]) return;
      listeners[type] = listeners[type].filter(x => x !== fn);
    },
    dispatchEvent(event) {
      (listeners[event && event.type] || []).forEach(fn => fn(event));
      return true;
    },
    querySelector(selector) { return ownerDocument.querySelector(selector); },
    querySelectorAll() { return []; },
    getBoundingClientRect() {
      return { left: 0, top: 0, right: 100, bottom: 20, width: 100, height: 20 };
    },
    scrollIntoView() {},
    focus() {},
    blur() {},
    click() { if (typeof el.onclick === 'function') el.onclick({}); },
    closest() { return null; },
    matches() { return false; },
    cloneNode() { return makeElement(tagName, ownerDocument); }
  };
  Object.defineProperty(el, 'className', {
    get() { return classList.toString(); },
    set(value) {
      classList._set.clear();
      String(value || '').split(/\s+/).filter(Boolean).forEach(name => classList._set.add(name));
    },
    enumerable: true
  });
  return el;
}

function makeFakeDocument() {
  const elementsById = {};
  const documentStub = {
    body: null,
    documentElement: null,
    listeners: {},
    createElement(tag) { return makeElement(tag, documentStub); },
    createTextNode(text) {
      const node = makeElement('#text', documentStub);
      node.textContent = String(text);
      return node;
    },
    getElementById(id) {
      if (!elementsById[id]) elementsById[id] = makeElement('div', documentStub);
      return elementsById[id];
    },
    querySelector(selector) {
      if (typeof selector === 'string' && selector.startsWith('#')) {
        return documentStub.getElementById(selector.slice(1).split(/[\s.:[]/)[0]);
      }
      if (selector === 'meta[name="theme-color"]') {
        if (!elementsById.__metaThemeColor) {
          elementsById.__metaThemeColor = makeElement('meta', documentStub);
        }
        return elementsById.__metaThemeColor;
      }
      if (!elementsById.__genericQuery) {
        elementsById.__genericQuery = makeElement('div', documentStub);
      }
      return elementsById.__genericQuery;
    },
    querySelectorAll() { return []; },
    addEventListener(type, fn) {
      if (!documentStub.listeners[type]) documentStub.listeners[type] = [];
      documentStub.listeners[type].push(fn);
    },
    removeEventListener(type, fn) {
      if (!documentStub.listeners[type]) return;
      documentStub.listeners[type] = documentStub.listeners[type].filter(x => x !== fn);
    }
  };
  documentStub.body = makeElement('body', documentStub);
  documentStub.documentElement = makeElement('html', documentStub);
  return documentStub;
}

function makeLocalStorage(store, blocked) {
  const requireStore = () => {
    if (blocked) throw new Error('localStorage is blocked');
  };
  return {
    getItem(key) {
      requireStore();
      return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null;
    },
    setItem(key, value) {
      requireStore();
      store[key] = String(value);
    },
    removeItem(key) {
      requireStore();
      delete store[key];
    },
    clear() {
      requireStore();
      Object.keys(store).forEach(k => delete store[k]);
    },
    key(index) {
      requireStore();
      return Object.keys(store)[index] || null;
    },
    get length() {
      requireStore();
      return Object.keys(store).length;
    }
  };
}

/**
 * @param {object} [options]
 * @param {object} [options.store] localStorage backing object (shared for reloads)
 * @param {{now:number}} [options.clock] mutable wall clock
 * @param {boolean} [options.blockedStorage] make localStorage throw
 * @param {boolean} [options.includeInit] run the init IIFE (requires fuller DOM)
 */
function createAppHarness(options) {
  const opts = options || {};
  const store = opts.store || {};
  const clock = opts.clock || { now: 1700000000000 };
  const documentStub = makeFakeDocument();
  const intervals = new Map();
  let nextIntervalId = 1;
  const localStorage = makeLocalStorage(store, Boolean(opts.blockedStorage));

  // The back-button guard pushes a sentinel history entry, so the harness
  // needs a history it can inspect and a window that can fire popstate.
  const historyStub = {
    pushed: [],
    backCalls: 0,
    pushState(state) { historyStub.pushed.push(state); },
    back() { historyStub.backCalls += 1; }
  };
  const windowListeners = {};

  const ctx = {
    console,
    document: documentStub,
    history: historyStub,
    // The export path base64-encodes the file body before handing it to the
    // native plugin, and browsers provide btoa.
    btoa: (binary) => Buffer.from(String(binary), 'binary').toString('base64'),
    localStorage,
    navigator: {},
    location: { protocol: 'https:' },
    performance: { now: () => clock.now },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: (fn, ms) => {
      const id = nextIntervalId++;
      intervals.set(id, { fn, ms });
      return id;
    },
    clearInterval: (id) => { intervals.delete(id); },
    __now: () => clock.now
  };
  ctx.window = {
    matchMedia: (query) => ({
      // Reduced motion avoids animation loops in the harness without changing
      // any exam logic.
      matches: /prefers-reduced-motion/.test(String(query || '')),
      addEventListener() {},
      removeEventListener() {}
    }),
    scrollTo() {},
    addEventListener(type, fn) {
      if (!windowListeners[type]) windowListeners[type] = [];
      windowListeners[type].push(fn);
    },
    removeEventListener(type, fn) {
      if (!windowListeners[type]) return;
      windowListeners[type] = windowListeners[type].filter(x => x !== fn);
    },
    performance: ctx.performance,
    history: historyStub,
    navigator: ctx.navigator,
    location: ctx.location,
    tutorConfig: {}
  };
  ctx.window.document = documentStub;
  ctx.window.localStorage = localStorage;

  vm.createContext(ctx);
  vm.runInContext('Date.now = function () { return __now(); };', ctx);
  const source = opts.includeInit ? bankSource + '\n' + appSource : bankSource + '\n' + appWithoutInit;
  vm.runInContext(source, ctx, { filename: 'app-under-test.js' });

  const shownResults = [];
  ctx.__shownResults = shownResults;
  // The real results screen is heavily visual; keep the scoring, history and
  // progress-clearing part of finishExam real but capture the transition.
  vm.runInContext(`
    showResults = function (reason, outcome) {
      __shownResults.push({
        reason: reason,
        outcome: outcome || null,
        score: state.score,
        total: state.questions.length,
        mode: state.mode,
        scope: state.scope,
        practiceYear: state.practiceYear
      });
    };
    renderHome = function () { checkResumeBanner(); };
  `, ctx);

  return {
    ctx,
    store,
    clock,
    document: documentStub,
    elements: documentStub,
    intervals,
    shownResults,
    run(code) { return vm.runInContext(code, ctx); },
    advance(ms) { clock.now += ms; },
    get(expression) { return vm.runInContext(expression, ctx); },
    tickIntervals() {
      for (const { fn } of [...intervals.values()]) fn();
    },
    fireWindowEvent(type, event) {
      (windowListeners[type] || []).forEach(fn => fn(event || { state: null }));
    }
  };
}

module.exports = { createAppHarness, root };
