# Mushroom corals: what each zoom level shows, and how the 1-5 grid should read it (REE-386)

Research note (docs only, Linear REE-386), 2026-12-04. It changes no rubric, no code and no judgement; nothing was
judged for it (rule P7). Its proposal goes to Pierre on REE-386. Labels (rule W11): **[sourced]** read at the source
named, **[repo]** read in this repository's files (the IMR lecture and Coral Finder cues as `data.json` records them,
so second-hand), **[measured]** counted from recorded data, **[inference]** my reading, which can be wrong.

## 0. Why

The calibration batch (#1758, [its report](2026-12-03-coral-ease-calibration.md)) proposed scoring a mushroom coral in
the Corallites view on "the septa facing the camera, as for any corallite". Pierre, 2026-12-04 06:16 Manila: «Les
Fungiidae n'ont pas une vrai vue "Corallites", c'est des niveaux de zooms sur les septes. Renseigne toi d'abord avant
de me faire une proposition». This note is that research, then one proposal.

## 1. Sources

| Source | How read |
| --- | --- |
| Hoeksema B.W. (1989) *Taxonomy, phylogeny and biogeography of mushroom corals (Scleractinia: Fungiidae)*. Zoologische Verhandelingen 254: 1-295 ([Naturalis, CC BY](https://repository.naturalis.nl/pub/317727)) | **at the source**: the morphology pages, "Identification" and the full key to the Fungiidae (about pp. 17-27); species accounts only searched |
| Gittenberger A., Reijnen B.T., Hoeksema B.W. (2011) A molecularly based phylogeny reconstruction of mushroom corals (Scleractinia: Fungiidae) with taxonomic consequences and evolutionary implications for life history traits. Contributions to Zoology 80(2): 107-132 ([Naturalis](https://repository.naturalis.nl/pub/376596/)) | **at the source**: methods, polystomatism, the SEM figure of costae (Fig. 11) |
| Oku Y. et al. (2020) *Fungia fungites* (Linnaeus, 1758) (Scleractinia, Fungiidae) is a species complex that conceals large phenotypic variation and a previously unrecognized genus. Contributions to Zoology 89: 188-209, doi:10.1163/18759866-20191421 | **at the source**: how septal dentation is measured, the results on teeth |
| Corals of the World (Veron, Stafford-Smith, Turak & DeVantier), species factsheets: [*Fungia fungites*](https://www.coralsoftheworld.org/species_factsheets/species_factsheet_summary/fungia-fungites/), [*F. horrida*](https://www.coralsoftheworld.org/species_factsheets/species_factsheet_summary/fungia-horrida/) (= *Danafungia*), [*F. scutaria*](https://www.coralsoftheworld.org/species_factsheets/species_factsheet_summary/fungia-scutaria/) (= *Lobactis*), [*F. repanda*](https://www.coralsoftheworld.org/species_factsheets/species_factsheet_summary/fungia-repanda/) (= *Lithophyllon*), [*Herpolitha limax*](https://www.coralsoftheworld.org/species_factsheets/species_factsheet_summary/herpolitha-limax/) | **at the source**, the "Characters" lines (COTW keeps *Fungia* in the broad sense: [the taxonomy study](2026-11-05-coral-taxonomy-study.md)) |
| Naturalis, *Reef Corals of the Indo-Malayan Seas*, [subgenus *Danafungia*](https://indo-malayan-reef-corals.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=27669) | **at the source** |
| The IMR lecture (Lecture 6, group 8 "Solitary") and the Indo Pacific Coral Finder (pp. 59-66), as `data.json` `gen[g].crit`, `imr`, `qt` and `lsrc` record them | **[repo]**, second-hand |
| Veron (2000) *Corals of the World* (print), Hoeksema & Benzoni's later papers, Kitahara et al. (2016), Benzoni et al. (2012) on *Cycloseris* | **not read** |

## 2. Findings

### 2.1 A mushroom coral is one polyp: there is no "corallite" view of it [sourced]

- Hoeksema's key opens on "Each coral with usually one, centrally located mouth" against "Each coral with several
  mouths" (couplet 2); his terms are **monostomatous** and **polystomatous**. Corals of the World: "Polyps are
  circular" (*F. fungites*), "Polyps are oval" (*F. scutaria*). In a monostomatous mushroom coral the whole disc is one
  corallite: its septa run from the one mouth to the margin.
- Even in the polystomatous genera (*Herpolitha*, *Halomitra*, *Sandalolitha*, *Polyphyllia*, *Zoopilus*, *Ctenactis
  crassa*), the septa between the mouths "are therefore not homologous with the septo-costae found between the calices
  of colonial corals"; Hoeksema proposes "interstomatous septa" for them (p. 19).
- So Pierre's reading holds: a close photo of a mushroom coral is a **zoom level on the septa of one polyp**, not a
  view of separate corallites. Our `macro` view of the eight game Fungiidae is labelled "Close-up" in the game (rule
  P2, two-level genera; *Heliofungia* is the one with three views) [repo].

### 2.2 The characters, by the scale where they show [sourced]

Hoeksema's key (pp. 23-27) and the Corals of the World factsheets use characters at five scales. Rows 1-3 can show in
a live photo from above; rows 4-5 cannot, in a normal underwater photo.

| Scale | Characters | Examples at the source |
| --- | --- | --- |
| 1. The whole corallum, about 5-80 cm | free-living or attached; one mouth, a mouth furrow, or mouths all over; outline round, oval or elongate (forked in some); flat, arched, humped or cup-shaped; margin smooth or folded; size | "Coralla elongate; stomata in distinct row over central axis" (key 28); *F. horrida* "a strong central arch"; *H. limax* "Mouths occur within the axial furrow ... Secondary mouths outside the furrow are numerous ... Y, T or X shaped" |
| 2. The septa across part of the disc, about 1-5 cm | septa straight or wavy, densely or loosely packed, equal or alternating in height; tentacular lobes; the length of the fossa against the diameter | *F. scutaria*: "Primary septa commence with a tall tentacular lobe and these are distributed at regular intervals from the mouth to the perimeter"; key 7, 22, 26 |
| 3. The septal teeth, millimetres | their density per cm and their shape: small and granulate, large and lobate, angular, long and tapering | key 4: "Septal dentations fine (density > 10 / cm)" vs "coarse"; *F. horrida* "very large irregular teeth"; *F. fungites* "triangular, pointed"; *F. repanda* fine teeth |
| 4. The underside (aboral side) | costae equal or unequal, costal spines (shape, density), the wall solid or perforate | *F. horrida* "Costae are unequal, with very long spines"; key 3 "Corallum wall solid / perforate" |
| 5. Micro-structure | the granulation patterns on the septal sides and the costal spines | key 5, 16, 21; Gittenberger et al. 2011 show them by scanning electron microscope (Fig. 11, scale bar 1 mm) |

Two more points from the sources:

- **The live animal adds cues.** Hoeksema: "Most characters used in this key concern the skeleton. Sometimes a species
  is easier to recognize by means of characters seen in the living animal, such as a very specific coloration of the
  tentacles" (p. 23); *Heliofungia*'s long day tentacles are the example.
- **Tooth size is a measure.** Oku et al. counted "the number of septal teeth within 1 cm of the middle part" of five
  septa reaching the mouth, under a digital microscope, and found clades of *F. fungites* differing in it (9-21 against
  22-26 teeth per cm in the attached morph). The Coral Finder's cues are sizes too: *Fungia* teeth about 1 mm,
  *Lithophyllon* under 1 mm, *Danafungia* over 1 mm (pp. 63-64) [repo].

### 2.3 What each game genus needs to be named [repo, then inference]

The game's eight Fungiidae and their cues as `data.json` holds them (IMR lecture and Coral Finder pp. 59-66):

| Genus | Its cues | The zoom that carries them [inference] |
| --- | --- | --- |
| *Heliofungia* | long tentacles out by day, white or pink tips, hiding the disc | the whole polyp |
| *Herpolitha* | elongate, a furrow its whole length, many mouths | the whole corallum |
| *Halomitra* | a round dome, widely spaced mouths, margin often purple | the whole corallum (a close-up shows several mouths) |
| *Ctenactis* | elongate, one furrow, no secondary mouths, large saw-like teeth | the whole corallum; the teeth confirm it against *Herpolitha* |
| *Lobactis* | oval, tall tentacular lobes on the major septa | the whole disc, or a part of it that shows the lobes |
| *Danafungia* | round, a central dome or arch, large irregular teeth (> 1 mm) | the dome on the whole disc (a slight three-quarter view helps); the teeth on the septa |
| *Fungia* | round, flat or weakly domed, regular saw-like teeth (about 1 mm), pale tentacular lobes | **the septa, teeth readable** |
| *Lithophyllon* | round, flat or weakly arched, fine regular teeth (< 1 mm), a neat, smooth look | **the septa, teeth readable** |

[inference] Five genera are named from the whole corallum; for the three round discs (*Fungia*, *Lithophyllon*,
*Danafungia*) the septal teeth decide, and only a zoom on the septa shows them. No single photo shows every scale: the
whole disc loses the teeth, and a tight zoom loses the outline and the mouth.

### 2.4 The zoom levels of a close-up [inference]

From 2.2 and 2.3, a mushroom coral's close-up runs from a part of the disc to a few teeth:

- **a sector of the disc** (the mouth or the margin in frame, several septa): the septa's arrangement, the lobes, the
  teeth's texture across many septa, and a landmark that gives the scale;
- **a band of septa** filling the frame: the teeth's shape and regularity, read sharp;
- **a few teeth** filling the frame: the tooth shape only. With no landmark, the size the cues rest on (about 1 mm
  against under 1 mm, Coral Finder; teeth per cm, Hoeksema and Oku et al.) cannot be read, so *Fungia* against
  *Lithophyllon* rests on "regular saw-like" against "fine, neat".

The calibration batch fits this [measured, from its report]: of its 8 Fungiidae `macro` photos, 7 were coded off the
pose or partial under "one whole polyp from above"; three *Lithophyllon* photos with crisp septa filling the frame
were held at 3.

### 2.5 Other corals whose close-up is septal [repo, then inference]

The same issue shows wherever the close-up's key is not a field of separate corallites, by the cues in `data.json`:

- **Solitary or very large polyps**: *Cynarina* (big lobed teeth through the tissue), *Cycloseris* and *Pleuractis*
  (mushroom corals, bonus or Key genera), *Lobophyllia* and *Acanthastrea* (large spiky or blunt teeth on corallites
  or valleys 10-40 mm wide). A close-up is a zoom on one corallite's septa and teeth.
- **Valleys and ridges instead of separate corallites**: *Leptoria* (equal, zipper-like septa), *Platygyra*
  (alternating septa), *Merulina* (herringbone septa), *Pachyseris* (septo-costae across parallel valleys), *Pavona* and
  *Psammocora* (septo-costae between wall-less corallites), *Hydnophora* (monticules). "Corallites
  readable" does not name what a beginner reads there.
- [inference] For the many genera with small separate corallites (most Merulinidae, Acroporidae, Poritidae), the
  current line already fits.

## 3. How this maps onto the shared grid [inference]

The grid ([judging/GRID.md](../../judging/GRID.md)) already lets two criteria follow the subject and the view: the
reference pose and the key characters. Nothing above needs a new tag, a new code position or a subject exception
(rule S1). The fix is in the coral column's wording:

- **Pose by view, not by family.** The colony view asks for the whole colony, and for a free-living mushroom coral
  the whole corallum, from above or a slight three-quarter view from above (the dome of *Danafungia*), its outline
  and mouth or mouths readable. The close-up and corallites views ask for **the skeletal structure the genus is told
  by, facing the camera, at a zoom where it reads**: separate corallites with their walls and septa; valleys and
  ridges with their septa where there are no separate corallites; the septa and their teeth (or lobes) for a mushroom
  coral or another single large polyp. The line "a mushroom coral, in any view: the one whole polyp from above"
  goes.
- **Whole** then means the whole of what the view asks for: the whole disc in the colony view; in a close-up, a field
  of septa whose teeth read across it. A close-up that crops the disc is not partial.
- **Key characters by view**: the growth form (for a mushroom coral, outline and mouths) in the colony view; the
  corallite or septal structure (for a mushroom coral, the teeth and lobes) in a close-up.

## 4. The proposal (for Pierre; nothing is applied)

**Rewrite the coral pose and key-character lines by view (section 3), with no family exception, before the next
batch.** Options:

1. **(recommended)** Section 3 as written, plus one line: a mushroom coral close-up with only a few teeth in frame and
   no landmark (mouth, margin, or several septa) is one mild shortfall, because the tooth size the genus cues rest on
   cannot be read there.
2. Section 3 as written, without that line: any sharp, frame-filling septa photo can reach 5.
3. Only the calibration report's first fix (the mushroom pose by view), leaving "corallites readable" for the valley
   and ridge genera.

What it would touch, once chosen: `judging/GRID.md` (the coral column), `judging/BRIEF.md` "Ease: 1 to 5" (the pose,
whole and key-character lines); no code, no tag, no stored data. The 24 Fungiidae of the calibration batch stay as
judged; a re-judge of any of them would need his OK under rule P7.

## 5. Limits

- The print *Corals of the World*, the Coral Finder itself and the IMR slides were not read; their cues come through
  `data.json`. Hoeksema's species accounts were only searched, not read in full.
- Which characters a beginner can read in a photo, at which zoom, is my inference from the keys; no source read
  studies photo identification of mushroom corals.
- I did not look at the 52 Fungiidae `macro` photos in play (the count on REE-386, 2026-12-03); the only photo
  evidence is the calibration batch's 8.
