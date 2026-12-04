require('./slot.js').testGuard();
// REE-306: the admin's growth-form agreement line counts only the forms Pierre set himself, not the ones the auto-sort wrote with
// the judging pass's own form (1,004 of the 1,015 `gf` entries on 2026-12-04), shows their count, and says when they are too few
// to read, against the level the auto-sort already holds the form field to (no threshold of its own).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const {AUTO, autoIdx, autoWroteForm, exactInterval, formAgreement} = require('../autosort.js');

const form = (cur, f) => autoWroteForm(autoIdx(cur)[f], cur.gf[f]);

test("a gf entry is the auto-sort's only with an applied add that logged the same letter", () => {
  const cur = {
    auto: {
      '2026-11-03': {
        w: 'aw2B', // applied add, form B logged
        p: 'aw2Mp', // the same with polyps out: the letter is what counts
        c: '?aw2B@t5a1kq', // a Check he answered: not applied, his own click
        u: '-aw2B', // undone by him
        o: 'aw2.', // the form field was off: nothing written for it
        r: 'r'
      }
    },
    gf: {w: 'B', p: 'M', c: 'B', u: 'B', o: 'B', r: 'B', n: 'B', ch: 'T'}
  };
  assert.strictEqual(form(cur, 'w'), true);
  assert.strictEqual(form(cur, 'p'), true);
  assert.strictEqual(form(cur, 'c'), false, 'a Check he answered');
  assert.strictEqual(form(cur, 'u'), false, 'an undone auto add');
  assert.strictEqual(form(cur, 'o'), false, 'the form field was off');
  assert.strictEqual(form(cur, 'r'), false, 'a rejection writes no form');
  assert.strictEqual(form(cur, 'n'), false, 'no log at all');
  // He changed the form the auto-sort wrote: his click.
  cur.gf.w = 'T';
  assert.strictEqual(form(cur, 'w'), false);
  // No entry, or no value: nothing the auto-sort wrote.
  assert.strictEqual(autoWroteForm(undefined, 'B'), false);
  assert.strictEqual(autoWroteForm(autoIdx(cur).w, ''), false);
});

test('the interval is the exact one the study reads, and the line says what it can conclude', () => {
  const [lo, hi] = exactInterval(5, 11);
  assert.ok(Math.abs(lo - 0.167) < 0.002 && Math.abs(hi - 0.766) < 0.002, `5 of 11: ${lo} ${hi}`);
  assert.deepStrictEqual(
    exactInterval(0, 4).map(x => +x.toFixed(3)),
    [0, 0.602]
  );
  assert.deepStrictEqual(
    exactInterval(4, 4).map(x => +x.toFixed(3)),
    [0.398, 1]
  );
  assert.strictEqual(exactInterval(0, 0), null);
  assert.strictEqual(formAgreement(0, 0).state, 'none');
  // Few forms: the interval holds the auto-sort's own level, so it cannot say.
  assert.strictEqual(formAgreement(3, 3).state, 'few');
  assert.strictEqual(formAgreement(9, 10).state, 'few');
  // Many: all of the interval on one side of that level.
  assert.strictEqual(formAgreement(975, 1015).state, 'high');
  assert.strictEqual(formAgreement(5, 11).state, 'low');
  assert.strictEqual(AUTO.min.form, 0.8, "the level is the auto-sort's, not a new one");
});

// admin.js `formAgree` on a stubbed draft: the auto-sort's forms are left out and counted apart.
const src = fs.readFileSync(path.join(__dirname, '..', 'admin.js'), 'utf8'),
  m = /function formAgree\(L\) \{[\s\S]*?\n\}\n/.exec(src);
const run = (cur, guess, photos) => {
  const fL = v => (v || '').replace(/[pn]/g, '');
  const f = new Function(
    'DRAFT',
    'AUTOF',
    'FUNSURE',
    'fL',
    'mineF',
    'aIdx',
    'autoWroteForm',
    'formAgreement',
    `${m[0]}; return formAgree;`
  )(
    cur,
    guess,
    new Set(),
    fL,
    p => (cur.gf || {})[p] || '',
    () => autoIdx(cur),
    autoWroteForm,
    formAgreement
  );
  return f(photos.map(p => ({f: p})));
};

test("formAgree counts the forms Pierre set, never the auto-sort's", () => {
  assert.ok(m, 'formAgree is in admin.js');
  const auto = {},
    gf = {},
    guess = {},
    photos = [];
  // 40 forms the auto-sort wrote with the pass's own form (it agrees with itself, by construction)...
  for (let i = 0; i < 40; i++) {
    const f = 'a' + i;
    auto[f] = 'aw2B';
    gf[f] = 'B';
    guess[f] = 'B';
    photos.push(f);
  }
  // ...and 4 of his own: 3 agree with the guess, 1 does not.
  [
    ['h0', 'B', 'B'],
    ['h1', 'T', 'T'],
    ['h2', 'Mp', 'M'],
    ['h3', 'S', 'B']
  ].forEach(([f, mine, g]) => {
    gf[f] = mine;
    guess[f] = g;
    photos.push(f);
  });
  const A = run({auto: {'2026-11-03': auto}, gf}, guess, photos);
  assert.deepStrictEqual([A.set, A.auto, A.both, A.ok], [4, 40, 4, 3]);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(A.M)), {B: {B: 1, S: 1}, T: {T: 1}, M: {M: 1}});
  assert.strictEqual(A.ag.state, 'few', '4 forms are too few to read');
  // Without the log (a draft the auto-sort never touched) every form is his.
  const B = run({gf}, guess, photos);
  assert.deepStrictEqual([B.set, B.auto, B.both, B.ok], [44, 0, 44, 43]);
});
