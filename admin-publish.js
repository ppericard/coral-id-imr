// Publish's review (REE-356; Pierre, 2026-11-29 06:41: «je lis à peine ce que valide ce bouton»): what the draft will change,
// in plain words by kind, each line with the photo and the unit it concerns, the riskiest first (a photo leaving play), before
// the one confirmation. Counts of the kinds not listed here follow under "Also" (admin.js pubSummary(true)); the full count text
// stays pubSummary()'s. A proposal for Pierre's go on its layout (REE-356): whether each line may be left out is not decided and
// is not built. Reads the draft and the published file (DRAFT, SAVED) and writes nothing (rule A1: Publish alone sends them).
// Browser only: admin.js state and helpers (PHOTOS, TREES, TLOAD, unitRegOf, curPart, repCtx, REPS...). Report text, names and
// photo texts are never shown here: only a status, a unit, a photo and its id, every dynamic text escaped.
const PUB_SHOW = 8; // rows of a kind shown at once; the rest behind "and N more"
const pubKeys = (a, b) => [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])];
const pubDiff = (a, b) => pubKeys(a, b).filter(k => !same((a || {})[k], (b || {})[k]));
// A view's name in words (admin.js VIEWS: Colony, Close-up, Corallites).
const pubView = v => (VIEWS.find(x => x[0] === v) || [, v])[1];
// A photo's thumbnail and the unit that shows it, from what is read: the corals' photos (PHOTOS), else a tree subject's
// candidates (fishLoad: its species) or registry (its photos in play: its family). S: the subject whose part holds the choice, null for the corals;
// without S, any subject's (a report's photo). {} when nothing is read: the id alone then names it.
function pubFind(S, f) {
  const c = S ? null : PHOTOS[f];
  if (c) return {src: img(c, 1), unit: c.genus};
  const T = S ? [S] : TREES;
  for (const s of T) {
    const R = unitRegOf(s),
      C = (TLOAD[s.id] || {}).C,
      p = (C && C.byF[f] && {p: C.byF[f], unit: C.byF[f].sid}) || (R && R.ph[f] && {p: R.ph[f], unit: R.ph[f].entry});
    if (p) return {src: img(p.p, 1), unit: p.unit, S: s};
  }
  return {};
}
// A unit's name, as HTML: a coral genus in italics, a tree subject's unit by its record's name (a species or genus of its
// candidates' data, else its registry's, else the id after its level's prefix: reports.js unitNameOf).
function pubUnit(S, id) {
  if (!id) return '';
  if (!S) return uname(id);
  const C = (TLOAD[S.id] || {}).C,
    r = C && (C.species[id] || C.genera[id]);
  return esc(r && r.name ? r.name : unitNameOf(unitRegOf(S), id));
}
// The tree subjects with something in their part of the draft (curation.json fish, seaslug): the ones whose names and photos
// Publish's review reads first (pubAsk).
const pubTreesOn = () => TREES.filter(S => !same(curPart(DRAFT, S), curPart(SAVED, S)));
// The review's groups, in the order they are read (what takes a photo out of play first): [{k, title, out (a photo leaves play), rows}], a row
// {id: the photo's id (or the report's), src, tag: the subject's word, unit: HTML, what: HTML}. Empty groups are left out.
function pubChanges() {
  const G = {ex: [], not: [], mv: [], back: [], cv: [], rp: []};
  const part = (S, D, V) => {
    const row = (f, what, unit) => {
      const h = pubFind(S, f);
      return {id: f, src: h.src || '', tag: S ? S.card : '', unit: pubUnit(S, unit || h.unit), what};
    };
    // Excluded for good (the one Remove), or put back
    pubDiff(D.exclude, V.exclude).forEach(f => {
      const a = (D.exclude || {})[f];
      if (a) G.ex.push(row(f, typeof a === 'string' && a !== 'excluded' ? `Excluded: ${esc(a)}` : 'Excluded'));
      else G.back.push(row(f, 'Exclusion lifted'));
    });
    // A tree subject's Not this species: sent to another species, or to none
    if (S)
      pubDiff(D.out, V.out).forEach(f => {
        const a = (D.out || {})[f],
          h = pubFind(S, f);
        G.not.push(
          row(f, !a ? 'Mark taken off' : a === h.unit ? 'Back to its species' : a === 'x' ? 'No game species' : `Sent to ${pubUnit(S, a)}`)
        );
      });
    // Covers, then (the corals) the photos moved: Not this genus, or to another view
    pubDiff(D.genera, V.genera).forEach(n => {
      const a = (D.genera || {})[n] || {},
        b = (V.genera || {})[n] || {};
      if (!same(a.cover, b.cover))
        G.cv.push(row(a.cover || b.cover, !a.cover ? 'Cover taken off' : b.cover ? 'New cover' : 'Cover set', n));
      if (S) return;
      pubDiff(a.out, b.out).forEach(f => {
        const to = (a.out || {})[f];
        G.mv.push(row(f, !to ? 'Back in its genus' : to === 'cmp' ? 'Moved to look-alike comparison' : `Sent to ${uname(to)}`, n));
      });
      pubDiff(a.move, b.move).forEach(f => {
        const to = (a.move || {})[f];
        G.mv.push(row(f, to ? `Moved to ${esc(pubView(to))}` : 'Back to its own view', n));
      });
    });
  };
  part(null, DRAFT, SAVED);
  TREES.forEach(S => part(S, curPart(DRAFT, S), curPart(SAVED, S)));
  // The reports whose status the draft changed (To do › Reports): its status, its unit and its first photo; never its text
  const by = new Map(((REPS && REPS.rows) || []).map(r => [String(r[0]), r]));
  [...new Set([DRAFT, SAVED].flatMap(c => [...Object.keys(c.reps || {}), ...Object.keys(seenOf(c, 'rep')).map(k => k.slice(4))]))]
    .filter(id => repStatus(DRAFT, id) !== repStatus(SAVED, id))
    .forEach(id => {
      const r = by.get(id),
        x = r && repCtx(r, repPhotoSubj),
        S = x && SUBJECTS.find(s => s.id === x.subj),
        h = (x && x.photos[0] && pubFind(null, x.photos[0])) || {},
        s = repStatus(DRAFT, id);
      G.rp.push({
        id: `Report ${id}`,
        src: h.src || '',
        tag: '',
        unit: x && x.unit ? repUnit(x.unit, true, S).replace(/<\/?a\b[^>]*>/g, '') : '',
        what: s === 'open' ? 'Reopened' : `Marked ${esc(REP_STATUS.find(k => k[0] === s)[1])}`
      });
    });
  return [
    ['ex', 'Photos excluded', true],
    ['not', 'Photos marked not this species', true],
    ['mv', 'Photos moved'],
    ['back', 'Exclusions lifted'],
    ['cv', 'Covers changed'],
    ['rp', 'Reports marked']
  ]
    .map(([k, title, out]) => ({k, title, out: !!out, rows: G[k]}))
    .filter(g => g.rows.length);
}
const pubRow = r =>
  `<li class="adm-pub-row">${r.src ? `<img src="${esc(r.src)}" alt="" loading="lazy">` : '<span class="adm-pub-none" aria-hidden="true"></span>'}<div><b>${r.unit || '<i>unit not read</i>'}${r.tag ? ` <small>${esc(r.tag)}</small>` : ''}</b><span>${r.what}</span><code>${esc(r.id)}</code></div></li>`;
const pubGroup = g =>
  `<section class="adm-pub-g${g.out ? ' out' : ''}" data-pub="${g.k}"><h3>${esc(g.title)} <small>${g.rows.length}</small></h3><ul>${g.rows.slice(0, PUB_SHOW).map(pubRow).join('')}</ul>${
    g.rows.length > PUB_SHOW
      ? `<details><summary>and ${g.rows.length - PUB_SHOW} more</summary><ul>${g.rows.slice(PUB_SHOW).map(pubRow).join('')}</ul></details>`
      : ''
  }</section>`;
// The review, in the page (no browser dialog: a phone's cannot show a photo): resolves true on Publish, false on Cancel, Escape
// or a tap outside. note: a line that must be read before (admin.js ST_PUBLISH, a change of structure). The names and photos of a
// tree subject's units are read first when its part has changes (unitAdmin, fishLoad: the files the Reports page reads).
let PUB_OPEN = false; // the review is being built or shown: a second click on Publish opens no second one
async function pubAsk(note) {
  if (PUB_OPEN) return false;
  PUB_OPEN = true;
  let snap;
  // the sheet's list, from the draft as it is now. Never blind (REE-415): every part the draft changes has a line
  // (pubSummary's last ones for a part no kind counts); a draft whose only change is the auto-sort's timings says so in one
  // plain line (admin-publish-pure.js PUB_TIMES); nothing at all says so, with no Publish (PUB_NONE: save() asks only
  // when pubParts finds a change).
  const list = () => {
    snap = JSON.stringify(DRAFT);
    const G = pubChanges(),
      rest = pubSummary(true),
      times = pubTimesOnly(G, rest);
    return `${note ? `<p class="adm-pub-note">${esc(note)}</p>` : ''}${
      times ? `<p class="adm-pub-note plain" data-pub="times">${esc(PUB_TIMES)}</p>` : ''
    }${G.map(pubGroup).join('')}${rest ? `<section class="adm-pub-g" data-pub="also"><h3>Also</h3><pre>${esc(rest)}</pre></section>` : ''}${
      G.length || rest ? '' : `<p class="adm-pub-note plain" data-pub="none">${esc(PUB_NONE)}</p>`
    }`;
  };
  let body;
  try {
    await Promise.all(pubTreesOn().flatMap(S => [unitAdmin(S), fishLoad(false, S)])).catch(() => {});
    body = list();
  } catch (e) {
    PUB_OPEN = false;
    throw e;
  }
  const back = document.activeElement,
    o = document.createElement('div');
  o.className = 'adm-pub';
  o.innerHTML = `<div class="adm-pub-sheet" role="dialog" aria-modal="true" aria-labelledby="adm-pub-h" tabindex="-1">
    <h2 id="adm-pub-h">Publish to the public site</h2>
    <div class="adm-pub-body">${body}</div>
    <div class="adm-pub-foot"><button type="button" class="next sec" data-pub-cancel>Cancel</button><button type="button" class="next" data-pub-go>Publish</button></div>
  </div>`;
  return new Promise(done => {
    const others = [...document.body.children].filter(x => !x.inert);
    const end = ok => {
      document.removeEventListener('keydown', key, true);
      others.forEach(x => (x.inert = false));
      o.remove();
      PUB_OPEN = false;
      if (back && back.focus && document.contains(back)) back.focus();
      done(ok);
    };
    // Escape cancels; no other key reaches the page under the sheet (Undo and Redo, the Candidates' keys): the draft the
    // list shows is the draft Publish sends
    const key = e => {
      e.stopPropagation();
      if (e.key === 'Escape') (e.preventDefault(), end(false));
    };
    others.forEach(x => (x.inert = true));
    document.body.append(o);
    document.addEventListener('keydown', key, true);
    // A click outside the sheet cancels; no value returned, as a false would cancel the "and N more" toggle inside it.
    o.onclick = e => {
      if (e.target === o) end(false);
    };
    o.querySelector('[data-pub-cancel]').onclick = () => end(false);
    // A draft that changed since the list was drawn (a background run, another tab) is listed again, not sent unseen
    // Nothing to send: no Publish, only Cancel
    const go = o.querySelector('[data-pub-go]'),
      none = () => (go.hidden = !!o.querySelector('[data-pub="none"]'));
    go.onclick = () => {
      if (JSON.stringify(DRAFT) === snap) return end(true);
      const b = o.querySelector('.adm-pub-body');
      b.innerHTML = list();
      b.scrollTop = 0;
      none();
    };
    none();
    o.querySelector('.adm-pub-sheet').focus();
  });
}
