// The guard against a unit's id shown as a name (REE-256 step 6c: five findings of one kind, a label of the Coral ID Key's
// tray, the memory cards, the ID tips, the anatomy lightbox and the feature matrix showed coral:genus:Acropora). A unit is
// spelt subject:rank:Key in the app; what a player reads is its name (core.js unameT). This script is added to every page of
// a smoke that asks for it (REEFID_IDVISIBLE=1, tests/calm.js; tests/pages.smoke.js sets it): after every change of the page
// it reads the text on show (the text nodes of the elements that have a box, and the title, aria-label, alt and placeholder of
// those) and reports any scheme id in it to the process (tests/idvisible.js hits), which fails the smoke at its end.
//
// An id is `<subject>:<rank>:<Key>`; the subjects are the three the app has, plus every SUBJECTS id once the page knows them.
// Not read: script, style, template, textarea, input, code (an address or a key shown as it is) and anything marked
// data-idok. A page address is no text. The pure part (idRe, the one regular expression) is unit-tested: tests/idvisible.test.js.
const SUBJECTS = ['coral', 'fish', 'seaslug'];
// The source of the pattern: a subject id, a rank (letters), a Key that starts with a letter or a digit.
const idSrc = ids => `\\b(?:${[...new Set(ids)].join('|')}):[a-z]+:[A-Za-z0-9]`;
const idRe = (ids = SUBJECTS) => new RegExp(idSrc(ids));
const hits = [];
// The script a page runs (a string: it is serialised into the page; the pattern comes in as its source text).
const INIT = src => `(() => {
  const SRC = ${JSON.stringify(src)};
  const seen = new Set();
  let timer = 0;
  const report = (where, text) => {
    const m = where + ': ' + text.replace(/\\s+/g, ' ').trim().slice(0, 120) + ' [' + (location.hash || '#') + ']';
    if (seen.has(m)) return;
    seen.add(m);
    try { window.__idVisible(m); } catch (e) {}
  };
  const scan = () => {
    timer = 0;
    if (!document.body) return;
    const ids = SRC.ids.concat(typeof SUBJECTS === 'object' && Array.isArray(SUBJECTS) ? SUBJECTS.map(S => S.id) : []);
    const re = new RegExp('\\\\b(?:' + [...new Set(ids)].join('|') + '):[a-z]+:[A-Za-z0-9]');
    const skip = 'script, style, template, textarea, input, code, [data-idok]';
    for (const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); w.nextNode();) {
      const n = w.currentNode, e = n.parentElement;
      if (e && re.test(n.data) && e.getClientRects().length && !e.closest(skip)) report('text in ' + e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\\s+/).join('.') : ''), n.data);
    }
    document.querySelectorAll('[title], [aria-label], [alt], [placeholder]').forEach(e => {
      if (!e.getClientRects().length || e.closest(skip)) return;
      ['title', 'aria-label', 'alt', 'placeholder'].forEach(a => {
        const v = e.getAttribute(a);
        if (v && re.test(v)) report(a + ' of ' + e.tagName.toLowerCase(), v);
      });
    });
    if (re.test(document.title)) report('document title', document.title);
  };
  const later = () => { if (!timer) timer = setTimeout(scan, 120); };
  new MutationObserver(later).observe(document, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'aria-label', 'alt', 'hidden', 'class', 'style']});
  addEventListener('load', later);
  window.__idScan = scan;
})();`;
// Added to a browser context: the report function and the script, before any page of it exists.
async function install(ctx) {
  await ctx.exposeFunction('__idVisible', m => hits.push(m));
  await ctx.addInitScript(INIT({ids: SUBJECTS}));
}
// The page read now (after a click: the page's own scan waits for the page to be still).
const scanNow = p => p.evaluate(() => window.__idScan && window.__idScan()).catch(() => {});
module.exports = {SUBJECTS, idSrc, idRe, hits, INIT, install, scanNow};
