#!/usr/bin/env python3
"""Writes the admin's review set of gold set 2, data/reviews/gold-set-2.json (docs/spec/reviews.md), from the page Pierre
was sent (revue-photos-2.html, committed byte for byte) and the fish candidates (data/fish-cand.json).

  python3 -B -I tools/studies/gold-set-2/to_set.py .      (the repository; run once: a set file is never rewritten)

Each of the 42 photos is one item that checks one decision: may the photo play (kind "play"), as the page's judge put it
(in play, out, or a doubt leaning one way). Its lines are the judge's values (view, light, colours, sharpness, size,
count, juvenile, watermark, camouflage, ease), in English: the page is in French, and a fixed table below gives each of
its values its English words (nothing else is reworded; the judge's doubt notes are translated by hand, kept beside the
French in DOUBT). Each photo was shown with one judge's view drawn at random among six model and effort configurations;
the key saying which is lost (README.md), so every item names the same unknown judge. How the 42 photos were picked is
not recorded either, so no item has a known chance of selection: hunt lane, weight 0 (they count in no rate).
"""
import html
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else HERE.parents[2]
PAGE = (HERE / "revue-photos-2.html").read_text(encoding="utf-8")
OUT = ROOT / "data" / "reviews" / "gold-set-2.json"

# The page's words, field by field, in English (the definitions the page gave sit in CRITERIA below).
VIEW = {"de profil": "profile", "de trois-quarts": "three-quarters", "de face": "head-on", "de dos": "from behind",
        "vu de dessus": "from above"}
WHOLE = {"entier": "whole", "partiel (coupé ou caché)": "partial (cut off or hidden)"}
WORDS = {
    "bonne lumière": ("light", "good light"),
    "lumière terne": ("light", "dim light"),
    "couleurs intactes": ("colours", "true colours"),
    "couleurs un peu ternies par l'eau": ("colours", "slightly faded by the water"),
    "couleurs très ternies": ("colours", "very faded"),
    "monochrome bleu-vert": ("colours", "blue-green monochrome"),
    "net": ("sharpness", "sharp"),
    "un peu flou": ("sharpness", "slightly blurred"),
    "flou ou eau trouble": ("sharpness", "blurred or murky water"),
    "grand dans l'image": ("size", "large in the frame"),
    "moyen dans l'image": ("size", "medium in the frame"),
    "petit dans l'image": ("size", "small in the frame"),
    "un seul poisson": ("count", "one fish"),
    "plusieurs de la même espèce": ("count", "several of the same species"),
    "d'autres espèces, sans risque de confusion": ("count", "other species, no risk of confusion"),
    "une autre espèce qu'on pourrait prendre pour lui": ("count", "another species one could take for it"),
    "on ne voit pas quel poisson est le sujet": ("count", "the subject fish is unclear"),
    "pas juvénile": ("juvenile", "not juvenile"),
    "juvénile": ("juvenile", "juvenile"),
    "filigrane (sans effet sur le jeu)": ("watermark", "watermark (no effect on play)"),
    "camouflé": ("camouflage", "camouflaged"),
    "hors de l'eau, écran ou capture vidéo": ("water", "out of water, a screen or a video still"),
}
REASON = {
    "hors de l'eau, écran ou capture vidéo": "out of water, a screen or a video still",
    "on ne voit pas quel poisson est le sujet": "the subject fish is unclear",
    "une autre espèce qu'on pourrait confondre": "another species one could confuse",
}
STAGE = {"adulte": "adult", "juvénile": "juvenile", "mâle": "male"}
# The judge's doubt notes, translated by hand (the French as the page showed it, then the English).
DOUBT = {
    "banc lointain dans le bleu profond, poissons minuscules vus sous des angles variés ; « grand » pour le banc est discutable.":
        "a distant school in deep blue water, tiny fish seen from various angles; «large» for the school is debatable.",
    "poisson minuscule caché dans un terrier ; vue, entier et nombre à peine lisibles.":
        "a tiny fish hidden in a burrow; view, whole and count barely readable.",
    "vu de dessus ou de trois-quarts ; couleurs très ternies ou monochrome ; le second poisson en bas pourrait être un banc de la même espèce.":
        "from above or three-quarters; colours very faded or monochrome; the second fish at the bottom could be a school of the same species.",
    "poisson caché dans une comatule qui remplit l'image, image qui ressemble à une vidéo ; impossible de situer le syngnathe avec certitude : vue, entier et taille devinés.":
        "a fish hidden in a feather star that fills the frame, an image that looks like a video still; the pipefish cannot be placed with certainty: view, whole and size guessed.",
    "poisson-fantôme camouflé qui remplit l'image : vue, entier et camouflage lus avec doute ; facilité laissée basse.":
        "a camouflaged ghost pipefish that fills the frame: view, whole and camouflage read with doubt; ease left low.",
    "dominante bleue ; couleurs un peu ou très ternies, lumière bonne ou terne : pas tranché.":
        "a blue cast; colours slightly or very faded, light good or dim: not settled.",
    "corps vert : couleurs un peu ou très ternies ? net ou un peu flou ?":
        "a green body: colours slightly or very faded? sharp or slightly blurred?",
    "petit poisson lointain dans un bleu trouble ; sujet pas clair : confusion ou sujet invisible, perte de couleur incertaine.":
        "a small distant fish in murky blue water; subject unclear: a confusion or the subject invisible, colour loss uncertain.",
    "poisson-coffre minuscule au milieu des coraux et d'autres poissons ; autres espèces sans confusion, ou sujet pas clair ?":
        "a tiny boxfish among corals and other fish; other species with no confusion, or subject unclear?",
    "juvénile vivant dans un aquarium, pas sur le récif : un aquarium n'est pas clairement le cas « hors de l'eau ».":
        "a juvenile alive in an aquarium, not on the reef: an aquarium is not clearly the «out of water» case.",
    "deux poissons-papillons vifs en haut pourraient être pris pour le sujet (confusion ou non ?) ; diagramme terne dans une grotte.":
        "two bright butterflyfish at the top could be taken for the subject (a confusion or not?); a dim diagram in a cave.",
}
LINES = ["view", "light", "colours", "sharpness", "size", "count", "juvenile", "watermark", "camouflage", "ease"]
CRITERIA = [
    ("view", "View", "Profile, three-quarters, head-on, from behind or from above; partial = cut off by the frame or hidden."),
    ("light", "Light", "On the fish, not the background: a flash on a black background is good light; a fish lit in part is dim."),
    ("colours", "Colours", "What the water took, or a retouch that falsifies them: true, slightly faded, very faded, or blue-green monochrome."),
    ("sharpness", "Sharpness", "Sharp, slightly blurred, blurred or murky water."),
    ("size", "Size", "Large = a third of the width or more, small = under a sixth (a pair or a school: the group)."),
    ("count", "Count", "One fish, several of the same species, other species with no risk of confusion (in play), another species one could take for it or an unclear subject (out). A confusion only when the other fish is of another family (circle 1: another genus) and about as large, sharp and central."),
    ("juvenile", "Juvenile", "Colours or shape of a young fish, unlike the adult (these photos come later in the game). The stage the observer noted wins."),
    ("watermark", "Watermark", "A visible watermark or text: no effect on play."),
    ("camouflage", "Camouflage", "The fish blends with its background."),
    ("ease", "Ease", "1 to 5, for a beginner who has just seen the family's sheet: 5 = a field-guide photo, 1 = a fish barely visible. An unclear subject, a monochrome or very blurred photo, a juvenile (but in families whose juveniles are recognised early): 2 at most."),
]
JUDGE = {"gold-set-2-unknown": {
    "by": "one of six configurations (Haiku 5.5 low or medium, Sonnet 5.5 medium or high, Opus 5.5 medium or high)",
    "at": "2026-11-19", "model": None, "effort": None, "rubric": "judging/FISH.md",
    "note": "drawn at random per photo (docs/reviews/2026-11-19-model-effort-combinations.md §2); the key is lost (REE-277, REE-282)"}}


def text(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()


def candidates():
    """iNaturalist photo id → (candidate name, species id, observation link) over data/fish-cand.json."""
    C = json.loads((ROOT / "data" / "fish-cand.json").read_text(encoding="utf-8"))["cand"]
    out = {}
    for sid, L in C.items():
        for p in L:
            m = re.match(r"fish-[^-]+-cand-(\d+)$", p["f"])
            if m:
                out[m.group(1)] = (p["f"], sid, p.get("o"))
    return out


def main():
    cand = candidates()
    items = []
    for num, body in re.findall(r'<article class="card" id="p(\d+)">(.*?)</article>', PAGE, re.S):
        src = re.search(r'<img src="([^"]+)"', body).group(1)
        pid = re.search(r"/photos/(\d+)/", src).group(1)
        f, sid, o = cand[pid]
        sp = re.search(r'<p class="sp">(.*?)</p>', body, re.S)
        sci, _, common = text(sp.group(1)).partition(" · ")
        cls, st = re.search(r'<p class="status (\w+)">(.*?)</p>', body, re.S).groups()
        st = text(st)
        lean_in = st.startswith("En jeu") or st.startswith("Doute · plutôt en jeu")
        reason = st.split(" : ", 1)[1] if not lean_in and " : " in st else ""
        ease = re.search(r"facilité (\d)/5", st)
        vals = {}
        for part in text(re.search(r'<p class="fields">(.*?)</p>', body, re.S).group(1)).split(" · "):
            if part in WORDS:
                k, v = WORDS[part]
                vals[k] = v
            else:
                v, _, w = part.partition(", ")
                vals["view"] = VIEW[v] + ", " + WHOLE[w]
        vals.setdefault("watermark", "none")
        vals.setdefault("camouflage", "not camouflaged")
        vals["ease"] = f"{ease.group(1)}/5" if ease else "none (out)"
        notes = []
        stg = re.search(r'<p class="stage">(.*?)</p>', body, re.S)
        if stg:
            notes.append("Stage noted by the observer: " + STAGE[text(stg.group(1)).split(" : ")[1]] + ".")
        dbt = re.search(r'<p class="doubt">(.*?)</p>', body, re.S)
        if dbt:
            notes.append("The judge hesitates: " + DOUBT[text(dbt.group(1)).split(" : ", 1)[1]])
        sub = re.search(r'<p class="subj">(.*?)</p>', body, re.S)
        if sub:
            m = re.match(r"Sujet : (.+), genre (\w+), cercle (\d) : le jeu demande (la famille et le genre|la famille)\.",
                         text(sub.group(1)))
            asks = "the family and the genus" if m.group(4) == "la famille et le genre" else "the family"
            notes.append(f"Unit: {m.group(1)}, genus {m.group(2)}, circle {m.group(3)}: the game asks {asks}.")
        items.append({
            "id": num,
            "f": f,
            "sid": sid,
            "subject": "fish",
            "sp": sci,
            **({"common": common} if common else {}),
            "img": src,
            "big": re.sub(r"/medium\.(\w+)$", r"/large.\1", src),
            "o": o,
            "lane": "hunt",
            "w": 0,
            "kind": "play",
            "decision": "play:" + f,
            "judge": "gold-set-2-unknown",
            "shown": "in" if lean_in else "out",
            **({"doubt": True} if cls == "doubt" else {}),
            **({"why": REASON[reason]} if reason else {}),
            "lines": [{"k": k, "m": vals[k]} for k in LINES if k in vals],
            **({"note": " ".join(notes)} if notes else {}),
        })
    out = {
        "v": 1,
        "id": "gold-set-2",
        "name": "Gold set 2",
        "at": "2026-11-19",
        "issue": "REE-8",
        "src": "tools/studies/gold-set-2/",
        "criteria": [{"k": k, "name": n, "help": h} for k, n, h in CRITERIA],
        "judges": JUDGE,
        "items": items,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{OUT.relative_to(ROOT)}: {len(items)} items; "
          f"in {sum(x['shown'] == 'in' for x in items)}, out {sum(x['shown'] == 'out' for x in items)}, "
          f"doubt {sum(bool(x.get('doubt')) for x in items)}")


if __name__ == "__main__":
    main()
