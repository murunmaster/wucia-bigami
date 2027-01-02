/* ═════════ GM 서고 · 에너미 — 에너미 메이커, 에너미 목록, 전투 짜기
   룰북 '에너미'의 등급(졸개·무인·두목·이물)과 위협도 규칙을 따른다.
   영물 생명력 8+PC 수×2, 고유 1개, 구역의 주인은 「괴력난신과 네임드 에너미」의 제안.
   gm.js가 에너미 탭에서 WX_ENEMY.draw(box, ctx)를 부른다. ═════════ */
(function () {
  var LV = ["삼류", "이류", "일류", "절정", "화경", "현경"];
  var GRADES = ["졸개", "무인", "두목", "이물"];
  var KINDS = ["마인", "괴력난신", "요괴", "영물", "사람"];

  /* ── 기본 제공 에너미 목록 ── hp: 숫자 / {b: 기본, p: PC 수마다} · tn: 고정 목표치 */
  function A(n, t, r, c, e) { return { n: n, t: t, r: r, c: c, e: e }; }
  var CAT = [];   /* 목록은 GM 꾸러미에서 온다(gm.js applyPack → WX_ENEMY.load) */

  /* 메이커에서 고를 수 있는 이능: 목록의 이능 + 범용 몇 개 */
  var GENERIC = [
    A("할퀴기", "공격", "1", "1", "접근전 1점. 《보법》으로 회피."), A("들이받기", "공격", "1", "2", "접근전 2점. 대상을 1칸 밀어낸다. 《경공》으로 회피."),
    A("독침", "공격", "3", "1", "사격전 1점. 상태이상 '외상'. 《독술》로 회피."), A("울부짖음", "공격", "3", "2", "간격 안 적 전원 집단전. 《중단전》으로 회피."),
    A("마기 토하기", "공격", "2", "2", "사격전 1점. 맞은 대상에게 마기 1(괴력난신 규칙과 별도, 전투당 1번). 《신법》으로 회피."),
    A("숨기", "보조", "—", "1", "다음 라운드 종료까지 은신."), A("떼 부르기", "보조", "—", "1", "라운드에 1번. 같은 종류의 졸개 1명을 세운다."),
    A("두꺼운 가죽", "장비", "—", "—", "받는 접근전 대미지 1 감소(라운드에 1번)."), A("독 피", "장비", "—", "—", "자신을 접근전으로 친 캐릭터는 상태이상 '외상'(라운드에 1번).")
  ];
  function abilLib() {
    var seen = {}, out = [];
    CAT.forEach(function (c) { (c.abil || []).forEach(function (a) { if (!seen[a.n]) { seen[a.n] = 1; out.push(a); } }); });
    GENERIC.forEach(function (a) { if (!seen[a.n]) { seen[a.n] = 1; out.push(a); } });
    return out;
  }

  /* ── 수치 ── */
  function lvStep(lv) { var i = LV.indexOf(lv); return i < 0 ? 1 : i + 1; }
  function hpOf(x, pc) {
    if (x.hpSet) return typeof x.hp === "object" && x.hp ? x.hp.b + x.hp.p * pc : Number(x.hp) || 1;   /* 주인장이 직접 적은 값 */
    if (x.grade === "졸개") return 1;
    if (x.grade === "무인") return 6;
    if (x.grade === "두목") return 6 + pc;
    if (typeof x.hp === "object" && x.hp) return x.hp.b + x.hp.p * pc;
    return Number(x.hp) || 4;
  }
  function tnOf(x) {
    if (x.tnSet) return Number(x.tn) || null;
    if (x.grade === "졸개") { var i = LV.indexOf(x.lv); return i <= 1 ? 8 : i <= 3 ? 7 : 6; }
    if (x.grade === "이물") return x.tn || (x.kind === "영물" ? 5 : 6);
    return null;
  }
  function threatOf(x, pc) {
    var s = lvStep(x.lv);
    if (x.grade === "졸개") return 0.5;
    if (x.grade === "무인") return s;
    if (x.grade === "두목") return s + 2;
    return s + (hpOf(x, pc) >= 6 ? 1 : 0) + (x.extraThreat || 0);
  }
  function hpText(x, pc) {
    var v = hpOf(x, pc);
    if (x.grade === "두목" && !x.hpSet) return v + " (6 + 추가 " + pc + ")";
    if (typeof x.hp === "object" && x.hp) return v + " (" + x.hp.b + " + PC " + pc + "×" + x.hp.p + ")" + (x.hpNote ? " " + x.hpNote : "");
    return String(v) + (x.hpNote ? " " + x.hpNote : "");
  }

  /* ── 상태 ── */
  var ST = { pc: 3, pclv: "이류", q: "", set: "", mk: blank(), enc: [], tab: "list" };
  function blank() { return { n: "", kind: "괴력난신", grade: "이물", lv: "이류", hp: 4, hpPer: false, tn: "", abil: [], uniq: "", mg: "", where: "", lore: "", gm: "", loot: "" }; }
  try { var sv = JSON.parse(sessionStorage.getItem("wx-gm-enemy") || "null"); if (sv) { ST.pc = sv.pc || 3; ST.pclv = sv.pclv || "이류"; ST.enc = sv.enc || []; ST.mk = Object.assign(blank(), sv.mk || {}); } } catch (x) { }
  function save() { try { sessionStorage.setItem("wx-gm-enemy", JSON.stringify({ pc: ST.pc, pclv: ST.pclv, enc: ST.enc, mk: ST.mk })); } catch (x) { } }

  function e(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function mkObj() {
    var m = ST.mk, o = { n: m.n || "이름 없는 에너미", kind: m.kind, grade: m.grade, lv: m.lv, abil: m.abil, where: m.where, lore: m.lore, gm: m.gm, loot: m.loot, mg: m.mg };
    if (m.grade === "이물") o.hp = m.hpPer ? { b: Number(m.hp) || 8, p: 2 } : Number(m.hp) || 4;
    if (m.tn) o.tn = Number(m.tn);
    if (m.uniq) { var p = m.uniq.split(/[:：]/); o.uniq = p.length > 1 ? { n: p[0].trim(), e: p.slice(1).join(":").trim() } : { n: "고유", e: m.uniq }; }
    return o;
  }

  /* ── 글로 ── */
  function statText(x, pc) {
    var L = [];
    L.push("【" + x.n + "】 " + [x.kind, x.lv, x.grade].filter(Boolean).join(" · "));
    L.push("생명력 " + hpText(x, pc) + (tnOf(x) ? " · 판정 목표치 " + tnOf(x) : " · 특기는 PC처럼") + " · 위협도 " + threatOf(x, pc) + (x.grade === "이물" ? " · 공력 매 라운드 1d6" : ""));
    if (x.kind === "괴력난신") L.push("괴력난신: 감정 판정 불가, 공격이 성공하면 대상에게 마기 1(전투당 1번)");
    if (x.grade === "두목") L.push("두목: 오의 +1, 한 라운드에 서로 다른 공격 무공 2개");
    if (x.uniq) L.push("고유 " + x.uniq.n + ": " + x.uniq.e);
    if (x.own) L.push("구역의 주인: " + x.own);
    (x.abil || []).forEach(function (a) { L.push("- " + a.n + " (" + a.t + " · 간격 " + a.r + " · 코스트 " + a.c + ") " + a.e); });
    if (x.mg) L.push("무공: " + x.mg);
    if (x.loot) L.push("전과: " + x.loot);
    return L.join("\n");
  }

  /* ── 세부사항 고치기 ── 목록의 에너미와, NPC로 넣은 에너미가 같은 칸을 쓴다 */
  function fi(k, label, v, o) {
    o = o || {}; var id = "ef-" + k.replace(/\W/g, "");
    return '<div class="field' + (o.wide ? " wide" : "") + '"><label for="' + id + '">' + label + "</label>" +
      (o.list ? '<select id="' + id + '" data-e="' + k + '">' + (o.none ? '<option value="">' + o.none + "</option>" : "") + o.list.map(function (x) { return "<option" + (x === v ? " selected" : "") + ">" + e(x) + "</option>"; }).join("") + "</select>"
        : o.area ? '<textarea id="' + id + '" class="grow" data-e="' + k + '" rows="' + Math.min(18, Math.max(o.area, String(v || "").split("\n").reduce(function (n, l) { return n + Math.max(1, Math.ceil(l.length / 60)); }, 0) + 1)) + '">' + e(v) + "</textarea>"
          : '<input id="' + id + '" data-e="' + k + '" value="' + e(v) + '"' + (o.num ? ' inputmode="numeric"' : "") + (o.ph ? ' placeholder="' + e(o.ph) + '"' : "") + ">") + "</div>";
  }
  function abEdit(list, pre) {
    return '<div class="en-abed"><span class="lbl">이능</span>' + (list || []).map(function (a, i) {
      return '<div class="en-abrow2" data-abrow="' + i + '"><div class="en-abtop"><input data-abk="n" value="' + e(a.n) + '" aria-label="이능 이름" class="nm"><select data-abk="t" aria-label="종류">' + ["공격", "보조", "장비"].map(function (v) { return "<option" + (v === a.t ? " selected" : "") + ">" + v + "</option>"; }).join("") + '</select><label>간격 <input data-abk="r" value="' + e(a.r) + '" class="sm"></label><label>코스트 <input data-abk="c" value="' + e(a.c) + '" class="sm"></label>' +
        '<button type="button" class="btn small" ' + pre + '="en-abup" data-i="' + i + '" aria-label="위로">↑</button><button type="button" class="btn small gm-del" ' + pre + '="en-abdel" data-i="' + i + '">빼기</button></div><textarea data-abk="e" rows="' + Math.max(2, Math.ceil(String(a.e || "").length / 60) + 1) + '" aria-label="효과">' + e(a.e) + "</textarea></div>";
    }).join("") + '<button type="button" class="btn small" ' + pre + '="en-abadd">이능 추가</button></div>';
  }
  /* NPC 탭에 끼우는 칸(이름·경지·등급·전과는 NPC 칸에 이미 있다) */
  function fields(x) {
    return '<fieldset class="en-fs"><legend>에너미 세부사항</legend><div class="gm-grid">' + fi("kind", "종류", x.kind || "", { list: KINDS, none: "정하지 않음" }) +
      fi("hpNote", "생명력 메모", x.hpNote || "") + fi("extraThreat", "위협도 더하기", x.extraThreat || "", { num: 1 }) +
      fi("uniq.n", "고유 이름", x.uniq ? x.uniq.n : "") + fi("uniq.e", "고유 효과", x.uniq ? x.uniq.e : "", { wide: 1, area: 2 }) + fi("own", "구역의 주인", x.own || "", { wide: 1 }) +
      fi("mg", "무공 (메모)", x.mg || "", { wide: 1 }) + fi("lore", "내력", x.lore || "", { wide: 1, area: 2 }) + "</div>" + abEdit(x.abil, "data-act") + "</fieldset>";
  }
  function read(form, x0) {
    var x = JSON.parse(JSON.stringify(x0 || {})), v = {};
    [].forEach.call(form.querySelectorAll("[data-e]"), function (el) { v[el.dataset.e] = el.value; });
    ["n", "kind", "grade", "lv", "where", "set", "own", "mg", "loot", "lore", "gm", "hpNote"].forEach(function (k) { if (k in v) x[k] = v[k]; });
    if ("extraThreat" in v) { if (v.extraThreat.trim()) x.extraThreat = Number(v.extraThreat) || 0; else delete x.extraThreat; }
    if ("uniq.n" in v) x.uniq = v["uniq.n"].trim() || v["uniq.e"].trim() ? { n: v["uniq.n"].trim() || "고유", e: v["uniq.e"] } : null;
    if ("hpb" in v) {
      var b = v.hpb.trim(), p = Number(v.hpp) || 0;
      if (b) { x.hp = p ? { b: Number(b) || 0, p: p } : Number(b) || 1; x.hpSet = x.grade !== "이물"; } else { delete x.hp; delete x.hpSet; }
      if (v.tn.trim()) { x.tn = Number(v.tn) || 6; x.tnSet = x.grade !== "이물"; } else { delete x.tn; delete x.tnSet; }
      if (!x.hpSet) delete x.hpSet; if (!x.tnSet) delete x.tnSet;
    }
    var rows = form.querySelectorAll("[data-abrow]");
    if (form.querySelector(".en-abed")) x.abil = [].map.call(rows, function (r) { var a = {}; [].forEach.call(r.querySelectorAll("[data-abk]"), function (el) { a[el.dataset.abk] = el.value; }); return a; });
    return x;
  }
  var ED = null;   /* 지금 고치는 에너미 { id, x, isNew } */
  function edForm() {
    var x = ED.x, im = x.grade === "이물", hpv = im || x.hpSet ? x.hp : "", b = typeof hpv === "object" && hpv ? hpv.b : hpv, p = typeof hpv === "object" && hpv ? hpv.p : "";
    return '<form class="en-card en-edit" data-eid="' + e(ED.id) + '"><div class="gm-grid">' + fi("n", "이름", x.n) + fi("kind", "종류", x.kind, { list: KINDS }) + fi("grade", "등급", x.grade, { list: GRADES }) + fi("lv", "경지", x.lv, { list: LV }) +
      fi("hpb", "생명력", b == null ? "" : b, { num: 1, ph: x.grade === "졸개" ? "비우면 1" : x.grade === "무인" ? "비우면 6" : x.grade === "두목" ? "비우면 6 + PC 수" : "" }) + fi("hpp", "PC 1명마다 더하기", p, { num: 1, ph: "0" }) +
      fi("tn", "목표치", im || x.tnSet ? x.tn : "", { num: 1, ph: "비우면 규칙대로" + (tnOf(x) && !x.tnSet ? "(" + tnOf(x) + ")" : "") }) + fi("extraThreat", "위협도 더하기", x.extraThreat || "", { num: 1, ph: "0" }) +
      fi("hpNote", "생명력 메모", x.hpNote || "") + fi("where", "자리", x.where || "") + fi("set", "묶음", x.set || "") +
      fi("uniq.n", "고유 이름", x.uniq ? x.uniq.n : "") + fi("uniq.e", "고유 효과", x.uniq ? x.uniq.e : "", { wide: 1, area: 2 }) + fi("own", "구역의 주인", x.own || "", { wide: 1 }) + "</div>" + abEdit(x.abil, "data-en") +
      '<div class="gm-grid">' + fi("mg", "무공 (메모)", x.mg || "", { wide: 1 }) + fi("loot", "전과", x.loot || "", { wide: 1 }) + fi("lore", "내력", x.lore || "", { wide: 1, area: 3 }) + fi("gm", "GM 메모", x.gm || "", { wide: 1, area: 3 }) + "</div>" +
      '<div class="gm-actions"><button type="submit" class="btn small primary">저장</button><button type="button" class="btn small" data-en="ed-cancel">그만두기</button>' +
      (!ED.isNew && MODS["en-" + ED.id] && baseOf(ED.id) ? '<button type="button" class="btn small" data-en="ed-back">처음 값으로 되돌리기</button>' : "") + (ED.isNew ? "" : '<button type="button" class="btn small gm-del" data-en="ed-del">목록에서 빼기</button>') + '<span class="gm-saved" aria-live="polite"></span></div></form>';
  }
  /* 꾸러미의 목록(BASE)에 고친 기록(MODS)을 얹은 것이 CAT이다 */
  var BASE = [], MODS = {};
  function baseOf(id) { return BASE.filter(function (c) { return c.id === id; })[0]; }
  function merge() {
    CAT.length = 0;
    BASE.forEach(function (x) { var m = MODS["en-" + x.id]; if (!m) CAT.push(x); else if (!m.del) CAT.push(Object.assign({}, m.x, { id: x.id, _ed: true })); });
    Object.keys(MODS).forEach(function (k) { var m = MODS[k]; if (/^en-/.test(k) && m.add && !m.del && !baseOf(k.slice(3))) CAT.push(Object.assign({}, m.x, { id: k.slice(3), _ed: true })); });
  }

  /* ── 그리기 ── */
  function card(x, pc, src) {
    if (ED && src === "c:" + ED.id) return edForm();
    var t = threatOf(x, pc), tn = tnOf(x);
    return '<article class="en-card"' + (src.indexOf("c:") === 0 ? ' data-cid="' + e(src.slice(2)) + '"' : "") + ">" + (window.WX_ART && src !== "mk" ? WX_ART.pic(src.indexOf("c:") === 0 ? x.id : x.art || x._id, x.n, "c") : "") + '<div class="en-h"><b>' + e(x.n) + '</b><span class="gm-meta">' + e([x.kind, x.lv, x.grade].filter(Boolean).join(" · ")) + (x.set ? " · " + e(x.set) : "") + (x.where ? " · " + e(x.where) : "") + '</span><span class="en-t">' + (x._ed ? '<small class="gm-st">고침</small> ' : "") + "위협도 " + t + "</span></div>" +
      '<p class="en-stat">생명력 <b>' + e(hpText(x, pc)) + "</b>" + (tn ? " · 목표치 <b>" + tn + "</b>" : " · 특기는 PC처럼") + (x.grade === "이물" ? " · 공력 1d6" : "") + (x.kind === "괴력난신" ? " · 감정 불가 · 공격 성공 시 마기 1" : "") + (x.grade === "두목" ? " · 오의 +1 · 공격 무공 2개" : "") + "</p>" +
      (x.uniq ? '<p class="en-uniq"><span class="lbl">고유</span> <b>' + e(x.uniq.n) + "</b> " + e(x.uniq.e) + "</p>" : "") +
      (x.own ? '<p class="en-uniq"><span class="lbl">구역의 주인</span> ' + e(x.own) + "</p>" : "") +
      ((x.abil || []).length ? '<div class="tablewrap"><table class="en-ab"><thead><tr><th>이능</th><th>종류</th><th>간격</th><th>코스트</th><th>효과</th></tr></thead><tbody>' + x.abil.map(function (a) { return "<tr><td>" + e(a.n) + "</td><td>" + e(a.t) + "</td><td>" + e(a.r) + "</td><td>" + e(a.c) + "</td><td>" + e(a.e) + "</td></tr>"; }).join("") + "</tbody></table></div>" : "") +
      (x.mg ? '<p><span class="lbl">무공</span> ' + e(x.mg) + "</p>" : "") +
      (x.loot ? '<p><span class="lbl">전과</span> ' + e(x.loot) + "</p>" : "") +
      (x.lore ? '<p class="lore">' + e(x.lore) + "</p>" : "") +
      (x.gm ? '<p class="en-gm"><span class="lbl">GM</span> ' + e(x.gm) + "</p>" : "") +
      '<div class="gm-actions">' +
      '<button type="button" class="btn small" data-en="enc-add" data-src="' + src + '">전투 짜기에 넣기</button>' +
      (src.indexOf("c:") === 0 ? '<button type="button" class="btn small primary" data-en="ed" data-src="' + src + '">고치기</button><button type="button" class="btn small" data-en="to-maker" data-src="' + src + '">메이커로 불러오기</button><button type="button" class="btn small" data-en="to-npc" data-src="' + src + '">서고 NPC로 넣기</button>' : '<button type="button" class="btn small" data-en="open-npc" data-src="' + src + '">NPC 탭에서 고치기</button>') +
      '<button type="button" class="btn small" data-en="copy" data-src="' + src + '">글로 복사</button>' + (window.WX_ART && src !== "mk" ? '<button type="button" class="btn small" data-artopen="' + e(src.indexOf("c:") === 0 ? x.id : x.art || x._id) + '" data-nm="' + e(x.n) + '">그림</button>' : "") + "</div></article>";
  }

  function savedList(ctx) {
    return (ctx.GM.npc || []).filter(function (n) { return n.enemy || n.grade === "이물" || n.grade === "졸개"; }).map(function (n) {
      var x = Object.assign({}, n.enemy || {}, { n: n.n, grade: n.grade, lv: n.lv, where: n.role || "" });
      if (Number(n.hp)) x.hp = typeof x.hp === "object" && x.hp ? { b: Number(n.hp), p: x.hp.p } : Number(n.hp);
      if (!x.hp) x.hp = Number(n.hp) || (n.grade === "이물" ? 8 : 1);
      if (Number(n.tn)) x.tn = Number(n.tn);
      if (!x.kind) x.kind = n.grade === "이물" ? "괴력난신" : "";
      if (!x.lore && !n.enemy) x.gm = n.memo;
      x._id = n.id; x.art = n.enemy && n.enemy.cat && !(window.WX_ART && WX_ART.has(n.id)) ? n.enemy.cat : n.id; return x;
    });
  }
  function findSrc(src, ctx) {
    if (src.indexOf("c:") === 0) return CAT.filter(function (c) { return c.id === src.slice(2); })[0];
    if (src.indexOf("n:") === 0) return savedList(ctx).filter(function (c) { return c._id === src.slice(2); })[0];
    if (src === "mk") return mkObj();
    return null;
  }

  function makerHtml() {
    var m = ST.mk, x = mkObj(), lib = abilLib();
    function opt(list, cur) { return list.map(function (v) { return "<option" + (v === cur ? " selected" : "") + ">" + e(v) + "</option>"; }).join(""); }
    return '<section class="en-maker"><h2>에너미 메이커</h2><p class="hint">율령 \'에너미\'의 등급과 위협도로 계산합니다. 무인·두목의 무공 시트는 서고에 넣은 뒤 NPC 탭의 \'주사위로 만들기\'로 붙이세요.</p>' +
      '<div class="gm-grid">' +
      '<div class="field"><label for="en-n">이름</label><input id="en-n" data-mk="n" value="' + e(m.n) + '"></div>' +
      '<div class="field"><label for="en-kind">종류</label><select id="en-kind" data-mk="kind">' + opt(KINDS, m.kind) + "</select></div>" +
      '<div class="field"><label for="en-grade">등급</label><select id="en-grade" data-mk="grade">' + opt(GRADES, m.grade) + "</select></div>" +
      '<div class="field"><label for="en-lv">경지</label><select id="en-lv" data-mk="lv">' + opt(LV, m.lv) + "</select></div>" +
      (m.grade === "이물" ? '<div class="field"><label for="en-hp">생명력' + (m.hpPer ? " (기본, PC마다 +2)" : "") + '</label><input id="en-hp" data-mk="hp" inputmode="numeric" value="' + e(m.hp) + '"></div>' +
        '<div class="field"><label><input type="checkbox" data-mk="hpPer"' + (m.hpPer ? " checked" : "") + '> 영물처럼 PC 수에 비례</label></div>' +
        '<div class="field"><label for="en-tn">목표치 (비우면 6, 영물 5)</label><input id="en-tn" data-mk="tn" inputmode="numeric" value="' + e(m.tn) + '"></div>' : "") +
      '<div class="field wide"><label for="en-where">자리</label><input id="en-where" data-mk="where" value="' + e(m.where) + '"></div>' +
      (m.grade === "이물" ? '<div class="field wide"><label for="en-uniq">고유 (이름: 효과)</label><input id="en-uniq" data-mk="uniq" value="' + e(m.uniq) + '" placeholder="예: 아홉 꼬리: 생명력이 0이 될 때마다…"></div>' : "") +
      (m.grade === "무인" || m.grade === "두목" ? '<div class="field wide"><label for="en-mg">무공 (메모)</label><input id="en-mg" data-mk="mg" value="' + e(m.mg) + '" placeholder="익힌 무공, 마공, 오의"></div>' : "") +
      '<div class="field wide"><label for="en-lore">내력</label><textarea id="en-lore" data-mk="lore" rows="2">' + e(m.lore) + "</textarea></div>" +
      '<div class="field wide"><label for="en-gm">GM 메모</label><textarea id="en-gm" data-mk="gm" rows="2">' + e(m.gm) + "</textarea></div>" +
      '<div class="field wide"><label for="en-loot">전과</label><input id="en-loot" data-mk="loot" value="' + e(m.loot) + '"></div>' +
      "</div>" +
      (m.grade === "졸개" || m.grade === "이물" ? '<div class="en-pick"><label for="en-ab">이능 고르기 (' + m.abil.length + "/" + (m.grade === "졸개" ? 2 : 4) + ')</label><select id="en-ab"><option value="">이능 목록에서…</option>' +
        lib.map(function (a, i) { return '<option value="' + i + '">' + e(a.n + " · " + a.t + " · " + a.e.slice(0, 40)) + "</option>"; }).join("") +
        '</select><button type="button" class="btn small" data-en="ab-add">넣기</button><button type="button" class="btn small" data-en="ab-new">직접 쓰기</button></div><p class="hint">공격 이능에는 대상이 회피할 특기를 하나 적는다. 예: "접근전 1점. 《보법》으로 회피."</p>' +
        '<div class="en-ablist">' + m.abil.map(function (a, i) {
          return '<div class="en-abrow"><input data-ab="' + i + '" data-k="n" value="' + e(a.n) + '" aria-label="이능 이름"><select data-ab="' + i + '" data-k="t">' + opt(["공격", "보조", "장비"], a.t) + '</select><input data-ab="' + i + '" data-k="r" value="' + e(a.r) + '" aria-label="간격" class="sm"><input data-ab="' + i + '" data-k="c" value="' + e(a.c) + '" aria-label="코스트" class="sm"><input data-ab="' + i + '" data-k="e" value="' + e(a.e) + '" aria-label="효과" class="wide"><button type="button" class="btn small gm-del" data-en="ab-del" data-i="' + i + '">빼기</button></div>';
        }).join("") + "</div>" : "") +
      '<h3>미리 보기</h3>' + card(x, ST.pc, "mk").replace(/<div class="gm-actions">[\s\S]*<\/div><\/article>$/, "</article>") +
      '<div class="gm-actions"><button type="button" class="btn small primary" data-en="mk-list">에너미 목록에 넣기</button><button type="button" class="btn small" data-en="mk-npc">서고 NPC로 넣기</button><button type="button" class="btn small" data-en="enc-add" data-src="mk">전투 짜기에 넣기</button><button type="button" class="btn small" data-en="copy" data-src="mk">글로 복사</button><button type="button" class="btn small gm-del" data-en="mk-clear">비우기</button><span class="gm-saved" id="en-msg" aria-live="polite"></span></div></section>';
  }

  function encHtml() {
    var pc = ST.pc, step = lvStep(ST.pclv), base = pc * step;
    var tot = ST.enc.reduce(function (s, x) { return s + x.t * x.k; }, 0);
    var tag = !ST.enc.length ? "—" : tot <= base * 0.75 ? "쉬운 전투" : tot <= base * 1.25 ? "보통의 전투" : tot <= base * 1.75 ? "어려운 전투" : "결전";
    return '<section class="en-enc"><h2>전투 짜기</h2><div class="gm-bar">' +
      '<div class="field"><label for="en-pc">PC 수</label><input id="en-pc" data-st="pc" type="number" min="1" max="8" value="' + pc + '"></div>' +
      '<div class="field"><label for="en-pclv">PC 경지</label><select id="en-pclv" data-st="pclv">' + LV.map(function (v) { return "<option" + (v === ST.pclv ? " selected" : "") + ">" + v + "</option>"; }).join("") + "</select></div>" +
      '<p class="en-budget">보통 <b>' + base + "</b> · 쉬운 " + base / 2 + " · 어려운 " + base * 1.5 + " · 결전 " + base * 2 + "</p></div>" +
      (ST.enc.length ? '<div class="tablewrap"><table class="en-ab"><thead><tr><th>에너미</th><th>위협도</th><th>수</th><th></th></tr></thead><tbody>' + ST.enc.map(function (x, i) {
        return "<tr><td>" + e(x.n) + "</td><td>" + x.t + '</td><td><button type="button" class="btn small" data-en="enc-dec" data-i="' + i + '">−</button> ' + x.k + ' <button type="button" class="btn small" data-en="enc-inc" data-i="' + i + '">+</button></td><td><button type="button" class="btn small gm-del" data-en="enc-del" data-i="' + i + '">빼기</button></td></tr>';
      }).join("") + "</tbody></table></div>" : '<p class="hint">아래 목록이나 메이커에서 \'전투 짜기에 넣기\'를 누르세요.</p>') +
      '<p class="en-total">합계 <b>' + tot + "</b> / 보통 " + base + " → <b>" + tag + "</b>" + (ST.enc.length ? ' <button type="button" class="btn small" data-en="enc-copy">글로 복사</button> <button type="button" class="btn small gm-del" data-en="enc-clear">비우기</button>' : "") + "</p>" +
      '<p class="hint">위협도: 졸개 0.5 · 무인 경지 단계 · 두목 +2 · 이물 생명력 6 이상이면 +1. 6×6 판에 놓기 어려우면 졸개를 줄이고 두목의 추가 생명력을 늘린다.</p></section>';
  }

  /* 목록 정리: 종류별 → 경지 높은 순 → 등급(두목·이물·무인·졸개) → 이름 (11-18) */
  var KIND_SORT = ["괴력난신", "요괴", "영물", "마인", "사람"], GRADE_SORT = ["두목", "이물", "무인", "졸개"];
  function byKind(rows) {
    var ks = {}; rows.forEach(function (c) { var k = c.kind || "그 밖"; (ks[k] = ks[k] || []).push(c); });
    return Object.keys(ks).sort(function (a, b) { var i = KIND_SORT.indexOf(a), j = KIND_SORT.indexOf(b); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || a.localeCompare(b); }).map(function (k) {
      var ls = {}; ks[k].forEach(function (c) { var l = c.lv || "경지 미정"; (ls[l] = ls[l] || []).push(c); });
      return { k: k, n: ks[k].length, lvs: Object.keys(ls).sort(function (a, b) { var i = LV.indexOf(a), j = LV.indexOf(b); return (j < 0 ? -1 : j) - (i < 0 ? -1 : i); }).map(function (l) {
        return { lv: l, rows: ls[l].sort(function (a, b) { return GRADE_SORT.indexOf(a.grade) - GRADE_SORT.indexOf(b.grade) || String(a.n).localeCompare(String(b.n)); }) };
      }) };
    });
  }
  function listHtml(ctx) {
    var t = ST.q.trim(), pc = ST.pc;
    var saved = savedList(ctx).filter(function (x) { return !t || (x.n + " " + (x.where || "")).indexOf(t) >= 0; });
    var sets = []; CAT.forEach(function (c) { if (sets.indexOf(c.set) < 0) sets.push(c.set); });
    function pass(c) { return (!ST.fk || (c.kind || "그 밖") === ST.fk) && (!ST.fl || c.lv === ST.fl) && (!ST.fg || c.grade === ST.fg); }
    saved = saved.filter(pass);
    var rows = CAT.filter(function (c) { return (!ST.set || c.set === ST.set) && pass(c) && (!t || (c.n + " " + (c.where || "") + " " + (c.lore || "") + " " + c.kind).indexOf(t) >= 0); });
    function fsel(id, k, label, list) { return '<div class="field"><label for="' + id + '">' + label + '</label><select id="' + id + '" data-st="' + k + '"><option value="">전체</option>' + list.map(function (v) { return "<option" + (v === ST[k] ? " selected" : "") + ">" + e(v) + "</option>"; }).join("") + "</select></div>"; }
    var kinds = KIND_SORT.filter(function (k) { return CAT.some(function (c) { return c.kind === k; }); });
    var cut = Object.keys(MODS).filter(function (k) { return /^en-/.test(k) && MODS[k].del; });
    return '<section class="en-list"><h2>에너미 목록</h2><p class="gm-actions"><button type="button" class="btn small" data-en="ed-new">에너미 새로 만들기</button>' + (cut.length ? '<span class="hint">뺀 에너미: ' + cut.map(function (k) { var b = baseOf(k.slice(3)) || MODS[k].x || {}; return '<button type="button" class="btn small" data-en="ed-undel" data-k="' + e(k) + '">' + e(b.n || k) + " 되살리기</button>"; }).join(" ") + "</span>" : "") + "</p>" + (ED && ED.isNew ? edForm() : "") + '<div class="gm-bar"><div class="field"><label for="en-q">찾기</label><input id="en-q" type="search" data-st="q" value="' + e(ST.q) + '" placeholder="이름·자리·종류"></div>' +
      fsel("en-fk", "fk", "종류", kinds) + fsel("en-fl", "fl", "경지", LV.slice().reverse()) + fsel("en-fg", "fg", "등급", GRADE_SORT) +
      '<div class="field"><label for="en-set">묶음</label><select id="en-set" data-st="set"><option value="">전체</option>' + sets.map(function (s) { return "<option" + (s === ST.set ? " selected" : "") + ">" + e(s) + "</option>"; }).join("") + "</select></div></div>" +
      (saved.length ? '<h3>서고에 넣은 에너미 <small>' + saved.length + "</small></h3>" + saved.slice().sort(function (a, b) { var i = KIND_SORT.indexOf(a.kind), j = KIND_SORT.indexOf(b.kind); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || LV.indexOf(b.lv) - LV.indexOf(a.lv); }).map(function (x) { return card(x, pc, "n:" + x._id); }).join("") : "") +
      byKind(rows).map(function (g) {
        return '<h3 class="gm-grp gm-grp0">' + e(g.k) + " <small>" + g.n + "</small></h3>" + g.lvs.map(function (l) {
          return '<h4 class="gm-grp gm-grp1">' + e(l.lv) + "</h4>" + l.rows.map(function (c) { return card(c, pc, "c:" + c.id); }).join("");
        }).join("");
      }).join("") + "</section>";
  }

  function render(root, ctx) {
    root.innerHTML = '<nav class="subtabs en-tabs">' + [["list", "에너미 목록"], ["maker", "에너미 메이커"], ["enc", "전투 짜기"]].map(function (t) { return '<a href="#gm" data-en="tab" data-t="' + t[0] + '"' + (ST.tab === t[0] ? ' aria-current="page"' : "") + ">" + t[1] + (t[0] === "enc" && ST.enc.length ? " <small>" + ST.enc.length + "</small>" : "") + "</a>"; }).join("") + "</nav>" +
      (ST.tab === "maker" ? makerHtml() : ST.tab === "enc" ? encHtml() : listHtml(ctx));
  }

  function msg(root, t) { var m = root.querySelector("#en-msg"); if (m) m.textContent = t; else if (window.toast) toast(t); }
  function copy(t) { if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { if (window.toast) toast("복사했어요"); }); }
  function toNpc(x, ctx, root) {
    if (!ctx.DB) return;
    var id = "n" + Date.now().toString(36);
    var en = { kind: x.kind || "", hp: x.hp || null, tn: x.tn || null, abil: x.abil || [], uniq: x.uniq || null, own: x.own || "", loot: x.loot || "", lore: x.lore || "", mg: x.mg || "", hpNote: x.hpNote || "", extraThreat: x.extraThreat || 0, cat: x.id || "" };
    var data = { n: x.n, g: x.set || x.kind || "에너미", role: x.where || "", grade: x.grade, lv: x.lv, map: "", zone: "", memo: [x.lore, x.gm].filter(Boolean).join(" "), hp: typeof x.hp === "object" && x.hp ? String(x.hp.b) : String(x.hp || ""), tn: x.tn ? String(x.tn) : "", loot: x.loot || "", enemy: JSON.parse(JSON.stringify(en)) };
    ctx.DB.collection(ctx.COL_N).doc(id).set(data).then(function () { msg(root, "서고 NPC로 넣었어요: " + x.n); if (window.toast) toast("서고 NPC로 넣었어요"); })
      .catch(function (err) { msg(root, "넣지 못했어요 (" + (err && err.code || "오류") + ")"); });
  }

  function toCard(root, id) { var c = id && root.querySelector('[data-cid="' + id + '"]'); if (c) c.scrollIntoView({ block: "center" }); }
  function redrawEd(root, ctx, keep) {
    var f = root.querySelector("form.en-edit");
    if (keep && f) { var d = document.createElement("div"); d.innerHTML = edForm(); f.replaceWith(d.firstChild); f = root.querySelector("form.en-edit .gm-saved"); if (f) f.textContent = "저장을 눌러야 남아요"; return; }
    render(root, ctx); f = root.querySelector("form.en-edit"); if (f) f.scrollIntoView({ block: "start" });
  }
  function bind(root, ctx) {
    root.addEventListener("submit", function (ev) {
      var f = ev.target.closest("form.en-edit"); if (!f || !ED) return; ev.preventDefault(); ev.stopPropagation();
      var x = read(f, ED.x), id = ED.id, s = f.querySelector(".gm-saved"); delete x._ed; x.id = id; if (!x.n.trim()) { s.textContent = "이름을 적어 주세요"; return; }
      s.textContent = "저장하는 중…";
      ctx.saveEd("en-" + id, { x: x, add: !baseOf(id) }).then(function () { ED = null; render(root, ctx); toCard(root, id); if (window.toast) toast(x.n + " 저장했어요"); })
        .catch(function (err) { s.textContent = "저장하지 못했어요 (" + (err && err.code || "오류") + ")"; });
    });
    root.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-en]"); if (!b) return;
      ev.preventDefault();
      var a = b.dataset.en, x;
      if (a === "tab") { ST.tab = b.dataset.t; render(root, ctx); return; }
      if (a === "enc-add") { x = findSrc(b.dataset.src, ctx); if (!x) return; var t = threatOf(x, ST.pc), f = ST.enc.filter(function (y) { return y.n === x.n; })[0]; if (f) f.k++; else ST.enc.push({ n: x.n, t: t, k: 1 }); save(); if (window.toast) toast("전투 짜기에 넣었어요"); render(root, ctx); return; }
      if (a === "enc-inc" || a === "enc-dec" || a === "enc-del") { var i = Number(b.dataset.i); if (a === "enc-inc") ST.enc[i].k++; else if (a === "enc-dec") { ST.enc[i].k--; if (ST.enc[i].k <= 0) ST.enc.splice(i, 1); } else ST.enc.splice(i, 1); save(); render(root, ctx); return; }
      if (a === "enc-clear") { ST.enc = []; save(); render(root, ctx); return; }
      if (a === "enc-copy") { copy("PC " + ST.pc + "명 · " + ST.pclv + "\n" + ST.enc.map(function (y) { return y.n + " ×" + y.k + " (위협도 " + y.t + ")"; }).join("\n")); return; }
      if (a === "copy") { x = findSrc(b.dataset.src, ctx); if (x) copy(statText(x, ST.pc)); return; }
      if (a === "ed") { x = findSrc(b.dataset.src, ctx); if (!x) return; ED = { id: x.id, x: JSON.parse(JSON.stringify(x)) }; delete ED.x._ed; redrawEd(root, ctx); return; }
      if (a === "ed-new") { ED = { id: "x" + Date.now().toString(36), isNew: true, x: { n: "새 에너미", kind: "괴력난신", grade: "이물", lv: "이류", hp: 4, abil: [A("새 이능", "공격", "1", "1", "접근전 1점. 《보법》으로 회피.")], set: "직접 만든 것" } }; redrawEd(root, ctx); return; }
      if (a === "ed-cancel") { var id0 = ED && ED.id; ED = null; render(root, ctx); toCard(root, id0); return; }
      if (a === "en-abadd" || a === "en-abdel" || a === "en-abup") {
        ED.x = read(b.closest("form"), ED.x); var ab = ED.x.abil, ix = Number(b.dataset.i);
        if (a === "en-abadd") ab.push(A("새 이능", "공격", "1", "1", "접근전 1점. 《보법》으로 회피.")); else if (a === "en-abdel") ab.splice(ix, 1); else if (ix > 0) ab.splice(ix - 1, 0, ab.splice(ix, 1)[0]);
        redrawEd(root, ctx, true); return;
      }
      if (a === "ed-back") { var id1 = ED.id; ctx.dropEd("en-" + id1).then(function () { ED = null; render(root, ctx); toCard(root, id1); if (window.toast) toast("처음 값으로 되돌렸어요"); }); return; }
      if (a === "ed-del") {
        if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "한 번 더 누르면 뺌"; return; }
        ctx.saveEd("en-" + ED.id, { x: ED.x, add: !baseOf(ED.id), del: true }).then(function () { ED = null; render(root, ctx); if (window.toast) toast("목록에서 뺐어요. 맨 위에서 되살릴 수 있어요"); }); return;
      }
      if (a === "ed-undel") { var k2 = b.dataset.k, m2 = MODS[k2], same = m2 && baseOf(k2.slice(3)) && JSON.stringify(Object.assign({}, m2.x, { _ed: 0 })) === JSON.stringify(Object.assign({}, baseOf(k2.slice(3)), { _ed: 0 })); (same ? ctx.dropEd(k2) : ctx.saveEd(k2, { x: m2.x, add: m2.add })).then(function () { render(root, ctx); toCard(root, k2.slice(3)); }); return; }
      if (a === "mk-list") { var o3 = mkObj(), id3 = "x" + Date.now().toString(36); o3.set = "직접 만든 것"; ctx.saveEd("en-" + id3, { x: o3, add: true }).then(function () { msg(root, "목록에 넣었어요: " + o3.n); if (window.toast) toast("에너미 목록에 넣었어요"); }); return; }
      if (a === "to-maker") {
        x = findSrc(b.dataset.src, ctx); if (!x) return;
        ST.mk = { n: x.n, kind: x.kind || "괴력난신", grade: x.grade, lv: x.lv, hp: typeof x.hp === "object" && x.hp ? x.hp.b : (x.hp || 4), hpPer: typeof x.hp === "object" && !!x.hp, tn: x.tn || "", abil: JSON.parse(JSON.stringify(x.abil || [])), uniq: x.uniq ? x.uniq.n + ": " + x.uniq.e : "", mg: x.mg || "", where: x.where || "", lore: x.lore || "", gm: x.gm || "", loot: x.loot || "" };
        ST.tab = "maker"; save(); render(root, ctx); return;
      }
      if (a === "to-npc") {
        x = findSrc(b.dataset.src, ctx); if (!x) return;
        if ((ctx.GM.npc || []).some(function (n) { return n.n === x.n || (n.enemy && n.enemy.cat === x.id); })) { if (window.toast) toast("이미 서고에 같은 이름이 있어요"); return; }
        toNpc(x, ctx, root); return;
      }
      if (a === "open-npc") { if (ctx.go) ctx.go("npc", "n:" + b.dataset.src.slice(2)); return; }
      if (a === "mk-npc") { toNpc(mkObj(), ctx, root); return; }
      if (a === "mk-clear") { ST.mk = blank(); save(); render(root, ctx); return; }
      if (a === "ab-add") { var s = root.querySelector("#en-ab"); if (!s || s.value === "") return; ST.mk.abil.push(JSON.parse(JSON.stringify(abilLib()[Number(s.value)]))); save(); render(root, ctx); return; }
      if (a === "ab-new") { ST.mk.abil.push(A("새 이능", "공격", "1", "1", "접근전 1점.")); save(); render(root, ctx); return; }
      if (a === "ab-del") { ST.mk.abil.splice(Number(b.dataset.i), 1); save(); render(root, ctx); return; }
    });
    function onField(ev) {
      var t = ev.target;
      if (t.dataset.mk) {
        var k = t.dataset.mk; ST.mk[k] = t.type === "checkbox" ? t.checked : t.value;
        if (k === "grade" || k === "kind") {
          if (ST.mk.grade === "이물" && ST.mk.kind === "영물") { ST.mk.hpPer = true; if (Number(ST.mk.hp) < 8) ST.mk.hp = 8; }
        }
        save();
        if (ev.type === "change" || t.tagName === "SELECT" || t.type === "checkbox") render(root, ctx);
        else { /* 글자를 칠 때는 미리 보기만 다시 */ var pv = root.querySelector(".en-maker .en-card"); if (pv) { var tmp = document.createElement("div"); tmp.innerHTML = card(mkObj(), ST.pc, "mk"); var nc = tmp.querySelector(".en-card"); var acts = nc.querySelector(".gm-actions"); if (acts) acts.remove(); pv.replaceWith(nc); } }
        return;
      }
      if (t.dataset.ab != null) { ST.mk.abil[Number(t.dataset.ab)][t.dataset.k] = t.value; save(); return; }
      if (t.dataset.st) {
        var v = t.value; if (t.dataset.st === "pc") v = Math.max(1, Math.min(8, Number(v) || 1));
        ST[t.dataset.st] = v; save();
        if (t.dataset.st === "q") { var keep = t.selectionStart; render(root, ctx); var q2 = root.querySelector("#en-q"); if (q2) { q2.focus(); try { q2.setSelectionRange(keep, keep); } catch (x) { } } }
        else if (ev.type === "change") render(root, ctx);
      }
    }
    root.addEventListener("input", onField);
    root.addEventListener("change", onField);
  }

  window.WX_ENEMY = {
    count: function (GM) { return CAT.length + (GM.npc || []).filter(function (n) { return n.enemy; }).length; },
    draw: function (box, ctx) {
      var root = box.querySelector(".en-root");
      if (!root) { box.innerHTML = '<div class="en-root"></div>'; root = box.querySelector(".en-root"); bind(root, ctx); }
      root._ctx = ctx;
      /* 글을 치는 중이면 다시 그리지 않는다(서고 자료가 바뀔 때마다 불린다) */
      var act = document.activeElement;
      if (ED && root.querySelector("form.en-edit")) return;   /* 고치는 중 */
      if (act && root.contains(act) && (act.tagName === "INPUT" || act.tagName === "TEXTAREA")) return;
      render(root, ctx);
    },
    catalog: CAT,
    load: function (list) { BASE = list || []; merge(); },
    edits: function (ed) { MODS = ed || {}; merge(); },
    fields: fields, read: read, hpOf: hpOf, tnOf: tnOf, list: function () { return CAT; }
  };
})();
