require('./slot.js').testGuard();
// The first page opened from Home in a visit (ROADMAP "Load order, further steps" (c)): app.js fromHome, called by
// route() before it draws a page, sends one 'fromhome' event a visit, the first time a Home it drew is left for another
// page (sheet v124 keeps the kind); tr says the welcome card was shown this visit.
// The block runs in a vm with route()'s state stubbed.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  block = require('./block.js');
const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

function app() {
  const sent = [],
    c = {
      sent,
      now: 1000,
      routeFrom: '',
      HAVE: 1,
      SUBJ: {pv: ''},
      performance: {now: () => c.now},
      pageName: h => h,
      ev: (k, o) => sent.push([k, JSON.parse(JSON.stringify(o))]) // out of the vm's realm, for deepStrictEqual
    };
  vm.createContext(c);
  vm.runInContext(
    block(src, 'let HOME_AT = 0,', '\nfunction route() {', {file: 'app.js'}) +
      '\nthis.fromHome = fromHome; this.homeDrawn = () => { if (!HOME_AT) HOME_AT = performance.now(); }; this.setToured = () => { toured = true; };',
    c
  );
  return c;
}

test('Home drawn, then the quiz: one event, its page, the seconds on Home, the tier wait; never twice a visit', () => {
  const A = app();
  A.homeDrawn();
  A.now = 13500;
  A.fromHome('quiz', 2);
  assert.deepStrictEqual(A.sent, [['fromhome', {to: 'quiz', s: 12.5, w: 1, tr: 0}]]);
  A.routeFrom = 'home';
  A.fromHome('units', 2);
  assert.strictEqual(A.sent.length, 1, 'once a visit');
});

test('nothing while Home was never drawn, from another page, or towards Home', () => {
  const A = app();
  A.fromHome('quiz', 2); // a link straight to the quiz: Home never drawn
  A.homeDrawn();
  A.routeFrom = 'units';
  A.fromHome('quiz', 2);
  A.routeFrom = 'home';
  A.fromHome('home', 1);
  A.fromHome('', 1);
  assert.deepStrictEqual(A.sent, []);
  A.HAVE = 2;
  A.fromHome('progress', 2);
  assert.deepStrictEqual(A.sent, [['fromhome', {to: 'progress', s: 0, w: 0, tr: 0}]], 'its tier in: no wait');
});

test('the welcome card shown this visit (welcome.js sets toured): the first page opened from Home says it, tr 1', () => {
  const A = app();
  A.homeDrawn();
  A.setToured();
  A.fromHome('quiz', 2);
  assert.strictEqual(A.sent.length, 1);
  assert.strictEqual(A.sent[0][1].tr, 1);
});
