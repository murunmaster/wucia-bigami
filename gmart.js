/* ═════════ 서고 그림 — NPC와 에너미의 초상(p)·전신(f)·토큰(t)
   그림 자료는 저장소에 두지 않는다(주인장만 읽는 gmart 저장소에 둔다).
   gmart/_idx = {ids:[…], v}  처음 넣은 그림의 목록
   gmart/<id> = {p,t} · gmart/<id>-f = {f}  처음 넣은 그림
   gmart/u-<id> = {p?,t?,f?}  주인장이 바꾼 그림(이쪽이 먼저다) · gmart/_u = {ids:{<id>:글쇠}}
   Claude 사이트는 파일 묶음(WX_ART_PACK)에서 읽는다. ═════════ */
(function () {
  var DB = null, IDX = null, USR = null, rdy = null, C = {}, PK = {}, wait = {};
  var OK = /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+\/=]+$/;
  function e(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]; }); }
  function col() { return DB.collection("gmart"); }
  function read(id) { return col().doc(id).get().then(function (d) { return d.exists === false || !d.data ? null : d.data() || null; }); }
  function start(db) {
    if (DB || !db) return rdy; DB = db;
    rdy = Promise.all([window.WX_ART_PACK ? Promise.resolve({ ids: Object.keys(WX_ART_PACK.p) }) : read("_idx").catch(function () { return null; }), read("_u").catch(function () { return null; })]).then(function (r) {
      IDX = {}; ((r[0] && r[0].ids) || []).forEach(function (i) { IDX[i] = 1; }); USR = (r[1] && r[1].ids) || {}; scan(document);
    });
    return rdy;
  }
  function has(id) { return !!(id && ((IDX && IDX[id]) || (USR && USR[id]))); }
  /* 묶음 파일 하나를 읽는다(Claude 사이트) */
  function pack(k) { return PK[k] || (PK[k] = new Promise(function (res, rej) { wait[k] = res; var s = document.createElement("script"); s.src = "gmart-" + k + ".js"; s.onerror = function () { delete PK[k]; rej(new Error("pack")); }; document.head.appendChild(s); })); }
  function feed(k, o) { if (wait[k]) { wait[k](o); delete wait[k]; } else PK[k] = Promise.resolve(o); }
  function base(id, full) {
    if (!IDX || !IDX[id]) return Promise.resolve({});
    if (window.WX_ART_PACK) { var k = WX_ART_PACK[full ? "f" : "p"][id]; return pack((full ? "f" : "p") + k).then(function (o) { return o[id] || {}; }); }
    return read(full ? id + "-f" : id).then(function (d) { return d || {}; });
  }
  /* 그림 하나: k = p(초상) · f(전신) · t(토큰) */
  function get(id, k) {
    var key = id + "|" + (k === "f" ? "f" : "s");
    if (!rdy) return Promise.resolve("");
    return rdy.then(function () {
      if (!has(id)) return "";
      if (!C[key]) {
        C[key] = Promise.all([base(id, k === "f"), USR[id] && USR[id].indexOf(k === "f" ? "f" : "") >= 0 ? (C["u|" + id] = C["u|" + id] || read("u-" + id)) : null]).then(function (r) { return Object.assign({}, r[0], r[1] || {}); });
        C[key].catch(function () { delete C[key]; });
      }
      return C[key];
    }).then(function (o) { var u = o && o[k] || ""; if (u && u.indexOf("data:") !== 0) u = "data:image/webp;base64," + u; return OK.test(u) ? u : ""; });
  }
  /* 화면에 들어올 때만 읽는다 */
  var io = window.IntersectionObserver ? new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) { io.unobserve(x.target); load(x.target); } }); }, { rootMargin: "300px" }) : null;
  function load(el) {
    var id = el.dataset.art, k = el.dataset.ak || "p";
    get(id, k).then(function (u) { if (!u) { el.classList.add("none"); return; } var im = el.querySelector("img") || el.appendChild(document.createElement("img")); im.alt = el.dataset.alt || "그림"; im.src = u; el.classList.add("on"); }).catch(function () { el.classList.add("none"); });
  }
  function scan(root) { if (!IDX) return; [].forEach.call((root || document).querySelectorAll("[data-art]:not([data-aok])"), function (el) { el.setAttribute("data-aok", "1"); if (!has(el.dataset.art)) { el.classList.add("none"); return; } if (io) io.observe(el); else load(el); }); }
  var mo = null, tick = 0;
  function watch() { if (mo || !window.MutationObserver) return; mo = new MutationObserver(function () { if (tick) return; tick = setTimeout(function () { tick = 0; scan(document); }, 60); }); mo.observe(document.body, { childList: true, subtree: true }); }
  /* 카드에 넣는 그림 단추. 누르면 전신이 뜬다 */
  function pic(id, name, cls) { if (!id) return ""; var t = /(^| )in( |$)/.test(cls || "") ? "span" : 'button type="button"'; return "<" + t + ' class="gm-pic ' + (cls || "") + '" data-art="' + e(id) + '" data-alt="' + e((name || "") + " 초상") + '" data-nm="' + e(name || "") + '" title="그림 보기" aria-label="' + e((name || "") + " 그림 보기") + '"></' + t.split(" ")[0] + ">"; }

  /* ── 크게 보기와 바꾸기 ── */
  var SIZE = { p: [340, 340, "초상", 1], f: [720, 1080, "전신", 0], t: [192, 192, "토큰", 0] };
  function shrink(file, k) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(u); rej(new Error("그림을 읽지 못했어요")); };
      im.onload = function () {
        URL.revokeObjectURL(u); var z = SIZE[k], w = im.naturalWidth, h = im.naturalHeight, cv = document.createElement("canvas"), c, r;
        if (k === "p") { var s = Math.min(w, h); cv.width = cv.height = Math.min(z[0], s); c = cv.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(im, (w - s) / 2, w < h ? 0 : (h - s) / 2, s, s, 0, 0, cv.width, cv.height); }
        else if (k === "t") { cv.width = cv.height = z[0]; r = Math.min(z[0] / w, z[1] / h); c = cv.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(im, (z[0] - w * r) / 2, z[1] - h * r, w * r, h * r); }
        else { r = Math.min(1, z[0] / w, z[1] / h); cv.width = Math.round(w * r); cv.height = Math.round(h * r); c = cv.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(im, 0, 0, cv.width, cv.height); }
        var q = .84, o = cv.toDataURL("image/webp", q); if (!/^data:image\/webp/.test(o)) o = k === "t" ? cv.toDataURL("image/png") : cv.toDataURL("image/jpeg", q);
        while (o.length > 260000 && q > .4 && !/png/.test(o)) { q -= .1; o = cv.toDataURL(/webp/.test(o) ? "image/webp" : "image/jpeg", q); }
        res(o);
      };
      im.src = u;
    });
  }
  function put(id, k, url) {
    return read("u-" + id).catch(function () { return null; }).then(function (o) { o = o || {}; o[k] = url; return col().doc("u-" + id).set(o); }).then(function () { return list(id, (USR[id] || "").replace(k, "") + k); }).then(function () { fresh(id); });
  }
  function back(id) {
    return col().doc("u-" + id).delete().then(function () { return list(id, ""); }).then(function () { fresh(id); });
  }
  function list(id, v) { return read("_u").catch(function () { return null; }).then(function (d) { var m = (d && d.ids) || {}; if (v) m[id] = v; else delete m[id]; USR = m; return col().doc("_u").set({ ids: m }); }); }
  function fresh(id) { delete C[id + "|s"]; delete C[id + "|f"]; delete C["u|" + id]; [].forEach.call(document.querySelectorAll('[data-art="' + id + '"]'), function (el) { el.removeAttribute("data-aok"); el.classList.remove("on", "none"); el.innerHTML = ""; }); scan(document); }
  function open(id, name) {
    shut(); var d = document.createElement("div"); d.className = "gm-lb"; d.id = "gm-lb"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", (name || "") + " 그림");
    var any = has(id);
    d.innerHTML = '<div class="gm-lbx"><div class="gm-lbf" data-art="' + e(id) + '" data-ak="f" data-alt="' + e((name || "") + " 전신") + '"></div><div class="gm-lbs"><b>' + e(name || "") + '</b><div class="gm-lbt"><div data-art="' + e(id) + '" data-ak="p" data-alt="초상"></div><div data-art="' + e(id) + '" data-ak="t" data-alt="토큰"></div></div>' + (any ? "" : '<p class="hint">아직 그림이 없어요.</p>') +
      ["f", "p", "t"].map(function (k) { return '<label class="btn small">' + SIZE[k][2] + ' 바꾸기<input type="file" accept="image/*" data-up="' + k + '" hidden></label>'; }).join(" ") +
      (USR && USR[id] ? ' <button type="button" class="btn small gm-del" data-lb="back">바꾼 그림 치우기</button>' : "") + '<p class="hint">그림 파일을 고르면 크기에 맞게 줄여서 담아요. 토큰은 바탕이 비치는 PNG가 좋아요.</p><p class="gm-saved" aria-live="polite"></p><button type="button" class="btn small" data-lb="x">닫기</button></div></div>';
    document.body.appendChild(d); scan(d);
    d.onclick = function (ev) { var b = ev.target.closest("[data-lb]"); if (ev.target === d || (b && b.dataset.lb === "x")) { shut(); return; } if (b && b.dataset.lb === "back") back(id).then(function () { open(id, name); }, function (x) { note(x); }); };
    d.onchange = function (ev) { var i = ev.target, f = i.files && i.files[0]; if (!i.dataset.up || !f) return; note("담는 중…"); shrink(f, i.dataset.up).then(function (u) { return put(id, i.dataset.up, u); }).then(function () { open(id, name); note("담았어요"); }, note); };
    function note(x) { var m = document.querySelector("#gm-lb .gm-saved"); if (m) m.textContent = typeof x === "string" ? x : "담지 못했어요 (" + (x && (x.code || x.message) || "오류") + ")"; }
    var c = d.querySelector('[data-lb="x"]'); if (c) c.focus();
  }
  function shut() { var d = document.getElementById("gm-lb"); if (d) d.remove(); }
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") shut(); });
  document.addEventListener("click", function (ev) { var b = ev.target.closest(".gm-pic,[data-artopen]"); if (!b) return; ev.preventDefault(); ev.stopPropagation(); open(b.dataset.artopen || b.dataset.art, b.dataset.nm || ""); }, true);
  if (document.body) watch(); else document.addEventListener("DOMContentLoaded", watch);
  window.WX_ART = { start: start, has: has, get: get, pic: pic, open: open, scan: scan, feed: feed, shrink: shrink, ready: function () { return rdy || Promise.resolve(); }, changed: function (id) { return USR && USR[id]; } };
})();
