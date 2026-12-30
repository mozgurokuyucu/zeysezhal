"""The deeper skin tones of the doll, made from the pictures of the pack.

Every skin of the pack is the same drawing in other colours. Comparing the darkest one with the lightest one
shows what is skin (it changes) and what is line art or underwear (it does not). The skin is then multiplied to
the new tone, so blushes, highlights and shadows stay where the artist put them.

The ears and closed eyelids exist only for the skin called "Fair". For every other skin the script finds the
colour filter (key "f" in assets/manifest.js) that turns them into that skin.

    python3 tools/skins.py              write the pictures to assets/ and print the lines for assets/manifest.js
    python3 tools/skins.py --out DIR    write them somewhere else first

Needs numpy, pillow and scipy.
"""
import argparse
import json
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

ASSETS = Path(__file__).resolve().parent.parent / 'assets'
LIGHT, DARK = 'a', 'd'
PACK = ['a', 'b', 'q', 'c', 'd']
# id, name, the colour of plain skin, how strong the blushes and the highlights are (1 = as in the pack)
TONES = [
    ('e', 'Wheat', (220, 166, 130), .9, 1),
    ('f', 'Bronze', (177, 118, 88), .9, 1.1),
    ('g', 'Deep brown', (133, 86, 66), .9, 1.3),
    ('h', 'Ebony', (99, 64, 51), .9, 1.6),
]
PICTURES = ['skin/{}', 'arms/{}', 'arms/{}_hand'] + [f'body/{{}}_{u}{b}' for u in ('bra', 'sport', 'nude') for b in ('', '_b')]
# plain skin (forehead and thighs) and the two colours of the ear and eyelid pictures
FACE, EYELID, INNER_EAR = (slice(205, 240), slice(275, 325)), (238, 210, 206), (236, 164, 160)


def load(name):
    return np.asarray(Image.open(ASSETS / f'{name}.webp').convert('RGBA')).astype(float)


def plain(img):
    """the colour of skin without line, blush or shine"""
    px = img[520:640, 245:290].reshape(-1, 4)
    px = px[(px[:, 3] > 250) & (px[:, :3].min(1) > 90)][:, :3]
    return np.median(px, 0)


def retone(light, dark, flat, tone):
    _, _, colour, blush, shine = tone
    a, d = light[..., :3], dark[..., :3]
    # 1 on skin at any brightness, 0 on line art and underwear (their small differences are only compression noise)
    skin = np.clip((np.abs(a - d).max(2) / np.maximum(d.max(2), 12) - .08) / .16, 0, 1)
    ratio = d / flat
    # a blush is where green and blue drop more than red; a highlight is brighter than plain skin
    ratio = np.where(ratio < 1, ratio.max(2, keepdims=True) + (ratio - ratio.max(2, keepdims=True)) * blush, 1 + (ratio - 1) * shine)
    new = np.clip(ratio * np.array(colour, float), 0, 255)
    out = dark.copy()
    out[..., :3] = d + (new - d) * skin[..., None]
    return out


# ---- the same colour filters as in js/hand/colours.js ----
def saturate(s):
    return np.array([[.213 + .787 * s, .715 - .715 * s, .072 - .072 * s], [.213 - .213 * s, .715 + .285 * s, .072 - .072 * s], [.213 - .213 * s, .715 - .715 * s, .072 + .928 * s]])


def turn(deg):
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    return np.array([[.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928],
                     [.213 - c * .213 + s * .143, .715 + c * .285 + s * .140, .072 - c * .072 - s * .283],
                     [.213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072]])


def sepia(v):
    k = 1 - v
    return np.array([[.393 + .607 * k, .769 - .769 * k, .189 - .189 * k], [.349 - .349 * k, .686 + .314 * k, .168 - .168 * k], [.272 - .272 * k, .534 - .534 * k, .131 + .869 * k]])


def apply(colour, b, v, s, h):
    x = np.clip(np.array(colour, float) * b, 0, 255)
    x = np.clip(sepia(v) @ x, 0, 255)
    x = np.clip(saturate(s) @ x, 0, 255)
    return np.clip(turn(h) @ x, 0, 255)


def part_filter(face, flush):
    """the filter that turns the eyelid and ear pictures into this skin"""
    err = lambda v: np.concatenate([(apply(EYELID, *v) - face) * 3, (apply(INNER_EAR, *v) - flush) * .6])
    limits = ((.1, 0, 0, -60), (1.5, 1, 6, 60))
    best = min((least_squares(err, (b, v, s, h), bounds=limits, x_scale=(.1, .2, .3, 10)) for b in (.4, .8, 1.1) for v in (.2, .7) for s in (1, 3) for h in (-10, 10)), key=lambda r: r.cost)
    b, v, s, h = best.x
    return f'brightness({b:.3f}) sepia({v:.2f}) saturate({s:.2f}) hue-rotate({h:.1f}deg)', np.abs(apply(EYELID, round(b, 3), round(v, 2), round(s, 2), round(h, 1)) - face).max()


def write(job):
    pic, out = job
    flat = plain(load(f'skin/{DARK}'))
    light, dark = load(pic.format(LIGHT)), load(pic.format(DARK))
    for tone in TONES:
        dst = out / f'{pic.format(tone[0])}.webp'
        dst.parent.mkdir(parents=True, exist_ok=True)
        Image.fromarray(retone(light, dark, flat, tone).round().astype(np.uint8), 'RGBA').save(dst, quality=88, alpha_quality=100, method=5)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', type=Path, default=ASSETS)
    out = ap.parse_args().out
    with Pool(4) as pool:
        pool.map(write, [(pic, out) for pic in PICTURES], chunksize=1)
    lines = []
    for sid in PACK + [t[0] for t in TONES]:
        img = np.asarray(Image.open((ASSETS if sid in PACK else out) / f'skin/{sid}.webp').convert('RGBA')).astype(float)
        face = img[FACE].reshape(-1, 4)
        face = np.median(face[(face[:, 3] > 250) & (face[:, :3].max(1) > 50)][:, :3], 0)
        body = img[(img[..., 3] > 250) & (img[..., :3].max(2) > .45 * face.max())][:, :3]
        line = {'id': sid, 'avg': '#%02x%02x%02x' % tuple(int(v) for v in body.mean(0).round())}
        if sid != 'b':
            line['f'], off = part_filter(face, face * (.965, .8, .82))
            line['off'] = round(float(off), 1)
        lines.append(line)
    for line in lines:
        print(json.dumps(line))


if __name__ == '__main__':
    main()
