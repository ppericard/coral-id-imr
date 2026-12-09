# Photos: which photo where, the files and R2, the coral candidates

Which coral photos each context shows, where every photo file lives (Cloudflare R2, the repository's `img/`), how the
app falls back when R2 fails, the coral photo sources, and the Candidate photos workflow that downloads Pierre's choices
and refills the candidate lists. This is the specification of what the code does now; why each part was decided is in
[docs/decisions/](../decisions/README.md) and the PRs. The photo rules are P1-P6 ([rules/photos.md](../rules/photos.md));
the coral records, the curation and the photo rights in [data.md](data.md); the fish photos in
[fish-photos.md](fish-photos.md); the sizes the app picks and a photo that fails in [loading.md](loading.md).

## Photos per context (`applySlots`, `CAP`)

Per genus and view, from the field photos and the IMR lecture photos (`data.json` `course`), never a photo with several
corals, never a coral skeleton (`skel`, rule P6: `applyCuration` has dropped it from every list before):

- **Order**: Pierre's pins (`feat`), then Claude's suggestions (`picks.json`), then every photo by quality, whoever took
  it (rule P1: no source priority, IMR lecture photos and Pierre's own included); at equal quality `core.js` `easyRank`'s
  ties: an open licence before CC BY-NC for the featured, sheet and Key photos (`rightsRank`,
  [data.md › Photo rights](data.md#photo-rights); the game list reads no licence), then a fixed hash of the file name
  (`data.json`'s lists put Pierre's own photos first, so their order never decides); Poor last (an IMR photo is never
  rated Poor automatically: it is always evaluated). The view's own list (`views`) follows: the featured photos, then
  the rest in that order.
- **Sheet**: the 3 featured and the next ones, 6 in all (`CAP.feat`, `CAP.sheet`).
- **Games** (`game`, one list per view): every field and IMR lecture photo kept, never `use: 'ref'`; the featured game
  photos first, then the others by quality, Poor last. No cap: newly validated candidates come into the games. The
  players' answers rate every photo (`photoDiff`, the online calibration `CAL`); a new photo starts with no prior
  difficulty, and none weighs more in the draw for who took it (`model.js` `photoSet`). `gamePics()` reads the list.
- **The card's photo** (`app.js` `cover`, the admin's `coverOf`): Pierre's pick (`coverP`), else `data.json`'s
  (`tools/covers.txt`), else the first featured Closer photo (a lecture photo included), else the view's first photo.
- **Coral ID Key** (`idkey`): the featured photos and up to 5 more in the same order (`core.js` `CAP.inat`), a different
  observation each first, variety on purpose. The book path's box tiles show a drawing of each box's criterion, never
  photos (`proto/idkey.js` `BOXART`; [DESIGN.md](../DESIGN.md) "Lab drawings"); a box with no drawing whose genera
  are in no other box (the non-hard-coral group, the elongate free-living discs) shows those genera's covers. Once a
  growth form is picked (a Coral Finder box or an IMR form), each genus card in Mix leads with a photo tagged with that
  form (`formCover()` in `proto/idkey.js`: `formPhotos` / `imrFormPhotos`, in the game lists' order, colony view first,
  whoever took them); the cover stays when it already shows the form, and a genus with no photo of that form keeps its
  cover.

**An IMR lecture photo is never drawn larger than its own pixels** (the full file in CSS pixels; Pierre, 2026-11-18, "C12
A+D"; [record](../decisions/2026-11-20-lecture-photos-never-upscaled.md)). The genus sheet, its strips and the
enlarged view never exceed it; the quiz stage's and the Look-alikes' tolerance for a small photo (`LOWRES`, 1.15x)
does not apply to a figure marked `data-imr` (`quiz.js` `upMax`), and a lecture photo in the side-by-side quiz stage on a
phone is shown whole, not filled. `tests/pages.smoke.js` part `noupscale` checks it at 390 and 1280 px.

## Served from Cloudflare R2

Every address of a site photo is `PHOTO_BASE` + `img/<f>…webp`, `PHOTO_BASE` in `core.js` (the bucket
`https://pub-934250f83b884a4f890497f2027ce251.r2.dev/` that `tools/r2_sync.sh` copies `img/` to, same paths,
`Cache-Control: public, max-age=604800`). It is the one switch: `''` sends the app, the admin and the Coral ID Key to the
site's `img/` for the photos with no online original and to their online original for the others, crops drawn (`AWAY`
true from the start in `app.js` and `admin.js`: the site has no copy of those). The addresses are built by `app.js`
`photoUrl()` / `loc()` (also `srcset`, `thumb`, Home's ReefCloud art) and `admin.js` `img()`; `ownPhoto()` tells a site
photo (on R2 or the site) from an iNaturalist one, and `resized()` keeps the base.

**Fallback**: an `<img>` whose R2 file fails is asked from R2 once more 800 ms later (`core.js` `photoRetry`, for a
passing error; under the service worker the worker does that retry), then moves to the photo's **online original** when
it has one (`src` in `data.json` / `data/cand.json` / `fish-photos.json` / `fish-game.json`: iNaturalist, Pierre's own
iNaturalist photos, FishBase), at a light size, never the original file: iNaturalist `small` (240 px) for our 240 px
file, `medium` (500 px) for 480 px, `large` (1024 px) for 960 and 1600 px, FishBase's one file as it is (`core.js`
`photoOnline`). A photo with none (the 34 untraced IMR lecture photos, the page art) moves to the same file on the site's `img/`; the 86 lecture photos traced to Corals of the World have one (`src`: the picture on coralsoftheworld.org, one file, shown as it is, its crop and turn from `cr` and `ro`).
`photoFallback` rewrites `src`, `srcset`, `data-lo` and the game backdrop's inline style through `photoAway`, which finds
the photo's record by the file name in the address (`photoFileOf`) in an index of every photo record (`photoIndex`).
Both act only on an R2 address, told by parsing it as a URL (`photoOnR2`: its origin is `PHOTO_BASE`'s, compared
whole; `photoHasR2` tests each address of a `srcset` or style so): an address that only names R2 in its path, query or
user part, or a look-alike host, is left alone. `photoFail` in `app.js` is a capture listener on `document`, before
every other; the admin has the same.

- Without a service worker, that photo falls back on its own, and its file is not asked from R2 again on the page
  (`R2MISS`). Once **3 different photos** (`app.js` `R2_OUT`) failed so in a row, no photo loaded from R2 in between
  (`r2Failed`, `r2Loaded`; a photo's sizes and Find the X tile count as one), `R2` turns false and `AWAY` true for the
  rest of the visit, so the next photos go there directly (`loc()`, `resized()`; the quiz preloads, which are no page
  elements, count and follow the same way in `pump()`; the admin has the same rule, the same text in `admin.js`, kept
  equal by `tests/r2out.test.js`). One missing file or one passing error leaves the other photos on
  R2 ([decision](../decisions/2026-11-21-r2-given-up-after-three.md)).
- Under the service worker both stay as they are: the worker keeps photos offline under their R2 address and fails at
  once while R2 is out, each photo falls back on its own, and its 480 px step (`data-lo`) and backdrop stay on R2, where
  an offline copy may be.
- The usual retries ([loading.md › A photo that fails](loading.md#a-photo-that-fails)) then apply to the new address.

**Crops**: the site's files have Pierre's crop baked in (`cr`, `tools/fetch_approved.py`); the original has not. Once a
photo falls back, every `<img>` added or given a new `src` is watched (`cropWatch`, a `MutationObserver`, only from the
first fallback on), and a cropped photo shown from its original gets the crop drawn with `object-view-box` (`core.js`
`photoCropOf`, as the admin's crop preview); a browser without `object-view-box` (Safari, Firefox) shows the whole photo.

**Rotations**: the files have Pierre's rotation baked in too (`ro`, "Photo rotation" in the admin); the original has
not, so the app makes the file's picture itself. From the first fallback on, the same watch finds every element using a
turned photo's original (`app.js` `turnSet`: an `<img>`'s `src`, `srcset` and `data-lo`, an inline style's `url()`, so
the game's backdrop `--qbg` and the lightbox's placeholder) and gives it the original cut and turned in a canvas as the
workflow does (`turnPlan`, `turnJob`: a `blob:` address, one per address for the visit, the crop baked in, so no
`object-view-box`); every page then shows it at its file's shape with no layout of its own (the quiz's fit, the lightbox
at actual size and its labels, the sheet tiles). Meanwhile the element shows none of the original. A picture that cannot
be made (FishBase sends no CORS header, so its canvas is tainted; a failed download) is given up at once: a game photo or
a card's becomes the "photo missing" tile through the usual error listeners, another photo is hidden; never a photo the
wrong way up. The admin's fallback draws it: its error handler gives the photo its published rotation (`admin.js`
`photoRoOf`, the record found as `photoCropOf` finds its crop) as `data-rot`, which `rotFit` turns once the original has
loaded.

The CSP of `index.html` allows the originals' hosts (`tests/csp.test.js` checks every host in the data;
[site.md › Security model](site.md#security-model)).

## Where the files are

- **On R2 only**: every downloaded photo with an online original (`src` and no `r`: `tools/photos.py` `online()`), its
  fallback being that original.
- **The Corals of the World originals of the IMR lecture photos** (86; Pierre, 2026-11-18, "C12 A+D", [record](../decisions/2026-11-20-lecture-originals.md)):
  on R2 only, under the screenshot's own file name (curation and the players' records keep their key), cut and turned as
  the lecture framed the picture (`tools/instances/imr/imr_frames.json`, found by matching the screenshot to the original: `cr`, `ro`,
  and the cut's pixel size, which `tools/fetch_imr_originals.py` checks). `tools/apply_imr_originals.py` writes `src`,
  `cr`, `ro`, `ar` and `iv` on their `course` records (credit `a`, `pg` unchanged); `reefid-originals.yml` runs the fetch tool
  (one request every 2 s, `www.coralsoftheworld.org` only) and uploads. The credit stays "<photographer> / Corals of the
  World" with the species page (rule P5); `imr: true` and their `nc` rights class are unchanged. The 34 lecture photos with no
  source found stay in play as "IMR", untouched (Pierre, 2026-11-20). **The admin's Crop on one of the 86**
  ([record](../decisions/2026-11-21-lecture-crop.md)): its editor opens on the lecture's framing and writes the usual
  `curation.json` `crop` entry, `[0, 0, 1, 1]` for Full photo (always an entry: the framing it replaces is a crop), with its
  rotation from `rot` alone (an absent entry is no turn, the lecture's own turn included). The framing in force is one rule
  in two languages: `autosort.js` `lectureFrame` (the admin) and `tools/photos.py` `lecture_frame` (the workflows), a
  crop entry else `cr`, `ro`. `tools/fetch_approved.py` remakes a lecture photo's files from its original when that framing
  differs from the record's `cr`, `ro` (`photos.stale`), through `fetch_imr_originals.make` (the same host, pacing and size
  check), and records what they were made with, so `apply_imr_originals.py` leaves an applied record alone and
  `fetch_imr_originals.py` never puts the lecture's framing back over his crop.
- **In git** (`img/`): only the photos with no other backup: the IMR lecture photos with no online original (34), the page art and the old candidate
  files that only `curation.json` names. No Coral Finder book crop (copyrighted).
- **What keeps it so**: `tools/fetch_approved.py` writes the photos it downloads to `r2-upload/` (gitignored, never
  `img/`) and sets their `ar`, and `approved-photos.yml` uploads that folder (`tools/r2_sync.sh r2-upload`) before it
  commits `data.json`, so `data.json` never marks downloaded a photo R2 lacks. `tools/photos.py --check` (CI) fails on a
  photo with an online original back in `img/` and on a missing file of a photo with none. `tools/r2_move.py` moves files
  out of `img/` once each is found on R2 byte for byte (R2's ETag is the file's MD5).
- **A tool that reads a photo's pixels** opens `photos.path(f, size)` (the file in `img/`, else a copy from R2 kept in
  `tools/.cache/r2/`: `photo_quality.py`, `photo_metrics.py`, `find_dups.py`, `apply_multi.py`; `judging_manifest.py`
  gives the R2 address). The smokes answer R2 and iNaturalist from the local files, an R2-only photo with a stand-in of
  the same size (`tests/photostub.js`).
- **Sizes**: WebP, four sizes on the long side: 1600 px `img/<f>.webp`, 960 px `img/<f>-m.webp`, 480 px
  `img/<f>-s.webp`, 240 px `img/<f>-t.webp` (`tools/photos.py`: `save()` for every tool that writes photos;
  `python3 tools/photos.py` fills the missing smaller files; `--check` in CI). No Git LFS. Typical sizes: 1600 px about
  140 KB, 960 px about 70 KB, 480 px about 30 KB, 240 px about 10 KB.

## Uploading to R2

`photos-r2.yml` (a push to `main` changing `img/`) and the `r2` job of `approved-photos.yml`, in the concurrency group
`photos-r2`, copy `img/` to the bucket (its public address above, CORS for the site and localhost) with
`tools/r2_sync.sh`: rclone, the official release pinned to one version in the script and checked against its SHA-256
before it runs (never the runner's apt package), and an R2 API token limited to that bucket (Object Read & Write), from
the repository's secrets; files are compared by checksum. **Nothing is ever deleted from the bucket** (`rclone copy`: a
sync from `img/` would wipe the R2-only photos), and the run then checks the bucket holds the four files of every
R2-only photo (`photos.py --r2-list`), failing otherwise. The `photos` job of `approved-photos.yml` uploads the photos
`tools/fetch_approved.py` downloaded (`tools/r2_sync.sh r2-upload`, which fails without the secrets) before it makes its
commit (pushed by `photos-push`).

## Listing the unused R2 files

Pierre said the files nothing uses any more can go from the bucket (2026-11-21 05:40, with the list shown to him
first). Agents cannot list R2 (the keys live in GitHub Actions only), so `r2-unused.yml` (by hand, `contents: read`)
runs `tools/r2_list.sh` (rclone `lsjson` of the whole bucket) and `tools/r2_unused.py`, and uploads the artifact
`r2-unused`: the report (totals, per prefix, the unused, the doubtful with why, a check that every wanted file is
there), the unused list and the doubtful list (tab-separated: object, bytes, reason), the figures (JSON) and the
listing. It deletes nothing and cannot.

An object is **used** when it is one of the files `tools/r2_sync.sh` wants (the four sizes of each photo that lives on
R2 only, a tile when its record has `xc`, every file name in git's `img/`). Anything else is **unused** only when it
is an old tile of a live photo, or a photo that no record and no tracked text file names. It stays **doubtful**, off
the list, when it is recent (72 h: an upload comes before its data commit), oddly named, its photo is in
`data/excluded.json` (the admin's Put back puts that record back and expects the files, so deleting them breaks a
Restore until they are uploaded again), a record names it with `r: 1`, or its name appears in the app, the judging
files, `curation.json`, a data file or the docs. Deleting is a separate step, after Pierre has seen the list.

## Re-checking the photos in play

A candidate filter looks at an observation once, when it fetches it. An identification withdrawn on iNaturalist later,
a deleted observation or a species changed since stayed in the game until a player met it (the RA session review,
[2026-11-21-ra-session-review.md](../reviews/2026-11-21-ra-session-review.md) §4: 9 fish photos had drifted). Linear
REE-195, the integrator's call (it enforces the identity rules P1 to P6; nothing is new for players).

`tools/photo_recheck.py` asks iNaturalist again, paced (rule C7, observation ids only), for every photo in play that has
an observation, and reports those that no longer pass. **In play:** corals: `data.json` `gen` and `x.gen` views and the
candidates `curation.json` `genera.add` names, not excluded, hidden, sent elsewhere (`out`), several corals or a skeleton;
fish and sea slugs: the game files (`fish-game.json`, `seaslug-game.json`), not excluded. The IMR lecture photos, FishBase's
and any photo with no observation are not asked (the report counts them).

**Judged by the fetcher's own predicate**, called, never copied: corals `fetch_local.accepted` (the Philippines tiers:
Research Grade, a genus-level community ID or the trusted identifier's, or any grade for Pierre's own observation; abroad:
Research Grade only) and `in_genus`; fish
candidates `fetch_fish.usable_obs`; fish reference photos `fish_refs.passes`; sea slugs `fetch_seaslugs.usable` (a species),
`usable_gl` (a genus-level photo) and the label (a species with no name). What a fetcher leaves to its search query is asked
beside the predicate: the species or genus (`taxon_id`), casual and captive. A genus-level sea-slug photo whose observation was
refined to a species of its genus still passes (its rank is not asked again, and its identifications are counted at the genus
again). The predicates are given the game photo alone among its observation's photos, so a sibling's licence never stands
for it.

**The reasons**, primary first: `deleted` (not returned, asked twice), `photo_gone` (the observation no longer holds the
game photo: its observer replaced it), `casual`, `other_taxon`, `id_lost` (coarser than the rank asked, or not enough
agreement), `captive`, `dead`, `egg`, `rule` (another check of the predicate: licence, place).

**The route:** `photo-recheck.yml`, every Wednesday and by hand, `contents: read`, no secret, uploads the artifact
`photo-recheck` (the report in markdown, the failing photos as a tab-separated list, and the figures in JSON) and the report goes to the run's summary. It changes no data file,
never `curation.json` (rule A1) and not the sheet, and commits nothing: removing a photo stays Pierre's, in the admin. A run
passes whatever it finds; it fails only when it cannot be trusted (iNaturalist unreachable, over 5 % of the observations
missing). No admin Inbox point is written: the Points route is `data/points.json`, which agents write in a PR, so a
workflow writing it would write data; the integrator turns the report's rows into points when it reads the artifact.

**What the report cannot say.** Pierre's own coral photos in the curated views did not all come through the fetch rule
(his observations take the same identification rule as everyone's, `fetch_local.py` `own_take`; only the room is lifted),
so those whose genus rests on his identification alone, or on one other identifier beside his coarser one,
list as `id_lost`, marked as his own, every week; whether they stay is his call (the review, §4). The coral rule is also
stricter than "another identifier agrees at the genus": it needs iNaturalist's genus-level community ID (or the trusted
identifier's), so a Needs ID photo whose genus rests on one other identifier and a coarser or withdrawn identification of
the observer lists too (iNaturalist's `identifications_most_agree`, which the rule reads, counts withdrawn ones). A rename of a taxon on iNaturalist (a new taxon id)
shows as `other_taxon`, with the old and new names, for a person to read.

## Coral photo sources

- **The IMR Lecture 6 deck** (internal use at IMR only): cut from the full-resolution PowerPoint media
  (`2026_L6_CoralID.pptx`, its `ppt/media`, on Pierre's Drive: [HANDOVER.md](../HANDOVER.md) "External resources"), never
  from the Google Slides copy, which is compressed. A slide's picture is found in the media through the slide's
  relationships file (`ppt/slides/_rels/slideN.xml.rels`), then matched by content. Each file keeps the framing the slide
  shows; a picture stretched on its slide (`imrl-p8_i6`, `imrl-p9_i7`, `imrl-p45_i3`, about 15 % wider than the
  original) takes the slide's region at the original's true proportions, without the stretch. Many originals are browser
  screenshots.
- **Pierre's iNaturalist observations**.
- **Other iNaturalist observers**: CC0, CC BY or CC BY-NC, never share-alike; Research Grade, or, in the Philippines
  only, the genus (or a taxon below it) confirmed on the observation by the one rule of every rank
  (`tools/fetch_local.py` `confirmed_line`; [the decision](../decisions/2026-12-09-taxon-counts-when-confirmed.md)): two
  people's current identifications at or below it, or a current identification at or below it by the trusted expert
  `thamnasteroid` (by far the top identifier of stony corals in the Philippines, `EXPERTS`) that no other current
  identification disagrees with. An identification on the same line of descent agrees, so an observer's coarse "Stony
  corals" refined by him to the genus is accepted, while another genus or a taxon off that line refuses; withdrawn
  identifications do not count. Abroad: Research Grade only, and the presence rule.
- **No Coral Finder 2022 book photo** (copyright R. Kelley / BYOGUIDES).

## The Candidate photos workflow

New candidates are not stored: they are shown from iNaturalist until Pierre adds them.
`.github/workflows/approved-photos.yml` runs on every `curation.json` push (its other triggers: [PAGES.md](../PAGES.md)
"Workflow inventory and triggers"). It checks out the latest `main` (a run queued behind another starts from that one's
commit, so no Publish is lost), then:

1. `tools/fetch_approved.py` downloads the added photos (Pierre's crop applied, then his rotation) into `r2-upload/`,
   uploaded to R2 before the commit (they have an online original, so they never go to `img/`).
2. `tools/fetch_local.py` refills the candidate lists. The caps per genus are counted in observations waiting: 15 near
   Dauin, 6 elsewhere in the Philippines while a genus has fewer than 15 Dauin photos.
   - **A Key-only genus** keeps at most as many observations waiting, over all sources, as the colonies it still lacks
     (`key_need`: `CAP.sheet` = 6 per Colony and Close-up view, Close-up = macro for a 2-level genus, minus the distinct
     observations of its curated photos there). They are counted as the admin's `gamePool` counts them, one rule mirrored
     in `colonies()`: the `data.json` views with the curation's `move`, `hide`, `add` and `out`, views as `viewOf` (medium
     joins Colony only for a genus switched to 2 levels by the curation), no sheet-only (`use: 'ref'`), extra,
     multi-coral, book or excluded photo; a Colony photo counts whatever its growth form, "not visible" included
     (Pierre, 2026-12-01, REE-366). `tests/pages.smoke.js` checks that the admin and the script agree on the real data, genus by genus. Needs
     ID colonies count, as in the admin's `gamePool` for a genus that is not played; a waiting candidate counts only when
     its guessed view is one of those two and still lacks colonies, as the admin's swiper shows it, so a full view's
     candidates never hold the room another view needs. A genus that lacks none is not refilled (no iNaturalist
     request).
   - `--plan` prints offline, as JSON, what a run would refill (`tests/genera.test.js`).
   - Each observation brings all its photos (up to 12, a guard only): Pierre takes at least the colony, a closer view and
     a macro, a game question shows the views of one colony, and the order of an observation's photos says nothing about
     their zoom, so sorting by view, quality and near-duplicates is the judging pass's job.
   - **Pierre's own observations come in whatever the room** (`own_pool`, `own_take`; [record](../decisions/2026-11-24-own-observations-everywhere.md)):
     one read of his observations of every genus (a few hundred, 200 a request), taken before the caps, the Key-only need
     and the votes order, on the criteria the fish and the sea slugs have for him (identified at the genus or below,
     Research Grade or Needs ID, whoever named it; his photo even without a licence, never share-alike nor ND), and
     every usable photo, never cut to 12. One named difference: abroad, Research Grade of a species confirmed in the
     Philippines (rules P1 and C8). They are a bonus outside every cap (REE-412): none of his, waiting or in play, counts
     in a genus's room, its Dauin count for the Philippines tiers (`dauin_count`) or the shortlist's variety, so the other
     observers fill the room as if his were not there; judged like any candidate. A Key-only genus's need (`key_need`,
     `colonies`) leaves his colonies in play out too, as the admin's cap does (`covOf` `cap`).
3. `tools/fetch_local.py --tidy` runs last (below), then the workflow commits `data.json` and `data/cand.json` (and `img/`,
   only for a missing smaller size of a photo git keeps) (`tests/coralcand.test.js`).

### No more candidates is no more candidates

Pierre's decision, moved from the rules ([record](../decisions/2026-11-19-rules-core.md)):

**When a unit runs short of candidate photos, the tools fetch more automatically; when none are left, they note it and
stop.** After each Publish the "Candidate photos" workflow refills the lists: coral genera up to their caps
(`tools/fetch_local.py`), and the short fish species (`tools/fetch_fish.py --refill`: under the cap of Q36 net of what
Pierre rejected, excluded or sent elsewhere, or short of easy photos; a few dozen a run, the shortest first). "No more
candidates is no more candidates": a fish species whose search found nothing more is noted with the day
(`tools/fish_refill.json`) and searched again a month later, or sooner when its room grows ([fish photos
spec](fish-photos.md#automatic-refill)); for corals, `python3 tools/cand_gaps.py` lists the
game genera with fewer than 5 candidate photos waiting only when iNaturalist still has something the search would take,
never one with nothing better. Each search keeps its subject's area and rules (ARCHITECTURE "Photos", "Fish
candidates"): abroad only for species confirmed in the Philippines (rule C8), never what Pierre rejected or excluded.
The choice of photos stays his (rule W10).
*Why:* a unit short of photos should not wait for someone to notice, and a search with nothing left should not keep
asking iNaturalist (rule C7).
*Source:* Pierre, 2026-11-02; the search area, 2026-11-03; subject-neutral, automatic, 2026-11-06 (Q171).

## Excluded photos

`tools/excluded.py` makes every import skip excluded photos (by file name and iNaturalist photo id); `drop_excluded`
(run by `tools/fetch_local.py` after each publish) takes them out of every photo list, except a candidate the auto-sort
excluded (`exclude[f] = 'auto'`), whose entry stays in `data/cand.json` so that its Undo can bring it back; excluded, it is
neither shown nor counted as waiting.

Each record Pierre's exclusion removes is kept in **`data/excluded.json`** (`{photos: {f: {in, g, k, v, i, p}}}`: which list,
genus, views or more, view, position and the record; one photo per line, written through `datajson.py`; seeded from git
history by `tools/apply_excluded_archive.py` for the photos removed before it existed), so that his **Put back** (admin
Tree, Removed list) brings the photo back by itself at the next run, at its place (`restore_unexcluded`). A candidate comes
back marked `restored: 1`, which the share-alike drop spares (a share-alike one he restores stays a candidate he can
add). A photo with no online original (an IMR lecture photo, whose file left `img/` with its exclusion) is held in
`data/excluded.json` until its file is back: the workflow (whole history, `fetch-depth: 0`, `filter: blob:none`) runs
`python tools/apply_excluded_archive.py --files` before `tools/photos.py`, which takes the file back from git history,
so it returns with its files; one whose file is nowhere in the history stays held, said in the run's log.

Both run in `fetch_local.py` `tidy()`, which ends every refill and runs alone, offline, as
`python3 tools/fetch_local.py --tidy`: restored photos back, excluded ones out (into `data/excluded.json`), then the waiting
share-alike candidates dropped, and `dump_all` splits `data.json` / `data/cand.json` again; `datajson.curated()` (the
candidates `curation.json` uses) leaves out any excluded id.
