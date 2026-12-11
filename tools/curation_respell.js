#!/usr/bin/env node
// curation.json respelt into the scheme, all three subjects (REE-256, lane F4; docs/reviews/2026-12-11-id-scheme-plan.md §4.2).
// Every unit a choice of Pierre's names (a key, a pair, a "Not this" destination, a flag's unit, a species value) goes from the
// spelling it was minted in (Acropora, f:Damselfishes, s091) to its id in full, subject:rank:Key (docs/spec/data.md "Unit ids
// and the registry"). Spelling only: no choice, photo, view, date or note changes, no key moves in the file, and the file keeps
// its format (two-space JSON, one final newline).
//
//   node tools/curation_respell.js                 respells ./curation.json in place (idempotent: a respelt file is left untouched)
//   node tools/curation_respell.js --check         changes nothing, exits 1 when the file still holds a unit in the old spelling
//   node tools/curation_respell.js --verify OLD    changes nothing, exits 1 unless the file is OLD respelt, and OLD again when each
//                                                  new id is read back to the old spelling through the registry (data/units.json,
//                                                  not this script's own table)
//   a file argument other than a flag names the file to read and write (default curation.json at the repository root)
//
// Rule A1 forbids a pull request to write curation.json; Pierre's one-off exception for the spelling alone is the point of the
// pull request that carries this script (REE-256 plan §5, question 1, option a). The script is meant to be run on main's current
// copy right before the merge, never on a stale one: `git checkout origin/main -- curation.json && node tools/curation_respell.js`.
//
// Where the units sit (the same places core.js idsOfFile reads, tests/idswitchcoral.test.js lists them), per subject's part
// (SUBJECTS admin.cur: the corals' part is the top level, the fish's `fish`, the sea slugs' `seaslug`):
//   all subjects  genera {unit: record}, mont {"A|B": pick}, content {nodes: {unit: {slot[/unit]: entry}}, pairs: {"A|B": entry}}
//   the corals    genera[genus].out {photo: unit | 'cmp'}; flag.*.genus is a name to show, never a unit, and stays
//   tree subjects genera[unit].feat {species: [photos]}, add {photo: species}, out {photo: species}, cn {species: [names]},
//                 names {name: {family: 'on' | 'often' | 'off'}}, flag.*.unit and flag.*.sp
// A species is named by its full id: fish:species:s091 for the fish (their names are by common name), seaslug:sciname:s119434 for
// the sea slugs (by scientific name only), each by the subject's first kind of name (SUBJECTS names), as core.js spUnitId.
const fs = require('fs'),
  path = require('path');
const CORE = require('../core.js');

const ROOT = path.join(__dirname, '..');

// K1's names (core/ids.js idOf, idParts, lane 1) are not on main yet: this block is the whole local stand-in. When K1 merges,
// `parts` becomes its idParts and `up` builds its id with idOf(subject, rank, key) from the Key idUp finds.
const parts = id => CORE.idParts(id);
const up = (id, subject) => CORE.idUp(id, subject);

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const subjectOf = id => CORE.SUBJECTS.find(S => S.id === id);

// A tally of what moved, by slot, and a list of what could not: a value no unit of its subject comes from.
function respell(cur) {
  const tally = {},
    problems = [];
  const count = slot => (tally[slot] = (tally[slot] || 0) + 1);

  // One unit id of subject S at a slot: a unit of the subject (rank among `ranks`) in the scheme, else a problem and the value
  // as it was. A value already in the scheme passes (idUp leaves it), so a second run moves nothing.
  const unit = (S, ranks, slot) => v => {
    if (typeof v !== 'string') return v;
    const id = up(v, S.id),
      p = parts(id);
    if (!p || p.subject !== S.id || !ranks.includes(p.rank)) {
      problems.push(`${S.id} ${slot}: ${JSON.stringify(v)} is no ${ranks.join(' or ')} of ${S.id}`);
      return v;
    }
    if (id !== v) count(`${S.id} ${slot}`);
    return id;
  };
  // A species of a tree subject by its record's id (s091), as the subject names it first: fish:species:s091.
  const species = (S, slot) => {
    const lv = S.names[0],
      rank = CORE.ID_RANKS[lv];
    return v => {
      if (typeof v !== 'string') return v;
      const id = parts(v) ? v : CORE.spUnitId(lv, v, S.id),
        p = parts(id);
      if (!p || p.subject !== S.id || p.rank !== rank) {
        problems.push(`${S.id} ${slot}: ${JSON.stringify(v)} is no species of ${S.id}`);
        return v;
      }
      if (id !== v) count(`${S.id} ${slot}`);
      return id;
    };
  };
  // A pair "A|B": each half by f, the order kept.
  const pair = f => k =>
    String(k)
      .split('|')
      .map(f)
      .join('|');
  // An object with its keys by f and its values by g, in order; two keys that reach one id are a problem (the first is kept).
  const remap = (o, f, g, slot, S) => {
    if (!isObj(o)) return o;
    const out = {};
    Object.keys(o).forEach(k => {
      const j = f(k);
      if (Object.prototype.hasOwnProperty.call(out, j)) {
        problems.push(`${S.id} ${slot}: ${JSON.stringify(k)} and another key reach ${JSON.stringify(j)}`);
        return;
      }
      Object.defineProperty(out, j, {value: g(o[k], k), enumerable: true, writable: true, configurable: true});
    });
    return out;
  };
  const id = x => x;

  function flatPart(S) {
    // the corals' part is the top level of the file: genera, mont and content by core.js's own reader of it (the unit of a
    // genus name is its capitalised word), then the unit slots checked one by one
    const U = unit(S, ['genus'], 'genera'),
      f = v => (typeof v === 'string' && /^[A-Z]/.test(v) ? U(v) : v);
    const out = {...cur};
    if (isObj(cur.genera))
      out.genera = remap(
        cur.genera,
        U,
        r => {
          if (!isObj(r) || !isObj(r.out)) return r;
          return {...r, out: remap(r.out, id, t => (typeof t === 'string' && t !== 'cmp' ? unit(S, ['genus'], 'out')(t) : t), 'out', S)};
        },
        'genera',
        S
      );
    if (isObj(cur.mont)) out.mont = remap(cur.mont, pair(unit(S, ['genus'], 'mont')), id, 'mont', S);
    if (isObj(cur.content)) out.content = content(cur.content, S, f);
    return out;
  }

  // The content editor's edits: nodes {unit: {slot: entry}} (a slot may be keyed name/unit) and pairs {"A|B": entry}.
  function content(c, S, f) {
    const out = {...c};
    const slot = k => {
      const j = String(k).indexOf('/');
      return j > 0 && /^[A-Za-z.]+$/.test(k.slice(0, j)) ? k.slice(0, j + 1) + f(k.slice(j + 1)) : k;
    };
    if (isObj(c.nodes)) out.nodes = remap(c.nodes, f, n => remap(n, slot, id, 'content slot', S), 'content nodes', S);
    if (isObj(c.pairs)) out.pairs = remap(c.pairs, pair(f), id, 'content pairs', S);
    return out;
  }

  function treePart(S, P) {
    const ranks = ['family', 'genus'],
      U = unit(S, ranks, 'genera'),
      sp = slot => species(S, slot),
      out = {...P};
    if (isObj(P.genera))
      out.genera = remap(
        P.genera,
        U,
        r => (isObj(r) && isObj(r.feat) ? {...r, feat: remap(r.feat, sp('feat'), id, 'feat', S)} : r),
        'genera',
        S
      );
    if (isObj(P.mont)) out.mont = remap(P.mont, pair(unit(S, ranks, 'mont')), id, 'mont', S);
    // (the tree subjects' content entries name units by prefixed ids, in keys, slots and values: core.js idsRead's reading)
    if (isObj(P.content))
      out.content = CORE.idsRead(P.content, v => {
        const j = up(v, S.id);
        if (j !== v) count(`${S.id} content`);
        return j;
      });
    if (isObj(P.add)) out.add = remap(P.add, id, sp('add'), 'add', S);
    if (isObj(P.out)) out.out = remap(P.out, id, sp('out'), 'out', S);
    if (isObj(P.cn)) out.cn = remap(P.cn, sp('cn'), id, 'cn', S);
    if (isObj(P.names)) out.names = remap(P.names, id, o => remap(o, unit(S, ranks, 'names'), id, 'names', S), 'names', S);
    if (isObj(P.flag))
      out.flag = remap(
        P.flag,
        id,
        r => {
          if (!isObj(r)) return r;
          const w = {...r};
          if ('unit' in r) w.unit = unit(S, ranks, 'flag unit')(r.unit);
          if ('sp' in r) w.sp = sp('flag sp')(r.sp);
          return w;
        },
        'flag',
        S
      );
    return out;
  }

  const out = {...cur};
  CORE.SUBJECTS.filter(S => S.admin && S.admin.cur !== undefined).forEach(S => {
    if (S.flat) {
      Object.assign(out, flatPart(S));
      return;
    }
    if (isObj(cur[S.admin.cur])) out[S.admin.cur] = treePart(S, cur[S.admin.cur]);
  });
  return {out, tally, problems};
}

// The file's text as the admin and the Candidate photos bot write it: two-space JSON and a final newline.
const dump = v => JSON.stringify(v, null, 2) + '\n';

// The new id of each old one, from the registry (data/units.json `old`, the history that is not this script's table): the way
// back for --verify and tests/curationrespell.test.js.
function backTable(root = ROOT) {
  const R = JSON.parse(fs.readFileSync(path.join(root, 'data/units.json'), 'utf8')),
    back = new Map();
  R.units.forEach(u => (u.old || []).length && back.set(u.id, u.old[0]));
  return back;
}

function main(argv) {
  const flags = argv.filter(a => a.startsWith('--')),
    rest = argv.filter(a => !a.startsWith('--')),
    verify = flags.includes('--verify');
  const file = path.resolve(verify ? rest[1] || path.join(ROOT, 'curation.json') : rest[0] || path.join(ROOT, 'curation.json'));
  const text = fs.readFileSync(file, 'utf8'),
    cur = JSON.parse(text),
    {out, tally, problems} = respell(cur),
    moved = Object.values(tally).reduce((a, b) => a + b, 0);
  const say = m => process.stdout.write(m + '\n');
  if (problems.length) {
    problems.slice(0, 40).forEach(p => say('problem: ' + p));
    say(`${problems.length} problem(s): nothing written`);
    return 1;
  }
  if (verify) {
    const old = JSON.parse(fs.readFileSync(path.resolve(rest[0]), 'utf8')),
      want = dump(respell(old).out);
    if (want !== text) {
      say(`${file} is not ${rest[0]} respelt`);
      return 1;
    }
    const back = backTable(),
      same = respellBack(cur, back);
    if (dump(same) !== dump(old)) {
      say(`${file} read back through the registry is not ${rest[0]}`);
      return 1;
    }
    say(`${file} is ${rest[0]} respelt, and reads back to it byte for byte through the registry`);
    return 0;
  }
  Object.keys(tally)
    .sort()
    .forEach(k => say(`${String(tally[k]).padStart(6)}  ${k}`));
  if (flags.includes('--check')) {
    say(moved ? `${moved} unit(s) still in the old spelling` : 'curation.json holds every unit in the scheme');
    return moved ? 1 : 0;
  }
  if (!moved) {
    say('nothing to respell');
    return 0;
  }
  fs.writeFileSync(file, dump(out));
  say(`${moved} unit(s) respelt in ${path.relative(process.cwd(), file) || file}`);
  return 0;
}

// The file with every id of the scheme read back to its first old spelling through the registry's table (the tests' and
// --verify's inverse, which shares no code with respell): the keys and values of the unit slots only, by the same slots.
// A species id goes back to its Key (fish:species:s091 to s091), a unit to its old id (fish:family:Damselfishes to f:Damselfishes,
// coral:genus:Acropora to Acropora).
function respellBack(cur, back) {
  // (the content editor's edits are not read back: no curation holds any today, and a half read-back would pass silently)
  if ([cur, cur.fish, cur.seaslug].some(P => isObj(P) && P.content !== undefined)) throw new Error('respellBack: content is not read back');
  const old = id => (typeof id === 'string' && back.has(id) ? back.get(id) : id);
  const key = id => (typeof id === 'string' && /^[a-z]+:(species|sciname):/.test(id) ? old(id).replace(/^(s|sci):/, '') : old(id));
  const pair = f => k =>
    String(k)
      .split('|')
      .map(f)
      .join('|');
  const keys = (o, f, g = x => x) => (isObj(o) ? Object.fromEntries(Object.entries(o).map(([k, v]) => [f(k), g(v)])) : o);
  const out = {...cur};
  if (isObj(cur.genera))
    out.genera = keys(cur.genera, old, r => (isObj(r) && isObj(r.out) ? {...r, out: keys(r.out, x => x, t => (t === 'cmp' ? t : old(t)))} : r));
  if (isObj(cur.mont)) out.mont = keys(cur.mont, pair(old));
  ['fish', 'seaslug'].forEach(s => {
    const P = cur[s];
    if (!isObj(P)) return;
    const w = {...P};
    if (isObj(P.genera))
      w.genera = keys(P.genera, old, r => (isObj(r) && isObj(r.feat) ? {...r, feat: keys(r.feat, key)} : r));
    if (isObj(P.mont)) w.mont = keys(P.mont, pair(old));
    if (isObj(P.add)) w.add = keys(P.add, x => x, key);
    if (isObj(P.out)) w.out = keys(P.out, x => x, key);
    if (isObj(P.cn)) w.cn = keys(P.cn, key);
    if (isObj(P.names)) w.names = keys(P.names, x => x, o => keys(o, old));
    if (isObj(P.flag))
      w.flag = keys(P.flag, x => x, r => {
        const v = {...r};
        if ('unit' in r) v.unit = old(r.unit);
        if ('sp' in r) v.sp = key(r.sp);
        return v;
      });
    out[s] = w;
  });
  return out;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));
module.exports = {respell, respellBack, backTable, dump, subjectOf};
