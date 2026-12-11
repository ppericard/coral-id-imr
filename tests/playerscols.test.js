'use strict';
require('./slot.js').testGuard();
// Players › List, the table's own mechanics (REE-484; admin-players-pure.js): the sort of every column (numbers as numbers,
// "–" last in both directions), the columns Pierre picks and the widths he drags, as the device keeps them.
const test = require('node:test'),
  assert = require('node:assert'),
  {PCOL, PCDATE, pcFirst, pcMissing, pcSort, pcClamp, pcPrefs, pcShown, pcSet, pcWidth, pcSpans} = require('../admin-players-pure.js');

const names = L => L.map(r => r.n);

test('numbers sort as numbers, text as text', () => {
  const rows = [
    {n: 'a', v: 100},
    {n: 'b', v: 9},
    {n: 'c', v: 10},
    {n: 'd', v: 2.5}
  ];
  assert.deepStrictEqual(names(pcSort(rows, r => r.v, 'asc')), ['d', 'b', 'c', 'a'], 'not "10" before "9"');
  assert.deepStrictEqual(names(pcSort(rows, r => r.v, 'desc')), ['a', 'c', 'b', 'd']);
  const words = [
    {n: 'x', v: 'mara'},
    {n: 'y', v: 'ana'},
    {n: 'z', v: 'carla'}
  ];
  assert.deepStrictEqual(names(pcSort(words, r => r.v, 'asc')), ['y', 'z', 'x']);
  assert.deepStrictEqual(
    rows.map(r => r.n),
    ['a', 'b', 'c', 'd'],
    'the rows given are left as they were'
  );
});

test('a missing value ("–": no answers, not read yet) goes last whichever way, a zero is a number', () => {
  const rows = [
    {n: 'none', v: null},
    {n: 'zero', v: 0},
    {n: 'top', v: 7},
    {n: 'nan', v: NaN},
    {n: 'low', v: -3},
    {n: 'gap', v: undefined},
    {n: 'blank', v: ''}
  ];
  const asc = names(pcSort(rows, r => r.v, 'asc')),
    desc = names(pcSort(rows, r => r.v, 'desc'));
  assert.deepStrictEqual(asc.slice(0, 3), ['low', 'zero', 'top']);
  assert.deepStrictEqual(desc.slice(0, 3), ['top', 'zero', 'low']);
  [asc, desc].forEach(L => assert.deepStrictEqual(L.slice(3).sort(), ['blank', 'gap', 'nan', 'none']));
  assert.ok(!pcMissing(0) && !pcMissing('a') && pcMissing(null) && pcMissing(NaN) && pcMissing(Infinity));
});

test('a tie is settled by the tie breaker, in either direction, and missing values among themselves too', () => {
  const rows = [
    {n: 'old', v: 5, at: 1},
    {n: 'new', v: 5, at: 9},
    {n: 'mid', v: 5, at: 4},
    {n: 'gone2', v: null, at: 2},
    {n: 'gone1', v: null, at: 8}
  ];
  const recent = (a, b) => b.at - a.at;
  assert.deepStrictEqual(names(pcSort(rows, r => r.v, 'asc', recent)), ['new', 'mid', 'old', 'gone1', 'gone2']);
  assert.deepStrictEqual(names(pcSort(rows, r => r.v, 'desc', recent)), ['new', 'mid', 'old', 'gone1', 'gone2']);
});

test('a date column sorts most recent first on its first click, every other column up first', () => {
  ['last', 'coral:at', 'fish:at', 'seaslug:at'].forEach(k => assert.strictEqual(pcFirst(k), 'desc', k));
  ['name', 'dev', 'groups', 'coral:n', 'coral:right', 'fish:lv', 'coral:sess', 'coral:photos', 'coral:spread'].forEach(k =>
    assert.strictEqual(pcFirst(k), 'asc', k)
  );
  assert.deepStrictEqual(PCDATE, ['last', 'at']);
  // "–" (no date) still goes last on the first click
  const rows = [
    {n: 'none', v: null},
    {n: 'old', v: 1},
    {n: 'new', v: 9}
  ];
  assert.deepStrictEqual(names(pcSort(rows, r => r.v, pcFirst('last'))), ['new', 'old', 'none']);
});

test('the key is read once for each row (a level is replayed, not looked up)', () => {
  const rows = Array.from({length: 40}, (_, i) => ({i})),
    seen = new Map();
  pcSort(rows, r => (seen.set(r, (seen.get(r) || 0) + 1), (r.i * 7) % 40), 'asc');
  assert.ok([...seen.values()].every(n => n === 1));
});

test('what the device kept is read back in one form, and anything odd is dropped', () => {
  assert.deepStrictEqual(pcPrefs(undefined), {hide: [], w: {}});
  assert.deepStrictEqual(pcPrefs('junk'), {hide: [], w: {}});
  assert.deepStrictEqual(pcPrefs({hide: 'x', w: 3}), {hide: [], w: {}});
  const P = pcPrefs({hide: ['dev', 'dev', 3, 'coral:spread'], w: {name: 120.4, 'coral:n': 'wide', 'fish:lv': 5, big: 99999, nan: NaN}});
  assert.deepStrictEqual(P.hide, ['dev', 'coral:spread']);
  assert.deepStrictEqual(P.w, {name: 120, 'fish:lv': PCOL.MIN, big: PCOL.MAX}, 'whole pixels, within the limits, numbers only');
  assert.deepStrictEqual(pcPrefs(JSON.parse(JSON.stringify(P))), P, 'what is saved reads back the same');
});

test('the columns shown: every one but those hidden, the name always; a column added later shows', () => {
  const cols = ['name', 'last', 'dev', 'coral:n', 'coral:lv', 'fish:lv'].map(k => ({k}));
  const keys = P => pcShown(cols, P).map(c => c.k);
  assert.deepStrictEqual(
    keys(pcPrefs({})),
    cols.map(c => c.k),
    'by default today’s columns and Level'
  );
  assert.deepStrictEqual(keys(pcPrefs({hide: ['dev', 'coral:lv']})), ['name', 'last', 'coral:n', 'fish:lv']);
  assert.deepStrictEqual(
    keys(pcPrefs({hide: ['name']})),
    cols.map(c => c.k),
    'the name cannot be hidden'
  );
  assert.deepStrictEqual(
    keys(pcPrefs({hide: ['gone:col']})),
    cols.map(c => c.k),
    'a column no longer there is ignored'
  );
});

test('showing or hiding columns one at a time and by group, and the widths, leave the earlier prefs as they were', () => {
  const P0 = pcPrefs({hide: ['dev'], w: {name: 100}}),
    P1 = pcSet(P0, ['coral:n', 'coral:lv'], false),
    P2 = pcSet(P1, ['dev', 'coral:n'], true),
    P3 = pcWidth(P2, 'coral:lv', 20),
    P4 = pcWidth(P3, 'name', null);
  assert.deepStrictEqual(P1.hide, ['dev', 'coral:n', 'coral:lv']);
  assert.deepStrictEqual(P2.hide, ['coral:lv']);
  assert.deepStrictEqual(P3.w, {name: 100, 'coral:lv': PCOL.MIN}, 'a width never under the minimum');
  assert.deepStrictEqual(P4.w, {'coral:lv': PCOL.MIN}, 'null gives a column its own width back');
  assert.deepStrictEqual(P0, {hide: ['dev'], w: {name: 100}}, 'the first prefs untouched');
  assert.strictEqual(pcClamp(10000), PCOL.MAX);
  assert.deepStrictEqual(pcSet(P0, ['dev'], false).hide, ['dev'], 'hiding a hidden column twice keeps one');
});

test('the page keeps the columns and widths on the device, and reads them back at its next load', () => {
  const {load} = require('./load.js'),
    first = load(['autosort.js', 'admin-players-pure.js', 'admin.js']);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(first.app.ucPrefs())), {hide: [], w: {}}, 'nothing kept: every column, its own width');
  first.app.ucSave(pcWidth(pcSet(first.app.ucPrefs(), ['dev', 'coral:spread'], false), 'coral:n', 150));
  const kept = first.page.localStorage.getItem('reefid-admin-ucols');
  assert.deepStrictEqual(JSON.parse(kept), {hide: ['dev', 'coral:spread'], w: {'coral:n': 150}});
  // another load of the page on the same device
  const next = load(['autosort.js', 'admin-players-pure.js', 'admin.js']);
  next.page.localStorage.setItem('reefid-admin-ucols', kept);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(next.app.ucPrefs())), {hide: ['dev', 'coral:spread'], w: {'coral:n': 150}});
});

test('the group names over the columns shown: one run for each group, none for a group with every column hidden', () => {
  const col = (g, k) => ({g, k});
  const all = [col('', 'name'), col('', 'last'), col('coral', 'a'), col('coral', 'b'), col('fish', 'a'), col('seaslug', 'a')];
  assert.deepStrictEqual(pcSpans(all), [
    {g: '', n: 2},
    {g: 'coral', n: 2},
    {g: 'fish', n: 1},
    {g: 'seaslug', n: 1}
  ]);
  const keyed = all.map(c => ({...c, k: c.g + ':' + c.k}));
  assert.deepStrictEqual(pcSpans(pcShown(keyed, pcPrefs({hide: ['coral:a', 'coral:b']}))), [
    {g: '', n: 2},
    {g: 'fish', n: 1},
    {g: 'seaslug', n: 1}
  ]);
  assert.deepStrictEqual(pcSpans([]), []);
});
