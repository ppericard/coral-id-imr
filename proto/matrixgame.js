// Matrix: four photos and five names; the player taps a photo, then its name (or the name, then the photo) to link them. Each
// link shows in its own colour and shape, and nothing is judged until the fourth link is made, so the difficulty does not fall
// as the player answers (docs/decisions/2026-11-19-matrix-lab.md, amended). Until then a link can be undone or changed; at the
// fourth the round is judged: which links are right and wrong, then the correct ones. Untimed, no move count, nothing scored,
// logged or saved (the Tools, rule U13: it graduates only with Pierre's OK; ROADMAP "Matrix": its scoring and its `mx` format
// come with it). It runs on the subject on screen (rule S1) as Same or different? and Odd one out do (proto/samediff.js,
// proto/oddone.js): the units are those the player has unlocked (model.js unlocked, rule L4), declared look-alikes first
// (app.js UNITS pairs, never the data's: model.js dataLooks), the photos the draw's own (lab.js labShots: model.js photoSet,
// as the duels'), the feedback the quiz's (quiz.js fbLine). The screen is Find the X's: four square tiles (app.css .fxt,
// quiz.js fitStage), the names beside them as the quiz's answers (.ans).
// Pure code (tests/matrixgame.test.js runs it in Node on stubs): mxPlan, mxPhotos and mxLinks; the page is below.

// What to ask. units: the unlocked units; pairs: the declared look-alike pairs [a, b]; apart(a, b): the two units carry two
// labels (two names one label gives would leave a photo with two right answers); more: other units of the game, never
// photographed, that may stand as the fifth name when too few unlocked ones are left (as the quiz's wrong choices, which
// name a unit not yet met only to make up their number: model.js distractors). The four photographed units start from a
// declared pair when one is unlocked, then each next one is a declared look-alike of one already shown when one is left, else
// any unlocked unit; the fifth name is an unlocked unit that looks like a shown one when one is left (a real trap), else any
// unlocked one, else (four units unlocked) a unit of the game never met, a look-alike of a shown one first.
// Null with fewer than four unlocked units, or when four of them do not carry four labels. {units, extra, names}: units the
// four photographed, in the order of the tiles; extra the fifth name; names the five, in the order the buttons show.
function mxPlan(units, pairs, apart, more = [], rnd = Math.random) {
  const pick = L => L[Math.floor(rnd() * L.length)],
    shuffled = L => {
      const a = [...L];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    met = [...new Set(units)],
    look = (a, b) => pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a)),
    // the units of L that carry another label than every unit of `taken`
    free = (L, taken) => L.filter(o => !taken.includes(o) && taken.every(t => apart(o, t) && apart(t, o)));
  if (met.length < 4) return null;
  const P = [];
  met.forEach(a => met.forEach(b => a < b && look(a, b) && apart(a, b) && apart(b, a) && P.push([a, b])));
  const shown = P.length ? shuffled(pick(P)) : [];
  if (!shown.length) {
    const s = free(met, []);
    if (!s.length) return null;
    shown.push(pick(s));
  }
  while (shown.length < 4) {
    const L = free(met, shown),
      near = L.filter(o => shown.some(t => look(o, t)));
    if (!L.length) return null;
    shown.push(pick(near.length ? near : L));
  }
  const rest = free([...new Set([...met, ...more])], shown),
    near = rest.filter(o => shown.some(t => look(o, t))),
    // the unlocked ones before the others, a look-alike of a shown unit before any other
    mine = rest.filter(o => met.includes(o)),
    from = [near.filter(o => met.includes(o)), mine, near, rest].find(L => L.length);
  if (!from) return null;
  const extra = pick(from);
  return {units: shuffled(shown), extra, names: shuffled([...shown, extra])};
}
// The four photos of a plan, in the order of its units: photo(n, want) gives a photo of unit n or null (lab.js labShots). One
// photo of each unit, so four different observations (rule P4: a multi-photo format shows different observations), all in the
// same view and framed alike (the first photo decides: a close-up or a square cut beside three colonies would tell the units
// apart by their framing). Null when a unit has no photo to match, so the caller draws another plan.
function mxPhotos(plan, photo) {
  const p = photo(plan.units[0], null);
  if (!p) return null;
  const want = {view: p.sdv, tile: !!p.xc},
    out = [p];
  for (const n of plan.units.slice(1)) {
    const q = photo(n, {...want, not: out.map(labObs)});
    if (!q) return null;
    out.push(q);
  }
  return out;
}
// The links of a round: tile -> name, one name to a tile and one tile to a name, each link with a place 0-3 (its colour and
// shape on the page; a link takes the lowest place free). `want` is the tile and the name taken, waiting for the other.
// take(k, n) is a tap on tile k or on name n: with the other kind waiting it makes the link (a name or tile already linked
// moves), alone it takes the item (a linked item first loses its link: that is how a link is changed or undone), a second tap
// on a taken item lets it go. pair and take return true when the fourth link has just been made, the only moment the round
// is judged: verdict(of) is null before it, and then each tile's name and whether it is the tile's unit (of[k]).
function mxLinks() {
  const link = new Map(),
    slot = new Map(),
    made = [],
    want = {t: null, n: null},
    S = {
      link,
      slot,
      made,
      want,
      tileOf(n) {
        for (const [k, v] of link) if (v === n) return k;
        return undefined;
      },
      unlink(k) {
        link.delete(k);
        slot.delete(k);
        if (made.includes(k)) made.splice(made.indexOf(k), 1);
      },
      pair(k, n) {
        const j = S.tileOf(n);
        if (j !== undefined) S.unlink(j);
        S.unlink(k);
        want.t = want.n = null;
        const used = [...slot.values()];
        slot.set(
          k,
          [0, 1, 2, 3].find(i => !used.includes(i))
        );
        link.set(k, n);
        made.push(k);
        return link.size === 4;
      },
      take(k, n) {
        if (k !== undefined) {
          if (want.n !== null) return S.pair(k, want.n);
          if (link.has(k)) {
            S.unlink(k);
            want.t = k;
          } else want.t = want.t === k ? null : k;
        } else {
          if (want.t !== null) return S.pair(want.t, n);
          const j = S.tileOf(n);
          if (j !== undefined) {
            S.unlink(j);
            want.n = n;
          } else want.n = want.n === n ? null : n;
        }
        return false;
      },
      // Takes the last link made back.
      undo() {
        if (made.length) S.unlink(made[made.length - 1]);
        want.t = want.n = null;
      },
      verdict(of) {
        return link.size < 4 ? null : of.map((u, k) => ({k, name: link.get(k), good: link.get(k) === u}));
      }
    };
  return S;
}

LAB.add({
  id: 'matrixgame',
  icon: '▦',
  title: 'Matrix',
  blurb: 'Four photos and five names: link each photo to its name. A quick untimed drill, no score.',
  // Said with the subject's own word (SUBJ.one), at the time the page is drawn.
  get lede() {
    return `Four photos, five names (one is a look-alike or an extra): tap a photo, then the name of its ${SUBJ.one}. Each link has its own colour and shape, and you can undo or change one. You only see which are right once you have made all four links. Untimed; nothing here counts toward your progress.`;
  },
  render(root) {
    // The photo source of the Lab's photo games (lab.js labShots): the draw's own choice, the last rounds' photos left out.
    const {photo, seen} = labShots(16);
    const round = () => {
      const units = unlocked(),
        pairs = UNITS[SUBJ.id].pairs(),
        more = pool();
      let planned = false;
      for (let i = 0; i < 12; i++) {
        const plan = mxPlan(units, pairs, (a, b) => !choiceNames(a, b) && !choiceNames(b, a), more);
        if (!plan) break;
        planned = true;
        const ph = mxPhotos(plan, photo);
        if (ph) return {...plan, ph};
      }
      return {planned};
    };
    const draw = () => {
      const R = round();
      if (!R.ph) {
        root.innerHTML = `<p class="note">${
          R.planned
            ? `Not enough photos of the ${esc(SUBJ.many)} you have met for a set of four yet.`
            : `This game matches four photos to their names among the ${esc(SUBJ.many)} you have met. Meet a few in the quiz first.`
        }</p><p><a class="next" href="${esc(hr('quiz'))}">Play the quiz</a></p>`;
        return;
      }
      seen(R.ph);
      // The unit of each tile; the links made (mxLinks), the tile and the name taken among them.
      const of = R.units,
        L = mxLinks();
      // The tiles are the photos' buttons: no unit is named before the round is judged (nor in a label); the tiles take the
      // quiz's own photo-failure handling (app.js: a tile that cannot load closes the answers). One framing for the four.
      // The .mxb mark is the link's shape, drawn only once the tile or the name is linked.
      const tile = (p, k) =>
        `<figure class="fxt" style="--qbg:url('${img(p, 's')}')"><button type="button" data-c="${k}" aria-label="Photo ${k + 1}"><img src="${tileSrc(p)}" data-lo="${img(p, 's')}"${p.f ? ` data-f="${esc(p.f)}"` : ''} alt="${esc(SUBJ.what)} ${k + 1}"><kbd>${k + 1}</kbd></button><span class="mxb" aria-hidden="true"></span></figure>`;
      const name = (c, i) =>
        `<button type="button" data-n="${esc(c)}"${uplain(c) ? ' class="plain"' : ''}><kbd>${'ABCDE'[i]}</kbd>${GX(c) && GX(c).sci ? `<span class="csn">${esc(unameT(c))}<small>${esc(GX(c).sci)}</small></span>` : esc(unameT(c))}<span class="mxb" aria-hidden="true"></span></button>`;
      root.innerHTML = `<div class="q bleed qfind mxq">
        <div class="qstage qfx">${R.ph.map(tile).join('')}</div>
        <aside class="qside">
          <div class="qtop"><p class="prompt">Tap a photo, then its name.</p></div>
          <div class="ans mxans" role="group" aria-label="Names">${R.names.map(name).join('')}</div>
          <div id="mxst" class="mxst" role="status"><span id="mxcount"></span><button type="button" class="linkish" id="mxundo">Undo last link</button></div>
          <div id="after"></div>
        </aside></div>`;
      const q = root.querySelector('.q'),
        stage = q.querySelector('.qstage'),
        st = q.querySelector('#mxst'),
        cnt = q.querySelector('#mxcount'),
        undo = q.querySelector('#mxundo'),
        tiles = [...stage.querySelectorAll('.fxt')],
        ims = [...stage.querySelectorAll('img')],
        btns = [...q.querySelectorAll('[data-n]')],
        inn = new Set(ims.filter(im => im.complete && im.naturalWidth)),
        sig = viewKeys(),
        // The quiz's layout (fitStage). Once the round is over, on a phone or tablet the sheet is fixed at the bottom and
        // fitStage gives the stage what is left above it, but never less than 120 px: under a tall sheet (More open on a
        // short screen) the second row of tiles would sit behind it. Then one row of four squares, as large as the room above
        // the sheet allows.
        fit = () => {
          fitStage();
          const aft = document.getElementById('after');
          if (!isStacked() || !q.classList.contains('done') || !aft || getComputedStyle(aft).position !== 'fixed') return;
          const top = stage.getBoundingClientRect().top,
            room = Math.floor(aft.getBoundingClientRect().top - top - 8),
            low = Math.max(...[...stage.children].map(f => f.getBoundingClientRect().bottom)) - top;
          if (low <= room + 2) return; // (a pixel or two of rounding is no overlap)
          const side = Math.max(40, Math.min(room, Math.floor((stage.clientWidth - 3 * 8) / 4)));
          stage.style.height = side + 'px';
          stage.style.setProperty('--fx', side + 'px');
          stage.style.gridTemplateColumns = `repeat(4, ${side}px)`;
          stage.style.gridTemplateRows = `${side}px`;
        };
      fit();
      addEventListener('resize', fit, {signal: sig});
      // As Find the X: the photos are the choices, so a link is made only once all four are in. A late load makes qAnswers
      // open every [data-c] again, so a tap once the round is judged is ignored (take).
      const gate = () => qAnswers(q, inn.size === ims.length && !q.classList.contains('qnone'));
      ims.forEach(im => im.addEventListener('load', () => (inn.add(im), gate())));
      gate();
      // What the links look like before the round is judged: a tile or a name linked carries its link's place (data-l: its
      // colour and its shape, proto/lab.css .mxq) and the tile and the name taken wait ringed. The count says
      // how many links are made; nothing says whether one is right.
      const paint = () => {
        const {link, slot, want} = L,
          set = (el, s) => (s === undefined ? delete el.dataset.l : (el.dataset.l = s));
        tiles.forEach((f, k) => {
          const s = slot.get(k),
            b = f.querySelector('[data-c]');
          set(f, s);
          f.classList.toggle('flk', s !== undefined);
          f.classList.toggle('fsel', want.t === k);
          b.setAttribute('aria-pressed', String(want.t === k));
          b.setAttribute('aria-label', s === undefined ? `Photo ${k + 1}` : `Photo ${k + 1}, linked to ${unameT(link.get(k))}`);
        });
        btns.forEach(b => {
          const j = L.tileOf(b.dataset.n);
          set(b, slot.get(j));
          b.classList.toggle('sel', want.n === b.dataset.n);
          b.setAttribute('aria-pressed', String(want.n === b.dataset.n));
        });
        cnt.textContent = link.size ? `${link.size} of 4 links · tap one to change it` : '0 of 4 links · answers at the end';
        undo.disabled = !link.size;
        fit();
      };
      // The fourth link was made: the round is judged. Each tile says whether its link is right (a tick or a cross, never
      // colour alone); a tile linked wrongly says the unit it is, and every photo opens whole, named and credited (rule P5:
      // only now). The names the links used are ticked or crossed; none can be tapped any more.
      const judge = () => {
        const V = L.verdict(of),
          right = V.filter(v => v.good).length,
          all = right === 4,
          first = V.find(v => !v.good) || V[L.made[3]];
        tiles.forEach((f, k) => {
          const {name: n, good} = V[k];
          f.classList.remove('fsel', 'flk');
          f.classList.add(good ? 'fok' : 'fko');
          f.insertAdjacentHTML(
            'beforeend',
            `<figcaption><span aria-hidden="true">${good ? '✓' : '✗'}</span> ${good ? '' : '<span class="vh">not </span>'}${uname(n)}</figcaption>${good ? '' : `<span class="mxfix">It is ${uname(of[k])}</span>`}<button type="button" class="zoom" data-fz="${k}" aria-label="Enlarge ${esc(unameT(of[k]))}">${ZOOMI}</button>${photoSrc(R.ph[k])}`
          );
          f.querySelector('[data-c]').setAttribute('aria-label', `Photo ${k + 1}: ${unameT(of[k])}, linked to ${unameT(n)}`);
        });
        btns.forEach(b => {
          const j = L.tileOf(b.dataset.n);
          b.disabled = true;
          b.classList.remove('sel');
          if (j !== undefined) b.classList.add(V[j].good ? 'ok' : 'ko', ...(all ? ['cheer'] : []));
        });
        L.want.t = L.want.n = null;
        st.hidden = true;
        qAnswers(q, false);
        // The decisive line (rule C3, quiz.js fbLine): the line telling the unit from a look-alike among the names, else its
        // first ID tip with its source, for the first link that is wrong, or for the last one made when all four are right.
        const unit = of[first.k];
        labSheet(q, {
          good: all,
          mid: !all && right > 0,
          v: all ? undefined : right ? 'Partly' : '✗ No',
          head: all ? 'all four matched' : right ? `${right} of 4 links right` : 'none of the four links is right',
          line: fbLine(unit, unit, true, R.names, null),
          more: labTips(of),
          photos: R.ph,
          rep: {g: of[0], a: '', ph: R.ph.map(p => p.f).filter(Boolean), m: 'matrixgame'},
          next: draw,
          fit
        });
      };
      // Photo then name, or name then photo: whichever comes second completes the link.
      const take = (k, n) => {
        if (q.classList.contains('done')) return;
        if (k !== undefined && inn.size !== ims.length) return;
        // The links are painted first, so the fourth link too carries its shape when the round is judged.
        const full = L.take(k, n);
        paint();
        if (full) judge();
      };
      tiles.forEach((f, k) => (f.querySelector('[data-c]').onclick = () => take(k)));
      btns.forEach(b => (b.onclick = () => take(undefined, b.dataset.n)));
      undo.onclick = () => {
        if (q.classList.contains('done')) return;
        L.undo();
        paint();
      };
      stage.addEventListener('click', e => {
        const z = e.target.closest('[data-fz]');
        if (z)
          zoom(
            R.ph.map((p, i) => ({...p, genus: of[i]})),
            Number(z.dataset.fz)
          );
      });
      paint();
      document.addEventListener(
        'keydown',
        e => {
          if (!document.body.contains(q)) return;
          if (!lb.hidden || e.target.closest('input, textarea, select') || document.getElementById('tour')) return;
          if (e.ctrlKey || e.metaKey || e.altKey) return;
          const t = q.querySelectorAll('[data-c]')[Number(e.key) - 1],
            n = btns['abcde'.indexOf(e.key.toLowerCase())];
          if (q.classList.contains('done')) return;
          if (e.key === 'Backspace') {
            e.preventDefault();
            undo.click();
          } else if (t && /^[1-4]$/.test(e.key) && !t.disabled) {
            e.preventDefault();
            take(Number(e.key) - 1);
          } else if (n && e.key.length === 1 && !n.disabled) {
            e.preventDefault();
            take(undefined, n.dataset.n);
          }
        },
        {signal: sig}
      );
    };
    draw();
  }
});
