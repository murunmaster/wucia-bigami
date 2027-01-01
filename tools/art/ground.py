# 땅 바탕: 실제 음영기복(Natural Earth, 퍼블릭 도메인)에 색과 천 결을 입히고 강·장성·나무·산을 구워 넣는다
import json, sys, os, numpy as np, random
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS = None
A = os.path.dirname(os.path.abspath(__file__)) + '/'; G = json.load(open(A + 'geo.json')); W, H = G['w'], G['h']
C, K = 0.8191520442889918, 20.0
def ll(lon, lat): return ((lon - 60) * C * K, (58 - lat) * K)
def inv(x, y): return (60 + x / (C * K), 58 - y / K)
# 넓은 바탕 범위(지도 단위)
X0, Y0, X1, Y1 = -0.25 * W, -0.25 * H, 1.25 * W, 1.25 * H
Q = 2.0  # 작업 해상도 px/unit
GW, GH = int((X1 - X0) * Q), int((Y1 - Y0) * Q)
def load(n):
    im = Image.open(A + 'src/bm/%s.jpg' % n).convert('RGB'); s = im.width / 360
    a = inv(X0, Y0); b = inv(X1, Y1)
    return np.asarray(im.resize((GW, GH), Image.BICUBIC, box=((a[0] + 180) * s, (90 - a[1]) * s, (b[0] + 180) * s, (90 - b[1]) * s))).astype(np.float32)
hx = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
sm = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
R = load('shadedrelief'); V = load('bmng')
# 땅·바다: 배경 그림의 바다색 대신 geo.js의 해안선을 쓰되, 바깥은 음영도로 채운다
import re
def polys(d):
    out = []; cur = []
    for m in re.finditer(r'([MLZz])|(-?\d+\.?\d*)[ ,]+(-?\d+\.?\d*)', d):
        if m.group(1):
            if m.group(1) in 'Mm' and cur: out.append(cur); cur = []
            if m.group(1) in 'Zz' and cur: out.append(cur); cur = []
        else: cur.append((float(m.group(2)), float(m.group(3))))
    if cur: out.append(cur)
    return out
def mask(ds, q=Q, box=(X0, Y0, X1, Y1), ss=2):
    w, h = (GW, GH) if q == Q and box[0] == X0 else (int(round((box[2] - box[0]) * q)), int(round((box[3] - box[1]) * q)))
    im = Image.new('L', (w * ss, h * ss), 0); d = ImageDraw.Draw(im)
    for p in ds:
        if len(p) > 2: d.polygon([((x - box[0]) * q * ss, (y - box[1]) * q * ss) for x, y in p], fill=255)
    return np.asarray(im.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
LANDP = polys(G['land']) + [p for q in G['prov'] for p in polys(q['d'])]
LAKEP = [p for q in G['lakes'] for p in polys(q)]
LM = mask(LANDP)
L = R @ np.array([.3, .59, .11], np.float32)
blur = nd.gaussian_filter
lm = LM > .5
Ln = np.where(lm, L, np.nan); fill = nd.distance_transform_edt(~lm, return_distances=False, return_indices=True)
Lf = L[fill[0], fill[1]]; Vf = np.dstack([blur(V[..., i][fill[0], fill[1]], 2.2) for i in range(3)])
shade = Lf - blur(Lf, 9); shade2 = Lf - blur(Lf, 2.6)
shadeS = blur(Lf, 2.6) - blur(Lf, 13)
rough = np.sqrt(np.maximum(blur(shade ** 2, 5), 0)); RN = np.clip(rough / 16, 0, 1.4)
r, g, b = Vf[..., 0], Vf[..., 1], Vf[..., 2]
bright = (r + g + b) / 3; green = g - (r * .62 + b * .38)
lush = sm(-r + 128, 10, 78)        # 짙은 숲
sandy = sm(r - b, 38, 72) * sm(bright, 88, 132)
snowy = sm(bright, 165, 215) * sm(60 - np.abs(r - b), 18, 48)
yy, xx = np.mgrid[0:GH, 0:GW]; LON, LAT = inv(xx / Q + X0, yy / Q + Y0)
def box(a0, a1, b0, b1, f=2.0): return sm(LON, a0 - f, a0 + f) * (1 - sm(LON, a1 - f, a1 + f)) * sm(LAT, b0 - f, b0 + f) * (1 - sm(LAT, b1 - f, b1 + f))
tibet = box(77, 101, 28.5, 37, 2.2); loess = box(104, 113.5, 34.6, 39.5, 1.2); steppe = box(100, 121, 41.5, 50.5, 2.5); south = 1 - sm(LAT, 29, 34); north = sm(LAT, 47, 54); red = box(98, 104.5, 23, 27, 1)
def lay(c, col, a): return c * (1 - a[..., None]) + hx(col) * a[..., None]
c = np.ones((GH, GW, 3), np.float32) * hx('#c3b57c')
c = lay(c, '#a9ad68', lush * .9); c = lay(c, '#94a55f', lush * south * .75); c = lay(c, '#a3a877', lush * north * .7)
c = lay(c, '#cfc083', steppe * (1 - lush) * .7); c = lay(c, '#dfc692', sandy * .95); c = lay(c, '#d2ae74', loess * (1 - lush * .7) * .85)
c = lay(c, '#bdb296', tibet * (1 - lush) * .85); c = lay(c, '#c98d68', red * .5); c = lay(c, '#eceae0', np.clip(snowy + tibet * sm(RN, .5, 1.1) * .45, 0, 1) * .85)
rng = np.random.default_rng(11)
def noise(w, h, s, seed=0):
    rg = np.random.default_rng(100 + seed); a = rg.random((int(h / s) + 4, int(w / s) + 4)).astype(np.float32); a = nd.zoom(a, s, order=3)[:h, :w]; return (a - a.mean()) / a.std()
c *= (1 + .035 * noise(GW, GH, 90, 1) + .03 * noise(GW, GH, 26, 2))[..., None]
base = c.copy()
# 강
def river_lines():
    D = json.load(open(A + 'src/ne_10m_rivers_lake_centerlines.geojson')); out = []
    for f in D['features']:
        p = f['properties']; g0 = f['geometry']
        if not g0: continue
        sr = p.get('scalerank', 9); ls = [g0['coordinates']] if g0['type'] == 'LineString' else g0['coordinates']
        for l in ls:
            q = [ll(*t[:2]) for t in l]
            if max(t[0] for t in q) < X0 or min(t[0] for t in q) > X1 or max(t[1] for t in q) < Y0 or min(t[1] for t in q) > Y1: continue
            nm = p.get('name_en') or p.get('name') or ''
            big = nm in ('Yangtze', 'Yellow', 'Huang', 'Chang Jiang', 'Yangtze River', 'Yellow River') or 'Yangtze' in nm or 'Huang' in nm or 'Yellow' in nm
            if sr > 7: continue
            out.append((q, 1.9 if big else max(.55, 1.5 - .16 * sr), sr))
    canal = [ll(*t) for t in [(116.7, 39.9), (117.15, 39.1), (116.3, 37.4), (116.0, 36.5), (116.6, 35.4), (117.7, 34.6), (118.9, 33.6), (119.4, 32.4), (120.3, 31.6), (120.2, 30.3)]]
    out.append((canal, .8, 4)); return out
RIV = river_lines()
WALL = [ll(*t) for t in [(119.8, 39.97), (118.9, 40.25), (117.2, 40.68), (116.1, 40.3), (115.2, 40.75), (114.0, 40.6), (113.0, 40.25), (111.6, 39.6), (110.6, 39.0), (109.7, 38.35), (108.4, 37.75), (107.3, 37.75), (106.3, 38.25), (105.2, 37.6), (104.0, 37.5), (102.7, 38.1), (101.2, 38.75), (99.6, 39.4), (98.25, 39.8)]]
def smooth(p, n=8):
    out = []; P = [p[0]] + p + [p[-1]]
    for i in range(1, len(P) - 2):
        a, b, c0, d = map(np.array, P[i - 1:i + 3])
        for t in np.linspace(0, 1, n, endpoint=False): out.append(tuple(.5 * ((2 * b) + (-a + c0) * t + (2 * a - 5 * b + 4 * c0 - d) * t * t + (-a + 3 * b - 3 * c0 + d) * t ** 3)))
    return out + [p[-1]]
WALLS = smooth(WALL, 10)
WAT = lambda m: m  # 자리표
def paint(bx, q, lod):
    """bx 범위(지도 단위)를 q px/unit로 칠한다"""
    w, h = int(round((bx[2] - bx[0]) * q)), int(round((bx[3] - bx[1]) * q))
    # 큰 바탕에서 이 칸을 부드럽게 늘린다
    gy = (np.arange(h) + .5) / q + bx[1]; gx = (np.arange(w) + .5) / q + bx[0]
    co = np.meshgrid((gy - Y0) * Q - .5, (gx - X0) * Q - .5, indexing='ij')
    S = lambda a, o=3: nd.map_coordinates(a, co, order=o, mode='nearest')
    col = np.dstack([S(base[..., i], 1) for i in range(3)]); sh = S(shadeS if lod else shade); sh2 = S(shade2); ro = np.clip(S(RN, 1), 0, 1.3)
    sx, sy = int((bx[0] - X0) * q), int((bx[1] - Y0) * q)
    pn = lambda k, s: np.take(np.take(NOI[k], (np.arange(h) + sy) // 1 % NOI[k].shape[0], 0), (np.arange(w) + sx) % NOI[k].shape[1], 1)
    # 능선 잔결: 거친 곳에만
    if lod: d = pn(0, 0) * .5 + pn(1, 0) * .32 + pn(2, 0) * .2; sh = sh * 2.3 + sh2 * .16 + d * ro * 2.6
    else: sh = blur(sh, 1.6) * .95 + blur(sh2, .8) * .25
    t = np.tanh(sh / (34 if lod else 30))
    DK = .6 if lod else .74
    lit = np.clip(t, 0, 1)[..., None]; drk = np.clip(-t, 0, 1)[..., None]
    col = col * (1 - lit * .5) + (col * .45 + hx('#fff3d2') * .55) * lit * .5
    col = col * (1 - drk * DK) + (col * hx('#86756a') / 255) * drk * DK
    # 빗금: 그늘진 비탈
    yy, xx = np.mgrid[0:h, 0:w]; hs = 5.2 if lod else 4.2
    ph = ((xx + sx) * .62 + (yy + sy) * .78 + pn(3, 0) * 1.6) % hs; ht = np.clip(1.1 - np.abs(ph - hs / 2), 0, 1)
    k = sm(-t, .16, .55) * ht * (.3 if lod else .13); col = col * (1 - k[..., None]) + hx('#5a463c') * k[..., None]
    # 바다
    lmk = nd.grey_closing(mask(LANDP, q, bx), size=(9, 9) if lod else (3, 3)); lk = mask(LAKEP, q, bx)
    dist = nd.distance_transform_edt(lmk < .5) / q if (lmk < .5).any() else np.zeros((h, w)); far = np.clip(dist / 60, 0, 1)
    if lod: dist = np.minimum(dist, S(DSEA, 1) + .6) * (lmk < .5) if not (lmk < .5).all() else S(DSEA, 1); far = np.clip(dist / 60, 0, 1)
    seac = hx('#b4cbc4') * (1 - far[..., None]) + hx('#8eb0b3') * far[..., None]
    seac = seac * (1 + .02 * pn(4, 0) + .015 * pn(1, 0))[..., None]
    for rr0, a in ((3.2, .55), (7, .4), (12, .26), (18.5, .15)):
        ww = .34 if lod else .55; ring = np.clip(1 - np.abs(dist + pn(4, 0) * .5 - rr0) / ww, 0, 1) * a; seac = seac * (1 - ring[..., None]) + hx('#f4efd9') * ring[..., None]
    lakec = hx('#9cc0c4'); col = col * (1 - lk[..., None]) + lakec * lk[..., None]
    # 강: 크림 테두리와 물빛
    ss = 2; ov = Image.new('L', (w * ss, h * ss), 0); inn = Image.new('L', (w * ss, h * ss), 0); d1, d2 = ImageDraw.Draw(ov), ImageDraw.Draw(inn)
    for p, wd, sr in RIV:
        if lod == 0 and sr > 5 and wd < 1: continue
        pp = [((x - bx[0]) * q * ss, (y - bx[1]) * q * ss) for x, y in p]
        if max(t[0] for t in pp) < -50 or min(t[0] for t in pp) > w * ss + 50 or max(t[1] for t in pp) < -50 or min(t[1] for t in pp) > h * ss + 50: continue
        wd2 = wd * (1 if lod else 1.45); d1.line(pp, fill=255, width=max(2, int((wd2 + (.75 if lod else 1.5)) * q * ss)), joint='curve'); d2.line(pp, fill=255, width=max(1, int(wd2 * q * ss)), joint='curve')
    o1 = np.asarray(ov.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255; o2 = np.asarray(inn.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
    col = col * (1 - o1[..., None] * .92) + hx('#f3e9cd') * o1[..., None] * .92; col = col * (1 - o2[..., None]) + hx('#95b9bd') * o2[..., None]
    # 해안 테두리
    ld = nd.distance_transform_edt(lmk >= .5) / q if (lmk >= .5).any() else np.full((h, w), 99.)
    img = seac * (1 - lmk[..., None]) + col * lmk[..., None]
    e = np.clip(1 - np.abs(dist - .55) / (.55 if lod else 1.), 0, 1) * (lmk < .5); img = img * (1 - e[..., None]) + hx('#f8efd6') * e[..., None]
    e2 = np.clip(1 - np.abs(np.where(lmk >= .5, ld, -dist) - .25) / (.3 if lod else .55), 0, 1) * .8; img = img * (1 - e2[..., None]) + hx('#7a6250') * e2[..., None]
    lkd = np.clip(1 - np.abs(lk - .5) * 2, 0, 1) * .8; img = img * (1 - lkd[..., None]) + hx('#f3e9cd') * lkd[..., None]
    # 천 결, 얼룩
    wv = (np.sin((xx + sx) * 1.9) * .5 + np.sin((yy + sy) * 1.9) * .5) * .018
    img = img * (1 + wv + .022 * pn(2, 0) + .02 * pn(5, 0))[..., None]
    gr = img.mean(-1, keepdims=True); img = gr + (img - gr) * .86; img = img * .93 + hx('#f6ead0') * .085
    if not lod: img = fog(img, gx, gy)
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')
    wall(im, bx, q, lod); props(im, bx, q, lod); return im.convert('RGB')
def fog(img, gx, gy):
    fx = np.maximum(sm(-gx, 0, 210), sm(gx, W - 10, W + 220)); fy = np.maximum(sm(-gy, -10, 125), sm(gy, H + 60, H + 212))
    a = 1 - (1 - fx)[None, :] * (1 - fy)[:, None]; a = np.clip(a * 1.0, 0, 1)[..., None]
    return img * (1 - a) + hx('#e8dcc0') * a
def wall(im, bx, q, lod):
    s = 3; P = [((x - bx[0]) * q, (y - bx[1]) * q) for x, y in WALLS]
    if max(p[0] for p in P) < -40 or min(p[0] for p in P) > im.width + 40 or max(p[1] for p in P) < -40 or min(p[1] for p in P) > im.height + 40: return
    ly = Image.new('RGBA', (im.width * 2, im.height * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(ly); u = (2.0 if lod else 5.2) * q * 2 / 2
    P2 = [(x * 2, y * 2) for x, y in P]
    d.line(P2, fill=(252, 244, 224, 255), width=int(u * 1.5), joint='curve'); d.line(P2, fill=(90, 68, 54, 255), width=int(u * 1.08), joint='curve'); d.line(P2, fill=(190, 172, 142, 255), width=int(u * .74), joint='curve')
    # 총안과 망루
    acc = 0; step = u * .62; last = P2[0]; dist2 = 0; tw = u * (7 if lod else 6); n = 0
    for a, b0 in zip(P2, P2[1:]):
        L0 = np.hypot(b0[0] - a[0], b0[1] - a[1]); t = 0
        while acc + L0 - t >= step:
            t += step - acc; acc = 0; x = a[0] + (b0[0] - a[0]) * t / L0; y = a[1] + (b0[1] - a[1]) * t / L0; n += 1
            if n % 2: d.rectangle((x - u * .16, y - u * .72, x + u * .16, y - u * .3), fill=(190, 172, 142, 255), outline=(90, 68, 54, 255), width=max(1, int(u * .07)))
        acc += L0 - t
    acc = 0
    for a, b0 in zip(P2, P2[1:]):
        L0 = np.hypot(b0[0] - a[0], b0[1] - a[1]); t = 0
        while acc + L0 - t >= tw:
            t += tw - acc; acc = 0; x = a[0] + (b0[0] - a[0]) * t / L0; y = a[1] + (b0[1] - a[1]) * t / L0; k = u * .85; o = max(2, int(u * .12))
            d.rectangle((x - k - o, y - k * 1.9 - o, x + k + o, y + k * .7 + o), fill=(252, 244, 224, 255)); d.rectangle((x - k, y - k * 1.9, x + k, y + k * .7), fill=(172, 152, 122, 255), outline=(90, 68, 54, 255), width=o)
            d.polygon([(x - k * 1.4, y - k * 1.7), (x, y - k * 2.9), (x + k * 1.4, y - k * 1.7)], fill=(110, 96, 88, 255), outline=(70, 52, 44, 255)); d.rectangle((x - k * .3, y - k * 1.1, x + k * .3, y - k * .3), fill=(70, 52, 44, 255))
        acc += L0 - t
    im.alpha_composite(ly.resize(im.size, Image.LANCZOS))
SP = {}
META = json.load(open(A + 'out/_meta.json'))
def sprite(n, w):
    k = (n, w)
    if k not in SP:
        im = Image.open(A + 'out/t-%s.webp' % n).convert('RGBA'); s = w / 360.
        im2 = im.resize((max(2, round(im.width * s)), max(2, round(im.height * s))), Image.LANCZOS)
        if w < 100:
            a = np.asarray(im2).astype(np.float32); a[..., :3] = np.clip(a[..., :3] * 1.1 + 16, 0, 255); a[..., 3] *= (.74 if w > 52 else 1); im2 = Image.fromarray(a.astype(np.uint8), 'RGBA')
        SP[k] = (im2, META['t-' + n][2] * s, META['t-' + n][3] * s)
    return SP[k]
def feat(x, y):
    i, j = int((y - Y0) * Q), int((x - X0) * Q)
    if not (0 <= i < GH and 0 <= j < GW): return None
    return dict(land=LM[i, j] > .5, lush=float(lush[i, j]), sand=float(sandy[i, j]), ro=float(RN[i, j]), snow=float(snowy[i, j]))
def pick(rd, lst):
    t = sum(p for _, p in lst); r0 = rd.random() * t
    for n, p in lst:
        r0 -= p
        if r0 <= 0: return n
    return lst[-1][0]
def choose(rd, x, y, f):
    lo, la = inv(x, y); L0, S0, ro = f['lush'], f['sand'], f['ro']; I = lambda a, b0, c0, d: a <= lo <= b0 and c0 <= la <= d
    if la > 53: return pick(rd, [('snowpine', 5), ('pine1', 2), ('mts2', 1.2 * (ro > .6))]), .5
    if I(76, 100.5, 28.6, 36.6) and L0 < .75: return (pick(rd, [('mts1', 5), ('mts2', 5), ('mtr', 2)]), .5) if ro > .42 else (pick(rd, [('mtr', 3), ('grass', 3), ('rocks', 1.5), ('mts2', 1)]), .3)
    if I(68, 96, 38.8, 47) and ro > .55: return pick(rd, [('mts1', 5), ('mts2', 4), ('snowpine', 1.4), ('mtr', 1.5)]), .58
    if I(76, 104, 35.5, 39.9) and ro > .55: return pick(rd, [('mts1', 4), ('mts2', 4), ('mtr', 3)]), .7
    if S0 > .62 and ro < .55 and la > 35.6: return pick(rd, [('dune1', 5), ('dune2', 5), ('caravan', .5), ('rocks', .7), ('poplar1', .7), ('dead', .8)]), .42
    if I(66, 98, 35, 49): return pick(rd, [('poplar1', 3), ('mtr', 4 * (ro > .4)), ('rocks', 1.5), ('grass', 2), ('dune2', 1)]), .32
    if I(98, 121.5, 40.9, 51.5) and L0 < .72: return pick(rd, [('grass', 5), ('ger1', 1), ('horses', 1), ('mtr', 3 * (ro > .55)), ('tree3', .6), ('rocks', .8)]), .3
    if I(103.6, 113.6, 34.4, 40.2): return pick(rd, [('loess1', 5), ('poplar1', 1.6), ('mtr', 2 * (ro > .5)), ('tree2', 1.8), ('hamlet', .7), ('blossom2', .5)]), .42
    if lo > 119 and la > 40.6: return pick(rd, [('pine1', 5), ('snowpine', 3 * (la > 45.5)), ('pine2', 3), ('autumn', 1.5), ('mtg2', 2.4 * (ro > .45)), ('tree1', 1)]), .55
    if I(124.5, 130, 33, 41): return pick(rd, [('pine2', 4), ('mtg2', 3 * (ro > .4)), ('hamlet', .8), ('blossom2', .8), ('tree2', 2)]), .5
    if lo > 129: return pick(rd, [('pine1', 3), ('blossom1', 2.4), ('mtg2', 3 * (ro > .4)), ('tree2', 2), ('hamlet', .6)]), .5
    if I(103.2, 111.8, 22.3, 27.6): return pick(rd, [('karst1', 5), ('karst2', 4), ('tree2', 2), ('bamboo1', 1.6), ('paddy', 1.6), ('mtg2', 1.5)]), .56
    if I(115.6, 119.4, 25.2, 28.6) and ro > .4: return pick(rd, [('danxia', 3), ('mtg1', 3), ('mtg2', 3), ('bamboo1', 2), ('tree1', 2)]), .58
    if la < 24.6 and lo > 107: return pick(rd, [('palm1', 4), ('tree1', 3), ('tree3', 2), ('mtg2', 2 * (ro > .4)), ('paddy', 1)]), .5
    if la < 27 and lo < 103.2: return pick(rd, [('palm1', 2.6 if la < 24 else .6), ('tree1', 4), ('tree3', 2), ('mtg1', 4 * (ro > .45)), ('paddy', 1)]), .5
    if I(101, 123, 24, 34.2):
        if ro > .5: return pick(rd, [('mtg1', 5), ('mtg2', 4), ('pine2', 1.6), ('bamboo1', 1.8), ('tree1', 2.6)]), .62
        return pick(rd, [('tree1', 3), ('tree2', 3), ('bamboo1', 1.8), ('paddy', 2), ('willow1', 1.8), ('blossom1', 1.8), ('blossom2', 1.2), ('hamlet', 1), ('cranes', .3)]), .6
    if I(110, 123, 33, 41.5): return (pick(rd, [('mtg1', 3), ('mtr', 3), ('mtg2', 2), ('pine2', 2), ('autumn', 1)]), .56) if ro > .5 else (pick(rd, [('tree2', 3), ('tree1', 2.4), ('autumn', 1.6), ('hamlet', 1.4), ('willow1', 1), ('poplar1', 1), ('blossom2', 1), ('grass', 1)]), .52)
    if L0 > .4: return pick(rd, [('tree1', 3), ('tree3', 2), ('mtg2', 2 * (ro > .5)), ('palm1', 1.2 * (la < 28))]), .42
    return pick(rd, [('mtr', 3 * (ro > .5)), ('grass', 2), ('rocks', 1), ('tree3', 1)]), .26
def scatter(step, w0, seed, keep, box0):
    rd = random.Random(seed); out = []; y = box0[1]
    nz = noise(GW, GH, 70, 9); row = 0
    while y < box0[3]:
        x = box0[0] + (step / 2 if row % 2 else 0); row += 1
        while x < box0[2]:
            px, py = x + rd.uniform(-.42, .42) * step, y + rd.uniform(-.42, .42) * step; x += step; f = feat(px, py); u = rd.random(); rr1 = random.Random(rd.random())
            if not f or not f['land']: continue
            i, j = int((py - Y0) * Q), int((px - X0) * Q)
            if DLAND[i, j] < w0 * .24 or DRIV[i, j] < w0 * (.16 if w0 < 20 else .08): continue
            n, p = choose(rr1, px, py, f); p *= 1 + .55 * float(np.clip(nz[i, j], -1.4, 1.4))
            if u > p: continue
            if any((px - a) ** 2 + ((py - b) * 1.15) ** 2 < k * k for a, b, k in keep): continue
            sz = {'mts1': 1.25, 'mtg1': 1.18, 'mts2': 1.2, 'mtr': 1.1, 'mtg2': 1.12, 'karst1': 1.05, 'dune1': 1.15, 'dune2': 1.1, 'grass': .8, 'rocks': .72, 'horses': .8, 'caravan': .95, 'hamlet': .86, 'cranes': .6, 'paddy': 1, 'dead': .8, 'tree3': .9, 'blossom2': .9, 'willow1': .95}.get(n, 1)
            out.append((px, py, n, w0 * sz * rr1.uniform(.86, 1.14)))
        y += step * .82
    return out
def props(im, bx, q, lod):
    for x, y, n, w in sorted(PR[lod], key=lambda t: t[1]):
        px, py = (x - bx[0]) * q, (y - bx[1]) * q; ww = int(round(w * q / 2) * 2)
        if px < -ww or px > im.width + ww or py < -10 or py > im.height + ww * 1.2: continue
        s, ax, ay = sprite(n, ww); ox, oy = int(px - ax), int(py - ay); cx, cy = max(0, -ox), max(0, -oy)
        if cx >= s.width or cy >= s.height or ox >= im.width or oy >= im.height: continue
        im.alpha_composite(s.crop((cx, cy, s.width, s.height)), (ox + cx, oy + cy))
DSEA = nd.distance_transform_edt(~lm) / Q; DLAND = nd.distance_transform_edt(lm) / Q
rm = Image.new('L', (GW, GH), 0); dd = ImageDraw.Draw(rm)
for p, wd, sr in RIV: dd.line([((x - X0) * Q, (y - Y0) * Q) for x, y in p], fill=255, width=max(1, int(wd * Q)))
dd.line([((x - X0) * Q, (y - Y0) * Q) for x, y in WALLS], fill=255, width=4)
lkm = mask(LAKEP) > .3; DRIV = nd.distance_transform_edt((np.asarray(rm) < 128) & ~lkm) / Q
NOI = [noise(1700, 1500, s, 20 + i) for i, s in enumerate((13, 6, 2.6, 30, 60, 1.4))]
SEA0 = [(1090, 560, 'junk', 34), (1052, 640, 'junk2', 30), (1010, 760, 'junk', 34), (1120, 470, 'fishers', 26), (1180, 690, 'serpent', 60), (1035, 420, 'fishers', 22), (760, 830, 'junk2', 32), (1290, 560, 'junk', 32), (560, 860, 'junk', 32), (1250, 380, 'cranes', 20), (786, 118, 'whale', 34)]
SEA1 = [(1046, 565, 'junk', 11), (1058, 540, 'fishers', 9), (1038, 595, 'junk2', 11), (1010, 640, 'junk', 11), (985, 690, 'fishers', 9), (955, 706, 'junk2', 11), (925, 742, 'junk', 11), (860, 765, 'fishers', 9), (815, 772, 'junk', 10), (1012, 380, 'fishers', 9), (1000, 372, 'junk', 9), (1040, 402, 'junk2', 10), (1052, 455, 'fishers', 9), (1042, 490, 'junk', 11), (1070, 430, 'junk', 10), (1072, 610, 'serpent', 20), (1130, 470, 'junk', 11), (1160, 420, 'junk2', 11), (1210, 470, 'fishers', 9), (992, 350, 'junk2', 8), (1030, 360, 'fishers', 7), (782, 104, 'whale', 13), (900, 800, 'serpent', 22), (990, 730, 'junk', 12)]
keep0 = [(x, y, 12) for _, x, y in G['places']] + [(q[1], q[2], 12) for q in G['sects'] if not q[3]]
keep1 = [(n[2], n[3], 6.5) for n in G['nodes']] + [(x, y, 7) for _, x, y in G['places']]
PR = [scatter(31, 40, 3, keep0, (40, 0, W - 20, H - 10)) + SEA0, scatter(9.6, 10.8, 5, keep1, (-10, -10, W + 10, H + 10)) + SEA1]
if __name__ == '__main__':
    print('장식', len(PR[0]), len(PR[1])); O = A + 'out/'
    what = sys.argv[1]
    if what == 'lod0':
        im = paint((X0, Y0, X1, Y1), 1.5, 0); im.save(O + 'g0.webp', quality=76, method=6); im.save('/tmp/g0.png'); print(im.size, os.path.getsize(O + 'g0.webp') // 1024, 'KB')
    elif what == 'test':
        b0 = tuple(map(float, sys.argv[2].split(','))); im = paint(b0, 6, 1); im.save('/tmp/gt.png'); im.save('/tmp/gt.webp', quality=72, method=6); print(im.size, os.path.getsize('/tmp/gt.webp') // 1024, 'KB')
    else:
        NX, NY = 8, 5; tw, th = W / NX, H / NY; tot = 0
        for j in range(NY):
            for i in range(NX):
                im = paint((i * tw, j * th, (i + 1) * tw, (j + 1) * th), 6, 1); fn = O + 'g1-%d-%d.webp' % (i, j); im.save(fn, quality=70, method=6); tot += os.path.getsize(fn)
        print('타일', NX * NY, tot // 1024, 'KB')
