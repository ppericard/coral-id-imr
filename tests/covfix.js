// Seeded random fixtures for the Coverage Gap's property tests (REE-370): the tree subjects' (treeFix) and the corals'
// (coralFix). Each builds a draft with every kind of exclusion the game's rules know and a judgement sequence on every
// photo, so the tests compare the Gap's projection with the game's own count on the projected draft over many drafts.
// No network, no real names: every id and observation is made up.

// A small seeded generator (mulberry32): the same seed gives the same fixture on every machine.
function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  return {next, int, chance: p => next() < p, pick: a => a[Math.floor(next() * a.length)]};
}

const DAYS = ['2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29'];

// ---- the tree subjects: candidates, judgements, a curation part with its log, the game's records ----
// Returns what autosort.js treeAfter takes: {cands, sug, species, F, plays, cur, at, gj, day}; cur is the whole draft the
// admin holds (its fish part F, and the top-level exclude).
function treeFix(seed) {
  const r = rng(seed),
    SIDS = ['s1', 's2', 's3'],
    OBS = [1, 2, 3, 4, 5, 6].map(i => 'https://www.inaturalist.org/observations/' + (7000 + i)),
    species = Object.fromEntries(SIDS.map(s => [s, {tgt: r.int(1, 4)}])),
    cands = {},
    all = [];
  let id = 500;
  SIDS.forEach(s => {
    cands[s] = Array.from({length: r.int(3, 7)}, () => {
      const n = id++,
        p = {f: `fish-${s}-cand-${n}`, ...(r.chance(0.85) ? {o: r.pick(OBS)} : {}), n, sid: s};
      all.push(p);
      return {f: p.f, ...(p.o ? {o: p.o} : {})};
    });
  });
  const tag = (c, more = '') => `p1g1ss${c}${more}`,
    judge = () => {
      const k = r.next();
      if (k < 0.15) return undefined; // not judged
      const e = r.int(1, 5),
        c = r.pick(['1', 's', 'o', '1', 's', 'o', 'k', 'x', 'm']),
        base = {k: r.pick(['best', 'best', 'alt']), e, jt: tag(c, r.chance(0.1) ? 'a' : r.chance(0.1) ? 'j' : '')};
      if (k < 0.3) return {k: 'dup'}; // a sure rejection: a near-duplicate
      if (k < 0.36) return {...base, egg: 1}; // an egg mass
      if (k < 0.45) return {...base, u: ['v']}; // unsure
      return base;
    },
    sug = {};
  all.forEach(p => {
    const j = judge();
    if (j) sug[p.f] = j;
  });
  const F = {add: {}, seen: {}, exclude: {}, out: {}, tags: {}, kept: {}, auto: {}},
    at = {},
    log = (day, f, code) => ((F.auto[day] = F.auto[day] || {})[f] = code);
  all.forEach(p => {
    const day = r.pick(DAYS);
    const how = r.next();
    if (how < 0.3) {
      // in the curation as the run's own add (its log code a, the tags it wrote), or his
      F.add[p.f] = r.chance(0.9) ? p.sid : r.pick(SIDS);
      if (r.chance(0.7)) {
        F.tags[p.f] = tag(r.pick(['1', 's', 'o']));
        log(day, p.f, 'at' + (r.chance(0.2) ? 'e' : '') + (r.chance(0.15) ? '@' + r.int(1, 99).toString(36) : ''));
      }
      if (r.chance(0.08)) F.tags[p.f] = tag(r.pick(['k', 'm', 'x', 'o'])); // his tag, whatever the pass says
      if (r.chance(0.07)) F.seen[p.f] = 1;
      if (r.chance(0.05)) F.exclude[p.f] = 'x';
      if (r.chance(0.06)) F.out[p.f] = r.pick(SIDS);
      if (r.chance(0.06)) F.kept[p.f] = 1;
      if (r.chance(0.06)) log(day, p.f, '-a');
    } else if (how < 0.45) {
      F.seen[p.f] = 1; // rejected: by the run (log r) or by him
      if (r.chance(0.6)) log(day, p.f, r.pick(['r', 'r', '-r', 'r@' + r.int(1, 99).toString(36)]));
      if (r.chance(0.1)) F.tags[p.f] = tag('1');
    } else if (how < 0.52) {
      log(day, p.f, r.pick(['?a', '?r'])); // a Check waiting for his answer
    } else if (how < 0.56) F.exclude[p.f] = 'x';
    else if (how < 0.6) F.out[p.f] = r.pick(SIDS.concat(['x']));
    else if (how < 0.64) F.tags[p.f] = tag(r.pick(['k', 'o', '1', 'm']));
    if (r.chance(0.8)) at[p.f] = r.pick(DAYS);
  });
  // a stale add of a photo no list holds
  if (r.chance(0.3)) F.add['fish-gone-' + id] = r.pick(SIDS);
  const plays = [],
    gj = {};
  SIDS.forEach(s =>
    Array.from({length: r.int(0, 3)}, () => {
      // a record of the game: one of a candidate's own photo (same photo id, same observation) or another photo
      const twin = r.chance(0.5) ? r.pick(all) : null,
        n = twin ? twin.n : id++,
        rec = {
          f: 'fi' + n,
          sp: twin && r.chance(0.8) ? twin.sid : s,
          ...(twin ? (twin.o ? {o: twin.o} : {}) : {o: r.pick(OBS)}),
          auto: r.chance(0.6)
        };
      if (r.chance(0.7)) rec.jt = tag(r.pick(['1', 's', 'o', 'k']));
      plays.push(rec);
      if (rec.jt && r.chance(0.7)) gj[rec.f] = {e: r.int(1, 5), jt: rec.jt};
    })
  );
  // a game record's judgment under a candidate's own photo name, as the reference photos' are
  all.forEach(p => r.chance(0.08) && (gj[p.f] = {e: r.int(1, 5), jt: tag(r.pick(['k', 'o', '1']))}));
  const exclude = {};
  if (r.chance(0.3)) exclude[r.pick(all).f] = 'x';
  if (r.chance(0.2) && plays.length) exclude[r.pick(plays).f] = 'x';
  ['add', 'seen', 'exclude', 'out', 'tags', 'kept', 'auto'].forEach(k => !Object.keys(F[k]).length && r.chance(0.5) && delete F[k]);
  return {
    cands,
    sug,
    species,
    F,
    plays,
    cur: {exclude},
    at: f => at[f] || null,
    gj,
    day: '2026-11-30'
  };
}

// ---- the corals: genera with photos, candidates with judgements, the draft's every exclusion ----
// Returns {gen, cand, caps, draft, checks}: gen {genus: {x, views, more}} as data.json holds it, cand {genus: [candidate]}
// with their judgement j, caps {genus: cap}, the draft (curation) with each kind of exclusion on photos and candidates,
// and checks, the photos whose Check waits for the admin's answer (their log entry is in draft.auto).
function coralFix(seed) {
  const r = rng(seed),
    GENERA = ['G', 'X', 'K', 'M'], // G played, X a played extra (bonus), K an extra not played (Key-only), M several forms
    VW = ['wide', 'medium', 'macro'],
    gen = {},
    cand = {},
    caps = {},
    draft = {genera: {}, use: {}, exclude: {}, seen: {}, single: {}, auto: {}},
    checks = [];
  let id = 1;
  const o = () => 'o' + r.int(1, 14),
    photo = (more = {}) => ({f: 'p' + id++, o: r.chance(0.9) ? o() : undefined, ...(r.chance(0.3) ? {own: true} : {}), ...more});
  GENERA.forEach(n => {
    const g = {
      x: n === 'X' || n === 'K',
      levels: r.pick([2, 3, 3]),
      views: {wide: [], medium: [], macro: []},
      more: {wide: [], medium: [], macro: []}
    };
    if (n === 'M') g.forms = ['a', 'b', 'c'];
    caps[n] = r.int(1, 6);
    const e = {};
    VW.forEach(v => {
      for (let i = r.int(0, 4); i > 0; i--) {
        const p = photo(r.chance(0.2) ? {gid: 'g' + r.int(1, 3)} : {});
        (r.chance(0.12) ? g.more[v] : g.views[v]).push(p);
        if (r.chance(0.08)) (e.hide = e.hide || []).push(p.f);
        if (r.chance(0.08)) draft.use[p.f] = 'ref';
        if (r.chance(0.06)) e.move = {...(e.move || {}), [p.f]: r.pick(VW)};
        if (r.chance(0.05)) draft.exclude[p.f] = 'x';
        if (r.chance(0.05)) draft.single[p.f] = 1;
      }
    });
    gen[n] = g;
    const list = [];
    for (let i = r.int(2, 9); i > 0; i--) {
      const p = photo({
        loc: r.pick(['dauin', 'ph', 'world']),
        ...(r.chance(0.2) ? {gid: 'g' + r.int(1, 3)} : {}),
        ...(r.chance(0.08) ? {multi: true} : {}),
        ...(r.chance(0.06) ? {extra: true} : {}),
        ...(r.chance(0.04) ? {mf: 'soft'} : {}),
        ...(r.chance(0.04) ? {from: 'Other'} : {})
      });
      const k = r.next();
      if (k < 0.12) {
        // not judged
      } else if (k < 0.2) p.j = {k: 'alt', v: r.pick(VW), q: 2, fm: 'B'};
      else if (k < 0.27) p.j = {k: 'dup'};
      else if (k < 0.31) p.j = {k: 'best', v: r.pick(VW), q: 1, fm: 'B'};
      else if (k < 0.35) p.j = {g: 'exclude'};
      else if (k < 0.4) p.j = {k: 'best', v: r.pick(VW), q: 2, fm: 'B', u: ['v']};
      else p.j = {k: 'best', v: r.pick(VW), q: r.pick([2, 3]), fm: r.pick(['B', 'B', 'x', 'M', ''])};
      // what the draft says of it: decided, rejected, already adopted, a stale hide, move or sheet-only mark, a Check waiting
      const d = r.next();
      if (d < 0.06) draft.seen['cand:' + p.f] = 1;
      else if (d < 0.1) e.add = {...(e.add || {}), [p.f]: r.pick(VW)};
      else if (d < 0.15) (e.hide = e.hide || []).push(p.f);
      else if (d < 0.2) e.move = {...(e.move || {}), [p.f]: r.pick(VW)};
      else if (d < 0.25) draft.use[p.f] = 'ref';
      else if (d < 0.3) draft.exclude[p.f] = 'x';
      else if (d < 0.38 && p.j && p.j.k === 'best') {
        checks.push(p.f);
        draft.auto['2026-11-29'] = {...(draft.auto['2026-11-29'] || {}), [p.f]: '?aw2B'};
      }
      list.push(p);
    }
    cand[n] = list;
    if (Object.keys(e).length) draft.genera[n] = e;
  });
  return {gen, cand, caps, draft, checks};
}

module.exports = {rng, treeFix, coralFix};
