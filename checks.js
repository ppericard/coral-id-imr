// Photo checks, in the admin's Inbox › To do › Photo checks (admin-checks.js; docs/spec/photo-checks.md): pure functions,
// no DOM, for the admin and the tests (tests/checks.test.js). Loaded by admin.html only.
// A set is a list of game photos an agent proposes to look at, each with what changed (data/photo-checks.json, written by
// agents in a pull request, never curation.json: rule A1). A photo carries its proposal: `exclude` (out of the game for
// good, as the admin's Remove), `move` (to the species `to` iNaturalist now gives, where we teach it, as Not this) or
// `look` (nothing proposed: he looks, and may exclude). Pierre decides each row on one screen and applies them all at
// once into his draft, one Undo step; Publish sends them. A row is done when its photo is excluded or moved in the draft.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports,
    A = node ? require('./autosort.js') : root;
  const CHECK_ACTS = ['exclude', 'move', 'look'],
    CHECK_KEEP = 'keep';
  const str = x => typeof x === 'string' && x.trim() !== '',
    ID = /^[a-z0-9]+(-[a-z0-9]+)*$/,
    DAY = /^\d{4}-\d{2}-\d{2}$/,
    // a photo address: https, or a file of the site's img/ (a lecture photo)
    src = x => str(x) && (/^https:\/\//.test(x) || /^img\/[\w.-]+$/.test(x));
  // What is wrong with one item (messages; empty when its shape is right). subjects: the subject ids an item may name.
  const itemProblems = (it, subjects) => {
    if (!it || typeof it !== 'object') return ['not an object'];
    const bad = [];
    ['f', 'unit', 'sp', 'now'].forEach(k => !str(it[k]) && bad.push(`no ${k}`));
    if (!(subjects || []).includes(it.subject)) bad.push(`subject ${it.subject} is not one of ${(subjects || []).join(', ')}`);
    if (!CHECK_ACTS.includes(it.act)) bad.push(`act must be one of ${CHECK_ACTS.join(', ')}`);
    if (!src(it.img)) bad.push('img must be an https address or a file of img/');
    ['big', 'o'].forEach(k => it[k] !== undefined && !/^https:\/\//.test(it[k] || '') && bad.push(`${k} must be an https address`));
    if (it.act === 'move') {
      if (!str(it.to) || !str(it.toName)) bad.push('a move names its species: to and toName');
      if (it.to === it.unit) bad.push('a move goes to another species than its own');
    } else if (it.to !== undefined || it.toName !== undefined) bad.push('only a move has to and toName');
    return bad;
  };
  // What is wrong with the file (messages; empty when its shape is right): the admin leaves a set with a problem out and
  // names it, the unit test fails on any.
  const checkProblems = (J, subjects) => {
    if (!J || typeof J !== 'object') return ['not an object'];
    const bad = [];
    if (J.v !== 1) bad.push('v must be 1');
    if (!Array.isArray(J.sets)) return [...bad, 'sets must be a list'];
    const sets = new Set(),
      photos = new Set();
    J.sets.forEach((S, i) => {
      const w = `set ${i} (${(S && S.id) || '?'})`;
      if (!S || typeof S !== 'object') return bad.push(`${w}: not an object`);
      if (!(str(S.id) && ID.test(S.id))) bad.push(`${w}: id must be lower-case words joined by -`);
      if (sets.has(S.id)) bad.push(`${w}: id used twice`);
      sets.add(S.id);
      if (!str(S.name)) bad.push(`${w}: no name`);
      if (!DAY.test(S.at || '')) bad.push(`${w}: at must be YYYY-MM-DD`);
      if (S.issue !== undefined && !/^REE-\d+$/.test(S.issue)) bad.push(`${w}: issue must be REE-<n>`);
      if (!Array.isArray(S.groups) || !S.groups.length) return bad.push(`${w}: groups must be a non-empty list`);
      const gs = new Set();
      S.groups.forEach((G, j) => {
        const g = `${w}, group ${j} (${(G && G.id) || '?'})`;
        if (!G || typeof G !== 'object') return bad.push(`${g}: not an object`);
        if (!(str(G.id) && ID.test(G.id))) bad.push(`${g}: id must be lower-case words joined by -`);
        if (gs.has(G.id)) bad.push(`${g}: id used twice in the set`);
        gs.add(G.id);
        if (!str(G.title)) bad.push(`${g}: no title`);
        if (!Array.isArray(G.items) || !G.items.length) return bad.push(`${g}: items must be a non-empty list`);
        G.items.forEach((it, k) => {
          itemProblems(it, subjects).forEach(x => bad.push(`${g}, item ${k} (${(it && it.f) || '?'}): ${x}`));
          // a photo once per set: his choice is per photo
          if (it && photos.has(`${S.id}|${it.f}`)) bad.push(`${g}, item ${k}: photo ${it.f} twice in the set`);
          if (it) photos.add(`${S.id}|${it.f}`);
        });
      });
    });
    return bad;
  };
  // The sets, groups and items as a flat list of [set, group, item].
  const checkRows = J => ((J && J.sets) || []).flatMap(S => S.groups.flatMap(G => G.items.map(it => [S, G, it])));
  // The choices a row offers, the proposal first: Keep is leaving the photo as it is.
  const checkChoices = it =>
    it.act === 'move' ? ['move', 'exclude', CHECK_KEEP] : it.act === 'exclude' ? ['exclude', CHECK_KEEP] : [CHECK_KEEP, 'exclude'];
  // The choice a row opens on: its proposal; a look proposes nothing, so Keep.
  const checkDefault = it => (it.act === 'look' ? CHECK_KEEP : it.act);
  // The state of an item in its subject's part P of the draft (curation.json: the part of a subject with its own, else the
  // top level): 'removed' (excluded: the admin's Remove), 'moved' (sent to another species with Not this), or ''.
  // A flat subject keeps a move (Not this genus) and the old Remove's hide list under each unit of `genera`
  // (`genera[unit].out`, `.hide`), a tree subject's `genera` holds the units' covers and featured photos only.
  const checkState = (it, P) => {
    const p = P || {},
      G = Object.values(p.genera || {}).filter(k => k && typeof k === 'object');
    if ((p.exclude || {})[it.f] || G.some(k => (k.hide || []).includes(it.f))) return 'removed';
    return checkDest(it, p) ? 'moved' : '';
  };
  // Where the draft sent the photo (its Not this: a species id, 'x' for no game species, a flat subject's other genus), or ''.
  const checkDest = (it, P) => {
    const p = P || {},
      k = Object.values(p.genera || {}).find(g => g && typeof g === 'object' && (g.out || {})[it.f]);
    return (p.out || {})[it.f] || (k ? k.out[it.f] : '');
  };
  // What a done row says: Removed; Moved to the species it was proposed for only when it went there, else just Moved (it may
  // have gone to no game species or another unit through the Tree's Not this); '' while it is not done.
  const checkWord = (it, P) => {
    const st = checkState(it, P);
    return st === 'removed' ? 'Removed' : st ? (it.to && checkDest(it, P) === it.to ? `Moved to ${it.toName}` : 'Moved') : '';
  };
  // The part P without the done state of these items (their exclude, move and hide entries; pure): a copy where every
  // proposal is open, for a test that must not depend on what Pierre has published (tests/admin.smoke.js).
  const checkClear = (P, items) => {
    const fs = new Set(items.map(it => it.f)),
      drop = o => Object.fromEntries(Object.entries(o || {}).filter(([f]) => !fs.has(f))),
      N = {...(P || {})};
    ['exclude', 'out'].forEach(k => k in N && (N[k] = drop(N[k])));
    if (N.genera)
      N.genera = Object.fromEntries(
        Object.entries(N.genera).map(([u, g]) => {
          if (!g || typeof g !== 'object') return [u, g];
          const h = {...g};
          if (h.out) h.out = drop(h.out);
          if (h.hide) h.hide = h.hide.filter(f => !fs.has(f));
          return [u, h];
        })
      );
    return N;
  };
  // The history after a batch of n saves: the n steps they pushed (the last n, whatever the history's limit cut from its
  // front meanwhile) folded into the first, the draft as it was before the batch, so one Undo gives it back.
  const checkFold = (H, n) => (n > 1 && H.length >= n ? H.slice(0, H.length - n + 1) : H);
  // The rows still to answer: a proposal (not a look) whose photo the draft has neither excluded nor moved. partOf(it): the
  // subject's part of the draft the item names.
  const checkOpen = (S, partOf) => S.groups.flatMap(G => G.items).filter(it => it.act !== 'look' && !checkState(it, partOf(it)));
  // The rows a choice map would apply (sel: {photo: choice}, a row not in it takes its default): [item, choice] for every
  // row not done whose choice is not Keep.
  const checkPlan = (S, sel, partOf) =>
    S.groups
      .flatMap(G => G.items)
      .map(it => [it, (sel || {})[it.f] || checkDefault(it)])
      .filter(([it, c]) => c !== CHECK_KEEP && checkChoices(it).includes(c) && !checkState(it, partOf(it)));
  // The change of a row of a subject whose photos sit in a part of their own (a tree subject: units are species ids), pure:
  // the photo leaves the featured photos and covers (treeDrop scans every unit), then is excluded (autosort.js treeExclude:
  // its add goes, imports skip it) or sent to the species `to` as its candidate (treeNotThis: the Not this the tile offers).
  // Only the admin's apply calls it: sending a photo to another species is his call, never an agent's (rule A1).
  const checkTree = (P, it, choice) => {
    const D = A.treeDrop(P || {}, '', it.f);
    return choice === 'move' ? A.treeNotThis(D, it.f, it.to, it.unit) : A.treeExclude(D, it.f);
  };
  const API = {
    CHECK_ACTS,
    CHECK_KEEP,
    checkProblems,
    checkRows,
    checkChoices,
    checkDefault,
    checkState,
    checkDest,
    checkWord,
    checkClear,
    checkFold,
    checkOpen,
    checkPlan,
    checkTree
  };
  if (node) module.exports = API;
  else Object.assign(root, API);
})(this);
