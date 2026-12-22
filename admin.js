// IMR Reef ID: photo curation back-office (admin.html, not linked from the app).
// First, the storage keys under their old names move to their new ones (core.js migrateKeys), the admin's token, draft
// and Undo history included, before anything reads them.
migrateStorage();
migrateRoutes(); // page names and addresses in this device's data under their old form move once (core.js)
// Edits curation.json: per genus, the cover photo, the featured photos of each view (in order),
// hidden photos and photos moved to another view. app.js applies it on top of data.json (applyCuration).
// Saving commits curation.json to the repo through the GitHub API with a fine-grained token. The token is
// kept in this browser only, encrypted with the admin password (the password alone protects nothing else:
// the page is public code, the token is what allows writing).
const REPO = 'ppericard/coral-id-imr',
  BRANCH = 'main',
  FILE = 'curation.json',
  API = `https://api.github.com/repos/${REPO}`;
const VIEWS = [
    ['wide', 'Colony'],
    ['medium', 'Close-up'],
    ['macro', 'Corallites']
  ],
  FEAT = 3,
  SHEET = 6;
// Cap per genus x view: a view with CELL_MAX colonies in the games is full (Candidates swiper, Game coverage; see
// cellFull). Players learn the genus, not the photos: a player at 75% sees ~7 colonies of a genus before its 95%, its
// mastery exam wants 5 photos never seen, and a cap of 20 bound the Colony view of 17 genera (docs/LEARNING.md "Photo
// exposure"). Corals only: fish has no cap. A let only so the admin test can lower it.
let CELL_MAX = 40;
// Game genera first: the genera a game can ask (core.js gameOf: the IMR slate, Millepora, the bonus genera) are the rows
// of Game coverage and Where to look, and their candidates come before any other in Candidates. The other genera of
// data.json "x" are Key-only (Identify > Coral ID Key and their sheet): their cap is what the sheet and the Key show of a
// view, CAP.sheet (6) colonies, and they get no Corallites candidates (nobody uses the Key on a corallite close-up; the
// macro photos already there stay). Set once the data is loaded (load()).
let GAME = new Set();
const isGame = n => GAME.has(n),
  capOf = n => (isGame(n) ? CELL_MAX : CAP.sheet);
const $v = document.getElementById('view'),
  $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
// Dates as toLocaleString([], …) writes them, with one formatter per format: toLocaleString builds a new one at every
// call, thousands of times on a Journey or in Triage. Times are always 24 h ("17:45", never "05:45 PM", whatever the
// browser's language), for narrower columns.
const DTF_O = {
    dm: {day: 'numeric', month: 'short'},
    dmhm: {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'},
    hm: {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}
  },
  DTF = {};
const dateText = (t, k) => {
  const d = new Date(t);
  return isNaN(d) ? 'Invalid Date' : (DTF[k] = DTF[k] || new Intl.DateTimeFormat([], DTF_O[k])).format(d);
};
// Demo mode (admin.html?demo, admin-demo.js): made-up sync data, and its own browser storage ("demo:" keys), so a
// demo never reads or writes a real admin draft, token or Undo history. admin-demo.js is fetched only with ?demo, and
// before the page boots (lazyLoad, below), so the address says it here, not window.ADMIN_DEMO.
const DEMO = !!window.ADMIN_DEMO || /[?&]demo\b/.test((window.location || {}).search || ''),
  SK = k => (DEMO ? 'demo:' + k : k);
const store = {
  get(k, d) {
    try {
      const v = DEMO ? localStorage.getItem(SK(k)) : keyGet(localStorage, k); // the key's old name too while a migration waits (core.js keyGet)
      return v === null ? d : JSON.parse(v);
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      v === null ? localStorage.removeItem(SK(k)) : localStorage.setItem(SK(k), JSON.stringify(v));
      return true;
    } catch (e) {
      return false;
    }
  }
};
// Colour-blind mode as set in the app's ⚙ (app.js, reefid-sync-cvd; the theme comes the same way, admin.html): the admin
// follows it, for right / wrong and the difficulty bands (recBadge: dark blue … dark orange).
try {
  if (localStorage.getItem('reefid-sync-cvd') === '1') document.documentElement.dataset.cvd = '1';
} catch (e) {}
// Candidates not downloaded yet (r: 1) show straight from iNaturalist; tools/fetch_approved.py downloads the ones added.
// A recropped photo keeps its file name: its URL carries the crop (cr) and rewrite count (iv) so no cache serves the old file.
const ver = p => (p.cr || p.iv ? `?c=${(p.cr || []).join('_')}${p.iv ? '.' + p.iv : ''}` : '');
// The site's photos from Cloudflare R2 (core.js PHOTO_BASE) while R2 answers; once an R2 photo failed in this tab, it and
// the next ones come from their online original at a light size, or from the site's img/ for a photo with none (as
// app.js photoFail, core.js photoAway: the photos with an online original are not in img/).
// With PHOTO_BASE '' (R2 switched off), AWAY from the start: the photos with an online original live on R2 only.
let R2 = !!PHOTO_BASE,
  AWAY = !PHOTO_BASE,
  PIDX = null;
const photoIdx = () => (PIDX = PIDX && PIDX.of === DATA ? PIDX : {of: DATA, ...photoIndex(DATA)});
const photoLook = f => photoIdx().f.get(f);
const img = (p, s) =>
  p.r && p.src
    ? p.src.replace('/original.', s ? '/medium.' : '/large.')
    : AWAY && p.src
      ? photoOnline(p.src, s ? 's' : '')
      : `${R2 ? PHOTO_BASE : ''}img/${p.f}${s ? '-s' : ''}.webp${ver(p)}`;
// The rotation baked into the file of the photo whose online original is shown at address u (data.json / fish-game.json
// ro, after its crop: tools/photos.py turn), found as core.js photoCropOf finds its crop: 90, 180 or 270, else 0 (none, a
// photo still remote, any other address). Here, not in core.js: the sheet script holds a copy of core.js (rule D3).
const photoRoOf = u => {
  const p = typeof u === 'string' && photoIdx().src.get(u.replace(/#.*$/, '').replace(/\/(?:small|medium|large)\.(\w+)$/, '/original.$1'));
  return p && !p.r ? rotNorm(p.ro) : 0;
};
// When R2 is given up: the app's rule (app.js, docs/decisions/2026-11-21-r2-given-up-after-three.md), the same text in
// both files (tests/r2out.test.js keeps them equal and runs the admin's too): with no service worker, a photo that still
// fails on R2 after its retry falls back on its own; R2 is given up for the visit (r2Out) once R2_OUT different photos
// failed so in a row, no photo loaded from R2 in between. A photo counts once; R2MISS: the files that failed so, not
// asked from R2 once more.
// RULE-BEGIN
const R2_OUT = 3;
const R2MISS = new Set(),
  R2RUN = new Set();
const r2File = u => photoLocal(String(u || '')).replace(/[?#].*$/, '');
const r2Missed = u => photoOnR2(u) && R2MISS.has(r2File(u));
const r2Failed = u => {
  const x = photoFileOf(u);
  if (!x || !photoOnR2(u)) return;
  R2MISS.add(r2File(u));
  R2RUN.add(x.f.replace(/-x$/, ''));
  if (R2 && R2RUN.size >= R2_OUT) r2Out();
};
const r2Loaded = u => photoOnR2(u) && R2RUN.clear();
// RULE-END
const r2Out = () => ((R2 = false), (AWAY = true));
document.addEventListener('load', e => e.target instanceof HTMLImageElement && r2Loaded(e.target.currentSrc), true);
document.addEventListener(
  'error',
  e => {
    if (!(e.target instanceof HTMLImageElement)) return;
    // The published crop and rotation, baked into the site's files, drawn on the original (core.js photoCropOf;
    // photoRoOf, turned by rotFit once it loads); crSrc draws them on the next renders (AWAY).
    // Under a service worker, as app.js away: only this photo moves, and the tab keeps asking R2, where the worker keeps
    // its offline copies (and has retried R2 already).
    const sw = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
    const away = i => {
      const was = i.currentSrc || i.getAttribute('src');
      if (!photoFallback(i, photoLook)) return false;
      if (!sw) r2Failed(was);
      const u = i.getAttribute('src') || '',
        c = photoCropOf(u, photoIdx()),
        ro = photoRoOf(u);
      if (c && !i.style.getPropertyValue('object-view-box')) i.style.setProperty('object-view-box', c);
      if (ro && !i.dataset.rot) i.dataset.rot = ro;
      return true;
    };
    // R2 once more first (core.js photoRetry: a passing error), then the online original or the site.
    if ((!sw && !r2Missed(e.target.currentSrc || e.target.getAttribute('src')) && photoRetry(e.target, away)) || away(e.target))
      e.stopImmediatePropagation();
  },
  true
);
// A draft rotation drawn on a preview (crSrc's data-rot): turned by CSS once the photo has loaded, and again when its
// box changes size. A tile's photo (object-fit cover) gets its box swapped before it is turned, so it covers the tile as
// the turned file will (autosort.js rotCover; the tile clips it, its shape kept in data-ra); a whole photo (the lightbox,
// the swiper) is scaled to stay whole (rotScale). The files themselves are turned at Publish (tools/photos.py turn).
const ROTRO =
  typeof ResizeObserver === 'undefined'
    ? null
    : new ResizeObserver(E =>
        E.forEach(e => (e.target.dataset.rot ? [e.target] : e.target.querySelectorAll(':scope > img[data-rot]')).forEach(rotFit))
      );
function rotFit(i) {
  const P = i.parentElement;
  if (!i.isConnected || !P) return ROTRO && (ROTRO.unobserve(i), P && ROTRO.unobserve(P));
  const r = rotNorm(i.dataset.rot);
  if (getComputedStyle(i).objectFit === 'cover') {
    // The image's slot, measured once before its box is swapped: a tile's photo fills its box and then follows the
    // tile's width; a fixed-size thumbnail that shares its parent (a family's in the sidebar grid, 44 x 33, beside its
    // text) keeps its own width (sw), or the parent's width would blow it up over the text.
    if (!+i.dataset.ra && i.clientWidth && i.clientHeight) {
      i.dataset.ra = i.clientWidth / i.clientHeight;
      if (Math.abs(i.clientWidth - P.clientWidth) > 1) i.dataset.sw = i.clientWidth;
    }
    const bw = +i.dataset.sw || P.clientWidth,
      v = +i.dataset.ra && rotCover(bw, bw / +i.dataset.ra, r);
    // Upright or half a turn: the box stays as it is (rotCover null), the photo is turned in it, the same cover cut (a
    // 180° draft shows turned on the tiles too).
    if (!(r % 180)) {
      Object.assign(i.style, {width: '', height: '', maxWidth: '', margin: '', transform: r ? `rotate(${r}deg)` : ''});
      return;
    }
    if (!v) return;
    Object.assign(i.style, {
      width: v.w + 'px',
      height: v.h + 'px',
      maxWidth: 'none',
      margin: `${v.mv}px ${v.mh}px`,
      transform: `rotate(${r}deg)`
    });
    if (!+i.dataset.sw) P.style.overflow = 'hidden';
    return;
  }
  // The photo's shape as shown: its crop (object-view-box inset) taken off its natural size.
  const m = (i.style.getPropertyValue('object-view-box') || '').match(/inset\(([\d.]+)% ([\d.]+)% ([\d.]+)% ([\d.]+)%\)/),
    [t, rr, b, l] = m ? m.slice(1).map(x => x / 100) : [0, 0, 0, 0],
    ia = i.naturalWidth && i.naturalHeight ? (i.naturalWidth * (1 - l - rr)) / (i.naturalHeight * (1 - t - b)) : 0,
    k = rotScale(i.clientWidth, i.clientHeight, r, ia);
  i.style.transform = r ? `rotate(${r}deg)${k !== 1 ? ` scale(${+k.toFixed(4)})` : ''}` : '';
}
document.addEventListener(
  'load',
  e => {
    const i = e.target;
    if (!(i instanceof HTMLImageElement) || !i.dataset.rot) return;
    rotFit(i);
    if (ROTRO) [i, i.parentElement].forEach(x => x && ROTRO.observe(x));
  },
  true
);
const clone = o => JSON.parse(JSON.stringify(o));
// The page's address without its filter (after '?', split off before decoding: hashQuery), decoded; a malformed
// %-escape never throws. A name in it is the last segment, so a '/' in a player's name stays in it.
const hashNow = () => {
  const h = location.hash.slice(1).split('?')[0];
  try {
    return decodeURIComponent(h);
  } catch (e) {
    return h;
  }
};
const same = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);
// merge3 (three-way merge of a draft onto the latest published curation) and mergeOld live in core.js.
// Re-base the draft (and every Undo/Redo step) onto a newer published curation.
// Returns the paths where the draft replaced a choice published from elsewhere (see merge3).
// merge3, then each report's status kept whole (reports.js repsReconcile: Done and Stand-by / Dismissed live in two maps),
// then the draft's emptied content node maps put back (admin-content.js contentShells: a Restore's {} outlives every
// merge before Publish).
const mergeCur = (base, mine, theirs, conf) => {
  const m = repsReconcile(base, mine, merge3(base, mine, theirs, conf));
  return typeof contentShells === 'function' ? contentShells(mine, m) : m;
};
function rebase(next) {
  const base = SAVED,
    f = d => mergeCur(base, d, next),
    conf = [];
  DRAFT = mergeCur(base, DRAFT, next, conf);
  DRAFT.genera = DRAFT.genera || {};
  HIST = HIST.map(x => JSON.stringify(f(JSON.parse(x))));
  FUT = FUT.map(x => JSON.stringify(f(JSON.parse(x))));
  SAVED = clone(next);
  SAVED.genera = SAVED.genera || {};
  unitRefresh();
  snap = JSON.stringify(DRAFT);
  memoReset();
  if (TOKEN) {
    if (DW) DW.base();
    putDraft();
    keepHist();
  }
  return conf;
}
// "genera > Acropora > feat > wide" → "Acropora featured Colony"; top-level maps → "quality of acropora-…".
const confName = p => {
  const V = Object.fromEntries(VIEWS),
    W = {
      feat: 'featured',
      cover: 'cover',
      hide: 'hidden photos',
      move: 'view moves',
      add: 'added photos',
      out: 'not this genus',
      lv: 'zooms',
      ok: 'validation'
    };
  return p[0] === 'genera'
    ? [p[1], ...p.slice(2).map(x => V[x] || W[x] || x)].filter(Boolean).join(' ')
    : p.length > 1
      ? `${p[0]} of ${p[1]}`
      : p[0];
};
const confNote = c =>
  !c.length
    ? ''
    : ` Your choice replaced the one published from elsewhere for ${c.slice(0, 3).map(confName).join(', ')}${c.length > 3 ? ` and ${c.length - 3} more` : ''}.`;

let SHOWN_COVER = null,
  SUG = {},
  DUPS = [],
  FU0,
  PICKS = {},
  PHOTOS = {},
  GONE = {}, // data/excluded.json photos: the records the Publish archived for the photos Pierre excluded (admin-nodephotos.js npExcluded)
  PRES = {}, // data/presence.json sp: each photo species confirmed in the Philippines or not (tools/coral_presence.py)
  NAMES = {}, // data/names.json, the first subject's section: former names and iNaturalist spellings (tools/taxonomy.py; presence.js nameFlag)
  NAMEJ = {}, // data/names.json by subject id: every subject's section (nameTag)
  FISHA = null, // the tree subject in force's entries and photos, for its reports (fishAdmin; UNITA's, by subject)
  KNOWN = new Set(),
  DATA,
  SAVED = {v: 1, genera: {}},
  SHA = null,
  DRAFT,
  TOKEN = null,
  cur = null,
  AUTOQ = {},
  AUTOF = {};
// A coral genus's record by its unit id: a genus of data.json or an extra one (data.json x, merged into DATA.gen when the
// admin starts). With reg (a subject's registry), the one read of a subject's units by an id: the admin never takes a unit
// id for its name or builds one from a name (docs/reviews/2026-11-23-one-id-scheme.md §3 step 1; tests/idspell.smoke.js).
const GX = n => DATA.gen[n];
// A unit's label (core.js unitLabel, the app's: REE-430): this file only finds the unit's record, a coral genus's (its key
// stands for its name until the corals' records name their genera; its label is a scientific name, never plain), else a unit
// of subject S's registry once read (unitAdmin; reports.js unitRecOf), else of the subject on screen's, else of any registry
// read: the fish and the sea slugs spell their unit ids alike (f:, g:, s:), so the subject an id is taken for (unitSubj: the
// first whose prefix fits) is not always its own. unameT: its text, a unit no registry names showing its id as it is, as the
// game does. uname: its HTML, in italics for a scientific name only (a fish family's common name is upright).
const ulabel = (n, S = ASUBJ) => {
  const g = GX(n);
  if (g && g.name) return unitLabel(g, n, false);
  for (const R of [unitRegOf(S), unitRegOf(ASUBJ), ...Object.values(UNITA)]) {
    const rec = unitRecOf(R, n); // a registry read from files: a tree subject's, whose units have names of their own
    if (rec) return unitLabel(rec, n, true);
  }
  return unitLabel(null, n, false);
};
const unameT = (n, S) => ulabel(n, S).text;
const uname = (n, S) => {
  const l = ulabel(n, S);
  return unitLabelIn(l, esc(l.text));
};
// The tree subjects (core.js SUBJECTS with their own part of curation.json and sheets at several ranks, never named: rule
// S1), and the one in force (FISHS, TK its part's key: SUBJECTS admin.cur): the one on screen when it is one, else the last
// one on screen, as the app's tree in force (app.js treeAt; treeIn below). Photos › Tree, the photo tools (fishTile,
// bindFishTiles), the family pages' data (FISHC, fishLoad) and the registry of its reports (FISHA, fishAdmin) are the one
// in force's, and every read or write of "its part" is DRAFT[TK].
// The auto-sort's subject (SUBJECTS admin autosort; AK its part's key): its part is stamped and sorted at each load,
// whatever the subject on screen (autoWhen, fishAutoRun).
const TREES = SUBJECTS.filter(S => S.admin.cur && S.sheets),
  ASORT = TREES.find(S => S.admin.autosort) || null,
  AK = ASORT ? ASORT.admin.cur : '';
let FISHS = TREES[0] || null,
  TK = FISHS ? FISHS.admin.cur : '';
// Photo quality: 3 good, 2 fair, 1 poor (material for a realistic mode). First ratings come from quality.json
// (tools/photo_quality.py, rough on purpose); the admin's corrections live in curation.json "quality" {f: level}.
const QUAL = [
  [3, 'Good'],
  [2, 'Fair'],
  [1, 'Poor']
];
// Automatic rating: never Poor for an IMR lecture photo (as autoQ in app.js); only the admin's own rating can say Poor.
const autoQ = f => {
  const a = AUTOQ[f] || 2;
  return a === 1 && /^imrl?-/.test(f) ? 2 : a;
};
const qOf = f => (DRAFT.quality || {})[f] || autoQ(f),
  qSet = f => !!(DRAFT.quality || {})[f];
// Every click is saved at once as a draft in this browser (it survives a reload or closing the tab);
// Publish sends the draft to the public site.
let draftAt = null;
// No button ever clears several choices at once: Undo (or Ctrl+Z) steps back one click at a time, within this visit.
// Redo (or Ctrl+Shift+Z / Ctrl+Y) steps forward again; a new click clears the redo steps.
let HIST = [],
  FUT = [],
  snap = null;
// The Undo steps survive a reload of this tab: kept in sessionStorage (this tab only, gone when it closes; the last 60
// steps), with the draft they lead to, so another tab's draft never picks them up. As many of the latest steps as fit in
// HIST_ROOM characters, under the ~5 million a tab's sessionStorage takes (60 steps of a 1.3-million-character curation
// would be 80 million, always refused). Each step is encoded once (stepJson) and the record is joined from them: the
// same JSON as JSON.stringify({snap, hist, fut}).
const HKEY = SK('reefid-admin-undo'),
  HIST_ROOM = 4.5e6;
const histJson = (now, hist, fut, room = HIST_ROOM) => {
  const s = JSON.stringify(now),
    take = L => {
      const out = [];
      for (let i = L.length - 1; i >= 0 && out.length < 60; i--) {
        const j = JSON.stringify(L[i]);
        if (j.length + 1 > room) break;
        room -= j.length + 1;
        out.unshift(j);
      }
      return out;
    };
  room -= s.length + 30;
  const h = take(hist),
    f = take(fut);
  return `{"snap":${s},"hist":[${h.join(',')}],"fut":[${f.join(',')}]}`;
};
// Written once the clicks pause (HIST_WAIT ms after the last one), and at once when the page is hidden or left (a reload
// fires pagehide), so a run of quick clicks writes it once (a write of millions of characters takes a tenth of a second
// on a desktop, more on a phone); the draft itself (putDraft) is still saved at every click.
const HIST_WAIT = 1500;
let histT = null;
const histWrite = () => {
  clearTimeout(histT);
  histT = null;
  if (!TOKEN) return;
  try {
    sessionStorage.setItem(HKEY, histJson(snap, HIST, FUT));
  } catch (e) {}
};
const keepHist = () => {
  if (!TOKEN) return;
  clearTimeout(histT);
  histT = setTimeout(histWrite, HIST_WAIT);
};
addEventListener('pagehide', () => histT && histWrite());
document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && histT && histWrite());
// Read-only (no token): clicks stay in this tab only, nothing is kept as a draft.
// auto: a save nobody clicked (the startup import of the site's flags, importFlags; the auto-sorts, saveRun). Any other
// save is the admin's action (ACTED), from which on a background run is no Undo step of its own (saveRun).
// docs/decisions/2026-11-21-undo-background-run.md.
let ACTED = false;
function saveDraft(auto = false) {
  if (!auto) ACTED = true;
  memoReset();
  sweepFlags();
  if (snap !== null) {
    autoWhen();
    HIST.push(snap);
  }
  ANSWER = null; // read by this save only
  if (HIST.length > 300) HIST.shift();
  FUT = [];
  snap = JSON.stringify(DRAFT);
  if (ASIG) ASIG_OF = snap;
  if (!TOKEN) return;
  putDraft();
  draftAt = new Date();
  keepHist();
}
// What a background run changed (run: the draft now, against before: the draft it started from), laid onto one Undo or
// Redo step (onto), photo by photo. A run decides whole photos: its entries for one photo (an add, a rejection `seen`
// under the photo's own name or its check key CK, an exclusion, a rating, its log line) are its decision on that photo.
// They are laid onto the step only when the step holds exactly what before held for that photo, in every map the run
// touched; else the step keeps the admin's own decision on it (an Add he made, then undid, stays an Add when redone).
// A map the step lacks is made for the run's entries (undoing the click that made it keeps them), and a map the run
// empties stays {} (merge3 reads a missing map as removed).
const photoOfKey = k => String(k).replace(/^cand:/, ''); // CK's inverse
const layDiff = (B, R, path = [], out = []) => {
  const O = o => !!o && typeof o === 'object' && !Array.isArray(o),
    J = v => JSON.stringify(v === undefined ? null : v);
  new Set([...Object.keys(B || {}), ...Object.keys(R || {})]).forEach(k => {
    const b = (B || {})[k],
      r = (R || {})[k];
    if (J(r) === J(b)) return;
    if (O(r) && (O(b) || b === undefined)) layDiff(b, r, [...path, k], out);
    else out.push({path: [...path, k], v: r});
  });
  return out;
};
// Everything the draft D holds under a key naming one of the photos P, whatever map it sits in: {photo: {path: value}}.
const layLeaves = (D, P) => {
  const out = {},
    walk = (o, path) =>
      Object.keys(o).forEach(k => {
        const v = o[k],
          p = [...path, k],
          f = photoOfKey(k);
        if (P.has(f)) (out[f] = out[f] || {})[JSON.stringify(p)] = v;
        else if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, p);
      });
  if (D && typeof D === 'object') walk(D, []);
  return out;
};
// The photo a change is about: the last key of its path naming one of the photos P, else none.
const layPhoto = (path, P) => {
  for (let i = path.length - 1; i >= 0; i--) if (P.has(photoOfKey(path[i]))) return photoOfKey(path[i]);
  return null;
};
// In place: T is the step's own fresh copy (saveRun parses each step), so no map is copied (Codex on #1408: copying
// fish.add, 5,803 entries, at every leaf froze the page for seconds).
const layPut = (T, path, v) => {
  let o = T;
  for (let i = 0; i < path.length - 1; i++) {
    const k = path[i];
    if (!(o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]))) o[k] = {};
    o = o[k];
  }
  if (v === undefined) delete o[path[path.length - 1]];
  else o[path[path.length - 1]] = v;
};
// The run's change (layPlan, once per run), laid onto each step (layRun). The photos it decided are those of its log
// lines (an auto map's day: {photo: code}, autosort.js: the corals' auto, the tree subject's part's auto); a change about
// none of them (a counter, a stamp) is laid key by key: only where the step holds what before held.
const layPlan = (before, run) => {
  const D = layDiff(before, run),
    P = new Set();
  D.forEach(d => {
    const i = d.path.lastIndexOf('auto');
    if (i >= 0 && d.path.length > i + 2) P.add(photoOfKey(d.path[i + 2]));
  });
  const by = {},
    rest = [];
  D.forEach(d => {
    const f = layPhoto(d.path, P);
    if (f) (by[f] = by[f] || []).push(d);
    else rest.push(d);
  });
  return {by, rest, P, was: layLeaves(before, P), before};
};
const layAt = (o, path) => path.reduce((x, k) => (x && typeof x === 'object' ? x[k] : undefined), o);
// onto: the step's own fresh copy, changed in place and returned.
const layRun = (plan, onto) => {
  const out = onto || {},
    has = layLeaves(out, plan.P),
    J = o => JSON.stringify(Object.entries(o || {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))),
    V = v => JSON.stringify(v === undefined ? null : v);
  Object.entries(plan.by).forEach(([f, L]) => {
    if (J(has[f]) !== J(plan.was[f])) return; // the step's own decision on this photo stays
    L.forEach(d => layPut(out, d.path, d.v));
  });
  plan.rest.forEach(d => V(layAt(out, d.path)) === V(layAt(plan.before, d.path)) && layPut(out, d.path, d.v));
  return out;
};
// An auto-sort's run saved (autoRun, fishAutoRun). Before the admin's first action of this visit (ACTED): one Undo step,
// as at every load. After it, the run lands among his steps: it is laid onto every Undo and Redo step (layRun) and onto
// the draft, and is no step of its own, so Undo and Redo move his clicks only and never take the run back (its decisions
// are taken back one by one: Auto › Undo).
function saveRun() {
  if (!ACTED || snap === null) return saveDraft(true);
  memoReset();
  const plan = layPlan(JSON.parse(snap), DRAFT),
    lay = L =>
      L.map(x => {
        const m = layRun(plan, JSON.parse(x));
        m.genera = m.genera || {};
        return JSON.stringify(m);
      });
  HIST = lay(HIST);
  FUT = lay(FUT);
  snap = JSON.stringify(DRAFT);
  if (!TOKEN) return;
  putDraft();
  draftAt = new Date();
  keepHist();
}
let draftLost = false,
  UPDATED = false; // a new version took over in the background (see the init: reloads at the next calm moment)
// The first install also takes over: that one is no update; any takeover after it is (a tab first opened before any
// version was installed, then left open, still gets the next ones). Listened to from the first line, as in app.js, so a
// version taking over while the admin loads is not missed and the tab does not keep the old code.
if ('serviceWorker' in navigator) {
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (had) UPDATED = true;
    had = true;
  });
}
// The draft lives in IndexedDB (admin-draft.js; model B of the sign-out seal, docs/ARCHITECTURE.md): DW is this tab's
// side of the store, opened at the start (draftOpen). Two admin tabs in one browser share the draft: each write takes in
// the draft another tab stored since, merged onto this one against the draft both started from
// (core.js mergeTabs), in the same transaction as the write, so neither tab erases the other's clicks, even when both
// click before hearing of each other. A BroadcastChannel tells the other tabs a write happened, so they take it in at once
// (a hint only: the next write takes it in anyway). One Undo step brings back this tab's draft as it was before.
const TAB = Math.random().toString(36).slice(2, 8);
let DW = null,
  DCH = null;
// The draft written (a click, Undo, a rebase): in the background, one write at a time, the clicks made meanwhile in the
// next. A write that failed (storage full) sets draftLost; leaving the page then warns, and so it does while one is on
// its way (draftBusy).
function putDraft() {
  if (!DW) return;
  DW.sync().then(r => {
    if (r.refused) return;
    draftLost = !!r.err;
    if (r.took && r.took.changed) {
      render();
      toast('Clicks made in another admin tab are in.', 3500, true);
    }
  });
}
const draftBusy = () => draftLost || !!(DW && (DW.busy || DW.lost));
function step(from, to, msg) {
  if (!from.length) return toast(msg[0]);
  to.push(snap);
  snap = from.pop();
  DRAFT = JSON.parse(snap);
  memoReset();
  if (TOKEN) {
    putDraft();
    draftAt = new Date();
    keepHist();
  }
  render();
  toast(msg[1]);
}
// When the admin answers a Check or corrects an auto decision, the time goes into its log code (autosort.js autoStamp),
// so the agreement window follows the order of the answers. Found by comparing the answers per photo with those of the
// draft before this click (snap; recomputed only when undo, redo or another tab changed it).
let ASIG = null,
  FSIG = null,
  FSIG_F = null, // the fish part FSIG was read from (below)
  ASIG_OF = null,
  // The photo whose Check card the admin is answering: Add, Reject, Not this and × (Remove) on the card set it just before their
  // one draft save, the one writer of a Check's answered state (autosort.js autoAnswer; a rating, form or crop set on the
  // card, a load, a time never answer it: docs/decisions/2026-12-10-check-into-play.md).
  ANSWER = null;
// The fish answers the same way, in the fish part (autosort.js treeStamp; FSIG the admin's keep per fish photo, as ASIG): a
// Remove, × or Not this on a photo the fish auto-sort put in play (Photos › Tree) is timed. A click that left the fish
// part as it was (the same object: the admin never writes into it, every change makes a new one,
// tests/adminclick.test.js) has the same keeps, so treeStamp finds nothing to time and FSIG stays: both skipped (some
// 80 ms of every click on a desktop, the fish part being most of the curation).
function autoWhen() {
  if (ASIG_OF !== snap) {
    const S = JSON.parse(snap);
    ASIG = autoSigs(S);
    FSIG = treeSigs((S || {})[AK]);
    FSIG_F = null;
    ASIG_OF = snap;
  }
  const t = Date.now() / 1000,
    same = !!DRAFT[AK] && DRAFT[AK] === FSIG_F,
    A = autoStamp(DRAFT, ASIG, t),
    FA = DRAFT[AK] && !same && treeStamp(DRAFT[AK], FSIG, t);
  if (A) DRAFT.auto = A;
  const AA = ANSWER && autoAnswer(DRAFT, ANSWER, t);
  ANSWER = null;
  if (AA) DRAFT.auto = AA;
  if (FA) DRAFT[AK] = {...DRAFT[AK], auto: FA};
  ASIG = autoSigs(DRAFT); // of the draft saveDraft is about to keep as snap
  if (!same) {
    FSIG = treeSigs(DRAFT[AK]);
    FSIG_F = DRAFT[AK];
  }
}
const untimed = L => Object.fromEntries(Object.entries(L).map(([f, c]) => [f, String(c).replace(/@[0-9a-z]+$/, '')]));
const undo = () => step(HIST, FUT, ['Nothing to undo.', 'Undone.']),
  redo = () => step(FUT, HIST, ['Nothing to redo.', 'Redone.']);
const qChanged = () => !same(DRAFT.quality || {}, SAVED.quality || {});
// "Bad photo" flags the admin raised on the site (flag.js, localStorage 'reefid-photo-flags'): curation.json "flag"
// {f: {genus, view, where, at}}. Triage lists them; "Done" removes one (one at a time, never in bulk).
const flChanged = () => !same(DRAFT.flag || {}, SAVED.flag || {});
// Suggestions from the outside judging agent (data/suggest.json, tools/judging_import.py): Triage lists them one at a time.
// Accept runs the normal action (move, Not this genus › Look-alike comparison, exclude, hide, add; never another genus:
// the pass judges no identity, autosort.js visualOnly); "Several corals" keeps the photo off games
// (curation.json "use" {f: 'ref'}); Dismiss is remembered in curation.json "seen" {kind:f: 1} so it never comes back.
// seen holds three kinds: 'cand:f' (Candidates), 'rep:<id>' (a player's report Done) and the rest (Triage).
const seenKind = k => (k.startsWith('cand:') ? 'cand' : k.startsWith('rep:') ? 'rep' : '');
const seenOf = (o, kind) => Object.fromEntries(Object.entries(o.seen || {}).filter(([k]) => seenKind(k) === kind));
const sgChanged = () => !same(seenOf(DRAFT, ''), seenOf(SAVED, '')) || !same(DRAFT.use || {}, SAVED.use || {});
// Candidates rejected in the Candidates view: curation.json "seen" {'cand:f': 1}. Only a "reviewed" mark: the photo stays a candidate.
const cdChanged = () => !same(seenOf(DRAFT, 'cand'), seenOf(SAVED, 'cand'));
// The players' reports' statuses (To do › Reports; reports.js): Done is seen 'rep:<id>' (the player is thanked),
// Stand-by and Dismissed curation.json "reps" {id: 'wait'|'drop'} (never thanked).
const rpChanged = () => !same(seenOf(DRAFT, 'rep'), seenOf(SAVED, 'rep')) || !same(DRAFT.reps || {}, SAVED.reps || {});
// The reports whose status the draft changed (Publish's summary).
const repsChangedN = () =>
  [...new Set([DRAFT, SAVED].flatMap(c => [...Object.keys(c.reps || {}), ...Object.keys(seenOf(c, 'rep')).map(k => k.slice(4))]))].filter(
    id => repStatus(DRAFT, id) !== repStatus(SAVED, id)
  ).length;
// Each flag goes to its subject's part of the curation (flag.js s, core.js SUBJECTS admin.cur; a flag without one came
// from the corals, the only subject flagged before), under its id there (fish: core.js treePid), never to another's.
// curKey: the key of subject S's part ('' for the corals, whose part is the top level).
const curPart = (C, S) => (curKey(S) ? C[curKey(S)] || {} : C),
  curKey = S => S.admin.cur || '';
// Subject S's part of the curation C changed in place by fn (its part in, a new part out): a subject's own part replaced,
// the corals' top-level keys written over (fn never removes a top-level key). The flags, a review answer's correction.
function partEdit(C, S, fn) {
  const k = S.admin.cur;
  if (k) C[k] = fn(C[k] || {});
  else Object.assign(C, fn(C));
}
const flagsOf = (C, S = ASUBJ) => curPart(C, S).flag || {};
// The flags go into the draft through the out door (idin.js doorOut): a flag's unit is kept in the form curation.json holds.
function flagsSet(C, S, F) {
  partEdit(C, S, P => ({...P, flag: doorOut({flag: F}, S.id, SAVED).flag}));
}
// A flag is a task only while its photo is in play and still exists (Pierre, 2026-11-20: "Si je supprime une photo,
// pourquoi je dois encore cliquer sur Done pour évacuer le warning?"). Stale: the photo left play (flagGone: Remove, ×,
// Not this, a count that takes it out), or, once the subject's data are read, it is in no data at all (the cards that
// read "missing"). Never judged "missing" before the data are read (the fish's arrive after the page).
function flagStale(C, S, key, fl) {
  const P = curPart(C, S),
    k = (fl && fl.file) || key;
  if (flagGone(C, P, key, fl)) return true;
  // the corals' part is the curation itself; a subject's own part is read through its registry, once read
  if (P !== C) {
    const R = unitRegOf(S);
    return !!R && !R.ph[k] && !unitPhOf(k);
  }
  // KNOWN holds every photo name of data.json (comparison images and lecture photos included), empty until it is read
  return KNOWN.size > 0 && !KNOWN.has(key) && !PHOTOS[key] && !allPhotos().some(p => p.f === key);
}
// The flags of subject S that are tasks: [key, flag].
const flagsOpen = (C, S = ASUBJ) => Object.entries(flagsOf(C, S)).filter(([k, fl]) => !flagStale(C, S, k, fl));
// Every click's save drops the stale flags of the subject on screen only (one Undo step with the click: the snapshot taken
// after); another subject's part of the draft never moves with this one's tools.
function sweepFlags() {
  try {
    const S = ASUBJ,
      F = flagsOf(DRAFT, S),
      keep = flagsOpen(DRAFT, S);
    if (keep.length < Object.keys(F).length) flagsSet(DRAFT, S, Object.fromEntries(keep));
  } catch (e) {
    // the data are not read yet (a save before the page is drawn): nothing to judge
  }
}
function importFlags() {
  // The app records the unit as it spells it (the scheme's, for a switched subject: app.js treePhoto); the admin holds the
  // old ids and curation.json keeps them, so the list comes in through the in door (idin.js doorIn) and goes into the draft
  // through the out door (flagsSet), each with its flag's subject.
  const L = store.get('reefid-photo-flags', []);
  if (!L || !L.length) return 0;
  let n = 0;
  L.forEach(x => {
    if (!x || !x.f) return;
    const S = subjectOf(x.s),
      F = flagsOf(DRAFT, S);
    if (F[x.f]) return;
    const {f, s, ...rest} = x;
    flagsSet(DRAFT, S, {...F, [f]: doorIn(rest, S.id)});
    n++;
  });
  store.set('reefid-photo-flags', null);
  if (n) saveDraft(true);
  return n;
}
// Excluded photos (curation.json "exclude" {f: reason}): unusable for good (a person, a drawing, AI…). Unlike Hide,
// which is a per-genus editorial choice, exclusion removes the photo from every genus, game and candidate list,
// and import scripts skip it so it never comes back. The Tree's Excluded lists (on a genus's page) show them, to restore one.
const excl = f => (DRAFT.exclude || {})[f];
const xChanged = () => !same(DRAFT.exclude || {}, SAVED.exclude || {});
const mtChanged = () => !same(DRAFT.mont || {}, SAVED.mont || {});
// The points to handle (curation.json "points", To do › Points).
const ptChanged = () => !same(DRAFT.points || {}, SAVED.points || {});
// The answers to the review sets (curation.json "review", To do › Reviews; reviews.js), and how many items they changed.
const rvChanged = () => !same(DRAFT.review || {}, SAVED.review || {}),
  rvChangedN = () =>
    [...new Set([...Object.keys(DRAFT.review || {}), ...Object.keys(SAVED.review || {})])].reduce(
      (n, s) => n + nDiff((DRAFT.review || {})[s], (SAVED.review || {})[s]),
      0
    );
// The content editor's edits (curation.json content in each subject's part: core.js contentOf; the fish's under fish, so
// also a fish curation change), compared as published (contentOut: an emptied map is no change).
const coChanged = () => SUBJECTS.some(S => !same(contentOut(contentOf(DRAFT, S)), contentOut(contentOf(SAVED, S))));
// Publish's count of them, per subject and rank of their node (fuRankOf: from SUBJECTS sheets): "2 fish family sheet edits";
// the structure apart (design note v2, step 4): "1 fish circle edit", "2 fish look-alike pair edits".
function contentSummary() {
  return SUBJECTS.filter(S => S.content).flatMap(S => {
    const A = contentOut(contentOf(DRAFT, S)),
      B = contentOut(contentOf(SAVED, S)),
      a = A.nodes || {},
      b = B.nodes || {},
      n = {};
    let nc = 0;
    new Set([...Object.keys(a), ...Object.keys(b)]).forEach(id =>
      new Set([...Object.keys(a[id] || {}), ...Object.keys(b[id] || {})]).forEach(s => {
        if (same((a[id] || {})[s], (b[id] || {})[s])) return;
        if (s === CIRCLE_SLOT && S.structure && S.structure.circle) return nc++;
        const r = fuRankOf(S, id);
        n[r] = (n[r] || 0) + 1;
      })
    );
    const w = S.what.toLowerCase();
    return [
      ...Object.keys(S.content)
        .filter(r => n[r])
        .map(r => [n[r], `${w} ${r} sheet edit`]),
      [nc, `${w} circle edit`],
      [nDiff(A.pairs, B.pairs), `${w} look-alike pair edit`]
    ].filter(([c]) => c);
  });
}
// Whether the draft changes a subject's circles or look-alike pairs since the published file (admin-content.js
// structChanged): its Publish confirms once that it changes every player's path and progress (design note v2, section 6;
// rule A2: a site-wide action confirms).
const stChanged = () =>
  typeof structChanged === 'function' && SUBJECTS.some(S => S.structure && structChanged(contentOf(DRAFT, S), contentOf(SAVED, S)));
const ST_PUBLISH =
  "This changes the circles or look-alike pairs: every player's path and progress change with it (their progress is recalculated from their answers).";
// Lead photos of the growth-form tiles on the Coral ID Key start (curation.json "tile" {form letter: [f, ...]}, at most
// 3, in click order): set with 📌 in the Growth form view. A pinned photo leads its IMR form's tile and the Coral ID Key
// tile that starts from that form (Br → Branching, En → Thin plates and crusts, Ma → Massive, Sm → Columns,
// Mu → Solitary); the tile's other places stay automatic. One click pins or unpins; a 4th pin drops the oldest.
const TILE_MAX = 3,
  tileOf = c => (DRAFT.tile || {})[c] || [],
  tlChanged = () => !same(DRAFT.tile || {}, SAVED.tile || {});
function togglePin(f, c) {
  const T = {...(DRAFT.tile || {})},
    L = (T[c] || []).filter(x => x !== f);
  if (L.length === (T[c] || []).length) {
    L.push(f);
    if (L.length > TILE_MAX) L.shift();
  }
  if (L.length) T[c] = L;
  else delete T[c];
  DRAFT.tile = T;
  saveDraft();
}
// Crops (curation.json "crop" {f: [left, top, right, bottom]} as fractions of the photo): set in the Candidates view;
// tools/fetch_approved.py applies them when it downloads the photo (and redoes it if the crop changes).
const crOf = f => (DRAFT.crop || {})[f],
  crChanged = () => !same(DRAFT.crop || {}, SAVED.crop || {});
// Rotations (curation.json "rot" {f: 90 | 180 | 270} degrees clockwise): set in the crop editor,
// applied to the files at Publish after the crop (tools/photos.py turn; autosort.js rotNorm, rotSet).
const roOf = f => rotNorm((DRAFT.rot || {})[f]),
  roChanged = () => !same(DRAFT.rot || {}, SAVED.rot || {});
// The Crop button is on for a photo cropped or turned.
const crOn = f => !!(crOf(f) || roOf(f));
const snChanged = () => !same(DRAFT.single || {}, SAVED.single || {});
// A photo's src and its draft crop as a preview (object-view-box). A downloaded photo's local file already has the
// published crop in it (data.json "cr", tools/fetch_approved.py): shown as is while the draft keeps that crop, and the
// original (iNat) with the draft crop as soon as the draft differs (a crop laid over a file cropped already is wrong).
// A candidate's suggested crop (data/suggest.json cand c, the judging pass): shown on it until it is added, then written to
// the admin's crops (ACT.addc), where it changes as any crop. The admin's own crop, or Full photo ([0, 0, 1, 1]), wins.
const sugCrop = p => (p && p.j && p.j.c && !crOf(p.f) ? p.j.c : null);
// A crop [l, t, r, b] as object-view-box's inset(top right bottom left).
const vbox = c =>
  `inset(${+(c[1] * 100).toFixed(1)}% ${+((1 - c[2]) * 100).toFixed(1)}% ${+((1 - c[3]) * 100).toFixed(1)}% ${+(c[0] * 100).toFixed(1)}%)`;
// The rotation goes the same way: the files have the published one baked in (data.json / fish-game.json "ro"); a draft
// rotation is drawn on the original, after its crop, by a CSS rotate (data-rot, rotFit). p.j.ro: a fish photo's (fuP).
// An IMR lecture photo traced to its original (data.json cr, ro: how the lecture framed it, tools/apply_imr_originals.py)
// has that framing as its baseline, not in the draft: with no draft crop it shows its framed file, and from its original
// (AWAY) draws that framing. The admin's Crop on it (REE-60) writes a crop entry that replaces the baseline, always one,
// [0, 0, 1, 1] for Full photo, and its rotation then comes from the rotation map alone: a key that is gone brings the
// lecture's framing back (autosort.js lectureFrame; tools/photos.py lecture_frame, which tools/fetch_approved.py remakes the
// photo's files by).
const crSrc = (p, s) => {
  const L = p.imr ? lectureFrame(p.f, p.cr, p.ro, DRAFT.crop, DRAFT.rot) : null,
    c = crOf(p.f) || sugCrop(p) || (L ? L[0] || undefined : undefined),
    ro = p.j && p.j.ro != null ? rotNorm(p.j.ro) : L ? L[1] : roOf(p.f),
    // Once R2 failed, a downloaded photo comes from its online original, uncropped (img(), AWAY): its crop is drawn.
    baked = !p.r && (p.cr || p.ro) && !(AWAY && p.src);
  if (baked && same(c, p.cr) && ro === rotNorm(p.ro)) return `src="${img(p, s)}"`;
  const src = baked && p.src ? p.src.replace('/original.', s ? '/medium.' : '/large.') : img(p, s);
  return `src="${src}"${c ? ` style="object-view-box:${vbox(c)}"` : ''}${ro ? ` data-rot="${ro}"` : ''}`;
};
const qTag = p => {
  const q = qOf(p.f);
  return `<span class="adm-q q${q}${qSet(p.f) ? '' : ' auto'}" title="${qSet(p.f) ? 'Quality set by you' : 'Automatic first guess'}">${QUAL.find(x => x[0] === q)[1]}</span>`;
};
// blind (a Check in Candidates): only the admin's own rating shows, never the automatic guess.
const qSeg = (p, blind) =>
  `<span class="adm-qseg" role="group" aria-label="Quality">${QUAL.map(([q, t]) => `<button type="button" data-q="${q}" aria-pressed="${(blind ? (DRAFT.quality || {})[p.f] : qOf(p.f)) === q}" class="q${q}">${t}</button>`).join('')}</span>`;
function setQ(f, q) {
  DRAFT.quality = DRAFT.quality || {};
  // Always recorded, even when it matches the automatic guess: a later re-run of photo_quality.py must never change it.
  DRAFT.quality[f] = q;
  saveDraft();
}
// Growth form of each photo: ONE of the 7 IMR Lecture 6 growth forms (forms.json "forms": B Branching, E Encrusting,
// T Tabulate, U Mushroom, M Massive, S Submassive, F Foliose/Plating), the main one visible, or x = form not
// visible (too close); plus a polyps flag ("p" yes, "n" no) for polyps or vesicles extended by day, which is not a form
// (Coral Finder "Large daytime polyps"). First guesses come from forms.json "gf"; the admin's choices live in curation.json
// "gf" {f: 'M' | 'Mp' | 'xn' | 'p'} and always win, form and flag each on their own. The old Coral Finder letters
// (forms.json "form") are only a hint for the photos still to classify.
// Guesses to double-check (forms.json gunsure): a "?" until you click.
let FUNSURE = new Set(),
  FDEF = [],
  LEGACY = {};
const FORM_ORDER = 'BETUMSF',
  FABBR = {B: 'Br', E: 'En', T: 'Ta', U: 'Mu', M: 'Ma', S: 'Sm', F: 'Fo', x: '∅'};
const fL = v => (v || '').replace(/[pn]/g, ''),
  fP = v => ((v || '').includes('p') ? true : (v || '').includes('n') ? false : null);
const mineF = f => (DRAFT.gf || {})[f] || '';
const fOf = f => fL(mineF(f)) || fL(AUTOF[f]),
  fSet = f => !!fL(mineF(f));
const pOf = f => {
    const m = fP(mineF(f));
    return m === null ? fP(AUTOF[f]) === true : m;
  },
  pSet = f => fP(mineF(f)) !== null;
const fChanged = () => !same(DRAFT.gf || {}, SAVED.gf || {});
const fName = id => (id === 'x' ? 'Form not visible' : (FDEF.find(k => k.id === id) || {}).name || id);
const cfName = id => (DATA.key.find(k => k.id === id) || {}).name || id;
function putF(f, letter, pol) {
  DRAFT.gf = DRAFT.gf || {};
  // Always recorded, even when it matches the first guess, so a new forms.json can never change it.
  const v = letter + (pol === true ? 'p' : pol === false ? 'n' : '');
  if (v) DRAFT.gf[f] = v;
  else delete DRAFT.gf[f];
  // A photo given another form leaves the tile it was pinned to (in the same undo step).
  // Compared with the form the photo has now (an automatic guess counts), so a polyps click never unpins it.
  if (DRAFT.tile) {
    const now = fOf(f),
      T = {};
    Object.entries(DRAFT.tile).forEach(([c, L]) => {
      const K = c === now ? L : L.filter(x => x !== f);
      if (K.length) T[c] = K;
    });
    DRAFT.tile = T;
  }
  saveDraft();
}
const setF = (f, c) => putF(f, c, fP(mineF(f)));
const setP = (f, on) => putF(f, fL(mineF(f)), on);
const fSeg = (p, blind) => {
  const v = blind ? fL(mineF(p.f)) : fOf(p.f),
    un = !blind && !fSet(p.f) && FUNSURE.has(p.f),
    po = blind ? fP(mineF(p.f)) === true : pOf(p.f);
  return `<span class="adm-qseg adm-fseg${fSet(p.f) || blind ? '' : ' auto'}${un ? ' unsure' : ''}" role="group" aria-label="Growth form" title="Growth form">${[...FORM_ORDER, 'x'].map(c => `<button type="button" data-fm="${c}" aria-pressed="${v === c}" title="${esc(fName(c))}">${FABBR[c]}</button>`).join('')}<button type="button" class="adm-pol${pSet(p.f) ? '' : ' auto'}" data-pol aria-pressed="${po}" title="Polyps or vesicles extended">✿</button></span>`;
};

/* ---------- Token vault: AES-GCM key derived from the password (PBKDF2) ---------- */
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))),
  unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function vaultKey(pw, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, false, [
    'encrypt',
    'decrypt'
  ]);
}
async function lockToken(pw, token) {
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, await vaultKey(pw, salt), new TextEncoder().encode(token));
  store.set('reefid-admin-vault', {salt: b64(salt), iv: b64(iv), ct: b64(ct)});
}
async function unlockToken(pw) {
  const v = store.get('reefid-admin-vault', null);
  const pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv: unb64(v.iv)}, await vaultKey(pw, unb64(v.salt)), unb64(v.ct));
  return new TextDecoder().decode(pt);
}

/* ---------- GitHub ---------- */
// cache: 'no-store': GitHub API replies say max-age=60, and a cached read would carry an old sha right after a publish
// from another device.
const gh = (path, opts = {}) =>
  fetch(API + path, {
    cache: 'no-store',
    ...opts,
    headers: {Accept: 'application/vnd.github+json', Authorization: `Bearer ${TOKEN}`, ...(opts.headers || {})}
  }).then(async r => {
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.message || `GitHub error ${r.status}`);
    return j;
  });
// The text of a GitHub path in its raw media type (a blob comes as its own bytes, not as base64 inside JSON: 0.54 MB gzipped
// for curation.json instead of 0.89 MB, and nothing to decode).
const ghText = (path, opts = {}) =>
  fetch(API + path, {
    cache: 'no-store',
    ...opts,
    headers: {Accept: 'application/vnd.github.raw+json', Authorization: `Bearer ${TOKEN}`, ...(opts.headers || {})}
  }).then(async r => {
    if (!r.ok) throw new Error(`GitHub error ${r.status}`);
    return r.text();
  });
const fromB64 = s => decodeURIComponent(escape(atob(s.replace(/\n/g, ''))));
const toB64 = s => btoa(unescape(encodeURIComponent(s)));
// ghfile: begin
// A repository file's text and sha. The contents API sends a file's text only up to 1 MB: above that `content` is empty
// (encoding "none"), so the text comes from its blob (up to 100 MB): curation.json is past 1 MB. null when the file does
// not exist.
async function ghFile(path) {
  const f = await gh(`/contents/${path}?ref=${BRANCH}`).catch(e => {
    if (/Not Found/.test(e.message)) return null;
    throw e;
  });
  if (!f) return null;
  return {text: f.content ? fromB64(f.content) : await blobText(f.sha), sha: f.sha};
}
// Is this text the blob of that sha? A git blob's sha is the SHA-1 of "blob <bytes>\0" and the bytes. This text is the base
// Publish merges on: a reply that is not the file (an error page, a JSON envelope) must never stand for it.
const blobIs = async (text, sha) => {
  const te = new TextEncoder(),
    body = te.encode(text),
    head = te.encode(`blob ${body.length}\0`),
    all = new Uint8Array(head.length + body.length);
  all.set(head);
  all.set(body, head.length);
  return crypto.subtle.digest('SHA-1', all).then(
    d => [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join('') === sha,
    () => false
  );
};
// A blob never changes under its sha: its text is kept in the browser's Cache Storage under that sha (the latest only),
// so the next visit and the next Publish skip the download (curation.json: 0.54 MB gzipped). Public data (curation.json is
// on the site). Read raw and checked against the sha, kept and read back checked; the base64 reply when the raw one is
// refused or not the blob. Any failure of the cache: the download, as before. Not in the demo.
async function blobText(sha) {
  const key = '/__blob/' + sha;
  let c = null;
  try {
    c = typeof caches === 'object' && caches && !(typeof DEMO !== 'undefined' && DEMO) ? await caches.open('reefid-admin-blobs') : null;
    const h = c && (await c.match(key));
    if (h) {
      const t = await h.text();
      if (await blobIs(t, sha)) return t;
      await c.delete(key);
    }
  } catch (e) {
    c = null;
  }
  let text = await ghText(`/git/blobs/${sha}`).catch(() => null);
  if (text === null || !(await blobIs(text, sha))) text = fromB64((await gh(`/git/blobs/${sha}`)).content);
  try {
    if (c) {
      await Promise.all((await c.keys()).map(k => c.delete(k)));
      await c.put(key, new Response(text, {headers: {'Content-Type': 'text/plain'}}));
    }
  } catch (e) {}
  return text;
}
// ghfile: end
async function checkToken() {
  const r = await gh('');
  if (!(r.permissions && r.permissions.push)) throw new Error('This token cannot write to the repository.');
}
async function loadSaved() {
  if (TOKEN) {
    const f = await ghFile(FILE);
    if (f) {
      SAVED = JSON.parse(f.text);
      SHA = f.sha;
    }
  } else
    SAVED = await fetch(FILE, {cache: 'no-cache'})
      .then(r => (r.ok ? r.json() : SAVED))
      .catch(() => SAVED);
  SAVED.genera = SAVED.genera || {};
}

/* ---------- Lock screen ---------- */
function lockScreen(msg) {
  const has = !!store.get('reefid-admin-vault', null);
  $v.innerHTML = `<section class="adm-lock">
    <h2>${has ? 'Unlock' : 'Set up this device'}</h2>
    ${
      has
        ? `<p class="lede">Enter the admin password.</p>`
        : `<p class="lede">Choose an admin password and paste a GitHub token that can write to <b>${REPO}</b>. The token stays in this browser, encrypted with the password. Do this once per device.</p>
      <ol class="note adm-steps"><li>Open <a href="https://github.com/settings/personal-access-tokens/new?name=${encodeURIComponent(ORG.app + ' curation')}&description=Photo%20curation%20back-office&expires_in=90&contents=write" target="_blank" rel="noopener">New fine-grained token</a> (pre-filled).</li>
      <li>Repository access: <b>Only select repositories</b>, then <b>coral-id-imr</b>. Permission: <b>Contents: Read and write</b>.</li><li>Generate, copy it and paste it below.</li></ol>
      <p class="note">coral-id-imr not in the list? Fine-grained tokens only reach your own repositories or your organisations', so a collaborator uses a <a href="https://github.com/settings/tokens/new?scopes=repo&description=${encodeURIComponent(ORG.app + ' curation')}" target="_blank" rel="noopener">classic token</a> (scope <b>repo</b>, pre-filled) instead.</p>`
    }
    <form id="lockf" class="adm-form">
      <label>Password <input type="password" id="pw" autocomplete="current-password" required></label>
      ${
        has
          ? ''
          : `<label>Password again <input type="password" id="pw2" autocomplete="new-password" required></label>
        <label>GitHub token <input type="password" id="tok" autocomplete="off" spellcheck="false" placeholder="github_pat_…" required></label>`
      }
      <button class="adm-btn" type="submit">${has ? 'Unlock' : 'Save and unlock'}</button>
      ${msg ? `<p class="adm-err" role="alert">${esc(msg)}</p>` : ''}
    </form>
    ${has ? '<p class="note"><button type="button" class="adm-link" id="forget">Forget this device</button> (removes the stored token)</p>' : ''}
    <p class="note"><a href="?readonly">Just look (read-only)</a>: nothing can be published or kept.</p>
  </section>`;
  $('pw').focus();
  $('lockf').onsubmit = async e => {
    e.preventDefault();
    const b = e.submitter;
    b.disabled = true;
    b.textContent = 'Checking…';
    try {
      if (has) {
        try {
          TOKEN = await unlockToken($('pw').value);
        } catch (x) {
          throw new Error('Wrong password.');
        }
      } else {
        if ($('pw').value !== $('pw2').value) throw new Error('The two passwords differ.');
        TOKEN = $('tok').value.trim();
      }
      early();
      await checkToken();
      if (!has) await lockToken($('pw').value, TOKEN);
      sess.set(TOKEN);
      RESUMED = false; // the password typed: a fresh unlock, which opens the token's seal
      start();
    } catch (x) {
      TOKEN = null;
      sheetAgain(...EARLY_ALL);
      lockScreen(x.message);
    }
  };
  if (has)
    $('forget').onclick = () => {
      if (confirm('Remove the stored token from this browser?')) {
        store.set('reefid-admin-vault', null);
        sess.set(null);
        lockScreen();
      }
    };
}

/* ---------- Photos of a genus, as the genus sheet orders them ---------- */
// own/photos/cands of one genus each walk every genus, and the Candidates queue and Coverage need them for every genus:
// computed once per draft state (cleared by every edit, undo/redo and merge), callers get a copy of the list. Kept from
// one page to the next while the draft stays the same (the header's over-the-cap count needs every genus's photos):
// render() clears it only when the draft differs from the one it was computed for (memoFresh). The data files do not
// change once loaded.
let MEMO = {},
  MEMO_OF = null;
const memoReset = () => {
  MEMO = {};
  MEMO_OF = null;
};
const memoFresh = () => {
  const s = JSON.stringify(DRAFT);
  if (s !== MEMO_OF) {
    MEMO = {};
    MEMO_OF = s;
  }
};
const memo = (k, fn) => n => {
  const key = k + '|' + n;
  if (!(key in MEMO)) MEMO[key] = fn(n);
  return MEMO[key].slice();
};
// "Several corals" photos (data.json more / course multi) the admin marked as one coral (curation.json single {f: 1}) become normal photos.
const one = f => !!(DRAFT.single || {})[f];
// Photos data.json gives the genus (plus approved candidates), before any "Not this genus".
const own = memo('own', n => {
  const g = GX(n),
    two = g.levels === 2,
    L = [];
  VIEWS.forEach(([v]) => {
    (g.views[v] || []).forEach(p => L.push({...p, base: v}));
    ((g.more || {})[v] || []).forEach(p => L.push(one(p.f) ? {...p, base: v, wasMulti: true} : {...p, base: v, multi: true, extra: true}));
  });
  (DATA.course[n] || []).forEach(p =>
    L.push({...p, base: p.v === 'medium' && two ? 'macro' : p.v, ...(p.multi && one(p.f) ? {multi: false, wasMulti: true} : {})})
  );
  // Excluded photos, and the coral skeleton photos (data.json skel, rule P6: never shown, as core.js applyCuration).
  for (let i = L.length - 1; i >= 0; i--) if (excl(L[i].f) || L[i].skel) L.splice(i, 1);
  // Candidates the admin approved (curation add: {f: view}) join their view as normal photos (app.js applyCuration).
  const add = entry(n).add || {};
  cands(n)
    .filter(p => add[p.f])
    .forEach(p => L.push(adoptedOf(p, add[p.f])));
  return L;
});
// The photo a candidate p becomes once the admin adds it to view v. The one place that shapes it: the genus page (own) and
// the Gap projection (viewRoom) both ask it, so the projection judges the photo the games would hold.
function adoptedOf(p, v) {
  return {...p, base: v, cand: true};
}
// "Not this genus" (curation out: {f: 'cmp' | other genus}): the photo leaves the genus; given to another genus,
// it joins that genus in the same view (tagged with where it came from); 'cmp' keeps it for the Look-alikes section.
const outs = n => entry(n).out || {};
// Photos (or candidates) sent from every genus to another one, by the genus they go to: one pass over every genus per
// draft state, instead of one for each genus asked. Same order as walking the genera for one genus.
const sentTo = (k, list) => {
  const key = 'to|' + k;
  if (!(key in MEMO)) {
    const T = Object.create(null);
    Object.keys(DATA.gen).forEach(m => {
      const o = outs(m);
      list(m).forEach(p => {
        const n = o[p.f];
        if (typeof n === 'string' && n !== m) (T[n] = T[n] || []).push({...p, from: m});
      });
    });
    MEMO[key] = T;
  }
  return MEMO[key];
};
const photos = memo('photos', n => [...own(n).filter(p => !outs(n)[p.f]), ...(sentTo('own', own)[n] || [])]);
const outOf = n => [...own(n).filter(p => outs(n)[p.f]), ...rawCands(n).filter(p => outs(n)[p.f] && !(entry(n).add || {})[p.f])];
// New candidate photos from data.json cand, not used by the site until approved here.
const rawCands = memo('raw', n => ((DATA.cand || {})[n] || []).filter(p => !excl(p.f) && !p.skel));
// A candidate sent to another genus ("Not this") becomes a candidate there, tagged with where it came from.
const cands = memo('cands', n => [...rawCands(n).filter(p => !outs(n)[p.f]), ...(sentTo('cand', rawCands)[n] || [])]);
// Same order as the Show source chips (ORIGINS).
const oIdx = p => ORIGINS.findIndex(o => o[0] === origin(p));
const pending = n => {
  const add = entry(n).add || {};
  return cands(n)
    .filter(p => !add[p.f])
    .sort((a, b) => oIdx(a) - oIdx(b));
};
// Candidates section (one "Remove" everywhere sends a photo back there): new candidates plus removed (hidden) photos.
const unused = n =>
  [
    ...pending(n),
    ...photos(n)
      .filter(p => hidden(n, p))
      .map(p => ({...p, wasHidden: true}))
  ].sort((a, b) => oIdx(a) - oIdx(b));
const entry = n => DRAFT.genera[n] || {};
// Zoom levels (curation lv, header switch): 2 levels = Closer photos join Colony (as applyCuration in app.js).
const lv = n => entry(n).lv || (GX(n).levels === 2 ? 2 : 3);
const viewOf = (n, p) => {
  const v = (entry(n).move || {})[p.f] || p.base;
  return v === 'medium' && lv(n) === 2 && GX(n).levels !== 2 ? 'wide' : v;
};
const hidden = (n, p) => (entry(n).hide || []).includes(p.f);
// Photos kept out of the featured / genus-sheet slots: the extra photos.
const offSlot = p => !!p.extra;
// Same order as applySlots in core.js: by quality whoever took the photo (rule P1), then core.js easyRank's ties (an open
// licence or Pierre's own first, then a fixed hash of the file name); Poor photos and multi-coral photos last, then the
// extra photos.
function autoOrder(L) {
  const byQ = x => easyRank(x, p => -qOf(p.f), true);
  const main = L.filter(p => !offSlot(p)),
    out = byQ(main);
  const ok = out.filter(p => !p.multi);
  return [...ok.filter(p => qOf(p.f) > 1), ...ok.filter(p => qOf(p.f) === 1), ...out.filter(p => p.multi), ...byQ(L.filter(offSlot))];
}
// k photos from L in order, a different observation each time when possible (as take() in app.js).
const takeObs = (L, k) => {
  const out = [],
    seen = new Set();
  [true, false].forEach(fresh =>
    L.forEach(p => {
      if (out.length < k && !out.includes(p) && (!fresh || !seen.has(p.o || p.f))) {
        out.push(p);
        seen.add(p.o || p.f);
      }
    })
  );
  return out;
};
function rowOf(n, v) {
  const live = photos(n).filter(p => viewOf(n, p) === v && !hidden(n, p)),
    order = autoOrder(live);
  const pin = (entry(n).feat || {})[v];
  // No pick of yours: Claude's suggestion (picks.json) first, then the automatic order, as on the site.
  const sug = ((PICKS[n] || {})[v] || []).map(f => live.find(p => p.f === f && !p.multi && !offSlot(p))).filter(Boolean);
  // Featured = always the first FEAT photos: the admin's pinned ones in that order, the rest filled automatically,
  // never with a Poor photo while better ones exist, whoever took it (as on the site).
  const pinned = (pin || [])
    .map(f => live.find(p => p.f === f))
    .filter(Boolean)
    .slice(0, FEAT);
  const cand = [...sug, ...order.filter(p => !p.multi && !offSlot(p))].filter(p => !pinned.includes(p)),
    k = FEAT - pinned.length;
  const good = takeObs(
      cand.filter(p => qOf(p.f) !== 1),
      k
    ),
    field = [
      ...good,
      ...takeObs(
        cand.filter(p => !good.includes(p)),
        k - good.length
      )
    ];
  const feat = [...pinned, ...field];
  return {
    feat,
    pinned: pinned.map(p => p.f),
    auto: !pinned.length,
    rest: order.filter(p => !feat.includes(p)),
    hid: photos(n).filter(p => viewOf(n, p) === v && hidden(n, p))
  };
}
function coverOf(n) {
  const g = GX(n),
    all = photos(n).filter(p => !hidden(n, p)),
    k = entry(n);
  // Same fallbacks as cover() in app.js: your pick, data.json's pick, the first featured Closer photo (a lecture photo
  // included), the first closer field photo (featured first); never chosen for who took it (rule P1).
  const F = (k.feat || {}).medium || [],
    med = all.filter(x => viewOf(n, x) === 'medium' && !x.imr && !offSlot(x));
  const p =
    (k.cover && all.find(x => x.f === k.cover)) ||
    all.find(x => x.f === g.cover && !offSlot(x)) ||
    rowOf(n, 'medium').feat[0] ||
    med.find(x => F.includes(x.f)) ||
    med[0] ||
    all.find(x => !x.imr && !offSlot(x));
  return p && {...p, view: viewOf(n, p), picked: !!k.cover};
}
// Status: ✓ only when the genus has everything the site needs AND the admin validated it (curation ok: true).
// Needs: 3 featured photos per view, a cover that is not a close-up (3 levels), no broken choice.
// A Poor photo among the featured is only a warning (there may be no better example).
const poorIn = n =>
  rows(n)
    .filter(([v]) => rowOf(n, v).feat.some(p => qOf(p.f) === 1))
    .map(([v]) => `${label(n, v)}: Poor`);
function needs(n) {
  const out = [],
    c = coverOf(n);
  rows(n).forEach(([v]) => {
    const f = rowOf(n, v).feat;
    if (f.length < FEAT) out.push(`${label(n, v)} ${f.length}/${FEAT}`);
  });
  if (!c) out.push('No cover');
  else if (c.view === 'macro' && lv(n) !== 2) out.push('Macro cover');
  if (missing(n).length) out.push('⚠ check');
  return out;
}
const rows = n => VIEWS.filter(([v]) => !(lv(n) === 2 && v === 'medium' && !photos(n).some(p => viewOf(n, p) === 'medium')));
const label = (n, v) => (lv(n) === 2 && v === 'macro' ? 'Close-up' : VIEWS.find(x => x[0] === v)[1]);
// Photo origin: IMR lecture, Pierre's own iNaturalist photos, or other iNaturalist observers split by place
// (data.json p.loc: dauin, ph or world). The filter is kept across genera and visits. Each subject lists its origins
// in core.js SUBJECTS admin origins, [key, name, short name] (the short one on the genus bar's chips, the name in the
// tooltip, so the whole bar fits on one line); ORIGINS are the corals', every origin a photo can have.
const ORIGINS = SUBJECTS[0].admin.origins;
const origin = p => (p.imr ? 'imr' : p.own ? 'own' : {dauin: 'dauin', ph: 'ph'}[p.loc] || 'world');
let SHOW = new Set(
  store.get(
    'reefid-admin-origins',
    ORIGINS.map(o => o[0])
  )
);
const shown = p => SHOW.has(origin(p));
// View filter of a genus's Tree page (admin-nodephotos.js coralLive): All, or one view's section alone, so the close-ups and corallites
// are reached without scrolling past every colony photo. Kept across genera and visits; on a genus without the saved
// view (a 2-zoom genus has no Close-up row) the page shows All, and the choice stays for the next genus.
let GVIEW = store.get('reefid-admin-gview', 'all');
// ---- One filter bar (docs/ROADMAP.md "Admin for every subject") ----
// Every photo page draws its filters with these parts, filled from the subject on screen (core.js SUBJECTS: views, the
// unit words one / many, admin origins and csrc), and wires them with bindBar: the genus page (origin chips with counts,
// the view filter), Photo review (origins, view, unit, its check boxes) and Candidates (the sources). Each filter keeps
// one state, shared by every page that shows it: SHOW (reefid-admin-origins), GVIEW, each page's own (QF, FF, CSRC).
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
const FB = {
  // The origin chips. With counts (cnt(o)): the genus bar's, short names, the full one in the tooltip, and All once one is
  // off; else a "Show" row of full names. skip: origins a page never shows.
  origins({cnt, skip = []} = {}) {
    const O = ASUBJ.admin.origins.filter(([o]) => !skip.includes(o));
    return cnt
      ? `<span class="adm-shows" role="group" aria-label="Show photos from">${O.map(([o, t, s]) => `<button type="button" class="adm-fchip o-${o}" data-o="${o}" aria-pressed="${SHOW.has(o)}" title="${t}">${s} <b>${cnt(o)}</b></button>`).join('')}${O.some(([o]) => !SHOW.has(o)) ? '<button type="button" class="adm-link" data-o="all">All</button>' : ''}</span>`
      : `<div class="adm-filter"><span class="label">Show</span>${O.map(([o, t]) => `<button type="button" class="adm-fchip o-${o}" data-o="${o}" aria-pressed="${SHOW.has(o)}">${t}</button>`).join('')}</div>`;
  },
  // The view filter, items [[value, name]]: on the genus bar a segmented control (key gv), on Photo review filter chips
  // (key qv, fv) over every photo (viewItems).
  views: ({key, cur, items, seg}) =>
    seg
      ? `<span class="adm-qseg adm-lvseg adm-gview" role="group" aria-label="Show view">${items.map(([v, t]) => `<button type="button" data-${key}="${v}" aria-pressed="${cur === v}">${t}</button>`).join('')}</span>`
      : items
          .map(([v, t]) => `<button type="button" class="adm-fchip plain" data-${key}="${v}" aria-pressed="${cur === v}">${t}</button>`)
          .join(''),
  viewItems: () => [['all', 'All'], ...ASUBJ.views, ['cand', 'Candidates']],
  // One unit or all of them (Photo review).
  unit: ({id, cur, names}) =>
    `<select id="${id}" aria-label="${cap1(ASUBJ.one)}"><option value="">All ${ASUBJ.many}</option>${names.map(m => `<option value="${esc(m)}"${m === cur ? ' selected' : ''}>${esc(unameT(m))}</option>`).join('')}</select>`,
  check: (id, on, text) => `<label class="adm-todo"><input type="checkbox" id="${id}"${on ? ' checked' : ''}> ${text}</label>`,
  // The Candidates swiper's sources (admin csrc, by their short names), then All; n(s) the candidates of each.
  srcs: () => [...(ASUBJ.admin.csrc || []).map(k => [k, ASUBJ.admin.origins.find(o => o[0] === k)[2]]), ['all', 'All']],
  sources: (cur, n) =>
    `<span class="adm-qseg adm-csrc" role="group" aria-label="Source">${FB.srcs()
      .map(([s, t]) => `<button type="button" data-src="${s}" aria-pressed="${s === cur}">${t} <b>${n(s)}</b></button>`)
      .join('')}</span>`
};
// The bar's clicks, then redraw(): the origin chips and the genus bar's views on every page; with f (the page's filter
// state, kept under the storage key k), its view chips (data-<view>), its unit select (id unit) and check boxes ({id: field});
// src: the Candidates sources.
function bindBar(scope, {redraw, f, k, view, unit, checks = {}, src}) {
  scope.querySelectorAll('[data-o]').forEach(
    b =>
      (b.onclick = () => {
        const o = b.dataset.o;
        if (o === 'all') SHOW = new Set(ORIGINS.map(x => x[0]));
        else SHOW.has(o) ? SHOW.delete(o) : SHOW.add(o);
        store.set('reefid-admin-origins', [...SHOW]);
        redraw();
      })
  );
  scope.querySelectorAll('[data-gv]').forEach(
    b =>
      (b.onclick = () => {
        GVIEW = b.dataset.gv;
        store.set('reefid-admin-gview', GVIEW);
        redraw();
      })
  );
  if (src)
    scope.querySelectorAll('[data-src]').forEach(
      b =>
        (b.onclick = () => {
          CSRC = b.dataset.src;
          store.set('reefid-admin-csrc2', CSRC);
          redraw();
        })
    );
  if (!f) return;
  const save = () => {
    store.set(k, f);
    redraw();
  };
  if (view)
    scope.querySelectorAll(`[data-${view}]`).forEach(
      b =>
        (b.onclick = () => {
          f.view = b.dataset[view];
          save();
        })
    );
  if (unit)
    $(unit).onchange = e => {
      f.genus = e.target.value;
      save();
    };
  Object.entries(checks).forEach(
    ([id, x]) =>
      ($(id).onchange = e => {
        f[x] = e.target.checked;
        save();
      })
  );
}
// A photo taken abroad of a species the presence rule does not confirm in the Philippines (presence.js outOfRule): an
// "out of rule" tag next to its source, and a part of To do. Never removed automatically. Kept: the rule stays strict and
// the admin sorts these photos; an exception accepted with Keep in To do is curation.json seen {'rule:f': 1}, like the
// other "decided" marks: the photo stays on the site and moves to To do's Kept subsection, where it can still be
// excluded or un-kept. Its tag stays, in a neutral "kept" style.
const ruleKept = f => !!(DRAFT.seen || {})['rule:' + f];
const ruleTag = p =>
  !outOfRule(p, PRES)
    ? ''
    : ruleKept(p.f)
      ? `<span class="adm-src adm-rule kept" title="Kept out of the presence rule">out of rule · kept</span>`
      : `<span class="adm-src multi adm-rule" title="Out of the presence rule">out of rule</span>`;
// Photos out of the rule still needing a decision, from the curated photo lists (presence.js ruleQueue), for To do; and
// the ones kept (To do's Kept subsection).
const outOfRuleList = () => ruleQueue(Object.keys(DATA.gen), photos, hidden, offSlot, PRES, ruleKept);
const ruleKeptList = () => ruleQueue(Object.keys(DATA.gen), photos, hidden, offSlot, PRES).filter(p => ruleKept(p.f));
// A share-alike photo (CC BY-SA, CC BY-NC-SA; presence.js shareAlike: its lic, else its attribution text). The candidate
// search takes no share-alike for corals (docs/ARCHITECTURE.md), but the ones already on the site are never removed
// automatically: a "share-alike" tag next to its source on every page, and a part of To do with the same actions as Out
// of the presence rule; Keep = curation.json seen {'sa:f': 1}, its tag then neutral.
const saKept = f => !!(DRAFT.seen || {})['sa:' + f];
const saTag = p =>
  !shareAlike(p)
    ? ''
    : saKept(p.f)
      ? `<span class="adm-src adm-sa kept" title="Kept share-alike">share-alike · kept</span>`
      : `<span class="adm-src multi adm-sa" title="Share-alike">share-alike</span>`;
const saList = () => saQueue(Object.keys(DATA.gen), photos, hidden, saKept);
const saKeptList = () => saQueue(Object.keys(DATA.gen), photos, hidden).filter(p => saKept(p.f));
// A photo or candidate whose name is a former combination, a moved genus or iNaturalist's spelling of a name WoRMS writes
// otherwise (ROADMAP "Taxonomy reference"; presence.js nameFlag, data/names.json): a neutral tag with
// the name WoRMS accepts now. Information only, no action: nothing is renamed (rule C1). S: the photo's subject (the
// fish pages pass theirs; data/names.json holds one section per subject).
const NAME_KIND = {spelling: 'iNaturalist spelling', former: 'Former name', genus: 'Former genus'};
const nameTag = (p, S = ADM0) => {
  const k = nameFlag(p, NAMEJ[S && S.id]);
  if (!k) return '';
  const t = [NAME_KIND[k.kind], k.iname ? 'iNaturalist: ' + k.iname : '', k.inat === false ? 'not on iNaturalist' : '']
    .filter(Boolean)
    .join(' · ');
  return `<span class="adm-src adm-worms" title="${esc(t)}">WoRMS: <i>${esc(k.now)}</i></span>`;
};
// A photo's rights class (docs/ROADMAP.md "Rights tagged for a later split"; core.js rightsClass), a small outlined
// badge on every photo tile, corals and fish: own, open (CC0, CC BY), NC, IMR (lecture), book; its licence in the title.
// Information only: Inbox › Coverage › Rights counts them.
const RIGHTS_L = {own: 'own', open: 'open', nc: 'NC', imr: ORG.short, book: 'book'};
// The terms of the sites an IMR lecture photo was traced to (tools/instances/imr/imr_sources.json terms), by the host of its pg.
const LECT_TERMS = {
  'www.coralsoftheworld.org': 'Corals of the World terms: personal, non-commercial or academic use with citation; all other rights reserved'
};
const lectTerms = p => {
  try {
    return LECT_TERMS[new URL(p.pg).host] || 'no open licence stated';
  } catch (e) {
    return 'no open licence stated';
  }
};
const rightsTag = p => {
  const c = rightsClass(p),
    l = licOf(p);
  return `<span class="adm-src adm-rt rt-${c}" title="Rights: ${esc(c === 'imr' ? ORG.lecture : c === 'book' ? 'Coral Finder book' : p.imr && p.pg ? ORG.lecture + ' photo by ' + (p.a || '?') + ' · ' + lectTerms(p) : (c === 'own' ? 'your own · ' : '') + (l ? l.toUpperCase().replace(/^CC-/, 'CC ') : 'no licence read'))}">${RIGHTS_L[c]}</span>`;
};
// An IMR lecture photo whose original source was not found (no pg): kept as it is, marked in the admin only
// (docs/reviews/2026-11-15-imr-lecture-photo-sources-study.md).
const unkTag = p => (p.imr && !p.pg ? '<span class="adm-src adm-unk" title="Original source not found">source unknown</span>' : '');
// A photo the auto-sort added carries an "auto" tag next to its source (undo it in Candidates › Auto › Details).
const srcTag = p => {
  const o = origin(p),
    // not on an applied Check (!): the tag would tell its blind card what the agent said
    a = aApplied(p.f);
  return `<span class="adm-src o-${o}">${ORIGINS.find(x => x[0] === o)[1]}</span>${rightsTag(p)}${unkTag(p)}${a && a.kind === 'a' ? '<span class="adm-src adm-autot" title="Auto-sort">auto</span>' : ''}${ruleTag(p)}${saTag(p)}${nameTag(p)}`;
};

/* ---------- Edits ---------- */
let QUIET = false; // several edits in a row (To do's Remove all): each its own Undo step, the page drawn once at the end
function edit(n, fn) {
  memoReset();
  const k = clone(entry(n));
  fn(k);
  ['feat', 'move', 'add', 'out'].forEach(x => {
    if (k[x] && !Object.keys(k[x]).length) delete k[x];
  });
  if (k.hide && !k.hide.length) delete k.hide;
  if (Object.keys(k).length) DRAFT.genera[n] = k;
  else delete DRAFT.genera[n];
  saveDraft();
  if (!QUIET) render();
}
const ensureFeat = (k, n, v) => {
  k.feat = k.feat || {};
  if (!k.feat[v]) k.feat[v] = rowOf(n, v).feat.map(p => p.f);
  return k.feat[v];
};
const dropFeat = (k, f) =>
  Object.keys(k.feat || {}).forEach(v => {
    k.feat[v] = k.feat[v].filter(x => x !== f);
    if (!k.feat[v].length) delete k.feat[v];
  });
const ACT = {
  cover: (n, f) =>
    edit(n, k => {
      if (k.cover === f) delete k.cover;
      else k.cover = f;
    }),
  // On an automatic pick, a click on a photo already featured confirms the whole pick as yours (it never drops it).
  feat: (n, f, v) =>
    edit(n, k => {
      const auto = !(k.feat || {})[v],
        L = ensureFeat(k, n, v);
      if (auto && L.includes(f)) return;
      if (L.includes(f)) {
        L.splice(L.indexOf(f), 1);
        if (!L.length) {
          toast('A view needs at least one featured photo: back to the automatic pick.');
          delete k.feat[v];
        }
      } else if (L.length >= FEAT) toast(`Already ${FEAT} featured: remove one first.`);
      else L.push(f);
    }),
  addc: (n, f, v, to) =>
    edit(n, k => {
      if ((k.hide || []).includes(f)) {
        const p = photos(n).find(x => x.f === f);
        k.hide = k.hide.filter(x => x !== f);
        k.move = k.move || {};
        if (to === p.base) delete k.move[f];
        else k.move[f] = to;
        return;
      }
      k.add = k.add || {};
      k.add[f] = to;
      const sc = sugCrop(cands(n).find(x => x.f === f));
      if (sc) DRAFT.crop = {...(DRAFT.crop || {}), [f]: sc}; // saved with the add: one Undo step for both
    }),
  multi: (n, f) => {
    const S = {...(DRAFT.single || {})};
    if (S[f]) delete S[f];
    else S[f] = 1;
    DRAFT.single = S;
    if (!Object.keys(S).length) delete DRAFT.single;
    saveDraft();
    render();
  },
  // The one Remove (Pierre, 2026-11-21 05:48, option A): the photo leaves every genus, game and candidate list for good (curation
  // exclude: imports skip it, it never comes back by itself); Undo right after (the toast's button, Ctrl+Z), the Tree's
  // Removed list puts it back. A photo removed once with the old Remove (a hide entry) is listed once: the entry goes. The
  // flag, the cover, the features and an add of the photo go with it (an added candidate counts against the auto-sort's Keep,
  // autosort.js pierreOf: excluded reads as rejected).
  remove: (n, f) => {
    DRAFT.exclude = DRAFT.exclude || {};
    DRAFT.exclude[f] = 'excluded';
    edit(n, k => {
      dropFeat(k, f);
      if (k.cover === f) delete k.cover;
      if (k.add) delete k.add[f];
      if (k.hide) k.hide = k.hide.filter(x => x !== f);
    });
    if (!QUIET) toastUndo('Removed.');
  },
  out: (n, f, v, to) =>
    edit(n, k => {
      k.out = k.out || {};
      if (to === 'back') delete k.out[f];
      else {
        k.out[f] = to;
        dropFeat(k, f);
        if (k.cover === f) delete k.cover;
        if (k.move) delete k.move[f];
        if (k.add) delete k.add[f];
      }
    }),
  // Put back a photo the old Remove took off the site (curation genera[g].hide: kept as published, never rewritten by a
  // rule, A1): its entry goes and the photo is in its view again. Nothing creates a hide entry any more: Remove is `remove`.
  unhide: (n, f) =>
    edit(n, k => {
      k.hide = (k.hide || []).filter(x => x !== f);
    }),
  move: (n, f, v, to) =>
    edit(n, k => {
      const p = photos(n).find(x => x.f === f);
      if (p.cand) {
        k.add[f] = to;
        dropFeat(k, f);
        return;
      }
      k.move = k.move || {};
      if (to === p.base) delete k.move[f];
      else k.move[f] = to;
      dropFeat(k, f);
    }),
  // Drag and drop: photo f dropped in view `to`, at featured position `at` (null: not featured).
  // Covers moving between views, approving a candidate, featuring, reordering and unfeaturing in one step.
  drop: (n, f, to, at) =>
    edit(n, k => {
      if ((k.hide || []).includes(f)) k.hide = k.hide.filter(x => x !== f); // a removed photo dragged back from the candidates
      const p = [...photos(n), ...pending(n)].find(x => x.f === f),
        was = viewOf(n, p) === to && !pending(n).includes(p);
      const r = rowOf(n, to),
        cur = r.feat.map(x => x.f),
        inFeat = was && cur.includes(f),
        L = cur.filter(x => x !== f);
      if (p.cand || pending(n).includes(p)) {
        k.add = k.add || {};
        k.add[f] = to;
      } else if (!was) {
        k.move = k.move || {};
        if (to === p.base) delete k.move[f];
        else k.move[f] = to;
      }
      dropFeat(k, f);
      // Dropped after the last of 3 featured photos: it takes the last place, never falls off the end.
      if (at !== null) {
        L.splice(Math.min(at, L.length, FEAT - 1), 0, f);
        k.feat = k.feat || {};
        k.feat[to] = L.slice(0, FEAT);
      }
      // Dragged out of the first places: the next photo moves up, and the set is pinned so it can't come straight back.
      else if (inFeat) {
        const nx =
          r.rest.find(x => x.f !== f && !x.multi && !offSlot(x) && qOf(x.f) !== 1) ||
          r.rest.find(x => x.f !== f && !x.multi && !offSlot(x));
        if (nx) L.push(nx.f);
        k.feat = k.feat || {};
        if (L.length) k.feat[to] = L;
        else delete k.feat[to];
      }
    })
};

/* ---------- Rendering ---------- */
const notThis = n =>
  `<select data-act="out" aria-label="Not this genus"><option value="">Not this</option><option value="cmp">Look-alike comparison</option><optgroup label="Another genus">${Object.keys(
    DATA.gen
  )
    .filter(m => m !== n)
    .map(m => `<option value="${esc(m)}">${esc(unameT(m))}</option>`)
    .join('')}</optgroup></select>`;
const changed = () =>
  [...new Set([...Object.keys(DRAFT.genera), ...Object.keys(SAVED.genera)])].filter(n => !same(DRAFT.genera[n], SAVED.genera[n]));
const tile0 = (...a) => tile(...a);
function tile(n, p, v, st) {
  // The cover shown in the header (the admin's pick, else the automatic one) is marked on its photo either way.
  const k = entry(n),
    isCover = (k.cover || SHOWN_COVER) === p.f,
    two = lv(n) === 2;
  // View buttons: the current view is pressed; one click on another moves the photo there.
  const moves = VIEWS.filter(([w]) => w === v || !(two && w === 'medium'))
    .map(([w]) => `<button type="button" data-act="move" data-to="${w}" aria-pressed="${w === v}">${label(n, w)}</button>`)
    .join('');
  return tileFrame({
    cls: ` ${st.cls || ''}${isCover ? ' is-cover' : ''}`,
    attrs: ` data-f="${esc(p.f)}" data-v="${v}"${st.cls === 'is-hidden' ? '' : ` data-drag${st.num ? ` data-pos="${st.num - 1}"` : ''}`}`,
    zoom: 'data-act="zoom"',
    photo: `<img ${crSrc(p, 1)} alt="" loading="lazy" draggable="false">`,
    tools: st.cls === 'is-hidden' ? '' : GRIP,
    num: st.num ? `<span class="adm-num${st.sheet ? ' sheet' : ''}"${st.sheet ? ' title="Genus sheet"' : ''}>${st.num}</span>` : '',
    mark: isCover ? '<span class="adm-covermark">Cover</span>' : '',
    cap: `${p.from ? `<span class="adm-src new" title="From ${esc(p.from)}">from ${esc(p.from)}</span>` : ''}${p.cand ? '<span class="adm-src new" title="Candidate you added">added</span>' : ''}${srcTag(p)}${p.multi || p.wasMulti ? `<button type="button" class="adm-src multi${p.wasMulti ? ' off' : ''}" data-act="multi" title="Several corals" aria-pressed="${!p.wasMulti}">${p.wasMulti ? 'one coral' : 'several corals'}</button>` : ''}<span class="adm-t">${esc(p.imr ? 'slide ' + p.slide : p.t || '')}</span>`,
    acts: `${qSeg(p)}${fSeg(p)}
      ${
        st.cls === 'is-hidden'
          ? `<button type="button" data-act="unhide" class="on">Show again</button>${RMBTN}`
          : `
      <span class="adm-qseg adm-vseg" role="group" aria-label="View">${moves}</span>
      <button type="button" data-act="cover" class="${isCover ? 'on' : ''}" title="Cover">★ Cover</button>
      ${RMBTN}
      ${p.src ? `<button type="button" data-act="crop" class="${crOn(p.f) ? 'on' : ''}" aria-pressed="${crOn(p.f)}">Crop</button>` : ''}
      ${p.from ? '' : notThis(n)}`
      }${st.extra || ''}
    `
  });
}
// The photo tile's one frame, the corals' (tile) and the tree subjects' (admin.js fishTile) alike (docs/reviews/2026-11-19-admin-one-engine.md
// §5 step 8, Dup-8): the figure, the photo's button (its zoom), the corner tools, the number and the cover mark, the caption and
// the actions. Each tile builds its own parts: the corals' Quality, Growth form and views, the tree subjects' Ease, Phase and
// tag rows. t: {cls (after "adm-tile"), attrs, zoom (the button's data attribute), photo, tools, num, mark, cap, acts}.
const tileFrame = t => `<figure class="adm-tile${t.cls}"${t.attrs}>
    <button type="button" class="adm-ph" ${t.zoom} aria-label="Enlarge">${t.photo}</button>${t.tools}
    ${t.num}
    ${t.mark}
    <figcaption>${t.cap}</figcaption>
    <div class="adm-acts">${t.acts}</div></figure>`;
// The one Remove of a photo's tile (Pierre, 2026-11-21 05:48, option A: "un bouton remove, là en un clic la photo ne revient
// jamais, avec un undo juste après, une liste des photos retirées"): one click takes the photo out for good (ACT.remove), Undo
// in the toast, the Tree's Removed list puts it back. It replaces the corner × and the old Remove, two marks for one thing.
const RMBTN = '<button type="button" data-act="remove" title="Remove">Remove</button>';
// What status() reads from the draft and the published file alone (what changed, the suggestions, the cells over the cap)
// is computed once per draft (MEMO, emptied by memoFresh when the draft changes) and published file, not on every page
// (0.1-0.3 s a time on a phone).
function status() {
  memoFresh();
  const m = MEMO['status|'] && MEMO['status|'].saved === SAVED ? MEMO['status|'] : (MEMO['status|'] = {saved: SAVED, ...status0()});
  statusDraw(m);
}
// status() after the page is drawn, at idle (REE-411 b): the header's numbers (the draft's changes for Publish, the suggestions,
// the cells over the cap: 0.2-0.3 s on a phone at CPU x4, with the draft's comparison) are not what Players › Activity's first
// draw waits for. The tabs come at once (from the numbers last computed, else without them), the numbers at idle, one run
// however many draws came before it. Why status0 runs again in a load (measured twice on a made-up draft: the first draw,
// then once the suggestions are laid): sugLoad's laying empties the whole MEMO (memoReset, then status()), the header's
// suggestion count among it, and the draft is compared again from scratch. It is off the first draw now.
let STATUS_IDLE = false;
function statusIdle() {
  const m = MEMO['status|'];
  if (m) statusDraw(m);
  else {
    navs(0);
    fitModes();
  }
  if (STATUS_IDLE) return;
  STATUS_IDLE = true;
  const go = () => {
    STATUS_IDLE = false;
    status();
  };
  'requestIdleCallback' in window ? requestIdleCallback(go, {timeout: 1500}) : setTimeout(go, 100);
}
// The button's state and its title read the one difference Publish's review lists (pubParts, REE-415): on, the published
// file would change; parts, those changes in words (admin-publish-pure.js pubNames), key order never counted.
function status0() {
  const P = pubParts(),
    seen = () =>
      [
        ['', 'triage suggestions'],
        ['cand', 'candidate reviews'],
        ['rep', 'report statuses']
      ]
        .filter(([k]) => canon(seenOf(DRAFT, k)) !== canon(seenOf(SAVED, k)))
        .map(([, w]) => w);
  return {parts: pubNames(P, pubWord, seen), on: P.length > 0, sug: sugCount(), over: overCap()};
}
function statusDraw({parts, on, sug, over}) {
  const tn = flagsOpen(DRAFT, ADM0).length + sug + repsOpen(ADM0).length;
  OVER = over;
  const t = draftAt ? ` (saved ${dateText(draftAt, 'hm')})` : '';
  // Publish carries the status (no separate status text): "● Publish" with a draft, "Published" when clean.
  const sv = $('save');
  if (sv.textContent !== 'Publishing…') sv.textContent = !TOKEN ? 'Read-only' : on ? '● Publish' : 'Published';
  sv.title = !TOKEN ? 'Read-only: changes are not kept' : on ? `Draft${t}: ${parts.join(' + ') || 'other changes'}` : 'Publish';
  $('undo').disabled = !HIST.length;
  $('redo').disabled = !FUT.length;
  $('save').disabled = !TOKEN || !on;
  navs(tn);
  fitModes();
}
// The header tabs must never be cut off: when they don't all fit on the line, the entry-point menu replaces them.
function fitModes() {
  const nav = $('modes');
  if (!nav || nav.hidden) return;
  document.body.classList.remove('adm-narrow');
  if (nav.scrollWidth > nav.clientWidth + 1) document.body.classList.add('adm-narrow');
}
addEventListener('resize', () => fitModes());
// The header groups, their tabs and views (rule A3: no tab holds a view of its own name, no group a tab of its own name).
// A tab's views are in the segmented switch at the right of the tab row (#subnav, navs()); a group reopens the tab and
// view used last in it (reefid-admin-nav-group), a tab its view used last (reefid-admin-nav-tab); phones: one menu.
// Addresses: #<group>/<tab>/<view>, each segment the word on screen, computed from GROUPS; a tab with one view has no
// view segment (#players/activity); a thing the page is about follows as a further segment (#photos/tree/key/<Genus>,
// #players/list/journey/<name>, #inbox/todo/points/<id>), a filter after '?' (#inbox/coverage/games?look=all). A shorter
// address (a group, a tab) opens its first view; an old or unknown one opens its group's first view, else the landing
// page (rule W3: no table of old addresses).
// [group slug, group name, [[tab slug, tab name, [[view slug, view name], ...]], ...], options]; '' = the tab's one view.
// The subject on screen: one Corals | Fish switch for the whole admin, To do included, each side showing its own to-do
// count. Each subject's addresses carry its core.js SUBJECTS hash (#coral/inbox/todo/reports is the corals' Reports,
// #fish/inbox/todo/reports the fish side's; Pierre, 2026-12-01 13:45: the corals' prefix too); its admin part (SUBJECTS admin) says cur, its part of curation.json ('' = the top level); pages,
// the admin pages it has (null = all; a page covers the addresses under it). A page a subject does not have yet says
// so; its tabs are left out of the header.
const ADM0 = SUBJECTS[0];
let ASUBJ = ADM0;
// An address (without '#', filter) into [its subject, the address after the prefix, whether it had a prefix]. Without
// one, an address is a shared page's own (SHARED), else an old or unknown one (rule W3: no old address is read): it
// opens its group's first view, on the first subject's side.
const subjOfHash = h => {
  const S = SUBJECTS.find(s => h.startsWith(s.hash));
  return S ? [S, h.slice(S.hash.length), true] : [ADM0, shared(h) ? h : h.split('/')[0], false];
};
// p is the page x or an address under it (a player's journey is under players/list).
const under = (p, x) => p === x || p.startsWith(x + '/');
// The Players pages are every subject's: Activity and a player's Journey follow the switch, each under its subject's
// prefix; the list of players and Visits are one page for both (SHARED): no prefix, the same page on either side (the
// list: a group of columns per subject; Visits: every subject's visits, each marked with its subjects, a Subject
// filter), the switch inert there, the subject on screen kept for the other pages.
const SHARED = ['players/list', 'players/visits', 'players/groups'];
const shared = p => SHARED.includes(p);
// The pages every subject has whatever its SUBJECTS admin pages say, drawn from what any subject holds (its photos):
// Coverage › Rights (renderRights); To do › Alerts (renderAlerts: the sheet's Alerts tab, about no subject).
// Photo stats › Taxa (admin-taxa.js): the taxa out of play and why, from what the admin holds for each subject.
// To do › Reviews (admin-reviews.js): its sets hold items of any subject, each named; a set's page sits under it.
const EVERY = [
  'inbox/coverage/rights',
  'inbox/todo/alerts',
  'photos/stats/taxa',
  'photos/stats/difficulty',
  'inbox/todo/reviews',
  'inbox/todo/photo-checks',
  // Analyses › Learning › Cards (admin-cards.js): the Cards log joined to the answers by device, read for the subject on
  // screen through the one code path, every subject (rule S1), with no line in SUBJECTS admin pages.
  'analyses/learning/cards'
];
// A view with work of its own (options.live): had by a subject of its rank while live() says it has work, whatever
// SUBJECTS admin pages lists; drawn by options.draw once on screen, work or not (render), so its last answer never
// lands on "Not for … yet" (Photo review › Light proposals, admin-light.js; Cover proposals, admin-covers.js). draw()
// returns false while its script is not in yet.
const liveOf = p => TABS.flatMap(t => t[2]).find(([h, , o]) => o.live && under(p, h));
const hasPage = (S, p) =>
  (lv => (lv ? (!lv[2].rank || lv[2].rank === S.rank) && lv[2].live(S) : null))(liveOf(p)) ??
  (p.startsWith('players/') ||
    EVERY.some(x => under(p, x)) ||
    (!TABS.some(
      t =>
        (t[4].rank && t[4].rank !== S.rank && under(p, t[0])) ||
        t[2].some(([h, , o]) => ((o.rank && o.rank !== S.rank) || (o.axis && !reviewBuild(S).axes.includes(o.axis))) && under(p, h))
    ) &&
      (!S.admin.pages || S.admin.pages.some(x => under(p, x)))));
// A subject's landing page: Players › Activity (every subject has it).
const homeOf = S => (hasPage(S, 'players/activity') ? 'players/activity' : 'players/list');
// A player's page (a journey, a device's): the switch keeps it, as the page's own subject toggle does (renderJourney).
const playerPage = p => p.startsWith('players/list/journey/') || p.startsWith('players/list/anon/');
// The page on screen as seen from subject S (the subject switch): its view (a thing a page is about, a genus, a family, a
// point, belongs to one side, so the view it sits under), that view itself when S has it, else the view S opens for the
// same tab or group (admRoute: a fish Photos › Tree for a coral-only page).
const sameOn = (S, p) => {
  const v = ADM_PAGES.filter(x => under(p, x)).sort((a, b) => b.length - a.length)[0] || p;
  if (hasPage(S, v) && !shared(v)) return v;
  // the same tab on that side, else the same group (admRoute may name a tab whose views that side does not have)
  const seg = v.split('/'),
    ok = x => x && hasPage(S, x) && !shared(x) && ADM_PAGES.includes(x);
  return [seg.slice(0, 2).join('/'), seg[0]].map(x => admRoute(x, S)).find(ok) || homeOf(S);
};
// The per-subject memories (last tab, view and page): the corals' keys carry no subject.
const subjK = (k, S = ASUBJ) => (S === ADM0 ? k : `${k}-${S.id}`);
// A subject's to-do count on the switch: what its To do lists. The corals' To do items (reports, flags, suggestions); for
// a subject with its own part of curation.json, its photos flagged on the site (its flag) and its open reports (the
// reports follow the switch). The auto-sort's Checks are not to-dos: they have their own count in Candidates › Checks,
// and To do never lists them.
const subjTodo = (S, tn) => {
  if (!S.admin.cur) return tn;
  const F = DRAFT[S.admin.cur] || {};
  return Object.keys(F.flag || {}).length + repsOpen(S).length;
};
// The To do count of the subject on screen (its tab, its views, the Inbox): the corals' tn; for a subject with its own part
// of curation.json, its flags and its open reports (what its To do › Reports lists).
const todoHere = tn => (ASUBJ.admin.cur ? flagsOpen(DRAFT).length + repsOpen().length : tn);
// A subject's icon on the switch (core.js SUBJECTS icon, the app's set: app.js subjIcon), its name beside it on wider
// screens only (admin.css .adm-sjn): a mini switch in the top bar, as the app's header.
const subjSvg = S =>
  `<svg class="sji" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${S.icon}</svg>`;
// A genus's page: its node in the Tree's Key view, the genus as the last segment (a coral page: no subject prefix). The
// corals' Photos › Genera tab is folded into the Tree (Pierre, 2026-11-19); admRoute reads its former addresses.
const genusHref = g => '#' + ASUBJ.hash + TREE + '/' + encodeURIComponent(g);
const GROUPS = [
  [
    'inbox',
    'Inbox',
    [
      [
        'todo',
        'To do',
        [
          ['all', 'All'],
          ['reports', 'Reports'],
          ['errors', 'Errors'],
          // The sheet's Alerts tab (ROADMAP "Security follow-ups"): caps reached, photos of another unit,
          // a left-out device signed in (renderAlerts); every subject's (EVERY), as the lines are about no subject.
          ['alerts', 'Alerts'],
          ['health', 'Health'],
          // The points to handle: trainer questions, names, sources, content (renderPoints).
          ['points', 'Points'],
          // The review sets: a chosen sample of what the AIs and rules decided alone, checked by hand (admin-reviews.js;
          // docs/spec/reviews.md); every subject's (EVERY), as a set holds items of several subjects.
          ['reviews', 'Reviews'],
          // The game photos an agent proposes to exclude or move, one screen, applied at once (admin-checks.js;
          // docs/spec/photo-checks.md); every subject's (EVERY), as a set holds photos of several subjects.
          ['photo-checks', 'Photo checks']
        ]
      ],
      [
        'coverage',
        'Coverage',
        [
          ['games', 'Games'],
          ['sheets-id-key', 'Sheets & ID Key'],
          // The rights facet (docs/ROADMAP.md "Rights tagged for a later split"): every subject's (EVERY), renderRights.
          ['rights', 'Rights']
        ]
      ]
    ]
  ],
  [
    'photos',
    'Photos',
    [
      // The subject's classification as a tree (docs/ROADMAP.md "The Tree tab"), any depth, its nodes' pages at the
      // right, one page for every subject (renderTree), each subject's trees and node pages from its builder (TREE_BUILD:
      // the tree subjects' fuTreeOf, fuWormsOf; the corals' admin-coraltree.js ctTree), the photo curation of a node page
      // one shared section (admin-nodephotos.js:
      // the photos in play, Removed from the site, Excluded). Its views: Key (the identification key's tree) and WoRMS (the
      // reference taxonomy's), one parent per classification. The corals' former Photos › Genera tab (Live, Hidden, Excluded)
      // is folded into it (Pierre, 2026-11-19).
      [
        'tree',
        'Tree',
        [
          ['key', 'Key'],
          ['worms', 'WoRMS']
        ]
      ],
      ['candidates', 'Candidates', [['', 'Candidates']]],
      [
        'review',
        'Photo review',
        [
          // The review axes (renderReview): a subject has the axes its builder lists (REVIEW_BUILD axes, by the data shape it
          // declares: hasPage reads the option axis).
          ['quality', 'Quality', {axis: 'quality'}],
          ['growth-form', 'Growth form', {axis: 'growth-form'}],
          ['ease', 'Ease', {axis: 'ease'}],
          ['phase-framing', 'Phase & framing', {axis: 'phase-framing'}],
          // Every subject's (renderDiff: the corals' from the sheet's photo ratings, the others' from their answers alone), after
          // the axes so that the fish Photo review still opens on Ease.
          ['by-difficulty', 'By difficulty'],
          // Proposals of the light re-judge (admin-light.js): in the switch only while one is open.
          [
            'light-proposals',
            'Light proposals',
            {
              rank: 'family',
              live: () => typeof lightLive === 'function' && lightLive(),
              draw: () => typeof renderLight === 'function' && (renderLight(), true)
            }
          ],
          // Proposals of the default cover rule beside the admin's own node covers (admin-covers.js): in the switch only
          // while one is open.
          [
            'cover-proposals',
            'Cover proposals',
            {
              rank: 'family',
              live: () => typeof coverLive === 'function' && coverLive(),
              draw: () => typeof renderCovers === 'function' && (renderCovers(), true)
            }
          ]
        ]
      ],
      ['look-alikes', 'Look-alikes', [['', 'Look-alikes']]],
      [
        'stats',
        'Photo stats',
        [
          ['overview', 'Overview'],
          ['difficulty', 'Difficulty'],
          // The taxa out of play and why (admin-taxa.js renderTaxa): every subject's (EVERY).
          ['taxa', 'Taxa']
        ]
      ]
    ]
  ],
  [
    'players',
    'Players',
    [
      // Activity first, so Players opens on it when no tab of the group was used yet.
      // Activity = who plays and how much (one role per admin page); the analyses are in Analyses (Learning › Answer
      // log, Difficulty › Pairs).
      ['activity', 'Activity', [['', 'Recent sessions']]],
      // Visits: who opens the app and what for, games or not, signed in or not
      // (admin-visits.js renderVisits).
      ['visits', 'Visits', [['', 'Visits']]],
      ['list', 'List', [['', 'List']]],
      // The player groups, a player in any number of them: every group with its settings and members (renderGroups); one
      // page for every subject, as the list.
      ['groups', 'Groups', [['', 'Groups']]]
    ],
    // fixed: a click on the group always opens its first tab (Activity), never the tab used last.
    {fixed: true}
  ],
  // Analyses = what we learn (one role per admin page; the one header group added to the first three, rule A3): the
  // multifactor analyses of the answer log, every 1000 answers (drawn by admin-analyses.js), and the views read live
  // from the answer log (renderStats, LIVE_STATS): Pairs, Answer log and Stops (where players stop, genus sheets opened).
  [
    'analyses',
    'Analyses',
    [
      ['overview', 'Overview', [['', 'Overview']]],
      [
        'speed',
        'Speed',
        [
          ['answer-time', 'Answer time'],
          ['enlarging', 'Enlarging']
        ]
      ],
      [
        'difficulty',
        'Difficulty',
        [
          ['photos', 'Photos'],
          ['formats', 'Formats'],
          ['mix-ups', 'Mix-ups'],
          ['time', 'Time'],
          ['pairs', 'Pairs'],
          // Every unit against every unit (admin-heatmap.js): a subject whose admin pages name it.
          ['heatmap', 'Heatmap']
        ]
      ],
      [
        'learning',
        'Learning',
        [
          ['practice', 'Practice'],
          ['after-a-break', 'After a break'],
          ['sessions', 'Sessions'],
          ['profiles', 'Profiles'],
          ['trajectories', 'Trajectories'],
          ['answer-log', 'Answer log'],
          ['stops', 'Stops'],
          // What players had been shown before their answers: the Cards log joined to the answers by device
          // (admin-cards.js renderCards); every subject's (EVERY).
          ['cards', 'Cards']
        ]
      ]
    ]
  ]
];
// Every tab as [address, name, [[view address, view name, options], ...], group slug, options]; every page's address.
// options.rank: the tab or view is only for a subject whose unit rank it names (core.js SUBJECTS rank); options.axis: a review
// view, only for a subject whose builder has that axis (REVIEW_BUILD axes).
const TABS = GROUPS.flatMap(([g, , L]) =>
  L.map(([t, n, V, o]) => [g + '/' + t, n, V.map(([v, w, vo]) => [[g, t, v].filter(Boolean).join('/'), w, vo || {}]), g, o || {}])
);
const ADM_PAGES = TABS.flatMap(t => t[2].map(([h]) => h));
// The pages drawn by renderStats from the live answer log (the other Analyses views read the stored report).
const LIVE_STATS = [
  'players/activity',
  'photos/stats/difficulty',
  'photos/review/by-difficulty',
  'analyses/difficulty/pairs',
  'analyses/difficulty/heatmap',
  'analyses/learning/answer-log',
  'analyses/learning/stops',
  // drawn by admin-cards.js renderCards, from its own read (loadCards), not from ANS
  'analyses/learning/cards'
];
const anPage = p => p.startsWith('analyses/') && !LIVE_STATS.includes(p);
// The addresses that take a thing after their page: a genus, a node of the tree, a player, a device, a point.
// The Tree tab's views, each taking a node id: Key (TREE, where the other pages link a family) and WoRMS (TREE_W).
const TREE = 'photos/tree/key',
  TREE_W = 'photos/tree/worms',
  // the Tree view an address sits under, else undefined
  treeOf = p => [TREE, TREE_W].find(x => under(p, x));
const ADM_PARAM = [TREE + '/', TREE_W + '/', 'players/list/journey/', 'players/list/anon/', 'inbox/todo/points/', 'inbox/todo/reviews/'];
// An address for the page cur names (cur is decoded): the thing after its page encoded again, so a '/' or '?' in a
// player's name stays in it.
const admAddr = p => {
  const x = ADM_PARAM.find(x => p.startsWith(x) && p.length > x.length);
  return x ? x + encodeURIComponent(p.slice(x.length)) : p;
};
// The page an address shows: itself, the page it sits under (a genus under Live, a journey under List, a point under
// Points), its first view for a group or a tab, else its group's first view, else the subject's landing page.
function admRoute(p, S = ASUBJ) {
  if (ADM_PAGES.includes(p) || ADM_PARAM.some(x => p.startsWith(x) && p.length > x.length)) return p;
  // The subject's own tabs and views first (a fish #photos opens Tree, a tab the corals do not have).
  const seg = p.split('/'),
    has = t => t[2].some(([h]) => hasPage(S, h)),
    T = TABS.find(t => t[0] === seg.slice(0, 2).join('/')) || TABS.find(t => t[3] === seg[0] && has(t)) || TABS.find(t => t[3] === seg[0]);
  return T ? (T[2].find(([h]) => hasPage(S, h)) || T[2][0])[0] : homeOf(S);
}
// The filter after '?' of the address on screen (URLSearchParams).
const hashQuery = () => new URLSearchParams(location.hash.split('?')[1] || '');
// Coverage › Games with Where to look open in full (the banner above its grid; renderCov).
const lookAll = () => cur === 'inbox/coverage/games' && hashQuery().get('look') === 'all';
// A point's own page (To do › Points; renderPoint). Not a view: it sits under Points, on its subject's side (its prefix).
const POINT_R = 'inbox/todo/points/',
  pointHash = (id, S = ASUBJ) => '#' + S.hash + POINT_R + encodeURIComponent(id);
// A review set's own page (To do › Reviews; admin-reviews.js renderRvSet), the item on screen after '?item='.
const RV_R = 'inbox/todo/reviews/';
let ptFlush = () => {}; // a point's page: writes the note being typed to the draft (renderPoint)
// The view on screen: the longest page address cur sits under.
const pageOf = () => ADM_PAGES.filter(x => under(cur, x)).sort((a, b) => b.length - a.length)[0] || TREE;
// The address on screen into ASUBJ and cur (the address after the subject's prefix, without the filter). An address
// that shows another page (a group, a tab, an old or unknown address: admRoute) is replaced by that page's, in place.
// A shared page (SHARED) keeps the subject on screen, whatever prefix it was reached with, and its address drops the
// prefix (#fish/players/list becomes #players/list, #fish/players/visits #players/visits, the fish side kept); opened
// first (a reload, a bookmark), the subject on screen last (reefid-admin-nav-subj).
let subjRead = false;
function readHash() {
  let [S, p, pre] = subjOfHash(hashNow());
  const q = admRoute(p, S);
  if (shared(q) && !pre) S = subjRead ? ASUBJ : SUBJECTS.find(x => x.id === store.get('reefid-admin-nav-subj', '')) || ADM0;
  subjRead = true;
  ASUBJ = S;
  treeIn(S);
  cur = q;
  if (cur !== p || (shared(cur) && pre)) history.replaceState(null, '', '#' + (shared(cur) ? '' : ASUBJ.hash) + admAddr(cur));
  store.set('reefid-admin-nav-subj', ASUBJ.id);
}
const tabOf = (h = pageOf()) => TABS.find(t => t[2].some(([x]) => x === h)) || TABS.find(t => t[0] === 'photos/tree');
const groupKey = () => tabOf()[3];
// Genus x view cells over their cap (capOf: CELL_MAX colonies for a game genus, CAP.sheet for a Key-only one; after
// "Add anyway"): a warning on the To do tab and on the page that shows the cell: Game coverage for a game genus, Sheet &
// ID Key coverage for a Key-only one. n = both.
let OVER = {'inbox/coverage/games': 0, 'inbox/coverage/sheets-id-key': 0, n: 0};
const overCap = () => {
  const o = {'inbox/coverage/games': 0, 'inbox/coverage/sheets-id-key': 0};
  Object.keys(DATA.gen).forEach(
    n =>
      (o[isGame(n) ? 'inbox/coverage/games' : 'inbox/coverage/sheets-id-key'] += capViews(n).filter(
        ([v]) => covOf(n, v).cap > capOf(n)
      ).length)
  );
  return {...o, n: o['inbox/coverage/games'] + o['inbox/coverage/sheets-id-key']};
};
function navs(tn) {
  // The corals' cells over the cap (OVER) on the corals' side only.
  const OV = ASUBJ.admin.cur ? {n: 0} : OVER,
    th = todoHere(tn);
  const T = tabOf(),
    g = T[3],
    page = pageOf(),
    last = store.get(subjK('reefid-admin-nav-group'), {}) || {},
    seen = store.get(subjK('reefid-admin-nav-tab'), {}) || {};
  if (last[g] !== page) {
    last[g] = page;
    store.set(subjK('reefid-admin-nav-group'), last);
  }
  if (seen[T[0]] !== page) {
    seen[T[0]] = page;
    store.set(subjK('reefid-admin-nav-tab'), seen);
  }
  const href = h => '#' + (shared(h) ? '' : ASUBJ.hash) + h,
    // The subject's pages only: a view it has, a tab with one, a group with one.
    vOk = ([h]) => hasPage(ASUBJ, h),
    tOk = t => t[2].some(vOk),
    has = (t, h) => t[2].some(([x]) => x === h),
    // A tab opens on its view used last; a header group on its tab used last.
    tabHash = t => (has(t, seen[t[0]]) && hasPage(ASUBJ, seen[t[0]]) ? seen[t[0]] : (t[2].find(vOk) || t[2][0])[0]),
    groupHash = G =>
      !(G[3] && G[3].fixed) && TABS.some(t => t[3] === G[0] && has(t, last[G[0]])) && hasPage(ASUBJ, last[G[0]])
        ? last[G[0]]
        : tabHash(TABS.find(t => t[3] === G[0] && tOk(t)) || TABS.find(t => t[3] === G[0])),
    over = `${OV.n} genus × view cell${OV.n === 1 ? '' : 's'} over the cap (${CELL_MAX} colonies, Coverage › Games; ${CAP.sheet} for a Key-only genus, Coverage › Sheets & ID Key)`,
    // Counts: on a view in its switch, on a tab in the tab row and the phone menu.
    vcnt = h =>
      (h === 'inbox/todo/all' || h === 'inbox/todo/reports') && th
        ? ` ${th}`
        : h === 'inbox/todo/points' && ptOpen()
          ? ` ${ptOpen()}`
          : h === 'inbox/todo/reviews' && typeof rvOpen === 'function' && rvOpen()
            ? ` ${rvOpen()}` // the review sets still open: on this view only, never the Inbox's count (R4)
            : h === 'inbox/todo/photo-checks' && typeof chkOpen === 'function' && chkOpen()
              ? ` ${chkOpen()}` // the photo checks' proposals not done yet: on this view only
              : OV[h]
                ? ` ⚠ ${OV[h]}`
                : '',
    tcnt = t => (t[0] === 'inbox/todo' && th ? ` (${th})` : t[0] === 'inbox/coverage' && OV.n ? ' ⚠' : '');
  const sw = $('subj');
  if (sw && SUBJECTS.length > 1) {
    sw.innerHTML = SUBJECTS.map(S => {
      const n = subjTodo(S, tn);
      // The same page on the other side, never the side's page used last: sameOn. A player's page stays that player's
      // (their journey in the other subject). The same page keeps its filter after '?' (a player's heatmap stays that
      // player's; Where to look in full).
      const to = playerPage(cur) ? cur : sameOn(S, cur),
        q = to === cur && location.hash.includes('?') ? '?' + location.hash.split('?')[1] : '';
      return `<a href="#${esc(S.hash + admAddr(to) + q)}" data-subj="${esc(S.id)}" aria-pressed="${S === ASUBJ}" title="${esc(S.name)}${n ? `: ${n} to do` : ''}"${shared(cur) ? ' tabindex="-1" aria-disabled="true"' : ''}>${subjSvg(S)}<span class="adm-sjn">${esc(S.name)}</span>${n ? `<b class="adm-scnt">${n}</b>` : ''}</a>`;
    }).join('');
    // On a shared page (the list of players, Visits) the switch is inert: the page is the same on both sides; it still shows the
    // side the other pages are on.
    sw.classList.toggle('off', shared(cur));
    sw.hidden = false;
  }
  $('modes').hidden = false;
  document.querySelectorAll('#modes [data-mode]').forEach(a => {
    const G = GROUPS.find(x => x[0] === a.dataset.mode);
    a.hidden = !TABS.some(t => t[3] === G[0] && tOk(t));
    if (a.hidden) return;
    a.href = href(groupHash(G));
    a.textContent = G[1] + (G[0] === 'inbox' && th ? ` (${th})` : '') + (G[0] === 'inbox' && OV.n ? ' ⚠' : '');
    if (G[0] === 'inbox') a.title = OV.n ? over : '';
    a.setAttribute('aria-current', String(G[0] === g));
  });
  const sub = $('subnav');
  if (sub) {
    const V = T[2].filter(vOk).length > 1 ? T[2].filter(vOk) : [];
    sub.innerHTML =
      `<span class="adm-subtabs">${TABS.filter(t => t[3] === g && tOk(t))
        .map(
          t =>
            `<a class="adm-fchip plain" href="${esc(href(tabHash(t)))}" aria-pressed="${t === T}"${t[0] === 'inbox/coverage' && OV.n ? ` title="${esc(over)}"` : ''}>${t[1]}${tcnt(t)}</a>`
        )
        .join('')}</span>` +
      (V.length
        ? `<span class="adm-qseg adm-lvseg adm-views" role="group" aria-label="${esc(T[1])} view">${V.map(
            ([h, t]) => `<a href="${esc(href(tvKeep(h)))}" data-view="${esc(h)}" aria-pressed="${h === page}">${t}${vcnt(h)}</a>`
          ).join('')}</span>`
        : '');
    sub.classList.toggle('has-views', !!V.length);
    sub.hidden = false;
  }
  const ms = $('modesel');
  if (ms) {
    ms.innerHTML = GROUPS.map(
      ([k, t]) =>
        `<optgroup label="${t}">${TABS.filter(x => x[3] === k && tOk(x))
          .map(x => `<option value="${esc(href(x === T ? page : tabHash(x)))}"${x === T ? ' selected' : ''}>${x[1]}${tcnt(x)}</option>`)
          .join('')}</optgroup>`
    ).join('');
    ms.hidden = false;
  }
}
// Which kind of page this is (help text, the Stats-style views): not the header tab, see groupKey().
const modeKey = () =>
  cur === 'inbox/coverage/games' && ASUBJ.rank === 'family'
    ? 'fishcov'
    : cur.startsWith('players/list/journey/') || cur.startsWith('players/list/anon/')
      ? 'journey'
      : cur.startsWith(POINT_R)
        ? 'point'
        : anPage(cur)
          ? (k => (k ? 'an-' + k : 'an'))(typeof anKey === 'function' && anKey(cur)) // its help (admin-analyses.js)
          : LIVE_STATS.includes(cur)
            ? 'stats'
            : {
                'players/list': 'users',
                'players/groups': 'groups',
                'players/visits': 'visits',
                'photos/review/quality': 'quality',
                'photos/review/growth-form': 'form',
                'photos/review/ease': 'fishrev',
                'photos/review/phase-framing': 'fishrev',
                'photos/review/light-proposals': 'lightprop',
                'photos/review/cover-proposals': 'coverprop',
                'inbox/todo/all': ASUBJ.admin.cur ? 'fishtodo' : 'todo',
                'inbox/todo/reports': 'triage',
                'inbox/todo/errors': 'events',
                'inbox/todo/alerts': 'alerts',
                'inbox/todo/health': 'health',
                'inbox/todo/points': 'points',
                'inbox/todo/reviews': 'reviews',
                'inbox/todo/photo-checks': 'checks',
                'inbox/coverage/games': 'cov',
                'inbox/coverage/sheets-id-key': 'kcov',
                'inbox/coverage/rights': 'rights',
                'photos/look-alikes': ASUBJ.rank === 'family' ? 'fishmont' : 'mont',
                'photos/candidates': 'cand'
              }[cur] || (cur.startsWith(RV_R) ? 'rvset' : treeOf(cur) ? treeBuild(ASUBJ).help : 'genus');
// ---- The fish units page (on the book's families: docs/reviews/2026-11-06-fish-units-plan.md §6) ----
// Photos › Tree › Key (#fish/photos/tree/key/<node id>): the key's classification as a tree (key group, family, genus,
// species: fuTreeOf below), each node a page of its own (renderTree, its pages TREE_BUILD tree's), common names first; an IMR
// tag on the families and genera of the IMR course (the All | IMR filter, FU_IMR). Photos in play (curation.json fish
// add, autosort.js treePhotoOn): featured first (TREEFEAT), then the game's order (core.js easyRank), never by who took them
// (treeOrder; rule P1), each the one fish tile (fishTile, bindFishTiles). The family's choices go to curation.json fish
// genera keyed by family id (treePick), through the draft and Publish only (rule A1); ✓ Validated once treeNeeds has
// nothing to say. Fish data load once (fishLoad).
// A photo's judgment: the pass's (data/suggest.json), else the game record's own ease and tags (a reference photo is judged
// outside data/suggest.json; fish-game.json keeps its e and jt).
const fuJ = f => {
  const g = ((FISHC && FISHC.gj) || {})[f],
    j = ((SUG && SUG[TK]) || {})[f];
  return sortJudge(DRAFT[TK] || {}, f, g, j);
};
// A subject's part of the curation as the pages read a photo's tags, ease, phase and crop: what the auto-sort wrote that the
// pass has judged anew since is left out, so the pass's value shows, as the game plays it (autosort.js sortView; for
// reading only: a writer takes the draft's own part, rule A1).
const readView = F => sortView(F, SUG && SUG[TK], FISHC && FISHC.byF);
// The tags an edit of photo f starts from: what the pages show (readView: the pass's where it judged anew, with the source's
// juvenile flag as the build copies it), else the pass's, so changing one row never puts back a value the page no longer
// shows. A write still goes against the real draft (treePhotoSet, rule A1).
const viewTags = (f, jt) => treeTagsMine(readView(DRAFT[TK] || {}), f, jt) || jt || '';
// Whether a crop (or rotation) is on photo f as the game reads it: the draft's, or the pass's, which it reads anew in place of
// the copy the auto-sort wrote.
const cropOn = (F, f) => {
  const j = ((SUG && SUG[TK]) || {})[f];
  return !!((readView(F).crop || {})[f] || (j && j.c && sortReads(F, f, j).includes('crop')) || fishRot(f));
};
let FU_IMR = store.get('reefid-admin-fu-imr', 'all'); // the family list: 'all' or 'imr' (the IMR course's only)
let FU_WALL = false; // this tab: a wink species' photos in play all shown, not only TREET.wink of them (fishWinkFold)
// A subject's ranks, broadest first (SUBJECTS sheets), else its unit's alone (SUBJECTS rank): the one helper every
// question about a subject's ranks reads (docs/reviews/2026-11-19-admin-one-engine.md §2: ranksOf), a flat subject's
// one rank alike.
const ranksOf = (S = ASUBJ) => (Object.keys(S.sheets || {}).length ? Object.keys(S.sheets) : [S.rank || S.one]);
// The rank of a node id of subject S: the rank whose sheet prefix it carries (f:, g:), else its narrowest rank (an id of
// its own spelling: a fish species, s091).
const fuRankOf = (S, id) => {
  const R = ranksOf(S);
  return R.find(r => (S.sheets || {})[r] && String(id).startsWith(S.sheets[r])) || R[R.length - 1];
};
// The rubric a subject declares (SUBJECTS admin.tags, laid out by core.js treeRubric), read here and nowhere else: its Tags
// rows (tagRows), the flags Pierre may set (tagFlags), and a photo's tags in words (tagText). Nothing here knows which
// subject it reads: what differs between subjects is what each declares. A value or flag marked said is one the tools write
// and no button offers.
const tagList = (S, k) => ((S && S.admin && S.admin.tags) || {})[k] || [];
const tagOffered = ([, , , m]) => !(m && m.said);
// The Tags rows: [position, name, [[value, label, tooltip?]...]].
const tagRows = S =>
  ((S && S.admin && S.admin.tags && S.admin.tags.names) || []).map((n, i) => [
    i,
    n,
    tagList(S, i)
      .filter(tagOffered)
      .map(([v, l, , m]) => [v, l, ...(m && m.tip ? [m.tip] : [])])
  ]);
// The flags' buttons: [letter, label].
const tagFlags = S =>
  tagList(S, 'flags')
    .filter(tagOffered)
    .map(([k, l]) => [k, l]);
// A subject's words for its tags: one map per position and one for the flags, the letter to its words ('' = unsaid). The
// short line says only what makes a photo harder; full, the Candidates' judged line, also what a value's `full` adds (the
// good views and sizes, juvenile).
function tagWords(S, full) {
  const say = ([, , w, m]) => (full && m && m.full != null ? m.full : w || ''),
    map = k => Object.fromEntries(tagList(S, k).map(e => [e[0], say(e)]));
  return {pos: [0, 1, 2, 3, 4, 5, 6].map(map), flags: map('flags')};
}
// A photo's code in words, as subject S's rubric (the tree subject in force by default) says it.
function tagText(jt, S = FISHS, full = false) {
  if (!jt) return '';
  const W = tagWords(S, full);
  return [...W.pos.map((m, i) => m[jt[i]]), ...[...jt.slice(7)].map(c => W.flags[c])].filter(Boolean).map(esc).join(' · ');
}
// A unit's IMR tag: "IMR", its IMR name in the tooltip; a family IMR teaches with another (the Soapfishes) says so.
const fuImr = u =>
  u.imr
    ? `<span class="adm-src adm-imrt" title="${ORG.course}: ${esc(u.imr)}">${ORG.short}</span>`
    : u.imrWith
      ? `<span class="adm-src adm-imrt" title="${ORG.course}: taught with the ${esc(u.imrWith)}">${ORG.short}</span>`
      : '';
// A fish photo with its crop for the previews (crSrc, through its suggested-crop path): the admin's (curation.json fish
// crop, [0, 0, 1, 1] = uncropped on purpose), else the judging pass's; and the admin's rotation (fish rot).
const fuP = p =>
  p
    ? {
        ...p,
        j: {c: (readView(DRAFT[TK] || {}).crop || {})[p.f] || (fuJ(p.f) || {}).c || null, ro: rotNorm(((DRAFT[TK] || {}).rot || {})[p.f])}
      }
    : p;
// A node's page in the Key view (where the other pages send a family: Coverage, reports, Pairs), and in the Tree view on
// screen (TT_VIEW: its tree, its crumbs, its cards and selects).
const fuHref = id => '#' + ASUBJ.hash + TREE + '/' + encodeURIComponent(id);
let TT_VIEW = TREE;
const tvHref = id => '#' + ASUBJ.hash + TT_VIEW + '/' + encodeURIComponent(id);
// Everything the page needs from the draft, once per render: each species' photos in play, the photos sent elsewhere
// with Not this, and the species whose photos changed since the published file (the list's dots).
// An add with other species one could take for its subject, or not sorted yet (core.js treeOther: the admin's tag and
// legacy m refined by the pass's o or k) is out of play: listed apart (other), never counted in play.
function fuData() {
  const F = DRAFT[TK] || {},
    S0 = SAVED[TK] || {},
    gone = [];
  // The adds in play, then everything else the game plays (the sure candidates and the reference photos that enter by
  // themselves): a photo once, under its photo id, the admin's add (the draft's) first. autosort.js treeHeld, which the Gap
  // column counts the run's draft with too.
  const cur = treeCur(FISHS, DRAFT),
    {play, other} = treeHeld(F, fuJ, f => FISHC.byF[f] || {f}, treeGameIn(FISHC.plays, cur));
  Object.entries(F.out || {}).forEach(([f, to]) => {
    const p = FISHC.byF[f];
    if (p && to !== p.sid) gone.push({...p, to});
  });
  // A species is dirty when any of its photos' choices differs from the published file: in or out of play, and the crop,
  // rotation, ease, phase and tags Publish sends too (the rows' dot and the Tree's Draft tag).
  const dirty = new Set();
  // a photo's species: its record's, else its species in the game's list, whether it still plays or not (a game photo the
  // records do not hold, removed or excluded since)
  const inGame = {};
  (FISHC.plays || []).forEach(p => p.f && p.sp && !(p.f in inGame) && (inGame[p.f] = p.sp));
  const sidOf = f => (FISHC.byF[f] ? FISHC.byF[f].sid : inGame[f]);
  ['add', 'seen', 'exclude', 'out', 'crop', 'rot', 'ease', 'phase', 'tags'].forEach(k =>
    [...new Set([...Object.keys(F[k] || {}), ...Object.keys(S0[k] || {})])].forEach(
      f => !same((F[k] || {})[f], (S0[k] || {})[f]) && sidOf(f) && dirty.add(sidOf(f))
    )
  );
  return {F, cur, play, other, gone, dirty};
}
// A family's game species (fish.json order: most common first) and its photos in play by species, in the page's order;
// its cover (the admin's pick while in play, else the family's first photo in the game's order); what it still needs.
function fuFam(u, D) {
  const sp = FISHC.species,
    ok = s => sp[s] && !sp[s].out,
    // its species', then its genera's genus-level photos (gl: the genus's own row, under its id)
    ids = [...u.species.filter(ok), ...u.genera.map(g => g.id).filter(g => (D.play[g] || []).length)],
    V = readView(D.F), // the order, the cover and the needs read the ease and tags as the game does
    rows = Object.fromEntries(ids.map(sid => [sid, treeOrder(D.play[sid] || [], V, u.id, sid, fuJ)])),
    k = (D.F.genera || {})[u.id] || {},
    all = ids.flatMap(s => [...rows[s].feat, ...rows[s].rest]),
    // the admin's pick while in play, else the family's first photo in the game's order across all its species (core.js easyRank
    // as the game's card cover: reference-level first)
    cover = treeCoverOf(all, V, u.id, fuJ);
  return {rows, k, all, cover, needs: treeNeeds(u, D.play, sp, V, fuJ), n: u.species.filter(ok).length};
}
const fuName = sid => (FISHC.species[sid] || {}).name || (FISHC.genera[sid] ? FISHC.genera[sid].name + ' sp.' : sid);
// A species whose candidate photos come from another iNaturalist taxon (fish.json photoTaxon: the Pacific form
// iNaturalist splits off): one short line where the admin shows its photos (its section on the family's
// page, its Candidates card); the IMR name stays the species' own. '' for every other species.
const fishPtx = s => {
  const x = s && s.photoTaxon;
  return x && x.name
    ? `<small class="adm-ptx">Photos from <i>${esc(x.name)}</i> (iNat)${x.note ? ', ' + esc(x.note) : ''}; ${ORG.short} name kept</small>`
    : '';
};
// ---- One fish photo's tools, wherever the admin shows it to act on (a reported photo gets the tools of its page) ----
// Its family's page (Photos › Tree), To do's reports and flags, Health's photos everyone misses: one renderer
// (fishTile) and one binder (bindFishTiles), so the tools can never drift apart. A photo in play: Feature, ★ Cover,
// Remove (the one Remove: out for good, treeRemove), Not this (a candidate photo), Crop (with the rotation) and Tags (its
// Ease, phase and the rubric's tag rows and flags, as the fish Candidates card has them: admin-fish.js fishRows, unfolded on
// this tile only). A count of Other species, confusable (code k: another species one could take for the subject) or
// Unclear set on a photo in play also takes it out of play (a reviewed mark, as ✕ Reject: it stays a candidate), in the
// same Undo step: the game never plays such a photo (rule P3; core.js treeOther, autosort.js treeSure, tools/fish_game.py
// judged_sure). A photo not in play but not decided (a candidate, a stopgap photo): Remove, Not this, and Crop and Tags for a
// candidate; one already out says how (removed, not this, rejected).
const FT_OPEN = new Set(); // this tab: the tiles whose tag rows are unfolded (by photo)
let FT_REC = {}, // the records of the fish tiles drawn, by photo (for Enlarge and Crop)
  FT_LOAD = null; // the family pages' data asked for by a tile (fishRepTile)
// fuData and each family's fuFam, once per draft (fish part), published file and game list: a report or a Health page asks
// for a few photos of many families.
let FUD = null;
const fuDataM = () =>
  FUD && FUD.k === TK && FUD.fish === DRAFT[TK] && FUD.saved === SAVED && FUD.plays === FISHC.plays
    ? FUD
    : (FUD = {k: TK, fish: DRAFT[TK], saved: SAVED, plays: FISHC.plays, D: fuData(), E: {}});
const fuFamM = u => {
  const M = fuDataM();
  return (M.E[u.id] = M.E[u.id] || fuFam(u, M.D));
};
// The family (Photos › Tree page) of species sid: fish.json's, else the unit that lists it.
const fishFamOf = sid =>
  !sid || !FISHC
    ? ''
    : (FISHC.species[sid] || FISHC.genera[sid] || {}).family ||
      ((FISHC.units || []).find(u => u.species.includes(sid) || u.genera.some(g => g.id === sid)) || {}).id ||
      '';
// The state of photo f in the draft: 'removed' (the one Remove: exclude), 'not this', 'rejected' (a reviewed mark, seen:
// ✕ Reject, Out of play, a P3 count, and the old Remove), or '' (in play or undecided). A photo moved with Not this and then
// added under its corrected species is in play there (core.js treePhotoOn), not "not this".
const fishState = f => {
  const F = DRAFT[TK] || {},
    o = (F.out || {})[f];
  return (F.exclude || {})[f]
    ? 'removed'
    : o && !((F.add || {})[f] === o && treePhotoOn(F, f, o))
      ? 'not this'
      : (F.seen || {})[f]
        ? 'rejected'
        : '';
};
// A photo's tags as the game reads them: the admin's, the admin's legacy count m with the pass's o or k (core.js
// treeCount), else the pass's. The pass's watermark flag reaches tags the auto-sort copied, never the admin's own
// (autosort.js treeTagsMine), as the game reads them (tools/fish_game.py marked).
const fuJt = (F, f) => {
  const pass = (fuJ(f) || {}).jt || '',
    mine = treeTagsMine(F, f, pass);
  if (!mine) return pass;
  const c = treeCount(mine, pass);
  return c && c !== mine[6] ? mine.slice(0, 6) + c + mine.slice(7) : mine;
};
// p: the photo's record; o: {sid, fam (its family id), play (in play: on its family's page), st: {num} (featured),
// cover (the cover shown), picked (the admin's pick), XI (treeIdx of the draft's fish part), lead (caption first), cap (caption
// last), open (an Open in Tree link), extra (more actions), flag (a flag's key: the tools that take the photo out
// also clear it)}.
function fishTile(p, o) {
  const F = DRAFT[TK] || {},
    f = p.f,
    sid = o.sid,
    out = o.play ? '' : fishState(f),
    cand = !!(FISHC && FISHC.byF[f]),
    x = (o.XI || treeIdx(F))[f],
    J = fuJ(f),
    V = readView(F), // the draft as the game reads it (tags, ease, phase, crop the pass judged anew since): reading only
    ease = (V.ease || {})[f] || (J || {}).e,
    ph = treePhase(p, J, V),
    jt = fuJt(V, f),
    num = (o.st || {}).num,
    isCover = !!(o.cover && o.cover.f === f),
    // On a node's page only (o.path: the photo's node ids by rank, broadest first, from its unit: TREE_BUILD tree; o.lv:
    // the page's node along it): ★ Cover sets the cover of the page's node (a genus's, a species'...); elsewhere its
    // unit's. The admin's picks at the other ranks are marked, each by its rank's word (ranksOf: the subject's, never a
    // list of our own).
    RK = ranksOf(),
    path = o.path || [o.fam],
    lv = o.path ? Math.min(o.lv || 0, path.length - 1) : 0,
    // the admin's pick on node k, under either of the photo's names (a reference photo and its candidate copy: core.js treePid)
    pick = k => {
      const c = k && ((F.genera || {})[k] || {}).cover;
      return c && treePid(c) === treePid(f) ? 1 : 0;
    },
    // A juvenile is never a cover, at any rank (autosort.js treeJuv), unless the admin confirms it (autosort.js
    // treeCoverJ): ★ Cover on one asks first (admin-covers.js JUV_Q, data-juv); a pick on it not confirmed is ignored (by
    // the page's covers and the app's) and flagged; its button then takes it off.
    juv = treeJuv(p, J, F),
    raw = o.play ? path.map(pick) : [],
    held = raw.map((x, i) => !!x && (!juv || treeCoverJ(F, path[i], p))),
    ignored = raw.some((x, i) => x && !held[i]),
    // the admin's picks in force at the other ranks than the page's (the page's own: isCover, the cover in force there)
    picks = held.map((x, i) => (i === lv ? 0 : x)),
    more = picks.some(Boolean),
    cvOn = !!raw[lv],
    cvMark =
      o.path || more
        ? `${path
            .map((x, i) => (i === lv ? isCover : picks[i]) && cap1(RK[i] || ''))
            .filter(Boolean)
            .join(' · ')} cover`
        : 'Cover',
    rows = !out && (o.play || cand) && FT_OPEN.has(f),
    btn = (a, t, more = '') => `<button type="button" data-fu="${a}"${more} title="${t}">${t}</button>`,
    crop = cropOn(F, f);
  FT_REC[f] = p;
  const acts = out
    ? `<span class="adm-src view">${out}</span>`
    : (o.play
        ? `${btn('feat', 'Feature', ` aria-pressed="${!!num}"`)}<button type="button" data-fu="cover" aria-pressed="${!!cvOn}"${juv ? ' data-juv' : ''} title="${o.path ? `${cap1(RK[lv] || '')} cover` : 'Cover'}">★ Cover</button>`
        : '') +
      btn('remove', 'Remove') +
      (cand ? '<button type="button" data-fu="not" title="Not this species">Not this</button>' : '') +
      (o.play || cand
        ? `<button type="button" data-fu="crop" class="${crop ? 'on' : ''}" aria-pressed="${crop}" title="Crop">Crop</button><button type="button" data-fu="tags" aria-pressed="${rows}" title="Tags">Tags</button>`
        : '');
  return tileFrame({
    cls: ` adm-ftile${num ? ' is-feat' : ''}${isCover || more ? ' is-cover' : ''}${rows ? ' is-tags' : ''}`,
    attrs: ` data-f="${esc(f)}" data-sid="${esc(sid || '')}" data-fam="${esc(o.fam || '')}"${o.path ? ` data-cvk="${esc(path[lv] || '')}"` : ''}${o.flag ? ` data-fflag="${esc(o.flag)}"` : ''}${o.play ? ' data-play' : ''}`,
    zoom: 'data-fu="zoom"',
    photo: p.src ? `<img ${crSrc(fuP(p), 1)} alt="" loading="lazy" draggable="false">` : '',
    tools: '',
    num: num ? `<span class="adm-num">${num}</span>` : '',
    mark: isCover || more ? `<span class="adm-covermark">${cvMark}</span>` : '',
    cap: `${o.lead || ''}<span class="adm-src o-${origin(p)}">${esc((FISHS.admin.origins.find(y => y[0] === origin(p)) || [, origin(p)])[2])}</span>${rightsTag(p)}${nameTag(p, FISHS)}${x && x.d.kind !== 'r' && !x.d.check && !x.d.undone ? '<span class="adm-src adm-autot" title="Auto-sort">auto</span>' : ''}${ease ? `<span class="adm-src adm-fease" title="Ease 1-5 (5 very easy)">ease ${ease}</span>` : ''}${ph ? `<span class="adm-src view">${esc(ph)}</span>` : ''}${ignored ? '<span class="adm-src rej adm-fjcv" title="A juvenile you have not confirmed as the cover: this pick is ignored">cover ignored</span>' : ''}${refLevel({e: ease, jt}) ? '<span class="adm-src view" title="Reference level: ease 4-5 with the reference look">reference</span>' : ''}<span class="adm-t">${tagText(jt)}</span>${o.cap || ''}`,
    acts: `${acts}${o.open && o.fam ? `<a class="chip" data-fu-open href="${esc(famHref(o.fam))}">Open in Tree</a>` : ''}${o.extra || ''}${rows ? `<div class="adm-ftrows">${fishRows(V, p, J, false, sid && FISHC.entry[sid], true, sid && FISHC.species[sid])}</div>` : ''}`
  });
}
// The one Remove of a tree subject's photo (Pierre, 2026-11-21 05:48, option A: "un bouton remove, là en un clic la photo ne
// revient jamais, avec un undo juste après, une liste des photos retirées"; the corals' is ACT.remove): out for good, its
// part's exclude (autosort.js treeExclude: the add goes, imports skip it, it counts against the auto-sort's keep: treeKeepOf),
// out of the covers and featured photos of its family fam (treeDrop), its flag cleared (key: the flag's, To do's flags), one
// Undo step; the toast carries the Undo button (toastUndo), the Tree's Removed list puts it back (admin-nodephotos.js
// NODE_PHOTOS.tree). more(): words after "Removed.", read once the draft holds the Remove (a Check's answer, admin-fish.js
// toldMsg: the Undo button stays beside it, as the corals' checkToast).
function treeRemove(fam, f, key, more = () => '') {
  DRAFT[TK] = treeExclude(treeDrop(DRAFT[TK] || {}, fam, f), f);
  if (key) {
    const L = {...flagsOf(DRAFT)};
    delete L[key];
    flagsSet(DRAFT, ASUBJ, L);
  }
  saveDraft();
  render();
  const m = more();
  toastUndo(`Removed.${m ? ' ' + m : ''}`);
}
// A node page's tile (TREE_BUILD tree page): st {num} for a featured photo; cover: the page node's cover in force; path: the
// photo's node ids from its unit down (its unit, its genus, its species for fish), lv: the page's node along it (★ Cover
// sets that node's cover).
const fuTile = (sid, p, st, cover, XI, path, lv) => fishTile(p, {sid, fam: path[0], path, lv, play: true, st, cover, XI});
// The clicks of every fish tile in scope: each one click and one Undo step. zoom(f, tile): the enlarged photo (default:
// that photo alone, its family's name and species in the caption).
function bindFishTiles(scope, o = {}) {
  const sp = (FISHC && FISHC.species) || {};
  scope.querySelectorAll('[data-fu]').forEach(el => {
    const a = el.dataset.fu,
      tl = el.closest('[data-f]'),
      f = tl && tl.dataset.f,
      sid = tl && tl.dataset.sid,
      fam = tl && (tl.dataset.fam || o.fam);
    if (!f) return;
    // One change to the fish part; one that takes the photo out of play also clears its flag (To do's flags).
    const fx = (fn, msg, gone) => {
      DRAFT[TK] = fn(DRAFT[TK] || {});
      if (gone && tl.dataset.fflag) {
        const L = {...flagsOf(DRAFT)};
        delete L[tl.dataset.fflag];
        flagsSet(DRAFT, ASUBJ, L);
      }
      saveDraft();
      render();
      if (msg) toast(msg);
    };
    const p = FT_REC[f] || (FISHC && FISHC.byF[f]) || {f};
    el.onclick = ev => {
      ev.stopPropagation();
      if (a === 'zoom') {
        if (o.zoom) return o.zoom(f, tl);
        return zoomSet([fuP(p)], 0, q => lbCap(FISHC ? fuName(sid) : q.t || '', q, (sp[sid] || {}).common || ''));
      }
      if (!FISHC) return;
      if (a === 'feat') {
        const r = treeFeat(DRAFT[TK], fam, sid, f);
        if (r.full) return toast(`Already ${TREEFEAT} featured: remove one first.`);
        return fx(() => r.F);
      }
      // The cover of the page's node (the tile's data-cvk: a node page only), else the unit's. On a juvenile (data-juv)
      // that is not the admin's pick there yet, the question first (admin-covers.js JUV_Q): yes sets it with its
      // confirmation (autosort.js treeCoverYes), one Undo step; no changes nothing. A second click takes it off as usual.
      if (a === 'cover') {
        const k = tl.dataset.cvk || fam,
          on = el.getAttribute('aria-pressed') === 'true';
        if (!k) return;
        if (el.hasAttribute('data-juv') && !on) return confirm(JUV_Q) && fx(F => treeCoverYes(F, k, f));
        return fx(F => treeCover(F, k, f));
      }
      if (a === 'remove') return treeRemove(fam, f, tl.dataset.fflag);
      if (a === 'back') return fx(F => treeNotThis(F, f, sid, sid));
      // A photo the admin added held out for other species (Tree's "Other species, out of play"): back in play with
      // the count Other species, no risk (o).
      if (a === 'keepo')
        return fx(
          F => treePhotoSet(F, f, 'tags', treeTag(fuJt(F, f) || '', 6, 'o')),
          'Other species, no risk: in play. Undo (Ctrl+Z) brings it back.'
        );
      if (a === 'tags') {
        if (FT_OPEN.has(f)) FT_OPEN.delete(f);
        else FT_OPEN.add(f);
        return render();
      }
      if (a === 'crop') {
        const J = fuJ(f) || {};
        return fishCrop(p, J.c || p.cr, J.c || p.cr, fn => fx(fn));
      }
      if (a === 'not') {
        // The species to send it to: the others of its family (drawn on demand: a family may have 60 species), or none.
        const u = (FISHC.units || []).find(x => x.id === fam),
          others = ((u && u.species) || []).filter(x => x !== sid && sp[x] && !sp[x].out);
        el.outerHTML = `<select data-funot aria-label="Not this species"><option value="">Not this</option><option value="x">No game species</option>${others.length ? `<optgroup label="${esc((u && u.name) || '')}">${others.map(x => `<option value="${esc(x)}">${esc(fuName(x))}</option>`).join('')}</optgroup>` : ''}</select>`;
        const sel = tl.querySelector('[data-funot]');
        sel.focus();
        sel.onchange = () => {
          const to = sel.value;
          if (!to) return;
          fx(
            F => treeNotThis(treeDrop(F, fam, f), f, to, sid),
            to === 'x' ? 'Not this: no game species. Undo (Ctrl+Z) brings it back.' : `Not this: sent to ${fuName(to)} as its candidate.`,
            true
          );
        };
      }
    };
  });
  // The tag rows of an unfolded tile (admin-fish.js bindFishRows), on the admin's code, else the pass's or the game
  // record's. A count of Other species, confusable or Unclear on a photo in play also takes it out of play (rule P3), in
  // the same step; Other species, no risk keeps it in play.
  scope.querySelectorAll('.adm-ftile .adm-ftrows').forEach(R => {
    const tl = R.closest('[data-f]'),
      f = tl.dataset.f,
      fam = tl.dataset.fam,
      play = tl.hasAttribute('data-play');
    bindFishRows(
      R,
      f,
      () => viewTags(f, (fuJ(f) || {}).jt),
      (fn, w) => {
        const off = play && w && w.pos === 6 && (w.v === 'k' || w.v === 'x');
        DRAFT[TK] = off ? treeReject(treeDrop(fn(DRAFT[TK] || {}), fam, f), f) : fn(DRAFT[TK] || {});
        if (off && tl.dataset.fflag) {
          const L = {...flagsOf(DRAFT)};
          delete L[tl.dataset.fflag];
          flagsSet(DRAFT, ASUBJ, L);
        }
        saveDraft();
        render();
        if (off)
          toast(
            `${w.v === 'k' ? 'Other species, confusable' : 'Subject not obvious'}: out of play (rule P3). Undo (Ctrl+Z) brings it back.`
          );
      }
    );
  });
}
// The wink's surprise card as players meet it (quiz.js winkShow): its photo, "Which family?", its name among the three
// absurd choices (the right one marked), and both feedback lines.
const fuWink = (u, cover) =>
  `<section class="adm-row adm-wink"><h3>Wink <small>a surprise card, never counted</small></h3><div class="adm-winkc">${cover && cover.src ? `<img ${crSrc(fuP(cover), 1)} alt="">` : '<span class="none"></span>'}<div><p class="adm-winkq">Which ${esc(ASUBJ.one)}? <span class="adm-src">Surprise</span></p><div class="adm-winka">${[[u.id, u.name], ...(u.wink.choices || [])].map(([id, l]) => `<span class="${id === u.id ? 'ok' : ''}">${esc(l)}</span>`).join('')}</div>${u.wink.right ? `<p><b>✓</b> ${esc(u.wink.right)}</p>` : ''}${u.wink.wrong ? `<p><b>✗</b> ${esc(u.wink.wrong)}</p>` : ''}</div></div></section>`;
// ---- Photos › Tree (docs/ROADMAP.md "The Tree tab") ----
// The tree subjects' classifications are read from the section their build wrote (tools/tree_section.py: data/<subject id>-tree.json,
// TSEC; taxtree.js ttSection), never built here (the study's step 13: one place that knows each subject's references).
// The Key view: the identification key's classification as a tree (taxtree.js, any depth and any ranks): each key group
// (k:<its number>, k:none for a family with none), its families (their unit ids, f:…), their genera (g:…) and species
// (fish.json ids), the species in the game only and the genera holding one, as the family's page shows them. The node pages
// (renderTree, TREE_BUILD tree) read the tree and these fields only: rank, the small grey word of a row (the subject's sheet
// ranks, SUBJECTS sheets, broadest first; the key's group); unit, a node of the game's unit rank (a family: its page holds
// the choices of everything under it, featured photos and ✓ Validated, curation.json fish genera under its id); sci, its
// scientific name or names; it, a name set in italics (a genus); imr, imrWith, its IMR tag (the section's: tag, its words as
// the rows show them, is made here). The section holds what the sources give; what comes from the photos is added at load:
// the genus-level leaves (fuGlLeaves) and each node's unit record (u, g), read from the units the page holds.
let TT = null; // {units, T}
// A subject's public content, in the admin's spelling before any registry, photo list or demo answer uses it.
// A registry needs every file (null on a missing file); pages with optional data use an empty map instead.
async function readContent(S, file, get = fetch) {
  const r = await get(file, {cache: 'no-cache'});
  if (!r.ok) return null;
  const j = await r.json();
  // The demo also reads the published curation for its pools. Keep that shared file as it came.
  return file === FILE ? j : doorIn(j, S.id);
}
const optionalContent = (S, file) =>
  readContent(S, file).then(
    j => j || {},
    () => ({})
  );
// The builds' tree sections by subject id ({} when a file is missing), and the one read of a subject's file.
const TSEC = {},
  treeSecLoad = S => (TSEC[S.id] ? Promise.resolve(TSEC[S.id]) : optionalContent(S, `data/${S.id}-tree.json`).then(x => (TSEC[S.id] = x)));
// A view of the section of the subject whose units these are (FISHS: FISHC's), never the page's (the trees are kept per units,
// and another subject's page may build them first: Covers, a third subject); null while it is not read.
const fuSection = view => ttSection(TSEC[(FISHS || ASUBJ).id], view);
// The leaf of a genus's genus-level photos (fuGlLeaves), and the unit a leaf's photos are in play for (its sid: a species,
// or the genus of a genus-level leaf; the node's own id for any other).
const glId = g => 'gl:' + g,
  leafSid = (T, x) => (T.node.get(x) || {}).sid || x;
// The genus-level leaves of a view's nodes N, in place: for each genus of GL (the genera with genus-level photos: gl, sp the
// genus's id; the sea slugs' observations agreed at the genus only; in play or candidates), a leaf of their own after the
// genus's species, its photos the genus's (sid its id), never a species (core.js treeGlOf). genus(n): is n a genus of the
// key; leaf(genus node) → the leaf's node; its place in this view.
function fuGlLeaves(N, GL, genus, leaf) {
  const last = new Map();
  N.forEach((n, i) => {
    if (genus(n) && GL.has(n.id)) last.set(n.id, {i, n});
    else if (last.has(n.up)) last.get(n.up).i = i;
  });
  [...last.values()].sort((a, b) => b.i - a.i).forEach(({i, n}) => N.splice(i + 1, 0, leaf(n)));
}
function fuTreeOf(U) {
  if (TT && TT.units === U) return TT.T;
  const sec = fuSection('key'),
    N = sec ? sec.nodes : [],
    unit = new Map(U.map(u => [u.id, u])),
    // the genera with genus-level photos
    GL = new Set([...(FISHC.plays || []).filter(p => p && p.gl).map(p => p.sp), ...Object.keys(FISHC.cand).filter(k => FISHC.genera[k])]);
  N.forEach(n => {
    if (n.unit) {
      n.u = unit.get(n.id);
      n.tag = fuImr(n);
    } else if (!n.sid && unit.has(n.up)) {
      n.g = unit.get(n.up).genera.find(g => g.id === n.id);
      n.tag = fuImr(n);
    }
  });
  fuGlLeaves(
    N,
    GL,
    n => !!n.g,
    g => ({id: glId(g.id), name: `${g.name} sp.`, sci: '', it: true, rank: 'genus level', up: g.id, sid: g.id, gl: true})
  );
  TT = {units: U, T: ttBuild(N)};
  return TT.T;
}
// The WoRMS view (views Key | WoRMS, one parent per classification): the reference taxonomy's classification as a tree,
// from the section's worms view (tools/tree_section.py: fish.json ref, WoRMS's AphiaIDs each {name, rank, parent}, above the
// same leaves as the Key view's, in its order: the species in the game, under the parent of their reference (fish.json species
// ref), at any depth and any WoRMS rank: class, order, suborder, family, subfamily, tribe, genus…; the rank's word in lower
// case, as the Key's). Ids: a species keeps its id (one node in both views: its page, its cover, its choices are the same);
// every taxon above it is w:<AphiaID> (a namespace of its own: never a key id, since the key's families and genera are not
// WoRMS's: Labridae holds the Wrasses and the Parrotfishes, Pycnochromis five of the key's Chromis). A w: node stores
// nothing (no data shape is decided for it): its page is read-only, its cover the default by the rule. Its tags are read in
// the Key (fuFilters): a filter passes the Key's leaves (taxtree.js ttPass), shown here with their WoRMS ancestors (ttReach),
// so the same species in both views. Its problems (a leaf with no reference, a reference or a parent missing: the build's;
// a cycle: the tree's) are the bar's. A genus-level leaf (gl, added at load as in the Key) sits under its genus's WoRMS node
// (the section's `at`), its id the Key's.
let TW = null; // {units, T}
function fuWormsOf(U) {
  if (TW && TW.units === U) return TW.T;
  const sec = fuSection('worms'),
    K = fuTreeOf(U),
    N = sec ? sec.nodes : [],
    problems = sec ? sec.problems : [],
    gl = [...K.node.values()].filter(n => n.gl);
  // each genus-level leaf after the last species of its genus, under the genus's WoRMS node
  gl.forEach(n => {
    const mine = new Set(K.kids.get(n.sid).filter(x => x !== n.id)),
      at = sec && sec.at[n.sid],
      leaf = {id: n.id, name: n.name, sci: n.sci, rank: n.rank, it: true, sid: n.sid, gl: true, ref: null};
    if (at) leaf.up = at;
    else problems.push({id: n.id, why: 'no reference'});
    let i = N.length - 1;
    while (i >= 0 && !mine.has(N[i].id)) i--;
    N.splice(i < 0 ? N.length : i + 1, 0, leaf);
  });
  const T = ttBuild(N);
  T.problems = [...problems, ...T.problems];
  TW = {units: U, T};
  return T;
}
// A Tree view's address keeping the node on screen when that view has it too (a fish species, a coral genus: one node in
// both views), for the view switch; else the view alone (its first page).
const tvKeep = h => {
  const v = treeOf(h),
    c = treeOf(cur);
  if (!v || !c || v === c) return h;
  const id = cur.slice(c.length + 1),
    T = id && tvTree(v);
  return T && T.node.has(id) ? h + '/' + encodeURIComponent(id) : h;
};
// A node page's path from the root (Photos › Tree, every subject), each ancestor a link to its page in the view on
// screen, the node last (the phone's way back up).
const ttCrumbs = (T, sel) =>
  `<nav class="adm-crumbs" aria-label="Path">${ttPath(T, sel)
    .map(x => (x === sel ? `<b>${ttName(T.node.get(x))}</b>` : `<a href="${esc(tvHref(x))}">${ttName(T.node.get(x))}</a>`))
    .join('<span aria-hidden="true"> › </span>')}</nav>`;
// The Tree's tags' select (every subject: its adapter's filters FL, [{k, grp, t, on}]), by kind, each with the leaves it
// shows under All | IMR (nOf(filter), counted in word: 'sp.', 'genera'; none: disabled, unless chosen); on while a tag
// is chosen.
const ttTagSel = (FL, tag, nOf, word) =>
  `<select class="adm-fgsel adm-ttag${tag ? ' on' : ''}" data-tttag aria-label="Tag"><option value="">Tag…</option>${[
    ...new Set(FL.map(x => x.grp))
  ]
    .map(
      g =>
        `<optgroup label="${esc(g)}">${FL.filter(x => x.grp === g)
          .map(x => {
            const c = nOf(x);
            return `<option value="${esc(x.k)}"${x === tag ? ' selected' : !c ? ' disabled' : ''}>${esc(x.t)} · ${c} ${word}</option>`;
          })
          .join('')}</optgroup>`
    )
    .join('')}</select>`;
// A node's name as a page shows it (italics for a scientific name alone: a genus).
const ttName = n => (n.it ? `<i>${esc(n.name)}</i>` : esc(n.name));
// The photos in play of node id under unit u (e: its fuFam), in its page's order: the unit's own (fuFam's: its species
// in fish.json's order), else its leaves' in the tree's order, each featured first, then the game's order. The node
// pages, their headings and Cover proposals (admin-covers.js coverList) read the same list, so they agree on a cover.
const fuNodePhotos = (T, u, e, id) =>
  id === u.id
    ? e.all
    : ttLeaves(T, id)
        .map(x => leafSid(T, x))
        .flatMap(s => (e.rows[s] ? [...e.rows[s].feat, ...e.rows[s].rest] : []));
// What is unfolded, per subject and view (a convenience of this browser): the ids of the open nodes; none saved yet = the
// roots open (the Key's groups with their families, as the list was; WoRMS's classes with their orders).
let TT_OPEN = null,
  TT_SEL = null, // the view and node the last address named (its ancestors unfold, once)
  TT_FOC = null; // the row with the keyboard's focus (the roving tabindex)
const ttOpen = T => {
  const k = subjK('reefid-admin-tree-open' + (TT_VIEW === TREE ? '' : '-' + TT_VIEW.split('/').pop()));
  if (!TT_OPEN || TT_OPEN.k !== k) TT_OPEN = {k, on: new Set(store.get(k, null) || T.roots)};
  return TT_OPEN.on;
};
const ttKeep = () => TT_OPEN && store.set(TT_OPEN.k, [...TT_OPEN.on]);
// One row of the tree (the WAI-ARIA tree pattern, a flat list: aria-level, aria-posinset, aria-setsize; aria-expanded on
// a node with children only; one row in the Tab order), its content from row(node).
const ttRow = (T, r, sel, foc, row) =>
  `<a role="treeitem" href="${esc(tvHref(r.id))}" class="adm-tt${r.id === sel ? ' cur' : ''}" data-tt="${esc(r.id)}" aria-level="${r.level}" aria-posinset="${r.pos}" aria-setsize="${r.size}"${r.kids ? ` aria-expanded="${r.open}"` : ''} aria-selected="${r.id === sel}" tabindex="${r.id === foc ? 0 : -1}" style="--lv:${r.level - 1}"><span class="adm-ttw"${r.kids ? ' data-tt-tog' : ''} aria-hidden="true">${r.kids ? (r.open ? '▾' : '▸') : ''}</span>${row(T.node.get(r.id), r)}</a>`;
// The rank's word, small and grey, first in the row's small line, when the node has one.
const ttRank = n => (n.rank ? `<span class="adm-ttr">${esc(n.rank)}</span> · ` : '');
// The tree's rows and keys, drawn into box (its .adm-tree), kept across the page's renders: unfold and fold redraw the
// rows only (the page and the list's scroll stay), a key moves the focus as the pattern says, Enter or a click opens the
// node's page (its address), the ▸ folds or unfolds.
function ttMount(box, T, shown, sel, row) {
  const open = ttOpen(T);
  let rows = [];
  const draw = () => {
    rows = ttRows(T, open, shown);
    if (!rows.some(r => r.id === TT_FOC)) TT_FOC = rows.some(r => r.id === sel) ? sel : (rows[0] || {}).id;
    box.innerHTML = rows.map(r => ttRow(T, r, sel, TT_FOC, row)).join('');
  };
  const focus = (id, keep) => {
    const el = box.querySelector(`[data-tt="${CSS.escape(id)}"]`);
    if (!el) return;
    TT_FOC = id;
    box.querySelectorAll('[tabindex="0"]').forEach(x => x.setAttribute('tabindex', '-1'));
    el.setAttribute('tabindex', '0');
    el.focus({preventScroll: !!keep});
  };
  const set = (ids, on) => {
    ids.forEach(x => (on ? open.add(x) : open.delete(x)));
    ttKeep();
    draw();
  };
  draw();
  box.onclick = e => {
    const t = e.target.closest('[data-tt-tog]');
    if (!t) return;
    e.preventDefault();
    const id = t.closest('[data-tt]').dataset.tt;
    set([id], !open.has(id));
    focus(id);
  };
  box.onkeydown = e => {
    const it = e.target.closest('[data-tt]');
    if (!it || e.ctrlKey || e.metaKey || e.altKey) return;
    const a = ttKey(T, rows, it.dataset.tt, e.key);
    if (!a) return;
    e.preventDefault();
    if (a.select) location.hash = tvHref(a.select);
    else if (a.focus) focus(a.focus);
    else {
      const id = it.dataset.tt;
      if (a.open) set([a.open], true);
      else if (a.close) set([a.close], false);
      else set(a.openAll, true);
      focus(id);
    }
  };
  box.onfocusin = e => {
    const it = e.target.closest('[data-tt]');
    if (it && it.dataset.tt !== TT_FOC) focus(it.dataset.tt);
  };
  return {focus};
}
// A node's content, the same in the tree's row and on a group page's card (fuRow(T, E, D).row(node)): a family its
// cover, names, circle, species, photos in play, what it needs, Validated and the draft's dot; a genus or a key group its
// species and photos in play; a species its scientific name, photos in play and the draft's dot. E: each family's fuFam,
// D: fuData; the counts rolled up once (taxtree.js ttRoll): nSp species and nPh photos in play under each node.
// The circle in force of unit x: the draft's when the admin's edit applies (the structure editor, admin-content.js
// structBox; core.js structEntries, a stale one included), else fish.json's; null for in no circle. One read per draft.
let FU_CIRC = null;
const fuCircle = x => {
  const Cm = contentOf(DRAFT, ASUBJ);
  if (!FU_CIRC || FU_CIRC.Cm !== Cm || FU_CIRC.R !== FISHC.raw)
    FU_CIRC = {
      Cm,
      R: FISHC.raw,
      m: new Map(
        structEntries(ASUBJ, FISHC.raw, Cm)
          .circles.filter(e => e.state !== 'orphan')
          .map(e => [e.id, e.e.v])
      )
    };
  return FU_CIRC.m.has(x.id) ? FU_CIRC.m.get(x.id) : x.circle;
};
function fuRow(T, E, D) {
  const F = D.F,
    S0 = SAVED[TK] || {},
    nSp = ttRoll(T, n => (n.sid && !n.gl ? 1 : 0)),
    nPh = ttRoll(T, n => (n.sid ? (D.play[n.sid] || []).length : 0)),
    ph = id => `${nPh[id]} photo${nPh[id] === 1 ? '' : 's'}`,
    // a node's own choices changed since the published file (its cover at any rank: curation.json fish genera by node id)
    mine = k => !same((F.genera || {})[k], (S0.genera || {})[k]);
  const row = n => {
    if (n.u) {
      const x = n.u,
        c = E[x.id].cover,
        // its own choices, its genera's and species' covers, or its photos changed since the published file
        dirty = [x.id, ...x.genera.map(g => g.id), ...x.species].some(mine) || x.species.some(s => D.dirty.has(s)),
        nd = E[x.id].needs;
      return `<span class="adm-g">${c && c.src ? `<img ${crSrc(fuP(c), 1)} alt="" loading="lazy">` : '<span class="none"></span>'}<span>${esc(x.name)} ${fuImr(x)}
      <small>${ttRank(n)}${x.sci.length ? `<i>${esc(x.sci.join(', '))}</i> · ` : ''}${x.wink ? 'wink' : fuCircle(x) == null ? 'no circle' : `circle ${esc(circleLab(ASUBJ, fuCircle(x)))}`} · ${E[x.id].n} sp. · ${ph(x.id)}${nd.length ? ` · <b class="warnc" title="${esc(nd.join(' · '))}">${esc(nd[0])}</b>` : ''}</small></span><span class="dots">${E[x.id].k.ok ? (nd.length ? '<b class="dot warn" title="Validated, incomplete">!</b>' : '<b class="dot done" title="Validated">✓</b>') : ''}${dirty ? '<b class="dot" title="Draft not published yet">●</b>' : ''}</span></span>`;
    }
    if (n.sid)
      return `<span class="adm-ttn">${n.gl ? ttName(n) : esc(n.name)}<small>${ttRank(n)}${n.sci ? `<i>${esc(n.sci)}</i> · ` : ''}${ph(n.id)}</small></span>${D.dirty.has(n.sid) || mine(n.sid) ? '<span class="dots"><b class="dot" title="Draft not published yet">●</b></span>' : ''}`;
    // a key genus, a key group, or a WoRMS taxon (n.ref: its draft's dot from its species, as a genus's)
    return `<span class="adm-ttn${n.g || n.ref ? '' : ' adm-ttk'}">${n.g ? `<i>${esc(n.name)}</i> ${fuImr(n.g)}` : ttName(n)}<small>${ttRank(n)}${nSp[n.id]} sp. · ${ph(n.id)}</small></span>${(n.g && mine(n.id)) || ((n.g || n.ref) && ttLeaves(T, n.id).some(s => D.dirty.has(leafSid(T, s)) || mine(s))) ? '<span class="dots"><b class="dot" title="Draft not published yet">●</b></span>' : ''}`;
  };
  return {row, nSp, ph};
}
// The Tree's tags as filters (docs/ROADMAP.md "The Tree tab": the IMR entries, circles and look-alikes as tags and
// filters, never extra parents), beside All | IMR and combined with it: each a test on a node of the Key's tree at the
// rank its data has, read through the leaves (taxtree.js ttPass), so both views show the same species. Only what some
// node carries is offered: a circle per value the units carry; the look-alikes, the pairs of units the IMR course
// compares (autosort.js treePairs, as Photos › Look-alikes: fish.json declares them between families only), any or one;
// Needs photos, a species under its target (its heading's warning: observations in play / treeTarget); Needs work, a unit
// whose ✓ Validated waits (treeNeeds, its row's warning); Draft, a node whose own choices changed since the published file
// (the rows' dot, each change on its node: a unit's cover or ✓, a genus's or a species' cover, a species' photos or the
// photos featured for it). [{k, grp, t, on(node)}]; T the Key's tree, E each unit's fuFam, D fuData.
function fuFilters(T, U, E, D) {
  const F = D.F,
    S0 = SAVED[TK] || {},
    ent = (X, k) => (X.genera || {})[k],
    mine = k => !same(ent(F, k), ent(S0, k)),
    // a unit's own choices but the photos it features for its species (each counted on its species)
    own = k => {
      const {feat: a, ...x} = ent(F, k) || {},
        {feat: b, ...y} = ent(S0, k) || {};
      return !same(x, y);
    },
    feat = (k, s) => !same(((ent(F, k) || {}).feat || {})[s], ((ent(S0, k) || {}).feat || {})[s]),
    // a unit's name, or one of its genera's (a subject whose pairs join genera: SUBJECTS structure pairs rank)
    name = id => (U.find(x => x.id === id) || U.flatMap(x => x.genera || []).find(g => g.id === id) || {}).name || id,
    sp = FISHC.species,
    out = [];
  // The circles in force (the draft's: fuCircle), None for a family taken off the game, each in the subject's own words
  // (admin-content.js circleLab).
  const cs = [...new Set(U.map(fuCircle))];
  cs.filter(c => c != null)
    .sort((a, b) => a - b)
    .forEach(c => out.push({k: 'c' + c, grp: 'Circle', t: 'Circle ' + circleLab(ASUBJ, c), on: n => !!n.unit && fuCircle(n.u) === c}));
  if (cs.includes(null)) out.push({k: 'cnone', grp: 'Circle', t: 'No circle', on: n => !!n.unit && fuCircle(n.u) == null});
  // The pairs: the base's (treePairs) and the ones added (admin-content.js pairRows), each saying when it is withdrawn or
  // added (the structure editor's tools for it in the bar: structBar); Any look-alike, the pairs in force. The pair
  // rows are of the rank the subject declares its pairs at (SUBJECTS structure pairs): the families' (the fish), or the
  // genera's (the sea slugs: the base's pairs come from pairRows alone, the genus look of seaslug.json).
  const PR = typeof pairRows === 'function' ? pairRows(ASUBJ, FISHC.raw, contentOf(DRAFT, ASUBJ)) : [],
    byK = new Map(PR.map(r => [r.key, r])),
    inU = new Set([...U.map(u => u.id), ...U.flatMap(u => (u.genera || []).map(g => g.id))]),
    P0 = treePairs(U),
    P = [...P0, ...PR.filter(r => !P0.some(p => p.k === r.key) && inU.has(r.a) && inU.has(r.b)).map(r => ({k: r.key, A: r.a, B: r.b}))],
    live = p => !byK.has(p.k) || byK.get(p.k).v === 1,
    word = p => {
      const r = byK.get(p.k);
      return r && r.e && (r.state === 'fresh' || r.state === 'stale') ? (r.v === 1 ? ' (added)' : ' (withdrawn)') : '';
    },
    inP = new Set(P.filter(live).flatMap(p => [p.A, p.B]));
  if (P.length) out.push({k: 'look', grp: 'Look-alikes', t: 'Any look-alike', on: n => inP.has(n.id)});
  P.forEach(p =>
    out.push({k: 'look:' + p.k, grp: 'Look-alikes', t: `${name(p.A)} · ${name(p.B)}${word(p)}`, on: n => n.id === p.A || n.id === p.B})
  );
  // Shared names: the families a name shared with another family, or a kind word, reaches (admin-content.js namesFams; the
  // Names box of each family's page holds its choices). Only a subject whose built file has a name index.
  const NF = typeof namesFams === 'function' ? namesFams(namesFile(FISHC.raw), F.names) : new Set();
  if (NF.size) out.push({k: 'names', grp: 'Names', t: 'Shared names', on: n => !!n.unit && NF.has(n.id)});
  out.push(
    {
      k: 'photos',
      grp: 'To do',
      t: 'Needs photos',
      on: n => !!n.sid && towardObs(D.play[n.sid]) < treeTarget(sp[n.sid])
    },
    {k: 'work', grp: 'To do', t: 'Needs work', on: n => !!n.unit && E[n.id].needs.length > 0},
    {
      k: 'draft',
      grp: 'To do',
      t: 'Draft',
      on: n =>
        n.unit
          ? own(n.id)
          : n.sid
            ? D.dirty.has(n.sid) ||
              mine(n.id) ||
              feat(
                ttNearest(T, n.id, x => x.unit),
                n.sid
              )
            : !!n.g && mine(n.id)
    }
  );
  return out;
}
// The tree of the view on screen beside a node's page (renderTree): sel the node the address names, row its rows' content
// (the builder's: fuRow, admin-coraltree.js ctRow), vis the nodes the filters show (null: all), hadF: the tree had the
// keyboard's focus before the page was drawn again, top: the tree's scroll then (kept: a click on a photo draws the page
// again, the tree stays where it was). A new address (another node, or the same leaf in the other view) unfolds its
// ancestors and brings its row into view.
function treeMount(T, sel, row, vis, hadF, top) {
  const box = $v.querySelector('.adm-tree');
  if (!box) return;
  const fresh = TT_VIEW + ' ' + sel !== TT_SEL;
  if (fresh) {
    const o = ttOpen(T);
    ttPath(T, sel)
      .slice(0, -1)
      .forEach(x => o.add(x));
    ttKeep();
    TT_SEL = TT_VIEW + ' ' + sel;
    TT_FOC = sel;
  }
  const M = ttMount(box, T, vis, sel, row),
    c = box.querySelector('.adm-tt.cur'),
    list = box.closest('.adm-list');
  if (fresh || top == null) c && c.scrollIntoView({block: 'nearest'});
  else if (list) list.scrollTop = top;
  if (hadF) M.focus(TT_FOC, !fresh); // a redraw keeps the tree where it was
}
// The Light proposals asked for once by a Tree page (its juvenile-cover confirmation reads them: admin-light.js lightJOf).
let LIGHT_TREE = false;
// tree build: begin
// Photos › Tree, one page for every subject (docs/reviews/2026-11-19-admin-one-engine.md §5 step 4, Dup-1; Pierre,
// 2026-11-20: one admin adapted to each subject): renderTree draws any subject's tree and node pages. What differs between
// subjects, how a subject's trees, rows, tags and node pages are built from its data, is decided here and nowhere else, by
// the data shape the subject declares (SUBJECTS flat, rule S1), as the registry is (reg): a flat subject's from its
// data.json (the corals: admin-coraltree.js ctTree, ctRow, ctFilters, and its genus's photos, admin-nodephotos.js
// coralLive), a tree subject's from its files (the fish and the sea slugs: fuTreeOf, fuWormsOf, fuRow, fuFilters, and its
// node pages' photos below). Each builder gives:
//   help         its page's help (HELP)
//   ready, load  whether its data is in, and the promise that reads it
//   tree(v)      the tree of a view (TREE, TREE_W), null while its data loads
//   open(S, v)   one render's context, or {note} when there is nothing to show: T the Key's tree (the one every choice is
//                written through), TV the tree on screen, R its rows ({row, ph, cnt}: a node's row, its photos, its count of
//                leaves in words), filters (the Tag… options, [{k, grp, t, on}]), word (what Tag… counts), imr (All | IMR:
//                {on(node), tip}, null when no node carries the IMR course's tag), base (the content editor's data), and
//                optionally opt(node) (a word after a unit in the select), warn(sel) (a warning in every page's bar),
//                preview(sel, node) (the site's page) and page(sel, node), the node's own page: null for a page of its
//                children's cards, else {thumb, name, bar, why, body, boxes, card, bind} (each optional: its cover, its
//                name and counts, its tools after the drill-down, its cover's why after the bar, its body instead of the
//                cards, the content editor's Structure and Sheet boxes above it, the cards' own drawing, its binder).
// Never a test on which subject: a builder knows only its data shape.
const TREE_BUILD = {
  // The corals: a one-rank tree of genera built in memory from data.json (no species rank: a photo's species is a name).
  // No cover above the genera: no stored shape there, and the default rule of the tree subjects (the most seen near the
  // centre) needs observers per genus the coral data does not hold.
  flat: {
    help: 'ctree',
    ready: () => !!TSEC[ASUBJ.id],
    load: () => treeSecLoad(ASUBJ),
    tree: v => ctTree(v),
    open(S, view) {
      const T = ctTree(TREE),
        TV = ctTree(view);
      if (!TV.node.size)
        return {note: `No ${S.many} in the tree section yet (python3 tools/tree_section.py writes data/${S.id}-tree.json).`};
      const RG = reg(S),
        R = ctRow(TV);
      return {
        T,
        TV,
        R,
        base: DATA,
        word: S.many,
        // the base's classic pairs and the draft's pair entries (ctFilters rows), the shared photo lists' counts
        filters: ctFilters(
          [...T.node.values()].filter(n => n.genus),
          {
            pairs: classicPairs(),
            rows: typeof pairRows === 'function' ? pairRows(S, DATA, contentOf(DRAFT, S)) : [],
            needs,
            waiting: m => pending(m).length,
            draft: changed(),
            removed: npCount.removed
          }
        ),
        imr: {on: x => !!x.slate, tip: {all: 'Every genus', imr: `The ${ORG.slate}`}},
        preview: (sel, n) => (n.genus ? `./?draft#${routeOut('sheet-' + sel)}` : './?draft'),
        // A genus: its cover and why, what it needs and every tool of the former Photos › Genera › Live page (the shared
        // node-photos section's live part, admin-nodephotos.js coralLive: the tools in the bar, the views' grids,
        // Candidates and Not this genus in the body), under its Structure and Sheet; a cover is a genus's
        // (curation.json genera[<genus>].cover).
        page(sel, n) {
          if (!n.genus) return null;
          const g = RG.gen[sel] || {},
            c = coverOf(sel),
            nc = pending(sel).length,
            why = c ? (c.picked ? 'Your ★ cover' : 'Default: no ★ cover picked (the genus page’s automatic one)') : 'No photo on the site',
            live = npOf().live(sel);
          return {
            thumb: c
              ? `<button type="button" class="adm-sthumb${c.picked ? ' mine' : ''}" data-f="${esc(c.f)}" data-act="zoomcover" title="Cover"><img src="${img(c, 1)}" alt="${esc(unameT(sel))} cover"></button>`
              : '',
            name: `${uname(sel)}<small>${ttRank(n)}${g.n ? 'No. ' + g.n : g.x ? 'not ' + ORG.short : '★'} · ${R.ph(sel)}${nc ? ` · ${nc} candidate${nc === 1 ? '' : 's'}` : ''}</small>`,
            bar: live.bar,
            why: `<small class="adm-cvwhy">${esc(why)}</small>`,
            body: live.body,
            boxes: true,
            bind: () => live.bind($v)
          };
        }
      };
    }
  },
  // A tree subject: the key's classification (key groups, units, genera, species) and WoRMS's above the same leaves, from
  // its files (fish.json or seaslug.json, as fishLoad reads them: FISHC). Its units' pages hold the choices of everything
  // under them (curation.json <part>.genera by node id); a cover at every rank, the default by the rule (admin-covers.js
  // nodeCover), a WoRMS taxon's read-only (no data shape is decided for it).
  tree: {
    help: 'units',
    ready: () => !!(FISHC && FISHC.plays),
    load: () => fishLoad(true),
    tree: v => (FISHC && FISHC.units && FISHC.units.length ? (v === TREE_W ? fuWormsOf(FISHC.units) : fuTreeOf(FISHC.units)) : null),
    open(S, view) {
      const U = FISHC.units;
      if (!U.length) return {note: 'No families in fish.json yet.'};
      // T: the Key's tree (every choice the page writes); TV: the tree of the view on screen (the same in the Key view).
      const T = fuTreeOf(U),
        TV = view === TREE_W ? fuWormsOf(U) : T,
        RK = ranksOf(S);
      if (!T.node.size) return {note: `No tree section yet (python3 tools/tree_section.py writes data/${S.id}-tree.json).`};
      if (!TV.node.size) return {note: 'No reference taxonomy in fish.json yet.'};
      const D = fuData(),
        E = Object.fromEntries(U.map(x => [x.id, fuFam(x, D)])),
        F = D.F,
        XI = treeIdx(F),
        R = fuRow(TV, E, D),
        sp = FISHC.species,
        leafOf = x => !T.kids.get(x).length,
        tvLeaf = x => !TV.kids.get(x).length;
      // The admin's ★ covers ignored because a judgement made after the pick tags the photo a juvenile (a juvenile is never
      // a cover), on any node of the Key's tree, each on its own page's photos (admin-covers.js juvCovers, as the node's bar
      // says why): a warning in the bar of every Tree page, linking to the first other one, its title their names.
      const FG = F.genera || {},
        jU = new Map(
          U.flatMap(x =>
            ttUnder(T, x.id)
              .filter(k => (FG[k] || {}).cover)
              .map(k => [k, x])
          )
        ),
        jIds = juvCovers([...jU.keys()], k => fuNodePhotos(T, jU.get(k), E[jU.get(k).id], k), F, fuJ, leafOf);
      return {
        T,
        TV,
        R: {...R, cnt: id => `${R.nSp[id]} sp.`},
        base: FISHC.raw,
        word: 'sp.',
        filters: fuFilters(T, U, E, D),
        // All | IMR only for a tree some of whose families or genera the IMR course names (none for the sea slugs)
        imr: U.some(x => x.imr || x.imrWith || x.genera.some(g => g.imr)) ? {on: x => !!x.tag} : null,
        opt: x => (x.u && (x.u.imr || x.u.imrWith) ? ' · ' + ORG.short : ''),
        warn: sel =>
          jIds.length
            ? `<a class="warnc adm-fjign" href="${esc(fuHref(jIds.find(k => k !== sel) || jIds[0]))}" title="${esc(jIds.map(k => T.node.get(k).name).join(', '))}">${jIds.length} ★ cover${jIds.length > 1 ? 's' : ''} now juvenile</a>`
            : '',
        // A node's page: a WoRMS taxon (w:<AphiaID>) read-only, its cover in force by the rule (never a ★: no data shape
        // is decided for it) and its children's cards; above the units (a key group), its children's cards (null); a unit
        // (a family) or a node under one: its photos in play, a section per leaf (species) inside a block per node
        // between (genus), its cover in force with why (admin-covers.js nodeCover, nodeCoverWhy), ★ Cover on its photos
        // sets this node's cover (autosort.js treeCover, under its id); the unit's own page adds its wink card,
        // ✓ Validated and what it needs. The tiles' tools stay their unit's (fishTile with the unit's id). In the WoRMS
        // view a species (one node in both views) has its Key page's body, every choice through the Key's tree (T).
        page(sel, n) {
          const wo = !T.node.has(sel),
            uid = wo ? null : ttNearest(T, sel, x => x.unit),
            u = uid ? U.find(x => x.id === uid) : null,
            hThumb0 = (cv, t) =>
              cv && cv.src
                ? `<button type="button" class="adm-sthumb${t ? ' mine' : ''}" data-f="${esc(cv.f)}" data-sid="${esc(cv.sid || cv.sp || '')}" data-fu="zoom" title="${esc(cap1(n.rank || ''))} cover"><img ${crSrc(fuP(cv), 1)} alt="${esc(n.name)} cover"></button>`
                : '';
          if (wo) {
            // Each species' photos in play as its Key page lists them (its unit's fuFam), so a node's default cover is the
            // rule's on the same photos; a species card shows the species' own cover in force. A genus-level leaf (gl:g:…)
            // and its photos are keyed by the photo unit (its sid, g:…), as the Key's cvOf.
            const PL = {};
            U.forEach(x => Object.entries(E[x.id].rows).forEach(([s, r]) => (PL[s] = [...r.feat, ...r.rest])));
            const cvw = x =>
                nodeCover(
                  (TV.node.get(x) || {}).gl ? leafSid(TV, x) : x,
                  ttLeaves(TV, x).flatMap(s => PL[leafSid(TV, s)] || []),
                  F,
                  fuJ,
                  tvLeaf(x)
                ),
              C = cvw(sel),
              cv = C.p;
            return {
              thumb: hThumb0(cv, false),
              why: `<small class="adm-cvwhy">${esc(nodeCoverWhy(C, (FISHC.centre || {}).name))}</small>`,
              card: x => {
                const c = cvw(x).p;
                return `<a class="adm-tcard" href="${esc(tvHref(x))}" data-ttc="${esc(x)}"><span class="adm-g">${c && c.src ? `<img ${crSrc(fuP(c), 1)} alt="" loading="lazy">` : '<span class="none"></span>'}${R.row(TV.node.get(x))}</span></a>`;
              },
              bind: () =>
                bindFishTiles($v, {
                  zoom: () => zoomSet([fuP(cv)], 0, p => lbCap(fuName(p.sid || p.sp), p, (sp[p.sid || p.sp] || {}).common || ''))
                })
            };
          }
          if (!u) return null;
          const e = E[u.id],
            base = ttPath(T, u.id).length - 1,
            // the page node's place along its photos' paths from the unit (0 the unit, 1 a genus, 2 a species): ★ Cover's rank
            lv = ttPath(T, sel).length - 1 - base,
            pathOf = x => ttPath(T, x).slice(base),
            photosOf = x => fuNodePhotos(T, u, e, x),
            // a genus-level leaf's cover is kept under its genus's id, as its ★ Cover writes it
            cvOf = x => nodeCover((T.node.get(x) || {}).gl ? leafSid(T, x) : x, photosOf(x), F, fuJ, leafOf(x)),
            C = cvOf(sel),
            cv = C.p,
            P = photosOf(sel),
            // the units its leaves' photos are in play for (a genus-level leaf's: its genus, leafSid)
            LV = new Set(ttLeaves(T, sel).map(x => leafSid(T, x))),
            // the candidates still waiting in each of its leaves (autosort.js treeWaiting: not in play, by photo id,
            // rejected nor gone), as Coverage counts them
            W = treeWaiting(FISHC.cand, F, D.play),
            nC = [...LV].reduce((a, s) => a + (W[s] || []).length, 0),
            unitPage = sel === u.id,
            // A heading's cover: the one in force, small, enlarged on a tap; ringed when it is the admin's pick.
            hThumb = (p, picked, t) =>
              p && p.src
                ? `<button type="button" class="adm-sthumb adm-hthumb${picked ? ' mine' : ''}" data-f="${esc(p.f)}" data-sid="${esc(p.sid || p.sp || '')}" data-fu="zoom" title="${t}${picked ? ' ★' : ''}"><img ${crSrc(fuP(p), 1)} alt="" loading="lazy"></button>`
                : '';
          // One section per leaf (species): its heading (its cover, its name opening its page, observations against its
          // target, photos, candidates waiting) and its photos in play, featured first, then the game's order. A wink
          // family's species (met only on the surprise cards: docs/ROADMAP.md "Surprise-only species") shows TREET.wink of
          // them, the surprise card's own first (autosort.js fishWinkFold), the rest behind its "N more" chip (FU_WALL);
          // every photo still counts. x: the leaf's node id; its photos' unit, sid (leafSid: a genus-level leaf's photos
          // are its genus's, its ★ Cover the genus's: its path stops at the genus).
          const sect = x => {
            const sid = leafSid(T, x),
              gl = !!T.node.get(x).gl,
              {feat} = e.rows[sid],
              all = [...feat, ...e.rows[sid].rest],
              wf = u.wink ? fishWinkFold(e.rows[sid], u.wink.photos) : null,
              rest = wf ? (FU_WALL ? [...wf.show, ...wf.fold] : wf.show) : e.rows[sid].rest,
              more = wf ? wf.fold.length : 0,
              s = sp[sid] || {name: T.node.get(x).name},
              nPh = all.length,
              obs = towardObs(all),
              tg = treeTarget(s),
              out = all.filter(p => !shown(p)).length,
              nc = (W[sid] || []).length,
              c = cvOf(x),
              path = gl ? pathOf(x).slice(0, -1) : pathOf(x),
              // its common name, its scientific name below; a species with none (the sea slugs: scientific names only)
              // its scientific name once
              nm = gl || !s.common ? `<i>${esc(s.name)}</i>` : esc(s.common);
            return `<section class="adm-row" data-sid="${esc(sid)}"><h3>${hThumb(c.p && {...c.p, sid}, c.by === 'mine', `${cap1(RK[path.length - 1] || '')} cover`)}${x === sel ? nm : `<a class="adm-nlink" href="${esc(tvHref(x))}">${nm}</a>`} <small>${gl ? 'genus level · ' : s.common ? `<i>${esc(s.name)}</i> · ` : ''}<b class="${obs < tg ? 'warnc' : ''}" title="Observations in play toward the target (your own are outside it) / target">${obs}/${tg}</b> · ${nPh} photo${nPh === 1 ? '' : 's'}${out ? ` · <b>${out} filtered out</b>` : ''}${nc ? ` · <span title="Candidates waiting (Photos › Candidates)">${nc} candidate${nc === 1 ? '' : 's'}</span>` : ''}</small>${more ? ` <button type="button" class="adm-chip adm-fwall" data-fuwall aria-pressed="${FU_WALL}" title="Photos in play beyond the ${TREET.wink} shown: ${FU_WALL ? 'tap to hide them' : 'tap to show them'}">${more} more</button>` : ''}${fishPtx(s)}</h3>
      <div class="adm-grid">${feat.map((p, i) => (shown(p) ? fuTile(sid, p, {num: i + 1}, cv, XI, path, lv) : '')).join('')}${rest
        .filter(shown)
        .map(p => fuTile(sid, p, {}, cv, XI, path, lv))
        .join('')}</div>${nPh ? '' : '<p class="note">No photo in play.</p>'}</section>`;
          };
          // The subtree under the page's node, any depth: a leaf its section; a node between, a block with its heading (its
          // cover, its name opening its page, its leaves' count) around its children's; the page's node itself, its
          // children's alone.
          const block = x => {
            if (leafOf(x)) return e.rows[leafSid(T, x)] ? sect(x) : '';
            const inner = T.kids.get(x).map(block).join('');
            if (x === sel || !inner) return inner;
            const m = T.node.get(x),
              c = cvOf(x),
              nS = ttLeaves(T, x).filter(s => e.rows[s] && !T.node.get(s).gl).length;
            return `<section class="adm-fgen" data-gen="${esc(x)}"><h3 class="adm-fgenh">${hThumb(c.p, c.by === 'mine', `${cap1(m.rank || '')} cover`)}<a class="adm-nlink" href="${esc(tvHref(x))}">${ttName(m)}</a> ${m.tag || ''} <small>${nS} species</small></h3>${inner}</section>`;
          };
          const body = block(sel);
          // Photos of its leaves sent elsewhere with Not this (the admin's click only), with Put back.
          const G = D.gone.filter(p => LV.has(p.sid)),
            outRow = G.length
              ? `<section class="adm-row adm-out"><h3>Not this species <small>${G.length} photo${G.length > 1 ? 's' : ''}</small></h3>
    <div class="adm-grid">${G.map(
      p => `<figure class="adm-tile is-hidden" data-f="${esc(p.f)}" data-sid="${esc(p.sid)}" data-fam="${esc(u.id)}"><button type="button" class="adm-ph" data-fu="zoom" aria-label="Enlarge">${p.src ? `<img ${crSrc(fuP(p), 1)} alt="" loading="lazy">` : ''}</button>
      <figcaption>${rightsTag(p)}<span class="adm-t"><i>${esc(fuName(p.sid))}</i> → ${p.to === 'x' ? 'no game species' : `<i>${esc(fuName(p.to))}</i>`}</span></figcaption>
      <div class="adm-acts"><button type="button" data-fu="back">Put back</button></div></figure>`
    ).join('')}</div></section>`
              : '';
          // Its photos out of play for other species one could take for the subject, or not sorted yet (treeOther; rule
          // P3), with Keep in play (the admin's count o: other species in view, no risk of confusion) and Remove.
          const K = D.other.filter(p => LV.has(p.sid)),
            otherRow = K.length
              ? `<section class="adm-row adm-out" data-fother><h3>Other species, out of play <small>${K.length} photo${K.length > 1 ? 's' : ''}</small></h3>
    <div class="adm-grid">${K.map(
      p => `<figure class="adm-tile is-hidden" data-f="${esc(p.f)}" data-sid="${esc(p.sid)}" data-fam="${esc(u.id)}"><button type="button" class="adm-ph" data-fu="zoom" aria-label="Enlarge">${p.src ? `<img ${crSrc(fuP(p), 1)} alt="" loading="lazy">` : ''}</button>
      <figcaption>${rightsTag(p)}<span class="adm-t"><i>${esc(fuName(p.sid))}</i> · ${tagText(fuJt(F, p.f))}</span></figcaption>
      <div class="adm-acts"><button type="button" data-fu="keepo" title="Other species in view, no risk of confusion: back in play">Keep in play</button><button type="button" data-fu="remove" title="Remove">Remove</button></div></figure>`
    ).join('')}</div></section>`
              : '';
          // Its cover in force and why; when the admin's ★ is in force and the rule's other pick is still open, a link to
          // the Cover proposals view (the proposal itself lives there: admin-covers.js).
          // The admin's ★ cover a juvenile not confirmed (ignored), or one an open Light proposal would make a juvenile
          // (admin-light.js lightJOf): the one-click confirmation (autosort.js treeCoverJOk, one Undo step), so the cover
          // holds whichever comes first, the confirmation or the Accept.
          const myCv = treePhotoAt(P, ((F.genera || {})[sel] || {}).cover),
            askJ = !!myCv && !treeCoverJ(F, sel, myCv) && (C.juv || (!!LIGHT && !!lightJOf(LIGHT, F, myCv.f)));
          if (!LIGHT && !LIGHT_TREE && TOKEN) {
            LIGHT_TREE = true;
            Promise.resolve(lightLoad()).then(() => LIGHT && treeOf(cur) && render());
          }
          // The admin's ★ cover on a watermarked photo not kept (nodeCover's wm: the default never takes one, the admin's
          // pick stays): Watermark: keep as cover? Keep (autosort.js treeCoverWOk, with the node's open proposal answered
          // Keep mine: admin-covers.js coverWKeep, one Undo step) or Choose another (the Cover proposals view, where the
          // rule proposes one without a watermark; a leaf has no proposal: ★ Cover on another of its photos here).
          const prX = !leafOf(sel) && C.by === 'mine' ? coverProposal(sel, P, F, fuJ) : null,
            pr = !!prX && coverOpen([prX], F).length > 0,
            askW = C.wm && !askJ,
            cnt = o => P.filter(p => origin(p) === o).length;
          return {
            thumb: hThumb0(cv, C.by === 'mine'),
            name: `${ttName(n)} ${n.tag || ''}<small>${n.sci && !n.it ? `<i>${esc(n.sci)}</i> · ` : ''}${n.gl ? 'genus level' : `${[...LV].filter(x => sp[x]).length} sp.`} · ${P.length} photo${P.length === 1 ? '' : 's'}${nC ? ` · ${nC} candidate${nC === 1 ? '' : 's'}` : ''}</small>`,
            bar: unitPage
              ? `<button type="button" class="adm-okbtn" data-ok aria-pressed="${!!e.k.ok}" title="Validated">✓ Validated</button>${e.needs.length ? `<b class="warnc adm-needs">${e.needs.map(esc).join(' · ')}</b>` : ''}`
              : '',
            why: `<small class="adm-cvwhy">${esc(nodeCoverWhy(C, (FISHC.centre || {}).name))}${pr && !askW ? ` · <a href="#${esc(S.hash + COVER_PAGE)}">the rule proposes another</a>` : ''}</small>${askJ ? `<button type="button" class="chip warnc adm-fjok" data-fjok>${esc(JUV_ASK)}</button>` : ''}${askW ? `<b class="warnc adm-fwmq">${esc(WM_ASK)}</b><span class="adm-qseg adm-lvseg adm-fwm" role="group" aria-label="${esc(WM_ASK)}"><button type="button" data-fwok>${esc(WM_KEEP)}</button>${pr ? `<button type="button" data-fwcp>${esc(WM_OTHER)}</button>` : ''}</span>` : ''}${FB.origins({cnt})}`,
            body: `${unitPage && u.wink ? fuWink(u, cv) : ''}${body}${outRow}${otherRow}`,
            boxes: true,
            bind: () => {
              bindBar($v, {redraw: render});
              $v.querySelectorAll('[data-fuwall]').forEach(
                b =>
                  (b.onclick = () => {
                    FU_WALL = !FU_WALL;
                    render();
                  })
              );
              const jok = $v.querySelector('[data-fjok]');
              if (jok)
                jok.onclick = () => {
                  DRAFT[TK] = treeCoverJOk(DRAFT[TK] || {}, sel);
                  saveDraft();
                  render();
                };
              const wok = $v.querySelector('[data-fwok]');
              if (wok)
                wok.onclick = () => {
                  DRAFT[TK] = coverWKeep(DRAFT[TK] || {}, sel, pr ? prX : null);
                  saveDraft();
                  render();
                };
              const wcp = $v.querySelector('[data-fwcp]');
              if (wcp) wcp.onclick = () => (location.hash = S.hash + COVER_PAGE);
              const okb = $v.querySelector('[data-ok]');
              if (okb)
                okb.onclick = () => {
                  if (!e.k.ok && e.needs.length) return toast('Not ready: ' + e.needs.join(' · '));
                  DRAFT[TK] = treeOk(DRAFT[TK] || {}, u.id);
                  saveDraft();
                  render();
                };
              // Every photo of the page in its order, for the enlarged photo's ‹ ›; the tiles' tools (bindFishTiles).
              const Z = [...P, ...G, ...K].map(fuP);
              bindFishTiles($v, {
                fam: u.id,
                zoom: f => {
                  const i = Z.findIndex(p => p.f === f);
                  zoomSet(Z, Math.max(0, i), p => lbCap(fuName(p.sid || p.sp), p, (sp[p.sid || p.sp] || {}).common || ''));
                }
              });
            }
          };
        }
      };
    }
  }
};
// A subject's data shape (SUBJECTS flat), its builder, and the tree of a view of the subject on screen (null while its data
// loads).
const treeShape = S => (S && S.flat ? 'flat' : 'tree'),
  treeBuild = S => TREE_BUILD[treeShape(S)],
  tvTree = v => treeBuild(ASUBJ).tree(v);
// tree build: end
// Photos › Tree (#<subject>photos/tree/key/<node id>, …/worms/<node id>; docs/spec/admin-tree.md): every subject's page,
// its tree and node pages from its builder (TREE_BUILD). The node the address names (none or an unknown id: the view's
// first node of the subject's broadest rank, ranksOf: a coral genus, a fish family; else its first root). The tree of the
// view at the left (the WAI-ARIA tree, ttMount); the sticky bar: the path from the root (ttCrumbs), the node's cover when it
// has one, its name and counts, the select of the view's nodes of the broadest rank (the phone's way across, the tree being
// hidden), All | IMR (FU_IMR, when the IMR course tags some node) and Tag… (the builder's filters, read in the Key through
// its leaves, shown in the view on screen with what leads to them: taxtree.js ttPass, ttReach), the structure editor's
// tools (admin-content.js structBar), the select of the node's children (the drill-down), the builder's tools and
// warnings, the content editor's edits to check (sheetWarn) and the tree's problems. The body: the Look-alikes filter's
// + Pair box (structAdd); a node with a page of its own, the content editor's Structure and Sheet boxes, then its body; any
// other, its children's cards, each as its tree row; on every page the shared Removed from the site and Excluded lists of
// the leaves under it (admin-nodephotos.js npLists). Only the draft is written (rule A1).
function renderTree(S, id, view = TREE) {
  const B = treeBuild(S);
  status();
  if (!B.ready()) {
    $v.innerHTML = '<p class="note">Loading…</p>';
    B.load().then(() => treeOf(cur) && render());
    return;
  }
  TT_VIEW = view;
  const C = B.open(S, view);
  if (C.note) {
    $v.innerHTML = `<p class="note">${esc(C.note)}</p>`;
    return;
  }
  const {T, TV, R, imr} = C,
    RK = ranksOf(S),
    top0 = x => x.rank === RK[0],
    sel = TV.node.has(id) ? id : ttFirst(TV, TV.roots[0], top0) || TV.roots[0],
    n = TV.node.get(sel),
    hadF = !!(document.activeElement && document.activeElement.closest && document.activeElement.closest('.adm-tree')),
    top = (o => (o ? o.scrollTop : null))($v.querySelector('.adm-tree') && $v.querySelector('.adm-list'));
  const imrOn = !!imr && FU_IMR === 'imr',
    tagK = subjK('reefid-admin-tree-tag'),
    // the tag chosen (one no longer offered reads as none), combined with All | IMR
    tag = C.filters.find(x => x.k === store.get(tagK, '')),
    pass = imrOn || tag ? ttPass(T, [imrOn && imr.on, tag && tag.on].filter(Boolean)) : null,
    vis = pass ? ttReach(TV, pass, [sel]) : null,
    kids = TV.kids.get(sel).filter(x => !vis || vis.has(x)),
    // a node's page in the view on screen when it has the node, else in the Key (a fish family in the WoRMS view)
    href = x => (TV.node.has(x) ? tvHref(x) : fuHref(x)),
    nameOf = x => (T.node.get(x) || {}).name || x,
    P = (C.page && C.page(sel, n)) || {};
  $('preview').href = C.preview ? C.preview(sel, n) : './?draft';
  // The view's nodes of the broadest rank the filters show (and the one on screen's), in the tree's order; above them,
  // none chosen.
  const selT = ttNearest(TV, sel, top0),
    L = TV.roots.flatMap(r => ttUnder(TV, r)).filter(x => top0(TV.node.get(x)) && (!vis || vis.has(x) || x === selT)),
    opts = `${selT ? '' : `<option value="" selected>${esc(cap1(RK[0]))}…</option>`}${L.map(
      x =>
        `<option value="${esc(x)}"${x === selT ? ' selected' : ''}>${esc(TV.node.get(x).name)}${C.opt ? C.opt(TV.node.get(x)) : ''}</option>`
    ).join('')}`,
    // Tag…, by kind, each with the leaves it shows under All | IMR
    tagSel = ttTagSel(C.filters, tag, f => ttPass(T, [imrOn && imr.on, f.on].filter(Boolean)).size, C.word),
    imrSeg = `${
      imr
        ? `<span class="adm-qseg adm-lvseg adm-fimr" role="group" aria-label="${esc(cap1(S.many))} shown">${[
            ['all', 'All'],
            ['imr', ORG.short]
          ]
            .map(
              ([k, t]) =>
                `<button type="button" data-fuimr="${k}" aria-pressed="${FU_IMR === k}"${imr.tip ? ` title="${esc(imr.tip[k])}"` : ''}>${t}</button>`
            )
            .join('')}</span>`
        : ''
    }${tagSel}${typeof structBar === 'function' ? structBar(S, C.base, tag && tag.k) : ''}`,
    // the drill-down: the node's children (those the filters show), each with its leaves or photos, opening its page
    kr = kids.length ? cap1(TV.node.get(kids[0]).rank || '') || 'Open' : '',
    kidSel = kids.length
      ? `<select class="adm-fgsel" data-ttkid aria-label="${esc(kr)}"><option value="">${esc(kr)} · ${kids.length}</option>${kids
          .map(x => `<option value="${esc(x)}">${esc(TV.node.get(x).name)} · ${TV.kids.get(x).length ? R.cnt(x) : R.ph(x)}</option>`)
          .join('')}</select>`
      : '',
    // what the view's tree reports (a reference or a parent missing, a cycle: taxtree.js), never fixed silently
    probs = TV.problems.length
      ? `<b class="warnc adm-ttprob" title="${esc(TV.problems.map(p => `${p.id}: ${p.why}`).join('\n'))}">${TV.problems.length} tree problem${TV.problems.length === 1 ? '' : 's'}</b>`
      : '',
    // the content editor's tools (admin-content.js): the edits to check, the + Pair box, a node page's boxes
    cw = typeof sheetWarn === 'function' ? sheetWarn(S, C.base, href) : '',
    stAdd = typeof structAdd === 'function' ? structAdd(S, C.base, nameOf) : '',
    stbox = P.boxes && typeof structBox === 'function' ? structBox(S, C.base, sel, nameOf, href) : '',
    sbox = P.boxes && typeof sheetBox === 'function' ? sheetBox(S, C.base, sel, nameOf) : '',
    // the shared names of a family's page (admin-content.js namesBox: Pierre's exceptions to the name index)
    nbox = P.boxes && typeof namesBox === 'function' ? namesBox(S, C.base, sel, tag && tag.k) : '',
    // a species' own common names (admin-content.js cnBox: Pierre's list for the species, 1 to 3 names)
    cbox = P.boxes && typeof cnBox === 'function' ? cnBox(S, C.base, sel) : '',
    card = x => `<a class="adm-tcard" href="${esc(tvHref(x))}" data-ttc="${esc(x)}">${R.row(TV.node.get(x))}</a>`,
    side = `<nav class="adm-side" aria-label="${esc(cap1(S.many))}"><select id="gsel" aria-label="${esc(cap1(RK[0]))}">${opts}</select><div class="adm-list"><div class="adm-tree" role="tree" aria-label="${view === TREE_W ? 'WoRMS' : 'Key'}"></div></div></nav>`,
    bar = `${ttCrumbs(TV, sel)}${P.thumb || ''}<b class="adm-sname">${P.name || `${ttName(n)}<small>${ttRank(n)}${R.cnt(sel)} · ${R.ph(sel)}</small>`}</b><select class="adm-gsel2" aria-label="${esc(cap1(RK[0]))}">${opts}</select>${imrSeg}${kidSel}${P.bar || ''}${C.warn ? C.warn(sel) : ''}${cw}${probs}${P.why || ''}`,
    body = `${stAdd}${stbox}${sbox}${cbox}${nbox}${P.body != null ? P.body : `<div class="adm-tcards">${kids.map(P.card || card).join('')}</div>`}${npLists(TV, sel, sel === TV.roots[0])}`;
  $v.innerHTML = `<div class="adm adm-treep">${side}<section class="adm-main"><div class="adm-filter adm-sticky">${bar}</div>${body}</section></div>`;
  [$('gsel'), $v.querySelector('.adm-gsel2')].forEach(
    el => el && (el.onchange = ev => ev.target.value && (location.hash = tvHref(ev.target.value)))
  );
  const ks = $v.querySelector('[data-ttkid]');
  if (ks) ks.onchange = () => ks.value && (location.hash = tvHref(ks.value));
  const ts = $v.querySelector('[data-tttag]');
  if (ts)
    ts.onchange = () => {
      store.set(tagK, ts.value);
      render();
    };
  $v.querySelectorAll('[data-fuimr]').forEach(
    b =>
      (b.onclick = () => {
        FU_IMR = b.dataset.fuimr;
        store.set('reefid-admin-fu-imr', FU_IMR);
        render();
      })
  );
  // the content editor's tools (the bar's, the + Pair box, a node page's Structure and Sheet), the shared photo lists
  if (typeof structBind === 'function') structBind($v, S, C.base);
  if (sbox && typeof sheetBind === 'function') sheetBind($v, S, C.base, sel);
  if (nbox && typeof namesBind === 'function') namesBind($v, S, C.base);
  if (cbox && typeof cnBind === 'function') cnBind($v, S, C.base, sel);
  npBind($v);
  if (P.bind) P.bind();
  treeMount(TV, sel, R.row, vis, hadF, top);
}
// ---- Coverage › Games, the tree subjects' page (docs/ROADMAP.md "Admin for every subject") ----
// Inbox › Coverage › Games of a tree subject (#fish/inbox/coverage/games): per family, genus or species (the level switch),
// the photos in play, the observations against the targets, the easy and reference photos, the phases shown (the IMR ones
// still missing marked) and what is missing, with the candidates still waiting (autosort.js treeCov); the IMR filter of
// the Tree page (FU_IMR); Thinnest or Book order. Above it, To do (what to act on, each with its count) and Where to
// look (the species most worth a candidate search, treeLook; ?look=all, every one). The page's content for the frame
// (renderCov, COV_BUILD tree).
let FISHCOV = Object.assign({lv: 'fam', order: 'thin', col: '', dir: 'asc'}, store.get('reefid-admin-fishcov', {}));
// A row's record for the shared columns (xTd): its usable observations (treeCov's covObs counts, a genus or a family adding
// up its species') and its gap: the observations short of each species' target, now and once the sure adds are in (A:
// autosort.js treeAfter, the auto-sort's own run), a genus or a family adding up its species'. SP: treeCov's species rows
// by id; sids: the row's species.
function treeX(r, sids, SP, A) {
  const S = sids.map(s => SP[s]).filter(Boolean),
    aft = s => A[s.id] || 0, // no floor: a newer rejection can take a photo out, and the Gap then shows the draft below target
    gap = S.reduce((a, s) => a + Math.max(0, s.tgt - aft(s)), 0),
    ok = S.filter(s => aft(s) >= s.tgt).length,
    f = S.length === 1 && r.tgt ? Math.min(1, aft(S[0]) / S[0].tgt) : S.length ? ok / S.length : 1;
  return {
    dauin: r.dauin,
    own: r.own,
    ownIn: r.ownIn,
    gap,
    now: S.reduce((a, s) => a + Math.max(0, s.tgt - s.obs), 0),
    lvl: f >= 1 ? 4 : f >= 0.6 ? 3 : f >= 0.3 ? 2 : r.n ? 1 : 0,
    why: r.tgt ? `${aft(S[0] || r)}/${r.tgt} observations` : `${ok}/${S.length} species at target`
  };
}
function covTreePage() {
  const U = FISHC.units,
    D = fuData(),
    C = treeCov(U, D.play, FISHC.species, FISHC.cand, readView(D.F), fuJ),
    SP = Object.fromEntries(C.sp.map(r => [r.id, r])),
    A = treeAfter(
      FISHC.cand,
      (SUG && SUG[TK]) || {},
      FISHC.species,
      D.F,
      FISHC.plays,
      D.cur,
      localDay(),
      f => passAt(FISHC, f, TK),
      FISHC.gj
    ),
    UB = Object.fromEntries(U.map(u => [u.id, u])),
    imrOn = FU_IMR === 'imr',
    inImr = r => {
      const u = UB[r.fam];
      return u.imr || u.imrWith;
    },
    book = Object.fromEntries(U.map((u, i) => [u.id, i])),
    fill = r => (r.of ? r.ok / r.of : Math.min(1, r.obs / r.tgt)),
    lvs = [
      ['fam', 'Families'],
      ['gen', 'Genera'],
      ['sp', 'Species']
    ],
    lv = lvs.some(x => x[0] === FISHCOV.lv) ? FISHCOV.lv : 'fam';
  // To do: what to act on, each a count; a click shows only its rows, at the level it names.
  // (autosort.js TREECOV_TODO, treeCovTodo; To do › All shows the same counts: fishTodoLines)
  const todo = treeCovTodo(C, D.F, r => !imrOn || inImr(r)), // under All | IMR, as the rows
    tdo = TREECOV_TODO.find(x => x[0] === FISHCOV.todo && x[1] === lv);
  // a row's species: a family's, a genus's, a species itself
  const sidsOf = r =>
    lv === 'sp' ? [r.id] : lv === 'fam' ? UB[r.id].species : (UB[r.fam].genera.find(g => g.id === r.id) || {species: []}).species;
  let R = C[lv].filter(r => (!imrOn || inImr(r)) && (!tdo || tdo[3](r, D.F))).map(r => ({...r, cx: treeX(r, sidsOf(r), SP, A)}));
  R = R.sort(
    FISHCOV.order === 'book' ? (a, b) => book[a.fam] - book[b.fam] : (a, b) => fill(a) - fill(b) || a.n - b.n || book[a.fam] - book[b.fam]
  );
  colSort(FISHCOV, R);
  const L = treeLook(C),
    all = lookAll(),
    lookRow = r =>
      `<a class="cov-lk" href="${esc(fuHref(r.fam))}" title="${esc(`${r.obs}/${r.tgt} observations · ${r.wait} candidate${r.wait === 1 ? '' : 's'} waiting · circle ${r.circle}`)}">${esc(r.name)} <small><i>${esc(r.sci)}</i> · ${r.gap} to find</small></a>`,
    look = L.length
      ? `<div class="cov-lookb"><a class="cov-lookt" href="#${esc(ASUBJ.hash)}inbox/coverage/games?look=all" title="Where to look for photos: the full list">Where to look</a>${(all ? L : L.slice(0, LOOK_N)).map(lookRow).join('')}${all ? '' : `<a class="adm-link" href="#${esc(ASUBJ.hash)}inbox/coverage/games?look=all">All ${L.length} ›</a>`}</div>`
      : '';
  const name = r =>
      lv === 'sp'
        ? `<a href="${esc(fuHref(r.fam))}">${esc(r.name)}</a> <small><i>${esc(r.sci)}</i>${r.cs ? ' · most sighted' : ''}</small>`
        : `<a href="${esc(fuHref(r.fam))}">${lv === 'gen' ? `<i>${esc(r.name)}</i>` : esc(r.name)}</a>${r.imr ? ` <span class="adm-src adm-imrt" title="${ORG.course}: ${esc(r.imr)}">${ORG.short}</span>` : ''}${lv === 'gen' ? ` <small>${esc(UB[r.fam].name)}</small>` : ''}`,
    lvl = r => (fill(r) >= 1 ? 4 : fill(r) >= 0.6 ? 3 : fill(r) >= 0.3 ? 2 : r.n ? 1 : 0),
    phases = r => {
      const want = r.want || [];
      return [
        ...want.map(x => (r.ph.includes(x) ? esc(x) : `<b class="warnc">${esc(x)}?</b>`)),
        ...r.ph.filter(x => !want.includes(x)).map(esc)
      ].join(' · ');
    };
  const head =
    lv === 'sp'
      ? '<th>Species</th><th title="Observations in play / target">Obs.</th>'
      : `<th>${lv === 'gen' ? 'Genus' : 'Family'}</th><th title="Species at their target / species">At target</th>`;
  const top = `
    ${todo.length ? `<div class="adm-filter adm-ftodo"><span class="label">To do</span>${todo.map(([k, l, t, n]) => `<button type="button" class="adm-fchip plain" data-fishtodo="${k}" data-fishtl="${l}" aria-pressed="${!!tdo && tdo[0] === k}" title="Show only these">${n} ${t}</button>`).join('')}</div>` : ''}
    <div class="cov-look open">${look}</div>
    <div class="adm-filter cov-head"><span class="adm-qseg adm-lvseg" role="group" aria-label="Level">${lvs.map(([k, t]) => `<button type="button" data-fishlv="${k}" aria-pressed="${lv === k}">${t}</button>`).join('')}</span><span class="adm-qseg adm-lvseg" role="group" aria-label="Shown">${[
      ['all', 'All'],
      ['imr', ORG.short]
    ]
      .map(([k, t]) => `<button type="button" data-fuimr="${k}" aria-pressed="${FU_IMR === k}">${t}</button>`)
      .join('')}</span><span class="adm-qseg adm-lvseg" role="group" aria-label="Order">${[
      ['thin', 'Thinnest'],
      ['book', 'Book']
    ]
      .map(([k, t]) => `<button type="button" data-fishco="${k}" aria-pressed="${FISHCOV.order === k && !FISHCOV.col}">${t}</button>`)
      .join('')}</span><b>${R.length} ${lvs.find(x => x[0] === lv)[1].toLowerCase()}</b></div>
    `;
  const keep = () => {
    store.set('reefid-admin-fishcov', FISHCOV);
    render();
  };
  return {
    cls: ' adm-fishcov',
    top,
    tcls: ' adm-fishcovt',
    head: `${head}<th>Photos</th><th title="Ease 4-5">Easy</th><th title="Reference level photos (ease 4-5 with the reference look)">Ref.</th><th title="Phases shown (an ${ORG.short} phase still missing: ?)">Phases</th><th title="Candidates waiting">+</th>${xTh(FISHCOV)}<th>Missing</th>`,
    rows: R.map(
      r =>
        `<tr data-id="${esc(r.id)}"><th scope="row">${name(r)}</th><td class="cov-c cov-${lvl(r)}">${r.of ? `${r.ok}/${r.of}` : `${r.obs}/${r.tgt}`}</td><td>${r.n}</td><td>${lv === 'fam' && r.easy < TREEEASY ? `<b class="warnc">${r.easy}/${TREEEASY}</b>` : r.easy}</td><td>${r.ref}</td><td class="adm-fph">${phases(r)}</td><td>${r.wait || ''}</td>${xTd(r.cx)}<td class="adm-fneed">${r.need.map(esc).join(' · ')}</td></tr>`
    ).join(''),
    wrap: ['<div class="adm-fishcovw">', '</div>'],
    bind: () => {
      // The level switch shows every row of its level; a To do chip only its rows (again: every row).
      $v.querySelectorAll('[data-fishlv]').forEach(b => (b.onclick = () => ((FISHCOV.lv = b.dataset.fishlv), (FISHCOV.todo = ''), keep())));
      $v.querySelectorAll('[data-fishtodo]').forEach(
        b =>
          (b.onclick = () => {
            const k = b.dataset.fishtodo,
              on = FISHCOV.todo === k && FISHCOV.lv === b.dataset.fishtl;
            Object.assign(FISHCOV, {lv: b.dataset.fishtl, todo: on ? '' : k, order: 'thin', col: ''});
            keep();
          })
      );
      $v.querySelectorAll('[data-fishco]').forEach(
        b => (b.onclick = () => ((FISHCOV.order = b.dataset.fishco), (FISHCOV.col = ''), keep()))
      );
      bindCol(FISHCOV, () => store.set('reefid-admin-fishcov', FISHCOV));
      $v.querySelectorAll('[data-fuimr]').forEach(
        b =>
          (b.onclick = () => {
            FU_IMR = b.dataset.fuimr;
            store.set('reefid-admin-fu-imr', FU_IMR);
            render();
          })
      );
    }
  };
}
// cov build: begin
// Inbox › Coverage › Games, one frame for every subject (docs/reviews/2026-11-19-admin-one-engine.md §5 step 7, Dup-7;
// docs/spec/admin.md): renderCov(S) draws the page's section and its table; what differs between subjects is a builder in
// COV_BUILD, picked by the data shape the subject declares (SUBJECTS flat: treeShape, as MONT_BUILD, TREE_BUILD and the others
// are): `flat` (the corals: covFlatPage, a row per genus, a column per view) and `tree` (the tree subjects: covTreePage, a row per
// family, genus or species by the level switch, the phases shown). A builder's members, the same in both:
//   ready()  its data are read; load(): a promise of them (the page draws again when it comes)
//   page()   one render's page: {cls (the section's extra class), top (everything above the table: the banner of where to look,
//            the filters, the legend), tcls (the table's extra class), head (its header cells), rows (its rows' markup), wrap
//            (what opens and closes around the table), bind() (the controls, once the page is in)}
// Never a test on which subject: a builder knows only its data shape.
function renderCov(S) {
  const B = covBuild(S);
  status();
  if (!B.ready()) {
    $v.innerHTML = '<p class="note">Loading…</p>';
    B.load().then(() => cur === 'inbox/coverage/games' && render());
    return;
  }
  const P = B.page();
  $v.innerHTML = `<section class="adm-cov${P.cls}">${rightsLine()}${P.top}${P.wrap[0]}<table class="cov-t${P.tcls}"><thead><tr>${P.head}</tr></thead>
    <tbody>${P.rows}</tbody></table>${P.wrap[1]}</section>`;
  P.bind();
}
const COV_BUILD = {
    flat: {ready: () => true, load: () => Promise.resolve(), page: covFlatPage},
    tree: {ready: () => !!(FISHC && FISHC.plays), load: () => fishLoad(true), page: covTreePage}
  },
  covBuild = S => COV_BUILD[treeShape(S)];
// cov build: end
// To do › All on the fish side (fish admin at parity; SUBJECTS admin todo 'photos'): the fish photo work as counts, each
// opening the page where it is done: the candidates the Candidates swiper shows by default (never the auto-sort's
// Checks), the open cover and light proposals (Photo review), and Coverage's To do
// (autosort.js treeCovTodo, under the same All | IMR filter, FU_IMR, so a count is the chip it opens). Counts only: the
// work stays on its page. The family pages' data are read behind the page (fishLoad), the light proposals with the token
// (lightLoad); once per draft, game list, filter and judgments (on fuDataM's record), as To do draws again at each click.
function fishTodoLines() {
  const S = ASUBJ,
    here = () => cur === 'inbox/todo/all' && ASUBJ === S;
  // the scripts of Photo review's proposals (admin-light.js, admin-covers.js) come after this one
  if (typeof lightLoad !== 'function' || typeof coverList !== 'function') {
    addEventListener('load', () => here() && render(), {once: true});
    return '';
  }
  if (!FISHC || !FISHC.plays) {
    fishLoad(true).then(() => here() && render());
    return '';
  }
  if (!LIGHT && TOKEN) (lightLoad() || Promise.resolve()).then(() => here() && LIGHT && render());
  const M = fuDataM(),
    k = [FU_IMR, SUG, LIGHT];
  if (!(M.todo && M.todo.k.every((x, i) => x === k[i]))) {
    const F = DRAFT[TK] || {},
      UB = Object.fromEntries(FISHC.units.map(u => [u.id, u])),
      C = treeCov(FISHC.units, M.D.play, FISHC.species, FISHC.cand, readView(M.D.F), fuJ),
      Q = treeQueue(FISHC.cand, (SUG && SUG[TK]) || {}, FISHC.species, F, treeGameIn(FISHC.plays, {...DRAFT, fish: F})),
      pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`,
      L = [
        ['photos/candidates', treeCandTodo(Q), n => pl(n, 'candidate')],
        [COVER_PAGE, coverOpen(coverList(), DRAFT[TK]).length, n => pl(n, 'cover proposal')],
        [LIGHT_PAGE, LIGHT ? lightOpen(LIGHT, DRAFT[TK]).length : 0, n => pl(n, 'light proposal')]
      ]
        .filter(x => x[1])
        .map(([h, n, w]) => ({h, n, t: w(n)})),
      cov = treeCovTodo(C, M.D.F, r => FU_IMR !== 'imr' || UB[r.fam].imr || UB[r.fam].imrWith).map(([key, lv, t, n]) => ({
        key,
        lv,
        n,
        t: `${n} ${t}`
      }));
    M.todo = {k, L: [...L, ...cov]};
  }
  const L = M.todo.L;
  if (!L.length) return '';
  return `<div class="adm-qhead adm-tdhead" data-fishwork><h2>Photos</h2></div><div class="adm-filter adm-ftodo adm-fishtodo">${L.map(x =>
    x.h
      ? `<a class="adm-fchip plain" href="#${esc(S.hash + x.h)}" data-fth="${esc(x.h)}">${esc(x.t)}</a>`
      : `<button type="button" class="adm-fchip plain" data-ftcov="${esc(x.key)}" data-ftlv="${esc(x.lv)}">${esc(x.t)}</button>`
  ).join('')}</div>`;
}
// Its links: Candidates opens on every candidate (not the Checks it may have shown last); a Coverage count opens Coverage
// › Games on its rows (its chip pressed), thinnest first.
function bindFishTodo() {
  $v.querySelectorAll('[data-fth="photos/candidates"]').forEach(
    a =>
      (a.onclick = () => {
        FQ = 'all';
        store.set('reefid-admin-fq', FQ);
      })
  );
  $v.querySelectorAll('[data-ftcov]').forEach(
    b =>
      (b.onclick = () => {
        Object.assign(FISHCOV, {lv: b.dataset.ftlv, todo: b.dataset.ftcov, order: 'thin', col: ''});
        store.set('reefid-admin-fishcov', FISHCOV);
        location.hash = '#' + ASUBJ.hash + 'inbox/coverage/games';
      })
  );
}
// ---- Coverage › Rights (docs/ROADMAP.md "Rights tagged for a later split") ----
// Inbox › Coverage › Rights (#inbox/coverage/rights, #fish/inbox/coverage/rights): the photos of each unit by rights class
// (core.js rightsClass, presence.js rightsTally) and how many are commercial-ready (own + open CC0 / CC BY: what a later
// paid app could use), per genus or species for the corals (every photo a genus page lists now, not hidden: field and
// IMR lecture photos), per family, genus or species for a subject whose units are families (its photos in play, fuData).
// Read-only: nothing moves, nothing is left out (rule P1: the licence is a tie-break only). A class no photo has gets no
// column (the book's crops). Least ready first (the lowest share, then the most photos), or the list's
// order; a row opens its genus or family page. Coverage › Games carries its summary line (rightsLine).
// The level is each subject's (lv: {subject id: level}), the order shared.
let RIGHTSV = Object.assign({lv: {}, order: 'least'}, store.get('reefid-admin-rights', {}));
const rightsLvs = () =>
  ASUBJ.rank === 'family'
    ? [
        ['fam', 'Families'],
        ['gen', 'Genera'],
        ['sp', 'Species']
      ]
    : [
        ['gen', 'Genera'],
        ['sp', 'Species']
      ];
// The rows of a level: [{id, name (HTML), href, T (tally)}], in the list's order (the slate, the book). null while the
// fish data load.
function rightsRows(lv) {
  if (ASUBJ.rank === 'family') {
    if (!FISHC || !FISHC.plays) return null;
    const play = fuData().play,
      sp = FISHC.species,
      ok = s => sp[s] && !sp[s].out,
      of = L => rightsTally(L.filter(ok).flatMap(s => play[s] || []));
    return lv === 'sp'
      ? FISHC.units.flatMap(u =>
          u.species.filter(ok).map(s => ({
            id: s,
            name: `${esc(sp[s].common || sp[s].name || s)} <small><i>${esc(sp[s].name || '')}</i></small>`,
            href: fuHref(u.id),
            T: rightsTally(play[s] || [])
          }))
        )
      : lv === 'gen'
        ? FISHC.units.flatMap(u =>
            u.genera.map(g => ({
              id: g.id,
              name: `<i>${esc(g.name)}</i> <small>${esc(u.name)}</small>`,
              href: fuHref(u.id),
              T: of(g.species || [])
            }))
          )
        : FISHC.units.map(u => ({id: u.id, name: esc(u.name), href: fuHref(u.id), T: of(u.species)}));
  }
  const names = Object.keys(DATA.gen),
    L = n => photos(n).filter(p => !hidden(n, p));
  if (lv !== 'sp') return names.map(n => ({id: n, name: uname(n), href: genusHref(n), T: rightsTally(L(n))}));
  // A species row per species named on the photos, then the genus's photos named to the genus only (IMR lecture photos
  // among them), each in its genus's place in the slate.
  return names.flatMap(n => {
    const M = L(n);
    return [
      ...rightsBy(M, speciesOf).map(([k, T]) => ({id: k, name: `<i>${esc(k)}</i>`, href: genusHref(n), T})),
      ...(M.some(p => !speciesOf(p))
        ? [
            {
              id: n + ' ?',
              name: `${uname(n)} <small>genus only</small>`,
              href: genusHref(n),
              T: rightsTally(M.filter(p => !speciesOf(p)))
            }
          ]
        : [])
    ];
  });
}
// Every photo of the subject on screen, once: the tally of Coverage › Games' summary line and of the Rights header.
function rightsAll() {
  if (ASUBJ.rank === 'family') {
    if (!FISHC || !FISHC.plays) return null;
    const play = fuData().play;
    return rightsTally(
      FISHC.units.flatMap(u => u.species.filter(s => FISHC.species[s] && !FISHC.species[s].out).flatMap(s => play[s] || []))
    );
  }
  return rightsTally(Object.keys(DATA.gen).flatMap(n => photos(n).filter(p => !hidden(n, p))));
}
// A share as a whole percent. The classes a tally has (RIGHTS order), as "own 12 · open 30 · NC 80".
const rpct = (k, n) => (n ? Math.round((100 * k) / n) + '%' : '–');
const rightsBits = T =>
  RIGHTS.filter(c => T[c])
    .map(c => `<span class="rt-${c}">${RIGHTS_L[c]} ${T[c]}</span>`)
    .join(' · ');
// Coverage › Games' summary line: the subject's photos commercial-ready, its classes, a link to Rights.
function rightsLine() {
  const T = rightsAll();
  return T && T.n
    ? `<p class="adm-rline"><a href="#${esc(ASUBJ.hash)}inbox/coverage/rights" title="Coverage › Rights">Rights</a> <b title="Own + open (CC0, CC BY)">${T.ready}/${T.n} commercial-ready · ${rpct(T.ready, T.n)}</b> <small>${rightsBits(T)}</small></p>`
    : '';
}
function renderRights() {
  status();
  const lvs = rightsLvs(),
    lv = (k => (lvs.some(x => x[0] === k) ? k : lvs[0][0]))((RIGHTSV.lv || {})[ASUBJ.id]),
    R0 = rightsRows(lv);
  if (!R0) {
    $v.innerHTML = '<p class="note">Loading…</p>';
    fishLoad(true).then(() => cur === 'inbox/coverage/rights' && render());
    return;
  }
  const T = rightsAll(),
    cols = RIGHTS.filter(c => T[c]),
    R = R0.map((r, i) => ({...r, i})).filter(r => r.T.n);
  if (RIGHTSV.order !== 'list') R.sort((a, b) => a.T.ready / a.T.n - b.T.ready / b.T.n || b.T.n - a.T.n || a.i - b.i);
  const head = {fam: 'Family', gen: 'Genus', sp: 'Species'}[lv];
  $v.innerHTML = `<section class="adm-cov adm-rights">
    <div class="adm-filter cov-head"><span class="adm-qseg adm-lvseg" role="group" aria-label="Level">${lvs.map(([k, t]) => `<button type="button" data-rlv="${k}" aria-pressed="${lv === k}">${t}</button>`).join('')}</span><span class="adm-qseg adm-lvseg" role="group" aria-label="Order">${[
      ['least', 'Least ready'],
      ['list', 'List']
    ]
      .map(
        ([k, t]) =>
          `<button type="button" data-rord="${k}" aria-pressed="${(RIGHTSV.order === 'list' ? 'list' : 'least') === k}">${t}</button>`
      )
      .join(
        ''
      )}</span><b title="Own + open (CC0, CC BY)">${T.ready}/${T.n} commercial-ready · ${rpct(T.ready, T.n)}</b><small class="adm-rbits">${rightsBits(T)}</small></div>
    <div class="adm-rightsw"><table class="cov-t adm-rightst"><thead><tr><th>${head}</th><th>Photos</th>${cols.map(c => `<th class="rt-${c}">${RIGHTS_L[c]}</th>`).join('')}<th title="Own + open (CC0, CC BY)">Ready</th></tr></thead>
    <tbody>${R.map(
      r =>
        `<tr data-href="${esc(r.href)}"><th scope="row"><a href="${esc(r.href)}">${r.name}</a></th><td>${r.T.n}</td>${cols.map(c => `<td>${r.T[c] || ''}</td>`).join('')}<td class="adm-rready"><b>${r.T.ready}</b> <small>${rpct(r.T.ready, r.T.n)}</small></td></tr>`
    ).join('')}</tbody></table></div></section>`;
  const keep = () => {
    store.set('reefid-admin-rights', RIGHTSV);
    render();
  };
  $v.querySelectorAll('[data-rlv]').forEach(b => (b.onclick = () => ((RIGHTSV.lv = {...RIGHTSV.lv, [ASUBJ.id]: b.dataset.rlv}), keep())));
  $v.querySelectorAll('[data-rord]').forEach(b => (b.onclick = () => ((RIGHTSV.order = b.dataset.rord), keep())));
  $v.querySelectorAll('.adm-rightst tbody tr').forEach(
    tr =>
      (tr.onclick = e => {
        if (!e.target.closest('a')) location.hash = tr.dataset.href;
      })
  );
}
// mont build: begin
// Photos › Look-alikes, one frame for every subject (docs/reviews/2026-11-19-admin-one-engine.md §5 step 7, Dup-6;
// docs/spec/admin-photos.md): one row per look-alike pair, with its switch (the corals' View, the tree subjects' Phase), Auto
// / Manual and Shown / Hidden, the two photos side by side and a strip of each unit's photos to pick from. The picks go to
// curation.json `mont {pair: {v, a, b, hide}}` (one set of key names for every subject: the corals' at the top level, the
// others in their part), through the draft and Publish (rule A1); a withdrawn pair's picks stay there, unused, for its
// return. What differs between subjects is a builder in MONT_BUILD, picked by the data shape the subject declares (SUBJECTS
// flat: treeShape, as TREE_BUILD, CAND_BUILD, REVIEW_BUILD and reg(S) are): `flat` (the corals: the pairs the IMR course and
// the Coral Finder give, a pair's photos by view: Close-up, Colony, Wide, or All) and `tree` (the tree subjects: the pairs
// in force of admin-content.js montPairs, a pair's photos in play by phase: Adult, Juvenile, All, the two phase-matched). A
// builder's members, the same in both:
//   cls, none     the section's extra class; what the page says when there is no pair
//   axisLabel     the switch's accessible name; attr {axis, auto, hide}: the names of the three controls' data attributes
//   strip         the most photos a strip shows
//   noPhotos      the row's note when the two units have no photos to show together
//   ready()       its data are read; load(): a promise of them (the page draws again when it comes)
//   thumb(x)      one photo of a strip: {title, img (the image's attributes), tag}
//   open(S)       one render's state X: {rows: [{k, m (the pick: v, a, b, set, hide), title, src (the head's words), axis: [[value,
//                 label, enabled]], body() → {pics: [[image attributes, alt], two], sides: [[label, photos, the chosen one's f],
//                 two]}}], axis(k, w), thumb(k, side, f), auto(k), hide(k, hidden)}: the four writes to the draft, each
//                 false when it changes nothing (the frame draws again after one that does, keeping the scroll); and, optional,
//                 after() → the html drawn under the rows (the tree subjects' species pairs) with bindAfter() its clicks
// Never a test on which subject: a builder knows only its data shape.
function renderMont(S) {
  const B = montBuild(S);
  status();
  if (!B.ready()) {
    $v.innerHTML = '<p class="note">Loading…</p>';
    B.load().then(() => cur === 'photos/look-alikes' && render());
    return;
  }
  const X = B.open(S),
    tile = (k, side, x, on) => {
      const t = B.thumb(x);
      return `<button type="button" class="adm-mth${on ? ' on' : ''}" data-k="${esc(k)}" data-side="${side}" data-f="${esc(x.f)}" title="${esc(t.title)}"><img ${t.img} alt="" loading="lazy">${t.tag}</button>`;
    },
    strip = (k, side, list, on) =>
      `<div class="adm-mstrip">${list
        .slice(0, B.strip)
        .map(x => tile(k, side, x, x.f === on))
        .join('')}</div>`,
    row = r => {
      const m = r.m,
        k = esc(r.k),
        a = B.attr;
      return `<article class="adm-mrow${m.set ? ' set' : ''}${m.hide ? ' off' : ''}"><div class="adm-mhead"><b>${r.title}</b><small>${r.src}</small>
      <span class="adm-qseg adm-lvseg" role="group" aria-label="${B.axisLabel}">${r.axis.map(([w, t, ok]) => `<button type="button" data-k="${k}" data-${a.axis}="${w}" aria-pressed="${m.v === w}"${ok ? '' : ' disabled'}>${t}</button>`).join('')}</span><span class="adm-qseg adm-lvseg" role="group" aria-label="Pick"><button type="button" data-k="${k}" data-${a.auto} aria-pressed="${!m.set}" title="Automatic pick">Auto</button><button type="button" aria-pressed="${m.set}" disabled title="Manual">Manual</button></span>
      <span class="adm-qseg adm-lvseg adm-mvis" role="group" aria-label="On the site"><button type="button" data-k="${k}" data-${a.hide}="0" aria-pressed="${!m.hide}" title="Shown on the site">Shown</button><button type="button" data-k="${k}" data-${a.hide}="1" aria-pressed="${m.hide}" title="Hidden from the site">Hidden</button></span></div>
      ${
        m.v
          ? (b =>
              `<div class="adm-mbody"><div class="adm-mprev">${b.pics.map(([img, alt]) => `<img ${img} alt="${esc(alt)}">`).join('')}</div>
        <div class="adm-msides">${b.sides.map(([label, list, on], i) => `<div>${label}${strip(r.k, 'ab'[i], list, on)}</div>`).join('')}</div></div>`)(
              r.body()
            )
          : `<p class="note">${B.noPhotos}</p>`
      }</article>`;
    };
  $v.innerHTML = `<section class="adm-quality adm-mont${B.cls}">${X.rows.length ? X.rows.map(row).join('') : B.none}</section>${X.after ? X.after() : ''}`;
  if (X.bindAfter) X.bindAfter();
  // A write keeps the scroll; one that changes nothing draws nothing.
  const keep = fn => {
    const y = window.scrollY;
    if (fn() === false) return;
    renderMont(S);
    window.scrollTo(0, y);
  };
  const a = B.attr;
  $v.querySelectorAll(`[data-${a.axis}]`).forEach(b => (b.onclick = () => keep(() => X.axis(b.dataset.k, b.dataset[a.axis]))));
  $v.querySelectorAll('.adm-mth[data-k]').forEach(b => (b.onclick = () => keep(() => X.thumb(b.dataset.k, b.dataset.side, b.dataset.f))));
  $v.querySelectorAll(`[data-${a.auto}]`).forEach(b => (b.onclick = () => keep(() => X.auto(b.dataset.k))));
  $v.querySelectorAll(`[data-${a.hide}]`).forEach(b => (b.onclick = () => keep(() => X.hide(b.dataset.k, b.dataset[a.hide] === '1'))));
}
const MONT_BUILD = {
    flat: {
      cls: '',
      none: '',
      axisLabel: 'View',
      attr: {axis: 'mv', auto: 'mauto', hide: 'mhide'},
      strip: Infinity,
      noPhotos: 'No view with photos of both.',
      ready: () => true,
      load: () => Promise.resolve(),
      thumb: x => ({title: x.t || '', img: `src="${img(x, 1)}"`, tag: srcTag(x)}),
      open: S => {
        // The pairs in force on the draft: the base's less those he withdrew on the Tree, plus those he added there (marked, a
        // withdrawn pair's picks stay in curation.json mont, unused, for its return).
        const L = montPairs(S, DATA, contentOf(DRAFT, S)),
          cur0 = k => ({...((DRAFT.mont || {})[k] || {})}),
          pair = k => L.find(x => x.k === k);
        return {
          rows: L.map(p => {
            const m = montPick(p);
            return {
              k: p.k,
              m,
              title: `${uname(p.A)} / ${uname(p.B)}${p.added ? ' (added)' : ''}`,
              src: `${esc(p.src)}${p.added && !p.deck ? ` · not on the public Look-alikes page (no ${ORG.lecture} or Coral Finder text compares them): its picks show nowhere yet` : ''}`,
              axis: MONT_VIEWS.map(([w, t]) => [w, t, montList(p.A, w).length && montList(p.B, w).length]),
              body: () => ({
                pics: [
                  [`src="${img(m.a)}"`, unameT(p.A)],
                  [`src="${img(m.b)}"`, unameT(p.B)]
                ],
                sides: [
                  [uname(p.A), m.LA, m.a.f],
                  [uname(p.B), m.LB, m.b.f]
                ]
              })
            };
          }),
          // Changing the view keeps the two photos on show when they belong to the new view (always so for All).
          axis: (k, w) => {
            const p = pair(k),
              m = montPick(p),
              has = (n, x) => (x && montList(n, w).some(y => y.f === x.f) ? x.f : null);
            setMont(k, {hide: cur0(k).hide, v: w, a: has(p.A, m.a), b: has(p.B, m.b)});
          },
          thumb: (k, side, f) => {
            const m = montPick(pair(k));
            setMont(k, {hide: m.hide, v: m.v, a: m.a && m.a.f, b: m.b && m.b.f, [side]: f});
          },
          auto: k => {
            if (!cur0(k).v) return false;
            setMont(k, {hide: cur0(k).hide});
          },
          hide: (k, h) => {
            const e = cur0(k);
            if (!!e.hide === h) return false;
            setMont(k, {...e, hide: h});
          }
        };
      }
    },
    // The tree subjects' pairs (admin-content.js montPairs: autosort.js treePairs over fish.json with the draft's pairs laid
    // over it, the content editor's: the IMR course's less those withdrawn, plus those added on the Tree, marked "(added)" as
    // the Tree's Look-alikes filter marks them), with IMR's lines on them (sourced), the two photos phase-matched, a strip of
    // each family's photos in play (the page's order: the families page's) to pick from.
    tree: (() => {
      const PHASE_T = {adult: 'Adult', juvenile: 'Juvenile', all: 'All'};
      return {
        cls: ' adm-fishmont',
        none: '<p class="note">No look-alike pairs.</p>',
        axisLabel: 'Phase',
        attr: {axis: 'fmv', auto: 'fmauto', hide: 'fmhide'},
        strip: 24,
        noPhotos: 'No photo in play in both families yet.',
        ready: () => !!(FISHC && FISHC.plays),
        load: () => fishLoad(true),
        thumb: x => ({
          title: fuName(x.sid),
          img: crSrc(fuP(x), 1),
          tag: `<span class="adm-src o-${origin(x)}">${esc((ASUBJ.admin.origins.find(y => y[0] === origin(x)) || [, , origin(x)])[2])}</span>`
        }),
        open: S => {
          const U = FISHC.units,
            UB = Object.fromEntries(U.map(u => [u.id, u])),
            D = fuData(),
            F = D.F,
            P = typeof montPairs === 'function' ? montPairs(S, FISHC.raw, contentOf(DRAFT, S), U) : treePairs(U),
            ph = p => treePhase(p, fuJ(p.f), readView(F)),
            famL = id => (u => fuFam(u, D).all)(UB[id]),
            curE = k => ({...((DRAFT[TK] || {}).mont || {})[k]}),
            pickOf = k => {
              const p = P.find(x => x.k === k);
              return [p, treeMontPick(curE(k), famL(p.A), famL(p.B), ph)];
            },
            put = (k, e) => {
              DRAFT[TK] = treeMontSet(DRAFT[TK], k, e);
              saveDraft();
            };
          return {
            rows: P.map(p => {
              const LA = famL(p.A),
                LB = famL(p.B),
                m = treeMontPick((F.mont || {})[p.k], LA, LB, ph),
                phases = FMONT_V.filter(v => treeMontPick({v}, LA, LB, ph).v === v);
              return {
                k: p.k,
                m,
                title: `${esc(UB[p.A].name)} / ${esc(UB[p.B].name)}${p.added ? ' (added)' : ''}`,
                src: p.cues.map(([, w, s]) => `${esc(w)} (${esc(s)})`).join(' · '),
                axis: FMONT_V.map(v => [v, PHASE_T[v], phases.includes(v)]),
                body: () => ({
                  pics: [
                    [crSrc(fuP(m.a)), UB[p.A].name],
                    [crSrc(fuP(m.b)), UB[p.B].name]
                  ],
                  sides: [
                    [`${esc(UB[p.A].name)} <small><i>${esc(fuName(m.a.sid))}</i></small>`, m.LA, m.a.f],
                    [`${esc(UB[p.B].name)} <small><i>${esc(fuName(m.b.sid))}</i></small>`, m.LB, m.b.f]
                  ]
                })
              };
            }),
            // A phase keeps the two photos on show when they belong to it (always so for All).
            axis: (k, w) => {
              const [p, m] = pickOf(k),
                n = treeMontPick({v: w, a: m.a && m.a.f, b: m.b && m.b.f}, famL(p.A), famL(p.B), ph);
              put(k, {
                hide: curE(k).hide,
                v: n.v,
                a: n.a && n.a.f === (m.a && m.a.f) ? n.a.f : null,
                b: n.b && n.b.f === (m.b && m.b.f) ? n.b.f : null
              });
            },
            thumb: (k, side, f) => {
              const [, m] = pickOf(k);
              put(k, {hide: m.hide, v: m.v, a: m.a && m.a.f, b: m.b && m.b.f, [side]: f});
            },
            auto: k => {
              if (!curE(k).v) return false;
              put(k, {hide: curE(k).hide});
            },
            hide: (k, h) => {
              const e = curE(k);
              if (!!e.hide === h) return false;
              put(k, {...e, hide: h});
            },
            // The read-only species pairs under the families' pairs (REE-46), their strips enlarge on a click.
            after: () => speciesPairsHtml(D, ph, UB),
            bindAfter: () =>
              $v.querySelectorAll('[data-spz]').forEach(
                b =>
                  (b.onclick = () => {
                    const B = [...b.closest('.adm-spstrip').querySelectorAll('[data-spz]')];
                    zoomSet(
                      B.map(x => SPZ[x.dataset.spz]),
                      B.indexOf(b),
                      q => lbCap(fuName(q.sid), q, '')
                    );
                  })
              )
          };
        }
      };
    })()
  },
  montBuild = S => MONT_BUILD[treeShape(S)];
// mont build: end
// Fish Look-alikes, species pairs (REE-46, plan PR 10), read-only under the families' pairs: each pair the data declares
// (fish.json lookalikes: tools/fish_lookalikes.json, autosort.js speciesPairs; the IMR course's lines are among the marks'
// sources), the stage that resembles, the sources that state the resemblance, what tells the two apart on a photo (our words,
// each with its sources: a mark with none is flagged, rule C2), the players' confusion of the two (the pooled [offered, mixed
// up] at the species units of the answer log, as Pairs counts it: autosort.js speciesPairConf; read behind the page) and a
// strip of each species' photos in play (the stage that resembles first). Adding or withdrawing a species pair is a question
// of its own (ROADMAP); the file is hand-kept with its sources.
const SPZ = {};
let SPAIR_BUSY = false; // the answers are being read for the page (one read at a time; read again once ANS is dropped)
function speciesPairsHtml(D, ph, UB) {
  const SP = speciesPairs(FISHC.raw);
  if (!SP.length) return '';
  const S = ASUBJ;
  if (!ANS && !SPAIR_BUSY) {
    SPAIR_BUSY = true;
    Promise.resolve(loadStats())
      .catch(() => {})
      .then(() => {
        SPAIR_BUSY = false;
        // drawn again only once the answers (or their refusal) are there: a read that leaves ANS empty never loops
        if (ANS && cur === 'photos/look-alikes') render();
      });
  }
  const conf =
      ANS && !ANS.old
        ? ofAns('conf:' + S.id, () => confusionOf(ofAns('rows-all:' + S.id, () => subjRows(ANS.all || ANS.rows || [], S.id)))).pair
        : null,
    link = s => (/^https:\/\//.test(s.u) ? `<a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer">${esc(s.t)} ↗</a>` : esc(s.t)),
    sp = id => FISHC.species[id] || {},
    nm = id => `${esc(sp(id).common || sp(id).name || id)} <i>${esc(sp(id).name || '')}</i>`,
    famName = id => (UB[sp(id).family] || {}).name || '',
    strip = (id, st) => {
      const L = (D.play[id] || []).map(p => ({...p, sid: id})),
        first = st === 'juvenile' ? [...L.filter(p => ph(p) === 'juvenile'), ...L.filter(p => ph(p) !== 'juvenile')] : L;
      return first
        .slice(0, 4)
        .map(p => {
          SPZ[p.f] = fuP(p);
          return `<button type="button" class="adm-mth" data-spz="${esc(p.f)}" data-sp="${esc(id)}" title="${esc(fuName(id))}"><img ${crSrc(SPZ[p.f], 1)} alt="" loading="lazy"></button>`;
        })
        .join('');
    },
    conf1 = p => {
      if (!ANS) return 'Players’ confusion: reading the answers…';
      if (ANS.old) return 'Players’ confusion: needs this page’s GitHub token (per-player answers are admin-only).';
      const c = speciesPairConf(p, conf);
      return c
        ? `Players’ confusion: mixed up ${c[1]} of ${c[0]} times offered together (species units).`
        : 'Players’ confusion: never offered together at a species unit yet.';
    };
  return `<section class="adm-quality adm-mont adm-spairs"><h3>Species pairs <small>${SP.length} declared, read only</small></h3>${SP.map(
    p => `<article class="adm-mrow adm-spair" data-pair="${esc(p.id)}"><div class="adm-mhead"><b>${nm(p.a)} / ${nm(p.b)}</b><small>${esc(famName(p.a))}${famName(p.a) === famName(p.b) ? '' : ' / ' + esc(famName(p.b))} · ${p.kind === 'confused' ? 'plain confusion' : `${esc(sp(p.a).common || sp(p.a).name)} resembles ${esc(sp(p.b).common || sp(p.b).name)}`}${p.st.a === 'juvenile' || p.st.b === 'juvenile' ? ` (${p.st.a === 'juvenile' ? esc(sp(p.a).common || sp(p.a).name) + ' juvenile' : ''}${p.st.a === 'juvenile' && p.st.b === 'juvenile' ? ', ' : ''}${p.st.b === 'juvenile' ? esc(sp(p.b).common || sp(p.b).name) + ' juvenile' : ''})` : ''}</small></div>
      <p class="note adm-says">Stated by: ${p.says.map(link).join(' · ') || '<span class="warnc">no source</span>'}</p>
      <ul class="adm-marks">${p.marks.map(m => `<li><b>${esc(sp(m.side === 'b' ? p.b : p.a).common || sp(m.side === 'b' ? p.b : p.a).name)}</b>: ${esc(m.t)} ${m.sourced ? `<small>(${m.src.map(link).join(', ')})</small>` : '<small class="warnc">no source</small>'}</li>`).join('')}</ul>
      <p class="note adm-spconf">${conf1(p)}</p>
      <div class="adm-msides"><div>${nm(p.a)}<div class="adm-mstrip adm-spstrip">${strip(p.a, p.st.a) || '<span class="note">No photo in play.</span>'}</div></div><div>${nm(p.b)}<div class="adm-mstrip adm-spstrip">${strip(p.b, p.st.b) || '<span class="note">No photo in play.</span>'}</div></div></div></article>`
  ).join('')}</section>`;
}
// Scripts only some pages need are fetched when a page asks, not by every visit (the admin opens on Players › Activity,
// which needs none of them): admin.html lists them as inert tags (type text/plain, data-lazy="group group"), kept there so
// the version stamping and the name checks still see them. lazyLoad(group) inserts the real tag of each, in the order
// listed, one after the other: a file is inserted only once the one before it has loaded (a file whose partner failed would
// run and throw at its top level, and the browser would still call it loaded: async = false keeps the order, not that),
// once per file; a file that failed to load is asked for again by the next call, and the file after it is never run. Groups: analyses
// (analysis.js, admin-analyses.js: the Analyses pages), demo (analysis.js, admin-demo.js: the boot of ?demo waits for them,
// as the demo patches fetch before the first read). admin-heatmap.js stays a plain tag: it puts its heatLab, heatUp… in the
// global scope, which admin-journey.js names on the first Journey. The file's src is as admin.html has it, so the Analyses
// worker finds analysis.js's stamped address (script[src^="analysis.js"]).
const LAZY = {};
function lazyLoad(group) {
  const tags = [...document.querySelectorAll('script[type="text/plain"][data-lazy]')].filter(t =>
    t.dataset.lazy.split(' ').includes(group)
  );
  return tags.reduce(
    (prev, t) =>
      prev.then(() => {
        const src = t.getAttribute('src');
        return (LAZY[src] =
          LAZY[src] ||
          new Promise((ok, no) => {
            const s = document.createElement('script');
            s.src = src;
            s.onload = () => ok();
            s.onerror = () => {
              delete LAZY[src];
              s.remove();
              no(new Error(`${src} not loaded`));
            };
            document.head.appendChild(s);
          }));
      }),
    Promise.resolve()
  );
}
// The page `page` (its address) waits for a group: "Loading…" meanwhile, one request however many times render() runs. The
// Analyses script draws the page on screen the moment it loads (its last line); when nothing has drawn over the note by the
// time the whole group is in (a file asked for again after a failure), the page is drawn from here. A group that could not
// be fetched says so, if the page is still on screen; opening it again (its address, or ↻) asks again.
const LAZY_WAIT = new Map(), // group -> the page (address) that asked last: the one that answers when the group is in or failed
  LOADING = '<p class="note">Loading…</p>',
  // The Analyses pages need both files: admin-analyses.js alone (analysis.js failed) draws nothing.
  analysesIn = () => typeof renderAnalyses === 'function' && typeof ANALYSIS === 'object';
function lazyPage(group, page) {
  $v.innerHTML = LOADING;
  // Another view of the group asked while the files are on their way: it is the page that waits now, and the one that
  // answers (the address is read when the group is in or failed, not the first asker's).
  if (LAZY_WAIT.has(group)) return void LAZY_WAIT.set(group, page);
  LAZY_WAIT.set(group, page);
  lazyLoad(group).then(
    () => {
      const now = LAZY_WAIT.get(group);
      LAZY_WAIT.delete(group);
      if (cur === now && $v.innerHTML === LOADING) render();
    },
    e => {
      const now = LAZY_WAIT.get(group);
      LAZY_WAIT.delete(group);
      console.warn(e.message);
      if (cur === now) $v.innerHTML = '<p class="note">This page could not be loaded: check the connection and open it again.</p>';
    }
  );
}
function render() {
  ptFlush(); // a note being typed on a point's page reaches the draft before the page is drawn again
  ptFlush = () => {};
  memoFresh();
  // Away from Tree, its node is forgotten: coming back (Back, a link) is a new address that shows its genus or species
  // again.
  if (!treeOf(cur)) TT_SEL = null;
  // The suggestions are still on their way (the admin opened on a Players page): any other page waits for them, then draws.
  if (SUG_LATE && !sugOwn(cur)) {
    status(); // the header (tabs, count) follows the address while the page waits
    $v.innerHTML = '<p class="note">Loading…</p>';
    sugLoad();
    return;
  }
  document.body.classList.toggle('adm-cmode', cur === 'photos/candidates');
  // A view with work of its own, on screen for a subject of its rank (liveOf): drawn even with no work left. Opened from its
  // address, it can come before its script is in (as a journey, below).
  const own = liveOf(cur);
  if (own && (!own[2].rank || own[2].rank === ASUBJ.rank)) return own[2].draw() || addEventListener('load', () => render(), {once: true});
  // A page the subject on screen does not have yet (admin plan: its fish version comes in a later PR).
  if (!hasPage(ASUBJ, cur)) {
    status();
    $v.innerHTML = `<p class="note">Not for ${esc(ASUBJ.name.toLowerCase())} yet.</p>`;
    return;
  }
  // Photos › Photo review: one page for every subject, its axes (Quality, Growth form; Ease, Phase & framing) and By
  // difficulty from the subject's builder (REVIEW_BUILD).
  if (reviewAxis(cur)) return renderReview(ASUBJ, reviewAxis(cur));
  if (cur === 'inbox/todo/all' || cur === 'inbox/todo/reports') return renderTriage();
  if (cur === 'inbox/todo/errors') return renderEvents();
  if (cur === 'inbox/todo/alerts') return renderAlerts();
  if (cur === 'inbox/todo/health') return renderStats();
  if (cur === 'inbox/todo/points') return renderPoints();
  if (cur.startsWith(POINT_R)) return renderPoint(cur.slice(POINT_R.length));
  // To do › Reviews and a set's page (admin-reviews.js), drawn once its script is in when opened from its address.
  if (cur === 'inbox/todo/reviews' || cur.startsWith(RV_R))
    return typeof renderRvSet === 'function'
      ? cur.startsWith(RV_R)
        ? renderRvSet(cur.slice(RV_R.length))
        : renderRvList()
      : addEventListener('load', () => render(), {once: true});
  // To do › Photo checks (admin-checks.js), drawn once its script is in when opened from its address.
  if (cur === 'inbox/todo/photo-checks')
    return typeof renderChecks === 'function' ? renderChecks() : addEventListener('load', () => render(), {once: true});
  // Game coverage with the Where to look banner above it (folded, open in full with ?look=all: lookAll): one page for
  // every subject, its rows and columns from the subject's builder (COV_BUILD).
  if (cur === 'inbox/coverage/games') return renderCov(ASUBJ);
  if (cur === 'inbox/coverage/sheets-id-key') return renderKcov();
  if (cur === 'inbox/coverage/rights') return renderRights();
  // Opened from its address, the page can be drawn before admin-visits.js is in, as a journey (below).
  if (cur === 'players/visits')
    return typeof renderVisits === 'function' ? renderVisits() : addEventListener('load', () => render(), {once: true});
  if (cur === 'players/list') return renderUsers(); // its own tab: managing players, not only stats
  if (cur === 'players/groups') return renderGroups(); // the player groups
  // A journey opened from its address can be drawn before admin-journey.js is in (a read answered while it downloads).
  if (playerPage(cur) && typeof renderJourney !== 'function') return addEventListener('load', () => render(), {once: true});
  if (cur.startsWith('players/list/journey/')) return renderJourney(cur.slice('players/list/journey/'.length)); // one player's path (admin-journey.js)
  // Analyses › Learning › Cards (admin-cards.js), drawn once its script is in when opened from its address.
  if (cur === 'analyses/learning/cards')
    return typeof renderCards === 'function' ? renderCards() : addEventListener('load', () => render(), {once: true});
  // The Analyses group (admin-analyses.js, with analysis.js): fetched when the first of its pages is asked for; the script
  // draws the page it finds on screen once it is in (its last line).
  if (anPage(cur)) {
    if (analysesIn()) return renderAnalyses();
    status();
    return lazyPage('analyses', cur);
  }
  // A device that never signed in, by anonymous id (its own route: a player's name may start with any character).
  if (cur.startsWith('players/list/anon/')) return renderJourney('', cur.slice('players/list/anon/'.length));
  if (cur === 'photos/review/by-difficulty') return renderDiff(ASUBJ);
  if (cur === 'photos/stats/overview') return renderPstats();
  // Opened from its address, the page can be drawn before admin-taxa.js is in (as a journey, above).
  if (cur === 'photos/stats/taxa')
    return typeof renderTaxa === 'function' ? renderTaxa() : addEventListener('load', () => render(), {once: true});
  // Difficulty of a subject with ratings of its own reads them alone, never the answer log (diffOwn)
  if (cur === 'photos/stats/difficulty' && ASUBJ.stats) {
    status();
    return statsPhotos();
  }
  if (modeKey() === 'stats') return renderStats();
  // Photos › Look-alikes: one page for every subject, its pairs and photos from the subject's builder (MONT_BUILD).
  if (cur === 'photos/look-alikes') return renderMont(ASUBJ);
  // Photos › Candidates: one swiper for every subject, its queue and card from the subject's builder (CAND_BUILD).
  if (cur === 'photos/candidates') return renderCand(ASUBJ);
  // Photos › Tree: one page for every subject, its trees and node pages from the subject's builder (TREE_BUILD).
  if (treeOf(cur)) return renderTree(ASUBJ, cur.slice(treeOf(cur).length + 1), treeOf(cur));
}
// Actions of the genus photo tiles (genus page, and flagged photos in Triage): g(tile) gives the tile's genus.
function bindTiles(scope, g) {
  scope.querySelectorAll('[data-act]').forEach(el => {
    const t = el.closest('[data-f]'),
      f = t && t.dataset.f,
      v = t && t.dataset.v,
      a = el.dataset.act,
      n = t && g(t);
    if (!t || !GX(n) || (!ACT[a] && !['out', 'addc', 'move', 'zoom', 'zoomcover', 'crop'].includes(a))) return;
    if (a === 'remove')
      el.onclick = e => {
        e.stopPropagation();
        ACT.remove(n, f);
      };
    else if (a === 'crop')
      el.onclick = () => {
        const p = [...photos(n), ...pending(n)].find(x => x.f === f);
        if (p) cropEditor(p);
      };
    else if (a === 'out') {
      if (el.tagName === 'SELECT') el.onchange = () => el.value && ACT.out(n, f, v, el.value);
      else el.onclick = () => ACT.out(n, f, v, 'back');
    } else if (a === 'addc') el.onclick = () => ACT.addc(n, f, null, el.dataset.to);
    else if (a === 'move') el.onclick = () => el.dataset.to !== v && ACT.move(n, f, v, el.dataset.to);
    else if (a === 'zoom' || a === 'zoomcover') el.onclick = () => zoom(n, f);
    else el.onclick = () => ACT[a](n, f, v);
  });
}
// Drag a photo onto a featured photo (left or right half: before or after it) to feature it at that place,
// onto any other photo or the empty part of a view to put it there unfeatured. Works across views and from the candidates.
function bindDrag(n) {
  const clear = () =>
    $v.querySelectorAll('.drop-before,.drop-after,.drop-row').forEach(e => e.classList.remove('drop-before', 'drop-after', 'drop-row'));
  // Where a drop at the pointer lands: target view and featured position (null: not featured).
  const target = (el, x) => {
    const grid = el && el.closest('[data-drop]');
    if (!grid) return null;
    const t = el.closest('.adm-tile[data-pos]'),
      r = t && t.getBoundingClientRect(),
      after = t && x > r.left + r.width / 2;
    const last = grid.querySelectorAll('.adm-tile[data-pos]').length;
    // Just after the last featured photo also features (while there is room).
    const firstRest = !t && el.closest('.adm-tile:not([data-pos])'),
      fr =
        firstRest &&
        firstRest === grid.querySelector('.adm-tile:not([data-pos])') &&
        last < FEAT &&
        x < firstRest.getBoundingClientRect().left + firstRest.getBoundingClientRect().width / 2;
    return {grid, tile: t || (fr ? firstRest : null), after, at: t ? Number(t.dataset.pos) + (after ? 1 : 0) : fr ? last : null};
  };
  pointerDrag(
    $v.querySelectorAll('.adm-tile[data-drag]'),
    (el, x) => {
      clear();
      const d = target(el, x);
      if (!d) return;
      if (d.at !== null) d.tile.classList.add(d.after ? 'drop-after' : 'drop-before');
      else d.grid.classList.add('drop-row');
    },
    (t, el, x) => {
      clear();
      const d = target(el, x);
      if (d) ACT.drop(n, t.dataset.f, d.grid.dataset.drop, d.at);
    },
    clear
  );
}
// Pointer-based drag and drop, so it works the same with a mouse, a pen or a finger in every browser.
// With a mouse the whole photo drags (a click without moving still enlarges it); on touch screens the ⠿ handle
// drags, so swiping the photos still scrolls the page. The page scrolls when dragging near the top or bottom.
const GRIP = '<span class="adm-grip" title="Drag" aria-hidden="true">⠿</span>';
function pointerDrag(tiles, hover, drop, cancel) {
  tiles.forEach(t => {
    const ph = t.querySelector('.adm-ph'),
      grip = t.querySelector('.adm-grip');
    ph.addEventListener(
      'click',
      e => {
        if (t.dataset.dragged) {
          delete t.dataset.dragged;
          e.stopImmediatePropagation();
          e.preventDefault();
        }
      },
      true
    );
    const start = e => {
      if (e.button || (e.currentTarget === ph && e.pointerType === 'touch')) return;
      const x0 = e.clientX,
        y0 = e.clientY;
      let ghost = null,
        last = e,
        raf = 0;
      const at = ev => document.elementFromPoint(ev.clientX, ev.clientY);
      const edge = () => {
        const dy = last.clientY < 70 ? -14 : last.clientY > innerHeight - 70 ? 14 : 0;
        if (dy) {
          scrollBy(0, dy);
          hover(at(last), last.clientX);
        }
        raf = ghost ? requestAnimationFrame(edge) : 0;
      };
      const move = ev => {
        last = ev;
        if (!ghost) {
          if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
          ghost = ph.querySelector('img').cloneNode();
          ghost.className = 'adm-ghost';
          document.body.append(ghost);
          t.classList.add('dragging');
          document.body.classList.add('adm-dragging');
          raf = requestAnimationFrame(edge);
        }
        ev.preventDefault();
        ghost.style.transform = `translate(${ev.clientX - 70}px, ${ev.clientY - 52}px)`;
        hover(at(ev), ev.clientX);
      };
      const end = ev => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', end);
        removeEventListener('pointercancel', end);
        if (!ghost) return;
        cancelAnimationFrame(raf);
        ghost.remove();
        ghost = null;
        t.classList.remove('dragging');
        document.body.classList.remove('adm-dragging');
        t.dataset.dragged = 1;
        setTimeout(() => {
          delete t.dataset.dragged;
        }, 0);
        if (ev.type === 'pointerup') drop(t, at(ev), ev.clientX);
        else cancel();
      };
      addEventListener('pointermove', move, {passive: false});
      addEventListener('pointerup', end);
      addEventListener('pointercancel', end);
    };
    ph.onpointerdown = start;
    if (grip)
      grip.onpointerdown = e => {
        e.preventDefault();
        start(e);
      };
  });
}
// The enlarged photo's caption (zoom, zoomOne: every admin view): genus (opens its sheet, draft applied), what the photo
// is, the iNat taxon, its credit and its source, as in the games (app.js photoSrc / credit, rule P5). An iNat photo links
// to its observation (to check its identification on iNaturalist); an IMR lecture photo its lecture and slide, then, once
// traced to its original source (data.json course a and pg), its photographer and the page that credits it; one not
// traced says "source unknown".
const inatObs = p => /^https:\/\/(www\.)?inaturalist\.org\/observations\//.test(p.o || '');
const lbCap = (n, p, what) =>
  `${GX(n) ? `<a href="./?draft#${routeOut('sheet-' + n)}" target="_blank" rel="noopener" title="Genus sheet">${uname(n)}</a>` : `<i>${esc(n || '')}</i>`}${what ? ` · ${esc(what)}` : ''} · ${
    p.imr
      ? `${ORG.lectureRef}, slide ${esc(p.slide)} · ${p.pg ? `<a class="lb-src" href="${esc(p.pg)}" target="_blank" rel="noopener" title="Open the page that credits it">${esc(p.a || '')} ↗</a>` : 'source unknown'}`
      : `${inatObs(p) && p.t ? `<i>${esc(p.t)}</i> · ` : ''}${esc(p.a || '')}`
  }${inatObs(p) ? ` · <a class="lb-src" href="${esc(p.o)}" target="_blank" rel="noopener" title="Open the iNaturalist observation">iNat observation ↗</a>` : ''} · <code>${esc(p.f)}</code>`;
function zoom(n, f) {
  const L = [...photos(n), ...pending(n).map(p => ({...p, base: 'cand'})), ...outOf(n).map(p => ({...p, base: 'out'}))];
  zoomSet(
    L,
    L.findIndex(p => p.f === f),
    p => lbCap(n, p, p.base === 'cand' ? 'Candidate' : p.base === 'out' ? 'Not this genus' : label(n, viewOf(n, p)))
  );
}
// The enlarged photo stepping through a list (‹ ›, the arrow keys): a genus's photos (zoom) or a point's (renderPoint),
// each with the caption cap(p, i) gives it.
function zoomSet(L, i0, cap) {
  const lb = $('lightbox');
  let i = Math.max(0, i0);
  const show = () => {
    const p = L[i];
    lb.innerHTML = `<div class="lb-in"><img ${crSrc(p)} alt=""><p class="lb-cap">${cap(p, i)}</p>
    <div class="lb-nav"><button type="button" data-d="-1" aria-label="Previous">‹</button><span>${i + 1} / ${L.length}</span><button type="button" data-d="1" aria-label="Next">›</button><button type="button" data-x>Close</button></div></div>`;
    lb.querySelectorAll('[data-d]').forEach(
      b =>
        (b.onclick = e => {
          e.stopPropagation();
          i = (i + Number(b.dataset.d) + L.length) % L.length;
          show();
        })
    );
    lb.querySelector('[data-x]').onclick = close;
    lb.classList.remove('full');
    lbFull(lb);
  };
  const key = e => {
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      i = (i + (e.key === 'ArrowRight' ? 1 : -1) + L.length) % L.length;
      show();
    }
  };
  const close = () => {
    lb.hidden = true;
    lb.classList.remove('full');
    lb.innerHTML = '';
    document.removeEventListener('keydown', key);
  };
  lb.hidden = false;
  lb.onclick = e => {
    if (e.target === lb) close();
  };
  document.addEventListener('keydown', key);
  show();
}
let toastT;
function toastShow(msg, ms) {
  let t = document.querySelector('.adm-toast');
  if (!t) {
    t = document.createElement('p');
    t.className = 'adm-toast';
    t.setAttribute('role', 'status');
    document.body.append(t);
  }
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => {
    t.hidden = true;
  }, ms);
}
// The result of the admin's own action (Published, Undone, Saved…) stays readable: a background toast (bg: the auto-sorts',
// another tab's clicks) that comes within TOAST_HOLD ms of it waits, and shows once the hold is over (the newest waiting
// one only; another action's toast in between moves it back again).
const TOAST_HOLD = 4000;
let toastHold = 0,
  toastWait = null,
  toastWaitT;
function toast(msg, ms = 3500, bg = false) {
  if (bg && Date.now() < toastHold) {
    toastWait = [msg, ms];
  } else {
    if (!bg) toastHold = Date.now() + Math.max(ms, TOAST_HOLD);
    else toastWait = null;
    toastShow(msg, ms);
  }
  clearTimeout(toastWaitT);
  if (toastWait)
    toastWaitT = setTimeout(
      () => {
        const [m, s] = toastWait;
        toastWait = null;
        toast(m, s, true);
      },
      Math.max(0, toastHold - Date.now()) + 1
    );
}
// A toast with an Undo button, for a click that cannot be taken back otherwise than by its Undo step (the one Remove: Pierre,
// 2026-11-21 05:48, "un undo juste après"): the same step as Ctrl+Z and the header's Undo. Held longer than a plain toast.
// Called right after the click's saveDraft: the button steps back only while the draft is still the one that click left
// (snap); after another edit it would undo that newer edit instead, so it goes away and says so (Codex review, #1393).
function toastUndo(msg, ms = 6000) {
  toast(msg, ms);
  const t = document.querySelector('.adm-toast');
  if (!t || t.hidden) return;
  const at = snap,
    b = document.createElement('button');
  b.type = 'button';
  b.className = 'adm-toast-undo';
  b.textContent = 'Undo';
  b.onclick = () => {
    if (snap === at) return undo();
    b.remove();
    toast('Another change came after it: Undo (Ctrl+Z) steps back one change at a time.');
  };
  t.append(' ', b);
}

/* ---------- Choices that point to a photo no longer in data.json ---------- */
// Nothing automatic ever edits curation.json. If a data rebuild renames or drops a photo, the choices that name it
// stop applying on the site: they are kept, and listed here so nothing is lost silently.
function missing(n) {
  const k = entry(n);
  const refs = [
    k.cover,
    ...Object.values(k.feat || {}).flat(),
    ...(k.hide || []),
    ...Object.keys(k.move || {}),
    ...Object.keys(k.add || {}),
    ...Object.keys(k.out || {})
  ].filter(Boolean);
  // An excluded photo is gone on purpose: a choice still naming it is not broken; nor is one naming a Coral Finder book
  // crop (core.js cfCrop: the book's crops are removed).
  return [...new Set(refs.filter(f => !KNOWN.has(f) && !(DRAFT.exclude || {})[f] && !cfCrop(f)))];
}

/* ---------- Quality ---------- */
function bindQ() {
  $v.querySelectorAll('.adm-qseg [data-q]').forEach(
    b =>
      (b.onclick = e => {
        e.stopPropagation();
        const t = b.closest('[data-f]');
        rateTile(t, Number(b.dataset.q));
      })
  );
}
// The keys of Quality and Growth form act only on the photo that has the keyboard focus (clicked, or reached with Tab),
// never on one the mouse merely passes over, and only for their own keys, without Ctrl, Alt or Cmd and not held down:
// a key typed elsewhere changes nothing. act(tile, key) says whether
// the key was one of its own; a tile keeps the focus when its buttons are redrawn (keepFocus).
function tileKeys(page, act) {
  document.onkeydown = e => {
    if (cur !== page || e.ctrlKey || e.metaKey || e.altKey || e.repeat || !$('lightbox').hidden) return;
    const t = e.target.closest && e.target.closest('.adm-qt');
    if (!t || !$v.contains(t) || e.target.closest('input,select,textarea')) return;
    if (act(t, e.key)) e.preventDefault();
  };
}
// Rating updates the tile in place (it stays where it is until the next filter change), so rating many is fast.
function rateTile(t, q) {
  const f = t.dataset.f;
  setQ(f, q);
  t.querySelectorAll('.adm-qseg [data-q]').forEach(x => x.setAttribute('aria-pressed', String(Number(x.dataset.q) === q)));
  const tag = t.querySelector('.adm-q');
  if (tag) tag.outerHTML = qTag({f});
  t.dataset.q = q;
  t.classList.add('rated');
  status();
}
// Every photo of every genus (approved, hidden, given to another genus and candidates), with genus and view.
function allPhotos() {
  const L = [];
  Object.keys(DATA.gen).forEach(n => {
    photos(n).forEach(p => L.push({...p, genus: n, view: viewOf(n, p), hid: hidden(n, p)}));
    pending(n).forEach(p => L.push({...p, genus: n, view: 'cand'}));
  });
  return L;
}

// everyone: begin
// Thresholds of Health and Stops (statsHealth), here because their help texts quote them.
const HEALTH = {
  GAP: 30, // minutes between two answers that start a new session
  EARLY: 10, // a session of at most this many answers ended early
  PH_MIN: 5, // answers before a photo is judged (its answers in the log; its rated answers for the difficulty)
  PH_LOW: 0.4, // right share (every answer that showed it) under which a photo is one everyone misses
  PH_FAR: 1, // difficulty this far above its genus median (1 = clearly harder)
  PL_MIN: 3, // distinct players who answered a photo before it can be one everyone misses
  PL_MISS: 2, // ... of whom at least this many, and a majority, miss it
  PL_LOW: 0.5, // a player misses a photo when under this share of their answers on it are right
  G_MIN: 10, // answers on a genus before a player counts as stuck on it
  G_LOW: 0.5 // right rate over a player's last G_MIN answers on a genus under which they are stuck
};
// "Photos everyone misses" counts players, not answers (one player who misses the same photo six times, or a new photo
// only one player answered, is not "everyone"). One rule for Health, To do's Health line, the
// session summary's "hard for everyone" (healthBad) and the demo data built for it (admin-demo.js).
// photoAnswers: the answer log per photo (rows [id, time, genus, answered, right, mode, photos...]; each answer counts once
// for every photo it showed; known(f) keeps the photos the admin knows): {f: {n, ok, by: {player id: [answers, right]}}}.
function photoAnswers(R, known) {
  const PH = Object.create(null);
  R.forEach(r =>
    new Set(
      String(r[6] || '')
        .split(' ')
        .filter(Boolean)
    ).forEach(f => {
      if (known && !known(f)) return;
      const o = (PH[f] = PH[f] || {n: 0, ok: 0, by: Object.create(null)}),
        b = (o.by[r[0]] = o.by[r[0]] || [0, 0]);
      o.n++;
      o.ok += r[4];
      b[0]++;
      b[1] += r[4];
    })
  );
  return PH;
}
// Players who answered a photo, and those who miss it (under PL_LOW of their answers on it right).
const missedBy = o => {
  const P = Object.values(o.by);
  return {pl: P.length, miss: P.filter(([n, ok]) => ok / n < HEALTH.PL_LOW).length};
};
// Missed by many players: PL_MIN players or more answered it, PL_MISS or more of them, and a majority, miss it.
const manyMiss = o => {
  const {pl, miss} = missedBy(o);
  return pl >= HEALTH.PL_MIN && miss >= HEALTH.PL_MISS && 2 * miss > pl;
};
// A photo everyone misses by its answers: missed by many players, PH_MIN answers or more (a photo answered once by each
// of 3 players, 2 wrong, happens by chance at the game's ~80% target), and under PH_LOW right over all of them.
const everyoneMisses = o => manyMiss(o) && o.n >= HEALTH.PH_MIN && o.ok / o.n < HEALTH.PH_LOW;
// everyone: end
// Sessions, one definition for Stops, a player's Journey and Activity's Recent sessions: one player's answers, oldest
// first, cut where two answers are HEALTH.GAP minutes apart or more. [{id, L: rows in time order}], each player's in
// time order.
function sessionsOf(rows) {
  const BY = Object.create(null),
    S = [];
  rows.forEach(r => (BY[r[0]] = BY[r[0]] || []).push(r));
  Object.entries(BY).forEach(([id, L]) => {
    L.sort((a, b) => a[1] - b[1]);
    let s = null;
    L.forEach(r => {
      if (!s || r[1] - s.L[s.L.length - 1][1] >= HEALTH.GAP * 6e4) S.push((s = {id, L: []}));
      s.L.push(r);
    });
  });
  return S;
}
// Who played last and who is playing now: Players' Last column and Activity's Recent sessions.
// "Now" = a last answer less than NOW minutes old in the log loaded: a player's answers reach the sheet a few seconds
// after each answer, signed in or not (sync.js syncSoon, anonSoon), and Activity reads the newest every minute (liveArm).
const RECENT = {
  NOW: 5, // minutes: a last answer more recent than this = playing now
  N: 10, // sessions in Recent sessions
  OWN: 30 // a Journey's sessions, the latest
};

// recognised: begin
// Difficulty in words, one helper and one colour scale for the whole admin (a raw "+1.44" reads as good). A photo's
// difficulty d (photo Elo) reads as the share of starting players (level 0, Elo 1000) who really recognise it, without guessing: σ(0 − d) = 1 / (1 + e^d), the part of the model that does not
// depend on the question's format (core.js: p = 1/k + (1 − 1/k)·σ(θ − d); the guess floor 1/k is left out on purpose).
// d = 0 → 50%, +1.44 → 19%, −1 → 73%. A genus (any grouping) reads the same for a typical photo of it (its offset).
// Five bands on the whole % shown (so the colour never disagrees with the number): REC [floor, class, word], tokens
// --rec-<class> / --rec-<class>-ink in app.css (light, dark, colour-blind). The raw value stays in the title (a tap
// on a touch screen shows it: recTap). Players read as the Elo the app shows (eloNum: core.js eloShow), ± its margin.
const recognised = d => 1 / (1 + Math.exp(d)),
  recOf = d => Math.round(100 * recognised(d)),
  recPct = d => recOf(d) + '%',
  REC = [
    [75, 'veasy', 'very easy'],
    [60, 'easy', 'easy'],
    [40, 'mid', 'middle'],
    [25, 'hard', 'hard'],
    [-Infinity, 'vhard', 'very hard']
  ],
  recBand = d => REC.find(b => recOf(d) >= b[0]),
  // A raw value as the title shows it: +1.44, −0.80, 0.00.
  rawNum = d => (d > 0.004 ? '+' : d < -0.004 ? '−' : '') + Math.abs(d).toFixed(2),
  recQ = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'),
  // The badge: "recognised by 19%" (o.short: "19%", where a column, a card or the words beside it say what it is: on a
  // narrow tile "recognised by" + the "19%" pill, so the pill never overflows), its band's colour,
  // the raw value in its title. o.of: what is recognised ("it", "a typical photo of the genus"); o.raw: the raw value's
  // name; o.more: more raw context for the title. No value: '–' (o.none).
  recBadge = (d, o = {}) => {
    if (d == null || !isFinite(d)) return o.none ?? '–';
    const [, k, w] = recBand(d),
      t = `Starting players who recognise ${o.of || 'it'} without guessing: ${recPct(d)} (${w}) · ${o.raw || 'difficulty'} ${rawNum(d)} (+ = harder)${o.more ? ' · ' + o.more : ''}`;
    return `<span class="adm-rec rec-${k}" data-d="${d.toFixed(2)}" title="${recQ(t)}">${o.short ? '' : 'recognised by '}${recPct(d)}</span>`;
  },
  // The scale under a chart's difficulty axis (d from a on the left to b on the right): one segment per band, in its
  // colour. recCut(f): the difficulty past which the whole % shown drops under the floor f.
  recCut = f => Math.log(100 / (f - 0.5) - 1),
  recScale = (a, b, cls = '') => {
    const cut = [-Infinity, ...REC.slice(0, -1).map(([f]) => recCut(f)), Infinity];
    return `<span class="adm-recscale${cls ? ' ' + cls : ''}">${REC.map(([, k, w], i) => {
      const l = Math.max(a, cut[i]),
        r = Math.min(b, cut[i + 1]);
      return r > l ? `<i class="rec-${k}" style="width:${((100 * (r - l)) / (b - a)).toFixed(2)}%" title="${w}"></i>` : '';
    }).join('')}</span>`;
  },
  // A player's level lv as the Elo the app shows it (core.js eloShow, progress.js eloScore; rule S1: one mapping), with its
  // 95% margin m (on the level scale) when known. The scale: the subject on screen's readers' scale while its rules
  // switch the player state on and its served model is in (admEloSc, as model.js eloSc for another player's level), else
  // none: the app's own rule without the player state's model (core.js eloShow with no scale).
  admEloSc = (S = ASUBJ) => {
    const M = S && stateOn(S.id) ? stateModelOf(S.id, rvOf(S.id), SSTM) : null;
    return M ? stateSc(M) : null;
  },
  eloNum = (lv, S) => eloShow(lv, admEloSc(S)),
  // The margin in whole Elo points (REE-414: "Elo 1104 ± 51"), at the points per level the Elo reads with.
  eloMargin = (m, S) => (m != null && isFinite(m) ? Math.round((admEloSc(S) ? ELO_SHOW.P : ELO_SHOW.E) * m) : null),
  // How the Elo reads from the level, in words (a title, a help): "Elo = " and the rule, or the rule alone (bare).
  eloRule = (S, of = 'level', bare = false) =>
    (bare ? '' : 'Elo = ') +
    (sc =>
      sc
        ? `${Math.round(ELO_SHOW.B + ELO_SHOW.E * sc[1])} + ${Math.round(ELO_SHOW.P)} × (${of} − ${sc[1]}), as the app shows it`
        : `${ELO_SHOW.B} + ${ELO_SHOW.E} × ${of}`)(admEloSc(S)),
  // o.S: the subject whose scale reads it (the subject on screen by default); o.tip: what the number is, in one line,
  // first in the title.
  eloText = (lv, m, o = {}) => {
    if (lv == null || !isFinite(lv)) return '–';
    const e = eloMargin(m, o.S),
      t = `${o.tip ? o.tip + ' ' : ''}${o.what || 'Elo'} ${eloNum(lv, o.S)}${e != null ? ` ± ${e} (95% margin)` : ''} · level ${rawNum(lv)} (${eloRule(o.S)})`;
    return `<span class="adm-elo" title="${recQ(t)}">${eloNum(lv, o.S)}${e != null && !o.bare ? ` <small>± ${e}</small>` : ''}</span>`;
  },
  // The photo calibration (REE-414; Pierre, 2026-12-09: «Étalonnage des photos : 78 % sur une photo moyenne (± 6)»,
  // «Beaucoup mieux ^^»): the sheet's calibration rating of a player (stats_ ras [level, answers], the photo Elo's player
  // term, the by-product that rates the photos' difficulty), read as the chance of recognising, without guessing, a new
  // photo of average difficulty: σ(level − d̄), as the "recognised by N%" readings leave out the guess and the one-view
  // term. d̄ (avgPhotoD): the plain mean difficulty of the photos the sheet serves for the subject (?stats=1 photos
  // [difficulty, weighed answers, ...]) that at least one rating answer moved (weighed answers > 0). Its interval: the
  // rating's 95% margin m on the level, carried through σ (half the width of σ(x − m) to σ(x + m), in points): m from the
  // admin's replay of the same fold (core.js levelMargin: 1.96 / √ Fisher information gathered answer by answer); none
  // served by the sheet, so with no log to replay, from the answer count the way the fold weighs it, n answers of 4
  // choices at x (core.js infoAt): 1.96 / √(n · infoAt(x, 4)).
  avgPhotoD = P => {
    const D = Object.values(P || {})
      .filter(p => Array.isArray(p) && typeof p[0] === 'number' && isFinite(p[0]) && p[1] > 0)
      .map(p => p[0]);
    return D.length ? {d: D.reduce((t, x) => t + x, 0) / D.length, n: D.length} : null;
  },
  photoCalib = (ra, m, A) => {
    if (!Array.isArray(ra) || typeof ra[0] !== 'number' || !isFinite(ra[0]) || !A) return null;
    const x = ra[0] - A.d,
      n = ra[1] || 0,
      mm = m > 0 && isFinite(m) ? m : n > 0 ? 1.96 / Math.sqrt(n * infoAt(x, 4)) : Infinity,
      s = z => 1 / (1 + Math.exp(-z)),
      lo = s(x - mm),
      hi = s(x + mm);
    return {
      p: Math.round(100 * s(x)),
      e: isFinite(mm) ? Math.round((100 * (hi - lo)) / 2) : null,
      lo,
      hi,
      x,
      m: mm,
      n,
      of: m > 0 && isFinite(m) ? 'log' : 'count'
    };
  },
  PHOTO_CALIB_TIP = "Photo calibration: the by-product the sheet uses to rate photos' difficulty, not a level to compare players on.",
  calibText = (ra, m, A) => {
    const c = photoCalib(ra, m, A);
    if (!c) return '–';
    const t = `${PHOTO_CALIB_TIP} ${c.p}% chance of recognising, without guessing, a new photo of average difficulty${c.e != null ? ` (95% interval ${Math.round(100 * c.lo)}-${Math.round(100 * c.hi)}%)` : ''} · calibration level ${rawNum(ra[0])}${c.e != null ? ` ± ${c.m.toFixed(2)}` : ''} (${c.of === 'log' ? 'margin from the replayed log' : `margin from ${c.n} answers`}) · average photo: difficulty ${rawNum(A.d)}, the mean of ${A.n} rated photos`;
    return `<span class="adm-elo" title="${recQ(t)}">${c.p}%${c.e != null ? ` <small>± ${c.e}</small>` : ''}</span>`;
  };
// recognised: end
// The method behind every difficulty reading, shown in the "?" of each page that has one.
const REC_HELP = `<p><b>Difficulty in words</b> (Pierre, 2026-11-05). A photo reads as <b>recognised by N%</b>: the share of starting players (level 0, Elo 1000) who recognise it without guessing, 1 / (1 + e<sup>d</sup>) for its difficulty d on the photo Elo scale (0 → 50%, +1 → 27%, −1 → 73%; + = harder). The lucky guess a question's choices allow (1 in 4 with four choices) is left out on purpose: it depends on the question, not the photo. A genus reads the same, for a typical photo of it (its difficulty offset). A higher % is an easier photo, and sorting follows it. Colours, one scale for the whole admin: ${REC.map(([f, k, w], i) => `<span class="adm-rec rec-${k}">${i ? (f === -Infinity ? 'under ' + REC[i - 1][0] : f + '-' + REC[i - 1][0]) : '≥' + f}%</span> ${w}`).join(', ')} (colour-blind mode: dark blue, light blue, grey, light orange, dark orange); the number always says it, the colour only helps. Hover a reading (tap it on a phone) for the raw value. A player reads as their <b>Elo</b>, the score players see: ${stateAny() ? "as the app shows it, from their level: 174 points a level around the subject's typical level under the player state, 1000 + 200 × the level where the subject's rules keep the Elo; the level" : '1000 + 200 × their level'} (on the same scale as photo difficulty), ± its 95% margin; hover it for the level. "vs expected" (points above or below the chance the game expected) keeps its sign: + = better than expected.</p>`;
/* ---------- Help ("?" in the header): the explanations, kept off the pages ---------- */
// The calibration goal (docs/reviews/2026-11-06-photo-exposure-study.md §4: per-photo ratings cannot converge at this
// traffic, so the genus offset carries the level and each photo needs its first answers): 3 to 5 answers per photo
// (RATE.MIN, the share shown per genus on Photo stats › Overview), and a flag on the photos far harder than their genus
// once they have them: the photo's own part of its difficulty (its residual, ?stats=1 difficulty minus its genus's
// offset gd) of FAR.D logits or more after FAR.N answers or more (the
// study's ±1.5 logit after 5+ answers; only the harder side: a photo far easier is no problem to fix). At a genus
// recognised 4 times in 5, such a photo is recognised about 1 time in 2: unclear, mislabelled or the wrong view.
const RATE = {MIN: 3},
  FAR = {N: 5, D: 1.5};
// One player's heatmap (admin-heatmap.js, per player): the help's paragraph every subject's heatmap ends with.
const HEAT_WHO_HELP = `<p><b>Player</b> (the list over the map; Everyone by default): the same map from one player's answers only, their part of every cell by the same rules: their answers count once they are ${TRUST.N} or more and clearly above chance, as everyone's. A player answers a few questions on each pair, so most of their cells are hatched for long: read their darkest cells as hints, and the Not enough data yet line says how far it is. The signed-in players by name, then the devices that never signed in by their anonymous id; a deleted, merged or archived account is not listed and shows nothing. <b>Journey</b> beside the list opens theirs; a Journey's Mix-ups card has <b>Heatmap ›</b> back. The Corals | Fish switch keeps the player.</p>`;
// The shared columns of every subject's Coverage (xTh, xTd): the help's paragraph each Coverage page ends with.
const XCOV_HELP = `<p><b>Obs. Dauin</b>, <b>Own</b> and <b>Gap</b> (the same on every subject): <b>Obs. Dauin</b> = the usable observations the app holds that were taken within 40 km of Dauin; <b>Own</b> = your usable observations (small: your photos in play). Usable = the unit's photos (a coral genus: every photo of its page not removed; fish and sea slugs: the photos in play) and its candidates still waiting, not those you rejected or excluded; one observation counts once, and a genus or a family adds up its species. These are the observations the app holds, not every one on iNaturalist: the candidate tools bring in only those whose licence and photos pass their filters. <b>Gap</b> = what is still missing once the candidates the judging pass is sure of are in, within the caps, as the auto-sort would add them (a Check waiting for room counted as its add); small = the gap now. Corals: colonies short of 8 per view (a Key-only genus: short of its cap of ${CAP.sheet} in each view it takes); fish and sea slugs: observations short of each species' target. The <b>+</b> column counts every candidate waiting, not only the sure ones. Click a header to sort, again to reverse.</p>`;
const HELP = {
  // A getter: JOURNEY is in admin-journey.js, loaded after this file.
  get journey() {
    return `<p>One player's path, from their answers in the sheet (signed in), <b>in one subject</b>: the Corals | Fish at the top shows how many answers they gave in each and opens the other (the header switch keeps the player too); from the list of players it opens on the subject they played last. Every subject's progress is replayed here from its answers with today's rules, as the sheet replays it (the fish's with the units, variant photos and circles the sheet's fish replay reads), with the cards and mastery exams of the player's saved copy; <b>↻ saved</b> beside a number = what that copy says when it differs. <b>Elo</b>: the player's level as the app's engine sees it (the player state replayed from every answer, the number the app shows), ± its 95% margin from the state's own variance, here from the first answer (players see theirs later). <b>Photo calibration</b>: the by-product the sheet uses to rate photos' difficulty, not a level to compare players on; read as their chance of recognising, without guessing, a new photo of the subject's average difficulty (the mean of the photos the sheet has rated), ± half its 95% interval in points. Every subject has its own Elo and photo calibration (each subject's sheet statistics rate its own photos). The genus sheets table and To review are the corals' only. <b>On the Fish side</b>: families and genera by name (a genus in italics, one the ${ORG.course} names otherwise with its ${ORG.short} name), each opening its family in Tree; <b>Cards and steps</b> adds the genus cards and the steps of the path, also marked on the chart: <b>Circle 2</b> and <b>Circle 3</b> (the first family asked of each: circle 2 opens by itself after the ${ORG.course}'s families, circle 3 once the player says yes), <b>Genus</b> (the first scientific genus asked); <b>Games</b> also counts Find the X and the family and genus questions (no Custom quiz or Duel tab on the fish side); the family, genus and species sheets are logged as one page, so their card gives the times and the time only. <b>Progress</b> on the fish side is the fish % the player sees (My progress, the fish leaderboard): the families, the scientific genera and the species, each weighted as the app weighs them; <b>Learned</b>, the families learned out of every circle, as My progress counts them. <b>Sessions</b>: the player's last ${RECENT.OWN} sessions in this subject, as on Activity (tap one to unfold its summary). <b>Quiz right</b> and <b>Last 50</b> count the Quiz only (the Custom quiz and the look-alike duels slipped into them included); <b>Duels</b> = answers in the Duel tab (2 choices, often on one chosen pair), apart so a burst of them does not read as the player's level. <b>Progress</b>: their right answers over the last ${JOURNEY.WIN} (solid) against the chance the game expected of them (dashed: from the photo's difficulty and their level on the genus at that moment, with the offset of the question's format: the full prediction, logged as such from ${JOURNEY.PD}, recomputed from the answer's scoring record from ${JOURNEY.OFF}; before, only the raw chance exists, a few points low, in lighter dashes); above the dashed line, they do better than the game thought. <b>Level</b> (under it, and in a session's summary): the player's Elo after each answer, one point per answer, with its 95% margin as a band, both from the state replay the Elo above comes from (the band is the state's own variance: the same margin as the Elo's ±). It lets you tell two things apart: <b>the estimate narrowing</b> (the band shrinks) and <b>learning</b> (the line rises). The state has process noise on the level, a little variance added before every answer (the answer clock, rule L1), but <b>no growth or drift term</b>: nothing in it expects the player to improve. So learning shows only as the line moving, answer after answer, because the answers say so; and the band narrows quickly at first, then flattens where each answer's added noise balances what it teaches, instead of going to nothing (the noise is small: how far it flattens depends on the subject). The first answers' band is as wide as the prior: the chart's scale follows the second half of the log and cuts the band at its edge. A long log is replayed in slices, so the chart appears a moment after the page. <b>Progress</b> and <b>Learned</b> (numbers and the Genera table's Progress column): replayed from every answer in the log with the current rules, as on Players; ↻ saved = what their saved copy still says. Below: the genera met, one dot per genus at its first question (hover a dot for the genus and the time); a vertical line marks a new day, a dashed orange one when they opened all the genera at once. The green curve counts the genera learned (mastery exam passed, still held), each at the answer that passed its mastery exam (★: its last right exam question); genera learned before exam questions were logged (2 Nov 2026) have no such answer and are not on it (the legend says how many). <b>Cards</b> (from their saved progress, read with this page's token): their answer to the first-launch question (new to corals, ${ORG.short} coral course, know corals well; from 3 Nov 2026), after which answer and how (in the welcome tour, on the card before the quiz, from the fallback card, or <b>inferred</b> from their level for a player who already had 50 answers or more and was never asked), each change, and the fallback cards shown; the first cards and when, how many single cards, and whether they opened all the genera at once (after which answer, when, and from where: the first cards, My progress or the offer card) or declined the offer; times are kept from 2 Nov 2026 (before, the time of that answer). The times of <b>Cards and steps</b> are the player's own local time: the UTC offset their device logged with their answer nearest in time (hover or tap a time for it); your clock when none is logged. <b>Easiest / Hardest for them</b>: genera with ${JOURNEY.MIN} answers or more, ranked by <b>vs expected</b> (right answers minus the expected chance, the full prediction as on the chart, in points; a * marks a genus with answers that have only the raw chance, a few points low): +20 pts = 20 more right answers in 100 than expected. Raw right rates mislead because the game hands harder photos to whoever does well. <b>Mix-ups</b>: genus shown → genus answered; <b>Heatmap ›</b> opens Analyses › Difficulty › Heatmap for them alone. <b>Genera</b>: every genus they were asked, in the order met; Card = when its card showed (first cards, opened all, or after which answer; hover for how many questions later it was asked), First asked = answer number and date of its first question, or sorted by ease or by answers; Last 10 = their last 10 answers on it, oldest first; Answered instead = their most frequent wrong answers. <b>When they played</b>: one row a day, from their first day to their last (days without an answer included), one cell an hour, in this device's time zone; the darker, the more answers that hour, relative to their busiest hour (hover for the answers and the right share); the total of the day on the right. A session = answers less than ${HEALTH.GAP} minutes apart. <b>Median time</b> and <b>Enlarged</b> (answers from sheet v23 on): median seconds from the photos in view to the answer, and the share of answers where they enlarged a photo first; logged to see later whether they tell a hard photo, not used by the game.</p><p><b>Genus sheets opened</b> (sheet v30): the sheets they opened, from the summary each visit sends under their anonymous id: times, time spent, whether the first opening came before or after the genus was first asked to them, and from where (the quiz feedback, a Learn page, My progress, other); then the pages they spent most time on. A player with no answer yet (they only use the app, say the Key) shows their <b>Visits</b>, time <b>On screen</b>, <b>Days</b>, <b>Last visit</b> and the pages they opened, from the same summaries.</p>`;
  },
  events: `<p>What the players' devices report by themselves, without a name (sheet v19, a random id per device): app errors (with where in the code and on which page), photos that still did not load after their retries, saves that failed while online, and the answers to the one-tap questions, with the player's level and their right rate when they answered. Grouped, the most devices first: a photo that fails on many devices may be missing or broken, on one device only it is most likely its connection. <b>Saves that failed</b> (app from 5 Nov 2026): a save that fails is tried again by itself (5 s, 10 s, 20 s… apart, while the app is in view); <b>save failed</b> = it still failed after 3 tries and a minute, so the player saw "Not saved"; <b>save recovered</b> = it failed, then came through on a retry (the player saw nothing). <b>Last try</b>: the step (load = the pull before the send, save = the send), the HTTP status if the sheet answered (none: no reply reached the app), its seconds, the tries, the seconds since the first failure, and the tries cut by the app going to the background. <b>Old app versions</b>: a request with no app version (an app from before 3 Nov 2026), or a device on a replaced version (sheet v50: its page stayed open 30 min on a version replaced an hour before, or it started one replaced a day before), with its device id (match it to a player in Pages) and its version. <b>One-tap questions</b> (the subject on screen's, from the page each was answered on): a "Quick question" block before Next, after an answer in the photo quiz (custom quiz too) and duels, after 35 answers, then every 40 (80 after a "Not now"), never early in a session (only once the player's current session has 15 answers or more and has lasted 5 minutes or more, a session = answers less than ${HEALTH.GAP} minutes apart, as on Activity; one due sooner waits for that, so none opens a session), one of ${PULSEQ.length} questions in turn, never the same twice in a row: ${PULSEQ.map(x => `"${esc(x.q)}" (${x.a.map(a => esc(a[1])).join(' · ')})`).join(', ')}. The first table puts every answer on two scales: <b>Difficulty</b> (−1 too easy, 0 right, +1 too hard: the difficulty questions, "Frustrating?" towards hard, "Getting boring?" towards easy) and <b>Feel</b> (−1 bad, +1 good: fun, frustration, boredom), averaged by player level band (their overall level when they answered) and by mode; the small number is how many answers. Compare the bands: the target that depends on the level is right when every band sits near 0 on Difficulty. <b>Shown</b> and <b>Answered</b> (% of shown): each prompt logs its showing, so the response rate is known; prompts from before 3 Nov 2026 did not and are left out of it. The second table counts each question's answers by band and mode (% of that column's answers), then its <b>Not now</b> (×), <b>No answer</b> (shown − answered − Not now: Next or another page without a tap, or the app closed) and <b>Shown</b> with the % answered. <b>Did you know? tips</b>: a card at Next for a player who seems not to know a feature (so far: enlarging a photo, for players with at most 2 photos enlarged in 20 questions or more; twice at most; at most one a session, never in its first 10 answers), logged with the one-tap questions but counted apart: per tip, the devices it showed on, <b>Shown</b>, <b>Show me</b> (they tried it), <b>Got it</b> (or Escape) and <b>Left</b> (another page opened with it up); shown − the rest = the app closed with it up. Last 30 days. Nothing here changes the app by itself.</p>`,
  // A getter: EV_DAYS is declared further down this file.
  get alerts() {
    return `<p>The sync sheet's <b>Alerts</b> tab, written by the sheet script itself (docs/SECURITY.md), newest first, the last ${EV_DAYS} days. <b>Limits reached</b>: the first request of a 6-hour window refused by a flood cap, by its key: <code>a:</code> a device not signed in (600 answers), <code>anon</code> all of them (6000), <code>n:</code> a player's account (3000 answers; shown as the player's admin id, as Players shows it beside the name), <code>newacct</code> new accounts (40), <code>reports</code> (300 report requests), <code>ev:</code> a device's events (200), <code>events</code> all events (3000), <code>old</code> old-app notes (300), <code>selfdel</code> / <code>sd:</code> self-deletes. The refused requests are not logged; the app keeps its answers and sends them later. <b>Photos of another unit</b>: answers whose photos are another unit's (logged, never rating a photo), by the sender's admin id. <b>Left out, signed in</b>: a device left out of the statistics signed in, so its account is left out too. A line that names a deleted, merged or archived account, or a device that has since signed in or was deleted, is not shown (rule D7; the tab keeps it). A burst of <code>a:</code> or <code>newacct</code> lines is the sign of a bot: docs/SECURITY.md "If it happens". Read-only: nothing here changes the sheet.</p><p><b>Infrastructure</b> (above the list; sheet script v180): the numbers to watch before the platform outgrows its free tiers, flagged with ! past 70% of a limit. <b>Sheet cells</b>: every tab's allocated grid against Google's 10 million cells for a spreadsheet; <b>Answers tab</b>: its rows, columns and grid; <b>p90</b>: the 90th percentile of the slowest operations of the Timings tab over 7 days, against 5 s; <b>pCloud backup</b>: when the backup (twice a week) last saved (flagged past 8 days). <b>Pages site</b>: the published site's size against GitHub Pages' 1 GB (the files of main the deploy keeps, before minifying); <b>R2 storage</b>: against the 50 GB alert limit (the free tier is 10 GB; paid storage past it is accepted), measured by hand (<code>tools/infra.json</code>: change it after measuring, it says when it is a month old). Those two come from GitHub, so they show before the sheet script has the read. <code>python3 tools/brief.py</code> prints the same from the hourly Health run (docs/PAGES.md "Infrastructure health").</p>`;
  },
  // "Start here": the workflow for anyone new to the admin, one tab of the help.
  start: `<p><b>Four groups</b>. <b>Inbox</b>: <b>To do</b> (All, Reports, Errors, Health, Points, Reviews: players' reports, your flags, the errors their devices send, the photos and genera that need a look, the points to settle, the review sets to check) and <b>Coverage</b> (Games, Sheets & ID Key: where photos are missing, with Where to look above the Games grid). <b>Photos</b>: <b>Genera</b> (Live, Removed), <b>Candidates</b>, <b>Photo review</b> (Quality, Growth form, By difficulty), <b>Look-alikes</b>, <b>Photo stats</b> (Overview, Difficulty). <b>Players</b>: <b>Activity</b> (opened first) and <b>List</b> (who plays, merge or delete names); Activity (who plays and how much: recent sessions, activity over time). <b>Analyses</b>: what we learn from the answer log, refitted every 1000 answers: <b>Overview</b>, <b>Speed</b> (Answer time, Enlarging), <b>Difficulty</b> (Photos, Formats, Mix-ups, Time), <b>Learning</b> (Practice, After a break, Sessions); and read live from the log: Difficulty › Pairs (the genera, photos and species mixed up), Difficulty › Heatmap (every genus against every genus), Learning › Answer log (learning curve, calibration, conditions, genera, mix-ups) and Learning › Stops (where players stop, genus sheets opened) and Learning › Cards (the cards seen and comparisons opened, with the answers that followed). The tabs of a group are in the row under the header, the views of a tab in the switch at its right; each group reopens the tab you used last (Players always Activity), each tab the view you used last. The address says where you are, in the same words: <code>#group/tab/view</code> (<code>#photos/review/quality</code>), a genus or a player after it.</p><p><b>Work in this order</b> (all under Photos, then To do)</p>
    <ol class="adm-steps"><li><b>Candidates</b>: add new photos to a view, or reject them. You never need to empty the queue: it favours the genera and views with the fewest photos, so stop whenever Where to look looks better.</li><li><b>Photo review</b>: check the quality and growth form guesses.</li><li><b>Genera</b>: per genus, cover and the first 3 photos of each view, then ✓ Validated.</li><li><b>Coverage › Games</b>: Where to look, above the grid, says which genus and view still lack photos; look for more there.</li><li><b>Publish</b>: sends your changes to the site.</li></ol>
    <p><b>What reaches the public site.</b> Nothing until Publish: every click is a draft kept in this browser only. <b>Sign out</b> (⋯) seals the draft with your token, in every admin tab of it: the next person on this browser, another token or Preview draft sees none of it (an admin tab of another token already open keeps what it holds), and unlocking again with your token brings it back. Publish lists what it will send and asks first; it sends only what you changed (the rest follows the site) and is live within a minute or two. Covers, view order, removed photos, quality and forms all change what the RAs see.</p>
    <p><b>What is permanent.</b> Remove on a photo takes it out for good once published: gone everywhere, imports skip it, its file goes (the genus's Removed list in the Tree puts the entry back). Everything else can be undone: Undo (Ctrl+Z) before Publish (its steps survive a reload, until the tab is closed), a new click after it. Every Publish is kept in the site's history, so an old version can be recovered.</p>
    <p><b>Questions or a mistake:</b> ask Pierre Pericard.</p>`,
  todo: `<p>Everything that needs your eye, most urgent first: a red <b>Health</b> line when Health finds photos everyone misses or genera players are stuck on (nothing when all is well), the players' <b>reports</b>, the photos you <b>flagged</b> on the site, the <b>errors</b> the players' devices sent in the last 30 days (app errors, photos that did not load, failed saves), the photos <b>out of the presence rule</b> (taken abroad, of a species not confirmed in the Philippines: rule C8; <b>Remove</b>, <b>Keep</b> or <b>Remove all</b>, as in Reports), the <b>share-alike</b> photos (CC BY-SA, CC BY-NC-SA: no longer taken for corals; same actions), Featured photos rated Poor, and last the judging agent's <b>suggestions</b>. Each part works as in its own view: <b>Reports</b> (reports, flags, Poor featured photos and suggestions, the former Triage page), <b>Errors</b> (with the one-tap answers and load times), <b>Health</b>.</p>`,
  fishtodo: `<p>Everything on the fish side that needs your eye, most urgent first: a red <b>Health</b> line when Health finds fish photos everyone misses or families or genera players are stuck on (nothing when all is well), the players' <b>reports</b> about fish (and those about no subject), the fish photos you <b>flagged</b> on the site, the <b>errors</b> the players' devices sent in the last 30 days, and last the fish <b>photos</b> work as counts, each opening its page: the <b>candidates</b> waiting in Candidates (the auto-sort's Checks apart, and those of a species at its target or set aside, as the swiper hides them), the open <b>cover proposals</b> and <b>light proposals</b> (Photo review), and Coverage's To do (under its All | ${ORG.short} filter; a click opens Coverage › Games on those rows). The corals' photo sections (out of the presence rule, share-alike, Featured rated Poor, the judging agent's suggestions) have no fish counterpart here: the fish candidates already carry the pass's judgment. Each part works as in its own view: <b>Reports</b>, <b>Errors</b>, <b>Health</b>.</p>`,
  fishdiff: `<p>Every fish photo players answered, by how often they got it right: <b>Hardest</b> first (the lowest share right) or <b>Easiest</b>, more answers first on a tie; <b>≥1</b>, <b>≥3</b>, <b>≥10</b> answers at least. Counted from the answers alone, as Health counts them: every answer that showed the photo, family and genus questions alike (the photos' difficulty is on Photo stats › Difficulty). Under each photo: the share right, its answers and the players who miss it out of those who answered it, then its <b>prior</b>: how hard the game expected it before any answer, read as the share of starting players who would recognise it, from its judged ease (yours, else the judging pass's) set against its unit's mean ease, and its unit's offset in the sheet's ratings (hover for both; the ease alone while the ratings are not read), to set beside what the answers say. Each photo has every tool of its family page (Tags with its <b>Ease</b>, Remove, Not this, Crop); one already taken out of play leaves the list, and the next comes in. A long list shows its first photos, the rest counted below.</p>`,
  points: `<p>The points to settle: questions for an ${ORG.trainer} (<b>Trainer</b>), nomenclature points (<b>Names</b>), discrepancies between sources (<b>Sources</b>) and content questions for you (<b>Content</b>); each side (Corals | Fish) lists its own. Agents add them (<code>data/points.json</code>, most important first); you settle them. <b>Open</b> first, <b>Stand-by</b> below (set aside, still here), <b>Resolved</b> and <b>Dismissed</b> folded at the bottom. Age = since the point was added. Tap a point to open its page.</p>`,
  point: `<p>One point, made to show from a phone: the question, the photos to show (tap one to enlarge it, ‹ › to step through them), a field under each photo for the answer, and your notes. The photos are numbered, without their names, so the answer is the trainer's own; <b>Names</b> shows them (and the full caption in the enlarged photo). <b>Resolved</b>, <b>Stand-by</b> (it sinks below the open points and stays) or <b>Dismiss</b>, then <b>Reopen</b> if needed; one click, Undo (Ctrl+Z) steps back. <b>Context</b>: where the point comes from and its sources.</p><p>Your status, notes and answers are part of your curation: kept in this browser's draft, sent with <b>Publish</b> (curation.json <code>points</code>), which is public: no names of people in the notes.</p>`,
  kcov: `<p>What the genus sheets and the Coral ID Key can draw from, per genus and view (a sheet shows the first 6 photos of a view, the Coral ID Key the 3 featured plus up to ${CAP.inat} more, whoever took them): the ${ORG.short} genera and the book's other genera seen at Dauin (Not ${ORG.short}). Every photo of the view counts (field and ${ORG.lecture} photos), except hidden and multi-coral ones. Big number = photos, small = distinct colonies with a photo that is not Poor; the colour follows those good colonies (as on Games). Forms = growth forms seen on Colony and Close-up photos; Species = distinct species named on the photos (hover for the list). Order: Thinnest, Thickest (to prune), A–Z; or click Colony, Close-up or Corallites to sort by that view (again to reverse). A dark outline marks a Key-only genus's Colony or Close-up cell at its cap (${CAP.sheet} colonies in the games' count, as many as a sheet and the Coral ID Key show), an orange one a cell over it. Click a row to open the genus.</p>${XCOV_HELP}`,
  rights: `<p>The rights each photo comes with, for a later commercial version (licence study, 8 Nov 2026). Each photo tile shows its class: <b>own</b> your photos (whatever their licence), <b>open</b> CC0 or CC BY, <b>NC</b> the rest (CC BY-NC, share-alike, or no licence read), <b>${ORG.short}</b> ${ORG.lecture} photos, <b>book</b> the Coral Finder book (none since 8 Nov 2026); hover it for the licence. <b>Ready</b> = commercial-ready: own + open, the only ones a paid app could use. Corals: every photo a genus page lists now (field and ${ORG.lecture} photos, not hidden), per genus or per species (the species named on the photo; <i>genus only</i> for the photos named to the genus, the ${ORG.lecture} ones among them). Fish: the photos in play, per family, genus or species. A class no photo has gets no column. <b>Least ready</b> first (the lowest share, then the most photos), or the <b>List</b> order. Click a row to open its genus or family. Information only: nothing is moved or left out for it; between photos otherwise equal, the open ones already come first (the licence tie-break, Q270). Coverage › Games shows the total in one line.</p>`,
  cov: `<p><b>Rights</b> (the first line): the photos commercial-ready (yours, CC0 or CC BY) out of every photo of the genus pages, and each rights class; the link opens Coverage › Rights.</p><p><b>Where to look</b> (the banner above the grid): the genus and view cells most worth a candidate search now, most reasons first; hover one for its reasons, click it to open the genus; <b>All N</b> opens the full list (reasons, filters, sort; see its own help), <b>Fold</b> closes it.</p><p>Game photos per genus and view, for every genus a game can ask (the ${ORG.slate}, Millepora and the bonus genera): what the quiz and the other games can draw from. Field and ${ORG.lecture} photos (no multi-coral, hidden or sheet-only photo; Poor photos count, the players' answers rate how hard they are; a Colony photo counts whatever its growth form). Big number = photos, small = distinct colonies when fewer. The "excl." line under it counts the photos of that view left out of games and why: multi-coral (several corals in the photo), sheet only, removed. The colour follows the colonies: dark red none, red 1-2 (thin: RAs may learn the photos instead of the genus), orange 3-4, light green 5-7, green 8 or more. The bar shows where the photos come from (${ORG.short}, Pierre, iNat Dauin, Philippines, elsewhere), the + count the candidates waiting. A dark outline marks a full cell (${CELL_MAX} colonies of other observers, the cap: yours count in no cap; its candidates wait outside the Candidates queue, yours excepted), an orange one a cell over the cap (prune it by adding a better photo there: the swiper then asks which colony to replace). Order: Thinnest (least covered first), Thickest (most photos first, to prune over-covered genera), Lecture; or click Colony, Close-up or Corallites to sort by that view (again to reverse). Click a row to open the genus.</p>${XCOV_HELP}`,
  get groups() {
    return `<p>Every group of players, the newest first (Pierre, 2026-11-18: a player is in any number of groups). <b>New group</b> asks its name, as players see it above its leaderboard (40 characters at most, two groups never share one); <b>Rename</b> the same. Its settings, one click each: <b>Board</b> On = it has its own leaderboard in the app (the general leaderboard shows everyone; to keep someone off every leaderboard, Players › List, Hide); <b>Beta</b> = a subject that opens to a group of players (core.js SUBJECTS open: 'group') opens to its members. In the app, a player sees their own groups' boards first, then All players, every other group's behind "Other groups". Then its members: <b>×</b> takes one out, <b>+ Add a player</b> puts one in; <b>Add all</b> and <b>Remove all</b> ask first. <b>Delete</b> shows once nobody is in it.</p><p><b>Rights</b>: a group can carry rights, which its members hold: Manage players, Settings, Give rights, Content, Host live games, Cohorts. Its <b>Rights</b> row shows them, <b>×</b> takes one away, <b>+ Add a right</b> gives one (changing rights needs Give rights). A group that carries rights has a key beside its name and comes first; it takes players one by one, each asked first ("Give X: Host live games?"), with no Add all or Remove all. A group that has members and no rights takes none: make a new group, give it its rights, then add players one by one. <b>rights off: the code changed</b> beside a member: their code changed since they were added, so they hold none of its rights until they are added again. <b>Not done, or saved in part</b>: its Audit record failed; <b>Try again</b> sends the same change again (from the sheet version that writes a change and its record together, nothing was saved). <b>Give rights</b> is given on its own and asks first, naming how many members would hold it. A change that would leave ${ORG.short} with no admin or no manager (Manage players, Settings and Give rights together) is not done: give the rights to someone else first. <b>Admins (outside the groups)</b>: the admin list, read-only here.</p>`;
  },
  get users() {
    return `<p>Everyone who signed in to save their progress, by name (needs the sync sheet script v11 and this page's GitHub token: names are only shown to admins). <b>One list for every subject</b>: the same page on the Corals and the Fish side (the switch is greyed here; the other pages stay on the side it shows). Click a column title to sort by it (up first; a date column, <b>Last</b>, most recent first), again to reverse: every column sorts, numbers as numbers, and "–" always goes last; the sort is kept on this device. <b>Columns</b> (above the table) picks the columns shown, one chip each and one per group; drag a column title's right edge to resize it (double click: back to its own width); both are kept on this device, <b>Reset</b> brings every column back. "you" marks the name synced in this browser; a greyed name (muted, italic) is hidden from the leaderboard. A long name or value ends in "…" so the table stays narrow: hover it for the whole text. <b>Last</b> = their last activity, to the minute: their last answer in any subject or, when it is later, the last time they opened the app (a <b>visit</b>, from the pages-opened summaries: a player who only reads the Key never answers, and still counts as active, as in <b>Active 7 d</b>; their row's bar gives their visits, time on screen and the pages with most time); <b>now</b> (green) = a last answer less than ${RECENT.NOW} minutes ago, then "12 min ago", "3 h ago" (today), "yesterday 18:40" ("yest. 18:40" on a phone), then the date (hover for the date and time); times are 24 h; sorted by its exact time, most recent first by default. How quickly answers reach the sheet: see Activity's help. <b>Devices</b> = the devices they opened the app on (from the pages-opened summaries, sheet v30); <b>Groups</b> = the groups they are in. Then <b>one group of columns per subject</b>: <b>Answers</b>, <b>Right</b> (every game), <b>Last</b> answer and <b>Sessions</b> in that subject (answers less than ${HEALTH.GAP} minutes apart; small: their median length); <b>Photos</b> and <b>Spread</b> (sheet v81; the photo exposure study of 2026-11-06): <b>Photos</b> = Seen %, the game photos they have been shown out of the game photos of the units they have met (it grows with the answers: a busy player looks good); <b>Spread</b> = Spread %, the one to act on: in time order, of their questions on a unit that still had colonies (one observation, all its views) they had never been shown, the share that showed one; 100% = no colony came back while an unseen one was left; low Spread = the draw turns round a few colonies; both computed by the sheet (hover a cell for its counts); <b>Progress</b> (the corals: replayed from every answer in the log with the current rules, what the app will show the player; <b>↻ saved 44%</b> beside one = what the copy saved in the sheet still says: the player has not opened the app since a recalculation, or their last answers are not saved yet). Everything else about a player is on their <b>Journey</b> (Journey → under the row; it opens on the subject they played last, its own Corals | Fish at the top): their Elo, quiz and duel right shares, days, sessions, units met and learned, games, mix-ups. Click a row for the Journey and the account tools; their reports count shows there too (To do › Reports lists them), and each subject's Progress and Learned as on their Journey (the fish's: the fish % their app shows, read from their saved copy when the row opens). <b>Not signed in</b>: answers of devices that never signed in, by anonymous id, per subject; they count in Activity. The answers an account deleted with its answers kept left behind are no player: they only rate photo difficulty and confusions (sheet v55), never listed here, in Activity, Health, a Journey or the Analyses' per-player results. Tick test runs or junk and <b>Delete the answers of the selected ids</b> (permanent, asks first; sheet v17). <b>Leave out</b> (a player's bar, or a device's Statistics column; sheet v115): their answers no longer rate the photos, confusions and formats, and the Analyses leave them out; their own progress, level and leaderboard place stay, and they stay listed, marked <b>out</b>; <b>Count again</b> undoes it. For a player or device that passes the trust rule without really playing (a bot reading the right answers). Photo difficulty and confusions count only players whose answers are clearly above chance (10 answers or more), signed in or not (sheet v18), each answer weighing more as the player's level settles, repeats against what they remember of the photo (sheet v17).</p><p><b>Merge into</b>: one person signed in under two names (a typo, a second phone). Their progress is combined (answers add up), their answers and reports move to the name kept, and the other name is deleted. <b>Delete…</b> shows two choices, no default (sheet v55): <b>Delete everything</b> (a test account, or a player who asked: their answers and reports go too) or <b>Delete, keep answers anonymously</b> (their answers stay without the name, only for photo difficulty; their reports stay too, read "from a removed account" in the Inbox, never thanked). Either way the account, its progress, page summaries, groups and its name in the logs go; only its line under <b>Removed</b> stays. Both are permanent and ask first. <b>Archive…</b> (sheet v58): a record kept apart under another name ("Pierre-test"), out of normal operation: no player row, leaderboard, achievement share or group; its answers only rate the photos; listed read-only under <b>Archived</b> (its Journey, Delete); its devices are told it is archived, and the name is free to start fresh. Players can also delete their own account in the app (About › Delete my account, sheet v58): everything goes, as <b>Delete everything</b>. A phone still signed in with a removed name is told to sign out; someone new can still pick that name with another code.</p><p><b>Starting answer</b> (sheet v99): under a player's row, their answer to each subject's first-launch question ("How well do you know corals?") and its history: date, answer, how it was given (welcome tour, card, fallback card, inferred, or changed by you). <b>Change…</b> lists the answers; pick one, then <b>Change</b> (or Cancel). The new answer is added to the history, never replacing it, and goes to their phones at their next sync; it sets the level their new genera start from from now on (earlier answers keep the level they had). The level card can still come, as after an answer given in the app: it counts only the answers after your change (from 40 of them). A subject they have not answered shows nothing: the app asks them.</p><p><b>Groups</b> (a player is in any number of them): their groups as chips in their bar, <b>×</b> takes them out of one, <b>+ Add to a group</b> puts them in one (one click each, no confirmation); <b>Groups</b> lists them. Every group, its settings and its members are on <b>Players › Groups</b>. A group that carries rights has a key on its chip (asked first when you add them to it), and <b>Rights:</b> sums up the rights the player holds. A merge joins the merged name's groups to the kept one's; an archive or a delete takes the player out of every group. A merge drops the merged name's groups that carry rights and its place on the admin list, never moving them: <b>Merge into</b> lists first what changes to the groups and the rights.</p>`;
  },
  // A getter: SESS (the session summary's thresholds) is in admin-journey.js, loaded after this file.
  get stats() {
    return `<p><b>Recent sessions</b>: the last ${RECENT.N} sessions of every player, newest first (a session = one player's answers less than ${HEALTH.GAP} minutes apart, as on Analyses › Stops and a Journey): the name when they signed in (opens their Journey), else the anonymous id of their device (as on Players). Last = their last answer; <b>now</b> (green row) = less than ${RECENT.NOW} minutes ago. Length = first to last answer. Modes: quiz (look-alike duels slipped into it included), duel (the Duel tab), typed. "as of" = when the answers were read: <b>↻</b> reads them again (no automatic reload: each read fetches the whole answer log).</p>
    <p><b>How live is "now"?</b> It shows what the sheet has. A player's answer is sent about 3 seconds after it is given, signed in or not, so it is in the sheet within about 10 seconds (a device not signed in on an app from before 8 November sends its answers 10 at a time, up to a few minutes behind). Activity reads the newest answers again every minute while it is open and in view (↻ reads everything at once). Answers played offline arrive when the device is back online, with the time they were given. Times are the device's own clock.</p>
    <p><b>Tap a session</b> to unfold its summary under it; tap again to fold it. A sentence first, then start → end, length, answers, right (beside it, small, the share the game expected: the mean of each answer's full prediction, as on a journey's chart; a * when some answers have only the raw chance, and lighter dots on the chart) and the progress % before → after the session (the player's answers replayed with today's rules up to the session's first answer, then through it). The chart: right answers over the session's last ${SESS.WIN} (from its 5th answer) against the expected, its scale from ${SESS.PAD} points under the session's lowest point (rounded down to 10) to 100%, a dot under each genus met for the first time, ★ at a genus learned; a session under 5 answers shows its answers as dots. <b>New genera</b>: first asked in this session (<i>card</i>: its card showed, not asked yet). <b>Most improved</b>: the genera whose bar rose most (${Math.round(SESS.GAIN * 100)} points or more, at most ${SESS.TOP}). <b>Difficulties</b>: genera missed ${SESS.MISS} times or more, mix-ups (shown → answered), the photos of the questions missed, hardest first by their difficulty for everyone (the photo Elo), each with <b>recognised by N%</b>: the share of starting players (Elo 1000) who recognise it without guessing, 1 / (1 + e<sup>d</sup>) of its photo Elo d, whatever the question's format; <b>hard for everyone</b>: a photo everyone misses, as on Health (counted on players: ${HEALTH.PL_MIN}+ players answered it, most of them miss it, ${HEALTH.PH_MIN}+ answers). <b>Achievements</b>: earned within ${SESS.EDGE / 6e4} minutes of the session's answers (from the player's saved progress). <b>Events</b>: which session it is and the time since the last one, Open all, the first-launch question, genera learned (the right exam question that passed it), mastery exam questions, typed answers, ${SESS.RUN} right or more in a row, ending on ${SESS.END} misses or more in a row. <b>Journey →</b> opens the player's full journey.</p>`;
  },
  statslog: `<p>The whole class, from every quiz and duel answer synced to the sheet (each player, by name, is on the Players page). Calibration (sheet v5): each answer's expected chance of success from the player's level on the genus and the photos' difficulty, against the actual result; the games aim at about 80%. New photo = answers showing at least one photo the player had never seen. Genera, Elo = the median player's Elo on the genus (${stateAny() ? 'as the app shows an Elo, from their level on it' : '1000 + 200 × their level on it'}).</p>
    <p>Learning curve: right answers by rank of the answer (each player's 1st to 10th answer, 11th to 20th…), all players pooled. Genera: how often the genus shown was named; Given ✗ = times it was answered wrongly for another genus. Mix-ups open the comparison on the site.</p>
    <p>The Fish side reads the fish answers: Families and genera (a genus the ${ORG.course} names otherwise shows its ${ORG.short} name), the questions on each rank and, once players type, typed against picked; no Elo column (the sheet sends the corals' levels only) and no comparison page: a name opens its family in Tree.</p>`,
  statsconf: `<p>Which genera players mix up. <b>Pairs</b>: Offered = times the two were among the choices together, Mixed = times one was answered for the other (A→B: the first taken for the second). Score = the mix-up rate, starting from Look-alike (${ORG.lecture} or Coral Finder book), Family or Other and following the answers as they come; from ${CONF.TRAP} the quiz uses the pair as a trap. Not declared = traps no lecture names. <b>Look-alike from the data</b>: a pair no source declares, offered together ${CONF.N} times or more with a score of ${CONF.TRAP} or more: the duels, the Again after a mix-up and the genus sheets treat it as a declared look-alike (the app adds a shared growth form to the start, so its count may differ by a pair at the edge). <b>Photos, Colonies, Species</b>: how often a wrong answer was given when they were shown, and what for. ≥1 / ≥3 / ≥10 hides rows with fewer answers. Typed: mix-ups typed (no choices offered). Before v10: mix-ups logged without their choices.</p>
    <p>The Fish side reads the fish answers and starts each pair as the game does: Look-alike = the families' declared look-alikes, two genera of one family or two species of one family; Key group = two families in one group of the identification key (or their genera, or their species), a little above Other. A name opens its family in Tree; a photo enlarges; Observations are the iNaturalist observations.</p>`,
  statsheat: `<p>Every genus against every genus, read live from the answer log as Pairs is. <b>Rows</b>: the genus shown (the photo's); <b>columns</b>: the genus answered. The number in a cell: the times the column was answered for the row when it was among the choices (mix-ups). Its colour: that mix-up rate in this one direction, starting from the pair's start (Look-alike ${Math.round(CONF.LOOK * 100)}%, Family ${Math.round(CONF.FAM * 100)}%, Other ${Math.round(CONF.BASE * 100)}%, worth ${CONF.W} offers) and following the answers, the way Pairs' Score does; the legend gives each colour's range. The quiz's traps read the pair both ways together, never one cell: a pair is a trap from ${Math.round(CONF.TRAP * 100)}% on its two-way score (Pairs' Score, then each player's own answers), so a cell past ${Math.round(CONF.TRAP * 100)}% alone does not make one. An empty cell: never offered together. <b>Hatched</b>: under ${CONF.N} offers, the colour still mostly its start (not enough data yet). <b>Outlined</b>: a declared look-alike (${ORG.lecture} or Coral Finder book); <b>dashed</b>: a look-alike from the data (as on Pairs). The genera sit in blocks of their family (lines between them), the biggest first; inside a block, the genera mixed up most sit side by side, so a run of look-alikes reads as a dark patch along the diagonal. The number and the colour carry the reading on a phone as on a computer; with a mouse, a cell's title adds its offers, rate and score. A cell opens the two genera on the site's compare page. <b>Typed</b>: the mix-ups typed (no choices, so no rate), apart. <b>Not enough data yet</b> (a line over the map, rule A5): while most cells offered are under ${CONF.N} offers, with about the answers with choices it would take to bring them there (at the offers an answer has brought a cell so far, every new offer on one of them). Difficulty › Mix-ups is another reading: the analysis report's fit every 1000 answers, only the genera mixed up, grouped by their mix-ups rather than their family.</p>${HEAT_WHO_HELP}`,
  // The heatmap of a subject with units at several ranks (the fish, the sea slugs): its ranks, its blocks and its starts in its words.
  fishheat: `<p>Every unit against every unit, one map per rank the questions asked (<b>Families</b>, <b>Genera</b>, later <b>Species</b>: the switch shows a rank once one of its questions is logged; a question's choices are of its rank, so no pair crosses two ranks), read live from the answer log as Pairs is. <b>Rows</b>: the unit shown (the photo's); <b>columns</b>: the unit answered. The number in a cell: the times the column was answered for the row when it was among the choices (mix-ups). Its colour: that mix-up rate in this one direction, starting from the pair's start (Look-alike ${Math.round(CONF.LOOK * 100)}%: two families declared look-alikes, two genera of one family or two species of one family, as the game declares them; Key group ${Math.round(CONF.FORM * 100)}%: two units whose families share a group of the identification key; Other ${Math.round(CONF.BASE * 100)}%; worth ${CONF.W} offers) and following the answers, the way Pairs' Score does; the legend gives each colour's range. The quiz's traps read the pair both ways together, never one cell. An empty cell: never offered together. <b>Hatched</b>: under ${CONF.N} offers, the colour still mostly its start (not enough data yet). <b>Outlined</b>: a declared look-alike; <b>dashed</b>: a look-alike from the data (as on Pairs). <b>Blocks</b> (lines between them), the biggest first: the families in their group of the identification key (its number and title), where there is one; the genera in their family, a species in its genus. Every unit the game plays is on the map, answered or not (its families, or its genera where it plays genera); the other ranks once met. Where the families sit in taxonomic groups (the Learn page's headings), the groups in a column of their own beside the families', the biggest first. Inside a block, the units mixed up most sit side by side. <b>Not enough data yet</b> (a line over the map, rule A5): while most cells offered are under ${CONF.N} offers, with about the answers with choices at this rank it would take (at the offers an answer has brought a cell so far); with no answer yet, or none with choices that counts yet (a player's count once they are ${TRUST.N} or more and clearly above chance), it says so. With a mouse, a cell's title adds its offers, rate and score. <b>Typed</b>: the mix-ups typed (no choices, so no rate), apart.</p>${HEAT_WHO_HELP}`,
  // The page's first paragraph is pstatsHeadOf's, the same sentences for every subject; these are its other cards.
  pstats: `<p><b>All photos</b>: every photo the admin knows, each in one row, so the rows add up to the total. <b>Not in games</b>: on the genus sheets and the Coral ID Key only, with the first reason that applies (the line under the table). <b>Comparison only</b>: photos (or candidates) you sent to Not this genus › Look-alike comparison: they left their genus and are shown only in the site's look-alike comparisons. <b>Removed</b>: taken out with Remove (and the photos the old Remove took off the site), listed in the Tree's Removed lists. <b>Candidates</b> = waiting for a decision: not added and not rejected. <b>Rejected</b> = candidates you rejected (they stay candidates).</p>
    <p><b>Median [middle half]</b>: half the genera have fewer, half more; the brackets hold the middle half of the genera (25th to 75th percentile), a spread that a few very rich or very poor genera do not pull. <b>Per genus</b> counts every game genus (the ${ORG.slate}, Millepora, the bonus genera), a genus without any counting 0. The bars: how many genera have each band of photos in play, from 0 (hover a bar for its genera). <b>Views</b> counts only the genera that have the view (a 2-level genus has no Close-up view); <b>None</b> = genera without a single photo in that view, out of those that have it. <b>Sources</b>: the photos in play by where they come from; <b>Genera</b> = genera with at least one photo in play from that source. <b>Answers per photo</b>: answers that rated each photo in play (sheet v18, as Difficulty; everyone's answers, yours included); under the table, the median of every photo in play, then of those rated at least once, and how many have ${RATE.MIN} answers or more. <b>${RATE.MIN}+ answers per genus</b> (Pierre, 2026-11-06, Q192): the goal is 3 to 5 answers per photo, enough to flag the photos far harder than their genus (their count in the last column, the list on Difficulty); the least covered genera first. Nothing here changes anything.</p>`,
  ownstatsph: `<p>Photo difficulty from the sheet's own statistics for this subject (the answers of players clearly above chance, each weighed by the player's experience), read as <b>recognised by N%</b> (below). A photo is rated at the rank each question asked (a family, a genus), so its difficulty carries that unit's offset; here each is read as a question of its unit's row (the offset swapped, as the app does), and a photo asked under both its ids counts once. ≥1 / ≥3 / ≥10 keeps photos with at least that many answers; few answers = rough. One lane per unit, a dot per photo (bigger and stronger with more answers), the lane's median as a bar, and from 5 photos a box (middle half of the photos) with whiskers; each unit reads for a typical photo of it, its offset (the median of its photos shown when the sheet has none), hardest first. Click a dot to see the photo. <b>Far harder than their unit</b>: the photos in play whose own part of the difficulty (the photo's difficulty minus the offset of the unit it was rated at) is ${FAR.D} logits or more after ${FAR.N} answers or more, the farthest first. Look at each: unclear, mislabelled, or the wrong species (Photo review). Per-photo ratings stay rough at this traffic, so the goal is the first 3 to 5 answers per photo.</p>`,
  fishpstats: `<p><b>All photos</b>: every photo the fish data hold, each in one row (a photo added from its candidate and played under its game id counts once), so the rows add up to the total. <b>Not in games</b>: added for a species out of the game, or a game record no family plays. <b>Other species</b>: added, but tagged with another species one could take for it, or not sorted yet: never in play. <b>Removed</b>: taken out for good with Remove, listed in the Tree's Removed lists. <b>Candidates</b> = waiting for a decision. <b>Rejected</b> = turned down (✕ Reject, Out of play, a count of other species or unclear, and the photos the old Remove set aside): they stay candidates. <b>Not this</b>: sent to no species or to a species that has not taken it.</p>
    <p><b>Median [middle half]</b>: half the families have fewer, half more; the brackets hold the middle half (25th to 75th percentile). <b>Per family</b> counts every family, one without any counting 0, then the photos in play per genus and per species over every genus and species of the game. The bars: how many families have each band of photos in play, from 0 (hover a bar for its families). <b>Circles</b>: the photos in play of each circle's families; <b>None</b> = its families without a photo in play, out of its families. <b>Sources</b>: the photos in play by where they come from; <b>Families</b> = families with at least one photo in play from that source. <b>Answers per photo</b>: every answer that showed the photo, family and genus questions alike, as Health and By difficulty count them (everyone's answers, yours included); under the table, the median of every photo in play, then of those answered at least once, and how many have ${RATE.MIN} answers or more. <b>${RATE.MIN}+ answers per family</b>: its photos in play, those with ${RATE.MIN} answers or more, the least covered families first; <b>Missed</b>: its photos everyone misses, as Health counts them (open on Health). Nothing here changes anything.</p>`,
  statsph: `<p>Photo difficulty (Elo) from the answers of players clearly above chance, signed in or not (sheet v18), each weighed by the player's experience, read as <b>recognised by N%</b> (below). The coloured line under the distribution and the genera shows the bands along the axis, easier on the left. ≥1 / ≥3 / ≥10 keeps photos with at least that many answers (from sheet v18; before, weighed answers, so a photo answered once was hidden); few answers = rough. Genera: one lane per view (colony, close-up, corallites), a dot per photo (bigger and stronger with more answers), the lane's median as a bar, and from 5 photos a box (middle half of the photos) with whiskers; each genus reads for a typical photo of it, its genus offset (sheet v31; the median of its photos shown when the sheet has none), hardest first. Click a dot to see the photo. <b>Far harder than their genus</b> (Pierre, 2026-11-06, Q192; the photo exposure study): the photos in play whose own part of the difficulty (the photo's difficulty minus its genus's offset) is ${FAR.D} logits or more after ${FAR.N} answers or more, the farthest first: where a typical photo of the genus is recognised 4 times in 5, such a photo is about 1 time in 2. Look at each: unclear, mislabelled, or the wrong view (Photo review). Per-photo ratings stay rough at this traffic (the study: about 50 answers rate one photo to ±0.5), so the goal is the first 3 to 5 answers per photo, enough for this flag; a photo shown with other views shares each answer with them, so it needs more answers to stand out.</p>
    <p>The quiz shows the colony, close-up and corallite photos together, so they share each answer: view differences only appear as different photos get mixed over many answers.</p>`,
  statsneeds: `<p>Where looking for more photos would help most, per genus and view, ranked by how many reasons add up. Reasons: <b>few colonies</b> (fewer than 3 distinct colonies in the game pool, as on Coverage); <b>few good colonies</b> (fewer than 3 colonies with a photo that is not Poor, so a struggling player has little easy variety); <b>too easy</b> (the players' Elo on the genus, its top quarter, is above what the hardest photo of the view can challenge, read as how many starting players recognise it: harder, realistic photos needed, Poor included); <b>repeats</b> (players see the same photos of the view 4 or more times each on average); <b>mix-ups</b> (the genus is often taken for another and its corallites view has fewer than 5 colonies); <b>few multi-zoom</b> (one row per genus, "Several zooms": fewer than 3 colonies photographed at 2 or more zoom levels; a game question only shows views of one colony, so these give the several-view questions beginners need). Levels need answers logged by sheet script v5; repeats and mix-ups work from any answers. Click a reason card to show only its rows (click again for all); the view switch and the genus box narrow the table; click a column header to sort (again to reverse). Click a row to open the genus.</p>`,
  diff: `<p>Every photo with answers, hardest (or easiest) first, with its quality to re-rate (the former Photo stats › Photo list). How hard each photo is for the RAs, learned from every quiz and duel answer in the sync sheet (Elo), read as <b>recognised by N%</b> (below); then the answers that rated it and the right %, weighed by each player's experience (sheet v17: a player's first answers count little). Few answers = rough; ≥1 / ≥3 / ≥10 keeps photos with at least that many answers (shared with Photos). The site uses it to weigh answers in "learned" (a right answer on a hard photo counts more). Beside it, <b>prior</b>: the share of starting players who would recognise a typical photo of its genus before any answer (the genus's offset in the same ratings; the corals' photos have no judged ease), to set against what the answers made of this photo. Re-rate a photo's quality here if it does not match how hard it plays.</p>`,
  genus: `<p>Every click is saved at once as a draft in this browser; <b>Publish</b> sends it to the site. <b>Undo</b> / <b>Redo</b> (Ctrl+Z, Ctrl+Shift+Z) step back one click at a time. <b>Crop</b> (a photo with an online original): drag the frame or its corners; ⟲ and ⟳ turn the photo a quarter left or right, 0° puts it back upright; Save keeps both, one Undo step. The site's files are cut, then turned, after Publish (the Candidates' Crop is the same). An <b>out of rule</b> tag marks a photo taken abroad of a species the presence rule does not confirm in the Philippines (3+ Research Grade observers there, or 1+ and a checklist, or 2+ near Dauin; rule C8): yours to keep or remove, never removed automatically. A <b>share-alike</b> tag marks a photo under CC BY-SA or CC BY-NC-SA (no longer taken for corals): yours to keep or remove in To do, never removed automatically. A <b>WoRMS:</b> tag (outlined) gives the name WoRMS accepts now when the photo's name (iNaturalist's when it was fetched) is a former name, a former genus or iNaturalist's own spelling (its tooltip says which); information only, nothing is renamed (from the reference of names that tools/taxonomy.py refreshes from WoRMS and iNaturalist).</p>
    <p>The first 3 photos of each view are its featured photos (top of the genus sheet, Coral ID Key). Drag a photo into the first 3 places to put it there, out of them to drop it (the next best moves up); places you haven't set fill automatically. Drag to another view to move a photo, or from the candidates to add it. <b>Remove</b> takes a photo out for good (games included; imports skip it): one click, <b>Undo</b> in the toast just after, and the genus's <b>Removed</b> list (below, and in the Tree's groups) puts it back with <b>Put back</b>. A photo an earlier Remove took off the site is in the same list.</p>
    <p><b>Which no?</b> <b>Remove</b>: out for good (a person, a drawing, unusable, a photo you do not want). <b>Reject</b> (Candidates): reviewed and not wanted, it stays a candidate. <b>Skip</b>: decide later. <b>Not this</b>: wrong genus, or only fit for a look-alike comparison.</p>
    <p>The letters on each photo are its growth form (see Growth form).</p>
    <p><b>Symbols.</b> Genus list: <b>✓</b> validated and complete; <b>!</b> validated but something is missing again; <b>●</b> draft not published; <b>⚠ check</b> a choice names a photo no longer in the data; <b>N waiting</b> candidates not reviewed yet; <b>macro cover</b> the cover is a close-up. Photos: <b>filled number 1-3</b> featured; <b>outlined number 4-6</b> also on the genus sheet; <b>dashed frame</b> a candidate, not on the site yet; <b>faded dashed frame</b> removed (back with the candidates); <b>added</b> a candidate you added; <b>Cover</b> the cover photo. Dashed tags or buttons are guesses, solid ones are your choices. <b>3 zooms / 2 zooms</b>: with 2, Close-up photos join Colony.</p>
    <p><b>All · Colony · Close-up · Corallites</b> (top bar) shows one view alone, kept from genus to genus; Candidates and Not this genus are hidden then (the line under the bar counts them, <b>All views</b> brings everything back).</p>`,
  form: `<p>The 7 ${ORG.short} growth forms (Lecture 6, slides 3-10), one per photo, the main form visible: <b>Br</b> Branching, <b>En</b> Encrusting, <b>Ta</b> Tabulate, <b>Mu</b> Mushroom, <b>Ma</b> Massive, <b>Sm</b> Submassive, <b>Fo</b> Foliose/Plating; <b>∅</b> = form not visible (too close). <b>✿</b> = polyps or vesicles extended (not a form; it fills the Coral ID Key "Large daytime polyps" tile).</p>
    <p>The Coral ID Key growth-form tiles use them: Branching = Br + Ta, Thin plates and crusts = En + Fo, Massive or thick = Ma + Sm, Columns = Sm, Solitary = Mu, Meandering = any form of the genera it lists. Dashed = a first guess, solid = yours (always wins); a red ? = a guess to double-check.</p>
    <p><b>📌</b> makes a photo a lead photo of its form's tile on the site's Coral ID Key start (up to 3 per form, number = place; a 4th drops the oldest); the tile's other places stay automatic. Br leads Branching, En Thin plates and crusts, Ma Massive, Sm Columns, Mu Solitary.</p>
    <p>Click, drag a photo to another row, or select it (click it or Tab to it) and press B E T U M S F, X for not visible, P for polyps. "To classify" rows group the photos without a guess by their old Coral Finder book letter.</p>
    <p><b>Your own forms</b> (the line at the top) measures the automatic detection against your own choices, over the photos the Show, View and genus filters leave: how many forms you set by hand, how often your form is the dashed guess (among the photos that have both; ✿ apart, with its 95% interval), and how many unsure guesses (red ?) are still waiting. The forms the auto-sort wrote with the detection's own guess are counted apart and left out, since they would agree with it by construction. The line ends with what it can conclude: <b>too few to read</b> while the interval still holds the ${Math.round(100 * AUTO.min.form)}% the auto-sort asks of the form field, or when none of your forms has a guess yet; <b>clearly under</b> or <b>clearly at or over</b> that level once the whole interval sits on one side. A click on the dashed form counts as agreeing, a click on another form as disagreeing; ✓ Validate N agrees for every photo it sets, so check photo by photo to measure the detection. It updates as you click; nothing extra is saved. Open it for the table guess → your form (diagonal = agreed); hover it for the same as a list. <b>Guesses first</b> puts, in each row, the photos still on a guess first (unsure ones first), then the ones you set.</p>`,
  quality: `<p>Quality 3 good, 2 fair, 1 poor. Dashed tags are an automatic guess (sharpness, contrast, colour cast, size). Click, drag to another level, or select a photo (click it or Tab to it) and press 1, 2 or 3.</p>`,
  triage: `<p>Only what needs your eye. First, what players reported: after an answer in a game (wrong answer with the genus they suggest, several corals, bad photo, other), from an enlarged photo, from the bottom of a genus sheet, or with "Send feedback" (at the bottom of the ? help of any page, or on About; wrong information, bug, suggestion), with the page it came from and who sent it: a name with ? did not sign in to the sync, so anyone could have typed it. The list follows Corals | Fish: each side shows its own reports and those about no subject (sent from Home, About, the leaderboard). Feedback sent from a game carries the question's photos. Each report has one bar: its status, then the tools it can use. <b>Done</b> clears it, and once you Publish, the player who sent it is thanked at their next visit (a "Your feedback helped" card: only that it was handled, nothing you wrote; several handled reports in one card, at most one a week; never for a deleted account; sheet v57 for reports sent signed in on another device). <b>Stand-by</b> sets it aside below the open ones; <b>Dismiss</b> clears it without thanks; Done and Dismissed fold at the bottom with their counts, where <b>Reopen</b> takes one back. <b>Journey</b> opens the reporter's journey (a player on the list), <b>Open genus</b> or <b>Open family</b> the page of what it is about, <b>Open page</b> the app page it was sent from; a report with no photo can <b>Attach a photo</b> of its genus or family (pick one first when it names none), with its tools, for this visit only (not saved). Each photo has every tool of its page: a coral photo those of its genus page, a fish photo those of its family page (Feature, ★ Cover, Remove, Not this, Crop, Tags with its ease and tag rows) and Open in Tree; on a fish photo in play, Count <i>Other species, confusable</i> or <i>Unclear</i> also takes it out of play (rule P3), one Undo step. A reason names the organism in its subject's words (Several fish species). A report carried into a PR, a Linear issue or a repository file is marked handled in reports-handled.json by the agents: it leaves the list and shows nowhere else on this page; its player is thanked the same way. Reports come from the Reports tab of the sync sheet (script v8); every admin can read them: the sheet checks this page's GitHub token. ↻ reloads.</p><p>Then, on the site, the ⚑ on any photo (shown only in this browser) sends it here with where you saw it, on the side of its subject (Corals | Fish). Hide, Poor or Done clear one flag at a time; a fish photo has every tool of its family page (Remove takes it out for good, Undo in its toast, the Tree's Removed list puts it back; Not this, Feature, ★ Cover, Crop, Tags), those that take it out of play clearing the flag (Undo brings it back), and Done. A coral photo's Remove and Not this clear its flag the same way, and a flag on a photo that no longer exists is not listed (nor counted) and goes at your next click: Done is for a photo that stays and needs nothing more.</p><p>The last four parts are the corals' only (no fish counterpart: the fish candidates carry the pass's judgment in Candidates). Then the photos out of the presence rule: taken abroad, of a species not confirmed in the Philippines (Research Grade there by 3+ observers, or 1+ and the Corals of the World checklist, or 2+ observers within 40 km of Dauin; data/presence.json). They carry an "out of rule" tag on every page; nothing is removed for you. <b>Remove</b> takes one out for good, as Remove on any photo does (Pierre: a photo out of the rule must not be there): removed from every genus, game and candidate list, imports skip it (Undo works; the Tree's Removed list puts it back). <b>Keep</b> accepts it as an exception: it stays on the site and moves down to <b>Kept</b> (folded, with its count) at the bottom of the section, out of the count and of Remove all; there Remove still takes it out, and Keep again (pressed) un-keeps it, back to the list. On other pages its tag reads "out of rule · kept". <b>Remove all</b> asks first, then removes each one still to handle (one Undo step each; the kept ones stay). All three go into your draft; Publish sends them.</p><p>Then the <b>share-alike</b> photos on the site (CC BY-SA, CC BY-NC-SA, from their recorded licence, else their credit line). Since 5 Nov 2026 the candidate search no longer takes share-alike photos for corals, as for fish (a share-alike licence would bind any later reuse to the same licence), and the share-alike candidates waiting left the queue; the ones already on the site are yours to decide, never removed for you. They carry a "share-alike" tag on every page. <b>Remove</b>, <b>Keep</b> (down to Kept; its tag then reads "share-alike · kept") and <b>Remove all</b> work exactly as for the photos out of the presence rule.</p><p>Then Featured photos rated Poor.</p><p>Last, the suggestions of the photo judging agent (data/suggest.json), on what it sees only, never a photo's genus: remove or comparison image, view, several corals, near-duplicates, candidates to add. Accept does the usual action (Undo works), Dismiss hides the suggestion for good. Its growth forms and quality ratings show as dashed guesses on each photo, its Featured picks fill the views you haven't picked.</p>`,
  fishcov: `<p><b>Rights</b> (the first line): the photos in play commercial-ready (yours, CC0 or CC BY) out of all, and each rights class; the link opens Coverage › Rights.</p><p>Fish coverage, per family, genus or species (the switch): <b>At target</b> = species with their observations in play at the target (8, 12 for the PDF's most sighted) out of the species; for a species, its observations in play / its target. <b>Photos</b> in play, <b>Easy</b> (ease 4-5; a family needs ${TREEEASY}), <b>Ref.</b> reference-level photos (ease 4-5 with the reference look, read from the photo whoever took it),<b>Phases</b> shown (an ${ORG.short} phase not shown yet ends with ?), <b>+</b> candidates waiting in Candidates (a photo already in play, your add or one that entered by itself, is not one), <b>Missing</b>: what stands before ✓ Validated. <b>All / ${ORG.short}</b>: every family or the ${ORG.course}'s only (as on Tree). <b>Thinnest</b> first, or the book's order. <b>To do</b>: what to act on; a click shows those rows, thinnest first. <b>Where to look</b>: the species most worth a candidate search, under target with too few candidates waiting to fill the gap (the ${ORG.course}'s first, then the PDF's most sighted, then the largest gap); All shows every one. A name opens its family's page.</p>${XCOV_HELP}`,
  fishrev: `<p>Fish photo review, one family's photos in play at a time (the select; the origin chips as everywhere). <b>Ease</b>: each photo in the row of its ease now, 5 very easy to 1 very hard; a click sets yours. <b>Phase &amp; framing</b>: each photo in the row of its phase (juvenile, intermediate, male, female, none); <b>Juvenile</b>, the phase (No phase, Subadult, Intermediate, Terminal, Female, Male) and the view (Profile, Oblique, Head-on, Tail, Above) are yours in one click. A dashed value is the judging pass's with none in your draft yet (a photo put in play takes the pass's values as its own); <b>Guesses first</b> puts those first in each row. The line at the top: the values in your draft against the pass's over every photo in play, how often they are the same (for ease, also within one point): what differs is your correction. The phase row shows only where phases differ: a family with ${ORG.short} phase lines, or the photos of a species a cited source flags for sexes or colour phases. Every click is one Undo step; Publish sends them (curation.json fish ease, phase, tags), as the fish Candidates' rows do.</p>`,
  lightprop: `<p>The light re-judge's proposals (rubric 6, Q308: a fish lit by a flash or a lamp on a dark background is good light, not a night shot): the photos you added whose tags and ease still hold the earlier judgement (<code>judging/fish-light-q308.json</code>). Each shows what would change, in words: struck through yours, in bold the re-judged value (light <b>g</b> good, <b>d</b> dim: the fish itself poorly lit, <b>n</b> night livery: a night colour pattern; the full codes in the tooltip). <b>One judgement per photo</b>, last: a photo judged twice (as a reference photo and as a candidate) whose two judgements disagreed was judged again once (<code>judging/fish-one-judgement.json</code>); where you added it with the earlier tags and ease, the new ones are proposed the same way. <b>Accept</b> writes the re-judged tags and ease into your draft (when they make one of your ★ covers a juvenile, it first asks whether to keep it as the cover anyway: yes keeps it, confirmed; no takes the tags and the cover is ignored until you confirm it on its Tree page); <b>Keep mine</b> keeps yours and the proposal goes; <b>Accept all</b> takes every one shown (one step). Undo steps back; Publish sends them. A proposal also goes when you change that photo's tags or ease elsewhere. The view leaves the switch once none is left.</p>`,
  coverprop: `<p>Your covers of a family or a genus (★ Cover on the Tree tab) where the default cover rule now picks another photo: the node's species with a reference photo most seen around the instance's centre by distinct observers, then your ★ cover of that species, else its easiest reference photo, never a juvenile, never a photo with a watermark while the node has an adult photo without one. Each shows yours and the rule's, with the species each shows and why the rule picks it. A cover of yours with a watermark says <b>Watermark</b>: its proposal (a photo without one) stays until you answer it, even if you kept that pair before. <b>Accept</b> makes the rule's photo your cover in your draft; <b>Keep mine</b> keeps yours, and that pair of photos is not proposed again (if the rule later picks another photo, it may come back; on a watermarked cover it is also the Tree page's <b>Keep</b>); <b>Accept all</b> takes every one shown (one step). Undo steps back; Publish sends them. A proposal also goes when you change that cover or the rule comes to agree. Nodes without a cover of yours get the rule anyway. The view leaves the switch once none is left.</p>`,
  fishmont: `<p>The look-alike pairs of families in force, one row each: the pairs the ${ORG.course} compares (its lines, from fish.json), less those you withdrew on the Tree, plus those you added there, marked <b>(added)</b> (your draft's, as on the Tree). A withdrawn pair's photos stay chosen and come back with it. The phase (Adult, Juvenile, All) keeps the two photos phase-matched: adult is every photo not of a juvenile. Rows you haven't touched show the automatic pick: the first photo of each family in its Tree page's order (most common species first, then the easiest, most reference-like). Click a photo on each side to pick yours (Manual); <b>Auto</b> drops your picks for that pair. <b>Shown / Hidden</b>: Hidden keeps a pair off the site until there are good examples. Publish sends them (curation.json fish mont).</p><p><b>Species pairs</b> (below, read only): the pairs between two species the data declares (tools/fish_lookalikes.json, read 2026-11-18), each with the species and their families, the stage that resembles, the sources that state the resemblance, what tells the two apart on a photo (our words, each with its sources; one with none shows <b>no source</b>), the players' confusion of the two (how often they were mixed up when offered together at their species units, from the answer log; it needs this page's GitHub token) and a strip of each species' photos in play, the stage that resembles first (click to enlarge). Adding or withdrawing a species pair is not done here yet.</p>`,
  units: `<p><b>Key</b> | <b>WoRMS</b> (at the top right): the same species in two classifications, each with one parent per node. <b>WoRMS</b>: the reference taxonomy (WoRMS, from fish.json), its classes, orders, suborders, families, subfamilies, genera and species as WoRMS names and ranks them, which are not always the key's (Labridae holds the wrasses and the parrotfishes; Pycnochromis five of the key's Chromis). A species is the same page in both views (its photos, its ★ cover, its tools); the switch keeps it. A WoRMS taxon's page is read-only for now: its cover is the default by the rule (its species with a reference photo most seen near the centre), and its children's cards show theirs; ★ Cover on a WoRMS taxon waits for your decision on how to store it. A count of tree problems in the bar (a missing parent) says fish.json's taxonomy needs a refresh.</p><p><b>Key</b>: the key's classification as a tree at the left (Allen et al. 2015, the key in force): its groups, the book's families, their genera and species, each with its rank in grey, its species and photos in play. ▸ unfolds a node (remembered in this browser); with the keyboard, ↑ ↓ move, → unfolds, ← folds or goes up, Enter opens. Every node opens a page of its own: a group, its families' cards; a family, a genus or a species, its photos in play. Above the bar, the path from the group (each step a link); in the bar, the select of the node's children (its genera, its species: the way down on a phone, where the tree is hidden) and the family select. The families: English name first, the scientific names below; <b>${ORG.short}</b> tags the families and genera in the ${ORG.course} (its ${ORG.short} name in the tooltip); <b>All / ${ORG.short}</b> shows every family or the ${ORG.course}'s only. <b>Tag…</b> beside it shows only what carries one tag, combined with All / ${ORG.short}, in both views: a <b>Circle</b>, the <b>Look-alikes</b> (every family in a pair the ${ORG.course} compares, or one pair), <b>Needs photos</b> (species under their target), <b>Needs work</b> (families not ready to validate), <b>Draft</b> (what changed since your last Publish); each option says how many species it shows, the tree, the family select, the cards and the drill-down follow it, and it is remembered in this browser. <b>Tag…</b> again shows everything. Each page's bar shows its cover in force and why: your ★, else the default (for a family or a genus, its species with a reference photo most seen near the centre, then your ★ cover of that species, else its easiest reference photo; for a species, its first photo: featured, then the easiest), with a link to Cover proposals when the rule picks another photo than yours. A family's page: one block per genus, one section per species, most common first, each with its observations in play against its target (${TREET.obs}, ${TREET.top} for the PDF's most sighted, ${TREET.wink} for a species met only on the surprise cards) and its photos in play: featured first (your order), then the game's order: the easiest, then the most reference-like, whoever took them (your own photos are not moved up). A surprise-card species shows ${TREET.wink} photos, its featured ones first, then the surprise card's own; <b>N more</b> shows the rest, still in play. <b>Feature</b> (up to ${TREEFEAT} per species), <b>★ Cover</b> (the cover of the page's node: the family's on its page, the genus's on the genus's, the species' on the species'; each genus and species heading shows its cover in force, ringed when it is yours, and its name opens its page; a photo shows which covers it is; the family's card and sheet, the genus's card, row and sheet cards, the species' first photo on the sheets; a juvenile only once you confirm it: on a juvenile photo it asks first; a pick on one you have not confirmed is ignored and flagged, its page offers <b>Juvenile: confirm as cover?</b> (also while a Light proposal would tag your cover juvenile), and it is counted in the bar of every page: <b>N ★ covers now juvenile</b> opens one; a photo with a watermark is never a default cover, but your ★ on one stays yours: its page asks <b>Watermark: keep as cover?</b>, <b>Keep</b> records your answer, <b>Choose another</b> opens its Cover proposal (a photo without one), and Home skips it either way), <b>Remove</b> (out for good, below), <b>Not this</b> (another species of the family, or no game species: yours only), <b>Crop</b> (with the rotation), <b>Tags</b> (its ease, phase and tag rows, as on a Candidates card; Count <i>Other species, confusable</i> or <i>Unclear</i> also takes the photo out of play, <i>Other species, no risk</i> keeps it in play): one click each, Undo steps back. <b>Remove</b> takes a photo out for good (the games, the candidates; imports skip it): one click, <b>Undo</b> in the toast just after, and the <b>Removed</b> list at the bottom of its species' page (and of its genus's, its family's, its group's) puts it back with <b>Put back</b>, a candidate again (a reference photo the game holds, in play again). A photo shown elsewhere (a report, a flag, Health) has these same tools. <b>✓ Validated</b> (on the family's page) once nothing is missing: every species at its target (your own observations are outside it: the target counts the other observers'), ${TREEEASY} easy photos (ease 4-5), every phase the ${ORG.course} names. <b>Other species, out of play</b> (under the species): the photos you added whose tags read other species one could take for the subject (count Other species, confusable; or other species not sorted yet, the code before the split): never in play (rule P3). <b>Keep in play</b> sets the count to Other species, no risk (in play); <b>Remove</b> takes the photo out for good. A species whose candidates come from another iNaturalist taxon (the Pacific form iNaturalist splits off) says so under its name, here and on its Candidates card; its ${ORG.short} name is kept. Each species heading counts its candidates still waiting; they are added in Candidates. Publish sends it all (curation.json fish).</p><p><b>Sheet</b> (above the photos, on a family, a genus or a species the app gives a sheet; not on a genus the app opens as its species or its family, a surprise-card family or a WoRMS taxon): every text of its sheet you may edit, as the content editor (Pierre, 2026-11-15, Q359), with the text players see. <b>${ORG.short}</b> marks the ${ORG.course}'s words: editable, the original kept; the sheet keeps their label. <b>✎</b> opens the text (a list one line per item; an empty box hides it), with an optional <b>Source</b> and <b>Link</b> shown with it on the sheet; when you fill an empty text with no source, Save asks once (<b>Save without source</b> then saves). <b>⊘</b> hides it, <b>↺</b> brings the original back (<b>Original</b> shows it beside yours). When the built text changed after your edit (<b>Base changed</b>), players keep yours and the box shows the three: when you edited, now, yours; <b>Keep mine</b>, <b>Take the new</b> or <b>Edit</b>. <b>In the base</b>: the build now says what you wrote; <b>Remove</b> drops your copy. An edit that cannot apply (its node gone, a text the page no longer has, the wrong kind) shows its text with <b>Remove</b>. <b>N sheet edits to check</b> in the bar of every Tree page opens the first. One click each, Undo steps back; Publish sends them (curation.json fish content) and counts them per rank.</p><p><b>Structure</b> (above the Sheet, on a family's page; not a surprise-card family): its <b>Circle</b> and its <b>Look-alikes</b>, as the content editor (Pierre, 2026-11-15, Q359). <b>1</b>, <b>2</b>, <b>3</b> (the subject's own words for each circle under its number, and in the rows and the Circle tag: the fish's are the ${ORG.course}, After the course and Beyond the course) or <b>None</b> (off the game: its species leave the game and the score) sets the circle in force; <b>↺</b> brings the built one back (<b>Original</b> says which). Each look-alike pair of the family: <b>Withdraw</b> takes it out (traps, duels, the exam's comparisons and the progress's look-alike weight), <b>↺</b> brings it back; <b>Add a look-alike…</b> picks the other family, then an optional <b>Source</b> and <b>Link</b> (left empty, Save asks once; <b>Save without source</b> then saves); its words are each sheet's Look-alike line, which shows at once. In the <b>Tag…</b> filter, <b>Any look-alike</b> offers <b>+ Pair</b> (both families chosen), one pair its state and the same tools; the pairs you withdrew or added say so, and <b>No circle</b> lists the families you took off the game. A built value changed since your edit (<b>Base changed</b>): yours stays in force; <b>Keep mine</b> or <b>Take the new</b>. One click each, Undo steps back. Publish asks once, saying it changes every player's path and progress: each player's progress is recalculated from their answers (Q363), and the leaderboard follows. Where the units are genera and the pairs join genera, the Structure box is on each genus's page (a genus the app opens as its family or its one species included), with no Circle, and <b>Tag…</b> › <b>Any look-alike</b> lists the genus pairs; there, each look-alike line on the Sheet (<b>Look-alike: …</b>) is the list of the sources that name the pair, one a line, its words then <b>|</b> and its link.</p><p><b>Names</b> (on a family's page, folded; where the subject has a name index, the fish: a name typed on a family question is read as the family it names): the names this family carries that another family carries too, and the kind words (razorfish, toby), each with the families it reaches. <b>Accepted</b> gives the name to the whole family, whatever part of it the name designates; <b>Often</b> the same, and the feedback names the family gently; <b>Off</b> takes it away from this family (it stays known, never a slip of another family). A click on the pressed one brings the built reading back. In the <b>Tag…</b> filter, <b>Shared names</b> shows the families with at least one such name. One click each, Undo steps back; Publish sends them (curation.json fish names).</p><p><b>Common names</b> (on a species' page, under the Sheet, for a species the build gives names): its 1 to 3 names in force, the ${ORG.short} name marked; the first is the main name every player but a player at ${ORG.short} sees first. <b>✎</b> opens one box per name (the main name may not be empty, a name may not be listed twice); <b>Save</b> replaces the species' list in the game; a name you take out is no longer accepted when typed. <b>↺</b> brings the built list back (<b>Original</b> shows it). One click each, Undo steps back; Publish sends them (curation.json fish cn).</p>`,
  ctree: `<p>The genera as a tree, in two classifications, each with one parent per node; a genus is the same node in both, and the switch at the top right keeps it. <b>Key</b>: the ${ORG.lecture} groups (1 to 11), each with its genera, numbered first, then the ★ genera with the group of their look-alikes, as the app shows them; <b>No ${ORG.short} group</b> holds Millepora, the bonus genera and the genera of the Coral Finder book (never its growth-form boxes: genera are never grouped by growth form). <b>WoRMS</b>: the family WoRMS gives each genus (data/names.json, refreshed by tools/taxonomy.py), which is not always the lecture's (Pachyseris, Plerogyra); a count of tree problems in the bar means a genus WoRMS has no record of. ▸ unfolds a node (remembered in this browser); with the keyboard, ↑ ↓ move, → unfolds, ← folds or goes up, Enter opens. A group or a family opens its genera's cards (each as on the genus list: cover, number or ★, photos on the site, what it needs, ✓ and the draft's dot); a genus, its cover and why, what it needs, and all its photo tools (the former Photos › Genera tab, folded into the Tree, 19 Nov 2026): its photos per view with ★ Cover, Feature, Remove, Not this and the rest (see the notes below), Validated, and, when there are any, <b>Removed</b> (<b>Put back</b> returns one, the photos an earlier Remove took off the site included; the ones that name no genus any more wait on the first page of the view). A group or a family lists those of its genera. No cover above the genera yet. <b>All / ${ORG.short}</b> shows every genus or the ${ORG.slate}'s only; <b>Tag…</b> beside it shows only the genera with one tag, in both views: ★ Starred, the <b>Look-alikes</b> (any, or one pair of Photos › Look-alikes), <b>Needs work</b>, <b>Candidates waiting</b>, <b>Draft</b> (changed since your last Publish); each option says how many genera it shows, and it is remembered in this browser.</p>`,
  mont: `<p>The classic look-alikes in force (pairs the ${ORG.lecture} or the Coral Finder text compare, less those you withdrew on the Tree, plus those you added there, marked <b>(added)</b>; a withdrawn pair's photos stay chosen and come back with it), one side-by-side pair each on the site's Look-alikes page. Pick the view, then click a photo on each side. Rows you haven't touched show the automatic pick (same view, same growth form, ${ORG.short} then your photos first). <b>All</b> mixes the zoom levels, to pair two nearby zooms. <b>Auto / Manual</b> says whether the pair shows the automatic pick or yours (clicking a view or a photo makes it Manual; Auto drops your picks for that pair). <b>Shown / Hidden</b>: Hidden keeps a pair off the site until there are good examples.</p>`,
  cand: `<p>Every new candidate, one at a time, genera taking turns, the genus × view with the fewest game colonies far more often. The genera of the games (the ${ORG.slate}, Millepora, the bonus genera) come first: the other genera of the Coral Finder book (Key-only: in the Coral ID Key only) only once a source has no game candidate left, and only for Colony and Close-up (no corallite photos). Set quality and growth form, then add it to a view (keys 1 2 3), Reject (←), Skip (→) or Not this. Rejected photos stay candidates on their genus page. × excludes for good. Undo steps back.</p><p><b>Full cells</b>: a genus x view with ${CELL_MAX} colonies in the games is full (${CAP.sheet} for a Key-only genus, as many as its sheet and the Coral ID Key show). Its candidates wait outside the queue (the count under the sources; Show them brings them in) and come back when it drops below its cap. Your own photos are outside every cap: the cap counts the other observers' colonies, a full cell never holds yours back, the auto-sort adds your sure ones whatever the cap, and when they come up is weighed on your own colonies of their cell. Adding another observer's photo to a full view asks which colony it replaces: that colony's photos of the view stay on the genus sheet and leave the games (sheet only); or Add anyway.</p><p><b>Auto</b>: at each load, what the candidate pass is sure of is done for you in the draft (Publish sends it): the best photo of its observation in its view, and another zoom or angle of it, Good, Fair or Poor, is added with its view, quality, growth form and crop (up to the cap; Poor photos last, the players' answers rate how hard they are); near-duplicates and several corals are rejected, unusable ones excluded. A Poor photo it had rejected before Poor photos entered comes back the same way, unless you touched it. Photos it added carry an "auto" tag; the <b>Auto</b> chip after the toggles opens its line ("under" on the chip when a field is under its threshold); Details lists every auto decision with Undo (the photo comes back here for good). About 1 in 20 sure photos also comes up as a <b>Check</b>, blind: your answer is compared with the agent's (shown after). A sure add drawn as a Check is in play already, with its view only (its quality, growth form and crop are yours to give on the card); a sure reject waits for your answer, out of play either way. Removing an auto-added photo on its genus page counts as rejecting it. Agreement per field (keep, view, quality, growth form) over the last ${AUTO.win} checks and corrections, in the order you made them: a field under its threshold (keep ${Math.round(100 * AUTO.min.keep)}%, view ${Math.round(100 * AUTO.min.view)}%, quality ${Math.round(100 * AUTO.min.quality)}%, form ${Math.round(100 * AUTO.min.form)}%, after ${AUTO.n0}) is flagged, and still applied: nothing waits for your checks. Details shows the disagreements with the agent's note and the photo metrics. Once every ${AUTO.retest} photos, a <b>Retest</b>: a photo you rated, blind, to measure your own consistency (your first rating stays).</p>`,
  health: `<p>How the app is working for players, from the answers already logged (most players never send feedback). Anonymous ids only, counts, no names. Every account counts, yours too.</p>
    <p><b>Photos everyone misses.</b> Counted on players, not answers (one player missing the same photo again and again is not everyone): photos answered by ${HEALTH.PL_MIN} players or more, ${HEALTH.PL_MISS} or more of whom, and a majority, miss it (under ${Math.round(HEALTH.PL_LOW * 100)}% of their own answers on it right), and either shown in ${HEALTH.PH_MIN} answers or more with under ${Math.round(HEALTH.PH_LOW * 100)}% right or clearly harder than the other photos of their genus (<b>harder than its genus</b>: a difficulty at least ${HEALTH.PH_FAR} above the median of their genus's rated photos on the photo Elo scale, with ${HEALTH.PH_MIN}+ rated answers). They may be mislabelled, show another coral, or be bad photos: click to enlarge, the genus name opens its page. Right % and answers count every answer that showed the photo; then the players who miss it out of those who answered it; then how many starting players recognise it (hover it for the raw difficulty and its gap to the genus median).</p>
    <p><b>Genera that don't take off.</b> Per slate genus, from the answers where it was shown: players who met it, the median of their right rates on it, and Stuck = players with ${HEALTH.G_MIN}+ answers on it still under ${Math.round(HEALTH.G_LOW * 100)}% over their last ${HEALTH.G_MIN} (out of the players with ${HEALTH.G_MIN}+ answers). Most stuck first.</p>`,
  statsstop: `<p>Where players stop and the genus sheets they open, from the answers already logged and the visits' summaries. Anonymous ids only, counts, no names. Every account counts, yours too.</p>
    <p><b>Where players stop.</b> A session = one player's answers less than ${HEALTH.GAP} minutes apart; a session whose last answer is more recent is still going and not counted as ended. Answers per session and sessions per player. How sessions ended: the misses in a row on their last answers, for short sessions (${HEALTH.EARLY} answers or fewer) against longer ones: more short sessions ending on misses than long ones = players quitting in frustration. Last shown: the genus and game of the last question of the short sessions.</p>
    <p><b>Genus sheets opened</b> (sheet v30). From the summary each visit sends (the pages opened and for how long, under the player's anonymous id, never a name; Players and Journey join it to the answers): per experience band (answers so far when the visit was made), the players and the visits, and the share that opened at least one genus sheet. A player who changed band counts in each. Not known = a summary without the answers so far.</p>`,
  statscards: `<p>What players had been shown before the answers that followed: the first-meeting cards and the comparisons opened, logged by the app since sheet v250 (the sheet's Cards tab, newest 10,000 rows), joined by device to the answers. A device is an anonymous id, never a name; nothing on the page names a player or a device. It follows the subject switch: the subject's own cards and comparisons, in its own units ({units}). A description of what followed, never of what a card or a comparison caused: the players who open a comparison are not the others, and answers get better with time anyway.</p>
    <p><b>First answers on a unit.</b> Each player's first answer on a unit, kept when it was given on a device whose log was already running (its first Cards row is the start of its window), by whether that device had been shown the unit's card before the answer. Right is the share right; Expected the app's own chance for those answers; Right − expected the gap in points. A card not logged (the app logs at most 30 a visit, a phone offline, a device on an older version) reads as no card, so the second row holds more than units met without one. The card is shown to everyone who meets a unit, so the two rows are different players more than different treatments. 30 first answers in each row are needed before the page stops saying it is not enough data. Below, per unit, the first answers after its card.</p>
    <p><b>After a comparison.</b> On each device that opened a comparison of two units, the questions that offered the two together and showed one of them, before and after its first opening: how often the shown unit was mixed up with the other (a wrong answer naming it). The mix-up that led to the opening (the last question of the pair before it, wrong, less than 2 minutes earlier) is left out of before, because the page offers the comparison after a wrong answer. Only a device with questions on both sides counts. 5 devices and 50 questions on each side are needed before the page stops saying it is not enough data. Per pair, the mix-ups over the questions before and after.</p>
    <p><b>What is left out.</b> The players and devices you left out of the statistics (Players › List), as the Analyses report does, and a device's cards whose every answer is theirs. The page reads the newest 10,000 rows of the log: once the log is longer, a device whose first row read is within a week of the oldest row read may have begun earlier (its first card or first opening is not read), so it is left out of both tables, and the page says how many.</p>`,
  fcand: `<p>Every fish candidate you have not decided, one at a time, the thinnest species first (observations in play against its target: ${TREET.obs}, ${TREET.top} for the cheatsheet's species, ${TREET.wink} for a species met only on the surprise cards), its photos together: the pass's best photo of each observation, other angles, near-duplicates, the easiest first, then reference photos, whoever took them. <b>+ Add</b> (key 1; dashed when the pass would add it) puts it in play for its species with the pass's tags, ease, phase and crop; <b>✕ Reject</b> (←: reviewed and not wanted, it stays a candidate), <b>Skip</b> (→), <b>×</b> Remove: out for good, Undo in its toast, the Tree's Removed list puts it back. Undo steps back; Publish sends it all.</p><p><b>At target</b>: a species with its target in play stops taking candidates (another photo of an observation already in play still comes); the chip shows them. <b>Set aside</b>: the pass is sure they go (near-duplicate, subject not obvious, out of the water or a screen) but the auto-sort has not set them aside (a Check, or not run on them yet). <b>In play</b>: the species' photos in play, most of them the auto-sort's proposals; tap one to enlarge it, <b>Out of play</b> takes it off (counted as a correction of the auto-sort).</p><p><b>Checks</b>: about 1 in 20 sure photos the fish auto-sort did not write into your draft, for you to answer blind (no judgment, no suggestion); the toast then gives its answer. A sure add drawn as a Check is in the game all the same (the game plays the sure candidates by itself). The <b>Auto</b> chip opens its line. Its agreement on keep over your last ${AUTO.win} checks and corrections is flagged under ${Math.round(100 * AUTO.min.keep)}% (after ${AUTO.n0}), never switched off. Details: the disagreements and every fish auto decision, each with Undo.</p><p><b>Rows</b>: Ease (5 easy … 1 hard), Phase for the entries whose phases differ, and behind <b>Tags</b> the rubric's tags (view, whole, light, colour loss, clarity, size, count: <i>One fish</i>, <i>Same species</i> (several of it), <i>Other species in view</i> (several species on one photo), <i>Unclear</i> (which fish is asked about?); hover a button for its meaning) and the Juvenile and Camouflage flags. Dashed = the pass's value; a click makes it yours (an Undo of the auto decision then leaves it). <b>Crop</b>: as for the corals, with ⟲ ⟳ to turn the photo. <b>Not this</b>: the experts got the species wrong: send it to another species of its entry or any game species (it waits there as a candidate, marked "from"), or No game species; a moved photo can go back. <b>New</b> on the phase tag: a phase none of the species' photos in play shows; those come first in their species.</p>`
};
// The pages that show a difficulty or Elo reading: their "?" ends with the method (REC_HELP).
// The Candidates' help for a subject whose swiper differs from the fish's (core.js SUBJECTS admin): its own target, no
// auto-sort (no Checks, no Auto line), its rubric's rows (tagRows). '' for the fish.
const candHelpOf = S =>
  S.admin.target > 0 || !S.admin.autosort
    ? `<p><b>${esc(S.name)}</b>: ${S.admin.target > 0 ? `the target is ${S.admin.target} photos in play for each species and each genus-level list (a genus's own photos, "<i>Genus</i> sp."), the game's cap; ` : ''}${S.admin.autosort ? '' : 'no auto-sort, so no Checks and no Auto line: the sure photos the judging pass keeps enter the game by themselves, up to the cap; '}${
        S.admin.tags
          ? `the Tags rows are its rubric's (${tagRows(S)[0][2]
              .map(x => esc(x[1]))
              .join(', ')}; ${tagFlags(S)
              .map(x => esc(x[1]))
              .join(', ')}). `
          : ''
      }The rest as below.</p>`
    : '';
const REC_PAGES = new Set([
  'journey',
  'users',
  'stats',
  'statslog',
  'statsph',
  'ownstatsph',
  'diff',
  'health',
  'statsneeds',
  'cov',
  'cand'
]);
// The Cards help for a subject: its units in its own words ("genera", "families and genera"), as the page's headings say them.
const cardsHelpOf = S => HELP.statscards.replace('{units}', ((S.analyses && S.analyses.many) || S.many).toLowerCase());
// Photo stats › Overview's first paragraph, one text for every subject in its words (subjWords). The three clauses that
// still differ follow where the page reads its answers from, by the help of the page's cards (pstats: the sheet's photo
// ratings; fishpstats: the answer log), until the ratings come from one place.
const PSTATS_FROM = {
  pstats: {
    src: "the sheet's photo ratings",
    play: `field and ${ORG.lecture} photos of the game genera: the ${ORG.slate}, Millepora, the bonus genera; no several-corals, removed or sheet-only photo`,
    count: 'or lecture photos, as a question shows the views of one'
  },
  fishpstats: {
    src: "the answers alone (the photos' difficulty is on Photo stats › Difficulty)",
    play: 'your adds, the sure candidates and the reference photos that enter by themselves',
    count: 'counted per species as on Coverage'
  }
};
const pstatsHeadOf = (S, m) => {
  const W = subjWords(S),
    F = PSTATS_FROM[m];
  return `<p>General numbers on every ${esc(S.what.toLowerCase())} photo, from the ${esc(S.what.toLowerCase())} data and your draft (unpublished changes included) and ${F.src}. <b>In play</b> = the photos the games can draw now, as Coverage › Games counts them (${F.play}). <b>${esc(W.obs)}</b> = distinct iNaturalist observations (${F.count}). <b>${esc(capWord(W.many))} in play</b> = ${esc(W.many)} with at least one photo in play (out of all of them when some have none).</p>`;
};
function toggleHelp() {
  let h = $('admhelp');
  if (h) {
    h.remove();
    return;
  }
  // A subject's own swiper (admin-fish.js) has its own help.
  const m =
    cur === 'photos/candidates' && ASUBJ.admin.cur
      ? 'fcand'
      : lookAll()
        ? 'statsneeds'
        : {
            'players/list': 'users',
            'players/groups': 'groups',
            'photos/stats/difficulty': ASUBJ.stats ? 'ownstatsph' : 'statsph',
            'photos/stats/overview': ASUBJ.sheets ? 'fishpstats' : 'pstats',
            'photos/stats/taxa': 'taxa',
            'analyses/difficulty/pairs': 'statsconf',
            'analyses/difficulty/heatmap': ASUBJ.sheets ? 'fishheat' : 'statsheat',
            'analyses/learning/answer-log': 'statslog',
            'analyses/learning/stops': 'statsstop',
            'analyses/learning/cards': 'statscards',
            'photos/review/by-difficulty': reviewBuild(ASUBJ).diff.help
          }[cur] || modeKey();
  h = document.createElement('div');
  h.id = 'admhelp';
  h.className = 'adm-help';
  h.setAttribute('role', 'dialog');
  h.setAttribute('aria-label', 'Help');
  // Two tabs: this page's help, and "Start here" (shown first until this browser has opened it once).
  let tab = store.get('reefid-admin-started', false) ? 'page' : 'start';
  const draw = () => {
    if (tab === 'start') store.set('reefid-admin-started', true);
    h.innerHTML = `<button type="button" class="adm-link" aria-label="Close help">×</button><span class="adm-qseg adm-htabs" role="group"><button type="button" data-ht="page" aria-pressed="${tab === 'page'}">This page</button><button type="button" data-ht="start" aria-pressed="${tab === 'start'}">Start here</button></span>${tab === 'start' ? HELP.start : (m === 'fcand' ? candHelpOf(ASUBJ) : '') + (PSTATS_FROM[m] ? pstatsHeadOf(ASUBJ, m) : '') + (m === 'statscards' ? cardsHelpOf(ASUBJ) : HELP[m] || '') + (m === 'ctree' ? HELP.genus : '') + (REC_PAGES.has(m) ? REC_HELP : '')}`;
    h.querySelector('.adm-link').onclick = () => h.remove();
    h.querySelectorAll('[data-ht]').forEach(
      b =>
        (b.onclick = () => {
          tab = b.dataset.ht;
          draw();
        })
    );
  };
  draw();
  $('tools').append(h);
  h.style.setProperty('--help-top', Math.round(h.getBoundingClientRect().top) + 'px'); // the room left under it (admin.css)
}

/* ---------- Growth form ---------- */
// One row per IMR growth form, then "Form not visible" and the photos still to classify (by old Coral Finder letter). Click a letter on a photo (one form per photo; ∅ = form not visible), drag it to another row,
// or hover it and press the key (b e t u m s f, x or 0 for not visible, p for polyps). The tile stays put until a filter changes.
// Agreement of the automatic growth form with the admin's own (forms checked by hand show whether the automatic
// detection is good, and help improve it). Nothing new is recorded: the admin's form (the draft's curation gf)
// against the dashed guess (forms.json gf, or the judging agent's candidate pass for a candidate), form letters only (✿
// apart), over the photos the Show, View and genus filters leave (FSCOPE, set by the growth-form axis of REVIEW_BUILD). A click that keeps the
// dashed form counts as agreement, one that picks another as disagreement. "Unsure" = guesses to double-check (gunsure)
// still on the guess. Only the forms the admin set himself count (REE-306): the ones the auto-sort wrote with the pass's own
// form (autoWroteForm, autosort.js: the log of curation.json "auto") would compare the pass with itself; the line gives their
// number apart and says when the forms left are too few to read (formAgreement).
let FSCOPE = [],
  FAG_OPEN = false;
function formAgree(L) {
  const M = {};
  let set = 0,
    auto = 0,
    both = 0,
    ok = 0,
    un = 0;
  const I = aIdx();
  L.forEach(p => {
    const v = mineF(p.f),
      m = fL(v),
      g = fL(AUTOF[p.f]);
    if (m && autoWroteForm(I[p.f], v)) auto++;
    else if (m) {
      set++;
      if (g) {
        both++;
        if (g === m) ok++;
        M[g] = M[g] || {};
        M[g][m] = (M[g][m] || 0) + 1;
      }
    } else if (g && FUNSURE.has(p.f)) un++;
  });
  return {set, auto, both, ok, un, M, ag: formAgreement(ok, both)};
}
// The line, and a guess × yours table behind it (rows = the guess, columns = your form; the diagonal agrees).
function agreeHTML() {
  const A = formAgree(FSCOPE),
    F = [...FORM_ORDER, 'x'],
    G = F.filter(g => A.M[g]),
    Y = F.filter(m => G.some(g => A.M[g][m]));
  const pairs = G.flatMap(g => Y.filter(m => A.M[g][m]).map(m => [g, m, A.M[g][m]])).sort((a, b) => b[2] - a[2]);
  const tip = pairs.map(([g, m, n]) => `${FABBR[g]} → ${FABBR[m]} ${n}`).join(', ');
  // The count of the forms the auto-sort wrote sits in the line, so a reader sees what is left out; the interval says how far
  // the agreement can be trusted, and "too few to read" when it still holds the level the auto-sort holds forms to.
  const ag = A.ag,
    ival = ag.lo == null ? '' : `95%: ${Math.round(100 * ag.lo)}–${Math.round(100 * ag.hi)}%, `,
    bar = Math.round(100 * AUTO.min.form),
    few =
      ag.state === 'few' || ag.state === 'none'
        ? ' · <b>too few to read</b>'
        : ` · <b>clearly ${ag.state === 'low' ? 'under' : 'at or over'} ${bar}%</b>`;
  const head = `<span class="adm-fag-line" title="${esc(tip ? 'Guess → yours: ' + tip : 'No photo with both yet')}">Your own forms: <b>${A.set}</b> set by hand${A.auto ? ` (${A.auto} written by the auto-sort, not counted)` : ''} · agreement with the automatic guess: <b>${pct(A.ok, A.both)}</b> (${ival}of ${A.both} where both exist)${few} · unsure guesses: <b>${A.un}</b></span>`;
  const th = c => `<th title="${esc(fName(c))}">${FABBR[c]}</th>`;
  const tbl = G.length
    ? `<div class="adm-tscroll"><table class="adm-tbl adm-fag-t"><thead><tr><th>Guess ↓ · yours →</th>${Y.map(th).join('')}<th>Agree</th></tr></thead><tbody>${G.map(
        g => {
          const R = A.M[g],
            n = Object.values(R).reduce((a, b) => a + b, 0);
          return `<tr><th title="${esc(fName(g))}">${FABBR[g]}</th>${Y.map(m => `<td class="${!R[m] ? '' : m === g ? 'ok' : 'ko'}">${R[m] || ''}</td>`).join('')}<td class="n">${pct(R[g] || 0, n)} <small>of ${n}</small></td></tr>`;
        }
      ).join('')}</tbody></table></div>`
    : '<p class="note">No photo with both a guess and your form yet.</p>';
  return {head, tbl, A};
}
function agreeFill(d) {
  const {head, tbl, A} = agreeHTML();
  d.innerHTML = `<summary>${head}</summary>${tbl}`;
  Object.assign(d.dataset, {set: A.set, auto: A.auto, both: A.both, ok: A.ok, un: A.un, read: A.ag.state});
}
// Guesses first: in each row the photos still on a guess, the unsure ones first; the photos you set last.
const fRank = f => (fSet(f) ? 2 : fL(AUTOF[f]) && FUNSURE.has(f) ? 0 : 1);
// 📌 (Growth form view): only on photos the Coral ID Key tiles can show (colony or close-up view, one coral), so a pin
// always counts; the number is its place on the tile.
const pinOK = p => (p.view === 'wide' || p.view === 'medium') && !p.multi;
const pinBtn = f => {
  const c = fOf(f);
  if (!c || c === 'x') return '';
  const k = tileOf(c).indexOf(f);
  return `<button type="button" class="adm-pin" data-pin="${c}" aria-pressed="${k >= 0}" title="${k >= 0 ? `Tile photo ${k + 1} of ${fName(c)} on the Coral ID Key start: click to unpin` : `Make it a lead photo of the ${fName(c)} tile on the Coral ID Key start`}">📌${k >= 0 ? k + 1 : ''}</button>`;
};
// After a form or polyps click the pin follows the photo's current form (the form change already unpinned it if needed).
const pinRefresh = t => {
  const w = t.querySelector('.adm-pinw');
  if (w) w.innerHTML = pinBtn(t.dataset.f);
};
// Redrawing a tile's form buttons drops the focus a clicked button had: the tile keeps it, so its keys still work.
const keepFocus = (t, draw) => {
  const had = t.contains(document.activeElement);
  draw();
  if (had && !t.contains(document.activeElement)) t.focus({preventScroll: true});
};
function formTile(t, v) {
  setF(t.dataset.f, v);
  const p = {f: t.dataset.f};
  keepFocus(t, () => (t.querySelector('.adm-fseg').outerHTML = fSeg(p, !!t.closest('.adm-blind'))));
  pinRefresh(t);
  if (cur === 'photos/review/growth-form') t.classList.add('rated');
  bindF(t);
  agreeRefresh();
  status();
}
const agreeRefresh = () => {
  const d = cur === 'photos/review/growth-form' && $('fagree');
  if (d) agreeFill(d);
};
// One form per photo: a click picks that form and replaces the previous one; when in doubt, the main form.
const toggleF = (f, c) => c;
function polTile(t) {
  const blind = !!t.closest('.adm-blind');
  setP(t.dataset.f, !(blind ? fP(mineF(t.dataset.f)) === true : pOf(t.dataset.f)));
  keepFocus(t, () => (t.querySelector('.adm-fseg').outerHTML = fSeg({f: t.dataset.f}, blind)));
  pinRefresh(t);
  bindF(t);
  status();
}
function bindF(scope) {
  scope.querySelectorAll('.adm-fseg [data-fm]').forEach(
    b =>
      (b.onclick = e => {
        e.stopPropagation();
        const t = b.closest('[data-f]');
        formTile(t, toggleF(t.dataset.f, b.dataset.fm));
      })
  );
  scope.querySelectorAll('.adm-fseg [data-pol]').forEach(
    b =>
      (b.onclick = e => {
        e.stopPropagation();
        polTile(b.closest('[data-f]'));
      })
  );
}
// review build: begin
// Photos › Photo review, one frame for every subject (docs/reviews/2026-11-19-admin-one-engine.md §5 step 6, Dup-4 and Dup-5;
// docs/spec/admin-photos.md). renderReview(S, id) draws a page that rates photos in bands, an axis of the subject's builder
// (Quality and Growth form, Ease and Phase & framing): the loading gate, the sticky bar, the bands with their tiles, the photo's
// zoom and ×, the drag to another band and the keys. renderDiff(S) draws By difficulty: the Hardest | Easiest switch, the
// minimum of answers, the tiles, "No answers yet". What differs between subjects is a builder in REVIEW_BUILD, picked by the
// data shape the subject declares (SUBJECTS flat: treeShape, as TREE_BUILD, CAND_BUILD and reg(S) are): `flat` (the corals:
// every photo of every genus rated Quality 1-3 and Growth form, the Coral Finder's old letters) and `tree` (the tree subjects:
// the photos in play of a family, rated Ease 1-5 and Phase & framing from the judging rubric). A builder's members, the same
// in both:
//   axes        the review views it has, by the last segment of their address (GROUPS' option axis): hasPage gives a subject the
//               views of its shape and no other
//   ready()     its data are read; load(): a promise of them (the page draws again when it comes)
//   page(S, id) one render's page P of the axis id: {msg} (a note instead of the page) or {cls: {band, grid} (the classes the
//               bands and their grids take), top (before the bar), bar, note (after it), empty (when no band has a photo),
//               bands: [{title, note, tool, drop, items}] (the h3's title, the words after the count, a button after it, the
//               value a photo dropped on it takes, its photos), tile(row): {cls, attrs, photo, tools, cap, acts, actsCls},
//               zoom(row), exclude(row) (when the tile has a ×), bind(scope) (the bar's and the tiles' controls), keys(tile, key)
//               and drop(tile, value) (when the axis has them)}
//   diff        By difficulty: {help (its help page), gate(S, again): null when its data are in, else {msg} or {} (it asked for
//               them, and calls again when they come), page(S, again): {cls, grid, rows (in order), max, tile(row), bind(scope)}}
// Never a test on which subject: a builder knows only its data shape. The growth-form axis is the corals' named hook (rule C4:
// a growth form is tagged and taught, never a grouping of genera): its agreement block, pins, Validate and To classify rows
// are the flat builder's; the quality scale (Good, Fair, Poor) and the ease scale (1-5) stay two scales (study §6 c).
const REVIEW_BUILD = {
    flat: (() => {
      // The two pages' filters, one each (browser keys reefid-admin-qfilter and reefid-admin-ffilter, as before).
      const QF = Object.assign({view: 'all', genus: '', todo: false}, store.get('reefid-admin-qfilter', {})),
        FF = Object.assign({view: 'all', genus: '', todo: false, pol: false, gfirst: false}, store.get('reefid-admin-ffilter', {})),
        vl = v => (v === 'cand' ? 'Candidate' : VIEWS.find(x => x[0] === v)[1]),
        // The photos the View and genus filters leave, over every photo of every genus (approved, hidden, given to another genus
        // and candidates).
        within = f => allPhotos().filter(p => shown(p) && (f.view === 'all' || p.view === f.view) && (!f.genus || p.genus === f.genus)),
        bar = (f, ks, extra = '') => `${FB.origins()}
    <div class="adm-filter"><span class="label">View</span>${FB.views({key: ks.view, cur: f.view, items: FB.viewItems()})}
      ${FB.unit({id: ks.unit, cur: f.genus, names: Object.keys(DATA.gen)})}
      ${extra}</div>`,
        photo = p => `<img ${crSrc(p, 1)} alt="" loading="lazy" draggable="false">`,
        // The genus, the view, the source and whether it is hidden: the caption's start on both pages.
        capOf = p =>
          `<a class="adm-gen" href="${esc(genusHref(p.genus))}" title="Open the genus">${uname(p.genus)}</a><span class="adm-src view">${vl(p.view)}</span>${srcTag(p)}${p.hid ? '<span class="adm-src multi">hidden</span>' : ''}`,
        tileOf = (p, attrs, cap, acts) => ({
          cls: ` adm-qt${p.hid ? ' is-hidden' : ''}`,
          attrs: ` data-f="${esc(p.f)}" data-g="${esc(p.genus)}"${attrs} data-drag tabindex="0"`,
          photo: photo(p),
          tools: GRIP,
          cap,
          acts: acts + RMBTN,
          actsCls: ''
        }),
        common = {cls: {band: ' adm-qrow', grid: ' adm-qgrid'}, zoom: p => zoom(p.genus, p.f), exclude: p => ACT.remove(p.genus, p.f)};
      // Quality: Good, Fair, Poor (QUAL), one band each, keys 1 2 3.
      const quality = () => {
        const all = within(QF).filter(p => !QF.todo || !qSet(p.f));
        return {
          ...common,
          bar: bar(QF, {view: 'qv', unit: 'qgen'}, FB.check('qtodo', QF.todo, 'Not checked yet')),
          bands: QUAL.map(([q, t]) => ({
            title: `<span class="adm-q q${q}">${t}</span>`,
            note: q === 3 ? ' · for covers and featured photos' : q === 1 ? ' · for a realistic mode' : '',
            drop: q,
            items: all.filter(p => qOf(p.f) === q)
          })),
          tile: p =>
            tileOf(
              p,
              ` data-q="${qOf(p.f)}"`,
              `${capOf(p)}${p.multi ? '<span class="adm-src multi" title="Several corals in frame">several</span>' : ''}${qTag(p)}`,
              qSeg(p)
            ),
          bind() {
            bindBar($v, {redraw: render, f: QF, k: 'reefid-admin-qfilter', view: 'qv', unit: 'qgen', checks: {qtodo: 'todo'}});
            bindQ();
          },
          // Select a photo (click it or Tab to it) and press 1, 2 or 3.
          keys(t, k) {
            const q = {'1': 1, '2': 2, '3': 3}[k];
            if (q) rateTile(t, q);
            return !!q;
          },
          drop: (t, q) => rateTile(t, Number(q))
        };
      };
      // Growth form: one row per IMR growth form, then "Form not visible" and the photos still to classify (by old Coral Finder
      // letter). A letter on a photo (one form per photo; ∅ = form not visible), dragged to another row, or hovered and typed
      // (b e t u m s f, x or 0 for not visible, p for polyps). The tile stays put until a filter changes.
      const form = () => {
        FSCOPE = within(FF);
        const all = FSCOPE.filter(p => (!FF.todo || !fSet(p.f)) && (!FF.pol || pOf(p.f)));
        // Still to classify: grouped by the old Coral Finder letter, as a hint.
        const rows = [
          ...[...FORM_ORDER].map(c => [c, fName(c), p => fOf(p.f) === c]),
          ['x', 'Form not visible', p => fOf(p.f) === 'x'],
          ...[...'BMSPFLC', ''].map(c => [
            '',
            `To classify${c ? ` · was Coral Finder book ${cfName(c)}` : ''}`,
            p => !fOf(p.f) && (LEGACY[p.f] || '') === c
          ])
        ];
        return {
          ...common,
          top: `<details class="adm-fagree" id="fagree"${FAG_OPEN ? ' open' : ''}></details>`,
          bar: bar(
            FF,
            {view: 'fv', unit: 'fgen'},
            `${FB.check('ftodo', FF.todo, 'Not checked yet')}${FB.check('fpol', FF.pol, '✿ Polyps out')}${FB.check('fgfirst', FF.gfirst, 'Guesses first')}`
          ),
          bands: rows
            .map(([id, t, test]) => {
              const L = all.filter(test);
              if (FF.gfirst) L.sort((a, b) => fRank(a.f) - fRank(b.f));
              if (!L.length && id === '') return null;
              const todo = id ? L.filter(p => !fSet(p.f)).length : 0;
              return {
                title: `${id ? `<b class="adm-fl">${FABBR[id]}</b> ` : ''}${esc(t)}`,
                note: id === 'x' ? ' · never used on the growth-form tiles' : '',
                tool: todo ? ` <button type="button" class="adm-fok" data-fok="${id}" title="Validate">✓ Validate ${todo}</button>` : '',
                drop: id || undefined,
                items: L
              };
            })
            .filter(Boolean),
          tile: p => tileOf(p, '', capOf(p), `${fSeg(p)}${pinOK(p) ? `<span class="adm-pinw">${pinBtn(p.f)}</span>` : ''}`),
          bind() {
            const fag = $('fagree');
            agreeFill(fag);
            fag.ontoggle = () => (FAG_OPEN = fag.open);
            bindBar($v, {
              redraw: render,
              f: FF,
              k: 'reefid-admin-ffilter',
              view: 'fv',
              unit: 'fgen',
              checks: {ftodo: 'todo', fpol: 'pol', fgfirst: 'gfirst'}
            });
            $v.querySelectorAll('.adm-pinw').forEach(
              w =>
                (w.onclick = e => {
                  const b = e.target.closest('[data-pin]');
                  if (!b) return;
                  e.stopPropagation();
                  togglePin(b.closest('[data-f]').dataset.f, b.dataset.pin);
                  render();
                })
            );
            // Validate a whole row: every first guess still shown in it (with the filters on) becomes the admin's own choice, in one undo step.
            $v.querySelectorAll('[data-fok]').forEach(
              b =>
                (b.onclick = () => {
                  const c = b.dataset.fok,
                    todo = all.filter(p => fOf(p.f) === c && !fSet(p.f));
                  if (!confirm(`Validate ${todo.length} growth form${todo.length === 1 ? '' : 's'} as ${FABBR[c] || c}?`)) return;
                  DRAFT.gf = {...(DRAFT.gf || {})};
                  todo.forEach(p => {
                    const m = fP(mineF(p.f)),
                      pol = m === null ? fP(AUTOF[p.f]) === true : m;
                    DRAFT.gf[p.f] = c + (m === false ? 'n' : pol ? 'p' : '');
                  });
                  saveDraft();
                  render();
                })
            );
            bindF($v);
          },
          keys(t, key) {
            const k = key.toUpperCase();
            if (k === 'P') {
              polTile(t);
              return true;
            }
            const c = k === '0' || k === 'X' ? 'x' : FORM_ORDER.includes(k) ? k : null;
            if (c) formTile(t, toggleF(t.dataset.f, c));
            return !!c;
          },
          // Onto another row: it gets that form (not onto the To classify rows: they carry no drop value).
          drop: (t, c) => formTile(t, c)
        };
      };
      return {
        axes: ['quality', 'growth-form'],
        ready: () => true,
        load: () => Promise.resolve(),
        page: (S, id) => (id === 'quality' ? quality() : form()),
        diff: {
          help: 'diff',
          // The sheet's photo ratings (?stats=1, the replayed subject's: loadStats) and the answers behind them.
          gate(S, again) {
            if (STATS && ANS) return null;
            loadStats().then(again);
            return {};
          },
          page() {
            const R = photoStats(),
              rows = allPhotos()
                .filter(p => R[p.f] && nAns(R[p.f]) >= SF.min)
                .sort((a, b) => (DIFF_ORDER === 'hard' ? -1 : 1) * (R[a.f][0] - R[b.f][0]));
            return {
              cls: '',
              grid: '',
              rows,
              max: Infinity,
              tile: p => {
                const [d, n, r] = R[p.f];
                return `<figure class="adm-tile adm-qt" data-f="${esc(p.f)}" data-g="${esc(p.genus)}" data-q="${qOf(p.f)}" tabindex="0">
    <button type="button" class="adm-ph" data-act="zoom" aria-label="Enlarge">${photo(p)}</button>
    <figcaption><a class="adm-gen" href="${esc(genusHref(p.genus))}">${uname(p.genus)}</a><span class="adm-src view">${vl(p.view)}</span>${qTag(p)}<span class="adm-src" title="Answers that rated it · right (weighed by experience)">${nAns(R[p.f])} · ${pct(r, n)} right</span><span class="adm-hnum">recognised by ${recBadge(d, {short: 1, raw: 'photo difficulty'})}</span>${genusPrior(p.genus)}</figcaption>
    <div class="adm-acts">${qSeg(p)}</div></figure>`;
              },
              bind(scope) {
                scope.querySelectorAll('[data-act="zoom"]').forEach(
                  b =>
                    (b.onclick = () => {
                      const t = b.closest('[data-f]');
                      zoom(t.dataset.g, t.dataset.f);
                    })
                );
                bindQ();
              }
            };
          }
        }
      };
    })(),
    // The tree subjects (fish, sea slugs): one family's photos in play (the family select, remembered; the origin chips), each in
    // a band by its value now (the admin's, else the pass's, dashed). One click sets the admin's value (autosort.js treePhotoSet,
    // treeTag: through treeOwn, one Undo step): ease 5-1; the phase words (no phase, subadult, intermediate, terminal, female,
    // male) and the juvenile flag; the view (the tags' first letter). Guesses first: in each band, the photos with no value of the
    // admin's in the draft first (a photo put in play carries the pass's values, copied as its own: autosort.js treeAdd, treeRun).
    // The agreement line: the draft's values against the pass's over every photo in play (autosort.js treeAgree); what differs is
    // the admin's correction. The phase and view rows are the subject's rubric's (tagList: SUBJECTS admin.tags phase, position 0).
    tree: (() => {
      const FREV = Object.assign({fam: '', guess: true}, store.get('reefid-admin-fishrev', {})),
        // One segmented row: the value in force pressed; dashed (auto) while it is the pass's, not the admin's.
        segRow = (name, at, opts, v, auto) =>
          `<span class="adm-qseg adm-ftag${auto ? ' auto' : ''}" role="group" aria-label="${esc(name)}" title="${esc(name)}">${opts
            .map(([k, t]) => `<button type="button" ${at}="${esc(k)}" aria-pressed="${v === k}">${esc(t)}</button>`)
            .join('')}</span>`;
      return {
        axes: ['ease', 'phase-framing'],
        ready: () => !!(FISHC && FISHC.plays),
        load: () => fishLoad(true),
        page(S, id) {
          const kind = id === 'ease' ? 'ease' : 'phase',
            U = FISHC.units;
          // fish.json not loaded (or without families): say so, as Tree does.
          if (!U.length) return {msg: '<p class="note">No families in fish.json yet.</p>'};
          const u = U.find(x => x.id === FREV.fam) || U[0],
            D = fuData(),
            F = D.F,
            sp = FISHC.species,
            L = u.species.flatMap(s => (D.play[s] || []).map(p => ({...p, sid: s}))),
            V = readView(F), // the values as the game reads them: the pass's where it judged anew what the auto-sort copied (shown as its guess)
            ease = p => ((V.ease || {})[p.f] != null ? [V.ease[p.f], false] : [(fuJ(p.f) || {}).e || null, true]),
            jt = p => ((V.tags || {})[p.f] ? [V.tags[p.f], false] : [(fuJ(p.f) || {}).jt || '', true]),
            phOf = p => {
              const mine = p.f in (V.phase || {}) || p.f in (V.tags || {});
              return [treePhase(p, fuJ(p.f), V), !mine];
            };
          // The bands: by ease 5-1 (then not judged), or by phase (juvenile, intermediate, male, female, none).
          const rows =
            kind === 'ease'
              ? [5, 4, 3, 2, 1, null].map(e => [
                  e == null ? 'Not judged' : `Ease ${e}${e === 5 ? ' (very easy)' : e === 1 ? ' (very hard)' : ''}`,
                  p => ease(p)[0] === e
                ])
              : [
                  ['Juvenile', p => phOf(p)[0] === 'juvenile'],
                  ['Intermediate', p => phOf(p)[0] === 'intermediate'],
                  ['Male', p => phOf(p)[0] === 'male'],
                  ['Female', p => phOf(p)[0] === 'female'],
                  ['No phase', p => !phOf(p)[0]]
                ];
          const guess = p => (kind === 'ease' ? ease(p)[1] : phOf(p)[1] && jt(p)[1]),
            shownL = L.filter(shown),
            bands = rows
              .map(([t, fn]) => ({
                title: esc(t),
                items: shownL.filter(fn).sort((a, b) => (FREV.guess ? guess(b) - guess(a) : 0) || (a.f < b.f ? -1 : 1))
              }))
              .filter(b => b.items.length);
          // The agreement line: over every photo in play of every family (the admin's values against the pass's).
          // In play for the species add names now (a photo moved with Not this and added there counts).
          const allF = Object.keys(F.add || {}).filter(f => FISHC.byF[f] && treePhotoOn(F, f, F.add[f])),
            pc = (a, b) => (b ? `${Math.floor((100 * a) / b)}%` : '–'), // floored: 100% only when every one agrees
            agree =
              kind === 'ease'
                ? (a =>
                    `Ease: same as the judging pass on ${a.same} of ${a.both} photos in play (${pc(a.same, a.both)}), within one point ${pc(a.near, a.both)}`)(
                    treeAgree(F, allF, 'ease', fuJ)
                  )
                : [
                    ['phase', 'phase'],
                    ['view', 'view']
                  ]
                    .map(([k, t]) =>
                      (a => `${cap1(t)}: same as the judging pass on ${a.same} of ${a.both} (${pc(a.same, a.both)})`)(
                        treeAgree(F, allF, k, fuJ)
                      )
                    )
                    .join(' · ');
          const cnt = o => L.filter(p => origin(p) === o).length,
            keep = () => {
              store.set('reefid-admin-fishrev', FREV);
              render();
            },
            fx = fn => {
              DRAFT[TK] = fn(DRAFT[TK] || {});
              saveDraft();
              render();
            };
          return {
            cls: {band: '', grid: ''},
            bar: `<div class="adm-filter adm-sticky adm-frevbar"><select id="frevfam" aria-label="${cap1(S.one)}">${U.map(x => `<option value="${esc(x.id)}"${x.id === u.id ? ' selected' : ''}>${esc(x.name)}${x.imr || x.imrWith ? ' · ' + ORG.short : ''}</option>`).join('')}</select>${FB.check('frevguess', FREV.guess, 'Guesses first')}${FB.origins({cnt})}</div>`,
            note: `<p class="note adm-agree">${esc(agree)}</p>`,
            empty: '<p class="note">No photo in play in this family.</p>',
            bands,
            tile: p => {
              const [e, eAuto] = ease(p),
                [code, tAuto] = jt(p),
                phMine = (V.phase || {})[p.f],
                phPass = (fuJ(p.f) || {}).ph || '',
                ph = phMine !== undefined ? phMine : phPass,
                s = sp[p.sid] || {};
              const ctl =
                kind === 'ease'
                  ? segRow(
                      'Ease',
                      'data-fre',
                      [5, 4, 3, 2, 1].map(x => [String(x), String(x)]),
                      e != null ? String(e) : null,
                      eAuto
                    )
                  : `${segRow('Juvenile', 'data-frj', [['j', 'Juvenile']], phOf(p)[0] === 'juvenile' ? 'j' : null, tAuto && phMine === undefined)}${hasPhaseRow(u, s) ? segRow('Phase', 'data-frp', tagList(S, 'phase'), ph === 'juvenile' ? '' : ph, phMine === undefined) : ''}${segRow('View', 'data-frv', tagRows(S)[0][2], code ? code[0] : null, tAuto)}`;
              return {
                cls: guess(p) ? ' adm-guess' : '',
                attrs: ` data-f="${esc(p.f)}" data-sid="${esc(p.sid)}"`,
                photo: p.src ? `<img ${crSrc(fuP(p), 1)} alt="" loading="lazy" draggable="false">` : '',
                tools: '',
                cap: `<span class="adm-src o-${origin(p)}">${esc((S.admin.origins.find(y => y[0] === origin(p)) || [, origin(p), origin(p)])[2])}</span>${rightsTag(p)}${nameTag(p, S)}<span class="adm-t">${esc(s.common || s.name || '')} <i>${esc(s.name || '')}</i></span>`,
                acts: ctl,
                actsCls: ' adm-frev'
              };
            },
            zoom: p =>
              zoomSet(
                L.map(fuP),
                L.findIndex(x => x.f === p.f),
                q => lbCap(fuName(q.sid), q, (sp[q.sid] || {}).common || '')
              ),
            bind(scope) {
              bindBar(scope, {redraw: render});
              $('frevfam').onchange = e => ((FREV.fam = e.target.value), keep());
              $('frevguess').onchange = e => ((FREV.guess = e.target.checked), keep());
              scope.querySelectorAll('.adm-tile[data-f]').forEach(tl => {
                const f = tl.dataset.f,
                  p = L.find(x => x.f === f),
                  base = () => viewTags(f, (fuJ(f) || {}).jt);
                tl.querySelectorAll('[data-fre]').forEach(b => (b.onclick = () => fx(G => treePhotoSet(G, f, 'ease', +b.dataset.fre))));
                // A phase word, No phase included, takes the juvenile flag off in the same step (the word wins over the flag otherwise,
                // and No phase would leave the photo juvenile).
                tl.querySelectorAll('[data-frp]').forEach(
                  b =>
                    (b.onclick = () =>
                      fx(G => {
                        const N = treePhotoSet(G, f, 'phase', b.dataset.frp);
                        return base().slice(7).includes('j') ? treePhotoSet(N, f, 'tags', treeTag(base(), 'j')) : N;
                      }))
                );
                // The view only: taking the tags as the admin's must not drop a phase the photo shows through its source's
                // annotation (p.st) or the auto-sort's tags: it is written as the admin's too, in the same step.
                tl.querySelectorAll('[data-frv]').forEach(
                  b =>
                    (b.onclick = () =>
                      fx(G => {
                        const ph0 = treePhase(p, fuJ(f), readView(G));
                        let N = treePhotoSet(G, f, 'tags', treeTag(base(), 0, b.dataset.frv));
                        if (treePhase(p, fuJ(f), readView(N)) === ph0) return N;
                        if (ph0 === 'juvenile') return treePhotoSet(N, f, 'tags', treeTag(N.tags[f], 'j'));
                        return treePhotoSet(N, f, 'phase', ph0);
                      }))
                );
                // Juvenile: on and off as the photo shows now (treePhase: the admin's values, the pass's, else the source's annotation
                // p.st), so a juvenile by its source alone is taken off in one click. On: the j flag (as the fish Candidates set it),
                // and a phase word that would win over it cleared. Off: the j flag taken off and No phase written as the admin's,
                // which also stops the source's annotation from showing through.
                tl.querySelectorAll('[data-frj]').forEach(
                  b =>
                    (b.onclick = () =>
                      fx(G => {
                        const W = readView(G), // as the review shows it; the writes below go against G
                          ph = f in (W.phase || {}) ? W.phase[f] : (fuJ(f) || {}).ph;
                        if (treePhase(p, fuJ(f), W) !== 'juvenile') {
                          const N = treePhotoSet(G, f, 'tags', treeTag(base(), 'j'));
                          return ph ? treePhotoSet(N, f, 'phase', '') : N;
                        }
                        if (base().slice(7).includes('j')) G = treePhotoSet(G, f, 'tags', treeTag(base(), 'j'));
                        return treePhotoSet(G, f, 'phase', '');
                      }))
                );
              });
            }
          };
        },
        diff: {
          help: 'fishdiff',
          // The photos ranked by their answers alone, as its Health counts them (photoAnswers over rowsOf: every answer that
          // showed the photo, family and genus questions alike), the lowest share right first (Hardest) or the highest
          // (Easiest), more answers first on a tie; at least SF.min answers (diffByAnswers). The sheet's photo ratings (stats_)
          // are the replayed subject's only. Each photo with every tool of its family's page (fishRepTile: Tags with its ease,
          // Remove, Not this...), its numbers in the caption as on Health; a photo already out (removed, Not this, rejected)
          // left out, as Health does, so acting on one brings the next in. The fish data (fishAdmin) and the family pages' data
          // for the tiles' tools (fishLoad) are read behind the page.
          gate(S, again) {
            if (!ANS) {
              loadStats().then(again);
              return {};
            }
            if (ANS.old)
              return {
                msg: `<p class="warn">${ANS.err === 'token' ? "Needs this page's GitHub token: per-player answers are admin-only (sheet v14)." : `Sheet script v${esc(ANS.v || '?')}: needs v4.`}</p>`
              };
            if (!FISHA) {
              fishAdmin().then(() => FISHA && again());
              return {};
            }
            return null;
          },
          page(S, again) {
            const FD = DRAFT[TK] || {},
              done = f => (FD.exclude || {})[f] || (FD.out || {})[f] || (FD.seen || {})[f],
              PH = photoAnswers(rowsOf(S), f => !!FISHA.ph[f] && !done(f)),
              rows = diffByAnswers(PH, SF.min, DIFF_ORDER);
            if (rows.length && !FISHC) fishLoad().then(again);
            // The prior beside the answers (REE-62): the photo's ease in force (the admin's, else the pass's) and its unit's
            // offset from the subject's own ratings (?stats=1&s=, read once behind the page: the page draws without it).
            // (read once: DIFF_TRY, which sheetAgain('stats') empties with the ratings, so new offsets are read again)
            const tried = (DIFF_TRY[S.id] = DIFF_TRY[S.id] || {});
            if (rows.length && !OWNST[S.id] && !tried.prior) {
              tried.prior = 1;
              loadOwnStats(S).then(again);
            }
            const V = FISHC ? readView(fuData().F) : null,
              easeOf = f => (V ? ((V.ease || {})[f] != null ? V.ease[f] : (fuJ(f) || {}).e) : null),
              playing = V
                ? new Set(
                    Object.values(fuDataM().D.play)
                      .flat()
                      .map(p => p.f)
                  )
                : null,
              mids = rows.length && V ? treeEaseMids(FISHA, easeOf, f => playing.has(f)) : {},
              midOf = f => mids[FISHA.ph[f].entry],
              plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`,
              num = o => {
                const m = missedBy(PH[o.f]);
                return (
                  `<span class="adm-hnum"><b${o.r < HEALTH.PH_LOW ? ' class="warnc"' : ''}>${pct(o.ok, o.n)}</b> right · ${plural(o.n, 'answer')} · <span title="Players who miss it / players">${m.miss}/${m.pl} players</span></span>` +
                  priorHnum(treePrior(S, easeOf(o.f), OWNST[S.id], FISHA.ph[o.f].entry, midOf(o.f)))
                );
              };
            return {
              cls: ' adm-fdiff',
              grid: ' adm-fdiffg',
              rows,
              max: 48, // shown, the rest counted
              tile: o => fishRepTile({...FISHA.ph[o.f], genus: FISHA.ph[o.f].entry}, {cap: num(o)}),
              bind(scope) {
                const g = scope.querySelector('.adm-fdiffg');
                if (g) bindFishTiles(g);
              }
            };
          }
        }
      };
    })()
  },
  // A subject's data shape (SUBJECTS flat), its builder; the review view an address names, if the subject has it.
  reviewBuild = S => REVIEW_BUILD[treeShape(S)],
  reviewAxis = p =>
    (a => (p.startsWith('photos/review/') && reviewBuild(ASUBJ).axes.includes(a) ? a : ''))(p.slice('photos/review/'.length));
function renderReview(S, id) {
  const B = reviewBuild(S);
  status();
  if (!B.ready()) {
    $v.innerHTML = '<p class="note">Loading…</p>';
    B.load().then(() => cur.startsWith('photos/review/') && render());
    return;
  }
  const P = B.page(S, id);
  if (P.msg) {
    $v.innerHTML = P.msg;
    return;
  }
  const by = new Map(),
    tile = p => {
      const t = P.tile(p);
      return `<figure class="adm-tile${t.cls}"${t.attrs}><button type="button" class="adm-ph" data-act="zoom" aria-label="Enlarge">${t.photo}</button>${t.tools}<figcaption>${t.cap}</figcaption><div class="adm-acts${t.actsCls}">${t.acts}</div></figure>`;
    },
    band = b => {
      b.items.forEach(p => by.set(p.f, p));
      return `<section class="adm-row${P.cls.band}"><h3>${b.title} <small>${b.items.length} photo${b.items.length === 1 ? '' : 's'}${b.note || ''}</small>${b.tool || ''}</h3>
      <div class="adm-grid${P.cls.grid}"${b.drop === undefined ? '' : ` data-drop="${b.drop}"`}>${b.items.map(tile).join('')}</div></section>`;
    },
    body = P.bands.map(band).join('');
  $v.innerHTML = `<section class="adm-quality">${P.top || ''}${P.bar}${P.note || ''}${body || P.empty || ''}</section>`;
  P.bind($v);
  const row = el => by.get(el.closest('[data-f]').dataset.f);
  $v.querySelectorAll('[data-act="zoom"]').forEach(b => (b.onclick = () => P.zoom(row(b))));
  $v.querySelectorAll('[data-act="remove"]').forEach(
    b =>
      (b.onclick = e => {
        e.stopPropagation();
        P.exclude(row(b));
      })
  );
  // The keys act on the photo that has the keyboard focus, never on one the mouse passes over (tileKeys).
  if (P.keys) tileKeys(cur, P.keys);
  // Drag a photo onto another band: it gets that band's value (the bands that carry none take no drop).
  if (P.drop) {
    const clear = () => $v.querySelectorAll('.drop-row').forEach(x => x.classList.remove('drop-row')),
      at = el => el && el.closest('[data-drop]');
    pointerDrag(
      $v.querySelectorAll('.adm-qt'),
      el => {
        clear();
        const g = at(el);
        if (g) g.classList.add('drop-row');
      },
      (t, el) => {
        clear();
        const g = at(el);
        if (g) {
          P.drop(t, g.dataset.drop);
          g.prepend(t);
        }
      },
      clear
    );
  }
}
// Photo review › By difficulty, the same page for every subject: the photos ranked by their difficulty (the corals': the sheet's
// photo ratings; the tree subjects': their answers alone), the Hardest | Easiest switch and the minimum of answers (SF.min).
function renderDiff(S) {
  const B = reviewBuild(S).diff,
    again = () => cur === 'photos/review/by-difficulty' && ASUBJ === S && render();
  status();
  const g = B.gate(S, again);
  if (g) {
    $v.innerHTML = g.msg || '<p class="note">Loading…</p>';
    return;
  }
  const D = B.page(S, again),
    shownR = D.rows.slice(0, D.max);
  $v.innerHTML = `<section class="adm-quality${D.cls}"><div class="adm-shead">${segBtns('min', [
    [1, '≥1'],
    [3, '≥3'],
    [10, '≥10']
  ])}<span class="note">answers</span>
    <span class="adm-qseg adm-sseg" role="group" aria-label="Order"><button type="button" data-do="hard" aria-pressed="${DIFF_ORDER === 'hard'}">Hardest</button><button type="button" data-do="easy" aria-pressed="${DIFF_ORDER === 'easy'}">Easiest</button></span></div>
    ${
      D.rows.length
        ? `<div class="adm-grid adm-qgrid${D.grid}">${shownR.map(D.tile).join('')}</div>${D.rows.length > D.max ? `<p class="note">+${D.rows.length - D.max} more</p>` : ''}`
        : '<p class="note">No answers yet.</p>'
    }</section>`;
  $v.querySelectorAll('[data-do]').forEach(
    b =>
      (b.onclick = () => {
        DIFF_ORDER = b.dataset.do;
        store.set('reefid-admin-diff', DIFF_ORDER);
        render();
      })
  );
  D.bind($v);
  bindStats();
}
// review build: end

// Players' reports (app.js reportDialog): wrong answer (+ the genus they suggest), several corals, bad photo, other,
// with a note and WHO sent it (some players are trusted more than others). Every admin can read them:
// the sheet checks this page's GitHub token with GitHub (write access to the repo). Done = curation.json "seen" {'rep:id': 1},
// one report at a time; nothing is ever changed from a report by itself.
// A report's reason in its subject's words: reports.js repWhyText ("Several fish species" on the fish side).
let REPS = null,
  repsAt = 0;
function loadReports(force) {
  if (!force && REPS && Date.now() - repsAt < 300000) return Promise.resolve(REPS);
  if (!TOKEN) {
    REPS = {err: 'Needs the GitHub token'};
    return Promise.resolve(REPS);
  }
  if (force) sheetDrop('reports');
  return sheetRead('reports', fresh =>
    sheetFetch(SYNC_URL, {method: 'POST', body: JSON.stringify({readReports: 1, token: TOKEN})})
      .then(r => r.json())
      .then(j => {
        if (!fresh()) return REPS;
        repsAt = Date.now();
        REPS =
          j && j.ok && j.rows
            ? {rows: idReportRowsIn(j.rows)}
            : {err: !j || !j.v || j.v < 8 ? 'Sheet script v8 not deployed' : j.error === 'token' ? 'Token refused' : 'Not available'};
        return handledLoad().then(() => REPS); // the reports handled in a PR, before anything counts them as to do
      })
      .catch(() => (fresh() ? (REPS = {err: 'Offline'}) : REPS))
  );
}
// Reports handled in a PR (reports-handled.json {"<id>": {pr | issue | ref, at}}, edited in PRs): gone from the Reports
// page altogether, in no fold (Pierre, 2026-11-29 07:09), and from the Inbox count. Their trace is the file, the PR and
// Linear. Read once a load. An entry counts by its id alone, the same rule as core.js handledSeen (the app's thanks), so
// one with no PR number (an issue or a repository file as its evidence) is handled too.
let HANDLEDF = null;
const handledLoad = () =>
  HANDLEDF
    ? Promise.resolve(HANDLEDF)
    : fetch('reports-handled.json', {cache: 'no-cache'})
        .then(r => (r.ok ? r.json() : {}))
        .catch(() => ({}))
        .then(j => (HANDLEDF = j && typeof j === 'object' && !Array.isArray(j) ? j : {}));
const repHandled = id => !!handledSeen(null, HANDLEDF)['rep:' + id];
// The reports on subject S's side (rule A4: the list follows the Corals | Fish switch; a report about no subject is
// on every side), by what each is about (reports.js repCtx; a photo's subject from the photo registries), the ones in
// reports-handled.json left out. Open: no status (Pierre's Done, Stand-by and Dismiss are unchanged).
const repPhotoSubj = f => (PHOTOS[f] ? ADM0.id : FISHA && FISHS && FISHA.ph[f] ? FISHS.id : (unitPhOf(f) || {S: {id: ''}}).S.id);
const repsOf = (S = ASUBJ) => (REPS && REPS.rows ? REPS.rows.filter(r => !repHandled(r[0]) && repOn(repCtx(r, repPhotoSubj), S)) : []);
const repsOpen = (S = ASUBJ) => repsOf(S).filter(r => repStatus(DRAFT, r[0]) === 'open');
// Errors & feedback (most players never report a problem): what the players' devices report by themselves (app.js ev):
// app errors, photos that did not load, saves that failed, and the one-tap question's answers.
// Rows [id, time ms, device, kind, message, where, page, detail, app version, browser], newest first. Admin token only.
let EVS = null,
  evsAt = 0;
function loadEvents(force) {
  if (!force && EVS && Date.now() - evsAt < 300000) return Promise.resolve(EVS);
  if (!TOKEN) return Promise.resolve((EVS = {err: 'Needs the GitHub token'}));
  if (force) sheetDrop('events');
  return sheetRead('events', fresh =>
    sheetFetch(SYNC_URL, {method: 'POST', body: JSON.stringify({readEvents: 1, token: TOKEN})})
      .then(r => r.json())
      .then(j => {
        if (!fresh()) return EVS;
        evsAt = Date.now();
        return (EVS =
          j && j.ok && j.rows
            ? {rows: j.rows}
            : {
                err:
                  !j || !j.v || j.v < 19
                    ? 'Sheet script v19 not running yet (it updates itself within 15 minutes)'
                    : j.error === 'token'
                      ? 'Token refused'
                      : 'Not available'
              });
      })
      .catch(() => (fresh() ? (EVS = {err: 'Offline'}) : EVS))
  );
}
// The sheet's Alerts tab (ROADMAP "Security follow-ups"; docs/SECURITY.md): what the sync script wrote there by itself, a cap reached (Code.gs over_, the first refusal of each
// 6-hour window), answers with photos of another unit (photoCheck_) and a device left out of the statistics that signed
// in. Rows [time ms, text], newest first, the last 3000, a name served as its admin id (Code.gs readAlerts_). Admin token
// only.
let ALS = null,
  alsAt = 0;
function loadAlerts(force) {
  if (!force && ALS && Date.now() - alsAt < 300000) return Promise.resolve(ALS);
  if (!TOKEN) return Promise.resolve((ALS = {err: 'Needs the GitHub token'}));
  if (force) sheetDrop('alerts');
  return sheetRead('alerts', fresh =>
    sheetFetch(SYNC_URL, {method: 'POST', body: JSON.stringify({readAlerts: 1, token: TOKEN})})
      .then(r => r.json())
      .then(j => {
        if (!fresh()) return ALS;
        alsAt = Date.now();
        return (ALS = j && j.ok && j.rows ? {rows: j.rows} : {err: j && j.error === 'token' ? 'Token refused' : 'Not available'});
      })
      .catch(() => (fresh() ? (ALS = {err: 'Offline'}) : ALS))
  );
}
// Pages opened ('pages' events: app sync.js pagesSend, core.js PAGES): one summary a visit (or a part of one: the app
// sends what it has each time it is left, same visit id), read from the sheet's Pages tab (readEvents with pages: 1,
// the last 10,000), apart from the other events. Each as {t, dev, id: the admin's id of the player ('' unknown: a wrong
// code), vi: visit, na: answers so far, r: {page: [times, seconds]}, g: {genus: [times, seconds, from, asked]}}.
// From a sheet script too old for them (rule D4), nothing is shown but the version line.
let PGS = null,
  pgsAt = 0;
// Kept 5 minutes, an error 30 s (offline, a script not updated yet). pagesFresh(): the cached read, or a new one whose
// arrival redraws the page once if it is still the one that asked (never the first read or an error kept for good). A
// new read is a new object, a cached one the same: no redraw, so no render / read loop.
const pagesStale = () => !PGS || Date.now() - pgsAt >= (PGS.err ? 30000 : 300000);
function pagesFresh(here) {
  if (!pagesStale()) return;
  const was = PGS;
  loadPages().then(x => x !== was && cur === here && render());
}
function loadPages(force) {
  if (!force && !pagesStale()) return Promise.resolve(PGS);
  if (!TOKEN) {
    pgsAt = Date.now();
    return Promise.resolve((PGS = {err: 'Needs the GitHub token'}));
  }
  if (force) sheetDrop('pages');
  return sheetRead('pages', fresh =>
    sheetFetch(SYNC_URL, {method: 'POST', body: JSON.stringify({readEvents: 1, pages: 1, token: TOKEN})})
      .then(r => r.json())
      .then(j => {
        if (!fresh()) return PGS;
        pgsAt = Date.now();
        return (PGS =
          j && j.ok && j.rows
            ? {rows: pagesRows(j.rows), arch: pagesRows(j.arch || [])} // an archive's apart (its Journey only)
            : {err: j && j.error === 'token' ? 'Token refused' : 'Not available'});
      })
      .catch(() => {
        if (!fresh()) return PGS;
        pgsAt = Date.now();
        return (PGS = {err: 'Offline'});
      })
  );
}
const pagesRows = rows =>
  rows
    .filter(r => r[3] === 'pages')
    .map(r => {
      let d = {};
      try {
        d = pagesClean(JSON.parse(r[7] || '{}')); // cleaned again: no prototype keys, known shapes only
      } catch (e) {
        d = pagesClean({});
      }
      // ua: the Browser column (sync.js uaShort, "… mobile" on a phone; Players › Visits); vp: the screen, rounded (core.js
      // VIEWPORT; null from an older sheet script or app).
      return {
        t: r[1],
        dev: r[2],
        id: r[4],
        vi: d.vi || r[0],
        na: typeof d.na === 'number' ? d.na : null,
        r: d.r,
        g: d.g,
        ua: r[9] || '',
        vp: d.vp || null
      };
    });
// The Cards log (the sheet's Cards tab: the first-meeting cards shown and the comparisons opened, one row each, the last
// 10,000: readEvents with cards: 1) and the answer log read with each answer's Device (readAnswers with devs: 1, which the
// pages' own read, loadStats, does not ask for), for Analyses › Learning › Cards (admin-cards.js): {cards: the rows as served,
// ans: the answer rows in the form the pages compute in, excluded: the ids left out of the statistics, res: the page's reading
// by subject}, or {err}. Kept 5 minutes (an
// error 30 s); sheetAgain('ans') and sheetAgain('cards') forget it, so a delete or merge reads it again (rule D7). A script
// before v250 answers cards: 1 with the Events tab (no row of either kind: nothing joins) and sends no device.
let CRD = null,
  crdAt = 0;
function loadCards(force) {
  if (!force && CRD && Date.now() - crdAt < (CRD.err ? 30000 : 300000)) return Promise.resolve(CRD);
  if (!TOKEN) {
    crdAt = Date.now();
    return Promise.resolve((CRD = {err: 'Needs the GitHub token'}));
  }
  if (force) sheetDrop('cards');
  const post = b => sheetFetch(SYNC_URL, {method: 'POST', body: JSON.stringify({...b, token: TOKEN})}).then(r => r.json());
  return sheetRead('cards', fresh =>
    Promise.all([post({readEvents: 1, cards: 1}), post({readAnswers: 1, lean: 1, devs: 1})])
      .then(([e, a]) => {
        if (!fresh()) return CRD;
        crdAt = Date.now();
        leanIn(a);
        a = idAnswersIn(a);
        return (CRD =
          e && e.ok && e.rows && a && a.ok && a.rows
            ? {cards: e.rows, ans: a.rows, excluded: a.excluded || []}
            : {err: (e && e.error === 'token') || (a && a.error === 'token') ? 'Token refused' : 'Not available'});
      })
      .catch(() => {
        if (!fresh()) return CRD;
        crdAt = Date.now();
        return (CRD = {err: 'Offline'});
      })
  );
}
// The genus sheets one player opened, from their summaries: per genus the times opened, the seconds, how the first
// opening was reached and whether the genus had been asked to them before it; and their visits.
function sheetsOf(L) {
  const G = Object.create(null),
    V = new Set();
  L.slice()
    .sort((a, b) => a.t - b.t)
    .forEach(x => {
      V.add(x.vi);
      Object.entries(x.g).forEach(([g, [n, s, from, asked]]) => {
        const o = (G[g] = G[g] || {g, n: 0, s: 0, from, asked, first: x.t});
        o.n += n;
        o.s += s;
      });
    });
  return {G: Object.values(G).sort((a, b) => b.n - a.n || b.s - a.s || a.g.localeCompare(b.g)), visits: V.size};
}
// Experience bands for "who opens the sheets": answers so far when the visit was made.
const XP_BANDS = [
  ['Under 50 answers', 0, 49],
  ['50-300 answers', 50, 300],
  ['Over 300 answers', 301, Infinity]
];
// sheetsbysubj: begin
// The sheets a subject's players read and the pages its visits show (Stops, per subject: the Corals | Fish switch, rule
// A4). The corals' genus sheets are counted from the summary's genera (g: core.js PAGES.GENUS keeps coral genus names
// only); another subject's from its sheet page (its page prefix SUBJECTS pv + 'learn.sheet'). A page name is the
// concept's whatever the subject (core.js pageName: a page's identity), so a fish family, genus or species sheet
// (sheet-f:…, sheet-g:…, sheet-s:…) is always logged 'fish.learn.sheet': one name for its sheets of every rank, no count per rank
// (tests/health.test.js checks pageName). One visit summary x: null when the visit showed none of the subject's pages (a
// fish visit for the corals' Stops is still a visit: the corals have no prefix), else [times a sheet was opened, seconds
// on them].
const sheetWord = S => (S.sheets ? Object.keys(S.sheets) : [S.one]),
  // The sheets as a page's name: "Genus sheets" for one rank, "Sheets" for several (Players › Visits, the Journey).
  sheetsLabel = S => (sheetWord(S).length > 1 ? 'Sheets' : capWord(sheetWord(S)[0]) + ' sheets'),
  sheetsTitle = S => {
    const L = sheetWord(S),
      t = L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0];
    return t[0].toUpperCase() + t.slice(1) + ' sheets opened';
  },
  // Whether a visit summary lists subject S's sheets one by one (its g: the corals' genus sheets, core.js PAGES.GENUS), so
  // a page can show them by unit (the Journey's table); another subject's are one page (its sheet page), counted whole.
  // The one test of this log shape: every page reads it here.
  sheetsByUnit = S => !S.sheets,
  sheetVisit = (x, S) => {
    if (sheetsByUnit(S)) return Object.values(x.g || {}).reduce((a, v) => [a[0] + v[0], a[1] + v[1]], [0, 0]);
    const R = x.r || {};
    if (!Object.keys(R).some(k => k.startsWith(S.pv))) return null;
    const v = R[S.pv + 'learn.sheet'];
    return v ? [v[0], v[1]] : [0, 0];
  };
// The column of the units a subject's questions ask (Stops' last shown): Genus; the fish "Family", or "Family or genus"
// with the words of its Analyses pages (SUBJECTS analyses one).
const stopWord = S => {
  const w = (S.analyses && S.analyses.one) || S.one;
  return w[0].toUpperCase() + w.slice(1);
};
// Their plural (Health's "Genera that don't take off"): Genera; the fish "Families", or "Families and genera" (SUBJECTS
// analyses many).
const manyWord = S => {
  const w = (S.analyses && S.analyses.many) || S.many;
  return w[0].toUpperCase() + w.slice(1);
};
// sheetsbysubj: end
// Analyses › Learning › Stops › Genus sheets: of the visits and the players of each band, the share that opened at least
// one of the subject's sheets.
function healthSheets(S = ASUBJ) {
  const head = `<h3>${esc(sheetsTitle(S))}</h3>`,
    one = S.sheets ? '' : S.one + ' ';
  if (!PGS) return `<section class="adm-scard adm-hsec full" data-health="sheets">${head}<p class="note">Loading…</p></section>`;
  if (PGS.err) return `<section class="adm-scard adm-hsec full" data-health="sheets">${head}<p class="note">${esc(PGS.err)}</p></section>`;
  // One visit = the summaries with the same visit id; a player = the admin's id, else the device.
  const VS = Object.create(null);
  PGS.rows.forEach(x => {
    const sv = sheetVisit(x, S);
    if (!sv) return;
    const who = x.id || 'dev:' + x.dev,
      v = (VS[who + '|' + x.vi] = VS[who + '|' + x.vi] || {who, na: x.na, sheet: false, s: 0});
    if (x.na != null && (v.na == null || x.na < v.na)) v.na = x.na;
    if (sv[0] > 0) v.sheet = true;
    v.s += sv[1];
  });
  const visits = Object.values(VS),
    rowOf = (t, L) => {
      const P = Object.create(null);
      L.forEach(v => (P[v.who] = P[v.who] || v.sheet));
      const np = Object.keys(P).length,
        op = Object.values(P).filter(Boolean).length,
        ov = L.filter(v => v.sheet).length;
      return `<tr><td>${t}</td><td class="n">${np}</td><td class="n">${pct(op, np)}</td><td>${sbar(op, np || 1)}</td><td class="n">${L.length}</td><td class="n">${pct(ov, L.length)}</td></tr>`;
    },
    bandOf = v => XP_BANDS.find(([, a, b]) => v.na != null && v.na >= a && v.na <= b),
    rows = XP_BANDS.map(([t]) =>
      rowOf(
        t,
        visits.filter(v => (bandOf(v) || [])[0] === t)
      )
    ),
    unknown = visits.filter(v => !bandOf(v));
  return `<section class="adm-scard adm-hsec full" data-health="sheets">${head}${
    visits.length
      ? `<div class="adm-tscroll"><table class="adm-tbl"><thead><tr><th>Experience</th><th class="n">Players</th><th class="n" title="Players who opened at least one ${esc(one)}sheet">Opened one</th><th></th><th class="n">Visits</th><th class="n" title="Visits with at least one ${esc(one)}sheet opened">With one</th></tr></thead><tbody>${rows.join('')}${unknown.length ? rowOf('Not known', unknown) : ''}${rowOf('<b>All</b>', visits)}</tbody></table></div>`
      : '<p class="note">None yet.</p>'
  }</section>`;
}
const EV_DAYS = 30;
// Events grouped by key(row), the most devices first.
const evGroup = (L, key) => {
  // Keys come from the players' devices (a "__proto__" key must not break the page): no prototype.
  const O = Object.create(null);
  L.forEach(r => {
    const k = key(r),
      g = (O[k] = O[k] || {k, n: 0, dev: new Set(), last: 0, pg: new Set(), av: new Set(), ua: new Set(), r});
    g.n++;
    g.dev.add(r[2]);
    g.last = Math.max(g.last, r[1]);
    if (r[6]) g.pg.add(r[6]);
    if (r[8]) g.av.add(r[8]);
    if (r[9]) g.ua.add(r[9]);
  });
  return Object.values(O).sort((a, b) => b.dev.size - a.dev.size || b.n - a.n || b.last - a.last);
};
// A save that failed, then came through on a retry (sync.js saveOk): the player saw nothing.
const saveBack = r => r[3] === 'sync' && /^save recovered/.test(String(r[4] || ''));
// To do › All: what went wrong on the players' devices in the last EV_DAYS days (app errors, photos that did not load,
// failed saves), the most devices first; the one-tap answers and load times stay in Errors.
function evSummary() {
  if (!EVS) return '';
  if (EVS.err) return `<div class="adm-qhead adm-tdhead"><h2>Errors</h2><small class="adm-where">${esc(EVS.err)}</small></div>`;
  const since = Date.now() - EV_DAYS * 864e5,
    R = EVS.rows.filter(r => r[1] >= since && ['err', 'photo', 'sync'].includes(r[3]) && !saveBack(r)),
    G = evGroup(R, r => r[3] + '|' + r[4] + (r[3] === 'err' ? ' @ ' + r[5] : '')),
    K = {err: 'App error', photo: 'Photo not loaded', sync: 'Failed save'};
  if (!G.length) return '';
  return `<div class="adm-qhead adm-tdhead"><h2>Errors <small>${R.length}</small></h2><a class="adm-link" href="#${esc(ASUBJ.hash)}inbox/todo/errors">All errors ›</a></div>
    <div class="adm-tscroll"><table class="adm-tbl adm-tderr"><thead><tr><th>What</th><th>Devices</th><th>Times</th><th>Last</th></tr></thead><tbody>${G.slice(
      0,
      8
    )
      .map(
        g =>
          `<tr><td><small>${K[g.r[3]]}</small><br><code>${esc(g.r[4])}</code>${g.r[3] === 'err' && g.r[5] ? ` <small>${esc(g.r[5])}</small>` : ''}</td><td class="n">${g.dev.size}</td><td class="n">${g.n}</td><td>${days(g.last)}</td></tr>`
      )
      .join('')}</tbody></table></div>${G.length > 8 ? `<p class="note">+${G.length - 8} more in Errors</p>` : ''}`;
}
// The one-tap questions (quiz.js pulseAsk; core.js PULSEQ; 'pulse' events): the item in Where (empty: PULSE0, from an
// old app), its answer's code in Message, what the game knew when it showed in Detail. A prompt also logs its showing
// and, unanswered, "Not now" or moving on (PULSE_META: no answer).
const PULSE_META = {[PULSE_SHOWN]: 1, [PULSE_SKIP]: 1, [PULSE_NONE]: 1};
function pulseRows(L) {
  return L.map(r => {
    let d = {};
    try {
      d = JSON.parse(r[7] || '{}');
    } catch (e) {}
    const q = String(r[5] || PULSE0),
      s = pulseScore(q, r[4]);
    return {...d, r: String(r[4]), q, old: !r[5], ans: !PULSE_META[r[4]], sd: s.d, sf: s.f, t: r[1], dev: r[2]};
  });
}
// Player level bands (the overall level when they answered) and modes, the columns of the one-tap tables.
const PULSE_BANDS = [
    // the cuts on the level (pulseBand), each title in the Elo the app shows for it (eloNum)
    ['beg', 'Beginner', () => `Elo below ${eloNum(-0.5)}`],
    ['mid', 'Middle', () => `Elo ${eloNum(-0.5)} to ${eloNum(0.5)}`],
    ['str', 'Strong', () => `Elo above ${eloNum(0.5)}`],
    ['unk', 'Unknown', () => 'Elo not logged']
  ],
  pulseBand = lv => (typeof lv !== 'number' ? 'unk' : lv < -0.5 ? 'beg' : lv < 0.5 ? 'mid' : 'str'),
  PULSE_MODES = {quiz: 'Quiz', 'quiz-duel': 'Duel', 'quiz-custom': 'Custom'};
// Response (shown, answered, "Not now", no answer = shown − answered − Not now, which also counts a prompt left open
// when the app closed; answered % of shown) over the prompts that log their showing: rows with an item id.
function pulseResp(L) {
  const R = L.filter(x => !x.old),
    shown = R.filter(x => x.r === PULSE_SHOWN).length,
    ans = R.filter(x => x.ans).length,
    skip = R.filter(x => x.r === PULSE_SKIP).length;
  return {shown, ans, skip, none: Math.max(0, shown - ans - skip), rate: shown ? Math.round((100 * ans) / shown) + '%' : ''};
}
// "Did you know?" tips (quiz.js tipShow; tips.js TIPS): per tip, the devices it showed on, its showings and how each one
// ended: Show me, Got it (or Escape), or the page left with it up; a tip left open when the app closed counts in none.
// The Duel tab's relief card (quiz.js reliefShow, item duelhold) is logged the same way, its choices Compare them,
// Mix in other genera and Keep drilling (or Escape), and back: the player came back to the duel from the comparison; and
// the custom quiz's reminder of the units waiting in the Quiz (quiz.js leftShow, item customleft), its choices Go to the
// Quiz and Keep drilling (or Escape); a column each, shown when some row has one.
const TIPC = [
  ['show', 'Show me'],
  ['ok', 'Got it'],
  ['cmp', 'Compare'],
  ['mix', 'Mix in'],
  ['quiz', 'To the Quiz'],
  ['keep', 'Keep drilling'],
  ['back', 'Back to the duel']
];
function tipsView(L) {
  const T = {};
  L.forEach(r => {
    const t = (T[String(r[5]).slice(4)] = T[String(r[5]).slice(4)] || {
      dev: new Set(),
      shown: 0,
      none: 0,
      ...Object.fromEntries(TIPC.map(([k]) => [k, 0]))
    });
    t.dev.add(r[2]);
    if (r[4] in t && r[4] !== 'dev') t[r[4]]++;
  });
  const K = Object.keys(T),
    C = TIPC.filter(([k], i) => i < 2 || K.some(x => T[x][k]));
  return K.length
    ? `<div class="adm-tscroll"><table class="adm-tbl"><thead><tr><th>Tip</th><th>Devices</th><th>Shown</th>${C.map(([, t]) => `<th>${t}</th>`).join('')}<th>Left</th></tr></thead><tbody>${K.map(
        k =>
          `<tr><td>${esc(k)}</td><td class="n">${T[k].dev.size}</td><td class="n">${T[k].shown}</td>${C.map(([c]) => `<td class="n">${T[k][c]}</td>`).join('')}<td class="n">${T[k].none}</td></tr>`
      ).join('')}</tbody></table></div>`
    : '<p class="note">None yet.</p>';
}
// Two tables: the common scales (felt difficulty, −1 too easy to +1 too hard; feel, −1 bad to +1 good; core.js
// pulseScore) and the response by level band and by mode, then each item's answers and response by band and mode.
function pulseView(E) {
  if (!E.length) return '<p class="note">None yet.</p>';
  const P = E.filter(x => x.ans),
    cols = [
      ['', 'All', '', () => true],
      ...PULSE_BANDS.filter(([k]) => E.some(x => pulseBand(x.lv) === k)).map(([k, t, ti]) => [k, t, ti(), x => pulseBand(x.lv) === k]),
      ...[...new Set(E.map(x => x.m || ''))].sort().map(m => [m, PULSE_MODES[m] || m || '?', 'Mode', x => (x.m || '') === m])
    ],
    mean = (L, k) => {
      const V = L.map(x => x[k]).filter(v => typeof v === 'number'),
        m = V.length ? Math.round((100 * V.reduce((t, v) => t + v, 0)) / V.length) / 100 : 0;
      return V.length ? `${m > 0 ? '+' : m < 0 ? '−' : ''}${Math.abs(m).toFixed(2)} <small>${V.length}</small>` : '';
    },
    rrOf = L => (L.length ? Math.round(L.reduce((t, x) => t + (x.rr || 0), 0) / L.length) + '%' : ''),
    scales = `<div class="adm-tscroll"><table class="adm-tbl adm-pscale"><thead><tr><th></th><th class="n">Answers</th><th class="n" title="−1 too easy · +1 too hard">Difficulty</th><th class="n" title="−1 bad · +1 good">Feel</th><th class="n" title="Right % of their last 10 answers, on average">Last 10 right</th><th class="n">Shown</th><th class="n" title="Answered, % of shown">Answered</th><th class="n">Devices</th></tr></thead><tbody>${cols
      .map(([, t, ti, f]) => {
        const L = P.filter(f),
          rs = pulseResp(E.filter(f));
        return `<tr><td${ti ? ` title="${esc(ti)}"` : ''}>${esc(t)}</td><td class="n">${L.length}</td><td class="n">${mean(L, 'sd')}</td><td class="n">${mean(L, 'sf')}</td><td class="n">${rrOf(L)}</td><td class="n">${rs.shown || ''}</td><td class="n">${rs.rate}</td><td class="n">${new Set(E.filter(f).map(x => x.dev)).size}</td></tr>`;
      })
      .join('')}</tbody></table></div>`,
    // The bank's items in order, then any item a newer app asked that this admin does not know (its codes as they came).
    items = [...PULSEQ, ...[...new Set(E.map(x => x.q))].filter(q => !pulseItem(q)).map(q => ({id: q, q, a: []}))],
    head = `<tr><th></th>${cols.map(([, t, ti]) => `<th class="n"${ti ? ` title="${esc(ti)}"` : ''}>${esc(t)}</th>`).join('')}</tr>`,
    // Under each item's answers (count, % of that column's answers): its "Not now", no answer, and shown with the
    // answered % (pulseResp), per column.
    meta = (L, t, cell) =>
      `<tr class="adm-pmeta"><td>${t}</td>${cols
        .map(([, , , f]) => {
          const rs = pulseResp(L.filter(f));
          return `<td class="n">${cell(rs)}</td>`;
        })
        .join('')}</tr>`,
    body = items
      .map(it => {
        const EL = E.filter(x => x.q === it.id),
          L = EL.filter(x => x.ans),
          rows = [
            ...it.a.map(([k, t]) => [k, t]),
            ...[...new Set(L.map(x => x.r))].filter(k => !it.a.some(a => a[0] === k)).map(k => [k, k])
          ];
        return `<tbody><tr class="adm-pq"><th colspan="${cols.length + 1}">${esc(it.q)} <small>${L.length}</small></th></tr>${rows
          .map(
            ([k, t]) =>
              `<tr><td>${esc(t)}</td>${cols
                .map(([, , , f]) => {
                  const C = L.filter(f),
                    n = C.filter(x => x.r === k).length;
                  return `<td class="n">${n ? `${n} <small>${Math.round((100 * n) / C.length)}%</small>` : ''}</td>`;
                })
                .join('')}</tr>`
          )
          .join('')}${meta(EL, 'Not now', rs => rs.skip || '')}${meta(EL, 'No answer', rs => rs.none || '')}${meta(EL, 'Shown', rs =>
          rs.shown ? `${rs.shown} <small>${rs.rate} answered</small>` : ''
        )}</tbody>`;
      })
      .join('');
  return `${scales}<div class="adm-tscroll"><table class="adm-tbl adm-pitems"><thead>${head}</thead>${body}</table></div>`;
}
function renderEvents() {
  status();
  if (!EVS) {
    $v.innerHTML = '<p class="note">Loading…</p>';
    loadEvents().then(() => cur === 'inbox/todo/errors' && renderEvents());
    return;
  }
  const head = `<div class="adm-shead"><button type="button" class="adm-link" data-evr>Refresh</button></div>`;
  if (EVS.err) {
    $v.innerHTML = head + `<p class="note">${esc(EVS.err)}</p>`;
    return bindEv();
  }
  const since = Date.now() - EV_DAYS * 864e5,
    R = EVS.rows.filter(r => r[1] >= since),
    of = k => R.filter(r => r[3] === k),
    when = t => days(t),
    group = evGroup,
    few = (S, n = 3) => esc([...S].slice(0, n).join(', ') + (S.size > n ? ` +${S.size - n}` : ''));
  // "Did you know?" tips (quiz.js tipShow) are logged with the one-tap questions, their item "tip:<id>" (the sheet keeps
  // only the event kinds it knows): counted apart, out of the one-tap rates.
  const isTip = r => /^tip:/.test(String(r[5] || '')),
    // The one-tap answers of the subject on screen (rule A4; asked in every subject): the subject of the page each was
    // given on (Page, the app's address under core.js SUBJECTS hash: subjOfHash; a page of no subject, Home or About, is the
    // first subject's as it always was; the old bare address of a section that follows the subject, from before the
    // corals had a prefix, is no subject's: rule W3, its one-time migration is REE-256 step 8).
    inSubj = r => {
      const a = String(r[6] || ''),
        [S, , pre] = subjOfHash(a);
      return S === ASUBJ && (pre || !ROUTE_SUBJ.includes(a.split('/')[0]));
    },
    P = pulseRows(of('pulse').filter(r => !isTip(r) && inSubj(r))),
    pulse = pulseView(P),
    tipT = tipsView(of('pulse').filter(isTip));
  const errs = group(of('err'), r => r[4] + ' @ ' + r[5]),
    errT = errs.length
      ? `<div class="adm-tscroll"><table class="adm-tbl"><thead><tr><th>Error</th><th>Devices</th><th>Times</th><th>Last</th><th>Pages</th><th>App</th><th>Browsers</th></tr></thead><tbody>${errs
          .map(
            g =>
              `<tr><td><code>${esc(g.r[4])}</code><br><small>${esc(g.r[5])}</small></td><td class="n">${g.dev.size}</td><td class="n">${g.n}</td><td>${when(g.last)}</td><td><small>${few(g.pg)}</small></td><td><small>${few(g.av)}</small></td><td><small>${few(g.ua)}</small></td></tr>`
          )
          .join('')}</tbody></table></div>`
      : '<p class="note">No app error reported.</p>';
  const phs = group(of('photo'), r => r[4]),
    phT = phs.length
      ? `<div class="adm-tscroll"><table class="adm-tbl"><thead><tr><th>Photo</th><th>Devices</th><th>Times</th><th>Last</th><th>Browsers</th></tr></thead><tbody>${phs
          .map(g => {
            const p = Object.hasOwn(PHOTOS, g.k) ? PHOTOS[g.k] : null;
            return `<tr><td>${p ? `<button type="button" class="adm-link" data-zf="${esc(g.k)}" data-g="${esc(p.genus)}">${uname(p.genus)}</button> ` : ''}<code>${esc(g.k)}</code></td><td class="n">${g.dev.size}</td><td class="n">${g.n}</td><td>${when(g.last)}</td><td><small>${few(g.ua)}</small></td></tr>`;
          })
          .join('')}</tbody></table></div>`
      : '<p class="note">No photo failed to load.</p>';
  const sy = group(of('sync'), r => r[4]),
    syT = sy.length
      ? `<div class="adm-tscroll"><table class="adm-tbl"><thead><tr><th>Save problem</th><th>Devices</th><th>Times</th><th>Last</th><th>Last try</th></tr></thead><tbody>${sy
          .map(
            g =>
              `<tr><td><code>${esc(g.k)}</code></td><td class="n">${g.dev.size}</td><td class="n">${g.n}</td><td>${when(g.last)}</td><td><small>${esc(g.r[5] || '')}</small></td></tr>`
          )
          .join('')}</tbody></table></div>`
      : '<p class="note">No failed save while online.</p>';
  // Requests from an old app version ('old' events), and devices on a replaced version with their id and version
  // (Code.gs behind_): who, how often, last seen.
  const od = group(of('old'), r => r[4] + '|' + r[2]),
    oldT = od.length
      ? `<div class="adm-tscroll"><table class="adm-tbl"><thead><tr><th>Request</th><th>Device</th><th>App</th><th>Times</th><th>Last</th></tr></thead><tbody>${od
          .map(
            g =>
              `<tr><td><code>${esc(g.r[4])}</code></td><td><code>${esc(g.r[2] || '')}</code></td><td>${esc(g.r[8] || '')}</td><td class="n">${g.n}</td><td>${when(g.last)}</td></tr>`
          )
          .join('')}</tbody></table></div>`
      : '<p class="note">None.</p>';
  // Load times ('load' events, one a visit): the newest 40, and the median of each column.
  const LD = of('load')
      .map(r => {
        let d = {};
        try {
          d = JSON.parse(r[7] || '{}');
        } catch (e) {}
        return {...d, t: r[1], pop: String(r[4] || '').replace(/^.*-/, ''), ua: r[9]};
      })
      .slice(0, 40),
    sec = x => (typeof x === 'number' ? x.toFixed(1) + ' s' : ''),
    qw = x => (typeof x.q1 === 'number' && typeof x.qo === 'number' ? Math.max(0, x.q1 - x.qo) : ''),
    med = L => {
      const V = L.filter(x => typeof x === 'number').sort((a, b) => a - b);
      return V.length ? V[Math.floor(V.length / 2)] : '';
    },
    ldT = LD.length
      ? `<div class="adm-tscroll"><table class="adm-tbl"><thead><tr><th>When</th><th>Browser</th><th>Line</th><th>First page</th><th>Quiz photo</th><th>Downloaded</th><th>Cache</th><th>Saver</th><th>Installed</th><th>Theme</th><th>Server</th><th>Next</th></tr></thead><tbody><tr><td>Median</td><td></td><td class="n">${med(LD.map(x => x.bps))} kbit/s</td><td class="n">${sec(med(LD.map(x => x.t0)))}</td><td class="n">${sec(med(LD.map(qw)))}</td><td class="n">${med(LD.map(x => x.kb))} KB</td><td></td><td></td><td></td><td></td><td></td><td></td></tr>${LD.map(
          x =>
            `<tr><td>${when(x.t)}</td><td><small>${esc(x.ua || '')}</small></td><td class="n">${x.bps ? esc(x.bps) + ' kbit/s' : ''}</td><td class="n">${sec(x.t0)} <small>${esc(x.p0 || '')}</small></td><td class="n">${sec(qw(x))}</td><td class="n">${esc(x.kb ?? '')} KB</td><td>${x.sw ? 'yes' : ''}</td><td>${x.sv ? 'yes' : ''}</td><td>${x.st ? 'yes' : ''}</td><td>${esc(x.th || '')}</td><td>${esc(x.pop)}</td><td><small>${esc(x.nx || '')}</small></td></tr>`
        ).join('')}</tbody></table></div>`
      : '<p class="note">None yet.</p>';
  $v.innerHTML =
    head +
    kpis([
      ['One-tap answers', P.filter(x => x.ans).length],
      ['App errors', of('err').length],
      ['Photos not loaded', of('photo').length],
      ['Failed saves', of('sync').filter(r => !saveBack(r)).length],
      ['Old app versions', of('old').length],
      ['Visits timed', of('load').length],
      ['Installed app', LD.filter(x => x.st).length + ' / ' + LD.length]
    ]) +
    `<div class="adm-sgrid adm-ev">
    <section class="adm-scard wide adm-pulse"><h3>One-tap questions · ${EV_DAYS} days</h3>${pulse}</section>
    <section class="adm-scard"><h3>Did you know? tips · ${EV_DAYS} days</h3>${tipT}</section>
    <section class="adm-scard wide"><h3>App errors</h3>${errT}</section>
    <section class="adm-scard"><h3>Photos that did not load</h3>${phT}</section>
    <section class="adm-scard"><h3>Saves that failed</h3>${syT}</section>
    <section class="adm-scard"><h3>Old app versions</h3>${oldT}</section>
    <section class="adm-scard wide"><h3>Load times</h3>${ldT}</section>
    </div>`;
  bindEv();
}
function bindEv() {
  const r = $v.querySelector('[data-evr]');
  if (r) r.onclick = () => loadEvents(true).then(() => cur === 'inbox/todo/errors' && renderEvents());
  $v.querySelectorAll('[data-zf]').forEach(b => (b.onclick = () => zoom(b.dataset.g, b.dataset.zf)));
}
// To do › Alerts: the Alerts tab's lines of the last EV_DAYS days, newest first, as Errors reads the Events tab, counted
// by kind (the start of each line, as Code.gs writes it). Read-only: nothing here changes the sheet.
const ALERT_KINDS = [
  ['Limits reached', /^limit reached: /],
  ['Photos of another unit', /^photos not of the unit shown: /],
  ['Left out, signed in', /^left out of the statistics: /]
];
function renderAlerts() {
  status();
  if (!ALS) {
    $v.innerHTML = '<p class="note">Loading…</p>';
    loadAlerts().then(() => cur === 'inbox/todo/alerts' && renderAlerts());
    return;
  }
  const head = `<div class="adm-shead"><button type="button" class="adm-link" data-alr>Refresh</button></div>`;
  if (!INF) loadInfra().then(() => cur === 'inbox/todo/alerts' && renderAlerts());
  if (ALS.err) {
    $v.innerHTML = head + `<p class="note">${esc(ALS.err)}</p>`;
    return bindAlerts();
  }
  const since = Date.now() - EV_DAYS * 864e5,
    R = ALS.rows.filter(r => r[0] >= since),
    kind = r => ALERT_KINDS.findIndex(([, re]) => re.test(r[1])),
    other = R.filter(r => kind(r) < 0).length;
  $v.innerHTML =
    head +
    infraCard() +
    kpis([...ALERT_KINDS.map(([t], i) => [t, R.filter(r => kind(r) === i).length]), ...(other ? [['Other', other]] : [])]) +
    (R.length
      ? `<div class="adm-tscroll"><table class="adm-tbl adm-alerts"><thead><tr><th>When</th><th>Alert · ${EV_DAYS} days</th></tr></thead><tbody>${R.map(
          r => `<tr><td>${clock(r[0])}</td><td><code>${esc(r[1])}</code></td></tr>`
        ).join('')}</tbody></table></div>`
      : `<p class="note">No alert in ${EV_DAYS} days.</p>`);
  bindAlerts();
}
function bindAlerts() {
  const r = $v.querySelector('[data-alr]');
  if (r)
    r.onclick = () => {
      sheetDrop('infra');
      INF = null;
      Promise.all([loadAlerts(true), loadInfra()]).then(() => cur === 'inbox/todo/alerts' && renderAlerts());
    };
}
// The infrastructure numbers to watch before the platform outgrows its free tiers (docs/PAGES.md "Infrastructure
// health"), the card above the Alerts list: the sheet's cells against Google's 10 million, the Answers tab, the slowest
// operations of the Timings tab (their 90th percentile against 5 s, Code.gs TIM.SLOW), and the pCloud backup's
// age. Code.gs readInfra_: counts, fixed tab names and times only. Admin token only. A row past 70 % of its limit is
// flagged (the same as tools/health.py and tools/brief.py: tests/infra.test.js). The Pages site's size and R2's storage
// are not in the sheet: they come from GitHub with the same token (the tree of main, as tools/health.py sums it, and
// tools/infra.json, R2's figure measured by hand).
const INFRA = {WARN: 0.7, SLOW: 5000, BACKUP_DAYS: 8};
const infraFmt = (u, n) => (u === 'ms' ? (n / 1000).toFixed(1) + ' s' : n >= 1e5 ? (n / 1e6).toFixed(2) + ' M' : String(n));
// The row of old app shells (Code.gs idformSeen_): the requests per Manila day that lack a switched subject in their idform,
// of all those that carry units, today and over the last 14 days, since the day the count began. Not a limit: no share, and
// no warning (any old request in the 14 days is what the waiting window of the unit-id switches waits on).
function infraOldApps(I, now) {
  const day = ms => new Date(ms + 288e5).toISOString().slice(0, 10),
    today = day(now),
    first = I.since ? day(I.since) : null,
    from = day(now - 13 * 864e5),
    sum = rows => rows.reduce((a, d) => [a[0] + d.old, a[1] + d.new], [0, 0]),
    t = sum(I.days.filter(d => d.day === today)),
    w = sum(I.days.filter(d => d.day >= from)),
    n = x => `${x[0]} old of ${x[0] + x[1]}`;
  return {
    label: 'Old apps',
    text: first ? `${n(t)} today · ${n(w)} in 14 days · counting since ${first}` : 'no request counted yet',
    share: null,
    warn: false
  };
}
// Rows of the card from a readInfra reply: {label, text, share (of the limit, null when there is none), warn}.
function infraRows(j, now) {
  const C = j.cells || {},
    A = j.answers || {},
    lim = C.limit || 1e7,
    row = (label, text, share, warn) => ({label, text, share, warn: warn === undefined ? share > INFRA.WARN : warn}),
    out = [
      row('Sheet cells', `${infraFmt('cells', C.total || 0)} of ${infraFmt('cells', lim)} · ${C.tabs || 0} tabs`, (C.total || 0) / lim),
      row('Answers tab', `${A.rows || 0} rows × ${A.cols || 0} columns · ${infraFmt('cells', A.cells || 0)} cells`, (A.cells || 0) / lim)
    ];
  ((j.tim || {}).ops || [])
    .slice(0, 3)
    .forEach(o => out.push(row('p90 ' + o.op, `${infraFmt('ms', o.p90)} · ${o.n} calls, ${(j.tim || {}).days} days`, o.p90 / INFRA.SLOW)));
  const I = j.idform;
  if (I && Array.isArray(I.days)) out.push(infraOldApps(I, now));
  const B = j.backup || {},
    days = B.saved ? (now - B.saved) / 864e5 : null;
  out.push(
    days === null
      ? row('pCloud backup', B.last ? String(B.last.text).slice(0, 80) : 'none logged', null, !!B.last)
      : row('pCloud backup', `saved ${days < 1 ? 'today' : Math.floor(days) + ' days ago'}`, null, days > INFRA.BACKUP_DAYS)
  );
  return out;
}
// The published site's size from the tree of main (GitHub's git/trees reply) and .gitattributes: the blobs the deploy keeps,
// before minifying; null when the tree is cut short (tools/health.py pages_size does the same).
function infraPagesSize(tree, attrs) {
  if (!tree || tree.truncated || !Array.isArray(tree.tree)) return null;
  const dirs = [],
    files = [];
  String(attrs || '')
    .split('\n')
    .forEach(l => {
      const p = l.trim().split(/\s+/);
      if (p[0][0] === '/' && p.slice(1).includes('export-ignore')) (p[0].endsWith('/') ? dirs : files).push(p[0].slice(1));
    });
  return tree.tree.reduce(
    (n, e) => (e.type === 'blob' && !dirs.some(d => e.path.startsWith(d)) && !files.includes(e.path) ? n + (e.size || 0) : n),
    0
  );
}
const infraGB = n => (n >= 1e8 ? (n / 1e9).toFixed(2) + ' GB' : Math.round(n / 1e6) + ' MB');
// The two rows that do not come from the sheet: Pages' 1 GB and R2's 50 GB (10^9 bytes a GB, as tools/health.py LIMITS);
// pages: bytes or null (not read), hand: tools/infra.json's object or null.
function infraRepoRows(pages, hand, now) {
  const row = (label, text, share) => ({label, text, share, warn: share !== null && share > INFRA.WARN}),
    r = (hand || {}).r2 || {},
    age = Math.floor((now - Date.parse(r.at)) / 864e5);
  return [
    typeof pages === 'number'
      ? row('Pages site', `${infraGB(pages)} of ${infraGB(1e9)}`, pages / 1e9)
      : row('Pages site', 'not read', null),
    typeof r.bytes === 'number'
      ? row(
          'R2 storage',
          `${infraGB(r.bytes)} of ${infraGB(5e10)} · by hand ${r.at}${age > 30 ? `, ${age} days old: measure again` : ''}`,
          r.bytes / 5e10
        )
      : row('R2 storage', 'to measure by hand (tools/infra.json)', null)
  ];
}
let INF = null;
const infraRepo = () =>
  Promise.all([
    gh(`/git/trees/${BRANCH}?recursive=1`).catch(() => null),
    ghFile('.gitattributes').catch(() => null),
    ghFile('tools/infra.json').catch(() => null)
  ]).then(([tree, attrs, hand]) => {
    let h = null;
    try {
      h = hand && JSON.parse(hand.text);
    } catch (e) {}
    return infraRepoRows(infraPagesSize(tree, attrs && attrs.text), h, Date.now());
  });
function loadInfra() {
  if (INF) return Promise.resolve(INF);
  if (!TOKEN) return Promise.resolve((INF = {err: 'Needs the GitHub token'}));
  return sheetRead('infra', fresh =>
    Promise.all([
      sheetFetch(SYNC_URL, {method: 'POST', body: JSON.stringify({readInfra: 1, token: TOKEN})})
        .then(r => r.json())
        .catch(() => null),
      infraRepo()
    ]).then(([j, repo]) => {
      if (!fresh()) return INF;
      return (INF = !j
        ? {err: 'Offline', rows: repo}
        : j.ok
          ? {rows: [...infraRows(j, Date.now()), ...repo]}
          : {err: 'Not available', rows: repo});
    })
  );
}
const infraCard = () =>
  !INF
    ? ''
    : (INF.err ? `<p class="note">Infrastructure: ${esc(INF.err)}</p>` : '') +
      (INF.rows
        ? `<div class="adm-tscroll"><table class="adm-tbl adm-infra"><thead><tr><th>Infrastructure</th><th>Now</th><th>Limit</th></tr></thead><tbody>${INF.rows
            .map(
              r =>
                `<tr${r.warn ? ' class="adm-warn"' : ''}><td>${esc(r.label)}</td><td>${esc(r.text)}</td><td>${r.share === null ? '' : Math.round(r.share * 100) + '%'}${r.warn ? ' !' : ''}</td></tr>`
            )
            .join('')}</tbody></table></div>`
        : '');
// Triage: only what needs the admin's eye. 1) photos flagged on the site, with where they were seen;
// 2) Featured photos rated Poor. Views without the admin's own Featured pick are not a task: the automatic pick is fine.
// The fish reports: a report from a fish question names a teaching id (t01) and remote iNaturalist photos (fi…), none in
// the coral photo registry. The files its SUBJECTS admin files name (fish.json, fish-photos.json and fish-game.json: the
// curated photos on R2) are read once, when To do first shows,
// into FISHA (reports.js repReg: its units, its photos each with the unit showing it, its slate as the app's UNITS slate,
// a report's unit to its family's page and its photos for Attach, its IMR sub-entries' names).
// Subject S's files (SUBJECTS admin files) read into its registry (reports.js repReg); null when a file it names is missing.
const unitRead = S => {
  const W = (S && S.admin.files) || {},
    k = ['f', 'ph', 'gm'].filter(x => W[x]);
  return Promise.all(k.map(x => readContent(S, W[x]))).then(L => {
    const J = Object.fromEntries(k.map((x, i) => [x, L[i]]));
    return !W.f || k.some(x => !J[x]) || (W.ph && !J.ph.photos) ? null : unitBuild(S, J);
  });
};
// A registry of subject S from its files as read (J: f, ph, gm) under the published curation (SAVED: the content editor's
// structure and text in force, as the app and unitRpl lay them over the file). raw, the files as read, for the units of the
// sheet's replay (unitsOf, unitRpl); cur, the curation it was built under (a Publish builds it again: rebase).
const unitBuild = (S, J) => {
  const R = repReg(J.f, J.ph, J.gm, unitRankOf(S), S, SAVED);
  if (R) Object.assign(R, {raw: J, cur: SAVED});
  return R;
};
// The registries read again under the published curation after it changed (a Publish, the base another tab's Publish or a
// rebase put in): each built again from its files as read; FISHA is the tree subject in force's.
function unitRefresh() {
  SUBJECTS.forEach(S => {
    const R = UNITA[S.id];
    if (R && R.raw && R.cur !== SAVED) UNITA[S.id] = unitBuild(S, R.raw);
    if (S === FISHS && UNITA[S.id]) FISHA = UNITA[S.id];
  });
}
// The tree subject in force's (FISHS: FISHA is its registry in UNITA).
const fishAdmin = () => unitAdmin(FISHS);
// A family's page (Photos › Tree) under the prefix of the tree subject in force (FISHS, above), or of another subject S.
const famHref = (id, S = FISHS || ASUBJ) => '#' + S.hash + TREE + '/' + encodeURIComponent(id);
// Every subject with sheets at several ranks (a third subject's reports too), read once one of its
// reports or flags shows (unitAdmin), its registry by subject id (UNITA): its reports' photos, with their credits and the
// identification they carry, keep their source (a remote original stays remote); its units' names; Attach. The tree
// subject in force's is FISHA too; its tiles carry the photo tools (fishRepTile), another's none (unitTile): fishTile's
// act on the part of the subject in force.
const UNITA = {},
  UNITP = {};
function unitAdmin(S) {
  if (!S) return Promise.resolve();
  return (UNITP[S.id] =
    UNITP[S.id] ||
    unitRead(S)
      .then(R => {
        if (!R) return;
        UNITA[S.id] = R;
        if (S === FISHS) FISHA = R;
        if (cur === 'inbox/todo/reports' || cur === 'inbox/todo/all') render();
      })
      .catch(() => {}));
}
// Subject S's registry once read, else null.
const unitRegOf = S => (S && UNITA[S.id]) || null;
// reg: begin
// The registry (docs/reviews/2026-11-19-admin-one-engine.md §4, step 3): every subject's units and photos through one
// door, in one shape (reports.js repReg's: gen, ph, slate, fam, spid, spg, imr, groups, spu), whatever its data, so a page
// reads any subject alike. The one difference, how a registry is read from the shape of a subject's data, is decided here
// and nowhere else, by the shape the subject declares (SUBJECTS flat, rule S1): a flat subject's from its data.json, read
// at the admin's start (DATA), with its genus pages' photos under the draft (reports.js flatReg; built once per draft
// state, kept with the photos' memos: MEMO); any other's from its files (SUBJECTS admin files), read once a page asks
// (unitAdmin; the object UNITA holds). Until the flat data is a tree file too (the study's §6 b).
// reg(S): the registry, or null while its files are on their way; regLoad(S) reads them (at once for a flat subject); a
// page draws again once they are in, when reg(S) holds them (unitAdmin keeps its promise: a file missing never loops).
// regRec(S, n): unit n's record for a pair's start (pairPrior: look, fam, forms): a flat subject's genus record, else a
// genus of its extra part (the bonus genera), else none; another subject's as its game builds its units (fishUnitRec, by
// its genus prefix). Pairs and the Heatmap read it.
const reg = S =>
    !S ? null : S.flat ? (DATA ? (MEMO['reg|'] = MEMO['reg|'] || flatReg(DATA, photos, slateOf(DATA))) : null) : unitRegOf(S),
  regLoad = S => (reg(S) ? Promise.resolve() : unitAdmin(S)),
  regRec = (S, n, R = reg(S)) =>
    S.flat ? (R && (R.gen[n] || (R.extra || {})[n])) || {look: []} : fishUnitRec(R, n, (S.sheets || {}).genus);
// reg: end
// A photo of another subject unitAdmin read (not FISHS's: fishRepTile): {S, p}, else null.
const unitPhOf = f => {
  const S = SUBJECTS.find(x => x !== FISHS && UNITA[x.id] && UNITA[x.id].ph[f]);
  return S ? {S, p: UNITA[S.id].ph[f]} : null;
};
// repunit: begin
// A unit's name in a report, as uname labels it (core.js unitLabel): a coral genus in italics with its page link; a fish
// family by its name, upright, a fish genus in italics, a fish species unit (s:s091) by its scientific name in italics
// (FA.spu), each with its family's page once the fish data are read (fishAdmin).
// bare: without the subject's name after it (a page that is that subject's already: its Stops). S0: the report's subject
// (a unit id two subjects' prefixes fit: reports.js repCtx), else the unit's (unitSubj); its family's page only when the
// subject has the family pages (Photos › Tree).
const repUnit = (x, bare, S0) => {
  const S = S0 && S0.sheets ? S0 : unitSubj(x);
  if (!S || !S.sheets) return `<a class="adm-gen" href="${esc(genusHref(x))}">${uname(x)}</a>`;
  const R = unitRegOf(S),
    sp = R && R.spu && R.spu[x],
    fam = R && hasPage(S, TREE) && (R.fam[x] || (sp && sp.family)),
    nm = uname(x, S);
  // its family's page, or its own node when the subject's units are narrower than the tree's families (a sea-slug genus)
  return `${fam ? `<a class="adm-gen" href="${esc(famHref(unitRankOf(S) === S.rank ? fam : x, S))}">${nm}</a>` : nm}${bare ? '' : ` <small>(${esc(S.name.toLowerCase())})</small>`}`;
};
// repunit: end
// A unit's name as repUnit says it, without its page link (inside a link of its own: a pair's Compare page).
const repName = x => repUnit(x, true).replace(/<\/?a\b[^>]*>/g, '');
// A coral photo's tile outside its genus page (To do's reports and flags, Health's photos everyone misses): its genus
// page's tile (tile0) with every tool it has there, without the drag handle, its genus first; bound by bindTiles,
// bindF and bindQ as on the genus page. o: {lead (after the genus), cap (caption last), extra (more actions)}. null for a
// photo on no genus page.
function coralRepTile(f, g0, o = {}) {
  const n = (PHOTOS[f] || {}).genus || g0,
    q = GX(n) && [...photos(n), ...pending(n)].find(x => x.f === f);
  if (!q) return null;
  const cv = coverOf(n);
  SHOWN_COVER = cv && cv.f;
  return tile0(n, q, viewOf(n, q), {cls: hidden(n, q) ? 'is-hidden' : '', extra: o.extra || ''})
    .replace('<figure class="adm-tile', `<figure data-g="${esc(n)}" class="adm-tile`)
    .replace(GRIP, '')
    .replace('<figcaption>', `<figcaption><a class="adm-gen" href="${esc(genusHref(n))}">${uname(n)}</a>${o.lead || ''}`)
    .replace('</figcaption>', `${o.cap || ''}</figcaption>`);
}
// A fish photo's tile outside its family's page (To do's reports and flags, Health): fishTile, with every tool its
// family's page gives it, its family's name first and Open in Tree. Whether it is in play, featured or its
// family's cover: as its family's page reads them (fuFam, once per draft). The family pages' data (fishLoad(true)) are
// read once a page shows one; until then the tile has Remove. o: {flag, cap, extra}, as fishTile's.
function fishRepTile(fp, o = {}) {
  const f = fp.f,
    lead0 = fam => `${fam ? repUnit(fam, true) + ' ' : ''}${fp.t ? `<small><i>${esc(fp.t)}</i></small> ` : ''}`;
  if (!FISHC || !FISHC.plays) {
    FT_LOAD = FT_LOAD || fishLoad(true).then(() => render());
    return fishTile(fp, {...o, sid: fp.sp, fam: fp.entry, lead: lead0(fp.entry), open: true});
  }
  // Its species: the one it is in play for (a photo moved with Not this and added under its corrected species, maybe in
  // another family), else its record's; its family: that species', else the record's.
  const F = DRAFT[TK] || {},
    sid = F.add && F.add[f] && treePhotoOn(F, f, F.add[f]) ? F.add[f] : fp.sp,
    fam = fishFamOf(sid) || fp.entry,
    lead = lead0(fam),
    u = (FISHC.units || []).find(x => x.id === fam),
    e = u && fuFamM(u),
    row = e && e.rows[sid],
    fi = row ? row.feat.findIndex(x => x.f === f) : -1,
    rec = row && [...row.feat, ...row.rest].find(x => x.f === f);
  return fishTile(rec || fp, {
    ...o,
    sid,
    fam,
    lead,
    open: true,
    play: !!rec,
    st: fi >= 0 ? {num: fi + 1} : {},
    cover: e && e.cover,
    picked: e && e.k.cover
  });
}
// A photo of another subject with sheets at several ranks (unitPhOf): the photo (Enlarge: its unit, species, credits and
// observation), its unit, the species it is identified as, its source, rights and credits. No tool: fishTile's act on
// FISHS's part of curation.json (docs/ROADMAP.md "More subjects": its photo pages are not built yet).
// o: {flag (the flag's key), cap, extra}.
const unitTile = ({S, p}, o = {}) => `<figure class="adm-tile" data-f="${esc(p.f)}"${o.flag ? ` data-fflag="${esc(o.flag)}"` : ''}>
      <button type="button" class="adm-ph" data-act="zoomx" aria-label="Enlarge"><img src="${img(p, 1)}" alt="" loading="lazy"></button>
      <figcaption>${repUnit(p.entry, true, S)} ${p.t ? `<small><i>${esc(p.t)}</i></small> ` : ''}<span class="adm-src o-${origin(p)}">${esc((S.admin.origins.find(y => y[0] === origin(p)) || [, , origin(p)])[2])}</span>${rightsTag(p)}${nameTag(p, S)}${p.a ? `<small class="adm-where">${esc(p.a)}</small>` : ''}${o.cap || ''}</figcaption><div class="adm-acts">${o.extra || ''}</div></figure>`;
// tile build: begin
// The Done button of a flagged photo's tile: one for every registry (the flag's handler binds it, renderTriage).
const TILE_DONE = '<button type="button" class="adm-tdone" data-act="tdone">Done</button>';
// A photo's tile outside its page, one door for every subject (docs/reviews/2026-11-19-admin-one-engine.md §5 step 8, Dup-8):
// To do's reports and flags, Health's photos everyone misses. repTile(f, o) finds the registry that holds photo f and draws its
// tile there, with every tool of its page, or gives null when no tile can be drawn (the caller draws the photo alone);
// repBind(scope) binds the tools of the tiles in scope. The tile itself is one frame (tileFrame) filled by the tile of the
// photo's own page: the corals' genus page tile (tile) or the tree subjects' family page tile (fishTile). o: {unit (the
// photo's unit, when the caller knows it), p (its record, when the caller has it), flag (the key of the flag it comes from:
// the tools that take the photo out also clear it), where (the words of where it was seen), cap (its caption's last words),
// done (the Done button)}. What differs between registries is a builder in TILE_BUILD, tried in the order listed; the last
// holds any photo it is asked for: `tree` (the tree subject in force's registry: fishRepTile), `read` (another tree subject's,
// read only: unitTile, no tool yet) and `flat` (the corals': coralRepTile). A builder's members, the same in all:
//   has(f)         whether its registry holds photo f
//   tile(f, o)     the tile, or null
//   bind(scope)    the tools of its tiles in scope
// Never a test on which subject: a builder knows only the registry it reads.
const TILE_BUILD = {
    tree: {
      has: f => !!(FISHA && FISHA.ph[f]),
      tile: (f, o) =>
        fishRepTile(o.p || FISHA.ph[f], {
          flag: o.flag,
          cap: o.where || o.cap,
          extra: o.done ? TILE_DONE : ''
        }),
      bind: scope => bindFishTiles(scope)
    },
    read: {
      has: f => !!unitPhOf(f),
      tile: (f, o) =>
        unitTile(unitPhOf(f), {
          flag: o.flag,
          cap: o.where || o.cap,
          extra: o.done ? TILE_DONE : ''
        }),
      bind: () => {}
    },
    flat: {
      has: () => true,
      tile: (f, o) =>
        coralRepTile(f, o.unit, {
          lead: o.where,
          cap: o.cap,
          extra: o.done ? TILE_DONE : ''
        }),
      bind: scope => {
        bindTiles(scope, t => t.dataset.g);
        bindF(scope);
        bindQ();
      }
    }
  },
  repTile = (f, o = {}) => TILE_BUILD[['tree', 'read'].find(k => TILE_BUILD[k].has(f)) || 'flat'].tile(f, o),
  repBind = scope => Object.values(TILE_BUILD).forEach(B => B.bind(scope));
// tile build: end
// "Attach a photo" on a report that carries none: the photos of its unit (a unit picker first when it names none) to
// pick from; the photo picked shows on the report with its tools. Kept in this tab only (REP_ATT, by report id), never
// saved. REP_PICK: the reports whose picker is open, with the unit picked there.
const REP_ATT = {},
  REP_PICK = {},
  REP_OPEN = {}; // Done or Dismissed unfolded, kept across redraws
// The photos of a unit for the picker: a coral genus's live photos; a unit of a subject with sheets at several ranks, the
// photos of its family in that subject's registry R (unitAdmin), those of its species or genus when it names one.
function repUnitPhotos(u, R) {
  if (!R) return GX(u) ? photos(u) : [];
  const fam = R.fam[u],
    L = (fam && R.gen[fam] && R.gen[fam].views.wide) || [],
    sid = R.spid[u],
    // a genus (a record of the registry's gu): its species' photos and its own genus-level ones (gl, sp its id: core.js treeGlOf)
    M = sid ? L.filter(p => p.sp === sid) : (R.gu || {})[u] ? L.filter(p => R.spg[p.sp] === u || treeGlOf(p) === u) : L;
  return M.length ? M : L;
}
function repPicker(c, S) {
  const P = REP_PICK[c.id],
    u = c.unit || (typeof P === 'object' && P.unit) || '',
    R = unitRegOf(S),
    units = S.admin.cur
      ? R
        ? Object.values(R.gen)
            .map(g => [g.id, g.name])
            .sort((a, b) => a[1].localeCompare(b[1]))
        : []
      : Object.keys(DATA.gen)
          .sort()
          .map(n => [n, unameT(n)]);
  if (S.admin.cur && !R) unitAdmin(S);
  const sel = c.unit
    ? ''
    : `<select data-rpunit aria-label="${esc(cap1(S.one))}"><option value="">${esc(cap1(S.one))}</option>${units.map(([id, nm]) => `<option value="${esc(id)}"${id === u ? ' selected' : ''}>${esc(nm)}</option>`).join('')}</select>`;
  const L = u ? repUnitPhotos(u, S.admin.cur ? R : null) : [];
  return `<div class="adm-reppick">${sel}${L.length ? `<div class="adm-reppgrid">${L.map(p => `<button type="button" class="adm-ph" data-rpf="${esc(p.f)}" title="${esc(p.t || '')}"><img src="${img(p, 1)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}</div>`;
}
function bindRepAttach() {
  $v.querySelectorAll('[data-ratt]').forEach(
    b =>
      (b.onclick = () => {
        const id = b.closest('[data-rep]').dataset.rep;
        if (REP_PICK[id]) delete REP_PICK[id];
        else REP_PICK[id] = true;
        render();
      })
  );
  $v.querySelectorAll('[data-rpunit]').forEach(
    s =>
      (s.onchange = () => {
        REP_PICK[s.closest('[data-rep]').dataset.rep] = s.value ? {unit: s.value} : true;
        render();
      })
  );
  $v.querySelectorAll('[data-rpf]').forEach(
    b =>
      (b.onclick = () => {
        const id = b.closest('[data-rep]').dataset.rep;
        REP_ATT[id] = b.dataset.rpf;
        delete REP_PICK[id];
        render();
      })
  );
}
// To do › Out of the presence rule (the rule stays strict and the admin sorts these photos) and To do › Share-alike
// (share-alike photos already on the site are never removed automatically; same actions). Remove = the × of every photo
// (ACT.remove: out for good, from every genus, game and candidate list, and imports skip it; no confirmation, Undo
// works, the Tree's Removed list puts it back); Keep = an exception accepted for good (curation.json seen '<key>:f'); Remove all asks first (rule A2: bulk), then
// excludes each photo, one Undo step each. Kept: a subsection at the bottom of the section, folded (its count shown), its
// photos out of the count and of Remove all; Keep is pressed there, a click un-keeps (back to the list to handle).
// One section per key; its attributes carry the key (data-rule, data-ruleall, data-rulekept, data-rulesec; data-sa…).
const DECIDE = {
  rule: {
    title: 'Out of the presence rule',
    label: 'Out of rule',
    list: () => outOfRuleList(),
    kept: () => ruleKeptList(),
    ask: n => `Remove ${n} photo${n === 1 ? '' : 's'} out of the presence rule?`
  },
  sa: {
    title: 'Share-alike',
    label: 'Share-alike',
    list: () => saList(),
    kept: () => saKeptList(),
    ask: n => `Remove ${n} share-alike photo${n === 1 ? '' : 's'}?`
  }
};
const decActs = (k, kept) =>
  `<span class="adm-qseg" role="group" aria-label="${DECIDE[k].label}"><button type="button" data-${k}="exclude" title="Remove">Remove</button><button type="button" data-${k}="keep" title="Keep" aria-pressed="${kept}">Keep</button></span>`;
const DECIDE_OPEN = {}; // a Kept subsection unfolded, kept across redraws
const decSec = (k, tile) => {
  const L = DECIDE[k].list(),
    K = DECIDE[k].kept(),
    grid = (M, kept) =>
      `<div class="adm-grid adm-qgrid adm-${k}q">${M.map(p => tile(p, decActs(k, kept) + '<a class="chip" href="' + esc(genusHref(p.genus)) + '">Open ' + esc(ASUBJ.one) + '</a>', `<span class="adm-src view">${esc((VIEWS.find(x => x[0] === p.fv) || [, p.fv])[1])}</span>${srcTag(p)}`)).join('')}</div>`;
  if (!L.length && !K.length) return '';
  return `<div class="adm-qhead adm-tdhead" data-${k}sec><h2>${DECIDE[k].title} <small>${L.length}</small></h2>${L.length ? `<button type="button" class="adm-fchip plain" data-${k}all title="Remove all">Remove all</button>` : ''}</div>${L.length ? grid(L, false) : ''}${
    K.length
      ? `<details class="adm-rulekept" data-${k}kept${DECIDE_OPEN[k] ? ' open' : ''}><summary>Kept <small>${K.length}</small></summary>${grid(K, true)}</details>`
      : ''
  }`;
};
function bindDecide(k) {
  $v.querySelectorAll(`.adm-${k}q [data-${k}]`).forEach(
    b =>
      (b.onclick = () => {
        const t = b.closest('[data-f]'),
          f = t.dataset.f;
        if (b.dataset[k] === 'exclude') return ACT.remove(t.dataset.g, f);
        const S = {...(DRAFT.seen || {})};
        if (S[k + ':' + f]) delete S[k + ':' + f];
        else S[k + ':' + f] = 1;
        DRAFT.seen = S;
        if (!Object.keys(S).length) delete DRAFT.seen;
        saveDraft();
        render();
      })
  );
  const kd = $v.querySelector(`[data-${k}kept]`);
  if (kd) kd.ontoggle = () => (DECIDE_OPEN[k] = kd.open);
  const all = $v.querySelector(`[data-${k}all]`);
  if (all)
    all.onclick = () => {
      const L = DECIDE[k].list();
      if (!L.length || !confirm(DECIDE[k].ask(L.length))) return;
      QUIET = true;
      try {
        L.forEach(p => ACT.remove(p.genus, p.f));
      } finally {
        QUIET = false;
      }
      render();
      toast(`${L.length} removed. Undo (Ctrl+Z) brings them back one at a time, or the Tree's Removed lists.`);
    };
}
function renderTriage() {
  status();
  // The photos flagged on the site for the subject on screen (flagsOf): a coral one with its genus, a photo of a subject
  // with its own part of the curation (fish) by its photo (fl.file) and unit, once its data is read (fishAdmin).
  const F = flagsOf(DRAFT),
    own = !ASUBJ.admin.cur,
    flagged = flagsOpen(DRAFT).map(([f]) => ({...((own && PHOTOS[f]) || {genus: F[f].genus || '?'}), f, fl: F[f]}));
  if (!own && flagged.length && !unitRegOf(ASUBJ)) unitAdmin(ASUBJ);
  const when = t => {
    try {
      return dateText(t, 'dmhm');
    } catch (e) {
      return '';
    }
  };
  const tile = (p, acts, cap) => `<figure class="adm-tile" data-f="${esc(p.f)}" data-g="${esc(p.genus)}">
      <button type="button" class="adm-ph" data-act="zoomx" aria-label="Enlarge">${PHOTOS[p.f] ? `<img src="${img(p, 1)}" alt="" loading="lazy">` : '<span class="none">missing</span>'}</button>
      <figcaption><a class="adm-gen" href="${esc(genusHref(p.genus))}">${uname(p.genus)}</a>${cap}</figcaption><div class="adm-acts">${acts}</div></figure>`;
  // A flagged photo: where it was seen, and every tool of its page (the door repTile: a coral photo's genus page, often flagged
  // for its zoom level, a tree subject's family page; those that take it out of play also clear the flag), plus Done; Undo takes
  // any back. A photo whose data are missing: the corals' with Poor and Done, another subject's Done only.
  const flagTile = p => {
    const where = `<small class="adm-where">${esc(p.fl.where || '')} · ${esc(when(p.fl.at))}</small>`;
    return (
      repTile(own ? p.f : p.fl.file || p.f, {unit: p.genus, flag: p.f, where, done: true}) ||
      (own
        ? tile(
            p,
            `<button type="button" data-act="tpoor">Poor</button>${TILE_DONE}`,
            `<span class="adm-src view">${esc((VIEWS.find(x => x[0] === p.fl.view) || [, p.fl.view || ''])[1])}</span>${where}`
          )
        : `<figure class="adm-tile" data-f="${esc(p.f)}"><span class="adm-ph none">missing</span><figcaption>${p.fl.unit ? repUnit(p.fl.unit, false, ASUBJ) : ''}${where}</figcaption><div class="adm-acts">${TILE_DONE}</div></figure>`)
    );
  };
  // A reported photo: every tool of its page, like a flagged one (the door repTile; a coral photo on no genus page, the photo alone).
  const reportTile = (f, g0) => repTile(f, {unit: g0}) || tile({...(PHOTOS[f] || {}), f, genus: (PHOTOS[f] || {}).genus || g0}, '', '');
  // The reports of the subject on screen (rule A4; one about no subject on every side), by status (reports.js repsOrder):
  // a report in reports-handled.json is not in repsOf: shown nowhere on this page, whatever its status.
  const repAll = repsOf(),
    RG = repsOrder(repAll, DRAFT),
    reps = RG.open;
  // A fish report or one a fish unit, photo or page names: the fish data (fishAdmin), for its names,
  // photos and links; its photo tools need the family pages' data too (fishLoad: Not this).
  const fishy = r => {
    const c = repCtx(r);
    return (FISHS && c.subj === FISHS.id) || /^(fi\d|fb|fish-)/.test(r[10] || '');
  };
  if (!FISHA && (REPS && REPS.rows ? REPS.rows : []).some(fishy)) fishAdmin();
  // Another subject with its files (SUBJECTS admin files): its data (unitAdmin) once a report is its, or
  // names a photo no registry read so far knows (a report whose subject only its photo tells).
  {
    const rows = REPS && REPS.rows ? REPS.rows : [],
      known = f => PHOTOS[f] || (FISHA && FISHA.ph[f]) || unitPhOf(f);
    SUBJECTS.filter(S => S !== FISHS && S.admin.files && !UNITP[S.id])
      .filter(S => rows.some(r => (c => c.subj === S.id || c.photos.some(f => !known(f)))(repCtx(r))))
      .forEach(unitAdmin);
  }
  if (FISHA && !FISHC && repAll.some(r => repCtx(r, repPhotoSubj).photos.some(f => FISHA.ph[f]))) fishLoad().then(() => render());
  // The players' list, for the Journey link of a report from a player.
  if (!USERS && (REPS && REPS.rows ? REPS.rows : []).length && TOKEN)
    loadUsers().then(() => (cur === 'inbox/todo/reports' || cur === 'inbox/todo/all') && render());
  const repCard = (r, st) => {
    const c = repCtx(r, repPhotoSubj),
      S = SUBJECTS.find(x => x.id === c.subj) || ASUBJ,
      // the reports of an account deleted with its answers kept are "~deleted <id>", never verified
      gone = /^~deleted /.test(c.who),
      // a report of an archived record (Players › Archived), its open items kept as such
      arch = c.ok === 2 || !!(USERS && (USERS.archived || []).some(x => x.name === c.who)),
      // Its tools, each shown when the report carries what it needs: the reporter's Journey, the unit's admin page,
      // the page it was sent from, a photo to attach when it has none.
      u = !gone && !arch && c.who && USERS && (USERS.users || []).find(x => x.name.toLowerCase() === c.who.toLowerCase()),
      // its family's page when its subject has the family pages (Photos › Tree), its genus page for a coral
      // (its family's page; the unit's own node when its units are narrower than the tree's families: a sea-slug genus)
      fam = S.sheets && hasPage(S, TREE) && (unitRegOf(S) || {fam: {}}).fam[c.unit],
      unitHref = fam ? famHref(unitRankOf(S) === S.rank ? fam : c.unit, S) : !S.sheets && c.unit && GX(c.unit) ? genusHref(c.unit) : '',
      att = !c.photos.length && REP_ATT[c.id],
      shown = c.photos.length ? c.photos : att ? [att] : [],
      acts = ['done', 'wait', 'drop', ...(st === 'open' ? [] : ['open'])].map(k => REP_STATUS.find(x => x[0] === k)),
      bar = `<div class="adm-repbar"><span class="adm-qseg adm-lvseg adm-repst" role="group" aria-label="Status">${acts
        .map(([k, , a]) => `<button type="button" data-rst="${k}" aria-pressed="${k === st}">${a}</button>`)
        .join(
          ''
        )}</span>${u ? `<a class="chip" data-rj href="${esc('#' + (c.subj ? S.hash : lastSubj(u).hash) + 'players/list/journey/' + encodeURIComponent(u.name))}">Journey</a>` : ''}${
        unitHref ? `<a class="chip" data-ru href="${esc(unitHref)}">Open ${esc(S.one)}</a>` : ''
      }${c.page ? `<a class="chip" data-rp href="${esc('index.html' + (c.page === 'home' ? '' : '#' + c.page))}" target="_blank" rel="noopener">Open page</a>` : ''}${
        c.photos.length ? '' : `<button type="button" class="chip" data-ratt aria-expanded="${!!REP_PICK[c.id]}">Attach a photo</button>`
      }</div>`;
    return `<article class="adm-rep" data-rep="${esc(c.id)}" data-rs="${st}"><div class="adm-rephead">${gone ? '<b class="adm-repwho unv">From a removed account</b>' : arch ? `<b class="adm-repwho unv" title="${esc(c.who)}">From an archived record</b>` : `<b class="adm-repwho${c.ok ? '' : ' unv'}" title="${c.ok ? 'Verified' : 'Not verified'}">${esc(c.who || 'Anonymous')}${c.ok ? '' : ' ?'}</b>`}
      <span class="adm-repwhy">${esc(repWhyText(c, S))}</span>${c.unit ? `<span>${repUnit(c.unit, false, S)}${c.ans && c.ans !== c.unit ? ` · answered ${repUnit(c.ans, false, S)}` : ''}</span>` : ''}${c.fix ? `<span class="adm-repfix">→ ${GX(c.fix) ? uname(c.fix) : `<i>${esc(c.fix)}</i>`}</span>` : ''}
      <small class="adm-where">${esc(c.game ? 'game ' + c.mode : c.mode)}${c.page ? ` · ${esc(c.page)}` : ''} · ${esc(when(c.t))}</small></div>
      ${c.note ? `<p class="adm-repnote">${esc(c.note)}</p>` : ''}${bar}${
        shown.length ? `<div class="adm-grid adm-qgrid adm-flagged">${shown.map(f => reportTile(f, c.unit)).join('')}</div>` : ''
      }${REP_PICK[c.id] && !c.photos.length ? repPicker(c, S) : ''}</article>`;
  };
  // The sections the subject on screen has (core.js SUBJECTS admin todo) besides the reports, the flags and the errors,
  // every subject's: the corals' read the coral photos (the presence rule, licences, Featured, data/suggest.json), never shown
  // on another side.
  const has = k => (ASUBJ.admin.todo || []).includes(k);
  const poor = [];
  if (has('poor'))
    Object.entries(DRAFT.genera).forEach(([n, k]) =>
      Object.entries(k.feat || {}).forEach(([v, L]) =>
        L.forEach(f => {
          if (PHOTOS[f] && !offSlot(PHOTOS[f]) && qOf(f) === 1) poor.push({...PHOTOS[f], f, genus: n, fv: v});
        })
      )
    );
  // All (To do): by urgency, Health's red line first (only when something is wrong), then the
  // reports and flags, the devices' errors, Featured photos rated Poor, the judging agent's suggestions last; on the fish
  // side (fish admin at parity) its photo work last, as counts that open its pages (fishTodoLines). Reports = the same
  // without Health, the errors and the fish photo work. Answers and errors load behind the page.
  const all = cur === 'inbox/todo/all';
  if (all && !ANS) loadStats().then(() => cur === 'inbox/todo/all' && render());
  if (all && !EVS) loadEvents().then(() => cur === 'inbox/todo/all' && render());
  $v.innerHTML = `<section class="adm-quality">${all ? healthLine(ASUBJ) : ''}
    <div class="adm-qhead"><h2>Reports and feedback <small>${REPS && REPS.rows ? reps.length : ''}</small></h2>${REPS && REPS.err ? `<small class="adm-where">${esc(REPS.err)}</small>` : ''}<button type="button" class="adm-fchip plain" data-rload title="Reload">↻</button></div>
    ${reps.length ? reps.map(r => repCard(r, 'open')).join('') : REPS && REPS.rows ? '<p class="note">Nothing reported.</p>' : ''}
    ${RG.wait.length ? `<div class="adm-qhead adm-tdhead adm-ptwait" data-repsec="wait"><h2>Stand-by <small>${RG.wait.length}</small></h2></div>${RG.wait.map(r => repCard(r, 'wait')).join('')}` : ''}
    ${['done', 'drop']
      .map(k =>
        RG[k].length
          ? `<details class="adm-rulekept adm-repfold" data-repfold="${k}"${REP_OPEN[k] ? ' open' : ''}><summary>${REP_STATUS.find(x => x[0] === k)[1]} <small>${RG[k].length}</small></summary>${RG[k].map(r => repCard(r, k)).join('')}</details>`
          : ''
      )
      .join('')}
    <div class="adm-qhead"><h2>Flagged on the site <small>${flagged.length}</small></h2></div>
    ${flagged.length ? `<div class="adm-grid adm-qgrid adm-flagged">${flagged.map(flagTile).join('')}</div>` : '<p class="note">Nothing flagged.</p>'}
    ${all ? evSummary() : ''}
    ${has('rule') ? decSec('rule', tile) : ''}
    ${has('sa') ? decSec('sa', tile) : ''}
    ${all && has('photos') ? fishTodoLines() : ''}
    ${poor.length ? `<div class="adm-qhead"><h2>Featured but rated Poor <small>${poor.length}</small></h2></div><div class="adm-grid adm-qgrid">${poor.map(p => tile(p, '<a class="chip" href="' + esc(genusHref(p.genus)) + '">Open ' + esc(ASUBJ.one) + '</a>', `<span class="adm-src view">${esc((VIEWS.find(x => x[0] === p.fv) || [, p.fv])[1])}</span>`)).join('')}</div>` : ''}
    ${has('sug') ? sugHtml(tile) : ''}
  </section>`;
  bindSug();
  bindDecide('rule');
  bindDecide('sa');
  bindFishTodo();
  const done = f => {
    const L = {...flagsOf(DRAFT)};
    delete L[f];
    flagsSet(DRAFT, ASUBJ, L);
  };
  $v.querySelectorAll('[data-act="tdone"]').forEach(
    b =>
      (b.onclick = () => {
        const t = b.closest('[data-f]');
        done(t.dataset.fflag || t.dataset.f);
        saveDraft();
        render();
      })
  );
  // The photo tiles' tools, a report's and a flag's, each by the registry of its photo (repBind).
  $v.querySelectorAll('.adm-flagged').forEach(repBind);
  // A report's status: one click, one Undo step; Done thanks the player (seen 'rep:<id>'), Stand-by and Dismiss never.
  $v.querySelectorAll('[data-rst]').forEach(
    b =>
      (b.onclick = () => {
        const id = b.closest('[data-rep]').dataset.rep,
          k = b.dataset.rst;
        if (k === repStatus(DRAFT, id)) return;
        const {seen, reps} = repStatusSet(DRAFT, id, k);
        if (seen) DRAFT.seen = seen;
        else delete DRAFT.seen;
        if (reps) DRAFT.reps = reps;
        else delete DRAFT.reps;
        saveDraft();
        render();
        toast(`${REP_STATUS.find(x => x[0] === k)[1]}. Undo (Ctrl+Z) brings it back.`);
      })
  );
  $v.querySelectorAll('[data-repfold]').forEach(d => (d.ontoggle = () => (REP_OPEN[d.dataset.repfold] = d.open)));
  bindRepAttach();
  const rl = $v.querySelector('[data-rload]');
  if (rl)
    rl.onclick = () =>
      loadReports(true).then(() => {
        if (cur === 'inbox/todo/reports' || cur === 'inbox/todo/all') render();
      });
  if (!HANDLEDF) handledLoad().then(() => (cur === 'inbox/todo/reports' || cur === 'inbox/todo/all') && render());
  if (!REPS)
    loadReports().then(() => {
      if (cur === 'inbox/todo/reports' || cur === 'inbox/todo/all') render();
    });
  $v.querySelectorAll('[data-act="tpoor"]').forEach(
    b =>
      (b.onclick = () => {
        const f = b.closest('[data-f]').dataset.f;
        DRAFT.quality = {...(DRAFT.quality || {}), [f]: 1};
        done(f);
        saveDraft();
        render();
      })
  );
  $v.querySelectorAll('[data-act="zoomx"]').forEach(
    b =>
      (b.onclick = () => {
        const f = b.closest('[data-f]').dataset.f,
          u = !PHOTOS[f] && unitPhOf(f),
          // another subject's photo (unitTile): its unit's name first, then the species it is identified as and its credits
          p = PHOTOS[f] || (u && {...u.p, genus: (UNITA[u.S.id].gen[u.p.entry] || {}).name || ''});
        if (p) zoomOne(p);
      })
  );
}
/* ---------- Points to handle: Inbox › To do › Points, and one page per point ---------- */
// The admin settles the open points here, never from a text list (rule C5): questions for an IMR trainer, nomenclature,
// discrepancies between sources, content. data/points.json holds them (written by agents; points.js checks its shape); the
// state per point is curation.json "points" {id: {s, n, a}} (draft, Undo, Publish; never written by a script): s 'wait'
// (stand-by: below the open ones), 'done' or 'drop' (both folded at the bottom with their counts), none = open; n the
// notes; a the trainer's answer per photo (points.js photoKey). Each status keeps the file's order, its priority. A point opens on its own page (pointHash), made to show a trainer
// from a phone: the question big, the photos large and enlargeable, blind (numbered, credit only: no names until
// "Names", so the answer is the trainer's own), an answer field under each photo, notes, and Resolved / Stand-by /
// Dismiss (/ Reopen once handled), one click each, Undo the safety net (rule A2).
// Each side lists its own points (data/points.json subj; fish admin at parity: the Corals | Fish switch, rule A4, as the
// reports follow it), the open count on its view; a point's page shows it from either side, with its subject's name when
// it is another side's (an old link).
let PTS = null; // data/points.json: {kinds, points}, its points with a shape problem left out
const ptAll = () => (PTS && PTS.points) || [],
  ptList = (S = ASUBJ) => ptAll().filter(p => p.subj === S.id),
  ptOpen = () => pointsOrder(ptList(), DRAFT.points).open.length,
  ptKind = p => ((PTS && PTS.kinds) || {})[p.kind] || p.kind,
  ptSubj = p =>
    p.subj === ASUBJ.id ? '' : `<span class="adm-src adm-ptk">${esc((SUBJECTS.find(s => s.id === p.subj) || {}).name || p.subj)}</span>`,
  // A photo slot: the app's photo (its credit, crop and fallbacks), else the copy data/points.json keeps, else nothing.
  ptPhoto = x => (x.f && PHOTOS[x.f]) || (x.src ? {...x, f: x.f || x.src, r: 1} : null);
let PT_NAMES = false; // this tab: the photos' names and origins shown on a point's page
// One change to a point's state in the draft: an empty state leaves curation.json.
function ptSet(id, ch) {
  const P = {...(DRAFT.points || {})},
    o = {...(P[id] || {}), ...ch};
  Object.keys(o).forEach(k => (o[k] === '' || o[k] === null || (typeof o[k] === 'object' && !Object.keys(o[k]).length)) && delete o[k]);
  if (Object.keys(o).length) P[id] = o;
  else delete P[id];
  DRAFT.points = P;
  if (!Object.keys(P).length) delete DRAFT.points;
  saveDraft();
}
function renderPoints() {
  status();
  if (!PTS) {
    $v.innerHTML = '<p class="note">No data/points.json.</p>';
    return;
  }
  const G = pointsOrder(ptList(), DRAFT.points),
    row = p =>
      `<a class="adm-pt" href="${esc(pointHash(p.id))}" data-pt="${esc(p.id)}"><span class="adm-pttitle">${esc(p.title)}</span><span class="adm-ptmeta">${ptSubj(p)}<span class="adm-src adm-ptk k-${esc(p.kind)}">${esc(ptKind(p))}</span><small>${esc(pointAge(p.at))}</small></span></a>`,
    rows = L => `<div class="adm-pts">${L.map(row).join('')}</div>`,
    fold = (k, t) =>
      G[k].length
        ? `<details class="adm-rulekept adm-ptfold" data-ptfold="${k}"${PT_OPEN[k] ? ' open' : ''}><summary>${t} <small>${G[k].length}</small></summary>${rows(G[k])}</details>`
        : '';
  $v.innerHTML = `<section class="adm-ptlist">
    <div class="adm-qhead adm-tdhead" data-ptsec="open"><h2>Open <small>${G.open.length}</small></h2></div>${G.open.length ? rows(G.open) : '<p class="note">Nothing open.</p>'}
    ${G.wait.length ? `<div class="adm-qhead adm-tdhead adm-ptwait" data-ptsec="wait"><h2>Stand-by <small>${G.wait.length}</small></h2></div>${rows(G.wait)}` : ''}
    ${fold('done', 'Resolved')}${fold('drop', 'Dismissed')}
  </section>`;
  $v.querySelectorAll('[data-ptfold]').forEach(d => (d.ontoggle = () => (PT_OPEN[d.dataset.ptfold] = d.open)));
}
const PT_OPEN = {}; // Resolved or Dismissed unfolded, kept across redraws
let ptTimer = null;
function renderPoint(id) {
  status();
  const p = ptAll().find(x => x.id === id);
  if (!p) {
    $v.innerHTML = `<p class="note">No point ${esc(id)}. <a href="#${esc(ASUBJ.hash)}inbox/todo/points">Points</a></p>`;
    return;
  }
  const st = (DRAFT.points || {})[id] || {},
    s = ptStatus(DRAFT.points, id),
    A = st.a || {},
    ph = p.photos || [],
    shown = ph.map(ptPhoto),
    // Resolved, Stand-by, Dismiss; Reopen once handled.
    acts = ['done', 'wait', 'drop', ...(s === 'open' ? [] : ['open'])].map(k => PT_STATUS.find(x => x[0] === k)),
    origin = q => ({dauin: 'Dauin', ph: 'Philippines', world: 'abroad'})[q.loc] || '',
    slot = (x, i) => {
      const q = shown[i],
        k = photoKey(x, i);
      return `<figure class="adm-ptph" data-pk="${esc(k)}">${
        q
          ? `<button type="button" class="adm-ph" data-ptz="${i}" aria-label="Enlarge photo ${i + 1}"><img ${crSrc(q)} alt="" loading="lazy"><b class="adm-ptn">${i + 1}</b></button>`
          : `<div class="adm-ph adm-ptnone"><b class="adm-ptn">${i + 1}</b><span>${esc(x.none || 'Photo missing')}</span></div>`
      }<figcaption>${PT_NAMES && q ? `<span class="adm-ptname"><i>${esc(q.t || x.t || '')}</i>${q.genus ? ` · ${uname(q.genus)} in the app` : ''}${origin(q) ? ` · ${origin(q)}` : ''}</span>` : ''}${
        !x.none
          ? `<label class="adm-ptans"><span>${esc(p.ask || '')}</span><input type="text" data-pta="${esc(k)}" value="${esc(A[k] || '')}" autocomplete="off"></label>`
          : ''
      }</figcaption></figure>`;
    };
  $v.innerHTML = `<article class="adm-point" data-point="${esc(id)}">
    <div class="adm-ptbar"><a class="adm-link" href="#${esc(ASUBJ.hash)}inbox/todo/points">‹ Points</a><span class="adm-src adm-ptk k-${esc(p.kind)}">${esc(ptKind(p))}</span>${ptSubj(p)}<small>${esc(pointAge(p.at))}</small>${
      ph.some(x => !x.none)
        ? `<button type="button" class="adm-fchip plain" data-ptnames aria-pressed="${PT_NAMES}" title="Names">Names</button>`
        : ''
    }</div>
    <h2 class="adm-ptq">${esc(p.q)}</h2>
    ${ph.length ? `<div class="adm-ptphotos">${ph.map(slot).join('')}</div>` : ''}
    <label class="adm-ptnotes"><span>Notes</span><textarea data-ptn rows="3">${esc(st.n || '')}</textarea></label>
    <span class="adm-qseg adm-lvseg adm-ptst" role="group" aria-label="Status">${acts
      .map(([k, , a]) => `<button type="button" data-pts="${k}" aria-pressed="${k === s}">${a}</button>`)
      .join('')}</span>
    ${(p.ctx || []).length || (p.src || []).length ? `<details class="adm-rulekept adm-ptctx"><summary>Context</summary>${(p.ctx || []).map(c => `<p>${esc(c)}</p>`).join('')}${(p.src || []).length ? `<p class="adm-where">${p.src.map(x => (x.u ? `<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}</a>` : esc(x.t))).join(' · ')} · <code>${esc(p.id)}</code></p>` : ''}</details>` : ''}
  </article>`;
  // The enlarged photos: blind (number and credit only) until Names is on; then the admin's full caption.
  const L = shown.map((q, i) => q && {...q, n: i + 1}).filter(Boolean);
  $v.querySelectorAll('[data-ptz]').forEach(
    b =>
      (b.onclick = () =>
        zoomSet(
          L,
          L.findIndex(q => q.n === +b.dataset.ptz + 1),
          q => `${q.n} · ${PT_NAMES ? lbCap(q.genus, q) : esc(q.a || '')}`
        ))
  );
  const nb = $v.querySelector('[data-ptnames]');
  if (nb)
    nb.onclick = () => {
      PT_NAMES = !PT_NAMES;
      render();
    };
  $v.querySelectorAll('[data-pts]').forEach(
    b =>
      (b.onclick = () => {
        ptFlush();
        const k = b.dataset.pts;
        if (k === s) return;
        ptSet(id, {s: k === 'open' ? '' : k, t: k === 'open' ? '' : Date.now()});
        render();
        toast(`${PT_STATUS.find(x => x[0] === k)[1]}. Undo (Ctrl+Z) brings it back.`);
      })
  );
  // Notes and answers: read as typed, written to the draft (one Undo step) a moment after typing stops, at once when the
  // field is left, and before any redraw or status change (ptFlush), so nothing typed is lost.
  let pend = null;
  const grab = () => {
    const a = {...((DRAFT.points || {})[id] || {}).a};
    $v.querySelectorAll('[data-pta]').forEach(x => (a[x.dataset.pta] = x.value.trim()));
    Object.keys(a).forEach(k => !a[k] && delete a[k]);
    pend = {n: ($v.querySelector('[data-ptn]') || {value: ''}).value.trim(), a};
  };
  const write = () => {
    clearTimeout(ptTimer);
    ptTimer = null;
    if (!pend) return;
    const v = pend,
      o = (DRAFT.points || {})[id] || {};
    pend = null;
    if ((o.n || '') === v.n && same(sortKeys(o.a), sortKeys(v.a))) return;
    ptSet(id, v);
    status();
  };
  ptFlush = write;
  $v.querySelectorAll('[data-ptn],[data-pta]').forEach(x => {
    x.oninput = () => {
      grab();
      clearTimeout(ptTimer);
      ptTimer = setTimeout(write, 800);
    };
    x.onchange = () => {
      grab();
      write();
    };
  });
}
const sortKeys = o =>
  Object.keys(o || {})
    .sort()
    .reduce((m, k) => ((m[k] = o[k]), m), {});
/* ---------- Look-alikes ("mont": montages): one photo pair per classic look-alike pair (curation.json "mont" {"A|B": {v, a, b}}) ---------- */
// Same pairs, order and automatic pick as the site (app.js classics / montage): pairs a source compares in so many words.
// (keyed by the genus names: the admin reads data.json as it is, bare names until step 10, and classicPairsOf keys its pairs
// by them; the site's table in learn.js is spelt in the data's spelling, REE-256 step 6c)
const MONT_V = {
  'Pocillopora|Stylophora': 'medium',
  'Acropora|Anacropora': 'medium',
  'Acropora|Cyphastrea': 'medium',
  'Acropora|Echinopora': 'medium',
  'Goniopora|Porites': 'medium',
  'Danafungia|Fungia': 'medium',
  'Fungia|Lithophyllon': 'medium',
  'Danafungia|Lithophyllon': 'medium'
};
// The base's classic pairs (admin-content.js classicPairsOf), for the Tree's Look-alikes filter, which lists the pairs
// he withdrew too (so a ↺ is reached); the page below reads the pairs in force (montPairs).
const classicPairs = () => classicPairsOf(DATA.gen);
// "all" = photos of every zoom level, so a pair can show two nearby zooms; the automatic pick then prefers the nearest
// levels. "hide" keeps the comparison off the site until good examples exist; "Auto" drops the admin's view and photo
// picks (the hide stays). Both are per pair and go through Undo like every other click.
const MONT_VIEWS = [...VIEWS, ['all', 'All']],
  ZOOM = {wide: 0, medium: 1, macro: 2};
const montList = (n, v) => (v === 'all' ? VIEWS.flatMap(([w]) => montList(n, w)) : (r => [...r.feat, ...r.rest])(rowOf(n, v)));
function montPick(p) {
  const e = (DRAFT.mont || {})[p.k] || {},
    m = e,
    ok = v => v && montList(p.A, v).length && montList(p.B, v).length;
  const v = ok(m.v) ? m.v : [MONT_V[p.k] || 'macro', 'macro', 'medium', 'wide'].find(ok);
  if (!v) return {v: null, hide: !!e.hide};
  const LA = montList(p.A, v),
    LB = montList(p.B, v),
    mine = m.v === v,
    fa = mine && LA.find(x => x.f === m.a),
    fb = mine && LB.find(x => x.f === m.b);
  const gap = (x, y) => (v === 'all' ? 4 * Math.abs(ZOOM[viewOf(p.A, x)] - ZOOM[viewOf(p.B, y)]) : 0);
  // The site's automatic pick (model.js photoPair): same growth form first, searched in every photo ("x" matches
  // nothing), then nearest the front, then nearest zoom; with no same form, the best pair among the first 6.
  let best = null;
  (fa ? [fa] : LA).forEach((x, i) =>
    (fb ? [fb] : LB).forEach((y, j) => {
      const same = !!fOf(x.f) && fOf(x.f) !== 'x' && fOf(x.f) === fOf(y.f);
      if (!same && (i >= 6 || j >= 6)) return;
      const sc = (same ? 0 : 1e6) + i + j + gap(x, y);
      if (!best || sc < best[0]) best = [sc, x, y];
    })
  );
  return {v, a: best[1], b: best[2], set: !!m.v, hide: !!e.hide, LA, LB};
}
// Write one pair's entry (null fields dropped; an empty entry is removed, so the row is automatic again).
function setMont(k, e) {
  const out = {};
  Object.entries(e).forEach(([x, y]) => {
    if (y) out[x] = y;
  });
  const M = {...(DRAFT.mont || {})};
  if (Object.keys(out).length) M[k] = out;
  else delete M[k];
  DRAFT.mont = M;
  saveDraft();
}
/* ---------- Triage: the judging agent's suggestions (data/suggest.json) ---------- */
const seen = k => !!(DRAFT.seen || {})[k];
const vName = (n, v) => (GX(n) ? label(n, v) : v);
// Pending suggestions only: once accepted (the curation now says the same) or dismissed, an item disappears.
function sugItems() {
  const S = SUG || {},
    P = S.photo || {},
    out = {genus: [], view: [], multi: [], dup: [], add: []};
  const live = (n, f) => photos(n).find(p => p.f === f && !p.from);
  Object.entries(P).forEach(([f, s]) => {
    const n = s.from;
    if (!GX(n) || excl(f)) return;
    const p = live(n, f),
      un = s.unsure || [];
    if (s.genus === 'exclude') {
      if (!seen('genus:' + f) && (p || cands(n).some(x => x.f === f))) out.genus.push({...(PHOTOS[f] || {}), f, genus: n, s, un});
    } else if (s.genus && p && !outs(n)[f] && !seen('genus:' + f)) out.genus.push({...p, genus: n, s, un});
    if (s.view && p && !outs(n)[f] && !hidden(n, p) && viewOf(n, p) !== s.view && !seen('view:' + f))
      out.view.push({...p, genus: n, s, un});
    if (s.multi && p && !hidden(n, p) && !(DRAFT.use || {})[f] && !seen('multi:' + f)) out.multi.push({...p, genus: n, s, un});
  });
  // Near-duplicates: the judging agent's and tools/find_dups.py's (data/dups.json), candidates included.
  const any = (n, f) => live(n, f) || pending(n).find(p => p.f === f);
  [...(S.dup || []), ...DUPS].forEach(d => {
    const n = d.genus;
    if (!GX(n) || seen('dup:' + d.keep) || excl(d.keep) || !any(n, d.keep)) return;
    const left = d.f.filter(f => !excl(f) && any(n, f) && !(live(n, f) && hidden(n, live(n, f))));
    if (left.length) out.dup.push({...d, left});
  });
  Object.entries(S.add || {}).forEach(([n, A]) => {
    if (!GX(n)) return;
    const added = entry(n).add || {};
    Object.entries(A).forEach(([f, v]) => {
      const p = pending(n).find(x => x.f === f);
      if (p && !added[f] && !seen('add:' + f)) out.add.push({...p, genus: n, to: v});
    });
  });
  return out;
}
const sugCount = () => {
  if (!DATA || !DRAFT || (!Object.keys(SUG || {}).length && !DUPS.length)) return 0;
  const o = sugItems();
  return o.genus.length + o.view.length + o.multi.length + o.dup.length + o.add.length;
};
function sugHtml(tile) {
  if (!Object.keys(SUG || {}).length && !DUPS.length) return '';
  const o = sugItems(),
    dis = k => `<button type="button" data-sg="dismiss" data-k="${esc(k)}">Dismiss</button>`;
  const why = p =>
    `${p.un && p.un.length ? '<span class="adm-src multi" title="The judge is not sure">unsure</span>' : ''}${p.s && p.s.note ? `<small class="adm-where">${esc(p.s.note)}</small>` : ''}`;
  const sec = (title, L, body) => (L.length ? `<div class="adm-qhead"><h2>${title} <small>${L.length}</small></h2></div>${body}` : '');
  const grid = (L, fn) => `<div class="adm-grid adm-qgrid">${L.map(fn).join('')}</div>`;
  const gName = g => (g === 'cmp' ? 'Look-alike comparison' : g === 'exclude' ? 'Remove' : g);
  return (
    sec(
      'Suggested: remove or comparison image',
      o.genus,
      grid(o.genus, p =>
        tile(
          p,
          `<button type="button" data-sg="genus" data-to="${esc(p.s.genus)}">${p.s.genus === 'exclude' ? 'Remove' : 'Accept'}</button>${dis('genus:' + p.f)}`,
          `<span class="adm-src new">→ ${esc(gName(p.s.genus))}</span>${why(p)}`
        )
      )
    ) +
    sec(
      'Suggested: move to another view',
      o.view,
      grid(o.view, p =>
        tile(
          p,
          `<button type="button" data-sg="view" data-to="${esc(p.s.view)}">Move to ${esc(vName(p.genus, p.s.view))}</button>${dis('view:' + p.f)}`,
          `<span class="adm-src view">${esc(vName(p.genus, viewOf(p.genus, p)))} → ${esc(vName(p.genus, p.s.view))}</span>${why(p)}`
        )
      )
    ) +
    sec(
      'Suggested: several corals (keep off games)',
      o.multi,
      grid(o.multi, p => tile(p, `<button type="button" data-sg="multi">Keep off games</button>${dis('multi:' + p.f)}`, why(p)))
    ) +
    sec(
      'Suggested: near-duplicates',
      o.dup,
      o.dup
        .map(
          d =>
            `<div class="adm-grid adm-qgrid adm-dup">${tile({...PHOTOS[d.keep], f: d.keep, genus: d.genus}, dis('dup:' + d.keep), `<span class="adm-src new">Keep</span>${d.note ? `<small class="adm-where">${esc(d.note)}</small>` : ''}`)}${d.left.map(f => tile({...PHOTOS[f], f, genus: d.genus}, `<button type="button" data-sg="genus" data-to="exclude">Remove</button>`, '<span class="adm-src multi">Duplicate</span>')).join('')}</div>`
        )
        .join('')
    ) +
    sec(
      'Suggested: candidates to add',
      o.add,
      grid(o.add, p =>
        tile(
          p,
          `<button type="button" data-sg="add" data-to="${esc(p.to)}">Add to ${esc(vName(p.genus, p.to))}</button>${dis('add:' + p.f)}`,
          srcTag(p)
        )
      )
    )
  );
}
function bindSug() {
  const on = (a, fn) =>
    $v.querySelectorAll(`[data-sg="${a}"]`).forEach(
      b =>
        (b.onclick = () => {
          const t = b.closest('[data-f]'),
            n = t.dataset.g;
          if (GX(n)) fn(n, t.dataset.f, b.dataset.to);
        })
    );
  on('genus', (n, f, to) => (to === 'exclude' ? ACT.remove(n, f) : ACT.out(n, f, null, to)));
  on('view', (n, f, to) => ACT.move(n, f, null, to));
  on('add', (n, f, to) => ACT.addc(n, f, null, to));
  on('multi', (n, f) => {
    DRAFT.use = {...(DRAFT.use || {}), [f]: 'ref'};
    saveDraft();
    render();
  });
  $v.querySelectorAll('[data-sg="dismiss"]').forEach(
    b =>
      (b.onclick = () => {
        DRAFT.seen = {...(DRAFT.seen || {}), [b.dataset.k]: 1};
        saveDraft();
        render();
      })
  );
}
// A click on the enlarged photo shows it at actual size, as in the games (zoom.js zoom).
const lbFull = lb => {
  const im = lb.querySelector('.lb-in img');
  if (!im) return;
  im.title = 'Click for actual size';
  im.onclick = e => {
    e.stopPropagation();
    lb.classList.toggle('full');
  };
};
function zoomOne(p) {
  const lb = $('lightbox'),
    close = () => {
      lb.hidden = true;
      lb.classList.remove('full');
      lb.innerHTML = '';
      document.removeEventListener('keydown', key);
    },
    key = e => {
      if (e.key === 'Escape') close();
    };
  lb.innerHTML = `<div class="lb-in"><img ${crSrc(p)} alt=""><p class="lb-cap">${lbCap(p.genus, p)}</p><div class="lb-nav"><button type="button" data-x>Close</button></div></div>`;
  lb.querySelector('[data-x]').onclick = close;
  lbFull(lb);
  lb.hidden = false;
  lb.onclick = e => {
    if (e.target === lb) close();
  };
  document.addEventListener('keydown', key);
}

/* ---------- Candidates, one per screen (made for the phone) ---------- */
// Every new candidate of every genus, one at a time: set its quality and growth form, then add it to a view,
// reject it, send it to another genus ("Not this") or skip it. Reject is only a "reviewed" mark (curation.json
// "seen" {'cand:f': 1}): the photo stays a candidate on its genus page, nothing is deleted. Genera take turns,
// in a shuffled order kept in this browser; within a genus, Pierre's own photos first, then Dauin, Philippines.
const CK = f => 'cand:' + f,
  rejected = f => !!(DRAFT.seen || {})[CK(f)];
// Sources of the swiper: the subject's (core.js SUBJECTS admin csrc, FB.srcs), then All.
let CSRC = store.get('reefid-admin-csrc2', 'dauin'),
  CREPL = null; // {n, f, w}: adding f to a full cell, choosing the colony it replaces
// Cap per genus x view: capOf (top of the file: CELL_MAX for a game genus, CAP.sheet for a Key-only one). A full
// cell's candidates leave the swiper (counted, shown on demand) and come back when it drops below; adding one to a full cell asks which colony it replaces in the games (that
// colony's photos of the view become "sheet only", curation.json use 'ref': still on the genus sheet), or adds anyway.
// Colonies, not photos: a question shows the views of one colony. A candidate from a colony already in the cell adds none.
const cellView = (n, p) => {
  const v = p.vg || p.view;
  return v === 'medium' && lv(n) === 2 ? 'wide' : v;
};
// Only photos that can enter the games count against the cap: a several-corals one never does, nor one of Pierre's own
// (ownBonus: outside every cap, so the cap counts the other observers' colonies, covOf cap).
const gameable = p => !p.multi;
const cellFull = (n, w, o) => {
  const c = covOf(n, w);
  return c.cap >= capOf(n) && !(o && c.L.some(q => q.o === o));
};
const srcOk = (p, s) => s === 'all' || origin(p) === s;
// Pierre's own candidates (own, iNat user ppericard) are a bonus outside every cap (rule P1,
// docs/decisions/2026-12-09-own-photos-bonus.md): his photos in play count in no cell's cap (covOf cap, cellFull,
// viewRoom), so the other observers fill each cap as if his were not there, and his are never limited by it: a full cell
// never holds his candidates back, adding one never asks which colony it replaces, and the auto-sort adds his sure ones
// whatever the cap. Two pools: in the queue's weight, his candidates count his own colonies of the cell, the others'
// the other observers' (candQueue).
const ownBonus = p => !!p.own;
// Order: random, but the cells (a unit x view: here a genus x view) with few photos come up more often, so the gaps for
// the games fill first. Each candidate's weight is 1 / (1 + game colonies its unit already has in its view, covOf as on
// the Coverage page)^3, cubed so the units that really lack photos weigh much more (of the first 50 of All, 30 from cells
// of 0-2 colonies, 2 from cells of 8+): its guessed view (vg, Claude's guess from the photo), else the unit's emptiest
// view; x3 when it completes a colony already in games at another zoom. Weighted random draw (key -ln(u) / w, u fixed per
// photo and per device), then no two of the same unit in a row when it can be avoided.
// Pierre's own candidates are outside the room (ownBonus): the same formula, but the colonies counted are his own photos
// in play in that cell (his pool's fill, its need measured within it), the other observers' candidates the other
// observers' colonies (covOf cap: his count in no cap), and a full cell never holds his back. Nothing
// else about them differs: their judged weight (jw) and the colony they complete (x3) count as anyone's.
// Game genera first (isGame): the candidates of a Key-only genus come after every candidate of a game genus of the
// source, in their own weighted draw, and only in its Colony and Close-up views (capViews): one guessed to be a
// corallite photo (vg macro) is not proposed.
// Judged candidates (data/suggest.json "cand": real diversity kept, sorted by hand after a pre-sort): the best photo of each
// view of an observation first, other angles later, near-duplicates, Poor photos, several corals and the photos set aside (unusable, comparison image) last.
// Only the sure unusable ones, several corals, comparison images and near-duplicates are set aside (aside, below); every
// other candidate still comes up (a sure Poor photo is a sure add: rule P3). Not judged yet = like a best Fair photo.
const JK = {best: 1, alt: 0.3, dup: 0.04},
  JQ = {3: 1.3, 2: 1, 1: 0.15};
const jw = p => {
  const j = p.j;
  if (!j) return 1;
  if (j.g) return 0.02;
  return (JK[j.k] || 1) * (JQ[j.q] || 1) * (j.m ? 0.3 : 1);
};
const JKT = {
  best: 'best photo of its observation in this view',
  alt: 'another angle of its observation',
  dup: 'near-duplicate of another photo of its observation'
};
// Set aside by the pre-sort (no sorting by hand of the obvious): a candidate the sure rule excludes or rejects
// (autosort.js photoSure, through autoSure), or a comparison image it is sure of, no longer comes up; a count and a Show
// link keep them reachable. tools/excluded.py set_aside is still a Python copy (tests/onehome.test.js lists it;
// tests/sure.test.js checks both give the same answer on every judgement of the pass).
const aside = p => {
  const s = p.j && autoSure(p.j);
  return !!(s ? s.keep !== 'add' : p.j && p.j.g === 'cmp' && !(p.j.u && p.j.u.length));
};
const jLine = p => {
  const j = p.j;
  if (!j) return '';
  // never a genus (visual criteria only: SUG is read through autosort.js visualOnly)
  const what = j.g === 'exclude' ? 'unusable' : j.g === 'cmp' ? 'comparison image' : JKT[j.k] || '';
  return `<p class="adm-judge${j.g ? ' warn' : ''}" title="Suggestion of the judging agent (data/suggest.json)">Judged: ${what}${j.m ? ' · several corals' : ''}${j.u ? ` · unsure: ${esc(j.u.join(', '))}` : ''}${j.n ? ` · ${esc(j.n)}` : ''}${sugCrop(p) ? ' · crop suggested (Crop to change it)' : ''}${p.mf ? ` · metrics: ${esc(p.mf)}` : ''}</p>`;
};

/* ---------- Auto-sort (autosort.js: the obvious decided without the admin) ---------- */
// At each load of this page, autoRun() writes the candidate pass's sure judgments into the draft exactly as the admin's
// clicks would (add with the view, quality, growth form and suggested crop; ✕ Reject; × exclude) and logs each one in
// curation.json "auto" (autosort.js has the format). Publish sends them like any draft, merged key by key (merge3); Undo
// takes the whole run back in one step; Auto › Undo on one decision sends that photo back to Candidates for good.
// About 1 in 20 sure candidates is also shown to the admin blind, with a Check tag (autoCheck): a sure add is applied all
// the same (its add only, code "!"), a sure reject or exclusion is not (code "?": it holds nothing out of play), nor an add
// waiting for room; his answers, and any later correction of an auto decision, give the agreement per field
// (autoCompare, autoState). A field under its threshold is flagged, never switched off: its sure decisions are applied
// all the same (Pierre, 2026-11-30 09:41 and 2026-12-09 20:46, REE-357). Every AUTO.retest decisions, a photo the admin
// rated comes back blind (Retest): the admin's own consistency, the ceiling.
let METRICS = {},
  MREF = null, // sharpness of the candidates measured: sorted list, 5th and 95th percentiles (metFlag, evidence)
  ADET = false, // this tab: Auto details open
  AOPEN = store.get('reefid-admin-autoline', false) === true, // the Auto line unfolded above the card (this browser)
  AALL = false, // this tab: every auto decision listed (else the latest 30)
  CDONE = 0, // candidates decided in the swiper since the last Retest card (this tab)
  RTSKIP = new Set(),
  RTA = {}; // the Retest card's answers so far
const aIdx = () => MEMO.aidx || (MEMO.aidx = autoIdx(DRAFT)),
  aCmp = () => MEMO.acmp || (MEMO.acmp = autoCompare(DRAFT)),
  aState = () => MEMO.ast || (MEMO.ast = autoState(aCmp())),
  aOf = f => aIdx()[f],
  // Applied by the auto-sort and still standing (not a Check, not undone).
  aApplied = f => {
    const x = aOf(f);
    return x && !x.d.check && !x.d.undone ? x.d : null;
  },
  auChanged = () => !same(DRAFT.auto || {}, SAVED.auto || {}) || !same(DRAFT.retest || {}, SAVED.retest || {}),
  // the tree subjects whose part changed, in their words ("fish curation", "sea slug curation")
  fiChanged = () => TREES.filter(S => !same(fishOut(DRAFT[S.admin.cur]), fishOut(SAVED[S.admin.cur]))).map(S => `${S.card} curation`);
const localDay = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
// The candidates the auto-sort takes, [{n, p, s}] (autosort.js autoTake: judged, not stopped by the metrics, not decided,
// not logged, a sure add in a view its genus takes under its cap), a Check not applied (?) still waiting, which
// autoRun applies once its add finds room and the Gap column (covAfter) counts as that add, and a Poor photo the run had
// set aside (autosort.js poorBack: s.back), which comes back as a sure add. One plan for both.
function autoPlan() {
  const idx = aIdx(),
    plan = [];
  Object.keys(DATA.gen).forEach(n => {
    const add = entry(n).add || {},
      vs = capViews(n).map(x => x[0]);
    cands(n).forEach(p => {
      const s = autoTake(p, idx[p.f], !!add[p.f] || (rejected(p.f) && 'reject'), vs, v => cellView(n, {vg: v}));
      if (s) plan.push({n, p, s});
    });
  });
  return plan;
}
// Each genus x view's room under its cap (capOf), its colonies counted as the Coverage page counts them (covOf). A candidate
// takes room only if the games would draw it once adopted (poolOk on adoptedOf, the pool's own rule). The colonies are
// those toward the cap (autosort.js towardTarget: never Pierre's own, which cellRoom always fits).
function viewRoom() {
  return cellRoom(
    (n, v) =>
      covOf(n, v)
        .L.filter(towardTarget)
        .map(q => q.o || q.f),
    capOf,
    (n, v, p) => poolOk(n, v, adoptedOf(p, v)),
    (n, v, p) => viewOf(n, adoptedOf(p, v))
  );
}
function autoRun() {
  if (!DATA || !DRAFT || !Object.keys((SUG && SUG.cand) || {}).length) return null;
  // idx: the log; a photo of the plan found in it is a Check not applied (?) still waiting (autoTake), or a Poor photo
  // the run had set aside (s.back: autosort.js poorBack), which is no Check (its draw, fixed per photo, gave its plain 'r').
  const idx = aIdx(),
    plan = autoPlan().map(x => ({...x, check: !x.s.back && (autoCheck(x.p.f) || !!idx[x.p.f])}));
  if (!plan.length) return null;
  // Each cell fills up to its cap (capOf, colonies): the nearest first (Dauin, the Philippines, abroad: the photo's loc),
  // whoever took it (rule P1: no source priority), then Good before Fair, then the sharper one (data/metrics.json, a tie-breaker
  // only), then an open licence before CC BY-NC (core.js rightsRank, the last tie-break), then a fixed order. The adds
  // that do not fit wait in their full cell, as candidates. Pierre's own take no room and always fit (cellRoom, viewRoom).
  const sh = p => (METRICS[p.f] || [0])[0],
    near = p => ({dauin: 0, ph: 1})[p.loc] ?? 2;
  plan.sort(
    (a, b) =>
      (b.s.keep === 'add') - (a.s.keep === 'add') ||
      near(a.p) - near(b.p) ||
      (b.s.quality || 0) - (a.s.quality || 0) ||
      sh(b.p) - sh(a.p) ||
      rightsRank(a.p) - rightsRank(b.p) ||
      (a.p.f < b.p.f ? -1 : 1)
  );
  const {fits} = viewRoom();
  // Every field applied, whatever its agreement: a field under its threshold is flagged (autoBlock), never switched off
  // (Pierre, 2026-11-30 09:41 and 2026-12-09 20:46, REE-357). A photo is logged on today's map; a waiting Check keeps its
  // own day's entry, rewritten; a photo brought back is logged on today's map, its add after its reject.
  const day = localDay(),
    A = {...(DRAFT.auto || {})},
    log = (f, code, back) => {
      const d = idx[f] && !back ? idx[f].day : day;
      A[d] = {...(A[d] || {}), [f]: code};
    },
    R = {add: 0, back: 0, reject: 0, exclude: 0, check: 0, full: 0};
  plan.forEach(({n, p, s, check}) => {
    const f = p.f,
      held = !!idx[f] && !s.back;
    if (s.keep === 'add') {
      if (!fits(n, s.view, p)) {
        // No room: the add waits in its full cell; a Check is logged all the same (?, shown blind) and applied once a
        // later load finds room. A photo the route back would bring back stays set aside until then.
        if (check && !held) {
          log(f, autoCode(s, null, true));
          R.check++;
        }
        return R.full++;
      }
      if (s.back) {
        // Brought back: the run's own reject leaves (a map left empty stays {}: merge3 reads a missing map as removed).
        DRAFT.seen = {...DRAFT.seen};
        delete DRAFT.seen[CK(f)];
        R.back++;
      }
      const k = (DRAFT.genera[n] = {...entry(n)});
      k.add = {...(k.add || {}), [f]: s.view};
      if (check) {
        // A Check enters play as its sure add says (nothing waits for his answer), its add alone: its quality, form and
        // crop stay his to give on its blind card (the photo keeps its first guesses meanwhile).
        log(f, autoCode(s, null, '!'));
        R.check++;
        return R.add++;
      }
      // A rating, form or crop the admin already gave this candidate stays (logged "." : not an auto value).
      const set = {quality: !qSet(f), form: !mineF(f)};
      if (set.quality) DRAFT.quality = {...(DRAFT.quality || {}), [f]: s.quality};
      if (set.form) DRAFT.gf = {...(DRAFT.gf || {}), [f]: s.form};
      const crop = !!(s.crop && !crOf(f));
      if (crop) DRAFT.crop = {...(DRAFT.crop || {}), [f]: s.crop};
      log(f, autoCode(s, set, false, crop), s.back);
      R.add++;
    } else if (check) {
      // A sure reject or exclusion drawn as a Check is not applied (?): the photo is out of play either way.
      if (held) return;
      log(f, autoCode(s, null, true));
      R.check++;
    } else if (s.keep === 'exclude') {
      DRAFT.exclude = {...(DRAFT.exclude || {}), [f]: 'auto'};
      log(f, 'x');
      R.exclude++;
    } else {
      DRAFT.seen = {...(DRAFT.seen || {}), [CK(f)]: 1};
      log(f, 'r');
      R.reject++;
    }
  });
  if (!(R.add + R.reject + R.exclude + R.check)) return R;
  DRAFT.auto = A;
  saveRun();
  return R;
}
// The fish auto-sort (autosort.js treeRun): the same path for the fish candidates (data/fish-cand.json, judged in
// data/suggest.json "fish" on the judging/FISH.md rubric), into DRAFT[TK], one Undo step, sent by Publish. Runs only when
// the pass has judged fish candidates, so the 2.6 MB candidate list is fetched only then. Never writes "out" (the
// admin's Not this) and never touches a photo the admin decided. Its keep agreement (treeCompare, autoState) under its
// threshold is flagged, never switched off (Pierre, 2026-11-30 09:41 and 2026-12-09 20:46, REE-357).
let FISHC = null; // the tree subject in force's family pages' data, once loaded (TLOAD's, by subject)
// The candidates and units of tree subject S (SUBJECTS admin files: its tree f and its candidates cand), fetched once
// (data/fish-cand.json is 2.6 MB: only when the fish auto-sort has work, an Undo needs a candidate's species, or a page shows
// them). withGame (the family pages): also the photos the game plays (its files gm: fish-game.json, 3 MB), so that counts
// and lists show every photo in play whatever its route (the admin's adds, the sure candidates and the reference photos that
// enter by themselves), not curation.json's adds alone. Not fetched for the auto-sort's own use. Each subject's loads and
// data are its own (TLOAD: {C its data, L its first load, G its game load}), so a load still on its way when the subject
// on screen changes lands in its own subject; FISHC is the one in force's (treeIn).
const TLOAD = {};
async function fishLoad(withGame, S = FISHS) {
  if (!S) return null;
  const T = (TLOAD[S.id] = TLOAD[S.id] || {}),
    W = S.admin.files || {};
  if (!T.C)
    await (T.L =
      T.L ||
      // (with its tree section, the build's classification: tools/tree_section.py, treeSecLoad)
      Promise.all([optionalContent(S, W.cand), optionalContent(S, W.f), treeSecLoad(S)]).then(([C, F]) => {
        // Its candidate lists by the unit they are candidates of (tools/fetch_fish.py keys them by species id;
        // tools/fetch_seaslugs.py by iNaturalist taxon id, genus name for a genus-level list, an informal species' key):
        // each key read through the tree's own ids (a species' inat, a genus's name, an id's part after its prefix).
        const unit = {};
        (F.species || []).forEach(x => {
          unit[x.id] = x.id;
          if (x.inat != null) unit[String(x.inat)] = x.id;
          // the one read of an id's part after its prefix left in the admin: the informal species' candidates (x:goniobranchus-sp5)
          // sit under that part in data/seaslug-cand.json; step 10 of the one id scheme (§2.6) keys them by Key
          const m = /^[a-z]+:(.+)$/.exec(x.id);
          if (m) unit[m[1]] = unit[m[1]] || x.id;
        });
        (F.genera || []).forEach(g => (unit[g.name] = unit[g.name] || g.id));
        const cand = Object.fromEntries(Object.entries(C.cand || {}).map(([k, L]) => [unit[k] || k, L])),
          // a family with no key group sits in the taxonomic group its tree puts it in (seaslug.json taxa, each family's
          // tgroup), in their order (the Tree's key groups are the section's: tools/tree_section.py)
          tg = Object.fromEntries((F.families || []).filter(f => f.tgroup != null).map(f => [f.id, f.tgroup]));
        T.C = {
          units: treeUnitsOf(F)
            .map(u => (u.group == null && u.id in tg ? {...u, group: tg[u.id]} : u))
            .sort((a, b) => (a.group == null ? 99 : a.group) - (b.group == null ? 99 : b.group)),
          // the tree file as built: the base of the content editor's edits (admin-content.js, the node pages' Sheet box).
          raw: F,
          // The instance's centre (fish.json centre: tools/instance.json), named in Cover proposals' why line (admin-covers.js).
          centre: F.centre || null,
          cand,
          // {id: species record}, a wink family's species marked wink (autosort.js treeSpeciesOf: its own target, TREET.wink).
          species: treeSpeciesOf(F, S.admin.target),
          // {id: genus record}: a genus-level photo's unit (gl, sp its genus id), named by its genus (fuName).
          genera: Object.fromEntries((F.genera || []).map(g => [g.id, g])),
          // Each species' teaching entry (its IMR entry for circle 1), for the fish Candidates card (admin-fish.js).
          entry: Object.fromEntries((F.teach || []).flatMap(t => (t.species || []).map(sid => [sid, t]))),
          // The species in the game (a circle, not out): where Not this may send a photo (admin-fish.js fishNotThisSel).
          game: new Set((F.species || []).filter(x => x.circle && !x.out).map(x => x.id)),
          byF: Object.fromEntries(Object.entries(cand).flatMap(([sid, L]) => L.map(p => [p.f, {...p, sid}]))),
          // {photo: the key of its candidate list in the file}: its pass's entry in data/suggest.json "by" (passAt)
          key: Object.fromEntries(Object.entries(C.cand || {}).flatMap(([k, L]) => (L || []).map(p => [p.f, k])))
        };
        if (S.ach) huntNames(S.id, F, achPre(S)); // its hunts by their ids, for the Journey (core.js huntNames)
        if (S === FISHS) FISHC = T.C;
      }));
  if (withGame && !T.C.plays)
    await (T.G =
      T.G ||
      optionalContent(S, W.gm).then(G0 => {
        const G = treeGameRead(G0), // its records whole (core.js: the file's short form)
          L = Object.values((G && G.photos) || {}).flat();
        // The judgment a game record carries (a reference photo is judged outside data/suggest.json), with its resolved phase.
        T.C.gj = Object.fromEntries(L.filter(p => p && p.f && p.e).map(p => [p.f, {e: p.e, jt: p.jt, ...(p.ph ? {ph: p.ph} : {})}]));
        T.C.plays = L;
      }));
  return T.C;
}
// Tree subject S in force (readHash: the subject on screen, when it is one; rule S1, never named): its family pages' data
// (FISHC), its registry (FISHA), its part's key (TK); the memos of the page drawn from the other's are dropped.
function treeIn(S) {
  if (!S || S === FISHS || !TREES.includes(S)) return;
  FISHS = S;
  TK = S.admin.cur;
  FISHC = (TLOAD[S.id] || {}).C || null;
  FISHA = UNITA[S.id] || null;
  FUD = null;
  FT_LOAD = null;
}
async function fishAutoRun() {
  if (!TOKEN || !DRAFT || !ASORT || !Object.keys((SUG && SUG[AK]) || {}).length) return null;
  const C = await fishLoad(false, ASORT);
  const {F, R} = treeRun(C.cand, SUG[AK], C.species, DRAFT[AK], localDay(), f => passAt(C, f));
  if (F === DRAFT[AK]) return R;
  DRAFT[AK] = F;
  saveRun();
  render();
  return R;
}
// The date a candidate of the auto-sort's subject (or of the subject whose part is k) was judged (YYYY-MM-DD), or null:
// its pass's in data/suggest.json "by" (the judging tools stamp it), read by the route back of the photos the auto-sort
// set aside (autosort.js sortBack).
const passAt = (C, f, k = AK) => ((((SUG && SUG.by) || {})[(C.key || {})[f]] || {})[k] || {}).at || null;
// One fish auto decision taken back (autosort.js treeUndo): never applied again, the photo is a candidate again (or, one
// it had brought back, set aside again). One Undo step.
async function fishAutoUndo(f) {
  const p = ASORT && (await fishLoad(false, ASORT)).byF[f];
  // A candidate no longer in data/fish-cand.json: its species is unknown, so the add cannot be checked; left to the admin.
  if (!p) return toast('This photo is no longer a fish candidate: its auto decision cannot be undone here.');
  const back = (treeIdx(DRAFT[AK])[f] || {code: ''}).code[0] === 'b',
    F = treeUndo(DRAFT[AK], f, p.sid);
  if (F === DRAFT[AK]) return;
  DRAFT[AK] = F;
  saveDraft();
  render();
  toast(
    back ? 'Fish auto decision undone: the photo is set aside again.' : 'Fish auto decision undone: the photo waits for you as a candidate.'
  );
}
const fishToast = R =>
  `Fish auto-sort: ${R.add} proposed in, ${R.back ? `${R.back} back in, ` : ''}${R.out ? `${R.out} taken out by a newer judgement, ` : ''}${R.reject} set aside${R.check ? `, ${R.check} to check` : ''}${R.full ? ` (${R.full} wait: their species is at its target)` : ''}. Publish sends them.`;
const autoToast = R =>
  `Auto-sort: ${R.add} added${R.back ? ` (${R.back} Poor ${R.back === 1 ? 'photo' : 'photos'} it had set aside)` : ''}, ${R.reject + R.exclude} set aside${R.check ? `, ${R.check} to check in Candidates` : ''}${R.full ? ` (${R.full} wait in full cells)` : ''}. Publish sends them.`;
// One auto decision taken back (Auto › Undo): what it wrote leaves the draft (a value the admin changed since stays),
// the log keeps it marked undone so it is never applied again, and the photo is a candidate again. One Undo step.
function autoUndo(f) {
  // autosort.js autoUndoDraft: what the decision wrote taken out (an applied Check, its add only), its log marked undone.
  const p = PHOTOS[f],
    N = autoUndoDraft(DRAFT, f, p && p.genus, p && p.j && p.j.c);
  if (!N) return;
  DRAFT = N;
  saveDraft();
  render();
  // An auto exclusion keeps its candidate entry (tools/excluded.py drop_excluded), so the photo comes back; one whose
  // entry left the candidate files anyway cannot, and the toast says so.
  toast(
    PHOTOS[f]
      ? 'Auto decision undone: the photo is back in Candidates.'
      : 'Auto decision undone, but this photo is no longer in the candidate files: it cannot come back to Candidates (a later candidate search may fetch it again).'
  );
}
const FIELD = {keep: 'Keep', view: 'View', quality: 'Quality', form: 'Form'};
const valText = (field, v, n) =>
  v == null
    ? '–'
    : field === 'keep'
      ? v === 'add'
        ? 'add'
        : 'reject'
      : field === 'view'
        ? label(n, v)
        : field === 'quality'
          ? (QUAL.find(x => x[0] === v) || [, v])[1]
          : fName(v);
const pctR = r => (r == null ? '–' : Math.round(100 * r) + '%');
// The agent's decision in words: "add · Colony · Good · Branching", "reject", "exclude".
const autoText = (d, n) =>
  d.kind === 'a'
    ? ['add', label(n, d.view), d.q ? valText('quality', d.q) : '', d.fm ? fName(fL(d.fm)) : ''].filter(Boolean).join(' · ')
    : d.kind === 'x'
      ? 'exclude'
      : 'reject';
// The evidence next to a disagreement: the agent's note (while data/suggest.json still has it) and the metrics.
const evid = f => {
  const m = METRICS[f],
    j = (PHOTOS[f] || {}).j;
  return [
    j && j.n ? esc(j.n) : '',
    m ? `sharpness ${MREF && MREF.all.length ? rankPct(MREF.all, m[0]) + 'th pct' : m[0]} · ${m[2]} px · cast ${m[3]}%` : ''
  ]
    .filter(Boolean)
    .join(' · ');
};
// After the admin answers a Check: the agent's answer, and where they differ. undo: the answer was a Remove, whose toast
// keeps its Undo button beside the agent's answer (Codex review, #1393).
function checkToast(f, undo) {
  const x = aOf(f);
  if (!x || !x.d.check) return;
  memoReset();
  const n = (PHOTOS[f] || {}).genus,
    D = aCmp().filter(c => c.f === f),
    bad = D.filter(c => !c.ok).map(c => FIELD[c.field].toLowerCase());
  const msg = `Check: the agent said ${autoText(x.d, n)}${D.length ? (bad.length ? ` (differs: ${bad.join(', ')})` : ' (same)') : ''}.`;
  if (undo) toastUndo(`Removed. ${msg}`);
  else toast(msg);
}
// The Auto chip at the end of the swiper's toggles: unfolds the agreement line (AOPEN). Folded by default, so the photo
// and the decision buttons fit one phone screen; low = a field (or the fish keep) under its threshold: flagged, still
// applied (never switched off: Pierre, 2026-11-30 09:41 and 2026-12-09 20:46, REE-357).
const autoChip = low =>
  `<button type="button" class="adm-chip adm-cauto${low ? ' low' : ''}" data-aopen aria-expanded="${AOPEN}" title="The auto-sort's line: its decisions and its agreement with you${low ? ' (one under its threshold: flagged, still applied)' : ''}">Auto${low ? ' · under' : ''}</button>`;
// One field's agreement in the Auto line (corals and fish): flagged under its threshold, never switched off.
const autoField = (name, S) =>
  `<span class="adm-af${S.low ? ' low' : ''}" title="${name}: agreement with you over the last ${S.n} checks and corrections; flagged under ${pctR(S.min)} (still applied)">${name} ${pctR(S.rate)}${S.n ? `<small>n ${S.n}</small>` : ''}${S.low ? ' · under' : ''}</span>`;
// The swiper's row of toggles (what the queue leaves out) with the Auto chip last.
const candFlags = (chips, auto) => (chips || auto ? `<p class="adm-cflags">${chips}${auto}</p>` : '');
// Agreement line at the top of Candidates (every source), folded behind the Auto chip (chip: the chip alone), and its
// details (det).
function autoBlock(det, chip) {
  // The fish auto-sort's line and decisions are on the fish side's Candidates (admin-fish.js fishAutoBlock).
  const A = aIdx(),
    E = Object.entries(A);
  if (!E.length && !Object.keys(DRAFT.retest || {}).length) return '';
  const ST = aState(),
    RT = retestStats(DRAFT),
    // applied: its decisions in the draft, an applied Check (!) included
    applied = E.filter(([, x]) => !x.d.held && !x.d.undone),
    nAdd = applied.filter(([, x]) => x.d.kind === 'a').length,
    nOut = applied.length - nAdd,
    ci = curIdx(DRAFT),
    nChk = E.filter(([f, x]) => !excl(f) && autoWaits(x.d, pierreOf(DRAFT, ci, f).keep)).length;
  if (chip) return autoChip(AUTO.fields.some(k => ST[k].low));
  const fld = k => autoField(FIELD[k], ST[k]);
  // The line goes above the card, the details (det) below it, so the card stays in view.
  if (!det)
    return !AOPEN
      ? ''
      : `<div class="adm-auto"><p class="note"><b>Auto</b> ${nAdd} added · ${nOut} set aside · ${nChk} to check · agreement ${AUTO.fields.map(fld).join(' ')} <button type="button" class="adm-link" data-adet aria-expanded="${ADET}">${ADET ? 'Hide' : 'Details'}</button></p></div>`;
  let h = '';
  if (ADET && AOPEN) {
    const rows = AUTO.fields
      .map(k => {
        const r = RT[k];
        return `<tr><td>${FIELD[k]}</td><td class="n">${pctR(ST[k].rate)}</td><td class="n">${ST[k].n}</td><td class="n">${pctR(ST[k].min)}</td><td>${ST[k].low ? '<b>under</b>' : ''}</td><td class="n">${r && r.n ? `${pctR(r.rate)} <small>${r.n}</small>` : ''}</td></tr>`;
      })
      .join('');
    const tile = (f, cap, extra = '') => {
      const p = PHOTOS[f] || {f};
      return `<figure class="adm-repl-tile adm-atile" data-af="${esc(f)}"><button type="button" class="adm-aph" data-azoom aria-label="Enlarge"><img src="${img(p, 1)}" alt="" loading="lazy"></button><figcaption>${p.genus ? uname(p.genus) : ''} · ${cap}</figcaption>${extra}</figure>`;
    };
    const dis = aCmp()
      .filter(c => !c.ok)
      .reverse();
    // Newest first: the latest day first and, within a day, the latest run first (a day's log keeps the order the runs
    // wrote it, oldest first). Sorting by day alone listed the day's first 30 decisions, so a second load the same day
    // (a new judging pass) showed none of its own decisions until "All".
    const dec = [...applied].reverse().sort((a, b) => (a[1].day < b[1].day ? 1 : a[1].day > b[1].day ? -1 : 0));
    h += `<div class="adm-autodet">
      <div class="adm-tscroll"><table class="adm-tbl"><thead><tr><th>Field</th><th title="Agent vs you">Agreement</th><th>n</th><th title="Flagged under (still applied)">Min</th><th title="Under its threshold: flagged, still applied">Flag</th><th title="You vs you, blind retests">Retest</th></tr></thead><tbody>${rows}</tbody></table></div>
      ${
        dis.length
          ? `<h3 class="label">Disagreements · ${dis.length}</h3><div class="adm-repl-grid">${dis
              .slice(0, 40)
              .map(c => {
                const n = (PHOTOS[c.f] || {}).genus;
                return tile(
                  c.f,
                  `${FIELD[c.field]} · you <b>${esc(valText(c.field, c.p, n))}</b> · agent <b>${esc(valText(c.field, c.a, n))}</b> · ${c.how === 'check' ? 'check' : 'correction'}`,
                  `<small class="adm-aev">${evid(c.f)}</small>`
                );
              })
              .join('')}</div>`
          : ''
      }
      ${
        dec.length
          ? `<h3 class="label">Auto decisions · ${dec.length}</h3><div class="adm-repl-grid">${(AALL ? dec : dec.slice(0, 30))
              .map(([f, x]) =>
                tile(
                  f,
                  `${esc(autoText(x.d, (PHOTOS[f] || {}).genus))} · ${x.day}`,
                  '<button type="button" class="adm-link" data-aundo>Undo</button>'
                )
              )
              .join(
                ''
              )}</div>${dec.length > 30 && !AALL ? `<button type="button" class="adm-link" data-aall>All ${dec.length}</button>` : ''}`
          : ''
      }</div>`;
  }
  return h;
}
// The Auto chip (autoChip), corals and fish.
function bindAutoChip(scope) {
  const o = scope.querySelector('[data-aopen]');
  if (o)
    o.onclick = () => {
      AOPEN = !AOPEN;
      store.set('reefid-admin-autoline', AOPEN);
      render();
    };
}
function bindAuto(scope) {
  bindAutoChip(scope);
  const t = scope.querySelector('[data-adet]');
  if (t)
    t.onclick = () => {
      ADET = !ADET;
      render();
    };
  scope.querySelectorAll('[data-aall]').forEach(
    al =>
      (al.onclick = () => {
        AALL = true;
        render();
      })
  );
  scope.querySelectorAll('[data-af]').forEach(el => {
    const f = el.dataset.af,
      u = el.querySelector('[data-aundo]'),
      z = el.querySelector('[data-azoom]');
    if (u) u.onclick = () => autoUndo(f);
    if (z) z.onclick = () => PHOTOS[f] && zoomOne(PHOTOS[f]);
  });
}
// Blind retest (test-retest of the admin's own ratings): a photo the admin rated (not the auto-sort), never retested,
// in a fixed order per photo; quality, and growth form when one was given. The second answer goes to curation.json
// "retest" only: the first rating stays as it is.
function retestNext() {
  if (CDONE < AUTO.retest) return null;
  const R = DRAFT.retest || {},
    Q = DRAFT.quality || {};
  const L = Object.keys(Q)
    .filter(f => PHOTOS[f] && !R[f] && !RTSKIP.has(f) && !excl(f) && !(aApplied(f) && aApplied(f).q === Q[f]))
    .sort((a, b) => fnv('retest|' + a) - fnv('retest|' + b));
  return L[0] || null;
}
function renderRetest(f, seg) {
  const p = PHOTOS[f],
    gfm = fL(mineF(f)),
    hasF = gfm && !(aApplied(f) && fL(aApplied(f).fm) === gfm);
  $v.innerHTML = `<section class="adm-sw adm-blind" data-f="${esc(f)}">${seg}
    <figure class="adm-swcard">
      <button type="button" class="adm-swph" data-zoom aria-label="Enlarge"><img src="${img(p)}" alt=""></button>
      <span class="adm-swg">${uname(p.genus)}</span>
      <figcaption><span class="adm-src adm-chk">Retest</span><span class="adm-t">${esc(p.t || '')}</span></figcaption>
    </figure>
    <div class="adm-acts adm-swacts"><span class="adm-qseg" role="group" aria-label="Quality">${QUAL.map(([q, t]) => `<button type="button" data-rq="${q}" aria-pressed="${RTA.q === q}" class="q${q}">${t}</button>`).join('')}</span>${
      hasF
        ? `<span class="adm-qseg adm-fseg" role="group" aria-label="Growth form">${[...FORM_ORDER, 'x'].map(c => `<button type="button" data-rfm="${c}" aria-pressed="${RTA.fm === c}" title="${esc(fName(c))}">${FABBR[c]}</button>`).join('')}</span>`
        : ''
    }</div>
    <div class="adm-swbar"><button type="button" data-rtskip>Skip</button><button type="button" class="add" data-rtdone ${RTA.q ? '' : 'disabled'}>Done</button></div>
  </section>${autoBlock(true)}`;
  const S = $v.querySelector('.adm-sw');
  S.querySelector('[data-zoom]').onclick = () => zoomOne(p);
  S.querySelectorAll('[data-rq]').forEach(b => (b.onclick = () => ((RTA.q = Number(b.dataset.rq)), render())));
  S.querySelectorAll('[data-rfm]').forEach(b => (b.onclick = () => ((RTA.fm = b.dataset.rfm), render())));
  S.querySelector('[data-rtskip]').onclick = () => {
    RTSKIP.add(f);
    RTA = {};
    CDONE = 0;
    render();
  };
  S.querySelector('[data-rtdone]').onclick = () => {
    const was = DRAFT.quality[f],
      e = {q: [was, RTA.q]};
    if (hasF && RTA.fm) e.fm = [gfm, RTA.fm];
    DRAFT.retest = {...(DRAFT.retest || {}), [f]: e};
    RTA = {};
    CDONE = 0;
    saveDraft();
    render();
    toast(
      `Retest: first ${valText('quality', was)}${e.fm ? ` · ${fName(gfm)}` : ''}, now ${valText('quality', e.q[1])}${e.fm ? ` · ${fName(e.fm[1])}` : ''}.`
    );
  };
  bindAuto($v);
  swFit();
}
const cseed = () => {
  let s = store.get('reefid-admin-cseed', 0);
  if (!s) {
    s = 1 + Math.floor(Math.random() * 2147483645);
    store.set('reefid-admin-cseed', s);
  }
  return s;
};
const uOf = f => {
  let h = cseed() ^ 2166136261;
  for (let i = 0; i < f.length; i++) h = Math.imul(h ^ f.charCodeAt(i), 16777619);
  return ((h >>> 0) + 0.5) / 4294967296;
};
function candQueue(src) {
  const N = {},
    O = {},
    M = {},
    cnt = (n, w, own = false) => {
      const k = n + '|' + w;
      if (!(k in N)) {
        const c = covOf(n, w);
        N[k] = c.cap;
        O[k] = new Set(c.L.map(q => q.o).filter(Boolean));
        M[k] = ownObs(c.L);
      }
      return own ? M[k] : N[k];
    };
  // A Check is drawn like a candidate nobody judged (weight 1): the pass's verdict must not decide when it comes up.
  const weight = (n, p, chk) => {
    const vs = capViews(n).map(x => x[0]);
    let v = p.vg || p.view;
    if (v === 'medium' && lv(n) === 2) v = 'wide';
    // A candidate from a colony already in games at another zoom counts 3x: game questions only
    // show views of one colony, so completing a colony adds a several-zoom question.
    const sib = p.o && vs.some(w => w !== v && (cnt(n, w), O[n + '|' + w].has(p.o))) ? 3 : 1,
      // The room factor: the colonies of the candidate's cell; for Pierre's own (ownBonus), his own colonies in that
      // cell, his bonus being a pool apart whose need is measured within it.
      own = ownBonus(p),
      c = vs.includes(v) ? cnt(n, v, own) : Math.min(...vs.map(w => cnt(n, w, own)));
    return ((chk ? 1 : jw(p)) * sib) / Math.pow(1 + c, 3);
  };
  const L = [];
  Object.keys(DATA.gen).forEach(n => {
    const add = entry(n).add || {},
      game = isGame(n),
      vs = capViews(n).map(x => x[0]);
    cands(n).forEach(p => {
      // An applied Check (!) is in play already and still comes up, blind, until he answers it (autoWaits).
      const ax = aOf(p.f),
        chkIn = !!(add[p.f] && ax && !ax.d.held && autoWaits(ax.d, 'add'));
      if (!srcOk(p, src) || (add[p.f] && !chkIn) || rejected(p.f)) return;
      const v = cellView(n, p);
      if (v && VIEWS.some(x => x[0] === v) && !vs.includes(v)) return;
      const full =
          !ownBonus(p) &&
          gameable(p) &&
          VIEWS.some(x => x[0] === v) &&
          (cnt(n, v), N[n + '|' + v] >= capOf(n) && !(p.o && O[n + '|' + v].has(p.o))),
        // The auto-sort (autoRun): a Check waiting for the admin always comes up (full cell or set aside, it is the
        // admin's to answer); an auto decision undone, or a sure judgment the metrics contradict (p.mf), is never set aside.
        chk = !!(ax && ax.d.check),
        und = !!(ax && ax.d.undone);
      L.push({p, n, game, chk, full: full && !chk, aside: aside(p) && !chk && !und && !p.mf, r: -Math.log(uOf(p.f)) / weight(n, p, chk)});
    });
  });
  L.sort((a, b) => b.game - a.game || a.r - b.r);
  const out = [];
  while (L.length) {
    const last = out.length && out[out.length - 1].n,
      i = L.slice(0, 6).findIndex(x => x.n !== last && x.game === L[0].game);
    out.push(L.splice(i < 0 ? 0 : i, 1)[0]);
  }
  return out;
}
let candKey = null;
// Which colony of a full cell to retire for a new one (semi-automatic, for the most variety in the games: easy and
// hard photos, every growth form, several observers). Kept, never suggested: a colony with a photo among
// the first SHEET of the view (the sheet's references), IMR lecture and Pierre's own photos, the only colony of a growth
// form. Among the others, the most to retire first: Poor quality; then a difficulty the cell already has (rated
// colonies, the nearest other colony's difficulty within 0.5) and many answers (well known, little left to learn
// from it); then, on a tie, an observer with many colonies in the cell. Colonies with few answers are kept: their
// rating is still coming (online calibration). Returns the colonies, most to retire first, each with its reasons.
function retireOrder(n, w, cols) {
  const r = rowOf(n, w),
    top = new Set([...r.feat, ...r.rest.slice(0, Math.max(0, SHEET - r.feat.length))].map(p => p.f)),
    PS = STATS || {},
    ans = p => nAns(PS[p.f]),
    who = p =>
      p.imr
        ? ORG.short
        : String(p.a || '')
            .replace(/^\(c\)\s*/i, '')
            .split(',')[0]
            .trim() || '?',
    form = c => {
      const F = c.L.map(p => fOf(p.f)).filter(x => x && x !== 'x' && x !== 'p');
      return F[0] || '';
    },
    forms = {},
    owners = {};
  cols.forEach(c => {
    c.form = form(c);
    if (c.form) forms[c.form] = (forms[c.form] || 0) + 1;
    c.who = who(c.L[0]);
    owners[c.who] = (owners[c.who] || 0) + 1;
    c.ans = c.L.reduce((t, p) => t + ans(p), 0);
    const R = c.L.filter(p => ans(p) >= 3);
    c.d = R.length ? R.reduce((t, p) => t + PS[p.f][0], 0) / R.length : null;
  });
  cols.forEach(c => {
    c.keep = c.L.some(p => top.has(p.f))
      ? 'on the sheet'
      : c.L.some(p => p.imr || p.own)
        ? c.L.some(p => p.imr)
          ? ORG.short
          : 'your photo'
        : c.form && forms[c.form] === 1
          ? `only ${c.form} colony`
          : '';
    const nn = c.d === null ? null : Math.min(...cols.filter(o => o !== c && o.d !== null).map(o => Math.abs(o.d - c.d)), 9);
    c.why = [];
    c.score = 0;
    if (c.q === 1) {
      c.score += 10;
      c.why.push('Poor');
    }
    if (nn !== null && nn < 0.5) {
      c.score += 3 * (1 - nn / 0.5);
      // [text for the tile's title, HTML for the note: the reading as a badge, its raw value in the badge's title].
      c.why.push([
        `recognised by ${recPct(c.d)} (difficulty ${rawNum(c.d)}), like another colony`,
        `recognised by ${recBadge(c.d, {short: 1, of: 'its photos', raw: 'mean photo difficulty'})}, like another colony`
      ]);
    }
    if (c.ans >= 10) {
      c.score += Math.min(2, c.ans / 30);
      c.why.push(`${Math.round(c.ans)} answers`);
    } else if (c.ans < 3) c.score -= 1; // still being rated
    if (owners[c.who] > 2) {
      c.score += 0.5 * Math.min(1, (owners[c.who] - 2) / 5);
      c.why.push(`${owners[c.who]} colonies by ${c.who}`);
    }
  });
  return cols.slice().sort((a, b) => !!a.keep - !!b.keep || b.score - a.score);
}
// Adding to a full cell: one tile per colony of the cell, the suggested one (retireOrder) first and marked, the kept
// ones last; a click moves that colony's photos of the view to "sheet only" and adds the candidate, in one Undo step.
// "Add anyway" goes over the cap.
let REPL_STATS = false;
function renderRepl() {
  // The suggestion reads the photo ratings: fetched once if this page has not loaded them yet (drawn again then).
  if (!STATS && !REPL_STATS) {
    REPL_STATS = true;
    loadStats()
      .catch(() => {})
      .then(() => CREPL && render());
  }
  const {n, f, w} = CREPL,
    p = cands(n).find(x => x.f === f) || photos(n).find(x => x.f === f);
  const done = () => {
    CREPL = null;
    cst().skip.delete(f);
  };
  if (!p) {
    done();
    return render();
  }
  const feat = new Set(rowOf(n, w).feat.map(x => x.f)),
    by = {};
  // Only the colonies the cap counts can be retired for room: never one of Pierre's own (ownBonus).
  covOf(n, w)
    .L.filter(q => !ownBonus(q))
    .forEach(q => (by[q.o || q.f] = by[q.o || q.f] || []).push(q));
  const cols = retireOrder(
      n,
      w,
      Object.entries(by).map(([k, L]) => ({k, L, q: Math.min(...L.map(x => qOf(x.f))), ft: L.some(x => feat.has(x.f))}))
    ),
    sug = cols[0] && !cols[0].keep ? cols[0] : null;
  const QN = {1: 'Poor', 2: 'Fair', 3: 'Good'};
  $v.innerHTML = `<section class="adm-repl">
    <div class="adm-shead"><h2>${uname(n)} · ${esc(label(n, w))} is full</h2></div>
    <p class="note">${cols.length} ${esc(obsLow(ASUBJ))} in the games (cap ${capOf(n)}) · replace which one?${sug ? ` Suggested: the first one${sug.why.length ? ` (${sug.why.map(x => (Array.isArray(x) ? x[1] : esc(x))).join(', ')})` : ''}, for the most variety; any other works too.` : ` Every colony is one to keep (sheet references, ${ORG.short}, your photos, a growth form shown once): choose, or add anyway.`}</p>
    <figure class="adm-repl-new"><img ${crSrc(p)} alt=""><figcaption>New: ${esc(p.t || f)}</figcaption></figure>
    <div class="adm-repl-grid">${cols
      .map(
        c => `<button type="button" class="adm-repl-tile${c === sug ? ' sug' : ''}" data-repl="${esc(c.k)}" title="${esc(c.keep ? 'Kept: ' + c.keep : c.why.map(x => (Array.isArray(x) ? x[0] : x)).join(', ') || 'Nothing against it')}"><img src="${img(c.L[0], 1)}" alt="" loading="lazy">
        <span>${c === sug ? '<b>Suggested</b> · ' : ''}${QN[c.q] || ''}${c.ft ? ' · featured' : ''}${c.L.length > 1 ? ` · ${c.L.length} photos` : ''}${c.keep ? ` · keep (${esc(c.keep)})` : ''}</span></button>`
      )
      .join('')}</div>
    <p class="adm-repl-acts"><button type="button" class="adm-btn" data-ranyway>Add anyway (${cols.length + 1})</button> <button type="button" class="adm-link" data-rcancel>Cancel</button></p>
  </section>`;
  $v.querySelectorAll('[data-repl]').forEach(
    b =>
      (b.onclick = () => {
        const L = (cols.find(c => c.k === b.dataset.repl) || {L: []}).L;
        DRAFT.use = {...(DRAFT.use || {})};
        L.forEach(q => (DRAFT.use[q.f] = 'ref'));
        done();
        ANSWER = f; // a Check's answer, timed (autoWhen); nothing for another photo
        ACT.addc(n, f, null, w); // one draft save, so one Undo step for both
        toast(`Added to ${n}, ${label(n, w)}; the colony it replaces is now on the sheet only.`);
        checkToast(f); // a Check answered here: the agent's answer
      })
  );
  $v.querySelector('[data-ranyway]').onclick = () => {
    done();
    ANSWER = f;
    ACT.addc(n, f, null, w);
    toast(`Added: ${n}, ${label(n, w)} (${cols.length + 1} colonies, over the cap).`);
    checkToast(f); // a Check answered here: the agent's answer
  };
  $v.querySelector('[data-rcancel]').onclick = () => {
    CREPL = null;
    render();
  };
}
// cand build: begin
// The Candidates chip counting the candidates of a unit that already has what it needs, in the same words for every
// subject: what is counted comes from its record (SUBJECTS admin cell, obs), its target from its data (limit).
const fullWords = (S, limit) => ['at target', `of ${S.admin.cell} already at their target (${limit})`];
// Photos › Candidates, one swiper for every subject (docs/reviews/2026-11-19-admin-one-engine.md §5 step 5, Dup-3;
// docs/spec/admin-photos.md). renderCand(S) draws the frame: the queue's switch, the row of toggles (what the queue leaves
// out), the empty page, the card and its decision bar, the photo that does not load, the keys. What differs between subjects
// is a builder in CAND_BUILD, picked by the data shape the subject declares (SUBJECTS flat: treeShape, as TREE_BUILD and
// reg(S) are): `flat` here (the corals: candQueue over data.json and cand.json, a genus x view cell as the unit of the cap,
// quality and growth form, the Retest cards) and `tree` in admin-fish.js, which loads after this file (the tree subjects:
// autosort.js treeQueue, a species' target, the rubric's rows, the photos in play). A builder's members, the same in both:
//   ready()           its files are read; load(): a promise of them (the page draws again when it comes)
//   instead(S)        true when it drew a page of its own that replaces the swiper whatever the queue (the corals' choice of
//                     the colony a new photo replaces in a full cell)
//   queue(S, shown)   one render's queue Q: {S, rows: the queue in force, each row {p, chk, full, aside}, unjudged: the rows
//                     the judging pass has not seen} (shown(row): the frame's filter: skipped, full, set aside)
//   seg(Q, shown, live) the queue's switch (the corals' sources, the tree subjects' All | Checks), '' when it has none
//   words(Q, shown)   the toggles' words: {lead: a chip before the others or '', full: [word, tail of its title], aside: tail
//                     of its title, judge: its title}
//   auto(det, chip)   the auto-sort's line: the Auto chip alone (chip), or its details (det)
//   interlude(Q, seg) true when it drew a card of its own in the queue's place (the corals' Retest)
//   card(Q, c)        the parts of row c's card: {cls, attrs, photo, head, caption, judge, strip, rows, not, tool, crop, adds:
//                     [{v, t, sug}]}; a Check (c.chk) is blind: only the admin's own values
//   add(Q, c, v), reject(Q, c), exclude(Q, c), zoom(Q, c), crop(Q, c)   what each button of the card does (one draft write,
//                     one Undo step, then the answer to a Check)
//   bind(Q, scope, c) the builder's own controls: the card's (c: rows, Not this, Tags, photos in play), the switch's and the
//                     auto block's
// Never a test on which subject: a builder knows only its data shape.
const CAND_BUILD = {
    // The corals: every genus's candidates (cand.json read by candQueue), the genus x view cell the unit of the cap.
    flat: {
      ready: () => true,
      load: () => Promise.resolve(),
      instead() {
        if (!CREPL) return false;
        renderRepl();
        return true;
      },
      queue(S, shown) {
        // An empty source gives way to the first source, in priority order, that still has candidates to go through, rather
        // than open on "No candidate left". Only a source with no candidate at all: one whose candidates are skipped or wait
        // in full cells stays, so they can still be shown.
        if (!candQueue(CSRC).length) {
          const s = FB.srcs()
            .map(([k]) => k)
            .find(k => candQueue(k).filter(shown).length);
          if (s) CSRC = s;
        }
        return {S, rows: candQueue(CSRC), unjudged: candQueue('all').filter(x => !x.p.j).length};
      },
      seg: (Q, shown, live) => FB.sources(CSRC, s => (s === CSRC ? live.length : candQueue(s).filter(shown).length)),
      words: Q => ({
        lead: '',
        full: fullWords(
          Q.S,
          `${[...new Set(Q.rows.filter(x => x.full).map(x => capOf(x.n)))].sort((a, b) => b - a).join(' or ')} ${obsLow(Q.S)}`
        ),
        aside: 'set aside by the pre-sort (unusable, several corals, comparison image or near-duplicate)',
        // Reminder: the judging agent runs on demand.
        judge: 'Ask your agent for the candidate pass (judging/BRIEF.md)'
      }),
      auto: (det, chip) => autoBlock(det, chip),
      interlude(Q, seg) {
        const rt = retestNext();
        if (!rt) return false;
        renderRetest(rt, seg);
        return true;
      },
      card(Q, c) {
        const {p, n, chk} = c,
          // A Check is blind (the admin's answer is compared with the judgment): no judgment line, no dashed guesses, no
          // suggested view or crop; a Check tag instead.
          sug = w => !chk && (p.vg || p.view) === w,
          link = /^https?:/.test(p.o || '')
            ? `<a class="adm-swlink" href="${esc(p.o)}" target="_blank" rel="noopener" title="iNaturalist">iNat ↗</a>`
            : p.pg
              ? `<span class="adm-swlink">p. ${esc(p.pg)}</span>`
              : '';
        return {
          cls: '',
          attrs: ` data-g="${esc(n)}"`,
          photo: crSrc(chk ? {...p, j: null} : p),
          head: `<a class="adm-swg" href="${esc(genusHref(n))}" title="Genus page">${uname(n)}${p.from ? `<small>from ${esc(unameT(p.from))}</small>` : ''}</a>`,
          caption: `${srcTag(p)}<span class="adm-t">${esc(p.t || '')}</span>${link}`,
          judge: chk ? '' : jLine(p),
          strip: '',
          rows: qSeg(p, chk) + fSeg(p, chk),
          not: p.from ? '' : notThis(n),
          tool: '',
          crop: crOn(p.f),
          adds: capViews(n).map(([w]) => ({v: w, t: label(n, w), sug: sug(w)}))
        };
      },
      add(Q, c, w) {
        const {p, n, chk} = c;
        if (gameable(p) && !ownBonus(p) && cellFull(n, w, p.o)) {
          CREPL = {n, f: p.f, w};
          return render();
        }
        CDONE++;
        if (chk) ANSWER = p.f; // his answer to a Check, timed with this save (autoWhen)
        ACT.addc(n, p.f, null, w);
        toast(`Added: ${n}, ${label(n, w)}.`);
        if (chk) checkToast(p.f); // after the admin's answer to a Check, the agent's
      },
      reject(Q, c) {
        CDONE++;
        const f = c.p.f,
          k = entry(c.n);
        if (c.chk) ANSWER = f;
        // An applied Check (its add in play) answered Reject: its add goes too, in the same Undo step.
        if ((k.add || {})[f]) {
          const a = {...k.add};
          delete a[f];
          const e = {...k, add: a};
          if (!Object.keys(a).length) delete e.add;
          if (Object.keys(e).length) DRAFT.genera[c.n] = e;
          else delete DRAFT.genera[c.n];
        }
        DRAFT.seen = {...(DRAFT.seen || {}), [CK(f)]: 1};
        saveDraft();
        render();
        if (c.chk) checkToast(f);
      },
      exclude(Q, c) {
        CDONE++;
        // × is Remove, the photo excluded for good: his answer to a Check, like Reject (integrator's call, 2026-12-10).
        if (c.chk) ANSWER = c.p.f;
        ACT.remove(c.n, c.p.f);
        if (c.chk) checkToast(c.p.f, true);
      },
      zoom: (Q, c) => zoomOne({...(c.chk ? {...c.p, j: null} : c.p), genus: c.n}),
      // Blind on a Check too: the editor starts from the admin's own crop or the full photo, not the agent's.
      crop: (Q, c) => cropEditor(c.chk ? {...c.p, j: null} : c.p),
      bind(Q, scope, c) {
        const sel = c && scope.querySelector('select[data-act="out"]');
        if (sel)
          sel.onchange = () => {
            if (!sel.value) return;
            const to = sel.value;
            CDONE++;
            if (c.chk) ANSWER = c.p.f;
            ACT.out(c.n, c.p.f, null, to);
            toast(to === 'cmp' ? 'Kept for the look-alike comparison.' : `Sent to ${to}.`);
            if (c.chk) checkToast(c.p.f);
          };
        if (c) {
          bindQ();
          bindF(scope.querySelector('.adm-sw'));
        }
        bindBar(scope, {redraw: render, src: true});
        bindAuto(scope);
      }
    }
  },
  // A subject's data shape (SUBJECTS flat), its builder (null while admin-fish.js, the tree builder's file, has not loaded).
  candBuild = S => CAND_BUILD[treeShape(S)] || null,
  // This tab's choices in a subject's swiper, one set each: the candidates skipped, those of full cells (or species at their
  // target) and those the pass set aside shown too, and the card the admin is setting values or a crop on (pin: it stays on
  // screen until he decides it, skips it or sends it elsewhere, every other render, an Undo included, shows the queue's first).
  CST = {},
  cst = (S = ASUBJ) => CST[S.id] || (CST[S.id] = {skip: new Set(), full: false, aside: false, pin: null});
function renderCand(S) {
  const B = candBuild(S);
  status();
  if (!B) {
    $v.innerHTML = '<p class="note">Loading…</p>';
    return addEventListener('load', () => cur === 'photos/candidates' && render(), {once: true});
  }
  if (!B.ready()) {
    $v.innerHTML = '<p class="note">Loading…</p>';
    B.load().then(() => cur === 'photos/candidates' && render());
    return;
  }
  if (B.instead(S)) return;
  const st = cst(S),
    shown = x => !st.skip.has(x.p.f) && (st.full || !x.full) && (st.aside || !x.aside),
    Q = B.queue(S, shown),
    nFull = Q.rows.filter(x => x.full).length,
    nAside = Q.rows.filter(x => x.aside).length,
    live = Q.rows.filter(shown),
    c = live.find(x => x.p.f === st.pin) || live[0],
    nx = live.find(x => x !== c),
    W = B.words(Q, shown),
    seg =
      B.seg(Q, shown, live) +
      // What the queue leaves out, as one row of small toggles (lines of notes would take the photo's room on a phone);
      // each chip's tooltip says what it is.
      candFlags(
        `${W.lead}${
          nFull
            ? `<button type="button" class="adm-chip adm-cfull" data-cfull aria-pressed="${st.full}" title="${nFull} candidate${nFull === 1 ? '' : 's'} ${W.full[1]}: ${st.full ? 'tap to hide them' : 'tap to show them'}">${nFull} ${W.full[0]}</button>`
            : ''
        }${
          nAside
            ? `<button type="button" class="adm-chip adm-caside" data-caside aria-pressed="${st.aside}" title="${nAside} ${W.aside}: ${st.aside ? 'tap to hide them' : 'tap to show them'}">${nAside} set aside</button>`
            : ''
        }${Q.unjudged ? `<span class="adm-chip adm-cjudge" title="${W.judge}">${Q.unjudged} not judged yet</span>` : ''}`,
        B.auto(false, true)
      ) +
      B.auto();
  if (B.interlude(Q, seg)) return;
  if (!c) {
    const sk = Q.rows.filter(x => st.skip.has(x.p.f)).length;
    $v.innerHTML = `<section class="adm-sw adm-swempty">${seg}<p class="note">${sk ? `${sk} skipped.` : 'No candidate left.'}</p>${sk ? '<button type="button" class="adm-btn" data-again>Show the skipped ones</button>' : ''}</section>${B.auto(true)}`;
  } else {
    const {p, chk} = c,
      f = p.f,
      P = B.card(Q, c);
    $v.innerHTML = `<section class="adm-sw${P.cls}${chk ? ' adm-blind' : ''}" data-f="${esc(f)}"${P.attrs}>${seg}
      <figure class="adm-swcard">
        <button type="button" class="adm-swph" data-zoom aria-label="Enlarge"><img ${P.photo} alt=""></button>
        ${P.head}
        <button type="button" class="adm-swx" data-x>Remove</button>
        <figcaption>${chk ? '<span class="adm-src adm-chk" title="Check">Check</span>' : ''}${P.caption}</figcaption>
      </figure>${P.judge}${P.strip}
      <div class="adm-acts adm-swacts">${P.rows}<div class="adm-swrow">${P.not}<button type="button" class="adm-swcrop${P.crop ? ' on' : ''}" data-crop aria-pressed="${!!P.crop}">Crop</button>${P.tool}<button type="button" data-skip>Skip</button></div></div>
      <div class="adm-swbar"><button type="button" class="rej" data-rej>✕ Reject</button>${P.adds.map(({v, t, sug}, i) => `<button type="button" class="add${sug ? ' sug' : ''}" data-add="${esc(v)}" title="${sug ? 'Suggested · ' : ''}Add (${i + 1})">+ ${t}</button>`).join('')}</div>
    </section>${B.auto(true)}`;
    if (nx && nx.p.src) new Image().src = img(nx.p);
    // A remote photo that does not load (its host down, or the photo gone at the source): said on the card, with its link.
    // Only on its own card: a photo of a card already gone (Skip, a click) that fails later says nothing.
    const im = $v.querySelector('.adm-swph img'),
      fc = $v.querySelector('.adm-swcard figcaption');
    if (im && fc)
      im.addEventListener('error', () => {
        if (fc.isConnected && !fc.querySelector('.adm-fbad'))
          fc.insertAdjacentHTML('afterbegin', '<span class="adm-src rej adm-fbad">Photo not loading</span>');
      });
    const sw = $v.querySelector('.adm-sw'),
      // a decision: the card is no longer skipped or pinned
      done = () => {
        st.skip.delete(f);
        st.pin = null;
      };
    sw.querySelectorAll('[data-add]').forEach(
      b =>
        (b.onclick = () => {
          done();
          B.add(Q, c, b.dataset.add);
        })
    );
    sw.querySelector('[data-rej]').onclick = () => {
      done();
      B.reject(Q, c);
    };
    sw.querySelector('[data-skip]').onclick = () => {
      st.pin = null;
      st.skip.add(f);
      render();
    };
    sw.querySelector('[data-x]').onclick = () => {
      done();
      B.exclude(Q, c);
    };
    sw.querySelector('[data-zoom]').onclick = () => B.zoom(Q, c);
    sw.querySelector('[data-crop]').onclick = () => B.crop(Q, c);
  }
  B.bind(Q, $v, c);
  [
    ['[data-caside]', 'aside'],
    ['[data-cfull]', 'full']
  ].forEach(([sel, k]) => {
    const b = $v.querySelector(sel);
    if (b)
      b.onclick = () => {
        st[k] = !st[k];
        render();
      };
  });
  const ag = $v.querySelector('[data-again]');
  if (ag)
    ag.onclick = () => {
      st.skip.clear();
      render();
    };
  candKeys();
}
// cand build: end
// The swiper's keys, every subject's (renderCand): ← Reject, → Skip, 1-3 the Add buttons.
// Where the swiper starts on the page, under the header, the tab row and the demo banner (admin.css .adm-sw: its
// height is the screen below it, so the decision bar stays on the first screen). Read after each
// swiper render and when something above it changes size.
function swFit() {
  const S = $v.querySelector('.adm-sw');
  if (S) document.documentElement.style.setProperty('--sw-top', Math.round(S.getBoundingClientRect().top + scrollY) + 'px');
}
function candKeys() {
  swFit(); // every swiper's render ends here
  if (!candKey) {
    candKey = e => {
      if (
        cur !== 'photos/candidates' ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.target.closest('input,textarea,select') ||
        !$('lightbox').hidden
      )
        return;
      const S = $v.querySelector('.adm-sw[data-f]');
      if (!S) return;
      const b =
        e.key === 'ArrowLeft'
          ? S.querySelector('[data-rej]')
          : e.key === 'ArrowRight'
            ? S.querySelector('[data-skip]')
            : /^[1-3]$/.test(e.key)
              ? S.querySelectorAll('[data-add]')[e.key - 1]
              : null;
      if (b) {
        e.preventDefault();
        b.click();
      }
    };
    addEventListener('keydown', candKey);
  }
}
// Crop editor (full screen): drag the frame or its corners; Save keeps it in the draft, Full photo removes it.
// The frame is in fractions of the ORIGINAL photo, so the editor always shows the original (iNat large), never the
// local file, which is already cropped once a crop has been applied (re-editing it would compound the two crops).
// ⟲ / ⟳ turn the photo a quarter left or right, 0° puts it back (curation.json rot): the photo and
// its frame turn together (a CSS rotate of the box), the frame staying in fractions of the original, as the workflow
// cuts the crop first and then turns it (tools/photos.py turn). Save writes the crop and the rotation as one Undo step.
// opt (the fish Candidates, admin-fish.js): {start, rot, save(v, full, rot)} in place of the coral crops and rotations.
function cropEditor(p, opt) {
  // A lecture photo (REE-60) starts from the framing in force: its crop entry, else how the lecture framed it (p.cr, p.ro).
  const lec = !opt && p.imr ? lectureFrame(p.f, p.cr, p.ro, DRAFT.crop, DRAFT.rot) : null,
    lb = $('lightbox'),
    c0 = (opt ? opt.start : lec ? lec[0] : crOf(p.f) || sugCrop(p)) || [0, 0, 1, 1];
  let c = c0.slice(),
    ro = rotNorm(opt ? opt.rot : lec ? lec[1] : roOf(p.f));
  const ro0 = ro;
  lb.innerHTML = `<div class="adm-crop"><div class="adm-cropbox"><img src="${p.src ? p.src.replace('/original.', '/large.') : img(p)}" alt="" draggable="false"><div class="adm-cropfr"><i data-h="lt"></i><i data-h="rt"></i><i data-h="lb"></i><i data-h="rb"></i></div></div>
    <div class="adm-cropbar"><button type="button" data-c="cancel">Cancel</button><button type="button" data-c="full">Full photo</button><button type="button" class="ok" data-c="save">Save</button></div>
    <div class="adm-cropbar adm-rotbar" role="group" aria-label="Rotation"><button type="button" data-r="-90" title="Rotate left" aria-label="Rotate left">⟲</button><button type="button" data-r="0" title="No rotation" aria-label="No rotation"${ro ? '' : ' disabled'}>0°</button><button type="button" data-r="90" title="Rotate right" aria-label="Rotate right">⟳</button></div></div>`;
  lb.hidden = false;
  const box = lb.querySelector('.adm-cropbox'),
    im = box.querySelector('img'),
    fr = box.querySelector('.adm-cropfr'),
    MIN = 0.08;
  const draw = () => {
    Object.assign(fr.style, {
      left: c[0] * 100 + '%',
      top: c[1] * 100 + '%',
      width: (c[2] - c[0]) * 100 + '%',
      height: (c[3] - c[1]) * 100 + '%'
    });
  };
  // On a touch screen the photo keeps EDGE px from each side: a crop dragged to the screen's edge would set off the
  // phone's back / forward swipe, and the page would change.
  const EDGE = matchMedia('(pointer: coarse)').matches ? 40 : 12;
  // Turned a quarter, the box (the photo's own frame) shows h x w: it is sized so that fits, and its margins give the
  // page the room it takes turned.
  const fit = () => {
    const W = innerWidth - 2 * EDGE,
      H = innerHeight - 170,
      r = im.naturalWidth / im.naturalHeight || 1.33,
      q = ro % 180,
      w = q ? Math.min(H, W * r) : Math.min(W, H * r),
      h = w / r;
    box.style.width = w + 'px';
    box.style.height = h + 'px';
    box.style.transform = ro ? `rotate(${ro}deg)` : '';
    box.style.margin = q ? `${(w - h) / 2}px ${(h - w) / 2}px` : '';
    lb.querySelector('[data-r="0"]').disabled = !ro;
    draw();
  };
  im.complete ? fit() : (im.onload = fit);
  addEventListener('resize', fit);
  let drag = null;
  box.onpointerdown = e => {
    e.preventDefault();
    const h = e.target.dataset.h || (e.target === fr ? 'move' : null);
    if (!h) return;
    box.setPointerCapture(e.pointerId);
    // The box's own size (offsetWidth: before its rotation), the drag turned back into its axes (rotDelta).
    drag = {h, x: e.clientX, y: e.clientY, c: c.slice(), w: box.offsetWidth, hh: box.offsetHeight};
  };
  box.onpointermove = e => {
    if (!drag) return;
    const [mx, my] = rotDelta(e.clientX - drag.x, e.clientY - drag.y, ro),
      dx = mx / drag.w,
      dy = my / drag.hh,
      o = drag.c,
      cl = (v, a, b) => Math.min(b, Math.max(a, v));
    if (drag.h === 'move') {
      const w = o[2] - o[0],
        h = o[3] - o[1],
        l = cl(o[0] + dx, 0, 1 - w),
        t = cl(o[1] + dy, 0, 1 - h);
      c = [l, t, l + w, t + h];
    } else {
      c = o.slice();
      if (drag.h[0] === 'l') c[0] = cl(o[0] + dx, 0, o[2] - MIN);
      else c[2] = cl(o[2] + dx, o[0] + MIN, 1);
      if (drag.h[1] === 't') c[1] = cl(o[1] + dy, 0, o[3] - MIN);
      else c[3] = cl(o[3] + dy, o[1] + MIN, 1);
    }
    draw();
  };
  box.onpointerup = box.onpointercancel = () => {
    drag = null;
  };
  const close = () => {
    lb.hidden = true;
    lb.innerHTML = '';
    removeEventListener('resize', fit);
  };
  lb.querySelectorAll('[data-r]').forEach(
    b =>
      (b.onclick = () => {
        ro = +b.dataset.r ? rotStep(ro, +b.dataset.r) : 0;
        fit();
      })
  );
  lb.querySelectorAll('[data-c]').forEach(
    b =>
      (b.onclick = () => {
        const a = b.dataset.c;
        if (a === 'full') {
          c = [0, 0, 1, 1];
          draw();
          return;
        }
        if (a === 'save' && opt) {
          const v = c.map(x => Math.round(x * 1000) / 1000);
          close();
          return opt.save(v, v[0] <= 0 && v[1] <= 0 && v[2] >= 1 && v[3] >= 1, ro);
        }
        if (a === 'save') {
          const v = c.map(x => Math.round(x * 1000) / 1000),
            full = v[0] <= 0 && v[1] <= 0 && v[2] >= 1 && v[3] >= 1;
          // A lecture photo saved as it was opened writes nothing (its crop entry would only differ by the rounding, and
          // make the workflow download its original again for the same picture).
          if (lec && same(c, c0) && ro === ro0) {
            close();
            return;
          }
          DRAFT.crop = {...(DRAFT.crop || {})};
          // Full photo over a suggested crop: kept as an explicit no-crop, so the suggestion does not come back (nor
          // get written with the add, ACT.addc). Read from data/suggest.json: a Check's card is blind (no j) but has one.
          // A lecture photo's Full photo is always written: the baseline it replaces is a crop (lectureFrame).
          if (full && !lec && !(((SUG && SUG.cand) || {})[p.f] || {}).c) delete DRAFT.crop[p.f];
          else if (full) DRAFT.crop[p.f] = [0, 0, 1, 1];
          else DRAFT.crop[p.f] = v;
          // An empty map stays (output() leaves it out of the file): with the key gone, the next merge (merge3) would drop
          // the rotations another device published meanwhile, as a reset crop leaves DRAFT.crop {}.
          DRAFT.rot = rotSet(DRAFT.rot, p.f, ro);
          saveDraft();
        }
        close();
        render();
      })
  );
}

/* ---------- Save / download ---------- */
// Publish and Download share one body. Each subject's part follows SAVED, the latest published file. Keep the flat
// subject's keys together so the out door can tell a genus id from a name for display.
const draftOut = D => {
  const flat = {...D};
  TREES.forEach(S => delete flat[curKey(S)]);
  const out = {...D, ...doorOut(flat, ADM0.id, SAVED)};
  TREES.forEach(S => {
    const k = curKey(S);
    if (D[k]) out[k] = doorOut(D[k], S.id, SAVED);
  });
  return out;
};
const output = (C0 = DRAFT) => {
  const C = draftOut(C0);
  // The content file and the curation can move separately. Keep DATA's order and the published spelling.
  const genera = {},
    keys = new Map(Object.keys(C.genera).map(n => [idIn(n, ADM0.id), n]));
  Object.keys(DATA.gen)
    .map(n => keys.get(idIn(n, ADM0.id)))
    .filter(n => n && C.genera[n])
    .forEach(n => {
      genera[n] = C.genera[n];
    });
  const quality = {};
  Object.keys(C.quality || {})
    .sort()
    .forEach(f => {
      quality[f] = C.quality[f];
    });
  const exclude = {};
  Object.keys(C.exclude || {})
    .sort()
    .forEach(f => {
      exclude[f] = C.exclude[f];
    });
  const form = {};
  Object.keys(C.form || {})
    .sort()
    .forEach(f => {
      form[f] = C.form[f];
    });
  const gf = {};
  Object.keys(C.gf || {})
    .sort()
    .forEach(f => {
      gf[f] = C.gf[f];
    });
  const flag = {};
  Object.keys(C.flag || {})
    .sort()
    .forEach(f => {
      flag[f] = C.flag[f];
    });
  const use = {};
  Object.keys(C.use || {})
    .sort()
    .forEach(f => {
      use[f] = C.use[f];
    });
  const seen = {};
  Object.keys(C.seen || {})
    .sort()
    .forEach(k => {
      seen[k] = C.seen[k];
    });
  const mont = {};
  Object.keys(C.mont || {})
    .sort()
    .forEach(k => {
      mont[k] = C.mont[k];
    });
  const crop = {};
  Object.keys(C.crop || {})
    .sort()
    .forEach(k => {
      crop[k] = C.crop[k];
    });
  // Rotations: only a real one (90, 180, 270) is published.
  const rot = {};
  Object.keys(C.rot || {})
    .sort()
    .forEach(k => {
      if (rotNorm(C.rot[k])) rot[k] = rotNorm(C.rot[k]);
    });
  const single = {};
  Object.keys(C.single || {})
    .sort()
    .forEach(k => {
      single[k] = C.single[k];
    });
  const tile = {};
  Object.keys(C.tile || {})
    .sort()
    .forEach(k => {
      if ((C.tile[k] || []).length) tile[k] = C.tile[k];
    });
  // The auto-sort's log, one map per day, and the blind retests (autosort.js).
  const sorted = o =>
    Object.keys(o || {})
      .sort()
      .reduce((a, k) => ((a[k] = o[k]), a), {});
  const auto = {};
  Object.keys(C.auto || {})
    .sort()
    .forEach(d => {
      if (Object.keys(C.auto[d] || {}).length) auto[d] = sorted(C.auto[d]);
    });
  const retest = sorted(C.retest);
  // each tree subject's part (SUBJECTS admin.cur: "fish", "seaslug"), as published (fishOut)
  const trees = TREES.map(S => [S.admin.cur, fishOut(C[S.admin.cur])]).filter(([, v]) => Object.keys(v).length);
  // The content editor's edits of the subject whose part is the top level (core.js contentOut: sorted, no empty map).
  const content = contentOut(C.content);
  // The admin's state of the points to handle (To do › Points): by point id, each point's fields sorted.
  const points = {};
  Object.keys(C.points || {})
    .sort()
    .forEach(k => {
      const o = C.points[k] || {};
      if (Object.keys(o).length) points[k] = {...sorted(o), ...(o.a ? {a: sorted(o.a)} : {})};
    });
  // The answers to the review sets (To do › Reviews; reviews.js): by set, then item, each answer's maps sorted.
  const review = {};
  Object.keys(C.review || {})
    .sort()
    .forEach(s => {
      const S = {};
      Object.keys(C.review[s] || {})
        .sort()
        .forEach(id => {
          const a = C.review[s][id] || {};
          if (Object.keys(a).length) S[id] = {...sorted(a), ...(a.l ? {l: sorted(a.l)} : {}), ...(a.w ? {w: sorted(a.w)} : {})};
        });
      if (Object.keys(S).length) review[s] = S;
    });
  // The players' reports set aside (Stand-by) or dismissed (To do › Reports; reports.js): by report id.
  const reps = sorted(C.reps);
  return {
    v: 1,
    genera,
    ...(Object.keys(quality).length ? {quality} : {}),
    ...(Object.keys(gf).length ? {gf} : {}),
    ...(Object.keys(form).length ? {form} : {}),
    ...(Object.keys(exclude).length ? {exclude} : {}),
    ...(Object.keys(flag).length ? {flag} : {}),
    ...(Object.keys(use).length ? {use} : {}),
    ...(Object.keys(single).length ? {single} : {}),
    ...(Object.keys(seen).length ? {seen} : {}),
    ...(Object.keys(mont).length ? {mont} : {}),
    ...(Object.keys(crop).length ? {crop} : {}),
    ...(Object.keys(rot).length ? {rot} : {}),
    ...(Object.keys(tile).length ? {tile} : {}),
    ...(Object.keys(auto).length ? {auto} : {}),
    ...(Object.keys(retest).length ? {retest} : {}),
    ...Object.fromEntries(trees),
    ...(Object.keys(content).length ? {content} : {}),
    ...(Object.keys(points).length ? {points} : {}),
    ...(Object.keys(review).length ? {review} : {}),
    ...(Object.keys(reps).length ? {reps} : {})
  };
};
// curation.json "fish" as published (autosort.js "Fish curation"): each map sorted by key, empty maps left out, the
// auto log one sorted map per day, as the coral keys; the content editor's edits as core.js contentOut writes them.
function fishOut(F) {
  const out = {};
  Object.keys(F || {})
    .sort()
    .forEach(k => {
      const m = F[k];
      if (!m || typeof m !== 'object' || Array.isArray(m)) return;
      if (k === 'content') {
        const c = contentOut(m);
        if (Object.keys(c).length) out[k] = c;
        return;
      }
      const o = {};
      Object.keys(m)
        .sort()
        .forEach(x => {
          const v = m[x];
          if (k === 'auto') {
            if (v && Object.keys(v).length)
              o[x] = Object.fromEntries(
                Object.keys(v)
                  .sort()
                  .map(f => [f, v[f]])
              );
          } else if (v != null) o[x] = v;
        });
      if (Object.keys(o).length) out[k] = o;
    });
  return out;
}
// Who publishes, shown in the commit message: the token's GitHub login, else the
// name synced in this browser. Looked up once per page; a failure only leaves the name out.
let AUTHOR;
const author = async () =>
  AUTHOR !== undefined
    ? AUTHOR
    : (AUTHOR =
        (await fetch('https://api.github.com/user', {headers: {Accept: 'application/vnd.github+json', Authorization: `Bearer ${TOKEN}`}})
          .then(r => (r.ok ? r.json() : {}))
          .then(j => j.login || '')
          .catch(() => '')) || ((store.get('reefid-account', null) || {}).name || '').trim());
// What Publish will send, asked before it goes: counts per kind of change, then the genera
// touched with what changed in each.
const nDiff = (a, b) =>
  [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].filter(k => !same((a || {})[k], (b || {})[k])).length;
// Tree subject S's part in the publish summary (pubSummary), in its words (SUBJECTS card: "fish", "sea slug"): the photos
// in play, removed (the one Remove: exclude), set aside (seen) or marked Not this; each rank of its tree apart (ranksOf, fuRankOf: from SUBJECTS sheets), its unit's
// own choices (Photos › Tree: cover, featured, Validated; its part's genera), then the covers of the narrower ranks ("fish
// family", "fish genus cover", "fish species cover"), picked on the same page (the same map, under the genus's 'g:' id or
// the species' id); its flags, rotations, look-alike pairs (Photos › Look-alikes: its part's mont) and auto-sort decisions.
// rest: without the kinds Publish's review lists line by line (admin-publish.js: removals, Not this species, covers).
// A row: [count, singular, plural, the keys of its part it counts (pubSummary's cover of pubParts)].
const treeSummary = (S, rest) => {
  const k = S.admin.cur,
    D = DRAFT[k] || {},
    V = SAVED[k] || {},
    w = S.card,
    // a unit's choices but its cover, the units with no other choice left out
    noCover = m =>
      Object.fromEntries(
        Object.entries(m || {})
          .map(([x, e]) => [x, Object.fromEntries(Object.entries(e || {}).filter(([c]) => c !== 'cover'))])
          .filter(([, e]) => Object.keys(e).length)
      ),
    at = x => [`${k}.${x}`];
  return [
    [nDiff(D.add, V.add), `${w} photo in play`, `${w} photos in play`, at('add')],
    [rest ? 0 : nDiff(D.exclude, V.exclude), `${w} photo removed`, `${w} photos removed`, at('exclude')],
    [nDiff(D.seen, V.seen), `${w} photo set aside`, `${w} photos set aside`, at('seen')],
    [rest ? 0 : nDiff(D.out, V.out), `${w} photo not this species`, `${w} photos not this species`, at('out')],
    ...ranksOf(S).map((r, i) => {
      const pick = m => Object.fromEntries(Object.entries((rest ? noCover : x => x)(m) || {}).filter(([x]) => fuRankOf(S, x) === r));
      return [
        nDiff(pick(D.genera), pick(V.genera)),
        i ? `${w} ${r} cover` : `${w} ${r}`,
        i ? '' : `${w} ${r.replace(/y$/, 'ie')}s`,
        at('genera')
      ];
    }),
    // A photo's tags, ease and phase (its tile on Photos › Tree, an accepted light proposal) and its crop (REE-415: they
    // were sent but never counted).
    [nDiff(D.tags, V.tags), `${w} photo's tags`, `${w} photos' tags`, at('tags')],
    [nDiff(D.ease, V.ease), `${w} photo's ease`, `${w} photos' ease`, at('ease')],
    [nDiff(D.phase, V.phase), `${w} photo's phase`, `${w} photos' phase`, at('phase')],
    [nDiff(D.crop, V.crop), `${w} crop`, '', at('crop')],
    [nDiff(D.flag, V.flag), `${w} triage flag`, '', at('flag')],
    [nDiff(D.rot, V.rot), `${w} photo rotation`, '', at('rot')],
    [nDiff(D.mont, V.mont), `${w} look-alike pair`, '', at('mont')],
    [nDiff(D.names, V.names), `${w} name exception`, '', at('names')],
    [nDiff(D.cn, V.cn), `${w} common name list`, '', at('cn')],
    [nDiff(...[D, V].map(c => untimed(Object.assign({}, ...Object.values(c.auto || {}))))), `${w} auto-sort decision`, '', at('auto')]
  ];
};
// Every part of curation.json the draft would change (admin-publish-pure.js pubPartsOf, REE-415): the one difference the
// Publish button (status0) and its review (pubSummary, admin-publish.js pubAsk) both read, so they never disagree. The
// draft and the published file each as Publish writes them (output), compared without key order. PUB_SAVED keeps the
// published file's output while it is the same object.
const PUB_SAVED = {};
function pubParts() {
  return pubPartsOf(DRAFT, SAVED, output, new Set(TREES.map(curKey)), PUB_SAVED);
}
function pubWord(t) {
  return `${(TREES.find(S => curKey(S) === t) || {card: t}).card} `;
}
// rest: only the kinds Publish's review does not list line by line (admin-publish.js pubChanges: photos excluded, photos moved,
// Not this species, covers, reports marked); the review shows them under "Also". Without it, every kind (the tests', the old text).
// Every part the draft would change (pubParts) that no kind counts gets a line of its own, last (REE-415: Publish never
// asks blind): the auto-sort's timings alone ("3 auto-sort timings"), else "1 other change (form)".
function pubSummary(rest) {
  const W = {
    feat: 'featured',
    cover: 'cover',
    hide: 'hidden',
    move: 'view moves',
    add: 'added photos',
    out: 'not this genus',
    lv: 'zooms',
    ok: 'validated'
  };
  // the kinds, each row [count, singular, plural, the parts it counts (pubPart)]
  const tp = x => TREES.map(S => `${curKey(S)}.${x}`);
  const kinds = rest => [
    [nDiff(DRAFT.quality, SAVED.quality), 'quality rating', '', ['quality']],
    [nDiff(DRAFT.gf, SAVED.gf), 'growth form', '', ['gf']],
    [rest ? 0 : nDiff(DRAFT.exclude, SAVED.exclude), 'exclusion', '', ['exclude']],
    [nDiff(seenOf(DRAFT, 'cand'), seenOf(SAVED, 'cand')), 'candidate review', '', ['seen']],
    [nDiff(seenOf(DRAFT, ''), seenOf(SAVED, '')) + nDiff(DRAFT.use, SAVED.use), 'triage suggestion', '', ['seen', 'use']],
    // A report's status (Done, Stand-by, Dismissed, Reopen): one per report whose status changed.
    [rest ? 0 : repsChangedN(), 'report status', 'report statuses', ['reps', 'seen']],
    [nDiff(DRAFT.flag, SAVED.flag), 'triage flag', '', ['flag']],
    [nDiff(DRAFT.crop, SAVED.crop), 'crop', '', ['crop']],
    [nDiff(DRAFT.rot, SAVED.rot), 'rotation', '', ['rot']],
    [nDiff(DRAFT.single, SAVED.single), 'several-corals mark', '', ['single']],
    [nDiff(DRAFT.mont, SAVED.mont), 'look-alike pair', '', ['mont']],
    [nDiff(DRAFT.tile, SAVED.tile), 'growth-form tile', '', ['tile']],
    // Decisions, not the times of the admin's answers (@t, autoWhen): the answer is counted under its own kind above.
    [nDiff(...[DRAFT, SAVED].map(c => untimed(Object.assign({}, ...Object.values(c.auto || {}))))), 'auto-sort decision', '', ['auto']],
    [nDiff(DRAFT.retest, SAVED.retest), 'retest', '', ['retest']],
    // Each tree subject's part (curation.json "fish", "seaslug": SUBJECTS admin.cur), in its words (SUBJECTS card): the
    // photos in play, set aside or marked Not this, its choices per rank, its photos' tags, ease, phase and crops, its
    // flags, rotations, look-alike pairs, and the auto-sort's decisions.
    ...TREES.flatMap(S => treeSummary(S, rest)),
    // The light re-judge's proposals answered (Photo review › Light proposals, admin-light.js): accepted, kept.
    ...(typeof lightSummary === 'function' ? lightSummary() : []).map(([c, t, ts]) => [c, t, ts, tp('kept')]),
    // The cover proposals answered Keep mine (Photo review › Cover proposals, admin-covers.js); an Accept is a cover above.
    ...(typeof coverSummary === 'function' ? coverSummary() : []).map(([c, t, ts]) => [c, t, ts, tp('kept')]),
    // The content editor's edits, per rank (contentSummary).
    ...contentSummary().map(([c, t, ts]) => [c, t, ts, ['content', ...tp('content')]]),
    [nDiff(DRAFT.points, SAVED.points), 'point to handle', '', ['points']],
    // One per review item whose answer changed (To do › Reviews); a correction it made counts under its own kind above.
    [rvChangedN(), 'review answer', '', ['review']]
  ];
  const K0 = kinds(rest),
    // the parts some kind counts, the ones the review lists line by line included (rest leaves them out of its counts: read
    // again without it, only when a part is still left)
    by = K => new Set([...K.filter(([c]) => c).flatMap(r => r[3]), ...(changed().length ? ['genera'] : [])]),
    c0 = by(K0),
    left = pubParts().filter(p => !c0.has(pubPart(p))),
    c1 = rest && left.length ? by(kinds(false)) : c0,
    more = pubLeft(left, c1, pubWord);
  const L = K0.filter(([c]) => c).map(([c, t, ts]) => `${c} ${c > 1 ? ts || t + 's' : t}`);
  const G = changed()
    .map(n => {
      const a = DRAFT.genera[n] || {},
        b = SAVED.genera[n] || {};
      // rest: a genus's cover, view moves and Not this genus are in the review's lists, not here
      const K = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(
        k => !same(a[k], b[k]) && !(rest && ['cover', 'move', 'out'].includes(k))
      );
      return K.length ? `${n}: ${K.map(k => W[k] || k).join(', ')}` : '';
    })
    .filter(Boolean);
  return [
    ...L,
    ...(G.length
      ? [
          `${G.length} ${G.length > 1 ? 'genera' : 'genus'}:`,
          ...G.slice(0, 12).map(x => '  ' + x),
          ...(G.length > 12 ? [`  and ${G.length - 12} more`] : [])
        ]
      : []),
    ...more
  ].join('\n');
}
async function save() {
  // The auto-sorts of this load first (rule A1), when the idle time has not run them yet: their proposals are in what is sent.
  if (TOKEN && (SUG_LATE || ASORT_GO)) await asortDone();
  const ch = changed(),
    q = qChanged(),
    x = xChanged(),
    fm = fChanged(),
    fl = flChanged(),
    sg = sgChanged(),
    cd = cdChanged(),
    mt = mtChanged(),
    cr = crChanged(),
    ro = roChanged(),
    sn = snChanged(),
    tl = tlChanged(),
    au = auChanged(),
    fi = fiChanged(),
    pt = ptChanged(),
    rv = rvChanged(),
    rp = rpChanged(),
    co = coChanged();
  // Nothing the published file would change (pubParts, as the button reads it: REE-415): nothing to ask or send.
  if (!TOKEN || !pubParts().length) return;
  // One confirmation, saying so when the structure changes (stChanged): never a second dialog.
  if (!(await pubAsk(stChanged() ? ST_PUBLISH : ''))) return;
  const b = $('save');
  b.disabled = true;
  b.textContent = 'Publishing…';
  const conf = [];
  // Never overwrite what was published from elsewhere since this page loaded: re-read it and merge first.
  const fresh = async () => {
    const f = await ghFile(FILE);
    if (f && f.sha !== SHA) {
      conf.push(...rebase(JSON.parse(f.text)));
      SHA = f.sha;
    }
  };
  try {
    await fresh();
    const msg = `Photo curation: ${[...ch.slice(0, 6), ...(q ? ['quality ratings'] : []), ...(fm ? ['growth forms'] : []), ...(x ? ['removed photos'] : []), ...(fl ? ['triage flags'] : []), ...(sg ? ['triage suggestions'] : []), ...(cd ? ['candidate reviews'] : []), ...(mt ? ['look-alike montages'] : []), ...(cr ? ['crops'] : []), ...(ro ? ['rotations'] : []), ...(sn ? ['several corals'] : []), ...(tl ? ['growth-form tile photos'] : []), ...(au ? ['auto-sort'] : []), ...fi, ...(co ? ['sheet edits'] : []), ...(stChanged() ? ['circles and look-alike pairs'] : []), ...(pt ? ['points to handle'] : []), ...(rv ? ['review answers'] : []), ...(rp ? ['report statuses'] : [])].join(', ') || 'other changes'}${ch.length > 6 ? ` and ${ch.length - 6} more genera` : ''}`;
    const who = await author(),
      stale = x => /does not match|sha|409/i.test(x.message);
    // A publish from elsewhere between the read and the write: read again, merge, and try once more on our own.
    const put = () => {
      const out = output();
      return gh(`/contents/${FILE}`, {
        method: 'PUT',
        body: JSON.stringify({
          message: msg + (who ? ` (by ${who})` : ''),
          content: toB64(JSON.stringify(out, null, 2) + '\n'),
          branch: BRANCH,
          ...(SHA ? {sha: SHA} : {})
        })
      }).then(r => [r, out]);
    };
    const [r, out] = await put().catch(async x => {
      if (!stale(x)) throw x;
      await fresh();
      return put();
    });
    SHA = r.content.sha;
    SAVED = clone(out);
    DRAFT = clone(out);
    unitRefresh();
    if (DW) DW.base();
    saveDraft();
    toast('Published. The public site shows it within a minute or two.' + confNote(conf));
  } catch (x) {
    toast(
      /does not match|sha|409/i.test(x.message)
        ? 'The site was published from elsewhere at the same moment twice: reload the page, your draft is kept.'
        : 'Not published (your draft is kept): ' + x.message
    );
  }
  b.textContent = '';
  render();
}
function download() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(output(), null, 2) + '\n'], {type: 'application/json'}));
  a.download = FILE;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------- Start ---------- */
// The judging agent's suggestions (data/suggest.json: 3.5 MB, the largest file a Players page would wait for, 0.4 MB gzipped,
// and the work of laying them over the candidates) are read by the photo pages, the Inbox count and the auto-sort, never
// by a Players page (sugOwn: where the admin opens, Activity). An admin that opens there does not wait for them: start()
// leaves the laying and the auto-sort in SUG_LATE, run once the sheet's reads are in (sugLater), or at once when a page
// that reads them is asked for (render's gate: Loading… until then).
const sugOwn = h => /^players\//.test(h),
  landing = () => (([S, p]) => admRoute(p, S))(subjOfHash(hashNow())),
  sugGet = () =>
    fetch('data/suggest.json', {cache: 'no-cache'})
      .then(r => (r.ok ? r.json() : {}))
      .catch(() => ({}))
      // no identity judgement from the judging pass, whatever the page the admin opens on (autosort.js visualOnly)
      // The pass covers every subject. Its by keys and the corals' photo, add and dup entries can name units.
      .then(j => doorIn(visualOnly(j)));
let SUG_LATE = null,
  SUG_P = null,
  // The fish auto-sort of this load: ASORT_GO starts it (once: ASORT_P is its run), set when the laying has run (sugRun); the
  // idle time starts it, or a Publish that comes first (asortDone).
  ASORT_GO = null,
  ASORT_P = null;
// The auto-sorts of this load run to their end (the suggestions laid, the fish auto-sort done): what a Publish waits for, so
// its draft holds the proposals of the load whatever the page the admin stayed on (rule A1). Never rejects.
async function asortDone() {
  await sugLoad().catch(() => {});
  if (ASORT_GO) await ASORT_GO();
}
function sugLoad() {
  if (!SUG_LATE) return Promise.resolve();
  return (SUG_P =
    SUG_P ||
    sugGet().then(j => {
      const run = SUG_LATE;
      SUG_LATE = null;
      SUG = j; // already through visualOnly (sugGet)
      try {
        run();
      } finally {
        memoReset();
        sugOwn(cur) ? status() : render();
      }
    }));
}
// Once the sheet's reads are in (the page the admin opened on is drawn with them) and the page is idle.
function sugLater() {
  let n = 0;
  const t = setInterval(() => {
    if (Object.keys(SHEET_READS).length && ++n < 40) return;
    clearInterval(t);
    'requestIdleCallback' in window ? requestIdleCallback(sugLoad, {timeout: 3000}) : setTimeout(sugLoad, 500);
  }, 250);
}
async function start() {
  const hd = document.querySelector('header');
  if (hd && window.ResizeObserver)
    new ResizeObserver(() => document.documentElement.style.setProperty('--hdr-h', hd.offsetHeight + 'px')).observe(hd);
  // The swiper's one screen (swFit): again whenever the header, the tab row or the demo banner change size.
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => swFit());
    [hd, $('subnav'), document.querySelector('.adm-demo')].forEach(e => e && ro.observe(e));
  }
  window.addEventListener('resize', () => swFit());
  const sb = $('subnav');
  if (sb && window.ResizeObserver)
    new ResizeObserver(() =>
      document.documentElement.style.setProperty('--sub-h', sb.offsetHeight ? sb.offsetHeight + 6 + 'px' : '0px')
    ).observe(sb);
  // The same words as the page before the script ran: two different words would look like two steps on any page,
  // Players included.
  $v.innerHTML = '<p class="note">Loading…</p>';
  // Every file at once, each fetched once: none waits for data.json.
  const files = {},
    side = (u, k) =>
      (files[u] =
        files[u] ||
        fetch(u, {cache: 'no-cache'})
          .then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
          .catch(e => {
            console.warn(`${u} not loaded:`, e.message);
            return {};
          })).then(j => (j && j[k]) || {}),
    unitsIn = x => doorIn(x, ADM0.id);
  // The demo opens as before (the suggestions first) unless asked with ?demo&late: the smoke's steps start from a page
  // whose auto-sort has run, and only tests/admin.smoke.js loadPart opens it late.
  const late = sugOwn(landing()) && (!DEMO || /[?&]late\b/.test(location.search));
  let CJ;
  try {
    let PJ;
    [DATA, AUTOQ, AUTOF, FU0, PICKS, SUG, , DUPS, CJ, METRICS, PRES, NAMEJ, PJ, GONE] = await Promise.all([
      // with the instance's course file laid on where data.json lacks the lecture's photo records (core.js courseLoad; REE-294 (b))
      fetch('data.json', {cache: 'no-cache'})
        .then(r => r.json())
        .then(d => courseLoad(d, f => fetch(f, {cache: 'no-cache'}).then(r => (r.ok ? r.json() : null))))
        .then(unitsIn),
      side('quality.json', 'q'),
      side('forms.json', 'gf'),
      side('forms.json', 'gunsure'),
      side('picks.json', 'feat').then(unitsIn),
      // The judging agent's suggestions (3.5 MB, 0.4 MB gzipped): a Players page does not read them, so it opens without them
      // and they follow (sugLater); every other page waits for them as before.
      late ? {} : sugGet(),
      loadSaved(),
      side('data/dups.json', 'dup').then(x => (Array.isArray(x) ? unitsIn(x) : [])),
      // Candidates waiting live in data/cand.json (tools/datajson.py; data.json, which every player downloads, keeps only those
      // curation.json names): merged in here, as one list per genus.
      side('data/cand.json', 'cand').then(unitsIn),
      // Objective metrics (tools/photo_metrics.py): tie-breakers and sanity flags for the auto-sort only.
      side('data/metrics.json', 'm'),
      // The presence rule per photo species (tools/coral_presence.py; rule C8): the "out of rule" flag.
      side('data/presence.json', 'sp'),
      // Former names and iNaturalist spellings (the extract tools/taxonomy.py writes of its reference file): the name tag,
      // one section per subject (one fetch: side keeps the reply).
      Promise.all(SUBJECTS.map(S => side('data/names.json', S.id).then(x => [S.id, x]))).then(Object.fromEntries),
      // The points to handle (To do › Points), written by agents; a point with a shape problem is left out.
      fetch('data/points.json?v=1', {cache: 'no-cache'})
        .then(r => (r.ok ? r.json() : null))
        .catch(() => null),
      // The records of the photos Pierre excluded, archived by the Publish (tools/excluded.py; 20 kB): a removed photo's tile
      // keeps its source and rights tags (REE-363).
      side('data/excluded.json', 'photos').then(unitsIn)
    ]);
    if (PJ && Array.isArray(PJ.points))
      PTS = {
        kinds: PJ.kinds || {},
        points: PJ.points.filter(
          x =>
            !pointsProblems(
              {kinds: PJ.kinds, points: [x]},
              SUBJECTS.map(s => s.id)
            ).length
        )
      };
    NAMES = NAMEJ[ADM0.id] || {};
    DATA.cand = DATA.cand || {};
    Object.entries(CJ || {}).forEach(([g, L]) => {
      const have = new Set((DATA.cand[g] || []).map(p => p.f));
      DATA.cand[g] = [...(DATA.cand[g] || []), ...L.filter(p => !have.has(p.f))];
    });
  } catch (x) {
    $v.innerHTML = `<p class="warn">Could not load: ${esc(x.message)}</p>`;
    return;
  }
  FUNSURE = new Set(Array.isArray(FU0) ? FU0 : []);
  // The judging agent's candidate pass (data/suggest.json "cand", tools/judging_cand.py, run on demand): its view replaces the
  // older guess, its quality and growth form become the dashed first guesses, the rest orders the swiper (jw, candQueue).
  // Sanity flags of the metrics on the sure judgments (metFlag): such a candidate is left to the admin, with the reason.
  const SH = Object.values(DATA.cand)
    .flat()
    .filter(p => p.r && METRICS[p.f])
    .map(p => METRICS[p.f][0])
    .sort((a, b) => a - b);
  MREF = SH.length ? {all: SH, lo: SH[Math.floor(SH.length * 0.05)], hi: SH[Math.floor(SH.length * 0.95)]} : null;
  const sugCands = () => {
    const SC = (SUG && SUG.cand) || {};
    Object.entries(DATA.cand).forEach(([n, L]) =>
      L.forEach(p => {
        const j = SC[p.f];
        if (!j) return;
        p.j = j;
        if (j.v) p.vg = j.v;
        // It looked at the photo: it replaces the measured rating and the older form guess (yours always win).
        if (j.q) AUTOQ[p.f] = j.q;
        if (j.fm) {
          AUTOF[p.f] = j.fm;
          (j.u || []).some(x => x === 'form' || x === 'polyps') ? FUNSURE.add(p.f) : FUNSURE.delete(p.f);
        }
        const mf = metFlag(autoSure(j), j, METRICS[p.f], MREF);
        if (mf) p.mf = mf;
        // Laid late, the registry below has copied the photo already: the copy the candidate's own genus made gets them too.
        const c = PHOTOS[p.f];
        if (c && c.genus === n) Object.assign(c, {j: p.j, ...(p.vg ? {vg: p.vg} : {}), ...(p.mf ? {mf: p.mf} : {})});
      })
    );
  };
  if (!late) sugCands();
  // The Coral Finder's extra genera (data.json x: in the book, present at Dauin, not on the IMR list) are curated here
  // like the others, listed after them; curation.json keys them by name as usual.
  if (DATA.x) Object.assign(DATA.gen, DATA.x.gen);
  GAME = new Set(gameOf(DATA));
  [FDEF, LEGACY] = await Promise.all([side('forms.json', 'forms'), side('forms.json', 'form')]);
  if (!Array.isArray(FDEF)) FDEF = [];
  // Every photo of data.json by name, with its genus, for the Excluded view.
  PHOTOS = {};
  Object.entries(DATA.gen).forEach(([n, g]) =>
    [...Object.values(g.views || {}), ...Object.values(g.more || {}), (DATA.course || {})[n] || [], (DATA.cand || {})[n] || []]
      .flat()
      .forEach(p => {
        PHOTOS[p.f] = {...p, genus: n};
      })
  );
  // Every photo name in data.json (field, extra, lecture, candidates), to spot choices left pointing nowhere.
  KNOWN = new Set(
    [
      ...Object.values(DATA.gen).flatMap(g => [...Object.values(g.views || {}), ...Object.values(g.more || {})].flat()),
      ...Object.values(DATA.course || {}).flat(),
      ...Object.values(DATA.cand || {}).flat(),
      ...(DATA.cmp || [])
    ].map(p => p.f)
  );
  // Unsaved edits from an earlier visit are kept, on top of what is saved.
  // The draft only carries the changes made since its base: everything published since then (from another
  // device, or by the candidate refill) comes in underneath. Drafts from before this rule only add, never remove.
  // It lives in IndexedDB (admin-draft.js, draftOpen), where the draft the admin kept in localStorage before moves once
  // (draftMove); this token's draft sealed at its last Sign out is opened into it, under a newer plain draft left in
  // this browser (that one wins where both changed), in the transaction that writes them (admin-draft.js load).
  let L = {old: null, base: null};
  // No store (IndexedDB unavailable, or its first read failed): nothing is kept, leaving the page warns.
  const noStore = () => {
    DW = null;
    if (TOKEN) {
      draftLost = true;
      setTimeout(() => toast('This browser cannot keep a draft: Publish before you leave the page.', 8000), 0);
    }
  };
  try {
    await draftOpen();
  } catch (e) {
    noStore();
  }
  if (DW) {
    await draftMove();
    try {
      L = await DW.load(
        (plain, sealed) => (plain ? mergeCur(SAVED, draftRebase(plain), draftRebase(sealed)) : draftRebase(sealed)),
        TOKEN && RESUMED && !DEMO ? sess.gen() : null
      );
    } catch (e) {
      noStore();
    }
    // A session restored at a reload whose token signed out since, in another tab: locked, nothing opened or written.
    if (L.stale) return lockNow();
    if (DW && TOKEN && !DEMO) sess.setGen(DW.gen);
    if (L.failed)
      setTimeout(() => toast('Your draft sealed at your last sign out could not be opened (storage full): it is kept.', 8000), 0);
  }
  const old = L.old,
    base = L.base;
  DRAFT = L.draft || (old && old.genera ? (base ? mergeCur(base, old, SAVED) : mergeOld(old, SAVED)) : clone(SAVED));
  DRAFT.genera = DRAFT.genera || {};
  // Undo steps kept by this tab before a reload come back, re-based like the draft, only if they lead to that same draft.
  const kept = (() => {
    try {
      return JSON.parse(sessionStorage.getItem(HKEY) || 'null');
    } catch (e) {
      return null;
    }
  })();
  if (TOKEN && kept && old && kept.snap === JSON.stringify(old) && Array.isArray(kept.hist) && Array.isArray(kept.fut)) {
    const f = x => JSON.stringify(base ? mergeCur(base, JSON.parse(x), SAVED) : mergeOld(JSON.parse(x), SAVED));
    HIST = kept.hist.map(f);
    FUT = kept.fut.map(f);
    // Steps kept from before the reload are the admin's: this load's runs land after them (saveRun).
    ACTED = HIST.length + FUT.length > 0;
  }
  snap = JSON.stringify(DRAFT);
  if (TOKEN) {
    if (DW) DW.base();
    putDraft();
    keepHist();
  }
  // The admin's clicks in the old Coral Finder letters (curation.json "form") stay as they are, shown as the hint.
  Object.assign(LEGACY, SAVED.form || {}, DRAFT.form || {});
  const nf = importFlags();
  if (nf) setTimeout(() => toast(`${nf} new photo${nf > 1 ? 's' : ''} flagged on the site: see To do.`), 50);
  addEventListener('storage', e => {
    if (e.key === 'reefid-photo-flags' && e.newValue && importFlags()) render();
  });
  const keep = changed().length;
  if (keep) toast(`Your draft from last time is back: ${keep} ${keep > 1 ? 'genera' : 'genus'} not published yet.`);
  // The auto-sort: what the candidate pass is sure of goes into the draft (autoRun), one Undo step for the whole run
  // before the admin's first action, else laid onto his steps (saveRun).
  // Only for an admin who can publish (read-only shows the published curation as it is).
  const sugRun = () => {
    const ar = TOKEN && autoRun();
    if (ar && ar.add + ar.reject + ar.exclude + ar.check) setTimeout(() => toast(autoToast(ar), 3500, true), keep ? 4000 : 0);
    // The fish auto-sort once the first page is drawn and the page is idle (an admin who opened on a Players page: once its
    // suggestions are in, sugLater): it reads data/fish-cand.json, 9 million characters, which would share the line and the
    // main thread with the first page. One Undo step, or laid onto his steps once he acted (saveRun). At every admin load (rule A1), whatever page the admin stays on; a
    // Publish that comes before the idle time runs it first (asortDone), so its proposals are in what is sent.
    const fishLater = () =>
      (ASORT_P =
        ASORT_P ||
        fishAutoRun()
          .then(
            R => {
              if (R && R.add + R.back + R.out + R.reject + R.check)
                setTimeout(() => toast(fishToast(R), 3500, true), keep || ar ? 8000 : 0);
            },
            e => console.warn('fish auto-sort:', e.message)
          )
          .then(() => {
            ASORT_GO = null; // done: a Publish has nothing left to wait for
          }));
    ASORT_GO = fishLater;
    'requestIdleCallback' in window ? requestIdleCallback(fishLater, {timeout: 4000}) : setTimeout(fishLater, 1500);
  };
  // Opened on a Players page: the suggestions, their laying and the auto-sorts follow (sugLater), or sooner (render's gate).
  if (late)
    SUG_LATE = () => {
      sugCands();
      sugRun();
    };
  else sugRun();
  $('tools').hidden = false;
  $('save').onclick = save;
  $('download').onclick = download;
  const mo = document.querySelector('.adm-more');
  if (mo) {
    mo.querySelector('.adm-menu').addEventListener('click', () => {
      mo.open = false;
    });
    document.addEventListener('click', e => {
      if (!mo.contains(e.target)) mo.open = false;
    });
  }
  const so = $('signout');
  if (so) {
    so.hidden = !TOKEN;
    so.onclick = signOut;
  }
  $('undo').onclick = undo;
  $('help').onclick = toggleHelp;
  $('redo').onclick = redo;
  $('redo2').onclick = redo;
  $('help2').onclick = toggleHelp;
  $('modesel').onchange = e => {
    location.hash = e.target.value.replace(/^#/, '');
  };
  addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.target.closest('input,textarea')) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) {
      e.preventDefault();
      undo();
    } else if ((k === 'z' && e.shiftKey) || k === 'y') {
      e.preventDefault();
      redo();
    }
  });
  // The page opens on Players › Activity, the recent sessions, phone and desktop: what the admin looks at first.
  readHash();
  // An address says its subject, so Back, Forward and a typed or bookmarked coral address keep theirs. A link without
  // a prefix clicked on a subject's page (a player's journey from Players) is given that
  // subject's prefix when the subject has the page, as it is clicked; the switch's own links carry their subject, and so
  // does a link that names its subject itself (data-own: a journey link on the list of players, a journey's own toggle),
  // and a shared page's link keeps no prefix (SHARED).
  document.addEventListener(
    'click',
    e => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || a.closest('#subj') || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const raw = a.getAttribute('href').slice(1),
        qi = raw.indexOf('?');
      let h = qi < 0 ? raw : raw.slice(0, qi);
      try {
        h = decodeURIComponent(h);
      } catch (e) {}
      // A link of the admin's own markup with no subject prefix means the subject on screen's page.
      if (SUBJECTS.some(x => h.startsWith(x.hash)) || shared(h) || a.hasAttribute('data-own') || !hasPage(ASUBJ, h)) return;
      e.preventDefault();
      location.hash = ASUBJ.hash + admAddr(h) + (qi < 0 ? '' : raw.slice(qi));
    },
    true
  );
  window.onhashchange = () => {
    if (UPDATED && !draftBusy()) return location.reload(); // a new version took over: loaded on the way to the next page
    readHash();
    const h = $('admhelp');
    if (h) h.remove();
    render();
    window.scrollTo({top: 0});
  };
  // New versions, as in the app: sw.js is checked again when the page comes back into view (5 min
  // apart) and every 30 min; once a new version has taken over in the background, the page reloads itself when it next
  // comes into view or at the next page change. Every click is already in the draft, so nothing is lost (the undo
  // history starts again).
  if ('serviceWorker' in navigator) {
    let swAt = Date.now();
    const swCheck = () => {
      swAt = Date.now();
      navigator.serviceWorker
        .getRegistration()
        .then(r => r && r.update())
        .catch(() => {});
    };
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      if (UPDATED && !draftBusy()) return location.reload();
      if (Date.now() - swAt > 300000) swCheck();
    });
    setInterval(() => document.visibilityState === 'visible' && swCheck(), 1800000);
  }
  // Every click is kept in this browser's draft, so leaving or reloading loses nothing: warn only if that save failed, or
  // is still on its way (draftBusy: a reload in the few milliseconds after a click). A note or answer typed on a point's
  // page in the last 0.8 s reaches the draft when the page is left or hidden (a reload, a closed tab, a phone sending
  // the browser to the background).
  addEventListener('pagehide', () => ptFlush());
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && ptFlush());
  window.onbeforeunload = e => {
    ptFlush();
    if (TOKEN && draftBusy()) {
      e.preventDefault();
      e.returnValue = '';
    }
  };
  // Every photo shows its file name in small, plain and selectable, so the admin can quote it (hidden on phones, CSS).
  const fid = () =>
    $v.querySelectorAll('figure[data-f] figcaption, .adm-sw[data-f] .adm-swcard figcaption').forEach(c => {
      if (c.querySelector('.adm-fid')) return;
      const f = c.closest('[data-f]').dataset.f,
        s = document.createElement('small');
      s.className = 'adm-fid';
      s.textContent = f;
      c.appendChild(s);
    });
  new MutationObserver(fid).observe($v, {childList: true, subtree: true});
  render();
  if (late) sugLater();
}
// Without a token the page opens read-only (download the JSON) only with ?readonly, so nobody wanders in by accident.
// Stay signed in on this browser after unlocking (survives reloads) until "Sign out".
// The unlocked token lives in sessionStorage only: it survives reloads in this tab and
// is gone when the browser closes, so the plain token never stays on disk. localStorage only holds the encrypted vault.
const SESSION = SK('reefid-admin-session'),
  SESSION_GEN = SK('reefid-admin-session-gen');
const sess = {
  get() {
    try {
      return sessionStorage.getItem(SESSION);
    } catch (e) {
      return null;
    }
  },
  set(t) {
    try {
      if (t) sessionStorage.setItem(SESSION, t);
      else [SESSION, SESSION_GEN].forEach(k => sessionStorage.removeItem(k));
    } catch (e) {}
  },
  // The draft store's generation this session was opened in (admin-draft.js load), kept beside it: a session restored at
  // a reload whose token signed out since, in another tab (a discarded tab misses the sign out), opens no seal and
  // locks. None kept counts as 0: refused once the token has signed out.
  gen() {
    try {
      return +sessionStorage.getItem(SESSION_GEN) || 0;
    } catch (e) {
      return 0;
    }
  },
  setGen(g) {
    try {
      sessionStorage.setItem(SESSION_GEN, String(g));
    } catch (e) {}
  }
};
// True when this page's session was restored from sessionStorage (a reload), not unlocked with the password.
let RESUMED = false;
store.set(SESSION, null); // drop the plain copy older versions kept in localStorage
// A draft with nothing unpublished over base b (Sign out takes it off rather than sealing it), and a sealed draft d made
// on base b re-based on the published curation, as at the start (a draft from before bases only adds).
const draftClean = (d, b) => canon(merge3(b, d, b)) === canon(merge3(b, b, b)),
  draftRebase = x => (x.b ? mergeCur(x.b, x.d, SAVED) : mergeOld(x.d, SAVED));
// The draft store (admin-draft.js), opened at the start: this tab's side of it (DW), the token's key and mark once
// unlocked, and the channel that tells the other admin tabs of a write or a sign-out. The demo has a store of its own.
async function draftOpen() {
  if (!window.indexedDB) throw new Error('no IndexedDB');
  const db = await ddbOpen(indexedDB, SK('reefid-admin-draft'));
  DW = ddbTab({
    db,
    tab: TAB,
    subtle: crypto.subtle,
    snap: () => snap,
    draft: () => DRAFT,
    saved: () => SAVED,
    // Another tab's clicks came in: one Undo step brings this tab's draft back as it was.
    adopt: d => {
      if (snap !== null) HIST.push(snap);
      FUT = [];
      DRAFT = d;
      DRAFT.genera = DRAFT.genera || {};
      snap = JSON.stringify(DRAFT);
      memoReset();
      keepHist();
    },
    // Another tab published: its curation is the base.
    adoptBase: c => {
      SAVED = c;
      SAVED.genera = SAVED.genera || {};
      unitRefresh();
      memoReset();
      setTimeout(render, 0);
    },
    // As core.js mergeTabs, then each report's status kept whole and a Restore's {} kept (mergeCur).
    merge: (shared, mine, other) => {
      const m = mergeTabs(shared, mine, other),
        r = repsReconcile(shared, mine, m.draft);
      return {...m, draft: typeof contentShells === 'function' ? contentShells(mine, r) : r};
    },
    clean: draftClean,
    rebase: draftRebase,
    post: m => {
      try {
        if (DCH) DCH.postMessage(m);
      } catch (e) {}
    },
    gone: S => {
      if (!TOKEN || signingOut) return;
      if (DW.mine(S)) lockOther();
      else
        DW.carryOn(S).then(r => {
          draftLost = !!r.err;
        });
    }
  });
  if (TOKEN)
    try {
      DW.unlock(await ddbKeys(TOKEN, crypto.subtle));
    } catch (e) {} // no Web Crypto: Sign out cannot seal, and says so
  try {
    DCH = new BroadcastChannel(SK('reefid-admin-draft'));
    DCH.onmessage = () => TOKEN && !signingOut && putDraft();
  } catch (e) {}
  // A tab coming back into view checks the store at once (a phone's frozen tab may have missed a sign-out's message).
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && TOKEN && !signingOut && putDraft());
}
// A draft an older admin kept in localStorage (reefid-curation-draft and -base): moved into the store once, merged under
// a draft already there, then its keys removed, under their old names too (core.js keyBefore); a move that fails keeps
// them for the next start (rule W3: migrated once, in the data). draftMove (and admin-draft.js migrate) goes once every
// browser the admin is opened in has loaded this version, as the admin does by itself at its next page change: from
// 2026-12-18 at the latest (docs/ROADMAP.md).
async function draftMove() {
  const d = store.get('reefid-curation-draft', null),
    b = store.get('reefid-curation-base', null);
  if (!d && !b) return;
  try {
    if (d && d.genera) {
      delete d._tab;
      await DW.migrate({d, b: b && b.genera ? b : null});
    }
  } catch (e) {
    return false; // kept; Sign out tries again, and warns while they stay
  }
  ['reefid-curation-draft', 'reefid-curation-base'].forEach(k => {
    store.set(k, null);
    try {
      if (!DEMO && keyBefore(k)) localStorage.removeItem(keyBefore(k));
    } catch (e) {}
  });
}
// Sign out leaves no draft to the next person on this browser (on a shared device the next admin would inherit it and
// could publish it). The unpublished draft is sealed with this admin's token (AES-GCM, the
// key a SHA-256 of the token) and the plain draft and its base are taken off, in one transaction (admin-draft.js seal),
// so another admin's token, a read-only visit and the site's ?draft preview see none of it; unlocking again with the
// same token opens it (start). A draft with nothing unpublished is only taken off; nothing unpublished is ever cleared
// (rule A1). Every other admin tab of the token locks (it finds its next write refused, or hears it at once), sealing
// first what it held that never reached the store; a tab of another token carries on, its draft written back.
// While it seals, the page is read-only (sealing). If it cannot seal (storage full, no Web Crypto), Sign out says so and
// stays; a second click within 15 s signs out with the draft left in plain.
let soWarned = 0,
  signingOut = false;
// A "Sealing…" layer over the page, every editor out of reach (inert), the field being typed in left first so what it
// holds reaches the draft (a note typed while it seals is not lost).
function sealing(on) {
  let o = document.querySelector('.adm-sealing');
  if (on) {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    [...document.body.children].forEach(x => x !== o && (x.inert = true));
    if (!o) {
      o = document.createElement('div');
      o.className = 'adm-sealing';
      o.setAttribute('role', 'status');
      o.innerHTML = '<span>Sealing…</span>';
      document.body.append(o);
    }
  } else {
    [...document.body.children].forEach(x => (x.inert = false));
    if (o) o.remove();
  }
}
function lockNow() {
  sess.set(null);
  try {
    sessionStorage.removeItem(HKEY);
  } catch (e) {}
  TOKEN = null;
  draftLost = false;
  location.reload();
}
async function signOut() {
  if (signingOut) return;
  signingOut = true;
  const btn = $('signout');
  if (btn) ((btn.disabled = true), (btn.textContent = 'Sealing…'));
  sealing(true);
  ptFlush(); // a note being typed reaches the draft first
  // A draft from before the store still in localStorage (its move failed at the start) is moved first; while it stays
  // there in plain, Sign out cannot seal.
  const legacy = () => !!(store.get('reefid-curation-draft', null) || store.get('reefid-curation-base', null));
  if (DW && legacy()) await draftMove();
  // No store (IndexedDB unavailable): nothing was kept, so only a draft with nothing unpublished signs out at once
  // (otherwise the warning, so the edits made in this visit are not lost).
  let ok = !DW && draftClean(DRAFT, SAVED);
  try {
    if (DW && !legacy()) ok = !!(await DW.seal());
  } catch (e) {}
  if (!ok && Date.now() - soWarned > 15000) {
    sealing(false);
    if (btn) ((btn.disabled = false), (btn.textContent = 'Sign out'));
    signingOut = false;
    soWarned = Date.now();
    toast(
      'Your unpublished draft could not be sealed in this browser: Publish it, or click Sign out again to leave it here in plain.',
      15000
    );
    return;
  }
  lockNow();
}
// This token signed out in another tab: what this tab holds that never reached the store goes into the token's seal,
// then it locks. If that cannot be sealed, it stays unlocked, its draft written back in plain, and says so.
async function lockOther() {
  if (signingOut) return;
  signingOut = true;
  sealing(true);
  ptFlush();
  let ok = false;
  try {
    ok = !!(await DW.intoSeal());
  } catch (e) {}
  if (ok) return lockNow();
  sealing(false);
  signingOut = false;
  DW.carryOn(DW.out).then(r => {
    draftLost = !!r.err; // a failed write back keeps the unload warning
  });
  toast('Signed out in another tab, but the last changes of this one could not be sealed: Publish them, or Sign out here.', 15000);
}
// The landing page's sheet reads leave with the token (sheetEarly), after this script has run (a microtask: its let
// names exist then). A token refused drops them all, so nothing read with it is kept.
const EARLY_ALL = ['ans', 'stats', 'users', 'pages', 'events', 'alerts', 'reports'];
const early = () => queueMicrotask(() => TOKEN && sheetEarly((([S, p]) => admRoute(p, S))(subjOfHash(hashNow()))));
// An address that opens on an Analyses page asks for its scripts at once, beside the data files, as when every visit
// fetched them: the page is not held up by a fetch that starts only when it is drawn.
const lazyAhead = () => {
  if (anPage(landing())) lazyLoad('analyses').catch(() => {}); // asked again, with a word on the page, when it is drawn (lazyPage)
};
(async () => {
  lazyAhead();
  if (DEMO) {
    // The demo answers the calls from the page (admin-demo.js patches fetch, analysis.js is what it builds its made-up
    // log with): in before anything is asked.
    try {
      await lazyLoad('demo');
    } catch (e) {
      return lockScreen(e.message);
    }
    TOKEN = 'demo';
    const pv = $('preview');
    if (pv) pv.hidden = true; // the site's ?draft preview reads the real draft, not the demo's
    early();
    return start();
  }
  if (/[?&]readonly\b/.test(location.search)) return start();
  const t = sess.get();
  if (t) {
    TOKEN = t;
    RESUMED = true;
    early();
    try {
      await checkToken();
      return start();
    } catch (x) {
      TOKEN = null;
      sheetAgain(...EARLY_ALL);
      if (/credentials|cannot write|401/i.test(x.message)) sess.set(null);
      return lockScreen(x.message);
    }
  }
  lockScreen();
})();

// Photo size S/M/L: same control and same per-page store as the site (localStorage reefid-sync-size, key "admin").
(() => {
  const get = () => {
    try {
      return JSON.parse(localStorage.getItem('reefid-sync-size')) || {};
    } catch (e) {
      return {};
    }
  };
  const apply = () => {
    const s = get().admin || 'm';
    document.documentElement.dataset.size = s;
    document.querySelectorAll('#size button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.size === s)));
  };
  document.querySelectorAll('#size button').forEach(
    b =>
      (b.onclick = () => {
        const p = get();
        p.admin = b.dataset.size;
        try {
          localStorage.setItem('reefid-sync-size', JSON.stringify(p));
        } catch (e) {}
        apply();
      })
  );
  apply();
})();

// Photo difficulty from the sync sheet (?stats=1, tools/sync/Code.gs stats_): [difficulty, answers, right] per photo.
const SYNC_URL = 'https://script.google.com/macros/s/AKfycbyt6l9sBeWP4KacPx1SUbsk9-15uJikxRafrpwF6b2oAE8GgrnPOtuJg7IqfFG5ymrR/exec';
// Rule D1, REE-341, REE-348: the same boundary as the player page (app.js SHEET_SITE, LOCAL, sheetFetch; this page loads
// core.js, not app.js). Only the deployed site's admin talks to the real sheet; every other copy (a developer's or a review's
// server, file:, a fork, a browser driven by a program), ?readonly included, has the sheet off: every request to it goes
// through sheetFetch, answered by a test's window.SHEET_STUB else refused (the page shows its offline notes). ?demo keeps
// fetch: admin-demo.js patches it and answers in memory, nothing leaves the page.
const SHEET_SITE = 'https://ppericard.github.io/coral-id-imr/';
const LOCAL = !(location.origin + location.pathname.toLowerCase()).startsWith(SHEET_SITE) || navigator.webdriver === true;
const sheetFetch = (url, o) =>
  !LOCAL || DEMO
    ? fetch(url, o)
    : typeof window.SHEET_STUB === 'function'
      ? window.SHEET_STUB(url, o)
      : Promise.reject(Object.assign(new Error('local copy: the sheet is off'), {local: true}));
let STATS = null,
  DIFF_ORDER = store.get('reefid-admin-diff', 'hard');

// Photo review › By difficulty on the side of a subject the sheet does not rate (fish admin at parity; the sheet's photo
// ratings, stats_, are the replayed subject's only): its photos ranked by their answers alone, as its Health counts them
// (photoAnswers over rowsOf: every answer that showed the photo, family and genus questions alike), the lowest share right
// first (Hardest) or the highest (Easiest), more answers first on a tie; at least SF.min answers (the corals' segment).
// PH: photoAnswers' {f: {n, ok}}. [{f, n, ok, r}], in order. Pure: tests/fishdiff.test.js.
function diffByAnswers(PH, min, order) {
  const s = order === 'easy' ? -1 : 1;
  return Object.entries(PH || {})
    .filter(([, o]) => o && o.n >= min)
    .map(([f, o]) => ({f, n: o.n, ok: o.ok, r: o.ok / o.n}))
    .sort((a, b) => s * (a.r - b.r) || b.n - a.n || (a.f < b.f ? -1 : a.f > b.f ? 1 : 0));
}
// The prior beside the answers on By difficulty (REE-62, plan PR 9): a photo's difficulty before any answer on it, as the
// app starts it (autosort.js photoPrior: its unit's offset in the subject's own ratings + (its unit's mean ease - ease) x
// calib.ease), read as "recognised by N%" like the learned reading. treePrior(S, ease, own, unit, mid): {d, ease, off} or null
// when there is neither a judged ease nor an offset; own is OWNST[S.id] (loadOwnStats; none or old: the ease alone, off null);
// mid, the unit's mean ease (treeEaseMids; none: the scale's middle). Pure: tests/priordiff.test.js.
// The corals' prior on their tile: the genus's offset (GD, the sheet's ?stats=1 gd), the photos having no judged ease; nothing
// before the genus has one.
function genusPrior(genus) {
  const o = (GD[genus] || [])[0],
    d = photoPrior(null, o, 0);
  return d === null
    ? ''
    : `<span class="adm-hnum adm-hprior" title="Before any answer on it: its genus's offset (the corals' photos have no judged ease)">prior ${recBadge(d, {short: 1, of: 'a typical photo of the genus', raw: 'genus offset'})}</span>`;
}
function treePrior(S, ease, own, unit, mid) {
  const off = ((own && !own.old && own.gd) || {})[unit],
    o = off ? off[0] : null,
    d = photoPrior(ease, o, calibOf(S).ease, mid);
  return d === null ? null : {d, ease: ease > 0 ? ease : null, off: Number.isFinite(o) ? o : null};
}
// The centre of the judged ease in each unit of registry R (model.js easeMid): {unit: the mean ease in force (easeOf) of
// its own photos in play} (R.gen: each unit's photos, a family's and its genus's alike). The registry keeps every photo a
// report may name, removed or sent elsewhere too, so inPlay(f) keeps the game's pool only, as the app's mean is taken
// (fuData play: the photos in play, the reserve among them). A unit with no judged photo in play has none. R.gen is the
// file in force's units and R.ph the file as built's photos: a unit the editor took out of the file in force is centred
// on the photos R.ph files under it.
function treeEaseMids(R, easeOf, inPlay = () => true) {
  const mids = {},
    mean = fs => {
      const E = [...new Set(fs)]
        .filter(f => f && inPlay(f))
        .map(easeOf)
        .filter(e => e > 0);
      return E.length ? E.reduce((t, e) => t + e, 0) / E.length : null;
    },
    put = (u, m) => m !== null && (mids[u] = m);
  Object.entries((R && R.gen) || {}).forEach(([u, g]) =>
    put(
      u,
      mean(
        Object.values((g && g.views) || {})
          .flat()
          .map(p => p && p.f)
      )
    )
  );
  const left = {};
  Object.entries((R && R.ph) || {}).forEach(
    ([f, p]) => p && p.entry && !(p.entry in ((R && R.gen) || {})) && (left[p.entry] = left[p.entry] || []).push(f)
  );
  Object.entries(left).forEach(([u, fs]) => put(u, mean(fs)));
  return mids;
}
// Its caption line: the prior as a reading, with the ease it comes from (the same shape as Health's reading line).
function priorHnum(P) {
  if (!P) return '';
  const why = [
    P.ease ? `judged ease ${P.ease} of 5` : 'no judged ease',
    P.off != null ? `unit offset ${rawNum(P.off)}` : 'unit offset not read'
  ].join(', ');
  return `<span class="adm-hnum adm-hprior">prior ${recBadge(P.d, {short: 1, raw: 'prior difficulty', more: why})}${P.ease ? ` · ease ${P.ease}` : ''}</span>`;
}

/* ---------- Photo stats › Overview ---------- */
// General numbers on every photo: how many are in play, per genus and per zoom level, with a median and a spread, not a
// box plot. Computed in the browser from what the admin already has: data.json and the draft curation (in play = gamePool, what the games
// can draw, as Coverage › Games), the candidates (cands, rejected marks, exclusions) and the sheet's photo ratings
// (?stats=1, as Difficulty) for the answers per photo. A spread is "median [p25–p75]" (core.js distOf): the middle half
// of the genera lies in the brackets. Per genus = over every game genus (the IMR slate, Millepora, the bonus genera),
// zeros included; per view, over the genera that have the view (a 2-level genus has no Close-up view). Every subject has the
// same page in its words (pstatsOf): its units' rows, the photo spread at each other rank of its tree (ranksOf), its
// circles and its views when it has some.
// Why a photo of the site is not in the games (first reason that applies), as on Coverage (covOff) plus the genera the
// games never ask and the Research Grade rule of the extra genera.
const POOL_OFF = [
  ['keyonly', 'Key-only genus'],
  ['multi', 'several corals'],
  ['ref', 'sheet only'],
  ['rg', 'not Research Grade'],
  ['other', 'other']
];
function poolStats() {
  const use = DRAFT.use || {},
    G = [...GAME],
    per = Object.create(null),
    play = [],
    inPlay = new Set();
  G.forEach(n => {
    const r = (per[n] = {n, k: 0, L: [], v: {}, s: {}, views: covViews(n).map(x => x[0])});
    r.views.forEach(v =>
      gamePool(n, v).forEach(p => {
        r.k++;
        r.L.push(p);
        r.v[v] = (r.v[v] || 0) + 1;
        const o = origin(p);
        r.s[o] = (r.s[o] || 0) + 1;
        play.push({...p, genus: n, view: v});
        inPlay.add(n + '|' + p.f);
      })
    );
  });
  // Photos kept only for the look-alike comparison (Not this genus › Look-alike comparison, curation out 'cmp'): they leave
  // their genus (photos and cands skip them) for no other one, so they are counted here, once each, from the genus they
  // left, so they stay in the inventory. A candidate sent there counts here too, rejected or not.
  const cmp = [...(sentTo('own', own).cmp || []), ...(sentTo('cand', rawCands).cmp || [])].length;
  const st = {
      play: play.length,
      off: 0,
      cmp,
      removed: 0,
      wait: 0,
      rej: 0,
      excl: Object.keys(DRAFT.exclude || {}).length
    },
    off = {};
  Object.keys(DATA.gen).forEach(n => {
    photos(n).forEach(p => {
      if (inPlay.has(n + '|' + p.f)) return;
      if (hidden(n, p)) return st.removed++;
      st.off++;
      const why = !isGame(n) ? 'keyonly' : p.multi ? 'multi' : use[p.f] === 'ref' ? 'ref' : GX(n).x && !p.own && p.gid ? 'rg' : 'other';
      off[why] = (off[why] || 0) + 1;
    });
    const add = entry(n).add || {};
    cands(n)
      .filter(p => !add[p.f])
      .forEach(p => (rejected(p.f) ? st.rej++ : st.wait++));
  });
  return {G, per, play, st, off};
}
// A number as the page writes it: whole numbers plain, others to one decimal (a median of an even count may be x.5).
const numTxt = x => (x == null ? '–' : Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : x.toFixed(1));
// "median [p25–p75]" of a distOf result.
const iqrTxt = d => (d.n ? `${numTxt(d.med)} <span class="note">[${numTxt(d.p25)}–${numTxt(d.p75)}]</span>` : '–');
// The page, one renderer and one builder for every subject (pstatsOf: its numbers in one shape, drawn by pstatsHtml). null
// while what it reads is on its way (the page says Loading… and draws again once in, if still on screen on that side).
function renderPstats() {
  status();
  const S = ASUBJ,
    here = () => cur === 'photos/stats/overview' && ASUBJ === S,
    M = pstatsOf(S, here);
  if (M) $v.innerHTML = pstatsHtml(M);
}
// A subject's words for its unit and its observations, read from its record (SUBJECTS one, many, admin obs: the corals'
// colony and the tree subjects' observation are one concept, rule L3); every admin page that names them reads this.
const subjWords = S => ({one: S.one, many: S.many, obs: S.admin.obs});
// Their lower-case form in running text ("2 colonies", "of 3 observations") and a word with its first letter up.
const obsLow = S => S.admin.obs.toLowerCase(),
  capWord = w => w[0].toUpperCase() + w.slice(1);
// Answers per photo in bands (Answers per photo): [[band, photos]]. A: the answers of each photo in play. Pure:
// tests/fishpstats.test.js.
const PSTATS_BANDS = [
  ['None', 0, 0],
  ['1–2', 1, 2],
  ['3–9', 3, 9],
  ['10–29', 10, 29],
  ['30+', 30, Infinity]
];
const pstatsBands = A => PSTATS_BANDS.map(([t, a, b]) => [t, A.filter(x => x >= a && x <= b).length]);
// photoAnswers' {f: {n, ok, by}} merged under key(f): a fish photo is one photo under its candidate id (the admin's add) and
// its game id (core.js treePid), whichever the answer logged. Pure: tests/fishpstats.test.js.
function answersBy(PH, key) {
  const O = Object.create(null);
  Object.entries(PH || {}).forEach(([f, o]) => {
    const x = (O[key(f)] = O[key(f)] || {n: 0, ok: 0, by: Object.create(null)});
    x.n += o.n;
    x.ok += o.ok;
    Object.entries(o.by || {}).forEach(([id, [n, ok]]) => {
      const b = (x.by[id] = x.by[id] || [0, 0]);
      b[0] += n;
      b[1] += ok;
    });
  });
  return O;
}
// A tree subject's photos in play, each with its family {p, u}, as treeCov's rows count them: the species of the family not
// out, and its genera's genus-level photos (gl). D: fuDataM().D; units: FISHC.units; sp: FISHC.species.
const treePlayOf = (D, units, sp) =>
  units.flatMap(u =>
    [...u.species.filter(s => sp[s] && !sp[s].out), ...u.genera.map(g => g.id)].flatMap(s => (D.play[s] || []).map(p => ({p, u})))
  );
// What the Overview reads of a subject's photos in play, by the data shape the subject declares (treeShape, as the other
// pages' builders; until the flat data is a tree file too, the study's §6 b): ready and load (whether the data are in, the
// promise that reads them) and read(S), the same shape for both: {play [{p (the photo), u (its unit's id), v (its view)}],
// units [{id, name, k (photos in play), obs (observations in play, every one: rawObs, display only), html (its link), circle, views (its views)}], ranks
// {rank: [the photos in play of each node of that rank]} (the ranks of the tree but its unit's), wait (candidates waiting),
// pool [[state, photos]] (every photo the admin knows, by state, each counted once) and offLine (why some are not in games)}.
// The page's numbers are the one builder's (pstatsOf).
const PSTATS_DATA = {
  // The corals: the games' pool by genus and view (poolStats), from data.json and the draft.
  flat: {
    ready: () => true,
    load: () => Promise.resolve(),
    read() {
      const {G, per, play, st, off} = poolStats();
      return {
        play: play.map(p => ({p, u: p.genus, v: p.view})),
        units: G.map(n => ({
          id: n,
          name: n,
          k: per[n].k,
          obs: rawObs(per[n].L),
          views: per[n].views,
          html: `<a class="adm-gen" href="${esc(genusHref(n))}">${uname(n)}</a>`
        })),
        ranks: {},
        wait: st.wait,
        pool: [
          ['In play', st.play],
          ['Not in games', st.off],
          ['Comparison only', st.cmp],
          ['Removed', st.removed + st.excl],
          ['Candidates', st.wait],
          ['Rejected', st.rej]
        ],
        offLine: POOL_OFF.filter(([k]) => off[k])
          .map(([k, t]) => `${off[k]} ${t}`)
          .join(' · ')
      };
    }
  },
  // A tree subject: its photos in play as Coverage › Games counts them (autosort.js treeCov over fuData: per family, genus
  // and species), from the family pages' data (fishLoad), its circles from its structure.
  tree: {
    ready: () => !!(FISHC && FISHC.plays),
    load: () => fishLoad(true),
    read(S) {
      const D = fuDataM().D,
        F = D.F,
        sp = FISHC.species,
        C = treeCov(FISHC.units, D.play, sp, FISHC.cand, readView(F), fuJ),
        // its photos in play, each with its family
        play = treePlayOf(D, FISHC.units, sp);
      // Every photo the fish data hold, by state, each counted once (by treePid), in play first; then, the first that applies:
      // removed, not this, rejected (fishState), another species one could take for it (out of play: fuData other), a
      // candidate waiting, else not in the games.
      const st = {play: play.length, off: 0, other: 0, rej: 0, wait: 0, not: 0, removed: 0},
        seen = new Set(play.map(x => treePid(x.p.f))),
        other = new Set(D.other.map(p => treePid(p.f))),
        one = (f, cand) => {
          const k = treePid(f);
          if (seen.has(k)) return;
          seen.add(k);
          const s = fishState(f);
          if (s === 'removed') st.removed++;
          else if (s === 'not this') st.not++;
          else if (s === 'rejected') st.rej++;
          else if (other.has(k)) st.other++;
          else if (cand && !(F.add || {})[f]) st.wait++;
          else st.off++;
        };
      // the admin's decisions first (they name the photo by the id acted on), then the candidates, then the game's own records
      ['exclude', 'out', 'seen', 'add'].forEach(k => Object.keys(F[k] || {}).forEach(f => one(f, !!FISHC.byF[f])));
      Object.values(FISHC.cand).forEach(L => (L || []).forEach(p => one(p.f, true)));
      (FISHC.plays || []).forEach(p => p && p.f && one(p.f, false));
      // Its units' rows: the families (treeCov's), or its genera when its game units are its genera (SUBJECTS unitRank: the
      // sea slugs), each photo then counted at its genus (its species', or its own for a genus-level photo, gl: treeGlOf),
      // its circle its genus's.
      const byGen = unitRankOf(S) === 'genus' && S.rank !== 'genus',
        rows = byGen ? C.gen.map(r => ({...r, circle: (FISHC.genera[r.id] || {}).circle})) : C.fam,
        unitOfX = x => (byGen ? treeGlOf(x.p) || (sp[x.p.sp] || {}).genus : x.u.id);
      return {
        play: play.map(x => ({p: x.p, u: unitOfX(x), v: ''})),
        units: rows.map(r => ({
          id: r.id,
          name: r.name,
          k: r.n,
          obs: r.raw,
          circle: r.circle,
          html: `<a class="adm-gen" href="${esc(fuHref(r.id))}">${esc(r.name)}</a>`
        })),
        // each rank's photos in play per node (treeCov's family, genus and species rows)
        ranks: {family: C.fam.map(r => r.n), genus: C.gen.map(r => r.n), species: C.sp.map(r => r.n)},
        wait: st.wait,
        pool: [
          ['In play', st.play],
          ['Not in games', st.off],
          ['Other species', st.other],
          ['Removed', st.removed],
          ['Candidates', st.wait],
          ['Rejected', st.rej],
          ['Not this', st.not]
        ],
        offLine: ''
      };
    }
  }
};
// Where the Overview reads the answers per photo from, by what the subject's ratings are (SUBJECTS offsets: the corals are
// the one subject whose photo ratings and unit offsets the sheet fits, until the offsets step of one engine, REE-28, gives
// every subject its own; the page's help says the same): ready, load and bad (what a subject's answers lack, as a page's
// words, else ''), then of(S, T) → {n (a photo in play's answers, x: its row of T.play) and miss (whether the flag counts it),
// answered (the word for a photo with answers), flag {t, title, href} (the flag's column and where it opens)}.
const PSTATS_ANS = {
  // the sheet's photo ratings (?stats=1, as Difficulty): the photos far harder than their unit's offset (farHarder)
  rated: {
    ready: () => !!STATS,
    load: () => loadStats(true),
    bad: () => '',
    of(S, T) {
      const far = new Set(farHarder(T.play.map(x => ({...x.p, genus: x.u, view: x.v}))).map(p => p.f));
      return {
        n: x => nAns(STATS[x.p.f]),
        miss: x => far.has(x.p.f),
        answered: 'rated',
        flag: {
          t: 'Far harder',
          title: `Far harder than their ${S.one}: ${FAR.D} logits or more after ${FAR.N}+ answers (Difficulty)`,
          href: '#' + S.hash + 'photos/stats/difficulty'
        }
      };
    }
  },
  // the answer log alone, as By difficulty and Health count them (photoAnswers over rowsOf, joined by treePid): the photos
  // everyone misses (Health's rule, everyoneMisses); the subject's photo ratings are Photo stats › Difficulty (diffOwn)
  log: {
    ready: () => !!ANS,
    load: () => loadStats(),
    bad: () =>
      ANS.old
        ? `<p class="warn">${ANS.err === 'token' ? "Needs this page's GitHub token: per-player answers are admin-only (sheet v14)." : `Sheet script v${esc(ANS.v || '?')}: needs v4.`}</p>`
        : '',
    of(S) {
      const PA = answersBy(photoAnswers(rowsOf(S)), treePid),
        at = x => PA[treePid(x.p.f)];
      return {
        n: x => (at(x) || {}).n || 0,
        miss: x => !!at(x) && everyoneMisses(at(x)),
        answered: 'answered',
        flag: {
          t: 'Missed',
          title: `Photos everyone misses (as Health counts them: ${HEALTH.PL_MIN}+ players, most of whom miss it, under ${Math.round(HEALTH.PH_LOW * 100)}% right after ${HEALTH.PH_MIN}+ answers)`,
          href: '#' + S.hash + 'inbox/todo/health'
        }
      };
    }
  }
};
// A subject's Overview, one builder for every subject (rule S1): its photos in play and its units' rows (PSTATS_DATA, by its
// data shape), its answers per photo (PSTATS_ANS), its words (subjWords), its origins (SUBJECTS admin origins), and what
// its tree and structure have: the photo spread at each other rank of its tree (ranksOf), a card per circle when its units
// carry circles, a card per view when it has several (SUBJECTS views). null while what it reads is on its way (the page
// says Loading… and draws again once in, if still on screen: here), or lacks something.
function pstatsOf(S, here) {
  const AN = PSTATS_ANS[S.offsets ? 'rated' : 'log'],
    DS = PSTATS_DATA[treeShape(S)],
    wait = p => {
      $v.innerHTML = '<p class="note">Loading…</p>';
      p.then(() => here() && render());
      return null;
    };
  if (!AN.ready()) return wait(AN.load());
  if (AN.bad()) {
    $v.innerHTML = AN.bad();
    return null;
  }
  if (!DS.ready()) return wait(DS.load());
  const T = DS.read(S),
    A = AN.of(S, T),
    R = T.units,
    // each unit's photos in play by source and by view, those with the goal's first answers (RATE.MIN), those flagged
    by = Object.fromEntries(R.map(r => [r.id, {s: {}, v: {}, k: 0, a: 0, f: 0}]));
  T.play.forEach(x => {
    const b = by[x.u];
    if (!b) return;
    const o = origin(x.p);
    b.s[o] = (b.s[o] || 0) + 1;
    if (x.v) b.v[x.v] = (b.v[x.v] || 0) + 1;
    b.k++;
    if (A.n(x) >= RATE.MIN) b.a++;
    if (A.miss(x)) b.f++;
  });
  // The cards that split the photos by a part of the unit, each: total, share, per unit spread over the units that have the
  // part, units without. The circles of its structure, else those its units carry; the views its units have.
  const circles = (S.structure && S.structure.circle && S.structure.circle.of) || [...new Set(R.map(r => r.circle).filter(Boolean))].sort(),
    parts = [
      circles.length && {
        h: 'Circles',
        col: 'Circle',
        rows: circles.map(c => {
          const U = R.filter(r => r.circle === c);
          return {
            t: `Circle ${c}`,
            k: U.reduce((t, r) => t + r.k, 0),
            d: distOf(U.map(r => r.k)),
            none: U.filter(r => !r.k).length,
            of: U.length
          };
        })
      },
      (S.views || []).length > 1 && {
        h: 'Views',
        col: 'View',
        rows: S.views.map(([v, t]) => {
          const U = R.filter(r => (r.views || []).includes(v));
          return {
            t,
            k: T.play.filter(x => x.v === v).length,
            d: distOf(U.map(r => by[r.id].v[v] || 0)),
            none: U.filter(r => !by[r.id].v[v]).length,
            of: U.length
          };
        })
      }
    ].filter(Boolean);
  return {
    ...subjWords(S),
    units: R.map(r => ({n: r.name, k: r.k, obs: r.obs, html: r.html})),
    // the other ranks of its tree, each one's photos in play
    spread: ranksOf(S)
      .filter(r => r !== unitRankOf(S))
      .map(r => [`Photos per ${r}`, distOf(T.ranks[r] || [])]),
    kpis: [['Candidates', T.wait]],
    pool: T.pool,
    offLine: T.offLine,
    parts,
    sources: (S.admin.origins || []).map(([o, t]) => ({
      t,
      k: T.play.filter(x => origin(x.p) === o).length,
      d: distOf(R.map(r => by[r.id].s[o] || 0)),
      with: R.filter(r => by[r.id].s[o]).length
    })),
    A: T.play.map(x => A.n(x)),
    answered: A.answered,
    rated: R.map(r => ({k: by[r.id].k, a: by[r.id].a, f: by[r.id].f, key: r.name, html: r.html})),
    flag: A.flag
  };
}
// The page from a subject's numbers M: {one, many (its unit's words), obs (its word for observations), units [{n, k, obs,
// html}] (each unit's photos and observations in play, its link), spread (more [row, distOf] on Per <unit>), kpis (after
// photos, observations and units in play), pool [[state, photos]] (each photo once) and offLine (why some are not in
// games), parts [{h, col, rows [{t, k, d, none, of}]}] (a card each: the circles of its structure, the views of its photos),
// sources [{t, k, d, with}], A (answers of each photo in play) and answered (the word for a photo with answers), rated
// [{k, a, f, key, html}] (per unit: photos in play, with RATE.MIN+ answers, flagged) and flag {t, title, href} (the flag's
// column and where it opens)}.
function pstatsHtml(M) {
  const R = M.units,
    gk = distOf(R.map(r => r.k)),
    go = distOf(R.map(r => r.obs)),
    obsN = R.reduce((t, r) => t + r.obs, 0),
    withAny = R.filter(r => r.k).length,
    play = M.pool[0][1],
    one = M.one,
    many = M.many,
    Many = many[0].toUpperCase() + many.slice(1),
    One = one[0].toUpperCase() + one.slice(1),
    total = M.pool.reduce((t, x) => t + x[1], 0),
    sm = Math.max(1, ...M.pool.map(x => x[1]));
  // Units by photos in play: bars of a round width, about 10 of them.
  const top = gk.max || 0,
    bw = [1, 2, 5, 10, 20, 25, 50, 100, 200].find(w => top / w <= 12) || 500,
    H = Array.from({length: Math.floor(top / bw) + 1}, (_, i) => ({lo: i * bw, hi: i * bw + bw - 1, L: []}));
  R.forEach(r => H[Math.floor(r.k / bw)].L.push(r.n));
  const hm = Math.max(1, ...H.map(h => h.L.length)),
    byK = R.slice().sort((a, b) => a.k - b.k || a.obs - b.obs || a.n.localeCompare(b.n)),
    gtab = (t, L) =>
      `<table class="adm-tbl"><thead><tr><th>${t}</th><th class="n">Photos</th><th class="n">${M.obs}</th></tr></thead><tbody>${L.map(
        r => `<tr><td>${r.html}</td><td class="n">${r.k}</td><td class="n">${r.obs}</td></tr>`
      ).join('')}</tbody></table>`,
    srow = (t, d) =>
      `<tr><td>${t}</td><td>${iqrTxt(d)}</td><td>${numTxt(d.min)}–${numTxt(d.max)}</td><td class="n">${numTxt(d.mean)}</td></tr>`;
  const A = M.A,
    da = distOf(A),
    dr = distOf(A.filter(x => x > 0)),
    B = pstatsBands(A),
    bm = Math.max(1, ...B.map(b => b[1])),
    covered = A.filter(x => x >= RATE.MIN).length,
    CG = M.rated.slice().sort((a, b) => (a.k ? a.a / a.k : 2) - (b.k ? b.a / b.k : 2) || b.k - a.k || a.key.localeCompare(b.key));
  return (
    `<section class="adm-pov">` +
    kpis([
      ['Photos in play', play],
      [`${M.obs} in play`, obsN],
      [`${Many} in play`, withAny === R.length ? withAny : `${withAny} / ${R.length}`],
      ...M.kpis
    ]) +
    `<div class="adm-sgrid">
    <section class="adm-scard" data-pov="pool"><h3>All photos</h3><table class="adm-tbl"><tbody>${M.pool
      .map(([t, k]) => `<tr><td>${t}</td><td class="n">${k}</td><td class="n">${pct(k, total)}</td><td>${sbar(k, sm)}</td></tr>`)
      .join('')}<tr><td><b>Total</b></td><td class="n"><b>${total}</b></td><td></td><td></td></tr></tbody></table>${
      M.offLine ? `<p class="note">Not in games: ${M.offLine}.</p>` : ''
    }</section>
    <section class="adm-scard" data-pov="genus"><h3>Per ${one}</h3><table class="adm-tbl"><thead><tr><th></th><th>Median [middle half]</th><th>Range</th><th class="n">Mean</th></tr></thead><tbody>
      ${srow('Photos', gk)}${srow(M.obs, go)}${M.spread.map(([t, d]) => srow(t, d)).join('')}</tbody></table>
      <div class="adm-cols adm-povh">${H.map(
        h =>
          `<div title="${h.lo === h.hi ? h.lo : `${h.lo}–${h.hi}`} photos: ${h.L.length} ${h.L.length === 1 ? one : many}${h.L.length ? ' (' + esc(h.L.map(n => unameT(n)).join(', ')) + ')' : ''}"><i style="height:${(100 * h.L.length) / hm}%"></i></div>`
      ).join('')}</div>
      <p class="adm-axis"><span>0</span><span>${many} by photos in play, ${bw} per bar</span><span>${H.length * bw}</span></p></section>
    <section class="adm-scard" data-pov="ends"><h3>Fewest and most</h3>${gtab('Fewest', byK.slice(0, 5))}${gtab('Most', byK.slice(-5).reverse())}</section>
    ${M.parts
      .map(
        P =>
          `<section class="adm-scard" data-pov="views"><h3>${P.h}</h3><div class="adm-tscroll"><table class="adm-tbl"><thead><tr><th>${P.col}</th><th class="n">Photos</th><th class="n">Share</th><th>Per ${one}</th><th class="n">None</th></tr></thead><tbody>${P.rows
            .map(
              r =>
                `<tr><td>${r.t}</td><td class="n">${r.k}</td><td class="n">${pct(r.k, play)}</td><td>${iqrTxt(r.d)}</td><td class="n">${r.none} / ${r.of}</td></tr>`
            )
            .join('')}</tbody></table></div></section>`
      )
      .join('')}
    <section class="adm-scard" data-pov="sources"><h3>Sources</h3><div class="adm-tscroll"><table class="adm-tbl"><thead><tr><th>Source</th><th class="n">Photos</th><th class="n">Share</th><th>Per ${one}</th><th class="n">${Many}</th></tr></thead><tbody>${M.sources
      .map(
        r =>
          `<tr><td>${r.t}</td><td class="n">${r.k}</td><td class="n">${pct(r.k, play)}</td><td>${iqrTxt(r.d)}</td><td class="n">${r.with}</td></tr>`
      )
      .join('')}</tbody></table></div></section>
    <section class="adm-scard" data-pov="answers"><h3>Answers per photo</h3><table class="adm-tbl"><thead><tr><th>Answers</th><th class="n">Photos</th><th class="n">Share</th><th></th></tr></thead><tbody>${B.map(
      ([t, k]) => `<tr><td>${t}</td><td class="n">${k}</td><td class="n">${pct(k, A.length)}</td><td>${sbar(k, bm)}</td></tr>`
    ).join(
      ''
    )}</tbody></table><p class="note">Median ${iqrTxt(da)}, mean ${numTxt(da.mean)}${dr.n ? `; the ${dr.n} ${M.answered}: median ${iqrTxt(dr)}` : ''}. ${RATE.MIN}+ answers: ${covered} (${pct(covered, A.length)}).</p></section>
    <section class="adm-scard wide" data-pov="rated"><h3>${RATE.MIN}+ answers per ${one}</h3><div class="adm-tscroll tall"><table class="adm-tbl"><thead><tr><th>${One}</th><th class="n">Photos</th><th class="n">${RATE.MIN}+ answers</th><th class="n">Share</th><th></th><th class="n" title="${esc(M.flag.title)}">${M.flag.t}</th></tr></thead><tbody>${CG.map(
      r =>
        `<tr><td>${r.html}</td><td class="n">${r.k}</td><td class="n">${r.a}</td><td class="n">${pct(r.a, r.k)}</td><td>${sbar(r.a, r.k || 1)}</td><td class="n">${r.f ? `<a href="${esc(M.flag.href)}">${r.f}</a>` : ''}</td></tr>`
    ).join('')}</tbody></table></div></section>
    </div></section>`
  );
}

/* ---------- Photo coverage ---------- */
// Game photos of genus n in view v, as the games can draw them (applySlots in core.js): field and IMR lecture photos, but
// no multi-coral, hidden or "sheet only" photo. Poor photos count (realistic, like ReefCloud images; the players'
// answers rate how hard they are). A colony photo is in whatever its growth form (REE-366). Diversity = distinct colonies
// (iNat observations), so 5 shots of one colony count once. Shared by the Coverage page and the Candidates queue.
const COV = [1, 3, 5, 8]; // colonies per genus x view from which a cell reaches level 1, 2, 3, 4
// The one rule of what the games can draw, per photo: whether photo p of genus n is in the game pool of view v. gamePool is
// this rule over the genus's photos; the Gap projection (viewRoom) asks it of a candidate as adopted (adoptedOf), so a
// rule added here counts in both and the two cannot differ.
function poolOk(n, v, p) {
  return (
    viewOf(n, p) === v &&
    !hidden(n, p) &&
    !p.multi &&
    !p.extra &&
    (DRAFT.use || {})[p.f] !== 'ref' &&
    // The games' Research Grade rule for the extra genera that are played (app.js gamePhotoOk). A
    // Key-only genus is not played: its Needs ID colonies count, as in tools/fetch_local.py colonies().
    (!GX(n).x || !isGame(n) || p.own || !p.gid)
  );
}
function gamePool(n, v) {
  return photos(n).filter(p => poolOk(n, v, p));
}
// A coverage cell, the one constructor of every Coverage tab's cells (Games: covOf; Sheets & ID Key: renderKcov): its
// photos L, n of them; of the photos that count for the tab (counted: all, or Sheets & ID Key's good ones), obs the
// colonies, display only, and cap those toward the cell's cap and levels (autosort.js towardObs: never Pierre's own),
// what every comparison with a cap, a level, a gap or a thinness order reads.
const covCell = (L, counted = L) => ({n: L.length, obs: rawObs(counted), cap: towardObs(counted), L});
function covOf(n, v) {
  return covCell(gamePool(n, v));
}
// Photos of a genus x view left out of the game pool, by reason: what isn't counted and why.
// Short label in the cell, long one in the cell's tooltip.
const OFF = [
  ['multi', 'multi', 'with several corals'],
  ['ref', 'sheet only', 'sheet only'],
  ['hid', 'removed', 'removed']
];
function covOff(n, v, long) {
  const pool = new Set(gamePool(n, v).map(p => p.f)),
    use = DRAFT.use || {},
    out = {};
  photos(n)
    .filter(p => viewOf(n, p) === v && !pool.has(p.f))
    .forEach(p => {
      const why = hidden(n, p) ? 'hid' : p.multi ? 'multi' : use[p.f] === 'ref' ? 'ref' : null;
      if (why) out[why] = (out[why] || 0) + 1;
    });
  const L = OFF.filter(([k]) => out[k]);
  return long
    ? L.map(([k, , t]) => `${out[k]} ${t}`).join(', ')
    : L.length
      ? 'excl. ' + L.map(([k, t]) => `${out[k]} ${t}`).join(' · ')
      : '';
}
// 0 none, 1 thin (1-2 colonies), 2 short (3-4), 3 fair (5-7), 4 well covered (8+). Thin = level 0 or 1.
// The level of a cell (thin, rich: the colours, the counts, Where to look), on the colonies toward a target (covOf cap).
const covLvl = c => COV.filter(k => c.cap >= k).length;
// Views a genus has in games: 2-level genera have no Closer view.
const covViews = n => VIEWS.filter(([v]) => !(lv(n) === 2 && v === 'medium'));
// Views a genus takes candidates in, under its cap (capOf): every view of a game genus; Colony and Close-up only for a
// Key-only genus. A 2-level genus's macro view is its Close-up (label), so it stays.
const capViews = n => covViews(n).filter(([v]) => isGame(n) || v !== 'macro' || lv(n) === 2);
// Thinnest at every opening: the order and a column sort chosen on the page last until the page is reloaded, never
// saved (a saved Thickest would keep coming back).
let COV_ORDER = 'thin';
// cov extra: begin
// Obs. Dauin, Own and Gap: the same three columns on every subject's Coverage (rule S1: xTh, xTd, one sort), from a row's
// cx = {dauin, own, ownIn (autosort.js covObs: the usable observations the app holds), gap, now (the gap once the sure adds
// are in, and now), lvl (the Gap cell's colour level, as a view cell's), why (its tooltip)}; a record apart from the coral
// rows' x flag, "not in the course". Each sorts as a view column does (colSort, bindCol), its first click in the direction
// XCOV gives: [key, header, tooltip, first direction].
const XCOV = [
  ['dauin', 'Obs. Dauin', 'Usable observations near Dauin', 'desc'],
  ['own', 'Own', 'Your usable observations', 'asc'],
  ['gap', 'Gap', 'Gap after the sure adds', 'desc']
];
const xTh = st =>
  XCOV.map(
    ([k, t, h]) =>
      `<th class="cov-xh"><button type="button" class="cov-sort${st.col === k ? ' on' : ''}" data-cs="${k}" title="${h}">${t}${st.col === k ? (st.dir === 'desc' ? ' ▼' : ' ▲') : ''}</button></th>`
  ).join('');
const xTd = x =>
  `<td class="cov-x" title="Near Dauin: ${x.dauin}">${x.dauin}</td><td class="cov-x" title="Yours: ${x.own} · in play: ${x.ownIn}">${x.own}${x.ownIn ? `<small>${x.ownIn}</small>` : ''}</td><td class="cov-c cov-${x.lvl}" title="${esc(x.why)}"><b>${x.gap}</b>${x.now !== x.gap ? `<small>${x.now}</small>` : ''}</td>`;
// cov extra: end
// Sort by one zoom column, both coverage views: click a view header (fewest colonies first),
// again to reverse; a genus without that view stays last; the order switch clears it. st = {col, dir}, saved by save().
// An XCOV column sorts on the rows' x (every subject's Coverage).
const colSort = (st, R) => {
  if (XCOV.some(([k]) => k === st.col)) {
    const d = st.dir === 'desc' ? -1 : 1;
    R.sort((a, b) => d * (a.cx[st.col] - b.cx[st.col]) || (a.i || 0) - (b.i || 0));
    return;
  }
  const i = VIEWS.findIndex(v => v[0] === st.col);
  if (i < 0) return;
  const d = st.dir === 'desc' ? -1 : 1;
  R.sort((a, b) => {
    const x = a.cells[i],
      y = b.cells[i];
    if (!x || !y) return !x - !y || a.i - b.i;
    return d * (x.cap - y.cap || x.n - y.n) || a.i - b.i;
  });
};
const colTh = st =>
  VIEWS.map(
    ([k, t]) =>
      `<th><button type="button" class="cov-sort${st.col === k ? ' on' : ''}" data-cs="${k}">${t}${st.col === k ? (st.dir === 'desc' ? ' ▼' : ' ▲') : ''}</button></th>`
  ).join('');
const bindCol = (st, save) =>
  $v.querySelectorAll('[data-cs]').forEach(
    b =>
      (b.onclick = () => {
        const k = b.dataset.cs,
          X = XCOV.find(x => x[0] === k);
        st.dir = st.col === k ? (st.dir === 'asc' ? 'desc' : 'asc') : X ? X[3] : 'asc';
        st.col = k;
        save();
        render();
      })
  );
let COVS = {col: '', dir: 'asc'};
// The + column's sources, short label (cell) and long one (tooltip, legend); IMR and the book left out.
const CAND_SRC = [
  ['dauin', 'Dauin', 'iNat Dauin'],
  ['ph', 'PH', 'iNat Philippines'],
  ['own', 'Own', 'your photos'],
  ['world', 'Other', 'iNat elsewhere'],
  ['imr', ORG.short, ORG.lecture]
];
// The colonies each genus x view holds once the sure adds are in (the Gap column): the auto-sort's own plan, a Check still
// waiting counted as its add (autoPlan), each into its cell's room under the cap (viewRoom), as autoRun would put it.
// Once per draft (MEMO) and judgments.
function covAfter() {
  const M = MEMO.after;
  if (M && M.sug === SUG) return M.after;
  const R = viewRoom();
  if (DATA && DRAFT) autoPlan().forEach(({n, p, s}) => s.keep === 'add' && R.fits(n, s.view, p));
  MEMO.after = {sug: SUG, after: R.after};
  return R.after;
}
// Genus n's record for the shared columns (xTd): its usable observations (covObs over the photos of its page not removed
// and its candidates waiting not rejected; his photos in play: its game pool), and its gap: the colonies short of the top
// level (COV, 8) in each view of a game genus, short of its cap (capOf) in each view a Key-only genus takes (capViews), now
// and once the sure adds are in (covAfter).
function covX(n) {
  const T = isGame(n) ? COV[COV.length - 1] : capOf(n),
    A = covAfter(),
    V = capViews(n).map(([v]) => ({v, now: covOf(n, v).cap, after: A(n, v)})),
    short = k => V.reduce((s, x) => s + Math.max(0, T - x[k]), 0),
    gap = short('after');
  return {
    ...covObs(
      photos(n).filter(p => !hidden(n, p)),
      pending(n).filter(p => !rejected(p.f)),
      covViews(n).flatMap(([v]) => gamePool(n, v))
    ),
    gap,
    now: short('now'),
    lvl: gap ? covLvl({cap: Math.min(...V.map(x => x.after))}) : COV.length,
    why: V.map(x => `${label(n, x.v)} ${Math.max(0, T - x.after)}`).join(' · ')
  };
}
// Coverage › Games, the corals' page: per genus and view, the photos and the colonies in the games, the sources and the
// candidates waiting; Thinnest, Thickest or Lecture order, or a view's column; Where to look above it (lookBanner). The
// page's content for the frame (renderCov, COV_BUILD flat).
function covFlatPage() {
  const R = [...GAME].map((n, i) => {
    const cells = VIEWS.map(([v]) => (covViews(n).some(x => x[0] === v) ? covOf(n, v) : null)),
      live = cells.filter(Boolean);
    return {
      n,
      i,
      cells,
      min: Math.min(...live.map(c => c.cap)),
      max: Math.max(...live.map(c => c.cap)),
      all: live.flatMap(c => c.L),
      // Candidates by source (Dauin, Philippines and Pierre's own at least).
      cand: pending(n).length,
      cby: pending(n).reduce((o, p) => ((o[origin(p)] = (o[origin(p)] || 0) + 1), o), {}),
      cx: covX(n)
    };
  });
  // Lecture order = the app's Genera list: IMR lecture group (★ genera in the group of their look-alikes, as shownGroup
  // in app.js), then slate order inside a group; genera outside the lecture groups last.
  const lg = n => {
    const g = GX(n);
    if (g.ig) return g.ig;
    const L = (g.look || []).map(b => GX(b) && GX(b).ig).filter(Boolean);
    if (!L.length) return 99;
    const c = {};
    L.forEach(k => (c[k] = (c[k] || 0) + 1));
    return L.reduce((b, k) => (c[k] > c[b] ? k : b), L[0]);
  };
  const by = {
    lecture: (a, b) => lg(a.n) - lg(b.n) || a.i - b.i,
    thin: (a, b) => a.min - b.min || a.all.length - b.all.length || a.i - b.i,
    thick: (a, b) => b.all.length - a.all.length || b.max - a.max || a.i - b.i
  };
  R.sort(by[COV_ORDER] || by.thin);
  colSort(COVS, R);
  const max = Math.max(1, ...R.map(r => r.all.length)),
    thin = R.reduce((s, r) => s + r.cells.filter(c => c && covLvl(c) < 2).length, 0),
    rich = R.reduce((s, r) => s + r.cells.filter(c => c && covLvl(c) === 4).length, 0);
  const cell = (r, c, v) =>
    c
      ? `<td class="cov-c cov-${covLvl(c)}${c.cap > CELL_MAX ? ' cov-over' : c.cap === CELL_MAX ? ' cov-full' : ''}" title="${c.cap > CELL_MAX ? `Over the cap of ${CELL_MAX} colonies · ` : c.cap === CELL_MAX ? `Full (${CELL_MAX} colonies) · ` : ''}${esc(label(r.n, v))}: ${c.n} photo${c.n === 1 ? '' : 's'} · ${c.obs} colon${c.obs === 1 ? 'y' : 'ies'} in the games, ${c.cap} toward the levels and the cap (your own are outside it)${(o => (o ? ` · not counted: ${esc(o)}` : ''))(covOff(r.n, v, true))}"><b>${c.n}</b>${c.obs < c.n ? `<small>${c.obs}</small>` : ''}${(o => (o ? `<span class="cov-off">${o}</span>` : ''))(covOff(r.n, v))}</td>`
      : '<td class="cov-c cov-na">–</td>';
  const bar = r =>
    ORIGINS.map(([o, t]) => {
      const k = r.all.filter(p => origin(p) === o).length;
      return k ? `<i class="o-${o}" style="width:${((100 * k) / max).toFixed(1)}%" title="${t}: ${k}"></i>` : '';
    }).join('');
  const seg = [
    ['thin', 'Thinnest', 'Least covered first'],
    ['thick', 'Thickest', 'Most photos first'],
    ['lecture', 'Lecture', 'Lecture order']
  ];
  const top = `<div class="cov-look" id="cov-look"></div>
    <div class="adm-filter cov-head"><span class="adm-qseg adm-lvseg" role="group" aria-label="Order">${seg.map(([k, t, h]) => `<button type="button" data-co="${k}" title="${h}" aria-pressed="${!COVS.col && COV_ORDER === k}">${t}</button>`).join('')}</span>
      <span class="cov-key" aria-label="${esc(ASUBJ.admin.obs)}"><span class="cov-c cov-0">0</span>${COV.map((k, i) => `<span class="cov-c cov-${i + 1}">${COV[i + 1] ? (COV[i + 1] - 1 > k ? `${k}–${COV[i + 1] - 1}` : k) : k + '+'}</span>`).join('')}</span>
      <b class="${thin ? 'warnc' : ''}" title="Cells with 0-2 colonies">${thin} thin</b><b title="Cells at the cap of ${CELL_MAX} colonies or over: their candidates wait outside the swiper">${R.reduce((s, r) => s + r.cells.filter(c => c && c.cap >= CELL_MAX).length, 0)} full</b>${(k => (k ? `<b class="warnc" title="Cells over the cap of ${CELL_MAX} colonies (added anyway): orange outline below; adding to a full cell suggests a colony to retire">⚠ ${k} over the cap</b>` : ''))(R.reduce((s, r) => s + r.cells.filter(c => c && c.cap > CELL_MAX).length, 0))}<b class="cov-rich" title="Cells with 8+ colonies">${rich} at 8+</b></div>
    <details class="cov-legend"><summary>Legend</summary><dl>
      <dt><b>9</b></dt><dd>photos of the genus in the games, for this view</dd>
      <dt><small>6</small></dt><dd>colonies they come from, when fewer than photos (several photos of one colony count once)</dd>
      <dt>colour</dt><dd>colonies: <span class="cov-c cov-0">0</span> none · <span class="cov-c cov-1">1–2</span> thin · <span class="cov-c cov-2">3–4</span> · <span class="cov-c cov-3">5–7</span> · <span class="cov-c cov-4">8+</span></dd>
      <dt>excl.</dt><dd>photos of this view left out of the games, and why: <b>multi</b> several corals in the photo · <b>sheet</b> shown on the genus sheet only · <b>removed</b> taken out by you</dd>
      <dt>–</dt><dd>no such view for this genus (2-level genera have no Close-up)</dd>
      <dt>+</dt><dd>candidates waiting in Candidates, by source: <b>Dauin</b> iNaturalist at Dauin · <b>PH</b> iNaturalist elsewhere in the Philippines · <b>Own</b> your photos · <b>Other</b> iNaturalist elsewhere</dd>
      <dt>thin · full · at 8+</dt><dd>cells with 0–2 colonies · at the cap of ${CELL_MAX} colonies · with 8 or more</dd>
      <dt>Sources</dt><dd>all photos of the genus by origin (hover a segment)</dd>
      <dt>Obs. Dauin · Own</dt><dd>usable observations the app holds (photos and candidates waiting): near Dauin · yours (small: your photos in play)</dd>
      <dt>Gap</dt><dd>colonies short of 8 per view once the sure adds are in (small: now)</dd></dl></details>
    `;
  const rows = R.map(
    r => `<tr data-g="${esc(r.n)}"><th scope="row"><a href="${esc(genusHref(r.n))}">${uname(r.n)}</a>${GX(r.n).n ? '' : GX(r.n).x ? ` <small class="kcov-x">not ${ORG.short}</small>` : ' <small>★</small>'}</th>${r.cells.map((c, j) => cell(r, c, VIEWS[j][0])).join('')}
      <td class="cov-src"><span class="cov-bar">${bar(r)}</span><small>${r.all.length}</small></td><td class="cov-cand" title="${r.cand} candidate${r.cand === 1 ? '' : 's'}${CAND_SRC.filter(
        ([k]) => r.cby[k]
      )
        .map(([k, , l]) => ` · ${l} ${r.cby[k]}`)
        .join('')}">${CAND_SRC.filter(([k]) => r.cby[k])
        .map(([k, s]) => `<span class="o-${k}">${s} ${r.cby[k]}</span>`)
        .join('')}</td>${xTd(r.cx)}</tr>`
  ).join('');
  return {
    cls: '',
    top,
    tcls: '',
    head: `<th></th>${colTh(COVS)}<th class="cov-srch">Sources</th><th title="Candidates waiting in Candidates, by source">+</th>${xTh(COVS)}`,
    rows,
    wrap: ['<div class="cov-w">', '</div>'],
    bind: () => {
      $v.querySelectorAll('[data-co]').forEach(
        b =>
          (b.onclick = () => {
            COV_ORDER = b.dataset.co;
            COVS.col = '';
            render();
          })
      );
      bindCol(COVS, () => {});
      $v.querySelectorAll('.cov-t tbody tr').forEach(
        tr =>
          (tr.onclick = e => {
            if (!e.target.closest('a')) location.hash = genusHref(tr.dataset.g);
          })
      );
      lookBanner();
    }
  };
}
// Where to look (a banner above the Games grid): the few genus x view
// cells most worth a candidate search now, ranked as in the full list (needsOf: most reasons first, then fewest
// colonies); "All N" opens the full list in the banner (?look=all: reason cards, view and genus filters, sort).
// It needs the answer log: the grid shows at once, the banner once the log is loaded.
const LOOK_N = 5;
function lookBanner() {
  const el = $v.querySelector('#cov-look');
  if (!el) return;
  if (!ANS) {
    el.innerHTML = '<p class="note">Loading…</p>';
    loadStats().then(() => cur === 'inbox/coverage/games' && lookBanner());
    return;
  }
  if (lookAll()) {
    el.classList.add('open');
    return statsNeeds(el);
  }
  const VO = {wide: 0, medium: 1, macro: 2, zoom: 3},
    L = (NEEDS = needsOf()).slice().sort((a, b) => b.sc - a.sc || a.c.cap - b.c.cap || a.n.localeCompare(b.n) || VO[a.v] - VO[b.v]);
  el.innerHTML = L.length
    ? `<div class="cov-lookb"><a class="cov-lookt" href="#${esc(ASUBJ.hash)}inbox/coverage/games?look=all" title="Where to look for photos: the full list">Where to look</a>${L.slice(
        0,
        LOOK_N
      )
        .map(
          o =>
            `<a class="cov-lk" href="${esc(genusHref(encodeURIComponent(o.n)))}" title="${esc(o.why.map(w => w[1] + (w[2] ? ` (${w[2]})` : '')).join(' · '))}">${uname(o.n)} ${esc(o.vt)} <small>${esc(o.why.map(w => NEED_T[w[0]]).join(', '))}</small></a>`
        )
        .join('')}<a class="adm-link" href="#${esc(ASUBJ.hash)}inbox/coverage/games?look=all">All ${L.length} ›</a></div>`
    : '';
}

// Sheets & ID Key coverage: what the Coral ID Key can show per genus, the IMR genera and the book's extra genera present
// at Dauin. Pool = every photo of the view not hidden, not multi-coral; colour = distinct colonies with a photo that is
// not Poor; Forms = growth forms seen (Colony + Closer); Species = distinct species named on the photos.
let KCOV = Object.assign({set: 'all', order: 'thin', col: '', dir: 'asc'}, store.get('reefid-admin-kcov', {}));
function renderKcov() {
  status();
  const isX = n => !!(GX(n) || {}).x; // an extra genus of data.json x: its record is marked x
  const names = Object.keys(DATA.gen).filter(n => KCOV.set === 'all' || (KCOV.set === 'x') === isX(n));
  const R = names.map((n, i) => {
    const pool = photos(n).filter(p => !hidden(n, p) && !p.multi);
    const cells = covViews(n).length
      ? VIEWS.map(([v]) =>
          covViews(n).some(x => x[0] === v)
            ? (L =>
                covCell(
                  L,
                  L.filter(p => qOf(p.f) >= 2)
                ))(pool.filter(p => viewOf(n, p) === v))
            : null
        )
      : [];
    const live = cells.filter(Boolean),
      forms = [
        ...new Set(
          pool
            .filter(p => viewOf(n, p) !== 'macro')
            .map(p => fOf(p.f))
            .filter(f => f && FORM_ORDER.includes(f))
        )
      ].sort((a, b) => FORM_ORDER.indexOf(a) - FORM_ORDER.indexOf(b));
    const sp = [
      ...new Set(
        pool
          .map(p => p.t)
          .filter(t => t && /\s/.test(t.trim()))
          .map(t => t.trim().split(/\s+/).slice(0, 2).join(' '))
      )
    ].sort();
    return {
      n,
      i,
      x: isX(n),
      cand: pending(n).length,
      cby: pending(n).reduce((o, p) => ((o[origin(p)] = (o[origin(p)] || 0) + 1), o), {}),
      cells,
      min: live.length ? Math.min(...live.map(c => c.cap)) : 0,
      tot: pool.length,
      forms,
      sp,
      cx: covX(n)
    };
  });
  const by = {
    thin: (a, b) => a.min - b.min || a.tot - b.tot || a.i - b.i,
    thick: (a, b) => b.tot - a.tot || a.i - b.i,
    az: (a, b) => a.n.localeCompare(b.n)
  };
  R.sort(by[KCOV.order] || by.thin);
  colSort(KCOV, R);
  const thin = R.reduce((s, r) => s + r.cells.filter(c => c && covLvl(c) < 2).length, 0);
  // A Key-only genus's Colony and Close-up cells under its cap (capOf, colonies counted as in Candidates): outlined
  // when full or over it, as on Game coverage.
  const capCell = (n, v) => {
    if (isGame(n) || !capViews(n).some(x => x[0] === v)) return ['', ''];
    const k = covOf(n, v).cap,
      cap = capOf(n);
    return k > cap
      ? [' cov-over', `Over the cap of ${cap} colonies (${k}) · `]
      : k === cap
        ? [' cov-full', `Full (${cap} colonies) · `]
        : ['', ''];
  };
  const cell = (r, c, v) =>
    c
      ? `<td class="cov-c cov-${covLvl(c)}${capCell(r.n, v)[0]}" title="${capCell(r.n, v)[1]}${esc(label(r.n, v))}: ${c.n} photo${c.n === 1 ? '' : 's'} · ${c.obs} good colon${c.obs === 1 ? 'y' : 'ies'}, ${c.cap} toward the cap (your own are outside it)"><b>${c.n}</b><small>${c.obs} good</small></td>`
      : '<td class="cov-c cov-na">–</td>';
  const seg = (k, L) =>
    `<span class="adm-qseg adm-lvseg" role="group">${L.map(([v, t]) => `<button type="button" data-fc="${k}" data-v="${v}" aria-pressed="${KCOV[k] === v && !(k === 'order' && KCOV.col)}">${t}</button>`).join('')}</span>`;
  $v.innerHTML = `<section class="adm-cov">
    <div class="adm-filter cov-head">${seg('set', [
      ['all', 'All'],
      ['imr', ORG.list],
      ['x', 'Not ' + ORG.short]
    ])}${seg('order', [
      ['thin', 'Thinnest'],
      ['thick', 'Thickest'],
      ['az', 'A–Z']
    ])}
      <span class="cov-key" aria-label="Good ${esc(obsLow(ASUBJ))}"><span class="cov-c cov-0">0</span>${COV.map((k, i) => `<span class="cov-c cov-${i + 1}">${COV[i + 1] ? (COV[i + 1] - 1 > k ? `${k}–${COV[i + 1] - 1}` : k) : k + '+'}</span>`).join('')}</span>
      <b class="${thin ? 'warnc' : ''}" title="Cells with 0-2 good colonies">${thin} thin</b></div>
    <div class="cov-w"><table class="cov-t kcov-t"><thead><tr><th></th>${colTh(KCOV)}<th class="kcov-fh">Forms</th><th class="kcov-sh">Species</th><th title="Candidates waiting in Candidates, by source">+</th>${xTh(KCOV)}</tr></thead>
    <tbody>${R.map(
      r => `<tr data-g="${esc(r.n)}"><th scope="row"><a href="${esc(genusHref(r.n))}">${uname(r.n)}</a>${r.x ? ` <small class="kcov-x">not ${ORG.short}</small>` : ''}</th>${r.cells.map((c, j) => cell(r, c, VIEWS[j][0])).join('')}
      <td class="kcov-f">${r.forms.map(f => `<span class="adm-why" title="${esc(fName(f))}">${FABBR[f]}</span>`).join(' ') || '<span title="No growth form set on these photos yet">–</span>'}</td>
      <td class="kcov-s" title="${esc(r.sp.join(', '))}">${r.sp.length || '–'}</td><td class="cov-cand" title="${r.cand} candidate${r.cand === 1 ? '' : 's'}${CAND_SRC.filter(
        ([k]) => r.cby[k]
      )
        .map(([k, , l]) => ` · ${l} ${r.cby[k]}`)
        .join('')}">${CAND_SRC.filter(([k]) => r.cby[k])
        .map(([k, s]) => `<span class="o-${k}">${s} ${r.cby[k]}</span>`)
        .join('')}</td>${xTd(r.cx)}</tr>`
    ).join('')}</tbody></table></div></section>`;
  bindCol(KCOV, () => store.set('reefid-admin-kcov', KCOV));
  $v.querySelectorAll('[data-fc]').forEach(
    b =>
      (b.onclick = () => {
        KCOV[b.dataset.fc] = b.dataset.v;
        if (b.dataset.fc === 'order') KCOV.col = '';
        store.set('reefid-admin-kcov', KCOV);
        render();
      })
  );
  $v.querySelectorAll('tbody tr').forEach(
    tr =>
      (tr.onclick = e => {
        if (!e.target.closest('a')) location.hash = genusHref(tr.dataset.g);
      })
  );
}

/* ---------- Stats: players (anonymous) and photo difficulty, from the sync sheet ---------- */
// ?answers=1: every answer, the player replaced by an anonymous id; ?stats=1: Elo difficulty per photo and level per
// player (same scale: a player whose level equals a photo's difficulty gets it right about half the time beyond
// chance). The views of Activity, Photo stats, To do › Health and the live Analyses views (LIVE_STATS); their tab and view switch are in #subnav (navs()).
let ANS = null,
  // Players › Activity draws from the answer log before the photo ratings are in (loadStats first): ANS_EARLY, the log as
  // read, is what ANS becomes once they are. Only Activity reads it (ansNow); every other page waits for ANS (the log and
  // the ratings). logWait(): a promise kept until a log, early or complete, is in.
  ANS_EARLY = null,
  RAS = {},
  GD = {}, // the genus offsets of the hierarchical photo Elo (?stats=1 gd): {genus: [offset, weighed answers]}
  SMEM = memOf(null),
  SCONF = {},
  SFMT = {},
  SSTM = null, // the player state's served models (?stm=1), null before a reply from the script that serves them
  MEID = null,
  SF = Object.assign({min: 1, nk: '', nv: 'all', ns: 'sc', nd: 'desc'}, store.get('reefid-admin-stats', {}));
// Numbers replayed over the whole answer log (playSplit, levelMargin, confusionOf): once per log loaded, not at every
// render, sort or filter click (the log keeps growing). ANS is
// replaced, never changed in place, whenever the log is loaded again.
let ANS_MEMO = {a: null, m: {}};
// The log a page draws from: ANS, else, on Players › Activity alone, the log read before the ratings (ANS_EARLY: the same
// object once they are in). No other page ever sees it.
// The whole log's read failed after Activity drew from a valid short log (REE-411 e): ANS is the failed read, as for any page, and
// Activity keeps the short log (ANS_EARLY) with a note, asking the whole log again at the next light read's time (liveArm).
const earlyKept = () => !!(ANS && ANS.old && ANS_EARLY && ANS_EARLY.short);
const ansNow = () => (ANS && !(earlyKept() && cur === 'players/activity') ? ANS : cur === 'players/activity' ? ANS_EARLY : null);
// What is computed from the early log (before the ratings) is kept apart: a number that needs the ratings is never kept
// from a time they were missing.
let EARLY_MEMO = {a: null, m: {}};
const ofAns = (k, fn) => {
  if (!ANS || (earlyKept() && cur === 'players/activity')) {
    if (EARLY_MEMO.a !== ANS_EARLY) EARLY_MEMO = {a: ANS_EARLY, m: {}};
    return k in EARLY_MEMO.m ? EARLY_MEMO.m[k] : (EARLY_MEMO.m[k] = fn());
  }
  if (ANS_MEMO.a !== ANS) ANS_MEMO = {a: ANS, m: {}};
  return k in ANS_MEMO.m ? ANS_MEMO.m[k] : (ANS_MEMO.m[k] = fn());
};
const LOG_WAIT = [],
  RATINGS_WAIT = []; // the ratings' read, held back until Activity's first draw is out (loadStats first)
// Once let go (Activity has drawn, or another page asked for the log or the ratings) it stays so: a log that comes in after
// that asks for the ratings at once.
let RATINGS_FREE = false;
const ratingsGo = () => {
  RATINGS_FREE = true;
  RATINGS_WAIT.splice(0).forEach(f => f());
};
const logIn = () => LOG_WAIT.splice(0).forEach(f => f());
const logWait = () => new Promise(f => (ANS || ANS_EARLY ? f() : LOG_WAIT.push(f)));
// Reads of the sync sheet, one per kind on its way at a time (never the whole answer log three times at once, each
// render before the first reply starting another): sheetRead(k, go) gives the read k on its way, or starts it with
// go(fresh), whose reply is used only while fresh() (the read was not dropped since).
// sheetAgain(...kinds) is ↻ and the account actions: what they name is forgotten and read again, a read of it still on
// its way dropped (its late reply ignored). Kinds: ans (the answer log), stats (photo ratings, levels), users (the player
// list), pages (pages opened), events, alerts (the Alerts tab), reports.
const SHEET_READS = {},
  SHEET_GEN = {};
function sheetRead(k, go) {
  if (SHEET_READS[k]) return SHEET_READS[k];
  const g = (SHEET_GEN[k] = (SHEET_GEN[k] || 0) + 1),
    p = Promise.resolve()
      .then(() => go(() => SHEET_GEN[k] === g))
      .finally(() => {
        if (SHEET_READS[k] === p) delete SHEET_READS[k];
      });
  return (SHEET_READS[k] = p);
}
// sheetDrop(k): a read of k on its way is dropped (force: a new read starts, what is shown stays until it is in).
function sheetDrop(k) {
  delete SHEET_READS[k];
  SHEET_GEN[k] = (SHEET_GEN[k] || 0) + 1;
}
function sheetAgain(...kinds) {
  kinds.forEach(k => {
    sheetDrop(k);
    if (k === 'ans') {
      ANS = null;
      ANS_EARLY = null;
      // the Cards log is joined to the answer log by device: a delete or merge that leaves the answers leaves its join
      CRD = null;
      sheetDrop('cards');
    } else if (k === 'cards') CRD = null;
    else if (k === 'stats') {
      STATS = null;
      // a subject's own ratings are the same statistics (an excluded player or a deleted answer leaves them): read again
      Object.keys(OWNST).forEach(id => sheetAgain('own:' + id));
      Object.keys(OWNRAS).forEach(id => sheetAgain('ownras:' + id));
      Object.keys(DIFF_TRY).forEach(id => delete DIFF_TRY[id]);
    } else if (k === 'users') USERS = null;
    else if (k === 'pages') PGS = null;
    else if (k === 'events') EVS = null;
    else if (k === 'alerts') ALS = null;
    else if (k === 'infra') INF = null;
    else if (k === 'reports') REPS = null;
    else if (k.startsWith('own:')) delete OWNST[k.slice(4)];
    else if (k.startsWith('ownras:')) delete OWNRAS[k.slice(7)];
  });
}
// The reads the landing page needs leave as soon as the token is known, in parallel with the token check and start()'s
// data files, which they do not need (waiting for both costs about 1.5 s on a phone); the page then
// finds them on their way (sheetRead). Called once the script has run (its let names exist).
function sheetEarly(h) {
  const need =
    h === 'players/list'
      ? ['users', 'ans', 'pages']
      : /^players\/list\/(journey|anon)\//.test(h)
        ? ['users', 'ans', 'pages']
        : h === 'players/activity'
          ? ['ans1'] // the log alone: the ratings and the player list follow it (loadStats first, renderStats)
          : h === 'players/visits'
            ? ['pages', 'events', 'ans', 'users']
            : h === 'analyses/learning/stops'
              ? ['ans', 'pages']
              : h === 'analyses/learning/cards'
                ? ['cards']
                : h === 'inbox/todo/all'
                  ? ['ans', 'events', 'reports']
                  : h === 'inbox/todo/reports'
                    ? ['reports']
                    : h === 'inbox/todo/errors'
                      ? ['events']
                      : h === 'inbox/todo/alerts'
                        ? ['alerts']
                        : LIVE_STATS.includes(h) || ['inbox/coverage/games', 'inbox/todo/health'].includes(h)
                          ? ['ans']
                          : h === 'photos/stats/overview'
                            ? ['ratings']
                            : [];
  const go = {
    ans: () => loadStats(),
    ans1: () => loadStats(false, true),
    ratings: () => loadStats(true),
    users: loadUsers,
    pages: loadPages,
    events: loadEvents,
    alerts: loadAlerts,
    reports: loadReports,
    cards: loadCards
  };
  need.forEach(k => Promise.resolve(go[k]()).catch(() => {}));
}
// The answer log in its lean form (rule D4; Code.gs answers_ with lean, core.js rowsPack): about half the bytes of its
// rows, the largest wait of the admin's opening on a phone. The read always asks for it; a reply comes back as exactly
// the rows it stands for (rowsUnpack), so no page reads anything else.
// The rows of a readAnswers reply j, in place: its lean form read back into j.rows (dropped once read); one it cannot read
// leaves no rows (error 'lean'), so the pages show no log, as for any unreadable reply, never a part of it.
function leanIn(j) {
  if (!j || !j.lean) return;
  try {
    j.rows = rowsUnpack(j.lean);
  } catch (e) {
    j.rows = null;
    j.error = 'lean';
  }
  delete j.lean;
}
// ratingsOnly (Photo stats › Overview): the photo ratings alone (?stats=1), not the whole answer log.
// first (Players › Activity's opening, REE-411 c): the answer log is asked alone, and Activity draws from it (ANS_EARLY) the
// moment it is in; the photo ratings (and the player list, actUsers) are asked only then, so they neither share the line
// with the log nor hold the first draw. ANS, the log the other pages read, is still set only once the ratings are in too.
// The log of that first read is the short form when the script serves it (logRead, REE-411 e): the whole log follows with the ratings.
function loadStats(ratingsOnly, first) {
  if (!first) ratingsGo(); // any other page asking for the log or the ratings: no more waiting for Activity's first draw
  // The sheet keeps the anonymous-id salt secret and returns the caller's own id (me) for its name and code; the local
  // digest below only matches a very old script.
  const sy = store.get('reefid-account', null) || {},
    me = sy.name;
  const digest = me
    ? crypto.subtle
        // The app's old id is the anonymous ids' salt (Code.gs SALT), kept through the rename: the ids must not change.
        .digest('SHA-256', new TextEncoder().encode(`imr-coral-id|anon|${me.trim().toLowerCase()}`)) // rename-app: keep
        .then(b => {
          MEID = btoa(String.fromCharCode(...new Uint8Array(b))).slice(0, 8);
        })
        .catch(() => {})
    : Promise.resolve();
  // av: never taken for an old app (the sheet logs a photo stats read without it as 'old', which each read-only visit of
  // this page would do).
  const get = q =>
    sheetFetch(SYNC_URL + q + '&av=admin')
      .then(r => r.json())
      .catch(() => ({}));
  // Per-player numbers (the answer log, players' levels) only with this page's GitHub token, by POST; the caller's own
  // name and code go as aname/apin (never name/pin, which an older script would take for a progress write). An older
  // script answers 'input' to those POSTs: fall back to its public GETs, which never carry the name and code (a URL
  // keeps them, REE-371; the script's GET ?answers=1 answers 'token' and reads neither).
  const post = b =>
    sheetFetch(SYNC_URL, {method: 'POST', body: JSON.stringify({...b, token: TOKEN})})
      .then(r => r.json())
      .catch(() => ({}));
  const old = (j, q) => (j && j.error === 'input' ? get(q) : j);
  // The answer log and the photo ratings are two reads, each reused while on its way (sheetRead): a page drawn again
  // before they are in, or another page asking for them, starts no second read.
  const startStats = () =>
    STATS
      ? null
      : sheetRead('stats', fresh =>
          // The player state's models (?stm=1, core.js STATE_SHEET) in the same chain, for the replays of a subject whose rules
          // switch it on: the statistics land with them, never before (progOf, stateMissing); never asked while none does.
          Promise.all([
            (TOKEN ? post({readStats: 1}).then(j => old(j, '?stats=1')) : get('?stats=1')).then(idStatsIn),
            typeof stateAny === 'function' && stateAny() ? get('?stm=1' + idformParam()) : null
          ]).then(([s, m]) => {
            if (!fresh() || !s) return;
            // each model's time block only from the script that serves it (core.js stateServed, STATE_TIME_SHEET)
            SSTM = m && m.ok && m.stm && typeof m.stm === 'object' ? stateServed(m.stm, m.v) : null;
            STATS = s.ok ? s.photos || {} : {};
            RAS = s.ok ? s.ras || {} : {};
            GD = (s.ok && s.gd) || {};
            // The photo memory offsets and pooled confusions the app plays with (its PMEM, PCONF), for the full replay.
            SMEM = memOf(s.ok && s.mem);
            SCONF = (s.ok && s.conf) || {};
            SFMT = s.ok ? fmtsOf(s) : {}; // the per-format offsets (core.js fmtOffsetsOf), as the app's PFMT
          })
        );
  // first: the ratings wait for the log (below), the one read in flight until Activity can draw.
  let gs = first && !ratingsOnly && !STATS ? null : startStats();
  // One read of the answer log, as the pages read it. short (Players › Activity's first read, REE-411 e): the short form
  // is asked for, the six columns Activity draws from (Code.gs answers_ with short, v307); the reply says it is the short
  // form (A.short), and a script before v307 sends the whole log without it, which is then read as any whole log (rule D4).
  const logRead = short =>
    Promise.all([
      TOKEN
        ? post({readAnswers: 1, lean: 1, ...(short ? {short: 1} : {}), ...(me && sy.pin ? {aname: me, apin: sy.pin} : {})}).then(j =>
            old(j, '?answers=1')
          )
        : {ok: false, error: 'token'},
      digest
    ]).then(([a]) => {
      if (a && a.me) MEID = a.me;
      leanIn(a);
      a = idAnswersIn(a); // the units of either form, in the one form the pages compute in (idin.js)
      const A = a && a.ok && a.rows ? a : {old: true, v: a && a.v, err: a && a.error, rows: [], players: {}};
      A.short = !A.old && a.short === 1; // the reply carries the short form: Activity's columns only, no players
      // The short form's names (Code.gs shortNames_, REE-411): the live accounts as the player list serves them ({name, id,
      // board}), so Activity names its sessions at its first draw. Read from the reply (rule D4): a script that sends none
      // leaves Activity waiting for the player list instead (renderStats).
      A.names = A.short && Array.isArray(a.names) ? a.names.filter(u => u && typeof u.id === 'string' && typeof u.name === 'string') : null;
      // Every page reads the replayed subject's answers (the corals'; core.js subjRows; the sheet logs every
      // subject's): a fish answer counts in no coral page, Health, journey or analysis. ANS.all keeps every subject's
      // rows, never a surprise card's answer (core.js winkRow; the sheet serves none: no page, list or analysis counts one).
      A.all = A.rows.filter(r => !winkRow(r));
      A.rows = subjRows(A.all);
      A.at = Date.now(); // when it was read (Recent sessions: "as of")
      return A;
    });
  const ga = ratingsOnly
    ? null
    : sheetRead('ans', fresh =>
        logRead(first).then(A => {
          if (!fresh()) return;
          // The answer log is published with the photo ratings, never before them: the pages that read it (Health, To do's
          // Health line) take the ratings as read with it. Players › Activity reads the log alone: it draws from it at once
          // (ANS_EARLY, the same object ANS becomes) and the ratings are asked once it has drawn (ratingsGo), so they never
          // share the line with what the first draw still waits for.
          // When that first answer is the short form (A.short), it is Activity's alone: the whole log, the ratings and the
          // player list are asked together once Activity has drawn, and ANS is the whole log, set with the ratings as before.
          let whole = null;
          if (A.short) {
            ANS_EARLY = A;
            logIn();
            const wait = RATINGS_FREE ? Promise.resolve() : new Promise(f => RATINGS_WAIT.push(f));
            whole = wait.then(() => logRead(false));
            if (!gs && !STATS) gs = wait.then(startStats);
          } else if (!gs && !STATS && !(A.old && ANS_EARLY && ANS_EARLY.short)) {
            ANS_EARLY = A;
            logIn();
            gs = RATINGS_FREE ? startStats() : new Promise(f => RATINGS_WAIT.push(f)).then(startStats);
          }
          return Promise.all([whole, gs]).then(([W]) => {
            if (!fresh()) return;
            const was = earlyKept(),
              got = W || A;
            // The names the short log brought stay with the whole log until the player list is in (recentSessions).
            if (W && !W.names && A.names) W.names = A.names;
            ANS = got;
            // A whole read that fails after a valid short log leaves Activity on that log (earlyKept), with a note: the page
            // is drawn again, and the next light read's time asks again (liveArm). Any other page has the failed read as before.
            if (!(got.old && ANS_EARLY && ANS_EARLY.short)) ANS_EARLY = null;
            logIn();
            // An unfolded session's summary waited for the log and the ratings ("Loading…"): drawn again now. Otherwise the page
            // is as drawn; the live read (liveArm), which needs the complete log, is armed.
            if (cur === 'players/activity') SOPEN.size || was || earlyKept() ? render() : liveArm();
          });
        })
      );
  return Promise.all([ga, gs, digest]).then(() => {});
}
// "you" beside the account this browser is signed in with (MEID): a mark only. Every account counts in every page (the
// admin's account is a real player's): no page leaves anyone's answers out, the leaderboard's "hidden" included.
const isMe = id => !!id && id === MEID;
// Answers that rated a photo (the stats' 4th field); the weighed count from an older script. The filters use it: a
// photo answered once weighs under 1 (n / (n + 10)), and "≥1" on the weighed count would hide it.
const nAns = s => (s ? (s[3] ?? s[1]) : 0);
// The photo ratings: the sheet's ?stats=1, the ones the games use.
const photoStats = () => STATS;
// The photos in play (poolStats play: {f, genus, view}) far harder than their genus (FAR, above HELP), the farthest
// first: {...p, d, gd, r, a, n, ok} (difficulty, genus offset, residual, answers, weighed answers and right). None from
// an older script (no gd).
function farHarder(play) {
  return farFrom(play, photoStats() || {}, GD, p => p.genus);
}
// farHarder for any subject: play the photos in play ({f, ...}), ST the sheet's photos, G its unit offsets {unit: [offset]},
// unitOf(p) the unit whose offset p's difficulty carries (a coral photo's genus; a tree subject's photo is rated at the rank
// each question asked: the unit the sheet names in its fifth element). Pure: tests/farharder.test.js.
function farFrom(play, ST, G, unitOf) {
  return play
    .filter(p => ST[p.f] && G[unitOf(p)] && isFinite(G[unitOf(p)][0]) && nAns(ST[p.f]) >= FAR.N)
    .map(p => ({
      ...p,
      d: ST[p.f][0],
      gd: G[unitOf(p)][0],
      r: ST[p.f][0] - G[unitOf(p)][0],
      a: nAns(ST[p.f]),
      n: ST[p.f][1],
      ok: ST[p.f][2]
    }))
    .filter(p => p.r >= FAR.D - 1e-9)
    .sort((a, b) => b.r - a.r || b.a - a.a);
}
const pct = (r, n) => (n ? Math.round((100 * r) / n) + '%' : '–');
const days = t => {
  const d = Math.floor((Date.now() - t) / 864e5);
  return d < 1 ? 'today' : d < 2 ? 'yesterday' : d + ' d ago';
};
// When, to the minute (who played most recently): "now" (less than RECENT.NOW minutes), "12 min ago", "3 h ago"
// (today), "yesterday 18:40" ("yest. 18:40" on phones, a narrower Last column), then the date. Its title gives the full date and time. Midnight of this browser.
const PHONE = matchMedia('(max-width: 599.98px)'),
  yest = t => `${PHONE.matches ? 'yest.' : 'yesterday'} ${dateText(t, 'hm')}`;
const dayStart = (k = 0) => new Date().setHours(0, 0, 0, 0) - k * 864e5,
  isNow = t => !!t && Date.now() - t < RECENT.NOW * 6e4,
  agoText = t => {
    const m = Math.floor((Date.now() - t) / 6e4);
    return isNow(t)
      ? 'now'
      : m < 60
        ? `${m} min ago`
        : t >= dayStart()
          ? `${Math.floor(m / 60)} h ago`
          : t >= dayStart(1)
            ? yest(t)
            : dateText(t, 'dm');
  },
  // A name or other free text in a table cell: never wider than the column cap (.adm-cut, admin.css), the full text in
  // its title. A player hidden from the leaderboard is greyed (a "hidden" tag would widen Name).
  cut = s => `<span class="adm-cut" title="${esc(s)}">${esc(s)}</span>`,
  pname = (n, hid) =>
    `<b class="adm-cut${hid ? ' adm-uhid' : ''}" title="${esc(n)}${hid ? ' (hidden from the leaderboard)' : ''}">${esc(n)}</b>`,
  ago = t =>
    t ? `<span class="adm-ago${isNow(t) ? ' now' : ''}" data-t="${t}" title="${esc(dateText(t, 'dmhm'))}">${agoText(t)}</span>` : '–',
  // A clock time: "14:05" today, "yesterday 14:05" (phones "yest. 14:05"), else the date and time.
  clock = t => (t >= dayStart() ? dateText(t, 'hm') : t >= dayStart(1) ? yest(t) : dateText(t, 'dmhm'));
// Any table cell cut short by the column cap (admin.css .adm-tbl td) shows its full text on hover, in every table
// without per-table code: the title is set the first time the pointer goes over it.
$v.addEventListener('mouseover', e => {
  const td = e.target.closest && e.target.closest('.adm-tbl td');
  if (td && !td.title && td.scrollWidth > td.clientWidth + 1) td.title = td.innerText.trim();
});
// A difficulty or Elo reading (recBadge, eloText) on a touch screen, where no title shows: a tap shows its title (the raw
// value) in the toast, and goes no further (the row or tile it sits in does not open). A Journey card's time too (its UTC
// offset, admin-journey.js jLocal).
$v.addEventListener(
  'click',
  e => {
    const r = e.target.closest && e.target.closest('.adm-rec[title], .adm-elo[title], .adm-jt[title]');
    if (!r || !matchMedia('(hover: none)').matches) return;
    e.stopPropagation();
    e.preventDefault();
    toast(r.title);
  },
  true
);
const segBtns = (k, L) =>
  `<span class="adm-qseg adm-sseg" role="group">${L.map(([v, t]) => `<button type="button" data-sf="${k}" data-v="${v}" aria-pressed="${String(SF[k]) === String(v)}">${t}</button>`).join('')}</span>`;
const kpis = L => `<div class="adm-kpis">${L.map(([t, v]) => `<div><b>${v}</b><span>${t}</span></div>`).join('')}</div>`;
const sbar = (v, max, cls = '') =>
  `<span class="adm-bar${cls ? ' ' + cls : ''}"><i style="width:${max ? Math.max(0, Math.min(100, (100 * v) / max)) : 0}%"></i></span>`;
function bindStats() {
  $v.querySelectorAll('[data-sf]').forEach(
    b =>
      (b.onclick = () => {
        const k = b.dataset.sf;
        SF[k] = k === 'min' ? Number(b.dataset.v) : b.dataset.v;
        store.set('reefid-admin-stats', SF);
        render();
      })
  );
  $v.querySelectorAll('[data-zf]').forEach(b => (b.onclick = () => zoom(b.dataset.g, b.dataset.zf)));
  bindSess();
  // ↻ on Activity: the answer log and the player list read again (who is playing now), the photo ratings kept. Between
  // them, the light read every minute (liveArm below).
  const rl = $v.querySelector('[data-sload]');
  if (rl)
    rl.onclick = () => {
      sheetAgain('ans', 'users', 'pages'); // the pages opened too (Stops, Journey)
      // An unfolded session's player's saved copy too (achievements, cards, learned genera follow the new answers), as the
      // Players and Journey ↻ do.
      savedClear();
      render();
    };
  liveArm(); // Activity drawn: the next light read (none on any other page)
}
// A live Players › Activity: while the page is open and in view, every LIVE_READ.MS the sheet's light read (Code.gs
// live_, POST readLive: the last rows of the answer log and each player's
// last answer time, where readAnswers sends the whole log) brings the answers given since, merged into the log held
// (liveMerge), and the page is drawn again (Recent sessions, who is playing now, "as of"). Hidden (another tab, the phone
// asleep) or another page: no read, the timer stopped; back in view, a read at once when the last is over LIVE_READ.MS old.
// When the light read cannot complete the log held (liveMerge full), the whole log is read again in the background, as
// ↻ does but with the page kept on screen; a player new to the player list reads it again too. Without the token,
// nothing: ↻ by hand.
const LIVE_READ = {MS: 60000};
const liveOn = () => !!ANS && !ANS.old;
let liveT = 0,
  liveAt = 0; // the last light read asked (a failed one too: the next waits LIVE_READ.MS)
const liveWanted = () => cur === 'players/activity' && document.visibilityState === 'visible' && !!TOKEN && liveOn();
// livemerge: begin
// The light read's reply j merged into the rows held (all: ANS.all, every subject's, in the tab's order): {add: the rows
// of j not held yet, to append}, or {full: true}: the rows held can no longer be completed from it, the whole log is
// read again. A row is known by its answer (time, unit shown, answered, mode, photos: a player never gives two at the
// same millisecond), not by its player id. Full when a row is held under another player id (answers claimed at sign-in,
// renamed or merged: the log changed under the page); when the reply's window (its last j.k rows of j.n) holds none of
// the rows held while the tab has more rows than the window (answers came in faster than the reads: some fell
// between); or when a player's last answer (j.last, a deleted account's and an archive's left out, as flag 2 here) is
// more than a second later than the last one held (an answer outside the window). Also full when an account left
// normal operation since the log held was read (j.roster, Code.gs rosterAt_: a delete, merge or archive, against the
// log's own roster), or when a player of the rows held has no last answer any more (their answers deleted, renamed or
// claimed): the log held must never keep a deleted account's answers (rule D7).
const liveKey = r => [r[1], r[2], r[3], r[5], r[6]].join('|');
function liveMerge(all, j, roster) {
  const rows = (j && Array.isArray(j.rows) ? j.rows : []).filter(r => !winkRow(r)),
    held = new Map(all.map(r => [liveKey(r), r[0]])),
    add = [];
  let seen = 0;
  for (const r of rows) {
    const k = liveKey(r);
    if (!held.has(k)) {
      add.push(r);
      held.set(k, r[0]);
    } else if (held.get(k) !== r[0]) return {full: true};
    else seen++;
  }
  if (!seen && Number(j.n) > Number(j.k)) return {full: true};
  if (Number(j.roster) > (Number(roster) || 0)) return {full: true};
  const last = {};
  [...all, ...add].forEach(r => r[11] !== 2 && r[1] > (last[r[0]] || 0) && (last[r[0]] = r[1]));
  if (Object.entries((j && j.last) || {}).some(([id, t]) => Number(t) > (last[id] || 0) + 1000)) return {full: true};
  const L = (j && j.last) || {};
  if (Object.keys(last).some(id => !(id in L))) return {full: true};
  return {add};
}
// livemerge: end
// The player list read again for the light read: a read that fails keeps the last good list (loadUsers would leave
// {err}, and every signed-in player would show as a device not signed in).
// Until a read of it succeeds, every light read asks for it again (liveUsersDue): after a delete or an archive the
// list held may still name the account.
let liveUsersDue = false;
function liveUsers() {
  const U0 = USERS;
  return loadUsers(true).then(() => {
    liveUsersDue = !USERS || !!USERS.err;
    if (liveUsersDue && U0 && !U0.err) USERS = U0;
  });
}
// The next light read, LIVE_READ.MS after the last read (the whole log's or a light one), or none while not wanted.
function liveArm() {
  clearTimeout(liveT);
  liveT = 0;
  const wait = () => Math.max(0, LIVE_READ.MS - (Date.now() - Math.max(ANS.at || 0, liveAt)));
  if (liveWanted()) liveT = setTimeout(liveRead, wait());
  else if (earlyKept() && cur === 'players/activity' && document.visibilityState === 'visible' && TOKEN)
    liveT = setTimeout(wholeAgain, wait());
}
// The whole log asked again after a failed read that left Activity on its short log (earlyKept; REE-411 e): the same read as
// any page's (loadStats), which draws the page again, with the note gone, once it is in; a failed one leaves the note and arms again.
function wholeAgain() {
  liveT = 0;
  if (!earlyKept() || cur !== 'players/activity' || SHEET_READS.ans) return;
  loadStats().catch(() => {});
}
function liveRead() {
  liveT = 0;
  if (!liveWanted() || SHEET_READS.ans) return;
  const a0 = ANS;
  liveAt = Date.now();
  return sheetRead('live', fresh =>
    sheetFetch(SYNC_URL, {method: 'POST', body: JSON.stringify({readLive: 1, token: TOKEN})})
      .then(r => r.json())
      .catch(() => null)
      .then(j => {
        if (!fresh() || ANS !== a0) return;
        if (!j || !j.ok) return liveArm(); // offline, an error: the log held stays, the next read in a minute
        const m = liveMerge(a0.all || a0.rows || [], idAnswersIn(j), a0.roster);
        if (m.full) {
          // The whole log and the player list again, the page kept: a failed read keeps the log held and tries again in
          // a minute (loadStats leaves an unreadable log as {old}). An unfolded session's saved copy too.
          sheetDrop('ans');
          return Promise.all([loadStats(), liveUsers()]).then(() => {
            if (!ANS || ANS.old) ANS = a0;
            else savedClear();
            if (cur === 'players/activity') render();
            else liveArm();
          });
        }
        if (m.add.length) {
          const all = [...(a0.all || a0.rows || []), ...m.add];
          ANS = {...a0, all, rows: subjRows(all), at: Date.now()};
        } else a0.at = Date.now();
        const U = (USERS && USERS.users) || [],
          known = new Map(U.map(u => [u.id, u.name]));
        // A signed-in player of the log the list does not hold (a new account, or an earlier read of the list that
        // failed): the list again, at each light read until it holds them.
        if (liveUsersDue || (ANS.all || ANS.rows || []).some(r => !r[11] && !known.has(r[0])))
          liveUsers().then(() => cur === 'players/activity' && render());
        // A player's saved copy read for an unfolded session (achievements, cards, learned genera) follows their new
        // answers, as ↻ does (savedClear).
        if (m.add.some(r => known.has(r[0]) && known.get(r[0]) in PSAVED)) savedClear();
        if (cur === 'players/activity') render();
        else liveArm();
      })
  );
}
document.addEventListener('visibilitychange', liveArm);
// Users (it manages players): every player who signed in, by name, with their numbers (POST {users: 1, token}; names,
// so the admin token is checked like for reports). Merge = two names of one person: the progress is merged here
// (core.js mergeUsers: answers add up, the busier account's model per genus), then the sheet relabels the answers and
// reports and deletes the other name. Delete (two named choices, no default): "Delete everything" (a test account, or
// a player who asked: answers and reports too) or "Delete, keep answers anonymously" (answers and reports stay without
// the name: the answers only rate the photos, the reports read "from a removed account"); nothing else of the account
// stays in normal operation either way (Code.gs deleteAccount_).
// Both are permanent, so both ask first; a device still signed in with the old name is told and asked to sign out.
let USERS = null,
  usersAt = 0,
  uOpen = null,
  uDel = '', // the player whose two delete choices show in their bar
  // Change the starting answer: the subject being changed in a player's bar
  // {name, sid, c: the answer picked, waiting for Change; busy while sent}, and the last result {name, sid, ok, text}.
  uStart = null,
  uStartMsg = null;
// The player list's reply with each player's mix-ups ([shown, answered, times], units as the sheet logged them) brought in
// through the in door; the reply itself when none moves. A name or a code is never mapped.
const usersIn = j => {
  const L = j.users.map(u => {
    const m = u && Array.isArray(u.mix) ? doorIn(u.mix, replaySubject()) : null; // the log's replayed subject (the corals')
    return m && m !== u.mix ? {...u, mix: m} : u;
  });
  return L.every((u, i) => u === j.users[i]) ? j : {...j, users: L};
};
function loadUsers(force) {
  if (!force && USERS && Date.now() - usersAt < 120000) return Promise.resolve(USERS);
  if (!TOKEN) {
    USERS = {err: 'Needs the GitHub token'};
    return Promise.resolve(USERS);
  }
  if (force) sheetDrop('users');
  return sheetRead('users', fresh =>
    sheetFetch(SYNC_URL, {method: 'POST', body: JSON.stringify({users: 1, token: TOKEN})})
      .then(r => r.json())
      .then(j => {
        if (!fresh()) return USERS;
        usersAt = Date.now();
        USERS =
          j && j.ok && Array.isArray(j.users)
            ? usersIn(j)
            : {
                err:
                  !j || !j.v || j.v < 11
                    ? `Sheet script v11 not deployed (live: v${esc((j && j.v) || '?')})`
                    : j.error === 'token'
                      ? 'Token refused'
                      : 'Not available'
              };
        return USERS;
      })
      .catch(() => (fresh() ? (USERS = {err: 'Offline'}) : USERS))
  );
}
// A player's saved data (userData) is read with the new key names whichever app saved it (core.js keysIn); a merged
// record goes back with the old names too (withLegacy), as the app sends it.
const userPost = body =>
  sheetFetch(SYNC_URL, {method: 'POST', body: JSON.stringify({...body, token: TOKEN})})
    .then(r => r.json())
    .then(j => {
      if (j && j.data) j.data = idSavedIn(keysIn(j.data)); // the units of either form, in the one form the pages compute in
      return j;
    });
// Players' saved progress (sheet userData, this page's token; Code.gs users_ gives only its summary columns): read once
// per data load, 4 at a time, for the full replay's mastery exams and the saved copy's numbers (progOf) and the
// journey's cards (admin-journey.js). name -> null while reading, then {P, intro, offer, reset} or {err}. Kept, a failed
// read too, until ↻ (savedClear): a read is never started again by itself (an error re-read at once would loop). The page is drawn again when the last read is in (Players) or when the player's own is (their Journey).
const PSAVED = {};
let savedQ = [],
  savedRun = 0,
  savedGen = 0;
function savedOf(name) {
  if (name in PSAVED) return PSAVED[name];
  PSAVED[name] = null;
  savedQ.push(name);
  savedPump();
  return null;
}
function savedPump() {
  while (savedRun < 4 && savedQ.length) {
    const name = savedQ.shift(),
      gen = savedGen;
    savedRun++;
    userPost({userData: name})
      .then(j => {
        if (gen !== savedGen) return;
        if (!(j && j.ok)) return (PSAVED[name] = {err: (j && j.error) || 'unreachable'});
        const d = j.data || {},
          P = k => {
            try {
              return JSON.parse(d[k] || 'null');
            } catch (e) {
              return null;
            }
          };
        // Each subject's part of the copy (core.js subjKey: reefid-sync-<subject>-progress…): its progress, first-meeting
        // cards and Open all offer, first-launch answer (admin-journey.js) and reset; the achievements are the player's
        // (progress.js ACHK: a session's summary). The replayed subject's at the top level; savedFor reads any.
        const ach = P('reefid-sync-ach'),
          one = S => ({
            P: P(subjKey(S.id, 'progress')) || {},
            intro: P(subjKey(S.id, 'intro')) || {},
            offer: P(subjKey(S.id, 'intro-offer')),
            start: P(startKey(S.id)),
            quiz: P(subjKey(S.id, 'quiz')),
            reset: P(subjKey(S.id, 'reset')),
            ach
          }),
          by = Object.fromEntries(SUBJECTS.map(S => [S.id, one(S)]));
        PSAVED[name] = {...by[replayS().id], by};
      })
      .catch(() => gen === savedGen && (PSAVED[name] = {err: 'unreachable'}))
      .then(() => {
        savedRun--;
        savedPump();
        if (
          gen === savedGen &&
          (cur === 'players/list/journey/' + name ||
            (cur === 'players/list' && !savedRun && !savedQ.length) ||
            (cur === 'players/activity' && SOPEN.size))
        )
          render();
      });
  }
}
function savedClear() {
  savedGen++;
  savedQ = [];
  Object.keys(PSAVED).forEach(k => delete PSAVED[k]);
}
// Full replay (docs/LEARNING.md "Full replay"): one player's
// progress rebuilt from the answer log with today's rules (core.js replayProgress: the app's weights, photo memory from
// their own history, the sheet's memory offsets SMEM and pooled confusions SCONF), with what only their saved copy holds
// (core.js replayedOf: the mastery exam, dropped when passed under the former model). Beside it, the saved copy's own
// numbers: its % (core.js pctOf, the leaderboard's) and the sheet's Learned column; stale when they differ (a player who
// has not opened the app since a recalculation, or whose last answers are not saved yet). Signed-in players by name,
// devices that never signed in by anonymous id (no saved copy: nothing to compare). null while the saved copy is read.
// Computed once per data load (the answer log, the stats, the saved copy), memoized.
const PROGM = new Map();
// The player list carries that same replay, computed by the sheet (Code.gs replayedAll_: rp = [progress %, learned, the
// saved copy's %]), and Players reads no saved copy (one sheet call each would take about 15 s on a phone for 40
// players). The Journey (full) still replays here: it
// shows the replayed record genus by genus. A player without rp (the sheet could not read data.json or their copy) is
// replayed here.
// The subject the sheet replays (SUBJECTS replay): the corals.
const replayS = () => SUBJECTS.find(S => S.replay) || SUBJECTS[0];
// A player's saved copy for one subject (savedOf): null while read, {err} when it could not be.
const savedFor = (name, S) => (x => (!x || x.err ? x : x.by[S.id]))(savedOf(name));
// A subject's units for a replay in the admin (every subject's progress on the Journey): the
// replayed subject's from data.json; another's from its own registry (unitRegOf: fishAdmin for the fish, unitAdmin for
// another tree subject; treeGen, its circles as the app's slate: the sea slugs' genera), once read; null before. A
// subject the sheet replays from its own answers (SUBJECTS replayed) replays with the sheet's units, variant table, slate
// and tree (unitRpl, from its registry's files under the published curation, SAVED), so its replayed progress and %
// are the ones its players' apps adopt and show (unitPct). stats: the sheet's photo numbers the replay reads (?stats=1,
// the replayed subject's only for now: another subject replays without memory offsets, pooled confusions or format
// offsets).
let UNITM = {d: null, c: null, by: {}};
function unitsOf(S) {
  if (UNITM.d !== DATA || UNITM.c !== SAVED) UNITM = {d: DATA, c: SAVED, by: {}};
  const R = S.replay ? null : unitRegOf(S),
    o = UNITM.by[S.id];
  if (!o || o.R !== R)
    UNITM.by[S.id] = {
      R,
      v: S.replay
        ? DATA && {gen: DATA.gen, slate: slateOf(DATA), scale: gameOf(DATA)}
        : R && R.slate
          ? {gen: R.gen, slate: R.slate, ...((R.raw && unitRpl(S, R.raw.f, R.raw.ph, R.raw.gm, SAVED)) || {})}
          : null
    };
  return UNITM.by[S.id].v;
}
// replay units: begin
// The units subject S's replay reads in the admin, as the sync sheet's replay of S reads them (Code.gs subjRpl_,
// rplMake_), so a player's replayed progress here is the one their app adopts (sync.js replayAdoptS): for a subject the
// sheet replays from its own answers (SUBJECTS replayed: the fish, the sea slugs), its file f
// with the structure and content in force laid over it (core.js contentApply under cur, the published curation.json),
// then rgen, the replay's units (replayed gen: the fish's families, scientific genera and species units, treeReplayGen;
// gen stays the registry's records, their circles and names);
// vars, its variant table over its pool files [f, ph, gm, cur] when it has one (replayed vars: the learned marks the log
// takes away); slate, its units as the app's UNITS slate under that structure (the % and Learned of a subject with
// no tree, the units met); tree, for a subject with a global score (SUBJECTS score), the tree its leaderboard ranks by
// (replayed tree: treeBoardTree, the app's own UNITS tree with the scientific species on, tests/structure.test.js). null
// for any other subject.
function unitRpl(S, f, ph, gm, cur) {
  const Y = S && !S.replay && S.replayed;
  if (!f || !Y || typeof Y.gen !== 'function') return null;
  const A = contentApply(S, f, cur || {}),
    X = treeGen(A, {}, undefined, unitRankOf(S)),
    V = typeof Y.vars === 'function' ? Y.vars(A, [f, ph, gm, cur], S) : null;
  return {
    rgen: Y.gen(A),
    slate: [...X.c1, ...X.c2, ...X.c3],
    tree: S.score && typeof Y.tree === 'function' ? Y.tree(A) || null : null,
    vars: V && Object.keys(V).length ? V : null
  };
}
// A progress record P's headline % in subject S as the player's app shows it (model.js headPct, sync.js headOf) and its
// leaderboard ranks by it (Code.gs board_): its global score over the tree (core.js treeScore with SUBJECTS score: the
// fish %, every family, genus and species unit weighted) when M (unitsOf) has one, else the mean of its units' bars over
// its scale (core.js pctOf: the corals' 45 genera, core.js gameOf, as app.js UNITS scale, rule L6), else its slate (a
// subject with no tree).
const unitPct = (S, M, P) => (M.tree && S.score ? treeScore(P, M.tree, S.score).pct : pctOf(P, M.scale || M.slate));
// replay units: end
// The genus offsets too (gd: the domain-score bar of a row logged without its scoring record takes them), as the sheet's
// replay passes them (Code.gs replay_: gd: st.gd), so the admin's replayed progress is the sheet's; and the photos with
// their time terms (photos: st.photos, core.js replayProgress photos: an answer logged without its term).
const statsFor = S => (S.replay ? {mem: SMEM, conf: SCONF, fmt: SFMT, gd: GD, photos: STATS || {}} : {});
// The player state under rules that switch it on, with the served model, as the sheet's replay (core.js stateFor); none
// while they do not (progOf, the journey). The model's units in the form the pages compute in (idin.js idStmIn, as the
// answer rows' idAnswersIn), so each row finds its unit's node: the sheet serves them in the form of the idform asked.
let SSTM_IN = {of: undefined, m: null};
const sstmIn = () => (SSTM_IN.of === SSTM ? SSTM_IN.m : (SSTM_IN = {of: SSTM, m: idStmIn(SSTM)}).m);
const stateOptFor = (S, M) => (rvState(S.id, rvOf(S.id)) ? {state: stateFor(S.id, rvOf(S.id), sstmIn(), statePhotoMap([DATA, M]))} : {});
// Whether S's rules switch the state on while its model is not in (a failed ?stm=1): its replays are not made then (no
// Elo replay in place of the state's, none cached: progOf, the journey).
const stateMissing = S => rvState(S.id, rvOf(S.id)) && !stateModelOf(S.id, rvOf(S.id), SSTM);
// (jStateLv, the level the Journey's Elo reads from a replay, is in admin-journey-pure.js: its level curve reads it too.)
// A subject's stats fold as the Journey reads it: {ras, photos} of the fold that rates its photos and its players'
// calibration, undefined while read, null when none can be read. One read for every subject, the corals included
// (ownRasOf: readStats with s, the sheet's statsSid_ taking the corals to its main fold); the reading is one (levelKpis).
const foldOf = S => ownRasOf(S);
// The Journey's level lines for player id in subject S, pg their full replay (progOf), [label, html] each: the Elo the
// app shows (rule S1: eloShow of the state's level, jStateLv) ± its 95% margin from the state's variance, and the photo
// calibration (calibText) of S's fold ± its interval, both from the first answer with no 200-answer gate (REE-414;
// Pierre, 2026-12-09 ~11:29: «le ILO score et le ILO de calibration apparaissent dès le début, en fait, incluant la
// barre d'erreur»). One function every subject's Journey calls, a subject differing only by its data (Pierre,
// 2026-12-09 20:54 Manila: «ça devrait être la même chose qui est réutilisée 3 fois. Mais du coup, un seul code.»).
// The Elo: '–' while the state's model is not in (progOf makes no replay then), '…' while the replay is read; under rules
// that keep the Elo (none today), the replay's level with no margin. The calibration: left out when S's fold cannot be
// read (no token, an older script), '…' while it is read.
function levelKpis(S, id, pg) {
  const tip = "Elo: the player's level as the app's engine sees it, replayed from every answer.",
    x = jStateLv(pg),
    G = pg && pg.G && pg.G[LEVEL],
    F = foldOf(S);
  return [
    [
      'Elo',
      x
        ? eloText(x.lv, x.m, {tip, S})
        : stateMissing(S)
          ? `<span title="The player state's model is not in: no replay to read the Elo from">–</span>`
          : !pg
            ? '…'
            : !stateOn(S.id) && G && typeof G.th === 'number'
              ? eloText(G.th, null, {tip, S})
              : '–'
    ],
    ...(F === null
      ? []
      : [
          [
            'Photo calibration on an average photo',
            F ? calibText(F.ras[id], ofAns('margin:' + S.id, () => levelMargin(rowsOf(S)))[id], avgPhotoD(F.photos)) : '…'
          ]
        ])
  ];
}
// One player's progress in a subject (S: the replayed one by default), replayed from their answers in it with today's
// rules and their saved copy's mastery exams; saved: what the copy says (↻ saved when it differs).
function progOf(u, full, S = replayS()) {
  const M = unitsOf(S);
  if (!ANS || !M || !u || !u.id) return null;
  // the state switched on and its model not in: no replay, nothing cached (an Elo one would stand in for the state's)
  if (typeof stateMissing === 'function' && stateMissing(S)) return null;
  if (S.replay && !full && !u.anon && Array.isArray(u.rp)) {
    const [pct, learned, spct] = u.rp;
    return {
      pct,
      learned,
      total: slateOf(DATA).length,
      saved: {pct: spct, learned: u.learned},
      stale: spct !== pct || u.learned !== learned
    };
  }
  const X = u.anon ? {P: {}} : savedFor(u.name, S);
  if (!X) return null;
  const key = S.id + '|' + u.id,
    m = PROGM.get(key);
  if (m && m.ans === ANS && m.S === X && m.M === M && m.mem === SMEM && m.learned === u.learned) return m.v;
  // Each player's rows of the subject (every row of theirs, an archived record's too).
  const BY = ofAns('by:' + S.id, () => {
    const o = Object.create(null);
    subjRows(ANS.all || ANS.rows || [], S.id).forEach(r => (o[r[0]] = o[r[0]] || []).push(r));
    return o;
  });
  const reset = !X.err && X.reset ? Date.parse(X.reset) : 0,
    // The replay's options, kept in the result (o): the Journey's level curve (admin-journey.js jLevelSlot) replays the
    // same answers with the same options, one answer at a time.
    o = {
      gen: M.rgen || M.gen, // the sheet's replay units (unitRpl), else the registry's
      ...statsFor(S),
      ...(typeof stateOptFor === 'function' ? stateOptFor(S, M) : {}), // the player state under rules that switch it on
      ...(M.vars ? {vars: M.vars} : {}), // the variant table, as the sheet's replay (Code.gs rplMake_)
      since: reset ? {[u.id]: reset} : {},
      starts: X.err ? {} : {[u.id]: X.start} // the first-launch answer (core.js startPriorAt)
    },
    rep = replayProgress(BY[u.id] || [], o)[u.id],
    // the slate as the app counts it (core.js slateOf; another subject's circles): Learned is over it, and the % too
    // for a subject with no global score (unitPct; the fish's over its tree, as players see it)
    L = M.slate,
    G = replayedOf(rep, X.err ? {} : X.P),
    v = {G, pct: unitPct(S, M, G), learned: learnedOf(G, L), total: L.length, err: X.err, o};
  if (!u.anon && !X.err) {
    // The sheet's Learned column is the replayed subject's (RAs); another's, from its copy.
    v.saved = {pct: unitPct(S, M, X.P), learned: S.replay ? u.learned : learnedOf(X.P, L)};
    v.stale = v.saved.pct !== v.pct || v.saved.learned !== v.learned;
  }
  PROGM.set(key, {ans: ANS, S: X, M, mem: SMEM, learned: u.learned, v});
  return v;
}
// The replayed value, and discreetly what the saved copy says when it differs (↻ saved …: the copy in the sheet is stale).
const staleTip =
  'Replayed from every answer in the log with the current rules. The copy saved in the sheet says otherwise: the player has not opened the app since.';
const withSaved = (v, sv) => (sv == null || sv === v ? v : `${v} <small class="adm-saved" title="${staleTip}">↻ saved ${sv}</small>`);
// A player's replayed Progress and Learned in one subject, in their bar on Players (progOf): the replayed subject's from
// the list (the sheet's rp); every other subject they answered in that the admin replays (unitsOf: the fish, as their app
// shows them, unitPct) from their saved copy, read when the row opens (one sheet call: never for the whole list).
const UPWAIT = new Set(); // the subjects whose units a bar is waiting for (read once, the list drawn again then)
function uprogHtml(u, S) {
  if (S.replay ? !u.pg : !sxOf(u, S).n) return '';
  if (!S.replay && !unitsOf(S) && !UPWAIT.has(S.id)) {
    UPWAIT.add(S.id);
    regLoad(S).then(() => cur === 'players/list' && render());
  }
  const pg = S.replay ? u.pg : unitsOf(S) && progOf(u, false, S);
  return `<span class="adm-uprog">${esc(S.name)}: ${
    !pg
      ? '…'
      : `Progress ${withSaved(pg.pct + '%', pg.saved && pg.saved.pct + '%')} · Learned ${withSaved(`${pg.learned}`, pg.saved && `${pg.saved.learned}`)}${pg.err ? ` <small title="Their saved copy could not be read (${esc(pg.err)}): no mastery exam counted; ↻ to try again">?</small>` : ''}`
  }</span>`;
}
// Players page: one page to sort the players by name or by score and act on them. The Users list (names, from the
// token-guarded sheet call) joined with the anonymous answer stats (?answers=1, ?stats=1) by each player's anonymous id
// (users_ id). One row per signed-in player, sortable by any column; a row opens their games, mix-ups, genera to review
// and Merge / Delete. Answers of devices that never signed in (and of deleted accounts) have no name: they are counted
// apart, below. Activity keeps the class-wide charts.
// The list of players, one page for every subject, whatever the subject on screen: the player's own columns (UCOLS),
// then a group of columns per subject (SCOLS). Elo, the quiz's right shares, Duels, Days, Learned and the units seen are on the
// player's Journey (its numbers at the top, per subject); Reports on the row's bar. Every column sorts: the sort value
// is a number (text for the name), null for "–" (no answer in the subject, not read yet), which goes last in both
// directions (admin-players-pure.js pcSort). The columns shown and their widths are Pierre's, kept on his device
// (ucPrefs).
const UCOLS = [
  ['name', 'Name', u => u.name.toLowerCase()],
  // Last activity (who used the app most recently, seen on a phone without scrolling sideways): the last answer in any
  // subject or, when later, the last visit (the pages-opened summaries, REE-237), to the minute, sorted by its exact time;
  // the default sort, most recent first.
  [
    'last',
    'Last',
    u => u.at || null,
    `Last activity: an answer in any subject, or a visit when later (now = less than ${RECENT.NOW} minutes ago)`
  ],
  // The devices they used: the distinct devices of their pages-opened summaries (the sheet's Pages tab, loadPages).
  ['dev', 'Devices', u => devsOf(u) || null, 'Devices they opened the app on (from the pages-opened summaries)'],
  ['groups', 'Groups', u => groupNames(u).length || null, 'The groups they are in']
];
// A subject's group: [key, title, sort value (u, S), tip (S), cell (u, S), shown for S]. sxOf(u, S): the player's answers
// in S ({n, ok, at, s: sessions, len: their median length in minutes}), from the answer log.
const SCOLS = [
  ['n', 'Answers', (u, S) => sxOf(u, S).n || null, S => `Answers in ${S.name}`, (u, S) => sxOf(u, S).n || '–', () => true],
  [
    'right',
    'Right',
    (u, S) => (x => (x.n ? x.ok / x.n : null))(sxOf(u, S)),
    S => `Right answers in ${S.name}, every game`,
    (u, S) => (x => (x.n ? pct(x.ok, x.n) : '–'))(sxOf(u, S)),
    () => true
  ],
  [
    'at',
    'Last',
    (u, S) => sxOf(u, S).at || null,
    S => `Last answer in ${S.name}`,
    (u, S) => (x => (x.n ? ago(x.at) : '–'))(sxOf(u, S)),
    () => true
  ],
  [
    'sess',
    'Sessions',
    (u, S) => sxOf(u, S).s || null,
    () => `Sessions (answers less than ${HEALTH.GAP} minutes apart) · their median length`,
    (u, S) => (x => (x.s ? `${x.s} <small>· ${x.len < 1 ? '<1' : x.len} min</small>` : '–'))(sxOf(u, S)),
    () => true
  ],
  // The replayed subject's progress (SUBJECTS replay; the sheet's Progress column).
  [
    'prog',
    'Progress',
    u => (u.pg ? u.pg.pct : null),
    () => 'Progress %, replayed from every answer in the log with the current rules (↻ saved: what the copy in the sheet still says)',
    u => (!u.pg ? '…' : withSaved(u.pg.pct + '%', u.pg.saved && u.pg.saved.pct + '%')),
    S => !!S.replay
  ],
  // Photo exposure (docs/reviews/2026-11-06-photo-exposure-study.md §5), per subject
  // (Code.gs exposure_: ex {subject id: [seen, of, hit, asked, units]}). Photos = Seen %; Spread = Spread %, the one to
  // act on: whether the draw used the room it had.
  [
    'photos',
    'Photos',
    (u, S) => (x => (x && x[1] ? x[0] / x[1] : null))(exOf(u, S)),
    () => 'Seen %: the game photos they have been shown, out of the game photos of the units they have met',
    (u, S) => EXPO_CELL.photos(u, S),
    () => true
  ],
  [
    'spread',
    'Spread',
    (u, S) => (x => (x && x[3] ? x[2] / x[3] : null))(exOf(u, S)),
    () =>
      'Spread %, in time order: of their questions on a unit that still had colonies they had never been shown, the share that showed one (100% = no colony repeated while an unseen one was left)',
    (u, S) => EXPO_CELL.spread(u, S),
    () => true
  ]
];
// The columns Pierre chose and the widths he dragged, kept on this device (admin-players-pure.js pcPrefs): {hide: [keys],
// w: {key: px}}. A key is the player's column name, or the subject's id and the column's, as renderUsers builds them.
let UCP = null,
  UCOPEN = false; // the chooser open
const ucPrefs = () => UCP || (UCP = pcPrefs(store.get('reefid-admin-ucols', {})));
const ucSave = P => {
  UCP = P;
  store.set('reefid-admin-ucols', P);
};
// The sort shown, {k, d}: the bindings read it to flip a direction (the first click on a column sorts up, the next down).
let UCSORT = {k: 'last', d: 'desc'};
// A column's width as the cells carry it: the width, and --cut for a name (.adm-cut) that follows it.
const ucWidthCss = px => `width:${px}px;min-width:${px}px;max-width:${px}px;--cut:${px}px`;
// Each player's answers and sessions per subject, from the whole log (rowsOf): {player id: {subject id: {n, ok, at, s,
// len}}}.
const sxOf = (u, S) => {
  const X = ofAns('sx', () => {
    const o = Object.create(null),
      at = (id, T) => {
        const P = (o[id] = o[id] || {});
        return (P[T.id] = P[T.id] || {n: 0, ok: 0, at: 0, s: 0, len: 0, L: []});
      };
    SUBJECTS.forEach(T => {
      rowsOf(T).forEach(r => {
        const x = at(r[0], T);
        x.n++;
        x.ok += r[4];
        if (r[1] > x.at) x.at = r[1];
      });
      sessionsOf(rowsOf(T)).forEach(z => at(z.id, T).L.push((z.L[z.L.length - 1][1] - z.L[0][1]) / 6e4));
    });
    Object.values(o).forEach(P =>
      Object.values(P).forEach(x => {
        const L = x.L.sort((a, b) => a - b);
        x.s = L.length;
        x.len = L.length ? Math.round(L[Math.floor(L.length / 2)]) : 0;
      })
    );
    return o;
  });
  return (u && u.id && X[u.id] && X[u.id][S.id]) || {n: 0, ok: 0, at: 0, s: 0, len: 0};
};
// The devices a player used: distinct device ids of their pages-opened summaries; null while those are not read.
let DEVS = {of: null, by: null};
const devsOf = u => {
  if (!PGS) return null;
  if (PGS.err || !u.id) return 0;
  if (DEVS.of !== PGS) {
    const o = Object.create(null);
    (PGS.rows || []).forEach(x => x.id && x.dev && (o[x.id] = o[x.id] || new Set()).add(x.dev));
    DEVS = {of: PGS, by: o};
  }
  return DEVS.by[u.id] ? DEVS.by[u.id].size : 0;
};
// lastuse: begin
// Page activity counts as activity, beside the answers (REE-237; Pierre, 2026-11-23 16:33 Manila: «Définitivement»): a
// player who only reads the Key never answers, and would look inactive on an answers-only list. The summaries of the
// sheet's Pages tab (loadPages, one or more rows a visit, as pagesRows gives them) already reach the admin; nothing
// here is sent anywhere and nothing changes for players. A summary with no page open and no second on screen is no
// activity. useOf(rows) reads one player's summaries: {last: the newest summary's time, visits, days, secs on screen,
// pages: [{p, n: times opened, s: seconds}] the most time first}, null when there is no activity. useBy(rows): that for
// each id. activeAt(ans, use, upd): when the player was last active and by what: their last answer (ans, ms, 0 when
// none; else the list's own time upd), or the last visit when it is later (by 'visit').
const useWords = p =>
  String(p)
    .split('.')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' › ');
function useOf(rows) {
  const V = new Set(),
    D = new Set(),
    P = Object.create(null);
  let last = 0,
    secs = 0;
  rows.forEach(x => {
    const L = Object.entries(x.r || {}).filter(([, c]) => c && (c[0] > 0 || c[1] > 0));
    if (!L.length) return;
    V.add(x.vi);
    D.add(new Date(x.t).toDateString());
    if (x.t > last) last = x.t;
    L.forEach(([k, [n, s]]) => {
      const o = (P[k] = P[k] || [0, 0]);
      o[0] += n;
      o[1] += s;
      secs += s;
    });
  });
  return V.size
    ? {
        last,
        visits: V.size,
        days: D.size,
        secs,
        pages: Object.entries(P)
          .map(([p, [n, s]]) => ({p, n, s}))
          .sort((a, b) => b.s - a.s || b.n - a.n || a.p.localeCompare(b.p))
      }
    : null;
}
function useBy(rows) {
  const G = Object.create(null),
    o = Object.create(null);
  rows.forEach(x => x.id && (G[x.id] = G[x.id] || []).push(x));
  Object.keys(G).forEach(id => {
    const s = useOf(G[id]);
    if (s) o[id] = s;
  });
  return o;
}
function activeAt(ans, use, upd) {
  const v = (use && use.last) || 0;
  return v > ans ? {at: v, by: 'visit'} : {at: ans || upd || 0, by: 'answer'};
}
// lastuse: end
// Each player's page activity, by id, from the pages read (empty while they are not read, or on an error); one pass a read.
let USEC = {of: null, by: null};
const useAll = () => {
  if (!PGS || PGS.err) return {};
  if (USEC.of !== PGS) USEC = {of: PGS, by: useBy(PGS.rows || [])};
  return USEC.by;
};
// A page's name as logged, in words: "Identify › Key", another subject's with its name after ("Identify › Key (Fish)").
const useLabel = k => {
  const [sj, pg] = pageSubj(k),
    S = subjectOf(sj);
  return useWords(pg) + (S.pv ? ` (${S.name})` : '');
};
// Seconds on screen in words: "45 s", "18 min", "1 h 05".
const useSecs = n =>
  n < 60
    ? `${n} s`
    : n < 3600
      ? `${Math.round(n / 60)} min`
      : `${Math.floor(n / 3600)} h ${String(Math.round((n % 3600) / 60)).padStart(2, '0')}`;
// The subject a player answered last in (their Journey opens there), else the first.
const lastSubj = u => SUBJECTS.reduce((b, S) => (sxOf(u, S).at > sxOf(u, b).at ? S : b), SUBJECTS[0]);
const journeyHref = u => '#' + lastSubj(u).hash + 'players/list/journey/' + encodeURIComponent(u.name);
// Each player's photo exposure per subject (ex), from the player list.
const exOf = (u, S = ASUBJ) => (u && u.ex && u.ex[S.id]) || null;
// A cell: the share, its counts in the title; – when the player has no answer on a unit with game photos.
const exCell = (k, n, tip) => (n ? `<span title="${esc(tip)}">${pct(k, n)}</span>` : '–');
// The two cells, beside their column definitions above, so the pair moves as one (S: the subject, the switch's by default).
const EXPO_CELL = {
  photos: (u, S = ASUBJ) =>
    (x => (x ? exCell(x[0], x[1], `${x[0]} of the ${x[1]} game photos of the ${x[4]} ${x[4] === 1 ? S.one : S.many} met`) : '–'))(
      exOf(u, S)
    ),
  spread: (u, S = ASUBJ) => (x => (x ? exCell(x[2], x[3], `${x[2]} of ${x[3]} questions showed a colony new to them`) : '–'))(exOf(u, S))
};
// The beta group (a subject in beta opens to a group the admin picks here, not by one site-wide switch): for each
// subject that opens to a group (core.js SUBJECTS open: 'group', subjGroup; none once it opens to all, even with its
// "beta" tag kept), whether each player is in its group (Code.gs groupSet_; the app opens the subject to them, app.js
// subjOpen): its Beta column in the subject's group, Add / Remove on the row's bar, Add all above the table. A delete
// cleans up everything of the account (Code.gs deleteAccount_). Archive (userArchive, Board -2) and the Archived fold
// (users_ archived).
// Out of the statistics (ROADMAP "Security follow-ups"): a player or a device not signed in the admin leaves out: their answers rate no photo and leave the Analyses report; their own progress stays. The ids come
// with the player list (USERS.excluded); one click each way (statsExclude), no confirmation (rule A2).
const isExcl = id => !!id && (USERS.excluded || []).includes(id);
const exclBtn = id =>
  `<button type="button" class="adm-fchip" data-ustat="${esc(id)}" data-on="${isExcl(id) ? 0 : 1}">${isExcl(id) ? 'Count again' : 'Leave out'}</button>`;
// Change the starting answer (users_ userStart; core.js startAdminSet): a player's starting answer per subject, in their
// bar, fixed through the normal sync, never by hand in the sheet: the answer in force, its history (date, answer, how
// it was given: admin-journey.js JSTART), and Change: the subject's answers (core.js SUBJECTS start words), then Change
// / Cancel in the bar (no browser dialog), then one line saying whether it was done.
// A subject with no answer saved shows nothing: there is nothing to change, the player is asked on their device.
function startBlock(u) {
  const X = savedOf(u.name);
  if (!X) return '<div class="adm-ustart note">Starting answer: loading…</div>';
  if (X.err) return `<div class="adm-ustart note">Starting answer: not read (${esc(X.err)}); ↻ to try again.</div>`;
  const how = via => (typeof JSTART === 'object' && JSTART[via]) || via || '?',
    rows = SUBJECTS.filter(S => S.start).map(S => {
      const rec = (X.by[S.id] || {}).start,
        said = (c, via) => (startText(S.id, c, via) || [c])[0];
      if (!rec || !startOpt(rec.c)) return '';
      const h = startEvents(rec).filter(x => x[3] !== 'ease'),
        hist = h.map(([c, , t, via]) => `${t ? esc(dateText(t, 'dm')) : '?'} · ${esc(said(c, via))} · ${esc(how(via))}`).join('<br>'),
        on = uStart && uStart.name === u.name && uStart.sid === S.id ? uStart : null,
        msg = uStartMsg && uStartMsg.name === u.name && uStartMsg.sid === S.id ? uStartMsg : null,
        d = `data-sname="${esc(u.name)}" data-sid="${esc(S.id)}"`,
        ctl = !on
          ? `<button type="button" class="adm-fchip plain" data-ustart ${d}>Change…</button>`
          : on.busy
            ? '<span class="note">Changing…</span>'
            : on.c
              ? `<span class="adm-ustart-ok">Change to “${esc(said(on.c))}”? <button type="button" class="adm-fchip plain" data-ustart-ok ${d}>Change</button> <button type="button" class="adm-fchip plain" data-ustart-no>Cancel</button></span>`
              : `<span class="adm-qseg adm-sseg" role="group" aria-label="New starting answer">${CHOICE.opts
                  .map(
                    ([c]) =>
                      `<button type="button" data-ustart-c="${esc(c)}" ${d} aria-pressed="${c === rec.c}"${c === rec.c ? ' disabled' : ''}>${esc(said(c))}</button>`
                  )
                  .join('')}</span> <button type="button" class="adm-fchip plain" data-ustart-no>Cancel</button>`;
      return `<div class="adm-ustart-s"><div><b>${esc(S.name)} starting answer:</b> ${esc(said(rec.c, rec.via))} ${ctl}${msg ? ` <span class="adm-ustart-msg${msg.ok ? '' : ' bad'}" role="status">${esc(msg.text)}</span>` : ''}</div><div class="adm-ustart-h">${hist}</div></div>`;
    });
  return rows.some(Boolean) ? `<div class="adm-ustart">${rows.join('')}</div>` : '';
}
// Player groups (a player in any number of groups; "Staff" is not a role): one model for the beta groups, the cohorts and
// the staff (Code.gs groupDo_). A player's bar shows their groups as chips, Remove takes them out, "+ Add to a group" puts them
// in one; Players › Groups lists every group with its settings (Board, Beta) and members, makes, renames and deletes an
// empty one. A group may carry rights (below); the admin list stays apart, read-only.
// The one Groups write on its way (rule W27: one at a time on the whole page, of any kind: a group made, renamed, set or
// deleted, a right given or taken away, a player in or out), kept outside the page and the players list: {gid: its
// group, rights: the list sent when it changes the rights, else absent}, or null. From the request until the players are
// read again with the answer applied, every Groups control stays off (gLock), however often the page is drawn again
// meanwhile, and the group shows (gdefs) the rights list sent. gStart takes the slot, gReread gives it back.
let rPend = null;
const gdefs = () => {
  const L = (USERS && USERS.groupDefs) || [];
  return rPend && rPend.rights ? L.map(d => (d.id === rPend.gid ? {...d, rights: rPend.rights} : d)) : L;
};
const gStart = (gid, rights) => (rPend ? false : ((rPend = {gid, rights}), gLock(), true));
const gDone = () => ((rPend = null), render());
// The players read again with its answer applied (a read dropped by a newer one returns the same list: read again), then
// the slot is given back, so no change is sent from a list the sheet no longer has.
function gReread() {
  const was = USERS;
  return loadUsers(true).then(() => (USERS && USERS !== was ? gDone() : gReread()), gDone);
}
// A group's card greyed, its controls off.
const gBusy = id => {
  const c = [...$v.querySelectorAll('.adm-gcard')].find(x => x.dataset.g === id);
  if (c) {
    c.setAttribute('aria-busy', 'true');
    c.querySelectorAll('button, select').forEach(x => (x.disabled = true));
  }
};
const gdefOf = id => gdefs().find(d => d.id === id);
// While a Groups write is on its way: the group it is about greyed, and every Groups control off (the page's buttons and
// selects, a player's bar: a group in or out).
function gLock() {
  if (!rPend) return;
  gBusy(rPend.gid);
  $v.querySelectorAll('.adm-groups button, .adm-groups select, [data-gnew], [data-ugout], [data-ugadd]').forEach(x => (x.disabled = true));
}
// A player's groups by name (the Groups column).
const groupNames = u =>
  (u.gids || [])
    .map(gdefOf)
    .filter(Boolean)
    .map(d => d.n);
// Groups that carry rights (a group's rights, each player's roff, the merge plan, the admin list and the server answer of a
// rights change; Code.gs groupDo_, rightsWrite_, mergePlan_, roles_). A rights group shows its rights as chips in words, a
// key beside its name, and comes first; it takes one player at a time, after one confirm naming its rights (no Add all, no
// Remove all); a member whose code changed since they were added holds none of its rights ("rights off"). Decision:
// docs/decisions/2026-11-19-groups-carry-rights.md.
// Each right a group may carry (Code.gs RIGHTS, in its order) in words; every one at the instance's scope.
const RIGHT_WORDS = {
  players: 'Manage players',
  settings: 'Settings',
  grant: 'Give rights',
  content: 'Content',
  live: 'Host live games',
  cohorts: 'Cohorts'
};
const RIGHT_AT = 'instance:imr';
// A "right@scope" entry in words; an entry the page has no word for shows as it is.
const rightWord = e => {
  const [r, at] = String(e).split('@');
  return Object.prototype.hasOwnProperty.call(RIGHT_WORDS, r) ? RIGHT_WORDS[r] + (at && at !== RIGHT_AT ? ` (${at})` : '') : String(e);
};
const grights = d => (d && Array.isArray(d.rights) ? d.rights : []);
const isRightsG = d => grights(d).length > 0;
const rightsOff = (u, gid) => (u.roff || []).includes(gid);
const KEY_SVG =
  '<svg class="adm-gkey" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Carries rights"><title>Carries rights</title><circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3 21 2M16 7l3 3M18.5 4.5l2 2"/></svg>';
// Adding a player to a group that carries rights asks first, naming its rights, as it is about access: true to go on.
// Never while a Groups write is on its way (rPend): a group's rights may be changing.
const giveOk = (name, d) => !rPend && (!isRightsG(d) || confirm(`Give ${name}: ${grights(d).map(rightWord).join(', ')}?`));
// The last change to a group's rights or to a rights group's members that the sheet answered with an error: its words,
// and for server (saved in part, its Audit row not written) the same request to send again, which finishes it.
// {text, body, ok: the message once done, name: the player when the request is about one}.
let gNote = null;
const gNoteHtml = () =>
  gNote
    ? `<p class="warn adm-gnote" role="status">${esc(gNote.text)}${gNote.body ? ' <button type="button" class="adm-fchip" data-gretry>Try again</button>' : ''} <button type="button" class="adm-fchip plain" data-gnote-no aria-label="Dismiss">×</button></p>`
    : '';
// A rights request's error in words (Code.gs: token, members, input, server, scope, separate, last with the seat it
// would empty, and the others as they are). server: from the sheet version that writes a change and its Audit rows in
// one write (rightsWrite_), nothing was saved; an older script saved the change and Try again finishes it, the same
// request either way.
const SEAT_WORDS = {
  admin: 'no admin (the admin list keeps at least one)',
  manager: 'no manager (Manage players, Settings and Give rights): first add someone else to a group that holds all three'
};
const rightsErr = (e, seat) =>
  e === 'server'
    ? 'Not done, or saved in part: its Audit record failed. Try again.'
    : e === 'token'
      ? 'Not done: it needs the Give rights right.'
      : e === 'members'
        ? 'Not done: this group has members. Make a new group, give it its rights, then add players one by one.'
        : e === 'input'
          ? 'Not done: the sheet refused the request (one player at a time, known rights only).'
          : e === 'scope'
            ? 'Not done: a group holds its rights at the whole instance, or each of them at the same subjects.'
            : e === 'separate'
              ? 'Not done: Give rights is given on its own, with no other change.'
              : e === 'last'
                ? `Not done: it would leave ${ORG.short} with ${String(seat || '')
                    .split(',')
                    .map(x => SEAT_WORDS[x] || x)
                    .join(', and ')}.`
                : `Not done (${e || 'offline'}).`;
// Give rights given to a group asks the sheet's confirmation first (Code.gs groupDo_ 'confirm', bound to the state the
// admin saw): the admin is told how many members would hold it, and says yes or no.
const grantOk = (j, name) =>
  confirm(
    `Give rights to ${name ? `"${name}"` : 'this group'}? Its ${j.members} member${j.members === 1 ? '' : 's'} could then give or take any right in ${ORG.short}, Give rights included.`
  );
// Sends a rights request (a group's rights, or one player in or out of a rights group), the only Groups write on its way
// (rule W27): another is not sent. Whatever the answer, the players are read again, and the next change waits until that
// read is in (gReread).
function rightsPost(body, ok, name) {
  const gid = body.groupEdit || body.group;
  if (!gStart(gid, body.rights || grights(gdefOf(gid)))) return Promise.resolve();
  toast('Saving…');
  gNote = null;
  const after = gReread;
  return userPost(body)
    .then(j => {
      if (j && j.ok) return (toast(ok), after());
      const e = (j && j.error) || 'offline';
      // Asked to confirm (the grant right given): yes sends it again with the sheet's confirmation, once.
      if (e === 'confirm' && j.confirm && !body.confirm) {
        if (!grantOk(j, (gdefOf(gid) || {}).n)) return (toast('Not given.'), after());
        rPend = null; // the slot handed to the request sent again
        return rightsPost({...body, confirm: j.confirm}, ok, name);
      }
      gNote = {text: rightsErr(e, j && j.seat), body: e === 'server' ? body : null, ok, name};
      toast(gNote.text);
      return after();
    })
    .catch(() => ((gNote = {text: rightsErr('offline'), body: null, ok, name}), toast(gNote.text), after()));
}
// The note's controls (Try again sends the same request again; × hides the note), on the Groups page and a player's bar.
function bindGNote() {
  const r = $v.querySelector('[data-gretry]');
  if (r && gNote && gNote.body)
    r.onclick = () => {
      const {body, ok, name} = gNote;
      r.disabled = true;
      rightsPost(body, ok, name);
    };
  const x = $v.querySelector('[data-gnote-no]');
  if (x) x.onclick = () => ((gNote = null), render());
}
// A player's groups in their bar: a chip each (Remove takes them out) and the groups they are not in yet. A rights group's chip
// carries the key ("rights off" when the code changed), and a line sums up the rights the player holds.
function ugChips(u) {
  const mine = (u.gids || []).map(gdefOf).filter(Boolean),
    rest = gdefs().filter(d => !(u.gids || []).includes(d.id)),
    held = new Set(mine.filter(d => !rightsOff(u, d.id)).flatMap(grights)),
    rank = e => (Object.keys(RIGHT_WORDS).indexOf(e.split('@')[0]) + 1 || 99) * 2 + (e.endsWith('@' + RIGHT_AT) ? 0 : 1),
    words = [...held].sort((a, b) => rank(a) - rank(b)).map(e => rightWord(e).toLowerCase());
  return `<span class="adm-ugchips">${mine
    .map(
      d =>
        `<span class="adm-gchip${isRightsG(d) ? ' adm-grights' : ''}">${isRightsG(d) ? KEY_SVG : ''}${esc(d.n)}${
          isRightsG(d) && rightsOff(u, d.id) ? ' <span class="adm-goff">rights off: the code changed</span>' : ''
        }<button type="button" class="adm-gx" data-ugout="${esc(u.name)}" data-gid="${esc(d.id)}" aria-label="Remove from ${esc(d.n)}"${rPend ? ' disabled' : ''}>Remove</button></span>`
    )
    .join(
      ''
    )}${rest.length ? `<select class="adm-gadd" data-ugadd="${esc(u.name)}" aria-label="Add to a group"${rPend ? ' disabled' : ''}><option value="">+ Add to a group</option>${rest.map(d => `<option value="${esc(d.id)}">${esc(d.n)}</option>`).join('')}</select>` : ''}${
    words.length ? `<span class="adm-urights">Rights: ${esc(words.join('; '))}</span>` : ''
  }${gNote && gNote.name === u.name ? gNoteHtml() : ''}</span>`;
}
// Players in (on) or out of a group (Code.gs userGroup), one name or a list; the page follows at once. A group that
// carries rights takes one name, sent as a rights request (rightsPost).
function memberSet(names, gid, on) {
  const L = Array.isArray(names) ? names : [names],
    d = gdefOf(gid) || {n: gid};
  if (rPend) return render(); // a Groups write is on its way: one at a time
  if (isRightsG(d) && !Array.isArray(names))
    return rightsPost({userGroup: names, group: gid, on}, `"${names}" ${on ? 'added to' : 'removed from'} ${d.n}.`, names);
  gStart(gid);
  toast('Saving…'); // the sheet can take a minute or two (its script lock)
  return userPost({userGroup: names, group: gid, on})
    .then(j => {
      if (!j || !j.ok) return (toast(`Not done (${(j && j.error) || 'offline'}).`), gDone());
      toast(
        Array.isArray(names)
          ? `${j.n} player${j.n === 1 ? '' : 's'} ${on ? 'added to' : 'removed from'} ${d.n}.`
          : `"${L[0]}" ${on ? 'added to' : 'removed from'} ${d.n}.`
      );
      return gReread();
    })
    .catch(() => (toast('Not done (offline).'), gReread()));
}
// Players › Groups: every group, the newest first, with its settings and members. New group asks
// a name; Rename too; Board one click each way; Beta a list of the subjects that open to a group; Add all and
// Remove all ask first (bulk, rule A2); Delete only an empty group, one click (nothing to lose).
function renderGroups() {
  status();
  const head = `<div class="adm-shead"><button type="button" class="adm-fchip plain" data-uload title="Reload">↻</button>${
    USERS && !USERS.err ? ' <button type="button" class="adm-fchip" data-gnew>New group</button>' : ''
  }</div>`;
  if (!USERS) {
    $v.innerHTML = head + '<p class="note">Loading…</p>';
    loadUsers().then(() => cur === 'players/groups' && render());
    return bindGroups();
  }
  if (USERS.err) {
    $v.innerHTML = head + `<p class="warn">${USERS.err}</p>`;
    return bindGroups();
  }
  const U = USERS.users,
    betas = SUBJECTS.filter(S => subjGroup(S)),
    seg = (id, k, on, t) =>
      `<span class="adm-qseg adm-lvseg" role="group" aria-label="${t}">${[
        [0, 'Off'],
        [1, 'On']
      ]
        .map(
          ([v, w]) =>
            `<button type="button" data-gset="${esc(id)}" data-k="${k}" data-val="${v}" aria-pressed="${!!on === !!v}">${w}</button>`
        )
        .join('')}</span>`;
  // A group's Rights row: a chip per right (Remove takes it away) and "+ Add a right"; a group with
  // members and no rights takes none (Code.gs 'members': their memberships hold no code hash).
  const rightsRow = (d, M) => {
    const R = grights(d),
      rest = Object.keys(RIGHT_WORDS)
        .map(r => r + '@' + RIGHT_AT)
        .filter(e => !R.includes(e));
    return `<div class="adm-gset adm-grow"><span class="adm-glabel">Rights</span>${R.map(
      e =>
        `<span class="adm-gchip">${esc(rightWord(e))}<button type="button" class="adm-gx" data-grx="${esc(d.id)}" data-e="${esc(e)}" aria-label="Remove ${esc(rightWord(e))} from ${esc(d.n)}">Remove</button></span>`
    ).join('')}${
      !R.length && M.length
        ? '<span class="adm-gnone">None. To give rights, make a new group, then add players one by one.</span>'
        : rest.length
          ? `<select class="adm-gadd" data-gradd="${esc(d.id)}" aria-label="Add a right to ${esc(d.n)}"><option value="">+ Add a right</option>${rest.map(e => `<option value="${esc(e)}">${esc(rightWord(e))}</option>`).join('')}</select>`
          : ''
    }</div>`;
  };
  const card = d => {
    const M = U.filter(u => (u.gids || []).includes(d.id)).sort((a, b) => a.name.localeCompare(b.name)),
      out = U.length - M.length,
      rg = isRightsG(d),
      B = [...betas.filter(S => S.id !== d.beta), ...(d.beta ? [subjectOf(d.beta) || {id: d.beta, name: d.beta}] : [])];
    return `<section class="adm-scard adm-gcard${rg ? ' adm-grights' : ''}" data-g="${esc(d.id)}"><div class="adm-ghead"><b class="adm-gname">${rg ? KEY_SVG : ''}${esc(d.n)}</b><button type="button" class="adm-fchip plain" data-gren="${esc(d.id)}">Rename</button><span class="adm-gcount" title="Players in it"><b>${M.length}</b> of ${U.length}</span>${
      M.length ? '' : `<button type="button" class="adm-danger" data-gdrop="${esc(d.id)}">Delete</button>`
    }</div>
      <div class="adm-gset"><span title="Its own leaderboard">Board ${seg(d.id, 'board', d.board, 'Board')}</span>${
        B.length || d.beta
          ? `<label title="The subject in beta it opens">Beta <select data-gbeta="${esc(d.id)}"><option value="">None</option>${B.map(S => `<option value="${esc(S.id)}"${S.id === d.beta ? ' selected' : ''}>${esc(S.name)}</option>`).join('')}</select></label>`
          : ''
      }</div>${rightsRow(d, M)}
      <div class="adm-gmem">${M.map(
        u =>
          `<span class="adm-gchip">${pname(u.name, u.board === -1)}${
            rg && rightsOff(u, d.id) ? ' <span class="adm-goff">rights off: the code changed</span>' : ''
          }<button type="button" class="adm-gx" data-ugout="${esc(u.name)}" data-gid="${esc(d.id)}" aria-label="Remove ${esc(u.name)} from ${esc(d.n)}">Remove</button></span>`
      ).join('')}${
        out
          ? `<select class="adm-gadd" data-gjoin="${esc(d.id)}" aria-label="Add a player"><option value="">+ Add a player</option>${U.filter(
              u => !(u.gids || []).includes(d.id)
            )
              .sort((a, b) => a.name.localeCompare(b.name))
              .map(u => `<option>${esc(u.name)}</option>`)
              .join('')}</select>`
          : ''
      }</div>
      <div class="adm-ugroup">${!rg && out ? `<button type="button" class="adm-fchip" data-gall="${esc(d.id)}">Add all ${out}</button>` : ''}${
        !rg && M.length ? `<button type="button" class="adm-fchip" data-gnone="${esc(d.id)}">Remove all ${M.length}</button>` : ''
      }</div></section>`;
  };
  // The groups that carry rights first, then the others; the newest first within each.
  const D = gdefs()
    .map((d, i) => [d, i])
    .sort((a, b) => isRightsG(b[0]) - isRightsG(a[0]) || (b[0].at || 0) - (a[0].at || 0) || b[1] - a[1])
    .map(x => x[0]);
  $v.innerHTML =
    head +
    gNoteHtml() +
    (D.length ? `<div class="adm-groups">${D.map(card).join('')}</div>` : '<p class="note">No group yet.</p>') +
    adminsLine();
  gLock();
  bindGroups();
}
// The admin list (Code.gs roles_ {roles: 1}), outside the groups and read-only here (never edited from this page): read once per players
// load, kept on USERS so a reload reads it again.
function adminsLine() {
  const U = USERS;
  if (!U.admins) {
    U.admins = {wait: 1};
    userPost({roles: 1})
      .then(
        j =>
          (U.admins =
            j && j.ok && Array.isArray(j.grants)
              ? // the admin list only (role 'admin' at 'platform'), whatever else the answer may list
                {names: [...new Set(j.grants.filter(g => g.role === 'admin' && g.scope === 'platform').map(g => g.name))]}
              : {err: (j && j.error) || 'offline'})
      )
      .catch(() => (U.admins = {err: 'offline'}))
      .then(() => USERS === U && cur === 'players/groups' && render());
  }
  const A = U.admins;
  return `<p class="note adm-gadmins">Admins (outside the groups): ${
    A.wait ? 'reading…' : A.err ? `not read (${esc(A.err)})` : A.names.length ? A.names.map(n => esc(n)).join(', ') : 'none'
  }</p>`;
}
function bindGroups() {
  const rl = $v.querySelector('[data-uload]');
  if (rl)
    rl.onclick = () => {
      sheetAgain('users');
      render();
    };
  // A change to a group itself (Code.gs groupMake, groupEdit, groupDrop): the list read again, as the sheet now has it.
  // The sheet can take a minute or two (its script lock, then the players read again): "Saving…" at once, and the
  // group's card (id) greyed and its controls off until the answer.
  const gpost = (body, msg, id) => {
    if (!gStart(id)) return render(); // one Groups write at a time
    toast('Saving…');
    return userPost(body)
      .then(j => {
        if (!j || !j.ok)
          return (
            toast(
              j && j.error === 'exists'
                ? 'Another group has that name.'
                : j && j.error === 'name'
                  ? 'A name of 1 to 40 characters.'
                  : `Not done (${(j && j.error) || 'offline'}).`
            ),
            gDone()
          );
        toast(msg(j));
        return gReread();
      })
      .catch(() => (toast('Not done (offline).'), gReread()));
  };
  const ask = (q, was = '') => (prompt(q, was) || '').replace(/\s+/g, ' ').trim();
  const nw = $v.querySelector('[data-gnew]');
  if (nw)
    nw.onclick = () => {
      const n = ask('New group: its name, as players will see it above its leaderboard');
      if (n) gpost({groupMake: {n, board: 1}}, j => `${j.group.n} made.`);
    };
  $v.querySelectorAll('[data-gren]').forEach(
    b =>
      (b.onclick = () => {
        const d = gdefOf(b.dataset.gren),
          n = d && ask('Rename the group', d.n);
        if (n && n !== d.n) gpost({groupEdit: d.id, n}, () => `${d.n} renamed ${n}.`, d.id);
      })
  );
  $v.querySelectorAll('[data-gset]').forEach(
    b =>
      (b.onclick = () => {
        if (b.getAttribute('aria-pressed') === 'true') return;
        const d = gdefOf(b.dataset.gset),
          k = b.dataset.k,
          on = b.dataset.val === '1';
        // the choice shown pressed at once; the card's controls stay off until the sheet answers (gpost)
        b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        gpost({groupEdit: d.id, [k]: on}, () => `${d.n}: leaderboard ${on ? 'on' : 'off'}.`, d.id);
      })
  );
  $v.querySelectorAll('[data-gbeta]').forEach(
    sel =>
      (sel.onchange = () => {
        const d = gdefOf(sel.dataset.gbeta);
        gpost(
          {groupEdit: d.id, beta: sel.value},
          () => `${d.n}: ${sel.value ? `opens ${subjectOf(sel.value).name}` : 'opens no subject'}.`,
          d.id
        );
      })
  );
  $v.querySelectorAll('[data-gdrop]').forEach(
    b =>
      (b.onclick = () => {
        const d = gdefOf(b.dataset.gdrop);
        gpost({groupDrop: d.id}, () => `${d.n} deleted.`, d.id);
      })
  );
  $v.querySelectorAll('[data-ugout]').forEach(
    b =>
      (b.onclick = () => {
        b.disabled = true;
        memberSet(b.dataset.ugout, b.dataset.gid, false);
      })
  );
  $v.querySelectorAll('[data-gjoin]').forEach(
    sel =>
      (sel.onchange = () => {
        if (!sel.value) return;
        if (!giveOk(sel.value, gdefOf(sel.dataset.gjoin))) return void (sel.value = '');
        memberSet(sel.value, sel.dataset.gjoin, true);
      })
  );
  // A group's rights: the whole list sent, built from the one the page read (Code.gs groupEdit rights),
  // the card greyed until the sheet answers, then everything read again (rightsPost).
  // One Groups write at a time on the whole page (rule W27): while one is on its way (rPend) no other is sent, so none
  // goes out built from a list that lacks it.
  const rightsSet = (d, R, msg) => {
    if (rPend) return;
    rightsPost({groupEdit: d.id, rights: R}, msg);
  };
  $v.querySelectorAll('[data-gradd]').forEach(
    sel =>
      (sel.onchange = () => {
        const d = gdefOf(sel.dataset.gradd),
          e = sel.value;
        if (d && e) rightsSet(d, [...grights(d), e], `${d.n}: ${rightWord(e)} given.`);
      })
  );
  $v.querySelectorAll('[data-grx]').forEach(
    b =>
      (b.onclick = () => {
        const d = gdefOf(b.dataset.grx),
          e = b.dataset.e;
        if (d)
          rightsSet(
            d,
            grights(d).filter(x => x !== e),
            `${d.n}: ${rightWord(e)} taken away.`
          );
      })
  );
  bindGNote();
  // Add all and Remove all: bulk, so they ask first (rule A2).
  const bulk = (attr, on) =>
    $v.querySelectorAll(`[${attr}]`).forEach(
      b =>
        (b.onclick = () => {
          const d = gdefOf(b.getAttribute(attr)),
            L = USERS.users.filter(u => (u.gids || []).includes(d.id) !== on).map(u => u.name);
          if (L.length && confirm(`${on ? 'Add' : 'Remove'} all ${L.length} players ${on ? 'to' : 'from'} ${d.n}?`)) memberSet(L, d.id, on);
        })
    );
  bulk('data-gall', true);
  bulk('data-gnone', false);
}
// Accounts whose names look alike (core.js nameAlikePairs: a Cyrillic a, U+0430, for a Latin a, a decomposed accent, a zero-width
// space), players and archives, made before the sheet refused them (REE-35): a warning line above the players, '' when
// none. Nothing is renamed or merged: Merge, Archive or Delete stay the admin's choice.
// Each name as written, every character outside Latin's letters shown as its code point (‹U+0410›), so the two differ on
// screen.
const alikeLine = Us => {
  const G = nameAlikePairs([...((Us && Us.users) || []), ...((Us && Us.archived) || [])].map(u => u.name)),
    shown = n =>
      Array.from(n, c =>
        /[\u{20}-\u{7E}\u{A1}-\u{AC}\u{AE}-\u{24F}]/u.test(c) ? c : `‹U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}›`
      ).join('');
  return G.length
    ? `<p class="warn adm-ualike">Names that look alike: ${G.map(g => g.map(n => `<b>${esc(shown(n))}</b>`).join(' and ')).join('; ')}</p>`
    : '';
};
function renderUsers() {
  status();
  const shead = more =>
      `<div class="adm-shead"><button type="button" class="adm-fchip plain" data-uload title="Reload">↻</button>${more}</div>`,
    head = shead('');
  // The pages opened (the Devices column) come after the table, drawn again once in (read again once stale).
  pagesFresh('players/list');
  if (!USERS || !ANS) {
    $v.innerHTML = head + '<p class="note">Loading…</p>';
    Promise.all([loadUsers(), ANS ? null : loadStats()]).then(() => {
      if (cur === 'players/list') render();
    });
    return;
  }
  if (USERS.err) {
    $v.innerHTML =
      head +
      `<p class="warn">${USERS.err}${/v11/.test(USERS.err) ? ` · <a href="https://raw.githubusercontent.com/${REPO}/main/tools/sync/Code.gs" target="_blank" rel="noopener">Code.gs</a>` : ''}</p>`;
    bindUsers();
    return;
  }
  // The columns: the player's, then each subject's group (its key prefixed by the subject's id), each shown when it applies
  // (a Beta column only for a subject that opens to a group).
  // The columns Pierre chose to see (ucPrefs; the name always) and the width he gave each: every column is built, then those
  // shown are kept (pcShown). g: the group a column belongs to, '' for the player's own, else its subject's id (gt: its name).
  const GRP = SUBJECTS.map(S => [
      S,
      SCOLS.filter(c => c[5](S)).map(([k, t, f, tip, cl]) => ({
        k: S.id + ':' + k,
        g: S.id,
        gt: S.name,
        t,
        f: u => f(u, S),
        tip: tip(S),
        cl: u => cl(u, S)
      }))
    ]).filter(([, L]) => L.length),
    ALL = [...UCOLS.map(([k, t, f, tip]) => ({k, g: '', gt: 'Player', t, f, tip, cl: u => cell(k, u)})), ...GRP.flatMap(([, L]) => L)],
    PF = ucPrefs(),
    COLS = pcShown(ALL, PF),
    // A column hidden after it was chosen to sort by sorts as the default (Last) does, though no title shows it.
    col = COLS.find(c => c.k === SF.us) || ALL.find(c => c.k === 'last'),
    sk = col.k,
    sd = SF.us === sk && SF.ud ? SF.ud : 'desc';
  UCSORT = {k: sk, d: sd};
  const wCss = c => (PF.w[c.k] ? ucWidthCss(PF.w[c.k]) : ''),
    // the column after one of another group opens its group (a rule at its left); the player's own columns have none
    g0 = (c, i) => !!c.g && (!i || COLS[i - 1].g !== c.g);
  // Each player's last answer in the log loaded (ms), any subject, fresher than the player list's (kept 2 minutes,
  // loadUsers).
  const LAST = ofAns('last', () => {
    const o = Object.create(null);
    (ANS.all || ANS.rows || []).forEach(r => r[1] > (o[r[0]] || 0) && (o[r[0]] = r[1]));
    return o;
  });
  // Their page activity (the Pages tab): a visit later than the last answer is their last activity (REE-237), marked.
  const USE = useAll();
  const U = pcSort(
    USERS.users.map(u => ({
      ...u,
      ...activeAt(Math.max((u.id && LAST[u.id]) || 0, u.last || 0), u.id && USE[u.id], u.updated),
      use: (u.id && USE[u.id]) || null,
      pg: progOf(u)
    })),
    col.f,
    sd,
    (a, b) => b.at - a.at
  );
  const date = t => (t ? dateText(t, 'dm') : '–');
  const opts = n =>
    U.filter(u => u.name !== n)
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(u => `<option>${esc(u.name)}</option>`)
      .join('');
  // What they used outside the answers, from their page summaries: the visits, the time on screen, the pages with most time.
  const useHtml = x =>
    x
      ? `<span class="adm-useen" title="From the pages-opened summaries">App: ${x.visits} visit${x.visits === 1 ? '' : 's'} · ${useSecs(x.secs)} on screen · ${x.pages
          .slice(0, 3)
          .map(o => `${esc(useLabel(o.p))} <small>${useSecs(o.s)}</small>`)
          .join(', ')}</span>`
      : '';
  // A player's games, mix-ups, genera to review and days played are on their Journey page (one place for a player's
  // path); the row only opens it and the account tools.
  // One compact bar under the row: Journey first, the account's state with its toggle, then the account tools, Delete last on the right.
  const detail = u => `<tr class="adm-udet"><td colspan="${COLS.length + 1}"><div class="adm-ubar">
      <a class="next" href="${esc(journeyHref(u))}" data-own>Journey →</a>
      ${SUBJECTS.map(S => uprogHtml(u, S)).join('')}
      ${useHtml(u.use)}
      <span>${u.board === -1 ? 'Hidden from the leaderboard' : u.board === 0 ? 'Off the leaderboard (their choice)' : 'On the leaderboard'} <button type="button" class="adm-fchip" data-uboard="${esc(u.name)}" data-hide="${u.board === -1 ? 0 : 1}">${u.board === -1 ? 'Show' : 'Hide'}</button></span>
      ${u.id ? `<span>${isExcl(u.id) ? 'Out of the statistics' : 'In the statistics'} ${exclBtn(u.id)}</span>` : ''}
      ${u.reports ? `<span>${u.reports} report${u.reports === 1 ? '' : 's'}</span>` : ''}
      ${ugChips(u)}
      <label>Merge into <select data-umerge="${esc(u.name)}"><option value="">…</option>${opts(u.name)}</select></label>
      <button type="button" class="adm-fchip" data-uarch="${esc(u.name)}">Archive…</button>
      ${
        uDel === u.name
          ? `<span class="adm-udel">Delete "${esc(u.name)}": <button type="button" class="adm-danger" data-udel-all="${esc(u.name)}">Delete everything</button> <button type="button" class="adm-danger" data-udel-keep="${esc(u.name)}">Delete, keep answers anonymously</button> <button type="button" class="adm-fchip" data-udel-no>Cancel</button></span>`
          : `<button type="button" class="adm-danger" data-udel="${esc(u.name)}">Delete…</button>`
      }${startBlock(u)}</div></td></tr>`;
  // Answers without a name: devices that never signed in (~anon), by anonymous id, every subject's. The answers a deleted
  // account left (anonymous 2) are never a player: they only rate the photos.
  const named = new Set(U.map(u => u.id).filter(Boolean)),
    A = {};
  // A script of version 13 or later gives ids; an older one doesn't, and every answer would look anonymous. With ids an
  // empty list is fine.
  if ((USERS.v || 0) >= 13)
    (ANS.all || ANS.rows || []).forEach(r => {
      if (named.has(r[0]) || goneRow(r)) return;
      const a = (A[r[0]] = A[r[0]] || {n: 0, by: {}, last: 0, first: Infinity});
      a.n++;
      a.by[rowSubject(r)] = (a.by[rowSubject(r)] || 0) + 1;
      if (r[1] > a.last) a.last = r[1];
      if (r[1] < a.first) a.first = r[1];
    });
  const anon = Object.entries(A).sort((a, b) => b[1].last - a[1].last);
  const act = U.filter(u => u.at && Date.now() - u.at < 7 * 864e5).length;
  function cell(k, u) {
    return k === 'name'
      ? `${pname(u.name, u.board === -1)}${isMe(u.id) ? ' <small>you</small>' : ''}${isExcl(u.id) ? ' <small class="adm-uex" title="Out of the statistics">out</small>' : ''}`
      : k === 'dev'
        ? (d => (d == null ? '…' : d || '–'))(devsOf(u))
        : k === 'groups'
          ? esc(groupNames(u).join(', ')) || '–'
          : lastCell(u);
  }
  // Last: the time of their last activity; a visit (they opened the app, no answer since) is no "playing now" pill.
  const lastCell = u =>
    u.by === 'visit'
      ? `<span class="adm-ago" data-t="${u.at}" title="${esc(dateText(u.at, 'dmhm'))}">${agoText(u.at)}</span> <small class="adm-seen" title="Opened the app, no answer since">visit</small>`
      : ago(u.at);
  // The column chooser (REE-484), opened from the table's header: one row per group (the player's own columns, then each
  // subject's), the group's chip showing or hiding all its columns, then a chip per column (the name always shows).
  const chip = (attr, v, on, t) => `<button type="button" class="adm-fchip" ${attr}="${esc(v)}" aria-pressed="${on}">${t}</button>`,
    chooser = !UCOPEN
      ? ''
      : `<div class="adm-ucols">${[
          ...[['', 'Player', ALL.filter(c => !c.g && c.k !== 'name')], ...GRP.map(([S, L]) => [S.id, S.name, L])].map(
            ([g, gt, L]) =>
              `<div class="adm-ucrow"><button type="button" class="adm-fchip plain" data-ugrp="${esc(g)}" data-on="${L.every(c => !PF.hide.includes(c.k)) ? 1 : 0}">${esc(gt)}</button>${L.map(c => chip('data-ucol', c.k, !PF.hide.includes(c.k), c.t)).join('')}</div>`
          ),
          PF.hide.length || Object.keys(PF.w).length
            ? `<div class="adm-ucrow"><button type="button" class="adm-fchip plain" data-ureset>Reset</button></div>`
            : ''
        ].join('')}</div>`;
  // The table's horizontal scroll, kept across the draw that follows a replay or a column choice.
  const sx0 = ((x = $v.querySelector('.adm-ucard > .adm-tscroll')) => (x ? x.scrollLeft : 0))();
  $v.innerHTML =
    shead(`<button type="button" class="adm-fchip plain" data-ucols aria-pressed="${UCOPEN}">Columns</button>`) +
    chooser +
    kpis([
      ['Players', U.length],
      ['Active 7 d', act],
      // Each subject's answers by the players listed.
      ...SUBJECTS.map(S => [`${S.name} answers`, U.reduce((t, u) => t + sxOf(u, S).n, 0)]),
      ['Not signed in', anon.length]
    ]) +
    (U.some(u => !u.id) ? `<p class="note">Level shows once the sheet script v13 is live (it adds each player's anonymous id).</p>` : '') +
    alikeLine(USERS) +
    (!U.length
      ? '<p class="note">Nobody has signed in yet.</p>'
      : `
    <section class="adm-scard adm-ucard"><div class="adm-tscroll"><table class="adm-tbl adm-utbl"><thead><tr class="adm-ugrp">${pcSpans(
      COLS
    )
      .map(({g, n}) => `<th colspan="${n}"${g ? ` class="adm-ug0">${esc(GRP.find(([S]) => S.id === g)[0].name)}` : '>'}</th>`)
      .join('')}<th></th></tr><tr>${COLS.map(
      (c, i) =>
        `<th${c.tip ? ` title="${esc(c.tip)}"` : ''}${g0(c, i) ? ' class="adm-ug0"' : ''}${wCss(c) ? ` style="${wCss(c)}"` : ''}><button type="button" class="adm-usort" data-usort="${esc(c.k)}" aria-pressed="${c.k === sk}">${c.t}${c.k === sk ? (sd === 'asc' ? ' ▴' : ' ▾') : ''}</button><span class="adm-ures" data-ures="${esc(c.k)}" role="separator" aria-orientation="vertical" aria-label="Resize ${esc(c.t)}"></span></th>`
    ).join('')}<th></th></tr></thead><tbody>
      ${U.map(
        u =>
          `<tr class="adm-urow${uOpen === u.name ? ' open' : ''}${isMe(u.id) ? ' me' : ''}" data-uopen="${esc(u.name)}">${COLS.map((c, i) => `<td${g0(c, i) ? ' class="adm-ug0"' : ''}${wCss(c) ? ` style="${wCss(c)}"` : ''}>${c.cl(u)}</td>`).join('')}<td>${uOpen === u.name ? '▾' : '▸'}</td></tr>${uOpen === u.name ? detail(u) : ''}`
      ).join('')}</tbody></table></div></section>`) +
    (anon.length
      ? `<details class="adm-uremoved" open><summary>Not signed in (${anon.length})</summary><div class="adm-tscroll"><table class="adm-tbl"><thead><tr><th><input type="checkbox" data-aall aria-label="Select all"></th><th>Id</th>${SUBJECTS.map(S => `<th title="Answers in ${esc(S.name)}">${esc(S.name)}</th>`).join('')}<th>First</th><th>Last</th><th>Statistics</th></tr></thead><tbody>${anon
          .map(
            ([id, a]) =>
              `<tr><td><input type="checkbox" data-aid="${esc(id)}" aria-label="Select ${esc(id)}"></td><td><a href="#${esc(SUBJECTS.reduce((b, S) => ((a.by[S.id] || 0) > (a.by[b.id] || 0) ? S : b), SUBJECTS[0]).hash)}players/list/anon/${encodeURIComponent(id)}" data-own title="Journey"><code>${esc(id)}</code></a></td>${SUBJECTS.map(S => `<td>${a.by[S.id] || '–'}</td>`).join('')}<td>${days(a.first)}</td><td>${ago(a.last)}</td><td>${isExcl(id) ? '<small class="adm-uex">out</small> ' : ''}${exclBtn(id)}</td></tr>`
          )
          .join(
            ''
          )}</tbody></table></div><p><button type="button" class="adm-danger" data-adel disabled${(USERS.v || 0) < 17 ? ' data-old' : ''}>Delete the answers of the selected ids</button>${(USERS.v || 0) < 17 ? ` <small class="note">Needs the sheet script v17 (live: v${USERS.v || '?'}).</small>` : ''}</p></details>`
      : '') +
    // The archived records, read-only (archived means kept, never used in normal operation): the
    // archive's name, its last save, answers and reports, its Journey (marked archived); Delete stays (either mode).
    ((USERS.archived || []).length
      ? `<details class="adm-uremoved"${USERS.archived.some(a => a.name === uDel) ? ' open' : ''}><summary>Archived (${USERS.archived.length})</summary><table class="adm-tbl"><thead><tr><th>Name</th><th>Last saved</th><th>Answers</th><th>Reports</th><th></th></tr></thead><tbody>${USERS.archived
          .map(
            a =>
              `<tr><td><a href="#${esc(ASUBJ.hash)}players/list/journey/${encodeURIComponent(a.name)}" title="Journey (archived)">${cut(a.name)}</a></td><td>${a.time ? date(a.time) : '–'}</td><td>${a.answers}</td><td>${a.reports || ''}</td><td>${
                uDel === a.name
                  ? `<span class="adm-udel"><button type="button" class="adm-danger" data-udel-all="${esc(a.name)}">Delete everything</button> <button type="button" class="adm-danger" data-udel-keep="${esc(a.name)}">Delete, keep answers anonymously</button> <button type="button" class="adm-fchip" data-udel-no>Cancel</button></span>`
                  : `<button type="button" class="adm-danger" data-udel="${esc(a.name)}">Delete…</button>`
              }</td></tr>`
          )
          .join('')}</tbody></table></details>`
      : '') +
    (USERS.removed.length
      ? `<details class="adm-uremoved"><summary>Removed (${USERS.removed.length})</summary><table class="adm-tbl">${USERS.removed.map(r => `<tr><td>${cut(r.name)}</td><td>${r.into ? `merged into <b>${cut(r.into)}</b>` : 'deleted'}</td><td>${date(r.time)}</td></tr>`).join('')}</table></details>`
      : '');
  const sc = sx0 && $v.querySelector('.adm-ucard > .adm-tscroll');
  if (sc) sc.scrollLeft = sx0;
  bindUsers();
}
function bindUsers() {
  // A title sorts: the first click on a column up (a date column, most recent first: pcFirst), the next the other way.
  $v.querySelectorAll('[data-usort]').forEach(
    b =>
      (b.onclick = () => {
        const k = b.dataset.usort;
        SF.ud = UCSORT.k === k ? (UCSORT.d === 'asc' ? 'desc' : 'asc') : pcFirst(k);
        SF.us = k;
        store.set('reefid-admin-stats', SF);
        render();
      })
  );
  // The column chooser: a column's chip shows or hides it, a group's chip all of the group's; Reset brings back every column
  // at its own width. Kept on this device (ucSave).
  const cols = e => [...$v.querySelectorAll(e)].map(b => b.dataset.ucol);
  const tg = $v.querySelector('[data-ucols]');
  if (tg)
    tg.onclick = () => {
      UCOPEN = !UCOPEN;
      render();
    };
  $v.querySelectorAll('[data-ucol]').forEach(
    b =>
      (b.onclick = () => {
        ucSave(pcSet(ucPrefs(), [b.dataset.ucol], b.getAttribute('aria-pressed') !== 'true'));
        render();
      })
  );
  $v.querySelectorAll('[data-ugrp]').forEach(
    b =>
      (b.onclick = () => {
        const g = b.dataset.ugrp,
          ks = cols(`[data-ucol]`).filter(k => (g ? k.startsWith(g + ':') : !k.includes(':')));
        ucSave(pcSet(ucPrefs(), ks, b.dataset.on !== '1'));
        render();
      })
  );
  const rs = $v.querySelector('[data-ureset]');
  if (rs)
    rs.onclick = () => {
      ucSave(pcPrefs({}));
      render();
    };
  // A column's right edge drags to resize it; the cells follow the pointer, the width is kept when it is let go, and a
  // double click on the edge gives the column back its own width.
  $v.querySelectorAll('[data-ures]').forEach(h => {
    const th = h.parentElement,
      cells = () => {
        const i = [...th.parentElement.children].indexOf(th) + 1;
        return [th, ...$v.querySelectorAll(`.adm-utbl tr.adm-urow > td:nth-child(${i})`)];
      };
    h.onclick = e => e.stopPropagation();
    h.ondblclick = () => {
      ucSave(pcWidth(ucPrefs(), h.dataset.ures, null));
      render();
    };
    h.onpointerdown = e => {
      e.preventDefault();
      const x0 = e.clientX,
        w0 = th.getBoundingClientRect().width,
        els = cells();
      let w = w0;
      h.setPointerCapture(e.pointerId);
      h.classList.add('drag');
      h.onpointermove = ev => {
        w = pcClamp(w0 + ev.clientX - x0);
        els.forEach(c => (c.style.cssText = ucWidthCss(w)));
      };
      h.onpointerup = h.onpointercancel = () => {
        h.onpointermove = h.onpointerup = h.onpointercancel = null;
        h.classList.remove('drag');
        if (w !== w0) ucSave(pcWidth(ucPrefs(), h.dataset.ures, w));
      };
    };
  });
  const rl = $v.querySelector('[data-uload]');
  if (rl)
    rl.onclick = () => {
      sheetAgain('users', 'ans', 'stats', 'pages'); // levels (ras) too; the pages opened (Devices)
      savedClear(); // the players' saved progress (Progress, Learned, the journeys' cards) too
      render();
    };
  $v.querySelectorAll('[data-uopen]').forEach(
    tr =>
      (tr.onclick = () => {
        uOpen = uOpen === tr.dataset.uopen ? null : tr.dataset.uopen;
        uDel = '';
        uStart = uStartMsg = null;
        render();
      })
  );
  const done = (msg, j) => {
    if (j && j.ok) {
      toast(msg);
      // answers moved to another name or deleted: the levels and counts change; a merge or delete also moves or removes
      // reports, page summaries and log mentions
      sheetAgain('users', 'ans', 'stats', 'reports', 'pages', 'events', 'alerts');
      savedClear(); // progress merged, renamed or deleted
      uOpen = null;
      render();
    } else
      toast(
        j && j.error === 'stale'
          ? 'The player just synced: try again.'
          : j && (j.error === 'last' || j.error === 'server')
            ? rightsErr(j.error, j.seat)
            : `Not done (${(j && j.error) || 'offline'}).`
      );
  };
  // Leaderboard (a test account must not show there): hidden by an admin, which the
  // player's own syncs never undo; Show puts them back. Only the leaderboard changes: answers, progress, stats stay.
  $v.querySelectorAll('[data-uboard]').forEach(
    b =>
      (b.onclick = () => {
        const name = b.dataset.uboard,
          hide = b.dataset.hide === '1';
        userPost({userBoard: name, hide})
          .then(j =>
            j && j.ok
              ? (((USERS.users.find(x => x.name === name) || {}).board = j.board),
                toast(hide ? `"${name}" hidden from the leaderboard.` : `"${name}" back on the leaderboard.`),
                render())
              : toast(`Not done (${(j && j.error) || 'offline'}${j && j.error === 'input' ? ': needs the sheet script v20' : ''}).`)
          )
          .catch(() => toast('Not done (offline).'));
      })
  );
  $v.querySelectorAll('[data-ustat]').forEach(
    b =>
      (b.onclick = () => {
        const id = b.dataset.ustat,
          on = b.dataset.on === '1';
        b.disabled = true;
        userPost({statsExclude: id, on})
          .then(j => {
            if (!(j && j.ok)) return (toast(`Not done (${(j && j.error) || 'offline'}).`), render());
            USERS.excluded = j.excluded || [];
            sheetAgain('stats'); // the photo ratings change: read them again when shown
            toast(on ? `${id} left out of the statistics.` : `${id} counted in the statistics again.`);
            render();
          })
          .catch(() => (toast('Not done (offline).'), render()));
      })
  );
  // A player's groups: Remove takes them out of one, "+ Add to a group" puts them in one; one change
  // each, no confirmation (rule A2: the chip and the list undo each other), but a group that carries rights, which asks
  // first (giveOk).
  $v.querySelectorAll('[data-ugout]').forEach(
    b =>
      (b.onclick = e => {
        e.stopPropagation();
        b.disabled = true;
        memberSet(b.dataset.ugout, b.dataset.gid, false);
      })
  );
  $v.querySelectorAll('[data-ugadd]').forEach(
    sel =>
      (sel.onchange = () => {
        if (!sel.value) return;
        if (!giveOk(sel.dataset.ugadd, gdefOf(sel.value))) return void (sel.value = '');
        memberSet(sel.dataset.ugadd, sel.value, true);
      })
  );
  bindGNote();
  // Archive: keep a record apart under an archive name ("Pierre-test"), out of normal operation (Board -2: no
  // leaderboard, no achievement share, no beta group, no player row; the Archived fold below). The old name is free again: its devices are told the record was archived and
  // offered to sign out (sync.js archivedOf), then its owner may sign in under it and start empty.
  $v.querySelectorAll('[data-uarch]').forEach(
    b =>
      (b.onclick = () => {
        const name = b.dataset.uarch,
          // A new name: NFC, cut at a whole character (core.js nameClean, as the sheet makes it: REE-35).
          into = nameClean(prompt(`Archive "${name}" under which name?`, `${name}-test`) || '');
        if (!into || into === name) return;
        // A reserved name (core.js reservedName) is refused here as the sheet refuses it, and an invisible character too.
        if (reservedName(into)) return toast(`"${into}" is a reserved name: please choose another.`);
        if (nameHidden(into)) return toast(`"${into}" holds an invisible character: please type it again.`);
        if (
          !confirm(
            `Archive "${name}" as "${into}"?\n\nTheir answers, reports and progress are kept apart under "${into}", out of the leaderboard, the players, the beta groups and every count; their answers still rate the photos. Their devices are told the record was archived and asked to sign out.\n"${name}" is free again: its owner can sign in under it and start fresh.`
          )
        )
          return;
        userPost({userArchive: {from: name, into}})
          .then(j =>
            j && j.error === 'exists'
              ? toast(j.why === 'lookalike' ? `"${into}" looks like a player's name.` : `"${into}" is already a player.`)
              : j && j.error === 'reserved'
                ? toast(`"${into}" is a reserved name: please choose another.`)
                : done(`"${name}" archived as "${into}".`, j)
          )
          .catch(() => done('', null));
      })
  );
  $v.querySelectorAll('[data-umerge]').forEach(
    s =>
      (s.onchange = () => {
        const from = s.dataset.umerge,
          into = s.value;
        if (!into) return;
        // The warning first reads what the merge changes to the groups and the rights (Code.gs mergePlan_): the groups the
        // kept name joins, the rights groups dropped with their rights, the admin list left. Not read, no merge.
        const plan = userPost({mergePlan: {from, into}}).then(j => (j && j.ok ? j : Promise.reject(j)));
        s.disabled = true;
        plan
          .then(P => {
            s.disabled = false;
            const gn = id => (gdefOf(id) || {n: id}).n,
              lines = [
                P.join && P.join.length ? `"${into}" joins: ${P.join.map(gn).join(', ')}.` : '',
                P.drop && P.drop.length
                  ? `"${from}" leaves, its rights not moved: ${P.drop.map(id => `${gn(id)} (${grights(gdefOf(id)).map(rightWord).join(', ') || 'rights'})`).join('; ')}.`
                  : '',
                P.admin ? `"${from}" leaves the admin list.` : ''
              ].filter(Boolean);
            return confirm(
              `Merge "${from}" into "${into}"?\n\nTheir progress is combined under "${into}", every answer and report of "${from}" is moved to "${into}", and "${from}" is deleted. This cannot be undone.\n\nGroups and rights: ${lines.length ? '\n' + lines.join('\n') : 'nothing changes.'}`
            );
          })
          .catch(j => {
            s.disabled = false;
            toast(`Not merged: what it changes could not be read (${(j && j.error) || 'offline'}).`);
            return false;
          })
          .then(go => (go ? mergeGo(from, into) : (s.value = '')));
      })
  );
  // The merge itself, once confirmed.
  const mergeGo = (from, into) => {
    toast('Merging…');
    Promise.all([userPost({userData: from}), userPost({userData: into})])
      .then(([a, b]) => {
        if (!(a && a.ok && b && b.ok)) return done('', a && !a.ok ? a : b);
        return userPost({userMerge: {from, into, data: withLegacy(mergeUsers(a.data, b.data)), at: b.rev}}).then(j =>
          done(`"${from}" merged into "${into}".`, j)
        );
      })
      .catch(() => done('', null));
  };
  // Change the starting answer (startBlock): Change… shows the answers, one picked asks Change / Cancel, Change
  // sends it (users_ userStart: appended to the record's history, the revision bumped so the player's devices merge it at
  // their next sync), and the player's saved copy here takes the new record.
  const sSet = v => ((uStart = v), (uStartMsg = null), render());
  $v.querySelectorAll('[data-ustart]').forEach(b => (b.onclick = () => sSet({name: b.dataset.sname, sid: b.dataset.sid})));
  $v.querySelectorAll('[data-ustart-c]').forEach(
    b => (b.onclick = () => sSet({name: b.dataset.sname, sid: b.dataset.sid, c: b.dataset.ustartC}))
  );
  $v.querySelectorAll('[data-ustart-no]').forEach(b => (b.onclick = () => sSet(null)));
  $v.querySelectorAll('[data-ustart-ok]').forEach(
    b =>
      (b.onclick = () => {
        if (!uStart || !uStart.c || uStart.busy) return;
        const {name, sid, c} = uStart,
          S = subjectOf(sid),
          said = (startText(sid, c) || [c])[0],
          end = (ok, text) => {
            uStart = null;
            uStartMsg = {name, sid, ok, text};
            render();
          };
        uStart = {...uStart, busy: 1};
        render();
        userPost({userStart: name, s: sid, c})
          .then(j => {
            if (!(j && j.ok && j.start)) {
              const e = (j && j.error) || 'offline';
              return end(false, e === 'none' ? `Not changed: no ${S.name} starting answer saved.` : `Not changed (${e}).`);
            }
            const X = PSAVED[name];
            if (X && !X.err && X.by && X.by[sid]) {
              const by = {...X.by, [sid]: {...X.by[sid], start: j.start}};
              PSAVED[name] = {...X, ...(sid === replayS().id ? {start: j.start} : {}), by};
            }
            end(true, `Changed to “${said}”: their app takes it at its next sync.`);
          })
          .catch(() => end(false, 'Not changed (offline).'));
      })
  );
  // Answers without a name (test runs, junk): select ids, then delete all their answers (the sheet's anonDelete).
  const aBoxes = [...$v.querySelectorAll('[data-aid]')],
    aBtn = $v.querySelector('[data-adel]'),
    aSync = () => aBtn && (aBtn.disabled = 'old' in aBtn.dataset || !aBoxes.some(x => x.checked));
  aBoxes.forEach(x => (x.onchange = aSync));
  const aAll = $v.querySelector('[data-aall]');
  if (aAll)
    aAll.onchange = () => {
      aBoxes.forEach(x => (x.checked = aAll.checked));
      aSync();
    };
  if (aBtn)
    aBtn.onclick = () => {
      const ids = aBoxes.filter(x => x.checked).map(x => x.dataset.aid);
      if (
        !ids.length ||
        !confirm(
          `Delete every answer of ${ids.length} anonymous id${ids.length > 1 ? 's' : ''}?\n\nFor test runs and junk. This cannot be undone.`
        )
      )
        return;
      userPost({anonDelete: ids})
        .then(j => done(j && j.ok ? `${j.answers} answer${j.answers === 1 ? '' : 's'} deleted.` : '', j))
        .catch(() => done('', null));
    };
  // Delete (two named choices, no default): Delete… shows them in the bar.
  $v.querySelectorAll('[data-udel]').forEach(
    b =>
      (b.onclick = () => {
        uDel = b.dataset.udel;
        render();
      })
  );
  $v.querySelectorAll('[data-udel-no]').forEach(
    b =>
      (b.onclick = () => {
        uDel = '';
        render();
      })
  );
  $v.querySelectorAll('[data-udel-all],[data-udel-keep]').forEach(
    b =>
      (b.onclick = () => {
        const all = 'udelAll' in b.dataset,
          name = all ? b.dataset.udelAll : b.dataset.udelKeep,
          u = [...(USERS.users || []), ...(USERS.archived || [])].find(x => x.name === name) || {answers: 0, reports: 0},
          n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
        if (
          !confirm(
            all
              ? `Delete everything of "${name}"?\n\nTheir account, progress, ${n(u.answers, 'answer')}, ${n(u.reports || 0, 'report')} and page summaries are deleted. For a test account, or a player who asked. This cannot be undone.`
              : `Delete "${name}", keeping their answers anonymously?\n\nTheir account, progress and page summaries are deleted. Their ${n(u.answers, 'answer')} and ${n(u.reports || 0, 'report')} stay without the name: the answers only rate photo difficulty, the reports read "from a removed account". This cannot be undone.`
          )
        )
          return;
        uDel = '';
        userPost({userDelete: name, answers: all})
          .then(j => done(`"${name}" deleted${all ? '' : ', answers kept anonymously'}.`, j))
          .catch(() => done('', null));
      })
  );
}
// The player list asked for Players › Activity once its first draw is out (REE-411 c): the page is drawn again when it is in
// (Recent sessions names the signed-in players). One ask at a time; a list that cannot be read (USERS {err}) is an answer too.
let ACT_USERS = false;
// Activity can name every session it draws (REE-411): the player list is in (or could not be read), or the log brought the
// names (the short log's, Code.gs shortNames_); a log that could not be read draws no session.
const actNamed = () => !!USERS || !ansNow() || !!ansNow().old || !!ansNow().names;
// The signed-in players a page names its sessions from: the player list, else the names the short log brought.
const namesNow = () => (USERS && USERS.users) || (ansNow() && ansNow().names) || [];
function actUsers() {
  if (USERS || ACT_USERS) return;
  ACT_USERS = true;
  loadUsers().finally(() => {
    ACT_USERS = false;
    if (cur === 'players/activity') render();
  });
}
function renderStats() {
  const act = cur === 'players/activity';
  // Activity's header (its numbers: the draft, the suggestions, the cells over the cap) follows the first draw at idle
  // (REE-411 b); every other page draws it first, as before.
  act ? statusIdle() : status();
  // The Heatmap's player picker (admin-heatmap.js) names the signed-in players (USERS), the other views need the answer log
  // only. Players › Activity draws from the log alone, as soon as it is in, before the photo ratings and the player list
  // (REE-411 c), its sessions named from the short log's names (REE-411, actNamed).
  if (act) {
    if (!ansNow()) {
      $v.innerHTML = '<p class="note">Loading…</p>';
      loadStats(false, true);
      logWait().then(() => cur === 'players/activity' && render());
      return;
    }
    // No row is drawn without its player's name (REE-411, after #1968): the short log brings the names (A.names); a log
    // without them (a script before the short log's names, the whole log of an older one) waits for the player list,
    // asked now, and the page is drawn once it is in (actUsers; a list that cannot be read is an answer too).
    if (!actNamed()) {
      $v.innerHTML = '<p class="note">Loading…</p>';
      actUsers();
      return;
    }
    statsPlayers();
    // Drawn: now the player list and the photo ratings, which the draw never waited for (they would share the line with the
    // reads that did).
    actUsers();
    if (!ANS) setTimeout(ratingsGo, 50);
    // The log is in whole but the ratings are not (↻ or "Leave out" forgot them, sheetAgain('stats')): no read of the log
    // will ask for them, so ask here; an unfolded session's summary waits for them ("Loading…") and is drawn once they land.
    else if (!STATS) loadStats(true).then(() => STATS && cur === 'players/activity' && SOPEN.size && render());
    return;
  }
  const named = cur === 'analyses/difficulty/heatmap' && !USERS;
  if (!ANS || named) {
    $v.innerHTML = '<p class="note">Loading…</p>';
    Promise.all([ANS ? null : loadStats(), named ? loadUsers() : null]).then(() => {
      if (LIVE_STATS.includes(cur) || cur === 'inbox/todo/health') render();
    });
    // Stops' pages opened leave with the answer log, not after it.
    if (cur === 'analyses/learning/stops' && pagesStale()) loadPages().catch(() => {});
    return;
  }
  return cur === 'photos/stats/difficulty'
    ? statsPhotos()
    : cur === 'analyses/difficulty/pairs'
      ? statsConf()
      : cur === 'analyses/difficulty/heatmap'
        ? typeof statsHeat === 'function'
          ? statsHeat() // admin-heatmap.js, loaded after this file
          : addEventListener('load', () => render(), {once: true})
        : cur === 'inbox/todo/health' || cur === 'analyses/learning/stops'
          ? statsHealth()
          : statsPlayers();
}
// Every answer of every account (no player filter), but those a deleted account left (readAnswers anonymous 2): they
// rate the photos only, never count as a player.
const goneRow = r => r[11] === 2;
const playerRows = () => (ANS.rows || []).filter(r => !goneRow(r));
// A subject's answer rows (ANS.all holds every subject's, ANS.rows the replayed one's), a deleted account's left out: the
// Players pages read the subject on screen's (Activity, a Journey, a session's summary; the list of players, each
// subject's in its own columns).
const rowsOf = (S = ASUBJ) =>
  ansNow() ? ofAns('rows:' + S.id, () => subjRows(ansNow().all || ansNow().rows || [], S.id).filter(r => !goneRow(r))) : [];
// Recent sessions (who played last, is anyone playing now): the last RECENT.N sessions of every
// player (sessionsOf), newest first, by name when signed in (USERS ids), else by anonymous id as on Players. Playing
// now = its last answer less than RECENT.NOW minutes old. Modes: quiz (look-alike duels slipped into it included, as on
// Players), custom (the custom quiz, quiz|s…, its typed answers included: the genera picked by the player),
// duel (the Duel tab), typed (|t, logged by the typed answers once they are in the quiz).
const modeOf = m =>
  (F => (F.duel ? 'duel' : F.game === 'quiz' && F.s ? 'custom' : F.t ? 'typed' : F.game === 'quiz' ? 'quiz' : 'other'))(modeFlags(m));
// A session's length, from its first to its last answer (L: its rows in time order).
const sessLen = L => {
  const m = Math.round((L[L.length - 1][1] - L[0][1]) / 6e4);
  return m < 1 ? '<1 min' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
};
// The sessions unfolded on Recent sessions (a tap unfolds a session's summary under it, a tap folds it), by player id and first answer time, so a session stays open when the page is drawn again (↻, a saved copy read).
const SOPEN = new Set();
// Sessions (Activity's recent ones, a Journey's): a tap (or Enter / Space) on a session unfolds its summary, again folds
// it; its player's link opens the Journey. An unfolded session's panel is as wide as the visible part of the
// table's scroll box (.adm-sess, --sw), never past it.
function bindSess() {
  $v.querySelectorAll('[data-zf]').forEach(b => (b.onclick = () => zoom(b.dataset.g, b.dataset.zf))); // a session's photos
  const rsc = $v.querySelector('.adm-recent .adm-tscroll');
  if (rsc) rsc.style.setProperty('--sw', rsc.clientWidth + 'px');
  // Recent sessions: a tap (or Enter / Space) on a session unfolds its summary, again folds it; its player's link opens
  // the Journey.
  $v.querySelectorAll('[data-sopen]').forEach(tr => {
    const flip = () => {
      const k = tr.dataset.sopen;
      SOPEN.has(k) ? SOPEN.delete(k) : SOPEN.add(k);
      render();
    };
    // No value returned: a false would cancel the player's link inside the row.
    tr.onclick = e => {
      if (!e.target.closest('a, button')) flip();
    };
    tr.onkeydown = e => {
      if (e.target === tr && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const k = tr.dataset.sopen;
        flip();
        const back = [...$v.querySelectorAll('[data-sopen]')].find(x => x.dataset.sopen === k);
        if (back) back.focus({preventScroll: true});
      }
    };
  });
}
// o.own: one player's sessions on their Journey (R their rows in time order, o.user the player, an archived record or a
// device's included): the last RECENT.OWN, no player column, unfolding the same.
function recentSessions(R, o = {}) {
  const NM = Object.create(null);
  namesNow().forEach(u => u.id && (NM[u.id] = u));
  const S = sessionsOf(R)
    .sort((a, b) => b.L[b.L.length - 1][1] - a.L[a.L.length - 1][1])
    .slice(0, o.own ? RECENT.OWN : RECENT.N);
  const dur = s => sessLen(s.L),
    modes = s => {
      const c = {};
      s.L.forEach(r => (c[modeOf(r[5])] = (c[modeOf(r[5])] || 0) + 1));
      return ['quiz', 'custom', 'duel', 'typed', 'other']
        .filter(k => c[k])
        .map(k => (Object.keys(c).length > 1 ? `${k} <small>${c[k]}</small>` : k))
        .join(' · ');
    },
    // A signed-in player by name (the player list, else the short log's names: Activity never draws before one is in,
    // actNamed), a device not signed in by its id.
    who = id =>
      NM[id]
        ? `<a href="#${esc(ASUBJ.hash)}players/list/journey/${encodeURIComponent(NM[id].name)}">${pname(NM[id].name, NM[id].board === -1)}</a>`
        : `<a href="#${esc(ASUBJ.hash)}players/list/anon/${encodeURIComponent(id)}" title="Not signed in"><code>${esc(id)}</code></a>`;
  const live = S.filter(s => isNow(s.L[s.L.length - 1][1])).length;
  return `<section class="adm-scard adm-recent${o.own ? ' adm-jwide' : ''}" data-recent><h3>${o.own ? `Sessions <small>${sessionsOf(R).length}</small>` : 'Recent sessions'}${
    live ? ` <span class="adm-ago now">${live} playing now</span>` : ''
  } <small class="note" title="When the answers were loaded (↻ reloads)">as of ${dateText(ansNow().at || Date.now(), 'hm')}</small></h3>${
    S.length
      ? `<div class="adm-tscroll"><table class="adm-tbl"><thead><tr>${o.own ? '' : '<th>Player</th>'}<th>Last</th><th class="n">Answers</th><th class="n">Right</th><th title="From the first to the last answer">Length</th><th>Started</th><th>Modes</th><th></th></tr></thead><tbody>${S.map(
          s => {
            const k = s.id + '|' + s.L[0][1],
              open = SOPEN.has(k);
            // A tap on the row (not on the player's link) unfolds the session's summary under it (sessionSummary,
            // admin-journey.js), as a Players row unfolds its actions.
            return `<tr class="adm-urow${open ? ' open' : ''}${isNow(s.L[s.L.length - 1][1]) ? ' now' : ''}" data-sopen="${esc(k)}" tabindex="0" aria-expanded="${open}">${o.own ? '' : `<td>${who(s.id)}${isMe(s.id) ? ' <small>you</small>' : ''}</td>`}<td>${ago(s.L[s.L.length - 1][1])}</td><td class="n">${s.L.length}</td><td class="n">${pct(
              s.L.filter(r => r[4]).length,
              s.L.length
            )}</td><td>${dur(s)}</td><td>${clock(s.L[0][1])}</td><td>${modes(s)}</td><td>${open ? '▾' : '▸'}</td></tr>${
              open
                ? `<tr class="adm-udet" data-sdet><td colspan="${o.own ? 7 : 8}">${
                    o.own
                      ? sessionSummary(s.id, s.L, o.user.anon ? '' : o.user.name, {user: o.user, all: R})
                      : ANS && !ANS.old && USERS && STATS
                        ? sessionSummary(s.id, s.L, NM[s.id] && NM[s.id].name)
                        : // its summary waits for the whole log, the ratings and the player list, said (REE-411): drawn
                          // again once they are in (loadStats, actUsers)
                          '<p class="note">Loading…</p>'
                  }</td></tr>`
                : ''
            }`;
          }
        ).join('')}</tbody></table></div>`
      : '<p class="note">No sessions yet.</p>'
  }</section>`;
}
// Activity over time (Pierre, 2026-11-04: Players › Activity = "who plays and how much"): per day, ISO week (from
// Monday) or month, the answers, the players who answered (active) and the players whose first answer falls in it
// (new), oldest first, gaps filled, the last `max` periods. R: answer rows [id, time ms, ...]. Local time.
function activityOver(R, per, max = 60) {
  const p2 = n => String(n).padStart(2, '0'),
    key = t => {
      const d = new Date(t);
      if (per === 'month') return `${d.getFullYear()}-${p2(d.getMonth() + 1)}`;
      if (per === 'week') d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
    },
    next = k => {
      if (per === 'month') {
        const [y, m] = k.split('-').map(Number);
        return m === 12 ? `${y + 1}-01` : `${y}-${p2(m + 1)}`;
      }
      const [y, m, d] = k.split('-').map(Number),
        n = new Date(y, m - 1, d + (per === 'week' ? 7 : 1));
      return `${n.getFullYear()}-${p2(n.getMonth() + 1)}-${p2(n.getDate())}`;
    };
  if (!R.length) return [];
  const B = {},
    first = {};
  R.forEach(r => {
    if (!(r[0] in first) || r[1] < first[r[0]]) first[r[0]] = r[1];
    const b = (B[key(r[1])] = B[key(r[1])] || {n: 0, ids: new Set(), nw: 0});
    b.n++;
    b.ids.add(r[0]);
  });
  Object.values(first).forEach(t => (B[key(t)].nw += 1));
  const ks = Object.keys(B).sort(),
    out = [];
  for (let k = ks[0]; k <= ks[ks.length - 1]; k = next(k)) {
    const b = B[k] || {n: 0, ids: new Set(), nw: 0};
    out.push({k, answers: b.n, players: b.ids.size, newp: b.nw});
  }
  return out.slice(-max);
}
// Answers by hour of the day (local time), for "play hours".
const playHours = R => {
  const H = Array(24).fill(0);
  R.forEach(r => H[new Date(r[1]).getHours()]++);
  return H;
};
// The Activity card: the scale switch (day, week, month: SF.per), three column charts over the periods (answers, active
// players, new players), then the play hours (answers by hour of the day).
function activityCard(R) {
  const per = ['day', 'week', 'month'].includes(SF.per) ? SF.per : 'day',
    A = activityOver(R, per),
    H = playHours(R),
    col = (L, f, t) => {
      const mx = Math.max(1, ...L.map(f));
      return `<div class="adm-acol"><h4>${t}</h4><div class="adm-cols">${L.map(
        x => `<div title="${esc(x.k)}: ${f(x)}"><i style="height:${Math.round((100 * f(x)) / mx)}%"></i></div>`
      ).join('')}</div><p class="adm-axis"><span>${esc(L[0].k)}</span><span>${esc(L[L.length - 1].k)}</span></p></div>`;
    },
    hm = Math.max(1, ...H);
  return `<section class="adm-scard adm-actv"><div class="adm-shead"><h3>Activity over time</h3>${segBtns('per', [
    ['day', 'Day'],
    ['week', 'Week'],
    ['month', 'Month']
  ])}</div><div class="adm-acols">${col(A, x => x.answers, 'Answers')}${col(A, x => x.players, 'Active players')}${col(
    A,
    x => x.newp,
    'New players'
  )}</div><h4>Play hours</h4><div class="adm-cols adm-phours">${H.map(
    (n, h) => `<div title="${h}:00-${h + 1}:00: ${n} answers"><i style="height:${Math.round((100 * n) / hm)}%"></i></div>`
  ).join('')}</div><p class="adm-axis"><span>0 h</span><span>12 h</span><span>23 h</span></p></section>`;
}
// answerlog: begin
// The Answer log's and the Pairs' readings for the subject on screen (fish admin at parity with the corals), pure:
// tests/answerlog.test.js. Rows: the sheet's readAnswers rows [id, time ms, shown, answered, right, mode,
// photos, expected, ability, new photos, choices, anonymous, ...].
// The Answer log's Conditions: [name, answers, right] per condition that has answers. Every subject: the photo quiz and
// the Duel tab. A subject with several views (SUBJECTS views): one view or all of a question's, and with or without its
// last view (the corals' corallites: a photo file named -<view>-). A subject whose units sit at several ranks (SUBJECTS
// sheets: the prefix of each rank's ids): the questions on each rank. Then, once a typed answer is logged (core.js fmtOf),
// the typed answers and those picked from choices.
function logConds(R, S) {
  const V = S.views || [],
    last = V.length > 1 ? V[V.length - 1] : null,
    nv = r =>
      String(r[6] || '')
        .split(' ')
        .filter(Boolean).length,
    duel = r => String(r[5] || '').startsWith('quiz-duel'),
    typed = r => fmtOf(r[5], 0) === 'typed',
    on = last && new RegExp(`-${last[0]}-`),
    lw = last && last[1].toLowerCase();
  return [
    ['Quiz', r => !duel(r)],
    ['Duel', duel],
    ...(last
      ? [
          ['Single view', r => nv(r) === 1],
          ['All views', r => nv(r) > 1],
          [`With ${lw}`, r => on.test(r[6])],
          [`Without ${lw}`, r => !on.test(r[6])]
        ]
      : []),
    ...Object.entries(S.sheets || {}).map(([k, p]) => [
      `${k.charAt(0).toUpperCase() + k.slice(1)} questions`,
      r => String(r[2] || '').startsWith(p)
    ]),
    ...(R.some(typed)
      ? [
          ['Typed', typed],
          ['From choices', r => !typed(r)]
        ]
      : [])
  ]
    .map(([t, f]) => {
      const L = R.filter(f);
      return [t, L.length, L.filter(r => r[4]).length];
    })
    .filter(c => c[1]);
}
// A pair's start on Pairs (core.js CONF, as model.js confPrior starts it): [its name, its prior rate] from the two units'
// records {look, fam, forms}: a declared look-alike, the same family, a shared group, else neither. forms: a tree subject's
// group of its identification key (core.js treeGen forms, its units' "growth form" in the game: a family's, its genera's
// and species'); the coral records carry none, so the corals' shared growth form (app.js imrFormsOf) is not read here.
const pairPrior = (a, b, ra, rb) =>
  (ra.look || []).includes(b) || (rb.look || []).includes(a)
    ? ['Look-alike', CONF.LOOK]
    : ra.fam && ra.fam === rb.fam
      ? ['Family', CONF.FAM]
      : (ra.forms || []).some(f => (rb.forms || []).includes(f))
        ? ['Key group', CONF.FORM]
        : ['Other', CONF.BASE];
// A unit's record for pairPrior from another subject's data as fishAdmin reads them (FA: FISHA; gp: its genus prefix,
// SUBJECTS sheets genus), as the game builds its units (fish admin at parity: Pairs' Starts as is the game's start):
// a family (a unit of FA.gen) its own record (core.js treeGen: its declared look-alikes, its line, its key group); a genus
// every other genus of its family, as the game declares them (app.js treeGenera look), so two genera of one family start
// as look-alikes; a species unit (s:s091) the other species units of its family (FA.spu, core.js treeSpUnits look); a
// genus or a species with its family's line and key group (app.js treeGenera: fam, forms).
function fishUnitRec(FA, n, gp) {
  const none = {look: [], fam: '', forms: []},
    g = FA && FA.gen[n];
  if (!FA) return none;
  if (g) return {look: g.look || [], fam: g.fam || '', forms: g.forms || []};
  const u = (FA.spu || {})[n],
    f = u ? u.family : gp && String(n).startsWith(gp) ? FA.fam[n] : '',
    E = (f && FA.gen[f]) || {};
  if (!f) return none;
  return {
    look: u ? u.look || [] : Object.keys(FA.fam).filter(k => k !== n && k.startsWith(gp) && FA.fam[k] === f),
    fam: E.fam || f,
    forms: E.forms || []
  };
}
// The mix-ups logged with no other unit among the choices, as core.js confusionOf counts them (a trusted player's wrong
// answer, its old), split by format: typed answers (core.js fmtOf: a typed question offers no choice) and the others,
// logged before the choices were (old). {typed, old}, each {"shown|answered": count}.
function noChoiceMixups(R) {
  const tr = trustOf(R),
    out = {typed: {}, old: {}};
  R.forEach(r => {
    const g = r[2],
      a = r[3];
    if (!g || !tr[r[0]] || r[4] || !a || a === g) return;
    if (
      String(r[10] || '')
        .split(/\s+/)
        .some(x => x && x !== g)
    )
      return;
    const O = fmtOf(r[5], 0) === 'typed' ? out.typed : out.old,
      k = g + '|' + a;
    O[k] = (O[k] || 0) + 1;
  });
  return out;
}
// What the typed answers' raw text says (the sheet's Typed and Retyped right, readAnswers rows 15 and 16; the name study's
// question g, docs/reviews/2026-11-05-name-confusion-study.md), trusted players only as the pairs: n typed answers, step
// [spelling steps asked, retyped exactly], and the near-misses, each [shown, text as typed (lower case, trimmed), read as,
// retyped: 1 exactly, 0 not, null no step, n], the most frequent first: a close typo of the unit shown (right, its spelling
// step asked) or another unit's name (a typed mix-up). "I don't know" and exact answers are not near-misses. A removed
// account's answers (anonymous flag 2: deleted or archived, as goneRow reads it) never show here (rule D7), though they
// still count in the pooled pairs. The texts the form refused before the answer (Rejected tries, readAnswers row 23: a
// list of strings, null or absent when none, as a sheet script before it serves the rows): rej [typed answers that
// came after one or more, refused texts in all], refused [text as typed (lower case, trimmed), n], the most frequent first.
function typedText(R) {
  const tr = trustOf(R),
    out = {n: 0, step: [0, 0], near: [], rej: [0, 0], refused: []},
    N = {},
    X = Object.create(null); // keyed by what players typed: constructor, __proto__ (no inherited entry)
  R.forEach(r => {
    if (!r[2] || r[11] === 2 || !tr[r[0]] || fmtOf(r[5], 0) !== 'typed') return;
    out.n++;
    const rj = Array.isArray(r[23]) ? r[23].filter(t => typeof t === 'string' && t.trim()) : [];
    if (rj.length) {
      out.rej[0]++;
      out.rej[1] += rj.length;
      rj.forEach(t => {
        const k = t.trim().toLowerCase();
        X[k] = (X[k] || 0) + 1;
      });
    }
    const sp = r[16] === 0 || r[16] === 1 ? r[16] : null,
      a = r[3] || '';
    if (sp !== null) (out.step[0]++, (out.step[1] += sp));
    if (r[4] ? sp === null : !a || a === r[2]) return;
    const k = JSON.stringify([
      r[2],
      String(r[15] || '')
        .trim()
        .toLowerCase(),
      a,
      sp
    ]);
    N[k] = (N[k] || 0) + 1;
  });
  out.near = Object.entries(N)
    .map(([k, n]) => [...JSON.parse(k), n])
    .sort((x, y) => y[4] - x[4] || (x[0] + x[1] < y[0] + y[1] ? -1 : 1));
  out.refused = Object.entries(X).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1));
  return out;
}
// answerlog: end
// Players › Activity (players/activity: who plays and how much) and Analyses › Learning › Answer log
// (analyses/learning/answer-log: what the answers say, live; one role per admin page): one reading of the answer log,
// each view its own cards.
function statsPlayers() {
  const log = cur === 'analyses/learning/answer-log',
    head = `<div class="adm-shead"><button type="button" class="adm-fchip plain" data-sload title="Reload the answers">↻</button></div>`;
  const A = ansNow(); // Activity: the log read before the ratings is enough (ANS_EARLY)
  if (A.old) {
    $v.innerHTML =
      head +
      `<p class="warn">${A.err === 'token' ? "Needs this page's GitHub token: per-player answers are admin-only (sheet v14)." : `Sheet script v${esc(A.v || '?')}: needs v4 (v5 for calibration and variety).`} <a href="https://raw.githubusercontent.com/${REPO}/main/tools/sync/Code.gs" target="_blank" rel="noopener">Code.gs</a></p>`;
    bindStats();
    return;
  }
  // Activity and the Answer log: the subject on screen's answers (every subject has both; the Corals | Fish switch, rule
  // A4). Another subject's units are named from its entries (fishAdmin, read once).
  if (!ASUBJ.replay && !FISHA)
    fishAdmin().then(() => (cur === 'players/activity' || cur === 'analyses/learning/answer-log') && FISHA && render());
  const R = rowsOf();
  // Activity needs the rows alone, for its four numbers and its two cards: the Answer log page's sets (learning curve,
  // calibration, conditions, genera, mix-ups: a pass over every row each, 0.1-0.15 s on a phone) are left to that page
  // (REE-411 a). Same numbers as the sets below give: players, answers, right, players whose last answer is under 7 days old.
  if (!log) {
    const last = Object.create(null);
    let ok = 0;
    R.forEach(r => {
      if (r[4]) ok++;
      if (!(last[r[0]] >= r[1])) last[r[0]] = r[1];
    });
    const ids = Object.keys(last);
    $v.innerHTML =
      head +
      // The whole log's read failed after the short log drew this page (loadStats): said, as a failed read is on the other pages
      (earlyKept()
        ? '<p class="warn">The whole answer log could not be read: this page shows the first answers it got. It is asked again within a minute (↻ asks now).</p>'
        : '') +
      kpis([
        ['Players', ids.length],
        ['Answers', R.length],
        ['Right', pct(ok, R.length)],
        ['Active 7 d', ids.filter(id => Date.now() - last[id] < 7 * 864e5).length]
      ]) +
      (R.length ? recentSessions(R) + activityCard(R) : '<p class="note">No answers yet.</p>');
    bindStats();
    return;
  }
  const P = {};
  R.forEach(r => {
    const p = (P[r[0]] = P[r[0]] || {id: r[0], L: [], d: new Set()});
    p.L.push(r);
    p.d.add(new Date(r[1]).toDateString());
  });
  const ps = Object.values(P)
    .map(p => {
      p.L.sort((a, b) => a[1] - b[1]);
      const ok = p.L.filter(r => r[4]).length,
        last = p.L.slice(-20);
      return {
        ...p,
        n: p.L.length,
        ok,
        last: last.filter(r => r[4]).length / last.length,
        lv: (RAS[p.id] || [])[0],
        sum: A.players[p.id],
        at: p.L[p.L.length - 1][1],
        ph: new Set(p.L.flatMap(r => r[6].split(' ').filter(Boolean))).size
      };
    })
    .sort((a, b) => (b.lv ?? -9) - (a.lv ?? -9) || b.n - a.n);
  const ok = R.filter(r => r[4]).length,
    wk = ps.filter(p => Date.now() - p.at < 7 * 864e5).length;
  // Learning curve: accuracy of each player's k-th answer, pooled in blocks.
  const mx = Math.max(0, ...ps.map(p => p.n)),
    blk = mx > 400 ? 50 : mx > 150 ? 20 : 10,
    cv = [];
  ps.forEach(p =>
    p.L.forEach((r, k) => {
      const b = (cv[Math.floor(k / blk)] = cv[Math.floor(k / blk)] || [0, 0]);
      b[0] += r[4];
      b[1]++;
    })
  );
  // Genera shown, and how often each was given wrongly (a genus given wrongly is not mastered either).
  const G = {};
  const gg = n => (G[n] = G[n] || {n, s: 0, ok: 0, w: 0});
  R.forEach(r => {
    const g = gg(r[2]);
    g.s++;
    g.ok += r[4];
    if (!r[4] && r[3]) gg(r[3]).w++;
  });
  // Ability per genus (continuous difficulty): the median over players, from their last sync.
  const med = a => {
    const b = a.slice().sort((x, y) => x - y);
    return b.length ? b[Math.floor(b.length / 2)] : null;
  };
  const GT = {};
  ps.forEach(p => Object.entries((p.sum || [])[3] || {}).forEach(([g, t]) => (GT[g] = GT[g] || []).push(t)));
  // Calibration: expected success of each answer against the actual result, by band of expected success.
  const E = R.filter(r => r[7] != null),
    BANDS = [
      [0, 0.6],
      [0.6, 0.75],
      [0.75, 0.85],
      [0.85, 1.01]
    ];
  const cal = BANDS.map(([a, b]) => {
    const L = E.filter(r => r[7] >= a && r[7] < b);
    return [a, b, L.length, L.reduce((t, r) => t + r[7], 0), L.filter(r => r[4]).length];
  }).filter(c => c[2]);
  const eMean = E.length ? E.reduce((t, r) => t + r[7], 0) / E.length : 0,
    eOk = E.filter(r => r[4]).length,
    NW = E.filter(r => r[9] > 0).length;
  const gl = Object.values(G)
    .filter(g => g.s)
    .sort((a, b) => a.ok / a.s - b.ok / b.s || b.s - a.s);
  const M = {};
  R.filter(r => !r[4] && r[3]).forEach(r => {
    const k = r[2] + '|' + r[3];
    M[k] = (M[k] || 0) + 1;
  });
  const ml = Object.entries(M)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15),
    mm = ml.length ? ml[0][1] : 1;
  const cond = logConds(R, ASUBJ);
  // A unit's name: its page's link (repUnit); an IMR sub-entry (a genus the IMR course names otherwise: fishAdmin imr)
  // with its IMR name. Its Elo column only for the subject whose players' levels the sheet sends (the replayed one,
  // SUBJECTS replay: ANS.players holds its progress's levels).
  const unit = n =>
      repUnit(n, true) +
      (FISHA && FISHA.imr[n]
        ? ` <small title="Its name in the ${esc(ORG.short)} course">${esc(ORG.short)} ${esc(FISHA.imr[n])}</small>`
        : ''),
    elo = !!ASUBJ.replay && gl.some(g => GT[g.n]),
    // a pair's compare page on the site, for a subject that has one (SUBJECTS pages cmp)
    cmpOn = (ASUBJ.pages || []).includes('cmp');
  const total = DATA ? Object.keys(DATA.gen).length : 0;
  $v.innerHTML =
    head +
    kpis([
      ['Players', ps.length],
      ['Answers', R.length],
      ['Right', pct(ok, R.length)],
      ['Active 7 d', wk]
    ]) +
    (!R.length
      ? '<p class="note">No answers yet.</p>'
      : `
    <div class="adm-sgrid">
    <section class="adm-scard"><h3>Learning curve</h3><div class="adm-cols">${cv.map((b, k) => `<div title="Answers ${k * blk + 1}-${(k + 1) * blk}: ${b[0]}/${b[1]}"${b[1] < 10 ? ' class="few"' : ''}><i style="height:${Math.round((100 * b[0]) / b[1])}%"></i><small>${Math.round((100 * b[0]) / b[1])}</small></div>`).join('')}</div>
      <p class="adm-axis"><span>Answer 1</span><span>${blk} per bar</span><span>${cv.length * blk}</span></p></section>
    <section class="adm-scard"><h3>Calibration</h3>${
      E.length
        ? `${kpis([
            ['Expected', pct(eMean * E.length, E.length)],
            ['Actual', pct(eOk, E.length)],
            ['Target', '80%'],
            ['New photo', pct(NW, E.length)]
          ])}
      <table class="adm-tbl"><thead><tr><th>Expected</th><th>Actual</th><th></th><th>n</th></tr></thead><tbody>${cal.map(([a, b, n, se, ok]) => `<tr><td>${pct(se, n)}</td><td>${pct(ok, n)}</td><td>${sbar(ok, n, ok / n < se / n - 0.15 ? 'bad' : '')}</td><td class="n">${n}</td></tr>`).join('')}</tbody></table>`
        : `<p class="note">Needs answers logged by sheet script v5${A.v >= 5 ? '' : ` (now v${esc(A.v || '?')})`}.</p>`
    }</section>
    <section class="adm-scard"><h3>Conditions</h3><table class="adm-tbl">${cond.map(([t, n, r]) => `<tr><td>${t}</td><td>${pct(r, n)}</td><td>${sbar(r, n)}</td><td class="n">${n}</td></tr>`).join('')}</table></section>
    <section class="adm-scard"><h3>${esc(manyWord(ASUBJ))}</h3><div class="adm-tscroll tall"><table class="adm-tbl"><thead><tr><th>Shown</th><th>Right</th><th></th><th>n</th><th title="Given wrongly">Given ✗</th>${elo ? `<th title="Median player Elo on the genus (${eloRule(ASUBJ, 'their level on it', true)})">Elo</th>` : ''}</tr></thead><tbody>
      ${gl.map(g => `<tr><td>${unit(g.n)}</td><td>${pct(g.ok, g.s)}</td><td>${sbar(g.ok, g.s, g.ok / g.s < 0.5 ? 'bad' : '')}</td><td class="n">${g.s}</td><td class="n">${g.w || ''}</td>${elo ? `<td class="n">${GT[g.n] ? eloText(med(GT[g.n]), null, {what: 'Median player Elo on the genus'}) : ''}</td>` : ''}</tr>`).join('')}</tbody></table></div></section>
    <section class="adm-scard"><h3>Mix-ups</h3>${
      ml.length
        ? `<table class="adm-tbl"><thead><tr><th>Shown</th><th>Answered</th><th></th><th>n</th></tr></thead><tbody>
      ${ml
        .map(([k, n]) => {
          const [a, b] = k.split('|');
          return `<tr><td>${cmpOn ? repName(a) : repUnit(a, true)}</td><td>${cmpOn ? `<a class="adm-gen" href="./#${routeOut(`cmp-${a}|${b}`, ASUBJ)}" target="_blank" rel="noopener">${repName(b)}</a>` : repUnit(b, true)}</td><td>${sbar(n, mm, 'bad')}</td><td class="n">${n}</td></tr>`;
        })
        .join('')}</tbody></table>`
        : '<p class="note">None.</p>'
    }</section>
    </div>`);
  bindStats();
}
// Where to look for more photos: per genus x view, the reasons the game pool falls short, from coverage (covOf), photo
// quality and difficulty (STATS Elo), players' levels per genus and their answers.
function needsOf() {
  const OFF = 1.0,
    PS = photoStats();
  const R = ANS.rows || [];
  const TH = {};
  Object.values(ANS.players || {}).forEach(p => Object.entries(p[3] || {}).forEach(([g, t]) => (TH[g] = TH[g] || []).push(t)));
  const SEEN = {};
  R.forEach(r =>
    r[6]
      .split(' ')
      .filter(Boolean)
      .forEach(f => {
        const k = r[0] + '|' + f;
        SEEN[k] = (SEEN[k] || 0) + 1;
      })
  );
  const ids = [...new Set(R.map(r => r[0]))],
    MX = {};
  R.filter(r => !r[4] && r[3]).forEach(r => {
    const m = (MX[r[2]] = MX[r[2]] || {});
    m[r[3]] = (m[r[3]] || 0) + 1;
  });
  const q3 = a => {
    const b = a.slice().sort((x, y) => x - y);
    return b[Math.floor(0.75 * (b.length - 1))];
  };
  const out = [];
  [...GAME].forEach(n =>
    covViews(n).forEach(([v, vt]) => {
      const c = covOf(n, v),
        why = [];
      let sc = 0;
      if (c.cap < 3) {
        why.push(['few', `${c.cap} colon${c.cap === 1 ? 'y' : 'ies'}`]);
        sc += 4 - c.cap;
      }
      const good = towardObs(c.L.filter(p => qOf(p.f) >= 2));
      if (c.cap >= 3 && good < 3) {
        why.push(['good', `${good} good colon${good === 1 ? 'y' : 'ies'}`]);
        sc += 1;
      }
      if ((TH[n] || []).length) {
        const rated = c.L.filter(p => nAns(PS[p.f]) >= 3).map(p => PS[p.f][0]);
        const hard = rated.length ? Math.max(...rated) : c.L.some(p => qOf(p.f) === 1) ? 1 : 0,
          top = q3(TH[n]);
        if (top - OFF > hard + 0.3) {
          why.push([
            'easy',
            `players Elo ${eloNum(top)} vs hardest photo recognised by ${recPct(hard)}`,
            `level ${rawNum(top)} vs difficulty ${rawNum(hard)}`,
            // The chip's HTML in the full list: the Elo and the reading as everywhere else (raw values in their titles).
            `players Elo ${eloText(top, null, {what: 'Players at the top quarter of the genus, Elo'})} vs hardest photo recognised by ${recBadge(hard, {short: 1, raw: 'photo difficulty'})}`
          ]);
          sc += 1.5;
        }
      }
      const rep = ids
        .map(id => {
          const k = c.L.map(p => SEEN[id + '|' + p.f] || 0).filter(Boolean);
          return k.length ? k.reduce((a, b) => a + b, 0) / k.length : 0;
        })
        .filter(Boolean);
      const rp = rep.length ? rep.reduce((a, b) => a + b, 0) / rep.length : 0;
      if (rp >= 4) {
        why.push(['rep', `each photo ×${rp.toFixed(1)} per player`]);
        sc += 1;
      }
      const mx = Object.entries(MX[n] || {}).sort((a, b) => b[1] - a[1])[0];
      if (v === 'macro' && mx && mx[1] >= 3 && c.cap < 5) {
        why.push(['mix', `taken for ${unameT(mx[0])} ×${mx[1]}`]);
        sc += 1;
      }
      if (why.length) out.push({n, v, vt, c, why, sc});
    })
  );
  // Several zooms: a game question only shows views of one colony, so a genus needs colonies
  // photographed at 2+ zoom levels; one row per genus with fewer than 3 of them toward the level (a coverage cell of
  // those colonies' photos, covCell: its cap, towardObs; Pierre's own count toward none).
  [...GAME].forEach(n => {
    const V = {},
      P = {};
    covViews(n).forEach(([v]) =>
      covOf(n, v).L.forEach(p => {
        const k = p.o || p.f;
        (V[k] = V[k] || new Set()).add(v);
        (P[k] = P[k] || []).push(p);
      })
    );
    const c = covCell(Object.keys(V).flatMap(k => (V[k].size >= 2 ? P[k] : []))),
      m = c.cap;
    if (m < 3)
      out.push({
        n,
        v: 'zoom',
        vt: 'Several zooms',
        c,
        why: [['zoom', `${m} colon${m === 1 ? 'y' : 'ies'} at 2+ zooms`]],
        sc: 3 - m
      });
  });
  return out;
}
// Where to look, in full: into el (the banner above Coverage › Games, open with ?look=all).
function statsNeeds(el) {
  const head = `<div class="adm-shead"><h2>Where to look for photos</h2><a class="adm-link" href="#${esc(ASUBJ.hash)}inbox/coverage/games">Fold</a></div>`,
    out = needsOf();
  NEEDS = out;
  NGEN = NGEN || '';
  const VO = {wide: 0, medium: 1, macro: 2, zoom: 3},
    vs = [...new Set(out.map(o => o.v))].sort((a, b) => VO[a] - VO[b]);
  if (SF.nv !== 'all' && !vs.includes(SF.nv)) SF.nv = 'all';
  el.innerHTML =
    head.replace(
      /<\/div>$/,
      `${segBtns('nv', [['all', 'All views'], ...vs.map(v => [v, out.find(o => o.v === v).vt])])}
    <input type="search" class="adm-nsearch" placeholder="Genus" value="${esc(NGEN)}" aria-label="Genus"></div>`
    ) +
    '<div id="adm-nbody"></div>' +
    (!Object.keys(ANS.players || {}).some(id => Object.keys((ANS.players[id] || [])[3] || {}).length)
      ? `<p class="note">"Too easy" needs answers logged by sheet script v5.</p>`
      : '');
  const inp = el.querySelector('.adm-nsearch');
  inp.oninput = () => {
    NGEN = inp.value;
    needsBody();
  };
  needsBody();
  bindStats();
}
// Gap table of statsNeeds, redrawn alone so the genus box keeps focus: reason cards filter (click again = all),
// view switch and genus box filter, column headers sort (click again = reverse).
let NEEDS = [],
  NGEN = '';
const NEED_T = {few: 'Few colonies', good: 'Few good colonies', zoom: 'Few multi-zoom', easy: 'Too easy', rep: 'Repeats', mix: 'Mix-ups'};
function needsBody() {
  const box = $v.querySelector('#adm-nbody');
  if (!box) return;
  const T = NEED_T,
    q = NGEN.trim().toLowerCase(),
    VO = {wide: 0, medium: 1, macro: 2, zoom: 3};
  const base = NEEDS.filter(o => (SF.nv === 'all' || o.v === SF.nv) && (!q || o.n.toLowerCase().includes(q)));
  const has = k => o => o.why.some(w => w[0] === k),
    L = SF.nk ? base.filter(has(SF.nk)) : base.slice();
  const K = {n: o => o.n, v: o => VO[o.v], c: o => o.c.cap, sc: o => o.sc},
    f = K[SF.ns] || K.sc,
    d = SF.nd === 'asc' ? 1 : -1;
  L.sort((a, b) => {
    const x = f(a),
      y = f(b);
    return (x < y ? -1 : x > y ? 1 : 0) * d || b.sc - a.sc || a.c.cap - b.c.cap || a.n.localeCompare(b.n) || VO[a.v] - VO[b.v];
  });
  const card = (k, t, n) =>
    `<button type="button" data-nk="${k}" aria-pressed="${SF.nk === k}"${n ? '' : ' class="zero"'}><b>${n}</b><span>${t}</span></button>`;
  const th = (k, t) =>
    `<th${k === 'c' ? ' class="n"' : ''}><button type="button" data-ns="${k}"${SF.ns === k ? ` class="on" aria-sort="${SF.nd === 'asc' ? 'ascending' : 'descending'}"` : ''}>${t}${SF.ns === k ? (SF.nd === 'asc' ? ' ▲' : ' ▼') : ''}</button></th>`;
  box.innerHTML = `<div class="adm-kpis adm-kpis-row adm-nkpis">${card('', 'All', base.length)}${Object.keys(T)
    .map(k => card(k, T[k], base.filter(has(k)).length))
    .join('')}</div>
    <div class="adm-tscroll"><table class="adm-tbl adm-needs"><thead><tr>${th('n', capWord(ASUBJ.one))}${th('v', 'View')}${th('c', ASUBJ.admin.obs)}${th('sc', 'Why')}</tr></thead><tbody>
    ${L.map(
      o => `<tr data-g="${esc(o.n)}"><td><a class="adm-gen" href="${esc(genusHref(o.n))}">${uname(o.n)}</a></td><td>${esc(o.vt)}</td><td class="n">${o.c.cap}</td>
      <td>${o.why.map(([k, t, raw, h]) => `<span class="adm-why w-${k}${SF.nk === k ? ' on' : ''}" title="${esc(T[k] + (raw ? ` · ${raw}` : ''))}">${h || esc(t)}</span>`).join(' ')}</td></tr>`
    ).join('')}</tbody></table>${L.length ? '' : '<p class="note">None.</p>'}</div>`;
  const save = () => {
    store.set('reefid-admin-stats', SF);
    needsBody();
  };
  box.querySelectorAll('[data-nk]').forEach(
    b =>
      (b.onclick = () => {
        SF.nk = SF.nk === b.dataset.nk ? '' : b.dataset.nk;
        save();
      })
  );
  box.querySelectorAll('[data-ns]').forEach(
    b =>
      (b.onclick = () => {
        const k = b.dataset.ns;
        SF.nd = SF.ns === k ? (SF.nd === 'asc' ? 'desc' : 'asc') : k === 'sc' ? 'desc' : 'asc';
        SF.ns = k;
        save();
      })
  );
  box.querySelectorAll('.adm-needs tbody tr').forEach(
    tr =>
      (tr.onclick = e => {
        if (!e.target.closest('a')) location.hash = genusHref(tr.dataset.g);
      })
  );
}
// Photos everyone misses (Health): missed by many players (manyMiss), and under PH_LOW right over all their answers
// (everyoneMisses) or a difficulty PH_FAR or more above the median of their genus's rated photos.
// S: the subject whose photos they are (the one on screen; the Corals | Fish switch, rule A4): the corals' game photos
// (allPhotos), another subject's as the admin reads them (fishAdmin: each fish photo with its family, genus = the family).
// A fish photo is counted on its answers alone here (its rating is on Photo stats › Difficulty). A
// fish photo already handled in the draft (fishRepTile's tools: Removed, Not this, rejected) is out of the list before
// it is sorted and cut: acting on the photos shown brings the next ones in.
function healthBad(R, S = ASUBJ) {
  const H = HEALTH,
    median = healthMedian;
  // 2. Photos everyone misses: answers from the log (each answer counts once for every photo it showed), difficulty
  // from the photo Elo against the median of the genus's rated photos.
  const PS = S.sheets ? {} : photoStats(),
    META = Object.create(null);
  const FD = (DRAFT && DRAFT[TK]) || {},
    done = f => (FD.exclude || {})[f] || (FD.out || {})[f] || (FD.seen || {})[f];
  if (S.sheets) Object.values((FISHA && FISHA.ph) || {}).forEach(p => done(p.f) || (META[p.f] = META[p.f] || {...p, genus: p.entry}));
  else
    allPhotos()
      .filter(p => p.view !== 'cand')
      .forEach(p => (META[p.f] = META[p.f] || p));
  const PH = photoAnswers(R, f => !!META[f]);
  const GMED = Object.create(null);
  Object.values(META).forEach(p => {
    if (nAns(PS[p.f]) >= 3) (GMED[p.genus] = GMED[p.genus] || []).push(PS[p.f][0]);
  });
  Object.keys(GMED).forEach(g => (GMED[g] = GMED[g].length >= 3 ? median(GMED[g]) : null));
  const BAD = Object.entries(PH)
    .filter(([, o]) => manyMiss(o))
    .map(([f, o]) => {
      const p = META[f],
        s = PS[f],
        m = GMED[p.genus],
        far = s && nAns(s) >= H.PH_MIN && m != null ? s[0] - m : null;
      return {
        p,
        n: o.n,
        ok: o.ok,
        ...missedBy(o),
        r: o.ok / o.n,
        all: everyoneMisses(o),
        far,
        d: s && nAns(s) >= H.PH_MIN ? s[0] : null,
        gm: m
      };
    })
    .filter(o => o.all || (o.far != null && o.far >= H.PH_FAR))
    .sort((a, b) => a.r - b.r || b.n - a.n);
  return BAD;
}
// Genera that don't take off (Health), most stuck players first. BY = R by player, oldest first. S: the subject on screen;
// its units (healthUnits): the corals' game genera (GAME), another subject's slate and its genera met in the answers.
// A subject with sheets at several ranks: its slate (fishAdmin: the app's UNITS slate, the fish families) and, each in a
// row of its own, the genera its players met (an answer's unit with the genus prefix, SUBJECTS sheets genus: g:Chromis,
// the scientific genera of app.js treeGenera, offered once a family is learnt; FISHA.slate never holds them).
const healthUnits = (BY, S) => {
  if (!S.sheets) return [...GAME];
  const L = [...((FISHA && FISHA.slate) || [])],
    has = new Set(L),
    gp = S.sheets.genus;
  if (gp)
    Object.values(BY).forEach(A =>
      A.forEach(r => {
        const u = r[2];
        if (typeof u !== 'string' || !u.startsWith(gp) || u.length <= gp.length || has.has(u)) return;
        has.add(u);
        L.push(u);
      })
    );
  return L;
};
function healthGenera(BY, S = ASUBJ) {
  const H = HEALTH,
    median = healthMedian;
  // 3. Genera that don't take off: per game genus (isGame: the slate, Millepora, the bonus genera once on), each player's right rate on the photos of it (answers where it was
  // shown); stuck = G_MIN answers or more on it and still under G_LOW over the last G_MIN.
  const PG = Object.create(null);
  Object.values(BY).forEach(L =>
    L.forEach(r => {
      const k = r[0] + '|' + r[2];
      (PG[k] = PG[k] || []).push(r[4]);
    })
  );
  const GR = healthUnits(BY, S)
    .map(n => {
      const P = Object.keys(BY)
        .map(id => PG[id + '|' + n])
        .filter(Boolean);
      const rate = P.map(a => a.reduce((t, x) => t + x, 0) / a.length),
        stuck = P.filter(a => a.length >= H.G_MIN && a.slice(-H.G_MIN).reduce((t, x) => t + x, 0) / H.G_MIN < H.G_LOW).length;
      return {n, met: P.length, m: median(rate), stuck, long: P.filter(a => a.length >= H.G_MIN).length};
    })
    .sort((a, b) => b.stuck - a.stuck || (a.m ?? 2) - (b.m ?? 2) || a.n.localeCompare(b.n));
  return GR;
}
const healthMedian = a => {
  const b = a.slice().sort((x, y) => x - y),
    k = b.length >> 1;
  return !b.length ? null : b.length % 2 ? b[k] : (b[k - 1] + b[k]) / 2;
};
// To do › All: one red line at the top when Health finds something wrong: photos everyone misses,
// genera players are stuck on. Nothing when all is well, or until the answers are loaded. S: the subject on screen (its
// Health: the fish To do's from its answers and its units, fish admin at parity), never computed before another
// subject's data are read (fishAdmin: its photos and slate), which it asks for.
// Computed once per answer log, photo ratings and draft (MEMO, emptied when the draft changes): To do draws itself
// again as its reads come in, and each draw would go over the whole log.
function healthLine(S = ADM0) {
  if (!ANS || ANS.old) return '';
  if (S.sheets && !FISHA) return (fishAdmin(), '');
  const k = 'hline:' + S.id,
    m = MEMO[k];
  if (m && m.a === ANS && m.s === STATS && m.f === FISHA) return m.v;
  return (MEMO[k] = {a: ANS, s: STATS, f: FISHA, v: healthLine0(S)}).v;
}
function healthLine0(S) {
  // the player rows, as the Health page: a deleted account's answers are no player; another
  // subject's, its own answers (rowsOf)
  const R = S === ADM0 ? playerRows() : rowsOf(S),
    BY = Object.create(null);
  R.forEach(r => (BY[r[0]] = BY[r[0]] || []).push(r));
  Object.values(BY).forEach(L => L.sort((a, b) => a[1] - b[1]));
  // the subject's To do (its page), whatever the subject on screen when it is computed (MEMO: one entry per subject)
  const bad = R.length ? healthBad(R, S).length : 0,
    stuck = R.length ? healthGenera(BY, S).filter(g => g.stuck).length : 0,
    L = [
      bad && `${bad} photo${bad === 1 ? '' : 's'} everyone misses`,
      stuck && `${stuck} ${esc((stuck === 1 ? stopWord(S) : manyWord(S)).toLowerCase())} players are stuck on`
    ].filter(Boolean);
  return L.length
    ? `<p class="warn adm-hline" data-hline><a href="#${esc(S.hash)}inbox/todo/health"><b>Health</b></a>: ${L.join(' · ')}</p>`
    : '';
}
// Health (most players never send feedback): what the answers already logged say about how the app works for players,
// with no new data. One role per admin page: Inbox › To do › Health (inbox/todo/health, is something wrong?) keeps what
// needs action: photos everyone misses (maybe mislabelled or bad: a link to the genus page) and genera that don't take
// off for players; Analyses › Learning › Stops (analyses/learning/stops, what we learn) has where players stop
// (sessions = answers less than GAP minutes apart; how long they last; what the short ones ended on) and the genus
// sheets they open. One reading of the answer log, each view its own sections. The answers and players per day are on
// Players › Activity (activityCard). Anonymous ids only, like the other stats pages; every account counts.
function statsHealth() {
  const H = HEALTH,
    stops = cur === 'analyses/learning/stops',
    head = ''; // no page title: the header says where you are (one pattern for every admin page)
  if (ANS.old) {
    $v.innerHTML =
      head +
      `<p class="warn">${ANS.err === 'token' ? "Needs this page's GitHub token: per-player answers are admin-only (sheet v14)." : `Sheet script v${esc(ANS.v || '?')}: needs v4.`} <a href="https://raw.githubusercontent.com/${REPO}/main/tools/sync/Code.gs" target="_blank" rel="noopener">Code.gs</a></p>`;
    bindStats();
    return;
  }
  // Stops and Health: the subject on screen's answers (rowsOf; the Corals | Fish switch, rule A4). Another subject's units
  // and photos come from its data (admin.js fishAdmin), read once.
  const R = rowsOf();
  if (ASUBJ.sheets && !FISHA)
    fishAdmin().then(() => (cur === 'analyses/learning/stops' || cur === 'inbox/todo/health') && FISHA && render());
  if (!R.length) {
    $v.innerHTML = head + '<p class="note">No answers yet.</p>';
    bindStats();
    return;
  }
  const now = Date.now(),
    ok = r => !!r[4],
    plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`,
    median = a => {
      const b = a.slice().sort((x, y) => x - y),
        k = b.length >> 1;
      return !b.length ? null : b.length % 2 ? b[k] : (b[k - 1] + b[k]) / 2;
    },
    tbl = (cols, rows) =>
      `<table class="adm-tbl"><thead><tr>${cols.map(c => `<th${/^n:/.test(c) ? ' class="n"' : ''}>${c.replace(/^n:/, '')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`,
    // One row per bucket: label, count, share and a bar against the biggest bucket.
    dist = (L, tot, bad) => {
      const mx = Math.max(1, ...L.map(x => x[1]));
      return L.map(
        ([t, n], i) =>
          `<tr><td>${t}</td><td>${sbar(n, mx, bad && bad(i) ? 'bad' : '')}</td><td class="n">${n}</td><td class="n">${pct(n, tot)}</td></tr>`
      );
    },
    gameOf = m => (/^quiz-duel/.test(m) ? 'Duel' : /^quiz/.test(m) ? 'Quiz' : m || 'Other');

  // 1. Where players stop: one player's answers, oldest first, cut where two answers are GAP minutes apart or more.
  // BY: each player's answers, oldest first (sessionsOf sorts them; Genera that don't take off reads them too).
  const S = sessionsOf(R),
    BY = Object.create(null),
    nS = Object.create(null);
  S.forEach(s => {
    (BY[s.id] = BY[s.id] || []).push(...s.L);
    nS[s.id] = (nS[s.id] || 0) + 1;
  });
  // A session whose last answer is less than GAP minutes old may still be going: it has not ended yet.
  const ended = S.filter(s => now - s.L[s.L.length - 1][1] >= H.GAP * 6e4),
    going = S.length - ended.length,
    nP = Object.keys(BY).length,
    perP = Object.values(nS);
  const inB = (n, a, b) => n >= a && n <= b,
    LEN = [
      ['1-5', 1, 5],
      ['6-10', 6, 10],
      ['11-20', 11, 20],
      ['21-50', 21, 50],
      ['51+', 51, Infinity]
    ].map(([t, a, b]) => [t, ended.filter(s => inB(s.L.length, a, b)).length]),
    PER = [
      ['1', 1, 1],
      ['2', 2, 2],
      ['3-5', 3, 5],
      ['6-10', 6, 10],
      ['11+', 11, Infinity]
    ].map(([t, a, b]) => [t, perP.filter(n => inB(n, a, b)).length]);
  // How a session ended: the misses in a row on its last answers (a run of misses before quitting = frustration).
  const missRun = s => {
      let k = 0;
      for (let i = s.L.length - 1; i >= 0 && !ok(s.L[i]); i--) k++;
      return Math.min(3, k);
    },
    early = ended.filter(s => s.L.length <= H.EARLY),
    longer = ended.filter(s => s.L.length > H.EARLY),
    runs = L => [0, 1, 2, 3].map(k => L.filter(s => missRun(s) === k).length),
    RE = runs(early),
    RL = runs(longer),
    END_T = ['Right', '1 miss', '2 misses', '3+ misses'];
  const top = (L, key, k) => {
    const O = Object.create(null);
    L.forEach(s => {
      const x = key(s.L[s.L.length - 1]);
      O[x] = (O[x] || 0) + 1;
    });
    return Object.entries(O)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, k);
  };
  const stopSec = `<section class="adm-scard adm-hsec full" data-health="stop"><h3>Where players stop</h3><div class="adm-hgrid">
    <div><h4>Answers per session</h4>${ended.length ? tbl(['Answers', '', 'n:Sessions', 'n:'], dist(LEN, ended.length)) : '<p class="note">None ended yet.</p>'}${going ? `<p class="note">${plural(going, 'session')} still going</p>` : ''}</div>
    <div><h4>Sessions per player</h4>${tbl(['Sessions', '', 'n:Players', 'n:'], dist(PER, nP))}</div>
    <div><h4>How sessions ended</h4>${
      ended.length
        ? `<table class="adm-tbl"><thead><tr><th>Last answers</th><th class="n" title="Sessions of ${H.EARLY} answers or fewer">≤${H.EARLY}</th><th></th><th class="n" title="Longer sessions">&gt;${H.EARLY}</th></tr></thead><tbody>${END_T.map(
            (t, k) =>
              `<tr><td>${t}</td><td class="n">${pct(RE[k], early.length)}</td><td>${sbar(RE[k], early.length, k ? 'bad' : '')}</td><td class="n">${pct(RL[k], longer.length)}</td></tr>`
          ).join(
            ''
          )}<tr><td>Sessions</td><td class="n">${early.length}</td><td></td><td class="n">${longer.length}</td></tr></tbody></table>`
        : '<p class="note">None ended yet.</p>'
    }</div>
    <div><h4>Last shown, sessions ≤${H.EARLY}</h4>${
      early.length
        ? tbl(
            [stopWord(ASUBJ), 'n:Sessions'],
            top(early, r => r[2], 5).map(([g, n]) => `<tr><td>${repUnit(g, true)}</td><td class="n">${n}</td></tr>`)
          ) +
          tbl(
            ['Game', 'n:Sessions'],
            top(early, r => gameOf(r[5]), 3).map(([m, n]) => `<tr><td>${esc(m)}</td><td class="n">${n}</td></tr>`)
          )
        : '<p class="note">None.</p>'
    }</div></div></section>`;

  const BAD = healthBad(R);
  // Its photo tiles' Not this (a candidate photo: fishRepTile reads FISHC.byF) needs the family pages' data (fishLoad), as
  // Reports does: read once there are photos to show, and Health drawn again when it comes.
  if (!stops && ASUBJ.sheets && BAD.length && !FISHC) fishLoad().then(() => cur === 'inbox/todo/health' && ASUBJ.sheets && render());
  // Each photo with every tool of its page: a coral photo its genus page's tile (coralRepTile), another subject's its
  // family page's (fishRepTile), the numbers in its caption; a coral photo on no genus page, the photo and its numbers.
  const hnum = o =>
      `<span class="adm-hnum"><b${o.r < H.PH_LOW ? ' class="warnc"' : ''}>${pct(o.ok, o.n)}</b> right · ${plural(o.n, 'answer')} · <span title="Players who miss it / players">${o.miss}/${o.pl} players</span></span>`,
    hrec = o =>
      o.d != null
        ? `<span class="adm-hnum">recognised by ${recBadge(o.d, {short: 1, raw: 'photo difficulty', more: o.far != null ? `${rawNum(o.far)} against the median of its genus's photos (${rawNum(o.gm)}: recognised by ${recPct(o.gm)})` : ''})}${o.far != null && o.far >= H.PH_FAR ? ' · <span data-hgenus>harder than its genus</span>' : ''}</span>`
        : '',
    // (a tree subject's photos have no recognition badge: hrec is empty for them)
    healthTile = o => repTile(o.p.f, {p: o.p, unit: o.p.genus, cap: hnum(o) + hrec(o)}) || phTile(o),
    MAXPH = 24,
    phTile = o =>
      `<figure class="adm-htile"><button type="button" class="adm-ph" data-zf="${esc(o.p.f)}" data-g="${esc(o.p.genus)}" aria-label="Enlarge"><img src="${img(o.p, 1)}" alt="" loading="lazy"></button>
      <figcaption><a class="adm-gen" href="${esc(genusHref(o.p.genus))}" title="Open the genus">${uname(o.p.genus)}</a> <span>${esc(label(o.p.genus, o.p.view))}</span>
      ${hnum(o)}${hrec(o)}</figcaption></figure>`;
  const phSec = `<section class="adm-scard adm-hsec full" data-health="photos"><h3>Photos everyone misses <small>${BAD.length}</small></h3>${
    BAD.length
      ? `<div class="adm-hphotos adm-grid adm-qgrid">${BAD.slice(0, MAXPH)
          .map(healthTile)
          .join('')}</div>${BAD.length > MAXPH ? `<p class="note">+${BAD.length - MAXPH} more</p>` : ''}`
      : '<p class="note">None.</p>'
  }</section>`;

  const GR = healthGenera(BY);
  const gSec = `<section class="adm-scard adm-hsec g" data-health="genera"><h3>${esc(manyWord(ASUBJ))} that don't take off</h3><div class="adm-tscroll tall">${tbl(
    [
      stopWord(ASUBJ),
      'n:Players',
      'Median right',
      '',
      `n:<span title="Players with ${H.G_MIN}+ answers on it, under ${Math.round(H.G_LOW * 100)}% over their last ${H.G_MIN}">Stuck</span>`
    ],
    GR.map(
      g =>
        `<tr><td>${repUnit(g.n, true)}</td><td class="n">${g.met || '–'}</td><td class="n">${g.m == null ? '–' : pct(g.m, 1)}</td><td>${g.m == null ? '' : sbar(g.m, 1, g.m < H.G_LOW ? 'bad' : '')}</td><td class="n">${g.long ? `<b${g.stuck ? ' class="warnc"' : ''}>${g.stuck}</b> / ${g.long}` : '–'}</td></tr>`
    )
  )}</div></section>`;

  $v.innerHTML = stops
    ? head +
      kpis([
        ['Players', nP],
        ['Sessions', S.length],
        ['Sessions / player', Math.round(median(perP) * 10) / 10],
        ['Answers / session', Math.round(median(S.map(s => s.L.length)) * 10) / 10]
      ]) +
      `<div class="adm-sgrid adm-health">${stopSec}${healthSheets()}</div>`
    : head + `<div class="adm-sgrid adm-health">${phSec}${gSec}</div>`;
  bindStats();
  // the photo tiles' tools, each by the registry of its photo (repBind)
  const hp = !stops && $v.querySelector('[data-health="photos"] .adm-hphotos');
  if (hp) repBind(hp);
  // The pages summaries come with their own read: the section fills in when they arrive, and is read again
  // once stale.
  if (stops) pagesFresh('analyses/learning/stops');
}
const VIEW_T = {wide: 'Colony', medium: 'Close-up', macro: 'Corallites', cand: 'Candidate'};
const ORIGIN_T = {imr: ORG.short, own: 'Own', dauin: 'iNat Dauin', ph: 'iNat Philippines', world: 'iNat world'};
// Confusions: which genera, photos, colonies (iNat observations) and species players mix up, from the answer log. A
// pair's rate = mixed up / offered together (needs the choices logged); its score starts from a prior (declared
// look-alike, same family, other: core.js CONF) and follows the answers; the quiz picks its traps by the same score
// (app.js confOf, which also gives a shared growth form a slightly higher start). Answers logged without their choices
// only add to "Before v10" (mix-ups without the choices offered); typed answers, which offer none, to "Typed", and each
// typed mix-up also counts in its pair as offered once and mixed up (core.js confAdd, as the sheet's ?stats=1 conf the
// game plays with), so a pair's Offered and Mixed hold its typed mix-ups while A→B and B→A count the choices only.
// The subject on screen's (the Corals | Fish switch, rule A4; fish admin at parity): its answers, its units
// (a coral genus's look-alikes and family from data.json, another subject's from its data as fishAdmin reads them:
// fishUnitRec), its photos (the corals' with their view, another subject's as fishAdmin reads them, each under its unit)
// and its pairs (the site's compare page for a subject that has one, SUBJECTS pages cmp; else each unit's page).
function statsConf() {
  const S = ASUBJ,
    R = ofAns('rows-all:' + S.id, () => subjRows(ANS.all || ANS.rows || [], S.id)),
    C = ofAns('conf:' + S.id, () => confusionOf(R)),
    NC = ofAns('nochoice:' + S.id, () => noChoiceMixups(R)),
    many = !!S.sheets, // units at several ranks, named from the subject's registry (reg)
    RG = reg(S);
  if (!RG) regLoad(S).then(() => cur === 'analyses/difficulty/pairs' && reg(S) && render());
  const head = `<div class="adm-shead">${segBtns('min', [
    [1, '≥1'],
    [3, '≥3'],
    [10, '≥10']
  ])}<span class="note">offered / shown</span></div>`;
  if (!R.length) {
    $v.innerHTML = head + '<p class="note">No answers yet.</p>';
    bindStats();
    return;
  }
  const prior = (a, b) => pairPrior(a, b, regRec(S, a, RG), regRec(S, b, RG)),
    cmpOn = (S.pages || []).includes('cmp'),
    // a unit's name: a coral genus in italics, another subject's unit by its name with its page's link (repUnit)
    nm = n => (many ? repUnit(n, true) : uname(n)),
    // a unit of the photos' rows by its name (a coral genus in italics)
    gnm = g => (many ? (RG && RG.gen[g] ? esc(RG.gen[g].name) : '') : uname(g));
  const cmp = (a, b) =>
    cmpOn
      ? `<a class="adm-gen" href="./#${routeOut(`cmp-${a}|${b}`, S)}" target="_blank" rel="noopener" title="Compare on the site">${repName(a)} · ${repName(b)}</a>`
      : `${nm(a)} · ${nm(b)}`;
  const PR = Object.entries(C.pair)
    .filter(([, c]) => c[0] >= SF.min)
    .map(([k, c]) => {
      const [a, b] = k.split('|'),
        [pt, pv] = prior(a, b);
      return {
        a,
        b,
        off: c[0],
        mix: c[1],
        ab: (C.dir[a + '|' + b] || [0, 0])[1],
        ba: (C.dir[b + '|' + a] || [0, 0])[1],
        pt,
        sc: confScore(c, pv),
        // A look-alike from the data (core.js dataLook): the games treat it as a declared one.
        dl: pt !== 'Look-alike' && dataLook(c, confScore(c, pv))
      };
    })
    .sort((x, y) => y.sc - x.sc || y.mix - x.mix);
  const top15 = O =>
    Object.entries(O)
      .sort((x, y) => y[1] - x[1])
      .slice(0, 15);
  const OLD = top15(NC.old),
    TYP = top15(NC.typed),
    TT = ofAns('typedtext:' + S.id, () => typedText(R));
  // Per photo, colony and species: answers where the photo was shown, the wrong ones, and what it was taken for most.
  // Millepora's and the bonus genera's photos (DATA.x.gen) are played too (Millepora a slate genus, the others once on).
  // Another subject's photos: as its registry reads them (reg), each under its unit (its family).
  const META = {};
  if (many) Object.values((RG && RG.ph) || {}).forEach(p => (META[p.f] = META[p.f] || {...p, genus: p.entry}));
  else {
    allPhotos().forEach(p => (META[p.f] = p));
    Object.entries((DATA.x || {}).gen || {}).forEach(([n, g]) =>
      Object.entries(g.views || {}).forEach(([v, L]) =>
        (L || []).forEach(p => {
          META[p.f] = META[p.f] || {...p, genus: n, view: v};
        })
      )
    );
  }
  // Each answer counts once per key: several views of one colony in a question are one answer for that colony.
  const grp = key => {
    const O = {};
    R.forEach(r => {
      const done = new Set();
      String(r[6] || '')
        .split(' ')
        .filter(Boolean)
        .forEach(f => {
          const p = META[f],
            k = p && key(p);
          if (!k || done.has(k)) return;
          done.add(k);
          const o = (O[k] = O[k] || {k, g: p.genus, f, n: 0, w: 0, as: {}});
          o.n++;
          if (!r[4]) {
            o.w++;
            if (r[3]) o.as[r[3]] = (o.as[r[3]] || 0) + 1;
          }
        });
    });
    return Object.values(O)
      .filter(o => o.n >= SF.min && o.w)
      .sort((a, b) => b.w / b.n - a.w / a.n || b.w - a.w)
      .slice(0, 30);
  };
  const top = o => {
    const e = Object.entries(o.as).sort((a, b) => b[1] - a[1])[0];
    return e ? `${nm(e[0])} ×${e[1]}` : '';
  };
  const tbl = (L, first, cell) =>
    L.length
      ? `<div class="adm-tscroll tall"><table class="adm-tbl"><thead><tr><th>${first}</th><th>Wrong</th><th></th><th>n</th><th>Taken for</th></tr></thead><tbody>${L.map(o => `<tr><td>${cell(o)}</td><td>${pct(o.w, o.n)}</td><td>${sbar(o.w, o.n, 'bad')}</td><td class="n">${o.n}</td><td>${top(o)}</td></tr>`).join('')}</tbody></table></div>`
      : '<p class="note">None.</p>';
  const PH = grp(p => p.f),
    OB = grp(p => p.o),
    SP = grp(p => (p.t && p.t !== p.genus ? p.t : ''));
  const withCh = R.filter(r => r[10]).length,
    surprise = PR.filter(p => p.pt !== 'Look-alike' && p.sc >= CONF.TRAP).length;
  // A photo's cell: a coral photo by its genus and view (zoom: its genus's photos); another subject's by its unit and
  // species (zoomOne: the photo alone).
  const phCell = o =>
      many
        ? `<button type="button" class="adm-link" data-zo="${esc(o.f)}">${gnm(o.g)} <i>${esc(META[o.f].t || '')}</i></button>`
        : `<button type="button" class="adm-link" data-zf="${esc(o.f)}" data-g="${esc(o.g)}">${uname(o.g)} ${esc(VIEW_T[META[o.f].view] || '')}</button>`,
    // The mix-ups logged without choices (noChoiceMixups): typed answers, and the answers logged without their choices.
    noCh = (L, t, h) =>
      L.length
        ? `<section class="adm-scard"><h3>${t}</h3><table class="adm-tbl"><thead><tr><th>Shown</th><th>${h}</th><th>n</th></tr></thead><tbody>${L.map(
            ([k, n]) => {
              const [a, b] = k.split('|');
              return `<tr><td>${nm(a)}</td><td>${nm(b)}</td><td class="n">${n}</td></tr>`;
            }
          ).join('')}</tbody></table></section>`
        : '';
  // The typed near-misses as typed (typedText): a typo of the unit shown with its spelling step (✓ retyped exactly, ✗ not),
  // or another unit's name. The raw text is shown here only, live, never in a stored report.
  const ttCard = TT.near.length
    ? `<section class="adm-scard"><h3>Typed text</h3><table class="adm-tbl"><thead><tr><th>Shown</th><th>Typed</th><th>Read as</th><th>n</th></tr></thead><tbody>${TT.near
        .slice(0, 15)
        .map(
          ([g, t, a, sp, n]) =>
            `<tr><td>${nm(g)}</td><td><span class="adm-cut" title="${esc(t)}">${esc(t || '–')}</span>${sp === null ? '' : sp ? ' <span title="Retyped exactly">✓</span>' : ' <span title="Not retyped exactly">✗</span>'}</td><td>${a === g ? '=' : nm(a)}</td><td class="n">${n}</td></tr>`
        )
        .join('')}</tbody></table></section>`
    : '';
  // The texts the typed form refused before the answer (typedText, Rejected tries: sheet v228), as typed, live only.
  const rfCard = TT.refused.length
    ? `<section class="adm-scard"><h3>Refused texts</h3><table class="adm-tbl"><thead><tr><th>Typed</th><th>n</th></tr></thead><tbody>${TT.refused
        .slice(0, 15)
        .map(([t, n]) => `<tr><td><span class="adm-cut" title="${esc(t)}">${esc(t)}</span></td><td class="n">${n}</td></tr>`)
        .join('')}</tbody></table></section>`
    : '';
  $v.innerHTML =
    head +
    kpis([
      ['Answers with choices', `${withCh}/${R.length}`],
      ['Pairs', PR.length],
      ['Traps (score ≥ ' + CONF.TRAP + ')', PR.filter(p => p.sc >= CONF.TRAP).length],
      ['Not declared', surprise],
      ['Look-alikes from the data', PR.filter(p => p.dl).length],
      ...(TT.step[0] ? [['Spelling steps retyped exactly', `${TT.step[1]}/${TT.step[0]}`]] : []),
      ...(TT.rej[0] ? [['Typed after refused texts', `${TT.rej[0]}/${TT.n}`]] : [])
    ]) +
    `
    <div class="adm-sgrid">
    <section class="adm-scard wide"><h3>Pairs</h3>${
      PR.length
        ? `<div class="adm-tscroll tall"><table class="adm-tbl"><thead><tr><th>Pair</th><th>Starts as</th><th title="Offered together; a typed mix-up counts as offered once">Offered</th><th title="Mixed up, typed mix-ups included">Mixed</th><th>Rate</th><th></th><th title="Starts at the prior, follows the answers. Traps from ${CONF.TRAP}">Score</th><th title="First taken for the second">A→B</th><th title="Second taken for the first">B→A</th></tr></thead><tbody>
      ${PR.slice(0, 60)
        .map(
          p =>
            `<tr><td>${cmp(p.a, p.b)}</td><td>${p.pt}${p.dl ? ' · <b title="Offered together ' + CONF.N + ' times or more, score ' + CONF.TRAP + ' or more: duels, Again and the sheets treat it as a look-alike">look-alike from the data</b>' : ''}</td><td class="n">${p.off}</td><td class="n">${p.mix}</td><td>${pct(p.mix, p.off)}</td><td>${sbar(p.sc, 0.6, p.sc >= CONF.TRAP ? 'bad' : '')}</td><td class="n">${p.sc.toFixed(2)}</td><td class="n">${p.ab || ''}</td><td class="n">${p.ba || ''}</td></tr>`
        )
        .join('')}</tbody></table></div>`
        : `<p class="note">No answer with its choices yet.</p>`
    }</section>
    <section class="adm-scard"><h3>Photos</h3>${tbl(PH, 'Photo', phCell)}</section>
    <section class="adm-scard"><h3>${esc(S.admin.obs)}</h3>${tbl(OB, 'Observation', o => `<a href="${esc(o.k)}" target="_blank" rel="noopener">${gnm(o.g)} ${esc(o.k.replace(/^.*\//, '#'))}</a>`)}</section>
    <section class="adm-scard"><h3>Species</h3>${tbl(SP, 'Species', o => `<i>${esc(o.k)}</i>`)}</section>
    ${noCh(TYP, 'Typed', 'Typed as')}${ttCard}${rfCard}${noCh(OLD, 'Before v10', 'Answered')}
    </div>`;
  bindStats();
  // another subject's photos: enlarged alone, captioned with their unit's name
  $v.querySelectorAll('[data-zo]').forEach(b => {
    const p = META[b.dataset.zo];
    b.onclick = () => p && zoomOne({...p, genus: RG && RG.gen[p.genus] ? RG.gen[p.genus].name : ''});
  });
}
// Photo stats › Difficulty, one page for every subject whose photos the sheet rates (rule S1; fish admin at parity): each
// subject's numbers in one shape M, drawn by diffHtml. The corals' come from the sheet's ?stats=1 (diffMain: their genera
// and three views); a subject with ratings of its own (core.js SUBJECTS stats, ?stats=1&s=<id>) from those (diffOwn: its
// photos by unit, its one view, the offsets of its units). M: {one, many (its unit's words), lanes [[key, title]] (its
// views), srcs [[key, title]] (its photo origins), off {unit: [offset]} (the units' offsets: ?stats=1 gd), L [{f, u (its
// row's unit), lane, src, d (difficulty), n, ok (weighed answers, right), a (answers)}] (the rated photos with SF.min
// answers or more), far (farFrom's list), name(u), unit(u) (a row's unit as text, and linked), cell(p) (a photo in the
// far table), attrs(p) (what a click on a dot opens), bind() (after drawing)}.
function statsPhotos() {
  const S = ASUBJ,
    here = () => cur === 'photos/stats/difficulty' && ASUBJ === S,
    M = S.stats ? diffOwn(S, here) : diffMain(S);
  if (M) diffHtml(M);
}
// The corals' photos with their ratings: the sheet's ?stats=1 (STATS, GD), the photos in play for the far-harder list.
function diffMain(S) {
  const PS = photoStats(),
    nm = g => uname(g),
    at = p => ` data-zf="${esc(p.f)}" data-g="${esc(p.genus)}"`;
  return {
    one: S.one,
    many: S.many,
    lanes: Object.entries(VIEW_T),
    srcs: Object.entries(ORIGIN_T),
    off: GD,
    L: allPhotos()
      .filter(p => PS[p.f] && nAns(PS[p.f]) >= SF.min)
      .map(p => ({...p, u: p.genus, lane: p.view, src: origin(p), d: PS[p.f][0], n: PS[p.f][1], ok: PS[p.f][2], a: nAns(PS[p.f])})),
    far: farHarder(poolStats().play),
    name: nm,
    unit: g => `<a class="adm-gen" href="${esc(genusHref(g))}">${nm(g)}</a>`,
    cell: p => `<button type="button" class="adm-link"${at(p)}>${uname(p.genus)} ${esc(VIEW_T[p.view] || '')}</button>`,
    attrs: at,
    bind: () => {}
  };
}
// A subject's own ratings (S.stats), read once (OWNST) as the app reads them (sync.js loadOwnStats): a reply that names
// the subject (s). ownRead(j, S): {photos: {f: [difficulty, weighed answers, weighed right, answers,
// the unit whose offset the difficulty carries]}, gd: {unit: [offset, weighed answers]}, v}, or {old: true, v, err}.
// Pure: tests/ownstats.test.js.
const OWNST = {};
function ownRead(j, S) {
  if (!j) return {old: true, err: 'offline'};
  if (!j.ok) return {old: true, v: j.v, err: 'script'};
  if (j.s !== S.id) return {old: true, v: j.v, err: 'script'};
  return {photos: j.photos || {}, gd: j.gd || {}, v: j.v};
}
function loadOwnStats(S) {
  return sheetRead('own:' + S.id, fresh =>
    sheetFetch(`${SYNC_URL}?stats=1&s=${encodeURIComponent(S.id)}&av=admin`)
      .then(r => r.json())
      .catch(() => null)
      .then(j => {
        if (fresh()) OWNST[S.id] = ownRead(idStatsIn(j, undefined, S.id), S);
      })
  );
}
// A subject's stats fold with its players' calibration ratings, for the Journey's photo calibration (REE-414): the
// admin's POST {readStats: 1, s} (Code.gs statsAdmin_(s) || stats_(true, s); every script above the gate floor serves
// it), {photos, ras: {admin id: [level, answers]}, ...}, with this page's token (ras is admin-only). OWNRAS[id]:
// undefined while read, null when it cannot be (no token, an error), else {ras, photos}. ownRasOf(S) starts the read
// once per subject.
const OWNRAS = {};
function ownRasOf(S) {
  if (!S) return null;
  if (S.id in OWNRAS) return OWNRAS[S.id];
  if (!TOKEN) return (OWNRAS[S.id] = null);
  OWNRAS[S.id] = undefined;
  sheetRead('ownras:' + S.id, fresh =>
    sheetFetch(SYNC_URL, {method: 'POST', body: JSON.stringify({readStats: 1, s: S.id, token: TOKEN})})
      .then(r => r.json())
      .catch(() => null)
      .then(j => {
        if (!fresh()) return;
        const x = j && j.ok ? idStatsIn(j, undefined, S.id) : null;
        OWNRAS[S.id] = x && x.ras && typeof x.ras === 'object' ? {ras: x.ras, photos: x.photos || {}} : null;
        if (/^players\/list\/(journey|anon)\//.test(cur)) render();
      })
  );
  return undefined;
}
// A subject's own ratings as the page reads them, one entry per photo, by key(f) (core.js treePid): the answers were logged
// under a photo's game id, its candidate id or both (63 of the fish's 2,221 rated photos), so a photo rated under both has its
// two ratings merged (difficulties weighed by their weighed answers, answers added). A served difficulty carries the offset
// of the unit the photo was rated at (its fifth element, a family or a genus): each is taken to the unit of its row,
// rowOf(k) (the registry's entry: its family), as the app does (model.js photoDiff swaps the offset: core.js ratingAt, the
// one rule, where a unit with no offset known has 0), so the lanes of the units compare like with like and the difficulty
// read here is the game's (to 0.01); a photo with no row, or rated under no unit, stays as served. G: the sheet's unit offsets
// {unit: [offset, answers]}. Returns {k: [difficulty, weighed answers, weighed right, answers, unit]}. Pure: tests/ownstats.test.js.
function ownMerge(ST, G, key, rowOf) {
  const M = Object.create(null),
    base = (s, u) => (u && s[4] && u !== s[4] ? [Math.round(ratingAt(s, u, G) * 100) / 100, ...s.slice(1, 4), u] : s);
  Object.entries(ST || {}).forEach(([f, s0]) => {
    const k = key(f),
      s = base(s0.slice(0, 5), rowOf(k)),
      x = M[k];
    if (!x) {
      M[k] = s;
      return;
    }
    const w = (x[1] || 0) + (s[1] || 0);
    M[k] = [
      w ? Math.round(((x[0] * (x[1] || 0) + s[0] * (s[1] || 0)) / w) * 100) / 100 : x[0],
      Math.round(w * 10) / 10,
      Math.round(((x[2] || 0) + (s[2] || 0)) * 10) / 10,
      nAns(x) + nAns(s),
      x[4]
    ];
  });
  return M;
}
// The rated photos, as diffHtml reads them: ST ownMerge's photos, ph the registry's by key ({k: {entry (its unit), ...}}),
// those with min answers or more, each on its subject's one view (lane). Pure: tests/ownstats.test.js.
function diffRows(ST, ph, min, lane) {
  return Object.entries(ST || {})
    .filter(([k, s]) => ph[k] && nAns(s) >= min)
    .map(([k, s]) => ({f: k, u: ph[k].entry, lane, src: origin(ph[k]), d: s[0], n: s[1], ok: s[2], a: nAns(s)}));
}
const DIFF_TRY = {};
function diffOwn(S, here) {
  const tried = (DIFF_TRY[S.id] = DIFF_TRY[S.id] || {}),
    wait = (k, load) => {
      if (tried[k]) return false;
      tried[k] = 1;
      $v.innerHTML = '<p class="note">Loading…</p>';
      Promise.resolve(load())
        .catch(() => {})
        .then(() => here() && render());
      return true;
    };
  const say = t => {
    $v.innerHTML = `<p class="warn">${t}</p>`;
    return null;
  };
  const O = OWNST[S.id];
  if (!O) return wait('stats', () => loadOwnStats(S)) ? null : say(`${esc(S.name)} photo ratings: not available.`);
  if (O.old) {
    // offline: asked again at the next visit
    if (O.err !== 'script') {
      delete OWNST[S.id];
      delete tried.stats;
    }
    return say(
      O.err === 'script' ? `Sheet script v${esc(O.v || '?')}: ${esc(S.name)} ratings not served.` : `${esc(S.name)} photo ratings: offline.`
    );
  }
  const R = unitRegOf(S);
  if (!R) return wait('reg', () => unitAdmin(S)) ? null : say(`${esc(S.name)} photos: not available.`);
  if (!FISHC || !FISHC.plays) return wait('play', () => fishLoad(true)) ? null : say(`${esc(S.name)} photos: not available.`);
  // the registry's photos by treePid (a photo held under its game id and its candidate id is one), the sheet's ratings the same
  const ph = Object.create(null);
  Object.values(R.ph).forEach(p => (ph[treePid(p.f)] = ph[treePid(p.f)] || p));
  const ST = ownMerge(O.photos, O.gd, treePid, k => (ph[k] || {}).entry),
    at = p => ` data-zo="${esc(p.f)}"`,
    name = u => esc(unameT(u, S)),
    play = Object.create(null);
  // the photos in play as Coverage › Games counts them, each once, in its registry unit
  treePlayOf(fuDataM().D, FISHC.units, FISHC.species).forEach(x => {
    const k = treePid(x.p.f);
    play[k] = play[k] || {f: k, u: (ph[k] || {}).entry || x.u.id};
  });
  return {
    one: S.one,
    many: S.many,
    lanes: [S.views[0]],
    srcs: (S.admin.origins || []).map(([o, t]) => [o, t]),
    off: O.gd,
    L: diffRows(ST, ph, SF.min, S.views[0][0]),
    far: farFrom(Object.values(play), ST, O.gd, p => (ST[p.f] || [])[4]),
    name,
    unit: u => repUnit(u, true, S),
    cell: p => `<button type="button" class="adm-link"${at(p)}>${name(p.u)} <i>${esc((ph[p.f] || {}).t || '')}</i></button>`,
    attrs: at,
    // another subject's photos are enlarged alone, captioned with their unit's name
    bind: () =>
      $v.querySelectorAll('[data-zo]').forEach(b => {
        const p = ph[b.dataset.zo];
        b.onclick = () => p && zoomOne({...p, genus: R.gen[p.entry] ? R.gen[p.entry].name : ''});
      })
  };
}
function diffHtml(M) {
  const L = M.L,
    one = M.one,
    Many = M.many[0].toUpperCase() + M.many.slice(1),
    T = {lanes: Object.fromEntries(M.lanes), srcs: Object.fromEntries(M.srcs)},
    FH = M.far;
  const head = `<div class="adm-shead">${segBtns('min', [
    [1, '≥1'],
    [3, '≥3'],
    [10, '≥10']
  ])}<span class="note">answers</span></div>`;
  // Far harder than their unit (farFrom), among the photos in play: the photo, its reading and its unit's, the gap. Its own
  // threshold (FAR.N answers), so it shows whatever the answers filter, an empty one included.
  const farCard = `<section class="adm-scard wide" data-pst="far"><h3>Far harder than their ${one} <small>${FH.length}</small></h3>${
    FH.length
      ? `<div class="adm-tscroll tall"><table class="adm-tbl"><thead><tr><th>Photo</th><th title="Starting players who recognise it without guessing">Recognised</th><th title="A typical photo of its ${one} (${one} offset)">${M.one[0].toUpperCase() + M.one.slice(1)}</th><th class="n" title="Its own part of the difficulty: logits above its ${one}">Gap</th><th class="n">Answers</th><th class="n">Right</th></tr></thead><tbody>${FH.map(
          p =>
            `<tr><td>${M.cell(p)}</td><td>${recBadge(p.d, {short: 1, raw: 'photo difficulty'})}</td><td>${recBadge(p.gd, {short: 1, of: `a typical photo of the ${one}`, raw: `${one} offset`})}</td><td class="n">${rawNum(p.r)}</td><td class="n">${p.a}</td><td class="n">${pct(p.ok, p.n)}</td></tr>`
        ).join('')}</tbody></table></div>`
      : `<p class="note">None: no photo in play is ${FAR.D} logits or more above its ${one} after ${FAR.N}+ answers.</p>`
  }</section>`;
  if (!L.length) {
    $v.innerHTML =
      head +
      `<p class="note">${SF.min > 1 ? `No photo with ${SF.min}+ answers yet.` : 'No answers yet.'}</p>` +
      (FH.length ? `<div class="adm-sgrid">${farCard}</div>` : '');
    bindStats();
    M.bind();
    return;
  }
  const ds = L.map(p => p.d).sort((a, b) => a - b),
    mean = a => a.reduce((t, x) => t + x, 0) / a.length,
    // Quantile q of a sorted list, linear between neighbours (the median at 0.5; core.js).
    qtl = quantile,
    median = a =>
      qtl(
        a.slice().sort((x, y) => x - y),
        0.5
      );
  const med = ds[Math.floor(ds.length / 2)],
    q1 = qtl(ds, 0.25),
    q3 = qtl(ds, 0.75),
    sd = Math.sqrt(mean(ds.map(x => (x - mean(ds)) ** 2)));
  // Histogram, 0.1 wide bins, stacked by view.
  const lo = Math.floor(ds[0] * 10),
    hi = Math.floor(ds[ds.length - 1] * 10),
    H = [];
  for (let b = lo; b <= hi; b++) H.push({b, v: {}});
  L.forEach(p => {
    const h = H[Math.floor(p.d * 10) - lo];
    h.v[p.lane] = (h.v[p.lane] || 0) + 1;
  });
  const hm = Math.max(...H.map(h => Object.values(h.v).reduce((t, x) => t + x, 0)));
  const group = key => {
    const O = {};
    L.forEach(p => (O[key(p)] = O[key(p)] || []).push(p));
    return O;
  };
  // A row's reading m: the median of its photos; a unit (off: its offset, ?stats=1 gd) reads for a typical photo of it,
  // its difficulty offset, the median when the sheet serves none. Hardest first.
  const rowsOf = (O, T, off) =>
    Object.entries(O)
      .map(([k, a]) => {
        const md = median(a.map(p => p.d)),
          o = off && off[k] && isFinite(off[k][0]) ? off[k][0] : null;
        return {
          k,
          t: T ? T[k] || k : k,
          a,
          md,
          o,
          m: o ?? md,
          n: a.reduce((t, p) => t + p.n, 0),
          ok: a.reduce((t, p) => t + p.ok, 0)
        };
      })
      .sort((a, b) => b.m - a.m);
  const V = rowsOf(
      group(p => p.lane),
      T.lanes
    ),
    S = rowsOf(
      group(p => p.src),
      T.srcs
    ),
    GN = rowsOf(
      group(p => p.u),
      null,
      M.off
    ),
    // A unit's reading, its raw values in the title.
    genRec = (r, short) =>
      recBadge(r.m, {
        short,
        of: `a typical photo of the ${one}`,
        raw: r.o != null ? `${one} offset` : `median difficulty of its ${r.a.length} photo${r.a.length === 1 ? '' : 's'} here`,
        more: r.o != null ? `median of its ${r.a.length} photo${r.a.length === 1 ? '' : 's'} here ${rawNum(r.md)}` : ''
      });
  // Dot strip scale: the spread of the photos shown, at least -1..+1.
  const x0 = Math.min(-1, Math.floor(ds[0] * 2) / 2),
    x1 = Math.max(1, Math.ceil(ds[ds.length - 1] * 2) / 2),
    X = d => ((100 * (d - x0)) / (x1 - x0)).toFixed(1) + '%';
  // One lane per view (the three zoom levels must not mix as photos add up): a dot per photo, its
  // size and strength growing with its answers (a pale small dot = a rough rating); the lane's median as a tick; from
  // BOX_MIN photos, a box (quartiles) and whiskers (the farthest photos within 1.5 boxes), behind the dots. Fewer photos
  // get no box: quartiles of 2-4 values would look more precise than they are.
  const BOX_MIN = 5,
    lanes = M.lanes.map(x => x[0]).filter(v => L.some(p => p.lane === v)),
    dot = p => {
      const k = Math.min(1, p.a / 10);
      return `<button type="button" class="v-${p.lane}" style="left:${X(p.d)};--s:${(7 + 5 * k).toFixed(1)}px;opacity:${(0.35 + 0.6 * k).toFixed(2)}"${M.attrs(p)} title="${esc(T.lanes[p.lane] || p.lane)} · recognised by ${recPct(p.d)} (difficulty ${rawNum(p.d)}) · ${p.a} answer${p.a === 1 ? '' : 's'}, ${pct(p.ok, p.n)} right"></button>`;
    },
    lane = (a, v) => {
      const P = a.filter(p => p.lane === v);
      if (!P.length) return `<span class="adm-strip"><b style="left:${X(0)}"></b></span>`;
      const d = P.map(p => p.d).sort((x, y) => x - y),
        med = qtl(d, 0.5);
      let box = '';
      if (d.length >= BOX_MIN) {
        const q1 = qtl(d, 0.25),
          q3 = qtl(d, 0.75),
          r = 1.5 * (q3 - q1),
          lo = d.find(x => x >= q1 - r),
          hi = d.filter(x => x <= q3 + r).pop();
        box = `<u style="left:${X(lo)};right:calc(100% - ${X(hi)})"></u><s class="v-${v}" style="left:${X(q1)};right:calc(100% - ${X(q3)})"></s>`;
      }
      return `<span class="adm-strip" title="${esc(T.lanes[v])}: median photo recognised by ${recPct(med)} (difficulty ${rawNum(med)}), ${P.length} photo${P.length === 1 ? '' : 's'}"><b style="left:${X(0)}"></b>${box}${P.map(dot).join('')}<i class="v-${v}" style="left:${X(med)}"></i></span>`;
    },
    strip = a => `<span class="adm-lanes">${lanes.map(v => lane(a, v)).join('')}</span>`;
  const table = (Rw, first) =>
    `<table class="adm-tbl"><thead><tr><th>${first}</th><th>Photos</th><th title="The median photo: starting players who recognise it without guessing">Recognised</th><th>Right</th></tr></thead><tbody>${Rw.map(r => `<tr><td>${esc(r.t)}</td><td class="n">${r.a.length}</td><td>${recBadge(r.m, {short: 1, of: 'the median photo', raw: 'median difficulty'})}</td><td>${pct(r.ok, r.n)}</td></tr>`).join('')}</tbody></table>`;
  // a subject with one view has nothing to tell its views apart by: no legend, no Views card
  const legend =
    lanes.length > 1 ? `<p class="adm-legend">${lanes.map(v => `<span><i class="v-${v}"></i>${T.lanes[v]}</span>`).join('')}</p>` : '';
  $v.innerHTML =
    head +
    kpis([
      ['Photos rated', L.length],
      ['Median photo, recognised by', recBadge(med, {short: 1, of: 'the median photo', raw: 'median difficulty'})],
      [
        'Middle half, recognised by',
        `<span title="${esc(`Half the photos are between ${recPct(q3)} and ${recPct(q1)}: difficulty ${rawNum(q1)} to ${rawNum(q3)} (quartiles), spread (SD) ${sd.toFixed(2)}`)}">${recOf(q3)}–${recPct(q1)}</span>`
      ],
      [`Hardest ${one}`, `${M.name(GN[0].k)} ${genRec(GN[0], 1)}`]
    ]) +
    `
    <div class="adm-sgrid">
    <section class="adm-scard"><h3>Distribution</h3><div class="adm-cols stack">${H.map(
      h =>
        `<div title="${esc(`Recognised by ${recOf((h.b + 1) / 10)}–${recPct(h.b / 10)} · difficulty ${rawNum(h.b / 10)} to ${rawNum((h.b + 1) / 10)}`)}">${lanes
          .filter(v => h.v[v])
          .map(v => `<i class="v-${v}" style="height:${(100 * h.v[v]) / hm}%"></i>`)
          .join('')}</div>`
    ).join('')}</div>
${recScale(lo / 10, (hi + 1) / 10)}
      <p class="adm-axis"><span>${recPct(lo / 10)}</span><span>easier · recognised by · harder</span><span>${recPct((hi + 1) / 10)}</span></p>${legend}</section>
    ${lanes.length > 1 ? `<section class="adm-scard"><h3>Views</h3>${table(V, 'View')}</section>` : ''}
    <section class="adm-scard"><h3>Sources</h3>${table(S, 'Source')}</section>
    <section class="adm-scard wide"><h3>${esc(Many)}</h3>${legend}<div class="adm-gstrips">${GN.map(r => `<div>${M.unit(r.k)}<span class="n">${genRec(r, 1)}</span>${strip(r.a)}</div>`).join('')}</div>
      ${recScale(x0, x1, 'strip')}<p class="adm-axis strip"><span>${recPct(x0)}</span><span>easier · recognised by · harder</span><span>${recPct(x1)}</span></p></section>
    ${farCard}
    </div>`;
  bindStats();
  M.bind();
}
