#!/usr/bin/env node
// REE-386 calibration batch: the coral photos in play that carry Pierre's quality 1-3 (curation.json quality), and a
// seeded, stratified draw of about 150 of them to judge blind on the 1-5 ease grid (judging/GRID.md, judging/BRIEF.md
// "Ease: 1 to 5"). Pierre's P7 OK, 2026-12-03 10:43 Manila («Oui, plutôt»): this batch only.
//
// The pool is the games' as core.js builds it (POOLS.slots: applyCuration, applySlots, the game list of every game genus,
// the Research Grade rule off data.json gen), with each photo's view, genus and family. Nobody looked at a photo to
// choose it: the draw reads only the view, Pierre's quality, the genus and the family.
//
// The draw (seed SEED, mulberry32):
//   - 9 cells, view (wide, medium, macro) x Pierre's quality (1, 2, 3), PER_CELL photos each (all of a smaller cell);
//   - within a cell, a round robin over the genera in a seeded order, one photo per genus per round, so the genera spread;
//   - then the Fungiidae (the mushroom pose) topped up to FUNGI photos from the cells' leftovers, seeded too.
// The blind list (`--blind`) leaves Pierre's quality out; the key (`--key`) holds it, read only after the judging.
//
//   node tools/studies/ree386/sample.js --counts         the pool's counts by view, quality and family
//   node tools/studies/ree386/sample.js --blind OUT.json the sample without his quality (what the judge reads)
//   node tools/studies/ree386/sample.js --key OUT.json   the sample with his quality (read after the judging)
'use strict';
const fs = require('fs'),
  path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const C = require(path.join(ROOT, 'core.js'));
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

const SEED = 20261203,
  PER_CELL = 22,
  FUNGI = 24,
  VIEWS = ['wide', 'medium', 'macro'],
  PHOTO_BASE = 'https://pub-934250f83b884a4f890497f2027ce251.r2.dev/img/';

function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffle = (L, rnd) => {
  const a = L.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// The photos in play, once each: {f, genus, fam, view, q (his quality or null), form, src, own, imr}.
function pool() {
  const raw = read('data.json'),
    cur = read('curation.json'),
    forms = read('forms.json'),
    d = JSON.parse(JSON.stringify(raw));
  C.applyCuration(d, cur);
  C.applySlots(d, cur);
  if (d.x) {
    const x = {gen: d.x.gen, course: {}, cand: d.cand};
    C.applyCuration(x, cur);
    C.applySlots(x, cur);
  }
  const Q = cur.quality || {},
    GF = Object.assign({}, forms.gf || {}, cur.gf || {}),
    seen = new Set(),
    out = [];
  C.gameOf(raw).forEach(n => {
    const g = d.gen[n] || ((d.x || {}).gen || {})[n];
    if (!g) return;
    VIEWS.forEach(v =>
      (((g.sl || {})[v] || {}).game || [])
        .filter(p => !g.x || p.own || !p.gid)
        .forEach(p => {
          if (seen.has(p.f)) return;
          seen.add(p.f);
          const q = [1, 2, 3].includes(Q[p.f]) ? Q[p.f] : null;
          out.push({f: p.f, genus: n, fam: g.fam || '', view: v, q, form: String(GF[p.f] || '').replace('p', '') || null,
            levels: g.levels || 3, own: !!p.own, imr: /^imrl?-/.test(p.f), obs: p.o || null});
        })
    );
  });
  return out;
}

function draw(P) {
  const rnd = mulberry32(SEED),
    rated = P.filter(p => p.q),
    picked = [],
    left = [];
  VIEWS.forEach(v =>
    [1, 2, 3].forEach(q => {
      const cell = rated.filter(p => p.view === v && p.q === q),
        byG = {};
      shuffle(cell, rnd).forEach(p => (byG[p.genus] = byG[p.genus] || []).push(p));
      const order = shuffle(Object.keys(byG).sort(), rnd),
        got = [];
      for (let round = 0; got.length < PER_CELL && order.some(n => byG[n].length); round++)
        order.forEach(n => {
          if (got.length < PER_CELL && byG[n].length) got.push(byG[n].shift());
        });
      picked.push(...got);
      Object.values(byG).forEach(L => left.push(...L));
    })
  );
  const fungi = picked.filter(p => p.fam === 'Fungiidae').length,
    more = shuffle(left.filter(p => p.fam === 'Fungiidae').sort((a, b) => (a.f < b.f ? -1 : 1)), rnd).slice(
      0,
      Math.max(0, FUNGI - fungi)
    );
  picked.push(...more.map(p => ({...p, topup: true})));
  return picked.map((p, i) => ({n: i + 1, ...p, image: PHOTO_BASE + p.f + '.webp'}));
}

function counts(P) {
  const rated = P.filter(p => p.q),
    t = {};
  rated.forEach(p => {
    const k = p.view + ' q' + p.q;
    t[k] = (t[k] || 0) + 1;
  });
  console.log('in play', P.length, 'with his quality', rated.length);
  console.log(t);
  console.log('Fungiidae rated', rated.filter(p => p.fam === 'Fungiidae').length,
    'genera rated', new Set(rated.map(p => p.genus)).size);
}

const [mode, out] = process.argv.slice(2);
const P = pool();
if (mode === '--counts') counts(P);
else if (mode === '--blind' || mode === '--key') {
  // The judge's order is shuffled again (seeded), so a block of one view and quality never sits together.
  const S = shuffle(draw(P), mulberry32(SEED + 1)).map((p, i) => ({...p, n: i + 1}));
  const rows = S.map(p => {
    const r = {n: p.n, f: p.f, genus: p.genus, fam: p.fam, view: p.view, form: p.form, image: p.image};
    if (mode === '--key') Object.assign(r, {q: p.q, topup: !!p.topup});
    return r;
  });
  fs.writeFileSync(out, JSON.stringify({seed: SEED, per_cell: PER_CELL, fungi: FUNGI, n: rows.length, photos: rows}, null, 1) + '\n');
  console.log('wrote', rows.length, 'photos to', out);
} else {
  console.error('usage: sample.js --counts | --blind OUT.json | --key OUT.json');
  process.exit(2);
}
