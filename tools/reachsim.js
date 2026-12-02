// Within reach (model.js reachOf; docs/LEARNING.md "Within reach"; REE-373): the readings of the change, offline.
//
//   node tools/reachsim.js --sim before.json after.json     two tools/learnsim.js --out files on the same seeds (the app
//                                                           before, with --root, and after): per profile
//   node tools/reachsim.js --log answers.json --lo lo.json --stats stats.json [--data data.json] [--from TIME]
//                                                           the real answer log, read-only (rule L12)
//
// --sim, per profile, mean over the runs: the right % in each block of 50 answers and the aim then (model.js aimP); the
// share of answers on a unit out of reach (its reach under OUT when asked: learnsim reach); the units met out of reach;
// how long a unit out of reach waits (from the question it falls under OUT): answers until it is asked again, and until
// it is back within reach, the median over the episodes that ended and the share that ended before the run did; the
// units met and learned at the last checkpoint.
//
// --log: the sheet's Answers tab saved as a Sheets values reply ({values: [[header], ...rows]}; this tool never talks to
// the sheet, rule D1), its coral rows replayed per player in time order with today's rules (core.js replayProgress, one
// answer at a time from the state before it). Before each answer, for every unit the player had answered: its ability
// (core.js abilityOf), the draw weight (model.js drawW, x 0.1 for the last 4 asked; the exam is not replayed), its
// reach from its easiest photo (--lo: learnsim --out reachLo, {unit: [difficulty, width]}) and the format offsets served
// (--stats fmt), and the chance the app's model gives the next question on it (the aim when within reach, else the
// easiest photo's: aim-capped). It prints, per player (pseudonyms P1, P2... by first answer, never a name, rule D2):
// the answers on units out of reach and their right %, the draw's share on units out of reach before and after the
// change, and the model's expected right % of the next question under each draw; then, pooled, the right % by the reach
// of the unit asked against the app's full expectation (the logged e with its format's offset). One-step and model-based:
// the next question's draw is replayed on the state the player was in, not what they would have answered.
// --from TIME: only players whose first coral answer is at or after TIME (the sheet's time text, e.g. '2026-12-01 12:00').
const fs = require('fs'),
  path = require('path');
const C = require('../core.js');
const {idRowsIn} = require('../idin.js');

const arg = (k, d = null) => {
  const i = process.argv.indexOf('--' + k);
  return i > 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : d;
};
const OUT = 0.5, // a unit is out of reach under this (learnsim REACH_OUT): about 0.8 logits above the target
  BLOCK = 50;
const mean = L => (L.length ? L.reduce((a, x) => a + x, 0) / L.length : NaN),
  median = L => {
    if (!L.length) return NaN;
    const s = L.slice().sort((a, b) => a - b);
    return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  },
  pc = x => (isFinite(x) ? Math.round(100 * x) + '%' : '-'),
  f1 = x => (isFinite(x) ? x.toFixed(1) : '-'),
  sig = x => 1 / (1 + Math.exp(-x)),
  logit = p => Math.log(p / (1 - p));

// One run's reach record ([unit, reach, right, aim, units met out of reach] per question): its measures.
function runMeasures(R) {
  const blocks = [];
  for (let i = 0; i < R.length; i += BLOCK) {
    const B = R.slice(i, i + BLOCK);
    blocks.push({right: mean(B.map(q => q[2])), aim: mean(B.map(q => q[3]))});
  }
  // Episodes: a unit enters the out list at question i; it waits until asked (t === g) and until it leaves the list.
  const asked = [],
    back = [];
  let ended = {asked: 0, back: 0, n: 0};
  const open = new Map(); // unit -> {at, askedAt}
  R.forEach((q, i) => {
    const out = new Set(q[4]);
    out.forEach(g => {
      if (!open.has(g)) open.set(g, {at: i, askedAt: null});
    });
    open.forEach((e, g) => {
      if (e.askedAt === null && q[0] === g && i > e.at) e.askedAt = i;
      if (!out.has(g)) {
        ended.n++;
        ended.back++;
        back.push(i - e.at);
        if (e.askedAt !== null) (ended.asked++, asked.push(e.askedAt - e.at));
        open.delete(g);
      }
    });
  });
  open.forEach(e => {
    ended.n++;
    if (e.askedAt !== null) (ended.asked++, asked.push(e.askedAt - e.at));
  });
  const con = R.filter(q => q[5] === 'a' || q[5] === 'd');
  return {
    blocks,
    conShare: con.length / R.length,
    conRight: mean(con.map(q => q[2])),
    restRight: mean(R.filter(q => !(q[5] === 'a' || q[5] === 'd')).map(q => q[2])),
    allRight: mean(R.map(q => q[2])),
    // A question with no reach measured (null: an app without drawPhotos, learnsim loOf) is left out.
    outShare: mean(R.filter(q => q[1] !== null).map(q => (q[1] < OUT ? 1 : 0))),
    outRight: mean(R.filter(q => q[1] !== null && q[1] < OUT).map(q => q[2])),
    outMet: mean(R.map(q => q[4].length)),
    asked,
    back,
    ended
  };
}

function simSummary(file) {
  const J = JSON.parse(fs.readFileSync(file, 'utf8')),
    runs = J.runs || [],
    byP = {};
  runs.forEach(r => (byP[r.profile] = byP[r.profile] || []).push(r));
  const out = {};
  Object.entries(byP).forEach(([p, L]) => {
    const M = L.filter(r => Array.isArray(r.reach)).map(r => runMeasures(r.reach)),
      nb = Math.max(0, ...M.map(m => m.blocks.length)),
      last = L.map(r => (r.rows || [])[r.rows.length - 1] || {}),
      ep = M.reduce((a, m) => ({n: a.n + m.ended.n, asked: a.asked + m.ended.asked, back: a.back + m.ended.back}), {n: 0, asked: 0, back: 0});
    out[p] = {
      runs: M.length,
      blocks: [...Array(nb).keys()].map(b => ({
        right: mean(M.filter(m => m.blocks[b]).map(m => m.blocks[b].right)),
        aim: mean(M.filter(m => m.blocks[b]).map(m => m.blocks[b].aim))
      })),
      allRight: mean(M.map(m => m.allRight)),
      conShare: mean(M.map(m => m.conShare)),
      conRight: mean(M.map(m => m.conRight).filter(isFinite)),
      restRight: mean(M.map(m => m.restRight).filter(isFinite)),
      outShare: mean(M.map(m => m.outShare)),
      outRight: mean(M.map(m => m.outRight).filter(isFinite)),
      outMet: mean(M.map(m => m.outMet)),
      askedMed: median(M.flatMap(m => m.asked)),
      backMed: median(M.flatMap(m => m.back)),
      askedShare: ep.n ? ep.asked / ep.n : NaN,
      backShare: ep.n ? ep.back / ep.n : NaN,
      episodes: ep.n,
      met: mean(last.map(x => x.met).filter(x => x !== undefined)),
      learned: mean(last.map(x => x.learned).filter(x => x !== undefined))
    };
  });
  return out;
}

function sim(files) {
  const S = files.map(simSummary),
    names = files.map(f => path.basename(f, '.json'));
  const profiles = [...new Set(S.flatMap(s => Object.keys(s)))];
  console.log('Within reach, simulated (tools/learnsim.js --out): mean over the runs of each profile.');
  console.log('right/aim: the right % in each block of 50 answers / the mean aim (model.js aimP) over it.');
  console.log(`out: answers on a unit out of reach (reach under ${OUT}) and their right %; met out: units met out of reach,`);
  console.log('mean over the questions; wait asked / back: answers from falling out of reach until asked again / back within');
  console.log('reach, median over the episodes that ended (share ended); met, learned: at the last checkpoint.\n');
  profiles.forEach(p => {
    console.log(p);
    S.forEach((s, i) => {
      const x = s[p];
      if (!x) return;
      const bl = x.blocks.map(b => `${pc(b.right)}/${pc(b.aim)}`).join(' ');
      console.log(
        `  ${names[i].padEnd(14)} runs ${x.runs}  right/aim by 50: ${bl}\n` +
          `  ${''.padEnd(14)} right ${pc(x.allRight)}; Again and duels ${pc(x.conShare)} (right ${pc(x.conRight)}), others right ${pc(x.restRight)}\n` +
          `  ${''.padEnd(14)} out ${pc(x.outShare)} (right ${pc(x.outRight)}), met out ${f1(x.outMet)}; wait asked ${f1(x.askedMed)} (${pc(x.askedShare)}), back ${f1(x.backMed)} (${pc(x.backShare)}) over ${x.episodes} episodes; met ${f1(x.met)}, learned ${f1(x.learned)}`
      );
    });
  });
}

// The sheet's Answers row (values, strings) as a replay row (Code.gs rowOf_).
const SC_COL = 22;
const num = x => (x === '' || x === null || x === undefined || !isFinite(Number(x)) ? null : Number(x));
const rowOf = (who, r) => {
  const row = [who, Date.parse(String(r[1]).replace(' ', 'T') + ':00Z') || 0, String(r[2]), String(r[3]), Number(r[4]) ? 1 : 0, String(r[5] || ''), String(r[6] || ''), num(r[8]), num(r[9]), num(r[10]), String(r[11] || ''), null, num(r[12])];
  while (row.length < C.LOG_SC) row.push(null);
  row.push(C.scoreRec(r[SC_COL]));
  while (row.length < C.LOG_RID) row.push(null);
  row.push(String(r[7] || ''));
  return row;
};
// model.js FORMAT, formatAt: the look-alike traps at an ability.
const FORMAT = [
  [0, 0],
  [0.54, 3],
  [1.8, 3]
];
const trapsAt = th => {
  if (th <= FORMAT[0][0]) return FORMAT[0][1];
  for (let i = 1; i < FORMAT.length; i++)
    if (th <= FORMAT[i][0]) return FORMAT[i - 1][1] + ((FORMAT[i][1] - FORMAT[i - 1][1]) * (th - FORMAT[i - 1][0])) / (FORMAT[i][0] - FORMAT[i - 1][0]);
  return FORMAT[FORMAT.length - 1][1];
};
const aimOff = (aim, k, df) => {
  const x = (aim - 1 / k) / (1 - 1 / k);
  return Math.log(x / (1 - x)) - df;
};

function log() {
  const J = JSON.parse(fs.readFileSync(arg('log'), 'utf8')),
    V = Array.isArray(J) ? J : J.values,
    lo = JSON.parse(fs.readFileSync(arg('lo'), 'utf8')),
    st = JSON.parse(fs.readFileSync(arg('stats'), 'utf8')),
    data = JSON.parse(fs.readFileSync(arg('data', path.join(__dirname, '..', 'data.json')), 'utf8')),
    from = arg('from', ''),
    gen = Object.fromEntries(Object.entries(data.gen || {}).map(([n, g]) => [n, {look: g.look || [], fam: g.fam}])),
    fmt = st.fmt || {},
    gd = n => ((st.gd || {})[n] || [0])[0] || 0;
  const H = V[0][0] === 'Name' ? 1 : 0,
    rows = idRowsIn(C.subjRows(V.slice(H)));
  // Players by first answer: pseudonyms only.
  const by = new Map();
  rows.forEach(r => (by.has(r[0]) ? by.get(r[0]).push(r) : by.set(r[0], [r])));
  const first = new Map([...by].map(([n, L]) => [n, L.map(r => String(r[1])).sort()[0]]));
  const players = [...by.keys()].filter(n => first.get(n) >= from).sort((a, b) => (first.get(a) < first.get(b) ? -1 : 1));
  const opts = {gen, mem: st.mem, conf: st.conf, fmt, gd: st.gd, photos: st.photos};
  const pooled = {hi: [], mid: [], out: [], con: []};
  console.log(`Within reach on the real log: coral answers${from ? ` of the players who started at ${from} or later` : ''}, ${players.length} players.`);
  console.log('Per player: answers, right %; on units out of reach when asked (reach < 0.5): answers and right %; the draw\'s');
  console.log("share on units out of reach and the model's expected right % of the next question, before -> after (mean over the answers).\n");
  players.forEach((name, pi) => {
    // In time order (as core.js replayProgress sorts them; a stable sort keeps the tab's order within a minute): an
    // offline batch sent late sits in the tab after newer answers from another device.
    const L = by
      .get(name)
      .map(r => rowOf('p', r))
      .sort((a, b) => a[1] - b[1]);
    if (L.length < 20) return;
    let state = null;
    const units = {},
      last = [],
      acc = {n: 0, ok: 0, outN: 0, outOk: 0, shB: [], shA: [], eB: [], eA: [], aim: [], con: [], rest: []};
    L.forEach(r => {
      const P = state ? state.p.P : {},
        lv = P[C.LEVEL] || {},
        aim = C.aimOf(lv.th || 0),
        met = Object.keys(P).filter(n => n !== C.LEVEL && ((P[n].ok || 0) + (P[n].ko || 0) > 0) && lo[n] !== undefined);
      const R = {},
        q = {},
        wb = {};
      met.forEach(n => {
        const s = P[n],
          m = (s.ok || 0) + (s.ko || 0),
          th = C.abilityOf(P, n, 0),
          few = trapsAt(th) < 2,
          k = few ? 2 : 4,
          df = C.fmtOff(fmt, few ? 'k2' : 'k4'),
          x = lo[n];
        const z = x ? Math.max(0, x[0] - th + aimOff(aim, k, df)) / x[1] : 0;
        R[n] = Math.exp((-z * z) / 2);
        q[n] = x ? Math.min(aim, 1 / k + (1 - 1 / k) * sig(th - x[0] + df)) : aim;
        wb[n] = (1 - (sig(th - gd(n)) * m) / (m + C.ELO.n)) * (last.includes(n) ? 0.1 : 1);
      });
      const t = r[2],
        tb = met.reduce((a, n) => a + wb[n], 0),
        ta = met.reduce((a, n) => a + wb[n] * R[n], 0);
      if (met.length >= 2 && tb > 0 && ta > 0) {
        acc.shB.push(met.filter(n => R[n] < OUT).reduce((a, n) => a + wb[n], 0) / tb);
        acc.shA.push(met.filter(n => R[n] < OUT).reduce((a, n) => a + wb[n] * R[n], 0) / ta);
        acc.eB.push(met.reduce((a, n) => a + wb[n] * q[n], 0) / tb);
        acc.eA.push(met.reduce((a, n) => a + wb[n] * R[n] * q[n], 0) / ta);
        acc.aim.push(aim);
      }
      // The app's full expectation of the answer: the logged e (without the format's offset) with the offset added back.
      const k = /\|t(\||$)/.test(r[5]) ? Infinity : /\|k(\d)/.test(r[5]) ? Number(/\|k(\d)/.exec(r[5])[1]) : 4,
        df = C.fmtOff(fmt, C.fmtOf(r[5], String(r[10]).split(/\s+/).filter(Boolean).length)),
        e = r[7],
        g = k === Infinity ? 0 : 1 / k,
        y = e !== null && e > g ? Math.min(0.999, (e - g) / (1 - g)) : null,
        eFull = y === null ? null : g + (1 - g) * sig(logit(Math.max(0.001, y)) + df),
        U = (units[t] = units[t] || {n: 0, ok: 0, e: []});
      U.n++;
      U.ok += r[4];
      if (eFull !== null) U.e.push(eFull);
      // The answer itself, by the reach of its unit (a unit never answered before: its first answer, left out).
      if (t in R) {
        const band = R[t] < OUT ? 'out' : R[t] < 0.9 ? 'mid' : 'hi';
        pooled[band].push({ok: r[4], e: eFull, aim});
        acc.n++;
        acc.ok += r[4];
        if (band === 'out') (acc.outN++, (acc.outOk += r[4]));
      }
      // A contrast question (an Again, a duel slipped in): the chance reachPick would have asked it then, the best reach
      // of its two units in its own format, each unit's ability before the answer (a unit never answered: within reach).
      const chs = String(r[10]).split(/\s+/).filter(Boolean),
        fk = C.fmtOf(r[5], chs.length);
      if ((fk === 'again' || fk === 'qduel') && chs.length === 2) {
        const gate = Math.max(
          ...chs.map(n => {
            const x = lo[n];
            if (!x || !(n in R)) return 1;
            const z = Math.max(0, x[0] - C.abilityOf(P, n, 0) + aimOff(aim, 2, C.fmtOff(fmt, fk))) / x[1];
            return Math.exp((-z * z) / 2);
          })
        );
        acc.con.push({ok: r[4], gate, e: eFull});
      } else acc.rest.push(r[4]);
      state = C.replayProgress([r], {...opts, start: state || undefined});
      last.push(t);
      if (last.length > 4) last.shift();
    });
    if (process.argv.includes('--units') && state) {
      // Per unit at the end: answers, right %, the mean full expectation, the ability now, its easiest photo, its reach.
      const P = state.p.P,
        aim = C.aimOf((P[C.LEVEL] || {}).th || 0);
      Object.keys(P)
        .filter(n => n !== C.LEVEL && lo[n] !== undefined)
        .sort((a, b) => (P[b].ok || 0) + (P[b].ko || 0) - (P[a].ok || 0) - (P[a].ko || 0))
        .forEach(n => {
          const th = C.abilityOf(P, n, 0),
            few = trapsAt(th) < 2,
            x = lo[n],
            z = x ? Math.max(0, x[0] - th + aimOff(aim, few ? 2 : 4, C.fmtOff(fmt, few ? 'k2' : 'k4'))) / x[1] : 0,
            U = units[n] || {n: 0, ok: 0, e: []};
          console.log(
            `    ${n.padEnd(16)} ${String(U.n).padStart(3)} right ${pc(U.ok / U.n)} expected ${pc(mean(U.e))}  ability ${th.toFixed(2)} easiest ${x ? x[0].toFixed(2) : '-'} reach ${Math.exp((-z * z) / 2).toFixed(2)}`
          );
        });
    }
    console.log(
      `P${pi + 1}: ${L.length} answers, right ${pc(acc.ok / acc.n)}; out of reach ${acc.outN} (${pc(acc.outN / acc.n)}), right ${pc(acc.outOk / acc.outN)}; ` +
        `draw on out of reach ${pc(mean(acc.shB))} -> ${pc(mean(acc.shA))}; expected next ${pc(mean(acc.eB))} -> ${pc(mean(acc.eA))} (aim ${pc(mean(acc.aim))})\n` +
        `    Again and duels ${acc.con.length} (${pc(acc.con.length / L.length)}), right ${pc(mean(acc.con.map(x => x.ok)))}, others right ${pc(mean(acc.rest))}; ` +
        `asked under reachPick ${pc(mean(acc.con.map(x => x.gate)))} of them; right where the gate is >= 0.5: ${pc(mean(acc.con.filter(x => x.gate >= OUT).map(x => x.ok)))} (${acc.con.filter(x => x.gate >= OUT).length}), under: ${pc(mean(acc.con.filter(x => x.gate < OUT).map(x => x.ok)))} (${acc.con.filter(x => x.gate < OUT).length})`
    );
    // Hindsight arithmetic, not a replay: each contrast question kept with its gate's chance, the rest of it taken at the
    // player's right rate on the other questions.
    const restR = mean(acc.rest),
      hs = (acc.rest.reduce((a, x) => a + x, 0) + acc.con.reduce((a, x) => a + x.gate * x.ok + (1 - x.gate) * restR, 0)) / L.length;
    if (acc.con.length) console.log(`    hindsight: right ${pc(acc.ok / acc.n)} -> about ${pc(hs)} (contrast questions kept at their gate's chance)`);
    acc.con.forEach(x => pooled.con.push({...x, aim: mean(acc.aim)}));
  });
  const PC = pooled.con;
  console.log(
    `\nAgain and duels pooled: ${PC.length}, right ${pc(mean(PC.map(x => x.ok)))}; the gate's mean ${pc(mean(PC.map(x => x.gate)))}; by gate: ` +
      [
        [0.9, 1.01],
        [0.5, 0.9],
        [0, 0.5]
      ]
        .map(([a, b]) => {
          const L = PC.filter(x => x.gate >= a && x.gate < b),
            E = L.filter(x => x.e !== null);
          return `[${a}, ${Math.min(1, b)}) ${L.length} right ${pc(mean(L.map(x => x.ok)))} expected ${pc(mean(E.map(x => x.e)))}`;
        })
        .join('; ')
  );
  console.log('\nPooled, by the reach of the unit asked: answers, right %, the full expectation (logged e with its format offset), aim.');
  [
    ['within (>= 0.9)', 'hi'],
    ['0.5 to 0.9', 'mid'],
    ['out (< 0.5)', 'out']
  ].forEach(([lab, k]) => {
    const L = pooled[k],
      E = L.filter(x => x.e !== null);
    console.log(`  ${lab.padEnd(16)} ${String(L.length).padStart(5)}  right ${pc(mean(L.map(x => x.ok)))}  expected ${pc(mean(E.map(x => x.e)))}  aim ${pc(mean(L.map(x => x.aim)))}`);
  });
}

if (process.argv.includes('--sim')) {
  const i = process.argv.indexOf('--sim');
  sim(process.argv.slice(i + 1).filter(a => !a.startsWith('--')));
} else if (arg('log')) log();
else console.log('usage: node tools/reachsim.js --sim before.json after.json | --log answers.json --lo lo.json --stats stats.json');
