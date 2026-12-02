// Within reach (model.js reachOf; docs/LEARNING.md "Within reach"; REE-373): the simulated readings of the change.
//
//   node tools/reachsim.js --sim before.json after.json     two tools/learnsim.js --out files on the same seeds (the app
//                                                           before, with --root, and after): per profile
//
// --sim, per profile, mean over the runs: the right % in each block of 50 answers and the aim then (model.js aimP); the
// share of answers on a unit out of reach (its reach under OUT when asked: learnsim reach); the units met out of reach;
// how long a unit out of reach waits (from the question it falls under OUT): answers until it is asked again, and until
// it is back within reach, the median over the episodes that ended and the share that ended before the run did; the
// units met and learned at the last checkpoint.
//
// The real log's one-step replay (rule L12) is a follow-up of REE-373: it must replay each player's first-launch history
// as the sheet does (core.js replayProgress starts); LEARNING.md "Within reach" keeps the figures read outside this tool.
const fs = require('fs'),
  path = require('path');

const OUT = 0.5, // a unit is out of reach under this (learnsim REACH_OUT): about 0.8 logits above the target
  BLOCK = 50;
const mean = L => (L.length ? L.reduce((a, x) => a + x, 0) / L.length : NaN),
  median = L => {
    if (!L.length) return NaN;
    const s = L.slice().sort((a, b) => a - b);
    return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  },
  pc = x => (isFinite(x) ? Math.round(100 * x) + '%' : '-'),
  f1 = x => (isFinite(x) ? x.toFixed(1) : '-');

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

if (process.argv.includes('--sim')) {
  const i = process.argv.indexOf('--sim');
  sim(process.argv.slice(i + 1).filter(a => !a.startsWith('--')));
} else console.log('usage: node tools/reachsim.js --sim before.json after.json');
