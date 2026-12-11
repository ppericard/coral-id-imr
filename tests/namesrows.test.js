require('./slot.js').testGuard();
// The What I learn card's names rows (app.js learnRows, rowOn, autoOf, learnSet; progress.js learnCard; core.js
// mergeUsers; Pierre, 2026-11-18, Q396, Q400 D, Q401 A, Q402 A, Q404 A): each names row on or off, both off leaving the
// families; "I'm at IMR" means both. A record no switch was tapped on reads as it plays (its pool unchanged); the card's
// Off stops the units a set brings by itself (the species), a card's "Not now" does not, and the IMR genera of an IMR
// player stay either way (the sci set's keep, tests/scigenera.test.js); a row turned on comes at the usual threshold
// (no sciH). The rows are declared per subject in one place (rule S1).
// node --test tests/namesrows.test.js
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  block = require('./block.js'),
  C = require('../core.js');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const APP = read('app.js'),
  PROG = read('progress.js');
// The fish's names step as app.js declares it (UNITS fish namesStep).
const NAMES = JSON.parse(
  JSON.stringify(
    vm.runInNewContext(
      '({' + block(APP, '    namesStep: {\n      q:', "    // The What I learn card's names rows", {file: 'app.js'}) + '})',
      {ORG: C.ORG}
    ).namesStep
  )
);

// autoOf, learnRows, rowOn, learnSet, the names step and bonusList as app.js has them, on stub sets: sci (offered, auto the
// IMR genera for an IMR player, kept as the real set declares), sp (auto only, the common-name species).
function run({imr = false, q = {}, sp = true} = {}) {
  const ctx = {
    Q: {...q},
    saved: 0,
    imr,
    SUBJ: {id: 'fish'},
    imrNow: () => ctx.imr,
    saveQ: () => ctx.saved++,
    esc: s => String(s),
    SETS: () => ctx.S,
    bonusSet(on, k) {
      ctx.Q[k] = !!on;
      ctx.Q[k + 'T'] = 1;
      ctx.saved++;
    }
  };
  ctx.S = [
    {k: 'sci', keep: true, units: () => ['g:Acanthurus'], auto: () => (ctx.imr ? ['g:Heniochus'] : [])},
    {k: 'sp', units: () => [], auto: () => ['s:one']}
  ];
  ctx.UNITS = {
    fish: {
      namesStep: NAMES,
      learn: [
        {k: 'sp', name: 'Common names', when: () => sp, self: () => true, line: () => ''},
        {
          k: 'sci',
          name: 'Scientific names',
          self: () => ctx.imr,
          line: () => 'every genus',
          part: () => 'the IMR genera only',
          off: () => (ctx.imr ? 'Off, but the IMR genera stay.' : '')
        }
      ]
    }
  };
  vm.createContext(ctx);
  vm.runInContext(
    [
      block(APP, 'const namesDecl = ', '\n', {through: 1, file: 'app.js'}),
      block(APP, 'const namesKeys = ', '\n', {through: 1, file: 'app.js'}),
      block(APP, 'const namesFresh = ', '\n', {through: 1, file: 'app.js'}),
      block(APP, 'function namesAsk() {', '\n}\n', {through: 1, file: 'app.js'}),
      block(APP, 'function namesAnswer(ticked = []) {', '\n}\n', {through: 1, file: 'app.js'}),
      block(APP, 'const namesOptsHtml = ', '</div>`;\n', {through: 1, file: 'app.js'}),
      'this.namesAsk = namesAsk; this.namesAnswer = namesAnswer; this.namesOptsHtml = namesOptsHtml;',
      // a set's auto and units, views of the state version (app.js setAuto, setUnits): their computations here
      block(APP, 'const setAuto = ', '\n', {through: 1, file: 'app.js'}),
      block(APP, 'const setUnits = ', '\n', {through: 1, file: 'app.js'}),
      block(APP, 'const autoOf = ', '\n', {through: 1, file: 'app.js'}),
      block(APP, 'const learnRows = ', '\n', {through: 1, file: 'app.js'}),
      block(APP, 'const rowOn = ', '\n', {through: 1, file: 'app.js'}),
      block(APP, 'const rowState = ', '\n', {through: 1, file: 'app.js'}),
      block(APP, 'const rowOffLine = ', '\n', {through: 1, file: 'app.js'}),
      block(APP, 'function learnSet(k, on) {', '\n}\n', {through: 1, file: 'app.js'}),
      block(APP, 'const bonusCalc = ', '\n', {through: 1, file: 'app.js'}),
      'const bonusList = bonusCalc;', // the view of the state version (app.js stateView): its computation here
      'this.autoOf = autoOf; this.learnRows = learnRows; this.rowOn = rowOn; this.rowState = rowState; this.rowOffLine = rowOffLine; this.learnSet = learnSet; this.bonusList = bonusList;'
    ].join('\n'),
    ctx
  );
  ctx.row = k => ctx.learnRows().find(r => r.k === k);
  ctx.pool = () => JSON.parse(JSON.stringify(ctx.bonusList()));
  return ctx;
}

test('a record no switch was tapped on: the rows read as it plays, its pool unchanged', () => {
  // [imr, Q.sci, Q.sciH] -> the Scientific names row, the units in play
  const cases = [
    [false, undefined, undefined, 'off', ['s:one']],
    [false, true, undefined, 'on', ['g:Acanthurus', 's:one']],
    [false, true, true, 'on', ['g:Acanthurus', 's:one']],
    [false, false, undefined, 'off', ['s:one']], // "Not now"
    [true, undefined, undefined, 'part', ['g:Heniochus', 's:one']], // "I'm at IMR": the IMR genera alone, by themselves
    [true, true, undefined, 'on', ['g:Acanthurus', 'g:Heniochus', 's:one']],
    [true, false, undefined, 'part', ['g:Heniochus', 's:one']] // "Not now" or "Close them for now": the IMR genera stay
  ];
  cases.forEach(([imr, sci, sciH, state, pool]) => {
    const q = {};
    if (sci !== undefined) q.sci = sci;
    if (sciH !== undefined) q.sciH = sciH;
    const X = run({imr, q});
    assert.strictEqual(X.rowState(X.row('sci')), state, JSON.stringify({imr, q}));
    assert.strictEqual(X.rowOn(X.row('sci')), state !== 'off');
    assert.strictEqual(X.rowState(X.row('sp')), 'on', 'Common names on by default');
    assert.strictEqual(X.rowOn(X.row('sp')), true, 'Common names on by default');
    assert.deepStrictEqual(X.pool().sort(), pool, JSON.stringify({imr, q}));
  });
});

test('the card: Off stops what the set brings by itself but the IMR course genera, On brings it back, never by hand early', () => {
  // an IMR player after "Not now": the IMR genera alone (part); On turns every family's on
  const P = run({imr: true, q: {sci: false}});
  P.learnSet('sci', true);
  assert.ok(P.Q.sci === true && P.rowState(P.row('sci')) === 'on' && P.pool().includes('g:Acanthurus'), 'part, then On: all');
  const X = run({imr: true});
  X.learnSet('sci', false);
  assert.ok(X.Q.sci === false && X.Q.sciO === true && !X.rowOn(X.row('sci')));
  assert.deepStrictEqual(X.pool(), ['g:Heniochus', 's:one'], 'the IMR genera stay, whatever the rows say (the course teaches them)');
  assert.strictEqual(X.rowOffLine(X.row('sci')), 'Off, but the IMR genera stay.', 'and the card says so');
  X.learnSet('sci', true);
  assert.ok(X.Q.sci === true && !('sciO' in X.Q) && !X.Q.sciH && X.rowOn(X.row('sci')), 'on: no sciH (Q401 A)');
  assert.deepStrictEqual(X.pool().sort(), ['g:Acanthurus', 'g:Heniochus', 's:one']);
  X.learnSet('sp', false);
  assert.ok(X.Q.sp === false && X.Q.spO === true && !X.rowOn(X.row('sp')));
  assert.strictEqual(X.rowOffLine(X.row('sp')), 'Off. Your progress on them is kept.');
  X.learnSet('sci', false);
  assert.deepStrictEqual(X.pool(), ['g:Heniochus'], 'both rows off: the families and the course genera');
  X.learnSet('sp', true);
  assert.deepStrictEqual(X.pool(), ['g:Heniochus', 's:one']);
  // anyone else: both rows off is the families only, allowed (Q404 A)
  const N = run();
  N.learnSet('sci', false);
  N.learnSet('sp', false);
  assert.deepStrictEqual(N.pool(), []);
  assert.strictEqual(N.rowOffLine(N.row('sci')), 'Off. Your progress on them is kept.');
});

test('a row shows only once its level is on (rule D4)', () => {
  assert.deepStrictEqual(
    run({sp: false})
      .learnRows()
      .map(r => r.k),
    ['sci']
  );
});

test('the rows are declared per subject in UNITS learn, the sets they switch synced (SUBJECTS optin), no subject named', () => {
  const learn = block(APP, "    // The What I learn card's names rows", '    // The milestone', {file: 'app.js'});
  assert.match(learn, /k: 'sp'/);
  assert.match(learn, /k: 'sci'/);
  assert.match(block(APP, "    // The What I learn card's one names row", '    sciCard:', {file: 'app.js'}), /k: 'ssp'/);
  ['sp', 'sci'].forEach(k => assert.ok(C.subjectOf('fish').optin.includes(k), 'fish optin ' + k));
  assert.ok(C.subjectOf('seaslug').optin.includes('ssp'), 'seaslug optin ssp');
  assert.deepStrictEqual(C.subjectOf('coral').optin, ['bon'], 'the corals: no names row');
  const card = block(PROG, 'function learnCard(', '\n}\n', {through: 1, file: 'progress.js'});
  assert.ok(!/'(fish|coral|seaslug)'/.test(card), 'the card names no subject (rule S1)');
});

test('the card: a base row, one switch per names row, a phone summary line', () => {
  const X = run({imr: false, q: {sci: true}});
  const ctx = {
    SUBJ: {many: 'families'},
    WIL_OPEN: false,
    esc: s => String(s),
    rowOn: X.rowOn,
    rowState: X.rowState,
    rowOffLine: X.rowOffLine,
    learnRows: X.learnRows,
    matchMedia: () => ({matches: false})
  };
  vm.createContext(ctx);
  vm.runInContext(
    block(PROG, 'let WIL_OPEN = false;\n', '\n}\n', {through: 1, file: 'progress.js'}).replace('let WIL_OPEN = false;\n', '') +
      'this.learnCard = learnCard;',
    ctx
  );
  const h = ctx.learnCard();
  assert.match(h, /<details class="wil" id="wil">/, 'closed on a phone');
  assert.match(h, /<summary><b>What I learn<\/b><span>Families, common names, scientific names<\/span><\/summary>/);
  assert.match(h, /<b>Families<\/b><small>Always on<\/small>/);
  assert.strictEqual((h.match(/data-wil="/g) || []).length, 4, 'On and Off for each of the two rows');
  assert.match(ctx.learnCard(X.learnRows(), true), /<details class="wil" id="wil" open>/, 'open from Home or on desktop');
  X.learnSet('sp', false);
  X.learnSet('sci', false);
  assert.match(ctx.learnCard(), /<span>Families only<\/span>/);
  assert.match(ctx.learnCard(), /wilrow off/);
  assert.strictEqual(ctx.learnCard([]), '', 'no card for a subject without a names row');
  // an IMR player who never turned the set on: neither button pressed, the line says the IMR genera alone come
  const I = run({imr: true});
  Object.assign(ctx, {rowOn: I.rowOn, rowState: I.rowState, rowOffLine: I.rowOffLine, learnRows: I.learnRows});
  const hi = ctx.learnCard();
  assert.match(hi, /the IMR genera only/);
  assert.match(
    hi,
    /data-wil="sci" data-on="1" aria-pressed="false">On<\/button><button type="button" data-wil="sci" data-on="0" aria-pressed="false">/
  );
  // ... and once its Off is pressed, the line says the course's genera stay
  I.learnSet('sci', false);
  assert.match(ctx.learnCard(), /Off, but the IMR genera stay\./);
});

test("Home's link: a tap before progress.js loads still counts, and the link always navigates", () => {
  const HOME = read('home.js');
  // home.js's handler (tier 1) on a stub link, with no progress.js loaded
  const h = {window: {}, $v: {querySelector: () => link}, wil: true},
    link = {};
  vm.createContext(h);
  vm.runInContext(block(HOME, "    const wl = wil && $v.querySelector('.hdwil');", '\n  };\n', {file: 'home.js'}), h);
  assert.strictEqual(typeof link.onclick, 'function');
  assert.strictEqual(link.onclick(), undefined, 'never false: the link to My progress is never cancelled');
  assert.strictEqual(h.window.WIL_ASK, true, 'the intent kept in tier 1');
  // progress.js, loaded later, opens the card once from it
  const X = run(),
    ctx = {
      SUBJ: {many: 'families'},
      WIL_OPEN: false,
      esc: String,
      rowOn: X.rowOn,
      rowState: X.rowState,
      rowOffLine: X.rowOffLine,
      learnRows: X.learnRows
    };
  ctx.window = h.window;
  ctx.matchMedia = () => ({matches: false});
  vm.createContext(ctx);
  vm.runInContext(
    block(PROG, 'let WIL_OPEN = false;\n', '\n}\n', {through: 1, file: 'progress.js'}).replace('let WIL_OPEN = false;\n', '') +
      'this.learnCard = learnCard;',
    ctx
  );
  assert.match(ctx.learnCard(), /<details class="wil" id="wil" open>/, 'open on arrival');
  assert.strictEqual(ctx.window.WIL_ASK, false, 'read once');
});

test('mergeUsers: a row turned off stays off only where both accounts have it off', () => {
  const k = C.subjKey('fish', 'quiz'),
    m = (a, b) => {
      const A = a ? {[k]: JSON.stringify(a)} : {},
        B = b ? {[k]: JSON.stringify(b)} : {};
      return JSON.parse(C.mergeUsers(A, B)[k]);
    };
  const off = {sp: false, spT: 2, spO: true};
  assert.ok(m(off, {}).spO === undefined && m({}, off).spO === undefined, 'on by default on the other account: on');
  assert.ok(m(off, off).spO === true && m(off, off).sp === false, 'off on both: off');
  assert.ok(m(off, null).spO === true, 'only one account played the subject: its choice');
  assert.ok(m(off, {sp: true}).sp === true && m(off, {sp: true}).spO === undefined, 'on on either: on');
});

// The names step (app.js UNITS namesStep, namesAsk, namesAnswer, namesOptsHtml; quiz.js namesAskShow; asked when the first
// family reaches Advanced, in the place of the Scientific names offer; it asks which names to add and turns nothing off:
// REE-475, Pierre, 2026-12-11 10:48). The answer is the keys of the rows ticked.
const ROWS = ['sp', 'sci'],
  SUBSETS = [[], ['sp'], ['sci'], ['sp', 'sci']];

test('the names step: nothing ticked adds nothing, the offer is answered once, a row on by itself is written as on', () => {
  const X = run();
  assert.strictEqual(X.namesAsk(), true);
  X.namesAnswer([]);
  assert.strictEqual(X.Q.sci, false, 'the Scientific names offer is answered: "Not now"');
  assert.strictEqual(X.Q.sp, true, 'the common names were on already: written as on, never off');
  assert.ok(!X.Q.spO && !X.Q.sciO);
  assert.deepStrictEqual(X.pool(), ['s:one']);
  assert.strictEqual(X.rowOn(X.row('sci')), false);
  assert.strictEqual(X.namesAsk(), false, 'asked once, no mark of its own');
  const E = run();
  E.namesAnswer(); // no ticks given: the same
  assert.deepStrictEqual([E.Q.sp, E.Q.sci], [true, false]);
});

test('the names step: ticking Scientific names adds it, at the usual threshold, and nothing else changes', () => {
  [['sci'], ['sp', 'sci']].forEach(t => {
    const S = run();
    S.namesAnswer(t);
    assert.ok(S.Q.sci === true && S.Q.sp === true && !S.Q.sciH && !S.Q.spO && !S.Q.sciO, JSON.stringify(S.Q));
    assert.ok(S.rowOn(S.row('sci')) && S.rowOn(S.row('sp')));
    assert.deepStrictEqual(
      S.pool().sort(),
      ['g:Acanthurus', 's:one'],
      'the genera and the common-name species; never by hand early (Q401 A)'
    );
    assert.strictEqual(S.namesAsk(), false);
  });
  // an IMR player: the course genera come already (the row is "part"); ticking adds every family's genera, not ticking keeps the course's
  const I = run({imr: true});
  assert.strictEqual(I.rowState(I.row('sci')), 'part');
  I.namesAnswer(['sci']);
  assert.ok(I.Q.sci === true && I.rowState(I.row('sci')) === 'on');
  assert.deepStrictEqual(I.pool().sort(), ['g:Acanthurus', 'g:Heniochus', 's:one']);
  const J = run({imr: true});
  J.namesAnswer([]);
  assert.strictEqual(J.Q.sci, false);
  assert.strictEqual(J.rowState(J.row('sci')), 'part', 'not ticked: still the course genera alone');
  assert.deepStrictEqual(J.pool().sort(), ['g:Heniochus', 's:one']);
  assert.strictEqual(J.namesAsk(), false);
});

test('the simulation runner answers the names card as the profile wants: a fish profile with both names ends with the scientific row on', () => {
  const P = require('../tools/learnprof.js'),
    ticks = n => P.namesTicks(P.profOf(n, 'fish'));
  assert.deepStrictEqual(ticks('lectureRA'), ['sp', 'sci'], 'both names (the default)');
  assert.deepStrictEqual(ticks('casualDiver'), ['sp'], 'common names only');
  const both = run();
  both.namesAnswer(ticks('lectureRA'));
  assert.strictEqual(both.Q.sci, true);
  assert.ok(both.rowOn(both.row('sci')), 'scientific row on after the card');
  const common = run();
  common.namesAnswer(ticks('casualDiver'));
  assert.ok(!common.rowOn(common.row('sci')), 'common only: scientific row stays off');
  assert.ok(common.rowOn(common.row('sp')));
});

test('the names step turns nothing off: whatever is ticked, every row on stays on and no unit leaves the pool', () => {
  // So a question already on screen (drawn before the card) is never about a unit the answer took out of play: the card's
  // answer can only add (REE-475, a review finding on the earlier version that turned rows off).
  [false, true].forEach(imr =>
    SUBSETS.forEach(t => {
      const X = run({imr}),
        before = X.pool(),
        on = ROWS.filter(k => X.rowOn(X.row(k)));
      X.namesAnswer(t);
      const after = X.pool();
      before.forEach(u => assert.ok(after.includes(u), `imr ${imr}, ticked ${t}: ${u} left the pool`));
      on.forEach(k => assert.ok(X.rowOn(X.row(k)), `imr ${imr}, ticked ${t}: ${k} turned off`));
      ROWS.forEach(k => assert.ok(!X.Q[k + 'O'], `imr ${imr}, ticked ${t}: ${k} marked off`));
      t.forEach(k => assert.ok(X.rowOn(X.row(k)), `imr ${imr}, ticked ${t}: ${k} not on`));
    })
  );
});

test('the names step: the same answer again writes nothing', () => {
  const X = run();
  X.namesAnswer(['sci']);
  const once = JSON.stringify(X.Q);
  X.namesAnswer(['sci']);
  assert.strictEqual(JSON.stringify(X.Q), once);
});

test('the names step is asked of every player, IMR or not, once, when both rows are on offer (rule D4, Q404 A)', () => {
  assert.strictEqual(run().namesAsk(), true);
  assert.strictEqual(run({imr: true}).namesAsk(), true, 'no rule of its own for an IMR player (Pierre, 2026-12-11 09:43)');
  assert.strictEqual(run({sp: false}).namesAsk(), false, 'the species level is not on yet: one row, no choice');
  ['sp', 'sci'].forEach(k => {
    assert.strictEqual(run({q: {[k]: false}}).namesAsk(), false, 'a player who already chose ' + k + ' keeps it');
    assert.strictEqual(run({q: {[k + 'O']: true}}).namesAsk(), false);
  });
});

test('the names step is declared in one place, in the player words, offering only rows that exist', () => {
  assert.deepStrictEqual(Object.keys(NAMES.rows), ROWS);
  assert.strictEqual(NAMES.opts, undefined, 'no exclusive answers any more');
  // `names` is already a UNITS key, a function (the name index of each subject): the step's key is namesStep, never a second
  // `names` that would silently replace it
  assert.ok(!/^ {4}names: \{/m.test(APP), 'no `names: {` in the UNITS objects');
  assert.strictEqual((APP.match(/^ {4}names: \(\) =>/gm) || []).length, 3, "each subject's name index stays");
  const rows = run()
    .learnRows()
    .map(r => r.k);
  Object.keys(NAMES.rows).forEach(k => assert.ok(rows.includes(k), `the step offers a row that exists: ${k}`));
  assert.doesNotMatch(JSON.stringify(NAMES), /Latin/, '"scientific name", never "Latin"');
  assert.match(NAMES.q, /add/, 'it asks which to add');
});

test('the names card draws one tick for each row: a row on is ticked and fixed, the others free, an IMR row says what comes already', () => {
  const tick = (h, k) => (h.match(new RegExp(`<input type="checkbox" data-names="${k}"[^>]*>`)) || [''])[0];
  const h = run().namesOptsHtml();
  assert.strictEqual((h.match(/data-names="/g) || []).length, 2);
  assert.match(tick(h, 'sp'), /checked disabled/, 'Common names are on already');
  assert.doesNotMatch(tick(h, 'sci'), /checked|disabled/, 'Scientific names: free, not ticked');
  assert.match(h, /Common names<\/b><small>Already on\./);
  assert.doesNotMatch(h, /Scientific names<\/b><small>Already on/);
  const i = run({imr: true}).namesOptsHtml();
  assert.doesNotMatch(tick(i, 'sci'), /checked|disabled/, 'an IMR player: every family’s genera are still to add');
  assert.match(i, /genera already come from Open Water/);
  // nothing to tick for a player whose row was turned on: the step is not asked then (namesAsk)
  assert.strictEqual(run({q: {sci: true}}).namesAsk(), false);
  // quiz.js reads the declaration and the helper; no subject named (rule S1)
  const card = block(read('quiz.js'), 'function namesAskShow() {', '\n}\n', {through: 1, file: 'quiz.js'});
  assert.ok(!/'(fish|coral|seaslug)'/.test(card), 'the card names no subject');
  // The welcome tour shows no names step: tests/pages.smoke.js reads the rendered tour (no [data-names] in #tour).
});
