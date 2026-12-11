# The 1 to 5 grid every subject shares

One grid grades a photo's ease for a beginner, for the fish, the sea slugs and the corals (rule S1: one engine, a named
exception only where the subject differs). Pierre, 2026-12-03 08:05-08:07, on the corals: «Du coup ça serait quoi la grille?
Les critères de photographie sont les même non?», then «ok» to the nine criteria of REE-275's "What makes a 5"
([the study](../docs/reviews/2026-11-24-reference-poses.md)) on the same 1 to 5 scale. Seven of the nine are the same
for every subject. Two follow the subject and the view: the reference pose, and the key characters.

Each subject's own file holds its tags, its caps and its worked rules: [FISH.md](FISH.md), [SEASLUG.md](SEASLUG.md) and,
for the corals, "Ease: 1 to 5" in [BRIEF.md](BRIEF.md). This file holds only what they share and says where they
differ. The tool that applies the caps is `tools/fish_judge.py` `cap`, one function with a rubric per subject
(`RUBRICS`): a typed ease never breaks them. Where this file and a subject file disagree on a tag or a cap, the subject
file and the tool are what is applied.

## The nine criteria

| Criterion | Every subject | Its tag in the code |
| --- | --- | --- |
| Pose by body shape | follows the subject: the reference pose of the subject and the view | position 1 |
| Whole | the whole of what the pose asks for is in the frame and visible; cut or hidden is partial, one step lower at most 4 | position 2 |
| Key characters | follows the subject: what a beginner must see to name it; hidden or withdrawn is a shortfall | no tag: it is in the ease |
| Sharp | sharp where the characters are; a strong blur (`b`) is at most 2 | position 5 |
| Size | `l` a third of the frame's width or more, `m` a sixth to a third, `s` under a sixth | position 6 |
| Natural colours | colour loss `0` none, `1` slight, `2` strong (at most 3), `3` monochrome (at most 2) | position 4 |
| Light | the light on the animal or colony, whatever the background: `g` good, `d` dim | position 3 |
| Background | a busy background is one mild shortfall, never more | no tag: it is in the ease |
| One subject | count `1` one, `s` several of one kind, `o` another in view that cannot be taken for it, `k` one that could, `x` the subject is not obvious (`x` is at most 2) | position 7 |

### The two that follow the subject

| | Fish | Sea slugs | Corals |
| --- | --- | --- | --- |
| Reference pose (`p`) | the profile: the flank faces the camera; from above (`d`) for flatfish and stingrays, by the external sources, and seamoths, by Pierre (FISH.md "The reference view") | from above, from the side or both together (dorsal, lateral, dorso-lateral) | by view: the whole colony (or mushroom coral), its form readable; in a close-up, the structure its genus is told by, facing the camera, readable |
| Off the pose | oblique `o`, no cap; head-on `h`, tail `t` and top `d` views at most 4 (for flatfish, stingrays and seamoths, the side view `p` instead of `d`) | dorsal and dorso-lateral `o` are good views and cap nothing; head-on and rear at most 4; ventral `v` at most 3 | oblique `o`, no cap |
| Key characters | the family's shape and pattern plain to see | rhinophores and gills showing (flag `f` when withdrawn or hidden) | by view: the growth form in a colony view; the corallite or septal structure in a close-up |

The coral lines follow the view, with no family exception (rule S1); BRIEF.md "Ease: 1 to 5" spells them out. A close-up
asks for corallites with their walls and septa, valleys and ridges with their septa, or, for a mushroom coral or another
single large polyp, the septa with their teeth or lobes. A mushroom coral close-up with only a few teeth in frame and no
landmark (the mouth, the margin or several septa) is one mild shortfall: the tooth size its cues rest on cannot be read
there. Pierre, 2026-12-11 22:00 Manila, to that rewrite with the mushroom-coral line (REE-386, option 1 of
[the 2026-12-04 proposal](../docs/reviews/2026-12-04-fungiidae-zoom-levels.md)): «Oui, si tu veux, je suis pas
complètement convaincu, mais ok, pourquoi pas.» Accepted, with his reservation.

## The five levels

The fish's scale, in subject-neutral words; each subject file says what counts as mild and strong for it.

- **5 very easy**: the reference pose, whole, good light, sharp, large or medium, one subject, its key characters plain,
  natural colours. A field-guide photo. A photo that meets every one is 5: no better photo is held in reserve.
- **4 easy**: as 5 with one mild shortfall (a slight oblique, dim light, a slight colour loss, a busy background, a
  medium-small subject, a partial subject).
- **3 medium**: two mild shortfalls, or one strong one (a marked oblique, a strong colour loss, a small subject, key
  characters partly hidden).
- **2 hard**: several strong shortfalls, murky water, a tiny subject, an unclear subject.
- **1 very hard**: the subject is hard to find or to see at all.

Between two levels, take the lower ease. Never type a lower ease to hold a photo back, nor a higher one to push it.

## The code

Every subject's code has the same shape, so whatever reads one subject's tags reads another's (`core.js` `refScore`,
`refLevel`): seven characters, then the flags, then the ease digit.

| Position | Tag | Fish | Sea slugs | Corals |
| --- | --- | --- | --- | --- |
| 1 | pose | `p o h t d` | `p o h t d v` | `p o` |
| 2 | whole | `1 0` | `1 0` | `1 0` |
| 3 | light | `g d n` | `g d` | `g d` |
| 4 | colour loss | `0 1 2 3` | `0 1 2 3` | `0 1 2 3` |
| 5 | clarity | `s m b` | `s m b` | `s m b` |
| 6 | size | `l m s` | `l m s` | `l m s` |
| 7 | count | `1 s o k x` | `1 s o k x` | `1 s o k x` |
| flags | | `j c a w` (`p`, `r` added by the tool) | `j c a w f` | `w` |

## What stays different, and why (rule S1)

- **Pose and key characters**: above, by the subject's body and how it is identified.
- **Fish only**: the night livery `n` (a night colour pattern unlike the day one), the phase flag `p` and the reference
  flag `r` (added by the tool).
- **Sea slugs only**: the ventral view `v` and the flag `f`.
- **Corals only**: no head-on, rear or top view (a coral has no front: the pose is the reference or it is off it), and
  no juvenile, camouflage or out-of-water flag (a coral out of the water is excluded, BRIEF.md "aside"; nothing in the
  coral judging tags a juvenile or a camouflaged colony).
- **The same by decision, not by accident**: a juvenile caps nothing (fish, Q435; sea slugs, 2026-11-24), a watermark
  caps nothing (Q373), strong blur is at most 2, a partial subject is at most 4 (Q458 step 1).
