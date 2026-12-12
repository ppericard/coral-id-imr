require('./slot.js').testGuard();
// A comeback's clock in the selection record (REE-517; core.js selCheck ck): the sheet keeps it whole beside o, in the
// keys' order, refuses the record when it fails or comes without o, and a comeback's longest record with it stays
// within SEL_MAX (a comeback's question has no shadow selectors' sa, sb or fb: route draw only).
const test = require('node:test'),
  assert = require('node:assert');
const C = require('../core.js');

const O = '2s 9,1,0,2,0 0aaaaabbbbb,1cccccddddd .82,.64 .71,.93 14,9 01';
const rec = {v: 5, t: 0.85, r: 'comeback', pp: 0.8, pl: 'abcd1234', ps: 'a1b2c3', mt: 'a1b2c3', o: O};

test("the sheet keeps a comeback's clock beside o, in its place, and refuses a bad one", () => {
  assert.ok(C.offRead(O), 'a record o');
  const ck = Date.UTC(2026, 11, 12, 6, 30, 0, 123),
    kept = C.selCheck({...rec, ck});
  assert.deepStrictEqual(kept, {...rec, ck});
  assert.deepStrictEqual(Object.keys(C.selCheck({ck, ...rec})), ['v', 't', 'r', 'pp', 'pl', 'ps', 'mt', 'ck', 'o']);
  // not a whole number of ms, out of its years, a text, or without o: the record refused, as for every other key
  [ck + 0.5, Date.UTC(2025, 11, 31), Date.UTC(2100, 0, 1), String(ck), -1].forEach(bad =>
    assert.strictEqual(C.selCheck({...rec, ck: bad}), null, String(bad))
  );
  const {o, ...noO} = rec;
  assert.ok(o);
  assert.strictEqual(C.selCheck({...noO, ck}), null, 'ck only beside o');
  assert.deepStrictEqual(C.selCheck(noO), noO, 'the record without either');
});

test("a comeback's longest record with its clock, o and vd stays within SEL_MAX", () => {
  const X = 0.1234567,
    id = 'coral:species:' + 'x'.repeat(19),
    longest = {
      v: 4,
      t: 0.85,
      ta: 0.88,
      r: 'comeback',
      pp: 0.84,
      pd: 0.84,
      wa: 99999,
      of: [0.71, 0.84, 0.93],
      g: C.genPack({gv: 1, ob: ['a1b2c', '00z9x', 'qqqqq'], si: [X / 1000, X / 1000, X / 1000], mb: '013', cq: 1}, [X, X, X]),
      bf: 'hard',
      s0: [id, 0.71],
      r0: 'again',
      pl: 'abcd1234',
      ps: 'a1b2c3',
      mt: 'a1b2c3',
      md: 'a1b2c3',
      fl: 'know',
      im: 1,
      ck: Date.UTC(2099, 11, 31)
    },
    size = JSON.stringify({...longest, o: 'x'.repeat(C.OFF_MAX), vd: 'x'.repeat(C.VD_MAX)}).length;
  assert.ok(size <= C.SEL_MAX, `${size} characters`);
});
