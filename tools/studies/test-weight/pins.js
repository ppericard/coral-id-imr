// Lists from static.js's output (REE-425): the files with the most source-text pins, the tests whose every assertion reads
// source text (pure pins), the files with the most block() cuts, and the vm-context key sets shared by several files.
//   node tools/studies/test-weight/pins.js OUTDIR   (reads OUTDIR/static.json)
const fs = require('fs'),
  path = require('path');
const OUT = path.resolve(process.argv[2] || '.'),
  {files, ctxSets} = JSON.parse(fs.readFileSync(path.join(OUT, 'static.json'), 'utf8'));

console.log('files by source pins (pins, tests with a pin, pure-pin tests, tests, lines):');
for (const f of [...files].sort((a, b) => b.pinCount - a.pinCount).slice(0, 20))
  console.log(`${String(f.pinCount).padStart(5)} ${String(f.pinTests).padStart(4)} ${String(f.pureTests).padStart(4)} ${String(f.tests).padStart(4)} ${String(f.lines).padStart(6)}  ${f.file}`);

console.log('\npure-pin tests (every assertion on source text, no app code run), a sample of 25:');
const pure = files.flatMap(f => f.per.filter(t => t.pure).map(t => ({file: f.file, ...t})));
console.log(`count ${pure.length}, lines ${pure.reduce((a, t) => a + t.lines, 0)}`);
pure.filter((t, i) => i % Math.max(1, Math.floor(pure.length / 25)) === 0).slice(0, 25).forEach(t => console.log(`  ${t.file}\t${t.name.slice(0, 150)}`));

console.log('\nfiles by block() cuts (cuts, tests, lines):');
for (const f of [...files].sort((a, b) => b.blockCuts - a.blockCuts).slice(0, 15))
  console.log(`${String(f.blockCuts).padStart(4)} ${String(f.tests).padStart(4)} ${String(f.lines).padStart(6)}  ${f.file}`);

// What each file tests, by the files it names: the app (root files, core, proto/, the sheet script and its parts), the
// content pipeline (tools that build the app's data), or only the agents' and CI's tooling (tools/ for the workflow,
// .github, docs) with no app file.
const APP = /^(\.\.\/|\/)?(?!tools\/|tests\/|docs\/|\.github\/)[\w-]+\.(js|css|html)$|^(\.\.\/|\/)?(core|proto)\/|^(\.\.\/|\/)?tools\/sync\//,
  WORKFLOW = /(brief|queue|train|slot|guard|codex|agent|outside_prs|docs|hooks|checkin|mode|instr_log|stack|prettier|ci|workflow|labels|status|linear)/i;
const cls = {app: [], tools: [], workflow: []};
for (const f of files) {
  if (f.srcFiles.some(n => APP.test(n))) cls.app.push(f);
  else if (WORKFLOW.test(f.file) || f.srcFiles.some(n => /^(\.\.\/)?(\.github|docs)\/|tools\/(brief|queue|train|guard|mode|instr_log)/.test(n))) cls.workflow.push(f);
  else cls.tools.push(f);
}
console.log('\nwhat the files test (by the files they name; a pattern, see the review):');
for (const [k, L] of Object.entries(cls))
  console.log(`  ${k}: ${L.length} files, ${L.reduce((a, f) => a + f.tests, 0)} tests, ${L.reduce((a, f) => a + f.lines, 0)} lines`);
console.log('  workflow files:', cls.workflow.map(f => f.file).join(' '));
fs.writeFileSync(path.join(OUT, 'classes.json'), JSON.stringify(Object.fromEntries(Object.entries(cls).map(([k, L]) => [k, L.map(f => f.file)]))));

// Context key sets: how many files list the same core globals by hand.
const sig = new Map();
for (const c of ctxSets) {
  const k = c.keys.filter(x => !x.startsWith('...')).sort().join(',');
  if (!sig.has(k)) sig.set(k, []);
  sig.get(k).push(c.file);
}
console.log(`\ncontext literals: ${ctxSets.length} files, ${sig.size} distinct key sets; key sets shared by 2+ files:`);
for (const [k, fs_] of [...sig.entries()].filter(([, v]) => v.length > 1).sort((a, b) => b[1].length - a[1].length).slice(0, 15))
  console.log(`  ${fs_.length} files: {${k.slice(0, 160)}}  ${fs_.slice(0, 6).join(' ')}`);
const sizes = ctxSets.map(c => c.keys.length).sort((a, b) => a - b);
console.log(`keys per file: median ${sizes[sizes.length >> 1]}, max ${sizes[sizes.length - 1]}, total ${sizes.reduce((a, b) => a + b, 0)}`);
// Core names: keys that core.js exports, listed by hand instead of spread from it.
const C = require(path.join(__dirname, '..', '..', '..', 'core.js')),
  coreNames = new Set(Object.keys(C));
const coreHand = ctxSets.map(c => ({file: c.file, n: c.keys.filter(k => coreNames.has(k)).length, spread: c.keys.some(k => k.startsWith('...'))}));
console.log(
  `files whose context lists core.js exports one by one: ${coreHand.filter(x => x.n >= 1).length} (>= 5 names: ${coreHand.filter(x => x.n >= 5).length}); core names listed in all: ${coreHand.reduce((a, x) => a + x.n, 0)}`
);
console.log(`files that spread an object into the context (...C, ...ctx): ${coreHand.filter(x => x.spread).length}`);
