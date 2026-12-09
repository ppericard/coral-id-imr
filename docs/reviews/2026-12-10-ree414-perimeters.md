# Level boards per perimeter, and Pierre's hypothesis on who plays (REE-414, 2026-12-10)

**Status: a study and its read-only tool. Nothing is built, served or changed in the app, the core or the sheet.** A
follow-up to step 1 ([2026-12-09-ree414-level-replay.md](2026-12-09-ree414-level-replay.md), #1864). It reuses that
study's replay and its one scale (its correction 6): every quantity compared across devices is an expected success on a
frozen reference draw, read through the device's own model. No player is named and no device id is written (rule D2).

**Pierre's words that set it** (REE-414, 2026-12-10). These are his questions, concerns and ideas, not decisions,
except where marked.

- 06:05, decided: no extra test to measure the level. «On va pas faire des tests supplémentaires, rajouter des tests
  pour avoir un niveau … Le niveau, il doit émerger du moteur. On a plein d'informations sur le joueur au fur et à
  mesure qu'il joue.»
- 06:05, the real question: «à partir de quand est-ce que il fait du sens, à partir du quand est-ce que on le montre
  aux joueurs et aux autres joueurs, et à partir de quand est-ce que on peut correctement l'utiliser dans un
  classement compétitif».
- 06:05, his concern: «on ne peut pas estimer correctement un niveau global sur l'ensemble des unités taxonomiques
  seulement après avoir ouvert une petite partie de ces unités».
- 06:05, an idea to study: boards per perimeter (fish circles 1 and 2; the corals IMR covers, without the bonus
  corals). «Ça voudrait dire que potentiellement, on a des classements, plusieurs classements en fait différents,
  avec des périmètres différents».
- 06:05, his observation: the players he knows to be strong have the highest Elo. «peut-être que je me pose trop de
  questions».
- 06:10, progress as the board's order: «classer un leaderboard sur un progrès, ça fait pas forcément énormément de
  sens … C'est plus représentatif d'une capacité à passer du temps dans le jeu et à grind … dans quelle mesure est-ce
  que le progrès … c'est vraiment un bon proxy pour le niveau d'un joueur».
- 06:10, who plays: «les bons joueurs, c'est ceux qui finalement jouent quasiment le moins … Ceux qui jouent le plus,
  c'est souvent ceux qui en ont le plus besoin».
- 06:10, what he wants: «arriver à accrocher les bons joueurs et donc leur donner une raison de jouer … le côté
  compétitif … il faut que le côté compétitif, il entre très tôt dans le jeu».

## 1. Declared before the run (rule L11)

This section is written and committed before the replay is run on the log.

**The perimeters**, from the data's own fields, nothing invented:

- **Corals, IMR**: the slate, `core.js` `slateOf(data.json)`: the genera the IMR course teaches, Millepora included,
  the bonus genera (`core.js` `BONUS`) left out.
- **Corals, all**: `core.js` `gameOf(data.json)`, the slate and the bonus genera.
- **Fish, circle 1; circles 1–2; everything**: the families of each circle in the structure in force (`fish.json`
  with `curation.json`'s structure, `core.js` `structApply`, then `treeGen`'s `c1`, `c2`), and for "everything" every
  family the game asks (step 1's list).
- Sea slugs: not studied (no perimeter asked, and step 1 found too little data).

**The reference draw of a perimeter** is step 1's `ref-1` restricted to that perimeter's end units: equal weight per
unit, then per observation. S, its 90% width WS, the root's reading rootS and the later outcome L are read on it, as in
step 1. The judged answers of a window are those on the perimeter's units. Everything else is step 1's: the held-out
models, the daily cutoffs and the count cutoffs, the 100-answer window, rosters of 3 devices or more, 400 draws, 2,000
resamples over whole devices.

**Question 1: the frontier per perimeter.** For each perimeter and gate, from the daily cutoffs: the share of roster
device-days admitted and the share of admitted pairs ordered against L; along each device's path (every 5 answers):
the devices that ever pass, their answers and days to the first pass, and the devices that fall back. Gates: today's
200 answers in the subject, ordered by the root; W ≤ D on the perimeter's S, D from 1 to 50 points of expected success,
ordered by S; study A's lower bound from the first answer. No D is chosen.

**Question 2: Pierre's hypothesis**, per subject, devices standing in for players, on the "everything" perimeter, at the
end of the log, devices with 30 answers or more:

- progress as a proxy for level: Spearman's rank correlation of the progress % (the board's, `core.js` `pctOf` over the
  coral game, `treeScore` for the fish) with the level rootS;
- the number of answers as a proxy: Spearman's correlation of the device's answers in the subject with rootS;
- the strongest the least active: Spearman's correlation of the device's active days (days with an answer) with rootS;
  and, so that the level is read before the activity it is compared with, the level at the 50th answer against the
  answers after it (devices with 50 answers or more).
- Each with a 95% interval over 2,000 resamples of whole devices. Reading declared now: "a proxy" needs the interval's
  lower end above 0; "the strongest are the least active" needs the upper end below 0; an interval across 0 is "the
  measure cannot tell"; under 8 devices, "too few devices to tell", whatever the interval.

**Question 3: how early a strong device could enter a small-perimeter board.** Strong devices: the top third by rootS
at the end of the log among the devices with 30 answers or more (whole subject). For each perimeter and gate: their
answers and days to the first pass (median, fewest, most), and how many never pass.

**Question 4: fall-backs with hysteresis.** Enter when W ≤ D, leave when W > r·D, r in 1, 1.1, 1.25, 1.5 and 2 (r = 1 is
question 1's gate). For each perimeter, D and r: the devices that fall back at least once along their path, the exits,
and on the daily boards the devices that lose a place, with the admitted share and the misordered share under that
rule. No r is chosen.

**What the run must not do**: choose a perimeter, D or r; name a device; read a figure from fewer than three devices
as a result.

## 2. The run

*(Filled in after the run.)*
