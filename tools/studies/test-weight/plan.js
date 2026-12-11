// The sums behind the plan of the test-weight review (REE-425): for each candidate step, its files, tests, lines and the
// serial seconds they take today (time_files.js), split fast tier / slow tier.
//   node tools/studies/test-weight/plan.js OUTDIR STATICDIR   (reads OUTDIR/joined.json, STATICDIR/static.json, classes.json)
const fs = require('fs'),
  path = require('path');
const OUT = path.resolve(process.argv[2]),
  ST = path.resolve(process.argv[3]),
  rows = JSON.parse(fs.readFileSync(path.join(OUT, 'joined.json'), 'utf8')),
  {files} = JSON.parse(fs.readFileSync(path.join(ST, 'static.json'), 'utf8')),
  cls = JSON.parse(fs.readFileSync(path.join(ST, 'classes.json'), 'utf8')),
  R = new Map(rows.map(r => [r.file, r])),
  S = new Map(files.map(f => [f.file, f]));

function show(name, list) {
  const L = [...new Set(list)].map(f => R.get(f)).filter(Boolean),
    s = k => L.reduce((a, r) => a + (r[k] || 0), 0),
    fast = L.filter(r => !r.slow);
  console.log(
    `${name}: ${L.length} files, ${s('tests')} tests, ${s('lines')} lines, ${s('wall').toFixed(0)}s serial (fast tier ${fast.reduce((a, r) => a + r.wall, 0).toFixed(0)}s, ${fast.length} files)`
  );
  return L;
}
const all = rows.map(r => r.file);
show('all', all);
show('slow-tagged', rows.filter(r => r.slow).map(r => r.file));
show('fast >= 5s', rows.filter(r => !r.slow && r.wall >= 5).map(r => r.file));
show('fast >= 10s', rows.filter(r => !r.slow && r.wall >= 10).map(r => r.file));
show('workflow (agents and CI tooling)', cls.workflow);
show('tools (content pipeline)', cls.tools);
show('fast, >= 20 child processes', rows.filter(r => !r.slow && r.spawns >= 20).map(r => r.file));
show('fast, waiting > 1s', rows.filter(r => !r.slow && r.wall - r.cpu > 1).map(r => r.file));
show('fast, a vm context per test or more (>= 10)', rows.filter(r => !r.slow && r.contexts >= r.tests && r.contexts >= 10).map(r => r.file));
show('fast, sub-1s files', rows.filter(r => !r.slow && r.wall < 1).map(r => r.file));
show('idswitch family', all.filter(f => /^idswitch/.test(f)));
show('idswitch sheet copies', ['idswitchsheet.test.js', 'idswitchfishsheet.test.js', 'idswitchcoralsheet.test.js']);
show('idswitch device copies', ['idswitch.test.js', 'idswitchfish.test.js', 'idswitchcoral.test.js', 'idswitchdevice.test.js']);
show('fish* family', all.filter(f => /^fish/.test(f)));
show('seaslug* family', all.filter(f => /^seaslug/.test(f)));
show('analysis* family', all.filter(f => /^analysis/.test(f)));
show('ree<N>* study files', all.filter(f => /^ree\d/.test(f)));
show('sheet one-off migrations (files)', ['accountrights.test.js', 'rightswrite.test.js', 'roleassign.test.js', 'codehash.test.js', 'playergroups.test.js', 'pagenames.test.js']);
// Tests named as a migration (any file), and those of the sheet's one-off migrations.
const mig = files.flatMap(f => f.per.filter(t => /migrat/i.test(t.name)).map(t => ({file: f.file, ...t})));
console.log(`tests named as a migration: ${mig.length} in ${new Set(mig.map(t => t.file)).size} files, ${mig.reduce((a, t) => a + t.lines, 0)} lines`);
const SHEETMIG = new Set(['accountrights.test.js', 'rightswrite.test.js', 'roleassign.test.js', 'codehash.test.js', 'playergroups.test.js', 'pagenames.test.js']);
const sm = mig.filter(t => SHEETMIG.has(t.file));
console.log(`  of the sheet's one-off migrations: ${sm.length} tests, ${sm.reduce((a, t) => a + t.lines, 0)} lines`);
// Pure source pins: tests and their lines (the time they take is negligible: they read text).
const pure = files.flatMap(f => f.per.filter(t => t.pure));
console.log(`pure source-pin tests: ${pure.length}, ${pure.reduce((a, t) => a + t.lines, 0)} lines`);
const pinned = files.flatMap(f => f.per.filter(t => t.pins));
console.log(`tests with at least one source pin: ${pinned.length}, ${pinned.reduce((a, t) => a + t.lines, 0)} lines`);
// Lines per test and per file.
const lpt = files.map(f => f.lines / Math.max(1, f.tests)).sort((a, b) => a - b);
console.log(`lines per test (per file): median ${lpt[lpt.length >> 1].toFixed(0)}, p90 ${lpt[Math.floor(lpt.length * 0.9)].toFixed(0)}`);
