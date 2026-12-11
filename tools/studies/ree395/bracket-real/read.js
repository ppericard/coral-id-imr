// REE-395, the status review's step 1 (docs/reviews/2026-12-10-bracket-real-log.md, its section 1 declared before the
// run): the bracket served since SEL_V 4, read on the real answer log, and the gap between the planned prediction pp
// (model.js plannedP, what the bracket picks on) and the scored one pd (core.js holdE, the state's since the switch-on).
// Read-only and offline: it reads the Sheets connector's saved replies of the Answers tab, kept in a private folder
// outside the repository, and prints aggregates only, players as local labels P1, P2... (rules D1, D2, L12).
//
//   node tools/studies/ree395/bracket-real/read.js <raw dir> [--json <out.json>]
//
// The replies, any row chunks, each aligned by the first row of its range, the files the shared prep reads
// (../rewrite-pr6/prep.js): bo-*.json (columns B to O: Time, Genus shown, Answered, Right, Mode, ..., Choices),
// rw-*.json (R to W; R is the Subject), y-*.json (Y, Device), a-*.json (A, Name) and ab-*.json (AB, Context). Never
// read: P (Typed), Q (Retyped right), X (Rejected tries), the Activity tab. The player is the unit (REE-481): PR 5's
// prep.js playerKey turns each name into P1, P2... in memory, a player's devices joined; without a-*.json each device
// stands in as D1, D2... The field `dev` of the output holds that label.
'use strict';
const fs = require('fs'),
  path = require('path');
const C = require(path.join(__dirname, '..', '..', '..', '..', 'core.js'));
const P5 = require(path.join(__dirname, '..', 'rewrite-pr5', 'prep.js'));

const BAND = 0.1, // model.js SHADOW_BAND
  HIT = 0.03, // question 1's tolerance (docs/LEARNING.md "The bracket", "The reading")
  MIN_DEV = 30, // a device's figure is read from this many rows
  MIN_CELL = 30, // a subject, format or route cell of question 2
  MIN_UNIT = 20, // a unit or format cell of question 3, with 2 devices
  Z90 = 1.6449,
  SWITCH = '2026-12-09 11:21', // #1846, Manila (the sheet's Time column)
  STATE_RV = {coral: 19, fish: 12, seaslug: 9}, // core/rules.js: the first rules version with the state (sv)
  BRACKET_ROUTES = ['draw', 'again', 'duel'];

const json = x => {
  if (!x || typeof x !== 'string' || x[0] !== '{') return null;
  try {
    return JSON.parse(x);
  } catch (e) {
    return null;
  }
};
const num = x => (typeof x === 'number' && isFinite(x) ? x : null);
const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
const sd = a => {
  if (a.length < 2) return null;
  const m = mean(a);
  return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1));
};
const quant = (a, p) => {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y),
    i = (s.length - 1) * p,
    lo = Math.floor(i);
  return s[lo] + (s[Math.min(s.length - 1, lo + 1)] - s[lo]) * (i - lo);
};
const r3 = x => (x === null || x === undefined || !isFinite(x) ? null : Math.round(x * 1000) / 1000);
const logit = p => Math.log(Math.min(0.999, Math.max(0.001, p)) / (1 - Math.min(0.999, Math.max(0.001, p))));
const ll = (p, y) => -Math.log(Math.min(1 - 1e-6, Math.max(1e-6, y ? p : 1 - p)));
// A mean with its 90% interval (normal approximation over the rows).
const ci = a => {
  const m = mean(a),
    s = sd(a);
  return {n: a.length, mean: r3(m), lo: s === null ? null : r3(m - (Z90 * s) / Math.sqrt(a.length)), hi: s === null ? null : r3(m + (Z90 * s) / Math.sqrt(a.length))};
};
// A share's 90% Wilson interval: k of n.
function wilson(k, n) {
  if (!n) return {n: 0};
  const p = k / n,
    z = Z90,
    d = 1 + (z * z) / n,
    c = (p + (z * z) / (2 * n)) / d,
    h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return {n, p: r3(p), lo: r3(c - h), hi: r3(c + h)};
}
// bracketPick's own classification (model.js), from the offers' logged chances: a bracket, one side, or why none.
function pickKind(of, T, Ts) {
  let L = -1,
    H = -1,
    below = false,
    above = false;
  of.forEach((p, i) => {
    if (p < T) below = true;
    else if (p > T) above = true;
    if (Math.abs(p - T) > BAND + 1e-9) return;
    if (p < Ts) {
      if (L < 0 || p > of[L]) L = i;
    } else if (H < 0 || p < of[H]) H = i;
  });
  if (L >= 0 && H >= 0) return 'bracket';
  if (L >= 0 || H >= 0) return 'one';
  return below && above ? 'gap' : below ? 'hard' : 'easy';
}

// Post-review correction 1 (Codex on #1869, 4865236963): of, t and ta are logged to 0.01, so an offer near the target or
// near the band's edge can sit on either side of it, and [0.846, 0.854] around 0.85 reads as one side. The kinds an
// in-band question can have once each logged number moves by its rounding (each of p, T and Ts by up to 0.005, so a
// difference by up to 0.01): every offer whose side or band is uncertain takes each of its possible places. A question
// with no bf had an offer in the band, so only 'bracket' and 'one' are kept. One kind: the question's; two: ambiguous.
const ROUND = 0.01;
function roundedKinds(of, T, Ts) {
  const places = of.map(p => {
    const d = Math.abs(p - T),
      inS = d <= BAND - ROUND ? [true] : d > BAND + ROUND ? [false] : [true, false],
      side = p < Ts - ROUND ? ['L'] : p >= Ts + ROUND ? ['H'] : ['L', 'H'];
    return inS.flatMap(i => (i ? side : ['out']));
  });
  const kinds = new Set();
  const walk = (i, acc) => {
    if (i === places.length) {
      const L = acc.includes('L'),
        H = acc.includes('H');
      if (L && H) kinds.add('bracket');
      else if (L || H) kinds.add('one');
      return;
    }
    places[i].forEach(p => walk(i + 1, [...acc, p]));
  };
  walk(0, []);
  return [...kinds].sort();
}
// The kind of an in-band question: from the generator's record where it lists these offers (s.g, core.js genRead: each
// offer's chance to be served, model.js servedChances: two above 0 in a bracket, one at 1 otherwise; an exact match at
// the target, served with chance 1, counts as one side and serves the target itself), else from the rounded offers.
// {kind: 'bracket' | 'one' | 'ambiguous', src: 'g' | 'of'}.
function bandKind(s, Ts) {
  const g = typeof s.g === 'string' ? C.genRead(s.g) : null;
  if (g && g.sv.length === s.of.length) return {kind: g.sv.filter(x => x > 0).length >= 2 ? 'bracket' : 'one', src: 'g'};
  const k = roundedKinds(s.of, s.t, Ts);
  return {kind: k.length === 1 ? k[0] : 'ambiguous', src: 'of'};
}

function load(raw) {
  const BO = P5.block(raw, 'bo-'),
    RW = P5.block(raw, 'rw-'),
    AB = P5.block(raw, 'ab-'),
    K = P5.playerKey({a: P5.block(raw, 'a-'), y: P5.block(raw, 'y-')});
  const rows = [],
    read = {rows: 0, dropped: {[K.miss]: 0}};
  [...BO.keys()]
    .sort((a, b) => a - b)
    .forEach(r => {
      const b = BO.get(r),
        cx = json((AB.get(r) || [])[0]);
      if (!b[0] || b[1] === 'Genus shown') return;
      read.rows++;
      const dev = K.of(r);
      if (!dev) {
        read.dropped[K.miss]++;
        return;
      }
      const s = cx && cx.s ? cx.s : null,
        mode = b[4] || '',
        nch = String(b[10] || '')
          .split(/\s+/)
          .filter(Boolean).length,
        subject = (RW.get(r) || [])[0] || 'coral';
      rows.push({
        row: r,
        time: b[0],
        shown: b[1] || '',
        right: b[3] === '1' ? 1 : 0,
        mode,
        nch,
        fmt: C.fmtOf(mode, nch),
        subject,
        dev,
        rv: cx ? num(cx.r) : null,
        s
      });
    });
  // what was read, kept and dropped, by reason (REE-481)
  rows.read = {...read, kept: rows.length, players: K.size(), keyed_by: K.byName ? 'name' : 'device'};
  return rows;
}

const tgtOf = s => (typeof s.ta === 'number' ? s.ta : s.t);
const isQuiz = r => /^quiz/.test(r.mode);
const stateOn = r => r.rv !== null && STATE_RV[r.subject] !== undefined && r.rv >= STATE_RV[r.subject];
const byKey = (rows, key) => {
  const m = new Map();
  rows.forEach(r => {
    const k = key(r);
    if (k === null || k === undefined) return;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(r);
  });
  return m;
};
const devOrder = a => [...a].sort((x, y) => Number(x[0].slice(1)) - Number(y[0].slice(1)));

function run(raw) {
  const rows = load(raw);
  const withS = rows.filter(r => r.s && isQuiz(r));
  const out = {extract: {rows: rows.length, first: rows[0] && rows[0].row, last: rows[rows.length - 1].row, newest: rows[rows.length - 1].time, read: rows.read}};
  const sv = byKey(withS, r => r.s.v);
  out.extract.bySelV = Object.fromEntries([...sv].map(([k, a]) => [k, {rows: a.length, devices: new Set(a.map(r => r.dev)).size, from: a[0].time, to: a[a.length - 1].time}]));

  // ---- The bracket's rows (section 1.1).
  const brk = withS.filter(r => r.s.v === 4 && BRACKET_ROUTES.includes(r.s.r) && Array.isArray(r.s.of) && num(r.s.pp) !== null && num(r.s.pd) !== null);
  brk.forEach(r => {
    r.tgt = tgtOf(r.s);
    r.inBand = !r.s.bf;
    if (r.inBand) {
      const k = bandKind(r.s, r.tgt);
      r.kind = k.kind;
      r.kindSrc = k.src;
    } else r.kind = r.s.bf;
    // Post-review correction 2 (Codex on #1869, 4865236979): what the baseline rule would have served. With r0 and s0 it is
    // the earlier proposal the bracket did not serve (an Again or a duel), at s0's chance; else this question's first offer.
    r.base = Array.isArray(r.s.s0) && num(r.s.s0[1]) !== null ? r.s.s0[1] : r.s.of[0];
  });
  const devAll = byKey(brk, r => r.dev);
  const v4all = withS.filter(r => r.s.v === 4);
  const devV4 = byKey(v4all, r => r.dev);
  out.gate = {
    v4Rows: v4all.length,
    v4Devices: devV4.size,
    v4DevicesWith100: [...devV4.values()].filter(a => a.length >= 100).length,
    bracketRows: brk.length,
    bracketDevicesWith100: [...devAll.values()].filter(a => a.length >= 100).length,
    reached: v4all.length >= 1500 && [...devV4.values()].filter(a => a.length >= 100).length >= 5
  };
  out.kinds = Object.fromEntries([...byKey(brk, r => r.kind)].map(([k, a]) => [k, a.length]));
  out.kindsByRoute = Object.fromEntries([...byKey(brk, r => r.s.r)].map(([k, a]) => [k, Object.fromEntries([...byKey(a, r => r.kind)].map(([q, b]) => [q, b.length]))]));
  // the recomputed kind against the logged bf, a check of the classification
  out.kindCheck = {inBandRecomputedOut: brk.filter(r => r.inBand && !['bracket', 'one'].includes(pickKind(r.s.of, r.s.t, r.tgt))).length};
  // the in-band kinds by their source, and the rounded reading taken as exact beside them (what the first run reported)
  const band = brk.filter(r => r.inBand);
  out.bandKinds = {
    rows: band.length,
    bySource: Object.fromEntries([...byKey(band, r => r.kindSrc)].map(([k, a]) => [k, Object.fromEntries([...byKey(a, r => r.kind)].map(([q, b]) => [q, b.length]))])),
    all: Object.fromEntries([...byKey(band, r => r.kind)].map(([k, a]) => [k, a.length])),
    roundedAsIs: Object.fromEntries([...byKey(band, r => pickKind(r.s.of, r.s.t, r.tgt))].map(([k, a]) => [k, a.length])),
    // the bracketed share's bounds: every ambiguous row one side, or every one a bracket
    bracketShare: {
      lo: r3(band.filter(r => r.kind === 'bracket').length / band.length),
      hi: r3(band.filter(r => r.kind === 'bracket' || r.kind === 'ambiguous').length / band.length)
    },
    byDevice: devOrder([...byKey(band, r => r.dev)]).map(([d, a]) => ({dev: d, ...Object.fromEntries([...byKey(a, r => r.kind)].map(([q, b]) => [q, b.length]))}))
  };
  out.baseline = {
    withR0: brk.filter(r => r.s.r0).length,
    withS0: brk.filter(r => Array.isArray(r.s.s0)).length,
    r0WithoutS0: brk.filter(r => r.s.r0 && !Array.isArray(r.s.s0)).length
  };

  // ---- Question 1, per device.
  const subjOf = a => [...byKey(a, r => r.subject)].map(([k, b]) => k + ' ' + b.length).join(', ');
  out.q1 = devOrder([...devAll]).map(([d, a]) => {
    const band = a.filter(r => r.inBand),
      gap = band.map(r => r.s.pd - r.tgt),
      tg = mean(band.map(r => r.tgt)),
      tgAll = mean(a.map(r => r.tgt)),
      hard = a.filter(r => r.kind === 'hard').length;
    return {
      dev: d,
      subjects: subjOf(a),
      rows: a.length,
      inBand: band.length,
      read: band.length >= MIN_DEV,
      pdMinusTgt: ci(gap),
      ppMinusTgt: r3(mean(band.map(r => r.s.pp - r.tgt))),
      // the in-band rows split: a bracket (two offers mixed, the expected pp is the target) or one side only
      bracketed: band.filter(r => r.kind === 'bracket').length,
      ppMinusTgtBracket: r3(mean(band.filter(r => r.kind === 'bracket').map(r => r.s.pp - r.tgt))),
      ppMinusTgtOne: r3(mean(band.filter(r => r.kind === 'one').map(r => r.s.pp - r.tgt))),
      ambiguous: band.filter(r => r.kind === 'ambiguous').length,
      ppMinusTgtAmbiguous: r3(mean(band.filter(r => r.kind === 'ambiguous').map(r => r.s.pp - r.tgt))),
      pdMinusT: r3(mean(band.map(r => r.s.pd - r.s.t))),
      hit: band.length >= MIN_DEV ? Math.abs(mean(gap)) <= HIT : null,
      targetMean: r3(tg),
      eased: band.filter(r => typeof r.s.ta === 'number').length,
      rightBand: wilson(band.reduce((s, r) => s + r.right, 0), band.length),
      rightMinusTgtBand: r3(mean(band.map(r => r.right)) - tg),
      rightMinusPdBand: r3(mean(band.map(r => r.right - r.s.pd))),
      rightAll: wilson(a.reduce((s, r) => s + r.right, 0), a.length),
      rightMinusTgtAll: r3(mean(a.map(r => r.right)) - tgAll),
      pdMinusTgtAll: r3(mean(a.map(r => r.s.pd - r.tgt))),
      tailUnder: r3(a.filter(r => r.s.pd < r.tgt - BAND).length / a.length),
      tailOver: r3(a.filter(r => r.s.pd > r.tgt + BAND).length / a.length),
      pdP10: r3(quant(a.map(r => r.s.pd), 0.1)),
      pdP90: r3(quant(a.map(r => r.s.pd), 0.9)),
      hardShare: r3(hard / a.length),
      baseOf0MinusTgt: r3(mean(a.map(r => r.s.of[0] - r.tgt))),
      baseMinusTgt: r3(mean(a.map(r => r.base - r.tgt))),
      servedPpMinusTgt: r3(mean(a.map(r => r.s.pp - r.tgt))),
      withR0: a.filter(r => r.s.r0).length,
      withS0: a.filter(r => Array.isArray(r.s.s0)).length,
      // on the rows with s0 alone: the rejected proposal's chance, and what was served in its place
      s0MinusTgt: r3(mean(a.filter(r => Array.isArray(r.s.s0)).map(r => r.base - r.tgt))),
      s0ServedPpMinusTgt: r3(mean(a.filter(r => Array.isArray(r.s.s0)).map(r => r.s.pp - r.tgt)))
    };
  });
  // the same per device, split by subject where a device plays two (a finer reading of the same rows)
  out.q1BySubject = [];
  devOrder([...devAll]).forEach(([d, a]) => {
    const bs = byKey(a, r => r.subject);
    if (bs.size < 2) return;
    bs.forEach((b, s) => {
      const band = b.filter(r => r.inBand);
      if (band.length < MIN_DEV) return;
      out.q1BySubject.push({dev: d, subject: s, inBand: band.length, pdMinusTgt: ci(band.map(r => r.s.pd - r.tgt)), rightMinusTgt: r3(mean(band.map(r => r.right - r.tgt)))});
    });
  });

  // ---- SEL_V 3 beside it, the same routes, per device (the baseline: no offers).
  const v3 = withS.filter(r => r.s.v === 3 && BRACKET_ROUTES.includes(r.s.r) && num(r.s.pd) !== null);
  out.v3 = devOrder([...byKey(v3, r => r.dev)]).map(([d, a]) => ({
    dev: d,
    rows: a.length,
    pdMinusT: r3(mean(a.map(r => r.s.pd - tgtOf(r.s)))),
    rightMinusT: r3(mean(a.map(r => r.right - tgtOf(r.s)))),
    v4rows: (devAll.get(d) || []).length,
    v4pdMinusT: devAll.get(d) ? r3(mean(devAll.get(d).map(r => r.s.pd - r.tgt))) : null,
    v4rightMinusT: devAll.get(d) ? r3(mean(devAll.get(d).map(r => r.right - r.tgt))) : null
  }));

  // ---- After a miss: the share of the next two answers (same device and subject) that are an Again or a duel slipped in.
  out.afterMiss = [];
  byKey(withS, r => r.dev + '|' + r.subject).forEach((a, k) => {
    const [d, subj] = k.split('|');
    [3, 4].forEach(v => {
      let n = 0,
        c = 0;
      a.forEach((r, i) => {
        if (r.right || r.s.v !== v) return;
        a.slice(i + 1, i + 3).forEach(x => {
          if (x.s.v !== v) return;
          n++;
          if (x.s.r === 'again' || (x.s.r === 'duel' && !/^quiz-duel/.test(x.mode))) c++;
        });
      });
      if (n >= MIN_DEV) out.afterMiss.push({dev: d, subject: subj, selV: v, next: n, share: r3(c / n)});
    });
  });
  out.afterMiss.sort((x, y) => Number(x.dev.slice(1)) - Number(y.dev.slice(1)) || x.selV - y.selV);

  // ---- Question 2 (D1): pd − pp, the state's rows and the control.
  const both = withS.filter(r => num(r.s.pp) !== null && num(r.s.pd) !== null);
  const st = both.filter(stateOn),
    ctl = both.filter(r => r.s.v === 4 && !stateOn(r));
  const gapStats = a => {
    const d = a.map(r => r.s.pd - r.s.pp);
    return {
      n: a.length,
      devices: new Set(a.map(r => r.dev)).size,
      mean: ci(d),
      meanAbs: r3(mean(d.map(Math.abs))),
      meanLogit: r3(mean(a.map(r => logit(r.s.pd) - logit(r.s.pp)))),
      p10: r3(quant(d, 0.1)),
      p90: r3(quant(d, 0.9)),
      shareAbsOver05: r3(d.filter(x => Math.abs(x) >= 0.05).length / a.length),
      material: Math.abs(mean(d)) > HIT || mean(d.map(Math.abs)) >= 0.05
    };
  };
  out.q2 = {
    stateRows: st.length,
    afterSwitchNotState: both.filter(r => r.time >= SWITCH && !stateOn(r)).length,
    stateBeforeSwitchTime: st.filter(r => r.time < SWITCH).length,
    state: gapStats(st),
    control: gapStats(ctl),
    bySubject: Object.fromEntries([...byKey(st, r => r.subject)].map(([k, a]) => [k, gapStats(a)])),
    byFormat: Object.fromEntries([...byKey(st, r => r.fmt)].filter(([, a]) => a.length >= MIN_CELL).map(([k, a]) => [k, gapStats(a)])),
    byRoute: Object.fromEntries([...byKey(st, r => r.s.r)].filter(([, a]) => a.length >= MIN_CELL).map(([k, a]) => [k, gapStats(a)])),
    bySubjectFormat: Object.fromEntries([...byKey(st, r => r.subject + ' ' + r.fmt)].filter(([, a]) => a.length >= MIN_CELL).map(([k, a]) => [k, gapStats(a)])),
    controlBySubject: Object.fromEntries([...byKey(ctl, r => r.subject)].map(([k, a]) => [k, gapStats(a)])),
    byDevice: devOrder([...byKey(st, r => r.dev)]).map(([d, a]) => {
      const g = gapStats(a);
      return {
        dev: d,
        subjects: subjOf(a),
        ...g,
        read: a.length >= MIN_DEV,
        rightMinusPp: r3(mean(a.map(r => r.right - r.s.pp))),
        rightMinusPd: r3(mean(a.map(r => r.right - r.s.pd))),
        llPp: r3(mean(a.map(r => ll(r.s.pp, r.right)))),
        llPd: r3(mean(a.map(r => ll(r.s.pd, r.right))))
      };
    })
  };
  // the bracket's own rows under the state: the gap where the bracket picked
  out.q2.bracketState = gapStats(brk.filter(stateOn));
  out.q2.bracketControl = gapStats(brk.filter(r => !stateOn(r)));
  // The served offer's place against the band, read on pp (what the bracket saw) and on pd (what the state expected): how
  // many of the bracket's rows the gap moves across the band's edges. Only the served offer's pd is known, not the others'.
  const side = (p, T) => (p < T - BAND - 1e-9 ? 'under' : p > T + BAND + 1e-9 ? 'over' : 'in');
  const cross = {};
  brk.filter(stateOn).forEach(r => {
    const k = side(r.s.pp, r.s.t) + '>' + side(r.s.pd, r.s.t);
    cross[k] = (cross[k] || 0) + 1;
  });
  out.q2.bandByPpThenPd = cross;

  // ---- Question 3: formats and units over the bracket's rows; out of reach.
  const cell = a => ({
    n: a.length,
    devices: new Set(a.map(r => r.dev)).size,
    pdMinusTgt: r3(mean(a.map(r => r.s.pd - r.tgt))),
    ppMinusTgt: r3(mean(a.map(r => r.s.pp - r.tgt))),
    rightMinusTgt: r3(mean(a.map(r => r.right - r.tgt))),
    hard: r3(a.filter(r => r.kind === 'hard').length / a.length),
    easy: r3(a.filter(r => r.kind === 'easy').length / a.length)
  });
  const flag = c => (c.pdMinusTgt < -HIT ? 'under' : c.pdMinusTgt > HIT ? 'over' : 'at');
  out.q3 = {
    byFormat: Object.fromEntries([...byKey(brk, r => r.subject + ' ' + r.fmt)].map(([k, a]) => [k, {...cell(a), flag: a.length >= MIN_UNIT ? flag(cell(a)) : null}])),
    byUnit: [...byKey(brk, r => r.shown)]
      .map(([k, a]) => ({unit: k, ...cell(a)}))
      .filter(c => c.n >= MIN_UNIT && c.devices >= 2)
      .map(c => ({...c, flag: flag(c)}))
      .sort((x, y) => x.pdMinusTgt - y.pdMinusTgt),
    hardByRoute: Object.fromEntries([...byKey(brk, r => r.s.r)].map(([k, a]) => [k, wilson(a.filter(r => r.kind === 'hard').length, a.length)])),
    hardByDevice: devOrder([...devAll]).map(([d, a]) => {
      const dr = a.filter(r => r.s.r === 'draw'),
        h = dr.filter(r => r.kind === 'hard');
      return {dev: d, draw: dr.length, drawHard: h.length, share: r3(h.length / (dr.length || 1)), hardPd: r3(mean(h.map(r => r.s.pd))), hardRight: r3(mean(h.map(r => r.right)))};
    }),
    hardUnits: [...byKey(brk.filter(r => r.kind === 'hard'), r => r.shown)]
      .map(([k, a]) => {
        const all = brk.filter(r => r.shown === k);
        return {unit: k, hard: a.length, of: all.length, devices: new Set(a.map(r => r.dev)).size, drawHard: a.filter(r => r.s.r === 'draw').length, pd: r3(mean(a.map(r => r.s.pd))), pp: r3(mean(a.map(r => r.s.pp))), right: r3(mean(a.map(r => r.right))), tgt: r3(mean(a.map(r => r.tgt)))};
      })
      .sort((x, y) => y.hard - x.hard)
      .slice(0, 15)
  };
  out.q3.stillServed = out.q3.hardByDevice.some(x => x.drawHard > 0);
  return out;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (!args[0]) {
    console.error('usage: node tools/studies/ree395/bracket-real/read.js <raw dir> [--json <out.json>]');
    process.exit(2);
  }
  const res = run(args[0]),
    j = args.indexOf('--json');
  if (j >= 0) fs.writeFileSync(args[j + 1], JSON.stringify(res, null, 1) + '\n');
  console.log(JSON.stringify(res, null, 1));
}
module.exports = {pickKind, roundedKinds, bandKind, wilson, ci, run};
