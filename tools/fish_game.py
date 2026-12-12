#!/usr/bin/env python3
"""The curated fish game photos (admin plan PR 7): writes fish-game.json, the photos Pierre put in play in the admin's fish
Candidates, downloaded in the four sizes and hosted on Cloudflare R2, which the fish game reads (core.js fishPhotos), and
fish-photos.json beside it (see "fish-photos.json" below). Since 2026-11-15 (Pierre: retire the stopgap, the sheet-only
photos to R2) no fish photo is shown straight from iNaturalist or FishBase.

In play (Pierre, 2026-11-06, Q180 and Q199: one notion of "in play", every fish photo in play hosted on R2; in_play):
  - Pierre's adds (the admin's rule, core.js fishOn, ported here as fish_on): curation.json fish.add names the photo's
    species, the photo is neither rejected (seen) nor excluded, and its Not this (out), if set, names that same species;
    never one whose count in force is other species one could take for its subject (k), nor his legacy m the pass has
    not sorted into o or k (count_of, other_out: Pierre, 2026-11-09, Q323; rule P3);
  - the candidates judged sure (data/suggest.json "fish", cand_sure: autosort.js treeSure's add, one kind of fish) he has not
    decided on, listed with auto: "cand", the pass's proposed crop applied as the auto-sort would write it;
  - the units' reference photos (tools/fish_refs.json) judged sure on the same rubric as a candidate, whatever their
    reference level (tools/fish_judge.json codes after the caps; judged_sure: one kind of fish, in the water; Pierre,
    2026-11-08, Q212: "we bring them in like candidates"), auto: "ref", unless their observation is already in play (rule P4).
  A species met only on the surprise cards (whale shark, thresher sharks: fish.json wink) keeps only its WINK_KEEP (5) best
  photos of these (Pierre, 2026-11-15, Q372; wink_trim): his covers and featured photos, his own adds and the surprise
  card's photos always, then the best in core.js easyRank's order; the rest leaves fish-game.json.
  A photo in play by itself leaves play once Pierre rejects, excludes or moves it (by photo id: core.js fishIn, fish_in).
  The top-level "exclude" (photos excluded for good everywhere) is honoured too, by name and by photo id. At most MAX
  downloads a run (--max), the reference photos and the starter entries first; the rest at the next runs.

For each photo in play, from its data/fish-cand.json record (the original: iNaturalist, or FishBase):
  - downloaded from its original (src: iNaturalist's photo hosts or www.fishbase.de only; FishBase answers 500 at times,
    so its photos are asked up to FB_TRIES times with a pause), Pierre's crop applied (fish.crop [l, t, r, b]; [0, 0, 1, 1]
    = the whole photo), then his rotation (fish.rot {f: 90 | 180 | 270} degrees clockwise: tools/photos.py turn), written in the four sizes by tools/photos.py save() into --out DIR (default r2-upload/,
    gitignored), never into img/: the photos with an online original live on R2 only (Pierre's rule of 2026-11-05). The
    workflow uploads DIR (tools/r2_sync.sh DIR) before it commits fish-game.json, so the list never names a photo R2
    lacks. A photo already downloaded is kept; it is downloaded again when its crop (cr) or rotation (ro) changes, its
    rewrite count iv bumped (the app puts it in the photo's address, app.js ver);
  - listed under its teaching entry (fish.json teach: the level-1 entry whose species list holds the species) as
    {f, o (its observation, or the FishBase photo page; an iNaturalist observation by its id alone), src (the original;
    on iNaturalist, its extension alone when the photo is the record's own: tools/fish_short.py, core.js fishGameRow), a, lic, t, sp (the species it is in play for), loc, own,
    ar, e (fish.ease, else the pass's data/suggest.json fish e), jt (fish.tags, his legacy m refined by the pass's o or k,
    and, where they are the auto-sort's copy, the pass's watermark flag w: mine_tags; else the pass's jt), ph (its phase, as the
    admin's autosort.js treePhase: Pierre's phase and tags first), cr, ro, iv, via, rep}: no r, so the app reads it from R2
    (app.js img) and falls back on src when R2 fails (core.js photoAway).
The tile (Pierre, 2026-11-09, Q321 D4: the square photos of "Find the X" and Matrix): a photo in play whose tags pass the
tile rule (tile_tags: profile or slight oblique, whole, good light, colour loss 0-1, sharp, large or medium, one fish, no
juvenile, camouflage or out-of-water flag) and that carries a fish bounding box (bb, judged with the rubric: tools/
fish_judge.json boxes, else the candidate's data/suggest.json fish bb; judging/FISH.md "The fish's box") gets a fifth file,
{f}-x.webp, a TILE px square cut from the original around the box (tile_crop: the box plus MARGIN on each side, squared,
kept inside Pierre's crop, then his rotation; a fish longer than the photo's short side keeps its square, the photo's
blurred copy filling past the edge), written next to the four sizes and uploaded with them. It is kept only when the fish
fills at least FILL of the tile and the box is at least RES px wide in the original; the record carries bb and either xc
(the tile's square, fractions of the original: the tile is made) or xn (why not: res, the fish too small in the original;
cut, the box not whole inside Pierre's crop; fill). A photo
already downloaded whose box is new or changed gets its tile alone (the original fetched again, its four files kept).
A photo that fails to download is left out until the next run (printed); one no longer in play leaves the list (its
files stay on R2, unused: nothing is deleted from the bucket). Entries in fish.json order, an entry's photos by its
species order, then the easiest, then by name (never Pierre's own by priority: Q148). One photo per line.

fish-photos.json (written here too, the same run; the stopgap list of remote iNaturalist photos it held until 2026-11-15
is retired):
  - "photos": the first photos, a few of fish-game.json's records per entry (first_photos: the adults, Pierre's covers in
    play first, a watermarked photo after its unit's adults without one, then core.js easyRank's order: reference level,
    the easiest; FIRST at most), already on R2, read only while fish-game.json is
    not in (app.js fishHome: Home before the biggest file; core.js fishPhotos);
  - "sheet": the sheet-only photos (tools/fish_photos.py --sheet writes them, remote, r: 1): a species with no photo in
    play keeps its own, downloaded here like a game photo (its four files into DIR, uploaded with them) and then listed
    without r, so the app reads it from R2 (its src stays the fallback, as a game record's); a species with a photo in
    play loses it (Pierre, 2026-11-05: sheet-only is for a species with no game photo).

  python3 tools/fish_game.py [--out DIR] [--max N]   download what is new and write fish-game.json (run by tools/fetch_approved.py
                                           --fish in the Candidate photos workflow, after each Publish)
  python3 tools/fish_game.py --rewrite     write fish-game.json again in the current layout (the short form) and
                                           fish-photos.json from it, nothing downloaded: after a merge that took another
                                           copy of either
  python3 tools/fish_game.py --plan        print what a run would download (the sheet-only photos too) and the expected
                                           R2 volume; writes nothing, downloads nothing
"""
import argparse
import concurrent.futures as cf
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from fetch_fish import PHASE_WORD, PHASES, is_wink  # noqa: E402  (the phase words, as autosort.js FPHW; a wink entry)
import photos  # noqa: E402  (the four sizes; Pierre's crop and rotation: turn, stale, mark)
import fish_short  # noqa: E402  (the file's short form: o and src)
from fish_inforce import in_force  # noqa: E402  (the circles in force: the content editor's)

OUT_FILE = 'fish-game.json'
V = 1
PHOTOS_FILE = 'fish-photos.json'
PHOTOS_V = 2  # 2: the first photos are records on R2
# The first photos per entry in fish-photos.json (first_photos): enough for Home's tiles and band before fish-game.json is
# in, and a small game if it cannot come.
FIRST = 8
UA = {'User-Agent': 'coral-id-imr/1.0'}
# Only these photo hosts (this runs in a GitHub Action that can write to main).
HOSTS = ('inaturalist-open-data.s3.amazonaws.com', 'static.inaturalist.org', 'www.fishbase.de', 'www.fishbase.se')
# FishBase's hosts: www.fishbase.se, the mirror the candidates and reference photos name (www.fishbase.de answers 500 to
# browsers), and www.fishbase.de.
FB_HOSTS = ('www.fishbase.de', 'www.fishbase.se')
FB_TRIES, FB_PAUSE = 4, 5.0  # FishBase answers 500 at times: up to 4 tries, 5 s, 10 s, 15 s apart
# The minimum of very easy photos per circle-1 entry (at least MIN photos of ease EASY or more; tools/fish_judge.py WANT
# and EARLY), for --plan's count of the entries short of them.
MIN, EASY = 5, 4
# The average size of one fish photo's four files on R2, measured over the bucket's listing (237 kB;
# docs/reviews/2026-11-24-photo-capacity.md), for --plan's volume estimate.
KB_PER_PHOTO = 237
# The tile: a TILE px square WebP at TILE_Q, the box plus MARGIN of its longer side on each side; kept when the box's
# longer side fills at least FILL of the square and the box is at least RES px wide in the original. TILE_KB: the size
# of one tile file, for --plan (a mean of 15.2 KB over 76 tiles).
TILE, TILE_Q, TILE_SUF, MARGIN, FILL, RES, TILE_KB = 360, 72, '-x', 0.10, 0.70, 320, 16
FEATHER = 8  # px of the tile over which a photo edge fades into the blurred band past it (tile_write)


def fish_on(F, f, sid):
    """core.js fishOn: photo f is in play for species sid."""
    o = (F.get('out') or {}).get(f)
    return (F.get('add') or {}).get(f) == sid and not (F.get('seen') or {}).get(f) and not (F.get('exclude') or {}).get(f) and (not o or o == sid)


UNDONE_ADD = re.compile(r'^-a')  # autosort.js fish log code: an auto add Pierre undid (treeUndo writes '-' + the code)


def gone_ids(cur, key='fish'):
    """The photo ids (pid) Pierre decided against: rejected (seen), excluded or moved with Not this (out) in his fish
    curation, an automatic add of the auto-sort he undid (its log code '-a...': autosort.js treeUndo, "the photo waits
    for his decision"; Codex review #674), and the top-level exclude (core.js fishGone). key: the tree subject's part of
    the curation (core.js SUBJECTS admin.cur: tools/seaslug_game.py passes the sea slugs')."""
    F = (cur or {}).get(key) or {}
    undone = {f for day in (F.get('auto') or {}).values() for f, c in (day or {}).items() if UNDONE_ADD.match(str(c))}
    return ({pid(f) for k in ('seen', 'exclude', 'out') for f in (F.get(k) or {})} | {pid(f) for f in undone}
            | {pid(f) for f in (cur or {}).get('exclude') or {}})


def fish_in(F, p, gone):
    """core.js fishIn: game record p is in play. Pierre's own add (fish_on), or a photo that entered automatically (auto:
    a candidate judged sure, a reference photo judged sure like one; Pierre, 2026-11-06, Q180 and Q199; 2026-11-08,
    Q212) that he did not reject, exclude or move (gone: gone_ids)."""
    return fish_on(F, p['f'], p.get('sp')) or (bool(p.get('auto')) and pid(p['f']) not in gone)


def pid(f):
    """The photo's identity across lists (core.js fishPid): i<iNaturalist photo id> or b<FishBase file stem> (a candidate
    fish-<species>-cand-fb-<stem> or a reference or sheet photo fb<stem>)."""
    f = str(f)
    m = re.fullmatch(r'fi(\d+)', f) or re.search(r'-cand-(\d+)[cd]?$', f)
    if m:
        return 'i' + m.group(1)
    m = re.search(r'-cand-fb-(.+)$', f) or re.fullmatch(r'fb(.+)', f)  # a FishBase reference or sheet photo: fb<stem>
    return 'b' + m.group(1) if m else f


def phase(p, f, F, j):
    """autosort.js treePhase: Pierre's phase and tags first, then the pass's phase, its juvenile flag, else the source's."""
    mine = f in (F.get('phase') or {}) or f in (F.get('tags') or {})
    ph = F['phase'][f] if f in (F.get('phase') or {}) else (j or {}).get('ph')
    jt = (F.get('tags') or {}).get(f) or (j or {}).get('jt') or ''
    if PHASE_WORD.get(ph):
        return PHASE_WORD[ph]
    if 'j' in jt[7:]:
        return 'juvenile'
    if mine:
        return ''
    got = {PHASE_WORD[w] for w in (p.get('st') or '').split('/') if w in PHASE_WORD}
    return next((x for x in PHASES if x in got), '')


def crop_of(F, f):
    c = (F.get('crop') or {}).get(f)
    return list(c) if c and list(c) != [0, 0, 1, 1] else None


def tile_tags(jt):
    """The tile rule on a photo's tags (Pierre, 2026-11-09, Q321 D4; the matrix study's T1): profile or slight oblique
    (p, o), whole (1), good light (g: a flash on black included; never dim nor the night livery), colour loss 0 or 1,
    sharp (s), large or medium (l, m), one fish (1), and no juvenile, camouflage or out-of-water flag (j, c, a)."""
    jt = jt or ''
    return (bool(TAGS.match(jt)) and jt[0] in 'po' and jt[1] == '1' and jt[2] == 'g' and jt[3] in '01' and jt[4] == 's'
            and jt[5] in 'lm' and jt[6] == '1' and not set(jt[7:]) & set('jca'))


def box_ok(b):
    """A fish box as judged: [left, top, right, bottom] fractions of the original photo, inside it, not empty."""
    return (isinstance(b, list) and len(b) == 4 and all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in b)
            and 0 <= b[0] < b[2] <= 1 and 0 <= b[1] < b[3] <= 1)


def box_in(b, c, tol=0.01):
    """Whether fish box b lies whole inside crop c (both [l, t, r, b] fractions of the original), give or take tol: a
    box judged to the grid may overrun a crop drawn on the same grid by a hair (as tile_crop's "cut")."""
    return b[0] >= c[0] - tol and b[1] >= c[1] - tol and b[2] <= c[2] + tol and b[3] <= c[3] + tol


def tile_crop(bb, W, H, frame=None):
    """(square, why): the tile's square [l, t, r, b] as fractions of the W x H original, cut around the fish's box bb (the
    same fractions), or None and the reason it is refused: "cut" (the box is not whole inside Pierre's crop frame), "res"
    (the box is under RES px wide in the original), "fill" (the fish's longer side fills under FILL of the square). The
    square: the box's longer side plus MARGIN of it on each side (less, down to none, where the frame's short side is
    shorter), centred on the box, then moved back inside the frame. A fish longer than the frame's short side (a field-guide profile across a wide photo) keeps its square: on that axis
    the square reaches past the frame, as little as it can, and tile_write fills what lies outside with the photo's blurred
    copy, as the app frames every photo (app.css .qph::before); its fractions then pass 0 or 1."""
    fx0, fy0, fx1, fy1 = [v * d for v, d in zip(frame or [0, 0, 1, 1], (W, H, W, H))]
    x0, y0, x1, y1 = [v * d for v, d in zip(bb, (W, H, W, H))]
    tol = 0.01 * max(W, H)  # a box judged to the grid may overrun a crop drawn on the same grid by a hair
    if x0 < fx0 - tol or y0 < fy0 - tol or x1 > fx1 + tol or y1 > fy1 + tol:
        return None, 'cut'
    x0, y0, x1, y1 = max(x0, fx0), max(y0, fy0), min(x1, fx1), min(y1, fy1)
    if x1 - x0 < RES:
        return None, 'res'
    long_ = max(x1 - x0, y1 - y0)
    side = long_ * (1 + 2 * MARGIN)
    short, longf = sorted((fx1 - fx0, fy1 - fy0))
    if side > short:  # the margin gives way to the frame's short side, or, for a fish longer than it, to its long side
        side = short if long_ <= short else max(long_, min(side, longf))
    if long_ / side < FILL:
        return None, 'fill'

    def place(c, a, b):
        """The square's start on one axis: centred on the box (c), inside [a, b] when it fits, else covering all of it."""
        lo, hi = (a, b - side) if side <= b - a else (b - side, a)
        return min(max(c - side / 2, lo), hi)
    sx, sy = place((x0 + x1) / 2, fx0, fx1), place((y0 + y1) / 2, fy0, fy1)
    return [round(sx / W, 4), round(sy / H, 4), round((sx + side) / W, 4), round((sy + side) / H, 4)], None


def tile_write(im, r, out, crop=None):
    """Photo r's tile from its original im (a PIL image), when r carries a box (bb): sets r['xc'] and writes
    out/{f}-x.webp, or sets r['xn'] (tile_crop's reason). Pierre's crop (crop, else r's cr) frames it, his rotation (ro)
    turns it (tools/photos.py square: where the square reaches past the frame, the frame's blurred copy fills it)."""
    r.pop('xc', None)
    r.pop('xn', None)
    if not r.get('bb'):
        return r
    W, H = im.size
    fr = crop or r.get('cr') or [0, 0, 1, 1]
    sq, why = tile_crop(r['bb'], W, H, fr)
    if not sq:
        r['xn'] = why
        return r
    t = photos.square(im, sq, fr, r.get('ro'), TILE, FEATHER)
    t.save(os.path.join(out, r['f'] + TILE_SUF + '.webp'), 'WEBP', quality=TILE_Q, method=5)
    r['xc'] = sq
    return r


def box_of(f, boxes, sug):
    """Photo f's fish box: the rubric's box of a game or reference photo (tools/fish_judge.json boxes), else its candidate
    judgement's (data/suggest.json fish bb, unless the judge doubted it: unsure bb). None when not judged yet."""
    b = (boxes or {}).get(f)
    if b is None:
        j = (sug or {}).get(f) or {}
        b = j.get('bb') if 'bb' not in (j.get('u') or []) else None
    return list(b) if box_ok(b) else None


def entries(fish):
    """{species id: teaching id} of the level-1 entries, and their order."""
    of, order = {}, []
    for t in fish.get('teach') or []:
        if t.get('level') != 1:
            continue
        order.append(t['id'])
        for s in t.get('species') or []:
            of.setdefault(s, t['id'])
    return of, order


# core.js TREE_COUNT (judging/FISH.md "Tags", count): the counts an automatic route may put in play (one fish, several of its
# kind, other species in view with no risk of confusion) and the counts never in play, whatever the route (other species
# one could take for the subject at the game's rank, rule P3; m, an older code not sorted yet: as k until sorted).
PLAY_COUNT, OTHER_COUNT = '1so', 'km'


def count_of(mine, passed):
    """core.js fishCount: the count in force, Pierre's tag (mine) first, his legacy m refined by the pass's o or k
    (passed: the judging pass's jt, data/suggest.json "fish"); '' with no tag."""
    c, q = (mine or '')[6:7], (passed or '')[6:7]
    return q if c == 'm' and q in ('o', 'k') else c or q


def other_out(mine, passed):
    """core.js fishOther: other species one could take for the subject, or not sorted yet (k, m): never in play."""
    c = count_of(mine, passed)
    return bool(c) and c in OTHER_COUNT


def refined(mine, passed):
    """Pierre's tags with his legacy m replaced by the pass's o or k (the count in force, count_of), else as they are."""
    if mine and len(mine) >= 7 and mine[6] == 'm' and count_of(mine, passed) != 'm':
        return mine[:6] + count_of(mine, passed) + mine[7:]
    return mine


# autosort.js treeParse: a fish log code (a in, b brought back, r set aside); its fields (t tags, e ease, p phase, c crop)
# are the ones the auto-sort wrote.
LOG = re.compile(r'^([?-]?)([abr])([tepc]*)(?:@([0-9a-z]+))?$')
FLAGORD = 'jcawfpr'  # autosort.js FFLAGORD: the flags in the rubrics' order (the sea slugs' f too)


def tags_auto(F):
    """autosort.js treeTagsAuto for every photo: {f} whose tags in Pierre's fish curation F are the auto-sort's copy of
    the pass's (its latest valid log code lists t; his first edit of them takes the t off: treeOwn)."""
    last = {}
    for day in sorted((F or {}).get('auto') or {}):
        for f, c in ((F['auto'][day]) or {}).items():
            m = LOG.match(str(c))
            if m and not ((m.group(3) and (m.group(2) == 'r' or m.group(1) == '?')) or (m.group(2) == 'b' and m.group(1) == '?')):
                last[f] = m.group(3)
    return {f for f, w in last.items() if 't' in w}


def marked(mine, passed, auto):
    """autosort.js treeMarked: the watermark flag w of the pass's code (passed) added to Pierre's tags (mine) when they are
    the auto-sort's copy (auto), a judgement made after the copy (Pierre, 2026-11-15, Q373); tags he set himself stand,
    so his Watermark off is his."""
    if not auto or not TAGS.match(mine or '') or 'w' not in str(passed or '')[7:] or 'w' in mine[7:]:
        return mine
    fl = set(mine[7:]) | {'w'}
    return mine[:7] + ''.join(x for x in FLAGORD if x in fl)


def judged_sure(jt, e, tags=None):
    """The rubric's part of a sure judgement, the same for a candidate and a reference photo: valid tags and ease (any
    ease 1-5: the judged ease is the photo's prior difficulty), never an unclear subject (count x) nor a fish out of the
    water (flag a; autosort.js treeSure), and a count an automatic route may put in play (PLAY_COUNT: one fish, several
    of its kind, other species with no risk of confusion; never k nor the unsorted m: rule P3, Q323). tags: the tree
    subject's own pattern of the tags (TAGS, the fish's, by default: tools/seaslug_game.py passes the sea slugs')."""
    jt = jt or ''
    return bool((tags or TAGS).match(jt)) and isinstance(e, int) and 1 <= e <= 5 and jt[6] in PLAY_COUNT and 'a' not in jt[7:]


def unsure(j):
    """The fields of a judgement the judge doubted that weigh on the photo itself (autosort.js treeUnsure): every unsure
    field but the fish's box, whose doubt only withholds the photo's tile (box_of; Codex review #826)."""
    return [x for x in ((j or {}).get('u') or []) if x != 'bb']


def cand_sure(j, tags=None, k=None):
    """A judged candidate that enters play by itself (data/suggest.json "fish" {jt, e, k, ph, c, bb, u}; Pierre, 2026-11-06, Q180):
    autosort.js treeSure's add (no unsure field but the box, keep best or alt, never dup) on a sure judgement
    (judged_sure). tags: the subject's pattern of the tags (judged_sure); k: the keep a judgement without one counts as
    (the fish's judgements always carry it: none; the sea slugs' count as best)."""
    if not j or unsure(j) or j.get('k', k) not in ('best', 'alt'):
        return False
    return judged_sure(j.get('jt'), j.get('e'), tags)


def copy_of(p, j, mine=False):
    """autosort.js treeCopy with no tags of Pierre's (the auto-sort's copy of judgement j for candidate p): (tags, phase),
    the pass's, with the source's life stage (p st) when the pass gives no phase: the j flag for a juvenile, else its
    phase word; never when he chose the photo's phase himself (mine: No phase included)."""
    tags, ph = j.get('jt'), j.get('ph') or None
    if mine or PHASE_WORD.get(ph) or not TAGS.match(tags or '') or 'j' in tags[7:]:
        return tags, ph
    src = phase(p or {}, '', {}, {})
    if src == 'juvenile':
        fl = set(tags[7:]) | {'j'}
        return tags[:7] + ''.join(x for x in FLAGORD if x in fl), ph
    return tags, src or ph


WROTE = {'t': 'tags', 'e': 'ease', 'p': 'phase', 'c': 'crop'}  # autosort.js TREEW: a log code's letters


def read_cur(cur, cand, sug, by=None, key='fish'):
    """The curation as the build reads it (Pierre, 2026-11-19 20:57 and 20:59: what the auto-sort proposed and he only let
    through is no curation of his; a newer judgement goes into the game, his own decisions keep priority; rule A1:
    curation.json itself is never written). What his log marks as the auto-sort's (autosort.js treeIdx: a photo's latest
    code, neither a Check, '?', nor undone, '-') reads the pass's newer judgement (data/suggest.json "fish", sug):
    - the fields it wrote (the code's letters: t tags, e ease, p phase, c crop; his own edit takes its letter off,
      autosort.js treeOwn) read the pass's values when its judgement is a sure add (cand_sure: tags and phase as the
      auto-sort copies them, copy_of; a crop the pass no longer gives leaves), unless he answered its re-judge proposal
      Keep mine (kept); a newer sure rejection stays a proposal;
    - its reject, while he never corrected it (no @t), on a sure judgement made on or after the day it decided (by:
      data/suggest.json "by", {species: {fish: {at}}}): a photo it set aside (plain r: autosort.js sortBack) is in play again
      when the pass now puts it in (cand_sure), unless he gave it tags or a crop.
    Tags read anew bring the judge's crop when the photo has none; his phase choice stops the source's juvenile flag; a
    photo he moved with Not this is his, skipped whole. Everything else is his, or cannot be told from his (a value with
    no log: docs/decisions/2026-11-19-auto-proposals-newer-judgement.md), and stands. Returns cur itself when nothing
    reads differently."""
    F = (cur or {}).get(key) or {}
    if not F.get('auto'):
        return cur
    last = {}
    for day in sorted(F['auto']):
        for f, c in (F['auto'][day] or {}).items():
            m = LOG.match(str(c))
            if m and not ((m.group(3) and (m.group(2) == 'r' or m.group(1) == '?')) or (m.group(2) == 'b' and m.group(1) == '?')):
                last[f] = (day, m)
    rec = {p['f']: (p, s) for s, L in ((cand or {}).get('cand') or {}).items() for p in L if p.get('f')}
    N = dict(F)

    def put(k, f, v):
        N[k] = dict(N.get(k) or {})
        if v is None:
            N[k].pop(f, None)
        else:
            N[k][f] = v
    for f, (day, m) in last.items():
        j = (sug or {}).get(f)
        # A photo he moved with Not this is his: the judgement was of it as its first species' candidate.
        if m.group(1) or not j or f not in rec or (F.get('out') or {}).get(f):
            continue
        p, sid = rec[f]
        # A newer sure rejection of the auto-sort's add stays a proposal (honouring Keep mine): its fields are read anew
        # only from a judgement that keeps it in play.
        sure = cand_sure(j)
        w = m.group(3)
        tags, ph = copy_of(p, j, f in (F.get('phase') or {}) and 'p' not in w)
        new = {'tags': tags, 'ease': j.get('e'), 'phase': ph, 'crop': j.get('c')}
        # The crop goes with the code (judging/FISH.md "A crop that saves a photo"): tags read anew bring the judge's
        # crop along when the photo has none (a crop of his stands).
        if 't' in w and 'c' not in w and f not in (F.get('crop') or {}) and j.get('c'):
            w += 'c'
        # A sure judgement only (an unsure one, or other species not sorted yet, waits for him), and never on a photo
        # whose re-judge proposal he answered Keep mine (kept).
        for x in (w if sure and f not in (F.get('kept') or {}) else ''):
            k = WROTE[x]
            if (N.get(k) or {}).get(f) != new[k] and (new[k] is not None or k in ('crop', 'phase')):
                put(k, f, new[k])
        at = (((by or {}).get(sid) or {}).get(key) or {}).get('at')
        if m.group(4) or not at or at < day:
            continue
        add, seen = (N.get('add') or {}).get(f), (N.get('seen') or {}).get(f)
        his = (N.get('exclude') or {}).get(f) or (N.get('out') or {}).get(f)
        if m.group(2) == 'r' and seen == 1 and not add and not his and f not in (F.get('tags') or {}) \
                and f not in (F.get('crop') or {}) and cand_sure(j):
            put('seen', f, None)
    if N == F:
        return cur
    return {**cur, key: N}


TAGS = re.compile(r'^[pohtdv][01][gdn][0-3][smb][lms][1smxok][jcawprf]*$')  # autosort.js TREE_TAGS (v, f: the sea slugs')


def ref_play(fish, refs, codes):
    """[(species id, reference photo with e and jt)] of the units' reference photos (tools/fish_refs.json, by species)
    judged sure on the candidates' rubric (tools/fish_judge.json codes, the rubric's caps and reference flag: tools/
    fish_judge.py cap, the phase flag by fish_judge.py phase_flag; judged_sure), whatever their reference level (Pierre, 2026-11-08, Q212: "we bring them in like
    candidates"; before, only the reference level entered, Q199), in tools/fish_refs.json order. A reference photo has no
    keep or unsure field in its code; the same photo as one already in play stays out, and one on an observation already in
    play enters only once judged against its photos (in_play, keep)."""
    import fish_judge as J
    dim = {t['id'] for t in fish.get('teach') or [] if t.get('dimorph')}
    typ = J.typical_now()  # the typical-look families (Q456: partial and camouflage cap nothing there)
    top = J.top_now()  # the families whose reference view is the top view (d caps nothing there, p at most 4)
    of, _ = entries(fish)
    out = []
    for sid, L in (refs or {}).items():
        t = of.get(sid)
        for r in L:
            if not t or r.get('f') not in codes or not r.get('src'):
                continue
            e, jt = J.cap(codes[r['f']], t in dim or sid in J.phase_species(), r.get('rep'), typical=t in typ,
                          top=t in top)
            q = {k: v for k, v in r.items() if k != 'for'}
            q.update(e=e, jt=jt)
            if judged_sure(jt, e):
                out.append((sid, q))
    return out


def decided_of(F):
    """The photos Pierre decided on in his part F of the curation: added, rejected, excluded or moved (the automatic routes
    never take them again). The same for every tree subject (tools/seaslug_game.py reads it too)."""
    return {f for k in ('add', 'seen', 'exclude', 'out') for f in (F.get(k) or {})}


def add_ok(F, f, sid, top, sug):
    """Whether Pierre's add of photo f for unit sid is in play: still his (fish_on), not excluded for good (top: the
    top-level exclude, by name or photo id), and not a count in force of other species one could take for its subject or not
    sorted yet (other_out: rule P3). Whether the candidate exists is the caller's. The same for every tree subject."""
    return (fish_on(F, f, sid) and f not in top and pid(f) not in {pid(x) for x in top}
            and not other_out((F.get('tags') or {}).get(f), ((sug or {}).get(f) or {}).get('jt')))


def in_play(cur, cand, sug=None, fish=None, refs=None, codes=None, rkeep=None, key='fish', sure=None, keys=None,
            units=None):
    """[(species id, record, its data/fish-cand.json species, route)] of every photo in play (Pierre, 2026-11-06, Q180 and
    Q199: one notion of "in play", every route hosted on R2): route None, Pierre's adds (fish_on) that data/fish-cand.json still
    describes; "cand", the candidates judged sure (cand_sure) he has not decided on (not added, rejected, excluded, moved)
    and whose count in force is not other species one could take for its subject (other_out: his tag first; rule P3, as
    core.js treePhotoIn); "ref", the reference photos judged sure like a candidate (ref_play), unless he decided against the
    same photo. Never the same photo twice (pid), across every candidate list (the first list read keeps it); a
    candidate's sure best and alt both enter, as treeSure proposes them. A reference photo
    on an observation already in play (another photo of it) enters too once judged against that observation's photos,
    like a candidate (Pierre, 2026-11-08, Q218: "judge them with the others, see the duplicates, take them out"): keep
    (rkeep: tools/fish_judge.json "keep", {photo: best | alt | dup}) best or alt; one not judged against them yet stays
    out, and a dup stays out whatever comes first. The game draws one observation a question (model.js photoSet), so its photos share one draw.
    The same for every tree subject (tools/seaslug_game.py build reads it): key, the subject's part of the curation
    (core.js SUBJECTS admin.cur); sure, its rule for a judgement that enters by itself (cand_sure on the fish's rubric by
    default); keys, the candidate lists read, in this order (every list by default); units, the units an add may name
    (any by default)."""
    F = (cur or {}).get(key) or {}
    sure = sure or cand_sure
    top = set((cur or {}).get('exclude') or {})
    gone = gone_ids(cur, key)
    C = (cand or {}).get('cand') or {}
    rec = {p['f']: (p, s) for s, L in C.items() for p in L if p.get('f')}
    out, have, obs = [], set(), set()

    def put(sid, p, orig, route):
        out.append((sid, p, orig, route))
        have.add(pid(p['f']))
        obs.add(p.get('o'))
    for f, sid in sorted((F.get('add') or {}).items()):
        if f not in rec or not rec[f][0].get('src') or (units is not None and sid not in units) or not add_ok(F, f, sid, top, sug):
            continue  # not a candidate, or other species one could take for its subject, or not sorted yet: out (rule P3)
        put(sid, *rec[f], None)
    decided = decided_of(F)
    for s in (C if keys is None else keys):
        for p in C.get(s) or []:
            f = p.get('f')
            j = (sug or {}).get(f)
            if f and p.get('src') and f not in decided and pid(f) not in gone and pid(f) not in have and sure(j) \
                    and not other_out((F.get('tags') or {}).get(f), j.get('jt')):
                put(s, p, s, 'cand')
    if fish and refs and codes:
        for sid, r in ref_play(fish, refs, codes):
            if pid(r['f']) in gone or pid(r['f']) in have:
                continue  # the same photo: out, always
            if (rkeep or {}).get(r['f']) == 'dup':
                continue  # judged a duplicate of its observation's photos: out, whatever the order
            if r.get('o') in obs and (rkeep or {}).get(r['f']) not in ('best', 'alt'):
                continue  # another photo of its observation is in play: in once judged no duplicate of it
            put(sid, r, sid, 'ref')
    return out


# ct: the deepest taxon confirmed on the photo's observation along t's line (tools/fetch_local.py ct_of; core.js
# stateTaxon reads the photo down to it), kept with t.
KEEP = ('f', 'o', 'src', 'a', 'lic', 't', 'ct')


def mine_tags(F, f, passed, auto=None):
    """Pierre's tags of photo f as the game reads them: his legacy m refined (refined), the pass's watermark flag on the
    auto-sort's copy (marked); None with none. auto: tags_auto(F), computed here only when needed (the pass's code carries
    w)."""
    mine = (F.get('tags') or {}).get(f)
    if not mine:
        return None
    if 'w' in str(passed or '')[7:]:
        mine = marked(mine, passed, f in (auto if auto is not None else tags_auto(F)))
    return refined(mine, passed)


def phased(jt, sid):
    """Tags jt with the phase flag p when the cited phase list flags species sid (tools/fish_judge.py phase_species: its
    sex or ip_tp verdict "yes"), Pierre's tags included: the flag is the tool's, never typed (judging/FISH.md "Tags"), so a
    photo he tagged before the list flagged its species, or moved to it with Not this, gets it as the pass's tags do. A
    dimorph entry's photos have it from their tags already (the admin and the pass add it). Never taken off."""
    import fish_judge as J
    if not jt or len(jt) < 7 or sid not in J.phase_species() or 'p' in jt[7:]:
        return jt
    fl = set(jt[7:]) | {'p'}
    return jt[:7] + ''.join(c for c in FLAGORD if c in fl) + ''.join(c for c in jt[7:] if c not in FLAGORD)


def record(sid, p, F, sug, orig=None, species=None, route=None, auto=None):
    """The game record of candidate p in play for species sid (no ar, cr, iv: the download sets them). A photo Pierre moved
    with Not this (orig, its data/fish-cand.json species, is not sid) is named after its new species (fish.json species: the
    WoRMS accepted name, else the PDF's), never the identification he corrected (Codex review #614). route (in_play):
    "cand" or "ref" for a photo that entered automatically, recorded as auto (core.js fishIn); a reference photo keeps its
    judged e and jt, and from (cover, taxon, fishbase), unless Pierre set its tags or ease in the admin (his values, as on
    every route: the admin's tag rows on a photo in play; Q373, his Watermark off). auto: tags_auto(F) (mine_tags)."""
    if route == 'ref':
        r = {k: p[k] for k in KEEP if k in p}
        jt = phased(mine_tags(F, p['f'], p['jt'], auto) or p['jt'], sid)
        r.update(sp=sid, loc=p.get('loc') or 'world', e=int((F.get('ease') or {}).get(p['f'], p['e'])), jt=jt, auto='ref')
        for k in ('via', 'rep', 'from', 'own'):
            if p.get(k):
                r[k] = p[k]
        return r
    f, j = p['f'], (sug or {}).get(p['f']) or {}
    r = {k: p[k] for k in KEEP if k in p}
    s = (species or {}).get(sid) or {}
    if orig and orig != sid and (s.get('now') or s.get('name')):
        r['t'] = s.get('now') or s.get('name')
        if r.get('ct') and not (r['t'] == r['ct'] or r['t'].startswith(r['ct'] + ' ')):
            r.pop('ct')  # ct was on the line of the identification he corrected; his correction alone is one person's
    r.update(sp=sid, loc=p.get('loc') or 'world')
    if p.get('own'):
        r['own'] = True
    e = (F.get('ease') or {}).get(f, j.get('e'))
    jt = phased(mine_tags(F, f, j.get('jt'), auto) if f in (F.get('tags') or {}) else j.get('jt'), sid)
    if e:
        r['e'] = int(e)
    if jt:
        r['jt'] = jt
    ph = phase(p, f, F, j)
    if ph:
        r['ph'] = ph
    for k in ('via', 'rep'):
        if p.get(k):
            r[k] = p[k]
    if route:
        r['auto'] = route
    return r


def tier(fish):
    """The download order when a run cannot take every photo (--max): the reference photos first, then the starter
    entries' photos (fish.json start), circle 1's, then the rest (Pierre, 2026-11-06, Q199: starters and reference photos
    first). The reference route keeps this priority for entry into the base, never for placement: a photo's place reads
    ref_level, from the photo (rule P1). (record, route) -> a sort key."""
    of, _ = entries(fish)
    start = set(fish.get('start') or [])
    circle = {t['id']: t.get('circle') or 9 for t in fish.get('teach') or []}
    return lambda r, route: (0 if route == 'ref' else 1 if of.get(r['sp']) in start else 2 if circle.get(of.get(r['sp'])) == 1 else 3)


# A species met only on the surprise cards (a wink entry's: fish.json families and teach wink) keeps at most WINK_KEEP
# photos in play, its very good reference photos, in the game data as in the admin's target (autosort.js TREET.wink).
WINK_KEEP = 5
# autosort.js fish log code: an add the auto-sort applied itself, or a photo it brought back (b); never a Check (?a) nor
# undone (-a, -b)
AUTO_ADD = re.compile(r'^[ab]')


def wink_species(fish):
    """{species id: its wink ({choices, photos...})} of the species met only on the surprise cards (fish.json families and
    teaching entries marked wink: whale shark, thresher sharks)."""
    out = {}
    for x in [*((fish or {}).get('families') or []), *((fish or {}).get('teach') or [])]:
        if isinstance(x, dict) and is_wink(x):
            for s in x.get('species') or []:
                out.setdefault(s, x['wink'] if isinstance(x['wink'], dict) else {})
    return out


def wink_key(r):
    """core.js easyRank's order, the licence included (the card photo's order): the reference-level photos first, the
    easiest, the most reference-like (ref_score), an open licence, then by name."""
    from rights import rights_rank
    return (not ref_level(r), -(r.get('e') or 3), -ref_score(r.get('jt')), rights_rank(r), r['f'])


import toward  # noqa: E402  the one rule of what counts toward a limit: autosort.js towardTarget, run by tools/toward.js


def wink_trim(recs, fish, cur, n=WINK_KEEP):
    """The photos in play kept (Pierre, 2026-11-15, Q372): recs [record] (record: f, sp, o, e, jt, rep...) less, for each
    species met only on the surprise cards, all but its n best. Always kept, whatever their number, by photo id (pid):
    Pierre's own picks (curation.json fish genera covers and featured photos, at any rank; an add he made himself, not one
    the auto-sort applied), and the surprise card's own photos (fish.json wink photos, which quiz.js winkPhoto draws from).
    Then, up to n, the best by wink_key, a new observation first (the admin counts observations in play against TREET.wink:
    with fewer, its Candidates queue and auto-sort would open again), then any. A photo that counts toward no limit
    (autosort.js towardTarget, asked once for every photo of these species: tools/toward.py; Pierre's own) is always
    kept and takes none of the n. Other species: unchanged."""
    W = wink_species(fish)
    if not W:
        return list(recs)
    F = (cur or {}).get('fish') or {}
    mine = set()
    for k in (F.get('genera') or {}).values():
        if isinstance(k, dict):
            if k.get('cover'):
                mine.add(pid(k['cover']))
            mine |= {pid(f) for L in (k.get('feat') or {}).values() for f in (L or [])}
    auto = {pid(f) for day in (F.get('auto') or {}).values() for f, c in (day or {}).items() if AUTO_ADD.match(str(c))}
    mine |= {pid(f) for f in (F.get('add') or {}) if pid(f) not in auto}
    by, kept = {}, set()
    for r in recs:
        if r.get('sp') in W:
            by.setdefault(r['sp'], []).append(r)
    counts = toward.Flags(r for L in by.values() for r in L)  # one Node call for the run
    for sid, L in by.items():
        card = {pid(f) for f in (W[sid].get('photos') or [])}
        held = lambda r: pid(r['f']) in mine or pid(r['f']) in card or not counts(r)  # noqa: E731
        keep = [r for r in L if held(r)]
        rest = sorted((r for r in L if not held(r)), key=wink_key)
        obs = {r.get('o') or r['f'] for r in keep if counts(r)}
        for new in (True, False):  # a new observation first, then any
            for r in rest:
                if sum(1 for x in keep if counts(x)) >= n:
                    break
                if id(r) not in {id(x) for x in keep} and (not new or (r.get('o') or r['f']) not in obs):
                    keep.append(r)
                    obs.add(r.get('o') or r['f'])
        kept |= {id(r) for r in keep}
    return [r for r in recs if r.get('sp') not in W or id(r) in kept]


def plan(fish, cur, cand, sug, prev, refs=None, codes=None, crops=None, limit=None, rkeep=None, boxes=None):
    """(todo, keep, wait): the records to download [(record, crop, iv)], the ones already downloaded with the right crop
    {f: record}, and how many more are in play than this run takes (limit: at most that many downloads, tier order).
    prev: the current fish-game.json; refs, codes, crops: tools/fish_refs.json photos and tools/fish_judge.json codes and
    proposed crops (the reference route). A crop: Pierre's, else the pass's proposal for a photo that entered
    automatically (as the auto-sort writes it into his draft: judging/FISH.md "What a sure judgement does").
    boxes: tools/fish_judge.json boxes (box_of). A photo whose tags pass the tile rule and that has a box carries it (bb):
    one to download makes its tile with its four files; one kept whose tile was made (xc) or refused (xn) from the same box
    keeps that; one kept with a new or changed box waits for its tile alone (bb, no xc nor xn: run makes it), within what
    is left of limit after the downloads (the rest lose bb and count in wait, for the next runs)."""
    F = (cur or {}).get('fish') or {}
    old = {p['f']: p for L in ((prev or {}).get('photos') or {}).values() for p in L if p.get('f')}
    species = {s['id']: s for s in (fish or {}).get('species') or []}
    todo, keep = [], {}
    rows = [(sid, p, route, record(sid, p, F, sug, orig, species, route)) for sid, p, orig, route in in_play(cur, cand, sug, fish, refs, codes, rkeep)]
    kept = {id(r) for r in wink_trim([x[3] for x in rows], fish, cur)}  # the surprise-only species: their WINK_KEEP best
    for sid, p, route, r in rows:
        if id(r) not in kept:
            continue
        c, o = crop_of(F, p['f']), old.get(p['f'])
        mine = p['f'] in (F.get('crop') or {})  # Pierre's crop, his full-photo [0, 0, 1, 1] included
        if not mine and route == 'cand':
            c = ((sug or {}).get(p['f']) or {}).get('c')
        if not mine and route == 'ref':
            c = (crops or {}).get(p['f'])
        c = list(c) if c and list(c) != [0, 0, 1, 1] else None
        # Pierre's rotation only (the pass proposes none), on the record: download() turns the photo by it.
        photos.mark(r, None, (F.get('rot') or {}).get(p['f']))
        bb = box_of(p['f'], boxes, sug) if tile_tags(r.get('jt')) else None
        if bb:
            r['bb'] = bb
        if o and o.get('src') == r.get('src') and not photos.stale(o, c, r.get('ro')) and o.get('ar'):
            r['ar'] = o['ar']
            if c:
                r['cr'] = c
            if o.get('iv'):
                r['iv'] = o['iv']
            if bb and o.get('bb') == bb:
                for k in ('xc', 'xn'):
                    if k in o:
                        r[k] = o[k]
            keep[p['f']] = r
        else:
            todo.append((r, c, (o.get('iv', 0) + 1) if o else 0, route))
    # The download order under the circles in force (the content editor's moves in curation.json, tools/fish_inforce.py:
    # read, never written); what is in play stays as fish.json and the curation have it.
    key = tier(in_force(fish or {}, cur))
    todo.sort(key=lambda x: key(x[0], x[3]))
    wait = max(0, len(todo) - limit) if limit is not None else 0
    tiles = sorted((r for r in keep.values() if r.get('bb') and not ('xc' in r or 'xn' in r)), key=lambda r: (key(r, r.get('auto')), r['f']))
    room = max(0, limit - len(todo)) if limit is not None else len(tiles)
    for r in tiles[room:]:
        r.pop('bb')  # its tile at a later run
    return [x[:3] for x in todo[:limit]], keep, wait + max(0, len(tiles) - room)


def doc(fish, recs, built=None):
    """fish-game.json from the downloaded records {f: record}: by teaching entry, in order (see the top)."""
    of, order = entries(fish)
    sp_rank = {s: i for t in fish.get('teach') or [] for i, s in enumerate(t.get('species') or [])}
    by = {}
    for r in recs.values():
        t = of.get(r['sp'])
        if t:
            by.setdefault(t, []).append(r)
    photos = {t: sorted(by[t], key=lambda r: (sp_rank.get(r['sp'], 1e9), -(r.get('e') or 0), r['f']))
              for t in order if t in by}
    return {'v': V, 'built': built or date.today().isoformat(),
            'about': 'the fish photos Pierre put in play, hosted on R2 (tools/fish_game.py; core.js fishPhotos)', 'photos': photos}


def dumps(d):
    """One top-level key per line, one photo per line (a Publish changes a few lines, not the file)."""
    c = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    head = [f'{c(k)}:{c(v)}' for k, v in d.items() if k != 'photos']
    # Each record in the short form (tools/fish_short.py: o and src without their common prefixes).
    ents = [f'{c(t)}:[\n' + ',\n'.join(c(fish_short.short(p)) for p in L) + '\n]' for t, L in d['photos'].items()]
    return '{' + ',\n'.join(head + ['"photos":{' + (('\n' + ',\n'.join(ents) + '\n') if ents else '') + '}']) + '}\n'


def opener(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read()


def fetch(src, get=opener, pause=FB_PAUSE, tries=FB_TRIES):
    """The original's bytes, from an allowed host only; FishBase asked again after a pause when it fails."""
    host = urllib.parse.urlsplit(src).hostname or ''
    if not src.startswith('https://') or host not in HOSTS:
        raise ValueError(f'not an iNaturalist or FishBase photo URL: {src[:80]}')
    n = tries if host in FB_HOSTS else 1
    for k in range(n):
        try:
            return get(src)
        except (urllib.error.URLError, OSError) as e:
            if k == n - 1:
                raise
            print(f'retry {k + 1} in {pause * (k + 1):.0f} s: {src} ({e})')
            time.sleep(pause * (k + 1))


def original(r, get=opener, pause=FB_PAUSE):
    from PIL import Image
    return Image.open(io.BytesIO(fetch(r['src'], get, pause))).convert('RGB')


def download(r, c, out, get=opener, pause=FB_PAUSE):
    """Writes photo r's four files into out (Pierre's crop c, then his rotation r['ro'], applied) and sets its shape ar;
    its tile too when it carries a box (tile_write)."""
    im = original(r, get, pause)
    r['ar'] = photos.write(im, r['f'], out, c, r.get('ro'))  # the shape, as tools/apply_ratios.py measures it
    return tile_write(im, r, out, c)


def tile_only(r, out, get=opener, pause=FB_PAUSE):
    """The tile alone of a photo already downloaded (its box is new or changed): its four files stay as they are."""
    return tile_write(original(r, get, pause), r, out)


def load(root, name, default=None):
    """A JSON file of root; fish-game.json with its records whole (fish_short.full_doc: either form)."""
    p = os.path.join(root, name)
    d = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else default
    return fish_short.full_doc(d) if name == OUT_FILE else d


def inputs(root=ROOT):
    """(fish, curation, candidates, their judgements, reference photos, reference codes, reference crops, reference keeps):
    what plan reads, the curation as the build reads it (read_cur). One judgement per photo (Pierre, 2026-11-15;
    tools/fish_judge.py one_judgement): a reference photo that is also a candidate is read with its candidate judgement
    (judging/fish/<species>.json: code and keep; none while it is unsure; its crop when it gives one, fish_judge.py
    one_crops), never its copy in tools/fish_judge.json."""
    import fish_judge as FJ
    fish, cur = load(root, 'fish.json'), load(root, 'curation.json', {})
    S = load(root, 'data/suggest.json', {}) or {}
    cand, sug = load(root, 'data/fish-cand.json', {'cand': {}}), S.get('fish') or {}
    cur = read_cur(cur, cand, sug, S.get('by'))  # the auto-sort's proposals read the newer judgement; his decisions stand
    refs = (load(root, os.path.join('tools', 'fish_refs.json'), {}) or {}).get('photos') or {}
    J = load(root, os.path.join('tools', 'fish_judge.json'), {}) or {}
    codes = {f: c for m in (J.get('photos') or {}).values() for f, c in m.items()}
    cj = FJ.cand_judgements(root)
    for r in (r for L in refs.values() for r in L):  # a reference photo judged only as a candidate is judged
        if r.get('f') and r['f'] not in codes and pid(r['f']) in cj:
            codes[r['f']] = cj[pid(r['f'])]['code']
    crops = FJ.one_crops(codes, J.get('crops'), cj)  # the candidate judgement's crop goes with its code
    codes, keep = FJ.one_judgement(codes, J.get('keep'), cj)
    return fish, cur, cand, sug, refs, codes, crops, keep


def boxes_in(root=ROOT):
    """tools/fish_judge.json boxes: {photo: [l, t, r, b]}, the fish's box of a photo already judged (judging/FISH.md)."""
    return (load(root, os.path.join('tools', 'fish_judge.json'), {}) or {}).get('boxes') or {}


# At most this many downloads a run (the Candidate photos workflow; FISH_MAX or --max overrides; about 7 a second):
# past it, the rest come at the next runs, the reference photos and the starters first.
MAX = int(os.environ.get('FISH_MAX', '5000'))


def run(out='r2-upload', root=ROOT, get=opener, pause=FB_PAUSE, workers=6, write=True, limit=None):
    """Downloads what is new into out (at most limit photos, MAX by default) and writes fish-game.json; returns
    (downloaded, failed, listed, waiting)."""
    fish, cur, cand, sug, refs, codes, crops, rkeep = inputs(root)
    prev = load(root, OUT_FILE, {'photos': {}})
    todo, keep, wait = plan(fish, cur, cand, sug, prev, refs, codes, crops, MAX if limit is None else limit, rkeep, boxes_in(root))
    os.makedirs(out, exist_ok=True)
    done, failed = 0, []
    # FishBase one at a time, after the rest (it is the host that fails under load).
    fb = [x for x in todo if (urllib.parse.urlsplit(x[0]['src']).hostname or '') in FB_HOSTS]
    rest = [x for x in todo if x not in fb]

    def one(x):
        r, c, iv = x
        download(r, c, out, get, pause)
        if c:
            r['cr'] = c
        if iv:
            r['iv'] = iv
        return r
    with cf.ThreadPoolExecutor(workers) as ex:
        futs = {ex.submit(one, x): x for x in rest}
        for fut in cf.as_completed(futs):
            try:
                r = fut.result()
                keep[r['f']] = r
                done += 1
            except Exception as e:
                failed.append(futs[fut][0]['f'])
                print('failed:', futs[fut][0]['f'], e)
    for x in fb:
        try:
            r = one(x)
            keep[r['f']] = r
            done += 1
        except Exception as e:
            failed.append(x[0]['f'])
            print('failed:', x[0]['f'], e)
    # The tiles of photos already downloaded whose box is new or changed (plan: bb, no xc nor xn); one that fails loses
    # bb, so the next run tries again.
    # FishBase's one at a time, after the rest, as the downloads above.
    tl = [r for r in keep.values() if r.get('bb') and not ('xc' in r or 'xn' in r)]
    tfb = [r for r in tl if (urllib.parse.urlsplit(r['src']).hostname or '') in FB_HOSTS]

    def tile_failed(r, e):
        r.pop('bb', None)
        print('tile failed:', r['f'], e)
    with cf.ThreadPoolExecutor(workers) as ex:
        futs = {ex.submit(tile_only, r, out, get, pause): r for r in tl if r not in tfb}
        for fut in cf.as_completed(futs):
            try:
                fut.result()
            except Exception as e:
                tile_failed(futs[fut], e)
    for r in tfb:
        try:
            tile_only(r, out, get, pause)
        except Exception as e:
            tile_failed(r, e)
    d = doc(fish, keep)
    if d['photos'] == (prev or {}).get('photos') and (prev or {}).get('built'):
        d['built'] = prev['built']  # nothing changed: the same bytes, no commit
    # The sheet-only photos still remote, downloaded like a game photo (one at a time, after the rest).
    fp = load(root, PHOTOS_FILE, {}) or {}
    sheet = sheet_of(fp.get('sheet'), d['photos'])
    for r in [r for L in sheet.values() for r in L if r.get('r')]:
        try:
            download(r, None, out, get, pause)
            r.pop('r')
            done += 1
        except Exception as e:
            failed.append(r['f'])  # stays remote (r: 1) until the next run
            print('failed:', r['f'], e)
    if write:
        text = dumps(d)
        p = os.path.join(root, OUT_FILE)
        if not os.path.exists(p) or open(p, encoding='utf-8').read() != text:
            open(p, 'w', encoding='utf-8').write(text)
        write_photos(root, fp, first_photos(d['photos'], cur, fish), sheet)
    return done, failed, sum(len(L) for L in d['photos'].values()), wait


def juvenile(r):
    """A record of a juvenile (its phase, or the judging tags' j flag): never a cover (app.js juvP)."""
    return r.get('ph') == 'juvenile' or 'j' in (r.get('jt') or '')[7:]


def watermarked(r):
    """A record judged with a visible watermark or text (the judging tags' w flag: judging/FISH.md "Watermark"; Pierre,
    2026-11-15, Q373): never a default cover while its unit has an adult photo without one (Q379, app.js seenCover since #968)."""
    return 'w' in str(r.get('jt') or '')[7:]


# core.js refLevel's and refScore's copies (the reference level and the reference look of a judged photo).
REF_LOOK = re.compile(r'^p1g0s[lm][1s]$')
REF_GOOD = 'p1g0sl1'


def ref_level(r):
    """core.js refLevel: a photo judged very easy (ease 4 or 5) with the reference look (its last letter is the count: one
    kind of fish, 1 or s; no juvenile, camouflage or out of the water). Read from the photo alone, never from its route in
    (rep, the flag r: docs/decisions/2026-11-19-fish-reference-from-photo.md)."""
    jt, e = str(r.get('jt') or ''), r.get('e') or 0
    return e >= 4 and bool(REF_LOOK.match(jt[:7])) and not set(jt[7:]) & set('jca')


def ref_score(jt):
    """core.js refScore: how much a judged photo looks like a reference photo (the field-guide traits; the flag r weighs
    nothing)."""
    c = str(jt or '')
    if len(c) < 7:
        return 0
    fl = re.sub(r'\d+$', '', c[7:])
    return sum(c[i] == v for i, v in enumerate(REF_GOOD)) - sum(x in fl for x in 'jca')


def first_photos(game, cur=None, fish=None, n=FIRST):
    """fish-photos.json "photos": {teaching id: [record]}, at most n of each entry's fish-game.json records (game: its
    photos, every record whole), the ones Home and the first questions want before the whole list is in: the adults first
    (a juvenile is never a cover: app.js juvP), Pierre's covers (curation.json fish.genera {id: {cover}}, by photo id),
    then a watermarked photo (watermarked) after the adults without one, when one of its units (its genus or its family:
    fish.json) has one (Pierre, 2026-11-15, Q379: the default cover avoids them, app.js seenCover since #968, which reads these
    photos until fish-game.json is in; his watermarked covers stay first, his choice: rule A1), then in core.js easyRank's
    order: the reference-level photos (refLevel: ref_level), the easiest, the most
    reference-like (ref_score), an open licence (tools/rights.py rights_rank), then by name (Codex review #931: an order
    by the rep flag alone kept eight ease-3 photos of t52 and left out both its ease-5 reference-level Waspfish photos);
    the best of each family of the entry's species before any second one (fish: fish.json families; core.js fishGen gives
    a photo to its species' family: Groupers' entry holds the Soapfishes'), so every family has its photos. Every one is
    already on R2 (the same record)."""
    from rights import rights_rank
    G = ((cur or {}).get('fish') or {}).get('genera') or {}
    covers = {pid(k['cover']) for k in G.values() if isinstance(k, dict) and k.get('cover')}
    # His covers on a juvenile he confirmed (coverJ naming the cover's photo: autosort.js treeCoverJ)
    # come with the adults.
    jok = {pid(k['cover']) for k in G.values()
           if isinstance(k, dict) and k.get('cover') and k.get('coverJ') and pid(k['coverJ']) == pid(k['cover'])}
    fam = {sid: f['id'] for f in (fish or {}).get('families') or [] for sid in f.get('species') or []}
    gen = {s['id']: s['genus'] for s in (fish or {}).get('species') or [] if s.get('id') and s.get('genus')}
    units = lambda r: {u for u in (gen.get(r.get('sp')), fam.get(r.get('sp'))) if u}  # noqa: E731  (its genus, its family)
    adult = lambda r: not juvenile(r) or pid(r['f']) in jok  # noqa: E731

    def key(r, clean=()):
        return (not adult(r), pid(r['f']) not in covers, watermarked(r) and bool(units(r) & clean), not ref_level(r),
                -(r.get('e') or 3), -ref_score(r.get('jt')), rights_rank(r), r['f'])

    def pick(L):
        clean = {u for r in L if adult(r) and not watermarked(r) for u in units(r)}  # units with an adult without a watermark
        L, seen, lead = sorted(L, key=lambda r: key(r, clean)), set(), []
        for r in L:
            if fam.get(r.get('sp')) not in seen:
                seen.add(fam.get(r.get('sp')))
                lead.append(r)
        return (lead + [r for r in L if r not in lead])[:max(n, len(lead))]
    return {t: pick(L) for t, L in (game or {}).items() if L}


def sheet_of(sheet, game):
    """The sheet-only photos kept: {species id: [record]} of the species with no photo in play (game: fish-game.json
    photos), copies (a download changes them)."""
    on = {r.get('sp') for L in (game or {}).values() for r in L}
    return {sid: [dict(r) for r in L] for sid, L in (sheet or {}).items() if sid not in on and L}


def photos_dumps(d):
    """fish-photos.json: one entry per line under "photos", one species per line under "sheet" (every record whole)."""
    c = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))  # noqa: E731

    def part(k):
        rows = ',\n'.join(f'{c(t)}:{c(L)}' for t, L in d[k].items())
        return f'{c(k)}:{{' + (f'\n{rows}\n' if rows else '') + '}'
    head = [f'{c(k)}:{c(v)}' for k, v in d.items() if k not in ('photos', 'sheet')]
    return '{' + ',\n'.join(head + [part('photos'), part('sheet')]) + '}\n'


def write_photos(root, prev, first, sheet):
    """Writes fish-photos.json (the first photos, the sheet-only photos), its built date kept when nothing changed."""
    d = {'v': PHOTOS_V, 'built': date.today().isoformat(),
         'about': "the first fish photos (a few of fish-game.json's per entry, read until it is in) and the sheet-only photos, "
                  'all on R2 (tools/fish_game.py first_photos, sheet_of)', 'photos': first, 'sheet': sheet}
    same = (prev or {}).get('v') == PHOTOS_V and prev.get('photos') == first and prev.get('sheet') == sheet
    if same and prev.get('built'):
        d['built'] = prev['built']
    text = photos_dumps(d)
    p = os.path.join(root, PHOTOS_FILE)
    if not os.path.exists(p) or open(p, encoding='utf-8').read() != text:
        open(p, 'w', encoding='utf-8').write(text)


def short_entries(fish, game_photos):
    """The level-1 entries with fewer than MIN very easy photos in play (more judged photos wanted; they play all the same:
    the stopgap that joined them is retired)."""
    _, order = entries(fish)
    return [t for t in order if sum(1 for p in game_photos.get(t, []) if (p.get('e') or 0) >= EASY) < MIN]


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--out', default='r2-upload')
    ap.add_argument('--plan', action='store_true')
    ap.add_argument('--rewrite', action='store_true')
    ap.add_argument('--max', type=int, default=MAX, help='at most this many downloads in this run (FISH_MAX)')
    a = ap.parse_args()
    if a.rewrite:
        d = load(ROOT, OUT_FILE)
        with open(os.path.join(ROOT, OUT_FILE), 'w', encoding='utf-8') as fh:
            fh.write(dumps(d))
        fp = load(ROOT, PHOTOS_FILE, {}) or {}
        sheet = sheet_of(fp.get('sheet'), d['photos'])
        write_photos(ROOT, fp, first_photos(d['photos'], load(ROOT, 'curation.json', {}), load(ROOT, 'fish.json')), sheet)
        wait = sum(1 for L in sheet.values() for r in L if r.get('r'))
        print(f'{OUT_FILE} written again ({sum(len(L) for L in d["photos"].values())} photos); {PHOTOS_FILE} from it '
              f'({sum(len(L) for L in sheet.values())} sheet-only photos, {wait} to download at the next run)')
        return
    if a.plan:
        fish, cur, cand, sug, refs, codes, crops, rkeep = inputs(ROOT)
        todo, keep, _ = plan(fish, cur, cand, sug, load(ROOT, OUT_FILE, {'photos': {}}), refs, codes, crops, rkeep=rkeep, boxes=boxes_in(ROOT))
        allr = {**keep, **{r['f']: r for r, _, _ in todo}}
        d = doc(fish, allr)
        fb = sum(1 for r, _, _ in todo if r.get('via') == 'fishbase')
        how = {k: sum(1 for r in allr.values() if r.get('auto') == k) for k in ('cand', 'ref')}
        print(f'in play: {len(allr)} photos over {len({r["sp"] for r in allr.values()})} species (Pierre\'s adds '
              f'{len(allr) - how["cand"] - how["ref"]}, candidates judged sure {how["cand"]}, reference photos {how["ref"]}); '
              f'to download: {len(todo)} ({fb} from FishBase), {len(todo) * 4} files, about {len(todo) * KB_PER_PHOTO / 1024:.0f} MB '
              f'(the whole list: about {len(allr) * KB_PER_PHOTO / 1024:.0f} MB on R2); at most {a.max} a run: '
              f'{-(-len(todo) // a.max) if todo else 0} run(s), the reference photos and the starters first')
        tl = sum(1 for r in keep.values() if r.get('bb') and not ('xc' in r or 'xn' in r))
        tw = sum(1 for r, _, _ in todo if r.get('bb'))
        made = sum(1 for r in keep.values() if 'xc' in r)
        print(f'tiles ({TILE} px squares, {TILE_SUF}.webp): {made} made, {sum(1 for r in keep.values() if "xn" in r)} refused; '
              f'to make: {tl} alone (the original fetched again) and {tw} with their download, about '
              f'{(tl + tw) * TILE_KB / 1024:.1f} MB; {sum(1 for r in allr.values() if tile_tags(r.get("jt")) and not r.get("bb"))} '
              'photos pass the tile tags but wait for a box (judging/FISH.md "The fish\'s box")')
        sh = [r for L in sheet_of((load(ROOT, PHOTOS_FILE, {}) or {}).get('sheet'), d['photos']).values() for r in L if r.get('r')]
        print(f'sheet-only photos to download: {len(sh)} ({len(sh) * 4} files, about {len(sh) * KB_PER_PHOTO / 1024:.1f} MB)'
              + (': ' + ', '.join(r['f'] for r in sh) if sh else ''))
        st = short_entries(fish, d['photos'])
        print(f'entries with fewer than {MIN} very easy photos in play (more judged photos wanted): {len(st)}: ' + ', '.join(st))
        return
    import slot
    slot.guard('tools/fish_game.py')  # one heavy run at a time on the machine (rule W24)
    done, failed, n, wait = run(a.out, limit=a.max)
    print(f'fish: downloaded {done} into {a.out}/ (upload: tools/r2_sync.sh {a.out}), {len(failed)} failed; {n} photos in {OUT_FILE}'
          + (f'; {wait} more wait for the next run' if wait else ''))


if __name__ == '__main__':
    main()
