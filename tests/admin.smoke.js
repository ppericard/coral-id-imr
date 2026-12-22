const http = require('http'),
  fs = require('fs'),
  path = require('path');
const {chromium} = require('./calm.js'); // playwright; contexts in reduced motion by default
const slot = require('./slot.js');
const ROOT = path.join(__dirname, '..');
// Analyses › Learning › Stops › Genus sheets opened on the demo's Pages tab (admin-demo.js: 4 visits a player at 0, 1/4, 1/2 and 3/4 of
// their answers; Ana opens 3 sheets in her first 3 visits, Carla 2, Ben 1; a device not signed in one; one visit with no
// id is counted by its device; and the visits of Players › Visits: Ben and Carla reading sheets, 12 devices that never
// answered): players, share that opened one, visits, share with one.
const SHEETS_ALL = [
  'Under 50 answers 23 48% 62 37%',
  '50-300 answers 6 50% 22 73%',
  'Over 300 answers 1 0% 1 0%',
  'All 24 46% 85 46%'
].join(' | ');
// The Analyses views the fish and the sea slugs do not list yet (core.js SUBJECTS admin), the one exception to "no line on
// what is not there" on their side: Learning › Trajectories (REE-23) waits for the PR that holds core.js (rule W27); the
// follow-up that lists it there empties this list. Learning › Cards (REE-41) is every subject's (admin.js EVERY). In the order
// of the Learning tab's views.
const NOT_YET = ['Learning › Trajectories'];
const notYet = (subject, text) => !text || text === `Not for ${subject} yet: ${NOT_YET.join(', ')}.`;
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json'
};
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname),
    f = path.join(ROOT, u.endsWith('/') ? u + 'index.html' : u);
  if (!f.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end();
  }
  fs.readFile(f, (e, b) => {
    if (e) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream'});
    res.end(b);
  });
});

// Admin smoke test in demo mode (admin.html?demo, admin-demo.js; Pierre, 2026-11-01: agents must be able to see and test
// the admin): every view of the 9 tabs and every old address at 390 and 1280 px with no page error, each landing on its
// tab and view, the view remembered per tab, then (once, at 1280: the layout checks alone run at both widths) the main
// actions on made-up data: open a player, merge two names,
// delete a test account, the reports in To do, the Photo stats Overview's numbers, Skip and Reject in Candidates, the auto-sort (decisions, a
// blind Check, the agreement block, undo, the auto tag, a retest), Publish.
// Checks that nothing leaves the page (no call reaches the sync script or GitHub) and that the demo never writes the real
// admin storage keys. Needs Playwright like pages.smoke.js. Locally: node tests/admin.smoke.js
// SMOKE_W=390 or 1280: one width only (tests/slot.js; default: both); SMOKE_PART / SMOKE_ONLY: some parts (below).
// The parts of this smoke (tests/slot.js parts): actions, Analyses' Formats, sort and milestones, views remembered, To do,
// the Tree's Removed list, the view filter (once, at 1280); players, Players › List (a long name, merge and delete), the journeys, To do's
// errors and reports; photos, Growth form, Candidates, the auto-sort, Publish and the difficulty bands' colours (once, at
// 1280); seal, Sign out sealing the draft with two tabs (once, at 1280: sealPart) and, in the same part, the admin opened
// with data/suggest.json still on its way (loadPart, ?demo&late: every other step opens the demo with the suggestions in
// first, as before); main, everything else.
// SMOKE_PART=main|photos|rest is the group CI runs on one runner at 1280 (rest: actions, players and seal; the 390 px job
// runs them all); SMOKE_ONLY=players runs one part. The groups are balanced by each part's time, which the run prints
// (timed below; on CI at 1280, in seconds: main 140, photos 120, players 80, actions 35, seal 12).
const PARTS = ['main', 'actions', 'players', 'photos', 'seal'];
// Each part reports how long it took, so a CI log shows the groups' balance (smokes.yml) without a guess; nothing is checked.
const timed = async (name, f) => {
  const t0 = Date.now();
  try {
    await f();
  } finally {
    console.log(`admin.smoke part ${name}: ${Math.round((Date.now() - t0) / 1000)} s`);
  }
};
const WIDTHS = [390, 1280];
// Dark theme as the app sets it: the ⚙ Theme (reefid-sync-theme) puts data-theme on <html> (admin.html's inline script).
// The app and the admin never follow the system's prefers-color-scheme (rule U3), so Playwright's colorScheme: 'dark'
// shows the light page. With data-theme dark, the page and its main cards (sel, the first 5) must have a dark background
// (luminance under 0.2: --surface dark is 0.02, light 1). Returns what is still light ('' when all is dark); the theme is
// put back as it was.
const darkCards = (p, sel) =>
  p.evaluate(sel => {
    const H = document.documentElement,
      was = H.dataset.theme,
      lum = c => {
        const [r, g, b] = (c.match(/[\d.]+/g) || [255, 255, 255])
          .slice(0, 3)
          .map(x => Number(x) / 255)
          .map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
    H.dataset.theme = 'dark';
    const C = [document.body, ...[...document.querySelectorAll(sel)].slice(0, 5)].map(e => [
        e === document.body ? 'body' : e.className,
        getComputedStyle(e).backgroundColor
      ]),
      light = C.filter(([, c]) => /^rgba\(.*, 0\)$/.test(c) || lum(c) >= 0.2);
    if (was) H.dataset.theme = was;
    else delete H.dataset.theme;
    return C.length < 2 ? `no ${sel}` : light.map(([k, c]) => `${k} ${c}`).join(', ');
  }, sel);
// Every text the admin's toast (.adm-toast) shows from now on, kept in the page (window.__toasts, read with toastsOf): a
// check reads what was shown, not only what is on screen when it polls. A toast scheduled earlier can replace another
// (the fish auto-sort's comes 8 s after its run: admin.js sugRun; in the demo it has decisions to make since #1313), and a
// check that missed one says every text shown, not only the last.
const toastLog = p =>
  p.evaluate(() => {
    // each text node the toast was given (toast sets textContent), so two toasts in one task are both kept
    const T = (window.__toasts = []),
      add = s => s && T.push(s),
      watch = t =>
        new MutationObserver(R =>
          R.forEach(r => (r.type === 'characterData' ? add(r.target.data) : r.addedNodes.forEach(n => add(n.textContent))))
        ).observe(t, {childList: true, characterData: true, subtree: true});
    const t = document.querySelector('.adm-toast');
    if (t) return watch(t);
    // the first toast of the page creates the element (its text set before it is added): watch it once it is there
    const mo = new MutationObserver(() => {
      const e = document.querySelector('.adm-toast');
      if (e) (mo.disconnect(), add(e.textContent), watch(e));
    });
    mo.observe(document.body, {childList: true});
  });
const toastsOf = p => p.evaluate(() => window.__toasts || []);
// Publish asks in the page (admin-publish.js pubAsk), not in a browser dialog: its sheet's text is what a dialog's message was
// (kept in `said` when given, one entry a Publish), read before the answer, which is Publish (publishGo) or Cancel
// (`[data-pub-cancel]`). The sheet may wait for the files that name a subject's units and photos: up to 30 s.
const publishAsk = async (p, said) => {
  await p.click('#save');
  await p.waitForSelector('.adm-pub-sheet', {timeout: 30000});
  const t = await p.evaluate(() => document.querySelector('.adm-pub-sheet').innerText);
  if (said) said.push(t);
  return t;
};
const publishGo = async (p, said) => {
  await publishAsk(p, said);
  await p.click('[data-pub-go]');
};
// A page settled: no demo call in flight (admin-demo.js DEMO_PENDING, which must exist and be 0: a page whose demo is not
// loaded yet is not settled) and no "Loading…" on the view, for three frames in a row (as settle() below), then `tail` ms;
// else a failure, "<label>: never settled" (20 s). One sample of DEMO_PENDING === 0 is not enough: a write's answer and the
// read it starts are two demo calls with a gap between them, and a click's answer is read by the page a task after the
// call ends, so a single sample can land in the gap and read the page before the write was drawn (REE-183, REE-184: seen
// under CPU throttling, never yet on CI). groups: also no Groups write on its way (admin.js rPend, given back once the
// players read after the write is in and drawn); held: a write the test holds on purpose is not waited for (with groups);
// draft: also the admin's draft is loaded (DRAFT.genera).
const calmed = (q, fails, label, {tail = 300, groups = false, held = false, draft = false} = {}) =>
  q
    .evaluate(() => (window.__calm = 0))
    .then(() =>
      q.waitForFunction(
        ({groups, held, draft}) => {
          const v = document.getElementById('view'),
            busy =
              window.DEMO_PENDING !== 0 ||
              !v ||
              /^\s*Loading/.test(v.innerText) ||
              (draft && !(typeof DRAFT !== 'undefined' && DRAFT && DRAFT.genera)) ||
              (groups && !held && (typeof rPend === 'undefined' || rPend !== null));
          window.__calm = busy ? 0 : (window.__calm || 0) + 1;
          return window.__calm >= 3;
        },
        {groups, held, draft},
        {timeout: 20000, polling: 'raf'}
      )
    )
    .then(() => q.waitForTimeout(tail))
    .catch(async () => fails.push(`${typeof label === 'function' ? await label() : label}: never settled`));
// No bare cross takes a decision or stores information (Pierre, 2026-12-10 05:55 and 07:59: a × that closes a panel or hides
// a note is normal; one that removes, deletes or clears says so in a word): the controls on the page, and its open help and
// lightbox, whose whole text is a cross glyph, or that have no text and an icon only, unless their name says only close,
// dismiss or hide. Returns what it finds, one description a control, '' when none: a label that shows a cross beside its
// words (✕ Reject) is a labelled button.
const crossOnly = q =>
  q.evaluate(() =>
    [...document.querySelectorAll('button, a, summary, [role="button"], input[type="button"]')]
      .filter(e => {
        const t = (e.value || e.textContent || '').replace(/\s+/g, ''),
          name = `${e.getAttribute('aria-label') || ''} ${e.title || ''}`.trim(),
          hides = /^(close|dismiss|hide)\b/i.test(name) && !/remove|delete|clear|reject|discard/i.test(name);
        return (
          (/^[×✕✖✗✘⨯╳]+$/.test(t) || (!t && !!e.querySelector('svg, img') && /close|remove|dismiss|delete|clear/i.test(name))) && !hides
        );
      })
      .map(
        e =>
          `${e.tagName.toLowerCase()}${e.className ? '.' + String(e.className).trim().replace(/\s+/g, '.') : ''} "${e.textContent.trim()}"`
      )
      .join(', ')
  );
// Sign out on a shared device (model B of the seal, Pierre, 2026-11-18; admin-draft.js): two admin tabs of one token (the
// demo's) in one browser, with the real IndexedDB. A rates a photo, B takes it in at once and rates another, A takes that
// in. B then stops hearing the other tabs (a frozen tab) and A signs out: the store keeps no plain draft and no base, only
// a seal that the token's key opens, holding both ratings, and the site's ?draft preview reads nothing. B, unaware, rates
// a third photo: its write is refused (no plain draft comes back), and it locks, that rating sealed too. The next unlock
// opens the seal into the draft. Then a seal held while it is encrypted: the page is read-only under "Sealing…", the other
// tab's rating made meanwhile goes into the seal, and that tab locks. The reloads that follow a sign out run without
// admin.js (aborted), so the locked pages never unlock with the demo's token and the store can be read as left. Once, at
// 1280.
async function sealPart(b, base, fails) {
  const F = 'seal: ',
    sc = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
  await sc.route(
    u => !u.href.startsWith(base),
    r => r.abort()
  );
  const errs = [],
    open = async () => {
      const p = await sc.newPage();
      p.on('pageerror', e => p.watch && errs.push(e.stack || e.message));
      p.watch = true;
      await p.goto(base + 'admin.html?demo#coral/photos/quality');
      await p.waitForFunction(() => typeof DW !== 'undefined' && DW && DW.seen && !DW.busy, null, {timeout: 60000});
      return p;
    },
    // The store as left, read with a key and mark derived here from the demo's token (not with admin-draft.js).
    stored = p =>
      p.evaluate(async () => {
        const db = await new Promise((ok, ko) => {
            const r = indexedDB.open('demo:reefid-admin-draft');
            r.onsuccess = () => ok(r.result);
            r.onerror = ko;
          }),
          get = k =>
            new Promise(ok => {
              const q = db.transaction('draft').objectStore('draft').get(k);
              q.onsuccess = () => ok(q.result);
            }),
          enc = new TextEncoder(),
          sub = crypto.subtle,
          m = btoa(String.fromCharCode(...new Uint8Array(await sub.digest('SHA-256', enc.encode('reefid-admin-mark|demo'))))).slice(0, 22),
          key = await sub.importKey('raw', await sub.digest('SHA-256', enc.encode('reefid-admin-draft|demo')), 'AES-GCM', false, [
            'decrypt'
          ]),
          [state, draft, base, seal] = await Promise.all(['state', 'draft', 'base', 'seal:' + m].map(get));
        let q = null;
        if (seal)
          q =
            JSON.parse(JSON.parse(new TextDecoder().decode(await sub.decrypt({name: 'AES-GCM', iv: seal.iv}, key, seal.ct))).j).quality ||
            {};
        db.close();
        return {gen: state && state.gen, draft: !!draft, base: !!base, seal: !!seal, q};
      }),
    rate = (p, f, v) =>
      p.evaluate(
        ([f, v]) => {
          DRAFT.quality = {...(DRAFT.quality || {}), [f]: v};
          saveDraft();
          return !!DW.busy;
        },
        [f, v]
      ),
    has = (p, f, v) =>
      p
        .waitForFunction(([f, v]) => (DRAFT.quality || {})[f] === v && !DW.busy, [f, v], {timeout: 15000})
        .then(
          () => true,
          () => false
        );
  const A = await open(),
    P = await A.evaluate(() =>
      Object.keys(PHOTOS)
        .filter(f => !(SAVED.quality || {})[f])
        .slice(0, 5)
    );
  await rate(A, P[0], 1);
  await A.waitForFunction(() => !DW.busy);
  const B = await open();
  if (!(await has(B, P[0], 1))) fails.push(F + 'a second tab did not open on the first tab’s rating');
  await rate(B, P[1], 3);
  if (!(await has(A, P[1], 3))) fails.push(F + 'the first tab did not take in the second tab’s rating');
  // B stops hearing the other tabs; A signs out (Sign out in the ⋯ menu)
  await B.evaluate(() => (DCH.onmessage = null));
  await sc.route(/\/admin\.js(\?|$)/, r => r.abort());
  A.watch = B.watch = false;
  await Promise.all([A.waitForEvent('load'), A.evaluate(() => ((document.querySelector('.adm-more').open = true), $('signout').click()))]);
  let st = await stored(A);
  if (st.draft || st.base || !st.seal || st.gen !== 1 || st.q[P[0]] !== 1 || st.q[P[1]] !== 3)
    fails.push(F + `Sign out left a plain draft, or a seal without both tabs’ ratings ${JSON.stringify(st)}`);
  if (await A.evaluate(() => ddbPeek(indexedDB, 'demo:reefid-admin-draft')))
    fails.push(F + 'the ?draft preview still reads a draft after Sign out');
  // B, unaware, rates a third photo: refused, it locks, its rating sealed
  await Promise.all([B.waitForEvent('load', {timeout: 20000}), rate(B, P[2], 2)]).catch(e =>
    fails.push(F + 'the other tab did not lock: ' + e.message)
  );
  st = await stored(A);
  if (st.draft || st.base || !st.seal || st.q[P[2]] !== 2 || st.q[P[0]] !== 1)
    fails.push(F + `the other tab wrote a plain draft back, or its rating was not sealed ${JSON.stringify(st)}`);
  // The next unlock (the demo's token) opens the seal
  await sc.unroute(/\/admin\.js(\?|$)/);
  await B.close();
  await A.close();
  const C = await open();
  const back = await C.evaluate(P => P.map(f => (DRAFT.quality || {})[f]), P);
  st = await stored(C);
  if (back.slice(0, 3).join() !== '1,3,2' || st.seal || !st.draft || !st.base)
    fails.push(F + `the unlock did not open the seal into the draft ${JSON.stringify({back, st})}`);
  // A seal held while it is encrypted: read-only meanwhile; the other tab's rating made then is sealed; that tab locks
  const D = await open();
  await C.evaluate(() => {
    const e = crypto.subtle.encrypt.bind(crypto.subtle);
    crypto.subtle.encrypt = async (...a) => {
      if (!window.smokeHeld) {
        window.smokeHeld = 1; // the first encryption only
        await new Promise(r => (window.smokeGo = r));
      }
      return e(...a);
    };
  });
  await sc.route(/\/admin\.js(\?|$)/, r => r.abort());
  C.watch = D.watch = false;
  const cl = C.waitForEvent('load', {timeout: 30000}),
    dl = D.waitForEvent('load', {timeout: 30000});
  await C.evaluate(() => ((document.querySelector('.adm-more').open = true), $('signout').click()));
  await C.waitForFunction(() => typeof window.smokeGo === 'function');
  const ro = await C.evaluate(() => ({
    layer: !!document.querySelector('.adm-sealing'),
    inert: !!document.querySelector('#view').closest('[inert]') && !!$('save').closest('[inert]'),
    btn: [$('signout').disabled, $('signout').textContent]
  }));
  if (!ro.layer || !ro.inert || ro.btn.join() !== 'true,Sealing…')
    fails.push(F + `the page was not read-only while it sealed ${JSON.stringify(ro)}`);
  await C.evaluate(() => $('signout').click()); // a second click does nothing
  await rate(D, P[3], 1);
  await D.waitForFunction(() => !DW.busy);
  await C.evaluate(() => window.smokeGo());
  await Promise.all([cl, dl]).catch(e => fails.push(F + 'a tab did not lock: ' + e.message));
  st = await stored(C);
  if (st.draft || st.base || !st.seal || st.gen !== 2 || st.q[P[3]] !== 1 || st.q[P[1]] !== 3)
    fails.push(F + `a rating made while the seal was encrypted was lost, or a plain draft was left ${JSON.stringify(st)}`);
  // No IndexedDB (Codex review #1078): nothing is kept, so Sign out with an edit made in this visit warns and stays
  await sc.unroute(/\/admin\.js(\?|$)/);
  const N = await sc.newPage();
  await N.addInitScript(() => {
    indexedDB.open = () => {
      throw new Error('no IndexedDB here');
    };
  });
  await N.goto(base + 'admin.html?demo#coral/photos/quality');
  await N.waitForFunction(() => typeof snap !== 'undefined' && snap !== null && typeof DW !== 'undefined', null, {timeout: 60000});
  const nb = await N.evaluate(f => {
    DRAFT.quality = {...(DRAFT.quality || {}), [f]: 1};
    saveDraft();
    $('signout').click();
    return {dw: DW, lost: draftLost};
  }, P[4]);
  await N.waitForTimeout(500);
  const na = await N.evaluate(() => ({
    token: TOKEN,
    toast: (document.querySelector('.adm-toast') || {}).textContent || '',
    layer: !!document.querySelector('.adm-sealing')
  }));
  if (nb.dw !== null || !nb.lost || na.token !== 'demo' || !/could not be sealed/.test(na.toast) || na.layer)
    fails.push(F + `without IndexedDB, Sign out did not warn and stay with the visit's edit ${JSON.stringify({nb, na})}`);
  // A draft from before the store whose move fails (Codex review #1078): it stays in localStorage, and Sign out warns
  // and stays rather than reporting a seal while it is left there in plain
  const M = await sc.newPage();
  await M.addInitScript(f => {
    localStorage.setItem('demo:reefid-curation-draft', JSON.stringify({v: 1, genera: {}, quality: {[f]: 1}}));
    let t;
    Object.defineProperty(window, 'ddbTab', {
      configurable: true,
      get: () => t,
      set: real =>
        (t = o => {
          const T = real(o);
          T.migrate = () => Promise.reject(new Error('storage full'));
          return T;
        })
    });
  }, P[4]);
  await M.goto(base + 'admin.html?demo#coral/photos/quality');
  await M.waitForFunction(() => typeof DW !== 'undefined' && DW && DW.ready && !DW.busy, null, {timeout: 60000});
  await M.evaluate(() => $('signout').click());
  await M.waitForTimeout(800);
  const mv = await M.evaluate(() => ({
    token: TOKEN,
    kept: !!localStorage.getItem('demo:reefid-curation-draft'),
    out: !!DW.out,
    toast: (document.querySelector('.adm-toast') || {}).textContent || ''
  }));
  if (mv.token !== 'demo' || !mv.kept || mv.out || !/could not be sealed/.test(mv.toast))
    fails.push(F + `a draft whose move failed was left in plain by a Sign out that did not warn ${JSON.stringify(mv)}`);
  // The store opens but its first read fails (Codex review #1078): no store, and leaving the page warns
  const R = await sc.newPage();
  await R.addInitScript(() => {
    let t;
    Object.defineProperty(window, 'ddbTab', {
      configurable: true,
      get: () => t,
      set: real =>
        (t = o => {
          const T = real(o);
          T.load = () => Promise.reject(new Error('read failed'));
          return T;
        })
    });
  });
  await R.goto(base + 'admin.html?demo#coral/photos/quality');
  await R.waitForFunction(() => typeof snap !== 'undefined' && snap !== null, null, {timeout: 60000});
  const rl = await R.evaluate(() => ({dw: DW, busy: draftBusy()}));
  if (rl.dw !== null || !rl.busy) fails.push(F + `a store whose first read failed was used, or leaving did not warn ${JSON.stringify(rl)}`);
  // The one-time move of a draft kept in localStorage before the store (draftMove): its edit is in the draft and the
  // store, and both keys are gone (a context of its own: an empty store)
  const vc = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
  await vc.route(
    u => !u.href.startsWith(base),
    r => r.abort()
  );
  const V = await vc.newPage();
  V.on('pageerror', e => errs.push(e.stack || e.message));
  await V.addInitScript(f => {
    if (sessionStorage.getItem('smoke-moved')) return;
    sessionStorage.setItem('smoke-moved', '1');
    localStorage.setItem(
      'demo:reefid-curation-draft',
      JSON.stringify({v: 1, genera: {}, quality: {[f]: 3}, _tab: {rev: 'old.1', seen: null}})
    );
    localStorage.setItem('demo:reefid-curation-base', JSON.stringify({v: 1, genera: {}}));
  }, P[4]);
  await V.goto(base + 'admin.html?demo#coral/photos/quality');
  await V.waitForFunction(() => typeof DW !== 'undefined' && DW && DW.ready && DW.seen && !DW.busy, null, {timeout: 60000});
  const mo = await V.evaluate(
    f => ({
      draft: (DRAFT.quality || {})[f],
      keys: ['demo:reefid-curation-draft', 'demo:reefid-curation-base'].filter(k => localStorage.getItem(k) !== null),
      tab: '_tab' in DRAFT
    }),
    P[4]
  );
  const ms = await stored(V);
  if (mo.draft !== 3 || mo.keys.length || mo.tab || !ms.draft)
    fails.push(F + `the draft kept in localStorage did not move into the store ${JSON.stringify({mo, ms})}`);
  // The site's ?draft preview (app.js curation) reads the admin's store (the real one: the preview is never the demo's)
  const W = await vc.newPage();
  await W.goto(base + 'privacy.html');
  await W.evaluate(
    () =>
      new Promise((ok, ko) => {
        const r = indexedDB.open('reefid-admin-draft', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('draft');
        r.onerror = ko;
        r.onsuccess = () => {
          const t = r.result.transaction('draft', 'readwrite');
          t.objectStore('draft').put(
            {j: JSON.stringify({v: 1, genera: {}, quality: {'smoke-preview': 1}}), rev: 'x.1', seen: null},
            'draft'
          );
          t.oncomplete = () => (r.result.close(), ok());
          t.onerror = ko;
        };
      })
  );
  await W.goto(base + 'index.html?draft');
  await W.waitForFunction(() => typeof curation === 'function', null, {timeout: 60000});
  const pv = await W.evaluate(() => curation().then(c => (c.quality || {})['smoke-preview'] || null));
  if (pv !== 1) fails.push(F + `the site's ?draft preview did not read the admin's stored draft (${pv})`);
  await vc.close();
  if (errs.length) fails.push(F + 'page errors: ' + errs.slice(0, 3).join(' | '));
  await sc.close();
}
// What the admin waits for when it opens (the phone's load time, Pierre 2026-11-19): data/suggest.json, the largest file a Players
// page would wait for, is held back by the test. Opened on Players › Activity (the default), the page draws without it and
// the suggestions follow (admin.js sugLater: laid over the candidates, the auto-sort run), and a page that needs them, asked
// for before they are in, shows Loading… and then draws; opened on a page that needs them, it waits for them as it always did.
// Once, at 1280.
async function loadPart(b, base, fails) {
  const F = 'load: ',
    lc = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
  await lc.route(
    u => !u.href.startsWith(base),
    r => r.abort()
  );
  // One made-up judgment, for a candidate of data/cand.json (the real data/suggest.json may name none of them: 2026-11-03).
  const CF = Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/cand.json'))).cand || {}).flat()[0].f;
  let held = null,
    asked = 0;
  await lc.route(
    u => u.href.startsWith(base) && u.pathname === '/data/suggest.json',
    async r => {
      asked++;
      if (held) await held.p;
      r.fulfill({contentType: 'application/json', body: JSON.stringify({v: 1, cand: {[CF]: {v: 'wide', q: 3, k: 'best', fm: 'M'}}})});
    }
  );
  // waits for the page to ask for data/suggest.json (up to 20 s: the late read starts when the sheet's reads are in and the page is idle)
  const askedOnce = async () => {
    for (let i = 0; i < 200 && !asked; i++) await new Promise(ok => setTimeout(ok, 100));
    return asked > 0;
  };
  const hold = () => {
    const h = {};
    h.p = new Promise(ok => (h.go = ok));
    held = h;
    asked = 0;
    return h;
  };
  const errs = [],
    open = async hash => {
      const p = await lc.newPage();
      p.on('pageerror', e => errs.push(e.stack || e.message));
      await p.goto(base + 'admin.html?demo&late' + hash);
      return p;
    },
    shown = (p, re) =>
      p
        .waitForFunction(re => re.test(document.getElementById('view').innerText), re, {timeout: 60000})
        .then(
          () => true,
          () => false
        ),
    late = p => p.evaluate(() => typeof SUG_LATE === 'function'),
    laid = p =>
      p.evaluate(
        f =>
          Object.values(DATA.cand)
            .flat()
            .some(x => x.f === f && x.j && x.j.q === 3) && ((SUG || {}).cand || {})[f],
        CF
      );
  // 1. Activity (the default) draws while the suggestions are held; they are laid when they come
  let h = hold(),
    p = await open('');
  if (!(await shown(p, /ANSWERS/))) fails.push(F + 'Activity did not draw while data/suggest.json was held back');
  if (!(await late(p)) || (await p.evaluate(() => Object.keys(SUG).length)))
    fails.push(F + 'Activity waited for the suggestions (nothing left to lay)');
  if (!(await askedOnce())) fails.push(F + 'the suggestions were not asked for once the sheet reads were in');
  h.go();
  await p.waitForFunction(() => SUG_LATE === null, null, {timeout: 30000}).catch(() => fails.push(F + 'the suggestions never came in'));
  if (!(await laid(p))) fails.push(F + 'the suggestions were not laid over the candidates when they came late');
  if (!(await shown(p, /ANSWERS/))) fails.push(F + 'Activity was lost when the suggestions came in');
  await p.close();
  // 2. a page that needs them, asked for at once: Loading…, then it draws
  h = hold();
  p = await open('');
  if (!(await shown(p, /ANSWERS/))) fails.push(F + 'Activity did not draw (gate check)');
  await p.evaluate(() => (location.hash = '#coral/photos/candidates'));
  if (!(await shown(p, /^\s*Loading/))) fails.push(F + 'a page that needs the suggestions drew without them');
  if (!(await late(p))) fails.push(F + 'the suggestions were already in (gate check is void)');
  h.go();
  await p
    .waitForFunction(() => SUG_LATE === null && !/^\s*Loading/.test(document.getElementById('view').innerText), null, {timeout: 60000})
    .catch(() => fails.push(F + 'the page that waited for the suggestions never drew'));
  if (!(await laid(p))) fails.push(F + 'the page drew before the suggestions were laid');
  await p.close();
  // 3. opened on a page that needs them: nothing is drawn, nothing started, until they are in (as before)
  h = hold();
  p = await open('#coral/photos/candidates');
  if (!(await askedOnce())) fails.push(F + 'a page that needs the suggestions did not ask for them');
  if (await p.evaluate(() => typeof DRAFT !== 'undefined' && !!DRAFT && !!DRAFT.genera))
    fails.push(F + 'a page that needs the suggestions started without them');
  h.go();
  await p.waitForFunction(() => typeof DRAFT !== 'undefined' && DRAFT && DRAFT.genera, null, {timeout: 60000});
  if ((await late(p)) || !(await laid(p))) fails.push(F + 'opened on Candidates, the suggestions were not laid at the start');
  await p.close();
  if (errs.length) fails.push(F + 'page errors: ' + errs.slice(0, 3).join(' | '));
  await lc.close();
  await lazyPart(b, base, fails);
}
// What a visit to Activity does not fetch (admin.js lazyLoad; Pierre, 2026-11-19): the Analyses scripts come with their first
// page (one after the other: a failed analysis.js never runs admin-analyses.js). The fish auto-sort (data/fish-cand.json) is
// not one of them: rule A1 has it populate the draft at each admin load, so a visit that stays on Players still gets it, at
// idle, after the first page is drawn. The demo itself needs analysis.js and admin-demo.js, in before the first read;
// admin-heatmap.js stays a plain tag (a Journey names its heatLab). Once, at 1280.
async function lazyPart(b, base, fails) {
  const F = 'lazy: ',
    lc = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
  await lc.route(
    u => !u.href.startsWith(base),
    r => r.abort()
  );
  const errs = [],
    open = async hash => {
      const p = await lc.newPage(),
        reqs = [];
      p.on('pageerror', e => errs.push(e.stack || e.message));
      // when Activity's content first stood on the page (the page's own clock, as the resource timings of the fetches are)
      await p.addInitScript(() => {
        new MutationObserver(() => {
          const v = document.getElementById('view');
          if (v && !window.DRAWN_AT && /ANSWERS/.test(v.innerText)) window.DRAWN_AT = performance.now();
        }).observe(document, {childList: true, subtree: true, characterData: true});
      });
      // scripts and fetches only: the Analyses worker asks for analysis.js again, as a worker
      p.on('request', r => r.resourceType() !== 'worker' && reqs.push(new URL(r.url()).pathname.slice(1)));
      await p.goto(base + 'admin.html?demo&late' + hash);
      return {p, reqs};
    },
    wait = (p, fn, arg) =>
      p.waitForFunction(fn, arg, {timeout: 60000}).then(
        () => true,
        () => false
      ),
    asked = (reqs, f) => reqs.filter(x => x === f).length,
    analysesIn = () => typeof renderAnalyses === 'function' && !/^\s*Loading/.test(document.getElementById('view').innerText);
  // 1. Activity: drawn, the suggestions in, the idle time of the fish auto-sort over: none of the lazy files was asked for, and
  // the fish auto-sort (rule A1: at each admin load, a visit that stays on Players too) has run, after the first page was drawn
  let {p, reqs} = await open('');
  if (!(await wait(p, () => /ANSWERS/.test(document.getElementById('view').innerText)))) fails.push(F + 'Activity did not draw');
  if (!(await wait(p, () => SUG_LATE === null))) fails.push(F + 'the suggestions never came in');
  if (!(await p.evaluate(() => Object.keys((SUG && SUG[AK]) || {}).length)))
    fails.push(F + 'the suggestions hold no fish judgment (the fish auto-sort check is void)');
  // the auto-sort's candidate file, by the address the admin reads it at (a subject's admin files: it moves with its folder)
  const FC = await p.evaluate(() => ASORT.admin.files.cand);
  if (!FC || !/fish-cand\.json$/.test(FC)) fails.push(F + `the auto-sort's candidate file is ${FC}`);
  await p.waitForTimeout(6000); // past the idle callback's 4 s
  // the demo's own pair (analysis.js may be asked for twice: the worker of the demo's report is a request too)
  if (asked(reqs, 'admin-demo.js') !== 1 || !asked(reqs, 'analysis.js'))
    fails.push(F + 'the demo did not ask for admin-demo.js once and analysis.js');
  if (asked(reqs, 'admin-analyses.js')) fails.push(F + 'Activity asked for admin-analyses.js');
  // the fish auto-sort read its candidates once, after the opening page was on screen (never on its critical path), and
  // populated the draft; the page stayed on Players all along
  if (asked(reqs, FC) !== 1) fails.push(F + `Activity (no page past Players): the fish auto-sort read ${FC} ${asked(reqs, FC)} times`);
  if (!(await wait(p, () => ASORT_GO === null))) fails.push(F + 'the fish auto-sort never finished');
  const ft = await p.evaluate(f => {
    const e = performance.getEntriesByType('resource').find(r => r.name.endsWith(f));
    return {drawn: window.DRAWN_AT || 0, read: e ? e.startTime : 0, auto: Object.keys((DRAFT[AK] || {}).auto || {}).length};
  }, FC);
  if (!ft.drawn || !ft.read || ft.read < ft.drawn)
    fails.push(F + `the fish auto-sort read its candidates before the opening page was drawn ${JSON.stringify(ft)}`);
  if (!ft.auto) fails.push(F + 'a visit that stays on Players got no fish proposals in its draft');
  // 2. another Players page (a Journey names the heatmap's heatLab): nothing more asked for
  await p.evaluate(() => (location.hash = '#players/list'));
  if (!(await wait(p, () => !!document.querySelector('.adm-urow')))) fails.push(F + 'Players › List did not draw');
  await p.waitForTimeout(1000);
  if (asked(reqs, FC) !== 1) fails.push(F + 'Players › List read the fish candidates again');
  // 3. an Analyses page: its scripts come one after the other, the page draws itself
  await p.evaluate(() => (location.hash = '#coral/analyses/overview'));
  if (!(await wait(p, analysesIn))) fails.push(F + 'the Analyses page did not draw after its scripts came');
  if (asked(reqs, 'admin-analyses.js') !== 1) fails.push(F + `admin-analyses.js asked for ${asked(reqs, 'admin-analyses.js')} times`);
  if (asked(reqs, FC) !== 1) fails.push(F + 'the Analyses page read the fish candidates again');
  // another Analyses view: nothing asked for again
  await p.evaluate(() => (location.hash = '#coral/analyses/difficulty/formats'));
  if (!(await wait(p, analysesIn))) fails.push(F + 'a second Analyses view did not draw');
  if (asked(reqs, 'admin-analyses.js') !== 1) fails.push(F + 'admin-analyses.js asked for again by a second Analyses view');
  await p.close();
  // 4. opened straight on an Analyses address (the script not in when the page first asks): drawn, asked for once
  ({p, reqs} = await open('#coral/analyses/overview'));
  if (!(await wait(p, analysesIn))) fails.push(F + 'an Analyses address opened straight did not draw');
  if (asked(reqs, 'admin-analyses.js') !== 1)
    fails.push(F + `opened straight: admin-analyses.js asked for ${asked(reqs, 'admin-analyses.js')} times`);
  await p.close();
  // 5. a script that cannot be fetched: the page says so, and draws when asked for again
  let cut = true;
  await lc.route(
    u => u.href.startsWith(base) && u.pathname === '/admin-analyses.js',
    r => (cut ? r.abort() : r.fallback())
  );
  ({p, reqs} = await open('#coral/analyses/overview'));
  if (!(await wait(p, () => /could not be loaded/.test(document.getElementById('view').innerText))))
    fails.push(F + 'an Analyses script that failed to load left no word on the page');
  cut = false;
  await p.evaluate(() => (location.hash = '#coral/players/activity'));
  await p.evaluate(() => (location.hash = '#coral/analyses/overview'));
  if (!(await wait(p, analysesIn))) fails.push(F + 'the Analyses page did not draw when asked for again');
  await p.close();
  if (errs.length) fails.push(F + 'page errors: ' + errs.slice(0, 3).join(' | '));
  await lc.close();
}
(async () => {
  const run = slot.parts(PARTS, {main: ['main'], photos: ['photos'], rest: ['actions', 'players', 'seal']}),
    ws = slot.widths(WIDTHS);
  await slot('admin.smoke');
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const b = await chromium.launch(),
    fails = [],
    out = [];
  for (const w of ws) {
    // Behaviour once, layout at both widths (test-suite review D6, 2026-11-04, approved by Pierre): every check whose result
    // can depend on the width (each view and old address landing on its tab or phone menu with no sideways scroll, the
    // subject switch, the Analyses charts and their cards, Players' "yest.", a long name on a phone, a journey's chart
    // labels, Activity's charts, Overview, Health and Stops with no sideways scroll, no page error, the demo's storage keys) runs at
    // 390 and 1280; the actions and data checks (sorting, replays, rename, merge, delete, journeys, events, Candidates,
    // the auto-sort, Publish…) run once, at 1280. SMOKE_W=390 runs the layout checks alone.
    const once = w === 1280;
    const ctx = await b.newContext({
      viewport: {width: w, height: 800},
      serviceWorkers: 'block',
      ...(process.env.SHOTS ? {deviceScaleFactor: 2} : {})
    });
    await ctx.route(
      u => !u.href.startsWith(base),
      r => {
        const url = r.request().url();
        if (/script\.google|api\.github/.test(url)) out.push(url);
        // SHOTS: the fish photos (iNaturalist) are shown in the screenshots, fetched once by curl (the proxy's settings)
        if (process.env.SHOTS && /^https:\/\/inaturalist-open-data\.s3\.amazonaws\.com\/photos\//.test(url))
          try {
            return r.fulfill({
              contentType: 'image/jpeg',
              body: require('child_process').execFileSync('curl', ['-sfL', '--max-time', '20', url])
            });
          } catch (e) {}
        r.abort();
      }
    );
    // Candidate pass of the judging agent (data/suggest.json "cand", tools/judging_cand.py): made-up judgments. The auto-sort
    // (autosort.js) decides the sure ones at load: CF[0] a sure add (Good, Corallites), CF[1] a sure near-duplicate
    // (rejected), CF[2] a comparison image (left set aside, Pierre's), CF[3] unsure (his); CHK, a sure add that the
    // 1-in-20 draw makes a Check (shown to him blind).
    // The auto-sort only decides photos nobody decided, so these are taken among the candidates of a game genus that
    // Pierre's real curation.json never names (no add, move, hide, Not this genus, reject mark, exclusion, rating, form,
    // crop or auto-log entry): the first entries of data/cand.json were often ones he had already decided, and every publish
    // of his and every candidate refill changed the result (2026-11-03). CF[0] also has metrics that cannot stop a sure
    // Good add (autosort.js metFlag, with the admin's percentiles).
    const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f))),
      CUR = rd('curation.json'),
      CUR_S = JSON.stringify(CUR),
      named = f => CUR_S.includes(JSON.stringify(f)) || CUR_S.includes(JSON.stringify('cand:' + f)),
      DJ = rd('data.json'),
      CJ = rd('data/cand.json').cand || {},
      MET = rd('data/metrics.json').m || {},
      {autoCheck, metFlag, curIdx, pierreOf} = require('../autosort.js'),
      GAME = new Set(require('../core.js').gameOf(DJ)),
      FREE = Object.entries(CJ)
        .filter(([g]) => GAME.has(g))
        .flatMap(([, L]) => L)
        .filter(x => !named(x.f)),
      SH = [...new Map([...Object.values(DJ.cand || {}), ...Object.values(CJ)].flat().map(x => [x.f, x])).values()]
        .filter(x => x.r && MET[x.f])
        .map(x => MET[x.f][0])
        .sort((a, b) => a - b),
      REF = SH.length ? {lo: SH[Math.floor(SH.length * 0.05)], hi: SH[Math.floor(SH.length * 0.95)]} : null,
      CF0 = FREE.find(x => !autoCheck(x.f) && !metFlag({keep: 'add'}, {q: 3}, MET[x.f], REF)),
      CF = [CF0, ...FREE.filter(x => x !== CF0 && !autoCheck(x.f)).slice(0, 3)].map(x => x && x.f),
      CHK = (FREE.find(x => autoCheck(x.f)) || {}).f;
    if (CF.some(f => !f) || !CHK) throw new Error(`not enough undecided candidates for the auto-sort test: ${CF} ${CHK}`);
    // The fish auto-sort (admin plan PR 4, autosort.js treeRun): FF[0] a sure add, FF[1] a sure near-duplicate, FF[2] a
    // sure add Pierre marked Not this (curation.json fish out, his click only): never proposed again.
    // FC: a sure add drawn as a Check (autoCheck): logged, not applied, Pierre's to answer blind in the fish Candidates.
    // FF[3]: a photo the auto-sort set aside earlier (log r), judged since a sure add with a crop: brought back (Q438, b).
    // FF[4]: a photo the auto-sort put in earlier (log ate), judged since a sure rejection (other species one could take for
    // it): taken out, set aside, logged r (the route out, rule A1).
    const FCAND = rd('data/fish-cand.json').cand,
      FALL = Object.entries(FCAND).flatMap(([sid, L]) => L.map(x => [sid, x.f])),
      FF = FALL.filter(([, f]) => !autoCheck(f)).slice(0, 5),
      FC = FALL.find(([, f]) => autoCheck(f));
    // Pierre's own auto-sort log (curation.json "auto": his checks, corrections and undos) would move the agreement line
    // and the decisions list under the test, so the admin gets a controlled log in its place: 40 decisions logged earlier
    // the same day, rejections of photos he rejected too (no comparison, so the agreement is the test's own). The test's
    // decisions come after them in the day's log, and must still be listed first (the latest 30). The rest of his curation
    // is served as it is.
    const ci = curIdx(CUR),
      now = new Date(),
      day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
      LOG = Object.fromEntries(
        Object.keys(CUR.seen || {})
          .filter(k => k.startsWith('cand:') && pierreOf(CUR, ci, k.slice(5)).keep === 'reject')
          .slice(0, 40)
          .map(k => [k.slice(5), 'r'])
      );
    // To do › Share-alike needs share-alike photos on the site, and Pierre may remove the real ones at any Publish (he
    // removed the last ones on 2026-11-06): three of his own photos (never out of the presence rule) are served as CC BY-NC-SA.
    const SA = Object.entries(DJ.gen)
      .flatMap(([g, x]) => Object.values(x.views || {}).flatMap(L => L.filter(p => p.own && p.src).slice(0, 1)))
      .filter(p => !named(p.f))
      .slice(0, 3);
    if (SA.length < 3) throw new Error('not enough photos of Pierre to stand for share-alike ones');
    SA.forEach(p => Object.assign(p, {lic: 'cc-by-nc-sa', a: p.a.replace(/\(CC[^)]*\)/, '(CC BY-NC-SA)')}));
    await ctx.route(
      u => u.href.startsWith(base) && u.pathname === '/data.json',
      r => r.fulfill({contentType: 'application/json', body: JSON.stringify(DJ)})
    );
    await ctx.route(
      u => u.href.startsWith(base) && u.pathname === '/curation.json',
      r =>
        r.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({
            ...CUR,
            auto: {[day]: LOG},
            fish: {
              out: {[FF[2][1]]: 'x'},
              seen: {[FF[3][1]]: 1},
              add: {[FF[4][1]]: FF[4][0]},
              tags: {[FF[4][1]]: 'p1g0sl1'},
              ease: {[FF[4][1]]: 3},
              auto: {'2026-10-30': {[FF[3][1]]: 'r', [FF[4][1]]: 'ate'}}
            }
          })
        })
    );
    // A report handled (reports-handled.json, the agents'), with a Linear issue and no PR number as its evidence: shown
    // nowhere on the Reports page, in no fold (Pierre, 2026-11-29). The entry's other forms (a PR, a repository file) are
    // read by the same engine, tests/core.test.js handledSeen.
    await ctx.route(base + 'reports-handled.json', r =>
      r.fulfill({contentType: 'application/json', body: JSON.stringify({demorep1: {issue: 'REE-1', at: '2026-11-29'}})})
    );
    await ctx.route(base + 'data/suggest.json', r =>
      r.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          v: 1,
          cand: {
            [CF[0]]: {v: 'macro', q: 3, k: 'best', fm: 'x'},
            [CF[1]]: {v: 'wide', q: 1, k: 'dup', fm: 'M', n: 'Same colony as 1'},
            [CF[2]]: {v: 'wide', q: 2, g: 'cmp', fm: 'M', n: 'Two genera side by side'},
            [CF[3]]: {v: 'wide', q: 3, k: 'best', fm: 'B', u: ['quality'], n: 'Soft?'},
            [CHK]: {v: 'wide', q: 2, k: 'best', fm: 'B', c: [0.2, 0.25, 0.8, 0.75]},
            // an older pass's identity judgement: never read by the admin (autosort.js visualOnly, in sugGet)
            'zz-identity-cand': {v: 'wide', q: 2, g: 'Porites', fm: 'M', u: ['genus'], n: 'Looks like Porites'}
          },
          photo: {'zz-identity-photo': {genus: 'Porites', unsure: ['genus'], from: 'Acropora'}},
          fish: {
            [FF[0][1]]: {jt: 'p1g0sm1', e: 5, k: 'best', ph: 'female'},
            [FF[1][1]]: {jt: 'p1g0sm1', e: 4, k: 'dup'},
            [FF[2][1]]: {jt: 'p1g0sm1', e: 5, k: 'best'},
            [FF[3][1]]: {jt: 'p1g0sl1', e: 4, k: 'best', c: [0.2, 0.1, 0.8, 0.9]},
            [FF[4][1]]: {jt: 'p1g0slk', e: 2, k: 'best'},
            [FC[1]]: {jt: 'o1g1sso', e: 3, k: 'best', n: 'Demo check'}
          },
          by: {[FF[3][0]]: {fish: {by: 'claude', at: day, n: 1}}, [FF[4][0]]: {fish: {by: 'claude', at: day, n: 1}}}
        })
      })
    );
    const p = await ctx.newPage(),
      errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => {
      if (m.type() === 'error' && !/Failed to load resource|net::ERR_/.test(m.text())) errs.push(m.text());
    });
    p.on('dialog', d => d.accept());
    // Waits for the page's state, not a fixed time (test-suite review, 2026-11-04: 300 + 200 ms at each of ~90 steps per
    // width): no demo call in flight (admin-demo.js DEMO_PENDING), no "Loading…" note, both for three frames in a row
    // (the hash change and the render a reply starts land within a frame). The Analyses pages wait up to 60 s: the demo
    // fits their report in a Web Worker, which a slow CI runner can take longer than 15 s to finish.
    // SHOTS=<dir>: screenshots of a few states for the PR (2x, the page's own size), else nothing.
    const shot = async (name, sel) => {
      if (!process.env.SHOTS) return;
      const path = require('path').join(process.env.SHOTS, name + '.png'),
        el = sel && (await p.$(sel));
      if (el) {
        await el.scrollIntoViewIfNeeded();
        await el.screenshot({path});
      } else await p.screenshot({path});
    };
    const settle = async () => {
      await p.evaluate(() => (window.__calm = 0));
      const timeout = /^#analyses/.test(await p.evaluate(() => location.hash)) ? 60000 : 15000;
      await p
        .waitForFunction(
          () => {
            const busy = window.DEMO_PENDING > 0 || /^\s*Loading/.test((document.querySelector('#view .note') || {}).textContent || '');
            window.__calm = busy ? 0 : (window.__calm || 0) + 1;
            return window.__calm >= 3;
          },
          null,
          {timeout, polling: 'raf'}
        )
        .catch(async () =>
          fails.push(
            `${w}px ${await p.evaluate(() => location.hash)}: still loading (${await p.evaluate(() => window.DEMO_PENDING)} demo call(s) in flight)`
          )
        );
    };
    const go = async h => {
      errs.length = 0;
      // The corals' pages are under coral/ like the others' (REE-256): an address given without a prefix is the corals'
      // (a shared page's own address, no prefix, stays as it is).
      const a = /^(?:coral|fish|seaslug)\/|^players\/(?:list|visits|groups)(?![A-Za-z/-])/.test(h) ? h : 'coral/' + h;
      await p.evaluate(h => (location.hash = h), a);
      await settle();
      if (errs.length) fails.push(`${w}px #${h}: ${errs.slice(0, 3).join(' | ')}`);
    };
    // A genus page: its node in Photos › Tree › Key, the genus as the last segment (the Genera tab was folded into the Tree).
    const goGenus = g => go('photos/tree/key/' + encodeURIComponent(g));
    const text = () => p.evaluate(() => document.getElementById('view').innerText);
    // One player's heatmap for an id with no answers on the side on screen (a deleted, merged or archived account's: rule
    // D7): no map, no number, the id never offered in the picker, one line. '' when so, else what showed.
    const heatNobody = async id => {
      await go('analyses/difficulty/heatmap?player=' + encodeURIComponent(id));
      const g = await p.evaluate(id => {
        const s = document.querySelector('#view [data-hmwho]');
        return {
          map: !!document.querySelector('#view .adm-hmt, #view .adm-kpis'),
          note: (document.querySelector('#view p.note') || {}).textContent,
          listed: !!s && [...s.options].some(o => o.value === id && !o.disabled)
        };
      }, id);
      return g.map || g.listed || g.note !== 'No answers from this player here.' ? JSON.stringify(g) : '';
    };
    await p.goto(base + 'admin.html?demo');
    await p.waitForFunction(() => typeof DRAFT !== 'undefined' && DRAFT && DRAFT.genera, null, {timeout: 30000});
    // Visual criteria only (Pierre, 2026-12-09): the eager read of data/suggest.json (the admin opened on a page other
    // than Players) goes through visualOnly too: no other-genus suggestion, no doubt on the genus.
    const idj = await p
      .waitForFunction(
        () =>
          SUG &&
          SUG.cand &&
          SUG.cand['zz-identity-cand'] && {c: SUG.cand['zz-identity-cand'], ph: (SUG.photo || {})['zz-identity-photo'] || null},
        null,
        {
          timeout: 30000
        }
      )
      .then(h => h.jsonValue())
      .catch(() => null);
    if (!idj || idj.c.g || idj.c.u.join() !== 'keep' || idj.ph)
      fails.push(`${w}px: an identity judgement reached the admin (${JSON.stringify(idj)})`);
    if (!(await p.$('.adm-demo'))) fails.push(`${w}px: no demo banner`);
    if (await p.$('.adm-lock')) fails.push(`${w}px: lock screen shown in demo mode`);
    // The end of a width's pass: its page errors, the real admin keys never written, the context closed.
    const finish = async () => {
      if (errs.length) fails.push(`${w}px actions: ${errs.slice(0, 3).join(' | ')}`);
      const keys = await p.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)]);
      const real = keys.filter(k => /^reefid-(curation|admin)/.test(k));
      if (real.length) fails.push(`${w}px: demo wrote real admin keys: ${real.join(', ')}`);
      await ctx.close();
    };
    // A run without the main part (SMOKE_PART=rest or photos: tests/slot.js parts) runs its parts alone, in the whole
    // run's order, and skips the rest of the pass.
    if (!run.has('main')) {
      if (once && run.has('actions')) await timed('actions', actionsPart);
      if (run.has('players')) await timed('players', playersPart);
      if (once && run.has('photos')) await timed('photos', photosPart);
      await finish();
      continue;
    }
    // Opened with no address, the page shows Players › Activity, the recent sessions (Pierre, 2026-11-05; it was Players ›
    // List from 2026-11-04), on a phone as on a desktop.
    {
      const tab = await p.evaluate(() => (document.querySelector('#subnav .adm-subtabs [aria-pressed="true"]') || {}).textContent || '');
      const menu = await p.evaluate(() => ((document.getElementById('modesel') || {}).selectedOptions || [])[0]?.textContent || '');
      if (!/Activity/.test(tab + ' ' + menu)) fails.push(`${w}px: opened with no address on "${tab || menu}", not Players › Activity`);
      // Every subject has its Activity (Pierre, 2026-11-06, the Players pages per subject): the Fish switch lands on it.
      const fishHref = await p.evaluate(() => (document.querySelector('#subj [data-subj="fish"]') || {}).getAttribute?.('href') || '');
      if (fishHref && fishHref !== '#fish/players/activity')
        fails.push(`${w}px: the Fish switch opens ${fishHref}, not #fish/players/activity`);
    }
    // 9 tabs in 3 groups (Pierre, 2026-11-03), every former page a view: each view and each old address lands on its tab
    // (pressed in the tab row, or selected in the phone menu) and view (pressed in the view switch), with no page error and
    // no sideways scroll.
    const where = () =>
      p.evaluate(() => ({
        tab: (document.querySelector('#subnav .adm-subtabs [aria-pressed="true"]') || {}).textContent || '',
        menu: ((document.getElementById('modesel') || {}).selectedOptions || [])[0]?.textContent || '',
        view: (document.querySelector('#subnav .adm-views [aria-pressed="true"]') || {}).dataset?.view ?? null,
        views: document.querySelectorAll('#subnav .adm-views a').length,
        shown: !!document.querySelector('#subnav .adm-views') && document.querySelector('#subnav .adm-views').offsetParent !== null,
        wide: document.documentElement.scrollWidth - innerWidth
      }));
    const ROUTES = await p.evaluate(() => {
      // The corals' tabs (a tab for one unit rank only, Families, is checked on the fish side below).
      const L = TABS.filter(t => !t[4].rank).flatMap(t => {
        // a view for one unit rank only, or a review axis of the tree builder (fish Photo review), is checked below
        const V = t[2].filter(([, , o]) => !o.rank && (!o.axis || reviewBuild(ASUBJ).axes.includes(o.axis)));
        return V.map(([h, v]) => ({h, tab: t[1], view: V.length > 1 ? h : null, n: V.length, name: v}));
      });
      // Deep links under a view: a genus page, Where to look open in full (a filter after '?'), a player's journey.
      return [
        ...L,
        {h: 'photos/tree/key/' + Object.keys(DATA.gen)[1], tab: 'Tree', view: 'photos/tree/key', n: 2},
        {h: 'inbox/coverage/games?look=all', tab: 'Coverage', view: 'inbox/coverage/games', n: 3},
        {h: 'players/list/journey/Ana Demo', tab: 'List', view: null, n: 1}
      ];
    });
    // Pierre, 2026-11-04: no tab holds a view of its own name, no group a tab of its own name.
    const same = await p.evaluate(() => [
      ...TABS.filter(t => t[2].length > 1 && t[2].some(([, v]) => v === t[1])).map(t => t[1]),
      ...GROUPS.filter(([, g, L]) => L.some(t => t[1] === g)).map(([, g]) => g)
    ]);
    if (same.length) fails.push(`${w}px: a tab or group named like what it holds: ${same.join(', ')}`);
    // Addresses (URL refonte, Q53-Q56): #group/tab/view, each segment the word on screen, lower case, joined by '-'.
    {
      const bad = await p.evaluate(() =>
        TABS.flatMap(t =>
          t[2]
            .filter(([h, v]) => {
              const seg = h.split('/'),
                word = x =>
                  x
                    .toLowerCase()
                    .replace(/&/g, '')
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-|-$/g, '');
              // a tab of one view has no view segment, unless that view is named for the views to come (Tree › Key, WoRMS
              // later: its address keeps its view's word)
              const named = t[2].length > 1 || seg.length === 3;
              return seg.length !== (named ? 3 : 2) || !/^[a-z0-9-]+(\/[a-z0-9-]+)+$/.test(h) || (named && seg[2] !== word(v));
            })
            .map(([h]) => h)
        )
      );
      if (bad.length) fails.push(`${w}px: addresses not #group/tab/view in the words on screen: ${bad.join(' ')}`);
    }
    if (ROUTES.length - 3 < 18) fails.push(`${w}px: fewer than 18 views`);
    for (const r of ROUTES) {
      const h = r.h;
      await go(h);
      const at = await where();
      const strip = x => x.replace(/ \(\d+\)$| ⚠$/, '');
      if (strip(at.tab) !== r.tab || strip(at.menu) !== r.tab) fails.push(`${w}px #${h}: tab ${at.tab || at.menu}, not ${r.tab}`);
      if (r.n > 1 && (at.view !== r.view || at.views !== r.n || !at.shown))
        fails.push(`${w}px #${h}: view switch ${JSON.stringify(at)}, expected ${r.view} of ${r.n}`);
      if (r.n === 1 && at.views) fails.push(`${w}px #${h}: a view switch on a one-view tab`);
      if (at.wide > 0) fails.push(`${w}px #${h}: page ${at.wide} px wider than the window`);
      const bare = await crossOnly(p);
      if (bare) fails.push(`${w}px #${h}: a bare cross control (say what it does): ${bare}`);
      // The swiper's card (Candidates): its corner control is the labelled Remove.
      if (/(^|\/)photos\/candidates$/.test(h)) {
        const rm = await p.evaluate(() => (document.querySelector('.adm-sw [data-x]') || {}).textContent);
        if (rm !== undefined && rm !== 'Remove') fails.push(`${w}px #${h}: the card's corner control reads "${rm}", not Remove`);
      }
      // No page title (second admin review: titles were uneven): no heading repeats the page's group, tab or view; the
      // headings left name a section with its count, a genus or a player.
      const titles = await p.evaluate(
        ([h, words]) => {
          const g = (GROUPS.find(x => x[0] === h.split('/')[0]) || [])[1],
            re = [...words, g].filter(Boolean).map(x => new RegExp('(^|\\W)' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|\\W)', 'i'));
          return [...document.querySelectorAll('#view h2')]
            .filter(e => !e.querySelector('small'))
            .map(e => e.textContent.trim())
            .filter(t => re.some(x => x.test(t)));
        },
        [h, [r.tab, r.name]]
      );
      if (titles.length) fails.push(`${w}px #${h}: a page title ${JSON.stringify(titles)}`);
    }
    // The course's words (REE-34 PR 4, rule W21): the admin writes them from core.js ORG, so this edition reads as it always
    // did. Each sentence of the help that holds one, the unit tags and the lists of origins and rights, the lock screen's
    // two token links (named for the app, from ORG.app), written out here as the admin shows them.
    if (w === 1280) {
      const SAID = [
        ['journey', 'genus in italics, one the IMR course names otherwise with its IMR name), each opening its'],
        ['journey', "opens by itself after the IMR course's families, circle"],
        ['journey', 'question (new to corals, IMR coral course, know corals'],
        ['fishtodo', 'To do (under its All | IMR filter; a click opens'],
        ['points', 'settle: questions for an IMR trainer (<b>Trainer</b>),'],
        ['kcov', "whoever took them): the IMR genera and the book's"],
        ['kcov', 'genera seen at Dauin (Not IMR). Every photo of the view'],
        ['kcov', 'view counts (field and IMR lecture photos), except'],
        ['rights', 'or no licence read), <b>IMR</b> IMR lecture photos, <b>book'],
        ['rights', 'page lists now (field and IMR lecture photos, not hidden),'],
        ['rights', 'named to the genus, the IMR lecture ones among them).'],
        ['cov', 'genus a game can ask (the IMR slate, Millepora and the'],
        ['cov', 'can draw from. Field and IMR lecture photos (no multi-coral,'],
        ['cov', 'the photos come from (IMR, Pierre, iNat Dauin, Philippines,'],
        ['statslog', 'and genera (a genus the IMR course names otherwise shows its IMR name), the questions on'],
        ['statsconf', 'starting from Look-alike (IMR lecture or Coral Finder'],
        ['statsheat', 'a declared look-alike (IMR lecture or Coral Finder'],
        ['pstats', 'counts them (field and IMR lecture photos of the game genera: the IMR slate, Millepora, the'],
        ['pstats', 'every game genus (the IMR slate, Millepora, the'],
        ['form', '<p>The 7 IMR growth forms (Lecture'],
        ['fishcov', 'it),<b>Phases</b> shown (an IMR phase not shown yet ends'],
        ['fishcov', "✓ Validated. <b>All / IMR</b>: every family or the IMR course's only (as on Tree)."],
        ['fishcov', "waiting to fill the gap (the IMR course's first, then the"],
        ['fishrev', 'differ: a family with IMR phase lines, or the photos'],
        ['fishmont', 'row each: the pairs the IMR course compares (its lines,'],
        [
          'units',
          "scientific names below; <b>IMR</b> tags the families and genera in the IMR course (its IMR name in the tooltip); <b>All / IMR</b> shows every family or the IMR course's only."
        ],
        ['units', 'tag, combined with All / IMR, in both views: a <b>Circle'],
        ['units', '(every family in a pair the IMR course compares, or one'],
        ['units', '4-5), every phase the IMR course names. <b>Other'],
        ['units', 'its Candidates card; its IMR name is kept. Each species'],
        ['units', "the text players see. <b>IMR</b> marks the IMR course's words: editable,"],
        ['units', "tag: the fish's are the IMR course, After the course"],
        ['units', '3 names in force, the IMR name marked; the first'],
        ['units', 'player but a player at IMR sees first. <b>✎</b> opens'],
        ['ctree', 'keeps it. <b>Key</b>: the IMR lecture groups (1 to 11),'],
        ['ctree', 'app shows them; <b>No IMR group</b> holds Millepora,'],
        ['ctree', "the genera yet. <b>All / IMR</b> shows every genus or the IMR slate's only;"],
        ['mont', 'look-alikes in force (pairs the IMR lecture or the Coral Finder'],
        ['mont', 'view, same growth form, IMR then your photos first).'],
        ['cand', 'genera of the games (the IMR slate, Millepora, the']
      ];
      const org = await p.evaluate(() => ({
        ORG,
        // Photo stats › Overview's help is its first paragraph (pstatsHeadOf, in the subject's words) and its cards
        help: {
          ...Object.fromEntries(Object.keys(HELP).map(k => [k, typeof HELP[k] === 'function' ? HELP[k]() : HELP[k]])),
          pstats: pstatsHeadOf(SUBJECTS[0], 'pstats') + HELP.pstats
        },
        origin: ORIGIN_T.imr,
        rights: RIGHTS_L.imr,
        tag: [fuImr({imr: 'Boxfish'}), fuImr({imrWith: 'Soapfishes'})]
      }));
      const want = {
        short: 'IMR',
        app: 'IMR Reef ID',
        course: 'IMR course',
        lecture: 'IMR lecture',
        lectureRef: 'IMR Lecture 6',
        list: 'IMR list',
        slate: 'IMR slate',
        trainer: 'IMR trainer'
      };
      for (const [k, v] of Object.entries(want))
        if (org.ORG[k] !== v) fails.push(`ORG.${k} is "${org.ORG[k]}", this edition's word is "${v}"`);
      for (const [k, s] of SAID) if (!String(org.help[k]).includes(s)) fails.push(`help "${k}" no longer says: ${s}`);
      if (org.origin !== 'IMR' || org.rights !== 'IMR') fails.push(`origin and rights labels: ${org.origin}, ${org.rights}`);
      if (
        org.tag[0] !== '<span class="adm-src adm-imrt" title="IMR course: Boxfish">IMR</span>' ||
        org.tag[1] !== '<span class="adm-src adm-imrt" title="IMR course: taught with the Soapfishes">IMR</span>'
      )
        fails.push(`the unit tag: ${org.tag.join(' ')}`);
      // The lock screen (no token): the fine-grained and the classic token links carry the app's name, not an older one.
      const cl = await b.newContext({viewport: {width: 1280, height: 800}, serviceWorkers: 'block'});
      await cl.route(
        u => !u.href.startsWith(base),
        r => r.abort()
      );
      const lp = await cl.newPage();
      await lp.goto(base + 'admin.html');
      await lp.waitForSelector('.adm-lock a[href*="github.com/settings"]', {timeout: 15000});
      const links = await lp.$$eval('.adm-lock a[href*="github.com/settings"]', L => L.map(a => a.getAttribute('href')));
      if (
        links.length !== 2 ||
        !links[0].startsWith(
          'https://github.com/settings/personal-access-tokens/new?name=IMR%20Reef%20ID%20curation&description=Photo%20curation%20back-office'
        ) ||
        links[1] !== 'https://github.com/settings/tokens/new?scopes=repo&description=IMR%20Reef%20ID%20curation'
      )
        fails.push(`the lock screen's token links: ${links.join(' ')}`);
      await cl.close();
    }
    // The narrowest width of rule U4, 360 px, with the phone run (no job of its own): every view with no
    // page wider than the window, and Coverage's two grids with a view column sorted (its ▲ widens the header), in a
    // context of its own so the sort it leaves behind touches nothing else (Coverage's table.cov-t was 26 px too wide).
    if (w === 390) {
      const c3 = await b.newContext({viewport: {width: 360, height: 800}, serviceWorkers: 'block'});
      await c3.route(
        u => !u.href.startsWith(base),
        r => r.abort()
      );
      const q = await c3.newPage();
      q.on('pageerror', e => fails.push(`360px: ${e.message}`));
      await q.goto(base + 'admin.html?demo');
      await q.waitForFunction(() => typeof DRAFT !== 'undefined' && DRAFT && DRAFT.genera, null, {timeout: 30000});
      const wide = async h => {
        // the corals' pages are under coral/ (REE-256; a shared page's own address has none)
        await q.evaluate(
          h => (location.hash = h),
          /^(?:coral|fish|seaslug)\/|^players\/(?:list|visits|groups)(?![A-Za-z/-])/.test(h) ? h : 'coral/' + h
        );
        await q.evaluate(() => (window.__calm = 0));
        await q
          .waitForFunction(
            () => {
              const busy = window.DEMO_PENDING > 0 || /^\s*Loading/.test((document.querySelector('#view .note') || {}).textContent || '');
              window.__calm = busy ? 0 : (window.__calm || 0) + 1;
              return window.__calm >= 3;
            },
            null,
            {timeout: 15000, polling: 'raf'}
          )
          .catch(() => fails.push(`360px #${h}: still loading`));
        return q.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      };
      for (const r of ROUTES) {
        const h = r.h,
          x = await wide(h);
        if (x > 0) fails.push(`360px #${h}: page ${x} px wider than the window`);
      }
      for (const h of ['inbox/coverage/games', 'inbox/coverage/sheets-id-key']) {
        await wide(h);
        await q.click('.cov-t [data-cs="macro"]');
        const x = await wide(h);
        if (x > 0) fails.push(`360px #${h}, sorted on a view: page ${x} px wider than the window`);
      }
      // The ? help hangs from the sticky header: it must stay inside the window and scroll to its last line (the
      // panel once ran off the bottom, with nothing to scroll). 360x640 through the ⋯ menu, then a short desktop window.
      for (const [vw, vh] of [
        [360, 640],
        [1280, 500]
      ]) {
        await q.setViewportSize({width: vw, height: vh});
        await q.evaluate(() => (location.hash = '#coral/players/activity'));
        await q.waitForSelector('#tools:not([hidden])', {timeout: 15000});
        if (vw < 600) {
          await q.click('.adm-more summary');
          await q.click('#help2');
        } else await q.click('#help');
        const hf = await q.evaluate(() => {
          const e = document.getElementById('admhelp'),
            r = e.getBoundingClientRect();
          e.scrollTop = e.scrollHeight;
          const last = e.lastElementChild.getBoundingClientRect();
          return {
            bottom: Math.round(r.bottom),
            vh: innerHeight,
            scrolls: e.scrollHeight > e.clientHeight,
            reach: Math.round(last.bottom) <= Math.round(e.getBoundingClientRect().bottom)
          };
        });
        if (hf.bottom > hf.vh || !hf.scrolls || !hf.reach) fails.push(`${vw}x${vh} admin ? help: ${JSON.stringify(hf)}`);
        // its close control is a × named Close help (it only closes: a bare cross is fine), and closes it
        const hc = await q.evaluate(() => {
          const b = document.querySelector('#admhelp > button.adm-link') || {};
          return `${b.textContent}|${b.getAttribute && b.getAttribute('aria-label')}`;
        });
        const hb = await crossOnly(q);
        if (hc !== '×|Close help' || hb)
          fails.push(`${vw}x${vh} admin ? help: its close control reads "${hc}" (bare crosses: ${hb || 'none'})`);
        await q.evaluate(() => {
          document.getElementById('admhelp').scrollTop = 0;
          const m = document.querySelector('.adm-more');
          if (m) m.open = false;
        });
        await q.click('#admhelp > button.adm-link');
        if (await q.$('#admhelp')) fails.push(`${vw}x${vh} admin ? help: Close left it open`);
        await q.evaluate(() => document.getElementById('admhelp') && document.getElementById('admhelp').remove());
        await q.evaluate(() => (document.querySelector('.adm-more') || {}).open && (document.querySelector('.adm-more').open = false));
      }
      await c3.close();
    }
    // The subject switch (admin plan PR 2): one segment per subject in the header, the corals' addresses unchanged (the
    // loop above), a subject's pages under its prefix (core.js SUBJECTS hash), only the tabs of the pages it has, a
    // page it does not have yet saying so, a link without a prefix keeping the subject when it has that page, and the
    // switch going back to the corals' page used last.
    {
      const S = await p.evaluate(() => SUBJECTS.map(s => ({id: s.id, name: s.name, hash: s.hash, pages: s.admin.pages})));
      const other = S.find(s => s.id === 'fish'),
        seg = () =>
          p.evaluate(() => ({
            subj: [...document.querySelectorAll('#subj [data-subj]')].map(a => [a.dataset.subj, a.getAttribute('aria-pressed')]),
            hash: location.hash,
            note: (document.querySelector('#view > .note') || {}).textContent || '',
            tabs: [...document.querySelectorAll('#subnav .adm-subtabs a')].map(a => a.textContent.replace(/ \(\d+\)$/, '')),
            groups: [...document.querySelectorAll('#modes [data-mode]')].filter(a => !a.hidden).map(a => a.dataset.mode),
            wide: document.documentElement.scrollWidth - innerWidth
          }));
      await go('photos/review/quality');
      let at = await seg();
      if (at.subj.length !== S.length || at.subj[0][1] !== 'true') fails.push(`${w}px Subjects: switch ${JSON.stringify(at.subj)}`);
      // A mini switch in the header line at every width (Pierre, 2026-11-06), each side its subject's icon; its name shows
      // from 600 px, a label only on phones (where the logo steps aside for it); the header's controls inside the window.
      const mini = await p.evaluate(() => {
        const mid = e => (r => r.top + r.height / 2)(e.getBoundingClientRect()),
          sw = document.getElementById('subj');
        return {
          line: Math.round(Math.abs(mid(sw) - mid(document.getElementById('tools')))),
          right: Math.round(document.getElementById('tools').getBoundingClientRect().right - innerWidth),
          icons: [...sw.querySelectorAll('a')].map(a => !!a.querySelector('svg.sji')),
          names: [...sw.querySelectorAll('.adm-sjn')].map(n => n.getBoundingClientRect().width > 2)
        };
      });
      if (mini.line > 4 || mini.right > 0 || mini.icons.some(v => !v) || mini.names.some(v => v !== w >= 600))
        fails.push(`${w}px Subjects: mini switch ${JSON.stringify(mini)}`);
      await go(other.hash + 'inbox/todo/reports');
      at = await seg();
      if (
        !at.subj.some(([id, on]) => id === other.id && on === 'true') ||
        at.note ||
        !at.tabs.includes('To do') ||
        // Its Photos group: the pages it has (Families since admin plan PR 6, Candidates since PR 5a).
        !at.groups.includes('photos')
      )
        fails.push(`${w}px Subjects: ${other.id} Reports ${JSON.stringify(at)}`);
      // Its To do (fish admin at parity): the views All, Reports, Errors, Alerts (every subject's), Health and Points; Reports and All never show the
      // corals' photo sections (core.js SUBJECTS admin todo: they showed on the fish Reports before); All ends with its photo
      // work, counts that open its pages under its prefix, a Coverage count landing on Coverage › Games with that chip
      // pressed and the same count.
      {
        const secs = () =>
          p.evaluate(() => ({
            h2: [...document.querySelectorAll('#view .adm-qhead h2')].map(h => h.firstChild.textContent.trim()),
            coral: document.querySelectorAll('#view [data-rulesec], #view [data-sasec], #view .adm-ruleq, #view .adm-saq').length,
            views: [...document.querySelectorAll('#subnav .adm-views [data-view]')].map(a => a.dataset.view),
            hl: [...document.querySelectorAll('#view [data-hline] a')].map(a => a.getAttribute('href')),
            links: [...document.querySelectorAll('#view .adm-fishtodo a')].map(a => a.getAttribute('href')),
            cov: [...document.querySelectorAll('#view .adm-fishtodo [data-ftcov]')].map(b => [b.dataset.ftcov, b.textContent]),
            wide: document.documentElement.scrollWidth - innerWidth
          }));
        const coralSec = t => /presence rule|Share-alike|rated Poor|^Suggested/i.test(t);
        const fr = await secs();
        if (fr.h2.some(coralSec) || fr.coral || !fr.h2.includes('Flagged on the site'))
          fails.push(`${w}px Subjects: ${other.id} Reports sections ${JSON.stringify(fr)}`);
        await go(other.hash + 'inbox/todo/all');
        await p
          .waitForFunction(() => document.querySelector('#view [data-fishwork]'), null, {timeout: 60000})
          .catch(() => fails.push(`${w}px Subjects: ${other.id} To do › All, no photo work drawn`));
        const fa = await secs();
        if (
          fa.views.join() !==
            ['all', 'reports', 'errors', 'alerts', 'health', 'points', 'reviews', 'photo-checks'].map(v => 'inbox/todo/' + v).join() ||
          fa.h2.some(coralSec) ||
          fa.coral ||
          !fa.h2.includes('Reports and feedback') ||
          !fa.h2.includes('Flagged on the site') ||
          fa.h2[fa.h2.length - 1] !== 'Photos' ||
          !fa.links.includes('#' + other.hash + 'photos/candidates') ||
          fa.links.some(h => !h.startsWith('#' + other.hash)) ||
          fa.hl.some(h => h !== '#' + other.hash + 'inbox/todo/health') ||
          !fa.cov.length ||
          fa.wide > 0
        )
          fails.push(`${w}px Subjects: ${other.id} To do › All ${JSON.stringify(fa)}`);
        if (fa.cov.length) {
          await p.click(`#view [data-ftcov="${fa.cov[0][0]}"]`);
          await settle();
          const cv = await p.evaluate(() => ({
            hash: location.hash,
            on: [...document.querySelectorAll('#view [data-fishtodo][aria-pressed="true"]')].map(b => [b.dataset.fishtodo, b.textContent])
          }));
          if (cv.hash !== '#' + other.hash + 'inbox/coverage/games' || JSON.stringify(cv.on) !== JSON.stringify([fa.cov[0]]))
            fails.push(`${w}px Subjects: ${other.id} To do › All's Coverage count ${JSON.stringify({cv, from: fa.cov[0]})}`);
          // back to the families' level and no chip, Coverage's default (the level switch clears the chip)
          await p.click('#view [data-fishlv="fam"]');
          await settle();
        }
      }
      // The fish units page (admin plan PR 6 on the book's families; Photos › Tree since Pierre, 2026-11-13, Q340): the fish
      // side's first Photos tab (Candidates the other) (never on the corals' side), the key's tree at the left (key groups,
      // the book's families with the IMR tag on those in the IMR course, their genera and species), a family's page with
      // one block per genus and one section per species, deep links by node id (#fish/photos/tree/key/<node id>).
      {
        const fu = () =>
          p.evaluate(() => ({
            hash: location.hash,
            tabs: [...document.querySelectorAll('#subnav .adm-subtabs a')].map(a => a.textContent),
            name: (document.querySelector('.adm-sname') || {}).textContent || '',
            sel: (document.querySelector('.adm-gsel2') || {}).value || '',
            fams: document.querySelectorAll('.adm-tree [role=treeitem] > .adm-g').length,
            imr: document.querySelectorAll('.adm-tree [role=treeitem] > .adm-g .adm-imrt').length,
            gens: [...document.querySelectorAll('.adm-fgen')].map(g => g.dataset.gen),
            rows: document.querySelectorAll('.adm-fgen .adm-row[data-sid]').length,
            imrGen: document.querySelectorAll('.adm-fgenh .adm-imrt').length,
            grp: document.querySelectorAll('.adm-tree [role=treeitem][aria-level="1"]').length,
            cur: (document.querySelector('.adm-tree [aria-selected="true"]') || {dataset: {}}).dataset.tt || '',
            tabbable: document.querySelectorAll('.adm-tree [tabindex="0"]').length,
            want: FISHC && FISHC.units.length,
            wantImr: FISHC && FISHC.units.filter(u => u.imr || u.imrWith).length,
            note: (document.querySelector('#view > .note') || {}).textContent || '',
            wide: document.documentElement.scrollWidth - innerWidth
          }));
        await go(other.hash + 'photos');
        let u = await fu();
        if (u.hash !== '#' + other.hash + 'photos/tree/key' || u.tabs[0] !== 'Tree' || u.tabs.includes('Genera') || u.note)
          fails.push(`${w}px Tree: #${other.hash}photos ${JSON.stringify(u)}`);
        if (w === 1280 && (u.fams !== u.want || u.fams < 28 || u.imr !== u.wantImr || u.imr < 28 || u.grp < 5 || u.tabbable !== 1))
          fails.push(`${w}px Tree: the list ${JSON.stringify(u)}`);
        // The tree is whole: built without a problem, every family and every genus and species of the families' pages in it,
        // each under its own (the key group, the family, the genus), at its depth.
        const ti = await p.evaluate(() => {
          const T = fuTreeOf(FISHC.units),
            bad = [];
          FISHC.units.forEach(u => {
            if (ttPath(T, u.id).length !== 2) bad.push(u.id);
            u.genera.forEach(g =>
              g.species
                .filter(s => FISHC.species[s] && !FISHC.species[s].out)
                .forEach(s => {
                  const P = ttPath(T, s);
                  if (P.length !== 4 || P[1] !== u.id || P[2] !== g.id) bad.push(s);
                })
            );
          });
          return {problems: T.problems, bad: bad.slice(0, 5), leaves: T.roots.flatMap(r => ttLeaves(T, r)).length};
        });
        if (ti.problems.length || ti.bad.length || ti.leaves < 600) fails.push(`${w}px Tree: the tree ${JSON.stringify(ti)}`);
        // The old address is not kept (rule A4, no alias): it opens the tab's first family, not the family it named.
        await go(other.hash + 'photos/families/' + encodeURIComponent('f:Damselfishes'));
        u = await fu();
        if (u.hash !== '#' + other.hash + 'photos/tree/key' || u.sel !== (await p.evaluate(() => FISHC.units[0].id)))
          fails.push(`${w}px Tree: the old Families address ${JSON.stringify({hash: u.hash, sel: u.sel})}`);
        if (u.wide > 0) fails.push(`${w}px Families: page ${u.wide} px wider than the window`);
        await go(other.hash + 'photos/tree/key/' + encodeURIComponent('f:Damselfishes'));
        u = await fu();
        if (
          u.sel !== 'f:Damselfishes' ||
          !u.gens.includes('g:Chromis') ||
          !u.gens.includes('g:Amphiprion') ||
          u.rows < 20 ||
          u.imrGen < 4 ||
          u.wide > 0
        )
          fails.push(`${w}px Tree: Damselfishes ${JSON.stringify({...u, gens: u.gens.length})}`);
        if (w === 1280 && u.cur !== 'f:Damselfishes') fails.push(`${w}px Tree: Damselfishes not the row selected (${u.cur})`);
        const dkT = await darkCards(p, '#view .adm-tile');
        if (dkT) fails.push(`${w}px Tree, dark theme: still light ${dkT}`);
        // The Chromis heading's default thumb (no genus cover of his): its species most seen around the instance's centre
        // among the species with a reference-level adult photo in play, else with an adult photo (autosort.js treeCoverOf,
        // the species records admin-fish.js registers; Pierre, 2026-11-13, Q339 (b); 2026-11-14 on #864).
        const cs = await p.evaluate(() => {
          const t = document.querySelector('.adm-fgen[data-gen="g:Chromis"] > .adm-fgenh .adm-hthumb'),
            k = sid => treeNear(FISHC.species[sid])[0] * 1e6 + treeNear(FISHC.species[sid])[1],
            rows = [...document.querySelectorAll('.adm-fgen[data-gen="g:Chromis"] .adm-row[data-sid]')].map(r => r.dataset.sid),
            adult = q => !treeJuv(q, fuJ(q.f), DRAFT.fish),
            withRef = rows.filter(sid => FISHC.plays.some(q => q.sp === sid && adult(q) && refLevel(treePhotoRec(q, DRAFT.fish, fuJ)))),
            sids = withRef.length ? withRef : rows.filter(sid => FISHC.plays.some(q => q.sp === sid && adult(q)));
          if (((DRAFT.fish || {}).genera || {})['g:Chromis'] || !sids.length) return {skip: 1};
          return {
            sid: t && t.dataset.sid,
            ok: !!t && k(t.dataset.sid) === Math.max(...sids.map(k)),
            best: sids.sort((a, b) => k(b) - k(a))[0]
          };
        });
        if (!cs.skip && !cs.ok) fails.push(`${w}px Tree: the Chromis heading is not its most seen species ${JSON.stringify(cs)}`);
        // Node pages (docs/ROADMAP.md "The Tree tab"): a genus and a species each open a page of their own, at both widths:
        // the path from the root in the bar (each ancestor a link), its family in the units' select, only its own species'
        // sections, its cover in force with why, the drill-down select of its children (the phone's way down); a key group
        // a light page of its families' cards. The ★ rank switch and the genus select are gone (the pages replace them).
        const np = () =>
          p.evaluate(() => ({
            hash: location.hash,
            crumbs: [...document.querySelectorAll('.adm-crumbs a')].map(a => a.getAttribute('href')),
            last: (document.querySelector('.adm-crumbs b') || {}).textContent || '',
            sel: (document.querySelector('.adm-gsel2') || {}).value,
            rows: [...document.querySelectorAll('.adm-main .adm-row[data-sid]')].map(r => r.dataset.sid),
            gens: document.querySelectorAll('.adm-main .adm-fgen').length,
            kids: [...document.querySelectorAll('[data-ttkid] option')].map(o => o.value).filter(Boolean),
            cards: [...document.querySelectorAll('.adm-tcard')].map(a => a.dataset.ttc),
            why: (document.querySelector('.adm-cvwhy') || {}).textContent || '',
            ok: !!document.querySelector('[data-ok]'),
            old: document.querySelectorAll('[data-fucv], [data-fugen]').length,
            cur: (document.querySelector('.adm-tree [aria-selected="true"]') || {dataset: {}}).dataset.tt || '',
            top: scrollY,
            wide: document.documentElement.scrollWidth - innerWidth
          }));
        const want = await p.evaluate(() => {
          const T = fuTreeOf(FISHC.units);
          return {
            chromis: ttLeaves(T, 'g:Chromis'),
            path: ttPath(T, 's091'),
            k3: 'k:' + FISHC.units.find(x => x.group === 3).group,
            fams3: FISHC.units.filter(x => x.group === 3).map(x => x.id)
          };
        });
        const href = id => '#' + other.hash + 'photos/tree/key/' + encodeURIComponent(id);
        await go(other.hash + 'photos/tree/key/' + encodeURIComponent('g:Chromis'));
        u = await np();
        if (
          u.sel !== 'f:Damselfishes' ||
          u.last !== 'Chromis' ||
          u.crumbs.join() !== want.path.slice(0, 2).map(href).join() ||
          u.rows.join() !== want.chromis.join() ||
          u.gens ||
          u.kids.join() !== want.chromis.join() ||
          !/^(Your ★ cover|Default: )/.test(u.why) ||
          u.ok ||
          u.old ||
          u.top > 0 ||
          u.wide > 0 ||
          (w === 1280 && u.cur !== 'g:Chromis')
        )
          fails.push(`${w}px Tree: the genus page ${JSON.stringify({...u, rows: u.rows.length, kids: u.kids.length})}`);
        if (w === 390) await shot('tree-genus-390');
        // the drill-down: a species of the genus, its own page
        await p.selectOption('[data-ttkid]', 's091');
        await settle();
        u = await np();
        if (
          u.hash !== href('s091') ||
          u.sel !== 'f:Damselfishes' ||
          u.crumbs.join() !== want.path.slice(0, 3).map(href).join() ||
          u.rows.join() !== 's091' ||
          u.kids.length ||
          !/^(Your ★ cover|Default: )/.test(u.why) ||
          u.ok ||
          u.wide > 0 ||
          (w === 1280 && u.cur !== 's091')
        )
          fails.push(`${w}px Tree: the species page ${JSON.stringify(u)}`);
        // a key group: its families' cards, no unit chosen in the select
        await go(other.hash + 'photos/tree/key/' + encodeURIComponent(want.k3));
        u = await np();
        if (
          u.sel !== '' ||
          u.cards.join() !== want.fams3.join() ||
          u.rows.length ||
          u.why ||
          u.wide > 0 ||
          (w === 1280 && u.cur !== want.k3)
        )
          fails.push(`${w}px Tree: a key group ${JSON.stringify(u)}`);
        if (w === 390) await shot('tree-group-390');
        await p.click(`.adm-tcard[data-ttc="${want.fams3[0]}"]`);
        await settle();
        u = await np();
        if (u.hash !== href(want.fams3[0]) || u.sel !== want.fams3[0] || !u.ok || !u.gens)
          fails.push(`${w}px Tree: a group's card ${JSON.stringify({...u, rows: u.rows.length})}`);
        // A cover picked on a genus's page and on a species' page, each undone and picked again, then Publish, at both widths
        // (a phone has no tree: the drill-down reaches them), in a context of its own so the published file stays the
        // demo's for the rest of the pass: the draft holds each pick under its node's id, the bar says it is his, Undo
        // takes it back, Publish's summary counts them and the published fish part carries them (demo: kept in memory).
        {
          const nc = await b.newContext({viewport: {width: w, height: 800}, serviceWorkers: 'block'});
          await nc.route(
            u => !u.href.startsWith(base),
            r => r.abort()
          );
          const q = await nc.newPage(),
            ne = [],
            dlg = [];
          q.on('pageerror', e => ne.push(e.message));
          q.on('dialog', d => (dlg.push(d.message()), d.accept()));
          await q.goto(base + 'admin.html?demo#' + other.hash + 'photos/tree/key/' + encodeURIComponent('k:3'));
          await q
            .waitForFunction(() => document.querySelector('.adm-tcard'), null, {timeout: 90000})
            .catch(() => ne.push('the group page never drew'));
          const nsettle = () => q.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
          const pick = async id => {
            const f = await q.evaluate(() => {
              const t = [...document.querySelectorAll('.adm-main .adm-tile[data-play]')].find(
                x =>
                  !x.querySelector('[data-fu="cover"]').disabled &&
                  x.querySelector('[data-fu="cover"]').getAttribute('aria-pressed') !== 'true'
              );
              return t && t.dataset.f;
            });
            if (!f) return (ne.push(`${id}: no photo to pick`), null);
            await q.click(`.adm-main .adm-tile[data-f="${f}"] [data-fu="cover"]`);
            await nsettle();
            const st = await q.evaluate(
              ([id, f]) => ({
                cover: (((DRAFT.fish || {}).genera || {})[id] || {}).cover,
                why: (document.querySelector('.adm-cvwhy') || {}).textContent || '',
                on: document.querySelector(`.adm-main .adm-tile[data-f="${f}"] [data-fu="cover"]`).getAttribute('aria-pressed')
              }),
              [id, f]
            );
            if (st.cover !== f || !/^Your ★ cover/.test(st.why) || st.on !== 'true') ne.push(`${id}: the pick ${JSON.stringify(st)}`);
            await q.evaluate(() => undo());
            await nsettle();
            const un = await q.evaluate(id => (((DRAFT.fish || {}).genera || {})[id] || {}).cover, id);
            if (un === f) ne.push(`${id}: Undo left the pick`);
            await q.click(`.adm-main .adm-tile[data-f="${f}"] [data-fu="cover"]`);
            await nsettle();
            return f;
          };
          // the group's card, then the drill-down to a genus of several species, then one of its species
          await q.click(`.adm-tcard[data-ttc="f:Damselfishes"]`);
          await nsettle();
          await q.selectOption('[data-ttkid]', 'g:Chromis');
          await nsettle();
          const gf = await pick('g:Chromis');
          await q.selectOption('[data-ttkid]', 's091');
          await nsettle();
          const sf = await pick('s091');
          if (w === 390 && process.env.SHOTS)
            await q.screenshot({path: require('path').join(process.env.SHOTS, 'tree-species-pick-390.png')});
          const sum = await q.evaluate(() => pubSummary());
          if (!/1 fish genus cover/.test(sum) || !/1 fish species cover/.test(sum)) ne.push(`Publish summary ${JSON.stringify(sum)}`);
          // Publish has ended when the published curation (SAVED, set just before its toast) carries both picks; its toast is
          // then read from every text the toast showed (toastLog), not polled on screen, where another toast can replace it.
          await toastLog(q);
          const t0 = Date.now();
          await publishGo(q, dlg);
          await q
            .waitForFunction(
              ([g, s]) => {
                const P = (SAVED.fish || {}).genera || {};
                return (P['g:Chromis'] || {}).cover === g && (P.s091 || {}).cover === s;
              },
              [gf, sf],
              {timeout: 30000}
            )
            .catch(() => {});
          const shown = await toastsOf(q);
          if (!shown.some(s => /^Published/.test(s))) {
            const sv = await q.evaluate(() => ({text: $('save').textContent, disabled: $('save').disabled}));
            ne.push(
              `Publish: no "Published" toast (${Date.now() - t0} ms after the click; the toasts since the click: ${JSON.stringify(shown)}; the button ${JSON.stringify(sv)})`
            );
          }
          const pub = await q.evaluate(() => (SAVED.fish || {}).genera || {});
          if ((pub['g:Chromis'] || {}).cover !== gf || (pub.s091 || {}).cover !== sf)
            ne.push(`published ${JSON.stringify({g: pub['g:Chromis'], s: pub.s091, gf, sf})}`);
          // the log keeps a toast replaced before any frame came (two in one task)
          await toastLog(q);
          await q.evaluate(() => (toast('Smoke: first'), toast('Smoke: second')));
          const two = await toastsOf(q);
          if (two.join(' | ') !== 'Smoke: first | Smoke: second') ne.push(`the toast log ${JSON.stringify(two)}`);
          // A node he covered whose rule picks another photo, still open: its page links to Cover proposals, which shows it.
          const pn = await q.evaluate(() => (coverOpen(coverList(), DRAFT.fish)[0] || {}).id || null);
          if (pn) {
            await q.evaluate(h => (location.hash = h), '#' + other.hash + 'photos/tree/key/' + encodeURIComponent(pn));
            await nsettle();
            const ln = await q.$('.adm-cvwhy a');
            if (!ln) ne.push(`${pn}: no link to its cover proposal`);
            else {
              await ln.click();
              await q
                .waitForFunction(n => document.querySelector(`.adm-cprop[data-n="${n}"]`), pn, {timeout: 30000})
                .catch(() => ne.push(`${pn}: its cover proposal not shown`));
            }
          }
          if (ne.length) fails.push(`${w}px Tree: a node's cover picked and published: ${ne.slice(0, 4).join(' | ')}`);
          await nc.close();
        }
        // The keys (the WAI-ARIA tree pattern), at 1280 where the tree shows: → unfolds the family, ↓ its first genus, Enter
        // opens that genus (the focus stays on it), ← back to the family.
        if (w === 1280) {
          await go(other.hash + 'photos/tree/key/' + encodeURIComponent('f:Damselfishes'));
          await p.evaluate(() => {
            const o = ttOpen(fuTreeOf(FISHC.units));
            o.delete('f:Damselfishes');
            render();
          });
          await p.focus('.adm-tree [aria-selected="true"]');
          const act = () =>
            p.evaluate(() => ({
              id: document.activeElement.dataset.tt,
              ex: document.activeElement.getAttribute('aria-expanded'),
              hash: location.hash
            }));
          await p.keyboard.press('ArrowRight');
          const k1 = await act();
          await p.keyboard.press('ArrowDown');
          const k2 = await act();
          await p.keyboard.press('Enter');
          await settle();
          const k3 = await act();
          await p.keyboard.press('ArrowLeft');
          const k4 = await act(),
            g0 = await p.evaluate(() => FISHC.units.find(x => x.id === 'f:Damselfishes').genera[0].id);
          if (
            k1.id !== 'f:Damselfishes' ||
            k1.ex !== 'true' ||
            k2.id !== g0 ||
            k3.id !== g0 ||
            k3.hash !== '#' + other.hash + 'photos/tree/key/' + encodeURIComponent(g0) ||
            k4.id !== 'f:Damselfishes'
          )
            fails.push(`${w}px Tree: the keys ${JSON.stringify([k1, k2, k3, k4, g0])}`);
          // The tree keeps its scroll when the page is drawn again (a click on a photo), never jumping back to the row.
          const sc = await p.evaluate(() => {
            const L = document.querySelector('.adm-list');
            L.scrollTop = L.scrollHeight;
            const want = L.scrollTop;
            render();
            return [want, document.querySelector('.adm-list').scrollTop];
          });
          if (!sc[0] || sc[0] !== sc[1]) fails.push(`${w}px Tree: the tree's scroll after a redraw ${JSON.stringify(sc)}`);
          // The tree's small words are readable: 12 px or more (rule U3, the type scale's --fs-xs; Codex review #861).
          const fs = await p.evaluate(() =>
            [...document.querySelectorAll('.adm-tree .adm-ttr, .adm-tree small')].reduce(
              (m, x) => Math.min(m, parseFloat(getComputedStyle(x).fontSize)),
              99
            )
          );
          if (fs < 12) fails.push(`${w}px Tree: a word of the tree in ${fs} px`);
          // A genus opened, another page, then Back: the genus's own page again.
          await go(other.hash + 'photos/tree/key/' + encodeURIComponent('g:Chromis'));
          await go(other.hash + 'photos/candidates');
          await p.evaluate(() => history.back());
          await settle();
          const back = await np();
          if (!/g%3AChromis$/.test(back.hash) || back.last !== 'Chromis' || !back.rows.length)
            fails.push(`${w}px Tree: Back to a genus ${JSON.stringify({...back, rows: back.rows.length})}`);
        }
        // Diploprion is in the Soapfishes (the book), tagged IMR (taught with the Groupers), with the Grammistidae soapfishes
        // since 2026-11-08 (Q248: one family, as in the book); an unknown family shows the first.
        await go(other.hash + 'photos/tree/key/' + encodeURIComponent('f:Soapfishes'));
        u = await fu();
        if (u.sel !== 'f:Soapfishes' || !u.gens.includes('g:Diploprion') || !u.gens.includes('g:Grammistes') || !/IMR/.test(u.name))
          fails.push(`${w}px Tree: Soapfishes ${JSON.stringify(u)}`);
        await go(other.hash + 'photos/tree/key/f%3ANone');
        u = await fu();
        if (u.sel !== (await p.evaluate(() => FISHC.units[0].id))) fails.push(`${w}px Tree: an unknown node ${JSON.stringify(u)}`);
        // A species met only on the surprise cards (a wink family's; Pierre, 2026-11-08, ROADMAP "Surprise-only species"):
        // its target is TREET.wink and its section shows that many of its photos in play (or its featured ones), the rest
        // behind "N more"; the heading still counts every photo; the chip opens them all, a redraw (as every tile click
        // makes) keeps them open, and it folds them again. Relations only: fish-game.json changes at each Publish.
        {
          const wids = await p.evaluate(() => FISHC.units.filter(x => x.wink && x.species.length).map(x => x.id));
          const wk = () =>
            p.evaluate(() =>
              [...document.querySelectorAll('.adm-row[data-sid]')].map(s => {
                const t = s.querySelector('h3 small').textContent,
                  c = s.querySelector('[data-fuwall]');
                return {
                  sid: s.dataset.sid,
                  wink: TREET.wink,
                  tgt: (/\/(\d+)/.exec(t) || [])[1],
                  n: +((/(\d+) photos?/.exec(t) || [])[1] || 0),
                  feat: s.querySelectorAll('.adm-grid .adm-tile .adm-num, .adm-grid .adm-tile [data-num]').length,
                  out: +((/(\d+) filtered out/.exec(t) || [])[1] || 0),
                  tiles: s.querySelectorAll('.adm-grid .adm-tile').length,
                  more: c ? +(/^(\d+) more$/.exec(c.textContent.trim()) || [])[1] : 0,
                  pressed: c ? c.getAttribute('aria-pressed') : null
                };
              })
            );
          if (!wids.length) fails.push(`${w}px Tree: no surprise-card family`);
          // Every surprise-card family's page: its species at TREET.wink; one with few photos (Pierre may bring the stock
          // down at any Publish) has no fold, every photo shown; one with more than it shows has the chip.
          let W = [];
          for (const wid of wids) {
            await go(other.hash + 'photos/tree/key/' + encodeURIComponent(wid));
            const V = await wk();
            if (!V.length || V.some(s => s.tgt !== String(s.wink)))
              fails.push(`${w}px Tree: a surprise-card species' target ${JSON.stringify({wid, V})}`);
            V.forEach(s => {
              if (s.n <= s.wink ? s.more || s.tiles + s.out !== s.n : s.feat < s.wink && !s.more)
                fails.push(`${w}px Tree: a surprise-card species' fold ${JSON.stringify({wid, s})}`);
            });
            if (!W.some(s => s.more > 0)) W = V.map(s => ({...s, wid}));
          }
          const big = W.find(s => s.more > 0);
          if (big) {
            await go(other.hash + 'photos/tree/key/' + encodeURIComponent(big.wid));
            if (
              !(big.more > 0) ||
              big.tiles + big.out + big.more !== big.n ||
              big.tiles > Math.max(big.wink, big.feat) ||
              big.pressed !== 'false'
            )
              fails.push(`${w}px Tree: a surprise-card species folded ${JSON.stringify(big)}`);
            await p.click(`.adm-row[data-sid="${big.sid}"] [data-fuwall]`);
            await settle();
            await p.evaluate(() => render());
            await settle();
            const all = (await wk()).find(s => s.sid === big.sid);
            if (!all || all.tiles + all.out !== all.n || all.pressed !== 'true' || all.more !== big.more)
              fails.push(`${w}px Tree: a surprise-card species unfolded ${JSON.stringify(all)}`);
            await p.click(`.adm-row[data-sid="${big.sid}"] [data-fuwall]`);
            await settle();
            const back = (await wk()).find(s => s.sid === big.sid);
            if (!back || back.tiles !== big.tiles || back.pressed !== 'false')
              fails.push(`${w}px Tree: a surprise-card species folded again ${JSON.stringify(back)}`);
          }
          // An ordinary family has no fold.
          await go(other.hash + 'photos/tree/key/' + encodeURIComponent('f:Damselfishes'));
          if (await p.$('[data-fuwall]')) fails.push(`${w}px Tree: a fold on an ordinary family`);
        }
        // The WoRMS view (#fish/photos/tree/worms/<node id>; Pierre, 2026-11-13, Q340: views Key | WoRMS): the reference
        // taxonomy (fish.json ref) built without a problem above the same leaves as the Key's, at any depth and WoRMS's
        // ranks; the ids the two trees share are exactly the leaves (a species is one node in both views, every taxon above
        // it w:<AphiaID>); All | IMR shows the same leaves in both. A WoRMS taxon's page is read-only: no ★ Cover and no
        // tile writing a cover (data-cvk), its default cover by the rule, its children's cards; nothing reaches the draft.
        // A species' page is its Key page, ★ Cover writing under the species' own id. The view switch keeps a species.
        {
          const wt = await p.evaluate(() => {
            const K = fuTreeOf(FISHC.units),
              W = fuWormsOf(FISHC.units),
              leaves = T => T.roots.flatMap(r => ttLeaves(T, r)).sort(),
              both = [...W.node.keys()].filter(x => K.node.has(x)).sort(),
              imr = (T, f) => [...ttShown(T, f)].filter(x => !T.kids.get(x).length).sort(),
              depth = Math.max(...[...W.node.keys()].map(x => ttPath(W, x).length));
            return {
              problems: W.problems,
              n: leaves(W).length,
              same: JSON.stringify(leaves(W)) === JSON.stringify(leaves(K)),
              both: JSON.stringify(both) === JSON.stringify(leaves(K)),
              ns: [...W.node.keys()].filter(x => !W.node.get(x).sid && !/^w:\d+$/.test(x)).slice(0, 3),
              // the IMR tag read in the Key through its leaves (ttPass), shown in WoRMS (ttReach): the same leaves
              imr:
                JSON.stringify([...ttReach(W, ttPass(K, [x => !!x.tag]))].filter(x => !W.kids.get(x).length).sort()) ===
                JSON.stringify(imr(K, x => !!x.tag)),
              ranks: [...new Set([...W.node.values()].map(x => x.rank))],
              depth,
              ord: ([...W.node.values()].find(x => x.rank === 'order' && W.kids.get(x.id).length > 1) || {}).id,
              gen: ([...W.node.values()].find(x => x.rank === 'genus' && W.kids.get(x.id).length > 1) || {}).id,
              fam0: ttFirst(W, W.roots[0], x => x.rank === 'family'),
              root: W.roots[0],
              keys: Object.keys((DRAFT.fish || {}).genera || {}).length
            };
          });
          if (
            wt.problems.length ||
            !wt.same ||
            !wt.both ||
            wt.ns.length ||
            !wt.imr ||
            wt.n < 600 ||
            wt.depth < 6 ||
            !['class', 'order', 'family', 'genus', 'species'].every(r => wt.ranks.includes(r))
          )
            fails.push(`${w}px Tree WoRMS: the tree ${JSON.stringify({...wt, ranks: wt.ranks.join(',')})}`);
          const wp = () =>
            p.evaluate(() => ({
              hash: location.hash,
              sel: (document.querySelector('.adm-tree [aria-selected="true"]') || {dataset: {}}).dataset.tt || '',
              crumbs: document.querySelectorAll('.adm-crumbs a').length,
              cards: [...document.querySelectorAll('.adm-tcard')].map(a => a.dataset.ttc),
              star: document.querySelectorAll('[data-fu="cover"]').length,
              cvk: [...new Set([...document.querySelectorAll('[data-cvk]')].map(t => t.dataset.cvk))],
              why: (document.querySelector('.adm-cvwhy') || {}).textContent || '',
              views: [...document.querySelectorAll('#subnav .adm-views a')].map(a => [a.textContent, a.getAttribute('href')]),
              label: (document.querySelector('.adm-tree') || {getAttribute: () => ''}).getAttribute('aria-label'),
              keys: Object.keys((DRAFT.fish || {}).genera || {}).length,
              wide: document.documentElement.scrollWidth - innerWidth
            }));
          const wh = id => other.hash + 'photos/tree/worms/' + encodeURIComponent(id);
          // The view alone and an id of the Key's: WoRMS's first family; an id of WoRMS's in the Key: the Key's first family.
          for (const h of [other.hash + 'photos/tree/worms', wh('f:Damselfishes')]) {
            await go(h);
            const x = await wp();
            if (x.hash !== '#' + h || (w === 1280 && x.sel !== wt.fam0) || x.label !== 'WoRMS')
              fails.push(`${w}px Tree WoRMS: #${h} ${JSON.stringify({...x, cards: x.cards.length})}`);
          }
          await go(other.hash + 'photos/tree/key/' + encodeURIComponent(wt.ord));
          u = await fu();
          if (u.sel !== (await p.evaluate(() => FISHC.units[0].id))) fails.push(`${w}px Tree: a WoRMS id in the Key ${JSON.stringify(u)}`);
          // A WoRMS class (the root: the rule over every photo under it), order and genus: read-only, their default cover by
          // the rule, their children's cards.
          for (const id of [wt.root, wt.ord, wt.gen]) {
            await go(wh(id));
            const x = await wp();
            if (
              x.star ||
              x.cvk.length ||
              x.cards.length < 2 ||
              !/^Default: /.test(x.why) ||
              x.keys !== wt.keys ||
              x.crumbs < (id === wt.root ? 0 : 1) ||
              x.wide > 0 ||
              (w === 1280 && x.sel !== id) ||
              x.views.map(v => v[0]).join() !== 'Key,WoRMS'
            )
              fails.push(`${w}px Tree WoRMS: ${id} ${JSON.stringify(x)}`);
          }
          if (w === 390) await shot('tree-worms-genus-390');
          // A species: its Key page (★ Cover on its own id), the WoRMS path above it; the switch keeps it.
          const sid = (await wp()).cards[0];
          await go(wh(sid));
          let x = await wp();
          if (!x.star || x.cvk.join() !== sid || x.crumbs < 4 || (w === 1280 && x.sel !== sid) || x.wide > 0)
            fails.push(`${w}px Tree WoRMS: a species ${JSON.stringify(x)}`);
          const toKey = (x.views.find(v => v[0] === 'Key') || [])[1];
          if (toKey !== '#' + other.hash + 'photos/tree/key/' + encodeURIComponent(sid))
            fails.push(`${w}px Tree WoRMS: the switch to Key ${toKey}`);
          await go(toKey.slice(1));
          x = await wp();
          if ((x.views.find(v => v[0] === 'WoRMS') || [])[1] !== '#' + wh(sid) || x.label !== 'Key' || x.cvk.join() !== sid)
            fails.push(`${w}px Tree WoRMS: back to the Key ${JSON.stringify(x)}`);
          // A photo named as iNaturalist writes a species WoRMS writes otherwise (data/names.json fish, tools/taxonomy.py):
          // the WoRMS tag on its tile (admin.js nameTag; s213 Cheilinus fasciatus, iNaturalist's Concholabrus fasciatus).
          if (w === 1280) {
            await go(other.hash + 'photos/tree/key/s213');
            const tag = await p.evaluate(() =>
              [...document.querySelectorAll('.adm-ftile .adm-worms')].map(e => e.textContent + ' | ' + e.title)
            );
            if (!tag.length || !tag.every(t => t === 'WoRMS: Cheilinus fasciatus | iNaturalist spelling'))
              fails.push(`${w}px Tree: the WoRMS tag on a fish photo ${JSON.stringify(tag.slice(0, 3))}`);
          }
        }
        // The tags as filters (docs/ROADMAP.md "The Tree tab", Q340: circles, look-alikes, what needs work, as tags and
        // filters), combined with All | IMR, in both views, read through the Key's leaves; on a phone (the tree hidden) the
        // families' select, the drill-down and the cards follow it; remembered per subject in this browser (another tab
        // opens with it); no tag again: everything.
        {
          const tf = () =>
            p.evaluate(() => {
              // every key group unfolded, to read its families (each click draws the rows again)
              for (
                let t, n = 0;
                (t = document.querySelector('.adm-tree [aria-level="1"][aria-expanded="false"] [data-tt-tog]')) && n < 50;
                n++
              )
                t.click();
              return {
                tag: (document.querySelector('[data-tttag]') || {}).value,
                on: !!document.querySelector('[data-tttag].on'),
                opts: [...document.querySelectorAll('[data-tttag] option')].map(o => o.value).filter(Boolean),
                fams: [...document.querySelectorAll('.adm-gsel2 option')].map(o => o.value).filter(Boolean),
                tfams: [...document.querySelectorAll('.adm-tree [role=treeitem]')].map(a => a.dataset.tt).filter(x => /^f:/.test(x)),
                cards: [...document.querySelectorAll('.adm-tcard')].map(a => a.dataset.ttc),
                kids: [...document.querySelectorAll('[data-ttkid] option')].map(o => o.value).filter(Boolean),
                wide: document.documentElement.scrollWidth - innerWidth
              };
            });
          // What each filter should show, from the units' own fields (not through the page's code).
          const want = await p.evaluate(() => {
            const U = FISHC.units,
              imr = u => !!(u.imr || u.imrWith || u.genera.some(g => g.imr)),
              c3 = U.filter(u => u.circle === 3),
              P = treePairs(U)[0];
            return {
              all: U.map(u => u.id),
              c3: c3.map(u => u.id),
              c3imr: c3.filter(imr).map(u => u.id),
              pair: P && {k: 'look:' + P.k, ids: [P.A, P.B], grp: 'k:' + U.find(u => u.id === P.A).group}
            };
          });
          const set = a => JSON.stringify([...new Set(a)].sort()),
            pick = async v => {
              await p.selectOption('[data-tttag]', v);
              await settle();
            };
          const sel = want.c3imr[0] || want.c3[0];
          await go(other.hash + 'photos/tree/key/' + encodeURIComponent(sel));
          let x = await tf();
          if (
            x.on ||
            x.tag !== '' ||
            !x.opts.includes('c1') ||
            !x.opts.includes('c3') ||
            !x.opts.includes('photos') ||
            !x.opts.includes('draft')
          )
            fails.push(`${w}px Tree tags: the select ${JSON.stringify({...x, fams: x.fams.length, tfams: x.tfams.length})}`);
          // Circle 3: its families only, in the families' select and (at 1280, the tree open on the groups) the tree.
          await pick('c3');
          x = await tf();
          if (!x.on || x.tag !== 'c3' || set(x.fams) !== set(want.c3) || (w === 1280 && set(x.tfams) !== set(want.c3)) || x.wide > 0)
            fails.push(`${w}px Tree tags: circle 3 ${JSON.stringify({...x, want: want.c3.length})}`);
          // With IMR: the circle-3 families the IMR course tags (itself or one of its genera), the page's node kept.
          await p.click('[data-fuimr="imr"]');
          await settle();
          x = await tf();
          if (set(x.fams) !== set([...want.c3imr, sel])) fails.push(`${w}px Tree tags: circle 3 and IMR ${JSON.stringify({x, want})}`);
          await p.click('[data-fuimr="all"]');
          await settle();
          // Remembered: another tab opens with it.
          {
            const q = await ctx.newPage();
            await q.goto(base + 'admin.html?demo#' + other.hash + 'photos/tree/key/' + encodeURIComponent(sel));
            const v = await q
              .waitForFunction(() => document.querySelector('[data-tttag]') && document.querySelector('[data-tttag]').value, null, {
                timeout: 90000
              })
              .then(h => h.jsonValue())
              .catch(() => '');
            await q.close();
            if (v !== 'c3') fails.push(`${w}px Tree tags: not remembered (${v})`);
          }
          // A look-alike pair: on its key group's page, its families' cards (and the drill-down when the page has one),
          // nothing else; in WoRMS, the families holding their species, every one of them.
          if (want.pair) {
            await go(other.hash + 'photos/tree/key/' + encodeURIComponent(want.pair.grp));
            await pick(want.pair.k);
            x = await tf();
            if (
              !x.on ||
              !x.cards.length ||
              x.cards.some(c => !want.pair.ids.includes(c)) ||
              (x.kids.length && set(x.kids) !== set(x.cards)) ||
              set(x.fams) !== set(want.pair.ids) ||
              x.wide > 0
            )
              fails.push(`${w}px Tree tags: a look-alike pair ${JSON.stringify({x, want: want.pair})}`);
            await go(other.hash + 'photos/tree/worms');
            const wv = await p.evaluate(ids => {
              const K = fuTreeOf(FISHC.units),
                W = fuWormsOf(FISHC.units),
                L = new Set(ids.flatMap(id => ttLeaves(K, id))),
                fam = [...W.node.values()].filter(n => n.rank === 'family' && ttLeaves(W, n.id).some(s => L.has(s))).map(n => n.id),
                opts = [...document.querySelectorAll('.adm-gsel2 option')].map(o => o.value).filter(Boolean),
                // the family on screen, read from the bar's select (the tree is hidden on phones)
                sel = (document.querySelector('.adm-gsel2') || {}).value || '';
              // the families' select: every WoRMS family holding the pair's species, and the one on screen
              return {
                fam,
                opts,
                sel,
                ok:
                  JSON.stringify([...new Set([...fam, ...(fam.includes(sel) ? [] : [sel])])].sort()) === JSON.stringify(opts.slice().sort())
              };
            }, want.pair.ids);
            if (!wv.fam.length || !wv.ok) fails.push(`${w}px Tree tags: a look-alike pair in WoRMS ${JSON.stringify(wv)}`);
          }
          // No tag: every family again.
          await go(other.hash + 'photos/tree/key/' + encodeURIComponent(sel));
          await pick('');
          x = await tf();
          if (x.on || set(x.fams) !== set(want.all)) fails.push(`${w}px Tree tags: no tag ${JSON.stringify({...x, fams: x.fams.length})}`);
          // Draft finds every edit Publish would send (Codex review #898): a photo's crop, rotation, ease, phase or tags alone
          // put its species under Draft (and its row's dot), and so does Remove or × on a game photo the records do not hold
          // (it leaves play: its species read from the game's list), each tried alone on a species with nothing else
          // unpublished, the draft as it was after.
          const dr = await p.evaluate(() => {
            const T = fuTreeOf(FISHC.units),
              F0 = JSON.stringify(DRAFT.fish || {}),
              on = () => {
                const D = fuData(),
                  E = Object.fromEntries(FISHC.units.map(x => [x.id, fuFam(x, D)]));
                return {pass: ttPass(T, [fuFilters(T, FISHC.units, E, D).find(x => x.k === 'draft').on]), D};
              },
              before = on(),
              // a game photo in play that the records (FISHC.byF) do not hold
              gameOnly = s => (before.D.play[s] || []).find(p => !FISHC.byF[p.f]),
              sid = Object.keys(before.D.play).find(s => T.node.has(s) && !before.pass.has(s) && gameOnly(s)),
              f = sid && gameOnly(sid).f,
              miss = [];
            if (!f) return {miss: ['no species free of draft changes with a game-only photo']};
            [
              ['crop', [0.1, 0.1, 0.9, 0.9]],
              ['rot', 90],
              ['ease', 2],
              ['phase', 'juvenile'],
              ['tags', 'o1g1sso']
            ].forEach(([k, v]) => {
              DRAFT.fish = JSON.parse(F0);
              DRAFT.fish[k] = {...(DRAFT.fish[k] || {}), [f]: v};
              if (!on().pass.has(sid)) miss.push(k);
            });
            [
              ['reject', treeReject],
              ['remove', treeExclude]
            ].forEach(([k, fn]) => {
              DRAFT.fish = fn(JSON.parse(F0), f);
              if (!on().pass.has(sid)) miss.push(k);
            });
            DRAFT.fish = JSON.parse(F0);
            return {sid, f, miss};
          });
          if (dr.miss.length) fails.push(`${w}px Tree tags: Draft misses a photo edit ${JSON.stringify(dr)}`);
        }
        // What the game plays is what the admin counts (fish-game.json, whatever the route: the sure candidates and the
        // reference photos too, not curation.json's adds alone): each species' obs/target is at least the game's observations
        // toward the target (towardTarget: Pierre's own count toward none, REE-412).
        await go(other.hash + 'photos/tree/key/' + encodeURIComponent('f:Damselfishes'));
        const gp = await p.evaluate(() => {
          const rows = [...document.querySelectorAll('.adm-fgen .adm-row[data-sid]')].map(r => {
            const sid = r.dataset.sid,
              F = DRAFT.fish || {},
              obs = towardObs(
                FISHC.plays.filter(q => q.sp === sid && q.auto && !(F.seen || {})[q.f] && !(F.exclude || {})[q.f] && !(F.out || {})[q.f])
              ),
              m = /(\d+)\/(\d+)/.exec((r.querySelector('h3 b') || {}).textContent || '');
            return {sid, obs, shown: m ? +m[1] : -1, auto: FISHC.plays.filter(q => q.sp === sid && q.auto).length};
          });
          return {
            rows: rows.length,
            bad: rows.filter(r => r.shown < r.obs).slice(0, 3),
            auto: rows.reduce((a, r) => a + r.auto, 0),
            over8: rows.filter(r => r.shown > 8).length,
            loaded: !!FISHC.plays
          };
        });
        // A reference photo only the game holds has no Not this (the publish rebuild resolves a correction against data/fish-cand.json
        // alone), but can be removed or excluded.
        const rf = await p.evaluate(() => {
          const r = FISHC.plays.find(q => q.auto === 'ref' && FISHC.units.some(u => u.id === 'f:Damselfishes' && u.species.includes(q.sp))),
            t = r && document.querySelector(`.adm-tile[data-f="${r.f}"]`);
          return t && {not: !!t.querySelector('[data-fu="not"]'), remove: !!t.querySelector('[data-fu="remove"]')};
        });
        if (!rf || rf.not || !rf.remove) fails.push(`${w}px Families: a game-only photo's buttons ${JSON.stringify(rf)}`);
        if (!gp.loaded || !gp.rows || gp.bad.length || !gp.auto || !gp.over8)
          fails.push(`${w}px Families: the game's photos are not counted ${JSON.stringify(gp)}`);
        // A species whose photos come from another iNaturalist taxon (fish.json photoTaxon, Q354 b) says so under its IMR
        // name, on one line of its own; no other species does.
        const ptx = await p.evaluate(() => {
          const r = document.querySelector('.adm-row[data-sid="s088"]'),
            x = r && r.querySelector('h3 .adm-ptx');
          return {
            name: r ? (r.querySelector('h3 small i') || {}).textContent : null,
            line: x ? x.textContent : null,
            block: x ? getComputedStyle(x).display : null,
            others: [...document.querySelectorAll('.adm-row[data-sid] .adm-ptx')].length
          };
        });
        if (
          ptx.name !== 'Chromis agilis' ||
          ptx.line !== 'Photos from Pycnochromis pacifica (iNat), Pacific form; IMR name kept' ||
          ptx.block !== 'block' ||
          ptx.others !== 1
        )
          fails.push(`${w}px Families: the photo taxon line ${JSON.stringify(ptx)}`);
        // Fish Coverage (admin plan PR 8): Inbox › Coverage › Games on the fish side, per family, genus or species, To do
        // and Where to look; the corals keep their grid.
        await go(other.hash + 'inbox/coverage/games');
        const cv = () =>
          p.evaluate(() => ({
            tabs: [...document.querySelectorAll('#subnav .adm-subtabs a')].map(a => a.textContent.replace(/ \(\d+\)$/, '')),
            views: document.querySelectorAll('#subnav .adm-views a').length,
            rows: document.querySelectorAll('.adm-fishcovt tbody tr').length,
            head: (document.querySelector('.adm-fishcovt thead th') || {}).textContent || '',
            look: document.querySelectorAll('.adm-fishcov .cov-lk').length,
            todo: document.querySelectorAll('.adm-ftodo [data-fishlv]').length,
            coral: !!document.querySelector('.cov-t:not(.adm-fishcovt)'),
            fams: FISHC && FISHC.units.length,
            note: (document.querySelector('#view > .note') || {}).textContent || '',
            wide: document.documentElement.scrollWidth - innerWidth
          }));
        let c = await cv();
        // Its views: Games and Rights (every subject's, admin.js EVERY).
        if (!c.tabs.includes('Coverage') || c.views !== 2 || c.head !== 'Family' || c.rows !== c.fams || c.coral || c.note || c.wide > 0)
          fails.push(`${w}px Fish Coverage: ${JSON.stringify(c)}`);
        // Its "+" column (candidates waiting): a photo in play is never one, under any of its names (core.js treePid), the
        // game's sure candidates included (they counted as waiting before: 17,275 for 824 on the real files). The column's
        // total against a count made here: the units' species' candidates nobody decided (autosort.js treeStateOf, on window:
        // admin.js has a fishState of its own, of a photo's words) and not in play.
        const pw = await p.evaluate(() => {
          const D = fuData(),
            F = D.F,
            inPlay = new Set(
              Object.values(D.play)
                .flat()
                .map(x => treePid(x.f))
            ),
            sp = new Set(FISHC.units.flatMap(u => u.species).filter(s => FISHC.species[s] && !FISHC.species[s].out));
          let n = 0,
            all = 0;
          Object.entries(FISHC.cand).forEach(([orig, L]) =>
            L.forEach(x => {
              const s = window.treeStateOf(F, x.f, orig);
              if (s.st !== null || !sp.has(s.sid)) return;
              all++;
              if (!inPlay.has(treePid(x.f))) n++;
            })
          );
          const col = [...document.querySelectorAll('.adm-fishcovt thead th')].findIndex(t => t.textContent === '+'),
            plus = [...document.querySelectorAll('.adm-fishcovt tbody tr')].reduce(
              (a, tr) => a + (parseInt(tr.children[col].textContent, 10) || 0),
              0
            );
          return {plus, n, all, col, rows: document.querySelectorAll('.adm-fishcovt tbody tr').length, plays: (FISHC.plays || []).length};
        });
        if (pw.col < 0 || pw.plus !== pw.n || !(pw.n < pw.all))
          fails.push(`${w}px Fish Coverage, "+" (candidates waiting, none in play): ${JSON.stringify(pw)}`);
        if (once) {
          await p.click('[data-fishlv="sp"][aria-pressed]');
          c = await cv();
          const nsp = await p.evaluate(
            () => Object.values(FISHC.species).filter(s => !s.out && FISHC.units.some(u => u.species.includes(s.id))).length
          );
          if (c.head !== 'Species' || c.rows !== nsp) fails.push(`${w}px Fish Coverage, species: ${JSON.stringify({...c, nsp})}`);
          await p.click('[data-fishlv="gen"][aria-pressed]');
          c = await cv();
          if (c.head !== 'Genus' || c.rows < 100) fails.push(`${w}px Fish Coverage, genera: ${JSON.stringify(c)}`);
          await p.click('.adm-fishcov [data-fuimr="imr"]');
          c = await cv();
          const ng = await p.evaluate(() => FISHC.units.filter(u => u.imr || u.imrWith).reduce((a, u) => a + u.genera.length, 0));
          if (c.rows !== ng) fails.push(`${w}px Fish Coverage, IMR genera: ${JSON.stringify({...c, ng})}`);
          await p.click('.adm-fishcov [data-fuimr="all"]');
          // A To do chip shows only its rows; a second click, every row again (Codex review #659).
          // ...also under IMR: the chip's count is the rows it shows (Codex review #659).
          await p.click('.adm-fishcov [data-fuimr="imr"]');
          const ci = await p.evaluate(() => {
            const b = document.querySelector('[data-fishtodo]');
            return b && {k: b.dataset.fishtodo, n: parseInt(b.textContent, 10)};
          });
          if (ci) {
            await p.click(`[data-fishtodo="${ci.k}"]`);
            if ((await cv()).rows !== ci.n) fails.push(`${w}px Fish Coverage, To do ${ci.k} under IMR: not ${ci.n} rows`);
            await p.click(`[data-fishtodo="${ci.k}"]`);
          }
          await p.click('.adm-fishcov [data-fuimr="all"]');
          const chip = await p.evaluate(() => {
            const b = document.querySelector('[data-fishtodo="spnone"]') || document.querySelector('[data-fishtodo]');
            return b && {k: b.dataset.fishtodo, n: parseInt(b.textContent, 10)};
          });
          if (chip) {
            await p.click(`[data-fishtodo="${chip.k}"]`);
            c = await cv();
            if (c.rows !== chip.n) fails.push(`${w}px Fish Coverage, To do ${chip.k}: ${c.rows} rows, not ${chip.n}`);
            await p.click(`[data-fishtodo="${chip.k}"]`);
            if ((await cv()).rows === chip.n && chip.n < 20)
              fails.push(`${w}px Fish Coverage, To do ${chip.k}: the second click kept the filter`);
          }
          await p.click('[data-fishlv="fam"][aria-pressed]');
          await go(other.hash + 'inbox/coverage/games?look=all');
          const n5 = (await cv()).look;
          await go(other.hash + 'inbox/coverage/games');
          if ((await cv()).look > 5 || n5 < (await cv()).look) fails.push(`${w}px Fish Coverage, Where to look: ${n5} in full`);
        }
        // Coverage › Rights (docs/ROADMAP.md "Rights tagged for a later split", the licence study of 2026-11-08), on both
        // sides: a row per unit with photos, each row's classes adding up to its photos and its Ready to own + open, the
        // rows adding up to the header's total (a photo is in one unit at the first level), the same total on Coverage ›
        // Games' summary line, and every photo tile of a genus or family page with its rights badge.
        for (const s of [
          {hash: '', lv0: 'gen', tile: () => goGenus('Acropora')},
          {hash: other.hash, lv0: 'fam', tile: () => go(other.hash + 'photos/tree/key/' + encodeURIComponent('f:Damselfishes'))}
        ]) {
          await go(s.hash + 'inbox/coverage/games');
          const line = await p.evaluate(() => (document.querySelector('.adm-rline') || {}).textContent || '');
          await go(s.hash + 'inbox/coverage/rights');
          const rt = () =>
            p.evaluate(() => {
              const hd = [...document.querySelectorAll('.adm-rightst thead th')].map(t => t.textContent),
                n = (tr, i) => parseInt(tr.children[i].textContent, 10) || 0,
                T = rightsAll(),
                rows = [...document.querySelectorAll('.adm-rightst tbody tr')].map(tr => ({
                  n: n(tr, 1),
                  cls: hd.slice(2, -1).reduce((a, _, i) => a + n(tr, 2 + i), 0),
                  own: hd.includes('own') ? n(tr, hd.indexOf('own')) : 0,
                  open: hd.includes('open') ? n(tr, hd.indexOf('open')) : 0,
                  ready: n(tr, hd.length - 1)
                }));
              return {
                hd,
                T,
                rows: rows.length,
                bad: rows.filter(r => r.cls !== r.n || r.ready !== r.own + r.open).length,
                sum: rows.reduce((a, r) => a + r.n, 0),
                head: (document.querySelector('.adm-rights .cov-head > b') || {}).textContent || '',
                lv: (document.querySelector('[data-rlv][aria-pressed="true"]') || {}).dataset?.rlv,
                view: (document.querySelector('#subnav .adm-views [aria-pressed="true"]') || {}).dataset?.view ?? null,
                note: (document.querySelector('#view > .note') || {}).textContent || '',
                wide: document.documentElement.scrollWidth - innerWidth
              };
            });
          let r = await rt();
          const tot = `${r.T.ready}/${r.T.n} commercial-ready`;
          if (
            r.note ||
            r.view !== 'inbox/coverage/rights' ||
            r.lv !== s.lv0 ||
            r.rows < 20 ||
            r.bad ||
            r.sum !== r.T.n ||
            r.T.ready !== r.T.own + r.T.open ||
            !r.head.startsWith(tot) ||
            !line.includes(tot) ||
            r.hd[0] !== {gen: 'Genus', fam: 'Family'}[s.lv0] ||
            r.hd.includes('book') ||
            r.wide > 0
          )
            fails.push(`${w}px Rights #${s.hash}: ${JSON.stringify({...r, line})}`);
          if (once) {
            const rows0 = r.rows;
            await p.click('[data-rlv="sp"]');
            r = await rt();
            if (r.lv !== 'sp' || r.rows <= rows0 || r.bad || r.hd[0] !== 'Species')
              fails.push(`${w}px Rights #${s.hash}, species: ${JSON.stringify(r)}`);
            await p.click(`[data-rlv="${s.lv0}"]`);
          }
          await s.tile();
          const tl = await p.evaluate(() => {
            const T = [...document.querySelectorAll('#view .adm-tile figcaption')];
            return {
              n: T.length,
              without: T.filter(c => !c.querySelector('.adm-rt')).length,
              kinds: [...new Set([...document.querySelectorAll('#view .adm-rt')].map(b => b.textContent))]
            };
          });
          if (!tl.n || tl.without || !tl.kinds.length)
            fails.push(`${w}px Rights #${s.hash}: tiles without their badge ${JSON.stringify(tl)}`);
        }
        // Fish Photo review (admin plan PR 9): Ease and Phase & framing, one family's photos in play by row; one click sets
        // Pierre's value (one Undo step); the coral views are not on the fish side, nor the fish views on the corals'.
        // Four undecided candidates each of the first family and of the Angelfishes put in play (one step, undone below).
        const h0 = await p.evaluate(() => {
          const h = HIST.length,
            F = DRAFT.fish || {},
            mine = f => [F.add, F.seen, F.exclude, F.out].some(m => m && f in m),
            add = {};
          [FISHC.units[0], FISHC.units.find(u => u.id === 'f:Angelfishes')].forEach(u => {
            const sid = u.species.find(s => (FISHC.cand[s] || []).filter(q => !mine(q.f)).length >= 4);
            FISHC.cand[sid]
              .filter(q => !mine(q.f))
              .slice(0, 4)
              .forEach(q => (add[q.f] = sid));
          });
          DRAFT.fish = {...F, add: {...(F.add || {}), ...add}};
          saveDraft();
          return h;
        });
        await go(other.hash + 'photos/review');
        const rv = () =>
          p.evaluate(() => ({
            hash: location.hash,
            views: [...document.querySelectorAll('#subnav .adm-views a')].map(a => a.textContent),
            rows: [...document.querySelectorAll('#view .adm-row h3')].map(h => h.firstChild.textContent.trim()),
            tiles: document.querySelectorAll('#view .adm-tile').length,
            agree: (document.querySelector('.adm-agree') || {}).textContent || '',
            note: (document.querySelector('#view > .note:not(.adm-agree)') || {}).textContent || '',
            wide: document.documentElement.scrollWidth - innerWidth
          }));
        let r = await rv();
        if (
          r.hash !== '#' + other.hash + 'photos/review/ease' ||
          r.views.join() !== 'Ease,Phase & framing,By difficulty' ||
          !r.tiles ||
          !/^Ease: same as/.test(r.agree) ||
          r.note ||
          r.wide > 0
        )
          fails.push(`${w}px Fish Photo review: ${JSON.stringify(r)}`);
        if (once) {
          const f = await p.evaluate(() => document.querySelector('#view .adm-tile[data-f]').dataset.f);
          const e0 = await p.evaluate(f => (DRAFT.fish.ease || {})[f], f),
            to = e0 === 1 ? 2 : 1;
          await p.click(`#view .adm-tile[data-f="${f}"] [data-fre="${to}"]`);
          await settle();
          r = await rv();
          const e1 = await p.evaluate(f => (DRAFT.fish.ease || {})[f], f);
          if (e1 !== to || !r.rows.includes(`Ease ${to}${to === 1 ? ' (very hard)' : ''}`))
            fails.push(`${w}px Fish Photo review: ease ${e0} → ${e1}, rows ${r.rows}`);
          await p.evaluate(() => undo());
          await settle();
          if ((await p.evaluate(f => (DRAFT.fish.ease || {})[f], f)) !== e0) fails.push(`${w}px Fish Photo review: Undo of the ease`);
          await go(other.hash + 'photos/review/phase-framing');
          await p.selectOption('#frevfam', 'f:Angelfishes');
          await settle();
          r = await rv();
          const g = await p.evaluate(() => {
            const t = document.querySelector('#view .adm-tile[data-f]');
            return {
              f: t.dataset.f,
              phase: !!t.querySelector('[data-frp]'),
              view: !!t.querySelector('[data-frv]'),
              juv: !!t.querySelector('[data-frj]')
            };
          });
          if (!g.phase || !g.view || !g.juv || !r.rows.includes('No phase') || !/^Phase: same as/.test(r.agree))
            fails.push(`${w}px Fish Photo review, Angelfishes: ${JSON.stringify({...r, ...g})}`);
          const t0 = await p.evaluate(f => (DRAFT.fish.tags || {})[f] || '', g.f),
            // a photo the game plays on its own keeps the pass's other tags when he sets its view
            tj = await p.evaluate(f => (fuJ(f) || {}).jt || '', g.f);
          await p.click(`#view .adm-tile[data-f="${g.f}"] [data-frv="d"]`);
          await settle();
          const t1 = await p.evaluate(f => (DRAFT.fish.tags || {})[f] || '', g.f);
          if (t1[0] !== 'd' || t1.slice(1) !== (t0 || tj || 'p1g0sm1').slice(1)) fails.push(`${w}px Fish Photo review: view ${t0} → ${t1}`);
          await p.click(`#view .adm-tile[data-f="${g.f}"] [data-frp="male"]`);
          await settle();
          if ((await p.evaluate(f => DRAFT.fish.phase[f], g.f)) !== 'male' || !(await rv()).rows.includes('Male'))
            fails.push(`${w}px Fish Photo review: phase male`);
          // Juvenile on a male: the phase word goes in the same step, so the photo moves to Juvenile (Codex review #663).
          await p.click(`#view .adm-tile[data-f="${g.f}"] [data-frj]`);
          await settle();
          const jv = await p.evaluate(f => [DRAFT.fish.phase[f], (DRAFT.fish.tags[f] || '').slice(7)], g.f);
          if (jv[0] !== '' || !jv[1].includes('j') || !(await rv()).rows.includes('Juvenile'))
            fails.push(`${w}px Fish Photo review: Juvenile on a male ${jv}`);
          await p.evaluate(() => (undo(), undo(), undo()));
          await settle();
          if ((await p.evaluate(f => (DRAFT.fish.tags || {})[f] || '', g.f)) !== t0)
            fails.push(`${w}px Fish Photo review: Undo of the view`);
          // Butterflyfishes have no IMR phase lines: no phase row.
          await p.selectOption('#frevfam', 'f:Butterflyfishes');
          await settle();
          if (await p.$('#view [data-frp]')) fails.push(`${w}px Fish Photo review: a phase row on the Butterflyfishes`);
          // Wrasses have no IMR phase line, but 50 of their species carry phs (the cited phase list, fish.json; REE-201): the
          // row on those species' photos only, set and undone as an IMR family's.
          await p.selectOption('#frevfam', 'f:Wrasses');
          await settle();
          const wr = await p.evaluate(() => ({
            unit: !!(FISHC.units.find(u => u.id === 'f:Wrasses').phase || []).length,
            tiles: [...document.querySelectorAll('#view .adm-tile[data-f]')].map(t => [
              t.dataset.f,
              !!FISHC.species[t.dataset.sid].phs,
              !!t.querySelector('[data-frp]')
            ])
          }));
          const wp = wr.tiles.find(t => t[1]);
          if (wr.unit || !wp || wr.tiles.some(t => t[1] !== t[2]))
            fails.push(`${w}px Fish Photo review, Wrasses: the phase row only on phs species ${JSON.stringify(wr)}`);
          else {
            if (w === 1280) await shot('review-phase-phs-1280', `#view .adm-tile[data-f="${wp[0]}"]`);
            await p.click(`#view .adm-tile[data-f="${wp[0]}"] [data-frp="female"]`);
            await settle();
            if ((await p.evaluate(f => (DRAFT.fish.phase || {})[f], wp[0])) !== 'female')
              fails.push(`${w}px Fish Photo review, Wrasses: phase female on a phs species`);
            await p.evaluate(() => undo());
            await settle();
            if ((await p.evaluate(f => (DRAFT.fish.phase || {})[f], wp[0])) !== undefined)
              fails.push(`${w}px Fish Photo review, Wrasses: Undo of the phase`);
          }
          // The Candidates card and a photo's tag rows (admin-fish.js fishRows): the Phase row for a phs species on an entry with
          // no phase line, none for a species with neither.
          const fr = await p.evaluate(() => {
            const sp = Object.values(FISHC.species),
              plain = sp.find(s => !s.phs && !((FISHC.entry[s.id] || {}).phase || []).length && !(FISHC.entry[s.id] || {}).dimorph),
              flag = sp.find(s => s.phs && !((FISHC.entry[s.id] || {}).phase || []).length && !(FISHC.entry[s.id] || {}).dimorph),
              rows = s => fishRows(readView(DRAFT.fish || {}), {f: 'x'}, null, true, FISHC.entry[s.id], false, s);
            return {plain: rows(plain).includes('data-fph'), flag: rows(flag).includes('data-fph')};
          });
          if (fr.plain || !fr.flag) fails.push(`${w}px Fish tag rows: the phase row only for a phs species ${JSON.stringify(fr)}`);
        }
        // Fish Look-alikes (admin plan PR 10): one row per IMR pair of families, phase-matched photos, Auto / Manual, Shown /
        // Hidden; the corals keep their pairs (the photos put in play above are still there).
        await go(other.hash + 'photos/look-alikes');
        const lk = () =>
          p.evaluate(() => ({
            rows: [...document.querySelectorAll('.adm-fishmont .adm-mrow')].map(r => r.querySelector('.adm-mhead b').textContent),
            prev: document.querySelectorAll('.adm-fishmont .adm-mprev img').length,
            // the pairs in force (no structure edit here: the IMR course's)
            want: montPairs(ASUBJ, FISHC.raw, contentOf(DRAFT, ASUBJ), FISHC.units).length,
            wide: document.documentElement.scrollWidth - innerWidth
          }));
        let l = await lk();
        if (l.rows.length !== l.want || l.want < 5 || !l.rows.includes('Butterflyfishes / Angelfishes') || l.wide > 0)
          fails.push(`${w}px Fish Look-alikes: ${JSON.stringify(l)}`);
        if (once) {
          const k = 'f:Angelfishes|f:Butterflyfishes',
            row = `.adm-fishmont .adm-mrow:has([data-k="${k}"])`;
          if (await p.$(`${row} .adm-mth[data-side="a"]:not(.on)`)) {
            const f = await p.evaluate(r => document.querySelector(r + ' .adm-mth[data-side="a"]:not(.on)').dataset.f, row);
            await p.click(`${row} .adm-mth[data-f="${f}"]`);
            await p.click(`${row} [data-fmhide="1"]`);
            const e = await p.evaluate(k => (DRAFT.fish.mont || {})[k], k);
            if (!e || e.a !== f || !e.hide || !e.v || !/fish look-alike pair/.test(await p.evaluate(() => pubSummary())))
              fails.push(`${w}px Fish Look-alikes: pick and hide ${JSON.stringify(e)}`);
            await p.click(`${row} [data-fmauto]`);
            const e2 = await p.evaluate(k => (DRAFT.fish.mont || {})[k], k);
            if (!e2 || !e2.hide || e2.a || e2.v) fails.push(`${w}px Fish Look-alikes: Auto keeps only Hidden ${JSON.stringify(e2)}`);
          } else fails.push(`${w}px Fish Look-alikes: no photo to pick in ${k}`);
        }
        await go('photos/look-alikes');
        if (await p.$('.adm-fishmont')) fails.push(`${w}px Look-alikes on the corals' side drew the fish pairs`);
        await p.evaluate(h => {
          while (HIST.length > h) undo();
        }, h0);
        await settle();
        await go('photos/review/ease');
        r = await rv();
        if (!/Not for corals yet/.test(r.note) || r.views.includes('Ease'))
          fails.push(`${w}px Fish Photo review on the corals' side: ${JSON.stringify(r)}`);
        await go('inbox/coverage/games');
        c = await cv();
        if (!c.coral || c.rows) fails.push(`${w}px Coverage on the corals' side: ${JSON.stringify(c)}`);
        // The corals' Tree (admin-coraltree.js; docs/ROADMAP.md "The Tree tab", its last step): the tab after Genera; Key,
        // the IMR lecture groups and their genera (never the Coral Finder key's growth forms, rule C4); WoRMS, WoRMS's
        // families; a group's or a family's page its genera's cards; a genus's page its featured photos and the link to its
        // genus page (its address unchanged); the view switch keeps a genus; the tags filter both views.
        {
          const ct = () =>
            p.evaluate(() => ({
              hash: location.hash,
              tabs: [...document.querySelectorAll('#subnav .adm-subtabs a')].map(a => a.textContent),
              note: (document.querySelector('#view > .note') || {}).textContent || '',
              name: (document.querySelector('.adm-sname') || {}).textContent || '',
              crumbs: [...document.querySelectorAll('.adm-crumbs a, .adm-crumbs b')].map(x => x.textContent),
              roots: [...document.querySelectorAll('.adm-tree [role=treeitem][aria-level="1"]')].map(x => x.dataset.tt),
              rows: document.querySelectorAll('.adm-tree [role=treeitem]').length,
              cards: [...document.querySelectorAll('.adm-tcard')].map(x => x.dataset.ttc),
              tools: ['[data-lv]', '[data-ok]', '.adm-ctopen', '[data-gv]'].map(s => !!document.querySelector(s)).join(),
              views: [...document.querySelectorAll('[data-drop]')].map(x => x.dataset.drop),
              feat: document.querySelectorAll('.adm-tile.is-feat').length,
              kids: [...document.querySelectorAll('[data-ttkid] option')].map(o => o.value).filter(Boolean),
              tags: [...document.querySelectorAll('[data-tttag] option')].map(o => o.value).filter(Boolean),
              keyView: (document.querySelector('#subnav [data-view="photos/tree/key"]') || {}).getAttribute?.('href') || '',
              wormsView: (document.querySelector('#subnav [data-view="photos/tree/worms"]') || {}).getAttribute?.('href') || '',
              probs: (document.querySelector('.adm-ttprob') || {}).textContent || '',
              wide: document.documentElement.scrollWidth - innerWidth
            }));
          // The view alone opens on its first genus, as every subject's Tree opens on its first node of its broadest rank
          // (admin.js renderTree: a fish family); the first group's page, its genera's cards
          await go('photos/tree/key');
          let c = await ct();
          const tabs = c.tabs.join();
          if (
            c.hash !== '#coral/photos/tree/key' ||
            c.note ||
            !/^Tree,/.test(tabs) ||
            c.crumbs.join(' › ') !== '1 · Small, raised, separate-walled corallites › Acropora'
          )
            fails.push(`${w}px Coral Tree: the view alone, the first genus ${JSON.stringify(c)}`);
          await go('photos/tree/key/' + encodeURIComponent('k:1'));
          c = await ct();
          if (c.note || c.cards.join() !== 'Acropora,Pocillopora,Stylophora,Anacropora')
            fails.push(`${w}px Coral Tree: the first group ${JSON.stringify(c)}`);
          if (w === 1280 && (c.roots.join() !== 'k:1,k:2,k:3,k:4,k:5,k:6,k:7,k:8,k:9,k:10,k:11,k:none' || c.rows < 60))
            fails.push(`${w}px Coral Tree: the IMR lecture groups ${JSON.stringify(c.roots)} ${c.rows}`);
          if (c.wide > 0) fails.push(`${w}px Coral Tree: sideways scroll ${c.wide}`);
          // A ★ genus with its look-alikes' group, the drill-down's genera
          await go('photos/tree/key/' + encodeURIComponent('k:4'));
          c = await ct();
          if (!c.cards.includes('Duncanopsammia') || !c.cards.includes('Cyphastrea') || c.kids.join() !== c.cards.join())
            fails.push(`${w}px Coral Tree: group 4 ${JSON.stringify(c)}`);
          // A genus: its path, its views with their photos and the tools of the former genus page (zooms, ✓ Validated, the
          // view filter; the Genera tab was folded into the Tree, 2026-11-19), no link to another page
          await go('photos/tree/key/Acropora');
          c = await ct();
          if (
            c.crumbs.join(' › ') !== '1 · Small, raised, separate-walled corallites › Acropora' ||
            c.tools !== 'true,true,false,true' ||
            c.views.join() !== 'wide,medium,macro' ||
            !c.feat ||
            c.wide > 0
          )
            fails.push(`${w}px Coral Tree: a genus's page ${JSON.stringify(c)}`);
          // The view switch keeps the genus; in WoRMS, its family (WoRMS's, not the lecture's word)
          if (c.wormsView !== '#coral/photos/tree/worms/Acropora') fails.push(`${w}px Coral Tree: the switch to WoRMS ${c.wormsView}`);
          await go('photos/tree/worms/Pachyseris');
          c = await ct();
          if (c.crumbs.join(' › ') !== 'Pachyseridae › Pachyseris' || c.keyView !== '#coral/photos/tree/key/Pachyseris' || c.probs)
            fails.push(`${w}px Coral Tree: WoRMS ${JSON.stringify(c)}`);
          // WoRMS alone: its first family's first genus, under WoRMS's families; the family's page, its genera's cards
          await go('photos/tree/worms');
          c = await ct();
          if (
            c.hash !== '#coral/photos/tree/worms' ||
            c.crumbs.length !== 2 ||
            !c.crumbs[0].endsWith('idae') ||
            (w === 1280 && !c.roots.every(r => r.startsWith('wf:')))
          )
            fails.push(`${w}px Coral Tree: WoRMS's first genus ${JSON.stringify(c)}`);
          await go('photos/tree/worms/' + encodeURIComponent(c.roots[0] || 'wf:Acroporidae'));
          c = await ct();
          if (!c.cards.length) fails.push(`${w}px Coral Tree: WoRMS's first family ${JSON.stringify(c)}`);
          // A genus card opens its Tree page, with the genus's tools on it
          await go('photos/tree/key/' + encodeURIComponent('k:1'));
          await p.click('.adm-tcard[data-ttc="Stylophora"]');
          await settle();
          if ((await p.evaluate(() => location.hash)) !== '#coral/photos/tree/key/Stylophora' || !(await p.$('[data-lv]')))
            fails.push(`${w}px Coral Tree: a card's link`);
          // Removed is one list on a genus's page (Pierre, 2026-11-21 05:48, option A): the one Remove takes the photo out for good
          // and lists it (a toast with an Undo button, Put back returns it, one click each); a group's page lists those of its
          // genera; the Tag… filter counts the genera that have any (no Excluded filter any more); Undo steps back
          await go('photos/tree/key/Acropora');
          const lists = () =>
            p.evaluate(() => ({
              rm: [...document.querySelectorAll('[data-np-sec] figure[data-np-kind="restore"]')].map(x => x.dataset.f),
              old: [...document.querySelectorAll('[data-np-sec] figure[data-np-kind="back"]')].map(x => x.dataset.f),
              heads: [...document.querySelectorAll('[data-np-sec] h3')].map(x => x.firstChild.textContent.trim()),
              rmbtns: document.querySelectorAll('[data-drop] .adm-tile [data-act="remove"]').length,
              crosses: document.querySelectorAll('.adm-tile .adm-x, .adm-tile [data-act="exclude"], .adm-tile [data-act="hide"]').length,
              tags: [...document.querySelectorAll('[data-tttag] option')].map(o => o.value).filter(Boolean)
            }));
          c = await lists();
          // (the real curation already excludes some of Acropora's photos: the list shows them, nothing else)
          const rm0 = c.rm.length;
          if (c.old.length || !c.tags.includes('removed') || c.tags.includes('excluded') || !c.rmbtns || c.crosses)
            fails.push(`${w}px Coral Tree: one Remove per tile, one list ${JSON.stringify(c)}`);
          if (rm0 && c.heads[0] !== 'Removed') fails.push(`${w}px Coral Tree: the list is not called Removed ${JSON.stringify(c.heads)}`);
          const f0 = await p.evaluate(() => document.querySelector('[data-drop] .adm-tile[data-f]').dataset.f);
          await p.click(`[data-drop] .adm-tile[data-f="${f0}"] [data-act="remove"]`);
          await settle();
          c = await lists();
          if (c.rm.length !== rm0 + 1 || !c.rm.includes(f0) || !(await p.evaluate(f => !!(DRAFT.exclude || {})[f], f0)))
            fails.push(`${w}px Coral Tree: Remove listed ${JSON.stringify(c)}`);
          const tu = await p.evaluate(() => {
            const t = document.querySelector('.adm-toast');
            return !t.hidden && /^Removed\./.test(t.textContent) && !!t.querySelector('button.adm-toast-undo');
          });
          if (!tu) fails.push(`${w}px Coral Tree: Remove's toast has no Undo button`);
          await p.click('.adm-toast .adm-toast-undo');
          await settle();
          c = await lists();
          if (c.rm.length !== rm0 || c.rm.includes(f0)) fails.push(`${w}px Coral Tree: the toast's Undo ${JSON.stringify(c)}`);
          await p.click(`[data-drop] .adm-tile[data-f="${f0}"] [data-act="remove"]`);
          await settle();
          // Another edit after the Remove: the toast's Undo must not undo that newer edit (Codex review, #1393): it goes away, says
          // so, and the Remove stays.
          const late = await p.evaluate(f => {
            DRAFT.quality = {...(DRAFT.quality || {}), 'zz-late': 1};
            saveDraft();
            document.querySelector('.adm-toast .adm-toast-undo').click();
            const r = {
              gone: !document.querySelector('.adm-toast .adm-toast-undo'),
              kept: !!(DRAFT.exclude || {})[f],
              newer: !!(DRAFT.quality || {})['zz-late']
            };
            delete DRAFT.quality['zz-late'];
            if (!Object.keys(DRAFT.quality).length) delete DRAFT.quality;
            saveDraft();
            return r;
          }, f0);
          if (!late.gone || !late.kept || !late.newer)
            fails.push(`${w}px Coral Tree: the toast's Undo after another edit ${JSON.stringify(late)}`);
          await go('photos/tree/key/' + encodeURIComponent('k:1'));
          c = await lists();
          if (!c.rm.includes(f0)) fails.push(`${w}px Coral Tree: a group page lists its genera's removed photos ${JSON.stringify(c)}`);
          await go('photos/tree/key/Acropora');
          await p.click(`[data-np-sec] figure[data-f="${f0}"] [data-np="restore"]`);
          await settle();
          c = await lists();
          if (c.rm.length !== rm0 || c.rm.includes(f0)) fails.push(`${w}px Coral Tree: Put back ${JSON.stringify(c.rm)}`);
          if (once) {
            // Opened cold at a coral Tree address (a bookmark, a reload): the page draws, with no error.
            const nc = await b.newContext({viewport: {width: w, height: 800}, serviceWorkers: 'block'});
            await nc.route(
              u => !u.href.startsWith(base),
              r => r.abort()
            );
            const q = await nc.newPage(),
              ne = [];
            q.on('pageerror', e => ne.push(e.message));
            await q.goto(base + 'admin.html?demo#coral/photos/tree/worms/Pachyseris');
            await q
              .waitForFunction(() => document.querySelector('[data-lv]'), null, {timeout: 90000})
              .catch(() => ne.push('the genus page never drew'));
            const cold = await q.evaluate(() =>
              [...document.querySelectorAll('.adm-crumbs a, .adm-crumbs b')].map(x => x.textContent).join(' › ')
            );
            if (ne.length || cold !== 'Pachyseridae › Pachyseris')
              fails.push(`${w}px Coral Tree: opened cold ${JSON.stringify({cold, ne})}`);
            await nc.close();
            // Tags: ★ Starred shows the five ★ genera in both views, with All | IMR; Tag… again everything
            await go('photos/tree/key/' + encodeURIComponent('k:4'));
            c = await ct();
            if (!['star', 'look', 'work', 'cand', 'draft'].every(k => c.tags.includes(k)))
              fails.push(`${w}px Coral Tree: the tags ${JSON.stringify(c.tags)}`);
            await p.selectOption('[data-tttag]', 'star');
            await settle();
            c = await ct();
            if (c.cards.join() !== 'Duncanopsammia,Cyphastrea') fails.push(`${w}px Coral Tree: ★ in group 4 ${JSON.stringify(c.cards)}`);
            await p.click('[data-fuimr="imr"]');
            await settle();
            const leaves = await p.evaluate(() => [...document.querySelectorAll('.adm-tree [role=treeitem]')].map(x => x.dataset.tt));
            if (
              w === 1280 &&
              leaves
                .filter(x => !/^k:/.test(x))
                .sort()
                .join() !== 'Alveopora,Cyphastrea,Duncanopsammia,Halomitra,Merulina'
            )
              fails.push(`${w}px Coral Tree: ★ with IMR ${JSON.stringify(leaves)}`);
            await go('photos/tree/worms/' + encodeURIComponent('wf:Merulinidae'));
            c = await ct();
            if (c.cards.sort().join() !== 'Cyphastrea,Merulina') fails.push(`${w}px Coral Tree: ★ in WoRMS ${JSON.stringify(c.cards)}`);
            await p.click('[data-fuimr="all"]');
            await p.selectOption('[data-tttag]', '');
            await settle();
            c = await ct();
            if (c.cards.length < 10) fails.push(`${w}px Coral Tree: no tag ${JSON.stringify(c.cards)}`);
          }
        }
        if (once) {
          // All | IMR: the IMR course's families only, then all again (one click each, remembered).
          await go(other.hash + 'photos/tree/key/' + encodeURIComponent('f:Damselfishes'));
          await p.click('[data-fuimr="imr"]');
          u = await fu();
          if (u.fams !== u.imr || u.fams !== u.wantImr) fails.push(`${w}px Tree: the IMR filter ${JSON.stringify(u)}`);
          await p.click('[data-fuimr="all"]');
          // The actions on a family with photos in play: the order (the easiest, then the most reference-like: core.js
          // easyRank; nobody's photos moved up),
          // Feature, Cover, Remove, its Removed list and Undo, Not this → no game species → Put back, Validated refused while something
          // is missing; the coral part of the draft untouched; everything undone after.
          // Four candidates of a species nobody decided put in play (one draft step, undone with the rest).
          const st = await p.evaluate(() => ({
            coral: JSON.stringify({...DRAFT, fish: null}),
            h: HIST.length,
            gen: JSON.stringify((DRAFT.fish || {}).genera || {})
          }));
          const fam = await p.evaluate(() => {
            const F = DRAFT.fish || {},
              mine = f => [F.add, F.seen, F.exclude, F.out].some(m => m && f in m),
              u = FISHC.units.find(
                x => x.genera.length > 1 && x.species.some(s => (FISHC.cand[s] || []).filter(p => !mine(p.f)).length >= 4)
              ),
              sid = u.species.find(s => (FISHC.cand[s] || []).filter(p => !mine(p.f)).length >= 4),
              L = FISHC.cand[sid].filter(p => !mine(p.f)).slice(0, 4);
            DRAFT.fish = {...F, add: {...(F.add || {}), ...Object.fromEntries(L.map(p => [p.f, sid]))}};
            saveDraft();
            return u.id;
          });
          await go(other.hash + 'photos/tree/key/' + encodeURIComponent(fam));
          const order = await p.evaluate(() => {
            const sec = [...document.querySelectorAll('.adm-fgen .adm-row[data-sid]')].find(
                r => r.querySelectorAll('.adm-tile').length >= 4
              ),
              F = DRAFT.fish,
              key = f => {
                const j = (SUG && SUG.fish && SUG.fish[f]) || {},
                  jt = (F.tags || {})[f] || j.jt || '';
                const e = (F.ease || {})[f] || j.e || 3;
                // the game's order (core.js easyRank): reference-level first, then the easiest, then refScore
                return [refLevel({e, jt}) ? 1 : 0, e, refScore(jt)];
              };
            const K = [...sec.querySelectorAll('.adm-tile:not(.is-feat)')].map(t => key(t.dataset.f)),
              ge = (x, y) => x[0] > y[0] || (x[0] === y[0] && (x[1] > y[1] || (x[1] === y[1] && x[2] >= y[2])));
            return {
              sid: sec.dataset.sid,
              ok: K.every((k, i) => !i || ge(K[i - 1], k)),
              K
            };
          });
          if (!order.ok) fails.push(`${w}px Families: photo order ${JSON.stringify(order)}`);
          const sec = `.adm-row[data-sid="${order.sid}"]`,
            nth = i => p.evaluate(([sec, i]) => document.querySelectorAll(sec + ' .adm-tile')[i].dataset.f, [sec, i]);
          const f0 = await nth(0);
          await p.click(`${sec} [data-f="${f0}"] [data-fu="feat"]`);
          await p.click(`${sec} [data-f="${f0}"] [data-fu="cover"]`);
          const f1 = await nth(1);
          await p.click(`${sec} [data-f="${f1}"] [data-fu="remove"]`);
          // The one Remove (REE-44): out for good (exclude, never the old reviewed mark), the toast with its Undo button, the
          // photo in the page's Removed list with Put back; Put back makes it a candidate again (one Undo step), Undo twice
          // brings the photo back in play.
          const rmL = f => `[data-np-sec] [data-f="${f}"]`;
          let d = await p.evaluate(
            ([fam, sid, f0, f1, sec, rl]) => ({
              g: DRAFT.fish.genera[fam],
              x: (DRAFT.fish.exclude || {})[f1],
              seen: (DRAFT.fish.seen || {})[f1],
              add: DRAFT.fish.add[f1],
              tile: !!document.querySelector(`${sec} [data-f="${f1}"]`),
              listed: !!document.querySelector(`${rl} [data-np="restore"]`),
              head: (document.querySelector('[data-np-sec] h3') || {}).textContent || '',
              undo: !!document.querySelector('.adm-toast:not([hidden]) .adm-toast-undo'),
              num: (document.querySelector(`[data-f="${f0}"] .adm-num`) || {}).textContent
            }),
            [fam, order.sid, f0, f1, sec, rmL(f1)]
          );
          if (
            !d.g ||
            !d.g.feat ||
            d.g.feat[order.sid][0] !== f0 ||
            d.g.cover !== f0 ||
            d.x !== 'excluded' ||
            d.seen ||
            d.add ||
            d.tile ||
            !d.listed ||
            !/^Removed/.test(d.head) ||
            !d.undo ||
            d.num !== '1'
          )
            fails.push(`${w}px Families: Feature / Cover / Remove ${JSON.stringify(d)}`);
          if (d.listed) {
            await p.click(`${rmL(f1)} [data-np="restore"]`);
            await settle();
            d = await p.evaluate(
              ([f1, rl]) => ({x: (DRAFT.fish.exclude || {})[f1], add: (DRAFT.fish.add || {})[f1], listed: !!document.querySelector(rl)}),
              [f1, rmL(f1)]
            );
            if (d.x || d.add || d.listed) fails.push(`${w}px Families: Put back of a removed photo ${JSON.stringify(d)}`);
            await p.evaluate(() => undo());
            await settle();
          }
          await p.evaluate(() => undo());
          await settle();
          d = await p.evaluate(
            ([f1, sec]) => ({x: (DRAFT.fish.exclude || {})[f1], tile: !!document.querySelector(`${sec} [data-f="${f1}"]`)}),
            [f1, sec]
          );
          if (d.x || !d.tile) fails.push(`${w}px Families: Undo of Remove ${JSON.stringify(d)}`);
          await p.click(`${sec} [data-f="${f1}"] [data-fu="not"]`);
          await p.selectOption(`${sec} [data-f="${f1}"] [data-funot]`, 'x');
          await settle();
          d = await p.evaluate(f1 => ({out: (DRAFT.fish.out || {})[f1], row: !!document.querySelector(`.adm-out [data-f="${f1}"]`)}), f1);
          if (d.out !== 'x' || !d.row) fails.push(`${w}px Families: Not this ${JSON.stringify(d)}`);
          await p.click(`.adm-out [data-f="${f1}"] [data-fu="back"]`);
          await settle();
          d = await p.evaluate(f1 => ({out: (DRAFT.fish.out || {})[f1]}), f1);
          if (d.out) fails.push(`${w}px Families: Put back ${JSON.stringify(d)}`);
          // The genus's and the species' covers (Pierre, 2026-11-13), on their node pages (docs/ROADMAP.md "The Tree tab"):
          // ★ Cover on a genus's page sets the genus's cover, on a species' page the species' (each a key of fish genera: the
          // genus's 'g:' id, the species' id), one Undo step each; the bar says it is his, and the family's page marks each
          // photo with the rank it covers and rings each heading's; the drill-down opens the genus; Publish names them.
          const gc = await p.evaluate(sec => {
            const S = document.querySelector(sec);
            return {gid: S.closest('.adm-fgen').dataset.gen, t: [...S.querySelectorAll('.adm-tile[data-play]')].map(x => x.dataset.f)};
          }, sec);
          const famHash = other.hash + 'photos/tree/key/' + encodeURIComponent(fam);
          await p.selectOption('[data-ttkid]', gc.gid);
          await settle();
          if ((await p.evaluate(() => location.hash)) !== '#' + other.hash + 'photos/tree/key/' + encodeURIComponent(gc.gid))
            fails.push(`${w}px Families: the drill-down did not open ${gc.gid}`);
          await p.click(`${sec} [data-f="${gc.t[1]}"] [data-fu="cover"]`);
          await settle();
          const gw = await p.evaluate(() => (document.querySelector('.adm-cvwhy') || {}).textContent || '');
          await go(other.hash + 'photos/tree/key/' + encodeURIComponent(order.sid));
          await p.click(`${sec} [data-f="${gc.t[2]}"] [data-fu="cover"]`);
          await settle();
          const sw = await p.evaluate(
            b => ({
              why: (document.querySelector('.adm-cvwhy') || {}).textContent || '',
              bar: ((document.querySelector('.adm-filter > .adm-sthumb.mine') || {}).dataset || {}).f,
              on: (document.querySelector(`[data-f="${b}"] [data-fu="cover"]`) || {getAttribute: () => ''}).getAttribute('aria-pressed')
            }),
            gc.t[2]
          );
          if (!/^Your ★ cover/.test(gw) || !/^Your ★ cover/.test(sw.why) || sw.bar !== gc.t[2] || sw.on !== 'true')
            fails.push(`${w}px Families: the genus's and the species' pages ${JSON.stringify({gw, sw})}`);
          await go(famHash);
          const cvs = () =>
            p.evaluate(
              ([sec, gid, sid, a, b]) => ({
                g: ((DRAFT.fish.genera || {})[gid] || {}).cover,
                s: ((DRAFT.fish.genera || {})[sid] || {}).cover,
                gh: !!document.querySelector(`.adm-fgen[data-gen="${gid}"] > .adm-fgenh .adm-hthumb.mine[data-f="${a}"]`),
                sh: !!document.querySelector(`${sec} > h3 .adm-hthumb.mine[data-f="${b}"]`),
                ma: (document.querySelector(`${sec} [data-f="${a}"] .adm-covermark`) || {}).textContent || '',
                mb: (document.querySelector(`${sec} [data-f="${b}"] .adm-covermark`) || {}).textContent || '',
                fam: ((DRAFT.fish.genera || {})[FISHC.species[sid].family] || {}).cover,
                // the draft's dot on the genus's and the species' rows of the tree (unfolded on the way to their pages)
                gdot: !!document.querySelector(`.adm-tree [data-tt="${gid}"] .dot`),
                sdot: !!document.querySelector(`.adm-tree [data-tt="${sid}"] .dot`),
                sum: pubSummary()
              }),
              [sec, gc.gid, order.sid, gc.t[1], gc.t[2]]
            );
          d = await cvs();
          if (
            d.g !== gc.t[1] ||
            d.s !== gc.t[2] ||
            !d.gh ||
            !d.sh ||
            !/Genus/.test(d.ma) ||
            !/Species/.test(d.mb) ||
            d.fam !== f0 ||
            !d.gdot ||
            !d.sdot ||
            !/1 fish genus cover/.test(d.sum) ||
            !/1 fish species cover/.test(d.sum)
          )
            fails.push(`${w}px Families: genus and species covers ${JSON.stringify(d)}`);
          await p.evaluate(() => undo());
          await settle();
          d = await cvs();
          if (d.s || d.g !== gc.t[1] || d.sh) fails.push(`${w}px Families: Undo of the species cover ${JSON.stringify(d)}`);
          // A juvenile is never a cover unless Pierre confirms it (2026-11-13; his exception, 2026-11-15): ★ Cover on a photo
          // tagged juvenile asks first on every node's page (data-juv); a pick on one he has not confirmed is ignored (the
          // species heading shows another photo) and flagged, on the tile and in the bar, beside the one-click confirmation
          // (Juvenile: confirm as cover?), which makes it the cover in force, one Undo step.
          const jf = gc.t[3] || gc.t[0];
          await p.evaluate(f => {
            DRAFT.fish = treePhotoSet(DRAFT.fish, f, 'tags', treeTag(fuJt(DRAFT.fish, f) || 'p1g0sl1', 'j'));
            saveDraft();
            render();
          }, jf);
          await settle();
          const jv = async () => {
            const out = [];
            for (const id of [fam, gc.gid, order.sid]) {
              await go(other.hash + 'photos/tree/key/' + encodeURIComponent(id));
              out.push(
                await p.evaluate(
                  ([sec, f]) => {
                    const b = document.querySelector(`${sec} [data-f="${f}"] [data-fu="cover"]`);
                    return {
                      juv: !!(b && b.hasAttribute('data-juv') && !b.disabled),
                      flag: !!document.querySelector(`${sec} [data-f="${f}"] .adm-fjcv`),
                      bar: !!document.querySelector('.adm-fjign'),
                      ask: !!document.querySelector('[data-fjok]'),
                      head: ((document.querySelector(`${sec} > h3 .adm-hthumb`) || {}).dataset || {}).f
                    };
                  },
                  [sec, jf]
                )
              );
            }
            return out;
          };
          d = await jv();
          if (!d.every(x => x.juv && !x.flag && !x.bar && !x.ask))
            fails.push(`${w}px Families: ★ Cover on a juvenile ${JSON.stringify(d)}`);
          await p.evaluate(
            ([f, sid]) => {
              DRAFT.fish = treeCover(DRAFT.fish, sid, f);
              saveDraft();
              render();
            },
            [jf, order.sid]
          );
          await settle();
          d = await jv();
          if (!d[2] || !d[2].juv || !d[2].flag || !d[2].bar || !d[2].ask || d[2].head === jf || d[0].juv !== true || d[0].ask)
            fails.push(`${w}px Families: a species cover on a juvenile ignored and flagged ${JSON.stringify(d)}`);
          // The one click on the species' page (jv's last): his pick in force, nothing flagged; Undo takes it back.
          const jsp = other.hash + 'photos/tree/key/' + encodeURIComponent(order.sid);
          await shot('juvenile-confirm-1280', '.adm-treep .adm-filter');
          if (process.env.SHOTS) {
            const was = await p.evaluate(() => document.documentElement.dataset.theme || '');
            await p.evaluate(() => (document.documentElement.dataset.theme = 'dark'));
            await shot('juvenile-confirm-dark-1280', '.adm-treep .adm-filter');
            await p.evaluate(t => (t ? (document.documentElement.dataset.theme = t) : delete document.documentElement.dataset.theme), was);
          }
          await p.click('[data-fjok]');
          await settle();
          d = await jv();
          const jc = await p.evaluate(sid => (DRAFT.fish.genera || {})[sid], order.sid);
          if (d[2].flag || d[2].bar || d[2].ask || d[2].head !== jf || !jc || jc.coverJ !== jf)
            fails.push(`${w}px Families: a juvenile species cover confirmed ${JSON.stringify({d, jc})}`);
          await p.evaluate(() => undo());
          await settle();
          await go(jsp);
          if (!(await p.evaluate(() => !!document.querySelector('[data-fjok]')))) fails.push(`${w}px Families: Undo of the confirmation`);
          // ★ Cover on the juvenile on the genus's page asks Pierre's question (the page's handler accepts): the genus's
          // cover, confirmed, in force; Undo takes it back.
          const jq = [];
          p.once('dialog', x => jq.push(x.message()));
          await go(other.hash + 'photos/tree/key/' + encodeURIComponent(gc.gid));
          await p.click(`${sec} [data-f="${jf}"] [data-fu="cover"]`);
          await settle();
          const jg = await p.evaluate(g => (DRAFT.fish.genera || {})[g], gc.gid);
          if (jq[0] !== 'This photo is a juvenile. Use it as the cover anyway?' || !jg || jg.cover !== jf || jg.coverJ !== jf)
            fails.push(`${w}px Families: ★ Cover on a juvenile asks, then holds ${JSON.stringify({jq, jg})}`);
          await p.evaluate(() => undo());
          await settle();
          await go(famHash);
          // A watermarked ★ cover (Pierre, 2026-11-15, Q379): the default never takes one, but his pick stays in force and
          // the node's page asks "Watermark: keep as cover?": Keep records coverW beside the cover and answers the node's
          // proposal (one Undo step); Choose another opens Cover proposals, where his cover's proposal shows the watermark.
          const wf = gc.t[0];
          await p.evaluate(
            ([f, fam]) => {
              const t = fuJt(DRAFT.fish, f) || 'p1g0sl1';
              DRAFT.fish = treePhotoSet(DRAFT.fish, f, 'tags', t.slice(7).includes('w') ? t : treeTag(t, 'w'));
              DRAFT.fish = treePick(DRAFT.fish, fam, k => {
                k.cover = f;
                delete k.coverJ;
                delete k.coverW;
              });
              saveDraft();
              render();
            },
            [wf, fam]
          );
          await settle();
          const wq = () =>
            p.evaluate(fam => {
              const seg = document.querySelector('.adm-fwm');
              return {
                ask: ((document.querySelector('.adm-fwmq') || {}).textContent || '').trim(),
                acts: seg ? [...seg.querySelectorAll('button')].map(b => b.textContent.trim()) : [],
                bar: ((document.querySelector('.adm-filter > .adm-sthumb.mine') || {}).dataset || {}).f,
                why: (document.querySelector('.adm-cvwhy') || {}).textContent || '',
                k: (DRAFT.fish.genera || {})[fam] || {},
                kept: (DRAFT.fish.kept || {})[fam] || ''
              };
            }, fam);
          d = await wq();
          if (d.ask !== 'Watermark: keep as cover?' || d.acts.join() !== 'Keep,Choose another' || d.bar !== wf || d.k.cover !== wf)
            fails.push(`${w}px Families: a watermarked ★ cover in force, asked about ${JSON.stringify(d)}`);
          await shot('watermark-ask-1280', '.adm-treep .adm-filter');
          if (process.env.SHOTS) {
            const was = await p.evaluate(() => document.documentElement.dataset.theme || '');
            await p.evaluate(() => (document.documentElement.dataset.theme = 'dark'));
            await shot('watermark-ask-dark-1280', '.adm-treep .adm-filter');
            await p.evaluate(t => (t ? (document.documentElement.dataset.theme = t) : delete document.documentElement.dataset.theme), was);
          }
          await p.click('[data-fwok]');
          await settle();
          d = await wq();
          if (d.ask || d.acts.length || d.bar !== wf || d.k.coverW !== wf || !d.kept || !/a watermark you kept/.test(d.why))
            fails.push(`${w}px Families: Keep on a watermarked ★ cover ${JSON.stringify(d)}`);
          await p.evaluate(() => undo());
          await settle();
          d = await wq();
          if (!d.ask || d.k.coverW || d.kept) fails.push(`${w}px Families: Undo of the Keep ${JSON.stringify(d)}`);
          await p.click('[data-fwcp]');
          await settle();
          d = await p.evaluate(fam => ({h: location.hash, wm: !!document.querySelector(`.adm-cprop[data-n="${fam}"] .adm-cwm`)}), fam);
          if (d.h !== '#' + other.hash + 'photos/review/cover-proposals' || !d.wm)
            fails.push(`${w}px Families: Choose another opens its proposal ${JSON.stringify(d)}`);
          await shot('watermark-proposal-1280', `.adm-cprop[data-n="${fam}"]`);
          await p.evaluate(() => undo());
          await settle();
          await go(famHash);
          // Other species in view (Q323): an add whose count is k (confusion possible) or the legacy m with no pass to sort
          // it is out of play, listed apart with Keep in play (count o) and Remove; Keep in play puts it back, one Undo step.
          const ko = await p.evaluate(sid => {
            const F = DRAFT.fish,
              L = (FISHC.cand[sid] || []).filter(x => ![F.add, F.seen, F.exclude, F.out].some(m => m && x.f in m)).slice(0, 2);
            if (L.length < 2) return null;
            DRAFT.fish = {
              ...F,
              add: {...F.add, [L[0].f]: sid, [L[1].f]: sid},
              tags: {...(F.tags || {}), [L[0].f]: 'p1g0smk', [L[1].f]: 'p1g0smm'}
            };
            if (SUG.fish) delete SUG.fish[L[1].f]; // not sorted by the pass
            saveDraft();
            render();
            return L.map(x => x.f);
          }, order.sid);
          await settle();
          if (!ko) fails.push(`${w}px Families: no candidates left for the other-species row`);
          else {
            d = await p.evaluate(
              ([a, b, sec]) => ({
                row: [...document.querySelectorAll('[data-fother] [data-f]')].map(t => t.dataset.f),
                inPlay: [a, b].filter(f => document.querySelector(`${sec} [data-f="${f}"]`)),
                acts: [...document.querySelectorAll(`[data-fother] [data-f="${a}"] [data-fu]`)].map(x => x.dataset.fu)
              }),
              [...ko, sec]
            );
            if (!ko.every(f => d.row.includes(f)) || d.inPlay.length || d.acts.join() !== 'zoom,keepo,remove')
              fails.push(`${w}px Families: other species out of play ${JSON.stringify(d)}`);
            await p.click(`[data-fother] [data-f="${ko[0]}"] [data-fu="keepo"]`);
            await settle();
            d = await p.evaluate(
              ([a, sec]) => ({tag: DRAFT.fish.tags[a], inPlay: !!document.querySelector(`${sec} [data-f="${a}"]`)}),
              [ko[0], sec]
            );
            if (d.tag !== 'p1g0smo' || !d.inPlay) fails.push(`${w}px Families: Keep in play ${JSON.stringify(d)}`);
            await p.evaluate(() => undo());
            await settle();
            d = await p.evaluate(a => DRAFT.fish.tags[a], ko[0]);
            if (d !== 'p1g0smk') fails.push(`${w}px Families: Undo of Keep in play left ${d}`);
          }
          const f2 = await nth(2);
          if (await p.evaluate(sec => !!document.querySelector(`${sec} .adm-x, ${sec} [data-fu="exclude"]`), sec))
            fails.push(`${w}px Families: a corner × is still drawn (one Remove)`);
          await p.click(`${sec} [data-f="${f2}"] [data-fu="remove"]`);
          await settle();
          if (!(await p.evaluate(f2 => (DRAFT.fish.exclude || {})[f2], f2))) fails.push(`${w}px Families: Remove did not exclude`);
          const needs = await p.evaluate(() => (document.querySelector('.adm-needs') || {}).textContent || '');
          await p.click('[data-ok]');
          await settle();
          const ok = await p.evaluate(fam => !!((DRAFT.fish.genera || {})[fam] || {}).ok, fam);
          if (needs && ok) fails.push(`${w}px Families: Validated while "${needs}" is missing`);
          const after = await p.evaluate(() => JSON.stringify({...DRAFT, fish: null}));
          if (after !== st.coral) fails.push(`${w}px Families: the coral part of the draft changed`);
          if (!/fish family/.test(await p.evaluate(() => pubSummary())))
            fails.push(`${w}px Families: Publish does not count the fish family`);
          await p.evaluate(h => {
            while (HIST.length > h) undo();
          }, st.h);
          await settle();
          if (await p.evaluate(fam => (DRAFT.fish.genera || {})[fam], fam)) fails.push(`${w}px Families: Undo left the family's choices`);
          if ((await p.evaluate(() => JSON.stringify((DRAFT.fish || {}).genera || {}))) !== st.gen)
            fails.push(`${w}px Families: Undo left a genus or species cover`);
        }
      }
      await go(other.hash + 'photos/review/quality');
      at = await seg();
      if (!new RegExp(`Not for ${other.name.toLowerCase()} yet`).test(at.note))
        fails.push(`${w}px Subjects: ${other.id} Photo review ${JSON.stringify(at)}`);
      // The fish Candidates swiper (admin plan PR 5a, admin-fish.js): one candidate on screen with its species and
      // its IMR entry, the thinnest species first, the queue segment (All, Checks), the photo filling the screen without
      // a sideways scroll; the Check (FC) blind in the Checks queue: no judgment line, a Check tag, no suggested Add.
      await go(other.hash + 'photos/candidates');
      const fc = () =>
        p.evaluate(() => {
          const S = document.querySelector('.adm-fsw'),
            r = S && S.querySelector('.adm-swcard').getBoundingClientRect();
          return {
            f: S && S.dataset.f,
            sid: S && S.dataset.s,
            sp: ((S && S.querySelector('.adm-swg i')) || {}).textContent || '',
            sub: ((S && S.querySelector('.adm-swg small')) || {}).textContent || '',
            judge: !!(S && S.querySelector('.adm-judge')),
            chk: !!(S && S.querySelector('.adm-chk')),
            sug: !!(S && S.querySelector('[data-add].sug')),
            seg: [...document.querySelectorAll('[data-fq]')].map(b => [b.dataset.fq, b.getAttribute('aria-pressed')]),
            play: (document.querySelector('.adm-fplayn') || {}).textContent || '',
            h: r ? Math.round(r.height) : 0,
            bottom: r ? Math.round(r.bottom) : 0,
            // The decision buttons on the first screen, no page scroll (Pierre, 2026-11-06: one phone screen).
            bar: S ? Math.round(S.querySelector('.adm-swbar').getBoundingClientRect().bottom) : 0,
            scroll: document.documentElement.scrollHeight - innerHeight,
            vh: innerHeight,
            wide: document.documentElement.scrollWidth - innerWidth,
            note: (document.querySelector('#view > .note') || {}).textContent || ''
          };
        });
      at = await fc();
      const FS = await p.evaluate(() => FISHC && Object.fromEntries(Object.entries(FISHC.species).map(([k, v]) => [k, v.name])));
      if (!at.f || at.note || !FS || at.sp !== FS[at.sid] || !at.sub || at.seg.length !== 2 || !/In play \d+\/\d+/.test(at.play))
        fails.push(`${w}px Fish Candidates: ${JSON.stringify(at)}`);
      if (at.wide > 0 || at.h < 200 || at.bottom > at.vh || at.bar > at.vh || at.scroll > 0)
        fails.push(`${w}px Fish Candidates: layout ${JSON.stringify(at)}`);
      // Tags unfolded (5b; Pierre, 2026-11-06): Ease and the decision buttons still on the first screen, no page scroll;
      // the tag rows scroll in their own panel, the photo keeps some room.
      {
        const open = async () => {
          await p.click('.adm-fsw [data-ftags]');
          await settle();
        };
        if (await p.$('.adm-fsw .adm-ftags')) await open();
        await open();
        const t = await p.evaluate(() => {
          const b = q => document.querySelector(q).getBoundingClientRect(),
            T = document.querySelector('.adm-fsw .adm-ftags');
          return {
            ease: Math.round(b('.adm-fsw [aria-label="Ease"]').bottom),
            bar: Math.round(b('.adm-fsw .adm-swbar').bottom),
            card: Math.round(b('.adm-fsw .adm-swcard').height),
            panel: !!T && T.scrollHeight >= T.clientHeight,
            wide: document.documentElement.scrollWidth - innerWidth,
            vh: innerHeight,
            scroll: document.documentElement.scrollHeight - innerHeight
          };
        });
        if (t.ease > t.vh || t.bar > t.vh || t.scroll > 0 || t.wide > 0 || t.card < 120 || !t.panel)
          fails.push(`${w}px Fish Candidates: Tags open ${JSON.stringify(t)}`);
        await open();
      }
      await p.click('[data-fq="chk"]');
      await settle();
      at = await fc();
      if (at.f !== FC[1] || at.sid !== FC[0] || at.judge || !at.chk || at.sug || at.wide > 0)
        fails.push(`${w}px Fish Candidates: the Check ${FC[1]} is not shown blind ${JSON.stringify(at)}`);
      await p.click('[data-fq="all"]');
      await settle();
      // A link without a prefix clicked on a fish page (a player's journey from Players) keeps the fish side, as clicked.
      const link = h =>
        p.evaluate(h => {
          const a = document.createElement('a');
          a.href = h;
          a.id = 'subjtest';
          a.textContent = 'test';
          document.getElementById('view').prepend(a);
        }, h);
      await link('#players/activity');
      await p.click('#subjtest');
      await settle();
      at = await seg();
      if (at.hash !== '#' + other.hash + 'players/activity' || !at.subj.some(([id, on]) => id === other.id && on === 'true'))
        fails.push(`${w}px Subjects: a link without prefix left the ${other.id} side ${JSON.stringify(at)}`);
      // The list of players is one page for every subject (admin.js SHARED; Pierre, 2026-11-06): no prefix, the side on
      // screen kept (the switch inert there, its side still pressed), #fish/players/list taken to #players/list.
      await link('#players/list');
      await p.click('#subjtest');
      await settle();
      at = await seg();
      const inert = await p.evaluate(() => document.getElementById('subj').classList.contains('off'));
      if (at.hash !== '#players/list' || !at.subj.some(([id, on]) => id === other.id && on === 'true') || !inert)
        fails.push(`${w}px Subjects: the shared list from the ${other.id} side ${JSON.stringify({...at, inert})}`);
      await go(other.hash + 'players/list');
      at = await seg();
      if (at.hash !== '#players/list' || !at.subj.some(([id, on]) => id === other.id && on === 'true'))
        fails.push(`${w}px Subjects: #${other.hash}players/list ${JSON.stringify(at)}`);
      // Visits too (Pierre, 2026-11-09): one page for both subjects, #fish/players/visits taken to #players/visits, the
      // switch inert, the fish side kept for the other pages.
      await go(other.hash + 'players/visits');
      at = await seg();
      if (
        at.hash !== '#players/visits' ||
        !at.subj.some(([id, on]) => id === other.id && on === 'true') ||
        !(await p.evaluate(() => document.getElementById('subj').classList.contains('off')))
      )
        fails.push(`${w}px Subjects: #${other.hash}players/visits ${JSON.stringify(at)}`);
      // An explicit coral address keeps its subject, and Back from a fish page to it stays coral, history not rewritten
      // (Codex review #492): #players/activity, then #fish/inbox/todo/reports, then Back.
      await go('players/activity');
      at = await seg();
      const n0 = await p.evaluate(() => history.length);
      if (
        at.hash !== '#coral/players/activity' ||
        at.subj[0][1] !== 'true' ||
        (await p.evaluate(() => document.getElementById('subj').classList.contains('off')))
      )
        fails.push(`${w}px Subjects: #players/activity not on the corals' side ${JSON.stringify(at)}`);
      await go(other.hash + 'inbox/todo/reports');
      await p.evaluate(() => history.back());
      await settle();
      at = await seg();
      const n1 = await p.evaluate(() => history.length);
      if (at.hash !== '#coral/players/activity' || at.subj[0][1] !== 'true' || n1 !== Math.min(50, n0 + 1))
        // the browser keeps 50 entries
        fails.push(`${w}px Subjects: Back to #players/activity ${JSON.stringify({...at, n0, n1})}`);
      await p.evaluate(() => history.forward());
      await settle();
      at = await seg();
      if (at.hash !== '#' + other.hash + 'inbox/todo/reports' || !at.subj.some(([id, on]) => id === other.id && on === 'true'))
        fails.push(`${w}px Subjects: Forward to the ${other.id} Reports ${JSON.stringify(at)}`);
      if (at.wide > 0) fails.push(`${w}px Subjects: page ${at.wide} px wider than the window`);
      // The switch stays on the page on screen (Pierre, 2026-11-09): the other side's Reports, not its page used last.
      await p.click(`#subj [data-subj="${S[0].id}"]`);
      await settle();
      at = await seg();
      if (at.subj[0][1] !== 'true' || at.hash !== '#coral/inbox/todo/reports')
        fails.push(`${w}px Subjects: back to ${S[0].id} on the same page ${JSON.stringify(at)}`);
      // A page one side lacks (a coral genus page): the other side's view of the same tab or group, one it has.
      const gen = await p.evaluate(() => Object.keys(DATA.gen)[0]);
      await p.evaluate(g => (location.hash = '#coral/photos/tree/key/' + encodeURIComponent(g)), gen);
      await settle();
      await p.click(`#subj [data-subj="${other.id}"]`);
      await settle();
      const land = await p.evaluate(() => ({
        hash: location.hash,
        ok: typeof hasPage === 'function' && hasPage(ASUBJ, cur),
        page: typeof cur === 'string' ? cur : ''
      }));
      if (!land.ok || !land.hash.startsWith('#' + other.hash + 'photos/'))
        fails.push(`${w}px Subjects: a coral genus page switched to ${other.id} ${JSON.stringify(land)}`);
    }
    // A shorter address opens its first view; an old (pre-refonte) or unknown address opens its group's first view, else
    // the landing page, the address replaced in place (rule W3: old addresses are not translated; Q53-Q56). A deep link
    // keeps what it is about, a player's name with '/' and '?' included.
    {
      const first = await p.evaluate(() => Object.keys(DATA.gen)[0]);
      const RED = [
        ['inbox', '#coral/inbox/todo/all', 'To do'],
        ['inbox/coverage', '#coral/inbox/coverage/games', 'Coverage'],
        ['photos/review', '#coral/photos/review/quality', 'Photo review'],
        ['photos/stats/nothing', '#coral/photos/stats/overview', 'Photo stats'],
        ['analyses', '#coral/analyses/overview', 'Overview'],
        ['players', '#coral/players/activity', 'Activity'],
        ['~triage', '#coral/players/activity', 'Activity'],
        ['~stats-needs', '#coral/players/activity', 'Activity'],
        ['Acropora', '#coral/players/activity', 'Activity'],
        ['fish/~users', '#fish/players/activity', 'Activity'],
        ['photos', '#coral/photos/tree/key', 'Tree']
      ];
      for (const [from, to, tab] of RED) {
        await go(from);
        const at = await where(),
          hash = await p.evaluate(() => location.hash),
          strip = x => x.replace(/ \(\d+\)$| ⚠$/, '');
        if (hash !== to || strip(at.tab || at.menu) !== tab)
          fails.push(`${w}px #${from}: ${hash} on ${at.tab || at.menu}, not ${to} on ${tab}`);
      }
      // #photos lands on the Tree's first genus with its tools, as every subject's Tree opens on its first node of its
      // broadest rank (admin.js renderTree; the Genera tab, which also opened on a genus, is folded into the Tree).
      await go('photos');
      if (!(await p.evaluate(() => !document.querySelector('.adm-tcard') && !!document.querySelector('[data-lv]'))))
        fails.push(`${w}px #photos: not the Tree's first genus page`);
      // Deep links: a genus's node, and a journey whose name holds the separators (split before decoding).
      await go('photos/tree/key/' + encodeURIComponent('Porites'));
      if ((await p.evaluate(() => (document.querySelector('.adm-sname i') || {}).textContent)) !== 'Porites')
        fails.push(`${w}px #photos/tree/key/Porites: not the Porites page`);
      // The IMR lecture photos' sources (Pierre, 2026-11-15, #925): on Stylophora's page a traced one (imr-p12_i8, Corals of
      // the World) is NC with its photographer and site's terms in the badge's title, one found only as copies
      // (imrl-p10_i2) is "source unknown" and keeps its IMR badge; its enlarged photo links the page that credits it.
      await go('photos/tree/key/Stylophora');
      const lt = await p.evaluate(() => {
        const t = f => document.querySelector(`#view .adm-tile[data-f="${f}"]`);
        const one = f => {
          const e = t(f);
          return e
            ? {
                rt: (e.querySelector('.adm-rt') || {}).textContent,
                title: (e.querySelector('.adm-rt') || {}).title,
                unk: !!e.querySelector('.adm-unk')
              }
            : null;
        };
        return {
          traced: one('imr-p12_i8'),
          unknown: one('imrl-p10_i2'),
          cap: (zoom('Stylophora', 'imr-p12_i8'), (document.querySelector('#lightbox .lb-cap') || {}).innerHTML || '')
        };
      });
      await p.evaluate(() => document.querySelector('#lightbox [data-x]') && document.querySelector('#lightbox [data-x]').click());
      if (
        !lt.traced ||
        lt.traced.rt !== 'NC' ||
        lt.traced.unk ||
        !/Jim Maragos \/ Corals of the World · Corals of the World terms/.test(lt.traced.title) ||
        !lt.unknown ||
        lt.unknown.rt !== 'IMR' ||
        !lt.unknown.unk ||
        !/href="https:\/\/www\.coralsoftheworld\.org\/species_factsheets\/[^"]+"[^>]*>Jim Maragos \/ Corals of the World ↗/.test(lt.cap)
      )
        fails.push(`${w}px Stylophora: the lecture photos' sources ${JSON.stringify(lt)}`);
      const odd = 'A/B?c=1&d';
      await go('players/list/journey/' + encodeURIComponent(odd));
      const j = await p.evaluate(() => ({
        cur,
        hash: location.hash,
        tab: (document.querySelector('#subnav .adm-subtabs [aria-pressed="true"]') || {}).textContent || ''
      }));
      if (
        j.cur !== 'players/list/journey/' + odd ||
        !/^List/.test(j.tab) ||
        j.hash !== '#coral/players/list/journey/' + encodeURIComponent(odd)
      )
        fails.push(`${w}px a journey with '/' and '?' in the name: ${JSON.stringify(j)}`);
      // ...and keeps it through the subject switch, there and back (the page used last, encoded again: Codex review #610).
      if (await p.$('#subj [data-subj="fish"]')) {
        await p.click('#subj [data-subj="fish"]');
        await settle();
        await p.click('#subj [data-subj="coral"]');
        await settle();
        const back = await p.evaluate(() => cur);
        if (back !== 'players/list/journey/' + odd) fails.push(`${w}px a journey with '/' and '?' after the subject switch: ${back}`);
      }
      // A journey link without a prefix clicked on the fish side: the fish journey, the name whole (Codex review #610).
      await go('fish/inbox/todo/reports');
      await p.evaluate(odd => {
        const a = document.createElement('a');
        a.href = '#players/list/journey/' + encodeURIComponent(odd);
        a.id = 'oddtest';
        a.textContent = 'odd';
        document.getElementById('view').prepend(a);
      }, odd);
      await p.click('#oddtest');
      await settle();
      const fj = await p.evaluate(() => ({cur, s: ASUBJ.id}));
      if (fj.cur !== 'players/list/journey/' + odd || fj.s !== 'fish')
        fails.push(`${w}px a fish journey link with '/' and '?': ${JSON.stringify(fj)}`);
      // Opened straight from an address (a bookmark, a link), a deep link draws its page.
      const q = await ctx.newPage();
      await q.goto(base + 'admin.html?demo#coral/photos/review/growth-form');
      await q.waitForFunction(() => typeof DRAFT !== 'undefined' && DRAFT && DRAFT.genera, null, {timeout: 30000});
      const dl = await q.evaluate(() => ({
        cur,
        tab: (document.querySelector('#subnav .adm-views [aria-pressed="true"]') || {}).textContent || ''
      }));
      if (dl.cur !== 'photos/review/growth-form' || !/Growth form/.test(dl.tab))
        fails.push(`${w}px deep link #photos/review/growth-form opened ${JSON.stringify(dl)}`);
      await q.goto(base + 'admin.html?demo#~kcov');
      await q.waitForFunction(() => typeof DRAFT !== 'undefined' && DRAFT && DRAFT.genera, null, {timeout: 30000});
      const ol = await q.evaluate(() => location.hash);
      if (ol !== '#coral/players/activity') fails.push(`${w}px old address #~kcov opened ${ol}, not the landing page`);
      await q.close();
    }
    // Analyses (Pierre, 2026-11-04): the stored report (the demo computes it as the GitHub Action would, tools/analyses.js)
    // drawn in every view, with charts and no sideways scroll; the 4-choice count of Formats equals a direct count of the
    // demo's answer log; the milestone switch; the verdicts say something for every effect.
    errs.length = 0;
    await go('analyses/overview');
    await p
      .waitForFunction(() => document.querySelector('.adm-an .adm-kpis'), null, {timeout: 90000})
      .catch(() => fails.push(`${w}px Analyses: no report`));
    // Only the clear results until a list's toggle shows the others (Pierre, 2026-11-05): the first chart has no unclear
    // bar while folded, and its bars run from the most negative change (the default sort).
    const anFold = await p.evaluate(() => {
      const c = document.querySelector('.adm-an-card'),
        d = [...c.querySelectorAll('g[data-d]')].map(g => Number(g.dataset.d));
      return {
        open: (c.querySelector('[data-anmore]') || {}).ariaExpanded,
        unclear: c.querySelectorAll('.an-dbar.t-thin,.an-dbar.t-none').length,
        sorted: d.every((v, i) => !i || d[i - 1] <= v),
        n: d.length
      };
    });
    if (anFold.open === 'false' && (anFold.unclear || !anFold.sorted))
      fails.push(`${w}px Analyses folded chart: ${JSON.stringify(anFold)}`);
    // the words: every result once the toggle shows them
    await p.evaluate(() => {
      const b = document.querySelector('[data-anmore="words"]');
      if (b && b.ariaExpanded === 'false') b.click();
    });
    const anv = await p.evaluate(() => ({
      rows: document.querySelectorAll('.adm-an-eff tbody tr').length,
      verdicts: [...document.querySelectorAll('.adm-an-eff .adm-an-v')].filter(x => x.textContent.trim()).length,
      ms: document.querySelectorAll('[data-anm]').length,
      badge: (document.querySelector('.adm-an-badge') || {}).textContent || ''
    }));
    if (anv.rows < 40 || anv.verdicts !== anv.rows || anv.ms < 3 || !/^Corals: fitted on .* next at/.test(anv.badge))
      fails.push(`${w}px Analyses overview: ${JSON.stringify(anv)}`);
    // the stored report's switch: round milestones only (Pierre, 2026-11-05: 1000, 2000, …, no "All N"), the newest pressed;
    // the status line counts from it, the corals' answers only (Pierre, 2026-11-08: the demo's fish answers apart)
    await p
      .waitForFunction(() => / since · /.test((document.querySelector('.adm-an-badge') || {}).textContent || ''), null, {timeout: 30000})
      .catch(() => {});
    const anseg = await p.evaluate(() => {
      const B = [...document.querySelectorAll('.adm-sseg [data-anm]')];
      return {
        labels: B.map(b => b.textContent),
        pressed: B.map(b => b.ariaPressed),
        badge: document.querySelector('.adm-an-badge').textContent,
        coral: subjCounts(ANS.all)[replaySubject()],
        fish: ANS.all.length - subjCounts(ANS.all)[replaySubject()]
      };
    });
    const newest = anseg.labels.length && Number(anseg.labels[anseg.labels.length - 1].replace('k', '')) * 1000,
      anLine = `Corals: fitted on ${newest.toLocaleString('en-US')} answers · ${(anseg.coral - newest).toLocaleString('en-US')} since · next at ${(newest + 1000).toLocaleString('en-US')}`;
    if (
      !anseg.labels.length ||
      !anseg.labels.every(l => /^\d+k$/.test(l)) ||
      anseg.pressed.join() !== anseg.labels.map((_, i, L) => String(i === L.length - 1)).join() ||
      anseg.badge !== anLine
    )
      fails.push(`${w}px Analyses milestone switch: ${JSON.stringify(anseg)}, wanted "${anLine}"`);
    // Recompute here on every screen, phones included (Pierre, 2026-11-05: it was hidden under 600 px): shown, inside the window.
    const anre = await p.evaluate(() => {
      const e = document.querySelector('[data-anre]'),
        r = e && e.getBoundingClientRect();
      return (
        e && {shown: r.width > 0 && r.height > 0 && getComputedStyle(e).display !== 'none', left: r.left, right: r.right, vw: innerWidth}
      );
    });
    if (!anre || !anre.shown || anre.left < 0 || anre.right > anre.vw)
      fails.push(`${w}px Analyses: Recompute here ${JSON.stringify(anre)}`);
    // Recompute here leaves out the players and devices left out of the statistics, as the stored report does (analysis.js
    // leftOut; Codex review #801): a left-out sender's rows never reach the worker. The worker is stubbed, then put back.
    const anx = await p.evaluate(async () => {
      const subj = subjRows(ANS.all, ASUBJ.id),
        id = subj[0] && subj[0][0],
        W0 = window.Worker,
        E = USERS || ANS, // the player list's ids when loaded, else the log's (anRecompute reads them in that order)
        U0 = E.excluded;
      let got = null;
      window.Worker = function () {
        this.postMessage = m => (got = m.rows);
        this.terminate = () => {};
      };
      E.excluded = [id];
      anRecompute();
      for (let i = 0; i < 50 && !got; i++) await new Promise(r => setTimeout(r, 100));
      window.Worker = W0;
      E.excluded = U0;
      ANWORK = null;
      ANLOCS[ASUBJ.id] = null;
      ANLOC = null;
      render();
      return {
        all: subj.length,
        mine: subj.filter(r => r[0] === id).length,
        sent: got && got.length,
        left: got && got.filter(r => r[0] === id).length
      };
    });
    if (!anx.mine || anx.left !== 0 || anx.sent !== anx.all - anx.mine)
      fails.push(`${w}px Analyses: Recompute here with a sender left out ${JSON.stringify(anx)}`);
    for (const h of [
      'analyses/speed/answer-time',
      'analyses/speed/enlarging',
      'analyses/difficulty/photos',
      'analyses/difficulty/formats',
      'analyses/difficulty/mix-ups',
      'analyses/difficulty/time',
      'analyses/learning/practice',
      'analyses/learning/after-a-break',
      'analyses/learning/sessions',
      'analyses/learning/profiles',
      'analyses/learning/trajectories'
    ]) {
      await go(h);
      const v = await p.evaluate(() => ({
        svg: document.querySelectorAll('#view svg.adm-an-svg').length,
        thin: /Not enough data yet: \d/.test((document.querySelector('.adm-an') || {}).textContent || ''),
        none: !document.querySelector('.adm-an') && document.getElementById('view').textContent.slice(0, 80),
        wide: document.documentElement.scrollWidth - innerWidth,
        cards: [...document.querySelectorAll('.adm-an .adm-scard')].filter(
          c => c.scrollWidth > c.clientWidth + 1 && !c.querySelector('.adm-tscroll')
        ).length,
        // a table's first column (a pair of genera, a format, a range) wraps, never cut with "…" (REE-222)
        cut: [...document.querySelectorAll('.adm-an .adm-tbl tbody tr > td:first-child')]
          .filter(td => td.offsetParent && td.scrollWidth > td.clientWidth + 1)
          .map(td => td.textContent.trim().slice(0, 40))
          .slice(0, 3)
      }));
      if (v.svg < 2 || v.thin || v.none || v.wide > 0 || v.cards || v.cut.length) fails.push(`${w}px Analyses #${h}: ${JSON.stringify(v)}`);
      // The app's forgetting, genus by genus (ROADMAP "Analyses: next views"): the demo's players have no rusty comeback
      // question, so its card is there, folded, and says what it waits for (rule A5)
      if (h === 'analyses/learning/after-a-break') {
        const cb = await p.evaluate(() => {
          const c = document.getElementById('anc-the-app-s-forgetting-genus-by-genus');
          return c && {folded: c.classList.contains('folded'), text: c.textContent.replace(/\s+/g, ' ').slice(0, 200)};
        });
        if (!cb || !cb.folded || !/Not enough data yet\. \d/.test(cb.text) || !/about 200 from 20 players/.test(cb.text))
          fails.push(`${w}px Analyses #${h} forgetting by genus: ${JSON.stringify(cb)}`);
        // The same card with a fit put into the report (the demo's players have too few to make one): what it says when the
        // range is narrow already but the players are too few (need 0: more players, not more precision), and when the range
        // has no end (no count to give); the table scrolls inside its card, never the page (Codex review, #1398)
        const fit = await p.evaluate(() => {
          const rep = (typeof ANLOC !== 'undefined' && ANLOC && ANLOC.rep) || (ANREPS[ASUBJ.id] && ANREPS[ASUBJ.id].rep),
            A = rep && rep.R[rep.M[rep.M.length - 1]].A.back;
          if (!A) return null;
          const keep = A.stab,
            base = {n: 250, players: 12, min: 200, minPlayers: 20, right: 0.74, E: 0.7, est: 1.35, lo: 1.2, hi: 1.5, other: 0, g: []},
            words = s => {
              A.stab = s;
              render();
              return document.getElementById('anc-the-app-s-forgetting-genus-by-genus').textContent.replace(/\s+/g, ' ');
            },
            out = {
              narrow: words({...base, need: 0}),
              none: words({...base, open: ['hi']}),
              wide: document.documentElement.scrollWidth - innerWidth
            };
          // the slope too thin to fit (analysis.js comeback): the stability card is still drawn
          A.thin = true;
          out.thin = words({...base, need: 0});
          delete A.thin;
          A.stab = keep;
          render();
          return out;
        });
        if (
          !fit ||
          !/already within ±30% of the stability/.test(fit.narrow) ||
          /open-ended/.test(fit.narrow) ||
          !/open-ended/.test(fit.none) ||
          !/already within ±30% of the stability/.test(fit.thin) ||
          fit.wide > 0
        )
          fails.push(`${w}px Analyses #${h} forgetting by genus with a fit: ${JSON.stringify(fit)}`);
      }
      // Effects hard to tell apart (the multifactor visualisation study, 2026-11-05): a folded card in every analysis with
      // two effects or more from one model (After a break has one); opened, its heatmap or table, no sideways scroll
      if (!['analyses/learning/after-a-break', 'analyses/learning/profiles', 'analyses/learning/trajectories'].includes(h)) {
        const ent = await p.evaluate(() => {
          const c = document.getElementById('anc-effects-hard-to-tell-apart');
          if (!c) return null;
          const folded = c.classList.contains('folded');
          if (folded) c.querySelector('[data-anfold]').click();
          return {
            folded,
            // the words follow the sign (Codex review #592): estimates that move together are read by their difference
            words: [...c.querySelectorAll('.adm-an-says-l li')].map(li => li.textContent),
            table: c.querySelectorAll('tbody tr').length,
            wide: document.documentElement.scrollWidth - innerWidth,
            small: [...c.querySelectorAll('svg text')].filter(t => parseFloat(getComputedStyle(t).fontSize) < 12).length
          };
        });
        const pos = ent && ent.words.filter(t => /hard to tell apart \(correlation [\d.]+, the same way\)/.test(t)),
          neg = ent && ent.words.filter(t => /hard to tell apart \(correlation [\d.]+, opposite ways\)/.test(t));
        if (
          ent &&
          (pos.some(t => !/difference/.test(t)) || neg.some(t => !/sum/.test(t)) || (h === 'analyses/difficulty/formats' && !pos.length))
        )
          fails.push(`${w}px Analyses #${h} entangled words: ${JSON.stringify(ent.words)}`);
        if (!ent || !ent.folded || !ent.table || ent.wide > 0 || ent.small)
          fails.push(`${w}px Analyses #${h} entangled: ${JSON.stringify(ent)}`);
      }
    }
    // Player profiles (Pierre, 2026-11-05, Q70-Q73): a row per made-up player with a cell per behaviour, the greyed rows
    // (under 100 answers) last, names from Players linked to their journeys, the tree, the stability line, the map of players
    {
      await go('analyses/learning/profiles');
      const pr = await p.evaluate(() => {
        const c = document.getElementById('anc-player-profiles'),
          svg = c && c.querySelector('svg.adm-an-svg');
        return (
          c && {
            rows: svg.querySelectorAll('text.an-lab').length,
            cells: svg.querySelectorAll('rect.an-h').length,
            dim: [...svg.querySelectorAll('text.an-lab')].map(t => t.classList.contains('an-dim')),
            links: svg.querySelectorAll('a[href^="#coral/players/list/journey/"]').length,
            tree: !!svg.querySelector('path.an-tree'),
            stab: /runs with one player left out/.test(c.textContent),
            map: !!document.querySelector('#view svg circle.an-dot') && !!document.querySelector('#view line.an-arrow'),
            wide: document.documentElement.scrollWidth - innerWidth
          }
        );
      });
      const greyLast = pr && pr.dim.every((d, i) => !d || pr.dim.slice(i).every(Boolean));
      if (!pr || pr.rows < 7 || pr.cells < 7 * pr.rows || !pr.links || !pr.tree || !pr.stab || !pr.map || pr.wide > 0 || !greyLast)
        fails.push(`${w}px Analyses player profiles: ${JSON.stringify(pr)}`);
    }
    // Player trajectories (Pierre, 2026-11-05, Q78): one small chart a behaviour (seven), a thin line a made-up player and
    // the typical player over them, the words and the table of the typical player by window; no sideways scroll
    {
      await go('analyses/learning/trajectories');
      const tr = await p.evaluate(() => {
        const c = document.getElementById('anc-along-each-player-s-history'),
          T = document.getElementById('anc-the-typical-player-window-by-window');
        if (T && T.classList.contains('folded')) T.querySelector('[data-anfold]').click();
        return {
          charts: c ? c.querySelectorAll('figure svg').length : 0,
          players: c ? c.querySelectorAll('figure:first-child path.an-line.pl').length : 0,
          typical: c ? c.querySelectorAll('figure svg path.an-line.med').length : 0,
          words: c ? c.querySelectorAll('.adm-an-says-l li').length : 0,
          rows: T ? T.querySelectorAll('tbody tr').length : 0,
          small: c ? [...c.querySelectorAll('svg text')].filter(t => parseFloat(getComputedStyle(t).fontSize) < 12).length : 0,
          wide: document.documentElement.scrollWidth - innerWidth,
          // the table is wider than a phone's card: it scrolls inside its box and the box shows the edge (admin.css .adm-an
          // .adm-tscroll), never a column cut off with no sign of it
          cue: (() => {
            const s = T && T.querySelector('.adm-tscroll');
            return !s || s.scrollWidth <= s.clientWidth || getComputedStyle(s).backgroundImage.includes('radial-gradient');
          })()
        };
      });
      if (tr.charts !== 7 || tr.players < 3 || tr.typical < 5 || tr.words < 3 || tr.rows < 2 || tr.small || tr.wide > 0 || !tr.cue)
        fails.push(`${w}px Analyses player trajectories: ${JSON.stringify(tr)}`);
    }
    // The Wright map and the genus × player residuals (Learning › Practice): players and genera on one scale with their
    // names, the second-skill biplot with its words; no sideways scroll
    {
      await go('analyses/learning/practice');
      const wr = await p.evaluate(() => {
        const W = document.getElementById('anc-players-and-genera-on-one-scale'),
          S = document.getElementById('anc-a-second-skill');
        return {
          labels: W ? W.querySelectorAll('svg text.an-lab').length : 0,
          dots: W ? W.querySelectorAll('svg circle.an-dot').length : 0,
          skill: S ? S.querySelectorAll('svg circle.an-dot').length : 0,
          words: S ? /skill/.test(S.querySelector('.adm-an-says-l').textContent) : false,
          wide: document.documentElement.scrollWidth - innerWidth
        };
      });
      if (wr.labels < 20 || wr.dots < 5 || wr.skill < 10 || !wr.words || wr.wide > 0)
        fails.push(`${w}px Analyses Wright map and second skill: ${JSON.stringify(wr)}`);
    }
    // Does it depend on …? (the study's §5 item 6): each interaction card answers in one line with its verdict, its levels
    // drawn (the demo's log has all three), 12 px text at least, no sideways scroll
    for (const [h, id] of [
      ['analyses/speed/enlarging', 'anc-does-enlarging-help-more-on-some-views'],
      ['analyses/difficulty/mix-ups', 'anc-does-the-view-change-where-misses-go-pair-by-pair'],
      ['analyses/learning/practice', 'anc-does-practice-help-every-format-alike']
    ]) {
      await go(h);
      const ix = await p.evaluate(id => {
        const c = document.getElementById(id);
        return (
          c && {
            says: !!c.querySelector('.adm-an-ix .adm-an-v'),
            marks: c.querySelectorAll('svg circle, svg path.an-line').length,
            small: [...c.querySelectorAll('svg text')].filter(t => parseFloat(getComputedStyle(t).fontSize) < 12).length,
            wide: document.documentElement.scrollWidth - innerWidth
          }
        );
      }, id);
      if (!ix || !ix.says || ix.marks < 3 || ix.small || ix.wide > 0)
        fails.push(`${w}px Analyses #${h} interaction: ${JSON.stringify(ix)}`);
    }
    // Each genus with practice (the study's §5 item 7): one small chart a genus with its name, the words, the table
    {
      await go('analyses/learning/practice');
      const gc = await p.evaluate(() => {
        const c = document.getElementById('anc-each-genus-with-practice');
        return (
          c && {
            panels: c.querySelectorAll('.adm-an-sm figure svg').length,
            rows: c.querySelectorAll('table tbody tr').length,
            words: /80%/.test((c.querySelector('.adm-an-says-l') || {}).textContent || ''),
            wide: document.documentElement.scrollWidth - innerWidth
          }
        );
      });
      if (!gc || gc.panels < 20 || gc.rows !== gc.panels || !gc.words || gc.wide > 0)
        fails.push(`${w}px Analyses each genus with practice: ${JSON.stringify(gc)}`);
    }
    // Can we trust this model? (the study's §5 item 8): under each binary analysis its words (calibration, residuals) and
    // charts; under Answer time, its residuals' line and chart
    for (const h of [
      'analyses/speed/answer-time',
      'analyses/speed/enlarging',
      'analyses/learning/practice',
      'analyses/learning/sessions'
    ]) {
      await go(h);
      const ck = await p.evaluate(() => {
        const c = document.getElementById('anc-can-we-trust-this-model');
        return c && {words: c.querySelectorAll('.adm-an-says-l li').length, charts: c.querySelectorAll('.adm-an-sm figure svg').length};
      });
      if (!ck || ck.words < (/answer-time/.test(h) ? 1 : 2) || ck.charts < 1)
        fails.push(`${w}px Analyses #${h} model check: ${JSON.stringify(ck)}`);
    }
    // The mix-up map (Pierre's Q74): the whole matrix from tablet width up (cells, the tree, families outlined); on a phone
    // the tree as a list whose family bands open their block on a tap; 12 px text at least, no sideways scroll
    {
      await go('analyses/difficulty/mix-ups');
      const mm = () =>
        p.evaluate(() => {
          const c = document.getElementById('anc-mix-up-map');
          return (
            c && {
              cells: c.querySelectorAll('rect.an-h').length,
              tree: !!c.querySelector('path.an-tree'),
              bands: c.querySelectorAll('[data-anfam]').length,
              on: (c.querySelector('[data-anfam][aria-pressed="true"]') || {}).dataset?.anfam,
              head: (c.querySelector('h4.adm-an-out') || {}).textContent || '',
              wide: document.documentElement.scrollWidth - innerWidth,
              small: [...c.querySelectorAll('svg text')].filter(t => parseFloat(getComputedStyle(t).fontSize) < 12).length
            }
          );
        });
      const m0 = await mm();
      if (!m0 || !m0.tree || m0.wide > 0 || m0.small) fails.push(`${w}px Analyses mix-up map: ${JSON.stringify(m0)}`);
      else if (w >= 600 && (m0.cells < 50 || m0.bands)) fails.push(`${w}px Analyses mix-up map, the whole matrix: ${JSON.stringify(m0)}`);
      else if (w < 600 && m0.bands > 1) {
        // a tap on a genus name inside the band selects its family too (Codex review #592: the names sat above the band)
        const at = await p.evaluate(() => {
          const b = document.querySelector('#anc-mix-up-map [data-anfam="1"] rect');
          b.scrollIntoView({block: 'center'});
          const r = b.getBoundingClientRect(),
            t = document.querySelector('#anc-mix-up-map svg text.an-lab').getBoundingClientRect();
          return {x: t.left + 10, y: r.top + 11};
        });
        await p.mouse.click(at.x, at.y);
        await settle();
        const m1 = await mm();
        if (m1.on !== '1' || m1.head === m0.head) fails.push(`${w}px Analyses mix-up map, a family tapped: ${JSON.stringify({m0, m1})}`);
      }
    }
    // Difficulty › Heatmap (admin-heatmap.js; Pierre, 2026-11-14, Q123 m): every genus against every genus from the live log,
    // the same rows and columns, in family blocks; the cells add up to the Mix-ups count, the diagonal empty, a cell opens
    // the compare page of its two genera; Typed apart (its cells add up to its own count, no rate, nothing hatched). At 390
    // the matrix scrolls inside its box (its header and names kept in view), never the page; at 1280 it fits its box.
    {
      await go('analyses/difficulty/heatmap');
      const hm = () =>
        p.evaluate(() => {
          const box = document.querySelector('#view .adm-hm'),
            T = box && box.querySelector('.adm-hmt');
          if (!T) return null;
          const num = L => [...L].reduce((t, e) => t + (Number(e.textContent) || 0), 0),
            kp = Object.fromEntries(
              [...document.querySelectorAll('#view .adm-kpis > div')].map(d => [
                d.querySelector('span').textContent,
                d.querySelector('b').textContent
              ])
            ),
            a = [...T.querySelectorAll('td a')].find(x => x.textContent),
            m = a && /^(.+) shown, (.+) (?:answered|typed): /.exec(a.title);
          return {
            rows: T.querySelectorAll('tbody tr').length,
            cols: T.querySelectorAll('thead .hm-col').length,
            fams: T.querySelectorAll('.hm-fam').length,
            sum: num(T.querySelectorAll('td')),
            kp,
            diag: [...T.querySelectorAll('td.hm-d')].filter(d => d.textContent).length,
            nd: T.querySelectorAll('td.hm-d').length,
            lo: T.querySelectorAll('td.hm-lo').length,
            // the whole slate on the map, answered or not (Codex review #889)
            slate: slateOf(DATA).length,
            // a cell offered but never mixed up is a full-size target too (Codex review #889)
            flat: [...T.querySelectorAll('td a')].filter(x => !x.textContent && x.getBoundingClientRect().height < 10).length,
            leg: [...document.querySelectorAll('#view .adm-hm-leg span')].map(x => x.textContent).join(' | '),
            link: a ? decodeURIComponent(a.getAttribute('href')) : '',
            pair: m ? [m[1], m[2]].sort().join('|') : '',
            wide: document.documentElement.scrollWidth - innerWidth,
            scroll: box.scrollWidth - box.clientWidth
          };
        });
      const h0 = await hm();
      if (
        !h0 ||
        h0.rows < h0.slate ||
        h0.cols !== h0.rows ||
        h0.flat ||
        h0.leg !== 'Under 5% | 5%-10% | 10%-20% | 20%-30% | 30%+ | Under 20 offers | Look-alike | From the data' ||
        h0.nd !== h0.rows ||
        h0.diag ||
        h0.fams < 3 ||
        String(h0.sum) !== h0.kp['Mix-ups'] ||
        !h0.sum ||
        !h0.lo ||
        h0.link !== `./#coral/learn/compare/${h0.pair.split('|').join('/')}` ||
        h0.wide > 0 ||
        (w < 600 ? h0.scroll <= 0 : h0.scroll > 0)
      )
        fails.push(`${w}px Analyses heatmap: ${JSON.stringify(h0)}`);
      const dkH = await darkCards(p, '#view .adm-kpis > div, #view .adm-scard');
      if (dkH) fails.push(`${w}px Analyses heatmap, dark theme: still light ${dkH}`);
      if (w < 600 && h0) {
        // scrolled inside its box: the column names and the row names stay in view
        const st = await p.evaluate(() => {
          const box = document.querySelector('#view .adm-hm');
          box.scrollIntoView();
          box.scrollLeft = 300;
          box.scrollTop = 300;
          const b = box.getBoundingClientRect(),
            th = box.querySelector('thead .hm-col:last-child').getBoundingClientRect(),
            rh = box.querySelector('tbody tr:last-child .hm-row').getBoundingClientRect();
          return {box: box.scrollLeft > 0 && box.scrollTop > 0, top: Math.round(th.top - b.top), left: Math.round(rh.left - b.left)};
        });
        if (!st.box || Math.abs(st.top) > 2 || st.left > 30) fails.push(`${w}px Analyses heatmap scrolled: ${JSON.stringify(st)}`);
      }
      await p.click('#view [data-sf="hm"][data-v="typed"]');
      await settle();
      const h1 = await hm();
      if (!h1 || String(h1.sum) !== h1.kp['Typed mix-ups'] || !h1.sum || h1.lo || h1.rows !== h0.rows || h1.wide > 0)
        fails.push(`${w}px Analyses heatmap, Typed: ${JSON.stringify(h1)}`);
      await p.click('#view [data-sf="hm"][data-v="pick"]');
      await settle();
      // the corals at one rank: no rank switch
      if (await p.$('#view [data-sf="hr"]')) fails.push(`${w}px Analyses heatmap: a rank switch on the corals' side`);
      // One player's map (Q123 m per player): the picker lists Everyone, then the players with answers (the signed-in ones by
      // name); a player's map counts their answers only (its KPI against a direct count of their rows), the same rows and
      // columns, its cells adding up to its Mix-ups, the A5 line in their words; the subject switch keeps the player; Journey
      // opens theirs, whose Mix-ups card's Heatmap › comes back; Everyone is the pooled map again; a deleted account's id
      // lists nothing and shows nothing (rule D7).
      const pl = await p.evaluate(() => {
          const s = document.querySelector('#view [data-hmwho]');
          return s ? [...s.options].map(o => [o.value, o.textContent]) : null;
        }),
        ana = pl && pl.find(o => o[1] === 'Ana Demo');
      if (!pl || pl[0][0] !== '' || pl[0][1] !== 'Everyone' || !ana || pl.some(o => /^~/.test(o[1])))
        fails.push(`${w}px Analyses heatmap, the player picker: ${JSON.stringify(pl && pl.slice(0, 6))}`);
      if (ana) {
        await p.selectOption('#view [data-hmwho]', ana[0]);
        await settle();
        const h2 = await hm(),
          x = await p.evaluate(
            id => ({
              hash: location.hash,
              n: rowsOf(ASUBJ).filter(r => r[0] === id).length,
              ch: rowsOf(ASUBJ).filter(r => r[0] === id && r[10]).length,
              note: [...document.querySelectorAll('#view p.note')].map(e => e.textContent).join(' | '),
              sw: [...document.querySelectorAll('#subj a')].map(a => a.getAttribute('href')).filter(h => h.includes('heatmap')),
              j: (e => e && e.getAttribute('href'))(document.querySelector('#view .adm-shead a[data-own]'))
            }),
            ana[0]
          );
        if (
          !h2 ||
          x.hash !== '#coral/analyses/difficulty/heatmap?player=' + encodeURIComponent(ana[0]) ||
          h2.kp['Answers with choices'] !== `${x.ch}/${x.n}` ||
          !x.n ||
          String(h2.sum) !== h2.kp['Mix-ups'] ||
          !(h2.sum < h0.sum) ||
          h2.rows !== h0.rows ||
          !/^Not enough data yet: .* more of their answers with choices/.test(x.note) ||
          x.sw.length < 2 ||
          x.sw.some(h => !h.endsWith('?player=' + encodeURIComponent(ana[0]))) ||
          x.j !== '#coral/players/list/journey/Ana%20Demo' ||
          h2.wide > 0
        )
          fails.push(`${w}px Analyses heatmap, one player: ${JSON.stringify({x, h2})}`);
        await go(x.j.slice(1));
        const back = await p.evaluate(() => (e => e && e.getAttribute('href'))(document.querySelector('#view a[href*="heatmap?player="]')));
        if (back !== x.hash) fails.push(`${w}px Journey, Heatmap ›: ${back}`);
        else {
          await p.click('#view a[href*="heatmap?player="]');
          await settle();
          const v = await p.evaluate(() => (document.querySelector('#view [data-hmwho]') || {}).value);
          if (v !== ana[0]) fails.push(`${w}px Journey, Heatmap › opened ${v}`);
        }
        await p.selectOption('#view [data-hmwho]', '');
        await settle();
        const h3 = await hm(),
          h3s = await p.evaluate(() => location.hash);
        if (!h3 || h3.sum !== h0.sum || h3s !== '#coral/analyses/difficulty/heatmap')
          fails.push(`${w}px Analyses heatmap, Everyone again: ${JSON.stringify({h3s, sum: h3 && h3.sum, was: h0.sum})}`);
      }
      // an id with no answers here (a removed account's: rule D7, the players part checks an archive's) shows nothing
      const nobody = await heatNobody('dnobody0');
      if (nobody) fails.push(`${w}px Analyses heatmap, an id with no answers: ${nobody}`);
    }
    // The actions part (once, at 1280; its own CI job since the CI speed work of 2026-11-15, a third of the main part's time):
    // run here in a whole run, first in a run without the main part.
    async function actionsPart() {
      // Once: Formats against a direct count, the milestone switch, views remembered, To do, Hidden, the view filter.
      await go('analyses/difficulty/formats');
      const anf = await p.evaluate(async () => {
        const log = (await (await fetch(SYNC_URL, {method: 'POST', body: JSON.stringify({readAnswers: 1, token: TOKEN})})).json()).rows,
          // the newest milestone, shown by default: the first round thousand of the corals' answers in time order (Pierre,
          // 2026-11-05; the demo's fish answers have their own report, core.js subjRows)
          rows = subjRows(log)
            .slice()
            .sort((a, b) => a[1] - b[1])
            .slice(0, Math.floor(subjRows(log).length / 1000) * 1000);
        // 4 choices, 4 plausible: a photo-quiz answer that is not typed, not a duel, not an exam, with 4 genera offered and
        // no |k2 or |k3, with the app's expectation logged
        const direct = rows.filter(
          r =>
            /^quiz/.test(r[5]) &&
            !/^quiz-duel/.test(r[5]) &&
            !/\|(t|d|x)(\||$)/.test(r[5]) &&
            !/\|k[123]/.test(r[5]) &&
            String(r[10] || '')
              .split(/\s+/)
              .filter(Boolean).length !== 2 &&
            r[7] != null
        ).length;
        const row = [...document.querySelectorAll('.adm-an tbody tr')].find(
          tr => tr.cells[0] && tr.cells[0].textContent === '4 choices' && tr.cells.length === 7
        );
        return {direct, shown: row ? Number(row.cells[1].textContent.replace(/,/g, '')) : null};
      });
      if (anf.shown !== anf.direct) fails.push(`${w}px Analyses Formats: 4 choices ${anf.shown}, direct count ${anf.direct}`);
      // Sort (Pierre, 2026-11-05): the same control above every list, one choice per page; most positive first reverses the
      // bars, by topic puts a sub-heading per analysis in the charts and the words, by name; then back to the default.
      await go('analyses/overview');
      const anSorted = async s => {
        await p.evaluate(s => document.querySelector(`.adm-an-card [data-ans="${s}"]`).click(), s);
        await settle();
        return p.evaluate(() => {
          const c = document.querySelector('.adm-an-card'),
            d = [...c.querySelectorAll('g[data-d]')].map(g => Number(g.dataset.d));
          return {
            down: d.every((v, i) => !i || d[i - 1] >= v),
            heads: c.querySelectorAll('.an-grp-t').length,
            subs: c.querySelectorAll('.an-sub').length,
            rows: document.querySelectorAll('.adm-an-all tr.an-grp').length,
            pressed: [...document.querySelectorAll('[data-ans][aria-pressed="true"]')].map(b => b.dataset.ans)
          };
        });
      };
      const sPos = await anSorted('pos'),
        sTopic = await anSorted('topic'),
        sName = await anSorted('name'),
        sNeg = await anSorted('neg');
      if (!sPos.down || sPos.pressed.some(x => x !== 'pos') || sPos.pressed.length < 2 || !sPos.subs || sPos.heads)
        fails.push(`${w}px Analyses sort, most positive first: ${JSON.stringify(sPos)}`);
      if (!sTopic.heads || sTopic.subs || !sTopic.rows) fails.push(`${w}px Analyses sort, by topic: ${JSON.stringify(sTopic)}`);
      if (sName.heads || sName.rows || sNeg.pressed.some(x => x !== 'neg'))
        fails.push(`${w}px Analyses sort, by name / back: ${JSON.stringify({sName, sNeg})}`);
      await p.click('[data-anm="1000"]');
      await settle();
      const anm = await p.evaluate(() => ({
        pressed: (document.querySelector('[data-anm][aria-pressed="true"]') || {}).dataset?.anm,
        kpi: (document.querySelector('.adm-kpis b') || {}).textContent
      }));
      await p.click('[data-anm="all"]');
      await settle();
      if (anm.pressed !== '1000' || !/^[\d,]+$/.test(anm.kpi || '') || Number(anm.kpi.replace(/,/g, '')) > 1000)
        fails.push(`${w}px Analyses: the milestone switch ${JSON.stringify(anm)}`);
      if (errs.length) fails.push(`${w}px Analyses: ${errs.slice(0, 3).join(' | ')}`);
      // Pierre, 2026-11-08: the corals' status line never counts the fish answers (the demo logs fish answers too; the
      // head counts each subject apart, v105).
      if (w === 1280)
        for (const v of [105]) {
          const aq = await ctx.newPage(),
            aqe = [];
          aq.on('pageerror', e => aqe.push(e.message));
          await aq.goto(base + `admin.html?demo&v=${v}#coral/analyses/overview`);
          await aq
            .waitForFunction(
              () => ANS && ANS.all && / since · /.test((document.querySelector('.adm-an-badge') || {}).textContent || ''),
              null,
              {timeout: 90000}
            )
            .catch(() => aqe.push('no status line with a count'));
          const st = await aq.evaluate(() => {
            const L = [...document.querySelectorAll('.adm-sseg [data-anm]')].map(b => b.textContent),
              coral = ANS && ANS.all ? subjCounts(ANS.all)[replaySubject()] : null;
            return {
              badge: (document.querySelector('.adm-an-badge') || {}).textContent || '',
              newest: L.length ? Number(L[L.length - 1].replace('k', '')) * 1000 : 0,
              coral,
              fish: ANS && ANS.all ? ANS.all.length - coral : 0
            };
          });
          const want = `Corals: fitted on ${st.newest.toLocaleString('en-US')} answers · ${(st.coral - st.newest).toLocaleString('en-US')} since · next at ${(st.newest + 1000).toLocaleString('en-US')}`;
          if (!st.fish || !st.newest || st.badge !== want) aqe.push(`${JSON.stringify(st)}, wanted "${want}"`);
          if (aqe.length) fails.push(`${w}px Analyses with script v${v}: ${aqe.join(' | ')}`);
          await aq.close();
        }
      // Pierre, 2026-11-08: each subject's analyses ("fish when the fish analyses exist"). From the script that stores one
      // report per subject (sheet v113), the fish side's Analyses draw the fish report: its own status line
      // and milestone, its views but What makes a photo hard and the live views but Stops (one line on its Overview says so),
      // the fish words and unit names, never a coral genus; the corals' side keeps its own report. Its Stops is the live
      // view drawn from the fish answers, not from the report (checked with fish Health, below: "Fish admin at parity").
      // At 1280, and the Overview and Mix-ups at 360 px too.
      {
        const GATE = require('../core.js').SHEET_FLOOR;
        for (const [v, vw] of [
          [GATE, 1280],
          [GATE, 360]
        ]) {
          const fc = await b.newContext({viewport: {width: vw, height: 900}, serviceWorkers: 'block'});
          await fc.route(
            u => !u.href.startsWith(base),
            r => r.abort()
          );
          const fq = await fc.newPage(),
            fe = [],
            tag = `${vw}px Fish Analyses with script v${v}`;
          fq.on('pageerror', e => fe.push(e.message));
          const look = async h => {
            await fq.evaluate(h => (location.hash = h), h);
            await fq
              .waitForFunction(
                h =>
                  location.hash === '#' + h &&
                  cur === subjOfHash(h)[1] &&
                  /fitted on|No report yet|Not for /.test(document.getElementById('view').textContent),
                h,
                {timeout: 90000}
              )
              .catch(() => fe.push(`#${h}: nothing drawn`));
            return fq.evaluate(() => {
              // the fish words (core.js SUBJECTS analyses one, many) left aside: a "genus" left is a coral word
              const V = document.getElementById('view'),
                W = ASUBJ.analyses || {},
                t = [V.textContent, ...[...V.querySelectorAll('[title]')].map(e => e.getAttribute('title'))]
                  .join(' ')
                  .split(W.one || '\u0000')
                  .join(' ')
                  .split(W.many || '\u0000')
                  .join(' ')
                  .split(W.one ? W.one[0].toUpperCase() + W.one.slice(1) : '\u0000')
                  .join(' ')
                  .split(W.many ? W.many[0].toUpperCase() + W.many.slice(1) : '\u0000')
                  .join(' ')
                  // the rank asked (analysis.js rkName, admin-analyses.js anRkWord: "a genus question", "Genus questions")
                  .replace(/\b(?:family|genus|species) questions?/gi, ' '); // no \b after: textContent runs cells together
              return {
                badge: (document.querySelector('.adm-an-badge') || {}).textContent || '',
                none: /No report yet/.test(V.textContent),
                not: (document.querySelector('.adm-an-not') || {}).textContent || '',
                note: (document.querySelector('#view > .note') || {}).textContent || '',
                views: [...document.querySelectorAll('#subnav .adm-views a, #subnav .adm-subtabs a')].map(a => a.textContent),
                words: (t.match(/\b(genus|genera|Genus|Genera)\b/g) || []).length,
                wctx: (t.match(/.{0,60}\b(?:genus|genera|Genus|Genera)\b.{0,30}/) || [''])[0],
                ids: (t.match(/\b[fgs]:[A-Z]\w*/g) || []).slice(0, 3),
                coral: Object.keys(DATA.gen).some(g => new RegExp(`\\b${g}\\b`).test(V.textContent)),
                cards: V.querySelectorAll('.adm-an-card').length,
                wide: document.documentElement.scrollWidth - innerWidth
              };
            });
          };
          await fq.goto(base + `admin.html?demo&v=${v}#fish/analyses/overview`);
          let at = await look('fish/analyses/overview');
          {
            if (!/^Fish: fitted on 1,000 answers · [\d,]+ since · next at 2,000$/.test(at.badge) || !at.cards)
              fe.push(`Overview ${JSON.stringify(at)}`);
            // every Analyses view on the fish side since the Heatmap (Q123 m, 2026-11-16): no line on what is not there
            if (!notYet('fish', at.not)) fe.push(`the line on what is not there: "${at.not}"`);
            // every view the fish side has: the live ones (Stops, Pairs, Heatmap, Answer log) and the others, each drawn
            // from the fish report
            const [H, LV] = await fq.evaluate(() => [
              TABS.filter(t => t[3] === 'analyses').flatMap(t => t[2].map(([h]) => h).filter(h => hasPage(ASUBJ, h))),
              LIVE_STATS
            ]);
            if (
              H.length !== 16 ||
              !H.includes('analyses/learning/cards') ||
              !H.includes('analyses/difficulty/photos') ||
              ['analyses/learning/stops', 'analyses/difficulty/pairs', 'analyses/difficulty/heatmap', 'analyses/learning/answer-log'].some(
                h => !H.includes(h)
              )
            )
              fe.push(`its views ${H.join(' ')}`);
            // the views drawn from the fish report (the live ones have no report to draw: their own block below)
            for (const h of vw === 1280 ? H.filter(h => !LV.includes(h)) : ['analyses/overview', 'analyses/difficulty/mix-ups']) {
              at = await look('fish/' + h);
              if (at.none || !/^Fish: /.test(at.badge) || at.words || at.ids.length || at.coral || at.wide > 0)
                fe.push(`#fish/${h} ${JSON.stringify({...at, views: undefined})}`);
            }
            // What makes a photo hard on the fish photos' judged features (2026-11-15): the fish terms, the fish tables, the
            // photo lists against ease, phase and framing, never a coral term
            if (vw === 1280) {
              at = await look('fish/analyses/difficulty/photos');
              const ph = await fq.evaluate(() => {
                const V = document.getElementById('view');
                return {
                  h: [...V.querySelectorAll('.adm-an-card h3, .adm-an-card summary')].map(e => e.textContent.trim()).join(' | '),
                  t: V.textContent
                };
              });
              if (
                /Not for fish yet/.test(at.note) ||
                /IMR lecture|Corallites|quality photo/i.test(ph.t) ||
                !/Harder than their ease, phase and framing say/.test(ph.h) ||
                !/\bEase\b/.test(ph.h)
              )
                fe.push(`#fish/analyses/difficulty/photos ${JSON.stringify({...at, views: undefined, h: ph.h.slice(0, 300)})}`);
              // the rank asked (the fish parity review, #1056: a rank effect in the models): its effect in the results, its
              // own table on Formats and on What makes a photo hard, and the views that list units drawn one rank at a time
              const rk = {};
              for (const [h, k] of [
                ['photos', 'ph'],
                ['formats', 'fmt']
              ]) {
                await look('fish/analyses/difficulty/' + h);
                rk[k] = await fq.evaluate(() => document.getElementById('view').textContent);
              }
              await look('fish/analyses/speed/answer-time');
              // the units by rank (the rank effects themselves may read "not enough data" there, folded away)
              rk.rt = await fq.evaluate(() =>
                [...document.querySelectorAll('#view .adm-an-rk')].map(e => e.textContent.replace(/ · .*/, '')).join()
              );
              const ok = {
                tab: /Rank asked/.test(rk.ph),
                eff: /A (genus|species) question instead of a family question/.test(rk.ph),
                fmt: /By the rank asked/.test(rk.fmt),
                rt: rk.rt === 'Family questions,Genus questions,Species questions'
              };
              if (Object.values(ok).some(v => !v)) fe.push(`the rank asked: ${JSON.stringify({...ok, sub: rk.rt})}`);
              // the common-name modifier (REE-24): the demo's fish report carries the shared-word effect, so its row is on the
              // Mix-ups page (behind the results with no clear verdict when it has none) and fits its chart at any width
              await look('fish/analyses/difficulty/mix-ups');
              const nm = await fq.evaluate(() => {
                const R = ANREPS[ASUBJ.id],
                  rep = R && R.rep,
                  A = rep && rep.R[rep.M[rep.M.length - 1]].A.conf,
                  e = A && (A.effects || []).find(x => x.k === 'mod');
                // each button toggles ("Show the 3 with no clear verdict" / "Hide…") and redraws the page: open the closed ones
                for (
                  let i = 0, b;
                  i < 12 && (b = [...document.querySelectorAll('#view [data-anmore]')].find(x => /^Show/.test(x.textContent)));
                  i++
                )
                  b.click();
                // the row's name, a text of the chart (a tspan when it wraps) or a cell of the words (the innermost elements)
                const lab = [...document.querySelectorAll('#view .adm-an-card *')].filter(
                  x => /sharing a common-name word/.test(x.textContent) && !x.children.length
                );
                return {
                  eff: !!e && e.est != null && e.rows > 0,
                  label: lab.length,
                  wide: document.documentElement.scrollWidth - innerWidth
                };
              });
              if (!nm.eff || !nm.label || nm.wide > 0) fe.push(`the common-name modifier on the fish Mix-ups: ${JSON.stringify(nm)}`);
              // the corals' views: no rank
              await look('coral/analyses/speed/answer-time');
              if (
                await fq.evaluate(
                  () =>
                    !!document.querySelector('#view .adm-an-rk') ||
                    /instead of a family question/.test(document.getElementById('view').textContent)
                )
              )
                fe.push("the corals' Speed tells ranks apart");
            }
          }
          // The sea slugs' report on their side (SUBJECTS seaslug analyses, 2026-11-17): its status line, every view the
          // fish have, drawn from its report (the demo's made-up answers on its genera), never a coral genus nor a raw id;
          // What makes a photo hard on its judged ease, phase and framing (its game file). Its units are genera: the
          // words stay. At 1280 from the script that stores one report per subject.
          if (v >= GATE && vw === 1280) {
            at = await look('seaslug/analyses/overview');
            if (
              !/^Sea slugs: fitted on 1,000 answers · [\d,]+ since · next at 2,000$/.test(at.badge) ||
              !at.cards ||
              !notYet('sea slugs', at.not)
            )
              fe.push(`sea slug Overview ${JSON.stringify(at)}`);
            const [H, LV] = await fq.evaluate(() => [
              TABS.filter(t => t[3] === 'analyses').flatMap(t => t[2].map(([h]) => h).filter(h => hasPage(subjectOf('seaslug'), h))),
              LIVE_STATS
            ]);
            if (H.length !== 16 || !H.includes('analyses/learning/cards')) fe.push(`sea slug views ${H.join(' ')}`);
            for (const h of H.filter(h => !LV.includes(h))) {
              at = await look('seaslug/' + h);
              if (at.none || !/^Sea slugs: /.test(at.badge) || at.ids.length || at.coral || at.wide > 0)
                fe.push(`#seaslug/${h} ${JSON.stringify({...at, views: undefined})}`);
            }
            // the views drawn live from its answers (LIVE_STATS: Pairs, Heatmap, Answer log, Stops): drawn, no page error
            for (const h of H.filter(h => LV.includes(h))) {
              await fq.evaluate(h => (location.hash = h), 'seaslug/' + h);
              const lv = await fq
                .waitForFunction(
                  h =>
                    cur === h &&
                    document.getElementById('view').textContent.trim().length > 40 &&
                    !/Loading/.test(document.getElementById('view').textContent),
                  h,
                  {timeout: 60000}
                )
                .then(() => fq.evaluate(() => document.getElementById('view').textContent.slice(0, 120)))
                .catch(() => null);
              if (!lv || /Not for sea slugs yet/.test(lv)) fe.push(`#seaslug/${h}: ${lv === null ? 'nothing drawn' : lv}`);
            }
            at = await look('seaslug/analyses/difficulty/photos');
            const ph = await fq.evaluate(() => {
              const V = document.getElementById('view');
              return {
                h: [...V.querySelectorAll('.adm-an-card h3, .adm-an-card summary')].map(e => e.textContent.trim()).join(' | '),
                t: V.textContent
              };
            });
            if (/IMR lecture|Corallites|quality photo/i.test(ph.t) || !/\bEase\b/.test(ph.h))
              fe.push(`#seaslug/analyses/difficulty/photos ${JSON.stringify({...at, views: undefined, h: ph.h.slice(0, 300)})}`);
          }
          // the corals' report on the corals' side, as before
          at = await look('coral/analyses/overview');
          if (!/^Corals: fitted on/.test(at.badge) || at.not) fe.push(`the corals' Overview ${JSON.stringify(at)}`);
          if (fe.length) fails.push(`${tag}: ${fe.slice(0, 4).join(' | ')}`);
          await fc.close();
        }
      }

      // REE-256 (Codex on #1679): every link the admin draws to a page that follows the subject carries the subject's
      // prefix, so a link opened in a new tab (Ctrl-click, middle-click, context menu) never depends on the click handler:
      // on every page of every subject, no a[href^="#"] names an admin page without its prefix (a shared Players page, whose
      // address has none, apart).
      if (w === 1280) {
        const bare = new Set();
        for (const id of await p.evaluate(() => SUBJECTS.map(s => s.id))) {
          const pages = await p.evaluate(
            id =>
              ADM_PAGES.filter(h =>
                hasPage(
                  SUBJECTS.find(s => s.id === id),
                  h
                )
              ).map(h => (shared(h) ? '' : SUBJECTS.find(s => s.id === id).hash) + h),
            id
          );
          for (const pg of pages) {
            await go(pg);
            const hs = await p.evaluate(() =>
              [...document.querySelectorAll('a[href^="#"]')]
                .map(a => a.getAttribute('href').slice(1).split('?')[0])
                .filter(
                  h =>
                    (ADM_PAGES.some(x => under(h, x)) || ADM_PARAM.some(x => h.startsWith(x))) &&
                    !SUBJECTS.some(s => h.startsWith(s.hash)) &&
                    !shared(h)
                )
            );
            hs.forEach(h => bare.add(`${pg} → #${h}`));
          }
        }
        if (bare.size)
          fails.push(`${w}px admin links to a subject's page without its prefix: ${[...bare].slice(0, 8).join(' | ')} (${bare.size})`);
      }
      // Each tab reopens its view used last, each header group its tab used last (kept in the store, as other admin prefs),
      // except Players, which always opens Activity (fixed group, Pierre 2026-11-05), List having been used before.
      await go('inbox/coverage/sheets-id-key');
      // Every coverage cell comes from one constructor (admin.js covCell): a finite count toward the cap in each cell of
      // both tabs, so no level, thin count, sort or tooltip reads NaN or undefined (REE-412).
      const kc = await p.evaluate(() => {
        const t = document.querySelector('.adm-cov') || document.body,
          titles = [...t.querySelectorAll('td.cov-c[title]')].map(e => e.title),
          levels = [...t.querySelectorAll('td.cov-c')].map(e => (/cov-(\d)/.exec(e.className) || [])[1]).filter(Boolean);
        return {
          cells: titles.length,
          bad: titles.filter(x => /undefined|NaN/.test(x)).slice(0, 3),
          text: /undefined|NaN/.test(t.textContent),
          lifted: levels.filter(x => x !== '0').length
        };
      });
      if (!kc.cells || kc.bad.length || kc.text || !kc.lifted)
        fails.push(`${w}px Sheets & ID Key: cells not counted ${JSON.stringify(kc)}`);
      if (process.env.SMOKE_SHOT && w === 1280) await p.screenshot({path: process.env.SMOKE_SHOT, fullPage: false});
      await go('inbox/coverage/games');
      const gc = await p.evaluate(() => {
        const titles = [...document.querySelectorAll('td.cov-c[title]')].map(e => e.title);
        return {cells: titles.length, bad: titles.filter(x => /undefined|NaN/.test(x)).slice(0, 3)};
      });
      if (!gc.cells || gc.bad.length) fails.push(`${w}px Games coverage: cells not counted ${JSON.stringify(gc)}`);
      await go('inbox/coverage/sheets-id-key');
      await go('inbox/todo/reports');
      const mem = await p.evaluate(() => ({
        cov: (document.querySelector('#subnav .adm-subtabs a:nth-child(2)') || {}).getAttribute?.('href'),
        todo: document.querySelector('#modes [data-mode="inbox"]').getAttribute('href'),
        players: document.querySelector('#modes [data-mode="players"]').getAttribute('href'),
        kept: (store.get('reefid-admin-nav-tab', {}) || {})['inbox/coverage'],
        // the app's ⚙ View (reefid-admin-view, a string) is no longer the admin's tab memory (URL scheme study, side finding)
        appView: store.get('reefid-admin-view', null)
      }));
      if (
        mem.cov !== '#coral/inbox/coverage/sheets-id-key' ||
        mem.todo !== '#coral/inbox/todo/reports' ||
        mem.kept !== 'inbox/coverage/sheets-id-key' ||
        mem.players !== '#coral/players/activity' ||
        mem.appView !== null
      )
        fails.push(`${w}px: views not remembered ${JSON.stringify(mem)}`);
      await p.reload();
      await p.waitForFunction(() => typeof DRAFT !== 'undefined' && DRAFT && DRAFT.genera, null, {timeout: 30000});
      await settle();
      if (
        (await p.evaluate(() => document.querySelector('#modes [data-mode="inbox"]').getAttribute('href'))) !== '#coral/inbox/todo/reports'
      )
        fails.push(`${w}px: the To do group forgot its last view after a reload`);
      // To do › All: Health's red line (the demo has photos everyone misses), the reports, the devices' errors, suggestions last.
      await go('inbox/todo/all');
      await p
        .waitForFunction(() => document.querySelector('[data-hline]') && /Errors/.test(document.getElementById('view').innerText), null, {
          timeout: 15000
        })
        .catch(() => {});
      const all = await p.evaluate(() => {
        const v = document.getElementById('view'),
          t = v.innerText;
        return {
          line: !!v.querySelector('[data-hline] a[href="#coral/inbox/todo/health"]'),
          rep: /Demo report/.test(t),
          err: !!v.querySelector('.adm-tderr'),
          first: v.querySelector('section > *')?.matches('[data-hline]'),
          open1: !!v.querySelector('.adm-rep[data-rep="demorep1"]'),
          fold: !!v.querySelector('.adm-repspr, .adm-repfold [data-rep="demorep1"]') || /Handled in a PR|handled in #/.test(t),
          note: /two colonies/.test(t)
        };
      });
      if (!all.line || !all.rep || !all.err || !all.first) fails.push(`${w}px To do › All: ${JSON.stringify(all)}`);
      if (all.open1 || all.fold || all.note)
        fails.push(`${w}px To do › All, a report handled in reports-handled.json still shown: ${JSON.stringify(all)}`);
      // Tree › a genus › Removed: a photo the old Remove took off the site (a published hide entry; nothing writes one now) is
      // in the same list, and Put back takes it back.
      const hid = await p.evaluate(() => {
        const n = Object.keys(DATA.gen).find(g => photos(g).length > 3),
          f = photos(n)[0].f;
        DRAFT.genera[n] = {...entry(n), hide: [f]};
        saveDraft();
        location.hash = 'coral/photos/tree/key/' + encodeURIComponent(n);
        return {n, f};
      });
      await settle();
      if (!(await p.$(`#view [data-np-sec] [data-f="${hid.f}"][data-np-kind="back"] [data-np="back"]`)))
        fails.push(`${w}px Removed: the removed photo is not listed`);
      else {
        await p.click(`#view [data-np-sec] [data-f="${hid.f}"][data-np-kind="back"] [data-np="back"]`);
        await settle();
        if (await p.evaluate(h => (entry(h.n).hide || []).includes(h.f), hid))
          fails.push(`${w}px Removed: Put back left the photo removed`);
      }
      // To do › Out of the presence rule (Pierre, 2026-11-05: he sorts these photos himself, and one out of the rule "must not
      // be there"; the demo has the real data's out-of-rule photos): Remove excludes a photo for good (the ×) and Undo brings
      // it back; Keep moves it down to the folded Kept subsection (curation seen 'rule:f'), out of the count and of Remove
      // all, its genus page tag turning to "kept"; Remove all asks first (rule A2: bulk), does nothing when refused, excludes
      // each photo still to handle (one Undo step each) when accepted; in Kept, Remove excludes and Keep again un-keeps.
      {
        await go('inbox/todo/reports');
        const rq = () =>
          p.evaluate(() => {
            const t = [...document.querySelectorAll('#view .adm-ruleq:not(.adm-rulekept .adm-ruleq) [data-f]')],
              k = [...document.querySelectorAll('#view [data-rulekept] .adm-ruleq [data-f]')];
            return {
              n: t.length,
              head: +((document.querySelector('[data-rulesec] small') || {}).textContent || 0),
              fs: t.map(x => [x.dataset.f, x.dataset.g]),
              kept: k.map(x => x.dataset.f),
              kn: +((document.querySelector('[data-rulekept] > summary small') || {}).textContent || 0),
              kpressed: k.filter(x => x.querySelector('[data-rule="keep"]').getAttribute('aria-pressed') === 'true').length,
              segs: t.filter(x => x.querySelectorAll('.adm-qseg [data-rule]').length === 2).length,
              all: !!document.querySelector('[data-rulesec] button[data-ruleall]'),
              note: !!document.querySelector('[data-rulesec] p')
            };
          });
        const r0 = await rq();
        if (r0.n < 3 || r0.head !== r0.n || r0.segs !== r0.n || !r0.all || r0.note || r0.kept.length)
          fails.push(`${w}px To do › Out of rule: not listed with Remove / Keep and Remove all ${JSON.stringify(r0)}`);
        else {
          const [f1] = r0.fs[0],
            [f2, g2] = r0.fs[1];
          await p.click(`#view .adm-ruleq [data-f="${f1}"] [data-rule="exclude"]`);
          await settle();
          let r = await rq();
          if (r.n !== r0.n - 1 || r.fs.some(x => x[0] === f1) || !(await p.evaluate(f => !!(DRAFT.exclude || {})[f], f1)))
            fails.push(`${w}px Out of rule: Remove did not exclude ${f1} ${JSON.stringify(r)}`);
          await p.click('#undo');
          await settle();
          r = await rq();
          if (r.n !== r0.n || !r.fs.some(x => x[0] === f1)) fails.push(`${w}px Out of rule: Undo did not bring ${f1} back`);
          // Keep: down to Kept, out of the count; its tag on the genus page turns to "kept".
          const tag = async () => {
            await goGenus(g2);
            return p.evaluate(f => {
              const e = document.querySelector(`#view .adm-tile[data-f="${f}"] .adm-rule`);
              return e ? (e.classList.contains('kept') ? 'kept' : 'out') : 'none';
            }, f2);
          };
          const before = await tag();
          await go('inbox/todo/reports');
          await p.click(`#view .adm-ruleq [data-f="${f2}"] [data-rule="keep"]`);
          await settle();
          r = await rq();
          const kept = await p.evaluate(a => (DRAFT.seen || {})['rule:' + a[0]] === 1 && photos(a[1]).some(x => x.f === a[0]), [f2, g2]);
          if (
            r.n !== r0.n - 1 ||
            r.head !== r0.n - 1 ||
            r.fs.some(x => x[0] === f2) ||
            r.kept.join() !== f2 ||
            r.kn !== 1 ||
            r.kpressed !== 1 ||
            !kept ||
            (await p.$('[data-rulekept][open]'))
          )
            fails.push(`${w}px Out of rule: Keep did not move ${f2} to Kept ${JSON.stringify(r)}`);
          const after = await tag();
          if (before !== 'out' || after !== 'kept')
            fails.push(`${w}px Out of rule: the tag of a kept photo on its genus page, ${before} → ${after}`);
          await go('inbox/todo/reports');
          // Remove all: refused, nothing moves; accepted, every photo still to handle is excluded, one Undo step each, Kept stays.
          const asked = await p.evaluate(() => {
            const c = window.confirm,
              h = HIST.length;
            let m = null;
            window.confirm = x => ((m = x), false);
            document.querySelector('[data-ruleall]').click();
            window.confirm = c;
            return {m, same: HIST.length === h};
          });
          r = await rq();
          if (asked.m !== `Remove ${r0.n - 1} photos out of the presence rule?` || !asked.same || r.n !== r0.n - 1)
            fails.push(`${w}px Out of rule: Remove all did not ask first ${JSON.stringify(asked)} ${r.n}`);
          const h0 = await p.evaluate(() => HIST.length);
          await p.click('[data-ruleall]'); // the page's dialog handler accepts
          await settle();
          const gone = await p.evaluate(
            a => ({
              left: outOfRuleList().length,
              steps: HIST.length - a[0],
              all: !!document.querySelector('[data-ruleall]'),
              kept: [...document.querySelectorAll('#view [data-rulekept] [data-f]')].map(x => x.dataset.f).join(),
              keptOut: !!(DRAFT.exclude || {})[a[1]]
            }),
            [h0, f2]
          );
          if (gone.left || gone.all || gone.steps !== r0.n - 1 || gone.kept !== f2 || gone.keptOut)
            fails.push(`${w}px Out of rule: Remove all ${JSON.stringify(gone)} of ${r0.n - 1}`);
          await p.evaluate(n => {
            for (let i = 0; i < n; i++) undo();
          }, gone.steps);
          await settle();
          r = await rq();
          if (r.n !== r0.n - 1) fails.push(`${w}px Out of rule: ${gone.steps} Undo steps brought back ${r.n} of ${r0.n - 1}`);
          // In Kept (unfolded, and it stays so across redraws): Remove excludes it, Undo brings it back; Keep again un-keeps it.
          await p.click('[data-rulekept] > summary');
          await p.click(`#view [data-rulekept] [data-f="${f2}"] [data-rule="exclude"]`);
          await settle();
          r = await rq();
          if (r.kept.length || !(await p.evaluate(f => !!(DRAFT.exclude || {})[f], f2)))
            fails.push(`${w}px Out of rule: Remove in Kept did not exclude ${f2} ${JSON.stringify(r)}`);
          await p.click('#undo');
          await settle();
          if (!(await p.$('[data-rulekept][open]'))) fails.push(`${w}px Out of rule: Kept folded again after a redraw`);
          await p.click(`#view [data-rulekept] [data-f="${f2}"] [data-rule="keep"]`);
          await settle();
          r = await rq();
          if (
            r.n !== r0.n ||
            !r.fs.some(x => x[0] === f2) ||
            r.kept.length ||
            (await p.evaluate(f => !!(DRAFT.seen || {})['rule:' + f], f2))
          )
            fails.push(`${w}px Out of rule: un-keep did not bring ${f2} back ${JSON.stringify(r)}`);
        }
      }
      // To do › Share-alike (Pierre, 2026-11-05: no share-alike for corals any more, but the ones on the site are never
      // removed automatically; three of Pierre's photos stand for share-alike ones, SA above): a "share-alike" tag on the genus page; the
      // same actions as Out of the presence rule: Remove (the ×, Undo), Keep → Kept (curation seen 'sa:f', tag "kept"),
      // un-keep, Remove all asks first and acts only on the photos still to handle.
      {
        await go('inbox/todo/reports');
        const sq = () =>
          p.evaluate(() => {
            const t = [...document.querySelectorAll('#view .adm-saq:not([data-sakept] .adm-saq) [data-f]')],
              k = [...document.querySelectorAll('#view [data-sakept] .adm-saq [data-f]')];
            return {
              n: t.length,
              want: saList().length,
              head: +((document.querySelector('[data-sasec] small') || {}).textContent || 0),
              title: (document.querySelector('[data-sasec] h2') || {}).textContent || '',
              fs: t.map(x => [x.dataset.f, x.dataset.g]),
              kept: k.map(x => x.dataset.f),
              kpressed: k.filter(x => x.querySelector('[data-sa="keep"]').getAttribute('aria-pressed') === 'true').length,
              segs: t.filter(x => x.querySelectorAll('.adm-qseg [data-sa]').length === 2).length,
              tags: t.filter(x => x.querySelector('.adm-sa:not(.kept)')).length,
              all: !!document.querySelector('[data-sasec] button[data-saall]'),
              note: !!document.querySelector('[data-sasec] p')
            };
          });
        const s0 = await sq();
        if (
          s0.n < 2 ||
          s0.n !== s0.want ||
          s0.head !== s0.n ||
          !/^Share-alike/.test(s0.title) ||
          s0.segs !== s0.n ||
          s0.tags !== s0.n ||
          !s0.all ||
          s0.note ||
          s0.kept.length
        )
          fails.push(`${w}px To do › Share-alike: not listed with its tag, Remove / Keep and Remove all ${JSON.stringify(s0)}`);
        else {
          const [f1] = s0.fs[0],
            [f2, g2] = s0.fs[1];
          await p.click(`#view .adm-saq [data-f="${f1}"] [data-sa="exclude"]`);
          await settle();
          let r = await sq();
          if (r.n !== s0.n - 1 || !(await p.evaluate(f => !!(DRAFT.exclude || {})[f], f1)))
            fails.push(`${w}px Share-alike: Remove did not exclude ${f1} ${JSON.stringify(r)}`);
          await p.click('#undo');
          await settle();
          if ((await sq()).n !== s0.n) fails.push(`${w}px Share-alike: Undo did not bring ${f1} back`);
          const tag = async () => {
            await goGenus(g2);
            return p.evaluate(f => {
              const e = document.querySelector(`#view .adm-tile[data-f="${f}"] .adm-sa`);
              return e ? (e.classList.contains('kept') ? 'kept' : 'sa') : 'none';
            }, f2);
          };
          const before = await tag();
          await go('inbox/todo/reports');
          await p.click(`#view .adm-saq [data-f="${f2}"] [data-sa="keep"]`);
          await settle();
          r = await sq();
          const kept = await p.evaluate(a => (DRAFT.seen || {})['sa:' + a[0]] === 1 && photos(a[1]).some(x => x.f === a[0]), [f2, g2]);
          if (r.n !== s0.n - 1 || r.head !== s0.n - 1 || r.kept.join() !== f2 || r.kpressed !== 1 || !kept)
            fails.push(`${w}px Share-alike: Keep did not move ${f2} to Kept ${JSON.stringify(r)}`);
          const after = await tag();
          if (before !== 'sa' || after !== 'kept') fails.push(`${w}px Share-alike: the tag of a kept photo, ${before} → ${after}`);
          await go('inbox/todo/reports');
          const asked = await p.evaluate(() => {
            const c = window.confirm,
              h = HIST.length;
            let m = null;
            window.confirm = x => ((m = x), false);
            document.querySelector('[data-saall]').click();
            window.confirm = c;
            return {m, same: HIST.length === h};
          });
          if (asked.m !== `Remove ${s0.n - 1} share-alike photos?` || !asked.same || (await sq()).n !== s0.n - 1)
            fails.push(`${w}px Share-alike: Remove all did not ask first ${JSON.stringify(asked)}`);
          const h0 = await p.evaluate(() => HIST.length);
          await p.click('[data-saall]'); // accepted by the page's dialog handler
          await settle();
          const gone = await p.evaluate(
            a => ({left: saList().length, steps: HIST.length - a[0], keptOut: !!(DRAFT.exclude || {})[a[1]]}),
            [h0, f2]
          );
          if (gone.left || gone.steps !== s0.n - 1 || gone.keptOut) fails.push(`${w}px Share-alike: Remove all ${JSON.stringify(gone)}`);
          await p.evaluate(n => {
            for (let i = 0; i < n; i++) undo();
          }, gone.steps);
          await settle();
          // Un-keep from Kept: back in the list to handle.
          await p.click('[data-sakept] > summary');
          await p.click(`#view [data-sakept] [data-f="${f2}"] [data-sa="keep"]`);
          await settle();
          r = await sq();
          if (r.n !== s0.n || r.kept.length || (await p.evaluate(f => !!(DRAFT.seen || {})['sa:' + f], f2)))
            fails.push(`${w}px Share-alike: un-keep did not bring ${f2} back ${JSON.stringify(r)}`);
        }
      }
      // Genera: the view filter of the sticky bar (Pierre, 2026-11-04). Corallites shows that section alone (Candidates and
      // Not this genus hidden, counted in one line), is remembered from genus to genus, falls back to All on a 2-zoom genus
      // without a Close-up row when Close-up is saved, and All (or the line's All views) brings the whole page back.
      const gg = await p.evaluate(() => {
        const N = Object.keys(DATA.gen);
        return {
          three: N.filter(n => rows(n).length === 3 && unused(n).length).slice(0, 2),
          two: N.find(n => !rows(n).some(([v]) => v === 'medium'))
        };
      });
      const gstate = () =>
        p.evaluate(() => ({
          btns: [...document.querySelectorAll('.adm-sticky [data-gv]')].map(b => b.textContent),
          on: [...document.querySelectorAll('.adm-sticky [data-gv][aria-pressed="true"]')].map(b => b.dataset.gv),
          // the views' sections (a Tree page also holds Structure, Sheet and the Removed and Excluded lists)
          rows: [...document.querySelectorAll('.adm-main > section.adm-row:not(.adm-out)')]
            .filter(s => s.querySelector('[data-drop]'))
            .map(s => s.querySelector('h3').firstChild.textContent.trim()),
          drops: [...document.querySelectorAll('.adm-main [data-drop]')].map(g => g.dataset.drop),
          cands: !!document.querySelector('.adm-main .adm-cands'),
          note: (document.querySelector('.adm-gvnote') || {}).textContent || '',
          saved: localStorage.getItem('demo:reefid-admin-gview'),
          all: rows(cur.slice(TREE.length + 1)).map(([v]) => label(cur.slice(TREE.length + 1), v)),
          nc: unused(cur.slice(TREE.length + 1)).length
        }));
      // A missing button is a failure, not a 30 s wait: the checks after it then fail too.
      const pick = async sel => ((await p.$(sel)) ? p.click(sel) : fails.push(`${w}px View filter: no ${sel}`));
      if (gg.three.length < 2 || !gg.two) fails.push(`${w}px View filter: no test genera ${JSON.stringify(gg)}`);
      else {
        await goGenus(gg.three[0]);
        let s = await gstate();
        if (s.btns.join('|') !== 'All|Colony|Close-up|Corallites' || s.on.join() !== 'all' || s.rows.length !== 3 || !s.cands)
          fails.push(`${w}px View filter: All on ${gg.three[0]} ${JSON.stringify(s)}`);
        await pick('.adm-sticky [data-gv="macro"]');
        await settle();
        s = await gstate();
        if (
          s.on.join() !== 'macro' ||
          s.rows.join() !== 'Corallites' ||
          s.drops.join() !== 'macro' ||
          s.cands ||
          !s.note.includes(`${s.nc} candidate`)
        )
          fails.push(`${w}px View filter: Corallites on ${gg.three[0]} ${JSON.stringify(s)}`);
        if (s.saved !== '"macro"') fails.push(`${w}px View filter: Corallites not remembered (${s.saved})`);
        await goGenus(gg.three[1]);
        s = await gstate();
        if (s.on.join() !== 'macro' || s.rows.join() !== 'Corallites' || s.cands)
          fails.push(`${w}px View filter: Corallites not kept on ${gg.three[1]} ${JSON.stringify(s)}`);
        await pick('.adm-sticky [data-gv="medium"]');
        await settle();
        await goGenus(gg.two);
        s = await gstate();
        if (
          s.btns.join('|') !== ['All', ...s.all].join('|') ||
          s.btns.length !== 3 ||
          s.on.join() !== 'all' ||
          s.rows.join() !== s.all.join() ||
          s.note
        )
          fails.push(`${w}px View filter: a saved Close-up on 2-zoom ${gg.two} ${JSON.stringify(s)}`);
        if (s.saved !== '"medium"') fails.push(`${w}px View filter: the fallback overwrote the saved view (${s.saved})`);
        await goGenus(gg.three[0]);
        s = await gstate();
        if (s.rows.join() !== 'Close-up') fails.push(`${w}px View filter: Close-up not back on ${gg.three[0]} ${JSON.stringify(s)}`);
        await pick('.adm-gvnote [data-gv="all"]');
        await settle();
        s = await gstate();
        if (s.on.join() !== 'all' || s.rows.length !== 3 || !s.cands || s.note || s.saved !== '"all"')
          fails.push(`${w}px View filter: All views ${JSON.stringify(s)}`);
      }
      // One filter bar (admin plan PR 3, admin.js FB): every photo page's chips come from the subject's descriptor (core.js
      // SUBJECTS admin origins, csrc, views), and an origin switched off on one page is off on the others (one state, SHOW):
      // the genus bar (short names with counts), Quality and Growth form (full names),
      // their view chips and unit select, the Candidates sources. The origin is switched back on after.
      {
        const fb = () =>
          p.evaluate(() => ({
            o: [...document.querySelectorAll('#view [data-o]')]
              .filter(b => b.dataset.o !== 'all')
              .map(b => b.dataset.o + ':' + b.textContent.trim()),
            off: [...document.querySelectorAll('#view [data-o][aria-pressed="false"]')].map(b => b.dataset.o),
            v: [...document.querySelectorAll('#view [data-qv], #view [data-fv]')].map(b => b.dataset.qv || b.dataset.fv),
            unit: (s => s && [s.getAttribute('aria-label'), s.options[0].textContent])(document.querySelector('#qgen, #fgen')),
            src: [...document.querySelectorAll('#view [data-src]')].map(b => b.dataset.src),
            want: {
              o: ASUBJ.admin.origins.map(o => o[0]),
              short: ASUBJ.admin.origins.map(o => o[2]),
              name: ASUBJ.admin.origins.map(o => o[1]),
              v: ['all', ...ASUBJ.views.map(x => x[0]), 'cand'],
              src: [...ASUBJ.admin.csrc, 'all']
            }
          }));
        await goGenus(gg.three[0] || 'Acropora');
        let s = await fb();
        if (s.o.map(x => x.split(':')[0]).join() !== s.want.o.join() || s.o.some((x, i) => !x.split(':')[1].startsWith(s.want.short[i])))
          fails.push(`${w}px Filter bar: genus page origins ${JSON.stringify(s)}`);
        await go('photos/review/quality');
        s = await fb();
        if (
          s.o.join() !== s.want.o.map((o, i) => o + ':' + s.want.name[i]).join() ||
          s.v.join() !== s.want.v.join() ||
          JSON.stringify(s.unit) !== '["Genus","All genera"]'
        )
          fails.push(`${w}px Filter bar: Quality ${JSON.stringify(s)}`);
        await p.click('#view [data-o="dauin"]');
        await settle();
        await go('photos/review/growth-form');
        s = await fb();
        if (
          s.o.map(x => x.split(':')[0]).join() !== s.want.o.join() ||
          s.off.join() !== 'dauin' ||
          s.v.join() !== s.want.v.join() ||
          JSON.stringify(s.unit) !== '["Genus","All genera"]'
        )
          fails.push(`${w}px Filter bar: Growth form (Dauin switched off on Quality) ${JSON.stringify(s)}`);
        await goGenus(gg.three[0] || 'Acropora');
        s = await fb();
        if (s.off.join() !== 'dauin' || !(await p.$('.adm-sticky [data-o="all"]')))
          fails.push(`${w}px Filter bar: Dauin off on Quality, not on the genus page ${JSON.stringify(s)}`);
        await p.click('.adm-sticky [data-o="all"]');
        await settle();
        s = await fb();
        if (s.off.length || (await p.$('.adm-sticky [data-o="all"]'))) fails.push(`${w}px Filter bar: All ${JSON.stringify(s)}`);
        await go('photos/candidates');
        s = await fb();
        if (s.src.join() !== s.want.src.join()) fails.push(`${w}px Filter bar: Candidates sources ${JSON.stringify(s)}`);
      }
    }
    if (once && run.has('actions')) await timed('actions', actionsPart);
    // To do › Points (Pierre, 2026-11-05: the points to handle live in the admin, never in a text list): the list from
    // data/points.json, the Astrea question first among the open ones; its page shows the question and its 7 photo slots
    // (numbered, blind) with an answer field each, notes and the status segment, with no sideways scroll at either width.
    // Once: Stand-by moves it below the open ones (in the draft only, curation.json points), Undo brings it back first,
    // Resolved folds it, a note and an answer reach the draft, Reopen; nothing published, nothing sent.
    {
      await go('inbox/todo/points');
      const pl = () =>
        p.evaluate(() => ({
          open: [...document.querySelectorAll('[data-ptsec="open"] + .adm-pts [data-pt]')].map(a => a.dataset.pt),
          wait: [...document.querySelectorAll('[data-ptsec="wait"] + .adm-pts [data-pt]')].map(a => a.dataset.pt),
          done: [...document.querySelectorAll('[data-ptfold="done"] [data-pt]')].map(a => a.dataset.pt),
          head: +((document.querySelector('[data-ptsec="open"] small') || {}).textContent || 0),
          meta: ((document.querySelector('[data-ptsec="open"] + .adm-pts [data-pt] .adm-ptmeta') || {}).textContent || '').trim(),
          count: ((document.querySelector('#subnav .adm-views [data-view="inbox/todo/points"]') || {}).textContent || '').trim(),
          wide: document.documentElement.scrollWidth - innerWidth
        }));
      const l0 = await pl();
      if (l0.open[0] !== 'astrea-reefcloud' || l0.open.length < 20 || l0.head !== l0.open.length || !/^Trainer/.test(l0.meta))
        fails.push(`${w}px Points: the list ${JSON.stringify({...l0, open: l0.open.slice(0, 3)})}`);
      if (l0.count !== `Points ${l0.open.length}`) fails.push(`${w}px Points: the view's open count "${l0.count}"`);
      if (l0.wide > 0) fails.push(`${w}px Points: page ${l0.wide} px wider than the window`);
      await p.click('[data-pt="astrea-reefcloud"]');
      await settle();
      const pg = () =>
        p.evaluate(() => ({
          hash: location.hash,
          q: (document.querySelector('.adm-ptq') || {}).textContent || '',
          slots: document.querySelectorAll('.adm-ptph').length,
          imgs: document.querySelectorAll('.adm-ptph img').length,
          nums: [...document.querySelectorAll('.adm-ptph .adm-ptn')].map(b => b.textContent).join(),
          names: document.querySelectorAll('.adm-ptname').length,
          answers: document.querySelectorAll('.adm-ptph [data-pta]').length,
          notes: !!document.querySelector('[data-ptn]'),
          acts: [...document.querySelectorAll('[data-pts]')].map(
            b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')
          ),
          tab: (document.querySelector('#subnav .adm-subtabs [aria-pressed="true"]') || {}).textContent || '',
          view: (document.querySelector('#subnav .adm-views [aria-pressed="true"]') || {}).dataset?.view || '',
          wide: document.documentElement.scrollWidth - innerWidth
        }));
      const g0 = await pg();
      if (
        g0.hash !== '#coral/inbox/todo/points/astrea-reefcloud' ||
        !/ReefCloud label/.test(g0.q) ||
        g0.slots !== 7 ||
        g0.imgs !== 7 ||
        g0.nums !== '1,2,3,4,5,6,7' ||
        g0.names ||
        g0.answers !== 7 ||
        !g0.notes ||
        g0.acts.join() !== 'Resolved,Stand-by,Dismiss' ||
        !/^To do/.test(g0.tab) ||
        g0.view !== 'inbox/todo/points'
      )
        fails.push(`${w}px Points: the Astrea page ${JSON.stringify(g0)}`);
      if (g0.wide > 0) fails.push(`${w}px Points: the Astrea page ${g0.wide} px wider than the window`);
      // The enlarged photo: blind (number and credit, no taxon), ‹ › through the 7.
      await p.click('[data-ptz="1"]');
      const lb = await p.evaluate(() => {
        const c = () => (document.querySelector('#lightbox .lb-cap') || {}).textContent || '';
        const a = c();
        document.querySelector('#lightbox [data-d="1"]').click();
        const b = c();
        document.querySelector('#lightbox [data-x]').click();
        return {a, b, shut: document.getElementById('lightbox').hidden};
      });
      if (!/^2 · .*Albert Kang/.test(lb.a) || /Favites|colemani/.test(lb.a) || !/^3 · /.test(lb.b) || !lb.shut)
        fails.push(`${w}px Points: the enlarged photo ${JSON.stringify(lb)}`);
      if (once) {
        const st = () => p.evaluate(() => JSON.parse(JSON.stringify((DRAFT.points || {})['astrea-reefcloud'] || null)));
        const saved0 = await p.evaluate(() => JSON.stringify(SAVED.points || null));
        // Stand-by: down below the open points, still listed.
        await p.click('[data-pts="wait"]');
        await settle();
        const s1 = await st();
        let g = await pg();
        if (!s1 || s1.s !== 'wait' || g.acts.join() !== 'Resolved,Stand-by*,Dismiss,Reopen')
          fails.push(`${w}px Points: Stand-by ${JSON.stringify({s1, acts: g.acts})}`);
        await go('inbox/todo/points');
        let l = await pl();
        if (
          l.open[0] === 'astrea-reefcloud' ||
          l.open.includes('astrea-reefcloud') ||
          l.wait.join() !== 'astrea-reefcloud' ||
          l.head !== l0.open.length - 1
        )
          fails.push(`${w}px Points: Stand-by did not move it below the open points ${JSON.stringify({...l, open: l.open.slice(0, 3)})}`);
        await p.click('#undo');
        await settle();
        l = await pl();
        if (l.open[0] !== 'astrea-reefcloud' || l.wait.length || (await st()))
          fails.push(`${w}px Points: Undo did not bring it back first ${JSON.stringify({...l, open: l.open.slice(0, 3)})}`);
        // A note and an answer reach the draft; Resolved folds it at the bottom; Reopen brings it back to the open ones.
        await go('inbox/todo/points/astrea-reefcloud');
        await p.fill('.adm-ptph [data-pta]', 'Astrea');
        await p.fill('[data-ptn]', 'Asked at the morning briefing');
        await p.click('[data-pts="done"]');
        await settle();
        const s2 = await st();
        if (!s2 || s2.s !== 'done' || s2.n !== 'Asked at the morning briefing' || s2.a['astrea-wide-502260981'] !== 'Astrea')
          fails.push(`${w}px Points: note, answer and Resolved in the draft ${JSON.stringify(s2)}`);
        g = await pg();
        await go('inbox/todo/points');
        l = await pl();
        if (l.open.includes('astrea-reefcloud') || l.done.join() !== 'astrea-reefcloud' || (await p.$('[data-ptfold="done"][open]')))
          fails.push(`${w}px Points: Resolved is not folded at the bottom ${JSON.stringify({...l, open: l.open.slice(0, 3)})}`);
        const out = await p.evaluate(() => ((output().points || {})['astrea-reefcloud'] || {}).s);
        if (out !== 'done') fails.push(`${w}px Points: the resolved point is not in the curation to publish (${out})`);
        await go('inbox/todo/points/astrea-reefcloud');
        const vals = await p.evaluate(() => [document.querySelector('[data-pta]').value, document.querySelector('[data-ptn]').value]);
        if (vals.join('|') !== 'Astrea|Asked at the morning briefing')
          fails.push(`${w}px Points: the page does not show the note and answer ${vals}`);
        await p.click('[data-pts="open"]');
        await settle();
        const s3 = await st();
        if (!s3 || s3.s || s3.n !== 'Asked at the morning briefing') fails.push(`${w}px Points: Reopen ${JSON.stringify(s3)}`);
        // Back to how it was, one Undo step at a time (Reopen, Resolved, the note and answer).
        for (let i = 0; i < 6 && (await st()); i++) {
          await p.click('#undo');
          await settle();
        }
        if ((await st()) || (await p.evaluate(() => JSON.stringify(SAVED.points || null))) !== saved0)
          fails.push(`${w}px Points: Undo did not bring the point back to how it was, or something was published`);
        // An edit still waiting for its 0.8 s reaches the draft when the page is hidden or left (Codex review #571: a reload
        // or a phone sending the browser to the background right after typing lost it).
        await go('inbox/todo/points/astrea-reefcloud');
        for (const ev of ['pagehide', 'visibilitychange']) {
          const got = await p.evaluate(ev => {
            const t = document.querySelector('[data-ptn]');
            t.value = 'typed then left ' + ev;
            t.dispatchEvent(new Event('input', {bubbles: true}));
            if (ev === 'visibilitychange') {
              Object.defineProperty(document, 'visibilityState', {value: 'hidden', configurable: true});
              document.dispatchEvent(new Event('visibilitychange'));
              delete document.visibilityState;
            } else window.dispatchEvent(new Event('pagehide'));
            return ((DRAFT.points || {})['astrea-reefcloud'] || {}).n || '';
          }, ev);
          if (got !== 'typed then left ' + ev) fails.push(`${w}px Points: a note typed just before ${ev} is not in the draft ("${got}")`);
        }
        for (let i = 0; i < 4 && (await st()); i++) {
          await p.click('#undo');
          await settle();
        }
        // A point that does not exist says so.
        await go('inbox/todo/points/no-such-point');
        if (!/No point no-such-point/.test(await text())) fails.push(`${w}px Points: an unknown point`);
      }
      // Each side lists its own points (fish admin at parity; data/points.json subj, the Corals | Fish switch): the corals' none of
      // the fish ones, the fish side its own with their open count, a point's page and its way back under its prefix.
      {
        const want = await p.evaluate(() => {
          const L = (PTS ? PTS.points : []).filter(x => x.subj === 'fish' && ptStatus(DRAFT.points, x.id) === 'open');
          return {ids: L.map(x => x.id), fish: (PTS ? PTS.points : []).filter(x => x.subj === 'fish').map(x => x.id)};
        });
        await go('inbox/todo/points');
        const cl = await pl();
        if (cl.open.some(id => want.fish.includes(id)))
          fails.push(`${w}px Points: a fish point on the corals' side ${JSON.stringify(cl.open)}`);
        await go('fish/inbox/todo/points');
        const fl = await pl(),
          hrefs = await p.evaluate(() => [...document.querySelectorAll('#view [data-pt]')].map(a => a.getAttribute('href')));
        if (
          !want.ids.length ||
          fl.open.join() !== want.ids.join() ||
          fl.count !== `Points ${want.ids.length}` ||
          hrefs.some(h => !h.startsWith('#fish/inbox/todo/points/')) ||
          fl.wide > 0
        )
          fails.push(`${w}px Points, fish: the list ${JSON.stringify({fl, want, hrefs: hrefs.slice(0, 2)})}`);
        if (want.ids.length) {
          await p.click(`[data-pt="${want.ids[0]}"]`);
          await settle();
          const fp = await p.evaluate(() => ({
            hash: location.hash,
            s: ASUBJ.id,
            q: !!document.querySelector('.adm-ptq'),
            back: (document.querySelector('.adm-ptbar .adm-link') || {getAttribute: () => ''}).getAttribute('href'),
            view: (document.querySelector('#subnav .adm-views [aria-pressed="true"]') || {}).dataset?.view || ''
          }));
          if (
            fp.hash !== '#fish/inbox/todo/points/' + want.ids[0] ||
            fp.s !== 'fish' ||
            !fp.q ||
            fp.back !== '#fish/inbox/todo/points' ||
            fp.view !== 'inbox/todo/points'
          )
            fails.push(`${w}px Points, fish: a point's page ${JSON.stringify(fp)}`);
        }
      }
    }
    // To do › Reviews (REE-252, REE-357; docs/spec/reviews.md): the sets of data/reviews/ listed, the items waiting counted on
    // the view only (never the Inbox's, R4); a set's page shows one item, its decision first, then its lines, the bar on the
    // first screen, with no sideways scroll at either width. Once: a Disagree on an ease decision asks a grade, and the grade
    // becomes the photo's ease in its subject's part (R5); an Agree takes it off and Undo puts it back; Agree with all answers
    // the blank lines and opens the next item; a Disagree on In play sets the photo aside; output() carries the answers.
    // Nothing published, nothing sent.
    {
      await go('inbox/todo/reviews');
      const rl = await p.evaluate(() => ({
        rows: [...document.querySelectorAll('.adm-rvrow')].map(a => a.dataset.rv),
        count: ((document.querySelector('#subnav .adm-views [data-view="inbox/todo/reviews"]') || {}).textContent || '').trim(),
        inbox: ((document.querySelector('#modes [data-mode="inbox"]') || {}).textContent || '').trim(),
        all: ((document.querySelector('#subnav .adm-views [data-view="inbox/todo/all"]') || {}).textContent || '').replace(/\D/g, ''),
        open: typeof rvOpen === 'function' ? rvOpen() : -1,
        wide: document.documentElement.scrollWidth - innerWidth,
        cut: [...document.querySelectorAll('#subnav .adm-views a')].filter(a => a.scrollWidth > a.clientWidth + 1).map(a => a.textContent)
      }));
      if (
        rl.rows.join() !== 'what-makes-a-5,gold-set-2' ||
        rl.open !== 2 ||
        rl.count !== 'Reviews 2' ||
        rl.inbox.replace(/\s*⚠$/, '') !== (rl.all ? `Inbox (${rl.all})` : 'Inbox')
      )
        fails.push(`${w}px Reviews: the list ${JSON.stringify(rl)}`);
      // The demo starts with no review answers whatever the live curation.json holds (Pierre's real ones: admin-demo.js demoCur).
      const rv0 = await p.evaluate(() => JSON.stringify((DRAFT || {}).review || {}) + JSON.stringify((SAVED || {}).review || {}));
      if (rv0 !== '{}{}') fails.push(`${w}px Reviews: the demo did not start from empty answers ${rv0.slice(0, 120)}`);
      if (rl.cut.length) fails.push(`${w}px Reviews: To do's views cut ${JSON.stringify(rl.cut)}`);
      if (rl.wide > 0) fails.push(`${w}px Reviews: list ${rl.wide} px wider than the window`);
      await p.click('[data-rv="what-makes-a-5"]');
      await settle();
      const rv = () =>
        p.evaluate(() => {
          const nav = document.querySelector('.adm-rvnav'),
            r = nav ? nav.getBoundingClientRect() : {top: 1e9, bottom: 1e9};
          return {
            hash: location.hash,
            subj: (document.querySelector('#subj [aria-pressed="true"]') || {}).dataset?.subj || '',
            item: (document.querySelector('[data-rvset]') || {}).dataset?.item || '',
            dec: ((document.querySelector('.adm-rvdec .adm-rvlt') || {}).textContent || '').trim(),
            lines: document.querySelectorAll('.adm-rvline:not(.adm-rvdec)').length,
            grade: document.querySelectorAll('.adm-rvgrade button').length,
            img: !!document.querySelector('.adm-rvph img'),
            bar: r.top < innerHeight && r.bottom <= innerHeight + 1,
            view: (document.querySelector('#subnav .adm-views [aria-pressed="true"]') || {}).dataset?.view || '',
            wide: document.documentElement.scrollWidth - innerWidth
          };
        });
      const r0 = await rv();
      // An item's page is under the item's own subject (its prefix and the switch), whichever subject the set was opened
      // from: the list above was the corals', and a set holds every subject's items (Pierre, 2026-12-03: a sea slug under
      // Corals). The subject is read from the item (rule S1).
      const own0 = await p.evaluate(() => {
        const S = SUBJECTS.find(s => s.id === RVS.sets['what-makes-a-5'].items[0].subject);
        return {id: S.id, hash: '#' + S.hash + 'inbox/todo/reviews/what-makes-a-5?item=1'};
      });
      if (r0.subj !== own0.id) fails.push(`${w}px Reviews: item 1's subject is not the one on the switch ${JSON.stringify({r0, own0})}`);
      if (
        r0.hash !== own0.hash ||
        r0.item !== '1' ||
        !/^Ease [45]/.test(r0.dec) ||
        r0.lines !== 9 ||
        r0.grade ||
        !r0.img ||
        !r0.bar ||
        r0.view !== 'inbox/todo/reviews'
      )
        fails.push(`${w}px Reviews: What makes a 5, item 1 ${JSON.stringify(r0)}`);
      if (r0.wide > 0) fails.push(`${w}px Reviews: a set's page ${r0.wide} px wider than the window`);
      // An item of another subject, opened from the corals' Inbox (a coral address), lands on its own subject's address with
      // that subject on the switch; stepping to the next item of another subject switches with it; the set's list stays
      // reachable from there (every subject's To do › Reviews).
      {
        const x = await p.evaluate(() => {
          const L = RVS.sets['what-makes-a-5'].items,
            o = L.find(it => it.subject !== L[0].subject),
            S = o && SUBJECTS.find(s => s.id === o.subject);
          return o
            ? {
                item: o.id,
                id: S.id,
                hash: '#' + S.hash + 'inbox/todo/reviews/what-makes-a-5?item=' + o.id,
                step:
                  L[1].subject !== L[0].subject &&
                  '#' + SUBJECTS.find(s => s.id === L[1].subject).hash + 'inbox/todo/reviews/what-makes-a-5?item=2'
              }
            : null;
        });
        if (!x) fails.push(`${w}px Reviews: What makes a 5 holds one subject only, the cross-subject check has nothing to open`);
        else {
          await go('inbox/todo/reviews');
          await p.evaluate(h => (location.hash = h), `#coral/inbox/todo/reviews/what-makes-a-5?item=${x.item}`);
          await settle();
          const r1 = await rv();
          if (r1.subj !== x.id || r1.hash !== x.hash || r1.item !== x.item || r1.view !== 'inbox/todo/reviews')
            fails.push(`${w}px Reviews: an item of another subject opened from the corals' Inbox ${JSON.stringify({r1, x})}`);
          await go('inbox/todo/reviews/what-makes-a-5?item=1');
          if (x.step) {
            await p.click('[data-rvgo="1"]');
            await settle();
            const r2 = await rv();
            if (r2.item !== '2' || r2.subj === r0.subj || r2.hash !== x.step)
              fails.push(`${w}px Reviews: stepping to an item of another subject kept the subject ${JSON.stringify({r2, r0})}`);
            await go('inbox/todo/reviews/what-makes-a-5?item=1');
          }
          const back = await rv();
          if (back.subj !== r0.subj || back.item !== '1') fails.push(`${w}px Reviews: back on item 1 ${JSON.stringify({back, r0})}`);
        }
      }
      if (once) {
        const st = () =>
          p.evaluate(() => {
            const it = RVS.sets['what-makes-a-5'].items[0],
              S = SUBJECTS.find(s => s.id === it.subject);
            return {
              a: ((DRAFT.review || {})['what-makes-a-5'] || {})['1'] || null,
              ease: (curPart(DRAFT, S).ease || {})[it.f] ?? null,
              shown: it.shown
            };
          });
        await p.click('.adm-rvdec [data-ok="0"]');
        let s = await st();
        const g = s.shown === 5 ? 3 : 2;
        if (!s.a || s.a.l.decision[0] !== 0 || s.ease !== null || (await rv()).grade !== 5)
          fails.push(`${w}px Reviews: a Disagree on the ease asks a grade, corrects nothing yet ${JSON.stringify(s)}`);
        await p.click(`.adm-rvgrade [data-rvg="${g}"]`);
        s = await st();
        if (s.a.g !== g || s.ease !== g) fails.push(`${w}px Reviews: the grade did not become the photo's ease ${JSON.stringify(s)}`);
        await p.click('.adm-rvdec [data-ok="1"]');
        s = await st();
        // An Agree after a Disagree records the answer only: the correction stays (it is withdrawn with Undo; W27 cut).
        if (s.a.l.decision[0] !== 1 || s.a.g !== undefined || s.ease !== g)
          fails.push(`${w}px Reviews: an Agree after a correction touched the curation ${JSON.stringify(s)}`);
        await p.click('#undo');
        await settle();
        s = await st();
        if (s.ease !== g) fails.push(`${w}px Reviews: Undo did not bring the correction back ${JSON.stringify(s)}`);
        await p.click('#undo');
        await settle();
        await p.click('#undo');
        await settle();
        s = await st();
        if (s.a || s.ease !== null) fails.push(`${w}px Reviews: three Undos did not clear the answer ${JSON.stringify(s)}`);
        // The words are typed with real keys, not set by a script: the "Why (a word)" a Disagree opens and the Note take every
        // letter, and Enter leaves the field and writes it (REE-357: an onkeydown that returned false cancelled each key).
        await p.click('.adm-rvline:not(.adm-rvdec) [data-ok="0"]');
        const wf = p.locator('.adm-rvline:not(.adm-rvdec) [data-rvw]').first(),
          nf = p.locator('[data-rvw=""]');
        await wf.click();
        await p.keyboard.type('sharp edge');
        const wv = await wf.inputValue();
        await p.keyboard.press('Enter');
        await nf.click();
        await p.keyboard.type('de profil');
        const nv = await nf.inputValue();
        await p.keyboard.press('Enter');
        const ww = await p.evaluate(() => (((DRAFT.review || {})['what-makes-a-5'] || {})['1'] || {}).w || {});
        if (wv !== 'sharp edge' || nv !== 'de profil' || Object.values(ww).sort().join('|') !== 'de profil|sharp edge')
          fails.push(`${w}px Reviews: words typed with the keys did not reach the fields or the draft ${JSON.stringify({wv, nv, ww})}`);
        for (let n = 0; n < 3; n++) {
          await p.click('#undo');
          await settle();
        }
        s = await st();
        if (s.a) fails.push(`${w}px Reviews: Undo did not clear the words ${JSON.stringify(s)}`);
        // An ease the auto-sort wrote (its log code lists e): Undo after the correction gives back its value and its log
        // code, so the newer judged ease still reads through (the safety net, rule A2; Codex, #1659).
        const lg = () =>
          p.evaluate(() => {
            const it = RVS.sets['what-makes-a-5'].items[0],
              P = curPart(
                DRAFT,
                SUBJECTS.find(s => s.id === it.subject)
              );
            return {ease: (P.ease || {})[it.f] ?? null, code: ((P.auto || {})['2026-11-29'] || {})[it.f] || null};
          });
        await p.evaluate(() => {
          const it = RVS.sets['what-makes-a-5'].items[0];
          partEdit(
            DRAFT,
            SUBJECTS.find(s => s.id === it.subject),
            P => ({
              ...P,
              ease: {...(P.ease || {}), [it.f]: 3},
              auto: {...(P.auto || {}), '2026-11-29': {...((P.auto || {})['2026-11-29'] || {}), [it.f]: 'ate'}}
            })
          );
          saveDraft();
          render();
        });
        await settle();
        await p.click('.adm-rvdec [data-ok="0"]');
        await p.click('.adm-rvgrade [data-rvg="2"]');
        const l1 = await lg();
        await p.click('#undo');
        await settle();
        const l2 = await lg();
        if (l1.ease !== 2 || l1.code !== 'at' || l2.ease !== 3 || l2.code !== 'ate')
          fails.push(`${w}px Reviews: Undo did not give back the auto-sort's ease and log code ${JSON.stringify({l1, l2})}`);
        for (let k = 0; k < 2; k++) {
          await p.click('#undo');
          await settle();
        }
        if ((await p.evaluate(() => JSON.stringify(DRAFT.review || null))) !== 'null')
          fails.push(`${w}px Reviews: three Undos did not clear the ease answers`);
        // Agree with all: every line, marked as such, then the next item on screen.
        await p.click('[data-rvall]');
        await settle();
        s = await st();
        const r1 = await rv();
        if (!s.a || Object.keys(s.a.l).length !== 10 || Object.values(s.a.l).some(x => x[0] !== 1 || x[2] !== 'all') || r1.item !== '2')
          fails.push(`${w}px Reviews: Agree with all ${JSON.stringify({a: s.a, item: r1.item})}`);
        // Gold set 2: a Disagree on In play sets the photo aside (as ✕ Reject), in the same step.
        await go('inbox/todo/reviews/gold-set-2?item=1');
        const gs = () =>
          p.evaluate(() => {
            const it = RVS.sets['gold-set-2'].items[0],
              P = curPart(
                DRAFT,
                SUBJECTS.find(s => s.id === it.subject)
              );
            return {shown: it.shown, seen: (P.seen || {})[it.f] || null, add: (P.add || {})[it.f] || null};
          });
        const q0 = await gs();
        if (q0.shown !== 'in' || q0.seen) fails.push(`${w}px Reviews: gold set 2 item 1 ${JSON.stringify(q0)}`);
        await p.click('.adm-rvdec [data-ok="0"]');
        const q1 = await gs();
        if (q1.seen !== 1 || q1.add || !/→ Out/.test(await text()))
          fails.push(`${w}px Reviews: a Disagree on In play did not set it aside ${JSON.stringify(q1)}`);
        const out = await p.evaluate(() => output().review || {});
        if (!out['gold-set-2'] || !out['gold-set-2']['1'] || out['gold-set-2']['1'].g !== 'out' || !out['what-makes-a-5'])
          fails.push(`${w}px Reviews: output() ${JSON.stringify(out).slice(0, 300)}`);
        await p.click('#undo');
        await settle();
        await p.click('#undo');
        await settle();
        if ((await p.evaluate(() => JSON.stringify(DRAFT.review || null))) !== 'null')
          fails.push(`${w}px Reviews: Undo left review answers in the draft`);
        // Undo after a correction gives back what it displaced (Codex, #1659): an add he had made comes back; an Agree
        // afterwards would not (W27 cut: the page does not reverse a correction).
        const sid = await p.evaluate(() => {
          const it = RVS.sets['gold-set-2'].items[0];
          partEdit(
            DRAFT,
            SUBJECTS.find(s => s.id === it.subject),
            P => ({...P, add: {...(P.add || {}), [it.f]: it.sid}})
          );
          saveDraft();
          render();
          return it.sid;
        });
        await settle();
        await p.click('.adm-rvdec [data-ok="0"]');
        const q2 = await gs();
        await p.click('.adm-rvdec [data-ok="1"]');
        const q2a = await gs();
        await p.click('#undo');
        await settle();
        await p.click('#undo');
        await settle();
        const q3 = await gs();
        if (q2.seen !== 1 || q2.add || q2a.seen !== 1 || q2a.add || q3.seen || q3.add !== sid)
          fails.push(`${w}px Reviews: Undo did not give back the add the correction displaced ${JSON.stringify({q2, q2a, q3})}`);
        // An Out put in play whose count keeps it out (another species one could take for it, rule P3): his count is
        // asked before "→ In play" shows, and his pick goes to his tags with the add (Codex, #1659).
        const outIt = await p.evaluate(() => {
          const it = RVS.sets['gold-set-2'].items.find(x => x.shown === 'out'),
            S = SUBJECTS.find(s => s.id === it.subject);
          partEdit(DRAFT, S, P => ({...P, tags: {...(P.tags || {}), [it.f]: 'p1g0slk'}}));
          saveDraft();
          return it.id;
        });
        await go(`inbox/todo/reviews/gold-set-2?item=${outIt}`);
        await p.click('.adm-rvdec [data-ok="0"]');
        const held = await p.evaluate(() => ({
          btns: [...document.querySelectorAll('[data-rvc]')].map(b => b.dataset.rvc).join(),
          txt: (document.querySelector('.adm-rvfix') || {}).textContent || ''
        }));
        if (held.btns !== '1,s,o' || !/once its count allows/.test(held.txt))
          fails.push(`${w}px Reviews: a held add did not ask the count ${JSON.stringify(held)}`);
        await p.click('[data-rvc="o"]');
        const q4 = await p.evaluate(id => {
          const it = RVS.sets['gold-set-2'].items.find(x => x.id === id),
            P = curPart(
              DRAFT,
              SUBJECTS.find(s => s.id === it.subject)
            );
          return {
            tag: (P.tags || {})[it.f],
            add: (P.add || {})[it.f] === it.sid,
            txt: (document.querySelector('.adm-rvfix') || {}).textContent || '',
            btns: document.querySelectorAll('[data-rvc]').length
          };
        }, outIt);
        if (q4.tag !== 'p1g0slo' || !q4.add || q4.btns || !/→ In play$/.test(q4.txt.trim()))
          fails.push(`${w}px Reviews: the count picked did not free the add ${JSON.stringify(q4)}`);
        // Words typed and not yet left reach the draft before the page changes (Codex, #1659).
        await p.fill('[data-rvw=""]', 'de profil');
        await p.evaluate(() => (location.hash = '#coral/inbox/todo/reviews/gold-set-2?item=2'));
        await settle();
        const wd = await p.evaluate(id => ((((DRAFT.review || {})['gold-set-2'] || {})[id] || {}).w || {})[''] || '', outIt);
        if (wd !== 'de profil') fails.push(`${w}px Reviews: words typed were lost on leaving the item ("${wd}")`);
        // The last item waiting, answered with Agree with all, is drawn again with its answers and the count (Codex, #1659).
        const last = await p.evaluate(() => {
          const J = RVS.sets['gold-set-2'];
          let R = DRAFT.review || {};
          J.items.slice(1).forEach(it => (R = revPut(R, J.id, it.id, revAll(revOf(R, J.id, it.id), it, 'x'))));
          DRAFT.review = revPut(R, J.id, J.items[0].id, {});
          saveDraft();
          return rvOpen();
        });
        await go('inbox/todo/reviews/gold-set-2?item=1');
        await p.click('[data-rvall]');
        await settle();
        const fin = await p.evaluate(() => ({
          open: rvOpen(),
          agreed: !!document.querySelector('.adm-rvdec [data-ok="1"][aria-pressed="true"]'),
          count: ((document.querySelector('#subnav .adm-views [data-view="inbox/todo/reviews"]') || {}).textContent || '').trim()
        }));
        if (fin.open !== last - 1 || !fin.agreed || fin.count !== (fin.open ? `Reviews ${fin.open}` : 'Reviews'))
          fails.push(`${w}px Reviews: the last item answered was not drawn again ${JSON.stringify({last, ...fin})}`);
      }
    }
    // To do › Photo checks (REE-194; docs/spec/photo-checks.md): the rows of data/photo-checks.json in their groups, each with
    // its photo and one choice (at least 44 px high), the count on the view only (the proposals not done), no sideways scroll at
    // either width. Once: Apply puts every row not on Keep into the draft in ONE Undo step (a coral's Remove, a fish's Remove
    // and Not this), a row set to Keep stays out and one set to Exclude goes in, the rows read Removed / Moved, the count
    // falls to nothing and one Undo gives the draft back exactly. Nothing published, nothing sent. The rows start open
    // whatever Pierre has published since (checkClear takes the done state of these photos out of the demo's draft), so
    // publishing the screen's own work never fails a later run (Codex, #1692).
    {
      await p.evaluate(async () => {
        await chkLoad();
        chkSets().forEach(S => S.groups.flatMap(G => G.items).forEach(it => partEdit(DRAFT, chkSubj(it), P => checkClear(P, [it]))));
        saveDraft();
      });
      await go('inbox/todo/photo-checks');
      const view = () =>
        p.evaluate(() => ({
          rows: document.querySelectorAll('.adm-chkrow').length,
          groups: [...document.querySelectorAll('.adm-chk .adm-row h3')].map(h => h.childNodes[0].textContent.trim()).join('|'),
          apply: ((document.querySelector('[data-chkall]') || {}).textContent || '').trim(),
          count: ((document.querySelector('#subnav .adm-views [data-view="inbox/todo/photo-checks"]') || {}).textContent || '').trim(),
          open: typeof chkOpen === 'function' ? chkOpen() : -1,
          noimg: [...document.querySelectorAll('.adm-chkrow img')].filter(i => !i.getAttribute('src')).length,
          small: [...document.querySelectorAll('.adm-chkseg button')].filter(b => b.getBoundingClientRect().height < 43).length,
          done: [...document.querySelectorAll('.adm-chkrow.done')]
            .map(r => r.dataset.f.slice(0, 12) + r.querySelector('.adm-src').textContent)
            .join(),
          wide: document.documentElement.scrollWidth - innerWidth,
          cut: [...document.querySelectorAll('#subnav .adm-views a')].filter(a => a.scrollWidth > a.clientWidth + 1).map(a => a.textContent)
        }));
      const c0 = await view();
      if (
        c0.rows !== 22 ||
        c0.groups !== 'No longer meets its rule|Now another species|Dipsastraea on one identifier|Photos other players also miss' ||
        c0.apply !== 'Apply 10' ||
        c0.count !== 'Photo checks 10' ||
        c0.open !== 10 ||
        c0.noimg ||
        c0.small
      )
        fails.push(`${w}px Photo checks: the page ${JSON.stringify(c0)}`);
      if (c0.cut.length) fails.push(`${w}px Photo checks: To do's views cut ${JSON.stringify(c0.cut)}`);
      if (c0.wide > 0) fails.push(`${w}px Photo checks: the page ${c0.wide} px wider than the window`);
      await shot(`photo-checks-${w}`, '.adm-chk');
      if (once) {
        const st = () =>
          p.evaluate(() => {
            const F = DRAFT.fish || {};
            return {
              fx: Object.keys(F.exclude || {}).filter(f => /^fish-s(441|195|209|327|509|253)-/.test(f)).length,
              fo: Object.entries(F.out || {})
                .filter(([f]) => /^fish-s(074|327)-/.test(f))
                .map(([f, to]) => f.split('-')[1] + '>' + to)
                .sort()
                .join(),
              cx: ['diploastrea-cand-752650717', 'astrea-medium-550371649', 'fish-s441-cand-621189474']
                .map(f => !!(DRAFT.exclude || {})[f])
                .join(),
              fk: !!(F.exclude || {})['fish-s441-cand-621189474'],
              open: chkOpen(),
              hist: HIST.length
            };
          });
        const before = await p.evaluate(() => JSON.stringify(DRAFT)),
          s0 = await st();
        // Keep on a fish proposal, Exclude on a look: the plan follows the choices (10 - 1 + 1)
        await p.click('[data-f="fish-s441-cand-621189474"] [data-chkc="keep"]');
        await p.click('[data-f="astrea-medium-550371649"] [data-chkc="exclude"]');
        const c1 = await view();
        if (c1.apply !== 'Apply 10' || c1.small)
          fails.push(`${w}px Photo checks: the choices did not change the plan ${JSON.stringify(c1)}`);
        await p.click('[data-chkall]'); // the page's dialog handler accepts
        await settle();
        const s1 = await st(),
          c2 = await view();
        if (
          s1.fx !== 5 ||
          s1.fo !== 's074>s073,s074>s073,s327>s326' ||
          s1.cx !== 'true,true,false' ||
          s1.fk ||
          s1.open !== 1 ||
          s1.hist !== s0.hist + 1
        )
          fails.push(`${w}px Photo checks: Apply wrote ${JSON.stringify(s1)} (before ${JSON.stringify(s0)})`);
        if (
          c2.apply !== 'Apply 0' ||
          c2.count !== 'Photo checks 1' ||
          !/Removed/.test(c2.done) ||
          !/Moved to Amphiprion frenatus/.test(c2.done)
        )
          fails.push(`${w}px Photo checks: after Apply ${JSON.stringify(c2)}`);
        await shot('photo-checks-applied', '.adm-chk');
        await p.click('#undo');
        await settle();
        const after = await p.evaluate(() => JSON.stringify(DRAFT));
        if (after !== before) fails.push(`${w}px Photo checks: one Undo did not give the draft back exactly`);
      }
    }
    // The players' part (SMOKE_ONLY=players; CI runs it with the actions and seal parts in the admin 1280 "rest" job): Players ›
    // List, a long name, merge and delete, the journeys, To do's errors and reports. A function, run here in a whole run,
    // or alone right after the page opens (above).
    async function playersPart() {
      // Users: the made-up players, one opened, a merge and a delete.
      await go('players/list');
      let t = await text();
      if (!/Ana Demo/.test(t) || !/mara demo2/.test(t)) fails.push(`${w}px Users: demo players missing`);
      if (once) {
        // Once: an anonymous id's Journey.
        // Each anonymous id opens its own Journey (#players/list/anon/<id>, so a name starting with @ keeps its own; Codex review #375).
        const anon = await p.$eval('a[href^="#coral/players/list/anon/"]', a => a.getAttribute('href')).catch(() => null);
        if (!anon) fails.push(`${w}px Users: no Journey link on the anonymous ids`);
        else {
          await go(anon.slice(1));
          if (!/Not signed in ·[\s\S]*not saved \(not signed in\)/.test(await text()))
            fails.push(`${w}px ${anon}: anonymous Journey missing`);
          await go('players/list');
        }
      }
      // Who played last (Pierre, 2026-11-03): Last is the second column, to the minute, and the default sort, most recent
      // first by the exact time of the last answer; Carla (the demo's player now) first, with the "now" pill.
      const lastCol = () =>
        p.$$eval('.adm-urow', L =>
          L.map(tr => ({
            name: tr.querySelector('td b').textContent,
            t: Number((tr.querySelector('td:nth-child(2) [data-t]') || {dataset: {t: 0}}).dataset.t),
            now: !!tr.querySelector('td:nth-child(2) .adm-ago.now'),
            txt: tr.querySelector('td:nth-child(2)').textContent.trim()
          }))
        );
      const checkLast = async how => {
        const L = await lastCol();
        if (!L.length || L[0].name !== 'Carla Demo' || !L[0].now || L[0].txt !== 'now')
          fails.push(`${w}px Players (${how}): Carla not first and "now" (${JSON.stringify(L[0])})`);
        if (L.some((x, i) => i && x.t > L[i - 1].t))
          fails.push(`${w}px Players (${how}): not most recent first ${L.map(x => x.txt).join(', ')}`);
        if (L.filter(x => x.now).length !== 1)
          fails.push(`${w}px Players (${how}): ${L.filter(x => x.now).length} players "now", expected 1`);
        // 24 h times, "yest." on phones (Pierre, 2026-11-03: a narrower Last column).
        const yest = w < 600 ? /^yest\. \d\d:\d\d$/ : /^yesterday \d\d:\d\d$/;
        // A last activity that is a visit (REE-237) reads the same time, then "visit".
        const tx = x => x.txt.replace(/ visit$/, '');
        if (!L.slice(1).every(x => /min ago|h ago|^\d+ \w+$|^\w+ \d+$/.test(tx(x)) || yest.test(tx(x))) || L.some(x => /AM|PM/.test(x.txt)))
          fails.push(`${w}px Players (${how}): Last texts ${L.map(x => x.txt).join(', ')}`);
      };
      await checkLast('default sort');
      // Use of the app outside the quiz counts as activity (REE-237; Pierre, 2026-11-23 16:33 Manila: «Définitivement»): Mio Demo,
      // signed in, never answered, only reads the Key (admin-demo.js, 3 visits, the last a day ago): his Last is that visit,
      // marked, with no "now" pill; Active 7 d counts him with the others; his bar names the Key; his Journey lists the pages.
      {
        const kai = await p
          .$eval('.adm-urow[data-uopen="Mio Demo"]', tr => ({
            txt: tr.cells[1].textContent.trim(),
            t: Number((tr.cells[1].querySelector('[data-t]') || {dataset: {}}).dataset.t || 0),
            now: !!tr.cells[1].querySelector('.adm-ago.now'),
            answers: tr.cells[4].textContent.trim()
          }))
          .catch(() => null);
        if (!kai || !/ visit$/.test(kai.txt) || kai.now || !kai.t || Date.now() - kai.t > 7 * 864e5 || kai.answers !== '–')
          fails.push(`${w}px Players: Mio Demo (never answered, visits) is not active by his visit (${JSON.stringify(kai)})`);
        const act = await p.evaluate(() => ({
          kpi: Number(
            [...document.querySelectorAll('.adm-kpis > div')]
              .find(d => d.querySelector('span').textContent === 'Active 7 d')
              .querySelector('b').textContent
          ),
          rows: [...document.querySelectorAll('.adm-urow')].filter(tr => {
            const s = tr.cells[1].querySelector('[data-t]');
            return s && Date.now() - Number(s.dataset.t) < 7 * 864e5;
          }).length
        }));
        if (act.kpi !== act.rows) fails.push(`${w}px Players: Active 7 d ${act.kpi}, the rows active in 7 days ${act.rows}`);
        await p.click('.adm-urow[data-uopen="Mio Demo"]');
        await settle();
        const bar = await p.$eval('.adm-udet', d => d.innerText).catch(() => '');
        if (!/App: 3 visits · \d+ min on screen · Identify › Key \d+ min/.test(bar))
          fails.push(`${w}px Players: Mio Demo's bar does not name the Key (${JSON.stringify(bar)})`);
        await p.click('.adm-urow[data-uopen="Mio Demo"]');
        await settle();
        await go('players/list/journey/Mio Demo');
        const kj = await text();
        if (!/No answers yet\./.test(kj) || !/3\s*Visits/i.test(kj) || !/Pages opened[\s\S]*Identify › Key/i.test(kj) || /Loading/.test(kj))
          fails.push(`${w}px Journey: Mio Demo's visits not shown (${JSON.stringify(kj.slice(0, 300))})`);
        if (await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth))
          fails.push(`${w}px Journey: Mio Demo wider than the screen`);
        await go('players/list');
      }
      // Change the starting answer (sheet v99, Pierre 2026-11-08, Q228; admin.js startBlock): Carla's bar shows her corals
      // answer and its history, Change… lists the answers, one picked asks Change / Cancel in the page (no browser dialog),
      // Change sends it and says so; the new answer and its history line show, and nothing is wider than the screen while
      // the answers are listed.
      {
        const q = await p.context().newPage();
        q.on('pageerror', e => fails.push(`${w}px Starting answer page error: ${e.message}`));
        q.on('dialog', d => (fails.push(`${w}px Starting answer: a browser dialog (${d.message()})`), d.dismiss()));
        const open = async v => {
          await q.goto(base + `admin.html?demo&v=${v}#players/list`);
          await q.waitForFunction(() => window.DEMO_PENDING === 0 && document.querySelector('.adm-urow'), null, {timeout: 20000});
          await q.click('[data-uopen="Carla Demo"]');
          await q.waitForSelector('.adm-ustart-s', {timeout: 10000});
        };
        const bar = () => q.$eval('.adm-ustart', x => x.innerText.replace(/\s+/g, ' ')),
          wide = () => q.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        try {
          await open(99);
          const b0 = await bar();
          if (!/Corals starting answer: I know corals well/.test(b0) || !/I had the IMR coral course · in the welcome tour/.test(b0))
            fails.push(`${w}px Starting answer: bar ${JSON.stringify(b0)}`);
          await q.click('[data-ustart]');
          const opts = await q.$$eval('[data-ustart-c]', L => L.map(b => [b.dataset.ustartC, b.disabled]));
          if (
            JSON.stringify(opts) !==
            JSON.stringify([
              ['new', false],
              ['imr', false],
              ['know', true]
            ])
          )
            fails.push(`${w}px Starting answer: the answers listed ${JSON.stringify(opts)}`);
          if (await wide()) fails.push(`${w}px Starting answer: wider than the screen with the answers listed`);
          await q.click('[data-ustart-c="imr"]');
          if (!/Change to “I had the IMR coral course”\?/.test(await bar())) fails.push(`${w}px Starting answer: no confirm step`);
          await q.click('[data-ustart-ok]');
          await q.waitForFunction(() => /Changed to/.test(document.querySelector('.adm-ustart').innerText), null, {timeout: 10000});
          const b1 = await bar();
          if (
            !/Corals starting answer: I had the IMR coral course/.test(b1) ||
            !/I had the IMR coral course · changed by you on Players/.test(b1) ||
            !/their app takes it at its next sync/.test(b1)
          )
            fails.push(`${w}px Starting answer: after Change ${JSON.stringify(b1)}`);
          const saved = await q.evaluate(() => (PSAVED['Carla Demo'].by.coral.start || {}).via);
          if (saved !== 'admin') fails.push(`${w}px Starting answer: the saved copy here not updated (${saved})`);
          if (await wide()) fails.push(`${w}px Starting answer: wider than the screen after Change`);
        } catch (e) {
          fails.push(`${w}px Starting answer: ${e.message.split('\n')[0]}`);
        }
        await q.close();
      }
      if (once) {
        // Once: sorts, the replayed progress, sheet reads, the leaderboard, rename, greyed names.
        if (!/12 min ago/.test(t)) fails.push(`${w}px Players: the device that stopped 12 minutes ago is not "12 min ago"`);
        // Names joined with the answer log by anonymous id: every demo player has answers in the corals' group (the fifth
        // column); sorting by name puts Ana first, reversed last.
        const lv = await p.$$eval('.adm-urow td:nth-child(5)', L => L.map(td => td.textContent.trim()));
        // ... but Mio Demo (REE-237), who only reads the Key: no answer, "–".
        if (!lv.length || lv.filter(x => !/^\d+$/.test(x)).join() !== '–') fails.push(`${w}px Players: answers missing (${lv.join(' ')})`);
        if (!/Not signed in \(\d+\)/.test(t)) fails.push(`${w}px Players: no "Not signed in" group`);
        const firstName = () => p.$eval('.adm-urow td b', b => b.textContent);
        await p.click('[data-usort="name"]');
        await settle();
        if ((await firstName()) !== 'Ana Demo') fails.push(`${w}px Players: sort by name, first is ${await firstName()}`);
        await p.click('[data-usort="name"]');
        await settle();
        if ((await firstName()) !== 'Test Demo') fails.push(`${w}px Players: reversed sort by name, first is ${await firstName()}`);
        // Each subject's columns sort too (Codex review #383: they were filled after the sort, which threw).
        for (const k of await p.$$eval('[data-usort*=":"]', L => L.map(b => b.dataset.usort))) {
          await p.click(`[data-usort="${k}"]`);
          await settle();
          if (!(await p.$('.adm-urow'))) fails.push(`${w}px Players: sort by ${k} left no rows`);
        }
        // One tap on Last brings back most recent first.
        await p.click('[data-usort="last"]');
        await settle();
        await checkLast('Last tapped');
        await p.click('[data-usort="name"]');
        await settle();
        // Full replay (core.js replayProgress; docs/LEARNING.md "Full replay"): Progress and Learned replayed from the log, and
        // "↻ saved …" where the saved copy differs: Dio's is from the former model (a genus learned under BKT, taken back),
        // Ben's is 20 answers behind; Ana's matches the replay (no mark). Her journey says the same, Dio's too.
        await p
          .waitForFunction(() => !/…/.test(document.querySelector('.adm-utbl').innerText), null, {timeout: 10000})
          .catch(() => fails.push(`${w}px Players: Progress still reading the saved copies`));
        const rp = await p.evaluate(() => {
          const col = k =>
              [...document.querySelectorAll('.adm-utbl thead button')].findIndex(b => b.dataset.usort === SUBJECTS[0].id + ':' + k),
            row = n => [...document.querySelectorAll('.adm-urow')].find(r => r.dataset.uopen === n),
            cell = (n, k) => row(n).querySelectorAll('td')[col(k)];
          return Object.fromEntries(
            ['Ana Demo', 'Ben Demo', 'Dio Demo'].map(n => [
              n,
              {
                prog: cell(n, 'prog').innerText.trim(),
                marks: row(n).querySelectorAll('.adm-saved').length
              }
            ])
          );
        });
        if (
          rp['Ana Demo'].marks ||
          !/^\d+%$/.test(rp['Ana Demo'].prog) ||
          !/^\d+%\s*↻ saved \d+%$/.test(rp['Dio Demo'].prog) ||
          !/↻ saved/.test(rp['Ben Demo'].prog)
        )
          fails.push(`${w}px Players: replayed progress ${JSON.stringify(rp)}`);
        await p.click('[data-uopen="Dio Demo"]');
        await settle();
        if (!/Progress \d+%\s*↻ saved \d+% · Learned 0\s*↻ saved 1/.test(await p.$eval('.adm-ubar', x => x.innerText)))
          fails.push(`${w}px Players: Dio's bar without the replayed progress`);
        for (const [n, mark] of [
          ['Dio Demo', true],
          ['Ana Demo', false]
        ]) {
          await go('players/list/journey/' + encodeURIComponent(n));
          await p.waitForFunction(() => !/…/.test(document.querySelector('.adm-kpis').innerText), null, {timeout: 10000}).catch(() => {});
          const k = await p.evaluate(() => ({
            kpis: document.querySelector('.adm-kpis').innerText.replace(/\s+/g, ' '),
            genus: document.querySelectorAll('.adm-jtbl .adm-saved').length,
            col: [...document.querySelectorAll('.adm-jtbl thead th')].some(t => t.textContent === 'Progress')
          }));
          if (!/\d+% (↻ saved \d+% )?Progress/i.test(k.kpis) || /↻ saved/.test(k.kpis) !== mark || !!k.genus !== mark || !k.col)
            fails.push(`${w}px journey (${n}) replayed progress: ${JSON.stringify(k)}`);
        }
        // Players reads no saved copy one player at a time (sheet v42, Pierre 2026-11-04: about 15 s on a phone for 40
        // players): the player list carries each player's replay (rp), the same numbers the admin gets when it replays them
        // itself from their saved copies.
        {
          const open = async v => {
            const q = await p.context().newPage();
            q.on('pageerror', e => fails.push(`${w}px Players v${v} page error: ${e.message}`));
            await q.goto(base + `admin.html?demo&v=${v}#players/list`);
            await q
              .waitForFunction(() => window.DEMO_PENDING === 0 && document.querySelector('.adm-urow'), null, {timeout: 20000})
              .then(() => q.waitForTimeout(1000))
              .catch(() => fails.push(`${w}px Players v${v}: never drawn`));
            return q;
          };
          const reads = q => q.evaluate(() => window.DEMO_CALLS.filter(c => c.k === 'userData').length);
          const q = await open(42);
          if (await reads(q)) fails.push(`${w}px Players (v42): ${await reads(q)} saved copies read one by one`);
          // The admin's own replay of every player (their saved copies read now), against the sheet's rp.
          const diff = await q.evaluate(async () => {
            USERS.users.forEach(u => savedOf(u.name));
            for (let i = 0; i < 100 && USERS.users.some(u => !PSAVED[u.name]); i++) await new Promise(r => setTimeout(r, 100));
            return USERS.users
              .map(u => {
                const f = progOf(u, true);
                return [u.name, JSON.stringify(u.rp), JSON.stringify(f && [f.pct, f.learned, f.saved && f.saved.pct])];
              })
              .filter(([, a, b]) => a !== b);
          });
          if (diff.length) fails.push(`${w}px Players (v42): rp differs from the admin's own replay: ${JSON.stringify(diff.slice(0, 3))}`);
          await q.close();
          // Photo exposure (sheet v81; Pierre, 2026-11-06, Q191): Photos (Seen %) and Spread columns from the list's ex, in the
          // subject of the switch, each cell a share (its counts in the title) or –.
          const cols = q =>
            q.evaluate(() => {
              const H = [...document.querySelectorAll('.adm-utbl thead button')].map(b => b.dataset.usort),
                at = k => H.indexOf(SUBJECTS[0].id + ':' + k); // the corals' group (one pair per subject)
              return {
                at: [at('photos'), at('spread')],
                cells: [...document.querySelectorAll('.adm-urow')].map(r =>
                  ['photos', 'spread'].map(k => (at(k) < 0 ? null : r.querySelectorAll('td')[at(k)].innerText.trim()))
                ),
                tips: [...document.querySelectorAll('.adm-urow td span[title]')].filter(x => / of /.test(x.title)).length
              };
            });
          const qx = await open(81),
            ox = await cols(qx);
          const ok = ox.at.every(i => i >= 0) && ox.cells.length && ox.cells.every(c => c.every(x => /^(\d{1,3}%|–)$/.test(x)));
          if (!ok || !ox.cells.some(c => /%$/.test(c[0]) && /%$/.test(c[1])) || !ox.tips)
            fails.push(`${w}px Players (v81): Photos and Spread ${JSON.stringify({...ox, cells: ox.cells.slice(0, 3)})}`);
          await qx.close();
        }
        // Player groups (Pierre, 2026-11-18: "Un même joueur devrait pouvoir appartenir à un nombre
        // arbitraire de groupes"): a player's bar shows their groups as chips (× takes them out) and "+ Add to a group"; the
        // Groups column follows; no Cohort select, no Staff toggle, no beta line. Players › Groups: every group, the rights
        // group first and the others newest first, with Board, Rename, Add all / Remove all (asked first), Delete once empty,
        // New group, a change shown at once ("Saving…", the card busy until the sheet answers). No sideways scroll.
        {
          const q = await p.context().newPage(),
            said = [];
          q.on('pageerror', e => fails.push(`${w}px groups page error: ${e.message}`));
          q.on('dialog', d => {
            said.push(d.type() + ': ' + d.message());
            return d.type() === 'prompt'
              ? d.accept(said.length > 1 ? 'Crew' : 'RA Test 2026')
              : d.type() === 'confirm'
                ? d.accept()
                : d.dismiss();
          });
          const calm = () => calmed(q, fails, `${w}px groups`, {groups: true});
          const bar = async () => {
            if (!(await q.$('.adm-ubar'))) await q.click('[data-uopen="Carla Demo"]');
            return q.evaluate(() => {
              const row = [...document.querySelectorAll('.adm-urow')].find(r => r.dataset.uopen === 'Carla Demo'),
                add = document.querySelector('.adm-ubar [data-ugadd]');
              return {
                chips: [...document.querySelectorAll('.adm-ubar .adm-gchip')].map(c => c.textContent),
                add: add ? [...add.options].map(o => o.textContent) : null,
                old: !!document.querySelector('.adm-ubar [data-ucohort], .adm-ubar [data-ustaff], .adm-ubar [data-ugroup], .adm-ugroup'),
                cell: row ? row.textContent : '',
                wide: document.documentElement.scrollWidth > document.documentElement.clientWidth
              };
            });
          };
          const page = () =>
            q.evaluate(() => ({
              cards: [...document.querySelectorAll('.adm-gcard')].map(c => [
                c.querySelector('.adm-gname').textContent.replace('Carries rights', ''), // the key's title
                c.querySelector('.adm-gcount').textContent,
                [...c.querySelectorAll('[aria-pressed="true"]')]
                  .map(b => b.closest('[aria-label]').getAttribute('aria-label') + ' ' + b.textContent)
                  .join(','),
                !!c.querySelector('[data-gdrop]')
              ]),
              note: (document.querySelector('#view .note') || {}).textContent || '',
              wide: document.documentElement.scrollWidth > document.documentElement.clientWidth
            }));
          try {
            await q.goto(base + 'admin.html?demo#players/list');
            await q.waitForSelector('.adm-urow', {timeout: 20000}).catch(() => {});
            await calm();
            let g;
            const n = await q.evaluate(() => USERS.users.length);
            let b = await bar();
            if (b.chips.length || !b.add || b.add.join('|') !== '+ Add to a group|Staff|RA November 2026|Trainers' || b.old || b.wide)
              fails.push(`${w}px groups: the bar before ${JSON.stringify(b)}`);
            await q.selectOption('.adm-ubar [data-ugadd]', {label: 'RA November 2026'});
            await calm();
            b = await bar();
            if (
              b.chips.join('|') !== 'RA November 2026Remove' ||
              b.add.join('|') !== '+ Add to a group|Staff|Trainers' ||
              !/RA November 2026/.test(b.cell)
            )
              fails.push(`${w}px groups: + Add to a group ${JSON.stringify(b)}`);
            await q.click('.adm-ubar [data-ugout]');
            await calm();
            b = await bar();
            if (b.chips.length || /RA November 2026/.test(b.cell)) fails.push(`${w}px groups: Remove ${JSON.stringify(b)}`);
            await q.goto(base + 'admin.html?demo#players/groups');
            await q.waitForSelector('.adm-gcard', {timeout: 20000}).catch(() => {});
            await calm();
            g = await page();
            if (
              JSON.stringify(g.cards) !==
                JSON.stringify([
                  ['Trainers', `2 of ${n}`, 'Board Off', false],
                  ['RA November 2026', `2 of ${n}`, 'Board On', false],
                  ['Staff', `1 of ${n}`, 'Board On', false]
                ]) ||
              g.wide
            )
              fails.push(`${w}px groups: the page ${JSON.stringify(g)}`);
            await q.click('[data-gnew]');
            await calm();
            g = await page();
            if (JSON.stringify(g.cards[1]) !== JSON.stringify(['RA Test 2026', `0 of ${n}`, 'Board On', true]))
              fails.push(`${w}px groups: New group ${JSON.stringify(g.cards)}`);
            if (await q.$('[data-k="apart"]')) fails.push(`${w}px groups: an Apart setting is still shown`);
            const first = '.adm-gcard:nth-child(2)'; // the rights group comes first
            // Board Off: pressed and the card busy at once, before the sheet answers
            const busy = await q.evaluate(f => {
              document.querySelector(`${f} [data-k="board"][data-val="0"]`).click();
              const c = document.querySelector(f);
              return [c.getAttribute('aria-busy'), c.querySelector('[data-k="board"][data-val="0"]').getAttribute('aria-pressed')];
            }, first);
            if (JSON.stringify(busy) !== JSON.stringify(['true', 'true']))
              fails.push(`${w}px groups: Board Off not shown at once ${JSON.stringify(busy)}`);
            await calm();
            await q.click(`${first} [data-gall]`);
            await calm();
            g = await page();
            if (JSON.stringify(g.cards[1]) !== JSON.stringify(['RA Test 2026', `${n} of ${n}`, 'Board Off', false]))
              fails.push(`${w}px groups: Board Off, Add all ${JSON.stringify(g.cards[1])}`);
            await q.click(`${first} [data-gnone]`);
            await calm();
            await q.click(`${first} [data-gren]`);
            await calm();
            g = await page();
            if (g.cards[1][0] !== 'Crew' || g.cards[1][1] !== `0 of ${n}`)
              fails.push(`${w}px groups: Remove all, Rename ${JSON.stringify(g.cards[1])}`);
            await q.click(`${first} [data-gdrop]`);
            await calm();
            g = await page();
            if (g.cards.length !== 3 || g.wide) fails.push(`${w}px groups: Delete ${JSON.stringify(g)}`);
            if (
              !said.includes(`confirm: Add all ${n} players to RA Test 2026?`) ||
              !said.includes(`confirm: Remove all ${n} players from RA Test 2026?`)
            )
              fails.push(`${w}px groups: the bulk actions did not ask ${JSON.stringify(said)}`);
          } catch (e) {
            fails.push(`${w}px groups: ${String(e.message).split('\n')[0]}`);
          }
          await q.close();
        }
        // Out of the statistics (sheet v115, ROADMAP "Security follow-ups"): a player's bar and every device not signed in
        // carry Leave out / Count again, one click each way; a player left out is marked "out" in the list.
        {
          const q = await p.context().newPage();
          q.on('pageerror', e => fails.push(`${w}px stats exclusion page error: ${e.message}`));
          const calm = () => calmed(q, fails, `${w}px stats exclusion`);
          const st = () =>
            q.evaluate(() => {
              const row = [...document.querySelectorAll('.adm-urow')].find(r => r.dataset.uopen === 'Ben Demo'),
                bar = document.querySelector('.adm-ubar [data-ustat]'),
                anon = [...document.querySelectorAll('.adm-uremoved [data-ustat]')];
              return {
                out: !!(row && row.querySelector('.adm-uex')),
                bar: bar ? [bar.textContent, bar.disabled, bar.title] : null,
                anon: anon.length,
                anonOut: document.querySelectorAll('.adm-uremoved .adm-uex').length,
                ex: (USERS.excluded || []).length
              };
            });
          await q.goto(base + 'admin.html?demo#players/list');
          await q.waitForSelector('.adm-urow', {timeout: 20000}).catch(() => {});
          await calm();
          await q.click('[data-uopen="Ben Demo"]');
          let e = await st();
          if (!e.bar || e.bar[0] !== 'Leave out' || e.bar[1] || e.out || !e.anon)
            fails.push(`${w}px stats exclusion: before ${JSON.stringify(e)}`);
          await q.click('.adm-ubar [data-ustat]');
          await calm();
          if (!(await q.$('.adm-ubar'))) await q.click('[data-uopen="Ben Demo"]');
          e = await st();
          if (!e.out || e.ex !== 1 || !e.bar || e.bar[0] !== 'Count again')
            fails.push(`${w}px stats exclusion: Leave out ${JSON.stringify(e)}`);
          await q.click('.adm-uremoved [data-ustat]');
          await calm();
          e = await st();
          if (e.ex !== 2 || e.anonOut !== 1) fails.push(`${w}px stats exclusion: a device not signed in ${JSON.stringify(e)}`);
          if (!(await q.$('.adm-ubar'))) await q.click('[data-uopen="Ben Demo"]');
          await q.click('.adm-ubar [data-ustat]');
          await calm();
          e = await st();
          if (e.out || e.ex !== 1) fails.push(`${w}px stats exclusion: Count again ${JSON.stringify(e)}`);
          await q.close();
        }
        // Two subjects on the Players pages (Pierre, 2026-11-06): with every subject's answers logged (sheet v60; the demo's
        // other subject played by Ben last, Ana and Mara), the list shows a group of columns per subject, each player's
        // answers in it; a row's Journey opens on the subject they played last; that Journey is the subject's own (its
        // answers only, its units' word, its progress replayed in the admin from them with the saved copy beside it, no Elo
        // for a subject the sheet does not replay, its sessions unfolding as on Activity) with its Corals | Fish at the top;
        // the other subject's Activity shows its sessions.
        {
          const q = await p.context().newPage();
          q.on('pageerror', e => fails.push(`${w}px two subjects page error: ${e.message}`));
          const calm = () => calmed(q, fails, `${w}px two subjects`, {tail: 800});
          await q.goto(base + 'admin.html?demo&v=81#players/list');
          await q.waitForSelector('.adm-urow', {timeout: 20000}).catch(() => {});
          await calm();
          const L = await q.evaluate(() => {
            const F = SUBJECTS.find(S => !S.replay),
              col = [...document.querySelectorAll('.adm-utbl thead button')].findIndex(b => b.dataset.usort === F.id + ':n'),
              row = n => [...document.querySelectorAll('.adm-urow')].find(r => r.dataset.uopen === n);
            return {
              F: F.id,
              n: SUBJECTS.length, // a group of columns per subject (the sea slugs' too, from 2026-11-15)
              groups: [...document.querySelectorAll('.adm-ugrp th.adm-ug0')].map(th => th.textContent),
              ben: col >= 0 && row('Ben Demo').querySelectorAll('td')[col].innerText.trim(),
              dio: col >= 0 && row('Dio Demo').querySelectorAll('td')[col].innerText.trim()
            };
          });
          if (L.groups.length !== L.n || L.ben !== '48' || L.dio !== '–') fails.push(`${w}px two subjects: the list ${JSON.stringify(L)}`);
          await q.click('[data-uopen="Ben Demo"]');
          // His bar gives his fish Progress and Learned too, as his Journey does (admin.js uprogHtml: his saved copy read
          // when the row opens).
          const fb = await q
            .waitForFunction(
              () => {
                const S = SUBJECTS.find(x => !x.replay),
                  t = (document.querySelector('.adm-ubar') || {}).innerText || '';
                return new RegExp(S.name + ': Progress \\d+%').test(t) && t;
              },
              null,
              {timeout: 15000}
            )
            .then(h => h.jsonValue())
            .catch(() => '');
          if (!fb) fails.push(`${w}px two subjects: Ben's bar without his ${L.F} Progress`);
          const jh = await q.$eval('.adm-ubar a.next', a => a.getAttribute('href'));
          if (jh !== `#${L.F}/players/list/journey/Ben%20Demo`) fails.push(`${w}px two subjects: Ben's Journey link ${jh}`);
          await q.click('.adm-ubar a.next');
          await calm();
          // The fish units are read once (fishAdmin), then the page draws its progress; its own stats fold (ownRasOf), its
          // photo calibration.
          await q
            .waitForFunction(
              () => (t => /Progress/i.test(t) && /% ± \d+\s+Photo calibration/i.test(t))(document.querySelector('.adm-kpis').innerText),
              null,
              {timeout: 10000}
            )
            .catch(() => {});
          const j = await q.evaluate(() => ({
            hash: location.hash,
            kpis: document.querySelector('.adm-kpis').innerText.replace(/\s+/g, ' '),
            col: [...document.querySelectorAll('.adm-jtbl thead th')].some(t => t.textContent === 'Progress'),
            sess: document.querySelectorAll('.adm-journey [data-recent] [data-sopen]').length,
            seg: [...document.querySelectorAll('.adm-jsubj a')].map(a => [a.getAttribute('aria-pressed'), a.innerText.replace(/\s+/g, ' ')])
          }));
          if (
            j.hash !== jh ||
            !/^48 Answers/i.test(j.kpis) ||
            // every subject's Journey shows its Elo and photo calibration, each ± its error bar, from the first answer
            // (REE-414; rule S1: the player state is on for every subject since #1846)
            !/\d+ ± \d+ Elo/i.test(j.kpis) ||
            !/\d+% ± \d+ Photo calibration on an average photo/i.test(j.kpis) ||
            !/\d+%( ↻ saved \d+%)? Progress/i.test(j.kpis) ||
            !/Learned/i.test(j.kpis) ||
            !j.col ||
            !j.sess ||
            !/Families met/i.test(j.kpis) ||
            j.seg.length !== L.n ||
            j.seg[1][0] !== 'true' ||
            !/ 48$/.test(j.seg[1][1])
          )
            fails.push(`${w}px two subjects: Ben's ${L.F} Journey ${JSON.stringify(j)}`);
          // His Progress is the % his app shows and his leaderboard ranks by: the subject's global score over the tree the
          // sheet makes under the published curation (core.js treeScore, SUBJECTS replayed tree), not the families' mean;
          // his bar on Players says the same.
          const fx = await q.evaluate(() => {
            const S = SUBJECTS.find(x => !x.replay && x.score),
              PG = progOf(
                USERS.users.find(u => u.name === 'Ben Demo'),
                true,
                S
              ),
              T = S.replayed.tree(contentApply(S, unitRegOf(S).raw.f, SAVED));
            return {
              kpi: (/(\d+)%(?: ↻ saved \d+%)? Progress/i.exec(document.querySelector('.adm-kpis').innerText.replace(/\s+/g, ' ')) || [])[1],
              pct: PG && PG.pct,
              board: PG && treeScore(PG.G, T, S.score).pct,
              mean: PG && pctOf(PG.G, unitsOf(S).slate),
              learned: PG && PG.learned,
              name: S.name
            };
          });
          if (
            !fx.pct ||
            String(fx.pct) !== fx.kpi ||
            fx.board !== fx.pct ||
            fx.mean === fx.pct ||
            !new RegExp(`${fx.name}: Progress ${fx.pct}%[^·]*· Learned ${fx.learned}`).test(fb)
          )
            fails.push(`${w}px two subjects: Ben's ${L.F} Progress is not the % his app shows ${JSON.stringify({...fx, fb})}`);
          // A session of the Journey unfolds, with the progress it brought.
          await q.click('.adm-journey [data-recent] [data-sopen]');
          await calm();
          if (!(await q.$('.adm-journey [data-sdet]')))
            fails.push(`${w}px two subjects: a session of Ben's ${L.F} Journey does not unfold`);
          await q.click('.adm-jsubj a[aria-pressed="false"]');
          await calm();
          const c = await q.evaluate(() => ({
            hash: location.hash,
            kpis: document.querySelector('.adm-kpis').innerText.replace(/\s+/g, ' ')
          }));
          const cs = await q.$$eval('.adm-journey [data-recent] [data-sopen]', L => L.length);
          if (c.hash !== '#coral/players/list/journey/Ben%20Demo' || !/Elo/i.test(c.kpis) || !/Genera met/i.test(c.kpis) || !cs)
            fails.push(`${w}px two subjects: Ben's corals Journey from the toggle ${JSON.stringify(c)}`);
          await q.evaluate(F => (location.hash = F + '/players/activity'), L.F);
          await calm();
          const a = await q.evaluate(() => ({
            rows: [...document.querySelectorAll('[data-recent] .adm-urow')].map(r => r.querySelector('td').innerText.trim()),
            off: document.getElementById('subj').classList.contains('off')
          }));
          if (!a.rows.length || a.rows.some(n => !['Ben Demo', 'Ana Demo', 'Mara Demo'].includes(n.replace(/ you$/, ''))) || a.off)
            fails.push(`${w}px two subjects: the ${L.F} Activity ${JSON.stringify(a)}`);
          // Ben's last session is still open from his Journey (one set of open sessions): unfolded already, else a tap.
          if (!(await q.$('[data-sdet]'))) {
            await q.click('[data-recent] .adm-urow');
            await calm();
          }
          if (!(await q.$('[data-sdet]'))) fails.push(`${w}px two subjects: a ${L.F} session does not unfold`);
          await q.close();
        }
        // Sheet reads (Pierre, 2026-11-04: admin pages load slowly). (1) One read of a kind at a time: To do draws itself
        // again as its reads come in, and each draw before the answer log was in asked for it again (3 answer logs, 3
        // photo ratings, 2 event reads at once). (2) The landing page's reads leave with the token, not after start()'s data
        // files (data/cand.json held here for 2 s: they used to leave after it). (3) A page that needs the answer log and the
        // pages opened (Analyses › Stops) asks for both at once, not one after the other. admin-demo.js DEMO_CALLS lists the calls.
        {
          const q = await p.context().newPage();
          q.on('pageerror', e => fails.push(`${w}px sheet reads page error: ${e.message}`));
          const calls = () => q.evaluate(() => window.DEMO_CALLS.map(c => ({...c})));
          const count = L => L.reduce((o, c) => ((o[c.k] = (o[c.k] || 0) + 1), o), {});
          const quiet = () =>
            calmed(q, fails, async () => `sheet reads: ${await q.evaluate(() => location.hash)}`, {tail: 1500, draft: true});
          await q.goto(base + 'admin.html?demo#coral/inbox/todo/all');
          await quiet();
          const n = count(await calls());
          if (n.answers !== 1 || n.stats !== 1 || n.events !== 1 || n.reports !== 1)
            fails.push(`sheet reads: To do asked ${JSON.stringify(n)}, once each expected`);
          await q.route(/\/cand\.json$/, r => setTimeout(() => r.continue().catch(() => {}), 2000));
          await q.goto(base + 'admin.html?demo&load=2#players/list');
          await quiet();
          const [a] = (await calls()).filter(c => c.k === 'answers'),
            cj = await q.evaluate(
              () => (performance.getEntriesByType('resource').find(e => /\/cand\.json$/.test(e.name)) || {}).responseStart
            );
          if (!a || !(cj > 0) || !(a.t0 < cj))
            fails.push(`sheet reads: Players' answer log asked at ${a && Math.round(a.t0)} ms, data/cand.json in at ${Math.round(cj)} ms`);
          await q.unroute(/\/cand\.json$/);
          await q.goto(base + 'admin.html?demo&load=3#coral/photos/candidates');
          await quiet();
          const before = (await calls()).length;
          await q.evaluate(() => (location.hash = 'coral/analyses/learning/stops'));
          await quiet();
          const L = (await calls()).slice(before),
            ans = L.find(c => c.k === 'answers'),
            pg = L.find(c => c.k === 'pages');
          if (!ans || !pg || !(pg.t0 < ans.t1))
            fails.push(
              `sheet reads: Stops asked the pages opened at ${pg && Math.round(pg.t0)} ms, the answer log in at ${ans && Math.round(ans.t1)} ms`
            );
          // (4) The answer log is never published before the photo ratings (Codex review #488): Health and To do's Health line
          // read both once the log is there. The ratings answer a second late here (admin-demo.js slow=stats).
          await q.addInitScript(() => {
            window.__early = 0;
            const t = setInterval(() => {
              try {
                if (ANS && !STATS) window.__early++;
                if (ANS && STATS) clearInterval(t);
              } catch (e) {} // before admin.js has run
            }, 10);
          });
          await q.goto(base + 'admin.html?demo&slow=stats&load=4#coral/inbox/todo/health');
          await quiet();
          if (await q.evaluate(() => window.__early)) fails.push('sheet reads: the answer log was published before the photo ratings');
          // (5) Activity draws from the answer log alone (REE-411 c): Recent sessions is on screen while the photo ratings and
          // the player list (a second late each here) are not in, every signed-in player named from the short log's names
          // (never "…": REE-411, after #1968), a session unfolded then says "Loading…" and shows its summary once they are in,
          // the ratings and the list are asked only after the log is in. The header (tabs) is drawn with the page, its numbers
          // at idle (REE-411 b).
          {
            const r = await p.context().newPage();
            r.on('pageerror', e => fails.push(`${w}px Activity first draw page error: ${e.message}`));
            await r.addInitScript(() => {
              window.__first = null;
              const t = setInterval(() => {
                try {
                  const v = document.getElementById('view');
                  if (!window.__first && v.querySelector('[data-recent] .adm-urow')) {
                    window.__first = {
                      stats: !!STATS,
                      users: !!USERS,
                      ans: !!ANS,
                      names: [...v.querySelectorAll('[data-recent] .adm-urow td:first-child')].map(x => x.innerText.trim()),
                      tabs: [...document.querySelectorAll('#modes a:not([hidden])')].length
                    };
                    // a session unfolded at once, before the whole log, the ratings and the list are in (REE-411)
                    v.querySelector('[data-recent] .adm-urow').click();
                    window.__first.unfold = (v.querySelector('[data-sdet]') || {}).innerText;
                  }
                  if (window.__first) clearInterval(t);
                } catch (e) {} // before admin.js has run
              }, 5);
            });
            await r.goto(base + 'admin.html?demo&slow=stats&slow=users#coral/players/activity');
            await calmed(r, fails, async () => `Activity first draw: ${await r.evaluate(() => location.hash)}`, {tail: 1500, draft: true});
            const f = await r.evaluate(() => window.__first),
              cl = await r.evaluate(() => window.DEMO_CALLS.map(c => ({...c}))),
              names = await r.$$eval('[data-recent] .adm-urow td:first-child', L => L.map(x => x.innerText.trim())),
              a1 = cl.find(c => c.k === 'answers'),
              st = cl.find(c => c.k === 'stats'),
              us = cl.find(c => c.k === 'users');
            if (
              !f ||
              f.stats ||
              f.users ||
              f.ans ||
              f.names.some(n => n.replace(/ you$/, '') === '…' || n === '') ||
              !f.names.some(n => /\s/.test(n.replace(/ you$/, ''))) ||
              !f.tabs ||
              (f.unfold || '').trim() !== 'Loading…'
            )
              fails.push(
                `${w}px Activity first draw waited for the ratings or the player list, or drew "…" for a name or an unfolded session ${JSON.stringify(f)}`
              );
            if (!a1 || !st || !us || st.t0 < a1.t1 || us.t0 < a1.t1)
              fails.push(
                `${w}px Activity first draw: the ratings and the list were asked before the log was in ${JSON.stringify({a1, st, us})}`
              );
            // Activity's first answer is the short log (REE-411 e); the whole log follows it, after the first draw
            const al = cl.filter(c => c.k === 'answers');
            if (al.length !== 2 || !al[0].short || al[1].short || al[1].t0 < al[0].t1)
              fails.push(`${w}px Activity first draw: the log was not asked short, then whole ${JSON.stringify(al)}`);
            if (!names.length || names.some(n => n === '…' || n === '') || JSON.stringify(names) !== JSON.stringify(f.names))
              fails.push(`${w}px Activity first draw: names after the list landed ${JSON.stringify({first: f.names, names})}`);
            // the session unfolded at the first draw ("Loading…" above) shows its summary once the log, the ratings and the
            // list are in, without another tap
            const sd = await r.$eval('[data-sdet]', e => e.innerText.trim()).catch(() => '');
            if (!sd || sd === '…' || sd === 'Loading…')
              fails.push(`${w}px Activity first draw: an unfolded session shows no summary (${JSON.stringify(sd)})`);
            await r.close();
          }
          await q.close();
        }
        await go('players/list');
        await p.click('[data-uopen="Dio Demo"]'); // closed again for the steps below
        await settle();
        // Leaderboard (sheet v20): Hide marks the player hidden, Show puts them back.
        await p.click('[data-uopen="Dio Demo"]');
        await settle();
        await p.click('[data-uboard="Dio Demo"]');
        await settle();
        if (!/Hidden from the leaderboard/.test(await text())) fails.push(`${w}px Players: Hide did not hide Dio from the leaderboard`);
        await p.click('[data-uboard="Dio Demo"]');
        await settle();
        if (!/On the leaderboard/.test(await text())) fails.push(`${w}px Players: Show did not put Dio back`);
        // Archive (sheet v58, was Rename v20): Ben's record moves to the suggested "Ben Demo-test" (the confirm is accepted,
        // above), out of the players' table, listed read-only under Archived.
        await p.click('[data-uopen="Ben Demo"]');
        await settle();
        await p.evaluate(() => (window.prompt = (q, def) => def)); // the suggested name (Playwright accepts a prompt empty)
        await p.click('[data-uarch="Ben Demo"]');
        await p
          .waitForFunction(() => /Archived \(1\)/.test(document.getElementById('view').innerText), null, {timeout: 10000})
          .catch(() => {});
        // The archive reloads the players, their answers and stats, and the table is drawn again as each comes in: read it
        // once all are in (a row read in between was missing, and reported as "Carla's name is greyed").
        await settle();
        const arc = await p.evaluate(() => ({
          rows: [...document.querySelectorAll('.adm-urow')].map(r => r.dataset.uopen),
          fold: [...document.querySelectorAll('details.adm-uremoved')].map(d => d.textContent).join(' ')
        }));
        if (arc.rows.some(n => /^Ben Demo/.test(n)) || !/Archived \(1\)/.test(arc.fold) || !/Ben Demo-test/.test(arc.fold))
          fails.push(`${w}px Players: archive Ben Demo → Ben Demo-test not shown apart (${JSON.stringify(arc)})`);
        // the archive's answers are out of every view (rule D7): its heatmap shows nothing (Q123 m per player)
        const benId = await p.evaluate(() => ((USERS.archived || []).find(a => a.name === 'Ben Demo-test') || {}).id);
        const benHeat = benId ? await heatNobody(benId) : 'no archived id';
        if (benHeat) fails.push(`${w}px Analyses heatmap, an archive's id: ${benHeat}`);
        await go('players/list');
        // Hidden from the leaderboard (Pierre, 2026-11-03): no "hidden" tag, the name greyed (muted, italic), the full name
        // and the meaning in its title; a name shown on the leaderboard keeps the ink colour.
        const nameOf = n =>
          p
            .$eval(`.adm-urow[data-uopen="${n}"]`, tr => {
              const b = tr.querySelector('td:first-child .adm-cut'),
                cs = b && getComputedStyle(b),
                probe = document.createElement('span');
              probe.style.color = 'var(--muted)';
              tr.appendChild(probe);
              const muted = getComputedStyle(probe).color;
              probe.remove();
              return {
                tag: /\bhidden\b/.test(tr.cells[0].innerText),
                color: cs && cs.color,
                muted,
                italic: cs && cs.fontStyle,
                title: b && b.title
              };
            })
            .catch(() => null);
        for (const n of ['Test Demo']) {
          const h = await nameOf(n);
          if (!h) fails.push(`${w}px Players: hidden player ${n}: row not found`);
          else if (h.tag || h.color !== h.muted || h.italic !== 'italic' || !h.title.includes(n) || !/hidden/i.test(h.title))
            fails.push(`${w}px Players: hidden player ${n} not greyed without a tag (${JSON.stringify(h)})`);
        }
        const shown = await nameOf('Carla Demo');
        if (!shown) fails.push(`${w}px Players: Carla's row not found`);
        else if (shown.color === shown.muted || shown.italic === 'italic')
          fails.push(`${w}px Players: Carla's name is greyed (${JSON.stringify(shown)})`);
      }
      // Groups that carry rights (docs/decisions/2026-11-19-groups-carry-rights.md), at both widths: the
      // rights group first with its key and its Rights row, no Add all or Remove all on it, "+ Add a player" asked first
      // naming its rights, "rights off" on a member whose code changed, the admin list read-only, a right given and taken
      // away, a group with members and no rights offered none, a change saved in part ("server") and its Try again
      // sending the same request, the player's bar (key, Rights line), the merge warning read from mergePlan first. No
      // sideways scroll.
      {
        const q = await p.context().newPage(),
          said = [];
        q.on('pageerror', e => fails.push(`${w}px rights groups page error: ${e.message}`));
        q.on('dialog', d => {
          said.push(d.type() + ': ' + d.message());
          return d.type() === 'confirm' && !/^Give Carla Demo/.test(d.message()) ? d.accept() : d.dismiss();
        });
        // Settled (calmed, above, with the Groups write too; REE-183: "saved in part" with no note, on a slow runner).
        // held: a write the test holds on purpose (its fetch not yet made) is not waited for.
        const calm = (held = false) => calmed(q, fails, `${w}px rights groups`, {groups: true, held});
        const page = () =>
          q.evaluate(() => ({
            cards: [...document.querySelectorAll('.adm-gcard')].map(c => ({
              n: c.querySelector('.adm-gname').textContent.replace('Carries rights', ''), // the key's title
              key: !!c.querySelector('.adm-gname .adm-gkey'),
              rights: [...c.querySelectorAll('.adm-grow .adm-gchip')].map(x => x.textContent.replace(/Remove$/, '')),
              add: !!c.querySelector('[data-gradd]'),
              none: (c.querySelector('.adm-gnone') || {}).textContent || '',
              bulk: !!c.querySelector('[data-gall], [data-gnone]'),
              off: [...c.querySelectorAll('.adm-gmem .adm-gchip')]
                .filter(x => x.querySelector('.adm-goff'))
                .map(x => x.firstChild.textContent)
            })),
            admins: (document.querySelector('.adm-gadmins') || {}).textContent || '',
            note: (document.querySelector('.adm-gnote') || {}).textContent || '',
            wide: document.documentElement.scrollWidth > document.documentElement.clientWidth
          }));
        const sent = k => q.evaluate(k => window.DEMO_CALLS.filter(c => c.k === k).length, k);
        const posts = () => q.evaluate(() => window.__posts || []);
        try {
          await q.goto(base + 'admin.html?demo#players/groups');
          await q.waitForSelector('.adm-gcard', {timeout: 20000}).catch(() => {});
          await calm();
          await calm();
          // Every group request the page sends, kept for the retry check.
          await q.evaluate(() => {
            window.__posts = [];
            const f = window.fetch;
            window.fetch = (u, o) => {
              try {
                const b = o && o.body && JSON.parse(o.body);
                if (b && (b.groupEdit || b.userGroup)) window.__posts.push(JSON.stringify({...b, token: undefined}));
              } catch (e) {}
              return f(u, o);
            };
          });
          let g = await page();
          // the chips' Remove is a word (a cross there takes a decision); the note's × only hides it, named Dismiss
          const gx = {out: await q.evaluate(() => [...document.querySelectorAll('.adm-gx')].map(b => b.textContent))};
          await q.evaluate(() => {
            gNote = {text: 'The sheet did not answer.', body: null, ok: null, name: null};
            render();
          });
          await calm();
          gx.no = await q.evaluate(() => {
            const b = document.querySelector('[data-gnote-no]') || {};
            return `${b.textContent}|${b.getAttribute && b.getAttribute('aria-label')}`;
          });
          if (!gx.out.length || gx.out.some(t => t !== 'Remove') || gx.no !== '×|Dismiss' || (await crossOnly(q)))
            fails.push(`${w}px rights groups: the chips' and the note's controls ${JSON.stringify(gx)} ${await crossOnly(q)}`);
          await q.click('[data-gnote-no]');
          await calm();
          if (await q.$('.adm-gnote')) fails.push(`${w}px rights groups: Dismiss left the note`);
          const T = g.cards[0] || {};
          if (
            T.n !== 'Trainers' ||
            !T.key ||
            T.rights.join('|') !== 'Host live games|Cohorts' ||
            !T.add ||
            T.bulk ||
            T.off.join('|') !== 'Ben Demo' ||
            g.cards.slice(1).some(c => c.key || !c.bulk || c.add || !/make a new group/.test(c.none)) ||
            !/^Admins \(outside the groups\): Ana Demo$/.test(g.admins) ||
            (await q.$('.adm-gadmins button, .adm-gadmins select')) ||
            g.wide
          )
            fails.push(`${w}px rights groups: the page ${JSON.stringify(g)}`);
          if (process.env.SHOTS)
            for (const th of ['light', 'dark']) {
              await q.evaluate(t => (document.documentElement.dataset.theme = t), th);
              await q.screenshot({path: require('path').join(process.env.SHOTS, `rights-groups-${w}-${th}.png`), fullPage: true});
            }
          await q.evaluate(() => (document.documentElement.dataset.theme = 'light'));
          // + Add a player asks first, naming the rights; refused, nothing is sent
          await q.selectOption('.adm-gcard:first-child [data-gjoin]', {label: 'Carla Demo'});
          await calm();
          g = await page();
          if (!said.includes('confirm: Give Carla Demo: Host live games, Cohorts?') || (await posts()).length)
            fails.push(`${w}px rights groups: + Add a player did not ask first ${JSON.stringify(said)} ${JSON.stringify(await posts())}`);
          // accepted: Dio joins (rights on, no "rights off")
          await q.selectOption('.adm-gcard:first-child [data-gjoin]', {label: 'Dio Demo'});
          await calm();
          g = await page();
          if (!said.includes('confirm: Give Dio Demo: Host live games, Cohorts?') || g.cards[0].off.join('|') !== 'Ben Demo')
            fails.push(`${w}px rights groups: + Add a player ${JSON.stringify(g.cards[0])}`);
          // a right given whose Audit rows fail: not saved (one write), then Try again sends the same request and makes it
          await q.evaluate(() => (window.DEMO_FAIL = 'server'));
          await q.selectOption('.adm-gcard:first-child [data-gradd]', {label: 'Content'});
          await calm();
          g = await page();
          if (
            g.note.indexOf('Not done, or saved in part: its Audit record failed. Try again.') !== 0 ||
            !(await q.$('[data-gretry]')) ||
            g.cards[0].rights.join('|') !== 'Host live games|Cohorts'
          )
            fails.push(`${w}px rights groups: not saved ${JSON.stringify(g.note)} ${JSON.stringify(g.cards[0])}`);
          await q.click('[data-gretry]');
          await calm();
          g = await page();
          const P = await posts();
          if (
            g.note ||
            g.cards[0].rights.join('|') !== 'Content|Host live games|Cohorts' ||
            P.length < 2 ||
            P[P.length - 1] !== P[P.length - 2] ||
            !/"rights":\["live@instance:imr","cohorts@instance:imr","content@instance:imr"\]/.test(P[P.length - 1])
          )
            fails.push(`${w}px rights groups: Try again ${JSON.stringify({g: g.cards[0], note: g.note, P: P.slice(-2)})}`);
          // × takes a right away
          await q.click('.adm-gcard:first-child [data-grx][data-e="content@instance:imr"]');
          await calm();
          g = await page();
          if (g.cards[0].rights.join('|') !== 'Host live games|Cohorts')
            fails.push(`${w}px rights groups: × a right ${JSON.stringify(g.cards[0])}`);
          // Give rights asks the sheet's confirmation first, naming how many members would hold it (Code.gs groupDo_
          // 'confirm'; decision 3 of 2026-11-26); accepted, the same request goes again with it; then × takes it away
          await q.selectOption('.adm-gcard:first-child [data-gradd]', {label: 'Give rights'});
          await calm();
          g = await page();
          if (
            !said.some(x => /^confirm: Give rights to "Trainers"\? Its \d+ members? could then give or take any right in IMR/.test(x)) ||
            g.cards[0].rights.join('|') !== 'Give rights|Host live games|Cohorts' ||
            !/"confirm":"demo"/.test((await posts()).slice(-1)[0] || '')
          )
            fails.push(
              `${w}px rights groups: Give rights confirmed ${JSON.stringify({said, g: g.cards[0], P: (await posts()).slice(-2)})}`
            );
          await q.click('.adm-gcard:first-child [data-grx][data-e="grant@instance:imr"]');
          await calm();
          g = await page();
          if (g.cards[0].rights.join('|') !== 'Host live games|Cohorts')
            fails.push(`${w}px rights groups: × Give rights ${JSON.stringify(g.cards[0])}`);
          // A change on its way survives the page being drawn again (the players list read again, away and back): its
          // card shows the pending list and stays off, a second change dispatched at it is not sent, and when the sheet
          // answers the group holds the first change (Content), not the second (Settings) built from the old list.
          await q.evaluate(() => {
            window.__sent = [];
            window.__hold = new Promise(r => (window.__release = r));
            const f = window.fetch;
            window.fetch = (u, o) => {
              try {
                const b = o && o.body && JSON.parse(o.body);
                if (b && b.groupEdit && b.rights) {
                  window.__sent.push(b.rights.join(','));
                  return window.__hold.then(() => f(u, o));
                }
              } catch (e) {}
              return f(u, o);
            };
          });
          await q.selectOption('.adm-gcard:first-child [data-gradd]', {label: 'Content'});
          await q.evaluate(() => (location.hash = '#players/list'));
          await calm(true); // the write held
          await q.evaluate(() => (location.hash = '#players/groups'));
          await q.waitForSelector('.adm-gcard', {timeout: 20000}).catch(() => {});
          await calm(true);
          const pend = () =>
            q.evaluate(() => {
              const c = document.querySelector('.adm-gcard');
              return {
                busy: c.getAttribute('aria-busy') === 'true',
                off: [...c.querySelectorAll('button, select')].every(x => x.disabled),
                rights: [...c.querySelectorAll('.adm-grow .adm-gchip')].map(x => x.textContent.replace(/Remove$/, '')).join('|')
              };
            });
          let pd = await pend();
          if (!pd.busy || !pd.off || pd.rights !== 'Host live games|Cohorts|Content')
            fails.push(`${w}px rights groups: a change on its way, page drawn again ${JSON.stringify(pd)}`);
          if (process.env.SHOTS)
            for (const th of ['light', 'dark']) {
              await q.evaluate(t => (document.documentElement.dataset.theme = t), th);
              await q.screenshot({path: require('path').join(process.env.SHOTS, `rights-pending-${w}-${th}.png`), fullPage: true});
            }
          await q.evaluate(() => (document.documentElement.dataset.theme = 'light'));
          await q.evaluate(() => {
            const s = document.querySelector('.adm-gcard [data-gradd]');
            s.value = 'settings@instance:imr';
            s.dispatchEvent(new Event('change', {bubbles: true}));
            render();
          });
          pd = await pend();
          if (!pd.busy || !pd.off || pd.rights !== 'Host live games|Cohorts|Content')
            fails.push(`${w}px rights groups: a second change meanwhile ${JSON.stringify(pd)}`);
          await q.evaluate(() => window.__release());
          await calm();
          g = await page();
          pd = await q.evaluate(() => ({sent: window.__sent, busy: !!document.querySelector('.adm-gcard[aria-busy]')}));
          if (
            g.cards[0].rights.join('|') !== 'Content|Host live games|Cohorts' ||
            pd.sent.length !== 1 ||
            pd.sent[0] !== 'live@instance:imr,cohorts@instance:imr,content@instance:imr' ||
            pd.busy
          )
            fails.push(`${w}px rights groups: change on its way, after ${JSON.stringify({g: g.cards[0], pd})}`);
          // One rights change at a time on the whole page (rule W27): with a second group (Fieldwork, made here), Content
          // is given to Trainers and its write held. Every rights control of both groups is off, a change dispatched at
          // Fieldwork meanwhile sends nothing. The write answered, the players read is held, and another read forced meanwhile
          // drops it: its answer is not applied, so the controls stay off and the page reads again; they come on only with
          // a read that applied its answer. Then Fieldwork gets Settings from a list that holds Trainers' Content too:
          // exactly one rights request at a time, no right lost.
          await q.click('.adm-gcard:first-child [data-grx][data-e="content@instance:imr"]'); // Trainers: back to its two
          await calm();
          const tid = await q.evaluate(() => document.querySelector('.adm-gcard:first-child').dataset.g);
          await q.evaluate(async () => {
            await userPost({groupMake: {n: 'Fieldwork', board: 1}});
            await loadUsers(true);
            render();
          });
          await calm();
          const fid = await q.evaluate(
            () => [...document.querySelectorAll('.adm-gcard')].find(c => /Fieldwork/.test(c.textContent)).dataset.g
          );
          // The two groups' rights controls (a rights group's player controls too: the other's stay on), off or on
          const lockOf = () =>
            q.evaluate(
              ids => {
                const R = [...document.querySelectorAll('.adm-gcard')]
                  .filter(c => ids.includes(c.dataset.g))
                  .map(c => ({
                    rights: [...c.querySelectorAll('[data-gjoin], [data-ugout]')].filter(() => c.querySelector('.adm-gkey')),
                    add: [...c.querySelectorAll('[data-gradd], [data-grx]')]
                  }));
                return {
                  allOff: R.length === 2 && R.every(c => c.add.length && c.add.every(x => x.disabled) && c.rights.every(x => x.disabled)),
                  allOn: R.length === 2 && R.every(c => c.add.length && c.add.every(x => !x.disabled)),
                  w: (window.__w || {}).writes || [],
                  max: (window.__w || {}).max,
                  users: (window.__w || {}).users
                };
              },
              [tid, fid]
            );
          await q.evaluate(() => {
            const W = (window.__w = {writes: [], users: 0, cur: 0, max: 0, gates: [], writeHold: null});
            W.writeHold = new Promise(r => (W.release = r));
            const f = window.fetch;
            window.fetch = (u, o) => {
              let b = null;
              try {
                b = o && o.body && JSON.parse(o.body);
              } catch (e) {}
              if (b && (b.groupEdit || b.userGroup)) {
                W.writes.push(b.groupEdit + ':' + (b.rights || []).join(','));
                W.max = Math.max(W.max, ++W.cur);
                return W.writeHold.then(() => f(u, o)).finally(() => W.cur--);
              }
              if (b && b.users) {
                W.users++;
                const gt = W.gates.shift();
                if (gt) return gt.then(() => f(u, o));
              }
              return f(u, o);
            };
          });
          await q.selectOption(`.adm-gcard[data-g="${tid}"] [data-gradd]`, {label: 'Content'});
          let L = await lockOf();
          if (!L.allOff || L.w.length !== 1 || L.w[0] !== tid + ':live@instance:imr,cohorts@instance:imr,content@instance:imr')
            fails.push(`${w}px rights groups: one at a time, write on its way ${JSON.stringify(L)}`);
          await q.evaluate(
            ([id, tid]) => {
              // Fieldwork's control, dispatched although off, and a player into Trainers
              const s = document.querySelector(`.adm-gcard[data-g="${id}"] [data-gradd]`);
              s.value = 'settings@instance:imr';
              s.dispatchEvent(new Event('change', {bubbles: true}));
              const j = document.querySelector(`.adm-gcard[data-g="${tid}"] [data-gjoin]`);
              if (j) {
                j.value = j.options[1].value;
                j.dispatchEvent(new Event('change', {bubbles: true}));
              }
            },
            [fid, tid]
          );
          L = await lockOf();
          if (L.w.length !== 1 || !L.allOff) fails.push(`${w}px rights groups: one at a time, a second sent ${JSON.stringify(L)}`);
          // the write answered; its players read held, then dropped by another read, held too, and the retry held
          await q.evaluate(() => {
            const W = window.__w;
            W.gates.length = 0;
            W.rel = [];
            for (let i = 0; i < 3; i++) W.gates.push(new Promise(r => W.rel.push(r)));
            W.release();
          });
          await q
            .waitForFunction(() => window.__w.users === 1, null, {timeout: 20000})
            .catch(() => fails.push(`${w}px rights groups: the players read after the write never started`));
          L = await lockOf();
          if (!L.allOff) fails.push(`${w}px rights groups: one at a time, write done, read on its way ${JSON.stringify(L)}`);
          await q.evaluate(() => void loadUsers(true)); // a newer read drops the first one
          await q.waitForFunction(() => window.__w.users === 2, null, {timeout: 20000}).catch(() => {});
          await q.evaluate(() => window.__w.rel[0]()); // the dropped read answers: not applied
          await q
            .waitForFunction(() => window.__w.users === 3, null, {timeout: 20000})
            .catch(() => fails.push(`${w}px rights groups: the dropped read was not made again`));
          L = await lockOf();
          if (!L.allOff || L.w.length !== 1) fails.push(`${w}px rights groups: one at a time, the read dropped ${JSON.stringify(L)}`);
          await q.evaluate(() => {
            window.__w.rel[2]();
            window.__w.rel[1]();
          });
          await q
            .waitForFunction(() => [...document.querySelectorAll('[data-gradd]')].every(x => !x.disabled), null, {timeout: 20000})
            .catch(() => {});
          await calm();
          L = await lockOf();
          g = await page();
          const T2 = g.cards.find(c => /^Trainers/.test(c.n)) || {rights: []};
          if (!L.allOn || T2.rights.join('|') !== 'Content|Host live games|Cohorts' || L.w.length !== 1 || L.users !== 3)
            fails.push(`${w}px rights groups: one at a time, the read applied ${JSON.stringify({L, T2})}`);
          await q.selectOption(`.adm-gcard[data-g="${fid}"] [data-gradd]`, {label: 'Settings'});
          await q.waitForFunction(() => window.__w.writes.length === 2, null, {timeout: 20000}).catch(() => {});
          await calm();
          L = await lockOf();
          g = await page();
          const F2 = g.cards.find(c => /^Fieldwork/.test(c.n)) || {rights: []},
            T3 = g.cards.find(c => /^Trainers/.test(c.n)) || {rights: []};
          if (
            L.max !== 1 ||
            L.w.length !== 2 ||
            L.w[1] !== fid + ':settings@instance:imr' ||
            !L.allOn ||
            T3.rights.join('|') !== 'Content|Host live games|Cohorts' ||
            F2.rights.join('|') !== 'Settings'
          )
            fails.push(`${w}px rights groups: one at a time, then the other group ${JSON.stringify({L, T3, F2})}`);
          await q.click(`.adm-gcard[data-g="${tid}"] [data-grx][data-e="content@instance:imr"]`);
          await calm();
          // Taking away a group's last right: while it is on its way the group is still locked for its memberships,
          // although it shows no right (Players › List: its option is off; a change dispatched at it asks nothing and
          // sends nothing), and the lock lifts with the applied read.
          const nSaid = said.length;
          await q.evaluate(() => {
            const W = window.__w;
            W.writeHold = new Promise(r => (W.release = r));
          });
          await q.click(`.adm-gcard[data-g="${fid}"] [data-grx][data-e="settings@instance:imr"]`);
          await q.evaluate(() => (location.hash = '#players/list'));
          await q.waitForSelector('.adm-urow', {timeout: 20000}).catch(() => {});
          await q.click('[data-uopen="Ana Demo"]');
          const optOff = () =>
            q.evaluate(id => {
              const s = document.querySelector('[data-ugadd="Ana Demo"]'),
                o = s && [...s.options].find(x => x.value === id);
              return o ? s.disabled || o.disabled : 'none';
            }, fid);
          const nW = (await lockOf()).w.length;
          if ((await optOff()) !== true) fails.push(`${w}px rights groups: last right on its way, the group's option is on in the list`);
          await q.evaluate(id => {
            const s = document.querySelector('[data-ugadd="Ana Demo"]');
            s.value = id;
            s.dispatchEvent(new Event('change', {bubbles: true}));
          }, fid);
          L = await lockOf();
          if (L.w.length !== nW || said.length !== nSaid)
            fails.push(`${w}px rights groups: last right on its way, a join went out ${JSON.stringify({w: L.w, said: said.slice(nSaid)})}`);
          await q.evaluate(() => window.__w.release());
          await q
            .waitForFunction(
              () => {
                const s = document.querySelector('[data-ugadd="Ana Demo"]');
                return s && !s.disabled;
              },
              fid,
              {timeout: 20000}
            )
            .catch(() => {});
          await calm();
          if ((await optOff()) !== false) fails.push(`${w}px rights groups: last right done, the group's option is still off in the list`);
          await q.click('[data-uopen="Ana Demo"]'); // her bar closed again, for the check below
          // One Groups write at a time, of any kind: a player added to the empty group Fieldwork (no right, an ordinary
          // write) on its way, then a first right offered: the control is off, a change dispatched at it sends nothing,
          // so the player never joins a group that carries rights unasked. When the write and the applied read are in,
          // the control is on again.
          await q.evaluate(() => {
            location.hash = '#players/groups';
            const W = window.__w;
            W.writeHold = new Promise(r => (W.release = r));
          });
          await q.waitForSelector(`.adm-gcard[data-g="${fid}"] [data-gjoin]`, {timeout: 20000}).catch(() => {});
          await calm();
          const nW2 = (await lockOf()).w.length;
          await q.selectOption(`.adm-gcard[data-g="${fid}"] [data-gjoin]`, {label: 'Dio Demo'});
          const addOff = () =>
            q.evaluate(id => {
              const s = document.querySelector(`.adm-gcard[data-g="${id}"] [data-gradd]`);
              return s ? s.disabled : 'none';
            }, fid);
          if ((await addOff()) !== true) fails.push(`${w}px rights groups: a join on its way, the first right is offered`);
          await q.evaluate(id => {
            const s = document.querySelector(`.adm-gcard[data-g="${id}"] [data-gradd]`);
            s.value = 'players@instance:imr';
            s.dispatchEvent(new Event('change', {bubbles: true}));
          }, fid);
          L = await lockOf();
          if (L.w.length !== nW2 + 1 || L.max !== 1)
            fails.push(`${w}px rights groups: a join on its way, a second request ${JSON.stringify({w: L.w.slice(nW2), max: L.max})}`);
          await q.evaluate(() => window.__w.release());
          // done: Dio is in, the group has members, so it offers no right (Code.gs 'members'), and its controls are on
          const xOn = () =>
            q.evaluate(id => (x => !!x && !x.disabled)(document.querySelector(`.adm-gcard[data-g="${id}"] [data-ugout="Dio Demo"]`)), fid);
          await q
            .waitForFunction(id => (x => x && !x.disabled)(document.querySelector(`.adm-gcard[data-g="${id}"] [data-ugout]`)), fid, {
              timeout: 20000
            })
            .catch(() => {});
          await calm();
          g = await page();
          const F3 = g.cards.find(c => /^Fieldwork/.test(c.n)) || {rights: ['?']};
          if (!(await xOn()) || F3.rights.length || !/make a new group/.test(F3.none) || (await lockOf()).w.length !== nW2 + 1)
            fails.push(`${w}px rights groups: a join done ${JSON.stringify({F3, w: (await lockOf()).w.slice(nW2)})}`);
          await q.click(`.adm-gcard[data-g="${fid}"] [data-ugout="Dio Demo"]`); // Dio out again, for the checks below
          await q
            .waitForFunction(id => (s => s && !s.disabled)(document.querySelector(`.adm-gcard[data-g="${id}"] [data-gradd]`)), fid, {
              timeout: 20000
            })
            .catch(() => fails.push(`${w}px rights groups: Dio out, the group never offered a right again`));
          await calm();
          // The player's bar: the rights group's chip carries the key, a line sums up the rights; a merge asks with the plan
          await q.goto(base + 'admin.html?demo#players/list');
          await q.waitForSelector('.adm-urow', {timeout: 20000}).catch(() => {});
          await calm();
          await q.click('[data-uopen="Ana Demo"]');
          await calm();
          const b = await q.evaluate(() => ({
            keys: [...document.querySelectorAll('.adm-ubar .adm-gchip')]
              .filter(c => c.querySelector('.adm-gkey'))
              .map(c => c.textContent.replace('Carries rights', '').replace(/Remove$/, '')),
            line: (document.querySelector('.adm-ubar .adm-urights') || {}).textContent || '',
            wide: document.documentElement.scrollWidth > document.documentElement.clientWidth
          }));
          if (b.keys.join('|') !== 'Trainers' || b.line !== 'Rights: host live games; cohorts' || b.wide)
            fails.push(`${w}px rights groups: the player's bar ${JSON.stringify(b)}`);
          if (process.env.SHOTS)
            for (const th of ['light', 'dark']) {
              await q.evaluate(t => (document.documentElement.dataset.theme = t), th);
              const el = await q.$('.adm-ubar');
              if (el) await el.screenshot({path: require('path').join(process.env.SHOTS, `rights-bar-${w}-${th}.png`)});
            }
          await q.evaluate(() => (document.documentElement.dataset.theme = 'light'));
          await q.selectOption('.adm-ubar [data-umerge="Ana Demo"]', {label: 'Carla Demo'});
          await calm();
          const m = said.find(s => s.startsWith('confirm: Merge "Ana Demo" into "Carla Demo"?')) || '';
          if (
            !(await sent('mergePlan')) ||
            !m.includes('"Carla Demo" joins: Staff.') ||
            !m.includes('"Ana Demo" leaves, its rights not moved: Trainers (Host live games, Cohorts).') ||
            !m.includes('"Ana Demo" leaves the admin list.')
          )
            fails.push(`${w}px rights groups: the merge warning ${JSON.stringify(m)}`);
        } catch (e) {
          fails.push(`${w}px rights groups: ${String(e.message).split('\n')[0]}`);
        }
        await q.close();
      }
      // A very long name never widens the table on a phone (Pierre, 2026-11-03): only the Name column grows, up to its cap
      // (admin.css --cut), the name ends in "…" and its title holds it whole.
      if (w === 390) {
        const size = () =>
          p.evaluate(() => {
            const t = document.querySelector('.adm-utbl'),
              th = t.querySelector('thead tr:last-child th'); // the Name column (the row above names the column groups)
            return {table: t.offsetWidth, name: th.offsetWidth, cap: 9 * parseFloat(getComputedStyle(t).fontSize) + 12 + 1};
          });
        const LONG = 'Bartholomew Alexander Montgomery-Fitzgerald Demo LongName-60';
        const before = await size();
        // A player with that name (the table only: renaming moved to Archive, which takes the record out of it).
        await p.evaluate(n => {
          USERS.users.find(u => u.name === 'Carla Demo').name = n;
          render();
        }, LONG);
        await p.waitForFunction(n => document.querySelector(`[data-uopen="${n}"]`), LONG, {timeout: 10000}).catch(() => {});
        const after = await size(),
          cut = await p
            .$eval(`.adm-urow[data-uopen="${LONG}"] .adm-cut`, b => ({title: b.title, cut: b.scrollWidth > b.clientWidth}))
            .catch(() => null);
        if (LONG.length !== 60 || after.name > after.cap || after.table - before.table > after.name - before.name + 1)
          fails.push(`${w}px Players: a 60-character name widened the table (${JSON.stringify({before, after})})`);
        if (!cut || !cut.cut || !cut.title.startsWith(LONG))
          fails.push(`${w}px Players: the 60-character name is not cut with its title (${JSON.stringify(cut)})`);
        await p.evaluate(n => {
          USERS.users.find(u => u.name === n).name = 'Carla Demo';
          render();
        }, LONG);
      }
      if (once) {
        // Once: merge and delete.
        await p.click('[data-uopen="mara demo2"]');
        await settle();
        await p.selectOption('[data-umerge="mara demo2"]', 'Mara Demo');
        await p
          .waitForFunction(() => !/mara demo2/.test(document.getElementById('view').innerText), null, {timeout: 10000})
          .catch(() => {});
        if (/mara demo2/.test(await text())) fails.push(`${w}px Users: merge did not remove "mara demo2"`);
        await p.click('[data-uopen="Test Demo"]');
        await settle();
        await p.click('[data-udel="Test Demo"]');
        await settle();
        // Sheet v55 (Pierre, 2026-11-05, Q89): two named choices, no default.
        const two = await p.evaluate(() => ({
          all: !!document.querySelector('[data-udel-all="Test Demo"]:not([disabled])'),
          keep: !!document.querySelector('[data-udel-keep="Test Demo"]:not([disabled])'),
          focus: !!(document.activeElement && document.activeElement.matches('[data-udel-all], [data-udel-keep]'))
        }));
        if (!two.all || !two.keep || two.focus)
          fails.push(`${w}px Users: delete does not offer its two named choices (${JSON.stringify(two)})`);
        await p.click('[data-udel-all="Test Demo"]');
        await p.waitForFunction(() => !/Test Demo/.test(document.getElementById('view').innerText), null, {timeout: 10000}).catch(() => {});
        if (/Test Demo/.test(await text())) fails.push(`${w}px Users: delete did not remove "Test Demo"`);
      }
      // A player's journey (admin-journey.js), opened from their row: numbers, both curves, the genera in the order met.
      await p.click('[data-uopen="Ana Demo"]');
      await settle();
      await p.click('.adm-udet a[href^="#coral/players/list/journey/"]');
      await settle();
      const jo = await p.evaluate(() => {
        const v = document.getElementById('view'),
          met = [...v.querySelectorAll('.adm-jtbl tbody tr td:nth-child(3)')].map(td => Number((td.textContent.match(/#(\d+)/) || [])[1]));
        return {
          h: (v.querySelector('h2') || {}).textContent,
          charts: v.querySelectorAll('svg.adm-jl path').length,
          rows: met.length,
          ordered: met.every((x, i) => !i || x > met[i - 1]),
          lists: /Easiest for them/i.test(v.innerText) && /Hardest for them/i.test(v.innerText),
          tab: (document.querySelector('#subnav [aria-pressed="true"]') || {}).textContent,
          // Chart labels at 12 px at least as rendered (--fs-xs, never scaled down by the viewBox; Codex review #351).
          small: [...v.querySelectorAll('svg.adm-jl')].some(
            s => (s.clientWidth / s.viewBox.baseVal.width) * parseFloat(getComputedStyle(s.querySelector('text')).fontSize) < 11.9
          )
        };
      });
      if (jo.h !== 'Ana Demo' || jo.charts < 3 || !jo.rows || !jo.ordered || !jo.lists || jo.tab !== 'List' || jo.small)
        fails.push(`${w}px journey: ${JSON.stringify(jo)}`);
      // The level curve (REE-459): the Elo after each answer with its 95% band, drawn once its replay is done (its points:
      // tests/journeylevel.test.js).
      await p.waitForSelector('#view [data-jlevel] svg.adm-jl path.lvcurve', {timeout: 15000}).catch(() => {});
      const jl = await p.evaluate(() => {
        const v = document.getElementById('view'),
          s = v.querySelector('[data-jlevel] svg.adm-jl'),
          elo = v.querySelector('.adm-kpis .adm-elo');
        return {
          line: !!(s && s.querySelector('path.lvcurve')),
          band: !!(s && s.querySelector('path.lvband')),
          waiting: /Replaying the level/.test(v.innerText),
          key: /Level\s+Elo\s*95% margin/.test(v.innerText),
          kpi: !!elo
        };
      });
      if (!jl.line || !jl.band || jl.waiting || !jl.key || !jl.kpi) fails.push(`${w}px journey level chart: ${JSON.stringify(jl)}`);
      if (once) {
        // Once: the journey's cards, learned genera, Carla's, sorts, sheets opened; Errors & feedback; To do › Reports.
        // The first-meeting cards from the player's saved progress (userData): Ana's first cards and single cards; Carla
        // opened all from the offer card (an orange line on the genera chart).
        await p
          .waitForFunction(() => /First cards/.test(document.getElementById('view').innerText), null, {timeout: 10000})
          .catch(() => {});
        const cards = await p.evaluate(() => ({
          t: (document.querySelector('.adm-jcards') || {}).innerText || '',
          col: [...document.querySelectorAll('.adm-jtbl tbody tr td:nth-child(2)')].map(td => td.textContent.trim())
        }));
        // Learned genera (from the saved progress): a tag in the list, a ★ on the genera chart; the games with their modes.
        const lrn = await p.evaluate(() => ({
          tags: document.querySelectorAll('.adm-jtbl .adm-jlearn').length,
          stars: document.querySelectorAll('svg.adm-jl text.s').length,
          games:
            [...document.querySelectorAll('#view td')].some(td => td.textContent === 'Quiz') &&
            /Look-alike duels/.test(document.getElementById('view').innerText)
        }));
        if (!lrn.tags || !lrn.stars || !lrn.games) fails.push(`${w}px journey learned / games: ${JSON.stringify(lrn)}`);
        if (!/First cards/.test(cards.t) || !cards.col.includes('first cards') || !cards.col.some(x => /^#\d+/.test(x)))
          fails.push(`${w}px journey cards (Ana): ${JSON.stringify(cards).slice(0, 300)}`);
        await go('players/list/journey/' + encodeURIComponent('Carla Demo'));
        await p
          .waitForFunction(() => /Opened all genera/.test(document.getElementById('view').innerText), null, {timeout: 10000})
          .catch(() => {});
        const carla = await p.evaluate(() => ({
          t: (document.querySelector('.adm-jcards') || {}).innerText || '',
          line: !!document.querySelector('svg.adm-jl line.o'),
          // Her Cards in her own local time (the demo's Paris, UTC+1: sheet v44's offset), whatever this browser's zone:
          // each time as Intl writes its instant in that zone.
          local: [...document.querySelectorAll('.adm-jcards .adm-jt')].map(s => [
            s.title,
            s.textContent ===
              new Intl.DateTimeFormat([], {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
                hourCycle: 'h23',
                timeZone: 'Etc/GMT-1'
              }).format(new Date(Number(s.dataset.t)))
          ])
        }));
        if (
          !/Opened all genera after answer 40.*offer card/.test(carla.t) ||
          !/Kept all genera when asked after answer 70/.test(carla.t) ||
          !carla.line ||
          carla.local.length < 3 ||
          carla.local.some(([u, ok]) => u !== 'UTC+1' || !ok)
        )
          fails.push(`${w}px journey (Carla): ${JSON.stringify(carla)}`);
        await go('players/list/journey/' + encodeURIComponent('Ana Demo'));
        await p.click('[data-jsort="hard"]');
        await settle();
        const firstHard = await p.$eval('.adm-jtbl tbody tr td:nth-child(6)', td => td.textContent);
        if (!/-|–/.test(firstHard)) fails.push(`${w}px journey: hardest first starts at ${firstHard}`);
        // Genus sheets opened (sheet v30 'pages', the demo's Pages tab, under the player's anonymous id): Ana's 9 sheets, the
        // first opened before it was asked, from Learn; Dio opened none; one device not signed in opened one.
        const jsheets = () =>
          p
            .waitForFunction(
              () => /visits? recorded|None opened|No visit/.test((document.querySelector('[data-jsheets]') || {}).innerText || ''),
              null,
              {
                timeout: 10000
              }
            )
            .catch(() => {})
            .then(() =>
              p.evaluate(() => {
                const s = document.querySelector('[data-jsheets]');
                return s ? {rows: s.querySelectorAll('tbody tr').length, t: s.innerText.replace(/\s+/g, ' ')} : null;
              })
            );
        const sa = await jsheets();
        if (
          !sa ||
          sa.rows !== 9 ||
          !/before asked/.test(sa.t) ||
          !/after asked/.test(sa.t) ||
          !/Learn/.test(sa.t) ||
          !/4 visits recorded/.test(sa.t) ||
          !/most time on Quiz 52 min \(13×\), Genus sheets 3 min \(9×\)/.test(sa.t) ||
          /\(Fish\)/.test(sa.t) || // the corals' list holds the corals' pages only: a fish page is the fish journey's (jPagesOf)
          /practice\.quiz|learn\.(units|sheet)\b/.test(sa.t) // never a raw page key
        )
          fails.push(`${w}px journey sheets (Ana): ${JSON.stringify(sa)}`);
        await go('players/list/journey/' + encodeURIComponent('Dio Demo'));
        const sd = await jsheets();
        if (!sd || sd.rows || !/None opened/.test(sd.t)) fails.push(`${w}px journey sheets (Dio): ${JSON.stringify(sd)}`);
        await go('players/list');
        const anonIds = await p.$$eval('a[href^="#coral/players/list/anon/"]', L => [
          ...new Set(L.map(a => a.getAttribute('href').slice('#coral/players/list/anon/'.length)))
        ]);
        const anonSheets = [];
        for (const id of anonIds) {
          await go('players/list/anon/' + id);
          const x = await jsheets();
          anonSheets.push(x ? x.rows : -1);
        }
        if (anonSheets.filter(n => n === 1).length !== 1 || anonSheets.some(n => n > 1))
          fails.push(`${w}px anonymous journeys' sheets: ${JSON.stringify(anonSheets)}`);

        // To do › Alerts (the sheet's Alerts tab, Code.gs readAlerts_; ROADMAP "Security follow-ups"): the demo's lines of
        // the last 30 days, newest first, counted by kind, the older one left out; the same page on the fish side (every
        // subject's).
        {
          const q = await p.context().newPage();
          q.on('pageerror', e => fails.push(`${w}px Alerts page error: ${e.message}`));
          const seen = () =>
            q
              .waitForSelector('.adm-alerts tbody tr', {timeout: 20000})
              .catch(() => {})
              .then(() =>
                q.evaluate(() => ({
                  rows: [...document.querySelectorAll('.adm-alerts tbody tr')].map(tr => tr.cells[1].textContent),
                  kpis: [...document.querySelectorAll('#view .adm-kpis > div')].map(
                    d => d.firstChild.textContent + ' ' + d.lastChild.textContent
                  ),
                  wide: document.documentElement.scrollWidth > innerWidth + 1
                }))
              );
          const want = [
            'limit reached: a:demoanon07 (600 per 6 h)',
            'limit reached: n:Dm0Ab3Xy (3000 per 6 h)',
            'photos not of the unit shown: Dm9Xk2Lk (4 of 10 answers)',
            'limit reached: newacct (40 per 6 h)',
            'left out of the statistics: device Dm1Wc8Rt signed in as Dm0Ab3Xy, left out too'
          ];
          await q.goto(base + 'admin.html?demo#coral/inbox/todo/alerts');
          let a1 = await seen();
          if (
            JSON.stringify(a1.rows) !== JSON.stringify(want) ||
            JSON.stringify(a1.kpis) !== JSON.stringify(['3 Limits reached', '1 Photos of another unit', '1 Left out, signed in']) ||
            a1.wide
          )
            fails.push(`${w}px Alerts: ${JSON.stringify(a1)}`);
          await q.evaluate(() => (location.hash = '#fish/inbox/todo/alerts'));
          await q.waitForFunction(() => location.hash === '#fish/inbox/todo/alerts', null, {timeout: 5000}).catch(() => {});
          a1 = await seen();
          if (JSON.stringify(a1.rows) !== JSON.stringify(want)) fails.push(`${w}px fish Alerts: ${JSON.stringify(a1)}`);
          await q.close();
        }
        // The infrastructure card above the Alerts list (Code.gs readInfra_; docs/PAGES.md "Infrastructure health"): the
        // demo's made-up numbers, the cells (74% of 10 million) flagged and the Answers tab (39%) not, the old-app row (a count,
        // never flagged), then Pages (42%) and R2 (10%) from GitHub, no horizontal scroll (this block runs once, at 1280; the 390 px look is checked by eye: rule
        // W17).
        {
          const q = await p.context().newPage();
          q.on('pageerror', e => fails.push(`${w}px Infrastructure page error: ${e.message}`));
          await q.goto(base + 'admin.html?demo#coral/inbox/todo/alerts');
          await q.waitForSelector('.adm-infra tbody tr', {timeout: 20000}).catch(() => {});
          const i1 = await q.evaluate(() => ({
            rows: [...document.querySelectorAll('.adm-infra tbody tr')].map(
              tr => [...tr.cells].map(c => c.textContent).join(' | ') + (tr.className ? ' [' + tr.className + ']' : '')
            ),
            wide: document.documentElement.scrollWidth > innerWidth + 1
          }));
          if (
            i1.rows.length !== 8 ||
            !/^Pages site \| 0\.42 GB of 1\.00 GB \| 42%$/.test(i1.rows[6]) ||
            !/^R2 storage \| 5\.10 GB of 50\.00 GB · by hand \d{4}-\d{2}-\d{2} \| 10%$/.test(i1.rows[7]) ||
            !/^Old apps \| 0 old of 400 today · 1 old of 1141 in 14 days · counting since \d{4}-\d{2}-\d{2} \|\s*$/.test(i1.rows[4]) ||
            !/^p90 save \| 0\.9 s · 9800 calls, 7 days \| 18%$/.test(i1.rows[3]) ||
            !/^Sheet cells \| 7\.40 M of 10\.00 M · 31 tabs \| 74% ! \[adm-warn\]$/.test(i1.rows[0]) ||
            !/^Answers tab \| 41000 rows × 18 columns · 3\.90 M cells \| 39%$/.test(i1.rows[1]) ||
            !/^p90 read Answers \| 2\.1 s · 1200 calls, 7 days \| 42%$/.test(i1.rows[2]) ||
            !/^pCloud backup \| saved 3 days ago \|\s*$/.test(i1.rows[5]) ||
            i1.wide
          )
            fails.push(`${w}px Infrastructure: ${JSON.stringify(i1)}`);
          await q.close();
        }
        // The answer log read lean (admin.js leanIn; Code.gs answers_ with lean; core.js rowsPack): the demo sends the lean
        // form; the log the admin holds is the plain reply's rows (the demo's reply asked both ways in the page), and
        // Activity draws it.
        {
          {
            const q = await p.context().newPage();
            q.on('pageerror', e => fails.push(`${w}px lean answer log page error: ${e.message}`));
            await q.goto(base + 'admin.html?demo#coral/players/activity');
            await q
              .waitForFunction(() => ANS && ANS.all && ANS.all.length && document.querySelector('#view .adm-kpis'), null, {timeout: 30000})
              .catch(() => {});
            const r = await q.evaluate(async () => {
              const ask = lean =>
                fetch(SYNC_URL, {method: 'POST', body: JSON.stringify({readAnswers: 1, token: TOKEN, ...(lean ? {lean: 1} : {})})}).then(
                  x => x.json()
                );
              const a = await ask(0),
                b = await ask(1),
                back = b.lean ? rowsUnpack(b.lean) : b.rows;
              return {
                lean: !!b.lean && !b.rows,
                same: JSON.stringify(back) === JSON.stringify(a.rows),
                held: !!ANS && !ANS.old && JSON.stringify(ANS.all) === JSON.stringify(a.rows.filter(x => !winkRow(x))),
                n: ANS && ANS.all ? ANS.all.length : 0
              };
            });
            if (!r.lean || !r.same || !r.held || !r.n) fails.push(`${w}px lean answer log: ${JSON.stringify(r)}`);
            await q.close();
          }
        }
        // To do › Reports lists the demo reports; Activity shows the demo players' answers.
        // Errors & feedback (sheet v19 events): the one-tap answers, app errors, photos, saves, from the demo's made-up events.
        await go('inbox/todo/errors');
        await p
          .waitForFunction(() => /Saves that failed/i.test(document.getElementById('view').innerText), null, {timeout: 10000})
          .catch(() => {});
        const evt = await text();
        if (!/About right/i.test(evt) || !/reading 'views'/.test(evt) || !/Saves that failed/i.test(evt))
          fails.push(`${w}px Errors & feedback: demo events missing`);
        // One-tap questions (core.js PULSEQ): every item of the bank under its wording, its answers counted by level band
        // and by mode as the demo's rows say (rows with no item id are the first item's), and the common scales table.
        const pq = await p.evaluate(() => {
          const since = Date.now() - 30 * 864e5,
            R = EVS.rows.filter(r => r[3] === 'pulse' && r[1] >= since),
            tb = document.querySelector('.adm-pitems'),
            heads = [...tb.querySelectorAll('thead th')].map(th => th.textContent),
            col = t => heads.indexOf(t),
            cell = (q, label, c) => {
              const body = [...tb.tBodies].find(b => b.querySelector('.adm-pq th').firstChild.textContent.trim() === q);
              const row = body && [...body.rows].find(tr => tr.cells[0].textContent === label);
              return row ? parseInt(row.cells[c].textContent, 10) || 0 : -1;
            },
            bandOf = lv => (lv < -0.5 ? 'Beginner' : lv < 0.5 ? 'Middle' : 'Strong'),
            bad = [];
          for (const it of PULSEQ)
            for (const [k, t] of it.a) {
              const L = R.filter(r => (r[5] || PULSE0) === it.id && r[4] === k),
                want = {
                  All: L.length,
                  Beginner: L.filter(r => bandOf(JSON.parse(r[7]).lv) === 'Beginner').length,
                  Strong: L.filter(r => bandOf(JSON.parse(r[7]).lv) === 'Strong').length,
                  Quiz: L.filter(r => JSON.parse(r[7]).m === 'quiz').length,
                  Duel: L.filter(r => JSON.parse(r[7]).m === 'quiz-duel').length
                };
              for (const [h, n] of Object.entries(want))
                if (cell(it.q, t, col(h)) !== n) bad.push(`${it.q} ${t} ${h}: ${cell(it.q, t, col(h))} ≠ ${n}`);
            }
          // The response under each item (2026-11-03): shown, Not now, and no answer = shown − answered − Not now, counted
          // over the rows with an item id, by band and mode as above.
          const codes = new Set(PULSEQ.flatMap(it => it.a.map(a => a[0])));
          let ign = 0;
          for (const it of PULSEQ) {
            const L = R.filter(r => r[5] === it.id),
              per = f => {
                const C = L.filter(r => f(JSON.parse(r[7]))),
                  sh = C.filter(r => r[4] === PULSE_SHOWN).length,
                  an = C.filter(r => codes.has(r[4])).length,
                  sk = C.filter(r => r[4] === PULSE_SKIP).length;
                return {Shown: sh, 'Not now': sk, 'No answer': Math.max(0, sh - an - sk)};
              },
              cols = {All: () => true, Beginner: d => bandOf(d.lv) === 'Beginner', Duel: d => d.m === 'quiz-duel'};
            for (const [h, f] of Object.entries(cols))
              for (const [label, n] of Object.entries(per(f))) {
                if (h === 'All' && label === 'No answer') ign += n;
                if (cell(it.q, label, col(h)) !== n) bad.push(`${it.q} ${label} ${h}: ${cell(it.q, label, col(h))} ≠ ${n}`);
              }
          }
          const sc = document.querySelector('.adm-pscale');
          return {
            heads,
            bad,
            ign,
            scale:
              !!sc &&
              /Difficulty/.test(sc.textContent) &&
              /Feel/.test(sc.textContent) &&
              /Beginner/.test(sc.textContent) &&
              /Shown/.test(sc.textContent) &&
              /Answered/.test(sc.textContent),
            title: document.querySelector('.adm-pulse h3')?.textContent || ''
          };
        });
        if (
          !pq.scale ||
          !/One-tap questions/i.test(pq.title) ||
          ['All', 'Beginner', 'Middle', 'Strong', 'Quiz', 'Duel'].some(h => !pq.heads.includes(h)) ||
          pq.bad.length ||
          !pq.ign
        )
          fails.push(`${w}px Errors & feedback, one-tap questions: ${JSON.stringify(pq)}`);
        // Load times (sheet v21): the demo's three visits, their median line and the CDN server.
        if (!/Load times/i.test(evt) || !/640 kbit\/s/.test(evt) || !/MNL/.test(evt))
          fails.push(`${w}px Errors & feedback: load times missing`);
        // Keys come from anyone's device: "__proto__" as a photo or a message must not break the page (Codex review #343).
        const proto = await p.evaluate(() => {
          EVS.rows.unshift(
            ['protox', Date.now(), 'devx', 'photo', '__proto__', '', 'quiz', '', '1', 'x'],
            ['protoy', Date.now(), 'devx', 'err', '__proto__', '', 'quiz', '', '1', 'x']
          );
          try {
            renderEvents();
            return /__proto__/.test(document.getElementById('view').innerText);
          } catch (e) {
            return e.message;
          }
        });
        if (proto !== true) fails.push(`${w}px Errors & feedback with a "__proto__" event: ${proto}`);
        await go('inbox/todo/reports');
        if (!/Demo report/.test(await text())) fails.push(`${w}px To do › Reports: demo reports missing`);
        // Sheet v55: a report an account deleted with its answers kept left behind reads "From a removed account", no id.
        if (!/From a removed account/.test(await text()) || /~deleted/.test(await text()))
          fails.push(`${w}px To do › Reports: a removed account's report is not shown as such`);
        // A fish report (Codex review #442) on the fish side (Q309, rule A4: the reports follow the Corals | Fish switch): the
        // fish entry by its IMR name and its iNaturalist photo, not an empty tile; none of the fish reports on the corals' side.
        if (/Demo fish/.test(await text())) fails.push(`${w}px To do › Reports: a fish report on the corals' side`);
        await go('fish/inbox/todo/reports');
        {
          const fr = await p
            .waitForFunction(
              () => {
                const c = [...document.querySelectorAll('.adm-rep')].find(x => /Demo fish report: not a/.test(x.textContent));
                const im = c && c.querySelector('.adm-tile img');
                return c && im && /Damselfishes \(fish\)/.test(c.textContent) ? im.getAttribute('src') : false;
              },
              null,
              {timeout: 10000}
            )
            .then(h => h.jsonValue())
            .catch(() => null);
          // Its photo on R2 (or its original once R2 failed): the reference photo the demo report names.
          if (!fr || !/10243932/.test(fr)) fails.push(`${w}px To do › Reports: the fish report has no fish name or photo (${fr})`);
        }
        await reportsBar();
      }
      // Codex review #987: a reported photo of another subject with its own files (core.js SUBJECTS admin files; the sea
      // slugs) showed as "missing". On its side, at every width: its tile with the photo from its game file's source (a remote
      // original stays remote), its family, the species it is identified as and its credits; with its Photos › Tree (the sea
      // slugs' since 2026-11-17) every photo tool of its Tree (they act on its own part of the curation) and its unit's link
      // and Open, else no tool and no link to pages it does not have; its reporter's Journey under its prefix; Enlarge
      // shows the identification and the credits; the report on no other side; no sideways scroll.
      const MORE = await p.evaluate(() =>
        SUBJECTS.filter(S => S.sheets && S.admin.files && S !== FISHS).map(S => ({
          id: S.id,
          hash: S.hash,
          one: S.one,
          tree: hasPage(S, TREE)
        }))
      );
      if (!MORE.length) fails.push(`${w}px To do › Reports: no third subject with its files to check`);
      for (const X of MORE) {
        const note = `Demo report: not this ${X.one} (${X.id}).`;
        await go(X.hash + 'inbox/todo/reports');
        const r = await p
          .waitForFunction(
            note => {
              const c = [...document.querySelectorAll('#view .adm-rep')].find(x => x.textContent.includes(note)),
                t = c && c.querySelector('.adm-tile'),
                im = t && t.querySelector('img');
              if (!im) return false;
              const S = SUBJECTS.find(s => UNITA[s.id] && UNITA[s.id].ph[t.dataset.f]),
                ph = S && UNITA[S.id].ph[t.dataset.f];
              return {
                id: c.dataset.rep,
                f: t.dataset.f,
                src: im.getAttribute('src'),
                // The admin's tile keeps the photo's online source, on R2 or not (#1006; the R2 step is on since Q387).
                want: ph && ph.src ? ph.src.replace('/original.', '/medium.') : '',
                fam: ph && UNITA[S.id].gen[ph.entry].name,
                t: ph && ph.t,
                a: ph && ph.a,
                cap: t.querySelector('figcaption').textContent,
                head: c.querySelector('.adm-rephead').textContent,
                tools: t.querySelectorAll('[data-fu],[data-act]:not([data-act="zoomx"])').length,
                missing: /missing/.test(c.textContent),
                unit: !!c.querySelector('[data-ru]'),
                links: [...c.querySelectorAll('a.adm-gen')].length,
                journey: (c.querySelector('[data-rj]') || {}).getAttribute?.('href') || ''
              };
            },
            note,
            {timeout: 15000}
          )
          .then(h => h.jsonValue())
          .catch(() => null);
        if (
          !r ||
          !r.want ||
          // with its Tree, the tile of its Tree (its file on R2, else its original; its credits on Enlarge, below)
          (X.tree ? !r.src : r.src !== r.want) ||
          !r.cap.includes(r.fam) ||
          !r.cap.includes(r.t) ||
          (!X.tree && !r.cap.includes(r.a)) ||
          !r.head.includes(r.fam) ||
          !r.tools !== !X.tree ||
          r.missing ||
          r.unit !== X.tree ||
          !r.links !== !X.tree ||
          r.journey !== '#' + X.hash + 'players/list/journey/Ana%20Demo'
        )
          fails.push(`${w}px To do › Reports, ${X.id}: its reported photo ${JSON.stringify(r)}`);
        else {
          await p.click(`#view .adm-rep[data-rep="${r.id}"] .adm-tile :is([data-act="zoomx"], [data-fu="zoom"])`);
          const lb = await p
            .waitForFunction(() => {
              const l = document.getElementById('lightbox');
              return !!l && !l.hidden && (l.querySelector('.lb-cap') || {}).textContent;
            })
            .then(h => h.jsonValue())
            .catch(() => '');
          if (!lb.includes(r.fam) || !lb.includes(r.t) || !lb.includes(r.a) || !lb.includes(r.f))
            fails.push(`${w}px To do › Reports, ${X.id}: its photo enlarged reads "${lb}"`);
          if (w === 390) await shot(`report-${X.id}-zoom-390`, '#lightbox');
          await p.click('#lightbox [data-x]').catch(() => {});
          if (w === 390) await shot(`report-${X.id}-390`, `#view .adm-rep[data-rep="${r.id}"]`);
        }
        const sx = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (sx > 1) fails.push(`${w}px To do › Reports (${X.id}): ${sx}px of horizontal scroll`);
        for (const other of ['', 'fish/']) {
          await go(other + 'inbox/todo/reports');
          if ((await text()).includes(note)) fails.push(`${w}px To do › Reports (${other || 'corals'}): the ${X.id} report shown there`);
        }
      }
      // One action bar on every report (Q309), at every width: its status (Done, Stand-by, Dismiss), on one card, never
      // wider than it, on both sides.
      for (const side of ['', 'fish/']) {
        await go(side + 'inbox/todo/reports');
        const bar = await p.evaluate(() =>
          [...document.querySelectorAll('#view .adm-rep')].map(c => {
            const b = c.querySelector('.adm-repbar'),
              r = c.getBoundingClientRect();
            return {
              id: c.dataset.rep,
              st: b ? [...b.querySelectorAll('[data-rst]')].map(x => x.dataset.rst).join() : '',
              wide: !!b && (b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().right > r.right + 1),
              out: r.right > innerWidth + 1
            };
          })
        );
        const bad = bar.filter(x => x.st !== 'done,wait,drop' || x.wide || x.out);
        if (bar.length < 3 || bad.length)
          fails.push(`${w}px To do › Reports (${side || 'corals'}): action bars ${JSON.stringify(bad)} of ${bar.length}`);
        const sx = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (sx > 1) fails.push(`${w}px To do › Reports (${side || 'corals'}): ${sx}px of horizontal scroll`);
      }
      // A "Several fish species" report (Pierre, 2026-11-09, Q309): its reason in the fish's words, never "Several corals"; its
      // photo in play carries every tool of its family's page (the same buttons, the same tag rows once Tags is open), and
      // its count set to Others from the report writes the draft exactly as from the family page: the tag, and the photo out
      // of play (rule P3) in the same Undo step. A coral report reads "Several corals".
      await go('fish/inbox/todo/reports');
      await fishMulti(id => `#view .adm-rep[data-rep="${id}"]`);
      await go('inbox/todo/reports');
      // The coral report listed in reports-handled.json is on no page of Reports, whatever its status, and in no fold (Pierre,
      // 2026-11-29; its reason reads "Several corals": tests/reports.test.js).
      const cw = await p.evaluate(() => {
        const v = document.getElementById('view');
        return {
          card: !!v.querySelector('.adm-rep[data-rep="demorep1"]'),
          fold: !!v.querySelector('.adm-repspr'),
          text: /two colonies|Handled in a PR|handled in #/.test(v.innerText)
        };
      });
      if (cw.card || cw.fold || cw.text) fails.push(`${w}px To do › Reports, corals: a handled report is shown ${JSON.stringify(cw)}`);
      // Pierre's own Dismiss on a handled report leaves it nowhere either: the draft's status never brings it back.
      const back = await p.evaluate(() => {
        DRAFT.reps = {...(DRAFT.reps || {}), demorep1: 'drop'};
        render();
        const v = document.getElementById('view'),
          r = {
            card: !!v.querySelector('.adm-rep[data-rep="demorep1"]'),
            n: repsOpen().some(x => x[0] === 'demorep1') || repsOf().some(x => x[0] === 'demorep1')
          };
        delete DRAFT.reps.demorep1;
        if (!Object.keys(DRAFT.reps).length) delete DRAFT.reps;
        render();
        return r;
      });
      if (back.card || back.n) fails.push(`${w}px To do › Reports, corals: a handled report Dismissed is shown ${JSON.stringify(back)}`);
      if (w === 390) await shot('report-coral-390', '#view .adm-rep[data-rep="demorep0"]');
      // Health's photos everyone misses: the genus page's tile, one a row on a phone, never wider than the page.
      await go('inbox/todo/health');
      const hw = await p
        .waitForFunction(
          () => {
            const t = document.querySelector('[data-health="photos"] .adm-tile [data-act="remove"]');
            return t ? String(document.documentElement.scrollWidth - innerWidth) : false;
          },
          null,
          {timeout: 30000}
        )
        .then(async h => +(await h.jsonValue()))
        .catch(() => null);
      if (hw === null || hw > 1)
        fails.push(`${w}px Health: photos everyone misses without their genus page's tools, or ${hw}px of sideways scroll`);
      if (w === 390) await shot('health-coral-390', '[data-health="photos"] .adm-tile');
    }
    // A fish photo's tools from a report and from its family's page (Q309): one tile, one draft. At both widths.
    async function fishMulti(card) {
      const why = await p.evaluate(c => (document.querySelector(c + ' .adm-repwhy') || {}).textContent, card('demorep11'));
      if (why !== 'Several fish species') fails.push(`${w}px To do › Reports, fish: the reason reads "${why}"`);
      const tools = sel =>
        p.evaluate(sel => {
          const t = document.querySelector(sel);
          return (
            t && {
              f: t.dataset.f,
              play: t.hasAttribute('data-play'),
              fu: [...t.querySelectorAll('[data-fu]')]
                .map(x => x.dataset.fu)
                .sort()
                .join(),
              rows: [...t.querySelectorAll('.adm-ftrows [role="group"]')].map(g => g.getAttribute('aria-label')).join(),
              wide: t.scrollWidth > t.clientWidth + 1 || t.getBoundingClientRect().right > innerWidth + 1
            }
          );
        }, sel);
      const fishOf = () => p.evaluate(() => JSON.stringify({...(DRAFT.fish || {}), auto: null}));
      const rsel = card('demorep11') + ' .adm-ftile';
      await p.waitForFunction(s => document.querySelector(s + '[data-play]'), rsel, {timeout: 15000}).catch(() => {});
      let a = await tools(rsel);
      const want = 'cover,crop,feat,not,remove,tags,zoom'; // one Remove, no corner × (REE-44)
      if (!a || !a.play || a.fu !== want) return fails.push(`${w}px To do › Reports, a fish photo in play: its tools ${JSON.stringify(a)}`);
      if (!(await p.$(rsel + ' .adm-ftrows'))) await p.click(rsel + ' [data-fu="tags"]');
      await settle();
      a = await tools(rsel);
      // Its species is a wrasse the cited phase list flags (fish.json phs; REE-201): the Phase row, wrapped inside the tile.
      if (!/^Ease,Phase,View,Whole,Light,Colour loss,Clarity,Size,Count,Flags$/.test(a.rows) || a.wide)
        fails.push(`${w}px To do › Reports, a fish photo's tag rows: ${JSON.stringify(a)}`);
      // The Count row in plain words, each with its meaning on hover (Pierre, 2026-11-09: "Others" did not say several
      // species); other species split by the risk of confusion (Q323): k takes a photo in play out, o keeps it.
      const cnt = await p.evaluate(
        s =>
          [...document.querySelectorAll(s + ' .adm-ftrows [role="group"][aria-label="Count"] button')].map(b => [
            b.dataset.fv,
            b.textContent,
            !!b.title
          ]),
        rsel
      );
      if (
        JSON.stringify(cnt) !==
        JSON.stringify([
          ['1', 'One fish', true],
          ['s', 'Same species', true],
          ['o', 'Other species, no risk', true],
          ['k', 'Other species, confusable', true],
          ['x', 'Unclear', true]
        ])
      )
        fails.push(`${w}px To do › Reports, a fish photo's Count row: ${JSON.stringify(cnt)}`);
      if (w === 390) await shot('report-fish-tags-390', card('demorep11'));
      const d0 = await fishOf();
      await p.click(rsel + ' .adm-ftrows [data-ft="6"][data-fv="k"]');
      await settle();
      const rep = await p.evaluate(
        ([f, sel]) => ({
          tag: ((DRAFT.fish.tags || {})[f] || '')[6],
          seen: (DRAFT.fish.seen || {})[f],
          add: (DRAFT.fish.add || {})[f],
          out: ((document.querySelector(sel) || {}).querySelector?.('.adm-acts .adm-src') || {}).textContent || ''
        }),
        [a.f, rsel]
      );
      const after = await fishOf();
      // a P3 count sets the reviewed mark (seen: the tile says rejected), never the one Remove (REE-44)
      if (rep.tag !== 'k' || rep.seen !== 1 || rep.add || rep.out !== 'rejected')
        fails.push(`${w}px To do › Reports, Count Others on a fish photo in play: ${JSON.stringify(rep)}`);
      await p.click('#undo');
      await settle();
      if ((await fishOf()) !== d0) fails.push(`${w}px To do › Reports, Count Others: one Undo did not take it all back`);
      // The same photo on its family's page: the same tools, the same rows, the same draft from the same click.
      await go('fish/photos/tree/key/' + encodeURIComponent('f:Wrasses'));
      const fsel = `.adm-fgen .adm-tile[data-f="${a.f}"]`;
      await p.waitForFunction(s => document.querySelector(s), fsel, {timeout: 30000}).catch(() => {});
      if (!(await p.$(fsel + ' .adm-ftrows'))) await p.click(fsel + ' [data-fu="tags"]');
      await settle();
      const b = await tools(fsel);
      if (w === 390) await shot('family-fish-tags-390', fsel);
      if (!b || b.fu !== a.fu || b.rows !== a.rows || b.wide)
        fails.push(`${w}px Families: a photo's tools differ from its report's ${JSON.stringify({a, b})}`);
      else {
        await p.click(fsel + ' .adm-ftrows [data-ft="6"][data-fv="k"]');
        await settle();
        if ((await fishOf()) !== after) fails.push(`${w}px Families: Count Others does not write what the report's tile writes`);
        await p.click('#undo');
        await settle();
      }
      await p.evaluate(f => FT_OPEN.delete(f), a.f);
      await go('fish/inbox/todo/reports');
      // Moved with Not this, then added under its corrected species: in play there, with every tool (Codex review #823).
      const d1 = await fishOf();
      const to = await p.evaluate(f => {
        const s = FISHC.byF[f].sid,
          u = FISHC.units.find(x => x.id === 'f:Wrasses'),
          to = u.species.find(x => x !== s && FISHC.species[x] && !FISHC.species[x].out);
        DRAFT.fish = treeAdd(treeNotThis(DRAFT.fish || {}, f, to, s), f, to, null, FISHC.byF[f]);
        saveDraft();
        render();
        return to;
      }, a.f);
      await settle();
      const mv = await tools(rsel);
      if (!mv || !mv.play || mv.fu !== want)
        fails.push(`${w}px To do › Reports, a fish photo added under its corrected species ${to}: ${JSON.stringify(mv)}`);
      await p.click('#undo');
      await settle();
      if ((await fishOf()) !== d1) fails.push(`${w}px To do › Reports: Undo after a corrected species`);
      // The same into a species of another family: the tile follows that family (its rows, Feature, Cover), and Count
      // Others still takes the photo out of play (Codex review #823).
      const x = await p.evaluate(f => {
        const s = FISHC.byF[f].sid,
          u = FISHC.units.find(y => y.id === 'f:Damselfishes'),
          to = u.species.find(y => FISHC.species[y] && !FISHC.species[y].out);
        DRAFT.fish = treeAdd(treeNotThis(DRAFT.fish || {}, f, to, s), f, to, null, FISHC.byF[f]);
        saveDraft();
        render();
        return to;
      }, a.f);
      await settle();
      const xf = await tools(rsel),
        xfam = await p.evaluate(s => (document.querySelector(s) || {}).dataset?.fam, rsel);
      if (!xf || !xf.play || xf.fu !== want || xfam !== 'f:Damselfishes')
        fails.push(`${w}px To do › Reports, a fish photo added under ${x} in another family: ${JSON.stringify({xf, xfam})}`);
      else {
        if (!(await p.$(rsel + ' .adm-ftrows'))) await p.click(rsel + ' [data-fu="tags"]');
        await settle();
        await p.click(rsel + ' .adm-ftrows [data-ft="6"][data-fv="k"]');
        await settle();
        const xo = await p.evaluate(f => ({seen: (DRAFT.fish.seen || {})[f], on: treePhotoOn(DRAFT.fish, f, DRAFT.fish.add[f])}), a.f);
        if (xo.seen !== 1 || xo.on) fails.push(`${w}px To do › Reports, Count Others on a photo in another family: ${JSON.stringify(xo)}`);
        await p.click('#undo');
        await settle();
      }
      await p.click('#undo');
      await settle();
      await p.evaluate(f => FT_OPEN.delete(f), a.f);
      if ((await fishOf()) !== d1) fails.push(`${w}px To do › Reports: Undo after a species of another family`);
      if (w === 390) await shot('report-fish-390', card('demorep11'));
    }
    // The reports' action bar (Q309), once: status, the tools each report can use, the list following the subject switch.
    async function reportsBar() {
      const card = id => `#view .adm-rep[data-rep="${id}"]`;
      const info = id =>
        p.evaluate(sel => {
          const c = document.querySelector(sel);
          if (!c) return null;
          const a = q => c.querySelector(q);
          return {
            rs: c.dataset.rs,
            pressed: (a('[data-rst][aria-pressed="true"]') || {}).dataset?.rst || '',
            sts: [...c.querySelectorAll('[data-rst]')].map(x => x.dataset.rst).join(),
            journey: a('[data-rj]') && a('[data-rj]').getAttribute('href'),
            unit: a('[data-ru]') && [a('[data-ru]').textContent, a('[data-ru]').getAttribute('href')],
            page: a('[data-rp]') && a('[data-rp]').getAttribute('href'),
            attach: !!a('[data-ratt]'),
            tiles: [...c.querySelectorAll('.adm-tile')].map(t => t.dataset.f),
            coralTools: !!a('.adm-tile [data-act="remove"]'),
            pick: c.querySelectorAll('[data-rpf]').length,
            unitSel: !!a('[data-rpunit]'),
            where: (a('.adm-where') || {}).textContent || '',
            fold: !!c.closest('details[data-repfold]') && c.closest('details[data-repfold]').dataset.repfold,
            afterWait: !!c.closest('#view') && [...document.querySelectorAll('#view [data-repsec="wait"] ~ .adm-rep')].includes(c)
          };
        }, card(id));
      const st = id =>
        p.evaluate(id => ({s: repStatus(DRAFT, id), seen: !!(DRAFT.seen || {})['rep:' + id], reps: (DRAFT.reps || {})[id] || ''}), id);
      await go('inbox/todo/reports');
      // The corals' side: the corals' reports and those about no subject (Home's feedback), no fish one.
      const t0 = await text();
      if (!/a timer in the quiz/.test(t0) || /Demo fish/.test(t0)) fails.push(`To do › Reports, corals: not its subject's reports only`);
      // No Journey without a player on the list: a report sent without signing in, one from a removed account.
      for (const id of ['demorep2', 'demorep6']) {
        const x = await info(id);
        if (!x || x.journey) fails.push(`To do › Reports: a Journey link on ${id} ${JSON.stringify(x)}`);
      }
      // A game report: the genus page, the page it came from, its photo with the genus page's tools (its reporter's record
      // was archived by the players' part: no Journey; Ana's feedback below has one).
      let r = await info('demorep0');
      if (
        !r ||
        r.sts !== 'done,wait,drop' ||
        !r.unit ||
        r.unit[0] !== 'Open genus' ||
        !/^#coral\/photos\/tree\/key\//.test(r.unit[1]) ||
        r.page !== 'index.html#coral/practice/quiz' ||
        r.attach ||
        !r.tiles.length ||
        !r.coralTools
      )
        fails.push(`To do › Reports, a game report's bar: ${JSON.stringify(r)}`);
      // Stand-by: below the open ones, never thanked (not in seen); Publish counts it.
      const h0 = await p.evaluate(() => HIST.length);
      // The demo draws on the live curation.json, which holds Pierre's own report statuses (a report he dismissed, 2026-11-18):
      // what Reopen must leave is the reports' statuses as they were before this one's changes, not an empty list.
      const reps0 = await p.evaluate(() => JSON.stringify(DRAFT.reps || null));
      await p.click(card('demorep0') + ' [data-rst="wait"]');
      await settle();
      r = await info('demorep0');
      let s = await st('demorep0');
      const sum = await p.evaluate(() => pubSummary());
      if (
        s.s !== 'wait' ||
        s.seen ||
        s.reps !== 'wait' ||
        !r ||
        r.rs !== 'wait' ||
        r.pressed !== 'wait' ||
        !r.afterWait ||
        !/1 report status/.test(sum)
      )
        fails.push(`To do › Reports, Stand-by: ${JSON.stringify({s, r, sum})}`);
      if (/report status/.test(await p.evaluate(() => (status0().parts || []).join()))) {
        // the draft says so on Publish's title too
      } else fails.push('To do › Reports, Stand-by: the draft does not count the report status');
      // Done: thanked (seen rep:<id>), out of reps, folded in Done; Undo steps back through Stand-by to open.
      await p.click(card('demorep0') + ' [data-rst="done"]');
      await settle();
      r = await info('demorep0');
      s = await st('demorep0');
      if (
        s.s !== 'done' ||
        !s.seen ||
        s.reps ||
        !r ||
        r.fold !== 'done' ||
        !/Reopen/.test(await p.evaluate(c => document.querySelector(c).textContent, card('demorep0')))
      )
        fails.push(`To do › Reports, Done: ${JSON.stringify({s, r})}`);
      await p.click('#undo');
      await settle();
      if ((await st('demorep0')).s !== 'wait') fails.push(`To do › Reports: Undo of Done did not go back to Stand-by`);
      await p.click('#undo');
      await settle();
      s = await st('demorep0');
      if (s.s !== 'open' || (await p.evaluate(() => HIST.length)) !== h0)
        fails.push(`To do › Reports: Undo did not reopen ${JSON.stringify(s)}`);
      // Dismiss: never thanked, folded in Dismissed; Reopen there.
      await p.click(card('demorep0') + ' [data-rst="drop"]');
      await settle();
      s = await st('demorep0');
      r = await info('demorep0');
      if (s.s !== 'drop' || s.seen || !r || r.fold !== 'drop') fails.push(`To do › Reports, Dismiss: ${JSON.stringify({s, r})}`);
      await p.evaluate(c => document.querySelector(c).closest('details').setAttribute('open', ''), card('demorep0'));
      await p.click(card('demorep0') + ' [data-rst="open"]');
      await settle();
      if ((await st('demorep0')).s !== 'open' || (await p.evaluate(() => JSON.stringify(DRAFT.reps || null))) !== reps0)
        fails.push(`To do › Reports: Reopen left a status ${await p.evaluate(() => JSON.stringify(DRAFT.reps))}`);
      // A sheet report: its genus page, Attach a photo (its genus's photos), the photo then on the card with its tools,
      // kept in this tab only (never in the draft).
      r = await info('demorep3');
      if (!r || !r.unit || r.unit[0] !== 'Open genus' || !r.attach || r.tiles.length || /^game/.test(r.where))
        fails.push(`To do › Reports, a sheet report's bar: ${JSON.stringify(r)}`);
      else {
        await p.click(card('demorep3') + ' [data-ratt]');
        await settle();
        r = await info('demorep3');
        if (!r.pick || r.unitSel) fails.push(`To do › Reports, Attach on a sheet report: ${JSON.stringify(r)}`);
        const d0 = await p.evaluate(() => JSON.stringify(DRAFT));
        const f = await p.evaluate(c => document.querySelector(c + ' [data-rpf]').dataset.rpf, card('demorep3'));
        await p.click(card('demorep3') + ' [data-rpf]');
        await settle();
        r = await info('demorep3');
        if (r.tiles.join() !== f || !r.coralTools || r.pick || (await p.evaluate(() => JSON.stringify(DRAFT))) !== d0)
          fails.push(`To do › Reports, a photo attached: ${JSON.stringify({f, r})}`);
      }
      // Send feedback from Home: Open page, no unit; Attach asks the genus first.
      r = await info('demorep4');
      if (
        !r ||
        r.page !== 'index.html' ||
        r.unit ||
        r.journey !== '#coral/players/list/journey/Ana%20Demo' ||
        !r.attach ||
        !/^page/.test(r.where)
      )
        fails.push(`To do › Reports, Home feedback's bar: ${JSON.stringify(r)}`);
      else {
        await p.click(card('demorep4') + ' [data-ratt]');
        await settle();
        r = await info('demorep4');
        if (!r.unitSel || r.pick) fails.push(`To do › Reports, Attach without a unit: no unit picker first ${JSON.stringify(r)}`);
        await p.selectOption(card('demorep4') + ' [data-rpunit]', {index: 1});
        await settle();
        r = await info('demorep4');
        if (!r.pick) fails.push(`To do › Reports, Attach: no photos once a genus is picked ${JSON.stringify(r)}`);
      }
      // Send feedback from a game carries the question's genus and photo: its tools, no Attach.
      r = await info('demorep7');
      if (!r || !r.unit || !r.tiles.length || !r.coralTools || r.attach || r.page !== 'index.html#coral/practice/quiz')
        fails.push(`To do › Reports, feedback from a game: ${JSON.stringify(r)}`);
      // A flag clears itself when its photo leaves play, and one on a photo that no longer exists is no task (Pierre,
      // 2026-11-20): a stale flag already in the draft is not listed nor counted; Remove clears the flag in the same
      // step (Undo brings both back); the next save drops the stale ones. The draft is put back after.
      {
        await go('inbox/todo/reports');
        const base = await p.evaluate(() => ({d: JSON.stringify(DRAFT), s: snap, h: HIST.length}));
        const seed = await p.evaluate(() => {
          const n = Object.keys(DATA.gen).find(g => photos(g).some(q => !hidden(g, q))),
            f = photos(n).find(q => !hidden(n, q)).f,
            at = new Date().toISOString();
          flagsSet(DRAFT, ADM0, {
            [f]: {genus: n, view: 'wide', where: 'smoke', at},
            'zz-gone-1': {genus: n, view: 'wide', where: 'smoke', at}
          });
          snap = JSON.stringify(DRAFT); // the seeded draft is the step Remove comes after, as a click's own
          render();
          return {n, f};
        });
        const st = () =>
          p.evaluate(() => ({
            // the flag tiles only (a report's own photos sit in the same kind of grid)
            tiles: [...document.querySelectorAll('#view .adm-flagged [data-f]')].filter(t => !t.closest('.adm-rep')).map(t => t.dataset.f),
            open: flagsOpen(DRAFT, ADM0).map(x => x[0]),
            kept: Object.keys(flagsOf(DRAFT, ADM0))
          }));
        let s = await st();
        if (JSON.stringify(s.open) !== JSON.stringify([seed.f]) || s.tiles.includes('zz-gone-1') || !s.tiles.includes(seed.f))
          fails.push(`${w}px To do › Flagged: a flag on a missing photo listed or counted ${JSON.stringify(s)}`);
        await p.click(`#view .adm-flagged [data-f="${seed.f}"] [data-act="remove"]`);
        await settle();
        s = await st();
        if (s.kept.length || s.tiles.length)
          fails.push(`${w}px To do › Flagged: Remove left the flag (and the stale one) ${JSON.stringify(s)}`);
        await p.evaluate(() => undo());
        await settle();
        s = await st();
        if (JSON.stringify(s.kept) !== JSON.stringify([seed.f, 'zz-gone-1']) || !s.tiles.includes(seed.f))
          fails.push(`${w}px To do › Flagged: Undo did not bring the flag back with the photo ${JSON.stringify(s)}`);
        await p.evaluate(b => {
          DRAFT = JSON.parse(b.d);
          snap = b.s;
          HIST.length = b.h;
          FUT = [];
          memoReset();
          render();
        }, base);
        await settle();
      }
      // The fish side: its reports and the feedback about no subject; the fish photo tools, the fish units' links.
      await go('fish/inbox/todo/reports');
      await p
        .waitForFunction(() => typeof FISHC !== 'undefined' && FISHC && document.querySelector('.adm-ftile [data-fu="not"]'), null, {
          timeout: 15000
        })
        .catch(() => {});
      const t1 = await text();
      if (!/a timer in the quiz/.test(t1) || /two colonies/.test(t1)) fails.push(`To do › Reports, fish: not its subject's reports only`);
      const fam = '#fish/photos/tree/key/' + encodeURIComponent('f:Damselfishes');
      const ft = id =>
        p.evaluate(
          ([sel, fam]) => {
            const t = document.querySelector(sel + ' .adm-ftile');
            return (
              t && {
                f: t.dataset.f,
                x: !!t.querySelector('[data-fu="exclude"]'),
                rm: !!t.querySelector('[data-fu="remove"]'),
                not: !!t.querySelector('[data-fu="not"]'),
                open: (t.querySelector('[data-fu-open]') || {}).getAttribute?.('href') === fam,
                out: (t.querySelector('.adm-acts .adm-src') || {}).textContent || ''
              }
            );
          },
          [card(id), fam]
        );
      let fr = await ft('demorep5');
      // One Remove (REE-44): no corner ×; Remove takes the photo out for good (exclude, never the old reviewed mark), the
      // tile says removed, the toast's Undo button takes it back.
      if (!fr || fr.x || !fr.rm || fr.not || !fr.open) fails.push(`To do › Reports, a fish photo's tools: ${JSON.stringify(fr)}`);
      else {
        await p.click(card('demorep5') + ' [data-fu="remove"]');
        await settle();
        const rm = await p.evaluate(
          f => ({
            x: ((DRAFT.fish || {}).exclude || {})[f],
            seen: ((DRAFT.fish || {}).seen || {})[f],
            undo: !!document.querySelector('.adm-toast:not([hidden]) .adm-toast-undo')
          }),
          fr.f
        );
        const fr2 = await ft('demorep5');
        if (rm.x !== 'excluded' || rm.seen || !rm.undo || fr2.out !== 'removed' || fr2.rm)
          fails.push(`To do › Reports, a fish photo's Remove: ${JSON.stringify({rm, fr2})}`);
        await p.click(rm.undo ? '.adm-toast .adm-toast-undo' : '#undo');
        await settle();
        if (await p.evaluate(f => !!((DRAFT.fish || {}).exclude || {})[f] || !!((DRAFT.fish || {}).seen || {})[f], fr.f))
          fails.push(`To do › Reports, a fish photo: Undo did not take the tools back`);
      }
      // A curated candidate photo: Not this sends it to another species of its family, or none.
      fr = await ft('demorep10');
      if (!fr || !fr.not) fails.push(`To do › Reports, a fish candidate photo: no Not this ${JSON.stringify(fr)}`);
      else {
        await p.click(card('demorep10') + ' [data-fu="not"]');
        await p.selectOption(card('demorep10') + ' [data-funot]', 'x');
        await settle();
        if ((await p.evaluate(f => ((DRAFT.fish || {}).out || {})[f], fr.f)) !== 'x')
          fails.push(`To do › Reports, a fish photo's Not this: not sent`);
        await p.click('#undo');
        await settle();
      }
      // A species sheet whose id the script did not keep: its unit from its page, a working link to its family's page; the
      // ID marks' report is a sheet's, not a game's.
      r = await info('demorep8');
      const sp = await p.evaluate(
        c => [...document.querySelectorAll(c + ' .adm-rephead a.adm-gen')].map(a => [a.textContent, a.getAttribute('href')]),
        card('demorep8')
      );
      if (
        !r ||
        !r.unit ||
        r.unit[0] !== 'Open family' ||
        r.unit[1] !== fam ||
        JSON.stringify(sp) !== JSON.stringify([['Chromis ternatensis', fam]])
      )
        fails.push(`To do › Reports, a fish species sheet report: ${JSON.stringify({r, sp})}`);
      r = await info('demorep9');
      if (!r || !/^marks/.test(r.where) || !r.unit || r.unit[1] !== fam)
        fails.push(`To do › Reports, a fish ID marks report: ${JSON.stringify(r)}`);
      // The fish side's counts are its own open reports (and flags).
      const cnt = await p.evaluate(() => ({
        view: +(((document.querySelector('#subnav a[href$="inbox/todo/reports"]') || {}).textContent || '').match(/\d+/) || [0])[0],
        open: document.querySelectorAll('#view .adm-rep[data-rs="open"]').length,
        flags: flagsOpen(DRAFT).length
      }));
      if (cnt.view !== cnt.open + cnt.flags) fails.push(`To do › Reports, fish: the count ${JSON.stringify(cnt)}`);
      await go('inbox/todo/reports');
    }
    if (run.has('players')) await timed('players', playersPart);
    await go('players/activity');
    if (/No answers yet/.test(await text())) fails.push(`${w}px Activity: no answers`);
    if (once) {
      // Once: every account counts.
      // Every account counts (Pierre, 2026-11-04): the answers and players on Activity are the whole log's, the account
      // this browser is signed in with included; no Others / Me switch.
      const every = await p.evaluate(() => {
        const k = Object.fromEntries(
          [...document.querySelectorAll('.adm-kpis > div')].map(d => [
            d.querySelector('span').textContent,
            d.querySelector('b').textContent
          ])
        );
        return {
          answers: Number(k.Answers),
          players: Number(k.Players),
          // but the answers a deleted account or an archive left (sheet v55/v58 flag 2): no player, photos only
          all: ANS.rows.filter(r => r[11] !== 2).length,
          ids: new Set(ANS.rows.filter(r => r[11] !== 2).map(r => r[0])).size,
          sw: !!document.querySelector('[data-sf="who"]')
        };
      });
      if (every.answers !== every.all || every.players !== every.ids || every.sw)
        fails.push(`${w}px Activity: not every account counts ${JSON.stringify(every)}`);
    }
    // Recent sessions (Pierre, 2026-11-03): the last 10 sessions of every player, newest first, by name or anonymous id;
    // Carla playing now (quiz, custom quiz, duel and typed answers), the device that stopped 12 minutes ago by its id; ↻ reloads.
    const recent = () =>
      p.evaluate(() => {
        const c = document.querySelector('[data-recent]');
        if (!c) return null;
        const R = [...c.querySelectorAll('tbody tr[data-sopen]')].map(tr => ({
          who: tr.cells[0].textContent.trim(),
          anon: !!tr.cells[0].querySelector('code'),
          link: (tr.cells[0].querySelector('a') || {}).getAttribute?.('href') || '',
          t: Number((tr.cells[1].querySelector('[data-t]') || {dataset: {t: 0}}).dataset.t),
          last: tr.cells[1].textContent.trim(),
          n: Number(tr.cells[2].textContent),
          modes: tr.cells[6].textContent,
          now: tr.classList.contains('now')
        }));
        return {first: c === document.querySelector('#view section'), head: c.querySelector('h3').textContent, R};
      });
    if (once) {
      // Once: Recent sessions.
      const rs = await recent();
      if (!rs) fails.push(`${w}px Activity: no Recent sessions`);
      else {
        const R = rs.R,
          c = R[0] || {},
          an = R.find(x => x.anon) || {};
        if (!rs.first || R.length !== 10) fails.push(`${w}px Recent sessions: not first or ${R.length} rows, expected 10`);
        if (R.some((x, i) => i && x.t > R[i - 1].t)) fails.push(`${w}px Recent sessions: not newest first`);
        if (c.who !== 'Carla Demo' || !c.now || c.last !== 'now' || c.n !== 24 || !/1 playing now/.test(rs.head))
          fails.push(`${w}px Recent sessions: Carla not playing now ${JSON.stringify(c)} ${rs.head}`);
        if (!/quiz/.test(c.modes) || !/duel/.test(c.modes) || !/typed 2/.test(c.modes) || !/custom 8/.test(c.modes))
          fails.push(`${w}px Recent sessions: modes ${c.modes}`);
        if (R.filter(x => x.now).length !== 1)
          fails.push(`${w}px Recent sessions: ${R.filter(x => x.now).length} sessions now, expected 1`);
        if (!/^1[2-4] min ago$/.test(an.last) || an.n !== 8 || !/^#coral\/players\/list\/anon\//.test(an.link) || R[1] !== an)
          fails.push(`${w}px Recent sessions: the device not signed in ${JSON.stringify(an)}`);
        if (!R.some(x => /^#coral\/players\/list\/journey\//.test(x.link) && !x.now))
          fails.push(`${w}px Recent sessions: no other signed-in player`);
      }
    }
    if (once) {
      // Once: a live Activity (Pierre, 2026-11-08: "Les deux"; sheet v110). The page reads the newest answers every minute
      // while it is open and in view (admin.js liveArm, liveRead; the demo's readLive): an answer Carla gives now shows in
      // her session without ↻; hidden, nothing is read; back in view, a read at once. The minute is cut to 1.5 s here.
      const lives = q => q.evaluate(() => window.DEMO_CALLS.filter(c => c.k === 'readLive').length);
      const q = await p.context().newPage();
      q.on('pageerror', e => fails.push(`${w}px live Activity page error: ${e.message}`));
      await q.goto(base + 'admin.html?demo#coral/players/activity');
      await q.waitForSelector('[data-recent] tbody tr', {timeout: 20000}).catch(() => {});
      // the names follow the first draw (the player list is asked once the page has drawn: "…" until it lands)
      await q
        .waitForFunction(
          () => [...document.querySelectorAll('[data-recent] tbody tr[data-sopen]')].some(r => /Carla Demo/.test(r.cells[0].textContent)),
          null,
          {
            timeout: 20000
          }
        )
        .catch(() => {});
      const carla = () =>
        q.evaluate(() => {
          const tr = [...document.querySelectorAll('[data-recent] tbody tr[data-sopen]')].find(r =>
            /Carla Demo/.test(r.cells[0].textContent)
          );
          return tr ? Number(tr.cells[2].textContent) : 0;
        });
      const n0 = await carla();
      await q.evaluate(() => {
        LIVE_READ.MS = 1500;
        liveArm();
        window.DEMO_ANSWER('Carla Demo');
      });
      const got = await q
        .waitForFunction(
          n => {
            const tr = [...document.querySelectorAll('[data-recent] tbody tr[data-sopen]')].find(r =>
              /Carla Demo/.test(r.cells[0].textContent)
            );
            return tr && Number(tr.cells[2].textContent) === n + 1;
          },
          n0,
          {timeout: 15000}
        )
        .then(() => true)
        .catch(() => false);
      const l1 = await lives(q);
      if (!got || n0 !== 24 || !l1)
        fails.push(`${w}px live Activity: Carla's new answer not shown ${JSON.stringify({n0, n: await carla(), l1})}`);
      const vis = st =>
        q.evaluate(st => {
          Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => st});
          document.dispatchEvent(new Event('visibilitychange'));
        }, st);
      await vis('hidden');
      const h0 = await lives(q);
      await q.waitForTimeout(4000);
      const h1 = await lives(q);
      if (h1 !== h0) fails.push(`${w}px live Activity: ${h1 - h0} light reads while hidden`);
      await vis('visible');
      await q.waitForTimeout(800);
      if ((await lives(q)) !== h1 + 1) fails.push(`${w}px live Activity: no light read at once back in view`);
      await q.close();
    }
    // A session unfolds its summary under it and folds again (Pierre, 2026-11-05): Carla's session playing now (made-up
    // demo data, admin-demo.js) says what she made of it in words, then start → end, length, answers, right, progress
    // before → after, the success chart, her new genera, events, achievements (25% progress, earned in it) and a link to
    // her Journey; a second tap folds it; Enter unfolds it too. At both widths: no sideways page scroll while it is open.
    {
      const sess = () =>
        p.evaluate(() => {
          const d = document.querySelector('[data-sess]');
          if (!d) return null;
          const row = d.closest('tr').previousElementSibling;
          return {
            row: row && row.dataset.sopen && row.cells[0].textContent.trim(),
            exp: row && row.getAttribute('aria-expanded'),
            open: document.querySelectorAll('[data-sess]').length,
            said: d.querySelector('.adm-sesssum').textContent,
            kpis: [...d.querySelectorAll('.adm-kpis > div > span')].map(x => x.textContent),
            prog: (d.querySelectorAll('.adm-kpis > div > b')[4] || {}).textContent,
            chart: !!d.querySelector('svg.adm-jl path.acc'),
            heads: [...d.querySelectorAll('.adm-sessgrid h4')].map(x => x.textContent),
            text: d.innerText,
            link: (d.querySelector('a.next') || {}).getAttribute?.('href'),
            wide: document.documentElement.scrollWidth - innerWidth,
            // Pierre, 2026-11-05: the scale starts under the session's lowest point, not at 0; the photos everyone misses
            // say so; the panel stays inside the visible part of the table; on desktop the lists sit beside the chart.
            low: Number((d.querySelector('svg.adm-jl text') || {}).textContent?.replace('%', '')),
            hard: d.querySelectorAll('[data-hardall]').length,
            // The photo's difficulty in words (Pierre, 2026-11-05): "recognised by N%", never the signed photo Elo.
            rec: [...d.querySelectorAll('.adm-htile .adm-hnum')].map(x => x.textContent),
            past: Math.round(
              d.getBoundingClientRect().right -
                (d.closest('.adm-tscroll').getBoundingClientRect().left + d.closest('.adm-tscroll').clientWidth)
            ),
            side:
              d.querySelector('.adm-sesschart').getBoundingClientRect().right <=
              d.querySelector('.adm-sessgrid').getBoundingClientRect().left
          };
        });
      await p.click('[data-recent] tr[data-sopen] td:nth-child(3)');
      await p.waitForFunction(
        () => /\d+% → \d+%/.test((document.querySelectorAll('[data-sess] .adm-kpis b')[4] || {}).textContent || ''),
        null,
        {
          timeout: 20000
        }
      );
      const s1 = await sess();
      // The demo's answers carry no scoring record, so the expected share is the raw one: "about", starred in the figure.
      if (
        !s1 ||
        s1.row !== 'Carla Demo' ||
        s1.exp !== 'true' ||
        s1.open !== 1 ||
        !/^24 answers in \d+ min, \d+% right where about \d+% was expected\./.test(s1.said) ||
        s1.kpis.join('|') !== 'Start → end|Length|Answers|Right|Progress' ||
        !s1.chart ||
        !['New genera', 'Events', 'Achievements'].every(h => s1.heads.includes(h)) ||
        !/A quarter/.test(s1.text) ||
        !/Session \d+ of \d+/.test(s1.text) ||
        !/Typed 2, \d right/.test(s1.text) ||
        s1.link !== '#coral/players/list/journey/Carla%20Demo' ||
        s1.wide > 0 ||
        !(s1.low > 0) ||
        s1.hard < 1 ||
        !s1.rec.length ||
        s1.rec.some(t => !/^recognised by \d+%( · hard for everyone)?$/.test(t)) ||
        s1.past > 0 ||
        s1.side !== w >= 1024
      )
        fails.push(`${w}px Recent sessions: Carla's session did not unfold its summary ${JSON.stringify(s1)}`);
      if (once) {
        // ↻ with a session open reads the player's saved copy again too (Codex review #557): her achievements, cards and
        // learned genera follow her new answers, not the copy read when the session was first unfolded.
        const reads = () => p.evaluate(() => window.DEMO_CALLS.filter(c => c.k === 'userData').length);
        const r0 = await reads();
        await p.click('[data-sload]');
        await settle();
        await p
          .waitForFunction(
            () => /\d+% → \d+%/.test((document.querySelectorAll('[data-sess] .adm-kpis b')[4] || {}).textContent || ''),
            null,
            {
              timeout: 20000
            }
          )
          .catch(() => {});
        const r1 = await reads(),
          still = await sess();
        if (r1 <= r0 || !still || still.row !== 'Carla Demo')
          fails.push(
            `${w}px Recent sessions ↻: the open session's saved copy was not read again (${r0} → ${r1} reads) ${JSON.stringify(still && still.row)}`
          );
      }
      await p.click('[data-recent] tr[data-sopen] td:nth-child(3)');
      const s2 = await sess();
      const exp2 = await p.$eval('[data-recent] tr[data-sopen]', tr => tr.getAttribute('aria-expanded'));
      if (s2 || exp2 !== 'false') fails.push(`${w}px Recent sessions: a second tap did not fold the summary ${JSON.stringify(s2)}`);
      if (once) {
        await p.focus('[data-recent] tr[data-sopen]');
        await p.keyboard.press('Enter');
        const s3 = await sess();
        if (!s3 || s3.row !== 'Carla Demo') fails.push(`${w}px Recent sessions: Enter did not unfold the summary`);
        await p.keyboard.press('Enter');
        if (await sess()) fails.push(`${w}px Recent sessions: Enter did not fold the summary`);
      }
      // A tap on the row's own player link opens the Journey: the row's tap handler returns nothing, so the link's default
      // action runs (a handler returning false cancels it). The taps on the row elsewhere unfolded and folded it above.
      const sl = '[data-recent] tr[data-sopen] a[href*="players/list/"]';
      const slh = await p.$eval(sl, a => a.getAttribute('href')).catch(() => '');
      if (!slh) fails.push(`${w}px Recent sessions: no player link on a row`);
      else {
        await p.click(sl);
        await p.waitForFunction(h => location.hash === h, slh, {timeout: 10000}).catch(() => {});
        const slj = await p.evaluate(() => location.hash);
        if (slj !== slh || !/\/journey\//.test(slj))
          fails.push(`${w}px Recent sessions: the player's link did not open the Journey (${slj}, expected ${slh})`);
        await go('players/activity');
      }
    }
    // Activity over time (Pierre, 2026-11-04: "who plays and how much"): answers, active players and new players per day,
    // week or month (the switch), and the play hours (24 bars).
    const act = async () =>
      p.evaluate(() => {
        const c = document.querySelector('.adm-actv');
        return (
          c && {
            charts: c.querySelectorAll('.adm-acol').length,
            bars: c.querySelector('.adm-acol .adm-cols').children.length,
            hours: c.querySelectorAll('.adm-phours > div').length,
            on: (c.querySelector('[data-sf="per"][aria-pressed="true"]') || {}).dataset?.v,
            wide: document.documentElement.scrollWidth - innerWidth
          }
        );
      });
    const ac0 = await act();
    if (ac0) {
      await p.click('.adm-actv [data-sf="month"], .adm-actv [data-v="month"]');
      await settle();
    }
    const ac1 = await act();
    if (!ac0 || ac0.charts !== 3 || ac0.hours !== 24 || !ac0.bars || !ac1 || ac1.on !== 'month' || ac1.bars > ac0.bars || ac1.wide > 0)
      fails.push(`${w}px Activity over time: ${JSON.stringify([ac0, ac1])}`);
    if (ac0) {
      await p.click('.adm-actv [data-v="day"]');
      await settle();
    }
    // 60 periods (the most the card draws) fit their chart at every width: the bars shrink, none spills out of its chart
    // (Codex review #501: a 4 px minimum and 3 px gaps needed 417 px a chart).
    const fit = await p.evaluate(() => {
      const t0 = Date.now() - 90 * 864e5,
        R = Array.from({length: 90}, (_, i) => [`p${i % 7}`, t0 + i * 864e5]),
        box = document.createElement('div');
      box.id = 'fittest';
      box.innerHTML = activityCard(R);
      document.getElementById('view').prepend(box);
      const C = [...box.querySelectorAll('.adm-acol .adm-cols')],
        r = {
          bars: C[0].children.length,
          over: C.filter(c => c.scrollWidth > c.clientWidth + 1).length,
          wide: document.documentElement.scrollWidth - innerWidth
        };
      box.remove();
      return r;
    });
    if (fit.bars !== 60 || fit.over || fit.wide > 0) fails.push(`${w}px Activity over time: 60 periods do not fit ${JSON.stringify(fit)}`);
    if (once) {
      // Once: ↻, photo difficulty lanes.
      // ↻ reads the answers again (no timer): the page comes back with its sessions.
      const before = await p.evaluate(() => ANS.at);
      await p.click('[data-sload]');
      await settle();
      const re = await recent();
      if (!re || re.R.length !== 10 || !(await p.evaluate(b => ANS && ANS.at > b, before)))
        fails.push(`${w}px Activity ↻: the answers were not read again`);
      // Photo difficulty by genus: one lane per view, a median bar in every lane that has photos.
      await go('photos/stats/difficulty');
      const ln = await p.evaluate(() => {
        const rows = [...document.querySelectorAll('.adm-gstrips .adm-lanes')];
        return {
          rows: rows.length,
          lanes: rows.length ? rows[0].querySelectorAll('.adm-strip').length : 0,
          noMedian: [...document.querySelectorAll('.adm-lanes .adm-strip')].filter(x => x.querySelector('button') && !x.querySelector('i'))
            .length
        };
      });
      if (!ln.rows || ln.lanes < 2 || ln.noMedian) fails.push(`${w}px Photo difficulty: lanes per view missing ${JSON.stringify(ln)}`);
    }
    // Difficulty in words (Pierre, 2026-11-05, Q19 and Q26): on the main views no signed raw difficulty or level is left
    // ("+1.44", "−0.80"); every reading is a badge (admin.js recBadge) whose colour class is the band of its % (≥75 very
    // easy, 60-75 easy, 40-60 middle, 25-40 hard, <25 very hard) and whose title holds the raw value; players read as an
    // Elo with the level in its title. At both widths, with no sideways scroll.
    for (const [h, need] of [
      ['photos/stats/difficulty', 'rec'],
      ['photos/review/by-difficulty', 'rec'],
      ['inbox/todo/health', 'rec'],
      ['analyses/learning/answer-log', 'elo'],
      ['players/list/journey/Carla%20Demo', 'elo']
    ]) {
      await go(h);
      const r = await p.evaluate(() => {
        const v = document.getElementById('view'),
          B = [...v.querySelectorAll('.adm-rec')],
          band = n => (n >= 75 ? 'veasy' : n >= 60 ? 'easy' : n >= 40 ? 'mid' : n >= 25 ? 'hard' : 'vhard');
        return {
          signed: (v.innerText.match(/(^|[^\w.])[+−-]\d+\.\d+(?! ?s\b)/gm) || []).slice(0, 3),
          rec: B.length,
          off: B.filter(b => !b.classList.contains('rec-' + band(Number((b.textContent.match(/(\d+)%/) || [])[1]))))
            .map(b => b.className + ' ' + b.textContent)
            .slice(0, 3),
          noRaw: B.filter(b => !/(difficulty|offset)[^·]* [+−]?\d+\.\d\d \(\+ = harder\)/.test(b.title))
            .map(b => b.title)
            .slice(0, 2),
          elo: v.querySelectorAll('.adm-elo[title*="level"]').length,
          wide: document.documentElement.scrollWidth - innerWidth
        };
      });
      if (r.signed.length || !r[need] || r.off.length || r.noRaw.length || r.wide > 0)
        fails.push(`${w}px #${h}: difficulty not read in words ${JSON.stringify(r)}`);
    }
    // ...and everywhere else in the admin (ROADMAP "Intuitive difficulty display everywhere", Pierre, 2026-11-05): on every
    // view of every tab, Coverage's full "Where to look" list and both demo journeys, no signed raw number in the page's
    // text (seconds and "pts" aside; the one-tap tables' felt difficulty, the players' own −1…+1 survey scale, aside), every
    // badge in the band of its %, and no "recognised by N%" written as plain text outside a badge. Once, at 1280.
    if (once)
      for (const h of new Set([
        ...ROUTES.map(r => r.h).filter(h => h && !h.startsWith('players/list/journey/')),
        'inbox/coverage/games?look=all',
        'players/list/journey/Ana Demo',
        'players/list/journey/Carla Demo'
      ])) {
        await go(h);
        const r = await p.evaluate(() => {
          const v = document.getElementById('view'),
            band = n => (n >= 75 ? 'veasy' : n >= 60 ? 'easy' : n >= 40 ? 'mid' : n >= 25 ? 'hard' : 'vhard'),
            felt = [...v.querySelectorAll('.adm-pscale')];
          felt.forEach(x => (x.style.display = 'none'));
          const signed = (v.innerText.match(/(^|[^\w.])[+−-]\d+\.\d+(?! ?(s|pts?)\b)/gm) || []).slice(0, 3);
          felt.forEach(x => (x.style.display = ''));
          const plain = [],
            tw = document.createTreeWalker(v, NodeFilter.SHOW_TEXT);
          for (let n; (n = tw.nextNode());)
            if (/recognised by \d+%/i.test(n.textContent) && !n.parentElement.closest('.adm-rec'))
              plain.push(n.textContent.trim().slice(0, 80));
          return {
            signed,
            plain: plain.slice(0, 3),
            off: [...v.querySelectorAll('.adm-rec')]
              .filter(
                b =>
                  !b.classList.contains('rec-' + band(Number((b.textContent.match(/(\d+)%/) || [])[1]))) || !/[+−]?\d+\.\d\d/.test(b.title)
              )
              .map(b => b.className + ' ' + b.textContent)
              .slice(0, 3)
          };
        });
        if (r.signed.length || r.plain.length || r.off.length)
          fails.push(`${w}px #${h}: difficulty not read in words ${JSON.stringify(r)}`);
      }
    // Photo stats › Overview (Pierre, 2026-11-03: general stats on every photo): its numbers against a direct count made
    // here with the Coverage page's own covOf (photos and colonies per genus x view), the candidates and the rejected
    // marks, and a plain median (sort, middle value); nothing wider than the window.
    await go('photos/stats/overview');
    const ov = await p.evaluate(() => {
      const cells = sel => [...document.querySelectorAll(sel)].map(r => [...r.children].map(c => c.innerText.trim()));
      const med = L => {
          const a = L.slice().sort((x, y) => x - y),
            h = a.length >> 1;
          return a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2;
        },
        txt = x => (Number.isInteger(x) ? String(x) : x.toFixed(1));
      let play = 0,
        cols = 0;
      const per = [],
        perV = {wide: [], medium: [], macro: []},
        tot = {wide: 0, medium: 0, macro: 0},
        F = [];
      [...GAME].forEach(n => {
        let k = 0;
        const O = new Set();
        covViews(n).forEach(([v]) => {
          const c = covOf(n, v);
          k += c.n;
          tot[v] += c.n;
          perV[v].push(c.n);
          c.L.forEach(x => (O.add(x.o || x.f), F.push(x.f)));
        });
        play += k;
        cols += O.size;
        per.push(k);
      });
      let wait = 0,
        rej = 0;
      Object.keys(DATA.gen).forEach(n =>
        cands(n)
          .filter(x => !(entry(n).add || {})[x.f])
          .forEach(x => (rejected(x.f) ? rej++ : wait++))
      );
      const pool = Object.fromEntries(cells('[data-pov="pool"] tbody tr').map(r => [r[0], Number(r[1])]));
      const views = Object.fromEntries(cells('[data-pov="views"] tbody tr').map(r => [r[0], r]));
      return {
        kpi: [...document.querySelectorAll('.adm-pov .adm-kpis b')].map(b => b.innerText.trim()),
        want: [String(play), String(cols), String(per.filter(Boolean).length), String(wait)],
        pool,
        rej,
        sum: ['In play', 'Not in games', 'Comparison only', 'Removed', 'Candidates', 'Rejected'].reduce((t, k) => t + pool[k], 0),
        genus: cells('[data-pov="genus"] tbody tr')[0],
        wantMed: txt(med(per)),
        wantRange: `${Math.min(...per)}–${Math.max(...per)}`,
        views: [
          ['Colony', 'wide'],
          ['Close-up', 'medium'],
          ['Corallites', 'macro']
        ].map(([t, v]) => [views[t] && views[t][1], String(tot[v]), views[t] && views[t][3].split(' ')[0], txt(med(perV[v]))]),
        never: Number(cells('[data-pov="answers"] tbody tr')[0][1]),
        wantNever: F.filter(f => !nAns(STATS[f])).length,
        ends: document.querySelectorAll('[data-pov="ends"] a.adm-gen').length,
        wide: document.documentElement.scrollWidth - innerWidth
      };
    });
    if (ov.kpi.join() !== ov.want.join()) fails.push(`${w}px Overview: headline ${ov.kpi} instead of ${ov.want}`);
    if (ov.pool['In play'] !== Number(ov.want[0]) || ov.pool.Rejected !== ov.rej || ov.pool.Total !== ov.sum)
      fails.push(`${w}px Overview: All photos ${JSON.stringify(ov.pool)}, rejected ${ov.rej}`);
    if (!ov.genus || ov.genus[1].split(' ')[0] !== ov.wantMed || ov.genus[2] !== ov.wantRange)
      fails.push(`${w}px Overview: per genus ${ov.genus} instead of median ${ov.wantMed}, range ${ov.wantRange}`);
    if (ov.views.some(([a, b, c, d]) => a !== b || c !== d)) fails.push(`${w}px Overview: views ${JSON.stringify(ov.views)}`);
    if (ov.never !== ov.wantNever) fails.push(`${w}px Overview: ${ov.never} photos never rated instead of ${ov.wantNever}`);
    if (ov.ends !== 10) fails.push(`${w}px Overview: ${ov.ends} genus links in Fewest and most`);
    if (ov.wide > 0) fails.push(`${w}px Overview: page ${ov.wide} px wider than the window`);
    // The calibration goal (Pierre, 2026-11-06, Q192): 3+ answers per genus, every game genus once, its photos in play and
    // those with 3 answers or more as counted here; a photo 2 logits above its genus after 6 answers is far harder than it
    // (listed on Difficulty, counted on the genus's row), one with 4 answers is not yet; the ratings put back after.
    {
      const rated = await p.evaluate(() => {
        const R = [...document.querySelectorAll('[data-pov="rated"] tbody tr')].map(r => [...r.children].map(c => c.innerText.trim())),
          F = [...GAME].flatMap(n => covViews(n).flatMap(([v]) => covOf(n, v).L.map(x => x.f)));
        return {
          rows: R.length,
          genera: GAME.size,
          photos: R.reduce((t, r) => t + Number(r[1]), 0),
          want: F.length,
          three: R.reduce((t, r) => t + Number(r[2]), 0),
          wantThree: F.filter(f => nAns(STATS[f]) >= RATE.MIN).length
        };
      });
      if (rated.rows !== rated.genera || rated.photos !== rated.want || rated.three !== rated.wantThree)
        fails.push(`${w}px Overview: 3+ answers per genus ${JSON.stringify(rated)}`);
      const inj = await p.evaluate(() => {
        const L = poolStats().play.filter(x => GD[x.genus] && !STATS[x.f]),
          a = L[0],
          b = L.find(x => x.genus !== a.genus);
        STATS[a.f] = [GD[a.genus][0] + 2, 5.5, 1, 6];
        STATS[b.f] = [GD[b.genus][0] + 2, 3.5, 1, 4];
        return {a: a.f, b: b.f, g: a.genus};
      });
      await go('photos/stats/difficulty');
      const far = await p.evaluate(({a, b}) => {
        const L = [...document.querySelectorAll('[data-pst="far"] [data-zf]')].map(x => x.dataset.zf);
        return {a: L.includes(a), b: L.includes(b), n: L.length, all: farHarder(poolStats().play).length};
      }, inj);
      if (!far.a || far.b || far.n !== far.all) fails.push(`${w}px Difficulty: far harder than their genus ${JSON.stringify(far)}`);
      // Its own threshold: shown when the answers filter leaves no photo too (Codex review #682).
      const empty = await p.evaluate(a => {
        const m = SF.min;
        SF.min = 1e6;
        render();
        const r = {
          far: [...document.querySelectorAll('[data-pst="far"] [data-zf]')].some(x => x.dataset.zf === a),
          note: !!document.querySelector('#view .note')
        };
        SF.min = m;
        render();
        return r;
      }, inj.a);
      if (!empty.far || !empty.note) fails.push(`${w}px Difficulty: far harder with an empty filter ${JSON.stringify(empty)}`);
      await go('photos/stats/overview');
      const cnt = await p.evaluate(g => {
        const r = [...document.querySelectorAll('[data-pov="rated"] tbody tr')].find(x => x.children[0].innerText.trim() === g);
        return r ? Number(r.children[5].innerText.trim() || 0) : -1;
      }, inj.g);
      if (cnt < 1) fails.push(`${w}px Overview: the far harder photo is not counted on ${inj.g}'s row (${cnt})`);
      await p.evaluate(({a, b}) => (delete STATS[a], delete STATS[b], render()), inj);
    }
    if (once) {
      // Once: comparison-only and its Undo, the Photo list's move.
      // A photo in play and a candidate sent to Not this genus › Look-alike comparison (curation out 'cmp') leave their genus
      // for no other one: they move to the Comparison only row, once each, and the total stays (Codex review #430: they fell
      // out of the inventory). Two Undo steps put them back.
      const poolRows = () =>
        p.evaluate(() =>
          Object.fromEntries(
            [...document.querySelectorAll('[data-pov="pool"] tbody tr')].map(r => [
              r.children[0].innerText.trim(),
              Number(r.children[1].innerText)
            ])
          )
        );
      const cm0 = await poolRows(),
        cmp = await p.evaluate(() => {
          const n = [...GAME].find(m => covOf(m, 'wide').L.some(x => !x.from && !x.cand) && pending(m).some(x => !x.from)),
            f = covOf(n, 'wide').L.find(x => !x.from && !x.cand).f,
            c = pending(n).find(x => !x.from);
          ACT.out(n, f, null, 'cmp');
          ACT.out(n, c.f, null, 'cmp');
          return {n, f, c: c.f, rej: rejected(c.f)};
        });
      await settle();
      const cm1 = await poolRows();
      if (
        cm1.Total !== cm0.Total ||
        cm1['Comparison only'] !== cm0['Comparison only'] + 2 ||
        cm1['In play'] !== cm0['In play'] - 1 ||
        cm1[cmp.rej ? 'Rejected' : 'Candidates'] !== cm0[cmp.rej ? 'Rejected' : 'Candidates'] - 1
      )
        fails.push(`${w}px Overview: comparison only ${JSON.stringify({cmp, before: cm0, after: cm1})}`);
      await p.evaluate(() => (undo(), undo()));
      await settle();
      const cm2 = await poolRows();
      if (JSON.stringify(cm2) !== JSON.stringify(cm0)) fails.push(`${w}px Overview: undo of comparison only ${JSON.stringify(cm2)}`);
      // Photo list moved to Photo review (By difficulty) and kept its address; the Photo stats tab opens on Overview, also
      // in a browser that remembered Photo list as its view.
      const mv = await p.evaluate(() => ({
        diff: tabOf('photos/review/by-difficulty')[1],
        diffs: tabOf('photos/stats/difficulty')[1],
        first: TABS.find(t => t[0] === 'photos/stats')[2][0][0]
      }));
      if (mv.diff !== 'Photo review' || mv.diffs !== 'Photo stats' || mv.first !== 'photos/stats/overview')
        fails.push(`${w}px Photo stats tabs: ${JSON.stringify(mv)}`);
      await p.evaluate(() =>
        store.set('reefid-admin-nav-tab', {...store.get('reefid-admin-nav-tab', {}), 'photos/stats': 'photos/review/by-difficulty'})
      );
      await go('photos/review/quality');
      const ps = await p.evaluate(() =>
        [...document.querySelectorAll('#subnav .adm-subtabs a')].find(a => /Photo stats/.test(a.textContent)).getAttribute('href')
      );
      if (ps !== '#coral/photos/stats/overview') fails.push(`${w}px Photo stats: a remembered Photo list view opens ${ps}, not Overview`);
    }
    // Photo stats › Overview on the fish side (fish admin at parity): the corals' cards in the fish words (families,
    // observations, circles, the fish sources), every photo of the fish data in one row of All photos, the circles adding
    // up to the photos in play and the families, the answers per photo from the answer log alone (the demo's made-up fish
    // answers: some photos answered, the others in None; a fresh fish session's, below), Fewest and most
    // opening the families' Tree pages, no coral genus, no photo difficulty, no sideways scroll, dark in the dark theme;
    // the corals' Difficulty is not a fish page. At 390 and 1280.
    {
      await go('fish/photos/stats/overview');
      await p.waitForFunction(() => document.querySelector('#view .adm-pov [data-pov="rated"]'), null, {timeout: 90000}).catch(() => {});
      const fo = await p.evaluate(() => {
        const V = document.getElementById('view'),
          cells = sel => [...V.querySelectorAll(sel)].map(r => [...r.children].map(c => c.innerText.trim())),
          pool = Object.fromEntries(cells('[data-pov="pool"] tbody tr').map(r => [r[0], Number(r[1])])),
          circ = cells('[data-pov="views"] tbody tr'),
          ans = cells('[data-pov="answers"] tbody tr');
        return {
          heads: [...V.querySelectorAll('.adm-scard h3')].map(h => h.textContent.trim()),
          kpi: [...V.querySelectorAll('.adm-pov .adm-kpis span')].map(b => b.textContent.trim()),
          kv: [...V.querySelectorAll('.adm-pov .adm-kpis b')].map(b => b.innerText.trim()),
          pool,
          sum: Object.entries(pool).reduce((t, [k, n]) => t + (k === 'Total' ? 0 : n), 0),
          circ: circ.map(r => r[0]),
          circK: circ.reduce((t, r) => t + Number(r[1]), 0),
          circOf: circ.reduce((t, r) => t + Number(r[4].split(' / ')[1]), 0),
          want: {
            fams: FISHC.units.length,
            circles: ASUBJ.structure.circle.of.map(c => `Circle ${c}`),
            src: ASUBJ.admin.origins.map(o => o[1])
          },
          src: cells('[data-pov="sources"] tbody tr').map(r => r[0]),
          ans: ans.map(r => [r[0], Number(r[1])]),
          fams: cells('[data-pov="rated"] tbody tr').length,
          ends: [...V.querySelectorAll('[data-pov="ends"] a.adm-gen')].filter(a =>
            a.getAttribute('href').startsWith('#fish/photos/tree/key/')
          ).length,
          coral: Object.keys(DATA.gen)
            .filter(g => new RegExp(`\\b${g}\\b`).test(V.textContent))
            .slice(0, 3),
          words: /Colon|recognised by|Far harder/.test(V.textContent),
          // Coverage › Games' "+" total (autosort.js treeWaiting through treeCov): the same candidates waiting
          cov: treeCov(FISHC.units, fuData().play, FISHC.species, FISHC.cand, DRAFT.fish || {}, fuJ).fam.reduce((t, r) => t + r.wait, 0),
          wide: document.documentElement.scrollWidth - innerWidth
        };
      });
      if (
        fo.heads.join() !== 'All photos,Per family,Fewest and most,Circles,Sources,Answers per photo,3+ answers per family' ||
        fo.pool.Candidates !== fo.cov ||
        // one Removed row (the one Remove: exclude; REE-44), the reviewed marks apart as Rejected, no Excluded row
        Object.keys(fo.pool).join() !== 'In play,Not in games,Other species,Removed,Candidates,Rejected,Not this,Total' ||
        fo.kpi.join() !== 'Photos in play,Observations in play,Families in play,Candidates' ||
        Number(fo.kv[0]) !== fo.pool['In play'] ||
        !fo.pool['In play'] ||
        fo.pool.Total !== fo.sum ||
        Number(fo.kv[3]) !== fo.pool.Candidates ||
        fo.circ.join() !== fo.want.circles.join() ||
        fo.circK !== fo.pool['In play'] ||
        fo.circOf !== fo.want.fams ||
        fo.fams !== fo.want.fams ||
        fo.src.join() !== fo.want.src.join() ||
        fo.ans.reduce((t, r) => t + r[1], 0) !== fo.pool['In play'] ||
        !(fo.ans[0][1] < fo.pool['In play']) ||
        fo.ends !== 10 ||
        fo.coral.length ||
        fo.words ||
        fo.wide > 0
      )
        fails.push(`${w}px Fish Photo stats › Overview: ${JSON.stringify(fo)}`);
      const dkF = await darkCards(p, '#view .adm-kpis > div, #view .adm-scard');
      if (dkF) fails.push(`${w}px Fish Photo stats › Overview, dark theme: still light ${dkF}`);
      // Photo stats › Difficulty on the side of a subject with ratings of its own (admin.js statsPhotos, diffOwn): the same page
      // from the sheet's ?stats=1&s=<id> (the demo rates the made-up answers it holds), each rated photo with answers once, in
      // its unit's lane, the one view's legend and Views card left out, a reading in words, never a coral word.
      for (const [sj, unit] of [
        ['fish', 'Families'],
        ['seaslug', 'Genera']
      ]) {
        const dq = await ctx.newPage(),
          dqe = [];
        dq.on('pageerror', e => dqe.push(e.message));
        await dq.goto(base + `admin.html?demo#${sj}/photos/stats/difficulty`);
        await dq
          .waitForFunction(
            () =>
              document.querySelector('#view .adm-kpis') || /need v|not available|offline/.test(document.getElementById('view').innerText),
            null,
            {
              timeout: 60000
            }
          )
          .catch(() => {});
        const fd = await dq.evaluate(sj => {
          const v = document.getElementById('view'),
            O = OWNST[sj],
            R = unitRegOf(SUBJECTS.find(s => s.id === sj)),
            // a KPI's label is the span after its value (a value may hold a badge, itself a span)
            kp = Object.fromEntries(
              [...v.querySelectorAll('.adm-kpis > div')].map(d => [
                [...d.children].find(e => e.tagName === 'SPAN').textContent,
                d.querySelector('b').textContent
              ])
            );
          return {
            // the sheet's photos once each (a photo logged under its game id and its candidate id is one: treePid), the registry's
            rated: (() => {
              if (!O || O.old || !R) return -1;
              const reg = new Set(Object.values(R.ph).map(x => treePid(x.f))),
                by = {};
              Object.entries(O.photos).forEach(([f, s]) => (by[treePid(f)] = (by[treePid(f)] || 0) + nAns(s)));
              return Object.entries(by).filter(([k, a]) => reg.has(k) && a >= SF.min).length;
            })(),
            kpi: Number((kp['Photos rated'] || '').replace(/\D/g, '')),
            dots: v.querySelectorAll('.adm-gstrips button').length,
            rows: v.querySelectorAll('.adm-gstrips > div').length,
            h3: [...v.querySelectorAll('h3')].map(h => h.textContent.replace(/\d+$/, '').trim()),
            legend: !!v.querySelector('.adm-legend'),
            hardest: Object.keys(kp).filter(k => /^Hardest/.test(k)),
            far: !!v.querySelector('[data-pst="far"]'),
            coral: /Corallites|Colony|Close-up/i.test(v.innerText),
            help: (HELP.ownstatsph || '').length > 100,
            wide: document.documentElement.scrollWidth - innerWidth,
            // what sticks out, when the page does (outside a table's own scroll box)
            over: [...v.querySelectorAll('*')]
              .filter(e => e.getBoundingClientRect().right > innerWidth + 0.5 && !e.closest('.adm-tscroll'))
              .slice(0, 4)
              .map(e => `${e.tagName}.${String(e.className).slice(0, 30)} ${Math.round(e.getBoundingClientRect().right - innerWidth)}`)
          };
        }, sj);
        if (
          !(fd.rated > 0) ||
          fd.kpi !== fd.rated ||
          fd.dots !== fd.rated ||
          !fd.rows ||
          fd.h3.includes('Views') ||
          !fd.h3.includes(unit) ||
          fd.legend ||
          fd.hardest.length !== 1 ||
          !fd.far ||
          fd.coral ||
          !fd.help ||
          fd.wide > 0
        )
          fails.push(`${w}px #${sj}/photos/stats/difficulty: ${JSON.stringify(fd)}`);
        const dkD = await darkCards(dq, '#view .adm-kpis > div, #view .adm-scard');
        if (dkD) fails.push(`${w}px #${sj}/photos/stats/difficulty, dark theme: still light ${dkD}`);
        if (dqe.length) fails.push(`${w}px #${sj}/photos/stats/difficulty: ${dqe.slice(0, 3).join(' | ')}`);
        await dq.close();
      }
    }
    // Photo stats › Taxa (admin-taxa.js; admin plan row 12), every subject's page: the taxa out of play with their reasons,
    // against a count made here from the files as the admin holds them (the corals' Key-only genera and game genera with no
    // photo in play; the tree subjects' species with an `out`, and those in the game with no photo in play or under their
    // target, from autosort.js treeCov), a reason on every row, the corals' and the fish's lists not empty on the demo, a
    // reason chip narrowing the list and All bringing it back, a page on the Tree for a species in the game and none for
    // one out, no sideways scroll, dark in the dark theme. The sea slugs' list may be empty: the page then says None.
    for (const [h, subj] of [
      ['photos/stats/taxa', 'corals'],
      ['fish/photos/stats/taxa', 'fish'],
      ['seaslug/photos/stats/taxa', 'seaslug']
    ]) {
      await go(h);
      await p.waitForFunction(() => document.querySelector('#view .adm-taxa'), null, {timeout: 90000}).catch(() => {});
      const tx = await p.evaluate(() => {
        const V = document.getElementById('view'),
          S = ASUBJ,
          rows = [...V.querySelectorAll('tbody tr')],
          ids = rows.map(r => r.dataset.taxon),
          chips = [...V.querySelectorAll('[data-taxa]')].map(b => [b.dataset.taxa, Number(b.querySelector('b').textContent)]);
        let want, outIds;
        if (S.sheets) {
          const D = fuData(),
            C = treeCov(FISHC.units, D.play, FISHC.species, FISHC.cand, DRAFT[S.admin.cur] || {}, fuJ);
          outIds = FISHC.raw.species.filter(s => s.out).map(s => s.id);
          want = outIds.length + C.sp.filter(r => !r.n || r.obs < r.tgt).length;
        } else {
          const game = new Set(gameOf(DATA));
          outIds = Object.keys(DATA.gen).filter(n => !game.has(n));
          want = outIds.length + [...game].filter(n => covViews(n).every(([v]) => !covOf(n, v).n)).length;
        }
        return {
          h: location.hash,
          rows: rows.length,
          want,
          all: chips.length ? chips[0] : null,
          outOk: outIds.every(id => ids.includes(id)),
          why: rows.filter(r => !r.children[2].textContent.trim() || /undefined|null/.test(r.textContent)).length,
          link: S.sheets
            ? [...V.querySelectorAll('tbody tr')]
                .map(r => [r.dataset.taxon, !!r.querySelector('a')])
                .filter(([id]) => !outIds.includes(id))
                .every(([, a]) => a)
            : null,
          outLink: rows.filter(r => outIds.includes(r.dataset.taxon) && S.sheets && r.querySelector('a')).length,
          chips: chips.length,
          note: (V.querySelector('p.note') || {}).textContent || '',
          wide: document.documentElement.scrollWidth - innerWidth
        };
      });
      if (
        tx.rows !== tx.want ||
        !tx.all ||
        tx.all[0] !== '' ||
        tx.all[1] !== tx.rows ||
        !tx.outOk ||
        tx.why ||
        tx.link === false ||
        tx.outLink ||
        (subj !== 'seaslug' && !tx.rows) ||
        (!tx.rows && tx.note !== 'None.') ||
        tx.wide > 0
      )
        fails.push(`${w}px #${h}: Taxa ${JSON.stringify(tx)}`);
      if (tx.chips > 2) {
        // one reason: its chip's count in the list, All brings the whole list back
        const nar = await p.evaluate(() => {
          const b = document.querySelectorAll('#view [data-taxa]')[1],
            n = Number(b.querySelector('b').textContent),
            k = b.dataset.taxa;
          b.click();
          const V = document.getElementById('view'),
            one = [...V.querySelectorAll('tbody tr')].length,
            on = V.querySelector('[data-taxa][aria-pressed="true"]').dataset.taxa;
          V.querySelector('[data-taxa=""]').click();
          return {n, one, on, k, back: document.querySelectorAll('#view tbody tr').length};
        });
        if (nar.one !== nar.n || nar.on !== nar.k || nar.back !== tx.rows) fails.push(`${w}px #${h}: Taxa chip ${JSON.stringify(nar)}`);
      }
      if (tx.rows) {
        const dkT = await darkCards(p, '#view .adm-tbl th');
        if (dkT) fails.push(`${w}px #${h}: Taxa, dark theme: still light ${dkT}`);
      }
    }
    // Health (To do: is something wrong?) keeps what needs action, photos everyone misses and genera that don't take off;
    // Analyses › Learning › Stops has where players stop and the genus sheets opened (Pierre, 2026-11-04, one role per
    // admin page): each from the demo answers, no sideways page scroll; a photo everyone misses opens in the lightbox.
    const health = () =>
      p.evaluate(() => ({
        secs: [...document.querySelectorAll('[data-health]')].map(s => s.dataset.health).join(' '),
        rows: document.querySelectorAll('[data-health="genera"] tbody tr').length,
        // Genus sheets opened, by experience: the three bands, then the visits whose answers so far are not known (none
        // in the demo) and All.
        sheets: [...document.querySelectorAll('[data-health="sheets"] tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ').trim()),
        wide: document.documentElement.scrollWidth - innerWidth
      }));
    await go('inbox/todo/health');
    // Every account counts (Pierre, 2026-11-04): no "Without me", "Others / Me" or "This is also me" anywhere.
    if (await p.$('[data-sf="elo"], [data-sf="who"], [data-ume]')) fails.push(`${w}px Health: a filter on your own answers is back`);
    {
      const hs = await health();
      if (hs.secs !== 'photos genera' || !hs.rows) fails.push(`${w}px Health: sections ${JSON.stringify(hs)}`);
      if (hs.wide > 0) fails.push(`${w}px Health: page ${hs.wide} px wider than the window`);
    }
    await go('analyses/learning/stops');
    {
      await p
        .waitForFunction(() => /Over 300/.test((document.querySelector('[data-health="sheets"]') || {}).innerText || ''), null, {
          timeout: 10000
        })
        .catch(() => {});
      const hs = await health();
      if (hs.secs !== 'stop sheets') fails.push(`${w}px Stops: sections ${JSON.stringify(hs)}`);
      if (hs.wide > 0) fails.push(`${w}px Stops: page ${hs.wide} px wider than the window`);
      if (hs.sheets.join(' | ') !== SHEETS_ALL) fails.push(`${w}px Stops genus sheets: ${JSON.stringify(hs.sheets)}`);
    }
    // Learning › Cards (REE-41; admin-cards.js): the Cards log joined to the answers by device, from the demo's made-up log (admin-demo.js
    // cardRows: for each subject, a card before each signed-in player's first answer on a unit but every third, a comparison
    // after their first three mix-ups there, one device a player), for every subject through the one code path (rule S1;
    // admin.js EVERY): the corals', the fish's and the sea slugs', each on its own side of the switch. One read (the Cards tab
    // and the answer log with devices, not ANS) serves the three, the three sections, the figures and the first unit; the
    // subject's own words for its units; no device id, no player and no unit's id on screen; each table's line of what it can
    // conclude while a threshold is not met (rule A5); dark as the theme sets it.
    {
      // the subject's words for its units, as the headings and the column say them (core.js SUBJECTS one, many, analyses one, many)
      const CW = {
        coral: ['genus', 'Genera', 'Genus'],
        fish: ['family or genus', 'Families and genera', 'Family or genus'],
        seaslug: ['genus', 'Genera', 'Genus']
      };
      const reads = () => p.evaluate(() => window.DEMO_CALLS.filter(c => c.k === 'cards').length),
        r0 = await reads(),
        shown = {};
      for (const sj of Object.keys(CW)) {
        const [one, many, col] = CW[sj],
          tag = `${w}px ${sj} Cards`;
        await go(`${sj}/analyses/learning/cards`);
        await p
          .waitForFunction(
            // drawn, and drawn again once the subject's registry (its units' names) is in
            () => document.querySelector('#view [data-cards]') && !/Loading/.test(document.getElementById('view').innerText) && reg(ASUBJ),
            null,
            {
              timeout: 20000
            }
          )
          .catch(() => {});
        await settle();
        const cd = await p.evaluate(() => {
          const V = document.getElementById('view'),
            kp = [...V.querySelectorAll('.adm-kpis > div')].map(d => d.innerText.replace(/\s+/g, ' ').trim()),
            // the names the subject's registry gives its units (a fish family "Moorish Idol", not its id's key "MoorishIdol")
            R = reg(ASUBJ) || {},
            names = new Set([...Object.values(R.gen || {}), ...Object.values(R.spu || {})].map(g => g.name));
          return {
            subj: ASUBJ.id,
            // the units the page names that the registry does not
            // (the tables of units: the genera after their card and the pairs, whose first column is not blank)
            unnamed: [...V.querySelectorAll('[data-cards] table')]
              .filter(t => t.querySelector('th').textContent.trim())
              .flatMap(t => [...t.querySelectorAll('tbody tr td:first-child')])
              .flatMap(t => t.textContent.split(' / '))
              .map(t => t.trim())
              .filter(t => !names.has(t)),
            tabs: [...document.querySelectorAll('#subnav a')].map(a => a.textContent.trim()),
            secs: [...V.querySelectorAll('[data-cards]')].map(s => s.dataset.cards).join(' '),
            heads: [...V.querySelectorAll('[data-cards] h3')].map(h => h.textContent.trim()),
            col: ((V.querySelector('[data-cards="units"] thead th') || {}).textContent || '').trim(),
            kp,
            first: [...V.querySelectorAll('[data-cards="first"] tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ').trim()),
            units: V.querySelectorAll('[data-cards="units"] tbody tr').length,
            pairs: V.querySelectorAll('[data-cards="cmp"] tbody tr').length,
            notes: [...V.querySelectorAll('p.note')].map(n => n.innerText.trim()),
            // a device's id, a demo player's name, a unit's id (the scheme's subject:rank:Key, or before it f:, g:, s:)
            ids: /\bdv[a-z0-9]{7}x\b|Demo\b|\b(?:coral|fish|seaslug):[a-z]+:|(?:^|[^\w])[fgs]:\w/.test(V.innerText),
            // a coral genus on the other subjects' pages
            other: ASUBJ.id !== 'coral' && Object.keys(DATA.gen).some(g => new RegExp(`\\b${g}\\b`).test(V.innerText)),
            notfor: /Not for .* yet/.test(document.getElementById('subnav').innerText + V.innerText),
            calls: window.DEMO_CALLS.filter(c => c.k === 'cards' || c.k === 'answers').map(c => c.k),
            wide: document.documentElement.scrollWidth - innerWidth,
            since: (V.querySelector('.adm-shead small') || {}).innerText,
            // The devices and the devices with answers of the demo's state now, counted from the two reads the page holds (REE-391):
            // a device is one the Cards tab logged a card or an opening on for this subject; it has answers when a row of the
            // answer log (an account not deleted, this subject's) carries it. The players' part deletes accounts, whose cards
            // stay and whose answers go, so a whole run has fewer devices with answers than the demo at the start.
            exp: (() => {
              const devs = new Set(
                  cardsParse(CRD.cards)
                    .filter(c => c.s === ASUBJ.id)
                    .map(c => c.dev)
                ),
                ans = new Set(
                  subjRows(
                    CRD.ans.filter(x => !goneRow(x)),
                    ASUBJ.id
                  )
                    .filter(r => r[0] && r[2] && typeof r[1] === 'number' && typeof r[CARDS.DEV] === 'string' && r[CARDS.DEV])
                    .map(r => r[CARDS.DEV])
                );
              return {devs: devs.size, joined: [...devs].filter(d => ans.has(d)).length};
            })()
          };
        });
        const num = i => Number((cd.kp[i] || '').replace(/[^\d]/g, '') || -1);
        shown[sj] = cd.kp.join(' | ');
        if (cd.subj !== sj) fails.push(`${tag}: the page is the ${cd.subj}'s`);
        // the tab lists the view for the subject, and no line says it is not there
        if (!cd.tabs.includes('Cards') || cd.notfor)
          fails.push(`${tag}: not offered ${JSON.stringify({tabs: cd.tabs, notfor: cd.notfor})}`);
        if (cd.secs !== 'first units cmp') fails.push(`${tag}: sections ${JSON.stringify(cd)}`);
        // the subject's own words for its units, in the headings and the column
        if (cd.heads.join(' | ') !== `First answers on a ${one} | ${many} after their card | After a comparison` || cd.col !== col)
          fails.push(`${tag}: words ${JSON.stringify({heads: cd.heads, col: cd.col})}`);
        // the demo's log: cards and comparisons of several devices, the devices and the devices with answers as the state now has
        // them (every device with answers when the players' part has not run before this: it deletes accounts); the corals' the
        // most, the other subjects' a few players each
        const [mc, mo, md] = sj === 'coral' ? [41, 5, 5] : [1, 1, 2];
        if (
          !(num(0) >= mc) ||
          !(num(1) >= mo) ||
          !(num(2) >= md) ||
          num(2) !== cd.exp.devs ||
          num(3) !== cd.exp.joined ||
          !(num(3) > 0) ||
          (!run.has('players') && num(3) !== num(2))
        )
          fails.push(`${tag}: figures ${JSON.stringify({kp: cd.kp, exp: cd.exp})}`);
        if (cd.first.length !== 2 || !/^After its card \d+ [\d–]/.test(cd.first[0]) || !/^No card logged \d+/.test(cd.first[1]))
          fails.push(`${tag}: first answers ${JSON.stringify(cd.first)}`);
        if (sj === 'coral' && !/^After its card \d+ \d+% \d+% [+−\d]/.test(cd.first[0]))
          fails.push(`${tag}: first answers' figures ${JSON.stringify(cd.first)}`);
        if (!cd.units || !cd.pairs) fails.push(`${tag}: units ${cd.units}, pairs ${cd.pairs}`);
        // each table says what it takes while its threshold is not met (rule A5)
        if (!cd.notes.some(n => /^Not enough data yet: .* first answers after a card/.test(n)))
          if (sj !== 'coral') fails.push(`${tag}: notes ${JSON.stringify(cd.notes)}`);
        if (cd.ids) fails.push(`${tag}: a device id, a player's name or a unit's id on the page`);
        if (cd.unnamed.length) fails.push(`${tag}: units not named as the registry names them ${JSON.stringify(cd.unnamed.slice(0, 5))}`);
        if (cd.other) fails.push(`${tag}: a coral genus on the page`);
        if (cd.wide > 0) fails.push(`${tag}: page ${cd.wide} px wider than the window`);
        if (!cd.since) fails.push(`${tag}: no start date`);
        const dk = await darkCards(p, '.adm-scard');
        if (dk) fails.push(`${tag}: still light in dark: ${dk}`);
        // SHOTS: the page in light and dark (2x, rule W17)
        if (process.env.SHOTS)
          for (const th of ['light', 'dark']) {
            await p.evaluate(t => (document.documentElement.dataset.theme = t), th);
            await p.screenshot({path: require('path').join(process.env.SHOTS, `cards-${sj}-${w}-${th}.png`), fullPage: true});
          }
        await p.evaluate(() => (document.documentElement.dataset.theme = 'light'));
      }
      // the subjects have their own figures (the page follows the switch, it does not draw the corals' three times)
      if (new Set(Object.values(shown)).size !== 3) fails.push(`${w}px Cards: the same figures for every subject ${JSON.stringify(shown)}`);
      // the page made its own reads (the log, with the answers with devices): one for the three subjects, and drawn again after
      // another page it makes none (kept 5 minutes)
      const r1 = await reads();
      // (none when an earlier part of this run had read them: the read is kept 5 minutes)
      if (!r1 || r1 - r0 > 1) fails.push(`${w}px Cards: ${r1 - r0} reads for the three subjects`);
      await go('analyses/learning/stops');
      await go('analyses/learning/cards');
      await p
        .waitForFunction(() => document.querySelector('#view [data-cards]'), null, {timeout: 20000})
        .catch(() => fails.push(`${w}px Cards: not drawn again`));
      if ((await reads()) !== r1) fails.push(`${w}px Cards: reads ${r1}, then ${await reads()} after leaving and coming back`);
    }
    // Fish admin at parity (Pierre, 2026-11-08: "j'ai besoin d'avoir les outils pour pouvoir continuer d'avancer"): Stops
    // and Health follow the Corals | Fish switch (rule A4). With the demo's fish answers (the script of today: its three
    // fish players), Stops counts the fish players, names the fish units in their own column and counts the fish sheets
    // opened; Health lists every unit of the fish slate and every fish genus answered by name, nothing of the corals'.
    // Once, at 1280 and 360 px.
    if (once) {
      const VER = Number(/const VERSION = (\d+);/.exec(fs.readFileSync(path.join(ROOT, 'tools/sync/Code.gs'), 'utf8'))[1]);
      for (const vw of [1280, 360]) {
        const fc = await b.newContext({viewport: {width: vw, height: 900}, serviceWorkers: 'block'});
        await fc.route(
          u => !u.href.startsWith(base),
          r => r.abort()
        );
        const fq = await fc.newPage(),
          fe = [];
        fq.on('pageerror', e => fe.push(e.message));
        await fq.goto(base + `admin.html?demo&v=${VER}#fish/analyses/learning/stops`);
        await fq
          .waitForFunction(
            () =>
              cur === 'analyses/learning/stops' &&
              FISHA &&
              /Players/.test((document.querySelector('.adm-kpis') || {}).textContent || '') &&
              /\d/.test((document.querySelector('[data-health="sheets"] tbody') || {}).textContent || ''),
            null,
            {timeout: 90000}
          )
          .catch(() => fe.push('Stops not drawn'));
        const st = await fq.evaluate(() => {
          const V = document.getElementById('view'),
            k = [...document.querySelectorAll('.adm-kpis > *')].map(e => e.textContent);
          return {
            players: (k.find(t => /Players/.test(t)) || '').replace(/\D/g, ''),
            want: String(new Set(rowsOf().map(r => r[0])).size),
            sheets: (document.querySelector('[data-health="sheets"] h3') || {}).textContent || '',
            last: [...V.querySelectorAll('[data-health="stop"] th')].map(e => e.textContent),
            // the subject's words for its units (admin.js stopWord: SUBJECTS analyses one, else one)
            word: stopWord(ASUBJ),
            ids: (V.textContent.match(/\b[fgs]:[A-Z]\w*/g) || []).slice(0, 3),
            open: document.querySelectorAll('[data-health="sheets"] tbody tr').length,
            wide: document.documentElement.scrollWidth - innerWidth
          };
        });
        if (
          st.want === '0' ||
          st.players !== st.want ||
          st.sheets !== 'Family, genus and species sheets opened' ||
          !/^Family/.test(st.word) ||
          !st.last.includes(st.word) ||
          st.ids.length ||
          !st.open ||
          st.wide > 0
        )
          fe.push(`Stops ${JSON.stringify(st)}`);
        await fq.evaluate(() => (location.hash = '#fish/inbox/todo/health'));
        await fq
          .waitForFunction(() => cur === 'inbox/todo/health' && document.querySelector('[data-health="genera"] tbody tr'), null, {
            timeout: 60000
          })
          .catch(() => fe.push('Health not drawn'));
        const hl = await fq.evaluate(() => {
          const V = document.getElementById('view');
          return {
            h3: [...V.querySelectorAll('h3')].map(e => e.textContent.replace(/\s*\d+$/, '')),
            rows: V.querySelectorAll('[data-health="genera"] tbody tr').length,
            // its slate (the families) and the scientific genera its answers met (g:Chromis), one row each
            slate:
              FISHA.slate.length +
              new Set(
                rowsOf()
                  .map(r => r[2])
                  .filter(u => typeof u === 'string' && u.startsWith(ASUBJ.sheets.genus) && !FISHA.slate.includes(u))
              ).size,
            head: (V.querySelector('[data-health="genera"] th') || {}).textContent || '',
            want: [stopWord(ASUBJ), `Photos everyone misses | ${manyWord(ASUBJ)} that don't take off`],
            ids: (V.textContent.match(/\b[fgs]:[A-Z]\w*/g) || []).slice(0, 3),
            coral: V.querySelectorAll('[data-health="photos"] .adm-htile').length,
            wide: document.documentElement.scrollWidth - innerWidth
          };
        });
        if (
          !/^Families/.test(hl.want[1].split(' | ')[1]) ||
          hl.h3.join(' | ') !== hl.want[1] ||
          hl.rows !== hl.slate ||
          hl.head !== hl.want[0] ||
          hl.ids.length ||
          hl.coral ||
          hl.wide > 0
        )
          fe.push(`Health ${JSON.stringify(hl)}`);
        if (fe.length) fails.push(`${vw}px Fish Stops and Health: ${fe.slice(0, 4).join(' | ')}`);
        await fc.close();
      }
      // Fish admin at parity, the next step: Analyses › Learning › Answer log and Analyses › Difficulty › Pairs follow the
      // Corals | Fish switch (rule A4). The demo's fish answers are family questions picked from choices; a few genus
      // questions, typed answers, a mix-up of two genera of one family and one of two families of one key group are added
      // to its log (as the fresh Health block below does). The Answer log: the fish players and answers only, the families and genera by name (an IMR sub-entry
      // with its IMR name), the questions on each rank and typed against picked, no Elo column (the sheet sends the corals'
      // levels), no compare page; Pairs: the two genera start as look-alikes, the two families as Key group (the game's
      // start, model.js confPrior), the fish photos and observations, the typed
      // mix-ups apart; no raw unit id, no coral genus, no sideways scroll. Once, at 1280 and 390 px.
      for (const vw of [1280, 390]) {
        const VER = Number(/const VERSION = (\d+);/.exec(fs.readFileSync(path.join(ROOT, 'tools/sync/Code.gs'), 'utf8'))[1]),
          fc = await b.newContext({viewport: {width: vw, height: 900}, serviceWorkers: 'block'});
        await fc.route(
          u => !u.href.startsWith(base),
          r => r.abort()
        );
        const fq = await fc.newPage(),
          fe = [];
        fq.on('pageerror', e => fe.push(e.message));
        await fq.goto(base + `admin.html?demo&v=${VER}#fish/analyses/learning/answer-log`);
        await fq
          .waitForFunction(
            () => cur === 'analyses/learning/answer-log' && FISHA && ANS && document.querySelector('#view .adm-scard'),
            null,
            {
              timeout: 90000
            }
          )
          .catch(() => fe.push('Answer log not drawn'));
        const ok = await fq.evaluate(() => {
          const R = rowsOf(),
            ids = [...new Set(R.map(r => r[0]))].slice(0, 2),
            ph = Object.keys(FISHA.ph),
            add = [];
          if (!R.length || ids.length < 2) return false;
          let t = Date.now() - 300 * 60e3;
          const mk = (id, shown, ans, right, mode, ch) =>
            Object.assign([...R[0]], {0: id, 1: (t += 1000), 2: shown, 3: ans, 4: right, 5: mode, 6: ph[add.length % ph.length], 10: ch});
          ids.forEach(id => {
            for (let i = 0; i < 6; i++)
              add.push(
                mk(
                  id,
                  'g:Amphiprion',
                  i % 2 ? 'g:Amphiprion' : 'g:Chromis',
                  i % 2,
                  'quiz',
                  'g:Amphiprion g:Chromis g:Dascyllus g:Pomacentrus'
                )
              );
            // the typed text (15) and no spelling step (16): a long one with no space on the mix-ups, which the Typed text
            // card cuts in its cell (no sideways scroll at 390)
            for (let i = 0; i < 4; i++)
              add.push(
                Object.assign(mk(id, 'g:Chromis', i % 3 ? 'g:Chromis' : 'g:Pomacentrus', i % 3 ? 1 : 0, 'quiz|t', ''), {
                  15: i % 3 ? 'Chromis' : 'Pomacentruspomacentruspomacentruspomacen',
                  16: null,
                  // the texts refused before it (23, sheet v228): the Refused texts card, most frequent first
                  23: i % 3 ? null : i ? ['Damselfish'] : ['damselfish ', 'xyz' + 'z'.repeat(37)]
                })
              );
            // two families of one key group no source declares look-alikes: Pairs starts them as the game does (Key group)
            for (let i = 0; i < 3; i++)
              add.push(
                mk(
                  id,
                  'f:Surgeonfishes',
                  i ? 'f:Surgeonfishes' : 'f:Rabbitfishes',
                  i ? 1 : 0,
                  'quiz',
                  'f:Surgeonfishes f:Rabbitfishes f:Wrasses f:Gobies'
                )
              );
          });
          ANS = {...ANS, all: [...(ANS.all || ANS.rows || []), ...add]};
          render();
          return true;
        });
        if (!ok) fe.push('no fish answers in the demo');
        const seen = () =>
          fq.evaluate(() => {
            const V = document.getElementById('view');
            return {
              h3: [...V.querySelectorAll('.adm-scard h3')].map(h => h.textContent.trim()),
              cond: [...V.querySelectorAll('.adm-scard')]
                .filter(x => /^Conditions/.test(x.textContent))
                .map(x => [...x.querySelectorAll('td:first-child')].map(td => td.textContent))
                .flat(),
              th: [...V.querySelectorAll('th')].map(e => e.textContent.trim()),
              players: ([...document.querySelectorAll('.adm-kpis > *')].find(e => /Players/i.test(e.textContent)) || {}).textContent || '',
              want: String(new Set(rowsOf().map(r => r[0])).size),
              imr: [...V.querySelectorAll('td small')].map(e => e.textContent),
              // an IMR sub-entry's tag (fishAdmin imr): its IMR name, after the organisation's short name (core.js ORG)
              imrWant: FISHA.imr['g:Amphiprion'] ? ORG.short + ' ' + FISHA.imr['g:Amphiprion'] : '',
              cmp: V.querySelectorAll('a[href*="cmp-"]').length,
              ids: (V.textContent.match(/\b[fgs]:[A-Z]\w*/g) || []).slice(0, 3),
              coral: Object.keys(DATA.gen)
                .filter(g => new RegExp(`\\b${g}\\b`).test(V.textContent))
                .slice(0, 3),
              pair: [...V.querySelectorAll('tr')]
                .filter(tr => /Amphiprion · Chromis/.test(tr.textContent))
                .map(tr => tr.cells[1].textContent),
              key: [...V.querySelectorAll('tr')]
                .filter(tr => /Rabbitfishes · Surgeonfishes|Surgeonfishes · Rabbitfishes/.test(tr.textContent))
                .map(tr => tr.cells[1].textContent),
              zo: V.querySelectorAll('[data-zo]').length,
              // the Typed text card's texts as typed, each in its capped cell (title: the whole text)
              tt: [...V.querySelectorAll('.adm-scard')]
                .filter(x => /^Typed text/.test(x.textContent))
                .flatMap(x => [...x.querySelectorAll('td .adm-cut')].map(e => e.title)),
              // the Refused texts card: each text with its count, and the KPI of the typed answers that came after one
              rf: [...V.querySelectorAll('.adm-scard')]
                .filter(x => /^Refused texts/.test(x.textContent))
                .flatMap(x => [...x.querySelectorAll('tr')].slice(1).map(tr => `${tr.cells[0].textContent}=${tr.cells[1].textContent}`)),
              rfk: [...V.querySelectorAll('.adm-kpis div')]
                .filter(x => /Typed after refused/.test(x.textContent))
                .map(x => x.textContent.replace(/\s+/g, ' ').trim()),
              wide: document.documentElement.scrollWidth - innerWidth
            };
          });
        const lg = await seen();
        if (
          lg.h3.join(' | ') !== 'Learning curve | Calibration | Conditions | Families and genera | Mix-ups' ||
          ['Family questions', 'Genus questions', 'Typed', 'From choices'].some(c => !lg.cond.includes(c)) ||
          lg.cond.some(c => /view|corallites/i.test(c)) ||
          lg.th.includes('Elo') ||
          !lg.players.includes(lg.want) ||
          !lg.imrWant ||
          !lg.imr.includes(lg.imrWant) ||
          lg.cmp ||
          lg.ids.length ||
          lg.coral.length ||
          lg.wide > 0
        )
          fe.push(`Answer log ${JSON.stringify(lg)}`);
        await fq.evaluate(() => (location.hash = '#fish/analyses/difficulty/pairs'));
        await fq
          .waitForFunction(() => cur === 'analyses/difficulty/pairs' && document.querySelector('#view .adm-scard'), null, {timeout: 60000})
          .catch(() => fe.push('Pairs not drawn'));
        const pr = await seen();
        // SHOTS: the Typed text card, light then dark (rule W17), the theme put back as it was
        if (process.env.SHOTS) {
          const th0 = await fq.evaluate(() => document.documentElement.dataset.theme || '');
          for (const th of ['light', 'dark']) {
            await fq.evaluate(t => (document.documentElement.dataset.theme = t), th);
            const card = (
              await fq.evaluateHandle(() => [...document.querySelectorAll('#view .adm-scard')].find(x => /^Typed text/.test(x.textContent)))
            ).asElement();
            if (card) await card.screenshot({path: path.join(process.env.SHOTS, `fish-typed-text-${vw}-${th}.png`)});
          }
          await fq.evaluate(t => (t ? (document.documentElement.dataset.theme = t) : delete document.documentElement.dataset.theme), th0);
        }
        if (
          // Typed text: the typed mix-ups above as typed (admin.js typedText), the long one cut in its cell
          pr.h3.join(' | ') !== 'Pairs | Photos | Observations | Species | Typed | Typed text | Refused texts' ||
          pr.tt.join() !== 'pomacentruspomacentruspomacentruspomacen' ||
          // Refused texts: as typed (lower case, trimmed), most frequent first; the KPI of the typed answers after one
          // (the fixture above is added for two players: twice each)
          pr.rf.join() !== `damselfish=4,xyz${'z'.repeat(37)}=2` ||
          pr.rfk.join() !== '4/8Typed after refused texts' ||
          pr.pair.join() !== 'Look-alike' ||
          pr.key.join() !== 'Key group' ||
          !pr.zo ||
          pr.cmp ||
          pr.ids.length ||
          pr.coral.length ||
          pr.wide > 0
        )
          fe.push(`Pairs ${JSON.stringify(pr)}`);
        // a fish photo enlarges alone, its family named in the caption
        else {
          await fq.click('#view [data-zo]');
          const lb = await fq.evaluate(() => ({
            open: !$('lightbox').hidden,
            cap: ($('lightbox').querySelector('.lb-cap') || {}).textContent || ''
          }));
          if (!lb.open || /\b[fgs]:[A-Z]/.test(lb.cap) || !lb.cap.trim()) fe.push(`a photo enlarged ${JSON.stringify(lb)}`);
          await fq.keyboard.press('Escape');
        }
        // Difficulty › Heatmap on the fish side (admin-heatmap.js; Pierre, 2026-11-14, Q123 m): one map per rank asked
        // (Families, Genera: the genus questions added above), every family of the game on the map in its identification
        // key group's block, the genera in their family's block in italics; the cells add up to the Mix-ups count; named,
        // never by id; no compare link (the fish have none); the A5 line while most cells are under CONF.N offers.
        await fq.evaluate(() => (location.hash = '#fish/analyses/difficulty/heatmap'));
        await fq
          .waitForFunction(() => cur === 'analyses/difficulty/heatmap' && document.querySelector('#view .adm-hmt'), null, {timeout: 60000})
          .catch(() => fe.push('Heatmap not drawn'));
        const hmF = () =>
          fq.evaluate(() => {
            const V = document.getElementById('view'),
              T = V.querySelector('.adm-hmt');
            if (!T) return null;
            const kp = Object.fromEntries(
              [...V.querySelectorAll('.adm-kpis > div')].map(d => [d.querySelector('span').textContent, d.querySelector('b').textContent])
            );
            return {
              ranks: [...V.querySelectorAll('[data-sf="hr"]')].map(
                b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')
              ),
              rows: T.querySelectorAll('tbody tr').length,
              cols: T.querySelectorAll('thead .hm-col').length,
              slate: FISHA.slate.length,
              names: [...T.querySelectorAll('tbody .hm-row')].map(th => th.textContent),
              it: T.querySelectorAll('tbody .hm-row.hm-it').length,
              fams: [...T.querySelectorAll('.hm-fam')].map(th => th.title),
              sum: [...T.querySelectorAll('td')].reduce((t, e) => t + (Number(e.textContent) || 0), 0),
              mix: kp['Mix-ups'],
              links: T.querySelectorAll('td a').length,
              note: (V.querySelector('p.note') || {}).textContent || '',
              ids: (V.textContent.match(/\b[fgs]:[A-Z]\w*/g) || []).slice(0, 3),
              wide: document.documentElement.scrollWidth - innerWidth
            };
          });
        const hf = await hmF();
        if (
          !hf ||
          hf.ranks.join() !== 'Families*,Genera' ||
          hf.rows < hf.slate ||
          hf.cols !== hf.rows ||
          hf.it ||
          hf.fams.length < 3 ||
          !hf.fams.every(t => /^\d+\. \S/.test(t)) ||
          String(hf.sum) !== hf.mix ||
          !hf.sum ||
          !hf.links || // a cell links to the pair's Compare page on the site, now that the fish have it (Q437)
          hf.ids.length ||
          hf.wide > 0
        )
          fe.push(`Heatmap, families ${JSON.stringify({...hf, names: undefined})}`);
        else {
          await fq.click('#view [data-sf="hr"][data-v="genus"]');
          await fq.waitForFunction(() => document.querySelector('#view [data-sf="hr"][data-v="genus"][aria-pressed="true"]'), null, {
            timeout: 30000
          });
          const hg = await hmF();
          if (
            !hg ||
            ['Amphiprion', 'Chromis', 'Dascyllus', 'Pomacentrus'].some(g => !hg.names.includes(g)) ||
            hg.it !== hg.rows ||
            !hg.fams.includes('Damselfishes') ||
            String(hg.sum) !== hg.mix ||
            !hg.sum ||
            !/^Not enough data yet: \d+ of the \d+ cells offered are under \d+ offers; about \d+ more answers with choices at this rank/.test(
              hg.note
            ) ||
            hg.ids.length ||
            hg.wide > 0
          )
            fe.push(`Heatmap, genera ${JSON.stringify(hg)}`);
          // a log with genus questions only: no switch, still the genera in their family's block (Codex review #1012)
          const solo = await fq.evaluate(() => {
            const keep = ANS;
            ANS = {...ANS, all: (ANS.all || ANS.rows).filter(r => !(rowSubject(r) === ASUBJ.id && /^f:/.test(r[2])))};
            render();
            const T = document.querySelector('#view .adm-hmt'),
              out = {
                sw: !!document.querySelector('#view [data-sf="hr"]'),
                rows: T ? T.querySelectorAll('tbody tr').length : 0,
                it: T ? T.querySelectorAll('tbody .hm-row.hm-it').length : -1,
                fams: T ? [...T.querySelectorAll('.hm-fam')].map(th => th.title) : []
              };
            ANS = keep;
            render();
            return out;
          });
          if (solo.sw || !solo.rows || solo.it !== solo.rows || !solo.fams.includes('Damselfishes'))
            fe.push(`Heatmap, genus questions only ${JSON.stringify(solo)}`);
          // species questions (the species level's units, s:s091: core.js treeSpUnits): the Species rank on the map, each
          // unit named by its scientific name, in its genus's block, never by its id (F15)
          const spWant = await fq.evaluate(() => {
            const R = rowsOf(),
              ids = [...new Set(R.map(r => r[0]))].slice(0, 2),
              ph = Object.keys(FISHA.ph),
              by = {};
            Object.entries(FISHA.spu).forEach(([id, u]) => u.genus && (by[u.genus] = by[u.genus] || []).push(id));
            const G = Object.keys(by)
              .filter(g => by[g].length >= 2)
              .slice(0, 2);
            if (!R.length || ids.length < 2 || G.length < 2) return null;
            let t = Date.now() - 200 * 60e3;
            const add = [];
            ids.forEach(id =>
              G.forEach(g => {
                // four choices (as the game asks), five of six right: the player's answers count (core.js trustOf)
                const [a, c] = by[g],
                  [d, e] = by[G.find(x => x !== g)];
                for (let i = 0; i < 6; i++)
                  add.push(
                    Object.assign([...R[0]], {
                      0: id,
                      1: (t += 1000),
                      2: a,
                      3: i ? a : c,
                      4: i ? 1 : 0,
                      5: 'quiz',
                      6: ph[0],
                      10: `${a} ${c} ${d} ${e}`
                    })
                  );
              })
            );
            ANS = {...ANS, all: [...(ANS.all || ANS.rows || []), ...add]};
            render();
            const gn = g => (FISHA.gen[g] || {}).name || g.replace(/^[a-z]:/, '');
            return {names: G.flatMap(g => by[g].slice(0, 2).map(id => FISHA.spu[id].name)), fams: G.map(gn)};
          });
          if (!spWant) fe.push('no species units to ask in the demo');
          else {
            await fq.click('#view [data-sf="hr"][data-v="species"]');
            await fq.waitForFunction(() => document.querySelector('#view [data-sf="hr"][data-v="species"][aria-pressed="true"]'), null, {
              timeout: 30000
            });
            const hs = await fq.evaluate(() => {
              const T = document.querySelector('#view .adm-hmt');
              return T
                ? {
                    names: [...T.querySelectorAll('tbody .hm-row')].map(th => th.textContent),
                    fams: [...T.querySelectorAll('.hm-fam')].map(th => th.title),
                    ids: (document.getElementById('view').textContent.match(/\bs:s?\d+\w*|\bs\d{3}\b/g) || []).slice(0, 3)
                  }
                : null;
            });
            if (!hs || spWant.names.some(n => !hs.names.includes(n)) || spWant.fams.some(g => !hs.fams.includes(g)) || hs.ids.length)
              fe.push(`Heatmap, species ${JSON.stringify({want: spWant, got: hs})}`);
            // Pairs names them too (repUnit)
            await fq.evaluate(() => (location.hash = '#fish/analyses/difficulty/pairs'));
            await fq
              .waitForFunction(() => cur === 'analyses/difficulty/pairs' && document.querySelector('#view .adm-scard'), null, {
                timeout: 60000
              })
              .catch(() => fe.push('Pairs not drawn (species)'));
            const ps = await fq.evaluate(() => ({
              txt: document.getElementById('view').textContent,
              ids: (document.getElementById('view').textContent.match(/\bs:s?\d+\w*|\bs\d{3}\b/g) || []).slice(0, 3)
            }));
            if (ps.ids.length || spWant.names.slice(0, 2).some(n => !ps.txt.includes(n)))
              fe.push(`Pairs, species ${JSON.stringify({want: spWant.names.slice(0, 2), ids: ps.ids})}`);
            await fq.evaluate(() => (location.hash = '#fish/analyses/difficulty/heatmap'));
            await fq.waitForFunction(() => cur === 'analyses/difficulty/heatmap' && document.querySelector('#view .adm-hmt'), null, {
              timeout: 60000
            });
          }
          await fq.click('#view [data-sf="hr"][data-v="family"]');
        }
        if (fe.length) fails.push(`${vw}px Fish Answer log, Pairs and Heatmap: ${fe.slice(0, 4).join(' | ')}`);
        await fc.close();
      }
      // Difficulty › Heatmap of a subject with units at several ranks played at the genus (SUBJECTS sheets, core.js
      // unitRankOf: the sea slugs; the corals' one rank is the genus too; Q123 m, after #1020):
      // the Analyses views the fish have (SUBJECTS analyses, #1060), its Heatmap among them; every genus of its game on
      // the map in italics, by name, in its family's block, the families in their taxonomic group (a column of the groups, the tree's taxa); the cells add up to the Mix-ups count; the A5
      // line over its few made-up answers (admin-demo.js: Ana's count, Mara's not yet: her map says why); with no answer
      // at all, Not enough data yet. No raw unit id, no sideways scroll. Once, at 1280 and 390 px.
      for (const vw of [1280, 390]) {
        const VER = Number(/const VERSION = (\d+);/.exec(fs.readFileSync(path.join(ROOT, 'tools/sync/Code.gs'), 'utf8'))[1]),
          gc = await b.newContext({viewport: {width: vw, height: 900}, serviceWorkers: 'block'});
        await gc.route(
          u => !u.href.startsWith(base),
          r => r.abort()
        );
        const gq = await gc.newPage(),
          ge = [];
        gq.on('pageerror', e => ge.push(e.message));
        await gq.goto(base + `admin.html?demo&v=${VER}`);
        const at = await gq
          .waitForFunction(
            () => typeof SUBJECTS !== 'undefined' && (SUBJECTS.find(S => S.sheets && unitRankOf(S) === 'genus') || {}).hash,
            null,
            {
              timeout: 60000
            }
          )
          .then(h => h.jsonValue())
          .catch(() => null);
        if (!at) ge.push('no subject played at the genus');
        else {
          await gq.evaluate(h => (location.hash = '#' + h + 'analyses/difficulty/heatmap'), at);
          await gq
            // drawn once its tree is read (unitAdmin: the units' names, blocks and groups)
            .waitForFunction(
              () => cur === 'analyses/difficulty/heatmap' && unitRegOf(ASUBJ) && document.querySelector('#view .adm-hmt .hm-sup'),
              null,
              {timeout: 90000}
            )
            .catch(() => ge.push('Heatmap not drawn'));
          const hs = await gq.evaluate(() => {
            const V = document.getElementById('view'),
              T = V.querySelector('.adm-hmt'),
              FA = unitRegOf(ASUBJ);
            if (!T || !FA) return null;
            const kp = Object.fromEntries(
              [...V.querySelectorAll('.adm-kpis > div')].map(d => [d.querySelector('span').textContent, d.querySelector('b').textContent])
            );
            return {
              views: TABS.filter(t => t[3] === 'analyses').flatMap(t => t[2].map(([h]) => h).filter(h => hasPage(ASUBJ, h))),
              fishViews: TABS.filter(t => t[3] === 'analyses').flatMap(t =>
                t[2].map(([h]) => h).filter(h => hasPage(subjectOf('fish'), h))
              ),
              sw: !!V.querySelector('[data-sf="hr"]'),
              rows: T.querySelectorAll('tbody tr').length,
              cols: T.querySelectorAll('thead .hm-col').length,
              slate: FA.slate.length,
              it: T.querySelectorAll('tbody .hm-row.hm-it').length,
              fams: [...T.querySelectorAll('.hm-fam:not(.hm-sup)')].map(th => th.title),
              famsWant: [...new Set(FA.slate.map(g => FA.gen[FA.fam[g]].name))].sort(),
              sups: [...T.querySelectorAll('.hm-sup')].map(th => th.title),
              supsWant: FA.taxa.groups.map(g => g.title).sort(),
              sum: [...T.querySelectorAll('td')].reduce((t, e) => t + (Number(e.textContent) || 0), 0),
              mix: kp['Mix-ups'],
              note: (V.querySelector('p.note') || {}).textContent || '',
              players: [...V.querySelectorAll('[data-hmwho] option')].filter(o => o.value).map(o => [o.value, o.textContent]),
              ids: (V.textContent.match(/\b[fgs]:[A-Z]\w*/g) || []).slice(0, 3),
              wide: document.documentElement.scrollWidth - innerWidth
            };
          });
          if (
            !hs ||
            hs.views.join() !== hs.fishViews.join() ||
            !hs.views.includes('analyses/difficulty/heatmap') ||
            hs.sw ||
            hs.rows !== hs.slate ||
            hs.cols !== hs.rows ||
            hs.it !== hs.rows ||
            [...hs.fams].sort().join() !== hs.famsWant.join() ||
            [...hs.sups].sort().join() !== hs.supsWant.join() ||
            String(hs.sum) !== hs.mix ||
            !hs.sum ||
            !/^Not enough data yet: \d+ of the \d+ cells offered are under \d+ offers; about \d+ more answers with choices to bring them there\.$/.test(
              hs.note
            ) ||
            hs.ids.length ||
            hs.wide > 0
          )
            ge.push(`pooled ${JSON.stringify({...hs, famsWant: undefined, fishViews: undefined})}`);
          // Mara's few answers do not count yet: her map says so
          const mara = hs && hs.players.find(p => p[1] === 'Mara Demo');
          if (!mara) ge.push('Mara not in the picker');
          else {
            await gq.evaluate(h => (location.hash = h), `#${at}analyses/difficulty/heatmap?player=${encodeURIComponent(mara[0])}`);
            await gq.waitForFunction(id => hashQuery().get('player') === id && document.querySelector('#view .adm-hmt'), mara[0], {
              timeout: 30000
            });
            const mn = await gq.evaluate(() => (document.querySelector('#view p.note') || {}).textContent || '');
            if (!/^Not enough data yet: their answers count in the mix-ups once they are \d+ or more/.test(mn)) ge.push(`Mara: ${mn}`);
            await gq.evaluate(h => (location.hash = h), `#${at}analyses/difficulty/heatmap`);
            await gq.waitForFunction(() => !hashQuery().get('player') && document.querySelector('#view .adm-hmt'), null, {timeout: 30000});
          }
          // no answer at all in this subject (one just opened to its group): one line, no map
          const none = await gq.evaluate(() => {
            const keep = ANS;
            ANS = {...ANS, all: (ANS.all || ANS.rows).filter(r => rowSubject(r) !== ASUBJ.id)};
            render();
            const o = {
              map: !!document.querySelector('#view .adm-hmt, #view .adm-kpis'),
              note: [...document.querySelectorAll('#view p.note')].map(e => e.textContent)
            };
            ANS = keep;
            render();
            return o;
          });
          if (none.map || none.note.join() !== 'Not enough data yet: no answers yet.') ge.push(`no answers ${JSON.stringify(none)}`);
        }
        if (ge.length) fails.push(`${vw}px Heatmap of a subject played at the genus: ${ge.slice(0, 4).join(' | ')}`);
        await gc.close();
      }
      // Fish admin at parity, Journey details: a fish Journey names its units as the Answer log does (a family by name, a
      // genus in italics, an IMR sub-entry with its IMR name), titles and the chart's tooltips included; its Cards and
      // steps say the subject's words (Open all families), the genus cards (admin-demo.js: Ben's fish saved copy) and the
      // steps of the path (admin-journey.js jSteps: circles 2 and 3, the first genus question), also as marks on the
      // chart; Games counts the fish formats and the questions on each rank, without the Custom quiz the fish do not have
      // yet, with the Duel tab's row; its sheets opened in the fish words. Ben's log gets, after his demo answers, a family of each
      // later circle, genus questions and typed answers. Then a fish session of the Journey unfolds, its names too. No raw
      // unit id, no coral genus, no sideways scroll. Once, at 1280 and 390 px; SHOTS: the page in light and dark (2x).
      for (const vw of [1280, 390]) {
        const VER = Number(/const VERSION = (\d+);/.exec(fs.readFileSync(path.join(ROOT, 'tools/sync/Code.gs'), 'utf8'))[1]),
          fc = await b.newContext({
            viewport: {width: vw, height: 900},
            serviceWorkers: 'block',
            ...(process.env.SHOTS ? {deviceScaleFactor: 2} : {})
          });
        await fc.route(
          u => !u.href.startsWith(base),
          r => r.abort()
        );
        const fq = await fc.newPage(),
          fe = [];
        fq.on('pageerror', e => fe.push(e.message));
        await fq.goto(base + `admin.html?demo&v=${VER}#fish/players/list/journey/Ben%20Demo`);
        await fq
          .waitForFunction(
            () =>
              cur === 'players/list/journey/Ben Demo' &&
              FISHA &&
              ANS &&
              /Cards/.test((document.querySelector('.adm-journey') || {}).textContent),
            null,
            {timeout: 90000}
          )
          .catch(() => fe.push('Journey not drawn'));
        const ok = await fq.evaluate(() => {
          const id = (USERS.users.find(u => u.name === 'Ben Demo') || {}).id,
            R = rowsOf()
              .filter(r => r[0] === id)
              .sort((a, b) => a[1] - b[1]),
            last = R[R.length - 1],
            ph = Object.keys(FISHA.ph),
            fam = c => (Object.values(FISHA.gen).find(g => g.circle === c) || {}).id,
            add = [];
          if (!last || !fam(2) || !fam(3)) return false;
          let t = last[1];
          const mk = (shown, ans, right, mode, ch) =>
            Object.assign([...last], {1: (t += 30e3), 2: shown, 3: ans, 4: right, 5: mode, 6: ph[add.length % ph.length], 10: ch});
          add.push(mk(fam(2), fam(2), 1, 'quiz', [fam(2), 'f:Wrasses', 'f:Snappers', 'f:Angelfishes'].join(' ')));
          add.push(mk(fam(3), 'f:Wrasses', 0, 'quiz', [fam(3), 'f:Wrasses', 'f:Snappers', 'f:Angelfishes'].join(' ')));
          for (let i = 0; i < 6; i++)
            add.push(
              mk('g:Amphiprion', i % 2 ? 'g:Amphiprion' : 'g:Chromis', i % 2, 'quiz', 'g:Amphiprion g:Chromis g:Dascyllus g:Pomacentrus')
            );
          for (let i = 0; i < 4; i++) add.push(mk('g:Chromis', i % 3 ? 'g:Chromis' : 'g:Pomacentrus', i % 3 ? 1 : 0, 'quiz|t', ''));
          ANS = {...ANS, all: [...(ANS.all || ANS.rows || []), ...add]};
          render();
          return true;
        });
        if (!ok) fe.push("no fish answers of Ben's in the demo");
        // The steps (the log) and the cards (Ben's saved copy, read on its own: Cards: loading… until then) both drawn.
        await fq
          .waitForFunction(
            () =>
              (t => /Genus questions/.test(t) && /Open all families/.test(t))((document.querySelector('.adm-journey') || {}).textContent),
            null,
            {timeout: 30000}
          )
          .catch(() => fe.push('the steps or the cards never drawn'));
        // What the page says, with every attribute but the links' (a title, an SVG tooltip may hold a unit too).
        const seen = () =>
          fq.evaluate(() => {
            const V = document.getElementById('view'),
              html = V.innerHTML.replace(/ href="[^"]*"/g, ''),
              rows = sel => [...V.querySelectorAll(sel)].map(e => e.textContent.replace(/\s+/g, ' ').trim());
            return {
              cards: rows('.adm-jcards li').slice(0, 12),
              marks: [...V.querySelectorAll('svg text.o')].map(e => e.textContent),
              games: rows('.adm-journey .adm-scard')
                .filter(t => /^Games/.test(t))
                .join(''),
              h3: rows('.adm-jwide h3'),
              th: (V.querySelector('.adm-jtbl th') || {}).textContent || '',
              imr: rows('.adm-jtbl td small').includes(ORG.short + ' ' + FISHA.imr['g:Amphiprion']),
              sheets: (V.querySelector('[data-jsheets] h3') || {}).textContent || '',
              ids: (html.match(/\b[fgs]:[A-Z]\w*/g) || []).slice(0, 3),
              coral: Object.keys(DATA.gen)
                .filter(g => new RegExp(`\\b${g}\\b`).test(html))
                .slice(0, 3),
              wide: document.documentElement.scrollWidth - innerWidth
            };
          });
        const jo = await seen(),
          has = (L, re) => L.some(x => re.test(x));
        if (
          !has(jo.cards, /^Start I’m at IMR/) ||
          !has(jo.cards, /^Genus cards 2: Amphiprion/) ||
          !has(jo.cards, /^Circle 2 from answer 49 /) ||
          !has(jo.cards, /^Circle 3 from answer 50 /) ||
          !has(jo.cards, /^Genus questions from answer 51 · Amphiprion/) ||
          !has(jo.cards, /^Open all families not used/) ||
          // the opt-in choices of the saved copy (jOptin): Scientific names on, circle 3's offer declined once
          !has(jo.cards, /^Scientific names on · /) ||
          !has(jo.cards, /^Families beyond the IMR course off · /) ||
          !has(jo.cards, /^Families beyond the IMR course offer declined once, the last after answer \d+$/) ||
          has(jo.cards, /genera/) ||
          ['Circle 2', 'Circle 3', 'Genus'].some(m => !jo.marks.includes(m)) ||
          !/Family questions/.test(jo.games) ||
          !/Genus questions/.test(jo.games) ||
          !/Typed/.test(jo.games) ||
          // the fish have the Duel tab (SUBJECTS pages, Q437): its row, at 0; not the custom quiz yet
          /Custom quiz/.test(jo.games) ||
          !/duels \(tab\)/.test(jo.games) ||
          !jo.h3.some(h => /^Families and genera \d+/.test(h)) ||
          jo.th !== 'Family or genus' ||
          !jo.imr ||
          jo.sheets !== 'Family, genus and species sheets opened' ||
          jo.ids.length ||
          jo.coral.length ||
          jo.wide > 0
        )
          fe.push(`Journey ${JSON.stringify(jo)}`);
        // The level curve, the fish's too (one chart for every subject, REE-459).
        await fq.waitForSelector('#view [data-jlevel] svg.adm-jl path.lvband', {timeout: 15000}).catch(() => fe.push('no level chart'));
        const dkJ = await darkCards(fq, '.adm-journey .adm-scard');
        if (dkJ) fe.push(`dark theme: still light ${dkJ}`);
        if (process.env.SHOTS)
          for (const sc of ['light', 'dark']) {
            await fq.evaluate(t => (document.documentElement.dataset.theme = t), sc); // the app's ⚙ theme (admin.html)
            await fq.waitForTimeout(300);
            await fq.screenshot({path: path.join(process.env.SHOTS, `fish-journey-${vw}-${sc}.png`), fullPage: true});
          }
        // Its last session unfolds (admin-journey.js sessionSummary): the units it met by name too.
        await fq.click('.adm-journey [data-recent] [data-sopen]');
        await fq.waitForSelector('.adm-journey [data-sdet] .adm-sess', {timeout: 10000}).catch(() => fe.push('a session does not unfold'));
        // its level curve (the session's own replay, from the state before it), filled in once read
        await fq.waitForSelector('.adm-journey [data-sdet] [data-jlevel] svg.adm-jl path.lvband', {timeout: 15000}).catch(() => {});
        const ss = await fq.evaluate(() => {
          const S = document.querySelector('.adm-journey [data-sdet]'),
            html = S ? S.innerHTML.replace(/ href="[^"]*"/g, '') : '';
          return {
            ids: (html.match(/\b[fgs]:[A-Z]\w*/g) || []).slice(0, 3),
            genus: /Amphiprion/.test(html),
            level: !!(
              S &&
              S.querySelector('[data-jlevel] svg.adm-jl path.lvcurve') &&
              S.querySelector('[data-jlevel] svg.adm-jl path.lvband')
            ),
            wide: document.documentElement.scrollWidth - innerWidth
          };
        });
        if (ss.ids.length || !ss.genus || !ss.level || ss.wide > 0) fe.push(`the session unfolded ${JSON.stringify(ss)}`);
        const dkS = await darkCards(fq, '.adm-journey [data-sdet] .adm-sess');
        if (dkS) fe.push(`the session unfolded, dark theme: still light ${dkS}`);
        if (process.env.SHOTS)
          for (const sc of ['light', 'dark']) {
            await fq.evaluate(t => (document.documentElement.dataset.theme = t), sc); // the app's ⚙ theme (admin.html)
            await fq.waitForTimeout(300);
            const el = await fq.$('.adm-journey [data-sdet]');
            if (el) await el.screenshot({path: path.join(process.env.SHOTS, `fish-journey-session-${vw}-${sc}.png`)});
          }
        if (fe.length) fails.push(`${vw}px Fish Journey: ${fe.slice(0, 4).join(' | ')}`);
        await fc.close();
      }
      // A fresh admin session straight to fish Health (Codex review #800): a candidate photo everyone misses keeps its Not
      // this, the family pages' data (fishLoad, FISHC) read for it as Reports does. The fish auto-sort, which would read them
      // at load, is kept out (data/suggest.json without its fish part), so nothing else has read them before Health. With 25
      // photos everyone misses (24 shown: statsHealth MAXPH), one Removed leaves the list and the 25th comes in.
      {
        const VER = Number(/const VERSION = (\d+);/.exec(fs.readFileSync(path.join(ROOT, 'tools/sync/Code.gs'), 'utf8'))[1]),
          fc = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
        await fc.route(
          u => !u.href.startsWith(base),
          r => r.abort()
        );
        await fc.route(
          u => u.pathname === '/data/suggest.json',
          async r => {
            const j = await (await r.fetch()).json();
            delete j.fish;
            await r.fulfill({json: j});
          }
        );
        const fq = await fc.newPage(),
          fe = [];
        fq.on('pageerror', e => fe.push(e.message));
        await fq.goto(base + `admin.html?demo&v=${VER}#fish/inbox/todo/health`);
        await fq
          .waitForFunction(
            () => cur === 'inbox/todo/health' && FISHA && ANS && document.querySelector('[data-health="genera"] tbody tr'),
            null,
            {
              timeout: 90000
            }
          )
          .catch(() => fe.push('Health not drawn'));
        // three players miss a candidate photo in play (data/fish-cand.json and the fish photos) three times each, first in the
        // list, and 24 other fish photos twice each
        const pre = await fq.evaluate(async () => {
          const was = !!FISHC,
            C = await fetch('data/fish-cand.json').then(r => r.json()),
            cf = new Set(Object.values(C.cand || {}).flatMap(L => L.map(x => x.f))),
            D = DRAFT.fish || {},
            // photos the demo's players never answered (its fish answers draw from fish-photos.json's first photos, the
            // game's own records since 2026-11-15: one answered right by others is not one everyone misses)
            said = new Set(rowsOf().flatMap(r => String(r[6] || '').split(' '))),
            open = Object.keys(FISHA.ph).filter(x => !said.has(x) && !['exclude', 'out', 'seen'].some(k => (D[k] || {})[x])),
            f = open.find(x => cf.has(x)),
            more = open.filter(x => x !== f).slice(0, 24),
            r0 = rowsOf()[0];
          if (!f || !r0 || more.length < 24) return {was, f, r0: !!r0};
          let t = Date.now() - 600 * 60e3;
          const add = ['nt1', 'nt2', 'nt3'].flatMap(id =>
            [f, f, f, ...more.flatMap(x => [x, x])].map(x =>
              Object.assign([...r0], {0: id, 1: (t += 1000), 2: FISHA.ph[x].entry, 4: 0, 6: x})
            )
          );
          ANS = {...ANS, all: [...(ANS.all || ANS.rows || []), ...add]};
          render();
          return {was, f, r0: true};
        });
        if (pre.was || !pre.f || !pre.r0) fe.push(`not a fresh session with a candidate photo: ${JSON.stringify(pre)}`);
        else
          await fq
            .waitForFunction(f => document.querySelector(`[data-health="photos"] [data-f="${CSS.escape(f)}"] [data-fu="not"]`), pre.f, {
              timeout: 60000
            })
            .catch(async () =>
              fe.push(
                `no Not this on ${pre.f}: ${JSON.stringify(
                  await fq.evaluate(f => ({fishc: !!FISHC, tile: !!document.querySelector(`[data-f="${CSS.escape(f)}"]`)}), pre.f)
                )}`
              )
            );
        if (!fe.length) {
          const shown = () => fq.evaluate(() => [...document.querySelectorAll('[data-health="photos"] .adm-ftile')].map(e => e.dataset.f)),
            S0 = await shown(),
            gone = S0.find(x => x !== pre.f);
          if (S0.length !== 24 || !/\+1 more/.test(await fq.textContent('[data-health="photos"]')))
            fe.push(`25 photos everyone misses: ${S0.length} shown`);
          else {
            await fq.click(`[data-health="photos"] [data-f="${gone}"] [data-fu="remove"]`);
            await fq
              .waitForFunction(
                ([g, L]) => {
                  const F = [...document.querySelectorAll('[data-health="photos"] .adm-ftile')].map(e => e.dataset.f);
                  return F.length === 24 && !F.includes(g) && F.some(x => !L.includes(x));
                },
                [gone, S0],
                {timeout: 15000}
              )
              .catch(async () => fe.push(`after Remove on ${gone}: ${JSON.stringify(await shown())}`));
          }
        }
        // Photo review › By difficulty on the fish side (fish admin at parity), on the same answers: after Ease and Phase &
        // framing; the photos by their answers alone (no photo difficulty: the sheet rates the corals' photos only), the
        // candidate photo missed 9 times by 3 players among the hardest with its numbers and its family page's tools, the
        // photo Removed above left out; Easiest turns the order round; its own help; no sideways scroll.
        if (!fe.length && pre.f) {
          await fq.evaluate(() => (location.hash = '#fish/photos/review/by-difficulty'));
          await fq
            .waitForFunction(() => cur === 'photos/review/by-difficulty' && document.querySelector('.adm-fdiffg .adm-ftile'), null, {
              timeout: 60000
            })
            .catch(() => fe.push('By difficulty not drawn'));
          const dv = () =>
            fq.evaluate(f => {
              const T = [...document.querySelectorAll('.adm-fdiffg .adm-ftile')],
                me = T.find(e => e.dataset.f === f),
                seen = Object.keys((DRAFT.fish || {}).seen || {});
              return {
                views: [...document.querySelectorAll('#subnav .adm-views [data-view]')].map(a => a.dataset.view.split('/').pop()),
                first: T.length ? T[0].dataset.f : '',
                n: T.length,
                cap: me ? (me.querySelector('.adm-hnum') || {}).textContent || '' : '',
                prior: me ? (me.querySelector('.adm-hprior') || {}).textContent || '' : '',
                not: !!(me && me.querySelector('[data-fu="not"]')),
                removed: T.filter(e => seen.includes(e.dataset.f)).length,
                rec: /recognised by/.test(document.getElementById('view').textContent),
                wide: document.documentElement.scrollWidth - innerWidth
              };
            }, pre.f);
          // The prior beside the answers (REE-62): read behind the page (the subject's own ratings), then on every tile that has
          // a judged ease or its family's offset: "prior 61% · ease 4", its own line under the answers.
          await fq
            .waitForFunction(() => document.querySelector('.adm-fdiffg .adm-hprior'), null, {timeout: 20000})
            .catch(() => fe.push('By difficulty: no prior drawn'));
          const d0 = await dv();
          if (!/^prior \d+%( · ease [1-5])?$/.test(d0.prior)) fe.push(`By difficulty, the prior ${JSON.stringify(d0.prior)}`);
          if (
            d0.views.slice(0, 3).join() !== 'ease,phase-framing,by-difficulty' ||
            d0.first !== pre.f ||
            !/^0% right · 9 answers · 3\/3 players$/.test(d0.cap) ||
            !d0.not ||
            d0.removed ||
            d0.rec ||
            d0.wide > 0
          )
            fe.push(`By difficulty ${JSON.stringify(d0)}`);
          await fq.click('[data-do="easy"]');
          await fq.waitForTimeout(300);
          const d1 = await dv();
          if (d1.first === pre.f || !d1.n) fe.push(`By difficulty, Easiest ${JSON.stringify(d1)}`);
          await fq.click('[data-do="hard"]');
          // its own help behind "?": the answers alone, no photo difficulty
          await fq.click('#help');
          if (await fq.$('#admhelp [data-ht="page"]')) await fq.click('#admhelp [data-ht="page"]');
          const ht = await fq.evaluate(() => (document.getElementById('admhelp') || {}).textContent || '');
          if (!/from the answers alone/.test(ht) || /Elo/.test(ht)) fe.push(`By difficulty, help ${ht.slice(0, 80)}`);
          await fq.click('#help');
        }
        // Photo stats › Overview on the fish side, on the same answers: the answers per photo in play counted here from the
        // fish answer log (every answer that showed it, its candidate id and its game id one photo: treePid), the bands
        // and the 3+ count as counted here; the candidate photo missed 9 times by 3 players counted Missed on its family's
        // row, opening Health; its own help (the answers alone, no Elo).
        if (!fe.length && pre.f) {
          await fq.evaluate(() => (location.hash = '#fish/photos/stats/overview'));
          await fq
            .waitForFunction(() => cur === 'photos/stats/overview' && document.querySelector('#view [data-pov="rated"]'), null, {
              timeout: 60000
            })
            .catch(() => fe.push('Photo stats › Overview not drawn'));
          const po = await fq.evaluate(f => {
            const N = {};
            rowsOf().forEach(r =>
              new Set(
                String(r[6] || '')
                  .split(' ')
                  .filter(Boolean)
              ).forEach(x => (N[treePid(x)] = (N[treePid(x)] || 0) + 1))
            );
            const D = fuDataM().D,
              sp = FISHC.species,
              play = FISHC.units.flatMap(u => u.species.filter(s => sp[s] && !sp[s].out).flatMap(s => D.play[s] || [])),
              A = play.map(p => N[treePid(p.f)] || 0),
              fam = fishFamOf(FISHA.ph[f].sp),
              name = (FISHC.units.find(u => u.id === fam) || {}).name,
              row = [...document.querySelectorAll('[data-pov="rated"] tbody tr')].find(r => r.children[0].innerText.trim() === name),
              a = row && row.children[5].querySelector('a');
            return {
              bands: [...document.querySelectorAll('[data-pov="answers"] tbody tr')].map(r => Number(r.children[1].innerText)),
              want: [
                [0, 0],
                [1, 2],
                [3, 9],
                [10, 29],
                [30, Infinity]
              ].map(([lo, hi]) => A.filter(x => x >= lo && x <= hi).length),
              three: Number((/(\d+) \(/.exec((document.querySelector('[data-pov="answers"] .note') || {}).textContent || '') || [])[1]),
              wantThree: A.filter(x => x >= 3).length,
              inPlay: play.some(p => treePid(p.f) === treePid(f)),
              name,
              missed: a ? Number(a.textContent) : 0,
              href: a ? a.getAttribute('href') : '',
              wide: document.documentElement.scrollWidth - innerWidth
            };
          }, pre.f);
          if (
            po.bands.join() !== po.want.join() ||
            !po.want.slice(1).some(Boolean) ||
            po.three !== po.wantThree ||
            !po.inPlay ||
            po.missed < 1 ||
            po.href !== '#fish/inbox/todo/health' ||
            po.wide > 0
          )
            fe.push(`Photo stats › Overview ${JSON.stringify(po)}`);
          await fq.click('#help');
          if (await fq.$('#admhelp [data-ht="page"]')) await fq.click('#admhelp [data-ht="page"]');
          const ph = await fq.evaluate(() => (document.getElementById('admhelp') || {}).textContent || '');
          if (!/the answers alone/.test(ph) || /Elo|Colon/.test(ph)) fe.push(`Photo stats › Overview, help ${ph.slice(0, 80)}`);
          await fq.click('#help');
        }
        if (fe.length) fails.push(`1280px Fish Health, fresh session: ${fe.slice(0, 4).join(' | ')}`);
        await fc.close();
      }
    }
    // Activity's analysis cards are on Analyses › Learning › Answer log, and only there (one role per admin page).
    {
      const cards = () => p.evaluate(() => [...document.querySelectorAll('#view .adm-scard h3')].map(h => h.textContent.trim()));
      const ANALYSIS_CARDS = ['Learning curve', 'Calibration', 'Conditions', 'Genera', 'Mix-ups'];
      await go('analyses/learning/answer-log');
      const lg = await cards();
      if (ANALYSIS_CARDS.some(t => !lg.includes(t)) || lg.some(t => /^Recent sessions|^Activity over time/.test(t)))
        fails.push(`${w}px Answer log: cards ${JSON.stringify(lg)}`);
      await go('players/activity');
      const ac = await cards();
      if (
        ANALYSIS_CARDS.some(t => ac.includes(t)) ||
        !ac.some(t => /^Recent sessions/.test(t)) ||
        !ac.some(t => /^Activity over time/.test(t))
      )
        fails.push(`${w}px Activity: cards ${JSON.stringify(ac)}`);
    }
    // Players › Visits (Pierre, 2026-11-08, Q301-Q304; admin-visits.js, the demo's visits in admin-demo.js): every card,
    // no sideways scroll, the demo's numbers under the default filters (every subject, 30 days, Without a game, Everyone,
    // every device), at both widths; one page for both subjects (Pierre, 2026-11-09: admin.js SHARED, as the list of
    // players): the switch inert, both subjects' visits each marked with its subjects, a page of each subject its own row,
    // #fish/players/visits landing on #players/visits; once, the filters (Subject among them), a visitor unfolded, Show
    // all and the help.
    {
      const vis = () =>
        p.evaluate(() => ({
          cards: [...document.querySelectorAll('#view [data-visits]')]
            .map(x => x.dataset.visits + (x.dataset.vkey ? ':' + x.dataset.vkey : ''))
            .join(' '),
          hash: location.hash,
          off: document.getElementById('subj').classList.contains('off'),
          // The subjects marked on the visitors' rows, and the pages marked with the fish's icon.
          marks: [...document.querySelectorAll('[data-vopen] .adm-vsjs')].map(m =>
            [...m.querySelectorAll('.adm-vsj')].map(x => x.title).join('+')
          ),
          fishPages: [...document.querySelectorAll('[data-visits="pages"] tbody tr')]
            .filter(r => r.querySelector('.adm-vsj[title="Fish"]'))
            .map(r => r.cells[0].textContent.trim()),
          // textContent: the tiles' labels are upper case by CSS only
          kpis: [...document.querySelectorAll('.adm-vis .adm-kpis > div')].map(d => d.textContent.replace(/\s+/g, ' ').trim()).join(' | '),
          rows: document.querySelectorAll('[data-vopen]').length,
          open: document.querySelectorAll('.adm-vdet').length,
          legend: !!document.querySelector('[data-visits="time"] .adm-legend'),
          stack: document.querySelectorAll('[data-visits="time"] i.adm-vgame').length,
          pages: (document.querySelector('[data-visits="pages"]') || {}).textContent || '',
          dev: [...document.querySelectorAll('[data-visits="device"] tbody tr')].map(r => r.textContent.replace(/\s+/g, ' ').trim()),
          // Screens (Pierre, 2026-11-18): its count, the width bands [band, devices], the most common sizes [size, ratio, devices].
          scr: ((document.querySelector('[data-visits="screens"] h3 small') || {}).textContent || '').trim(),
          bands: [...document.querySelectorAll('[data-vsc="bands"] tbody tr')].map(r => [r.cells[0].textContent, r.cells[2].textContent]),
          sizes: [...document.querySelectorAll('[data-vsc="sizes"] tbody tr')].map(r =>
            [0, 1, 3].map(i => r.cells[i].textContent.trim()).join(' ')
          ),
          wide: document.documentElement.scrollWidth - innerWidth
        }));
      // Reached from the fish side by its old address: the shared page, no prefix, the switch inert, the fish side kept.
      await go('fish/players/visits');
      const v0 = await vis();
      if (v0.hash !== '#players/visits' || !v0.off) fails.push(`${w}px Visits: #fish/players/visits at ${v0.hash}, switch inert ${v0.off}`);
      if (v0.cards !== 'time pages key:coral key:fish sheets first device screens visitors') fails.push(`${w}px Visits: cards ${v0.cards}`);
      // Both subjects' visits, some only the corals', some only the fish's (Ana's in both, with a game: below); the fish's
      // pages their own rows.
      if (!v0.marks.includes('Corals') || !v0.marks.includes('Fish'))
        fails.push(`${w}px Visits: the visitors' subjects ${JSON.stringify(v0.marks)}`);
      if (!v0.fishPages.includes('Fish ID Key') || !v0.fishPages.includes('Families') || !/Coral ID Key/.test(v0.pages))
        fails.push(`${w}px Visits: the pages of each subject ${JSON.stringify(v0.fishPages)}`);
      if (v0.wide > 0) fails.push(`${w}px Visits: page ${v0.wide} px wider than the window`);
      // The same numbers whether or not the players' part ran before this (a whole run, or SMOKE_PART=main alone as on CI):
      // its merge of "mara demo2" and delete of "Test Demo" touch players whose visits all include a game, so they are not
      // among the 17 visitors without one, and none of those visitors loses its answers (checked on a whole run at 1280).
      if (v0.kpis !== '49of 78Visits without a game | 18Visitors | 14Never answered | 8 minMedian visit | 51%On a phone')
        fails.push(`${w}px Visits: numbers ${v0.kpis}`);
      if (v0.rows !== 12 || v0.open || v0.legend || v0.stack) fails.push(`${w}px Visits: ${JSON.stringify({...v0, pages: ''})}`);
      if (!/Coral ID Key/.test(v0.pages) || !/Tools › anatomy/.test(v0.pages) || /Quiz|Duels/.test(v0.pages))
        fails.push(`${w}px Visits: pages opened without a game ${v0.pages}`);
      // Q304: three device classes, the iPad (a computer's browser 820 px wide) and the Android tablet among the tablets.
      if (
        !v0.dev.some(t => /^Tablet/.test(t)) ||
        !v0.dev.some(t => /^Phone, installed app/.test(t)) ||
        !v0.dev.some(t => /^Computer/.test(t))
      )
        fails.push(`${w}px Visits: devices ${JSON.stringify(v0.dev)}`);
      // Screens: the demo's 16 devices of Visits (admin-demo.js VH, VD), once each, whatever the filters; the players'
      // visits sent none. A 393 px phone (shown as 390 x 660) counts in 391-414 by the band it sent; the Android tablet
      // (a mobile browser 800 px wide) and the iPad (a computer's browser 820 px wide) as tablets.
      const scr = JSON.stringify({scr: v0.scr, bands: v0.bands, sizes: v0.sizes});
      if (
        scr !==
        JSON.stringify({
          scr: '17 devices, 90 d',
          bands: [
            ['≤360', '2'],
            ['361-390', '2'],
            ['391-414', '6'],
            ['415-600', '1'],
            ['Tablet', '2'],
            ['Desktop', '4']
          ],
          sizes: [
            '410 × 780 2.6 4',
            '390 × 660 3 3',
            '360 × 660 3 2',
            '1440 × 780 2 2',
            '380 × 740 2.8 1',
            '430 × 750 3 1',
            '800 × 1180 2 1',
            '820 × 1100 2 1'
          ]
        })
      )
        fails.push(`${w}px Visits: screens ${scr}`);
      if (once) {
        const click = async (f, v) => {
          errs.length = 0;
          await p.click(`[data-vf="${f}"][data-v="${v}"]`);
          await settle();
          if (errs.length) fails.push(`${w}px Visits ${f}=${v}: ${errs.slice(0, 3).join(' | ')}`);
          return vis();
        };
        const va = await click('vis', 'all');
        if (!/^78Visits \| 24Visitors/.test(va.kpis) || !va.legend || !va.stack || !/Quiz/.test(va.pages))
          fails.push(`${w}px Visits, All visits: ${va.kpis} legend ${va.legend} stacked ${va.stack}`);
        const vn = await click('who', 'never');
        // Only those who never answered: every visitor is one.
        if (!/^[1-9]\d*Visits \| (\d+)Visitors \| \1Never answered/.test(vn.kpis)) fails.push(`${w}px Visits, Never answered: ${vn.kpis}`);
        const vt = await click('dev', 'tablet');
        if (!/^\d+Visits \| [1-9]\d*Visitors/.test(vt.kpis) || !vt.dev.every(t => /^Tablet/.test(t)))
          fails.push(`${w}px Visits, Tablet: ${vt.kpis} ${JSON.stringify(vt.dev)}`);
        // Screens are not filtered: the same devices under any filter.
        if (vt.scr !== '17 devices, 90 d') fails.push(`${w}px Visits, Tablet: screens filtered ${vt.scr}`);
        await click('dev', 'all');
        await click('who', 'all');
        const vw = await click('by', 'week');
        if (vw.wide > 0) fails.push(`${w}px Visits by week: page ${vw.wide} px wider than the window`);
        await click('vis', 'nogame');
        await p.click('[data-vopen]');
        await settle();
        const vo = await vis();
        if (vo.open !== 1 || vo.wide > 0) fails.push(`${w}px Visits: a visitor unfolded ${JSON.stringify({open: vo.open, wide: vo.wide})}`);
        await p.click('[data-vall]');
        await settle();
        const vs = await vis();
        if (vs.rows !== 18) fails.push(`${w}px Visits: Show all lists ${vs.rows} visitors, not 18`);
        // A visitor's name opens their Journey.
        const jl = await p.$eval('[data-visits="visitors"] a[href*="players/list/"]', a => a.getAttribute('href')).catch(() => '');
        if (!jl) fails.push(`${w}px Visits: no Journey link`);
        else {
          // A real tap on it lands on the Journey (the row's tap handler returns nothing, so the link is not cancelled); the
          // tap on the row elsewhere unfolded the visitor above.
          await p.click('[data-visits="visitors"] tr[data-vopen] a[href*="players/list/"]');
          await p.waitForFunction(h => location.hash === h, jl, {timeout: 10000}).catch(() => {});
          const vj = await p.evaluate(() => location.hash);
          // (a device with no name opens its own page, players/list/anon/<id>, a named visitor's, players/list/journey/<name>)
          if (vj !== jl || vj === '#players/visits')
            fails.push(`${w}px Visits: the visitor's link did not open the Journey (${vj}, expected ${jl})`);
          await go('players/visits');
        }
        // Subject: Fish alone, its visits with its own pages in its words, its Key, no genus sheets, no page marked (one
        // subject); on All visits Ana's visit in both, marked with both; the corals alone as the page was per subject.
        const vf = await click('subj', 'fish');
        if (
          !/^\d+of \d+Visits without a game \| 2Visitors \| 2Never answered/.test(vf.kpis) ||
          vf.cards !== 'time pages key:fish first device screens visitors' ||
          !/Families/.test(vf.pages) ||
          vf.fishPages.length ||
          vf.hash !== '#players/visits' ||
          !vf.off
        )
          fails.push(`${w}px Visits, Fish: ${vf.kpis} ${vf.cards} ${vf.pages} ${vf.hash}`);
        const vfa = await click('vis', 'all');
        if (!/^5Visits \| 3Visitors/.test(vfa.kpis) || !vfa.marks.includes('Corals+Fish'))
          fails.push(`${w}px Visits, Fish, All visits: ${vfa.kpis} ${JSON.stringify(vfa.marks)}`);
        // Every visitor's Journey link names the subject filtered (Codex review #836), whatever side the switch is on.
        const fl = await p.$$eval('[data-visits="visitors"] a[href*="players/list/"]', L =>
          L.map(a => [a.getAttribute('href'), a.hasAttribute('data-own')])
        );
        if (!fl.length || fl.some(([h, o]) => !h.startsWith('#fish/players/list/') || !o))
          fails.push(`${w}px Visits, Fish: Journey links ${JSON.stringify(fl)}`);
        const vc = await click('subj', 'coral');
        if (
          !/^74Visits \| 22Visitors/.test(vc.kpis) ||
          vc.cards !== 'time pages key:coral sheets first device screens visitors' ||
          /Families/.test(vc.pages)
        )
          fails.push(`${w}px Visits, Corals: ${vc.kpis} ${vc.cards}`);
        await click('subj', 'all');
        await click('vis', 'nogame');
        // Its help behind "?" (rule A2).
        await p.click('#help');
        if (await p.$('#admhelp [data-ht="page"]')) await p.click('#admhelp [data-ht="page"]');
        const ht = await p.evaluate(() => (document.getElementById('admhelp') || {}).textContent || '');
        if (!/tablet/i.test(ht) || !/a game = a Practice page/i.test(ht) || !/Subject/.test(ht) || !/Screens/.test(ht))
          fails.push(`${w}px Visits: help ${ht.slice(0, 80)}`);
        await p.click('#help');
        await go('players/visits');
      }
    }
    if (once) {
      // Once: stale page summaries, the lightboxes' source links.
      // The page summaries are read again once stale (Codex review #423): a first read's error (offline, a script before
      // v30) does not stay on Stops; ↻ on Activity reads them again; and a visit reads them once at most (no
      // render / read loop).
      {
        const sheetsText = () => p.evaluate(() => (document.querySelector('[data-health="sheets"]') || {}).innerText || '');
        await p.evaluate(() => {
          window.PGREADS = 0;
          const f = window.fetch;
          window.fetch = (u, o) => {
            if (o && /"pages":1/.test(String(o.body || ''))) window.PGREADS++;
            return f(u, o);
          };
        });
        const stale = async (label, prep) => {
          await go('players/activity');
          await p.evaluate(prep);
          if (label === 'reload') {
            await p.click('[data-sload]');
            await settle();
          }
          await go('analyses/learning/stops');
          await p
            .waitForFunction(() => /Over 300/.test((document.querySelector('[data-health="sheets"]') || {}).innerText || ''), null, {
              timeout: 8000
            })
            .catch(() => {});
          await p.waitForTimeout(1500);
          const t = await sheetsText();
          if (!/Over 300/.test(t) || /Offline/.test(t)) fails.push(`${w}px Stops genus sheets after ${label}: ${t.replace(/\s+/g, ' ')}`);
        };
        await stale('a stale error', () => {
          PGS = {err: 'Offline'};
          pgsAt = Date.now() - 600000;
        });
        await stale('reload', () => {
          PGS = {err: 'Offline'};
          pgsAt = Date.now();
        });
        const n0 = await p.evaluate(() => PGREADS);
        await go('players/activity');
        await go('analyses/learning/stops');
        await p.waitForTimeout(1500);
        const reads = (await p.evaluate(() => PGREADS)) - n0;
        if (n0 !== 2 || reads) fails.push(`${w}px Stops genus sheets reads: ${n0} for two stale caches, then ${reads} on a fresh one`);
      }
      // The enlarged photo's caption links to the photo's source, as in the games (rule P5; Pierre, 2026-11-03:
      // he opened his own photo everyone misses, to check its identification on iNaturalist, and found no link): an iNat
      // photo's observation (new tab, noopener) and the genus sheet.
      const lbSrc = f =>
        p.evaluate(f => {
          const ph = PHOTOS[f],
            cap = document.querySelector('#lightbox:not([hidden]) .lb-cap');
          if (!cap) return 'no lightbox';
          if (!cap.querySelector(`code`) || cap.querySelector('code').textContent !== f) return 'caption names another photo';
          const a = [...cap.querySelectorAll('a.lb-src')];
          if (!/inaturalist\.org\/observations\//.test(ph.o || '')) return a.length ? 'a link on a photo with no iNat page' : '';
          if (a.length !== 1 || a[0].href !== ph.o) return `no link to ${ph.o}`;
          if (a[0].target !== '_blank' || !/noopener/.test(a[0].rel)) return 'source link not in a new tab with noopener';
          if (!cap.querySelector(`a[href$="#coral/learn/genus/${encodeURIComponent(ph.genus)}"]`)) return 'genus not linked to its sheet';
          return '';
        }, f);
      await go('inbox/todo/health');
      // Health's photos everyone misses carry every tool of their genus page (Q309): the same buttons as the photo's tile there.
      const hz = '[data-health="photos"] .adm-tile [data-act="zoom"]';
      if (!(await p.$(hz))) fails.push(`${w}px Health: no photo everyone misses with its genus page's tile`);
      else {
        const ht = await p.evaluate(() => {
          const t = document.querySelector('[data-health="photos"] .adm-tile[data-g]'),
            acts = el =>
              [...el.querySelectorAll('[data-act], .adm-qseg [data-q], .adm-fseg [data-fm]')]
                .map(x => x.dataset.act || 'q')
                .sort()
                .join();
          return t && {f: t.dataset.f, g: t.dataset.g, acts: acts(t), n: !!t.querySelector('.adm-hnum')};
        });
        await go('photos/tree/key/' + encodeURIComponent(ht.g));
        const gt = await p.evaluate(f => {
          const t = document.querySelector(`.adm-tile[data-f="${CSS.escape(f)}"]`);
          return (
            t &&
            [...t.querySelectorAll('[data-act], .adm-qseg [data-q], .adm-fseg [data-fm]')]
              .map(x => x.dataset.act || 'q')
              .sort()
              .join()
          );
        }, ht.f);
        if (!ht.n || !gt || gt !== ht.acts)
          fails.push(`${w}px Health: a photo's tools differ from its genus page ${JSON.stringify({ht, gt})}`);
        await go('inbox/todo/health');
        await p.click(hz);
        if (await p.evaluate(() => document.getElementById('lightbox').hidden)) fails.push(`${w}px Health: a photo click opened nothing`);
        else {
          const e = await lbSrc(await p.$eval(hz, b => b.closest('[data-f]').dataset.f));
          if (e) fails.push(`${w}px Health lightbox: ${e}`);
        }
        await p.keyboard.press('Escape');
      }
      // Both admin lightboxes (zoom: a genus's photos; zoomOne: Excluded, Flags, Candidates, auto-sort), on Pierre's photo
      // of the report and a candidate.
      for (const [how, f] of await p.evaluate(() => {
        const own = 'lobactis-medium-746236519',
          cand = Object.values(DATA.cand).flat()[0];
        return [
          ['zoom', PHOTOS[own] ? own : Object.values(PHOTOS).find(x => x.own).f],
          ['zoomOne', cand.f]
        ];
      })) {
        await p.evaluate(([how, f]) => (how === 'zoom' ? zoom(PHOTOS[f].genus, f) : zoomOne(PHOTOS[f])), [how, f]);
        const e = await lbSrc(f);
        if (e) fails.push(`${w}px Lightbox (${how}, ${f}): ${e}`);
        await p.keyboard.press('Escape');
      }
    }
    if (errs.length) fails.push(`${w}px Health: ${errs.slice(0, 3).join(' | ')}`);

    // The photos' part (SMOKE_ONLY=photos), once, at 1280: a function, run here in a whole run, or alone right after the page
    // opens (above).
    async function photosPart() {
      // Once: Growth form, game genera, Candidates, the cap, judgments, the pre-sort, the auto-sort, retests, the fish auto-sort, Publish.
      // Photo review › Light proposals (admin-light.js; Pierre, 2026-11-14): in a context of its own, three proposals of
      // judging/fish-light-q308.json, Pierre's published fish part holding their earlier tags and ease. The view lists
      // them (in the switch), Accept one and Undo, Keep mine, Accept all (the view leaves the switch, the page says so),
      // Undo brings them back, then Publish: its summary counts them, and the published fish part carries them.
      {
        const LP = rd('judging/fish-light-q308.json').curation.slice(0, 3),
          fishFix = {
            add: Object.fromEntries(LP.map(x => [x.photo, /^fish-(s\d+)-/.exec(x.photo)[1]])),
            tags: Object.fromEntries(LP.map(x => [x.photo, x.curated[0]])),
            ease: Object.fromEntries(LP.map(x => [x.photo, x.curated[1]]))
          };
        const lc = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
        await lc.route(
          u => !u.href.startsWith(base),
          r => r.abort()
        );
        await lc.route(
          u => u.href.startsWith(base) && u.pathname === '/judging/fish-light-q308.json',
          r => r.fulfill({contentType: 'application/json', body: JSON.stringify({curation: LP})})
        );
        await lc.route(
          u => u.href.startsWith(base) && u.pathname === '/curation.json',
          r => r.fulfill({contentType: 'application/json', body: JSON.stringify({...CUR, fish: fishFix})})
        );
        const lq = await lc.newPage(),
          le = [],
          dlg = [];
        lq.on('pageerror', e => le.push(e.message));
        lq.on('dialog', d => (dlg.push(d.message()), d.accept()));
        const lst = () =>
          lq.evaluate(() => ({
            tiles: [...document.querySelectorAll('#view .adm-lprop')].map(t => t.dataset.f),
            words: [...document.querySelectorAll('#view .adm-lprop .adm-ldiff li')].map(l => l.textContent),
            views: [...document.querySelectorAll('#subnav .adm-views a')].map(a => a.textContent),
            note: (document.querySelector('#view > .note') || {}).textContent || '',
            all: (document.querySelector('[data-lpall]') || {}).textContent || '',
            wide: document.documentElement.scrollWidth - innerWidth
          }));
        const lwait = fn =>
          lq.waitForFunction(fn, null, {timeout: 60000}).catch(async () => le.push(`timed out: ${JSON.stringify(await lst())}`));
        await lq.goto(base + 'admin.html?demo#fish/photos/review/light-proposals');
        await lwait(() => document.querySelectorAll('#view .adm-lprop').length === 3);
        const tg = f => lq.evaluate(f => [(DRAFT.fish.tags || {})[f], (DRAFT.fish.ease || {})[f], (DRAFT.fish.kept || {})[f]], f);
        let s = await lst();
        if (s.tiles.length !== 3 || !LP.every(x => s.tiles.includes(x.photo))) le.push(`not the 3 proposals ${JSON.stringify(s)}`);
        if (
          !s.views.includes('Light proposals') ||
          s.all !== 'Accept all 3' ||
          !s.words.some(t => /^Light n night livery|^Light d dim/.test(t)) ||
          s.wide > 0
        )
          le.push(`the view ${JSON.stringify(s)}`);
        const dkL = await darkCards(lq, '#view .adm-lprop');
        if (dkL) le.push(`dark theme: still light ${dkL}`);
        const [f0, f1] = s.tiles;
        const x0 = LP.find(x => x.photo === f0),
          x1 = LP.find(x => x.photo === f1);
        await lq.click(`.adm-lprop[data-f="${f0}"] [data-lpa]`);
        await lwait(() => document.querySelectorAll('#view .adm-lprop').length === 2);
        if (JSON.stringify(await tg(f0)) !== JSON.stringify([...x0.rejudged, undefined]))
          le.push(`Accept: ${JSON.stringify(await tg(f0))}`);
        await lq.evaluate(() => undo());
        await lwait(() => document.querySelectorAll('#view .adm-lprop').length === 3);
        if (JSON.stringify(await tg(f0)) !== JSON.stringify([...x0.curated, undefined]))
          le.push(`Undo of Accept: ${JSON.stringify(await tg(f0))}`);
        await lq.click(`.adm-lprop[data-f="${f1}"] [data-lpk]`);
        await lwait(() => document.querySelectorAll('#view .adm-lprop').length === 2);
        if (JSON.stringify(await tg(f1)) !== JSON.stringify([...x1.curated, 'q308'])) le.push(`Keep mine: ${JSON.stringify(await tg(f1))}`);
        await lq.click('[data-lpall]');
        await lwait(() => /No light proposal left/.test(document.getElementById('view').textContent));
        s = await lst();
        if (!/Accept all 2/.test(dlg.join('|')) || s.views.includes('Light proposals') || s.tiles.length)
          le.push(`Accept all ${JSON.stringify(s)}`);
        await lq.evaluate(() => undo());
        await lwait(() => document.querySelectorAll('#view .adm-lprop').length === 2);
        if (!(await lst()).views.includes('Light proposals')) le.push('Undo of Accept all: the view not back in the switch');
        await lq.click('[data-lpall]');
        await lwait(() => /No light proposal left/.test(document.getElementById('view').textContent));
        const sum = await lq.evaluate(() => pubSummary());
        if (!/^2 fish light proposals accepted$/m.test(sum) || !/^1 fish light proposal kept as it was$/m.test(sum))
          le.push(`Publish summary ${JSON.stringify(sum)}`);
        await publishGo(lq, dlg);
        await lq
          .waitForFunction(() => /Published/.test((document.querySelector('.adm-toast') || {}).textContent || ''), null, {timeout: 15000})
          .catch(() => le.push('Publish: no "Published" toast'));
        if (!dlg.some(m => /2 fish light proposals accepted/.test(m))) le.push(`Publish's confirm ${JSON.stringify(dlg)}`);
        const pub = await lq.evaluate(() => SAVED.fish);
        if (
          (pub.kept || {})[f1] !== 'q308' ||
          LP.filter(x => x !== x1).some(x => pub.tags[x.photo] !== x.rejudged[0] || pub.ease[x.photo] !== x.rejudged[1]) ||
          pub.tags[f1] !== x1.curated[0]
        )
          le.push(`published ${JSON.stringify({kept: pub.kept, tags: LP.map(x => pub.tags[x.photo])})}`);
        if (le.length) fails.push(`Light proposals: ${le.slice(0, 4).join(' | ')}`);
        await lc.close();
      }
      // Publish's review (admin-publish.js; REE-356, Pierre, 2026-11-29 06:41: «je lis à peine ce que valide ce bouton»): a draft
      // holding each kind of change the review lists (photos excluded, Not this species, photos moved, put back, covers, reports
      // marked, and a kind it only counts), in a context of its own, at a phone's width and at 1280. The sheet lists each kind
      // under its heading, the riskiest first, a row with its unit, what changes and the photo's id; the counts of the other
      // kinds follow under "Also" and the listed kinds are not counted twice; a text that is not ours is shown as text; Cancel
      // and Escape send nothing and give the focus back; a second click opens no second sheet; Publish sends it all.
      for (const rw of [390, 1280]) {
        const rc = await b.newContext({viewport: {width: rw, height: 800}, serviceWorkers: 'block'});
        await rc.route(
          u => !u.href.startsWith(base),
          r => r.abort()
        );
        const rq = await rc.newPage(),
          re = [];
        rq.on('pageerror', e => re.push(e.message));
        await rq.goto(base + 'admin.html?demo#fish/photos/tree/key/' + encodeURIComponent('k:3'));
        await rq
          .waitForFunction(() => typeof DRAFT !== 'undefined' && DRAFT && document.querySelector('.adm-tcard'), null, {timeout: 90000})
          .catch(() => re.push('the family page never drew'));
        // The data that name the units and photos, read as the review itself reads them (the reports and the fish files)
        await rq.evaluate(() => Promise.all([fishLoad(true), loadReports(), unitAdmin(FISHS)]));
        const plan = await rq.evaluate(() => {
          const gs = Object.keys(DATA.gen).filter(n => photos(n).length >= 4),
            P = n => photos(n).map(p => p.f),
            [g1, g2] = gs,
            G1 = P(g1),
            G2 = P(g2), // read before the draft changes: a photo sent away leaves photos(n)
            ex = [G1[0], ...gs.slice(2, 10).map(n => P(n)[0])],
            C = TLOAD[FISHS.id].C,
            R = unitRegOf(FISHS),
            sp = Object.keys(C.cand).filter(s => C.cand[s].length >= 3 && C.species[s]),
            [s1, s2] = sp,
            FL = C.cand[s1].map(p => p.f),
            fam = Object.values(R.ph)[0],
            reps = REPS.rows
              .filter(r => !repHandled(r[0]))
              .slice(0, 3)
              .map(r => String(r[0])),
            kept = Object.keys(SAVED.exclude || {})[0],
            nm = n => unameT(n);
          // The draft starts from the published file: the auto-sort's run at load (every sure decision of the real files,
          // never switched off: REE-357) is no change this check makes, and would fill "Also" with its own counts.
          DRAFT = JSON.parse(JSON.stringify(SAVED));
          DRAFT.genera = DRAFT.genera || {};
          // a text that is not ours, as an exclusion's reason: it must show as text
          DRAFT.exclude = {...DRAFT.exclude, ...Object.fromEntries(ex.map(f => [f, 'excluded'])), [ex[1]]: '<i id="pubx">x</i>'};
          if (kept) delete DRAFT.exclude[kept];
          DRAFT.genera[g1] = {...DRAFT.genera[g1], cover: G1.find(f => f !== (SAVED.genera[g1] || {}).cover && !ex.includes(f))};
          const view = photos(g2).find(p => p.base !== 'macro' && !G2.slice(0, 3).includes(p.f));
          DRAFT.genera[g2] = {
            ...DRAFT.genera[g2],
            out: {[G2[0]]: 'cmp', [G2[1]]: g1},
            move: {...(DRAFT.genera[g2] || {}).move, [view.f]: 'macro'}
          };
          DRAFT.quality = {...DRAFT.quality, [G2[2]]: 1};
          reps.forEach((id, i) => {
            const {seen, reps: m} = repStatusSet(DRAFT, id, ['done', 'wait', 'drop'][i]);
            seen ? (DRAFT.seen = seen) : delete DRAFT.seen;
            m ? (DRAFT.reps = m) : delete DRAFT.reps;
          });
          DRAFT.fish = {
            ...DRAFT.fish,
            exclude: {...(DRAFT.fish || {}).exclude, [FL[0]]: 'excluded'},
            out: {...(DRAFT.fish || {}).out, [FL[1]]: s2, [FL[2]]: 'x'},
            genera: {...(DRAFT.fish || {}).genera, [s2]: {cover: C.cand[s2][0].f}, [fam.entry]: {cover: fam.f}}
          };
          saveDraft();
          render();
          return {
            ex,
            kept,
            g1,
            g2,
            cover: DRAFT.genera[g1].cover,
            outs: [G2[0], G2[1]],
            moved: view.f,
            fish: {ex: FL[0], to: FL[1], none: FL[2], s1, s2, cover2: C.cand[s2][0].f, fam: fam.entry, famCover: fam.f},
            names: {g1: nm(g1), g2: nm(g2), g3: nm(gs[2]), s1: C.species[s1].name, s2: C.species[s2].name},
            reps
          };
        });
        const ids = {
          ex: [...plan.ex, plan.fish.ex],
          not: [plan.fish.to, plan.fish.none],
          mv: [...plan.outs, plan.moved],
          back: plan.kept ? [plan.kept] : [],
          cv: [plan.cover, plan.fish.cover2, plan.fish.famCover],
          rp: plan.reps.map(x => 'Report ' + x)
        };
        const said = [],
          sheet = () =>
            rq.evaluate(() => ({
              groups: Object.fromEntries(
                [...document.querySelectorAll('.adm-pub-g[data-pub]')].map(g => [
                  g.dataset.pub,
                  [...g.querySelectorAll('.adm-pub-row')].map(r => ({
                    id: r.querySelector('code').textContent,
                    unit: r.querySelector('b').textContent,
                    what: r.querySelector('span').textContent,
                    img: !!r.querySelector('img')
                  }))
                ])
              ),
              order: [...document.querySelectorAll('.adm-pub-g[data-pub]')].map(g => g.dataset.pub),
              more: [...document.querySelectorAll('.adm-pub-g details summary')].map(s => s.textContent),
              also: (document.querySelector('.adm-pub-g[data-pub="also"] pre') || {}).textContent || '',
              injected: !!document.getElementById('pubx'),
              wide: document.documentElement.scrollWidth - innerWidth,
              sheet: (r => ({top: r.top, bottom: r.bottom, left: r.left, right: r.right}))(
                document.querySelector('.adm-pub-sheet').getBoundingClientRect()
              ),
              btns: ['[data-pub-go]', '[data-pub-cancel]'].map(s => {
                const r = document.querySelector(s).getBoundingClientRect();
                return {top: r.top, bottom: r.bottom, h: r.height};
              }),
              inert: !!document.getElementById('save').closest('[inert]'),
              vh: innerHeight,
              vw: innerWidth
            }));
        await publishAsk(rq, said);
        const s = await sheet(),
          kinds = ['ex', 'not', 'mv', 'back', 'cv', 'rp'].filter(k => ids[k].length);
        if (JSON.stringify(s.order) !== JSON.stringify([...kinds, 'also'])) re.push(`order ${JSON.stringify(s.order)}`);
        for (const k of kinds) {
          const got = (s.groups[k] || []).map(r => r.id).sort();
          if (JSON.stringify(got) !== JSON.stringify([...ids[k]].sort()))
            re.push(`${k}: rows ${JSON.stringify(got)} for ${JSON.stringify(ids[k])}`);
        }
        const row = (k, id) => (s.groups[k] || []).find(r => r.id === id) || {unit: '', what: ''},
          has = (r, u, w) => r.unit.startsWith(u) && w.test(r.what);
        // each row: the unit it concerns, what happens to the photo, and a photo (every kind but a report: its photo may be unread)
        const bad = [
          [row('ex', plan.ex[0]), plan.names.g1, /^Excluded$/],
          [row('ex', plan.ex[1]), plan.names.g3, /^Excluded: <i id="pubx">x<\/i>$/],
          [row('ex', plan.fish.ex), plan.names.s1, /^Excluded$/],
          [row('not', plan.fish.to), plan.names.s1, new RegExp('^Sent to ' + plan.names.s2.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$')],
          [row('not', plan.fish.none), plan.names.s1, /^No game species$/],
          [row('mv', plan.outs[0]), plan.names.g2, /^Moved to look-alike comparison$/],
          [row('mv', plan.outs[1]), plan.names.g2, new RegExp('^Sent to ' + plan.names.g1)],
          [row('mv', plan.moved), plan.names.g2, /^Moved to Corallites$/],
          [row('cv', plan.cover), plan.names.g1, /^New cover$/],
          [row('cv', plan.fish.cover2), plan.names.s2, /^Cover set$/],
          ...(plan.kept ? [[row('back', plan.kept), '', /^Exclusion lifted$/]] : []),
          [row('rp', 'Report ' + plan.reps[0]), '', /^Marked Done$/],
          [row('rp', 'Report ' + plan.reps[1]), '', /^Marked Stand-by$/],
          [row('rp', 'Report ' + plan.reps[2]), '', /^Marked Dismissed$/]
        ].filter(([r, u, w]) => !has(r, u, w));
        if (bad.length) re.push(`rows ${JSON.stringify(bad.map(([r]) => r))}`);
        if (Object.entries(s.groups).some(([k, L]) => k !== 'rp' && L.some(r => !r.img))) re.push('a row without its photo');
        // the second rank of the exclusions (ten in all): the first eight, the rest behind "and N more"
        if (!s.more.includes(`and ${ids.ex.length - 8} more`)) re.push(`more ${JSON.stringify(s.more)} for ${ids.ex.length} exclusions`);
        // the listed kinds are not counted twice; the others are counted under Also; pubSummary() keeps every kind
        if (!/^1 quality rating$/m.test(s.also) || /exclusion|report status|cover|photo removed|not this species/.test(s.also))
          re.push(`also ${JSON.stringify(s.also)}`);
        const all = await rq.evaluate(() => pubSummary());
        if (!/^\d+ exclusions$/m.test(all) || !/^3 report statuses$/m.test(all) || !/^\d+ fish photos? removed$/m.test(all))
          re.push(`pubSummary ${JSON.stringify(all)}`);
        if (s.injected) re.push('a text that is not ours was read as HTML');
        if (!s.inert) re.push('the page under the sheet is not out of reach');
        if (s.wide > 0) re.push(`the page scrolls sideways by ${s.wide}px`);
        if (s.sheet.left < 0 || s.sheet.right > s.vw + 1 || s.sheet.bottom > s.vh + 1 || s.sheet.top < 0)
          re.push(`the sheet leaves the screen ${JSON.stringify(s.sheet)}`);
        if (s.btns.some(x => x.top < 0 || x.bottom > s.vh + 1 || x.h < 40)) re.push(`the buttons ${JSON.stringify(s.btns)}`);
        // "and N more" opens: the sheet's backdrop handler returns nothing, so the click's default toggle is not cancelled
        await rq.click('.adm-pub-g details summary');
        if (!(await rq.$eval('.adm-pub-g details', d => d.open))) re.push('"and N more" did not open');
        if (process.env.SHOTS) await rq.screenshot({path: require('path').join(process.env.SHOTS, `publish-review-${rw}.png`)});
        // The draft under the sheet does not move while it is open: Undo (Ctrl+Z) never reaches it, and a draft that changed
        // anyway (a background run, another tab) is listed again at Publish, never sent unseen
        const jd = () => rq.evaluate(() => JSON.stringify(DRAFT)),
          d0 = await jd();
        if (!(await rq.evaluate(() => HIST.length))) re.push('no step to undo: the key check proves nothing');
        await rq.keyboard.press('Control+z');
        if ((await jd()) !== d0) re.push('Undo reached the draft under the sheet');
        await rq.evaluate(() => (DRAFT.exclude = {...DRAFT.exclude, 'late-photo': 'excluded'}));
        await rq.click('[data-pub-go]');
        const late = await rq.evaluate(() => ({
          open: !!document.querySelector('.adm-pub'),
          listed: !!document.querySelector('.adm-pub') && document.querySelector('.adm-pub').textContent.includes('late-photo')
        }));
        if (!late.open || !late.listed) re.push(`a draft changed under the sheet was not listed again ${JSON.stringify(late)}`);
        await rq.evaluate(() => {
          const E = {...DRAFT.exclude};
          delete E['late-photo'];
          DRAFT.exclude = E;
        });
        // Cancel, Escape: nothing sent, the draft kept, the focus back on Publish
        const sent = () => rq.evaluate(() => Object.keys(SAVED.exclude || {}).length + Object.keys(SAVED.reps || {}).length);
        const n0 = await sent();
        await rq.click('[data-pub-cancel]');
        let st = await rq.evaluate(() => ({
          open: !!document.querySelector('.adm-pub'),
          focus: document.activeElement.id,
          inert: !!document.querySelector('[inert]')
        }));
        if (st.open || st.focus !== 'save' || st.inert || (await sent()) !== n0) re.push(`Cancel ${JSON.stringify(st)}`);
        await publishAsk(rq);
        await rq.keyboard.press('Escape');
        st = await rq.evaluate(() => ({
          open: !!document.querySelector('.adm-pub'),
          focus: document.activeElement.id,
          inert: !!document.querySelector('[inert]')
        }));
        if (st.open || st.focus !== 'save' || st.inert || (await sent()) !== n0) re.push(`Escape ${JSON.stringify(st)}`);
        // a second click while the sheet is on its way opens no second one
        await rq.evaluate(() => {
          save();
          save();
        });
        await rq.waitForSelector('.adm-pub-sheet', {timeout: 30000});
        await rq.waitForTimeout(300);
        if ((await rq.evaluate(() => document.querySelectorAll('.adm-pub').length)) !== 1) re.push('a second click opened a second sheet');
        await rq.click('[data-pub-cancel]');
        // Publish sends it all (the demo keeps it in memory)
        await toastLog(rq);
        await publishGo(rq);
        await rq
          .waitForFunction(() => /^Published/.test((document.querySelector('.adm-toast') || {}).textContent || ''), null, {timeout: 20000})
          .catch(() => re.push('no "Published" toast'));
        const pub = await rq.evaluate(
          ([p]) => ({
            ex: p.ex.every(f => f in (SAVED.exclude || {})),
            kept: !p.kept || (SAVED.exclude || {})[p.kept] === undefined,
            cover: SAVED.genera[p.g1].cover === p.cover,
            out: (SAVED.genera[p.g2].out || {})[p.outs[1]] === p.g1,
            fish: (SAVED.fish.exclude || {})[p.fish.ex] === 'excluded' && SAVED.fish.out[p.fish.none] === 'x',
            reps: p.reps.every(id => repStatus(SAVED, id) !== 'open'),
            clean: !document.querySelector('.adm-pub') && !!document.getElementById('save').disabled
          }),
          [plan]
        );
        if (Object.values(pub).some(x => !x)) re.push(`published ${JSON.stringify(pub)}`);
        // Publish never asks blind (REE-415; admin-publish-pure.js): a draft that differs from the published file only in
        // key order leaves the button off; one whose only change is the auto-sort's timings lights it, and the review says
        // so in one plain line above its "Also" count (the button and the review read one difference: pubParts).
        if (rw === 1280) {
          const btn = () => rq.evaluate(() => [document.getElementById('save').disabled, document.getElementById('save').textContent]);
          await rq.evaluate(() => {
            DRAFT.quality = Object.fromEntries(Object.entries(DRAFT.quality || {}).reverse());
            saveDraft();
            render();
          });
          const off = await btn();
          if (!off[0]) re.push(`a key order alone lights Publish: ${JSON.stringify(off)}`);
          await rq.evaluate(() => {
            const d = Object.keys(DRAFT.auto || {})
                .sort()
                .pop(),
              f = Object.keys(DRAFT.auto[d])[0];
            DRAFT.auto = {...DRAFT.auto, [d]: {...DRAFT.auto[d], [f]: `${DRAFT.auto[d][f].replace(/@[0-9a-z]+$/, '')}@t5a1kq`}};
            saveDraft();
            render();
          });
          const on = await btn();
          if (on[0]) re.push('the auto-sort timings alone leave Publish off');
          else {
            const t = await publishAsk(rq);
            if (!/Only the auto-sort's timings changed/.test(t) || !/1 auto-sort timing/.test(t))
              re.push(`timings alone: the review says ${JSON.stringify(t)}`);
            await rq.click('[data-pub-cancel]');
          }
        }
        if (re.length) fails.push(`${rw}px Publish's review: ${re.slice(0, 4).join(' | ')}`);
        await rc.close();
      }
      // The sea slugs' admin photo pages (2026-11-17; Pierre: "Tu peux compléter tout ce qui manque pour les
      // nudibranches?"): Photos › Tree on their tree, the fish's photo tools on their own part of the curation (admin.js
      // TK, treeIn), their genus-level photos a leaf of their genus (gl), Publish sending their part beside the fish's, a
      // reported sea-slug photo with its tools and its genus's page, Photo stats by genus. In a context of its own.
      {
        const sc = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
        await sc.route(
          u => !u.href.startsWith(base),
          r => r.abort()
        );
        const sq = await sc.newPage(),
          se = [];
        sq.on('pageerror', e => se.push(e.message));
        const swait = (fn, what) => sq.waitForFunction(fn, null, {timeout: 60000}).catch(() => se.push(`timed out: ${what}`));
        await sq.goto(base + 'admin.html?demo#seaslug/photos/tree/key/g%3AChromodoris');
        await swait(() => document.querySelectorAll('#view .adm-ftile [data-fu="remove"]').length > 4, 'the genus page');
        const s0 = await sq.evaluate(() => ({
          gl: !!document.querySelector('#view section.adm-row[data-sid="g:Chromodoris"] .adm-ftile'),
          leaf: !!tvTree(TREE).node.get('gl:g:Chromodoris'),
          imr: !!document.querySelector('[data-fuimr]')
        }));
        if (!s0.gl || !s0.leaf) se.push(`no genus-level section or leaf ${JSON.stringify(s0)}`);
        if (s0.imr) se.push('All | IMR shown on a tree the IMR course does not name');
        const [f0, f1] = await sq.$$eval('#view section.adm-row:not([data-sid^="g:"]) .adm-ftile', L =>
          L.slice(0, 2).map(t => t.dataset.f)
        );
        // The fish's own part of the draft must not move with the sea slugs' tools. It is not compared to the published
        // part: the fish auto-sort runs at each load and puts the live candidates still waiting into the draft (the refills
        // of 2026-11-18 left some), so the part is first let settle (a second run changes nothing), then taken as the baseline.
        await sq.evaluate(() => fishAutoRun());
        const fish0 = await sq.evaluate(() => JSON.stringify(DRAFT.fish));
        await sq.click(`.adm-ftile[data-f="${f0}"] [data-fu="remove"]`);
        await sq.click(`.adm-ftile[data-f="${f1}"] [data-fu="feat"]`);
        const fg = await sq.$eval('#view section.adm-row[data-sid="g:Chromodoris"] .adm-ftile', t => t.dataset.f).catch(() => '');
        if (fg) await sq.click(`.adm-ftile[data-f="${fg}"] [data-fu="cover"]`);
        const s1 = await sq.evaluate(
          ([f0, f1, fg, fish0]) => ({
            // the one Remove (REE-44): out for good in their own part, listed in the page's Removed list with Put back
            removed: ((DRAFT.seaslug || {}).exclude || {})[f0],
            listed: !!document.querySelector(`[data-np-sec] [data-f="${CSS.escape(f0)}"] [data-np="restore"]`),
            feat: JSON.stringify(((DRAFT.seaslug || {}).genera || {})['f:Chromodorididae']),
            cover: (((DRAFT.seaslug || {}).genera || {})['g:Chromodoris'] || {}).cover === fg,
            fish: JSON.stringify(DRAFT.fish) === fish0,
            out: Object.keys(output()).includes('seaslug'),
            sum: String(pubSummary())
          }),
          [f0, f1, fg, fish0]
        );
        if (
          !s1.removed ||
          !s1.listed ||
          !s1.feat.includes(f1) ||
          !s1.cover ||
          !s1.fish ||
          !s1.out ||
          !/sea slug photos? removed/.test(s1.sum)
        )
          se.push(`the tools ${JSON.stringify(s1)}`);
        // the genus-level leaf's page reads that cover under its genus's id, as ★ Cover writes it (Codex review #1047)
        if (fg) {
          await sq.goto(base + 'admin.html?demo#seaslug/photos/tree/key/gl%3Ag%3AChromodoris');
          await swait(() => !!document.querySelector('#view .adm-sthumb'), 'the genus-level page');
          const hc = await sq.$eval('#view .adm-sthumb', t => [t.dataset.f, t.classList.contains('mine')]).catch(() => []);
          if (hc[0] !== fg || !hc[1]) se.push(`the genus-level page's cover ${JSON.stringify(hc)} (chosen ${fg})`);
        }
        // Their WoRMS view (seaslug.json ref, tools/seaslug_worms.py; Pierre, 2026-11-17: "on garde WoRMS"), drawn by the
        // fish's fuWormsOf: the same leaves as the Key's, a genus-level leaf and a species with no published name yet under
        // their genus's WoRMS node, no problem; the switch keeps a species and a genus-level leaf in both directions.
        {
          const ww = await sq.evaluate(() => {
            const K = tvTree(TREE),
              W = tvTree(TREE_W),
              leaves = T => T.roots.flatMap(r => ttLeaves(T, r)).sort(),
              up = id => W.node.get(W.up.get(id)) || {},
              x = [...W.node.keys()].find(k => k.startsWith('x:'));
            return {
              problems: W.problems,
              same: JSON.stringify(leaves(W)) === JSON.stringify(leaves(K)),
              roots: W.roots.map(r => W.node.get(r).name),
              ranks: [...new Set([...W.node.values()].map(n => n.rank))],
              gl: [up('gl:g:Chromodoris').rank, up('gl:g:Chromodoris').name],
              x: x ? [up(x).rank, up(x).name === FISHC.genera[FISHC.species[x].genus].name] : [],
              sp: FISHC.genera['g:Chromodoris'].species[0],
              path: ttPath(W, 'gl:g:Chromodoris').map(k => W.node.get(k).name)
            };
          });
          if (
            ww.problems.length ||
            !ww.same ||
            ww.roots.join() !== 'Gastropoda' ||
            !['class', 'order', 'suborder', 'family', 'genus', 'species', 'genus level'].every(r => ww.ranks.includes(r)) ||
            ww.gl.join() !== 'genus,Chromodoris' ||
            (ww.x.length && ww.x.join() !== 'genus,true') ||
            !ww.path.includes('Doridina')
          )
            se.push(`the WoRMS tree ${JSON.stringify(ww).slice(0, 400)}`);
          const sw = () =>
            sq.evaluate(() => ({
              hash: location.hash,
              views: [...document.querySelectorAll('#subnav .adm-views a')].map(a => [a.textContent, a.getAttribute('href')]),
              crumbs: [...document.querySelectorAll('.adm-crumbs a, .adm-crumbs b')].map(a => a.textContent),
              tiles: document.querySelectorAll('#view .adm-ftile, #view .adm-sthumb').length
            }));
          for (const [id, n] of [
            [ww.sp, 'a species'],
            ['gl:g:Chromodoris', 'a genus-level leaf']
          ]) {
            const e = encodeURIComponent(id);
            await sq.goto(base + 'admin.html?demo#seaslug/photos/tree/key/' + e);
            await swait(() => document.querySelectorAll('#subnav .adm-views a').length === 2, n + "'s Key page");
            let v = await sw();
            const to = (v.views.find(a => a[0] === 'WoRMS') || [])[1];
            if (to !== '#seaslug/photos/tree/worms/' + e) se.push(`${n}: the switch to WoRMS ${JSON.stringify(v.views)}`);
            await sq.goto(base + 'admin.html?demo' + to);
            await swait(() => document.querySelectorAll('.adm-crumbs a').length > 3, n + "'s WoRMS page");
            v = await sw();
            const back = (v.views.find(a => a[0] === 'Key') || [])[1];
            if (
              back !== '#seaslug/photos/tree/key/' + e ||
              !v.crumbs.includes('Chromodoris') ||
              !v.crumbs.includes('Nudibranchia') ||
              !v.tiles
            )
              se.push(`${n}'s WoRMS page ${JSON.stringify(v).slice(0, 300)}`);
          }
          // The genus-level leaf's photos are keyed by its photo unit (g:Chromodoris), not its leaf id (gl:g:…): its card
          // on its WoRMS genus's page shows a cover, and its own page its cover thumbnail (Codex on #1062).
          {
            const gh = await sq.evaluate(
              () =>
                ([...document.querySelectorAll('.adm-crumbs a')].find(a => a.textContent === 'Chromodoris') || {}).getAttribute?.('href') ||
                ''
            );
            const own = await sq.evaluate(() => !!document.querySelector('#view .adm-sthumb img'));
            await sq.goto(base + 'admin.html?demo' + gh);
            await swait(() => document.querySelectorAll('#view .adm-tcard').length > 0, "Chromodoris's WoRMS page");
            const card = await sq.evaluate(() => !!document.querySelector('#view .adm-tcard[data-ttc="gl:g:Chromodoris"] img'));
            if (!own || !card) se.push(`the genus-level leaf's WoRMS cover: own page ${own}, card ${card} (${gh})`);
          }
        }
        // The fish's Tree after the switch: its own part, its own data; back on the sea slugs, the draft as it was.
        await sq.goto(base + 'admin.html?demo#fish/photos/tree/key');
        await swait(
          () =>
            document.querySelectorAll('#view .adm-ftile').length > 4 &&
            /^fish-|^f[ib]/.test(document.querySelector('#view .adm-ftile').dataset.f),
          'the fish Tree'
        );
        await sq.goto(base + 'admin.html?demo#seaslug/inbox/todo/reports');
        await swait(() => !!document.querySelector('.adm-rep .adm-ftile [data-fu="remove"]'), 'a sea-slug report with its tools');
        const s2 = await sq.evaluate(() => ({
          // the draft as it was: the one photo Remove took out (their part's exclude, REE-44)
          removed: Object.keys((DRAFT.seaslug || {}).exclude || {}).length,
          open: [...document.querySelectorAll('.adm-rep a[data-ru]')].map(a => a.getAttribute('href'))
        }));
        if (s2.removed !== 1 || !s2.open.some(h => /^#seaslug\/photos\/tree\/key\/g%3A/.test(h)))
          se.push(`the report ${JSON.stringify(s2)}`);
        await sq.goto(base + 'admin.html?demo#seaslug/photos/stats/overview');
        await swait(() => /genera in play/i.test(document.querySelector('#view').textContent), 'Photo stats by genus');
        // The rest of their admin at parity (Pierre, 2026-11-17: "Et pour les limaces de mer, toute la partie admin, c'est
        // prévu aussi ?"): their rubric's tag rows on a photo's Tags (a view and the f flag), the Sheet box on a genus page
        // (its note saved with a source), and their Candidates (no Checks switch; + Add writes their part).
        await sq.goto(base + 'admin.html?demo#seaslug/photos/tree/key/g%3AChromodoris');
        await swait(() => document.querySelectorAll('#view .adm-ftile [data-fu="tags"]').length > 4, 'the genus page again');
        await sq.click(`.adm-ftile[data-f="${f1}"] [data-fu="tags"]`);
        await swait(() => !!document.querySelector('.adm-ftrows [data-ft="0"][data-fv="v"]'), 'the sea slugs’ tag rows');
        const tr = await sq.evaluate(() => ({
          night: !!document.querySelector('.adm-ftrows [data-ft="2"][data-fv="n"]'),
          one: [...document.querySelectorAll('.adm-ftrows [data-ft="6"]')].map(x => x.textContent)[0],
          f: !!document.querySelector('.adm-ftrows [data-ff2="f"]')
        }));
        if (tr.night || tr.one !== 'One sea slug' || !tr.f) se.push(`the tag rows ${JSON.stringify(tr)}`);
        await sq.click(`.adm-ftile[data-f="${f1}"] .adm-ftrows [data-ft="0"][data-fv="v"]`);
        await sq.click(`.adm-ftile[data-f="${f1}"] .adm-ftrows [data-ff2="f"]`);
        const tg = await sq.evaluate(f => ((DRAFT.seaslug || {}).tags || {})[f] || '', f1);
        if (tg[0] !== 'v' || !tg.slice(7).includes('f')) se.push(`the tags set ${tg}`);
        await sq.evaluate(() => {
          const d = document.querySelector('#view .adm-csheet[data-csid="g:Chromodoris"]');
          if (d) d.open = true;
        });
        await swait(() => !!document.querySelector('.adm-csheet [data-cs="note"] [data-csa="edit"]'), 'the Sheet box');
        await sq.click('.adm-csheet [data-cs="note"] [data-csa="edit"]');
        await sq.fill('.adm-csheet [data-cs="note"] [data-cst]', 'A made-up note');
        await sq.fill('.adm-csheet [data-cs="note"] [data-css]', 'Made-up source');
        await sq.click('.adm-csheet [data-cs="note"] [data-csa="save"]');
        const sn = await sq.evaluate(() => ((((DRAFT.seaslug || {}).content || {}).nodes || {})['g:Chromodoris'] || {}).note || null);
        if (!sn || sn.v !== 'A made-up note' || !sn.src || sn.src.t !== 'Made-up source') se.push(`the sheet note ${JSON.stringify(sn)}`);
        // Their Structure and look-alike lines (Pierre, 2026-11-18: "Option 2 : on le construit maintenant"): on a genus
        // page, a declared pair withdrawn and back, one added from the select (the source asked once, then saved without
        // one), a look-alike line edited as its sources (one a line, words | link); the Tag… filter lists the genus pairs.
        // Then Hexabranchus's page, a genus the app opens as its family: its Structure box too.
        {
          const sbox = '#view .adm-cstruct[data-stid="g:Hypselodoris"]',
            HG = 'g:Goniobranchus|g:Hypselodoris',
            pairsNow = () => sq.evaluate(() => ((DRAFT.seaslug || {}).content || {}).pairs || {});
          await sq.goto(base + 'admin.html?demo#seaslug/photos/tree/key/g%3AHypselodoris');
          await swait(() => !!document.querySelector('#view .adm-cstruct[data-stid="g:Hypselodoris"] [data-stp]'), 'their Structure box');
          if (await sq.$(`${sbox} [data-stc]`)) se.push('a Circle on a sea-slug genus');
          await sq.click(`${sbox} [data-stp="${HG}"] [data-sta="withdraw"]`);
          await swait(() => !!document.querySelector('#view .adm-cstruct .is-fresh.is-out'), 'the pair withdrawn');
          const w = (await pairsNow())[HG] || null;
          if (!w || w.v !== null || w.was !== 1) se.push(`their withdraw ${JSON.stringify(w)}`);
          await sq.click(`${sbox} [data-stp="${HG}"] [data-sta="drop"]`);
          await swait(() => !document.querySelector('#view .adm-cstruct .is-out'), 'the pair back');
          await sq.selectOption(`${sbox} [data-stadd]`, 'g:Nembrotha');
          await swait(() => !!document.querySelector('#view [data-stbox]'), 'their add box');
          await sq.click('#view [data-stbox] [data-sta="save"]');
          await swait(() => !!document.querySelector('#view [data-stbox] .adm-cssrcs.need'), 'the source asked');
          await sq.click('#view [data-stbox] [data-sta="save"]');
          await swait(() => !document.querySelector('#view [data-stbox]'), 'their pair saved');
          const ad = (await pairsNow())['g:Hypselodoris|g:Nembrotha'] || null;
          if (!ad || ad.v !== 1 || ad.was !== null || ad.src) se.push(`their add ${JSON.stringify(ad)}`);
          // the added pair's line in the Sheet box at once; a declared pair's line edited as its sources
          await sq.evaluate(() => {
            const d = document.querySelector('#view .adm-csheet[data-csid="g:Hypselodoris"]');
            if (d) d.open = true;
          });
          const lk = '#view .adm-csheet [data-cs="lsrc/g:Goniobranchus"]';
          await swait(() => !!document.querySelector('#view .adm-csheet [data-cs="lsrc/g:Nembrotha"]'), "the added pair's line");
          await sq.click(`${lk} [data-csa="edit"]`);
          await swait(() => !!document.querySelector('#view .adm-csheet [data-cs="lsrc/g:Goniobranchus"] [data-cst]'), 'the line box');
          if (await sq.$(`${lk} [data-css]`)) se.push('a Source box on a list of sources');
          await sq.fill(`${lk} [data-cst]`, 'A made-up guide | https://example.org/slugs\nA made-up forum message');
          await sq.click(`${lk} [data-csa="save"]`);
          const ln = await sq.evaluate(
            () => ((((DRAFT.seaslug || {}).content || {}).nodes || {})['g:Hypselodoris'] || {})['lsrc/g:Goniobranchus'] || null
          );
          if (
            !ln ||
            JSON.stringify(ln.v) !== '[{"t":"A made-up guide","u":"https://example.org/slugs"},{"t":"A made-up forum message"}]' ||
            !Array.isArray(ln.was)
          )
            se.push(`their look-alike line ${JSON.stringify(ln)}`);
          const tg2 = await sq.evaluate(() => [...document.querySelectorAll('#view [data-tttag] option')].map(o => o.value));
          if (!tg2.includes('look') || !tg2.includes('look:' + HG) || !tg2.includes('look:g:Hypselodoris|g:Nembrotha'))
            se.push(`their Look-alikes filter ${JSON.stringify(tg2.filter(x => x.startsWith('look')))}`);
          // Any look-alike: + Pair opens the box with both genera to choose; Cancel closes it, nothing written
          await sq.selectOption('#view [data-tttag]', 'look');
          await swait(() => !!document.querySelector('#view [data-stnew]'), 'their + Pair');
          await sq.click('#view [data-stnew]');
          await swait(() => !!document.querySelector('#view [data-stbox] [data-st-a] option[value="g:Phyllidia"]'), 'their pair box');
          await sq.click('#view [data-stbox] [data-sta="cancel"]');
          await swait(() => !document.querySelector('#view [data-stbox]'), 'their pair box closed');
          await sq.selectOption('#view [data-tttag]', '');
          await sq.goto(base + 'admin.html?demo#seaslug/photos/tree/key/g%3AHexabranchus');
          await swait(
            () => !!document.querySelector('#view .adm-cstruct[data-stid="g:Hexabranchus"] [data-stp]'),
            'a genus opened as its family'
          );
          if (Object.keys(await pairsNow()).length !== 1) se.push(`their pairs after the visits ${JSON.stringify(await pairsNow())}`);
        }
        // their species mostly at their target (the game's cap: the build puts the sure ones in play): those on demand
        await sq.goto(base + 'admin.html?demo#seaslug/photos/candidates');
        await swait(() => !!document.querySelector('#view .adm-fsw [data-add], #view [data-cfull]'), 'their Candidates');
        if (!(await sq.$('#view .adm-fsw [data-add]'))) await sq.click('#view [data-cfull]');
        await swait(() => !!document.querySelector('#view .adm-fsw [data-add]'), 'their Candidates card');
        const cf = await sq.evaluate(() => {
          const S = document.querySelector('#view .adm-fsw');
          return {f: S.dataset.f, s: S.dataset.s, chk: !!document.querySelector('#view [data-fq="chk"]')};
        });
        // the fish part as the load's auto-sort leaves it (see the baseline above), this page being a new load
        await sq.evaluate(() => fishAutoRun());
        const fish1 = await sq.evaluate(() => JSON.stringify(DRAFT.fish));
        await sq.click('#view .adm-fsw [data-add]');
        const ca = await sq.evaluate(f => ((DRAFT.seaslug || {}).add || {})[f], cf.f),
          fishSame = await sq.evaluate(f1 => JSON.stringify(DRAFT.fish) === f1, fish1);
        if (cf.chk || ca !== cf.s || !fishSame) se.push(`their Candidates ${JSON.stringify({...cf, ca, fishSame})}`);
        if (se.length) fails.push(`Sea slugs' photo pages: ${se.slice(0, 4).join(' | ')}`);
        await sc.close();
      }
      // Photo review › Cover proposals (admin-covers.js; Pierre, 2026-11-14 after Q339 (b), #864): in a context of its own.
      // Pierre's published fish part first with no node cover: no proposal, the view not in the switch. Then three family
      // covers of his, each an adult photo in play the rule does not pick (found in the page, so the check follows the data):
      // three cards, Accept one and Undo, Keep mine, Accept all (the view leaves the switch), Undo, then Publish: its summary
      // counts the Keep mine, the published fish part carries the covers and the answer.
      {
        const noCov = {...CUR, fish: {...(CUR.fish || {}), genera: {}}},
          centre = rd('fish.json').centre.name;
        let curBody = JSON.stringify(noCov);
        const cc = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
        await cc.route(
          u => !u.href.startsWith(base),
          r => r.abort()
        );
        await cc.route(
          u => u.href.startsWith(base) && u.pathname === '/curation.json',
          r => r.fulfill({contentType: 'application/json', body: curBody})
        );
        const cq = await cc.newPage(),
          ce = [],
          dlg = [];
        cq.on('pageerror', e => ce.push(e.message));
        cq.on('dialog', d => (dlg.push(d.message()), d.accept()));
        const cst = () =>
          cq.evaluate(() => ({
            tiles: [...document.querySelectorAll('#view .adm-cprop')].map(t => t.dataset.n),
            why: [...document.querySelectorAll('#view .adm-cprop .adm-cwhy')].map(l => l.textContent),
            names: [...document.querySelectorAll('#view .adm-cprop .adm-cside .adm-t i')].map(l => l.textContent),
            views: [...document.querySelectorAll('#subnav .adm-views a')].map(a => a.textContent),
            note: (document.querySelector('#view > .note') || {}).textContent || '',
            all: (document.querySelector('[data-cpall]') || {}).textContent || '',
            wide: document.documentElement.scrollWidth - innerWidth
          }));
        const cwait = fn =>
          cq.waitForFunction(fn, null, {timeout: 90000}).catch(async () => ce.push(`timed out: ${JSON.stringify(await cst())}`));
        await cq.goto(base + 'admin.html?demo#fish/photos/review/cover-proposals');
        await cwait(() => /No cover proposal left/.test(document.getElementById('view').textContent));
        let s = await cst();
        if (s.views.includes('Cover proposals') || s.tiles.length) ce.push(`no cover of his: ${JSON.stringify(s)}`);
        // Three families with a default, each given as his cover an adult photo in play that is not the rule's, nor
        // watermarked (a watermarked cover's card adds its own "Watermark" line, checked at Choose another).
        const picks = await cq.evaluate(() => {
          const out = {};
          for (const u of FISHC.units) {
            const e = fuFamM(u),
              r = treeCoverRule(e.all, DRAFT.fish, u.id, fuJ),
              p =
                r &&
                e.all.find(
                  q => q.src && treePid(q.f) !== treePid(r.p.f) && !treeJuv(q, fuJ(q.f), DRAFT.fish) && !treeWm(q, fuJ(q.f), DRAFT.fish)
                );
            if (p) out[u.id] = {cover: p.f};
            if (Object.keys(out).length === 3) break;
          }
          return out;
        });
        const ids = Object.keys(picks);
        if (ids.length !== 3) ce.push(`three families to cover: ${JSON.stringify(picks)}`);
        curBody = JSON.stringify({...noCov, fish: {...noCov.fish, genera: picks}});
        // From a sibling page: the view comes into the switch by itself once the family pages' data is read, and opens.
        await cq.goto(base + 'admin.html?demo#fish/photos/review/ease');
        await cq.reload();
        await cwait(() => [...document.querySelectorAll('#subnav .adm-views a')].some(a => a.textContent === 'Cover proposals'));
        await cq.click('#subnav .adm-views a:text-is("Cover proposals")');
        await cwait(() => document.querySelectorAll('#view .adm-cprop').length === 3);
        const cov = id => cq.evaluate(id => [(((DRAFT.fish || {}).genera || {})[id] || {}).cover, ((DRAFT.fish || {}).kept || {})[id]], id);
        s = await cst();
        if (
          ids.some(id => !s.tiles.includes(id)) ||
          !s.views.includes('Cover proposals') ||
          s.all !== 'Accept all 3' ||
          s.why.length !== 3 ||
          !s.why.every(t => t.startsWith(`Most seen near ${centre}: `) || t.startsWith(`None seen near ${centre}`)) ||
          s.names.length !== 6 ||
          s.names.some(t => !t) ||
          s.wide > 0
        )
          ce.push(`the view ${JSON.stringify(s)}`);
        const dkC = await darkCards(cq, '#view .adm-cprop');
        if (dkC) ce.push(`dark theme: still light ${dkC}`);
        const [n0, n1] = s.tiles;
        const rule0 = await cq.evaluate(n => coverOpen(coverList(), DRAFT.fish).find(x => x.id === n).rule.f, n0);
        await cq.click(`.adm-cprop[data-n="${n0}"] [data-cpa]`);
        await cwait(() => document.querySelectorAll('#view .adm-cprop').length === 2);
        if ((await cov(n0))[0] !== rule0) ce.push(`Accept: ${JSON.stringify(await cov(n0))} not ${rule0}`);
        await cq.evaluate(() => undo());
        await cwait(() => document.querySelectorAll('#view .adm-cprop').length === 3);
        if ((await cov(n0))[0] !== picks[n0].cover) ce.push(`Undo of Accept: ${JSON.stringify(await cov(n0))}`);
        await cq.click(`.adm-cprop[data-n="${n1}"] [data-cpk]`);
        await cwait(() => document.querySelectorAll('#view .adm-cprop').length === 2);
        const k1 = await cov(n1);
        if (k1[0] !== picks[n1].cover || !/^cover:\S+>\S+$/.test(k1[1] || '')) ce.push(`Keep mine: ${JSON.stringify(k1)}`);
        await cq.click('[data-cpall]');
        await cwait(() => /No cover proposal left/.test(document.getElementById('view').textContent));
        s = await cst();
        if (!/Accept all 2 cover proposals/.test(dlg.join('|')) || s.views.includes('Cover proposals') || s.tiles.length)
          ce.push(`Accept all ${JSON.stringify(s)}`);
        await cq.evaluate(() => undo());
        await cwait(() => document.querySelectorAll('#view .adm-cprop').length === 2);
        if (!(await cst()).views.includes('Cover proposals')) ce.push('Undo of Accept all: the view not back in the switch');
        await cq.click('[data-cpall]');
        await cwait(() => /No cover proposal left/.test(document.getElementById('view').textContent));
        const sum = await cq.evaluate(() => pubSummary());
        if (!/^1 fish cover proposal kept as it was$/m.test(sum)) ce.push(`Publish summary ${JSON.stringify(sum)}`);
        await publishGo(cq, dlg);
        await cq
          .waitForFunction(() => /Published/.test((document.querySelector('.adm-toast') || {}).textContent || ''), null, {timeout: 15000})
          .catch(() => ce.push('Publish: no "Published" toast'));
        const pub = await cq.evaluate(() => SAVED.fish);
        if (
          (pub.kept || {})[n1] !== k1[1] ||
          pub.genera[n1].cover !== picks[n1].cover ||
          ids.filter(id => id !== n1).some(id => pub.genera[id].cover === picks[id].cover)
        )
          ce.push(`published ${JSON.stringify({kept: pub.kept, genera: pub.genera})}`);
        if (ce.length) fails.push(`Cover proposals: ${ce.slice(0, 4).join(' | ')}`);
        await cc.close();
      }
      // Photos › Tree, a node's sheet text (admin-content.js; Pierre, 2026-11-15, Q359 and Q366: the content editor's text
      // slots, step 2 of docs/reviews/2026-11-14-sheet-overlay-design.md v2): in a context of its own, on a family with IMR
      // tips and a look-alike line. Its Sheet box lists its rank's slots; ✎ on the tips, Save: one draft entry with the
      // original in was; Undo and Redo; ↺ Restore keeps the node's map; the note filled with no source asks once, then
      // saves with one; ⊘ Hide; a stale edit (the base changed since) shows its three texts and the bar's count, Keep mine
      // takes the base now, Take the new removes it; a genus the app sends elsewhere has no box, a species has its note;
      // Publish counts the edits per rank and the published fish part carries them, no empty map; dark theme; no overflow
      // at 1280 and 390.
      {
        const sc = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
        await sc.route(
          u => !u.href.startsWith(base),
          r => r.abort()
        );
        const sq = await sc.newPage(),
          se = [],
          dlg = [];
        sq.on('pageerror', e => se.push(e.message));
        sq.on('dialog', d => (dlg.push(d.message()), d.accept()));
        const swait = fn => sq.waitForFunction(fn, null, {timeout: 90000}).catch(() => se.push(`timed out: ${fn}`));
        await sq.goto(base + 'admin.html?demo#fish/photos/tree/key');
        await swait(() => typeof FISHC === 'object' && FISHC && FISHC.raw && document.querySelector('#view .adm-treep'));
        const ids = await sq.evaluate(() => {
          const F = FISHC.raw,
            T = treeSheets(F),
            fam = F.families.find(f => !f.wink && (f.cues || []).length && (f.look || []).some(x => x[1]) && (f.life || []).length),
            lone = F.genera.find(g => g.family === fam.id && T.go(g.id) !== g.id) || F.genera.find(g => T.go(g.id) !== g.id),
            sp = fam.species.find(s => T.sp[s]);
          return {fam: fam.id, cues: fam.cues, life: fam.life, lone: lone && lone.id, sp};
        });
        const FAM = ids.fam,
          ent = slot => sq.evaluate(([id, s]) => ((((DRAFT.fish || {}).content || {}).nodes || {})[id] || {})[s] || null, [FAM, slot]),
          row = slot => `#view .adm-csheet [data-cs="${slot}"]`,
          act = (slot, a) => sq.click(`${row(slot)} [data-csa="${a}"]`);
        await sq.goto(base + 'admin.html?demo#fish/photos/tree/key/' + encodeURIComponent(FAM));
        await swait(() => document.querySelector('#view .adm-csheet'));
        if (!(await sq.evaluate(() => document.querySelector('#view .adm-csheet').open))) await sq.click('#view .adm-csheet > summary');
        const slots = await sq.evaluate(() => [...document.querySelectorAll('#view .adm-csheet [data-cs]')].map(x => x.dataset.cs));
        if (!['cues', 'marks', 'life', 'juv.note', 'note'].every(s => slots.includes(s)) || !slots.some(s => s.startsWith('look/')))
          se.push(`the slots ${JSON.stringify(slots)}`);
        // ✎ the tips, Save: his text in force, the original in was.
        await act('cues', 'edit');
        await sq.fill(`${row('cues')} textarea`, 'Tip one\n\n  Tip two ');
        await act('cues', 'save');
        await swait(() => document.querySelector('#view .adm-csheet [data-cs="cues"].is-fresh'));
        let x = await ent('cues');
        if (!x || JSON.stringify(x.v) !== '["Tip one","Tip two"]' || JSON.stringify(x.was) !== JSON.stringify(ids.cues) || !x.t)
          se.push(`Save ${JSON.stringify(x)}`);
        await sq.evaluate(() => undo());
        if (await ent('cues')) se.push('Undo left the edit');
        await sq.evaluate(() => redo());
        if (!(await ent('cues'))) se.push('Redo lost the edit');
        // ↺ Restore: the entry goes, the node's map stays in the draft (empty) for the merge.
        await swait(() => document.querySelector('#view .adm-csheet [data-cs="cues"] [data-csa="drop"]'));
        await act('cues', 'drop');
        await swait(() => !document.querySelector('#view .adm-csheet [data-cs="cues"].is-fresh'));
        const m = await sq.evaluate(id => JSON.stringify(DRAFT.fish.content.nodes[id]), FAM);
        if (m !== '{}') se.push(`Restore left ${m}`);
        // The note: filled with no source, Save asks once; with one, it saves.
        await act('note', 'edit');
        await sq.fill(`${row('note')} textarea`, 'A note of my own');
        await act('note', 'save');
        const ask = await sq.evaluate(
          s => [!!document.querySelector(s + ' .adm-cssrcs.need'), (document.querySelector(s + ' [data-csa="save"]') || {}).textContent],
          row('note')
        );
        if (!ask[0] || ask[1] !== 'Save without source' || (await ent('note'))) se.push(`source asked ${JSON.stringify(ask)}`);
        await sq.fill(`${row('note')} [data-css]`, 'A made-up guide');
        await sq.fill(`${row('note')} [data-csu]`, 'https://example.org/guide');
        await act('note', 'save');
        await swait(() => document.querySelector('#view .adm-csheet [data-cs="note"].is-fresh'));
        x = await ent('note');
        if (
          !x ||
          x.v !== 'A note of my own' ||
          x.was !== null ||
          JSON.stringify(x.src) !== '{"t":"A made-up guide","u":"https://example.org/guide"}'
        )
          se.push(`note ${JSON.stringify(x)}`);
        // Its source links to the web address; a link that is not one (javascript:) shows as words only.
        if (!(await sq.evaluate(s => !!document.querySelector(s + ' .adm-cssrc a[href="https://example.org/guide"]'), row('note'))))
          se.push('the source link');
        await sq.evaluate(id => {
          DRAFT.fish = {
            ...DRAFT.fish,
            content: contentSet(DRAFT.fish.content, id, 'life', ['x'], ['y'], {t: 'Bad', u: 'javascript:alert(1)'}, 9)
          };
          render();
        }, FAM);
        if (await sq.evaluate(() => !!document.querySelector('#view .adm-csheet a[href^="javascript"]'))) se.push('a javascript: link');
        await sq.evaluate(id => {
          DRAFT.fish = {...DRAFT.fish, content: contentDrop(DRAFT.fish.content, id, 'life')};
          render();
        }, FAM);
        // ⊘ Hide the marks.
        await act('marks', 'hide');
        await swait(() => document.querySelector('#view .adm-csheet [data-cs="marks"].is-fresh'));
        if ((await ent('marks')).v !== null) se.push('Hide');
        // A stale edit: his text against a base that changed since; the bar counts it; Keep mine takes the base now.
        await sq.evaluate(id => {
          DRAFT.fish = {...DRAFT.fish, content: contentSet(DRAFT.fish.content, id, 'life', ['Mine'], ['A base gone since'], null, 1)};
          saveDraft();
          render();
        }, FAM);
        await swait(() => document.querySelector('#view .adm-csheet [data-cs="life"].is-stale .adm-cs3'));
        const bar = await sq.evaluate(() => (document.querySelector('#view .adm-csw') || {}).textContent || '');
        if (bar !== '1 sheet edit to check') se.push(`the bar ${JSON.stringify(bar)}`);
        await act('life', 'keep');
        await swait(() => !document.querySelector('#view .adm-csheet [data-cs="life"].is-stale'));
        x = await ent('life');
        if (!x || JSON.stringify(x.was) !== JSON.stringify(ids.life) || JSON.stringify(x.v) !== '["Mine"]')
          se.push(`Keep mine ${JSON.stringify(x)}`);
        if (await sq.evaluate(() => !!document.querySelector('#view .adm-csw'))) se.push('the bar still counts');
        // Stale again, Take the new: his entry goes.
        await sq.evaluate(id => {
          DRAFT.fish = {...DRAFT.fish, content: contentSet(DRAFT.fish.content, id, 'life', ['Mine'], ['Gone again'], null, 2)};
          saveDraft();
          render();
        }, FAM);
        await swait(() => document.querySelector('#view .adm-csheet [data-cs="life"].is-stale'));
        await sq.click(`${row('life')} [data-csa="drop"]`);
        await swait(() => !document.querySelector('#view .adm-csheet [data-cs="life"].is-stale'));
        if (await ent('life')) se.push('Take the new left the edit');
        // Dark theme; no overflow at 1280, then at 390 with the editor open.
        const dk = await darkCards(sq, '#view .adm-cslot');
        if (dk) se.push(`dark theme: still light ${dk}`);
        await act('cues', 'edit');
        // What he typed survives a redraw of the page meanwhile (another tab's draft, a request coming back).
        await sq.fill(`${row('cues')} textarea`, 'Typed, not saved yet');
        await sq.evaluate(() => render());
        const kept = await sq.evaluate(s => (document.querySelector(s + ' textarea') || {}).value, row('cues'));
        if (kept !== 'Typed, not saved yet') se.push(`typed text after a redraw ${JSON.stringify(kept)}`);
        for (const w of [1280, 390]) {
          await sq.setViewportSize({width: w, height: 900});
          const wide = await sq.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          if (wide > 0) se.push(`${w}px: ${wide}px too wide`);
        }
        await sq.setViewportSize({width: 1280, height: 900});
        await sq.click(`${row('cues')} [data-csa="cancel"]`);
        // A genus the app sends to its species or its family: no box. A species: its note.
        if (ids.lone) {
          await sq.goto(base + 'admin.html?demo#fish/photos/tree/key/' + encodeURIComponent(ids.lone));
          await swait(() => document.querySelector('#view .adm-sname'));
          if (await sq.evaluate(() => !!document.querySelector('#view .adm-csheet'))) se.push(`a box on ${ids.lone}`);
        }
        await sq.goto(base + 'admin.html?demo#fish/photos/tree/key/' + encodeURIComponent(ids.sp));
        await swait(() => document.querySelector('#view .adm-csheet'));
        const ss = await sq.evaluate(() => [...document.querySelectorAll('#view .adm-csheet [data-cs]')].map(x => x.dataset.cs));
        if (JSON.stringify(ss) !== '["note"]') se.push(`species slots ${JSON.stringify(ss)}`);
        // An entry stored under an old id (SUBJECTS renamed: t01 is f:Damselfishes) shows on the new id's page, and Hide takes
        // it out too (it never stays in force under the old id).
        await sq.goto(base + 'admin.html?demo#fish/photos/tree/key/f:Damselfishes');
        await swait(() => document.querySelector('#view .adm-csheet'));
        await sq.evaluate(() => {
          DRAFT.fish = {...DRAFT.fish, content: contentSet(DRAFT.fish.content, 't01', 'note', 'Under the old id', null, null, 3)};
          saveDraft();
          render();
        });
        await swait(() => document.querySelector('#view .adm-csheet [data-ck="note"].is-fresh [data-csa="hide"]'));
        await sq.click('#view .adm-csheet [data-ck="note"] [data-csa="hide"]');
        await swait(() => !document.querySelector('#view .adm-csheet [data-ck="note"].is-fresh'));
        const old = await sq.evaluate(() => [
          contentOut(DRAFT.fish.content).nodes || {},
          !!contentApply(FISHS, FISHC.raw, DRAFT).families.find(f => f.id === 'f:Damselfishes').enote
        ]);
        if (old[0].t01 || old[0]['f:Damselfishes'] || old[1]) se.push(`Hide of an old id's entry ${JSON.stringify(old)}`);
        // Publish: counted per rank, the published fish part holds the two edits and no empty map.
        const sum = await sq.evaluate(() => pubSummary());
        if (!/^2 fish family sheet edits$/m.test(sum)) se.push(`Publish summary ${JSON.stringify(sum)}`);
        await publishGo(sq, dlg);
        await sq
          .waitForFunction(() => /Published/.test((document.querySelector('.adm-toast') || {}).textContent || ''), null, {timeout: 15000})
          .catch(() => se.push('Publish: no "Published" toast'));
        const pub = await sq.evaluate(() => (SAVED.fish || {}).content);
        if (
          JSON.stringify(Object.keys(pub || {})) !== '["nodes"]' ||
          JSON.stringify(Object.keys(pub.nodes)) !== JSON.stringify([FAM]) ||
          JSON.stringify(Object.keys(pub.nodes[FAM])) !== '["marks","note"]'
        )
          se.push(`published ${JSON.stringify(pub)}`);
        if (!dlg.some(d => /sheet edits/.test(d))) se.push(`Publish's confirm ${JSON.stringify(dlg)}`);
        if (dlg.some(d => /every player's path and progress/.test(d))) se.push('a text Publish confirmed the structure');
        if (se.length) fails.push(`Sheet text: ${se.slice(0, 4).join(' | ')}`);
        await sc.close();
      }
      // Photos › Tree, a family's shared names (admin-content.js namesBox; Pierre, 2026-11-08, Q313: "Publie, je corrige à
      // l'usage"), in a context of its own, on a family a name shared with another family reaches. The Names box is folded
      // until opened (remembered), lists the name with Accepted | Often | Off and none pressed; a click sets the exception in
      // the draft (curation.json fish names: {name: {family id: state}}), one step each, Undo and Redo, the pressed one again
      // brings the built reading back and an emptied name goes; the other family's page names the first as also carrying it;
      // a family no shared name reaches has no box; the Tag… filter offers Shared names; Publish counts the exceptions and
      // the published fish part carries them; dark theme; no overflow at 1280 and 390.
      {
        const sc = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
        await sc.route(
          u => !u.href.startsWith(base),
          r => r.abort()
        );
        const sq = await sc.newPage(),
          se = [];
        sq.on('pageerror', e => se.push(e.message));
        sq.on('dialog', d => d.accept());
        const swait = fn => sq.waitForFunction(fn, null, {timeout: 90000}).catch(() => se.push(`timed out: ${fn}`));
        await sq.goto(base + 'admin.html?demo#fish/photos/tree/key');
        await swait(() => typeof FISHC === 'object' && FISHC && FISHC.raw && document.querySelector('#view .adm-treep'));
        const ids = await sq.evaluate(() => {
          const R = namesRows(FISHC.raw, {}),
            r = R.find(x => x.owners.length > 1),
            has = namesFams(FISHC.raw, {}),
            none = FISHC.raw.families.find(f => !f.wink && !has.has(f.id));
          return {x: r.x, a: r.owners[0].g, b: r.owners[1].g, an: r.owners[0].name, none: none && none.id};
        });
        const nm = () => sq.evaluate(() => (DRAFT.fish || {}).names || null),
          rowS = `#view .adm-cnames [data-nmx="${ids.x}"]`,
          press = () =>
            sq.evaluate(s => [...document.querySelectorAll(s + ' [data-nmv]')].map(x => x.getAttribute('aria-pressed')).join(), rowS);
        await sq.goto(base + 'admin.html?demo#fish/photos/tree/key/' + encodeURIComponent(ids.a));
        await swait(() => document.querySelector('#view .adm-cnames'));
        if (await sq.evaluate(() => document.querySelector('#view .adm-cnames').open)) se.push('the Names box is open on its own');
        await sq.click('#view .adm-cnames > summary');
        await swait(() => document.querySelector('#view .adm-cnames').open);
        const labs = await sq.evaluate(s => [...document.querySelectorAll(s + ' [data-nmv]')].map(x => x.textContent).join(), rowS);
        if (labs !== 'Accepted,Often,Off' || (await press()) !== 'false,false,false') se.push(`the choices ${labs} ${await press()}`);
        // Off: one draft entry, Undo and Redo; the pressed one again brings the built reading back, the name goes.
        await sq.click(`${rowS} [data-nmv="off"]`);
        await swait(() => document.querySelector('#view .adm-cnames .is-fresh'));
        let x = await nm();
        if (JSON.stringify(x) !== JSON.stringify({[ids.x]: {[ids.a]: 'off'}})) se.push(`Off ${JSON.stringify(x)}`);
        if ((await press()) !== 'false,false,true') se.push(`Off pressed ${await press()}`);
        if (!(await sq.evaluate(() => /name exception/.test(pubSummary())))) se.push('Publish does not count it');
        await sq.click('#undo');
        await swait(() => !document.querySelector('#view .adm-cnames .is-fresh'));
        if (await nm()) se.push(`Undo left ${JSON.stringify(await nm())}`);
        await sq.click('#redo');
        await swait(() => document.querySelector('#view .adm-cnames .is-fresh'));
        await sq.click(`${rowS} [data-nmv="off"]`);
        await swait(() => !document.querySelector('#view .adm-cnames .is-fresh'));
        if (await nm()) se.push(`the pressed one again left ${JSON.stringify(await nm())}`);
        // Accepted, then Often replaces it; the draft says it changed.
        await sq.click(`${rowS} [data-nmv="on"]`);
        await swait(() => document.querySelector('#view .adm-cnames .is-fresh'));
        await sq.click(`${rowS} [data-nmv="often"]`);
        await sq
          .waitForFunction(s => document.querySelector(`${s} [data-nmv="often"][aria-pressed="true"]`), rowS, {timeout: 90000})
          .catch(() => se.push('timed out: Often pressed'));
        x = await nm();
        if (JSON.stringify(x) !== JSON.stringify({[ids.x]: {[ids.a]: 'often'}})) se.push(`Often ${JSON.stringify(x)}`);
        if (!(await sq.evaluate(() => /name exception/.test(document.querySelector('#save').title)))) {
          if (!(await sq.evaluate(() => status0().parts.some(p => /fish curation/.test(p))))) se.push('the draft does not say it changed');
        }
        // The Tag… filter offers Shared names, and the families it shows carry a shared name.
        const tag = await sq.evaluate(() =>
          [...document.querySelectorAll('[data-tttag] option')].some(o => /Shared names/.test(o.textContent))
        );
        if (!tag) se.push('no Shared names in Tag…');
        // The other family: the first named as also carrying the name; a family no shared name reaches: no box.
        await sq.goto(base + 'admin.html?demo#fish/photos/tree/key/' + encodeURIComponent(ids.b));
        await swait(() => document.querySelector('#view .adm-cnames'));
        const also = await sq.evaluate(s => (document.querySelector(s + ' small') || {}).textContent || '', rowS);
        if (!also.includes('also ') || !also.includes(ids.an)) se.push(`the other family's line ${JSON.stringify(also)}`);
        if (ids.none) {
          await sq.goto(base + 'admin.html?demo#fish/photos/tree/key/' + encodeURIComponent(ids.none));
          await swait(() => document.querySelector('#view .adm-sname'));
          if (await sq.evaluate(() => !!document.querySelector('#view .adm-cnames'))) se.push(`a Names box on ${ids.none}`);
        }
        // Dark theme and no overflow at 1280 and 390, the box open.
        await sq.goto(base + 'admin.html?demo#fish/photos/tree/key/' + encodeURIComponent(ids.a));
        await swait(() => document.querySelector('#view .adm-cnames'));
        if (!(await sq.evaluate(() => document.querySelector('#view .adm-cnames').open))) await sq.click('#view .adm-cnames > summary');
        const dk = await darkCards(sq, '#view .adm-cnames .adm-cslot');
        if (dk) se.push(`dark theme: still light ${dk}`);
        for (const w of [1280, 390]) {
          await sq.setViewportSize({width: w, height: 900});
          const wide = await sq.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          if (wide > 0) se.push(`${w}px: ${wide}px too wide`);
        }
        await sq.setViewportSize({width: 1280, height: 900});
        // Publish: counted, and the published fish part carries the exception and no empty map.
        const sum = await sq.evaluate(() => pubSummary());
        if (!/^1 fish name exception$/m.test(sum)) se.push(`Publish summary ${JSON.stringify(sum)}`);
        await publishGo(sq);
        await sq
          .waitForFunction(() => /Published/.test((document.querySelector('.adm-toast') || {}).textContent || ''), null, {timeout: 15000})
          .catch(() => se.push('Publish: no "Published" toast'));
        const pub = await sq.evaluate(() => (SAVED.fish || {}).names);
        if (JSON.stringify(pub) !== JSON.stringify({[ids.x]: {[ids.a]: 'often'}})) se.push(`published ${JSON.stringify(pub)}`);
        if (se.length) fails.push(`Shared names: ${se.slice(0, 4).join(' | ')}`);
        await sc.close();
      }
      // Photos › Tree, a species' own common names (admin-content.js cnBox, cnBind; Pierre, 2026-11-21, Q444: "C'est un détail
      // d'implémentation. Si tu penses que c'est le mieux, oui."), in a context of its own, on a species that lists two names or
      // more. The box lists them (the IMR name marked); ✎ opens one box per name (3), Save is one draft step (curation.json fish cn:
      // {species id: [names]}), a refused Save (a name twice) changes nothing and marks the boxes, Undo and Redo, ↺ brings the built
      // list back; the game reads the draft's list (contentApply); a family has no box; Publish counts the list and the published
      // fish part carries it; dark theme; no overflow at 1280 and 390.
      {
        const sc = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
        await sc.route(
          u => !u.href.startsWith(base),
          r => r.abort()
        );
        const sq = await sc.newPage(),
          se = [];
        sq.on('pageerror', e => se.push(e.message));
        sq.on('dialog', d => d.accept());
        const swait = fn => sq.waitForFunction(fn, null, {timeout: 90000}).catch(() => se.push(`timed out: ${fn}`));
        await sq.goto(base + 'admin.html?demo#fish/photos/tree/key');
        await swait(() => typeof FISHC === 'object' && FISHC && FISHC.raw && document.querySelector('#view .adm-treep'));
        const ids = await sq.evaluate(() => {
          const F = FISHC.raw,
            s = F.species.find(
              x =>
                (x.cn || []).length >= 2 && Number.isInteger(x.cni) && x.circle && x.family && !F.families.find(f => f.id === x.family).wink
            );
          return {id: s.id, fam: s.family, names: s.cn.map(n => n[0]), imr: s.cni};
        });
        const cn = () => sq.evaluate(() => (DRAFT.fish || {}).cn || null),
          box = '#view .adm-ccn',
          shown = () =>
            sq.evaluate(s => [...document.querySelectorAll(s + ' .adm-cslot > ul li')].map(x => x.firstChild.textContent.trim()), box);
        await sq.goto(base + 'admin.html?demo#fish/photos/tree/key/' + encodeURIComponent(ids.id));
        await swait(() => document.querySelector('#view .adm-ccn'));
        if (JSON.stringify(await shown()) !== JSON.stringify(ids.names)) se.push(`the names shown ${JSON.stringify(await shown())}`);
        const imr = await sq.evaluate(
          s => [...document.querySelectorAll(s + ' .adm-cslot > ul li')].findIndex(x => x.querySelector('.adm-imrt')),
          box
        );
        if (imr !== ids.imr) se.push(`the IMR mark on ${imr}, not ${ids.imr}`);
        // ✎: three boxes, the names in them; a name added, the main one changed: one draft step.
        await sq.click(`${box} [data-cna="edit"]`);
        await swait(() => document.querySelectorAll('#view .adm-ccn [data-cnin]').length === 3);
        const vals = await sq.evaluate(() => [...document.querySelectorAll('#view .adm-ccn [data-cnin]')].map(x => x.value));
        if (JSON.stringify(vals) !== JSON.stringify([...ids.names, ''].slice(0, 3))) se.push(`the boxes ${JSON.stringify(vals)}`);
        // a name twice: refused, the boxes marked, nothing in the draft
        await sq.fill(`${box} [data-cnin="2"]`, ids.names[0].toUpperCase());
        await sq.click(`${box} [data-cna="save"]`);
        await swait(() => document.querySelector('#view .adm-ccn [aria-invalid="true"]'));
        if (await cn()) se.push(`a refused Save wrote ${JSON.stringify(await cn())}`);
        // the main name emptied: refused too
        await sq.fill(`${box} [data-cnin="2"]`, '');
        await sq.fill(`${box} [data-cnin="0"]`, '');
        await sq.click(`${box} [data-cna="save"]`);
        await swait(() => document.querySelector('#view .adm-ccn [data-cnin="0"][aria-invalid="true"]'));
        if (await cn()) se.push(`an empty main name wrote ${JSON.stringify(await cn())}`);
        await sq.fill(`${box} [data-cnin="0"]`, 'A made-up main name');
        await sq.fill(`${box} [data-cnin="2"]`, ' A third name ');
        await sq.click(`${box} [data-cna="save"]`);
        await swait(() => document.querySelector('#view .adm-ccn .is-fresh'));
        const want = ['A made-up main name', ...ids.names.slice(1), 'A third name'].slice(0, 3);
        if (JSON.stringify(await cn()) !== JSON.stringify({[ids.id]: want})) se.push(`Save ${JSON.stringify(await cn())}`);
        if (JSON.stringify(await shown()) !== JSON.stringify(want)) se.push(`the names in force ${JSON.stringify(await shown())}`);
        // the game reads it (contentApply, as the app's treeBuild), and the first name an IMR player sees follows the IMR name
        const game = await sq.evaluate(id => {
          const s = contentApply(FISHS, FISHC.raw, DRAFT).species.find(x => x.id === id);
          return {names: s.cn.map(n => n[0]), cni: s.cni === undefined ? -1 : s.cni};
        }, ids.id);
        if (JSON.stringify(game.names) !== JSON.stringify(want)) se.push(`the game's names ${JSON.stringify(game)}`);
        if (!(await sq.evaluate(() => /common name list/.test(pubSummary())))) se.push('Publish does not count it');
        // Undo, Redo, then ↺ Restore: the built list again, the entry gone
        await sq.click('#undo');
        await swait(() => !document.querySelector('#view .adm-ccn .is-fresh'));
        if (await cn()) se.push(`Undo left ${JSON.stringify(await cn())}`);
        await sq.click('#redo');
        await swait(() => document.querySelector('#view .adm-ccn .is-fresh'));
        await sq.click(`${box} [data-cna="drop"]`);
        await swait(() => !document.querySelector('#view .adm-ccn .is-fresh'));
        if (await cn()) se.push(`Restore left ${JSON.stringify(await cn())}`);
        if (JSON.stringify(await shown()) !== JSON.stringify(ids.names)) se.push(`Restore shows ${JSON.stringify(await shown())}`);
        // a family has no such box
        await sq.goto(base + 'admin.html?demo#fish/photos/tree/key/' + encodeURIComponent(ids.fam));
        await swait(() => document.querySelector('#view .adm-sname'));
        if (await sq.evaluate(() => !!document.querySelector('#view .adm-ccn'))) se.push('a Common names box on a family');
        // dark theme and no overflow at 1280 and 390, the editor open
        await sq.goto(base + 'admin.html?demo#fish/photos/tree/key/' + encodeURIComponent(ids.id));
        await swait(() => document.querySelector('#view .adm-ccn'));
        await sq.click(`${box} [data-cna="edit"]`);
        await swait(() => document.querySelector('#view .adm-ccn [data-cnin]'));
        const dk = await darkCards(sq, '#view .adm-ccn .adm-cslot');
        if (dk) se.push(`dark theme: still light ${dk}`);
        for (const w of [1280, 390]) {
          await sq.setViewportSize({width: w, height: 900});
          const wide = await sq.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          if (wide > 0) se.push(`${w}px: ${wide}px too wide`);
        }
        await sq.setViewportSize({width: 1280, height: 900});
        // Publish: counted, and the published fish part carries the list and no empty map
        await sq.fill(`${box} [data-cnin="0"]`, 'A published main name');
        await sq.click(`${box} [data-cna="save"]`);
        await swait(() => document.querySelector('#view .adm-ccn .is-fresh'));
        const sum = await sq.evaluate(() => pubSummary());
        if (!/^1 fish common name list$/m.test(sum)) se.push(`Publish summary ${JSON.stringify(sum)}`);
        await publishGo(sq);
        await sq
          .waitForFunction(() => /Published/.test((document.querySelector('.adm-toast') || {}).textContent || ''), null, {timeout: 15000})
          .catch(() => se.push('Publish: no "Published" toast'));
        const pub = await sq.evaluate(() => (SAVED.fish || {}).cn);
        if (JSON.stringify(pub) !== JSON.stringify({[ids.id]: ['A published main name', ...ids.names.slice(1)]}))
          se.push(`published ${JSON.stringify(pub)}`);
        if (se.length) fails.push(`Species common names: ${se.slice(0, 4).join(' | ')}`);
        await sc.close();
      }
      // Photos › Tree, a family's circle and look-alike pairs (admin-content.js structBox, structBar; the structure editor,
      // step 4 of docs/reviews/2026-11-14-sheet-overlay-design.md v2; Pierre, 2026-11-15, Q359, Q363 h A, Q366): in a
      // context of its own, on a family with a look-alike line. The circle segments set the circle slot (one draft step,
      // Undo), ↺ Restore; Withdraw a pair (v null, was 1), ↺; Add a look-alike… asks for a source once, then saves with one
      // (v 1, was null, src); its words' line shows at once in the Sheet box; the Look-alikes filter's + Pair adds one
      // between two families chosen there, and its pair tag withdraws it again (his entry goes); the row and the Circle
      // filter follow the circle in force; a stale circle shows its three values, Keep mine takes the base now; Publish
      // confirms once, saying it changes every player's path and progress, counts circles and pairs, and publishes them;
      // dark theme; no overflow at 1280 and 390 with each box open and with a pair's tools in the bar.
      {
        const sc = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
        await sc.route(
          u => !u.href.startsWith(base),
          r => r.abort()
        );
        const sq = await sc.newPage(),
          se = [],
          dlg = [];
        sq.on('pageerror', e => se.push(e.message));
        sq.on('dialog', d => (dlg.push(d.message()), d.accept()));
        const swait = fn => sq.waitForFunction(fn, null, {timeout: 90000}).catch(() => se.push(`timed out: ${fn}`));
        await sq.goto(base + 'admin.html?demo#fish/photos/tree/key');
        await swait(() => typeof FISHC === 'object' && FISHC && FISHC.raw && document.querySelector('#view .adm-treep'));
        const ids = await sq.evaluate(() => {
          const F = FISHC.raw,
            T = treeSheets(F),
            fam = F.families.find(f => !f.wink && f.circle === 1 && (f.look || []).some(x => T.fam[x[0]] && !T.fam[x[0]].wink)),
            lk = fam.look.find(x => T.fam[x[0]] && !T.fam[x[0]].wink)[0],
            near = new Set([
              fam.id,
              ...F.families.filter(f => (f.look || []).some(x => x[0] === fam.id)).map(f => f.id),
              ...fam.look.map(x => x[0])
            ]),
            free = F.families.filter(f => !f.wink && !near.has(f.id)).map(f => f.id);
          return {fam: fam.id, lk, add: free[0], x: free[1], y: free[2]};
        });
        const FAM = ids.fam,
          key = (a, b) => (a < b ? a + '|' + b : b + '|' + a),
          cont = () => sq.evaluate(() => (DRAFT.fish || {}).content || {}),
          pair = async k => ((await cont()).pairs || {})[k] || null,
          circ = async () => (((await cont()).nodes || {})[FAM] || {}).circle || null,
          box = '#view .adm-cstruct[data-stid]';
        await sq.goto(base + 'admin.html?demo#fish/photos/tree/key/' + encodeURIComponent(FAM));
        await swait(() => document.querySelector('#view .adm-cstruct [data-stc]'));
        // each circle's number with the subject's own words under it (SUBJECTS admin circles), in full as its tooltip
        const segs = await sq.evaluate(
          b =>
            [...document.querySelectorAll(b + ' [data-stc]')].map(x => [
              x.dataset.stc,
              x.title,
              x.textContent,
              x.getAttribute('aria-pressed')
            ]),
          box
        );
        if (
          JSON.stringify(segs) !==
          JSON.stringify([
            ['1', '1 · IMR course', '1IMR course', 'true'],
            ['2', '2 · After the course', '2After the course', 'false'],
            ['3', '3 · Beyond the course', '3Beyond the course', 'false'],
            ['', 'None', 'None', 'false']
          ])
        )
          se.push(`the circle segments ${JSON.stringify(segs)}`);
        // Circle 2: one draft entry over the base, Undo and Redo, then ↺ Restore.
        await sq.click(`${box} [data-stc="2"]`);
        await swait(() => document.querySelector('#view [data-stcid].is-fresh'));
        let c = await circ();
        if (!c || c.v !== 2 || c.was !== 1 || !c.t) se.push(`circle ${JSON.stringify(c)}`);
        const rowTxt = () =>
          sq.evaluate(id => (document.querySelector(`#view .adm-tree [data-tt="${CSS.escape(id)}"]`) || {}).textContent || '', FAM);
        if (!/circle 2/.test(await rowTxt())) se.push(`the tree row ${JSON.stringify(await rowTxt())}`);
        await sq.evaluate(() => undo());
        if (await circ()) se.push('Undo left the circle');
        await sq.evaluate(() => redo());
        if (!(await circ())) se.push('Redo lost the circle');
        await swait(() => document.querySelector('#view [data-stcid] [data-sta="drop"]'));
        await sq.click('#view [data-stcid] [data-sta="drop"]');
        await swait(() => !document.querySelector('#view [data-stcid].is-fresh'));
        if (await circ()) se.push('Restore left the circle');
        // None: off the game; the Circle filter offers No circle.
        await sq.click(`${box} [data-stc=""]`);
        await swait(() => document.querySelector('#view [data-stcid].is-fresh'));
        if ((await circ()).v !== null) se.push('None');
        const tags = await sq.evaluate(() => [...document.querySelectorAll('#view [data-tttag] option')].map(o => o.value));
        if (!tags.includes('cnone')) se.push(`no No circle tag ${JSON.stringify(tags)}`);
        // Withdraw the pair: v null, was 1; the row says so; ↺ brings it back.
        const K = key(FAM, ids.lk),
          prow = k => `${box} [data-stp="${k}"]`;
        await sq.click(`${prow(K)} [data-sta="withdraw"]`);
        await swait(() => document.querySelector('#view .adm-cstruct .is-fresh.is-out'));
        let x = await pair(K);
        if (!x || x.v !== null || x.was !== 1) se.push(`withdraw ${JSON.stringify(x)}`);
        // its words are no longer in force: the Sheet box lists them as never applied, kept
        if (await sq.evaluate(s => !!document.querySelector(s), `#view .adm-csheet [data-cs="look/${ids.lk}"]:not(.is-orphan)`))
          se.push('a withdrawn pair keeps its line');
        await sq.click(`${prow(K)} [data-sta="drop"]`);
        await swait(() => !document.querySelector('#view .adm-cstruct .is-out'));
        if (await pair(K)) se.push('↺ left the withdrawal');
        // Add a look-alike: the source asked once, then saved with one; its line shows in the Sheet box at once.
        await sq.selectOption(`${box} [data-stadd]`, ids.add);
        await swait(() => document.querySelector('#view [data-stbox]'));
        await sq.click('#view [data-stbox] [data-sta="save"]');
        await swait(() => document.querySelector('#view [data-stbox] .adm-cssrcs.need'));
        const ask = await sq.evaluate(() => document.querySelector('#view [data-stbox] [data-sta="save"]').textContent);
        if (ask !== 'Save without source' || (await pair(key(FAM, ids.add)))) se.push(`source asked ${ask}`);
        await sq.fill('#view [data-stbox] [data-sts]', 'A made-up guide');
        await sq.fill('#view [data-stbox] [data-stu]', 'https://example.org/pairs');
        await sq.click('#view [data-stbox] [data-sta="save"]');
        await swait(() => !document.querySelector('#view [data-stbox]'));
        x = await pair(key(FAM, ids.add));
        if (!x || x.v !== 1 || x.was !== null || JSON.stringify(x.src) !== '{"t":"A made-up guide","u":"https://example.org/pairs"}')
          se.push(`add ${JSON.stringify(x)}`);
        if (!(await sq.evaluate(s => !!document.querySelector(s), `#view .adm-csheet [data-cs="look/${ids.add}"]`)))
          se.push("the added pair's line in the Sheet box");
        // The Look-alikes filter: Any look-alike, + Pair between two families chosen there, saved without a source.
        await sq.selectOption('#view [data-tttag]', 'look');
        await swait(() => document.querySelector('#view [data-stnew]'));
        await sq.click('#view [data-stnew]');
        await swait(() => document.querySelector('#view [data-stbox] [data-st-a]'));
        await sq.selectOption('#view [data-stbox] [data-st-a]', ids.x);
        await swait(() => document.querySelector('#view [data-stbox] [data-st-b]'));
        await sq.selectOption('#view [data-stbox] [data-st-b]', ids.y);
        // no overflow with the filter's box open, at 1280 and 390, nor with a pair's tools in the bar (below)
        const wideAt = async what => {
          for (const w of [1280, 390]) {
            await sq.setViewportSize({width: w, height: 900});
            const wide = await sq.evaluate(() => document.documentElement.scrollWidth - innerWidth);
            if (wide > 0) se.push(`${w}px, ${what}: ${wide}px too wide`);
          }
          await sq.setViewportSize({width: 1280, height: 900});
        };
        await wideAt('the + Pair box');
        await sq.click('#view [data-stbox] [data-sta="save"]');
        await swait(() => document.querySelector('#view [data-stbox] .adm-cssrcs.need'));
        await sq.click('#view [data-stbox] [data-sta="save"]');
        await swait(() => !document.querySelector('#view [data-stbox]'));
        const KXY = key(ids.x, ids.y);
        x = await pair(KXY);
        if (!x || x.v !== 1 || x.was !== null || x.src) se.push(`+ Pair ${JSON.stringify(x)}`);
        // Its own tag says it was added, and its tools there take it out again (his entry goes).
        await sq.selectOption('#view [data-tttag]', 'look:' + KXY);
        const bar = `#view .adm-stbar[data-stp="${KXY}"]`,
          hasSel = (sel, want) =>
            sq
              .waitForFunction(([s, w]) => !!document.querySelector(s) === w, [sel, want], {timeout: 90000})
              .catch(() => se.push(`timed out: ${sel}`));
        await hasSel(`${bar} [data-sta="drop"]`, true);
        const lab = await sq.evaluate(k => document.querySelector(`#view [data-tttag] option[value="look:${k}"]`).textContent, KXY);
        if (!/\(added\)/.test(lab)) se.push(`the pair tag ${JSON.stringify(lab)}`);
        await wideAt("a pair's tools in the bar");
        await sq.click(`${bar} [data-sta="drop"]`);
        await hasSel(bar, false);
        if (await pair(KXY)) se.push('the filter left the pair');
        await sq.evaluate(() => {
          store.set(subjK('reefid-admin-tree-tag'), '');
          render();
        });
        // Dark theme; no overflow with the page's add box open.
        const dk = await darkCards(sq, '#view .adm-cstruct .adm-cslot');
        if (dk) se.push(`dark theme: still light ${dk}`);
        await sq.selectOption(`${box} [data-stadd]`, ids.x);
        await swait(() => document.querySelector('#view [data-stbox]'));
        await wideAt("the page's add box");
        await sq.click('#view [data-stbox] [data-sta="cancel"]');
        // A stale circle (the base changed since his edit): its three values, Keep mine takes the base now; no overflow.
        await sq.evaluate(id => {
          DRAFT.fish = {...DRAFT.fish, content: contentSet(DRAFT.fish.content, id, 'circle', null, 3, null, 7)};
          saveDraft();
          render();
        }, FAM);
        await swait(() => document.querySelector('#view [data-stcid].is-stale .adm-cs3'));
        await wideAt('a stale circle');
        await sq.click('#view [data-stcid] [data-sta="keep"]');
        await swait(() => document.querySelector('#view [data-stcid].is-fresh'));
        c = await circ();
        if (!c || c.v !== null || c.was !== 1 || c.t === 7) se.push(`Keep mine ${JSON.stringify(c)}`);
        // Photos › Look-alikes lists the pairs in force (admin-content.js montPairs): the added pair has a row marked
        // "(added)" (its family in no circle here: the circles take no pair out, as the Tree's filter), its photo pick
        // stored under its pair key as a base pair's; a base pair withdrawn loses its row and keeps its pick in fish mont,
        // back with the Undo, and withdrawn again its pick is published; dark theme; no overflow at 1280 and 390.
        const KA = key(FAM, ids.add),
          mrow = k => `#view .adm-fishmont .adm-mrow:has([data-k="${k}"])`,
          mont = k => sq.evaluate(k => ((DRAFT.fish || {}).mont || {})[k] || null, k),
          rowsOf = () =>
            sq.evaluate(() =>
              [...document.querySelectorAll('#view .adm-fishmont .adm-mrow')].map(r => r.querySelector('.adm-mhead b').textContent)
            ),
          pickIn = async (k, side) => {
            const s = `${mrow(k)} .adm-mth[data-side="${side}"]:not(.on)`,
              f = await sq.evaluate(s => (document.querySelector(s) || {dataset: {}}).dataset.f || null, s);
            if (!f) {
              se.push(`Look-alikes: no photo to pick in ${k}`);
              return null;
            }
            await sq.click(`${mrow(k)} .adm-mth[data-side="${side}"][data-f="${f}"]`);
            return f;
          };
        await sq.evaluate(() => (location.hash = '#fish/photos/look-alikes'));
        await swait(() => document.querySelector('#view .adm-fishmont .adm-mrow'));
        const n0 = await sq.evaluate(() => treePairs(FISHC.units).length);
        let mr = await rowsOf();
        const head = await sq.evaluate(s => (document.querySelector(s + ' .adm-mhead b') || {}).textContent || '', mrow(KA));
        if (mr.length !== n0 + 1 || !/ \(added\)$/.test(head) || mr.filter(t => /\(added\)/.test(t)).length !== 1)
          se.push(`Look-alikes rows ${JSON.stringify({n0, n: mr.length, head})}`);
        // Species pairs (REE-46), read only under the families': every pair fish.json declares, with the sources that state it,
        // every cue sourced, the players' confusion line (read behind the page) and the photo strips, which enlarge.
        await swait(() =>
          /^Players’ confusion: (mixed|never|needs)/.test((document.querySelector('#view .adm-spair .adm-spconf') || {}).textContent || '')
        );
        const spp = await sq.evaluate(() => ({
          n: document.querySelectorAll('#view .adm-spairs .adm-spair').length,
          want: speciesPairs(FISHC.raw).length,
          says: [...document.querySelectorAll('#view .adm-spair .adm-says')].every(e => e.querySelector('a')),
          unsourced: document.querySelectorAll('#view .adm-spair .adm-marks .warnc').length,
          marks: document.querySelectorAll('#view .adm-spair .adm-marks li').length,
          thumbs: document.querySelectorAll('#view .adm-spair [data-spz]').length,
          rows: document.querySelectorAll('#view .adm-fishmont .adm-spair').length
        }));
        if (!spp.want || spp.n !== spp.want || !spp.says || spp.unsourced || !spp.marks || spp.rows)
          se.push(`Species pairs ${JSON.stringify(spp)}`);
        if (spp.thumbs) {
          await sq.click('#view .adm-spair [data-spz]');
          if (!(await sq.$('#lightbox:not([hidden]) .lb-cap'))) se.push('Species pairs: a photo does not enlarge');
          await sq.evaluate(() => document.querySelector('#lightbox [data-x]') && document.querySelector('#lightbox [data-x]').click());
        }
        const fa = await pickIn(KA, 'a');
        x = await mont(KA);
        if (fa && (!x || x.a !== fa || KA !== (await sq.evaluate(([a, b]) => contentPairKey(b, a), [FAM, ids.add]))))
          se.push(`Look-alikes: the added pair's pick ${JSON.stringify(x)}`);
        // a base pair's pick, then the pair withdrawn (one draft step, as the Tree's Withdraw writes it)
        const fb = await pickIn(K, 'b');
        await sq.evaluate(k => {
          DRAFT.fish = {...DRAFT.fish, content: contentPairSet(DRAFT.fish.content, k, null, 1, null, Date.now())};
          saveDraft();
          render();
        }, K);
        await hasSel(mrow(K), false);
        mr = await rowsOf();
        if (mr.length !== n0 || (await sq.$(mrow(K)))) se.push(`Look-alikes: the withdrawn pair's row ${mr.length}`);
        if (fb && ((await mont(K)) || {}).b !== fb) se.push(`Look-alikes: the withdrawn pair's pick ${JSON.stringify(await mont(K))}`);
        await sq.evaluate(() => undo());
        await hasSel(mrow(K), true);
        const back = await sq.evaluate(
          s => (document.querySelector(s + ' .adm-mth[data-side="b"].on') || {dataset: {}}).dataset.f,
          mrow(K)
        );
        if (fb && back !== fb) se.push(`Look-alikes: Undo brought back ${back}, not ${fb}`);
        const mdk = await darkCards(sq, '#view .adm-fishmont .adm-mrow');
        if (mdk) se.push(`Look-alikes, dark theme: still light ${mdk}`);
        await wideAt('the Look-alikes page with an added pair');
        await sq.evaluate(() => redo());
        await hasSel(mrow(K), false);
        // Publish: one confirmation saying it changes every player's path and progress; circles and pairs counted; published.
        const sum = await sq.evaluate(() => pubSummary());
        if (!/^1 fish circle edit$/m.test(sum) || !/^2 fish look-alike pair edits$/m.test(sum))
          se.push(`Publish summary ${JSON.stringify(sum)}`);
        await publishGo(sq, dlg);
        await sq
          .waitForFunction(() => /Published/.test((document.querySelector('.adm-toast') || {}).textContent || ''), null, {timeout: 15000})
          .catch(() => se.push('Publish: no "Published" toast'));
        const pub = await sq.evaluate(() => (SAVED.fish || {}).content);
        if (
          !pub ||
          JSON.stringify(Object.keys(pub)) !== '["nodes","pairs"]' ||
          JSON.stringify(Object.keys(pub.nodes)) !== JSON.stringify([FAM]) ||
          JSON.stringify(Object.keys(pub.nodes[FAM])) !== '["circle"]' ||
          pub.nodes[FAM].circle.v !== null ||
          pub.nodes[FAM].circle.was !== 1 ||
          JSON.stringify(Object.keys(pub.pairs)) !== JSON.stringify([KA, K].sort())
        )
          se.push(`published ${JSON.stringify(pub)}`);
        // the picks published, the withdrawn pair's kept
        const pm = await sq.evaluate(() => (SAVED.fish || {}).mont || {});
        if ((fa && (pm[KA] || {}).a !== fa) || (fb && (pm[K] || {}).b !== fb)) se.push(`published picks ${JSON.stringify(pm)}`);
        if (dlg.length !== 1 || !/every player's path and progress/.test(dlg[0])) se.push(`Publish's confirm ${JSON.stringify(dlg)}`);
        if (se.length) fails.push(`Structure: ${se.slice(0, 4).join(' | ')}`);
        await sc.close();
      }
      // Photos › Tree on the corals' side (design note v2, step 8; admin-coraltree.js, the same admin-content.js editors): a
      // genus page has a Structure box with its look-alikes and no circle, and a Sheet box with the corals' slots. A starred
      // genus's only surveyed look-alike cannot be withdrawn (the ★ rule, L5: Withdraw off, titled "★ rule"); a held
      // withdrawal reaching the draft (a merge) is counted to check in the bar. On Acropora: Withdraw a pair (its line
      // leaves the Sheet), ↺; add a look-alike (the source asked once); ✎ its plain words; Publish confirms once and counts
      // the coral sheet and pair edits, published at the curation's top; dark theme; no overflow at 1280 and 390.
      {
        const sc = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
        await sc.route(
          u => !u.href.startsWith(base),
          r => r.abort()
        );
        const sq = await sc.newPage(),
          se = [],
          dlg = [];
        sq.on('pageerror', e => se.push(e.message));
        sq.on('dialog', d => (dlg.push(d.message()), d.accept()));
        const swait = fn => sq.waitForFunction(fn, null, {timeout: 90000}).catch(() => se.push(`timed out: ${fn}`));
        const cont = () => sq.evaluate(() => DRAFT.content || {}),
          pair = async k => ((await cont()).pairs || {})[k] || null,
          box = '#view .adm-cstruct[data-stid]',
          prow = k => `${box} [data-stp="${k}"]`,
          has = s => sq.evaluate(s => !!document.querySelector(s), s),
          wideAt = async what => {
            for (const w of [1280, 390]) {
              await sq.setViewportSize({width: w, height: 900});
              const wide = await sq.evaluate(() => document.documentElement.scrollWidth - innerWidth);
              if (wide > 0) se.push(`${w}px, ${what}: ${wide}px too wide`);
            }
            await sq.setViewportSize({width: 1280, height: 900});
          };
        await sq.goto(base + 'admin.html?demo#coral/photos/tree/key/Halomitra');
        await swait(() => document.querySelector('#view .adm-cstruct[data-stid="Halomitra"] [data-stp]'));
        if (await has('#view .adm-cstruct [data-stc]')) se.push('a circle on a coral genus');
        const held = await sq.evaluate(
          s => (b => (b ? [b.disabled, b.title] : null))(document.querySelector(s + ' [data-sta="withdraw"]')),
          prow('Halomitra|Herpolitha')
        );
        if (!held || !held[0] || held[1] !== '★ rule') se.push(`Halomitra's Withdraw ${JSON.stringify(held)}`);
        // a held withdrawal from a merge: listed with its why, counted to check, then removed (his entry goes)
        await sq.evaluate(() => {
          DRAFT.content = contentPairSet(DRAFT.content || {}, 'Halomitra|Herpolitha', null, 1, null, 3);
          saveDraft();
          render();
        });
        await swait(() => document.querySelector('#view .adm-csw'));
        const hw = await sq.evaluate(
          s =>
            ((document.querySelector(s) || {}).textContent || '') +
            ' / ' +
            ((document.querySelector('#view .adm-csw') || {}).textContent || ''),
          prow('Halomitra|Herpolitha')
        );
        if (!/★ rule/.test(hw) || !/1 sheet edit to check/.test(hw)) se.push(`held ${JSON.stringify(hw)}`);
        await sq.click(`${prow('Halomitra|Herpolitha')} [data-sta="drop"]`);
        await swait(() => !document.querySelector('#view .adm-csw'));
        if (await pair('Halomitra|Herpolitha')) se.push('Remove left the held entry');
        // Acropora: Withdraw Montipora, its line leaves the Sheet; ↺ brings it back.
        await sq.goto(base + 'admin.html?demo#coral/photos/tree/key/Acropora');
        await swait(
          () => document.querySelector('#view .adm-cstruct[data-stid="Acropora"]') && document.querySelector('#view .adm-csheet')
        );
        const K = 'Acropora|Montipora';
        await sq.click(`${prow(K)} [data-sta="withdraw"]`);
        await swait(() => document.querySelector('#view .adm-cstruct .is-fresh.is-out'));
        let x = await pair(K);
        if (!x || x.v !== null || x.was !== 1) se.push(`withdraw ${JSON.stringify(x)}`);
        if (await has('#view .adm-csheet [data-cs="lsrc/Montipora"]:not(.is-orphan)')) se.push('a withdrawn pair keeps its line');
        await sq.click(`${prow(K)} [data-sta="drop"]`);
        await swait(() => !document.querySelector('#view .adm-cstruct .is-out'));
        if (await pair(K)) se.push('↺ left the withdrawal');
        // Add a look-alike: the box names the genus; the source asked once, then saved without one; its line in the Sheet.
        await sq.selectOption(`${box} [data-stadd]`, 'Porites');
        await swait(() => document.querySelector('#view [data-stbox]'));
        await wideAt("the page's add box");
        await sq.click('#view [data-stbox] [data-sta="save"]');
        await swait(() => document.querySelector('#view [data-stbox] .adm-cssrcs.need'));
        await sq.click('#view [data-stbox] [data-sta="save"]');
        await swait(() => !document.querySelector('#view [data-stbox]'));
        x = await pair('Acropora|Porites');
        if (!x || x.v !== 1 || x.was !== null || x.src) se.push(`add ${JSON.stringify(x)}`);
        if (!(await has('#view .adm-csheet [data-cs="lsrc/Porites"]'))) se.push("the added pair's line in the Sheet box");
        // Photos › Look-alikes reads the pairs in force (admin-content.js montPairs): the added pair has its row, marked
        // "(added)" and saying the public list lacks it (no IMR lecture or Coral Finder source); a base pair withdrawn
        // loses its row, back with the Undo; no overflow at 1280 and 390.
        const mrows = () =>
            sq.evaluate(() =>
              [...document.querySelectorAll('#view .adm-mont .adm-mrow')].map(r => r.querySelector('.adm-mhead').textContent)
            ),
          gh = await sq.evaluate(() => location.hash),
          n0 = await sq.evaluate(() => classicPairs().length);
        await sq.evaluate(() => (location.hash = '#coral/photos/look-alikes'));
        await swait(() => document.querySelector('#view .adm-mont .adm-mrow'));
        let mr = await mrows();
        const ad = mr.filter(t => /Acropora \/ Porites \(added\)/.test(t));
        if (
          mr.length !== n0 + 1 ||
          ad.length !== 1 ||
          !/not on the public Look-alikes page/.test(ad[0]) ||
          mr.filter(t => /\(added\)/.test(t)).length !== 1
        )
          se.push(`Look-alikes rows ${JSON.stringify({n0, n: mr.length, ad})}`);
        // a classic pair of the base (the Coral Finder's, p. 8), not the Montipora one whose source is a shared box
        await sq.evaluate(() => {
          DRAFT.content = contentPairSet(DRAFT.content || {}, 'Acropora|Anacropora', null, 1, null, Date.now());
          saveDraft();
          render();
        });
        await swait(() => !/Acropora \/ Anacropora/.test(document.querySelector('#view .adm-mont').textContent));
        mr = await mrows();
        if (mr.length !== n0) se.push(`Look-alikes: the withdrawn pair's row ${mr.length} of ${n0}`);
        await sq.evaluate(() => undo());
        await swait(() => /Acropora \/ Anacropora/.test(document.querySelector('#view .adm-mont').textContent));
        await wideAt('the coral Look-alikes page with an added pair');
        await sq.evaluate(h => (location.hash = h), gh);
        await swait(
          () => document.querySelector('#view .adm-cstruct[data-stid="Acropora"]') && document.querySelector('#view .adm-csheet')
        );
        // The Look-alikes filter offers the pair he added (admin-coraltree.js ctFilters rows; Codex review #988): chosen,
        // its tools are in the bar (structBar), then the tag is put back.
        const opt = await sq.evaluate(
          () => (document.querySelector('#view [data-tttag] option[value="look:Acropora|Porites"]') || {}).textContent || ''
        );
        if (!/^Acropora · Porites \(added\) · 2 genera$/.test(opt)) se.push(`the Tree filter's added pair ${JSON.stringify(opt)}`);
        else {
          await sq.selectOption('#view [data-tttag]', 'look:Acropora|Porites');
          await swait(() => document.querySelector('#view .adm-filter [data-stp="Acropora|Porites"]'));
          await sq.selectOption('#view [data-tttag]', '');
          await swait(() => !document.querySelector('#view .adm-filter [data-stp]'));
        }
        // The Sheet: the corals' slots; ✎ the plain words, Save: one entry, the original in was.
        if (!(await sq.evaluate(() => document.querySelector('#view .adm-csheet').open))) await sq.click('#view .adm-csheet > summary');
        const slots = await sq.evaluate(() => [...document.querySelectorAll('#view .adm-csheet [data-cs]')].map(x => x.dataset.cs));
        // ap/<genus>: the tell-apart lines, as the fish's Tell apart (REE-61), one per line the base holds
        ['plain', 'qt', 'mn', 'imr', 'sum', 'crit', 'lsrc/Montipora', 'ap/Montipora'].forEach(
          k => slots.includes(k) || se.push('no slot ' + k)
        );
        await sq.click('#view .adm-csheet [data-cs="plain"] [data-csa="edit"]');
        await swait(() => document.querySelector('#view .adm-csheet [data-cs="plain"] textarea'));
        await sq.fill('#view .adm-csheet [data-cs="plain"] textarea', 'Made-up plain words.');
        await sq.click('#view .adm-csheet [data-cs="plain"] [data-csa="save"]');
        await swait(() => document.querySelector('#view .adm-csheet [data-cs="plain"].is-fresh'));
        const pe = await sq.evaluate(() => [((DRAFT.content || {}).nodes || {}).Acropora, DATA.gen.Acropora.plain]);
        if (!pe[0] || !pe[0].plain || pe[0].plain.v !== 'Made-up plain words.' || pe[0].plain.was !== pe[1])
          se.push(`plain ${JSON.stringify(pe[0])}`);
        await wideAt('the coral Sheet and Structure');
        const dk = await darkCards(sq, '#view .adm-cstruct .adm-cslot, #view .adm-csheet .adm-cslot');
        if (dk) se.push(`dark theme: still light ${dk}`);
        // Publish: one confirmation; the coral sheet and pair edits counted; published at the curation's top.
        const sum = await sq.evaluate(() => pubSummary());
        if (!/^1 coral genus sheet edit$/m.test(sum) || !/^1 coral look-alike pair edit$/m.test(sum))
          se.push(`Publish summary ${JSON.stringify(sum)}`);
        await publishGo(sq, dlg);
        await sq
          .waitForFunction(() => /Published/.test((document.querySelector('.adm-toast') || {}).textContent || ''), null, {timeout: 15000})
          .catch(() => se.push('Publish: no "Published" toast'));
        const pub = await sq.evaluate(() => SAVED.content);
        if (
          !pub ||
          JSON.stringify(Object.keys(pub)) !== '["nodes","pairs"]' ||
          JSON.stringify(Object.keys(pub.nodes)) !== '["Acropora"]' ||
          JSON.stringify(Object.keys(pub.pairs)) !== '["Acropora|Porites"]'
        )
          se.push(`published ${JSON.stringify(pub)}`);
        if (dlg.length !== 1 || !/every player's path and progress/.test(dlg[0])) se.push(`Publish's confirm ${JSON.stringify(dlg)}`);
        if (se.length) fails.push(`Coral Tree editors: ${se.slice(0, 4).join(' | ')}`);
        await sc.close();
      }
      // Photo review › Growth form (Pierre, 2026-11-03: he checks forms by hand to see whether the automatic detection is
      // good): the agreement line at the top; a click that keeps the dashed guess raises agreement, one that picks another
      // form lowers it, live; Guesses first puts the photos still on a guess first in each row, the unsure ones first.
      await go('photos/review/growth-form');
      const fag = () =>
        p.evaluate(() => {
          const d = document.getElementById('fagree');
          if (!d) return null;
          return {
            txt: d.querySelector('summary').innerText,
            set: +d.dataset.set,
            both: +d.dataset.both,
            ok: +d.dataset.ok,
            un: +d.dataset.un
          };
        });
      const a0 = await fag();
      if (
        !a0 ||
        !/^Your own forms: \d+ set by hand( \(\d+ written by the auto-sort, not counted\))? · agreement with the automatic guess: (\d+%|–) \((95%: \d+–\d+%, )?of \d+ where both exist\) · (too few to read|clearly (under|at or over) \d+%) · unsure guesses: \d+$/.test(
          a0.txt
        )
      )
        fails.push(`${w}px Growth form: agreement line ${JSON.stringify(a0)}`);
      const rate = a => (a.both ? a.ok / a.both : 0);
      // Two tiles still on a guess: the first is confirmed (its dashed form clicked), the second given another form.
      const gt = await p.evaluate(() =>
        [...document.querySelectorAll('.adm-qt')]
          .filter(t => t.querySelector('.adm-fseg.auto [data-fm][aria-pressed="true"]:not([data-fm="x"])'))
          .slice(0, 2)
          .map(t => t.dataset.f)
      );
      if (a0 && gt.length === 2) {
        const sel = f => `.adm-qt[data-f="${f}"]`;
        await p.click(`${sel(gt[0])} .adm-fseg [data-fm][aria-pressed="true"]`);
        const a1 = await fag();
        if (a1.set !== a0.set + 1 || a1.both !== a0.both + 1 || a1.ok !== a0.ok + 1 || !(rate(a1) > rate(a0) || rate(a0) === 1))
          fails.push(`${w}px Growth form: confirming a guess did not raise agreement ${JSON.stringify([a0, a1])}`);
        await p.click(`${sel(gt[1])} .adm-fseg [data-fm]:not([aria-pressed="true"]):not([data-fm="x"])`);
        const a2 = await fag();
        if (a2.both !== a1.both + 1 || a2.ok !== a1.ok || !(rate(a2) < rate(a1)))
          fails.push(`${w}px Growth form: changing a guess did not lower agreement ${JSON.stringify([a1, a2])}`);
        if (!(await p.evaluate(() => document.querySelectorAll('#fagree .adm-fag-t td.ko').length)))
          fails.push(`${w}px Growth form: the guess → yours table shows no disagreement after a change`);
        await p.evaluate(() => {
          undo();
          undo();
        });
        await settle();
        const a3 = await fag();
        if (a3.ok !== a0.ok || a3.both !== a0.both)
          fails.push(`${w}px Growth form: Undo did not bring agreement back ${JSON.stringify([a0, a3])}`);
      } else fails.push(`${w}px Growth form: fewer than 2 photos on a guess`);
      await p.check('#fgfirst');
      await settle();
      const gord = await p.evaluate(() =>
        [...document.querySelectorAll('.adm-qgrid')].map(g =>
          [...g.querySelectorAll('.adm-fseg')].map(s => (!s.classList.contains('auto') ? 2 : s.classList.contains('unsure') ? 0 : 1))
        )
      );
      const badRow = gord.findIndex(R => R.some((r, i) => i && r < R[i - 1]));
      if (badRow >= 0) fails.push(`${w}px Growth form › Guesses first: row ${badRow} not guesses first, unsure first`);
      if (!gord.some(R => R.length && R[0] < 2 && R.includes(2)))
        fails.push(`${w}px Growth form › Guesses first: no row with guesses before your forms`);
      await p.uncheck('#fgfirst');
      await settle();

      // Game genera first (Pierre, 2026-11-03; core.js gameOf): Game coverage lists every genus a game asks, Millepora and
      // the bonus genera included; in Candidates no Key-only genus comes before a game genus of the same source, none
      // is proposed for Corallites, and a Key-only genus is full at CAP.sheet colonies.
      await go('inbox/coverage/games');
      const gq = await p.evaluate(() => {
        const rows = [...document.querySelectorAll('.cov-t tbody tr')].map(tr => tr.dataset.g),
          game = gameOf(DATA),
          fo = Object.keys(DATA.x.gen).filter(n => !isGame(n)),
          order = {};
        ['dauin', 'ph', 'all'].forEach(s => {
          const Q = candQueue(s);
          order[s] = [Q.findIndex(x => !isGame(x.n)), Q.map(x => isGame(x.n)).lastIndexOf(true), Q.length];
        });
        return {
          rows: rows.slice().sort().join() === game.slice().sort().join(),
          mill: rows.includes('Millepora') && BONUS.every(n => rows.includes(n)),
          fo: fo.length,
          order,
          macro: candQueue('all').filter(x => !isGame(x.n) && cellView(x.n, x.p) === 'macro' && lv(x.n) !== 2).length,
          cap: fo.every(n => capOf(n) === CAP.sheet) && game.every(n => capOf(n) === CELL_MAX)
        };
      });
      if (!gq.rows || !gq.mill) fails.push(`${w}px Game coverage: rows are not the game genera (Millepora and bonus: ${gq.mill})`);
      if (!gq.fo) fails.push(`${w}px Game genera: no Key-only genus in the data`);
      Object.entries(gq.order).forEach(([s, [first, lastGame, n]]) => {
        if (first >= 0 && first < lastGame)
          fails.push(`${w}px Candidates ${s}: a Key-only genus at ${first}, before a game genus at ${lastGame} (${n})`);
      });
      if (gq.macro) fails.push(`${w}px Candidates: ${gq.macro} Corallites candidates for Key-only genera`);
      if (!gq.cap) fails.push(`${w}px Cap: not CELL_MAX for the game genera and CAP.sheet for the Key-only ones`);
      // Where to look: a banner above the Games grid (its first cells), open in full on its old address.
      const lk = await p.evaluate(() => ({
        links: document.querySelectorAll('#cov-look .cov-lk').length,
        grid: !!document.querySelector('.cov-t')
      }));
      if (!lk.links || !lk.grid) fails.push(`${w}px Coverage › Games: Where to look banner ${JSON.stringify(lk)}`);
      await go('inbox/coverage/games?look=all');
      if (!(await p.evaluate(() => (NEEDS || []).length && NEEDS.every(r => isGame(r.n)))))
        fails.push(`${w}px Where to look: empty, or a row for a genus no game asks`);
      if (!(await p.evaluate(() => !!document.querySelector('#cov-look.open .adm-needs') && !!document.querySelector('.cov-t'))))
        fails.push(`${w}px Where to look: not open above the Games grid`);
      // Candidates: Skip sets the photo aside, Reject marks it reviewed (a draft change), then Publish (in memory).
      await go('photos/candidates');
      if (await p.$('[data-skip]')) {
        await p.click('[data-skip]');
        await settle();
        const rf = await p.$eval('.adm-sw[data-f]', e => e.dataset.f);
        await p.click('[data-rej]');
        await settle();
        if (!(await p.evaluate(f => (DRAFT.seen || {})['cand:' + f], rf)))
          fails.push(`${w}px Candidates: Reject left no mark in the draft`);
      } else fails.push(`${w}px Candidates: no candidate to try Skip and Reject on`);
      // Cap per genus x view: candidates of full cells are left out of the queue; adding one asks which colony it replaces,
      // that colony's photos become sheet only, the candidate is added, and one Undo takes both back.
      const cap = await p.evaluate(() => {
        // The real data has full cells at 10 colonies (the cap was 10 first): lowered here so the test has some.
        CELL_MAX = 10;
        render();
        const cur = document.querySelector('.adm-sw[data-f]'),
          Q = candQueue(CSRC),
          x = candQueue('all').find(y => y.full && isGame(y.n));
        if (!x) return {none: true};
        const shownFull = cur && (Q.find(y => y.p.f === cur.dataset.f) || {}).full,
          // Pierre's own candidates are outside the room (ownBonus): never full, even in a full cell.
          mine = candQueue('all').filter(y => y.p.own && gameable(y.p) && VIEWS.some(v => v[0] === cellView(y.n, y.p))),
          ownFull = mine.filter(y => y.full).length,
          // The full cell's candidate x, made his for a moment (the auto-sort now takes his sure ones whatever the cap,
          // so the real data need hold none waiting there): it is no longer full, then restored.
          ownInFull = (was => {
            x.p.own = true;
            const r = candQueue('all').find(y => y.p.f === x.p.f);
            if (was === undefined) delete x.p.own;
            else x.p.own = was;
            return r && cellFull(r.n, cellView(r.n, r.p), r.p.o) && !r.full ? 1 : 0;
          })(x.p.own);
        CREPL = {n: x.n, f: x.p.f, w: cellView(x.n, x.p)};
        render();
        return {
          shownFull,
          ownFull,
          ownInFull,
          n: x.n,
          f: x.p.f,
          w: CREPL.w,
          tiles: document.querySelectorAll('[data-repl]').length,
          refs: Object.values(DRAFT.use || {}).filter(v => v === 'ref').length,
          // Suggested colony first (unless every colony is one to keep), kept colonies last.
          order: [...document.querySelectorAll('[data-repl]')]
            .map(b => (b.classList.contains('sug') ? 's' : /keep \(/.test(b.textContent) ? 'k' : 'o'))
            .join(''),
          over: OVER.n,
          warn: /⚠/.test(document.querySelector('#modes [data-mode="inbox"]').textContent)
        };
      });
      if (cap.none) fails.push(`${w}px Cap: no candidate waits in a full cell (expected with the real data)`);
      else {
        if (cap.shownFull) fails.push(`${w}px Cap: the swiper shows a candidate of a full cell`);
        if (cap.ownFull) fails.push(`${w}px Cap: ${cap.ownFull} of Pierre's own candidates marked full (outside the room: never)`);
        if (!cap.ownInFull) fails.push(`${w}px Cap: a candidate of a full cell made Pierre's own is still marked full`);
        if (cap.tiles < 10) fails.push(`${w}px Cap: replace screen shows ${cap.tiles} colonies`);
        if (!/^(s[ok]*|k+)$/.test(cap.order) || /k.*o/.test(cap.order))
          fails.push(`${w}px Cap: suggested colony not first or kept ones not last (${cap.order})`);
        if (!!cap.over !== cap.warn) fails.push(`${w}px Cap: ${cap.over} cells over the cap, To do warning ${cap.warn}`);
        await p.click('[data-repl]');
        await settle();
        const after = await p.evaluate(
          c => ({added: (entry(c.n).add || {})[c.f], refs: Object.values(DRAFT.use || {}).filter(v => v === 'ref').length}),
          cap
        );
        if (after.added !== cap.w || after.refs <= cap.refs)
          fails.push(`${w}px Cap: replace did not add the photo and move a colony to sheet only`);
        await p.click('#undo');
        await settle();
        if (await p.evaluate(c => (entry(c.n).add || {})[c.f], cap)) fails.push(`${w}px Cap: Undo did not take the replacement back`);
      }
      // The judgments reach the candidates: view, dashed quality guess, swiper weight and line, reminder of the ones left.
      const jd = await p.evaluate(F => {
        const P = Object.values(DATA.cand).flat(),
          a = P.find(x => x.f === F[0]),
          b = P.find(x => x.f === F[1]);
        return {v: a.vg, q: AUTOQ[a.f], wa: jw(a), wb: jw(b), line: jLine(b), left: candQueue('all').filter(x => !x.p.j).length};
      }, CF);
      if (jd.v !== 'macro' || jd.q !== 3) fails.push(`${w}px Judged: view or quality guess not applied (${jd.v}, ${jd.q})`);
      if (!(jd.wb < jd.wa / 10)) fails.push(`${w}px Judged: a Poor near-duplicate is not pushed back (${jd.wa} vs ${jd.wb})`);
      if (!/near-duplicate/.test(jd.line) || !/Same colony/.test(jd.line)) fails.push(`${w}px Judged: swiper line ${jd.line}`);
      await go('photos/candidates');
      if (!jd.left || !/not judged yet/.test(await text())) fails.push(`${w}px Judged: no reminder of the candidates not judged`);
      // A suggested crop (data/suggest.json cand c) shows on the candidate and is saved with the add (Pierre, 2026-11-03).
      const sc = await p.evaluate(F => {
        const n = Object.keys(DATA.cand).find(g => DATA.cand[g].some(x => x.f === F[0])),
          q = DATA.cand[n].find(x => x.f === F[0]),
          had = (DRAFT.crop || {})[F[0]];
        q.j = {...q.j, c: [0.05, 0.04, 0.95, 0.97]};
        const shown = /object-view-box/.test(crSrc(q, 1));
        ACT.addc(n, F[0], null, 'macro');
        const saved = JSON.stringify((DRAFT.crop || {})[F[0]]);
        return {had: !!had, shown, saved};
      }, CF);
      if (!sc.had && (!sc.shown || sc.saved !== '[0.05,0.04,0.95,0.97]'))
        fails.push(`${w}px Suggested crop: not shown or not saved with the add (${JSON.stringify(sc)})`);
      await p.click('#undo');
      await settle();
      // The pre-sort sets a sure comparison image aside (Pierre, 2026-11-03; the auto-sort leaves those to him): out of
      // the queue, counted, back on Show. The count is the shown source's (renderCand nAside, over the builder's queue), and
      // CF[2] is whichever undecided candidate the real curation leaves (Dauin, Philippines…: Pierre's Publish of
      // 2026-11-08 moved it from Dauin to Philippines while the page showed Dauin), so the page is put on CF[2]'s own
      // source first, All when that is not a source of the swiper; the source shown before is restored after.
      const as = await p.evaluate(F => {
        const inQ = () => candQueue('all').some(x => x.p.f === F[2] && !x.aside),
          x = candQueue('all').find(y => y.p.f === F[2]),
          o = x && origin(x.p),
          prev = CSRC;
        CSRC = FB.srcs().some(([k]) => k === o) ? o : 'all';
        render();
        return {aside: !inQ(), note: !!document.querySelector('.adm-caside'), src: CSRC, prev};
      }, CF);
      if (!as.aside || !as.note) fails.push(`${w}px Pre-sort: the comparison image is not set aside (${JSON.stringify(as)})`);
      // The rule (same as tools/excluded.py set_aside): several corals are set aside too, unless unsure; a Poor photo is
      // not (rule P3).
      const rule = await p.evaluate(() =>
        [
          {g: 'exclude'},
          {g: 'cmp'},
          {k: 'dup', q: 2},
          {k: 'best', q: 2, m: 1},
          {k: 'best', q: 1},
          {k: 'best', q: 2},
          {k: 'alt', q: 3},
          {k: 'best', q: 2, u: ['keep']},
          {k: 'best', q: 1, m: 1, u: ['quality']},
          {g: 'exclude', u: ['aside']}
        ].map(j => aside({j}))
      );
      if (rule.join() !== 'true,true,true,true,false,false,false,false,false,false') fails.push(`${w}px Pre-sort rule: ${rule.join()}`);
      if (as.note) {
        await p.click('[data-caside]');
        await settle();
        if (
          (await p.$eval('.adm-caside', e => e.getAttribute('aria-pressed'))) !== 'true' ||
          !(await p.evaluate(F => candQueue('all').some(x => x.p.f === F[2]), CF))
        )
          fails.push(`${w}px Pre-sort: Show did not bring them back`);
        await p.click('[data-caside]');
        await settle();
      }
      await p.evaluate(s => {
        CSRC = s;
        render();
      }, as.prev);
      await settle();
      // Auto-sort (Pierre, 2026-11-03): the sure judgments were decided at load, logged as auto, the Check waits for him.
      const au = await p.evaluate(
        ([F, C]) => {
          const code = f => (aOf(f) || {}).code || null,
            q = candQueue('all');
          return {
            add: code(F[0]),
            added: !!Object.values(DRAFT.genera).some(k => (k.add || {})[F[0]]),
            full: q.some(x => x.p.f === F[0] && x.full),
            rej: code(F[1]),
            seen: !!(DRAFT.seen || {})['cand:' + F[1]],
            cmp: code(F[2]),
            unsure: code(F[3]),
            chk: code(C),
            chkIn: !!Object.values(DRAFT.genera).some(k => (k.add || {})[C]),
            chkQ: q.some(x => x.p.f === C && x.chk)
          };
        },
        [CF, CHK]
      );
      if (!((au.add === 'ac3x' && au.added) || (!au.add && au.full)))
        fails.push(`${w}px Auto: the sure add was not added (${JSON.stringify(au)})`);
      if (au.rej !== 'r' || !au.seen) fails.push(`${w}px Auto: the sure near-duplicate was not rejected (${JSON.stringify(au)})`);
      if (au.cmp || au.unsure) fails.push(`${w}px Auto: decided a comparison image or an unsure judgment (${JSON.stringify(au)})`);
      // A Check holds nothing back (Pierre, 2026-12-09 20:46, REE-357): its sure add is in play (!, its add only), or waits
      // like any add in a full cell (?); either way it comes up blind until he answers it.
      if (!((au.chk === '!aw2B' && au.chkIn) || (au.chk === '?aw2B' && !au.chkIn)) || !au.chkQ)
        fails.push(`${w}px Auto: the Check is not applied, logged or in the queue (${JSON.stringify(au)})`);
      const chkQ = await p.evaluate(C => (DRAFT.quality || {})[C] === undefined && (DRAFT.gf || {})[C] === undefined, CHK);
      if (!chkQ) fails.push(`${w}px Auto: an applied Check wrote its quality or form (its card would not be blind)`);
      // A cell with one free slot and two sure adds: another observer's photo takes the last slot, and Pierre's own goes
      // in too, outside the cap (rule P1, REE-412: his take no room and no cap limits his).
      const pri = await p.evaluate(() => {
        const free = m => cands(m).filter(x => !x.from && !aOf(x.f) && !autoCheck(x.f) && !rejected(x.f) && !(entry(m).add || {})[x.f]),
          n = [...GAME].find(m => free(m).length >= 2),
          [a, b] = free(n),
          keep = Object.values(DATA.cand)
            .flat()
            .map(x => [x, {j: x.j, mf: x.mf, own: x.own, imr: x.imr, loc: x.loc, o: x.o}]),
          cm = CELL_MAX;
        keep.forEach(([x]) => delete x.j);
        Object.assign(a, {j: {v: 'wide', q: 3, k: 'best', fm: 'B'}, own: false, imr: false, loc: 'dauin', o: 'test-obs-a'});
        Object.assign(b, {j: {v: 'wide', q: 2, k: 'best', fm: 'B'}, own: true, imr: false, loc: 'dauin', o: 'test-obs-b'});
        delete a.mf;
        delete b.mf;
        memoReset();
        CELL_MAX = covOf(n, 'wide').cap + 1;
        // After an action of the admin a run is no Undo step (saveRun): the draft is put back as it was instead.
        const D0 = JSON.stringify(DRAFT),
          R = autoRun(),
          r = {n, R, other: !!(entry(n).add || {})[a.f], mine: !!(entry(n).add || {})[b.f]};
        DRAFT = JSON.parse(D0);
        saveDraft();
        CELL_MAX = cm;
        keep.forEach(([x, o]) => Object.entries(o).forEach(([k, v]) => (v === undefined ? delete x[k] : (x[k] = v))));
        memoReset();
        return r;
      });
      if (!pri.mine || !pri.other)
        fails.push(`${w}px Auto: the last slot to the other observer and his own outside the cap ${JSON.stringify(pri)}`);
      // The Check card: tagged, blind (no judgment line, no suggested view, no dashed quality), answered like any other;
      // rated Good where the pass said Fair, form not given (so not compared).
      await go('photos/candidates');
      const ck = await p.evaluate(C => {
        CSRC = 'all';
        candQueue('all').forEach(x => x.p.f !== C && cst().skip.add(x.p.f));
        render();
        const S = document.querySelector('.adm-sw[data-f]');
        return {
          f: S && S.dataset.f,
          tag: !!S.querySelector('.adm-chk'),
          judge: !!S.querySelector('.adm-judge'),
          sug: !!S.querySelector('.adm-swbar .sug'),
          q: !!S.querySelector('.adm-swacts [data-q][aria-pressed="true"]')
        };
      }, CHK);
      if (ck.f !== CHK || !ck.tag || ck.judge || ck.sug || ck.q)
        fails.push(`${w}px Auto: Check card not shown blind with its tag (${JSON.stringify(ck)})`);
      else {
        // Crop on the Check stays blind (Codex review #400): the editor opens on the full photo, not the agent's crop, and
        // saving it keeps an explicit no-crop, so the add does not write the suggestion behind his back (ACT.addc).
        await p.click('.adm-sw [data-crop]');
        await p.click('[data-c="save"]');
        await settle();
        const crc = await p.evaluate(C => {
          const r = JSON.stringify((DRAFT.crop || {})[C]);
          undo();
          return r;
        }, CHK);
        if (crc !== '[0,0,1,1]') fails.push(`${w}px Auto: crop editor on a Check not blind (saved ${crc})`);
        await settle();
        await p.click('.adm-swacts [data-q="3"]');
        await settle();
        // A rating on the card is no answer (Codex review on #1863): the Check stays on screen and in the queue, untimed,
        // and counts nothing until Add, Reject or Not this.
        const mid = await p.evaluate(
          C => ({
            on: (document.querySelector('.adm-sw[data-f]') || {dataset: {}}).dataset.f === C,
            q: candQueue('all').some(x => x.p.f === C && x.chk),
            t: autoWaits(aOf(C).d, pierreOf(DRAFT, curIdx(DRAFT), C).keep),
            n: aCmp().filter(c => c.f === C).length
          }),
          CHK
        );
        if (!mid.on || !mid.q || !mid.t || mid.n) fails.push(`${w}px Auto: a rating on a Check card ended it ${JSON.stringify(mid)}`);
        await p.click('.adm-swbar [data-add="wide"]');
        await settle();
        if (await p.$('[data-ranyway]')) {
          // A full cell: add it anyway (the Check is answered the same way).
          await p.click('[data-ranyway]');
          await settle();
        }
        const res = await p.evaluate(C => {
          const L = aCmp().filter(c => c.f === C && c.how === 'check');
          return {
            toast: document.querySelector('.adm-toast').textContent,
            L: L.map(c => c.field + (c.ok ? '+' : '-')).join(' '),
            t: aOf(C).d.t,
            last: aCmp().slice(-1)[0].f
          };
        }, CHK);
        if (!/Check: the agent said add/.test(res.toast) || res.L !== 'keep+ view+ quality-')
          fails.push(`${w}px Auto: Check answer not compared (${JSON.stringify(res)})`);
        // The time of his answer is logged, and his answer is the latest comparison (Codex review #400).
        if (!(res.t > Date.now() / 1000 - 600) || res.last !== CHK)
          fails.push(`${w}px Auto: Check answer not timed (${JSON.stringify(res)})`);
        // A Remove that answers a Check (Codex review, #1393): the agent's answer and the toast's Undo button together.
        const rm = await p.evaluate(C => {
          checkToast(C, true);
          const t = document.querySelector('.adm-toast');
          return {text: t.textContent, undo: !!t.querySelector('button.adm-toast-undo')};
        }, CHK);
        if (!/^Removed\. Check: the agent said/.test(rm.text) || !rm.undo)
          fails.push(`${w}px Auto: a Remove answering a Check lost its Undo or the agent's answer (${JSON.stringify(rm)})`);
      }
      // The agreement block, its details, and one auto decision undone (back in the queue, never applied again), then redone.
      await p.evaluate(() => {
        cst().skip.clear();
        render();
      });
      // The line is folded behind the Auto chip (Pierre, 2026-11-06: one phone screen); the chip opens it.
      if (await p.$('.adm-auto')) fails.push(`${w}px Auto: the line shows before its chip is tapped`);
      await p.click('[data-aopen]');
      await settle();
      const line = await p.$eval('.adm-auto', e => e.textContent).catch(() => '');
      if (!/Keep 100%/.test(line) || !/Quality 0%/.test(line)) fails.push(`${w}px Auto: agreement line ${line}`);
      if (line) await p.click('[data-adet]');
      await settle();
      const det = await p.evaluate(
        F => ({
          rows: document.querySelectorAll('.adm-autodet tbody tr').length,
          undo: !!document.querySelector(`[data-af="${F[1]}"] [data-aundo]`),
          dis: document.querySelectorAll('.adm-autodet [data-af]:not(:has([data-aundo]))').length
        }),
        CF
      );
      if (det.rows !== 4 || !det.undo || !det.dis) fails.push(`${w}px Auto: details ${JSON.stringify(det)}`);
      if (det.undo) {
        await p.click(`[data-af="${CF[1]}"] [data-aundo]`);
        await settle();
        const un = await p.evaluate(
          F => ({
            code: aOf(F[1]).code,
            seen: !!(DRAFT.seen || {})['cand:' + F[1]],
            inQ: candQueue('all').some(x => x.p.f === F[1] && !x.aside)
          }),
          CF
        );
        if (un.code !== '-r' || un.seen || !un.inQ) fails.push(`${w}px Auto: Undo of an auto decision ${JSON.stringify(un)}`);
        await p.click('#undo');
        await settle();
        if ((await p.evaluate(F => aOf(F[1]).code, CF)) !== 'r') fails.push(`${w}px Auto: Undo did not bring the auto decision back`);
      }
      // Undo of an auto add takes back only the add it wrote (Codex review #400): Pierre's approval in the genus he sent the
      // photo to with Not this genus, or a view he moved it to, stays.
      const ua = await p.evaluate(F => {
        const f = F[2],
          g = PHOTOS[f].genus,
          to = Object.keys(DATA.gen).find(x => x !== g),
          day = Object.keys(DRAFT.auto).sort().pop(),
          one = (mine, view) => {
            DRAFT.genera[g] = {...(DRAFT.genera[g] || {}), add: {...((DRAFT.genera[g] || {}).add || {}), [f]: view}};
            if (mine) DRAFT.genera[to] = {...(DRAFT.genera[to] || {}), add: {...((DRAFT.genera[to] || {}).add || {}), [f]: 'medium'}};
            DRAFT.auto = {...DRAFT.auto, [day]: {...DRAFT.auto[day], [f]: 'aw2B'}};
            saveDraft();
            autoUndo(f);
            const r = {own: ((DRAFT.genera[g] || {}).add || {})[f] || null, other: ((DRAFT.genera[to] || {}).add || {})[f] || null};
            undo();
            undo();
            return r;
          };
        return {plain: one(false, 'wide'), notThis: one(true, 'wide'), moved: one(false, 'medium')};
      }, CF);
      if (ua.plain.own || ua.notThis.own || ua.notThis.other !== 'medium' || ua.moved.own !== 'medium')
        fails.push(`${w}px Auto: Undo of an auto add ${JSON.stringify(ua)}`);
      // Undo of an auto exclusion (Codex review #400): a candidate whose entry is still in the candidate files is back in
      // Candidates; one whose entry is gone is not, and the toast does not claim it is.
      const ux = await p.evaluate(F => {
        const day = Object.keys(DRAFT.auto).sort().pop(),
          one = f => {
            DRAFT.exclude = {...(DRAFT.exclude || {}), [f]: 'auto'};
            DRAFT.auto = {...DRAFT.auto, [day]: {...DRAFT.auto[day], [f]: 'x'}};
            saveDraft();
            autoUndo(f);
            const r = {
              toast: document.querySelector('.adm-toast').textContent,
              ex: !!excl(f),
              inQ: candQueue('all').some(x => x.p.f === f)
            };
            undo();
            undo();
            return r;
          };
        return {here: one(F[3]), gone: PHOTOS['acropora-cand-1'] ? null : one('acropora-cand-1')};
      }, CF);
      if (ux.here.ex || !ux.here.inQ || !/back in Candidates/.test(ux.here.toast))
        fails.push(`${w}px Auto: Undo of an auto exclusion ${JSON.stringify(ux.here)}`);
      if (!ux.gone || ux.gone.ex || /back in Candidates/.test(ux.gone.toast) || !/no longer in the candidate files/.test(ux.gone.toast))
        fails.push(`${w}px Auto: Undo of an auto exclusion whose candidate entry is gone ${JSON.stringify(ux.gone)}`);
      if (line) await p.click('[data-adet]');
      await settle();
      await p.click('[data-aopen]');
      await settle();
      // An auto-added photo carries an "auto" tag on its genus page.
      if (au.added) {
        const g = await p.evaluate(F => Object.keys(DRAFT.genera).find(n => (DRAFT.genera[n].add || {})[F[0]]), CF);
        await goGenus(g);
        if (!(await p.$(`[data-f="${CF[0]}"] .adm-autot`))) fails.push(`${w}px Auto: no auto tag on ${g}`);
        // Remove on the genus page of a photo the auto-sort added: removed for good (curation exclude), a Keep disagreement, timed as
        // the latest comparison (Codex review #400); Undo takes both back. Remove of a candidate Pierre added himself is the same.
        await p.$eval(`[data-f="${CF[0]}"] [data-act="remove"]`, b => b.click());
        await settle();
        const rm = await p.evaluate(
          ([F, g]) => {
            const K = aCmp().filter(c => c.field === 'keep');
            return {
              added: !!(entry(g).add || {})[F],
              rej: !!(DRAFT.exclude || {})[F],
              fix: K.some(c => c.f === F && !c.ok && c.how === 'fix'),
              last: (K.slice(-1)[0] || {}).f,
              t: !!aOf(F).d.t
            };
          },
          [CF[0], g]
        );
        if (rm.added || !rm.rej || !rm.fix || rm.last !== CF[0] || !rm.t)
          fails.push(`${w}px Auto: Remove of an auto-added photo is not a Keep disagreement ${JSON.stringify(rm)}`);
        await p.click('#undo');
        await settle();
        const back = await p.evaluate(
          ([F, g]) => ({added: !!(entry(g).add || {})[F], rej: !!(DRAFT.exclude || {})[F], t: !!aOf(F).d.t}),
          [CF[0], g]
        );
        if (!back.added || back.rej || back.t) fails.push(`${w}px Auto: Undo of that Remove ${JSON.stringify(back)}`);
        const own = await p.evaluate(g => {
          const c = pending(g).find(x => !aOf(x.f) && !rejected(x.f) && !(DRAFT.exclude || {})[x.f]);
          if (!c) return null;
          ACT.addc(g, c.f, null, 'wide');
          ACT.remove(g, c.f);
          const r = {rej: !!(DRAFT.exclude || {})[c.f], added: !!(entry(g).add || {})[c.f]};
          undo();
          undo();
          r.after = !!(DRAFT.exclude || {})[c.f] || !!(entry(g).add || {})[c.f]; // both Undos: neither mark left
          return r;
        }, g);
        // Remove of a candidate Pierre added himself: removed as well (no return to Candidates, no new auto add); two Undos restore.
        if (own && (!own.rej || own.added || own.after)) fails.push(`${w}px Remove of a candidate Pierre added: ${JSON.stringify(own)}`);
      }
      // Blind retest: after AUTO.retest decisions, a photo Pierre rated comes back without its rating; his answer is kept apart.
      await go('photos/candidates');
      const rt = await p.evaluate(() => {
        CDONE = AUTO.retest;
        render();
        const S = document.querySelector('.adm-blind[data-f]');
        return (
          S && {
            f: S.dataset.f,
            tag: (S.querySelector('.adm-chk') || {}).textContent,
            q: (DRAFT.quality || {})[S.dataset.f],
            pressed: !!S.querySelector('[data-rq][aria-pressed="true"]')
          }
        );
      });
      if (!rt || rt.tag !== 'Retest' || rt.pressed) fails.push(`${w}px Retest: card ${JSON.stringify(rt)}`);
      else {
        await p.click('[data-rq="1"]');
        await p.click('[data-rtdone]');
        await settle();
        const r2 = await p.evaluate(f => ({e: (DRAFT.retest || {})[f], q: DRAFT.quality[f]}), rt.f);
        if (!r2.e || r2.e.q[0] !== rt.q || r2.e.q[1] !== 1 || r2.q !== rt.q) fails.push(`${w}px Retest: answer ${JSON.stringify(r2)}`);
      }
      // The fish auto-sort ran at load into DRAFT.fish (not a coral key), and Publish counts and sends it.
      const fa = await p
        .waitForFunction(() => DRAFT.fish && DRAFT.fish.auto, null, {timeout: 15000})
        .then(() =>
          p.evaluate(
            F => ({
              fish: DRAFT.fish,
              sum: pubSummary(),
              coral: F.some(([, f]) => JSON.stringify(DRAFT.genera).includes(f)),
              // A draft with fish changes only still enables Publish (status counts the fish curation).
              alone: (() => {
                const keep = DRAFT;
                DRAFT = {...clone(SAVED), fish: DRAFT.fish};
                status();
                const r = {dis: $('save').disabled, title: $('save').title};
                DRAFT = keep;
                status();
                return !r.dis && /fish curation/.test(r.title) ? true : r;
              })()
            }),
            FF
          )
        )
        .catch(() => null);
      if (
        !fa ||
        fa.fish.add[FF[0][1]] !== FF[0][0] ||
        fa.fish.tags[FF[0][1]] !== 'p1g0sm1' ||
        fa.fish.phase[FF[0][1]] !== 'female' ||
        fa.fish.seen[FF[1][1]] !== 1 ||
        FF[2][1] in fa.fish.add ||
        fa.fish.out[FF[2][1]] !== 'x' ||
        fa.coral ||
        fa.alone !== true ||
        !/fish photos? in play/.test(fa.sum) ||
        !/fish auto-sort decision/.test(fa.sum) ||
        // brought back: in, cropped, set aside no more, logged b with the fields it wrote
        fa.fish.add[FF[3][1]] !== FF[3][0] ||
        FF[3][1] in fa.fish.seen ||
        JSON.stringify((fa.fish.crop || {})[FF[3][1]]) !== '[0.2,0.1,0.8,0.9]' ||
        fa.fish.auto[Object.keys(fa.fish.auto).sort().pop()][FF[3][1]] !== 'btec' ||
        // taken out: no add, no tags, no ease, set aside, logged r (the earlier ate stays beside it)
        FF[4][1] in fa.fish.add ||
        FF[4][1] in fa.fish.tags ||
        FF[4][1] in fa.fish.ease ||
        fa.fish.seen[FF[4][1]] !== 1 ||
        fa.fish.auto[Object.keys(fa.fish.auto).sort().pop()][FF[4][1]] !== 'r'
      )
        fails.push(
          `${w}px Fish auto-sort: ${JSON.stringify(fa && {add: fa.fish.add, seen: fa.fish.seen, out: fa.fish.out, coral: fa.coral, alone: fa.alone, auto: fa.fish.auto, crop: fa.fish.crop, tags: fa.fish.tags, phase: fa.fish.phase, sum: fa.sum})}`
        );
      // One fish auto decision undone in the Auto details (Codex review #479, rule A1): gone from the draft, logged
      // undone, never applied again at the next run.
      if (fa) {
        // The coral Candidates no longer list the fish decisions: they are on the fish side's Candidates.
        await go('photos/candidates');
        if (await p.$('[data-ff]')) fails.push(`${w}px Candidates: fish auto decisions on the coral Candidates`);
        await go('fish/photos/candidates');
        await p.evaluate(() => {
          AOPEN = true; // the Auto line unfolded (its chip), Details open
          ADET = true;
          render();
        });
        const fb = await p.$(`[data-ff="${FF[0][1]}"] [data-faundo]`);
        if (!fb) fails.push(`${w}px Fish auto-sort: no Undo for ${FF[0][1]} in the Auto details`);
        else {
          await fb.click();
          await settle();
          const fu = await p.evaluate(async f => {
            const day = Object.keys(DRAFT.fish.auto).sort().pop(),
              r = {add: !!(DRAFT.fish.add || {})[f], code: DRAFT.fish.auto[day][f]};
            await fishAutoRun();
            r.again = !!(DRAFT.fish.add || {})[f];
            return r;
          }, FF[0][1]);
          if (fu.add || !/^-a[tepc]*$/.test(fu.code) || fu.again) fails.push(`${w}px Fish auto-sort: Undo ${JSON.stringify(fu)}`);
        }
        // Over 30 fish decisions: the latest 30, then "All N" shows every one (Codex review #479).
        const fl = await p.evaluate(() => {
          const keep = DRAFT.fish,
            day = '2026-11-01',
            L = Object.fromEntries(Array.from({length: 35}, (_, i) => [`fish-test-cand-${i}`, 'r']));
          DRAFT.fish = {...keep, auto: {...keep.auto, [day]: L}};
          AALL = false;
          render();
          const n0 = document.querySelectorAll('[data-ff]').length,
            b = [...document.querySelectorAll('[data-aall]')].find(
              x =>
                x.closest('.adm-autodet') &&
                /All \d+/.test(x.textContent) &&
                x.previousElementSibling &&
                x.previousElementSibling.querySelector('[data-ff]')
            );
          if (b) b.click();
          const n1 = document.querySelectorAll('[data-ff]').length;
          DRAFT.fish = keep;
          AALL = false;
          render();
          return {n0, b: !!b, n1};
        });
        if (fl.n0 !== 30 || !fl.b || fl.n1 < 36) fails.push(`${w}px Fish auto-sort: All for over 30 decisions ${JSON.stringify(fl)}`);
        await p.evaluate(() => {
          ADET = false;
          AOPEN = false;
        });
        // The fish swiper's clicks (admin plan PR 5a, admin-fish.js; autosort.js treeAdd, treeReject, treeExclude): the
        // Check FC answered + Add (in play for its species with the pass's tags and ease, its log code timed, the
        // auto-sort's answer told: same), a photo in play taken out of play from its enlarged view, a candidate rejected
        // with ←, the next one excluded with ×, Undo taking the last click back; never "out" (Not this is Pierre's, PR
        // 5b), no coral key touched.
        await go('fish/photos/candidates');
        const coral0 = await p.evaluate(() => JSON.stringify([DRAFT.genera, DRAFT.seen || {}, DRAFT.exclude || {}, DRAFT.auto || {}]));
        await p.click('[data-fq="chk"]');
        await settle();
        await p.click('.adm-fsw [data-add]');
        await settle();
        const r1 = await p.evaluate(F => {
          const x = DRAFT.fish,
            day = Object.keys(x.auto || {}).find(d => x.auto[d][F[1]]);
          return {
            add: (x.add || {})[F[1]],
            tags: (x.tags || {})[F[1]],
            ease: (x.ease || {})[F[1]],
            code: day && x.auto[day][F[1]],
            left: (document.querySelector('.adm-fsw') || {dataset: {}}).dataset.f || null,
            toast: (document.querySelector('.adm-toast') || {}).textContent || ''
          };
        }, FC);
        if (
          r1.add !== FC[0] ||
          r1.tags !== 'o1g1sso' ||
          r1.ease !== 3 ||
          !/^\?a@[0-9a-z]+$/.test(r1.code || '') ||
          r1.left ||
          !/same/.test(r1.toast)
        )
          fails.push(`${w}px Fish Candidates: Add on the Check ${JSON.stringify(r1)}`);
        await p.evaluate(F => fishZoom(FISHC.byF[F[1]], F[0], true), FC);
        await p.click('#lightbox [data-fout]');
        await settle();
        const r2 = await p.evaluate(
          F => ({add: F[1] in (DRAFT.fish.add || {}), seen: (DRAFT.fish.seen || {})[F[1]], lb: $('lightbox').hidden}),
          FC
        );
        if (r2.add || r2.seen !== 1 || !r2.lb) fails.push(`${w}px Fish Candidates: Out of play ${JSON.stringify(r2)}`);
        await p.click('[data-fq="all"]');
        await settle();
        const f0 = await p.evaluate(() => document.querySelector('.adm-fsw').dataset.f);
        await p.keyboard.press('ArrowLeft');
        await settle();
        const f1 = await p.evaluate(() => document.querySelector('.adm-fsw').dataset.f);
        const fx = await p.evaluate(() => (document.querySelector('.adm-fsw [data-x]') || {}).textContent);
        if (fx !== 'Remove' || (await crossOnly(p)))
          fails.push(`${w}px Fish Candidates: the card's corner control reads "${fx}", not Remove`);
        await p.click('.adm-fsw [data-x]');
        await settle();
        const r3 = await p.evaluate(([a, b]) => ({seen: (DRAFT.fish.seen || {})[a], ex: (DRAFT.fish.exclude || {})[b]}), [f0, f1]);
        await p.click('#undo');
        await settle();
        const r4 = await p.evaluate(
          ([a, b, F2]) => ({
            seen: (DRAFT.fish.seen || {})[a],
            ex: b in (DRAFT.fish.exclude || {}),
            back: document.querySelector('.adm-fsw').dataset.f === b,
            out: Object.keys(DRAFT.fish.out || {}).filter(f => f !== F2),
            coral: JSON.stringify([DRAFT.genera, DRAFT.seen || {}, DRAFT.exclude || {}, DRAFT.auto || {}])
          }),
          [f0, f1, FF[2][1]]
        );
        if (
          f0 === f1 ||
          r3.seen !== 1 ||
          r3.ex !== 'excluded' ||
          r4.seen !== 1 ||
          r4.ex ||
          !r4.back ||
          r4.out.length ||
          r4.coral !== coral0
        )
          fails.push(`${w}px Fish Candidates: Reject, ×, Undo ${JSON.stringify({f0, f1, r3, r4: {...r4, coral: r4.coral === coral0}})}`);
        // 5b on the same card (f1): ease, a tag (Light: Night) behind Tags, the crop editor's Save, and Not this → another
        // species of its entry (Pierre's click: curation.json fish out), the photo then that species' candidate, marked
        // "from"; each one Undo step; no coral key touched.
        await p.click('.adm-fsw [data-fe="2"]');
        await settle();
        if (!(await p.$('.adm-fsw [data-ft]'))) {
          await p.click('.adm-fsw [data-ftags]');
          await settle();
        }
        await p.click('.adm-fsw [data-ft="2"][data-fv="n"]');
        await settle();
        await p.click('.adm-fsw [data-crop]');
        await p.waitForSelector('#lightbox .adm-crop [data-c="save"]');
        await p.click('#lightbox [data-c="full"]');
        await p.click('#lightbox [data-c="save"]');
        await settle();
        const r5 = await p.evaluate(f => {
          const F = DRAFT.fish,
            sel = document.querySelector('.adm-fsw [data-fnot]'),
            to = sel && [...sel.querySelectorAll('optgroup option')].map(o => o.value).find(v => v && v !== 'x');
          return {
            ease: (F.ease || {})[f],
            tag: ((F.tags || {})[f] || '')[2],
            crop: (F.crop || {})[f],
            pressed: !!document.querySelector('.adm-fsw [data-fe="2"][aria-pressed="true"]'),
            dashed: !!document.querySelector('.adm-fsw .adm-ftag.auto [data-fe]'),
            sug: ((SUG.fish || {})[f] || {}).c || null,
            to
          };
        }, f1);
        if (
          r5.ease !== 2 ||
          r5.tag !== 'n' ||
          !r5.pressed ||
          r5.dashed ||
          (r5.sug ? JSON.stringify(r5.crop) !== '[0,0,1,1]' : r5.crop !== undefined)
        )
          fails.push(`${w}px Fish Candidates 5b: rows and crop ${JSON.stringify(r5)}`);
        if (r5.to) {
          await p.selectOption('.adm-fsw [data-fnot]', r5.to);
          await settle();
          const r6 = await p.evaluate(
            ([f, to]) => ({
              out: (DRAFT.fish.out || {})[f],
              add: f in (DRAFT.fish.add || {}),
              q: (x => x && {sid: x.sid, from: x.from})(
                treeQueue(FISHC.cand, SUG.fish || {}, FISHC.species, DRAFT.fish).find(x => x.p.f === f)
              ),
              toast: (document.querySelector('.adm-toast') || {}).textContent || ''
            }),
            [f1, r5.to]
          );
          if (r6.out !== r5.to || r6.add || !r6.q || r6.q.sid !== r5.to || !r6.q.from || !/sent to/.test(r6.toast))
            fails.push(`${w}px Fish Candidates 5b: Not this ${JSON.stringify(r6)}`);
          await p.click('#undo');
          await settle();
          if (await p.evaluate(f => f in (DRAFT.fish.out || {}), f1)) fails.push(`${w}px Fish Candidates 5b: Undo of Not this`);
        } else fails.push(`${w}px Fish Candidates 5b: no species to send ${f1} to`);
        if ((await p.evaluate(() => JSON.stringify([DRAFT.genera, DRAFT.seen || {}, DRAFT.exclude || {}, DRAFT.auto || {}]))) !== coral0)
          fails.push(`${w}px Fish Candidates 5b: a coral key changed`);
      }
      // Rotate a photo (Pierre, 2026-11-08: curation.json rot, fish.rot): in the crop editor, ⟳ ⟳ ⟲ is a quarter right,
      // the photo and its frame turned together (the box turned, sized to fit, a drag in its own axes); Save puts it in
      // the draft as one Undo step, drawn at once on the tile (data-rot), the Crop button on, the draft and Publish's
      // summary counting it; Undo takes it back, Redo again; 0° resets it. Then the same on the fish Candidates
      // (fish.rot), and both left in the draft for the Publish below.
      {
        await go('photos/candidates');
        const G = await p.evaluate(() =>
          Object.keys(DATA.gen).find(n => photos(n).some(x => x.src && !x.imr && !x.r && !crOf(x.f) && !roOf(x.f)))
        );
        // An IMR lecture photo traced to its original has the Crop tool (REE-60): its editor opens on the lecture's framing
        // (data.json cr), saved as opened it writes nothing, Full photo writes [0, 0, 1, 1] (the framing it replaces is a
        // crop, so the key is never dropped) and a turn comes from the rotation map alone; Undo brings the lecture's framing
        // back. The untraced lecture photos (no original online) have no Crop tool.
        const L = await p.evaluate(() => Object.keys(DATA.gen).find(n => photos(n).some(x => x.imr && x.src && !x.r && x.cr)));
        if (L) {
          await goGenus(L);
          const lf = await p.evaluate(n => photos(n).find(x => x.imr && x.src && !x.r && x.cr).f, L),
            lt = `#view .adm-tile[data-f="${lf}"]`,
            lst = () =>
              p.evaluate(
                ([f, t]) => ({
                  crop: (DRAFT.crop || {})[f],
                  rot: (DRAFT.rot || {})[f],
                  steps: HIST.length,
                  on: !!document.querySelector(t + ' [data-act="crop"].on'),
                  box: ((document.querySelector(t + ' .adm-ph img') || {}).getAttribute?.('style') || '').replace(/\s+/g, ' ')
                }),
                [lf, lt]
              ),
            frame = () =>
              p.evaluate(() => {
                const s = document.querySelector('#lightbox .adm-cropfr').style;
                return [s.left, s.top, s.width, s.height].map(v => (parseFloat(v) || 0) / 100);
              });
          // The smoke leaves no request to another host: the original (coralsoftheworld.org) is stood in for by a local photo, so
          // the editor's frame is drawn once it has loaded.
          const stub = fs.readdirSync(path.join(ROOT, 'img')).find(x => /-s\.webp$/.test(x)),
            fromCotw = /^https:\/\/www\.coralsoftheworld\.org\//;
          await p.route(fromCotw, r => r.fulfill({contentType: 'image/webp', body: fs.readFileSync(path.join(ROOT, 'img', stub))}));
          const l0 = await lst();
          await p.click(`${lt} [data-act="crop"]`);
          await p.waitForSelector('#lightbox .adm-crop [data-c="save"]');
          await p.waitForFunction(() => document.querySelector('#lightbox .adm-cropfr').style.width);
          const want = await p.evaluate(([n, f]) => photos(n).find(x => x.f === f).cr, [L, lf]),
            fr0 = await frame();
          if (Math.abs(fr0[0] - want[0]) > 0.001 || Math.abs(fr0[2] - (want[2] - want[0])) > 0.001)
            fails.push(`${w}px Rotate: a lecture photo's editor opens on ${JSON.stringify(fr0)}, its framing is ${JSON.stringify(want)}`);
          await p.click('#lightbox [data-c="save"]');
          await settle();
          const l1 = await lst();
          if (l1.crop !== undefined || l1.rot !== undefined || l1.steps !== l0.steps || l1.on)
            fails.push(`${w}px Rotate: a lecture photo saved as opened ${JSON.stringify({l0, l1})}`);
          await p.click(`${lt} [data-act="crop"]`);
          await p.waitForSelector('#lightbox [data-c="full"]');
          await p.click('#lightbox [data-c="full"]');
          await p.click('#lightbox [data-c="save"]');
          await settle();
          const l2 = await lst();
          if (
            JSON.stringify(l2.crop) !== '[0,0,1,1]' ||
            l2.rot !== undefined ||
            l2.steps !== l0.steps + 1 ||
            !l2.on ||
            !/inset\(0% 0% 0% 0%\)/.test(l2.box) ||
            JSON.stringify(await p.evaluate(f => output().crop[f], lf)) !== '[0,0,1,1]'
          )
            fails.push(`${w}px Rotate: a lecture photo's Full photo ${JSON.stringify({l0, l2})}`);
          // Reopened, the editor starts on the whole photo; a quarter right is saved as the rotation map's own entry.
          await p.click(`${lt} [data-act="crop"]`);
          await p.waitForSelector('#lightbox .adm-rotbar [data-r="90"]');
          await p.waitForFunction(() => document.querySelector('#lightbox .adm-cropfr').style.width);
          const fr1 = await frame();
          await p.click('#lightbox [data-r="90"]');
          await p.click('#lightbox [data-c="save"]');
          await settle();
          const l3 = await lst();
          if (fr1.join() !== '0,0,1,1' || l3.rot !== 90 || JSON.stringify(l3.crop) !== '[0,0,1,1]')
            fails.push(`${w}px Rotate: a lecture photo turned ${JSON.stringify({fr1, l3})}`);
          await p.click('#undo');
          await p.click('#undo');
          await settle();
          const l4 = await lst();
          if (l4.crop !== undefined || l4.rot !== undefined || l4.steps !== l0.steps || l4.box !== l0.box)
            fails.push(`${w}px Rotate: Undo of a lecture photo's crop ${JSON.stringify({l0, l4})}`);
          await p.unroute(fromCotw);
          const untraced = await p.evaluate(() => {
            const n = Object.keys(DATA.gen).find(n => photos(n).some(x => x.imr && !x.src));
            return n && [n, photos(n).find(x => x.imr && !x.src).f];
          });
          if (untraced) {
            await goGenus(untraced[0]);
            if (await p.$(`#view .adm-tile[data-f="${untraced[1]}"] [data-act="crop"]`))
              fails.push(`${w}px Rotate: an untraced lecture photo has the Crop tool`);
          }
        } else fails.push(`${w}px Rotate: no lecture photo with an original online`);
        await goGenus(G);
        // Not a lecture photo: its editor starts on the lecture's framing, tested above.
        const f = await p.evaluate(n => {
          const own = new Set(
              photos(n)
                .filter(x => !x.imr)
                .map(x => x.f)
            ),
            b = [...document.querySelectorAll('#view .adm-tile[data-f] [data-act="crop"]')].find(x => {
              const t = x.closest('[data-f]').dataset.f;
              return own.has(t) && !crOf(t);
            });
          return b && b.closest('[data-f]').dataset.f;
        }, G);
        const tile = `#view .adm-tile[data-f="${f}"]`,
          st0 = await p.evaluate(() => ({title: document.getElementById('save').title, sum: pubSummary(), h: HIST.length}));
        if (!f) fails.push(`${w}px Rotate: no photo with the Crop tool on ${G}`);
        else {
          await p.click(`${tile} [data-act="crop"]`);
          await p.waitForSelector('#lightbox .adm-rotbar [data-r="90"]');
          const ed0 = await p.evaluate(() => ({zero: document.querySelector('#lightbox [data-r="0"]').disabled}));
          await p.click('#lightbox [data-r="90"]');
          await p.click('#lightbox [data-r="90"]');
          await p.click('#lightbox [data-r="-90"]');
          const ed = await p.evaluate(() => {
            const b = document.querySelector('#lightbox .adm-cropbox'),
              r = b.getBoundingClientRect();
            return {
              t: b.style.transform,
              zero: document.querySelector('#lightbox [data-r="0"]').disabled,
              // Turned a quarter: on screen its width is its own height, and it fits the window.
              swap: Math.abs(r.width - b.offsetHeight) < 2 && Math.abs(r.height - b.offsetWidth) < 2,
              fits: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1
            };
          });
          if (!ed0.zero || ed.t !== 'rotate(90deg)' || ed.zero || !ed.swap || !ed.fits)
            fails.push(`${w}px Rotate: the editor ${JSON.stringify({ed0, ed})}`);
          await p.click('#lightbox [data-c="save"]');
          await settle();
          const r1 = await p.evaluate(
            ([f, t]) => ({
              rot: (DRAFT.rot || {})[f],
              crop: (DRAFT.crop || {})[f],
              steps: HIST.length,
              tile: (document.querySelector(t + ' .adm-ph img') || {}).dataset?.rot,
              on: !!document.querySelector(t + ' [data-act="crop"].on'),
              title: document.getElementById('save').title,
              sum: pubSummary(),
              out: (output().rot || {})[f]
            }),
            [f, tile]
          );
          if (
            r1.rot !== 90 ||
            r1.crop !== undefined ||
            r1.steps !== st0.h + 1 ||
            r1.tile !== '90' ||
            !r1.on ||
            !/rotations/.test(r1.title) ||
            /rotations/.test(st0.title) ||
            !/^1 rotation$/m.test(r1.sum) ||
            /rotation/.test(st0.sum) ||
            r1.out !== 90
          )
            fails.push(`${w}px Rotate: saved ${JSON.stringify({st0, r1})}`);
          const state = () =>
            p.evaluate(
              ([f, t]) => ({rot: (DRAFT.rot || {})[f], tile: (document.querySelector(t + ' .adm-ph img') || {}).dataset?.rot || null}),
              [f, tile]
            );
          await p.click('#undo');
          await settle();
          const r2 = await state();
          await p.click('#redo');
          await settle();
          const r3 = await state();
          if (r2.rot !== undefined || r2.tile !== null || r3.rot !== 90 || r3.tile !== '90')
            fails.push(`${w}px Rotate: Undo / Redo ${JSON.stringify({r2, r3})}`);
          // 0° in the editor, opened on the photo turned: back upright, the photo's key gone but the map kept (an empty
          // rot, as a reset crop leaves crop {}: the next merge keeps another device's rotations; review #793), nothing
          // published for it; Undo brings the turn back.
          await p.click(`${tile} [data-act="crop"]`);
          await p.waitForSelector('#lightbox [data-r="0"]:not([disabled])');
          await p.click('#lightbox [data-r="0"]');
          await p.click('#lightbox [data-c="save"]');
          await settle();
          const r4 = {
            ...(await state()),
            map: await p.evaluate(f => !!DRAFT.rot && typeof DRAFT.rot === 'object' && !(f in DRAFT.rot) && !(f in (output().rot || {})), f)
          };
          if (r4.rot !== undefined || r4.tile !== null || !r4.map || /rotation/.test(await p.evaluate(() => pubSummary())))
            fails.push(`${w}px Rotate: 0° ${JSON.stringify(r4)}`);
          await p.click('#undo');
          await settle();
          if ((await state()).rot !== 90) fails.push(`${w}px Rotate: Undo of 0°`);
        }
        // The fish Candidates: the same editor writes fish.rot, a quarter left = 270, drawn on the card.
        await go('fish/photos/candidates');
        if (await p.$('.adm-fsw [data-crop]')) {
          const ff = await p.evaluate(() => document.querySelector('.adm-fsw').dataset.f);
          await p.click('.adm-fsw [data-crop]');
          await p.waitForSelector('#lightbox .adm-rotbar [data-r="-90"]');
          await p.click('#lightbox [data-r="-90"]');
          await p.click('#lightbox [data-c="save"]');
          await settle();
          const r5 = await p.evaluate(
            f => ({
              rot: ((DRAFT.fish || {}).rot || {})[f],
              coral: (DRAFT.rot || {})[f],
              card: (document.querySelector('.adm-fsw .adm-swph img') || {}).dataset?.rot,
              on: !!document.querySelector('.adm-fsw [data-crop].on'),
              sum: pubSummary(),
              out: ((output().fish || {}).rot || {})[f]
            }),
            ff
          );
          if (
            r5.rot !== 270 ||
            r5.coral !== undefined ||
            r5.card !== '270' ||
            !r5.on ||
            !/^1 fish photo rotation$/m.test(r5.sum) ||
            r5.out !== 270
          )
            fails.push(`${w}px Rotate: fish ${JSON.stringify(r5)}`);
          // Publish's review lists both (cancelled here: the Publish below sends them).
          const m = await publishAsk(p);
          await p.click('[data-pub-cancel]');
          if (!/^1 rotation$/m.test(m || '') || !/^1 fish photo rotation$/m.test(m || ''))
            fails.push(`${w}px Rotate: Publish's summary ${JSON.stringify(m)}`);
        } else fails.push(`${w}px Rotate: no fish candidate with the Crop tool`);
      }
      errs.length = 0;
      if (await p.isEnabled('#save')) {
        await publishGo(p);
        await p
          .waitForFunction(() => /Published/.test((document.querySelector('.adm-toast') || {}).textContent || ''), null, {timeout: 10000})
          .catch(() => fails.push(`${w}px Publish: no "Published" toast`));
        if (!(await p.evaluate(() => Object.keys(output().auto || {}).length && Object.keys(output().retest || {}).length)))
          fails.push(`${w}px Publish: the auto-sort log or the retests are not published`);
        if (!(await p.evaluate(() => Object.keys((output().fish || {}).auto || {}).length && (output().fish || {}).out)))
          fails.push(`${w}px Publish: the fish curation is not published`);
        if (!(await p.evaluate(() => Object.keys(SAVED.rot || {}).length && Object.keys((SAVED.fish || {}).rot || {}).length)))
          fails.push(`${w}px Publish: the rotations are not published`);
      } else fails.push(`${w}px Publish: button still disabled after a change`);
      // Quality and Growth form keys (second admin review, 2026-11-01: hover + key fired by accident): a key acts only on
      // the photo that has the focus, never on one the mouse is over, never with Ctrl/Alt/Cmd, never for a stray key.
      {
        await go('photos/review/quality');
        const two = await p.evaluate(() => [...document.querySelectorAll('#view .adm-qt')].slice(0, 2).map(t => t.dataset.f));
        const sel = f => `#view .adm-qt[data-f="${f}"]`,
          q = f => p.evaluate(f => (DRAFT.quality || {})[f] || 0, f);
        if (two.length < 2) fails.push(`${w}px Quality keys: fewer than 2 photos`);
        else {
          const q0 = await q(two[0]);
          await p.hover(sel(two[0]));
          await p.evaluate(() => document.activeElement && document.activeElement.blur());
          await p.keyboard.press('1');
          if ((await q(two[0])) !== q0) fails.push(`${w}px Quality keys: a key rated the photo under the mouse, without focus`);
          await p.focus(sel(two[0]));
          await p.keyboard.press('Control+1');
          await p.keyboard.press('7');
          if ((await q(two[0])) !== q0) fails.push(`${w}px Quality keys: Ctrl+1 or a stray key changed the rating`);
          const want = q0 === 1 ? 3 : 1;
          await p.hover(sel(two[1]));
          await p.keyboard.press(String(want));
          const r = await p.evaluate(([a, b]) => [(DRAFT.quality || {})[a], (DRAFT.quality || {})[b] || 0], two);
          if (r[0] !== want || r[1] !== (await p.evaluate(f => (SAVED.quality || {})[f] || 0, two[1])))
            fails.push(`${w}px Quality keys: the focused photo not rated, or the hovered one was ${JSON.stringify(r)}`);
        }
        await go('photos/review/growth-form');
        const f = await p.evaluate(() => ((document.querySelector('#view .adm-qt') || {}).dataset || {}).f);
        const gf = () => p.evaluate(f => (DRAFT.gf || {})[f] || '', f);
        if (!f) fails.push(`${w}px Growth form keys: no photo`);
        else {
          const g0 = await gf();
          await p.hover(`#view .adm-qt[data-f="${f}"]`);
          await p.evaluate(() => document.activeElement && document.activeElement.blur());
          await p.keyboard.press('M');
          if ((await gf()) !== g0) fails.push(`${w}px Growth form keys: a key set the form of the photo under the mouse, without focus`);
          // A click on a form button redraws the buttons: the tile keeps the focus, so the next key still acts on it.
          await p.click(`#view .adm-qt[data-f="${f}"] .adm-fseg [data-fm="B"]`);
          const kept = await p.evaluate(f => document.querySelector(`#view .adm-qt[data-f="${f}"]`).contains(document.activeElement), f);
          await p.keyboard.press('E');
          const g1 = await gf();
          if (!kept || g1[0] !== 'E')
            fails.push(`${w}px Growth form keys: after a click the tile lost the focus or E missed ${JSON.stringify({kept, g1})}`);
        }
      }
    }
    if (once && run.has('photos')) await timed('photos', photosPart);
    await finish();
  }
  if (ws.includes(1280) && run.has('seal')) await timed('seal', () => sealPart(b, base, fails));
  if (ws.includes(1280) && run.has('seal')) await timed('load', () => loadPart(b, base, fails));
  // The difficulty bands' colours (tokens --rec-* in app.css): five distinct fills, text readable on each (≥ 4.5:1), in
  // light and dark, colour-blind off and on (the admin follows the app's ⚙ Colour-blind, reefid-sync-cvd): green to red,
  // or dark blue to dark orange. Once, at 1280.
  if (ws.includes(1280) && run.has('photos'))
    for (const [theme, cvd, veasy] of [
      ['light', '0', 'rgb(27, 107, 51)'],
      ['dark', '0', 'rgb(31, 115, 55)'],
      ['light', '1', 'rgb(11, 79, 156)'],
      ['dark', '1', 'rgb(31, 95, 174)']
    ]) {
      const c = await b.newContext({viewport: {width: 1280, height: 800}, serviceWorkers: 'block'});
      await c.route(
        u => !u.href.startsWith(base),
        r => r.abort()
      );
      await c.addInitScript(
        ([t, v]) => {
          localStorage.setItem('reefid-sync-theme', t);
          localStorage.setItem('reefid-sync-cvd', v);
        },
        [theme, cvd]
      );
      const q = await c.newPage();
      await q.goto(base + 'admin.html?demo#coral/photos/stats/difficulty');
      await q.waitForFunction(() => typeof recBadge === 'function' && document.querySelector('#view .adm-recscale'), null, {
        timeout: 30000
      });
      const r = await q.evaluate(() => {
        const box = document.createElement('p');
        box.innerHTML = [-2, -0.7, 0, 0.7, 2].map(d => recBadge(d)).join(' ');
        document.getElementById('view').prepend(box);
        const lum = s => {
            const [r, g, b] = s
              .match(/\d+/g)
              .map(Number)
              .map(x => x / 255)
              .map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          },
          ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
        const B = [...box.children].map(x => {
          const st = getComputedStyle(x);
          return {k: x.className, bg: st.backgroundColor, cr: Math.round(ratio(st.backgroundColor, st.color) * 100) / 100};
        });
        box.remove();
        return {B, cvd: document.documentElement.dataset.cvd || '', theme: document.documentElement.dataset.theme || ''};
      });
      const K = r.B.map(x => x.k.replace('adm-rec rec-', ''));
      if (
        K.join() !== 'veasy,easy,mid,hard,vhard' ||
        new Set(r.B.map(x => x.bg)).size !== 5 ||
        r.B.some(x => x.cr < 4.5) ||
        r.B[0].bg !== veasy ||
        (cvd === '1') !== (r.cvd === '1')
      )
        fails.push(`difficulty bands, ${theme}${cvd === '1' ? ', colour-blind' : ''}: ${JSON.stringify(r)}`);
      await c.close();
    }
  await b.close();
  server.close();
  if (out.length) fails.push('Calls left the page in demo mode: ' + [...new Set(out)].slice(0, 5).join(', '));
  if (fails.length) {
    console.error(`Admin demo: ${fails.length} problem(s)\n` + fails.join('\n'));
    process.exit(1);
  }
  const part = slot.partial(PARTS, run, WIDTHS, ws);
  console.log(
    part
      ? 'Admin demo OK' + part + '; nothing sent.'
      : 'Admin demo OK: every tab, view and old address at 390 and 1280 px; at 1280 merge, delete, reports, health, skip, reject, cap, auto-sort, fish auto-sort, retest, publish; nothing sent.'
  );
})().catch(e => {
  console.error(e);
  process.exit(1);
});
