require('./slot.js').testGuard();
// autosort.js: the sure rule per field, the 1-in-20 Check sampling, the log codes, agreement and auto-off, retests,
// metric flags (docs/ARCHITECTURE.md "Auto-sort").
const test = require('node:test'),
  assert = require('node:assert'),
  path = require('path');
const {
  visualOnly,
  AUTO,
  autoCheck,
  autoSure,
  autoCode,
  autoParse,
  autoIdx,
  pierreOf,
  curIdx,
  autoCompare,
  autoSigs,
  autoStamp,
  autoAnswer,
  autoWaits,
  autoState,
  retestStats,
  metFlag,
  rankPct
} = require('../autosort.js');

test('sure rule: what the pass is sure of, field by field', () => {
  // Any doubt is Pierre's, whatever the field.
  assert.strictEqual(autoSure({k: 'best', v: 'wide', q: 3, fm: 'B', u: ['form']}), null);
  assert.strictEqual(autoSure({g: 'exclude', u: ['aside']}), null);
  assert.strictEqual(autoSure(null), null);
  // A sure add: best of its observation in its view, Fair or Good, view and form given; the crop comes along.
  assert.deepStrictEqual(autoSure({k: 'best', v: 'wide', q: 2, fm: 'Bp', c: [0.1, 0, 1, 1]}), {
    keep: 'add',
    view: 'wide',
    quality: 2,
    form: 'Bp',
    crop: [0.1, 0, 1, 1]
  });
  assert.strictEqual(autoSure({k: 'best', v: 'macro', q: 3, fm: 'x'}).keep, 'add');
  // Another zoom, framing or angle of the observation (alt) is added like the best (the duplicate decision of every subject).
  assert.deepStrictEqual(autoSure({k: 'alt', v: 'wide', q: 3, fm: 'B'}), {keep: 'add', view: 'wide', quality: 3, form: 'B', crop: null});
  // Not an add: no form, no view, no quality.
  assert.strictEqual(autoSure({k: 'best', v: 'wide', q: 3}), null);
  assert.strictEqual(autoSure({k: 'best', q: 3, fm: 'B'}), null);
  assert.strictEqual(autoSure({k: 'best', v: 'wide', fm: 'B'}), null);
  // A Poor photo is added like a Fair one, its quality written (rule P3: identifiable, low visual quality).
  assert.deepStrictEqual(autoSure({k: 'best', v: 'wide', q: 1, fm: 'B'}), {keep: 'add', view: 'wide', quality: 1, form: 'B', crop: null});
  assert.strictEqual(autoSure({k: 'alt', v: 'macro', q: 1, fm: 'x'}).keep, 'add');
  // Sure rejects: the pre-sort's rules (near-duplicate, several corals), excluded when unusable.
  assert.deepStrictEqual(autoSure({k: 'dup', v: 'wide', q: 3, fm: 'B'}), {keep: 'reject', why: 'dup'});
  assert.deepStrictEqual(autoSure({k: 'best', v: 'wide', q: 2, fm: 'B', m: 1}), {keep: 'reject', why: 'multi'});
  assert.deepStrictEqual(autoSure({k: 'best', v: 'wide', q: 1, fm: 'B', m: 1}), {keep: 'reject', why: 'multi'});
  assert.deepStrictEqual(autoSure({g: 'exclude', q: 1, fm: 'x'}), {keep: 'exclude'});
  // A comparison image: moving it is Pierre's call.
  assert.strictEqual(autoSure({g: 'cmp', q: 2, fm: 'M'}), null);
});

test('visual criteria only: no identity judgement of the pass reaches the admin (Pierre, 2026-11-04 and 2026-12-09)', () => {
  const S = visualOnly({
    v: 1,
    cand: {
      a: {v: 'wide', q: 2, g: 'Pachyseris', fm: 'F', n: 'Ridges'},
      b: {v: 'wide', q: 2, k: 'best', fm: 'B', u: ['genus'], n: 'Thick branches'},
      c: {v: 'wide', q: 2, k: 'best', fm: 'B', u: ['genus', 'multi']},
      d: {v: 'wide', q: 2, g: 'exclude', u: ['genus']},
      e: {v: 'wide', q: 2, g: 'cmp'},
      f: {v: 'macro', q: 3, k: 'best', fm: 'x'}
    },
    photo: {
      p1: {genus: 'Porites', from: 'Acropora'},
      p2: {genus: 'Porites', view: 'macro', unsure: ['genus'], from: 'Acropora'},
      p3: {genus: 'exclude'}
    },
    fish: {x: {jt: 'p1g0sm1', e: 5}}
  });
  // Another genus is dropped, and the photo stays the admin's: a dropped doubt never makes a sure judgment.
  assert.deepStrictEqual(S.cand.a, {v: 'wide', q: 2, fm: 'F', n: 'Ridges', u: ['keep']});
  assert.deepStrictEqual(S.cand.b.u, ['keep']);
  assert.deepStrictEqual(S.cand.c.u, ['multi']);
  assert.deepStrictEqual(S.cand.d.u, ['keep']);
  assert.strictEqual(S.cand.e.g, 'cmp');
  assert.deepStrictEqual(S.cand.f, {v: 'macro', q: 3, k: 'best', fm: 'x'});
  for (const j of Object.values(S.cand)) {
    assert.ok(!j.g || j.g === 'exclude' || j.g === 'cmp');
    assert.ok(!(j.u || []).includes('genus'));
    if (j !== S.cand.f) assert.strictEqual(autoSure(j), null);
  }
  // The genus pass: another genus is no suggestion; a photo with nothing else left is dropped.
  assert.deepStrictEqual(S.photo, {p2: {view: 'macro', from: 'Acropora'}, p3: {genus: 'exclude'}});
  assert.deepStrictEqual(S.fish, {x: {jt: 'p1g0sm1', e: 5}});
  assert.strictEqual(visualOnly(null), null);
});

// The data the admin reads carries no identity judgement (judging/BRIEF.md "Visual criteria only"): data/suggest.json and
// the candidate pass's files, as committed.
test('data/suggest.json and judging/cand hold no identity judgement', () => {
  const fs = require('fs'),
    root = path.join(__dirname, '..'),
    S = JSON.parse(fs.readFileSync(path.join(root, 'data', 'suggest.json'), 'utf8'));
  const bad = [];
  Object.entries(S.cand || {}).forEach(([f, j]) => {
    if ((j.g && j.g !== 'exclude' && j.g !== 'cmp') || (j.u || []).includes('genus')) bad.push(f);
  });
  Object.entries(S.photo || {}).forEach(([f, s]) => {
    if ((s.genus && s.genus !== 'exclude' && s.genus !== 'cmp') || (s.unsure || []).includes('genus')) bad.push(f);
  });
  const dir = path.join(root, 'judging', 'cand');
  for (const n of fs.readdirSync(dir).filter(x => x.endsWith('.json')))
    Object.entries(JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8')).photos || {}).forEach(([f, x]) => {
      if ('genus' in x || (x.unsure || []).includes('genus')) bad.push(n + ':' + f);
    });
  assert.deepStrictEqual(bad, []);
});

// Not measured on the real data/cand.json: what is left there is not a random sample of names. The auto-sort's adds leave
// data/cand.json at the next candidate refill (approved-photos workflow), while its Checks stay there until Pierre answers
// them, so the share of Checks among the candidates left grows with every run. The hash itself is checked on fixed names and on a large generated set.
test('1 in 20 Checks: deterministic per photo, 5% of candidate names', () => {
  // Fixed names, fixed answers: a change to the hash or the rule would make other photos Checks on Pierre's data.
  ['montipora-cand-260314187', 'pocillopora-cand-263351328', 'montipora-cand-265341179', 'fungia-cand-266074282'].forEach(f =>
    assert.strictEqual(autoCheck(f), true, f)
  );
  ['acropora-cand-260000000', 'porites-cand-260104729', 'pocillopora-cand-260209458', 'fungia-cand-260418916', 'acropora-cand-1'].forEach(
    f => assert.strictEqual(autoCheck(f), false, f)
  );
  // Independent of anything but the name (no device seed, no order).
  assert.strictEqual(autoCheck('acropora-cand-1'), autoCheck('acropora-cand-1'));
  // 100,000 names shaped like the real ones (genus-cand-<iNaturalist photo id>) over 8 genera: 1 in 20 overall
  // (binomial sd 0.07 points) and in each genus (sd 0.2 points), on a second pass too.
  const G = ['acropora', 'porites', 'pocillopora', 'montipora', 'fungia', 'favites', 'goniopora', 'turbinaria'],
    F = Array.from({length: 100000}, (_, i) => `${G[i % G.length]}-cand-${100000000 + i * 7919}`),
    n = F.filter(autoCheck).length,
    again = F.filter(autoCheck).length;
  assert.strictEqual(n, again, 'same photos on a second pass');
  assert.ok(Math.abs(n / F.length - 1 / AUTO.every) < 0.003, `checks ${((100 * n) / F.length).toFixed(2)}% of ${F.length}`);
  G.forEach(g => {
    const L = F.filter(f => f.startsWith(g + '-')),
      r = L.filter(autoCheck).length / L.length;
    assert.ok(Math.abs(r - 1 / AUTO.every) < 0.006, `${g}: checks ${(100 * r).toFixed(2)}% of ${L.length}`);
  });
});

test('log codes: written and read back', () => {
  const s = autoSure({k: 'best', v: 'medium', q: 3, fm: 'Mp', c: [0.1, 0, 1, 1]});
  assert.strictEqual(autoCode(s, {quality: true, form: true}, false, true), 'am3Mp#');
  assert.strictEqual(autoCode(s, {quality: false, form: true}), 'am.Mp');
  assert.strictEqual(autoCode(s, null, true), '?am3Mp');
  assert.strictEqual(autoCode({keep: 'reject'}), 'r');
  assert.strictEqual(autoCode({keep: 'exclude'}, null, true), '?x');
  assert.deepStrictEqual(autoParse('am3Mp#'), {
    check: false,
    held: false,
    undone: false,
    kind: 'a',
    view: 'medium',
    q: 3,
    fm: 'Mp',
    crop: true
  });
  assert.deepStrictEqual(autoParse('-aw.x'), {
    check: false,
    held: false,
    undone: true,
    kind: 'a',
    view: 'wide',
    q: undefined,
    fm: 'x',
    crop: false
  });
  assert.strictEqual(autoParse('?r').check, true);
  assert.strictEqual(autoParse('a'), null);
  assert.strictEqual(autoParse('rw2B'), null);
  assert.strictEqual(autoParse('zz'), null);
  const I = autoIdx({auto: {'2026-11-03': {a: 'aw2B'}, '2026-11-04': {b: '?r'}}});
  assert.strictEqual(I.a.day, '2026-11-03');
  assert.strictEqual(I.b.d.check, true);
});

test("Pierre's decision read from the curation", () => {
  const cur = {
    genera: {Acropora: {add: {a: 'wide', h: 'wide', m: 'wide'}, move: {m: 'macro'}, hide: ['h'], out: {o: 'Porites'}}},
    quality: {a: 3},
    gf: {a: 'Bp'},
    exclude: {x: 'excluded'},
    seen: {'cand:r': 1}
  };
  const ci = curIdx(cur);
  assert.deepStrictEqual(pierreOf(cur, ci, 'a'), {keep: 'add', view: 'wide', quality: 3, form: 'B'});
  assert.strictEqual(pierreOf(cur, ci, 'm').view, 'macro');
  ['h', 'x', 'r', 'o'].forEach(f => assert.strictEqual(pierreOf(cur, ci, f).keep, 'reject', f));
  assert.strictEqual(pierreOf(cur, ci, 'z').keep, null);
});

test('agreement: Checks count both ways, corrections only as disagreements', () => {
  const cur = {
    auto: {
      '2026-11-03': {
        c1: '?aw2B', // Check, Pierre added to Colony, Fair, Branching: agrees on all four
        c2: '?am3M', // Check, Pierre added to Colony, rated Fair: keep agrees, view and quality differ, form not given
        c3: '?r', // Check, Pierre added it: keep differs
        c4: '?aw2B', // Check not answered yet: nothing
        a1: 'aw2B', // applied, untouched: nothing (silence is not agreement)
        a2: 'aw2B', // applied, Pierre rated it Good: a quality correction
        a3: 'ac.T', // applied without quality (field off): his rating is no correction
        a4: 'r', // applied reject, Pierre added it later: a keep correction
        u1: '-aw2B' // undone, then rejected by Pierre: a keep correction
      }
    },
    genera: {G: {add: {c1: 'wide', c2: 'wide', c3: 'wide', a1: 'wide', a2: 'wide', a3: 'macro', a4: 'medium'}}},
    quality: {c1: 2, c2: 2, a1: 2, a2: 3, a3: 1},
    gf: {c1: 'B', a1: 'B', a2: 'B'},
    seen: {'cand:a4': 1, 'cand:u1': 1}
  };
  const C = autoCompare(cur),
    key = c => `${c.f}.${c.field}.${c.ok ? 'ok' : 'no'}.${c.how}`;
  assert.deepStrictEqual(C.map(key).sort(), [
    'a2.quality.no.fix',
    'a4.keep.no.fix',
    'c1.form.ok.check',
    'c1.keep.ok.check',
    'c1.quality.ok.check',
    'c1.view.ok.check',
    'c2.keep.ok.check',
    'c2.quality.no.check',
    'c2.view.no.check',
    'c3.keep.no.check',
    'u1.keep.no.fix'
  ]);
  const S = autoState(C);
  assert.deepStrictEqual([S.keep.n, S.keep.ok, S.view.n, S.quality.n, S.form.n], [5, 2, 2, 3, 1]);
  // Fewer than AUTO.n0 comparisons: not flagged, whatever the rate.
  assert.ok(!S.keep.low && !S.quality.low);
});

test('a field under its threshold is flagged once there are enough comparisons, unflagged when it recovers', () => {
  // Flagged only, never switched off (Pierre, 2026-11-30 09:41 and 2026-12-09 20:46, REE-357): autoState has no on/off.
  const mk = (ok, bad) => [...Array(bad).fill({field: 'quality', ok: false}), ...Array(ok).fill({field: 'quality', ok: true})];
  assert.strictEqual(autoState(mk(5, 4)).quality.low, false, '9 comparisons: too few to flag');
  assert.strictEqual(autoState(mk(7, 4)).quality.low, true, '7 of 11 = 64% < 73%');
  assert.strictEqual(autoState(mk(11, 4)).quality.low, false, '11 of 15 = 73.3%');
  // The window: 10 old misses, then 40 agreements: only the last 40 count, so it is no longer flagged.
  assert.strictEqual(autoState(mk(40, 10)).quality.low, false);
  assert.strictEqual(autoState(mk(30, 10)).quality.n, AUTO.win);
  // Per field: keep needs 90%.
  const k = [...Array(2).fill({field: 'keep', ok: false}), ...Array(10).fill({field: 'keep', ok: true})];
  assert.strictEqual(autoState(k).keep.low, true, '10 of 12 = 83% < 90%');
  assert.strictEqual(autoState(k).view.low, false, 'another field is not touched');
  assert.ok(!('on' in autoState(k).keep), 'no switch');
  assert.ok(AUTO.min.keep > AUTO.min.quality && AUTO.min.view > AUTO.min.quality && AUTO.min.quality === 0.73);
});

test('an applied Check (!): its answered state has one writer, his Add, Reject, Not this or × on its card', () => {
  // docs/decisions/2026-12-10-check-into-play.md: autoAnswer turns ! into ?; no time, rating or load does.
  assert.deepStrictEqual(
    [autoParse('!aw2B').check, autoParse('!aw2B').held, autoParse('?aw2B').held, autoParse('!r'), autoParse('-!aw2B')],
    [true, false, true, null, null]
  );
  assert.strictEqual(autoCode({keep: 'add', view: 'wide', quality: 2, form: 'B'}, null, '!'), '!aw2B');
  assert.strictEqual(autoCode({keep: 'add', view: 'wide', quality: 2, form: 'B'}, null, true), '?aw2B');
  const cur = {auto: {'2026-12-09': {c: '!aw2B'}}, genera: {G: {add: {c: 'wide'}}}},
    t = 1765000000;
  assert.deepStrictEqual(autoCompare(cur), [], 'applied, not answered: its own add says nothing');
  assert.strictEqual(autoWaits(autoParse('!aw2B'), 'add'), true, 'shown blind until answered');
  // A time alone (autoStamp on some other change) answers nothing.
  assert.strictEqual(autoWaits(autoParse('!aw2B@' + t.toString(36)), 'add'), true, 'a time is no answer');
  // His Add on the card, rated Good: autoAnswer turns it into a Check of his, every field compared.
  const A = {...cur, auto: autoAnswer(cur, 'c', t), quality: {c: 3}};
  assert.strictEqual(A.auto['2026-12-09'].c, '?aw2B@' + t.toString(36));
  assert.deepStrictEqual(
    autoCompare(A).map(c => `${c.field}.${c.ok ? 'ok' : 'no'}.${c.how}`),
    ['keep.ok.check', 'view.ok.check', 'quality.no.check']
  );
  assert.strictEqual(autoWaits(autoParse(A.auto['2026-12-09'].c), 'add'), false, 'answered: no longer waiting');
  assert.strictEqual(autoAnswer(cur, 'nobody', t), null);
});

test('Codex on #1863 (1): a rating and a crop on the open card of an applied Check are no answer', () => {
  const cur = {auto: {'2026-12-09': {c: '!aw2B'}}, genera: {G: {add: {c: 'wide'}}}},
    t = 1765000000,
    // rated Good and cropped on its card (admin.js setQ, the crop editor): draft saves, each through autoWhen's autoStamp
    rated = {...cur, quality: {c: 3}, crop: {c: [0.1, 0.1, 0.9, 0.9]}},
    S = autoStamp(rated, autoSigs(cur), t),
    after = S ? {...rated, auto: S} : rated;
  assert.strictEqual(S, null, 'nothing to time: its quality is no comparison yet');
  assert.deepStrictEqual(autoCompare(after), [], 'no agreement counted');
  assert.strictEqual(autoWaits(autoParse(after.auto['2026-12-09'].c), 'add'), true, 'still in the queue');
  // Then Add on the card: answered, out of the queue, every field counted (his Good against the judge's Fair).
  const added = {...after, auto: autoAnswer(after, 'c', t + 60)};
  assert.deepStrictEqual(
    autoCompare(added).map(c => `${c.field}.${c.ok ? 'ok' : 'no'}.${c.how}`),
    ['keep.ok.check', 'view.ok.check', 'quality.no.check']
  );
  assert.strictEqual(autoWaits(autoParse(added.auto['2026-12-09'].c), 'add'), false, 'out of the queue');
});

test('Codex on #1863 (2): a Check applied at load over an earlier differing rating stays unanswered', () => {
  // An undecided candidate he had rated Good; the judge says Fair; autoRun applies its Check ("!aw2B") and saveRun's
  // saveDraft(true) runs autoWhen's autoStamp against the draft before the run.
  const before = {quality: {c: 3}, genera: {}},
    run = {quality: {c: 3}, genera: {G: {add: {c: 'wide'}}}, auto: {'2026-12-09': {c: '!aw2B'}}},
    S = autoStamp(run, autoSigs(before), 1765000000),
    after = S ? {...run, auto: S} : run;
  assert.strictEqual(after.auto['2026-12-09'].c[0], '!', 'still an applied Check, not answered');
  assert.deepStrictEqual(autoCompare(after), [], 'his earlier rating counts nothing, the keep and view neither');
  assert.strictEqual(autoWaits(autoParse(after.auto['2026-12-09'].c), 'add'), true, 'still in the queue');
});

test('× (Remove) on an applied Check card answers it, like Reject; Undo restores the waiting ! (integrator, 2026-12-10)', () => {
  // admin.js: the card's × sets ANSWER before ACT.remove, so its one draft save runs autoAnswer: the photo is excluded for
  // good, his answer.
  const cur = {auto: {'2026-12-09': {c: '!aw2B'}}, genera: {G: {add: {c: 'wide'}}}},
    t = 1765000000,
    x = {auto: cur.auto, exclude: {c: 'excluded'}},
    after = {...x, auto: autoAnswer(x, 'c', t)};
  assert.strictEqual(after.auto['2026-12-09'].c, '?aw2B@' + t.toString(36), 'answered: ! turned into ?');
  assert.deepStrictEqual(
    autoCompare(after).map(c => `${c.field}.${c.ok ? 'ok' : 'no'}.${c.how}`),
    ['keep.no.check'],
    'his answer: a Keep disagreement'
  );
  assert.strictEqual(autoWaits(autoParse(after.auto['2026-12-09'].c), 'reject'), false, 'no longer waiting');
  // Undo gives the draft before the click back: the Check applied and waiting again.
  assert.strictEqual(autoWaits(autoParse(cur.auto['2026-12-09'].c), 'add'), true);
  assert.deepStrictEqual(autoCompare(cur), []);
});
test('an applied Check corrected elsewhere (Remove, Not this, a move) still counts as a correction', () => {
  const cur = {auto: {'2026-12-09': {c: '!aw2B'}}, genera: {G: {add: {c: 'wide'}}}},
    t = 1765000000,
    removed = {auto: cur.auto, exclude: {c: 'excluded'}},
    RT = {...removed, auto: autoStamp(removed, autoSigs(cur), t)};
  assert.deepStrictEqual(
    autoCompare(RT).map(c => `${c.field}.${c.ok ? 'ok' : 'no'}.${c.how}`),
    ['keep.no.fix'],
    'Remove on its genus page: a Keep disagreement, timed'
  );
  assert.strictEqual(RT.auto['2026-12-09'].c, '!aw2B@' + t.toString(36), 'timed, its flag untouched');
  const moved = {...cur, genera: {G: {add: {c: 'wide'}, move: {c: 'medium'}}}};
  assert.deepStrictEqual(
    autoCompare(moved).map(c => `${c.field}.${c.ok ? 'ok' : 'no'}.${c.how}`),
    ['view.no.fix'],
    'moved to another view'
  );
  assert.deepStrictEqual(autoWaits(autoParse('!aw2B'), 'reject'), false, 'removed: no longer waiting');
});

test('a Check not applied (?) counts once decided, as before', () => {
  assert.strictEqual(autoCompare({auto: {d: {c: '?r'}}, seen: {'cand:c': 1}})[0].how, 'check');
});

test('an auto add Pierre removed (Remove on its genus page: add gone, excluded) is a Keep disagreement', () => {
  // admin.js ACT.remove on an auto-added photo deletes its add and excludes it (a reject mark from a rejected candidate and an
  // old Remove's hide entry read the same way).
  const cur = {auto: {'2026-11-03': {a1: 'aw2B', a2: 'aw2B'}}, genera: {G: {add: {a2: 'wide'}}}, exclude: {a1: 'excluded'}};
  assert.strictEqual(pierreOf(cur, curIdx(cur), 'a1').keep, 'reject');
  const C = autoCompare(cur);
  assert.deepStrictEqual(
    C.map(c => [c.f, c.field, c.ok, c.how]),
    [['a1', 'keep', false, 'fix']]
  );
  assert.strictEqual(autoState(C).keep.ok, 0);
});

test('a photo two devices logged on different days counts once (the latest entry, as autoIdx)', () => {
  // merge3 keeps both daily maps when two drafts logged the same photo on different days.
  const cur = {
    auto: {'2026-11-03': {c: '?aw2B', a: 'r'}, '2026-11-04': {c: '?aw2B', a: '-r'}},
    genera: {G: {add: {c: 'wide', a: 'medium'}}},
    quality: {c: 2},
    gf: {c: 'B'}
  };
  const C = autoCompare(cur);
  assert.deepStrictEqual(C.map(c => `${c.f}.${c.field}.${c.ok ? 'ok' : 'no'}.${c.how}`).sort(), [
    'a.keep.no.fix',
    'c.form.ok.check',
    'c.keep.ok.check',
    'c.quality.ok.check',
    'c.view.ok.check'
  ]);
  assert.strictEqual(C.find(c => c.f === 'a').day, '2026-11-04', 'the latest entry is the one compared');
  assert.strictEqual(autoState(C).keep.n, 2);
});

test('an auto add sent to another genus ("Not this") and added there is a Keep disagreement', () => {
  // ACT.out drops the add in its own genus and writes out; Pierre then adds it in the genus it went to: the auto
  // added it to the wrong genus, so the add elsewhere is no agreement.
  const cur = {
    auto: {'2026-11-03': {a1: 'aw2B', c1: '?aw2B'}},
    genera: {A: {out: {a1: 'B', c1: 'B'}}, B: {add: {a1: 'wide', c1: 'wide'}}},
    quality: {a1: 2, c1: 2},
    gf: {a1: 'B', c1: 'B'}
  };
  const ci = curIdx(cur);
  assert.strictEqual(pierreOf(cur, ci, 'a1').keep, 'reject');
  assert.deepStrictEqual(
    autoCompare(cur).map(c => [c.f, c.field, c.ok, c.how]),
    [
      ['a1', 'keep', false, 'fix'],
      ['c1', 'keep', false, 'check']
    ]
  );
});

test('agreement window in the order Pierre answered: a Check of an older run answered now is among the latest', () => {
  assert.strictEqual(autoParse('?aw2B@t5a1kq').t, parseInt('t5a1kq', 36));
  assert.strictEqual(autoParse('-r@1').undone, true);
  assert.strictEqual(autoParse('r@'), null);
  // 40 Checks of a newer run, answered (in agreement) before he gets to the old one; then the old run's Check, answered
  // last, in disagreement on keep.
  const day2 = {};
  for (let i = 0; i < AUTO.win; i++) {
    const f = 'n' + String(i).padStart(2, '0');
    day2[f] = '?r@' + (1000 + i).toString(36);
  }
  const cur = {
    auto: {'2026-11-03': {old: '?r@' + (5000).toString(36), legacy: '?r'}, '2026-11-04': day2},
    genera: {G: {add: {old: 'wide'}}},
    seen: Object.fromEntries([...Object.keys(day2), 'legacy'].map(f => ['cand:' + f, 1]))
  };
  const C = autoCompare(cur).filter(c => c.field === 'keep');
  // Untimed (logged before the stamps) first, in the log's order; then by time.
  assert.deepStrictEqual(
    [C[0].f, C[1].f, C[C.length - 1].f],
    ['legacy', 'n00', 'old'],
    'oldest first by answer time, the untimed entry before every timed one'
  );
  const S = autoState(autoCompare(cur));
  assert.strictEqual(S.keep.n, AUTO.win);
  assert.strictEqual(S.keep.ok, AUTO.win - 1, 'the old run answered last is in the window (it used to fall out at once)');
});

test('autoStamp: the time goes on the photos Pierre just answered or corrected, only those', () => {
  const before = {
      auto: {'2026-11-03': {c1: '?aw2B', c2: '?r', a1: 'aw2B@1', a2: 'aw2B'}},
      genera: {G: {add: {c1: 'wide', a1: 'wide', a2: 'wide'}}},
      quality: {c1: 2, a1: 3},
      seen: {}
    },
    sig = autoSigs(before);
  assert.deepStrictEqual(Object.keys(sig).sort(), ['a1', 'c1']);
  assert.strictEqual(autoStamp(before, sig, 99), null, 'nothing changed: nothing stamped');
  // He answers the Check c2 (adds it) and corrects a1 again (Fair -> Poor): both stamped, c1 and a2 untouched.
  const after = JSON.parse(JSON.stringify(before));
  after.genera.G.add.c2 = 'medium';
  after.quality.a1 = 1;
  const A = autoStamp(after, sig, 36 * 36);
  assert.deepStrictEqual(A['2026-11-03'], {c1: '?aw2B', c2: '?r@100', a1: 'aw2B@100', a2: 'aw2B'});
  assert.notStrictEqual(A, after.auto, 'a new map: the draft is not changed in place');
  // An answer taken back (no comparison left): its code stays as it is.
  const back = JSON.parse(JSON.stringify(before));
  delete back.genera.G.add.c1;
  assert.strictEqual(autoStamp(back, sig, 5), null);
});

test('candidate refill: an auto-excluded candidate keeps its entry, so its Undo can bring it back (tools/excluded.py)', () => {
  const {execFileSync} = require('child_process');
  const py = `
import json, sys
sys.path.insert(0, 'tools')
import excluded as X
X.EX = {'acropora-cand-1': 'auto', 'acropora-cand-2': 'excluded', 'porites-3': 'auto'}
X.IDS = {X.pid(f) for f in X.EX} - {None}
d = {'gen': {'Porites': {'views': {'wide': [{'f': 'porites-3'}, {'f': 'porites-4'}]}}},
     'cand': {'Acropora': [{'f': 'acropora-cand-1', 'src': 'u1'}, {'f': 'acropora-cand-2'}, {'f': 'acropora-cand-5'}]}}
X.drop_excluded(d)
print(json.dumps({'cand': [p['f'] for p in d['cand']['Acropora']], 'views': [p['f'] for p in d['gen']['Porites']['views']['wide']]}))`;
  const R = JSON.parse(execFileSync('python3', ['-c', py], {cwd: path.join(__dirname, '..'), encoding: 'utf8'}));
  assert.deepStrictEqual(R.cand, ['acropora-cand-1', 'acropora-cand-5'], "the auto exclusion's entry stays, Pierre's own goes");
  assert.deepStrictEqual(R.views, ['porites-4'], 'an excluded photo still leaves every photo list on the site');
});

test('retests: Pierre against himself', () => {
  const S = retestStats({retest: {a: {q: [2, 2], fm: ['B', 'Bp']}, b: {q: [3, 2]}, c: {q: [2, 2]}}});
  assert.deepStrictEqual([S.quality.n, S.quality.ok, S.form.n, S.form.ok], [3, 2, 1, 1]);
  assert.strictEqual(retestStats({}).quality.rate, null);
});

test('metrics: a sanity flag only, never a decision on their own', () => {
  const ref = {lo: 40, hi: 300};
  const add3 = {k: 'best', v: 'wide', q: 3, fm: 'B'},
    poor = {k: 'best', v: 'wide', q: 1, fm: 'B'};
  assert.match(metFlag(autoSure(add3), add3, [100, 0.5, 800, 20], ref), /small for Good/);
  assert.strictEqual(metFlag(autoSure(add3), add3, [30, 0.5, 1600, 20], ref), 'soft for Good');
  assert.strictEqual(metFlag(autoSure(add3), add3, [100, 0.5, 1600, 20], ref), null);
  // A Poor add is not checked: Poor is a difficulty, never a gate, so a sharp Poor photo is added all the same.
  assert.strictEqual(metFlag(autoSure(poor), poor, [400, 0.5, 1600, 20], ref), null);
  // A Fair add, a duplicate, no metrics: nothing to flag.
  const add2 = {...add3, q: 2},
    dup = {...add3, k: 'dup'};
  assert.strictEqual(metFlag(autoSure(add2), add2, [10, 0.5, 600, 20], ref), null);
  assert.strictEqual(metFlag(autoSure(dup), dup, [400, 0.5, 1600, 20], ref), null);
  assert.strictEqual(metFlag(autoSure(add3), add3, undefined, ref), null);
  assert.strictEqual(rankPct([1, 2, 3, 4], 3), 50);
});
