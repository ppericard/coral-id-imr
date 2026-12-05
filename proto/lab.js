// Lab: a playground of visual, interactive prototypes. Each prototype lives in its own proto/<id>.js
// and registers itself with LAB.add(). Routes: #tools (hub), #tools/<id>, #tools/<id>/<arg>.
// A prototype that graduates moves to a site section (see GRADUATED) and gets its address there (core.js routeOut: its page
// key is its id, e.g. basics → #coral/learn/basics).
// Stamped at deploy (tools/stamp_versions.py: one hash of the Lab files), never edited: browsers never mix new and old files.
const LAB_V = 84;
// One SVG icon set for the Tools hub (one weight and size, unlike Unicode glyphs).
// 24 px grid, 1.75 stroke, currentColor; a tool without an entry falls back to its `icon` text.
const LAB_ICONS = {
  map: '<circle cx="12" cy="12" r="2.5"/><circle cx="4.5" cy="6" r="1.8"/><circle cx="19.5" cy="6" r="1.8"/><circle cx="4.5" cy="18" r="1.8"/><circle cx="19.5" cy="18" r="1.8"/><circle cx="12" cy="3" r="1.5"/><path d="M10 10.8 6 7.1M14 10.8l4-3.7M10 13.2l-4 3.7M14 13.2l4 3.7M12 9.5V4.5"/>',
  anatomy:
    '<path d="M12 2.8 20 7.4v9.2L12 21.2 4 16.6V7.4z"/><circle cx="12" cy="12" r="3.2"/><path d="M12 5.5v3.3M12 15.2v3.3M6.4 8.8l2.8 1.6M14.8 13.6l2.8 1.6M6.4 15.2l2.8-1.6M14.8 10.4l2.8-1.6"/>',
  // A polyp on its cup: ring of tentacles over a stony cup.
  basics: BASICS_ICON, // app.js (the Learn path's step 0 card draws it too)
  zoom: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.5-4.5M11 8v6M8 11h6"/>',
  elim: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18M10.5 10.5l3 3M13.5 10.5l-3 3"/>',
  matrix:
    '<g fill="currentColor" stroke="none"><circle cx="5" cy="5" r="1.6"/><circle cx="12" cy="5" r="1.6"/><circle cx="19" cy="5" r="1.6"/><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="5" cy="19" r="1.6"/><circle cx="19" cy="19" r="1.6"/></g><circle cx="19" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/>',
  web: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="10" cy="18" r="2.5"/><path d="m8.5 6.4 7 1.2M16.4 10l-4.8 6M6.8 8.4l2.4 7.2"/>',
  size: '<rect x="2" y="8" width="20" height="8" rx="1.5"/><path d="M6 8v3M10 8v4.5M14 8v3M18 8v4.5"/>',
  reveal: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  spot: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>',
  gallery:
    '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
  idkey: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.5-4.5"/>',
  // A fish under a magnifier (the Fish ID Key).
  fishkey:
    '<circle cx="10" cy="10" r="7"/><path d="m20.5 20.5-5.5-5.5M6 10c1.2-1.6 2.6-2.4 4-2.4s2.6.8 3.4 2.4c-.8 1.6-2 2.4-3.4 2.4S7.2 11.6 6 10zM6 10l-1.5-1.2M6 10l-1.5 1.2"/>',
  type: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  pairs: '<rect x="3" y="6" width="10" height="14" rx="2"/><path d="M9 6V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-6"/>',
  // Two photos side by side with an equals sign between them.
  samediff:
    '<rect x="2.5" y="5" width="8" height="14" rx="1.5"/><rect x="13.5" y="5" width="8" height="14" rx="1.5"/><path d="M10.5 10.5h3M10.5 13.5h3"/>',
  // Three squares and a circle: three of a kind and the odd one out.
  oddone:
    '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><circle cx="17.25" cy="17.25" r="4.25"/>',
  // Four photos over a row of names (Matrix, the game: the Feature matrix keeps `matrix`).
  matrixgame:
    '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><path d="M3 15h4M9 15h4M15 15h6M3 19.5h6M11 19.5h4M17 19.5h4"/>',
  // A small fish and a larger one, and an arrow between them (Life stages matched).
  lifestages:
    '<path d="M2.5 16c1.1-1.7 2.4-2.5 3.8-2.5s2.6.8 3.5 2.5c-.9 1.7-2.1 2.5-3.5 2.5S3.6 17.7 2.5 16zM2.5 16 1 14.8M2.5 16 1 17.2M12 10c1.8-2.6 4-4 6.5-4s4.5 1.2 4.5 4c-1.9 2.6-4.1 4-6.6 4S13.8 12.6 12 10zM12 10l-1.6-1.4M12 10l-1.6 1.4"/><circle cx="19.2" cy="9.4" r=".7" fill="currentColor"/>',
  // A branching tree: a trunk splitting twice (Down the tree).
  downtree:
    '<circle cx="12" cy="4" r="1.8"/><circle cx="6" cy="12" r="1.8"/><circle cx="18" cy="12" r="1.8"/><circle cx="3.5" cy="20" r="1.6"/><circle cx="8.5" cy="20" r="1.6"/><path d="M12 5.8 7 10.4M12 5.8l5 4.6M5.4 13.6 4 18.4M6.6 13.6l1.4 4.8"/>',
  // A card over a dimmed screen (the cards and pop-ups mock-up).
  cards:
    '<rect x="2.5" y="3.5" width="19" height="17" rx="2"/><rect x="6.5" y="7" width="11" height="10" rx="1.5"/><path d="M9 10.5h6M9 13.5h4"/>'
};
const labIcon = p =>
  LAB_ICONS[p.id]
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${LAB_ICONS[p.id]}</svg>`
    : p.icon || '';
const LAB = {
  list: [],
  files: [
    'idkey',
    'fishkey',
    'basics',
    'fishbasics',
    'seaslugbasics',
    'map',
    'anatomy',
    'zoom',
    'elim',
    'matrix',
    'web',
    'size',
    'reveal',
    'spot',
    'type',
    'pairs',
    'samediff',
    'oddone',
    'matrixgame',
    'lifestages',
    'downtree',
    'gallery',
    'cards'
  ],
  stop: null,
  pending: 0,
  add(p) {
    this.list.push(p);
  }
};
// Graduated prototypes and the section of MODES (app.js) they now live in. fishbasics (Fish basics, proto/fishbasics.js)
// is the page key 'basics' of the fish: labTool opens the module of the subject on screen (UNITS basics mod); it has no
// address of its own and no line on the Tools page (hub: false); seaslugbasics (Sea slug basics,
// proto/seaslugbasics.js) is the sea slugs' the same way.
const GRADUATED = {idkey: 'identify', pairs: 'practice', basics: 'learn', fishbasics: 'learn', seaslugbasics: 'learn'};
const SECTION_NAME = {learn: 'Learn', identify: 'Identify', practice: 'Practice'};
const isLabHash = h => h.startsWith('lab') || h.split('|')[0] in GRADUATED;
// Load every prototype; once all are in, redraw if the reader opened a Lab page directly. One that fails (unstable
// line) is tried again up to 3 times, 1, 2 then 3 s later.
const labLoad = (f, n = 0) => {
  const s = document.createElement('script');
  s.src = `proto/${f}.js?v=${LAB_V}`;
  s.async = false;
  const done = () => {
    const h = hashNow();
    if (--LAB.pending === 0 && DATA && (isLabHash(h) || !h || h === 'home')) route();
  };
  s.onload = done;
  s.onerror = () => {
    s.remove();
    if (n < 3) setTimeout(() => labLoad(f, n + 1), 1000 * (n + 1));
    else done();
  };
  document.head.appendChild(s);
};
LAB.files.forEach(f => {
  LAB.pending++;
  labLoad(f);
});

/* ---------- helpers shared by the prototypes ---------- */
// Slate order (data.json key order).
const labNames = () => Object.keys(DATA.gen);
// The genera a Lab game of the corals' own asks about (rule L4: one progression path for every game or mode, no exceptions):
// those the player has unlocked on the quiz path (model.js unlocked), in the corals whatever the subject on screen. These
// helpers (labPlay, labNames, labNone, labChoices) are for the tools that read the corallite traits (Spot the feature, the
// Zoom ladder, Elimination, Anatomy), which stay the corals' for that reason; the tools that run on the subject on screen
// (samediff, oddone, matrixgame, type, reveal, web) read unlocked() and GX instead, with the helpers further down. Wrong
// choices may name any genus, as the quiz's do (model.js distractors); the reference tools (map, matrix, gallery, key,
// board, sizes, explorer) keep every genus.
const labPlay = () => {
  if (typeof unlocked !== 'function') return labNames();
  const f = () => unlocked(labNames());
  return typeof inSubject === 'function' && typeof SUBJECTS !== 'undefined' ? inSubject(SUBJECTS[0].id, f) : f();
};
// Nothing unlocked yet (a new player): the game says where genera open instead of asking about one never met.
const labNone = el => {
  if (labPlay().length) return false;
  el.innerHTML = `<p class="note">This game asks about the genera you have met. Meet a few in the quiz first.</p><p><a class="next" href="${esc(hr('quiz'))}">Play the quiz</a></p>`;
  return true;
};
// A genus the Lab names by its bare name (the anatomy and basics lists) or by its unit (the games, from labNames): its unit, which
// the page keys, GX and the photos read; the scheme's spelling is idempotent (core.js unitIn).
const labU = n =>
  unitIn(
    SUBJECTS.find(S => S.flat),
    n
  );
const genLink = n => hr('sheet-' + labU(n));
const labFams = () => [...new Set(Object.values(DATA.gen).map(g => g.fam))].sort();
// Mid-tone hues read on both light and dark backgrounds.
const famColor = f => `hsl(${Math.round((labFams().indexOf(f) * 360) / labFams().length + 190) % 360} 58% 50%)`;
const igColor = n => (n ? `hsl(${groupHue(n)} 55% 52%)` : 'hsl(0 0% 55%)'); // same colours as the rest of the app
const viewPhoto = (n, v) => {
  const g = GX(labU(n));
  return (g.views[v] || [])[0] || (g.views.macro || [])[0] || cover(g);
};
const thumbSrc = (n, v = 'macro', size = 's') => img(viewPhoto(n, v), size);
const trOpt = id => DATA.traits.flatMap(t => t.opts).find(o => o.id === id);
const trName = id => (trOpt(id) || {t: id}).t;
const trSet = c => DATA.traits.find(t => t.id === c).opts.map(o => o.id);
// A genus's corallite traits (data.json): `tr` the traits of the genus, `trs` traits found in some of its species only
// (a clear crown of paliform lobes in a few Favites, say). Every tool reads them through these
// helpers and the same rule, never by genus name: 1 = the genus has it, 0.5 = some species, 0 = no. A some-species
// trait counts half a match in the Coral ID Key, never eliminates in the Elimination board, and is labelled so.
const trHas = (g, id) => (g.tr.includes(id) ? 1 : (g.trs || []).includes(id) ? 0.5 : 0);
const trAll = g => [...g.tr, ...(g.trs || []).filter(id => !g.tr.includes(id))];
const SOME_SP = 'some species';
const trLabel = (g, id) => trName(id) + (trHas(g, id) === 0.5 ? ` (${SOME_SP})` : '');
// The strict filter of one trait family: with nothing picked any genus fits; else it must be able to show one pick.
const trFits = (g, picked) => !picked.length || picked.some(id => trHas(g, id) > 0);
const tag = n => (GX(n).n ? 'No. ' + GX(n).n : '★ not surveyed');
// The corallite features that decide, as a short line (never the growth form).
const whyLine = n =>
  'Corallites: ' +
  trAll(GX(n))
    .map(id => trLabel(GX(n), id))
    .map(esc)
    .join(' · ');
const lookAlikes = n => GX(n).look.filter(onList);
// Choices for a question: the target, its look-alikes first, then random genera.
function labChoices(t, k = 4) {
  const out = [t, ...shuffle(lookAlikes(t))].slice(0, k);
  shuffle(labNames()).forEach(n => {
    if (out.length < k && !out.includes(n)) out.push(n);
  });
  return shuffle(out);
}
const labHead = (title, lede) =>
  `<div class="crumbs"><a href="${esc(hr('lab'))}">Tools</a> › ${esc(title)}</div><h2>${esc(title)}</h2>${lede ? `<p class="lede">${lede}</p>` : ''}`;
// Keep / trim votes, so the owner can tell which prototypes to keep.
const labVotes = () => store.get('reefid-lab-votes', {}) || {};

/* ---------- the Lab's photo games on the subject on screen (proto/samediff.js, proto/oddone.js) ----------
   Untimed, nothing scored, logged or saved (rule U13: they graduate only with Pierre's OK), one engine for every subject
   (rule S1): the units are the player's unlocked ones (model.js unlocked, rule L4), the photos the draw's own (model.js
   photoSet, as the duels'), the feedback the quiz's (quiz.js fbLine). What both games share is here: the photo source, the
   tips behind More and the short feedback sheet. None of it calls the quiz's recorders (tests/oddone.test.js greps for it). */
// The observation a photo belongs to (rule P4: one observation is one colony or one fish), else its file.
const labObs = p => p.o || p.f;
// A source of game photos, each game its own (so its list of the photos shown last is its own): {photo, seen}. photo(n, want)
// gives a photo of unit n by the draw's own choice (photoSet: the photo the player's level aims for, as a duel's; of what it
// shows, the closest view: a close-up for a coral, the one photo of a fish) or null. want narrows it: {view, not, tile}: in
// that view of the draw's, not of the observation or observations `not` (a key or a list), and, tile, only with (true) or
// only without (false) the fish's square cut (xc), so the photos of one question are framed alike, whichever of them is
// the odd one; fit(q): a test the photo must pass (Memory's pair: a species or a phase beside the first photo's). A photo carries its view as `sdv`. seen(list) adds the photos shown, so the next draw leaves them out while
// others can be drawn (the last `max`).
// k and f: the question's format as photoSet takes it (its plausible choices and its format: 2 and 'compare' for a side by
// side; Infinity and 'typed' for a typed answer, 4 and 'k4' for four choices), so a photo is aimed as the quiz aims it.
function labShots(max = 8, k = 2, f = 'compare') {
  const recent = [];
  // The view a photo of unit n is in (the draw's views, and the player's reserved photos the draw may take back: core.js
  // heldOf, model.js takeBack), '' when the game has none of it.
  const view = (n, q) =>
    ['wide', 'medium', 'macro'].find(v => gamePics(n, v).some(x => x.f === q.f) || heldOf(GX(n), v).some(x => x.f === q.f)) || '';
  const photo = (n, want) => {
    const not = [].concat((want && want.not) || []),
      fits = q =>
        !want ||
        ((!want.view || view(n, q) === want.view) &&
          !not.includes(labObs(q)) &&
          (want.tile === undefined || !!(q.xc && !q.r) === want.tile) &&
          (!want.fit || want.fit(q)));
    for (const keep of [q => fits(q) && !recent.includes(labObs(q)), fits]) {
      const s = photoSet(n, null, 0, k, f, keep).shown,
        p = s[s.length - 1];
      if (p) return {...p, sdv: view(n, p)};
    }
    return null;
  };
  const seen = ps => ps.forEach(p => (recent.push(labObs(p)), recent.length > max && recent.shift()));
  return {photo, seen};
}
// One unit and one photo of it for a game that asks about a unit by itself (Type, Blur reveal): the units tried in a random
// order, the first with a photo wins (a few units unlocked, some without a photo, never loops: each is tried once, at most
// 24). photo: labShots' photo; view: a view key of the subject (SUBJ.views) or 'any'; a unit with none in that view gives
// its photo in another (the draw's own choice). Null when no unit has a photo. {t, p}.
function labDraw(units, photo, view = 'any', rnd = Math.random) {
  const L = [...new Set(units)];
  for (let i = L.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [L[i], L[j]] = [L[j], L[i]];
  }
  for (const t of L.slice(0, 24)) {
    const p = (view !== 'any' && photo(t, {view})) || photo(t, null);
    if (p) return {t, p};
  }
  return null;
}
// The view buttons of a game on the subject on screen (its own views: SUBJECTS views); none for a subject with one view.
const labViewChips = view =>
  SUBJ.views.length < 2
    ? ''
    : `<div class="chips">${[['any', 'Any view'], ...SUBJ.views]
        .map(([v, t]) => `<button class="chip" type="button" data-v="${v}" aria-pressed="${v === view}">${esc(t)}</button>`)
        .join('')}</div>`;
// What a game on the subject on screen says when it has nothing to ask: no unit unlocked yet (the quiz opens them), or
// unlocked ones without a photo to show.
const labEmpty = (el, met) => {
  el.innerHTML = `<p class="note">${
    met
      ? `No photo of the ${esc(SUBJ.many)} you have met to ask about yet. Try the quiz.`
      : `This game asks about the ${esc(SUBJ.many)} you have met. Meet a few in the quiz first.`
  }</p><p><a class="next" href="${esc(hr('quiz'))}">Play the quiz</a></p>`;
};
// The ID tips of the units of a question, each in its box (behind More).
const labTips = units =>
  units
    .map(n => {
      const g = GX(n);
      return g.qt || g.sum
        ? `<div class="tipbox fbtips"><p class="label">${uname(n)} · ${tipsLabel(g)}</p>${tipsList(g, 'imrfb')}</div>`
        : '';
    })
    .join('');
// The short feedback sheet of a photo game in q (the quiz's own: .fb.fbs, #after, rule C3): o.good, the verdict; o.head, its
// sentence; o.line, the one decisive line (quiz.js fbLine); o.more, the panel behind More before the credits of o.photos;
// the report button for o.rep (sync.js repBtn) under the decisive line, in view as the quiz's is; o.next draws the next
// question; o.fit lays the stage out again. o.v: the verdict's word where it is neither Yes nor No (Down the tree's
// "Partly"), o.mid its heading's neutral style (a partial credit is neither the right-answer green nor the miss's red).
function labSheet(q, o) {
  q.classList.add('done');
  q.querySelector('#after').innerHTML = `<div class="fb fbs">
    <h3 class="${o.good ? 'ok cheer' : o.mid ? 'mid' : 'ko'}"><span class="v">${o.v || (o.good ? '✓ Yes' : '✗ No')},</span> ${o.head}</h3>${o.line}<p class="fbrep">${repBtn(o.rep)}</p>
    <div class="fbmore" id="fbmore" hidden>${o.more}<p class="credit">${o.photos.map(credit).join('<br>')}</p></div>
  </div>
  <div class="fbrow"><button class="next sec" type="button" id="fbmbtn" aria-controls="fbmore" aria-expanded="false">More</button><button class="next" type="button" id="next">Next <kbd>↵</kbd></button></div>`;
  const mb = q.querySelector('#fbmbtn'),
    mp = q.querySelector('#fbmore'),
    nb = q.querySelector('#next');
  mb.onclick = () => {
    mp.hidden = !mp.hidden;
    mb.setAttribute('aria-expanded', String(!mp.hidden));
    mb.textContent = mp.hidden ? 'More' : 'Less';
    if (isStacked()) o.fit();
  };
  nb.onclick = o.next;
  nb.focus({preventScroll: true});
  if (isStacked()) window.scrollTo(0, 0);
  o.fit();
}

function viewLab(h) {
  // Lab pages use the full window width (see lab.css).
  document.documentElement.dataset.page = 'lab';
  if (LAB.stop) {
    try {
      LAB.stop();
    } catch (e) {}
    LAB.stop = null;
  }
  if (LAB.pending) {
    $v.innerHTML = '<p class="note">Loading the Lab…</p>';
    return;
  }
  const [id, ...args] = h.slice(4).split('|');
  const p = LAB.list.find(x => x.id === id);
  // A Tools address of no tool here (a graduated one included: it lives in its section), or of a tool not offered to this
  // player (`on`: the Fish ID Key, while its subject is not open to them): the Tools page.
  if (id && (!p || GRADUATED[id] || (p.on && !p.on()))) {
    location.replace(hr('lab'));
    return;
  }
  if (p) {
    $v.innerHTML = `<div class="lab">${labHead(p.title, p.lede)}<div id="labroot"></div></div>`;
    const stop = p.render(document.getElementById('labroot'), ...args);
    if (typeof stop === 'function') LAB.stop = stop;
    return;
  }
  const votes = labVotes();
  // A prototype marked `admin` (a design mock-up for the owner, e.g. cards) is listed in the admin's browser only; its
  // link works for anyone.
  const order = LAB.files
    .map(f => LAB.list.find(x => x.id === f))
    .filter(p => p && !GRADUATED[p.id] && (!p.admin || IS_ADMIN) && (!p.on || p.on()));
  const grad = LAB.files.map(f => LAB.list.find(x => x.id === f)).filter(p => p && GRADUATED[p.id] && p.hub !== false);
  $v.innerHTML = `<div class="lab"><h2>Tools</h2>
  <p class="lede">Optional extras, still being tested, to learn, remember and identify the genera through pictures and play. Learn, Practice and Identify are all you need; try these when you want another angle${IS_ADMIN ? ', then mark each one keep or trim: your marks stay in this browser and tell us what to develop further' : ''}.</p>
  <div class="labhub">${order
    .map(
      p => `<article class="labtile">
    <a class="labopen" href="${esc(hr('lab-' + p.id))}"><span class="labicon" aria-hidden="true">${labIcon(p)}</span><b>${esc(p.title)}</b><span>${esc(p.blurb)}</span></a>
    ${
      !IS_ADMIN
        ? ''
        : `<div class="labvote" role="group" aria-label="Keep or trim ${esc(p.title)}">
      <button type="button" data-vote="${p.id}|keep" aria-pressed="${votes[p.id] === 'keep'}">Keep</button>
      <button type="button" data-vote="${p.id}|trim" aria-pressed="${votes[p.id] === 'trim'}">Trim</button>
    </div>`
    }</article>`
    )
    .join('')}</div>
  <h3>Now in the main sections</h3>
  <div class="labgrad">${grad.map(p => `<a href="${esc(hr(p.id))}"><span class="labicon" aria-hidden="true">${labIcon(p)}</span><b>${esc(p.id === 'basics' ? basicsWords().name : p.title)}</b><small>${SECTION_NAME[GRADUATED[p.id]]}</small></a>`).join('')}</div></div>`;
  $v.querySelectorAll('[data-vote]').forEach(
    b =>
      (b.onclick = () => {
        const [id, v] = b.dataset.vote.split('|'),
          all = labVotes();
        all[id] = all[id] === v ? undefined : v;
        store.set('reefid-lab-votes', all);
        b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.vote === id + '|' + all[id])));
      })
  );
}
// A graduated tool, shown as a page of its section: no Lab crumbs, the section's tab bar gives the context.
function labTool(h) {
  const [id0, ...args] = h.split('|');
  if (!GRADUATED[id0]) return false;
  // The basics page is the subject on screen's module (UNITS basics mod: Coral basics, Fish basics).
  const id = id0 === 'basics' ? basicsWords().mod || id0 : id0;
  document.documentElement.dataset.page = 'lab';
  if (LAB.stop) {
    try {
      LAB.stop();
    } catch (e) {}
    LAB.stop = null;
  }
  const p = LAB.list.find(x => x.id === id);
  if (!p) {
    $v.innerHTML = '<p class="note">Loading…</p>';
    return true;
  }
  $v.innerHTML = `<div class="lab"><h2>${esc(p.title)}</h2>${p.lede ? `<p class="lede">${p.lede}</p>` : ''}<div id="labroot"></div></div>`;
  const stop = p.render(document.getElementById('labroot'), ...args);
  if (typeof stop === 'function') LAB.stop = stop;
  return true;
}
// Leaving the Lab stops any running animation or timer.
addEventListener('hashchange', () => {
  const h = hashNow();
  if (isLabHash(h) || !h || h === 'home') return;
  delete document.documentElement.dataset.page;
  if (LAB.stop) {
    try {
      LAB.stop();
    } catch (e) {}
    LAB.stop = null;
  }
});
