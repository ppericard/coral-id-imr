# Comparison 02: software architecture and maintainability

| | |
|---|---|
| **Perspective** | 02, software architecture and maintainability |
| **Linear issue** | REE-322 |
| **Report P6D** | <https://docs.google.com/document/d/1RZSuEJ1aY2X-CDelg1RmVq7QD2ahwXqGnB2jIsVImGc/edit> |
| **Report H3T** | <https://docs.google.com/document/d/1SRSOJChxLzYyei8LI3kcsgKtpy3BYY9ujfbK-8GhvpY/edit> (read from the local Markdown copy) |
| **Commit** | `7cbd5460db89b42e5d711f56ca8b098a4241440c` (checked out at `/home/user/reefid-review-7cbd546`) |
| **Date** | 2026-11-26 |
| **Not read or checked** | The live sheet and its Timings tab, which both reports also lacked. No tests were rerun: I checked code and counts by reading. Linear searches were rate-limited after six queries, so the issue mapping may be incomplete. I identified issues from their titles only and did not open them. No earlier review in `docs/reviews/` was used. |

## 1. The short answer

Both reports reach the same diagnosis. ReefID's conceptual core is sound and should be kept: one deterministic scorer
shared by phone, admin and server, and progress replayed from an answer log. Its weakness is state held implicitly in a
single global scope, with tests and manifests that work around that. The two reports disagree about how much to change,
and when.

- **H3T** argues from scale and product direction: plan a move off the spreadsheet now, migrate the browser code to ES
  modules, and add identity, release-channel and consolidation machinery. It is broad and measured.
- **P6D** argues from three concrete changes a maintainer may face: invest first in making a *course* independently
  publishable, keep the Sheet as an optional IMR progress service, and change state handling one function at a time. It
  is narrower, with several findings H3T lacks.

Read together, the reports change the agenda in one main way. The next investment should be the **deployment and course
boundary**, meaning where data goes, what a build ships and what a saved score refers to. Neither the back-end move nor
a full module migration comes first. The back-end move becomes a decision gated by measurements that the project already
collects but neither reviewer saw. I checked the main factual claims of both reports against the code. Where I could
check them, they hold, with one counting difference reconciled in section 2.

## 2. Where the reports agree, and how far that agreement goes

The reviewers read the same code independently. Agreement on facts about the code therefore counts as two readings of
one source, not as two independent sources.

- **Keep the shared scorer and replay.** H3T §4.1 calls the answer log with one engine "the best decision in the
  system". P6D ("The shared scorer earns its place") points to the byte-identity check between the core parts, the
  browser copy and the server copy, and to the legacy replay fixtures. Both defend this well. Neither found a reason to
  drop it.
- **Text-sliced tests are the price of the global scope.** H3T §4.3 counts 184 of 336 test files that cut source text.
  P6D counts 153 that "directly require ./block.js". I reconciled the two counts. 153 files use the literal
  `require('./block.js')`, 15 more use `require('./block')` (168 in all), and four helper files (`clock.js`, `kept.js`,
  `rareease.js`, `seaslugunits.js`) also wrap `block`. H3T's broader classification probably accounts for the rest
  (guess). The proportion of roughly half is solid. On the response they differ in degree but are compatible. H3T would
  migrate tests to imports as modules appear and track the text-bound count as a number that must fall. P6D warns that a
  wholesale rewrite "would discard useful fixtures" and keeps source checks where source shape is a real requirement,
  such as the embedded artifact. Both reports say to replace slices as their code becomes importable, not all at once.
- **Parnas's criterion.** Both reports cite it and both apply it to the same cycle of implicit state between `app.js`,
  `quiz.js`, `model.js` and `sync.js`.
- **No UI framework.** H3T says so explicitly. P6D defers any rebuild and notes that a framework would leave "the same
  destinations, content entanglement and ambiguous course identity" in place.
- **The missing evidence is the same.** Neither report saw the Timings tab. Both say it would settle the urgency of the
  back end. I checked the spec: `docs/spec/sync.md:880-883` already states that the move of the answer log "is decided on
  a measured threshold", and `freshAnswers_` (`tools/sync/Code.gs:478-485`) reads the whole Id column on each save and
  logs that read to Timings.

## 3. Disagreements with consequences

### 3.1 The back end: plan the move now, or keep the Sheet as an optional service

H3T §4.2 recommends a Cloudflare Worker with D1, keeping the Sheet as a read-only mirror. It lists costs beyond latency:

- a global lock;
- 28 version gates between two deployables on different clocks;
- the 200-version limit that already stopped self-update on 2026-11-22 (REE-234);
- a cap of 6,000 anonymous answers per 6 hours (I verified it at `docs/SECURITY.md:74-76`);
- one deployment per organisation under the recorded "one sheet per organisation" direction.

P6D's table keeps Sheets "behind an optional progress service for IMR". It would change persistence only when "a
school needs stronger account separation, the existing measured load cannot meet agreed service levels, or independent
deployment cannot be supported adequately through configuration". Its point is that a second deployment does not by
itself justify an event-store migration.

**What explains the difference:** the assumption each report makes about the product. H3T states that its
recommendation "depends on the product direction in the brief (other organisations, an open edition) being real". P6D
treats the open edition as something that can ship **without any server**, a static build with sync absent. If that
holds, the Sheet's ceilings never reach public learners.

**My judgement.** For IMR, P6D's position is better supported and matches the project's own threshold policy. H3T's
list remains the right checklist for the day the threshold is crossed. The anonymous cap is configuration, not
architecture. The version limit and the gate tax are real and already recorded, but neither has hurt players. One step
is common to both positions, and it is the next useful one: **make the sync endpoint a configured and optional adapter**.
P6D needs that step to build a server-free edition. H3T needs it so that "the old endpoints [can be] kept as an adapter"
during a migration. What remains open is whether the Timings data show lock contention or slow saves at IMR class size.
Busy-lock waits or saves over a few seconds would move the decision towards H3T. Comfortable figures leave the
decision to product direction (REE-173, REE-283).

### 3.2 Modularity: a full ES-module migration, or one explicit function at a time

H3T §4.3 proposes a type checker and linter against a baseline that can only shrink. Then it would convert `core/*.js`
to ES modules, convert the browser scripts leaves first and bundle per tier at deploy. P6D proposes one change: give the
cross-subject summary explicit inputs and a return value, and prove that preparing a fish summary leaves the active quiz
untouched.

I read the helper that P6D cites. `inSubject` (`app.js:1928-1955`) swaps the global `SUBJ`, `P`, `Q` and the tree, runs
every registered hook, then restores state and memos. Its comment says "Synchronous". This is a concrete case of H3T's
§4.4 critique ("the question as implicit state"), and H3T does not name it. A Done issue suggests this hazard has
already been hit once: REE-298, "A visit to another subject drops the on-screen subject's data views" (judged from the
title only).

These two proposals do not really conflict. P6D's change is a first step of H3T's direction, chosen because it removes
a known correctness hazard rather than because it converts a file. H3T's zero-cost checks (a type checker and an
undefined-name lint with a baseline) are cheap and independent of either sequence. H3T's experiment found the distance
to a clean type-checker run to be small, and a single report's reproducible measurement is enough to justify that
check. The order would change only if module conversion turned out to be needed for the course boundary. Neither
report shows that it is. Existing issues: REE-284 (modularity and contracts), REE-64 (split `app.js`).

### 3.3 What a stored answer means over time

H3T §4.1 wants a versioned answer schema validated on both sides, the mode stored as fields rather than the
`quiz|d|f|…` suffix, and a **daily** raw export. I verified the claim behind the export: `docs/BACKUP.md` describes a
weekly server-to-server copy. P6D separates two questions. One is "what does today's course infer from these answers",
which current replay answers. The other is "what did this learner demonstrate under the course as it existed that day".
For new editions it would attach the course and the immutable content revision to each attempt. Its evidence is the
fish ID migrations and splits (`core/subjects.js:8-62`), which show that teaching categories themselves change.

The two proposals combine. A versioned schema is the right vessel, and the course and content revision are fields it
should carry from the start. H3T's concern that "the replay always runs today's code" is answered more precisely by P6D,
which says not to invent precision for old rows and to label historical and recomputed results separately. Related
issue: REE-311 (versioning each component).

## 4. Discoveries found in only one report

### P6D only (all checked in the code)

1. **A renamed copy still talks to IMR.** `SYNC_URL` is a literal in `app.js:3407`, and again in `admin.js:9452`. The
   admin's publication target is `REPO = 'ppericard/coral-id-imr'` (`admin.js:11`). `tools/rename_app.py` renames
   wording, not destinations. So a renamed fork sends signed-in and anonymous traffic to IMR's sheet unless someone
   edits the code. H3T saw the constants but treated them as a fork-model detail (§4.5). P6D shows the consequence: data
   leaves for the wrong organisation by default. This bears on rule D1/D2 territory and on any second organisation.
2. **Same-origin installs collide.** On activation, the service worker deletes every cache whose name starts with
   `reefid-shell-` or `imr-coral-id-` (`sw.js:5`, `:129-147`), across the whole origin. Device keys share prefixes too.
   Two editions under different paths on one `github.io` origin would overwrite each other's shell and accounts. Separate
   origins avoid this, which ties it to the domain move (REE-110).
3. **The public build ships IMR-reserved material.** The Pages job archives the repository and serves `curation.json`
   "unchanged, for the admin" beside the players' cut (`pages.yml`, build step). The README reserves the IMR lecture
   photos and texts "for IMR's training, not for reuse". So an allowlist, not a hidden link, has to define a public
   edition. This also belongs to the content and rights perspective.
4. **Offline coverage is inconsistent.** The shell (`sw.js:25-89`) includes `fish.json`, `fish-photos.json` and
   `fish-game.json`, 7,379,468 bytes of source (my sum matches P6D's), but neither sea-slug data file. A coral-only learner
   must download all the fish data before the offline copy installs, while sea slugs work offline only after use. H3T
   saw the same list but reported it as a drift between comment and reality ("about 1 MB" against 1.75 MB live). P6D
   saw it as a policy question: derive the offline set from the course, and show "ready" only after verifying it. My own
   arithmetic, a guess at real conditions: 1.75 MB at 86 kbit/s is about 2.7 minutes of ideal transfer before a fresh
   phone is offline-capable.
5. **The acceptance test.** P6D proposes a tiny synthetic course with no admin, no IMR media and no remote service,
   built without editing a player script and checked with a request spy plus an inventory of the build output. Neither
   report has a more concrete or falsifiable proposal for the multi-organisation question.

### H3T only

1. **Identity for roles.** `SALT = 'imr-coral-id'` is a public constant (`Code.gs:8`), and `hash_` is SHA-256 of salt,
   name and a 4-digit code (`:66-68`). I verified that a secret per-deployment salt already exists for anonymous ids
   (`ANON_SALT`, `:1023-1031`), so the fix is small. The architectural point is the recorded decision that this sign-in
   may carry rights over other people. That deserves a decision before more rights work (REE-31). Perspective 05 or a
   security perspective may cover it more closely.
2. **A constant tripled with nothing tying the copies.** `TRUST = {N: 10, Z: 1.645}` appears at `core/elo.js:4`,
   `Code.gs:1151` and `Code.gs:7990` (the embedded core). `tests/sync.test.js:2468` asserts that the objects are
   *distinct*. I found no test that ties their values together, which is consistent with the uncaught mutant. This is a
   small, reproducible fix.
3. **A weekly backup of the only irreplaceable asset** (verified). A daily export is cheap. See REE-119 for archiving.
4. **Fork per organisation or one hosted system.** The code prepares both models (the rename tool on one side,
   `instance:imr` roles on the other), and H3T asks for a decision before the rights work builds further. P6D sidesteps
   it by starting with a server-free edition. That is a valid first step, but it does not answer the question for
   organisations that need cross-device progress.
5. **Release and supply chain.** H3T notes that every merge reaches every phone, with 15 rules versions and one apology
   card. It also notes that terser and Playwright are installed without a lockfile, that `r2.dev` is unsuitable for
   production, and that a domain move gets more expensive with every player. The beta-path idea relates to REE-311. The
   domain move is REE-110.
6. **The development system as architecture.** About 411,000 words of documentation; additions are cheap while
   consolidation is never urgent; CI ceilings that can only go down. Its mutation probe (4 of 6 caught; not reproduced
   here) backs "the suite is not hollow". See REE-292, REE-297, REE-121.

## 5. Methods

H3T has the broader evidence: phone emulation, live payloads, the full fast tier and two experiments. P6D started from
change scenarios, cited a permalink for each claim and ran only scorer and replay tests. Its block-helper count is
narrower than the real figure (section 2). Neither saw production timings or real data.

## 6. IMR, other organisations, an open edition

- **Established for IMR:** the scorer and replay design is worth keeping. The Sheet works at present scale (inferred,
  with no timings seen). The fish data are part of every fresh install. Tests are partly bound to source text. The trust
  threshold is defined in three places with nothing tying the values.
- **To check for another organisation:** where data and publication go (P6D 1), same-origin collisions (P6D 2), course
  identity in exports, the strength of sign-in for roles, and fork against hosted.
- **To check for an open edition:** the build allowlist and rights (P6D 3), a server-free build, the anonymous cap if a
  server is kept, and GitHub Pages' terms for commercial use (H3T [H1]).

**Human checks needed.** Which offline lesson trainers actually need on a phone in the field. Whether learners notice
or mind repeated recalculations of their progress, and silent updates several times a day. Whether iPhone users lose
anonymous progress to Safari's 7-day storage cap. Whether people who hold a role accept a stronger sign-in. Whether
other organisations prefer to run their own copy or join a hosted system.

## For the synthesis

1. **Make the deployment boundary explicit before anything else.** That means a build-time record of course, origins,
   sync endpoint (optional) and publication target, and an allowlisted public build, proved by a synthetic course with a
   request spy. *Established* by code reading (hard-coded `SYNC_URL` and `REPO`, the full `curation.json` served, the
   origin-wide cache cleanup). Matters beyond IMR. REE-173, REE-294, REE-110.
2. **Keep the shared scorer and replay, and add the course and content revision to a versioned answer schema.**
   *Established* that the design is valuable. *Plausible* that the schema change is needed. Wider than IMR. REE-311.
3. **Gate the move off the Sheet on the Timings tab and on product direction, not on the calendar.** Making the
   endpoint an optional adapter serves either outcome. *Open* until the timings are read. Holds for IMR now. REE-234,
   REE-283.
4. **Remove implicit state where it causes hazards, starting with `inSubject`, and add a type-check and lint baseline.**
   Do not begin with a wholesale module rewrite. *Established* that the hazard exists. *Plausible* that the narrow
   sequence costs less. Applies everywhere. REE-284, REE-64, REE-298.
5. **Small, reproducible fixes:** tie the three `TRUST` copies together, a daily log export, a secret code salt, a
   lockfile for build tools, and a sign-in decision before roles grow. *Established*. IMR now. REE-119, REE-31.
