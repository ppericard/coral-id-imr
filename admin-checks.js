/* ---------- Photo checks: Inbox › To do › Photo checks (docs/spec/photo-checks.md) ---------- */
// The game photos an agent proposes to look at, on one screen (REE-194; Pierre, 2026-11-26 16:55: «il faut probablement une
// manière de mettre à jour tout d'un coup après un coup d'oeil de 30 seconde de ma part … en regroupant les observations qui
// peuvent l'être», 16:59: «ok»). data/photo-checks.json holds the sets (agents write them in a pull request; checks.js checks
// the shape and the pure part), each photo with what changed and its proposal: exclude, move to the species iNaturalist now
// gives where we teach it, or look (nothing proposed). Each row opens on its proposal and he changes any with one click
// (Exclude | → species | Keep); Apply puts every row not on Keep into his draft in ONE Undo step, behind a confirmation
// (rule A2: a bulk action), through the writes of his own pages (the corals' Remove, ACT.remove; a tree subject's Remove and
// Not this, autosort.js treeExclude, treeNotThis): the admin shows and proposes, he decides (rule A1), his Publish sends it.
// A row is done when its photo is excluded or moved in the draft; the count on the view is the proposals not done yet (a
// look counts for nothing). A Keep is not remembered: the row stays until its photo is excluded or moved.
let CHK = null, // data/photo-checks.json {v, sets}, once read and its shape checked; null before; {problems} when wrong
  CHK_LOAD = null;
const CHK_SEL = {}; // this tab's choices, {set id: {photo: choice}}, kept across redraws
function chkLoad() {
  if (CHK_LOAD) return CHK_LOAD;
  CHK_LOAD = fetch('data/photo-checks.json?v=1', {cache: 'no-cache'})
    .then(r => (r.ok ? r.json() : {v: 1, sets: []}))
    .catch(() => ({v: 1, sets: []}))
    .then(J => {
      const bad = checkProblems(
        J,
        SUBJECTS.map(s => s.id)
      );
      CHK = bad.length ? {v: 1, sets: [], problems: bad} : J;
      return CHK;
    });
  return CHK_LOAD;
}
const chkSets = () => (CHK ? CHK.sets : []),
  chkSubj = it => SUBJECTS.find(s => s.id === it.subject),
  // the part of the draft an item's subject keeps its photos in
  chkPart = it => curPart(DRAFT, chkSubj(it)),
  // the proposals still to do, every set: the view's count (on this view only, as the Reviews' count)
  chkOpen = () => chkSets().reduce((n, S) => n + checkOpen(S, chkPart).length, 0);
// What each subject's shape does for a choice: the flat subject's Remove (ACT.remove, its genus page's one click); a tree
// subject's (a unit is a species): checks.js checkTree on its part. A move is only offered where a species is named.
const CHK_FIX = {
  flat: it => ACT.remove((PHOTOS[it.f] || {}).genus || it.unit, it.f),
  tree: (it, c) => {
    partEdit(DRAFT, chkSubj(it), P => checkTree(P, it, c));
    saveDraft();
  }
};
// Apply the plan (checkPlan: [item, choice]) in ONE Undo step: each write saves the draft as the pages do, then the steps it
// pushed are folded into the one that gives back the draft as it was before the first (not when the history was cut at its
// limit meanwhile: those steps stay as they are).
function chkApply(plan) {
  const h0 = HIST.length,
    had = snap !== null;
  QUIET = true;
  try {
    plan.forEach(([it, c]) => CHK_FIX[treeShape(chkSubj(it))](it, c));
  } finally {
    QUIET = false;
  }
  if (had && HIST.length === h0 + plan.length && plan.length > 1) HIST.splice(h0 + 1);
  keepHist();
}
const CHK_WORD = {removed: 'Removed', moved: 'Moved'};
const chkWord = (it, st) => (st === 'moved' ? `Moved${it.toName ? ' to ' + it.toName : ''}` : CHK_WORD[st]);
function renderChecks() {
  status();
  if (!CHK) {
    $v.innerHTML = '<p class="note">Loading…</p>';
    chkLoad().then(() => cur === 'inbox/todo/photo-checks' && render());
    return;
  }
  if (CHK.problems) {
    $v.innerHTML = `<p class="warn">data/photo-checks.json left out, shape problems: ${CHK.problems.slice(0, 3).map(esc).join('; ')}</p>`;
    return;
  }
  if (!CHK.sets.length) {
    $v.innerHTML = '<p class="note">Nothing to check.</p>';
    return;
  }
  const word = {exclude: 'Exclude', keep: 'Keep'},
    seg = (it, c, st) =>
      st
        ? `<span class="adm-src ${st === 'removed' ? 'rej' : 'view'}">${esc(chkWord(it, st))}</span>`
        : `<span class="adm-qseg adm-chkseg" role="group" aria-label="Choice">${checkChoices(it)
            .map(
              v =>
                `<button type="button" data-chkc="${v}" aria-pressed="${v === c}">${v === 'move' ? '→ <i>' + esc(it.toName) + '</i>' : word[v]}</button>`
            )
            .join('')}</span>`,
    row = (it, sel) => {
      const st = checkState(it, chkPart(it)),
        c = sel[it.f] || checkDefault(it),
        S = chkSubj(it);
      return `<div class="adm-chkrow${st ? ' done' : ''}" data-f="${esc(it.f)}">
        <button type="button" class="adm-ph" data-chkz aria-label="Enlarge the photo"><img src="${esc(it.img)}" alt="" loading="lazy"></button>
        <div class="adm-chkt"><span class="adm-chkn">${S ? `<span class="adm-rvsj" title="${esc(S.name)}">${subjSvg(S)}</span>` : ''}<b><i>${esc(it.sp)}</i></b>${it.common ? ' ' + esc(it.common) : ''}${it.o ? ` <a href="${esc(it.o)}" target="_blank" rel="noopener">iNaturalist ↗</a>` : ''}</span>
          <span class="adm-chkw">${esc(it.now)}</span></div>
        ${seg(it, c, st)}</div>`;
    };
  $v.innerHTML = chkSets()
    .map(S => {
      const sel = CHK_SEL[S.id] || {},
        plan = checkPlan(S, sel, chkPart),
        n = S.groups.reduce((x, G) => x + G.items.length, 0);
      return `<section class="adm-chk" data-chkset="${esc(S.id)}">
        <div class="adm-filter adm-sticky adm-chkbar"><b>${esc(S.name)}</b><small>${n} photos${S.issue ? ' · ' + esc(S.issue) : ''}</small><button type="button" class="adm-fok" data-chkall${plan.length ? '' : ' disabled'}>Apply ${plan.length}</button></div>
        ${S.groups
          .map(
            G =>
              `<section class="adm-row"><h3>${esc(G.title)} <small>${G.items.length} photo${G.items.length === 1 ? '' : 's'}</small></h3><div class="adm-chkrows">${G.items.map(it => row(it, sel)).join('')}</div></section>`
          )
          .join('')}
      </section>`;
    })
    .join('');
  chkSets().forEach(S => {
    const el = $v.querySelector(`[data-chkset="${S.id}"]`),
      items = S.groups.flatMap(G => G.items),
      sel = (CHK_SEL[S.id] = CHK_SEL[S.id] || {});
    el.querySelectorAll('.adm-chkrow').forEach(r => {
      const it = items.find(x => x.f === r.dataset.f);
      r.querySelectorAll('[data-chkc]').forEach(
        b =>
          (b.onclick = () => {
            sel[it.f] = b.dataset.chkc;
            const y = window.scrollY;
            render();
            window.scrollTo(0, y);
          })
      );
      r.querySelector('[data-chkz]').onclick = () =>
        zoomSet(
          [{f: it.f, r: 1, src: it.big || it.img}],
          0,
          () => `<i>${esc(it.sp)}</i>${it.common ? ' · ' + esc(it.common) : ''} · ${esc(it.now)}`
        );
    });
    el.querySelector('[data-chkall]').onclick = () => {
      const plan = checkPlan(S, sel, chkPart);
      if (!plan.length) return;
      if (!confirm(`Apply ${plan.length} change${plan.length === 1 ? '' : 's'} to your draft? Undo steps back.`)) return;
      const y = window.scrollY;
      chkApply(plan);
      render();
      window.scrollTo(0, y);
      toastUndo(`${plan.length} change${plan.length === 1 ? '' : 's'} applied.`);
    };
  });
}
Object.assign(HELP, {
  checks: `<p>Game photos an agent proposes to look at, each with what changed and its proposal (<code>data/photo-checks.json</code>). Tap a photo to enlarge it, the link opens its iNaturalist observation. Each row opens on its proposal: <b>Exclude</b> takes the photo out of every game for good (as Remove), <b>→ species</b> sends it to the species iNaturalist now gives where we teach it, as its candidate (as Not this), <b>Keep</b> leaves it. A photo with no proposal opens on Keep. <b>Apply</b> puts every row not on Keep into your draft, in one Undo step; Publish sends it. A row is done once its photo is excluded or moved; a Keep is not remembered. The number on the view is the proposals not done yet.</p>`
});
// The count on the view needs the file: read once the page is up.
addEventListener('load', () =>
  chkLoad().then(() => {
    try {
      if (DRAFT) status();
    } catch (e) {
      // the admin is not drawn yet: its first status() shows the count
    }
  })
);
