#!/usr/bin/env python3
"""REE-386 calibration batch: the judge's sheets, two photos per sheet, from the blind list (sample.js --blind).

Each photo: its 1600 px file from R2 (the site's photo store, core.js PHOTO_BASE), the whole frame with a 10% grid, and
under it two 100% crops of the 1600 px file: the sharpest area (edge energy) and the centre, to read the clarity tag and
the corallites at full size (judging/BRIEF.md "quality": the fine detail at 100%). The label carries the sample number,
genus, view and growth form, never Pierre's quality (the judging is blind to it).

  python3 -I tools/studies/ree386/sheets.py BLIND.json DIR   downloads into DIR/img, writes DIR/sheets/NNN.jpg
DIR stays outside the repository (the scratchpad); delete it after.
"""
import json
import os
import sys
import urllib.request

from PIL import Image, ImageDraw, ImageFilter, ImageStat

COL = 780  # one photo's column
OV_H = 560  # the whole frame's height at most
T = 380  # a 100% crop's side


def fetch(url, out):
    if not os.path.exists(out):
        req = urllib.request.Request(url, headers={'User-Agent': 'reef-id-judging'})
        with urllib.request.urlopen(req, timeout=60) as r, open(out + '.part', 'wb') as fh:
            fh.write(r.read())
        os.replace(out + '.part', out)
    return out


def column(p, path):
    im = Image.open(path).convert('RGB')
    W, H = im.size
    t = min(T, W, H)
    edges = im.convert('L').filter(ImageFilter.FIND_EDGES)
    tiles = sorted(((ImageStat.Stat(edges.crop((x, y, x + t, y + t))).mean[0], x, y)
                    for y in range(0, max(1, H - t), t // 2) for x in range(0, max(1, W - t), t // 2)), reverse=True)
    sharp = tiles[0][1:] if tiles else (0, 0)
    centre = (W // 2 - t // 2, H // 2 - t // 2)
    ov = im.copy()
    ov.thumbnail((COL, OV_H))
    s = ov.width / W
    d = ImageDraw.Draw(ov)
    for k in range(1, 10):
        d.line([(ov.width * k // 10, 0), (ov.width * k // 10, ov.height)], fill=(255, 0, 255))
        d.line([(0, ov.height * k // 10), (ov.width, ov.height * k // 10)], fill=(255, 0, 255))
    for (x, y), c in ((sharp, (255, 0, 0)), (centre, (255, 255, 0))):
        d.rectangle([x * s, y * s, (x + t) * s, (y + t) * s], outline=c, width=2)
    C = Image.new('RGB', (COL, 22 + OV_H + 8 + T), (30, 30, 30))
    dd = ImageDraw.Draw(C)
    dd.text((4, 4), f"#{p['n']} {p['genus']} {p['view']} form {p.get('form') or '-'}  {W}x{H}", fill=(255, 255, 255))
    C.paste(ov, (0, 22))
    for k, (x, y) in enumerate((sharp, centre)):
        C.paste(im.crop((x, y, x + t, y + t)), (k * (T + 10), 22 + OV_H + 8))
    return C


def main(blind, out):
    rows = json.load(open(blind, encoding='utf-8'))['photos']
    os.makedirs(os.path.join(out, 'img'), exist_ok=True)
    os.makedirs(os.path.join(out, 'sheets'), exist_ok=True)
    for i in range(0, len(rows), 2):
        pair = rows[i:i + 2]
        cols = []
        for p in pair:
            try:
                cols.append(column(p, fetch(p['image'], os.path.join(out, 'img', p['f'] + '.webp'))))
            except Exception as e:  # noqa: BLE001 - one failed photo is listed, the rest go on
                print('FAILED', p['n'], p['f'], e)
        if not cols:
            continue
        S = Image.new('RGB', (2 * COL + 10, cols[0].height), (0, 0, 0))
        for k, c in enumerate(cols):
            S.paste(c, (k * (COL + 10), 0))
        name = os.path.join(out, 'sheets', f"{pair[0]['n']:03d}.jpg")
        S.save(name, quality=85)
        print(name, ' '.join(str(p['n']) for p in pair))


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
    import slot
    slot.guard('tools/studies/ree386/sheets.py')  # many images: one heavy run at a time on the machine (rule W24)
    main(sys.argv[1], sys.argv[2])
