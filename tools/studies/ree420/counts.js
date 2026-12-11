#!/usr/bin/env node
// REE-420 study A: the counts behind the inventory (docs/reviews/2026-12-10-ree420-photo-model.md, parts 1 and 2). Read
// only, from the repository's own files; nothing is written but the printed tables (aggregates, no name).
//   node tools/studies/ree420/counts.js
const fs = require('fs'),
  path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const C = require(path.join(ROOT, 'core.js'));
const A = require(path.join(ROOT, 'autosort.js'));
const {built, readData, gamePhotos} = require(path.join(ROOT, 'tools', 'game_forms.js'));
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const tally = (L, k) => L.reduce((t, x) => ((t[k(x)] = (t[k(x)] || 0) + 1), t), {});
const show = (title, o) => console.log(title + ': ' + Object.entries(o).map(([k, v]) => `${k} ${v}`).join(', '));

const raw = readData(),
  cur = read('curation.json'),
  d = built(raw, cur),
  G = gamePhotos(d, raw),
  autoq = read('quality.json').q || {},
  SUG = A.visualOnly(read('data/suggest.json')),
  AI = A.autoIdx(cur);
const qOf = f => (cur.quality || {})[f] || (autoq[f] === 1 && /^imrl?-/.test(f) ? 2 : autoq[f] || 2);
// Who gave the quality in force: the auto-sort (its log lists the digit and the value is still that one), Pierre (any other
// value in curation.json quality), else the automatic rating (quality.json), else the default (Fair).
const whoQ = f => {
  const v = (cur.quality || {})[f],
    x = AI[f];
  if (v == null) return autoq[f] ? 'automatic' : 'default';
  return x && x.d.kind === 'a' && !x.d.check && !x.d.undone && x.d.q === v ? 'auto-sort' : 'Pierre';
};
const QN = {1: 'Poor', 2: 'Fair', 3: 'Good'};

console.log('== Corals in play (the game lists of core.js applySlots, every game genus) ==');
const GL = Object.values(G);
console.log('game photos', GL.length);
show('by view', tally(GL, p => p.view));
show('by quality', tally(GL, p => QN[qOf(p.f)]));
show('by quality and who rated', tally(GL, p => QN[qOf(p.f)] + '/' + whoQ(p.f)));
show('Poor by view', tally(
  GL.filter(p => qOf(p.f) === 1),
  p => p.view
));
// Colonies (observations) and the views each holds in play.
const recOf = {};
Object.entries(d.gen)
  .concat(Object.entries((d.x || {}).gen || {}))
  .forEach(([n, g]) =>
    Object.entries(g.sl || {}).forEach(([v, s]) => (s.game || []).forEach(p => G[p.f] && (recOf[p.f] = {...p, n, v, two: g.levels === 2})))
  );
const col = {};
Object.values(recOf).forEach(p => {
  const k = p.n + '|' + (p.o || p.f);
  (col[k] = col[k] || {n: p.n, two: p.two, v: {}, imr: !!p.imr}).v[p.v] = (col[k].v[p.v] || 0) + 1;
});
const CL = Object.values(col);
console.log('colonies (observations) in play', CL.length, '; IMR lecture photos count one colony each:', CL.filter(c => c.imr).length);
show(
  'three-level genera, colonies by the views they hold',
  tally(
    CL.filter(c => !c.two && !c.imr),
    c => ['wide', 'medium', 'macro'].filter(v => c.v[v]).join('+')
  )
);
show(
  'two-level genera, colonies by the views they hold',
  tally(
    CL.filter(c => c.two && !c.imr),
    c => ['wide', 'macro'].filter(v => c.v[v]).join('+')
  )
);
show(
  'colonies with more than one photo in one view',
  tally(CL, c => (Object.values(c.v).some(k => k > 1) ? 'yes' : 'no'))
);

console.log('\n== Coral candidates (data/cand.json) and the judging pass (data/suggest.json cand) ==');
const cand = read('data/cand.json').cand || {};
const added = new Set(Object.values(cur.genera || {}).flatMap(k => Object.keys(k.add || {})));
const st = (n, p) =>
  added.has(p.f) ? 'added' : (cur.exclude || {})[p.f] ? 'excluded' : (cur.seen || {})['cand:' + p.f] ? 'rejected' : 'waiting';
const CA = Object.entries(cand).flatMap(([n, L]) => L.map(p => ({n, p, j: (SUG.cand || {})[p.f] || null, st: st(n, p), x: AI[p.f]})));
console.log('candidates listed', CA.length);
show('state', tally(CA, c => c.st));
show('judged', tally(CA, c => (c.j ? 'judged' : 'not judged')));
const sureOf = c => {
  const j = c.j;
  if (!j) return 'not judged';
  if (j.u && j.u.length) return 'unsure: his';
  const s = A.autoSure(j);
  if (s) return s.keep === 'add' ? 'sure add (best, Fair or Good)' : s.keep === 'exclude' ? 'sure exclude' : 'sure reject: ' + s.why;
  if (j.g === 'cmp') return 'comparison plate: his';
  if (j.k === 'alt') return 'alt: his';
  return 'other: his';
};
show('what autoSure says, every listed candidate', tally(CA, sureOf));
show(
  'what autoSure says, the waiting ones',
  tally(
    CA.filter(c => c.st === 'waiting'),
    sureOf
  )
);
// The two coral-only rules, counted on the judged candidates with no doubt: what the tree subjects' rule would do.
const sure = CA.filter(c => c.j && !(c.j.u && c.j.u.length) && !c.j.g);
const alt = sure.filter(c => c.j.k === 'alt' && !c.j.m),
  poor = sure.filter(c => c.j.q === 1 && c.j.k !== 'dup' && !c.j.m);
console.log('sure alt, one coral (any quality)', alt.length, '; of them Fair or Good', alt.filter(c => c.j.q >= 2).length, '; his own', alt.filter(c => c.p.own).length);
show('  their state', tally(alt, c => c.st));
show('  their view', tally(alt, c => c.j.v || '?'));
console.log('sure Poor, one coral, best or alt', poor.length, '; his own', poor.filter(c => c.p.own).length);
show('  their keep', tally(poor, c => c.j.k || '?'));
show('  their state', tally(poor, c => c.st));
show('  their view', tally(poor, c => c.j.v || '?'));
show('judged quality of every judged candidate', tally(
  CA.filter(c => c.j && c.j.q),
  c => QN[c.j.q]
));
show('keep of every judged candidate', tally(
  CA.filter(c => c.j),
  c => c.j.k || (c.j.g ? 'aside' : '?')
));
// Observations whose candidates span several views, as the judging pass reads them (best per view).
const ob = {};
CA.filter(c => c.j && c.j.v && !c.j.g && c.j.k !== 'dup').forEach(c => ((ob[c.n + '|' + c.p.o] = ob[c.n + '|' + c.p.o] || new Set()).add(c.j.v)));
show('judged candidate observations by views (dup aside)', tally(Object.values(ob), s => [...s].sort().join('+')));
show('the corals\' auto log (curation.json auto)', tally(Object.values(AI), x => (x.d.check ? '?' : x.d.undone ? '-' : '') + x.d.kind));

const tree = (name, key, candFile, gameFile) => {
  console.log(`\n== ${name}: candidates (${candFile}), judgments (data/suggest.json ${key}), play (${gameFile}) ==`);
  const S = (SUG[key] || {}),
    F = cur[key] || {},
    L = Object.values(read(candFile).cand || {}).flat();
  console.log('candidates listed', L.length, '; judged', L.filter(p => S[p.f]).length);
  const out = p => {
    const j = S[p.f];
    if (!j) return 'not judged';
    const s = A.treeSure(j);
    if (!s) return 'his (unsure or not sorted)';
    return s.keep === 'add' ? 'sure add: ' + (j.k || 'best') : 'sure reject: ' + s.why;
  };
  show('what treeSure says', tally(L, out));
  const adds = L.filter(p => S[p.f] && (A.treeSure(S[p.f]) || {}).keep === 'add');
  show('ease of the sure adds', tally(adds, p => S[p.f].e));
  show('clarity of the sure adds', tally(adds, p => S[p.f].jt[4]));
  show('the auto log', tally(Object.values(A.treeIdx(F)), x => (x.d.check ? '?' : x.d.undone ? '-' : '') + x.d.kind));
  const game = Object.values(C.treeGameRead(read(gameFile)).photos || {}).flat();
  console.log('photos in play', game.length, '; observations', new Set(game.map(p => p.o || p.f)).size);
  show('by route', tally(game, p => p.auto || 'his add'));
  show('by ease', tally(game, p => p.e || '?'));
  show('by clarity', tally(game, p => (p.jt || '?')[4] || '?'));
  const per = tally(game, p => p.o || p.f);
  show('observations by photos in play', tally(Object.values(per), k => (k > 3 ? '4+' : k)));
};
tree('Fish', 'fish', 'data/fish-cand.json', 'fish-game.json');
tree('Sea slugs', 'seaslug', 'data/seaslug-cand.json', 'seaslug-game.json');
