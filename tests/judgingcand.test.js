require('./slot.js').testGuard();
// The coral candidate pass's check (tools/judging_cand.py check): visual criteria only (Pierre, 2026-11-04 for the fish and
// the sea slugs; 2026-12-09 for the corals; judging/BRIEF.md "Visual criteria only"). The judge never says which genus a
// photo shows: a "genus" field or an "unsure": ["genus"] is refused, so an identity suggestion cannot come back; "aside"
// sets a photo aside on what is seen ("exclude" or "cmp"). The judging file and the candidates are made up in memory
// (check's load and cands are replaced): nothing real is written. Needs python3.
const test = require('node:test'),
  assert = require('node:assert'),
  path = require('path'),
  {execFileSync, spawnSync} = require('child_process');
const ROOT = path.join(__dirname, '..');

// check('Acropora') on photos {f: judgment}: the candidates c1-c3 of one observation waiting, none live; `done` the ones
// of that observation judged and handled since (added, rejected or excluded), `backlog` the check's flag. Returns {E, W}.
const run = (photos, {done = [], backlog = false} = {}) =>
  JSON.parse(
    execFileSync(
      'python3',
      [
        '-c',
        `import sys, json; sys.path.insert(0, 'tools')
import judging_cand as JC
I = json.load(sys.stdin)
JC.load = lambda p, d=None: {'genus': 'Acropora', 'photos': I['photos']} if p == 'judging/cand/Acropora.json' else d
JC.cands = lambda n: [{'f': f, 'o': 'obs1'} for f in ('c1', 'c2', 'c3')]
JC.handled = lambda n: {f: {'f': f, 'o': 'obs1'} for f in I['done']}
JC.live = lambda o: []
E, W, j = JC.check('Acropora', I['backlog'])
print(json.dumps({'E': E, 'W': W}))`
      ],
      {cwd: ROOT, encoding: 'utf8', input: JSON.stringify({photos, done, backlog})}
    )
  );
const check = (photos, opts) => run(photos, opts).E;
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

// REE-537: a judged candidate added, rejected or excluded since stays in the file as history (the admin still reads its
// judgment in data/suggest.json "cand", and re-importing a genus replaces all of its candidates' entries), so it is no error;
// the observation's best may be among them.
test('a judgment of a candidate handled since is history: no error, and its best counts for its observation and view', () => {
  const h1 = 'acropora-cand-1',
    h2 = 'acropora-cand-2';
  // the best was added: the waiting ones left are an alt and a dup, and the observation's view still has its one best
  const waiting = {c1: {...ok, keep: 'alt'}, c2: {...ok, keep: 'dup'}, c3: {...ok, keep: 'dup'}};
  assert.deepStrictEqual(check({...waiting, [h1]: {...ok, keep: 'best'}}, {done: [h1]}), []);
  // a handled photo set aside or in another view does not stand for the best
  assert.match(check({...waiting, [h1]: {...ok, aside: 'exclude', note: 'A hand'}}, {done: [h1]}).join('\n'), /0 photos marked best/);
  assert.match(check({...waiting, [h1]: {...ok, view: 'macro', keep: 'best'}}, {done: [h1]}).join('\n'), /view wide: 0 photos marked best/);
  // two bests among the waiting and the handled ones is still an error
  assert.match(check({...base, [h1]: {...ok, keep: 'best'}}, {done: [h1]}).join('\n'), /2 photos marked best \(c1, acropora-cand-1\)/);
  // two bests among handled photos only (the waiting ones are set aside, so none is in the view) is an error too; handled
  // photos with no best at all are not (the best may have left the data)
  const aside = {...ok, aside: 'exclude', note: 'A hand'},
    only = {c1: aside, c2: aside, c3: aside};
  assert.match(
    check({...only, [h1]: {...ok, keep: 'best'}, [h2]: {...ok, keep: 'best'}}, {done: [h1, h2]}).join('\n'),
    /view wide: 2 photos marked best/
  );
  assert.deepStrictEqual(check({...only, [h1]: {...ok, keep: 'alt'}, [h2]: {...ok, keep: 'dup'}}, {done: [h1, h2]}), []);
  // the history is checked like the rest: a refused field in it is an error
  assert.match(
    check({...base, [h2]: {...ok, view: 'near', keep: 'alt'}, c1: {...ok, keep: 'best'}}, {done: [h2]}).join('\n'),
    /acropora-cand-2: view must be/
  );
  assert.match(check({...base, [h2]: {...ok, genus: 'Pachyseris', keep: 'alt'}}, {done: [h2]}).join('\n'), /"genus" is refused/);
});

test('an id that is neither a candidate of the genus nor shaped like its own candidates is a typo', () => {
  // acropora-cand-9: no record in the data now (moved to data/excluded.json, dropped once rejected, a share-alike photo
  // removed) but the genus's own id: history, nothing to count for
  assert.deepStrictEqual(check({...base, 'acropora-cand-9': {...ok, keep: 'best'}}), []);
  assert.deepStrictEqual(check({...base, 'acropora-x-9': {...ok, keep: 'alt'}}), []);
  const errs = check({...base, c4: {...ok, keep: 'alt'}, 'pachyseris-cand-9': {...ok, keep: 'alt'}}).join('\n');
  assert.match(errs, /Acropora\/c4: not a candidate of Acropora/);
  assert.match(errs, /Acropora\/pachyseris-cand-9: not a candidate of Acropora/);
});

test('candidates not judged yet: an error in a pass, a warning in the whole-genus check (--backlog)', () => {
  const part = {c1: {...ok, keep: 'best'}, c2: {...ok, keep: 'alt'}};
  assert.match(check(part).join('\n'), /1 candidate\(s\) not judged yet/);
  const r = run(part, {backlog: true});
  assert.deepStrictEqual(r.E, []);
  assert.match(r.W.join('\n'), /Acropora: 1 candidate\(s\) not judged yet, e\.g\. \['c3'\]/);
  // the backlog excuses no other error
  assert.match(check({...part, c2: {...ok, keep: 'best'}}, {backlog: true}).join('\n'), /2 photos marked best/);
});

test('--backlog goes with --check only: an import judges every candidate of its genus (usage error, nothing written)', () => {
  const r = spawnSync('python3', ['tools/judging_cand.py', '--backlog', 'Acropora'], {cwd: ROOT, encoding: 'utf8'});
  assert.strictEqual(r.status, 2, r.stdout.slice(-200) + r.stderr.slice(-200));
  assert.match(r.stderr, /--backlog goes with --check only/);
});

// The drift guard (REE-537): the whole-genus check was not in CI, and main reached about 1,900 errors. Checks runs it on every
// pull request and train; this runs it on the committed data, so a change to a judging file or to the candidates fails here too.
test('the whole-genus check of every genus passes on the committed data (the Checks workflow runs it too)', () => {
  const r = spawnSync('python3', ['tools/judging_cand.py', '--check', '--backlog'], {cwd: ROOT, encoding: 'utf8'});
  assert.strictEqual(
    r.status,
    0,
    r.stdout
      .split('\n')
      .filter(l => l.startsWith('ERROR'))
      .slice(0, 10)
      .join('\n') + r.stderr.slice(-200)
  );
  assert.match(r.stdout, /\d+ genus file\(s\) pass, 0 fail\./);
});
