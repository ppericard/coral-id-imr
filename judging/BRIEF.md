# Photo judging: instructions for the judging agent

You are judging the photos of a coral identification web app (this repository) for Pierre, a Research Fellow at
the Institute for Marine Research (IMR) in Dauin, Philippines. The app teaches the 39 coral genera on the IMR
survey slate. You look at every photo and suggest, per photo: its growth form, its quality, its view, whether it
is to be set aside (unusable, or a comparison plate) or shows several corals; and, per genus: near-duplicates, the
best photos to feature, and candidate photos worth adding. You judge what the photo shows, never which genus it shows
(below, "Visual criteria only").

**Everything you produce is a suggestion.** Pierre reviews it in the admin page (`admin.html`): dashed guesses he
confirms with one click, and a list in the admin's To do tab (Reports view, formerly Triage) where he accepts or dismisses each suggestion. Nothing you write
changes the site by itself.

## Hard rules

1. **Write only `judging/out/<Genus>.json`** (format: `judging/schema.json`). Never edit `curation.json` (Pierre's
   own choices), `data.json`, the app code, or the files the import script writes (`data/suggest.json`, `forms.json`,
   `quality.json`, `picks.json`). The import script is the only way in (one exception: the growth forms of game
   photos that have none, below).
2. **Use only the categories defined below.** Never invent a category, a label or a grouping. If nothing fits,
   pick the closest allowed value and list the field in `unsure`.
3. **Never judge the genus** (below, "Visual criteria only"): the photo's genus is taken as given. No field, doubt or
   note says which genus a photo shows, whether it is the right one, or whether its genus can be recognised.
4. **Be honest about doubt.** When you are not sure of what you see, say so with `unsure` and a short `note`. A
   marked doubt is useful; a confident wrong guess costs Pierre time.
5. **Look at each photo yourself.** Open the image file (`thumb` at 480 px for a first look, `image` at 1600 px
   whenever form, quality, view or duplicates are not obvious). Never judge from the file name, the iNaturalist
   label or the photo's current view alone.
6. **English only** in every file and note.
7. Photos already decided by Pierre carry a `pierre` object in the manifest. Judge them like the others anyway
   (it measures agreement); the import never overwrites what he decided.

## Visual criteria only

The rule every subject shares (rule S1), as for the fish ([FISH.md](FISH.md) "Tags") and the sea slugs
([SEASLUG.md](SEASLUG.md) "Tags"): **you read what you see, never the genus.** Pierre, 2026-11-04, for the fish: «the
judge reads what it sees ... and never the species. The species is the iNaturalist identification by human experts
(Research Grade, or Pierre's own), taken as given: the judge does not say whether a photo shows the right species or
whether its species is recognisable.» Pierre, 2026-12-09 12:53 (Manila), on the coral pass's genus suggestions: «Je
croyais qu'on avais banni un jugement biologique de l'agent !!!!!!!!» (I thought we had banned any biological judgement
by the agent): the corals follow the same rule.

- **The genus is given**: the one the photo is filed under (an IMR lecture photo's, Pierre's, or the iNaturalist
  identification a candidate came with). You never suggest another genus, never mark a doubt on the genus, and never
  write in a note that a photo looks like, may be or is not a genus, nor that its genus features (`imr_cues`,
  `coral_finder`) are or are not visible as a test of the identity.
- **What you judge**: the view, the quality and the ease, the growth form as seen, the crop, near-duplicates, several
  corals in frame (`multi`, a visual count, as the fish count the other animals in view), and setting a photo aside
  for what it shows (`aside`: unusable, or a comparison plate).
- **Never set a photo aside because of what its subject is** (another organism, another genus, a soft coral, an
  anemone): only for what the frame shows (a hand, a coral out of the water, a drawing, another animal or other corals
  that take the eye, below).
- The checks refuse a `genus` field and an `"unsure": ["genus"]` (`tools/judging_import.py`, `tools/judging_cand.py`,
  `judging/schema.json`), and the admin drops any older identity suggestion when it reads `data/suggest.json`
  (`autosort.js` `visualOnly`). A doubt about a photo's identity is Pierre's, through his own Not this genus, never
  the judge's.

## Inputs

- `judging/manifest.json`: regenerate it first with `python3 tools/judging_manifest.py`.
  - `forms`: the IMR growth forms (IMR Lecture 6, slides 4-10): `id` (the letter), `name`, `def` (the lecture's
    wording), `slide`. `views`: the photo views of the app.
  - `genera`: per genus, `imr_cues` (IMR lecture, verbatim), `coral_finder` (criteria), `look_alikes`,
    `views` (two-view genera
    have no Closer view), `starred` (not surveyed, look-alikes of surveyed genera). The cues say which features a
    featured photo should show plainly; they are never a test of a photo's genus.
  - `photos`: one entry per photo, ordered by genus. `genus` and `view` are where the photo sits today;
    `source` is `imr` (IMR lecture), `pierre` (Pierre's own), `inat-dauin`, `inat-philippines`,
    `inat-elsewhere` (other iNaturalist observers); no Coral Finder book photo (its crops were removed on 2026-11-08);
    `status` is `live` (on the site), `candidate` (not shown until Pierre adds it), `hidden` or `comparison`;
    `multi` = already known to show several corals; `form_todo` = growth form still to (re)guess; `inat_label` = the observer's iNaturalist identification,
    given, never judged; `caption` = IMR slide caption.
- Image files: `img/<f>.webp` (1600 px) and `img/<f>-s.webp` (480 px).

## Per photo (`photos` in your file)

Judge every photo whose manifest `genus` is the genus of the file, candidates included.

### `form`: exactly one IMR growth form

The growth forms taught in the IMR course (manifest `forms`: letter, name and the lecture's definition; read them
before you start). **One letter per photo: the dominant form visible in this photo.** Judge the shape the photo
shows, not what the genus usually does. `x` = form not visible (the photo is too close to tell the colony's form).
Use `x` only when the shape really cannot be read: a part of a colony whose shape is still obvious (the edge of
a plate, a round free-living disc, a branch tip) gets its form, not `x`.
There is no list of forms allowed per genus: do not make one up.

### `polyps`: polyps or vesicles extended (omit when false)

`true` when extended polyps, tentacles or vesicles cover the coral in this photo (e.g. Goniopora, Plerogyra by
day). It is not a growth form: give the form as well (`x` if it cannot be seen). Only for the Coral Finder "extended by day"
genera (Alveopora, Duncanopsammia, Goniopora, Heliofungia, Plerogyra, Tubastraea), and never on a `macro` photo
(rule C4): the checks reject it elsewhere.

### `quality`: 3 Good, 2 Fair, 1 Poor

How much fine detail the photo shows of this genus in its view. Pierre's method: open the photo large, look at how
sharp it is and how much fine detail there is. Look at the whole frame first, then at 100% (the largest file you
have) on the sharpest part of the coral and on its centre. Rate the coral's detail first, light and framing second.

- **3 Good**: passes all four tests.
  1. Fine detail: at 100%, the finest structures of the coral (septa and septal teeth, corallite walls and
     openings, pores, coenosteum granules, papillae) show as separate crisp lines or points, with a natural fine
     grain.
  2. Extent: that sharpness covers the main subject (macro: the central corallites; other views: most of the
     coral), not one lobe edge or one branch while the rest of the coral is soft.
  3. Skeleton visible: polyps, tentacles or vesicles do not cover the coral.
  4. No veil: no haze and no strong cast over the whole frame.
- **2 Fair** (the usual level): the coral reads clearly in the whole frame but fails one or more Good tests.
  Typical: at 100%, smooth, waxy or "painted" surfaces (phone or compact-camera noise reduction); structures that
  are blobs or fuzzy dots instead of points and lines (Pocillopora verrucae, Turbinaria corallites with no
  opening); oversharpening halos; sharp on a strip only; polyps or vesicles out; softness that shows only at 100%;
  a cast that leaves the features readable; a small (888-1500 px) but clean image.
- **1 Poor**: the whole frame is damaged, the coral itself still in view (rule P3: Poor is low visual quality, never
  a judgement of the genus; a frame with no coral to see is `exclude`, below). Poor photos play, last in their view:
  the players' answers rate how hard each one is. Any one of:
  - motion blur or camera shake that shows in the whole-frame view (doubled or streaked edges);
  - a milky, murky or washed-out veil over the whole frame (no real blacks, no clean whites), with the detail
    soft at 100%;
  - a strong cyan, green or blue cast over everything (sand and coral the same tint) and the genus features hidden
    or lost, e.g. a coral that is not "extended by day" covered in tentacles;
  - under 1000 px on the long side with noise or oversharpening mush;
  - subject tiny, mostly hidden or very dark.

Calibration (Pierre, 2026-11-01; refitted 2026-11-03 on 44 photos he rated):
- Never lower a photo whose coral passes the 100% test because of dark or blue water, a diver, fish, clutter at
  the edges, dim or warm (flash) light, or a coral that fills only half the frame. Most of Pierre's Good photos
  have such areas.
- Softness that shows only at 100% gives Fair, not Poor. Poor needs damage you can see in the whole frame.
- Extended-by-day genera (Alveopora, Duncanopsammia, Goniopora, Heliofungia, Plerogyra, Tubastraea): polyps out
  are normal, so Fair, not Poor. They are not Good, because the skeleton detail is hidden.
- Macro (Corallites): shallow depth of field and a soft background are normal; rate on the central corallites.
  A blurred branch across the front, or a sharp zone on one edge only, gives Fair.
- Between two levels, take the lower: past mistakes were almost always one level too high.
- Expect, on iNaturalist candidates, about 1 photo in 5 Good, 2 in 3 Fair, 1 in 7 Poor.
- Measured blind on 44 other photos Pierre rated (2026-11-03): 73% exact, every miss one level, misses now as often
  too low as too high (6 and 6). Before: 3 in 40 on 500 px sheets, 64% at full size with the old wording.

### `view`: Colony, Closer or Corallites

- `wide` (Colony): the whole colony, or enough of it to see its shape.
- `medium` (Closer, about 10-30 cm across): the surface pattern of many corallites, not the colony shape.
- `macro` (Corallites): a few corallites fill the frame, their structure visible.
- Two-view genera (`views` = wide, macro): `macro` is called Close-up; never use `medium`.

For a live photo, a view different from the manifest's becomes a "move to view" suggestion. For a candidate, it is
the view it would join if added.

### `aside`: set aside for what the frame shows (omit otherwise)

Never a genus (above, "Visual criteria only"); `genus` is no field (the checks refuse it).

- `cmp`: a look-alike comparison plate: an image made to compare corals, side by side, usually labelled. You read the
  layout (and its labels, if any), you do not identify the corals.
- `exclude`: unusable for good: no coral in view (water, sand, a diver only), a person or diver dominating the frame,
  a drawing, a diagram, an AI-generated image, heavy text overlay, an aquarium or tank, a museum specimen or bare
  skeleton, a specimen label or register page, a coral out of the water (collected, on a boat or a table).
  Also `exclude` (rules learnt from 85 photos Pierre rejected, 2026-11-03):
  - a hand covering about a fifth of the frame or more, or a coral held or out of the water;
  - another animal taking the eye (fish, nudibranch, sea star...) with the coral filling less than half the frame,
    or other animals that take the eye away from the coral even when it fills the frame (several shrimps on it).
    A single small crab or shrimp at the edge of a coral that fills the frame stays. This is a count of what is in
    view, as the fish's: never a claim that the photo's subject is another organism (the subject is the photo's
    genus, given);
  - labels, scale bars, rulers, markers or arrows over the subject, that a crop cannot remove without cutting the
    subject (in the note, what they cover), and a photo covered with arrows or markers all over;
  - a photo joining two photos (side by side or stacked; Pierre, 2026-11-03: no exception, not even two views of the
    same specimen).

  Never reasons to exclude or lower a photo (Pierre kept such photos): watermarks, logos, date stamps; extended
  tentacles. Labels, scale bars, rulers, markers or arrows are fine **only when the crop
  you suggest removes them** without cutting the subject (Pierre kept such photos after cropping them); otherwise
  `exclude`, above.

**What you set aside, Pierre does not see** (Pierre, 2026-11-03: the pre-sort takes everything obvious off his hands).
A candidate judged `aside: exclude` or `aside: cmp`, a near-duplicate (`dup`) or a photo of several corals (`multi`),
with no `unsure`, no longer comes up in the admin's Candidates: the auto-sort rejects it
(excludes it for `exclude`; a `cmp` stays set aside, the "set aside" toggle above the queue keeps it reachable), below
"What happens to a sure judgment". So be sure: at the least doubt, add `"unsure": ["aside"]` and it stays in his queue
(an `exclude` with `unsure` is not set aside).

Never `cmp` for IMR lecture photos; `exclude` only. A `note` is required.

### `multi`: several corals in frame (omit when false)

`true` when another coral takes a large part of the frame or competes with the subject for the eye (a visual count:
you do not name it). Such photos stay out of games
(they remain on the genus sheet). Not when the main coral sits in the middle and fills most of the frame and the
others are only small, partly visible bits at the edges (Pierre, 2026-11-01): the answer is obvious there.
A candidate marked `multi` with no `unsure` is set aside (above): it was 17 of the 85 photos Pierre rejected on
2026-11-03, and no photo he added was `multi` without doubt. When you are not sure the other coral matters, add
`"unsure": ["multi"]` and it stays in his queue.

### `unsure` and `note`

`unsure`: the fields you are not confident about, e.g. `["form"]`; never `"genus"` (the checks refuse it). `note`: at
most 140 characters, plain words on what you see, required when `aside` is set or `unsure` is not empty. A note names
no genus, neither the photo's nor a neighbour's ("another coral at the left", not "a Porites at the left").

### Growth-form pass (`"scope": "forms"`)

When asked for the growth-form pass only, write `{"genus": ..., "scope": "forms", "photos": {...}}` with just
`form`, `polyps`, `unsure` and `note`, for the photos flagged `form_todo` in the manifest (no IMR form guess yet,
or a guess flagged for a second look). The import then writes only the growth forms. A later full pass replaces
the file.

### Growth forms of game photos that have none (`tools/game_forms.js`)

Every photo a game can show needs a growth form, Pierre's or a guess: the quiz's mix-up montage and the Look-alikes
put side by side two photos of the same form (`tests/photos.test.js` lists the ones without as a warning). When asked to fill that gap,
`node tools/game_forms.js` lists those photos. They span the slate, Millepora and the bonus genera, which the
manifest does not hold, and they are a subset of the genus's `form_todo` photos, so the per-genus files above
cannot take them. Look at each one and judge it exactly as in the growth-form pass (same fields and rules), in one
file `{"note": ..., "scope": "forms", "photos": {...}}` (the pass of 2026-11-05: `judging/game-forms.json`), then run
`node tools/game_forms.js --apply <file>`: it checks every judgment as the import does and writes only `forms.json`
`gf` and `gunsure`, in the import's layout, never over a form Pierre gave.

## Per genus

### `duplicates`

Near-identical photos of one colony, by the shared definition ("Candidate pass" `keep`): a burst or the same framing,
with nothing new to see; another zoom, framing, angle or pose is not a duplicate. Give the one
to keep and the ones to drop. Keep the one that teaches the genus best on its own qualities (the features shown
plainly, then the better quality), whoever took it: no source priority, IMR's and Pierre's own included (rule P1,
`docs/rules/photos.md`). Pierre hides the drops himself, one by one.

### `featured`: up to 3 photos per view, best first

The photos that best teach the genus in that view.
- **No source priority** (rule P1, `docs/rules/photos.md`): lead with the easiest, most reference-like photos (the
  genus's features shown plainly, sharp, good light, true colours), whoever took them, IMR's and Pierre's own included;
  then Good before Fair. An IMR or Pierre photo comes first only when it is itself among the easiest. Between photos
  otherwise equal, the licence decides last: CC0, CC BY and Pierre's own before CC BY-NC (P1's tie-break).
- Only live photos (or candidates you also list in `add`), never `multi`, never a duplicate
  you drop, and different colonies when possible.
- Prefer photos that show what the IMR cues describe.
- The first Closer featured photo becomes the genus cover when Pierre has picked none (`app.js` `cover`): a
  mid-distance view, never macro, with no distractions.

### `add`: candidates worth adding

Candidates (`status: "candidate"`) Pierre should approve, in the view you gave them. Suggest candidates only for a
view with fewer than 3 Good or Fair live photos (Dauin first, then Philippines, then elsewhere), up to 3 per view,
chosen on their own qualities whoever took them: a photo's source is never a reason to add it or to leave it out
(rule P1; IMR's and Pierre's own are always evaluated, never added for their source).

## Candidate pass (`judging/cand/<Genus>.json`, `tools/judging_cand.py`)

Run on demand when Pierre asks for it (the admin's Candidates tab counts the candidates not judged yet). It covers
only the iNaturalist candidates waiting in `data/cand.json` (whole observations), so Pierre's swiper shows the most
useful photo of each observation and view first. Since 2026-11-03 what you are sure of is decided without him (the
auto-sort, below): he swipes only the doubtful photos and about 1 in 20 sure ones, as a check of your work. Pierre's
aim: real diversity of colonies and views, so the players learn the genus, not the photos.

1. `python3 tools/judging_cand.py sheets <Genus>` downloads the photos (500 px, `judging/cand/img/`, not in git)
   and builds one contact sheet per observation (`judging/cand/sheets/<Genus>/<observation>.jpg`, tiles numbered
   1, 2, 3...). It prints, per sheet, tile number → photo id. Open every sheet. When a tile is too small to judge
   (view, form), open `judging/cand/img/<f>.jpg`, or `python3 tools/judging_cand.py big <f>` for 1024 px.
   **Quality and crop are judged at full size** (Pierre, 2026-11-03: "I open the photo large and look at how sharp it
   is"): for every photo you keep (`best`, `alt`), run `python3 tools/judging_cand.py detail <f>` and open
   `judging/cand/detail/<f>.jpg`: the whole frame with a 10% grid, and three 100% crops (the two sharpest areas, the
   centre). Rate `quality` from the 100% crops, never from a sheet tile: on the 500 px sheets the pass agreed with
   Pierre on 3 photos in 40 (always too generous); at full size, 64%.
2. Write `judging/cand/<Genus>.json`: `{"genus": "<Genus>", "photos": {"<f>": {...}}}`, one entry per photo listed,
   with the fields and categories defined above (`view`, `quality`, `form`, `polyps`, `multi`, `aside`, `unsure`,
   `note`; `form` required, `x` when not visible; never `genus`) plus **`keep`**:
   - `best`: the most useful photo of its observation for this view (sharpest, the features of the view clearest).
     **Exactly one per observation and view**, among the photos not set aside.
   - `alt` or `dup`, by the definition shared by every subject (Pierre, 2026-11-24, «ok»;
     [the decision](../docs/decisions/2026-11-24-what-a-duplicate-is.md)): `alt`: another zoom, framing, angle or pose
     of the same animal or colony; `dup`: a burst or the same framing, with nothing new to see. **Corals, declared:**
     both are judged within one observation **and view** (rule P2: colony, close-up and corallites are separate views),
     so a zoom that moves the photo to another view is judged within that view (`best`, `alt` or `dup` there), not as
     an `alt` of the first.
     - `alt` here: another part of the colony, another angle, the colony shape where the best shows the surface,
       polyps out vs retracted.
     - `dup` here: over the `best` (a few centimetres apart), **or over a photo of the observation that is already
       live or added** (tiles marked "live" on the sheet, after the numbered candidates; Pierre, 2026-11-03: not only
       near-duplicates of another candidate). When every candidate of an observation and view is a `dup` of a live
       photo, that view has no `best`; otherwise give `best` to the best candidate as usual, even when a live photo
       already covers the view.
   - Omit `keep` when `aside` is set (`cmp` or `exclude`). A doubt on what to keep is `"unsure": ["keep"]`.
   For a `best` or `alt` photo, **`crop`**: `[left, top, right, bottom]` as fractions of the photo, read off the grid
   of its detail sheet. Trim only what distracts from the subject: another coral, sand, dark water, a diver, a blurred
   foreground; keep the whole subject (the colony for a Colony photo). Omit it when the frame needs nothing. The
   import keeps each trim at half its size (`CROP_K`: on 79 of Pierre's crops the pass cut twice as much as he does),
   and the admin shows the result on the candidate and applies it when he adds the photo; he can change it.
   An observation often holds several corals (the observer photographed the neighbours too). Every photo of it is
   taken as the observation's genus: you never say it shows another genus. Judge what you see: other corals that
   take a large part of the frame are `multi`; a photo whose subject is not the colony of the observation's other
   photos (another growth form, another place) keeps its `keep` (usually `alt`) with `"unsure": ["keep"]` and a note
   on what you see ("a branching colony, unlike the massive lobes of the other photos"), and Pierre decides.
   **Rules learnt from Pierre's rejections** (2026-11-03: 85 photos he rejected or excluded, each looked at). Set
   aside without doubt (he never sees them): a near-duplicate of a candidate or of a live photo of the observation
   (`dup`); several corals (`multi`, above); and the `exclude` cases of
   `aside` above (a hand over a fifth of the frame or more, a coral held or out of the water, another animal as the
   subject or other animals taking the eye off the coral, labels, scales or markers over the subject that no crop can
   remove, arrows or markers all over, two photos joined).
   Poor quality (1) is never set aside: it is a rating, and a Poor photo is added like a Fair one (rule P3;
   [docs/decisions/2026-12-10-coral-poor-enter.md](../docs/decisions/2026-12-10-coral-poor-enter.md)).
   Not set aside either: a subject under about a tenth
   of the frame gets quality at most Fair (2) and a note "small" (Pierre has kept such photos). Labels, scale bars,
   rulers, markers or arrows that a crop removes without cutting the subject: suggest that crop and keep the photo
   (the import keeps each trim at half its size, `CROP_K`, so the box you write must trim twice as far as the label
   reaches; when that would cut the subject, Pierre can still crop it by hand: `exclude` with `unsure`). Never
   reasons to reject: watermarks, logos, date stamps, extended tentacles.
3. `python3 tools/judging_cand.py --check <Genus>` until it passes, then `python3 tools/judging_cand.py` imports
   every passing genus into `data/suggest.json` `"cand"` (admin only: players never download it). Commit only
   `judging/cand/*.json` and `data/suggest.json`. Judgments of candidates added, rejected or excluded since stay in the
   file as history, and the `best` of an observation and view may be one of them; `python3 tools/judging_cand.py --check --backlog`
   (every genus, candidates not judged yet a warning) runs in CI.

### What happens to a sure judgment (auto-sort)

Pierre, 2026-11-03: "take the obvious off my hands, so I almost never validate candidates by hand". When he opens the
admin, every candidate you judged with no `unsure` (and no doubt raised by the photo metrics, below) is decided for
him in his draft, exactly as his own clicks would, and goes to the site with his next Publish (`autosort.js`
`autoSure`, admin `autoRun`):

| Your judgment (no `unsure`) | Done | Fields written |
|---|---|---|
| `keep: best` or `alt`, any quality (1-3), with `view` and `form` | added to that view, up to the cell's cap (Good first, Poor last; an `alt` of a colony already in the cell takes no room) | view, quality, growth form (+ polyps), the suggested crop |
| `dup` or `multi` | rejected (his ✕ Reject) | none |
| `aside: exclude` | excluded (his ×) | none |
| `aside: cmp` | nothing: Pierre's (it stays set aside) | none |

An `alt` enters like the `best` of its observation, as on every subject (the duplicate definition,
[docs/decisions/2026-11-24-what-a-duplicate-is.md](../docs/decisions/2026-11-24-what-a-duplicate-is.md); REE-422). A Poor
photo enters like a Fair one, as the fish's and the sea slugs' low-ease photos do, and the Poor photos the auto-sort had
rejected before come back the same way, unless Pierre touched them
([docs/decisions/2026-12-10-coral-poor-enter.md](../docs/decisions/2026-12-10-coral-poor-enter.md)). The rule has one
home for every subject, `autosort.js` `photoSure`.

Each field is checked on its own (keep, view, quality, form): about 1 in 20 sure candidates (`autoCheck`, fixed per
photo) is also shown to Pierre blind with a **Check** tag (a sure add is applied all the same, its add only; a sure
reject waits for his answer, out of play either way); his answer, and any later correction of an auto decision,
measure your agreement with him per field. A field whose agreement over its last 40 comparisons falls under its
threshold (keep 90%, view 85%, quality 73%, form 80%, after 10 comparisons) is flagged in the admin and still applied,
never switched off (Pierre, 2026-11-30 09:41 and 2026-12-09 20:46, REE-357). So `unsure` matters more than ever: a confident
wrong answer now reaches the site; a marked doubt costs one swipe.

Objective metrics (`tools/photo_metrics.py`, `data/metrics.json`: sharpness, size, colour cast) never decide; they only stop
a sure judgment they contradict (a Good photo under 1000 px or among the 5% softest candidates), which then goes to
Pierre with the reason, and they order the sure adds of a full cell (sharper first
within a quality).

## Ease: 1 to 5 (the same grid as the fish and the sea slugs)

Pierre, 2026-12-03 08:05-08:07 (REE-386): the corals get a judged ease from 1 to 5 on the grid every subject shares,
[GRID.md](GRID.md): the nine criteria of REE-275's "What makes a 5", the five levels, the code's shape and the caps are
written there once. This section holds only the coral lines. **The rubric is not in use yet**: only the calibration
batch of 142 photos is judged on it (`judging/coral-ease-calibration.json`, the report
[docs/reviews/2026-12-03-coral-ease-calibration.md](../docs/reviews/2026-12-03-coral-ease-calibration.md); a pass over more
than 100 photos needs Pierre's OK, rule P7), the quality 1-3 above stays what the app reads until the draw reads the
ease, and `judging/schema.json` has the `code` field but the import does not take it yet (`tools/judging_import.py`,
`tools/judging_cand.py`).
`tools/fish_judge.py` `RUBRICS` `"coral"` holds the code and its caps.

**The two criteria that follow the subject and the view**

Both follow the view, with no family exception (rule S1). Pierre, 2026-12-11 22:00 Manila, to this rewrite by view
with the mushroom-coral line below (REE-386, option 1 of
[the 2026-12-04 proposal](../docs/reviews/2026-12-04-fungiidae-zoom-levels.md)): «Oui, si tu veux, je suis pas
complètement convaincu, mais ok, pourquoi pas.» Accepted, with his reservation.

- **Reference pose** (`p`; `o` when the photo is off it):
  - Colony view (`wide`): the whole colony showing its growth form, close enough to read the form (the tips of a
    branching colony, the edge and stalk of a table, the plates of a foliose one). For a free-living mushroom coral
    (growth form `U`), the whole corallum from above or a slight three-quarter view from above (the dome of a domed
    disc), its outline and its mouth or mouths readable.
  - Close-up (`medium`) and Corallites (`macro`): the skeletal structure the genus is told by, facing the camera, at a
    zoom where it reads: separate corallites with their walls and septa; valleys and ridges with their septa where
    there are no separate corallites; the septa with their teeth or lobes for a mushroom coral or another single
    large polyp.
  - `o`: seen at an angle that foreshortens the form or the structure (a colony edge-on or from low down so its tips
    or top are lost, corallites or septa at a grazing angle, a mushroom coral from the side). It caps nothing: it is one
    shortfall, mild when the form or the structure still reads, strong when it does not.
- **Whole** is the whole of what the view asks for: the whole colony or the whole disc in the colony view; in a
  close-up, a field of the structure that reads across it (for a mushroom coral, a field of septa whose teeth read). A
  close-up that crops the colony or the disc is not partial.
- **Key characters**, by view: the growth form in the colony view (a mushroom coral: its outline and mouths); the
  corallite or septal structure in a close-up (a mushroom coral: its teeth and lobes), plain to see. A mushroom coral
  close-up with only a few teeth in frame and no landmark (the mouth, the margin or several septa) is one mild
  shortfall, because the tooth size its cues rest on cannot be read there. Polyps or vesicles covering the
  corallites hide them: a strong shortfall, except in the "extended by day" genera (`polyps`, above), where polyps out are
  how the genus is seen and cost nothing here (the fish's typical look, Q456, applied to a genus). Sediment, algae or a
  veil over the surface hide them too. This criterion has no tag: it moves the ease.

**The code** (the fish's seven positions, coral letters; [GRID.md](GRID.md) "The code")

| Position | Tag | Values |
| --- | --- | --- |
| 1 | pose | `p` reference pose, `o` off it |
| 2 | whole | `1` the whole of what the view asks for is in the frame; `0` partial: in the colony view the colony or the mushroom coral cut by the frame or hidden by a diver, a fish or another coral; in a close-up, the structure that carries the reading cut or hidden |
| 3 | light | `g` good: the coral well lit, its colours visible, whatever the background; `d` dim: the coral itself poorly or unevenly lit |
| 4 | colour loss | `0` none, `1` slight, `2` strong (the warm colours mostly gone), `3` monochrome; the water's effect, read on the colours shown: a pale or bleached live colony shows its own colour, which is not a loss |
| 5 | clarity | `s` the finest structures (septa and teeth, corallite walls, pores) crisp across the main subject, as quality Good's tests 1 and 2; `m` soft, or sharp on a part only; `b` smeared by motion, shake or a whole-frame veil |
| 6 | size | `l` the subject (the colony, the corallite field, the polyp) spans a third of the frame's width or more; `m` a sixth to a third; `s` under a sixth |
| 7 | count | `1` one coral; `s` several of one kind (a group of the same mushroom coral), the subject obvious; `o` other corals at the edges, partial or small, the main coral in the middle filling most of the frame; `k` another coral that could be named instead; `x` the subject is not obvious |
| flag | `w` | a visible watermark or text: caps nothing |
| last | ease | 1 to 5 |

The count follows rule P3: `k` and `x` are the photos marked `multi` above, which stay out of the games.

**Ease.** The levels of [GRID.md](GRID.md) "The five levels", read for corals: a **5** is the reference pose for its view
and form, whole, good light, sharp, large or medium, one coral, the key characters of its view plain, a clean
background; every one met is a 5. A mild shortfall costs one level: a slight oblique, dim light, a slight colour loss, a
busy background (other corals, a diver, clutter at the edges), a medium-small subject, a partial colony, a mushroom coral
close-up with only a few teeth and no landmark. **Caps** (the tool
applies them): `x`, colour loss `3` and `b` at most 2; colour loss `2` at most 3; a partial subject `0` at most 4;
nothing else caps. The quality calibration above (dark or blue water, a diver, a half-filled frame, warm light) was for
the fine-detail rating and holds for the clarity tag only: light, colour loss, background and size cost ease in their
own tags, as for the fish.

## Fish candidates

The fish candidates (`data/fish-cand.json`) are judged on the fish rubric, visual criteria only:
[`judging/FISH.md`](FISH.md) "Candidates" (`tools/judging_fish.py`, `judging/fish/<species id>.json`). Since 2026-11-09 (rubric 7) a photo whose
code passes the tile rule also gets the fish's box (`bb`, [`judging/FISH.md`](FISH.md) "The fish's box"), and the
photos already judged get theirs from a box pass (`python3 tools/fish_judge.py --boxes`).

## Workflow

1. `git pull`, then `python3 tools/judging_manifest.py`.
2. Go genus by genus in manifest order. For each genus: read its reference (`genera[<Genus>]`), look at every
   photo, write `judging/out/<Genus>.json`, then run `python3 tools/judging_import.py --check <Genus>` and fix
   every ERROR. Read the warnings and change your answer or confirm it (mark `unsure` if in doubt).
3. Save after each genus, so work can resume: a genus with a passing file is done.
4. When the batch you were asked for is done, run `python3 tools/judging_import.py` (it imports every passing
   genus). Commit only `judging/out/`, `data/suggest.json`, `forms.json`, `quality.json` and `picks.json`, on a new
   branch, and open a pull request. Do not merge it unless Pierre told you to.
5. Report: genera done, number of photos judged, how many `unsure`, and anything that surprised you.
