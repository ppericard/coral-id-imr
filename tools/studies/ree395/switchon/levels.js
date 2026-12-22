// REE-395, the player state switched on: the level each player sees before and after the switch-on (the decision,
// docs/decisions/2026-12-08-player-state-switched-on.md; tools/studies/ree395/switchon/README.md, "The levels players
// see"). Read-only and offline: it reads the export of ../rewrite-pr6/prep.js, outside the repository, and prints
// aggregates only; no device id, no name (rules D1, D2, L12).
//
//   node tools/studies/ree395/switchon/levels.js <export.json> [--json <report.json>]
//
// Per subject and device (the players' stand-in), the device's rows replayed from its first one through core.js
// replayProgress twice:
//   today  the subject's last rules version before the state (the Elo), as the sheet replays a log today;
//   after  the rules version in force (core.js rvOf), which switches the state on: core.js stateFor with the model the
//          sheet serves (core.js stateServing, the version the rules entry names), its units in
//          the rows' form as an app reads them (core.js stateModelsAsk, idAsk), the subject's photo records as the sheet
//          reads them (core.js statePhotoMapFor), the rows with the enlarging mark and the rank (the
//          live form, what the sheet's replay rows carry from REE-395's replay inputs).
// The level shown is the global level's (core.js LEVEL) as core.js eloShow writes it: 1000 + 200 th today; around the
// subject's typical level on the state's record (sc). It shows from progress.js ELO_MIN answers (200); the change is
// after minus today, in Elo points. Reported: devices that see a level (200 answers or more in the subject) and devices
// with 30 or more, the median change, the largest drop and rise, how many go down by 50 and 100 points or more.
// A device's history is complete when its first row logged a fresh start's ability (0.8 times a first-launch prior: 0,
// 0.32, 0.8); a device that played before the Device column (sheet row 4268) starts cold in both replays here, so its
// levels are not the ones it sees, only the difference between the two rules on the same rows.
'use strict';
const fs = require('fs'),
  path = require('path');
const REPO = path.join(__dirname, '..', '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));

const SHOW = 200, // progress.js ELO_MIN
  SOME = 30,
  FRESH = [0, 0.32, 0.8];
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
// The models the sheet serves (stmNow_). For timereplay.js --served, the tables and the rules that select among
// them belong to the same checkout. A checkout before the refit serves its only table directly.
function modelsAt(root) {
  const core = require(path.join(root, 'core.js')),
    table = (file, name) => new Function(fs.readFileSync(path.join(root, 'tools', 'sync', 'src', file), 'utf8').replace(`\nconst ${name} = `, '\nreturn '))(),
    first = table('statemodel.gs', 'STATE_MODEL_');
  return core.stateServing ? core.stateServing([first, table('staterefit.gs', 'STATE_REFIT_')]) : first;
}
const STM = modelsAt(REPO);
const median = a => (a.length ? (s => (s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2))([...a].sort((x, y) => x - y)) : null);

// The last rules version of subject s that does not switch the state on (the Elo's rules).
const rvElo = s =>
  C.rvsOf(s)
    .filter(e => !C.rvState(s, e.v))
    .pop().v;

// The files the served model asks for (replay.gs statePm_): under a descriptor prior, the game file too.
function photoMap(S, M) {
  const pm = C.statePhotoMapFor(S, M, f => {
    const p = path.join(REPO, f);
    return fs.existsSync(p) ? C.idsOfFile(read(p), f) : null;
  });
  if (!pm) throw new Error(S.id + ': a content file of the served model is missing');
  return pm;
}

// The replay's inputs of subject s under the state in force, as the sheet replays its log: the subject (S), its content
// file (doc), its units (gen), its photo records (pm), the rules version in force (rv) and the state option (state:
// core.js stateFor with the served model, its units in the rows' form). Shared by the studies that replay the log under
// the state (../../ree458/read.js), so the setup is written once.
function stateSetup(s) {
  const S = C.subjectOf(s),
    // the units and the photo records as ../rewrite-pr6/timereplay.js reads them
    doc = read(path.join(REPO, S.replayed.file || (s === 'coral' ? 'data.json' : s + '.json'))),
    gen = S.replayed.gen(doc),
    pm = photoMap(S, STM[s]),
    rv = C.rvOf(s),
    asked = C.stateModelsAsk({[s]: STM[s]}, C.idAsk(C.idForm('')));
  if (!C.rvState(s, rv)) throw new Error(s + ': the rules in force do not switch the state on');
  const state = C.stateFor(s, rv, asked, pm);
  if (!state) throw new Error(s + ': no model for rules version ' + rv);
  return {S, doc, gen, pm, rv, state};
}

// An export row (../rewrite-pr6/prep.js) as the replay reads it in the live form: with the enlarging mark (13) and the
// rank asked (18), which the game gives the state's time block.
const liveRow = x => {
  const r = x.row.slice();
  r[13] = x.zm === 0 || x.zm === 1 ? x.zm : null;
  r[18] = x.rk || '';
  return r;
};

function subject(s, xs) {
  const {S, doc, gen, rv, state} = stateSetup(s),
    // the progress % the board ranks by (Code.gs board_): the corals' over their game's genera (pctOf), a tree subject's
    // its tree score (treeScore over treeBoardTree)
    pct = S.score ? (T => P => C.treeScore(P, T, S.score).pct)(C.treeBoardTree(doc)) : (L => P => C.pctOf(P, L))(C.gameOf(doc));
  const devs = [...new Set(xs.map(x => x.p))],
    out = [];
  devs.forEach(p => {
    const mine = xs.filter(x => x.p === p),
      rows = mine.map(liveRow),
      P0 = (C.replayProgress(rows, {gen})[p] || {}).P || {},
      P1 = (C.replayProgress(rows, {gen, state})[p] || {}).P || {},
      G0 = P0[C.LEVEL] || {},
      G1 = P1[C.LEVEL] || {},
      n = (G0.ok || 0) + (G0.ko || 0),
      first = mine[0] && mine[0].row[8],
      today = C.eloShow(G0.th, null),
      after = C.eloShow(G1.th, G1.sc);
    out.push({
      n,
      fresh: FRESH.includes(first),
      today,
      after,
      d: typeof today === 'number' && typeof after === 'number' ? after - today : null,
      pct0: pct(P0),
      dpct: pct(P1) - pct(P0)
    });
  });
  const sum = L => {
    const d = L.map(x => x.d).filter(v => typeof v === 'number');
    return {
      devices: L.length,
      median: median(d),
      drop: d.length ? Math.min(...d) : null,
      rise: d.length ? Math.max(...d) : null,
      down50: d.filter(v => v <= -50).length,
      down100: d.filter(v => v <= -100).length,
      up50: d.filter(v => v >= 50).length,
      today: median(L.map(x => x.today)),
      after: median(L.map(x => x.after)),
      // the progress % today (its median), and its change (points): median, the largest drop and rise
      pctToday: median(L.map(x => x.pct0)),
      pct: L.length ? [median(L.map(x => x.dpct)), Math.min(...L.map(x => x.dpct)), Math.max(...L.map(x => x.dpct))] : null
    };
  };
  return {
    rv,
    rvElo: rvElo(s),
    sv: STM[s].v,
    answers: xs.length,
    devices: devs.length,
    shown: sum(out.filter(x => x.n >= SHOW)),
    shownFresh: sum(out.filter(x => x.n >= SHOW && x.fresh)),
    some: sum(out.filter(x => x.n >= SOME)),
    // the changes alone, sorted, without any device id: the distribution's shape
    changes: out
      .filter(x => x.n >= SHOW)
      .map(x => x.d)
      .sort((a, b) => a - b)
  };
}

if (require.main !== module) {
  module.exports = {subject, stateSetup, liveRow, rvElo, STM, modelsAt, photoMap};
  return;
}
const argv = process.argv.slice(2);
const opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null);
const [EXPORT] = argv;
if (!EXPORT) throw new Error('usage: levels.js <export.json> [--json <report.json>]');
const inside = f => {
  const rel = path.relative(REPO, path.resolve(f));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};
if (inside(EXPORT) || (opt('--json') && inside(opt('--json')))) throw new Error('the export and the report stay outside the repository (rule D2)');
require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree395/switchon/levels.js'); // one heavy run at a time (rule W24)
const X = read(EXPORT),
  report = {v: 1, log: {tab: 'Answers', first_row: X.first, last_row: X.last}, subjects: {}};
['coral', 'fish', 'seaslug'].forEach(s => {
  const xs = X.rows.filter(x => x.s === s);
  if (!xs.length) return;
  const o = (report.subjects[s] = subject(s, xs));
  const line = (k, v) =>
    console.log(
      `   ${k.padEnd(12)} devices ${v.devices}; median today ${v.today}, after ${v.after}; change: median ${v.median}, largest drop ${v.drop}, ` +
        `largest rise ${v.rise}; down 50+ ${v.down50}, down 100+ ${v.down100}, up 50+ ${v.up50}; progress % today ${v.pctToday}, its change ${JSON.stringify(v.pct)}`
    );
  console.log(`== ${s}: ${o.answers} answers, ${o.devices} devices; rules ${o.rvElo} -> ${o.rv} (model ${o.sv})`);
  line('shown 200+', o.shown);
  line('  complete', o.shownFresh);
  line('30+', o.some);
  console.log(`   changes (200+, sorted): ${o.changes.join(', ')}`);
});
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(report, null, 1));
