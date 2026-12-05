// Matrix (proto/matrixgame.js, the Lab) played in a page, for the smokes of every subject (pages.smoke.js on the corals,
// fish.smoke.js, seaslug.smoke.js): one function, so the subjects are held to the same checks (rule S1). Not a node --test file
// (tests/matrixgame.test.js holds the drawing); the smokes serve the photos' host with a one-pixel picture, as for Odd one out,
// since a tile that cannot load closes the answers (the quiz's own handling, as Find the X's).
//
//   await require('./matrixgame.check.js')(page, 390, fails, 'fish', 6);
//
// Per round: four tiles and five names, nothing named before the round is judged (a tile says its number only); the four photos
// of four different unlocked units, the five names those four and one more, no two of one label; each link made shows its own
// place (colour and shape, data-l) on its photo and its name and says nothing of right or wrong, whatever it is (no tick, cross,
// caption, line, name closed or sheet before the fourth link); a link is changed (a tap on a linked photo or name frees and
// takes it) or undone (Undo) while it is not the fourth; the fourth judges the round, all right, two wrong or none right:
// each photo ticked or crossed, a wrong one saying the name it was given and the unit it is, every name used ticked or
// crossed and closed, the four photos enlargeable, the quiz's own sheet with its count; one screen (rule U2) fresh, with a
// tile taken, after one link, after three, before the fourth, at the round's end and with More open; and the player's
// progress, answer log and answer count untouched (untimed, no effect on progress), no unit opened. Pushes its failures
// into `fails`.
const TILE = '#view .mxq .fxt [data-c]',
  NAME = '#view .mxq .mxans [data-n]';

module.exports = async function matrixCheck(p, w, fails, tag = '', rounds = 6) {
  const at = `${w}px Matrix${tag ? ' ' + tag : ''}`,
    rec = () =>
      p.evaluate(() =>
        JSON.stringify([P, SYNC ? SYNC.log || null : null, store.get(LOG0, []), store.get(ANONQ, []), introMap(), answersSoFar()])
      ),
    // What sticks out of one screen: the tiles above the fixed sheet (when there is one), the sheet and Next above the tab bar.
    fit = () =>
      p.evaluate(() => {
        const tab = document.querySelector('.sections'),
          tabTop = tab && getComputedStyle(tab).position === 'fixed' ? tab.getBoundingClientRect().top : innerHeight,
          aft = document.getElementById('after'),
          sheet = aft && getComputedStyle(aft).position === 'fixed' ? aft.getBoundingClientRect().top : tabTop,
          done = !!document.querySelector('#view .mxq.done');
        return {
          scroll: document.documentElement.scrollHeight - innerHeight,
          out: [...document.querySelectorAll('#view .mxq .fxt, #view .mxq .mxans button, #view .mxst, #view #after, #view #next')]
            .filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed')
            .map(e => [e.id || e.className || e.tagName, e.getBoundingClientRect()])
            .filter(([n, r]) => r.top < -1 || r.bottom > tabTop + 1 || (/fxt/.test(n) && done && r.bottom > sheet + 1))
            .map(([n, r]) => `${n} ${Math.round(r.top)}..${Math.round(r.bottom)} of ${Math.round(Math.min(tabTop, sheet))}`)
        };
      }),
    screen = async (label, k, allow = []) => {
      const f = await fit();
      f.out = f.out.filter(x => !allow.some(a => x.startsWith(a)));
      if (f.scroll > 1 || f.out.length) fails.push(`${at}, round ${k + 1} ${label} is not one screen: ${JSON.stringify(f)}`);
    },
    open = () =>
      p.waitForSelector(`${TILE}:not([disabled])`, {timeout: 15000}).then(
        () => true,
        () => false
      );
  await p.evaluate(() => (location.hash = hr('lab-matrixgame')));
  if (!(await open())) return fails.push(`${at}: no question drawn`);
  const before = await rec(),
    unlockedBefore = await p.evaluate(() => unlocked().length);
  for (let k = 0; k < rounds; k++) {
    if (!(await open())) {
      fails.push(`${at}, round ${k + 1}: the tiles never opened`);
      break;
    }
    const pre = await p.evaluate(
      ([T, N]) => {
        // the unit whose photos hold the file: its game photos, or the player's reserved ones the draw took back (model.js takeBack)
        const unitOf = f =>
            pool().find(n => ['wide', 'medium', 'macro'].some(v => [...gamePics(n, v), ...heldOf(GX(n), v)].some(x => x.f === f))) || null,
          tiles = [...document.querySelectorAll('#view .mxq .fxt')],
          names = [...document.querySelectorAll(N)].map(b => b.dataset.n),
          units = tiles.map(f => unitOf(f.querySelector('img').dataset.f)),
          met = unlocked(),
          rest = names.filter(n => !units.includes(n));
        return {
          tiles: document.querySelectorAll(T).length,
          enabled: [...document.querySelectorAll(T)].every(b => !b.disabled),
          names,
          units,
          // no unit's name in what a tile or a name button says of a photo, before its pair is right
          words: tiles.map(f => f.textContent.trim()).join(''),
          labelled: tiles.every(
            (f, i) =>
              f.querySelector('img').alt === `${SUBJ.what} ${i + 1}` &&
              f.querySelector('button').getAttribute('aria-label') === `Photo ${i + 1}`
          ),
          named: !!document.querySelector('#view .mxq figcaption, #view .mxq .psrc, #view .mxq .fb, #view .mxq .fok, #view .mxq .fko'),
          distinct: new Set(units).size === 4 && !units.includes(null),
          unlockedAll: units.every(n => met.includes(n)),
          one: rest.length === 1 && names.length === 5 && new Set(names).size === 5,
          labels: names.every(a => names.every(b => a === b || !choiceNames(a, b))),
          prompt: (document.querySelector('#view .mxq .prompt') || {}).textContent
        };
      },
      [TILE, NAME]
    );
    if (pre.tiles !== 4 || !pre.enabled || pre.names.length !== 5 || pre.named || pre.prompt !== 'Tap a photo, then its name.')
      fails.push(`${at}, round ${k + 1} before the first tap: ${JSON.stringify(pre)}`);
    if (pre.words !== '1234' || !pre.labelled)
      fails.push(`${at}, round ${k + 1}: a tile says something before its pair is right ${JSON.stringify(pre)}`);
    if (!pre.distinct) fails.push(`${at}, round ${k + 1}: the four photos are not of four different units ${JSON.stringify(pre.units)}`);
    if (!pre.unlockedAll) fails.push(`${at}, round ${k + 1}: a photo of a unit not unlocked ${JSON.stringify(pre.units)}`);
    if (!pre.one) fails.push(`${at}, round ${k + 1}: the five names are not the four units and one more ${JSON.stringify(pre.names)}`);
    if (!pre.labels) fails.push(`${at}, round ${k + 1}: two names carry one label ${JSON.stringify(pre.names)}`);
    await screen('fresh', k);
    // What a round shows before its fourth link: no verdict anywhere (no tick, cross, caption, line, name closed, sheet), the
    // links made counted, each linked tile and name carrying its link's place (data-l) and its mark.
    const quiet = () =>
      p.evaluate(
        ([T, N]) => ({
          verdict: !!document.querySelector(
            '#view .mxq figcaption, #view .mxq .psrc, #view .mxq .fb, #view .mxq .fok, #view .mxq .fko, #view .mxq .mxfix, #view .mxq .ans .ok, #view .mxq .ans .ko, #view .mxq.done'
          ),
          closed:
            [...document.querySelectorAll(N)].filter(x => x.disabled).length +
            [...document.querySelectorAll(T)].filter(x => x.disabled).length,
          tiles: [...document.querySelectorAll('#view .mxq .fxt')].map(f => (f.dataset.l === undefined ? '-' : f.dataset.l)).join(''),
          names: [...document.querySelectorAll(N)].map(b => (b.dataset.l === undefined ? '-' : b.dataset.l)).join(''),
          marks: [...document.querySelectorAll('#view .mxq [data-l] > .mxb')].filter(m => getComputedStyle(m).display !== 'none').length,
          count: (document.querySelector('#view #mxcount') || {}).textContent || '',
          undo: !document.querySelector('#view #mxundo').disabled
        }),
        [TILE, NAME]
      );
    const linkOf = async (i, n, how) => {
      // photo then name, name then photo, or the keyboard (the tile's number, the name's letter)
      if (how === 'key') {
        await p.keyboard.press(String(i + 1));
        await p.keyboard.press('abcde'[pre.names.indexOf(n)]);
      } else if (how === 'name') {
        await p.click(`${NAME}[data-n="${n}"]`);
        await p.click(`${TILE}[data-c="${i}"]`);
      } else {
        await p.click(`${TILE}[data-c="${i}"]`);
        await p.click(`${NAME}[data-n="${n}"]`);
      }
    };
    // The round's links: every third round all right, then two wrong (the first two photos' names swapped), then none right
    // (each photo given the next photo's name).
    const mode = k % 3,
      plan = [0, 1, 2, 3].map(i => (mode === 0 ? pre.units[i] : mode === 1 ? pre.units[i < 2 ? 1 - i : i] : pre.units[(i + 1) % 4])),
      want = mode === 0 ? 4 : mode === 1 ? 2 : 0,
      how = ['tile', 'name', 'key'][k % 3];
    // A tile taken: ringed, nothing else; then its name: linked, in place 0, still nothing said.
    const t = k % 4,
      first = [t, ...[0, 1, 2, 3].filter(x => x !== t)];
    await p.click(`${TILE}[data-c="${t}"]`);
    if (!(await p.evaluate(i => document.querySelectorAll('#view .mxq .fxt')[i].classList.contains('fsel'), t)))
      fails.push(`${at}, round ${k + 1}: the tile taken is not marked`);
    await screen('with a tile taken', k);
    await p.click(`${NAME}[data-n="${pre.names.find(n => n !== plan[t])}"]`); // a name that is not the planned one: it is changed below
    let s = await quiet();
    if (
      s.verdict ||
      s.closed ||
      s.count !== '1 of 4 links · tap one to change it' ||
      s.marks !== 2 ||
      s.tiles.replace(/-/g, '').length !== 1 ||
      !s.undo
    )
      fails.push(`${at}, round ${k + 1} after one link: ${JSON.stringify(s)}`);
    await screen('after one link', k);
    // Change it: a tap on the linked photo frees it and takes it; the planned name then links it again, in place 0.
    await p.click(`${TILE}[data-c="${t}"]`);
    s = await quiet();
    if (
      s.verdict ||
      s.marks !== 0 ||
      s.count !== '0 of 4 links · answers at the end' ||
      !(await p.evaluate(i => document.querySelectorAll('#view .mxq .fxt')[i].classList.contains('fsel'), t))
    )
      fails.push(`${at}, round ${k + 1}: a tap on a linked photo does not free and take it ${JSON.stringify(s)}`);
    await p.click(`${NAME}[data-n="${plan[t]}"]`);
    // The other three links, one of them undone and made again: still nothing said before the fourth.
    const rest = first.slice(1);
    for (const [j, i] of rest.slice(0, 2).entries()) {
      await linkOf(i, plan[i], j === 0 ? how : 'tile');
      s = await quiet();
      if (s.verdict || s.closed || s.marks !== 2 * (j + 2) || s.count !== `${j + 2} of 4 links · tap one to change it`)
        fails.push(`${at}, round ${k + 1} after ${j + 2} links: ${JSON.stringify(s)}`);
    }
    await screen('after three links', k);
    await p.click('#view #mxundo');
    s = await quiet();
    if (s.verdict || s.marks !== 4 || s.count !== '2 of 4 links · tap one to change it' || s.tiles[rest[1]] !== '-')
      fails.push(`${at}, round ${k + 1}: Undo did not take the last link back ${JSON.stringify(s)}`);
    await linkOf(rest[1], plan[rest[1]], 'name');
    // A tap on a linked name frees it and takes it, as for a photo; the photo then links it again.
    await p.click(`${NAME}[data-n="${plan[rest[1]]}"]`);
    s = await quiet();
    if (s.verdict || s.marks !== 4 || s.count !== '2 of 4 links · tap one to change it' || s.tiles[rest[1]] !== '-')
      fails.push(`${at}, round ${k + 1}: a tap on a linked name does not free and take it ${JSON.stringify(s)}`);
    await p.click(`${TILE}[data-c="${rest[1]}"]`);
    await screen('before the fourth link', k);
    // The fourth link: only now is the round judged.
    if (await p.$('#view .mxq.done')) fails.push(`${at}, round ${k + 1}: judged before the fourth link`);
    await linkOf(rest[2], plan[rest[2]], 'tile');
    await p.waitForSelector('#view .mxq.done #next', {timeout: 5000}).catch(() => fails.push(`${at}, round ${k + 1}: no end sheet`));
    const end = await p.evaluate(
      ([units, plan]) => {
        const tiles = [...document.querySelectorAll('#view .mxq .fxt')],
          nm = n => GX(n).name || n,
          cap = f => ((f.querySelector('figcaption') || {}).textContent || '').replace(/[✓✗]/g, '').trim();
        return {
          oks: document.querySelectorAll('#view .mxq .fok').length,
          kos: document.querySelectorAll('#view .mxq .fko').length,
          // a right tile says its unit; a wrong one "not" the name linked, and (a pill) the unit it is
          caps: tiles.every((f, i) =>
            plan[i] === units[i]
              ? cap(f) === nm(units[i]) && !f.querySelector('.mxfix')
              : cap(f) === `not ${nm(plan[i])}` && (f.querySelector('.mxfix') || {}).textContent === `It is ${nm(units[i])}`
          ),
          marks: tiles.every((f, i) => f.querySelector('figcaption span').textContent === (plan[i] === units[i] ? '✓' : '✗')),
          // each of the four links keeps its own shape on its photo and on its name, the fourth included (never the same twice)
          shapes:
            new Set(tiles.map(f => f.dataset.l)).size === 4 &&
            tiles.every(
              (f, i) =>
                f.dataset.l !== undefined &&
                [...document.querySelectorAll('#view .mxq .ans [data-n]')].find(b => b.dataset.n === plan[i]).dataset.l === f.dataset.l
            ),
          nameOk: document.querySelectorAll('#view .mxq .ans .ok').length,
          nameKo: document.querySelectorAll('#view .mxq .ans .ko').length,
          allClosed: [...document.querySelectorAll('#view .mxq .ans button')].every(b => b.disabled),
          h3: (document.querySelector('#view #after h3') || {}).textContent || '',
          h3class: (document.querySelector('#view #after h3') || {}).className || '',
          status: document.querySelector('#view #mxst').hidden,
          more: !!document.getElementById('fbmore'),
          enlarge: document.querySelectorAll('#view .mxq .fxt [data-fz]').length
        };
      },
      [pre.units, plan]
    );
    const head =
      want === 4
        ? /^✓ Yes, all four matched/
        : want
          ? new RegExp(`^Partly, ${want} of 4 links right`)
          : /^✗ No, none of the four links is right/;
    if (
      end.oks !== want ||
      end.kos !== 4 - want ||
      !end.caps ||
      !end.marks ||
      !end.shapes ||
      end.nameOk !== want ||
      end.nameKo !== 4 - want ||
      !end.allClosed ||
      !head.test(end.h3) ||
      !end.status ||
      !end.more ||
      end.enlarge !== 4
    )
      fails.push(`${at}, round ${k + 1} at the end (${want} right): ${JSON.stringify(end)}`);
    await screen('at the end', k);
    await p.click('#view #fbmbtn');
    // (on a desktop the side column scrolls under a long More, Next pinned in view: only the page may never scroll)
    await screen('with More open', k, ['after']);
    await p.click('#view #next');
    if (
      k + 1 < rounds &&
      !(await p.waitForSelector('#view .mxq:not(.done) [data-c]', {timeout: 8000}).then(
        () => true,
        () => false
      ))
    )
      fails.push(`${at}: Next drew no new question`);
  }
  if ((await rec()) !== before) fails.push(`${at}: playing it changed the player's record, log or answer count`);
  if ((await p.evaluate(() => unlocked().length)) !== unlockedBefore) fails.push(`${at}: playing it opened a unit`);
};
