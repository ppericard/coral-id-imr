# ReefID as a web application: browser, mobile web and performance

**Perspective:** 04 — Browser, mobile web and performance (independent first-pass review).
**Pinned commit:** `7cbd5460db89b42e5d711f56ca8b098a4241440c` (local checkout `/home/user/reefid-review-7cbd546`).
**Live site observed:** build 1583, static files read as a visitor on 2026-11-26 between 13:07 and 13:45 UTC. Its
`core.js`, `app.js` and `data.json` version hashes equal those of my own deploy build of the pinned commit, so the live
site was serving the pinned commit when I looked.
**Date:** 2026-11-26.
**Author:** one reviewer (Claude, model `claude-fable-5-2`), no helper agents.

**What I could not observe or access**

- **No real phone, no Safari, no Firefox.** Only Chromium (Playwright 1.63, headless) was installed. Everything about
  iOS Safari, Firefox, Samsung Internet, in-app browsers and old Android versions in this report comes from reading the
  code against published compatibility data, and from one Chromium emulation of older CSS engines. None of it was seen
  on a device.
- **No real users and no field data.** The app records its own load times, line speed and browser per visit
  (`sync.js:1800-1819`, `sync.js:1570-1585`), but those records are in the project's sheet, which reviewers cannot read.
- **No real network.** The Philippine mobile network, the GitHub Pages CDN's behaviour on a slow line and Cloudflare
  R2's behaviour under load were not measured. I read response headers of public static files only.
- **The Apps Script and the sheet** were never called (by rule). Sign-in, sync, leaderboards and live mode were not
  exercised; in my browser set-up their host could not be reached at all.
- **A shared machine.** Four CPUs shared with other reviewers; the one-minute load average ranged from 0.2 to 11 during
  my runs (0.1 to 4 during the runs I report). Each timing below states its profile, and CPU-bound numbers should be
  read as orders of magnitude.
- **By the rules of the round** I did not open the project's Linear workspace, its Drive or `docs/reviews/`, and I
  loaded no page of the live site in a browser: nothing was answered, sent or signed in anywhere.

---

## 1. Summary

ReefID is an unusually careful mobile web application for its size. On the things a first-time visitor on a poor line
meets (load order, a bounded first payload, retries, no layout shift, lazy thumbnails, an offline shell, updates that
never interrupt a question) I found decisions that most production teams never reach, each tied to a field
observation. I would keep the foundations: a static site, no framework, hand-ordered loading, and a service worker
written for this app.

The weak points are not in that first minute. They are in what has been added around it since, and in what the project
measures:

1. **Fish data is charged to every player.** The service worker's install downloads `fish.json`, `fish-photos.json`
   and `fish-game.json` (938 KB compressed, 7.2 MB once unpacked) for every visitor, including a coral-only learner. At
   the project's own field line speed that is about a minute and a half of the line, during the first quiz questions
   (§4.2).
2. **The steady state costs more than the first visit.** One coral quiz question moved 276 KB of photos in the
   default "Auto" quality on a normal line, three and a half times the "Saver" figure; two questions weigh about as
   much as every script, stylesheet and data file of the app together. The four photo sizes leave a hole exactly
   where phone screens sit, and outside Saver every photo is fetched twice (§4.3).
3. **"Auto" photo quality cannot follow the line.** Its speed measure cannot see photo downloads (they are
   cross-origin without `Timing-Allow-Origin`) and is kept between visits. In my experiment a phone first used on a
   fast line kept asking for large photos on the field line, and waited 15–46 s for each (§4.3).
4. **Photos are served from Cloudflare's `r2.dev` development address**, which Cloudflare documents as rate-limited,
   uncached and not for production (§4.3).
5. **The fish subject blocks the main thread at every launch**: about 2 s on a fast server core and 7–10 s once
   slowed four to six times, with nothing left to download, and a JavaScript heap more than three times the corals'
   (§4.4). The coral quiz itself is quick: taps answered in about 100 ms at the same slowdown.
6. **No stated browser floor.** The stylesheets need 2023 engines for full fidelity, one unguarded `structuredClone`
   sets a hard floor, and nothing in the repository says which browsers are supported or tests any engine but
   Chromium (§4.6).
7. **The project's own speed tool no longer measures the deployed architecture.** `tools/perf.js` refuses every
   request to the photo host and runs with the browser's HTTP cache off (§4.9).
8. **Unsigned progress on iPhones is exposed to Safari's seven-day storage rule**, which nothing in the project's
   test set-up can exercise (§4.5).

My main structural suggestion (§5) is to change the unit of delivery from "a whole subject as one JSON file" to
**packs**: small per-unit data shards, with an explicit and visible "keep offline" action per subject or level. It fits
the slow-line constraint better than a growing monolith, and it is also the natural shape for other organisations'
content.

---

## 2. Method

**Reading.** `index.html`, `sw.js`, `app.js`, `core.js`, `sync.js`, `manifest.webmanifest`, the three stylesheets,
`docs/spec/loading.md`, `docs/spec/service-worker.md`, `docs/spec/deploy.md`, `tools/perf.js`, `tools/build_site.py`.

**A deploy build of the pinned commit.** I ran the project's own build (`tools/build_site.py`, terser 5.51.4 as pinned
in `pages.yml`) on a `git archive` of the commit, in my scratch folder. All weights and timings below are for that
built copy (minified scripts, the players' curation file), not for the unminified repository files.

**A local server that behaves like the real hosts.** HTTP/2 over TLS, gzip for text, `Cache-Control: max-age=600` and
an ETag, as GitHub Pages sends (observed on the live site), on port 8104. It can shape one line: a bandwidth shared
evenly by the replies in flight, plus a fixed delay before each reply. Photos asked from the R2 host are answered by
the same server from a disk mirror that it fills from the public bucket, with R2's own cache header, so photo bytes
share the shaped line. Two properties differ from the project's tool and matter: the browser's **HTTP cache is on**
(no Playwright request routing, which disables it), and the server's certificate is trusted through a scratch
certificate store instead of certificate errors being ignored. No other host resolves in the test browser.

**Profiles.** Phone emulation 360×740 CSS px, device pixel ratio 2, touch. CPU slowed through the Chrome DevTools
Protocol (`Emulation.setCPUThrottlingRate`).

| Profile | Line | CPU | Where the figures come from |
|---|---|---|---|
| fast | unshaped loopback | 1×, 4×, 6× | CPU cost alone |
| slow 4G | 1.6 Mbit/s, 150 ms | 4× | Lighthouse's mobile preset |
| slow 3G | 400 kbit/s, 400 ms | 6× | the former "Slow 3G" preset, with a low-end CPU |
| field | 86 kbit/s, 400 ms | 4× | the project's field recording (`docs/spec/loading.md:9-11`) |

**Measures.** First and Largest Contentful Paint, layout shifts, long tasks and Event Timing entries, collected by
`PerformanceObserver` in the page; "blocking time" is the sum of long-task time beyond 50 ms each; bytes are what the
server sent. The Core Web Vitals "good" thresholds I compare with are LCP ≤ 2.5 s, INP ≤ 200 ms and CLS ≤ 0.1 at the
75th percentile of real visits ([web.dev](https://web.dev/articles/defining-core-web-vitals-thresholds)). A lab run on
one emulated device is not that percentile.

**Limits of the method.** CPU throttling of Chromium on a server core approximates a slow phone poorly (no thermal
limits, large caches, no slow flash storage). An even split of the line between replies ignores HTTP/2 priorities,
which a real CDN may honour. One run per profile unless stated, so differences under about 20% mean nothing.

Scripts, raw results and screenshots are in
`/tmp/claude-0/-home-user-coral-id-imr/2051dcd0-6436-56fa-ab62-79a52c20cbd3/scratchpad/work/04/` (listed in the
appendix).

---

## 3. The application as delivered

Static files on GitHub Pages, photos on Cloudflare R2, a Google Apps Script for sync. No framework and no bundler; a
deploy step minifies the scripts and stamps content hashes. One page (`index.html`), hash-routed, with a hand-written
loader that brings scripts in five tiers (`index.html:31-65`) and a service worker (`sw.js`) registered after the last
tier, on HTTPS only (`app.js:4438`).

**What the live hosts send** (headers read on 2026-11-26):

| | GitHub Pages (the site) | `pub-…r2.dev` (the photos) |
|---|---|---|
| Protocol seen | HTTP/2 | HTTP/1.1, through this session's proxy, which did negotiate HTTP/2 with GitHub. Not confirmed from a phone. |
| Compression | gzip only: a request accepting only Brotli got the page uncompressed (16.8 KB instead of 5.9 KB) | not applicable (WebP) |
| Caching | `max-age=600` on every file, content-hashed or not | `public, max-age=604800` |
| Edge cache | Fastly (`x-cache`, `x-served-by`) | no `cf-cache-status` header, on two consecutive reads |
| CORS and timing | `access-control-allow-origin: *` | allows the site's origin; no `Timing-Allow-Origin` |

**Weights of the deploy build** (KB). gzip is level 6, close to what GitHub served (`data.json`: 87.0 here, 89.5
live; `fish-game.json`: 714 here, 752 live). Brotli is what a host that supports it would send.

| What | Raw | gzip | Brotli |
|---|---:|---:|---:|
| Tier 1, Home (page, 2 stylesheets, main font, 10 scripts, `data.json`, `curation-play.json`) | 1,995 | 430 | 332 |
| Tier 2, quiz and My progress (5 scripts, 4 JSON files) | 314 | 100 | 84 |
| Tier 3, Learn pages | 58 | 19 | 17 |
| Tier 5, Tools | 119 | 30 | 25 |
| **All tiers** | **2,485** | **579** | **459** |
| Service worker shell, installed for every player (`sw.js:25-89`) | 9,958 | 1,654 | 1,198 |
| … of which `fish.json`, `fish-photos.json`, `fish-game.json` | 7,207 | 938 | 614 |
| Sea slug subject, on demand | 2,217 | 262 | 175 |
| Admin (scripts, styles, `curation.json`) | 3,734 | 782 | 496 |

The whole learner application, Tools prototypes aside, is about 650 KB of minified script, 240 KB in gzip (`core.js`
56, `app.js` 37, `quiz.js` 31, `learn.js` 19, `progress.js` 19, `sync.js` 18, `model.js` 18, the rest small). A
published budget for a JavaScript-driven page on a mid-range phone and a slow link allows about 650 KB of compressed
JavaScript for a five-second first load and 365 KB for three seconds
([Russell, 2024](https://infrequently.org/2024/01/performance-inequality-gap-2024/)). The code is well inside it, and
only about 130 KB of it is needed before Home.
**The data is what is heavy**: `data.json` and `curation-play.json` are 1.38 MB of JSON before Home is complete, and the
fish game file alone is 5.9 MB.

Each photo exists at 240, 480, 960 and 1600 px in WebP. Two samples weighed 5–10 KB, 19–26 KB, 58–68 KB and
135–209 KB. The game data name about 2,070 coral, 25,300 fish and 5,090 sea slug photos.

---

## 4. Findings

### 4.1 The first visit

A new visitor, the welcome tour set aside, who taps Practice as soon as Home shows and answers four questions.
"Since start" counts from the navigation.

| Profile | First paint (FCP) | Home's doors | LCP | Quiz ready (tier 2) | First quiz photo, since start | Blocking time at start | Layout shift |
|---|---:|---:|---:|---:|---:|---:|---:|
| fast, CPU 1× | 0.1 s | 0.3 s | 0.3 s | 0.4 s | 1.2 s | 39 ms | 0 |
| fast, CPU 4× | 0.2 s | 0.8 s | 0.8 s | 1.0 s | 1.7 s | 373 ms | 0.005 |
| slow 4G, CPU 4× | 1.8 s | 2.1 s | 2.0 s | 4.4 s | 7.7 s | 422 ms | 0.005 |
| slow 3G, CPU 6× | 6.2 s | 6.9 s | 6.9 s | 15.7 s | 19.7 s | 632 ms | 0.029 |
| field, CPU 4× | 24.7 s | 27.8 s | 27.8 s | 63 s | 78 s | 398 ms | 0.029 |

**What holds up well.**

- On Lighthouse's mobile preset the page paints in 1.8 s and its largest element at 2.0 s, inside the 2.5 s "good"
  line, with almost no layout shift. Photos carry their dimensions and thumbnails are lazy (66 of 67 images on the
  Genera page), which is why nothing jumps.
- Home appears after 287 KB on the wire, before `data.json` is complete (`app.js` `beforeData`). That is a deliberate
  and effective trick.
- A warm launch with the service worker took 0.9–1.4 s to an interactive Home at CPU 4–6×, whatever the line. An
  offline launch took the same time, and the quiz showed a photo offline.
- Start-up script work is two long tasks of about 280 ms each at CPU 4×. That is over Lighthouse's 200 ms "good" line
  for blocking time, but it is a one-off, and taps in the coral quiz stayed well under the 200 ms INP line at the same
  slowdown (§4.4).

**What I would change.**

1. **The loading screen cannot show while it is needed.** `app.css` (45 KB gzip) and `home.css` are render-blocking
   (`index.html:63-65`), and they share the line with the font, `data.json` and ten script preloads asked in the same
   instant (`index.html:27-54`). On the field profile nothing at all painted for 24.7 s, and Home followed 3 s later.
   The progress bar and the "Slow connection: still loading" line (`index.html:109`), written after a review found
   that a blank page "looked stuck" (`index.html:41-43`), were on screen for 3 of those 28 s. On the slow-3G profile
   the gap was 0.7 s of 6.9.
   Caveat: my server splits the line evenly; a CDN that honours HTTP/2 priorities would deliver the stylesheet
   sooner. The project's own field recording describes every file getting "a sliver of the line" (`index.html:31-32`),
   which suggests the real host did not prioritise then.
   A fix that does not depend on the host: a few hundred bytes of inline style for the loading screen, with the
   stylesheets no longer blocking the first paint. A/B result on the field profile: see the table in §4.2.
2. **`data.json` is downloaded a second time at the second launch.** When a kept copy of the curation exists,
   start-up calls `curRefresh` (`app.js:4549`), and when the curation names a photo that `data.json` lacks
   (`addsMissing`, true at this commit) it fetches `data.json` again without its version (`app.js:4597`). That is a
   different address from the `data.json?v=…` already in the caches, so the whole 87 KB comes again: my server log
   shows a `200` for it on the first warm launch of every profile, and a revalidation at each launch after that. At
   86 kbit/s it is 8 s of the line, at the moment the player wants photos. Asking for the versioned address, or
   skipping the fetch when the page already runs the current version, removes it.
3. **Brotli would cut the first payload by about a fifth** (579 → 459 KB for all tiers, 430 → 332 KB for tier 1).
   GitHub Pages does not offer it (§4.8).

The field profile is repeatable where it is deterministic: over four runs Home came at 27.7–27.8 s, the first paint
at 24.6–24.7 s and the quiz was ready at 63–64 s. The first quiz photo came 72–80 s after the start, depending on
the question drawn.

### 4.2 The service worker's install, and two A/B checks

The worker is registered after the last tier (a good decision: "earlier, its install would share the line",
`app.js:4376-4377`) and then caches its whole shell list (`sw.js:25-89`, `113-122`). With the HTTP cache working as in
a real browser, the install re-uses what the page just fetched and downloads the rest: the two extra fonts, the
Tools prototypes, and **the three fish data files, 938 KB of the roughly 1.1 MB it still needs**. The comment in the
worker still says the whole shell is "about 1 MB" (`sw.js:93`); it is 1.65 MB.

On the field profile the fish files were in flight from 112 s to 215 s after the start in one run and from 117 s to
281 s in a longer one, which is exactly when a new player is answering their first questions. A learner who came for
corals pays for a subject they may never open, on the line that can least afford it. The sea slug subject shows the
alternative already in place: its two data files (262 KB compressed) are not in the shell and arrive when the subject
is first opened.

**A/B 1: the shell without the fish files** (they are then cached at first use, which the worker's fetch handler
already does for any versioned file, `sw.js:255-273`). Field profile, one pair of runs each.

| | As deployed | Without fish files in the shell |
|---|---:|---:|
| 4 questions: install finished at | 215 s, 222 s | 145 s |
| 4 questions: bytes moved by then | 2,209 KB, 2,284 KB | 1,408 KB |
| 14 questions: bytes moved by the end | 2,908 KB | 2,190 KB |
| 14 questions: photo throughput per file | 2.2 KB/s | 3.1 KB/s |
| 14 questions: total wait from Next to photo | 75 s | 65 s |

The byte saving is certain. The effect on waiting is in the expected direction but small in this pair, and the two
runs drew different random questions, so I would not quote the 10 s. The look-ahead absorbs much of the contention,
which is the look-ahead doing its job.

**A/B 2: the loading screen** (§4.1, point 1). Field profile.

| | As deployed | Styles for the loading screen inline, stylesheets not blocking |
|---|---:|---:|
| First paint | 24.6 s | 1.1 s |
| Home's doors | 27.8 s | 27.8 s |

My variant was crude and produced a large layout shift (0.47) when the stylesheet arrived; a real implementation
would reserve the header's box in the inline rules. The point stands: 250 bytes of inline style buy 23 s of visible
progress on the worst line, for no change in when Home arrives.

### 4.3 Photos

Photos are the product, and after the first minute they are nearly all the traffic.

**Bytes per question.** Twenty coral questions in a fresh profile for each setting, phone at 360 px and pixel ratio 2,
unshaped line, counted after the service worker's install. The figures include the three-question look-ahead.

| Photo quality | Files fetched | Photo bytes per question | 100 questions |
|---|---|---:|---:|
| Saver | 45 × 480 px (mean 34 KB) | 77 KB | 8 MB |
| Auto, line judged fast | 43 × 960 px (mean 100 KB) + 36 × 480 px | 276 KB | 28 MB |
| Full | 48 × 1600 px (mean 201 KB) + 49 × 480 px | 553 KB | 55 MB |
| Auto, fish | 34 × 960 px (mean 46 KB) + 37 × 480 px | 109 KB | 11 MB |

Three observations.

1. **The size ladder has a hole where phones are.** The quiz box on a 360 px phone is about 330 CSS px; at the
   capped pixel ratio of 2 it needs about 660 px. `fit` gives the 480 px file up to 520 and the 960 px file from
   there to 1,100 (`app.js:486-495`). So every phone that is not on Saver downloads 960 px to fill 660. A rung at
   about 720 px would hold 56% of the pixels of the 960 px file and serve most phones.
2. **Outside Saver every photo is fetched twice**: the 480 px version as placeholder and blurred backdrop, then the
   larger file. In Auto that placeholder is 22% of the photo bytes. On a line already judged fast it adds nothing the
   eye will see for long; the 240 px thumbnail (5–10 KB) would do the same job.
3. **Auto is three and a half times Saver.** Whether a learner can read corallites as well at 480 px on a phone is
   not something I can judge from here (§6), but the default costs a prepaid-data user 28 MB per hundred questions.

**"Auto" cannot follow the line.** Auto means Saver when the app's own speed measure is under 500 kbit/s
(`app.js:478-485`). That measure adds up `transferSize` over the page's Resource Timing entries (`app.js:443-463`).
Two properties of it combine badly:

- Photos come from another origin (R2), which sends no `Timing-Allow-Origin` header (observed), so the browser
  reports their `transferSize` as zero and the filter drops them. The measure only ever sees the site's own scripts
  and JSON.
- After the first visit those come from the service worker's cache, so there is nothing to measure, and the value
  kept in `localStorage` (`reefid-link`) stays.

I checked both directions with a first visit on one line, then a later launch on another:

| First visit | Later launch | Kept measure | Auto chose | Next → photo, five questions |
|---|---|---:|---|---|
| fast line | field line (86 kbit/s) | 68 Mbit/s, unchanged after 1.6 MB of photos | 960 px (56–188 KB each, plus placeholders) | 15 s, 46 s, 40 s, 22 s, 0 s |
| field line | fast line | 63 kbit/s, unchanged | 480 px | instant |

The first row is the case the project was built for: a Research Assistant who installs the app on the station's Wi-Fi
and opens it in the field. The app keeps asking for files three times too large and the player waits 15–46 s per
photo with a setting called Auto. (The browser's own estimate is no rescue: the project's notes record that it did
not flag the real field link, `docs/spec/loading.md` "Photo quality setting".)

Remedies, any one of which helps: time the photo fetches the app already makes itself (`pump` uses `fetch()`, so it
can clock bytes and time directly); add `Timing-Allow-Origin` once photos are on a domain the project controls; let
a kept measure expire; and fall back to Saver for the session when two photos in a row take longer than a few
seconds.

**The photo host.** `core.js:5708` points at `https://pub-….r2.dev/`. Cloudflare's documentation is explicit that
this address "is intended for non-production traffic", "is rate-limited and should only be used for development
purposes", and that cache, access management and bot protection need a custom domain
([Cloudflare R2, public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/)). Consistent with that,
two consecutive reads of the same photo carried no `cf-cache-status` header. In practice: no edge cache close to
Dauin, a request ceiling that Cloudflare does not publish and that all players share (a class in live mode, for
instance), and a host the project cannot attach headers to. The fallback chain (iNaturalist originals,
`docs/spec/loading.md` "A photo that fails") softens a failure, but it sends players to a third party's servers and
to files of a different size. Connecting a custom domain to the bucket is a configuration change, and it also unlocks
`Timing-Allow-Origin` and long cache lifetimes.

**Smaller points.**

- Photo responses carry `max-age=604800` (one week). File names are stable and a re-crop changes the query
  string (`app.js` `ver`), so they could be cached for a year and marked immutable.
- WebP only. AVIF would probably save a further fifth to a third at equal quality
  ([web.dev](https://web.dev/learn/images/avif)) and is supported by current Chrome, Firefox and Safari. I would not
  put it ahead of the ladder and the host, and fine coral texture is the kind of content where a codec change must be
  judged by eye, by someone who identifies corals.
- The photo cache is capped at 2,500 entries (`sw.js:12-13`). At the roughly 70 KB per entry I saw, that is about
  180 MB on the phone at the cap. That is reasonable, but it is invisible to the player and never stated.

### 4.4 Processor and memory

**The coral quiz is responsive.** Each number is the slowest Event Timing entry of one interaction (tap to next
paint, the quantity INP is built from), over 12 questions on an unshaped line.

| CPU | Answer tap: median / 75th / worst | Next tap: median / 75th / worst | A page change (Genera, sheet, progress, Key) |
|---|---|---|---|
| 1× | 40 / 48 / 64 ms | 56 / 64 / 80 ms | 21–47 ms |
| 4× | 96 / 104 / 136 ms | 88 / 88 / 104 ms | 108–239 ms |
| 6× | 128 / 168 / 208 ms | 120 / 128 / 144 ms | 111–268 ms |

At 4× every tap in the quiz is under the 200 ms "good" line, and at 6× one tap in twelve touched it. Page changes
(wall time until the page is drawn) took up to a quarter of a second. The sea slug quiz was the same (median 80 ms at
4×). The JavaScript heap is 6–7 MB on Home and 9 MB in the coral quiz, which is small.

**The fish subject is another matter.** Its data was already in the service worker's cache in these runs, so this is
processor time, not download.

| CPU | First switch to fish | Longest single task in it | Launch with fish as the subject: blocking time | … until interactive | Heap afterwards |
|---|---:|---:|---:|---:|---:|
| 1× | 1.2 s | 1.0 s | 1.8 s | 2.2 s | 30 MB |
| 4× | 6.0 s | 5.3 s | 7.5 s | 8.3 s | 30 MB |
| 6× | 6.2 s | 5.4 s | 10.5 s | 11.6 s | 30 MB |

A fish learner on a phone a quarter as fast as this server core waits about eight seconds at **every launch**, with
the page unable to respond to a tap for two stretches of 3–4 s, although nothing is being downloaded. (Chromium's
throttle is not linear, as the 4× and 6× columns show; a real phone could be better or worse.) The sea slug switch is
a fifth of that (1.1 s at 4×).

A CPU profile of the switch, mapped through the deploy's source map, puts about 680 ms of the 1× second in `core.js`
and 110 ms in `app.js`, spread over per-photo work: ranking each unit's photos (`easyRank`, `core.js:1503`), photo and
observation identifiers (`treePid`, `core.js:2062`; `treeObs`, `core.js:2114`), a hash per file name (`fHash`,
`core.js:1330`). It is not dominated by `JSON.parse`. The app does this for all 25,300 photo records at each launch,
whichever handful of families the learner has open.

Ways out, cheapest first: have the build tool (`tools/fish_game.py`) write the order and the identifiers it can
compute once, so the phone only reads them; build a unit when it is first needed rather than all at once; move the
parse and build to a Web Worker so the page stays responsive meanwhile; or shard the data (§5), which makes the other
three small.

### 4.5 Offline and storage

**What I saw work.** After one online session the app launched offline in about a second, the quiz showed a photo, and
the Genera page opened with its text and structure. Of that page's 66 photos at most three were available: a photo is
kept only once it has been viewed (`sw.js:1`, `190-236`). After a session of about forty questions across three
subjects the origin held 65 shell entries, about 210 photo entries and 26 MB in all.

**What a learner cannot know.** Nothing tells a player which units will work without signal. The quiz preloads three
questions ahead, so on a boat it will run a few questions and then, by the specification (`docs/spec/loading.md`, "A
photo that fails"), show the "photo missing" tile for anything not seen before; I did not play that far offline. An
explicit download (§5) would turn this from luck into a promise.

**Storage risks, from the code and the browsers' documentation.**

- **Progress lives in `localStorage` until a player signs in.** On iOS, Safari deletes all script-writable storage of
  a site (it names `localStorage`, IndexedDB and service worker registrations and caches) "after seven days of Safari
  use without user interaction on the site"; an app added to the home screen keeps its own counter
  ([WebKit, 2020](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)). A Research Assistant who
  practises in a Safari tab without signing in, then stops for a week or two while still browsing, can come back to
  zero. The app asks for persistent storage (`sync.js:2224`), which WebKit grants "based on heuristics" such as being
  a home screen app ([WebKit, 2023](https://webkit.org/blog/14403/updates-to-storage-policy/)); I do not know whether
  that also exempts a tab from the seven-day rule, and my Chromium run reported the request as not granted. This needs
  one test on an iPhone and, whatever the result, a plain sentence at the place where the app says progress is "saved
  in this browser" (`index.html:101`).
- **A 654,000-character copy of the curation is written to `localStorage`** (`app.js:4305-4321`) and rewritten at
  every launch (`app.js:4594`). It is 96% of what the origin keeps there (684,000 characters after my session).
  Browsers allow about 5 MiB of local storage per origin
  ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)), and
  strings are stored as two bytes per character in most engines, so this one key may already take a quarter of it. The
  fish part of that file is 518,000 characters and grows with curation.
- **A failed write is silent.** `store.set` wraps `setItem` in an empty `catch` (`app.js:372-376`). If the quota is
  ever reached, the same call that fails to save the curation copy also fails to save progress, the answer queue and
  the settings, and nothing tells the player or the owner.
- The copy is also read and parsed synchronously at start-up and compared by two `JSON.stringify` calls of 650 KB
  each on the main thread (`app.js:4595`). With a service worker the same file is already in the shell cache
  (`sw.js:56`), so for most players the `localStorage` copy is redundant.

**What I would do.** Keep the curation copy in the Cache API or IndexedDB, not `localStorage`. Make `store.set` report
a failure once (the app has an event channel for exactly this). Test the seven-day case on a real iPhone. Nudge
unsigned players toward installing or signing in after their first real session, with the reason stated.

### 4.6 Which browsers can run it

**There is no stated floor.** I found no list of supported browsers in the README, the specifications or the rules, no
`@supports` fallback in the stylesheets, and every browser test (`tests/*.smoke.js`, `tools/perf.js`) launches
Chromium only. The app does record each visit's browser family and major version (`sync.js:1570-1585`), so the owner
can see who actually comes; I could not. One trace of non-Chromium visitors is in the tests themselves:
`tests/pages.smoke.js:579` filters out a "Can't find variable: __firefox__" error, which is what Firefox on iOS (a
WebKit browser) injects.

Reading the code against published compatibility data:

| Layer | Newest feature relied on | Needs at least | Effect below that |
|---|---|---|---|
| Script, hard floor | `structuredClone`, unguarded, in the data build (`app.js:926`) | Chrome 98, Safari 15.4, Firefox 94 ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone)) | the data build throws: no app |
| Script, otherwise | `??` in 8 places; no optional chaining, no newer array methods; `requestIdleCallback`, `CompressionStream`, `Intl.Segmenter`, the Network Information API are all feature-tested | Chrome 80, Safari 13.1 | — |
| Styles | `color-mix()` in 97 declarations | Chrome 111, Safari 16.2, Firefox 113 ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/color-mix)) | those declarations are dropped |
| Styles | `:has()` in 41 rules | Chrome 105, Safari 15.4, Firefox 121 | those rules are dropped |
| Styles | `@container` in 18 rules, `subgrid` in 2 | Chrome 105 / 117, Safari 16 | those rules are dropped |

So the script is conservative (commendably so: it would run on a 2022 browser), and the stylesheets set the real
floor at **Chrome 117, Safari 16.2, Firefox 121**, roughly "a browser updated since late 2023".

Who falls under it? On Android, Chrome updates itself as long as the system is supported; Chrome 139 raised the
minimum to Android 10, and phones on Android 8 and 9 stay on Chrome 138
([9to5Google, 2025](https://9to5google.com/2025/06/26/google-chrome-android-versions-no-longer-supported-2025/)), which
is above every feature in the table. The exposed group is **iPhones that cannot go past iOS 15** (iPhone 6s, 7 and the
first SE) and any phone whose browser is frozen. In the Philippines Chrome has about 88% of mobile browsing and Safari
about 10% ([StatCounter, mid-2026](https://gs.statcounter.com/browser-market-share/mobile/philippines)); a cohort of
visiting Research Assistants may well carry more iPhones than that.

**How it degrades.** I renamed `color-mix(`, `@container`, `subgrid` and the dynamic viewport units in a copy of the
stylesheets so that Chromium drops them as an older engine would, and compared 11 pages at 360 px. No page broke and no
page overflowed. Home's photo band fell from two rows to one; cards and overlays lost their tint and the dimmed
backdrop behind a card disappeared (the fish start card then floats on the page). Usable, visibly less finished. This
is an emulation in a current engine, not an old browser, and it did not cover `:has()`.

**iOS details from the code.**

- The typed-answer field is deliberately 1.1 rem, with the comment "16 px or more: iOS does not zoom into the field"
  (`app.css:2489`). The **sign-in fields** inherit the body size (`app.css:3400-3401`) and measured 14 px, so Safari on
  iPhone will zoom the page when a player taps the name or code field, and will not zoom back.
- "Auto" quality has no browser hint on Safari or Firefox (no Network Information API) and depends entirely on the
  app's own measure, which is the one that cannot see photos (§4.3).
- Install on iOS is by instructions (`install.js`), as it must be. Whether progress survives outside an installed app
  is §4.5.

**What I would do.** Write the floor down (one line in the README and in the privacy or help text). Guard
`structuredClone` (a JSON round trip is enough for that plain data). Read the browser versions already logged before
deciding whether `color-mix()` deserves fallbacks: if no visit in three months is below the floor, nothing more is
needed. Add WebKit to one smoke test: Playwright ships a WebKit build, and the app has never been run in anything but
Chromium by its own tests.

### 4.7 Layout and touch on small screens

I audited 11 pages (Home, quiz, Genera, a sheet, My progress, the Coral ID Key, Tools, the leaderboard, and fish Home,
quiz and families) at 320×568, 360×740 and 740×360 (landscape).

- **No sideways scroll on any page at any size**, including 320 px.
- **Text**: nothing under 12 px; sizes are in `rem`, so the browser's font-size setting is respected. Zoom is not
  disabled in the viewport tag (`index.html:8`).
- **The quiz fits one screen** at 360×740: photo, question and answers without scrolling, answers about 48 px tall,
  within thumb reach above the tab bar.
- **Back behaves like an app**: Back from a sheet returned to the list at the same scroll position (3,646 → 3,645 px);
  five answered questions added no history entries; the enlarged photo closed on Back without leaving the quiz.
- **DOM size is small**: at most 1,213 elements (the fish families list).
  [Lighthouse](https://developer.chrome.com/docs/lighthouse/performance/dom-size) starts warning at about 800 body
  elements and flags 1,400; these pages render in one long task of 80–240 ms at CPU 4×.
- **Touch targets**: the header's round buttons are 36×36 px, the subject switch 34×30, the mode tabs 30 px tall. All
  pass WCAG 2.2's minimum (24 px, [SC 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)) and
  all are under the 44–48 px that Apple's and Android's guidelines and WCAG's enhanced criterion ask for. In a boat or
  with wet fingers that margin matters more than at a desk; whether it causes mis-taps is a question for observation.
- **Theme**: light or dark is a setting; the app does not follow the system's dark mode (`prefers-color-scheme` is not
  used). For outdoor use a light default is defensible.
- **Larger text**: with the root font at 130% and at 160% on a 320 px screen, Home, the quiz, a sheet and My progress
  still had no sideways scroll.

### 4.8 Hosting

GitHub Pages is free, reliable and, for the page itself, adequate. What it cannot do:

- **No Brotli** (observed), which would save 20–27% of every text file.
- **One cache rule for everything**: ten minutes. Content-hashed files cannot be marked immutable, so a browser
  without the service worker (an in-app browser, a private window) revalidates about 25 files at each launch more than
  ten minutes after the last.
- **No response headers of the owner's choosing**: the Content Security Policy has to live in a `<meta>` tag, and
  headers such as `Timing-Allow-Origin` cannot be added.
- **Limits**: a published site of at most 1 GB and a soft limit of 100 GB of traffic a month
  ([GitHub Docs](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)). The built
  site is 53 MB today (source maps and the admin included), and the photos are elsewhere, so neither limit is near.
  The live site also serves the repository's root documents (`AGENTS.md` and `README.md` both answered 200): they are
  public on GitHub anyway, so this is tidiness, not exposure.

The planned move to a domain of its own (ROADMAP `docs/ROADMAP.md:107`) is the moment to fix all four at once: one
domain in front of both the site and the photo bucket gives Brotli, long-lived caching for hashed files, an edge cache
for photos, and same-origin photos (no CORS mode in the service worker, no blind spot in the line measure). It is also
a risk to plan for: **a new origin starts with empty storage**. Every installed app, every offline photo and every
unsigned player's progress stays behind on the old address. The service worker comment already anticipates the photo
cache (`sw.js:8-11`); unsigned progress needs the same thought (a hand-over page on the old origin that exports to the
new one, or a prompt to sign in before the move).

### 4.9 How the project measures speed

The project has two instruments, and both are worth keeping.

- **Real visits.** Each visit sends one `load` record: time to the first page, to the quiz and to its first photo, the
  measured line speed, bytes, whether the service worker served it, whether Saver was on, screen width, installed or
  not (`sync.js:1800-1819`). This is the right kind of evidence and more than most small projects collect. It lacks
  the three numbers browsers standardise (LCP, INP, CLS), the JS heap or device memory, and the operating system
  version, which is what decides the browser version on iPhones.
- **`tools/perf.js`**, a lab run over network and CPU profiles, with a careful model of the field line. At this
  commit it has drifted from the deployed architecture in three ways:
  1. It refuses every request that does not go to its own server (`tools/perf.js:148-151`, `254`). Photos now come
     from R2 (`core.js:5708`), so the photo requests it is meant to time are refused. I ran it once at this commit
     (`FIELD=phone:quiz FIELD_KBIT=1600 node tools/perf.js field`): it printed `first quiz photo +never after the
     click` and listed iNaturalist addresses as the question's photo files. The R2 request was refused, the app fell
     back to the photo's online original, and that was refused too.
  2. Playwright request routing switches the browser's HTTP cache off
     ([Playwright docs](https://playwright.dev/docs/api/class-browsercontext#browser-context-route): "Enabling routing
     disables http cache"). The service worker's install then downloads again the files the page fetched seconds
     earlier, which no real browser does within the ten-minute cache window. In my first runs, made the same way, the
     install re-fetched `core.js`, `app.js`, `quiz.js`, `learn.js` and `data.json`; with the cache on it did not.
  3. It serves the repository's unminified files, about two and a half times the script bytes of the deployed build
     (for example `core.js` 148 KB gzip against 56 KB).
  It is also not run by CI (its own header says so), and I found no weight budget anywhere in the tests. The data
  files are written by a bot on every curation publish (`docs/spec/deploy.md`), so they can grow without any check
  noticing: `fish-game.json` alone is already 43% of the compressed shell.

**What I would do.** Point `perf.js` at the built copy, answer R2 from a local mirror as I did, and drop request
routing so the cache behaves. Add a weight check to the deploy's own summary (it already prints a size table): fail or
warn when tier 1, the shell or any single file grows past a stated number. Add LCP, INP and CLS to the `load` record
(three `PerformanceObserver` callbacks, no library needed).

### 4.10 The administration page

Brief, since it has one user. `admin.html?demo` at 360 px had no sideways scroll and a small page (618 elements). Its
first load moved 3.6 MB in 60 requests (compressed: `data/fish-cand.json` 767 KB, `fish-game.json` 714 KB,
`data/suggest.json` 471 KB, `curation.json` 450 KB), spent 1.2 s in long tasks with no CPU slowdown at all, and held a
43 MB heap. For one owner on a good phone and a good line that is acceptable. On a field line it is several minutes,
which matters only if curation is ever to be done from the field.

---

## 5. A different unit of delivery: packs

The loading design treats **scripts** with great care (five tiers, ordered, retried) and **content** as a few whole
files. That was right when content meant a few dozen coral genera. It is no longer the shape of the product: the fish subject
is 25,300 photo records in one 5.9 MB file, sea slugs add 1.9 MB, and the stated direction is more organisations and an
open edition, which means more subjects, regions and lists.

The engine already thinks in small units that open one after another (circles, levels, units). Delivery should follow
the same grain:

- **Per-unit shards.** One small file per family or level (the photo records of that unit, in a compact columnar
  form: the credit strings alone are 1.2 MB of `fish-game.json`, mostly repeats). A new fish learner then needs a few
  tens of kilobytes to start instead of 938 KB, the main thread builds only the units in play, and a curation publish
  changes the shards it touched instead of invalidating one 714 KB file for everyone.
- **A manifest per pack** (subject × organisation × region): the list of shards with their hashes. This is the
  object another organisation would supply, and the object a "what's new" check compares.
- **An explicit offline action.** Today a photo is kept offline once it has been seen, up to 2,500 entries
  (`sw.js:12-13`), and a learner cannot know what will work on the boat. A button such as "Keep this level offline",
  with its size and a progress bar, is honest, testable and what comparable field tools do: Merlin Bird ID ships its content as regional
  "bird packs" the user downloads and can remove
  ([Cornell Lab help](https://support.ebird.org/en/support/solutions/articles/48000966223)), and Kolibri distributes
  "channels" that are imported while online and used offline
  ([Learning Equality FAQ](https://learningequality.org/community_faq/)).

What this costs: the build (`tools/fish_game.py` and its siblings) writes many files instead of one; the app's
`treeLoad` becomes incremental; version stamps move from per-file query strings to the manifest. It does not need a
framework, a bundler or a server. I would not rebuild anything else.

Two smaller structural points:

- **Do the heavy build off the main thread or ahead of time.** Whatever stays large should be ranked and indexed by
  the build tool, or parsed and built in a Web Worker, so that the page stays responsive while it happens.
- **Move bulky state out of `localStorage`.** It is synchronous, small and silent on failure (§4.5). IndexedDB or the
  Cache API is the place for a 650 KB document.

---

## 6. Keep, change, check

**Keep**

- Static hosting, no framework, no bundler, a deploy that minifies and stamps hashes. The whole app is 240 KB of
  compressed script and paints in under 2 s on the Lighthouse mobile preset.
- The tiered loader, Home before the data, dimensioned and lazy images, the three-question look-ahead, the photo
  fallback chain, the separate photo cache that survives deploys, and updates that wait for a calm moment.
- Recording real load times per visit.

**Change, in the order I would do it**

| # | Change | Why | Effort |
|---|---|---|---|
| 1 | Take the fish (and any future subject's) data out of the service worker's install list; cache it at first use | 938 KB, about 87 s of the field line's whole capacity, spent during every new learner's first questions (§4.2) | minutes |
| 2 | Serve photos from a custom domain on the bucket, not `r2.dev` | documented as rate-limited, uncached, not for production (§4.3) | an hour, plus DNS |
| 3 | Make "Auto" quality measure photos and forget stale measures | wrong photo size after a change of line, shown by experiment (§4.3) | small |
| 4 | Fetch the versioned `data.json` in `curRefresh` | 87 KB downloaded twice (§4.1) | minutes |
| 5 | Inline the loading screen's styles | a blank page for the whole wait on the slowest line (§4.1) | small |
| 6 | Add a photo size near 720 px, and use the 240 px thumbnail as placeholder when a larger file follows | by pixel count, roughly a third to a half fewer photo bytes per question on phones in Auto; an estimate, not measured (§4.3) | medium (re-encode, upload) |
| 7 | Precompute, defer or shard the fish data so a launch does not block for seconds | 7.5 s of blocked main thread at CPU 4× on every fish launch (§4.4) | medium to large (§5) |
| 8 | State a browser floor, guard `structuredClone`, 16 px sign-in fields, one WebKit smoke | §4.6 | small |
| 9 | Repair `tools/perf.js`; add a weight check to the deploy | the instrument no longer sees photos (§4.9) | small |
| 10 | Move the curation copy out of `localStorage`; report a failed save | §4.5 | small |

**Check with people and devices** (none of this can be settled from a desk)

- **On two or three real phones** of the kind Research Assistants own, including one iPhone and one sub-$150
  Android: a fish launch (is the freeze 2 s or 8 s?), the sign-in zoom on iOS, tap accuracy on the 36 px header
  buttons, and memory pressure with a 30 MB heap next to other apps.
- **Safari's seven-day rule**: use the app unsigned in Safari on an iPhone, do not open it for eight days while using
  Safari for other things, and see whether progress is still there (§4.5).
- **Does photo size change learning?** Saver shows 480 px files on screens that can show more. Whether fine
  characters (corallites, fin rays) are still readable at that size, and whether accuracy differs between Saver and
  full-size visits, is a learning question. The `load` record already carries the Saver flag; the answers log could be
  compared across it.
- **What lines do learners really have?** The logged line speeds would say how many visits sit between 86 kbit/s and
  the 500 kbit/s threshold, which is the range where today's choices matter most. In the national figures the
  Philippines market is dominated by entry-level Android phones
  ([Omdia via TelecomLead, Q2 2026](https://telecomlead.com/smart-phone/philippines-smartphone-market-q2-2026-transsion-leads-with-33-as-xiaomi-surges-and-honor-challenges-oppo-127491)),
  but a research station's volunteers are not the national average.
- **Do learners know what works offline?** Ask three of them, before a boat day, which pages they expect to open
  without signal.

---

## 7. Uncertainties

- Every timing with a CPU multiplier is Chromium on a shared server core. The ratios between variants (with and
  without the fish files, Auto against Saver) are more trustworthy than the absolute seconds.
- My shaped line splits bandwidth evenly between replies. If GitHub's CDN honours HTTP/2 priorities on a slow line,
  the stylesheet arrives earlier than in my field run and the blank period is shorter than 25 s.
- I saw the `r2.dev` host answer over HTTP/1.1 and without a cache-status header through this session's proxy. That
  is consistent with Cloudflare's documentation but is one observation from one place.
- The older-engine emulation shows what dropped declarations do; it cannot show layout bugs specific to Safari.
- WebKit's seven-day rule is quoted from its 2020 announcement and its 2023 storage post. How today's iOS applies it
  to a site that has asked for persistent storage is exactly what a device test must settle.
- I did not exercise sign-in, sync, the leaderboard or live mode, so their cost on a phone is not covered. Nor did I
  drive the fish quiz's "Find the X" format reliably; fish interaction timings are therefore not reported.
- One run per profile in most cases.

---

## 8. Sources

External

- Core Web Vitals thresholds: <https://web.dev/articles/defining-core-web-vitals-thresholds>
- A. Russell, "The Performance Inequality Gap, 2024": <https://infrequently.org/2024/01/performance-inequality-gap-2024/>
- Cloudflare R2, public buckets (the `r2.dev` address): <https://developers.cloudflare.com/r2/buckets/public-buckets/>
- GitHub Pages limits: <https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits>
- WebKit, "Full Third-Party Cookie Blocking and More" (the seven-day cap on script-writable storage):
  <https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/>
- WebKit, "Updates to Storage Policy" (quotas, eviction, persistence): <https://webkit.org/blog/14403/updates-to-storage-policy/>
- MDN, storage quotas and eviction criteria:
  <https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria>
- MDN, `structuredClone`: <https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone>; `color-mix()`:
  <https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/color-mix>
- WCAG 2.2, target size (minimum): <https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html>
- Lighthouse, DOM size audit: <https://developer.chrome.com/docs/lighthouse/performance/dom-size>
- web.dev, AVIF: <https://web.dev/learn/images/avif>
- Playwright, `browserContext.route` (routing disables the HTTP cache):
  <https://playwright.dev/docs/api/class-browsercontext#browser-context-route>
- Chrome's Android version support: <https://9to5google.com/2025/06/26/google-chrome-android-versions-no-longer-supported-2025/>
- StatCounter, mobile browser share, Philippines: <https://gs.statcounter.com/browser-market-share/mobile/philippines>
- Philippines smartphone shipments, Q2 2026 (Omdia, reported by TelecomLead):
  <https://telecomlead.com/smart-phone/philippines-smartphone-market-q2-2026-transsion-leads-with-33-as-xiaomi-surges-and-honor-challenges-oppo-127491>
- Merlin Bird ID, bird packs: <https://support.ebird.org/en/support/solutions/articles/48000966223>
- Kolibri (Learning Equality), FAQ: <https://learningequality.org/community_faq/>

Project evidence cited (all at the pinned commit): `index.html:8, 27-65, 109`; `sw.js:8-13, 25-89, 93, 113-122,
239-273`; `app.js:372-376, 443-463, 478-485, 926, 4305-4321, 4438, 4549, 4588-4606`; `core.js:1316-1503, 2062-2262,
5704-5708`; `sync.js:1570-1585, 1800-1819, 2224`; `app.css:2489, 3400-3401`; `tools/perf.js:1-16, 142-151, 254`;
`docs/spec/loading.md:9-11`; `docs/spec/service-worker.md`; `docs/spec/deploy.md`; `docs/ROADMAP.md:107`.

---

## Appendix: scripts and raw results

All in `/tmp/claude-0/-home-user-coral-id-imr/2051dcd0-6436-56fa-ab62-79a52c20cbd3/scratchpad/work/04/`.

| File | What it is |
|---|---|
| `staged/` | the deploy build of the pinned commit (`tools/build_site.py`); `build.md` is its printed summary |
| `nofish/`, `bootcss/`, `legacy/` | A/B copies: the shell without the fish files; the loading-screen variant; the older-engine stylesheet emulation (`prep_*.py` say exactly what each changes) |
| `server.js`, `lib.js`, `setup_cert.sh` | the test server (HTTP/2, gzip, shaped line, R2 mirror) and the browser set-up |
| `inventory.js` → `inventory.txt` | weights per tier, raw, gzip and Brotli |
| `live_headers.sh`, `r2_headers.sh`, `r2_proto.sh` → `.txt` | headers of the live site and of the photo host |
| `firstvisit.js` → `results-firstvisit.jsonl` | first visit, warm and offline launches, per profile |
| `interact.js` → `results-interact.jsonl` | interactions, subject switches, heap, storage, per CPU rate |
| `bytes.js` → `results-bytes.jsonl` | photo bytes per question by quality setting |
| `adapt.js` → `results-adapt.jsonl` | the line changing between two visits |
| `layout.js` → `results-layout.jsonl`, `shots/` | layout audit and screenshots |
| `misc.js` → `misc.log` (first, partial run), `batch_bytes.log` (complete run) | Back, history, the photo viewer, form fields, larger text, the admin demo |
| `batch1.log`, `batch2.log`, `batch3.log` | the printed measures of each run, in order |
| `live_extra.sh` | the read of `AGENTS.md`, `README.md` and a source map on the live site |
| `featscan.py` → `featscan.txt` | counts of newer platform features in the player files |
| `profile.js`, `mapcols.js` | CPU profile of the fish switch, mapped through the source map |
| `datastats.py` | shape and weight of the data files |
| `project-perf-field.log` | one run of the project's own `tools/perf.js field` |

Screenshots described in the text: `shots/01-home-new.png` (the welcome tour over Home, 360 px);
`shots/cur-w320-home.png` and `shots/cur-w360-home.png` (Home, no overflow at 320 px); `shots/misc-quiz.png` (a quiz
question fitting one 360×740 screen); `shots/legacy-w360-home.png` and `shots/legacy-w360-fish-quiz.png` against
`shots/cur-w360-…` (the older-engine emulation: one-row photo band, no card tint or backdrop).
