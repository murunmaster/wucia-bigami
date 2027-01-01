# 그림 목록(node set.js 결과)을 투명 PNG로 찍고, 종이 결과 크림색 테두리를 입혀 webp로 저장한다
import sys, json, io, os, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
from playwright.sync_api import sync_playwright
src, out = sys.argv[1], sys.argv[2]
only = set(sys.argv[3].split(',')) if len(sys.argv) > 3 and sys.argv[3] else None
DARK = len(sys.argv) > 4 and sys.argv[4] == 'dark'   # 마도천하의 얼굴: 색을 바꾸고 연기와 까마귀를 얹어 m-이름.webp로 저장한다
items = json.load(open(src, encoding='utf8'))
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(5)
def noise(h, w, s):
    a = rng.random((int(h / s) + 3, int(w / s) + 3)); a = nd.zoom(a, s, order=3)[:h, :w]; return (a - a.mean()) / (a.std() + 1e-6)
RK = np.array([0, .16, .38, .62, .84, 1.]); RC = np.array([[18, 12, 24], [44, 32, 56], [82, 66, 96], [134, 116, 142], [186, 170, 184], [226, 214, 220]], np.float32)
def shade(rgb):
    """밝기를 보랏빛 잿빛 사다리에 얹고 본디 색을 조금 남긴다. 등불은 핏빛으로, 붉은 것은 더 붉게"""
    x = np.clip(rgb, 0, 255) / 255.; mx = x.max(-1); mn = x.min(-1); s = (mx - mn) / (mx + 1e-4); d = mx - mn + 1e-5
    r, g, b = x[..., 0], x[..., 1], x[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    l = (.3 * r + .59 * g + .11 * b) ** 1.16
    ramp = np.stack([np.interp(l, RK, RC[:, i]) for i in range(3)], -1)
    o = ramp * .74 + x * 255 * np.array([.24, .2, .27])
    near = lambda c, w: np.clip(1 - np.abs((h - c + 180) % 360 - 180) / w, 0, 1)
    lit = near(46, 26) * np.clip((s - .24) / .16, 0, 1) * np.clip((mx - .8) / .14, 0, 1)
    red = near(8, 24) * np.clip((s - .38) / .22, 0, 1)
    o = o * (1 - lit[..., None]) + np.stack([232 * mx, 74 * mx ** 2 + 26 * mn, 62 * mx ** 2], -1) * lit[..., None]
    k = red * .8; o = o * (1 - k[..., None]) + np.stack([188 * mx + 22, 46 * mx + 24 * mn, 58 * mx + 20 * mn], -1) * k[..., None]
    wat = near(192, 34) * np.clip((s - .16) / .2, 0, 1) * .6
    return o * (1 - wat[..., None]) + np.stack([40 + 70 * l, 34 + 62 * l, 78 + 92 * l], -1) * wat[..., None]
def veil(it):
    """뒤와 앞에 얹는 연기, 불티, 까마귀"""
    import random; R = random.Random(it['id']); x0, y0 = it.get('ax', 180), it.get('ay', 262)
    puff = lambda x, y, r, c, o: f'<path d="M{x-r:.0f} {y:.0f}q{-r*.1:.0f} {-r*.8:.0f} {r*.7:.0f} {-r*.8:.0f}q{r*.5:.0f} {-r*.7:.0f} {r*1.1:.0f} {-r*.05:.0f}q{r*.8:.0f} {r*.1:.0f} {r*.2:.0f} {r*.95:.0f}q{-r:.0f} {r*.5:.0f} {-r*2:.0f} {-r*.1:.0f}z" fill="{c}" stroke="#1c1324" stroke-width="2.6" stroke-linejoin="round" opacity="{o}"/>'
    def plume(x, y, n, sg):
        o = ''
        for i in range(n - 1, -1, -1): o += puff(x + sg * (i * 13 + R.uniform(-5, 5)), y - i * 30, 17 + i * 5.5, ['#43304f', '#503a5e', '#5d456d', '#6b517b'][i % 4], .96)
        return o
    curl = lambda x, y, s, m: f'<g transform="translate({x:.0f} {y:.0f}) scale({s*m:.2f} {s:.2f})"><path d="M-46 10C-58 8 -56 -8 -42 -8C-38 -24 -16 -24 -10 -12C2 -26 26 -20 26 -4C42 -6 50 8 38 14C14 20 -24 20 -46 10z" fill="#4b3759" stroke="#1c1324" stroke-width="2.8" stroke-linejoin="round"/><path d="M-30 4q8 -12 18 -2M2 4q8 -12 18 -3" fill="none" stroke="#8a6c9c" stroke-width="2.4" stroke-linecap="round"/></g>'
    crow = lambda x, y, s, m: f'<g transform="translate({x:.0f} {y:.0f}) scale({s*m:.2f} {s:.2f})"><path d="M0 0Q-14 -4 -26 -18Q-10 -16 2 -8Q12 -20 28 -22Q18 -8 8 0L20 12L6 6Q0 8 -8 6z" fill="#17101c" stroke="#17101c" stroke-width="2" stroke-linejoin="round"/><circle cx="-6" cy="2" r="2.6" fill="#e0483c"/></g>'
    sd = R.choice([-1, 1]); big = it['id'][:2] in ('lm', 's-')
    back = plume(x0 + sd * 92, y0 - 74, 4 if big else 3, sd) + (plume(x0 - sd * 98, y0 - 54, 2, -sd) if big else '')
    front = curl(x0 - sd * 96, y0 + 4, .92, 1) + curl(x0 + sd * 104, y0 + 8, .74, -1)
    front += ''.join(f'<circle cx="{x0+R.uniform(-120,120):.0f}" cy="{y0-R.uniform(60,220):.0f}" r="{R.uniform(2.6,4.6):.1f}" fill="#f0553f"/>' for _ in range(5 if big else 3))
    if R.random() < .6: front += crow(x0 - sd * R.uniform(84, 110), y0 - R.uniform(150, 184), .82, sd)
    return back, front
def finish(im, it):
    a = np.asarray(im.convert('RGBA')).astype(np.float32); rgb = a[..., :3]; al = a[..., 3] / 255.
    h, w = al.shape
    # 물감 얼룩, 천 결
    g = 1 + .035 * noise(h, w, 34) + .02 * noise(h, w, 9) + .022 * noise(h, w, 1.5)
    yy, xx = np.mgrid[0:h, 0:w]; weave = (np.sin(xx * 1.55) + np.sin(yy * 1.55)) * .012
    rgb = rgb * (g + weave)[..., None]
    grey = rgb.mean(-1, keepdims=True); rgb = grey + (rgb - grey) * .94; rgb = rgb * np.array([1.0, .985, .95])
    if DARK: rgb = shade(rgb)
    k = it.get('k', 1.0); r = (4.6 if DARK else 6.0) * k
    solid = (al > .35)
    dist = nd.distance_transform_edt(~solid)
    ring = np.clip(r + .5 - dist, 0, 1)
    ring = nd.gaussian_filter(ring, .8)
    fr = np.array([172, 146, 180] if DARK else [252, 244, 224], np.float32)
    # 테두리 바깥 가는 갈색 선
    r2 = np.clip(r + 1.9 - dist, 0, 1); r2 = nd.gaussian_filter(r2, .7)
    line = np.array([26, 16, 32] if DARK else [120, 98, 78], np.float32)
    base = line * (1 - ring[..., None]) + fr * ring[..., None]
    col = base * (1 - al[..., None]) + rgb * al[..., None] if True else rgb
    A = np.maximum(r2 * .9, ring)
    col = np.where((ring > .02)[..., None], col, line)
    # 땅에 떨어진 그림자
    sh = nd.shift(ring, (5 * k, 3 * k), order=1); sh = nd.gaussian_filter(sh, 4 * k) * .42
    if it.get('noedge'):
        A = al; col = rgb; sh = sh * 0
    o = A + sh * (1 - A)
    shc = np.array([24, 12, 30] if DARK else [58, 44, 40], np.float32)
    c = (col * A[..., None] + shc * (sh * (1 - A))[..., None]) / np.maximum(o, 1e-4)[..., None]
    res = np.dstack([np.clip(c, 0, 255), np.clip(o * 255, 0, 255)]).astype(np.uint8)
    return Image.fromarray(res, 'RGBA')
meta = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 420, 'height': 360}, device_scale_factor=1)
    for it in items:
        if only and it['id'] not in only: continue
        W, H = it.get('w', 360), it.get('h', 300); P = 44
        pg.set_viewport_size({'width': W + 2 * P, 'height': H + 2 * P})
        bk, ft = veil(it) if DARK and not it['id'].startswith('t-') else ('', '')
        pg.set_content(f'<html><body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" width="{W+2*P}" height="{H+2*P}" viewBox="{-P} {-P} {W+2*P} {H+2*P}">{it["defs"]}<g filter="url(#wob)">{bk}{it["svg"]}{ft}</g></svg></body></html>')
        im = Image.open(io.BytesIO(pg.screenshot(omit_background=True)))
        im = finish(im, it)
        # 남는 가장자리를 자르되 바닥 가운데(180,262)를 기억한다
        bb = im.getbbox(); im = im.crop(bb)
        s = it.get('s', 1.0)
        if s != 1: im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
        nm = ('m-' if DARK else '') + it['id']
        im.save(f"{out}/{nm}.webp", quality=it.get('q', 82), method=6)
        meta[nm] = [im.width, im.height, round((it.get('ax', 180) + P - bb[0]) * s), round((it.get('ay', 262) + P - bb[1]) * s)]
    b.close()
mp = out + '/_meta.json'
old = json.load(open(mp)) if os.path.exists(mp) else {}
old.update(meta); json.dump(old, open(mp, 'w'))
print(len(meta), '장', sum(os.path.getsize(f"{out}/{i}.webp") for i in meta) // 1024, 'KB')
