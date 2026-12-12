'use strict';
// The one way a unit test loads the app's browser files (REE-425; docs/reviews/2026-12-10-test-suite-weight.md step 4,
// docs/reviews/2026-12-10-testing-practice.md R4). A test names the files it runs; they run whole, in a vm, in the order
// their page serves them (index.html's tiers, admin.html's scripts), on the real core.js handed over entire (in the browser
// it makes its exports globals) and a fake page. The test states its own stubs; nothing else is listed by hand, so a new
// core.js function or a new global of the page reaches every test at once (on 2026-12-10 one new core function broke 71
// tests in 15 files that each listed the core's exports themselves).
//
//   const {app, page} = load(['model.js'], {stubs: {GX: n => U[n], P: {}}, now: Date.UTC(2026, 0, 1), edit: {...}});
//   app.photoSet('Acropora')   any top-level binding of the page, a const or let of a file as well as a global
//   app.PSTAT = {...}          assigns that binding, as the page's code sees it
//   load(['core/ids.js']).app.idOf   a core part core.js does not export yet, run first on the core's exports
//
// stubs: any name, page parts included (localStorage, sessionStorage, fetch, document, setTimeout, Math...). A name a
//   loaded file declares at its top level (const, let, var, function, class) is replaced at its declaration: its own
//   value is never computed and every reader, at load and after, gets the stub (a const is loaded as a let, so the test
//   can assign it again). Any other name is a global of the page. After the load, each stub is checked to be what the
//   code reads: a declaration the loader cannot replace (a destructuring) fails, naming it, and so does a value a file
//   sets again while it loads (model.js statsJoin sets PSTAT, memRecalcAll rewrites P's records): assign those after the
//   load, app.PSTAT = ..., as the test's own state.
// now: the clock, in ms: Date.now(), new Date() and performance.now() read it, page.clock.now moves it. Without it,
//   the real clock.
// edit: {file: source => source}, a change to a file's source before it runs (a mutant, a counter on one line).
// page: {ctx, run(code), timers, flush(), fetches, clock, localStorage, sessionStorage}. The fake page's timers queue
//   and never fire by themselves (page.flush() runs them); its fetch records the request and never answers (rule D1:
//   no test reaches the real sheet); its document is still loading, so the app does not start its first page.
// Files are read and compiled once per process; each load() is a fresh page.
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const CORE = require('../core.js'),
  {memStorage} = require('./kept.js');

const ROOT = path.join(__dirname, '..');
const SRC = new Map(),
  SCRIPTS = new Map(),
  DECLS = new Map();
const read = f => (SRC.has(f) ? SRC.get(f) : (SRC.set(f, fs.readFileSync(path.join(ROOT, f), 'utf8')), SRC.get(f)));

// The scripts a page serves, in the order it runs them: index.html's <link data-tier=N> (tier by tier, in document
// order within a tier), admin.html's <script src>. core.js comes first in both. Tag and attribute names in any case, as
// HTML reads them.
function servingOrder(html) {
  const L = [];
  for (const m of html.matchAll(/<(link|script)\b([^>]*)>/gi)) {
    const src = /\b(?:href|src)="([^"?#]+\.js)(?:[?#][^"]*)?"/i.exec(m[2]),
      tier = /\bdata-tier="(\d+)"/i.exec(m[2]);
    if (src && (m[1].toLowerCase() === 'script' || tier)) L.push({f: src[1], tier: tier ? +tier[1] : 0});
  }
  return L.sort((a, b) => a.tier - b.tier).map(x => x.f);
}
let PAGES = null;
const pages = () => (PAGES = PAGES || {app: servingOrder(read('index.html')), admin: servingOrder(read('admin.html'))});

// The names a file declares at its top level, each with its lines: {name: [{i, kind, at, open}]}, kind 'lex' (const, let, var:
// the first name of the statement, or a later one of its list on a line of its own) or 'fn' (function, class). The files
// are formatted: a declaration at column 0 is a top-level one, a later name of its list is indented by two after a comma.
const IDENT = '[A-Za-z_$][\\w$]*',
  IS_IDENT = new RegExp(`^${IDENT}$`),
  LEX = new RegExp(`^(?:const|let|var)\\s+(${IDENT})`),
  FN = new RegExp(`^((?:async\\s+)?function\\s*\\*?\\s*)(${IDENT})\\s*\\(|^(class\\s+)(${IDENT})\\b`),
  NEXT = new RegExp(`^ {2}(${IDENT}) =(?!=)`);
function declared(source) {
  if (DECLS.has(source)) return DECLS.get(source);
  const D = new Map(),
    // at: the column the name starts at, on line i; open: the line its statement starts on (a lex)
    add = (n, i, kind, at, open = i) => (D.has(n) ? D.get(n) : (D.set(n, []), D.get(n))).push({i, kind, at, open});
  let opener = '',
    from = 0,
    prev = '';
  source.split('\n').forEach((l, i) => {
    if (/^\S/.test(l)) ((opener = l), (from = i));
    let m;
    if ((m = LEX.exec(l))) add(m[1], i, 'lex', m[0].length - m[1].length);
    else if ((m = FN.exec(l))) add(m[2] || m[4], i, 'fn', (m[1] || m[3]).length);
    else if ((m = NEXT.exec(l)) && /,\s*$/.test(prev) && /^(?:const|let|var)\s/.test(opener)) add(m[1], i, 'lex', 2, from);
    if (l.trim() && !/^\s*\/\//.test(l)) prev = l;
  });
  DECLS.set(source, D);
  return D;
}
// The stubbed names a file declares, replaced at their declaration, on the same lines (the stack's line numbers hold):
// `const X = expr` becomes `let   X = true ? __load.stubs.X : expr` (expr never runs; a let, so the test can assign the
// stub again later, as it could a global), `let X;` becomes `let X = __load.stubs.X;`, and a function or class is renamed
// out of the way so the global stub answers to its name.
function replaced(source, names) {
  const D = declared(source),
    lines = source.split('\n');
  for (const n of names)
    for (const {i, kind, at, open} of D.get(n) || []) {
      const l = lines[i];
      if (kind === 'fn') lines[i] = l.slice(0, at) + `__loadReal_${n}` + l.slice(at + n.length);
      else {
        const rest = l.slice(at + n.length),
          eq = /^\s*=(?!=)/.exec(rest);
        lines[i] = eq
          ? l.slice(0, at) + n + eq[0] + ` true ? __load.stubs.${n} :` + rest.slice(eq[0].length)
          : l.slice(0, at) + n + ` = __load.stubs.${n}` + rest;
        // the statement's const, a let of the same width (the columns after it hold)
        if (lines[open].startsWith('const ')) lines[open] = 'let  ' + lines[open].slice(5);
      }
    }
  return lines.join('\n');
}
// A file ready to run for a set of stubs: its compiled script and the names it declares once they are replaced (a
// function or class stubbed is renamed out). Kept per source (a string read once hashes once) and per names replaced.
function prepared(f, source, names) {
  const D = declared(source),
    mine = names.filter(n => D.has(n)).sort(),
    key = mine.join(',');
  if (!SCRIPTS.has(source)) SCRIPTS.set(source, new Map());
  const bySet = SCRIPTS.get(source);
  if (!bySet.has(key)) {
    const s = mine.length ? replaced(source, mine) : source;
    bySet.set(key, {script: new vm.Script(s, {filename: f}), own: [...declared(s).keys()]});
  }
  return bySet.get(key);
}
// The script-level lets of the globals (the core, the page, the stubs no file declares), compiled once per name list.
const PRELUDES = new Map();
function prelude(names) {
  const key = names.join(',');
  if (!PRELUDES.has(key))
    PRELUDES.set(key, new vm.Script(`let ${names.map(n => `${n} = __load.globals.${n}`).join(',\n  ')};`, {filename: 'load.js prelude'}));
  return PRELUDES.get(key);
}

// A page element: enough for the files' top level (listeners, attributes, classes, children); nothing renders.
function element(tag = 'div', id = '') {
  const attrs = {},
    e = {
      tagName: String(tag).toUpperCase(),
      id,
      children: [],
      dataset: {},
      style: {},
      hidden: false,
      textContent: '',
      innerHTML: '',
      value: '',
      className: '',
      classList: {add() {}, remove() {}, toggle() {}, contains: () => false},
      setAttribute: (k, v) => void (attrs[k] = String(v)),
      getAttribute: k => (k in attrs ? attrs[k] : null),
      removeAttribute: k => void delete attrs[k],
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent: () => true,
      appendChild: c => (e.children.push(c), c),
      append: (...c) => void e.children.push(...c),
      remove() {},
      replaceWith() {},
      focus() {},
      blur() {},
      click() {},
      querySelector: () => null,
      querySelectorAll: () => [],
      closest: () => null,
      contains: () => false,
      getBoundingClientRect: () => ({top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0}),
      cloneNode: () => element(tag)
    };
  return e;
}
// The document: an element for every id or selector asked (index.html's static elements are there when a file runs).
function fakeDocument() {
  const byId = new Map(),
    bySel = new Map();
  return {
    readyState: 'loading',
    visibilityState: 'visible',
    hidden: false,
    title: '',
    cookie: '',
    documentElement: element('html'),
    head: element('head'),
    body: element('body'),
    getElementById: id => (byId.has(id) ? byId.get(id) : (byId.set(id, element('div', id)), byId.get(id))),
    querySelector: s => (bySel.has(s) ? bySel.get(s) : (bySel.set(s, element()), bySel.get(s))),
    querySelectorAll: () => [],
    createElement: t => element(t),
    createTextNode: t => ({textContent: String(t)}),
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => true
  };
}

// The fake page: what the browser gives every file, each part replaceable by a stub of the same name.
function fakePage(now) {
  const timers = [],
    fetches = [],
    clock = now === undefined ? null : {now};
  let id = 0;
  // live: every timer set and not cleared, queued or running (an interval that clears itself while page.flush runs it is
  // out of the queue then: it is marked gone, not queued again).
  const live = new Map(),
    later =
      every =>
      (f, ms = 0, ...a) => {
        const t = {id: ++id, f, ms, a, every};
        live.set(t.id, t);
        timers.push(t);
        return t.id;
      },
    clear = n => {
      const t = live.get(n);
      if (!t) return;
      t.gone = true;
      live.delete(n);
      const i = timers.indexOf(t);
      if (i >= 0) timers.splice(i, 1);
    };
  const parts = {
    console,
    URL,
    URLSearchParams,
    TextEncoder,
    TextDecoder,
    AbortController,
    structuredClone,
    atob,
    btoa,
    crypto: globalThis.crypto,
    performance: {now: () => (clock ? clock.now : performance.now())},
    setTimeout: later(false),
    setInterval: later(true),
    clearTimeout: clear,
    clearInterval: clear,
    fetch: (url, opts) => (fetches.push({url: String(url), opts}), new Promise(() => {})),
    localStorage: memStorage(),
    sessionStorage: memStorage(),
    document: fakeDocument(),
    location: {
      origin: 'http://localhost:8000',
      protocol: 'http:',
      host: 'localhost:8000',
      hostname: 'localhost',
      port: '8000',
      pathname: '/',
      search: '',
      hash: '',
      href: 'http://localhost:8000/',
      assign() {},
      replace() {},
      reload() {}
    },
    navigator: {userAgent: 'node', language: 'en', languages: ['en'], onLine: true, webdriver: false},
    history: {state: null, length: 1, pushState() {}, replaceState() {}, back() {}},
    matchMedia: q => ({matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}}),
    MutationObserver: class {
      observe() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => true
  };
  if (clock) {
    const RealDate = Date;
    parts.Date = class extends RealDate {
      constructor(...a) {
        if (a.length) super(...a);
        else super(clock.now);
      }
      static now() {
        return clock.now;
      }
    };
  }
  return {parts, timers, live, fetches, clock};
}

function load(files, {stubs = {}, now, edit = {}} = {}) {
  if (!Array.isArray(files) || !files.length) throw new Error("load: name the files to run, e.g. load(['model.js'])");
  if (files.includes('core.js')) throw new Error('load: core.js is handed over whole to every page; leave it out of the files');
  // A core part (core/<name>.js, core/parts.txt) whose names core.js does not export yet runs first, on the core's
  // exports, so its functions are bindings of the page like any other; a page's files follow.
  const PARTS = read('core/parts.txt')
      .split('\n')
      .map(l => 'core/' + l.split('#')[0].trim()),
    core = PARTS.filter(f => files.includes(f)),
    rest = files.filter(f => !core.includes(f));
  const P = pages(),
    name = rest.length ? Object.keys(P).find(k => rest.every(f => P[k].includes(f))) : 'app';
  if (!name) {
    const stray = rest.filter(f => !P.app.includes(f) && !P.admin.includes(f));
    throw new Error(
      stray.length
        ? `load: ${stray.join(', ')} is served by no page (index.html, admin.html)`
        : `load: ${rest.join(', ')} are not all served by one page`
    );
  }
  for (const f of Object.keys(edit)) if (!files.includes(f)) throw new Error(`load: edit names ${f}, which is not loaded`);
  const order = [...core, ...P[name].filter(f => rest.includes(f))],
    names = Object.keys(stubs),
    ready = order.map(f => {
      const s = edit[f] ? edit[f](read(f)) : read(f);
      if (typeof s !== 'string') throw new Error(`load: edit of ${f} returned no source`);
      return prepared(f, s, names);
    }),
    own = new Set(ready.flatMap(p => p.own));
  const {parts, timers, live, fetches, clock} = fakePage(now);
  // The globals: the core, the page, the stubs the files do not declare. Each is also a script-level let, read without a
  // lookup through the context object (that lookup made model.js's draw about 40% slower: tests/rareease.js, before).
  const globals = {...CORE, ...parts};
  for (const n of names) if (!own.has(n)) globals[n] = stubs[n];
  const ctx = vm.createContext({...globals, __load: {stubs, globals}});
  for (const n of ['window', 'self']) if (!(n in globals)) ctx[n] = ctx;
  prelude(Object.keys(globals).filter(n => IS_IDENT.test(n) && !own.has(n))).runInContext(ctx);
  order.forEach((f, i) => {
    try {
      ready[i].script.runInContext(ctx);
    } catch (e) {
      const m = e && /^(\S+) is not defined$/.exec(e.message),
        twice = e && /^Identifier '(\S+)' has already been declared$/.exec(e.message);
      if (m) e.message += ` (load: running ${order.slice(0, i + 1).join(', ')}: give ${m[1]} in stubs, or load the file that declares it)`;
      if (twice)
        e.message +=
          ` (load: ${order[i]} declares ${twice[1]} where the loader cannot see it, a stub or a core name: in a list or` +
          ` a destructuring the loader cannot replace; stub what reads it instead)`;
      if ((m || twice) && typeof e.stack === 'string') e.stack = e.stack.replace(/^.*$/m, `${e.name}: ${e.message}`);
      throw e;
    }
  });
  const getters = new Map(),
    setters = new Map(),
    compiled = (map, n, code) => (map.has(n) ? map.get(n) : (map.set(n, vm.runInContext(code, ctx)), map.get(n)));
  const get = n => {
    try {
      return compiled(getters, n, `() => ${n}`)();
    } catch (e) {
      if (e instanceof ReferenceError || (e && e.name === 'ReferenceError'))
        throw new ReferenceError(`load: the page has no ${n} (${order.join(', ')} and the core loaded)`);
      throw e;
    }
  };
  const seen = names.length ? vm.runInContext(`[${names.join(', ')}]`, ctx) : [];
  for (const [i, n] of names.entries())
    if (!Object.is(seen[i], stubs[n]))
      throw new Error(
        own.has(n)
          ? `load: ${n} is set again while the files load (as model.js statsJoin sets PSTAT): assign it after the load, app.${n} = ...`
          : `load: the stub ${n} is not what the code reads: a loaded file declares it where the loader cannot replace it (in a list, a destructuring)`
      );
  const app = new Proxy(
    {},
    {
      get: (t, n) => (typeof n === 'string' && n !== 'then' && IS_IDENT.test(n) ? get(n) : undefined),
      set: (t, n, v) => {
        compiled(setters, n, `v => (${n} = v)`)(v);
        if (Object.prototype.hasOwnProperty.call(ctx, n)) ctx[n] = v;
        return true;
      }
    }
  );
  const page = {
    ctx,
    timers,
    fetches,
    clock,
    localStorage: get('localStorage'),
    sessionStorage: get('sessionStorage'),
    run: (code, filename = 'test') => vm.runInContext(code, ctx, {filename}),
    // Runs the queued timers in the order they were set, those they set included; an interval runs once per flush, and
    // stays queued unless it was cleared meanwhile (by itself included).
    flush(max = 1000) {
      let k = 0;
      const again = [];
      while (timers.length) {
        if (++k > max) throw new Error(`load: page.flush ran ${max} timers and more are queued`);
        const t = timers.shift();
        if (t.every) again.push(t);
        else live.delete(t.id);
        t.f(...t.a);
      }
      timers.push(...again.filter(t => !t.gone));
      return k;
    }
  };
  return {app, page};
}

// What app.js gives model.js at load, for a test that runs model.js without it (as the tools do): an empty store, the
// subject's device names, no record, no data yet. A test loads app.js with model.js otherwise.
const modelAlone = (SUBJ = CORE.subjectOf('coral')) => ({store: {get: (k, d) => d, set() {}}, sDev: n => n, P: {}, DATA: undefined, SUBJ});

// fakeDocument() and element() are the fake page's, for a test that changes a part of them: stubs: {document:
// {...fakeDocument(), querySelector: () => null}}.
module.exports = {load, modelAlone, fakeDocument, element, servingOrder, pages};
