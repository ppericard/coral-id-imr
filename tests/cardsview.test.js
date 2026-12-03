'use strict';
require('./slot.js').testGuard();
// Analyses › Learning › Cards (admin-cards.js; REE-41): the Cards log read with the answers by device. cardsParse reads the
// Cards tab's rows, cardsRead describes what followed a first-meeting card and a comparison opened. Made-up devices and
// players only (rules D1, D2); the sheet is not reached.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const ROOT = path.join(__dirname, '..'),
  C = require('../core.js'),
  {CARDS, cardsParse, cardsRead, cardsCut, cardsLeftOut} = require('../admin-cards.js'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  // the text of a source from a to the next b (both must be there, a once): the wiring checks read the page's source as text
  between = (s, a, b) => {
    const i = s.indexOf(a),
      j = s.indexOf(b, i + a.length);
    assert.ok(i >= 0 && j > i && s.indexOf(a, i + 1) < 0, `${a} in the source`);
    return s.slice(i, j);
  };

const T0 = Date.UTC(2026, 11, 2, 1, 0, 0),
  min = n => T0 + n * 60e3,
  // a readEvents row of the Cards tab: [id, time, device, kind, message, where, page, detail, app, browser]
  ev = (t, dev, k, msg, d = {s: 'coral'}) => ['e' + t, t, dev, k, msg, '', 'quiz', JSON.stringify(d), '190', 'Chrome 140 mobile'];
// a readAnswers row asked with devs: [player, time, shown, answered, right, mode, photos, expected, ability, new photos,
// choices, flag, seconds, enlarged, offset, typed, retyped, subject…] to index 23, 24 null, 25 the device
const ans = (p, t, shown, answered, dev, o = {}) => {
  const r = new Array(26).fill(null);
  r[0] = p;
  r[1] = t;
  r[2] = shown;
  r[3] = answered;
  r[4] = shown === answered ? 1 : 0;
  r[5] = 'quiz';
  r[6] = 'p1';
  r[7] = o.exp === undefined ? 0.6 : o.exp;
  r[10] = o.ch === undefined ? `${shown} ${answered === shown ? 'Favia' : answered}` : o.ch;
  r[11] = 0;
  r[25] = dev;
  return r;
};

test('cardsParse keeps the two kinds of one subject, the pair smaller first, and nothing from the Events tab', () => {
  const rows = [
    ev(min(1), 'devaaaaa1', 'card', 'Acropora', {s: 'coral', st: 1}),
    ev(min(2), 'devaaaaa1', 'cmp', 'Montipora|Acropora', {s: 'coral'}),
    // the Events tab, as a script before v250 answers cards: 1
    ev(min(3), 'devaaaaa1', 'err', 'boom'),
    ev(min(4), 'devaaaaa1', 'pages', 'abc'),
    // no unit, one unit twice, three units, no device, no time, no subject, unreadable detail
    ev(min(5), 'devaaaaa1', 'card', ''),
    ev(min(6), 'devaaaaa1', 'cmp', 'Acropora|Acropora'),
    ev(min(7), 'devaaaaa1', 'cmp', 'A|B|C'),
    ev(min(8), '', 'card', 'Porites'),
    ['e9', 'x', 'devaaaaa1', 'card', 'Porites', '', 'quiz', '{"s":"coral"}', '', ''],
    ev(min(10), 'devaaaaa1', 'card', 'Porites', {}),
    ['e11', min(11), 'devaaaaa1', 'card', 'Porites', '', 'quiz', 'not json', '', ''],
    ev(min(12), 'devbbbbb2', 'card', 'Fungia', {s: 'fish', st: 0})
  ];
  const P = cardsParse(rows);
  assert.deepStrictEqual(P, [
    {t: min(1), dev: 'devaaaaa1', k: 'card', s: 'coral', u: 'Acropora', st: 1},
    {t: min(2), dev: 'devaaaaa1', k: 'cmp', s: 'coral', a: 'Acropora', b: 'Montipora'},
    {t: min(12), dev: 'devbbbbb2', k: 'card', s: 'fish', u: 'Fungia', st: 0}
  ]);
  assert.deepStrictEqual(cardsParse(null), []);
  assert.deepStrictEqual(cardsParse([null, 3, 'x']), []);
});

test('cardsParse reads a unit in either form of the id as the answers are read (idIn)', () => {
  const f = u => `coral:genus:${u}`;
  const P = cardsParse([ev(min(1), 'devaaaaa1', 'card', 'Acropora'), ev(min(2), 'devaaaaa1', 'cmp', 'Porites|Acropora')], f);
  assert.deepStrictEqual(
    P.map(x => [x.u, x.a, x.b]),
    [
      ['coral:genus:Acropora', undefined, undefined],
      [undefined, 'coral:genus:Acropora', 'coral:genus:Porites']
    ]
  );
  // the default is the core's own
  assert.strictEqual(cardsParse([ev(min(1), 'devaaaaa1', 'card', 'Acropora')])[0].u, C.idIn('Acropora'));
});

test('the device sits where the sheet puts it', () => {
  assert.strictEqual(CARDS.DEV, 25);
  assert.match(read('tools/sync/Code.gs'), /answerOut_\(r, id, arch\)\.concat\(\[null, String\(r\[DEV_COL\] \|\| ''\)\]\)/);
});

test('first answers: after a card, with no card logged, only on a device whose log was running, one per player and genus', () => {
  const D = 'devaaaaa1',
    E = 'devbbbbb2',
    F = 'devccccc3';
  const C0 = cardsParse([
    ev(min(10), D, 'card', 'Acropora'),
    ev(min(10.5), D, 'card', 'Acropora'), // shown again: the first counts
    ev(min(20), D, 'card', 'Porites'),
    ev(min(30), E, 'card', 'Fungia'),
    // F's log begins at minute 100: its answers before are not read
    ev(min(100), F, 'card', 'Favia')
  ]);
  const A = [
    // p1 on D: Acropora after its card (right), Porites before its card (card shown at 20, answered at 19: none), a second
    // Acropora answer (not a first)
    ans('p1', min(11), 'Acropora', 'Acropora', D),
    ans('p1', min(19), 'Porites', 'Favia', D),
    ans('p1', min(25), 'Acropora', 'Acropora', D),
    // p2 on E: Fungia after its card, wrong; Montipora with no card
    ans('p2', min(31), 'Fungia', 'Favia', E, {exp: 0.5}),
    ans('p2', min(32), 'Montipora', 'Montipora', E, {exp: null}),
    // p3 played Acropora before the log, on a device that logs nothing: not a first meeting in the log
    ans('p3', min(-5), 'Acropora', 'Acropora', 'devzzzzz9'),
    ans('p3', min(12), 'Acropora', 'Acropora', D),
    // p4 on F: Favia before its window began, then Porites after, no card
    ans('p4', min(50), 'Favia', 'Favia', F),
    ans('p4', min(110), 'Porites', 'Porites', F),
    // no device: left out
    ans('p5', min(40), 'Porites', 'Porites', '')
  ];
  const R = cardsRead(A, C0, 'coral');
  // p1: Acropora (card) right, Porites (none) wrong; p2: Fungia (card) wrong, Montipora (none) right; p3's Acropora is not its
  // first answer (the first is on a device with no log, before the log); p4: Favia before F's window (out), Porites (none) right
  assert.strictEqual(R.first.with.n, 2);
  assert.strictEqual(R.first.with.ok, 1);
  assert.strictEqual(R.first.none.n, 3);
  assert.strictEqual(R.first.none.ok, 2);
  assert.deepStrictEqual([R.first.with.devs.size, R.first.none.devs.size], [2, 3]);
  // expected: 0.6 and 0.5 after a card; 0.6 (p1 Porites), none for p2's Montipora, 0.6 (p4)
  assert.strictEqual(R.first.with.en, 2);
  assert.ok(Math.abs(R.first.with.exp - 1.1) < 1e-9);
  assert.strictEqual(R.first.none.en, 2);
  assert.deepStrictEqual(
    R.units.map(u => [u.u, u.devs, u.n, u.ok]),
    [
      ['Acropora', 1, 1, 1],
      ['Fungia', 1, 1, 0]
    ]
  );
  assert.strictEqual(R.first.ready, false);
  assert.deepStrictEqual(R.first.need, [CARDS.FIRST - 2, CARDS.FIRST - 3]);
  assert.strictEqual(R.nCard, 5);
  assert.strictEqual(R.nCmp, 0);
  assert.strictEqual(R.devs, 3);
  assert.strictEqual(R.joined, 3, 'devices with an answer: D, E, F (the log has three)');
  assert.strictEqual(R.since, min(10));
});

test('the first answers are ready at 30 in each row, and another subject has none of this one', () => {
  const rows = [],
    A = [];
  for (let i = 0; i < 40; i++) {
    const d = 'dev' + String(i).padStart(6, 'a');
    rows.push(ev(min(1), d, 'card', 'Acropora'));
    A.push(ans('p' + i, min(2), 'Acropora', 'Acropora', d));
    // a second player per device with no card for Porites
    A.push(ans('q' + i, min(3), 'Porites', 'Porites', d));
  }
  const R = cardsRead(A, cardsParse(rows), 'coral');
  assert.deepStrictEqual([R.first.with.n, R.first.none.n, R.first.ready], [40, 40, true]);
  assert.deepStrictEqual(R.first.need, [0, 0]);
  const O = cardsRead(A, cardsParse(rows), 'fish');
  assert.deepStrictEqual([O.nCard, O.first.with.n], [0, 0]);
});

test('a comparison: the offers before and after its first opening, the mix-up that led to it left out of before', () => {
  const D = 'devaaaaa1',
    E = 'devbbbbb2';
  const C0 = cardsParse([
    // D opens the pair at minute 10 and again at 50 (the first counts); E opens it at minute 100 with no offer after it
    ev(min(10), D, 'cmp', 'Montipora|Acropora'),
    ev(min(50), D, 'cmp', 'Acropora|Montipora'),
    ev(min(100), E, 'cmp', 'Acropora|Montipora')
  ]);
  const A = [
    // before D's opening: a right one, a mix-up long before, a mix-up 30 s before it (the one that led to it: left out)
    ans('p1', min(1), 'Acropora', 'Acropora', D, {ch: 'Acropora Montipora Favia'}),
    ans('p1', min(3), 'Montipora', 'Acropora', D, {ch: 'Acropora Montipora'}),
    ans('p1', min(9.5), 'Acropora', 'Montipora', D, {ch: 'Acropora Montipora'}),
    // not offered together (no Montipora among the choices), another genus answered, typed (no choices): none count
    ans('p1', min(5), 'Acropora', 'Favia', D, {ch: 'Acropora Favia'}),
    ans('p1', min(6), 'Acropora', 'Acropora', D, {ch: 'Acropora Favia'}),
    ans('p1', min(7), 'Montipora', 'Favia', D, {ch: 'Montipora Acropora Favia'}),
    ans('p1', min(8), 'Acropora', 'Acropora', D, {ch: ''}),
    // after: the pair again, one mix-up in the other direction
    ans('p1', min(20), 'Acropora', 'Acropora', D, {ch: 'Acropora Montipora'}),
    ans('p1', min(21), 'Montipora', 'Montipora', D, {ch: 'Montipora Acropora'}),
    ans('p1', min(22), 'Montipora', 'Acropora', D, {ch: 'Montipora Acropora'}),
    // E: offers before only
    ans('p2', min(90), 'Acropora', 'Montipora', E, {ch: 'Acropora Montipora'}),
    // another device's answers do not count for D
    ans('p3', min(15), 'Acropora', 'Montipora', 'devccccc3', {ch: 'Acropora Montipora'})
  ];
  const R = cardsRead(A, C0, 'coral');
  assert.strictEqual(R.nCmp, 3);
  // D before: min 1 right (offered with Montipora), min 3 Montipora→Acropora mix-up; min 7's choices hold Acropora and Montipora
  // shown, answered Favia (offered together, not a mix-up of the pair): 3 offers, 1 mixed; min 9.5 is the one that led to it.
  assert.deepStrictEqual([R.cmp.nb, R.cmp.mb, R.cmp.na, R.cmp.ma], [3, 1, 3, 1]);
  assert.strictEqual(R.cmp.devs, 1);
  assert.strictEqual(R.cmp.units, 1);
  assert.strictEqual(R.cmp.ready, false);
  assert.strictEqual(R.pairs.length, 1);
  assert.deepStrictEqual(
    [R.pairs[0].a, R.pairs[0].b, R.pairs[0].devs, R.pairs[0].both, R.pairs[0].nb, R.pairs[0].mb, R.pairs[0].na, R.pairs[0].ma],
    ['Acropora', 'Montipora', 2, 1, 3, 1, 3, 1]
  );
});

test('a mix-up that long preceded the opening stays in before; one of another pair never leaves it', () => {
  const D = 'devaaaaa1';
  const C0 = cardsParse([ev(min(60), D, 'cmp', 'Acropora|Montipora')]);
  const A = [
    ans('p1', min(10), 'Acropora', 'Montipora', D, {ch: 'Acropora Montipora'}), // 50 min before: stays
    ans('p1', min(59.5), 'Acropora', 'Favia', D, {ch: 'Acropora Montipora Favia'}), // the last offer, a miss of another pair: stays
    ans('p1', min(70), 'Acropora', 'Acropora', D, {ch: 'Acropora Montipora'})
  ];
  const R = cardsRead(A, C0, 'coral');
  assert.deepStrictEqual([R.cmp.nb, R.cmp.mb, R.cmp.na, R.cmp.ma], [2, 1, 1, 0]);
});

test('a comparison is ready from 5 devices and 50 offers on each side', () => {
  const rows = [],
    A = [];
  for (let d = 0; d < CARDS.PAIR_DEVS; d++) {
    const dev = 'dev' + String(d).padStart(6, 'a');
    rows.push(ev(min(1000), dev, 'cmp', 'Acropora|Montipora'));
    for (let i = 0; i < CARDS.PAIR_OFFERS / CARDS.PAIR_DEVS; i++) {
      A.push(ans('p' + d, min(i), 'Acropora', 'Acropora', dev, {ch: 'Acropora Montipora'}));
      A.push(ans('p' + d, min(2000 + i), 'Acropora', i % 2 ? 'Acropora' : 'Montipora', dev, {ch: 'Acropora Montipora'}));
    }
  }
  const R = cardsRead(A, cardsParse(rows), 'coral');
  assert.deepStrictEqual([R.cmp.devs, R.cmp.nb, R.cmp.na, R.cmp.ready], [5, 50, 50, true]);
  // one device fewer: not
  const S = cardsRead(
    A.filter(r => r[25] !== 'dev' + '0'.padStart(6, 'a')),
    cardsParse(rows),
    'coral'
  );
  assert.strictEqual(S.cmp.ready, false);
});

test('no log yet reads as nothing, and any rows that are not rows are left out', () => {
  const R = cardsRead([], [], 'coral');
  assert.deepStrictEqual([R.nCard, R.nCmp, R.devs, R.joined, R.since, R.first.ready, R.cmp.ready], [0, 0, 0, 0, 0, false, false]);
  assert.deepStrictEqual(R.units, []);
  assert.deepStrictEqual(R.pairs, []);
  const Q = cardsRead([null, 3, [], ['x']], null, 'coral');
  assert.strictEqual(Q.nCard, 0);
});

test('the players and devices left out of the statistics are left out, and the Cards rows of a device that is wholly theirs', () => {
  const D = 'devaaaaa1',
    E = 'devbbbbb2',
    F = 'devccccc3';
  const C0 = cardsParse([ev(min(1), D, 'card', 'Acropora'), ev(min(2), E, 'card', 'Acropora'), ev(min(3), F, 'card', 'Acropora')]);
  const A = [
    ans('out1', min(5), 'Acropora', 'Acropora', D), // D: only an excluded player's
    ans('out1', min(6), 'Acropora', 'Acropora', E), // E: an excluded player's and another's
    ans('p2', min(7), 'Acropora', 'Acropora', E),
    ans('p3', min(8), 'Acropora', 'Acropora', F)
  ];
  const L = cardsLeftOut(A, C0, ['out1']);
  assert.deepStrictEqual(
    L.rows.map(r => r[0]),
    ['p2', 'p3']
  );
  assert.deepStrictEqual(L.cards.map(c => c.dev).sort(), [E, F]);
  const R = cardsRead(L.rows, L.cards, 'coral');
  assert.deepStrictEqual([R.nCard, R.devs, R.first.with.n], [2, 2, 2]);
  // nothing left out: the rows and the cards as they came
  const N = cardsLeftOut(A, C0, []);
  assert.strictEqual(N.rows, A);
  assert.strictEqual(N.cards, C0);
  assert.strictEqual(cardsLeftOut(A, C0, undefined).rows, A);
});

test('a read that fills the Cards window leaves out the devices that may have begun before it', () => {
  const day = 864e5,
    T = Date.UTC(2026, 11, 2),
    rows = [];
  // not cut: under 90% of the rows the script serves
  for (let i = 0; i < CARDS.READ * 0.9 - 1; i++) rows.push(ev(T + i, 'devaaaaa1', 'card', 'Acropora'));
  assert.strictEqual(cardsCut(rows), 0);
  assert.strictEqual(cardsCut(null), 0);
  rows.push(ev(T - 5, 'devaaaaa1', 'card', 'Acropora'));
  assert.strictEqual(cardsCut(rows), T - 5, 'the oldest row read');
  // near the oldest row (an old device, its first rows probably cut) or later (a device that began in the window)
  const OLD = 'devoldold1',
    NEW = 'devnewnew2',
    from = T;
  const C0 = cardsParse([
    ev(from + day, OLD, 'card', 'Acropora'),
    ev(from + day + 60e3, OLD, 'cmp', 'Acropora|Montipora'),
    ev(from + 20 * day, NEW, 'card', 'Acropora'),
    ev(from + 20 * day + 60e3, NEW, 'cmp', 'Acropora|Montipora')
  ]);
  const A = [];
  for (const [d, t0] of [
    [OLD, from + day],
    [NEW, from + 20 * day]
  ]) {
    A.push(ans('p' + d, t0 + 30e3, 'Acropora', 'Acropora', d, {ch: 'Acropora Montipora'}));
    A.push(ans('p' + d, t0 + 120e3, 'Acropora', 'Acropora', d, {ch: 'Acropora Montipora'}));
  }
  const whole = cardsRead(A, C0, 'coral');
  assert.deepStrictEqual([whole.first.with.n, whole.cmp.devs, whole.left], [2, 2, 0]);
  const cut = cardsRead(A, C0, 'coral', from);
  assert.deepStrictEqual([cut.first.with.n, cut.first.none.n, cut.cmp.devs, cut.cmp.na, cut.left], [1, 0, 1, 1, 1]);
  assert.strictEqual(cut.pairs.length, 1, 'the old device opens no pair here');
  // the Cards figures still count what was read
  assert.deepStrictEqual([cut.nCard, cut.nCmp, cut.devs], [2, 2, 2]);
});

test('the page: in Learning after Stops, drawn by renderCards from its own read, every subject has it, its help as the constants', () => {
  const js = read('admin.js'),
    html = read('admin.html'),
    card = read('admin-cards.js');
  assert.ok(html.indexOf('src="admin.js?') < html.indexOf('src="admin-cards.js?'), 'admin-cards.js after admin.js');
  assert.match(js, /\['stops', 'Stops'\],\n(\s*\/\/[^\n]*\n)+\s*\['cards', 'Cards'\]\n/);
  assert.match(between(js, 'const LIVE_STATS = [', '];'), /'analyses\/learning\/cards'/);
  assert.match(js, /if \(cur === 'analyses\/learning\/cards'\)\n\s*return typeof renderCards === 'function'/);
  assert.match(js, /'analyses\/learning\/cards': 'statscards'/);
  // every subject has the page, through the one list of the pages every subject has (admin.js EVERY, as Photo stats › Taxa), so
  // no subject's admin pages repeat it: the corals have every page (no list), the fish and the sea slugs list theirs without it
  assert.match(between(js, 'const EVERY = [', '];'), /'analyses\/learning\/cards'/, 'Cards is in EVERY');
  C.SUBJECTS.filter(S => S.admin.pages).forEach(S =>
    assert.ok(!S.admin.pages.some(p => 'analyses/learning/cards'.startsWith(p)), `${S.id} repeats Cards in its admin pages`)
  );
  assert.ok(!C.SUBJECTS[0].admin.pages, 'the corals have every page');
  assert.ok(C.SUBJECTS.filter(S => S.admin.pages).length >= 2, 'the fish and the sea slugs list their pages');
  // the help says the numbers the page uses
  const help = between(js, 'statscards: `', '`,\n  fcand');
  assert.ok(help.includes(`${CARDS.FIRST} first answers in each row`), 'FIRST');
  assert.ok(help.includes(`${CARDS.PAIR_DEVS} devices and ${CARDS.PAIR_OFFERS} questions on each side`), 'PAIR_*');
  assert.ok(help.includes(`less than ${CARDS.LEAD / 60e3} minutes earlier`), 'LEAD');
  // the log and the join come from the one reader the sheet already serves: a read of the Cards tab and the answer log with devices
  const ld = between(js, 'function loadCards(force) {', '\n}\n');
  assert.match(ld, /readEvents: 1, cards: 1/);
  assert.match(ld, /readAnswers: 1, lean: 1, devs: 1/);
  // a delete or a merge (sheetAgain 'ans') takes the join with it (rule D7)
  assert.match(between(js, 'function sheetAgain(', "} else if (k === 'cards') CRD = null;"), /CRD = null;\n/);
  // nothing on the page names a player or a device: the rows it draws are counts and genera
  assert.ok(!/\bdev\b[^.\n]*\$\{/.test(between(card, 'function renderCards()', '\n}\n')));
});
