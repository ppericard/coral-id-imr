# Engine rewrite, PR 1: four readings of the real answer log (2026-12-07)

**Status: a study (read-only, Part of REE-395).** It changes no code of the app, no sheet tab and no rule. It is PR 1 of
the ordered PR list on REE-395 ("The rewrite as an ordered PR list", 2026-12-07 20:43 Manila, and its correction of
20:46), which Pierre approved with PRs 1 to 10 at 20:49. Sources: the synthesis's section 11 (branch
`claude/ree-395-synthesis`) and the comparison's section 7 (branch `claude/ree-395-comparison`). Written against
`origin/main` at `49144571`. Scripts: [tools/studies/ree395/rewrite-pr1/](../../tools/studies/ree395/rewrite-pr1/README.md).
No player is named (rule D2); devices appear as local labels D1, D2..., in order of first appearance in this extract.

**Labels (rule W11).** [measured]: computed on the log read at 20:50 Manila on 2026-12-07. [inferred]: this note's
reading of a measure. Players are the unit (rules L11, L12): every comparison is given per device, with the pooled figure
beside it. "Right − expected" is right minus the app's full prediction (`core.js` `holdE`: the logged Expected with the
format's offset), in points.

**Pierre's words that set the scope.** Reading 1 is general: «je comprends pas pourquoi la première pull request elle ne
parle que de Heliofungia, parce qu'en fait c'est un exemple parmi d'autres et ça a bloqué une personne, un joueur»
(2026-12-07 20:46). Every species of every unit of every subject is read, and *Heliofungia* is one row among them.

## Summary

1. **Atypical species** [measured]. Corals: 79 species with 10 answers or more in 30 genera that show two species or
   more; the spread of the species' own miss odds, net of the noise, is τ = 0.57 logits (a species one τ above its genus
   is missed about 1.8 times as often in odds). Three species stand out after shrinkage: *Pocillopora acuta* (65% missed
   against 18% for the rest of *Pocillopora*; 13 of its 20 misses named *Stylophora*), *Heliofungia fralinae* (28%
   against 4%; *Fungia* 3, *Lithophyllon* 3) and *Acropora echinata* (40% against 9%; *Anacropora* 3). Only *H.
   fralinae* is worse for every device that informs it (3 of 3). Fish: 125 species with 10 answers or more, no spread
   left after the noise (τ = 0), so none is flagged; sea slugs: no species with 10 answers.
2. **The guess** [measured]. On naming questions (4 names, k4, k2, k3), one device left out, the computed guess with
   recognition taken from the logged prediction has a lower log-loss than today's prediction for 7 of 9 fish devices
   (median −0.019 nats per answer), whatever the prior's weight. On the corals it ties: 6 of 10 devices better (median
   −0.006) at the declared weight, 4 to 8 of 10 under the two others. It names the wrong name given far better than
   chance: the corals' given name is its likeliest 55% of the time (uniform 33%), the fish's 44%.
3. **The return after a miss** [measured]. Corals, the same photo within the next 200 answers of the device: 25.5%
   after a miss against 14.0% after a right answer before the selection record (9 devices; 7 of 7 devices with 10 of
   each higher after a miss), and 14.3% against 10.7% under `SEL_V` 2, the cap (2 devices, 161 misses). The mix-up pair
   comes back within 2 answers after 50 to 55% of the coral misses and 63 to 78% of the fish misses, in every version.
   Fish photos almost never come back (0 to 2% after a miss). Under `SEL_V` 1, 50 coral misses from 2 devices: too few.
4. **Stock and burst** [measured]. Corals: 1,539 photos over 39 genera in the game (median 39 per genus, least 8);
   a device with 20 answers or more on a genus has seen a median 60% of its photos, and 15 of those 56 device-genus
   pairs have fewer than 10 unseen left. Poor-quality photos: 35 in all, none in 19 genera. Fish: 26,534 photos, median
   178 per family, 1.7% seen. **The burst**: on the corals, an answer that follows the first answers on 2 new genera
   within the device's previous 20 answers is 5.0 points under expected (device mean), against +3.7 with none; 7 of 8
   devices are lower after new genera (median −3.4 points). The fish show none (median +0.2, 2 of 4 devices lower).

**What it implies for PRs 5 to 7** (section 6): the corals' species level carries information worth its own part (PR 5);
the player state should widen after openings and keep the missed photo's return in view (PR 6); the computed guess is
supported for the fish and needs a pair prior (declared look-alike, shared form) before it can beat today's offsets on
the corals' 2-plausible questions (PR 7).

## 1. What was read

- **The log** [measured]: the Answers tab, 11,747 rows (sheet rows 2 to 11748, the tab's row count read first), from
  2026-11-01 19:54 to 2026-12-06 18:45; columns B to O, Q to W and Y to AC, in three chunks; never A (Name), P (Typed)
  or X (Rejected tries). 17 devices; 7,481 rows carry one (the Device column starts at row 4268). Scored answers (no
  wink, no live): corals 7,389, fish 4,180, sea slugs 168. No answer was logged on 2026-12-07 before the read.
- **The content** (public, the checkout): the games' photos per unit and their descriptors (`analysis.js` `photoMeta`,
  `photoMetaFish`), the photos' species.
- The extract was saved outside the repository and deleted after the run (rule D2).

## 2. Reading 1: atypical species, in every unit

**Method.** Every scored answer whose photo's species is known (the Species shown column, else the photo record's
taxon), grouped by the unit asked (the genus for corals and sea slugs; the family, or the genus where a genus was asked,
for the fish). For each species: its misses against its unit's other species, as a log odds ratio (0.5 added to each
cell); shrunk toward the subject's typical species by empirical Bayes (DerSimonian-Laird between-species variance) over
the species with 10 answers or more. A species is flagged when its shrunk log odds stand 1.645 posterior sd away from the
subject's typical species. Per player: the Mantel-Haenszel odds over devices, and how many devices with 3 answers or more
on the species and on the rest of its unit miss the species more often. Its right − expected is beside its unit's
others': the app's prediction already holds each photo's own difficulty, so a species priced right shows no gap there.

| Subject | Answers with a species | Units with 2 species or more | Species | With ≥ 10 answers | With ≥ 30 | τ (logits) | Atypical | Easier |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Corals | 4,316 | 30 | 118 | 79 | 37 | 0.57 | 3 | 4 |
| Fish | 4,180 | 61 | 606 | 125 | 5 | 0 | 0 | 0 |
| Sea slugs | 145 | 18 | 66 | 0 | 0 | not estimable | | |

**Corals: the species ranked by their shrunk odds** (the top ten; misses in %, the unit's other species beside them).

| Genus | Species | Answers | Missed | Rest of genus | Shrunk log odds (sd) | MH odds over devices | Devices worse / informative | Right − expected: species, rest | Wrong names given (misses) | Flag |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| *Pocillopora* | *P. acuta* | 31 | 64.5 | 18.1 | 1.35 (0.34) | 16.0 | 2 / 2 | −34.3, +6.9 | *Stylophora* 13, *Tubastraea* 1, *Alveopora* 1 | atypical |
| *Heliofungia* | *H. fralinae* | 29 | 27.6 | 4.3 | 1.02 (0.41) | 5.1 | 3 / 3 | −9.9, +9.9 | *Fungia* 3, *Lithophyllon* 3, *Plerogyra* 1 | atypical |
| *Acropora* | *A. echinata* | 15 | 40.0 | 9.1 | 0.96 (0.41) | 5.0 | 1 / 1 | −21.9, +6.5 | *Anacropora* 3, *Cyphastrea* 1, *Leptoria* 1 | atypical |
| *Favites* | *F. pentagona* | 13 | 46.2 | 17.5 | 0.67 (0.42) | 2.0 | 0 / 1 | −14.9, +10.2 | *Diploastrea* 2, *Astrea* 2 | |
| *Porites* | *P. rus* | 23 | 39.1 | 18.9 | 0.58 (0.38) | 2.7 | 1 / 2 | −19.0, +2.2 | *Montipora* 3 | |
| *Lobophyllia* | *L. flabelliformis* | 30 | 23.3 | 8.5 | 0.56 (0.42) | 4.5 | 3 / 5 | −10.5, +3.2 | *Plerogyra* 2 | |
| *Acropora* | *A. subglabra* | 16 | 25.0 | 10.4 | 0.54 (0.42) | 3.0 | 0 / 0 | −7.3, +5.3 | *Montipora* 2 | |
| *Tubastraea* | *T. coccinea* | 46 | 23.9 | 13.3 | 0.46 (0.35) | 2.0 | 2 / 3 | −3.9, +10.9 | *Alveopora* 3, *Heliofungia* 3, *Goniopora* 2 | |

The easier end: *Heliofungia actiniformis* (116 answers, 4.3% against 27.6%), *Galaxea fascicularis*, *Pocillopora
grandis* and *Tubastraea micranthus*, flagged easier; in a genus with two species in play, one species' excess is the
other's deficit, so *H. actiniformis* is the mirror of *H. fralinae* [measured].

**Fish: the largest raw gaps** (none survives the shrinkage: τ = 0; most families hold many species with few answers
each). *Scolopsis affinis* (18 answers, 39% missed against 10% for the rest of the coral breams; *Snappers* 4,
*Emperors* 2), *Sufflamen chrysopterum* and *S. bursa* (27% against 8%; *Filefishes*), *Neochirus brachyptera* as
logged (25% against 2% for the rest of the lionfishes; *Scorpionfishes* 2), *Plectorhinchus picus* (20% against 4%). Each rests on 1 or 2
devices.

**Reading** [inferred]. The corals' species level is real and moderate (τ = 0.57 logits over 79 species) and
concentrated: three species carry most of it, and each has one dominant wrong name (*Stylophora* for *P. acuta*, the
other free-living mushrooms for *H. fralinae*, *Anacropora* for *A. echinata*). The app's prediction does not absorb
it: the atypical species sit 10 to 34 points under expected while their genera's other species sit 7 to 10 above, so
the photo's own difficulty, learned from a handful of answers, has not caught up. Only *H. fralinae* is worse for every
device that informs it; the other two rest on 1 or 2 devices. This serves REE-397 (e) (the per-species misses first)
and REE-398's flagged genera.

## 3. Reading 2: the computed guess against `plausibleK` and `confTerm`

**Method.** Naming rows: 4 names shown, a photo-naming format (k4, k2, k3), the logged Expected, the key among the
choices; typed answers left out. Three predictions on each row:

- **Today**: `holdE`, i.e. g = 1/k (k from `plausibleK`, logged in the mode) + (1 − g) R σ(z + the format's offset),
  with z net of the player's own mix-ups (`confTerm`, the scoring record's `c`).
- **Computed** (S5 section 4.3, the Nedelsky rule): the same recognition s = R σ(z + c) (`confTerm` taken back out, no
  format offset), and G = E[1/(1 + N)] over the three wrong names shown, each kept (not ruled out) with a chance q of its
  directed pair (key shown, wrong name offered). q is estimated on the other devices only (one device left out) by a
  fixed point: picks of that wrong name = q × Σ (1 − s) E[1/(2 + N₋b)], shrunk toward the subject's pooled q with a weight
  α = 2 expected picks (declared before the run). P = G + (1 − G) s.
- **Computed, personal**: q shrunk further toward the device's own earlier picks of the pair, in time order (weight 3).

Rows without a device train every fold and score none; devices with 100 naming answers or more are scored.

| Subject | Naming rows | Scored | Devices | Log-loss today | Logged Expected alone | Computed | Computed, personal | Devices better (computed / personal) | Median difference per device (nats) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Corals | 5,148 | 2,993 | 10 | 0.481 | 0.508 | 0.479 | 0.476 | 6 / 8 | −0.006 / −0.006 |
| Fish | 3,297 | 1,997 | 9 | 0.374 | 0.375 | 0.355 | 0.353 | 7 / 8 | −0.019 / −0.018 |
| Sea slugs | 131 | 128 | 1 | 0.426 | 0.426 | 0.429 | 0.428 | 0 / 0 | |

**Sensitivity to the prior's weight α** (pooled log-loss, devices better): corals α = 0.5: 0.475, 8 of 10; α = 5:
0.487, 4 of 10. Fish α = 0.5: 0.352, 7 of 9; α = 5: 0.356, 7 of 9. The fish's result holds under every weight; the
corals' does not.

**Per device, corals** (log-loss per answer): D12 573 answers, today 0.557, computed 0.564; D6 524, 0.458, 0.461; D15
516, 0.485, 0.486; D11 312, 0.520, 0.499; D8 309, 0.352, 0.344; D9 192, 0.559, 0.548; D13 167, 0.483, 0.472; D2 142,
0.461, 0.493; D1 135, 0.445, 0.440; D17 123, 0.362, 0.355. **Fish**: D8 430, 0.237, 0.220; D9 392, 0.454, 0.423; D6
363, 0.360, 0.324; D1 150, 0.441, 0.461; D12 142, 0.489, 0.468; D10 140, 0.523, 0.504; D2 135, 0.243, 0.230; D17 130,
0.232, 0.203; D15 115, 0.566, 0.579.

**By format and look-alike** (right %, predicted %, scored rows).

| Subject | Rows | n | Right | Today | Computed |
| --- | --- | --- | --- | --- | --- |
| Corals | k4 | 1,643 | 77.5 | 75.4 | 81.1 |
| | k2 | 1,158 | 83.9 | 81.7 | 75.1 |
| | k3 | 192 | 73.4 | 71.6 | 73.2 |
| | a look-alike among the choices | 919 | 61.6 | 70.9 | 74.3 |
| | none | 2,074 | 87.8 | 80.6 | 80.1 |
| Fish | k4 | 1,614 | 89.2 | 82.8 | 89.2 |
| | k2 | 379 | 78.1 | 78.1 | 77.6 |
| | a look-alike among the choices | 437 | 70.0 | 76.5 | 83.0 |
| | none | 1,560 | 91.7 | 83.3 | 88.1 |

**Calibration, corals** (predicted band: rows, predicted %, right %). Today: 0.6-0.7 432, 65.8, 70.4; 0.7-0.8 790, 75.4,
76.6; 0.8-0.9 1,074, 85.0, 86.0; 0.9-1 416, 92.7, 91.8. Computed: 0.6-0.7 504, 65.7, 69.4; 0.7-0.8 887, 75.3, 78.8;
0.8-0.9 1,034, 84.8, 84.8; 0.9-1 410, 93.1, 91.7. **Fish**, today: 0.7-0.8 453, 75.3, 79.0; 0.8-0.9 837, 84.9, 89.1;
0.9-1 485, 92.2, 95.3 (under-predicted throughout); computed: 0.7-0.8 242, 75.8, 75.2; 0.8-0.9 750, 85.8, 84.5; 0.9-1
914, 93.3, 94.4.

**Which wrong name was given** (misses whose name given is among the choices; mean log share of the name given, and how
often it is the likeliest).

| Subject | Misses | Uniform | Computed | Computed, personal | Likeliest: computed / uniform |
| --- | --- | --- | --- | --- | --- |
| Corals | 607 | −1.099 | −0.957 | −0.946 | 54.7% / 33.3% |
| Fish | 260 | −1.099 | −1.045 | −1.009 | 43.8% / 33.3% |

**Reading** [inferred]. Today's prediction is a fit: its format offsets were fitted on this same log (in sample), and
the computed guess has none, so a tie on the corals is not a loss. Where they differ is informative. The computed
guess fixes the fish's under-prediction (k4 89.2% right: today 82.8, computed 89.2) and the corals' four-choice one
(77.5: today 75.4, computed 81.1, now over). It under-predicts the corals' 2-plausible questions (83.9: computed 75.1):
the two wrong names `plausibleK` calls far are kept by the pooled q too often, because a far pair is rarely offered and
so stays near the pooled prior, which the look-alike pairs dominate. Both predictions over-predict the look-alike rows
(corals 61.6% right: today 70.9, computed 74.3), the third judgement of S5 (being taken in) that neither holds. The wrong
name given follows the pairs' rule-out chances: S5's check C2 favours the response rule over a uniform pick.

## 4. Reading 3: the return after a miss, per device, by subject and `SEL_V`

**Method.** Per device, every scored answer in time order. For each miss (and, as the baseline, each right answer),
typed answers left out: does the same photo come back within the next W answers of the device (any route), and does
the mix-up pair (survey B's `pairReturn`) come back within 2 answers and within W? Windows of 50 and 200 answers count
only the events followed by that many answers (no censoring); "to the end" reads as survey B did. The version is the
miss's own selection record (Context `s.v`); rows before the record (sheet v267, 2026-12-04 20:18) are "before".
`SEL_V` 1 is the served policy the record started with, 2 the missed-photo weight capped at 1, 3 the reserve's take-back
(docs/LEARNING.md "Selection in shadow").

**The same photo within 200 answers** (events, devices; % after a miss, % after a right answer; right % on the return).

| Subject, version | Misses | Devices | After a miss | After a right | Devices higher after a miss / with 10 of each | Right on return |
| --- | --- | --- | --- | --- | --- | --- |
| Corals, before the record | 554 | 9 | 25.5 | 14.0 | 7 / 7 | 67.4 |
| Corals, `SEL_V` 1 | 3 | 1 | 0 | 0 | | |
| Corals, `SEL_V` 2 | 161 | 2 | 14.3 | 10.7 | 2 / 2 | 52.2 |
| Fish, before the record | 195 | 6 | 1.0 | 2.1 | 1 / 4 | |

**Within 50 answers**: corals before the record 8.0% after a miss against 3.0% after a right (715 misses, 12 devices,
10 of 10 higher after a miss); `SEL_V` 1 6.7% against 0.7% (45 misses, 2 devices); `SEL_V` 2 4.0% against 3.6% (176
misses, 2 devices). Fish 0 in every version. **To the end of the log**: corals before the record 31.6% against 18.2%;
`SEL_V` 2 14.2% against 11.6%.

**The mix-up pair after a miss** (within 2 answers; within 50).

| Subject, version | Misses | Within 2 | Within 50 |
| --- | --- | --- | --- |
| Corals, before the record | 715 | 55.1% | 93.0% |
| Corals, `SEL_V` 1 | 45 | 48.9% | 95.6% |
| Corals, `SEL_V` 2 | 176 | 50.6% | 93.8% |
| Fish, before the record | 241 | 73.9% | 94.2% |
| Fish, `SEL_V` 2 | 32 | 78.1% | 100% |
| Fish, `SEL_V` 3 | 32 | 62.5% | 100% |
| Sea slugs, before the record | 26 | 73.1% | 92.3% |

**Reading** [inferred]. Before the cap, a missed coral photo came back within 200 answers about 1.8 times as often as
one answered right, for every device that informs it. Under the cap the gap narrows to 1.3 times, on 2 devices only:
the direction the cap was built for, not yet a measure of it. The rows before the record ran the policy `SEL_V` 1
names (the record started with the served policy) [inferred from LEARNING.md, not checked against each earlier
release]. The fish are no control for the same photo: their photos almost never return (26,534 photos), so the
synthesis's figure for them (25.1% against 12.5% under version 1, "the check of 2026-12-05") is not reproduced by this
definition and could not be traced to its definition here. The mix-up pair returns at once in every version, through
the Again.

## 5. Reading 4: the stock per node and per band, and the burst after a card

**The stock** (the photos the game holds per unit: the corals' curated slots, `applyCuration` then `applySlots`; the
fish's and sea slugs' tree-game photos).

| Subject | Units | Photos | Per unit: least, median, most | Units under 10 | Device-unit pairs with ≥ 20 answers | Median share seen | Pairs with > 80% seen | Median unseen left | Pairs with < 10 unseen |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Corals (genus) | 39 | 1,539 | 8, 39, 69 | 1 | 56 | 60.3% | 8 | 16.5 | 15 |
| Fish (family) | 64 | 26,534 | 5, 178, 3,845 | 2 | 10 | 1.7% | 0 | 1,248 | 0 |
| Sea slugs (genus) | 78 | 5,088 | 16, 43.5, 402 | 0 | 0 | | | | |

**Corals per band** (photos; genera with none; median per genus; device-genus pairs with fewer than 5 unseen in the
band, of those whose genus holds it).

| Band | Photos | Genera with none | Median per genus | Pairs with < 5 unseen |
| --- | --- | --- | --- | --- |
| View wide / medium / macro | 906 / 369 / 264 | 0 / 10 / 1 | 23 / 11 / 6 | 17 / 31 / 20 of 56, 46, 53 |
| Quality good / fair / poor | 524 / 980 / 35 | 0 / 0 / 19 | 13 / 24 / 1 | 24 / 12 / 34 of 56, 56, 34 |
| Sharpness high / mid / low (tertiles) | 465 / 460 / 477 | 0 / 0 / 0 | 11 / 12 / 12 | 36 / 30 / 15 of 56 |
| Source iNaturalist / own / IMR | 1,141 / 282 / 116 | 0 / 3 / 5 | 29 / 6 / 3 | 12 / 35 / 49 of 56, 52, 52 |

**Fish per band**: judged ease 5 (the hardest) 1,667 photos, none in 11 families; head-on 586, none in 17; tail 29;
female phase in 22 families, male in 21. Sea slugs: every ease level in nearly every genus.

**The burst after a card** (S6's check K2). A unit's first answer by the device stands for its card; each device's
first 100 answers of a subject are left out (a player who started before the Device column met those units unlogged).
For each later answer: how many units the device met for the first time in its previous 20 answers of that subject.

| Subject | New units in the last 20 answers | Answers | Right % | Right − expected, pooled | Devices (≥ 10 answers) | Right − expected, device mean |
| --- | --- | --- | --- | --- | --- | --- |
| Corals | 0 | 2,192 | 78.1 | +1.8 | 8 | +3.7 |
| | 1 | 399 | 75.9 | −0.4 | 7 | −1.3 |
| | 2 | 199 | 72.4 | −5.3 | 6 | −5.0 |
| | 3 or more | 455 | 74.5 | −2.2 | 7 | −2.7 |
| Fish | 0 | 626 | 89.6 | +6.3 | 4 | +6.3 |
| | 1 | 125 | 79.2 | +0.4 | 3 | +2.3 |
| | 2 | 107 | 83.2 | +3.1 | 4 | +2.8 |
| | 3 or more | 661 | 90.5 | +7.6 | 8 | +6.5 |

Per device, answers after one new unit or more against answers after none: corals 7 of 8 devices lower, median −3.4
points; fish 2 of 4, median +0.2. Sea slugs: 45 answers past the first 100.

**Reading** [inferred]. The corals' stock is the binding one: a regular player has seen most of a genus's photos
within a few dozen answers on it, and the thin bands (poor quality, IMR photos, macro views, medium views in 10 genera)
run out first. The certificate's stock per player and band (REE-248, Pierre 2026-12-05 19:12: «Si on n'a pas assez de
photos, au moment de l'examen, on prendra des photos qui ont été peu vues») will meet it on most genera. The fish's
stock is not the constraint. The burst is present on the corals and small: answers after new genera run 5 to 9 points
under those after none (device means); it is the size of signal the opening hold (REE-374) guards, and it fades by 3 or
more openings, when the opening path has slowed [hypothesis]. The fish show no burst.

## 6. What this implies for PRs 5 to 7

- **PR 5, the offline fit, coarse first** [inferred]. The corals' species under their genus earn a part of their own
  (τ = 0.57 logits; three species carry it); the fish's species do not on today's log (τ = 0, most species with fewer
  than 10 answers), so their level starts inert as planned and the fit's acceptance test should leave it off. The
  atypical species have one dominant wrong name each, so the pair (ς) part of the fork is where they act, not only a
  species offset.
- **PR 6, the player state** [inferred]. Two signals it must carry: the burst (answers after new coral genera run
  under the prediction, 7 of 8 devices), which is what a variance per part that widens on a new node predicts; and the
  return of a missed photo (1.8 times as often before the cap), whose right % on return (52 to 67%) is the memory term's
  data. Neither changes the plan; both are the replay's checks.
- **PR 7, the computed guess** [inferred]. Supported for the fish (7 of 9 devices, every prior weight). On the corals
  it ties today's fitted offsets and its error has one source: far pairs kept too often on 2-plausible questions. Before
  PR 7 replaces `plausibleK` there, the pair's prior needs the pair's descriptors (a declared look-alike, a shared growth
  form: synthesis section 6, ς(a, b)) instead of one pooled mean; with that, check C8 (do the k2 and k3 residuals fall to
  the k4 one?) is the gate. `confTerm` taken out costs nothing measurable: the personal rule-out record does at least as
  well (8 of 10 coral devices, 8 of 9 fish).

## 7. Method and limits

- **Devices are not players**; the first 4,266 rows carry none. Rows without a device enter pooled counts and the
  guess's training folds, never a per-player figure. With 17 devices and 2 under each recent `SEL_V`, version
  comparisons are directions, not estimates.
- **Species** are the photos' species as logged or as their records name them today; a coral photo identified to the
  genus only is left out.
- **The guess**: recognition s is recovered from the logged Expected, which is the app's own estimate (with its photo
  difficulty and memory terms); the comparison is between guess rules on the same s, not a refit of s. "Today" carries
  the format offsets fitted on this log; the computed guess carries none.
- **The burst** uses the first answer on a unit as its card; the intro map's times would be exact. 100 answers skipped
  per device is a declared cut.
- **Stock**: today's content files; a photo removed since it was answered is not in the stock.
- No model of the app was fitted and nothing was simulated (rule L11: these are readings of the real log, rule L12).
  The run takes about 3 seconds.

Reproduce: `node tools/studies/ree395/rewrite-pr1/readings.js <raw dir> --json <out.json>` (`--alpha` for the guess's
sensitivity line).
