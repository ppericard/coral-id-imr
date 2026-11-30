// Photos › Tree on the corals' side (#photos/tree/key/<node id>, #photos/tree/worms/<node id>; docs/ROADMAP.md "The Tree
// tab": one tree for any subject, the corals included). The corals' reader of the generic tree (taxtree.js): its trees, rows
// and tags, which admin.js TREE_BUILD flat reads (the tree subjects' are in admin.js: fuTreeOf, fuWormsOf); the page, the tree
// at the left and its keys are the same for every subject (admin.js renderTree, ttMount, treeMount).
//
// The two trees are the section the corals' build wrote (tools/tree_section.py: data/coral-tree.json, from data.json and
// data/names.json), read as every subject's is (taxtree.js ttSection); this file builds none:
// - Key: the IMR course's own grouping of the genera, the IMR lecture groups (data.json imrg, 1-11, the genus's ig), each
//   genus under the group the app shows it in (core.js lectureGroup: a ★ genus the lecture does not group sits with most
//   of its look-alikes, rule L5); the genera in no lecture group (Millepora, the bonus and Coral Finder key genera of
//   data.json x) under k:none. Never the Coral Finder key of data.json key: its branches are growth forms, and rule C4
//   forbids grouping genera by growth form (a genus also sits in several of its boxes: one parent per node here).
// - WoRMS: the family WoRMS files each genus under (data/names.json worms: the admin's extract of the reference of names that
//   tools/taxonomy.py writes; the admin never reads the reference itself), not the app's own family word (data.json fam, the IMR
//   wording: Pachyseris is in Pachyseridae for WoRMS, Agariciidae in the lecture). The file holds each genus's AphiaID
//   but no family's, so a family node's id is wf:<its name> (never w:, the namespace of an AphiaID).
// - The leaves are the genera, the corals' playable rank: every genus the admin has a page for (data.json gen and x.gen),
//   its id its name, one node in both views; each carries what the rows read: genus (its name), grp (its lecture group, 0 for
//   none), num (its slate number), slate, star. Their photos are chosen per genus (curation.json genera[<genus>]: the cover,
//   the featured photos, the views); a photo's species (its t) is only a name, never curated: so no species rank.
//
// The pure part (ctFilters) runs in Node too: tests/coraltree.test.js. admin.html loads this file before admin.js (a Tree
// address opened cold finds ctTree); its admin part reads admin.js's state and helpers only when called.
(function (root) {
  const inNode = typeof module !== 'undefined' && module.exports;
  // The Tree's tags as filters (beside All | IMR, as the fish's admin.js fuFilters): each a test on a node of the Key's
  // tree (here, on the genera: every coral tag is a genus's), read through the leaves (taxtree.js ttPass), so both views
  // show the same genera. Offered: ★ (the slate's starred genera, rule L5); the look-alikes, the pairs Photos ›
  // Look-alikes shows (the IMR lecture's and the Coral Finder text's: admin.js classicPairs), any or one; Needs work (a
  // genus whose ✓ Validated waits: admin.js needs), Candidates waiting (admin.js pending), Draft (a genus whose choices
  // changed since the published file: admin.js changed). No growth form, ever (rule C4). c: {pairs: [{k, A, B}], rows:
  // the content editor's pairs (admin-content.js pairRows), needs(n) → [what], waiting(n) → count, draft: [genera]}.
  // [{k, grp, t, on(node)}]. The look-alikes, as the fish's (admin.js fuFilters): the base's, then each pair the draft
  // holds an entry for (one he added with + Pair, a withdrawal), so its tools in the bar (structBar) can be reached; each
  // says when he added or withdrew it; Any look-alike, the pairs in force. L: the genera (the Key's leaf nodes).
  function ctFilters(L, c) {
    const P0 = (c && c.pairs) || [],
      PR = (c && c.rows) || [],
      byK = new Map(PR.map(r => [r.key, r])),
      ids = new Set(L.map(l => l.id)),
      nm = new Map(L.map(l => [l.id, l.name || l.id])), // each genus by its name: the menu names a pair by its genera
      P = [
        ...P0,
        ...PR.filter(r => r.e && !P0.some(p => p.k === r.key) && ids.has(r.a) && ids.has(r.b)).map(r => ({k: r.key, A: r.a, B: r.b}))
      ],
      live = p => !byK.has(p.k) || byK.get(p.k).v === 1,
      word = p => {
        const r = byK.get(p.k);
        return r && r.e && (r.state === 'fresh' || r.state === 'stale') ? (r.v === 1 ? ' (added)' : ' (withdrawn)') : '';
      },
      inP = new Set(P.filter(live).flatMap(p => [p.A, p.B])),
      dr = new Set((c && c.draft) || []),
      g = n => !!n.genus,
      out = [];
    if (L.some(l => l.star)) out.push({k: 'star', grp: 'Slate', t: '★ Starred', on: n => g(n) && !!n.star});
    if (P.length) out.push({k: 'look', grp: 'Look-alikes', t: 'Any look-alike', on: n => g(n) && inP.has(n.id)});
    P.forEach(p =>
      out.push({
        k: 'look:' + p.k,
        grp: 'Look-alikes',
        t: `${nm.get(p.A) || p.A} · ${nm.get(p.B) || p.B}${word(p)}`,
        on: n => n.id === p.A || n.id === p.B
      })
    );
    out.push(
      {k: 'work', grp: 'To do', t: 'Needs work', on: n => g(n) && !!(c && c.needs && c.needs(n.id).length)},
      {k: 'cand', grp: 'To do', t: 'Candidates waiting', on: n => g(n) && !!(c && c.waiting && c.waiting(n.id))},
      {k: 'draft', grp: 'To do', t: 'Draft', on: n => g(n) && dr.has(n.id)}
    );
    // The photos taken off the site and the excluded ones, found by their genus (the former Hidden and Excluded views; the
    // shared node-photos section's counts, admin-nodephotos.js npCount).
    if (c && c.removed) out.push({k: 'removed', grp: 'Photos', t: 'Removed photos', on: n => g(n) && !!c.removed(n.id)});
    if (c && c.excluded) out.push({k: 'excluded', grp: 'Photos', t: 'Excluded photos', on: n => g(n) && !!c.excluded(n.id)});
    return out;
  }
  const API = {ctFilters};
  if (inNode) module.exports = API;
  else Object.assign(root, API);
})(this);

// ---- The admin view (browser only: admin.js state and helpers) ----
// The two trees, built once per section (the build's: tools/tree_section.py, data/coral-tree.json, read through admin.js
// treeSecLoad): the Key and WoRMS (its problems, the build's with the tree's: a genus with no WoRMS record in data/names.json,
// reported in the bar). Empty trees while the section is not there.
let CTREES = null;
function ctTrees() {
  const S = TSEC[ASUBJ.id];
  if (CTREES && CTREES.s === S) return CTREES;
  const k = ttSection(S, 'key'),
    w = ttSection(S, 'worms'),
    K = ttBuild(k ? k.nodes : []),
    W = ttBuild(w ? w.nodes : []);
  W.problems = [...(w ? w.problems : []), ...W.problems];
  return (CTREES = {s: S, K, W});
}
// The tree of a Tree view (admin.js TREE, TREE_W).
const ctTree = v => (v === TREE_W ? ctTrees().W : ctTrees().K);
// A genus's photos on the site (its genus page's views: in play, not removed).
const ctOn = n => photos(n).filter(p => !hidden(n, p)).length;
// A node's content, the same in the tree's row and on a page's card: a genus as its row on the genus page's list (its
// cover, No. or ★, its photos, what it needs, ✓ Validated and the draft's dot); a group or a family its genera and photos,
// with the dot when a genus under it changed since the published file.
function ctRow(T) {
  const ch = new Set(changed()),
    nG = ttRoll(T, n => (n.genus ? 1 : 0)),
    nPh = ttRoll(T, n => (n.genus ? ctOn(n.id) : 0)),
    ph = id => `${nPh[id]} photo${nPh[id] === 1 ? '' : 's'}`,
    gn = id => `${nG[id]} ${nG[id] === 1 ? 'genus' : 'genera'}`,
    dot = '<span class="dots"><b class="dot" title="Draft not published yet">●</b></span>';
  const row = n => {
    if (!n.genus)
      return `<span class="adm-ttn${n.rank === 'family' ? '' : ' adm-ttk'}">${ttName(n)}<small>${ttRank(n)}${gn(n.id)} · ${ph(n.id)}</small></span>${ttLeaves(T, n.id).some(x => ch.has(x)) ? dot : ''}`;
    const m = n.id,
      g = GX(m),
      c = coverOf(m),
      e = entry(m),
      nd = needs(m);
    return `<span class="adm-g">${c ? `<img src="${img(c, 1)}" alt="" loading="lazy">` : '<span class="none"></span>'}<span>${uname(m)}
      <small>${ttRank(n)}${g.n ? 'No. ' + g.n : g.x ? 'not ' + ORG.short : '★'} · ${ph(m)}${nd.length ? ` · <b class="warnc" title="${esc(nd.join(' · '))}">${esc(nd[0])}</b>` : ''}</small></span><span class="dots">${e.ok ? (nd.length ? '<b class="dot warn" title="Validated, incomplete">!</b>' : '<b class="dot done" title="Validated">✓</b>') : ''}${ch.has(m) ? '<b class="dot" title="Draft not published yet">●</b>' : ''}</span></span>`;
  };
  // cnt: a node's genera in words, as the shared page counts a node above the leaves (admin.js renderTree)
  return {row, nG, ph, gn, cnt: gn};
}
