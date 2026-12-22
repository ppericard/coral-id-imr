require('./slot.js').testGuard();
// The guest card (REE-487; Pierre, 2026-12-11 14:05 and 14:07): to a player not signed in, once per session, from the
// GUEST_CARD.AT-th answer of it, a card at the break at Next with the sign-in form and "Continue as guest" (sync.js
// signinNudge, quiz.js guestCardDue, guestCardNow). Here: when it is due, in the files as the page runs them; the card's
// own screen is tests/pages.smoke.js "guest card".
const test = require('node:test'),
  assert = require('node:assert');
const {load} = require('./load.js');

const MIN = 60000,
  NOW = Date.UTC(2026, 11, 11, 6, 0, 0);
// The page's files with the player's state stubbed: signed out, a sheet, no admin token, a subject that asks no IMR question
// (model.js memberOn; the real quiz.js startGate reads it with the record startOf), no overlay, the pulse's session record
// (quiz.js pulseV) in subject s.
const page = (o = {}) => {
  const S = {
    SYNC: null,
    SYNC_URL: 'https://sheet.invalid/exec',
    HAS_ADMIN_TOKEN: false,
    memberOn: () => false,
    startOf: () => null,
    promptOk: () => true,
    pulseV: () => ({t0: NOW - 8 * MIN, t: NOW - 1000, n: 5, s: 'coral'}),
    SUBJ: {id: 'coral'},
    ...o
  };
  return load(['quiz.js', 'model.js', 'sync.js', 'app.js'], {stubs: S, now: NOW}).app;
};
// A session record n answers in, its last answer ms ago.
const sess = (n, ago = 1000, s = 'coral') => ({t0: NOW - 8 * MIN, t: NOW - ago, n, s});

test('due from the AT-th answer of the session, never before', () => {
  const a = page(),
    AT = a.GUEST_CARD.AT;
  assert.ok(AT >= 1 && AT <= 10, 'a few answers: ' + AT);
  assert.strictEqual(a.guestCardDue(sess(AT - 1), null, NOW), false);
  assert.strictEqual(a.guestCardDue(sess(AT), null, NOW), true);
  assert.strictEqual(a.guestCardDue(sess(AT + 7), null, NOW), true, 'a later answer when a prompt held it');
});

test('fish: a first-meeting card takes the fifth break, the guest card follows at the next clear break', () => {
  const v = sess(5, 1000, 'fish'),
    seen = [],
    a = page({
      SUBJ: {id: 'fish'},
      pulseV: () => v,
      tally: () => v.n,
      lb: {hidden: true},
      planKey: () => 'fish',
      route: () => seen.push('question'),
      signinNudge: (first, guest) => seen.push(guest ? 'guest' : 'sign in')
    });
  const next = args => {
    a.NEXTQ = {k: 'fish', args};
    const button = {onclick: a.route};
    assert.ok(a.guestCardNow());
    assert.ok(a.guestCardArm(button, 'quiz'));
    button.onclick();
  };
  next({intro: ['Butterflyfish']});
  assert.deepStrictEqual(seen, ['question']);
  assert.strictEqual(a.store.get(a.NUDGE, null), null);
  v.n++;
  next({});
  assert.deepStrictEqual(seen, ['question', 'guest']);
  assert.strictEqual(a.store.get(a.NUDGE, null), NOW);
});

test('no session, a session that is over, or a record that is not one: not due', () => {
  const a = page(),
    AT = a.GUEST_CARD.AT,
    GAP = a.SESSION.GAP;
  assert.strictEqual(a.guestCardDue(undefined, null, NOW), false);
  assert.strictEqual(a.guestCardDue(null, null, NOW), false);
  assert.strictEqual(a.guestCardDue({t0: 1, t: 2}, null, NOW), false);
  assert.strictEqual(a.guestCardDue(sess(AT, GAP + 1), null, NOW), false, 'the last answer is a session gap ago: it is over');
  assert.strictEqual(a.guestCardDue(sess(AT, GAP - 1), null, NOW), true);
});

test('once per session: shown in this one, or within a session gap (another subject starts one in the same visit), not due again', () => {
  const a = page(),
    AT = a.GUEST_CARD.AT,
    GAP = a.SESSION.GAP,
    v = sess(AT);
  assert.strictEqual(a.guestCardDue(v, v.t0 + 1, NOW), false, 'shown during this session');
  assert.strictEqual(a.guestCardDue(v, v.t0, NOW), false, 'shown as it began');
  assert.strictEqual(a.guestCardDue(v, v.t0 - 1, NOW), false, 'shown just before this session began, within a gap: the same visit');
  assert.strictEqual(a.guestCardDue(v, NOW - GAP, NOW), true, 'a session gap ago and before this session: the next session');
  assert.strictEqual(a.guestCardDue(v, 1, NOW), true, '1: what the one-time card of the 20th answer left, long ago');
  assert.strictEqual(a.guestCardDue(v, null, NOW), true);
  // the next session: a gap after the last answer, answers again
  const next = {t0: NOW + 2 * GAP, t: NOW + 2 * GAP, n: AT, s: 'coral'};
  assert.strictEqual(a.guestCardDue(next, v.t0 + 1, NOW + 2 * GAP), true, 'a new session brings it again');
});

test('now: a player not signed in, with a sheet, outside the admin, past the IMR question and no overlay', () => {
  assert.strictEqual(page().guestCardNow(), true);
  assert.strictEqual(page({SYNC: {name: 'Ana B.', pin: '1234'}}).guestCardNow(), false, 'signed in');
  assert.strictEqual(page({SYNC_URL: ''}).guestCardNow(), false, 'no sheet to sign in to');
  assert.strictEqual(page({HAS_ADMIN_TOKEN: true}).guestCardNow(), false, 'the admin’s browser');
  // the IMR question (REE-475): a subject that asks it and has no answer yet shows its card first, whatever game the
  // answers so far were given in; once answered (yes or no), or for a subject that does not ask it, the guest card follows
  assert.strictEqual(page({memberOn: () => true}).guestCardNow(), false, 'the IMR question still to answer');
  assert.strictEqual(page({memberOn: () => true, startOf: () => ({c: 'new'})}).guestCardNow(), true, 'answered no');
  assert.strictEqual(page({memberOn: () => true, startOf: () => ({c: 'imr'})}).guestCardNow(), true, 'answered yes');
  assert.strictEqual(page({memberOn: () => false}).guestCardNow(), true, 'a subject that does not ask it');
  assert.strictEqual(page({promptOk: () => false}).guestCardNow(), false, 'another card, the tour, a toast or a prompt too close');
});

test('now: the session is the one on screen (the subject), and the card’s own mark is read from the device', () => {
  assert.strictEqual(page({pulseV: () => sess(5, 1000, 'fish')}).guestCardNow(), false, 'a record of another subject’s session');
  assert.strictEqual(page({pulseV: () => undefined}).guestCardNow(), false);
  const a = page();
  a.store.set(a.NUDGE, NOW - 60000);
  assert.strictEqual(a.guestCardNow(), false, 'shown a minute ago');
  a.store.set(a.NUDGE, 1);
  assert.strictEqual(a.guestCardNow(), true);
});
