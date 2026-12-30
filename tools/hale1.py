"""Cleans the hale1 clothes and bags and gives them the thick dark outline of the other pieces.

    pip install numpy pillow scipy
    python3 tools/hale1.py                      all pieces (about a minute)
    python3 tools/hale1.py top/h14 bottom/h33   only these
    python3 tools/hale1.py --out /tmp/x --marks top/h14     somewhere else, with the removed parts in magenta

It always starts from the pictures as they were first added (git commit 0b92dcb), so it can be run again after a change
to the settings. What it does to a piece:
  1. removes what is left of the sheet it was cut from: white paper, bits of the old model's light skin, loose crumbs
  2. ends straight-cut long sleeves in a cuff across the arm
  3. smooths the edge and draws the outline

Settings for single pieces are in hale1.json, in picture coordinates (600 x 900). All of them are lists of polygons:
  cut   remove everything in here          keep  never remove anything in here
  pale  remove white and light skin here   fill  close a hole or a torn edge with the cloth around it
        (the same polygon under cut and fill: put cloth over a spot)
and
  light   true: pale cloth, so do not look for white and light skin by yourself (false: do look)
  straps  lines [x0, y0, x1, y1] that were too thin to survive and are drawn again
  spikes  false: leave thin wedges between arm and body alone
  sheer   black lace: the old model's skin in it becomes see-through, so the doll's own skin shows (polygons: the white
          paper in here too). On skirts and shorts it gets a black lining down to the end of the basics instead.
"""
import io, json, subprocess, sys
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent.parent
FIRST = '0b92dcb'
S = 4                          # drawn four times larger, then made smaller, for smooth edges
INK = np.array([14., 11., 12.])
SETTINGS = json.loads((ROOT / 'tools/hale1.json').read_text())
EIGHT = np.ones((3, 3))
YY, XX = np.mgrid[:900, :600]


def original(piece):
    data = subprocess.run(['git', '-C', str(ROOT), 'show', f'{FIRST}:assets/{piece}.webp'], capture_output=True, check=True).stdout
    return np.asarray(Image.open(io.BytesIO(data)).convert('RGBA')).astype(np.float32)


def area(polygons):
    im = Image.new('L', (600, 900), 0)
    for p in polygons or []:
        ImageDraw.Draw(im).polygon([tuple(q) for q in p], fill=255)
    return np.asarray(im) > 0


def disk(r):
    y, x = np.mgrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r + 1


def parts(mask):
    lab, n = nd.label(mask, EIGHT)
    return [(box, lab[box] == i) for i, box in enumerate(nd.find_objects(lab), 1)]


def pale_pixels(rgb):
    hi, lo = rgb.max(2), rgb.min(2)
    sat = (hi - lo) / np.maximum(hi, 1)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    skin = (r >= g) & (g >= b - 8) & (r > 185) & (sat > .06) & (sat < .40) & (r - g < 90) & (g - b < 45)
    return skin, (lo > 226) & (sat < .09), (lo > 190) & (sat < .12) & (r >= b - 3)


def leftovers(rgb, solid, cfg):
    """white paper and light skin that came along with the piece"""
    skin, white, pale = pale_pixels(rgb)
    out = solid & area(cfg.get('pale')) & (skin | pale)
    light = cfg.get('light')
    if light is None:              # a pale piece: its own cloth looks like the paper and the skin
        light = ((skin | white) & solid).sum() > .2 * solid.sum()
    if light:
        return out
    outside = nd.binary_dilation(~solid, iterations=2)
    for like, inner, edge in ((white, 26, 5), (skin | pale, 60, 8)):
        like = like & solid
        deep = nd.distance_transform_edt(like)
        for box, part in parts(like):
            size, touch = part.sum(), (part & outside[box]).sum()
            if touch >= max(edge, .25 * size) or (size >= inner and deep[box][part].max() >= 2.2):
                out[box] |= part
    return out & ~area(cfg.get('keep'))


def spikes(solid):
    """thin wedges between arm and body, left where the sheet's shadow was cut"""
    zone = (np.abs(XX - 300) > 40) & (np.abs(XX - 300) < 105) & (YY > 335) & (YY < 450)
    broad = nd.binary_opening(solid, disk(4))
    sides, _ = nd.label(broad, EIGHT)
    out = np.zeros_like(solid)
    for box, part in parts(solid & ~broad & zone):
        if part.sum() < 14 or part.shape[0] < 7:
            continue
        near = np.zeros_like(solid); near[box] = part
        held = np.unique(sides[nd.binary_dilation(near, iterations=2)])
        if (held > 0).sum() < 2:                 # a bridge between two parts is a real piece of cloth
            out[box] |= part
    return out


def stubs(rgb, solid):
    """bits of the old model's waist above the waistband, and of her legs under the hem"""
    waist = np.median([np.where(solid[:, x])[0][0] for x in range(280, 321) if solid[:, x].any()])
    side = (np.abs(XX - 300) > 30) & (np.abs(XX - 300) < 62) & (YY < waist - 3)
    skin = pale_pixels(rgb)[0] & (rgb.max(2) - rgb.min(2) > .1 * rgb.max(2))
    out = solid & side & skin
    solid = solid & ~out
    broad = nd.binary_opening(solid, disk(4))
    for box, part in parts(solid & ~broad):
        y0, y1, x0, x1 = box[0].start, box[0].stop, box[1].start, box[1].stop
        middle = abs((x0 + x1) / 2 - 300)
        if middle < 24 and y0 > 440 and y1 - y0 >= 4 and x1 - x0 < 20 and not solid[min(899, y1 + 1):y1 + 12, x0:x1].any():
            out[box] |= part
    for box, part in parts(solid & ~broad & side):
        if part.shape[0] >= 3 and part.shape[1] < 26:
            out[box] |= part
    return out


def cuffs(solid):
    """long sleeves were cut off level; cut them across the arm instead"""
    gone, lines = np.zeros_like(solid), []
    for side in (-1, 1):
        half = solid & ((XX - 300) * side > 62) & (YY > 380)
        rows = np.where(half.any(1))[0]
        if not len(rows) or rows[-1] < 436:
            continue
        end = rows[-1]
        xs = np.where(half[end - 2])[0]
        if len(xs) < 8 or not half[end - 40].any():
            continue
        slope = (np.where(half[end - 3])[0].mean() - np.where(half[end - 40])[0].mean()) / 37      # how far the arm leans
        inner = xs[0] if side > 0 else xs[-1]    # the corner next to the body keeps its place
        width = xs[-1] - xs[0] + 1
        gone |= half & (hem(YY, XX, side, end, slope, inner, width) > 0) & (YY > end - 40)
        lines.append((side, end, slope, inner, width))
    return gone, lines


def hem(y, x, side, end, slope, inner, width):
    """how far a point is below the end of the sleeve, which is a shallow curve across the arm"""
    across = np.clip((x - inner) * side / width, 0, 1)
    return (y - end) + slope * (x - inner) + 2.6 - 10.4 * across * (1 - across)


def clean(piece, a, cfg):
    kind = piece.split('/')[0]
    rgb = a[..., :3].copy()
    solid = a[..., 3] > 110
    first = solid.copy()
    solid = solid & ~leftovers(rgb, solid, cfg) & ~area(cfg.get('cut'))
    if kind == 'top' and cfg.get('spikes', True):
        solid &= ~spikes(solid)
    if kind == 'bottom':
        solid &= ~stubs(rgb, solid)
    for box, part in parts(solid):               # crumbs; a strap over the shoulder is none
        limit = 60 if kind == 'bag' else 45 if kind == 'top' and box[0].start < 300 else 150 if kind == 'top' else 60
        if part.sum() < limit:
            solid[box] &= ~part
    first |= area(cfg.get('fill'))
    for poly in cfg.get('fill', []):
        inside = area([poly])
        new = inside & ~solid
        ring = nd.binary_dilation(inside, iterations=9) & solid & (nd.distance_transform_edt(solid) > 3)
        rgb[new] = np.median(rgb[ring], 0)
        solid |= new
    gone, hems = cuffs(solid) if kind == 'top' else (False, [])
    solid &= ~np.asarray(gone)
    hole, n = nd.label(~solid)                   # pinholes
    size = np.bincount(hole.ravel(), minlength=n + 1); size[0] = 10 ** 9
    solid |= (size < 7)[hole]
    unknown = solid & ~first
    if kind == 'bottom':                         # the white gap between the old model's legs
        _, white, pale = pale_pixels(rgb)
        if np.median(rgb[solid]) < 150:
            unknown |= nd.binary_dilation(solid & (white | pale) & (np.abs(XX - 300) < 9) & (YY > 470) & (YY < 545)) & solid
    if cfg.get('straps'):
        im = Image.new('L', (600 * 4, 900 * 4), 0)
        for x0, y0, x1, y1 in cfg['straps']:
            ImageDraw.Draw(im).line([x0 * 4, y0 * 4, x1 * 4, y1 * 4], fill=255, width=11)
        new = (np.asarray(im.resize((600, 900), Image.BOX)) > 110) & ~solid
        unknown |= new
        solid |= new
    if unknown.any():
        idx = nd.distance_transform_edt(unknown | ~solid, return_distances=False, return_indices=True)
        rgb[unknown] = rgb[idx[0], idx[1]][unknown]
    return rgb, solid, hems


def draw(rgb, solid, hems, calm):
    """smooth edge and outline; returns RGBA bytes"""
    ys, xs = np.where(solid)
    y0, y1, x0, x1 = max(0, ys.min() - 6), min(900, ys.max() + 7), max(0, xs.min() - 6), min(600, xs.max() + 7)
    m, rgb = solid[y0:y1, x0:x1], rgb[y0:y1, x0:x1]
    depth = nd.distance_transform_edt(m)
    # colours at the very edge are mixed with the old background: take them from a little further in
    good = (depth >= 2) | (m & (nd.maximum_filter(depth, 7) < 2.6))
    idx = nd.distance_transform_edt(~good, return_distances=False, return_indices=True)
    rgb = rgb[idx[0], idx[1]]
    big = lambda v: nd.zoom(v, (S, S) + (1,) * (v.ndim - 2), order=1, grid_mode=True, mode='nearest')
    t = big(nd.gaussian_filter(nd.maximum_filter(depth, 9), 1.5).astype(np.float32))
    M = big(m.astype(np.float32))
    w = np.clip((t - 2.2) / 2.5, 0, 1)           # broad parts get a calm edge, straps and chains keep their shape
    M = nd.gaussian_filter(M, calm * S) * w + nd.gaussian_filter(M, .7 * S) * (1 - w) > .5
    sdf = (nd.distance_transform_edt(M) - nd.distance_transform_edt(~M)) / S
    inner, outer = np.clip(.42 * t - .35, .2, 1.75), np.clip(.45 + .12 * t, .6, .95)
    col = big(rgb.astype(np.float32))
    for side, end, slope, corner, width in hems:       # a seam a little above the end of the sleeve
        yy, xx = np.mgrid[:M.shape[0], :M.shape[1]].astype(np.float32)
        yy, xx = yy / S + y0, xx / S + x0
        across = (xx - corner) * side / width
        col[(np.abs(hem(yy, xx, side, end, slope, corner, width) + 7) < .65) & (sdf > 0) & (across > -.3) & (across < 1.4)] *= .45
    col[(sdf > -outer) & (sdf < inner)] = INK
    A = (sdf > -outer).astype(np.float32)
    box = lambda v: v.reshape(m.shape[0], S, m.shape[1], S, -1).mean((1, 3))
    A2, P2 = box(A)[..., 0], box(col * A[..., None])
    out = np.zeros((900, 600, 4), np.float32)
    out[y0:y1, x0:x1, :3] = np.where(A2[..., None] > 0, P2 / np.maximum(A2[..., None], 1e-6), 0)
    out[y0:y1, x0:x1, 3] = A2 * 255
    return np.clip(out + .5, 0, 255).astype(np.uint8)


def see_through(img, piece, places):
    """black lace over the old model's skin or white paper, turned into black lace over nothing"""
    p = img[..., :3].astype(np.float32)
    lum = p.mean(2)
    warm = np.clip(((p[..., 0] - p[..., 2]) / np.maximum(lum, 1) - .1) / .1, 0, 1)
    thin = warm * np.clip(lum / 172, 0, .84)                     # how much of what is behind the lace comes through
    grey = area(places) & (warm < .5)
    thin = np.where(grey, np.clip((lum - 40) / 190, 0, .84), thin)
    behind = np.where(grey[..., None], np.array([232., 232., 232.]), np.array([200., 163., 156.]))
    lace = np.clip((p - thin[..., None] * behind) / (1 - thin[..., None]), 24, 60)
    lining = (YY < 492) & piece.startswith('bottom/') & ~grey
    out = img.astype(np.float32)
    out[..., :3] = np.where((thin > .03)[..., None], np.where(lining[..., None], lace * (1 - thin[..., None]) + thin[..., None] * 66, lace), p)
    out[..., 3] = np.where(lining, img[..., 3], img[..., 3] * (1 - np.where(thin > .03, thin, 0)))
    return np.clip(out + .5, 0, 255).astype(np.uint8)


def run(job):
    piece, out, marks = job
    a = original(piece)
    cfg = SETTINGS.get(piece, {})
    rgb, solid, hems = clean(piece, a, cfg)
    img = draw(rgb, solid, hems, 1.0 if piece.startswith('bag/') else 1.7)
    if 'sheer' in cfg:
        img = see_through(img, piece, cfg['sheer'])
    f = Path(out) / f'assets/{piece}.webp'
    f.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(img, 'RGBA').save(f, 'WEBP', quality=88, alpha_quality=100, method=5)
    gone = (a[..., 3] > 110) & ~solid
    if marks:
        a = a.copy(); a[gone] = [255, 0, 255, 255]; a[solid & (a[..., 3] <= 110)] = [0, 90, 255, 255]
        Image.fromarray(a.astype(np.uint8), 'RGBA').save(Path(out) / f'{piece.replace("/", "_")}_marks.png')
    return piece, int(gone.sum())


if __name__ == '__main__':
    args = sys.argv[1:]
    out = args[args.index('--out') + 1] if '--out' in args else str(ROOT)
    marks = '--marks' in args
    pieces = [p for p in args if p.split('/')[0] in ('top', 'bottom', 'bag')] or [f'{c}/h{i}' for c, n in (('top', 47), ('bottom', 80), ('bag', 16)) for i in range(1, n + 1)]
    with Pool() as pool:
        for piece, n in pool.imap_unordered(run, [(p, out, marks) for p in pieces]):
            print(piece, 'removed', n, 'pixels')
