#!/usr/bin/env node
// REE-420 study A, part 3 ("What an included sample would need"): the sample of Poor coral photos that enter by the
// sure rule once Poor is no gate (REE-422 (3), docs/decisions/2026-12-10-coral-poor-enter.md), with the judged quality
// of each at its entry. The log has every other column; the reading is part 3's R1 to R3 (poor.js) with the same gate,
// read on these photos once they are in play.
//
//   node tools/studies/ree420/poor_sample.js           prints the counts
//   node tools/studies/ree420/poor_sample.js --write   writes out/poor-sample.json
//
// The file is a snapshot taken at the switch (the PR that removed the exception poorOut): once the photos enter, they
// leave the candidates and a new run would list fewer. It is written once and kept as it is.
//
// Inputs, all public files of the repository: data/suggest.json (the pass's judgements), data/cand.json (the coral
// candidates), curation.json (the auto-sort's log and Pierre's decisions). No answer, device or name is read.
// A photo is in the sample when it is a coral candidate whose judgement is Poor (quality 1) and a sure add today
// (autosort.js autoSure), and Pierre has not decided it himself. How it enters:
//   back   the run had set it aside (log code exactly r): the route back (autosort.js poorBack) adds it
//   check  a Check of its rejection waits for his answer (?r): the run now applies it as an add, still blind to him
//   new    not decided yet: the run adds it like any sure add
// Each enters at a load of the admin, up to its cell's cap (Pierre's own outside every cap), and plays after his Publish.
const fs = require('fs'),
  path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..'),
  A = require(path.join(ROOT, 'autosort.js')),
  read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')),
  OUT = path.join(__dirname, 'out', 'poor-sample.json');

function sample() {
  const cur = read('curation.json'),
    J = A.visualOnly(read('data/suggest.json')).cand || {},
    cand = read('data/cand.json').cand || {},
    idx = A.autoIdx(cur),
    seen = cur.seen || {},
    added = new Set(Object.values(cur.genera || {}).flatMap(k => Object.keys(k.add || {}))),
    out = {};
  Object.entries(cand).forEach(([g, L]) =>
    (L || []).forEach(p => {
      const j = J[p.f],
        s = j && j.q === 1 && A.autoSure(j);
      if (!s || s.keep !== 'add' || added.has(p.f) || (cur.exclude || {})[p.f]) return;
      const x = idx[p.f],
        rej = !!seen['cand:' + p.f],
        how = x && x.code === 'r' && rej ? 'back' : x && x.d.held && !rej ? 'check' : !x && !rej ? 'new' : null;
      if (how) out[p.f] = {g, v: s.view, q: 1, how, ...(p.own ? {own: 1} : {})};
    })
  );
  return Object.fromEntries(Object.keys(out).sort().map(f => [f, out[f]]));
}

const S = sample();
if (process.argv.includes('--write'))
  fs.writeFileSync(OUT, JSON.stringify({photos: S}, null, 0).replace(/\},"/g, '},\n"').replace(/^\{"photos":\{/, '{"photos":{\n') + '\n');
const by = k => Object.values(S).reduce((o, p) => ((o[p[k]] = (o[p[k]] || 0) + 1), o), {});
console.log(`${Object.keys(S).length} Poor coral photos: by entry ${JSON.stringify(by('how'))}, by view ${JSON.stringify(by('v'))}`);
