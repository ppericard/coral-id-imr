require('./slot.js').testGuard();
// Rule S1 for the admin's words: a label for an observation or a unit is the subject's own word, read from its record
// (core/subjects.js: `one`, `many`, `admin.obs`, `admin.cell`), never a coral or a fish literal written in the admin.
// Pierre, 2026-12-10: one code path for every subject, its words from the subject's data (docs/reviews/2026-12-10-coral-only-paths.md
// §1: Colony and observation are one concept, rule L3).
//   1. RECORD: every subject declares its words.
//   2. LABELS, counted per file as the S1 ratchet counts a proxy (tests/subject-neutral-admin.test.js): the places where a
//      word is written out. A count above the list is a new literal: read the subject's word instead. A count below means a
//      later lane of the study moved one: lower the number. A file not listed holds none. The listed ones are the coral-only
//      or tree-only builders and pages the study's lanes remove (§5), and the prose of the help texts, which describes each
//      subject's own page.
//   3. FORKS: the words that differed between two subjects for one concept, each now one text, never come back.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');

const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  SCOPE = fs
    .readdirSync(ROOT)
    .filter(f => /^admin.*\.js$/.test(f) || ['analysis.js', 'autosort.js'].includes(f))
    .sort();

// 2. The label sites. `what`: what the pattern finds.
const LABELS = [
  {
    name: 'a word handed over as a literal',
    re: /\b(?:one|many|obs|cell|word): '[^']*'/g,
    what: "a subject's unit or observation word written in a builder (S.one, S.many, S.admin.obs, S.admin.cell hold it)"
  },
  {
    name: 'a fallback word',
    re: /\|\| '(?:Colonies|Observations|genus|genera|family|families)'/g,
    what: 'a coral or fish word standing in when the record has none (every record declares its words)'
  },
  {
    name: 'a coral or fish label',
    re: /(?:'|<th[^>]*>|<h3>)(?:Colonies|Observations|Genus|Genera|Family|Families)(?:'|<\/th>|<\/h3>)/g,
    what: 'a column, a title or a chip written in one subject’s word (the help texts, prose of each subject’s own page, are not labels)'
  }
];
// The counts today: label -> file -> occurrences on non-comment lines.
// What is left, by the lane of docs/reviews/2026-12-10-coral-only-paths.md §5 that removes it: the species rank's word in
// the tree builder (step 2, T1: the ranks come from the subject's data); the tree subjects' Coverage and Rights level
// switches (steps 5, V1 and V4: rows by rank from data); Analyses' tables, the heatmap's rank switch and Taxa's column (steps
// 10, A1-A6, and 7, S7).
const COUNTS = {
  'a word handed over as a literal': {'admin.js': 1},
  'a fallback word': {},
  'a coral or fish label': {'admin-analyses.js': 7, 'admin-heatmap.js': 2, 'admin-taxa.js': 1, 'admin.js': 10}
};

// 3. The forks the words of REE-450 removed, by what each said.
const FORKS = [
  [/✓ Done|data-tdone/, "the corals' own Done button (TILE_DONE is every registry's)"],
  [/of cells already full/, "the corals' own words for the Candidates chip (fullWords is every subject's)"],
  [/'learn\.sheet': S\.sheets \?/, 'a sheets page name written per subject (sheetsLabel reads the sheet ranks)'],
  [/\.filter\(\(\[k\]\) => k\.startsWith\(ASUBJ\.pv\)\)/, "the Journey's pages told by a prefix the corals do not have (jPagesOf)"]
];

const skip = line => /^\s*(\/\/|\/?\*)/.test(line);
function count(src, re) {
  let n = 0;
  for (const line of src.split('\n')) if (!skip(line)) n += (line.match(re) || []).length;
  return n;
}
function counts(labels, files, src) {
  const out = {};
  for (const {name, re} of labels)
    for (const f of files) {
      const n = count(src(f), re);
      if (n) (out[name] = out[name] || {})[f] = n;
    }
  return out;
}
function ratchet(listed, actual) {
  const bad = [];
  for (const k of new Set([...Object.keys(listed), ...Object.keys(actual)])) {
    const l = listed[k] || {},
      a = actual[k] || {};
    for (const f of new Set([...Object.keys(l), ...Object.keys(a)])) {
      const had = l[f] || 0,
        has = a[f] || 0;
      if (has > had)
        bad.push(
          `${f}: "${k}" ${has}, listed ${had}: a new literal (rule S1): read the subject's word (SUBJECTS one, many, admin obs, cell)`
        );
      if (has < had) bad.push(`${f}: "${k}" is down to ${has}, listed ${had}: lower its count in COUNTS (the list only shrinks)`);
    }
  }
  return bad;
}

const {SUBJECTS} = require('../core.js');

test('every subject declares the words its admin labels read', () => {
  assert.ok(SUBJECTS.length >= 3);
  for (const S of SUBJECTS) {
    assert.ok(S.one && S.many, `${S.id}: one, many`);
    assert.ok(S.admin && S.admin.obs && S.admin.cell, `${S.id}: admin.obs (its word for an observation), admin.cell`);
  }
  // a colony is an observation (rule L3): the corals declare their word in their record like the others, and it is the same
  // word, so Photo stats › Overview reads alike on every side; changing it is one word here and in each record
  assert.ok(SUBJECTS.every(S => S.admin.obs === 'Observations'));
  assert.notStrictEqual(SUBJECTS.find(S => !S.sheets).admin.cell, SUBJECTS.find(S => S.sheets).admin.cell, 'what a cap counts differs');
});

test('no admin label for observations or units is a coral or fish literal outside the subject records', () => {
  assert.ok(SCOPE.includes('admin.js') && SCOPE.includes('admin-fish.js') && SCOPE.length > 10, SCOPE.join());
  assert.deepStrictEqual(ratchet(COUNTS, counts(LABELS, SCOPE, read)), []);
  for (const l of LABELS) assert.ok(l.what && COUNTS[l.name], `${l.name}: what it is, its counts`);
});

test('the words that differed between two subjects for one concept stay one', () => {
  for (const f of SCOPE) {
    const src = read(f);
    for (const [re, why] of FORKS) assert.ok(!re.test(src), `${f}: ${why}`);
  }
});

test('the label checks catch what they are for (planted cases)', () => {
  const L = {name: 'a coral or fish label', re: LABELS[2].re},
    W = {name: 'a word handed over as a literal', re: LABELS[0].re},
    F = {name: 'a fallback word', re: LABELS[1].re};
  assert.deepStrictEqual(
    counts([L], ['a.js'], () => "th('n', 'Genus')\n<th>Family</th>"),
    {[L.name]: {'a.js': 2}}
  );
  assert.deepStrictEqual(
    counts([L], ['a.js'], () => "// 'Genus'\n * <th>Family</th>"),
    {},
    'a comment may name anything'
  );
  assert.deepStrictEqual(
    counts([L], ['a.js'], () => 'const x = S.many; `${S.admin.obs}`;'),
    {},
    "the subject's word is no literal"
  );
  assert.deepStrictEqual(
    counts([W], ['a.js'], () => "return {one: 'genus', many: 'genera', obs: 'Colonies'};"),
    {[W.name]: {'a.js': 3}}
  );
  assert.deepStrictEqual(
    counts([F], ['a.js'], () => "h3(S.admin.obs || 'Colonies')"),
    {[F.name]: {'a.js': 1}}
  );
  assert.match(ratchet({}, {x: {'a.js': 1}}).join(), /"x" 1, listed 0: a new literal/);
  assert.match(ratchet({x: {'a.js': 2}}, {x: {'a.js': 1}}).join(), /down to 1, listed 2/);
  assert.deepStrictEqual(ratchet({x: {'a.js': 2}}, {x: {'a.js': 2}}), []);
});
