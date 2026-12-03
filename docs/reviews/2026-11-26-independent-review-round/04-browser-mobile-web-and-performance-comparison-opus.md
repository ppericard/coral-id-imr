# Comparison 04: Browser, mobile web and performance

- **Perspective:** 04, Browser, mobile web and performance. Mandate given to both reviewers: "Assess ReefID as a web
  application, including its behaviour and performance on the devices that matter for its users."
- **Linear issue:** REE-324
- **Reports:** Y7L, [Google Doc](https://docs.google.com/document/d/1smXRWOU29WKiFG4opkGrTLBJiifjjIc_Cn8nt6C_bCw/edit);
  R2D, [Google Doc](https://docs.google.com/document/d/12TBGfilFWomUzMhS2EbHkioTBLT3o4xp83CUlEHistI/edit) (read from
  the local Markdown copy)
- **Commit:** `7cbd5460db89b42e5d711f56ca8b098a4241440c`
- **Date:** 2026-11-26
- **What I could not read or check:** no real phone, no Safari or Firefox, no field network, no player records. I
  did not re-run either report's browser measurements and made no new browser measurement (no local server was
  started). My checks are code reads at the pinned commit (`/home/user/reefid-review-7cbd546`), one recomputation from
  the deploy-build files R2D left in its work folder, and read-only Linear searches. I did not fetch Cloudflare's or
  WebKit's documentation myself; claims resting on them are R2D's citations.

## 1. What reading the two together teaches

The two reports used different instruments and so saw different halves of the same application. R2D built the deploy
copy, served it from a shaped HTTP/2 server with the browser cache on and a mirror of the photo host, and timed first
visits, warm launches, taps, photo bytes and line changes over four network and CPU profiles. Y7L did a byte inventory
(explicitly refusing to add it into a page-load time), then wrote small harnesses that ran the original quiz and
service-worker functions against held or failing responses, and checked the accessibility tree on a desktop render.
R2D is strong on *cost* (bytes, seconds, main-thread time); Y7L on *correctness under failure* (what the app does
while a photo is pending or a file fails).

Both keep the static, framework-free architecture and fix every fault inside it. Both point at the service worker's
handling of fish data and at an explicit offline promise. Otherwise their findings are disjoint, and some reinforce
each other: R2D's measured photo waits on the field line are exactly the window in which Y7L's blind-answer defect
occurs.

Shared evidence, counted once: both rely on the project's own 86 kbit/s field figure (`index.html:31-43`,
`docs/spec/loading.md`), not an independent measurement of Dauin; both cite Merlin's offline packs as the analogy for
an explicit download; both ran Chromium only and no real device.

## 2. Where the reports converge, and why it is stronger together

**Fish data in the service worker's install list.** `sw.js:47-49` lists `fish.json`, `fish-photos.json` and
`fish-game.json` in `SHELL`, and the install handler (`sw.js:113-121`) resolves only when `Promise.all` over every
entry succeeds. I checked both.

- R2D measures the *cost*: 938 KB compressed (7.2 MB raw) for every visitor, in flight 112–281 s into a first visit on
  the field profile, during the first quiz questions; with the files removed, the install finished at 145 s instead of
  215–222 s and moved 800 KB less (one pair of runs; the effect on photo waits was small and not significant).
- Y7L shows the *fragility*: in a harness running the real install listener against an empty cache, making only
  `fish-game.json` return 503 retried it three times, then rejected the whole install and never called `skipWaiting()`,
  although 59 other entries were written. The worker's own comment says it avoided `addAll` so that "one file failing on
  an unstable line" would not fail the install; per-file retries soften transient failures, but a persistent failure of
  any one entry still blocks a first visitor's offline copy.

My guess, labelled as such: on an unstable line the largest file is the one most likely to exhaust three attempts, so
the fish game file is both the most expensive and the most probable point of failure for a coral learner who never
needed it. The sea slug subject already shows the alternative (fetched on first use). The fix (drop the fish files from
`SHELL`, rely on the fetch handler's caching of versioned files) is small and is supported by code, by one report's
measurement and by the other's failure test. **Established, for IMR and every deployment.** No existing issue found.

**An explicit offline promise.** R2D (§4.5, §5) found that a photo is kept offline only once seen (at most three of 66
photos on the Genera page after a session) and that nothing tells the learner what will work on the boat. Y7L proposes
a named lesson ("Corals · 10 practice questions") whose readiness check includes images and credits at the selected
quality and survives interruption. They agree on the target but not on the priority (see §4a).

## 3. Discoveries present in only one report

### From Y7L

**A scored answer before any specimen photo is visible.** I read `quiz.js:336-514` and `app.js:709-787`. For
ordinary photo-to-name questions the answer buttons and number keys are bound at render with no gate; only Find the X
waits for its four tiles (`quiz.js:385-397`), and answers close only after a photo has failed permanently
(`app.js:760-765`). The clock reads `null` when no photo has loaded (`quiz.js:333-334`), and `rtWeight` treats a missing
time as weight 1 (`core/ability.js:157-162`), so a blind correct guess takes a full, neutral ability step rather than a
discounted one. The project's own comment states the intent ("a guess at a blank frame is no answer",
`app.js:711`); the code honours it only after failure, not while loading. Y7L reproduced the scoring in a real Chromium
render at four viewports with image requests held.

R2D did not report this, but its own data bound the exposure. In its line-change experiment Auto kept requesting
960 px files on the field line and the learner waited 15–46 s from Next to photo on four of five questions; in a normal
session the three-question look-ahead hides most loads. So the window is near zero on a good line and tens of seconds in
exactly the field condition the project was designed for. In Auto the blurred 480 px backdrop may show before the
foreground file, which narrows the window only if it arrived first. Frequency in real use is unknown; the `load`
record's first-photo mark (`q1`) does not say whether an answer preceded it. **Established as a defect for every
deployment; frequency open.** Already filed as **REE-338**, whose acceptance criteria match Y7L's.

**The photo viewer lets keyboard focus escape.** `index.html:111` declares the lightbox `role="dialog"
aria-modal="true"`, but the key handler in `zoom.js:114-117` handles only Escape and arrows, and nothing makes the page
behind it inert. Y7L observed Tab reaching the brand link and the subject switch behind the open overlay, and found no
keyboard equivalent for the actual-size toggle. **Established** by code; small fix. Matters for keyboard and tablet
users everywhere; low weight for phone-only IMR use. No issue found.

**Admin charts expose no values to assistive technology** (one user today; not checked by me).

**Device-dependent response time.** Y7L argues that hint views, swiping and the 1,600 px zoom fetch (in Saver,
on click) fall inside the clock, so a device or line can change the time weight of the same act of recognition. The
clock does start at the first foreground photo and stops while hidden (`quiz.js:315-342`), so the main download wait is
excluded; the residual concern is real but small and belongs with the learning and psychometrics perspectives. **Open.**

### From R2D

**"Auto" photo quality cannot follow a change of line.** I checked `app.js:443-485`: the measure sums `transferSize`
over Resource Timing entries with `transferSize > 0`, which excludes cross-origin photos without `Timing-Allow-Origin`
and anything served by the service worker, and keeps its value in `localStorage`. R2D's experiment (first visit fast,
later launch on the field line) kept 68 Mbit/s and served 960 px files with 15–46 s waits. Y7L calls the smaller-file
fallback "worth keeping" but did not test a change of line, so this is not a disagreement, only a gap. The scenario
(install on station Wi-Fi, practise on mobile data) is the IMR pattern. **Established mechanism, one lab run; for
IMR.** No issue found.

**Photos served from the `r2.dev` address** (`core.js:5708`), which Cloudflare's documentation, as R2D cites it,
describes as rate-limited and not for production, with no edge cache. R2D observed no `cf-cache-status` header on two
reads. I did not re-check the documentation. Consequence: a shared, unpublished request ceiling for a class in live
mode, and no way to add `Timing-Allow-Origin` or long cache lifetimes. R2D folds the fix into the planned domain move,
which Pierre parked until the infrastructure "no longer keeps up" (my translation; **REE-110**, 2026-11-18). A custom
domain on the bucket changes only the photo origin, so it need not wait for REE-110, but buying a domain is a matter
of money and accounts: **ask Pierre first**. **Plausible to established**; holds for every
deployment.

**`data.json` downloaded again at launch.** `curRefresh` (`app.js:4588-4606`) fetches unversioned `data.json` when the
curation adds a photo `data.json` lacks. I recomputed `addsMissing` on R2D's build files of the pinned commit (its
`data.json` is byte-identical to the checkout's): exactly one added photo (`millepora-cand-258218936`) is missing, so
the condition is true and every launch with a kept curation refetches or revalidates 87 KB compressed. One stale photo
keeps the app in that state indefinitely. **Established**; minutes to fix.

**A blank screen for most of a field-line first visit.** Render-blocking stylesheets share the line with the font,
`data.json` and ten script preloads; on R2D's field profile nothing painted for 24.7 s, and an inline-style variant
painted at 1.1 s with Home at the same time. R2D's own caveat matters: its server splits bandwidth evenly, and a CDN
honouring HTTP/2 priorities would shorten the gap. **Plausible** for IMR; the size of the gain needs a real-line check.

**Fish launch blocks the main thread**: 7.5 s of blocking at CPU 4× at every launch with fish as the subject, all
per-photo work in `core.js` over 25,300 records, not parsing. Chromium CPU throttling on a server core is a rough proxy;
**plausible**, to be confirmed on one low-end Android. Related work: **REE-265** and **REE-300** (incremental state,
avoiding rebuilds), and **REE-263**, which reports per-answer work growing with a player's history. That last issue
limits R2D's reassuring tap timings (under 200 ms at 4×): they were taken on fresh profiles and say nothing about a
learner with thousands of answers.

**Storage.** A 654,000-character curation copy in `localStorage` (the build's `curation-play.json` is 653,658 bytes,
which I confirmed), rewritten each launch; `store.set` swallows every failure (`app.js:372-376`, confirmed), so a full
quota would silently stop saving progress too. Unsigned progress in a Safari tab is exposed to WebKit's seven-day rule
(R2D's citation; untested). **Plausible**; needs one iPhone test.

**No browser floor.** One unguarded `structuredClone` (`app.js:926`, confirmed) is the script's hard floor; CSS sets the
practical floor around late-2023 engines; all tests are Chromium. Sign-in fields are 14 px (`.sform input` inherits
`--fs-s: 0.875rem`, confirmed), so iOS Safari will zoom on focus, while the typed-answer field was deliberately set to
16 px for that very reason. **Established**, small fixes.

**The project's own speed tool is blind to photos.** `tools/perf.js:148-151` and `254` abort every request off its own
server (confirmed), and photos now come from R2; Playwright routing also disables the HTTP cache. Any speed decision
taken from `perf.js` at this commit rests on a broken instrument. **Established.**

**Photo size ladder.** On a 360 px phone `fit` serves 960 px to fill about 660 px, and outside Saver each photo is
fetched twice; Auto cost 276 KB per question against 77 KB in Saver. The 720 px rung saving is an estimate.

## 4. Disagreements and differences that change a decision

**a. How big the offline step should be.** R2D makes per-unit "packs" with an explicit "keep offline" action its main
structural recommendation, arguing it also fits other organisations' content. Y7L recommends the small worker change
first and a named offline lesson only if learners routinely practise without signal, warning that a content manager
adds interface, storage and invalidation cost, and that a few cached examples risk teaching image memory. The code does
not settle this; usage does. The deciding observation is how often IMR learners answer questions with no connection
(boats, rooms without signal). Neither the `load` record nor, as far as either report says, the answer log flags it. A
cheap step: ask the trainer and three Research Assistants, as R2D suggests, and log `navigator.onLine` with the
answer. Until then, the fish-shell fix (§2) and an honest statement of what works offline are the defensible minimum.
**Open.** The packs argument for other organisations is a design hypothesis, not evidence of need.

**b. Whether to keep "Auto".** Not a real conflict (§3), but it changes what "keep" means: keep the setting, fix its
measure (time the app's own photo fetches, expire a kept value, fall back to Saver after slow photos).

**c. Absolute timings.** Y7L refuses to add byte counts into a load time; R2D reports seconds with explicit caveats.
Y7L's caution is right for the absolute numbers (a shared 4-CPU machine, an even-split server). R2D's comparisons
(with and without fish in the shell, Auto against Saver, inline loading style) are within-setup ratios and are the more
trustworthy part. Decisions should rest on the ratios and on the code mechanisms, not on "24.7 s" or "7.5 s" as such.

## 5. IMR now versus other organisations or an open edition

Established for IMR and holding everywhere: the blind-answer defect (REE-338), fish data in the shell, the stale Auto
measure, the `data.json` refetch, the unguarded `structuredClone`, the 14 px sign-in fields, the viewer focus trap, and
the broken `perf.js`. 
Specific to IMR's pattern: the Wi-Fi-then-field line change, the 86 kbit/s profile, and iPhone exposure (StatCounter
gives Safari about 10% of Philippine mobile browsing, but a visiting cohort is not the national average).

For other organisations or an open edition: the `r2.dev` ceiling grows with concurrent users; shards or packs and a
manifest per subject × organisation become more valuable as subjects multiply; a browser floor must be stated before
strangers arrive; the origin move (REE-110) wipes unsigned progress and offline photos, which R2D rightly flags as a
migration to plan.

## 6. What needs real people and devices

- Whether 480 px photos keep the diagnostic features (corallites, fin rays): both reports, independently, ask for
  identifiers to judge matched images at each size on a phone. Accuracy in Saver against other visits can also be read
  from the answers log, since `load` carries the Saver flag.
- How often blind answers happen and whether learners notice: a phone test with held photos, then the log.
- Whether learners practise offline and know what will work (decides §4a).
- On one low-end Android and one iPhone: the fish launch freeze, the sign-in zoom, tap accuracy on 30–36 px controls
  with wet hands, and Safari's seven-day rule for an unsigned player.

## For the synthesis

1. **Answers can be scored before any photo is visible** (Y7L; code confirmed; the window reached 15–46 s per
   question in R2D's field-line run). Established defect, all deployments, frequency open. **REE-338.**
2. **Fish data in the service worker's install list** costs every coral learner about 0.9 MB and can block their whole
   offline install if that one file fails (R2D measured cost, Y7L failure test, code confirmed). Established, all
   deployments; minutes to fix. No issue found.
3. **"Auto" photo quality cannot see photos or a change of line, and photos come from the `r2.dev` development
   host.** Established mechanism (code), one lab run for the effect; IMR's Wi-Fi-then-field pattern. A custom photo
   domain needs Pierre (money and accounts); separable from **REE-110**.
4. **The project's speed instrument (`tools/perf.js`) no longer sees photos**, and nothing checks file weights, so
   regressions like point 2 go unnoticed. Established, all deployments.
5. **Offline packs versus a minimal fix** is open: it depends on how often learners practise without signal, which
   nobody has measured; ask before building. Fish launch blocking (plausible, lab only) and per-answer growth
   (**REE-263**) need one real low-end phone.
