// Publish's one difference, the pure part (tests/adminpubblind.test.js): what the draft would change in curation.json,
// read by the Publish button (admin.js status0) and its review (admin.js pubSummary, admin-publish.js pubAsk) alike, so
// the two never disagree and Publish never asks blind. No page and no global of the admin: admin.js hands in the draft,
// the published file and its own output (the file as Publish writes it). The names stay bare globals in the browser and
// are the module's exports in Node.
(function (root) {
  const {canon} = typeof module !== 'undefined' && module.exports ? require('./core.js') : root;
  const map = x => !!x && typeof x === 'object' && !Array.isArray(x),
    keys = (a, b) => [...new Set([...Object.keys(map(a) ? a : {}), ...Object.keys(map(b) ? b : {})])],
    same = (a, b) => canon(a === undefined ? null : a) === canon(b === undefined ? null : b),
    // the auto-sort's log, one map per day: compared photo by photo, whatever the day
    flat = (k, m) => (k === 'auto' ? Object.assign({}, ...Object.values(m)) : m);
  // The entries of key k that differ between a and b (at least 1 when they differ), 0 when they are the same.
  function pubCount(k, a, b) {
    if (same(a, b)) return 0;
    if (!map(a) && !map(b)) return 1;
    const x = flat(k, map(a) ? a : {}),
      y = flat(k, map(b) ? b : {});
    return Math.max(1, keys(x, y).filter(f => !same(x[f], y[f])).length);
  }
  // Every part of curation.json the draft D would change over the published file S: each as Publish writes it (out(C):
  // sorted, empty maps left out), compared without key order (core.js canon), a part at a time: a top-level key, or a key
  // of a tree subject's part (trees: the Set of their keys, "fish", "seaslug"). [{t: the tree part ('' the top level), k:
  // its key, n: its entries that differ}]. Fast on every click: a part the same as text is the same; only one that differs
  // as text is compared as written, out(S) kept in keep ({of, out}) while S is the same object. Reads only.
  function pubPartsOf(D, S, out, trees, keep = {}) {
    let A = null,
      B = null;
    const norm = () => {
        if (A) return;
        A = out(D);
        if (keep.of !== S) Object.assign(keep, {of: S, out: out(S)});
        B = keep.out;
      },
      text = JSON.stringify,
      parts = [];
    keys(D, S).forEach(k => {
      if (!trees.has(k)) {
        if (text(D[k]) === text(S[k])) return;
        norm();
        const n = pubCount(k, A[k], B[k]);
        if (n) parts.push({t: '', k, n});
        return;
      }
      keys(D[k], S[k]).forEach(x => {
        if (text((D[k] || {})[x]) === text((S[k] || {})[x])) return;
        norm();
        const n = pubCount(x, (A[k] || {})[x], (B[k] || {})[x]);
        if (n) parts.push({t: k, k: x, n});
      });
    });
    return parts;
  }
  // A part as the summary's kinds name what they count ("quality", "fish.tags").
  const pubPart = p => (p.t ? `${p.t}.${p.k}` : p.k);
  // The line of a part no kind counts: the auto-sort's timings alone (the times of the admin's answers, @t), else its key's
  // change in plain words. w: the tree subject's word ("fish ", "sea slug "), '' at the top level.
  const pubMore = (p, w = '') => {
    const s = p.n > 1 ? 's' : '';
    return p.k === 'auto' ? `${p.n} ${w}auto-sort timing${s}` : `${p.n} other ${w}change${s} (${p.k})`;
  };
  // The lines of the parts that no kind counts (counted: a Set of pubPart names); word(t): a tree part's word with its space.
  const pubLeft = (parts, counted, word = () => '') =>
    parts.filter(p => !counted.has(pubPart(p))).map(p => pubMore(p, p.t ? word(p.t) : ''));
  // A review with no line by line group whose "Also" lines are all the auto-sort's timings: it says so in one plain line.
  const PUB_TIMES = "Only the auto-sort's timings changed (when you answered or corrected it): nothing players see.",
    PUB_NONE = 'Nothing to publish: the draft is the published file.',
    pubTimesOnly = (groups, rest) => !groups.length && !!rest && rest.split('\n').every(l => /auto-sort timings?$/.test(l));
  // The Publish button's title, from the same parts: each part in words, once ("3 genera", "quality ratings", "fish
  // curation"); word(t): a tree part's word with its space; seen(): the kinds of the set-aside marks that differ (triage
  // suggestions, candidate reviews, report statuses), read by the page.
  const PUB_NAMES = {
    quality: 'quality ratings',
    gf: 'growth forms',
    exclude: 'removed photos',
    flag: 'triage flags',
    use: 'triage suggestions',
    mont: 'look-alike montages',
    crop: 'crops',
    rot: 'rotations',
    single: 'several corals',
    tile: 'tile photos',
    auto: 'auto-sort',
    retest: 'auto-sort',
    content: 'sheet edits',
    points: 'points to handle',
    review: 'review answers',
    reps: 'report statuses'
  };
  const pubNames = (parts, word = t => `${t} `, seen = () => []) => [
    ...new Set(
      parts.flatMap(p => {
        if (p.t) return [`${word(p.t)}curation`];
        if (p.k === 'genera') return [`${p.n} ${p.n > 1 ? 'genera' : 'genus'}`];
        if (p.k === 'seen') {
          const s = seen();
          return s.length ? s : ['set-aside marks'];
        }
        return [PUB_NAMES[p.k] || p.k];
      })
    )
  ];
  const API = {pubCount, pubPartsOf, pubPart, pubMore, pubLeft, pubTimesOnly, pubNames, PUB_TIMES, PUB_NONE};
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else Object.assign(root, API);
})(this);
