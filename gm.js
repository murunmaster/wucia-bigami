/* ═════════ GM 서고 — 기보·NPC·던전 관리.
   LOCKED = false: PL 공개 전. 누구나 열고 고칠 수 있다.
   LOCKED = true : 주인장(편집 권한이 있는 사람)만 연다. 비밀번호는 묻지 않는다.
     잠글 때는 저장소 규칙도 함께 바꾼다(gmg-·gmn- 저장소를 read/write admin으로) — 그래야 코드를 들여다봐도 못 읽는다.
     주인장과 Claude는 규칙상 언제나 읽고 쓸 수 있다. ═════════ */
(function () {
  var GM = { gibo: [], npc: [], giboReady: false, npcReady: false, err: "", tab: "gibo", open: "", f: {} };
  var DB = null, KEY = "", COL_G = "", COL_N = "";
  var SALT = "wuxia-gm:";
  var LOCKED = true;
  var OPEN_KEY = "8430c8fb1398196e6ddaf919";   /* 서고 자료가 든 저장소 이름 */
  var IS_OWNER = false;
  /* app.js가 편집 권한을 확인하면 부른다 */
  window.gmOwner = function () { IS_OWNER = true; var db = window.WX_GM_DB; if (db && !DB) { gmStart(db, OPEN_KEY); if (onGm()) window.renderGM(); } loadPack(db); };
  /* ── GM 꾸러미: 세계관의 온 글, 던전 속, 에너미 목록, 서고에 넣을 NPC·기보 ──
     공개 저장소에는 두지 않는다. GitHub 사이트는 주인장만 읽는 저장소 gmpack에서(조각 { i, n, t }),
     Claude 사이트는 gmpack.js(window.WX_GM_PACK)에서 읽는다. */
  var packState = "";
  function applyPack(p) {
    if (!p || packState === "ok") return;
    if ((p.v || 1) < 2) { packState = "none"; if (onGm()) window.renderGM(); return; }   /* 옛 세계관이 든 꾸러미(12-28 이전)는 읽지 않는다 */
    packState = "ok";
    if (p.lore && window.WX_LORE) { Object.keys(p.lore).forEach(function (k) { WX_LORE[k] = p.lore[k]; }); if (window.WX_LOREKIT && WX_LOREKIT.rerender) WX_LOREKIT.rerender(); }
    window.WX_DG_SEED = p.dg || {}; if (window.WX_DG && WX_DG.load) WX_DG.load(window.WX_DG_SEED);
    window.WX_EN_SEED = p.en || []; if (window.WX_ENEMY && WX_ENEMY.load) WX_ENEMY.load(window.WX_EN_SEED);
    window.WX_NPC_ADD = p.npc; window.WX_GIBO_ADD = p.gibo; window.WX_GIBO_D = p.gibod; window.WX_GIBO_DV = p.gibodv; WIPE = [].concat(p.wipe || [], p.wipes || []); window.WX_GM_WORLD = p.world || []; window.WX_YULGM = p.yulgm || {}; if (window.mapReface) mapReface();
    if (DB) { if (GM.giboReady) { migrateGiboD(); addSeedGibo(); } if (GM.npcReady) addSeedNpcs(); if (window.WX_DG) WX_DG.sync(dgCtx()); runWipe(); }
    if (onGm()) window.renderGM();
  }
  /* 옛 세계관 비우기: 꾸러미의 wipe와 wipes를 하나씩, id마다 한 번만 돈다.
     지울 NPC와 고칠 기보의 원본을 gmbak 저장소에 먼저 옮겨 적고, 그것이 끝난 뒤에만 지운다. id와 이름이 모두 같은 것만 건드린다. */
  var WIPE = [], wiping = false;
  function runWipe() {
    if (!WIPE.length || wiping || !DB || !GM.giboReady || !GM.npcReady) return; wiping = true;
    WIPE.reduce(function (p, W) { return p.then(function () { return wipeOne(W); }); }, Promise.resolve())
      .catch(function (x) { wiping = false; console.warn("wipe", x); if (window.toast) toast("서고를 비우지 못했어요. 새로고침하면 다시 시도해요."); });
  }
  function wipeOne(W) {
    var ids = {}, G = W.gibo || {}; (W.npc || []).forEach(function (a) { ids[a[0]] = a[1]; });
    var ns = GM.npc.filter(function (n) { return ids[n.id] === n.n; }), gs = GM.gibo.filter(function (g) { return G[g.id] && G[g.id].n === g.n; });
    if (!ns.length && !gs.length) return Promise.resolve();   /* 치울 것이 없으면 저장소를 건드리지 않는다 */
    var bak = DB.collection("gmbak"), mark = bak.doc("wipe-" + W.id);
    return mark.get().then(function (s) {
      if (s.exists) return;
      return Promise.all(ns.map(function (n) { return bak.doc("npc-" + n.id).set(n); }).concat(gs.map(function (g) { return bak.doc("gibo-" + g.id).set(g); })))
        .then(function () { return Promise.all(ns.map(function (n) { return DB.collection(COL_N).doc(n.id).delete(); }).concat(gs.map(function (g) { return DB.collection(COL_G).doc(g.id).update(G[g.id].set); }))); })
        .then(function () { return mark.set({ npc: ns.length, gibo: gs.length }); })
        .then(function () { if (window.toast) toast("옛 자료를 비웠어요: NPC " + ns.length + "명" + (gs.length ? ", 기보 사연 " + gs.length + "개" : "") + " (원본은 gmbak에 보관)"); });
    });
  }
  function loadPack(db) {
    if (window.WX_GM_PACK) { applyPack(window.WX_GM_PACK); return; }
    if (packState || !db) return; packState = "loading";
    db.collection("gmpack").get().then(function (s) {
      var a = s.docs.map(function (d) { return d.data(); }).filter(function (d) { return typeof d.t === "string"; }).sort(function (x, y) { return x.i - y.i; });
      if (!a.length || a.length !== a[0].n) { packState = "none"; if (onGm()) window.renderGM(); return; }
      applyPack(JSON.parse(a.map(function (d) { return d.t; }).join("")));
    }).catch(function (x) { packState = "none"; console.warn("gmpack", x); if (onGm()) window.renderGM(); });
  }
  function packNote() { return packState === "none" ? '<p class="gm-warn" role="status">GM 꾸러미가 아직 없어요. 화면 위 \'자료 가져오기\'로 gmpack 파일을 한 번 넣으면 던전 속, 에너미 목록, 세계관의 GM 글이 나타납니다.</p>' : ""; }
  function mayOpen() { return !LOCKED || IS_OWNER; }
  function sha(text) {
    var buf = new TextEncoder().encode(text);
    return crypto.subtle.digest("SHA-256", buf).then(function (h) { return Array.from(new Uint8Array(h)).map(function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); });
  }
  function ssGet() { try { return sessionStorage.getItem("wx-gm-key") || ""; } catch (x) { return ""; } }
  function ssSet(v) { try { if (v) sessionStorage.setItem("wx-gm-key", v); else sessionStorage.removeItem("wx-gm-key"); } catch (x) { } }
  var STATUS = ["미정", "배치", "보유", "발견", "공개"];
  function e(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function q(s, r) { return (r || document).querySelector(s); }
  function maps() { return ((window.ZONES && ZONES.maps) || []).filter(function (m) { return m.group !== "tpl"; }); }
  function mapById(id) { return maps().filter(function (m) { return m.id === id; })[0]; }
  function zoneName(m, zid) { var z = m && m.zones.filter(function (x) { return x.id === zid; })[0]; return z ? z.n : ""; }
  function npcById(id) { return GM.npc.filter(function (n) { return n.id === id; })[0]; }
  function kindOf(m) { return m.region ? "지역" : m.group === "세외" ? "세외" : m.slot === "place" ? "명승" : "문파"; }
  function mapHref(m) {
    if (!m) return "";
    if (m.region) return "#map-p-" + m.prov;
    if (m.slot === "outer" && m.prov) return "#map-p-" + m.prov;
    if (m.places && m.places.length) return "#map-x-" + m.places[0];
    if (m.sects && m.sects.length) return "#map-s-" + m.sects[0];
    return "#map";
  }
  function whereText(r) {
    var parts = [];
    if (r.map) { var m = mapById(r.map); parts.push(m ? m.name + (r.zone ? " · " + zoneName(m, r.zone) : "") : r.map); }
    if (r.holder) { var n = npcById(r.holder); parts.push("소지 " + (n ? n.n : r.holder)); }
    if (!parts.length && r.pool) parts.push("묶음 " + r.pool);
    return parts.join(" / ") || "미정";
  }

  /* 강호도 구역 카드에 GM용으로 그곳의 기보·NPC를 보여 준다 */
  window.WX_GM_AT = function (mapId, zid) {
    var out = [];
    GM.gibo.forEach(function (r) { if (r.map === mapId && r.zone === zid) out.push(r.n); });
    GM.npc.forEach(function (n) {
      if (n.map === mapId && n.zone === zid) {
        var held = GM.gibo.filter(function (r) { return r.holder === n.id; }).map(function (r) { return r.n; });
        out.push("NPC " + n.n + (held.length ? "(" + held.join("·") + ")" : ""));
      }
    });
    return out;
  };

  /* ── 고친 기록 ── 꾸러미에서 온 것(에너미 목록, 세계관 글)은 꾸러미를 건드리지 않고, 고친 것만 서고 저장소에 ed-… 문서로 따로 적는다.
     en-<에너미 id> 에너미 전체, w-<글 열쇠> 세계관 글, x-<id> 서고에서 지운 기보·NPC(꾸러미가 다시 넣지 않게) */
  function isEd(d) { return d.kind === "edit" || /^ed-/.test(d.id); }
  function saveEd(k, o) { GM.ed = GM.ed || {}; return DB.collection(COL_G).doc("ed-" + k).set({ kind: "edit", j: JSON.stringify(o), at: Date.now() }).then(function () { GM.ed[k] = o; if (/^en-/.test(k) && window.WX_ENEMY && WX_ENEMY.edits) WX_ENEMY.edits(GM.ed); }); }
  function dropEd(k) { return DB.collection(COL_G).doc("ed-" + k).delete().then(function () { if (GM.ed) delete GM.ed[k]; if (/^en-/.test(k) && window.WX_ENEMY && WX_ENEMY.edits) WX_ENEMY.edits(GM.ed || {}); }); }
  function isGone(id) { return !!(GM.ed && GM.ed["x-" + id]); }
  function edKey(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); }

  function gmStart(db, key) {
    if (DB || !db || !key) return; DB = db; KEY = key; COL_G = "gmg-" + key; COL_N = "gmn-" + key; if (window.WX_ART) WX_ART.start(db);
    var t = setTimeout(function () { if (!GM.giboReady) { GM.err = "자료를 아직 불러오지 못했어요. 연결이 느릴 수 있어요."; redraw(); } }, 10000);
    db.collection(COL_G).onSnapshot(function (s) {
      var all = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
      function isDg(d) { return d.kind === "dungeon" || /^dg-/.test(d.id); }   /* 던전메이커가 같은 저장소에 두는 문서 */
      GM.ed = {}; all.forEach(function (d) { if (isEd(d)) { try { GM.ed[d.id.slice(3)] = JSON.parse(d.j || "{}"); } catch (x) { } } });
      all = all.filter(function (d) { return !isEd(d); });
      if (window.WX_ENEMY && WX_ENEMY.edits) WX_ENEMY.edits(GM.ed);
      GM.dg = all.filter(isDg);
      if (window.WX_DG) WX_DG.sync(dgCtx());
      GM.gibo = all.filter(function (d) { return !isDg(d); }).sort(function (a, b) { return (a.no || 0) - (b.no || 0); });
      if (!s.metadata.fromCache) { GM.giboReady = true; clearTimeout(t); GM.err = ""; migrateGiboD(); addSeedGibo(); if (GM.npcReady) addSeedNpcs(); runWipe(); }
      redraw();
    }, function (err) { clearTimeout(t); GM.err = "기보 자료를 읽지 못했어요 (" + (err && err.code || "오류") + ")."; redraw(); });
    db.collection(COL_N).onSnapshot(function (s) {
      GM.npc = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }).sort(function (a, b) { return String(a.id).localeCompare(String(b.id)); });
      if (!s.metadata.fromCache) { GM.npcReady = true; migrateNpcOg(); addSeedNpcs(); runWipe(); }
      redraw();
    }, function () { GM.npcReady = true; redraw(); });
  }
  /* 기보 내력 프롬식으로 바꾸기(11-09, gibod.js): 서고를 처음 열 때 한 번 옮겨 적는다 */
  function migrateGiboD() {
    if (!DB || !window.WX_GIBO_D || GM.gdMig) return; GM.gdMig = true;
    var n0 = 0, V = window.WX_GIBO_DV || 1;
    GM.gibo.forEach(function (r) {
      var t = WX_GIBO_D[r.n];
      if (!t || (r.dv || 0) >= V) return;
      n0++; r.d = t; r.dv = V;
      DB.collection(COL_G).doc(r.id).update({ d: t, dv: V }).catch(function () { });
    });
    if (n0 && window.toast) toast("기보 " + n0 + "개의 내력을 새 글로 바꿨어요");
  }
  /* 옛 오의 6형태 폐지(11-08): 서고 NPC 시트의 옛 형태 오의를 새 형태로 옮겨 저장한다. 이름·지정특기는 그대로, 새 형태에 안 붙는 개조는 뗀다(rulefix.js WX_OG). 한 번만 돈다 */
  function migrateNpcOg() {
    if (!DB || !window.WX_OG || GM.ogMig) return; GM.ogMig = true;
    var n0 = 0;
    GM.npc.forEach(function (n) {
      if (!n.sheet) return;
      var str = typeof n.sheet === "string", c;
      try { c = str ? JSON.parse(n.sheet) : JSON.parse(JSON.stringify(n.sheet)); } catch (x) { return; }
      if (!c) return;
      var ch = false;
      if ((c.ougi || []).length) { var r = WX_OG.migrate(c.ougi, (c.group || "") + " " + (c.school || "") + " " + (n.g || "")); if (r.changed || (c.ogVer || 0) < (WX_OG.ver || 3)) { c.ougi = r.list; c.ogVer = WX_OG.ver || 3; ch = true; } }
      /* 무공 이름 바꾸기(11-08 2차): 익힌 무공 이름을 지금 이름으로 */
      if (window.WX_RENAME_MG && (c.mkVer || 0) < (window.WX_MK_VER || 0)) { var q = WX_RENAME_MG(c.mg, c.mkVer || 0); c.mg = q.list; c.mkVer = window.WX_MK_VER; ch = true; }
      if (!ch) return;
      n0++;
      DB.collection(COL_N).doc(n.id).update({ sheet: str ? JSON.stringify(c) : c }).catch(function () { });
    });
    if (n0 && window.toast) toast("서고 NPC " + n0 + "명의 시트를 새 오의 형태·무공 이름으로 옮겼어요");
  }
  /* GM 꾸러미(WX_NPC_ADD)의 NPC를 서고에 넣는다. 이름 바꾸기와, 같은 id·이름이 없는 것만 더하기. 한 번 넣은 뒤 지운 것은 다시 넣지 않는다 */
  var seedDone = false;
  function addSeedNpcs() {
    var A = window.WX_NPC_ADD; if (seedDone || !A || !DB || !GM.giboReady) return; seedDone = true;
    var mk = "wx-npc-add-" + (A.ver || 1) + "-" + KEY, done = {};
    try { done = JSON.parse(localStorage.getItem(mk) || "{}"); } catch (x) { }
    var col = DB.collection(COL_N), n0 = 0, gone = {};
    WIPE.forEach(function (W) { (W.npc || []).forEach(function (a) { gone[a[0]] = 1; }); });
    (A.rename || []).forEach(function (r) {
      GM.npc.forEach(function (n) { if (n.n === r.from) { col.doc(n.id).update(r.to).catch(function () { }); n0++; } });
    });
    (A.add || []).forEach(function (a) {
      if (done[a.id] || isGone(a.id)) return;
      done[a.id] = 1;
      if (GM.npc.some(function (n) { return n.id === a.id || (n.n === a.n && !gone[n.id]); })) return;   /* 곧 지울 옛 사람과 이름이 같은 것은 넣는다 */
      var d = JSON.parse(JSON.stringify(a)); delete d.id;
      col.doc(a.id).set(d).catch(function () { }); n0++;
    });
    (A.memo || []).forEach(function (m) {
      GM.npc.forEach(function (n) { if (n.n === m.n && (!m.id || n.id === m.id) && String(n.memo || "").indexOf(m.key) < 0) { col.doc(n.id).update({ memo: ((n.memo || "") + " " + m.add).trim() }).catch(function () { }); } });
    });
    /* 새로 지은 사람: id가 같고 판 번호(dv)가 낮은 시트만 한 번 통째로 바꾼다. 옛 시트는 gmbak에 옮겨 적는다 */
    var put = {}, n2 = 0;
    (A.put || []).forEach(function (m) {
      GM.npc.forEach(function (n) {
        if (n.id !== m.id || (n.dv || 0) >= (m.dv || 1)) return;
        put[n.id] = 1; n2++;
        var d = JSON.parse(JSON.stringify(m)); delete d.id;
        DB.collection("gmbak").doc("npc" + (m.dv || 1) + "-" + n.id).set(n).then(function () { return col.doc(n.id).set(d); }).catch(function () { });
      });
    });
    if (n2 && window.toast) toast("서고 NPC " + n2 + "명을 새로 지은 시트로 바꿨어요");
    /* 글 고치기: 옛 문구가 남아 있으면 새 문구로 바꾼다 */
    (A.fix || []).forEach(function (m) {
      GM.npc.forEach(function (n) { if (put[n.id]) return; var v = String(n[m.f] || ""); if (n.n === m.n && v.indexOf(m.from) >= 0 && (m.from.indexOf(m.to) >= 0 || v.indexOf(m.to) < 0)) { var u = {}; u[m.f] = n[m.f] = v.split(m.from).join(m.to); col.doc(n.id).update(u).catch(function () { }); } });
    });
    try { localStorage.setItem(mk, JSON.stringify(done)); } catch (x) { }
    if (n0 && window.toast) toast("강호사 NPC " + n0 + "명을 서고에 넣었어요");
  }
  /* 기보도 같은 방식: WX_GIBO_ADD.add(새 기보), memo(이미 있는 기보 메모에 한 줄 덧붙이기, key가 이미 들어 있으면 건너뜀) */
  var giboSeedDone = false;
  function addSeedGibo() {
    var A = window.WX_GIBO_ADD; if (giboSeedDone || !A || !DB) return; giboSeedDone = true;
    var mk = "wx-gibo-add-" + KEY, done = {};
    try { done = JSON.parse(localStorage.getItem(mk) || "{}"); } catch (x) { }
    var col = DB.collection(COL_G), n0 = 0, n1 = 0;
    (A.add || []).forEach(function (a) {
      if (done[a.id] || isGone(a.id)) return; done[a.id] = 1;
      if (GM.gibo.some(function (g) { return g.id === a.id || g.n === a.n; })) return;
      var d = JSON.parse(JSON.stringify(a)); delete d.id; col.doc(a.id).set(d).catch(function () { }); n0++;
    });
    (A.memo || []).forEach(function (m) {
      GM.gibo.forEach(function (g) { if (g.n === m.n && String(g.memo || "").indexOf(m.key) < 0) { col.doc(g.id).update({ memo: ((g.memo || "") + " " + m.add).trim() }).catch(function () { }); } });
    });
    /* 지운 기보: id와 이름이 모두 같은 것만, 원본을 gmbak에 옮겨 적은 뒤에 지운다 */
    (A.del || []).forEach(function (m) {
      GM.gibo.forEach(function (g) { if (g.id === m.id && g.n === m.n) { DB.collection("gmbak").doc("cut-" + g.id).set(g).then(function () { return col.doc(g.id).delete(); }).catch(function () { }); } });
    });
    /* 고쳐 쓴 기보: id와 이름이 같고 판 번호(dv)가 낮은 것만 한 번 덮는다. 그 뒤에 서고에서 손본 것은 건드리지 않는다 */
    (A.put || []).forEach(function (m) {
      GM.gibo.forEach(function (g) { if (g.id === m.id && g.n === m.n && (g.dv || 0) < m.set.dv) { col.doc(g.id).update(m.set).catch(function () { }); n1++; } });
    });
    /* 글 고치기: 필드에 옛 문구가 남아 있으면 새 문구로 바꾼다 */
    (A.fix || []).forEach(function (m) {
      GM.gibo.forEach(function (g) { var v = String(g[m.f] || ""); if (g.n === m.n && v.indexOf(m.from) >= 0 && (m.from.indexOf(m.to) >= 0 || v.indexOf(m.to) < 0)) { var u = {}; u[m.f] = g[m.f] = v.split(m.from).join(m.to); col.doc(g.id).update(u).catch(function () { }); } });
    });
    try { localStorage.setItem(mk, JSON.stringify(done)); } catch (x) { }
    if (n0 && window.toast) toast("기보 " + n0 + "개를 서고에 넣었어요");
    if (n1 && window.toast) toast("기보 " + n1 + "개의 글을 새로 고쳤어요");
  }
  /* 비밀번호를 확인하고 연다. 저장소에 기보가 하나라도 있으면 맞는 비밀번호다 */
  function tryKey(db, key) {
    return db.collection("gmg-" + key).limit(1).get().then(function (s) { return !s.empty; });
  }
  window.gmBoot = function (db) {
    window.WX_GM_DB = db;
    var k = OPEN_KEY || ssGet();
    if (db && !DB && mayOpen()) { gmStart(db, OPEN_KEY); if (onGm()) window.renderGM(); return; }
    if (LOCKED) { if (onGm()) window.renderGM(); return; }
    if (!k || DB || !db) { if (onGm() && !DB) window.renderGM(); return; }
    tryKey(db, k).then(function (ok) { if (ok) { gmStart(db, k); if (onGm()) window.renderGM(); } else ssSet(""); }).catch(function () { });
  };

  function onGm() { return /^#gm(\b|-|$)/.test(location.hash || ""); }
  function redraw() { if (onGm() && q("#gm-body")) { if (!q("#gm-list")) drawBody(); else { drawTabs(); drawList(); } } }

  window.renderGM = function () {
    var view = q("#view");
    if (!DB && mayOpen() && window.WX_GM_DB) gmStart(window.WX_GM_DB, OPEN_KEY);
    if (!DB && LOCKED && !IS_OWNER) {
      view.innerHTML = '<div class="empty gm-lock"><h2>GM 서고<span class="han">書庫</span></h2><p>GM 전용 서고예요. 주인장만 열 수 있어요.</p><p><a href="#home">산문으로 돌아가기</a></p></div>';
      return;
    }
    if (!DB) {
      view.innerHTML = '<div class="empty gm-lock"><h2>GM 서고<span class="han">書庫</span></h2><p class="hint">서고를 여는 중…</p><p class="hint">오래 걸리면 주인장 계정으로 로그인했는지 확인해 주세요.</p><p><a href="#home">산문으로 돌아가기</a></p></div>';
      return;
    }
    if (!DB) {
      var db = window.WX_GM_DB;
      view.innerHTML = '<div class="empty gm-lock"><h2>GM 서고<span class="han">書庫</span></h2><p>GM 비밀번호를 넣으면 열립니다.</p>' +
        (db ? '<form id="gm-pw" class="gm-pw"><label for="gm-pw-in">비밀번호</label><input id="gm-pw-in" type="password" inputmode="numeric" autocomplete="current-password" required><button type="submit" class="btn small">열기</button></form><p class="hint" id="gm-pw-msg" aria-live="polite"></p>'
          : '<p class="hint">서고 자료를 불러오려면 주인장 계정으로 로그인해야 해요.</p>') +
        '<p><a href="#home">산문으로 돌아가기</a></p></div>';
      var f = q("#gm-pw");
      if (f) f.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var inp = q("#gm-pw-in"), msg = q("#gm-pw-msg"), btn = q("button", f), pw = inp.value.trim();
        if (!pw) { msg.textContent = "비밀번호를 넣어 주세요."; return; }
        btn.disabled = true; msg.textContent = "확인하는 중…";
        sha(SALT + pw).then(function (h) {
          var key = h.slice(0, 24);
          return tryKey(db, key).then(function (ok) {
            if (!ok) { msg.textContent = "비밀번호가 맞지 않아요."; btn.disabled = false; inp.select(); return; }
            ssSet(key); gmStart(db, key); window.renderGM();
          });
        }).catch(function (err) { msg.textContent = "열지 못했어요 (" + (err && err.code || "연결 오류") + "). 잠시 뒤 다시 해 보세요."; btn.disabled = false; });
      });
      if (q("#gm-pw-in")) q("#gm-pw-in").focus();
      return;
    }
    view.innerHTML = '<header class="view-head"><h1>GM 서고<span class="han">書庫</span></h1><p>기보의 자리와 상태, NPC, 던전을 관리합니다. 서고를 연 브라우저 탭에서는 강호도의 구역을 누르면 그곳에 둔 기보와 NPC도 함께 보입니다. </p></header>' +
      '<nav class="subtabs gm-tabs" id="gm-tabs" aria-label="GM 서고 분류"></nav>' + packNote() + '<div id="gm-body"></div>';
    if (q("#gm-lockbtn")) q("#gm-lockbtn").onclick = function () { ssSet(""); location.reload(); };
    q("#gm-tabs").addEventListener("click", function (ev) { var a = ev.target.closest("[data-tab]"); if (!a) return; ev.preventDefault(); GM.tab = a.dataset.tab; GM.open = ""; drawBody(); });
    var body = q("#gm-body");
    body.addEventListener("input", function (ev) { var f = ev.target.closest("[data-gf]"); if (f) { GM.f[f.dataset.gf] = f.value; if (f.dataset.gf === "nbig") { GM.f.nsub = ""; drawBody(); return; } drawList(); } });
    body.addEventListener("change", function (ev) {
      var t = ev.target;
      if (t.id === "gm-world") { GM.world = t.value; drawBody(); return; }
      if (GM.tab === "dungeon" && window.WX_DG && WX_DG.onChange(ev)) return;
      if (t.matches("[data-gf]")) { GM.f[t.dataset.gf] = t.value; drawList(); }
      if (t.matches("select[data-ed='map']")) { var form = t.closest("form"); var zs = q("select[data-ed='zone']", form); zs.innerHTML = zoneOpts(t.value, ""); }
    });
    body.addEventListener("click", onClick);
    body.addEventListener("submit", onSubmit);
    drawBody();
  };

  function drawTabs() {
    var tabs = q("#gm-tabs"); if (!tabs) return;
    var dgCount = maps().reduce(function (n, m) { return n + m.zones.filter(function (z) { return z.dg; }).length; }, 0);
    tabs.innerHTML = [["gibo", "기보", GM.gibo.filter(function (r) { return !isPrize(r); }).length], ["prize", "프라이즈", GM.gibo.filter(isPrize).length], ["npc", "NPC", GM.npc.length], ["dungeon", "던전", dgCount]].concat(window.WX_ENEMY ? [["enemy", "에너미", window.WX_ENEMY.count(GM)]] : []).concat((window.WX_GM_WORLD || []).length ? [["world", "세계관", worldList().length]] : []).map(function (t) {
      return '<a href="#gm" data-tab="' + t[0] + '"' + (GM.tab === t[0] ? ' aria-current="page"' : "") + ">" + t[1] + " <small>" + t[2] + "</small></a>";
    }).join("");
  }
  /* 세계관(GM): 글은 꾸러미(WX_GM_WORLD=[{k,md}])에만 있다. 이 파일에는 글을 적지 않는다 */
  function worldList() {
    var W = (window.WX_GM_WORLD || []).map(function (x) { var k = "w-" + edKey(x.k), o = GM.ed && GM.ed[k]; return o ? { k: o.k, md: o.md, id: k, base: x, del: o.del } : { k: x.k, md: x.md, id: k, base: x }; });
    Object.keys(GM.ed || {}).forEach(function (k) { var o = GM.ed[k]; if (/^w-/.test(k) && o.add) W.push({ k: o.k, md: o.md, id: k, add: true, del: o.del }); });
    return W.filter(function (x) { return !x.del; });
  }
  function worldView() {
    var W = worldList(), cut = Object.keys(GM.ed || {}).filter(function (k) { return /^w-/.test(k) && GM.ed[k].del; }); if (!W.length) return '<p class="hint">꾸러미에 세계관 글이 없어요.</p>';
    var c = W.filter(function (x) { return x.id === GM.world; })[0] || W[0], ed = GM.wed === c.id, old = !!(GM.ed && GM.ed[c.id]);
    return '<div class="rules"><nav class="toc" aria-label="GM 세계관 목차">' + W.map(function (x) { return '<div class="toc-page' + (x === c ? " on" : "") + '"><a href="#gm" data-act="world" data-id="' + e(x.id) + '"' + (x === c ? ' aria-current="page"' : "") + ">" + e(x.k) + "</a></div>"; }).join("") + '<p><button type="button" class="btn small" data-act="w-add">글 추가</button></p></nav><div style="min-width:0">' +
      '<select class="toc-select" id="gm-world" aria-label="다른 글로 가기">' + W.map(function (x) { return '<option value="' + e(x.id) + '"' + (x === c ? " selected" : "") + ">" + e(x.k) + "</option>"; }).join("") + "</select>" +
      (ed ? '<form class="gm-wed" data-id="' + e(c.id) + '"><div class="field"><label for="wed-k">제목</label><input id="wed-k" value="' + e(c.k) + '"></div><div class="field"><label for="wed-md">글 (마크다운)</label><textarea id="wed-md" rows="28" spellcheck="false">' + e(c.md) + '</textarea></div><div class="gm-actions"><button type="submit" class="btn small primary">저장</button><button type="button" class="btn small" data-act="w-cancel">그만두기</button>' +
        (old && !c.add ? '<button type="button" class="btn small" data-act="w-back" data-id="' + e(c.id) + '">처음 글로 되돌리기</button>' : "") + '<button type="button" class="btn small gm-del" data-act="w-del" data-id="' + e(c.id) + '">이 글 빼기</button><span class="gm-saved" aria-live="polite"></span></div></form>'
        : '<header class="page-head"><h1>' + e(c.k) + '</h1><p><button type="button" class="btn small" data-act="w-edit" data-id="' + e(c.id) + '">고치기</button>' + (old ? ' <small class="gm-st">고친 글</small>' : "") + (cut.length ? ' <button type="button" class="btn small" data-act="w-restore">뺀 글 ' + cut.length + "개 되살리기</button>" : "") + '</p></header><article class="lore-doc">' + WX_LOREKIT.md(c.md) + "</article>") + "</div></div>";
  }
  function drawBody() {
    if (!q("#gm-tabs")) return;
    drawTabs();
    var body = q("#gm-body");
    var msg = GM.err ? '<p class="hint gm-err">' + e(GM.err) + "</p>" : !GM.giboReady && !GM.gibo.length ? '<p class="hint">불러오는 중…</p>' : "";
    if (GM.tab === "gibo") body.innerHTML = msg + giboFilters() + '<p><button type="button" class="btn small" data-act="gibo-add">기보 추가</button></p><div id="gm-list"></div>';
    else if (GM.tab === "prize") body.innerHTML = msg + prizeFilters() + '<p><button type="button" class="btn small" data-act="gibo-add">프라이즈 추가</button></p><div id="gm-list"></div>';
    else if (GM.tab === "npc") body.innerHTML = msg + '<div class="gm-bar"><div class="field"><label for="gm-nq">찾기</label><input id="gm-nq" type="search" data-gf="nq" value="' + e(GM.f.nq || "") + '" placeholder="이름·소속·역할"></div>' + npcFilters() + '<button type="button" class="btn small" data-act="npc-add">NPC 추가</button></div><div id="gm-list"></div>';
    else if (GM.tab === "world") { body.innerHTML = worldView(); [].forEach.call(body.querySelectorAll(".lore-doc"), function (d) { WX_LOREKIT.wrap(d); WX_LOREKIT.decorate(d); }); return; }
    else if (GM.tab === "enemy") body.innerHTML = msg + '<div id="gm-list"></div>';
    else body.innerHTML = msg + dgFilters() + '<p class="hint">던전은 구역도에 지정된 곳이에요. 보상은 기보 탭에서 그 던전 구역에 기보를 두면 여기 함께 나와요.' + (window.WX_DG ? " '던전 짜기'를 누르면 층과 구역을 짜고 고칩니다. 고친 뒤에는 꼭 '저장'을 누르세요." : "") + '</p><div id="gm-list"></div>';
    drawList();
  }

  function uniq(a) { var o = []; a.forEach(function (v) { if (v && o.indexOf(v) < 0) o.push(v); }); return o; }
  function sel(id, gf, label, list, cur) {
    return '<div class="field"><label for="' + id + '">' + label + '</label><select id="' + id + '" data-gf="' + gf + '"><option value="">전체</option>' +
      list.map(function (v) { return "<option" + (v === cur ? " selected" : "") + ">" + e(v) + "</option>"; }).join("") + "</select></div>";
  }
  function isPrize(r) { return r.cat === "프라이즈" || r.cat === "단서"; }
  function giboFilters() {
    var G = GM.gibo.filter(function (r) { return !isPrize(r); });
    return '<div class="gm-bar"><div class="field"><label for="gm-q">찾기</label><input id="gm-q" type="search" data-gf="q" value="' + e(GM.f.q || "") + '" placeholder="이름·효과·자리"></div>' +
      sel("gm-cat", "cat", "분류", uniq(G.map(function (r) { return r.cat; })), GM.f.cat) +
      sel("gm-src", "src", "획득처", uniq(G.map(function (r) { return r.src; })), GM.f.src) +
      sel("gm-st", "st", "상태", STATUS, GM.f.st) +
      sel("gm-gp", "gp", "자리", uniq(giboSorted(G).map(function (x) { return x.p.name; })), GM.f.gp) + "</div>";
  }
  /* ── 프라이즈 탭 (11-23): 프라이즈·단서를 이야기별로 ── */
  function storyOf(r) { return r.story || "이야기 미정"; }
  function prizeFilters() {
    var P = GM.gibo.filter(isPrize);
    return '<div class="gm-bar"><div class="field"><label for="gm-pq">찾기</label><input id="gm-pq" type="search" data-gf="pq" value="' + e(GM.f.pq || "") + '" placeholder="이름·효과·비밀·자리"></div>' +
      sel("gm-pst", "pstory", "이야기", uniq(P.map(storyOf)).sort(), GM.f.pstory) +
      sel("gm-pk", "pk", "종류", ["프라이즈", "단서"], GM.f.pk) +
      sel("gm-pss", "pst", "상태", STATUS, GM.f.pst) +
      sel("gm-pgp", "pgp", "자리", uniq(P.map(function (r) { return giboPlace(r).name; })), GM.f.pgp) + "</div>" +
      '<p class="hint gm-prize-rule"><b>프라이즈</b>: 비밀이 붙은 물건. 가진 자만 그 비밀을 안다(GM이 쪽지로 건넨다). 정보 판정으로는 알 수 없고 건네받거나 빼앗아야 한다. 전투에서 가진 자가 쓰러지면 그 칸에 떨어지고, 인접한 캐릭터가 행동 없이 줍는다. <b>단서</b>: 구역에 박힌 비석·석각·벽·서가. 옮길 수 없고, 그 구역에서 지정 특기 판정에 성공하면 비밀을 얻는다. 탁본·사본을 뜨면(《예술》) 같은 비밀의 프라이즈가 된다.</p>';
  }
  function prizeList() {
    var f = GM.f, t = (f.pq || "").trim();
    var rows = GM.gibo.filter(function (r) {
      return isPrize(r) && (!f.pstory || storyOf(r) === f.pstory) && (!f.pk || r.cat === f.pk) && (!f.pst || (r.status || "미정") === f.pst) && (!f.pgp || giboPlace(r).name === f.pgp) &&
        (!t || (r.n + " " + r.e + " " + whereText(r) + " " + (r.memo || "") + " " + storyOf(r)).indexOf(t) >= 0);
    });
    if (!rows.length) return '<p class="hint">' + (GM.gibo.some(isPrize) ? "조건에 맞는 프라이즈가 없어요." : "아직 프라이즈가 없어요.") + "</p>";
    rows.sort(function (a, b) { return storyOf(a).localeCompare(storyOf(b)) || (a.cat === b.cat ? 0 : a.cat === "프라이즈" ? -1 : 1) || (a.no || 0) - (b.no || 0); });
    var prev = null;
    return '<p class="count">' + rows.length + "개 · 이야기 → 종류 순</p>" + '<div class="gm-rows">' + rows.map(function (r) {
      var open = GM.open === "g:" + r.id, key = [storyOf(r), r.cat], hd = heads(prev, key, ["h3", "h4"]); prev = key;
      return hd + '<article class="gm-row' + (open ? " open" : "") + '"><button type="button" class="gm-head" data-act="open" data-id="g:' + r.id + '" aria-expanded="' + open + '">' +
        '<b>' + e(r.n) + "</b>" + '<span class="gm-meta">' + e(r.cat) + " · " + e(r.src) + "</span>" +
        '<span class="gm-where">' + e(whereText(r)) + "</span>" + '<span class="gm-st st-' + e(r.status || "미정") + '">' + e(r.status || "미정") + "</span></button>" +
        (open ? giboEditor(r) : "") + "</article>";
    }).join("") + "</div>";
  }


  /* ── 목록 정리 순서 (11-18): NPC 대분류-소분류-경지, 기보 상태-위치-유형 ── */
  var SORT_LV = ["현경", "화경", "절정", "일류", "이류", "삼류"];
  function lvRank(v) { var i = SORT_LV.indexOf(v); return i < 0 ? 99 : i; }
  var SECTS = [["오대문파", ["무당파", "소림사", "곤륜파", "화산파", "개방"]], ["오대세가", ["남궁세가", "사천당가", "제갈세가", "하북팽가", "산동악가"]],
    ["정사지간", ["무림맹", "상회", "표국", "낭인", "금의위/동창"]], ["사도오천", ["패검종", "암야전", "군마녹림", "장강수로채", "흑상"]],
    ["천마신교", ["교주궁", "병마령", "비연각", "요왕장", "혈교"]], ["세외", ["북해빙궁", "포달랍궁", "동영", "서역", "천축", "해동", "북원"]],
    ["실전문파", ["아미파", "청성파", "공동파", "점창파", "종남파", "창랑회", "의살문", "하생회", "무적여가"]]];
  var GRP_ORDER = SECTS.map(function (s) { return s[0]; }).concat(["그 밖"]);
  function sectOf(g) {
    g = String(g || "").trim();
    for (var i = 0; i < SECTS.length; i++) {
      if (g === SECTS[i][0]) return { big: SECTS[i][0], sub: g, si: -1 };
      var j = SECTS[i][1].indexOf(g); if (j >= 0) return { big: SECTS[i][0], sub: g, si: j };
    }
    return { big: "그 밖", sub: g || "소속 없음", si: 999 };
  }
  function npcSorted(rows) {
    return rows.map(function (n) { var s = sectOf(n.g); return { n: n, s: s }; }).sort(function (a, b) {
      return GRP_ORDER.indexOf(a.s.big) - GRP_ORDER.indexOf(b.s.big) || a.s.si - b.s.si || (a.s.si === 999 ? a.s.sub.localeCompare(b.s.sub) : 0) ||
        lvRank(a.n.lv) - lvRank(b.n.lv) || String(a.n.n || "").localeCompare(String(b.n.n || ""));
    });
  }
  var ST_ORDER = ["배치", "보유", "발견", "공개", "미정"], ST_LABEL = { "보유": "보유(소지)" };
  var CAT_ORDER = ["병기", "기보", "서책", "단약", "재료", "프라이즈", "단서"];
  var KIND_ORDER = ["지역", "문파", "명승", "세외"];
  function giboPlace(r) {
    var m = r.map ? mapById(r.map) : null;
    if (!m && r.holder) { var n = npcById(r.holder); if (n && n.map) m = mapById(n.map); if (!m) return { k: 8, name: "떠도는 소지자" }; }
    if (m) return { k: KIND_ORDER.indexOf(kindOf(m)), name: m.name };
    return { k: 9, name: r.pool ? "던전 묶음" : "자리 미정" };
  }
  function giboSorted(rows) {
    return rows.map(function (r) { return { r: r, st: r.status || "미정", p: giboPlace(r) }; }).sort(function (a, b) {
      var ca = CAT_ORDER.indexOf(a.r.cat), cb = CAT_ORDER.indexOf(b.r.cat);
      return ST_ORDER.indexOf(a.st) - ST_ORDER.indexOf(b.st) || a.p.k - b.p.k || a.p.name.localeCompare(b.p.name) ||
        (ca < 0 ? 99 : ca) - (cb < 0 ? 99 : cb) || (a.r.no || 0) - (b.r.no || 0);
    });
  }
  function heads(prev, cur, tags) {   /* 바뀐 단계부터 머리말을 단다 */
    var h = "", ch = false;
    for (var i = 0; i < cur.length; i++) { if (ch || !prev || prev[i] !== cur[i]) { ch = true; if (cur[i] != null) h += "<" + tags[i] + ' class="gm-grp gm-grp' + i + '">' + e(cur[i]) + "</" + tags[i] + ">"; } }
    return h;
  }
  function drawList() {
    var box = q("#gm-list"); if (!box) return;
    if (GM.tab === "gibo") box.innerHTML = giboList();
    else if (GM.tab === "prize") box.innerHTML = prizeList();
    else if (GM.tab === "npc") box.innerHTML = npcList();
    else if (GM.tab === "enemy") { if (window.WX_ENEMY) WX_ENEMY.draw(box, { DB: DB, COL_N: COL_N, GM: GM, saveEd: saveEd, dropEd: dropEd, go: function (tab, id) { GM.tab = tab; GM.open = id; drawBody(); } }); }
    else box.innerHTML = dungeonList();
  }

  function giboList() {
    var f = GM.f, t = (f.q || "").trim();
    var rows = GM.gibo.filter(function (r) {
      return !isPrize(r) && (!f.cat || r.cat === f.cat) && (!f.src || r.src === f.src) && (!f.st || (r.status || "미정") === f.st) && (!f.gp || giboPlace(r).name === f.gp) &&
        (!t || (r.n + " " + r.e + " " + whereText(r) + " " + (r.memo || "")).indexOf(t) >= 0);
    });
    if (!rows.length) return '<p class="hint">' + (GM.gibo.some(function (r) { return !isPrize(r); }) ? "조건에 맞는 기보가 없어요." : "아직 등록된 기보가 없어요.") + "</p>";
    var prevG = null;
    return '<p class="count">' + rows.length + "개 · 상태 → 자리 → 분류 순</p>" + '<div class="gm-rows">' + giboSorted(rows).map(function (x) {
      var r = x.r, open = GM.open === "g:" + r.id, key = [ST_LABEL[x.st] || x.st, x.p.name, r.cat || "분류 없음"], hd = heads(prevG, key, ["h3", "h4", "h5"]); prevG = key;
      return hd + '<article class="gm-row' + (open ? " open" : "") + '"><button type="button" class="gm-head" data-act="open" data-id="g:' + r.id + '" aria-expanded="' + open + '">' +
        '<b>' + e(r.n) + "</b>" + '<span class="gm-meta">' + e(r.cat) + " · " + e(r.src) + "</span>" +
        '<span class="gm-where">' + e(whereText(r)) + "</span>" + '<span class="gm-st st-' + e(r.status || "미정") + '">' + e(r.status || "미정") + "</span></button>" +
        (open ? giboEditor(r) : "") + "</article>";
    }).join("") + "</div>";
  }

  function mapOpts(cur) {
    var groups = {}; maps().forEach(function (m) { (groups[kindOf(m)] = groups[kindOf(m)] || []).push(m); });
    return '<option value="">정하지 않음</option>' + ["지역", "문파", "명승", "세외"].map(function (k) {
      return groups[k] ? '<optgroup label="' + k + '">' + groups[k].map(function (m) { return '<option value="' + e(m.id) + '"' + (m.id === cur ? " selected" : "") + ">" + e(m.name) + "</option>"; }).join("") + "</optgroup>" : "";
    }).join("");
  }
  function zoneOpts(mapId, cur) {
    var m = mapById(mapId); if (!m) return '<option value="">—</option>';
    return '<option value="">지역 전체</option>' + m.zones.filter(function (z) { return !z.out; }).map(function (z) {
      return '<option value="' + e(z.id) + '"' + (z.id === cur ? " selected" : "") + ">" + e(z.n) + (z.dg ? " (던전)" : "") + "</option>";
    }).join("");
  }
  function npcOpts(cur) {
    return '<option value="">없음</option>' + GM.npc.map(function (n) { return '<option value="' + e(n.id) + '"' + (n.id === cur ? " selected" : "") + ">" + e(n.n) + (n.g ? " · " + e(n.g) : "") + "</option>"; }).join("");
  }
  function rowsOf(t, min) { t = String(t || ""); return Math.min(22, Math.max(min, t.split("\n").reduce(function (n, l) { return n + Math.max(1, Math.ceil(l.length / 60)); }, 0) + 1)); }
  function giboEditor(r) {
    var m = mapById(r.map);
    return '<form class="gm-ed" data-kind="gibo" data-id="' + e(r.id) + '">' +
      '<div class="gm-grid">' +
      '<div class="field"><label for="ed-n">이름</label><input id="ed-n" data-ed="n" value="' + e(r.n || "") + '"></div>' +
      '<div class="field"><label for="ed-cat">분류</label><select id="ed-cat" data-ed="cat">' + uniq(CAT_ORDER.concat(GM.gibo.map(function (x) { return x.cat; }))).map(function (v) { return "<option" + (v === r.cat ? " selected" : "") + ">" + e(v) + "</option>"; }).join("") + "</select></div>" +
      '<div class="field"><label for="ed-src">획득처</label><input id="ed-src" data-ed="src" list="ed-srcs" value="' + e(r.src || "") + '"><datalist id="ed-srcs">' + uniq(GM.gibo.map(function (x) { return x.src; })).map(function (v) { return '<option value="' + e(v) + '">'; }).join("") + "</datalist></div>" +
      '<div class="field wide"><label for="ed-e">효과</label><textarea id="ed-e" class="grow" data-ed="e" rows="' + rowsOf(r.e, 2) + '">' + e(r.e || "") + "</textarea></div>" +
      '<div class="field wide"><label for="ed-d">내력</label><textarea id="ed-d" class="grow" data-ed="d" rows="' + rowsOf(r.d, 3) + '">' + e(r.d || "") + "</textarea></div>" +
      '<div class="field"><label for="ed-st">상태</label><select id="ed-st" data-ed="status">' + STATUS.map(function (s) { return "<option" + (s === (r.status || "미정") ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select></div>" +
      '<div class="field"><label for="ed-map">지도</label><select id="ed-map" data-ed="map">' + mapOpts(r.map) + "</select></div>" +
      '<div class="field"><label for="ed-zone">구역</label><select id="ed-zone" data-ed="zone">' + zoneOpts(r.map, r.zone) + "</select></div>" +
      '<div class="field"><label for="ed-holder">소지 NPC</label><select id="ed-holder" data-ed="holder">' + npcOpts(r.holder) + "</select></div>" +
      '<div class="field"><label for="ed-pool">던전 묶음</label><input id="ed-pool" data-ed="pool" value="' + e(r.pool || "") + '" placeholder="예: 고분"></div>' +
      (isPrize(r) ? '<div class="field"><label for="ed-story">이야기</label><input id="ed-story" data-ed="story" value="' + e(r.story || "") + '" placeholder="예: 이야기 이름"></div>' : "") +
      '<div class="field wide"><label for="ed-memo">메모</label><textarea id="ed-memo" data-ed="memo" rows="2" placeholder="단서, 지키는 자, 얻는 조건">' + e(r.memo || "") + "</textarea></div>" +
      "</div>" +
      '<div class="gm-actions"><button type="submit" class="btn small">저장</button>' + (m ? '<a class="btn small" href="' + mapHref(m) + '">강호도에서 보기</a>' : "") + '<button type="button" class="btn small gm-del" data-act="gibo-del" data-id="' + e(r.id) + '">삭제</button><span class="gm-saved" aria-live="polite">' + (GM.saved === r.id ? "저장했어요" : "") + '</span></div></form>';
  }

  /* 에너미 목록에서 옮겨 온 NPC는 제 그림이 없으면 목록의 그림을 쓴다 */
  function artId(n) { return n.enemy && n.enemy.cat && !(window.WX_ART && WX_ART.has(n.id)) ? n.enemy.cat : n.id; }
  function npcList() {
    var t = (GM.f.nq || "").trim();
    var F = GM.f, rows = GM.npc.filter(function (n) {
      var sc = sectOf(n.g), m = mapById(n.map);
      return (!t || (n.n + " " + (n.g || "") + " " + (n.role || "")).indexOf(t) >= 0) && (!F.nbig || sc.big === F.nbig) && (!F.nsub || sc.sub === F.nsub) &&
        (!F.nlv || (n.lv || "경지 미정") === F.nlv) && (!F.ngr || (n.grade || "등급 없음") === F.ngr) && (!F.nmap || (m ? kindOf(m) : "떠돎") === F.nmap) && (!F.nsh || (F.nsh === "있음") === !!n.sheet);
    });
    if (!rows.length) return '<p class="hint">' + (GM.npc.length ? "조건에 맞는 NPC가 없어요." : "아직 등록된 NPC가 없어요. NPC 추가를 눌러 만드세요.") + "</p>";
    var prevN = null;
    return '<p class="count">' + rows.length + "명 · 대분류 → 소속 → 경지 순</p>" + '<div class="gm-rows">' + npcSorted(rows).map(function (x) {
      var n = x.n, open = GM.open === "n:" + n.id, m = mapById(n.map), key = [x.s.big, x.s.sub, n.lv || "경지 미정"], hd = heads(prevN, key, ["h3", "h4", "h5"]); prevN = key;
      var held = GM.gibo.filter(function (r) { return r.holder === n.id; }).map(function (r) { return r.n; });
      return hd + '<article class="gm-row' + (open ? " open" : "") + '"><button type="button" class="gm-head art" data-act="open" data-id="n:' + n.id + '" aria-expanded="' + open + '">' +
        (window.WX_ART ? WX_ART.pic(artId(n), n.n, "s in") : "<span></span>") + "<b>" + e(n.n || "(이름 없음)") + "</b>" + '<span class="gm-meta">' + e(n.g || "") + (n.role ? " · " + e(n.role) : "") + (n.lv || n.grade ? ' <small class="gm-st">' + e([n.lv, n.grade].filter(Boolean).join(" ")) + (n.sheet ? " · 시트" : "") + "</small>" : "") + "</span>" +
        '<span class="gm-where">' + e(m ? m.name + (n.zone ? " · " + zoneName(m, n.zone) : "") : "떠돎") + "</span>" +
        '<span class="gm-st">' + (held.length ? e(held.join(" · ")) : "") + "</span></button>" + (open ? npcEditor(n) : "") + "</article>";
    }).join("") + "</div>";
  }
  /* ── NPC·에너미 시트 (룰북 '에너미'의 등급·위협도) ── */
  var GRADES = ["", "졸개", "무인", "두목", "이물"];
  var LV = ["삼류", "이류", "일류", "절정", "화경", "현경"];
  function threat(n) {
    var i = LV.indexOf(n.lv), base = i < 0 ? 0 : i + 1;
    if (n.grade === "졸개") return 0.5;
    if (n.grade === "무인") return base;
    if (n.grade === "두목") return base + 2;
    if (n.grade === "이물") return base + (Number(n.hp) >= 6 ? 1 : 0);
    return 0;
  }
  function sel2(id, k, list, cur, none) { return '<select id="' + id + '" data-ed="' + k + '">' + (none ? '<option value="">' + none + "</option>" : "") + list.filter(Boolean).map(function (v) { return "<option" + (v === cur ? " selected" : "") + ">" + e(v) + "</option>"; }).join("") + "</select>"; }
  function sheetStr(n) { return !n.sheet ? "" : typeof n.sheet === "string" ? n.sheet : JSON.stringify(n.sheet); }
  function sheetOf(n) {
    var c = null;
    try { c = !n.sheet ? null : typeof n.sheet === "string" ? JSON.parse(n.sheet) : JSON.parse(JSON.stringify(n.sheet)); } catch (x) { c = null; }
    if (c && !c.name) c.name = n.n || "";
    if (c && window.WX_NPC && WX_NPC.autoAtk) WX_NPC.autoAtk(c);
    return c;
  }
  /* 전투 시뮬에 NPC 시트를 건넨다(서고를 연 사람만) */
  window.WX_GM_NPCS = function () { return !DB ? [] : GM.npc.map(function (n) { return { id: n.id, n: n.n, lv: n.lv, grade: n.grade, art: artId(n), c: sheetOf(n) }; }).filter(function (x) { return x.c; }); };
  function guessSchool(g) {
    var G = window.WX_NPC && WX_NPC.groups; if (!G || !g) return {};
    for (var k in G) { if (k === g) return { group: k }; for (var s in G[k].schools) if (s === g || s.indexOf(g) >= 0 || g.indexOf(s) >= 0) return { group: k, school: s }; }
    return {};
  }
  function npcEditor(n) {
    var m = mapById(n.map), sh = sheetOf(n), N = window.WX_NPC, t = threat(n);
    return '<form class="gm-ed" data-kind="npc" data-id="' + e(n.id) + '">' + (window.WX_ART ? '<div class="gm-arts">' + WX_ART.pic(artId(n), n.n, "l") + '<span class="gm-tkp" data-art="' + e(artId(n)) + '" data-ak="t" data-alt="토큰"></span><button type="button" class="btn small" data-artopen="' + e(artId(n)) + '" data-nm="' + e(n.n || "") + '">전신 보기·그림 바꾸기</button></div>' : "") + '<div class="gm-grid">' +
      '<div class="field"><label for="ed-n">이름</label><input id="ed-n" data-ed="n" value="' + e(n.n || "") + '"></div>' +
      '<div class="field"><label for="ed-g">소속</label><input id="ed-g" data-ed="g" value="' + e(n.g || "") + '"></div>' +
      '<div class="field"><label for="ed-role">역할</label><input id="ed-role" data-ed="role" value="' + e(n.role || "") + '"></div>' +
      '<div class="field"><label for="ed-map">지도</label><select id="ed-map" data-ed="map">' + mapOpts(n.map) + "</select></div>" +
      '<div class="field"><label for="ed-zone">구역</label><select id="ed-zone" data-ed="zone">' + zoneOpts(n.map, n.zone) + "</select></div>" +
      '<div class="field"><label for="ed-grade">등급</label>' + sel2("ed-grade", "grade", GRADES, n.grade, "정하지 않음") + "</div>" +
      '<div class="field"><label for="ed-lv">경지</label>' + sel2("ed-lv", "lv", LV, n.lv, "정하지 않음") + "</div>" +
      '<div class="field"><label for="ed-hp">추가 생명력 / 이물 생명력</label><input id="ed-hp" data-ed="hp" inputmode="numeric" value="' + e(n.hp || "") + '" placeholder="두목은 PC 수"></div>' +
      '<div class="field"><label for="ed-tn">고정 목표치 (졸개·이물)</label><input id="ed-tn" data-ed="tn" inputmode="numeric" value="' + e(n.tn || "") + '" placeholder="졸개 8·7·6 / 이물 6"></div>' +
      '<div class="field wide"><label for="ed-home">거처</label><input id="ed-home" data-ed="home" value="' + e(n.home || "") + '" placeholder="PC가 거처를 알아내면 공개할 내용"></div>' +
      '<div class="field wide"><label for="ed-secret">비밀</label><textarea id="ed-secret" class="grow" data-ed="secret" rows="2" placeholder="PC가 비밀을 알아내면 공개할 내용">' + e(n.secret || "") + "</textarea></div>" +
      '<div class="field wide"><label for="ed-loot">전과</label><input id="ed-loot" data-ed="loot" value="' + e(n.loot || "") + '" placeholder="쓰러뜨리면 얻는 것: 보급품·엽전·기보·경험치"></div>' +
      '<div class="field wide"><label for="ed-memo">메모</label><textarea id="ed-memo" class="grow" data-ed="memo" rows="' + Math.min(22, Math.max(3, Math.ceil(String(n.memo || "").length / 60))) + '" placeholder="성격, 목적, 관계, 진상">' + e(n.memo || "") + "</textarea></div>" +
      '<input type="hidden" data-ed="sheet" value="' + e(sheetStr(n)) + '">' +
      '</div>' + (window.WX_ENEMY && WX_ENEMY.fields ? (n.enemy ? WX_ENEMY.fields(n.enemy) : '<p><button type="button" class="btn small" data-act="npc-en" data-id="' + e(n.id) + '">고유 효과·이능 붙이기</button></p>') : "") + '<p class="hint">위협도 ' + (t ? "<b>" + t + "</b>" : "—") + " · 소지 기보는 기보 탭에서 \"소지 NPC\"로 정해요.</p>" +
      '<div class="gm-sheet"><div class="gm-sheet-h"><span class="lbl">무공 시트 (무인·두목)</span>' +
      (N ? '<button type="button" class="btn small" data-act="npc-roll" data-id="' + e(n.id) + '">주사위로 만들기</button>' : "") +
      '<button type="button" class="btn small" data-act="npc-paste" data-id="' + e(n.id) + '">인물지 코드 붙여넣기</button>' +
      (sh && N ? '<button type="button" class="btn small" data-act="npc-open" data-id="' + e(n.id) + '">인물지에서 고치기</button><button type="button" class="btn small" data-act="npc-ccf" data-id="' + e(n.id) + '">코코포리아 말 복사</button><button type="button" class="btn small gm-del" data-act="npc-unsheet" data-id="' + e(n.id) + '">시트 지우기</button>' : "") + "</div>" +
      '<div class="io" data-paste="' + e(n.id) + '" hidden><textarea aria-label="인물지 캐릭터 코드" placeholder="인물지에서 \'캐릭터 코드 복사\'로 복사한 코드를 붙여넣으세요"></textarea><div><button type="button" class="btn small primary" data-act="npc-paste-ok" data-id="' + e(n.id) + '">넣기</button></div></div>' +
      (sh && N ? '<div class="sheet gm-npc-sheet">' + N.head(sh) + N.body(sh) + "</div>" : '<p class="hint">인물지와 같은 시트를 붙일 수 있어요. 경지·소속에 맞춰 주사위로 만들거나, 인물지에서 만든 캐릭터 코드를 붙여넣으세요. 고친 뒤에는 저장을 누르세요.</p>') + "</div>" +
      '<div class="gm-actions"><button type="submit" class="btn small">저장</button>' + (m ? '<a class="btn small" href="' + mapHref(m) + '">강호도에서 보기</a>' : "") +
      '<button type="button" class="btn small gm-del" data-act="npc-del" data-id="' + e(n.id) + '">삭제</button><span class="gm-saved" aria-live="polite">' + (GM.saved === n.id ? "저장했어요" : "") + '</span></div></form>';
  }
  /* 아직 저장하지 않은 칸을 기억해 두고 다시 그린다 */
  function keepForm(form, n) {
    [].forEach.call(form.querySelectorAll("[data-ed]"), function (el) { n[el.dataset.ed] = el.value; });
    if (n.enemy && window.WX_ENEMY && WX_ENEMY.read && q("[data-e]", form)) n.enemy = WX_ENEMY.read(form, n.enemy);
  }
  function setSheet(id, c) {
    var form = document.querySelector('form.gm-ed[data-id="' + id + '"]'); if (!form) return;
    var h = form.querySelector('[data-ed="sheet"]'); h.value = c ? JSON.stringify(c) : "";
    var n = npcById(id); if (n) n.sheet = h.value;
    var saved = q(".gm-saved", form); if (saved) saved.textContent = "시트를 바꿨어요. 저장을 누르세요.";
    var keep = {}; [].forEach.call(form.querySelectorAll("[data-ed]"), function (el) { keep[el.dataset.ed] = el.value; });
    Object.assign(n, keep); drawList();
    var s2 = q(".gm-saved", document.querySelector('form.gm-ed[data-id="' + id + '"]')); if (s2) s2.textContent = "시트를 바꿨어요. 저장을 누르세요.";
  }

  function dgCtx() { return { db: DB, col: COL_G, gm: GM, maps: maps, mapHref: mapHref, redraw: drawList }; }

  /* 던전 정리: 층 많은 순 → 구역 많은 순 → 난이도(나오는 에너미의 가장 높은 경지) 높은 순 */
  window.WX_DG_INFO = function (d) {
    var o = { f: 0, z: 0, lv: "", r: 99 }; if (!d || !d.floors) return o;
    var names = ((window.WX_ENEMY && WX_ENEMY.catalog) || window.WX_EN_SEED || []).map(function (x) { return [x.n.replace(/\(.*$/, "").trim(), x.lv]; }).filter(function (p) { return p[0].length >= 2; }).map(function (p) { return [new RegExp("(^|[\\s,.:])" + p[0].replace(/\s*틀$/, "") + "(?=[\\s(,×.]|$)"), p[1]]; });
    o.f = d.floors.length;
    d.floors.forEach(function (f) { o.z += f.zones.length; f.zones.forEach(function (z) {
      var t = (z.foes || "") + " " + (z.k === "보스" ? z.e || "" : "");
      SORT_LV.forEach(function (lv, i) { if (t.indexOf(lv) >= 0 && i < o.r) o.r = i; });
      names.forEach(function (p) { if (p[0].test(t)) { var i = SORT_LV.indexOf(p[1]); if (i >= 0 && i < o.r) o.r = i; } });
    }); });
    o.lv = o.r < 99 ? SORT_LV[o.r] : ""; return o;
  };
  function dgSorted() {
    var S = window.WX_DG_SEED || {}, out = [];
    maps().forEach(function (m) { m.zones.forEach(function (z) { if (z.dg) { var i = WX_DG_INFO(S[m.id + "~" + z.id]); if (WX_DG_PASS(m, z, i)) out.push({ m: m, z: z, info: i }); } }); });
    return out.sort(function (a, b) { return b.info.f - a.info.f || b.info.z - a.info.z || a.info.r - b.info.r || a.z.n.localeCompare(b.z.n); });
  }

  /* ── 탭마다 거르개 (11-18) ── */
  function npcFilters() {
    var S = npcSorted(GM.npc);
    return sel("gm-nbig", "nbig", "대분류", uniq(S.map(function (x) { return x.s.big; })), GM.f.nbig) +
      sel("gm-nsub", "nsub", "소속", uniq(S.filter(function (x) { return !GM.f.nbig || x.s.big === GM.f.nbig; }).map(function (x) { return x.s.sub; })), GM.f.nsub) +
      sel("gm-nlv", "nlv", "경지", SORT_LV.concat(["경지 미정"]).filter(function (v) { return GM.npc.some(function (n) { return (n.lv || "경지 미정") === v; }); }), GM.f.nlv) +
      sel("gm-ngr", "ngr", "등급", ["두목", "이물", "무인", "졸개", "등급 없음"].filter(function (v) { return GM.npc.some(function (n) { return (n.grade || "등급 없음") === v; }); }), GM.f.ngr) +
      sel("gm-nmap", "nmap", "자리", KIND_ORDER.concat(["떠돎"]), GM.f.nmap) +
      sel("gm-nsh", "nsh", "시트", ["있음", "없음"], GM.f.nsh);
  }
  function dgFilters() {
    var all = dgAll();
    return '<div class="gm-bar">' + sel("gm-dk", "dk", "종류", uniq(all.map(function (x) { return x.z.dg; })), GM.f.dk) +
      sel("gm-df", "df", "층", uniq(all.map(function (x) { return x.info.f ? x.info.f + "층" : ""; })).sort().reverse(), GM.f.df) +
      sel("gm-dl", "dl", "난이도", SORT_LV.concat(["미정"]).filter(function (v) { return all.some(function (x) { return (x.info.lv || "미정") === v; }); }), GM.f.dl) +
      sel("gm-dm", "dm", "자리", KIND_ORDER, GM.f.dm) + "</div>";
  }
  window.WX_DG_PASS = function (m, z, info) {
    var F = GM.f;
    return (!F.dk || z.dg === F.dk) && (!F.df || (info.f + "층") === F.df) && (!F.dl || (info.lv || "미정") === F.dl) && (!F.dm || kindOf(m) === F.dm);
  };
  function dgAll() {
    var S = window.WX_DG_SEED || {}, out = [];
    maps().forEach(function (m) { m.zones.forEach(function (z) { if (z.dg) out.push({ m: m, z: z, info: WX_DG_INFO(S[m.id + "~" + z.id]) }); }); });
    return out;
  }
  function dungeonList() {
    if (window.WX_DG) return WX_DG.html(dgCtx());
    var out = [];
    dgSorted().forEach(function (x) { var m = x.m, z = x.z; (function () {
      var items = GM.gibo.filter(function (r) { return r.map === m.id && r.zone === z.id; });
      var npcs = GM.npc.filter(function (n) { return n.map === m.id && n.zone === z.id; });
      out.push('<article class="gm-dg"><div><b>' + e(z.n) + '</b> <span class="gm-meta">' + e(m.name) + " · " + e(z.dg) + (x.info.f ? " · " + x.info.f + "층 · 구역 " + x.info.z : "") + (x.info.lv ? " · 난이도 " + x.info.lv : "") + "</span></div>" +
        '<p class="hint">' + e(z.e || "") + "</p>" +
        '<p><span class="lbl">보상</span> ' + (items.length ? items.map(function (r) { return e(r.n) + ' <small class="gm-st st-' + e(r.status || "미정") + '">' + e(r.status || "미정") + "</small>"; }).join(" · ") : '<span class="hint">아직 없음</span>') + "</p>" +
        (npcs.length ? '<p><span class="lbl">지키는 자</span> ' + npcs.map(function (n) { return e(n.n); }).join(" · ") + "</p>" : "") +
        '<a class="btn small" href="' + mapHref(m) + '">강호도에서 보기</a></article>');
    })(); });
    return '<div class="gm-dgs">' + out.join("") + "</div>";
  }

  var confirmDel = "";
  function onClick(ev) {
    if (GM.tab === "dungeon" && window.WX_DG && WX_DG.onClick(ev)) return;
    var b = ev.target.closest("[data-act]"); if (!b) return;
    var act = b.dataset.act;
    if (/^w-/.test(act) && worldClick(act, b)) { ev.preventDefault(); return; }
    if (act === "world") { GM.wed = ""; ev.preventDefault(); GM.world = b.dataset.id; drawBody(); window.scrollTo(0, 0); return; }
    if (act === "open") { GM.open = GM.open === b.dataset.id ? "" : b.dataset.id; confirmDel = ""; GM.saved = ""; drawList(); return; }
    if (act === "gibo-add") {
      if (!DB) return;
      var gr = DB.collection(COL_G).doc("g" + Date.now().toString(36)), pz = GM.tab === "prize"; b.disabled = true;
      gr.set({ n: pz ? "새 프라이즈" : "새 기보", cat: pz ? "프라이즈" : "기보", src: "", e: "", d: "", status: "미정", map: "", zone: "", holder: "", pool: "", memo: "", no: GM.gibo.reduce(function (m, x) { return Math.max(m, x.no || 0); }, 0) + 1, dv: window.WX_GIBO_DV || 1 })
        .then(function () { GM.open = "g:" + gr.id; GM.f = {}; drawBody(); var el = document.querySelector('form.gm-ed[data-id="' + gr.id + '"]'); if (el) el.scrollIntoView({ block: "center" }); }).catch(function (err) { alert0(b, "추가하지 못했어요 (" + (err && err.code || "오류") + ")"); }).then(function () { b.disabled = false; });
      return;
    }
    if (act === "gibo-del") {
      var gid = b.dataset.id, g0 = GM.gibo.filter(function (x) { return x.id === gid; })[0]; if (!g0) return;
      if (confirmDel !== gid) { confirmDel = gid; b.textContent = "한 번 더 누르면 삭제"; return; }
      DB.collection("gmbak").doc("cut-" + gid).set(g0).catch(function () { }).then(function () { return saveEd("x-" + gid, { n: g0.n }); }).then(function () { return DB.collection(COL_G).doc(gid).delete(); }).then(function () { GM.open = ""; confirmDel = ""; if (window.toast) toast("지웠어요. 원본은 gmbak에 남겨 뒀어요"); })
        .catch(function (err) { alert0(b, "삭제하지 못했어요 (" + (err && err.code || "오류") + ")"); });
      return;
    }
    if (act === "npc-add") {
      if (!DB) return;
      var ref = DB.collection(COL_N).doc("n" + Date.now().toString(36));
      b.disabled = true;
      ref.set({ n: "새 NPC", g: "", role: "", map: "", zone: "", memo: "" }).then(function () { GM.open = "n:" + ref.id; drawList(); })
        .catch(function (err) { alert0(b, "추가하지 못했어요 (" + (err && err.code || "오류") + ")"); }).then(function () { b.disabled = false; });
      return;
    }
    if (act === "npc-roll") {
      var n0 = npcById(b.dataset.id), f0 = b.closest("form"); if (!n0 || !window.WX_NPC) return;
      var lv = f0.querySelector('[data-ed="lv"]').value || "삼류", gs = guessSchool(f0.querySelector('[data-ed="g"]').value);
      var c = WX_NPC.roll({ lv: lv, group: gs.group, school: gs.school });
      c.name = f0.querySelector('[data-ed="n"]').value || c.name; c.notes = "";
      setSheet(n0.id, c); return;
    }
    if (act === "npc-paste") { var io = document.querySelector('[data-paste="' + b.dataset.id + '"]'); if (io) { io.hidden = !io.hidden; if (!io.hidden) q("textarea", io).focus(); } return; }
    if (act === "npc-paste-ok") {
      var io2 = document.querySelector('[data-paste="' + b.dataset.id + '"]');
      try { var c2 = JSON.parse(q("textarea", io2).value); if (!c2 || !c2.lv) throw 0; delete c2.pub; setSheet(b.dataset.id, c2); }
      catch (x) { alert0(b, "코드를 읽지 못했어요. 인물지의 캐릭터 코드 전체를 붙여넣었는지 확인하세요"); }
      return;
    }
    if (act === "npc-en") { var n5 = npcById(b.dataset.id); if (!n5) return; keepForm(b.closest("form"), n5); n5.enemy = { kind: "", abil: [], uniq: null, own: "", loot: n5.loot || "", lore: "", mg: "" }; drawList(); return; }
    if (act === "en-abadd" || act === "en-abdel" || act === "en-abup") {
      var f6 = b.closest("form"), n6 = f6 && npcById(f6.dataset.id); if (!n6) return; keepForm(f6, n6);
      var ab = n6.enemy.abil = n6.enemy.abil || [], ix = Number(b.dataset.i);
      if (act === "en-abadd") ab.push({ n: "새 이능", t: "공격", r: "1", c: "1", e: "접근전 1점. 《보법》으로 회피." }); else if (act === "en-abdel") ab.splice(ix, 1); else if (ix > 0) ab.splice(ix - 1, 0, ab.splice(ix, 1)[0]);
      drawList(); var s6 = q(".gm-saved", document.querySelector('form.gm-ed[data-id="' + n6.id + '"]')); if (s6) s6.textContent = "저장을 눌러야 남아요"; return;
    }
    if (act === "npc-unsheet") { setSheet(b.dataset.id, null); return; }
    if (act === "npc-ccf") { var n4 = npcById(b.dataset.id), c4 = n4 && sheetOf(n4); if (c4 && window.WX_CCF) { c4 = JSON.parse(JSON.stringify(c4)); if (!c4.name) c4.name = n4.n || ""; WX_CCF.copyPiece(c4); } return; }
    if (act === "npc-open") { var n3 = npcById(b.dataset.id), c3 = n3 && sheetOf(n3); if (c3 && window.WX_NPC) WX_NPC.toBuilder(c3); return; }
    if (act === "npc-del") {
      var id = b.dataset.id;
      if (confirmDel !== id) { confirmDel = id; b.textContent = "한 번 더 누르면 삭제"; return; }
      var nd = npcById(id);
      (nd ? DB.collection("gmbak").doc("cut-" + id).set(nd).catch(function () { }) : Promise.resolve()).then(function () { return saveEd("x-" + id, { n: nd && nd.n || "" }); }).then(function () { return DB.collection(COL_N).doc(id).delete(); }).then(function () { GM.open = ""; confirmDel = ""; })
        .catch(function (err) { alert0(b, "삭제하지 못했어요 (" + (err && err.code || "오류") + ")"); });
    }
  }
  function alert0(el, msg) { var s = el.closest("form") ? q(".gm-saved", el.closest("form")) : null; if (s) s.textContent = msg; else if (window.toast) toast(msg); }
  function worldClick(act, b) {
    if (act === "w-edit") { GM.wed = b.dataset.id; drawBody(); return true; }
    if (act === "w-cancel") { GM.wed = ""; drawBody(); return true; }
    if (act === "w-add") { var k = "w-n" + Date.now().toString(36); saveEd(k, { k: "새 글", md: "", add: true }).then(function () { GM.world = GM.wed = k; drawBody(); }); return true; }
    if (act === "w-back") { dropEd(b.dataset.id).then(function () { GM.wed = ""; drawBody(); if (window.toast) toast("처음 글로 되돌렸어요"); }); return true; }
    if (act === "w-del") {
      var c = worldList().filter(function (x) { return x.id === b.dataset.id; })[0]; if (!c) return true;
      if (confirmDel !== c.id) { confirmDel = c.id; b.textContent = "한 번 더 누르면 뺌"; return true; }
      saveEd(c.id, { k: c.k, md: c.md, add: !!c.add, del: true }).then(function () { GM.wed = GM.world = confirmDel = ""; drawBody(); }); return true;
    }
    if (act === "w-restore") {
      Promise.all(Object.keys(GM.ed).filter(function (k) { return /^w-/.test(k) && GM.ed[k].del; }).map(function (k) { var o = Object.assign({}, GM.ed[k]); delete o.del; return saveEd(k, o); })).then(function () { drawBody(); }); return true;
    }
    return false;
  }
  function onSubmit(ev) {
    var wf = ev.target.closest("form.gm-wed");
    if (wf) {
      ev.preventDefault(); var wid = wf.dataset.id, o0 = (GM.ed && GM.ed[wid]) || {}, ws = q(".gm-saved", wf); ws.textContent = "저장하는 중…";
      saveEd(wid, { k: q("#wed-k", wf).value.trim() || "이름 없는 글", md: q("#wed-md", wf).value, add: !!o0.add }).then(function () { GM.wed = ""; drawBody(); if (window.toast) toast("글을 저장했어요"); }).catch(function (err) { ws.textContent = "저장하지 못했어요 (" + (err && err.code || "오류") + ")"; });
      return;
    }
    var form = ev.target.closest("form.gm-ed"); if (!form) return;
    ev.preventDefault();
    if (!DB) return;
    var data = {};
    [].forEach.call(form.querySelectorAll("[data-ed]"), function (el) { data[el.dataset.ed] = el.value; });
    if (form.dataset.kind === "npc") { var n7 = npcById(form.dataset.id); if (n7 && n7.enemy && window.WX_ENEMY && WX_ENEMY.read && q("[data-e]", form)) data.enemy = JSON.parse(JSON.stringify(Object.assign({}, WX_ENEMY.read(form, n7.enemy), { loot: data.loot }))); }
    else { var g7 = GM.gibo.filter(function (x) { return x.id === form.dataset.id; })[0]; data.dv = Math.max(window.WX_GIBO_DV || 1, g7 && g7.dv || 0); }
    var col = form.dataset.kind === "npc" ? COL_N : COL_G, btn = q("button[type=submit]", form), saved = q(".gm-saved", form);
    btn.disabled = true; saved.textContent = "저장하는 중…"; GM.saved = "";
    DB.collection(col).doc(form.dataset.id).update(data).then(function () { GM.saved = form.dataset.id; var s2 = q(".gm-saved", document.querySelector('form.gm-ed[data-id="' + form.dataset.id + '"]') || form); if (s2) s2.textContent = "저장했어요"; })
      .catch(function (err) { saved.textContent = "저장하지 못했어요 (" + (err && err.code || "오류") + ")"; }).then(function () { btn.disabled = false; });
  }
})();
