/* ---------- Reviews: Inbox › To do › Reviews, and one page per review set (docs/spec/reviews.md) ---------- */
// A human checks a chosen sample of what the AIs and the automatic rules decided alone (REE-357; REE-252 R1-R7). Agents
// write the sets (data/reviews/<id>.json, listed in data/reviews/index.json; reviews.js checks their shape and leaves a
// set with a problem out); the admin answers them here, one item per screen, made for the phone: the photo, the decision
// it checks with Agree | Disagree, the lines behind it (the criteria marked ✓ or ✗, or the judge's values), each with
// Agree | Disagree and a word, and the bar: Agree with all, Skip, ‹ ›. Every click is one Undo step in his draft and his
// Publish sends it (curation.json "review"; rule A1: never written by a script). A disagree on the decision corrects
// that decision in the same step (R5): his grade becomes the photo's ease, an "In play" he disagrees with is set aside,
// an "Out" put in play, through the same pure writes as the admin's own pages (autosort.js), in the item's subject's
// part of the curation. What a correction writes is per data shape (RV_FIX, as REVIEW_BUILD), so one engine serves every
// subject (rule S1). The count of open sets shows on this view only, never in the Inbox's (R4). No draw of new rounds
// here: agents commit each set; the weighted draw and the agreement thresholds come later (REE-357, PRs 2 and 2b).
let RVS = null, // {ids, sets: {id: set}, bad: [set id, problems][]}: the sets read, those with a shape problem left out
  RV_LOAD = null;
function rvLoad() {
  if (RV_LOAD) return RV_LOAD;
  const get = u =>
    fetch(u, {cache: 'no-cache'})
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null);
  RV_LOAD = get('data/reviews/index.json?v=1').then(async I => {
    const ids = I && !reviewIndexProblems(I).length ? I.sets : [],
      subj = SUBJECTS.map(s => s.id),
      L = await Promise.all(ids.map(id => get(`data/reviews/${id}.json?v=1`))),
      sets = {},
      bad = [];
    L.forEach((J, i) => {
      const p = J ? reviewSetProblems(J, subj) : ['not found'];
      if (J && J.id !== ids[i]) p.push('its id is not its file name');
      if (p.length) bad.push([ids[i], p]);
      else sets[ids[i]] = J;
    });
    RVS = {ids: ids.filter(id => sets[id]), sets, bad};
    return RVS;
  });
  return RV_LOAD;
}
const rvSets = () => (RVS ? RVS.ids.map(id => RVS.sets[id]) : []),
  // The sets still open (an item not answered): the view's count (R4: on this view only).
  rvOpen = () => rvSets().filter(J => revCounts(J, DRAFT && DRAFT.review).open).length,
  rvSubj = it => SUBJECTS.find(s => s.id === it.subject),
  rvHref = (J, it) => '#' + ASUBJ.hash + RV_R + encodeURIComponent(J.id) + (it ? '?item=' + encodeURIComponent(it.id) : ''),
  rvBack = () => '#' + ASUBJ.hash + 'inbox/todo/reviews';
// What a correction writes in the item's subject's part of the curation, per data shape (treeShape: the flat corals, the
// tree subjects): fix(P, it, v) writes his value v in the maps `fields`, where it leaves wrote(it, v) (null: none). What it
// displaces is kept with the answer (reviews.js revSnap) and given back when the correction is taken off (revRestore),
// unless he changed that map since; Undo steps back exactly. The tree subjects: the ease (treePhotoSet, as Photo review ›
// Ease), in play (treeAdd for its species, as Add) or set aside (treeReject, as ✕ Reject); blocks(P, it): an add that
// cannot play, its count in force being other species one could take for its subject (core.js treeOther, rule P3), so
// the card asks his count. The corals have no kind here yet: no coral set exists, and their writer (the coral add, reject
// and exclusion of Candidates) joins with the first coral set; until then a coral item's answer is recorded and corrects
// nothing (the card says so).
const rvPass = it => ((curPart(SUG || {}, rvSubj(it)) || {})[it.f] || {}).jt || '';
const RV_FIX = {
  flat: {},
  tree: {
    ease: {
      fields: ['ease'],
      wrote: (it, v) => ({ease: v}),
      fix: (P, it, v) => treePhotoSet(P, it.f, 'ease', v)
    },
    play: {
      fields: ['add', 'seen'],
      wrote: (it, v) => (v === 'out' ? {seen: 1, add: null} : {add: it.sid, seen: null}),
      fix: (P, it, v) => (v === 'out' ? treeReject(P, it.f) : treeAdd(P, it.f, it.sid)),
      blocks: (P, it) => treeOther((P.tags || {})[it.f], rvPass(it))
    }
  }
};
// The counts a photo in play may have (core.js TREE_COUNT play), in the rubric's words.
const RV_COUNT = [
  ['1', 'One animal'],
  ['s', 'Several of it'],
  ['o', 'Other species, no confusion']
];
const rvFixer = it => {
  const S = rvSubj(it);
  return S ? RV_FIX[treeShape(S)][it.kind] || null : null;
};
// One answer to item it of set J: fn(the item's answer) → its new answer, written to the draft with the correction it
// makes or takes off (revFixOf before and after), one Undo step.
function rvWrite(J, it, fn) {
  const R = DRAFT.review || {},
    a0 = revOf(R, J.id, it.id),
    f0 = revFixOf(it, a0),
    X = rvFixer(it);
  let a1 = fn(a0);
  const f1 = revFixOf(it, a1);
  if (X && !same(f0, f1))
    partEdit(DRAFT, rvSubj(it), P => {
      // Taken off: the maps' values, then the auto-sort's log code (a value it had written is its own again).
      const N = f0 ? revLogRestore(revRestore(P, it.f, a0.x, X.wrote(it, f0.v)), it.f, (a0.x || {}).log) : P;
      const {x, ...rest} = a1;
      if (!f1) {
        a1 = rest;
        return N;
      }
      const F = X.fix(N, it, f1.v),
        b = revLogSnap(N, it.f),
        c = revLogSnap(F, it.f);
      a1 = {...rest, x: {...revSnap(N, it.f, X.fields), ...(b && c && b[0] === c[0] && b[1] !== c[1] ? {log: [...b, c[1]]} : {})}};
      return F;
    });
  const R1 = revPut(R, J.id, it.id, a1);
  if (Object.keys(R1).length) DRAFT.review = R1;
  else delete DRAFT.review;
  saveDraft();
}
// The list: one row per set (newest first, as data/reviews/index.json lists them), answered sets folded under Answered.
const RV_OPEN = {};
function renderRvList() {
  status();
  if (!RVS) {
    $v.innerHTML = '<p class="note">Loading…</p>';
    rvLoad().then(() => cur === 'inbox/todo/reviews' && render());
    return;
  }
  const R = DRAFT.review,
    row = J => {
      const c = revCounts(J, R),
        sub = [...new Set(J.items.map(it => it.subject))].map(id => SUBJECTS.find(s => s.id === id)).filter(Boolean),
        dis = Object.entries(c.lines)
          .filter(([, x]) => x.disagree)
          .sort((a, b) => b[1].disagree - a[1].disagree)
          .slice(0, 3)
          .map(([k, x]) => `${k === REV_DECISION ? 'decision' : k} ${x.disagree}`);
      return `<a class="adm-pt adm-rvrow" href="${esc(rvHref(J))}" data-rv="${esc(J.id)}"><span class="adm-pttitle">${esc(J.name)}</span><span class="adm-ptmeta">${sub
        .map(S => `<span class="adm-rvsj" title="${esc(S.name)}">${subjSvg(S)}</span>`)
        .join(
          ''
        )}<span class="adm-src">${c.done} / ${c.n}</span>${dis.length ? `<small title="Lines disagreed with most">✗ ${esc(dis.join(' · '))}</small>` : ''}<small>${esc(J.at)}${J.issue ? ' · ' + esc(J.issue) : ''}</small></span></a>`;
    },
    S = rvSets(),
    open = S.filter(J => revCounts(J, R).open),
    done = S.filter(J => !revCounts(J, R).open);
  $v.innerHTML = `<section class="adm-ptlist adm-rvlist">
    <div class="adm-qhead adm-tdhead"><h2>Open <small>${open.length}</small></h2></div>${open.length ? `<div class="adm-pts">${open.map(row).join('')}</div>` : '<p class="note">Nothing to review.</p>'}
    ${done.length ? `<details class="adm-rulekept adm-ptfold" data-rvfold${RV_OPEN.done ? ' open' : ''}><summary>Answered <small>${done.length}</small></summary><div class="adm-pts">${done.map(row).join('')}</div></details>` : ''}
    ${RVS.bad.length ? `<p class="warn">Left out, shape problems: ${RVS.bad.map(([id, p]) => `<code>${esc(id)}</code> (${esc(p.slice(0, 2).join('; '))})`).join(', ')}</p>` : ''}
  </section>`;
  const d = $v.querySelector('[data-rvfold]');
  if (d) d.ontoggle = () => (RV_OPEN.done = d.open);
}
// The words a decision says: "Ease 4" (and the marks' grade when it differs), "In play", "Out: why", a doubt marked.
const rvShown = (it, v = it.shown) =>
  it.kind === 'ease' ? `Ease ${v}` : (v === 'in' ? 'In play' : 'Out') + (v === it.shown && v === 'out' && it.why ? ': ' + it.why : '');
// One segmented Agree | Disagree for line k (a: the item's answer).
const rvSeg = (a, k, name) => {
  const v = ((a.l || {})[k] || [])[0];
  return `<span class="adm-qseg adm-rvseg" role="group" aria-label="${esc(name)}"><button type="button" data-rvl="${esc(k)}" data-ok="1" aria-pressed="${v === 1}">Agree</button><button type="button" data-rvl="${esc(k)}" data-ok="0" aria-pressed="${v === 0}">Disagree</button></span>`;
};
const rvWordIn = (a, k, label) =>
  `<input type="text" class="adm-rvw" data-rvw="${esc(k)}" value="${esc((a.w || {})[k] || '')}" placeholder="${esc(label)}" aria-label="${esc(label)}" autocomplete="off">`;
function renderRvSet(id) {
  status();
  if (!RVS) {
    $v.innerHTML = '<p class="note">Loading…</p>';
    rvLoad().then(() => cur.startsWith(RV_R) && render());
    return;
  }
  const J = RVS.sets[id];
  if (!J) {
    $v.innerHTML = `<p class="note">No review set ${esc(id)}. <a href="${esc(rvBack())}">Reviews</a></p>`;
    return;
  }
  const R = DRAFT.review,
    L = J.items,
    want = hashQuery().get('item'),
    it = L.find(x => x.id === want) || L.find(x => x.id === revNext(J, R, null)) || L[0],
    i = L.indexOf(it),
    a = revOf(R, J.id, it.id),
    S = rvSubj(it),
    K = REV_KINDS[it.kind],
    c = revCounts(J, R),
    crit = Object.fromEntries(J.criteria.map(x => [x.k, x])),
    d = (a.l || {})[REV_DECISION],
    jdg = J.judges[it.judge] || {},
    X = rvFixer(it),
    sym = {ok: '✓', no: '✗', '?': '?'},
    // An add the photo's count keeps out of play (X.blocks): his count is asked, and "→ In play" waits for it.
    P = S ? curPart(DRAFT, S) : {},
    held = !!(X && X.blocks && a.g === 'in' && d && d[0] === 0 && X.blocks(P, it)),
    // His value of the decision once he disagreed: the grade segment for a kind that asks it (ease), else the value the
    // decision turns to (play).
    his =
      d && d[0] === 0
        ? K.other
          ? held
            ? `<p class="adm-rvfix">→ ${esc(rvShown(it, a.g))} once its count allows: it says another species one could take for it</p><span class="adm-qseg adm-rvgrade" role="group" aria-label="Count">${RV_COUNT.map(
                ([v, w]) => `<button type="button" data-rvc="${v}" aria-pressed="false">${esc(w)}</button>`
              ).join('')}</span>`
            : `<p class="adm-rvfix">→ ${esc(rvShown(it, a.g))}${X ? '' : ' <small>(recorded; nothing corrected for this subject yet)</small>'}</p>`
          : `<span class="adm-qseg adm-rvgrade" role="group" aria-label="Your ${esc(K.name.toLowerCase())}">${K.vals
              .map(v => `<button type="button" data-rvg="${esc(v)}" aria-pressed="${a.g === v}">${esc(v)}</button>`)
              .join('')}</span>${X ? '' : ' <small>(recorded; nothing corrected for this subject yet)</small>'}`
        : '',
    line = l => {
      const v = ((a.l || {})[l.k] || [])[0],
        mark = sym[l.m] ? `<b class="adm-rvm m-${l.m === '?' ? 'q' : l.m}">${sym[l.m]}</b>` : '';
      return `<div class="adm-rvline${v === 0 ? ' off' : ''}" data-k="${esc(l.k)}"><div class="adm-rvlt">${mark}<span><b>${esc((crit[l.k] || {}).name || l.k)}</b> ${esc(sym[l.m] ? l.t || '' : l.m)}${l.by && l.by !== 'tag' ? ` <small class="adm-rvby">${esc(l.by)}</small>` : ''}</span></div>${rvSeg(a, l.k, (crit[l.k] || {}).name || l.k)}${v === 0 ? rvWordIn(a, l.k, 'Why (a word)') : ''}</div>`;
    };
  // The item opened with no ?item= (the first one waiting) stays on screen while it is answered: its address names it.
  if (want !== it.id) history.replaceState(null, '', rvHref(J, it));
  $v.innerHTML = `<article class="adm-rv" data-rvset="${esc(J.id)}" data-item="${esc(it.id)}">
    <div class="adm-ptbar adm-rvbar"><a class="adm-link" href="${esc(rvBack())}">‹ Reviews</a><b>${esc(J.name)}</b><span class="adm-src">${i + 1} / ${L.length}</span><small>${c.done} answered</small></div>
    <div class="adm-rvbody">
      <figure class="adm-rvph"><button type="button" class="adm-ph" data-rvz aria-label="Enlarge the photo"><img src="${esc(it.img)}" alt="" loading="lazy"></button>
        <figcaption>${S ? `<span class="adm-rvsj" title="${esc(S.name)}">${subjSvg(S)}</span>` : ''}${it.unit ? `<b>${esc(it.unit)}</b> · ` : ''}<i>${esc(it.sp || '')}</i>${it.common ? ` · ${esc(it.common)}` : ''}${it.o ? ` · <a href="${esc(it.o)}" target="_blank" rel="noopener">source ↗</a>` : ''}</figcaption></figure>
      <div class="adm-rvlines">
        <div class="adm-rvline adm-rvdec${d && d[0] === 0 ? ' off' : ''}" data-k="${REV_DECISION}"><div class="adm-rvlt"><span><b>${esc(rvShown(it))}</b>${it.doubt ? ' <small class="adm-src">doubt</small>' : ''}${it.marks != null && it.marks !== it.shown ? ` <small>marks give ${esc(it.marks)}</small>` : ''}</span></div>${rvSeg(a, REV_DECISION, K.name)}${his}</div>
        ${it.lines.map(line).join('')}
        ${it.note ? `<p class="adm-rvnote">${esc(it.note)}</p>` : ''}
        <label class="adm-rvnotes"><span>Note</span>${rvWordIn(a, '', 'A word on this photo')}</label>
        <details class="adm-rulekept adm-ptctx"><summary>Context</summary><p>${esc(J.issue || '')}${J.src ? ` · <code>${esc(J.src)}</code>` : ''} · decision <code>${esc(it.decision)}</code></p><p>Picked: ${it.lane === 'hunt' ? 'a chosen case (hunt), counts in no rate' : `drawn with weight ${esc(it.w)} (measure)`}. Judge: ${esc(jdg.by || '')}${jdg.at ? ', ' + esc(jdg.at) : ''}${jdg.model ? ', ' + esc(jdg.model) : ''}${jdg.effort ? ' ' + esc(jdg.effort) : ''}${jdg.rubric ? ` (<code>${esc(jdg.rubric)}</code>)` : ''}${jdg.note ? '; ' + esc(jdg.note) : ''}.</p></details>
      </div>
    </div>
    <div class="adm-rvnav"><button type="button" class="adm-fchip plain" data-rvgo="-1" aria-label="Previous">‹</button><button type="button" class="adm-fchip adm-rvall" data-rvall>Agree with all</button><button type="button" class="adm-fchip plain" data-rvskip>Skip</button><button type="button" class="adm-fchip plain" data-rvgo="1" aria-label="Next">›</button></div>
  </article>`;
  const t = () => revStamp(),
    // Another item, or this one drawn again when the address stays (the last item waiting answered: no hashchange).
    go = x => {
      const h = rvHref(J, x);
      if (location.hash === h) render();
      else location.hash = h;
    },
    next = () => {
      const n = revNext(J, DRAFT.review, it.id);
      go(L.find(x => x.id === n) || it);
    };
  $v.querySelectorAll('[data-rvl]').forEach(
    b =>
      (b.onclick = () => {
        const k = b.dataset.rvl,
          ok = b.dataset.ok === '1';
        rvWrite(J, it, A => revLine(A, it, k, ok, t()));
        render();
      })
  );
  $v.querySelectorAll('[data-rvg]').forEach(
    b =>
      (b.onclick = () => {
        const v = K.vals.find(x => String(x) === b.dataset.rvg);
        rvWrite(J, it, A => revGrade(A, it, v, t()));
        render();
      })
  );
  // His count on a held add: his tag (count, rubric position 6) in his curation, as the Tree's tag rows write it.
  $v.querySelectorAll('[data-rvc]').forEach(
    b =>
      (b.onclick = () => {
        partEdit(DRAFT, S, Q => treePhotoSet(Q, it.f, 'tags', treeTag((Q.tags || {})[it.f] || rvPass(it), 6, b.dataset.rvc)));
        saveDraft();
        render();
      })
  );
  // Words: read as typed, written to the draft (one Undo step) when the field is left, on Enter, and before any redraw
  // or page exit (ptFlush, the hook a point's page uses too), so nothing typed is lost.
  let pend = null;
  const write = () => {
    if (!pend) return;
    const [k, s] = pend;
    pend = null;
    if (((revOf(DRAFT.review, J.id, it.id).w || {})[k] || '') === s.trim()) return;
    rvWrite(J, it, A => revWord(A, k, s));
    status();
  };
  ptFlush = write;
  $v.querySelectorAll('[data-rvw]').forEach(x => {
    x.oninput = () => (pend = [x.dataset.rvw, x.value]);
    x.onchange = () => {
      pend = [x.dataset.rvw, x.value];
      write();
    };
    x.onkeydown = e => e.key === 'Enter' && x.blur();
  });
  $v.querySelector('[data-rvall]').onclick = () => {
    rvWrite(J, it, A => revAll(A, it, t()));
    toast('Agreed with every line left blank. Undo (Ctrl+Z) steps back.');
    next();
  };
  $v.querySelector('[data-rvskip]').onclick = next;
  $v.querySelectorAll('[data-rvgo]').forEach(b => (b.onclick = () => go(L[(i + Number(b.dataset.rvgo) + L.length) % L.length])));
  $v.querySelector('[data-rvz]').onclick = () =>
    zoomSet([{f: it.f, r: 1, src: it.big || it.img}], 0, () => `<i>${esc(it.sp || '')}</i>${it.common ? ' · ' + esc(it.common) : ''}`);
}
// Keys on a set's page: A agrees with all, ← → the previous and next item.
addEventListener('keydown', e => {
  if (
    !cur ||
    !cur.startsWith(RV_R) ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    e.target.closest('input,textarea,select') ||
    !$('lightbox').hidden
  )
    return;
  const b =
    e.key === 'a' || e.key === 'A'
      ? $v.querySelector('[data-rvall]')
      : e.key === 'ArrowLeft'
        ? $v.querySelector('[data-rvgo="-1"]')
        : e.key === 'ArrowRight'
          ? $v.querySelector('[data-rvgo="1"]')
          : null;
  if (b) {
    e.preventDefault();
    b.click();
  }
});
Object.assign(HELP, {
  reviews: `<p>Review sets: a chosen sample of what the AIs and the automatic rules decided alone, for you to check by hand, so the judging learns what you would decide and a drift shows early. Agents write each set (<code>data/reviews/</code>); you answer it here. <b>Open</b> first, with the items answered out of the set's; <b>Answered</b> folded at the bottom, with the lines you disagreed with most. The number on the view is the sets still open; it never joins the Inbox's count.</p>`
});
// A set's page: the help names its criteria (the set's own words).
Object.defineProperty(HELP, 'rvset', {
  enumerable: true,
  get: () => {
    const J = RVS && RVS.sets[cur.slice(RV_R.length)];
    return `<p>One item per screen: the photo (tap it to enlarge), the decision it checks first, then the lines behind it, each marked ✓ or ✗ with a few words, or the judge's value. <b>Agree</b> or <b>Disagree</b> on any line; a Disagree opens a field for a word. <b>Agree with all</b> agrees with every line you left blank and opens the next item (key A); <b>Skip</b> leaves it open; ‹ › (← →) step through the set.</p><p><b>A Disagree on the decision corrects it</b> in your draft, in the same step: on an ease, pick your grade and it becomes the photo's ease; on <b>In play</b> the photo is set aside (as ✕ Reject), on <b>Out</b> it is put in play (as Add). Agree again and the correction goes; Undo (Ctrl+Z) steps back. The lines you disagree with feed the judging's calibration (the rubric, the prompts), not the curation. Your answers, words and corrections are part of your curation, sent with <b>Publish</b> (curation.json <code>review</code>, public: no names of people in the words).</p><p><b>Context</b>: why the item was picked (a chosen hard case, or a draw with a known weight), and the judge configuration that took the decision. You see the judge's view as you answer, so your agreement is a ceiling of a blind one.</p>${
      J
        ? `<p><b>${esc(J.name)}: the lines.</b></p><dl>${J.criteria.map(c => `<dt>${esc(c.name)}</dt><dd>${esc(c.help)}</dd>`).join('')}</dl>`
        : ''
    }`;
  }
});
// The count on the view needs the sets: read once the page is up.
addEventListener('load', () =>
  rvLoad().then(() => {
    try {
      if (DRAFT) status();
    } catch (e) {
      // the admin is not drawn yet: its first status() shows the count
    }
  })
);
