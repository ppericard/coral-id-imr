// The Players table, the pure part (tests/playerscols.test.js; REE-484): the sort of a column, the columns Pierre picks and
// the widths he drags, with no page and no global of the admin, so Node runs it as the browser does. admin.js draws the
// table (renderUsers) and calls these when it draws, never while it loads. The names stay bare globals in the browser
// (Object.assign on the window) and are the module's exports in Node.
(function (root) {
  // The width of a column Pierre drags, in pixels, and the limits it keeps to.
  const PCOL = {MIN: 48, MAX: 640};
  // A value no player has (no answers in the subject, nothing read yet): never a number, never an empty string.
  const pcMissing = v => v == null || v === '' || (typeof v === 'number' && !isFinite(v));
  const pcCmp = (x, y) => (x < y ? -1 : x > y ? 1 : 0);
  // The rows sorted by key(row), 'asc' or 'desc': numbers as numbers, text as text, a missing value ("–" on screen) last
  // in both directions, a tie by tie(a, b). The key is read once per row (a level is replayed from the log, not looked
  // up). A new array; the rows themselves are not copied.
  function pcSort(rows, key, dir, tie) {
    const K = new Map(rows.map(r => [r, key(r)])),
      t = tie || (() => 0),
      s = dir === 'asc' ? 1 : -1;
    return rows.slice().sort((a, b) => {
      const x = K.get(a),
        y = K.get(b),
        mx = pcMissing(x),
        my = pcMissing(y);
      return mx || my ? (mx && my ? t(a, b) : mx ? 1 : -1) : pcCmp(x, y) * s || t(a, b);
    });
  }
  // The direction a column sorts in on its first click (the integrator's call after the merge train, REE-484): a date
  // column (Last, and each subject's Last answer: PCDATE, the part of the key after the subject's "id:") brings the most
  // recent first, then the oldest; every other column goes up first (numbers ascending, text A to Z) and then down.
  const PCDATE = ['last', 'at'];
  const pcFirst = k => (PCDATE.includes(String(k).split(':').pop()) ? 'desc' : 'asc');
  // What the device kept, in the one form the page reads: hide, the keys of the columns left out (so a column added later
  // shows until Pierre hides it), and w, {key: width in px}. Anything else in the saved value is dropped.
  const pcClamp = px => Math.min(PCOL.MAX, Math.max(PCOL.MIN, Math.round(px)));
  function pcPrefs(raw) {
    const r = raw && typeof raw === 'object' ? raw : {},
      w = {};
    Object.entries(r.w && typeof r.w === 'object' ? r.w : {}).forEach(([k, v]) => {
      if (typeof v === 'number' && isFinite(v)) w[k] = pcClamp(v);
    });
    return {hide: [...new Set(Array.isArray(r.hide) ? r.hide.filter(k => typeof k === 'string') : [])], w};
  }
  // The columns shown: every one but those hidden. keep: keys that always show (the name, which a row is found by).
  const pcShown = (cols, P, keep = ['name']) => cols.filter(c => keep.includes(c.k) || !P.hide.includes(c.k));
  // The prefs after the keys in `keys` are shown (on) or hidden (off); a new object, P left as it was.
  function pcSet(P, keys, on) {
    const ks = new Set(keys);
    return {hide: on ? P.hide.filter(k => !ks.has(k)) : [...new Set([...P.hide, ...keys])], w: {...P.w}};
  }
  // The prefs with the width of column k set to px (clamped), or back to automatic when px is null.
  function pcWidth(P, k, px) {
    const w = {...P.w};
    if (px == null) delete w[k];
    else w[k] = pcClamp(px);
    return {hide: P.hide.slice(), w};
  }
  // The runs of neighbouring columns of one group, [{g, n}]: the group's name is written once over its n shown columns.
  function pcSpans(cols) {
    const out = [];
    cols.forEach(c => {
      const last = out[out.length - 1];
      if (last && last.g === c.g) last.n++;
      else out.push({g: c.g, n: 1});
    });
    return out;
  }
  const API = {PCOL, PCDATE, pcFirst, pcMissing, pcSort, pcClamp, pcPrefs, pcShown, pcSet, pcWidth, pcSpans};
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else Object.assign(root, API);
})(this);
