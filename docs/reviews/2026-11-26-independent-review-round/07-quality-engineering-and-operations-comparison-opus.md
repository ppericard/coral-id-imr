# Comparison 07: quality engineering, delivery and operations

| | |
|---|---|
| Perspective | 07, quality engineering, delivery and operations ("Assess how confidently ReefID can be tested, delivered and operated over time") |
| Linear issue | REE-327 |
| Report A9N | Google Doc, <https://docs.google.com/document/d/1YHls3lLM0yXxjMgXmK6AM2SXboUuE3DHM5M1Brhbiks/edit> |
| Report J5C | <https://docs.google.com/document/d/1_zpsRKiVxnvE3-8k1jwXAVgvQEsaeRuFEL7Sdpx6plw/edit> (read from the local copy given to me) |
| Commit | `7cbd5460db89b42e5d711f56ca8b098a4241440c` (checked in `/home/user/reefid-review-7cbd546`) |
| Date | 2026-11-26 |
| Not read or checked | The live sheet, its Deploy log and Timings, GitHub Actions history (J5C's figures are taken as reported), any real device. I did not re-run A9N's probes or J5C's host-mapping test: Playwright is not installed here and a fresh install was out of proportion. I ran no test; every check below is a reading of the code at the commit. |

## 1. How the two reports differ

The two reports answer the same question in different ways, and they reach compatible verdicts.

**J5C** covers the whole area. It measures delivery from about 4,300 workflow runs and 600 pull requests, it reads the
operations documents, runs the fast unit tier (3,049 tests) and an ESLint probe, and ends with ten ranked changes. It
also offers a costed option to move the store to Cloudflare Workers and D1 before an open edition.

**A9N** is narrower and built on experiments. It ran four small probes, each aimed at a point where a test can be green
while a learner is harmed. The probes covered the photo stub, an old asset URL after a re-stamp, the Health site check,
and state restored without script properties. It also counted the cells read by the de-duplication step, and it ran 68
tests in seven files. It recommends experiments, not a rewrite, and keeps the architecture for IMR.

Both reports find the same strengths: the staged artifact is built, stamped and played before upload; the engine sits
in `core/` and is replayed on both sides; the per-answer cost budget; the in-memory Google stand-in. Both name the same
gaps: Chromium is the only engine tested, the backup is weekly and the restore was never run, the stand-in's fidelity is
untested, and capacity for an open audience is unknown. Both also say that the acceptable loss of answers has to be set
with the people who run the course. These agreements come mostly from reading the same files (`docs/BACKUP.md`,
`.github/workflows/smokes.yml`, `tests/gas.js`). They count as one source of evidence, not two. Neither report measured
recovery, real-device behaviour or production load.

## 2. Discoveries in only one report, and what I checked

### From A9N

- **A green quiz says nothing about which animal is shown.** I confirmed this. `tests/photostub.js` answers every photo
  that lives only on R2 with the same stand-in file for each size. Its header says the stub "checks where a photo comes
  from, not what it shows". The R2 sync checks file checksums at upload and file presence in the bucket
  (`tools/r2_sync.sh` lines 56-81). Nothing compares a published image with the record that scores it. A9N's remedy is
  small: a sample chosen by a curator, its digests recorded, and a read-only fetch from the public route. The mapping
  from name to organism is mostly a content and curation question for other perspectives. The delivery gap is real but
  narrow, and no incident points to it.
- **The photo host is `r2.dev`.** I confirmed this at `core/photos.js:181` and in `sw.js`. Cloudflare documents this host
  for development and says it may be rate-limited. J5C does not mention it. I found no Linear issue for a production
  domain. This matters before any larger audience. For IMR it is only a watch item, because nobody has seen throttling.
- **An old versioned URL returns new bytes.** I confirmed the mechanism. On a cache miss, the worker fetches the
  versioned URL and stores whatever comes back under that key, without checking the version (`sw.js` lines 253-270).
  GitHub Pages ignores the query string. A9N overstates the exposure in one respect: most player files, including the
  fish data files, are in the worker's `SHELL` list and are cached when the worker installs. So the gap mainly concerns
  files outside the shell, pages the worker does not control (first visit, storage evicted), and the admin draft that A9N
  tested. Read together with J5C's numbers, the point becomes more important. About 48 deploys a day, and a sheet script
  that updates on its own 15-minute cycle, put many combinations of client, assets and script in use at once. The tests
  only ever pair one build with itself.
- **The Health site check passes when scripts are missing.** I confirmed this. `check_site` in `tools/health.py` (lines
  139-170) reads only `index.html` and `data.json`. The deploy plays the staged copy, so this only matters for a fault on
  the Pages side. A9N's browser probe that runs a learner's journey without saving anything is the cheap remedy.
- **A restore brings back the cells but not the state.** I confirmed the mechanism. `groupState_` reads groups
  differently until the property `ONCE_groups` is set (`Code.gs` lines 3112-3124 and 3259-3271). `docs/BACKUP.md` (lines
  117-130) names only `ANON_SALT` among the script properties. My own addition, from reading `Code.gs` lines 4091-4197:
  `once_` runs six one-shot migrations (`tz`, `removed`, `cleanup`, `fishunits`, `groups`, `rights`) whenever their
  properties are missing. On a fresh project, every one of them would run again over the restored data at the first
  `autoUpdate`. One example is `tz`, which writes +480 into every empty UTC-offset cell. *Guess:* most of them do nothing
  on data that has already been migrated, but nobody has checked, and that is exactly what a drill would show.
- **De-duplication cost grows with everyone's history.** I confirmed this. `freshAnswers_` reads the whole ID column of
  the Answers tab inside the script lock on each save that carries answers (`Code.gs` lines 316-328 and 478-485). This
  gives the growth dimension that J5C's cell-ceiling argument lacked. The script already writes this step to the Timings
  tab (`tim_('read Answer ids', …)`), so production data on it already exists. Nobody has read it for this purpose.
- **The deployment owner does not change hands with the project**, according to the Apps Script documentation as A9N
  cites it. This belongs in J5C's "second custodian" recommendation.
- **A learning-transfer test** on new photos of new observations, after a delay. This lies outside delivery, but it is
  the only point in either report about whether the software check means anything to a learner (see REE-289).

### From J5C

- **The backend release path has no rehearsal, no check after install and no way back.** I confirmed this.
  `autoUpdate_` (`Code.gs` lines 3979-4018) rewrites the code, creates a version and repoints the web app, then logs. It
  never calls the new deployment. Because the time trigger runs the saved code, a version that fails when it loads would
  also break the updater, so the script could not repair itself. The 33-hour stop at the 200-version limit really
  happened (REE-234, where Pierre freed versions by hand). REE-234 also shows that J5C's "move `release` once a day"
  already exists as option (2) there: group `Code.gs` changes into fewer trains.
- **`release` is unprotected.** `docs/HANDOVER.md:78` says "Not set yet". Lines 44-46 add that deleting `release`
  silently sends the script back to `main`'s code. This is REE-72 (Backlog). It is a two-minute setting for Pierre.
- **Alerts go where the owner does not look.** Health failures are e-mailed to the account that last edited the
  schedule, and the admin's alert card does not read Health (`docs/PAGES.md:213-214`). Add every credential belonging to
  one person, token expiry dates that nobody tracks, and GitHub's rule that disables scheduled workflows after 60 days
  without activity. I found no Linear issue on routing alerts or on a second custodian.
- **Measured delivery** (no re-runs, a median of 61 minutes from opening to merge, Checks wall time nearly doubling in
  a week) is the only quantitative picture of delivery in either report. Its CI-cost points belong to REE-121.
- **Flaky-test sources.** I count 176 `waitForTimeout` calls in `tests/*.js` (J5C says 168 in the smokes). No smoke job
  keeps a trace when it fails. J5C reads four of the seven red trains as chance failures. One of them, "a new version did
  not take over", is already REE-208, and REE-301 was a flaky smoke too. Under the rule that a failed job is never
  re-run, this rate matters.
- **The second barrier of rule D1 did not hold in J5C's sandbox, and its probe reached the live script three times.**
  The requests were read-only. J5C discloses this. I checked where the host mapping is used. In `pages.smoke.js`
  `signin` (from line 1703) and in `answercost.js`, the mapping is a third layer: the wrapped `fetch` comes first and
  `route` aborts off-machine requests second. So the smokes are not exposed. The weak spot is the recipe in
  `docs/rules/sheet.md:16-17`, which presents host mapping as the guarantee for any probe. *Plausible mechanism, not
  tested:* behind a proxy that resolves host names itself (this machine sets `https_proxy` and
  `CLAUDE_CODE_PROXY_RESOLVES_HOSTS`), Chromium hands the host name to the proxy, and the resolver rule never applies.
  Cheap fix: add "and abort every off-machine request with `route`" to D1, plus J5C's canary test.
- **Smaller points:** `terser` is installed with no lockfile at deploy; the 10M versus 20M cell figure, which
  `tools/health.py:57` already marks "to confirm"; the leaderboard reads in `progress.js` that a local copy also sends.
  The Analyses failures that J5C did not diagnose have a known separate cause: REE-235, cited in REE-234.

## 3. Disagreements with consequences

**a. Should Health read the backup's age?** J5C wants an alert on the backup's age. A9N says the hourly job
"intentionally has no credential to read backup age. Preserve that privacy boundary." The text settles part of this.
`docs/PAGES.md:221-224` and `:253-255` describe the token as "not wired", "an access decision, so the integrator asks
first". So the boundary is a pending question, not a decision. A9N's caution still has weight. The token is the admin
token, and the Health log is public. Both aims can be met without giving that token to Health. The script itself could
write an Alerts-tab line when the last `pCloud backup: saved` is over 8 days old, or the public stats read could expose
the date of the last backup alone, with no player data. *That design is my suggestion.* Either route still needs the
alert to reach a place Pierre reads, so this joins J5C's point on alerts.

**b. What should come first?** A9N puts the published photo sample and the learner-journey probe first. J5C puts backup,
restore and the backend release path first. For IMR this season, I side with J5C on the order. Its items rest on an
incident that really happened (33 hours with the script stuck), on a weekly loss window under rule D9 (which drops
answers the log does not have), and on an unprotected branch. A9N's photo gap has no incident behind it. A9N's Health
probe is cheap enough to do alongside. What would change this order: evidence that a photo served differs from its
record, from a curator's sample.

**c. A staging environment, or an isolated installation?** J5C asks for a lasting staging script and sheet, fed from the
train branch. A9N asks for an "isolated" or "disposable" installation for drills and load tests. Neither report notes
that Pierre has parked "a staging environment and a preview of each PR" in REE-81 («trop compliquée pour l'instant»,
2026-11-15). Its trigger is «quand l'infrastructure qu'on utilise ne suivra plus». J5C's staging sheet, and its
"separate merge from release" proposal (item 6), are therefore new requirements, not the integrator's call. A9N's
disposable installation, with made-up data, used for one restore drill and one load measurement, is closer to test
equipment. It may fit inside the existing decision. That reading is mine, and it is a question for Pierre. The 33-hour
incident was not about capacity, which is an argument to revisit the trigger, not to bypass it.

**d. Keep Sheets, or move to D1?** Both reports make this depend on evidence. J5C says decide before an open edition. A9N
says change the store only if the measured growth hurts saves. The two can be joined. The `read Answer ids` timings
already in the Timings tab, plotted against the row count, plus one reconnect burst on the isolated installation, are
the observations that would decide it. For IMR's cohort neither report sees an urgent limit. REE-119 (archive old
answers) and REE-283 (the long-term platform) already hold this.

**e. WebKit now, or for a public edition?** J5C wants a WebKit subset now plus a pass on a real device. A9N says device
priority should follow what IMR learners actually use. Both reports name the same deciding observation: the share of iOS
visits in the admin's visit records. Neither could read it. No Linear issue covers WebKit or Safari.

## 4. What reading them together shows

Each report finds instances of one pattern that neither names: **the checks prove mechanics, not the thing the learner
depends on.** A green smoke can show the wrong animal (A9N). Health can pass while scripts are missing (A9N). Correct
cell counts after a restore can still mean wrong groups (A9N). A self-update can "deploy" a script that does not answer
(J5C). The second barrier of D1 can be absent while every smoke is green (J5C). The suite is large and disciplined. What
it lacks are a few end-to-end assertions about the outcome, each one cheap, and most of them read-only.

The second shared lesson is about combinations. J5C measures how often the system changes. A9N shows that a cached
client can be paired with assets and a script it was never tested with. A slower release cadence (REE-234 option 2) and
one test of a pair of releases would address both.

**Established for IMR:** the gaps in the backend release path, the unprotected `release` branch, the restore that has
never been run, the alert routing, the photo stub's design, the narrowness of the Health site check, the cost of the ID
scan per save. All are confirmed in the code. **For another organisation or an open edition:** an instance per
organisation is not yet a separable unit (`SYNC_URL` is hard-coded at `app.js:3407`, `PHOTO_BASE` is `r2.dev`), the
deployment owner does not transfer with the project, and capacity is unmeasured.

**With real people:** how Pierre learns of a failure on a weekend (J5C's unannounced test alert); what loss of progress
the trainers can accept; whether releases during class disturb learners; and whether learners identify new photos of new
observations after a delay (A9N).

## For the synthesis

1. **Backend release path: check after install, then repoint the previous version on failure; protect `release`;
   group `Code.gs` changes into fewer trains.** Established in the code, and one real 33-hour incident. Holds for IMR and
   beyond. REE-72, REE-234.
2. **Backup and restore: run one timed drill on an isolated installation with made-up data.** It should cover script
   properties and the six one-shot migrations that re-run, not just `ANON_SALT`. Alert on the backup's age without
   giving the admin token to Health. The gaps are established; the impact is open until the drill. Holds widely. No
   issue found. Note that the staging environment in REE-81 is parked by Pierre.
3. **Alerts must reach Pierre's phone, and each account needs a second custodian.** Established. More pressing outside
   IMR. No issue found.
4. **Cheap checks of the outcome:** a read-only learner journey in Health, a published photo sample with recorded
   digests, D1's recipe amended to require `route` aborts, and traces kept for failed smokes. Established gaps with
   plausible impact. Holds widely. REE-208 and REE-281 are related.
5. **Open-edition readiness: decide from data.** Use the `read Answer ids` timings against log size, one reconnect
   burst, the share of iOS visits, and a production photo domain instead of `r2.dev`. Open. Beyond IMR. REE-119,
   REE-283, REE-173.
