// REE-395 rewrite, PR 1: the answer log as rows, for the four read-only readings (tools/studies/ree395/rewrite-pr1/README.md).
// The extract is survey B's (tools/studies/ree395/survey-b/count.js): the Sheets connector's saved replies of the Answers
// tab, columns B to O, Q to W and Y to AC, in a private directory outside the repository. Columns A (Name), P (Typed) and
// X (Rejected tries) are never read. Each device id becomes D1, D2... at once, in order of first appearance; the raw id is
// dropped from the row.
'use strict';
const fs = require('fs'),
  path = require('path');
const {obsKey} = require('../survey-b/count.js');

// The sheet row a connector reply starts at (its range, e.g. Answers!B6001:O11748).
const rowOf = range => Number(/![A-Z]+(\d+):/.exec(range)[1]);
// Every reply whose file name starts with pre, aligned by sheet row.
function block(raw, pre) {
  const out = new Map();
  fs.readdirSync(raw)
    .filter(f => f.startsWith(pre) && f.endsWith('.json'))
    .forEach(f => {
      const R = JSON.parse(fs.readFileSync(path.join(raw, f), 'utf8')),
        r0 = rowOf(R.range);
      (R.values || []).forEach((v, i) => out.set(r0 + i, v || []));
    });
  return out;
}
const num = x => (x === '' || x == null ? null : Number(x));
const json = x => {
  if (!x || typeof x !== 'string' || (x[0] !== '{' && x[0] !== '[')) return null;
  try {
    return JSON.parse(x);
  } catch (e) {
    return null;
  }
};

// The rows of the extract, parsed and with devices pseudonymised, and the public content the readings need.
// C: core.js, A: analysis.js of the checkout; repo: its path.
function load(raw, repo) {
  const C = require(path.join(repo, 'core.js')),
    A = require(path.join(repo, 'analysis.js')),
    rd = f => JSON.parse(fs.readFileSync(path.join(repo, f), 'utf8'));
  const BO = block(raw, 'bo-'),
    QW = block(raw, 'qw-'),
    YAC = block(raw, 'yac-');
  const last = Math.max(...BO.keys());
  const dmap = new Map();
  const dev = id => {
    if (!id) return '';
    if (!dmap.has(id)) dmap.set(id, 'D' + (dmap.size + 1));
    return dmap.get(id);
  };
  const rows = [];
  for (let r = 2; r <= last; r++) {
    const b = BO.get(r) || [],
      q = QW.get(r) || [],
      y = YAC.get(r) || [];
    if (!b[0]) continue;
    rows.push({
      row: r,
      time: b[0],
      shown: b[1] || '',
      answered: b[2] || '',
      right: b[3] === '1' ? 1 : 0,
      mode: b[4] || '',
      photos: String(b[5] || '')
        .split(/\s+/)
        .filter(Boolean),
      e: num(b[7]),
      choicesRaw: b[10] || '',
      subject: q[1] || '',
      rank: q[2] || '',
      species: q[5] || '',
      scoring: q[6] || '',
      dev: dev(y[0] || ''),
      context: json(y[3] || ''),
      offered: json(y[4] || '')
    });
  }
  const subjOf = r => {
    if (r.subject) return r.subject;
    if (/^(f|g):|^t\d\d$|^fish:/.test(r.shown)) return 'fish';
    if (/^seaslug:/.test(r.shown)) return 'seaslug';
    return 'coral';
  };
  const unit = (s, id, sp) => {
    if (!id) return '';
    try {
      return C.unitIn(C.subjectOf(s), id, sp);
    } catch (e) {
      return id;
    }
  };
  rows.forEach(r => {
    r.s = subjOf(r);
    r.u = unit(r.s, r.shown, r.species);
    r.a = unit(r.s, r.answered, '');
    r.choices = r.choicesRaw.split(/\s+/).filter(Boolean);
    r.ch = r.choices.map(c => unit(r.s, c, ''));
    r.wink = /^wink/.test(r.mode);
    r.fmt = r.wink ? 'wink' : /^live/.test(r.mode) ? 'live' : C.fmtOf(r.mode, r.choices.length);
    r.typed = /\|t(\||$)/.test(r.mode);
    r.sc = C.scoreRec(r.scoring);
    r.sel = r.context && r.context.s ? r.context.s : null;
    // the app's full prediction: the logged e with the format's offset of the scoring record (core.js holdE)
    r.ef = r.e !== null && r.e > 0 && r.e <= 1 ? C.holdE(r.e, r.mode, r.choicesRaw, r.scoring) : null;
    const m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec(r.time);
    r.t = m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) / 60000 : null;
    r.day = m ? m[1] + '-' + m[2] + '-' + m[3] : '';
  });
  // photo records from the public files: observation and taxon
  const PH = {};
  const walk = x => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (!x || typeof x !== 'object') return;
    if (typeof x.f === 'string' && x.f && (x.o || x.t)) {
      const P = (PH[x.f] = PH[x.f] || {});
      if (x.o && !P.o) P.o = obsKey(x.o);
      if (x.t && !P.t) P.t = String(x.t);
    }
    Object.values(x).forEach(y => typeof y === 'object' && walk(y));
  };
  ['data.json', 'fish-photos.json', 'fish-game.json', 'seaslug.json', 'seaslug-game.json', 'fish.json'].forEach(f => {
    try {
      walk(rd(f));
    } catch (e) {
      void e;
    }
  });
  const binom = t => (/^[A-Z][a-z-]+ [a-z][a-z.-]*( |$)/.test(t || '') ? t.split(' ').slice(0, 2).join(' ') : '');
  rows.forEach(r => {
    r.tax = binom(r.species) || r.photos.map(f => binom((PH[f] || {}).t)).filter(Boolean)[0] || '';
  });
  return {rows, C, A, rd, PH, devices: dmap.size, unit};
}

module.exports = {load, rowOf};
