// Pure functions shared by the app (app.js), the admin (admin.js) and the tests (node --test tests/*.test.js).
// No DOM, no globals of the app: in the browser they become globals (classic script), in Node module.exports.
(function (root) {
  // The organisation and the app's name, in one place, so a fork can rename the app. Pages built by JS read ORG; the
  // static files (index.html, admin.html, privacy.html, manifest.webmanifest, tools/og/og.html, README.md, the docs) are
  // rewritten from it by tools/rename_app.py. The storage keys never depend on it (KEYS), so a fork renames the app
  // without moving any player's data.
  // The words of the organisation's course, as the players and the admin meet them, each a whole name without its
  // article (code writes "the " + ORG.course): course, the course; lecture, the coral lecture as a source (its notes,
  // groups, photos); lectureRef, the lecture as a reference names it (the data's lsrc lines start with it); fishPres,
  // the fish presentation (the fish families' look-alike lines start with it); list, slate and benthic, the survey's
  // coral list, its slate and its benthic slate; trainer, who teaches the course. A phrase not listed builds on ORG.short
  // ("At " + ORG.short + " or elsewhere"). The data's own values and the identifiers keep their words
  // (docs/decisions/2026-11-25-org-course-words.md). Flat, quoted values only: tools/rename_app.py reads this literal.
  const ORG = {
    short: 'IMR',
    name: 'Institute for Marine Research',
    app: 'IMR Reef ID',
    appShort: 'Reef ID',
    course: 'IMR course',
    lecture: 'IMR lecture',
    lectureRef: 'IMR Lecture 6',
    fishPres: 'IMR fish presentation',
    list: 'IMR list',
    slate: 'IMR slate',
    benthic: 'IMR benthic slate',
    trainer: 'IMR trainer'
  };
  // Storage keys (localStorage, sessionStorage): one app-wide prefix that names the app without the organisation, and is
  // distinct from other apps on the shared origin ppericard.github.io.
  //   reefid-<name>        stays on this device (sign-in record, caches, queues, the admin, the Lab);
  //   reefid-sync-<name>   travels with the player: progress files, the sheet's Data column (progress.js progData) and so
  //                        every device signed in to the account. What belongs to one group of organisms carries it:
  //                        reefid-sync-coral-progress now, reefid-sync-fish-progress beside it later.
  // A new key that should travel takes KEYS.SYNC; anything else stays on the device by default (nothing sent by mistake).
  const KEYS = {APP: 'reefid-', SYNC: 'reefid-sync-'};
  // rename-app: keep-begin
  // The key names before the app's rename (imr-coral-* travelled, the other imr-* stayed) and their new ones: exact names
  // first, then prefixes (ending in -). Read by tools/rename_app.py and, on the players' devices, by migrateKeys.
  const LEGACY_KEYS = [
    ['imr-coral-sync', 'reefid-account'],
    ['imr-coral-loaded', 'reefid-loaded'],
    ['imr-coral-progress', 'reefid-sync-coral-progress'],
    ['imr-coral-quiz', 'reefid-sync-coral-quiz'],
    ['imr-coral-intro', 'reefid-sync-coral-intro'],
    ['imr-coral-intro-offer', 'reefid-sync-coral-intro-offer'],
    ['imr-coral-reset', 'reefid-sync-coral-reset'],
    ['imr-coral-custom', 'reefid-sync-coral-custom'],
    ['imr-coral-rv', 'reefid-sync-coral-rv'],
    ['imr-coral-', 'reefid-sync-'],
    ['imr-', 'reefid-']
  ];
  // rename-app: keep-end
  // The new name of a key from before the rename, or null (a key that never had another name).
  const keyRename = k => {
    for (const [o, n] of LEGACY_KEYS) if (o.endsWith('-') ? k.startsWith(o) : k === o) return o.endsWith('-') ? n + k.slice(o.length) : n;
    return null;
  };
  // Its name before the rename (a travelling key only), for the sheet copies of withLegacy.
  const keyLegacy = k => {
    if (!k.startsWith(KEYS.SYNC)) return null;
    for (const [o, n] of LEGACY_KEYS) if (o.endsWith('-') ? k.startsWith(n) : k === n) return o.endsWith('-') ? o + k.slice(n.length) : o;
    return null;
  };
  // On a device, at start-up, before anything reads them (app.js and admin.js call it first): each old key moves to its
  // new name, unless the new one is already there (the new one is kept), then the old one goes. A key that cannot be
  // written (storage full) stays under its old name and is tried again at the next start. Returns the keys moved.
  function migrateKeys(s) {
    const old = [];
    try {
      for (let i = 0; i < s.length; i++) if (keyRename(s.key(i))) old.push(s.key(i));
    } catch (e) {}
    return old.filter(k => {
      try {
        const n = keyRename(k);
        if (s.getItem(n) === null) s.setItem(n, s.getItem(k));
        s.removeItem(k);
        return true;
      } catch (e) {
        return false;
      }
    });
  }
  // The name a key had before the rename, or null (any key: the reverse of keyRename; a name that never existed, e.g. a
  // key added since, gives a name nothing holds).
  const keyBefore = k => {
    for (const [o, n] of LEGACY_KEYS) if (n.endsWith('-') ? k.startsWith(n) : k === n) return n.endsWith('-') ? o + k.slice(n.length) : o;
    return null;
  };
  // A key's value read from a Storage, under its old name when the new one is absent: a key the migration could not
  // write (storage full) stays under its old name until a later start moves it, and the player's progress must not look
  // empty meanwhile. The app's and the admin's store.get read through it.
  function keyGet(s, k) {
    const v = s.getItem(k);
    if (v !== null) return v;
    const o = keyBefore(k);
    return o ? s.getItem(o) : null;
  }
  // Every key that travels with the player (KEYS.SYNC), from a Storage, as {name: value}: progress files, the sheet's
  // Data (progress.js progData). A travelling key still under its old name (a migration that could not write it yet)
  // counts under its new name, the new one winning: a save or a backup never leaves out a record whose move is pending.
  function travelData(s) {
    const raw = {};
    try {
      for (let i = 0; i < s.length; i++) {
        const k = s.key(i);
        if (k.startsWith(KEYS.SYNC) || (keyRename(k) || '').startsWith(KEYS.SYNC)) raw[k] = s.getItem(k);
      }
    } catch (e) {}
    return keysIn(raw);
  }
  // Keys to remove, with their old names (sign-out): a key left under its old name by a migration that could not write
  // it would otherwise sign the player back in at the next start, or hand their progress to the next player of the
  // device.
  const withOldNames = L => [...new Set(L.flatMap(k => [k, keyBefore(k)].filter(Boolean)))];
  // Both storages of this page (a page with storage blocked moves nothing).
  function migrateStorage() {
    try {
      return [...migrateKeys(localStorage), ...migrateKeys(sessionStorage)];
    } catch (e) {
      return [];
    }
  }
  // A player's data from the sheet or a progress file, which may hold the old names (an app from before the rename
  // saved it), the new ones, or both (withLegacy): with the new names only, the new one winning.
  function keysIn(d) {
    const out = {};
    if (!isObj(d)) return out;
    Object.keys(d).forEach(k => keyRename(k) || (out[k] = d[k]));
    Object.keys(d).forEach(k => {
      const n = keyRename(k);
      if (n && !(n in out)) out[n] = d[k];
    });
    return out;
  }
  // What the app sends to the sheet: the new names plus a copy under the old ones, while a device of the same player may
  // still run an app from before the rename (it reads only the old names: without them it would merge its progress with
  // an empty record and lose the saved one). LEGACY_SEND goes to false once every device has the renamed app (with the
  // domain move, docs/ROADMAP.md); the sheet script reads either name (tools/sync/Code.gs dataKey_).
  const LEGACY_SEND = true;
  function withLegacy(d) {
    const out = {...(d || {})};
    if (LEGACY_SEND)
      Object.keys(d || {}).forEach(k => {
        const o = keyLegacy(k);
        if (o) out[o] = d[k];
      });
    return out;
  }
  // Lighter saves (docs/ARCHITECTURE.md "Lighter saves on slow lines"; sync.js syncOnce, Code.gs doPost_): a
  // device that knows the saved copy at the revision it saves against sends only what changed since (dataDelta), and the
  // sheet rebuilds the whole copy from its own (dataPatch), keeping it only if it is exactly the copy the device holds
  // (dataSum, checked by both sides on the same spelling). A player's data is {key: the JSON text of its value}.
  const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const jsonOf = s => {
    if (typeof s !== 'string') return undefined;
    try {
      return JSON.parse(s);
    } catch (e) {
      return undefined;
    }
  };
  // A key's value in one spelling whatever the order of its keys: its JSON read and spelled with every object's keys sorted
  // (canon, below), a text that is not JSON as it is.
  const valCanon = s => {
    const v = jsonOf(s);
    return v === undefined ? 's' + String(s) : 'j' + canon(v);
  };
  // Two texts of one key that say the same (a copy the sheet rebuilt from a delta spells its keys in its own order).
  const sameText = (a, b) => a === b || (typeof a === 'string' && typeof b === 'string' && valCanon(a) === valCanon(b));
  // The checksum of a player's data: a 53-bit hash of every key and its value's canon (cyrb53), with its length.
  function dataSum(d) {
    const t = Object.keys(d || {})
      .sort()
      .map(k => JSON.stringify(k) + '=' + valCanon(d[k]))
      .join('\u0000');
    return hash53(t) + '.' + t.length.toString(36);
  }
  // A 53-bit hash of text t (cyrb53), in base 36.
  function hash53(t) {
    let h1 = 0xdeadbeef,
      h2 = 0x41c6ce57;
    for (let i = 0; i < t.length; i++) {
      const c = t.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761);
      h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  // The entries of object b that differ from a's, and a's that b has not: {p: the entries changed, d: the ones gone}.
  function entriesDelta(a, b) {
    const p = {},
      d = Object.keys(a).filter(u => !(u in b));
    Object.keys(b).forEach(u => JSON.stringify(a[u]) !== JSON.stringify(b[u]) && (p[u] = b[u]));
    return d.length ? {p, d} : {p};
  }
  // The fields of a record patched entry by entry in a light save (dataDelta deep), rather than sent whole with their
  // record: the photo memory (sm, the global level's record: ability.js stateMem), one entry per observation met, so a
  // save carries the few observations an answer moved, not the hundreds kept. Sent only to a script that rebuilds them
  // (DZ_SM_SHEET, rule D4).
  const DZ_DEEP = ['sm'];
  // What changed from base to now, key by key: null for a key gone, the new text for a key replaced, and for a key whose
  // value is an object on both sides (a subject's progress: one record per unit), {p: the entries changed, d: the ones
  // gone} when that is shorter than the text itself. deep: the fields of a record (DZ_DEEP) that go entry by entry when
  // they are objects on both sides and that is shorter: the record changed goes in p without them, and m: {unit: {field:
  // {p: the entries changed, d: the ones gone}}} says how to rebuild each from the base's. Without deep, or with no such
  // field in any record changed, the delta is the one of before, byte for byte.
  function dataDelta(base, now, deep) {
    const out = {};
    base = base || {};
    now = now || {};
    const D = Array.isArray(deep) ? deep : [];
    Object.keys(base).forEach(k => !(k in now) && (out[k] = null));
    Object.keys(now).forEach(k => {
      if (base[k] === now[k]) return;
      const a = jsonOf(base[k]),
        b = jsonOf(now[k]);
      if (plain(a) && plain(b)) {
        const o = entriesDelta(a, b),
          m = {};
        if (D.length)
          Object.keys(o.p).forEach(u => {
            const x = a[u],
              y = o.p[u];
            if (!plain(x) || !plain(y)) return;
            D.forEach(f => {
              if (!plain(x[f]) || !plain(y[f])) return;
              const e = entriesDelta(x[f], y[f]);
              if (JSON.stringify(e).length >= JSON.stringify(y[f]).length) return;
              if (!m[u]) ((m[u] = {}), (o.p[u] = {...y}));
              m[u][f] = e;
              delete o.p[u][f];
            });
          });
        if (Object.keys(m).length) o.m = m;
        if (JSON.stringify(o).length < String(now[k]).length) return void (out[k] = o);
      }
      out[k] = now[k];
    });
    return out;
  }
  // Object v with the entries patch e ({p, d}) applied, as a copy; null when e does not fit.
  function entriesPatch(v, e) {
    if (!plain(v) || !plain(e) || !plain(e.p) || !(e.d === undefined || Array.isArray(e.d))) return null;
    if (Object.keys(e.p).includes('__proto__')) return null;
    const out = {...v};
    (e.d || []).forEach(u => delete out[String(u)]);
    Object.keys(e.p).forEach(u => (out[u] = e.p[u]));
    return out;
  }
  // base with delta applied (dataDelta); null when the delta does not fit it (a patch on a key that is not an object; a
  // field rebuilt entry by entry, m, whose record is not in p, or whose base is not an object).
  function dataPatch(base, delta) {
    const out = {...(base || {})};
    if (!plain(delta)) return null;
    for (const k of Object.keys(delta)) {
      const x = delta[k];
      if (x === null) delete out[k];
      else if (typeof x === 'string') out[k] = x;
      else if (plain(x) && plain(x.p) && (x.d === undefined || Array.isArray(x.d)) && (x.m === undefined || plain(x.m))) {
        const was = jsonOf(out[k]),
          v = entriesPatch(was, x);
        if (!v) return null;
        for (const u of Object.keys(x.m || {})) {
          const F = x.m[u],
            rec = Object.prototype.hasOwnProperty.call(x.p, u) ? x.p[u] : null,
            old = Object.prototype.hasOwnProperty.call(was, u) ? was[u] : null;
          if (!plain(F) || !plain(rec) || !plain(old) || Object.keys(F).includes('__proto__')) return null;
          const r = {...rec};
          for (const f of Object.keys(F)) {
            const w = entriesPatch(Object.prototype.hasOwnProperty.call(old, f) ? old[f] : null, F[f]);
            if (!w) return null;
            r[f] = w;
          }
          v[u] = r;
        }
        out[k] = JSON.stringify(v);
      } else return null;
    }
    return out;
  }

  // The answer log's lean reply (docs/spec/sync.md "The lean answer log"; Code.gs answers_ with lean, admin.js leanOn):
  // the rows of the admin's readAnswers, column by column, each column in the shortest of a few spellings, so the reply
  // is about half the bytes and the admin gets back exactly the rows JSON would have given it (rowsUnpack). Generic: no
  // column is named, so a column added to the rows needs nothing here. A column is one of
  //   {p: gaps, v: column}    mostly null: the gaps between the values that are not null, then those values;
  //   {d: deltas}             whole numbers, none null, as the difference from the one before (the times);
  //   {s: 10|100|1000, r}     numbers (or null) that are whole once times s (seconds, expectations, abilities);
  //   {k: values, i: indexes} few distinct values (names, ids, units, modes), the most frequent first;
  //   {t: words, l: column, i: indexes}   texts of space-separated words (photos, choices): l each text's word count;
  //   {o: keys, c: [column]}  objects of plain values (the scoring record): one column per key, null where absent;
  //   {r: values}             anything else, as it is.
  // rowsPack(rows) → {f: 1, n, w, c: [column], l?: column of the row lengths when they differ}, null when the rows are
  // not arrays (the reply then keeps its rows).
  const LEAN_F = 1;
  const leanCell = x =>
    x === undefined || typeof x === 'function' || typeof x === 'symbol' || (typeof x === 'number' && !isFinite(x)) ? null : x === 0 ? 0 : x;
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  // The kept keys of an object as JSON writes it: its own keys whose value is written; null when the object cannot go in
  // an object column (no key left, a null value that would read as absent, a __proto__ key).
  const leanKeys = o => {
    const K = Object.keys(o).filter(k => {
      const v = o[k];
      return v !== undefined && typeof v !== 'function' && typeof v !== 'symbol';
    });
    return K.length && !K.includes('__proto__') && K.every(k => leanCell(o[k]) !== null) ? K : null;
  };
  // Values by how often they come, the most frequent first, and each one's index: {k, i}.
  function leanDict(V) {
    const C = new Map();
    for (const x of V) C.set(x, (C.get(x) || 0) + 1);
    const k = [...C.keys()].sort((a, b) => C.get(b) - C.get(a)),
      ix = new Map(k.map((x, j) => [x, j])),
      i = new Array(V.length);
    for (let j = 0; j < V.length; j++) i[j] = ix.get(V[j]);
    return {k, i};
  }
  function leanCol(V0) {
    const n = V0.length,
      V = new Array(n);
    let nul = 0,
      num = true,
      int = true,
      prim = true,
      str = true,
      space = false;
    for (let j = 0; j < n; j++) {
      const x = (V[j] = leanCell(V0[j]));
      if (x === null) {
        nul++;
        str = false;
        continue;
      }
      const t = typeof x;
      if (t !== 'number') num = int = false;
      else if (int && !Number.isSafeInteger(x)) int = false;
      if (t !== 'string') str = false;
      else if (!space && x.indexOf(' ') >= 0) space = true;
      if (t === 'object') prim = false;
    }
    if (nul * 2 > n) {
      const p = [],
        P = [];
      let last = -1;
      for (let j = 0; j < n; j++) if (V[j] !== null) (p.push(j - last - 1), P.push(V[j]), (last = j));
      return {p, v: leanCol(P)};
    }
    if (num && int) {
      if (!nul && n > 1) {
        const D = new Array(n);
        D[0] = V[0];
        for (let j = 1; j < n; j++) D[j] = V[j] - V[j - 1];
        if (D.every(Number.isSafeInteger) && JSON.stringify(D).length < 0.8 * JSON.stringify(V).length) return {d: D};
      }
      return {r: V};
    }
    if (num) {
      for (const s of [10, 100, 1000]) {
        const R = new Array(n);
        let j = 0;
        for (; j < n; j++) {
          const x = V[j];
          if (x === null) R[j] = null;
          else if (!Number.isSafeInteger((R[j] = Math.round(x * s))) || R[j] / s !== x) break;
        }
        if (j === n) return {s, r: R};
      }
      return {r: V};
    }
    if (prim) {
      const D = leanDict(V);
      // Texts too many to list whole (photos, choices) go word by word when that lists fewer.
      if (str && space && D.k.length >= 256) {
        const l = new Array(n),
          F = [];
        for (let j = 0; j < n; j++) {
          const W = V[j].split(' ');
          l[j] = W.length;
          for (const w of W) F.push(w);
        }
        const T = leanDict(F);
        if (T.k.length < D.k.length) return {t: T.k, l: leanCol(l), i: T.i};
      }
      return D.k.length * 2 <= n || D.k.length < 64 ? D : {r: V};
    }
    const KS = V.map(x => (x === null ? [] : plain(x) ? leanKeys(x) : null)),
      o = KS.every(Boolean) ? leanOrder(KS) : null;
    return o ? {o, c: o.map(k => leanCol(V.map(x => (x !== null && own(x, k) ? x[k] : null))))} : {r: V};
  }
  // One order of the keys that keeps each object's own (so every object comes back with its keys in its order), the
  // first seen first where nothing decides; null when the objects disagree (an object column is then not used).
  function leanOrder(KS) {
    const seen = [],
      after = new Map(),
      before = new Map();
    KS.forEach(K =>
      K.forEach((k, i) => {
        if (!after.has(k)) (seen.push(k), after.set(k, new Set()), before.set(k, 0));
        const p = K[i - 1];
        if (i && !after.get(p).has(k)) (after.get(p).add(k), before.set(k, before.get(k) + 1));
      })
    );
    const o = [];
    for (let left = seen.slice(); left.length;) {
      const k = left.find(x => !before.get(x));
      if (k === undefined) return null;
      o.push(k);
      left.splice(left.indexOf(k), 1);
      after.get(k).forEach(x => before.set(x, before.get(x) - 1));
    }
    return o;
  }
  function rowsPack(rows) {
    if (!Array.isArray(rows) || !rows.every(Array.isArray)) return null;
    const n = rows.length,
      w = rows.reduce((m, r) => Math.max(m, r.length), 0),
      out = {f: LEAN_F, n, w, c: []};
    for (let j = 0; j < w; j++) out.c.push(leanCol(rows.map(r => (j < r.length ? r[j] : null))));
    if (rows.some(r => r.length !== w)) out.l = leanCol(rows.map(r => r.length));
    return out;
  }
  // One column back (rowsPack), n values; throws on a spelling it does not know.
  function leanOut(c, n) {
    if (!plain(c)) throw new Error('lean column');
    if (c.p) {
      const out = new Array(n).fill(null),
        P = leanOut(c.v, c.p.length);
      let i = -1;
      for (let j = 0; j < c.p.length; j++) out[(i += c.p[j] + 1)] = P[j];
      return out;
    }
    if (c.d) {
      let a = 0;
      return c.d.map(x => (a += x));
    }
    if (c.s) return c.r.map(x => (x === null ? null : x / c.s));
    if (c.r) return c.r;
    if (c.t) {
      const L = leanOut(c.l, n),
        out = new Array(n);
      let k = 0;
      for (let i = 0; i < n; i++) {
        let s = c.t[c.i[k++]];
        for (let j = 1; j < L[i]; j++) s += ' ' + c.t[c.i[k++]];
        out[i] = s;
      }
      return out;
    }
    if (c.k) return c.i.map(x => c.k[x]);
    if (c.o) {
      const S = c.c.map(x => leanOut(x, n)),
        out = new Array(n);
      for (let i = 0; i < n; i++) {
        let o = null;
        for (let j = 0; j < c.o.length; j++) if (S[j][i] !== null) (o = o || {})[c.o[j]] = S[j][i];
        out[i] = o;
      }
      return out;
    }
    throw new Error('lean column');
  }
  // The rows of a lean reply (rowsPack), exactly as JSON would have given them; throws on a reply it cannot read (another
  // spelling version f, a column of another length).
  function rowsUnpack(L) {
    if (!plain(L) || L.f !== LEAN_F || !Array.isArray(L.c) || L.c.length !== L.w) throw new Error('lean reply');
    const n = L.n,
      C = L.c.map(c => leanOut(c, n)),
      ln = L.l ? leanOut(L.l, n) : null,
      rows = new Array(n);
    if (C.some(c => c.length !== n)) throw new Error('lean reply');
    for (let i = 0; i < n; i++) {
      const w = ln ? ln[i] : L.w,
        r = new Array(w);
      for (let j = 0; j < w; j++) r[j] = C[j][i];
      rows[i] = r;
    }
    return rows;
  }

  // Subjects (docs/spec/subjects.md "The registry", which describes every field; docs/ARCHITECTURE.md "Subjects"): what
  // the game teaches, one record each. The engine (model.js, quiz.js, progress.js) works on the current subject (app.js
  // SUBJ: its units, their records app.js GX, its progress P and quiz settings Q under its own keys) and never names
  // one: everything a subject differs in is a field here or a function of app.js UNITS, and a field one subject alone
  // holds is a declared feature (rule S1, tests/subject-neutral.test.js). FISH_RENAMED: the fish's old IMR entry ids
  // (t01) to the book's families, read through SUBJECTS renamed (docs/spec/fish.md "The game's units: families, genera,
  // species"; tests/fishrename.test.js).
  const FISH_RENAMED = {
    ids: {
      't01': 'f:Damselfishes',
      't02': 'f:Butterflyfishes',
      't03': 'f:Angelfishes',
      't04': 'f:Spadefishes',
      't05': 'f:MoorishIdol',
      't06': 'f:Surgeonfishes',
      't07': 'f:Rabbitfishes',
      't08': 'f:Parrotfishes',
      't09': 'f:Wrasses',
      't10': 'f:Snappers',
      't11': 'f:Emperors',
      't12': 'f:CoralBreams',
      't13': 'f:Groupers',
      't14': 'f:Sweetlips',
      't15': 'f:Anthias',
      't16': 'f:Fusiliers',
      't17': 'f:Boxfishes',
      't18': 'f:Goatfishes',
      't19': 'f:Triggerfishes',
      't20': 'f:Puffers',
      't21': 'f:Filefishes',
      't22': 'f:Lionfishes',
      't23': 'f:Soldierfishes',
      't24': 'f:Cardinalfishes',
      't25': 'f:Squirrelfishes',
      't26': 'f:Lizardfishes',
      't27': 'f:Sandperches',
      't28': 'f:Barracudas',
      't29': 'f:Jacks',
      't42': 'f:Morays',
      't43': 'f:GardenEels',
      't44': 'f:Stingrays',
      't45': 'f:Scorpionfishes',
      't46': 'f:Pipefishes',
      't47': 'f:Frogfishes',
      't48': 'f:GhostPipefishes',
      't49': 'f:SnakeEels',
      't50': 'f:Porcupinefishes',
      't51': 'f:WhaleSharks',
      't52': 'f:Stonefishes',
      't54': 'f:Dragonets',
      't57': 'f:SeaMoths',
      't58': 'f:Jawfishes',
      't59': 'f:FlyingGurnards',
      't60': 'f:Threshersharks',
      't61': 'f:Stargazers',
      't63': 'f:RequiemSharks'
    },
    split: {
      't13': {'Diploprion': 'f:Soapfishes'},
      't46': {'Hippocampus': 'f:Seahorses'},
      't52': {'Ablabys': 'f:Waspfishes', 'Paracentropogon': 'f:Waspfishes'}
    },
    names: {
      'f:Damselfishes': 'Damselfishes',
      'f:Butterflyfishes': 'Butterflyfishes',
      'f:Angelfishes': 'Angelfishes',
      'f:Spadefishes': 'Spadefishes',
      'f:MoorishIdol': 'Moorish Idol',
      'f:Surgeonfishes': 'Surgeonfishes',
      'f:Rabbitfishes': 'Rabbitfishes',
      'f:Parrotfishes': 'Parrotfishes',
      'f:Wrasses': 'Wrasses',
      'f:Snappers': 'Snappers',
      'f:Emperors': 'Emperors',
      'f:CoralBreams': 'Coral Breams',
      'f:Groupers': 'Groupers',
      'f:Soapfishes': 'Soapfishes',
      'f:Sweetlips': 'Sweetlips',
      'f:Anthias': 'Anthias',
      'f:Fusiliers': 'Fusiliers',
      'f:Boxfishes': 'Boxfishes',
      'f:Goatfishes': 'Goatfishes',
      'f:Triggerfishes': 'Triggerfishes',
      'f:Puffers': 'Puffers',
      'f:Filefishes': 'Filefishes',
      'f:Lionfishes': 'Lionfishes',
      'f:Soldierfishes': 'Soldierfishes',
      'f:Cardinalfishes': 'Cardinalfishes',
      'f:Squirrelfishes': 'Squirrelfishes',
      'f:Lizardfishes': 'Lizardfishes',
      'f:Sandperches': 'Sandperches',
      'f:Barracudas': 'Barracudas',
      'f:Jacks': 'Jacks',
      'f:Morays': 'Morays',
      'f:GardenEels': 'Garden Eels',
      'f:Stingrays': 'Stingrays',
      'f:Scorpionfishes': 'Scorpionfishes',
      'f:Pipefishes': 'Pipefishes',
      'f:Seahorses': 'Seahorses',
      'f:Frogfishes': 'Frogfishes',
      'f:GhostPipefishes': 'Ghost Pipefishes',
      'f:SnakeEels': 'Snake Eels',
      'f:Porcupinefishes': 'Porcupinefishes',
      'f:WhaleSharks': 'Whale Sharks',
      'f:Stonefishes': 'Stonefishes',
      'f:Waspfishes': 'Waspfishes',
      'f:Dragonets': 'Dragonets',
      'f:SeaMoths': 'Sea Moths',
      'f:Jawfishes': 'Jawfishes',
      'f:FlyingGurnards': 'Flying Gurnards',
      'f:Threshersharks': 'Thresher sharks',
      'f:Stargazers': 'Stargazers',
      'f:RequiemSharks': 'Requiem Sharks'
    }
  };
  // The circle thresholds of the tree subjects (SUBJECTS gate; app.js treeGate): circle 3 at circle 1's Entries component
  // 55%, which simulated players reach at a 50% plain mean (docs/LEARNING.md "Fish: the global score, built"); without
  // that score, the plain mean.
  const TREE_GATE = {c3: {entries: 0.55, mean: 0.5}};
  // The constants of the tree subjects' global score (SUBJECTS score; core.js treeScore; docs/LEARNING.md "Fish: the
  // global score, built"): the trunk's share (entries), the common and scientific names' blend (a, b), the genus credit
  // (half) and the display's power (pow). One set for every subject with a score tree (rule S1): the fish's, which the
  // sea slugs take with their genera on the trunk (docs/decisions/2026-12-04-seaslug-score-tree-core.md).
  const TREE_SCORE = {entries: 0.25, a: 11 / 15, b: 0.8, half: 0.5, pow: 0.5};
  // The Learn and Practice pages the tree subjects do not have yet, each with its reason (SUBJECTS closed): the plan that
  // opens them is docs/reviews/2026-11-19-modes-every-subject.md.
  const CLOSED_TREE = {};
  // The rubric a tree subject's photos are judged on (judging/*.md "Tags"), declared by each subject in its admin part
  // (SUBJECTS admin.tags) and read by the admin in one place (admin.js tagWords, tagRows, tagFlags). A photo's code is its
  // seven tags by position, 0-6, then its flags' letters; each position and the flags is a list of
  // [value, label, words, more]: the label on the Tags row's button, words how a photo's tags say it ('' for a value that
  // makes no photo harder: its good views), more {tip: the button's tooltip, full: the words the Candidates' judged line
  // says where the short line says none, said: a value the tools write that no button offers}. phase is the phase row. What
  // every subject shares is written once here (the count and its words take the subject's noun: one, many); the subject
  // declares what differs: own[0] (the views), own[2] (the light) and own.flags (the ones Pierre may set). names, each
  // position's name on its Tags row.
  const treeRubric = (one, many, own) => ({
    names: ['View', 'Whole', 'Light', 'Colour loss', 'Clarity', 'Size', 'Count'],
    0: own[0],
    1: [
      ['1', 'Whole'],
      ['0', 'Partial', 'partial']
    ],
    2: own[2],
    3: [
      ['0', 'No loss'],
      ['1', 'Slight', 'slight colour loss'],
      ['2', 'Strong', 'strong colour loss'],
      ['3', 'Mono', 'monochrome']
    ],
    4: [
      ['s', 'Sharp'],
      ['m', 'Soft', 'soft'],
      ['b', 'Blurred', 'blurred']
    ],
    5: [
      ['l', 'Large', '', {full: 'large'}],
      ['m', 'Medium', '', {full: 'medium'}],
      ['s', 'Small', 'small']
    ],
    // The labels say the problem is several species on one photo; the codes are judging/FISH.md's. Other species in two: o in
    // play, k out of play (rule P3); the legacy m (not sorted yet: as k) is read, never offered.
    6: [
      ['1', `One ${one}`, '', {tip: `One ${one} (others, if any, tiny and far)`}],
      ['s', 'Same species', 'several of its kind', {tip: `Several ${many} of the same species, the subject obvious (a pair, a school)`}],
      [
        'o',
        'Other species, no risk',
        'other species in view, no confusion',
        {tip: "Other species in view, none could be taken for the subject at the game's level (stays in play)"}
      ],
      [
        'k',
        'Other species, confusable',
        'other species in view, confusable',
        {tip: 'Other species in view, one could be taken for the subject (on a photo in play: out of play, rule P3)'}
      ],
      [
        'x',
        'Unclear',
        'subject not obvious',
        {tip: `Unclear: which ${one} is asked about is not obvious (on a photo in play: out of play)`}
      ],
      ['m', '', 'other species in view, not sorted', {said: true}]
    ],
    // Watermark (w: a visible watermark or text on the photo): Home skips the photo, the games keep it; his tap sets it or
    // takes it off like any tag. a, p and r are the tools' (the tool adds p and r itself).
    flags: [
      ...own.flags,
      ['a', '', 'out of water or a screen', {said: true}],
      ['p', '', '', {full: 'phase entry', said: true}],
      ['r', '', '', {full: 'reference photo', said: true}]
    ],
    // The IMR phase words (judging/FISH.md "phase"), '' = none (an adult, or a juvenile, which is the j flag).
    phase: [
      ['', 'No phase'],
      ['subadult', 'Subadult'],
      ['intermediate', 'Intermediate'],
      ['terminal', 'Terminal'],
      ['female', 'Female'],
      ['male', 'Male']
    ]
  });
  // The instance's course file (REE-294 (b); tools/instance.json layer.course): the references of the lecture's photos,
  // {course, cmp}, served beside data.json. Its readers lay it on data.json when data.json lacks them (core.js withCourse).
  const COURSE_FILE = 'instances/imr/course.json';
  const SUBJECTS = [
    {
      id: 'coral',
      dev: '',
      base: ['base', 'pending'],
      name: 'Corals',
      icon: '<path d="M12 21v-7M12 14c-3 0-5-2-5-5V6M12 14c3 0 5-2 5-5V4M7 9 4.5 7M17 8l2.5-2M12 14V9M12 9l-2-2.5M12 9l2-3"/>',
      one: 'genus',
      many: 'genera',
      what: 'Coral',
      // several: the report dialog's reason for a photo with more than one of them in frame (sync.js REP_WHY, "Several corals").
      several: 'corals',
      card: 'genus',
      lecture: `the ${ORG.short} coral lecture`,
      pv: '',
      hash: 'coral/',
      zoom: 'the corallites, the detail that often tells look-alikes apart',
      views: [
        ['wide', 'Colony'],
        ['medium', 'Close-up'],
        ['macro', 'Corallites']
      ],
      optin: ['bon'],
      rank: 'genus',
      flat: true,
      // Switched to the id scheme (docs/reviews/2026-11-23-one-id-scheme.md §3 step 6c, as the sea slugs' 6a and the fish's 6b):
      // its units are spelt coral:genus:Acropora in the app, its stores and the sheet's computing; its alias table is ID_ALIASES
      // (core.js idUp: a flat subject's old ids are its bare names, the key a capitalised word), which every old id goes through
      // (unitIn: renameUnits, renameLogEntry; the sheet's idKept). No old entry to rename: ids stays {}. Its content files keep
      // the bare names until the builders move (idsOfFile reads them as the scheme's: core.js idsFlat), its addresses keep their
      // prefix and the bare name (coral/learn/genus/Acropora: routeOut, routeIn translate).
      renamed: {ids: {}, scheme: true},
      replay: true,
      offsets: true,
      anonBase: true,
      // (the course file: the lecture's photos are game photos too, laid on data.json when it lacks them: POOLS slots)
      pool: {files: ['data.json', 'curation.json', COURSE_FILE], of: 'slots'},
      ach: true,
      // Its achievements (core.js ACH; a function: the list is defined below) and whether its answers keep the feats of the
      // shared record (runs, corallites, hard photos: progress.js achAfter).
      achs: () => ACH,
      achFeats: true,
      board: true,
      // Its Analyses report (admin Analyses, tools/analyses.js; one per subject, refitted every 1000 of its answers).
      // photos: its photos' features, read by What makes a photo hard (analysis.js photoMeta).
      analyses: {photos: true},
      // basics: Coral basics (proto/basics.js), step 0 of the Learn path. Its record stays on the device (subjDev 'basics':
      // reefid-basics, cleared with the progress at sign-out) and its done feat is in the synced achievements record
      // (basics.feat), read by app.js basicsDone; a subject whose pages hold no 'basics' has none.
      // Every game mode opens to every subject (Pierre, 2026-11-19, Q437): a Learn or Practice page a subject lacks is
      // named in its `closed` with the reason, the one place that says why (tests/subjects.test.js).
      pages: ['basics', 'units', 'sheet', 'cmp', 'quiz', 'quiz-custom', 'quiz-duel', 'pairs'],
      closed: {},
      basics: {feat: '_basics'},
      // The text slots its content editor may edit on a genus sheet (docs/ARCHITECTURE.md "The content editor's edits"),
      // laid over data.json by contentApply: one rank, the genus, its records in data.json gen and x.gen, by name.
      // lsrc/<other genus> is one look-alike line, at the pairs the base holds only (a new pair is structure). ap/<other
      // genus> is one tell-apart line, the fish's "Tell apart" (fish.json apart): the words that describe the other genus,
      // as tools/apply_coral_apart.py writes them, at the pairs that have one only (a pair without a line gets one in
      // tools/coral_apart.json, with its sources: rule C2); cite: the edit's source joins the line's own (apsrc), which
      // the quiz feedback and the Compare page show with it (quiz.js pairLine; REE-61). keep: hidden, the field stays
      // empty ([] or ''), as every genus record holds it (contentPut).
      content: {
        genus: {
          at: ['gen', 'x.gen'],
          slots: [
            {k: 'plain', n: 'Plain words', t: 'text'},
            {k: 'qt', n: 'ID tips', t: 'list'},
            {k: 'mn', n: 'Mnemonic', t: 'text', imr: 1},
            {k: 'imr', n: `${ORG.lecture} notes`, t: 'list', imr: 1, keep: 1},
            {k: 'sum', n: 'Summary', t: 'text', keep: 1},
            {k: 'crit', n: 'Coral ID Key criteria', t: 'list', keep: 1},
            {k: 'lsrc', n: 'Look-alike', t: 'text', map: 1},
            {k: 'ap', n: 'Tell apart', t: 'text', map: 1, cite: 'apsrc'},
            {k: 'check', n: `To check with an ${ORG.trainer}`, t: 'text'},
            {k: 'info', n: 'Other sources', t: 'list'}
          ]
        }
      },
      // The structure its content editor may change: its look-alike pairs between genera (look: a list of genus names;
      // the pair key a|b, v 1 or null), laid over data.json by structApply (genStructure); no circles. hold: the
      // withdrawals the ★ rule refuses (starHold, rule L5), never applied, shown as held on the admin's pages. A change
      // replays every player's progress (structStamp).
      structure: {
        pairs: {rank: 'genus', slot: 'look', hold: (R, P) => starHold(R, P), held: '★ rule'},
        apply: (R, X) => genStructure(R, X)
      },
      // The units its replay reads (core.js replayProgress gen: each genus's look-alikes and family), from data.json (gen
      // and x.gen): what the sheet builds its coral replay from under the structure in force (Code.gs subjRpl_, gen_).
      // It stays the subject of the sheet's unprefixed rv and replay (replay), never one of replayedSubjects. tab: the
      // sheet's tab of its replay records (Code.gs rplTab_), named before there was another subject; the others' take
      // "Replayed <name>".
      replayed: {gen: d => genLooks(d), tab: 'Replayed'},
      progress: ['slate', 'photos', 'groups'],
      // It asks the first-launch question (core.js MEMBER: the IMR membership question, the same for every subject that
      // has IMR content: member). opts: the words of the answers the former level question stored, [answer, line] per
      // CHOICE.opts id, which the admin still shows for the records that hold them.
      start: {
        member: true,
        opts: {
          new: ['I’m new to corals', 'Start from scratch: the app shows you the basics first.'],
          imr: [`I had the ${ORG.short} coral course`, `You have met the genera in the ${ORG.lecture}.`],
          know: ['I know corals well', `At ${ORG.short} or elsewhere: you can already name many genera.`]
        }
      },
      // The admin's part (one subject switch for the whole admin, its address prefix the subject's hash): cur, its part
      // of curation.json ('' = the top level); pages, the admin pages it has (null = every page; a page covers the
      // addresses under it); origins, where its photos come from, [key, name, short name] in the order of the photo
      // pages' filter chips (admin.js fbar, origin); csrc, the sources of its Candidates swiper; todo, the sections of its
      // To do (admin.js renderTriage) besides those every subject has: rule (out of the presence rule), sa (share-alike),
      // poor (Featured but rated Poor), sug (the judging agent's suggestions), and photos (a subject with its own part of
      // curation.json: its photo work as counts that open its pages, in All only). obs: its word for an observation, the
      // one concept a colony is for the corals (rule L3), so the same word on every side; cell: what its photo caps
      // count, the genus × view cells.
      admin: {
        cur: '',
        pages: null,
        todo: ['rule', 'sa', 'poor', 'sug'],
        obs: 'Observations',
        cell: 'genus × view cells',
        origins: [
          ['imr', ORG.lecture, ORG.short],
          ['own', 'Pierre', 'Pierre'],
          ['dauin', 'iNat Dauin', 'Dauin'],
          ['ph', 'iNat Philippines', 'PH'],
          ['world', 'iNat elsewhere', 'World']
        ],
        csrc: ['own', 'dauin', 'ph']
      }
    },
    {
      id: 'fish',
      dev: 'fish-',
      base: ['fbase', 'fpending'],
      name: 'Fish',
      icon: '<path d="M3 12c3-5 9-6.5 13-3.5L21 5v14l-5-3.5C12 18.5 6 17 3 12z"/><circle cx="8" cy="11" r=".9" fill="currentColor"/>',
      one: 'family',
      many: 'families',
      what: 'Fish',
      several: 'fish species',
      card: 'fish',
      lecture: `the ${ORG.fishPres}`,
      pv: 'fish.',
      hash: 'fish/',
      zoom: 'the markings and the fins',
      // A word a typed name may leave out (core.js treeTypeNames): "trigger" for Triggerfish.
      typeDrop: 'fish',
      // Out of beta (no beta label) and open to every player, signed out included (docs/ARCHITECTURE.md "Subjects").
      // 'group' would close it to its group again (the sheet keeps the Groups tab's rows).
      open: 'all',
      views: [['wide', 'Photo']],
      // sci: the scientific genera (app.js treeGenera, docs/FISH_PATH.md "Levels"). beyond: circle 3, the families beyond
      // the IMR course, on the path and in the % but opened by the player's choice (app.js UNITS fish opens). A stored
      // c2 / c3 choice (the old opt-in sets) is never read: a "no" to that old offer is not taken for this one. sp: the
      // species by their common names, on unless turned off on the What I learn card (app.js UNITS fish learn).
      optin: ['sci', 'beyond', 'sp'],
      // family: a family of the book (f:Damselfishes); the IMR course is a tag.
      rank: 'family',
      // Its species by their common names (step 1) and by their scientific names (step 2; docs/reviews/2026-11-18-species-
      // step2-plan.md §2.2): two independent trees, each its own units (LEVELS cn, sci).
      names: ['cn', 'sci'],
      // Switched to the id scheme (docs/reviews/2026-11-23-one-id-scheme.md §3 step 6b, as the sea slugs' step 6a): its units are
      // spelt subject:rank:Key (fish:family:Damselfishes, fish:genus:Naso, fish:species:s091, fish:sciname:s091) in the app, its
      // stores and the sheet's computing. The old IMR entries' table stays in front of it (core.js unitIn: renamedId, then the
      // alias table idUp: t01 → f:Damselfishes → fish:family:Damselfishes), so an entry of the first course still reaches its
      // family. FISH_RENAMED itself stays as it was (treeGen reads the entries' families from it).
      renamed: {...FISH_RENAMED, scheme: true},
      replay: false,
      // Its progress replayed by the sheet from its own answers (docs/LEARNING.md "Fish: the progress replayed from the
      // answer log"; Code.gs replay_ per subject), served beside the corals' replay (replays: {fish: ...}) to an app that
      // asks for it. replay stays the corals': the subject the sheet rates photos and counts confusions from (each
      // subject's opening hold is its own: sync.js holdAdopt). gen: the replay's units, from fish.json. rvs: its own rules versions (FISH_RVS, rvsOf), so a change to its
      // replay never replays the corals. No floor: the log is the only reference, a fish bar may go down.
      // tree: its leaderboard's tree as the sheet makes it (treeBoardTree; Code.gs subjRpl_, board_). vars: the variant
      // table its replay reads (treeVarTable; Code.gs subjVar_), so the sheet takes a learned mark away when a variant
      // group has no right answer (rule D8).
      replayed: {
        gen: F => treeReplayGen(F),
        rvs: () => FISH_RVS,
        tree: F => treeBoardTree(F),
        vars: (F, Fs, S) => treeVarTable(F, Fs, S)
      },
      pool: {files: ['fish.json', 'fish-photos.json', 'fish-game.json', 'curation.json'], of: 'entries', as: ['f', 'ph', 'gm', 'cur']},
      // The app reads its pooled statistics (rule D4): photo ratings, unit offsets and pair counts at the rank asked, so its
      // draw, traps and look-alikes follow its players' answers. Its photo memory and format offsets stay the prior and
      // none (model.js pmem, pfmt), and its replay reads no pooled number: a row carries the scoring record it was scored
      // with.
      stats: true,
      // Its own achievements (FISH_ACH), in the shared record under ids of their own, never counted in the corals'.
      ach: true,
      achs: () => FISH_ACH,
      // Its own leaderboard (one per subject, no merged ranking): by its %, then its Elo (Code.gs board_ &s=fish;
      // progress.js loadBoard).
      board: true,
      // Its Analyses report: its units are what the questions ask, families and scientific genera (one, many: the
      // admin's words for them). photos 'judged': What makes a photo hard reads its photos' judged ease, phase and framing
      // (analysis.js photoMetaFish, from fish-game.json).
      analyses: {photos: 'judged', one: 'family or genus', many: 'families and genera'},
      // Its global score (docs/FISH_PATH.md "My progress (fish)"): treeScore over its tree (app.js UNITS fish tree), shown
      // as its headline % (model.js headPct) with its components (My progress's bars). The one switch: without it the
      // headline is the families' mean (progPct), and the rules that read it follow (app.js treeGate).
      score: TREE_SCORE,
      // Reference-level photos first in the draw, never only them; the judged ease's prior at the shared weight
      // (CALIB.ease). u 0.25: an unanswered photo's prior trusted to 0.5 logit, the photos' own spread around their unit
      // (0.5 squared); pool 30, a species' candidate cap, so a pool of 1,000 photos favours its easy ones as a pool of 30
      // does (docs/LEARNING.md "The fish draw in big pools", tools/fish_draw_sim.js).
      calib: {ref: 3, early: 1.5, u: 0.25, pool: 30},
      gate: TREE_GATE,
      // basics: Fish basics (proto/fishbasics.js), step 0 of the Learn path, with its own record (reefid-fish-basics)
      // and done feat. quiz-duel: the Duel tab on its look-alike pairs (app.js UNITS pairs).
      pages: ['basics', 'units', 'sheet', 'cmp', 'quiz', 'quiz-custom', 'quiz-duel', 'pairs'],
      closed: CLOSED_TREE,
      basics: {feat: '_fbasics'},
      // Its sheets (learn.js viewTreeSheet; docs/reviews/2026-11-05-fish-sheets-study.md, option B): one per family of the
      // identification key, genus and species, each in its address's word with the prefix of its id (fish.json ids
      // f:Damselfishes, g:Chromis; a species by its name, s:Chromis ternatensis): #fish/learn/genus/Chromis.
      sheets: {family: 'f:', genus: 'g:', species: 's:'},
      // The text slots its content editor may edit on each rank's sheets (docs/ARCHITECTURE.md "The content editor's
      // edits"), laid over fish.json by contentApply: at, where the rank's records sit in the built file (a list of records
      // with an id, or a map by id); each slot k, its name in curation.json (a field of the record; a.b, a field inside
      // one; with rows or map, k/<other id> is one line of a keyed field, [[id, text]] or {id: text}, at the ids the base
      // holds only: a new id would be a new pair, which is structure); t, its type (text, one string; list, a list of
      // strings replaced whole); n, its name on the admin's pages; imr, the IMR's own words (their label stays); f, the
      // record's field when it is not k (a wink family's note is its surprise card's line).
      content: {
        family: {
          at: 'families',
          slots: [
            {k: 'cues', n: 'ID tips', t: 'list', imr: 1},
            {k: 'phase', n: 'Phases', t: 'list', imr: 1},
            {k: 'look', n: 'Look-alike', t: 'text', rows: 1},
            {k: 'marks', n: 'ID marks', t: 'list'},
            {k: 'life', n: 'Behaviour, habitat, size', t: 'list'},
            {k: 'apart', n: 'Tell apart', t: 'text', map: 1},
            {k: 'juv.note', n: 'Juveniles', t: 'text'},
            {k: 'note', n: 'Note', t: 'text', f: 'enote'}
          ]
        },
        genus: {
          at: 'genera',
          slots: [
            {k: 'cues', n: 'ID tips', t: 'list', imr: 1},
            {k: 'note', n: 'Note', t: 'text', f: 'enote'}
          ]
        },
        species: {at: 'species', slots: [{k: 'note', n: 'Note', t: 'text', f: 'enote'}]}
      },
      // The structure its content editor may change, laid over fish.json by structApply before the text slots: circle,
      // the rank whose records carry a circle (of: the circles; null in curation.json: in no circle, off the game) and
      // pairs, the rank whose look-alikes are declared (the pair key a|b, v 1 or null) in its rows slot (look: [[other id,
      // words]]). apply: the records written from the circles and pairs in force (treeStructure: a family's circle onto
      // its teaching nodes, genera and species, start kept to circle 1). A change replays every player's progress
      // (structStamp).
      structure: {
        circle: {rank: 'family', of: [1, 2, 3]},
        pairs: {rank: 'family', slot: 'look'},
        apply: (F, X) => treeStructure(F, X)
      },
      progress: ['photos'],
      // It asks the first-launch question too (docs/FISH_PATH.md "The fish welcome question and the IMR answer"): the
      // coral subject's twin, the same words of stored answers (opts).
      start: {
        member: true,
        opts: {
          new: ['I’m new to reef fish', 'Start from scratch: the basics first, then a few easy families.'],
          imr: [`I’m at ${ORG.short} (Research Assistant programme)`, `You are learning the ${ORG.short} survey families.`],
          know: ['I know reef fish well', 'A diver or a guide: you can already name many families.']
        }
      },
      // The pages not about one subject (reports, errors, players) and its own (docs/ROADMAP.md "Admin for every
      // subject"). origins: no IMR photos for fish, iNaturalist only: Pierre's own, then by place.
      admin: {
        cur: 'fish',
        // files: the public files the admin reads its units and photos from (admin.js unitReg; the app's UNITS get): f,
        // its tree; ph, its first photos (none for a subject without); gm, its game photos; cand, its candidate photos
        // (admin.js fishLoad: Photos › Tree's tools, Candidates).
        files: {f: 'fish.json', ph: 'fish-photos.json', gm: 'fish-game.json', cand: 'data/fish-cand.json'},
        // autosort: the fish auto-sort writes its part at each admin load (admin.js fishAutoRun, autosort.js fishRun),
        // the candidates judged sure that the game does not take in by itself.
        autosort: true,
        // circles: the words the admin's Tree names each circle in, beside its number (admin-content.js circleLab): the
        // players' own, "the IMR course's families", "the family that opens right after the IMR course's" and "the
        // families beyond the IMR course" (docs/spec/fish.md "Circles"). A circle with no words is its number alone.
        circles: {1: ORG.course, 2: 'After the course', 3: 'Beyond the course'},
        // tags: its rubric (judging/FISH.md "Tags"), as treeRubric lays it out: its views (the profile is the good one: said
        // by the judged line only), its light, and the flags Pierre may set (the tool adds p and r itself).
        tags: treeRubric('fish', 'fish', {
          0: [
            ['p', 'Profile', '', {full: 'profile'}],
            ['o', 'Oblique', 'oblique'],
            ['h', 'Head-on', 'head-on'],
            ['t', 'Tail', 'tail view'],
            ['d', 'Above', 'from above']
          ],
          2: [
            ['g', 'Good light'],
            ['d', 'Dim', 'dim light'],
            ['n', 'Night', 'night livery']
          ],
          flags: [
            ['j', 'Juvenile', '', {full: 'juvenile'}],
            ['c', 'Camouflage', 'camouflage'],
            ['w', 'Watermark', 'watermark']
          ]
        }),
        // To do › All lists the reports, flags and errors with its photo work (todo), never the corals' photo sections;
        // Points, the fish points of data/points.json.
        todo: ['photos'],
        pages: [
          'inbox/todo/all',
          'inbox/todo/reports',
          'inbox/todo/errors',
          // Health: the fish photos everyone misses, with their family page's tools, and the units players are stuck on
          // (admin.js statsHealth, healthBad, healthGenera)
          'inbox/todo/health',
          'inbox/todo/points',
          'inbox/coverage/games',
          'players/list',
          'photos/tree',
          'photos/candidates',
          'photos/review/ease',
          'photos/review/phase-framing',
          // By difficulty: its photos ranked by their answers alone (admin.js renderFishDiff; the sheet rates the corals'
          // photos only)
          'photos/review/by-difficulty',
          'photos/look-alikes',
          // Photo stats › Overview: its photos in play, the answers per photo from the answers alone (admin.js pstatsFish).
          // No Difficulty: its numbers are the sheet's photo ratings, the corals' only.
          'photos/stats/overview',
          // Its Analyses report's views (admin-analyses.js), and the views drawn live from its answers (admin.js
          // LIVE_STATS): Stops (statsHealth, healthSheets), Pairs (statsConf) and Answer log (statsPlayers).
          'analyses/overview',
          'analyses/speed',
          // What makes a photo hard on its judged features (analyses photos 'judged')
          'analyses/difficulty/photos',
          'analyses/difficulty/formats',
          'analyses/difficulty/mix-ups',
          'analyses/difficulty/time',
          'analyses/difficulty/pairs',
          // Heatmap (admin-heatmap.js): every unit against every unit at each rank asked, live from its answers, families
          // in their identification key group, genera in their family
          'analyses/difficulty/heatmap',
          'analyses/learning/practice',
          'analyses/learning/after-a-break',
          'analyses/learning/sessions',
          'analyses/learning/profiles',
          'analyses/learning/answer-log',
          'analyses/learning/stops'
        ],
        // obs: its word for the observations a question's photos come from (Photo stats › Overview, Analyses › Difficulty ›
        // Pairs, the Candidates' and Coverage's caps; one concept with the corals' colony, rule L3). cell: what its caps
        // count, a species' target.
        obs: 'Observations',
        cell: 'species',
        origins: [
          ['own', 'Pierre', 'Pierre'],
          ['dauin', 'iNat Dauin', 'Dauin'],
          ['ph', 'iNat Philippines', 'PH'],
          ['world', 'iNat elsewhere', 'World']
        ]
      }
    },
    {
      // The sea slugs (docs/ARCHITECTURE.md "Subjects"; docs/reviews/2026-11-15-nudibranch-mode-study.md): circles by
      // popularity, the Philippines as its area, scientific names only. Read through the fish engine (app.js UNITS seaslug:
      // seaslug.json and seaslug-game.json, built by tools/seaslug_game.py): its genera the units from the start
      // (unitRank), its families structure only; the species have their sheets.
      id: 'seaslug',
      dev: 'seaslug-',
      base: ['sbase', 'spending'],
      name: 'Sea slugs',
      icon: '<path d="M3 16.5c2.2-3 5.4-4.3 9.3-4.3 3.6 0 6.5 1.3 8.7 3.9-2.8 1.3-5.8 1.9-9 1.9-3.3 0-6.3-.5-9-1.5z"/><path d="M6.5 13.4 5.2 9.6M9 12.6l.2-3.8M17.6 13.4c0-1.6.8-2.8 2.2-3.5M17.6 13.4c.9-1.2 2-1.7 3.4-1.6"/>',
      one: 'genus',
      many: 'genera',
      what: 'Sea slug',
      several: 'sea slug species',
      card: 'sea slug',
      lecture: 'a sea slug ID course',
      pv: 'seaslug.',
      hash: 'seaslug/',
      zoom: 'the rhinophores, the gills and the pattern of the mantle',
      beta: {
        kick: 'Sea slugs…',
        line: '<b>Sea slugs are in beta</b>: nudibranchs and other sea slugs of the Philippines, by their scientific names, iNaturalist photos for now. Feedback welcome.'
      },
      // Open to every player, signed out included, the beta label kept (docs/ARCHITECTURE.md "Subjects"). 'group' would
      // close it to its group again.
      open: 'all',
      views: [['wide', 'Photo']],
      // Its genera are its units from the start. ssp: its species by their scientific names, on unless turned off on the
      // What I learn card (app.js UNITS seaslug learn).
      optin: ['ssp'],
      rank: 'family',
      unitRank: 'genus',
      // Its species by their scientific names only (Q369, 2026-11-15: the English names are information, never a choice).
      names: ['sci'],
      // The unit ids whose key is more than letters and digits, each with the Key it takes in the id scheme (core.js
      // ID_ALIASES): its one informal species, as its scientific-name unit's id already spells it (spUnitId).
      idKeys: {'s:x:goniobranchus-sp5': 'xgoniobranchussp5'},
      // Switched to the scheme (docs/reviews/2026-11-23-one-id-scheme.md §3 step 6a): its units are spelt subject:rank:Key
      // in the app, its stores and the sheet's computing; its alias table is ID_ALIASES (core.js idUp, the same rule and the
      // names above), which every old id goes through (unitIn: renameUnits, renameLogEntry; the sheet's idKept). No old entry
      // to rename: ids stays {}. Its content files keep the old ids until the builders move (idsOfFile reads them as the
      // scheme's), its addresses keep their prefixes (sheets: routeOut, routeIn translate).
      renamed: {ids: {}, scheme: true},
      // Its progress replayed by the sheet from its own answers, as the fish's (Code.gs replays_; rules D5, D8, D9): its
      // units from seaslug.json, the genera played from the start (treeReplayGen at its unitRank), its own rules versions
      // (SEASLUG_RVS), its records in the "Replayed Sea slugs" tab. tree: its leaderboard's tree as the sheet makes it,
      // its genera on the trunk (treeBoardTree at its unitRank; Code.gs subjRpl_, board_), as the fish's.
      replay: false,
      replayed: {
        file: 'seaslug.json',
        gen: F => treeReplayGen(F, 'genus'),
        rvs: () => SEASLUG_RVS,
        tree: F => treeBoardTree(F, 'genus')
      },
      // Its own leaderboard, shown to those who see the subject (progress.js boardLive): by its % then its Elo, its players
      // behind its rules ranked by their replay (Code.gs board_; rule D8).
      board: true,
      // Its global score, the fish's (TREE_SCORE): treeScore over its tree, its 78 genera on the trunk and its species by
      // their scientific names on the branches, each credited its scientific value alone (treeScoreTree; docs/decisions/
      // 2026-12-04-seaslug-score-tree-core.md). Its headline and its board stay the genera's mean while its apps have no
      // tree for it (app.js UNITS seaslug tree) and send the board its genera (Code.gs board_ ranks by a list it keeps);
      // once they send a tree, the board ranks by the one the sheet makes (replayed tree), as the fish's.
      score: TREE_SCORE,
      // Its game photos: its tree, its game file and its part of curation.json (treeCur), its genera the units, as the
      // app builds them, so the sheet pools its own answer statistics (Code.gs statsSubjects_: "Stats Sea slugs",
      // ?stats=1&s=seaslug). stats: the app reads them (sync.js loadOwnStats), so a data look-alike seeded from
      // iNaturalist (model.js dataSeed) is dropped once the players tell the pair apart.
      pool: {files: ['seaslug.json', 'seaslug-game.json', 'curation.json'], of: 'entries', as: ['f', 'gm', 'cur']},
      stats: true,
      // Its Analyses report, by genus: photos 'judged', its photos' judged ease, phase and framing from its game file
      // (analysis.js photoMetaFish), as the fish's.
      analyses: {photos: 'judged'},
      // Its own achievements (SEASLUG_ACH), in the shared record under ids of their own (ss...), never counted in the
      // corals' or the fish's.
      ach: true,
      achs: () => SEASLUG_ACH,
      // The fish's draw calibration (every photo carries a judged ease, judging/SEASLUG.md), the floor shared over 20
      // observations, the sea slugs' candidate count.
      calib: {ref: 3, early: 1.5, u: 0.25, pool: 20},
      gate: TREE_GATE,
      // basics: Sea slug basics (proto/seaslugbasics.js), step 0 of the Learn path, with its own record
      // (reefid-seaslug-basics) and done feat.
      pages: ['basics', 'units', 'sheet', 'cmp', 'quiz', 'quiz-custom', 'quiz-duel', 'pairs'],
      closed: CLOSED_TREE,
      basics: {feat: '_sbasics'},
      sheets: {family: 'f:', genus: 'g:', species: 's:'},
      // The text slots its content editor may edit on each rank's sheets (as the fish's), laid over seaslug.json by
      // contentApply (app.js treeBuild and the sheet's replay alike): a family's and a genus's ID marks
      // (tools/seaslug_cues.json; contentPut keeps a line's source numbers when the line is kept word for word) and the
      // free note on every rank. No IMR slot. lsrc/<other genus>: a genus's look-alike line, the sources that name the
      // pair (srcs: [{t, u}], tools/seaslug_game.py genus_looks), shown on the sheet's Don't confuse with (learn.js
      // treeGenusLooks), at the pairs the base holds only (a new pair is structure).
      content: {
        family: {
          at: 'families',
          slots: [
            {k: 'marks', n: 'ID marks', t: 'list'},
            {k: 'note', n: 'Note', t: 'text', f: 'enote'}
          ]
        },
        genus: {
          at: 'genera',
          slots: [
            {k: 'marks', n: 'ID marks', t: 'list'},
            {k: 'lsrc', n: 'Look-alike', t: 'srcs', map: 1},
            {k: 'note', n: 'Note', t: 'text', f: 'enote'}
          ]
        },
        species: {at: 'species', slots: [{k: 'note', n: 'Note', t: 'text', f: 'enote'}]}
      },
      // The structure its content editor may change (docs/ARCHITECTURE.md "The content editor's edits"): its declared
      // look-alike pairs between genera (look: the genera a specialist source names; the pair key a|b, v 1 or null), laid
      // over seaslug.json by structApply (srcsStructure: both genera's look and lsrc lines, an added pair out of dlook).
      // The genera of a family stay each other's look-alikes whatever is withdrawn (treeGenUnits); the data look-alikes
      // (dlook) are the players' answers' to drop (model.js dataSeed); no circles (a genus's circle is its best species',
      // from the build). A change replays every player's progress (structStamp).
      structure: {
        pairs: {rank: 'genus', slot: 'look'},
        apply: (F, X) => srcsStructure(F, X)
      },
      progress: ['photos'],
      // No IMR content, so no IMR question (no member): its record is only that of the former level question, read as
      // before (opts: its words).
      start: {
        opts: {
          new: ['I’m new to sea slugs', 'Start from scratch: a few easy genera first.'],
          know: ['I know sea slugs well', 'A diver or a photographer: you can already name many genera.']
        }
      },
      // Its admin part: its own key in curation.json (Pierre's choices on its photos, applied by the app through treeCur
      // and by tools/seaslug_game.py), the pages not about one subject's photos, its Players page holding its beta
      // group, and its Photos › Tree with the fish's photo tools.
      admin: {
        cur: 'seaslug',
        // Its files, read by the admin for a reported photo's tile, credits and identification (To do › Reports), and
        // for Photos › Tree (its candidates: Not this, the candidates waiting).
        files: {f: 'seaslug.json', gm: 'seaslug-game.json', cand: 'data/seaslug-cand.json'},
        // target: a species' photos in play its Candidates fill up to (autosort.js fishTarget; the fish's FISHT by
        // default): the game's cap, tools/seaslugs.json photoTarget gameCap (tools/seaslug_game.py puts the sure ones in
        // play up to it; tests/seaslugadmin.test.js keeps the two equal).
        target: 12,
        // circles: the admin's words for its circles, beside their numbers (the fish's field), as Pierre decided them
        // (2026-11-15, Q377): circle 1 the stars and the most common species, circles 2 and 3 the next ones by commonness
        // (docs/reviews/2026-11-15-seaslug-list.md §1.6 and §4).
        circles: {1: 'Stars and most common', 2: 'Next most common', 3: 'Less common'},
        // tags: its rubric (judging/SEASLUG.md "Tags"), as treeRubric lays it out: its six views (the dorsal, lateral and
        // oblique are the good ones: said by the judged line only), its light without night livery, and the flags Pierre
        // may set (the fish's j c w, and f, features hidden).
        tags: treeRubric('sea slug', 'sea slugs', {
          0: [
            ['d', 'Dorsal', '', {full: 'dorsal'}],
            ['p', 'Lateral', '', {full: 'lateral'}],
            ['o', 'Oblique', '', {full: 'oblique'}],
            ['h', 'Head-on', 'head-on'],
            ['t', 'Rear', 'from behind'],
            ['v', 'Ventral', 'ventral']
          ],
          2: [
            ['g', 'Good light'],
            ['d', 'Dim', 'dim light']
          ],
          flags: [
            ['j', 'Juvenile', '', {full: 'juvenile'}],
            ['c', 'Camouflage', 'camouflage'],
            ['w', 'Watermark', 'watermark'],
            ['f', 'Features hidden', 'features hidden']
          ]
        }),
        todo: [],
        // Points: its own (data/points.json subj seaslug: the taxonomic groups' WoRMS / iNaturalist difference, rule C5).
        // Heatmap (admin-heatmap.js): every genus against every genus, live from its answers, the genera in their family's
        // block, the families in their taxonomic group (seaslug.json taxa).
        pages: [
          'inbox/todo/all',
          'inbox/todo/reports',
          'inbox/todo/errors',
          'inbox/todo/points',
          // Health: the photos everyone misses with their tools, the genera players are stuck on, from its answers
          // (admin.js statsHealth, healthBad, healthGenera)
          'inbox/todo/health',
          'players/list',
          // Photos › Tree › Key: the fish's node pages and photo tools on
          // its tree (admin.js renderFishUnits and its tiles), its genus-level photos (gl) a leaf of their genus, its sheets'
          // text slots (content above). WoRMS: the reference taxonomy's tree (seaslug.json ref, tools/seaslug_worms.py;
          // admin.js fuWormsOf), as the fish's.
          'photos/tree/key',
          'photos/tree/worms',
          // Candidates: data/seaslug-cand.json one at a time, as the fish's (admin-fish.js
          // renderFishCand), a photo moved with Not this waiting as its new species' candidate; no auto-sort (autosort)
          'photos/candidates',
          // Photo stats › Overview: its photos in play in its words (admin.js pstatsFish), its genus-level photos counted
          // at their genus, never as a species (autosort.js fishCov)
          'photos/stats/overview',
          'analyses/difficulty/heatmap',
          // Its Analyses report's views (analyses above; admin-analyses.js), and the views drawn live from its answers
          // (admin.js LIVE_STATS), as the fish's
          'analyses/overview',
          'analyses/speed',
          'analyses/difficulty/photos',
          'analyses/difficulty/formats',
          'analyses/difficulty/mix-ups',
          'analyses/difficulty/time',
          'analyses/difficulty/pairs',
          'analyses/learning/practice',
          'analyses/learning/after-a-break',
          'analyses/learning/sessions',
          'analyses/learning/profiles',
          'analyses/learning/answer-log',
          'analyses/learning/stops'
        ],
        obs: 'Observations',
        cell: 'species',
        origins: [
          ['own', 'Pierre', 'Pierre'],
          ['dauin', 'iNat Dauin', 'Dauin'],
          ['ph', 'iNat Philippines', 'PH'],
          ['world', 'iNat elsewhere', 'World']
        ]
      }
    }
  ];
  // The subject chosen on this device (Home or the header), synced with the player's settings.
  const SUBJECT_KEY = 'reefid-sync-subject';
  const subjectOf = id => SUBJECTS.find(s => s.id === id) || SUBJECTS[0];
  // The difficulty engine's calibration, shared by every subject (SUBJECTS calib may set a field for a subject, with its
  // reason, rule S1): ease 0.3, the logits a point of judged ease weighs in a photo's prior, for every subject whose
  // photos carry a judged ease (docs/decisions/2026-11-23-judged-ease-weight.md); ref 1, no draw bonus;
  // early 0, no lean at the start; u unset, a photo nobody answered as unsure as model.js CAL.U says; pool unbounded,
  // every observation keeps the whole floor (model.js PICKD.FLOOR).
  const CALIB = {ease: 0.3, ref: 1, early: 0, pool: Infinity};
  const calibOf = s => ({...CALIB, ...((s && s.calib) || {})});
  // The rank subject s's game units are at (SUBJECTS unitRank, else its rank): what an answer on one of them logs, and the
  // rank app.js rankOf reads as the subject's own.
  const unitRankOf = s => (s && (s.unitRank || s.rank)) || '';
  const subjKey = (s, name) => KEYS.SYNC + subjectOf(s).id + '-' + name;
  const subjDev = (s, name) => KEYS.APP + subjectOf(s).dev + name;
  // A subject that opens to a group of players (SUBJECTS open: 'group'), not to everyone: the app, the admin and the sheet
  // keep a group for it (app.js subjOpen, admin.js groupOn, Code.gs groupIds_). Any other value opens it to all.
  const subjGroup = S => !!S && S.open === 'group';
  // Whether a card or note x concerns subject id (rule S1: the data says which subject a card is about, never the
  // engine): one with no subj is the engine's and shows in every subject; subj, a subject id or a list of them, only there.
  const subjIn = (x, id) => !x || x.subj == null || [].concat(x.subj).includes(id);
  // The notes one card shows (progress.js recalcNotice): from due, the notes not seen yet (oldest first), the longest run
  // one subject can show, and that subject: the one on screen (sid) when the first note may show there, else the first
  // note's first subject. The notes after the run wait for the next card, so marking the run's last one seen (the notes
  // are seen in order) never passes over another subject's note. {sid, L}, L empty when nothing is due.
  const noteRun = (due, sid) => {
    const L = Array.isArray(due) ? due : [],
      s = !L.length || subjIn(L[0], sid) ? sid : [].concat(L[0].subj)[0],
      n = L.findIndex(x => !subjIn(x, s));
    return {sid: s, L: n < 0 ? L : L.slice(0, n)};
  };
  // The subject of the sheet's first replay path (SUBJECTS replay: the corals): its replay, and the subject of an
  // unlabelled row. The sheet's photo memory follows it too (SUBJECTS offsets).
  const replaySubject = () => (SUBJECTS.find(S => S.replay) || SUBJECTS[0]).id;
  // The other subjects whose progress the sheet replays from their own answers (SUBJECTS replayed: fish), by id.
  const replayedSubjects = () => SUBJECTS.filter(S => !S.replay && S.replayed).map(S => S.id);
  // The subject of an answer: the app's log entry's s, and an answer-log row's index LOG_SUBJ in both the sheet's
  // readAnswers rows and its Answers tab rows (column Subject). An entry or row without one is the corals'.
  const LOG_SUBJ = 17;
  // The scoring record (scoreRec; column Scoring, W) at index LOG_SC in the sheet's readAnswers rows,
  // its Answers tab rows and the replay rows (Code.gs rowOf_, logRow) alike.
  const LOG_SC = 22;
  // An answer's id (its attempt id, answerId; column Id) at index LOG_RID of a replay row (logRow, Code.gs rowOf_), past
  // the readAnswers rows' last column, so a row read for the admin or a study carries none: the replay counts an id
  // once (replayProgress, REE-351).
  const LOG_RID = 24;
  const ansSubject = a => String((a && a.s) || '') || SUBJECTS[0].id;
  const rowSubject = r => String((r && r[LOG_SUBJ]) || '') || SUBJECTS[0].id;
  // A surprise card's answer (quiz.js winkShow), logged like every other answer and never counted: mode WINK_MODE in the
  // app's log entry (m) and at index LOG_MODE of an answer-log row. No progress, ability, hold, replay, photo rating,
  // confusion, exposure, count or analysis reads one: subjRows and subjEntries leave them out, and so do the sheet's
  // readers (Code.gs replayed_, answers_, the Activity tab).
  const WINK_MODE = 'wink',
    LOG_MODE = 5;
  const winkEntry = a => !!a && String(a.m || '') === WINK_MODE;
  const winkRow = r => !!r && String(r[LOG_MODE] || '') === WINK_MODE;
  // The rows (or log entries, entries) of one subject, the replayed one by default: every reader of the answer log that
  // computes a subject's statistics (the analyses, the evaluation tools, the admin) keeps only that subject's rows, so a
  // fish answer never counts in a coral result; a surprise card's answer counts in none (winkRow, winkEntry).
  const subjRows = (rows, id = replaySubject()) => (Array.isArray(rows) ? rows : []).filter(r => r && rowSubject(r) === id && !winkRow(r));
  const subjEntries = (log, id = replaySubject()) =>
    (Array.isArray(log) ? log : []).filter(a => a && ansSubject(a) === id && !winkEntry(a));
  // How many answers each subject has in the answer log, {subject id: count}: its rows with a player (index 0, the name in
  // the Answers tab, the anonymous id in readAnswers) that subjRows keeps for it. The one count behind a subject's
  // Analyses refit, every 1000 of its own answers: the sheet's head (Code.gs analyses_), the Action (tools/analyses.js)
  // and the admin's status line.
  const subjCounts = rows => {
    const R = (Array.isArray(rows) ? rows : []).filter(r => r && r[0]);
    return Object.fromEntries(SUBJECTS.map(S => [S.id, subjRows(R, S.id).length]));
  };
  // A subject's first-launch answer (CHOICE): reefid-sync-<subject>-start, synced with the player's progress.
  const startKey = s => subjKey(s, 'start');
  // The words of a stored answer for a subject (SUBJECTS start opts): [answer, line], null for an unknown answer. via: how
  // it was given; an answer to the IMR question (core.js MEMBER) is worded as that question's, not as the former level one.
  // Whether a subject asks the first-launch question, the IMR question: a subject with IMR content (SUBJECTS start member).
  const startAsks = s => !!(subjectOf(s).start || {}).member;
  const startText = (s, c, via) =>
    via === MEMBER.via && (c === MEMBER.yes || c === MEMBER.no)
      ? [c === MEMBER.yes ? `In the ${ORG.short} programme` : `Not in the ${ORG.short} programme`, '']
      : ((subjectOf(s).start || {}).opts || {})[c] || null;

  // Fish (fish.json, built by tools/build_fish.py; docs/spec/fish.md "The game's units: families, genera, species"):
  // treeGen(F, photos, sheet) makes each of the book's families a record the engine reads like a coral genus's (app.js
  // GX): {id (f:Damselfishes), name (the book's English name), fam (the line under it), imr, look (family ids), lk (how
  // to tell each apart, IMR's words), qt (the IMR cues), group and forms (its group in the identification key in force,
  // rule S3: the wrong choices start in other groups, as coral growth forms), ig, cm, views {wide} (easyRank order;
  // cover its first), levels 1, circle, wink, names (accepted when typed), first (the starter core)}. Returns {gen, c1
  // / c2 / c3 (each circle's families, all on the path and in the progress), winks (surprise cards, never questions),
  // key ({id, region, cite, short}, null for none), groups, sheet ({species id: [photo]}: a use: 'ref' photo never
  // joins a game, docs/spec/fish-photos.md "Sheet-only photos")}.
  const sheetOnly = p => !!p && p.use === 'ref';
  // The rights a photo comes with (docs/ARCHITECTURE.md "Photo rights tie-break"): 'imr' an IMR lecture photo, 'book' a
  // Coral Finder book photo, 'own' Pierre's own (whatever its licence), 'open' CC0 or CC BY, 'nc' the rest (CC BY-NC, or
  // no licence read). licOf: the photo's licence code, its lic, else read from its credit a ("(CC BY-NC-SA)" ->
  // cc-by-nc-sa, "no rights reserved" -> cc0), null when neither says; the admin's presence.js licence.
  // tools/rights.py is the Python copy of all three (tests/rights.test.js). rightsRank is the tie-break key, last of an
  // order between otherwise-equal photos and never above quality, ease or variety (rule P1): 0 own or open, 1 the rest.
  function licOf(p) {
    if (!p) return null;
    if (p.lic) return String(p.lic).toLowerCase();
    const m = /\((CC0|CC[ -][A-Z -]+?)\)/.exec(p.a || '');
    if (!m) return /no rights reserved/i.test(p.a || '') ? 'cc0' : null; // iNaturalist's CC0 credit
    return m[1] === 'CC0' ? 'cc0' : 'cc-' + m[1].slice(3).toLowerCase().trim().split(/\s+/).join('-');
  }
  // An IMR lecture photo traced to its original source (data.json course pg, the page that credits it) is 'nc', its
  // site's terms (Corals of the World: non-commercial or academic use with citation); one not traced stays 'imr'.
  function rightsClass(p) {
    if (!p) return 'nc';
    if (p.imr) return p.pg ? 'nc' : 'imr';
    if (p.cf) return 'book';
    if (p.own) return 'own';
    return /^(cc0|cc-by)$/.test(licOf(p) || '') ? 'open' : 'nc';
  }
  const rightsRank = p => (/^(own|open)$/.test(rightsClass(p)) ? 0 : 1);
  // How much a judged photo looks like a reference photo (judging/FISH.md, its tags jt): a point for each field-guide
  // trait (profile, whole fish, good light, no colour loss, sharp, large, one fish), a point off for a juvenile,
  // camouflage or out of the water. Read from what the photo shows, never from its route in: the flag r (a reference
  // source shows it for the species) weighs nothing (docs/decisions/2026-11-19-fish-reference-from-photo.md). 0 for a
  // photo with no tags. Ties only: the ease ranks first (easyRank).
  const REF = {good: ['p', '1', 'g', '0', 's', 'l', '1'], bad: 'jca'};
  function refScore(jt) {
    const c = String(jt || '');
    if (c.length < 7) return 0;
    const fl = c.slice(7).replace(/\d+$/, '');
    return REF.good.reduce((t, v, i) => t + (c[i] === v ? 1 : 0), 0) - [...REF.bad].filter(x => fl.includes(x)).length;
  }
  // The order a unit's photos are met in when the order matters (the card's photo, the list's first photos, the sheets):
  // the first photos a player sees are easy, near-reference ones, and the source never ranks (docs/LEARNING.md "Fish:
  // easy, reference-like photos first, whoever took them"). A reference-level photo (refLevel) comes first; then, within
  // each of the two groups, d(p), the photo's difficulty, lower = easier (by default its judged ease, a photo with none
  // as a middle one, 3; app.js passes model.js photoDiff, which blends in the players' answers); then the most
  // reference-like (refScore); then the rights (rightsRank); then a fixed hash of the file name, never the list's order,
  // which says who took a photo. fHash loops over the name's characters as [...f] reads them without building the array
  // (some 15,000 fish photos at each build).
  const fHash = f => {
    let h = 2166136261;
    for (const c of String(f)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    return h;
  };
  // Reference level: every photo of reference quality, whoever took it, read from the photo alone (rule P1;
  // docs/decisions/2026-11-19-fish-reference-from-photo.md): a photo judged very easy (ease 4 or 5) whose tags read the
  // reference look (profile, whole, good light, true colours, sharp, large or medium, one fish or a school of it; no
  // juvenile, camouflage or out of water). The route it came in by (rep, the flag r) only lets it into the base first
  // (tools/fish_game.py tier), never places it.
  const REF_LOOK = /^p1g0s[lm][1s]$/;
  // The look's last letter is the count: one kind of fish (1 or s), never a photo with other species in view (o, k, the
  // legacy m) or an unclear subject (x), rule P3 (o is in play, never a reference).
  const refLevel = p => !!p && (p.e || 0) >= 4 && REF_LOOK.test(String(p.jt || '').slice(0, 7)) && !/[jca]/.test(String(p.jt).slice(7));
  const refFirst = p => (refLevel(p) ? 0 : 1);
  // A photo's judged phase (docs/LEARNING.md "Juveniles and colour phases on their unit's mastery"): its record's phase
  // word ph (juvenile, male, female, intermediate: tools/fish_game.py, as autosort.js fishPhase reads it), else 'juvenile' when its
  // tags carry the juvenile flag (judging/FISH.md "Tags": a flag after the code's 7 letters); '' for none, every coral
  // photo among them. The tags' phase flag p marks every photo of an entry whose sexes differ, not the photo's own phase.
  const PHASE_JUV = 'juvenile';
  const phaseOf = p => (!p ? '' : p.ph ? String(p.ph) : /j/.test(String(p.jt || '').slice(7)) ? PHASE_JUV : '');
  // The photo variants on their unit's mastery, one rule for every level (docs/LEARNING.md "Juveniles and colour phases
  // on their unit's mastery"). A variant is a slice of a unit's photos asking the same name (its juveniles, its sexes and
  // colour phases), with no progress of its own: it comes as the unit asked is mastered. Its kind (VAR_KINDS; '' none):
  // jE an early-class juvenile (its family's juvenile class A, or a genus or species in its early list: they help learn
  // the family early), jL a late-class one (class B, or in late), j any other juvenile, ph a sex or colour phase. juv:
  // the family's juvenile classes (fish.json juv: cls, early, late; without them every juvenile is j). A name in early or
  // late is a genus or a species: the photo's taxon t is that name or starts with it and a space.
  const VAR_KINDS = ['', 'jE', 'j', 'jL', 'ph'];
  const varKindOf = (p, juv) => {
    const w = phaseOf(p);
    if (!w) return '';
    if (w !== PHASE_JUV) return 'ph';
    const J = juv || {},
      t = String(p.t || ''),
      hit = L => (L || []).some(x => t === x || t.startsWith(x + ' '));
    return J.cls === 'A' || hit(J.early) ? 'jE' : J.cls === 'B' || hit(J.late) ? 'jL' : 'j';
  };
  // Each kind's thresholds [from, full] on the bar of the unit asked (model.js genScore): a variant photo weighs 0 below
  // from, then rises in a straight line to its full weight at full (a step when they are equal). The defaults, one table
  // for every subject: an early-class juvenile from the unit's first question; another juvenile and a sex or colour
  // phase from Open Water (0.5) to Advanced (0.8); a late-class juvenile at Advanced (0.8), so every variant group is in
  // before the mastery exam opens at 0.85. A family overrides any kind on its record (fish.json varAt, beside juv:
  // tools/fish_source.json), read for its own units and those hanging from it (model.js varAtOf).
  const VAR_AT = {jE: [0, 0], j: [0.5, 0.8], jL: [0.8, 0.8], ph: [0.5, 0.8]};
  const varRamp = (x, at) => {
    const [a, b] = at || [0, 0];
    return x + 1e-9 < a ? 0 : b > a ? Math.min(1, (x - a) / (b - a)) : 1;
  };
  // The variant group a kind belongs to ("Learned" asks a right answer on each group a unit has): its juveniles ('juv',
  // every class), its sexes and colour phases ('ph'); '' none.
  const VAR_GROUPS = ['juv', 'ph'];
  const varGroup = v => (!v ? '' : v === 'ph' ? 'ph' : 'juv');
  // The groups left, in one place for the app and the sync sheet (rules D8, D9: the sheet's replay takes a learned
  // mark away from the answer log for every player at once, the app's exam asks the same groups: model.js varLeft).
  // VAR_FULL: the observations at full weight under which nothing is held back (model.js PICKD.VARIETY; tests check they
  // agree). varUnit(L, juv, at): what the rule reads of a unit's exam photos L (model.js examPics), null when none is a
  // variant: n, the distinct observations of its photos with no variant; v, one [photo file, kind, observation] per
  // variant photo, its observation a small index, -1 when a photo with no variant shares it (counted in n already); at,
  // each kind's thresholds (at(kind): model.js varAtOf). The sheet keeps one per unit (treeVarTable), so its size stays
  // small: no address, no record.
  const VAR_FULL = 3;
  function varUnit(L, juv, at) {
    const plain = new Set(),
      vs = [];
    (L || []).forEach(p => {
      const k = varKindOf(p, juv),
        o = String(p.o || p.f);
      if (k) vs.push([p.f, k, o]);
      else plain.add(o);
    });
    if (!vs.length) return null;
    const ids = [...new Set(vs.filter(x => !plain.has(x[2])).map(x => x[2]))],
      A = {};
    vs.forEach(([, k]) => (A[k] = A[k] || (typeof at === 'function' ? at(k) : (at || {})[k]) || VAR_AT[k] || [0, 0]));
    return {n: plain.size, v: vs.map(([f, k, o]) => [f, k, plain.has(o) ? -1 : ids.indexOf(o)]), at: A};
  }
  // The variant groups of unit U (varUnit) released at bar x (each kind's ramp above 0; every one under the fallback:
  // fewer than VAR_FULL observations at full weight, as model.js varOf) with no photo answered right in ps (the unit's
  // photos {file: [shown, right]}); [] for none. A learned unit's bar is full (scoreOf: s.mx), so every group it has.
  function varLeftOf(U, x, ps) {
    if (!U || !Array.isArray(U.v) || !U.v.length) return [];
    const R = {},
      ramp = k => (k in R ? R[k] : (R[k] = varRamp(x, (U.at || {})[k] || VAR_AT[k]))),
      full = new Set(),
      rel = {},
      ok = {};
    let some = false;
    U.v.forEach(([, k, i]) => (ramp(k) < 1 ? (some = true) : i >= 0 && full.add(i)));
    const on = some && (Number(U.n) || 0) + full.size >= VAR_FULL;
    U.v.forEach(([f, k]) => {
      const g = varGroup(k),
        h = (ps || {})[f];
      if (!on || ramp(k) > 0) rel[g] = 1;
      if (Array.isArray(h) && Number(h[1]) > 0) ok[g] = 1;
    });
    return VAR_GROUPS.filter(g => rel[g] && !ok[g]);
  }
  // The mastery exam passed (model.js EXAM.n right answers, TYPED.exam of them typed; tests check they agree): what the
  // replay keeps of a learned mark it takes away for a variant group (replayedOf), as the app's exam leaves it.
  const MX_EXAM = {n: 5, typed: 2};
  // The variant table the sync sheet's replay reads (SUBJECTS replayed vars; Code.gs subjVar_): {unit id: varUnit} for
  // every unit that can be learned and has a variant photo, made from the subject's pool files as the app makes its units:
  // F, its first file with the structure in force laid over it (contentApply, as Code.gs subjRpl_); Fs, the pool
  // files [fish.json, fish-photos.json, fish-game.json, curation.json]; S, the subject. The families (treeGen over
  // treePhotos, as app.js treeBuild) and the genus units, each with its family's photos of its species (treeGenSets, as
  // app.js treeGenera: the scientific genera of every circle; played at the genus, the species of its unit); a species unit
  // has no exam (app.js noex). Each unit's juvenile classes and thresholds are its family's (model.js varHome, varAtOf).
  // tests/phasepath.test.js checks it is the app's (model.js varLeft over app.js units).
  function treeVarTable(F, Fs, S) {
    const [, ph, gm, cur] = Fs || [],
      X = treeGen(
        F || {},
        treePhotos((ph || {}).photos, (treeGameRead(gm) || {}).photos, treeCur(S, cur)),
        (ph || {}).sheet,
        unitRankOf(S)
      ),
      out = {},
      ok = p => p && p.f && !p.multi,
      put = (id, L, home, own) => {
        const U = varUnit(L.filter(ok), home.juv, k => ((own || {}).varAt || {})[k] || (home.varAt || {})[k] || VAR_AT[k]);
        if (U) out[id] = U;
      };
    Object.values(X.gen).forEach(g => {
      // the unit's photos whole (a player's reserve is split from the units only after this table's build: app.js
      // treeBuild, core.js reserveSplit), so the app's table is the sheet's (model.js examPics, varUnitOf)
      if (!g.wink && !g.rank && !g.parent) put(g.id, (g.views || {}).wide || [], g, g);
    });
    treeGenSets(F, X).forEach(({E, by}) =>
      by.forEach((L, id) => {
        if (!L.length) return;
        const set = new Set(L.map(s => s.id));
        put(
          id,
          ((E.views || {}).wide || []).filter(p => set.has(p.sp) || (!!p.gl && p.sp === id)),
          E
        );
      })
    );
    return out;
  }
  // The explanation card a phase photo brings (quiz.js phaseArm): 'juvenile', 'phase' for a sex or colour phase, '' none.
  // A sex or colour phase only on a photo whose tags carry the phase flag p: its entry is marked dimorph, the IMR
  // presentation saying its sexes or colour phases look different (judging/FISH.md "Tags"; the Parrotfishes, the Anthias),
  // so the card's "males and females can look very different" is sourced (rule C2); a male or a female judged elsewhere
  // (a stingray, a wrasse) brings none.
  const phaseKind = p => {
    const w = phaseOf(p);
    return !w ? '' : w === PHASE_JUV ? 'juvenile' : /p/.test(String(p.jt || '').slice(7)) ? 'phase' : '';
  };
  // The first photo of a question's photos L whose card has not been shown yet (seen(kind)), with its kind; null if none.
  const phaseCardOf = (L, seen) => {
    for (const p of L || []) {
      const k = phaseKind(p);
      if (k && !seen(k)) return {p, k};
    }
    return null;
  };
  // How far apart two photos' tags are (judging/FISH.md "Tags", every subject's photos carry them): the view, whether the
  // whole animal shows, the light, the colour loss, the clarity and the size, each step on a scale counting one (the colour
  // loss 0-3, the clarity s m b, the size l m s) and a different letter on the others counting one, and one more for each
  // of the flags camouflage, out of water and watermark that only one of them has. No weight of our own: a photo with no
  // tags is far from every other, so a tagged pair always beats it.
  const LOOK_SCALES = [null, null, null, '0123', 'smb', 'lms'];
  const lookFlags = c => c.slice(7).replace(/\d+$/, '');
  function lookGap(x, y) {
    const a = String(x.jt || ''),
      b = String(y.jt || '');
    if (a.length < 7 || b.length < 7) return 99;
    let d = 0;
    LOOK_SCALES.forEach((s, i) => {
      const u = s ? s.indexOf(a[i]) : -1,
        v = s ? s.indexOf(b[i]) : -1;
      d += u < 0 || v < 0 ? (a[i] === b[i] ? 0 : 1) : Math.abs(u - v);
    });
    for (const f of 'cwa') d += lookFlags(a).includes(f) !== lookFlags(b).includes(f) ? 1 : 0;
    return d;
  }
  // The two photos a card shows side by side, chosen to compare so that the difference seen is the phase or the species and
  // not the photo (rule P8; the juveniles and phases card and the look-alikes card, quiz.js): [a, b], a one of A and b one
  // of B (each a list in its easy order, none empty, a photo once). Read from the records, with no threshold of our own:
  // each side keeps its photos at least as easy (the judged ease e, a photo with none a middle 3) as the best photo of the
  // side whose best is the harder one, then, of those, the pair whose tags differ least (lookGap), then the pair that keeps
  // `keep` (the photo that brought the card) as a, then the pair first in its sides' order. The colour is the judged
  // colour loss, a tag of every photo: the measured cast (data/metrics.json) is the admin's and never reaches a player.
  function comparePair(A, B, keep = null) {
    const ease = q => q.e || 3,
      uniq = L => L.filter((q, i) => L.findIndex(x => x.f === q.f) === i),
      As = uniq(A),
      Bs = uniq(B),
      floor = Math.min(Math.max(...As.map(ease)), Math.max(...Bs.map(ease))),
      pairs = [];
    As.forEach((a, i) =>
      Bs.forEach((b, j) => {
        if (ease(a) >= floor && ease(b) >= floor) pairs.push({a, b, g: lookGap(a, b), k: a.f === (keep && keep.f) ? 0 : 1, r: i + j});
      })
    );
    pairs.sort((u, v) => u.g - v.g || u.k - v.k || u.r - v.r);
    return [pairs[0].a, pairs[0].b];
  }
  // The photos the phase card shows, one per phase (rule P8): [a, b], a in the phase of p (the photo that brought the
  // card, kept when it is as good as another), b one of the same species (sp, else the taxon t) in the first phase of
  // PHASE_PAIR that has one ('' an adult with no phase judged), the two chosen by comparePair among L, its unit's photos
  // in play in their easy order; [p, null] when the species has none.
  const PHASE_PAIR = {juvenile: ['', 'male', 'female'], male: ['female', ''], female: ['male', ''], intermediate: ['male', 'female', '']};
  function phaseExamples(p, L) {
    const w = phaseOf(p),
      S = (L || []).filter(q => q && q.f !== p.f && (p.sp ? q.sp === p.sp : !!p.t && q.t === p.t)),
      A = [p, ...S.filter(q => phaseOf(q) === w)];
    for (const want of PHASE_PAIR[w] || ['']) {
      const B = S.filter(q => phaseOf(q) === want);
      if (B.length) return comparePair(A, B, p);
    }
    return [p, null];
  }
  // lic false leaves the rights out: the order the game's draw reads (views.wide), whose ties decide model.js photoSet's
  // variety cut, so the draw never reads a licence; the card photo is the first of the order with them (easyCover).
  function easyRank(L, d = p => -(p.e || 3), lic = true) {
    return (L || [])
      .map(p => ({p, t: refFirst(p), d: d(p), r: refScore(p.jt), l: lic ? rightsRank(p) : 0, h: fHash(p.f)}))
      .sort((a, b) => a.t - b.t || a.d - b.d || b.r - a.r || a.l - b.l || a.h - b.h)
      .map(x => x.p);
  }
  // A unit's card photo: the first of its photos in easyRank order, the rights breaking ties; null with none.
  const easyCover = (L, d) => easyRank(L, d)[0] || null;
  // A family's look-alike lines' sources (treeGen lsrc), by the other family's id.
  const treeLookSrc = t => {
    const L = t.lsrc || Object.fromEntries((t.look || []).map(([id]) => [id, ORG.fishPres + (t.sl ? ', slide ' + t.sl.join(', ') : '')])),
      E = t.esrc || {};
    return Object.keys(E).some(k => k.startsWith('look/'))
      ? Object.fromEntries(Object.entries(L).map(([id, s]) => [id, E['look/' + id] ? `${s}; ${E['look/' + id].t}` : s]))
      : L;
  };
  // The genus a genus-level photo belongs to (gl: its observation agreed at the genus only, sp its genus id; the sea
  // slugs), '' for any other photo: a photo of the genus, never counted for a species.
  const treeGlOf = p => (p && p.gl && p.sp) || '';
  // The genera of a subject played at the genus from the start (treeGen unit 'genus'): [record] in F.genera's order, each
  // {id, name, rank 'genus', one, parent (its family), fam (its family's line), circle (its best species' in a circle),
  // species (those in a circle), look (its sibling genera of the list), views {wide: its family's photos of its species
  // and its own genus-level photos (gl, sp its id: treeGlOf)}, cover}. gen: treeGen's families by id; sp: F's species by
  // id. A genus whose family is not in gen, or a surprise card's, or with no species in a circle, is none.
  function treeGenUnits(F, gen, sp) {
    const inC = id => [1, 2, 3].includes((sp.get(id) || {}).circle),
      L = (F.genera || [])
        .map(G => [G, G && gen[G.family], ((G && G.species) || []).filter(inC)])
        .filter(([G, E, S]) => G && G.id && E && !E.wink && S.length);
    return L.map(([G, E, S]) => {
      const set = new Set(S),
        wide = E.views.wide.filter(p => set.has(p.sp) || treeGlOf(p) === G.id),
        g = {
          id: G.id,
          name: G.name,
          rank: 'genus',
          one: 'genus',
          parent: E.id,
          fam: E.name + (E.fam ? ' · ' + E.fam : ''),
          circle: Math.min(...S.map(id => sp.get(id).circle)),
          species: S,
          look: L.filter(([o, X]) => X === E && o !== G).map(([o]) => o.id),
          views: {wide}
        };
      if (wide.length) g.cover = easyCover(wide).f;
      return g;
    });
  }
  // The genera a subject's game has as genus units, family by family, as the app completes them (app.js treeGenera), the
  // sheet's replay reads them (treeReplayGen) and the variant table holds them (treeVarTable): [{f: the family's record,
  // E: its unit, by: Map(genus id → its species records)}], in F's families' order, each family's genera in its order. X:
  // treeGen's units. Played at the family (the fish): the scientific genera (docs/FISH_PATH.md "Levels"), every genus
  // holding species of the circles of a family in play (a unit of X, never a surprise card's), whatever its circle.
  // Played at the genus from the start (X.unit 'genus': the sea slugs): the genus units treeGen made (treeGenUnits),
  // each with the species of its unit.
  function treeGenSets(F, X) {
    const sp = new Map(((F && F.species) || []).map(s => [s.id, s])),
      gens = new Map(((F && F.genera) || []).map(g => [g.id, g])),
      atGenus = X.unit === 'genus',
      inC = s => !!s && [1, 2, 3].includes(s.circle);
    return ((F && F.families) || [])
      .filter(f => X.gen[f.id] && !X.gen[f.id].wink)
      .map(f => {
        const own = (f.genera || []).map(id => gens.get(id)).filter(Boolean),
          by = atGenus
            ? own
                .filter(G => X.gen[G.id] && X.gen[G.id].parent === f.id)
                .map(G => [G.id, (X.gen[G.id].species || []).map(id => sp.get(id)).filter(Boolean)])
            : own.map(G => [G.id, (G.species || []).map(id => sp.get(id)).filter(inC)]).filter(([, L]) => L.length);
        return {f, E: X.gen[f.id], by: new Map(by)};
      });
  }
  // unit: the rank of the game's units (SUBJECTS unitRank, unitRankOf): 'genus' plays the genera from the start
  // (treeGenUnits); anything else, the families (the fish).
  function treeGen(F, photos, sheet, unit) {
    const gen = {},
      sp = new Map((F.species || []).map(s => [s.id, s])),
      // the IMR entries' families (FISH_RENAMED), spelt as the file's own ids are (a file in the scheme: idUp)
      fam0 = (sub => id => (sub && FISH_RENAMED.ids[id] ? idUp(FISH_RENAMED.ids[id], sub) : FISH_RENAMED.ids[id]))(idSubjectOf(F)),
      start = new Set((F.start || []).map(id => fam0(id) || id)),
      gens = new Map((F.genera || []).map(g => [g.id, g]));
    // The game photos by family: a photo goes to its species' family (fish-photos.json lists them by old entry id).
    const famOf = new Map();
    (F.families || []).forEach(f => f.species.forEach(id => famOf.set(id, f.id)));
    // The IMR entries teaching each family's species: their other common names (aka) and names in common use (often,
    // corrected gently: Clownfish for Anemonefish) stay accepted when typed.
    const teachOf = new Map();
    (F.teach || [])
      .filter(x => x.level === 1)
      .forEach(x =>
        (x.species || []).forEach(id => {
          const fid = famOf.get(id);
          if (fid) teachOf.set(fid, new Set([...(teachOf.get(fid) || []), x]));
        })
      );
    const byFam = {};
    Object.entries(photos || {}).forEach(([tid, L]) =>
      (L || []).forEach(p => {
        // its entry's family only for a species fish.json does not know: a species out of the game (its family in no
        // circle by the content editor: treeStructure) never lends its photos to the other family of its entry.
        // A genus-level photo (gl, sp its genus id) goes to its genus's family, and plays for its genus unit only
        // (treeGenUnits), never for a species.
        const gl = p && p.gl && gens.get(p.sp),
          fid = gl ? gl.family : famOf.get(p && p.sp) || (sp.has(p && p.sp) ? null : fam0(tid));
        if (fid) (byFam[fid] = byFam[fid] || []).push(p);
      })
    );
    (F.families || []).forEach(t => {
      // how common its species are: near Dauin for the fish, over the subject's own area where its tree gives one
      // (present.area: the sea slugs' distinct observers in the Philippines)
      const dauin = (t.species || []).reduce((a, id) => {
          const p = (sp.get(id) || {}).present || {};
          return a + ((F.area ? p.area : p.dauin) || 0);
        }, 0),
        imrGen = (t.genera || []).map(id => gens.get(id)).filter(g => g && g.imr);
      gen[t.id] = {
        id: t.id,
        name: t.name,
        // The label's singular for a sentence (fish.json sing, tools/build_fish.py family_singular; core.js unitSay), null
        // for a label that names two groups; absent for a unit whose name is no plural (a sea slug family's).
        ...('sing' in t ? {sing: t.sing} : {}),
        // The line under its name: the scientific name or names (the book's family is not always one taxonomic family),
        // then IMR's name when it differs (the IMR tag), or the IMR entry that teaches its species.
        fam: [
          (t.sci || []).join(', '),
          t.imr && t.imr !== t.name ? ORG.short + ': ' + t.imr : '',
          t.imrWith ? ORG.course + ': with the ' + t.imrWith : ''
        ]
          .filter(Boolean)
          .join(' · '),
        wfam: [],
        imrName: t.imr || '', // the IMR tag (IMR's name), read by the opening for "I'm at IMR" (model.js openPick)
        fish: 1,
        circle: t.circle,
        group: t.group || 0,
        ig: t.group || 0,
        forms: t.group ? ['g' + t.group] : [],
        look: [...new Set((t.look || []).map(([id]) => id).filter(id => id !== t.id))],
        lk: (t.look || []).map(([id, txt]) => [id, txt]),
        // Each look-alike line's source: the family's own (fish.json lsrc), else the slides; then the source the content
        // editor gave with a rewording (contentApply esrc).
        lsrc: treeLookSrc(t),
        qt: t.cues && t.cues.length ? t.cues : null,
        // The source given with an edit of its tips (contentApply esrc; rule C2), shown with them (idtips.js tipsList).
        ...(t.cues && t.cues.length && t.esrc && t.esrc.cues ? {qsrc: t.esrc.cues} : {}),
        sum: t.why || t.note || '',
        phase: t.phase || [],
        // The names IMR uses inside it (its sub-entries: Chromis, Anemonefish, Bannerfish...), each once.
        sub: [...new Set(imrGen.map(g => g.imr))],
        cm: Math.round(Math.sqrt(dauin)),
        levels: 1,
        // nd: one of Pierre's own photos taken outside Dauin (the credit's "Dauin" tag is for his Dauin photos).
        views: {
          wide: easyRank(
            (byFam[t.id] || [])
              .filter(p => p && p.f && p.src && !sheetOnly(p))
              .map(p => (p.own && p.loc && p.loc !== 'dauin' ? {...p, nd: 1} : p)),
            undefined,
            false
          )
        },
        ...(start.has(t.id) ? {first: 1} : {}),
        // its taxonomic group's number in the tree's taxa (the sea slugs': tools/seaslug_groups.json), the Learn page's
        // heading above its block (learn.js viewList); display only
        ...(t.tgroup ? {tg: t.tgroup} : {}),
        ...(t.wink ? {wink: t.wink, note: t.note || ''} : {}),
        // Its juvenile classes and its variant thresholds, when it has them (fish.json juv, varAt): the kind of each
        // variant photo of its units and when it comes in (varKindOf, VAR_AT; model.js varKind, varAtOf).
        ...(t.juv ? {juv: t.juv} : {}),
        ...(t.varAt ? {varAt: t.varAt} : {}),
        names: treeNames(t, imrGen, [...(teachOf.get(t.id) || [])]),
        // Its scientific names among them (its own, its IMR genera's, its IMR entries' families): never read in an English
        // plural or singular (treeTypeNames: never "Amphiprions").
        // scopes: the names among them that designate part of it only, an IMR genus or sub-entry (Chromis, Anemonefish,
        // Clownfish, Unicornfish), each with the species it designates (treeTypeNames sc).
        scopes: fishScopes(imrGen, [...(teachOf.get(t.id) || [])]),
        sciNames: [...new Set([...(t.sci || []), ...imrGen.map(g => g.name), ...[...(teachOf.get(t.id) || [])].map(x => x.fam)])].filter(
          Boolean
        ),
        ...([...(teachOf.get(t.id) || [])].flatMap(fishOften).length ? {oft: [...(teachOf.get(t.id) || [])].flatMap(fishOften)} : {})
      };
    });
    Object.values(gen).forEach(g => {
      if (g.views.wide.length) g.cover = easyCover(g.views.wide).f;
    });
    // A subject whose game units are its genera from the start (unit 'genus', SUBJECTS unitRank: the sea slugs): its
    // families stay in gen as structure (the sheets, the blocks, a genus's parent) and its genera are the units of its
    // circles (treeGenUnits); app.js treeGenera completes their records. Otherwise (the fish) the families are the units.
    const byGen = unit === 'genus' ? treeGenUnits(F, gen, sp) : null;
    if (byGen) byGen.forEach(g => (gen[g.id] = g));
    const ids = byGen ? byGen.map(g => g.id) : Object.keys(gen),
      play = n => !gen[n].wink,
      sh = {},
      shAdd = (id, p) => p && p.f && p.src && id && !(sh[id] = sh[id] || []).some(x => x.f === p.f) && sh[id].push({...p, use: 'ref'});
    Object.entries(sheet || {}).forEach(([id, L]) => (L || []).forEach(p => shAdd(id, p)));
    Object.values(photos || {}).forEach(L => (L || []).filter(sheetOnly).forEach(p => shAdd(p.sp, p)));
    return {
      gen,
      sheet: sh,
      c1: ids.filter(n => play(n) && gen[n].circle === 1),
      c2: ids.filter(n => play(n) && gen[n].circle === 2),
      c3: ids.filter(n => play(n) && gen[n].circle === 3),
      winks: Object.keys(gen).filter(n => !play(n)),
      key: F.key ? {id: F.key.id, region: F.key.region, cite: F.key.cite, short: F.key.short} : null,
      groups: (F.key && F.key.groups) || [],
      // the taxonomic groups its families sit in (the tree's taxa: {cite, short, groups [{n, title}]}), when it has them
      ...(F.taxa ? {taxa: F.taxa} : {}),
      ...(byGen ? {unit: 'genus'} : {})
    };
  }
  // The fish units as the full replay reads them (replayProgress gen: each unit's look-alikes and family line, for the
  // look-alike prior of a mix-up and the unit wrongly given): the families of treeGen, the scientific genera of app.js
  // treeGenera (treeGenSets: each with its sibling genera as look-alikes and its family's line) and the species units,
  // from fish.json alone (no photo changes them). The sync sheet builds it from fish.json (Code.gs subjGen_);
  // tests/fishreplay.test.js checks it against the app's units. unit 'genus' (the sea slugs): the genus units treeGen
  // plays from the start (treeGenUnits), and no scientific genera or common-name species units.
  // Both: the species by their scientific names (treeSpUnits 'sci', under their genus units), so the sheet replays an
  // answer on one as the game scores it (docs/reviews/2026-11-18-species-step2-plan.md §2.6).
  function treeReplayGen(F, unit) {
    const X = treeGen(F || {}, {}, undefined, unit),
      out = {},
      gens = new Map(((F && F.genera) || []).map(g => [g.id, g])),
      sci = () => treeSpUnits(F || {}, X, 'sci').forEach(u => (out[u.id] = {look: u.look.slice(), fam: u.fam, from: u.from}));
    Object.values(X.gen).forEach(g => (out[g.id] = {look: g.look.slice(), fam: g.fam}));
    if (X.unit === 'genus') {
      // and the genera a specialist source names as its look-alikes (the tree's genus look, across families), as
      // app.js treeGenera adds them, so the sheet's replay reads the app's units
      Object.keys(out).forEach(id => {
        const G = gens.get(id);
        if (G && Array.isArray(G.look)) out[id].look = [...new Set([...out[id].look, ...G.look.filter(o => X.gen[o])])];
      });
      sci();
      return out;
    }
    treeGenSets(F, X).forEach(({E, by}) => {
      const ids = [...by.keys()];
      ids.forEach(id => (out[id] = {look: ids.filter(o => o !== id), fam: E.name + (E.fam ? ' · ' + E.fam : '')}));
    });
    // The species units (treeSpUnits, below), each with its look-alikes, its family line and the unit it starts from
    // (from: abilityOf), so the replay counts a species picked wrongly as the game does (rule L2) and starts a species
    // from its family's ability as the game does.
    treeSpUnits(F || {}, X).forEach(u => (out[u.id] = {look: u.look.slice(), fam: u.fam, from: u.from}));
    sci();
    return out;
  }
  // The levels of a tree subject's units (Q398, the integrator's call: docs/reviews/2026-11-18-species-step2-plan.md
  // §2.1), one table that every part building or reading a species unit reads (treeSpUnits, treeReplayGen,
  // treeScoreTree; Code.gs unitUp_), never a prefix of its own: pre, the prefix of its ids; rank, the rank it is logged
  // at; kind, the name a species level is asked by (cn its common names, sci its scientific name); parent, the level it
  // hangs from (the unit it starts from, abilityOf from, and opens after); plain, its ids keep letters and digits only
  // after the prefix (a key the log's and the board's patterns always pass: sci:xgoniobranchussp5).
  const LEVELS = {
    family: {pre: 'f:', rank: 'family', parent: null},
    genus: {pre: 'g:', rank: 'genus', parent: 'family'},
    cn: {pre: 's:', rank: 'species', kind: 'cn', parent: 'family'},
    sci: {pre: 'sci:', rank: 'species', kind: 'sci', parent: 'genus', plain: true}
  };
  // A species' unit id at a species level (LEVELS cn or sci): s:s091, sci:s091, sci:xgoniobranchussp5.
  // sub: the subject whose ids the caller holds in the scheme's spelling (core.js idSwitched): then seaslug:sciname:s119434,
  // by the subject's alias table (idUp); else the id in use before it. A caller that reads a content file passes
  // idSubjectOf(F): a file's units are spelt as its own ids are.
  const spUnitId = (lv, id, sub) => {
    const o = LEVELS[lv].pre + (LEVELS[lv].plain ? String(id).replace(/[^A-Za-z0-9]/g, '') : String(id));
    return sub && idSwitched(sub) ? idUp(o, sub) : o;
  };
  // The subject whose scheme spells the ids of a built file F (its first family's or genus's id says it), '' for a file
  // whose ids are the old ones (and for any other).
  const idSubjectOf = F => {
    const x = ((F && F.families) || [])[0] || ((F && F.genera) || [])[0],
      p = x && idParts(x.id);
    return p ? p.subject : '';
  };
  // A unit's level (its LEVELS key), '' for a unit with no prefix (a coral genus). An id of the scheme names its rank
  // (ID_RANKS), a flat subject's genus having no level.
  const levelOf = id => {
    const p = idParts(id);
    if (p)
      return (SUBJECTS.find(S => S.id === p.subject) || {}).flat
        ? ''
        : Object.keys(ID_RANKS).find(k => ID_RANKS[k] === p.rank && LEVELS[k]) || '';
    return Object.keys(LEVELS).find(k => String(id || '').startsWith(LEVELS[k].pre)) || '';
  };
  // The species units of a tree subject at species level lv (docs/spec/fish-game.md "Fish species, step 1: by common
  // name" and "Species by scientific name (step 2)"): 'cn' (the default), s:<species id>, by common name; 'sci',
  // sci:<the id in letters and digits> (spUnitId), by scientific name. Each with s (its fish.json record), family, fam,
  // look (the other species units of its family, rule L7), from (the unit a species never answered starts from,
  // abilityOf: its family at 'cn'; at 'sci' its genus unit, also its genus) and decl (its declared look-alikes,
  // spDecl). X: treeGen's units when built already (at 'sci', at the subject's unit rank). The app's units (app.js
  // treeGenera) and the sheet's replay (treeReplayGen) read this one list.
  function treeSpUnits(F, X, lv = 'cn') {
    const X0 = X || treeGen(F || {}, {}),
      G = X0.gen,
      sp = new Map(((F && F.species) || []).map(s => [s.id, s])),
      sub = idSubjectOf(F), // the units are spelt as the file's own ids are
      out = [];
    if (lv === 'sci') {
      treeGenSets(F || {}, X0).forEach(({f, E, by}) => {
        const gOf = new Map([...by].flatMap(([g, L]) => L.map(s => [s.id, g]))),
          L = [...new Set([...(f.species || []).filter(id => gOf.has(id)), ...gOf.keys()])].map(id => sp.get(id)).filter(Boolean),
          ids = L.map(s => spUnitId('sci', s.id, sub)),
          fam = E.name + (E.fam ? ' · ' + E.fam : '');
        L.forEach((s, i) =>
          out.push({id: ids[i], s, family: f.id, genus: gOf.get(s.id), look: ids.filter(o => o !== ids[i]), fam, from: gOf.get(s.id)})
        );
      });
      return spDecl(out, lv, sub);
    }
    ((F && F.families) || []).forEach(f => {
      const E = G[f.id];
      if (!E || E.wink) return;
      const L = (f.species || []).map(id => sp.get(id)).filter(s => s && (s.cn || []).length),
        ids = L.map(s => spUnitId('cn', s.id, sub)),
        fam = E.name + (E.fam ? ' · ' + E.fam : '');
      L.forEach((s, i) => out.push({id: ids[i], s, family: f.id, look: ids.filter(o => o !== ids[i]), fam, from: f.id}));
    });
    return spDecl(out, lv, sub);
  }
  // A species unit's declared look-alikes (decl; model.js declaredOf), as a genus unit's are (app.js treeGenera decl): the
  // species its record's look names (the decided species pairs a specialist source names, tools/seaslug_source.json
  // lookalikes: Q377, Q390 D; a row [id, words] or the id), at the same level, those with a unit of their own only. Its
  // look holds them too, after the other species of its family: the same set when the pair is inside one family, as every
  // decided pair is, so the sheet's replay (treeReplayGen, which reads look, never decl) is unchanged. No look: decl empty.
  function spDecl(out, lv, sub) {
    const has = new Set(out.map(u => u.id));
    out.forEach(u => {
      u.decl = [...new Set(((u.s && u.s.look) || []).map(y => spUnitId(lv, pairIdOf(y), sub)))].filter(o => o !== u.id && has.has(o));
      u.look = [...new Set([...u.look, ...u.decl])];
    });
    return out;
  }
  // The tree of a subject's global score as the app makes it (app.js UNITS tree: treeScoreTree over treeGen's units and
  // its genera), from its tree file alone. unit: the rank of the game's units (SUBJECTS unitRank, as treeGen and
  // treeReplayGen take it): the fish's families, the sea slugs' genera, on the trunk. The sync sheet ranks the subject's
  // leaderboard by it, made with its replay's units under the structure in force (SUBJECTS replayed tree; Code.gs
  // subjRpl_, board_), so a Publish of its structure moves the board's weights with the replays, whether a device saves
  // or not. tests/structure.test.js checks it is the app's tree, with and without a structure edit. With the species
  // units (app.js treeSp), a player with no species unit gets the same % on either tree (the few species whose common
  // and cn fields disagree move the raw score by about 1e-6).
  // With the scientific species (treeScoreTree sci): every species with a scientific unit has its own entry,
  // that unit in its scientific place; a player with no such unit answered gets the same % as on the tree without them.
  function treeBoardTree(F, unit) {
    const X = treeGen(F || {}, {}, undefined, unit);
    return treeScoreTree({...X, gen: {...treeReplayGen(F, unit), ...X.gen}}, F || {}, true, true);
  }
  // The fish structure in force (SUBJECTS fish structure apply; docs/spec/content.md "Structure: circles and look-alike
  // pairs", The fish): fish.json F with the content editor's circles and pairs X ({circle: Map family id -> 1, 2, 3 or
  // null, pairs: [{a, b, v: 1 or null, src}]}, each a change from F: structApply) written as the build writes them. An
  // added pair's line has no words and its source is the editor's, else EDITOR_PAIR. A new object sharing every record
  // it does not change; F itself when X changes nothing.
  const EDITOR_PAIR = 'Added by the content editor';
  function treeStructure(F, X) {
    const C = (X && X.circle) || new Map(),
      P = (X && X.pairs) || [],
      fams = F.families || [],
      base = new Map(fams.map(f => [f.id, f.circle])),
      now = id => (C.has(id) ? C.get(id) : base.get(id)),
      moved = new Set([...C.keys()].filter(id => base.has(id) && C.get(id) !== base.get(id))),
      gone = new Set([...base.keys()].filter(id => now(id) == null));
    if (!moved.size && !P.length) return F;
    const out = {...F},
      rows = f => (Array.isArray(f.look) ? f.look : []),
      has = (f, o) => rows(f).some(y => Array.isArray(y) && y[0] === o),
      add = new Map(),
      drop = new Map(),
      put = (m, k, v) => m.set(k, [...(m.get(k) || []), v]);
    P.forEach(x => {
      if (gone.has(x.a) || gone.has(x.b)) return;
      if (x.v === 1) (put(add, x.a, [x.b, x.src]), put(add, x.b, [x.a, x.src]));
      else (put(drop, x.a, x.b), put(drop, x.b, x.a));
    });
    out.families = fams
      .filter(f => !gone.has(f.id))
      .map(f => {
        const A = (add.get(f.id) || []).filter(([o]) => !has(f, o)),
          D = new Set([...(drop.get(f.id) || []), ...gone]),
          cut = rows(f).some(y => Array.isArray(y) && D.has(y[0]));
        if (!moved.has(f.id) && !A.length && !cut) return f;
        const r = {...f};
        if (moved.has(f.id)) r.circle = now(f.id);
        if (cut || A.length) r.look = [...rows(f).filter(y => !(Array.isArray(y) && D.has(y[0]))), ...A.map(([o]) => [o, ''])];
        if (A.length) r.lsrc = {...treeLookSrc({...f, esrc: null}), ...Object.fromEntries(A.map(([o, s]) => [o, s ? s.t : EDITOR_PAIR]))};
        return r;
      });
    if (!moved.size) return out;
    out.genera = (F.genera || []).filter(g => !gone.has(g.family)).map(g => (moved.has(g.family) ? {...g, circle: now(g.family)} : g));
    out.species = (F.species || []).map(s => {
      if (!moved.has(s.family)) return s;
      if (!gone.has(s.family)) return {...s, circle: now(s.family)};
      const r = {...s};
      ['circle', 'family', 'genus', 'cmi'].forEach(k => delete r[k]);
      return {...r, out: 'family in no circle'};
    });
    const famOf = new Map((F.species || []).filter(s => s.family).map(s => [s.id, s.family]));
    out.teach = (F.teach || []).map(t => {
      const fs = [...new Set((t.species || []).map(id => famOf.get(id)).filter(Boolean))];
      if (!fs.some(id => moved.has(id))) return t;
      const cs = fs.map(now).filter(c => c != null),
        r = {...t};
      if (cs.length) r.circle = Math.min(...cs);
      else delete r.circle;
      return r;
    });
    if (Array.isArray(F.start)) {
      const tc = new Map(out.teach.map(t => [t.id, t.circle]));
      out.start = F.start.filter(id => tc.get(id) === 1);
    }
    return out;
  }
  // ---- Genera by name: the structure of a subject whose units are data.json's genus records ----
  // Where its genus records sit: gen (the slate) and x.gen (Millepora, the bonus and Coral ID Key genera), by name.
  const GEN_AT = ['gen', 'x.gen'];
  // The units its replay reads (Code.gs dataJson_ and subjRpl_, replayProgress gen): each genus of d's gen and
  // x.gen (gen's first) with its look-alikes (look, names only) and its family (fam).
  function genLooks(d) {
    const out = {};
    GEN_AT.forEach(at => {
      const G = atPath(d || {}, at);
      Object.keys(isObj(G) ? G : {}).forEach(n => {
        if (!out[n] && isObj(G[n]))
          out[n] = {look: (Array.isArray(G[n].look) ? G[n].look : []).filter(x => typeof x === 'string'), fam: String(G[n].fam || '')};
      });
    });
    return out;
  }
  // The pairs in force written into data.json R (SUBJECTS structure apply), by lookStructure on the genus records: an
  // added pair's lsrc line is the source the editor gave, else EDITOR_PAIR (never IMR's or the Coral Finder's words).
  function genStructure(R, X) {
    return lookStructure(R, X, GEN_AT, (old, s) => old || (s ? s.t : EDITOR_PAIR));
  }
  // The look-alike pairs in force written into built file R (SUBJECTS structure apply; docs/spec/content.md "The
  // corals' structure" and "The sea slugs' structure"), for a subject whose pairs are node ids in each record's look
  // with their lines in its lsrc by the other id: the editor's pairs X ({pairs: [{a, b, v: 1 or null, src}]}, each a
  // change from R: structApply) on both records of each pair. at: where the records sit (paths of lists by id or of
  // maps by name, as contentRecs reads them); line(old, src): an added pair's lsrc line, from the record's line for
  // that other node (undefined: none) and the editor's source (null: none). A new object sharing every record it does
  // not change; R itself when X changes nothing.
  function lookStructure(R, X, at, line) {
    const P = (X && X.pairs) || [];
    if (!P.length) return R;
    const add = new Map(),
      drop = new Map(),
      put = (m, k, v) => m.set(k, [...(m.get(k) || []), v]);
    P.forEach(x => (x.v === 1 ? (put(add, x.a, [x.b, x.src]), put(add, x.b, [x.a, x.src])) : (put(drop, x.a, x.b), put(drop, x.b, x.a))));
    const made = new Map(),
      one = (id, g) => {
        if (made.has(g)) return made.get(g);
        const look = Array.isArray(g.look) ? g.look : [],
          ls = isObj(g.lsrc) ? g.lsrc : {},
          D = new Set(drop.get(id) || []),
          A = (add.get(id) || []).filter(([o], i, L) => !look.includes(o) && L.findIndex(y => y[0] === o) === i),
          now = new Set(A.map(([o]) => o));
        let r = g;
        if (A.length || look.some(o => D.has(o)) || Object.keys(ls).some(o => D.has(o))) {
          const l2 = Object.fromEntries(Object.entries(ls).filter(([o]) => !D.has(o)));
          A.forEach(([o, s]) => (l2[o] = line(l2[o], s || null)));
          r = {...g, look: [...look.filter(o => !D.has(o)), ...A.map(([o]) => o)], lsrc: l2};
          if (Array.isArray(g.dlook) && g.dlook.some(o => now.has(o))) {
            const dl = g.dlook.filter(o => !now.has(o));
            if (dl.length) r.dlook = dl;
            else delete r.dlook;
          }
        }
        made.set(g, r);
        return r;
      },
      out = {...R},
      done = new Set();
    (Array.isArray(at) ? at : [at]).forEach(a => {
      const G = atPath(R, a),
        L = Array.isArray(G)
          ? G.map((g, i) => [isObj(g) && g.id != null ? String(g.id) : null, i])
          : Object.keys(isObj(G) ? G : {}).map(n => [n, n]);
      L.forEach(([n, i]) => {
        if (n == null || !isObj(G[i]) || (!add.has(n) && !drop.has(n))) return;
        const r = one(n, G[i]);
        if (r !== G[i]) contentBox(out, R, a, done)[i] = r;
      });
    });
    return done.size ? out : R;
  }
  // The pairs of a subject whose lsrc lines are lists of sources [{t, u}] (the sea slugs' genera, seaslug.json genera,
  // tools/seaslug_game.py genus_looks; SUBJECTS structure apply): an added pair's line is the sources its record holds
  // already for it (a data look-alike's iNaturalist counts) with the editor's after them, else the editor's alone, else
  // EDITOR_PAIR's words as its one source.
  function srcsStructure(F, X) {
    return lookStructure(F, X, 'genera', (old, s) => {
      const L = Array.isArray(old) ? old : [];
      return s ? [...L, s] : L.length ? L : [{t: EDITOR_PAIR}];
    });
  }
  // The ★ rule under the content editor's pairs (rule L5): a starred genus is on the slate because
  // it looks like surveyed genera, and opens only after the ones its card names (starRefs: its own look-alikes that are
  // surveyed genera of the lecture group it is shown in). Every starred genus of the base has some; a withdrawn pair could
  // leave one with none (Alveopora and Halomitra have one look-alike each), and it would then open at any time and be
  // shown in no group. Of the pair changes P that apply ([{key, a, b, v}]: structEntries), the withdrawals refused: every
  // addition first (they only add references), then the withdrawals in key order, each refused when it leaves a starred
  // genus of either side with no reference, so two devices' withdrawals merged keep the first and hold the other,
  // whatever order they were made in. A Set of their keys (structEntries: orphaned, why hold; never applied).
  function starHold(R, P) {
    const held = new Set(),
      W = (P || []).filter(x => x.v !== 1).sort((x, y) => (x.key < y.key ? -1 : x.key > y.key ? 1 : 0));
    if (!W.length) return held;
    const G = (R && R.gen) || {},
      X = xGen(R),
      d = {gen: {}, x: {gen: {}}},
      copy = g => ({...g, look: Array.isArray(g.look) ? g.look.slice() : []});
    Object.keys(X).forEach(n => isObj(X[n]) && (d.x.gen[n] = copy(X[n])));
    Object.keys(G).forEach(n => isObj(G[n]) && (d.gen[n] = G[n] === X[n] ? d.x.gen[n] : copy(G[n])));
    const rec = n => d.gen[n] || d.x.gen[n],
      star = n => !!d.gen[n] && !d.gen[n].n && !d.x.gen[n] && starRefs(R, n).length > 0;
    (P || [])
      .filter(x => x.v === 1)
      .forEach(x => {
        const a = rec(x.a),
          b = rec(x.b);
        if (!a || !b) return;
        if (!a.look.includes(x.b)) a.look.push(x.b);
        if (!b.look.includes(x.a)) b.look.push(x.a);
      });
    W.forEach(x => {
      const a = rec(x.a),
        b = rec(x.b);
      if (!a || !b) return;
      const la = a.look,
        lb = b.look;
      a.look = la.filter(o => o !== x.b);
      b.look = lb.filter(o => o !== x.a);
      if ([x.a, x.b].some(n => star(n) && !starRefs(d, n).length)) {
        a.look = la;
        b.look = lb;
        held.add(x.key);
      }
    });
    return held;
  }
  // The fish game photos: the photos in play (Pierre's adds, the candidates and reference photos judged sure), downloaded
  // to R2 (fish-game.json, tools/fish_game.py, run by the Candidate photos workflow after each Publish). No fish photo is
  // shown straight from iNaturalist or FishBase.
  // treePhotoOn(F, f, sid): photo f is in play for species sid, F being curation.json fish: add names sid, the photo is neither
  // rejected (seen) nor excluded, and its Not this (out), if set, names that same species (tools/fish_game.py fish_on is
  // its copy).
  const treePhotoOn = (F, f, sid) => {
    const o = ((F && F.out) || {})[f];
    return ((F && F.add) || {})[f] === sid && !(F.seen || {})[f] && !(F.exclude || {})[f] && (!o || o === sid);
  };
  // The count tag (judging/FISH.md "Tags", the code's 7th letter) and play: 1 one fish, s several of its kind, o other
  // species in view with no risk of taking one for the subject at the game's rank (in play), k other species one could
  // take for the subject at that rank (never in play: rule P3), x the subject not obvious; m, the legacy code for other
  // species before o and k, reads as not sorted yet, so as k until it is sorted.
  // TREE_COUNT.play: the counts an automatic route may put in play (autosort.js fishSure, tools/fish_game.py
  // judged_sure); TREE_COUNT.other: the counts never in play, whatever the route, Pierre's adds included.
  const TREE_COUNT = {play: '1so', other: 'km'};
  // treeCount(mine, pass): the count in force on a photo, from Pierre's tags (mine, curation.json fish tags) first, else
  // the pass's or the game record's (pass, a jt); his legacy m is refined by the pass's o or k (the re-judge, which
  // tools/fish_game.py writes into the game record's jt). '' with no tag. tools/fish_game.py count_of is its copy.
  const treeCount = (mine, pass) => {
    const c = String(mine || '').charAt(6),
      q = String(pass || '').charAt(6);
    return c === 'm' && /^[ok]$/.test(q) ? q : c || q;
  };
  // A photo with other species one could take for its subject, or not sorted yet (k, m): never in play (rule P3).
  const treeOther = (mine, pass) => {
    const c = treeCount(mine, pass);
    return !!c && TREE_COUNT.other.includes(c);
  };
  // treePhotoIn(F, p, gone): game record p (fish-game.json) is in play, the one notion of "in play": Pierre's own add (treePhotoOn
  // on its species), or a photo that entered by itself (p.auto: a candidate judged sure, a reference photo judged at the
  // reference level; tools/fish_game.py in_play) whose photo id (treePid) he did not reject, exclude or move with Not
  // this (gone: treeGone; tools/fish_game.py fish_in is its copy). An auto-sort add he undid (log code '-a...',
  // autosort.js fishUndo) counts as decided against too. Never a photo whose count in force (treeCount) is other species
  // one could take for its subject (treeOther): the admin passes his tag (mine), so it applies at once there; the
  // players' curation leaves the tags out (tools/curplay.py), so the app reads the record's jt.
  const treeGone = (cur, F = (cur && cur.fish) || {}) =>
    new Set(
      [
        ...['seen', 'exclude', 'out'].flatMap(k => Object.keys(F[k] || {})),
        ...Object.values(F.auto || {}).flatMap(d => Object.keys(d || {}).filter(f => /^-a/.test(String(d[f])))),
        ...Object.keys((cur && cur.exclude) || {})
      ].map(f => treePid(f))
    );
  // mine: Pierre's tag on the photo (curation.json fish tags), passed by the admin only (autosort.js fishGameIn).
  const treePhotoIn = (F, p, gone, mine) =>
    !!p && (treePhotoOn(F, p.f, p.sp) || (!!p.auto && !gone.has(treePid(p.f)))) && !treeOther(mine, p.jt);
  // A photo's identity across the lists (tools/fish_game.py pid): i + its iNaturalist photo id (sheet photo fi<id>, candidate
  // fish-<species>-cand-<id>), b + its FishBase file stem (candidate fish-<species>-cand-fb-<stem>, reference or sheet
  // photo fb<stem>, so Pierre's curation of a FishBase candidate applies to its reference copy too),
  // else its name.
  function treePid(f) {
    const s = String(f),
      m = /^fi(\d+)$/.exec(s) || /-cand-(\d+)[cd]?$/.exec(s),
      b = /-cand-fb-(.+)$/.exec(s) || /^fb(.+)$/.exec(s);
    return m ? 'i' + m[1] : b ? 'b' + b[1] : s;
  }
  // fish-game.json's short form (docs/ARCHITECTURE.md "Fish content"; tools/fish_short.py writes it, this is its copy):
  // a record's o, an iNaturalist observation, as its id alone, and its src, the original on iNaturalist's open-data
  // bucket, as its extension alone when the photo is the record's own (the id in its name, treePid). treeGameRow gives a
  // record its addresses back, keys in their order; a record already whole is the same object. treeGameRead: the file,
  // every record whole. Every reader of fish-game.json reads it through treeGameRead: the app (fishLoad), the admin, the
  // sheet's photo pools (POOLS entries), the tools and the tests.
  const TREE_OBS = 'https://www.inaturalist.org/observations/',
    TREE_ORIG = 'https://inaturalist-open-data.s3.amazonaws.com/photos/';
  const treeGameRow = p => {
    if (!p || typeof p !== 'object') return p;
    const id = (/^i(\d+)$/.exec(treePid(p.f)) || [])[1],
      o = typeof p.o === 'string' && /^\d+$/.test(p.o),
      s = typeof p.src === 'string' && /^[a-z0-9]{2,5}$/.test(p.src) && !!id;
    if (!o && !s) return p;
    return {...p, ...(o ? {o: TREE_OBS + p.o} : {}), ...(s ? {src: TREE_ORIG + id + '/original.' + p.src} : {})};
  };
  const treeGameRead = G =>
    G && G.photos && typeof G.photos === 'object'
      ? {...G, photos: Object.fromEntries(Object.entries(G.photos).map(([t, L]) => [t, Array.isArray(L) ? L.map(treeGameRow) : L]))}
      : G;
  // treePhotos(first, game, cur): {teaching id: [photo]}, what treeGen takes (docs/spec/fish-photos.md "In the game"
  // and "First photos"). game: fish-game.json photos (each with sp, the species it is in play for); first:
  // fish-photos.json's first photos, read only while game is empty; cur: curation.json (or a draft), null when not
  // loaded (the lists as they are). A photo shows only while in play (treePhotoIn) and not excluded for good (curation
  // exclude, by name or photo id). treeCur(S, cur): the curation as the tree engine reads it for subject S: S's own
  // part (SUBJECTS admin.cur) under the fish's key, the rest as it is; a subject with no part gets none; null stays
  // null.
  const treeCur = (S, cur) => {
    const k = S && S.admin && S.admin.cur;
    return cur && k ? {...cur, fish: cur[k]} : cur;
  };
  function treePhotos(first, game, cur) {
    const F = cur && cur.fish,
      X = (cur && cur.exclude) || {},
      xid = new Set(Object.keys(X).map(treePid)),
      gone = F ? treeGone(cur) : xid,
      G = game && Object.keys(game).length ? game : first || {},
      out = {};
    Object.entries(G).forEach(([t, L]) => {
      out[t] = (L || []).filter(p => p && p.f && p.sp && (!F || treePhotoIn(F, p, gone)) && !X[p.f] && !xid.has(treePid(p.f)));
    });
    return out;
  }
  // treeObs(p): a photo's observation (a fish, a colony: rule P4, one question, one observation), an iNaturalist
  // observation by its id alone (fish-game.json's short o or a whole address), else its o as it is (a FishBase page),
  // else the photo's own name.
  const treeObs = p => {
    const o = p && p.o;
    if (!o) return String((p && p.f) || '');
    const s = String(o);
    return s.startsWith(TREE_OBS) ? s.slice(TREE_OBS.length) : s;
  };
  // The per-player reserve (docs/spec/reserve.md; docs/LEARNING.md "The reserve in the game"): per player and unit with
  // a mastery exam, a few observations that player never sees in practice and their exam asks first (model.js examSet),
  // logged |h. One rule for every subject (rule S1), stateless, on the units as built (reserveOf, reserveSplit): which
  // (resHash order), eligible (resOut, resCards: never Pierre's own, rule P1) and how many (RESERVE: target, keep,
  // floor) as the spec says. No replay reads it (rules D8, D9).
  const RESERVE = {target: 15, keep: 8, floor: 30};
  // A player's stable id for the reserve: an account's name (the sheet's Answers player, any case), else "~anon <id>",
  // the device's anonymous id as the sheet logs its answers (sync.js anonId).
  const reserveId = w =>
    String(w || '')
      .trim()
      .toLowerCase();
  // A 32-bit hash of a string (FNV-1a, then murmur3's finaliser so ids that share a prefix or a suffix spread), as a
  // fixed-width hex string: the same on every device and in the sheet.
  const resHash = s => {
    let h = 2166136261;
    for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    h ^= h >>> 16;
    h = Math.imul(h, 0x85ebca6b) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35) >>> 0;
    h ^= h >>> 16;
    return (h >>> 0).toString(16).padStart(8, '0');
  };
  // The game photos of unit g in view v, as the games read them (app.js gamePics): its game list (applySlots sl: the
  // corals' IMR lecture photos in, a photo Pierre keeps on the sheet only out), else its view.
  const resGame = (g, v) => {
    const s = ((g && g.sl) || {})[v];
    return (s ? s.game : ((g && g.views) || {})[v]) || [];
  };
  // Every game photo of unit g, every view.
  const unitPics = g => [...new Set(Object.keys({...((g && g.views) || {}), ...((g && g.sl) || {})}).flatMap(v => resGame(g, v)))];
  // A photo that a card shows, or one the reserve never takes on its own: Pierre's own, or one of reference level (its
  // judged qualities, whatever its route or source).
  const resOut = (p, cards) => !!(p.own || refLevel(p) || (cards && (cards.has(p.f) || cards.has(treePid(p.f)))));
  // The files shown on the cards of the units X ({gen, covers}): each unit's cover and ★ pick (coverP), its featured photos
  // (featP, sl feat), and the covers of a species or genus with no unit (X.covers); by name and by treePid.
  const resCards = X => {
    const out = new Set(),
      add = f => f && (out.add(f), out.add(treePid(f)));
    Object.values((X && X.gen) || {}).forEach(g => {
      if (!g) return;
      add(g.cover);
      add(g.coverP && g.coverP.f);
      Object.values(g.featP || {}).forEach(L => (L || []).forEach(p => add(p && p.f)));
      Object.values(g.sl || {}).forEach(s => ((s && s.feat) || []).forEach(p => add(p && p.f)));
    });
    Object.values((X && X.covers) || {}).forEach(p => add(p && p.f));
    return out;
  };
  // reserveOf(X, id): the reserve of player id (reserveId) over the units X ({gen, covers}, as built: app.js build,
  // treeBuild), a Set of species + ' ' + observation. Empty without an id.
  function reserveOf(X, id) {
    const out = new Set(),
      who = reserveId(id);
    if (!who || !X || !X.gen) return out;
    const cards = resCards(X),
      P = new Map(), // species: Map(observation: eligible)
      U = []; // the units with an exam: [id, Set of species, observations in play]
    // a unit by its key in X.gen (a coral genus has no id field), a photo's species (none: the unit's)
    Object.entries(X.gen).forEach(([id, g]) => {
      if (!g || g.wink) return;
      const keys = new Set(),
        S = new Set();
      unitPics(g).forEach(p => {
        if (!p || !p.f) return;
        const s = String(p.sp || id),
          o = treeObs(p),
          M = P.get(s) || P.set(s, new Map()).get(s);
        M.set(o, (M.has(o) ? M.get(o) : true) && !resOut(p, cards));
        keys.add(s + ' ' + o);
        S.add(s);
      });
      if (!g.noex && keys.size) U.push([id, S, keys.size]);
    });
    // An observation any of whose photos, game photo or not, is a card's or one the reserve never takes stays practice:
    // a cover Pierre keeps on the sheet only still shows its colony. The counts above read the game photos alone.
    Object.entries(X.gen).forEach(([id, g]) => {
      if (!g || g.wink) return;
      [
        ...Object.values(g.views || {}).flat(),
        ...Object.values(g.sl || {}).flatMap(s => Object.values(s || {}).flatMap(L => (Array.isArray(L) ? L : []))),
        g.coverP
      ].forEach(p => {
        if (!p || !p.f || !resOut(p, cards)) return;
        const M = P.get(String(p.sp || id));
        if (M && M.has(treeObs(p))) M.set(treeObs(p), false);
      });
    });
    const E = new Map(), // species: its eligible observations in the player's order
      cap = new Map(), // species: the most it may reserve (RESERVE.keep left in practice)
      held = new Map(); // species: its reserved observations
    P.forEach((M, s) => {
      const L = [...M].filter(([, ok]) => ok).map(([o]) => [resHash(who + ' ' + s + ' ' + o), o]);
      L.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1));
      E.set(
        s,
        L.map(x => x[1])
      );
      cap.set(s, Math.max(0, Math.min(L.length, M.size - RESERVE.keep)));
      held.set(s, []);
    });
    // The most observations first (a family before its genera), then by id: one order everywhere.
    U.sort((a, b) => b[2] - a[2] || (a[0] < b[0] ? -1 : 1));
    const room = U.map(([, , n]) => Math.max(0, n - RESERVE.floor)),
      has = U.map(() => 0), // each unit's reserved observations
      of = new Map(); // species: the indexes of its units
    U.forEach(([, S], i) => S.forEach(s => (of.get(s) || of.set(s, []).get(s)).push(i)));
    // Every unit holding species s stays under its floor (room) after one more.
    const fits = s => (of.get(s) || []).every(i => has[i] < room[i]);
    U.forEach(([, S], i) => {
      // its species, the most observations first, then by id
      const L = [...S].sort((a, b) => P.get(b).size - P.get(a).size || (a < b ? -1 : 1));
      let need = Math.min(RESERVE.target, room[i]) - has[i];
      while (need > 0) {
        let took = false;
        for (const s of L) {
          const H = held.get(s);
          if (need <= 0 || H.length >= cap.get(s) || !fits(s)) continue;
          H.push(E.get(s)[H.length]);
          (of.get(s) || []).forEach(j => has[j]++);
          need--;
          took = true;
        }
        if (!took) break;
      }
    });
    held.forEach((L, s) => L.forEach(o => out.add(s + ' ' + o)));
    return out;
  }
  // reserveSplit(X, R): the reserve R (reserveOf) out of every unit's views and game lists, into its held lists by view
  // (g.held {view: [photo]}, each a copy marked ho, one copy per photo across the units): no game, card, sheet or list
  // shows them (they read the views), the mastery exam asks them (model.js examPics). Each unit's views and game lists
  // that change are new objects (never a list another copy of the units shares: the rated world's); returns X.
  function reserveSplit(X, R) {
    if (!X || !X.gen) return X;
    const copy = new Map(),
      ho = p => copy.get(p) || copy.set(p, {...p, ho: 1}).get(p);
    Object.entries(X.gen).forEach(([id, g]) => {
      if (!g) return;
      delete g.held;
      if (!R || !R.size || !g.views) return;
      const out = p => !!p && !!p.f && R.has(String(p.sp || id) + ' ' + treeObs(p)),
        keep = L => L.filter(p => !out(p)),
        held = {},
        put = (v, L) => (held[v] = [...new Set([...(held[v] || []), ...L.filter(out).map(ho)])]);
      // held from the game photos only (resGame: with a game list, never a photo Pierre keeps on the sheet only); a
      // reserved colony's other photos leave the views all the same
      if (Object.values(g.views).some(L => Array.isArray(L) && L.some(out)))
        g.views = Object.fromEntries(
          Object.entries(g.views).map(([v, L]) => [v, Array.isArray(L) && L.some(out) ? (!(g.sl || {})[v] && put(v, L), keep(L)) : L])
        );
      if (Object.values(g.sl || {}).some(s => Object.values(s || {}).some(L => Array.isArray(L) && L.some(out))))
        g.sl = Object.fromEntries(
          Object.entries(g.sl).map(([v, s]) => [
            v,
            Object.fromEntries(
              Object.entries(s || {}).map(([k, L]) => [k, Array.isArray(L) && L.some(out) ? (k === 'game' && put(v, L), keep(L)) : L])
            )
          ])
        );
      if (Object.keys(held).length) g.held = held;
    });
    return X;
  }
  // A unit's reserved photos (reserveSplit): view v's, or every view's.
  const heldOf = (g, v) => (v ? ((g && g.held) || {})[v] || [] : Object.values((g && g.held) || {}).flat());
  // The names a family is known by, accepted when typed (rule S2): the book's name, IMR's (the IMR tag) and the parts of a
  // double one ("Surgeonfish & Unicornfish"), its scientific names, the names IMR uses inside it with their genera
  // (Chromis, Anemonefish, Amphiprion: a finer name, still right), and the other common names curated for the IMR entries
  // teaching its species or their sub-entries (T: aka, tools/fish_source.json, Tang; often: a name in common use that the
  // answer's feedback corrects gently, Clownfish for Anemonefish, fishOften), and the scientific families of those IMR
  // entries (fam: Holocentridae, Syngnathidae): one the book splits names each of its families, so typed it reads as all
  // of them (typeMatchIn shared), never as a slip of one of them (Holocentrinae). The first is the name shown.
  function treeNames(t, imrGen, T) {
    const parts = String(t.imr || '')
      .split(/\s*&\s*|\s+and\s+/)
      .filter(Boolean);
    return [
      ...new Set([
        t.name,
        t.imr,
        ...(parts.length > 1 ? parts : []),
        ...(t.sci || []),
        ...(imrGen || []).flatMap(g => [g.imr, g.name]),
        ...(T || []).flatMap(x => [
          x.fam,
          ...(x.aka || []),
          ...(x.often || []),
          ...(x.sub || []).flatMap(u => [...(u.aka || []), ...(u.often || [])])
        ])
      ])
    ].filter(Boolean);
  }
  // The names of part of a family (treeGen scopes): {name: [species ids]}, its IMR genera (their tag and scientific name:
  // the genus's species) and its IMR entries' sub-entries (their name and other names: the sub-entry's species).
  function fishScopes(imrGen, T) {
    const S = {},
      put = (x, L) => x && (L || []).length && (S[x] = [...new Set([...(S[x] || []), ...L])]);
    (imrGen || []).forEach(g => [g.imr, g.name].forEach(x => put(x, g.species)));
    (T || []).forEach(e => (e.sub || []).forEach(u => [u.name, ...(u.aka || []), ...(u.often || [])].forEach(x => put(x, u.species))));
    return S;
  }
  // The names in common use that a typed answer may give, accepted as right but corrected gently ("✓ Yes, Anemonefish
  // (often called clownfish)", docs/FISH_PATH.md): [[the usual name, the name often used]], from the node's and its
  // sub-entries' often (tools/fish_source.json).
  const fishOften = t => [t, ...(t.sub || [])].flatMap(u => (u.often || []).map(x => [u.name, x]));
  // A whole name, normalised for typing (fish names have several words: "Moorish Idol"): letters only, lower case.
  const typeNormAll = s =>
    String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[^a-z]/g, '');
  // Every name a player may type for the fish entries gen (treeGen; docs/FISH_PATH.md "Typed family names",
  // docs/spec/fish.md "The name index"): [{k, g, old, alt}], old = the name typed when it is not the entry's own (read
  // as the entry), alt marks those as other names, not old ones; a name two entries share names both (typeMatchIn
  // shared); a name in common use carries oft: [usual name, the name often used] (fishOften). drop (SUBJECTS typeDrop):
  // a word a name may be typed without, its short form left out when within the spelling tolerance of another entry's
  // name or short form. Every name is also read in the other number (typeForms), exactly. known (treeNameIndex): the
  // names below the entries, read as the entry they lift to, and the words owned by none, read as such ({known}).
  function treeTypeNames(gen, drop = '', known = []) {
    const out = [],
      // each key of a unit once: key → unit → its entry in out
      at = new Map(),
      // sc: the species a name designates when it names part of the unit only; one key of a unit read by two
      // names takes the wider (no sc: the whole unit; "Surgeonfish", the label's singular, over the sub-entry)
      add = (k, g, x, i, oft, sc) => {
        if (!k) return;
        let G = at.get(k);
        if (!G) at.set(k, (G = new Map()));
        const o = G.get(g);
        if (o) return typeWiden(o, sc);
        const e = {k, g, old: i ? x : '', alt: i ? 1 : 0, nm: x, ...(oft ? {oft} : {}), ...(sc ? {sc} : {})};
        out.push(e);
        G.set(g, e);
      },
      scOf = (g, x) => (g.scopes || {})[x],
      oftOf = (g, k) => (g.oft || []).find(([, o]) => typeNormAll(o) === k);
    Object.values(gen || {}).forEach(g =>
      (g.names || [g.name]).forEach((x, i) => {
        const k = typeNormAll(x);
        add(k, g.id, x, i, oftOf(g, k), scOf(g, x));
      })
    );
    const d = typeNormAll(drop);
    if (!d) return out;
    const cut = new RegExp("^([A-Za-z][A-Za-z '-]*?)[ -]*" + d + '(?:es)?$', 'i'),
      short = out
        .map(o => {
          // a unit's own name (old '') is never read from old: an empty name is no key
          const x = o.old && typeNormAll(o.old) === o.k ? o.old : (gen[o.g].names || [gen[o.g].name])[0],
            m = String(x || '').match(cut),
            k = m ? typeNormAll(m[1]) : '';
          // the short form and its plural, and the name's own plural or singular ("Triggers", "Triggerfishes",
          // "Frogfish": plain right answers, not spellings to fix)
          const one = o.k.endsWith(d + 'es') ? [o.k.slice(0, -2), x.replace(/es$/i, '')] : o.k.endsWith(d) ? [o.k + 'es', x + 'es'] : null;
          return m && k.length >= 3 && k !== o.k
            ? [
                {k, g: o.g, x: m[1].trim(), oft: o.oft, sc: o.sc},
                {k: k + 's', g: o.g, x: m[1].trim() + 's', oft: o.oft, sc: o.sc},
                ...(one ? [{k: one[0], g: o.g, x: one[1].trim(), own: !o.old, oft: o.oft, sc: o.sc}] : [])
              ]
            : [];
        })
        .flat(),
      near = (a, b) => typeDist(a, b) <= TYPE.tol(Math.min(a.length, b.length));
    // A short form is kept unless it is within the tolerance of another unit's name or short form. The names are read by
    // length, each key once with the units it names (byLen: length → key → units) and its letters (bits: key → a bit per
    // letter it holds). A distance is never less than the two lengths' difference, so only the lengths within the
    // tolerance of the short form's are read (lensNear: [length, tolerance]); nor less than the number of letters one
    // key holds and the other lacks (each needs an edit of its own; a swap brings no new letter), so only the keys within
    // the tolerance by their letters are measured (tests/typefast.test.js).
    const byLen = new Map(),
      bits = new Map(),
      reach = new Map(),
      lensNear = n => {
        if (reach.has(n)) return reach.get(n);
        const ms = [...byLen.keys()].map(m => [m, TYPE.tol(Math.min(m, n))]).filter(([m, t]) => Math.abs(m - n) <= t);
        reach.set(n, ms);
        return ms;
      },
      clash = s => {
        const a = bits.get(s.k);
        for (const [m, t] of lensNear(s.k.length))
          for (const [k, gs] of byLen.get(m)) {
            if (!(gs.size > 1 || !gs.has(s.g))) continue;
            // the letters of each that the other lacks, t of them cleared (x & (x - 1) clears one): any left, too far
            let x = a & ~bits.get(k),
              y = bits.get(k) & ~a;
            for (let i = 0; i < t; i++) ((x &= x - 1), (y &= y - 1));
            if (!x && !y && near(s.k, k)) return true;
          }
        return false;
      };
    [...out, ...short].forEach(o => {
      if (!byLen.has(o.k.length)) byLen.set(o.k.length, new Map());
      const L = byLen.get(o.k.length);
      if (!L.has(o.k)) {
        L.set(o.k, new Set());
        let b = 0;
        for (let i = 0; i < o.k.length; i++) b |= 1 << (o.k.charCodeAt(i) % 32);
        bits.set(o.k, b);
      }
      L.get(o.k).add(o.g);
    });
    short.filter(s => !clash(s)).forEach(s => add(s.k, s.g, s.x, s.own ? 0 : 1, s.oft, s.sc));
    // The other number of every common name, as the name it comes from (its own name's: the unit's own, alt 0); never a
    // scientific name's (a unit of a scientific rank, a family's sciNames: "Zebrasomas" is no plural), which keeps its
    // spelling step.
    Object.values(gen || {})
      .filter(g => !g.rank)
      .forEach(g => {
        // The label's singular the record carries (sing, fish.json), the unit's own name too: an exact answer, whatever
        // the rule below makes of the label (Barracudas ends as a singular does).
        if (g.sing) add(typeNormAll(g.sing), g.id, g.sing, 0, oftOf(g, typeNormAll(g.name)), scOf(g, g.name));
        (g.names || [g.name]).forEach(
          (x, i) =>
            !(g.sciNames || []).includes(x) &&
            typeForms(x).forEach(y => add(typeNormAll(y), g.id, y, i, oftOf(g, typeNormAll(x)), scOf(g, x)))
        );
      });
    typeKnown(out, known);
    typeOff(out, known);
    return out;
  }
  // One key of a unit read by two names: the wider of the two (no sc: the whole unit; else the species of both).
  function typeWiden(o, sc) {
    if (!o.sc) return;
    if (!sc) delete o.sc;
    else o.sc = [...new Set([...o.sc, ...sc])];
  }
  // Pierre's 'off' (curation.json fish.names, treeNameIndex: {x, off: family id}), applied once every name is in: no name
  // of that family, in either number, reads x any more, whatever brought it (a genus's common name, the family's own,
  // Chromis); the name is known (another unit's names, at any rank, still read before it: typeMatchIn).
  function typeOff(out, known) {
    (known || [])
      .filter(e => e.off)
      .forEach(e => {
        const ks = new Set([e.x, ...typeForms(e.x)].map(typeNormAll));
        for (let i = out.length - 1; i >= 0; i--) if (out[i].g === e.off && ks.has(out[i].k)) out.splice(i, 1);
        ks.forEach(k => !out.some(o => o.k === k && o.known) && out.push({k, g: '', old: e.x, alt: 1, known: 1, w: 1}));
      });
  }
  // The name index (treeNameIndex) into the typed names: a name with an owner, read as that family ({k, g, old, alt: 1,
  // vr: its role, n, of: how many of the family's species carry it; oft for a name Pierre marks "often"), in both numbers
  // for a word; a name with none, known ({k, g: '', known: 1, w: 1 for a word}), only where it is no unit's name.
  function typeKnown(out, known) {
    const have = new Set(out.filter(o => !o.known).map(o => o.k)),
      seen = new Set(out.map(o => o.k + '|' + o.g)),
      // the first entry of a key and unit that is no known word (key → unit → entry), kept as out grows
      own = new Map(),
      keep = o => {
        if (o.known) return;
        let G = own.get(o.k);
        if (!G) own.set(o.k, (G = new Map()));
        if (!G.has(o.g)) G.set(o.g, o);
      };
    out.forEach(keep);
    (known || [])
      .filter(e => e.g)
      .forEach(e =>
        [e.x, ...(['ss', 'gs'].includes(e.vr) ? [] : typeForms(e.x))].forEach(y => {
          const k = typeNormAll(y);
          if (k.length < 3) return;
          if (seen.has(k + '|' + e.g)) {
            // already a name of that unit (Tang, Chromis): Pierre's "often" still applies to it, and
            // the wider reading holds
            const G = own.get(k),
              o = G && G.get(e.g);
            if (o && e.oft && !o.oft) o.oft = e.oft;
            if (o) typeWiden(o, e.sc);
            return;
          }
          seen.add(k + '|' + e.g);
          have.add(k);
          const n = {
            k,
            g: e.g,
            old: y,
            alt: 1,
            vr: e.vr,
            ...(e.n ? {n: e.n, of: e.of} : {}),
            ...(e.oft ? {oft: e.oft} : {}),
            ...(e.sc ? {sc: e.sc} : {})
          };
          out.push(n);
          keep(n);
        })
      );
    (known || [])
      .filter(e => !e.g)
      .forEach(({x, w}) =>
        [x, ...typeForms(x)].forEach(y => {
          const k = typeNormAll(y);
          if (k.length >= 3 && !have.has(k)) (have.add(k), out.push({k, g: '', old: y, alt: 1, known: 1, ...(w ? {w: 1} : {})}));
        })
      );
  }
  // A name's last word in the other number, for typing (English: Groupers / Grouper, Gobies / Goby, Pipefishes /
  // Pipefish, Sweetlips / Sweetlip): [] for a scientific name (-idae, -inae) or a last word whose number is not plain
  // (Anthias, Chromis, Dascyllus: -as, -is, -us).
  function typeForms(x) {
    const m = String(x || '').match(/^(.*?)([A-Za-z]+)$/);
    if (!m || /i[dn]ae$/i.test(m[2])) return [];
    const [, a, w] = m,
      f = w.match(/fishes$/i)
        ? w.slice(0, -2)
        : w.match(/fish$/i)
          ? w + 'es'
          : w.match(/ies$/i)
            ? w.slice(0, -3) + 'y'
            : w.match(/(ch|sh|x|ss)es$/i)
              ? w.slice(0, -2)
              : w.match(/[^aeiou]y$/i)
                ? w.slice(0, -1) + 'ies'
                : w.match(/(ss|us|is|as)$/i)
                  ? ''
                  : w.match(/s$/i)
                    ? w.slice(0, -1)
                    : w.match(/(ch|sh|x)$/i)
                      ? w + 'es'
                      : w + 's';
    return f && f.length >= 3 ? [a + f] : [];
  }
  // The fish name index (docs/reviews/2026-11-09-shared-common-names.md), for typed answers (treeTypeNames known): each
  // name below the family with the family it lifts to and its role (vr): 'sp' a listed common name of a game species
  // (fish.json cn, every spelling) or a regional one (cnr, accepted when typed), 'ss' a species' scientific name (its PDF
  // name and WoRMS's), 'gs' a genus's scientific name, 'gc' a genus's common name, 'k' a kind word carried by at least 2 of
  // the family's species or all of them (fish.json vn, tools/fish_names.py: razorfish, toby), with n and of; a kind word
  // a family's species carry less than that ('w') is known, owned by none: never read as a slip of another family's
  // name. cur (curation.json fish.names, Pierre's exceptions, written only by the admin): {name: {family id: 'off' (not
  // that family's), 'on' (that family's, the name added or a known word given to it), 'often' (that family's, the
  // feedback naming the family gently)}}. [{x, g: family id or '', vr, n, of, oft, w}].
  function treeNameIndex(F, cur) {
    const out = [],
      fam = new Map(((F && F.families) || []).map(f => [f.id, f])),
      C = Object.fromEntries(Object.entries(cur || {}).map(([x, v]) => [typeNormAll(x), v || {}])),
      // Pierre's word on name x for family g, the name read once
      put = (x, g, vr, n, of, sc) => {
        if (!x || !fam.has(g)) return;
        const c = (C[typeNormAll(x)] || {})[g];
        if (c === 'off') return out.push({x, g: '', vr: 'w', w: 1, off: g});
        const o = c === 'often' && fam.get(g) ? [fam.get(g).name, x] : null,
          // Pierre's on or often gives the name to the whole family, whatever part it named
          whole = ['on', 'often'].includes(c);
        out.push({x, g, vr, ...(n ? {n, of} : {}), ...(o ? {oft: o} : {}), ...(sc && sc.length && !whole ? {sc} : {})});
      };
    const game = ((F && F.species) || []).filter(s => s.circle && !s.out && s.family);
    game.forEach(s => {
      [...(s.cn || []), ...(s.cnr || [])].forEach(L => L.forEach(x => put(x, s.family, 'sp', 0, 0, [s.id])));
      [s.name, s.now].forEach(x => put(x, s.family, 'ss', 0, 0, [s.id]));
    });
    const inGame = new Set(game.map(s => s.genus));
    ((F && F.genera) || [])
      .filter(g => inGame.has(g.id))
      .forEach(g => (put(g.name, g.family, 'gs', 0, 0, g.species), put(g.common, g.family, 'gc', 0, 0, g.species)));
    // A kind word designates the species that carry it ("razorfish" on a cleaner wrasse is a mistake); Pierre's
    // on or often gives it to the whole family.
    ((F && F.vn) || []).forEach(([x, owners]) => {
      const P = C[typeNormAll(x)] || {};
      (owners || []).forEach(([g, r, n, of, sp]) => {
        const c = P[g];
        put(x, g, 'k', n, of, c === 'on' || c === 'often' ? null : sp);
      });
    });
    // Pierre's own names (on), the index's or not.
    Object.entries(cur || {}).forEach(([x, v]) =>
      Object.entries(v || {}).forEach(([g, c]) => {
        if ((c === 'on' || c === 'often') && !out.some(e => e.g === g && typeNormAll(e.x) === typeNormAll(x))) put(x, g, 'cur');
      })
    );
    return out;
  }
  // A species' own list of common names, as the admin curates it (curation.json <subject's part> cn {species id: [1 to
  // CN_MAX names, the main name first]}, written only by the admin's draft and Publish): the same list for every tree
  // subject whose species carry a list of names (cn). treeCnClean: the list as a clean list of names (trimmed, each
  // with letters, none twice in the reading of typeNormAll), or null when it is not one (not 1 to CN_MAX names).
  const CN_MAX = 3;
  function treeCnClean(v) {
    if (!Array.isArray(v) || v.length < 1 || v.length > CN_MAX) return null;
    const L = v.map(x => (typeof x === 'string' ? x.trim().replace(/\s+/g, ' ') : '')),
      k = L.map(x => typeNormAll(x));
    return k.every(Boolean) && new Set(k).size === k.length ? L : null;
  }
  // Species record s (fish.json shape) with its list of names laid over its own: each name of list L (treeCnClean) that
  // the base lists in some spelling keeps its other spellings (the base's entry [name shown, other spellings]), a new name
  // has none; cni, the place of the IMR name, follows the IMR name's entry to its place in the list (whichever of its
  // spellings the list names) and goes when the list drops it; cnr, the regional names typed only, stay.
  function treeCnLay(s, L) {
    const was = Array.isArray(s.cn) ? s.cn : [],
      forms = n => (Array.isArray(n) ? n : [n]).filter(x => typeof x === 'string' && x),
      taken = new Set(),
      out = {...s};
    let at = -1;
    out.cn = L.map((x, i) => {
      const k = typeNormAll(x),
        j = was.findIndex((n, h) => !taken.has(h) && forms(n).some(y => typeNormAll(y) === k));
      if (j >= 0 && j === s.cni) at = i;
      if (j < 0) return [x];
      taken.add(j);
      return [x, ...forms(was[j]).filter(y => typeNormAll(y) !== k)];
    });
    if (at >= 0) out.cni = at;
    else delete out.cni;
    return out;
  }
  // The names of subject S's species in built file R (fish.json, seaslug.json) with the lists of curation cur laid over
  // them: a new file sharing every record it does not change, R itself when nothing applies. The base stands for a
  // species with no entry, an entry that is not a clean list (treeCnClean) and a species the file does not know. A
  // species with no list in the base is left alone, whatever the entry says: its list would give it a progress unit (the
  // species level, treeSpUnits, treeScore), a change of structure the admin does not make. Called by contentApply, so the
  // app, the admin and the sheet's replay read the same names.
  function treeCnApply(S, R, cur) {
    const k = S && S.admin && S.admin.cur,
      P = k && isObj(cur) ? cur[k] : null;
    return treeCnLists(R, isObj(P) ? P.cn : null);
  }
  // The same over the lists themselves, a subject's part's cn map M ({species id: [names]}), for a reader that holds the part.
  function treeCnLists(R, M) {
    if (!isObj(M) || !isObj(R) || !Array.isArray(R.species)) return R;
    let out = null;
    R.species.forEach((s, i) => {
      if (!isObj(s) || !Array.isArray(s.cn) || !s.cn.length || !Object.prototype.hasOwnProperty.call(M, s.id)) return;
      const L = treeCnClean(M[s.id]);
      if (!L) return;
      const r = treeCnLay(s, L);
      if (!eq(r, s)) (out = out || R.species.slice())[i] = r;
    });
    return out ? {...R, species: out} : R;
  }

  // A unit id the subject renamed (SUBJECTS renamed: a fish entry t01 → its family f:Damselfishes), else the id as it is.
  // sp: the species shown (a name, or names joined by ', '): the genus of the first one picks the family of an entry
  // that went to two (t13 with a Diploprion photo: the Soapfishes; any other: the Groupers).
  function renamedId(S, id, sp) {
    const R = S && S.renamed;
    if (!R || typeof id !== 'string' || !R.ids[id]) return id;
    const g = String(sp || '').split(/[\s,]+/)[0];
    return ((R.split || {})[id] || {})[g] || R.ids[id];
  }
  // The id of a sheet of subject S in its one spelling, or null when S has no such sheet. A subject without sheet ranks
  // (SUBJECTS sheets: the corals) takes any id as its unit's; one with them takes an id with one of their prefixes, an
  // old unit id renamed since first (renamedId: t01 → f:Damselfishes), so a link from a record written before the rename
  // still opens its sheet.
  function sheetIdOf(S, id) {
    const s = String(id == null ? '' : id);
    if (!S || !S.sheets) return s;
    // a species by its scientific name (sci:s091, LEVELS sci) is its species sheet's: s:sci:s091 (treeSheets spOf)
    const r0 = unitIn(S, s),
      r = levelOf(r0) === 'sci' && S.sheets.species && r0.length > LEVELS.sci.pre.length ? S.sheets.species + r0 : r0,
      o = routeDown(S, r); // the prefixes are the address's: tested on the id as it was spelt before a subject's scheme
    return Object.values(S.sheets).some(p => o.startsWith(p) && o.length > p.length) ? r : null;
  }

  // Unit ids, one spelling for every subject: <subject>:<rank>:<Key> (docs/reviews/2026-11-23-one-id-scheme.md §2.1;
  // docs/spec/data.md "Unit ids and the registry"). The subject is a SUBJECTS id, the rank one of ID_RANKS' words, the Key
  // the unit's own key as it was minted, frozen: two colons, at most 64 characters (12 + 10 + 40 + 2), and no two ids equal
  // but for case (tests/idcontract.test.js). Code reads an id's subject and rank through idParts, never its Key: names and
  // taxa come from the content and the registry (data/units.json, tools/units.js). Nothing calls these yet: the ids in use
  // are still the old ones, and each subject switches in its own step of the plan.
  const ID_RE = /^([a-z][a-z0-9]{0,11}):([a-z][a-z0-9]{0,9}):([A-Za-z][A-Za-z0-9]{0,39})$/;
  // The rank word an id carries for each LEVELS key: a species named by its common name is `species`, by its scientific
  // name `sciname`, so the two units of one species stay apart in one word.
  const ID_RANKS = {family: 'family', genus: 'genus', cn: 'species', sci: 'sciname'};
  // The longest of a table's prefixes that starts an old id, null when none does.
  const idPrefix = (rules, old) =>
    Object.keys(rules).reduce((a, p) => (old.startsWith(p) && (a === null || p.length > a.length) ? p : a), null);
  // The alias table of each subject (its id to {rules, names}), append-only, over the ids in use before the scheme: rules
  // maps an old id's prefix to its rank word (a flat subject's keys are bare names: the prefix ''; a tree subject's are
  // LEVELS' prefixes), names the old ids whose key is not letters and digits, each to the id it takes (SUBJECTS idKeys:
  // the old id to its Key). Over today's ids the map is one to one, so idDown is its inverse.
  const ID_ALIASES = Object.fromEntries(
    SUBJECTS.map(S => {
      const rules = Object.fromEntries(S.flat ? [['', S.rank]] : Object.entries(LEVELS).map(([k, L]) => [L.pre, ID_RANKS[k]])),
        names = Object.fromEntries(
          Object.entries(S.idKeys || {}).map(([old, key]) => [old, `${S.id}:${rules[idPrefix(rules, old)]}:${key}`])
        );
      // flat: the subject's old ids are bare names, so the rule '' would spell any word; only a capitalised one is a unit's
      // (a genus name: Acropora), so a word of a mode (quiz, c, d), a role or a feat (_basics) is never taken for one.
      return [S.id, {rules, names, flat: !!S.flat}];
    })
  );
  const idAliasesOf = subject => (Object.prototype.hasOwnProperty.call(ID_ALIASES, subject) ? ID_ALIASES[subject] : null);
  // An id of the scheme as {subject, rank, key}: its shape, a subject of SUBJECTS and a rank word of ID_RANKS; else null.
  function idParts(id) {
    const m = typeof id === 'string' ? ID_RE.exec(id) : null;
    return m && idAliasesOf(m[1]) && Object.values(ID_RANKS).includes(m[2]) ? {subject: m[1], rank: m[2], key: m[3]} : null;
  }
  // The id of the scheme for an id in use before it, read with its subject (blank: the subject of an unlabelled row, as the
  // sheet reads a row); an id already of the scheme passes unchanged, so it is idempotent. What no rule or name makes an id
  // of (a key that is not letters and digits, an old id that names no level of the subject, `~level`, a feat, '') passes
  // unchanged too: apply it to a unit's slot, never to a key that may name no unit. An old id the rule would spell as a
  // named one's id stays itself, so no two old ids share a new one.
  function idUp(id, subject) {
    const s = String(id == null ? '' : id),
      sub = subject || replaySubject(),
      A = idAliasesOf(sub);
    if (idParts(s) || !A) return s;
    if (Object.prototype.hasOwnProperty.call(A.names, s)) return A.names[s];
    const pre = A.flat && !/^[A-Z]/.test(s) ? null : idPrefix(A.rules, s),
      out = pre === null ? '' : `${sub}:${A.rules[pre]}:${s.slice(pre.length)}`;
    return ID_RE.test(out) && !Object.values(A.names).includes(out) ? out : s;
  }
  // The inverse of idUp over the ids in use before the scheme, for the window while both spellings are read: an id of the
  // scheme to the old id it came from; anything else, and an id with no old form (a rank its subject had no level for),
  // unchanged.
  function idDown(id) {
    const p = idParts(id),
      A = p && idAliasesOf(p.subject);
    if (!A) return id;
    const named = Object.keys(A.names).find(old => A.names[old] === id);
    if (named !== undefined) return named;
    const pre = Object.keys(A.rules).find(q => A.rules[q] === p.rank);
    return pre === undefined ? id : pre + p.key;
  }

  // The sheet reads both forms of a unit id (docs/reviews/2026-11-23-one-id-scheme.md §2.2; docs/spec/sync.md "Unit ids in
  // both forms"). What it receives is brought to the form it keeps and computes in (idIn: the ids in use before the scheme,
  // until the switches move it, so this is the one place that says which), and what it answers is given in the form its
  // asker holds (idAs, for the subjects the request's idform names; any other asker gets the form kept, byte for byte).
  // Each function below returns what it was given when no id moves, and a copy when one does, never a changed original.
  const idIn = id => (typeof id === 'string' ? idDown(id) : id);
  const idAs = (id, subject) => (typeof id === 'string' ? idUp(id, subject) : id);
  // The subjects a request says its app holds in the new form (idform: a list of subject ids, or a text of them joined by
  // commas): those SUBJECTS knows, once each, in SUBJECTS' order; none for anything else.
  function idForm(x) {
    const L = Array.isArray(x) ? x : typeof x === 'string' ? x.split(',') : [];
    return SUBJECTS.map(S => S.id).filter(id => L.includes(id));
  }
  // The subjects switched to the scheme (SUBJECTS renamed scheme): their units are spelt subject:rank:Key in the app, in the
  // sheet's stores and in its computing; the others still in the ids in use before it. The one field a switch sets.
  const idSwitched = subject => {
    const S = SUBJECTS.find(x => x.id === subject);
    return !!(S && S.renamed && S.renamed.scheme);
  };
  // An id in the form the sheet keeps and computes in: the scheme's for a switched subject, the old one for any other (the
  // form of idIn, which the admin and the tools stay in, and of the content files, until the later steps). An id of the
  // scheme says its subject; an old one is read with the subject it comes from (blank: the corals', as an unlabelled row).
  function idKept(id, subject) {
    if (typeof id !== 'string') return id;
    const p = idParts(id);
    if (p) return idSwitched(p.subject) ? id : idDown(id);
    return subject && idSwitched(subject) ? idUp(id, subject) : id;
  }
  // The form of the asker named by form (idForm): a function (id, subject) giving the scheme's spelling for a subject the
  // request names, the old one for a switched subject it does not name (an app that does not know the switch), and any
  // other id as it is.
  const idAsk = form => (id, subject) =>
    typeof id !== 'string' ? id : form.includes(subject) ? idUp(id, subject) : idSwitched(subject) ? idDown(id) : id;
  // The subjects switched, in SUBJECTS' order: the ones an app that knows the switch names in its idform.
  const idSwitchedList = () => SUBJECTS.map(S => S.id).filter(idSwitched);
  // The request field idform (Code.gs doGet_, doPost_; docs/spec/sync.md "Unit ids in both forms"): the subjects whose units the
  // app holds in the scheme, as a GET parameter and as a POST field; none for an app that holds none.
  const idformParam = () => (idSwitchedList().length ? '&idform=' + idSwitchedList().join(',') : '');
  const idformField = () => (idSwitchedList().length ? {idform: idSwitchedList()} : {});
  // A property set as an own one, whatever its name (a key `__proto__` of a parsed copy is data, never a prototype).
  const idPut = (o, k, v) => Object.defineProperty(o, k, {value: v, enumerable: true, writable: true, configurable: true});
  const idMergeRec = (a, b) =>
    (Number(b && b.ok) || 0) + (Number(b && b.ko) || 0) > (Number(a && a.ok) || 0) + (Number(a && a.ko) || 0) ? b : a;
  const idMergeNum = (a, b) => (typeof a === 'number' && typeof b === 'number' ? a + b : a);
  const idMergeMin = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.min(a, b) : a);
  // An object keyed by units with its keys mapped by f(key), in order. Two keys that reach one unit (a copy that holds both
  // forms of it) meet in merge(first, second).
  function idKeys(o, f, merge = a => a) {
    if (!isObj(o)) return o;
    const ks = Object.keys(o),
      js = ks.map(k => f(k));
    if (ks.every((k, i) => k === js[i])) return o;
    const out = {};
    ks.forEach((k, i) => idPut(out, js[i], Object.prototype.hasOwnProperty.call(out, js[i]) ? merge(out[js[i]], o[k]) : o[k]));
    return out;
  }
  // A list with f applied to each element.
  function idList(L, f) {
    if (!Array.isArray(L)) return L;
    const M = L.map(x => f(x));
    return M.every((x, i) => x === L[i]) ? L : M;
  }
  // A progress record with the units of its mix-up and offer maps (COUNTS) mapped.
  function idRecord(v, f) {
    if (!isObj(v)) return v;
    let w = null;
    COUNTS.forEach(k => {
      const m = idKeys(v[k], f, idMergeNum);
      if (m !== v[k]) (w = w || {...v})[k] = m;
    });
    return w || v;
  }
  // An object keyed by units whose values are records (a progress record, a replay's, the first-meeting cards), its keys
  // and its records' maps mapped; two records of one unit leave the one with more answers.
  function idUnits(o, f) {
    if (!isObj(o)) return o;
    let inner = null;
    Object.keys(o).forEach(k => {
      const r = idRecord(o[k], f);
      if (r !== o[k]) idPut((inner = inner || {...o}), k, r);
    });
    return idKeys(inner || o, f, idMergeRec);
  }
  // A player's saved copy ({key: the JSON text of its value}) with the units of each subject's progress, first-meeting cards
  // and custom quiz mapped by f(id, subject), under the key's name and the one from before the app's rename; only for the
  // subjects `only` lists when it is given. A value that is no JSON is left as it is.
  function idCopy(d, f, only) {
    if (!isObj(d)) return d;
    let out = null;
    SUBJECTS.forEach(S => {
      if (only && !only.includes(S.id)) return;
      const g = id => f(id, S.id);
      ['progress', 'intro', 'custom', 'wink'].forEach(k => {
        const key = subjKey(S.id, k);
        [key, keyLegacy(key)].forEach(name => {
          if (!name || typeof d[name] !== 'string') return;
          let v;
          try {
            v = JSON.parse(d[name]);
          } catch (e) {
            return;
          }
          const w =
            k === 'custom'
              ? isObj(v) && Array.isArray(v.g) && idList(v.g, g) !== v.g
                ? {...v, g: idList(v.g, g)}
                : v
              : k === 'wink'
                ? idKeys(v, g, idMergeMin) // the surprise cards met: {unit: answer count when shown}, the earlier count kept
                : idUnits(v, g);
          if (w !== v) (out = out || {...d})[name] = JSON.stringify(w);
        });
      });
    });
    return out || d;
  }
  // A leaderboard's units as an app sends them: a list of units, or its tree ({f: [[unit, weight, count]], s: [[weight, unit,
  // unit or '', [units] or null, count]]}), the units mapped by f.
  function idBoard(b, f) {
    if (Array.isArray(b)) return idList(b, f);
    if (!isObj(b) || !Array.isArray(b.f) || !Array.isArray(b.s)) return b;
    const fe = idList(b.f, e => {
        const j = Array.isArray(e) ? f(e[0]) : null;
        return j === null || j === e[0] ? e : [j, ...e.slice(1)];
      }),
      se = idList(b.s, e => {
        if (!Array.isArray(e)) return e;
        const x = f(e[1]),
          y = f(e[2]),
          z = idList(e[3], f);
        return x === e[1] && y === e[2] && z === e[3] ? e : [e[0], x, y, z, ...e.slice(4)];
      });
    return fe === b.f && se === b.s ? b : {...b, f: fe, s: se};
  }
  // A save's summary (genera {unit: status}, review [units], boards {subject: a leaderboard's units}) with its units mapped.
  function idSummary(s, f) {
    if (!isObj(s)) return s;
    let out = null;
    const set = (k, v) => {
      if (v !== s[k]) (out = out || {...s})[k] = v;
    };
    set('genera', idKeys(s.genera, f));
    set('review', idList(s.review, f));
    if (isObj(s.boards)) {
      let b = null;
      SUBJECTS.forEach(S => {
        if (!Object.prototype.hasOwnProperty.call(s.boards, S.id)) return;
        const v = idBoard(s.boards[S.id], id => f(id, S.id));
        if (v !== s.boards[S.id]) (b = b || {...s.boards})[S.id] = v;
      });
      set('boards', b || s.boards);
    }
    return out || s;
  }
  // One answer of the log (an app's queue entry, as the sheet receives it) with its units mapped by f: the unit shown and
  // the one answered (g, a), the choices (ch, joined by spaces), a duel's mode (m, joined by |), and what was offered (of:
  // the unit of each item but the class of a typed answer's option set).
  function idEntry(a, f) {
    if (!a || typeof a !== 'object') return a;
    let out = null;
    const set = (k, v) => {
      if (v !== a[k]) (out = out || {...a})[k] = v;
    };
    set('g', f(a.g));
    set('a', f(a.a));
    if (typeof a.ch === 'string')
      set(
        'ch',
        a.ch
          .split(' ')
          .map(x => f(x))
          .join(' ')
      );
    if (typeof a.m === 'string')
      set(
        'm',
        a.m
          .split('|')
          .map(x => f(x))
          .join('|')
      );
    set(
      'of',
      idList(a.of, it =>
        Array.isArray(it) && it[0] !== 'r' && typeof it[1] === 'string' && f(it[1]) !== it[1] ? [it[0], f(it[1]), ...it.slice(2)] : it
      )
    );
    return out || a;
  }
  // A player's report with the units it names mapped by f: the one expected and the one answered (g, a), the one suggested
  // (fix, free text: only a whole id moves) and the game's mode (m).
  function idReport(r, f) {
    if (!r || typeof r !== 'object') return r;
    let out = null;
    const set = (k, v) => {
      if (v !== r[k]) (out = out || {...r})[k] = v;
    };
    ['g', 'a', 'fix'].forEach(k => set(k, f(r[k])));
    if (typeof r.m === 'string')
      set(
        'm',
        r.m
          .split('|')
          .map(x => f(x))
          .join('|')
      );
    return out || r;
  }
  // A replay the sheet answers ({rv, n, rec, ids, fp, st}) with the units of its record mapped by f.
  function idReplay(rp, f) {
    if (!isObj(rp) || !isObj(rp.rec)) return rp;
    const rec = idUnits(rp.rec, f);
    return rec === rp.rec ? rp : {...rp, rec};
  }
  // The pooled statistics a subject serves (photos {file: [difficulty, weighed answers, weighed right, answers, the unit
  // whose offset it holds]}, conf {"A|B": [offered, mixed up]}, gd {unit: offset}) with the units mapped by f. A pair's key
  // is spelt with its smaller unit first, as the replay looks it up (confAdd), so it is sorted again after the map.
  function idStats(st, f) {
    if (!isObj(st)) return st;
    let out = null;
    const set = (k, v) => {
      if (v !== st[k]) (out = out || {...st})[k] = v;
    };
    if (isObj(st.photos)) {
      let ph = null;
      Object.keys(st.photos).forEach(k => {
        const e = st.photos[k];
        if (Array.isArray(e) && typeof e[4] === 'string' && f(e[4]) !== e[4])
          idPut((ph = ph || {...st.photos}), k, [...e.slice(0, 4), f(e[4]), ...e.slice(5)]);
      });
      set('photos', ph || st.photos);
    }
    set('gd', idKeys(st.gd, f));
    set(
      'conf',
      idKeys(st.conf, k => {
        const u = k.split('|');
        if (u.length !== 2) return k;
        const [x, y] = [f(u[0]), f(u[1])];
        return x < y ? x + '|' + y : y + '|' + x;
      })
    );
    return out || st;
  }
  // A content file read from the site (data.json, fish.json, a game file, curation.json) with every unit id it holds mapped
  // by f, in keys and in values and in the halves of a pair ("A|B"). A string is an id only when it is one whole, so nothing
  // else moves: the file itself comes back when it holds no id of the other form.
  function idsRead(v, f = idIn) {
    if (typeof v === 'string')
      return v.includes(':')
        ? v
            .split('|')
            .map(x => f(x))
            .join('|')
        : v;
    if (Array.isArray(v)) return idList(v, x => idsRead(x, f));
    if (!isObj(v)) return v;
    let w = null;
    Object.keys(v).forEach(k => {
      const x = idsRead(v[k], f);
      if (x !== v[k]) idPut((w = w || {...v}), k, x);
    });
    return idKeys(w || v, k => idsKey(k, f));
  }
  // A key of a content file: an id, a pair, or the stored name of a keyed slot (SUBJECTS content: lsrc/g:Nembrotha, a
  // look-alike line by the other genus's id), whose unit id after the slash moves with the rest, so the admin's published
  // edit still finds its line (rule A1: the curation is never changed automatically).
  const idsKey = (k, f) => {
    const j = typeof k === 'string' ? k.indexOf('/') : -1;
    return j > 0 && /^[A-Za-z.]+$/.test(k.slice(0, j)) ? k.slice(0, j + 1) + idsRead(k.slice(j + 1), f) : idsRead(k, f);
  };
  // A content file the sheet or the app reads (data.json, fish.json, seaslug.json, a game file, curation.json) in the form
  // each subject is kept in: a switched subject's own files, and its part of curation.json (SUBJECTS admin cur), in the
  // scheme's spelling; everything else in the old one (idIn), as idsRead gives it. The file itself comes back when no id
  // moves. file: its name in the repository. own: only the switched subjects' ids move (the app: its other files are in
  // the old form it holds); else the others are read through idIn too (the sheet).
  function idsOfFile(v, file, own) {
    const S = SUBJECTS.find(
      x => idSwitched(x.id) && file !== 'curation.json' && [...((x.pool || {}).files || []), (x.replayed || {}).file].includes(file)
    );
    // (a flat subject's file holds bare names, which no colon tells from the text around them: idsFlat)
    if (S) return S.flat ? idsFlatData(v, id => idKept(id, S.id)) : idsRead(v, id => idKept(id, S.id));
    let out = own ? v : idsRead(v);
    if (file === 'curation.json' && isObj(v)) {
      SUBJECTS.filter(x => idSwitched(x.id) && x.admin && x.admin.cur && isObj(v[x.admin.cur])).forEach(x => {
        const part = idsRead(v[x.admin.cur], id => idKept(id, x.id));
        if (part !== out[x.admin.cur]) idPut((out = out === v ? {...v} : out), x.admin.cur, part);
      });
      // the flat subject's part is the top level (SUBJECTS admin cur '')
      SUBJECTS.filter(x => idSwitched(x.id) && x.flat && x.admin && x.admin.cur === '').forEach(x => {
        out = idsFlatCur(out, id => idKept(id, x.id));
      });
    }
    return out;
  }
  // A flat subject's content file (the corals' data.json): its units' ids are bare names (SUBJECTS flat), so a unit is told
  // from the words around it by its being exactly one of the file's own names (names, a Set: the keys of gen and x.gen), never
  // by a colon. Every such string is mapped by f, in keys, in lists, in the halves of a pair "A|B": a genus's record key, the
  // keys of its ap, apsrc and lsrc maps, its look list, the course and cand maps, the compare lists, the key's leaves, the
  // extra groups. Not mapped: a name that is only a name, a photo's taxon (t) and its confirmed taxon (ct, a name core.js
  // stateTaxon compares with t: REE-511), and the spelling and the glossary tables (spell, terms). The file itself comes back
  // when no name moves. tests/idswitchcoral.test.js lists every path a unit is met at.
  const FLAT_SKIP = ['t', 'ct', 'spell', 'terms'];
  function idsFlat(v, names, f) {
    const one = s => (names.has(s) ? f(s) : s),
      str = s => (s.includes('|') && s.split('|').every(x => names.has(x)) ? s.split('|').map(f).join('|') : one(s));
    if (typeof v === 'string') return str(v);
    if (Array.isArray(v)) return idList(v, x => idsFlat(x, names, f));
    if (!isObj(v)) return v;
    let w = null;
    Object.keys(v).forEach(k => {
      if (FLAT_SKIP.includes(k)) return;
      const x = idsFlat(v[k], names, f);
      if (x !== v[k]) idPut((w = w || {...v}), k, x);
    });
    return idKeys(w || v, str);
  }
  // The unit names of a flat subject's data.json: its genera, the slate's (gen) and the extra ones (x.gen).
  const flatNames = d => new Set([...Object.keys((d && d.gen) || {}), ...Object.keys(((d && d.x) || {}).gen || {})]);
  // A flat subject's data.json with its units mapped by f (idsFlat) and each genus record carrying its name: the record's key
  // was its name, and the id's Key only spells it (code reads names from the content, never from an id), so a record with no
  // name of its own gets the key it had. The file itself comes back when nothing moves.
  function idsFlatData(v, f) {
    const out = idsFlat(v, flatNames(v), f);
    if (!isObj(v) || !isObj(out)) return out;
    // (a map's keys come back in the order they went in, so the nth record is the nth key's; a key already of the scheme names
    // nothing: a file read twice, or written in the scheme)
    const named = (G0, G1) => {
      if (!isObj(G0) || !isObj(G1)) return G1;
      const k0 = Object.keys(G0),
        k1 = Object.keys(G1);
      if (k0.length !== k1.length) return G1;
      let w = null;
      k1.forEach((k, i) => {
        if (isObj(G1[k]) && G1[k].name === undefined && !idParts(k0[i])) idPut((w = w || {...G1}), k, {...G1[k], name: k0[i]});
      });
      return w || G1;
    };
    const gen = named(v.gen, out.gen),
      xg = named((v.x || {}).gen, (out.x || {}).gen);
    if (gen === out.gen && xg === (out.x || {}).gen) return out;
    const res = {...out};
    if (gen !== out.gen) res.gen = gen;
    if (xg !== (out.x || {}).gen) res.x = {...out.x, gen: xg};
    return res;
  }
  // The units a flat subject's part of curation.json keys (at the top level, SUBJECTS admin cur ''), mapped by f: genera
  // {genus: record}, mont {"A|B": the look-alike pick}, and the content editor's edits, content {nodes: {genus: {slot: entry}},
  // pairs: {"A|B": entry}}, a keyed slot's name holding its unit after the slash (lsrc/Montipora). The one member that holds a
  // unit as a value is a genus's "Not this" transfers (genera[g].out {photo: 'cmp' | genus}, outOf); every other member is
  // keyed by a photo or a report (flag.genus is a name to show, never a unit). The very object when no key or value moves.
  function idsFlatCur(v, f) {
    if (!isObj(v)) return v;
    const pair = k => String(k).split('|').map(f).join('|'),
      slot = k => {
        const j = String(k).indexOf('/');
        return j > 0 && /^[A-Za-z.]+$/.test(k.slice(0, j)) ? k.slice(0, j + 1) + f(k.slice(j + 1)) : k;
      };
    let out = null;
    const set = (k, x) => {
      if (x !== v[k]) (out = out || {...v})[k] = x;
    };
    // A genus's "Not this" transfers (genera[g].out {photo: 'cmp' | the genus it goes to}) name their destination as a VALUE,
    // so they move with the keys, 'cmp' (the look-alike comparison images) staying: applyCuration finds the destination by
    // the app's unit (REE-256 step 6c, Codex review). Every other member of a genus record holds photos and views.
    const outOf = r => {
      if (!isObj(r) || !isObj(r.out)) return r;
      let o = null;
      Object.keys(r.out).forEach(p => {
        const t = r.out[p],
          x = typeof t === 'string' && t !== 'cmp' ? f(t) : t;
        if (x !== t) idPut((o = o || {...r.out}), p, x);
      });
      return o ? {...r, out: o} : r;
    };
    let genera = v.genera;
    if (isObj(genera)) {
      let ch = false;
      const inner = {};
      Object.keys(genera).forEach(g => {
        const r = outOf(genera[g]);
        if (r !== genera[g]) ch = true;
        idPut(inner, g, r);
      });
      genera = idKeys(ch ? inner : genera, f);
    }
    set('genera', genera);
    set('mont', idKeys(v.mont, pair));
    const c = v.content;
    if (isObj(c)) {
      let w = null;
      if (isObj(c.nodes)) {
        let ch = false;
        const inner = {};
        Object.keys(c.nodes).forEach(id => {
          const m = idKeys(c.nodes[id], slot);
          if (m !== c.nodes[id]) ch = true;
          idPut(inner, id, m);
        });
        const n = idKeys(ch ? inner : c.nodes, f);
        if (n !== c.nodes) (w = w || {...c}).nodes = n;
      }
      if (isObj(c.pairs)) {
        const p = idKeys(c.pairs, pair);
        if (p !== c.pairs) (w = w || {...c}).pairs = p;
      }
      if (w) set('content', w);
    }
    return out || v;
  }
  // An Answers tab row (the tab's columns; its Subject at LOG_SUBJ) of a switched subject with its units in the scheme's
  // spelling: the unit shown (2), the one answered (3), a duel's mode (5), the choices (11) and the units of Offered (28, its
  // JSON text), as idEntry reads an app's queue entry. Any other row, and a row with no old id, as it is.
  function idRowKept(r) {
    if (!Array.isArray(r)) return r;
    const sj = String(r[LOG_SUBJ] || '') || replaySubject();
    if (!idSwitched(sj)) return r;
    const f = id => idKept(id, sj);
    let of = null;
    try {
      of = typeof r[28] === 'string' && r[28] ? JSON.parse(r[28]) : null;
    } catch (e) {}
    const e = {g: String(r[2]), a: String(r[3]), m: String(r[5]), ch: String(r[11]), ...(Array.isArray(of) ? {of} : {})},
      o = idEntry(e, f);
    if (o === e) return r;
    const out = r.slice();
    out[2] = o.g;
    out[3] = o.a;
    out[5] = o.m;
    out[11] = o.ch;
    if (o.of !== e.of) out[28] = JSON.stringify(o.of);
    return out;
  }
  // A unit id built from its three parts, and its path form (docs/spec/data.md "Unit ids and the registry"): the one place
  // that writes <subject>:<rank>:<Key>, so no code or tool spells an id or a prefix by hand. The grammar (ID_RE, ID_RANKS)
  // and its reader idParts sit beside LEVELS in tree.js; idOf is idParts' inverse and refuses what idParts would not read:
  // a subject SUBJECTS lacks, a rank word ID_RANKS lacks, a Key that breaks the grammar. It throws, never returns null, so
  // a writer cannot mint a wrong id quietly. Not in CORE yet (exports.js is held by other open changes, rule W27): the
  // tests reach these through tests/load.js, and tools/unitids.py checks what it joins with idParts until they are.
  function idOf(subject, rank, key) {
    const bad = what => {
      throw new RangeError(`idOf: ${what} breaks the id grammar: ${JSON.stringify([subject, rank, key])}`);
    };
    if (typeof subject !== 'string' || !SUBJECTS.some(S => S.id === subject)) bad('the subject');
    if (typeof rank !== 'string' || !Object.values(ID_RANKS).includes(rank)) bad('the rank');
    const id = `${subject}:${rank}:${key}`;
    if (typeof key !== 'string' || !idParts(id)) bad('the Key');
    return id;
  }
  // The path form: the same three parts joined by '/', for a file path and an address, where a colon is not safe
  // (judging/fish/species/s091.json, #fish/learn/family/Damselfishes). idPath gives it for an id of the scheme, null for
  // anything else; idOfPath reads it back, the three parts alone (the caller takes off a folder before them or an extension
  // after), and gives null for anything that is not one id's path.
  const idPath = id => {
    const p = idParts(id);
    return p ? `${p.subject}/${p.rank}/${p.key}` : null;
  };
  function idOfPath(path) {
    const L = typeof path === 'string' ? path.split('/') : [],
      id = L.join(':');
    return L.length === 3 && idParts(id) ? id : null;
  }
  // ---- The device's ids moved once (rule W3; docs/reviews/2026-11-23-one-id-scheme.md §2.9; Pierre, 2026-12-01 13:48) ----
  // A subject switched to the id scheme (SUBJECTS renamed scheme) has its units spelt subject:rank:Key, so the ids a device
  // stores for it move ONCE, at the first start of the app that knows the switch (app.js unitsRenamed, sync.js storesIn),
  // as migrateRoutes moves the addresses: each store is moved through the subject's alias table (unitIn) and read back
  // moved, then the subject is marked in IDS_MOVED (a list of subject ids, on the device only) and the old form is never
  // read from the device again. A store is anything with get(k, d) and set(k, v), the app's store. The marker, and what
  // moves, never touch another subject's store.
  const IDS_MOVED = 'reefid-ids-moved';
  const idsMoved = (store, S) => {
    const L = store.get(IDS_MOVED, []);
    return Array.isArray(L) && L.includes(S.id);
  };
  // The stores of subject S's units the app reads, each [key, f]: f gives the store's value with its units moved to the
  // scheme, the very same object when none moves: the progress and the first-meeting cards (renameUnits), the custom
  // quiz's list, the surprise cards met (quiz.js WINKK: {unit: answer count when shown}, the earlier count kept when two
  // keys reach one unit), and the pending question's unit asked and choices (quiz.js PEND).
  const unitJobs = S => [
    ...['progress', 'intro'].map(k => [subjKey(S.id, k), o => renameUnits(S, o)]),
    [
      subjKey(S.id, 'custom'),
      c => (c && Array.isArray(c.g) && c.g.some(x => unitIn(S, x) !== x) ? {...c, g: c.g.map(x => unitIn(S, x))} : c)
    ],
    [subjKey(S.id, 'wink'), w => idKeys(w, x => unitIn(S, x), idMergeMin)],
    [
      subjDev(S.id, 'pending'),
      pq => {
        if (!pq || typeof pq !== 'object' || Array.isArray(pq)) return pq;
        // a record: the unit asked (t), the choices (c), the pair an Again or a Look-alike names (pr) and each Find the X
        // tile's unit (fd: [unit, photo]); its key is the game's page, a pair's duel holding the pair (quiz-duel|a|b)
        const one = x => (typeof x === 'string' ? unitIn(S, x) : x),
          key = k => k.split('|').map(one).join('|'),
          rec = v => ({
            ...v,
            ...(typeof v.t === 'string' ? {t: one(v.t)} : {}),
            ...(Array.isArray(v.c) ? {c: v.c.map(one)} : {}),
            ...(Array.isArray(v.pr) ? {pr: v.pr.map(one)} : {}),
            ...(Array.isArray(v.fd) ? {fd: v.fd.map(x => (Array.isArray(x) ? [one(x[0]), ...x.slice(1)] : x))} : {})
          }),
          moved = Object.fromEntries(
            Object.entries(pq).map(([k, v]) => [key(k), v && typeof v === 'object' && !Array.isArray(v) ? rec(v) : v])
          );
        return JSON.stringify(moved) === JSON.stringify(pq) ? pq : moved;
      }
    ]
  ];
  // Each job run on its store (a key the device lacks is skipped), written when write is set. Whether any store still holds,
  // or held, a unit to move (a failed write leaves it there, so the subject is not marked).
  function moveJobs(store, jobs, write) {
    let left = false;
    jobs.forEach(([k, f]) => {
      try {
        const o = store.get(k, null);
        if (o === null) return;
        const n = f(o);
        if (n === o) return;
        left = true;
        if (write) store.set(k, n);
      } catch (e) {
        left = true;
      }
    });
    return left;
  }
  // ---- The device's two queues moved once, with their own marker (REE-256 A1; docs/reviews/2026-12-11-id-scheme-plan.md
  // §4.3 "The queues' own marker") ----
  // The players' reports waiting to be sent (sync.js REPK) and the events waiting to be sent (sync.js EVQ) were left out of
  // the move above: the sheet translated what they held. A phone that has run the move above for every subject never runs
  // it again, so these two get a move of their own, run at every start until done, whatever IDS_MOVED says. Its marker,
  // QUEUES_MOVED, is a version number (QUEUES_V): a later queue is added by raising it. An entry is mapped with its own
  // subject, and only the fields that hold a unit id move; everything else, and the entry's place in its queue, is kept.
  const QUEUES_MOVED = 'reefid-queues-moved',
    QUEUES_V = 1;
  const queueSubj = S => (S && S.renamed && S.renamed.scheme ? S : null);
  const queueList = f => L => {
    if (!Array.isArray(L)) return L;
    const M = L.map(f);
    return M.every((x, i) => x === L[i]) ? L : M;
  };
  // A report (sync.js reportDialog): its subject is the one its address names (w, the address it was sent from: routeIn;
  // an address with no subject's prefix is the corals', as routeIn reads it). The unit expected and the one answered (g,
  // a) and the game's mode (m) move, as the sheet's idReport reads them; the right answer the player suggested (fix) is a
  // name picked or typed, never an id, so it is kept as written.
  const queueReport = r => {
    if (!isObj(r)) return r;
    const S = queueSubj(routeIn(typeof r.w === 'string' ? r.w : '').S);
    if (!S) return r;
    const o = idReport(r, x => (typeof x === 'string' && x ? unitIn(S, x) : x));
    if (o === r || ['g', 'a', 'm'].every(k => o[k] === r[k])) return r;
    return o.fix === r.fix ? o : {...o, fix: r.fix};
  };
  // An event (sync.js ev): only a card seen (k 'card', msg its unit) and a comparison opened (k 'cmp', msg its two units
  // joined by |, the smaller first, as learn.js writes it) hold units; s is their subject. Every other event as it is.
  const queueEvent = x => {
    if (!isObj(x) || (x.k !== 'card' && x.k !== 'cmp') || typeof x.msg !== 'string') return x;
    const S = queueSubj(SUBJECTS.find(s => s.id === x.s));
    if (!S) return x;
    if (x.k === 'card') {
      const n = unitIn(S, x.msg);
      return n === x.msg ? x : {...x, msg: n};
    }
    const L = x.msg.split('|');
    if (L.length !== 2) return x;
    const P = L.map(u => unitIn(S, u));
    return P[0] === L[0] && P[1] === L[1] ? x : {...x, msg: P[0] < P[1] ? P[0] + '|' + P[1] : P[1] + '|' + P[0]};
  };
  // Both queues moved, then read back: marked only when nothing is left to move (a refused write leaves it unmarked, tried
  // again at the next start). Whether it marked them now.
  function queuesMove(store) {
    const v = store.get(QUEUES_MOVED, 0);
    if (typeof v === 'number' && v >= QUEUES_V) return false;
    const jobs = [
      ['reefid-reports', queueList(queueReport)],
      ['reefid-evq', queueList(queueEvent)]
    ];
    moveJobs(store, jobs, true);
    if (moveJobs(store, jobs, false)) return false;
    store.set(QUEUES_MOVED, QUEUES_V);
    return true;
  }
  // The whole move for every subject switched and not marked yet. K names the stores the sync keeps: log0 and anonq (the
  // answers queued signed out, and sent anonymously), acked (the answers kept for a restore), anonBase (the progress before
  // the first anonymous answer), account (the sign-in record: its queue, its merge baselines, the text of a send on its way
  // and the copy a light save's delta is against); the sheet's pooled statistics kept per subject are 'reefid-photo-stats-'
  // and its id. Done when every store is read back moved: then marked. Returns the subjects it marked. The two queues'
  // move (queuesMove) runs first, whatever this one has done before.
  function idsMove(store, K) {
    queuesMove(store);
    const R = SUBJECTS.filter(S => S.renamed && S.renamed.scheme && !idsMoved(store, S));
    if (!R.length) return [];
    const ids = R.map(S => S.id),
      entry = a => {
        if (!a || typeof a !== 'object' || Array.isArray(a)) return a;
        const sj = ansSubject(a);
        return ids.includes(sj) ? renameLogEntry(subjectOf(sj), a) : a;
      },
      list = L => {
        if (!Array.isArray(L)) return L;
        const M = L.map(entry);
        return M.every((x, i) => x === L[i]) ? L : M;
      },
      // [time confirmed, answer as queued], in L (kept) and r (to send again)
      acked = o => {
        if (!o || typeof o !== 'object') return o;
        const rows = L => {
            if (!Array.isArray(L)) return L;
            const M = L.map(x => (Array.isArray(x) && x.length > 1 ? (a => (a === x[1] ? x : [x[0], a, ...x.slice(2)]))(entry(x[1])) : x));
            return M.every((x, i) => x === L[i]) ? L : M;
          },
          L = rows(o.L),
          r = rows(o.r);
        return L === o.L && r === o.r ? o : {...o, L, r};
      },
      account = me => {
        if (!me || typeof me !== 'object') return me;
        let out = null;
        const put = (k, v) => {
          if (v !== me[k]) (out = out || {...me})[k] = v;
        };
        put('log', list(me.log));
        R.forEach(S => {
          const [BK, PK] = S.base;
          if (me[BK] && typeof me[BK] === 'object') put(BK, renameUnits(S, me[BK]));
          if (typeof me[PK] === 'string') {
            try {
              const o = JSON.parse(me[PK]),
                n = renameUnits(S, o);
              if (n !== o) put(PK, JSON.stringify(n));
            } catch (e) {}
          }
        });
        if (me.sd && me.sd.d && typeof me.sd.d === 'object') {
          const d = idCopy(me.sd.d, (id, sid) => unitIn(subjectOf(sid), id), ids);
          if (d !== me.sd.d) put('sd', {...me.sd, d});
        }
        return out || me;
      },
      jobs = [
        [K.log0, list],
        [K.anonq, list],
        [K.acked, acked],
        [K.account, account],
        ...R.flatMap(S => [
          // (the subject's pooled statistics: under its own key, the corals' under the plain one, model.js PBASE and OWN_STATS)
          [S.stats ? 'reefid-photo-stats-' + S.id : 'reefid-photo-stats', st => idStats(st, id => unitIn(S, id))],
          ...(S.anonBase ? [[K.anonBase, o => renameUnits(S, o)]] : []),
          ...unitJobs(S)
        ])
      ];
    moveJobs(store, jobs, true);
    if (moveJobs(store, jobs, false)) return [];
    const done = store.get(IDS_MOVED, []);
    store.set(IDS_MOVED, [...new Set([...(Array.isArray(done) ? done : []), ...ids])]);
    return ids;
  }

  // ---- The content editor's edits (docs/ARCHITECTURE.md "The content editor's edits") ----
  // The built file (fish.json: the sources and the instance's layer, resolved at build) is the base; the edits sit in the
  // instance's curation, in the subject's part (SUBJECTS admin.cur: curation.json fish.content, the corals' content at the
  // top), as content {nodes: {node id: {slot: entry}}, pairs: {"a|b": entry}} (pairs: structure), each entry {v, was,
  // src, t, by}: v the value in force (null hides the slot), was the base when it was edited (null: the slot was empty),
  // src an optional source {t, u}, t when (ms), by who. Only the admin's draft and Publish write it (rule A1). A slot is
  // declared by the subject (SUBJECTS content); anything else is never applied and is listed by contentEntries as
  // orphaned, never dropped.
  const contentOf = (cur, S) => {
    const P = S && S.admin && S.admin.cur ? (cur || {})[S.admin.cur] : cur,
      c = P && P.content;
    return isObj(c) ? c : {};
  };
  // The admin's look-alike picks of subject S ({"a|b": {v, a, b, hide}}, curation.json mont: at the top for the corals,
  // under the subject's own key for the others: SUBJECTS admin.cur), {} with none: the Look-alikes deck reads them.
  const montOf = (cur, S) => {
    const P = S && S.admin && S.admin.cur ? (cur || {})[S.admin.cur] : cur;
    return (isObj(P) && isObj(P.mont) && P.mont) || {};
  };
  // A rank's records by id ({id: {rec, i, at}}: i its place in the list, or its key in a map; at the path of the list or
  // map), from its declaration D. D.at is a path (a.b: a field inside one) or a list of them, read in order: an id met
  // again in a later one is the first one's (the admin's coral data holds the x genera in gen too, the same records).
  const atPath = (R, at) =>
    String(at)
      .split('.')
      .reduce((o, k) => (isObj(o) ? o[k] : undefined), R);
  const contentRecs = (R, D) => {
    const out = new Map();
    (Array.isArray(D.at) ? D.at : [D.at]).forEach(at => {
      const L = atPath(R || {}, at);
      if (Array.isArray(L))
        L.forEach((r, i) => isObj(r) && r.id != null && !out.has(String(r.id)) && out.set(String(r.id), {rec: r, i, at}));
      else if (isObj(L)) Object.entries(L).forEach(([id, r]) => isObj(r) && !out.has(id) && out.set(id, {rec: r, i: id, at}));
    });
    return out;
  };
  // The list or map at path at of out (a copy of built file R, sharing what is not copied yet), copied from R's the first
  // time (each level of the path once: done, the paths copied), so a record can be put in it without touching R.
  function contentBox(out, R, at, done) {
    const P = String(at).split('.');
    let o = out,
      r = R;
    P.forEach((k, j) => {
      r = isObj(r) ? r[k] : undefined;
      const p = P.slice(0, j + 1).join('.');
      if (!done.has(p)) {
        o[k] = Array.isArray(r) ? r.slice() : {...(isObj(r) ? r : {})};
        done.add(p);
      }
      o = o[k];
    });
    return o;
  }
  // Every node a subject's slots reach in built file R: {id: {rank, rec, i, at}}.
  function contentNodes(S, R) {
    const out = new Map();
    Object.entries((S && S.content) || {}).forEach(([rank, D]) =>
      contentRecs(R, D).forEach((x, id) => !out.has(id) && out.set(id, {rank, ...x}))
    );
    return out;
  }
  // A slot's declaration at a rank by its stored name (cues, juv.note, look/f:Angelfishes), with the key of a keyed slot,
  // or null when the rank declares no such slot.
  function contentSlot(S, rank, name) {
    const L = ((((S && S.content) || {})[rank] || {}).slots || []).filter(Boolean),
      n = String(name),
      j = n.indexOf('/'),
      own = L.find(x => !x.rows && !x.map && x.k === n);
    if (own) return {sp: own, key: null};
    if (j < 1 || j === n.length - 1) return null;
    const sp = L.find(x => (x.rows || x.map) && x.k === n.slice(0, j));
    return sp ? {sp, key: n.slice(j + 1)} : null;
  }
  // A slot's types (SUBJECTS content slots t): text, one string; list, a list of strings replaced whole; srcs, a list of
  // sources [{t, u}] replaced whole, t its words and u its web address when it has one (the sea slugs' look-alike lines,
  // seaslug.json genera lsrc: the sources that name the pair, tools/seaslug_game.py genus_looks).
  const srcOk = x => isObj(x) && typeof x.t === 'string' && !!x.t.trim() && (x.u === undefined || typeof x.u === 'string');
  // A value of a slot's type, empty as null (an empty list or text is no value: the slot shows nothing).
  const contentVal = (sp, v) =>
    sp.t === 'list'
      ? Array.isArray(v) && v.length && v.every(x => typeof x === 'string')
        ? v
        : null
      : sp.t === 'srcs'
        ? Array.isArray(v) && v.length && v.every(srcOk)
          ? v
          : null
        : typeof v === 'string' && v.trim()
          ? v
          : null;
  // Whether v may stand in a slot: null (hidden), or a value of its type, every line with words in it.
  const contentOk = (sp, v) =>
    v === null ||
    (sp.t === 'list'
      ? Array.isArray(v) && !!v.length && v.every(x => typeof x === 'string' && !!x.trim())
      : sp.t === 'srcs'
        ? Array.isArray(v) && !!v.length && v.every(srcOk)
        : typeof v === 'string' && !!v.trim());
  // A slot's base value in record r (null: empty), or undefined when a keyed slot's key is not in the base (no such line).
  function contentBase(sp, r, key) {
    const f = sp.f || sp.k;
    if (sp.rows) {
      const x = (Array.isArray(r[f]) ? r[f] : []).find(y => Array.isArray(y) && y[0] === key);
      return x ? contentVal(sp, x[1]) : undefined;
    }
    if (sp.map) return isObj(r[f]) && Object.prototype.hasOwnProperty.call(r[f], key) ? contentVal(sp, r[f][key]) : undefined;
    return contentVal(
      sp,
      f.split('.').reduce((o, x) => (isObj(o) ? o[x] : undefined), r)
    );
  }
  // Writes v (null: hidden) into record r, a copy the caller owns. A keyed slot keeps its line and only changes its words
  // (blank when hidden): the line is the pair, and pairs are structure (treeGen look, treeReplayGen).
  function contentPut(sp, r, key, v) {
    const f = sp.f || sp.k,
      val = Array.isArray(v) ? v.slice() : v;
    // A list whose lines carry their sources' numbers (mby[f][i], the record's msrc indexes of line i: the fish's and the
    // sea slugs' ID marks): a line kept word for word keeps its numbers, a new or reworded one gets none (its source is the
    // edit's own, esrc), so no line shows a source it was not read from (rule C2).
    if (sp.t === 'list' && !sp.rows && !sp.map && isObj(r.mby) && Array.isArray(r.mby[f])) {
      const was = Array.isArray(r[f]) ? r[f] : [],
        by = r.mby[f];
      r.mby = {...r.mby, [f]: (Array.isArray(val) ? val : []).map(x => (was.indexOf(x) >= 0 ? by[was.indexOf(x)] || [] : []))};
    }
    if (sp.rows) r[f] = r[f].map(y => (Array.isArray(y) && y[0] === key ? [y[0], val == null ? '' : val, ...y.slice(2)] : y));
    // hidden, a line keeps its pair with no words: an empty text, or an empty list of sources (its readers map the list)
    else if (sp.map) r[f] = {...r[f], [key]: val == null ? (sp.t === 'srcs' ? [] : '') : val};
    else {
      const P = f.split('.'),
        last = P.pop();
      let o = r;
      P.forEach(x => (o = o[x] = isObj(o[x]) ? {...o[x]} : {}));
      // keep: a field every record holds and its readers read as such (a coral genus's crit, imr, sum): hidden, it stays,
      // empty ([] or ''), which reads as no value (contentVal) and shows nothing
      if (val == null && sp.keep) o[last] = sp.t === 'list' ? [] : '';
      else if (val == null) delete o[last];
      else o[last] = val;
    }
  }
  // An entry's state against the base value now: absorbed (the base now says what the editor wrote), fresh (the
  // base is the one he edited), else stale (the base changed since: the admin shows the three texts; players keep his).
  const contentState = (e, base) => (eq(base, e && e.v) ? 'absorbed' : eq(base, e && e.was) ? 'fresh' : 'stale');
  const contentSrc = s =>
    isObj(s) && typeof s.t === 'string' && s.t.trim() ? {t: s.t, ...(typeof s.u === 'string' && s.u ? {u: s.u} : {})} : null;
  // Every node entry of the subject's content C (contentOf) against built file R: {id (as stored), node (the id in force:
  // renamedId), slot, e, rank, sp, key, base, state}, state fresh, stale or absorbed when it applies, else orphan with why:
  // node (no node of that id), slot (not declared at its rank, or a line the base does not hold), value (not of its type),
  // shadow (an old id's entry for a slot its new id's own entry sets). Sorted by node id, then slot.
  function contentEntries(S, R, C) {
    const N = contentNodes(S, R),
      out = [],
      taken = new Set();
    const L = Object.entries(isObj(C && C.nodes) ? C.nodes : {})
      .flatMap(([id, m]) => Object.entries(isObj(m) ? m : {}).map(([slot, e]) => ({id, node: renamedId(S, id), slot, e})))
      // the circle slot is structure (structEntries), never a text slot
      .filter(x => !(x.slot === CIRCLE_SLOT && S && S.structure && S.structure.circle))
      // the new id's own entries first, so an old id's entry is the one shadowed
      .sort(
        (a, b) =>
          (a.id !== a.node) - (b.id !== b.node) ||
          (a.node < b.node ? -1 : a.node > b.node ? 1 : a.slot < b.slot ? -1 : a.slot > b.slot ? 1 : 0)
      );
    L.forEach(x => {
      const n = N.get(x.node),
        d = n && contentSlot(S, n.rank, x.slot),
        base = d ? contentBase(d.sp, n.rec, d.key) : undefined,
        why = !n
          ? 'node'
          : !d || base === undefined
            ? 'slot'
            : !isObj(x.e) || !contentOk(d.sp, x.e.v)
              ? 'value'
              : taken.has(x.node + '\n' + x.slot)
                ? 'shadow'
                : '';
      if (!why) taken.add(x.node + '\n' + x.slot);
      out.push({
        ...x,
        rank: n ? n.rank : '',
        sp: d ? d.sp : null,
        key: d ? d.key : null,
        base: base === undefined ? null : base,
        state: why ? 'orphan' : contentState(x.e, base),
        ...(why ? {why} : {})
      });
    });
    return out.sort((a, b) => (a.node < b.node ? -1 : a.node > b.node ? 1 : a.slot < b.slot ? -1 : a.slot > b.slot ? 1 : 0));
  }
  // Built file R with the edits of subject S in curation cur laid over it (the editor's text in force, a stale one
  // included, until he answers it): a new object sharing every record it does not change, R itself when nothing applies.
  // It reads v and src only (players get the curation without was, t and by: tools/curplay.py). An edited record carries
  // esrc {slot: {t, u}}, the sources given, shown with the slot. Called by the app before the units are made (app.js
  // treeBuild) and by the admin, to show what is in force.
  // The structure first (structApply: the circles and pairs, so the words of a pair added land on its line); the text slots
  // are then read against it (a pair withdrawn: its words' slot is orphaned, kept and not applied).
  // The species' own lists of common names (treeCnApply) go over the rest, on every path this function takes.
  function contentApply(S, R, cur) {
    R = structApply(S, R, cur);
    return treeCnApply(S, contentText(S, R, cur), cur);
  }
  // The text slots' edits over built file R (contentApply, the structure already in R).
  function contentText(S, R, cur) {
    const Cm = contentOf(cur, S);
    if (!isObj(Cm.nodes) || !Object.keys(Cm.nodes).length) return R; // nothing edited: no node index to build
    const L = contentEntries(S, R, Cm).filter(x => x.state !== 'orphan');
    if (!L.length) return R;
    const N = contentNodes(S, R),
      out = {...R},
      done = new Set(),
      recs = new Map();
    L.forEach(x => {
      const n = N.get(x.node),
        at = S.content[n.rank].at;
      let r = recs.get(x.node);
      if (!r) {
        r = JSON.parse(JSON.stringify(n.rec));
        recs.set(x.node, r);
        // in its list or map, and in any other of its rank's that holds the same record (the admin's merged coral gen)
        (Array.isArray(at) ? at : [at]).forEach(a => {
          if (a === n.at || (atPath(R, a) || {})[n.i] === n.rec) contentBox(out, R, a, done)[n.i] = r;
        });
      }
      contentPut(x.sp, r, x.key, x.e.v);
      const s = contentSrc(x.e.src);
      if (s) r.esrc = {...(r.esrc || {}), [x.slot]: s};
      // A keyed slot whose lines carry their sources in a map of texts beside them (SUBJECTS content slots cite: the
      // corals' tell-apart lines, data.json apsrc): the edit's source joins the line's own, so whatever reads the line
      // with its sources shows it (rule C2), as the fish's apart lines carry it (app.js treeBuild apsrc).
      if (s && x.sp.cite && x.key != null && x.e.v != null) {
        const was = isObj(r[x.sp.cite]) ? r[x.sp.cite] : {},
          own = typeof was[x.key] === 'string' ? was[x.key] : '';
        r[x.sp.cite] = {...was, [x.key]: [own, s.t].filter(Boolean).join('; ')};
      }
    });
    return out;
  }

  // ---- The structure: circles and look-alike pairs ----
  // Stored in the same content map (contentOf): a node's circle slot {v: a circle of SUBJECTS structure circle of, or null
  // for in no circle, was, src, t, by} and pairs {"a|b": {v: 1 or null, was, src, t, by}}, a and b two node ids in
  // code-point order. Read under the ids as stored (an old id is not read through SUBJECTS renamed: the editor writes the
  // ids in force), so tools/fish_inforce.py reads them as this does.
  const CIRCLE_SLOT = 'circle';
  // Every structure entry of content map C against built file R: {circles: [{id, e, base, state}], pairs: [{key, a, b,
  // e, base, state}]}, state fresh, stale or absorbed (contentState) when it applies, else orphan with why: node (no node
  // of that id at the rank: an editor moves or removes a node of the base, never brings one in), value (not a declared
  // circle or null; a pair's not 1 or null), key (a pair key not two ids in code-point order). base: the record's circle
  // (null: none), a pair's 1 when either side's rows hold the other, else null. In id or key order.
  function structEntries(S, R, C) {
    const D = (S && S.structure) || {},
      at = rank => (S.content && S.content[rank] ? contentRecs(R, S.content[rank]) : new Map()),
      st = (e, base, why) => (why ? {state: 'orphan', why} : {state: contentState(e, base)}),
      out = {circles: [], pairs: []};
    if (D.circle) {
      const N = at(D.circle.rank);
      Object.keys(isObj(C && C.nodes) ? C.nodes : {})
        .sort()
        .forEach(id => {
          const m = C.nodes[id];
          if (!isObj(m) || !(CIRCLE_SLOT in m)) return;
          const e = m[CIRCLE_SLOT],
            n = N.get(id),
            base = n && n.rec.circle != null ? n.rec.circle : null,
            why = !n ? 'node' : !isObj(e) || !(e.v === null || D.circle.of.includes(e.v)) ? 'value' : '';
          out.circles.push({id, e, base, ...st(e, base, why)});
        });
    }
    if (D.pairs) {
      const N = at(D.pairs.rank),
        f = D.pairs.slot,
        has = (r, o) => (Array.isArray(r[f]) ? r[f] : []).some(y => pairIdOf(y) === o);
      Object.keys(isObj(C && C.pairs) ? C.pairs : {})
        .sort()
        .forEach(key => {
          const e = C.pairs[key],
            p = key.split('|'),
            [a, b] = p,
            x = N.get(a),
            y = N.get(b),
            base = x && y && (has(x.rec, b) || has(y.rec, a)) ? 1 : null,
            why =
              p.length !== 2 || !a || !b || !(a < b) ? 'key' : !x || !y ? 'node' : !isObj(e) || !(e.v === 1 || e.v === null) ? 'value' : '';
          out.pairs.push({key, a, b, e, base, ...st(e, base, why)});
        });
      // The subject's own guard (SUBJECTS structure pairs hold: the corals' ★ rule, starHold): the changes it refuses among
      // those that apply are never applied, orphaned with why hold, so the apply, the stamp, the admin and the sheet agree.
      if (typeof D.pairs.hold === 'function') {
        const H = D.pairs.hold(
          R,
          out.pairs.filter(x => x.state !== 'orphan' && x.e.v !== x.base).map(x => ({key: x.key, a: x.a, b: x.b, v: x.e.v}))
        );
        if (H && H.size)
          out.pairs = out.pairs.map(x =>
            H.has(x.key) ? {key: x.key, a: x.a, b: x.b, e: x.e, base: x.base, state: 'orphan', why: 'hold'} : x
          );
      }
    }
    return out;
  }
  // A look-alike row's other node id: a row [id, words] (fish.json look) or the id itself (data.json look: genus names).
  const pairIdOf = y => (Array.isArray(y) ? (y[0] == null ? '' : String(y[0])) : typeof y === 'string' ? y : '');
  // Whether content map Cm holds any structure entry (a circle slot, a pair).
  const structHas = Cm =>
    Object.values(isObj(Cm && Cm.nodes) ? Cm.nodes : {}).some(m => isObj(m) && CIRCLE_SLOT in m) ||
    (isObj(Cm && Cm.pairs) && Object.keys(Cm.pairs).length > 0);
  // Built file R with the structure in force (the editor's value, a stale one included, until he answers it): the
  // entries that apply and change the base, handed to the subject's own SUBJECTS structure apply ({circle: Map id → v,
  // pairs: [{a, b, v, src}]}); R itself when none does or the subject declares no structure.
  function structApply(S, R, cur) {
    const D = S && S.structure;
    if (!D || typeof D.apply !== 'function') return R;
    const Cm = contentOf(cur, S);
    if (!structHas(Cm)) return R;
    const E = structEntries(S, R, Cm),
      live = x => x.state !== 'orphan' && x.e.v !== x.base,
      circle = new Map(E.circles.filter(live).map(x => [x.id, x.e.v])),
      pairs = E.pairs.filter(live).map(x => {
        const s = contentSrc(x.e.src);
        return {a: x.a, b: x.b, v: x.e.v, ...(s ? {src: s} : {})};
      });
    return circle.size || pairs.length ? D.apply(R, {circle, pairs}) : R;
  }
  // The structure of built file R in a canonical text: every node of the circle rank with its circle (null: none), every
  // pair of the pair rank (either side's rows; a|b in code-point order), sorted.
  function structCanon(S, R) {
    const D = (S && S.structure) || {},
      c = [],
      p = new Set();
    if (D.circle) contentRecs(R, S.content[D.circle.rank]).forEach((x, id) => c.push([id, x.rec.circle != null ? x.rec.circle : null]));
    if (D.pairs)
      contentRecs(R, S.content[D.pairs.rank]).forEach((x, id) =>
        (Array.isArray(x.rec[D.pairs.slot]) ? x.rec[D.pairs.slot] : []).forEach(y => {
          const o = pairIdOf(y);
          if (o && o !== id) p.add(id < o ? id + '|' + o : o + '|' + id);
        })
      );
    c.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    return JSON.stringify({c, p: [...p].sort()});
  }
  // The structure stamp: '' while the structure in force is the base's (no
  // structure edit, or none that changes anything: nothing to replay, so a device or a saved copy that never held one
  // agrees), else a short hash of the canonical structure in force (structCanon). Computed the same way by the app (its
  // players' copy of the curation), the admin and the sheet (curation.json on main); never stored in curation.json. When
  // the stamp a player's progress was replayed with differs from the sheet's, the sheet replays their log.
  function structStamp(S, R, cur) {
    const A = structApply(S, R, cur);
    if (A === R) return '';
    const a = structCanon(S, A);
    return a === structCanon(S, R) ? '' : hash53(a);
  }
  // The structure entries as stored, hashed ('' for none): the sheet's cache key for its replay units (Code.gs subjSt_),
  // so it reads fish.json again only when they change; never the stamp itself (a base rebuilt can change the stamp).
  function structFp(S, cur) {
    if (!(S && S.structure)) return '';
    const Cm = contentOf(cur, S),
      v = e => (isObj(e) ? (e.v === undefined ? '~' : e.v) : '~'),
      c = Object.keys(isObj(Cm.nodes) ? Cm.nodes : {})
        .sort()
        .filter(id => isObj(Cm.nodes[id]) && CIRCLE_SLOT in Cm.nodes[id])
        .map(id => [id, v(Cm.nodes[id][CIRCLE_SLOT])]),
      p = Object.keys(isObj(Cm.pairs) ? Cm.pairs : {})
        .sort()
        .map(k => [k, v(Cm.pairs[k])]);
    return c.length || p.length ? hash53(JSON.stringify({c, p})) : '';
  }
  // The content map as published (admin.js output, fishOut): node ids, slots and pair keys sorted, each entry's keys in the
  // format's order (v, was, src, t, by, then any other), empty maps left out; {} when nothing is left. The draft keeps its
  // empty maps (a restored slot leaves {}), so a merge never drops what another device published meanwhile (merge3).
  function contentOut(C) {
    const K = ['v', 'was', 'src', 't', 'by'],
      ent = e =>
        isObj(e)
          ? Object.fromEntries(
              [
                ...K.filter(k => k in e),
                ...Object.keys(e)
                  .filter(k => !K.includes(k))
                  .sort()
              ].map(k => [k, e[k]])
            )
          : e,
      sortMap = (m, f) => {
        const o = {};
        Object.keys(isObj(m) ? m : {})
          .sort()
          .forEach(k => {
            const v = f(m[k]);
            if (v != null && !(isObj(v) && !Object.keys(v).length)) o[k] = v;
          });
        return o;
      },
      out = {};
    Object.keys(isObj(C) ? C : {})
      .sort()
      .forEach(k => {
        const v = k === 'nodes' ? sortMap(C.nodes, m => sortMap(m, ent)) : k === 'pairs' ? sortMap(C.pairs, ent) : C[k];
        if (v != null && !(isObj(v) && !Object.keys(v).length)) out[k] = v;
      });
    return out;
  }
  // One edit, as the admin's draft writes it (one Save, one Undo step): content map C with node id's slot set to v (null:
  // hidden) over the base value now (was), with its source src when given and the time t; a value equal to the base
  // removes the entry (contentDrop: nothing of his to keep). A new map: the draft's maps are never changed in place.
  function contentSet(C, id, slot, v, base, src, t) {
    if (eq(v, base)) return contentDrop(C, id, slot);
    const s = contentSrc(src),
      c = isObj(C) ? C : {},
      nodes = isObj(c.nodes) ? c.nodes : {};
    return {
      ...c,
      nodes: {
        ...nodes,
        [id]: {...(isObj(nodes[id]) ? nodes[id] : {}), [slot]: {v, was: base == null ? null : base, ...(s ? {src: s} : {}), t}}
      }
    };
  }
  // The slot's entry removed (↺ Restore, Take the new): the base shows again. Its node's map stays, {} when emptied, and so
  // does nodes: a key gone would make the next merge drop what another device published in it meanwhile (merge3).
  function contentDrop(C, id, slot) {
    const c = isObj(C) ? C : {},
      nodes = isObj(c.nodes) ? c.nodes : {},
      m = {...(isObj(nodes[id]) ? nodes[id] : {})};
    delete m[slot];
    return {...c, nodes: {...nodes, [id]: m}};
  }
  // A pair's key: the two node ids in code-point order joined by |, as structEntries reads it.
  const contentPairKey = (a, b) => {
    const x = String(a),
      y = String(b);
    return x < y ? x + '|' + y : y + '|' + x;
  };
  // One pair edit, as the admin's draft writes it (one click, one Undo step): content map C with pair key k declared (v
  // 1) or withdrawn (v null) over the base now (1 when the base declares it, else null), with its source src when given
  // (asked when a pair is added, never required) and the time t; a value equal to the base removes the entry
  // (contentPairDrop). A new map.
  function contentPairSet(C, k, v, base, src, t) {
    if (eq(v, base)) return contentPairDrop(C, k);
    const s = contentSrc(src),
      c = isObj(C) ? C : {},
      pairs = isObj(c.pairs) ? c.pairs : {};
    return {...c, pairs: {...pairs, [k]: {v, was: base == null ? null : base, ...(s ? {src: s} : {}), t}}};
  }
  // The pair's entry removed (↺ Restore): the base's pair again. The pairs map stays, {} when emptied, for the merge, as a
  // node's map does (contentDrop).
  function contentPairDrop(C, k) {
    const c = isObj(C) ? C : {},
      pairs = {...(isObj(c.pairs) ? c.pairs : {})};
    delete pairs[k];
    return {...c, pairs};
  }
  // The fish sheets (docs/reviews/2026-11-05-fish-sheets-study.md, option B) read from fish.json alone: fam, gen and sp
  // by id (the species of the families only, none left out of the game), spOf (a species by its id or its sheet id
  // s:<name>) and order, the families in the key's order (its group numbers, then the file's order; no group last).
  // go(id): the sheet a family, genus or species id opens: a genus with one species opens that species' sheet; the only
  // genus of its family has no page of its own (the family sheet lists its species); any other genus opens its short
  // page. null for an id it does not know.
  function treeSheets(F) {
    const fam = {},
      gen = {},
      sp = {},
      byName = {},
      bySci = {},
      sub = idSubjectOf(F);
    ((F && F.families) || []).forEach(f => (fam[f.id] = f));
    ((F && F.genera) || []).forEach(g => (gen[g.id] = g));
    ((F && F.species) || []).forEach(s => {
      if (!s.family || !fam[s.family]) return;
      sp[s.id] = s;
      byName[s.name] = s;
      // a species by its scientific name's unit, in the spelling of the file's ids and in the one before the scheme (a link
      // or an address written before a subject switched)
      bySci[spUnitId('sci', s.id, sub)] = s;
      bySci[spUnitId('sci', s.id)] = s;
      // and by its common name's unit (fish:species:s091, in the spelling of the file's ids; s:s091 is read by its sheet id below)
      bySci[spUnitId('cn', s.id, sub)] = s;
    });
    const order = Object.values(fam)
      .map((f, i) => [f, i])
      .sort((a, b) => (a[0].group || 99) - (b[0].group || 99) || a[1] - b[1])
      .map(x => x[0].id);
    // a species by its id (s091), its sheet id (s:<name>) or its unit (s:s091, sci:s091: treeSpUnits)
    const spOf = id => {
      const x = String(id).startsWith('s:') ? String(id).slice(2) : null;
      return sp[id] || bySci[id] || (x !== null ? sp[x] || byName[x] || bySci[x] || null : null);
    };
    const go = id => {
      if (fam[id]) return id;
      const s = spOf(id);
      if (s) return 's:' + s.name;
      const g = gen[id];
      if (!g || !fam[g.family]) return null;
      const L = (g.species || []).filter(x => sp[x]);
      if (L.length === 1) return 's:' + sp[L[0]].name;
      return fam[g.family].genera.length === 1 ? g.family : id;
    };
    return {fam, gen, sp, order, spOf, go};
  }
  // An object keyed by units (a progress record, the first-meeting cards) with its old ids under the new ones, the
  // mix-up and offer maps inside each record too (conf, off, and a Find the X's share of them, fc, fo). Both present (an
  // old app saved again after the rename): the record with more answers stays (a count map adds up). The object itself
  // when nothing is renamed.
  const COUNTS = ['conf', 'off', 'fc', 'fo'];
  // A unit id of subject S in the id its stores and its log hold now: an old entry renamed to its unit (renamedId), then the
  // scheme's spelling when S is switched to it (SUBJECTS renamed scheme: idUp, the subject's alias table). Anything else,
  // and every id of a subject that renames nothing, as it is.
  // scheme: false is the device's stores once its ids are moved: for a subject switched to the scheme nothing is read in an
  // old form again, the entry table's (t01 → f:Damselfishes: the fish's) included, whose answer is an old id too (rule W3,
  // SUBJECTS renamed scheme); what the sheet sends is read in the scheme whatever the device did. A subject not switched
  // reads its entry table, as it did.
  function unitIn(S, id, sp, scheme = true) {
    const sw = !!(S && S.renamed && S.renamed.scheme);
    if (sw && !scheme) return id;
    const j = renamedId(S, id, sp);
    return sw ? idUp(j, S.id) : j;
  }
  function renameUnits(S, o, scheme = true) {
    const R = S && S.renamed;
    const moved = k => unitIn(S, k, undefined, scheme) !== k,
      old = m => isObj(m) && Object.keys(m).some(moved);
    if (!R || !isObj(o) || !Object.keys(o).some(k => moved(k) || (isObj(o[k]) && COUNTS.some(f => old(o[k][f]))))) return o;
    const n = x => (isObj(x) ? (Number(x.ok) || 0) + (Number(x.ko) || 0) : -1),
      counts = m => {
        if (!isObj(m) || !Object.keys(m).some(moved)) return m;
        const c = {};
        Object.entries(m).forEach(([k, v]) => {
          const j = unitIn(S, k, undefined, scheme);
          c[j] = typeof v === 'number' && typeof c[j] === 'number' ? c[j] + v : c[j] === undefined ? v : c[j];
        });
        return c;
      },
      inner = v => {
        if (!isObj(v)) return v;
        const w = {...v};
        COUNTS.forEach(k => w[k] !== undefined && (w[k] = counts(w[k])));
        return w;
      },
      out = {};
    Object.keys(o).forEach(k => {
      if (moved(k)) return;
      out[k] = inner(o[k]);
    });
    Object.keys(o).forEach(k => {
      if (!moved(k)) return;
      const j = unitIn(S, k, undefined, scheme),
        v = inner(o[k]);
      if (!(j in out) || n(v) > n(out[j])) out[j] = v;
    });
    return out;
  }
  // One answer-log entry (the app's queue, a sheet row read back) with the subject's old unit ids renamed, the same map for
  // the whole row so it keeps what happened: an old id is the family of the photo shown when it was the unit shown (a
  // right answer stays right, the unit shown stays among the choices), else the family that took the entry over. g, a,
  // ch (ids joined by spaces), m (a duel's mode: quiz-duel|A|B), tn and ta (the names at that rank). The entry itself
  // when nothing is renamed.
  function renameLogEntry(S, a) {
    const R = S && S.renamed;
    if (!R || !a) return a;
    const one = x => (x === a.g ? unitIn(S, x, a.sp) : unitIn(S, x));
    // what the question offered (of: [role, unit, what] items, a typed answer's class 'r' apart), a subject in the scheme's
    // units only: an old entry is renamed in no Offered
    const ofIn =
      R.scheme && Array.isArray(a.of)
        ? a.of.map(it =>
            Array.isArray(it) && it[0] !== 'r' && typeof it[1] === 'string' && unitIn(S, it[1]) !== it[1]
              ? [it[0], unitIn(S, it[1]), ...it.slice(2)]
              : it
          )
        : null;
    const touched =
      [a.g, a.a, ...String(a.ch || '').split(' '), ...String(a.m || '').split('|')].some(
        x => typeof x === 'string' && unitIn(S, x) !== x
      ) ||
      (ofIn && ofIn.some((it, i) => it !== a.of[i]));
    if (!touched) return a;
    const out = {...a};
    if (ofIn) out.of = ofIn;
    if (a.g) out.g = one(a.g);
    if (a.a) out.a = one(a.a);
    if (a.ch) out.ch = String(a.ch).split(' ').map(one).join(' ');
    if (a.m) out.m = String(a.m).split('|').map(one).join('|');
    // (the names at that rank: only an old entry's, a renamed one's, by the family it went to in the entry table's own spelling
    // (renamedId: f:Damselfishes), which the scheme's spelling follows; the scheme's spelling changes no name)
    if (R.ids && R.ids[a.g]) out.tn = (R.names || {})[renamedId(S, a.g, a.sp)] || a.tn;
    if (R.ids && R.ids[a.a]) out.ta = (R.names || {})[renamedId(S, a.a, a.a === a.g ? a.sp : undefined)] || a.ta;
    return out;
  }

  // A player's saved data (the sheet's Data, Code.gs save), with the keys of the subjects after the first (fish:
  // reefid-sync-fish-*) that the saved copy holds and the incoming one lacks kept from the saved copy: an app from before
  // that subject saves its whole record without them, and replacing the record would erase that progress, which no
  // answer log can rebuild. saved, data: {key: value}; returns the data to save.
  function keepSubjectKeys(saved, data) {
    const out = {...(data || {})},
      pre = SUBJECTS.slice(1).map(S => KEYS.SYNC + S.id + '-');
    Object.keys(saved || {}).forEach(k => {
      if (!(k in out) && pre.some(x => k.startsWith(x))) out[k] = saved[k];
    });
    return out;
  }

  // The draft is never published as a whole copy: it is merged, key by key, onto the latest published curation.
  // merge3(base, mine, theirs): base = the published curation this draft started from; a key I changed since base
  // keeps my value, every other key takes the published one (so choices published from another browser or device
  // are never lost). Objects merge key by key; lists and plain values are single choices. Same choice on both sides = conflict, mine wins.
  const isObj = o => o && typeof o === 'object' && !Array.isArray(o),
    eq = (a, b) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);
  // conf (optional): collects the paths where both sides changed the same choice differently, so Publish can say which
  // published choices this draft replaced (the rule stays the same: mine wins).
  // The maps whose values are single choices though objects: the content editor's entries ({v, was, src, t, by}, written
  // whole at each Save: contentSet), a node's under content nodes <id> and the pairs under content pairs. Merged key by
  // key, a hide on one device (v null, read as no change from a slot never edited) and a rewording on another would mix
  // into one entry; whole, they conflict and mine wins.
  const wholeAt = p =>
    (p.length >= 3 && p[p.length - 3] === 'content' && p[p.length - 2] === 'nodes') ||
    (p.length >= 2 && p[p.length - 2] === 'content' && p[p.length - 1] === 'pairs');
  function merge3(base, mine, theirs, conf, path = []) {
    const b = isObj(base) ? base : {},
      m = isObj(mine) ? mine : {},
      t = isObj(theirs) ? theirs : {},
      whole = wholeAt(path),
      out = {};
    new Set([...Object.keys(b), ...Object.keys(m), ...Object.keys(t)]).forEach(k => {
      const both = isObj(m[k]) && isObj(t[k]) && !whole;
      if (conf && !both && !eq(m[k], b[k]) && !eq(t[k], b[k]) && !eq(m[k], t[k])) conf.push([...path, k]);
      const v = eq(m[k], b[k]) ? t[k] : eq(t[k], b[k]) ? m[k] : both ? merge3(b[k], m[k], t[k], conf, [...path, k]) : m[k];
      // A copy, never a shared object: setQ & co. edit DRAFT's maps in place, and a map shared with SAVED would change
      // both, hiding the edit from Publish.
      if (v !== undefined && !(isObj(v) && !Object.keys(v).length && k !== 'genera'))
        out[k] = v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
    });
    return out;
  }
  // An old draft saved before drafts kept their base: add what it has on top of the published curation, never remove.
  function mergeOld(mine, theirs) {
    const m = isObj(mine) ? mine : {},
      t = isObj(theirs) ? theirs : {},
      out = {...t};
    Object.keys(m).forEach(k => {
      out[k] = isObj(m[k]) && isObj(t[k]) ? mergeOld(m[k], t[k]) : m[k] === undefined ? t[k] : m[k];
    });
    return out;
  }

  // Two admin tabs in one browser: each keeps its draft in memory and writes all of it to localStorage on every click, so
  // without a merge the last tab clicked would erase the other tab's clicks. When another tab writes its draft, this tab
  // merges it onto its own: shared = the draft both tabs last agreed on (what this tab last wrote or took),
  // mine = this tab's draft, other = the one just written. Returns the merged draft and whether this tab must write it back
  // (it holds clicks the other tab lacks). Compared without key order, so two tabs never bounce the same draft back and forth.
  const canon = o =>
    JSON.stringify(o, (k, v) =>
      isObj(v)
        ? Object.keys(v)
            .sort()
            .reduce((a, x) => ((a[x] = v[x]), a), {})
        : v
    );
  function mergeTabs(shared, mine, other) {
    const draft = merge3(shared, mine, other);
    draft.genera = draft.genera || {};
    return {draft, share: canon(draft) !== canon(other), changed: canon(draft) !== canon(mine)};
  }

  // The ultimate exam on the level record (score.js ultPct; docs/decisions/2026-12-03-ultimate-exam-core.md), in a merge of
  // two devices or two accounts: o, the merged record; x and y, the two sides. um, the time it was passed: the larger, so
  // a pass is never lost; ux, the exam under way: the one with the later time (ts), whichever side answered more.
  function ultKeep(o, x, y) {
    const um = Math.max(Number(x.um) || 0, Number(y.um) || 0),
      ux = [x.ux, y.ux].filter(isObj).sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0))[0];
    if (um) o.um = um;
    else delete o.um;
    if (ux) o.ux = JSON.parse(JSON.stringify(ux));
    else delete o.ux;
  }
  // Two devices on one account (app.js mergeSaved): three-way merge of the per-genus progress. B = the record as last
  // sent or received, P = this device, R = the record just pulled. Counts add up (R + P - B), so neither side's answers
  // are lost or counted twice; the latest local state wins for the per-genus model when this device answered since B.
  function mergeProgress(B, P, R) {
    const Z = {ok: 0, ko: 0, streak: 0},
      out0 = {};
    B = B || {};
    P = P || {};
    R = R || {};
    new Set([...Object.keys(R), ...Object.keys(P)]).forEach(g => {
      const b = B[g] || Z,
        l = P[g] || Z,
        r = R[g] || Z,
        out = {...r};
      out.ok = Math.max(0, (r.ok || 0) + (l.ok || 0) - (b.ok || 0));
      out.ko = Math.max(0, (r.ko || 0) + (l.ko || 0) - (b.ko || 0));
      // Typed questions (ty, faOf): added up like the counts.
      const ty = Math.max(0, (r.ty || 0) + (l.ty || 0) - (b.ty || 0));
      if (ty) out.ty = ty;
      else delete out.ty;
      // A record recalculated here for the photo memory (pm, memRecalc) with no answer of its own counts as this device's
      // model only while the other side has not moved since B: answers saved from another device win over a mere
      // recalculation (an old copy reopened must not undo a passed exam), and the recalculation is applied to them after
      // the merge (model.js memRecalcAll).
      // The same for a record this device adopted from the sheet's full replay (rv, the rules version: sync.js
      // replayAdopt): it replaces the copy of the same answers, unless the other side has answered since.
      const moved = x => (x.ok || 0) + (x.ko || 0) !== (b.ok || 0) + (b.ko || 0) || (x.h || '') !== (b.h || ''),
        mine = moved(l) || (((l.pm || 0) !== (b.pm || 0) || (l.rv || 0) !== (b.rv || 0)) && !moved(r));
      out.streak = mine ? l.streak || 0 : r.streak || 0;
      if (mine && l.h) out.h = l.h;
      if (mine)
        // vr: the Elo step's volatility (app.js abilityStep), part of the model the device that played updated; lt: the
        // global level at the genus's last own step (levelMove), which goes with its th.
        // dp, ds: the domain-score bar's posterior and bar (domStep), the model of that device's answers like pg.
        // vl: the variant groups the log left (replayedOf), cleared by that device's right answers (model.js varRight).
        // bx: a species' box (replayProgress bxStep), the log's, with that device's answers on top.
        // st: the player state's part (ability.js stateParts), which goes with th; on the global level sc and sv, the
        // readers' scale and the model's version it was scored with (stateScore), and the pace and the enlarging habit
        // (tp, zh: ability.js stateTime) and the learning rate (lr: stateRate), parts of that device's state.
        'lv run L pg dp ds pm rv th lt vr ro ex mx vl bx st sc sv tp zh lr'.split(' ').forEach(k => {
          if (l[k] !== undefined) out[k] = l[k];
          else delete out[k];
        });
      // What the state's parts share (co: ability.js stateStepCov) holds between the parts of one device; joined records
      // may come from two, so none is kept, until the next replay.
      delete out.co;
      // The photo memory's parts (sm, the global level's: ability.js stateMem), one per observation: the device that
      // played keeps its own, and an observation only the other device met keeps the other's, so neither device's
      // meetings are lost.
      const sm = {...(isObj(r.sm) ? r.sm : {}), ...(mine && isObj(l.sm) ? l.sm : {})};
      if (Object.keys(sm).length) out.sm = sm;
      else delete out.sm;
      // The variant groups left (vl), less every group either device has cleared since B: one B has,
      // missing from a side that holds the same replay (its rv, B's), which only a right answer there takes away (model.js
      // varRight). A group stays left only while neither device has answered it right, as the log will say.
      const cleared = x =>
          Array.isArray(b.vl) && (x.rv || 0) === (b.rv || 0) ? b.vl.filter(g => !(Array.isArray(x.vl) ? x.vl : []).includes(g)) : [],
        cut = [...cleared(l), ...cleared(r)];
      if (Array.isArray(out.vl) && cut.length) {
        out.vl = out.vl.filter(g => !cut.includes(g));
        if (!out.vl.length) delete out.vl;
      }
      // Times for the comeback after a break (model.js): the latest answer (at) and the latest day answered right (dl) of
      // either device; days answered right (dd) the larger count (two devices on different days count one less: safe side).
      ['at', 'dl', 'dd'].forEach(k => {
        const v = Math.max(Number(l[k]) || 0, Number(r[k]) || 0);
        if (v) out[k] = v;
        else delete out[k];
      });
      if (l.cor || r.cor) out.cor = 1;
      if (l.du || r.du) out.du = 1;
      ultKeep(out, l, r);
      // Mix-ups (conf: genus answered instead) and offers (off: genus offered as a wrong choice) add up across devices, and
      // so do the global level's answer times (rt, rtWeight: how many timed answers took each tenth of a second) and a
      // Find the X's share of the mix-ups and offers (fc, fo: core.js faOf takes them out of the false-alarm rate).
      ['conf', 'off', 'fc', 'fo', 'rt', 'tyk'].forEach(f => {
        const c = {...(r[f] || {})};
        Object.keys(l[f] || {}).forEach(k => {
          const v = (c[k] || 0) + l[f][k] - ((b[f] || {})[k] || 0);
          if (v > 0) c[k] = v;
          else delete c[k];
        });
        if (Object.keys(c).length) out[f] = c;
        else delete out[f];
      });
      // Photos seen [shown, right]: added up like the mix-ups, so two devices never lose or double-count a photo.
      const ps = {...(r.ps || {})};
      Object.keys(l.ps || {}).forEach(f => {
        const x = ps[f] || [0, 0],
          y = l.ps[f],
          z = (b.ps || {})[f] || [0, 0];
        ps[f] = [0, 1].map(i => Math.max(0, x[i] + y[i] - z[i]));
      });
      if (Object.keys(ps).length) out.ps = ps;
      else delete out.ps;
      if (out.ok + out.ko || out.h) out0[g] = out;
    });
    return out0;
  }

  // Two accounts of one person merged in the admin (user management): A = the name that goes away, B = the
  // name kept, both as saved by the app (progData: localStorage key -> string). Every saved key merges by its rule in
  // SAVED_MERGE, the table the devices' merges read too (sync.js mergeSaved, signIn): the achievements of both accounts,
  // the newer leaderboard choice, the notices told, the first-launch records (so the replay after the merge applies each
  // account's answers' priors at their times) and the surprise cards met on either. Their answers are different answers,
  // so counts add up (ok, ko, mix-ups, offers, photos seen), milestones are kept if either has them, and the per-genus
  // model (ability th, knowledge L, recent results h...) comes from whichever account answered that genus more
  // (mergeUserP). Display settings are B's (A's where B has none); bonus genera unlocked or on (bon) on either stay so
  // (quizUnion). Returns B's data with the merged records.
  // Each subject's progress and quiz settings are merged on their own (SUBJECTS: reefid-sync-<id>-progress, -quiz): a
  // subject neither account played stays out of the result; its opt-in sets (optin) on either stay on.
  function mergeUsers(A, B) {
    A = A || {};
    B = B || {};
    const J = (d, k) => {
      try {
        return JSON.parse(d[k] || 'null');
      } catch (e) {
        return null;
      }
    };
    const out = {...A, ...B},
      // (the first subject's progress always: the corals always run)
      keys = new Set([...Object.keys(A), ...Object.keys(B), subjKey(SUBJECTS[0].id, 'progress')]);
    keys.forEach(k => {
      const r = savedRule(k);
      if (!r) return;
      const a = J(A, k),
        b = J(B, k);
      // The account kept is the record merged into (mine), as this device's is at a sync.
      if (r.join) {
        if (a !== null || b !== null) out[k] = JSON.stringify(r.join(b, a));
        return;
      }
      if (!r.accounts) return;
      const v = r.accounts(b, a, r.S);
      if (v === undefined) delete out[k];
      else out[k] = JSON.stringify(v);
    });
    return out;
  }
  // The one-time notices a player has seen, on any device of the account (so a device holding an old copy of the account
  // never shows again what another device showed): a list of tokens, one per
  // notice seen (progress.js: 'recalc:<note id>' an update note, 'rv:<version>' a rules version's card, 'mx:<unit>@<time>'
  // a learned mark taken away, 'sorry' the apology, 'hello:<subject>-<mode>' a subject's card, 'board' the leaderboard
  // note). It travels with the progress (KEYS.SYNC) and merges as the union (sync.js mergeSaved, signIn; mergeUsers), so
  // a notice told on one device is never told again on another. Anything but a short string is dropped; sorted.
  const TOLD = {KEY: KEYS.SYNC + 'told', MAX: 120};
  function toldUnion(a, b) {
    const out = new Set();
    [a, b].forEach(L => Array.isArray(L) && L.forEach(t => typeof t === 'string' && t && t.length <= TOLD.MAX && out.add(t)));
    return [...out].sort();
  }
  // The surprise cards (winks) two records have met (quiz.js winkMerge at a sync, mergeUsers for two accounts): {wink id:
  // answer count when shown}, the union, the earlier count kept; anything else in either is ignored (each surprise once
  // per player).
  function winkUnion(a, b) {
    const out = {};
    [a, b].forEach(r => {
      if (!r || typeof r !== 'object' || Array.isArray(r)) return;
      Object.keys(r).forEach(n => {
        const v = Math.max(0, Number(r[n]) || 0);
        if (!(n in out) || v < out[n]) out[n] = v;
      });
    });
    return out;
  }
  // How each saved key of a player merges when two records of one person meet (the sheet's Data: the reefid-sync keys,
  // KEYS.SYNC): two devices of one account at a sync (sync.js mergeSaved), this device's records at a sign-in to a known
  // account (sync.js signIn), two accounts merged in the admin (mergeUsers). One table, read by the three (Pierre,
  // 2026-12-10 06:39: one module per rule, never a copy; 06:57, REE-426: «oui, corrige la fusion pour garder les succès
  // des deux»). A key is global (reefid-sync-<name>: global) or a subject's (reefid-sync-<subject>-<name>, subjKey:
  // subject). Each rule:
  // - join(mine, other): the merged value of two parsed records, either possibly null. mine is the record merged into
  //   (this device's at a sync; the account's at a sign-in; the account kept, B, in mergeUsers), other the one coming in.
  //   Every path that merges the key calls it (savedJoin), so the three give one result.
  // - mine: the record merged into keeps its own value (A's only where B has none, in mergeUsers): a display setting.
  // - accounts(mine, other, S) / devices: where two accounts and two devices merge a key differently, each path's rule and
  //   why (rule S1: a named difference). accounts returns the merged value, undefined to leave the key out; devices names
  //   the device paths' own code.
  // tests/savedmerge.test.js fails when a key the app saves has no rule here.
  const tOf = x => (isObj(x) && Number(x.t)) || 0,
    // An absent side (null, undefined) always gives way to a present choice, a bare legacy 0 or 1 included (a 0 merged
    // into nothing must stay 0: progress.js boardOn reads an absent choice as on). Codex review #1873.
    newestT = (m, o) => (m == null ? o : o == null ? m : tOf(o) > tOf(m) ? o : m),
    MINE = {mine: true},
    NO_REPLAY = {
      accounts: () => undefined,
      devices: 'set when a replay is adopted (sync.js mergeSubject, replayAdopt)',
      why: 'the merged record of two accounts is no replay of the two logs together'
    },
    NOT_YET = 'two accounts: not merged yet, the account kept keeps its own';
  const SAVED_MERGE = {
    global: {
      // The achievements: the device's merge (progress.js achMerge) as it is, on every path: both records, every
      // achievement with its earliest date, the best run, the feats (mergeAch; a record of another version than ACH_V
      // brings its feats only). How a merge treats records of other versions is its own part (REE-426 follow-up, branch
      // claude/ach-versions-in-merge; rule W27 after Codex review #1873).
      ach: {join: (m, o) => mergeAch(isObj(m) ? JSON.parse(JSON.stringify(m)) : {}, o, ACH_V)},
      // The leaderboard choice ({v, t}, progress.js BOARD; a bare 0 or 1 the older form): the newer by its time t; on the
      // same time, mine; an absent side gives way to the other.
      board: {join: newestT},
      // The one-time notices told (TOLD): the union.
      told: {join: (m, o) => toldUnion(m, o)},
      // The subject on screen and the display settings: the record merged into keeps its own.
      subject: MINE,
      theme: MINE,
      size: MINE,
      settings: MINE,
      palette: MINE,
      cvd: MINE,
      order: MINE,
      pview: MINE,
      gview: MINE,
      cmpview: MINE,
      lkswiped: MINE
    },
    subject: {
      // The first-launch record: the union of both histories (startUnion).
      start: {join: (m, o) => startUnion(m, o)},
      // The surprise cards met: the union, the earlier count kept (winkUnion).
      wink: {join: (m, o) => winkUnion(m, o)},
      // The progress. Two accounts: different answers, so counts add up and the busier account's model wins per genus
      // (mergeUserP). Two devices: one history seen twice, so a three-way merge on the last record both shared (R + P - B:
      // mergeProgress, sync.js mergeSubject and signIn), which needs that shared record.
      progress: {
        accounts: (m, o) => mergeUserP(o || {}, m || {}),
        devices: 'three-way on the record both last shared (mergeProgress)',
        why: "two accounts' answers are different answers; two devices' are one history"
      },
      // The quiz settings. Two accounts: quizUnion. Two devices: per opt-in the newer choice by its time, after the progress
      // reset's check (sync.js mergeSubject).
      quiz: {
        accounts: (m, o, S) => (m || o ? quizUnion(o, m, S) : undefined),
        devices: 'per opt-in the newer choice by its time, after the reset check (sync.js mergeSubject)',
        why: "one account's devices make one sequence of choices; two accounts' choices were made apart"
      },
      // The rules version the progress was replayed with (sync.js RVK) and its structure stamp (stKey). Two accounts:
      // none, so every device of the account asks for the replay of both histories in time order (the sheet relabels the
      // answers; a merged model of 20 older right answers and 10 newer misses would keep pg 0.96 for good).
      rv: NO_REPLAY,
      st: NO_REPLAY,
      // The progress reset's time, the first-meeting cards and their offer, the custom quiz's selection.
      reset: {...MINE, devices: 'the newer reset decides which progress stays (sync.js mergeSubject)', why: NOT_YET},
      intro: {...MINE, devices: 'the cards seen on either (model.js introMerge)', why: NOT_YET},
      'intro-offer': {...MINE, devices: 'the newer offer (model.js introMerge)', why: NOT_YET},
      custom: {...MINE, devices: 'the newer selection by its time (sync.js mergeSavedIn)', why: NOT_YET}
    }
  };
  // The rule of saved key k (SAVED_MERGE), with its subject S (null for a global key); null for a key without one.
  function savedRule(k) {
    if (typeof k !== 'string' || !k.startsWith(KEYS.SYNC)) return null;
    const n = k.slice(KEYS.SYNC.length),
      S = SUBJECTS.find(x => n.startsWith(x.id + '-')) || null,
      T = S ? SAVED_MERGE.subject : SAVED_MERGE.global,
      name = S ? n.slice(S.id.length + 1) : n;
    return Object.prototype.hasOwnProperty.call(T, name) ? {...T[name], S} : null;
  }
  // Two parsed records of saved key k merged by its join (SAVED_MERGE): mine, the record merged into; other, the one
  // coming in. A key without a join keeps mine.
  function savedJoin(k, mine, other) {
    const r = savedRule(k);
    return r && r.join ? r.join(mine, other) : mine;
  }
  // One subject S's quiz settings of two accounts (SAVED_MERGE quiz): qa = the account that goes away, qb = the one kept.
  // qb's settings, the larger bu; an opt-in set (optin) on either stays on; a What I learn row turned off (k + 'O') stays
  // off only where both accounts have it off (or only one played the subject): on either stays on, a row on by default
  // included (tests/namesrows.test.js). An offer declined on either account is not made more often for the merge: the
  // larger "Not now" count.
  function quizUnion(qa, qb, S) {
    const q = {...(qa || {}), ...(qb || {}), bu: Math.max((qa || {}).bu || 0, (qb || {}).bu || 0)};
    S.optin.forEach(k => {
      if ((qa || {})[k] || (qb || {})[k]) q[k] = true;
      if (q[k] || (qa && qb && !(qa[k + 'O'] && qb[k + 'O']))) delete q[k + 'O'];
      const n = Math.max((qa || {})[k + 'N'] || 0, (qb || {})[k + 'N'] || 0);
      if (n) q[k + 'N'] = n;
    });
    return q;
  }
  // A part of the slate opened by choice (app.js UNITS opens: fish circle 3; docs/FISH_PATH.md): a "no" keeps its units
  // closed, and the player can still open them later. From the subject's quiz settings q and the part's key k. o: met
  // (one of its units already opened on a card), due (its
  // threshold reached), left (a unit of it not open yet), at (the answer clock, model.js tally). on: the player said yes, or was
  // never asked and has one of its units open (it opened by itself before the choice existed: kept on). row: My progress
  // offers to open it. ask: its card is due: never answered, or once more OPEN_AGAIN answers after a first "Not now"
  // (a "no" seen without its count counts as one), then never.
  const OPEN_AGAIN = 200;
  function openState(q, k, o = {}) {
    q = q || {};
    const v = q[k],
      on = v === true || (v === undefined && !!o.met),
      row = !on && !!o.due && !!o.left,
      ask = row && (v === undefined || (v === false && (q[k + 'N'] || 1) < 2 && (o.at || 0) >= (q[k + 'A'] || 0) + OPEN_AGAIN));
    return {on, row, ask};
  }
  // One subject's progress of two accounts (mergeUsers).
  function mergeUserP(a, b) {
    const P = {};
    const n = s => (s.ok || 0) + (s.ko || 0),
      add = (x, y) => {
        const o = {...(x || {})};
        Object.keys(y || {}).forEach(k => {
          o[k] = (o[k] || 0) + y[k];
        });
        return o;
      };
    new Set([...Object.keys(a), ...Object.keys(b)]).forEach(g => {
      const x = a[g] || {},
        y = b[g] || {},
        main = n(x) > n(y) ? x : y,
        o = {...(main === x ? y : x), ...main};
      // The progress comes from the same account as the rest of the model (a record with no pg gets it recomputed, never
      // the other account's): its domain-score bar (dp, ds) when it has one, the other account's never mixed in; else its
      // moving average.
      if (domOn(main)) {
        [o.dp, o.ds] = [main.dp.slice(), main.ds];
        delete o.pg;
      } else {
        delete o.dp;
        delete o.ds;
        if (typeof main.pg === 'number' || main.h || typeof main.L === 'number') o.pg = pgOf(main);
      }
      // The photo memory mark goes with that progress (memRecalc): the other account's would leave it uncorrected.
      if (main.pm) o.pm = main.pm;
      else delete o.pm;
      // The player state's part goes with the ability it gives (th), and so do the global level's scale and model version
      // (stateScore), the pace, the enlarging habit and the learning rate (tp, zh, lr): never the other account's mixed in.
      // The photo memory's parts (sm) are the same person's meetings with each observation: the union, the account that
      // answered more winning on one both met.
      ['st', 'sc', 'sv', 'tp', 'zh', 'lr'].forEach(k => (main[k] !== undefined ? (o[k] = main[k]) : delete o[k]));
      delete o.co; // what the parts share (stateStepCov): never across two accounts' records, as in mergeProgress
      const sm = {...(isObj(x.sm) ? x.sm : {}), ...(isObj(y.sm) ? y.sm : {}), ...(isObj(main.sm) ? main.sm : {})};
      if (Object.keys(sm).length) o.sm = sm;
      else delete o.sm;
      // The level a genus's ability was last stepped against (lt, model.js levelRise) is the old account's: the merged
      // account's level is another, so the level's rise counts again from the genus's next own answer.
      delete o.lt;
      o.ok = (x.ok || 0) + (y.ok || 0);
      o.ko = (x.ko || 0) + (y.ko || 0);
      if ((x.ty || 0) + (y.ty || 0))
        o.ty = (x.ty || 0) + (y.ty || 0); // typed questions on the unit (faOf), the same person's
      else delete o.ty;
      o.streak = main.streak || 0;
      // Answer times (rt, the global level's) add up like the mix-ups, a Find the X's share of them too (fc, fo): the
      // same person's.
      ['conf', 'off', 'fc', 'fo', 'rt', 'tyk'].forEach(f => {
        const c = add(x[f], y[f]);
        if (Object.keys(c).length) o[f] = c;
        else delete o[f];
      });
      const ps = {...(x.ps || {})};
      Object.keys(y.ps || {}).forEach(f => {
        const p = ps[f] || [0, 0];
        ps[f] = [p[0] + y.ps[f][0], p[1] + y.ps[f][1]];
      });
      if (Object.keys(ps).length) o.ps = ps;
      else delete o.ps;
      if (x.cor || y.cor) o.cor = 1;
      if (x.du || y.du) o.du = 1;
      ultKeep(o, x, y);
      if (o.ok + o.ko || o.h) P[g] = o;
    });
    return P;
  }

  // An answer's mode (docs/spec/sync.md "Mode"): the game (quiz, quiz-duel, live, wink...), then its flags, each after
  // a | (quiz.js answer writes them). The one reader of the flags: the guess rate, the plausible choices, the format,
  // the hold, the exam and every other reader of a mode, in the app, the admin, the sheet (Code.gs through CORE_), the
  // Analyses Worker and the tools, ask modeFlags or a reader built on it, whatever order the flags come in.
  // tests/modeflags.test.js fails on a pattern on the flags written anywhere else. The flags: s the custom quiz, d a
  // duel slipped into the photo quiz, f a Find the X, c a comeback question, w the old gentle restart, h a photo of the
  // player's reserve, sc and so a species asked by its scientific name, e the typed trial, u an ultimate exam question,
  // kN the number of plausible choices (k: N as written, a k0 no app sends included; null without), t a typed question, x a mastery exam question. duel: the Duel
  // tab (the game quiz-duel). An unknown flag is ignored. The result is shared and frozen: read it, never change it.
  const MODE_FLAGS = ['s', 'd', 'f', 'c', 'w', 'h', 'sc', 'so', 'e', 'u', 't', 'x'];
  const MODE_SEEN = new Map(); // mode -> its flags: few distinct modes, read on every row of a log
  function modeFlags(mode) {
    const m = mode == null ? '' : String(mode),
      hit = MODE_SEEN.get(m);
    if (hit) return hit;
    const [game, ...fl] = m.split('|'),
      o = {game, k: null, duel: game.indexOf('quiz-duel') === 0};
    MODE_FLAGS.forEach(f => (o[f] = false));
    fl.forEach(x => {
      const kq = /^k(\d+)$/.exec(x);
      if (kq) o.k = Number(kq[1]);
      else if (MODE_FLAGS.includes(x)) o[x] = true;
    });
    if (MODE_SEEN.size > 1000) MODE_SEEN.clear();
    MODE_SEEN.set(m, Object.freeze(o));
    return MODE_SEEN.get(m);
  }
  // The readers below take a mode read before from MODE_SEEN without a call (a reader runs on every offer of a question:
  // tools/answercost.js counts the calls an answer makes), and call modeFlags on a mode new to it.
  // Whether an answer was typed (|t): the old name of modeFlags(m).t, a regex's test, kept for the frozen studies
  // (tools/studies) that call it; new code reads modeFlags.
  const TYPED_RE = Object.freeze({test: m => modeFlags(m).t});
  // Number of choices as the app scored an answer, from its log row: a typed answer (|t, quiz.js answer) none to guess
  // from (Infinity, model.js TYPED.k: no 1/k floor), |kN in the mode (the plausible choices, logged when fewer than the
  // buttons), a duel (the Duel tab, |d) 2, else the units offered (choices, space-separated: 2-3, "Again: A or B?" logged
  // as plain quiz in the oldest rows), else 4.
  const kOf = (mode, choices) => {
    const f = MODE_SEEN.get(mode == null ? '' : String(mode)) || modeFlags(mode);
    if (f.t) return Infinity;
    if (f.k !== null) return f.k;
    if (f.duel || f.d) return 2;
    const n = String(choices || '')
      .split(/\s+/)
      .filter(Boolean).length;
    return n >= 2 && n < 4 ? n : 4;
  };
  // The guess rate of an answer (the floor of its expected success, 1 / k): the photo Elo, the trust test, the format
  // fit and the hold (Code.gs statsStep_, trusted_, fmtPoint, holdE) and the scorer (kOf) read the same k. A typed
  // answer has none, 0: nothing to pick from.
  const guessOf = (mode, choices) => {
    const k = kOf(mode, choices);
    return isFinite(k) ? 1 / k : 0;
  };
  // Question formats (analysis.js FORMATS names them), from the mode quiz.js logs and the number of choices shown: typed
  // (|t), the Duel tab (quiz-duel…), a look-alike duel in the quiz (|d), a Find the X (|f: one name, four photos; its own
  // offset, the one its photo is aimed with, quiz.js planFind), an ultimate exam question (|u: its photos in a band of
  // their own, so its own offset; docs/decisions/2026-12-03-ultimate-exam-core.md), a mastery exam question (|x), "Again:
  // A or B?" (2 choices), 4 shown of which 3 or 2 plausible (|k3, |k2), 4 plausible.
  function fmtOf(m, nch) {
    const f = MODE_SEEN.get(m == null ? '' : String(m)) || modeFlags(m);
    if (f.t) return 'typed';
    if (f.duel) return 'duel';
    if (f.d) return 'qduel';
    if (f.f) return 'find';
    if (f.u) return 'ultimate';
    if (f.x) return 'exam';
    if (nch === 2) return 'again';
    return f.k !== null && f.k < 4 ? (f.k >= 3 ? 'k3' : 'k2') : 'k4';
  }
  // A Find the X (one name, four photos: the mode's |f, whatever else it carries): its photo tapped is not a name given
  // (scoreAnswer q.fx; REE-26 point 11 a), in the game (quiz.js recordAnswer) and in the replay (replayProgress).
  const findMode = m => (MODE_SEEN.get(m == null ? '' : String(m)) || modeFlags(m)).f;
  // A 2-choice contrast of a look-alike pair (docs/LEARNING.md "One contrast queue": the Again after a mix-up and the
  // duels slipped into the quiz are one kind of question, the Duel tab's too), from its mode and its number of choices:
  // the formats duel, qduel and again of a quiz answer (fmtOf; a live answer is none). A right one counts for the duel
  // achievement (s.du), in the game (quiz.js recordAnswer) and in the replay (replayProgress).
  const contrastQ = (m, nch) =>
    (MODE_SEEN.get(m == null ? '' : String(m)) || modeFlags(m)).game.indexOf('quiz') === 0 &&
    ['duel', 'qduel', 'again'].includes(fmtOf(m, nch));
  // The format cell of an answer for its time (core.js PTIME): the game, fmtOf, the photos shown (1, 2, 3+) and the rank
  // asked (a fish genus question is slower than a family one).
  const fmtCell = (m, nch, nph, rk) =>
    (MODE_SEEN.get(m == null ? '' : String(m)) || modeFlags(m)).game +
    ':' +
    fmtOf(m, nch) +
    ':' +
    Math.min(3, nph) +
    ':' +
    String(rk || '');
  // Who rates the photos and the confusions, as tools/sync/Code.gs trusted_: players, devices that never signed in
  // included, with TRUST.N answers or more and a right rate clearly above chance (one-sided z of at least TRUST.Z
  // against each question's guess rate).
  const TRUST = {N: 10, Z: 1.645}; // answers per player, not per photo
  // Per-format offsets (docs/LEARNING.md "Per-format offsets"): each format f gets an offset d_f in logits on the app's
  // log-odds, P(right) = 1/k + (1 - 1/k) sig(ability - difficulty + d_f), the guess rate staying 1/k. Fitted by the
  // sheet (Code.gs stats_, ?stats=1 fmt, served {format: [offset, answers]}) on the trusted answers and their logged e,
  // by Newton's method under a prior N(0, FMT.SD^2), for a format with FMT.N answers or more; a format absent counts 0
  // (fmtOff). The logged e stays the app's expectation before the offset.
  const FMT = {N: 20, SD: 1};
  // o: the options of eloReplay (ex, the players left out of the statistics).
  function fmtOffsetsOf(rows, o) {
    const trust = trustOf(rows, o && o.ex),
      by = {};
    rows.forEach(r => {
      const p = trust[r[0]] && r[2] ? fmtPoint(r[5], r[7], r[10], r[4]) : null;
      if (p) (by[p[0]] = by[p[0]] || []).push(p.slice(1));
    });
    return fmtFit(by);
  }
  // One answer's point for the fit (fmtOffsetsOf), its player trusted and its unit shown: [format, e, g, right 0|1], null
  // when it is no quiz question or has no logged expectation e. m: its mode, ch: its choices (space-separated). Code.gs
  // collects the same points as it folds the answer log a few rows at a time (statsStep_) and fits them with fmtFit.
  function fmtPoint(m, e, ch, ok) {
    m = String(m || '');
    if (m.indexOf('quiz') !== 0 || typeof e !== 'number' || !isFinite(e)) return null;
    const n = String(ch || '')
      .split(/\s+/)
      .filter(Boolean).length;
    return [fmtOf(m, n), e, guessOf(m, ch), ok ? 1 : 0];
  }
  // The fit itself over {format: [[e, g, right], ...]}, the points in log order: {format: [offset, answers]} for each
  // format with FMT.N points or more.
  function fmtFit(by) {
    const out = {},
      sg = x => 1 / (1 + Math.exp(-x));
    Object.keys(by).forEach(f => {
      const L = by[f].map(([e, g, y]) => {
        const q = Math.min(0.99, Math.max(0.01, g < 1 ? (e - g) / (1 - g) : 0.5));
        return [Math.log(q / (1 - q)), g, y];
      });
      if (L.length < FMT.N) return;
      let d = 0;
      for (let it = 0; it < 50; it++) {
        let gr = -d / FMT.SD ** 2,
          h = 1 / FMT.SD ** 2;
        L.forEach(([x, g, y]) => {
          const s = sg(x + d),
            p = Math.min(1 - 1e-9, Math.max(1e-9, g + (1 - g) * s)),
            j = (1 - g) * s * (1 - s);
          gr += ((y - p) / (p * (1 - p))) * j;
          h += (j * j) / (p * (1 - p));
        });
        const st = Math.min(1, Math.max(-1, gr / h));
        d += st;
        if (Math.abs(st) < 1e-6) break;
      }
      out[f] = [Math.round(d * 100) / 100, L.length];
    });
    return out;
  }
  // The offset of a question's format, from the sheet's fmt ({} or null with an older sheet: 0); f a format key (fmtOf).
  const fmtOff = (F, f) => {
    const o = F && F[f];
    return Array.isArray(o) && typeof o[0] === 'number' && isFinite(o[0]) ? o[0] : 0;
  };
  // The per-format offsets of a ?stats=1 reply (fmt; the sheet replays with them too), {} when it has none.
  const fmtsOf = j => (j && j.fmt && typeof j.fmt === 'object' ? j.fmt : {});
  // The opening hold's expectation of one answer (REE-376; Pierre, 2026-12-02 07:28, «2 oui», the decision of REE-374): the
  // logged e with the answer's own format offset o, the scoring record's (the row's Scoring column; scoreRec), read as
  // the fit reads it (fmtFit): g + (1 - g) sig(logit((e - g) / (1 - g)) + S o), g the guess rate (guessOf: the mode and
  // the choices shown), the share clamped to 1-99%, S the record's shared slope (1 unless it says another). The recall R of
  // a comeback question (the record's r, 1 unless it says another) stays outside the sigmoid, as scoreAnswer logs e = g +
  // (1 - g) R sig(z): g + (1 - g) R sig(logit((e - g) / ((1 - g) R)) + S o), so the offset never lifts e past g + (1 - g) R.
  // The logged e leaves the offset out (docs/LEARNING.md "Per-format offsets"), so for a player a format makes easier than
  // the app thought, the hold summed misses against too small an expectation. An answer with no offset (a row logged
  // before the scoring record, a format fitted at 0, a record that fails its check) or no expectation (blank, 0) or no
  // recall (R 0) is e itself, untouched. So is an answer the player state scored with a format part of its own (the
  // record's b, stateFmt; REE-472): its e holds the format already, and the offset, fitted on the Elo's e that held none,
  // would count it twice. One function for the app (model.js holdRead) and the sheet (Code.gs hold_), so both sum the
  // same. sc: the record as an object or its JSON. sb: false reads the offset whatever b says (model.js holdRead, while
  // the sheet's hold_ sums so: rule D4). Rounded to 4 decimals.
  function holdE(e, m, ch, sc, sb = true) {
    const rec = sc ? scoreRec(sc) : null,
      d = rec && rec.o && !(sb && rec.b) ? rec.o * (rec.s || 1) : 0,
      R = rec && typeof rec.r === 'number' ? rec.r : 1;
    if (!d || typeof e !== 'number' || !(e > 0) || !(R > 0)) return e;
    const g = guessOf(String(m || ''), ch),
      q = Math.min(0.99, Math.max(0.01, g < 1 ? (e - g) / ((1 - g) * R) : 0.5)),
      x = g + ((1 - g) * R) / (1 + Math.exp(-(Math.log(q / (1 - q)) + d)));
    return Math.round(x * 1e4) / 1e4;
  }
  // How sure a player's level is (a level from 35 answers at 97% right must not read above one from 245): {player id:
  // 95% margin, in level units}, 1.96 / sqrt(Fisher information) gathered on the same replay as the level itself
  // (eloReplay, Code.gs stats_ ras): a near-sure success tells little, so a run of easy right answers keeps it wide.
  // A player's right rate in the photo quiz apart from the Duel tab (31 duels on one chosen pair, 2 choices each, can
  // make 89% in the quiz read as 95%): per anonymous id, [answers, right] in the quiz (mode
  // quiz or quiz|…, duels slipped into the quiz included), in its last 50, and in the Duel tab (quiz-duel…). Other
  // games are in neither. rows: readAnswers rows [id, t, shown, answered, ok, mode, …].
  function playSplit(rows) {
    const out = Object.create(null); // by player, no prototype (trustOf)
    (rows || [])
      .slice()
      .sort((a, b) => a[1] - b[1])
      .forEach(r => {
        const m = String(r[5] || ''),
          o = (out[r[0]] = out[r[0]] || {q: [0, 0], d: [0, 0], L: []});
        if (m.startsWith('quiz-duel')) (o.d[0]++, (o.d[1] += r[4] ? 1 : 0));
        else if (m === 'quiz' || m.startsWith('quiz|')) (o.q[0]++, (o.q[1] += r[4] ? 1 : 0), o.L.push(r[4] ? 1 : 0));
      });
    Object.values(out).forEach(o => {
      const L = o.L.slice(-50);
      o.q50 = [L.length, L.reduce((t, x) => t + x, 0)];
      delete o.L;
    });
    return out;
  }
  function levelMargin(rows, o) {
    const {R} = eloReplay(rows || [], null, o);
    return Object.fromEntries(Object.entries(R).map(([k, r]) => [k, r[2] > 0 ? 1.96 / Math.sqrt(r[2]) : Infinity]));
  }
  // Keyed by player (names lower-cased in the sheet, anonymous ids in the admin), with no prototype: a player named
  // constructor or __proto__ is an entry like any other, never Object's member. ex (optional): the players and devices
  // the admin left out of the statistics (Code.gs sxSet_, readAnswers excluded: their ids), never trusted, as the sheet
  // counts them (stats_, statsFold_).
  function trustOf(rows, ex) {
    const T = Object.create(null),
      out = Object.create(null),
      X = new Set(ex || []);
    rows.forEach(r => {
      if (!r[0]) return;
      const t = (T[r[0]] = T[r[0]] || [0, 0, 0, 0, 0]),
        g = guessOf(r[5], r[10]);
      t[0]++;
      t[1] += r[4] ? 1 : 0;
      t[2] += g;
      t[3] += g * (1 - g);
      if (r[11]) t[4] = 1;
    });
    Object.keys(T).forEach(w => {
      const t = T[w];
      out[w] = t[0] >= TRUST.N && (t[1] - t[2]) / Math.sqrt(t[3]) >= TRUST.Z && !X.has(w);
    });
    return out;
  }

  // How much one answer moves the photos, as Code.gs PHOTO_W: weight n / (n + N) after n answers of the player.
  // NEW and KNOWN: a fixed memory rule (a photo new to the player 0.5 harder, one right twice before 1 easier), the prior
  // of the estimated photo memory below (MEM).
  const PHOTO_W = {N: 10, NEW: 0.5, KNOWN: -1};
  // Every player starts as a beginner (Code.gs PLAYER0): about 45% right on an average photo with 4 choices.
  const PLAYER0 = -1;
  // Photo memory (docs/LEARNING.md "Photo memory"), one rule for the sheet, the admin and the app: an answer on a photo
  // is expected easier by an offset (logits subtracted from its difficulty) by the player's history with it, [times
  // shown, times right] (H in the replay, s.ps in the app): bucket 0 new (the reference, 0), 1 shown but never right, 2
  // right once, 3 right twice or more (memBucket); a question takes the mean offset of its photos (memFam). Estimated
  // in the replay with the photos (eloReplay, Code.gs stats_) under the prior MEM.PRIOR, weighing MEM.N answers; served
  // as mem (memn: the answers behind each bucket); the prior without it (memOf).
  const MEM = {N: 10, PRIOR: [0, -PHOTO_W.NEW, -PHOTO_W.NEW, PHOTO_W.KNOWN - PHOTO_W.NEW]};
  const memBucket = h => (!h || !h[0] ? 0 : !h[1] ? 1 : h[1] === 1 ? 2 : 3);
  const memFam = (hs, mem) => (hs.length ? hs.reduce((t, h) => t + mem[memBucket(h)], 0) / hs.length : 0);
  // The offsets of a ?stats=1 reply (mem), or the prior when it has none.
  const memOf = m =>
    Array.isArray(m) && m.length === 4 && m.every(x => typeof x === 'number' && isFinite(x)) ? m.slice() : MEM.PRIOR.slice();
  // Fisher information of one answer at ability - difficulty x with k choices; the prior's weight is MEM.N of them at
  // x = 1 with 4 choices (about 80% right), 0.135 each.
  const infoAt = (x, k) => {
    const s = 1 / (1 + Math.exp(-x)),
      p = 1 / k + (1 - 1 / k) * s;
    return ((1 - 1 / k) * s * (1 - s)) ** 2 / (p * (1 - p));
  };
  // Hierarchical photo Elo (docs/LEARNING.md "Hierarchical photo Elo"): a photo's difficulty is its
  // genus's offset plus its own residual, the player rule "global level + genus" (Pelánek et al. 2017) applied to the
  // photos. Both move on every trusted answer by the same surprise: the residual as the photo rating always did, the
  // genus offset by GENUS_K / (1 + its weighed answers / 10), the photos' damping form. A photo nobody has answered starts
  // at its genus's offset instead of 0. GENUS_K 0.4: on the real answer log, replayed with each answer scored before it
  // moves anything, 0.2 and 0.4 both beat a photo-only Elo and the Easy / Medium / Hard prior, 0.8 moves too fast.
  // Code.gs GENUS_K in step; ?stats=1 serves the offsets as gd, the photos' ratings as totals.
  const GENUS_K = 0.4;
  // The photo's time term (docs/LEARNING.md "The photo's time term", which gives each step and constant;
  // docs/decisions/2026-11-21-photo-time-term.md): how much longer than their own habit trusted players take to answer
  // a photo right (z: right, timed, not typed, not enlarged answers, each weighed by trust over V(L), the variance of z
  // at the player's level), and how much more often than their own habit they enlarge it, each a shrunk mean per photo,
  // served by the sheet with the photo ratings (ptimeInto) and added to the photo's difficulty in the app (model.js
  // photoDiff) as C x (the two terms) x I0 / (I + I0), fading as the photo's rating gathers information I. One code
  // path for every subject.
  const PTIME = {CLIP: 1, FN: 5, V0: 0.3, VN: 20, MIN_P: 5, MIN_N: 500, BMAX: Math.log(3), TAU2: 0.06, E0: 0.1, EM: 10, NE: 10, C: 0.5};
  // An empty state: Z per player {r: their timed right answers as rtAdd keeps times, e: [answers with Enlarged, enlarged]}, F per
  // format cell [sum z, answers], A the fit's sums [n, sum L, sum L^2, sum y, sum L y] (y = z^2) and Q the same per player,
  // P per photo [sum w z / V, sum w / V, sum w (enlarged - rate), sum w, information].
  const ptimeNew = () => ({
    Z: Object.create(null),
    F: Object.create(null),
    A: [0, 0, 0, 0, 0],
    Q: Object.create(null),
    P: Object.create(null)
  });
  // The slope of the variance on the level, relative to its mean, shrunk by its cluster-robust standard error.
  function ptimeBeta(T) {
    const [n, sl, sll, sy, sly] = T.A,
      ks = Object.keys(T.Q),
      det = n * sll - sl * sl;
    if (ks.length < PTIME.MIN_P || n < PTIME.MIN_N || !(det > 1e-9) || !(sy > 0)) return 0;
    const a = (sll * sy - sl * sly) / det,
      b = (n * sly - sl * sy) / det,
      i0 = -sl / det,
      i1 = n / det;
    let v = 0;
    ks.forEach(k => {
      const q = T.Q[k],
        g = i0 * (q[3] - a * q[0] - b * q[1]) + i1 * (q[4] - a * q[1] - b * q[2]);
      v += g * g;
    });
    v *= ks.length / (ks.length - 1);
    return b === 0 ? 0 : (b * Math.max(0, 1 - v / (b * b))) / (sy / n);
  }
  // V(L), the variance of z at level L by the fit so far.
  function ptimeVar(T, L) {
    const [n, sl, , sy] = T.A,
      vb = (sy + PTIME.V0 * PTIME.VN) / (n + PTIME.VN);
    if (!n) return vb;
    const x = ptimeBeta(T) * (L - sl / n);
    return vb * Math.exp(Math.max(-PTIME.BMAX, Math.min(PTIME.BMAX, x)));
  }
  // One answer: w the player's key, fs its photos, m its mode, nch its number of choices, rk the rank asked, ok, sec its
  // seconds (null when none), zm Enlarged (0, 1, null when not logged), L the player's rating before it, rt whether it
  // rates the photos, wt its trust weight, inf its Fisher information ((1 - g) s (1 - s))^2 / (e (1 - e)). Called by
  // photoEloStep, the one step of the sheet (Code.gs statsStep_) and the admin's replay (eloReplay).
  function ptimeStep(T, {w, fs, m, nch, rk, ok, sec, zm, L, rt, wt, inf}) {
    const Zp = (T.Z[w] = T.Z[w] || {r: {}, e: [0, 0]}),
      len = fs.length,
      ph = rt ? fs.map(f => (T.P[f] = T.P[f] || [0, 0, 0, 0, 0])) : [],
      x = rtTenths(sec, modeFlags(m).t ? Infinity : 1),
      md = x > 0 ? rtMedian(Zp.r) : null;
    ph.forEach(p => (p[4] += (wt * inf) / (len * len)));
    if (rt && ok && md !== null && zm !== 1) {
      const z = Math.log(x / 10) - md,
        c = fmtCell(m, nch, len, rk),
        F = (T.F[c] = T.F[c] || [0, 0]),
        zh = Math.max(-PTIME.CLIP, Math.min(PTIME.CLIP, z - F[0] / (F[1] + PTIME.FN))),
        u = wt / ptimeVar(T, L) / len;
      ph.forEach(p => ((p[0] += u * zh), (p[1] += u)));
      const q = (T.Q[w] = T.Q[w] || [0, 0, 0, 0, 0]),
        y = zh * zh;
      [T.A, q].forEach(s => ((s[0] += 1), (s[1] += L), (s[2] += L * L), (s[3] += y), (s[4] += L * y)));
      F[0] += z;
      F[1]++;
    }
    if (zm === 0 || zm === 1) {
      const r = (Zp.e[1] + PTIME.E0 * PTIME.EM) / (Zp.e[0] + PTIME.EM);
      ph.forEach(p => ((p[2] += (wt * (zm - r)) / len), (p[3] += wt / len)));
      Zp.e[0]++;
      Zp.e[1] += zm;
    }
    if (x > 0 && ok && zm !== 1) Zp.r[x] = (Zp.r[x] || 0) + 1;
  }
  // The terms per photo: {photo: [time term, enlargement term, information]}, for the photos with either term not 0 to two
  // decimals (a photo left out counts 0). ?stats=1 serves them as the 6th to 8th elements of the photo's entry in photos
  // (ptimeInto), so a photo with no term keeps its five and the reply grows by a few bytes a photo.
  const ptR2 = v => Math.round(v * 100) / 100 || 0;
  // A photo's time term in the state T, as served (0 for a photo without answers).
  const ptimeTerm = (T, f) => {
    const p = T.P[f];
    return p && p[1] > 0 ? ptR2(p[0] / (p[1] + 1 / PTIME.TAU2)) : 0;
  };
  function ptimeOut(T) {
    const out = {};
    Object.keys(T.P).forEach(f => {
      const p = T.P[f],
        a = ptimeTerm(T, f),
        b = ptR2(p[3] > 0 ? p[2] / (p[3] + PTIME.NE) : 0);
      if (a || b) out[f] = [a, b, ptR2(p[4])];
    });
    return out;
  }
  // The terms appended to the served photo entries (photos: {file: [difficulty, weighed answers, weighed right, answers,
  // unit]}, changed in place).
  function ptimeInto(photos, T) {
    const o = ptimeOut(T);
    Object.keys(o).forEach(f => {
      if (Array.isArray(photos[f]) && photos[f].length === 5) photos[f].push(...o[f]);
    });
    return photos;
  }
  // A photo's time term in logits, as the app adds it to its difficulty (model.js photoDiff): C (time + enlargement) x
  // I0 / (I + I0); o a tm entry (none: 0), W the photo prior's weight in answers (model.js PDIFF.W).
  const ptimeOff = (o, W) =>
    Array.isArray(o) && o.length >= 3 && o.slice(0, 3).every(v => typeof v === 'number' && isFinite(v)) && o[2] >= 0
      ? (PTIME.C * (o[0] + o[1]) * W * infoAt(1, 4)) / (o[2] + W * infoAt(1, 4))
      : 0;
  // A question's time term for the player's side (rtWeight ti; docs/LEARNING.md "The player's time net of the photo's"):
  // the mean over its photos fs of each one's time term at(f), the first of the three served numbers (a photo without
  // one: 0), in log seconds as z; neither C, the fade nor the enlargement term (they turn the terms into a difficulty).
  // Rounded to 3 decimals as the scoring record keeps it (scoreRec i).
  function ptimeQ(fs, at) {
    const v = (fs || []).map(f => {
      const x = at(f);
      return typeof x === 'number' && isFinite(x) ? x : 0;
    });
    return v.length ? Math.round((v.reduce((t, x) => t + x, 0) / v.length) * 1000) / 1000 || 0 : 0;
  }
  // The time term of photo f in ?stats=1 photos (the 6th number of its entry, ptimeInto; none: 0).
  const ptimeAt = photos => f => {
    const o = photos && Object.prototype.hasOwnProperty.call(photos, f) ? photos[f] : null;
    return Array.isArray(o) && o.length >= 6 ? o[5] : 0;
  };
  // The photo Elo, one answer at a time: the one step of the sheet's pooled statistics (Code.gs statsStep_, folded over
  // the whole log by stats_ and a few rows at a time by statsFold_; served as ?stats=1 photos, gd, mem, memn) and of the
  // admin's and the tools' replay (eloReplay, below), so the two can never disagree (REE-427; Pierre, 2026-12-10 06:39:
  // one module per rule). docs/LEARNING.md "Hierarchical photo Elo" and "Photo memory".
  // The state (photoEloNew; the sheet's fold keeps the same fields in its snapshot, so they are plain numbers and maps,
  // none with a prototype): P per photo its residual [rating, weighed answers, weighed right, answers]; PG per photo the
  // unit whose offset its served difficulty holds; G per unit its offset [offset, weighed answers]; R per player [level,
  // answers, information about the level]; H per player and photo the player's memory of it as its bucket (memBucket:
  // new 0, shown never right 1, right once 2, right twice or more 3); mem the memory offsets, I and N the information and
  // the answers behind each; tm the photos' time terms (ptimeNew).
  const photoEloNew = () => ({
    P: Object.create(null),
    PG: Object.create(null),
    G: Object.create(null),
    R: Object.create(null),
    H: Object.create(null),
    mem: MEM.PRIOR.slice(),
    I: [0, 0, 0, 0],
    N: [0, 0, 0, 0],
    tm: ptimeNew()
  });
  // One answer with photos, in time order. a: {w the player's key, g the unit shown, ok right 0|1, m the mode, fs its
  // photos (at least one), ch the units offered (space-separated), rk the rank asked, sec its seconds (null when none),
  // zm Enlarged (0, 1, null when not logged)}. tr: its player rates the photos (trusted: trustOf, Code.gs trusted_; a
  // player left out of the statistics never is). chk (optional): the check that its photos are of the unit shown
  // (Code.gs photoCheck_, given the unit and the photos): 'other' flags the answer, a check that fails flags nothing.
  // The answer rates (rt) when its player does and it is not flagged. P(right) = g + (1 - g) sig(level - difficulty -
  // memory): g the guess rate (guessOf), the difficulty the unit's offset plus the mean of the photos' residuals, +0.5
  // when one view is shown alone (app.js PICKD.SINGLE), the memory the mean of the player's offsets for these photos
  // (memFam). Every answer moves its player's level (by 0.6 / (1 + answers / 40) times the surprise), its information
  // and memory of the photos, and the time terms' player habits; only an answer that rates moves the photos (weighed n /
  // (n + PHOTO_W.N) after n answers of its player), the unit's offset (GENUS_K) and the memory offsets (a Newton step
  // under the prior MEM.PRIOR), makes a unit offset and gives its photos their unit (PG). Any other names a photo's unit
  // only while no answer that rates has (a photo nobody rated, served at weight 0): an untrusted, left-out or flagged
  // answer moves no photo's difficulty, adds no offset and takes no photo to its unit. Returns whether it was flagged.
  function photoEloStep(S, a, tr, chk) {
    const {w, g: sg, ok, m, fs, ch} = a;
    let pk = true;
    if (tr && chk)
      try {
        pk = chk(sg, fs) !== 'other';
      } catch (e) {} // a check that fails flags nothing
    const P = S.P,
      PG = S.PG,
      sig = x => 1 / (1 + Math.exp(-x)),
      g = guessOf(m, ch),
      ra = (S.R[w] = S.R[w] || [PLAYER0, 0, 0]);
    const rt = tr && pk,
      go = rt ? (S.G[sg] = S.G[sg] || [0, 0]) : S.G[sg] || [0, 0], // the unit's offset, shared by its photos
      ph = fs.map(f => ((rt || !(f in PG)) && (PG[f] = sg), (P[f] = P[f] || [0, 0, 0, 0]))),
      b = go[0] + ph.reduce((t, p) => t + p[0], 0) / ph.length + (ph.length === 1 ? 0.5 : 0);
    // One expectation for the photos and the player, with the player's memory of these photos.
    const Hw = (S.H[w] = S.H[w] || Object.create(null)),
      hb = fs.map(f => Hw[f] || 0),
      mem = S.mem;
    const s = sig(ra[0] - b - hb.reduce((t, k) => t + mem[k], 0) / hb.length),
      e = g + (1 - g) * s,
      d = ok - e,
      n = ra[1],
      inf = ((1 - g) * s * (1 - s)) ** 2 / Math.max(1e-6, e * (1 - e));
    // The photos' time terms, before the player's level moves.
    ptimeStep(S.tm, {
      w,
      fs,
      m,
      nch: String(ch || '')
        .split(/\s+/)
        .filter(Boolean).length,
      rk: a.rk,
      ok,
      sec: a.sec,
      zm: a.zm,
      L: ra[0],
      rt,
      wt: n / (n + PHOTO_W.N),
      inf
    });
    if (rt) {
      const wt = n / (n + PHOTO_W.N),
        D = (1 - g) * s * (1 - s),
        v = Math.max(1e-6, e * (1 - e)),
        A = [0, 0, 0, 0],
        tau = MEM.N * infoAt(1, 4);
      // Counts are weighed too: they damp later steps and tell the app how sure the rating is (model.js photoDiff).
      ph.forEach(p => {
        p[0] -= (0.8 / (1 + p[2] / 10) / ph.length) * d * wt;
        p[2] += wt;
        p[1] += ok * wt;
        p[3]++;
      });
      go[0] -= (GENUS_K / (1 + go[1] / 10)) * d * wt;
      go[1] += wt;
      hb.forEach(k => (A[k] += 1 / hb.length));
      for (let j = 1; j < 4; j++)
        if (A[j]) {
          S.I[j] += (wt * (D * A[j]) ** 2) / v;
          mem[j] -= (wt * d * D * A[j]) / v / (tau + S.I[j]);
          S.N[j] += A[j];
        }
      S.N[0] += A[0];
    }
    // Fisher information about the level from this answer, on the same model as the level's step (levelMargin).
    ra[2] = (ra[2] || 0) + inf;
    ra[0] += (0.6 / (1 + n / 40)) * d;
    ra[1]++;
    // The memory of each photo shown, in turn: new or shown never right becomes right once or shown never right, right
    // once becomes right twice or more on a right answer.
    fs.forEach(f => {
      const k = Hw[f] || 0;
      Hw[f] = ok ? (k >= 2 ? 3 : 2) : k || 1;
    });
    return !pk;
  }
  // The photo Elo replayed over the answer log (readAnswers rows [id, time ms, unit shown, answered, right 0|1, mode,
  // photos, …, choices 10, …, seconds 12, enlarged 13, …, rank asked 18]), oldest first, through photoEloStep: what the
  // sheet serves from the same answers (tests/core.test.js compares them). An answer without photos moves nothing.
  // Returns the state's P, PG, G, R, the time terms TM, mem (rounded as served) and memn (a question with several photos
  // shares its answer between their buckets). on (optional, tools/abilityeval.js +P): called with each row and TM before
  // the row moves them (ptimeTerm). o (optional): ex, the ids left out of the statistics (readAnswers excluded; trustOf);
  // chk, the photo check (photoEloStep). Without them, nobody is left out and no photo is flagged.
  function eloReplay(rows, on, o) {
    o = o || {};
    const S = photoEloNew(),
      trust = trustOf(rows, o.ex);
    rows
      .slice()
      .sort((a, b) => a[1] - b[1])
      .forEach(r => {
        const fs = String(r[6] || '')
          .split(/\s+/)
          .filter(Boolean);
        if (!r[0] || !fs.length) return;
        if (on) on(r, S.tm);
        const a = {
          w: r[0],
          g: String(r[2] || ''),
          ok: r[4] ? 1 : 0,
          m: r[5],
          fs,
          ch: r[10],
          rk: String(r[18] || ''),
          sec: typeof r[12] === 'number' && isFinite(r[12]) ? r[12] : null,
          zm: r[13] === 0 || r[13] === 1 ? r[13] : null
        };
        photoEloStep(S, a, !!trust[r[0]], o.chk);
      });
    return {
      P: S.P,
      PG: S.PG,
      G: S.G,
      R: S.R,
      TM: S.tm,
      mem: S.mem.map(x => Math.round(x * 100) / 100),
      memn: S.N.map(x => Math.round(x * 10) / 10)
    };
  }
  // The photos' time terms from the answer log (ptimeOut), as Code.gs ?stats=1 appends them to photos. o: eloReplay's.
  const photoTimeOf = (rows, o) => ptimeOut(eloReplay(rows, null, o).TM);
  // The photo memory offsets estimated from the answer log, as Code.gs ?stats=1 mem and memn.
  function photoMemOf(rows, o) {
    const {mem, memn} = eloReplay(rows, null, o);
    return {mem, memn};
  }
  // Progress saved before the photo memory, recalculated once and silently (docs/LEARNING.md "Photo memory", Saved
  // progress recalculated once and Learned under the former model): the record's moving average s.pg corrected from its
  // photos [shown, right] (s.ps), never raised, a learned genus left alone; s.pm marks the record (it travels with
  // s.pg: mergeProgress, mergeUsers), so no device corrects it twice. A learned mark passed under the former model
  // (afterBkt) is dropped at every call; an exam passed since is kept. Returns true when it marked the record now or
  // dropped a former learned mark. Only the fallback for a device that never reaches the sheet's full replay
  // (replayProgress).
  function memRecalc(s, mem) {
    if (!s || typeof s !== 'object') return false;
    let old = false;
    if (s.mx && !afterBkt(s)) {
      delete s.mx;
      delete s.ex;
      old = true;
    }
    if (s.pm) return old;
    s.pm = 1;
    if (s.mx || typeof s.pg !== 'number' || !(s.pg > 0)) return true;
    const e = x => 0.25 + 0.75 / (1 + Math.exp(-x));
    let r = 0,
      w = 0;
    Object.values(s.ps || {}).forEach(h => {
      if (!Array.isArray(h) || !(h[0] > 0) || !(h[1] > 0)) return;
      const first = h[1] / h[0];
      r += h[1];
      w += first + (h[1] - first) * Math.min(1, e(1) / e(1 - mem[memBucket(h)]));
    });
    if (r && w < r) {
      const f = w / r;
      s.pg = Math.round(((f * s.pg) / (f * s.pg + 1 - s.pg)) * 1e4) / 1e4;
    }
    return true;
  }
  // The photo ratings as Code.gs ?stats=1 photos: [difficulty (genus offset + residual), weighed answers, weighed right,
  // answers, the unit whose offset is in the difficulty (model.js photoDiff swaps it for the unit asked)], and a photo with
  // a time term its three numbers after them (ptimeInto). A photo nobody rated under a unit nobody rated: its residual
  // alone (Code.gs statsOut_). o: eloReplay's.
  function eloOf(rows, o) {
    const {P, PG, G, TM} = eloReplay(rows, null, o);
    const out = {};
    Object.keys(P).forEach(
      f =>
        (out[f] = [
          Math.round(((G[PG[f]] || [0])[0] + P[f][0]) * 100) / 100,
          Math.round(P[f][2] * 10) / 10,
          Math.round(P[f][1] * 10) / 10,
          P[f][3],
          PG[f]
        ])
    );
    return ptimeInto(out, TM);
  }
  // The genus offsets as Code.gs ?stats=1 gd: {genus: [offset, weighed answers]}, the units an answer that rates showed.
  // o: eloReplay's.
  function genusOffsetsOf(rows, o) {
    const {G} = eloReplay(rows, null, o);
    return Object.fromEntries(Object.entries(G).map(([n, o]) => [n, [Math.round(o[0] * 100) / 100, Math.round(o[1] * 10) / 10]]));
  }

  // One trusted answer added to the pooled pairs (conf: {"A|B": [offered together, mixed up]}, A before B alphabetically):
  // the one rule of core.js confusionOf pair and Code.gs statsStep_ (?stats=1 conf). g the unit shown, a the unit
  // answered, ok right, mode as logged, ch the units offered (space-separated). Each other unit offered beside g: one
  // offer, and a mix-up when it was answered. A typed miss (modeFlags t, no choices: the player wrote another unit's name
  // from memory) is an unprompted mix-up: the pair counts as offered once and mixed up, as a player's own record counts a
  // mix-up with no offer (pairConf); decision: docs/decisions/2026-11-18-typed-answers-rest.md. "I don't know" ('') and a
  // right typed answer add nothing: no pair was in play.
  function confAdd(conf, g, a, ok, mode, ch) {
    if (!g) return;
    const inc = (x, took) => {
      const k = g < x ? g + '|' + x : x + '|' + g,
        c = (conf[k] = conf[k] || [0, 0]);
      c[0]++;
      if (took) c[1]++;
    };
    const L = String(ch || '')
      .split(/\s+/)
      .filter(x => x && x !== g);
    if (L.length) L.forEach(x => inc(x, !ok && a === x));
    else if (!ok && a && a !== g && modeFlags(mode).t) inc(a, true);
  }
  // Confusions between genera: from the answer log rows (as eloOf; row[10] = the genera offered, space-separated).
  // pair["A|B"] (A before B alphabetically) = [offered together, mixed up], the pooled pairs the game plays with
  // (confAdd): one was shown with the other among the choices and the other was answered, or the other was typed for it.
  // Same counts as Code.gs stats_ conf (tests check it). dir["shown|other"] = [offered, answered] keeps the direction,
  // from the choices only. old["shown|answered"] = mix-ups logged without their choices: the oldest rows (they can't be
  // turned into a rate, only counted) and the typed ones (also in pair; admin.js noChoiceMixups tells the two apart).
  // o: eloReplay's (ex: the players left out of the statistics count no pair, as in the sheet).
  function confusionOf(rows, o) {
    const trust = trustOf(rows, o && o.ex);
    rows = rows.filter(r => trust[r[0]]); // trusted players only, as Code.gs stats_
    const pair = {},
      dir = {},
      old = {};
    rows.forEach(r => {
      const g = r[2],
        a = r[3],
        ok = r[4],
        ch = String(r[10] || '')
          .split(/\s+/)
          .filter(x => x && x !== g);
      if (!g) return;
      confAdd(pair, g, a, ok, r[5], r[10]);
      if (!ch.length) {
        if (!ok && a && a !== g) old[g + '|' + a] = (old[g + '|' + a] || 0) + 1;
        return;
      }
      ch.forEach(x => {
        const k = g + '|' + x,
          c = (dir[k] = dir[k] || [0, 0]);
        c[0]++;
        if (!ok && a === x) c[1]++;
      });
    });
    return {pair, dir, old};
  }
  // Confusion score of a pair: its mix-up rate when offered together, starting from a prior rate worth CONF.W offers (the
  // declared look-alikes of the IMR lecture and the Coral Finder start high), then following the players' real answers.
  // N: the offers a pair needs before the data can make it a look-alike (dataLook, below).
  const CONF = {W: 8, LOOK: 0.3, FAM: 0.12, FORM: 0.08, BASE: 0.03, TRAP: 0.2, N: 20};
  const confScore = (c, prior) => ((c ? c[1] : 0) + CONF.W * prior) / ((c ? c[0] : 0) + CONF.W);
  // A look-alike from the data (docs/LEARNING.md "Confusion groups"): genera the players keep confusing become
  // look-alikes, which the courses may never have named. A pair offered together CONF.N times or more (c, the pooled
  // [offered, mixed up]) whose pooled score (confScore on the pair's own prior: same family, a shared growth form or
  // neither) reaches CONF.TRAP. The prior's weight (CONF.W offers at a low rate) keeps it clear: at 20 offers a pair of
  // unrelated genera needs 6 mix-ups (30%), where the declared look-alikes are mixed up about 13% of the time.
  const dataLook = (c, score) => !!c && c[0] >= CONF.N && score >= CONF.TRAP;
  // How much harder a question is for a player who mixes up its genus with one of its choices more than everyone does
  // (docs/LEARNING.md, Known mix-ups): the player's own score of the pair (own, pairConf, shrunk toward the
  // pooled score as confOf does) against the pooled score, in logits, when higher; 0 for a pair the player mixes up no
  // more than everyone. The pooled score already shows in the photos' difficulty (every player's answers); this is the
  // player's own excess, so it is never counted twice. No constant: confScore's own prior weight sets how fast it grows.
  const logitOf = p => Math.log(p / (1 - p));
  const confGap = (own, pooled) => {
    const q = Math.min(0.99, Math.max(0.01, pooled));
    return Math.max(0, logitOf(Math.min(0.99, confScore(own, q))) - logitOf(q));
  };
  // One player's own record on a pair (progress P): [times the two were offered together, times mixed up], both directions.
  // Offers (P[g].off) are missing from the oldest records: a mix-up counts as offered at least once.
  function pairConf(P, a, b) {
    const x = P[a] || {},
      y = P[b] || {},
      mix = ((x.conf || {})[b] || 0) + ((y.conf || {})[a] || 0);
    return [Math.max(mix, ((x.off || {})[b] || 0) + ((y.off || {})[a] || 0)), mix];
  }

  // An apology, once (docs/spec/cards.md "The apology card", which gives the selection and how it was checked; decision
  // in docs/decisions/2026-11-18-decisions-from-code-comments.md): between FROM and the fix, the app opened too many
  // genera at once to strong players and did not ease the questions after misses. Only to the players who really felt
  // it, read once from the device's own data (progress.js sorryNotice keeps it): n, their answers in the window (at
  // least N); h, the opening hold's sum then (at least H, or half of it with CARDS genera or more opened on cards
  // within WIN answers, c). Never after UNTIL.
  const SORRY = {FROM: Date.parse('2026-11-03T11:34:11Z'), UNTIL: Date.parse('2026-11-17T00:00:00Z'), N: 20, H: 3, CARDS: 4, WIN: 15};
  const sorryFelt = ({n, h, c}) =>
    (Number(n) || 0) >= SORRY.N && ((Number(h) || 0) >= SORRY.H || ((Number(c) || 0) >= SORRY.CARDS && h >= SORRY.H / 2));
  // The inputs from the device's data at its first run (first: that time): log, the answers it keeps ({t ISO, ok, e});
  // cards, the intro map ({genus: [answers, ready, time, kind]}); total, the player's answers count; h, the hold's sum.
  const sorryOf = ({log, cards, total, h, first}) => {
    const inW = t => typeof t === 'number' && t >= SORRY.FROM && t < first,
      nLog = (log || []).filter(a => a && inW(Date.parse(a.t))).length,
      E = Object.values(cards || {}).filter(e => Array.isArray(e)),
      before = E.filter(e => typeof e[2] === 'number' && e[2] < SORRY.FROM).map(e => Number(e[0]) || 0), // cards with no time (older) say nothing
      win = E.filter(e => inW(e[2]) && (e[3] || 'c') === 'c').map(e => Number(e[0]) || 0),
      // Answers since the last card shown before the window; with no card before it, every answer was in it only when
      // the cards in it show the player started there.
      est = before.length ? total - Math.max(...before) : win.length ? total : 0;
    return {
      n: Math.max(nLog, est),
      h: Number(h) || 0,
      c: Math.max(0, ...win.map(x => win.filter(y => y >= x && y < x + SORRY.WIN).length))
    };
  };
  const sorryDue = ({felt, now, shown}) => !shown && now < SORRY.UNTIL && !!felt && sorryFelt(felt);
  // The first name to greet a player with on a personalised card (rule U10), from their sign-in name: the first word
  // ("Ana Lopez" -> "Ana", "Ana B." -> "Ana"), its first letter capitalised;
  // only the letters it starts with (an apostrophe or a hyphen inside kept: "O'Neil", "Jean-Luc"), so a name with no
  // letter first ("~a12", "123") gives '' and the card says a plain "Hi!".
  const firstName = name => {
    const m = /^\p{L}[\p{L}\p{M}'’-]*/u.exec(String(name || '').trim()),
      w = m ? m[0].replace(/['’-]+$/, '') : '';
    return w ? w[0].toUpperCase() + w.slice(1) : '';
  };
  const sorryHi = name => (firstName(name) ? `Hi ${firstName(name)}!` : 'Hi!');
  // Account names refused for a new account or an archive name: a name holding, as one of its words, a member name of
  // Object.prototype or a word like it (prototype). As a key of a plain object such a name reads the inherited member;
  // the sheet's maps by player have no prototype, and the front door refuses them too. Words split as Code.gs PROTO_RE
  // splits a value (spaces, | : ,), any capitalisation (the sheet keys names in lower case). An account that already has
  // such a name keeps working: only a sign-up (the app's form, Code.gs doPost_ with no row yet) and an archive name
  // (users_ userArchive) are refused, with error 'reserved'. Whatever else this engine's Object.prototype has is refused
  // as well.
  const RESERVED_NAMES = [
    '__proto__',
    'constructor',
    'prototype',
    'toString',
    'toLocaleString',
    'valueOf',
    'hasOwnProperty',
    'isPrototypeOf',
    'propertyIsEnumerable',
    '__defineGetter__',
    '__defineSetter__',
    '__lookupGetter__',
    '__lookupSetter__'
  ];
  const RESERVED_LC = new Set(RESERVED_NAMES.concat(Object.getOwnPropertyNames(Object.prototype)).map(w => w.toLowerCase()));
  // The seedling 🌱 is the admin's own mark after his name, the name unchanged (docs/ARCHITECTURE.md "Pages and routing"): the
  // app shows it after the admin's account name (Code.gs adminAcct_; markHtml below), and no player may show it: a new
  // account or an archive name holding it, or one of its look-alikes, anywhere is refused as reserved. Seedling, herb,
  // potted plant, shamrock, four-leaf clover, leaf fluttering in wind (a variation selector after it changes nothing).
  const SEED_LOOKALIKES = ['\u{1F331}', '\u{1F33F}', '\u{1FAB4}', '\u2618', '\u{1F340}', '\u{1F343}'];
  const SEED_RE = new RegExp('[' + SEED_LOOKALIKES.join('') + ']', 'u');
  const reservedName = name =>
    SEED_RE.test(String(name == null ? '' : name)) ||
    String(name == null ? '' : name)
      .split(/[\s|:,]+/)
      .some(w => w !== '' && RESERVED_LC.has(w.toLowerCase()));
  // Look-alike account names (REE-35, the integrator's call): two names that look the same can no longer be two accounts.
  // A name is at most NAME_MAX UTF-16 code units (the form's maxlength, Code.gs clean_), cut back to its last whole
  // character (nameCut: a grapheme where the engine segments them, else a code point; never inside an emoji or a
  // surrogate pair; a name within the limit is never touched). A new name is NFC (nameClean: the app's sign-in form, the admin's
  // archive name; Code.gs doPost_ keeps the spelling a save sends, an older app's included), refused when it holds an
  // invisible character (nameHidden), and
  // refused as taken when it looks like an existing account's name in any case (nameSkeleton, nameKeys). An existing account is never renamed,
  // merged or changed: these apply to new names only.
  const NAME_MAX = 40;
  const nameCut = (s, n = NAME_MAX) => {
    s = String(s == null ? '' : s);
    if (s.length <= n) return s;
    const fit = parts => {
      let out = '';
      for (const x of parts) {
        if (out.length + x.length > n) break;
        out += x;
      }
      return out;
    };
    const Seg = typeof Intl === 'object' && Intl && typeof Intl.Segmenter === 'function' ? Intl.Segmenter : null;
    // One grapheme longer than the limit (a letter under dozens of marks) leaves nothing whole: then code points.
    return (Seg && fit(Array.from(new Seg(undefined, {granularity: 'grapheme'}).segment(s), x => x.segment))) || fit(Array.from(s));
  };
  const nameClean = s =>
    nameCut(
      String(s == null ? '' : s)
        .trim()
        .normalize('NFC')
    );
  // Invisible characters a new name may not hold: the format characters (Unicode category Cf: zero-width space, joiner and
  // non-joiner, the bidi controls LRM RLM LRE RLE PDF LRO RLO and the isolates, the word joiner, the BOM, the soft
  // hyphen, the tags), control characters (Cc), line and paragraph separators, and the letters and marks that draw
  // nothing (the combining grapheme joiner, the Hangul fillers, the Khmer inherent vowels, the Mongolian variation
  // selectors, the Braille blank). An emoji's own joiner stays: a zero-width joiner between two pictographs (woman
  // scientist: woman, joiner, microscope) and the tags of a flag (England, Scotland, Wales) draw one emoji, not an
  // invisible mark. A variation selector (and the reserved code points among the default-ignorable ones) is invisible
  // too, except right after a symbol, a punctuation mark or a digit (an emoji's presentation: a red heart, a double
  // exclamation mark, a keycap) or a letter of a script without case (an ideograph's variant). A name with nothing visible left (only marks, say) is refused too.
  // (Escapes only, here and below: an invisible character written as it is would be invisible in the code too.)
  const NAME_HIDDEN =
    /[\p{Cf}\p{Cc}\u{2028}\u{2029}\u{034F}\u{115F}\u{1160}\u{17B4}\u{17B5}\u{180B}-\u{180F}\u{2800}\u{3164}\u{FE00}-\u{FE0F}\u{FFA0}\u{FFF0}-\u{FFF8}\u{E0000}-\u{E0FFF}]/u;
  const NAME_EMOJI_ZWJ = /(\p{So}[\u{FE0F}\u{1F3FB}-\u{1F3FF}]?)\u{200D}(?=\p{So})/gu,
    NAME_FLAG_TAGS = /\u{1F3F4}[\u{E0020}-\u{E007E}]+\u{E007F}/gu,
    NAME_VS_OK = /([\p{S}\p{P}\p{N}\p{Lo}])[\u{FE00}-\u{FE0F}\u{E0100}-\u{E01EF}]/gu;
  const nameHidden = name => {
    const s = String(name == null ? '' : name)
      .replace(NAME_FLAG_TAGS, '\u{1F3F4}')
      .replace(NAME_EMOJI_ZWJ, '$1')
      .replace(NAME_VS_OK, '$1');
    return NAME_HIDDEN.test(s) || (s !== '' && !/[^\s\p{M}]/u.test(s.replace(NAME_IGNORED, '')));
  };
  // Greek and Cyrillic letters that look like a Latin letter, each with that letter: every entry of Unicode's
  // confusables data (UTS #39, https://www.unicode.org/Public/security/latest/confusables.txt, version 18.0.0) whose source
  // is a letter of U+0370-U+04FF and whose prototype is one ASCII letter. One change: the capital Greek iota Ι and the
  // capital Ukrainian І, which the data map to l as it maps the Latin I, map to I here, since names are compared case
  // aside (Ian and ian are one account, so the Latin I/l pair cannot be kept).
  const NAME_LATIN = (() => {
    const o = Object.create(null),
      s =
        'αaаaΑAАAЬbΒBВBϲcсcϹCСCеeҽeΕEЕEϜFһhҺhΗHНHιiіiϳjјjͿJЈJΚKКKΙIІIӏlӀlΜMϺMМMΝNοoσoϭoоoΟOОOρpϱpϸpрpΡPРPгrѕsЅSΤTТTυuνvѵvѴVѡwшwхxΧXХXγyуyүyΥYϒYУYҮYΖZ';
    for (let i = 0; i < s.length; i += 2) o[s[i]] = s[i + 1];
    return o;
  })();
  // Default-ignorable code points (Unicode's DerivedCoreProperties: they draw nothing) and the blanks above: left out of
  // the skeleton, so a name with one looks like the name without it.
  const NAME_IGNORED =
    /[\p{Cf}\u{00AD}\u{034F}\u{061C}\u{115F}\u{1160}\u{17B4}\u{17B5}\u{180B}-\u{180F}\u{200B}-\u{200F}\u{202A}-\u{202E}\u{2060}-\u{206F}\u{2800}\u{3164}\u{FE00}-\u{FE0F}\u{FEFF}\u{FFA0}\u{FFF0}-\u{FFF8}\u{1BCA0}-\u{1BCA3}\u{1D173}-\u{1D17A}\u{E0000}-\u{E0FFF}]/gu;
  // A name's skeleton, what it looks like (after UTS #39's skeleton: decomposed, mapped, composed): decomposed (NFD), the
  // invisible characters dropped, each Greek or Cyrillic look-alike as its Latin letter, compatibility forms folded
  // (NFKC: a full-width Ａ is A), case aside, every run of spaces one space. Two names with one skeleton look alike.
  const nameSkeleton = name =>
    Array.from(
      String(name == null ? '' : name)
        .normalize('NFD')
        .replace(NAME_IGNORED, '')
    )
      .map(c => NAME_LATIN[c] || c)
      .join('')
      .normalize('NFKC')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim()
      .normalize('NFC');
  // A name's keys: the skeletons of the name as it is, in lower case and in upper case. An account is its name in any
  // case (Code.gs find_), and a look-alike letter may be one in one case only (a Greek small beta is no b, its capital
  // is B; a Greek small nu is a v, its capital an N), so two names look alike when they share a key. A mix of cases no
  // whole-name case covers never shows: an account keeps the spelling it was made with (Code.gs doPost_).
  const nameKeys = name => {
    const t = String(name == null ? '' : name);
    return [...new Set([t, t.toLowerCase(), t.toUpperCase()].map(nameSkeleton))];
  };
  // The groups of names that look alike among the given ones (the admin's warning on Players): names joined by a shared
  // key (nameKeys), each group sorted, the groups by their first name; one name in two spellings of case (one account) is
  // one name.
  const nameAlikePairs = names => {
    const L = [],
      up = [],
      by = new Map(),
      top = i => (up[i] === i ? i : (up[i] = top(up[i])));
    (names || []).forEach(n => {
      const t = String(n == null ? '' : n);
      if (!t || L.some(x => x.toLowerCase() === t.toLowerCase())) return;
      const i = L.push(t) - 1;
      up[i] = i;
      nameKeys(t).forEach(k => (by.has(k) ? (up[top(i)] = top(by.get(k))) : by.set(k, i)));
    });
    const G = new Map();
    L.forEach((t, i) => G.set(top(i), (G.get(top(i)) || []).concat(t)));
    return [...G.values()]
      .filter(g => g.length > 1)
      .map(g => g.slice().sort())
      .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  };
  const SEED = '\u{1F331}';
  // The admin's mark: the script knows the admin's account (Code.gs adminAcct_: a 4th field 1 on its leaderboard
  // rows, admin: 1 in its load reply). markRow: whether a leaderboard row carries it. markHtml: the mark itself, plain
  // text after the name's element, outside its text (the name stays the account's name).
  const markRow = row => Array.isArray(row) && row[3] === 1;
  const markHtml = () => `<span class="amark" role="img" title="Admin" aria-label="Admin">${SEED}</span>`;
  // When it happened, as the player's clock says it (tz: minutes behind UTC, Date's getTimezoneOffset): this evening,
  // yesterday evening (afternoon, morning), else the date.
  const sorryWhen = (now, tz = 0) => {
    const loc = t => new Date(t - tz * 60000),
      f = loc(SORRY.FROM),
      day = t => Math.floor((t - tz * 60000) / 864e5),
      h = f.getUTCHours(),
      part = h >= 17 ? 'evening' : h >= 12 ? 'afternoon' : 'morning',
      d = day(now) - day(SORRY.FROM);
    if (d <= 0) return `This ${part}`;
    if (d === 1) return `Yesterday ${part}`;
    return `On ${f.getUTCDate()} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][f.getUTCMonth()]}`;
  };
  const sorryText = (name, now, tz) => ({
    t: `${sorryHi(name)} Sorry about your last run.`,
    p: `${sorryWhen(now, tz)} we adjusted how the app picks your questions, and some of it wasn't right yet: too many new genera came at once, and the questions didn't get easier after misses. It's fixed now. Sorry for the rough ride!`
  });

  // Two admin tabs in one browser share the stored draft. Each write carries _tab: {rev, seen}: its own revision and the
  // revision of the stored draft that tab had last seen. `revs` maps the revisions this tab wrote or took in to their drafts,
  // so the merge base is exactly the draft the other tab started from, even when both clicked before hearing of each other.
  // Returns null for a revision already taken in; an untagged draft (older admin page) merges against `saved`.
  function takeTab(revs, mine, saved, stored) {
    const t = stored._tab || {},
      other = Object.assign({}, stored);
    delete other._tab;
    if (t.rev && revs[t.rev]) return null;
    const m = mergeTabs(revs[t.seen] || saved, mine, other);
    if (t.rev) revs[t.rev] = other;
    return m;
  }

  // Pierre's curation and the photos per context (here, not in app.js, so the rules can be tested).
  const VIEWS = [
    ['wide', 'Colony'],
    ['medium', 'Close-up'],
    ['macro', 'Corallites']
  ];
  const allPhotos = g => VIEWS.flatMap(([v]) => (g.views[v] || []).map(p => ({...p, view: v})));
  // Editorial curation from curation.json (edited in admin.html): per genus, cover photo, featured photos
  // per view (in order), hidden photos and photos moved to another view. Hidden photos leave games too.
  // Candidates (data.json cand, not shown until approved) join a view when listed in add {photo: view}.
  function applyCuration(d, c) {
    // The Coral Finder book's crops are out of the app (copyrighted; docs/ARCHITECTURE.md "Photos"). curation.json still
    // names some (rule A1: never rewritten): those ids match no photo, so every step below drops them
    // (tests/nobook.test.js).
    // Excluded photos (exclude: {f: reason}) leave every list first: genera, lecture photos, candidates, comparisons.
    // So do the coral skeleton photos (data.json skel: 1, rule P6: the features cannot be seen properly;
    // tools/apply_skeletons.py; tests/skeletons.test.js).
    const X = (c && c.exclude) || {},
      keep = L => (L || []).filter(p => !X[p.f] && !p.skel);
    Object.values(d.gen).forEach(g =>
      ['views', 'more'].forEach(s =>
        Object.keys(g[s] || {}).forEach(v => {
          g[s][v] = keep(g[s][v]);
        })
      )
    );
    ['course', 'cand'].forEach(s =>
      Object.keys(d[s] || {}).forEach(n => {
        d[s][n] = keep(d[s][n]);
      })
    );
    if (d.cmp) d.cmp = keep(d.cmp);
    // "Several corals" photos Pierre marked as one coral (single: {f: 1}) are normal photos again (games and sheet).
    const ONE = (c && c.single) || {};
    if (Object.keys(ONE).length)
      Object.entries(d.gen).forEach(([n, g]) => {
        VIEWS.forEach(([v]) => {
          const L = (g.more || {})[v];
          if (!L) return;
          L.filter(p => ONE[p.f]).forEach(p => (g.views[v] = g.views[v] || []).push(p));
          g.more[v] = L.filter(p => !ONE[p.f]);
        });
        (d.course[n] || []).forEach(p => {
          if (ONE[p.f]) delete p.multi;
        });
      });
    // "Not this genus" (out: {f: 'cmp' | genus}) runs first for every genus, so a photo given to another genus
    // can be featured or picked as cover there; 'cmp' sends it to the look-alike comparison images (d.cmp).
    Object.entries((c && c.genera) || {}).forEach(([n, k]) => {
      const g = d.gen[n];
      if (!g) return;
      Object.entries(k.out || {}).forEach(([f, to]) => {
        let p = null,
          at = null;
        VIEWS.forEach(([v]) =>
          ['views', 'more'].forEach(s => {
            const L = (g[s] || {})[v] || [],
              i = L.findIndex(x => x.f === f);
            if (i >= 0) {
              p = L.splice(i, 1)[0];
              at = [s, v];
            }
          })
        );
        const ci = (d.course[n] || []).findIndex(x => x.f === f);
        if (ci >= 0) {
          p = d.course[n].splice(ci, 1)[0];
          at = ['course'];
        }
        // A candidate sent to another genus becomes a candidate there (shown once added in that genus).
        const ki = ((d.cand || {})[n] || []).findIndex(x => x.f === f);
        if (ki >= 0) {
          p = d.cand[n].splice(ki, 1)[0];
          at = ['cand'];
        }
        if (!p) return;
        if (to === 'cmp') (d.cmp = d.cmp || []).push({...p, g: [n]});
        else if (d.gen[to] && at[0] === 'course') (d.course[to] = d.course[to] || []).push(p);
        else if (d.gen[to] && at[0] === 'cand') ((d.cand = d.cand || {})[to] = d.cand[to] || []).push(p);
        else if (d.gen[to]) {
          const G = d.gen[to],
            S = (G[at[0]] = G[at[0]] || {});
          (S[at[1]] = S[at[1]] || []).push(p);
        }
      });
    });
    Object.entries((c && c.genera) || {}).forEach(([n, k]) => {
      const g = d.gen[n];
      if (!g) return;
      Object.entries(k.add || {}).forEach(([f, v]) => {
        const p = ((d.cand || {})[n] || []).find(x => x.f === f);
        if (p && VIEWS.some(([w]) => w === v)) (g.views[v] = g.views[v] || []).push(p);
      });
      const hide = new Set(k.hide || []),
        mv = k.move || {},
        feat = k.feat || {};
      const regroup = src => {
        const out = {};
        VIEWS.forEach(([v]) =>
          ((src || {})[v] || []).forEach(p => {
            if (hide.has(p.f)) return;
            const w = mv[p.f] || v;
            (out[w] = out[w] || []).push(p);
          })
        );
        return out;
      };
      const all = [...allPhotos(g), ...VIEWS.flatMap(([v]) => (g.more || {})[v] || []), ...(d.course[n] || [])];
      g.views = regroup(g.views);
      g.more = regroup(g.more);
      // Featured photos lead their view, so quick picks (comparisons, first photo of a view) use them too.
      Object.entries(g.views).forEach(([v, L]) => {
        const F = feat[v] || [];
        g.views[v] = [...F.map(f => L.find(p => p.f === f)).filter(Boolean), ...L.filter(p => !F.includes(p.f))];
      });
      if (d.course[n]) d.course[n] = d.course[n].filter(p => !hide.has(p.f)).map(p => (mv[p.f] ? {...p, v: mv[p.f]} : p));
      if (Object.keys(feat).length) g.feat = feat;
      const cv = k.cover && !hide.has(k.cover) && all.find(p => p.f === k.cover);
      if (cv) g.coverP = cv;
      // Zoom levels per genus (curation lv: 2 | 3, admin switch). 2 levels: the Closer photos join Colony, the Closer
      // view disappears; his Closer picks stay in curation.json, so switching back to 3 restores them.
      if (k.lv === 3) delete g.levels;
      if (k.lv === 2 && g.levels !== 2) {
        g.levels = 2;
        ['views', 'more'].forEach(s => {
          const S = g[s] || {};
          if ((S.medium || []).length) S.wide = [...(S.wide || []), ...S.medium];
          delete S.medium;
        });
        if (d.course[n]) d.course[n] = d.course[n].map(p => (p.v === 'medium' ? {...p, v: 'wide'} : p));
      }
    });
  }
  // Photos per context (applySlots; docs/ARCHITECTURE.md "Photos per context"). Every photo kept is used, field and IMR
  // lecture photos alike. Per genus and view, one order whoever took the photo (rule P1: no source priority): by quality,
  // Poor last, then easyRank's ties (the licence where an order allows it, then a fixed hash of the file name, so
  // data.json's order, his own photos first, never decides). Sheet = 3 featured + the next ones in that order (6 in all);
  // games = one list, every photo kept (the featured first, then that order without the licence: the players' answers
  // rate them); Coral ID Key (needs variety) = featured + 5 more photos in that order, a different observation each
  // first. Pierre's picks (feat, hide, quality, use) always win; Claude's suggestions (picks.json feat) come next, then
  // quality. curation.json "use" {f: 'ref'|'game'} keeps a photo on the sheet only or in games only. Nothing is written
  // back: photos left out simply stay unused.
  const CAP = {feat: 3, sheet: 6, inat: 5};
  // A Coral Finder book crop's id (<genus>-cf-<page>-<tag>). The crops are out of the app and the repository;
  // curation.json still names some (rule A1: never rewritten), ids that match no photo.
  const cfCrop = f => /^[a-z]+-cf-\d/.test(f || '');
  // The automatic rating never calls an IMR lecture photo Poor (it misjudges slide images; rule P1: an IMR photo is
  // always evaluated); only Pierre's rating can (autoQ).
  // o.picks = picks.json (Claude's suggested featured photos), o.autoq = quality.json q (automatic rating).
  function applySlots(d, c, o = {}) {
    const AUTOQ = o.autoq || {},
      autoQ = f => {
        const a = AUTOQ[f] || 2;
        return a === 1 && /^imrl?-/.test(f) ? 2 : a;
      };
    const qualOf = (c, f) => ((c && c.quality) || {})[f] || autoQ(f);
    const use = (c && c.use) || {},
      sug = (o.picks || {}).feat || {};
    // k photos from L in order, a different observation each time when possible.
    const take = (L, k) => {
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
    const fill = (L, extra, k) =>
      L.length >= k
        ? L
        : [
            ...L,
            ...take(
              extra.filter(p => !L.includes(p)),
              k - L.length
            )
          ];
    Object.entries(d.gen).forEach(([n, g]) => {
      const course = (d.course[n] || []).map(p => ({...p, view: p.v === 'medium' && g.levels === 2 ? 'macro' : p.v}));
      g.sl = {};
      VIEWS.forEach(([v]) => {
        const field = (g.views[v] || []).filter(p => !p.multi),
          q = p => qualOf(c, p.f),
          // By quality (the higher first, Poor last), whoever took the photo (rule P1), then easyRank's ties: an open
          // licence or his own first (rightsRank), then the file name's hash, for the sheet, the featured photos and
          // the Coral ID Key. The game list keeps the quality order alone (byQ0, no licence), its featured lead
          // included, so the draw's ties (model.js photoSet's variety cut, which follows the list) never read a licence.
          // A coral photo has no judged ease nor reference tags: easyRank's first keys are equal for all.
          byQ0 = L => easyRank(L, p => -q(p), false),
          byQr = L => easyRank(L, p => -q(p), true);
        const all = [...field, ...course.filter(p => p.view === v && !p.multi)].filter(p => use[p.f] !== 'game');
        // Sheet order: by quality, Poor photos last, never a Poor photo while better ones exist.
        // Featured = always the first 3: his pinned photos, then the best remaining ones.
        // A pin or a suggestion naming no photo (a removed one: a Coral Finder book crop) is dropped.
        const slot = byQ => {
          const ranked = byQ(all);
          const find = f => all.find(p => p.f === f);
          const pin = ((g.feat || {})[v] || []).map(find).filter(Boolean),
            hint = ((sug[n] || {})[v] || []).map(find).filter(Boolean);
          const pool = [...hint, ...ranked].filter(p => !pin.includes(p)),
            k = CAP.feat - Math.min(pin.length, CAP.feat);
          const feat = [
            ...pin.slice(0, CAP.feat),
            ...fill(
              take(
                pool.filter(p => q(p) !== 1),
                k
              ),
              pool,
              k
            )
          ];
          return {ranked, feat};
        };
        const {ranked, feat} = slot(byQr),
          feat0 = slot(byQ0).feat;
        // Sheet: strictly the first 6 per view in the admin order, the 3 featured then the next 3 (games use them all).
        const more = ranked.filter(p => !feat.includes(p)).slice(0, CAP.sheet - feat.length);
        // Games: field photos and IMR lecture photos, never multi-coral photos.
        const gm = byQ0([...field, ...course.filter(p => p.view === v && !p.multi)].filter(p => use[p.f] !== 'ref'));
        // One list per view (docs/LEARNING.md "Hierarchical photo Elo"): the featured game photos first, then the
        // others by quality, Poor last.
        const lead = feat0.filter(p => gm.includes(p));
        g.sl[v] = {
          feat,
          more,
          game: [...lead, ...gm.filter(p => !lead.includes(p))],
          idkey: [
            ...feat,
            ...take(
              ranked.filter(p => !feat.includes(p)),
              CAP.inat
            )
          ]
        };
        // Featured photos lead their view, so every "first photo of the view" (Look-alikes, Compare, Lab, home) uses them;
        // the rest follow in the same order (byQr), never data.json's, which lists his own photos first (rule P1).
        if (g.views[v]) g.views[v] = [...feat.filter(p => g.views[v].includes(p)), ...byQr(g.views[v].filter(p => !feat.includes(p)))];
      });
    });
  }

  // Global player level (docs/LEARNING.md "Ability per genus (Elo) and the global level"; decision in
  // docs/decisions/2026-11-18-decisions-from-code-comments.md): playerStart gives the starting ability of a unit the
  // player has never answered: the global level (LEVEL, '~level', a pseudo-genus of the progress that syncs and merges
  // like one; without it, the mean ability of the units answered), shrunk towards p (the first-launch answer's level,
  // CHOICE below) with the weight START.N, times START.W, clamped to [START.LO, START.HI]. Taken once: the unit's first
  // answer saves its own ability (s.th).
  const LEVEL = '~level',
    START = {W: 0.8, N: 10, LO: -0.5, HI: 1.5};
  function playerStart(P, skip, p = 0) {
    P = P || {};
    const n = s => ((s && s.ok) || 0) + ((s && s.ko) || 0),
      G = P[LEVEL];
    let m = 0,
      t = 0;
    if (G && typeof G.th === 'number' && n(G)) {
      m = n(G);
      t = m * G.th;
    } else
      Object.keys(P).forEach(g => {
        const s = P[g] || {};
        if (g === skip || g === LEVEL || typeof s.th !== 'number' || !n(s)) return;
        m += n(s);
        t += n(s) * s.th;
      });
    p = typeof p === 'number' && isFinite(p) ? p : 0;
    if (!m && !p) return 0;
    const v = (START.W * (t + START.N * p)) / (m + START.N);
    return Math.round(Math.min(START.HI, Math.max(START.LO, v)) * 100) / 100;
  }

  // The first-launch question is the IMR membership question (docs/LEARNING.md "The first-launch question"): "Are you in
  // IMR's Research Assistant programme?", asked once per subject that has one (SUBJECTS start), stored in
  // reefid-sync-<subject>-start (startKey) as {c, t, at, via, h, ...}. Its two answers are kept as the record's existing
  // answers, so old records keep reading right: yes is 'imr' (model.js imrSaid reads it), no is 'new' (the default
  // player's start), both with the via MEMBER.via. A record made by the former level question (new, imr, know; the
  // fallback cards' fb, the silent ease, the inferred answer) keeps its fields: the variables of its answer (p, the level
  // playerStart shrinks towards, which the replay reads too: startPriorAt) and the history of its choices.
  const MEMBER = {via: 'member', yes: 'imr', no: 'new'};
  const CHOICE = {
    // [id, variables], in order from the lowest level to the highest; the words of a stored answer: SUBJECTS start.
    opts: [
      ['new', {p: 0}],
      ['imr', {p: 0.5}],
      ['know', {p: 1.25}]
    ]
  };
  const startOpt = c => CHOICE.opts.find(o => o[0] === c) || null;
  // The variables of a choice (none yet, or an unknown one: the default player's).
  const startVars = c => (startOpt(c) || CHOICE.opts[0])[1];

  // The global record made at the first answer of a record without one: it starts from the player's history (every
  // answer so far, the answer-weighted mean ability of the genera), so their earlier answers keep counting.
  function levelSeed(P) {
    let ok = 0,
      ko = 0,
      m = 0,
      t = 0;
    Object.keys(P || {}).forEach(g => {
      const s = P[g] || {},
        n = (s.ok || 0) + (s.ko || 0);
      if (g === LEVEL) return;
      ok += s.ok || 0;
      ko += s.ko || 0;
      if (typeof s.th === 'number' && n) {
        m += n;
        t += n * s.th;
      }
    });
    return {ok, ko, th: m ? Math.round((t / m) * 100) / 100 : 0};
  }

  // An existing account at sign-in (two players can pick the same first name and code, so sync.js bindSync asks "Is it
  // you?" before entering it): what its saved progress, as the sheet's sign-in reply carries it (data, updated), says
  // about it. n: answers (the LEVEL record's ok + ko; 0 for a record without LEVEL), genera: genera answered, at: the
  // last answer (LEVEL.at, else the latest genus s.at, else the sheet's last save, then saved is true). A missing or
  // broken field counts as nothing, never as an error.
  function accountOf(data, updated) {
    let R = {};
    try {
      R = JSON.parse((data && data['reefid-sync-coral-progress']) || '{}');
    } catch (e) {}
    if (!isObj(R)) R = {};
    const num = x => (typeof x === 'number' && isFinite(x) && x > 0 ? x : 0),
      L = isObj(R[LEVEL]) ? R[LEVEL] : {},
      gs = Object.keys(R).filter(g => g !== LEVEL && isObj(R[g]) && num(R[g].ok) + num(R[g].ko) > 0);
    let at = num(L.at) || Math.max(0, ...gs.map(g => num(R[g].at))),
      saved = false;
    if (!at) {
      at = num(typeof updated === 'number' ? updated : Date.parse(String(updated || '')));
      saved = !!at;
    }
    return {n: num(L.ok) + num(L.ko), genera: gs.length, at, saved};
  }

  // Common first (docs/LEARNING.md "Common first"): the opening weight of each genus not met yet (model.js weighted) is
  // multiplied by sqrt((1 + cm) / (1 + median cm of those genera)), cm = how common the genus is near Dauin on
  // iNaturalist (data.json, tools/commonness.py). No constant: the square root damps it, the median makes it relative to
  // the genera still to open. A genus without cm counts as the median (factor 1).
  function commonFactor(cms) {
    const v = (cms || []).filter(x => typeof x === 'number' && x >= 0).sort((a, b) => a - b),
      h = v.length >> 1,
      med = v.length ? (v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2) : 0;
    return (cms || []).map(x => (typeof x === 'number' && x >= 0 ? Math.sqrt((1 + x) / (1 + med)) : 1));
  }

  // Achievements (docs/spec/achievements.md "Achievements"): learning milestones only, never time or days played (rule
  // L8), plus the Contributions (kind 'contrib', at the end: reports sent). Each [id, title, description, tier (1
  // bronze, 2 silver, 3 gold), icon (its family), test] tests a snapshot the app builds (app.js achSnap): {total, met,
  // q: [genera at Open Water (>= 50%), Advanced (>= 80%), Divemaster (>= 85%, DOM.EX) or above; model.js MASTERY],
  // learned (Instructor), pct, streak (best run of right answers), duel, cor, hard, elo (0 until progress.js ELO_MIN),
  // group (an IMR lecture group fully learned), bonus (bonus genera met), basics (Coral basics done), fb (reports
  // counted, contribAdd), ult (whether the subject's ultimate exam is passed, null for a subject without one)}. An optional
  // eighth field, hint, hides an achievement until it is earned: its list shows "Hidden achievement" and the hint instead
  // of its title and description (progress.js viewAch).
  // achTop: one rule for every subject's 100% achievement (pct100, fpct100, sspct100; rule S1). A subject with an ultimate
  // exam (the snapshot's ult a boolean: its score tree in play, model.js ultTree) earns it exactly when the exam is passed
  // (the level record's um, model.js ultAnswer): that exam is the only way from 99% to 100% (Q395, Pierre, 2026-11-18:
  // «oui»; score.js ultPct). The pass itself is tested, not the %: an exam goes on whatever the % does meanwhile, so it can
  // pass with the % before the cap under 99, and the % shown is then under 100. A subject without one (ult null: the corals, a flat list of genera with no species; a tree subject whose tree is
  // not in play yet) earns it on its own terms, rest(s).
  const achTop = rest => s => (typeof s.ult === 'boolean' ? s.ult : !!rest(s));
  const achOf = ([id, title, desc, tier, icon, test, kind = 'learn', hint]) => ({
    id,
    title,
    desc,
    tier,
    icon,
    test,
    kind,
    ...(hint ? {hint} : {})
  });
  const ACH = [
    ['met10', 'Explorer', 'Met 10 genera', 1, '🧭', s => s.met >= 10],
    ['met20', 'Wide eyes', 'Met 20 genera', 1, '🧭', s => s.met >= 20],
    ['metall', 'Whole slate', 'Met every genus of the list', 2, '🧭', s => s.total && s.met >= s.total],
    ['q25a', 'Open Water: 5 genera', '5 genera at Open Water level or above (50%+)', 1, '🌱', s => s.q[0] >= 5],
    ['q25b', 'Open Water: 10 genera', '10 genera at Open Water level or above', 1, '🌱', s => s.q[0] >= 10],
    ['q25c', 'Open Water: 20 genera', '20 genera at Open Water level or above', 2, '🌱', s => s.q[0] >= 20],
    ['q50a', 'Advanced: 5 genera', '5 genera at Advanced level or above (80%+)', 1, '🌿', s => s.q[1] >= 5],
    ['q50b', 'Advanced: 10 genera', '10 genera at Advanced level or above', 2, '🌿', s => s.q[1] >= 10],
    ['q50c', 'Advanced: 20 genera', '20 genera at Advanced level or above', 2, '🌿', s => s.q[1] >= 20],
    ['q75a', 'Divemaster: 5 genera', '5 genera at Divemaster level or above (85%: their mastery exam is on)', 2, '🪸', s => s.q[2] >= 5],
    ['q75b', 'Divemaster: 10 genera', '10 genera at Divemaster level or above', 2, '🪸', s => s.q[2] >= 10],
    ['learn1', 'First Instructor', "You passed a genus's mastery exam: you could teach it", 2, '🎓', s => s.learned >= 1],
    ['learn5', 'Instructor: 5 genera', 'Mastery exam passed on 5 genera', 3, '🎓', s => s.learned >= 5],
    ['learn10', 'Instructor: 10 genera', 'Mastery exam passed on 10 genera', 3, '🎓', s => s.learned >= 10],
    ['learn20', 'Instructor: 20 genera', 'Mastery exam passed on 20 genera', 3, '🎓', s => s.learned >= 20],
    ['learnall', 'Coral master', 'You know every genus of the list for sure', 3, '👑', s => s.total && s.learned >= s.total],
    ['pct5', 'First steps', '5% progress', 1, '📈', s => s.pct >= 5],
    ['pct10', 'On the way', '10% progress', 1, '📈', s => s.pct >= 10],
    ['pct25', 'A quarter', '25% progress', 2, '📈', s => s.pct >= 25],
    ['pct50', 'Half the slate', '50% progress', 2, '📈', s => s.pct >= 50],
    ['pct75', 'Three quarters', '75% progress', 3, '📈', s => s.pct >= 75],
    ['pct100', 'Complete', '100% progress', 3, '📈', achTop(s => s.pct >= 100)],
    ['run10', 'On a roll', '10 right in a row in the Quiz: your eye is getting sharp', 1, '🔥', s => s.streak >= 10],
    ['run25', 'Unstoppable', '25 right in a row in the Quiz: a sharp eye', 2, '🔥', s => s.streak >= 25],
    ['duel', 'Look-alike slayer', 'You told two look-alikes apart', 1, '⚔️', s => s.duel],
    ['cor', 'Corallite reader', 'You named a genus from its corallites alone', 1, '🔬', s => s.cor],
    ['hard', 'Sharp eye', 'You named a photo most players miss, in the Quiz', 2, '🎯', s => s.hard],
    ['elo1100', 'Elo 1100', 'Reached an Elo of 1100', 1, '⭐', s => s.elo >= 1100],
    ['elo1200', 'Elo 1200', 'Reached an Elo of 1200', 2, '⭐', s => s.elo >= 1200],
    ['elo1300', 'Elo 1300', 'Reached an Elo of 1300', 3, '⭐', s => s.elo >= 1300],
    ['elo1400', 'Elo 1400', 'Reached an Elo of 1400', 3, '🌟', s => s.elo >= 1400],
    ['group', 'Group complete', `You know a whole ${ORG.lecture} group`, 3, '🧩', s => s.group],
    ['bonus', 'Off the list', `You met a bonus genus, off the ${ORG.list}`, 2, '🔓', s => s.bonus >= 1],
    // Coral basics done: every step of the module seen (proto/basics.js), a
    // learning milestone like the others (the words the ID tips use), reached in about 5 minutes by those who take it.
    ['basics', 'Coral basics', 'You know the words the ID tips use: polyp, corallite, septa, walls, growth forms', 1, '📖', s => s.basics],
    // Contributions: a family of its own, apart from the learning ones above, for the players who send reports and
    // feedback, to encourage it and show it is taken seriously. kind 'contrib': never in the learning
    // count (progress.js badge, viewAch), every tier pops up right after the report that earns it (progress.js achCheck).
    // s.fb = reports counted (contribAdd).
    ['fb1', 'First feedback', 'You sent your first report. Every report is read: thank you!', 1, '💬', s => s.fb >= 1, 'contrib'],
    ['fb5', 'Helping hand', '5 reports sent: you are making the app better', 2, '💬', s => s.fb >= 5, 'contrib'],
    ['fb10', 'Co-author', '10 reports sent: the app owes you a lot', 3, '💬', s => s.fb >= 10, 'contrib']
  ].map(achOf);
  // The fish achievements (docs/LEARNING.md "Fish achievements, around the global score"). Learning milestones only
  // (rule L8), tested on the fish snapshot (progress.js achSnap: the same fields over the fish slate; core = the IMR
  // course's families; circ = each circle's families, Advanced or above counted; sets.sci = scientific genera at Open
  // Water or above, setsAdv.sci at Advanced or above; pct = the global fish score, treeScore's %), in the shared record
  // under ids starting with f, so a fish achievement never counts in the corals' (SUBJECTS achs). Names short, fun and
  // diver-flavoured; descriptions plain and exact. fpct25 is retired: the recount (progress.js ACH_V, achMigrate)
  // removes it from every record. Timing simulated with the real fish game (tools/learnsim.js --subject fish --ach).
  const FISH_ACH = [
    // Fish basics done: every step of the module seen (proto/fishbasics.js; its feat SUBJECTS fish basics.feat, read by
    // progress.js achSnap), the twin of the corals' "Basics" (one 📖 bronze). A learning milestone like the others, earned
    // by finishing the module (a fixed number of screens), never after a number of answers or an amount of time; not in
    // ACH_LEARN (nothing takes it back).
    [
      'fbasics',
      'Fin to tail',
      'You know what to look at first on a reef fish: body shape, the groups, fins, tails and markings',
      1,
      '📖',
      s => s.basics
    ],
    ['fmet5', 'Meet the neighbours', 'Met 5 fish families', 1, '🧭', s => s.met >= 5],
    ['fmetcore', 'Roll call', `Met every family of the ${ORG.course}`, 2, '🧭', s => s.core.total && s.core.met >= s.core.total],
    ['fmetall', 'Full logbook', 'Met every fish family in the game', 2, '🧭', s => s.total && s.met >= s.total],
    ['fq50a', 'Certified', '5 families at Open Water level or above (50%+)', 1, '🌱', s => s.q[0] >= 5],
    ['fq50b', "School's in", '20 families at Open Water level or above', 2, '🌱', s => s.q[0] >= 20],
    ['fq80a', 'Night diver', '5 families at Advanced level or above (80%+)', 1, '🌿', s => s.q[1] >= 5],
    ['fq80b', 'Deep diver', '15 families at Advanced level or above', 2, '🌿', s => s.q[1] >= 15],
    ['fq95a', 'Dive guide', '5 families at Divemaster level or above (85%: their mastery exam is on)', 2, '🐠', s => s.q[2] >= 5],
    ['flearn1', 'First briefing', "You passed a family's mastery exam: you could teach it", 2, '🎓', s => s.learned >= 1],
    ['flearn10', 'Course director', 'Mastery exam passed on 10 families', 3, '🎓', s => s.learned >= 10],
    ['flearn30', 'Fish whisperer', 'Mastery exam passed on 30 families', 3, '🎓', s => s.learned >= 30],
    // The circles (the IMR course's families, those that open right after them, those beyond the course).
    [
      'fcoreadv',
      'House reef',
      `Every family of the ${ORG.course} at Advanced level or above (80%+)`,
      2,
      '🗺️',
      s => s.core.total && s.core.adv >= s.core.total
    ],
    [
      'fc2',
      'Supporting cast',
      `Every family that opens right after the ${ORG.course}’s at Advanced level or above`,
      2,
      '🗺️',
      s => !!(s.circ && s.circ[1] && s.circ[1].total && s.circ[1].adv >= s.circ[1].total)
    ],
    [
      'fc3adv',
      'Muck diver',
      `20 families beyond the ${ORG.course} at Advanced level or above`,
      3,
      '🗺️',
      s => !!(s.circ && s.circ[2] && s.circ[2].adv >= 20)
    ],
    [
      'flearncore',
      'Transect master',
      `You know every family of the ${ORG.course} for sure`,
      3,
      '👑',
      s => s.core.total && s.core.learned >= s.core.total
    ],
    // The global fish score (treeScore), every 10 points; 50% is the families' anchor.
    ['fpct10', 'Giant stride', '10% fish progress', 1, '📈', s => s.pct >= 10],
    ['fpct20', 'Bubble trail', '20% fish progress', 1, '📈', s => s.pct >= 20],
    ['fpct30', 'Reef crest', '30% fish progress', 2, '📈', s => s.pct >= 30],
    ['fpct40', 'Down the wall', '40% fish progress', 2, '📈', s => s.pct >= 40],
    ['fpct50', 'Family reunion', '50% fish progress: what knowing every family for sure is worth', 3, '📈', s => s.pct >= 50],
    ['fpct60', 'Blue water', '60% fish progress', 3, '📈', s => s.pct >= 60],
    // 70% needs the species by their scientific names (families, genera and common names top out lower; Q259-Q264, the
    // name Q299).
    ['fpct70', 'Twilight zone', '70% fish progress', 3, '📈', s => s.pct >= 70],
    // 100%, "Fish god" (Q395, «oui», REE-30; the name: docs/FISH_PATH.md, 2026-11-04, every name of every species): earned
    // exactly when the ultimate exam is passed (achTop), the only way from 99% to 100%. Hidden until then, with a
    // mysterious hint (Pierre, 2026-11-26 13:38 Manila, on the exam announced: «Il peut même être visualisé sous la forme
    // d'un succès caché mais avec un hover text un peu mystérieux ^^»). Not in ACH_LEARN: a pass is never taken back.
    [
      'fpct100',
      'Fish god',
      '100% fish progress: you passed the ultimate exam',
      3,
      '🔱',
      achTop(s => s.pct >= 100),
      'learn',
      'Past 99%, one last trial waits in the deep. Few divers have ever come back from it.'
    ],
    // The scientific genera (an opt-in set, SUBJECTS optin sci).
    [
      'fsci5',
      'Latin lessons',
      '5 scientific genera at Open Water level or above: you can name them as EventMeasure does',
      2,
      '🏷️',
      s => (s.sets.sci || 0) >= 5
    ],
    ['fgen20', 'Name dropper', '20 scientific genera at Advanced level or above (80%+)', 2, '🏷️', s => ((s.setsAdv || {}).sci || 0) >= 20],
    ['fgen60', 'Walking field guide', '60 scientific genera at Advanced level or above', 3, '🏷️', s => ((s.setsAdv || {}).sci || 0) >= 60],
    // The species named by a common name: a species named at Advanced, its common-name unit's bar at 80%.
    ['fsp1', 'First name terms', 'A species at Advanced level (80%+) by its common name', 1, '🐟', s => ((s.setsAdv || {}).sp || 0) >= 1],
    ['fsp10', 'Name tags', '10 species at Advanced level or above by their common names', 2, '🐟', s => ((s.setsAdv || {}).sp || 0) >= 10],
    [
      'fsp50',
      'Fish ID nerd',
      '50 species at Advanced level or above by their common names',
      3,
      '🐟',
      s => ((s.setsAdv || {}).sp || 0) >= 50
    ],
    // The species named by their scientific names (docs/reviews/2026-11-18-species-step2-plan.md §2.6): named once the
    // scientific name's bar reaches Advanced (Q262); the names Q299's.
    ['fspsci1', 'Binomial', 'A species at Advanced level (80%+) by its scientific name', 1, '🏷️', s => ((s.setsAdv || {}).ssp || 0) >= 1],
    [
      'fboth25',
      'Bilingual',
      '25 species at Advanced level or above by both their common and scientific names',
      2,
      '🐟',
      s => (s.both || 0) >= 25
    ],
    [
      'fdauin20',
      'Local legend',
      `Dauin's top 20 (the 20 species of the ${ORG.course}'s families most seen around Dauin) at Advanced level or above by their scientific names`,
      3,
      '🗺️',
      s => !!(s.top && s.top.total && s.top.adv >= s.top.total)
    ],
    // The twenty species most seen around Dauin across every circle (the species snapshot's usual, from huntDef), each at
    // Advanced level or above by its common name: the fish's other half of Dauin's top, beside the circle-1 one by
    // scientific names above (docs/decisions/2026-12-04-fish-hunts.md).
    [
      'fusual',
      'Usual suspects',
      "Dauin's 20 most seen species, whatever their circle, at Advanced level or above by their common names",
      3,
      '🗺️',
      s => !!(s.usual && s.usual.total && s.usual.adv >= s.usual.total)
    ]
  ].map(achOf);
  // The sea slug achievements, modelled on FISH_ACH over the sea slugs' own structure: genera met, genera at each level,
  // families with every genus at Advanced, the taxonomic groups (the nudibranchs first), the first circle, the sea slug %
  // every 10 points, the species by their scientific names.
  // Learning milestones only, never time (rule L8), tested on the sea slug snapshot (progress.js achSnap: met, q, learned
  // over its genera; circ, each circle's genera; fam, its families with every genus at Advanced or above; tax, each
  // taxonomic group of the tree's taxa, its genera met and at Advanced or above; pct, its headline %; setsAdv.ssp, its
  // species at Advanced or above by their scientific names; top, its stars; basics, Sea slug basics done), in the shared record
  // under ids starting with ss. SEA_NUDI: the nudibranchs' taxonomic groups (seaslug.json taxa groups 1 and 2,
  // Nudibranchia · Doridina and · Cladobranchia; tests/seaslugach.test.js checks it against the file).
  const SEA_NUDI = [1, 2],
    seaTax = (s, f) => ((s && s.tax) || []).filter(f),
    seaPct = (id, p, name, tier) => [id, name, p + '% sea slug progress', tier, '📈', s => s.pct >= p],
    seaSp = (id, k, name, desc, tier) => [id, name, desc, tier, '🏷️', s => ((s.setsAdv || {}).ssp || 0) >= k];
  const SEASLUG_ACH = [
    // Sea slug basics done: every step of the module seen (proto/seaslugbasics.js; its feat SUBJECTS seaslug basics.feat,
    // read by progress.js achSnap as the fish's and the corals' are), the twin of the fish's "Fin to tail" (fbasics) and the
    // corals' "Coral basics" (one 📖 bronze). Earned by finishing the module (four steps), never after a number of answers
    // or an amount of time (rule L8); not in ACH_LEARN (nothing takes it back).
    [
      'ssbasics',
      'Horns to gills',
      'You know what to look at first on a sea slug: rhinophores, gills and cerata, and the groups they tell apart',
      1,
      '📖',
      s => s.basics
    ],
    ['ssmet5', 'Slug spotter', 'Met 5 sea slug genera', 1, '🧭', s => s.met >= 5],
    ['ssmetall', 'Muck stick', 'Met every sea slug genus in the game', 2, '🧭', s => s.total && s.met >= s.total],
    ['ssq50', 'Rhinophore reader', '10 genera at Open Water level or above (50%+)', 1, '🌱', s => s.q[0] >= 10],
    ['ssq80', 'Macro lens', '10 genera at Advanced level or above (80%+)', 1, '🌿', s => s.q[1] >= 10],
    ['ssq95', 'Slug guide', '5 genera at Divemaster level or above (85%: their mastery exam is on)', 2, '🐌', s => s.q[2] >= 5],
    ['sslearn1', 'Slug whisperer', "You passed a genus's mastery exam: you could teach it", 2, '🎓', s => s.learned >= 1],
    ['ssfam5', 'Family portraits', '5 families with every genus at Advanced level or above (80%+)', 2, '🌳', s => (s.fam || 0) >= 5],
    [
      'ssc1adv',
      'Greatest hits',
      'Every genus the quiz opens first (the most seen in the Philippines) at Advanced level or above',
      2,
      '🗺️',
      s => !!(s.circ && s.circ[0] && s.circ[0].total && s.circ[0].adv >= s.circ[0].total)
    ],
    [
      'ssnudi',
      'Naked gills',
      'Every nudibranch genus (Doridina and Cladobranchia) at Advanced level or above',
      3,
      '🔬',
      s => {
        const L = seaTax(s, t => SEA_NUDI.includes(t.n));
        return L.length > 0 && L.every(t => t.total && t.adv >= t.total);
      }
    ],
    [
      'ssother',
      'Beyond nudibranchs',
      'A genus of each other group (Sacoglossa, Cephalaspidea, Aplysiida, Pleurobranchida) at Advanced level or above',
      2,
      '🔬',
      s => {
        const L = seaTax(s, t => !SEA_NUDI.includes(t.n) && t.total);
        return L.length > 0 && L.every(t => t.adv >= 1);
      }
    ],
    seaPct('sspct10', 10, 'Slow and steady', 1),
    seaPct('sspct20', 20, 'Slime trail', 1),
    seaPct('sspct30', 30, 'Colour chart', 2),
    seaPct('sspct40', 40, 'Torch light', 2),
    seaPct('sspct50', 50, 'Half the reef', 3),
    // Beyond 50%, every 10 points up to 100%, as the corals' (pct75, pct100) and the fish's (fpct60) climb: the sea slug
    // % is the mean of the genera's bars (their species are not in it), so 100% needs every genus learned (names and
    // tiers: docs/decisions/2026-11-18-seaslug-achievements-high.md).
    seaPct('sspct60', 60, 'Gill and frill', 3),
    seaPct('sspct70', 70, 'Muck magnet', 3),
    seaPct('sspct80', 80, 'Slug savant', 3),
    seaPct('sspct90', 90, 'Nudibranch nerd', 3),
    // 100%: every subject's 100% follows one rule (achTop). The sea slugs' app plays their score tree
    // (docs/decisions/2026-12-04-seaslug-score-switch.md), so their ultimate exam earns it, as the fish's earns fpct100,
    // hidden until then behind a hint, as fpct100 (the same words of Pierre's, for every subject that reaches species).
    // Without their tree in play (ult null), its own terms: 100% rounded with every genus learned (77 learned and one at
    // 95% make 100). In ACH_LEARN: one earned on those terms goes with a learned mark; a pass never goes (um stays).
    [
      'sspct100',
      'Every last slug',
      '100% sea slug progress: you passed the ultimate exam',
      3,
      '📈',
      achTop(s => s.pct >= 100 && s.total > 0 && s.learned >= s.total),
      'learn',
      'Past 99%, one last trial waits under the last ledge. Few slug hunters have ever come back from it.'
    ],
    // The species by their scientific names (a genus at Advanced brings its own), each named once its bar reaches
    // Advanced, as the fish's fspsci1 (decision: docs/decisions/2026-11-24-seaslug-species-achievements.md). Species bars
    // climb slowly, so the ladder has two more rungs, at 5 and 25 (decision: docs/decisions/2026-12-02-seaslug-species-ladder.md).
    seaSp('sssp1', 1, 'Down to species', 'A species at Advanced level (80%+) by its scientific name', 1),
    seaSp('sssp5', 5, 'Gill five', '5 species at Advanced level or above by their scientific names', 1),
    seaSp('sssp10', 10, 'Species sleuth', '10 species at Advanced level or above by their scientific names', 2),
    seaSp('sssp25', 25, 'Quarter slugger', '25 species at Advanced level or above by their scientific names', 2),
    seaSp('sssp50', 50, 'Fifty shades of slug', '50 species at Advanced level or above by their scientific names', 3),
    // The stars set (seaslug.json species star; UNITS top): every star at Advanced by its scientific name.
    [
      'ssstars',
      'Star struck',
      'Every star species (the sea slugs most read and written about online) at Advanced level or above by its scientific name',
      3,
      '✨',
      s => !!(s.top && s.top.total && s.top.adv >= s.top.total)
    ]
  ].map(achOf);
  // The hunts (kind 'hunt'; docs/spec/achievements.md "Hunts", docs/decisions/2026-12-04-fish-hunts.md): harder, specific
  // learning milestones kept apart from the subject's list and out of the badge's count. One rule for every tree subject,
  // reading what its data declares (rule S1): a hunt for each declared species look-alike pair, for the young that look
  // nothing like the adult, for the sexes and colour phases, and for the species least seen near Dauin. A subject that
  // declares none of a kind gets none of it, and no subject is named here.
  // huntDef(F, X) is the declared data as plain values, from a subject's file F (fish.json with the editor's edits) and its
  // units X (app.js treeGenera): pairs [{key, name, desc, circle, a, b}], with a and b {units: {cn, sci} (the species'
  // units by kind of name), files (the distinct photos of the stage that resembles)}; young [{units, files}] (a source says
  // the young look clearly different; their juvenile photos); phased [{units, ph: [files, files]}] (the two phases with the
  // most photos among the sexes and colour phases); rare [{units}] (the HUNT.RARE species seen by the fewest observers near
  // Dauin, of those seen there); usual [unit] (the HUNT.USUAL species by common name seen by the most). Null without data.
  const HUNT = {FILES: 3, YOUNG: 2, PHASE: 2, PAIRS: 5, BABY: [10, 30], PHASED: 10, USUAL: 20, RARE: 10};
  // The pairs a subject's file declares, each unordered pair once, from its file alone (ok(id) keeps the species that may
  // be hunted: the ones with a unit): the pairs of F.lookalikes, each with its words in hunt, then the species' own look
  // rows; [{key, name, desc, circle, a, b, st: {a, b}}], a side with no stage given counting every photo. The id of an
  // achievement is 20 lowercase letters and digits at most (the sheet counts only those, achs_): a pair's key is its own
  // id when it fits, else a hash of its two species. Without hunt words, a plain wording from the species' names.
  function huntPairs(F, ok = () => true) {
    const by = new Map(((F && F.species) || []).map(s => [s.id, s])),
      out = [],
      seen = new Set();
    const add = (a, b, key, st, hunt) => {
      const k = [a, b].sort().join('-');
      if (a === b || seen.has(k) || !by.has(a) || !by.has(b) || !ok(a) || !ok(b)) return;
      seen.add(k);
      const nm = id => {
        const s = by.get(id);
        return (((s.cn || [])[0] || [])[0] || s.common || s.name) + '';
      };
      out.push({
        key: /^[a-z0-9]{1,12}$/.test(key) ? key : hash53(k).slice(0, 10),
        name: (hunt && hunt.name) || `${nm(a)} or ${nm(b)}`,
        desc: (hunt && hunt.desc) || `You tell the ${nm(a)} from the ${nm(b)}`,
        circle: Math.max(by.get(a).circle || 1, by.get(b).circle || 1),
        a,
        b,
        st: {a: st.a, b: st.b}
      });
    };
    ((F && F.lookalikes) || []).forEach(r => add(r.a, r.b, String(r.id || '').toLowerCase(), r.st || {}, r.hunt));
    ((F && F.species) || []).forEach(s =>
      (s.look || []).forEach(row => {
        const o = Array.isArray(row) ? row[0] : row;
        if (typeof o === 'string') add(s.id, o, '', {}, null);
      })
    );
    return out;
  }
  // huntSteps is huntDef as a generator that yields every few species, so the app builds it in small idle slices (app.js
  // huntSoon) instead of one long task; huntDef runs it to its end.
  function huntDef(F, X) {
    const g = huntSteps(F, X);
    let r = g.next();
    while (!r.done) r = g.next();
    return r.value;
  }
  function* huntSteps(F, X) {
    if (!F || !X || !X.gen) return null;
    const by = new Map((F.species || []).map(s => [s.id, s])),
      units = {},
      fams = {};
    [
      ['cn', X.spl],
      ['sci', X.ssl]
    ].forEach(([k, L]) =>
      (L || []).forEach(u => {
        const g = X.gen[u];
        if (g && g.sp) (units[g.sp] = units[g.sp] || {})[k] = u;
      })
    );
    // The photos of a species by file, with their phase: its units' views and its family's (the family's others are the
    // species' own photos taken as the family's), and the player's reserve (heldOf), which the views leave out.
    const lists = g =>
      g
        ? [
            ...Object.values(g.views || {})
              .filter(Array.isArray)
              .flat(),
            ...heldOf(g)
          ]
        : [];
    const famPics = fid =>
      fams[fid] ||
      (fams[fid] = (() => {
        const out = {};
        lists(X.gen[fid]).forEach(p => p && p.f && p.sp && (out[p.sp] = out[p.sp] || new Map()).set(p.f, phaseOf(p)));
        return out;
      })());
    // A species' photos are its family's own (the fish); a species whose family unit holds none (the sea slugs' units start at
    // the genus) takes them from its units' views. Read once each.
    const kept = new Map();
    const photos = id => {
      if (kept.has(id)) return kept.get(id);
      const base = (by.get(id) || {}).family && famPics(by.get(id).family)[id],
        out = new Map(base || []);
      if (!out.size)
        Object.values(units[id] || {}).forEach(u => lists(X.gen[u]).forEach(p => p && p.f && p.sp === id && out.set(p.f, phaseOf(p))));
      kept.set(id, out);
      return out;
    };
    const files = (id, stage) => [...photos(id)].filter(([, ph]) => stage !== 'juvenile' || ph === 'juvenile').map(([f]) => f);
    const named = id => !!units[id] && by.has(id);
    // The pairs: a species' declared look-alikes (fish.json lookalikes, each with its words in hunt, and the species' own
    // look rows), each unordered pair once; a side with no stage given counts every photo.
    const pairs = huntPairs(F, named).map(p => ({
      key: p.key,
      name: p.name,
      desc: p.desc,
      circle: p.circle,
      a: {units: units[p.a], files: files(p.a, p.st.a)},
      b: {units: units[p.b], files: files(p.b, p.st.b)}
    }));
    const young = [],
      phased = [];
    let n = 0;
    for (const s of F.species || []) {
      if (!named(s.id)) continue;
      if (++n % 8 === 0) yield;
      if (s.jd && s.jd.d === true) {
        const f = files(s.id, 'juvenile');
        if (f.length >= HUNT.YOUNG) young.push({units: units[s.id], files: f});
      }
      const ph = {};
      [...photos(s.id)].forEach(([f, p]) => p && p !== 'juvenile' && (ph[p] = ph[p] || []).push(f));
      const top = Object.values(ph)
        .sort((x, y) => y.length - x.length)
        .slice(0, 2);
      if (top.length === 2 && top.every(L => L.length >= HUNT.PHASE)) phased.push({units: units[s.id], ph: top});
    }
    // the observers near Dauin and the commonness index of each species with a unit and the rank, read once each
    const ranked = (F.species || [])
      .filter(s => named(s.id) && typeof (s.present || {}).dauinU === 'number')
      .map(s => ({id: s.id, n: s.present.dauinU, c: s.cmi || 0}));
    const rare = ranked
      .filter(x => x.n >= 1)
      .sort((x, y) => x.n - y.n || x.c - y.c)
      .slice(0, HUNT.RARE)
      .map(x => ({units: units[x.id]}));
    const usual = ranked
      .filter(x => units[x.id].cn)
      .sort((x, y) => y.n - x.n || y.c - x.c)
      .slice(0, HUNT.USUAL)
      .map(x => units[x.id].cn);
    return {pairs, young, phased, rare, usual};
  }
  // The snapshot's hunt part, from the definition D, the player's progress P ({unit: record}) and the levels lv (unit ->
  // lvStep): which pairs are hunted, whether one was hunted after a mix-up, and the counts the other hunts read. A species is
  // named at Advanced (level 3) by either of its names. A photo counts as right once in any unit's record (a family, a genus
  // or a species question: the photo is the same). A pair is hunted when both species are named, HUNT.FILES photos of the
  // stage that resembles are right on each side, and the player's own record shows no mix-up still standing: on each kind of
  // name, the pair offered together and mixed up so that confScore reaches CONF.TRAP, on the prior of a declared look-alike
  // (CONF.LOOK, never the pooled score, which moves with other players' answers), and at least one kind clean, which takes
  // 5 offers together. Everything reads the player's record, so a recount gives what play gave.
  function huntSnap(D, P, lv) {
    if (!D) return null;
    const right = new Set();
    Object.values(P || {}).forEach(
      s => s && typeof s.ps === 'object' && s.ps && Object.keys(s.ps).forEach(f => Array.isArray(s.ps[f]) && s.ps[f][1] > 0 && right.add(f))
    );
    const adv = x => Object.values(x.units).some(u => lv(u) >= 3),
      got = L => L.filter(f => right.has(f)).length,
      confs = p => ['cn', 'sci'].filter(k => p.a.units[k] && p.b.units[k]).map(k => pairConf(P || {}, p.a.units[k], p.b.units[k]));
    const hunted = p => {
      if (!adv(p.a) || !adv(p.b) || got(p.a.files) < HUNT.FILES || got(p.b.files) < HUNT.FILES) return false;
      const C = confs(p),
        bad = c => confScore(c, CONF.LOOK) >= CONF.TRAP - 1e-9; // 4 offers give exactly CONF.TRAP: the pair is not yet cleared
      return C.some(c => !bad(c)) && !C.some(c => c[1] > 0 && bad(c));
    };
    const pairs = {};
    let n = 0,
      fool = false;
    D.pairs.forEach(p => {
      if (!(pairs[p.key] = hunted(p))) return;
      n++;
      if (confs(p).some(c => c[1] > 0)) fool = true;
    });
    return {
      pairs,
      n,
      fool,
      young: D.young.filter(x => adv(x) && got(x.files) >= HUNT.YOUNG).length,
      phased: D.phased.filter(x => adv(x) && x.ph.every(L => got(L) >= HUNT.PHASE)).length,
      rare: {total: D.rare.length, adv: D.rare.filter(adv).length}
    };
  }
  // The hunts of a subject as achievements, ids from its prefix pre (the ids of its other achievements start with it),
  // from its definition D: each pair's hunt, then the hunts that read a count (each only for a subject whose data gives
  // enough for it: HUNT.PAIRS pairs for the two over pairs, the species the young and phase hunts count, HUNT.RARE rare
  // species). Tier 2 where every species of the pair is in the first circle, else 3.
  function huntBuild(D, pre) {
    if (!D) return [];
    const out = [];
    const mk = (id, title, desc, tier, icon, test) => out.push({id: pre + id, title, desc, tier, icon, test, kind: 'hunt'});
    D.pairs.forEach(p => mk('h' + p.key, p.name, p.desc, p.circle > 1 ? 3 : 2, '🎯', s => !!(s.hunt && s.hunt.pairs[p.key])));
    if (D.pairs.length >= HUNT.PAIRS) {
      mk(
        'hunt' + HUNT.PAIRS,
        'Look-alike hunter',
        `${HUNT.PAIRS} look-alike pairs hunted: both species at Advanced level, ${HUNT.FILES} photos of each right, never mixed up`,
        3,
        '🎯',
        s => !!(s.hunt && s.hunt.n >= HUNT.PAIRS)
      );
      mk('hfool', 'Fool me once', 'You hunted a pair you had mixed up before', 2, '🎯', s => !!(s.hunt && s.hunt.fool));
    }
    [
      ['hjuv' + HUNT.BABY[0], 'Baby faces', HUNT.BABY[0], 2],
      ['hjuv' + HUNT.BABY[1], 'Growing pains', HUNT.BABY[1], 3]
    ].forEach(
      ([id, title, k, tier]) =>
        D.young.length >= k &&
        mk(
          id,
          title,
          `${k} species at Advanced level or above whose young look nothing like the adult, with ${HUNT.YOUNG} photos of their young right`,
          tier,
          '🐣',
          s => !!(s.hunt && s.hunt.young >= k)
        )
    );
    if (D.phased.length >= HUNT.PHASED)
      mk(
        'hph' + HUNT.PHASED,
        'Two-tone',
        `${HUNT.PHASED} species at Advanced level or above, with ${HUNT.PHASE} photos right of each of their two main colour phases (the sexes, for most)`,
        2,
        '🎭',
        s => !!(s.hunt && s.hunt.phased >= HUNT.PHASED)
      );
    if (D.rare.length >= HUNT.RARE)
      mk(
        'hrare',
        'Rare finds',
        `The ${HUNT.RARE} species seen by the fewest observers near Dauin, among those seen there, each at Advanced level or above by a common or a scientific name`,
        3,
        '🔭',
        s => !!(s.hunt && s.hunt.rare.total && s.hunt.rare.adv >= s.hunt.rare.total)
      );
    return out;
  }
  // A subject's hunts by its id, kept as built from D (huntFor) so the pop-ups and the admin find them by id (achFind).
  const HUNT_REG = {};
  function huntFor(id, D, pre) {
    const r = HUNT_REG[id];
    if (r && r.D === D && r.pre === pre) return r.list;
    const list = huntBuild(D, pre);
    if (D) HUNT_REG[id] = {D, pre, list};
    else delete HUNT_REG[id];
    return list;
  }
  // The start of a subject's achievement ids (the fish's f, the sea slugs' ss): what its list's ids share.
  const achPre = S => {
    const L = S.achs().map(a => a.id);
    return L.reduce((p, id) => {
      let i = 0;
      while (i < p.length && p[i] === id[i]) i++;
      return p.slice(0, i);
    }, L[0] || '');
  };
  // The names of a subject's hunts from its file alone, with no units or photos, for a place that only names an achievement
  // by its id (the admin's Journey): the pairs it declares and the hunts that read a count, as if the subject had enough
  // species for them (an id nobody holds is never asked for). Registered apart, so the app's own hunts (huntFor) win.
  const HUNT_NAMES = {};
  function huntNames(id, F, pre) {
    HUNT_NAMES[id] = huntBuild(
      {
        pairs: huntPairs(F),
        young: new Array(HUNT.BABY[1]),
        phased: new Array(HUNT.PHASED),
        rare: new Array(HUNT.RARE)
      },
      pre
    );
  }
  // The Contributions (kind 'contrib') are one family for every subject, listed with the corals' (ACH) and shown on every
  // subject's page; achFind: an achievement of any list by its id (the corals', then each subject's own: SUBJECTS achs, then
  // the hunts built so far, then those named from a file alone).
  const ACH_CONTRIB = ACH.filter(a => a.kind === 'contrib');
  const achFind = id =>
    [
      ACH,
      ...SUBJECTS.filter(S => S.ach && S.achs() !== ACH).map(S => S.achs()),
      ...Object.values(HUNT_REG).map(r => r.list),
      ...Object.values(HUNT_NAMES)
    ].reduce((x, L) => x || L.find(a => a.id === id) || null, null);
  // Reports that count for the Contributions: every report sent (game, enlarged photo, genus
  // sheet, Send feedback), signed in or not; one per photo: a report on photos already in a counted report does not count
  // again (several reports on one photo count once); an "Other" report counts only with a note. A counted report goes into
  // the achievements record's _fb (synced like the rest; mergeAch joins two devices' lists): its photos joined by a space,
  // or r:<id> for a report on no photo. CONTRIB_MAX entries are kept, more than the top tier needs.
  const CONTRIB_MAX = 50;
  const contribPhotos = r =>
    String((r && r.ph) || '')
      .split(/\s+/)
      .filter(Boolean);
  function contribKey(r, have) {
    if (!r || !r.id || (r.why === 'other' && !String(r.note || '').trim())) return '';
    const ph = contribPhotos(r);
    if (!ph.length) return 'r:' + r.id;
    const done = new Set((have || []).flatMap(k => (k.startsWith('r:') ? [] : k.split(' '))));
    return ph.some(f => done.has(f)) ? '' : ph.join(' ');
  }
  // Two devices' lists of counted reports (mergeAch): b's entries join a's by the same rule, so one photo reported on
  // each device before they synced counts once; the last CONTRIB_MAX.
  function contribJoin(a, b) {
    const out = Array.isArray(a) ? [...a] : [];
    (Array.isArray(b) ? b : []).forEach(k => {
      if (typeof k !== 'string' || !k || out.includes(k)) return;
      if (k.startsWith('r:') || contribKey({id: 'x', ph: k}, out)) out.push(k);
    });
    return out.slice(-CONTRIB_MAX);
  }
  // Counts report r into the record A (changes A._fb); true when it counted.
  function contribAdd(A, r) {
    const have = Array.isArray(A && A._fb) ? A._fb : [],
      k = contribKey(r, have);
    if (!A || !k || have.includes(k)) return false;
    A._fb = [...have, k].slice(-CONTRIB_MAX);
    return true;
  }
  // The achievements a snapshot meets that `have` ({id: time}) does not hold yet, in list order.
  const newAch = (snap, have, list = ACH) => list.filter(a => !(have || {})[a.id] && a.test(snap)).map(a => a.id);
  // The full recount from the current progress (progress.js achMigrate, achPending): into B, every achievement of list
  // that the snapshot meets, dated by the
  // earliest of B's own (a copy already recounted, merged in) and old's (the record before the recount), else t. What the
  // snapshot does not meet is left out (an achievement of an older record never comes back through a merge: mergeAch
  // takes no achievement from a record of another version). Changes B; returns the ids it holds from list.
  function achRecount(B, old, list, snap, t) {
    const ok = x => typeof x === 'number' && x > 0;
    return (list || [])
      .filter(a => a.test(snap))
      .map(a => {
        const d = [B[a.id], old && old[a.id]].filter(ok);
        B[a.id] = d.length ? Math.min(...d) : t;
        return a.id;
      });
  }
  // Achievements taken back: only those that rest on genera learned, and only when a recalculation
  // takes a learned mark away (model.js mxRecalc, progress.js achRecheck); anywhere else achievements are only added.
  // achRevoke removes from A ({id: time}) those of ACH_LEARN that the snapshot no longer meets, and dates in A._gone
  // {id: time} every one of them the snapshot does not meet, held here or not: the tombstone keeps a copy earned before
  // (the sheet's, another device's not merged yet) from coming back through a merge (mergeAch); earned again later, the
  // achievement carries a newer time and stays. Returns the ids removed.
  const ACH_LEARN = [
    'learn1',
    'learn5',
    'learn10',
    'learn20',
    'learnall',
    'group',
    'flearn1',
    'flearn10',
    'flearn30',
    'flearncore',
    'sslearn1',
    'sspct100'
  ];
  // list: the achievements the snapshot is about (a subject's own: SUBJECTS achs), the corals' by default.
  function achRevoke(A, snap, t, list = ACH) {
    if (!A || typeof A !== 'object') return [];
    const off = list.filter(a => ACH_LEARN.includes(a.id) && !a.test(snap)).map(a => a.id),
      out = off.filter(id => A[id]);
    if (off.length) A._gone = {...(A._gone || {})};
    off.forEach(id => {
      delete A[id];
      A._gone[id] = Math.max(t, A._gone[id] || 0);
    });
    return out;
  }
  // "Your feedback helped" (docs/spec/achievements.md "Your feedback helped"): the player who sent a report is thanked
  // once it is handled. The achievements record keeps the ids of the reports the player sent (_rep) and those already
  // thanked (_thx), the last LIST_MAX of each, synced and joined across devices (mergeAch); ids only: nothing the admin
  // wrote reaches the player. repsAdd adds ids (true when A changed); helpedDue returns the ids to thank now ([] within
  // HELPED_GAP of _thxAt, the last thanks); helpedMark marks them thanked at `now`.
  const REP_ID = /^[a-z0-9]{1,20}$/,
    LIST_MAX = {_fb: CONTRIB_MAX, _rep: 100, _thx: 200};
  function repsAdd(A, ids) {
    const have = Array.isArray(A && A._rep) ? A._rep : [],
      add = [...new Set((ids || []).map(String))].filter(x => REP_ID.test(x) && !have.includes(x));
    if (!A || !add.length) return false;
    A._rep = [...have, ...add].slice(-LIST_MAX._rep);
    return true;
  }
  // Reports handled in a PR: reports-handled.json {"<report id>": {pr, at}}, edited in PRs by the
  // integrator (agents never write curation.json), counts as Pierre's Done (curation.json seen 'rep:<id>'): handledSeen
  // returns the 'rep:<id>' keys of both, the one map helpedDue and the admin read.
  function handledSeen(seen, file) {
    const out = {};
    Object.keys(seen && typeof seen === 'object' ? seen : {}).forEach(k => k.startsWith('rep:') && seen[k] && (out[k] = 1));
    Object.keys(file && typeof file === 'object' && !Array.isArray(file) ? file : {}).forEach(
      id => REP_ID.test(id) && (out['rep:' + id] = 1)
    );
    return out;
  }
  const HELPED_GAP = 7 * 864e5;
  function helpedDue(A, seen, now) {
    if (!A || !seen || typeof seen !== 'object') return [];
    if (typeof A._thxAt === 'number' && now - A._thxAt < HELPED_GAP) return [];
    const thx = Array.isArray(A._thx) ? A._thx : [];
    return (Array.isArray(A._rep) ? A._rep : []).filter(id => seen['rep:' + id] && !thx.includes(id));
  }
  function helpedMark(A, ids, now) {
    if (!A || !(ids || []).length) return;
    const thx = Array.isArray(A._thx) ? A._thx : [];
    A._thx = [...thx, ...ids.filter(id => !thx.includes(id))].slice(-LIST_MAX._thx);
    A._thxAt = Math.max(now, typeof A._thxAt === 'number' ? A._thxAt : 0);
  }
  // Version of the achievement record (progress.js achMigrate): a record older than the last full recount brings its
  // feats (best run, corallites, hard photo) but not its achievements, counted on older rules (mergeAch), so a device not
  // updated yet never brings back one the recount took away. Raising it recounts every subject, silently (docs/FISH_PATH.md
  // for the fish achievements on the global score). Here, beside mergeAch, so every merge of two records reads one value
  // (merge.js SAVED_MERGE: two devices, a sign-in, two accounts).
  const ACH_V = 3;
  // Two achievement records of one player (merge.js SAVED_MERGE ach: another device's, the sheet's, this device's before
  // signing in, the other account's in an admin merge): every achievement with its earliest date, the best run kept; the
  // current run (_run) stays A's. A record of another version than v (ACH_V: counted on older rules) brings its feats
  // (keys starting with _) but not its achievements. Removals (_gone) join, the latest per id; an achievement dated at or before its removal, on either side,
  // is dropped (taken back, it must be earned again). Changes and returns A.
  function mergeAch(A, ra, v) {
    A = A && typeof A === 'object' ? A : {};
    if (!ra || typeof ra !== 'object') return A;
    const old = ra._v !== v,
      gone = {...(A._gone || {})};
    Object.entries(ra._gone || {}).forEach(([k, t]) => typeof t === 'number' && !(gone[k] >= t) && (gone[k] = t));
    const off = (k, t) => typeof gone[k] === 'number' && !(t > gone[k]);
    Object.keys(ra).forEach(k => {
      if (k === '_run' || k === '_v' || k === '_gone' || (old && k[0] !== '_') || off(k, ra[k])) return;
      // A list: the Contributions' _fb by their rule (contribJoin), any other (the reports sent _rep and thanked _thx)
      // both devices' entries, each once, the last LIST_MAX.
      if (k === '_fb') return (A[k] = contribJoin(A[k], ra[k]));
      if (Array.isArray(ra[k]))
        return (A[k] = [...new Set([...(Array.isArray(A[k]) ? A[k] : []), ...ra[k]])].slice(-(LIST_MAX[k] || CONTRIB_MAX)));
      A[k] = k === '_best' || k === '_thxAt' ? Math.max(A[k] || 0, ra[k] || 0) : A[k] && !off(k, A[k]) ? Math.min(A[k], ra[k]) : ra[k];
    });
    Object.keys(gone).forEach(k => off(k, A[k]) && delete A[k]);
    if (Object.keys(gone).length) A._gone = gone;
    return A;
  }

  // The former moving average (docs/LEARNING.md "Progress (moving average) and mastery", The former moving average):
  // s.pg, an exponential moving average of the answers on a unit, each weighed by what it proves (w, 0 to 1): a right
  // answer s.pg += PROG.A × w × (1 − s.pg), a miss s.pg −= PROG.A × w × s.pg. PROG.M is the mastery exam's entry, shown
  // as 95%. OLD: the weight of a right answer when a record without s.pg (BKT's) is recomputed from its last 10 results
  // (s.h); a unit learned on such a record loses its mark (memRecalc).
  const PROG = {A: 0.15, M: 0.8, LOOK: 0.5, OLD: 0.67};
  // A learned genus keeps its mark while its progress stays at PROG.M × (1 − PROG.A) or above after a miss (one miss from
  // PROG.M or above, not two): the game's rule (model.js mxKept, applied in quiz.js answer after each miss) and the
  // replay's (replayProgress lm, replayedOf).
  const mxKeeps = pg => pg >= PROG.M * (1 - PROG.A) - 1e-6;
  const pgStep = (g, good, w) => Math.round((g + PROG.A * w * ((good ? 1 : 0) - g)) * 1e4) / 1e4;
  // The fallback for a device that never reaches the sheet: once it does, the sheet's full replay of its log replaces
  // such a record (replayProgress, sync.js replayAdopt).
  function pgOf(s) {
    if (!s) return 0;
    if (typeof s.pg === 'number') return s.pg;
    const g = [...String(s.h || '')].reduce((x, c) => x + PROG.A * (c === '1' ? PROG.OLD : 1) * ((c === '1' ? 1 : 0) - x), 0);
    return s.mx ? Math.max(g, PROG.M) : g;
  }
  // The bar of a genus, 0 to 1: the dynamic bar (barOf: the domain score corrected by the genus's false alarms, at most
  // 95%; a record not rebuilt yet, its former moving average s.pg filling 95% on its way to PROG.M), then each
  // mastery-exam question passed fills a fifth of what is left to 100% (1% a question from 95%), the passed exam makes
  // it 100%. P, n: the player's progress and the genus's name, for the false-alarm correction (faOf); without them, none.
  function scoreOf(s, P, n) {
    if (!s) return 0;
    if (s.mx) return 1;
    const b = barOf(s, P, n);
    // At most 4 of the 5 exam steps before the exam is passed: an exam can have 5 right answers still waiting for its
    // typed ones, and only a passed exam (s.mx) makes 100%.
    return b + (examOpen(s, P, n) && s.ex ? ((1 - b) * Math.min(4, s.ex.k || 0)) / 5 : 0);
  }
  // Progress % of a saved progress P over a list of genera, as the app shows it (genScore / progPct). The sync sheet
  // computes the leaderboard % with a copy (Code.gs pctOf_): keep the two in step
  // (tests/sync.test.js compares them; tests/draw.smoke.js compares this with the app's progPct).
  function pctOf(P, list) {
    return list && list.length ? Math.round((100 * list.reduce((t, n) => t + scoreOf((P || {})[n], P, n), 0)) / list.length) : 0;
  }
  // Weights by commonness (the fish global score's): each item weighs 1/√ of its
  // rank by its count, the largest count first (rank 1 weighs 1, rank 4 weighs 0.5, rank 100 weighs 0.1). Tied counts
  // share the mean of the ranks they span (fractional ranking), so the order of the list never matters, and the items
  // nobody counted (0) share the last ranks' mean: they weigh the least, never nothing. counts: numbers (anything else
  // counts 0). Returns the weights in the list's order.
  function rankWeights(counts) {
    const c = (counts || []).map(x => (typeof x === 'number' && isFinite(x) && x > 0 ? x : 0)),
      ord = c.map((x, i) => i).sort((i, j) => c[j] - c[i]),
      w = new Array(c.length);
    for (let a = 0; a < ord.length;) {
      let b = a;
      while (b + 1 < ord.length && c[ord[b + 1]] === c[ord[a]]) b++;
      const r = (a + 1 + b + 1) / 2; // the mean of ranks a+1 .. b+1
      for (let k = a; k <= b; k++) w[ord[k]] = 1 / Math.sqrt(r);
      a = b + 1;
    }
    return w;
  }
  // The tree of a subject's global score (treeScore, SUBJECTS score; docs/LEARNING.md "Fish: the global score, built"):
  // on the trunk, the units the game plays from the start, at the subject's unit rank (treeGen X.unit: the families of
  // the fish, the genera of the sea slugs), each weighted by the sum of its species' weights (rankWeights over the
  // distinct observers of each species: present.area over the tree's own area when it names one, F.area, as the
  // commonness cm reads it; else present.dauinU, near Dauin); on the branches every species of those units with its
  // units, its genus when the game has it as a unit (treeGenSets), the species with no unit of their own packed by genus
  // and circle, the circle the trunk unit's. A trunk unit's species are those it plays when it lists them (a genus unit,
  // treeGenUnits: its species in a circle), else its record's in F. on: the species level on: each species with a
  // common-name unit (treeSpUnits) has an entry of its own, [weight, genus, '', [its unit], circle]; off, every species
  // is packed. sci: the scientific species level on: each species with a scientific unit has an entry of its own, that
  // unit in the scientific place, its common-name unit as above (none: null, its credit its scientific value alone), so
  // a player with none of them answered scores what the tree without them gives. The fish's tree is the one it was
  // before the trunk read the unit rank (tests/treescore.test.js).
  function treeScoreTree(X, F, on, sci) {
    const own = sci ? new Set(treeSpUnits(F, X, 'sci').map(u => u.s.id)) : null,
      sp = new Map((F.species || []).map(s => [s.id, s])),
      rec = new Map(((X.unit === 'genus' ? F.genera : F.families) || []).map(r => [r.id, r])),
      trunk = [...X.c1, ...X.c2, ...X.c3].filter(id => rec.has(id)),
      spOf = id => (X.gen[id] && Array.isArray(X.gen[id].species) ? X.gen[id].species : rec.get(id).species) || [],
      L = trunk.flatMap(id =>
        spOf(id)
          .filter(x => sp.has(x))
          .map(x => [sp.get(x), id])
      ),
      w = rankWeights(L.map(([s]) => (s.present || {})[F.area ? 'area' : 'dauinU'] || 0)),
      fw = {},
      pack = new Map(),
      r4 = x => Math.round(x * 1e4) / 1e4,
      circ = id => X.gen[id].circle || 1,
      sub = idSubjectOf(F); // the species units are spelt as the file's own ids are
    L.forEach(([s, id], i) => {
      fw[id] = (fw[id] || 0) + w[i];
      const g = s.genus && X.gen[s.genus] ? s.genus : '',
        cn = on && (s.cn || []).length ? spUnitId('cn', s.id, sub) : '';
      // The scientific level on: a species with its scientific unit has its own entry, keyed by it.
      if (own && own.has(s.id)) {
        const u = spUnitId('sci', s.id, sub);
        return pack.set(u, [w[i], g, u, cn ? [cn] : on || !s.common ? null : [], circ(id)]);
      }
      // The species level on: a species with a listed name has its own entry, its unit as its common names; one with none
      // has none, null, and is packed.
      if (cn) return pack.set(cn, [w[i], g, '', [cn], circ(id)]);
      const named = on ? false : !!s.common, // no common name at all: null (treeScore), never packed with the others
        key = g + '|' + circ(id) + '|' + named,
        e = pack.get(key) || [0, g, '', named ? [] : null, circ(id)];
      e[0] += w[i];
      pack.set(key, e);
    });
    return {f: trunk.map(id => [id, r4(fw[id] || 0), circ(id)]), s: [...pack.values()].map(e => [r4(e[0]), ...e.slice(1)])};
  }
  // A subject's global score and its components, from one computation (docs/LEARNING.md "Fish: the global score,
  // built"; docs/spec/fish-game.md "The fish global score"); every unit keeps its own bar (scoreOf), this only adds
  // them up. T, the subject's tree (app.js UNITS tree, treeScoreTree): f [[family unit, weight, circle]]; s [[weight,
  // genus unit, species unit, [common-name units], circle]] ('' and [] for units that do not exist yet; null common
  // names: a species with none, which counts its scientific value alone). K, the subject's constants (SUBJECTS score:
  // entries, a, b, half, pow). Returns {pct (the % shown, 0-100, rounded), raw, entries (the families), genera (each
  // weighted by its species), common (C over the species), scientific (the species' own, no genus credit), S (the genus
  // credit included), credit, each a weighted mean from 0 to 1; by: the same per circle; units: every unit of the tree
  // with its own bar; pre: the % before the ultimate exam's cap (ultPct), which pct is}. A rule that reads a score reads
  // one of these (app.js treeGate: by[1].entries). bar(k), optional: unit k's bar in P as scoreOf gives it, read from where
  // the caller keeps it (the app: model.js genScore, a view of the state version that its other readers share). A unit
  // with no record in P is 0 with no call: most of a tree's units are not met, and an answer recomputes the score.
  function treeScore(P, T, K, bar) {
    const F = (T && T.f) || [],
      S = (T && T.s) || [],
      k = K || {},
      a = k.a,
      b = k.b,
      half = k.half,
      we = k.entries,
      units = {},
      recOf = k => (P || {})[k],
      m = k => (k ? (k in units ? units[k] : (units[k] = !recOf(k) ? 0 : bar ? bar(k) : scoreOf(recOf(k), P, k))) : 0),
      acc = () => ({fw: 0, f: 0, sw: 0, cw: 0, c: 0, sc: 0, S: 0, cr: 0, gw: 0, g: 0}),
      all = acc(),
      by = {},
      at = c => (by[c] = by[c] || acc()),
      genW = {};
    F.forEach(([u, w, c]) => {
      const x = m(u) * w;
      [all, at(c || 1)].forEach(o => ((o.fw += w), (o.f += x)));
    });
    S.forEach(([w, g, sp, names, c]) => {
      // names null: a species with no common name at all: out of the Common names component, and its credit is its
      // scientific value alone (S), so it still reaches 1 once its scientific name is mastered (100% stays reachable).
      // []: its common names have no unit (0).
      const none = names === null,
        N = Array.isArray(names) ? names : [],
        C = N.length ? N.reduce((t, n) => t + m(n), 0) / N.length : 0,
        own = m(sp),
        G = m(g),
        Sv = Math.max(own, half * G),
        cr = none ? Sv : a * C + b * Sv + (1 - a - b) * C * Sv;
      [all, at(c || 1)].forEach(
        o => ((o.sw += w), none || ((o.cw += w), (o.c += w * C)), (o.sc += w * own), (o.S += w * Sv), (o.cr += w * cr))
      );
      if (g) (genW[g] = genW[g] || {w: 0, c: c || 1, m: G}).w += w;
    });
    Object.values(genW).forEach(o => [all, at(o.c)].forEach(x => ((x.gw += o.w), (x.g += o.w * o.m))));
    const out = o => {
      const d = (x, y) => (y > 0 ? x / y : 0),
        r = {
          entries: d(o.f, o.fw),
          genera: d(o.g, o.gw),
          common: d(o.c, o.cw),
          scientific: d(o.sc, o.sw),
          S: d(o.S, o.sw),
          credit: d(o.cr, o.sw)
        };
      r.raw = we * r.entries + (1 - we) * r.credit;
      r.pct = Math.round(100 * Math.pow(Math.max(0, Math.min(1, r.raw)), k.pow));
      return r;
    };
    const R = out(all);
    R.by = Object.fromEntries(Object.entries(by).map(([c, o]) => [c, out(o)]));
    R.units = units; // every unit of the tree with its own bar (scoreOf), the per-unit level of each part
    // The tree's credit is its species', so its subject reaches species: its % waits for the ultimate exam (ultPct).
    R.pre = R.pct;
    R.pct = ultPct(R.pre, P);
    return R;
  }
  // The ultimate exam's cap (docs/decisions/2026-12-03-ultimate-exam-core.md): a subject whose global score reaches species
  // shows at most ULT.cap until its ultimate exam is passed (the level record's um, the time it was passed); once passed,
  // 100 while the rounded score stays at ULT.cap or more, the score itself below that. pct: the % before the cap; P: the
  // player's progress in that subject. The app, the sheet's board and the achievements read it through treeScore.
  const ULT = {cap: 99};
  const ultPct = (pct, P) => (((P || {})[LEVEL] || {}).um ? (pct >= ULT.cap ? 100 : pct) : Math.min(pct, ULT.cap));

  // The domain-score bar (docs/LEARNING.md "The domain-score bar", which gives the model, its sources and each DOM
  // constant): a unit's bar is the share of all its possible photos the player would name right, one photo alone with
  // no choices, as far as their own answers on that unit have shown: the posterior expected IRT domain score on a grid
  // of abilities, from a population prior, each own answer's likelihood as the game scored it, and a drift DOM.Q before
  // each. Stored at each own answer: s.dp, the log posterior on the grid (relative to its top, 2 decimals, clipped at
  // -DOM.CLIP), and s.ds, the bar (domBar: a ramp from 0 below the KNEE); never moved by the photo statistics. A record
  // with no s.dp keeps its moving average s.pg (pgOf, PROG; rule D4).
  const DOM = {LO: -4, STEP: 0.5, N: 21, M0: -2, SD0: 1.5, TAU: 0.5, SINGLE: 0.5, Q: 0.1, EX: 0.85, KEEP: 0.8, CLIP: 30, KNEE: 2};
  const domTh = i => DOM.LO + i * DOM.STEP;
  const DOM_PRIOR = Array.from({length: DOM.N}, (_, i) => -0.5 * ((domTh(i) - DOM.M0) / DOM.SD0) ** 2);
  const domNorm = lp => {
    const m = Math.max(...lp);
    return lp.map(x => Math.max(-DOM.CLIP, Math.round((x - m) * 100) / 100));
  };
  // The record's log posterior on the grid: its own (s.dp), else the prior (a genus never answered under these rules).
  const domLp = s => (s && Array.isArray(s.dp) && s.dp.length === DOM.N ? s.dp : DOM_PRIOR);
  // The chance of a right answer at ability th: g + (1 - g) R sig(S (th - d)), g the guess rate 1/k (0 typed: k
  // infinite), R the recall after a break, S the shared slope (1, the Elo's, unless the sheet estimates it).
  const domP = (th, d, k, R = 1, S = 1) => {
    const g = isFinite(k) && k > 1 ? 1 / k : 0;
    return g + (1 - g) * R * sigm(S * (th - d));
  };
  // The posterior after one own answer: the drift first (a three-point kernel of variance DOM.Q², on the probabilities;
  // none before the first answer), then the answer's likelihood. lp: the log posterior before. Returns the new one.
  // z: the answer's weight in the likelihood (a tempered one: partOf, a smaller fault counts as part of a miss), 1 a whole
  // answer.
  function domUpdate(lp, ok, d, k, R = 1, S = 1, drift = true, z = 1) {
    let x = lp.slice();
    if (drift) {
      const a = Math.min(1 / 3, (DOM.Q * DOM.Q) / (2 * DOM.STEP * DOM.STEP)),
        p = x.map(v => Math.exp(v));
      x = p.map((v, i) => Math.log(Math.max(1e-300, (1 - 2 * a) * v + a * (i ? p[i - 1] : v) + a * (i < DOM.N - 1 ? p[i + 1] : v))));
    }
    x = x.map((v, i) => {
      const q = Math.min(1 - 1e-9, Math.max(1e-9, domP(domTh(i), d, k, R, S)));
      return v + z * Math.log(ok ? q : 1 - q);
    });
    return domNorm(x);
  }
  // The domain score of a log posterior: the expected share of the genus's photos named right alone and typed,
  // E over θ of E over d ~ N(mu', TAU²) of sig(S (θ - d)), the inner one in closed form (sig(x / sqrt(1 + pi v / 8)),
  // the probit approximation of the logistic-normal integral). mu' = mu (the genus offset gd) + SINGLE + ot (the typed
  // format's offset: 0 unless the sheet serves it).
  function domScore(lp, mu = 0, S = 1, ot = 0) {
    const c = Math.sqrt(1 + (Math.PI / 8) * S * S * DOM.TAU * DOM.TAU),
      m = (Number(mu) || 0) + DOM.SINGLE + (Number(ot) || 0);
    let w = 0,
      t = 0;
    lp.forEach((v, i) => {
      const p = Math.exp(v);
      w += p;
      t += p * sigm((S * (domTh(i) - m)) / c);
    });
    return w > 0 ? t / w : 0;
  }
  // The bar's value, 0 to 1: the domain score itself from the knee up; below, a straight ramp from 0 at the prior's own
  // (D0), so a genus never answered shows 0 and a miss from there leaves it at 0. The knee is twice D0, or halfway from
  // D0 to 1 for a very easy genus (D0 over 1/3, where 2 D0 would be above 1 and the exam out of reach), so the bar always
  // reaches every value up to 1. An increasing map: the bar moves the posterior's way.
  function domBar(lp, mu = 0, S = 1, ot = 0) {
    const d0 = domScore(DOM_PRIOR, mu, S, ot),
      x = domScore(lp, mu, S, ot),
      knee = Math.min(DOM.KNEE * d0, (1 + d0) / 2);
    return Math.max(0, Math.min(1, x >= knee ? x : (knee * (x - d0)) / (knee - d0)));
  }
  // One own answer on the genus record s (scoreAnswer: the genus shown; the genus wrongly given, rule L2, as a
  // miss on its photo). d: the question's difficulty for the player, k the plausible choices, R the recall, f {mu: the
  // genus offset, o: this format's offset, t: the typed format's, S: the slope, z: the answer's weight, partOf}. The
  // stored bar moves the answer's way only (a right answer never lowers it, a miss never raises it): the drift alone can
  // move the posterior's expectation a little either way, and the bar shows evidence, not the passing of answers.
  function domStep(s, ok, d, k, R = 1, f = {}) {
    const S = typeof f.S === 'number' && f.S > 0 ? f.S : 1,
      had = Array.isArray(s.dp) && s.dp.length === DOM.N;
    s.dp = domUpdate(domLp(s), ok, d + (Number(f.o) || 0), k, R, S, had, typeof f.z === 'number' && f.z > 0 ? f.z : 1);
    const b = Math.round(domBar(s.dp, f.mu, S, f.t) * 1e4) / 1e4,
      o = typeof s.ds === 'number' ? s.ds : 0;
    s.ds = ok ? Math.max(o, b) : Math.min(o, b);
    delete s.pg; // the former moving average: this record is under the domain-score rules now
  }
  // Whether a record is under the domain-score rules (s.dp), and the three readings every consumer goes through:
  // barOf (the dynamic bar, 0 to 0.95), examOpen (the mastery exam may start), keepsMark (a learned genus stays learned).
  const domOn = s => !!s && Array.isArray(s.dp) && typeof s.ds === 'number';
  // A record of a subject the sheet does not replay on the device, kept under the former moving average s.pg, rebuilt
  // under the domain-score rules (model.js domRecalcAll), silently, from what every copy of the record holds: ok, ko
  // and the order of its last 10 (h), each answer on a photo of the unit's average difficulty d among k choices
  // (docs/LEARNING.md "Progress (moving average) and mastery", The former moving average). Approximate, deterministic,
  // the same on every device; a false alarm's 0 in h is no miss (h keeps at most ko of its zeros, the latest). Returns
  // the record's new dp and ds (domStep from the prior), the record itself unchanged.
  function domFromCounts(s, d, k = 4, mu = 0) {
    const ok = Math.max(0, s.ok || 0),
      ko = Math.max(0, s.ko || 0),
      h0 = String(s.h || '').replace(/[^01]/g, ''),
      z0 = [...h0].filter(c => c === '0').length;
    let drop = Math.max(0, z0 - ko);
    const h = [...h0]
        .filter(c => c === '1' || (drop > 0 ? (drop--, false) : true))
        .join('')
        .slice(-(ok + ko)),
      hr = [...h].filter(c => c === '1').length,
      r0 = Math.max(0, ok - hr),
      m0 = Math.max(0, ko - (h.length - hr)),
      seq = [];
    for (let i = 0, r = 0; i < r0 + m0; i++) {
      // Bresenham: the i-th earlier answer is right when the rights so far fall behind their share.
      const right = r0 > 0 && (m0 === 0 || (r + 1) * (r0 + m0) <= (i + 1) * r0 + r0 / 2);
      seq.push(right);
      if (right) r++;
    }
    [...h].forEach(c => seq.push(c === '1'));
    const x = {};
    seq.forEach(ok1 => domStep(x, ok1, d, k, 1, {mu}));
    return {dp: x.dp, ds: x.ds};
  }
  // The false-alarm correction (docs/LEARNING.md "The domain-score bar", the unit given in a mix-up): naming n for
  // another unit's photo is a false alarm, a response bias, not a failure on n's own photos, so it never enters n's
  // posterior; faOf(P, n) gives n's false-alarm rate, the times n was given for another unit's photo over the questions
  // where n was a possible answer (offered among the choices, or any typed question on another unit of its rank), 0
  // without P or without such a question, and barOf takes Pr = H - FA. Rule L2's count of the unit given (recent
  // results, run) and the ability are untouched. A Find the X names no unit for another unit's photo (scoreAnswer fx):
  // its offers and mix-ups, counted in off and conf for the pair, are counted again in fo and fc and taken out here, so
  // its photo tapped never counts against its unit and its tiles are no chance to name them (REE-26 point 11 a).
  // rankKey: a unit's rank as its id says it (a fish family f:, a scientific genus g:; a coral genus, or an id without a
  // prefix: ''). The key is kept in the player's record (the level's tyk), so an id of the id scheme (seaslug:genus:Chromis)
  // says its rank's key as the id before the scheme did (g): the record and its replay are the same in either spelling.
  const rankKey = n => {
    if (idParts(n)) {
      const k = levelOf(n);
      return k ? LEVELS[k].pre.slice(0, -1) : '';
    }
    return (/^([a-z]+):/.exec(String(n || '')) || [])[1] || '';
  };
  // The typed questions on other units of n's rank, where the chances to give n start (above).
  const faTyped = (P, n) => Math.max(0, (((P[LEVEL] || {}).tyk || {})[rankKey(n)] || 0) - ((P[n] || {}).ty || 0));
  // Count map m's own count for n (fo, fc), 0 without.
  const faOwn = (m, n) => (m && typeof m === 'object' && Object.prototype.hasOwnProperty.call(m, n) ? m[n] : 0);
  // The scan: every other record of P read for n.
  function faScan(P, n) {
    let fa = 0,
      op = faTyped(P, n);
    for (const t in P) {
      if (t === n || t === LEVEL || !P[t]) continue;
      fa += (P[t].conf || {})[n] || 0;
      op += (P[t].off || {})[n] || 0;
      // a Find the X's share, its own keys only, taken off (none: the sums as they were, to the last bit)
      const fc = faOwn(P[t].fc, n),
        fo = faOwn(P[t].fo, n);
      if (fc) fa -= fc;
      if (fo) op -= fo;
    }
    return op > 0 ? Math.min(1, fa / op) : 0;
  }
  // The false-alarm counters (speed only, every value the scan's to the last bit; docs/LEARNING.md "Long runs: the
  // false-alarm counters"): for each P, every unit's false alarms (the other records' conf for it) and offers (their off), the
  // scan's two sums, kept beside P in memory, never on it (nothing more is saved, sent or merged). Made in one pass over
  // the records at P's first read (faTable), then kept by the scorer, which adds 1 to a count where it adds 1 to a
  // record's conf or off (faAdd): a read is O(1) whatever the history, an answer O(k). The typed chances are read at each
  // read, as faTyped counts them, with the unit's rank kept in its entry (no call a read). A Find the X's counts (fo,
  // fc) are none of them: the scorer adds them to off and conf and to fo and fc together, with no faAdd (scoreAnswer
  // fx), and the table takes fo and fc off. Counts add up exactly as
  // integers only: a P whose conf or off is not a
  // plain object of safe integers, a unit id that is not a string or that Object.prototype holds, or typed chances that
  // are not an integer, are scanned. Whoever writes the records' conf or off in place other than through scoreAnswer
  // (sync.js refilling P with a replay or a merge) drops them (faDrop): rebuilt at the next read. A P replaced by another
  // object has none until its first read. FA_CHECK.on (the tests, every smoke): every read is checked against the scan,
  // and a difference throws.
  const FA_CHECK = {on: false},
    FAK = new WeakMap(), // P -> Map(unit -> [false alarms, offers, its rankKey]), or false: scanned
    faDrop = P => void (P && typeof P === 'object' && FAK.delete(P)),
    // Unit k's entry in K, made empty with its rank.
    faEntry = (K, k) => K.get(k) || K.set(k, [0, 0, rankKey(k)]).get(k),
    faPlain = c => {
      if (typeof c !== 'object' || Array.isArray(c)) return false;
      const p = Object.getPrototypeOf(c);
      return p === null || Object.getPrototypeOf(p) === null; // a plain object, of this realm or of a vm's
    },
    // A count the counters add up exactly: none (the scan's || 0) or a safe integer.
    faInt = v => !v || Number.isSafeInteger(v);
  // The pass over the records, in the scan's own order: false when a count cannot be added up exactly.
  function faTable(P) {
    const u = new Map(),
      // Record t's conf or off (c) added to every other unit's false alarms (i 0) or offers (i 1); its Find the X counts
      // fc and fo (sg -1) taken off them, as the scan does.
      add = (c, t, i, sg = 1) => {
        if (!c) return true;
        if (!faPlain(c)) return false;
        for (const k of Object.keys(c)) {
          const v = c[k];
          if (!faInt(v)) return false;
          if (k === t || !v) continue;
          const x = faEntry(u, k);
          if (!Number.isSafeInteger((x[i] += sg * v))) return false;
        }
        return true;
      };
    for (const t in P)
      if (t !== LEVEL && P[t] && !(add(P[t].conf, t, 0) && add(P[t].off, t, 1) && add(P[t].fc, t, 0, -1) && add(P[t].fo, t, 1, -1)))
        return false;
    return u;
  }
  // The scorer about to add 1 to record t's conf (i 0) or off (i 1) for x, c that map as it is (or none yet): 1 more
  // to x's count, none for t's own key or the level's record, as the scan skips them. A write the counters cannot follow
  // exactly (an id Object.prototype holds, a map that is not plain, a count that is not a safe integer) drops them.
  function faAdd(P, t, c, x, i) {
    const K = FAK.get(P);
    if (!K) return; // none yet, or scanned
    const k = String(x),
      r = String(t);
    if (k === r || r === LEVEL) return;
    const v = c ? c[k] : undefined;
    if (k in Object.prototype || (c && !faPlain(c)) || !faInt(v) || !Number.isSafeInteger((v || 0) + 1)) return void FAK.delete(P);
    if (!Number.isSafeInteger(++faEntry(K, k)[i])) FAK.delete(P);
  }
  function faOf(P, n) {
    if (!P || !n) return 0;
    if (typeof P !== 'object' || typeof n !== 'string' || n in Object.prototype) return faScan(P, n);
    let K = FAK.get(P);
    if (K === undefined) FAK.set(P, (K = faTable(P)));
    if (!K) return faScan(P, n);
    // n's entry, made at its first read when no other record names nor offers it (its typed chances only, as the scan
    // counts them); its offers plus faTyped's expression on the rank kept in it, so a read makes no call.
    const x = K.get(n) || K.set(n, [0, 0, rankKey(n)]).get(n),
      op = Math.max(0, (((P[LEVEL] || {}).tyk || {})[x[2]] || 0) - ((P[n] || {}).ty || 0)) + x[1];
    if (!Number.isSafeInteger(op)) return faScan(P, n);
    const v = op > 0 ? Math.min(1, x[0] / op) : 0;
    if (FA_CHECK.on && !Object.is(v, faScan(P, n)))
      throw new Error(`faOf: the counters give ${v} for ${n}, the scan ${faScan(P, n)} (a record of P written in place with no faDrop?)`);
    return v;
  }
  // The domain score as the bar uses it: s.ds less the genus's false-alarm rate (faOf), at least 0.
  const domVal = (s, P, n) => Math.max(0, s.ds - faOf(P, n));
  const barOf = (s, P, n) => (!s ? 0 : domOn(s) ? Math.min(0.95, domVal(s, P, n)) : 0.95 * Math.min(1, pgOf(s) / PROG.M));
  const examOpen = (s, P, n) => !!s && (domOn(s) ? domVal(s, P, n) >= DOM.EX - 1e-9 : pgOf(s) >= PROG.M);
  const keepsMark = (s, P, n) => !!s && (domOn(s) ? domVal(s, P, n) >= DOM.KEEP - 1e-9 : mxKeeps(pgOf(s)));
  // Pair coverage, the mastery exam's other entry condition (docs/LEARNING.md "The domain-score bar"; the PALM /
  // Larkwire practice): a genus takes its exam only once it has been compared with each of its look-alikes, asked with
  // it among the choices (either way: s.off, as the game counts the offers) or mixed up with it (s.conf). looks: the
  // look-alikes in play (model.js examLooks: the declared ones the player can be asked). Returns the look-alikes not
  // compared yet ([] when the condition holds).
  const looksLeft = (P, n, looks) => {
    const s = (P || {})[n] || {},
      seen = (x, y) => ((P[x] || {}).off || {})[y] > 0 || ((P[x] || {}).conf || {})[y] > 0;
    return (looks || []).filter(x => x !== n && !((s.off || {})[x] > 0 || (s.conf || {})[x] > 0 || seen(x, n)));
  };
  // The learned-mark protection (docs/reviews/2026-11-06-engine-coherence-review.md F8, F9): a mark passed under the
  // former model, Bayesian Knowledge Tracing, is dropped (memRecalc, replayedOf); such a record has
  // neither the moving average s.pg nor the domain-score bar s.ds. Explicit, so a record of the domain-score rules,
  // which carries no s.pg, keeps its mark: "learned after BKT" is a record with either.
  const afterBkt = s => !!s && (typeof s.pg === 'number' || typeof s.ds === 'number');

  // The genera the games play, defined once for the app, the admin and tools/fetch_local.py (tools/genera.py reads the
  // two lists below from this file; docs/spec/quiz.md "Bonus genera", docs/LEARNING.md "Millepora and the bonus
  // genera"): BENTHIC, Millepora, a slate genus (app.js isBenthic); BONUS, the opt-in genera off the slate.
  // slateOf(d) = the slate as the games teach it and the IMR slate score counts it (app.js slateGenera);
  // gameOf(d) = every genus a game can ask (slate + BONUS), the admin's game genera and the one scale the global
  // progress counts for every coral player, opted in or not (app.js UNITS scale; rule L6); the rest of
  // data.json "x" are Key-only. d = data.json as served ({gen, x: {gen}}), or the admin's copy, whose DATA.gen also holds the "x" genera:
  // a genus of d.x.gen is never a slate genus by its key in d.gen.
  const BENTHIC = ['Millepora'],
    BONUS = ['Isopora', 'Leptoseris', 'Heliopora', 'Sandalolitha', 'Pleuractis'];
  const xGen = d => (d && d.x && d.x.gen) || {};
  // The two lists above name genera as the file's genus names are written (bare: the tools and the admin read data.json so).
  // A d in the scheme's spelling (the app's and the sheet's, REE-256 step 6c: coral:genus:Millepora) is asked by the same names
  // spelt as its own keys are (idUp), the first key telling which spelling d holds.
  const nameIn = d => {
    const k = Object.keys((d && d.gen) || {})[0],
      p = k ? idParts(k) : null;
    return p ? n => idUp(n, p.subject) : n => n;
  };
  // A list of those names as the flat subject's units are spelt now (unitIn: coral:genus:Millepora once the subject is switched):
  // what the app, which holds the units, tests a unit against.
  const flatUnits = L => (S => L.map(n => unitIn(S, n)))(SUBJECTS.find(x => x.flat));
  function slateOf(d) {
    const X = xGen(d),
      up = nameIn(d);
    return [...Object.keys((d && d.gen) || {}).filter(n => !X[n]), ...BENTHIC.map(up).filter(n => X[n])];
  }
  function gameOf(d) {
    const X = xGen(d),
      up = nameIn(d);
    return [...slateOf(d), ...BONUS.map(up).filter(n => X[n])];
  }
  // The course file laid on data.json (REE-294 (b), step S1): the lecture's photo records come from their own file
  // (COURSE_FILE: {course, cmp}) wherever data.json lacks them, so every reader reads the same data whether data.json still
  // carries its copy or not (step S2 stops writing it). One reader for all: the app, the admin, the sheet's photo pool
  // (POOLS slots) and the tools.
  // - courseLacks(d): data.json d has no course map, or none of its look-alike comparison records is the lecture's (imr: true).
  // - withCourse(d, lay): d itself when it lacks nothing or lay is no course file; else a new object with the part it lacks
  //   laid where data.json has always had it, as tools/instance.py course_compose lays it: course after traits, the
  //   lecture's cmp records before the sources' own (cmp after cand when d has none). The file's genus names are spelt as
  //   d's keys are (nameIn: the bare names of the files, or the scheme's in the sheet, which reads data.json through
  //   idsOfFile): the course map's keys and the cmp records' genera (g).
  // - courseLoad(d, get): a page's read, the course file fetched only when d lacks it: get(file), a promise of the file
  //   parsed; a promise of withCourse(d, file), or of d as it is when the file cannot be read (an edition without the layer
  //   has no lecture photo: docs/decisions/2026-11-25-course-layer.md).
  const isLectureRec = r => !!r && r.imr === true;
  const courseLacks = d =>
    !!d && typeof d === 'object' && (d.course === undefined || !(Array.isArray(d.cmp) ? d.cmp : []).some(isLectureRec));
  // (o's symbol keys kept, as a copy by spread keeps them: the app's file version, app.js FILEV)
  const putAfter = (o, k, v, after) => {
    if (k in o) return {...o, [k]: v};
    const out = {};
    Object.keys(o).forEach(x => {
      out[x] = o[x];
      if (x === after) out[k] = v;
    });
    if (!(k in out)) out[k] = v;
    Object.getOwnPropertySymbols(o).forEach(s => (out[s] = o[s]));
    return out;
  };
  function withCourse(d, lay) {
    if (!courseLacks(d) || !lay || typeof lay !== 'object') return d;
    const up = nameIn(d),
      L = JSON.parse(JSON.stringify(lay)),
      own = Array.isArray(d.cmp) ? d.cmp : [];
    let out = d;
    if (d.course === undefined && L.course && typeof L.course === 'object')
      out = putAfter(out, 'course', Object.fromEntries(Object.entries(L.course).map(([g, P]) => [up(g), P])), 'traits');
    const lec = (Array.isArray(L.cmp) ? L.cmp : []).filter(isLectureRec);
    if (!own.some(isLectureRec) && lec.length)
      out = putAfter(out, 'cmp', [...lec.map(r => (Array.isArray(r.g) ? {...r, g: r.g.map(up)} : r)), ...own], 'cand');
    return out;
  }
  const courseLoad = (d, get) =>
    courseLacks(d)
      ? Promise.resolve()
          .then(() => get(COURSE_FILE))
          .then(
            L => withCourse(d, L),
            () => d
          )
      : Promise.resolve(d);
  // The game photos of a subject's units, for the sheet's photo exposure per player (docs/LEARNING.md "Photo exposure";
  // docs/reviews/2026-11-06-photo-exposure-study.md), as its games can draw them: SUBJECTS pool names the site's files a
  // subject reads and its builder here, which gets them parsed, in that order. slots: data.json, with the course file laid
  // on where it lacks the lecture's records (withCourse), with Pierre's curation and the photos per context applied (as
  // app.js build), the game list of every game genus (gameOf) in each view;
  // entries: the photos of each entry played (treePhotos, treeGen views.wide). Only which photos are in play matters
  // here, not their order (no picks, no automatic quality). Not applied: the Colony slot's "form not visible" rule
  // (model.js photoSet: a handful of photos, most kept by the one-form exception, which needs app.js imrFormsOf).
  const POOLS = {
    slots: ([raw0, cur, lay]) => {
      const raw = withCourse(raw0, lay),
        d = JSON.parse(JSON.stringify(raw)),
        out = {};
      applyCuration(d, cur);
      applySlots(d, cur);
      if (d.x) {
        const x = {gen: d.x.gen, course: {}, cand: d.cand};
        applyCuration(x, cur);
        applySlots(x, cur);
      }
      gameOf(raw).forEach(n => {
        const g = d.gen[n] || xGen(d)[n];
        // The games' Research Grade rule for the genera off data.json gen (app.js gamePhotoOk: Millepora, the bonus
        // genera).
        if (g) out[n] = VIEWS.flatMap(([v]) => ((g.sl || {})[v] || {}).game || []).filter(p => !g.x || p.own || !p.gid);
      });
      return out;
    },
    // entries: a tree subject's files by what each is (SUBJECTS pool as: f, ph, gm, cur), its part of the curation
    // (treeCur), its units at its unit rank (unitRankOf: the sea slugs' genera, the fish's families); a subject whose
    // units are below its families (treeGen unit) keeps those units only, its families being structure.
    entries: (L, S) => {
      const as = (S && S.pool && S.pool.as) || [],
        x = k => (as.includes(k) ? L[as.indexOf(k)] : null),
        ph = x('ph') || {},
        F = treeGen(
          x('f') || {},
          treePhotos(ph.photos, (treeGameRead(x('gm')) || {}).photos, treeCur(S, x('cur'))),
          ph.sheet,
          unitRankOf(S)
        );
      return Object.fromEntries(
        Object.values(F.gen)
          .filter(g => !g.wink && (!F.unit || g.rank === F.unit))
          .map(g => [g.id, g.views.wide])
      );
    }
  };
  // unitPool(S, files): {unit: [[photo file, …] for each colony]}, subject S's game photos grouped by colony (one
  // observation, o; a photo without one stands alone), its units under the ids its answer log holds (renamedId, with the
  // photo's species: a fish entry logs as its family); null when S names no pool or one of its files is missing.
  function unitPool(S, files) {
    const P = S && S.pool,
      make = P && POOLS[P.of];
    if (!make || !Array.isArray(files) || files.length < P.files.length || files.some(x => !x)) return null;
    const by = {};
    Object.entries(make(files, S) || {}).forEach(([n, L]) =>
      (L || []).forEach(p => {
        if (!p || !p.f) return;
        const O = (by[renamedId(S, n, p.t)] = by[renamedId(S, n, p.t)] || {}),
          c = (O[String(p.o || p.f)] = O[String(p.o || p.f)] || []);
        if (!c.includes(p.f)) c.push(p.f);
      })
    );
    return Object.fromEntries(Object.entries(by).map(([u, O]) => [u, Object.values(O)]));
  }
  // exposureOf(rows, pool): each player's photo exposure in one subject, from that subject's answer-log rows ([player,
  // time ms, unit shown, answered, right, mode, photos], any order)
  // and its unitPool: {player: [seen, of, hit, asked, units]}.
  // - Seen % = seen / of: the distinct game photos the player has been shown, out of the game photos of the units they
  //   have met (a question on it; units: how many, those with no game photo left out).
  // - Spread % = hit / asked, in time order: of the questions on a unit asked while it still had game colonies the player
  //   had never been shown, the share that showed one (a colony is one observation; a photo out of play now counts as a
  //   colony of its own). A count of colonies seen against questions would hide repeats (A, A, B scores 100%).
  function exposureOf(rows, pool) {
    const P = pool || {},
      col = new Map(),
      by = Object.create(null); // by player, no prototype (trustOf)
    Object.entries(P).forEach(([u, L]) => L.forEach((c, i) => c.forEach(f => col.set(u + '|' + f, i))));
    (rows || [])
      .map((r, i) => [r, i])
      .filter(([r]) => r && r[0] && P[r[2]] && String(r[6] || '').trim())
      .sort((a, b) => (Number(a[0][1]) || 0) - (Number(b[0][1]) || 0) || a[1] - b[1])
      .forEach(([r]) => {
        const u = String(r[2]),
          b = (by[r[0]] = by[r[0]] || {hit: 0, asked: 0, U: {}}),
          s = (b.U[u] = b.U[u] || {ph: new Set(), co: new Set(), left: P[u].length}),
          fs = String(r[6]).split(/\s+/).filter(Boolean),
          cs = new Set(fs.map(f => (col.has(u + '|' + f) ? col.get(u + '|' + f) : 'out|' + f)));
        if (s.left > 0) {
          b.asked++;
          if ([...cs].some(c => !s.co.has(c))) b.hit++;
        }
        cs.forEach(c => {
          if (s.co.has(c)) return;
          s.co.add(c);
          if (typeof c === 'number') s.left--;
        });
        fs.forEach(f => col.has(u + '|' + f) && s.ph.add(f));
      });
    return Object.fromEntries(
      Object.entries(by).map(([w, b]) => {
        const U = Object.entries(b.U);
        return [
          w,
          [
            U.reduce((t, [, s]) => t + s.ph.size, 0),
            U.reduce((t, [u]) => t + P[u].reduce((k, c) => k + c.length, 0), 0),
            b.hit,
            b.asked,
            U.length
          ]
        ];
      })
    );
  }
  // The starred (★) genera: on the slate, not numbered (data.json gen[n].n 0, not surveyed by IMR), there because they
  // look like surveyed genera (rule L5). lectureGroup(d, n): the IMR lecture group a genus is shown in, its own
  // (ig), else, for a ★ genus the lecture doesn't group, the group most of its Coral Finder look-alikes belong to (ties:
  // the first listed); 0 for none (app learn.js shownGroup). starRefs(d, n): the surveyed look-alikes in that group, the
  // genera its card names ("★ look-alike of Turbinaria, Tubastraea", learn.js starNote); [] for any other genus.
  // A ★ genus opens only once the genus its card compares it to has been met (its card, "Like Turbinaria, but corallites
  // about 6 mm", means nothing before Turbinaria). One engine (rule S1; one-engine audit step 4): the flat subject's build
  // writes the references on the unit's record as data, starAfter(d): `after`, the units it opens after (app.js build,
  // tools/ratedworld.js coralUnits, last, once its look-alikes, groups and slate are final), and the opening reads that
  // field on any subject's unit, never the corals' file: afterWaits(u, list, met), true while one of the units u.after
  // names is in list (the units the draw can open) and not met. A tree unit writes none, so it never waits. A reference
  // is always a surveyed genus, which never waits itself, and one not in the list never holds n back: no unit can wait
  // for ever.
  function lectureGroup(d, n) {
    const G = (d && d.gen) || {},
      g = G[n];
    if (!g || xGen(d)[n]) return 0;
    if (g.ig) return g.ig;
    const L = (g.look || []).filter(b => G[b] && G[b].ig),
      c = {};
    L.forEach(b => (c[G[b].ig] = (c[G[b].ig] || 0) + 1));
    return L.reduce((best, b) => (c[G[b].ig] > c[best] ? G[b].ig : best), L.length ? G[L[0]].ig : 0) || 0;
  }
  function starRefs(d, n) {
    const G = (d && d.gen) || {},
      X = xGen(d),
      g = G[n];
    if (!g || g.n || X[n]) return [];
    const k = lectureGroup(d, n);
    return (g.look || []).filter(b => G[b] && G[b].n && !X[b] && G[b].ig === k);
  }
  function starAfter(d) {
    Object.keys((d && d.gen) || {}).forEach(n => {
      const g = d.gen[n],
        R = starRefs(d, n);
      if (!isObj(g)) return;
      if (R.length) g.after = R;
      else delete g.after;
    });
    return d;
  }
  const afterWaits = (u, list, met) => ((u && u.after) || []).some(r => list.includes(r) && !met(r));

  // Photos on R2 (docs/ARCHITECTURE.md "Photos"): the site's photos (img/<f>.webp and its -m, -s,
  // -t files) are read from the Cloudflare R2 bucket that tools/r2_sync.sh mirrors img/ to, same paths under this base;
  // the site's own img/ is the fallback (app.js / admin.js photoFail, sw.js photo). The one switch: '' here sends the
  // app, the admin and the Coral ID Key back to img/ (sw.js only caches what it is asked for).
  const PHOTO_BASE = 'https://pub-934250f83b884a4f890497f2027ce251.r2.dev/';
  // The same files on the site: every R2 address in s (a URL, a srcset, an inline style) made relative again.
  const photoLocal = s => (PHOTO_BASE && typeof s === 'string' ? s.split(PHOTO_BASE).join('') : s);

  // Photos out of the repo (docs/ROADMAP.md): git keeps only the photos with no other backup (IMR lecture photos, our own
  // drawings); the photos with an online original (data.json / data/cand.json / fish-photos.json src: iNaturalist, Pierre's
  // own iNaturalist photos, FishBase) are to leave img/. So once R2 fails, a photo with an online original is read from
  // that original, at a light size, and only the others from the site's img/ (app.js photoFail, quiz.js pump, admin.js).
  // Our files are 240 ('t'), 480 ('s'), 960 ('m') and 1600 px (''); iNaturalist serves small (240 px), medium (500 px),
  // large (1024 px) and the original (up to 2048 px, often several MB, never asked for here).
  const ONLINE_SIZE = {t: 'small', s: 'medium', m: 'large', '': 'large'};
  // An online original (src) at the size closest to one of our files. Other hosts (FishBase: one file per photo, about
  // 500 px wide) as they are.
  const photoOnline = (src, size) => String(src).replace('/original.', `/${ONLINE_SIZE[size || ''] || 'large'}.`);
  // The photo file a site address names, on R2 or on the site: {f, size}, or null for any other address.
  function photoFileOf(u) {
    const m = /(?:^|\/)img\/([^/?#\s]+?)(?:-([tsm]))?\.webp(?:[?#]|$)/.exec(photoLocal(String(u || '')));
    return m ? {f: m[1], size: m[2] || ''} : null;
  }
  // The address that replaces a site photo's address u once R2 has failed: its online original at the same size when it
  // has one (look(f): the photo's record, with src), else the same file on the site. Any other address as it is.
  function photoAway(u, look) {
    const x = photoFileOf(u),
      p = x && look ? look(x.f) : null;
    return !x ? u : p && p.src ? photoOnline(p.src, x.size) : photoLocal(u);
  }
  // Every R2 address in a string (an src, a srcset, an inline style) replaced so.
  const R2_ADDR = PHOTO_BASE ? new RegExp(PHOTO_BASE.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + 'img/[^\\s"\'(),]+', 'g') : null;
  const photoAwayAll = (s, look) => (R2_ADDR && typeof s === 'string' ? s.replace(R2_ADDR, u => photoAway(u, look)) : s);
  // Whether one address is on R2: parsed as a URL, its origin (scheme, host and port, compared whole) is PHOTO_BASE's and
  // its path is under PHOTO_BASE's. An address that only names R2 elsewhere (in its path or query, before an @, inside a
  // longer host) is not on R2, nor is a relative or unparsable one. The URLs are parsed here, never when the file loads:
  // the sheet script's copy of this file (Code.gs) runs where URL does not exist.
  function photoOnR2(u) {
    if (!PHOTO_BASE || typeof u !== 'string') return false;
    try {
      const a = new URL(u),
        b = new URL(PHOTO_BASE);
      return a.origin === b.origin && a.pathname.startsWith(b.pathname);
    } catch (e) {
      return false;
    }
  }
  // Whether a string (an src, a srcset, an inline style) holds an R2 address: each absolute address in it tested whole.
  const photoHasR2 = s => typeof s === 'string' && (s.match(/https?:\/\/[^\s"'(),]+/g) || []).some(photoOnR2);
  // An element whose R2 photo failed (an <img>, or the figure holding a game photo's backdrop): its src, srcset, data-lo
  // (the 480 px fallback) and inline style point at the photo's online original, or at the site's copies for a photo with
  // none (no look: the site for every photo). keepLo: data-lo stays on R2 (under the service worker, which keeps photos
  // offline under their R2 address: the 480 px step then tries the offline copy first). True when it had an R2 address.
  // srcset before src: each change starts a new load, and the browser picks from the srcset.
  function photoFallback(el, look, keepLo) {
    let hit = false;
    if (PHOTO_BASE && el && el.getAttribute)
      for (const a of ['data-lo', 'style', 'srcset', 'src']) {
        const v = a === 'data-lo' && keepLo ? null : el.getAttribute(a);
        if (photoHasR2(v)) {
          el.setAttribute(a, photoAwayAll(v, look));
          hit = true;
        }
      }
    return hit;
  }
  // Every photo record (an object with f and src) under the roots given (data.json as built, the fish data), by name and
  // by online original: the fallback's look and the crops' reverse lookup.
  function photoIndex(...roots) {
    const f = new Map(),
      src = new Map(),
      seen = new Set();
    const walk = o => {
      if (!o || typeof o !== 'object' || seen.has(o)) return;
      seen.add(o);
      if (Array.isArray(o)) return o.forEach(walk);
      if (typeof o.f === 'string' && typeof o.src === 'string') {
        if (!f.has(o.f)) f.set(o.f, o);
        if (!src.has(o.src)) src.set(o.src, o);
      }
      for (const k in o) if (o[k] && typeof o[k] === 'object') walk(o[k]);
    };
    roots.forEach(walk);
    return {f, src};
  }
  // The crop to draw on an online original shown at address u (photoAway's): the site's files have Pierre's crop baked in
  // (curation.json crop, data.json cr, tools/fetch_approved.py), the original has not. As object-view-box
  // inset(top right bottom left), as the admin's crop preview (admin.js crSrc); a browser without it shows the whole
  // photo. '' for an uncropped photo, a photo still remote (r: 1: shown whole from iNaturalist anyway) or any other address.
  function photoCropOf(u, idx) {
    if (!idx || typeof u !== 'string') return '';
    const p = idx.src.get(u.replace(/#.*$/, '').replace(/\/(?:small|medium|large)\.(\w+)$/, '/original.$1')),
      c = p && !p.r && p.cr,
      pc = v => +(v * 100).toFixed(1);
    return Array.isArray(c) && c.length === 4 ? `inset(${pc(c[1])}% ${pc(1 - c[2])}% ${pc(1 - c[3])}% ${pc(c[0])}%)` : '';
  }

  // A photo that fails on R2 is asked from R2 once more after PHOTO_RETRY ms before any other source (a load test saw
  // about 1 request in 1000 fail on passing network errors, which a second try gets). An
  // element whose R2 photo fails for the first time: true, and a probe asks R2 again; if it loads, the element's src
  // and srcset are set again (the file now comes from the browser's cache), else fallback(el) runs (photoFallback).
  // The element keeps its attributes meanwhile. False otherwise: the caller falls back at once.
  const PHOTO_RETRY = 800;
  function photoRetry(el, fallback) {
    if (!PHOTO_BASE || !el || !el.getAttribute || !el.dataset || el.dataset.r2try) return false;
    const src = el.getAttribute('src') || '',
      set = el.getAttribute('srcset') || '',
      u = el.currentSrc || src;
    if (!photoOnR2(u)) return false;
    el.dataset.r2try = '1';
    setTimeout(() => {
      const t = new Image();
      t.onload = () => {
        if (set) el.setAttribute('srcset', set);
        if (src) el.setAttribute('src', src);
      };
      t.onerror = () => fallback(el);
      t.src = u;
    }, PHOTO_RETRY);
    return true;
  }

  // Typed answers (docs/LEARNING.md "Typed questions"; quiz.js): the player types the genus instead of picking 1 of 4
  // (recall, not recognition). Light spelling tolerance (1 letter on a short name, 2 on a long one), old names accepted
  // ("formerly X" in the genus's own lines), no suggestions while
  // typing, the phone's autocorrect and capitals off, an "I don't know" button (a miss), the right spelling shown after
  // the answer. A word that is no game genus, even with the tolerance, is no answer: the player is asked to check it.
  const TYPE = {
    // Edits allowed: one for a name of up to 6 letters, two beyond (Porites, Pocillopora).
    tol: n => (n <= 6 ? 1 : 2)
  };
  // Optimal string alignment distance (Levenshtein + a swap of two neighbouring letters, the commonest typo).
  // Three rows of the matrix only (the row being filled, the one above and, for the swap, the one above that): the same
  // values as the whole matrix, without allocating it (tests/typefast.test.js).
  function typeDist(a, b) {
    const m = b.length;
    let p2 = new Array(m + 1).fill(0),
      p1 = Array.from({length: m + 1}, (_, j) => j),
      r = new Array(m + 1).fill(0);
    for (let i = 1; i <= a.length; i++) {
      r[0] = i;
      for (let j = 1; j <= m; j++) {
        const c = a[i - 1] === b[j - 1] ? 0 : 1;
        let v = Math.min(p1[j] + 1, r[j - 1] + 1, p1[j - 1] + c);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
        r[j] = v;
      }
      [p2, p1, r] = [p1, r, p2];
    }
    return p1[m];
  }
  const typeNorm = s =>
    String(s || '')
      .trim()
      .split(/\s+/)[0] // "Acropora sp." or a species: the genus is the first word
      .toLowerCase()
      .normalize('NFD')
      .replace(/[^a-z]/g, '');
  // Every name a player may type: the genera cur (every genus the app knows, the slate's and the extra ones) and the old
  // names of their own "formerly X" lines (gx(name): the genus's record, its crit and imr lines). An old name that is
  // itself a game genus is left out: Duncanopsammia peltata was "formerly Turbinaria peltata", Turbinaria is still valid.
  // Returns [{k: normalised name, g: genus, old: the old name or ''}].
  function typeNamesOf(cur, gx) {
    const out = cur.map(n => ({k: typeNorm(n), g: n, old: ''}));
    cur.forEach(n => {
      const g = gx(n) || {},
        txt = [...(g.crit || []), ...(g.imr || [])].join(' ');
      for (const m of txt.matchAll(/formerly ((?:[A-Z][a-z]+)(?:\s*\/\s*[A-Z][a-z]+)*)/g))
        m[1]
          .split('/')
          .map(x => x.trim())
          .forEach(o => {
            if (!gx(o) && !out.some(x => x.k === typeNorm(o))) out.push({k: typeNorm(o), g: n, old: o});
          });
    });
    return out;
  }
  // What the typed text names among names (typeNamesOf): {g, old, exact} for one genus within the tolerance, {near:
  // [genera]} when two are as close by spelling (the player is asked to check the spelling), {shared: [units], exact}
  // for a name several units share typed exactly, {known} for a name that is no unit's (treeTypeNames known), null when
  // nothing is close. The closest names decide: a name typed exactly is never read as a slip of another.
  // norm: how the text is read (typeNorm, the first word, for genera; typeNormAll, the whole text, for fish entries).
  function typeMatchIn(names, text, norm = typeNorm) {
    const t = norm(text);
    if (t.length < 3) return null;
    // A name whose length differs from the text's by more than its tolerance is skipped unread: the distance is at
    // least the difference in length (each edit changes it by one at most), so the filter below would drop it anyway.
    const all = names
      .filter(x => Math.abs(x.k.length - t.length) <= TYPE.tol(x.k.length))
      .map(x => ({...x, d: typeDist(t, x.k)}))
      .filter(x => x.d <= TYPE.tol(x.k.length))
      .sort((a, b) => a.d - b.d);
    if (!all.length) return null;
    // The closest names decide. A name the game knows that is no unit's (known: treeTypeNames) closest: {known}, no
    // unit; else the units' names among them. Typed exactly, a name several units share is all of them ({shared}: the
    // answer is right for each, quiz.js typeUnit); two units as close by spelling only is {near} ("which one?").
    const top = all.filter(x => x.d === all[0].d),
      best = top.filter(x => !x.known);
    if (!best.length) return {known: 1, old: top[0].old, ...(top[0].w ? {w: 1} : {})};
    const gs = [...new Set(best.map(x => x.g))];
    // One name several units share, typed exactly or with a slip (every closest name the same key): shared, the slip
    // taking the spelling step as any name's; two names as close: near.
    if (gs.length > 1)
      return best[0].d === 0 || best.every(x => x.k === best[0].k)
        ? {
            shared: gs,
            old: best[0].old,
            // the name as written that the text reads as (Gobies), for the spelling step's correction
            name: best[0].nm || best[0].old,
            exact: best[0].d === 0,
            // each unit's own reading of it: its role (vr), how many of its species carry it (n, of), its gentle name (oft)
            by: Object.fromEntries(
              gs.map(g => {
                const x = best.find(y => y.g === g);
                return [
                  g,
                  {
                    ...(x.vr ? {vr: x.vr} : {}),
                    ...(x.n ? {n: x.n, of: x.of} : {}),
                    ...(x.oft ? {oft: x.oft} : {}),
                    ...(x.sc ? {sc: x.sc} : {})
                  }
                ];
              })
            )
          }
        : {near: gs};
    return {
      g: best[0].g,
      old: best[0].old,
      exact: best[0].d === 0,
      ...(best[0].alt ? {alt: 1} : {}),
      ...(best[0].oft ? {oft: best[0].oft} : {}),
      ...(best[0].vr ? {vr: best[0].vr} : {}),
      ...(best[0].n ? {n: best[0].n, of: best[0].of} : {}),
      ...(best[0].sc ? {sc: best[0].sc} : {})
    };
  }
  // What a typed text that is no unit of the rank asked names instead, for a nudge that gives nothing away
  // (docs/spec/quiz.md "Another rank or a common name"; quiz.js typeBind). other: the names of the units of the other
  // ranks ([{k, g, old, alt}], typeMatchIn's); x.sci: the scientific names at the rank asked, in the game or not (one
  // of them, or another name of a unit that is one, is no common name: the spelling message); x.common: the common
  // names at the rank asked; x.rank(g): the rank word of unit g; x.own(g): IMR's name for it, each part too. Returns
  // x.rank(g) for a unit's own name or a scientific name of it (Damselfishes, Pomacentridae; Scarinae for the book's
  // Parrotfishes), 'common' for any other name it goes by or a common name at the rank asked, '' otherwise. The lists'
  // names are read once per norm and name (TYPE_NORMED).
  const TYPE_NORMED = new Map();
  const typeNormed = norm => {
    let c = TYPE_NORMED.get(norm);
    if (!c) TYPE_NORMED.set(norm, (c = new Map()));
    if (c.size > 50000) c.clear(); // a bound, far above the subjects' lists
    return s => {
      let k = c.get(s);
      if (k === undefined) c.set(s, (k = norm(s)));
      return k;
    };
  };
  function typeElse(text, other, x = {}, norm = typeNorm) {
    const nm = typeNormed(norm),
      sci = new Set((x.sci || []).map(nm)),
      t = norm(text);
    if (!t || sci.has(t)) return '';
    const m = typeMatchIn(
      (other || []).filter(o => !sci.has(nm(o.old))),
      text,
      norm
    );
    if (m && m.known) return 'common';
    // A name the index lifts from below (treeNameIndex): a scientific name (a species', a genus's) is no common name (the
    // spelling message); a shared one is a common name unless it is a family's own (Holocentridae, Goby).
    if (m && (m.vr === 'ss' || m.vr === 'gs')) return '';
    if (m && m.shared)
      return /i[dn]ae$/i.test(m.old || '') || Object.values(m.by || {}).some(r => !r.vr)
        ? (x.rank ? x.rank(m.shared[0]) : '') || ''
        : 'common';
    if (m && !m.near) {
      const imr = String((x.own && x.own(m.g)) || ''),
        own = !m.old || /i[dn]ae$/i.test(m.old) || [imr, ...imr.split(/\s*&\s*|\s+and\s+/)].some(n => n && norm(n) === norm(m.old));
      return own ? (x.rank ? x.rank(m.g) : '') || '' : 'common';
    }
    const c = typeMatchIn(
      (x.common || []).filter(n => !sci.has(nm(n))).map(n => ({k: nm(n), g: 'common', old: ''})),
      text,
      norm
    );
    return c && !c.near ? 'common' : '';
  }
  // The spelling step: how a typed answer reads against the unit asked t, m being typeMatchIn's reading of it. 'exact':
  // one of its names, spelled right (capitals, accents and spaces aside); 'close': one of its names within the spelling
  // tolerance: still a right answer (the genus was recognised), but the player retypes it once (quiz.js typeBind);
  // 'other': another unit's name, close or exact (a wrong answer); 'none': nothing close, or two names as close (no
  // answer: the player is asked to check the spelling).
  // A name several units share ({shared}): as one of t's names when t is one of them, else 'other'; a known name that is
  // no unit's ({known}): 'none'.
  // sp: the species of the photo (its own taxon, quiz.js): a name of part of t only reads as t when it designates them
  // (typeFits), else 'other'.
  function typeVerdict(m, t, sp) {
    if (!m || m.near || m.known) return 'none';
    if (!typeFits(m, t, sp)) return 'other';
    if (m.shared) return m.exact ? 'exact' : 'close';
    if (m.g !== t) return 'other';
    return m.exact ? 'exact' : 'close';
  }
  // Does the reading m name unit t as the photo shows it? A name of t as a whole, or of part of t (sc: its species) when
  // the photo's species sp are among them: "Razorfish" counts for the wrasses on a razorfish's photo, never on another
  // wrasse's (docs/FISH_PATH.md). sp unknown ([]): read as t, nothing proves a mistake.
  function typeFits(m, t, sp) {
    if (!m || m.near || m.known) return false;
    const r = m.shared ? (m.shared.includes(t) ? (m.by || {})[t] || {} : null) : m.g === t ? m : null;
    if (!r) return false;
    return !r.sc || !(sp || []).length || r.sc.some(x => sp.includes(x));
  }
  // The letters of name to show in bold once a retyped spelling is still wrong (quiz.js typeSpell): those the typed text
  // got wrong, left out or swapped, along typeDist's alignment; a letter typed in excess marks the letter of name where it
  // went in. Returns indexes into [...name] (spaces and other signs are never marked). norm: as typeMatchIn's.
  function typeDiff(text, name, norm = typeNorm) {
    const a = norm(text),
      pos = [],
      L = [];
    [...String(name || '')].forEach((c, i) => {
      const k = c
        .toLowerCase()
        .normalize('NFD')
        .replace(/[^a-z]/g, '');
      if (k) (L.push(k[0]), pos.push(i));
    });
    const b = L.join(''),
      n = a.length,
      m = b.length;
    if (!m) return [];
    const d = Array.from({length: n + 1}, (_, i) => [i, ...Array(m).fill(0)]);
    for (let j = 1; j <= m; j++) d[0][j] = j;
    for (let i = 1; i <= n; i++)
      for (let j = 1; j <= m; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    const mark = new Set();
    let i = n,
      j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && a[i - 1] === b[j - 1] && d[i][j] === d[i - 1][j - 1]) (i--, j--);
      else if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] && d[i][j] === d[i - 2][j - 2] + 1)
        (mark.add(j - 1), mark.add(j - 2), (i -= 2), (j -= 2));
      else if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + 1) (mark.add(j - 1), i--, j--);
      else if (j > 0 && d[i][j] === d[i][j - 1] + 1) (mark.add(j - 1), j--);
      else (mark.add(Math.min(j, m - 1)), i--);
    }
    return [...mark].map(k => pos[k]).sort((x, y) => x - y);
  }
  // The share of a genus's questions asked as typed ones, from its progress x (0 to 1, the % shown): none below T.from,
  // then a straight line between the points T.at ([progress, share], in order), flat after the last (model.js TYPED).
  function typedShare(x, T) {
    const at = T.at || [];
    if (!(x >= T.from) || !at.length) return 0;
    if (x <= at[0][0]) return at[0][1];
    for (let i = 1; i < at.length; i++)
      if (x <= at[i][0]) {
        const [x0, y0] = at[i - 1],
          [x1, y1] = at[i];
        return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
      }
    return at[at.length - 1][1];
  }

  // What one answer proves, the weights of pgStep (docs/LEARNING.md "Progress (moving average) and mastery"), shared by
  // the app (model.js pgWeight, quiz.js answer) and the full replay below, so both run the same rules.
  // TARGET_P: the chance every question aims for, whatever its format (model.js PICKD.P, the difficulty controller:
  // about 80% right).
  const TARGET_P = 0.8;
  // The success aimed for follows the player's global level (strong players find the app challenging quickly, beginners
  // are not overwhelmed): AIM, points [global level, success], 85% up to a level
  // of 0.5, 75% from 1.5, a straight line between, flat outside (no cliff); TARGET_P (0.8, the middle) stays the game's
  // reference. model.js aimP (the photos aimed at, the opening's shaky bar) and the miss weight (pgMissW, in the game
  // and in the full replay) take it from here. docs/LEARNING.md "Beginners and experts".
  const AIM = [
    [0.5, 0.85],
    [1.5, 0.75]
  ];
  function aimOf(L) {
    const [[l0, p0], [l1, p1]] = AIM;
    return p0 + (p1 - p0) * Math.min(1, Math.max(0, ((Number(L) || 0) - l0) / (l1 - l0)));
  }
  const sigm = x => 1 / (1 + Math.exp(-x));
  // A right answer, w from 0 to 1: the plausible choices k ((1 − 1/k) / (1 − 1/4): 4 weigh 1, 3 0.89, 2 0.67), in full
  // when a genus it gets confused with is among the choices (look), PROG.LOOK when none is. model.js pgWeight finds look.
  // A typed answer (k infinite, model.js TYPED.k) counts in full: every genus, its look-alikes included, was a possible
  // answer.
  const pgRightW = (k, look) => Math.min(1, Math.max(0, (1 - 1 / k) / (1 - 1 / 4))) * (look || !isFinite(k) ? 1 : PROG.LOOK);
  // What a miss proves (a miss on a very hard photo does not mean the genus is badly known, and a miss must not cost more
  // than it proves; decision in docs/decisions/2026-11-18-decisions-from-code-comments.md): the Elo chance the player had
  // to get it right (ability th against the photo's difficulty d, k choices, as abilityStep), over the chance the game
  // aims for (aim: aimOf the player's global level, 85% to 75%, whatever the format: model.js aimP; TARGET_P, 0.8, when
  // not given). A photo at the player's level or easier: the miss counts in full; a harder one: less (1 unit harder:
  // 0.78; 2 units: 0.56). No new constant: the Elo and the photo targeting set it. The right answers keep their weight
  // (pgRightW): simulated, a photo factor on them only slowed everyone.
  // R: the recall expected after a break, for a comeback question (model.js comebackOf; 1 otherwise): the chance the
  // player had is then the recall-adjusted one, so a miss the rust explains costs less progress.
  function pgMissW(th, d, k, R = 1, aim = TARGET_P) {
    const e = (x, r = 1) => 1 / k + (1 - 1 / k) * r * sigm(x);
    return Math.min(1, e(th - d, R) / aim);
  }
  // What a right answer on a photo the player knows proves: only what memory does not explain. The
  // mirror of pgMissW (a ratio of chances, like it): the chance the player had on the same photos new over the chance
  // they had with their memory of them (fam, model.js famOf), at most 1: the share of such right answers that would have
  // come without the memory. A new photo (fam 0) keeps its full weight: simulated, a photo-difficulty factor on every
  // right answer only slowed everyone, so only the part memory explains is taken off. 4 choices, a photo at the game's
  // target (ability 1 above it): about x 0.93 shown never right, x 0.87 right once, x 0.84 right twice or more. The
  // room for surprise left ((1 - chance with memory) / (1 - chance new)) was tried and rejected: it put the progress
  // further below the truth than memory had put it above (docs/LEARNING.md "Photo memory").
  function pgMemW(th, d, fam, k, R = 1) {
    const e = x => 1 / k + (1 - 1 / k) * R * sigm(x);
    return fam >= 0 ? 1 : Math.min(1, e(th - d) / e(th - d - fam));
  }
  // Player ability per unit (s.th), on the photo-difficulty scale: an Elo step after each answer (docs/LEARNING.md
  // "Ability per genus (Elo) and the global level", which gives the answer model, the volatility s.vr and each ELO
  // constant). Here, not in model.js, so the full replay (replayProgress) rebuilds the ability with the app's own step;
  // model.js ability / abilityStep call these on the app's P. abilityOf(P, n): a record with the old Easy/Medium/Hard
  // steps (s.lv) starts from the matching ability; a unit never answered from playerStart; one already answered from
  // its own estimate (s.th) plus the global level's move since its last own step (levelMove).
  const ELO = {th0: 0, kmax: 0.8, kmin: 0.25, n: 15, lo: -1.5, hi: 3, vr: 0.1, vg: 2};
  // p: the level the player's first-launch answer says (CHOICE, startVars(c).p), which a genus never answered starts
  // from (playerStart); 0, the default player's, when they have not answered.
  // from: the unit a unit never answered starts from instead (a fish species: its family, docs/FISH_PATH.md "Unlock
  // rules"; treeSpUnits from), once that unit has an ability of its own; none, or one
  // never answered: the global level, as any unit.
  const abilityOf = (P, n, p = 0, from) => {
    const s = (P || {})[n] || {};
    if (stateIn(P)) return stateAb(P, n, from); // a record scored with the player state reads it, on the readers' scale (below)
    if (typeof s.th !== 'number' && from && from !== n && typeof ((P || {})[from] || {}).th === 'number') return abilityOf(P, from, p);
    if (typeof s.th !== 'number') return s.lv ? ELO.th0 + Math.min(2, s.lv) : playerStart(P, n, p);
    return Math.min(ELO.hi, Math.max(ELO.lo, s.th + levelMove(P, n, s)));
  };
  // The global level's move since the genus's own last step (s.lt: the level then), weighed by the genus's own
  // uncertainty 1 / (1 + answers / ELO.n), the share its own Elo step gives a new answer: a genus with few answers leans
  // on the level, one with many on itself. Both ways (a one-way rise was tried: biased upward, it over-rated a simulated
  // beginner by 0.5-0.7). No new constant. Taken in at the genus's next own step (eloStep). A record with no s.lt:
  // nothing until that step.
  function levelMove(P, n, s) {
    const G = (P || {})[LEVEL];
    if (n === LEVEL || !s || typeof s.lt !== 'number' || !G || typeof G.th !== 'number') return 0;
    return Math.round(((G.th - s.lt) / (1 + ((s.ok || 0) + (s.ko || 0)) / ELO.n)) * 100) / 100;
  }
  // w (response time, rtWeight): the step's size times w; 1 by default. The volatility follows the plain surprise
  // either way.
  // p: the first-launch answer's prior (abilityOf, playerStart), for a genus never answered. S: the shared slope of the
  // answer model (scoreAnswer slopeOf: 1 unless the sheet estimates it).
  function eloStep(P, n, s, good, d, k, w = 1, p = 0, S = 1, from) {
    const th = abilityOf(P, n, p, from),
      g = 1 / k,
      e = g + (1 - g) * sigm(S * (th - d)),
      m = (s.ok || 0) + (s.ko || 0);
    s.vr = Math.round(((1 - ELO.vr) * (s.vr || 0) + ELO.vr * ((good ? 1 : 0) - e)) * 1000) / 1000;
    // The global level's step has no floor (ELO.kmin is for a genus, which must ease off quickly when it starts going
    // wrong): the level pools every answer and now moves every genus (levelMove), so it settles as answers build up
    // (Pelánek's uncertainty function), the volatility still letting it catch up with a lasting change. With the floor a
    // run of early misses sank it (one real player to -0.41 against a fit of 0.56) and dragged the genera with it.
    const K = Math.min(ELO.kmax, Math.max(n === LEVEL ? 0 : ELO.kmin, ELO.kmax / (1 + m / ELO.n)) * (1 + ELO.vg * Math.abs(s.vr)));
    // Kept to 4 decimals for the global level (2 for a genus): without the floor its steps fall under 0.005 after a few
    // hundred answers, and rounding them to 2 decimals would lose every one.
    const r = n === LEVEL ? 1e4 : 100;
    s.th = Math.round(Math.min(ELO.hi, Math.max(ELO.lo, th + w * K * ((good ? 1 : 0) - e))) * r) / r;
    // The level this step was taken against (the level before this answer's own step on it); scoreAnswer moves it on to
    // the level after that step, so the genus never takes its own answer twice.
    if (n !== LEVEL && P && P[LEVEL] && typeof P[LEVEL].th === 'number') s.lt = P[LEVEL].th;
    delete s.lv;
    delete s.run;
  }

  // The player state (docs/LEARNING.md "The player state"; docs/decisions/2026-12-08-player-state-switched-off.md): what
  // an answer moves when a question carries the state's inputs (scoreAnswer q.st), in place of the two Elo steps above.
  // Switched on per subject by a rules version that says so (rules.js rvState, rule D5): then the game passes q.st once
  // the sheet serves the model (model.js stateQ, behind rules.js STATE_SHEET, rule D4) and the sheet's replay passes
  // replayProgress o.state (Code.gs rplMake_). No rules version says so yet: every score is the Elo's, and only a replay
  // asked for it and the tests run the state.
  // A part is [mean, variance], in logits. The chance of a right answer is g + (1 - g) R sig(eta), eta the sum of the
  // question's parts: on the player's side the root (the global level, which starts at the subject's pooled mean), the
  // unit the unit asked starts from when that unit has a part of its own (abilityOf from), and the unit asked, each a
  // deviation from the one before; on the pooled side one node per level of the model, counted with its sign (a
  // difficulty: -1). A part never met is 0 relative to its parent, with its level's spread as its uncertainty, so it
  // predicts its parent's value. g is the guess rate (1 / k, none for a name typed; the computed guess, stateGuess, when
  // the model carries one) and R the recall after a break,
  // once per question whatever the number of parts.
  // One answer gives one surprise, the slope of the log-likelihood in eta, and one information h, Fisher's, never
  // negative. Each part moves by its variance times the surprise, damped by 1 + V h, V the sum of the variances, and
  // loses that share of its variance: the more uncertain part takes more of the answer, with no step size of its own.
  // Before the answer a part's variance grows by its process noise (the answer clock, never the calendar: rule L1), so
  // the state keeps listening after many answers. Parts keep no covariance between them.
  // The photo memory (docs/decisions/2026-12-08-photo-memory-part.md) is one more part on the player's side: what the
  // player holds of each photo or observation the question shows (st.ph: the caller names them, as it names the pooled
  // nodes). It says nothing of a specimen never seen, so it is in the chance and never in the ability. A question
  // takes the mean of its keys' parts (each weighs 1 over their number, as memFam). The parts live in the global
  // level's record (sm: {key: [mean, variance, the player's answers when it last moved]}), so a memory follows its
  // photo whatever unit asks it. One never met is 0 with the memory's spread; between two meetings it goes back toward
  // that at the model's rate per answer of the player (the answer clock again), 0 for a memory that stays.
  // The learning rate (REE-474; docs/reviews/2026-12-14-learning-term-design.md section 2; no served model carries one):
  // one more part on the player's side, how much this player gains on a unit by answering it (lr on the global level's
  // record: [mean, variance]). It loads log(1 + the player's earlier answers on the unit asked): nothing on a unit never
  // met. It starts at the model's mean with the model's spread between players, the same surprise corrects it, and it has
  // no noise. The gain is knowledge of the unit, so it is in the unit's ability (stateTh). At a spread of 0 it is one
  // pooled rate, read and never moved.
  // The model M of a subject is data: {v: its version, c: the root's pooled mean, p: {root: [spread, noise], unit:
  // [spread, noise], photo: [spread, rate] the photo memory, when the model has one, rate: [mean, spread] the learning
  // rate, when it has one}, cov: 1 when its parts keep what they share (stateCov),
  // b: [{id, sign, sd, q, nodes: {key: [mean, variance]}}] the pooled levels switched on, prac: [slope on the log of
  // 1 + the player's earlier answers in the subject, the same on the unit] the practice curve of the fit the spreads
  // were estimated around, when it has one, pr: {first-launch answer: [mean, variance]} the root's start for the players
  // who gave that answer (none: c with the root's spread), sc: {t0, k} the readers' scale (stateLv), t: the time block
  // when the model has one (stateTime, below)}. Every number in it is estimated from the pooled answers by the offline
  // fits docs/LEARNING.md names; none is set here. The sheet serves
  // it (Code.gs STATE_MODEL_, ?stm=1) and its replays read it once a subject's rules version switches the state
  // on (rvState); the app reads it from the sheet's reply (model.js stateQ).
  // ST_LN: the constant of the logistic-normal approximation, which folds the uncertainty left into the chance.
  const ST_LN = Math.PI / 8;
  const r4 = x => Math.round(x * 1e4) / 1e4;
  // The parts of a model with a learning rate, or with covariances, are kept to 8 decimals (stateStep rd, stateStepCov).
  // At 4, a step that takes less than 0.00005 off a variance takes nothing: a rate's variance (0.012 at a spread of 0.11)
  // would hardly fall, and with no noise a level's would stop near 0.022, about ±50 points, however many answers follow.
  const r8 = x => Math.round(x * 1e8) / 1e8;
  const stateIn = P => Array.isArray(((P || {})[LEVEL] || {}).st);
  // The state's parts taken out of a player's records (st on every record; sm, sc, sv, tp, zh, lr on the global level's):
  // what is left is the Elo's view, th and lt, which the state kept on the readers' scale. For an answer scored without the state's
  // model on a record it scored (scoreAnswer): the scorer and every reader stay on one representation; the next adopted
  // replay of the log brings the state back (rule D9).
  function stateDrop(P) {
    Object.keys(P || {}).forEach(n => {
      const x = P[n];
      if (!isObj(x)) return;
      delete x.st;
      delete x.co;
      if (n === LEVEL) ['sm', 'sc', 'sv', 'tp', 'zh', 'lr'].forEach(k => delete x[k]);
    });
  }
  // The covariances alone taken out (co, on every record that holds one: stateStepCov).
  const stateUncov = P => Object.keys(P || {}).forEach(n => isObj(P[n]) && delete P[n].co);
  const stateDev = (P, n) => (n && Array.isArray((P[n] || {}).st) ? P[n].st[0] : 0);
  // The log of 1 + the player's answers on n before this one (counted: 1 when the counts already hold it).
  const stateLogN = (P, n, counted = 0) => Math.log(1 + Math.max(0, ((P[n] || {}).ok || 0) + ((P[n] || {}).ko || 0) - counted));
  // The player's learning rate under model M, [mean, variance]: the one the global level's record G holds, else the
  // model's start; null for a model without one. make: kept in G. A pooled rate (a spread of 0) is always the model's.
  function stateRate(M, G, make) {
    const r = M.p.rate;
    if (!Array.isArray(r) || r.length !== 2 || !r.every(x => typeof x === 'number' && isFinite(x)) || r[1] < 0) return null;
    const x = r[1] > 0 && isObj(G) && Array.isArray(G.lr) ? G.lr : [r[0], r[1] * r[1]];
    if (make && isObj(G)) G.lr = x;
    return x;
  }
  // The state's own value for unit n, in its logits: the root, the unit it starts from, its own deviation and, on a record
  // that holds a learning rate, what the player gained by answering it (LEVEL: the root alone). counted: as stateLogN.
  function stateTh(P, n, from, counted) {
    const x = P[LEVEL].st[0] + (n === LEVEL ? 0 : stateDev(P, from !== n ? from : '') + stateDev(P, n));
    return r4(n !== LEVEL && Array.isArray(P[LEVEL].lr) ? x + P[LEVEL].lr[0] * stateLogN(P, n, counted) : x);
  }
  // The readers' scale (docs/LEARNING.md "The player state"). Every reader of the ability (the draw against
  // the photos' difficulty, the aim, typed questions, the fallback card, the level shown, the boards, the achievements, the
  // admin, the sheet's stats) reads the photo ratings' scale, where today's Elo lives. The state's value x reads there as
  // t0 + (x - c) / k: c the model's pooled root, t0 the subject's typical level on that scale today, k the factor of the
  // model's logits over the photo ratings' (the corals' photo memory: 1.17; 1 without one). A typical player (x = c)
  // reads as the typical level of today. sc: [c, t0, k], kept in the global level's record when the state scores it
  // (stateScore), so a record and its readers never need the model; none: the identity.
  const stateSc = M => [M.c, M.sc && isFinite(M.sc.t0) ? M.sc.t0 : M.c, M.sc && M.sc.k > 0 ? M.sc.k : 1];
  const scOk = sc => Array.isArray(sc) && sc.length === 3 && sc.every(x => typeof x === 'number' && isFinite(x)) && sc[2] > 0;
  const stateLv = (sc, x) => (scOk(sc) ? r4(sc[1] + (x - sc[0]) / sc[2]) : x);
  // A unit's ability under the state, on the readers' scale.
  const stateAb = (P, n, from, counted) => stateLv(P[LEVEL].sc, stateTh(P, n, from, counted));
  // The level shown (progress.js eloLine, the leaderboards, the Elo achievements, the admin's Elo): Elo-type points of a
  // level th on the readers' scale. Today's: B + E th. A record on the state (sc, its t0) shows P points per logit
  // around t0 instead (400 / ln 10, the Elo's own logistic convention: 1 logit = 174 points), so a typical player
  // shows what a typical player shows today, B + E t0. The corals' state logits are k of those logits (stateLv), so
  // 174 / 1.17 = 148 points per logit of their state.
  const ELO_SHOW = {B: 1000, E: 200, P: 400 / Math.LN10};
  const eloShow = (th, sc) =>
    typeof th !== 'number' || !isFinite(th)
      ? '–'
      : Math.round(scOk(sc) ? ELO_SHOW.B + ELO_SHOW.E * sc[1] + ELO_SHOW.P * (th - sc[1]) : ELO_SHOW.B + ELO_SHOW.E * th);
  // The Level board's gate (REE-441; Pierre, 2026-12-10 07:59 «le classement par niveau, ça serait bien que ça soit par
  // défaut», 09:54 «ok» to the width gate with a provisional coverage floor; the studies docs/reviews/2026-12-10-ree414-*.md).
  // A player enters when the 90% interval of their level, read on the one common scale (the expected success on a
  // reference draw of the subject, in points), is at most D wide; leaves above R times D; and, provisionally, has opened
  // FLOOR of the subject's units (dropped once the engine predicts a level on unopened units: REE-443).
  const LEVEL_GATE = {D: 20, R: 1.25, Z: 1.6449, FLOOR: 0.25};
  // B, the curve of that common scale for a served model M over the subject's end units (their ids, in the form the
  // model's nodes are in): the expected success on the reference draw of a player known by their root alone, every unit
  // deviation unknown. The reference draw weighs each unit equally, and within a unit (a model with a species level: the
  // corals) each of its species' nodes equally; the question is the standard one (guess 0), and what the model leaves
  // unread of it (the format, a photo's memory and its pooled difficulty) is folded into the chance by the
  // logistic-normal approximation (ST_LN), as the state reads a question (stateChance). The studies' own reference
  // (tools/studies/ree414/replay.js, ref-1) draws the same by Monte Carlo, with the observations' own weights within a
  // unit and without the photo level's spread; this one is closed-form so the sheet can serve it, and
  // tests/levelgate.test.js holds it to a Monte Carlo draw of its own cells.
  // Returns the function root a (the model's logits) -> a share, 0 to 1.
  function levelRef(M, units) {
    const lv = id => ((M && M.b) || []).find(L => L && L.id === id),
      LU = lv('unit'),
      LS = lv('species'),
      node = (L, k) => (L && L.nodes && Array.isArray(L.nodes[k]) ? L.nodes[k] : [0, L ? L.sd * L.sd : 0]),
      spread = L => (L && L.sd > 0 ? L.sd * L.sd : 0),
      p = (M && M.p) || {},
      vFixed = spread(lv('fmt')) + spread(lv('photo')) + (Array.isArray(p.photo) ? p.photo[0] * p.photo[0] : 0),
      vu = Array.isArray(p.unit) ? p.unit[0] * p.unit[0] : 0,
      genus = u => String(u).split(':').pop(),
      sp = LS && LS.nodes ? Object.keys(LS.nodes) : [],
      cells = [];
    (units || []).forEach(u => {
      const nu = node(LU, u),
        mine = sp.filter(k => k.split(' ')[0] === genus(u));
      if (!mine.length) return cells.push([(LU ? LU.sign : 0) * nu[0], vu + nu[1], 1 / units.length]);
      mine.forEach(k => {
        const ns = node(LS, k);
        cells.push([(LU ? LU.sign : 0) * nu[0] + LS.sign * ns[0], vu + nu[1] + ns[1], 1 / units.length / mine.length]);
      });
    });
    return a => cells.reduce((t, [m, v, w]) => t + w * sigm((a + m) / Math.sqrt(1 + ST_LN * (vFixed + v))), 0);
  }
  // The width of a level record's 90% interval on that scale, in points of expected success: the root's [mean, variance]
  // (st) through B. null for a record with no state.
  const levelWidth = (B, st) =>
    Array.isArray(st) && st.length >= 2 && isFinite(st[0]) && st[1] >= 0
      ? 100 * (B(st[0] + LEVEL_GATE.Z * Math.sqrt(st[1])) - B(st[0] - LEVEL_GATE.Z * Math.sqrt(st[1])))
      : null;
  // The units of units that a player's progress P holds a part of their own for (they have answered it: st on its record).
  const levelOpened = (P, units) => (units || []).filter(u => Array.isArray(((P || {})[u] || {}).st)).length;
  // Whether the Level board lists a player: the width at most D (at most R times D for a player already listed), with
  // at least FLOOR of the units opened. width null (no state): no.
  const levelAdmit = (width, opened, total, was) =>
    width !== null && total > 0 && opened >= LEVEL_GATE.FLOOR * total && width <= LEVEL_GATE.D * (was ? LEVEL_GATE.R : 1);
  // The key of a photo's memory (st.ph): its observation (a colony, an iNaturalist observation: the photo record's o, an
  // iNaturalist address as i + its number), else the photo itself, as the draw counts a colony seen (model.js colonyMem).
  function obsKey(o, f) {
    const x = String(o || '');
    const m = /inaturalist\.org\/observations\/(\d+)/.exec(x);
    return m ? 'i' + m[1] : x || String(f || '');
  }
  // A question's pooled node at each level a served model may hold (st.keys; the offline fit's levels, PR 5's prep): fmt its
  // format (fmtOf), unit the unit asked, species the binomial of its photos' confirmed taxon (stateTaxon: the first photo
  // confirmed down to a species; the corals' species level). A model reads the levels it has; the others are left unread.
  const binomOf = x => (/^[A-Z][a-z-]+ [a-z][a-z.-]*( |$)/.test(String(x || '')) ? String(x).split(' ').slice(0, 2).join(' ') : '');
  // A photo record's taxon as the state reads it, at every rank: its ct, the deepest taxon confirmed on its observation
  // along its t's line (docs/decisions/2026-12-09-taxon-counts-when-confirmed.md; tools/fetch_local.py ct_of: Research
  // Grade at it, two people's current identifications at or below it, or the trusted expert's with nobody disagreeing; a
  // FishBase photo its own t), so every level below ct (a species under a genus confirmed alone) is left unread. A record
  // without ct, or whose ct is not t or a taxon t's name starts with, reads nothing beyond its unit: the floor the game's
  // acceptance guarantees. Every reader of a photo's taxon goes through here: the game's question (stateQuestion), the
  // replays' photo map (statePhotoMap), the fit's prep.
  const stateTaxon = p => {
    const t = p && typeof p.t === 'string' ? p.t : '',
      ct = p && typeof p.ct === 'string' ? p.ct : '';
    return ct && (ct === t || t.startsWith(ct + ' ')) ? ct : '';
  };
  // photo: the photos shown as one node (shown: their files), a photo alone itself, the set a question shows together
  // one node of its own, sorted and joined: one set of parameters for what is shown (the offline fit's photo level).
  function stateKeys(t, fmt, taxa, shown) {
    const sp = (taxa || []).map(binomOf).filter(Boolean)[0] || '',
      ph = (shown || [])
        .filter(f => typeof f === 'string' && f)
        .sort()
        .join(' ');
    return {fmt: String(fmt || ''), unit: String(t || ''), ...(sp ? {species: sp} : {}), ...(ph ? {photo: ph} : {})};
  }
  // A photo's descriptors as a pooled level's prior reads them (docs/reviews/2026-12-11-photo-prior-part.md; the
  // offline fit's columns, which its loader reads through here): {column: value} from its record's own fields. ease: its
  // judged ease 1 to 5 (e), counted against; one column per value of each of the seven judged tags (jt, in the code's
  // order: judging/GRID.md), of its view (vw) and of its quality (ql) where a record names them; cropped: 1 when it is a
  // crop of its original (cr). A record with none of these fields describes nothing: {}.
  const ST_TAGS = ['pose', 'whole', 'light', 'colour', 'clarity', 'size', 'count'];
  function statePhotoDesc(p) {
    const out = {};
    if (!isObj(p)) return out;
    const e = Number(p.e),
      jt = typeof p.jt === 'string' ? p.jt : '',
      tag = (k, v) => {
        if (/^[a-z0-9]+$/i.test(v)) out[k + '=' + v] = 1;
      };
    if (e >= 1 && e <= 5) out.ease = -e;
    if (jt.length >= ST_TAGS.length) ST_TAGS.forEach((t, i) => tag(t, jt[i]));
    if (typeof p.vw === 'string') tag('view', p.vw);
    if (p.ql >= 1 && p.ql <= 3) tag('quality', String(p.ql));
    if (Object.keys(out).length) out.cropped = p.cr ? 1 : 0;
    return out;
  }
  // The descriptor fields of a photo record, alone (what a replay's photo map keeps of it: statePhotoMap), null when it
  // has none.
  const ST_DESC = ['e', 'jt', 'cr', 'vw', 'ql'];
  function statePhotoRec(p) {
    if (!isObj(p) || !['e', 'jt', 'vw', 'ql'].some(k => p[k] !== undefined && p[k] !== null && p[k] !== '')) return null;
    const out = {};
    ST_DESC.forEach(k => {
      if (p[k] !== undefined && p[k] !== null && p[k] !== '') out[k] = k === 'cr' ? 1 : p[k];
    });
    return out;
  }
  // The descriptors of a question from its photos' records (seen): {z: each column's mean over the photos shown, a photo
  // that describes nothing counting 0; k: the share of the photos shown that describe something}. A level's prior takes
  // w . z less k times its unit's centre (stateParts), so a photo without a descriptor falls back to its unit.
  function stateDesc(seen) {
    const L = Array.isArray(seen) ? seen : [],
      z = {};
    let n = 0;
    L.forEach(p => {
      const d = statePhotoDesc(p);
      if (!Object.keys(d).length) return;
      n++;
      Object.keys(d).forEach(c => (z[c] = (z[c] || 0) + d[c] / L.length));
    });
    return {z, k: L.length ? n / L.length : 0};
  }
  // Where a pooled node its level does not hold starts, its mean: 0, its parent's value. A level with a descriptor prior
  // (L.w: {column: weight}, fitted; L.c: {unit: the weights times the mean descriptors of that unit's photos}) starts it
  // at what the descriptors of the photos shown give, centred on the unit asked: a photo is placed among its unit's
  // photos, never the unit among the others. No served model carries such a level yet.
  function statePrior(L, st) {
    if (!isObj(L.w) || !isObj(st.desc) || !isObj(st.desc.z)) return 0;
    const u = (st.keys || {}).unit,
      c = isObj(L.c) && typeof u === 'string' && Object.prototype.hasOwnProperty.call(L.c, u) ? Number(L.c[u]) || 0 : 0,
      m = Object.keys(st.desc.z).reduce(
        (s, k) => s + (Object.prototype.hasOwnProperty.call(L.w, k) ? Number(L.w[k]) || 0 : 0) * st.desc.z[k],
        0
      );
    return r4(m - (Number(st.desc.k) || 0) * c);
  }
  // Whether a model has a level with a descriptor prior: only then does a question carry its photos' descriptors.
  const statePriored = M => isObj(M) && Array.isArray(M.b) && M.b.some(L => isObj(L) && isObj(L.w));
  // The state's inputs of a question the game asks (scoreInputs, model.js stateQ): the served model M, its keys, the
  // observations it shows (obsKey of each photo seen: {f, o, t, cs}), its photos' descriptors when a level of the model
  // reads them (stateDesc, statePriored), the player's first-launch answer c; the pooled side read as served (fix).
  const stateQuestion = (M, t, fmt, seen, c) => ({
    M,
    keys: stateKeys(
      t,
      fmt,
      (seen || []).map(stateTaxon),
      (seen || []).map(p => p && p.f)
    ),
    ph: [...new Set((seen || []).map(p => obsKey(p && p.o, p && p.f)))],
    ...(statePriored(M) ? {desc: stateDesc(seen)} : {}),
    c: String(c || ''),
    fix: true
  });
  // A memory part read at the player's answer `now`: gone back toward 0 and the memory's spread by the answers since
  // it last moved. make: kept in sm, as read.
  function stateMem(sm, k, [sd, rate], now, make) {
    const v0 = sd * sd,
      x = Array.isArray(sm[k]) ? sm[k] : null,
      f = x && rate > 0 ? Math.exp(-rate * Math.max(0, now - (Number(x[2]) || 0))) : 1,
      part = !x ? [0, v0, now] : f < 1 ? [x[0] * f, v0 + (x[1] - v0) * f * f, now] : [x[0], x[1], now];
    if (make) sm[k] = part;
    return part;
  }
  // The memory keys of a question: each once, a name an object can hold as its own.
  const stateMemKeys = ph => [...new Set((Array.isArray(ph) ? ph : []).filter(k => typeof k === 'string' && k && k !== '__proto__'))];
  // Where the root starts, [mean, variance]: the first-launch answer's prior (M.pr; Pierre, 2026-12-08: a different
  // level per answer, always with a wide uncertainty), else the pooled mean with the root's spread.
  function stateRoot(M, c) {
    const x = isObj(M.pr) && typeof c === 'string' && Object.prototype.hasOwnProperty.call(M.pr, c) ? M.pr[c] : null;
    return Array.isArray(x) && x.length === 2 && x.every(v => typeof v === 'number' && isFinite(v)) && x[1] > 0
      ? [x[0], x[1]]
      : [M.c, M.p.root[0] * M.p.root[0]];
  }
  // The parts of a question on unit t for the player's records P: [[part, weight, noise, fixed]], the weight signed (a
  // difficulty counts against). st: {M, keys: the
  // pooled node of the question at each level ({level id: key}; a level without one is left out), ph: its memory keys
  // (the photos or the observation shown; read only by a model with a photo memory), desc: its photos' descriptors
  // (stateDesc; read only by a level with a descriptor prior, statePrior), c: the player's first-launch answer
  // in force (the root's start, M.pr, when the root is made), fix: the pooled
  // parts are read with their uncertainty and never moved (a device reads what the sheet serves)}. make: a part met
  // for the first time is kept (in the record, in the level's nodes); without it nothing is written. counted: 1 when
  // the records' counts already hold this answer (scoreAnswer counts it first), so the practice curve reads the
  // answers before it. obs: the answer's own observations beside right or wrong (stateObs; none: the chance alone),
  // whose parts the time block adds (stateTime). The parts of the time block carry their loadings on obs fifth.
  function stateParts(st, P, t, from, make, counted = 0, obs = []) {
    const M = st.M,
      at = (o, k, x0) => (Array.isArray(o[k]) ? o[k] : make ? (o[k] = x0) : x0),
      rec = n => (make ? (P[n] = P[n] || {}) : P[n] || {}),
      // cov: a model that keeps covariances (stateCov) names the parts that have one, sixth
      cov = stateCov(M),
      own = (n, x0, q) => [at(rec(n), 'st', x0), 1, q || 0, false, ...(cov ? [undefined, n] : [])],
      unit = () => [0, M.p.unit[0] * M.p.unit[0]],
      before = n => stateLogN(P, n, counted),
      parts = [own(LEVEL, stateRoot(M, st.c), M.p.root[1])],
      rate = stateRate(M, P[LEVEL], make);
    if (from && from !== t && Array.isArray((P[from] || {}).st)) parts.push(own(from, unit(), M.p.unit[1]));
    parts.push(own(t, unit(), M.p.unit[1]));
    if (rate) parts.push([rate, before(t), 0, !M.p.rate[1], ...(cov ? [undefined, ST_RATE] : [])]);
    const ph = Array.isArray(M.p.photo) ? stateMemKeys(st.ph) : [];
    if (ph.length) {
      const G = P[LEVEL] || {},
        sm = isObj(G.sm) ? G.sm : make && P[LEVEL] ? (P[LEVEL].sm = {}) : {},
        now = Math.max(0, (G.ok || 0) + (G.ko || 0) - counted);
      ph.forEach(k => parts.push([stateMem(sm, k, M.p.photo, now, make), 1 / ph.length, 0, false]));
    }
    if (M.prac) parts.push([[M.prac[0] * before(LEVEL) + M.prac[1] * before(t), 0], 1, 0, true]);
    (M.b || []).forEach(L => {
      const k = (st.keys || {})[L.id];
      if (typeof k !== 'string' || !k) return;
      parts.push([at(st.fix ? {[k]: L.nodes[k]} : L.nodes, k, [statePrior(L, st), L.sd * L.sd]), L.sign, st.fix ? 0 : L.q || 0, !!st.fix]);
    });
    if (isObj(M.t))
      stateTime(
        M.t,
        st,
        parts,
        Array.isArray(obs) ? obs : [],
        (k, x0) => at(rec(LEVEL), k, x0),
        (L, k) => at(st.fix ? {[k]: L.nodes[k]} : L.nodes, k, [0, L.sd * L.sd])
      );
    return parts;
  }
  // Whether the state's chance of a question holds its format (REE-472): the model has a pooled level on the format (an
  // M.b level of id fmt, stateKeys' fmt key) and the question a key on it, which stateParts then reads. The sheet's
  // format offsets were fitted on the Elo's expectation, which holds no format, so the full prediction adds them only where
  // this is false (scoreLog b, holdE).
  const stateFmt = st =>
    !!st &&
    isObj(st.M) &&
    Array.isArray(st.M.b) &&
    st.M.b.some(L => isObj(L) && L.id === 'fmt') &&
    typeof (st.keys || {}).fmt === 'string' &&
    !!st.keys.fmt;
  // The time block of a model (M.t; REE-406, docs/decisions/2026-12-08-response-time-in-the-state.md): an answer is
  // observed twice, right or wrong and its seconds (or its enlarging mark), each with its own likelihood, both reading the
  // same eta (docs/reviews/2026-12-08-response-time-dimension.md section 3, the offline fit's timefit.py step):
  //   seconds   log seconds = mu(format cell, outcome) + pace + intensity(unit) + intensity(photos) - L(outcome) eta
  //             + noise, Huber's density of scale sigma
  //   enlarged  logit P(enlarged) = base + habit + propensity(photos) - gamma (eta - eta_mean)
  // M.t: {sigma, cells: {format cell (fmtCell): [mean log seconds of a right answer, of a wrong one]} (a null mean: the
  // subject's, cell0), cell0: [right, wrong], pace: [spread, noise per timed answer], b: [{id: 'unit' | 'photo', sd,
  // nodes: {key: [mean, variance]}}] the time intensities switched on, enl: {base, eta, habit: [spread, noise per marked
  // answer], b: [{id: 'photo', sd, nodes}] the photos' propensity} when the enlarging side can tell, link: {R: L_right,
  // W: L_wrong, X: kappa, E: gamma, EX: kappa_e} the sizes of the links the fit switched on, decided: {R, W, E} the
  // decision that lets a player-side link move the ability}. Without sigma, no seconds are read; without enl, no mark.
  // The links (stateLink): a link absent, off or not a number is exactly 0. A link of the player's side (R, W, E: the
  // seconds or the mark moving the ability) stays 0, even when the fit records it on, until the served model names the
  // decision that switches it on (decided: its source, who and when, as text): a player-side link goes back to Pierre
  // before anything switches it on (the decision record above). The pooled side's (X, EX: a time intensity or an
  // enlarging propensity counting as difficulty) are read as the fit switches them on.
  const ST_SIDE = ['R', 'W', 'E'];
  function stateLink(T, id) {
    const x = isObj(T.link) && Object.prototype.hasOwnProperty.call(T.link, id) ? T.link[id] : 0,
      ok = !ST_SIDE.includes(id) || (isObj(T.decided) && typeof T.decided[id] === 'string' && !!T.decided[id].trim());
    return typeof x === 'number' && isFinite(x) && ok ? x : 0;
  }
  // The answer's own observations beside right or wrong, from the model M and the question's state inputs st ({cell: its
  // format cell, zm: 1 a photo enlarged before the answer, 0 none, fs: the photo files shown}) and q (ok, sec, k, timed):
  // [{y, base, s2, L}] the seconds, read in log tenths as logged (rtTenths), for a name chosen with no photo enlarged
  // (a typed answer's seconds hold the typing, an enlarged one's the time enlarged: neither is read as time); [{y, base,
  // L, mark: true}] the enlarging mark when it is logged and the model has an enlarging side. None without a time block.
  // The weight of today's response time (rtWeight) is the Elo's only: nothing of it reaches the state.
  function stateObs(M, st, q) {
    const T = M && isObj(M.t) ? M.t : null,
      out = [];
    if (!T || !st || !q) return out;
    const fin = x => typeof x === 'number' && isFinite(x),
      E = isObj(T.enl) ? T.enl : null,
      zm = st.zm === 0 || st.zm === 1 ? st.zm : null,
      x = q.timed === false || zm === 1 ? 0 : rtTenths(q.sec, q.k);
    if (x > 0 && fin(T.sigma) && T.sigma > 0 && Array.isArray(T.pace) && Array.isArray(T.cell0)) {
      const i = q.ok ? 0 : 1,
        c =
          isObj(T.cells) && Object.prototype.hasOwnProperty.call(T.cells, st.cell) && Array.isArray(T.cells[st.cell])
            ? T.cells[st.cell]
            : [];
      out.push({y: Math.log(x / 10), base: fin(c[i]) ? c[i] : T.cell0[i], s2: T.sigma * T.sigma, L: stateLink(T, q.ok ? 'R' : 'W')});
    }
    if (zm !== null && E && fin(E.base) && fin(E.eta) && Array.isArray(E.habit)) {
      const L = stateLink(T, 'E');
      out.push({y: zm, base: E.base + L * E.eta, L, mark: true});
    }
    return out;
  }
  // The time block's parts of a question, added to its parts (stateParts) in the fit's order: each part of eta loads -L
  // on the seconds and -gamma on the mark; the player's pace (the global level's tp: [mean, variance], log seconds) on a
  // timed answer, the habit (zh, in logits) on a marked one, each made at 0 with its spread and taking its noise per
  // answer it reads (the answer clock, rule L1); the pooled nodes of each side, the unit asked (st.keys.unit) or each
  // photo shown (st.fs, each 1 over their number), on the observation they predict, and in eta as a difficulty times
  // kappa (none while kappa is 0 and the observation is not read). lv: a field of the global level's record; node: a
  // pooled node, read as stateParts reads the levels (st.fix).
  function stateTime(T, st, parts, obs, lv, node) {
    const it = obs.findIndex(o => !o.mark),
      im = obs.findIndex(o => o.mark),
      E = isObj(T.enl) ? T.enl : null,
      ld = (j, a) => obs.map((o, i) => (i === j ? a : 0)),
      side = (B, j, kap) =>
        (Array.isArray(B) ? B : []).forEach(L => {
          if (!isObj(L) || !isObj(L.nodes) || !(L.sd > 0)) return;
          const ks = L.id === 'unit' ? stateMemKeys([(st.keys || {}).unit]) : L.id === 'photo' ? stateMemKeys(st.fs) : [];
          ks.forEach(k => parts.push([node(L, k), -kap / ks.length, 0, !!st.fix, ld(j, 1 / ks.length)]));
        });
    if (obs.length) parts.forEach(p => (p[4] = obs.map(o => -o.L * p[1])));
    if (it >= 0) parts.push([lv('tp', [0, T.pace[0] * T.pace[0]]), 0, T.pace[1] || 0, false, ld(it, 1)]);
    const kap = stateLink(T, 'X');
    if (it >= 0 || kap) side(T.b, it, kap);
    if (!E) return;
    if (im >= 0) parts.push([lv('zh', [0, E.habit[0] * E.habit[0]]), 0, E.habit[1] || 0, false, ld(im, 1)]);
    const kape = stateLink(T, 'EX');
    if (im >= 0 || kape) side(E.b, im, kape);
  }
  // The sum m and the uncertainty V of a question's parts, each part's process noise in, each by its weight.
  const stateEta = parts => parts.reduce((o, [x, sg, q]) => ({m: o.m + sg * x[0], V: o.V + sg * sg * x[1] + sg * sg * q}), {m: 0, V: 0});
  // The chance of a right answer at sum m with uncertainty V.
  const stateChance = (m, V, g, R = 1) => g + (1 - g) * R * sigm(m / Math.sqrt(1 + ST_LN * V));
  // One answer on its parts, moved in place (a fixed part stays). Returns {e: the chance before the answer, m, V}.
  // w: what the answer weighs: the answer counts as w of one, its surprise and its information both times w (a weighted
  // likelihood); 1 by default. The room left for the response time's own part (REE-406), which gives it (stateScore).
  // obs: the answer's other observations (stateObs: its seconds, its enlarging mark), each part's loadings on them its
  // fifth entry (stateParts). None: the update above, byte for byte. With them, one joint update of every part:
  //   D A (I - M B) g, the variances losing diag(D A M A' D), B = A' D A, M = W^1/2 (I + W^1/2 B W^1/2)^-1 W^1/2,
  // D the parts' variances (their noise in), A their loadings (the answer's first: their sign), W the informations and g
  // the surprises, each read before the answer. The seconds' surprise is Huber's (its tails clipped at ST_HUBER times
  // the prediction's spread), their information 1 / sigma^2; the mark's is a logistic one's. When no part loads on two
  // observations (every link at 0) the update splits into one per observation, the answer's being the one above, byte
  // for byte. In the joint update, and on the parts of another observation, a variance keeps ST_VMIN at least (the
  // fit's floor). Returns {e, m, V} and, with observations, o: [[the prediction, its variance]] of each.
  // rd: how the parts are rounded when kept (4 decimals; 8 under a model with a learning rate, r8).
  const ST_HUBER = 1.345;
  const ST_VMIN = 1e-4;
  // The surprise gr and the information h of an answer whose parts sum to m. V: read at the chance averaged over the sum's
  // uncertainty V, the one stateChance predicts, instead of at the sum's mean (stateStepCov); 0: at the mean.
  function stateBits(m, ok, g, R, w, V = 0) {
    const k = 1 / Math.sqrt(1 + ST_LN * V),
      s = sigm(k * m),
      p = Math.min(1 - 1e-9, Math.max(1e-9, g + (1 - g) * R * s)),
      d1 = k * (1 - g) * R * s * (1 - s);
    return {gr: (w * (((ok ? 1 : 0) - p) * d1)) / (p * (1 - p)), h: (w * (d1 * d1)) / (p * (1 - p))};
  }
  function stateStep(parts, ok, g, R = 1, w = 1, obs, rd = r4) {
    const {m, V} = stateEta(parts),
      {gr, h} = stateBits(m, ok, g, R, w),
      den = 1 + V * h,
      O = Array.isArray(obs) ? obs : [];
    if (!O.length) {
      parts.forEach(([x, sg, q, fix]) => {
        if (fix) return;
        const v = x[1] + q;
        x[0] = rd(x[0] + (sg * v * gr) / den);
        x[1] = rd(v - (sg * sg * v * v * h) / den);
      });
      return {e: stateChance(m, V, g, R), m, V};
    }
    const n = O.length + 1,
      A = parts.map(x => [x[1], ...O.map((o, j) => (Array.isArray(x[4]) && x[4][j]) || 0)]),
      D = parts.map(x => x[0][1] + x[2]);
    // each observation's prediction, its variance, surprise and information
    const so = O.map((o, j) => {
      let pr = o.base,
        S = o.mark ? 0 : o.s2;
      parts.forEach((x, i) => {
        const a = A[i][j + 1];
        if (!a) return;
        pr += a * x[0][0];
        S += a * a * D[i];
      });
      if (o.mark) {
        const pe = Math.min(1 - 1e-9, Math.max(1e-9, sigm(pr)));
        return {pr, S, g: o.y - pe, h: pe * (1 - pe)};
      }
      const u = (o.y - pr) / Math.sqrt(S);
      return {pr, S, g: (Math.max(-ST_HUBER, Math.min(ST_HUBER, u)) * Math.sqrt(S)) / o.s2, h: 1 / o.s2};
    });
    const G = [gr, ...so.map(x => x.g)],
      H = [h, ...so.map(x => x.h)],
      B = G.map((_, j) => G.map((_, l) => A.reduce((t, a, i) => t + a[j] * a[l] * D[i], 0)));
    if (!A.some(a => a.filter(x => x !== 0).length > 1)) {
      parts.forEach((x, i) => {
        if (x[3]) return;
        const v = D[i],
          j = A[i].findIndex((a, k) => k > 0 && a !== 0);
        if (j < 0) {
          x[0][0] = rd(x[0][0] + (x[1] * v * gr) / den);
          x[0][1] = rd(v - (x[1] * x[1] * v * v * h) / den);
          return;
        }
        const a = A[i][j],
          dj = 1 + H[j] * B[j][j];
        x[0][0] = rd(x[0][0] + (a * v * G[j]) / dj);
        x[0][1] = rd(Math.max(ST_VMIN, v - (a * a * v * v * H[j]) / dj));
      });
    } else {
      const Mx = stateGain(B, H),
        BG = B.map(row => row.reduce((t, b, l) => t + b * G[l], 0)),
        c = G.map((gj, j) => gj - Mx[j].reduce((t, x, l) => t + x * BG[l], 0));
      parts.forEach((x, i) => {
        if (x[3]) return;
        const v = D[i],
          a = A[i];
        let dm = 0,
          dv = 0;
        for (let j = 0; j < n; j++) {
          dm += a[j] * c[j];
          for (let l = 0; l < n; l++) dv += a[j] * a[l] * Mx[j][l];
        }
        x[0][0] = rd(x[0][0] + v * dm);
        x[0][1] = rd(Math.max(ST_VMIN, v - v * v * dv));
      });
    }
    return {e: stateChance(m, V, g, R), m, V, o: so.map(x => [x.pr, x.S])};
  }
  // The covariances a model may keep (M.cov: 1; REE-474, docs/reviews/2026-12-22-learning-rate-test.md sections 6 and 7; no
  // served model asks for them, and serving them is not decided). An answer reads the level and a unit together, so the
  // two pull against each other: what one gains the other may owe. The update above forgets it, and the level then reads
  // surer than it is while few units are open. Kept, as co on the records:
  //   the global level's [covariance of the level and the rate]; each unit's [with the level, with the rate].
  // Two units share only what both share with the level and the rate, so their covariance is read from those and not kept:
  // exact for units asked one at a time under a level with no noise. Not kept, taken as none: what a unit and the unit it
  // starts from owe each other beyond that, the photo memory's with anything, the pooled side's with the player's. One
  // answer then moves every unit the player has answered, not only the one asked. A model whose response time or
  // enlarging mark is linked to the ability (stateLink) keeps none: that joint update is the one above.
  const ST_RATE = '~lr';
  const stateCov = M => M.cov === 1 && !(isObj(M.t) && ['R', 'W', 'X', 'E', 'EX'].some(id => stateLink(M.t, id)));
  const stateCo = (P, n) => (Array.isArray((P[n] || {}).co) ? P[n].co : [0, 0]);
  // The parts of eta of a question under such a model, with what they share: {m, V: the variance of their sum, ha, hr: the
  // covariance of that sum with the level and with the rate, hu: with each unit asked, of(n): with a unit not asked}.
  function stateShared(P, parts) {
    const {m, V: V0} = stateEta(parts),
      level = parts.find(x => x[5] === LEVEL),
      rate = parts.find(x => x[5] === ST_RATE),
      units = parts.filter(x => x[5] !== undefined && x !== level && x !== rate),
      A = level[0][1] + level[2],
      L = rate ? rate[1] : 0,
      B = rate ? rate[0][1] : 0,
      c = B > 0 ? stateCo(P, LEVEL)[0] : 0,
      det = A * B - c * c,
      both = B > 0 && det > 1e-9 * A * B,
      co = units.map(x => stateCo(P, x[5])),
      sa = co.reduce((t, x) => t + x[0], 0),
      sr = co.reduce((t, x) => t + x[1], 0),
      // what a unit shares with a sum of units, through the level and the rate
      via = ([a, r], [u, v]) => (both ? (a * (B * u - c * v) + r * (A * v - c * u)) / det : (a * u) / A),
      of = x => x[0] + L * x[1] + via(x, [sa, sr]),
      hu = units.map((x, i) => x[0][1] + x[2] + of(co[i]) - via(co[i], co[i]));
    let V = V0 + 2 * (L * c + sa + L * sr);
    units.forEach((x, i) => (V += via(co[i], [sa, sr]) - via(co[i], co[i])));
    return {m, V, level, rate, units, co, c, ha: A + L * c + sa, hr: c + L * B + sr, hu, of: n => of(stateCo(P, n))};
  }
  // The sum m and the uncertainty V of a question's parts under model M: stateEta's, with what they share when M keeps it.
  const stateSum = (M, P, parts) => (stateCov(M) ? stateShared(P, parts) : stateEta(parts));
  // One answer under such a model, on the records P its parts come from. The surprise gr and the information h are those of
  // the chance the state predicts, averaged over the parts' uncertainty (the note's section 8.1): a part whose covariance
  // with the sum is k moves by k gr and loses k^2 h of its variance. No damping by 1 + V h: the average holds it already.
  // At V = 0 it is stateStep's. The time block's parts, on their own observations, take stateStep's.
  function stateStepCov(P, parts, ok, g, R = 1, w = 1, obs) {
    const eta = parts.filter(x => x[5] !== undefined || x[1]),
      S = stateShared(P, eta),
      {gr, h} = stateBits(S.m, ok, g, R, w, S.V),
      up = (x, k) => (x[0] = r8(x[0] + k * gr)),
      // the units not asked, read before anything moves
      others = Object.keys(P)
        .filter(n => n !== LEVEL && Array.isArray((P[n] || {}).co) && Array.isArray(P[n].st) && !S.units.some(x => x[5] === n))
        .map(n => [P[n].st, 0, P[n].co, S.of(n), n]),
      share = (co, k) => [r8(co[0] - k * S.ha * h), S.rate && !S.rate[3] ? r8(co[1] - k * S.hr * h) : 0];
    [...S.units.map((x, i) => [x[0], x[2], S.co[i], S.hu[i], x[5]]), ...others].forEach(([x, q, co, k, n]) => {
      up(x, k);
      x[1] = r8(x[1] + q - k * k * h);
      P[n].co = share(co, k);
    });
    eta.forEach(x => {
      if (x[3] || x[5] !== undefined) return;
      const v = x[0][1] + x[2];
      up(x[0], x[1] * v);
      x[0][1] = r8(v - x[1] * x[1] * v * v * h);
    });
    if (S.rate && !S.rate[3]) {
      up(S.rate[0], S.hr);
      S.rate[0][1] = r8(S.rate[0][1] - S.hr * S.hr * h);
    }
    up(S.level[0], S.ha);
    S.level[0][1] = r8(S.level[0][1] + S.level[2] - S.ha * S.ha * h);
    P[LEVEL].co = [S.rate && !S.rate[3] ? r8(S.c - S.ha * S.hr * h) : 0];
    const O =
      Array.isArray(obs) && obs.length
        ? stateStep(
            parts.filter(x => !eta.includes(x)),
            ok,
            g,
            R,
            w,
            obs,
            r8
          ).o
        : undefined;
    return {e: stateChance(S.m, S.V, g, R), m: S.m, V: S.V, ...(O ? {o: O} : {})};
  }
  // M = W^1/2 (I + W^1/2 B W^1/2)^-1 W^1/2 for the informations H (W = diag H): the matrix inside is symmetric and
  // positive definite, so Gauss-Jordan needs no pivoting.
  function stateGain(B, H) {
    const n = H.length,
      r = H.map(Math.sqrt),
      K = B.map((row, j) => [...row.map((b, l) => (j === l ? 1 : 0) + r[j] * b * r[l]), ...row.map((b, l) => (j === l ? 1 : 0))]);
    for (let c = 0; c < n; c++) {
      const pv = K[c][c];
      for (let l = 0; l < 2 * n; l++) K[c][l] /= pv;
      for (let j = 0; j < n; j++) {
        if (j === c) continue;
        const f = K[j][c];
        for (let l = 0; l < 2 * n; l++) K[j][l] -= f * K[c][l];
      }
    }
    return K.map((row, j) => row.slice(n).map((x, l) => r[j] * x * r[l]));
  }
  // The computed guess (REE-395, the engine rewrite's PR 7; docs/decisions/2026-12-09-computed-guess-switched-off.md): the
  // guess part g of the state's chance, from what the player could not rule out among the alternatives offered, in place
  // of 1 / the plausible choices (model.js plausibleK). A question asks for a unit and offers alternatives, names or
  // photos (a Find the X's tiles), each standing for a unit (q.chs: the units offered). Pierre, 2026-12-09 13:09 Manila:
  // «le moteur ne devrait pas partir du principe qu'on cherche à trouver des noms à partir de photos. On veut apprendre
  // des concepts/unités, et il y a plusieurs manières de le faire, incluant des formats avec juste des photos». A player
  // who does not recognise the unit picks at random among the key and the alternatives they could not rule out, each of
  // unit b kept with its own chance q(t, b) (S5 section 4.3, the Nedelsky rule): g = E[1 / (1 + N)], N the number kept
  // (a Poisson binomial). One pair table for every format: a tile of unit b tapped when t was asked is a confusion of t
  // and b as a name b chosen is. Read only from a model that carries the block M.gs; without it, or with no wrong
  // alternative offered, g stays 1 / k (null here). A name typed has none.
  // M.gs: {q: {t: {b: q}} the directed pairs the offline fit estimated (key t asked, b offered), q0: {look, form, far,
  // all} the rate of each class of pair, u: {unit: [its look-alikes, its forms]} the units' descriptors, and the format
  // parts the fit's acceptance switched on (none: pooled across the formats; Pierre, 13:11, on a tile tapped against a
  // name chosen: «Pas exactement.... C'est pas forcément les mêmes mécanismes d'apprentissages et de reconnaissances»):
  // f: {format: m} a format's factor on every pair's rate (at most 1), qf: {format: {t: {b: q}}} a pair's own rate on a
  // format (its shared rate with a deviation whose spread the fit estimates), r: {format: 1} a format whose pairs read
  // the other way round (b asked, t offered)}. A pair
  // the fit holds no estimate for takes its class's rate: look when either unit lists the other as a look-alike, form
  // when they share a form, else far; all when the model does not describe one of the two. Every number is estimated
  // offline from the pooled answers (tools/studies/ree395/rewrite-pr7/); none is set here, and no subject or format is
  // named (rule S1).
  const gsNum = x => (typeof x === 'number' && isFinite(x) && x >= 0 && x <= 1 ? x : null);
  const gsOwn = (o, k) => (isObj(o) && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);
  function guessQ(G, t, b) {
    const own = gsNum(gsOwn(gsOwn(G.q, t), b));
    if (own !== null) return own;
    const q0 = isObj(G.q0) ? G.q0 : {},
      ut = gsOwn(G.u, t),
      ub = gsOwn(G.u, b),
      list = (u, i) => (Array.isArray(u) && Array.isArray(u[i]) ? u[i] : []);
    const cls =
      !Array.isArray(ut) || !Array.isArray(ub)
        ? 'all'
        : list(ut, 0).includes(b) || list(ub, 0).includes(t)
          ? 'look'
          : list(ut, 1).some(f => list(ub, 1).includes(f))
            ? 'form'
            : 'far';
    const x = gsNum(gsOwn(q0, cls));
    return x !== null ? x : gsNum(gsOwn(q0, 'all'));
  }
  // g for a question on t of format fmt (fmtOf: the state's own key, st.keys.fmt) whose alternatives stand for the units
  // chs (the key among them, or not), under model M: null without the block or without a wrong alternative offered, or
  // when a pair has no rate (the caller then keeps 1 / k).
  function stateGuess(M, t, chs, fmt) {
    const G = M && isObj(M.gs) ? M.gs : null,
      W = stateMemKeys(chs).filter(b => b !== t);
    if (!G || !W.length) return null;
    const f = typeof fmt === 'string' ? fmt : '',
      m = gsOwn(G.f, f),
      mf = typeof m === 'number' && isFinite(m) && m >= 0 ? m : 1,
      rev = gsOwn(G.r, f) === 1,
      q = W.map(b => {
        const [u, v] = rev ? [b, t] : [t, b],
          own = gsNum(gsOwn(gsOwn(gsOwn(G.qf, f), u), v));
        if (own !== null) return own;
        const x = guessQ(G, u, v);
        return x === null ? null : Math.min(1, x * mf);
      });
    if (q.some(x => x === null)) return null;
    let d = [1];
    q.forEach(x => {
      const n = new Array(d.length + 1).fill(0);
      d.forEach((p, i) => {
        n[i] += p * (1 - x);
        n[i + 1] += p * x;
      });
      d = n;
    });
    return d.reduce((s, p, n) => s + p / (1 + n), 0);
  }
  // scoreAnswer's ability step under the state: the parts of q moved by its answer, then the Elo fields the rest of the
  // engine reads (th, lt) written from them on the readers' scale, and the scale and the model's version (sc, sv) in the
  // global level's record. Returns {th0, e}: the unit's ability before the answer, on the readers' scale, and the chance
  // before the answer. The response time (rule L1): the state is switched on with the time observed and its links to the
  // ability at 0, each link switching on only at a refit where its test passes (Pierre, 2026-12-08, REE-406 Q1: «ok»),
  // so today's rtWeight weighs the Elo's steps only, never the state's. The time is observed beside the answer when the
  // model has a time block (stateObs: its seconds, its enlarging mark), the links at the size the model gives; q.st.w,
  // a weight on the answer itself (stateStep w), 1 without it.
  function stateScore(P, q, s) {
    const w = typeof q.st.w === 'number' && isFinite(q.st.w) && q.st.w >= 0 ? q.st.w : 1,
      M = q.st.M,
      G = P[LEVEL],
      // the learning rate, made before the ability it is part of is read; a record scored by a model without one keeps none
      rate = stateRate(M, G, true) || (delete G.lr, null),
      start = () => stateRoot(M, q.st.c)[0] + (rate ? rate[0] * stateLogN(P, q.t, 1) : 0),
      // the counts already hold this answer
      th0 = stateIn(P) ? stateAb(P, q.t, q.from, 1) : stateLv(stateSc(M), start()),
      obs = stateObs(M, q.st, q),
      // the guess part: none for a name typed, the computed guess from the units the alternatives stand for (names or a
      // Find the X's tiles) when the model carries it, else 1 / k
      gk = isFinite(q.k) ? stateGuess(M, q.t, q.chs, (q.st.keys || {}).fmt) : null;
    G.sc = stateSc(M);
    if (typeof M.v === 'string' && M.v) G.sv = M.v;
    const cov = stateCov(M),
      parts = stateParts(q.st, P, q.t, q.from, true, 1, obs),
      args = [!!q.ok, !isFinite(q.k) ? 0 : gk !== null ? gk : 1 / q.k, typeof q.R === 'number' ? q.R : 1, w, obs];
    // a record scored by a model that keeps no covariance keeps none
    if (!cov && Array.isArray(G.co)) stateUncov(P);
    const res = cov ? stateStepCov(P, parts, ...args) : stateStep(parts, ...args, rate ? r8 : r4);
    G.th = stateAb(P, LEVEL);
    s.th = stateAb(P, q.t, q.from);
    s.lt = G.th;
    delete s.lv;
    delete s.run;
    return {th0, e: res.e};
  }
  // The chance stateScore gives a question before its answer, with the variance V of its logit, nothing read moved or kept
  // (model.js offerChance: the offers over the whole tree, docs/LEARNING.md "Offers over the whole tree"). st: the
  // question's state inputs as stateQuestion makes them (with the photo files fs a time block reads); t the unit asked,
  // from the unit it starts from, k its plausible choices (Infinity typed), chs the units its alternatives stand for, R
  // the recall.
  function statePredict(P, st, t, from, k, chs, R = 1) {
    const {m, V} = stateSum(st.M, P, stateParts(st, P, t, from, false)),
      gk = isFinite(k) ? stateGuess(st.M, t, chs, (st.keys || {}).fmt) : null;
    return {e: stateChance(m, V, !isFinite(k) ? 0 : gk !== null ? gk : 1 / k, R), V};
  }
  // What answering each of some questions would tell about the predictions of others, under the state (model.js valueDraw:
  // the value draw in shadow, docs/LEARNING.md "The value draw, in shadow"; docs/decisions/2026-12-11-value-draw-shadow.md):
  // for each question q of qs ({st, t, from, k, chs, R}: its state inputs as stateQuestion makes them, as statePredict reads
  // them), the fall a rank-one step on its answer brings to the variance of each target's logit, summed over the targets
  // ts ({st, t, from}: the player naming a fresh specimen of a unit unaided), covariance kept:
  //   u = h / (1 + h V) sum_n (sum_k s_k(q) s_k(n) v_k)^2
  // k the parts both read that an answer moves (not fixed, a loading on the chance; the photo memory left out), s their
  // loadings, v their variances with the step's noise; h the information of the right-or-wrong answer and V the variance
  // of the question's logit, as stateStep weighs them (stateStep's h: the chance g + (1 - g) R sig(m), g the guess part).
  // Each question's parts are read on fresh copies of the records (nothing written; a part another question would make is
  // never seen, so each reads what its own prediction reads) and named by the record and field that hold them (a part no
  // record holds yet under the name it will have), so two questions share a part when they read the same name. Returns
  // {offers: [{u, h, V, parts}], targets: [parts]}, parts as [[name, loading, variance]] (stateFall's).
  function stateValue(P, qs, ts) {
    const named = (st, t, from) => {
      const own = {},
        S = new Proxy(own, {
          get: (o, n) =>
            Object.prototype.hasOwnProperty.call(o, n) ? o[n] : P[n] && typeof P[n] === 'object' ? (o[n] = {...P[n]}) : undefined
        }),
        parts = stateParts({...st, ph: []}, S, t, from, true),
        names = new Map();
      for (const n of Object.keys(own))
        for (const f of Object.keys(own[n])) if (Array.isArray(own[n][f]) && !names.has(own[n][f])) names.set(own[n][f], n + '\n' + f);
      return parts.filter(x => !x[3] && x[1]).map(x => [names.has(x[0]) ? names.get(x[0]) : x[0], x[1], x[0][1] + x[2]]);
    };
    const targets = ts.map(x => named(x.st, x.t, x.from));
    const offers = qs.map(q => {
      const R = typeof q.R === 'number' ? q.R : 1,
        {m, V} = stateSum(q.st.M, P, stateParts(q.st, P, q.t, q.from, false)),
        // the guess part as statePredict reads it: the chance with no recall
        g = statePredict(P, q.st, q.t, q.from, q.k, q.chs, 0).e,
        s = sigm(m),
        p = Math.min(1 - 1e-9, Math.max(1e-9, g + (1 - g) * R * s)),
        d1 = (1 - g) * R * s * (1 - s),
        h = (d1 * d1) / (p * (1 - p)),
        parts = named(q.st, q.t, q.from);
      return {u: stateFall(parts, targets, h, V), h, V, parts};
    });
    return {offers, targets};
  }
  // The fall in the targets' predictions of stateValue for a question of parts A, over the targets' parts Ts (each
  // [[name, loading, variance]]), h and V its answer's information and its logit's variance: h / (1 + h V) sum_n (sum_k
  // shared s_k(a) s_k(n) v_k)^2. The same when a part is written as two that every question reads together.
  function stateFall(A, Ts, h, V) {
    let s = 0;
    for (const T of Ts) {
      let cv = 0;
      for (const [x, sa, v] of A) for (const [y, sn] of T) if (x === y) cv += sa * sn * v;
      s += cv * cv;
    }
    return (h / (1 + h * V)) * s;
  }

  // Response time (rule L1: the seconds taken to answer are evidence about that answer, never a decay; docs/LEARNING.md
  // "Response time"): a right answer's two ability steps (the unit shown and the global level) are taken times w =
  // clamp(1 - K z, LO, HI), z = log(seconds) minus the median log(seconds) of the player's own earlier timed answers; w
  // 1 for a miss, an answer without seconds, a typed answer and the first MIN timed answers. The earlier times live in
  // the global level's record (P[LEVEL].rt: how many timed answers took each number of tenths of a second), so the
  // median is exact, two devices' records add up (mergeProgress) and the full replay rebuilds it (replayProgress).
  const RTIME = {K: 1.5, LO: 0.5, HI: 1.5, MIN: 10};
  // The tenths of a second of a timed answer, or 0 when it does not count (no seconds, 0, a typed answer: k infinite).
  const rtTenths = (sec, k) => (typeof sec === 'number' && isFinite(sec) && isFinite(k) ? Math.round(Math.min(600, sec) * 10) : 0);
  // The median log(seconds) of the times in rt, null with fewer than RTIME.MIN (the mean of the two middle ones when even).
  // The record's keys, sorted, are kept beside it (RT_KEYS) and kept in step by rtAdd, so a replay of a long log does not
  // sort them again at every right answer (the admin's replay of every player spent 0.2 s there on a phone).
  // Kept only for a record whose keys are still those it saw (another change to it: sorted again); same result.
  const RT_KEYS = new WeakMap();
  const rtKeys = rt => {
    const c = RT_KEYS.get(rt);
    if (c && c.n === Object.keys(rt).length) return c.ks;
    const ks = Object.keys(rt)
      .map(Number)
      .filter(x => x > 0)
      .sort((a, b) => a - b);
    RT_KEYS.set(rt, {ks, n: Object.keys(rt).length});
    return ks;
  };
  function rtMedian(rt) {
    const ks = rt && typeof rt === 'object' ? rtKeys(rt).filter(x => rt[x] > 0) : [],
      n = ks.reduce((t, x) => t + rt[x], 0);
    if (n < RTIME.MIN) return null;
    const at = i => {
      let c = 0;
      for (const x of ks) if ((c += rt[x]) > i) return Math.log(x / 10);
    };
    return n % 2 ? at((n - 1) / 2) : (at(n / 2 - 1) + at(n / 2)) / 2;
  }
  // The weight of a right answer's ability steps from its seconds, against the player's earlier times (G: P[LEVEL]).
  // ti (step 2 of the time in the photo rating, Q452; docs/LEARNING.md "The player's time net of the photo's"): the
  // question's photo time term (ptimeQ: how much longer than their habit everyone takes on its photos, in the same log
  // seconds), taken off z, so a slowness the photo explains no longer counts against the player (and a speed it explains
  // no longer counts for them); 0 by default, the rule before.
  function rtWeight(G, sec, k, good, ti = 0) {
    const x = rtTenths(sec, k),
      m = good && x > 0 ? rtMedian(G && G.rt) : null,
      t = typeof ti === 'number' && isFinite(ti) ? ti : 0;
    return m === null ? 1 : Math.min(RTIME.HI, Math.max(RTIME.LO, 1 - RTIME.K * (Math.log(x / 10) - m - t)));
  }
  // The answer's seconds added to the player's times (after its own steps: z is against the earlier answers only).
  function rtAdd(G, sec, k) {
    const x = rtTenths(sec, k);
    if (!G || x <= 0) return;
    G.rt = G.rt || {};
    G.rt[x] = (G.rt[x] || 0) + 1;
  }

  // One scorer for an answer (docs/LEARNING.md "One scorer"): the live game (quiz.js answer) and the full replay
  // (replayProgress) score an answer through scoreAnswer(P, q), so a rule is written once and both give the same state.
  // P: the player's progress, changed in place. q: t, c ('' for none or "I don't know"), ok, k (Infinity typed), chs,
  // cv (c is a unit of the game: it then takes a miss too, rule L2), fx (a Find the X: c is the unit of the photo
  // tapped, whose record nothing moves; core.js findMode); ph the photo files seen, hint (a corallites hint
  // revealed after the answer: shown, never recognised); d0 (null: an answer that moves only the counts), fam, cf, look
  // (a boolean, or a function called after the offers are counted), R, Rc, df (taken by the ability steps' expectation
  // only); p, sec, timed, rt (true unless false: rtAdd records the seconds); z (a smaller fault's kind, weighed by
  // partOf); th, only for a row logged before the scorer (its logged th); st, the player state's inputs (stateParts;
  // switched off unless given: the ability then moves by the state, and th0 and e are its own). Returns {th0, dm, e, w,
  // look, rw}: the
  // ability before the answer, the question's difficulty with memory and mix-ups, the expected success (logged e), the
  // progress weight, the look-alike test and the time weight. What only the game knows stays in quiz.js answer, what
  // only the log knows in replayProgress. domIn: q.dom false keeps the former moving average; a record with s.dp, or
  // without s.pg, takes the domain-score bar.
  const domIn = (q, s) => q.dom !== false && (domOn(s) || typeof s.pg !== 'number');
  // The shared slope of the answer model: one input, used in the expectation (the ability step, the logged e) and in
  // the bar's posterior; 1 (the Elo's own) unless the game passes q.S.
  const slopeOf = q => (q && typeof q.S === 'number' && q.S > 0 ? q.S : 1);
  // mu: the genus offset gd of the genus the bar is for; df: this question's format offset, dt the typed format's (in
  // logits, a format easier than the app thought has a positive offset, as fmtOff, so the question counts as that much
  // easier: a 2-choice right answer, more often right than a 1 in 2 guess explains, proves less, and a 2-choice miss
  // weighs less; 0 unless the game passes the sheet's offsets).
  const domF = (q, mu) => ({mu: Number(mu) || 0, o: -(Number(q.df) || 0), t: -(Number(q.dt) || 0), S: slopeOf(q), z: partOf(q)});
  // A smaller fault (Q394 A, Pierre, 2026-11-17: "A"; docs/reviews/2026-11-18-species-step2-plan.md §3): on a species asked
  // by its scientific name, a common name typed is half a miss (cn), its genus alone (or with a second word no species of
  // the game has) a quarter of a miss (g); never a gain. The app names the kind (the answer's q.z, logged in its scoring
  // record, scoreRec z), the size is here, so a later size is one rules version and the whole log replays with it.
  // The sizes are starting values, read on the real answers later. The weight scales the miss's steps on the unit and
  // the global level (the bar's likelihood, the moving average, the Elo); its counts and recent results take a miss.
  const PART = {cn: 0.5, g: 0.25};
  const partOf = q => (q && !q.ok && typeof q.z === 'string' && Object.prototype.hasOwnProperty.call(PART, q.z) ? PART[q.z] : 1);
  // An answer scored on P (scoreStep, below). It keeps P's false-alarm counters (faAdd) at each write of a record's conf
  // or off; a step that throws drops them, so the next read counts the records as the throw left them.
  function scoreAnswer(P, q) {
    try {
      return scoreStep(P, q);
    } catch (e) {
      faDrop(P);
      throw e;
    }
  }
  function scoreStep(P, q) {
    const t = q.t,
      ok = !!q.ok,
      k = q.k,
      chs = q.chs || [],
      rec = n => {
        const x = (P[n] = P[n] || {});
        x.ok = x.ok || 0;
        x.ko = x.ko || 0;
        x.h = x.h || '';
        return x;
      },
      s = rec(t);
    // The choices offered beside it and the genus given instead, before the weights (the player's own mix-up rate).
    // Each count also kept in P's false-alarm counters (faAdd: by the unit offered or given, as faOf reads them).
    // A Find the X (q.fx; REE-26 point 11 a, Pierre, 2026-11-27): its choices are photos, the name asked is t's, so a
    // photo of x tapped is no name given for another unit's photo: the offers and the mix-up count on the pair as any
    // other (off, conf: the pair's own score, its coverage, its traps), and again in fo and fc, which take them out of
    // x's false-alarm rate (faOf), so they never count against x; no faAdd for them.
    const fx = !!q.fx,
      inc = (f, x) => ((s[f] = s[f] || {})[x] = (s[f][x] || 0) + 1);
    chs.forEach(x => x !== t && (fx ? inc('fo', x) : faAdd(P, t, s.off, x, 1), inc('off', x)));
    s[ok ? 'ok' : 'ko']++;
    s.streak = ok ? (s.streak || 0) + 1 : 0;
    if (!ok && q.c) (fx ? inc('fc', q.c) : faAdd(P, t, s.conf, q.c, 0), inc('conf', q.c));
    // A record the state scored, scored now without it (its model not at hand): the Elo steps it from its th, which hold
    // the state's values on the readers' scale, and the state's parts go, so every reader follows the steps (stateDrop).
    if (!q.st && typeof q.d0 === 'number' && stateIn(P)) stateDrop(P);
    const scored = typeof q.d0 === 'number' && isFinite(q.d0),
      d0 = scored ? q.d0 : 0,
      fam = Number(q.fam) || 0,
      cf = Number(q.cf) || 0,
      R = typeof q.R === 'number' ? q.R : 1,
      p = Number(q.p) || 0,
      df = Number(q.df) || 0,
      zw = partOf(q), // a smaller fault's weight (Q394), 1 for any other answer
      dm = d0 + fam + cf,
      out = {dm, rw: 1, look: false, th0: null, e: null, w: null};
    if (scored) {
      // q.from, q.cfrom: the units the unit shown and the unit given start from when never answered (abilityOf from)
      const th0 = typeof q.th === 'number' ? q.th : abilityOf(P, t, p, q.from),
        look = typeof q.look === 'function' ? !!q.look() : !!q.look;
      let w = null;
      // The bar: the domain score from the player's own answers on the genus, the question's difficulty as the game
      // scores it (photo, memory, mix-ups), its format and recall (domStep); a record not rebuilt under these rules yet,
      // or a replay with q.dom false (rule D4), the moving average.
      if (domIn(q, s)) domStep(s, ok, dm, k, R, domF(q, q.mu));
      else {
        // The miss weighs against the aim at the player's level before this answer's own step on it.
        w = ok ? pgRightW(k, look) * pgMemW(th0, d0, fam, k, R) : pgMissW(th0, dm, k, R, aimOf((P[LEVEL] || {}).th)) * zw;
        s.pg = pgStep(pgOf(s), ok, w);
      }
      delete s.L; // BKT's knowledge, before s.pg
      s.u = (s.u || 0) + 1;
      // The ability: the genus shown against the question's difficulty with the memory and the mix-ups, a right answer's
      // step weighed by its time against the player's earlier ones, net of its photos' time term (q.ti; 0 without).
      const rw = q.timed === false ? 1 : rtWeight(P[LEVEL], q.sec, k, ok, Number(q.ti) || 0);
      // q.st (the player state, switched off: stateScore): the unit and the level then move together, below.
      if (!q.st) eloStep(P, t, s, ok, dm - df, k, rw * zw, p, slopeOf(q), q.from);
      Object.assign(out, {th0, look, w, rw, e: 1 / k + (1 - 1 / k) * R * sigm(slopeOf(q) * (th0 - dm))});
    }
    // The global level: made at the first answer from the player's history (its counts hold this answer), then one step
    // each, with the same weight; this answer's seconds recorded after its steps (rtWeight compares with earlier ones).
    if (P[LEVEL]) P[LEVEL][ok ? 'ok' : 'ko']++;
    else P[LEVEL] = levelSeed(P);
    // Typed questions, every one and those on this genus (ty): any genus could have been typed, so each is a question where
    // any other genus was a possible answer, the false-alarm rate's denominator (faOf).
    if (!isFinite(k)) {
      // Per rank (rankKey: a fish family's f:, a genus's g:; the corals none): a typed answer can only be a unit of the
      // rank asked (quiz.js typeMatch), so only those are possible answers.
      const tk = (P[LEVEL].tyk = P[LEVEL].tyk || {}),
        rk = rankKey(t);
      tk[rk] = (tk[rk] || 0) + 1;
      s.ty = (s.ty || 0) + 1;
    }
    if (scored && q.st) Object.assign(out, stateScore(P, q, s));
    else if (scored) {
      eloStep(P, LEVEL, P[LEVEL], ok, dm - df, k, out.rw * zw, p, slopeOf(q));
      // One surprise counted once (docs/LEARNING.md "One surprise, counted once"): the genus shown takes the level as it
      // stands after this answer's step on it, so its levelMove carries only the level's moves from the other answers
      // (against the level before, the genus would also take, at its next question, the level's step on this answer).
      s.lt = P[LEVEL].th;
    }
    if (q.rt !== false) rtAdd(P[LEVEL], q.sec, k);
    // Recent results over every game, newest last (an opening only after a right answer: model.js openRight).
    P[LEVEL].h = ((P[LEVEL].h || '') + (ok ? 1 : 0)).slice(-10);
    // The photos: those seen, shown and (a right answer) recognised; a hint revealed after the answer, shown only.
    const ps = (s.ps = s.ps || {});
    (q.ph || []).forEach(f => {
      const x = (ps[f] = ps[f] || [0, 0]);
      x[0]++;
      if (ok) x[1]++;
    });
    if (q.hint) (ps[q.hint] = ps[q.hint] || [0, 0])[0]++;
    s.h = (s.h + (ok ? 1 : 0)).slice(-10);
    // Rule L2: a wrong answer counts against the genus given too: its progress by the chance the player had on it
    // (its own ability now, against the photo's difficulty without the memory, which is of the genus shown; its recall
    // Rc after a break), a miss in its recent results, its run reset. Not its ability (docs/LEARNING.md "The genus wrongly
    // given in the Elo"): the Elo moves on the questions about the genus itself. Not in a Find the X (fx, above): the
    // unit of the photo tapped was not named, so nothing of its record moves.
    if (!ok && q.cv && q.c && q.c !== t && !fx) {
      const x = rec(q.c);
      if (scored) {
        const Rc = typeof q.Rc === 'number' ? q.Rc : 1;
        // The bar: no miss in its posterior (a false alarm, counted by its record's offers and mix-ups and taken off its
        // bar by faOf); a record under the moving average (s.pg): a miss on the photo shown.
        if (!domIn(q, x)) x.pg = pgStep(pgOf(x), false, pgMissW(abilityOf(P, q.c, p, q.cfrom), d0, k, Rc, aimOf(P[LEVEL].th)));
        delete x.L;
        x.u = (x.u || 0) + 1;
      }
      x.h = (x.h + '0').slice(-10);
      x.streak = 0;
    }
    return out;
  }
  // The scoring record logged with each answer (docs/spec/sync.md "The Answers tab", Scoring; docs/LEARNING.md "One
  // scorer"): the inputs scoreAnswer had that the replay cannot rebuild from the log (quiz.js answer's sc; the replay
  // rows' index LOG_SC), so a replay scores what the game scored. d d0, f fam, c cf, l the look-alike test (1 or 0), r
  // R, g Rc, h the hint revealed after the answer, o df (the sheet's fmt as the game had it, so a replay never takes
  // today's offsets for an answer scored with others; f, c, r, g, h and o left out at their default: 0, 0, 1, 1, none,
  // 0); m, n, t, s the domain-score bar's; z the kind of a smaller fault (PART: 'cn' or 'g'); i the photos' time term
  // the answer's time was netted of (kept even at 0; absent: a row logged before it); b 1 when e is the player state's
  // chance and holds the format already (stateFmt), so the full prediction is e itself (holdE; left out otherwise). Numbers
  // to 3 decimals, as the game rounds them before scoring (scoreIn). x: the record as an object or its JSON; null when it
  // has no d.
  const SC_MAX = 50;
  const r3 = x => Math.round(x * 1000) / 1000;
  const scNum = x => (typeof x === 'number' && isFinite(x) && Math.abs(x) <= SC_MAX ? r3(x) : null);
  function scoreRec(x) {
    let o = x;
    if (typeof o === 'string') {
      if (!o || o[0] !== '{') return null;
      try {
        o = JSON.parse(o);
      } catch (e) {
        return null;
      }
    }
    if (!isObj(o) || scNum(o.d) === null) return null;
    const out = {d: scNum(o.d)};
    if (scNum(o.f)) out.f = scNum(o.f);
    if (scNum(o.c)) out.c = scNum(o.c);
    if (o.l === 1 || o.l === true) out.l = 1;
    if (scNum(o.r) !== null && scNum(o.r) !== 1 && o.r >= 0 && o.r <= 1) out.r = scNum(o.r);
    if (scNum(o.g) !== null && scNum(o.g) !== 1 && o.g >= 0 && o.g <= 1) out.g = scNum(o.g);
    if (typeof o.h === 'string' && /^[A-Za-z0-9_.-]{1,120}$/.test(o.h)) out.h = o.h;
    // The domain-score bar's inputs: m the genus offset of the genus shown and n that of the genus given (kept even at 0:
    // absent means an older row, whose replay takes the sheet's gd), o (above) the format's offset df, which the bar takes
    // too, and t the typed format's dt (left out at 0), s the shared slope (left out at 1).
    if (scNum(o.m) !== null) out.m = scNum(o.m);
    if (scNum(o.n) !== null) out.n = scNum(o.n);
    if (scNum(o.o)) out.o = scNum(o.o);
    if (scNum(o.t)) out.t = scNum(o.t);
    if (scNum(o.s) !== null && o.s > 0 && scNum(o.s) !== 1) out.s = scNum(o.s);
    // z: the kind of a smaller fault (PART: cn, g; Q394), left out for any other answer.
    if (typeof o.z === 'string' && Object.prototype.hasOwnProperty.call(PART, o.z)) out.z = o.z;
    if (scNum(o.i) !== null) out.i = scNum(o.i);
    if (o.b === 1 || o.b === true) out.b = 1;
    return out;
  }
  // The game's inputs rounded as they are logged (scoreRec), before it scores with them.
  const scoreIn = q => ({
    ...q,
    d0: r3(q.d0),
    fam: r3(q.fam || 0),
    cf: r3(q.cf || 0),
    R: r3(q.R === undefined ? 1 : q.R),
    Rc: r3(q.Rc === undefined ? 1 : q.Rc),
    df: r3(q.df || 0),
    ...(typeof q.mu === 'number' ? {mu: r3(q.mu)} : {}),
    ...(typeof q.muc === 'number' ? {muc: r3(q.muc)} : {}),
    ...(typeof q.dt === 'number' ? {dt: r3(q.dt)} : {}),
    ...(typeof q.S === 'number' ? {S: r3(q.S)} : {}),
    ...(typeof q.ti === 'number' && isFinite(q.ti) ? {ti: r3(q.ti)} : {})
  });
  // The question as the game had it, for every game that scores (quiz.js recordAnswer; the rated world, tools/ratedworld.js),
  // rounded as logged (scoreIn): what scoreAnswer scores and scoreLog keeps, so the full replay meets this very state. No page
  // state: the question is x, the model's reads are `model`.
  // x: t, c the unit shown and the one given ('' none); ok; k the plausible choices; chs the choices offered ([] typed); seen
  // the photos seen (a corallites hint left closed is none of them: unseen, named in hint only); fx a Find the X (the photo
  // tapped is no unit given); R, Rc the recalls of a comeback; like the unit a photo of the mimicry class resembles; z a smaller
  // fault's kind (a miss only); mq the mode logged (the format, fmtOf); timed false: no sec, no ti; rk the rank asked and
  // zm the enlarging mark as logged (the time block's inputs of the state, with the photo files shown: stateObs).
  // model: unit (a unit's record), single (the one-view term), photoDiff, famOf, confTerm, pgLook, startP, genusDiff, photoTimeQ
  // (timed only), pfmt (the sheet's format offsets; none without it), state (the player state's inputs for x, null while the
  // subject's state is off or its model is not served: stateParts st; none without it).
  // d0 is the seen photos' mean difficulty, plus single for one alone; df and dt the format's and the typed format's offsets;
  // mu and muc the genus offsets of the unit shown and given; from and cfrom the unit a record never answered starts from
  // (a fish species: its family; abilityOf), as the sheet's replay does (treeReplayGen).
  const scoreInputs = (x, model) => {
    const {t, c, ok, chs, seen} = x,
      timed = x.timed !== false,
      F = model.pfmt ? model.pfmt() : null,
      gt = model.unit(t),
      gc = model.unit(c),
      // the player state's inputs when the subject's state is on and the sheet serves its model (model.js stateQ), else none
      st = model.state ? model.state(x) : null;
    return scoreIn({
      t,
      c,
      ok,
      k: x.k,
      chs,
      cv: !!gc,
      ...(x.fx ? {fx: true} : {}),
      ph: seen.map(p => p.f),
      hint: x.unseen ? x.unseen.f : undefined,
      d0: (seen.length === 1 ? model.single : 0) + seen.reduce((s, p) => s + model.photoDiff(t, p), 0) / Math.max(1, seen.length),
      fam: model.famOf(t, seen),
      cf: model.confTerm(t, chs, x.k),
      look: () => model.pgLook(t, chs, x.like),
      R: x.R,
      Rc: x.Rc,
      p: model.startP(),
      timed,
      ...(timed ? {sec: x.sec, ti: model.photoTimeQ(seen)} : {}),
      df: fmtOff(F, fmtOf(x.mq, chs.length)),
      ...(!ok && x.z ? {z: x.z} : {}),
      dt: fmtOff(F, 'typed'),
      mu: model.genusDiff(t),
      ...(!ok && gc ? {muc: model.genusDiff(c)} : {}),
      ...(gt.from ? {from: gt.from} : {}),
      ...(!ok && gc && gc.from ? {cfrom: gc.from} : {}),
      ...(st
        ? {
            st: {
              ...st,
              cell: fmtCell(x.mq, chs.length, seen.length, x.rk),
              fs: seen.map(p => p.f),
              ...(timed && (x.zm === 0 || x.zm === 1) ? {zm: x.zm} : {})
            }
          }
        : {})
    });
  };
  // The record of a question scored by scoreAnswer (q after scoreIn, res its result): what quiz.js answer logs as sc.
  const scoreLog = (q, res) =>
    scoreRec({
      d: q.d0,
      f: q.fam,
      c: q.cf,
      l: res.look ? 1 : 0,
      r: q.R,
      g: q.Rc,
      h: q.hint || undefined,
      m: q.mu,
      n: q.muc,
      o: q.df,
      t: q.dt,
      s: q.S,
      z: q.z,
      i: q.ti,
      b: stateFmt(q.st) ? 1 : undefined
    });

  // Rules versions (docs/LEARNING.md "Full replay", Rules versions; docs/spec/sync.md "Full replay"; rules D5, D6, D8,
  // D9): every change to a rule that moves the progress appends an entry here, v (the next number), at (the date), why
  // (one line for the docs), msg (null, or the card every device which skipped this version shows once:
  // docs/spec/cards.md "The rules version's card"). The sync script, which embeds this file, replays a player's log
  // again when their stored replay is older than RV, and the app adopts a replay newer than the one it applied (sync.js
  // replayAdopt); the leaderboards follow on their own (Code.gs boardWarm_). RV_CARD: the standard recalculation card.
  const RV_CARD = {
    kind: 'update', // the card's kind (app.js cardShow, CARD_KINDS)
    t: 'Your progress was recalculated with the improved model',
    p: 'Your progress is now computed again from all your answers, with the rules the app uses today. It went from {from}% to {to}%. Every answer you gave is kept.',
    only: 'changed',
    min: 5
  };
  // The apology card of the domain-score bar's rules version (Pierre's text; docs/LEARNING.md "The domain-score bar"):
  // shown to every player whose % the adoption took down by a point or more (down: a rise gets the standard card when it
  // is of 5 points or more). ps: the key of a line the sheet serves (Code.gs notes_, the Notes tab; sync.js NOTES_KEY),
  // shown small under the text when it is set: Pierre's PS, which may name a player. A name is never written in the repo
  // (rule D2).
  const RV_SORRY = {
    kind: 'apology',
    kick: 'Sorry',
    t: 'Sorry: we recalculated your progress',
    p: "You've been learning so fast that our old way of counting couldn't keep up. It wasn't you, it was us: your new progress is lower, but you haven't lost anything you know.",
    // The two %, on a line of their own that never wraps.
    pct: 'Your progress: {from}% → {to}%',
    ps: 'card.rv8.ps',
    only: 'changed',
    min: 1,
    // Only to the players whose % went down (the card says the new progress is lower); a rise of
    // RV_CARD.min points or more gets the standard card instead (rvMsgs with skip, progress.js rvNoticeAdd).
    down: true
  };
  // The refit of 2026-12-11 (REE-478; docs/decisions/2026-12-11-engine-refit.md; the note
  // docs/reviews/2026-12-11-engine-refit.md), switched on (Pierre, 2026-12-11 21:55 Manila, «oui, on met le recalage en
  // jeu à partir du moment où ça marche bien»). STATE_REFIT is its one switch. True: each entry below is the last of
  // its subject's list (RVS, FISH_RVS, SEASLUG_RVS: rule D5, msg null), naming its refitted model (sv); the sheet
  // serves that model (Code.gs STATE_REFIT_, stateServing) and replays every player under it from the first answer of
  // their log, silently (rules D6, D8). False: the three entries are in no list, and every rules version, replay and
  // reply is what it was before. A rules version already applied on a device is not taken back by setting it to false:
  // to go back to the models of before, a further entry of each list names them (sv: the model of STATE_MODEL_), and
  // every player is replayed again (the review's section 18).
  const STATE_REFIT = true;
  const STATE_REFIT_RVS = {
    coral: {
      v: 21,
      at: '2026-12-11',
      why: "The player state's model refitted on the whole answer log, each answer linked to its player (REE-478, REE-481; docs/decisions/2026-12-11-engine-refit.md): one pair of process noises for every subject, estimated with each answer weighing the same (Pierre, 2026-12-11 18:21 Manila, «Aaaaah. Ok alors»), so the level's band narrows; the photo memory kept, its spread estimated again; a difficulty per photo shown, learned from the answers (Pierre, 2026-12-11 15:06, «Je croyais qu'on avait gardé notre a priori dans notre nouveau moteur bayesien???»); the guess computed from the names offered, class rates only (Pierre, 2026-12-10 06:46, «ok pour ta recommandation»). Each part passed its test on players left out. The readers' scale is defined from the model, the same way for every subject: a level is the log-odds of a right answer, luck aside, on the subject's median photo in the standard question (Pierre, 2026-12-11 21:55, «les niveaux, il faut qu'ils soient définis de manière objective et mathématique»; the review's section 17). Switched on: Pierre, 2026-12-11 21:55, «oui, on met le recalage en jeu à partir du moment où ça marche bien». Every player replayed at once under it from the first answer of their log, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null,
      state: true,
      sv: 'mc0ie9o'
    },
    fish: {
      v: 14,
      at: '2026-12-11',
      why: "The player state's model refitted, as the corals' rules version 21 (REE-478, REE-481; docs/decisions/2026-12-11-engine-refit.md): the same pair of process noises as every subject, about a tenth of the level's noise of before, so a miss moves a settled level far less and its band narrows; a difficulty per photo shown, which starts from the photo's judged ease, judged tags and crop and is moved by the answers (REE-494; Pierre, 2026-12-11 15:06 Manila, «Je croyais qu'on avait gardé notre a priori dans notre nouveau moteur bayesien???»). Both parts passed their test on players left out. The readers' scale is defined from the model, as the corals' (the review's section 17). Every player replayed at once under it from the first answer of their log, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null,
      state: true,
      sv: 'mv4nwml'
    },
    seaslug: {
      v: 10,
      at: '2026-12-11',
      why: "The player state's model refitted, as the corals' rules version 21 and the fish's 14 (REE-478; docs/decisions/2026-12-11-engine-refit.md): their model stays the coarser level above, the corals' and the fish's refitted models pooled, with the process noises every subject shares; their own answers still cannot tell (one player with 100 answers). The readers' scale is defined from the model, as the corals' (the review's section 17). Every player replayed at once under it from the first answer of their log, silently (rule D6), the leaderboard included (rule D8)",
      msg: null,
      state: true,
      sv: 'm15bz5iv'
    }
  };
  const RVS = [
    {
      v: 1,
      at: '2026-11-03',
      why: 'Full replay of each player by the sheet: moving average weighed by what each answer proves, photo memory, former-model learned marks dropped, no Elo step on the genus wrongly given, a genus ability moving with the global level and the miss weighed against the aim at that level (#415), a learned mark kept unless a miss logged after its exam takes it away as the game does',
      msg: RV_CARD
    },
    {
      v: 2,
      at: '2026-11-04',
      why: 'The opening pace and known mix-ups (#425): a question whose choices hold a genus the player mixes up with the one shown more than everyone does (3 or more plausible choices) counts as that much harder, for the ability, the global level and the weight of a miss',
      msg: RV_CARD
    },
    {
      v: 3,
      at: '2026-11-04',
      why: 'Hierarchical photo Elo (sheet v31): the genus offset enters the expectation the photo memory offsets are fitted against, so the memory offsets the replay uses change',
      // mem (?stats=1, Code.gs stats_) feeds replayProgress, so this version's replay gives other bars.
      msg: RV_CARD
    },
    {
      v: 4,
      at: '2026-11-04',
      why: "Answer time weighs right answers (Pierre, 2026-11-04): a right answer's ability steps, on the genus and the global level, times clamp(1 - 1.5 z, 0.5, 1.5), z its log seconds against the player's own median over their earlier timed answers (RTIME, rtWeight)",
      msg: RV_CARD
    },
    {
      v: 5,
      at: '2026-11-04',
      why: 'The first-launch question (#428): a genus never answered starts from the global level shrunk towards the level the player said (new 0, IMR course 0.5, know well 1.25), the answer in force at each answer (reefid-sync-coral-start, its history h, or the band below taken with Coral basics on the fallback card, ease)',
      msg: RV_CARD
    },
    {
      v: 6,
      at: '2026-11-06',
      why: 'One scorer (Q132, sheet v61): the game and the replay score an answer through scoreAnswer; an answer logged with its scoring record (photo difficulty, memory, mix-ups, look-alike test, recalls, a corallites hint revealed after it, shown but not recognised) replays exactly as the game scored it, an older row by its logged e as before',
      msg: RV_CARD
    },
    {
      v: 7,
      at: '2026-11-06',
      why: "One surprise counted once (Q137 part 1): the genus shown takes the global level as it stands after this answer's step on it, so levelMove carries only the level's moves from the other answers (a first right answer moved a genus 0.30, then 0.22 more through the level)",
      msg: RV_CARD
    },
    {
      v: 8,
      at: '2026-11-06',
      why: "Per-format offsets (Pierre, 2026-11-06, Q138; sheet v77): the ability steps of the genus and the global level expect each question with its format's offset from the real answers (fmtOffsetsOf: 2 plausible choices among 4, Again, Duel tab, typed...), so a 2-choice question right more often than 1 in 2 explains no longer over-credits the ability; an answer's scoring record logs the offset it was scored with (o), a row logged before the scorer takes today's",
      msg: RV_CARD
    },
    {
      v: 9,
      at: '2026-11-06',
      why: "The domain-score bar (Q127-Q129, Q135, sheet v87): a genus's bar is the share of all its possible photos the player would name alone and typed, the posterior expectation on a grid of abilities from a fixed population prior and the player's own answers on that genus only (format-aware, the photo's difficulty, memory and mix-ups as scored, a drift per answer so old answers fade), at most 95% until the mastery exam, which opens at 85% once the genus has been asked beside each of its look-alikes; a genus named by mistake counts as a false alarm, its bar less its false-alarm rate (Pr = H - FA, Snodgrass & Corwin 1988), not as a miss on its photos; it replaces the moving average s.pg, and the learned marks passed since 2026-11-02 are kept unless a miss logged after the exam takes them away",
      // The apology card; its PS from the sheet's Notes tab under the key card.rv8.ps, kept as it is so the row Pierre
      // added there still matches (progress.js rvNotice).
      msg: RV_SORRY
    },
    {
      v: 10,
      at: '2026-11-09',
      why: "The log is the only reference (rule D9; Pierre, 2026-11-09, Q322, Q330): the replay's record of a genus and its answer count win over the saved copy, also when the copy holds more answers there (they were counted twice: a save whose reply was lost, then another device's save, PR #824), and a genus the log has no answer on loses the answers the copy counts on it.",
      // No card (rule D6): the progress is updated everywhere without telling the player.
      msg: null
    },
    {
      v: 11,
      at: '2026-11-19',
      why: "Typed mix-ups in the pooled pairs (PR #1116; docs/decisions/2026-11-18-typed-answers-rest.md): a trusted player's typed answer that names another genus counts in the sheet's pooled pairs (conf) as offered once and mixed up (confAdd), so a row logged before its scoring record, whose mix-ups term and look-alike test the replay rebuilds from the pooled pairs, can replay differently; a row with its scoring record replays as before",
      // No card (rule D6).
      msg: null
    },
    {
      v: 12,
      at: '2026-11-19',
      why: "Live answers on units not opened count (rule L4, Pierre, 2026-11-18: live answers \"count without unlocking\"; the modes audit, step 3): a signed-in student's live answer on a unit the path has not opened is scored and logged like any answer, the unit staying closed until its card (it was dropped, never logged); its answers before the card are evidence, never the card's question (model.js askedOpen: the opening's pace, the card's question, readiness, the circles' gate). A log replays as before; every device takes the replay once",
      // No card (rule D6).
      msg: null
    },
    {
      v: 13,
      at: '2026-11-21',
      why: "The player's time net of the photo's (Q452, Pierre, 2026-11-21: \"si la lenteur vient d'une photo dure pour tout le monde, c'est injuste pour lui [...] il faut recalculer la progression de tous. On peut le faire en silence\"): a right answer's time weight takes off z its photos' time term (rtWeight ti: the mean of the photos' served terms, ptimeQ), so a slowness the photo explains no longer counts against the player; the game logs the term in the scoring record (i), and the sheet's replay nets every answer logged without it by the photos' terms served now (replayProgress photos), so every player's progress is recalculated, silently",
      // No card (rule D6; Q452: "en silence").
      msg: null
    },
    {
      v: 14,
      at: '2026-11-23',
      why: 'One 45-genus coral scale (rule L6; Pierre, 2026-11-20: "Les genres bonus dans les coraux devraient définitivement compter dans le progres global"; Q445 A, 2026-11-21: "une seule échelle de 45 genres, oui, et du coup le pourcentage actuel gardé comme score ardoise IMR"): the global progress % (the header, My progress, the achievements, the leaderboard) is the mean of the bars of every game genus, the slate\'s and the bonus genera\'s (core.js gameOf), for every player, opted in or not; today\'s % over the slate stays as the IMR slate score. No genus\'s bar moves; every device takes the replay once',
      // No card (rule D5).
      msg: null
    },
    {
      v: 15,
      at: '2026-11-23',
      why: "The level's answer count follows the log (rule D9; Q322, Q330, Pierre, 2026-11-09; docs/reviews/2026-11-09-level-count-checkpoints.md): the replay's count of the player's answers wins over the device's also when the device counts more (answers counted twice before #824), as every unit's record already did, and a level with no answer in the log keeps none (replayedOf, replayBase); the app's checkpoints count on their own answer clock (model.js tally), which never goes down. A device whose count agrees with the log keeps it; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D6).
      msg: null
    },
    {
      v: 16,
      at: '2026-11-27',
      why: 'The replay counts each answer id once (REE-351; rule D5): a log that holds an id twice (a hand edit, a restore) counts that answer once (replayProgress, LOG_RID; Code.gs onceById_). A log with each id once replays as before; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)',
      // No card (rule D5).
      msg: null
    },
    {
      v: 17,
      at: '2026-11-30',
      why: "What was seen when answering (REE-26 point 11 a with REE-338 and REE-343, Pierre, 2026-11-27 ~08:43 Manila: «ok»): an answer is scored only once its photos are in (each shown photo loaded or failed for good, at least one loaded; a Find the X's four tiles all loaded), its clock starting then, and a photo that failed or a corallites hint left closed no longer enters its photo difficulty, its one-view term or its photo time term (quiz.js recordAnswer). Corals play no Find the X: the replay scores every logged answer as it was logged, so a log replays as before; this version marks the answers scored under it (the Answers' Context). Every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    },
    {
      v: 18,
      at: '2026-12-03',
      why: "Unit ids spelt subject:rank:Key (docs/reviews/2026-11-23-one-id-scheme.md §3 step 6c; REE-256; Pierre, 2026-11-26 17:18 Manila, «ok pour les 2»), as the sea slugs' rules version 7 and the fish's 11: the corals' units are coral:genus:Acropora in the replay, the saved copies and the log it reads (every row of either spelling, a bare genus name included, is read as the scheme's); no rule changes. Every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    },
    {
      v: 19,
      at: '2026-12-08',
      why: "The player state switched on (REE-395; Pierre, 2026-12-07 20:49 Manila, the rewrite's PRs 1 to 10; 2026-12-08 05:21, «ok, construis la mémoire photo puis active les deux»; REE-406 Q1, «ok»): every answer moves a mean and a variance per part on the player's side and on the pooled side, by one surprise, with the photo memory and the time observed, its links to the ability at 0 (core.js stateScore, stateStep; docs/LEARNING.md \"The player state\"), with the model the sheet serves (sv, Code.gs STATE_MODEL_); the readers read it on the photo ratings' scale (stateLv) and the level shown around the subject's typical level (eloShow). Every player replayed at once under it, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null,
      state: true,
      sv: 'mcq3aw4'
    },
    {
      v: 20,
      at: '2026-12-09',
      why: "A photo counts down to the deepest taxon confirmed on its observation, at every rank (REE-395; docs/decisions/2026-12-09-taxon-counts-when-confirmed.md): the player state reads a photo's taxon only down to its ct (Research Grade at it, two people at or below it, or the trusted expert with nobody disagreeing; core.js stateTaxon), so a coral photo confirmed only at its genus reads its genus alone. The state stays on with the same served model (RVS 19's state and sv: no refit). 13 coral photos in play lose their species. Every player replayed at once under it, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    },
    ...(STATE_REFIT ? [STATE_REFIT_RVS.coral] : [])
  ];
  const RV = RVS[RVS.length - 1].v;
  // The rules versions of the fish progress replayed by the sheet (SUBJECTS fish replayed rvs; docs/LEARNING.md "Fish:
  // the progress replayed from the answer log"): its own list, numbered from 1 as RVS is, so a fish
  // replay never makes a coral device take its replay again, nor the other way round. Each entry as in RVS; its card is
  // told under the subject's id (progress.js rvNoticeAdd: 'fish:1').
  const FISH_RVS = [
    {
      v: 1,
      at: '2026-11-08',
      why: "The fish progress replayed from the answer log (Pierre, 2026-11-08: recalculate every player's progress from their answers; Q298, Q310): a fish player's progress is replayed by the sheet from their fish answers (logged since sheet v60) with the corals' engine, each unit's bar before its first replay kept as a floor (until fish rules version 2)",
      msg: RV_CARD
    },
    {
      v: 2,
      at: '2026-11-09',
      why: "The log is the only reference (rule D9; Pierre, 2026-11-09, Q322, Q330): the replay's record of a unit and its answer count win over the saved copy, also when the copy holds more answers there (counted twice, or played before the fish log began: in no log, so dropped), and no floor any more: a unit's bar may go down.",
      // No card (rule D6).
      msg: null
    },
    {
      v: 3,
      at: '2026-11-17',
      why: "Learned asks each variant group (Pierre, 2026-11-17 10:52 Manila, Q391 b): a unit's mastery exam is passed only once each variant group it has (its juveniles; its sexes and colour phases), released by its own mastery, has a right answer, its exam drawing that group's photo while one is left (model.js varLeft, examPassed); a learned mark whose unit has a variant group with no right answer in the answer log is taken away by the sheet's replay for every player at once, the leaderboards included (rules D8, D9: replayProgress vars, fishVarTable, replayedOf; Code.gs subjVar_), silently (rule D6), its exam kept as passed but for that group",
      // No card (rule D6). The replay reads the variant table from this version (vars: replayProgress vars; sync.js
      // replayAdoptS).
      vars: true,
      msg: null
    },
    {
      v: 4,
      at: '2026-11-18',
      why: "The scientific genera of every circle (Pierre, 2026-11-18 ~06:32 Manila, \"lance\"; docs/FISH_PATH.md \"Levels\"): the genera of the families of circles 2 and 3 are units as circle 1's are (fishGenSets: their sibling genera as look-alikes, their family's line), so the sheet's replay counts a wrong pick of one against it (rule L2), its variant table holds them and the score's tree credits their species' scientific names with them (fishScoreTree, fishBoardTree), every player replayed at once, the leaderboards included (rules D8, D9), silently (rule D6)",
      // No card (rule D6).
      msg: null
    },
    {
      v: 5,
      at: '2026-11-19',
      why: "The species by their scientific names (docs/reviews/2026-11-18-species-step2-plan.md; Q397, Q398, Pierre, 2026-11-18) and the smaller faults (Q394 A, Pierre, 2026-11-17): the sheet's replay reads every species in play under its genus unit as a unit (treeSpUnits 'sci', sci:<species id>: the other scientific species of its family as its look-alikes, its genus the unit it starts from), so a wrong pick of one counts against it (rule L2); a common name typed for a species' scientific name counts as half a miss, its genus alone as a quarter, never a gain (core.js PART, the scoring record's z); the leaderboard's tree gives each of those species its own entry (treeBoardTree). A log with no such answer replays as before; every player replayed at once, the leaderboards included (rules D8, D9), silently (rule D6)",
      // No card (rule D6).
      msg: null
    },
    {
      v: 6,
      at: '2026-11-21',
      why: "The player's time net of the photo's (Q452, Pierre, 2026-11-21), as the corals' rules version 13: a right answer's time weight takes off z its photos' time term as the game logged it (the scoring record's i, rtWeight ti). The sheet's replay of this subject reads no pooled photo numbers, so an answer logged before the term was logged keeps its weight: a log with no such answer replays as before; every player replayed at once, silently (rule D6)",
      // No card (rule D6).
      msg: null
    },
    {
      v: 7,
      at: '2026-11-23',
      why: "The level's answer count follows the log (rule D9; Q322, Q330, Pierre, 2026-11-09), as the corals' rules version 15: the replay's count of the player's answers wins over the device's also when the device counts more, and a level with no answer in the log keeps none; the app's checkpoints count on their own answer clock (model.js tally). A device whose count agrees with the log keeps it; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D6).
      msg: null
    },
    {
      v: 8,
      at: '2026-11-27',
      why: "The replay counts each answer id once (REE-351; rule D5), as the corals' rules version 16: a log that holds an id twice counts that answer once. A log with each id once replays as before; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    },
    {
      v: 9,
      at: '2026-11-30',
      why: 'A Find the X\'s photo tapped is no name given (REE-26 point 11 a with REE-338 and REE-343, Pierre, 2026-11-27 ~08:43 Manila: «ok»): a wrong tap on "Find the A" stays a miss on A and a mix-up of the pair (its offers and mix-ups counted for the pair, its traps and its coverage), and no longer counts against the unit of the photo tapped (its recent results, run, exam, learned mark and false-alarm rate: scoreAnswer fx, faOf, replayProgress); and, as the corals\' rules version 17, an answer is scored only once its photos are in, a photo that failed for good out of its difficulty. The replay reads |f from the log, so every Find the X answered wrong replays the new way; every player replayed at once, silently (rule D6), the leaderboard included (rule D8)',
      // No card (rule D5).
      msg: null
    },
    {
      v: 10,
      at: '2026-12-02',
      why: "The species' hidden checklist (REE-27, Q395; Pierre, 2026-11-26 13:38 Manila, (g): «ok. A ce stade c'est moins grave qu'on ralentisse un peu»): the sheet's replay keeps one box per species unit (bx), ticked by right answers on two different days, each on a photo never shown to the player at Advanced or above (or an exam question), unticked by a miss on the species, shown or given for another (replayProgress, bxStep). No bar moves and nothing reads the box yet; every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    },
    {
      v: 11,
      at: '2026-12-02',
      why: "Unit ids spelt subject:rank:Key (docs/reviews/2026-11-23-one-id-scheme.md §3 step 6b; REE-256; Pierre, 2026-11-26 17:18 Manila, «ok pour les 2»), as the sea slugs' rules version 7: the fish's units are fish:family:Damselfishes, fish:genus:Naso, fish:species:s091 and fish:sciname:s091 in the replay, the saved copies and the log it reads (every row of either spelling, and of the first course's entries t01 to t63, is read as the scheme's); no rule changes. Every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    },
    {
      v: 12,
      at: '2026-12-08',
      why: "The player state switched on, as the corals' rules version 19 (REE-395; Pierre, 2026-12-08 05:21 Manila, «ok, construis la mémoire photo puis active les deux»; REE-406 Q1, «ok»): every answer moves the state's parts by one surprise, the time observed with its links at 0, with the model the sheet serves (sv; no photo memory: the fish's fit has none). Every player replayed at once under it, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null,
      state: true,
      sv: 'm13pdeql'
    },
    {
      v: 13,
      at: '2026-12-12',
      why: "The Flounders and the Soles a look-alike pair (REE-514; docs/decisions/2026-12-12-flounders-soles-pair.md; Pierre, 2026-12-11 21:55 Manila and 2026-12-12 06:18, the FAO guide's Soleidae page): the instance's layer declares the pair, so fish.json gives each family the other as a look-alike, the sheet's replay counts a wrong pick of one for the other as a look-alike mix-up (treeReplayGen), and a change to an instance's look-alike pairs replays every player's progress (docs/rules/sheet.md D5, its look-alike pairs line). The state and its served model stay those of rules version 12. Every player replayed at once under it, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    },
    ...(STATE_REFIT ? [STATE_REFIT_RVS.fish] : [])
  ];
  // The rules versions of the sea slugs' progress replayed by the sheet (SUBJECTS seaslug replayed rvs), their own list
  // numbered from 1, as FISH_RVS is. No card (rules D5, D6).
  const SEASLUG_RVS = [
    {
      v: 1,
      at: '2026-11-17',
      why: "The sea slugs' progress replayed from the answer log, as the fish's (rules D8, D9; their leaderboard, Pierre, 2026-11-17): a player's sea slug progress is replayed by the sheet from their sea slug answers with the same engine; the log is the only reference, a bar may go down.",
      msg: null
    },
    {
      v: 2,
      at: '2026-11-19',
      why: "The species by their scientific names (docs/reviews/2026-11-18-species-step2-plan.md §2.6, §2.7; Q397, Q398, Pierre, 2026-11-18) and the smaller faults (Q394 A, Pierre, 2026-11-17): the sheet's replay reads every species under its genus unit as a unit (treeSpUnits 'sci', sci:<species id>, Goniobranchus sp. 5 as sci:xgoniobranchussp5; the other species of its family as its look-alikes, its genus the unit it starts from), so a wrong pick of one counts against it (rule L2); its genus alone typed counts as a quarter of a miss, never a gain (core.js PART). A log with no such answer replays as before; every player replayed at once, the leaderboard included (rules D8, D9), silently (rule D6)",
      msg: null
    },
    {
      v: 3,
      at: '2026-11-21',
      why: "The player's time net of the photo's (Q452, Pierre, 2026-11-21), as the corals' rules version 13 and the fish's 6: a right answer's time weight takes off z its photos' time term as the game logged it (the scoring record's i). The replay reads no pooled photo numbers, so an answer logged before keeps its weight: a log with no such answer replays as before; every player replayed at once, silently (rule D6)",
      msg: null
    },
    {
      v: 4,
      at: '2026-11-23',
      why: "The level's answer count follows the log (rule D9; Q322, Q330, Pierre, 2026-11-09), as the corals' rules version 15 and the fish's 7: the replay's count of the player's answers wins over the device's also when the device counts more, and a level with no answer in the log keeps none; the app's checkpoints count on their own answer clock (model.js tally). A device whose count agrees with the log keeps it; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      msg: null
    },
    {
      v: 5,
      at: '2026-11-27',
      why: "The replay counts each answer id once (REE-351; rule D5), as the corals' rules version 16 and the fish's 8: a log that holds an id twice counts that answer once. A log with each id once replays as before; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      msg: null
    },
    {
      v: 6,
      at: '2026-11-30',
      why: "A Find the X's photo tapped is no name given (REE-26 point 11 a with REE-338 and REE-343, Pierre, 2026-11-27 ~08:43 Manila: «ok»), as the fish's rules version 9: a wrong tap stays a miss on the unit asked and a mix-up of the pair, and no longer counts against the unit of the photo tapped; an answer is scored only once its photos are in. Every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      msg: null
    },
    {
      v: 7,
      at: '2026-12-01',
      why: "Unit ids spelt subject:rank:Key (docs/reviews/2026-11-23-one-id-scheme.md §3 step 6a; REE-256; Pierre, 2026-11-26 17:18 Manila, «ok pour les 2»): the sea slugs' units are seaslug:genus:Goniobranchus, seaslug:family:Chromodorididae, seaslug:sciname:s119434 in the replay, the saved copies and the log it reads (every row of either spelling is read as the scheme's); no rule changes. Every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      msg: null
    },
    {
      v: 8,
      at: '2026-12-02',
      why: "The species' hidden checklist (REE-27, Q395), as the fish's rules version 10: the replay keeps one box per species unit (bx), ticked by right answers on two different days, each on a photo never shown to the player at Advanced or above (or an exam question), unticked by a miss on the species, shown or given for another. No bar moves and nothing reads the box yet; every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      msg: null
    },
    {
      v: 9,
      at: '2026-12-08',
      why: "The player state switched on, as the corals' rules version 19 and the fish's 12 (REE-395; Pierre, 2026-12-08 05:28 Manila: «J'ai du mal à voir qu'est-ce qui justifierait de ne pas utiliser le nouveau moteur pour les limaces de mer»): their model is the coarser level above, the corals' and the fish's pooled, until their own answers estimate it (sv; no time block: the measure cannot tell). Every player replayed at once under it, silently (rule D6), the leaderboard included (rule D8)",
      msg: null,
      state: true,
      sv: 'm1f46p06'
    },
    ...(STATE_REFIT ? [STATE_REFIT_RVS.seaslug] : [])
  ];
  // A subject's rules versions (the corals' RVS, another subject's SUBJECTS replayed rvs) and the last of them (0: none).
  const rvsOf = id => {
    const S = subjectOf(id);
    return S.replay ? RVS : S.replayed && typeof S.replayed.rvs === 'function' ? S.replayed.rvs() : [];
  };
  const rvOf = id => (L => (L.length ? L[L.length - 1].v : 0))(rvsOf(id));
  // Whether a replay under rules version rv of subject id reads the variant table (FISH_RVS vars): this device's answers
  // replayed on top of the sheet's then recompute a unit's variant groups left (vl) with them.
  const rvVars = (id, rv) => rvsOf(id).some(e => e && e.vars && e.v <= rv);
  // The player state's switch (docs/LEARNING.md "The player state", its switch; docs/decisions/2026-12-08-player-state-served.md):
  // a subject scores with the state from the rules version of its list that says state: true (rule D5: switching it on
  // appends that entry, msg null, and the sheet replays every player's log under the state, the leaderboards with it,
  // rule D8). rvState(id, rv): whether a replay under rules version rv of subject id runs the state (Code.gs rplMake_);
  // stateOn(id): whether the subject's rules in force do (the game: model.js stateQ). Switched on by RVS 19, FISH_RVS 12
  // and SEASLUG_RVS 9 (docs/decisions/2026-12-08-player-state-switched-on.md), each refit a further entry naming its model
  // (the refit of 2026-12-11: STATE_REFIT, above); switched off again by a further entry of
  // the subject's list that says state: false (the last entry that says either wins).
  const rvState = (id, rv) =>
    (L => !!L.length && L[L.length - 1].state === true)(rvsOf(id).filter(e => e && typeof e.state === 'boolean' && e.v <= rv));
  const stateOn = id => rvState(id, rvOf(id));
  // Whether any subject's rules switch it on (the app and the admin ask the sheet for the models only then).
  const stateAny = () => SUBJECTS.some(S => stateOn(S.id));
  // The model version a rules version of subject id runs (the sv of its last entry with state: true at or below rv; '' for
  // none, or when a later one switched it off), and the model of models ({subject: M}) for it: only one whose own v is that version (a device holding the
  // model of an earlier fit must not score or replay under a refit's rules version), else null.
  const stateSv = (id, rv) =>
    rvState(id, rv)
      ? (L => (L.length && typeof L[L.length - 1].sv === 'string' ? L[L.length - 1].sv : ''))(
          rvsOf(id).filter(e => e && e.state === true && e.v <= rv)
        )
      : '';
  function stateModelOf(id, rv, models) {
    const M = isObj(models) && isObj(models[id]) ? models[id] : null,
      sv = stateSv(id, rv);
    return M && (!sv || M.v === sv) ? M : null;
  }
  // The models the sheet serves now, of the tables it holds (tables: [{subject: M}], Code.gs STATE_MODEL_ then
  // STATE_REFIT_, a refit built switched off): each subject's is the first table's, unless a later table holds the
  // model its rules in force name (stateSv) and the first does not. So appending a subject's refit entry to its rules
  // (STATE_REFIT) is what makes the sheet serve and replay its refitted model; until then every reply and every replay
  // read the first table, as before.
  function stateServing(tables) {
    const out = {};
    (Array.isArray(tables) ? tables : []).filter(isObj).forEach(T =>
      Object.keys(T).forEach(s => {
        if (!isObj(T[s])) return;
        const sv = stateSv(s, rvOf(s)),
          had = Object.prototype.hasOwnProperty.call(out, s);
        if (!had || (sv && T[s].v === sv && out[s].v !== sv)) out[s] = T[s];
      })
    );
    return out;
  }
  // The script that serves the player state's model (Code.gs STATE_MODEL_, ?stm=1) and replays with it (rule
  // D4): the game scores with the state only from a reply of this version on (model.js stateQ). A model in an older
  // script's reply is never read.
  const STATE_SHEET = 275;
  // The script whose light saves rebuild a record's photo memory entry by entry (delta.js dataPatch m, DZ_DEEP; rule D4):
  // the app sends only the observations that changed from this version on (sync.js dzDeep), the memory whole with its
  // record before. Changes nothing while no record holds a photo memory (the state switched off).
  const DZ_SM_SHEET = 276;
  // The script that serves each subject's time block in its model (M.t, Code.gs STATE_MODEL_; REE-406 lane T4) and
  // replays with it (rule D4): a model from an older script's reply is read without one (stateServed), so a device reads
  // the seconds and the enlarging mark only with the block the sheet's own replays read.
  const STATE_TIME_SHEET = 278;
  // The served models ({subject: M}) as an app reads them from a reply of script version v: none below STATE_SHEET; below
  // STATE_TIME_SHEET each model without its time block (a new object, the models untouched); the models as served from it.
  function stateServed(models, v) {
    if (!isObj(models) || !(Number(v) >= STATE_SHEET)) return null;
    if (Number(v) >= STATE_TIME_SHEET) return models;
    const out = {};
    Object.keys(models).forEach(s => {
      const M = models[s];
      out[s] = isObj(M) && 't' in M ? Object.fromEntries(Object.entries(M).filter(([k]) => k !== 't')) : M;
    });
    return out;
  }
  // The gate floor (rule D4): a sheet script version confirmed live, never the version the app is built against (Pages
  // deploys on a push to main, the script only at its next self-update, so the build's VERSION can run ahead of the live
  // script). Confirmed live: the sheet's Deploy log shows that version deployed and a serving check OK (Pierre,
  // 2026-12-02). The app reads the script version as at least this (sync.js sheetV), also before any reply (a new device,
  // an offline first launch), and no gate is left at or below it (tests/gates.test.js lists those removed). Raised by
  // hand in a PR; never above main's VERSION (the ratchet in tests/gates.test.js). Not a gate: tools/sheet_version.py
  // leaves it alone.
  const SHEET_FLOOR = 245;
  // The opening hold reads each answer's full prediction, the logged e with its format offset (holdE; REE-376, Pierre,
  // 2026-12-02 07:28: «2 oui»), from the script whose hold_ sums it so (rule D4): the device's live steps (model.js
  // holdStep through holdRead) and its sum of the sheet's h with the queued answers (holdSync, which reads the reply's own
  // v) do so only from there; before, the logged e alone, as the script before it sums. Changes no progress: no rules
  // version (rule D5).
  const HOLD_SHEET = 251;
  // The hold reads an answer the player state scored with a format part of its own (its scoring record's b) as its e
  // alone, without the sheet's format offset (holdE; REE-472), from the script whose hold_ sums it so (rule D4): the
  // device's holdRead does so only from there; before, with the offset, as the script before it sums. No rules version
  // (rule D5).
  const HOLD_STATE_SHEET = 291;
  // The record format of an answer: the keys of a logged entry and what each means (docs/spec/answer.md "The fields").
  // 1: the first format stamped, with the Context and Offered columns. Raised by one whenever a key is added
  // or removed or changes meaning, with its line in docs/spec/answer.md "Record formats", so a reader can tell a blank
  // that means "not recorded then" from one that means "none".
  const ANS_FMT = 1;
  // An answer's Context (the Answers' Context, docs/spec/answer.md; docs/decisions/2026-11-27-answers-context-offered-columns.md,
  // with the Offered, offerOf): what produced it on the device, b the app build
  // that recorded it (sync.js appVer: "<build>-<hash>"; left out on a copy that has none), r the rules version of its
  // subject the device scored it under (rvOf), f the record format (ANS_FMT). The script adds its own version (v) when
  // it logs it (Code.gs context_). ctxRec: the same, each field checked, as the sheet keeps it ({} when none holds).
  const CX_B = /^[A-Za-z0-9._-]{1,40}$/;
  function ctxRec(x) {
    const o = {},
      n = v => Number.isInteger(v) && v >= 0 && v <= 99999;
    if (!isObj(x)) return o;
    if (typeof x.b === 'string' && CX_B.test(x.b)) o.b = x.b;
    if (n(x.r)) o.r = x.r;
    if (n(x.f)) o.f = x.f;
    return o;
  }
  // The record format a subject's answers carry: SEL_FMT (3: format 2's ids, and the selection record, below, in the Context)
  // once its units are spelt subject:rank:Key (SUBJECTS renamed scheme), else ANS_FMT; docs/spec/answer.md "Record formats".
  const SEL_FMT = 3;
  const ansFmtOf = S => (S && S.renamed && S.renamed.scheme ? SEL_FMT : ANS_FMT);
  const ctxOf = (b, r, S) => ctxRec({b, r, f: ansFmtOf(S)});
  // What a question showed (the Answers' Offered, docs/spec/answer.md "Offered"; REE-26 point 11(b)): every stimulus on
  // screen with its role, in the order shown, one rule for every format, each item [role, unit, what]:
  //   t: a photo of the unit asked (a corallites hint seen included, one left closed not): [t, unit, file stem];
  //   d: a photo of another unit shown beside it as a choice (a Find the X's decoy tile): [d, unit, file stem];
  //   a: the name asked (a Find the X's prompt): [a, unit, form];
  //   c: a name offered as a choice (the right one included): [c, unit, form];
  //   r: a typed answer's option set, as a rule: [r, the class asked (its rank, and its kind of name when it has one),
  //      'names'] (every name the game knows for a unit of that class in the answer's content, cv: quiz.js typeMatch).
  // form: how a name showed (OF_FORMS): c a common name, s a scientific one, then the other kind when a line under it
  // showed one too (cs, sc). A photo without a file id (an iNaturalist candidate not downloaded yet) is there with an
  // empty stem. In: t the unit asked; ph the file stems of its photos shown; tiles [[unit, stem]] the
  // photos offered as the choices (a Find the X: t's photo is t, the others d), with the name asked; chs the names
  // offered; form(unit) their form; rule the class of a typed answer ('' none).
  const OF_FORMS = ['c', 's', 'cs', 'sc'];
  function offerOf({t, ph = [], tiles = null, chs = [], form = () => 's', rule = ''}) {
    const L = [];
    if (tiles) {
      L.push(['a', t, form(t)]);
      tiles.forEach(([n, f]) => L.push([n === t ? 't' : 'd', n, f]));
    } else ph.forEach(f => L.push(['t', t, f]));
    chs.forEach(n => L.push(['c', n, form(n)]));
    if (rule) L.push(['r', rule, 'names']);
    return L;
  }
  // Offered as the sheet keeps it (Code.gs offered_): a list of at most OF_MAX.n items, each checked; null when any
  // fails (the cell is then written blank, never a part of what was shown). Caps sized for the long readable ids to
  // come (REE-311 point 9: subject:rank:Key, at most 33 characters measured on 1,359 ids): a unit or a photo at most 80
  // characters, the cell at most 2,000.
  const OF_MAX = {n: 12, unit: 80, ph: 80, cell: 2000};
  const OF_UNIT = /^[A-Za-z][A-Za-z0-9 :_.-]*$/,
    OF_PH = /^[A-Za-z0-9_.-]*$/,
    OF_CLASS = /^[a-z]{1,20}(:[a-z]{1,10})?$/;
  function offerRec(x) {
    if (!Array.isArray(x) || !x.length || x.length > OF_MAX.n) return null;
    const ok = it => {
      if (!Array.isArray(it) || it.length !== 3 || !it.every(s => typeof s === 'string')) return false;
      const [r, u, w] = it;
      if (r === 'r') return OF_CLASS.test(u) && w === 'names';
      if (u.length > OF_MAX.unit || !OF_UNIT.test(u)) return false;
      if (r === 't' || r === 'd') return w.length <= OF_MAX.ph && OF_PH.test(w);
      return (r === 'a' || r === 'c') && OF_FORMS.includes(w);
    };
    if (!x.every(ok)) return null;
    const L = x.map(it => it.slice());
    return JSON.stringify(L).length <= OF_MAX.cell ? L : null;
  }
  // An answer's selection record (docs/LEARNING.md "Selection in shadow"; docs/reviews/2026-12-02-selection-record-design.md
  // section 2.1; REE-377): how its question was chosen, the entry's sl, which the sheet keeps in the Context as s (Code.gs
  // context_). Its keys in this order: v the selection policy version (model.js SEL_V), t the aim, ta the temporary aim,
  // r the route that chose the question (SEL_ROUTES), pp the planned prediction, pd the prediction as scored, wa an Again's
  // waiting age (answers since its mix-up), sa and sb the shadow selectors' choices [unit, chance], fb selector B's
  // fallback (SEL_FBS), pl the pool's stamp. The bracket served (model.js SERVE, bracketPick) adds: tb its target when the
  // running balance moved it off the aim in force, of the chances of the question's offers (SEL_OFS at most, the first the
  // one draw's own, which is the baseline rule's question), bf why no offer was in the band (SEL_FBS), and, when the
  // baseline rule would have served an Again or a duel proposed before, s0 that question [unit, chance] and r0 its route.
  // The offer generator (model.js photoSet, genRec; REE-395) adds g, one text (genPack, genRead): its version, then one
  // entry an offer in of's order, each offer's observation tag, its share of the weight left when drawn, its chance to be
  // served given the offers and its photo memory bucket, and a mark on a calibration question (rule L3's exploring share).
  // The offers over the whole tree in shadow (model.js wholeOffers; REE-395) add o, one text (offPack, offRead), last, and
  // before it the marks of the inputs they read that the answer log does not hold (model.js offerMarks; Pierre, 2026-12-10
  // 06:05; docs/decisions/2026-12-10-offer-inputs-logged.md), so an offline replay can rebuild them (REE-462, to come):
  // pl the pool's stamp (then on every record with o), ps the pooled statistics' stamp, mt the stamp of the effective
  // sets of the units met and ready, md the served state model's stamp (none with no model), fl the
  // first-launch answer in force (a CHOICE id), im 1 when the player said "I'm at IMR" (none otherwise). Each stamp: 6
  // characters of a hash (SEL_STAMP). ck (REE-517; docs/decisions/2026-12-12-offer-replay-inputs-kept.md): on a
  // comeback's question, the clock its offers read each unit's recall at (model.js recallAt), in ms since 1970, whole, from CK_MIN to CK_MAX; only
  // beside o. A comeback's record without it was made by an app that did not log it (its build b says which).
  // The value draw in shadow on those offers (model.js valueDraw; docs/decisions/2026-12-11-value-draw-shadow.md; Pierre,
  // 2026-12-11 10:18) adds vd after o, one text (vdPack, vdRead): what it would have served of the offers o holds.
  // selCheck: the record as the sheet keeps it, each key checked, an
  // unknown one left out; null when v or r is missing, any key fails or it passes SEL_MAX characters (the Context then keeps
  // no s, the answer is logged as ever). Logged only: no score, replay or rule reads it, so it needs no rules version (rule D5).
  // SEL_MAX: the record before o (348 at its longest, 409 with the offers' marks) plus o at its longest (OFF_MAX) and vd at
  // its longest (VD_MAX), each with its key: 805 (tests/offers.test.js measures it).
  const SEL_KEYS = [
      'v',
      't',
      'ta',
      'tb',
      'r',
      'pp',
      'pd',
      'wa',
      'of',
      'g',
      'bf',
      's0',
      'r0',
      'sa',
      'sb',
      'fb',
      'pl',
      'ps',
      'mt',
      'md',
      'fl',
      'im',
      'ck',
      'o',
      'vd'
    ],
    SEL_STAMP = /^[0-9a-z]{6}$/,
    selStamp = t => hash53(String(t)).slice(-6).padStart(6, '0'),
    SEL_ROUTES = ['draw', 'open', 'again', 'duel', 'findx', 'exam', 'comeback', 'custom'],
    SEL_FBS = ['one', 'near', 'hard', 'easy', 'gap'],
    SEL_OFS = 6,
    SEL_MAX = 805,
    // a comeback's clock (ck): from 2026-01-01 to 2100-01-01, 13 digits
    CK_MIN = Date.UTC(2026, 0, 1),
    CK_MAX = Date.UTC(2100, 0, 1);
  // The offers over the whole tree (model.js wholeOffers; docs/spec/answer.md "Context" o; the decision:
  // docs/decisions/2026-12-09-whole-tree-offers-shadow.md): complete questions sampled over every unit met and in play and
  // every format, with no unit drawn first, each with the probability it was sampled with and its predicted chance. One
  // text, fields apart by a space:
  // - the generator's version, then s when the chances are the player state's, e when they are today's scorer's (no state
  //   model served);
  // - the universe's size in each stratum, in OFF_S's order (names, Again, duels, Find the X, typed), by commas: a stratum
  //   of N cells gives each of its m offers the chance m / N to be sampled, m read from the offers' formats;
  // - the offers, by commas: each its format (0 to 3: four names with that many look-alike traps; a an Again, d a duel,
  //   two names; f a Find the X, four tiles; t typed), its unit's 5-character tag, its observation's, and for an Again or
  //   a duel the other unit's;
  // - their chances of a right answer, to 2 decimals, no leading 0;
  // - the spread of each chance's logit (the square root of the state's variance), to 2 decimals; - for today's scorer;
  // - how many observations each one's was drawn among (its chance 1 / c, given its cell);
  // - each one's photo memory bucket (core.js memBucket), one digit an offer.
  // For example "1s 208,6,12,40,52 2k3f9ax1b2c,ak3f9aqz0p1lm8n9 .82,.64 .71,.93 14,9 01". OFF_N offers at most, OFF_MAX
  // characters at most.
  const OFF_S = ['n', 'a', 'd', 'f', 't'],
    OFF_N = 12,
    OFF_MAX = 300;
  const offNum = x => {
    const t = String(Math.round(Number(x) * 100) / 100);
    return t.startsWith('0.') ? t.slice(1) : t;
  };
  // o: {v, src: 's' | 'e', N: {stratum: size}, of: [{f, u, ob, b}], p, sd (null for e), c, mb}; '' when it would not read.
  function offPack(o) {
    const s = [
      o.v + o.src,
      OFF_S.map(k => o.N[k] || 0).join(','),
      o.of.map(x => x.f + x.u + x.ob + (x.b || '')).join(','),
      o.p.map(offNum).join(','),
      o.src === 's' ? o.sd.map(x => offNum(Math.min(99, x))).join(',') : '-',
      o.c.join(','),
      o.mb
    ].join(' ');
    return offRead(s) ? s : '';
  }
  // o read back: {v, src, N, of: [{f, s: its stratum, u, ob, b}], p, sd (null for e), c, mb}, or null when it does not check.
  function offRead(s) {
    if (typeof s !== 'string' || s.length > OFF_MAX) return null;
    const f = s.split(' '),
      h = /^([1-9][0-9]?)([se])$/.exec(f[0] || '');
    if (f.length !== 7 || !h) return null;
    const N = f[1].split(','),
      toks = f[2].split(','),
      n = toks.length,
      num = (t, hi) =>
        t.split(',').map(x => (/^[0-9.]{1,5}$/.test(x) && isFinite(Number(x)) && Number(x) >= 0 && Number(x) <= hi ? Number(x) : NaN));
    if (N.length !== OFF_S.length || !N.every(x => /^(0|[1-9][0-9]{0,5})$/.test(x)) || n < 1 || n > OFF_N) return null;
    const of = toks.map(t => {
      const m = /^([0-3tf])([0-9a-z]{5})([0-9a-z]{5})$/.exec(t) || /^([ad])([0-9a-z]{5})([0-9a-z]{5})([0-9a-z]{5})$/.exec(t);
      return m ? {f: m[1], s: /[0-3]/.test(m[1]) ? 'n' : m[1], u: m[2], ob: m[3], ...(m[4] ? {b: m[4]} : {})} : null;
    });
    const p = num(f[3], 1),
      sd = h[2] === 's' ? num(f[4], 99) : f[4] === '-' ? null : [NaN],
      c = f[5].split(',').map(x => (/^[1-9][0-9]{0,5}$/.test(x) ? Number(x) : NaN));
    if (of.some(x => !x) || p.length !== n || c.length !== n || (sd && sd.length !== n) || !new RegExp(`^[0-3]{${n}}$`).test(f[6]))
      return null;
    if ([...p, ...c, ...(sd || [])].some(isNaN)) return null;
    const Ns = Object.fromEntries(OFF_S.map((k, i) => [k, Number(N[i])]));
    // no stratum gives more offers than it has cells
    if (OFF_S.some(k => of.filter(x => x.s === k).length > Ns[k])) return null;
    return {v: Number(h[1]), src: h[2], N: Ns, of, p, sd, c, mb: f[6]};
  }
  // The value draw's text vd (model.js valueDraw, offerTag; docs/spec/answer.md "Context"; the decision:
  // docs/decisions/2026-12-11-value-draw-shadow.md): fields apart by a space, the draw's version (model.js VALUE_V), the
  // index in o of the offer it would have served, each of o's offers' chance to be served given them, in o's order (to 4
  // decimals, no leading 0, by commas: a length that stays bounded, a chance under 0.00005 reading 0), and why it fell back
  // (one, nv; - for the tilted draw). For example "1 3 .1204,.0003,0,.6113,.268,0,0,.0004 -". The offers' sampling chances
  // are o's (N, the formats, c). VD_MAX: its longest, two digits each for the version and the index, OFF_N chances of 5
  // characters and their commas, the longest fallback.
  const VD_FBS = ['one', 'nv'],
    VD_MAX = 2 + 1 + 2 + 1 + (6 * OFF_N - 1) + 1 + 3;
  const vdNum = x => {
    const t = String(Math.round(Number(x) * 1e4) / 1e4);
    return t.startsWith('0.') ? t.slice(1) : t;
  };
  // vd: {v, i, pr, fb}; '' when it would not read.
  function vdPack(d) {
    const s = [d.v, d.i, d.pr.map(vdNum).join(','), d.fb || '-'].join(' ');
    return vdRead(s) ? s : '';
  }
  // vd read back: {v, i, pr, fb ('' for the tilted draw)}, or null when it does not check: OFF_N chances at most, the index
  // among them, their sum 1 to their rounding.
  function vdRead(s) {
    if (typeof s !== 'string' || s.length > VD_MAX) return null;
    const f = s.split(' ');
    if (f.length !== 4 || !/^[1-9][0-9]?$/.test(f[0]) || !/^(0|[1-9][0-9]?)$/.test(f[1]) || !['-', ...VD_FBS].includes(f[3])) return null;
    const pr = f[2].split(',').map(x => (/^(0|1|\.[0-9]{1,4})$/.test(x) ? Number(x) : NaN)),
      i = Number(f[1]);
    if (pr.length < 1 || pr.length > OFF_N || pr.some(isNaN) || i >= pr.length) return null;
    if (Math.abs(pr.reduce((a, x) => a + x, 0) - 1) > pr.length * 0.00005 + 1e-9) return null;
    return {v: Number(f[0]), i, pr, fb: f[3] === '-' ? '' : f[3]};
  }
  // The generator's text g (model.js genRec; docs/spec/answer.md "Context"): fields apart by a space, the version (left
  // out when it is 1, the first: a version is 1 or 2 digits, the tags 5 or more characters), the offers' 5-character
  // observation tags joined, each offer's share of the weight still left when it was drawn (its chance to be drawn then,
  // the factor the chance of the offers multiplies) and their chances to be served given them (each to 4 significant
  // digits, no leading 0, by commas; the first rows have 3, which read the same), one memory bucket digit an offer, then c
  // on a calibration question: "k3f9a01xzqp0c7d .4123,.2331,.1809 .8894,.1106,0 010". One key, about half the characters of
  // six (the answer's stored queue: tools/answercost-budget.json; docs/decisions/2026-12-07-selection-record-generator.md).
  const genNum = x => {
    const t = String(Number(Number(x).toPrecision(4)));
    return t.startsWith('0.') ? t.slice(1) : t;
  };
  const genPack = (gen, sv) =>
    [
      ...(gen.gv === 1 ? [] : [gen.gv]),
      gen.ob.join(''),
      gen.si.map(genNum).join(','),
      sv.map(genNum).join(','),
      gen.mb,
      ...(gen.cq ? ['c'] : [])
    ].join(' ');
  // g read back: {gv, ob, si, sv, mb, cq}, or null when it does not check (SEL_OFS offers at most, as many in each field). A
  // chance reads at any number of digits up to 10 characters, so the 3-digit rows and the 4-digit ones both read.
  function genRead(g) {
    if (typeof g !== 'string' || g.length > 200) return null;
    const f = g.split(' '),
      gv = /^[1-9][0-9]?$/.test(f[0]) ? Number(f.shift()) : 1;
    if (f.length !== 4 && !(f.length === 5 && f[4] === 'c')) return null;
    const n = f[0].length / 5,
      nums = t =>
        t.split(',').map(x => (/^[0-9.e-]{1,10}$/.test(x) && isFinite(Number(x)) && Number(x) >= 0 && Number(x) <= 1 ? Number(x) : NaN)),
      si = nums(f[1]),
      sv = nums(f[2]);
    if (!Number.isInteger(n) || n < 1 || n > SEL_OFS || !/^[0-9a-z]+$/.test(f[0]) || !new RegExp(`^[0-3]{${n}}$`).test(f[3])) return null;
    if (si.length !== n || sv.length !== n || [...si, ...sv].some(isNaN)) return null;
    return {gv, ob: f[0].match(/.{5}/g), si, sv, mb: f[3], cq: f.length === 5 ? 1 : 0};
  }
  function selCheck(x) {
    if (!isObj(x)) return null;
    const chance = v => typeof v === 'number' && isFinite(v) && v >= 0 && v <= 1,
      count = v => Number.isInteger(v) && v >= 0 && v <= 99999,
      pick = v =>
        Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && v[0].length <= OF_MAX.unit && OF_UNIT.test(v[0]) && chance(v[1]),
      ok = {
        v: v => Number.isInteger(v) && v >= 1 && v <= 9999,
        t: chance,
        ta: chance,
        tb: chance,
        r: v => SEL_ROUTES.includes(v),
        pp: chance,
        pd: chance,
        wa: count,
        of: v => Array.isArray(v) && v.length >= 1 && v.length <= SEL_OFS && v.every(chance),
        g: v => !!genRead(v),
        bf: v => SEL_FBS.includes(v),
        s0: pick,
        r0: v => SEL_ROUTES.includes(v),
        sa: pick,
        sb: pick,
        fb: v => SEL_FBS.includes(v),
        pl: v => typeof v === 'string' && /^[0-9a-z]{8}$/.test(v),
        ps: v => typeof v === 'string' && SEL_STAMP.test(v),
        mt: v => typeof v === 'string' && SEL_STAMP.test(v),
        md: v => typeof v === 'string' && SEL_STAMP.test(v),
        fl: v => typeof v === 'string' && !!startOpt(v),
        im: v => v === 1,
        ck: v => Number.isInteger(v) && v >= CK_MIN && v < CK_MAX,
        o: v => !!offRead(v),
        vd: v => !!vdRead(v)
      };
    if (x.v === undefined || x.r === undefined) return null;
    const o = {};
    for (const k of SEL_KEYS) {
      if (x[k] === undefined) continue;
      if (!ok[k](x[k])) return null;
      o[k] = Array.isArray(x[k]) ? x[k].slice() : x[k];
    }
    // as many offers in g as in of
    if (o.g && o.of && genRead(o.g).ob.length !== o.of.length) return null;
    // vd only with o, one chance for each of its offers
    if (o.vd && (!o.o || vdRead(o.vd).pr.length !== offRead(o.o).of.length)) return null;
    // ck only with o, whose chances it is the clock of
    if (o.ck !== undefined && !o.o) return null;
    return JSON.stringify(o).length <= SEL_MAX ? o : null;
  }
  // An answer's id, its attempt id: made on the device once per answer, kept with it in the queue and sent as it is at
  // every try, so the sheet logs it once whatever the retries (Code.gs logAnswers_ skips an id the Answers tab already
  // has, or one met earlier in the same send). The time in base 36 (8 characters, a letter first until 2059) and 8 random
  // characters from the device's crypto: 16 characters of a-z and 0-9, under the sheet's 20 (logIdOk).
  // Enough random characters that two answers of one millisecond never meet (the sheet would skip the second as a
  // resend). rnd: the random bytes (tests); else crypto.getRandomValues, else Math.random (a runtime without crypto,
  // never a browser the app runs in).
  const AID = 'abcdefghijklmnopqrstuvwxyz0123456789';
  function answerId(now = Date.now(), rnd) {
    const c = typeof crypto !== 'undefined' && crypto && crypto.getRandomValues ? crypto : null,
      b = rnd || (c ? c.getRandomValues(new Uint8Array(8)) : Array.from({length: 8}, () => Math.floor(Math.random() * 256)));
    return Number(now).toString(36) + Array.from(b, x => AID[x % 36]).join('');
  }
  // Whether the sheet logs an answer of this id (Code.gs logAnswers_, freshAnswers_): one with an id of a-z and 0-9 only,
  // as answerId makes it. A save's or an anonymous send's acknowledgement (log) covers only these: an entry with another
  // id, or none, is never logged, so it stays in the device's queue (sync.js logAcked, REE-351).
  function logIdOk(id) {
    return !!id && /^[a-z0-9]+$/.test(String(id));
  }
  // The content version of an answer (docs/spec/sync.md "The Answers tab", Content version): a short id of the content
  // its subject's units were built from on this device, so analyses and replays can tell which content an answer saw.
  // files: the version of each data file the units are built from, in a fixed order (app.js contentVer, fileVer); cur:
  // the curation they were built under, the subject's part only (curPart); st: the structure stamp in force
  // (structStamp). 'c' and a hash53 (12 characters at most): a letter first, so the sheet never reads it as a number.
  function contentVersion(S, cur, files, st) {
    const f = (files || []).map(x => (x == null || x === '' ? '-' : String(x)));
    return 'c' + hash53(JSON.stringify([f, hash53(JSON.stringify(curPart(S, cur))), String(st || '')]));
  }
  // The subject's part of the curation (curation.json, or its players' copy): a tree subject's own key (SUBJECTS admin
  // cur: fish, seaslug) and the root keys every subject reads (CUR_SHARED: the exclusions, read by treeGone and treePhotos
  // for the tree subjects); the first subject's (admin cur ''), the root without the other subjects' keys.
  const CUR_SHARED = ['exclude'];
  function curPart(S, cur) {
    if (!isObj(cur)) return null;
    const k = S && S.admin && S.admin.cur;
    if (k) return Object.fromEntries([k, ...CUR_SHARED].filter(x => x in cur).map(x => [x, cur[x]]));
    const own = new Set(SUBJECTS.map(X => X.admin && X.admin.cur).filter(Boolean));
    return Object.fromEntries(
      Object.keys(cur)
        .filter(x => !own.has(x))
        .map(x => [x, cur[x]])
    );
  }
  // The messages a device that last applied version `from` shows once it applied version `to`: one per version that
  // has one, oldest first; the same message (RV_CARD) once, at the last version that has it, so a device that skips
  // several versions sees one recalculation card with its progress before and after the whole jump. An apology (kind
  // 'apology', RV_SORRY) in the jump says what the standard card says, and more: the standard card is then left out.
  // skip: leave the apologies out (a player whose % did not go down: progress.js rvNoticeAdd), the standard card back.
  // sid: the subject whose rules versions they are (rvsOf: the corals' RVS by default, fish FISH_RVS).
  const rvMsgs = (from, to, skip = false, sid) => {
    // A jump to a version without a card (rule D6) shows none, not even the card of a version it skips.
    const V = (sid ? rvsOf(sid) : RVS).find(x => x.v === to);
    if (V && !V.msg) return [];
    const L = (sid ? rvsOf(sid) : RVS)
      .filter(x => x.v > (from || 0) && x.v <= to && x.msg && !(skip && x.msg.kind === 'apology'))
      .filter((x, i, A) => !A.slice(i + 1).some(y => y.msg === x.msg));
    return L.some(x => x.msg.kind === 'apology') ? L.filter(x => x.msg !== RV_CARD) : L;
  };

  // Full replay (docs/LEARNING.md "Full replay"; docs/spec/sync.md "Full replay"): every player's progress rebuilt from
  // the answer log, in time order, with today's rules, every answer through scoreAnswer. rows: the answer log (the
  // sheet's readAnswers rows, Code.gs rowOf_, or the app's own through logRow: [id, time ms, genus shown, answered,
  // right 0|1, mode, photos, expected e, ability th, new photos, choices, (11: unused here), seconds (null without),
  // the enlarging mark (13: 0 or 1, null without), (14 to 17: unused here), the rank asked (18: logRank), (19 to 21:
  // unused here), the scoring record (LOG_SC: scoreRec, null without)]; the mark and the rank are read by the player
  // state's time block only, o.state). o: gen (the units: look-alikes
  // look, family fam), mem (?stats=1 mem; the prior without), conf (?stats=1 conf), since ({id: time ms}: only the
  // answers after a reset), memory false (no photo memory) and time false (no response time) for a what-if, fmt
  // (?stats=1 fmt, for a row without a scoring record; one with it replays its own o), start ({id: player}: a replay to
  // go on from, as returned here, the sheet's with this device's unconfirmed answers on top; copied, never changed),
  // onAnswer(row, {d, fam, cf, k, w, look, e, th}: e and th the chance and the ability before the answer), dom false (the
  // moving average instead of the bar), gd (the genus offsets for rows logged without them), vars (the variant table),
  // starts (the first-launch records by player), state (the player state in place of the Elo steps, switched off: no
  // served replay passes it; {M, keys(row), ph(row): the row's memory keys, its photos without it, fix}, ability.js
  // stateParts). Returns {id:
  // {P: {unit: {dp, ds, ok, ko, h, ps, off, conf, u, th, lt, vr, streak, at, du, lx, lm, bx}, '~level': {ok, ko, th, vr,
  // at, rt}}, n, used, rep}}: pg in place of dp and ds with dom false or from a start record that holds one; u the
  // answers that moved the bar, du a look-alike duel won, lx the last miss on it shown or given, lm the last that took
  // it below the keep rule (keepsMark); bx a species' box (bxStep); n the rows read, used those replayed, rep those on a photo already shown.
  // MEM_LOGGED, CF_LOGGED: from then the logged e includes the photo memory, then the mix-ups term, taken out again for
  // an older row's difficulty. The mastery exam is not replayed (replayedOf).
  const MEM_LOGGED = Date.UTC(2026, 10, 3, 4, 46); // from then the app's logged e includes the photo memory
  // From then the app's logged e includes its mix-ups term (model.js confTerm; the instant tools/abilityeval.js CF_FROM
  // reads on the sheet's wall clock), taken out again here. An app not yet updated logs a few answers without it after.
  const CF_LOGGED = Date.UTC(2026, 10, 3, 15, 35);
  // The first-launch record's history (docs/spec/cards.md "The record", h): an append-only list of timestamped events,
  // merged between devices as a union (startUnion), from which the answer, the silent ease and the prior at any time
  // are derived (startNorm, startPriorAt): a choice event [c, answers then, time, via], an ease event [the band below,
  // answers then, time, 'ease', the answer it eased, the time of that answer's choice event]. Every event is kept and
  // the list never compacted (that would not commute with the union); START_CAP is only a safety bound.
  const START_CAP = 200;
  const stTime = x => (typeof x[2] === 'number' ? x[2] : -Infinity);
  const stEase = x => x[3] === 'ease';
  const stKey = x => (stEase(x) ? `e|${x[2]}|${x[0]}|${x[4]}|${x[5]}` : `c|${x[2]}|${x[0]}`);
  function startEvents(rec) {
    if (!isObj(rec)) return [];
    const h = Array.isArray(rec.h) && rec.h.length ? rec.h : startOpt(rec.c) ? [[rec.c, rec.at || 0, rec.t, rec.via || '']] : [],
      e = rec.ease,
      ev = (
        Array.isArray(e) && startOpt(e[0]) && !h.some(x => Array.isArray(x) && stEase(x))
          ? [...h, [e[0], e[1] || 0, e[2], 'ease', rec.c]]
          : h
      ).filter(x => Array.isArray(x) && startOpt(x[0]));
    // An ease without its choice's time: the latest choice of that answer at or before it, in this record.
    return ev.map(x => {
      if (!stEase(x) || typeof x[5] === 'number') return x;
      const ch = ev
        .filter(y => !stEase(y) && y[0] === x[4] && stTime(y) <= stTime(x))
        .sort((a, b) => stTime(a) - stTime(b))
        .pop();
      return [x[0], x[1], x[2], 'ease', x[4], ch && typeof ch[2] === 'number' ? ch[2] : null];
    });
  }
  // The events of several records, once each (by kind, time and value), oldest first (a choice before an ease at the
  // same time, then by value: the same order whichever record comes first), START_CAP at most (the latest).
  function startEventsOf(...recs) {
    // One per key; between two copies of an event that differ only in their details (answers then, via), the same one
    // whichever record comes first.
    const by = new Map();
    recs.flatMap(startEvents).forEach(x => {
      const k = stKey(x),
        y = by.get(k);
      if (!y || JSON.stringify(x) < JSON.stringify(y)) by.set(k, x);
    });
    return [...by.values()]
      .sort(
        (a, b) =>
          stTime(a) - stTime(b) || (stEase(a) ? 1 : 0) - (stEase(b) ? 1 : 0) || (stKey(a) < stKey(b) ? -1 : stKey(a) > stKey(b) ? 1 : 0)
      )
      .slice(-START_CAP);
  }
  // The choice event and the ease in force at time t (Infinity: now) over a sorted event list.
  function startStateAt(ev, t) {
    let ch = null,
      ez = null;
    ev.forEach(x => {
      if (stTime(x) > t) return;
      if (!stEase(x)) ((ch = x), (ez = null));
      else if (ch && x[4] === ch[0] && x[5] === ch[2]) ez = x; // the very choice event it eased
    });
    return {ch, ez};
  }
  // A short fingerprint of a record's history (the sheet's replay cache, Code.gs replay_: a replay made with another
  // history is not reused): '' with no record.
  function startFp(rec) {
    const ev = startEventsOf(rec);
    if (!ev.length) return '';
    let h = 5381;
    const s = JSON.stringify(ev.map(x => (stEase(x) ? [x[0], x[2], 'ease', x[4], x[5]] : [x[0], x[2]])));
    for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }
  // The first-launch answer's prior at time t (CHOICE): the eased band's while an ease is in force, else the
  // answer's, 0 before the first answer (the player then played as the default player). The replay steps the ability
  // with it (o.starts).
  function startPriorAt(rec, t) {
    const {ch, ez} = startStateAt(startEventsOf(rec), t);
    return ez ? startVars(ez[0]).p : ch ? startVars(ch[0]).p : 0;
  }
  // The first-launch answer in force at time t, as startPriorAt reads it ('' for none): the player state's root starts
  // from its prior (ability.js stateRoot).
  function startChoiceAt(rec, t) {
    const {ch, ez} = startStateAt(startEventsOf(rec), t);
    return ez ? String(ez[0]) : ch ? String(ch[0]) : '';
  }
  // The player state's row inputs for a replay (replayProgress o.state) under the served model M: each row's pooled nodes
  // (stateKeys: its format, its unit, its photos' species) and what its photo memory is of (obsKey: its photos'
  // observations). pm: {photo file: [taxon, observation]} of the subject's photo records (stateKeys reads the corals'
  // species from it; a photo without a record is its own observation, with no species). fix: the pooled side read as
  // served (a device); the sheet's replay moves nothing it serves either, so it passes fix too.
  // A subject's photo records as stateOpt reads them, from parsed content files: {file: [taxon, observation]} for any
  // object with a file name f (its taxon as the state reads it, stateTaxon: its ct, the deepest confirmed, else '';
  // its observation obsKey(o), '' for none: the photo itself), the first record of a file winning. A record that
  // carries descriptor fields has them third (ability.js statePhotoRec: what a level's descriptor prior reads).
  function statePhotoMap(docs) {
    const out = {};
    const walk = x => {
      if (Array.isArray(x)) return x.forEach(walk);
      if (!isObj(x)) return;
      if (typeof x.f === 'string' && x.f && !Object.prototype.hasOwnProperty.call(out, x.f) && x.f !== '__proto__') {
        const d = statePhotoRec(x);
        out[x.f] = [stateTaxon(x), x.o ? obsKey(x.o, x.f) : '', ...(d ? [d] : [])];
      }
      Object.keys(x).forEach(k => typeof x[k] === 'object' && x[k] && walk(x[k]));
    };
    (docs || []).forEach(walk);
    return out;
  }
  // The content files a replay's photo map is read from (statePhotoMap), for subject S under model M: its replayed file,
  // else its pool's first (the corals' data file, which holds their photo records; a tree subject's units, which hold
  // none: what every replay read before); and, when a level of M starts a photo from its descriptors (statePriored),
  // its pool's game file too (as: 'gm'), which holds a tree subject's photo records and their descriptors. So a replay
  // under such a model reads the descriptors the game's own question reads (stateQuestion), and a replay under any
  // other model reads what it read before.
  function statePmFiles(S, M) {
    const P = isObj(S) && isObj(S.pool) ? S.pool : {},
      files = Array.isArray(P.files) ? P.files : [],
      first = (isObj(S) && isObj(S.replayed) && S.replayed.file) || files[0],
      gm = Array.isArray(P.as) ? files[P.as.indexOf('gm')] : undefined;
    return [first, ...(statePriored(M) && gm !== first ? [gm] : [])].filter(f => typeof f === 'string' && !!f);
  }
  // That photo map itself, read(file) giving a file's parsed content (null when it cannot be read): statePhotoMap of the
  // files statePmFiles names, the game file read whole (treeGameRead, as every reader of it), null when one is missing.
  function statePhotoMapFor(S, M, read) {
    const docs = statePmFiles(S, M).map((f, i) => {
      const d = read(f);
      return d && i ? treeGameRead(d) : d;
    });
    return docs.length && docs.every(d => !!d) ? statePhotoMap(docs) : null;
  }
  // The served models with their unit ids in the form an app holds (Code.gs doGet_ stm; core.js idAsk): each subject's
  // pooled level of units (id 'unit') keyed by ask(unit id, subject), and so its time block's (t.b), a level's centres
  // per unit (c: a descriptor prior's, statePrior) and its computed
  // guess's (gs: the pairs' two ids, shared and per format, the descriptors' units and the look-alikes they list); the
  // rest as it is. A
  // new object, the models untouched.
  function stateModelsAsk(models, ask) {
    if (!isObj(models)) return models;
    const out = {};
    Object.keys(models).forEach(s => {
      const M = models[s],
        renamed = o => Object.fromEntries(Object.keys(o).map(k => [ask(k, s), o[k]])),
        units = B =>
          (Array.isArray(B) ? B : []).map(L =>
            L && ((L.id === 'unit' && isObj(L.nodes)) || isObj(L.c))
              ? {...L, ...(L.id === 'unit' && isObj(L.nodes) ? {nodes: renamed(L.nodes)} : {}), ...(isObj(L.c) ? {c: renamed(L.c)} : {})}
              : L
          );
      // the computed guess's units (M.gs: its pairs, both ids, and its descriptors, the look-alikes they list)
      const rn = k => ask(k, s),
        keyed = (o, f) => Object.fromEntries(Object.keys(isObj(o) ? o : {}).map(k => [rn(k), f(o[k])])),
        gs = G =>
          isObj(G)
            ? {
                ...G,
                q: keyed(G.q, x => keyed(x, v => v)),
                ...(isObj(G.qf) ? {qf: Object.fromEntries(Object.keys(G.qf).map(f => [f, keyed(G.qf[f], x => keyed(x, v => v))]))} : {}),
                u: keyed(G.u, x => (Array.isArray(x) && Array.isArray(x[0]) ? [x[0].map(rn), ...x.slice(1)] : x))
              }
            : G;
      out[s] = !isObj(M)
        ? M
        : {
            ...M,
            b: units(M.b),
            ...(isObj(M.t) && Array.isArray(M.t.b) ? {t: {...M.t, b: units(M.t.b)}} : {}),
            ...(isObj(M.gs) ? {gs: gs(M.gs)} : {})
          };
    });
    return out;
  }
  // The state option of a replay of subject id under rules version rv (replayProgress o.state): stateOpt of the subject's
  // served model (models: {subject: M}, Code.gs STATE_MODEL_, the ?stm=1 reply) when that version switches the state on
  // (rvState), else undefined: the Elo, the replay as it was. Every replay of a subject's log takes it (the sheet's
  // rplMake_ and its leaderboards, the device's answers on top, the admin's), so they all score as the game does.
  // The model must be the one that rules version names (stateModelOf): another fit's gives none.
  const stateFor = (id, rv, models, pm) => (rvState(id, rv) && stateModelOf(id, rv, models) ? stateOpt(models[id], pm) : undefined);
  function stateOpt(M, pm, fix = true) {
    const P = isObj(pm) ? pm : {},
      rec = f => (Array.isArray(P[f]) ? P[f] : []),
      split = x =>
        String(x || '')
          .split(/\s+/)
          .filter(Boolean);
    return {
      M,
      fix,
      keys: r =>
        stateKeys(
          String(r[2]),
          fmtOf(String(r[5] || ''), split(r[10]).length),
          split(r[6]).map(f => rec(f)[0]),
          split(r[6])
        ),
      ph: r => [...new Set(split(r[6]).map(f => obsKey(rec(f)[1], f)))],
      ...(statePriored(M) ? {desc: r => stateDesc(split(r[6]).map(f => rec(f)[2]))} : {})
    };
  }
  // The epoch of a record's fallback window: its last reset (wt), else the answer's time.
  const startWt = x => (x && typeof x.wt === 'number' ? x.wt : (x && x.t) || 0);
  // A record with its fields derived from its history: c, at, t, via the last choice; ease the ease in force on it.
  function startNorm(rec) {
    if (!isObj(rec)) return null;
    const h = startEventsOf(rec),
      {ch, ez} = startStateAt(h, Infinity);
    if (!ch) return null;
    const out = {...rec, h, c: ch[0], at: ch[1], t: ch[2], via: ch[3]};
    if (ez) out.ease = [ez[0], ez[1], ez[2]];
    else delete out.ease;
    return out;
  }
  // Two devices' records merged (model.js startMerge, sync.js signIn): the union of their histories; the fallback window
  // (w, hd, v, wt) of the record that holds the current answer, on the same answer the later window epoch (a progress
  // reset) then the longer window; the fallback cards shown on either.
  function startUnion(a, b) {
    const A = startNorm(a),
      B = startNorm(b);
    if (!A || !B) return A || B;
    const h = startEventsOf(A, B),
      {ch} = startStateAt(h, Infinity),
      own = x => x.c === ch[0] && x.t === ch[2],
      n = x => (Array.isArray(x.w) ? x.w.length : 0),
      W =
        own(A) && own(B)
          ? startWt(A) !== startWt(B)
            ? startWt(A) > startWt(B)
              ? A
              : B
            : n(A) >= n(B)
              ? A
              : B
          : own(B) && !own(A)
            ? B
            : A;
    return startNorm({...W, h, fb: {...(B.fb || {}), ...(A.fb || {})}});
  }
  // Pierre's change of a player's first-launch answer for one subject (docs/spec/admin-players.md, The starting answer;
  // Code.gs users_ userStart): a choice event appended to the history, via 'admin', at now or just after the latest
  // event, never an event taken away; the fallback window starts again from it. data: the player's saved copy (keysIn
  // names, _acct and the rest kept); s: the subject id; c: the answer (CHOICE.opts); now: ms. Returns {data, start: the
  // new record}, or null when nothing is to change (an unknown subject or answer, a subject without the question, or no
  // answer saved for it).
  function startAdminSet(data, s, c, now) {
    if (!isObj(data) || !startOpt(c) || !SUBJECTS.some(S => S.id === s && S.start)) return null;
    const k = startKey(s),
      old = keyLegacy(k),
      parse = x => {
        try {
          return JSON.parse(x || 'null');
        } catch (e) {
          return null;
        }
      },
      rec = startNorm(parse(typeof data[k] === 'string' ? data[k] : old && data[old]));
    if (!rec) return null;
    const P = parse(data[subjKey(s, 'progress')]),
      L = isObj(P) && isObj(P[LEVEL]) ? P[LEVEL] : {},
      num = x => (typeof x === 'number' && isFinite(x) && x > 0 ? x : 0),
      a = num(L.ok) + num(L.ko),
      ev = startEvents(rec),
      t = Math.max(Math.round(Number(now) || 0), ...ev.map(x => stTime(x) + 1).filter(isFinite)),
      {w, hd, v, wt, ...rest} = rec,
      start = startNorm({...rest, w: [], h: startEventsOf({h: [...ev, [c, a, t, 'admin']]})}),
      json = JSON.stringify(start),
      out = {...data, [k]: json};
    if (old && old in data) out[old] = json;
    return {data: out, start};
  }
  // The species' hidden checklist (docs/reviews/2026-11-23-fish-species-exams-design.md §3, with docs/decisions/2026-12-02-species-box.md):
  // one box per species unit (a unit whose level's rank is the species: LEVELS cn and sci), kept on its record as bx and
  // derived from the answer log, so every device and the sheet agree. A box ticks on right answers on two different
  // days, each a qualifying answer: an ordinary question on a photo this player was never shown, on any unit, with the
  // unit's bar at Advanced (BOX.AT) or above before the answer; or an exam question (|x), whatever its photo. A miss on
  // the species, shown or given as the answer for another, unticks it and drops the first day. The day is the
  // calendar day at BOX.TZ (Dauin's, UTC+8), never the device's, so the sheet and every device read the same day.
  // bx: absent (no qualifying answer waiting), 1 (ticked), or -(day + 2) (one qualifying answer on that day).
  const BOX = {AT: 0.8, TZ: 8 * 36e5, DAY: 864e5};
  const bxDay = t => Math.floor((Number(t) + BOX.TZ) / BOX.DAY);
  const bxSpecies = id => {
    const k = levelOf(id);
    return !!k && LEVELS[k].rank === 'species';
  };
  // The box after one answer on the species: ok whether it was right, qual whether that right answer qualifies, t its
  // time (ms). undefined: no box state.
  function bxStep(bx, ok, qual, t) {
    if (!ok) return undefined;
    if (bx === 1) return 1;
    const wait = typeof bx === 'number' && bx < 0;
    if (!qual) return wait ? bx : undefined;
    const d = bxDay(t);
    if (wait) return d > -bx - 2 ? 1 : bx;
    return -(d + 2);
  }
  // Whether a right answer qualifies (above): exam, whether it was an exam question (|x); bar, the unit's bar before the
  // answer; ph, the photos of the question; seen, the photos this player was shown before it, on any unit.
  const bxQualifies = (exam, bar, ph, seen) => exam || (ph.length > 0 && bar + 1e-9 >= BOX.AT && ph.every(f => !seen.has(f)));
  const bxSet = (x, v) => (v === undefined ? delete x.bx : (x.bx = v));
  function replayProgress(rows, o = {}) {
    const gen = o.gen || {},
      starts = o.starts || {},
      mem = memOf(o.mem),
      conf = o.conf || {},
      since = o.since || {},
      fmt = o.fmt || {},
      // photos: the ?stats=1 photos with their time terms (ptimeInto), for a row logged without its term (scoring record
      // i): its time netted of the terms served now (rtWeight ti, ptimeQ); without them, 0 (the rule before).
      tAt = ptimeAt(o.photos),
      memory = o.memory !== false,
      time = o.time !== false,
      // dom: false, the moving average; gd: the genus offsets ({genus: [offset, weighed answers]}, ?stats=1 gd) for the
      // rows logged without them.
      dom = o.dom !== false,
      gdv = g => {
        const x = (o.gd || {})[g];
        return Math.round((Array.isArray(x) ? Number(x[0]) || 0 : Number(x) || 0) * 1000) / 1000;
      },
      // Keyed by player id: no prototype, so a player named "constructor" or "__proto__" is a player like any other
      // (a plain object read Object's own constructor for one, and replayed nothing). own: an id's entry of a map given.
      out = Object.assign(Object.create(null), o.start ? JSON.parse(JSON.stringify(o.start)) : {}),
      own = (m, k) => (Object.prototype.hasOwnProperty.call(m, k) ? m[k] : undefined);
    const prior = (t, n) => {
      const a = gen[t] || {},
        b = gen[n] || {};
      return (a.look || []).includes(n) || (b.look || []).includes(t) ? CONF.LOOK : a.fam && a.fam === b.fam ? CONF.FAM : CONF.BASE;
    };
    const pooledOf = (t, n) => confScore(conf[t < n ? t + '|' + n : n + '|' + t], prior(t, n));
    // Known mix-ups (model.js confTerm): the most, over the choices, of the player's own score of the pair above
    // the pooled one (confGap), on the record before this answer, on a question with 3 or more plausible choices; it adds
    // to the question's difficulty for the ability, the level and a miss's weight, as quiz.js answer adds it to dm.
    const confTermOf = (P, t, chs, k) =>
      k >= 3 ? Math.max(0, ...chs.filter(n => n !== t && gen[n]).map(n => confGap(pairConf(P, t, n), pooledOf(t, n)))) : 0;
    // model.js pgWeight: a genus among the choices that the player gets confused with (pooled, then their own record).
    const lookOf = (P, t, n) => {
      if (n === t || !gen[n]) return false;
      const pooled = pooledOf(t, n);
      return pooled >= CONF.TRAP || confScore(pairConf(P, t, n), pooled) >= CONF.TRAP;
    };
    const split = x =>
      String(x || '')
        .split(/\s+/)
        .filter(Boolean);
    // Each answer once (REE-351): a row that carries its answer id (LOG_RID: logRow, Code.gs rowOf_) counts only the
    // first time that player's rows meet the id, in time order; a log that holds an id twice (a hand edit, a restore)
    // counts it once. A row without one (the admin's readAnswers rows, a study's) counts as it comes.
    const aids = Object.create(null),
      aidOf = r => (typeof r[LOG_RID] === 'string' ? r[LOG_RID] : '');
    // The photos each player was shown so far, on any unit (a species' box reads them, bxQualifies): from the record the
    // replay goes on from, then each answer's photos.
    const shown = Object.create(null),
      shownOf = (id, P) => {
        if (shown[id]) return shown[id];
        const S = (shown[id] = new Set());
        Object.values(P).forEach(
          x => x && isObj(x.ps) && Object.keys(x.ps).forEach(f => Array.isArray(x.ps[f]) && x.ps[f][0] > 0 && S.add(f))
        );
        return S;
      };
    rows
      .filter(r => r && r[0] && r[2])
      .sort((a, b) => a[1] - b[1])
      .forEach(r => {
        const id = r[0];
        if (own(since, id) && !(r[1] > own(since, id))) return;
        const aid = aidOf(r);
        if (aid) {
          const met = (aids[id] = aids[id] || new Set());
          if (met.has(aid)) return;
          met.add(aid);
        }
        const pl = (out[id] = out[id] || {P: {}, n: 0, used: 0, rep: 0}),
          rec = g => {
            // No former moving average on a new record: the domain-score bar from its first answer (scoreAnswer domIn);
            // a record of the copy it goes on from (start) keeps what it has.
            const x = (pl.P[g] = pl.P[g] || {ok: 0, ko: 0, h: '', ps: {}, u: 0});
            if (!x.ps) x.ps = {};
            x.h = x.h || '';
            x.u = x.u || 0;
            return x;
          },
          t = String(r[2]),
          c = String(r[3] || ''),
          ok = !!r[4],
          mode = String(r[5] || ''),
          fs = split(r[6]),
          e = r[7],
          th = r[8],
          chs = split(r[10]),
          k = kOf(mode, r[10]),
          sec = typeof r[12] === 'number' ? r[12] : null,
          sc = scoreRec(r[LOG_SC]),
          s = rec(t),
          hs = fs.map(f => s.ps[f]),
          wrong = !ok && c && c !== t && gen[c],
          // A Find the X (|f): the unit of the photo tapped was not named, nothing of its record moves (scoreAnswer fx).
          fx = findMode(mode),
          given = wrong && !fx;
        if (given) rec(c);
        pl.n++;
        if (hs.some(h => h && h[0])) pl.rep++;
        const pr = startPriorAt(own(starts, id), r[1]), // the first-launch answer's prior at this answer (abilityOf)
          replayable = fs.length && k > 1 && (sc || (typeof e === 'number' && typeof th === 'number'));
        const q = {t, c, ok, k, chs, ph: fs, cv: !!wrong, fx, p: pr, sec, timed: time, rt: time && !!replayable, d0: null, dom};
        // The photos' time term the answer's time is netted of: as the game logged it (sc i), else the terms served now.
        q.ti = sc && typeof sc.i === 'number' ? sc.i : ptimeQ(fs, tAt);
        // the units a species shown or given starts from (treeReplayGen from: its family), as the game does (abilityOf)
        if ((gen[t] || {}).from) q.from = gen[t].from;
        if (wrong && gen[c].from) q.cfrom = gen[c].from;
        // The domain-score bar's genus offsets: as the game logged them (sc m, n), else the replay's gd (o.gd).
        q.mu = sc && typeof sc.m === 'number' ? sc.m : gdv(t);
        q.muc = sc && typeof sc.n === 'number' ? sc.n : gdv(c);
        if (sc) Object.assign(q, {df: sc.o || 0, dt: sc.t || 0, S: sc.s || 1});
        if (sc) {
          // Logged by the scorer: what the game scored with, as it was then; the memory as logged unless the replay
          // leaves it out (memory: false, a what-if).
          Object.assign(q, {d0: sc.d, fam: memory ? sc.f || 0 : 0, cf: sc.c || 0, look: !!sc.l, R: sc.r === undefined ? 1 : sc.r});
          // The format's offset as logged (o): 0 for an answer scored without the offsets.
          Object.assign(q, {Rc: sc.g === undefined ? 1 : sc.g, hint: sc.h, df: sc.o || 0});
          // A smaller fault's kind as logged (z, Q394): the miss weighed by today's size of it (partOf).
          if (sc.z) q.z = sc.z;
        } else if (replayable) {
          // A row logged before the scorer: its difficulty recovered from the logged e (rounded to 0.01), its memory and
          // mix-ups term rebuilt with today's pooled stats, its look-alike test after the offers, as the game ran it.
          const fam = memFam(hs, mem),
            cf = confTermOf(pl.P, t, chs, k), // on the record before this answer (before the offers)
            qq = Math.min(0.995, Math.max(0.005, (e - 1 / k) / (1 - 1 / k))),
            dl = th - Math.log(qq / (1 - qq)), // the difficulty in the logged expectation
            // d: the photo's difficulty alone (quiz.js d0), without the memory and the mix-ups term the app logged in e.
            d = dl - (r[1] >= MEM_LOGGED ? fam : 0) - (r[1] >= CF_LOGGED ? cf : 0);
          // The format's offset from today's pooled fit (fmt), as its memory and mix-ups.
          const df = fmtOff(fmt, fmtOf(mode, chs.length));
          Object.assign(q, {d0: d, fam: memory ? fam : 0, cf, th, df, look: () => chs.some(x => lookOf(pl.P, t, x))});
        }
        // The player state (ability.js stateScore), on every scored row of a replay asked for it: the caller names the
        // row's pooled nodes (keys) and what its photo memory is of (ph: the photos shown, unless the caller names their
        // observation), the levels being data.
        // c: the first-launch answer in force at this answer (startChoiceAt), where the root starts (stateRoot). The time
        // block's inputs (ability.js stateObs): the format cell of its time (fmtCell: the mode, the choices, the photos,
        // the rank asked), the photo files shown and the enlarging mark as logged (0 or 1; blank: none).
        if (o.state && q.d0 !== null)
          q.st = {
            M: o.state.M,
            keys: o.state.keys ? o.state.keys(r) : {},
            ph: o.state.ph ? o.state.ph(r) : fs,
            ...(o.state.desc ? {desc: o.state.desc(r)} : {}),
            c: startChoiceAt(own(starts, id), r[1]),
            fix: !!o.state.fix,
            cell: fmtCell(mode, chs.length, fs.length, String(r[18] || '')),
            fs,
            ...(r[13] === 0 || r[13] === 1 ? {zm: r[13]} : {})
          };
        // The species' boxes: whether the answer qualifies is read before it is scored (the bar before it, the photos not
        // yet counted as shown).
        const seen = shownOf(id, pl.P),
          boxed = bxSpecies(t),
          qual = ok && boxed && bxQualifies(modeFlags(mode).x, barOf(s, pl.P, t), fs, seen);
        const res = scoreAnswer(pl.P, q);
        if (boxed) bxSet(s, bxStep(s.bx, ok, qual, r[1]));
        if (given && bxSpecies(c)) bxSet(pl.P[c], bxStep(pl.P[c].bx, false, false, r[1]));
        fs.forEach(f => seen.add(f));
        if (replayable) {
          pl.used++;
          if (o.onAnswer) o.onAnswer(r, {d: q.d0, fam: q.fam, cf: q.cf, k, w: res.w, look: res.look, e: res.e, th: res.th0});
        }
        pl.P[LEVEL].at = r[1];
        s.at = r[1];
        // The learned mark (not replayed: replayedOf takes it from the saved copy) is lost, in the game, at a miss that
        // leaves the progress below the keep rule (quiz.js answer, mxKept), on the genus shown as on the genus given: lm,
        // the time of the last such miss, takes away a mark passed before it; lx, the last miss, ends an exam in course.
        // A Find the X's photo tapped is no genus given (given, above): its unit's exam and mark stay.
        if (!ok) s.lx = r[1];
        if (!ok && !keepsMark(s, pl.P, t)) s.lm = r[1];
        if (ok && contrastQ(mode, chs.length)) s.du = 1;
        if (given) {
          const x = pl.P[c];
          x.lx = r[1];
          if (!keepsMark(x, pl.P, c)) x.lm = r[1];
        }
      });
    // vars (a subject's variant table, treeVarTable; Code.gs rplMake_): each unit's variant groups with no photo answered
    // right in the log (vl: varLeftOf at a full bar, a learned unit's), which take a learned mark away (replayedOf; rules
    // D8, D9). This device's answers replayed on top of the sheet's pass the same table (sync.js rpVars); without vars
    // (the corals; an app without its table yet), vl stays as it came.
    if (o.vars)
      Object.values(out).forEach(pl =>
        Object.keys(pl.P).forEach(g => {
          const x = pl.P[g];
          if (g === LEVEL || !isObj(x) || !own(o.vars, g)) return;
          const vl = varLeftOf(own(o.vars, g), 1, x.ps);
          if (vl.length) x.vl = vl;
          else delete x.vl;
        })
      );
    return out;
  }
  // The rank asked of an answer as the Answers tab holds it (Code.gs logAnswers_ rank; column Rank): its rk when a word of
  // 1 to 20 lower-case letters (its first 20 characters), else the rank of its subject sid (SUBJECTS rank; blank: the
  // corals', as an unlabelled row). The replay rows put it at index 18 (logRow, Code.gs rowOf_), where the player state's
  // time block reads it for the answer's format cell.
  const logRank = (rk, sid) =>
    (x => (/^[a-z]{1,20}$/.test(x) ? x : (SUBJECTS.find(S => S.id === (String(sid || '') || SUBJECTS[0].id)) || {}).rank || ''))(
      String(rk == null ? '' : rk).slice(0, 20)
    );
  // An answer of the app's own log (quiz.js answer: {id, t, g, a, ok, m, ph, e, th, nw, ch, rt, zm, s, rk}) as a replay
  // row for player id: this device's answers the sheet has not confirmed yet, replayed on top of the sheet's replay
  // (sync.js). The seconds rt at index 12, the enlarging mark zm at 13 (1 or 0 as the tab's Enlarged holds it, null
  // without), the rank asked at 18 (logRank) and the scoring record sc at LOG_SC (22), as in the sheet's readAnswers rows
  // and Code.gs rowOf_ (11, the readAnswers rows' anonymous flag, and 14 to 17 and 19 to 21, unused here: null), and the
  // answer's id at LOG_RID (24), as the tab keeps it (its first 20 characters), so the replay counts it once. The mark
  // and the rank are the inputs the live game gives the player state's time block (scoreInputs zm, rk), so a replay of
  // the device's own answers reads what the game read.
  const logRow = (a, id) => [
    id,
    Date.parse(a.t) || 0,
    String(a.g || ''),
    String(a.a || ''),
    a.ok ? 1 : 0,
    String(a.m || ''),
    String(a.ph || ''),
    typeof a.e === 'number' ? a.e : null,
    typeof a.th === 'number' ? a.th : null,
    typeof a.nw === 'number' ? a.nw : null,
    String(a.ch || ''),
    null,
    typeof a.rt === 'number' ? a.rt : null,
    a.zm === 1 || a.zm === true ? 1 : a.zm === 0 || a.zm === false ? 0 : null,
    ...new Array(18 - 14).fill(null),
    logRank(a.rk, a.s),
    ...new Array(LOG_SC - 19).fill(null),
    scoreRec(a.sc),
    ...new Array(LOG_RID - LOG_SC - 1).fill(null),
    a.id ? String(a.id).slice(0, 20) : ''
  ];
  // A player's progress as the app holds it after the replay (docs/LEARNING.md "Full replay", What the replay gives and
  // what the device keeps; rule D9). rep: replayProgress's player; saved: the player's reefid-sync-coral-progress (the
  // device's copy in the app, the sheet's in the admin). From the replay, every unit the log has replayable answers on
  // (pm 1, rv when given, vl its variant groups with no right answer in the log); from the saved copy, what the log
  // cannot give (the exam passed or in course, dropped as the game drops it: afterBkt, a later miss r.lm or r.lx; dd,
  // dl, ro, cor); a unit the log has no answer on keeps the saved record only if it counts no answer either; LEVEL, the
  // replayed ability and answer count, as a unit's (docs/reviews/2026-11-09-level-count-checkpoints.md). The replay
  // never decides the exam (mxKeeps, lm).
  // Under the player state, its parts are the log's too: the root (st), the photo memory (sm), the readers' scale and the
  // model's version (sc, sv), the pace, the enlarging habit and the learning rate (tp, zh, lr), and a unit's part (st,
  // REPLAYED), with what the parts share under a model that keeps it (co, on both); a replay under the Elo has none, so a
  // device that adopts it drops its own.
  const LEVEL_LOG = ['th', 'vr', 'lt', 'tyk', 'rt', 'st', 'sm', 'sc', 'sv', 'tp', 'zh', 'lr', 'co'];
  // vl (replayProgress vars): the unit's variant groups with no right answer in the log, kept on the record so the app's
  // exam asks them (model.js varLeft) even where the photos seen ps, merged with the saved copy below, hold a right answer
  // the log lacks (one played before the fish answers were logged): the log is the only reference (rule D9); quiz.js
  // answer clears a group at a right answer on it (model.js varRight).
  const REPLAYED = [
    'pg',
    'dp',
    'ds',
    'ok',
    'ko',
    'ty',
    'h',
    'ps',
    'off',
    'conf',
    'fo',
    'fc',
    'th',
    'lt',
    'vr',
    'streak',
    'vl',
    'bx',
    'st',
    'co'
  ];
  function replayedOf(rep, saved, rv) {
    const S = isObj(saved) ? saved : {},
      R = (rep && rep.P) || {},
      out = {},
      n = x => ((x && x.ok) || 0) + ((x && x.ko) || 0),
      dup = x => JSON.parse(JSON.stringify(x)),
      kept = s => {
        const o = dup(s);
        if (!afterBkt(o)) {
          delete o.mx;
          delete o.ex;
        }
        return o;
      };
    new Set([...Object.keys(S), ...Object.keys(R)]).forEach(g => {
      const s = isObj(S[g]) ? S[g] : null,
        r = isObj(R[g]) ? R[g] : null;
      if (g === LEVEL) {
        // One rule for the level (rule D9; Q322, Q330): every field that feeds progress (the ability th, vr, lt, the
        // typed opportunities tyk, the answer times rt) and the answer count (ok, ko) are the log's, the other fields
        // (recent results h) the saved copy's. No answer of the log on it: as a unit, the saved record only when it
        // counts no answer either, none of the log's fields. The app's checkpoints count on their own answer clock
        // (model.js tally), which never goes down with the count.
        if (!r && s && n(s)) return;
        const o = s ? dup(s) : {};
        LEVEL_LOG.forEach(f => (r && r[f] !== undefined ? (o[f] = dup(r[f])) : delete o[f]));
        if (r) {
          [o.ok, o.ko] = [r.ok || 0, r.ko || 0];
          if (r.at) o.at = Math.max(r.at, Number(o.at) || 0);
          if (rv) o.rv = rv;
        }
        out[g] = o;
        return;
      }
      if (!r || !r.u) {
        // No answer of the log on it: the saved record only when it counts no answer either (rule D9).
        if (!r) return void (s && !n(s) && (out[g] = kept(s)));
        // No answer that moved the bar: the counts and recent results only (a former moving average if it has one).
        out[g] = {ok: r.ok || 0, ko: r.ko || 0, h: r.h || '', ...(rv ? {rv} : {})};
        if (domOn(r)) [out[g].dp, out[g].ds] = [dup(r.dp), r.ds];
        else if (typeof r.pg === 'number') out[g].pg = r.pg;
        // Its offers and mix-ups stay, a Find the X's share of them too: the other genera's false-alarm rates read them
        // (faOf).
        ['conf', 'off', 'fc', 'fo'].forEach(f => isObj(r[f]) && Object.keys(r[f]).length && (out[g][f] = dup(r[f])));
        if (r.ty) out[g].ty = r.ty;
        return;
      }
      const o = {};
      REPLAYED.forEach(f => r[f] !== undefined && (o[f] = dup(r[f])));
      if (s && isObj(s.ps) && Object.keys(s.ps).length) {
        o.ps = o.ps || {};
        Object.keys(s.ps).forEach(f => {
          const x = o.ps[f] || [0, 0],
            y = Array.isArray(s.ps[f]) ? s.ps[f] : [];
          o.ps[f] = [0, 1].map(i => Math.max(Number(x[i]) || 0, Number(y[i]) || 0));
        });
      }
      const at = Math.max(Number(r.at) || 0, Number(s && s.at) || 0);
      if (at) o.at = at;
      if (r.du || (s && s.du)) o.du = 1;
      o.pm = 1;
      if (rv) o.rv = rv;
      if (s) {
        ['dd', 'dl', 'ro', 'cor'].forEach(f => s[f] !== undefined && (o[f] = dup(s[f])));
        if (afterBkt(s) && s.mx) {
          // A variant group with no right answer in the log (r.vl, replayProgress vars): the mark goes, silently
          // (rule D6), its exam kept as passed but for that group, started at the later of the mark and the last miss so
          // a miss after it ends it (lx), ready at once (at 0: the app's EXAM.gap long past); the next exam question asks
          // the group (model.js examSet), a right answer makes it learned again.
          if (!(r.lm > s.mx))
            if (Array.isArray(r.vl) && r.vl.length)
              o.ex = {k: MX_EXAM.n, t: MX_EXAM.typed, v: [], ts: Math.max(Number(s.mx) || 0, Number(r.lx) || 0), at: 0};
            else o.mx = s.mx;
        } else if (afterBkt(s) && s.ex && !(r.lx > (s.ex.ts || s.at || 0))) o.ex = dup(s.ex);
      }
      out[g] = o;
    });
    return out;
  }
  // The merge baseline once a replay is adopted (sync.js replayAdopt, mergeProgress's B; docs/spec/sync.md "Full
  // replay", Adopting): the history every device of the account shares, never this device's own answers not in the
  // sheet yet, which stay the difference P - B. rec: the sheet's replay (replay.rec), M: the record adopted
  // (replayedOf), rv: its rules version, B: the baseline before. Per unit: adopted (M[g].rv is rv), replayedOf of rec
  // alone with its photos shown per photo the larger of rec's and B's; kept from this device's copy, B's record. The
  // level: the replay's, its answer count too (rule D9); with no level in the log, B's when it counts no answer (the
  // record adopted keeps none otherwise, replayedOf), none of the log's fields.
  function replayBase(rec, M, rv, B) {
    const R = replayedOf({P: rec}, {}, rv),
      B0 = isObj(B) ? B : {},
      out = {},
      n = x => ((x && x.ok) || 0) + ((x && x.ko) || 0),
      dup = x => JSON.parse(JSON.stringify(x));
    Object.keys(M || {}).forEach(g => {
      const b = isObj(B0[g]) ? B0[g] : null,
        r = R[g];
      if (g === LEVEL) {
        if (!r) {
          if (!b || n(b)) return;
          const o = dup(b);
          LEVEL_LOG.forEach(f => delete o[f]);
          return void (out[g] = o);
        }
        out[g] = dup(r);
      } else if (r && M[g] && M[g].rv === rv) {
        const o = dup(r);
        Object.keys((b && b.ps) || {}).forEach(f => {
          const x = (o.ps = o.ps || {})[f] || [0, 0],
            y = b.ps[f];
          if (Array.isArray(y)) o.ps[f] = [Math.max(x[0], Number(y[0]) || 0), Math.max(x[1], Number(y[1]) || 0)];
        });
        out[g] = o;
      } else if (!r && b && n(b) > 0) {
        // A unit the log has no answer on whose shared copy counts answers: discarded by the adoption (rule D9), so no
        // baseline either; this device's unsent answers on it stay the difference and go on top.
      } else if (b) out[g] = dup(b);
    });
    return out;
  }
  const learnedOf = (P, list) => list.filter(n => (P || {})[n] && P[n].mx).length;
  // The progress a device holds once it adopts a replay (sync.js replayAdoptS), and so the one the leaderboard ranks a
  // player by once their saved copy is behind the rules (Code.gs board_; rule D8). R: the replay (with the device's own
  // answers on top, if any), P: the device's copy, rv: the replay's rules version: replayedOf of R over P. No floor: the
  // log is the only reference, a bar may go down (rule D9).
  function replayAdopted(R, P, rv) {
    return replayedOf({P: R}, isObj(P) ? P : {}, rv);
  }

  // Pages opened in a visit (the event 'pages'), to see whether the players who read the genus sheets progress faster.
  // First-party, one
  // summary a visit, no free text: which pages were open, how many times and for how long (seconds visible, the page in
  // view), and the genus sheets opened: how many times, for how long, how the first one was reached (from: the quiz
  // feedback, a Learn page, My progress, anything else) and whether the genus had already been asked to the player
  // then (asked). The app keeps the tally (sync.js pagesRoute) with these pure functions; the sheet cleans what arrives
  // with pagesClean (Code.gs events_, through its embedded copy of this file).
  const PAGES = {
    ROUTES: 30, // at most this many page names a summary, the most opened first
    GEN: 30, // at most this many genus sheets a summary
    MAXN: 1000, // openings of one page counted at most
    MAXS: 86400, // seconds of one page counted at most
    RE: /^[a-zA-Z0-9~][a-zA-Z0-9~|_.-]{0,39}$/, // a page name (a hash without its parameters)
    GENUS: /^[A-Z][a-z]{2,30}$/,
    FROM: ['quiz', 'learn', 'progress', 'other'],
    // The answer's feedback sheet (docs/decisions/2026-11-18-feedback-sheet.md): four numbers a visit, in this order: the
    // answers whose feedback was shown, those where More was
    // opened, the seconds the feedback stayed on screen (each answer's capped at FBSEC) and the taps on a link inside it.
    // Counts only, no answer, unit or time of day; the first number is the denominator.
    FB: ['shown', 'more', 'sec', 'link'],
    FBMAX: 10000, // answers (or taps) counted in one summary, at most
    FBSEC: 120 // seconds one answer's feedback counts at most
  };
  // The screen a summary was sent from (the screen sizes the players really use, for the multi-photo game formats): the
  // usable CSS viewport (innerWidth, innerHeight), each rounded to STEP px, the pixel
  // ratio to one decimal, the orientation (p: portrait, height >= width, as CSS's orientation; l: landscape), and the
  // width band of its short side (b: how many BANDS edges it is above: 0 ≤360, 1 361-390, 2 391-414, 3 415-600, 4 more),
  // taken on the device from the exact width, since a 10 px grid cannot keep the edges (a 393 px phone rounds to 390).
  // Coarse on purpose (no fingerprinting beyond what a summary already says): nothing exact leaves the device, and the
  // sheet rounds and clamps again (pagesClean).
  const VIEWPORT = {
    STEP: 10,
    MAX: 10000, // px, either side
    DPR: [0.5, 8], // the pixel ratio kept within these
    BANDS: [360, 390, 414, 600]
  };
  const vpBand = s => VIEWPORT.BANDS.filter(e => s > e).length;
  // {w, h, d, o, b} from the exact width, height and pixel ratio; null when one is not a positive number.
  function viewportOf(w, h, dpr) {
    const W = Number(w),
      H = Number(h),
      D = Number(dpr);
    if (!(W > 0 && H > 0 && D > 0 && isFinite(W) && isFinite(H) && isFinite(D))) return null;
    const px = v => Math.min(VIEWPORT.MAX, Math.round(v / VIEWPORT.STEP) * VIEWPORT.STEP);
    return {
      w: px(W),
      h: px(H),
      d: Math.round(Math.max(VIEWPORT.DPR[0], Math.min(VIEWPORT.DPR[1], D)) * 10) / 10,
      o: H >= W ? 'p' : 'l',
      b: vpBand(Math.min(W, H))
    };
  }
  // routes: begin
  // The app's addresses (docs/spec/front-end.md "Addresses and routing"; docs/ARCHITECTURE.md "Pages and routing"):
  // #<section>/<page>[/<thing>…][?filters], in the words on screen; every subject puts its prefix first (SUBJECTS hash:
  // coral/, fish/, seaslug/) on the pages of the sections that follow the subject (ROUTE_SUBJ). Inside, the app names a
  // page by its page key ('units', 'sheet-coral:genus:Acropora', 'cmp|A|B'…: a page every subject has is named for the
  // concept, never for one subject's rank; the address keeps the subject's own words); routeOut and routeIn translate one into the other, here
  // only. No old address is read (rule W3): routeIn gives an unknown one no key, the corals' former bare ones
  // (#practice/quiz, before #coral/practice/quiz; Pierre, 2026-12-01 13:45) included.
  const ROUTE_SUBJ = ['learn', 'practice', 'identify', 'progress'];
  // A section's own page, for its bare address (#learn) and an unknown address inside it (the header tabs' targets).
  const ROUTE_FIRST = {
    learn: 'units',
    practice: 'quiz',
    identify: 'idkey',
    progress: 'progress',
    leaderboard: 'board',
    tools: 'lab',
    about: 'about'
  };
  const ROUTE_FIXED = {
    quiz: 'practice/quiz',
    'quiz-custom': 'practice/custom',
    'quiz-duel': 'practice/duels',
    pairs: 'practice/memory',
    cmp: 'learn/look-alikes',
    basics: 'learn/basics',
    progress: 'progress',
    board: 'leaderboard',
    ach: 'leaderboard/achievements',
    about: 'about',
    // Delete my account (Code.gs selfDelete): a page reached from About, its |done state after the deletion.
    'delete-account': 'about/delete-account',
    lab: 'tools',
    idkey: 'identify/key',
    fishkey: 'identify/key',
    // The live mode (live.js): a student's join page, its session code as a filter
    // (#live?code=123456, the address the trainer's lobby shows), and the trainer's page.
    live: 'live',
    'live-host': 'live/host'
  };
  const routeEnc = x => encodeURIComponent(x).replace(/%2C/g, ',');
  // The subject an address that names none stands for: the corals, the registry's first.
  const routeSubj0 = () => SUBJECTS[0];
  // The units a page key holds against the ids an address spells. An address keeps the ids as they were before a subject was
  // switched to the scheme (SUBJECTS renamed scheme: #seaslug/learn/genus/Goniobranchus, #seaslug/learn/compare/g:A/g:B), so
  // a bookmark of today opens the same page: routeOut writes a unit id of S in the old spelling (a sheet id too: the species
  // prefix then the unit, s:seaslug:sciname:s1), routeIn takes an old id, or a bare name, for the unit it names (unitIn).
  const routeDown = (S, x) => {
    if (!(S && S.renamed && S.renamed.scheme)) return x;
    const q = Object.values(S.sheets || {}).find(p => x.startsWith(p) && idParts(x.slice(p.length)));
    return q ? q + idDown(x.slice(q.length)) : idDown(x);
  };
  const routeUp = (S, x) => (S && S.renamed && S.renamed.scheme ? unitIn(S, x) : x);
  // The address of page key k for subject S (default: the corals), without '#'. null for no known page.
  function routeOut(k, S) {
    S = S || routeSubj0();
    const s = String(k == null ? '' : k),
      [b, ...a] = s.split('|');
    let p, q;
    if (!s || s === 'home') return '';
    if (b === 'units' && !a.length) p = 'learn/' + S.many;
    else if (b.startsWith('sheet-') && b.length > 6 && !a.length) {
      // A subject with sheets at several ranks (SUBJECTS sheets: fish families, genera, species) names the rank of the
      // sheet from its id's prefix (sheet-f:Damselfishes: #fish/learn/family/Damselfishes); any other sheet is its unit's.
      // A species by its scientific name (sci:s091: LEVELS sci) opens its species' sheet, its unit id kept after the
      // prefix (#fish/learn/species/sci:s091; treeSheets spOf reads it back).
      const id = routeDown(S, b.slice(6)),
        w =
          Object.keys(S.sheets || {}).find(x => id.startsWith(S.sheets[x]) && id.length > S.sheets[x].length) ||
          (levelOf(id) === 'sci' && (S.sheets || {}).species ? 'species' : undefined);
      p = 'learn/' + (w || S.one) + '/' + routeEnc(w && id.startsWith(S.sheets[w]) ? id.slice(S.sheets[w].length) : id);
    } else if (b.startsWith('cmp-') && b.length > 4 && a.length === 1)
      p = 'learn/compare/' + routeEnc(routeDown(S, b.slice(4))) + '/' + routeEnc(routeDown(S, a[0]));
    else if (b.startsWith('lab-') && b.length > 4) p = 'tools/' + [b.slice(4), ...a].map(routeEnc).join('/');
    else if ((b === 'idkey' || b === 'fishkey') && a.length <= 1) {
      p = ROUTE_FIXED[b];
      // The Key's clues (form=B;box=B1;not=wall.plo) as filters, kept as they are (the Key encodes its free text).
      if (a[0]) q = a[0].split(';').filter(Boolean).join('&');
    } else if (b === 'live' && (!a.length || (a.length === 1 && /^\d{6}$/.test(a[0])))) {
      p = 'live';
      if (a[0]) q = 'code=' + a[0];
    } else if (b === 'basics') {
      // Coral basics: its step, glossary term or view as segments, its editing switch (|edit) as a filter.
      const e = a[a.length - 1] === 'edit';
      p = ['learn/basics', ...(e ? a.slice(0, -1) : a).map(routeEnc)].join('/');
      if (e) q = 'edit=1';
    } else if (
      ROUTE_FIXED[b] &&
      (!a.length ||
        (['cmp', 'quiz-duel'].includes(b) && a.length === 2) ||
        (b === 'quiz-custom' && a.length === 1 && a[0] === 'play') ||
        (b === 'delete-account' && a.length === 1 && a[0] === 'done'))
    )
      p = [ROUTE_FIXED[b], ...a.map(x => routeEnc(['cmp', 'quiz-duel'].includes(b) ? routeDown(S, x) : x))].join('/');
    else return null;
    const pre = ROUTE_SUBJ.includes(p.split('/')[0]) ? S.hash || '' : '';
    return pre + p + (q ? '?' + q : '');
  }
  // The page an address shows: {S: its subject, bare: no subject prefix, key: its page key (null: unknown), sec: its
  // section (for an unknown address inside a known section), fall: the page key to show instead of an unknown one}.
  // Split before decoding: the filters off the raw hash first, then each segment decoded alone.
  // tool(S): the subject's Identify tool (app.js UNITS identify), 'idkey' when not given.
  function routeIn(h, tool) {
    const raw = String(h == null ? '' : h).replace(/^#/, ''),
      qi = raw.indexOf('?'),
      dec = x => {
        try {
          return decodeURIComponent(x);
        } catch (e) {
          return x;
        }
      };
    let seg = (qi < 0 ? raw : raw.slice(0, qi)).split('/').map(dec);
    const query = qi < 0 ? '' : raw.slice(qi + 1),
      Sx = SUBJECTS.find(s => s.hash && seg[0] + '/' === s.hash),
      S = Sx || routeSubj0();
    if (Sx) seg = seg.slice(1);
    while (seg.length && seg[seg.length - 1] === '') seg.pop();
    const out = (key, sec) => ({S, bare: !Sx, key, sec: sec || seg[0] || 'home', fall: key != null ? key : ROUTE_FIRST[seg[0]] || ''});
    const [s0, s1, ...r] = seg,
      n = seg.length,
      kv = query.split('&').filter(Boolean);
    if (!n) return out(query ? null : '', 'home');
    if (seg.some(x => x === '' || x.includes('|'))) return out(null);
    const key = (() => {
      if (s0 === 'learn') {
        if (s1 === 'basics') {
          const e = kv.some(x => /^edit(=|$)/.test(x));
          return ['basics', ...r, ...(e ? ['edit'] : [])].join('|');
        }
        if (s1 === S.many && n === 2) return 'units';
        if (S.sheets && S.sheets[s1] && n === 3) return 'sheet-' + routeUp(S, S.sheets[s1] + r[0]);
        if (s1 === S.one && n === 3) return 'sheet-' + routeUp(S, r[0]);
        if (s1 === 'look-alikes' && (n === 2 || n === 4)) return ['cmp', ...r.map(x => routeUp(S, x))].join('|');
        if (s1 === 'compare' && n === 4) return 'cmp-' + routeUp(S, r[0]) + '|' + routeUp(S, r[1]);
      } else if (s0 === 'practice') {
        if (s1 === 'quiz' && n === 2) return 'quiz';
        if (s1 === 'custom' && (n === 2 || (n === 3 && r[0] === 'play'))) return ['quiz-custom', ...r].join('|');
        if (s1 === 'duels' && (n === 2 || n === 4)) return ['quiz-duel', ...r.map(x => routeUp(S, x))].join('|');
        if (s1 === 'memory' && n === 2) return 'pairs';
      } else if (s0 === 'identify') {
        if (s1 === 'key' && n === 2) return (tool ? tool(S) : 'idkey') + (kv.length ? '|' + kv.join(';') : '');
      } else if (s0 === 'progress' && n === 1) return 'progress';
      else if (s0 === 'leaderboard' && n === 1) return 'board';
      else if (s0 === 'leaderboard' && s1 === 'achievements' && n === 2) return 'ach';
      else if (s0 === 'about' && n === 1) return 'about';
      else if (s0 === 'about' && s1 === 'delete-account' && (n === 2 || (n === 3 && r[0] === 'done')))
        return ['delete-account', ...r].join('|');
      else if (s0 === 'tools') return n === 1 ? 'lab' : ['lab-' + s1, ...r].join('|');
      else if (s0 === 'live' && n === 1) {
        const c = /^code=(\d{6})$/.exec(kv.find(x => /^code=/.test(x)) || '');
        return c ? 'live|' + c[1] : 'live';
      } else if (s0 === 'live' && s1 === 'host' && n === 2) return 'live-host';
      return null;
    })();
    // A section that follows the subject is the only place a subject prefix means something, and the only place one is
    // needed: with none, its address is an old one (#practice/quiz), read as no page.
    if (key != null && !Sx === ROUTE_SUBJ.includes(s0)) return out(null);
    return out(key);
  }
  // The page name of a page key, logged in the visit summary ('pages') and used for the photo size per page:
  // its address's section and page, its things and filters dropped ('learn.units', 'learn.sheet', 'learn.look-alikes',
  // 'practice.duels', 'identify.key', 'tools.anatomy', 'leaderboard.achievements', 'progress', 'home'), whatever the
  // subject (a page's identity). A page every subject has is named for the concept, not for a subject's rank: the list of
  // units is 'learn.units' (its address says the subject's words, genera, families), a unit's sheet 'learn.sheet' (a
  // genus, a family or a species alike). pre: the prefix of the subject on screen (SUBJECTS pv): a page drawn
  // with Fish on screen is 'fish.<page>' ('fish.practice.quiz', 'fish.home'). '.' and '-' are in PAGES.RE: the sheet
  // (pagesClean) keeps these names as they come.
  function pageName(h, pre = '') {
    const s = String(h == null ? '' : h).replace(/^#/, ''),
      S0 = routeSubj0(),
      p = routeOut(s, Object.assign({}, S0, {hash: ''})),
      seg = p == null ? null : p.split('?')[0].split('/');
    // The corals' words in the address (S0 many, one) are the page's own: the concept's names stand for them.
    if (seg && seg[0] === 'learn') seg[1] = seg[1] === S0.many ? 'units' : seg[1] === S0.one ? 'sheet' : seg[1];
    let n = !s || s === 'home' ? 'home' : !seg ? 'other' : seg.slice(0, 2).join('.');
    if (!PAGES.RE.test(n)) n = 'other';
    if (!pre) return n;
    return PAGES.RE.test(pre + n) ? pre + n : pre + 'other';
  }
  // routes: end
  // routes-migration: begin
  // The data written under the old addresses and page names (before the current URL scheme), moved once
  // (rule W3: no old address is read anywhere else; the app moves its own stored data at start-up, migrateRoutes; the
  // sheet moves its rows once, Code.gs ONCE_ in its own PR). The old addresses were the page keys of their day, so routeOut
  // is their translation (through KEY_OLD for the keys named for the corals' rank, genera and g-<genus>). Delete this with
  // its callers once every device and the sheet have moved.
  // A page key from before the units' and sheets' own names ('genera', 'g-Acropora') to today's ('units', 'sheet-Acropora').
  const KEY_OLD = s => (s === 'genera' ? 'units' : s.startsWith('g-') && s.length > 2 ? 'sheet-' + s.slice(2) : s);
  // An old address (the raw hash, without '#') to its new one; a new or unknown one is left as it is.
  const routeRename = h => {
    const s = String(h == null ? '' : h).replace(/^#/, ''),
      n = s === 'home' ? 'home' : routeOut(KEY_OLD(s === 'quiz-board' ? 'progress' : s === 'credits' ? 'about' : s));
    return n == null ? s : n;
  };
  // An old page name (genus, compare, lookalikes, quiz, fish.quiz, lab-anatomy…) to its new one (learn.sheet,
  // learn.compare, learn.look-alikes, practice.quiz, fish.practice.quiz, tools.anatomy); a new one is left as it is. The
  // names of the scheme before the neutral ones, learn.genera and learn.genus (the corals' rank for the page of every
  // subject), go to learn.units and learn.sheet, with the prefix of their subject kept.
  const PAGE_OLD = {genera: 'units', genus: 'sheet-x', compare: 'cmp-x|y', lookalikes: 'cmp'};
  const PAGE_RANK = {'learn.genera': 'learn.units', 'learn.genus': 'learn.sheet'};
  function pageRename(n) {
    const s = String(n == null ? '' : n),
      S = SUBJECTS.find(x => x.pv && s.startsWith(x.pv)),
      pre = S ? S.pv : '',
      b = s.slice(pre.length);
    if (Object.prototype.hasOwnProperty.call(PAGE_RANK, b)) return pre + PAGE_RANK[b];
    if (
      /^(learn|practice|identify|leaderboard|tools)\./.test(b) ||
      ['home', 'progress', 'about', 'other', 'tools', 'leaderboard'].includes(b)
    )
      return s;
    const k = PAGE_OLD[b] || (b === 'lab' ? 'lab' : b),
      m = pageName(k, pre);
    return m === pre + 'other' ? s : m;
  }
  // This device's data under the old names (app.js and admin.js at start-up, after migrateStorage): the photo size per page
  // (reefid-sync-size, keyed by page name: learn.genera, learn.genus, genera, genus, pair, idkey, lab-gallery, lab-elim;
  // tips dropped), the events
  // still queued (reefid-evq: each one's address, a visit summary's page names), the photos flagged (reefid-photo-flags:
  // where they were seen). Idempotent (a value the sheet sends back from an older device is moved at the next start).
  // Returns the keys it wrote. The names of the latest scheme come first: their value wins over an older name's.
  const SIZE_OLD = {
    'learn.genera': 'learn.units',
    'learn.genus': 'learn.sheet',
    genera: 'learn.units',
    genus: 'learn.sheet',
    pair: 'learn.compare',
    idkey: 'identify.key',
    'lab-gallery': 'tools.gallery',
    'lab-elim': 'tools.elim',
    tips: null
  };
  function migrateRoutes(s) {
    try {
      s = s || localStorage;
    } catch (e) {
      return [];
    }
    const done = [],
      edit = (k, f) => {
        try {
          const v = s.getItem(k);
          if (v === null) return;
          const w = JSON.stringify(f(JSON.parse(v)));
          if (w !== v) (s.setItem(k, w), done.push(k));
        } catch (e) {}
      };
    edit('reefid-sync-size', o => {
      if (!isObj(o)) return o;
      Object.keys(SIZE_OLD).forEach(a => {
        if (!Object.prototype.hasOwnProperty.call(o, a)) return;
        if (SIZE_OLD[a] && !Object.prototype.hasOwnProperty.call(o, SIZE_OLD[a])) o[SIZE_OLD[a]] = o[a];
        delete o[a];
      });
      return o;
    });
    edit('reefid-evq', L =>
      !Array.isArray(L)
        ? L
        : L.map(x => {
            if (!isObj(x)) return x;
            const y = {...x};
            if (typeof y.pg === 'string') y.pg = routeRename(y.pg).slice(0, 60);
            if (isObj(y.r)) {
              const r = {};
              Object.keys(y.r).forEach(n => {
                const m = pageRename(n),
                  a = r[m],
                  b = y.r[n];
                r[m] = Array.isArray(a) && Array.isArray(b) ? [a[0] + b[0], a[1] + b[1]] : b;
              });
              y.r = r;
            }
            return y;
          })
    );
    edit('reefid-photo-flags', L =>
      !Array.isArray(L)
        ? L
        : L.map(x => {
            if (!isObj(x) || typeof x.where !== 'string') return x;
            const [h, ...rest] = x.where.split(' · ');
            return {...x, where: [h === 'home' ? h : routeRename(h) || 'home', ...rest].join(' · ')};
          })
    );
    return done;
  }
  // routes-migration: end
  // A page name read back (admin): its subject (by its SUBJECTS pv prefix) and its page ('fish.quiz' -> ['fish', 'quiz'],
  // 'quiz' -> ['coral', 'quiz']).
  function pageSubj(n) {
    const s = String(n == null ? '' : n),
      S = SUBJECTS.find(x => x.pv && s.startsWith(x.pv)) || SUBJECTS.find(x => !x.pv);
    return [S.id, S.pv ? s.slice(S.pv.length) : s];
  }
  // How a genus sheet was reached, from the page it was opened from.
  function pageFrom(h) {
    const n = pageName(h);
    if (/^practice\.(quiz|custom|duels)$/.test(n)) return 'quiz';
    if (/^learn\.(units|sheet|compare|look-alikes)$/.test(n) || n === 'practice.memory') return 'learn';
    if (/^(progress|leaderboard)/.test(n)) return 'progress';
    return 'other';
  }
  const pagesNew = () => ({r: Object.create(null), g: Object.create(null), cur: null, at: 0, fb: [0, 0, 0, 0]});
  // One count of the feedback sheet's tally (PAGES.FB): kind 'shown', 'more', 'sec' (n seconds, capped at FBSEC) or 'link'.
  function pagesFb(S, kind, n = 1) {
    const i = PAGES.FB.indexOf(kind),
      v = Math.round(Number(n));
    if (i < 0 || !S.fb || !isFinite(v) || v <= 0) return;
    S.fb[i] += kind === 'sec' ? Math.min(PAGES.FBSEC, v) : v;
  }
  // The page in view stops counting time (hidden, or another page opens).
  function pagesStop(S, now) {
    const c = S.cur;
    if (c && S.at) {
      const ms = Math.max(0, now - S.at);
      (S.r[c.n] = S.r[c.n] || [0, 0])[1] += ms;
      if (c.g) (S.g[c.g] = S.g[c.g] || [0, 0, c.from, c.asked])[1] += ms;
    }
    S.at = 0;
  }
  // A page opened: h its hash; o.genus the genus of a sheet (checked by the caller against the data), o.from how it
  // was reached (pageFrom), o.asked the genus already asked to the player, o.hidden the app not in view, o.pre the
  // page-name prefix of the subject on screen (SUBJECTS pv, pageName).
  function pagesOpen(S, h, now, o = {}) {
    pagesStop(S, now);
    const n = pageName(h, o.pre),
      g = n === 'learn.sheet' && PAGES.GENUS.test(String(o.genus || '')) ? o.genus : null;
    (S.r[n] = S.r[n] || [0, 0])[0]++;
    if (g) (S.g[g] = S.g[g] || [0, 0, PAGES.FROM.includes(o.from) ? o.from : 'other', o.asked ? 1 : 0])[0]++;
    S.cur = {n, g, from: g ? S.g[g][2] : '', asked: g ? S.g[g][3] : 0};
    S.at = o.hidden ? 0 : now;
  }
  const pagesResume = (S, now) => {
    if (S.cur && !S.at) S.at = now;
  };
  // The summary: {r: {page: [times, seconds]}, g: {genus: [times, seconds, from, asked]}}, seconds rounded, the most
  // opened first and capped (ROUTES, GEN); null when nothing was open. Times 0 = the page kept from the previous summary
  // of the same visit (pagesTake), still in view.
  function pagesSummary(S) {
    const sec = ms => Math.min(PAGES.MAXS, Math.round(ms / 1000)),
      keep = (O, cap) =>
        Object.keys(O)
          .filter(k => O[k][0] > 0 || sec(O[k][1]) > 0)
          .sort((a, b) => O[b][0] - O[a][0] || O[b][1] - O[a][1] || (a < b ? -1 : 1))
          .slice(0, cap),
      r = {},
      g = {};
    keep(S.r, PAGES.ROUTES).forEach(k => (r[k] = [Math.min(PAGES.MAXN, S.r[k][0]), sec(S.r[k][1])]));
    keep(S.g, PAGES.GEN).forEach(k => (g[k] = [Math.min(PAGES.MAXN, S.g[k][0]), sec(S.g[k][1]), S.g[k][2], S.g[k][3]]));
    return Object.keys(r).length ? {r, g} : null;
  }
  // The summary so far, and a fresh tally for the rest of the visit (the page in view goes on counting from 0 times).
  function pagesTake(S, now) {
    pagesStop(S, now);
    const out = pagesSummary(S);
    S.r = Object.create(null);
    S.g = Object.create(null);
    // The feedback sheet's four numbers ride the summary and start again; with no summary to carry them (no page was open)
    // they wait for the next one.
    if (out && S.fb && S.fb.some(Boolean)) {
      out.fb = S.fb;
      S.fb = [0, 0, 0, 0];
    }
    return out;
  }
  // Whose summary it is: set when it is queued, so a summary left in the queue (offline, a failed
  // send) is never sent under whoever is active later. 'n:<name, lower case>' signed in, 'a:<anonymous answer id>' else.
  // It stays on the device (pagesBatch strips it).
  const pagesOwner = (sync, anon) => (sync && sync.name && sync.pin ? 'n:' + String(sync.name).trim().toLowerCase() : 'a:' + anon);
  // The events a request sends for the player active now (owner): every other event, and the summaries queued for
  // this owner (without their owner field); the ids of the summaries queued for another owner (or none), to drop.
  function pagesBatch(q, owner) {
    const send = [],
      drop = [];
    (q || []).forEach(x => {
      if (!x || x.k !== 'pages') return send.push(x);
      if (x.o !== owner) return drop.push(x.id);
      const {o, ...y} = x;
      send.push(y);
    });
    return {send, drop};
  }
  // At sign-in the device's anonymous summaries become the account's, as its anonymous answers do (sync.js signIn).
  const pagesOwn = (q, from, into) => (q || []).map(x => (x && x.k === 'pages' && x.o === from ? {...x, o: into} : x));
  // What the sheet keeps of a 'pages' event (Code.gs events_): known shapes only, numbers clamped, no other field. The
  // output objects have no prototype (names come from the players' devices: "__proto__" must stay a plain key).
  function pagesClean(x) {
    const o = x && typeof x === 'object' ? x : {},
      n = (v, hi) => {
        const k = Math.round(Number(v));
        return isFinite(k) ? Math.max(0, Math.min(hi, k)) : 0;
      },
      obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}),
      R = obj(o.r),
      G = obj(o.g),
      r = Object.create(null),
      g = Object.create(null);
    Object.keys(R)
      .filter(k => PAGES.RE.test(k) && Array.isArray(R[k]))
      .slice(0, PAGES.ROUTES)
      .forEach(k => (r[k] = [n(R[k][0], PAGES.MAXN), n(R[k][1], PAGES.MAXS)]));
    Object.keys(G)
      .filter(k => PAGES.GENUS.test(k) && Array.isArray(G[k]))
      .slice(0, PAGES.GEN)
      .forEach(
        k => (g[k] = [n(G[k][0], PAGES.MAXN), n(G[k][1], PAGES.MAXS), PAGES.FROM.includes(G[k][2]) ? G[k][2] : 'other', G[k][3] ? 1 : 0])
      );
    const out = {r, g, vi: /^[a-z0-9]{1,12}$/.test(String(o.vi || '')) ? String(o.vi) : ''};
    // The feedback sheet's four numbers (PAGES.FB): four numbers or nothing, each clamped; nothing when all are zero.
    if (Array.isArray(o.fb) && o.fb.length === PAGES.FB.length) {
      const fb = o.fb.map((v, i) => n(v, PAGES.FB[i] === 'sec' ? PAGES.MAXS : PAGES.FBMAX));
      if (fb.some(Boolean)) out.fb = fb;
    }
    if (o.na !== undefined && o.na !== null && o.na !== '' && isFinite(Number(o.na))) out.na = n(o.na, 1e6);
    // The screen (VIEWPORT): rounded and clamped again, whatever the device sent; its band kept when it is
    // one (0 to 4) and agrees with the rounded short side within the grid, else taken from the rounded short side.
    const V = obj(o.vp),
      vp = V.w !== undefined ? viewportOf(V.w, V.h, V.d) : null;
    if (vp) {
      const b = Number(V.b),
        lo = vpBand(Math.min(vp.w, vp.h) - VIEWPORT.STEP / 2),
        hi = vpBand(Math.min(vp.w, vp.h) + VIEWPORT.STEP / 2);
      if (Number.isInteger(b) && b >= lo && b <= hi) vp.b = b;
      out.vp = {w: vp.w, h: vp.h, d: vp.d, o: V.o === 'p' || V.o === 'l' ? V.o : vp.o, b: vp.b};
    }
    return out;
  }

  // The one-tap question's bank (docs/spec/cards.md "One-tap questions", which gives the items, their scales and their
  // sources; quiz.js pulseAsk, admin Errors). Each item {id, q: its question, a: its answers}, each answer [code,
  // label, d, f]: d felt difficulty (-1 too easy, 0 right, +1 too hard), f how the play feels (-1 bad, 0 neutral, +1
  // good), null says nothing on that scale. Every prompt also logs its showing (PULSE_SHOWN) and, when it ends without
  // an answer, a "Not now" (PULSE_SKIP) or moving on without a tap (PULSE_NONE).
  const PULSE_SHOWN = 'shown',
    PULSE_SKIP = 'skip',
    PULSE_NONE = 'none';
  const PULSEQ = [
    {
      id: 'are',
      q: 'These questions are',
      a: [
        ['easy', 'Too easy', -1, null],
        ['ok', 'About right', 0, null],
        ['hard', 'Too hard', 1, null]
      ]
    },
    // The challenge-skill balance as the flow channels, said as states: "the challenge is too low / too high" leaves
    // non-native speakers unsure whether low means easy or hard.
    {
      id: 'zone',
      q: 'Right now I feel',
      a: [
        ['easy', 'Bored', -1, null],
        ['ok', 'In the zone', 0, null],
        ['hard', 'Struggling', 1, null]
      ]
    },
    {
      id: 'more',
      q: 'Want harder photos?',
      a: [
        ['easy', 'Yes', -1, null],
        ['ok', 'Keep it', 0, null],
        ['hard', 'Easier', 1, null]
      ]
    },
    {
      id: 'fun',
      q: 'Having fun?',
      a: [
        ['lo', 'Not really', null, -1],
        ['mid', "It's OK", null, 0],
        ['hi', 'Yes!', null, 1]
      ]
    },
    {
      id: 'frus',
      q: 'Frustrating?',
      a: [
        ['no', 'Not at all', 0, 0],
        ['bit', 'A bit', 0.5, -0.5],
        ['yes', 'Very', 1, -1]
      ]
    },
    {
      id: 'bored',
      q: 'Getting boring?',
      a: [
        ['no', 'Not at all', 0, 0],
        ['bit', 'A bit', -0.5, -0.5],
        ['yes', 'Yes', -1, -1]
      ]
    }
  ];
  // The first item ever asked, and the item of every answer logged without an item id (the oldest sheet rows).
  const PULSE0 = 'are';
  const pulseItem = id => PULSEQ.find(x => x.id === (id || PULSE0)) || null;
  // An answer on the common scales: {d, f}, null where it says nothing (an unknown item or code: both null).
  function pulseScore(id, code) {
    const it = pulseItem(id),
      a = it && it.a.find(x => x[0] === code);
    return a ? {d: a[2], f: a[3]} : {d: null, f: null};
  }
  // Which item to ask next. Rounds: every item once in a shuffled order, then a new round, never starting with the item
  // just asked, so a player never meets the same wording twice in a row and meets each one as often. st is what the
  // device stored at the last ask ({q: item asked, left: the round's items still to ask}; before the bank, {at} alone,
  // which means PULSE0 was asked); rnd a random number generator in [0, 1). Returns {q, left}, to store.
  function pulsePick(st, rnd = Math.random) {
    const ids = PULSEQ.map(x => x.id),
      last = (st && st.q) || (st && typeof st.at === 'number' ? PULSE0 : ''),
      shuffle = L => {
        const o = L.slice();
        for (let i = o.length - 1; i > 0; i--) {
          const j = Math.floor(rnd() * (i + 1));
          [o[i], o[j]] = [o[j], o[i]];
        }
        return o;
      };
    let left = (st && Array.isArray(st.left) ? st.left : []).filter((x, i, L) => ids.includes(x) && x !== last && L.indexOf(x) === i);
    if (!left.length) {
      if (!last) return {q: PULSE0, left: shuffle(ids.filter(x => x !== PULSE0))};
      left = shuffle(ids);
      if (left[0] === last) left.push(left.shift());
    }
    return {q: left[0], left: left.slice(1)};
  }

  // What a photo's rating is at one unit (REE-430, REE-421 area 3): the one rule the game (model.js photoDiff) and the admin's
  // photo pages (admin.js ownMerge) both read. o: a rating as the sheet serves it (eloOf: [difficulty, weighed answers,
  // weighed right, answers, the unit whose offset is in the difficulty]); G: the unit offsets as it serves them (genusOffsetsOf:
  // {unit: [offset, weighed answers]}); n: the unit asked. A photo's difficulty is its unit's offset plus its own residual,
  // so it is taken from the unit it was rated at to the unit asked by swapping the offsets; a unit with no offset (not
  // rated yet, or none served) has an offset of 0, on either side; a rating that names no unit (a reply of an older
  // script) is as served.
  function offsetAt(G, n) {
    return ((G || {})[n] || [0])[0] || 0;
  }
  function ratingAt(o, n, G) {
    return o[4] && o[4] !== n ? o[0] - offsetAt(G, o[4]) + offsetAt(G, n) : o[0];
  }
  // A unit's label, one for every subject and every reader (the game, the admin's pages, its reports and answer log): {text,
  // plain}. rec: the unit's record (its `name`, its `rank` where it has one, its `sci` where it is asked by a common name
  // with its scientific name beside it: a fish species), or none for a unit no record names; id: the unit's id; named: whether
  // the subject's units have names of their own (SUBJECTS sheets: the tree subjects' entries; a coral genus's key is its
  // name). text: the record's name, else the id as it is (the game's form: no prefix is taken off a unit no record names).
  // plain: the label is a common name, to be set upright (a fish family, a fish species asked by its common name); a
  // scientific name (a coral genus, a fish or sea slug genus, a species asked by its scientific name) is set in italics, and
  // so is the id of a unit no record names.
  function unitLabel(rec, id, named) {
    const name = rec && rec.name;
    return {text: name ? String(name) : id == null ? '' : String(id), plain: !!named && !!name && (!rec.rank || !!rec.sci)};
  }
  // A label's text as HTML h (escaped by the caller): italic unless the label is plain (unitLabel).
  const unitLabelIn = (label, h) => (label.plain ? h : `<i>${h}</i>`);
  // A unit's name inside a sentence, one for every subject and every format ("Find the Puffer", "Yes, it's a Puffer"): the
  // label of unitLabel with `how`: 'name' for a unit whose name needs no change (a coral genus, a species), 'one' with the
  // record's singular as text (a fish family's label is a plural: its `sing`, fish.json), 'many' for a plural label with no
  // singular (rec.sing null: Tunas & Mackerels), whose sentence is worded around it ("one of the Tunas & Mackerels").
  function unitSay(rec, id, named) {
    const label = unitLabel(rec, id, named);
    if (!rec || rec.sing === undefined) return {...label, how: 'name'};
    return typeof rec.sing === 'string' && rec.sing ? {...label, text: rec.sing, how: 'one'} : {...label, how: 'many'};
  }
  // The words before a name that unitSay says in a sentence: "a ", "an ", "one of the " or none.
  const unitSayArt = say => (say.how === 'one' ? (/^[aeiou]/i.test(say.text) ? 'an ' : 'a ') : say.how === 'many' ? 'one of the ' : '');
  // Quantile q (0-1) of a list sorted in ascending order, linear between neighbours (the usual "type 7": the median of
  // 1, 2, 3, 4 is 2.5, its first quartile 1.75). null for an empty list. Admin Photo stats.
  function quantile(a, q) {
    if (!a.length) return null;
    const i = (a.length - 1) * Math.min(1, Math.max(0, q)),
      k = Math.floor(i);
    return a[k] + (a[Math.min(k + 1, a.length - 1)] - a[k]) * (i - k);
  }
  // How a list of numbers spreads (admin Photo stats › Overview: a median and a spread, not a box plot): count, sum,
  // mean, min, max, the median and the middle half (p25 to p75). The list is not changed.
  function distOf(L) {
    const a = L.filter(x => typeof x === 'number' && isFinite(x)).sort((x, y) => x - y),
      sum = a.reduce((t, x) => t + x, 0);
    return {
      n: a.length,
      sum,
      mean: a.length ? sum / a.length : null,
      min: a.length ? a[0] : null,
      p25: quantile(a, 0.25),
      med: quantile(a, 0.5),
      p75: quantile(a, 0.75),
      max: a.length ? a[a.length - 1] : null
    };
  }

  const CORE = {
    quantile,
    offsetAt,
    ratingAt,
    unitLabel,
    unitLabelIn,
    unitSay,
    unitSayArt,
    distOf,
    BENTHIC,
    BONUS,
    flatUnits,
    slateOf,
    gameOf,
    COURSE_FILE,
    courseLacks,
    withCourse,
    courseLoad,
    lectureGroup,
    starRefs,
    starAfter,
    afterWaits,
    PHOTO_BASE,
    photoLocal,
    photoOnR2,
    photoHasR2,
    photoFallback,
    photoOnline,
    photoFileOf,
    photoAway,
    photoIndex,
    photoCropOf,
    photoRetry,
    PHOTO_RETRY,
    TYPE,
    TYPED_RE,
    typeDist,
    typeNorm,
    typeNamesOf,
    typeMatchIn,
    typeElse,
    typeVerdict,
    typeDiff,
    typedShare,
    PROG,
    mxKeeps,
    pgStep,
    pgOf,
    scoreOf,
    pctOf,
    rankWeights,
    treeScoreTree,
    treeScore,
    ULT,
    ultPct,
    DOM,
    DOM_PRIOR,
    domP,
    domUpdate,
    domScore,
    domBar,
    domStep,
    domOn,
    barOf,
    examOpen,
    keepsMark,
    domFromCounts,
    faOf,
    FA_CHECK,
    faDrop,
    looksLeft,
    afterBkt,
    TARGET_P,
    AIM,
    aimOf,
    pgRightW,
    pgMissW,
    pgMemW,
    kOf,
    MEM_LOGGED,
    CF_LOGGED,
    replayProgress,
    BOX,
    bxDay,
    bxSpecies,
    bxStep,
    bxQualifies,
    scoreAnswer,
    scoreRec,
    scoreIn,
    scoreInputs,
    scoreLog,
    startPriorAt,
    startFp,
    startEvents,
    startEventsOf,
    startStateAt,
    startNorm,
    startUnion,
    startAdminSet,
    startWt,
    START_CAP,
    replayedOf,
    replayAdopted,
    replayBase,
    logRow,
    logRank,
    ELO,
    abilityOf,
    levelMove,
    eloStep,
    stateParts,
    stateEta,
    stateChance,
    stateGuess,
    statePredict,
    stateValue,
    stateFall,
    stateStep,
    stateStepCov,
    stateBits,
    stateObs,
    stateLink,
    ST_LN,
    stateTh,
    stateAb,
    stateSc,
    stateLv,
    stateRoot,
    stateKeys,
    statePhotoDesc,
    stateDesc,
    stateFmt,
    stateTaxon,
    stateQuestion,
    stateOpt,
    stateFor,
    stateModelsAsk,
    statePhotoMap,
    statePmFiles,
    statePhotoMapFor,
    statePriored,
    stateServing,
    STATE_REFIT,
    STATE_REFIT_RVS,
    startChoiceAt,
    obsKey,
    eloShow,
    ELO_SHOW,
    LEVEL_GATE,
    levelRef,
    levelWidth,
    levelOpened,
    levelAdmit,
    rvState,
    stateOn,
    stateAny,
    stateSv,
    stateModelOf,
    STATE_SHEET,
    STATE_TIME_SHEET,
    stateServed,
    DZ_SM_SHEET,
    RV_CARD,
    RV_SORRY,
    RVS,
    RV,
    SHEET_FLOOR,
    HOLD_SHEET,
    HOLD_STATE_SHEET,
    ANS_FMT,
    SEL_FMT,
    SEL_KEYS,
    SEL_ROUTES,
    SEL_FBS,
    SEL_MAX,
    selStamp,
    selCheck,
    genPack,
    genRead,
    OFF_S,
    OFF_N,
    OFF_MAX,
    offPack,
    offRead,
    VD_MAX,
    vdPack,
    vdRead,
    ctxOf,
    ansFmtOf,
    ctxRec,
    offerOf,
    offerRec,
    OF_MAX,
    answerId,
    logIdOk,
    contentVersion,
    curPart,
    CUR_SHARED,
    RTIME,
    rtMedian,
    rtWeight,
    rtAdd,
    rvMsgs,
    learnedOf,
    PAGES,
    ROUTE_SUBJ,
    ROUTE_FIRST,
    routeOut,
    routeIn,
    routeRename,
    pageRename,
    migrateRoutes,
    pageName,
    pageSubj,
    pageFrom,
    pagesNew,
    pagesFb,
    pagesStop,
    pagesOpen,
    pagesResume,
    pagesSummary,
    pagesTake,
    pagesClean,
    VIEWPORT,
    viewportOf,
    pagesOwner,
    pagesBatch,
    pagesOwn,
    ACH,
    FISH_ACH,
    SEASLUG_ACH,
    SEA_NUDI,
    ACH_CONTRIB,
    HUNT,
    huntDef,
    huntSteps,
    huntSnap,
    huntBuild,
    huntFor,
    huntPairs,
    huntNames,
    achPre,
    achFind,
    newAch,
    achRecount,
    ACH_LEARN,
    achRevoke,
    mergeAch,
    ACH_V,
    CONTRIB_MAX,
    contribKey,
    contribAdd,
    LIST_MAX,
    repsAdd,
    HELPED_GAP,
    handledSeen,
    helpedDue,
    helpedMark,
    LEVEL,
    SORRY,
    firstName,
    RESERVED_NAMES,
    SEED_LOOKALIKES,
    reservedName,
    NAME_MAX,
    nameCut,
    nameClean,
    nameHidden,
    nameSkeleton,
    nameKeys,
    nameAlikePairs,
    SEED,
    markRow,
    markHtml,
    sorryFelt,
    sorryOf,
    sorryDue,
    sorryHi,
    sorryText,
    START,
    playerStart,
    CHOICE,
    startKey,
    startText,
    startAsks,
    startOpt,
    startVars,
    MEMBER,
    levelSeed,
    accountOf,
    commonFactor,
    applyCuration,
    applySlots,
    CAP,
    cfCrop,
    isObj,
    eq,
    canon,
    merge3,
    mergeTabs,
    takeTab,
    mergeOld,
    mergeProgress,
    eloOf,
    genusOffsetsOf,
    GENUS_K,
    levelMargin,
    playSplit,
    trustOf,
    modeFlags,
    guessOf,
    fmtOf,
    contrastQ,
    findMode,
    FMT,
    fmtOffsetsOf,
    fmtPoint,
    fmtFit,
    fmtOff,
    fmtsOf,
    holdE,
    TRUST,
    PHOTO_W,
    PLAYER0,
    MEM,
    memBucket,
    memFam,
    memOf,
    photoMemOf,
    PTIME,
    infoAt,
    fmtCell,
    ptimeNew,
    ptimeBeta,
    ptimeVar,
    ptimeStep,
    ptimeOut,
    ptimeInto,
    ptimeOff,
    ptimeQ,
    ptimeAt,
    ptimeTerm,
    photoEloNew,
    photoEloStep,
    eloReplay,
    photoTimeOf,
    memRecalc,
    confAdd,
    confusionOf,
    CONF,
    confScore,
    confGap,
    dataLook,
    pairConf,
    mergeUsers,
    SAVED_MERGE,
    savedRule,
    savedJoin,
    quizUnion,
    winkUnion,
    TOLD,
    toldUnion,
    OPEN_AGAIN,
    openState,
    PULSEQ,
    PULSE0,
    PULSE_SHOWN,
    PULSE_SKIP,
    PULSE_NONE,
    pulseItem,
    pulseScore,
    pulsePick,
    ORG,
    KEYS,
    SUBJECTS,
    SUBJECT_KEY,
    subjectOf,
    CALIB,
    calibOf,
    unitRankOf,
    subjGroup,
    replaySubject,
    replayedSubjects,
    rvsOf,
    rvOf,
    rvVars,
    LOG_SUBJ,
    LOG_SC,
    LOG_RID,
    ansSubject,
    rowSubject,
    WINK_MODE,
    LOG_MODE,
    winkEntry,
    winkRow,
    subjRows,
    subjEntries,
    subjCounts,
    subjKey,
    subjDev,
    subjIn,
    noteRun,
    treeGen,
    treeGenSets,
    treeObs,
    RESERVE,
    reserveId,
    resHash,
    reserveOf,
    reserveSplit,
    heldOf,
    treeGlOf,
    treeReplayGen,
    SEASLUG_RVS,
    treeSpUnits,
    LEVELS,
    spUnitId,
    levelOf,
    ID_RE,
    ID_RANKS,
    ID_ALIASES,
    idParts,
    idUp,
    idDown,
    idIn,
    idAs,
    idForm,
    idCopy,
    idBoard,
    idSummary,
    idEntry,
    idReport,
    idReplay,
    idStats,
    idsRead,
    idsOfFile,
    idsFlat,
    idsFlatCur,
    flatNames,
    idSubjectOf,
    idRowKept,
    idSwitched,
    idSwitchedList,
    idKept,
    idAsk,
    unitIn,
    PART,
    partOf,
    treeBoardTree,
    easyRank,
    easyCover,
    refFirst,
    refLevel,
    refScore,
    PHASE_JUV,
    phaseOf,
    VAR_KINDS,
    varKindOf,
    VAR_AT,
    varRamp,
    VAR_GROUPS,
    varGroup,
    VAR_FULL,
    varUnit,
    varLeftOf,
    MX_EXAM,
    treeVarTable,
    phaseKind,
    phaseCardOf,
    comparePair,
    phaseExamples,
    licOf,
    rightsClass,
    rightsRank,
    treePhotoOn,
    TREE_COUNT,
    treeCount,
    treeOther,
    treePhotoIn,
    treeGone,
    treePid,
    treePhotos,
    treeCur,
    unitPool,
    exposureOf,
    keepSubjectKeys,
    treeNames,
    treeTypeNames,
    treeNameIndex,
    CN_MAX,
    treeCnClean,
    treeCnLay,
    treeCnApply,
    treeCnLists,
    typeFits,
    typeForms,
    treeGameRow,
    treeGameRead,
    renamedId,
    sheetIdOf,
    contentOf,
    montOf,
    contentNodes,
    contentSlot,
    contentVal,
    contentOk,
    contentBase,
    contentState,
    contentSrc,
    contentEntries,
    contentApply,
    CIRCLE_SLOT,
    structEntries,
    structApply,
    structCanon,
    structStamp,
    structFp,
    treeStructure,
    genStructure,
    lookStructure,
    srcsStructure,
    genLooks,
    starHold,
    pairIdOf,
    EDITOR_PAIR,
    hash53,
    contentOut,
    contentSet,
    contentDrop,
    contentPairKey,
    contentPairSet,
    contentPairDrop,
    treeSheets,
    renameUnits,
    renameLogEntry,
    IDS_MOVED,
    idsMoved,
    unitJobs,
    moveJobs,
    idsMove,
    idformParam,
    idformField,
    typeNormAll,
    LEGACY_KEYS,
    keyRename,
    keyLegacy,
    keyBefore,
    keyGet,
    travelData,
    withOldNames,
    migrateKeys,
    migrateStorage,
    keysIn,
    LEGACY_SEND,
    withLegacy,
    dataSum,
    sameText,
    dataDelta,
    dataPatch,
    DZ_DEEP,
    rowsPack,
    rowsUnpack
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = CORE;
  else Object.assign(root, CORE);
})(this);
