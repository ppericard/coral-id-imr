require('./slot.js').testGuard();
// The coral candidate pass's check (tools/judging_cand.py check): visual criteria only (Pierre, 2026-11-04 for the fish and
// the sea slugs; 2026-12-09 for the corals; judging/BRIEF.md "Visual criteria only"). The judge never says which genus a
// photo shows: a "genus" field or an "unsure": ["genus"] is refused, so an identity suggestion cannot come back; "aside"
// sets a photo aside on what is seen ("exclude" or "cmp"). The judging file and the candidates are made up in memory
// (check's load and cands are replaced): nothing real is written. Needs python3.
const test = require('node:test'),
  assert = require('node:assert'),
  path = require('path'),
  {execFileSync} = require('child_process');
const ROOT = path.join(__dirname, '..');

// check('Acropora') on photos {f: judgment}: the candidates c1-c3 of one observation, none live.
const check = photos =>
  JSON.parse(
    execFileSync(
      'python3',
      [
        '-c',
        `import sys, json; sys.path.insert(0, 'tools')
import judging_cand as JC
J = json.load(sys.stdin)
JC.load = lambda p, d=None: {'genus': 'Acropora', 'photos': J} if p == 'judging/cand/Acropora.json' else d
JC.cands = lambda n: [{'f': f, 'o': 'obs1'} for f in ('c1', 'c2', 'c3')]
JC.live = lambda o: []
E, W, j = JC.check('Acropora')
print(json.dumps(E))`
      ],
      {cwd: ROOT, encoding: 'utf8', input: JSON.stringify(photos)}
    )
  );
const ok = {view: 'wide', quality: 2, form: 'B'};
const base = {c1: {...ok, keep: 'best'}, c2: {...ok, keep: 'alt'}, c3: {...ok, keep: 'dup'}};

test('a visual judgment passes; a photo set aside with "aside", its doubt as "aside"', () => {
  assert.deepStrictEqual(check(base), []);
  assert.deepStrictEqual(check({...base, c2: {...ok, aside: 'exclude', unsure: ['aside'], note: 'A hand over a fifth of the frame'}}), []);
  assert.deepStrictEqual(check({...base, c3: {...ok, aside: 'cmp', note: 'A comparison plate'}}), []);
  assert.deepStrictEqual(check({...base, c2: {...ok, keep: 'alt', unsure: ['keep'], note: 'Another colony?'}}), []);
});

test('an identity judgement is refused: another genus, a doubt on the genus, a genus under "aside"', () => {
  const errs = over => check({...base, ...over}).join('\n');
  assert.match(
    errs({c2: {...ok, genus: 'Pachyseris', note: 'Looks like Pachyseris'}}),
    /"genus" is refused: the judge never judges which genus/
  );
  assert.match(errs({c2: {...ok, genus: 'exclude', note: 'A hand'}}), /"genus" is refused/);
  assert.match(errs({c2: {...ok, keep: 'alt', unsure: ['genus'], note: 'Genus not certain'}}), /unsure "genus" is refused/);
  assert.match(errs({c2: {...ok, aside: 'Pachyseris', note: 'Looks like Pachyseris'}}), /aside is "exclude" or "cmp"/);
  assert.match(errs({c2: {...ok, aside: 'exclude', keep: 'alt', note: 'A hand'}}), /omit "keep" when "aside" is set/);
});
