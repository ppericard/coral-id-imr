# Data files: the corals, the curation and the instance

What the coral data files hold, field by field, how Pierre's curation and the machine-written suggestions sit over them,
the photo rules that read every photo record (presence, share-alike, rights, licences) and the instance's own layer.
This is the specification of what the code does now; why each part was decided is in
[docs/decisions/](../decisions/README.md) and the PRs. [DATA.md](../DATA.md) is the short table of every data file (what
it holds, who writes it, who reads it, the short field names); this file gives the details behind its rows. The fish
are in [fish.md](fish.md) and [fish-photos.md](fish-photos.md), the content editor's edits in [content.md](content.md).

## `data.json`, the served source of truth

### Layout

Written only by `tools/datajson.py` `dump()` (rule W16): one top-level key per line, and one genus per line inside
`gen`, `course`, `cand`, `x` and `x.gen` (compact JSON within a line, key order kept, a trailing newline), so edits to
different genera merge cleanly. `python3 tools/datajson.py` rewrites the file in that layout and `--check` (the PR
check, run in CI) fails when it is not; the app only parses the file, so the layout does not matter to it. The IMR
instance's fields (`imrg`, and each genus's `n`, `ig`, `imr`, `mn`, `sl`, `rsl`, `qt` and `qn`) and its lecture's look-alike pairs (in `look` and
`lsrc`) are a copy of its coral layer, laid on by `dump()` and by the rewrite; `--check` also fails when `data.json`
is not as its layers give it ("The instance's layer", below).

### A genus record (`gen{Genus}`)

The short names are glossed in [DATA.md › Formats that matter](../DATA.md#formats-that-matter); what they carry:

- `n`, `fam`, `ig`, `imr`, `qt`, `sum`, `mn`, `crit` as DATA.md glosses them (`imr` verbatim; `n`, `ig`, `imr` and `mn`
  are the instance's layer, and `qt` too except for the three genera whose tips come from the Coral Finder, below); `plain` the plain sentence (below; also on every `x.gen` record).
- `tr` the trait ids, and `trs` the trait ids found in some species only (paliform lobes in some Favites, for
  instance). Every tool reads them through `proto/lab.js` `trHas` (1, 0.5 for some species, 0), `trAll`, `trLabel` and
  `trFits`, never by genus name: a trait of some species is half a match in the Coral ID Key, never eliminated on in the
  Elimination board, an "In some species" row in the Feature gallery and a ring in the Feature matrix
  (`tools/apply_some_species.py`, `tests/traits.test.js`).
- `look` the look-alikes and `lsrc` the source of each pair (the IMR lecture's pairs are the instance's layer, the Coral
  Finder's the sources'; below); `pages` the Coral Finder pages; `sl` and `rsl` slide
  numbers (the instance's layer, below); `info` dated "Other sources" notes; `check` the points to check with a trainer; `levels` (2 or 3 views);
  `views{wide,medium,macro}` the photo lists, `more` extra photos, `cover`.
- `cm`: how common the genus is near Dauin, a small integer, the geometric mean of its iNaturalist observations and
  observers within 40 km, written by `tools/commonness.py` (also on the `x.gen` records of Millepora and the bonus
  genera) and read by the opening of genera ([LEARNING.md](../LEARNING.md) "Common first").

### The plain sentence

`plain`, on each genus of `gen` and `x.gen`, makes a sheet clear to everyone, complete beginners included and divers
who never had the IMR coral lecture; the IMR's scientific text stays for the research assistants. It is 1-2 sentences
of at most 30 words in everyday words (shape, texture, size, colour caveats, a comparison), shown as body text with no
label right under the photo, before the ID tips and lecture notes: first in the text column of the genus sheet
(`learn.js` `viewGenus`, `.idbox`; beside the photo on tablet and desktop) and under the name on the first-meeting card
(`quiz.js` `introShow`), by `app.js` `plainLine()` (`.plainw`).

Each line is a synthesis in the app's own words (no sentence copied) of how field guides and references describe the
genus underwater, checked against at least 2 of them (`tools/plain_sources.json`: the Corals of the World factsheets,
Reef Corals of the Indo-Malayan Seas, the ReefCloud hard coral genera guide, Wikipedia and a few others), the IMR
lecture notes and ID tips, and the genus's own photos. Where a source differs from the IMR notes the line follows the
IMR notes, except four IMR wordings Pierre corrected after the sources (`tools/apply_imr_corrections.py` for the
lecture notes, the mnemonic, `sum` and a former "to check" note; `tools/id_tips.txt` for the ID tips; the reasons in
the script and in `plain_sources.json` `_corrections`):

- Seriatopora: corallites "in neat rows", not "black", and the mnemonic is the name itself (Latin *seriatus*, in rows:
  "Seria-topora", pores in series).
- Lobactis: tentacular lobes "often green, blue or white", not "pale" (Corals of the World).
- Heliofungia: tentacle tips "white or pink".
- Herpolitha: "free-living like a mushroom coral, but many mouths along the furrow" (the IMR "solitary" and the Coral
  Finder's "colonial" both hold: one disc, many mouths; Hoeksema 1989 says monostomatous / polystomatous instead), as
  an "Other sources" note; the glossary's Solitary says the same.

Written by `tools/apply_plain_sheets.py`. `tests/plain.test.js`: every genus has one, within the limit; no 5-word run
taken from the Coral Finder features; 2 or more sources each; a slate genus's line names another genus only when its
card comes after that genus's (`starRefs`). `tests/pages.smoke.js` checks that a sheet and the first cards show it after
the photo, before the tips, with no label.

### Name roots

`root`, on the genera whose name is made of sourced Latin or Greek roots (most of the slate, Sandalolitha, Tubipora;
from the name study, [docs/reviews/2026-11-05-name-confusion-study.md](../reviews/2026-11-05-name-confusion-study.md)):

- `p` the parts that spell the name, each `[form, meaning, word, [source indexes]]` (an ending with no meaning has an
  empty meaning and no source);
- `fit` one of the genus's own ID tips (`qt`, verbatim) the meaning points to;
- `warn`, never with `fit`: the name study's misleading root, a meaning that echoes another genus's ID tip, each
  `[genus, one of its ID tips verbatim]`, never one of the genus's own (Pocillopora "cup, bowl": Acropora's
  "Cup-shaped radial corallites"; Favites "honeycomb": Porites's "Honeycomb pattern");
- `src` the dictionaries (`{t, u}`: E. C. Jaeger's *Source-Book of Biological Names and Terms*, 1944, on archive.org,
  by page; Merriam-Webster).

Shown on the genus sheet under the ID tips box, outside it (an addition, not an IMR line: rule C1), by `learn.js`
`rootLine()` (`.nameroot`): the parts, each meaning with its word, the fit, the warning ("Careful: the name echoes the
ID tip of *Acropora* (“Cup-shaped radial corallites”), not one of its own."), and, when 3 or more slate genera share its
last root (-pora, -astrea), that the ending alone does not tell them apart (counted from `slateOf`, never written in the
data). Written by `tools/apply_name_roots.py` (which stops on a warning that is not another genus's tip verbatim), which
also lists every other slate genus with the reason it has no line (a root with two meanings in the dictionary, a split
not clear, a person honoured, a meaning shared with another genus's root, an IMR mnemonic playing on another meaning).
`tests/roots.test.js`: every meaning cites a dictionary link, the parts spell the name, a fit is one of its tips, a
warning another genus's; `tests/pages.smoke.js` checks the line on Goniastrea's sheet. The fish genera carry the same `root`
([fish.md › Name roots of the fish genera](fish.md#name-roots-of-the-fish-genera)).

### Species notes

What a unit's species and names say to a player, each line with its sources (rule C2;
[decision record](../decisions/2026-12-07-species-notes.md)). Two optional fields, written only by
`tools/apply_species_notes.py` from the hand-kept `tools/species_notes.json`, and drawn by shared helpers that name no
unit (rule S1). The format is the same for any unit of any subject; today the writer fills coral genera.

- **`tax`** (the sources' layer, true everywhere): one record of notes on the unit's taxonomy. Only `spp` is built:
  - `spp`, the box of species that look different: `h` its heading; `l` its lines in order, each a line `{t, s}` or a
    species row `{n, t, s, p}`: `t` the text (plain, `*words*` in italics: a scientific name), `s` its sources, each
    `[name, where]` or `[name, where, address]` (`where` may be `""`), `n` the species' accepted name, `p` the photo of
    it shown beside its line (a photo id of the unit's, whose sure species is `n`: Pierre's own or not a genus-level
    identification, `app.js` `coralTaxon`), and optionally `w: 1`: the unit's ID tips do not describe this species, so
    a miss on its photo gets the warning line and, once per account, the card (below).
  - Room kept for REE-398, not built: the species count and the former names, beside `spp` in the same record.
- **`qn`** (the instance's layer, `tools/instances/<id>/coral.json`, laid on `data.json` like `qt`): the line under the
  unit's ID tips, `{h, t, s}` as above, `h` its bold opening. It is the instance's own words (it may name the place,
  "two species at Dauin"), never IMR's: set apart from the tips by a rule, with its own sources (rules C1, C2).

`idtips.js` `sppBox` draws `spp` on the genus sheet right under the ID tips box (`learn.js` `viewGenus`): the heading,
the lines, the species side by side each with its photo above its line (the photo opens in the viewer with its credit,
rule P5; a photo the unit no longer has leaves its line alone), then every line's sources once. `idtips.js` `qnLine`
draws `qn` wherever `tipsList` draws the tips (the genus sheet, the ID tips view, the feedback's More, Compare, the Lab's
tips), with its sources except on a Learn list card (bare). The writer stops on a line with no source, a species that is
not an accepted species of the genus (`tools/taxonomy.json`), a photo that is not one of the genus's in `data.json` or
not a sure photo of that species, a `w` that is not 1, a species of a `qn` line not confirmed in the country
(`data/presence.json`, rule C8), or a `qn` line on a genus with no ID tips of the instance's; `--check` exits 1 when the
files differ from it (`tests/speciesnotes.test.js`).

The same `tax.spp` is read in the quiz, for any unit (rule S1; [decision](../decisions/2026-12-14-species-warning-and-card.md)):
- **The warning** (`quiz.js` `fbLine`, `idtips.js` `sppWarnRow`, `sppWarnLine`): after a miss (or "I don't know") on a
  photo whose sure species (`photoTaxon`, its name or the name it has now) is a row marked `w`, the feedback's one
  decisive line (rule C3) is "Careful: X has two species that look different. This is H. y. Its line. See both on its
  sheet ›" with the row's sources named after it (the sheet has the links), instead of the pair's line or the first tip.
  The count is the box's species rows. A right answer, a species the tips describe or a unit with no `w` keeps its line.
- **The species card** (`quiz.js` `sppArm`, `sppShow`, `sppCardFor`, `sppPics`): the first such miss on
  a unit brings, at the break at Next, a card with the unit's species side by side (their photos, one enlarging on a tap,
  their lines, the sources, the credits); only when two species have a photo to show among the unit's own. The photos
  compare (rule P8, `comparePair`): the missed one is kept when it is as good, and where photos carry no tags those of
  its view come first; a species row's `p` is the sheet box's photo only. Once per subject and account, whatever the
  unit, after the visit's first sync ([cards.md](cards.md), "The break at Next").

### A photo record

The short fields (`f`, `ar`, `a`, `lic`, `o`, `t`, `own`, `loc`, `src`, `r: 1`, `gid: 1`, `skel: 1`) are glossed in
[DATA.md](../DATA.md#formats-that-matter). What they do: `ar` sets the quiz layout; `o`, the observation, is the
draw's colony identity (`p.o || p.f`) and the photo memory's key; `src` is the online original while the photo is not
downloaded (`r: 1`, remote); `gid: 1` marks candidates and the bonus genera's photos, kept out of games; a `skel: 1`
photo is never shown (rule P6: written by `tools/apply_skeletons.py` from `judging/skeletons.json`; `core.js`
`applyCuration` drops it from every list, as an excluded photo).

**IMR lecture photos** (`course`) carry `imr: true`, `slide` and `v`, their view. Once traced to their original source
(`tools/instances/imr/imr_sources.json`, written by
`tools/apply_imr_sources.py` on `course` and on the course records archived in `data/excluded.json`, so that a Restore brings
one back credited; `--check` runs in the tests), a lecture photo has `a` "<photographer> / Corals of the World" and
**`pg`**, the page that states that credit: the credit's link (`app.js` `credit`, `lectCredit`, `photoSrc`, the genus
sheet's strip; the admin's `lbCap`), never `o` (two lecture photos from one species page are two colonies) nor `src`
(the online original the app falls back to). It has no `lic` (the site states none per picture). Before the answer
`blindCredit` names the photographer and the site, with no link (rule P5: the page's address names the species). A
lecture photo not traced has neither, and the admin tags it "source unknown" (`unkTag`).

### Candidates: `cand` and `data/cand.json`

`data.json` `cand` holds only the candidates `curation.json` names (those Pierre added, moved or sent to another genus:
the app needs them to apply the curation). The candidates still waiting live in **`data/cand.json`** (same layout, top key
`cand`), so a large backlog never weighs on a player's download: only the admin loads it, and the app's `?draft`
preview. The tools read both with `datajson.load_all()` and write back with `dump_all()`, which splits them again by
what `curation.json` names; `python3 tools/datajson.py --split` only splits them again, and `--check` checks both
layouts (CI). `python3 tools/fetch_local.py --tidy` brings the lists in line with `curation.json` offline
([ARCHITECTURE.md](../ARCHITECTURE.md) "Photos"); a one-off backlog run raises the caps and searches the Philippines for
every genus: `python3 tools/fetch_local.py --dauin 30 --ph 20 --ph-all`.

### The other keys

- `key` the Coral Finder front-page key (growth form → boxes); `imrg` the 11 IMR lecture groups; `traits` the corallite
  clues with their sources; `tips` the lecture's observation questions; `course` the lecture photos; `cmp` the
  lecture's comparison images; `cand{Genus}` the candidates above.
- `terms`, the glossary, `[term, definition, source, plain]`: `plain`, optional, is a first sentence in plain words
  written for the app, shown before the sourced definition, which keeps its source. `tools/apply_plain_terms.py` writes
  them; its `MORE` list added the most frequent words of the genus sheets' scientific lines that had no entry
  (Free-living, Solitary, Separate walls, which also matches "plocoid", Shared walls, "cerioid", Phaceloid, Radial
  corallites, Tentacular lobes, Axial furrow, Spinules), each with the Corals of the World glossary definition, and
  Polyp.
- `spell`, the other spellings of a name (name → `[spelling, source]`, e.g. Diploastreidae → Diploastraeidae, WoRMS):
  both are shown, the IMR one first, by `idtips.js` `altName` wherever a family is shown; never a per-name branch in code.
- `x`: the extra Dauin genera for the Coral ID Key and the bonus genera, built by `tools/build_extra.py`;
  `tools/apply_bonus.py` checks Research Grade again and moves the bonus genera's photos of several corals to `more`.

## `curation.json`, Pierre's choices

Pierre's file: a pull request never writes it (rule A1). It is written only by the admin's Publish, which merges key by
key onto the latest published file ([ARCHITECTURE.md](../ARCHITECTURE.md) "Admin back-office").

- `genera{Genus}`: `cover`, `feat{view:[f]}`, `hide`, `move`, `add{f:view}`, `out` (not this genus), `ok` (validated),
  `lv` (2 or 3 levels).
- `mont{"A|B":{v,a,b,hide}}`: the Look-alikes overrides (`v` may be `all`).
- `quality{f:1-3}`, `gf` the growth forms, `exclude{f:reason}`, `flag`.
- `seen`, a set of handled flags many views read: dismissed suggestions, reviewed candidates `cand:f`, players' reports
  marked Done `rep:id` (the one the app reads to thank the player), photos out of the presence rule Pierre kept as
  exceptions `rule:f`, share-alike photos he kept `sa:f`, and To do's Kept.
- `use{f:'ref'|'game'}` (sheet only / games only): no admin button sets it, but the field still works when set.
- `single{f:1}`: a photo wrongly marked "several corals".
- `crop{f:[l,t,r,b]}` in fractions of the original photo, and `rot{f:90|180|270}`, his rotation in degrees clockwise,
  applied after the crop ([ARCHITECTURE.md](../ARCHITECTURE.md) "Photos").
- `tile{form letter:[f]}`: the lead photos of the growth-form tiles at the start of the Coral ID Key, at most 3 (📌 in
  admin › Growth form).
- `auto{day:{f:code}}`: the auto-sort's log (what it added, rejected or excluded, the Checks waiting for Pierre, the
  decisions he undid); the code's grammar is at the top of `autosort.js` (`aw2B`, `r`, `?aw3T`, `-r`, and
  `?aw3T@t5a1kq` for a Check answered at that time).
- `retest{f:{q:[first, again], fm:[first, again]}}`: Pierre's blind second ratings; his first rating stays in `quality`
  and `gf`.
- `fish{add, seen, exclude, out, tags, ease, phase, crop, rot, auto}`: the fish curation
  ([fish-photos.md › The fish curation](fish-photos.md#the-fish-curation); `out` is Pierre's Not this only).
- `points{id:{s, n, a{photo key: text}, t}}`: his state of the points to handle (`data/points.json`): `s` `wait` (stand-by),
  `done` (resolved) or `drop` (dismissed), absent for open; `n` his notes; `a` the trainer's answer per photo (keyed by
  the photo id, `p<i>` for an empty slot); `t` when he last set the status (ms). A key of its own rather than `seen`,
  because a point carries four states and text.
- `review{set id:{item id:{l{line:[1|0, t, 'all']}, g, w{line: text}}}}`: his answers to the review sets
  (`data/reviews/`, To do › Reviews): each line he answered (agree or disagree, when, filled by Agree with all), his value
  of the decision when he disagreed, his words; the correction a disagree made is in the ordinary maps
  ([reviews.md](reviews.md)).
  Players never download it (`tools/curplay.py`).
- `reps{id:'wait'|'drop'}`: the players' reports he set on Stand-by or dismissed (To do › Reports;
  [ARCHITECTURE.md](../ARCHITECTURE.md) "Players' reports"); Done stays `seen` `rep:<id>`.
- `content{nodes{node id:{slot:{v, was, src, t, by}}}, pairs{"a|b": entry}}`: the content editor's edits, in each
  subject's part (`fish.content`; `content` at the top for the corals; `SUBJECTS` `admin.cur`):
  [content.md](content.md).

The players' copy, `curation-play.json`, is this file without what the app never reads (`tools/curplay.py`).

**Precedence**: `curation.json` > the suggestion files > the `data.json` defaults.

## Suggestion files

Machine-written; Pierre confirms them in the admin.

- **`forms.json`**: `forms` (the 7 IMR growth form definitions, their single source), `cf` (Coral Finder box → IMR
  forms), `gf` the guesses, `gunsure`, and the legacy `form`. Written by `tools/judging_import.py` and
  `tools/game_forms.js` in one layout (one key per line, the big `{photo: value}` maps one entry per line;
  `tests/gameforms.test.js`). **Every game photo should have a growth form**, Pierre's (curation `gf`) or a guess:
  `tests/photos.test.js` lists the ones without as a warning, never a failure (a candidate Pierre approves without a
  form arrives with his Publish and must not turn unrelated PRs red). `node tools/game_forms.js` lists the game photos
  with none, and `--apply FILE` writes the guesses of a growth-form pass (in the `judging/BRIEF.md` format, each photo
  looked at) into `gf` and `gunsure`; such a pass is kept in `judging/game-forms.json`.
- **`quality.json`**: the automatic quality 3/2/1 from `tools/photo_quality.py`.
- **`picks.json`**: the suggested featured photos.
- **`data/dups.json`**: the near-duplicates from `tools/find_dups.py`.
- **`data/metrics.json`**: objective photo metrics from `tools/photo_metrics.py`, `m{f:[sharp, peak, px, cast]}` (sharpness
  as the variance of the Laplacian at 960 px, the sharpness of the sharpest part, the long side in px, the colour cast in
  %), for the live photos (`img/<f>-m.webp`) and the iNaturalist candidates (their 1024 px file, cached in
  `~/.cache/coral-id-imr/metrics/`, outside the repository). Admin only: tie-breakers and sanity flags of the
  auto-sort, evidence next to a disagreement, never a decision alone (on the 134 photos Pierre rated, the size
  separates Poor from the rest, AUC 0.90, while the sharpness at 960 px hardly does, 0.4-0.6). One photo per line;
  run again after a candidate pass (`--cand`) or a large photo change.
- **`data/suggest.json`**: the outside judging agent's results, one part per pass:
  - the coral candidate pass, `"cand"` (`tools/judging_cand.py`): per candidate photo its view, quality, growth form,
    `best`/`alt`/`dup` within its observation and view, or `g` set aside (`exclude` or `cmp` only: the pass never judges
    a photo's genus, [judging/BRIEF.md](../../judging/BRIEF.md#visual-criteria-only); no `"genus"` in `u`), and `c`, a
    suggested crop `[l, t, r, b]` judged at full size and moved halfway toward Pierre's own crops by the import (`CROP_K`);
  - the coral genus pass (`tools/judging_import.py`);
  - the fish candidate pass, `"fish"` (`tools/judging_fish.py`;
    [fish-photos.md › The pre-sort](fish-photos.md#the-pre-sort));
  - the sea slugs', `"seaslug"` (`tools/judging_fish.py --subject seaslug`, rubric `judging/SEASLUG.md`), read by
    `tools/seaslug_game.py` and `tools/fetch_seaslugs.py` (its egg rule).

### The coral candidates' judgments in the admin

Admin only. `admin.js` applies the pass's view and its dashed quality and form guesses, orders the swiper with `jw`
(best ×1, alt ×0.3, dup ×0.04; Good ×1.3, Poor ×0.15; several corals ×0.3; set aside ×0.02; not judged ×1), shows
the judgment under the photo, and counts the candidates not judged yet (a reminder: the pass runs on demand).

The pre-sort sets aside (`aside`, the same rule as `tools/excluded.py` `set_aside`, so the candidate search does not
count them as waiting) a candidate judged `exclude` or `cmp`, `dup` (of another candidate or of a live photo of its
observation: `judging_cand.py sheets` puts those on the observation's sheet, marked "live"), several corals or Poor,
with no `unsure` (rules learnt from the photos Pierre rejected, `judging/BRIEF.md`); a count and Show keep them
reachable. The auto-sort ([ARCHITECTURE.md](../ARCHITECTURE.md) "Admin back-office", Candidates) rejects or excludes
those sure rejects in the draft (logged as auto, undoable); what stays set aside without a decision is a sure
comparison image (the auto-sort is never switched off: a field under its threshold is only flagged, Pierre,
2026-11-30 09:41 and 2026-12-09 20:46, REE-357). A Check, an undone auto decision, or a judgment
the metrics contradict is never set aside.

A suggested crop shows on the candidate (`sugCrop`, `crSrc`), opens in the crop editor, and is written to
`curation.json` `crop` when Pierre adds the photo (`ACT.addc`); Full photo over it keeps an explicit `[0, 0, 1, 1]`.
`tools/judging_cand.py detail <f>` builds the full-size sheet (the whole frame with a 10% grid, three 100% crops) the
pass judges quality and crop from.

## The calibration set (`calibration-set.json`)

- About 50 coral game photos the draw shows a little more often until each has 20 answers, so a later placement test
  asks photos whose difficulty is measured ([decision](../decisions/2026-11-18-coral-calibration-set.md), rule and check
  in [LEARNING.md](../LEARNING.md) "The calibration set"). `{v, built, about, rule, coral: {genus: [files]}}`, keyed by
  subject id (no key, no set). Written by `node tools/calibset.js` from `data.json`,
  `curation.json`, `quality.json` and `forms.json`; sticky, never rewritten by a workflow: a member that leaves play
  is not drawn until the tool is run again (`--check` says when).
- The quiz tier loads it (`app.js` `tier2json` → `model.js` `CALSET`, `setBonus`; `tests/calibset.test.js`).

## Presence of coral species (`presence.json`)

The presence rule (rule C8, `tools/presence.py`) applied to every coral species named on a photo (game, sheet and Key
photos, candidates): `python3 tools/coral_presence.py [--offline | --refresh]` writes `data/presence.json` =
`{v, date, sp: {species (iNaturalist's name, as on the photo's t): {ok, by, rg, chk}}}`, one species per line (the
replies cached in
`tools/.cache/presence.json`, git-ignored). Per genus (its iNaturalist taxon from `tools/taxonomy.json`): two batched
species counts (the Philippines, and 40 km around the instance's centre), and an observers query only for a species
that neither Corals of the World (`chk`, `tools/presence_checklists.json`: the species lists of the four COTW
ecoregions that cover the Philippines, confirmed and strongly predicted, COTW's pre-2014 names mapped to WoRMS) nor the
count near the centre settles. `tools/fetch_local.py` asks the same rule (`confirmed_species`) before its last tier,
abroad.

The admin loads it (`side('data/presence.json', 'sp')`), and `presence.js` `outOfRule(p, sp)` flags a photo taken abroad
(`loc` world) of a species the rule does not confirm: an "out of rule" tag next to its source on every admin page
(`srcTag`), and a part of To do (Reports) listing the game and sheet photos so flagged. Nothing is removed
automatically: Pierre keeps the rule strict and sorts them himself from that part of To do:

- **Remove** per photo: the one Remove of every photo, `ACT.remove` (out for good, from every genus, game and candidate
  list, and the imports skip it; no confirmation, Undo works from the toast, the genus's Removed list in the Tree puts it back).
- **Keep** per photo: an exception (curation `seen` `rule:f`, `admin.js` `ruleKept`). The photo stays on the site and
  moves down to a **Kept** subsection at the bottom of the part, folded with its count (`ruleKeptList`; `presence.js`
  `ruleQueue`'s `kept` leaves it out of the photos to handle), out of the part's count and of Remove all. There Remove
  still excludes it and Keep, pressed, un-keeps it (the mark removed, undoable); on other pages its tag reads "out of
  rule · kept" in a neutral style.
- **Remove all** above the part: asks first, then excludes each photo still to handle, each its own Undo step; the kept
  ones stay.

All go into his draft and Publish, never straight to `curation.json`. Run the tool again after a candidate refill brings
new species; a species it does not know is never flagged. `tools/apply_loc_fix.py` corrected the `loc` of photos once
labelled `ph` that were taken abroad.

## Share-alike coral photos

No share-alike licence for corals, as for the fish. The candidate search takes CC0, CC BY and CC BY-NC only
(`tools/fetch_local.py` `LIC`, imported by `tools/cand_gaps.py` and `tools/build_extra.py`), checked photo by photo
(`photo_ok`: one observation may mix licences); every refill drops the waiting share-alike candidates from `data/cand.json`
(`drop_share_alike`, never a candidate `curation.json` names, one Pierre added for instance; `--plan` shows them as
`drop`; `tools/apply_no_share_alike.py` did it once for the backlog).

The share-alike photos already on the site are never removed automatically. `presence.js` `licence(p)` (the recorded
`lic`, else the credit line, as `fetch_local.py` `licence()`; `tests/coralcand.test.js` checks both agree on every
photo) and `shareAlike(p)` give a **share-alike** tag next to the source on every admin page (`admin.js` `saTag`, in
`srcTag`), and To do (Reports) has a **Share-alike** part (`saQueue`: every photo a genus page lists, not removed, not
kept) with exactly the actions of the presence part above: Remove, Keep (curation `seen` `sa:f`, `saKept`;
down to the folded Kept subsection, tag "share-alike · kept"), un-keep, and Remove all (asks first, only the photos
still to handle). One function draws both parts, `decSec(key)` / `bindDecide(key)` with `DECIDE[key]` (the attributes
carry the key: `data-rule…`, `data-sa…`).

## Photo rights

### The tie-break

At equal quality, photos under CC0 or CC BY, and Pierre's own, come before CC BY-NC, so the stock a later commercial
version could use grows; the CC BY-NC photos stay fully usable.

- `core.js` `rightsClass(p)` gives `imr` (an IMR lecture photo whose source is not traced; one traced to its original,
  with `pg`, is `nc`: Corals of the World's terms, personal, non-commercial or academic use with citation, all other
  rights reserved), `book` (Coral Finder), `own` (Pierre's own, whatever its licence), `open` (CC0, CC BY) or `nc` (the
  rest, no licence read included), from `licOf(p)` (the recorded `lic`, else the credit line; the admin's `presence.js`
  `licence` is it).
- `rightsRank(p)` is 0 for own or open, 1 otherwise: own and open alike, so his photos are never boosted over another
  open one (rule P1).
- It is the **last key before the fixed order** (hash, file name, votes rank) wherever otherwise equal photos are
  ordered: `easyCover` (`easyRank` with the rights: the fish card photo of a family, genus or species, and the admin's
  `treeOrder` and `treeCoverOf` when Pierre has not picked), `applySlots` `byQr` (`easyRank` with the rights: the corals'
  featured, sheet and Coral ID Key photos at equal quality, whoever took them; the admin's `autoOrder` the same),
  `autosort.js` `treeRun` (which sure
  candidates fill a species' room) and `treeQueue` (the swiper's order within a species), `tools/fetch_local.py`
  `tie_key` (between coral observations of the same grade and as many iNaturalist votes), and `tools/fetch_fish.py`
  `select`, after the distance and the observer and life-stage variety (and the faves, for a species short of easy
  adults in a refill: REE-198) (the licence class, `lic_class`, is in
  `tools/rights.py`).
- Nothing else moves: what enters play (`tools/fish_game.py` `in_play`, the judging rules) and the draw.
  **The lists the draw reads keep no licence** (the fish `views.wide`, `easyRank(L, d, false)`; the corals' `sl.game`, `byQ0`, its
  featured lead included), since `model.js` `photoSet` breaks ties between equal scores by the list's order when it
  gives the first observations their variety floor; its weights, difficulty and memory do not depend on the licence.

`tools/rights.py` is the Python copy; `tests/rights.test.js` checks that the app, the admin and Python read every photo
record alike.

### The rights facet in the admin

Read-only; nothing moves (ROADMAP "Rights tagged for a later split").

- Every photo tile carries its class as a small outlined badge (`admin.js` `rightsTag`: own, open, NC, IMR, book; the
  licence in its title), on the genus pages and every page that shows a coral photo's source (`srcTag`), and on the fish
  family, review and candidate tiles (`fuTile`, `fishSrcTag`).
- **Inbox › Coverage › Rights** (`renderRights`, on every subject's page whatever its `SUBJECTS` `admin` `pages` say:
  `admin.js` `EVERY`) counts them per genus or species for the corals (every photo a genus page lists now, not hidden,
  the IMR lecture photos included; a row per species named on the photos, then the genus's photos named to the genus
  only) and per family, genus or species for the fish (the photos in play, `fuData`), with **Ready** = commercial-ready
  (own + open), the least ready first or the list's order, and no column for a class no photo has. Coverage › Games
  carries the subject's total in one line (`rightsLine`).
- The counts are `presence.js` `rightsTally` (a photo once, by its `f`), `rightsBy` and `speciesOf`
  (`tests/rights.test.js`).

### The licence refresh

An author can change the licence of their photos on iNaturalist at any time, in either direction. `tools/licences.py`
(tests `tests/licences.test.js`) asks iNaturalist again about every observation an iNaturalist photo record names
(`v2/observations?id=`, 200 a request through `tools/inat.py`, rule C7: about 140 requests) and brings each record's
`lic` and `a` up to date, in place, with no field added:

- at the sources of the fish photos in play (`data/fish-cand.json`, `tools/fish_refs.json`, the sheet-only photos of
  `fish-photos.json`), so `tools/fish_game.py` `record` copies them at its next run;
- in `fish-game.json` and in `fish-photos.json`'s first photos (whose order depends on the licence);
- in `data.json`, `data/cand.json` and `data/excluded.json`;
- in the sea slugs' candidates, `data/seaslug-cand.json` (the fish's licence rule; a refused one leaves the file, reported).

The credit changes with the licence or the author's name, never for its wording alone; the rights class and the
tie-break follow, every reader deriving them from `lic`. A photo whose new licence the rules refuse leaves play,
reported (in the run's summary, a warning each):

- a fish photo leaves every fish list (`tools/fetch_fish.py` `lic_ok`: CC0, CC BY, CC BY-NC, or Pierre's own without a
  licence), a photo he added in the admin with it (`in_play` finds no record);
- a coral photo turned "no derivatives" or all rights reserved leaves `data.json`, `data/cand.json` or `data/excluded.json`
  (`tools/excluded.py` `restore_unexcluded` checks no licence: Pierre's Restore would bring it back);
- a coral photo turned share-alike follows rule P1: in play, it is kept for Pierre (admin To do › Share-alike);
  waiting, `tools/fetch_local.py` `drop_share_alike` drops it at the same run.

A photo that left comes back only through the candidate searches, once its licence allows it again. An observation or
photo iNaturalist no longer returns is reported and left as it is. The date each photo was checked is not stored
(ROADMAP "Rights tagged for a later split"). The Candidate photos workflow runs it weekly (Wednesday 03:47 Manila) and
on a manual dispatch, never at a Publish, with `--others`: Pierre's own photos are left out, neither asked nor changed.
Run by hand without `--others`, it reads his too.

## The taxonomic lineage

The tree above the units the game shows comes from one up-to-date reference, WoRMS. Every genus of every subject carries
its full classification up to the subject's root
([decision](../decisions/2026-12-07-taxonomic-lineage-inert.md)). Every level is **inert**: no prediction, draw or score
reads it. A later fit switches on a level only when the players' answers show a difference beyond chance.

- **`tools/taxonomy.json` `lineage`** (build time; written by `tools/taxonomy.py`, never by hand), one subject per key
  (`core.js` `SUBJECTS` ids):
  `{src: "WoRMS", refreshed, root, nodes: {AphiaID: {name, rank, up?}}, gen: {genus: {id, src, now?}}}`.
  - `nodes` holds one taxon per line, a parent before its children, with each rank as WoRMS writes it (Phylum,
    Subphylum, Class, Order, Suborder, Family, Genus...). No rank or unranked clade is added by hand.
  - `root` is the lowest common ancestor of all the subject's genera. Taxa above it are left out.
  - `gen` gives each of the subject's genera (the corals' `data.json` `gen` and `x.gen`; `fish.json` and
    `seaslug.json` `genera`) its node and its source (`src: "worms"`). Its AphiaID is the one the repository already
    holds (`taxonomy.json` `gen.<genus>.worms.id`, else the subject file's genus `ref`), else WoRMS by name. When WoRMS
    files the name under another genus, `id` is that genus and `now` its name. A genus WoRMS does not know has
    `{id: null, src: null}`, which `--check` reports.
  - Room for REE-398: a node may later carry its species count, and the part its moves, beside these fields.
- **The Lineage view** of `data/<subject id>-tree.json` (`views.lineage`, `tools/tree_section.py` `lineage_view`) is
  the same tree in the tree section's shape, `{nodes, levels, src, root}`.
  - A node is `{id: "l:<AphiaID>", name, rank (lower case), up, ref, genera?, inert: true}`. `genera` names the
    subject's genera on a genus node.
  - `levels` lists the ranks, broadest first, each `{rank, n, inert: true}`.
  - The hand-made groupings (the IMR lecture groups, the regional key's groups, the IMR key's groups) stay in the Key
    view and the subjects' own files, as views and groupings, never as levels of this tree.
- **What reads it.** The admin and the build tools only, never a file the game loads; `tests/lineage.test.js` holds
  this. It also checks that every genus has a path to its subject's root, and that units, predictions and draws are
  the same on a fixed seed with the lineage handed to them or not.

## Unit ids and the registry

The plan: [one id scheme](../reviews/2026-11-23-one-id-scheme.md). Each subject switches in a step of its own, by its
`SUBJECTS` entry's `renamed.scheme` (`core.js` `idSwitched`): the sea slugs have (step 6a), the fish have (step 6b) and the
corals have (step 6c). A switched subject's units are spelt in the scheme in the
app and in the sheet's keeping and computing; the content files keep the old ids until the builders move (step 10), and
are read as the scheme's by whoever reads them for the subject (`core.js` `idsOfFile`: the app's `treeIn`, `rawIn` and `curIn`, the
sheet's `mainJson_`), the species units spelt by the file's own ids (`spUnitId(lv, id, idSubjectOf(F))`); the admin's
published edits move with them, the unit after the slash of a keyed slot's name included (`lsrc/g:Nembrotha`,
`look/f:Angelfishes`, `lsrc/Montipora`), so an edit still finds its line. **The corals' are bare names** (`Acropora`),
which no prefix tells from the words around them (a mode's suffixes `quiz|c|d|h`, a role, a feat, a typed text), so for a flat
subject: `idUp` takes only a capitalised word for a genus (`ID_ALIASES` `flat`), and its content is read by its own names:
`data.json` through `idsFlatData` (a string is a unit when it is exactly one of the keys of `gen` and `x.gen`, in keys,
lists, pair keys `A|B`; not a photo's taxon `t` nor its confirmed taxon `ct`, a name `stateTaxon` compares with `t`
(REE-511), nor `spell` and `terms`; each record then carries its `name`, the key it had,
since the id's Key only spells it) and the corals' part of `curation.json`, at its top, through `idsFlatCur` (`genera`,
`mont`, the content editor's `nodes` and `pairs`); `tests/idswitchcoral.test.js` lists every path a genus name is met at in
`data.json`, so a new one fails there. `core.js` `slateOf` and `gameOf` read `BENTHIC` and `BONUS` (bare names, which
`tools/genera.py` reads) in the spelling of the data they are given; `flatUnits` spells them as the app's units are. The
fish's old IMR entries (`t01`..., `SUBJECTS` `renamed` `ids`
and `split`, still the keys of `fish-photos.json` and `fish-game.json` and the values of `fish.json` `start`) are not
units: they stay a step of their own in front of the scheme's table (`core.js` `unitIn`: `renamedId`, then `idUp`, so `t01`
is `fish:family:Damselfishes` and `t13` with a Diploprion shown `fish:family:Soapfishes`), read wherever an old app may
still send one. The sync script reads both
forms and answers an app in the form it asks ([sync.md](sync.md#unit-ids-in-both-forms)); the app names the subjects it
holds in the scheme (`idform`) and moves its stored ids once ([storage.md](storage.md#moving-data-written-under-older-names)). The admin and
the evaluation tools read both forms too (below) and stay in the old one. An address keeps the old ids (`routeOut` and
`routeIn` translate a switched subject's units, the pair pages' too).

- **The id** of a unit is `<subject>:<rank>:<Key>`: `coral:genus:Acropora`, `fish:family:Damselfishes`, `fish:genus:Naso`,
  `fish:species:s091` (by common name), `fish:sciname:s091` (by scientific name), `seaslug:sciname:s119434`. The subject is
  a `SUBJECTS` id (`[a-z][a-z0-9]*`, at most 12), the rank one of `core.js` `ID_RANKS` (`family`, `genus`, `species`,
  `sciname`: the words of `LEVELS`; at most 10), the Key the unit's own key as it was minted, frozen, never derived again
  (`[A-Za-z][A-Za-z0-9]*`, at most 40). Exactly two colons, at most 64 characters, and no two ids equal but for case.
- **`core/tree.js`**, beside `LEVELS`: `idParts(id)` gives `{subject, rank, key}` for an id of the scheme and null for anything else (code reads
  the subject and the rank, never the Key); `ID_ALIASES` is each subject's table of the ids in use before the scheme (a flat
  subject's bare keys, a tree subject's `LEVELS` prefixes, and `SUBJECTS` `idKeys`, the old ids whose key is more than
  letters and digits: the sea slugs' informal species `s:x:goniobranchus-sp5` takes `xgoniobranchussp5`);
  `idUp(id, subject)` gives the id of the scheme for an old id (blank subject: the subject of an unlabelled row; an id of
  the scheme, a key no unit has and an empty one pass unchanged) and `idDown(id)` its inverse. One to one over the ids in
  use, round trip and no collision (`tests/idcontract.test.js`). `FISH_RENAMED`, the fish's `t01` entries, stays a step of
  its own in front.
- **`core/ids.js`** builds an id from its three parts: `idOf(subject, rank, key)`, the inverse of `idParts`, throws on a
  part that breaks the grammar (it names the subject, the rank or the Key) and never returns null. A file path or an
  address spells the same three parts with `/` (fish/species/s091): `idPath(id)` gives that form,
  `idOfPath(path)` reads it back, null for anything else. Not exported by `core.js` yet; the Python tools reach them
  through `tools/unitids.py` ([tools.md](tools.md)). `tests/ids.test.js`.
- **`data/units.json`**, the registry: `{"v": 1, "units": [entry, …]}`, one entry per line in id order, one entry for each
  unit id ever minted: `{id, name, taxon: {name, rank, authority, authorityId}, since, status, to, old}`. `name` is the unit's
  name as shown, `taxon` the taxon it stands for (`authority` the source naming it, WoRMS `ref` else iNaturalist `inat`, with
  `authorityId` its id there; null when the content has none, as for a coral genus), `since` the day the entry was added,
  `status` `active` or `retired` (`to`: the unit or units it went to, set by hand), `old` its ids before the scheme.
- **`node tools/units.js`** builds it from the content files and the file before it (the units are the families, the genera
  and each `names` kind of species of a tree subject, the genera of a flat one; each id is the unit's id as the content spells
  it, read as the app reads it, `idsOfFile`: the tool converts nothing, and a unit met since the switch has an empty `old`).
  It never drops an entry and refreshes only `name` and `taxon`; `--check` fails when a unit has no entry or an id breaks the
  contract. A change that adds a unit (a species, a genus) runs it. `tests/units.test.js` also fails when an entry on `main`
  is missing from the file, and a retired id in use fails the build.
- **The admin and the tools read both forms** (`idin.js`, loaded by `admin.html` after `core.js` and required by the
  tools). What they take in is brought to the one form they compute in, once, where it comes in, by the functions the
  sheet receives with (`core.js` `idIn`, the one place that says which form; `idEntry`, `idReport`, `idStats`, `idCopy`,
  `idsRead`): `idRowsIn` the answer-log rows (the unit shown and answered, a duel's mode and the choices, in readAnswers'
  layout and the Answers tab's), `idAnswersIn` a readAnswers or readLive reply (its rows and the genera of its players),
  `idStatsIn` the pooled statistics (`admin.js` `loadStats`, `loadOwnStats`), `idReportRowsIn` the Reports tab's rows,
  `idSavedIn` a player's saved copy (`userPost`), and `idsRead` a stored analyses report (`admin-analyses.js` `anLoad`,
  `tools/analyses.js`) and `calibration-set.json` (`tools/calibset.js` `docIn`). The tools that read the log:
  `tools/abilityeval.js` `normalise` (so `barjudge.js` and `fieldeval.js`), `analyses.js`, `memreplay.js`, `realcheck.js`,
  `rtprep.js`. Idempotent, and a reply with no id of the new form comes back as the very same object, so
  today's data reads exactly as before. The content files they read (`data.json`, `fish.json`, the game files,
  `curation.json`) and the units the admin builds from them (`autosort.js` `treeUnitsOf`, `analysis.js` `modMeta`) are in
  the form kept until the builders write the new ids; `tests/idin.test.js` holds all of it on old, new and mixed fixtures.
- **The admin's two doors** (`idin.js` `doorIn`, `doorOut`; REE-503, phase A1 of the id-scheme plan, PR #1928). Both are `core.js` `idsRead` over `idIn`, so a unit, a pair, a list or a whole record goes through the one
  mapper, and what holds no unit of the other form comes back as the very object. Both take `(value, subject)`: mapping
  down to the old ids ignores the subject, mapping up needs it, so the call sites name it now. Two keys of one map that
  reach one unit (a draft holding `coral:genus:Acropora` and `Acropora`) are merged, never one dropped: maps by key, a
  value that disagrees by the later key's, the draft's own order saying which is newer (rule A1). **In**: what the app or the
  sheet hands over (`admin.js` `importFlags` reads the flags the app wrote to `reefid-photo-flags`; `anLoad`,
  `loadUsers`). **Out**: what goes into the draft or a file: `admin.js` `flagsSet` for a flag, and `output` (through
  `draftOut`, each part with its subject), the one body of `curation.json` (Publish and Download), so a draft that holds
  the scheme, put there by any writer or saved by an earlier admin, is published in the old ids. The out door translates and never refuses; it is not a check at Publish.
  `tests/iddoors.test.js` lists every place the admin page lets an id in or out (a call of the sheet, a read of a device
  store the app also writes, a write of `curation.json`) with its door, and fails on a new one that has none.

## The instance

An instance is the organisation the content is built for; today IMR at Dauin.

### The instance's centre

`tools/instance.json` `centre` `{name, lat, lon, radiusKm}` (Dauin, 9.19, 123.26, 40 km) is the one place the instance's
centre is set: `tools/presence.py` builds its "near" query from it (`CENTRE`, `NEAR_AREA`, the same query string as
the reply caches hold), and `tools/build_fish.py` reads it there (its `DAUIN`) and writes it into `fish.json` `centre`
in every mode (`render`). The default covers read the presence near it under generic names (`nearU`, `nearN`, falling
back on `dauinU`, `dauin`: [fish.md › The default cover](fish.md#the-default-cover-of-a-node-with-leaves)).

**Not yet generic** (a full rename, its own PR):

- the presence fields `fish.json` writes (`dauin`, `dauinNI`, `dauinU`, and `present.near` / `near_dauin`, which
  already mean "near the centre"), which `core.js` `rankWeights` and `treeGen` (`cm`), `app.js` `treeGenera` (`cm`),
  `tools/fish_photos.py`, `tools/fetch_fish.py` and the tests read by name. The way out: write `nearU`, `nearN`,
  `nearNI` beside them in `tools/build_fish.py` `presence()` and `--near` (a rebuild from the reply cache), switch every
  reader to the generic names (`core.js` is a sheet-script file: rule D3), then drop the old ones;
- the tools that still hard-wire Dauin's area: `tools/build_extra.py`, `cand_gaps.py`, `commonness.py`,
  `fetch_local.py`, `fetch_fish.py`, `fish_commonness.py`, `fish_photos.py`, `fish_refs.py`, `tag_origin.py`; they
  would read `tools/instance.json` instead;
- the texts players read that name Dauin (`app.js`, `learn.js`, the credit's "Dauin" tag of Pierre's own photos), which
  would read `fish.json` `centre` `name`;
- the coral presence (`data/presence.json`, `tools/coral_presence.py`), which keeps its `loc: 'dauin'` tag until then.

### The instance's layer

The built files are the sources plus one instance's layer, resolved at build
([design note v2](../reviews/2026-11-14-sheet-overlay-design.md#v2-2026-11-15-per-instance-content-and-roles), section 1
and step 5); the content editor's edits are the third layer, in `curation.json` `content`, laid over at load
([content.md](content.md)), never at build. `tools/instance.json` names the instance (`id` `imr`, `name`), its `centre`,
the identification `key` in force there (the deployment's choice, not the organisation's content: rule S3) and its
`layer` files, one per subject (the `SUBJECTS` key) and one for the lecture's photo references (`course`). Today the IMR
instance's, in `tools/instances/imr/`, but for `course.json`, which is served beside `data.json` from `instances/imr/`
(the site leaves `tools/` out):

- **`fish.json`**: `start` (the starter core), `look` (the declared look-alike groups of families), `nodes` {teaching
  node or sub-entry id: `circle`, `src`, `sign`, `name`, `fam` and `pdf` (nodes only; a sub-entry has `name`), `sl`,
  `cues`, `look`, `phase`} and `species` {species id: `common`, `sec`, `pdf`, `cs`, `src`, `sl`}. `src` is the IMR tag
  (`"imr"`, the 27 entries of the IMR fish presentation: `fish.json` `families[].imr` is the entry's name as IMR writes
  it), `sign: false` an entry off the presentation's dive-sign list, `name` and `fam` the entry's name as IMR writes it
  and the family as IMR spells it (`fish.json` `teach` `name`, `fam` and, where WoRMS holds other families, `wfam`),
  only on an entry the layer tags, and the `name` of its 7 sub-entries; `pdf` the section tokens of the IMR reference
  PDF whose species the entry should hold (the build's cross-check; 43 entries, whatever their source, the PDF being
  IMR's list); `sl` the presentation's slide numbers (a species': the slide that names it). A
  species' `pdf` (its pages in the IMR reference PDF, the EventMeasure list) marks it as the PDF's, 366 species: only
  then it has `common` (the PDF's common name, never corrected), `sec` (its section) and `cs` (its rank on the
  cheatsheet, 24 species); a species' `src` is `"slides"` for the two species only the presentation names. The base
  keeps the common names of the other 305 species (`dauin`, `wink`, `slides`) and their `src` `dauin` or `wink`.
  `tools/instance.py` `fish_source` lays them on `tools/fish_source.json` (the sources' part) and lays the instance's
  `key` as `deploy.key`; `tools/build_fish.py` reads the result in every mode. It stops when the base still carries
  one of those fields (an edit made in the old place, a merge; the base's own `src`, `pdf`, `diver` or `wink`, is not
  the layer's; its `common` is, once the layer marks the species as the PDF's; the base's `name` and `fam` are the
  layer's on an entry it tags, which must give them, with its sub-entries' names) or when the layer names a node or species the base does
  not hold, or gives `name` or `fam` to an entry it does not tag. The offline modes (`--regroup`, `--commonness`,
  `--near`) lay the layer again on `fish.json` as it is (`relay`: slides, cues, look and phase, the tag and the mark,
  the entries' and sub-entries' names, the entries' `fam` and `wfam`, the species' common names,
  sections, slides and mark, taken off and put back where the build writes them, `start`, then the families), so an
  edit of those needs no WoRMS call; a changed circle, or a changed `pdf` or `cs`, stops them (the species' circles,
  their presence test, which the IMR list confirms near Dauin (rule C8), and their rank follow: the full build); the
  base's own `src` (`dauin`, `wink`) is not laid again. An
  edition without the layer has no IMR tag, slide or mark on its entries, and the families then carry no `imr` name;
  an entry the tag would have marked has no IMR name or family spelling, so it takes its family's label in the key in
  force (the label of its first reference; else its WoRMS family; else its first reference's name; a sub-entry, its
  first reference's name) and its `fam` is the WoRMS family when its references have one only (`null` otherwise); no
  entry has a section list (no cross-check against the PDF), and a genus is no longer tagged `imr` by a sub-entry; its
  PDF species have no name, section, pages or cheatsheet rank, so the list no longer confirms a species near Dauin.
- **`coral.json`**: `imrg` (the 11 IMR lecture groups), `gen` {genus: `n` (its number on the IMR slate, 0 for a starred
  genus), `ig`, `imr`, `mn`, `sl` and `rsl` (its Lecture 6 slide numbers and review slide numbers, when it has them),
  `qt` (its short ID tips, condensed from the lecture notes: `tools/id_tips.txt`), `qn` (the line under them, the
  instance's own words: "Species notes", above)} and `pairs`, the IMR
  lecture's look-alike pairs {`"A|B"` (sorted): {`src`, `look`}}: `src` the pair's `lsrc` line, the same on both genera
  (`IMR Lecture 6: …`, the lecture's words, 6 pairs; `Same IMR lecture group: …`, its groups, 7 pairs), `look` {genus:
  the other genus's place in that genus's `look`}, a genus whose `look` does not list the other left out (a pair can be
  one-way in `look`, its `lsrc` line on both sides). The 71 Coral Finder pairs stay in `data.json` alone, the one cited
  as `IMR Lecture 6 and Coral Finder p. 18` included (the book names it too). `data.json` is both the corals' source and
  their built file, so it keeps a copy where it always had them: `tools/instance.py` `coral_compose` puts each pair at
  its stored place in `look` and its lines in `lsrc` in `gen` order (the order the lines follow), so `look`, whose order
  the game reads (the traps, `core.js` `lectureGroup`'s ties), stays as it was. `tools/datajson.py` `dump()` lays the
  layer on and refuses data whose fields, or a lecture pair's line or direction, differ from it (an edit made in
  `data.json` would otherwise be lost); a pair's place is the layer's. `python3 tools/datajson.py` lays it on after an
  edit of the layer file. A pair taken out of the layer stays in `data.json` until it is taken out there too
  (`data.json` alone cannot tell it from a Coral Finder pair); `tests/instance.test.js` fails on a lecture line left in
  the sources. An edition without the layer (`coral_compose` of the sources with no layer) plays the Coral Finder's
  pairs alone, and has no slate number, no lecture slide and no lecture ID tips (only the Coral Finder's, below). A
  genus's fields sit in its record where `CORAL_AFTER` puts them (`n` after `tr`, `sl` after `lsrc`, `qt` and `rsl`
  after `sl`), so the record's key order, which the file's bytes follow, stays as it was. **`qt` is the layer's for the
  genera without a `tl` heading** (36): the three whose tips come from the Coral Finder (Merulina, Cyphastrea,
  Halomitra, `tl` set) keep theirs in `data.json`, and the layer giving `qt` to one of them stops the build. The
  scripts that edit those fields (`tools/apply_imr_corrections.py`, `tools/apply_review_slides.py`,
  `tools/apply_favites.py`, `tools/apply_id_tips.py`) write the layer file. `slate` {`order`, `benthic`} declares the
  IMR slate: the genera of `data.json` `gen` in the order the games teach them (numbered 1 to 34, then the five starred
  genera, `n` 0) and the genera of `data.json` `x` that the core adds (`core/photos.js` `BENTHIC`: Millepora), which is
  what `slateOf` returns. Nothing reads it at run time, and `data.json` does not carry it: `python3 tools/datajson.py
  --check` fails when `data.json` `gen` or the core's `BENTHIC` differ from it (`tools/instance.py` `slate_problems`).
  The slate as data the core reads is not built: it would change a format the core, the sheet script and the tools follow.
- **`course.json`**: `course` {genus: [photo record]} and `cmp` [record], the references of the IMR lecture's photos:
  `data.json` `course` (118 records over 34 genera, each `imr: true`, with `slide` and `v`, and the credit `a` and `pg`
  once traced) and the lecture's `cmp` record (`imr: true`). The photos stay in `img/` and on R2. **Served in its own file
  (REE-294 (b), Pierre, 2026-11-26), in two steps.** Step S1: `instances/imr/course.json` (`core.js` `COURSE_FILE`, the
  same path in `tools/instance.json` `layer.course`) is served beside `data.json`, and every reader lays it on `data.json`
  where `data.json` lacks the records, through one shared function, `core.js` `withCourse` (`courseLacks`: no `course`
  map, or no `cmp` record with `imr: true`; `courseLoad`: a page fetches the file only then): the app at load and when it
  fetches `data.json` again (so the Lab and `tools/perf.js` read the same `DATA`), the admin (so `admin-nodephotos.js` and
  `analysis.js` too), the sheet's photo pool (`SUBJECTS` coral `pool` names the file: `POOLS` slots; the sheet reads it from
  `main` like `data.json`, its genus names spelt as `data.json`'s keys are there) and the Node tools that build the
  games' photos (`tools/game_forms.js`, `tools/calibset.js`, `tools/ratedworld.js`, `tools/analyses.js`). The file's
  records go where `data.json` has always had them (`course` after `traits`, the lecture's `cmp` records before the
  sources'), so the result equals today's `data.json` (`tests/coursefile.test.js`, key order included). `data.json` still
  carries its copy, so nothing changes yet. Step S2, once the sheet reports the script version of S1: `datajson.dump`
  stops writing the copy, and players see the same data. The PWA keeps the file offline (`sw.js` `SHELL`). Until S2 the
  records also stay in `data.json`. The layer file is where they are edited, through
  the tools that have always written `data.json`: `tools/datajson.py` `dump()` writes the `course` and the lecture's `cmp`
  records it changes from the `data.json` on disk to the layer file and `data.json` gets the same (so about fifteen
  `tools/apply_*.py` and the other writers do not change; one that reads `data.json` itself and leaves them alone does not
  undo an edit of the layer file), `load()` lays the layer on what it reads (an edit of the layer file is seen at once; a
  difference from `data.json`'s copy is said on stderr, and the layer wins), and the rewrite and `--check` give
  `data.json` as the layer says. Data with no `course`, or no `cmp`, is data that does not say: the layer's records stay.
  The Candidate photos workflow (`.github/workflows/approved-photos.yml`) stages and allows `course.json` beside `data.json`,
  since an excluded or restored lecture photo changes both.
  A `cmp` record without `imr: true` is the sources' and stays in `data.json` alone, after the lecture's. An edition
  without the layer (`course_compose` of the sources with no layer) has an empty `course` and no lecture comparison: no
  lecture strip on the genus sheet, smaller game pools, and Pierre's choices that name a lecture photo (a dozen
  ids in `curation.json`) have nothing to apply to: every path of `core/curation.js` skips an id it does not know, and the admin
  lists such choices apart (`missing()`), never losing them (rule A1; `tests/coursecuration.test.js`).
  Beside it live the tools' inputs about the lecture photos alone ([record](../decisions/2026-11-26-lecture-inputs-layer.md)):
  `imr_sources.json` (where each lecture photo was found online, with the sites' terms), `imr_frames.json` (how the
  lecture framed each traced photo, read by `tools/fetch_imr_originals.py` and `tools/apply_imr_originals.py`),
  `lecture_cmp.tsv` (the lecture's comparison images, `tools/apply_cmp.py`, whose `--check` compares `data.json` with it)
  and the first build's `course_views.txt` and `lecture_more.tsv`. Archived lecture photos (`data/excluded.json` records
  with `in: "course"`) are not in the layer yet.
- **Checks** (`tests/instance.test.js`): `fish.json` and `data.json` byte for byte as the layers give them:
  `build_fish.py --regroup --check` (the layer's fish fields taken off `fish.json` and laid again), and `data.json` with
  the layers' fields taken off and laid again (`python3 tools/datajson.py --check`); a changed layer fails both. The tools that read the circles (the agents'
  photo tools, `tools/fish_inforce.py`) and the players' copy (`tools/curplay.py`) read `fish.json` and
  `curation.json`, never the source, so they read the composed result.
- **Not in the layer yet** (easy to move later): the fish teaching tree (ids, sub-entry ids, order) and its WoRMS
  mapping (`ref`, `not`), which identify the entries and place every species (the layer holds fields of an entry the
  base names, never an entry; the mapping is ours); the lecture photos' own file that only an IMR edition loads (decided,
  REE-294 (b); step S1 built, the readers lay `course.json` on; step S2, `data.json` without its copy, not built); and the coral slate as data the core reads (the starred
  genera's rule, Millepora, the bonus genera, `app.js` `slateGenera()`: declared and checked above, not read). The course's
  words in the code (the IMR course, the IMR lecture, the IMR fish presentation...) are not layer content: they are
  `core.js` `ORG` fields ([storage.md › The app's name](storage.md#the-apps-name)), and the data's values that hold
  them (the source lines "IMR Lecture 6, slide …" and "IMR fish presentation, …") stay as they are.
