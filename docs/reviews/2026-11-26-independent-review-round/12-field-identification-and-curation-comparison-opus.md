# Comparison, perspective 12: field identification, taxonomy and scientific curation

| | |
|---|---|
| **Perspective** | 12. Field identification, taxonomy and scientific curation |
| **Linear issue** | REE-332 |
| **Reports** | D9Y: [Google Doc](https://docs.google.com/document/d/1s49XHfGJQMWkM82cpd9OZJmXEZbtbsrOpmftLg_Z2LA/edit) · K9H: [Google Doc](https://docs.google.com/document/d/1KEtKInV-WBFoY3vg41vzKY_wHpYBE5hC_dnnf0o362g/edit) (read from the local Markdown copy) |
| **Commit** | `7cbd5460db89b42e5d711f56ca8b098a4241440c` (checkout `/home/user/reefid-review-7cbd546`) |
| **Date** | 2026-11-26 |
| **Checked myself** | Coral photo pool after `curation.json` is applied (`core.js` `applyCuration`, `applySlots`); a 60-observation iNaturalist sample of the added coral candidates; the *Chromodoris* genus and species marks, the quiz fallback (`quiz.js` `fbLine`), Gosliner 2021 (PDF from the journal site); coral families of *Plerogyra* and *Physogyra*; the Holocentridae marks; WoRMS for *Diproctacanthus xanthurus*; the sea slug genus marks; the *Acanthurus pyroferus* juvenile line; Linear issue titles, and the descriptions of REE-190 and REE-156 |
| **Not read or checked** | No photograph viewed by me; the IMR slides, the Coral Finder and the field guides; the data look-alike counts (K9H §4.3); the fish and sea slug identifier samples of K9H §4.4 (not re-run); D9Y's six *C. dianae* previews |

## 1. What reading the two together shows

The two reports cover the same ground very differently. K9H is a broad audit: it counts and samples the material in all
three subjects, checks names against WoRMS, samples identifiers on iNaturalist, and judges the governance rules. D9Y
goes deep on a few cases and checks each one against primary literature, then turns them into a general argument:
a name, a description and a photo come into ReefID by separate routes, and nothing checks that they agree for the
question the learner is asked.

Each method catches errors the other misses. Both reports stopped at the same line, the "broad yellow mantle rim" of
*Chromodoris dianae*. K9H doubted it, found that the cited web page says it, and recorded the line as faithful to its
source. D9Y read the primary revision and found the line wrong for the very pair it is meant to separate. On this
evidence, K9H's "no error in 110 marks" says little about the true error rate of the draft marks. It also shows that a
script check, which proves a quote exists, is not a check on content.

On the other hand, one headline finding of K9H does not hold at the commit, and the recommendation built on it changes
(section 3).

## 2. Where they agree, and the agreement holds

**The coral family labels are inconsistent.** Both reports found the same two divergent families. *Plerogyra* shows
Euphylliidae and *Pachyseris* shows Agariciidae, while the WoRMS tree and the project's own data give Plerogyridae and
Pachyseridae. I confirmed that `data.json` line 22 gives *Plerogyra* `"fam":"Euphylliidae"`, while the extra genus
*Physogyra* (line 165) has `"fam":"Plerogyridae"`. The family filter (`learn.js:185`) reads the same field. These
are one finding confirmed twice by reading the same code, not two pieces of evidence. The fixes converge too. Keep
IMR's wording as an attributed course value (rule C1) and show the current family beside it where they differ. D9Y
adds that the filter should find the genus under its reference family. The risk is low for IMR, whose trainers
explain the convention, and higher for another organisation or an open edition. Not covered by an REE issue that I
found; REE-294 (IMR layer) is adjacent.

**The draft marks need a review, and one curator is not enough.** K9H counts 762 agent-drafted species marks (597 fish,
165 sea slug). D9Y finds that the 165 sea slug marks are all drafts, that 114 rest on a single source record and that
106 cite only SEASLUG.WORLD. Both credit the "Draft, not yet reviewed" label and the per-line sources. They split on
the remedy. K9H wants rule C2 widened to admit a dated statement signed by a named specialist, plus one outside
reviewer per subject. D9Y wants specialist checks on bounded pairs of images. The *C. dianae* case points to a narrower
lesson. The primary paper existed and was linked in the project's own record (`tools/seaslug_source.json`, pair
`gosliner2021-alcalai-dianae`), with the note "the paper not read (its DOI answered 503)". C2 did not block the fix.
The fix needed the primary source to be read. I fetched it from the journal's site on 2026-11-26. A "primary source
read" requirement for marks on declared look-alike pairs would have caught this case within the current rules. K9H's
named-reviewer source is a rule change and needs the owner's OK.

**A photo has limits, and the app should teach them.** K9H recommends questions whose correct answer is a coarser
rank ("mushroom coral, genus not readable"). D9Y recommends scoring justified abstention and exercises on which view
to request (*Galaxea* tentacles hiding septa, *Euphyllia* against *Fimbriaphyllia* tentacle tips). Both tie this to
survey labelling. Both also note that rule L15 deliberately makes "ID on ideal photos" the short-term goal, so this is
a choice the owner has already made, not an oversight. The case for revisiting it is strongest for IMR, because
ReefCloud point labels accept coarser ranks. REE-252 ("which views identify at which rank") covers part of this.
REE-174, REE-58 and REE-320 cover the transfer test.

**Photo identity is taken as given.** Both quote the judging rubrics: the fish rubric for K9H, the sea slug rubric for
D9Y. Both state that photo quality is judged, never the photo's identity. Both want identity recorded separately from
the rank a photo can support. K9H brings numbers (section 4.2). D9Y brings the distinction between an observation's
identity, which may rest on several photos, and what one cropped photo shows. Neither report mentions REE-190 (Done):
one of IMR's two coral experts played the game, found photos that were wrongly identified, and an audit of unverified
coral photos followed. A real error route therefore exists, through expert flags, and it has already worked once. What
is still missing is a measured error rate.

## 3. The disagreement that changes the recommendation: how much coral material there is

K9H §4.1 says the coral game holds "278 field photos from 148 colonies (a median of 4 colonies per genus)", 193 of
them the owner's own, and makes "widen the coral base" its first recommendation, with a floor of 12 to 15 colonies per
genus. D9Y does not count the coral material.

K9H's own script (`work/12/coralobs.py`) counts only the static `views` and `more` lists in `data.json`. At the commit,
the app applies `curation.json` at load time (`core.js:688`, pool files `data.json` and `curation.json`;
`app.js:4309` reads `curation-play.json`, which is curation.json minus fields the app never reads). `applyCuration`
(`core.js:4398-4404`) moves every candidate listed in a genus's `add` list into that genus's `views`, and
`applySlots` (`core.js:4535`) puts all of those field photos into the game, except multi-coral photos and photos marked
reference-only. The `gid` filter (`app.js:2084`) applies only to the bonus genera.

I rebuilt the pool for the 39 slate genera: static views plus the added candidates, minus excluded, hidden and skeleton
photos (`scratchpad/cmp12/coral3.py`). It holds about **1,425 field photos from about 1,027 observations, with a median
of 27 per genus**, plus 118 lecture photos. The owner's own photos are 282, about 20%. My reconstruction does not
subtract multi-coral or reference-only photos, so the true figure is slightly lower. The genera that remain thin are
*Anacropora* (4 observations), *Astrea* (5), *Goniastrea* (14), *Lobactis* (15) and *Lithophyllon* (16). *Montipora*
(35), *Porites* (45) and *Acropora* (47) are not thin.

Some of K9H's coverage examples also fail. *Echinopora* includes 9 photos labelled *E. lamellosa*, a plating species.
*Goniastrea* includes *G. minuta* and *G. stelligera* as well as *G. pectinata*. The 807 candidates still waiting
(`data/cand.json`) are counted correctly.

**Consequence.** The general "widen the base" recommendation drops to a short list of genera and a coverage table of
growth forms against colonies, which is still a useful idea. Whether 27 colonies is enough for the most variable genera
is a question for the learning perspective, not settled here.

**The identifier finding survives on the true pool.** K9H's identifier statistics were drawn from the same 148
observations, most of them the owner's. I sampled 60 of the 887 added observations that are not the owner's, on
iNaturalist on 2026-11-26 (`scratchpad/cmp12/inat_added.py`, seed 12). Results: 40 Research Grade and 20 Needs ID; 34
with exactly one identifier besides the observer; the same single identifier in 43 of 60. Rule P1 explicitly trusts
that identifier for the Philippines (`docs/rules/photos.md:56`). So the single-identifier dependence that K9H describes
is real and, if anything, larger in the actual pool. The project chose it knowingly. What is missing is a check of that
identifier's agreement with a second specialist on a sample. This is plausible as a risk, not shown as an error.

## 4. Discoveries in only one report

### D9Y only (all three verified)

- **The *Chromodoris* genus mark contradicts a species in the pool.** Both genus marks assume dark lengthwise lines
  (`tools/seaslug_cues.json:441-451`; sources from 2012 and the Sea Slug Forum). *C. kalawakan*, described in 2020 and
  recorded in the project's own ledger as the guide's former "Goniobranchus sp. 43" (`data/points.json:927`), has
  translucent white with opaque white spots and no dark lines, as its own species marks say. It has 30 photos in
  `seaslug-game.json`. For a sea slug genus, `app.js:1080` sets `qt` to the marks, and `fbLine` (`quiz.js:1289-1290`)
  falls back to `g.qt[0]` without reading the photo. A player can therefore be told "dark, often black lines" under a
  photo with none. This is established in code; that a player has received it is not observed. The fix is small and
  generalises: a genus cue should hold for every species in play, or the feedback should say which form it
  describes.
- **The *C. dianae* rim line is wrong against the primary source.** Gosliner 2021 (p. 8 and fig. 8, read by me)
  separates the pair by the head (an arch in *C. alcalai*, spots in *C. dianae*) and the gills (a double spiral
  against a ring). It describes *C. dianae*'s margin as a less obvious, diffuse white edge, with orange spots present
  or absent: no broad yellow band. The same passage also weakens the other *C. dianae* mark ("orange right down to their
  base"): the gills often have dark brown or black at the base. The marks are species-sheet material, so their effect is
  smaller than a genus cue in feedback. The pair is declared, however, and the ledger point `seaslug-alcalai-dianae`
  already doubts older *C. dianae* photos.
- **The *Acanthurus pyroferus* juvenile line is inconsistent with the project's own sources.** The juvenile line opens
  with "Yellow juvenile" (`tools/fish_juveniles.json:60`, from an Australian source), while the look-alike pair M1
  quotes Randall: in the western Pacific the young usually mimic *Centropyge vrolikii*, which is not yellow. D9Y holds
  up the M1 pair as a model (a named rival, a source per side, life stage and region checked) and K9H does not
  discuss it. I agree that it is the best pattern in the fish material.

### K9H only

- **Identical marks on a declared look-alike pair** (verified). Soldierfishes and Squirrelfishes carry the same
  FishBase family marks (`fish.json:117`, `119`), copied from the shared family page Holocentridae. The IMR cues do
  separate them. The standard field character, the cheek spine of squirrelfishes, is absent.
- **A stale taxonomy note** (verified). `tools/taxonomy.json:760` records *Diproctacanthus xanthurus* as a "superseded
  combination" of *Labropsis xanthura* (WoRMS record dated 2025-10-27). The WoRMS REST service returned "accepted" for
  AphiaID 218970 on 2026-11-26. This is one source read twice, by K9H and by me. The point is general: date the "now X
  in WoRMS" notes and refresh them on a schedule.
- **Sea slug genus marks that cannot be seen** (verified for five). *Nembrotha* ("feeding on sea squirts"),
  *Gymnodoris* ("a hunter that eats other sea slugs"), *Elysia*, *Phestilla* and *Tenellia* have only diet, habitat or
  behaviour marks. These are the units the game asks. *Ardeadoris* and *Verconia* have no marks, with a recorded reason
  (`tools/seaslug_cues.json:1259-1260`) and an open issue (REE-156). Leaving them blank is a defended choice; the
  non-visual marks are not. Because the fallback above shows `qt[0]`, these lines can also appear as feedback.
- **Species captions on coral photos and a misspelling** (misspelling verified). "Echinopora pacificus" appears 9
  times in `data.json`. The point about captions is reasonable: species names on coral photos read as fact while the
  game asks only the genus.
- **Data look-alikes from very few confusion events** and **77% of fish photos from outside the Philippines** (neither
  re-run by me). Both deserve a second look at species level.

## 5. Existing choices the reports defend well

K9H names, and D9Y implicitly relies on, the following: a source on every line; the ledger of points
(`data/points.json`), which already held many of the issues both reviewers raised; one written presence rule;
`tools/taxonomy.py`, which reports differences and never renames; visible draft labels; teaching sea slugs at genus,
which Layton et al. 2018 support (both reports cite it, so it is one source); and leaving undescribed the species that
sources cannot separate. D9Y adds that the verb "resembles" keeps unresolved ecology out of an identification lesson.
None of these should be undone in a redesign.

## 6. What remains open, and what needs real people

- **Error rate of photo identity.** No report measured it. K9H's 3 to 5% applied to fish is an extrapolation from
  other groups and is labelled as such. REE-190 shows errors exist in coral photos. A blind second-specialist check of
  a random sample per subject, as K9H proposes, would settle it. The decision it would change: whether species-level
  duels and achievements need an identity grade before they count.
- **Accuracy of the draft marks.** One confirmed error among the marks examined against primary literature, from a
  deliberately chosen case. That fits a non-trivial error rate on single-source marks but does not measure it. A
  primary-source pass over the declared look-alike pairs first would bound it where it costs most.
- **Transfer to survey photos (IMR).** Both reports converge: paired labelling of the same ReefCloud images before and
  after training, scored by rank, with abstention counted. The behaviour to check with RAs is whether they label more
  consistently with each other and choose a coarser rank when the photo calls for it. It is also worth checking whether
  learners read "More details" and the draft labels at all (K9H).
- **For other organisations and an open edition.** The family conventions, local morph choices (the surgeonfish
  juvenile) and Australian-sourced marks all need a regional check. D9Y's point that an adopter can keep the anatomy
  and swap the local examples applies.

## For the synthesis

1. **Coral material is not thin overall; K9H's count missed curation.** About 1,425 field photos from 1,027 colonies,
   median 27 per genus, once `curation.json` adds are applied. Thin: *Anacropora*, *Astrea*, *Goniastrea*, *Lobactis*,
   *Lithophyllon*. Established (code and data at the commit). IMR. No REE issue.
2. **Feedback can contradict the photo.** The *Chromodoris* genus cue fails for *C. kalawakan*, and non-visual sea slug
   genus marks reach the same fallback (`quiz.js` `fbLine`). Make genus cues hold for every species in play, or show
   one visible in the current example. Established in code; learner exposure open. All deployments. REE-156 adjacent.
3. **Source fidelity is not correctness.** The *C. dianae* rim line contradicts Gosliner 2021, and the surgeonfish
   juvenile line contradicts the project's own Randall quote. Read primary sources for declared look-alike pairs first;
   consider a named-reviewer source (needs the owner's OK). Established for these cases; overall rate open. All
   deployments.
4. **Photo identity needs a grade and a measured error rate.** Single-identifier dependence holds on the real coral
   pool (34 of 60 sampled). Do a blind second-specialist sample. Plausible risk; rate open. IMR first. REE-190 (Done)
   is the precedent.
5. **Family labels and dated taxonomy notes.** Show the current family beside IMR's; date the "now X" notes. Established.
   Matters most for an open edition. REE-294 adjacent.
