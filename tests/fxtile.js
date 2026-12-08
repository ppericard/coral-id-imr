// A Find the X answer key read back (quiz.js planFind), for the fish smoke: whether photo p, shown on unit g's tile, is
// one of g's own tiles (UNITS tiles: a wide photo with its crop, xc), among g's wide photos or, taken back by the draw
// from this player's reserve (model.js takeBack, which serves Find the X too: docs/spec/reserve.md), its reserved wide
// ones (heldOf: core.js heldOf, passed in). Loaded in the page as an init script (tests/fish.smoke.js findTheX,
// findTheXSpecies: window.fxTileOwn) and in Node by tests/fxtile.test.js.
(function () {
  const fxTileOwn = (g, p, heldOf) => !!(p && p.xc && g && [...((g.views || {}).wide || []), ...heldOf(g, 'wide')].some(y => y.f === p.f));
  if (typeof module !== 'undefined' && module.exports) module.exports = fxTileOwn;
  else window.fxTileOwn = fxTileOwn;
})();
