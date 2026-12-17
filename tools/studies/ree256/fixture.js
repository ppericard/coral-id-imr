// A synthetic extract for the tests of this folder (check.test.js, rewrite.test.js): made-up players (P1, P2, a device
// that never signed in) and answers on the real units, every row and saved copy in the ids of before the scheme, as the
// sheet held them before the switches. Never the real sheet (rule D1), no real name (rule D2).
const assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const E = require('./extract.js'),
  C = require('../../../core.js');
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

const RANK = {coral: 'genus', fish: 'family', seaslug: 'genus'};
// A unit in the id of before the scheme, whichever spelling the content files hold.
const old = u => (C.idParts(u) ? C.idDown(u) : u);
// Four units of each subject with photos in its game pool, in the ids its log held before the scheme, and their photos.
const UNITS = Object.fromEntries(
  ['coral', 'fish', 'seaslug'].map(sid => {
    const S = C.subjectOf(sid),
      pool = C.unitPool(S, S.pool.files.map(J));
    const L = Object.entries(pool)
      .filter(([u, cols]) => (C.idParts(C.idUp(old(u), sid)) || {}).rank === RANK[sid] && cols.length >= 2)
      .slice(0, 4)
      .map(([u, cols]) => ({u: old(u), f: cols.map(c => c[0])}));
    assert.strictEqual(L.length, 4, sid + ' has units with photos');
    return [sid, L];
  })
);
const hm = i =>
  `2026-11-${String(10 + Math.floor(i / 600)).padStart(2, '0')} ${String(8 + Math.floor((i % 600) / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`;
// n answers of player who in subject sid, from minute t0: a choice question, every fourth one missed, a duel now and then
// for the corals, an "I don't know" now and then.
function answers(who, sid, n, t0) {
  const U = UNITS[sid];
  return Array.from({length: n}, (_, k) => {
    const i = t0 + k,
      g = U[k % 4],
      h = U[(k + 1) % 4],
      wrong = k % 4 === 3,
      r = Array(E.LOG.length).fill('');
    r[0] = who;
    r[1] = hm(i);
    r[2] = g.u;
    r[3] = k % 11 === 10 ? '' : wrong ? h.u : g.u;
    r[4] = wrong || k % 11 === 10 ? '0' : '1';
    r[5] = sid === 'coral' && k % 7 === 5 ? `quiz-duel|${g.u}|${h.u}` : 'quiz';
    r[6] = g.f[k % g.f.length];
    r[7] = `${who.replace(/\W/g, '')}${sid}${k}`;
    r[8] = '0.7';
    r[9] = '0.5';
    r[10] = k < 4 ? '1' : '0';
    r[11] = U.map(x => x.u).join(' ');
    r[12] = '3.2';
    r[13] = '0';
    r[14] = '480';
    r[17] = sid === 'coral' && k % 2 ? '' : sid;
    r[18] = sid === 'coral' && k % 2 ? '' : RANK[sid];
    r[22] = '{"d":0,"r":1}';
    r[28] = JSON.stringify([
      ['t', g.u, g.f[0]],
      ['c', h.u, 's']
    ]);
    return r;
  });
}
const copyOf = extra => ({
  'reefid-sync-coral-progress': JSON.stringify({
    [UNITS.coral[0].u]: {ok: 2, ko: 1, conf: {[UNITS.coral[1].u]: 1}},
    '~level': {ok: 3, ko: 1, th: 0.2}
  }),
  'reefid-sync-fish-progress': JSON.stringify({[UNITS.fish[0].u]: {ok: 1, ko: 0}, '~level': {ok: 1, ko: 0, th: 0.1}}),
  'reefid-sync-seaslug-progress': JSON.stringify({
    [UNITS.seaslug[0].u]: {ok: 1, ko: 0, off: {[UNITS.seaslug[1].u]: 2}},
    '~level': {ok: 1, ko: 0, th: 0},
    ...extra
  }),
  'reefid-sync-seaslug-intro': JSON.stringify({[UNITS.seaslug[0].u]: [3, 1, 1000, 's', 3]})
});
function fixture(extra = {}) {
  const A = [E.LOG.slice()];
  [
    ['P1', 0],
    ['P2', 1000],
    ['~anon P3', 2000]
  ].forEach(([who, t]) => ['coral', 'fish', 'seaslug'].forEach((sid, j) => A.push(...answers(who, sid, 24, t + j * 100))));
  const ras = [E.RAS.slice(), ...['P1', 'P2'].map(w => [w, '12/1/2026', '0', '2', '40', '', '', '@Progress data', '5', '1'])],
    progress = [['Name', 'Revision', 'Data'], ...['P1', 'P2'].map((w, i) => [w, '1', JSON.stringify(copyOf(i ? {} : extra))])];
  return {answers: A, ras, progress, byGenus: ['Name', 'Learned', ...UNITS.coral.map(x => x.u)]};
}

module.exports = {UNITS, RANK, answers, copyOf, fixture};
