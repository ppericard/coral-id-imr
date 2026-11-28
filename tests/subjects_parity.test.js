require('./slot.js').testGuard();
// Rule S1 (docs/rules/subjects.md), checked where it broke: a per-subject value or target that exists for one or two
// subjects but not for all three, unless the difference is declared below with its reason. It broke three times (the
// REE-297 joint reading, point A1; Pierre, 2026-11-29 06:27: «le test plutôt que la reformulation»): an ease weight set
// for the fish only (REE-267), a speed target and its budget set for the fish only (REE-274), one photo per observation
// for the sea slugs with no declaration (REE-270). tests/subject-neutral.test.js keeps a subject's name and its tests out
// of the engine and lists the SUBJECTS fields that are `true` for one subject (FLAGS); it cannot see a number, which is
// what the first two were. This file reads the numbers and the budget:
//   1. NUMBERS: every number in a SUBJECTS entry (core.js), at any depth, outside arrays, that is set for some subjects and
//      not for all of them is listed in DIFFERENCES, with the subjects that have it, its reason and where the reason is
//      written (`src`, a file that still says `says`). Only presence is compared, not the values: a number every subject
//      sets may differ (calib.pool), and its reason sits beside it in core.js. A field of `admin` that exactly one subject
//      sets and that FLAGS in tests/subject-neutral.test.js lists is declared there, not here. calib.ease is the number
//      S1 broke on: it is declared per field, never as the whole of `calib`, so a subject that sets its own is caught.
//   2. THE BUDGET: tools/answercost-budget.json holds the same states, and the same counts in each, for every subject of
//      SUBJECTS; a subject missing one is listed in ABSENT_FROM_BUDGET with its reason (none today). That the tool's own
//      subject list is the SUBJECTS list is held in tests/answercost.test.js (the only test that may load the tool).
// A difference is the integrator's call when it is easy to correct; one that touches players' progress or the data format
// goes to Pierre (S1). The planted cases at the end prove each check bites.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');

const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  {SUBJECTS} = require('../core.js'),
  IDS = SUBJECTS.map(S => S.id),
  BUDGET = JSON.parse(read('tools/answercost-budget.json')),
  NEUTRAL = 'tests/subject-neutral.test.js';

// The differences that exist today: [path (a field, or a group of fields: a path and what is under it), the subjects that
// set it, why, where the reason is written, a phrase that file still says]. Each reason was written where it is cited
// before this list; none is a new decision (REE-297 A1). A new entry is an exception: S1 says who decides it.
const LEARNING = 'docs/LEARNING.md',
  D4 = 'docs/rules/sheet.md',
  CALIB_WHY =
    'the draw calibration of photos that carry a judged ease and a reference level (fish and sea slugs); the corals read the shared CALIB default, their photos carry no judged ease';
const DIFFERENCES = [
  {path: 'calib.ref', has: ['fish', 'seaslug'], why: CALIB_WHY, src: LEARNING, says: "The corals' photos carry no judged ease"},
  {path: 'calib.early', has: ['fish', 'seaslug'], why: CALIB_WHY, src: LEARNING, says: "The corals' photos carry no judged ease"},
  {path: 'calib.u', has: ['fish', 'seaslug'], why: CALIB_WHY, src: LEARNING, says: "The corals' photos carry no judged ease"},
  {path: 'calib.pool', has: ['fish', 'seaslug'], why: CALIB_WHY, src: LEARNING, says: "The corals' photos carry no judged ease"},
  {
    path: 'score',
    has: ['fish'],
    why: "the global score tree of a subject with a species unit; the sea slugs have no score tree and no species unit (their headline is the genera's mean), the corals are a flat list",
    src: 'docs/decisions/2026-11-18-seaslug-achievements-high.md',
    says: 'the sea slugs have no score tree and no species unit'
  },
  {
    path: 'gate',
    has: ['fish', 'seaslug'],
    why: "circle 3's threshold, for the subjects that have circles; the corals are a flat list with none",
    src: 'core.js',
    says: 'The circle thresholds of the tree subjects'
  },
  {
    path: 'stats',
    has: ['fish', 'seaslug'],
    why: "the sheet script version from which the app reads this subject's own pooled statistics (rule D4); the corals' are the plain ?stats=1 reply, no gate",
    src: D4,
    says: 'The app never gets ahead of the sheet script'
  },
  {
    path: 'sheet',
    has: ['seaslug'],
    why: 'the sheet script version that knows the subject (rule D4); a version gate exists only where a script version was needed',
    src: D4,
    says: 'The app never gets ahead of the sheet script'
  },
  {
    path: 'replayed.sheet',
    has: ['seaslug'],
    why: "the sheet script version that replays the sea slugs' progress (rule D4)",
    src: D4,
    says: 'The app never gets ahead of the sheet script'
  },
  {
    path: 'boardSheet',
    has: ['seaslug'],
    why: "the sheet script version that serves the sea slugs' leaderboard (rule D4)",
    src: D4,
    says: 'The app never gets ahead of the sheet script'
  }
];
// A subject that lacks a state or a count of the budget, with its reason: [subject, the state or count (as budgetItems
// writes it), why]. None today (REE-274: every subject at every history, comeback included).
const ABSENT_FROM_BUDGET = [];

// The checks, pure, so the planted cases below prove that each one bites.
// A number's path in a SUBJECTS entry: every key down to a number, through plain objects only (an array, a function or a
// string is not read: a list of slots or of versions is content, not a per-subject number).
const leaves = (o, p = '') =>
  Object.entries(o || {}).flatMap(([k, v]) => {
    const q = p ? p + '.' + k : k;
    return typeof v === 'number' ? [q] : v && typeof v === 'object' && !Array.isArray(v) ? leaves(v, q) : [];
  });
const covers = (d, p) => p === d.path || p.startsWith(d.path + '.'),
  same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
function unevenNumbers(subjects, declared, flagged = [], files = () => '') {
  const ids = subjects.map(S => S.id),
    at = new Map(),
    used = new Set(),
    bad = [];
  for (const S of subjects) for (const p of leaves(S)) at.set(p, [...(at.get(p) || []), S.id]);
  for (const [p, has] of at) {
    if (has.length === ids.length) continue;
    const d = declared.find(d => covers(d, p));
    if (!d) {
      if (has.length === 1 && flagged.some(f => covers({path: f}, p))) continue; // listed in FLAGS (subject-neutral.test.js)
      bad.push(
        `${p} is set for ${has.join(' and ')} only, not for ${ids.filter(i => !has.includes(i)).join(' or ')}: give it to every subject, or declare it in DIFFERENCES with its reason (rule S1)`
      );
      continue;
    }
    used.add(d);
    if (!same(has, d.has)) bad.push(`${p}: declared for ${d.has.join(' and ')}, but set for ${has.join(' and ')}: update DIFFERENCES`);
  }
  for (const d of declared) {
    if (!d.why || !d.src || !d.says) bad.push(`the difference ${d.path} gives no reason, or no place where it is written`);
    else if (!files(d.src).includes(d.says)) bad.push(`the difference ${d.path}: ${d.src} no longer says "${d.says}"`);
    if (d.has.some(i => !ids.includes(i))) bad.push(`the difference ${d.path} names a subject that is gone`);
    if (!used.has(d)) bad.push(`stale difference: no number under ${d.path} is set for some subjects only any more: drop it`);
  }
  return bad;
}
// Items (a state, a count) each subject holds: every subject of ids holds every item that any subject holds, unless its
// absence is declared [subject, item, why]; a subject outside ids, and a declared absence that no longer exists, fail.
function unevenCoverage(held, ids, absent = []) {
  const all = new Set(Object.values(held).flatMap(s => [...s])),
    bad = [];
  for (const s of Object.keys(held)) if (!ids.includes(s)) bad.push(`the budget holds "${s}", which is no subject of SUBJECTS`);
  for (const i of ids)
    for (const item of [...all].sort())
      if (!(held[i] || new Set()).has(item) && !absent.some(([s, x, why]) => s === i && x === item && why))
        bad.push(
          `${i} has no ${item}, which another subject has: measure it, or declare its absence in ABSENT_FROM_BUDGET with its reason (rule S1)`
        );
  for (const [s, x, why] of absent)
    if (!why || (held[s] || new Set()).has(x) || !ids.includes(s) || !all.has(x))
      bad.push(`stale or reasonless absence ${s} ${x}: drop it from ABSENT_FROM_BUDGET`);
  return bad;
}
// The budget's states ('fish:500', 'coral:3000:back') by subject, each state and each of its counts an item.
function budgetItems(states) {
  const held = {};
  for (const [name, counts] of Object.entries(states)) {
    const m = /^([a-z]+):(\d+(?::back)?)$/.exec(name);
    assert.ok(m, `the budget's state ${name} is not subject:answers[:back]`);
    held[m[1]] = held[m[1]] || new Set();
    held[m[1]].add(m[2]);
    for (const k of Object.keys(counts)) held[m[1]].add(`${m[2]} ${k}`);
  }
  return held;
}
// The SUBJECTS fields that tests/subject-neutral.test.js declares true for one subject (its FLAGS), read from the file.
// (A text read, not a cut of source to run: the list's first column, and the test below fails if the list moved.)
const neutral = read(NEUTRAL),
  flagsAt = neutral.indexOf('const FLAGS = ['),
  flagsEnd = neutral.indexOf('\n];', flagsAt),
  flagged = [...neutral.slice(flagsAt, flagsEnd).matchAll(/\[\s*'([\w.]+)',/g)].map(m => m[1]);

test('rule S1: a number set for some subjects only is declared, with its reason', () => {
  assert.ok(flagsAt > 0 && flagsEnd > flagsAt, `${NEUTRAL}: its FLAGS list moved`);
  assert.ok(IDS.length >= 3 && flagged.includes('admin.target') && flagged.includes('flat'), JSON.stringify([IDS, flagged]));
  assert.ok(SUBJECTS.flatMap(S => leaves(S)).includes('calib.ref'), 'numbers read from SUBJECTS');
  assert.deepStrictEqual(unevenNumbers(SUBJECTS, DIFFERENCES, flagged, read), []);
});

test('rule S1: the answer-cost budget holds every state and count for every subject', () => {
  const held = budgetItems(BUDGET.states);
  assert.ok(Object.keys(held).length >= 3 && [...held.coral].length > 6, JSON.stringify(Object.keys(held)));
  assert.deepStrictEqual(unevenCoverage(held, IDS, ABSENT_FROM_BUDGET), []);
});

test('rule S1: the checks catch what they are for (planted cases)', () => {
  const subj = (...x) => x.map((s, i) => ({id: 'abc'[i], ...s})),
    why = {why: 'a reason', src: 'f.md', says: 'x'},
    files = () => 'it says x',
    run = (S, d = [], f = []) => unevenNumbers(S, d, f, files).join('\n');
  // REE-267: an ease weight set for one subject only; a number set for two of three; the same for three passes
  assert.match(run(subj({calib: {ease: 0.3}}, {}, {})), /calib\.ease is set for a only, not for b or c/);
  assert.match(run(subj({calib: {ref: 3}}, {calib: {ref: 3}}, {})), /calib\.ref is set for a and b only, not for c/);
  assert.strictEqual(run(subj({calib: {ease: 0.3}}, {calib: {ease: 0.5}}, {calib: {ease: 0.4}})), '');
  // REE-270's kind: a limit per subject nested in another part of the entry, an Infinity, a 0
  assert.match(run(subj({}, {}, {intake: {perObservation: 1}})), /intake\.perObservation is set for c only/);
  assert.match(run(subj({admin: {target: Infinity}}, {}, {})), /admin\.target is set for a only/);
  assert.match(run(subj({n: 0}, {n: 0}, {})), /n is set for a and b only/);
  // what is not a per-subject number: a flag, a string, an array, a function, all three the same
  assert.strictEqual(run(subj({f: true, s: 'x', l: [1, 2], g: () => 1}, {}, {})), '');
  // a declaration, for the exact subjects, by a field or by the group it belongs to
  assert.strictEqual(run(subj({calib: {ease: 0.3}}, {}, {}), [{path: 'calib.ease', has: ['a'], ...why}]), '');
  assert.strictEqual(run(subj({score: {a: 1, b: 2}}, {}, {}), [{path: 'score', has: ['a'], ...why}]), '');
  assert.strictEqual(run(subj({calib: {ref: 3}}, {}, {}), [{path: 'calib.ref', has: ['a'], ...why}]), '');
  //   ... but not for the whole of a group that also holds another field: calib.ease stays caught
  assert.match(run(subj({calib: {ref: 3, ease: 0.3}}, {}, {}), [{path: 'calib.ref', has: ['a'], ...why}]), /calib\.ease is set for a only/);
  //   ... a second subject that takes the number, or one that drops it, makes the declaration wrong
  assert.match(run(subj({n: 1}, {n: 1}, {}), [{path: 'n', has: ['a'], ...why}]), /n: declared for a, but set for a and b/);
  // a declaration with no reason, with no place, with a place that no longer says it, for a subject that is gone, stale
  assert.match(run(subj({n: 1}, {}, {}), [{path: 'n', has: ['a'], why: '', src: 'f.md', says: 'x'}]), /gives no reason/);
  assert.match(run(subj({n: 1}, {}, {}), [{path: 'n', has: ['a'], why: 'r'}]), /no place where it is written/);
  assert.match(
    unevenNumbers(subj({n: 1}, {}, {}), [{path: 'n', has: ['a'], ...why}], [], () => 'changed').join(),
    /f\.md no longer says "x"/
  );
  assert.match(run(subj({n: 1}, {}, {}), [{path: 'n', has: ['a', 'z'], ...why}]), /subject that is gone/);
  assert.match(run(subj({n: 1}, {n: 1}, {n: 1}), [{path: 'n', has: ['a'], ...why}]), /stale difference/);
  assert.match(run(subj({}, {}, {}), [{path: 'n', has: ['a'], ...why}]), /stale difference/);
  // a field of admin that tests/subject-neutral.test.js FLAGS lists is declared there, for one subject only
  assert.strictEqual(run(subj({admin: {target: 12}}, {}, {}), [], ['admin.target']), '');
  assert.match(run(subj({admin: {target: 12}}, {admin: {target: 12}}, {}), [], ['admin.target']), /admin\.target is set for a and b only/);
  // REE-274: a state or a count measured for two subjects of three
  const three = ['a', 'b', 'c'],
    cov = (held, absent) =>
      unevenCoverage(Object.fromEntries(Object.entries(held).map(([k, v]) => [k, new Set(v)])), three, absent).join('\n');
  assert.match(cov({a: ['50'], b: ['50'], c: []}), /c has no 50, which another subject has/);
  assert.match(cov({a: ['50', '500'], b: ['50', '500'], c: ['50']}), /c has no 500/);
  assert.match(cov({a: ['50 namedCalls'], b: ['50 namedCalls'], c: ['50']}), /c has no 50 namedCalls/);
  assert.match(cov({a: ['50'], b: ['50']}), /c has no 50/);
  assert.strictEqual(cov({a: ['50'], b: ['50'], c: ['50']}), '');
  assert.match(cov({a: ['50'], b: ['50'], c: ['50'], d: ['50']}), /"d", which is no subject/);
  //   ... declared absence: the reason, the subject and the state, still missing
  assert.strictEqual(cov({a: ['50'], b: ['50'], c: []}, [['c', '50', 'why']]), '');
  assert.match(cov({a: ['50'], b: ['50'], c: []}, [['c', '50', '']]), /c has no 50/);
  assert.match(cov({a: ['50'], b: ['50'], c: ['50']}, [['c', '50', 'why']]), /stale or reasonless absence c 50/);
  assert.match(
    cov({a: ['50'], b: ['50'], c: []}, [
      ['c', '50', 'why'],
      ['c', '9', 'why']
    ]),
    /stale or reasonless absence c 9/
  );
  // the budget's own keys
  assert.deepStrictEqual(budgetItems({'fish:50': {x: 1}, 'fish:50:back': {x: 1}}).fish, new Set(['50', '50 x', '50:back', '50:back x']));
  assert.throws(() => budgetItems({'fish-50': {}}), /not subject:answers/);
});
