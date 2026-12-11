// Joins the timing (time_files.js: OUTDIR/times.json, OUTDIR/vm/*.json) with the static measures (static.js:
// STATICDIR/static.json) for the test-weight review (REE-425), and prints the tables the review quotes.
//   node tools/studies/test-weight/analyse.js OUTDIR STATICDIR
// Writes OUTDIR/joined.json (one row per test file).
const fs = require('fs'),
  path = require('path');
const OUT = path.resolve(process.argv[2]),
  ST = path.resolve(process.argv[3]),
  {results} = JSON.parse(fs.readFileSync(path.join(OUT, 'times.json'), 'utf8')),
  {files} = JSON.parse(fs.readFileSync(path.join(ST, 'static.json'), 'utf8')),
  byName = new Map(files.map(f => [f.file, f]));

// vm counters per test file: the sum over its processes (the runner, the test process, any node child it starts).
const vmc = new Map();
for (const f of fs.existsSync(path.join(OUT, 'vm')) ? fs.readdirSync(path.join(OUT, 'vm')) : []) {
  const r = JSON.parse(fs.readFileSync(path.join(OUT, 'vm', f), 'utf8'));
  if (!r.file) continue;
  const k = path.basename(r.file);
  const a = vmc.get(k) || {procs: 0, contexts: 0, runs: 0, runChars: 0, reads: 0, readChars: 0, spawns: 0, readFiles: {}};
  a.procs++;
  for (const x of ['contexts', 'runs', 'runChars', 'reads', 'readChars', 'spawns']) a[x] += r[x];
  for (const [p, n] of Object.entries(r.readFiles)) a.readFiles[p] = (a.readFiles[p] || 0) + n;
  vmc.set(k, a);
}

const base = results.find(r => r.file === '(trivial baseline)'),
  rows = results
    .filter(r => r !== base)
    .map(r => {
      const b = path.basename(r.file),
        s = byName.get(b) || {},
        v = vmc.get(b) || {};
      const top = [...(r.top || [])].sort((x, y) => y.ms - x.ms);
      return {
        file: b,
        wall: r.wall,
        cpu: r.cpu,
        load: r.load,
        code: r.code,
        tests: r.tests,
        fail: r.fail,
        slow: !!s.slow,
        lines: s.lines,
        procs: v.procs || 0,
        contexts: v.contexts || 0,
        runMB: +((v.runChars || 0) / 1e6).toFixed(1),
        reads: v.reads || 0,
        readMB: +((v.readChars || 0) / 1e6).toFixed(1),
        spawns: v.spawns || 0,
        readFiles: v.readFiles || {},
        topTest: top[0] ? {name: top[0].name, s: +(top[0].ms / 1000).toFixed(2)} : null,
        top3s: +(top.slice(0, 3).reduce((a, t) => a + t.ms, 0) / 1000).toFixed(2),
        testsSum: +(top.reduce((a, t) => a + t.ms, 0) / 1000).toFixed(2),
      };
    });
fs.writeFileSync(path.join(OUT, 'joined.json'), JSON.stringify(rows, null, 1));

const sum = (L, k) => L.reduce((a, r) => a + r[k], 0),
  W = sum(rows, 'wall'),
  CPU = sum(rows, 'cpu'),
  fast = rows.filter(r => !r.slow),
  slow = rows.filter(r => r.slow),
  sorted = [...rows].sort((a, b) => b.wall - a.wall),
  pct = (x, t) => ((100 * x) / t).toFixed(1) + '%',
  q = (L, p) => {
    const s = L.map(r => r.wall).sort((a, b) => a - b);
    return s[Math.min(s.length - 1, Math.floor(p * s.length))];
  };
console.log(`node: baseline ${base.wall}s wall for a trivial file; ${rows.length} files; sum ${W.toFixed(0)}s wall, ${CPU.toFixed(0)}s cpu`);
console.log(`fast tier (not @slow): ${fast.length} files, ${sum(fast, 'wall').toFixed(0)}s wall; slow-tagged: ${slow.length} files, ${sum(slow, 'wall').toFixed(0)}s`);
console.log(`failures: ${rows.filter(r => r.code !== 0).map(r => r.file).join(' ') || 'none'}`);
console.log(`load average while timing: min ${Math.min(...rows.map(r => r.load))}, median ${rows.map(r => r.load).sort((a, b) => a - b)[rows.length >> 1]}, max ${Math.max(...rows.map(r => r.load))}`);
console.log(`per-file wall: median ${q(rows, 0.5)}s, p75 ${q(rows, 0.75)}s, p90 ${q(rows, 0.9)}s, p99 ${q(rows, 0.99)}s`);
for (const [a, b] of [[0, 1], [1, 2], [2, 5], [5, 10], [10, 30], [30, 1e9]]) {
  const L = rows.filter(r => r.wall >= a && r.wall < b);
  console.log(`  ${String(a).padStart(2)}-${b > 1e8 ? '' : b}s: ${String(L.length).padStart(3)} files, ${sum(L, 'wall').toFixed(0).padStart(5)}s (${pct(sum(L, 'wall'), W)}), ${sum(L, 'tests')} tests`);
}
let cum = 0;
console.log('\nthe 30 slowest files: wall, share, cum share, cpu, tests, slow, vm contexts, MB of code run, MB read, spawns, slowest test');
sorted.slice(0, 30).forEach((r, i) => {
  cum += r.wall;
  console.log(
    `${String(i + 1).padStart(2)} ${r.wall.toFixed(1).padStart(6)} ${pct(r.wall, W).padStart(6)} ${pct(cum, W).padStart(6)} ${r.cpu.toFixed(1).padStart(6)} ${String(r.tests).padStart(4)} ${r.slow ? 'S' : ' '} ${String(r.contexts).padStart(6)} ${String(r.runMB).padStart(6)} ${String(r.readMB).padStart(5)} ${String(r.spawns).padStart(4)}  ${r.file}  [${r.topTest ? r.topTest.s + 's ' + r.topTest.name.slice(0, 70) : ''}]`
  );
});
// Contexts: how many files build one per test or more, and the time of those files.
const many = rows.filter(r => r.contexts > r.tests && r.contexts >= 20);
console.log(
  `\nvm: ${rows.filter(r => r.contexts).length} files build a context; ${sum(rows, 'contexts')} contexts in all; ${many.length} files build more contexts than they have tests (>= 20), ${sum(many, 'wall').toFixed(0)}s wall`
);
[...many].sort((a, b) => b.contexts - a.contexts).slice(0, 15).forEach(r => console.log(`  ${String(r.contexts).padStart(6)} contexts ${String(r.runMB).padStart(6)} MB run ${String(r.tests).padStart(4)} tests ${r.wall.toFixed(1).padStart(6)}s  ${r.file}`));
const big = rows.filter(r => r.readMB >= 5);
console.log(`files reading >= 5 MB of repository files: ${big.length}, ${sum(big, 'wall').toFixed(0)}s wall`);
const rf = new Map();
for (const r of rows) for (const [p, n] of Object.entries(r.readFiles)) rf.set(p, (rf.get(p) || 0) + 1);
console.log('most-read repository files (by test files reading them):', [...rf.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([p, n]) => `${p} ${n}`).join(', '));
const sp = rows.filter(r => r.spawns);
console.log(`files that start child processes: ${sp.length}, ${sum(sp, 'spawns')} spawns, ${sum(sp, 'wall').toFixed(0)}s wall`);

// Fast-tier compositions: keep the files under a per-file cap; the wall time a 3-way parallel run would take
// (node --test's default concurrency on 4 cores is 3), from the sum of cpu over 3, floored by the longest file.
console.log('\nfast tier if it kept only files under a per-file cap (estimated parallel wall = max(cpu sum / 3, longest)):');
for (const cap of [0.5, 1, 1.5, 2, 3, 5, 10]) {
  const L = fast.filter(r => r.wall < cap);
  const est = Math.max(sum(L, 'cpu') / 3, Math.max(0, ...L.map(r => r.wall)));
  console.log(`  < ${cap}s: ${L.length} files, ${sum(L, 'tests')} tests, ${sum(L, 'lines')} lines, serial ${sum(L, 'wall').toFixed(0)}s, parallel ~${est.toFixed(0)}s`);
}
const est = L => Math.max(sum(L, 'cpu') / 3, Math.max(0, ...L.map(r => r.wall)));
console.log(`current fast tier: parallel estimate ~${est(fast).toFixed(0)}s; with --all ~${est(rows).toFixed(0)}s`);
console.log(`fixed cost: ${rows.length} processes x ${base.wall}s = ${(rows.length * base.wall).toFixed(0)}s serial`);

// The fast tier's own heaviest files, and where its time goes by cause.
const fs_ = [...fast].sort((a, b) => b.wall - a.wall),
  FW = sum(fast, 'wall');
let c2 = 0;
console.log(`\nfast tier: the 30 slowest of ${fast.length} files (${FW.toFixed(0)}s serial): wall, share, cum, cpu, tests, contexts, MB run, MB read, spawns`);
fs_.slice(0, 30).forEach((r, i) => {
  c2 += r.wall;
  console.log(
    `${String(i + 1).padStart(2)} ${r.wall.toFixed(1).padStart(6)} ${pct(r.wall, FW).padStart(6)} ${pct(c2, FW).padStart(6)} ${r.cpu.toFixed(1).padStart(6)} ${String(r.tests).padStart(4)} ${String(r.contexts).padStart(5)} ${String(r.runMB).padStart(6)} ${String(r.readMB).padStart(6)} ${String(r.spawns).padStart(5)}  ${r.file}  [${r.topTest ? r.topTest.s + 's ' + r.topTest.name.slice(0, 60) : ''}]`
  );
});
const idle = rows.filter(r => r.wall - r.cpu > 1);
console.log(
  `\nwaiting, not computing (wall - cpu > 1s): ${idle.length} files, ${sum(idle, 'wall').toFixed(0)}s wall, ${(sum(idle, 'wall') - sum(idle, 'cpu')).toFixed(0)}s idle:`,
  [...idle].sort((a, b) => b.wall - b.cpu - (a.wall - a.cpu)).slice(0, 10).map(r => `${r.file} ${(r.wall - r.cpu).toFixed(1)}s`).join(', ')
);
const spn = rows.filter(r => r.spawns >= 20).sort((a, b) => b.spawns - a.spawns);
console.log(`files with >= 20 child processes: ${spn.length}, ${sum(spn, 'wall').toFixed(0)}s wall:`, spn.slice(0, 15).map(r => `${r.file} ${r.spawns} (${r.wall.toFixed(0)}s)`).join(', '));
const perTest = rows.filter(r => !r.slow && r.contexts >= r.tests && r.contexts >= 10);
console.log(`fast-tier files with at least one vm context per test (>= 10): ${perTest.length}, ${sum(perTest, 'wall').toFixed(0)}s wall, ${sum(perTest, 'contexts')} contexts, ${sum(perTest, 'runMB').toFixed(0)} MB of code run`);
console.log(`fast tier reads ${fast.reduce((a, r) => a + r.readMB, 0).toFixed(0)} MB of repository files in all (each process reads its own copy)`);
