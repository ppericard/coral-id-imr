#!/usr/bin/env python3
"""Fish photo judging (judging/FISH.md): the rubric's code and caps, and the material of a judging pass.

The judgements live in tools/fish_judge.json (one code per photo, e.g. "p1g0sm14": view, whole, light, colour loss,
clarity, size, count, flags, ease 1-5; for some photos a proposed crop [l, t, r, b], curation.json's crop format; the
fish's box; keep, a reference photo judged against its observation's photos). tools/fish_game.py reads them for the
reference photos it puts in play (ref_play: cap, then its judged_sure), tools/judging_fish.py for the candidates (cap).
Until 2026-11-15 this script also wrote them into the stopgap list of fish-photos.json (retired: every fish
photo in play is on R2, fish-game.json). The sea slugs' rubric (judging/SEASLUG.md) is the same code with its own
differences (RUBRICS; cap and with_flag take the subject): tools/judging_fish.py --subject seaslug judges their candidates.
The corals' rubric (judging/BRIEF.md "Ease: 1 to 5", judging/GRID.md) has its RUBRICS entry; no pass runs on it yet.
This script:
  - prints the summary of the photos in play (fish-game.json): counts per tag, very easy photos (ease 4-5) per entry,
    circle-1 entries short of them (the circles in force: the content editor's moves in curation.json laid over
    fish.json, tools/fish_inforce.py), the typical-look families (typical_look) with their shares;
  - with --sheets DIR: downloads the photos in play at iNaturalist's medium size (FishBase's whole) into DIR/img and draws
    contact sheets of 12 into DIR/sheets, the material of a judging pass (DIR outside the repository; delete it after);
    --only t28,t47 limits them to some entries, --todo to the photos not judged yet, and each tile carries a 5 x 5 grid
    for the crops; --refs: the units' reference photos (tools/fish_refs.json, tools/fish_refs.py) instead;
  - one judgement per photo (Pierre, 2026-11-15): cand_judgements, one_judgement, one_crops and one_check, the single
    judgement of a photo that is both a reference photo and a candidate (its candidate's judging file; tools/judging_fish.py one);
  - with --boxes DIR: the box pass (judging/FISH.md "The fish's box"): the photos in play (fish-game.json) whose tags pass
    the tile rule (tools/fish_game.py tile_tags) and that have no box yet, the easiest first, one per observation, at most
    --n per entry (--only limits the entries), on sheets of 9 at 420 x 315 px with a 10 x 10 grid; the judge writes each
    fish's box into tools/fish_judge.json boxes. DIR outside the repository; delete it after.
Usage: python3 tools/fish_judge.py [--sheets DIR [--only t28,t47] [--todo] [--refs]] [--boxes DIR [--only ..] [--n N]]
"""
import argparse
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "fish_judge.json"
REFS = ROOT / "tools" / "fish_refs.json"  # the units' reference photos (tools/fish_refs.py)
# The count (7th letter): 1, s, o (other species, no risk of confusion), k (other species one could take for the subject),
# x; m, the older code for other species before the split into o and k, reads as "not sorted yet" (core.js TREE_COUNT),
# never typed in a new judgement (NEW_COUNT, tools/judging_fish.py --check).
# The typed flags: j juvenile, c camouflage, a not a live fish seen in the water (out of the water, a photo of a screen,
# a capture from a video player: judging/FISH.md, 2026-11-19), w a visible watermark or text (Home skips it; it caps
# nothing), in that order.
CODE = re.compile(r"^([pohtd])([01])([gdn])([0-3])([smb])([lms])([1smxok])([jcaw]*)([1-5])$")
FLAGS = "jcaw"
NEW_COUNT = "1sokx"
# The rubrics (judging/FISH.md and judging/SEASLUG.md "Caps"). The sea slugs' code has the fish's seven positions, flags
# and ease, so a code reads the same way wherever it is read (core.js refScore, autosort.js), with their own letters: the
# ventral view v (at most 3, views3), light g or d only, no count m, the flag f (capping nothing). Both rubrics cap a
# partial animal (part4) and the views of views4 at 4, and in a typical-look group (typical_look) the tags of `typical`
# cap nothing; the sea slugs' dorsal view is a good view, so it is not in their views4
# (docs/decisions/2026-11-24-sea-slug-caps-as-the-fish.md). blur2 is the clarity capped at 2, b (strong blur) in both
# rubrics (docs/decisions/2026-11-19-fish-rubric-gold-set.md, docs/decisions/2026-11-24-sea-slug-blur-cap-as-the-fish.md).
# A juvenile (j) caps nothing in either rubric (docs/decisions/2026-11-19-fish-juvenile-no-cap.md). No sea slug group is typical-look:
# tools/judging_fish.py passes them no teaching entry.
# top4 is views4 in a group whose reference view is the top view (top_view, TOP_VIEW): the top view d is its reference and caps
# nothing, and the side view p is the view off it, one step, as d is elsewhere (judging/FISH.md "The reference view";
# Pierre, 2026-12-11 21:55). The sea slugs' top view is a reference view already, so their top4 is their views4.
RUBRICS = {
    "fish": {"code": CODE, "flags": FLAGS, "count": NEW_COUNT, "views3": "", "views4": "htd", "top4": "htp",
             "part4": True, "blur2": "b", "typical": "0c"},
    "seaslug": {"code": re.compile(r"^([pohtdv])([01])([gd])([0-3])([smb])([lms])([1sokx])([jcawf]*)([1-5])$"),
                "flags": "jcawf", "count": NEW_COUNT, "views3": "v", "views4": "ht", "top4": "ht", "part4": True,
                "blur2": "b", "typical": "0c"},
    # The corals' rubric (judging/BRIEF.md "Ease: 1 to 5", judging/GRID.md): the same seven positions, so core.js refScore and
    # refLevel read a coral code as they read the others. The pose is the reference or off it (p, o: a coral has no head-on,
    # rear or top view, so nothing caps by view), light g or d, the flag w only (no juvenile, camouflage nor out-of-water flag:
    # a coral out of the water is excluded, never judged). The caps are the shared ones: x, colour loss 3 and blur b at most 2,
    # colour loss 2 at most 3, a partial subject at most 4. No judging file takes a coral code yet; only cap and with_flag
    # read this entry until the pass's tooling lands (REE-386).
    "coral": {"code": re.compile(r"^([po])([01])([gd])([0-3])([smb])([lms])([1sokx])([w]*)([1-5])$"),
              "flags": "w", "count": NEW_COUNT, "views3": "", "views4": "", "top4": "", "part4": True, "blur2": "b",
              "typical": "0"},
}


def with_flag(code, x, subject="fish"):
    """A judged code (the subject's rubric code) with typed flag x added in the rubric's order, the ease unchanged."""
    R = RUBRICS[subject]
    m = R["code"].match(code)
    if not m:
        raise ValueError(f"bad code {code!r}")
    fl = set(m.group(8)) | {x}
    return code[:7] + "".join(c for c in R["flags"] if c in fl) + m.group(9)


# The phase flag p (judging/FISH.md "Tags"): every photo of a species whose sexes or colour phases look different, by a
# cited source. Two sources, either one enough: the IMR presentation's phase lines (its teaching entry marked dimorph in
# tools/fish_source.json: the Parrotfishes, the Anthias) and the cited phase list tools/fish_phases.json, whose sex or
# ip_tp (initial and terminal phases) verdict is "yes" (docs/decisions/2026-11-20-fish-phases-sourced.md: any solid cited
# source establishes a species' phases; Pierre, 2026-11-20 19:28). A sub-adult alone ("sub") adds no flag: its photo keeps
# the juvenile card's Sub-adult (quiz.js juvCard); a "conflict" adds none either (rule C5: not settled here).
PHASE_LIST = ROOT / "tools" / "fish_phases.json"
PHASE_KINDS = ("sex", "ip_tp")
_PHASE_SP = {}


def phase_species(path=None):
    """{fish.json species id: the verdicts of PHASE_KINDS that say "yes" for it} from the cited phase list, read once per
    path; a species with none is not listed."""
    p = Path(path) if path else PHASE_LIST
    if p not in _PHASE_SP:
        doc = json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}
        out = {}
        for n, v in doc.items():
            if n.startswith("_") or not isinstance(v, dict) or not v.get("sp"):
                continue
            kinds = tuple(k for k in PHASE_KINDS if v.get(k) == "yes")
            if kinds:
                out[v["sp"]] = kinds
        _PHASE_SP[p] = out
    return _PHASE_SP[p]


def phase_flag(sid, entry=None, path=None):
    """Whether the photos of species sid carry the phase flag p: its teaching entry (fish.json teach) marked dimorph, or
    the cited phase list's sex or ip_tp verdict "yes" for it."""
    return bool((entry or {}).get("dimorph")) or sid in phase_species(path)


EARLY = 4  # very easy (judging/FISH.md): the photos the draw favours at an entry's start (model.js photoSet)
VARIETY = 3  # model.js PICKD.VARIETY: an entry with fewer very easy photos shows its 3 easiest instead
WANT = 5  # at least 5 very easy photos per circle-1 entry
# A reference photo (`rep`: the photo a reference source uses to represent the species, FishBase's main picture or
# iNaturalist's taxon photo) gets the flag r and nothing else: its ease is its judgement's, as on every other route (one
# judgement per photo: docs/decisions/2026-11-19-fish-reference-from-photo.md).


def cap(code, phase, rep=None, subject="fish", typical=False, top=False):
    """(ease after the caps, tags with the phase and reference flags): judging/FISH.md "Caps" and "Reference photos".
    A juvenile (flag j) caps nothing (Q435). rep: the photo's `rep` (a reference source shows it for the species:
    FishBase's main picture, iNaturalist's taxon photo), which adds the flag r and never changes the ease (one judgement
    per photo, whatever its route in).
    subject: the rubric (RUBRICS), "seaslug" for judging/SEASLUG.md "Caps": a dorsal view caps nothing, a ventral view at
    most 3, strong blur at most 2, a partial animal and a head-on or rear view at most 4 as the fish's.
    typical: the photo's family has the typical look (typical_look: buried or camouflaged is how it is seen), so the
    rubric's `typical` tags (the fish's partial 0 and camouflage c) cap nothing (Q456, Pierre, 2026-11-23).
    top: the photo's family has the top view as its reference view (top_view, TOP_VIEW), so the rubric's top4 views take the
    one step instead of views4: a fish's top view d caps nothing there and its side view p is at most 4 (Pierre,
    2026-12-11 21:55: «ces histoires de notes maximales, c'est par rapport à une vue de référence»)."""
    R = RUBRICS[subject]
    m = R["code"].match(code)
    if not m:
        raise ValueError(f"bad code {code!r}")
    v, w, light, loss, clarity, _z, n, fl, e = m.groups()
    fl = fl + ("p" if phase and "p" not in fl else "") + ("r" if rep else "")
    e = int(e)
    free = R["typical"] if typical else ""  # the tags the family's usual look frees (Q456)
    # Strong blur (b: the outline or pattern smeared) is a hard photo, kept in play (judging/FISH.md "Strong blur").
    if n == "x" or loss == "3" or clarity in R["blur2"]:
        e = min(e, 2)
    # The phase flag p caps nothing (a sex or colour phase is a species-level difficulty; an Anthias or a parrotfish is
    # easy to call one at the family level), kept for the species questions and explanation cards.
    # light n is the night livery only (rubric 6: a night or resting colour pattern unlike the day one); a fish lit by a flash or a lamp on a dark background is good light (g) and caps nothing.
    part = w == "0" and "0" not in free
    if set(fl) & (set("ca") - set(free)) or light == "n" or loss == "2" or v in R["views3"] or (part and not R["part4"]):
        e = min(e, 3)
    # A view off the family's reference view (head-on, tail, and the top view, or the side view where the top view is
    # the reference) and a partial fish: one step (Q458 step 1; the reference view, 2026-12-11).
    if v in R["top4" if top else "views4"] or (part and R["part4"]):
        e = min(e, 4)
    return e, code[:7] + fl


# The typical look (Q456, Pierre, 2026-11-23 17:20; judging/FISH.md "Caps"): a family whose usual look is buried or
# camouflaged, by a declared rule, never by hand: at least TYPICAL_SHARE of its photos in play tagged partial (whole 0) or
# camouflage (c). The rule of the REE-85 study (docs/reviews/2026-11-23-fish-ease-vs-answers.md "The typical-look
# families"), declared on the photos in play before any answer was read; its pool is the same: the photos fish-game.json
# lists (typical_now), or a family's judged photos while it has fewer than POOL_MIN in play (below); tags never depend on
# the ease, so re-capping never moves the families.
TYPICAL_SHARE = 0.5
# The typical look's pool: a family's photos in play, as the rule was declared, when it has at least POOL_MIN of them;
# else its judged photos, candidates and reference photos included, each photo once (judged_now), so a new family is seen
# before its photos enter play (the Flounders, 2026-12-11). Declared before the shares were read: below 20 photos, one
# photo moves a share by more than 5 points.
POOL_MIN = 20
_LOOKS = {}
# The reference view (judging/FISH.md "The reference view"; the study docs/reviews/2026-11-24-reference-poses.md, REE-275):
# the families whose reference view is the top view, declared by taxon from the external sources the study read, never
# from our own photos (Pierre, 2026-11-24 14:06, on a pose that depends on body shape, flatfish and rays seen from above:
# «oui!»; 2026-12-11 22:00: «On s'était basé … sur des images de référence, des sources externes»). A teaching entry
# whose family (fish.json teach fam, or one of its wfam) is here takes the top view d as its reference (top_now); every
# other family keeps the side view p. The Seamoths, which the study found from above in our photos with no source read,
# are here on Pierre's own answer (2026-12-12 06:18).
TOP_VIEW = {
    # Flatfish: "In flatfishes, the eyed side should be shown" (FishTrace WP2 protocol, Kullander & Norén 2003; the eyed
    # side is the upper side in the water); flounder: "one top-down view of the entire fish" (Florida FWC, "Photo Tips for
    # Properly Identifying Your Fish").
    "Soleidae": "FishTrace WP2 protocol (flatfishes: the eyed side); Florida FWC photo tips",
    "Bothidae": "FishTrace WP2 protocol (flatfishes: the eyed side); Florida FWC photo tips (flounder: top-down)",
    "Paralichthyidae": "FishTrace WP2 protocol (flatfishes: the eyed side); Florida FWC photo tips (flounder: top-down)",
    "Pleuronectidae": "FishTrace WP2 protocol (flatfishes: the eyed side); Florida FWC photo tips (flounder: top-down)",
    # Rays: the characters are read on the disc's upper surface ("Upper surface of disc with pronounced pattern of dark
    # spots or reticulations": FAO species identification guide, Western Central Pacific, Dasyatidae, Last & Compagno,
    # p. 1479); the gill openings are "not visible in lateral view".
    "Dasyatidae": "FAO species identification guide, Western Central Pacific, Dasyatidae (Last & Compagno, p. 1479)",
    # Seamoths: Pierre, 2026-12-12 06:18 Manila: «les Seamoths, elles sont toujours surtout de dessus dans nos photos. …
    # la pose de référence, c'est forcément ça. … ils sont sur le fond de la mer. Donc en fait, on ne peut pas les prendre
    # autrement que comme ça.»
    "Pegasidae": "Pierre, 2026-12-12 06:18 Manila: seamoths lie on the bottom, so seen from above or three-quarters above",
}


def ref_step(code, subject="fish"):
    """A code typed while the top view cost one step (Q458: «one step, not a ceiling»), read against a reference view
    that is the top view: a top view d gets that step back, its typed ease one point higher, at most 5; any other code
    as it is. The judgement (the tags) stays; only the ease is recomputed from it (Pierre, 2026-12-12 06:24: «le
    jugement, il a déjà établi la pose. Donc là, c'est quelque chose de programmatique»). The caps then apply as usual
    (cap, top)."""
    m = RUBRICS[subject]["code"].match(code)
    if not m:
        raise ValueError(f"bad code {code!r}")
    return code[:-1] + str(min(5, int(m.group(9)) + 1)) if m.group(1) == "d" else code


def top_view(fish):
    """The level-1 teaching ids whose reference view is the top view: their family or one of their wfam in TOP_VIEW."""
    return {t["id"] for t in (fish or {}).get("teach") or [] if t.get("level") == 1
            and ({t.get("fam")} | set(t.get("wfam") or [])) & set(TOP_VIEW)}


def _entries(fish):
    """({species id: its first level-1 teaching id}, the level-1 teaching ids), as tools/fish_game.py entries."""
    of, ids = {}, set()
    for t in (fish or {}).get("teach") or []:
        if t.get("level") == 1:
            ids.add(t["id"])
            for s in t.get("species") or []:
                of.setdefault(s, t["id"])
    return of, ids


def _entry(of, ids, r):
    """The level-1 teaching id of a photo record: its species' (sp), or the entry it is filed under (t: a reference
    photo's in tools/fish_judge.json)."""
    return r.get("t") if r.get("t") in ids else of.get(r.get("sp"))


def _shares(fish, recs, hit):
    """{teaching id: (photos whose tags hit, photos)} of the level-1 entries over the photo records recs ({sp or t, jt})."""
    of, ids = _entries(fish)
    out = {}
    for r in recs:
        t, jt = _entry(of, ids, r), str(r.get("jt") or "")
        if t and len(jt) >= 7:
            h, n = out.get(t, (0, 0))
            out[t] = (h + bool(hit(jt)), n + 1)
    return out


def typical_shares(fish, recs):
    """{teaching id: (photos tagged partial 0 or camouflage c, photos)} of the level-1 entries (fish.json teach; a species
    counts for its first level-1 entry, as tools/fish_game.py entries) over the photo records recs ({sp, jt})."""
    return _shares(fish, recs, lambda jt: jt[1] == "0" or "c" in jt[7:])


def typical_look(fish, recs, share=TYPICAL_SHARE):
    """The teaching ids whose usual look is buried or camouflaged: at least `share` of their photos (recs) tagged partial
    or camouflage (typical_shares)."""
    return {t for t, (h, n) in typical_shares(fish, recs).items() if n and h >= share * n}


def pool(fish, play, judged, floor=POOL_MIN):
    """The records the typical look reads: a family's photos in play (play) when it has at least floor of them, else its judged
    photos (judged: every judged photo, those in play included, each once)."""
    of, ids = _entries(fish)
    n = Counter(_entry(of, ids, r) for r in play if len(str(r.get("jt") or "")) >= 7)
    big = {t for t, k in n.items() if t and k >= floor}
    return [r for r in play if _entry(of, ids, r) in big] + [r for r in judged if _entry(of, ids, r) not in big]


def judged_now(root, play):
    """Every judged fish photo of root, each once (tools/fish_game.py pid), as records {sp or t, jt}: the photos in play
    (play, first), the judged candidates, read from their judging files (judging/fish/<species>.json, cand_judgements:
    the judgements an import is writing, before data/suggest.json holds them), then from data/suggest.json "fish" (their
    species from the photo id) for any without a file, and the reference photos (tools/fish_judge.json photos, filed
    under their teaching entry). A code counts less its ease: the tags never depend on it."""
    import fish_game as G
    sug = (G.load(str(root), "data/suggest.json", {}) or {}).get("fish") or {}
    ref = (G.load(str(root), "tools/fish_judge.json", {}) or {}).get("photos") or {}
    out, seen = [], set()

    def add(f, r):
        k = G.pid(f)
        if k not in seen and len(str(r.get("jt") or "")) >= 7:
            seen.add(k)
            out.append(r)
    for r in play:
        add(r.get("f"), r)
    for j in cand_judgements(root).values():
        add(j["f"], {"sp": j["sid"], "jt": j["code"][:-1]})
    for f, x in sug.items():
        m = re.match(r"fish-(s\d+)-cand-", f)
        if m and isinstance(x, dict):
            add(f, {"sp": m.group(1), "jt": x.get("jt")})
    for t, codes in ref.items():
        for f, c in (codes or {}).items():
            add(f, {"t": t, "jt": str(c)[:-1]})
    return out


def looks_now(root=None):
    """{"typical": the typical-look families, from fish.json's entries over pool (the photos in play as fish-game.json
    lists them, or a family's judged photos while it has fewer than POOL_MIN in play), "pool": the records read, "top":
    the families whose reference view is the top view (top_view, declared)}, read once per root (the repository by
    default)."""
    r = Path(root or ROOT)
    if r not in _LOOKS:
        import fish_game as G
        fp = r / "fish.json"
        fish = json.loads(fp.read_text(encoding="utf-8")) if fp.exists() else {}
        doc = G.load(str(r), G.OUT_FILE, {"photos": {}}) or {"photos": {}}
        play = [p for L in (doc.get("photos") or {}).values() for p in L]
        P = pool(fish, play, judged_now(r, play))
        _LOOKS[r] = {"typical": typical_look(fish, P), "top": top_view(fish), "pool": P}
    return _LOOKS[r]


def typical_now(root=None):
    """The typical-look families now (looks_now); an empty set with no fish.json."""
    return looks_now(root)["typical"]


def top_now(root=None):
    """The families whose reference view is the top view now (looks_now); an empty set with no fish.json."""
    return looks_now(root)["top"]


def load_src():
    s = json.loads(SRC.read_text(encoding="utf-8"))
    return {f: c for entry in s["photos"].values() for f, c in entry.items()}, s.get("crops", {}), s.get("add", {})


# One judgement per photo. A photo can be met twice:
# as a reference photo (tools/fish_refs.json fi<id> / fb<stem>, its code here in tools/fish_judge.json photos and keep)
# and as a candidate (data/fish-cand.json fish-<species>-cand-<id>, judged in judging/fish/<species>.json). They are one
# photo (tools/fish_game.py pid), so they get one judgement: the candidate's judging file is its single source (it holds
# the whole judgement: code, keep within the observation, phase, unsure), and the reference copy is never read for such
# a photo (one_judgement, tools/fish_game.py inputs). tools/judging_fish.py one copies it onto the reference copies, and
# its --check (tests/onejudgement.test.js) fails on a new divergence.
def cand_judgements(root=ROOT):
    """{pid: {f, sid, code, keep, unsure}} of every candidate judgement (judging/fish/<species>.json), by photo identity
    (tools/fish_game.py pid). A photo judged in two species files keeps both, listed under `also` (one_check reports
    them when they disagree)."""
    import fish_game as G
    out = {}
    d = Path(root) / "judging" / "fish"
    for p in sorted(d.glob("s*.json")) if d.is_dir() else []:
        for f, x in (json.loads(p.read_text(encoding="utf-8")).get("photos") or {}).items():
            if not isinstance(x, dict) or not CODE.match(str(x.get("code", ""))):
                continue
            j = {"f": f, "sid": p.stem, "code": x["code"], "keep": x.get("keep"),
                 "unsure": [u for u in x.get("unsure") or [] if u != "bb"]}  # a doubt on the box only withholds the tile
            if x.get("crop") and list(x["crop"]) != [0, 0, 1, 1]:
                j["crop"] = list(x["crop"])  # its code is read on the photo as cropped (one_crops)
            k = G.pid(f)
            if k in out:
                out[k].setdefault("also", []).append(j)
            else:
                out[k] = j
    return out


def one_judgement(codes, keep, cj):
    """(codes, keep) of the reference photos with the single judgement applied (copies; the inputs stay as they are):
    a reference photo that is also a candidate takes its candidate judgement (cj: cand_judgements), its code and its keep
    (best or alt enters like a candidate, dup stays out), whatever tools/fish_judge.json holds; one whose candidate
    judgement is unsure (a doubt on the code, the keep, the phase or the crop) has no code, so it waits like a photo not
    judged yet (tools/fish_game.py ref_play). codes: {photo: code} (every reference photo's, tools/fish_judge.json
    photos, and the photos of refs that are only candidates: pass them in to have them judged by their candidate's
    judgement); keep: tools/fish_judge.json keep."""
    import fish_game as G
    codes, keep = dict(codes or {}), dict(keep or {})
    for f in list(codes):
        j = cj.get(G.pid(f))
        if not j:
            continue
        if j["unsure"]:
            codes.pop(f)
            continue
        codes[f] = j["code"]
        if j.get("keep") in ("best", "alt", "dup"):
            keep[f] = j["keep"]
    return codes, keep


def one_crops(codes, crops, cj):
    """tools/fish_judge.json crops (a copy) with the single judgement's crop: a reference photo of codes that is also a
    candidate takes its candidate judgement's crop when that gives one (cj: cand_judgements), since a code with a crop is
    read on the photo as cropped (judging/FISH.md "A proposed crop": a crop that takes out a fish one could confuse with
    the subject lets the photo play, Pierre, 2026-11-19, Q430), so the crop goes wherever the code goes. A candidate
    judgement with no crop leaves the reference copy's own (the earlier passes' crops)."""
    import fish_game as G
    out = dict(crops or {})
    for f in codes or {}:
        j = cj.get(G.pid(f))
        if j and j.get("crop"):
            out[f] = j["crop"]
    return out


def one_check(J, cj):
    """The divergences between the two copies of a photo judged twice: [(photo, field, reference copy, candidate copy)],
    field "code" (tools/fish_judge.json photos against judging/fish), "keep" (tools/fish_judge.json keep against the
    candidate's keep, when the reference copy has one), or "twice" (two candidate judgements of one photo that disagree).
    Empty when every photo has one judgement. J: tools/fish_judge.json."""
    import fish_game as G
    out = []
    for m in (J.get("photos") or {}).values():
        for f, c in m.items():
            j = cj.get(G.pid(f))
            if j and c != j["code"]:
                out.append((f, "code", c, j["code"]))
    for f, k in (J.get("keep") or {}).items():
        j = cj.get(G.pid(f))
        if j and j.get("keep") and k != j["keep"]:
            out.append((f, "keep", k, j["keep"]))
    for j in cj.values():
        for o in j.get("also", []):
            if (o["code"], o.get("keep")) != (j["code"], j.get("keep")):
                out.append((j["f"], "twice", f'{o["f"]} {o["code"]} {o.get("keep")}', f'{j["code"]} {j.get("keep")}'))
    return out


def load_refs(fish=None):
    """tools/fish_refs.json photos (kept by species) as teaching id -> reference photo objects, each under the level-1
    entry that holds its species (FishBase's too: Pierre, 2026-11-06, FishBase enters automatically when its licence
    allows)."""
    if not REFS.exists():
        return {}
    fish = fish or json.loads((ROOT / "fish.json").read_text(encoding="utf-8"))
    home = {}
    for t in fish["teach"]:
        if t.get("level") == 1:
            for sid in t.get("species", []):
                home.setdefault(sid, t["id"])
    out = {}
    for sid, L in json.loads(REFS.read_text(encoding="utf-8")).get("photos", {}).items():
        if sid in home:
            out.setdefault(home[sid], []).extend(L)
    return out


def game():
    """fish-game.json, the photos in play, every record whole (tools/fish_game.py load)."""
    import fish_game as G
    return G.load(str(ROOT), G.OUT_FILE, {"photos": {}})


def summary(doc, fish):
    names = {t["id"]: (t["name"], t.get("circle"), bool(t.get("wink"))) for t in fish["teach"] if t.get("level") == 1}
    allp = [p for L in doc["photos"].values() for p in L]
    judged = [p for p in allp if "e" in p and p.get("jt")]
    print(f"judged: {len(judged)} of {len(allp)} photos in play")
    pos = ["view", "whole", "light", "colour loss", "clarity", "size", "count"]
    for i, t in enumerate(pos):
        print(f"  {t}: " + ", ".join(f"{k} {v}" for k, v in sorted(Counter(p['jt'][i] for p in judged).items())))
    fl = Counter(c for p in judged for c in p["jt"][7:])
    print("  flags: " + ", ".join(f"{k} {v}" for k, v in sorted(fl.items())))
    print("  ease: " + ", ".join(f"{k} {v}" for k, v in sorted(Counter(p['e'] for p in judged).items())))
    print(f"  crops proposed: {sum(1 for p in judged if 'c' in p)}")
    print("very easy photos (ease >= 4) per entry, circle 1 first:")
    short = []
    for tid, L in sorted(doc["photos"].items(), key=lambda kv: (names.get(kv[0], ("", 9))[1] or 9, kv[0])):
        J = [p for p in L if "e" in p]
        if not J:
            continue
        ve = sum(1 for p in J if p["e"] >= EARLY)
        nm, c, w = names.get(tid, ("?", 0, False))
        print(f"  {tid} {nm} (circle {c}{', wink' if w else ''}): {ve} of {len(J)}; mean ease {sum(p['e'] for p in J) / len(J):.2f}")
        if ve < WANT and c == 1:
            short.append(f"{tid} {nm} ({ve})")
    print("circle-1 entries with fewer than %d very easy photos (better photos needed): %s" % (WANT, ", ".join(short) or "none"))
    # The typical-look families (Q456): partial and camouflage cap nothing there, on looks_now's pool.
    L = looks_now()
    sh = typical_shares(fish, L["pool"])
    top = sorted(sh, key=lambda t: -sh[t][0] / sh[t][1])
    print(f"typical-look families (at least {TYPICAL_SHARE:.0%} of the photos in play partial or camouflaged; a "
          f"family's judged photos while it has fewer than {POOL_MIN} in play): "
          + ", ".join(f"{t} {names.get(t, ('?',))[0]} ({sh[t][0] / sh[t][1]:.0%} of {sh[t][1]})" for t in top
                      if sh[t][0] >= TYPICAL_SHARE * sh[t][1]))
    # The reference view (declared from the sources, TOP_VIEW): d caps nothing there, p is at most 4.
    print("top view as the reference view (TOP_VIEW): " + ", ".join(f"{t} {names.get(t, ('?',))[0]}" for t in sorted(L["top"])))


def sheets(out, only=(), todo=False, refs=False):
    """Downloads the game photos (iNaturalist medium size) and draws contact sheets of 12, as judging/FISH.md says: only
    the entries `only` names (all when empty), only the photos not judged yet with `todo`. A 5 x 5 grid over each photo
    reads the crop fractions to a tenth (judging/FISH.md "A proposed crop")."""
    import time
    import urllib.request
    from PIL import Image, ImageDraw, ImageFont
    doc = game()
    J = load_src()[0] if todo else {}
    if todo:  # a photo judged as a candidate is judged (one judgement per photo: one_judgement)
        import fish_game as G
        cj = cand_judgements()
        J = {**J, **{p["f"]: 1 for L in load_refs().values() for p in L if G.pid(p["f"]) in cj}}
    if refs:  # the reference photos of tools/fish_refs.json instead of the game photos
        doc["photos"] = load_refs()
    doc["photos"] = {t: [p for p in L if p["f"] not in J] for t, L in doc["photos"].items() if not only or t in only}
    (out / "img").mkdir(parents=True, exist_ok=True)
    (out / "sheets").mkdir(parents=True, exist_ok=True)
    CW, CH, BAR, COLS, ROWS = 300, 225, 20, 4, 3
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 13)
    except OSError:
        font = ImageFont.load_default()
    index = []
    for tid, L in doc["photos"].items():
        for s in range(0, len(L), COLS * ROWS):
            sheet = Image.new("RGB", (CW * COLS, (CH + BAR) * ROWS), (40, 40, 40))
            d = ImageDraw.Draw(sheet)
            for i, p in enumerate(L[s:s + COLS * ROWS]):
                f = out / "img" / f"{p['f']}.jpg"
                if not f.exists():
                    req = urllib.request.Request(p["src"].replace("/original.", "/medium."), headers={"User-Agent": "coral-id-imr/1.0"})  # FishBase's: whole
                    with urllib.request.urlopen(req, timeout=60) as r:
                        f.write_bytes(r.read())
                    time.sleep(0.5)  # gentle on iNaturalist's photo host
                im = Image.open(f).convert("RGB")
                im.thumbnail((CW, CH))
                cx, cy = (i % COLS) * CW, (i // COLS) * (CH + BAR)
                x0, y0 = cx + (CW - im.width) // 2, cy + BAR + (CH - im.height) // 2
                sheet.paste(im, (x0, y0))
                for k in range(1, 5):  # the 5 x 5 crop grid
                    d.line([x0 + im.width * k // 5, y0, x0 + im.width * k // 5, y0 + im.height - 1], fill=(255, 255, 255))
                    d.line([x0, y0 + im.height * k // 5, x0 + im.width - 1, y0 + im.height * k // 5], fill=(255, 255, 255))
                d.rectangle([cx, cy, cx + CW - 1, cy + BAR - 1], fill=(255, 255, 210))
                d.text((cx + 4, cy + 3), f"{s + i + 1}  {p.get('t', '')[:34]}", fill=(0, 0, 0), font=font)
                index.append({"sheet": f"{tid}_{s // 12 + 1}", "k": s + i + 1, "f": p["f"], "t": p.get("t")})
            sheet.save(out / "sheets" / f"{tid}_{s // 12 + 1}.jpg", quality=82)
    (out / "index.json").write_text(json.dumps(index, indent=0), encoding="utf-8")
    print(f"{len(index)} photos on {len({i['sheet'] for i in index})} sheets in {out / 'sheets'}")


def box_todo(only=(), n=None):
    """{teaching id: [records]} of the box pass: the photos in play (fish-game.json) whose tags pass the tile rule and that
    have no box yet (tools/fish_judge.json boxes, a candidate's data/suggest.json bb), the easiest first, then by name, one per
    observation, at most n per entry, in fish.json order."""
    import fish_game as G
    game = G.load(str(ROOT), G.OUT_FILE, {}).get("photos") or {}  # its records whole (tools/fish_short.py)
    boxes = G.boxes_in(str(ROOT))
    sug = (json.loads((ROOT / "data/suggest.json").read_text(encoding="utf-8")) or {}).get("fish") or {}
    out = {}
    for tid, L in game.items():
        if only and tid not in only:
            continue
        seen, got = set(), []
        for p in sorted(L, key=lambda p: (-(p.get("e") or 0), p["f"])):
            if not G.tile_tags(p.get("jt")) or G.box_of(p["f"], boxes, sug) or p.get("o") in seen:
                continue
            seen.add(p.get("o"))
            got.append(p)
        if got:
            out[tid] = got[:n] if n else got
    return out


def box_sheets(out, only=(), n=None):
    """The box pass's contact sheets: 9 photos a sheet (3 x 3), each at 420 x 315 px from iNaturalist's medium size (500
    px; FishBase's own file), a 10 x 10 grid over it labelled 0-10 on its edges, so the box reads to half a tenth."""
    import time
    import urllib.request
    from PIL import Image, ImageDraw, ImageFont
    todo = box_todo(only, n)
    (out / "img").mkdir(parents=True, exist_ok=True)
    (out / "sheets").mkdir(parents=True, exist_ok=True)
    CW, CH, BAR, COLS, ROWS, PAD = 420, 315, 22, 3, 3, 16
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 13)
    except OSError:
        font = ImageFont.load_default()
    index = []
    flat = [(tid, p) for tid, L in todo.items() for p in L]
    for s in range(0, len(flat), COLS * ROWS):
        sheet = Image.new("RGB", ((CW + 2 * PAD) * COLS, (CH + BAR + 2 * PAD) * ROWS), (40, 40, 40))
        d = ImageDraw.Draw(sheet)
        for i, (tid, p) in enumerate(flat[s:s + COLS * ROWS]):
            f = out / "img" / f"{p['f']}.jpg"
            if not f.exists():
                u = p["src"].replace("/original.", "/medium.")
                with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "coral-id-imr/1.0"}), timeout=60) as r:
                    f.write_bytes(r.read())
                time.sleep(0.5)  # gentle on iNaturalist's photo host
            im = Image.open(f).convert("RGB")
            im.thumbnail((CW, CH))
            cx, cy = (i % COLS) * (CW + 2 * PAD), (i // COLS) * (CH + BAR + 2 * PAD)
            x0, y0 = cx + PAD + (CW - im.width) // 2, cy + BAR + PAD + (CH - im.height) // 2
            sheet.paste(im, (x0, y0))
            for k in range(11):  # the 10 x 10 grid, labelled on the edges
                gx, gy = x0 + round((im.width - 1) * k / 10), y0 + round((im.height - 1) * k / 10)
                c = (255, 255, 0) if k == 5 else (255, 255, 255)
                d.line([gx, y0, gx, y0 + im.height - 1], fill=c)
                d.line([x0, gy, x0 + im.width - 1, gy], fill=c)
                d.text((gx - 3, y0 - 14), str(k), fill=(255, 255, 255), font=font)
                d.text((x0 - 14, gy - 7), str(k), fill=(255, 255, 255), font=font)
            d.rectangle([cx, cy, cx + CW + 2 * PAD - 1, cy + BAR - 1], fill=(255, 255, 210))
            d.text((cx + 4, cy + 4), f"{s + i + 1}  {tid}  {p.get('t', '')[:40]}", fill=(0, 0, 0), font=font)
            index.append({"sheet": f"box_{s // 9 + 1}", "k": s + i + 1, "tid": tid, "f": p["f"], "t": p.get("t"), "jt": p.get("jt")})
        sheet.save(out / "sheets" / f"box_{s // 9 + 1}.jpg", quality=85)
    (out / "index.json").write_text(json.dumps(index, indent=0), encoding="utf-8")
    print(f"{len(index)} photos to box on {len({i['sheet'] for i in index})} sheets in {out / 'sheets'}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sheets", type=Path, help="download the photos and draw contact sheets into this folder")
    ap.add_argument("--only", default="", help="with --sheets: these entries only (comma-separated teaching ids)")
    ap.add_argument("--todo", action="store_true", help="with --sheets: only the photos not judged yet")
    ap.add_argument("--refs", action="store_true", help="with --sheets: the reference photos of tools/fish_refs.json")
    ap.add_argument("--boxes", type=Path, help="the box pass: sheets of the photos in play that wait for a fish box")
    ap.add_argument("--n", type=int, help="with --boxes: at most this many photos per entry")
    a = ap.parse_args()
    if a.boxes:
        import slot

        slot.guard("tools/fish_judge.py")  # one heavy run at a time on the machine (rule W24)
        return box_sheets(a.boxes, set(filter(None, a.only.split(","))), a.n)
    if a.sheets:
        import slot

        slot.guard("tools/fish_judge.py")  # one heavy run at a time on the machine (rule W24)
        return sheets(a.sheets, set(filter(None, a.only.split(","))), a.todo, a.refs)
    summary(game(), fish_now())


def fish_now():
    """fish.json with the circles in force (the content editor's moves in curation.json: tools/fish_inforce.py)."""
    from fish_inforce import in_force
    cur = ROOT / "curation.json"
    return in_force(json.loads((ROOT / "fish.json").read_text(encoding="utf-8")),
                    json.loads(cur.read_text(encoding="utf-8")) if cur.exists() else {})


if __name__ == "__main__":
    main()
