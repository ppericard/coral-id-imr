// REE-256's gate check (docs/reviews/2026-11-23-one-id-scheme.md §4 part B; tools/studies/ree256/README.md): the sheet's
// own script (tools/sync/Code.gs, its embedded core.js) run twice on one pseudonymised extract, before and after a subject's
// switch to the id scheme, on the in-memory sheet of tests/gas.js, with the pooled statistics frozen at the extract's, so
// only the ids differ. Read-only: it reads the extract (extract.js) and two checkouts, and sends nothing anywhere.
//
//   node tools/studies/ree256/check.js <extract.json> --switched <subject> --before <checkout> [--after <checkout>]
//        [--files <checkout>] [--out <result.json>]
//
// --switched: the subject the "after" side switches (seaslug, fish); every other subject is checked as not switched (B2).
// --before, --after: two checkouts of the repository (git worktrees): the script before the switch's PR and with it. With
//   --before alone, the same checkout is both sides, the switch turned off on the "before" side (SUBJECTS renamed without
//   its scheme field: how tests/idswitchsheet.test.js models the script before the switch).
// --files: the checkout whose content files (data.json, fish.json, seaslug.json, curation.json, the game files) both
//   sides read, as the live sheet reads GitHub main (default: the "after" one), so the content is the same on both sides.
// --out: the full result, with each player's pseudonym (P1...), outside the repository. Printed: counts only.
//
// What each side computes, for every subject the sheet replays (Code.gs holdSubjects_) and every player with answers in it:
// the replay (Code.gs replay_, from the player's reset and first-launch answer in their saved copy, an app at rules version
// 0 so it is made), the hold (hold_), the pooled statistics (stats_) and the board (board_, once as the saved copies say
// and once with every copy behind the rules, so each player is ranked by their replay: rule D8). The checks (§4 B):
// - B1, the switched subject: each player's replay record after the switch equals the one before with its keys mapped
//   (core.js unitIn: the entry table, then the alias table), per unit and for ~level; the row count, the learned set (the
//   units with a learned mark, mx) and the board's % and level the same. The record mapped back (idDown), which an app
//   that does not name the subject receives, equals the one before too.
// - B2, the others: their replays, holds, statistics and board byte for byte the same.
// - B3: the pooled statistics (photos, gd, conf, mem, memn, fmt, skip, and the players' ratings) equal after the key
//   mapping; each player's hold equal; the board's order, % and level equal.
// - B4, after the switch: every unit key of every saved copy (progress, its conf, off, fc and fo maps, the first-meeting
//   cards, the custom quiz, the surprise cards met) is a unit of its subject through the tables, or a known non-unit key
//   (~level, a _feat); every unit the log names (Genus shown, Answered, Choices, a duel's Mode, Offered; a surprise card's
//   row too) is a unit of its subject. A replay not made on either side fails the gate. Counted besides: the
//   rows, players and saved copies per subject; the players whose saved copy's answer counts differ from the replay of
//   their log, and those whose board % or level the replay would move (rule D9), both on the "before" side.
const fs = require('fs'),
  path = require('path'),
  util = require('util'),
  vm = require('vm');
const REPO = path.join(__dirname, '..', '..', '..');
const {loadCodeGs} = require(path.join(REPO, 'tests', 'gas.js'));
const {timeOf, inRepo} = require('../q316/prep.js');

const J = o => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
const same = (a, b) => util.isDeepStrictEqual(J(a), J(b));
const bytes = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// The Answers tab's numeric columns (Code.gs LOG): Right, Expected, Ability, New photos, Seconds, Enlarged, UTC offset,
// Retyped right. Sheets gives numbers there; the connector gives their text.
const NUM_LOG = [4, 8, 9, 10, 12, 13, 14, 16],
  NUM_RAS = [2, 3, 4, 8, 9],
  NUM_RE = /^-?\d+(\.\d+)?(e-?\d+)?$/i;
const num = v => (typeof v === 'string' && NUM_RE.test(v.trim()) ? Number(v) : v);
const NONUNIT = k => k === '~level' || k === '' || /^_/.test(k);
const STATS_KEYS = ['photos', 'gd', 'conf', 'mem', 'memn', 'fmt', 'skip', 'ras'];
// The maps of units inside a progress record (core.js COUNTS, not exported): mix-ups, offers, Find the X's.
const COUNTS = ['conf', 'off', 'fc', 'fo'];

// The content files a side fetches from "GitHub main", read from a checkout.
function fetchFrom(root) {
  const got = {};
  return url => {
    const m = /^https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/main\/([A-Za-z0-9._/-]+)$/.exec(url);
    if (!m) return null;
    const f = path.join(root, m[1]);
    if (!(m[1] in got)) got[m[1]] = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
    const t = got[m[1]];
    return {getResponseCode: () => (t === null ? 404 : 200), getContentText: () => t || ''};
  };
}

// One side: the script of checkout root on the in-memory sheet, the extract's tabs in it. off: a subject whose switch is
// turned off (its SUBJECTS renamed without scheme). plant: code run in the script's context before anything is read (the
// test's planted fault, to show that a difference is found; never on a real run).
function side(root, X, files, off, plant) {
  const s = loadCodeGs({source: fs.readFileSync(path.join(root, 'tools', 'sync', 'Code.gs'), 'utf8'), fetch: fetchFrom(files)});
  const ev = e => vm.runInContext(e, s.ctx);
  s.props.ANON_SALT = 'ree256-check'; // the same salt on both sides: the ratings' anonymous ids compare
  if (plant) ev(plant);
  if (off)
    ev(
      `(S => { const R = S && S.renamed; if (R && R.scheme) { const c = Object.assign({}, R); delete c.scheme;` +
        ` S.renamed = c.ids && Object.keys(c.ids).length ? c : undefined; } })(CORE_.SUBJECTS.find(S => S.id === ${JSON.stringify(off)}))`
    );
  const date = ev('(t => new Date(t))'),
    ss = s.ctx.SpreadsheetApp.getActiveSpreadsheet();
  const put = (name, rows) => {
    const sh = ss.insertSheet(name);
    rows.forEach(r => sh.rows.push(r));
    return sh;
  };
  put(
    'Answers',
    X.answers.map((r, i) => {
      if (i === 0) return r.slice();
      const o = Array.from({length: X.answers[0].length}, (_, j) => (r[j] === undefined || r[j] === null ? '' : r[j]));
      NUM_LOG.forEach(j => (o[j] = num(o[j])));
      const t = timeOf(o[1]);
      o[1] = isFinite(t) ? date(t) : o[1];
      return o;
    })
  );
  if (X.ras)
    put(
      'RAs',
      X.ras.map((r, i) => {
        const o = r.slice();
        if (i) NUM_RAS.forEach(j => (o[j] = num(o[j])));
        return o;
      })
    );
  if (X.progress) put('Progress data', X.progress.map((r, i) => (i ? [r[0], num(r[1]), ...r.slice(2)] : r.slice())));
  if (X.byGenus) put('By genus', [X.byGenus.slice()]);
  return {s, ev, C: ev('CORE_')};
}

// Every saved copy's rules version of every subject set to 0: each player is behind, so the board ranks them by the
// replay kept for them (Code.gs boardRpl_ adopted), as the board does once a switch's rules version is out.
function behind(sd) {
  const {s, C} = sd,
    keys = C.SUBJECTS.map(S => C.subjKey(S.id, 'rv'));
  const set = json => {
    let d;
    try {
      d = JSON.parse(json || '{}');
    } catch (e) {
      return null;
    }
    keys.forEach(k => (d[k] = '0'));
    return JSON.stringify(d);
  };
  const pd = s.sheets['Progress data'];
  if (pd)
    pd.rows.slice(1).forEach(r => {
      const j = set(r.slice(2).map(String).join(''));
      if (j !== null) r.splice(2, r.length - 2, j);
    });
  const ra = s.sheets.RAs;
  if (ra)
    ra.rows.slice(1).forEach(r => {
      const h = String(r[7] || '');
      if (h && h[0] === '{') {
        const j = set(h);
        if (j !== null) r[7] = j;
      }
    });
  Object.keys(s.cache).forEach(k => /^board/.test(k) && delete s.cache[k]);
}

// The genera of each subject ranked over the units its apps send (no tree, not the summary's subject), as side sd spells
// them: the board's scale for both sides.
function boardUnitsOf(sd) {
  const {ctx} = sd.s,
    C = sd.C,
    out = {};
  C.SUBJECTS.filter(S => S.board && S.id !== C.replaySubject() && !J(vm.runInContext(`subjTreeOn_(CORE_.subjectOf(${JSON.stringify(S.id)}))`, ctx))).forEach(
    S => {
      const g = J(ctx.subjGen_(S.id)) || {};
      out[S.id] = Object.keys(g).filter(k => (C.idParts(C.idUp(k, S.id)) || {}).rank === 'genus');
    }
  );
  return out;
}

// What one side computes for every subject. frozen: {subject: statistics} to replay with (the other side's, mapped).
// boardUnits: {subject: [units]} (boardUnitsOf).
function compute(sd, frozen, boardUnits) {
  const {s, ev, C} = sd,
    ctx = s.ctx,
    out = {};
  const subjects = J(ev('holdSubjects_()'));
  const ra = s.sheets.RAs || null,
    // the saved copies from Progress data, and the RAs Data column when there is one (only the board needs that tab)
    D = J(ctx.datas_(ra));
  const dataOf = name => {
    try {
      return JSON.parse(D[String(name).toLowerCase()] || '{}');
    } catch (e) {
      return {};
    }
  };
  subjects.forEach(sid => {
    const own = J(ctx.stats_(undefined, sid));
    if (frozen && frozen[sid]) s.cache[ev(`statsKey17_(${JSON.stringify(sid)})`)] = JSON.stringify(frozen[sid]);
    out[sid] = {stats: own, players: {}};
  });
  const boarded = subjects.filter(sid => (C.subjectOf(sid) || {}).board);
  // The units made and cached first (the board reads a subject's tree from the cache alone, Code.gs subjTreeKept_). A
  // subject ranked neither by a tree nor by the summary's units is ranked over the units its apps last sent (Code.gs
  // boardUnits_, a script property this extract does not hold): its genera, as the "before" side spells them (boardUnits
  // given), read by each side in the form it keeps the subject in.
  subjects.forEach(sid => {
    try {
      if (sid === J(ev('CORE_.replaySubject()'))) ctx.gen_();
      else ctx.subjGen_(sid);
    } catch (e) {}
  });
  boarded.forEach(sid => {
    if (boardUnits && boardUnits[sid]) s.props[ev('BOARD_UNITS_') + sid] = JSON.stringify(boardUnits[sid]);
  });
  const boardOf = sid => (Object.keys(s.cache).forEach(k => /^board/.test(k) && delete s.cache[k]), J(ctx.board_(sid)));
  boarded.forEach(sid => (out[sid].boardCopy = ra ? boardOf(sid) : null));
  subjects.forEach(sid => {
    const names = new Map();
    J(ctx.subjRows_(sid)).forEach(r => {
      const w = String(r[0] || '');
      if (w && !names.has(w.toLowerCase())) names.set(w.toLowerCase(), w);
    });
    for (const [lc, name] of names) {
      const d = dataOf(lc),
        since = ctx.resetOf_(d, sid),
        start = ctx.startOf_(d, sid);
      const rp = J(ctx.replay_(name, since, 0, NaN, start, sid, undefined)),
        h = J(ctx.hold_(name, since, NaN, false, sid));
      out[sid].players[name] = {n: rp ? rp.n : null, rec: rp ? rp.rec : null, hold: h};
    }
  });
  behind(sd);
  boarded.forEach(sid => (out[sid].board = ra ? boardOf(sid) : null));
  out.units = {};
  subjects.forEach(sid => {
    const g = sid === J(ev('CORE_.replaySubject()')) ? ctx.gen_() : ctx.subjGen_(sid);
    out.units[sid] = g ? Object.keys(J(g)) : [];
  });
  out.copies = D;
  out.log = {};
  // every row of the subject in the form the sheet keeps it in, a surprise card's too, which the replay leaves out
  // (Code.gs ROWS_ALL_, as answerRows_ read it)
  ctx.answerRows_();
  subjects.forEach(sid => (out.log[sid] = J(ev(`ROWS_ALL_.filter(r => CORE_.rowSubject(r) === ${JSON.stringify(sid)})`))));
  return out;
}

const learned = rec => Object.keys(rec || {}).filter(k => rec[k] && rec[k].mx);
// The units whose records differ between two replay records (both in one spelling), each with the fields that differ.
function recDiff(a, b) {
  const A = a || {},
    B = b || {},
    out = [];
  new Set([...Object.keys(A), ...Object.keys(B)]).forEach(k => {
    if (same(A[k], B[k])) return;
    const x = A[k] || {},
      y = B[k] || {},
      f = [...new Set([...Object.keys(x), ...Object.keys(y)])].filter(q => !same(x[q], y[q]));
    out.push({unit: k, fields: k in A && k in B ? f : [k in A ? 'only before' : 'only after']});
  });
  return out;
}
const pickStats = st => Object.fromEntries(STATS_KEYS.map(k => [k, st ? st[k] : undefined]));

// The checks, from the two sides' results. Cm: core.js of the "after" checkout, in this process.
function judge(B, A, sw, Cm, X) {
  const S = Cm.subjectOf(sw),
    up = id => (typeof id === 'string' && id ? (Cm.unitIn ? Cm.unitIn(S, id) : Cm.idUp(id, sw)) : id);
  const R = {switched: sw, subjects: {}};
  const subjects = Object.keys(A).filter(k => !['units', 'copies', 'log'].includes(k));
  const rowsBy = {};
  X.answers.slice(1).forEach(r => r[0] && (rowsBy[r[17] || 'coral'] = (rowsBy[r[17] || 'coral'] || 0) + 1));
  subjects.forEach(sid => {
    const b = B[sid],
      a = A[sid],
      on = sid === sw,
      // every player either side replays (by the name's lower case, as the sheet matches names): one that a side does not
      // replay is a difference, never a player left out (Codex, PR #1728)
      lc = P => Object.fromEntries(Object.entries(P).map(([k, v]) => [k.toLowerCase(), {name: k, ...v}])),
      PA = lc(a.players),
      PB = lc(b.players),
      keys = [...new Set([...Object.keys(PB), ...Object.keys(PA)])],
      r = {rows: rowsBy[sid] || 0, players: keys.length, diffs: []};
    // the replays (B1 for the subject switched, B2 for the others)
    let eq = 0,
      back = 0;
    keys.forEach(k => {
      const p = (PA[k] || PB[k]).name,
        pa = PA[k],
        pb = PB[k];
      if (!pa || !pb) {
        r.diffs.push({player: p, missing: pa ? 'before' : 'after', n: [pb ? pb.n : null, pa ? pa.n : null], units: []});
        return;
      }
      if (on) {
        const mapped = Cm.idReplay({rec: pb.rec}, up).rec;
        const d = recDiff(mapped, pa.rec),
          lb = learned(mapped).sort(),
          la = learned(pa.rec).sort();
        const ok = !d.length && pa.n === pb.n && bytes(lb, la);
        if (ok) eq++;
        else r.diffs.push({player: p, n: [pb.n, pa.n], units: d, learned: bytes(lb, la)});
        if (same(Cm.idReplay({rec: pa.rec}, Cm.idDown).rec, pb.rec)) back++;
      } else if (bytes(pa.rec, pb.rec) && pa.n === pb.n) eq++;
      else r.diffs.push({player: p, n: [pb.n, pa.n], units: recDiff(pb.rec, pa.rec)});
    });
    const recs = Object.values(a.players);
    r.replays = {
      compared: keys.length,
      equal: eq,
      ...(on ? {mappedBackEqual: back} : {}),
      // what was compared: the answers replayed and the unit records made, over every player (the "after" side)
      answers: recs.reduce((t, x) => t + (x.n || 0), 0),
      records: recs.reduce((t, x) => t + Object.keys(x.rec || {}).length, 0),
      // players with no replay made on a side (a content file unreadable, Code.gs rplMake_ null): two missing replays
      // agree, yet nothing was compared, so the gate fails on any (Codex, PR #1728)
      none: keys.filter(k => !(PA[k] && PA[k].rec) || !(PB[k] && PB[k].rec)).length
    };
    // the holds (B3)
    const hd = keys.filter(k => !PA[k] || !PB[k] || !bytes(PA[k].hold, PB[k].hold)).map(k => (PA[k] || PB[k]).name);
    r.holds = {compared: keys.length, differ: hd.length, who: hd};
    // the pooled statistics (B3), frozen for the replay at the "before" side's
    const sb = pickStats(on ? Cm.idStats(J(b.stats), up) : b.stats),
      sa = pickStats(a.stats);
    r.stats = {
      equal: on ? same(sa, sb) : bytes(sa, sb),
      differ: STATS_KEYS.filter(k => !(on ? same(sa[k], sb[k]) : bytes(sa[k], sb[k]))),
      photos: Object.keys(sa.photos || {}).length,
      pairs: Object.keys(sa.conf || {}).length
    };
    // the board (B3): every player ranked by the replay of their log
    if ('board' in a) {
      const rows = x => (x && x.rows) || [];
      r.board = {listed: rows(a.board).length, equal: bytes(rows(a.board), rows(b.board))};
      // rule D9 (the "before" side): players the replay would move on the board, from their saved copy's % or level
      const cb = Object.fromEntries(rows(b.boardCopy).map(x => [x[0], x.slice(1, 3)])),
        ab = Object.fromEntries(rows(b.board).map(x => [x[0], x.slice(1, 3)]));
      r.d9 = [...new Set([...Object.keys(cb), ...Object.keys(ab)])].filter(p => !bytes(cb[p], ab[p]));
      r.boards = {copy: rows(b.boardCopy), before: rows(b.board), after: rows(a.board)};
    }
    R.subjects[sid] = r;
  });
  // B4, on the "after" side: the saved copies' unit keys and the log's units, each a unit of its subject
  const known = Object.fromEntries(Object.entries(A.units).map(([sid, L]) => [sid, new Set(L)]));
  const unitOf = (sid, k) => (Cm.unitIn ? Cm.unitIn(Cm.subjectOf(sid), k) : Cm.idKept(k, sid));
  const keyOk = (sid, k) => NONUNIT(k) || known[sid].has(unitOf(sid, k));
  const copies = {};
  Object.entries(A.copies).forEach(([p, json]) => {
    let d;
    try {
      d = JSON.parse(json);
    } catch (e) {
      return;
    }
    subjects.forEach(sid => {
      const c = (copies[sid] = copies[sid] || {copies: 0, keys: 0, unknown: {}, differ: [], players: []});
      let had = false;
      // every store core.js idCopy moves: the progress, the first-meeting cards, the custom quiz and the surprise cards met
      ['progress', 'intro', 'custom', 'wink'].forEach(kind => {
        const key = Cm.subjKey(sid, kind);
        [key, Cm.keyLegacy(key)].filter(Boolean).forEach(name => {
          if (typeof d[name] !== 'string') return;
          let v;
          try {
            v = JSON.parse(d[name]);
          } catch (e) {
            return;
          }
          if (kind === 'progress') had = true;
          const ks =
            kind === 'custom'
              ? (v && Array.isArray(v.g) ? v.g : []).map(String)
              : Object.keys(v || {}).concat(
                  kind === 'progress'
                    ? Object.values(v || {}).flatMap(x => (x && typeof x === 'object' ? COUNTS : []).flatMap(f => Object.keys((x && x[f]) || {})))
                    : []
                );
          ks.forEach(k => {
            c.keys++;
            if (!keyOk(sid, k)) c.unknown[k] = (c.unknown[k] || 0) + 1;
          });
        });
      });
      if (had) {
        c.copies++;
        c.players.push(p);
      }
    });
  });
  // the players whose saved copy differs from the replay of their log (the "before" side), by each unit's answer counts
  subjects.forEach(sid => {
    // (no saved copy of the subject, or none at all: an extract of the Answers tab alone, Codex on PR #1728)
    const c = copies[sid] || {copies: 0, keys: 0, unknown: {}, differ: [], players: []},
      n = x => (x && typeof x === 'object' ? (Number(x.ok) || 0) + (Number(x.ko) || 0) : 0);
    const byLc = Object.fromEntries(Object.keys(B[sid].players).map(k => [k.toLowerCase(), B[sid].players[k]]));
    c.players.forEach(p => {
      const pb = (byLc[p] || {}).rec;
      if (!pb) return;
      let P;
      try {
        P = JSON.parse(JSON.parse(A.copies[p])[Cm.subjKey(sid, 'progress')] || JSON.parse(A.copies[p])[Cm.keyLegacy(Cm.subjKey(sid, 'progress'))] || '{}');
      } catch (e) {
        return;
      }
      const Pm = J(Cm.renameUnits(Cm.subjectOf(sid), P)),
        Rm = sid === sw ? Cm.idReplay({rec: pb}, up).rec : pb,
        ks = new Set([...Object.keys(Pm), ...Object.keys(Rm)].filter(k => !/^_/.test(k)));
      if ([...ks].some(k => n(Pm[k]) !== n(Rm[k]))) c.differ.push(p);
    });
    delete c.players;
    R.subjects[sid].copies = c;
  });
  // the log's units
  subjects.forEach(sid => {
    const L = A.log[sid] || [],
      unknown = {};
    let n = 0;
    const see = v => {
      if (!v) return;
      n++;
      if (!known[sid].has(v)) unknown[v] = (unknown[v] || 0) + 1;
    };
    L.forEach(r => {
      see(String(r[2] || ''));
      see(String(r[3] || ''));
      String(r[11] || '')
        .split(' ')
        .forEach(see);
      const m = String(r[5] || '').split('|');
      if (/duel/.test(m[0])) m.slice(1).forEach(see);
      let of = null;
      try {
        of = r[28] ? JSON.parse(r[28]) : null;
      } catch (e) {}
      if (Array.isArray(of)) of.forEach(it => Array.isArray(it) && it[0] !== 'r' && typeof it[1] === 'string' && see(it[1]));
    });
    R.subjects[sid].logUnits = {seen: n, unknown};
  });
  return R;
}

// The pass, one checkout or two. Returns the result (with pseudonyms) and its counts-only summary. plant: see side (the
// "after" side only; tests).
function check({extract, switched, before, after, files, plant}) {
  const X = typeof extract === 'string' ? JSON.parse(fs.readFileSync(extract, 'utf8')) : extract;
  const toggle = !after || path.resolve(after) === path.resolve(before),
    aRoot = toggle ? before : after,
    fRoot = files || aRoot;
  const Cm = require(path.join(path.resolve(aRoot), 'core.js'));
  if (!Cm.subjectOf(switched) || !(Cm.subjectOf(switched).renamed || {}).scheme)
    throw new Error(`the "after" checkout does not switch ${switched} to the id scheme`);
  const bs = side(before, X, fRoot, toggle ? switched : null),
    units = boardUnitsOf(bs),
    B = compute(bs, null, units);
  // the statistics frozen at the "before" side's, in the form the "after" side keeps the switched subject in
  const as = side(aRoot, X, fRoot, null, plant),
    up = id => (typeof id === 'string' && id ? Cm.unitIn(Cm.subjectOf(switched), id) : id),
    frozen = Object.fromEntries(Object.keys(B).filter(k => B[k] && B[k].stats).map(k => [k, k === switched ? J(Cm.idStats(J(B[k].stats), up)) : B[k].stats])),
    A = compute(as, frozen, units);
  const R = judge(B, A, switched, Cm, X);
  R.mode = toggle ? 'one checkout, the switch off then on' : 'two checkouts';
  return {result: R, summary: summarise(R)};
}

// Counts only: no pseudonym, no row.
function summarise(R) {
  const out = {switched: R.switched, mode: R.mode, subjects: {}};
  Object.entries(R.subjects).forEach(([sid, r]) => {
    out.subjects[sid] = {
      check: sid === R.switched ? 'B1' : 'B2',
      rows: r.rows,
      players: r.players,
      replays: r.replays,
      replayDiffUnits: [...new Set(r.diffs.flatMap(d => d.units.map(u => u.unit + ' (' + u.fields.join(',') + ')')))],
      replayDiffRowCounts: r.diffs.filter(d => d.n[0] !== d.n[1]).length,
      holdsDiffer: r.holds.differ,
      stats: r.stats,
      board: r.board || null,
      d9: r.d9 ? r.d9.length : null,
      copies: r.copies ? {copies: r.copies.copies, keys: r.copies.keys, unknown: r.copies.unknown, differFromReplay: r.copies.differ.length} : null,
      logUnits: r.logUnits
    };
  });
  out.pass = Object.entries(out.subjects).every(
    ([sid, x]) =>
      x.replays.equal === x.replays.compared &&
      x.replays.none === 0 &&
      (sid !== R.switched || x.replays.mappedBackEqual === x.replays.compared) &&
      !x.holdsDiffer &&
      x.stats.equal &&
      (!x.board || x.board.equal) &&
      (!x.copies || !Object.keys(x.copies.unknown).length) &&
      !Object.keys(x.logUnits.unknown).length
  );
  return out;
}

// side, compute and boardUnitsOf: rewrite.js runs the same computation on a sheet before and after the one rewrite.
module.exports = {check, judge, recDiff, summarise, side, compute, boardUnitsOf};

if (require.main === module) {
  const argv = process.argv.slice(2),
    opt = k => {
      const i = argv.indexOf('--' + k);
      return i >= 0 ? argv[i + 1] : undefined;
    };
  const extract = argv[0];
  if (!extract || extract.startsWith('--') || !opt('switched') || !opt('before')) {
    console.error(
      'usage: node tools/studies/ree256/check.js <extract.json> --switched <subject> --before <checkout> [--after <checkout>] [--files <checkout>] [--out <result.json>]'
    );
    process.exit(2);
  }
  if (inRepo(extract) || (opt('out') && inRepo(opt('out')))) {
    console.error('check.js: the extract and the full result hold per-player data: keep them outside the repository (rule D2).');
    process.exit(2);
  }
  const {result, summary} = check({extract, switched: opt('switched'), before: opt('before'), after: opt('after'), files: opt('files')});
  if (opt('out')) fs.writeFileSync(opt('out'), JSON.stringify(result, null, 1), {mode: 0o600});
  console.log(JSON.stringify(summary, null, 1));
}
