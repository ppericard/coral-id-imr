require('./slot.js').testGuard();
// The app's addresses (docs/reviews/2026-11-05-url-scheme-study.md 3.2): every
// page key and its address, both ways; the subject prefix; split before decoding; old and unknown addresses.
// node --test tests/
const test = require('node:test'),
  assert = require('node:assert');
const C = require('../core.js');
const FISH = C.SUBJECTS.find(s => s.id === 'fish'),
  CORAL = C.SUBJECTS.find(s => s.id === 'coral');

// A section that follows the subject has its pages under the subject's prefix, the corals' too (coral/practice/quiz;
// Pierre, 2026-12-01 13:45), and under no other form: the address a PAIRS row gives for the corals, with its prefix.
const pre = h => (C.ROUTE_SUBJ.includes(h.split(/[/?]/)[0]) ? CORAL.hash : '') + h;

// [page key, address without the corals' prefix] for the corals: the study's table 3.2.
const PAIRS = [
  ['', ''],
  ['basics', 'learn/basics'],
  ['basics|polyp', 'learn/basics/polyp'],
  ['basics|walls|top', 'learn/basics/walls/top'],
  ['basics|Septa', 'learn/basics/Septa'],
  ['basics|words', 'learn/basics/words'],
  ['basics|walls|top|edit', 'learn/basics/walls/top?edit=1'],
  ['units', 'learn/genera'],
  // (the page key holds the corals' units in the scheme, step 6c; the address keeps the bare names)
  ['sheet-coral:genus:Acropora', 'learn/genus/Acropora'],
  ['cmp', 'learn/look-alikes'],
  ['cmp|coral:genus:Pocillopora|coral:genus:Stylophora', 'learn/look-alikes/Pocillopora/Stylophora'],
  ['cmp-coral:genus:Pocillopora|coral:genus:Stylophora', 'learn/compare/Pocillopora/Stylophora'],
  ['quiz', 'practice/quiz'],
  ['quiz-custom', 'practice/custom'],
  ['quiz-custom|play', 'practice/custom/play'],
  ['quiz-duel', 'practice/duels'],
  ['quiz-duel|coral:genus:Favia|coral:genus:Dipsastraea', 'practice/duels/Favia/Dipsastraea'],
  ['pairs', 'practice/memory'],
  ['idkey', 'identify/key'],
  ['idkey|form=B;box=B1;not=wall.plo,sep.x', 'identify/key?form=B&box=B1&not=wall.plo,sep.x'],
  ['idkey|q=big%20polyps', 'identify/key?q=big%20polyps'],
  ['progress', 'progress'],
  ['board', 'leaderboard'],
  ['ach', 'leaderboard/achievements'],
  ['about', 'about'],
  // Delete my account, reached from About, and its state once deleted.
  ['delete-account', 'about/delete-account'],
  ['delete-account|done', 'about/delete-account/done'],
  ['lab', 'tools'],
  ['lab-anatomy', 'tools/anatomy'],
  ['lab-anatomy|arr|plo', 'tools/anatomy/arr/plo'],
  ['lab-zoom|Acropora', 'tools/zoom/Acropora'],
  ['lab-cards|toast', 'tools/cards/toast'],
  // The live mode: a student's join page, with the session code the trainer's lobby shows, and the trainer's page.
  ['live', 'live'],
  ['live|123456', 'live?code=123456'],
  ['live-host', 'live/host']
];

test('every page key has its address in the words on screen, and back', () => {
  for (const [k, h] of PAIRS) {
    assert.strictEqual(C.routeOut(k), pre(h), `out ${k}`);
    const r = C.routeIn('#' + pre(h));
    assert.strictEqual(r.key, k, `in ${pre(h)}`);
    assert.strictEqual(r.S, CORAL, h);
    assert.strictEqual(r.bare, pre(h) === h, h);
  }
  assert.strictEqual(C.routeOut('home'), '');
  assert.strictEqual(C.routeOut('quiz'), 'coral/practice/quiz');
  assert.strictEqual(C.routeOut('sheet-coral:genus:Acropora'), 'coral/learn/genus/Acropora');
  assert.strictEqual(C.routeOut('idkey|form=B;box=B1'), 'coral/identify/key?form=B&box=B1');
});

// Every subject's every page key goes out as an address and comes back as the same key, in the same subject (REE-256).
test('every page key of every subject round-trips through routeOut and routeIn', () => {
  const tool = S => (S.id === 'fish' ? 'fishkey' : 'idkey');
  const keys = S => [
    'units',
    // A subject with sheets at several ranks names its sheets by their prefixed ids (f:, g:, s:), the others by the unit.
    ...(S.sheets ? Object.values(S.sheets).map(p => 'sheet-' + p + 'Xyz') : ['sheet-Xyz']),
    'cmp',
    'cmp|A|B',
    'cmp-A|B',
    'basics',
    'basics|polyp',
    'quiz',
    'quiz-custom',
    'quiz-custom|play',
    'quiz-duel',
    'quiz-duel|A|B',
    'pairs',
    tool(S),
    tool(S) + '|form=B;box=B1',
    'progress',
    'board',
    'ach',
    'about',
    'delete-account',
    'lab',
    'lab-anatomy|arr|plo',
    'live',
    'live|123456',
    'live-host'
  ];
  assert.deepStrictEqual(
    C.SUBJECTS.map(S => S.hash),
    ['coral/', 'fish/', 'seaslug/']
  );
  for (const S of C.SUBJECTS) {
    for (const k of keys(S)) {
      const a = C.routeOut(k, S);
      assert.notStrictEqual(a, null, `${S.id} out ${k}`);
      const r = C.routeIn('#' + a, tool);
      // (a subject switched to the id scheme has its units in the page key spelt in it, its addresses the old ids: REE-256 6a)
      // (the corals' too, step 6c: the units of a sheet, a compare page, a look-alike pair and a duel)
      const want = !C.idSwitched(S.id)
        ? k
        : k.startsWith('sheet-')
          ? 'sheet-' + C.unitIn(S, k.slice(6))
          : /^(cmp|cmp-|quiz-duel)\|?/.test(k) && k.includes('|')
            ? k
                .split('|')
                .map((x, i) =>
                  i === 0 && !x.startsWith('cmp-') ? x : x.startsWith('cmp-') ? 'cmp-' + C.unitIn(S, x.slice(4)) : C.unitIn(S, x)
                )
                .join('|')
            : k;
      assert.strictEqual(r.key, want, `${S.id} ${k} -> #${a}`);
      // Under the subject's prefix exactly when the page's section follows the subject.
      const follows = C.ROUTE_SUBJ.includes(C.routeOut(k, S).replace(S.hash, '').split(/[/?]/)[0]);
      assert.strictEqual(a.startsWith(S.hash), follows, `${S.id} ${k} prefix`);
      if (follows) assert.strictEqual(r.S, S, `${S.id} ${k} subject`);
    }
  }
});

// A bare address of a section that follows the subject is an old one (the corals' before 2026-12-01 13:45): no page key,
// no alias and no redirect (rule W3), landing where any unknown address does: the section's own page.
test('a coral address without its coral/ prefix opens no coral page', () => {
  for (const [k, h] of PAIRS) {
    if (pre(h) === h) continue;
    const r = C.routeIn('#' + h);
    assert.strictEqual(r.key, null, `bare #${h} (${k})`);
    assert.strictEqual(r.S, CORAL, h);
    assert.strictEqual(r.fall, {learn: 'units', practice: 'quiz', identify: 'idkey', progress: 'progress'}[h.split(/[/?]/)[0]], h);
    // The same address as an unknown one inside the section lands on the same page, with no error.
    assert.deepStrictEqual(C.routeIn('#' + h.split(/[/?]/)[0] + '/nothing/here').fall, r.fall, h);
  }
  // Only the sections that follow the subject need the prefix: the others keep their address.
  for (const h of ['leaderboard', 'about', 'tools/anatomy', 'live?code=123456']) assert.notStrictEqual(C.routeIn('#' + h).key, null, h);
  // A prefix on a page that does not follow the subject means nothing.
  for (const h of ['coral/leaderboard', 'coral/tools', 'coral/about', 'coral/live']) assert.strictEqual(C.routeIn('#' + h).key, null, h);
});

test('a subject other than the corals: its prefix on the pages that follow the subject, its words for its units', () => {
  assert.strictEqual(C.routeOut('units', FISH), 'fish/learn/' + FISH.many);
  assert.strictEqual(C.routeOut('quiz', FISH), 'fish/practice/quiz');
  assert.strictEqual(C.routeOut('progress', FISH), 'fish/progress');
  assert.strictEqual(C.routeOut('fishkey', FISH), 'fish/identify/key');
  // Not the subject's: the leaderboard, the Tools, About and Home carry no prefix.
  for (const k of ['board', 'ach', 'lab', 'lab-anatomy', 'about', '']) assert.strictEqual(C.routeOut(k, FISH), C.routeOut(k));
  let r = C.routeIn('#fish/learn/' + FISH.many);
  assert.deepStrictEqual([r.S, r.bare, r.key], [FISH, false, 'units']);
  r = C.routeIn('#fish/identify/key', S => (S === FISH ? 'fishkey' : 'idkey'));
  assert.strictEqual(r.key, 'fishkey');
  assert.strictEqual(C.routeIn('#coral/identify/key', S => (S === FISH ? 'fishkey' : 'idkey')).key, 'idkey');
  assert.strictEqual(C.routeIn('#identify/key', S => (S === FISH ? 'fishkey' : 'idkey')).key, null, 'the old bare address');
  // The corals' words are not the fish's, and a prefix on a page that does not follow the subject means nothing.
  assert.strictEqual(C.routeIn('#fish/learn/genera').key, null);
  assert.strictEqual(C.routeIn('#learn/' + FISH.many).key, null);
  assert.strictEqual(C.routeIn('#fish/leaderboard').key, null);
  assert.strictEqual(C.routeIn('#fish/tools').key, null);
});

test('split before decoding: a separator inside a thing stays in it; a bad escape does not throw', () => {
  assert.strictEqual(C.routeOut('lab-zoom|A/B?c'), 'tools/zoom/A%2FB%3Fc');
  assert.strictEqual(C.routeIn('#tools/zoom/A%2FB%3Fc').key, 'lab-zoom|A/B?c');
  assert.strictEqual(C.routeIn('#coral/learn/genus/%E0').key, 'sheet-%E0');
  // The Key keeps its own encoding of its free text: the filter is not decoded on the way in.
  assert.strictEqual(C.routeIn('#coral/identify/key?q=a%26b').key, 'idkey|q=a%26b');
  // A '|' (the page keys' separator) or an empty segment is no address.
  assert.strictEqual(C.routeIn('#coral/learn/genus/A|B').key, null);
  assert.strictEqual(C.routeIn('#coral/learn//genera').key, null);
  assert.strictEqual(C.routeIn('#coral/learn/genera/').key, 'units');
});

test('old and unknown addresses: no key (rule W3, Q53-Q56); the section page when the first segment is a section, else Home', () => {
  const OLD = [
    'g-Acropora',
    'genera',
    'cmp',
    'cmp-A|B',
    'quiz',
    'quiz-duel|A|B',
    'idkey|form=B',
    'key',
    'k-B',
    'l-B1',
    'tips',
    'credits',
    'board',
    'ach',
    'lab',
    'lab-anatomy',
    'pairs',
    'basics',
    'home',
    'fishkey'
  ];
  for (const h of OLD) {
    const r = C.routeIn('#' + h);
    assert.strictEqual(r.key, null, h);
    assert.strictEqual(r.fall, '', h);
  }
  // (A Tools address names any tool: the app's Tools page knows them, proto/lab.js viewLab.)
  const F = {learn: 'units', practice: 'quiz', identify: 'idkey', leaderboard: 'board', progress: 'progress', about: 'about'};
  for (const [s, k] of Object.entries(F)) {
    assert.strictEqual(C.routeIn('#' + s + '/nothing/here').fall, k, s);
    if (!['progress', 'about', 'tools'].includes(s)) assert.strictEqual(C.routeIn('#' + s).fall, k, s);
  }
  assert.strictEqual(C.routeIn('#tools').key, 'lab');
  assert.strictEqual(C.routeIn('#learn/genus').fall, 'units');
  assert.strictEqual(C.routeIn('#fish/practice/nothing').fall, 'quiz');
  assert.strictEqual(C.routeIn('#fish/practice/nothing').S, FISH);
  // routeOut names no page for a key it does not know.
  for (const k of ['key', 'k-B', 'tips', 'credits', 'quiz-board', 'cmp|A', 'quiz-custom|x', 'idkey|a|b'])
    assert.strictEqual(C.routeOut(k), null, k);
});

test('the data under the old addresses and page names moves once (routeRename, pageRename, migrateRoutes)', () => {
  assert.strictEqual(C.routeRename('g-Acropora'), 'coral/learn/genus/Acropora', "a key named for the corals' rank (g-)");
  assert.strictEqual(C.routeRename('genera'), 'coral/learn/genera', "a key named for the corals' rank (genera)");
  assert.strictEqual(C.routeRename('sheet-Acropora'), 'coral/learn/genus/Acropora', "idempotent on today's key");
  assert.strictEqual(C.routeRename('cmp-A|B'), 'coral/learn/compare/A/B');
  assert.strictEqual(C.routeRename('idkey|form=B;box=B1'), 'coral/identify/key?form=B&box=B1');
  assert.strictEqual(C.routeRename('quiz-board'), 'coral/progress');
  assert.strictEqual(C.routeRename('home'), 'home');
  assert.strictEqual(C.routeRename('coral/learn/genus/A'), 'coral/learn/genus/A', 'idempotent');
  assert.strictEqual(C.routeRename('learn/genus/A'), 'learn/genus/A', 'an address of the former scheme is not read');
  const N = {
    genus: 'learn.sheet',
    genera: 'learn.units',
    'learn.genus': 'learn.sheet',
    'learn.genera': 'learn.units',
    'fish.genera': 'fish.learn.units',
    'fish.learn.genus': 'fish.learn.sheet',
    'fish.learn.genera': 'fish.learn.units',
    'learn.sheet': 'learn.sheet',
    'learn.units': 'learn.units',
    constructor: 'constructor',
    compare: 'learn.compare',
    lookalikes: 'learn.look-alikes',
    quiz: 'practice.quiz',
    'quiz-duel': 'practice.duels'
  };
  Object.assign(N, {
    'fish.quiz': 'fish.practice.quiz',
    'lab-anatomy': 'tools.anatomy',
    board: 'leaderboard',
    ach: 'leaderboard.achievements',
    pairs: 'practice.memory'
  });
  Object.assign(N, {idkey: 'identify.key', home: 'home', other: 'other'});
  for (const [a, b] of Object.entries(N)) assert.strictEqual(C.pageRename(a), b, a);
  const mem = {};
  const s = {getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => (mem[k] = String(v)), removeItem: k => delete mem[k]};
  // (the sizes under the names of the scheme before the neutral ones, learn.genera and learn.genus, and under the older
  // ones: the latest scheme's value wins)
  mem['reefid-sync-size'] = JSON.stringify({
    genera: 's',
    genus: 'l',
    pair: 'm',
    tips: 's',
    'learn.genus': 'm',
    'learn.genera': 'l',
    idkey: 's'
  });
  mem['reefid-evq'] = JSON.stringify([
    {k: 'err', pg: 'g-Acropora'},
    {
      k: 'pages',
      pg: 'quiz',
      r: {
        quiz: [2, 10],
        'practice.quiz': [1, 5],
        genus: [1, 3],
        'learn.genera': [1, 4],
        'fish.learn.genus': [2, 6],
        'fish.learn.genera': [1, 1]
      }
    }
  ]);
  mem['reefid-photo-flags'] = JSON.stringify([
    {f: 'x', where: 'quiz · level 2'},
    {f: 'y', where: 'home'}
  ]);
  assert.deepStrictEqual(C.migrateRoutes(s).sort(), ['reefid-evq', 'reefid-photo-flags', 'reefid-sync-size']);
  assert.deepStrictEqual(JSON.parse(mem['reefid-sync-size']), {
    'learn.sheet': 'm',
    'learn.units': 'l',
    'learn.compare': 'm',
    'identify.key': 's'
  });
  assert.deepStrictEqual(JSON.parse(mem['reefid-evq']), [
    {k: 'err', pg: 'coral/learn/genus/Acropora'},
    {
      k: 'pages',
      pg: 'coral/practice/quiz',
      r: {'practice.quiz': [3, 15], 'learn.sheet': [1, 3], 'learn.units': [1, 4], 'fish.learn.sheet': [2, 6], 'fish.learn.units': [1, 1]}
    }
  ]);
  assert.deepStrictEqual(
    JSON.parse(mem['reefid-photo-flags']).map(x => x.where),
    ['coral/practice/quiz · level 2', 'home']
  );
  assert.deepStrictEqual(C.migrateRoutes(s), [], 'idempotent');
});

test('page names: the address without its things and filters, the subject prefix kept', () => {
  const N = C.pageName;
  const W = {
    '': 'home',
    home: 'home',
    'sheet-Acropora': 'learn.sheet',
    'cmp|A|B': 'learn.look-alikes',
    'cmp-A|B': 'learn.compare',
    units: 'learn.units',
    // a page named for one subject's rank is no page of today: the old keys name none
    genera: 'other',
    'g-Acropora': 'other'
  };
  Object.assign(W, {
    'quiz-custom|play': 'practice.custom',
    'quiz-duel|A|B': 'practice.duels',
    'idkey|form=b;box=b1': 'identify.key',
    fishkey: 'identify.key'
  });
  Object.assign(W, {
    'lab-anatomy|arr|x': 'tools.anatomy',
    lab: 'tools',
    ach: 'leaderboard.achievements',
    progress: 'progress',
    'basics|walls|top|edit': 'learn.basics'
  });
  Object.assign(W, {'<script>': 'other', __proto__x: 'other', 'quiz-board': 'other'});
  for (const [k, n] of Object.entries(W)) assert.strictEqual(N(k), n, k);
  assert.strictEqual(N('units', 'fish.'), 'fish.learn.units');
  assert.strictEqual(N('quiz', 'fish.'), 'fish.practice.quiz');
  // a page every subject has is named for the concept, the same for every subject's words (families, genera) and rank
  // of sheet (a fish family, genus, species, a sea slug genus): learn.units and learn.sheet, with the subject's prefix
  for (const S of C.SUBJECTS) {
    assert.strictEqual(N('units', S.pv), S.pv + 'learn.units', S.id);
    for (const u of ['sheet-' + (S.sheets ? S.sheets.species : '') + 'Xyz', 'sheet-Xyz'])
      assert.strictEqual(N(u, S.pv), S.pv + 'learn.sheet', S.id + ' ' + u);
  }
  assert.strictEqual(C.pageFrom('quiz-duel|A|B'), 'quiz');
  assert.strictEqual(C.pageFrom('sheet-A'), 'learn');
  assert.strictEqual(C.pageFrom('units'), 'learn');
  assert.strictEqual(C.pageFrom('ach'), 'progress');
  assert.strictEqual(C.pageFrom('lab'), 'other');
});

// As tests/idkey.test.js does for the tool's old name: no address is typed in the app's code any more; every link and every
// address written goes through core.js routeOut (app.js hr), so an old address cannot come back by a typed literal.
test('no address typed in the app: links and addresses written go through routeOut (app.js hr)', () => {
  const fs = require('fs'),
    path = require('path'),
    root = path.join(__dirname, '..'),
    files = [
      ...fs.readdirSync(root).filter(f => /\.js$/.test(f) && !/^admin|^sw\.js$|^core\.js$|^analysis\.js$|^autosort\.js$/.test(f)),
      ...fs
        .readdirSync(path.join(root, 'proto'))
        .filter(f => f.endsWith('.js'))
        .map(f => 'proto/' + f)
    ];
  const bad = [];
  for (const f of files) {
    fs.readFileSync(path.join(root, f), 'utf8')
      .split('\n')
      .forEach((l, i) => {
        if (/^\s*\/\//.test(l)) return;
        // href="#…" for an in-page anchor only (the Key's jump to its shortlist); '#' + …, location.hash = '…' and
        // location.replace('#…') with a typed page.
        const hits = [...l.matchAll(/href="#([^"$]*)/g)].map(m => m[1]).filter(x => x !== 'ikmain');
        if (
          hits.length ||
          /location\.(hash\s*=|replace\()\s*['`]#?[a-z]/.test(l) ||
          /['`]#(sheet-|g-|cmp|quiz|units|genera|basics|idkey|lab|board|ach|progress)(?![a-z])/.test(l)
        )
          bad.push(`${f}:${i + 1}: ${l.trim().slice(0, 120)}`);
      });
  }
  assert.deepStrictEqual(bad, []);
});

// REE-256 (Codex on #1679): the admin's links to a page that follows the subject carry the subject's prefix (ASUBJ.hash,
// S.hash, or a builder that adds it), so a link opened in a new tab never depends on the click handler. A typed bare
// address of such a page in the admin's code is a link that opens its group's first view. (tests/admin.smoke.js scans the
// rendered links of every page of every subject.)
test('no admin link to a subject page is typed without its prefix', () => {
  const fs = require('fs'),
    path = require('path'),
    root = path.join(__dirname, '..'),
    bad = [];
  for (const f of fs.readdirSync(root).filter(f => /^admin.*\.js$/.test(f))) {
    fs.readFileSync(path.join(root, f), 'utf8')
      .split('\n')
      .forEach((l, i) => {
        if (/^\s*\/\//.test(l)) return;
        if (/(?:href="|href='|['`])#(?:inbox|photos|analyses|players\/(?:activity|list\/(?:journey|anon)))\b/.test(l))
          bad.push(`${f}:${i + 1}: ${l.trim().slice(0, 110)}`);
        // an address built after '#' from a page list with no prefix
        if (/href="#\$\{esc\((?!ASUBJ\.hash|S\.hash)[A-Za-z_.]*\b(?:AN_VIEWS|ADM_PAGES)\b/.test(l))
          bad.push(`${f}:${i + 1}: ${l.trim().slice(0, 110)}`);
      });
  }
  assert.deepStrictEqual(bad, []);
});
