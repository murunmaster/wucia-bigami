/* 종이 오림 그림 도구. 상자 360×300, 땅바닥은 y=262쯤 */
let seed = 1;
function srand(s) { seed = 0; for (const c of String(s)) seed = (seed * 31 + c.charCodeAt(0)) >>> 0; seed = seed || 7; }
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
const rr = (a, b) => a + (b - a) * rnd();
const f = n => (+n).toFixed(1);
const INK = "#46352c";
const C = {
  ink: INK, cream: "#efe4c8", wall: "#eadcba", wall2: "#d9c7a0", wood: "#8f5e40", wood2: "#6d4632", stone: "#bdb3a2", stone2: "#958b7d", dstone: "#6e6a66",
  slate: "#5f767c", gold: "#cf9f4c", goldd: "#a97c35", red: "#a94f3e", redd: "#7d3730", jade: "#6f9682", jaded: "#4d7364", indigo: "#5d6b92", char: "#4d4a50", plum: "#7c5a72",
  leaf: "#7f9a52", leafd: "#577442", leafl: "#a3b768", pine: "#5b7a58", pined: "#3f5b47", teal: "#5b8a84",
  pink: "#e9a7b4", pinkd: "#cf7f94", pinkl: "#f7d3d6", blossom: "#f2bcc3", lilac: "#b9a3cc",
  sand: "#dcbf88", sandd: "#bd9a62", loess: "#cfa869", earth: "#a5845b", grass: "#a2ad66", snow: "#f1f4f1", snowd: "#bccbd1", ice: "#bfe0e4", iced: "#83b2bf",
  water: "#8dbac0", waterd: "#5f949f", waterl: "#cfe6e2", fire: "#e98a3d", firel: "#f8cf6a", fired: "#b8452f", glow: "#ffdf8a", black: "#36302f", white: "#fbf7ea", bone: "#e8dcc0"
};
function mix(a, b, t) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); }
const dk = (c, t) => mix(c, "#2c2230", t == null ? .28 : t), lt = (c, t) => mix(c, "#fff6de", t == null ? .35 : t);

/* 면 하나: 바탕, 오른쪽 그늘, 빗금, 먹선 */
function S(d, fill, o) {
  o = o || {}; const w = o.w == null ? 3 : o.w, st = o.st || INK;
  const bb = o.flat ? "" : `<path d="${d}" fill="url(#${o.v ? "shV" : "shR"})" opacity="${o.sh == null ? 1 : o.sh}"/>` + (o.nh ? "" : `<path d="${d}" fill="url(#hatch)" mask="url(#${o.v ? "mV" : "mR"})"/>`);
  return `<g${o.op ? ` opacity="${o.op}"` : ""}><path d="${d}" fill="${fill}"/>${bb}${w ? `<path d="${d}" fill="none" stroke="${st}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>` : ""}</g>`;
}
function L(d, o) { o = o || {}; return `<path d="${d}" fill="none" stroke="${o.c || INK}" stroke-width="${o.w || 2}" stroke-linecap="round" stroke-linejoin="round"${o.op ? ` opacity="${o.op}"` : ""}${o.da ? ` stroke-dasharray="${o.da}"` : ""}/>`; }
const G = (x, y, s, inner, r) => `<g transform="translate(${f(x)} ${f(y)}) scale(${s})${r ? ` rotate(${r})` : ""}">${inner}</g>`;
const FX = (x, inner) => `<g transform="translate(${2 * x} 0) scale(-1 1)">${inner}</g>`;
const rect = (x, y, w, h) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z`;
const ell = (x, y, a, b) => `M${f(x - a)} ${f(y)}a${f(a)} ${f(b)} 0 1 0 ${f(2 * a)} 0a${f(a)} ${f(b)} 0 1 0 ${f(-2 * a)} 0z`;
const E = (x, y, a, b, c, o) => S(ell(x, y, a, b), c, o);
const glow = (x, y, r, c, op) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${c || "gl"})" opacity="${op || 1}"/>`;

/* 뭉게뭉게한 덩어리(나뭇잎, 구름) */
function puff(x, y, a, b, n, k) {
  n = n || 9; k = k || .32; let d = ""; const P = [];
  for (let i = 0; i < n; i++) { const t = (i + rr(-.18, .18)) / n * Math.PI * 2; P.push([x + Math.cos(t) * a * rr(.86, 1), y + Math.sin(t) * b * rr(.86, 1)]); }
  P.forEach((p, i) => { const q = P[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = mx - x, dy = my - y; if (!i) d = `M${f(p[0])} ${f(p[1])}`; d += `Q${f(mx + dx * k * 1.6)} ${f(my + dy * k * 1.6)} ${f(q[0])} ${f(q[1])}`; });
  return d + "z";
}
function leafy(x, y, a, b, c, o) {
  o = o || {}; let s = S(puff(x, y, a, b, o.n || 10), c, { w: o.w == null ? 2.6 : o.w });
  s += `<path d="${puff(x - a * .2, y - b * .28, a * .55, b * .45, 7)}" fill="${lt(c, .4)}" opacity=".7"/>`;
  for (let i = 0; i < (o.t || 5); i++) { const px = x + rr(-.6, .6) * a, py = y + rr(-.45, .65) * b, r = rr(3, 5); s += L(`M${f(px - r)} ${f(py)}q${f(r)} ${f(-r)} ${f(2 * r)} 0`, { w: 1.6, c: dk(c, .45) }); }
  return s;
}

/* 나무 */
const trunk = (x, y, h, w, c) => S(`M${x - w} ${y}C${x - w * .5} ${y - h * .4} ${x - w * .6} ${y - h * .7} ${x - w * .4} ${y - h}h${w * .8}C${x + w * .5} ${y - h * .6} ${x + w * .6} ${y - h * .3} ${x + w * 1.1} ${y}z`, c || C.wood2, { w: 2.2, nh: 1 });
function tree(x, y, s, c) { c = c || C.leaf; return G(x, y, s, trunk(0, 0, 40, 6) + leafy(-15, -48, 21, 17, dk(c, .1)) + leafy(17, -50, 21, 17, dk(c, .06)) + leafy(0, -66, 25, 21, c)); }
function blossom(x, y, s, c) { c = c || C.blossom; let r = trunk(0, 0, 42, 6, C.wood2) + L("M0 -30Q-14 -40 -22 -50M0 -34Q12 -44 20 -54", { w: 4, c: C.wood2 }) + leafy(-20, -54, 23, 17, dk(c, .06), { t: 3 }) + leafy(20, -56, 23, 17, c, { t: 3 }) + leafy(0, -72, 27, 20, lt(c, .15), { t: 4 }); for (let i = 0; i < 4; i++) r += `<circle cx="${f(rr(-30, 30))}" cy="${f(rr(-26, -4))}" r="2.2" fill="${c}"/>`; return G(x, y, s, r); }
function pine(x, y, s, o) {
  o = o || {}; const c = o.c || C.pine; let r = trunk(0, 0, 26, 5);
  [[0, -18, 27, 26], [0, -38, 22, 24], [0, -57, 15, 24]].forEach((p, i) => {
    const w = p[2], y0 = p[1], h = p[3];
    r += S(`M0 ${y0 - h}Q${w * .5} ${y0 - h * .35} ${w} ${y0}q${-w * .2} 5 ${-w * .5} 1q${-w * .2} 5 ${-w * .5} 1q${-w * .3} 4 ${-w * .5} -1q${-w * .3} 3 ${-w * .5} -1Q${-w * .5} ${y0 - h * .35} 0 ${y0 - h}z`, c, { w: 2.4 });
    if (o.snow) r += `<path d="M0 ${y0 - h}Q${w * .4} ${y0 - h * .4} ${w * .62} ${y0 - h * .22}Q${w * .3} ${y0 - h * .36} ${w * .1} ${y0 - h * .22}Q${-w * .3} ${y0 - h * .34} ${-w * .6} ${y0 - h * .2}Q${-w * .4} ${y0 - h * .4} 0 ${y0 - h}z" fill="${C.snow}" stroke="${INK}" stroke-width="1.4"/>`;
  }); return G(x, y, s, r);
}
/* 바위에 붙은 소나무(누운 가지) */
function cpine(x, y, s) { return G(x, y, s, L("M0 0Q-4 -18 6 -30Q16 -40 12 -54", { w: 7, c: C.wood2 }) + L("M5 -28Q22 -30 34 -28M10 -46Q-6 -50 -18 -46", { w: 4, c: C.wood2 }) + leafy(32, -33, 22, 8, C.pine, { n: 8, t: 2 }) + leafy(-16, -51, 20, 8, dk(C.pine, .08), { n: 8, t: 2 }) + leafy(12, -64, 24, 10, C.pine, { n: 9, t: 3 })); }
function palm(x, y, s) { let r = S("M-5 0Q-8 -36 4 -62l6 1Q0 -34 6 0z", C.earth, { w: 2.2 }) + L("M-6 -14l10 -1M-6 -28l9 -2M-3 -42l8 -3", { w: 1.6 }); [[-34, -52], [-26, -76], [6, -90], [36, -78], [42, -52]].forEach(p => { r += S(`M6 -62Q${p[0] * .5} ${p[1] - 12} ${p[0]} ${p[1]}Q${p[0] * .4 + 4} ${p[1] + 12} 6 -62z`, C.leafd, { w: 2.2 }); }); return G(x, y, s, r); }
function bamboo(x, y, s) { let r = ""; [[-16, 74, -6], [0, 92, 3], [15, 70, 8]].forEach(p => { r += L(`M${p[0]} 0Q${p[0]} ${-p[1] * .5} ${p[0] + p[2]} ${-p[1]}`, { w: 6, c: INK }) + L(`M${p[0]} 0Q${p[0]} ${-p[1] * .5} ${p[0] + p[2]} ${-p[1]}`, { w: 3.2, c: C.leafl }); for (let i = 0; i < 5; i++) { const yy = -p[1] * (.4 + i * .14), xx = p[0] + p[2] * (.4 + i * .14), q = i % 2 ? 1 : -1; r += S(`M${f(xx)} ${f(yy)}q${q * 9} -8 ${q * 20} -1q${-q * 9} 7 ${-q * 20} 1z`, C.leaf, { w: 1.6, nh: 1 }); } }); return G(x, y, s, r); }
function willow(x, y, s) { let r = trunk(0, 0, 50, 7); r += leafy(0, -62, 34, 20, C.leafl, { t: 2 }); for (let i = -4; i <= 4; i++) r += L(`M${i * 8} -58Q${i * 10} -40 ${i * 10 + 2} ${-14 - Math.abs(i) * 3}`, { w: 4.4, c: INK }) + L(`M${i * 8} -58Q${i * 10} -40 ${i * 10 + 2} ${-14 - Math.abs(i) * 3}`, { w: 2.6, c: i % 2 ? C.leafl : C.leaf }); return G(x, y, s, r); }
function poplar(x, y, s, c) { return G(x, y, s, trunk(0, 0, 22, 4) + leafy(0, -48, 13, 36, c || C.gold, { n: 12, t: 4 })); }
function deadtree(x, y, s) { return G(x, y, s, L("M0 0Q-3 -24 2 -40M1 -28Q-14 -40 -20 -56M2 -40Q12 -52 12 -68M-10 -44l-12 -2M8 -52l12 -6", { w: 7, c: INK }) + L("M0 0Q-3 -24 2 -40M1 -28Q-14 -40 -20 -56M2 -40Q12 -52 12 -68M-10 -44l-12 -2M8 -52l12 -6", { w: 3.4, c: "#94806a" })); }
const tuft = (x, y, s, c) => G(x, y, s, L("M-7 0Q-8 -7 -11 -11M-2 0Q-2 -9 -3 -15M3 0Q4 -8 8 -13M8 0Q10 -5 14 -8", { w: 2.4, c: c || C.leafd }));

/* 산과 바위 */
function peak(x, y, w, h, c, o) {
  o = o || {}; c = c || C.pine; const l = o.l == null ? .5 : o.l, tx = x - w / 2 + w * l, j = o.j == null ? 1 : o.j;
  const A = [[x - w / 2, y], [x - w * .34 + (l - .5) * w * .3, y - h * .42 + rr(-6, 6) * j], [x - w * .2 + (l - .5) * w * .5, y - h * .55 + rr(-5, 5) * j], [tx - w * .06, y - h * .93], [tx, y - h], [tx + w * .07, y - h * .9], [x + w * .2 + (l - .5) * w * .4, y - h * .58 + rr(-5, 5) * j], [x + w * .33 + (l - .5) * w * .2, y - h * .36 + rr(-6, 6) * j], [x + w / 2, y]];
  const d = "M" + A.map(p => f(p[0]) + " " + f(p[1])).join("L") + "z"; let s = S(d, c, { w: o.w || 3 });
  s += `<path d="M${f(tx)} ${f(y - h)}L${f(tx + w * .07)} ${f(y - h * .9)}L${f(A[6][0])} ${f(A[6][1])}L${f(A[7][0])} ${f(A[7][1])}L${f(x + w / 2)} ${f(y)}H${f(x + w * .1)}L${f(tx + w * .02)} ${f(y - h * .5)}z" fill="${dk(c, .35)}" opacity=".45"/>`;
  s += L(`M${f(tx)} ${f(y - h * .96)}Q${f(tx - w * .04)} ${f(y - h * .7)} ${f(tx + w * .03)} ${f(y - h * .5)}T${f(x + w * .06)} ${f(y - h * .12)}`, { w: 2, op: .8 }) + L(`M${f(tx - w * .1)} ${f(y - h * .66)}Q${f(x - w * .2)} ${f(y - h * .4)} ${f(x - w * .2)} ${f(y - h * .14)}`, { w: 1.8, op: .6 });
  if (o.snow) { const k = o.snow === true ? .36 : o.snow; s += `<path d="M${f(tx)} ${f(y - h)}L${f(tx + w * .07)} ${f(y - h * .9)}L${f(tx + w * (.07 + k * .3))} ${f(y - h * (1 - k * .9))}l${f(-w * .05)} ${f(h * .05)}l${f(-w * .04)} ${f(-h * .08)}l${f(-w * .05)} ${f(h * .13)}l${f(-w * .05)} ${f(-h * .11)}l${f(-w * .05)} ${f(h * .07)}L${f(tx - w * (.06 + k * .22))} ${f(y - h * (1 - k * .8))}L${f(tx - w * .06)} ${f(y - h * .93)}z" fill="${C.snow}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`; }
  return s;
}
/* 봉긋한 기둥 바위(카르스트, 단하) */
function karst(x, y, w, h, c, o) { o = o || {}; c = c || C.leafd; let s = S(`M${x - w / 2} ${y}C${x - w * .52} ${y - h * .5} ${x - w * .4} ${y - h * .98} ${x} ${y - h}C${x + w * .4} ${y - h * .96} ${x + w * .52} ${y - h * .45} ${x + w / 2} ${y}z`, c, { w: o.w || 3 }); s += L(`M${x - w * .18} ${y - h * .8}Q${x - w * .26} ${y - h * .5} ${x - w * .2} ${y - h * .2}M${x + w * .08} ${y - h * .86}Q${x + w * .02} ${y - h * .5} ${x + w * .1} ${y - h * .12}M${x + w * .28} ${y - h * .6}Q${x + w * .3} ${y - h * .4} ${x + w * .27} ${y - h * .2}`, { w: 1.9, op: .75 }); if (!o.bare) s += leafy(x, y - h, w * .34, h * .1 + 5, lt(c, .12), { n: 8, t: 2, w: 2.2 }) + tuft(x - w * .22, y - h * .45, .8, dk(c, .3)); return s; }
function cliff(x, y, w, h, c) { return S(`M${x - w / 2} ${y}L${x - w * .47} ${y - h * .7}Q${x - w * .44} ${y - h * .95} ${x - w * .3} ${y - h}L${x + w * .32} ${y - h * 1.02}Q${x + w * .46} ${y - h * .94} ${x + w * .47} ${y - h * .66}L${x + w / 2} ${y}z`, c || C.loess) + L(`M${x - w * .36} ${y - h * .86}L${x - w * .38} ${y - h * .2}M${x + w * .38} ${y - h * .84}L${x + w * .4} ${y - h * .16}M${x + w * .1} ${y - h * .98}v${h * .1}`, { w: 2, op: .6 }); }
/* 받침 땅 */
function base(c, o) {
  o = o || {}; const x = o.x || 180, y = o.y || 262, w = o.w || 330, h = o.h || 34; c = c || C.grass;
  let s = S(`M${x - w / 2} ${y}C${x - w * .46} ${y - h * .8} ${x - w * .2} ${y - h} ${x} ${y - h}S${x + w * .46} ${y - h * .8} ${x + w / 2} ${y}C${x + w * .44} ${y + h * .55} ${x + w * .2} ${y + h * .7} ${x} ${y + h * .7}S${x - w * .44} ${y + h * .55} ${x - w / 2} ${y}z`, c, { w: 3 });
  if (!o.bare) { s += L(`M${x - w * .3} ${y + 4}q16 5 34 2M${x + w * .14} ${y + 8}q20 4 38 -2`, { w: 1.8, op: .55 }); if (!o.nt) s += tuft(x - w * .4, y + 6, .9, dk(c, .4)) + tuft(x + w * .4, y + 4, .9, dk(c, .4)); }
  return s;
}
function sea(o) { o = o || {}; const c = o.c || C.water, y = o.y || 258, w = o.w || 330, x = o.x || 180; let s = S(ell(x, y, w / 2, o.h || 30), c, { v: 1, nh: 1 }); for (let i = 0; i < 7; i++) { const px = x + rr(-.38, .38) * w, py = y + rr(-14, 18); s += L(`M${f(px - 13)} ${f(py)}q6.5 -6 13 0t13 0`, { w: 2, c: lt(c, .7) }); } return s; }
function swirl(x, y, s, c, op) { c = c || C.white; return G(x, y, s, `<g${op ? ` opacity="${op}"` : ""}>` + S("M-44 12C-56 12 -58 -2 -46 -4C-46 -16 -30 -20 -22 -12C-16 -26 8 -26 12 -12C22 -20 38 -12 34 -2C46 -4 50 12 38 12z", c, { w: 2.4, nh: 1 }) + L("M-30 2c-6 -8 4 -12 8 -6M2 0c-6 -9 6 -14 10 -6M24 4c-2 -6 6 -7 7 -2", { w: 1.8 }) + "</g>"); }
const mist = (x, y, w, op) => `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${w * .07}" fill="url(#mist)" opacity="${op || .9}"/>`;

/* 집 */
function roof(x, y, w, h, c, o) {
  o = o || {}; c = c || C.slate; const e = w / 2, rw = (o.r == null ? .5 : o.r) * w / 2, up = o.up == null ? h * .28 : o.up;
  const d = `M${f(x - e)} ${f(y - up)}Q${f(x - e * .72)} ${f(y - h * .16)} ${f(x - rw)} ${f(y - h)}H${f(x + rw)}Q${f(x + e * .72)} ${f(y - h * .16)} ${f(x + e)} ${f(y - up)}Q${f(x + e * .8)} ${f(y + 1)} ${f(x + e * .55)} ${f(y + 2)}Q${f(x)} ${f(y + 6)} ${f(x - e * .55)} ${f(y + 2)}Q${f(x - e * .8)} ${f(y + 1)} ${f(x - e)} ${f(y - up)}z`;
  let s = S(d, c, { w: 3, v: 1 }); const n = Math.max(3, Math.round(w / 17));
  for (let i = 1; i < n; i++) { const t = i / n * 2 - 1; s += L(`M${f(x + rw * t)} ${f(y - h * .96)}Q${f(x + (rw + (e * .8 - rw) * .5) * t)} ${f(y - h * .4)} ${f(x + e * .86 * t)} ${f(y + 1)}`, { w: 1.7, op: .7 }); }
  s += S(rect(x - rw - 3, y - h - 4, 2 * rw + 6, 7), o.rc || dk(c, .25), { w: 2.4, nh: 1 });
  if (o.orn !== 0) s += S(`M${f(x - rw - 5)} ${f(y - h + 2)}q-4 -6 1 -9q1 4 6 5zM${f(x + rw + 5)} ${f(y - h + 2)}q4 -6 -1 -9q-1 4 -6 5z`, o.oc || dk(c, .1), { w: 2, nh: 1 });
  if (o.snow) s += `<path d="M${f(x - rw - 4)} ${f(y - h - 5)}H${f(x + rw + 4)}Q${f(x + e * .6)} ${f(y - h * .5)} ${f(x + e * .7)} ${f(y - h * .4)}q-8 2 -14 -4q-6 9 -14 1q-8 8 -16 0q-7 8 -14 0q-8 7 -15 -1q-6 8 -13 2Q${f(x - e * .5)} ${f(y - h * .6)} ${f(x - rw - 4)} ${f(y - h - 5)}z" fill="${C.snow}" stroke="${INK}" stroke-width="2"/>`;
  return s;
}
function body(x, y, w, h, o) {
  o = o || {}; let s = S(rect(x - w / 2, y - h, w, h), o.c || C.wall, { w: 3 }); const pc = o.p || C.red, n = o.n || Math.max(2, Math.round(w / 24));
  if (o.lit !== 0) { const ww = w / n; for (let i = 0; i < n; i++) { const cx = x - w / 2 + ww * (i + .5); if (o.door !== 0 && Math.abs(cx - x) < ww * .55) continue; s += S(rect(cx - ww * .28, y - h * .74, ww * .56, h * .42), o.lc || C.glow, { w: 2, flat: 1 }) + L(`M${f(cx)} ${f(y - h * .74)}v${f(h * .42)}M${f(cx - ww * .28)} ${f(y - h * .53)}h${f(ww * .56)}`, { w: 1.5 }); } }
  if (o.door !== 0) { const dw = Math.min(w * .3, h * .7); s += S(o.arch ? `M${f(x - dw / 2)} ${f(y)}v${f(-h * .4)}a${f(dw / 2)} ${f(dw / 2)} 0 0 1 ${f(dw)} 0v${f(h * .4)}z` : rect(x - dw / 2, y - h * .72, dw, h * .72), o.dc || C.redd, { w: 2.4 }) + (o.arch ? "" : L(`M${f(x)} ${f(y - h * .72)}V${f(y)}`, { w: 1.8 })); }
  if (o.pil !== 0) for (let i = 0; i <= n; i++) { const cx = x - w / 2 + w * i / n; s += S(rect(cx - 3, y - h, 6, h), pc, { w: 1.8, nh: 1 }); }
  return s;
}
function hall(x, y, w, h, c, o) { o = o || {}; return S(rect(x - w * .56, y - 7, w * 1.12, 9), o.pl || C.stone, { w: 2.6, nh: 1 }) + body(x, y - 7, w, h, o) + roof(x, y - h - 3, w * (o.ov || 1.42), o.rh || h * .8, c, o); }
function hall2(x, y, w, h, c, o) { o = o || {}; const rh = o.rh || h * .6; return S(rect(x - w * .56, y - 7, w * 1.12, 9), o.pl || C.stone, { w: 2.6, nh: 1 }) + body(x, y - 7, w, h, o) + roof(x, y - h - 3, w * 1.42, rh, c, Object.assign({}, o, { r: .78, orn: 0 })) + body(x, y - h - rh * .72, w * .66, h * .62, Object.assign({}, o, { door: 0, n: 3 })) + roof(x, y - h - rh * .72 - h * .6, w * 1.02, rh * 1.05, c, o); }
function pagoda(x, y, w, n, th, c, o) {
  o = o || {}; let s = S(rect(x - w * .62, y - 6, w * 1.24, 8), C.stone, { w: 2.6, nh: 1 }), yy = y - 6, ww = w;
  for (let i = 0; i < n; i++) { const bh = th * .56, rh = th * .46; s += S(rect(x - ww / 2, yy - bh, ww, bh), o.b || C.wall, { w: 2.8 }) + S(`M${f(x - ww * .13)} ${f(yy - 2)}v${f(-bh * .4)}a${f(ww * .13)} ${f(ww * .13)} 0 0 1 ${f(ww * .26)} 0v${f(bh * .4)}z`, o.lit === 0 ? C.black : C.glow, { w: 1.8, flat: 1 }) + roof(x, yy - bh + 2, ww * 1.5, rh, c, { r: .62, orn: 0, up: rh * .4 }); yy -= th * .88; ww *= o.t || .87; }
  s += L(`M${x} ${f(yy + 6)}v-26`, { w: 5 }) + E(x, yy - 6, 5, 4, C.gold, { w: 2, nh: 1 }) + E(x, yy - 15, 3.6, 3.4, C.gold, { w: 2, nh: 1 }); return s;
}
function citywall(x, y, w, h, o) {
  o = o || {}; const c = o.c || C.stone, gate = o.gate === 0 ? 0 : 1; let d = `M${x - w / 2} ${y}V${y - h}`; const n = Math.round(w / 15), cw = w / n; for (let i = 0; i < n; i++) d += i % 2 ? `h${f(cw)}` : `v-8h${f(cw)}v8`; d += `V${y}z`;
  let s = S(d, c); for (let i = 1; i < 4; i++) { const yy = y - h * i / 4; s += L(`M${x - w / 2 + 6} ${f(yy)}h${w * .2}M${x + w * .22} ${f(yy)}h${w * .24}`, { w: 1.5, op: .45 }); }
  for (let i = 0; i < 6; i++) { const px = x + (i % 2 ? 1 : -1) * rr(.2, .44) * w, yy = y - h * (Math.floor(rr(0, 3)) + .5) / 4; s += L(`M${f(px)} ${f(yy - 5)}v10`, { w: 1.5, op: .4 }); }
  if (gate) { const g = o.gw || 30; s += S(`M${x - g / 2} ${y}v${-h * .42}a${g / 2} ${g / 2} 0 0 1 ${g} 0v${h * .42}z`, o.gc || C.black, { w: 3, flat: 1 }) + (o.open ? glow(x, y - h * .3, g * .5) : L(`M${x} ${y}v${-h * .6}`, { w: 2, c: C.goldd })); }
  return s;
}
function paifang(x, y, w, h, c) { return S(rect(x - w * .42, y - h * .72, 9, h * .72), C.red, { w: 2.6 }) + S(rect(x + w * .42 - 9, y - h * .72, 9, h * .72), C.red, { w: 2.6 }) + S(rect(x - w * .46, y - h * .74, w * .92, 12), C.gold, { w: 2.6, nh: 1 }) + S(rect(x - w * .2, y - h * .9, w * .4, h * .18), C.jaded, { w: 2.4, nh: 1 }) + roof(x, y - h * .9, w * .8, h * .26, c || C.slate, { r: .6 }) + S(rect(x - w * .46, y - 6, 16, 8), C.stone, { w: 2.2 }) + S(rect(x + w * .46 - 16, y - 6, 16, 8), C.stone, { w: 2.2 }); }
function hut(x, y, s, c) { return G(x, y, s, S(rect(-20, -20, 40, 20), C.wall, { w: 3 }) + S(rect(-6, -15, 12, 15), C.wood2, { w: 2.2 }) + S("M-31 -16Q-16 -30 -10 -43H10Q16 -30 31 -16Q16 -21 0 -21T-31 -16z", c || C.sandd, { v: 1 }) + L("M-8 -40l-9 18M0 -42v20M8 -40l9 18", { w: 1.6, op: .7 })); }
function house(x, y, s, c) { return G(x, y, s, S(rect(-24, -24, 48, 24), C.wall, { w: 3 }) + S(rect(-17, -17, 10, 9), C.glow, { w: 2, flat: 1 }) + S(rect(2, -18, 13, 18), C.wood2, { w: 2.2 }) + roof(0, -22, 68, 24, c || C.slate, { orn: 0, r: .6 })); }
function ger(x, y, s, o) { o = o || {}; return G(x, y, s, S("M-40 0V-24H40V0Q0 9 -40 0z", C.white) + S("M-46 -22Q-24 -48 -8 -52H8Q24 -48 46 -22Q0 -12 -46 -22z", o.c || C.cream, { v: 1 }) + L("M-40 -14Q0 -5 40 -14", { w: 2.4, c: o.b || C.red }) + S("M-11 3v-24q11 -5 22 0v24z", o.d || C.red, { w: 2.6 }) + L("M-24 -44L-34 -22M0 -52v34M24 -44L34 -22", { w: 1.8, op: .6 }) + S(ell(0, -53, 8, 3.5), C.black, { w: 2, flat: 1 })); }
function stupa(x, y, s, c) { return G(x, y, s, S(rect(-36, -12, 72, 12), C.stone, { w: 2.8 }) + S(rect(-28, -22, 56, 11), C.cream, { w: 2.8 }) + S("M-25 -22C-34 -58 -16 -72 0 -72S34 -58 25 -22z", c || C.white) + S(rect(-9, -84, 18, 13), C.cream, { w: 2.6 }) + S("M-7 -84L-3 -118H3L7 -84z", C.gold, { w: 2.6 }) + L("M-6 -92h12M-5 -100h10M-4 -108h8", { w: 1.6 }) + E(0, -121, 11, 4, C.goldd, { w: 2.2 }) + E(0, -128, 4.4, 5, C.gold, { w: 2 })); }
function dome(x, y, w, h, c) { return S(`M${x - w / 2} ${y}C${x - w * .66} ${y - h * .6} ${x - w * .2} ${y - h * .8} ${x} ${y - h}C${x + w * .2} ${y - h * .8} ${x + w * .66} ${y - h * .6} ${x + w / 2} ${y}z`, c || C.teal) + L(`M${x} ${y - h}v-12`, { w: 4 }) + E(x, y - h - 14, 4, 4, C.gold, { w: 2, nh: 1 }) + L(`M${x - w * .22} ${y - 2}Q${x - w * .32} ${y - h * .45} ${x - 2} ${y - h * .86}M${x + w * .22} ${y - 2}Q${x + w * .32} ${y - h * .45} ${x + 2} ${y - h * .86}`, { w: 1.8, op: .6 }); }

/* 물건 */
const lantern = (x, y, s, c) => glow(x, y, 26 * s, "gl", .8) + G(x, y, s, L("M0 -20v8", { w: 2.4 }) + S(ell(0, 0, 11, 12), c || C.fired, { w: 2.4, nh: 1 }) + `<ellipse cx="-2" cy="0" rx="4.5" ry="7" fill="${C.firel}" opacity=".85"/>` + S(rect(-5, -14, 10, 4), C.gold, { w: 1.8, nh: 1 }) + S(rect(-5, 10, 10, 4), C.gold, { w: 1.8, nh: 1 }) + L("M0 14v9", { w: 2.4, c: C.red }));
const lamp = (x, y, s) => glow(x, y - 8 * s, 20 * s, "gl", .95) + G(x, y, s, S("M-8 0L-5 -9H5L8 0z", C.wood, { w: 2.2 }) + S("M0 -26Q9 -15 5 -9H-5Q-9 -14 0 -26z", C.firel, { w: 2, flat: 1 }));
function flame(x, y, w, h, o) { o = o || {}; return glow(x, y - h * .45, h * .85, o.g || "gl", .8) + S(`M${x} ${y}C${x - w * .7} ${y - 2} ${x - w * .62} ${y - h * .42} ${x - w * .3} ${y - h * .62}C${x - w * .3} ${y - h * .46} ${x - w * .12} ${y - h * .5} ${x - w * .1} ${y - h}C${x + w * .3} ${y - h * .84} ${x + w * .24} ${y - h * .6} ${x + w * .3} ${y - h * .5}Q${x + w * .4} ${y - h * .58} ${x + w * .4} ${y - h * .7}C${x + w * .66} ${y - h * .42} ${x + w * .66} ${y - 2} ${x} ${y}z`, o.c || C.fire, { nh: 1, v: 1 }) + `<path d="M${x} ${y - 3}C${x - w * .34} ${y - 4} ${x - w * .3} ${y - h * .3} ${x - w * .04} ${y - h * .56}C${x + w * .02} ${y - h * .4} ${x + w * .34} ${y - h * .3} ${x} ${y - 3}z" fill="${o.l || C.firel}"/>`; }
function sword(x, y, s, r, o) { o = o || {}; return `<g transform="translate(${x} ${y}) rotate(${r || 0}) scale(${s})">` + S("M-5 0L-5 -76L0 -88L5 -76L5 0z", o.c || "#c9d3d4", { w: 2.6 }) + L("M0 -4V-76", { w: 1.6, op: .6 }) + (o.stub ? "" : S(rect(-13, 0, 26, 6), C.gold, { w: 2.4, nh: 1 }) + S(rect(-3.6, 6, 7.2, 20), o.h || C.redd, { w: 2.2 }) + E(0, 29, 5, 4.6, C.gold, { w: 2, nh: 1 })) + "</g>"; }
/* 땅에 꽂힌 검: 자루가 위 */
function stuck(x, y, s, r, o) { o = o || {}; return `<g transform="translate(${x} ${y}) rotate(${r || 0}) scale(${s})">` + S(o.broke ? "M-5 0V-38L1 -44L5 -36V0z" : "M-5 0V-54H5V0z", o.c || "#c3cdcf", { w: 2.6 }) + (o.broke ? "" : S(rect(-13, -60, 26, 7), C.gold, { w: 2.4, nh: 1 }) + S(rect(-3.8, -82, 7.6, 22), o.h || C.redd, { w: 2.2 }) + E(0, -86, 5.4, 5, C.gold, { w: 2, nh: 1 }) + (o.t ? L("M0 -84Q14 -78 12 -62", { w: 3.4, c: C.red }) : "")) + "</g>"; }
const spear = (x, y, h, r, c) => `<g transform="translate(${x} ${y}) rotate(${r || 0})">` + L(`M0 0V${-h}`, { w: 6 }) + L(`M0 0V${-h}`, { w: 3, c: C.wood }) + S(`M-6 ${-h}Q-8 ${-h - 14} 0 ${-h - 30}Q8 ${-h - 14} 6 ${-h}z`, "#c9d3d4", { w: 2.4 }) + S(`M-6 ${-h}Q-12 ${-h + 10} -7 ${-h + 20}Q0 ${-h + 14} 7 ${-h + 20}Q12 ${-h + 10} 6 ${-h}z`, c || C.red, { w: 2.2, nh: 1 }) + "</g>";
const banner = (x, y, h, c, o) => L(`M${x} ${y}V${y - h}`, { w: 6 }) + L(`M${x} ${y}V${y - h}`, { w: 3, c: C.wood }) + S((o && o.l) ? `M${x} ${y - h + 2}q-18 -6 -36 2v30q18 -8 36 -2z` : `M${x} ${y - h + 2}q18 -6 36 2v30q-18 -8 -36 -2z`, c || C.red, { w: 2.6 }) + E(x, y - h, 3.6, 3.6, C.gold, { w: 2, nh: 1 });
const bell = (x, y, s, c) => G(x, y, s, L("M0 -44v10", { w: 5 }) + S("M-15 -34Q0 -44 15 -34L22 0Q0 9 -22 0z", c || C.jaded) + L("M-18 -12Q0 -4 18 -12M-15 -26Q0 -20 15 -26", { w: 2 }) + E(0, 2, 5, 4, C.gold, { w: 2, nh: 1 }));
const jar = (x, y, s, c) => G(x, y, s, S("M-9 -34h18q-2 6 5 10Q22 -14 13 0H-13Q-22 -14 -14 -24q7 -4 5 -10z", c || C.wood) + S(rect(-11, -39, 22, 7), C.cream, { w: 2.2, nh: 1 }));
const stele = (x, y, s, c) => G(x, y, s, S("M-13 0V-40Q-13 -52 0 -52T13 -40V0z", c || C.stone, { w: 2.8 }) + S(rect(-18, -6, 36, 8), C.stone2, { w: 2.6 }) + L("M-5 -40v26M3 -40v26", { w: 2, op: .6 }));
const lotus = (x, y, s, c) => G(x, y, s, S("M0 0Q-20 -2 -26 -14Q-14 -14 -8 -8Q-14 -20 -10 -28Q-2 -22 0 -12Q2 -22 10 -28Q14 -20 8 -8Q14 -14 26 -14Q20 -2 0 0z", c || C.pink, { w: 2.4, nh: 1 }));
function buddha(x, y, s, c, o) { o = o || {}; c = c || C.loess; return G(x, y, s, E(0, -92, 46, 48, dk(c, .16), { w: 2.8 }) + S("M-54 0Q-60 -34 -30 -48Q-16 -54 0 -54T30 -48Q60 -34 54 0z", c) + S("M-24 -74V-104Q-24 -122 0 -122T24 -104V-74Q20 -52 0 -52T-24 -74z", lt(c, .12)) + S("M-25 -100Q-26 -128 0 -128T25 -100Q12 -110 0 -110T-25 -100z", dk(c, .3), { nh: 1 }) + E(0, -130, 10, 7, dk(c, .3), { w: 2.4, nh: 1 }) + L("M-14 -86q6 4 11 0M3 -86q6 4 11 0", { w: 2.6 }) + L("M0 -84v10q-3 2 -4 0M-6 -66q6 4 12 0", { w: 2.2 }) + (o.half ? `<path d="M0 -122Q24 -122 24 -104V-74Q20 -52 0 -52z" fill="${C.fire}" opacity=".28"/>` : "") + E(0, -100, 2.4, 2.4, C.red, { w: 1.4, flat: 1 }) + L("M-42 -20Q-20 -36 0 -34T42 -20M-30 -6Q0 -20 30 -6", { w: 2, op: .7 })); }
function boat(x, y, s, o) { o = o || {}; const sl = o.sail === 0 ? "" : L("M0 -14V-82", { w: 5, c: C.wood2 }) + S("M3 -80Q34 -70 32 -24L3 -20z", o.c || C.sand, {}) + L("M4 -66l26 5M4 -52l28 4M4 -38l28 2", { w: 2 }) + S("M-3 -70Q-24 -58 -24 -26L-3 -22z", o.c || C.sand, {}) + L("M-4 -56l-17 5M-4 -42l-20 4", { w: 2 }); return G(x, y, s, sl + (o.cabin ? S("M-20 -12V-26Q0 -38 20 -26V-12z", C.sandd) + S(rect(-7, -24, 14, 11), C.glow, { w: 1.8, flat: 1 }) : "") + S("M-48 -18Q-38 -11 0 -11T50 -20Q46 4 28 6H-28Q-44 4 -48 -18z", o.h || C.wood) + L("M-40 -7Q0 -1 42 -8", { w: 2 })); }
const raft = (x, y, s) => G(x, y, s, S("M-34 0L-28 -10H36L30 0z", C.leafl, { w: 2.6 }) + L("M-24 0l6 -10M-10 0l6 -10M4 0l6 -10M18 0l6 -10", { w: 1.8 }) + L("M8 -4L26 -58", { w: 3 }) + S("M-10 -6Q-14 -24 -4 -26T8 -6z", C.indigo, { w: 2.4 }) + E(-3, -32, 7, 7, "#e8c9a4", { w: 2.2, nh: 1 }) + S("M-18 -34Q-3 -50 12 -34z", C.sandd, { w: 2.4, nh: 1 }));
function bridge(x, y, w, h, c) { return S(`M${x - w / 2} ${y}Q${x} ${y - h * 2} ${x + w / 2} ${y}H${x + w * .27}A${w * .27} ${h * .62} 0 0 0 ${x - w * .27} ${y}z`, c || C.stone) + L(`M${x - w / 2} ${y - 10}Q${x} ${y - h * 2 - 10} ${x + w / 2} ${y - 10}`, { w: 3.4 }) + [-.32, -.16, 0, .16, .32].map(t => L(`M${f(x + w * t)} ${f(y - h * (1 - 4 * t * t))}v-11`, { w: 3 })).join(""); }
const wire = (x1, y1, x2, y2, n, c, sag) => { let s = L(`M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + (sag || 24)} ${x2} ${y2}`, { w: 2 }); for (let i = 1; i <= n; i++) { const t = i / (n + 1), px = (1 - t) * (1 - t) * x1 + 2 * t * (1 - t) * (x1 + x2) / 2 + t * t * x2, py = (1 - t) * (1 - t) * y1 + 2 * t * (1 - t) * ((y1 + y2) / 2 + (sag || 24)) + t * t * y2; s += lantern(px, py + 13, .55, c); } return s; };
/* 깃발 줄(룽다) */
const flags = (x1, y1, x2, y2, n) => { const col = ["#5d7fa8", C.white, "#c45b4a", "#6f9a68", C.gold]; let s = L(`M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + 20} ${x2} ${y2}`, { w: 1.8 }); for (let i = 1; i < n; i++) { const t = i / n, m = [(x1 + x2) / 2, (y1 + y2) / 2 + 20], px = (1 - t) * (1 - t) * x1 + 2 * t * (1 - t) * m[0] + t * t * x2, py = (1 - t) * (1 - t) * y1 + 2 * t * (1 - t) * m[1] + t * t * y2; s += S(rect(px - 5, py, 10, 11), col[i % 5], { w: 1.6, flat: 1 }); } return s; };
const star = (x, y, r, c) => glow(x, y, r * 3.2, "gl", .9) + `<path d="M${x} ${y - r}Q${x + r * .18} ${y - r * .18} ${x + r} ${y}Q${x + r * .18} ${y + r * .18} ${x} ${y + r}Q${x - r * .18} ${y + r * .18} ${x - r} ${y}Q${x - r * .18} ${y - r * .18} ${x} ${y - r}z" fill="${c || C.firel}" stroke="${INK}" stroke-width="1.6"/>`;
const moon = (x, y, r) => glow(x, y, r * 2, "gl", .6) + E(x, y, r, r, "#f7e9b8", { w: 2.8, nh: 1 }) + E(x - r * .3, y - r * .1, r * .2, r * .16, "#dfcb90", { w: 0, flat: 1 }) + E(x + r * .25, y + r * .35, r * .14, r * .1, "#dfcb90", { w: 0, flat: 1 });
const rock = (x, y, s, c) => G(x, y, s, S("M-22 0Q-26 -14 -12 -20Q0 -30 12 -20Q26 -14 20 0z", c || C.stone, { w: 2.6 }) + L("M-4 -24Q-8 -12 -2 -4M10 -18l3 8", { w: 1.8, op: .7 }));
const crane = (x, y, s) => G(x, y, s, L("M-3 0v-20M4 0v-20", { w: 2.6 }) + S("M-20 -22Q-6 -42 14 -30Q8 -16 -8 -16T-20 -22z", C.white, { w: 2.4 }) + S("M-20 -22l-10 5l9 -10z", C.black, { w: 1.8, flat: 1 }) + L("M12 -30Q24 -40 16 -56", { w: 7 }) + L("M12 -30Q24 -40 16 -56", { w: 3.6, c: C.white }) + E(16, -58, 5, 4.4, C.white, { w: 2.2, nh: 1 }) + E(16, -62, 3, 1.8, C.red, { w: 1.2, flat: 1 }) + S("M20 -59l12 2l-12 2z", C.gold, { w: 1.6, flat: 1 }));
/* 김, 연기 */
const smoke = (x, y, s, c, n) => { let r = ""; n = n || 4; for (let i = n - 1; i >= 0; i--) r += G(x + (i % 2 ? 11 : -9) * s * (i ? 1 : .2), y - i * 25 * s, s * (.42 + i * .13), S("M-44 12C-56 12 -58 -2 -46 -4C-46 -16 -30 -20 -22 -12C-16 -26 8 -26 12 -12C22 -20 38 -12 34 -2C46 -4 50 12 38 12z", c || C.white, { w: 2.8, nh: 1 }) + L("M-30 2c-6 -8 4 -12 8 -6M4 0c-6 -9 8 -14 12 -5", { w: 2 })); return r; };
const camel = (x, y, s, load) => G(x, y, s, L("M-22 -18V0M-12 -16V0M10 -16V0M19 -18V0", { w: 7 }) + L("M-22 -18V0M-12 -16V0M10 -16V0M19 -18V0", { w: 3.6, c: C.sandd }) + S("M-30 -16Q-34 -32 -22 -34Q-16 -50 -8 -36Q0 -34 4 -38Q12 -50 18 -34Q26 -30 26 -20Q34 -26 34 -44Q34 -54 46 -52L52 -46L44 -42Q44 -20 26 -12Q0 -8 -30 -16z", C.sandd, { w: 2.8 }) + (load ? S(rect(-16, -52, 24, 14), "#7e93a8", { w: 2.4 }) + S(rect(-12, -64, 18, 12), C.redd, { w: 2.4 }) + L("M-16 -45h24M-12 -58h18", { w: 1.6, c: C.cream }) : S("M-18 -36Q-4 -28 14 -36L12 -24Q-4 -18 -18 -24z", C.red, { w: 2.2 })));
const sun = (x, y, r, c) => glow(x, y, r * 2, "gl", .7) + E(x, y, r, r, c || "#efb35f", { w: 2.8, nh: 1 });
const coffin = (x, y, s) => G(x, y, s, S("M-26 0L-22 -16H18L26 0z", C.wood) + S("M-24 -16Q-2 -28 20 -16z", C.redd, { w: 2.6 }) + S(rect(-5, -15, 10, 13), "#ead27c", { w: 1.8, flat: 1 }) + L("M0 -12v7M-2.500 -9h5", { w: 1.6, c: C.fired }));

const DEFS = `<defs>
<linearGradient id="shR" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="#fff4d2" stop-opacity=".34"/><stop offset=".45" stop-color="#fff4d2" stop-opacity="0"/><stop offset=".6" stop-color="#2d2038" stop-opacity=".04"/><stop offset="1" stop-color="#2d2038" stop-opacity=".34"/></linearGradient>
<linearGradient id="shV" x1=".1" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#fff4d2" stop-opacity=".36"/><stop offset=".5" stop-color="#fff4d2" stop-opacity="0"/><stop offset="1" stop-color="#2d2038" stop-opacity=".36"/></linearGradient>
<pattern id="hatch" width="5.2" height="5.2" patternUnits="userSpaceOnUse" patternTransform="rotate(-52)"><path d="M0 1.200H5.200" stroke="#3a2a30" stroke-width="1.100"/></pattern>
<linearGradient id="gR" x1="0" y1="0" x2="1" y2=".2"><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".62"/></linearGradient>
<linearGradient id="gV" x1="0" y1="0" x2=".2" y2="1"><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".62"/></linearGradient>
<mask id="mR" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#gR)"/></mask><mask id="mV" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#gV)"/></mask>
<radialGradient id="gl"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".95"/><stop offset=".5" stop-color="#ffcf6a" stop-opacity=".38"/><stop offset="1" stop-color="#ffcf6a" stop-opacity="0"/></radialGradient>
<radialGradient id="glb"><stop offset="0" stop-color="#d9f7ff" stop-opacity=".95"/><stop offset=".5" stop-color="#7fd0e6" stop-opacity=".4"/><stop offset="1" stop-color="#7fd0e6" stop-opacity="0"/></radialGradient>
<radialGradient id="glr"><stop offset="0" stop-color="#ffb49a" stop-opacity=".9"/><stop offset=".5" stop-color="#d9502f" stop-opacity=".35"/><stop offset="1" stop-color="#d9502f" stop-opacity="0"/></radialGradient>
<radialGradient id="mist"><stop offset="0" stop-color="#fffaf0" stop-opacity=".95"/><stop offset=".6" stop-color="#fffaf0" stop-opacity=".6"/><stop offset="1" stop-color="#fffaf0" stop-opacity="0"/></radialGradient>
<filter id="wob" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".028" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="4.500"/></filter></defs>`;

module.exports = { srand, rnd, rr, f, C, INK, mix, dk, lt, S, L, G, FX, rect, ell, E, glow, puff, leafy, trunk, tree, blossom, pine, cpine, palm, bamboo, willow, poplar, deadtree, tuft, peak, karst, cliff, base, sea, swirl, mist, roof, body, hall, hall2, pagoda, citywall, paifang, hut, house, ger, stupa, dome, lantern, lamp, flame, sword, stuck, spear, banner, bell, jar, stele, lotus, buddha, boat, raft, bridge, wire, flags, star, moon, rock, crane, coffin, smoke, camel, sun, DEFS };
