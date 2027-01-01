# 특별 지역 구역도의 바탕 열두 가지
import numpy as np, os
from PIL import Image, ImageDraw
from scipy import ndimage as nd
O = os.path.dirname(os.path.abspath(__file__)) + '/out/'; os.makedirs(O, exist_ok=True); W, H = 1200, 820
hx = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
def nz(s, sd, ax=1.0):
    rg = np.random.default_rng(sd); a = rg.random((int(H / s) + 5, int(W / (s * ax)) + 5)).astype(np.float32); a = nd.zoom(a, (s, s * ax), order=3)[:H, :W]; return (a - a.mean()) / a.std()
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); sm = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
def lay(c, col, a): return c * (1 - a[..., None]) + hx(col) * a[..., None]
def hills(sd, s=250, ax=1.8):
    h = nz(s, sd, ax) + .3 * nz(s * .5, sd + 1, ax) + .05 * nz(s * .2, sd + 2, 1.3); gy, gx = np.gradient(h); t = (gx * .5 + gy) * s * .5; return h, np.tanh(-t * .55)
def finish(img, vig='#b9a071', va=.5, edge='#efe3c4'):
    r = np.maximum(np.abs(xx / W - .5), np.abs(yy / H - .5)) * 2; q = np.hypot((xx / W - .5) * 1.9, (yy / H - .5) * 1.9)
    img = lay(img, vig, sm(q, .62, 1.35) * va); wv = (np.sin(xx * 1.9) + np.sin(yy * 1.9)) * .008
    img = img * (1 + wv + .018 * nz(1.7, 77) + .02 * nz(40, 78))[..., None]; g = img.mean(-1, keepdims=True); img = g + (img - g) * .9
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), 'RGB')
def land(sd, base, lo, hi, dark, patch=None, k=.75, hatch=.26):
    h, t = hills(sd); c = np.ones((H, W, 3), np.float32) * hx(base); c = lay(c, lo, sm(-h, .3, 2) * .7); c = lay(c, hi, sm(h, .3, 2) * .7)
    if patch: c = lay(c, patch, sm(nz(170, sd + 9), .6, 1.7) * .7)
    c = c * (1 - np.clip(t, 0, 1)[..., None] * .0); lit = np.clip(t, 0, 1)[..., None] * .5; c = c * (1 - lit) + (c * .4 + hx('#fff4d6') * .6) * lit
    d = np.clip(-t, 0, 1)[..., None] * k; c = c * (1 - d) + c * hx(dark) / 255 * d
    ph = (xx * .62 + yy * .78 + nz(30, sd + 5) * 1.4) % 6.2; ht = np.clip(1.1 - np.abs(ph - 3.1), 0, 1) * sm(-t, .12, .75) * hatch; return lay(c, '#4d3a32', ht)
def path(c, pts, w, fill, case='#f5ebcf'):
    from numpy import array
    im = Image.new('L', (W * 2, H * 2)); d = ImageDraw.Draw(im); im2 = Image.new('L', (W * 2, H * 2)); d2 = ImageDraw.Draw(im2); t = np.linspace(0, len(pts) - 1, 240); P = np.array(pts, float); X = nd.map_coordinates(nd.gaussian_filter1d(np.interp(t, range(len(pts)), P[:, 0]), 9), [np.arange(240)], order=1); Y = nd.gaussian_filter1d(np.interp(t, range(len(pts)), P[:, 1]), 9)
    q = [(a * 2, b * 2) for a, b in zip(X, Y)]; d.line(q, fill=255, width=(w + 9) * 2, joint='curve'); d2.line(q, fill=255, width=w * 2, joint='curve'); a = np.asarray(im.resize((W, H), Image.LANCZOS)) / 255.; b = np.asarray(im2.resize((W, H), Image.LANCZOS)) / 255.; return lay(lay(c, case, a.astype(np.float32) * .9), fill, b.astype(np.float32))
def seas(sd, a, b, isle=None):
    d = nz(230, sd) ; c = np.ones((H, W, 3), np.float32) * hx(a); c = lay(c, b, sm(d, -.4, 1.6))
    im = Image.new('L', (W, H)); dr = ImageDraw.Draw(im); rg = np.random.default_rng(sd)
    for i in range(150):
        x, y = rg.random() * W, rg.random() * H; n = rg.integers(1, 4)
        for k in range(n): dr.arc((x + k * 22, y - 5, x + k * 22 + 22, y + 9), 200, 340, fill=int(90 + rg.random() * 90), width=2)
    c = lay(c, '#f6f1dc', nd.gaussian_filter(np.asarray(im).astype(np.float32) / 255, .6)); return c
B = {}
B['grass'] = finish(path(land(1, '#adb069', '#9fa65f', '#c2bd7c', '#7c705c', '#b9ae72'), [(-40, 610), (260, 560), (470, 650), (760, 600), (980, 690), (1260, 640)], 20, '#97babd'))
B['steppe'] = finish(land(21, '#c3b872', '#b1ad68', '#d3c587', '#85745a', '#cdb67a'))
B['snow'] = finish(land(31, '#dfe3dd', '#c9d3d3', '#f0f1ea', '#7f8fa0', '#cdd6d2', .62, .18), '#a9b4b4', .5)
B['sand'] = finish(land(41, '#dfc78f', '#d3b67a', '#ead7a6', '#957a5c', None, .7, .2))
B['loess'] = finish(land(51, '#cfaf77', '#c09c64', '#dcc08a', '#8c6a52', '#b7ab70', .75, .24))
B['stone'] = finish(land(61, '#b1ab8c', '#9f9d82', '#c4bc9b', '#716a63', '#a5ab76'))
B['peach'] = finish(path(land(71, '#b9b979', '#aab26e', '#d3c88f', '#84735f', '#e3bfb0'), [(-40, 250), (240, 330), (520, 270), (800, 360), (1260, 300)], 18, '#9cc0c2'), '#c79a8d', .42)
B['sea'] = finish(seas(81, '#9dc0c0', '#7fa9b0'), '#7a98a0', .5)
c = seas(91, '#5f97a3', '#47788a'); 
for i, (x, w, a) in enumerate([(160, 90, .16), (420, 60, .12), (640, 120, .15), (930, 80, .13)]): c = lay(c, '#d9f3ee', np.clip(1 - np.abs(xx - x - yy * .35) / w, 0, 1) * a * (1 - yy / H))
B['deep'] = finish(c, '#2e5364', .6)
B['under'] = finish(land(101, '#8a705a', '#705a49', '#a0866a', '#4a3a3a', '#6b625a', .8, .34), '#3d2f2c', .72)
c = land(111, '#6d7a86', '#58667a', '#8690a0', '#3f435c', '#776f8d', .7, .26); B['night'] = finish(c, '#343a52', .66)
g = np.ones((H, W, 3), np.float32) * hx('#edf0ec'); h, t = hills(121, 230); g = lay(g, '#c5d3df', np.clip(-t, 0, 1) * .75); im = Image.new('L', (W, H)); d = ImageDraw.Draw(im)
for lv in (-1.4, -.7, 0, .7, 1.4): e = np.abs(h - lv) / (np.hypot(*np.gradient(h)) + 1e-3); g = lay(g, '#5f82ad', np.clip(1.5 - e, 0, 1) * .4)
B['porcelain'] = finish(g, '#7f9bbd', .5)
tot = 0
for k, im in B.items(): fn = O + 'b-%s.webp' % k; im.save(fn, quality=66, method=6); tot += os.path.getsize(fn)
print(len(B), tot // 1024, 'KB'); sh = Image.new('RGB', (1600, 840))
for i, (k, im) in enumerate(B.items()): sh.paste(im.resize((400, 273)), (i % 4 * 400, i // 4 * 280))
sh.save('/tmp/b.png')
