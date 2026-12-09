require('./slot.js').testGuard();
// The fish smoke's read of a Find the X answer key (tests/fxtile.js fxTileOwn): a tile's photo is one of its own unit's
// tiles, from the unit's wide photos or, taken back from this player's reserve (model.js takeBack, which serves Find the X
// too: docs/spec/reserve.md), its reserved wide ones (core.js reserveSplit, heldOf), and never another unit's photo or a
// photo with no tile crop.
const test = require('node:test'),
  assert = require('node:assert');
const C = require('../core.js');
const fxTileOwn = require('./fxtile.js');

// Two units, A's observation o2 in this player's reserve: reserveSplit moves its photos into A's held lists.
const units = () => {
  const X = {
    gen: {
      A: {
        views: {
          wide: [
            {f: 'a1', o: 'o1', xc: [0, 0, 1, 1]},
            {f: 'a2', o: 'o2', xc: [0, 0, 1, 1]},
            {f: 'a3', o: 'o3'}
          ],
          macro: [{f: 'a4', o: 'o4', xc: [0, 0, 1, 1]}]
        }
      },
      B: {views: {wide: [{f: 'b1', o: 'o5', xc: [0, 0, 1, 1]}]}}
    }
  };
  return C.reserveSplit(X, new Set(['A o2']));
};

test('a reserved tile of the unit, taken back by the draw, is its own tile', () => {
  const X = units(),
    A = X.gen.A;
  assert.deepStrictEqual(
    A.views.wide.map(p => p.f),
    ['a1', 'a3'],
    'the reserved photo is out of the views'
  );
  assert.deepStrictEqual(
    C.heldOf(A, 'wide').map(p => p.f),
    ['a2'],
    'and in the held list'
  );
  // takeBack serves a practice copy without the ho mark (model.js drawPhotosCalc held)
  const {ho, ...copy} = C.heldOf(A, 'wide')[0];
  assert.strictEqual(fxTileOwn(A, copy, C.heldOf), true);
});

test('a tile from the unit’s wide photos is its own', () => {
  const X = units();
  assert.strictEqual(fxTileOwn(X.gen.A, {f: 'a1', xc: [0, 0, 1, 1]}, C.heldOf), true);
  assert.strictEqual(fxTileOwn(X.gen.B, {f: 'b1', xc: [0, 0, 1, 1]}, C.heldOf), true);
});

test('another unit’s photo, reserved or not, is not a tile of this one', () => {
  const X = units();
  assert.strictEqual(fxTileOwn(X.gen.B, {f: 'a1', xc: [0, 0, 1, 1]}, C.heldOf), false);
  assert.strictEqual(fxTileOwn(X.gen.B, {f: 'a2', xc: [0, 0, 1, 1]}, C.heldOf), false);
});

test('a photo with no tile crop, or of another view, is no tile', () => {
  const X = units();
  assert.strictEqual(fxTileOwn(X.gen.A, {f: 'a3'}, C.heldOf), false, 'no xc');
  assert.strictEqual(fxTileOwn(X.gen.A, {f: 'a4', xc: [0, 0, 1, 1]}, C.heldOf), false, 'a macro photo');
  assert.strictEqual(fxTileOwn(X.gen.A, null, C.heldOf), false);
  assert.strictEqual(fxTileOwn(null, {f: 'a1', xc: [0, 0, 1, 1]}, C.heldOf), false);
});
