require('./slot.js').testGuard();
// One home per rule (REE-421, REE-425; rule W12 "one module, one test suite"): the registry below names each rule written
// more than once across the code, its one home (a file and a function) and the patterns that betray a copy of it in JS,
// the sheet's .gs or Python. The scan reads the app's and the admin's files, proto/, core/*.js, the sheet's parts and
// tools/ (its frozen folders tools/studies, tools/baseline and tools/archive left out: they run on the code of their day;
// core.js and tools/sync/Code.gs are generated from the parts, tests/ holds fixtures).
// - A rule "done": any match outside its home fails. Call the home (a Python tool: through tools/corecall.py, which runs
//   tools/core_cli.js).
// - A rule "pending": `copies` lists today's copies by file and count. A new copy fails (a new file, or one more in a
//   listed file); a copy removed fails too until its count here is lowered, so the list only shrinks. The fix that
//   leaves one home flips the entry to "done", in the same PR.
// - A rule whose scan lives in its own test (`guard`): that test is the scanner, not duplicated here; this one checks it
//   exists once the home does.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const ROOT = path.join(__dirname, '..');

const RULES = [
  {
    rule: 'the mode flags',
    home: {file: 'core/mode.js', fn: 'modeFlags'},
    status: 'done',
    guard: 'tests/modeflags.test.js',
    issue: 'REE-421 engine P1 #2, PR #1876'
  },
  {
    rule: 'the own-photo count (toward a target, a cap or a level)',
    home: {file: 'autosort.js', fn: 'towardTarget', has: /towardTarget\s*=/},
    status: 'done',
    guard: 'tests/toward.test.js',
    issue: 'REE-412, PR #1852'
  },
  {
    rule: "the sure rule (what the judging pass decides by itself: add, reject, exclude, or the admin's)",
    home: {file: 'autosort.js', fn: 'photoSure'},
    status: 'pending',
    issue:
      "REE-420 phase 1, REE-422: the admin's readers call it (tests/sure.test.js); the Python tools' copies go through tools/corecall.py",
    // a keep tested against a near-duplicate or the adds, the steps of the rule
    patterns: [
      /\.get\(['"]k['"](?:,\s*k)?\)\s*(?:==\s*['"]dup['"]|not in \(['"]best['"], ['"]alt['"]\))/g,
      /\.k\s*===\s*['"]dup['"]\s*(?:\|\||\)\s*return)/g
    ],
    copies: {'tools/excluded.py': 1, 'tools/fetch_fish.py': 2, 'tools/fish_game.py': 1},
    examples: {
      copy: [
        "j.get('k') == 'dup' or bool(j.get('m'))",
        'j.get("k") not in ("best", "alt") or sure_out(j)',
        "j.get('k', k) not in ('best', 'alt')",
        "if (j.k === 'dup' || j.m || j.q === 1) return",
        "if (j.k === 'dup') return {keep: 'reject', why: 'dup'};"
      ],
      not: ["j.k === 'dup' ? ' warn' : ''", "(rkeep or {}).get(r['f']) == 'dup'", "J[f].get('keep') == 'dup'"]
    }
  },
  {
    rule: "a pair's prior confusion (confPrior: look-alike, family, growth form, base)",
    home: {file: 'core/elo.js', fn: 'confPrior'},
    status: 'pending',
    issue: 'REE-421 engine P1 #3: the replay has no growth-form tier and no data look-alikes',
    // a tier chain that starts from the look-alikes' prior and falls to the family's
    patterns: [/CONF\.LOOK\]?\s*:[\s\S]{0,160}?CONF\.FAM/g],
    copies: {'admin.js': 1, 'core/replay.js': 1, 'model.js': 3, 'tools/abilityeval.js': 1},
    examples: {
      copy: [
        'look ? CONF.LOOK : a.fam === b.fam ? CONF.FAM : CONF.BASE',
        "? ['Look-alike', CONF.LOOK]\n  : ra.fam\n  ? ['Family', CONF.FAM]"
      ],
      not: ['const HEAT = {BINS: [0.05, 0.1, K.CONF.TRAP, K.CONF.LOOK]};', 'confScore(k, CONF.LOOK) >= CONF.TRAP']
    }
  },
  {
    rule: 'the photo Elo step (a photo and its unit offset moved by one answer)',
    home: {file: 'core/elo.js', fn: 'photoEloStep'},
    status: 'pending',
    issue: "REE-421 engine P1 #1, REE-427: the sheet's statsStep_ and eloReplay run photoEloStep (#1887); two tools still step alone",
    // the photos' damped step and the unit offset's
    patterns: [/0\.8\s*\/\s*\(1 \+ \w+\[\d\] \/ 10\)/g, /GENUS_K\s*\/\s*\(1 \+ \w+\[\d\]/g],
    copies: {'tools/memreplay.js': 1, 'tools/rtprep.js': 1},
    examples: {
      copy: ['p[0] -= 0.8 / (1 + p[2] / 10) / ph.length * d * wt;', 'go[0] -= GENUS_K / (1 + go[1] / 10) * d * wt;'],
      not: ['const GENUS_K = 0.4;', '// G by GENUS_K / (1 + its weighed answers / 10)', 'ra[0] += 0.6 / (1 + n / 40) * d;']
    }
  },
  {
    rule: "the report reasons (a player's report: Wrong answer, Several …, Bad photo …)",
    home: {file: 'core/rules.js', fn: 'REP_WHY'},
    status: 'pending',
    issue: 'REE-421 sync P1 #3: the sheet writes "Several corals" for fish and sea slug reports; needs a sheet version',
    // a reason's entry in a table of reasons (the key photo and its words), not the admin's own "Bad photo" flag
    patterns: [/\bphoto['"]?\s*[:,]\s*['"]Bad photo['"]/g],
    copies: {'reports.js': 1, 'sync.js': 3, 'tools/sync/src/reports.gs': 1},
    examples: {
      copy: ["['photo', 'Bad photo'],", "multi: 'Several corals', photo: 'Bad photo', info"],
      not: ['// "Bad photo" flag, for the admin only']
    }
  },
  {
    rule: "a photo's rating carried to another unit's offset (ratingAt)",
    home: {file: 'core/unit.js', fn: 'ratingAt'},
    status: 'done',
    issue: 'REE-421 admin P1 F1, REE-430 (#1890): the game (model.js photoDiff) and the admin (ownMerge) both call ratingAt',
    patterns: [/\w\[0\]\s*-\s*(?:gdOff\(\w+\[4\]\)|\w\[0\])\s*\+\s*(?:gdOff\(\w+\)|\w\[0\])/g],
    examples: {copy: ['o[0] - gdOff(o[4]) + gdOff(n)', '(s[0] - a[0] + b[0]) * 100'], not: ['x[0] - y[1] + 1', 'a[0] - b[0]']}
  },
  {
    rule: "a unit's displayed name and its italics (unit label)",
    home: {file: 'core/unit.js', fn: 'unitLabel'},
    status: 'pending',
    // #1890 (REE-430) put the label in core/unit.js unitLabel and unitLabelIn; the readers' unameT, uname, unitNameOf are
    // thin callers. What is left: pages that set a unit's name in italics themselves instead of unitLabelIn (the coral
    // Lab and sheet pages, REE-416).
    issue: 'REE-421 admin P1 F2, REE-430 (#1890): the italics still decided page by page on the coral-only pages',
    patterns: [/<i>\$\{esc\((?:unameT|unitNameOf|heatLab)\(/g],
    copies: {
      'idtips.js': 1,
      'proto/anatomy.js': 3,
      'proto/cards.js': 1,
      'proto/elim.js': 2,
      'proto/gallery.js': 1,
      'proto/idkey.js': 7,
      'proto/map.js': 2,
      'proto/matrix.js': 4,
      'proto/pairs.js': 2,
      'proto/size.js': 2,
      'proto/spot.js': 1,
      'proto/zoom.js': 2
    },
    examples: {
      copy: ['`<i>${esc(unameT(n))}</i>`', '<i>${esc(unitNameOf(R, x))}</i>'],
      not: ['unitLabelIn(l, esc(l.text))', 'alt="${esc(unameT(n))} corallites"', 'const unameT = n => unitLabel(GX(n), n).text;']
    }
  },
  {
    rule: 'the views in force for a unit (2 or 3 zoom levels, the curation lv over the data)',
    home: {file: 'core/curation.js', fn: 'viewsOf'},
    status: 'pending',
    issue: 'REE-421 tools P1 F1: Heliofungia (lv 2) has 2 views in the app and 3 in the judging tools',
    // a read of the 2-level flag, and the list of the views written again
    patterns: [
      /levels['"]?\)?\s*[!=]==?\s*2\b/g,
      /\[\s*['"]wide['"],\s*['"]\w+['"]\]\s*,\s*\[\s*['"]medium['"]/g,
      /['"]wide['"],\s*['"]medium['"],\s*['"]macro['"]/g
    ],
    // the raw two-level reads are also the coral path's (REE-416): each goes when its file reads the views in force
    copies: {
      'admin-nodephotos.js': 1,
      'admin.js': 4,
      'analysis.js': 1,
      'app.js': 1,
      'core/subjects.js': 1,
      'learn.js': 6,
      'model.js': 11,
      'proto/lab.js': 1,
      'proto/pairs.js': 1,
      'proto/zoom.js': 1,
      'tools/calibset.js': 1,
      'tools/fetch_local.py': 2,
      'tools/game_forms.js': 1,
      'tools/judging_cand.py': 2,
      'tools/judging_import.py': 1,
      'tools/judging_manifest.py': 3,
      'tools/learnsim.js': 1,
      'tools/ratedworld.js': 1
    },
    examples: {
      copy: [
        'GX(n).levels === 2 ? 2 : 3',
        "G[g].get('levels') != 2",
        "VIEWS = ('wide', 'medium', 'macro')",
        "[\n  ['wide', 'Colony'],\n  ['medium', 'Close-up'],"
      ],
      not: ['levels: 2', "['wide', 'macro']"]
    }
  }
];

const SKIP = new Set(['core.js', 'tools/sync/Code.gs']),
  FROZEN = ['studies', 'baseline', 'archive', 'node_modules', '__pycache__', 'ci'];
function sources() {
  const out = [],
    walk = (dir, deep) => {
      for (const e of fs.readdirSync(path.join(ROOT, dir), {withFileTypes: true})) {
        const f = dir ? dir + '/' + e.name : e.name;
        if (e.isDirectory()) {
          if (deep && !FROZEN.includes(e.name)) walk(f, deep);
        } else if (/\.(js|gs|py|html)$/.test(e.name) && !SKIP.has(f)) out.push(f);
      }
    };
  walk('', false);
  ['proto', 'core', 'tools'].forEach(d => walk(d, d === 'tools'));
  return out.sort();
}
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const lineAt = (s, i) => s.slice(0, i).split('\n').length;
// {file: [line...]}: where rule R's patterns match, outside its home.
function found(R, files, text) {
  const out = {};
  for (const f of files) {
    if (f === R.home.file) continue;
    const s = text(f);
    for (const p of R.patterns) for (const m of s.matchAll(p)) (out[f] = out[f] || []).push(lineAt(s, m.index));
  }
  return out;
}

test('every entry names its rule, its one home, a status, its issue and either patterns or the guard that scans it', () => {
  const names = new Set();
  for (const R of RULES) {
    assert.ok(R.rule && !names.has(R.rule), R.rule);
    names.add(R.rule);
    assert.ok(R.home && R.home.file && R.home.fn, R.rule);
    assert.ok(['done', 'pending'].includes(R.status), R.rule);
    assert.ok(R.issue, R.rule);
    assert.ok(!!R.guard !== !!R.patterns, `${R.rule}: patterns here, or the guard test that holds them, not both`);
    if (R.patterns) {
      R.patterns.forEach(p => assert.ok(p.global, `${R.rule}: ${p} needs the g flag`));
      assert.strictEqual(!!R.copies, R.status === 'pending', `${R.rule}: a pending rule lists its copies, a done one none`);
    }
  }
});

test("each rule's patterns see its copies and not what only looks alike", () => {
  for (const R of RULES.filter(r => r.patterns)) {
    for (const c of R.examples.copy)
      assert.ok(
        R.patterns.some(p => new RegExp(p.source, p.flags.replace('g', '')).test(c)),
        `${R.rule}: ${c}`
      );
    for (const c of R.examples.not)
      assert.ok(!R.patterns.some(p => new RegExp(p.source, p.flags.replace('g', '')).test(c)), `${R.rule}: ${c}`);
  }
});

test('the scan: a new copy of a registered rule fails, and a pending rule lists exactly the copies left', () => {
  const files = sources(),
    cache = new Map(),
    text = f => (cache.has(f) ? cache.get(f) : (cache.set(f, read(f)), cache.get(f)));
  assert.ok(['admin.js', 'core/elo.js', 'tools/sync/src/stats.gs', 'tools/fetch_local.py'].every(f => files.includes(f)));
  const bad = [];
  for (const R of RULES.filter(r => r.patterns)) {
    const F = found(R, files, text),
      counts = Object.fromEntries(Object.entries(F).map(([f, L]) => [f, L.length]));
    if (R.status === 'done') {
      for (const [f, L] of Object.entries(F)) bad.push(`${R.rule}: a copy in ${f}:${L.join(',')}; call ${R.home.file} ${R.home.fn}`);
      continue;
    }
    for (const f of new Set([...Object.keys(counts), ...Object.keys(R.copies)])) {
      const n = counts[f] || 0,
        k = R.copies[f] || 0;
      if (n > k)
        bad.push(`${R.rule}: a new copy in ${f} (${n} found, ${k} listed: lines ${F[f].join(',')}); call ${R.home.file} ${R.home.fn}`);
      if (n < k) bad.push(`${R.rule}: ${f} has ${n} of the ${k} copies listed: lower its count in tests/onehome.test.js`);
    }
  }
  assert.deepStrictEqual(bad, [], '\n' + bad.join('\n'));
});

test('a rule scanned by its own test: that test exists once the home does', () => {
  for (const R of RULES.filter(r => r.guard)) {
    const home = path.join(ROOT, R.home.file),
      there = fs.existsSync(home) && (!R.home.has || R.home.has.test(fs.readFileSync(home, 'utf8')));
    // Before its PR merges, the home is not on main yet and the entry waits (its issue names the PR).
    if (!there) continue;
    assert.ok(fs.existsSync(path.join(ROOT, R.guard)), `${R.rule}: ${R.guard}, its scan, is missing`);
    assert.match(read(R.guard), new RegExp(R.home.fn), `${R.rule}: ${R.guard} names ${R.home.fn}`);
  }
});
