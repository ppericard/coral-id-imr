# REE-256 S2: the gate's proof on old app shells

The proof that the sheet's gate ([REE-256](https://linear.app/reef-id/issue/REE-256) S2;
[the plan](../../../docs/reviews/2026-12-11-id-scheme-plan.md) §3, "The gate's proof") loses no answer of a device
still on an old app shell. Offline only: it reads the history with git, runs everything on the in-memory sheet of
`tests/gas.js`, writes nothing in the repository and sends nothing anywhere (rules D1, D2). CI fetches two commits
only, so it is run by hand; `tests/idgate.test.js` holds the gate's own checks.

    node tools/studies/ree256-gate/oldshells.js [--json]

Three app shells from the history, each its own `sync.js`, `core.js`, `progress.js`, `app.js` and data files, in its own
`tests/syncpage.js` of the time, served as the deployed site serves it (its build sent as `av`):

| Shell | Commit | Its units |
| --- | --- | --- |
| Before the sea slugs' switch (6a) | `19e6e9f8` | every subject in the ids of before the scheme |
| Between the fish's switch (6b) and the corals' (6c) | `987e30a2` | the corals still old |
| After 6c | `24a3eecc` | every subject in the scheme |

For each, a signed-in device with three answers queued, a report queued, and a device that never signed in with two
anonymous answers queued, against the gated script of this checkout. Checked: an old shell's load and anonymous send are
refused with `update` only, nothing is logged or written, and its queues stay whole; its report is written, a unit cell
in an old spelling blank and set aside in Events; then today's shell starts on the device the old one left (its
one-time moves, `core.js` `idsMove`) and sends: every queued answer is logged once, every unit cell in the scheme, the
queues empty, no refusal. The shell after 6c is accepted as it is and logs its answers once.

The answers are the corals' (the shells' own test page plays the corals only). Run on 2026-12-12 against the branch
`claude/ree256-s2-gate`: every check passed (the PR's description has the output).
