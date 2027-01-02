/* 바깥 사이트용 연결: claude.use("db"/"user")를 파이어베이스로 바꿔 준다.
   db  = Firestore(compat) 그대로. 문서·컬렉션·onSnapshot 모양이 같다.
   user = 구글 로그인. 주인장 = WX_OWNER_EMAIL 계정.
   mcp·artifact(시트 동기화·게시)는 없다 → null. */
window.WX_FB = true;
(function () {
  var cfg = window.WX_FB_CONFIG;
  var ready;
  if (!cfg || !window.firebase) {
    ready = Promise.resolve(null);
  } else {
    firebase.initializeApp(cfg);
    var auth = firebase.auth(), fs = firebase.firestore();
    var first = true;
    ready = new Promise(function (res) {
      auth.onAuthStateChanged(function (u) {
        if (first) { first = false; res({ fs: fs, u: u }); drawLogin(u); return; }
        location.reload(); /* 로그인·로그아웃하면 새로 연다 */
      });
    });
    auth.getRedirectResult().catch(function (e) { toastLogin("로그인하지 못했어요 (" + (e && e.code || "오류") + ")"); });
  }
  function owner(u) { return !!(u && u.email && window.WX_OWNER_EMAIL && u.email.toLowerCase() === String(WX_OWNER_EMAIL).toLowerCase()); }
  function userApi(u) {
    return {
      isOwner: function () { return owner(u); },
      canEdit: function () { return owner(u); },
      can: function (n) { return n === "data.write" ? !!u : null; },
      id: function () { return u ? u.uid : null; },
      me: function () { return u ? { id: u.uid, name: u.displayName || "" } : { id: "", name: "" }; },
      profiles: function (ids) { var o = {}; (ids || []).forEach(function (i) { o[i] = { id: i, name: u && i === u.uid ? (u.displayName || "") : "" }; }); return o; },
      guest: !u
    };
  }
  window.claude = {
    use: function (name) {
      return ready.then(function (r) {
        if (!r) return null;
        if (name === "db") return r.fs;
        if (name === "user") return userApi(r.u);
        return null;
      });
    }
  };
  /* 로그인 단추 */
  function signIn() {
    var p = new firebase.auth.GoogleAuthProvider();
    firebase.auth().signInWithPopup(p).catch(function (e) {
      if (e && /popup-blocked|operation-not-supported/.test(e.code || "")) return firebase.auth().signInWithRedirect(p);
      toastLogin("로그인하지 못했어요 (" + (e && e.code || "오류") + ")");
    });
  }
  function drawLogin(u) {
    function put() {
      var b = document.getElementById("wx-login");
      if (!b) { b = document.createElement("div"); b.id = "wx-login"; document.body.appendChild(b); }
      if (u) {
        b.innerHTML = '<span class="who"></span><button type="button">로그아웃</button>';
        b.querySelector(".who").textContent = (u.displayName || u.email || "로그인됨") + (owner(u) ? " · 주인장" : "");
        b.querySelector("button").onclick = function () { firebase.auth().signOut(); };
        if (owner(u)) addImport(b);
      } else {
        b.innerHTML = '<button type="button" class="in">구글로 로그인</button>';
        b.querySelector("button").onclick = signIn;
      }
    }
    if (document.body) put(); else document.addEventListener("DOMContentLoaded", put);
  }
  function toastLogin(t) { var b = document.getElementById("wx-login"); if (b) b.setAttribute("title", t); try { alert(t); } catch (x) { } }
  /* 주인장 전용: 옛 사이트 자료(JSON 파일) 가져오기. {docs:[{path, data}]} */
  function addImport(box) {
    var lab = document.createElement("label"); lab.className = "imp"; lab.textContent = "자료 가져오기";
    var inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json"; inp.hidden = true;
    lab.appendChild(inp); box.appendChild(lab);
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      f.text().then(function (t) {
        var j = JSON.parse(t), docs = (j && j.docs) || [];
        /* GM 서고(NPC·기보·던전)만 골라 가져올 수 있다. 플레이어 자료(PC·방명록·공지)는 그대로 둔다 */
        /* GM 꾸러미(gmpack): 조각을 통째로 바꾼다. 다른 자료는 건드리지 않는다 */
        var pk = docs.filter(function (d) { return /^gmpack\//.test(d.path || ""); });
        if (pk.length && pk.length === docs.length) {
          if (!confirm("GM 꾸러미(던전 속·에너미·세계관의 GM 글)를 넣을까요?\n" + (/"wipe":/.test(pk.map(function (d) { return d.data && d.data.t || ""; }).join("")) ? "이 꾸러미는 서고의 옛 NPC를 지우고 기보의 옛 사연을 비워요(원본은 gmbak에 보관). PC·방명록은 건드리지 않아요." : "서고의 NPC·기보와 PC·방명록은 건드리지 않아요."))) return;
          var fdb = firebase.firestore(), nm = lab.firstChild; nm.textContent = "넣는 중…";
          fdb.collection("gmpack").get().then(function (s0) { return Promise.all(s0.docs.map(function (x) { return x.ref.delete(); })); })
            .then(function () { return pk.reduce(function (p0, d) { return p0.then(function () { return fdb.doc(d.path).set(d.data); }); }, Promise.resolve()); })
            .then(function () { alert("끝났어요. GM 꾸러미를 넣었어요."); location.reload(); }, function (e) { nm.textContent = "자료 가져오기"; alert("넣지 못했어요: " + (e && (e.code || e.message) || e)); });
          return;
        }
        /* 서고 그림(gmart): 처음 넣은 그림만 갈고, 주인장이 바꾼 그림(u-…, _u)은 그대로 둔다 */
        var art = docs.filter(function (d) { return /^gmart\//.test(d.path || ""); });
        if (art.length && art.length === docs.length) {
          if (!confirm("서고 그림 " + art.length + "개 문서를 넣을까요?\n(직접 바꾼 그림과 다른 자료는 건드리지 않아요)")) return;
          var adb = firebase.firestore(), nl = lab.firstChild, done = 0, miss = 0, k = 0, last = art.filter(function (d) { return d.path === "gmart/_idx"; }), q = art.filter(function (d) { return d.path !== "gmart/_idx"; });
          function one() {
            if (k >= q.length) return Promise.resolve();
            var d = q[k++]; return adb.doc(d.path).set(d.data).catch(function (e) { miss++; console.warn(d.path, e); }).then(function () { done++; nl.textContent = "그림 넣는 중 " + done + "/" + q.length; return one(); });
          }
          Promise.all([one(), one(), one(), one()]).then(function () { return Promise.all(last.map(function (d) { return adb.doc(d.path).set(d.data); })); })
            .then(function () { alert("끝났어요. 그림 " + (done - miss) + "개 저장" + (miss ? ", " + miss + "개 실패(다시 가져오면 돼요)" : "")); location.reload(); }, function (e) { nl.textContent = "자료 가져오기"; alert("넣지 못했어요: " + (e && (e.code || e.message) || e)); });
          return;
        }
        var gm = docs.filter(function (d) { return /^(gmn-|gmg-|gmnpc|gmgibo)/.test(d.path || ""); });
        var gmOnly = false;
        if (gm.length && confirm("GM 서고(NPC·기보) 문서 " + gm.length + "개만 덮어쓸까요?\n(PC·방명록·공지는 건드리지 않아요. 파일에 없는 서고 문서는 지워요. 던전메이커 던전은 남겨요)")) { docs = gm; gmOnly = true; }
        else if (!confirm("전체 " + docs.length + "개 문서를 덮어씁니다. 진행할까요?")) return;
        var fs = firebase.firestore(), i = 0, bad = 0, gone = 0;
        lab.firstChild.textContent = "가져오는 중 0/" + docs.length;
        /* GM 서고만 가져올 때: 파일에 없는 서고 문서(Claude 쪽에서 지운 기보·NPC)를 지운다. dg- 던전 문서는 남긴다 */
        function prune() {
          var have = {}, cols = {};
          docs.forEach(function (d) { have[d.path] = 1; cols[d.path.split("/")[0]] = 1; });
          return Promise.all(Object.keys(cols).map(function (c) {
            return fs.collection(c).get().then(function (s) {
              return Promise.all(s.docs.filter(function (x) { return !have[c + "/" + x.id] && !/^(dg|ed)-/.test(x.id); }).map(function (x) { gone++; return x.ref.delete(); }));
            });
          })).catch(function (e) { console.warn("prune", e); });
        }
        function next() {
          if (i >= docs.length) {
            (gmOnly ? prune() : Promise.resolve()).then(function () {
              alert("끝났어요. " + (docs.length - bad) + "개 저장" + (bad ? ", " + bad + "개 실패" : "") + (gone ? ", " + gone + "개 지움" : "")); location.reload();
            });
            return;
          }
          var d = docs[i++];
          fs.doc(d.path).set(d.data).catch(function (e) { bad++; console.warn(d.path, e); }).then(function () { lab.firstChild.textContent = "가져오는 중 " + i + "/" + docs.length; next(); });
        }
        next();
      }).catch(function (e) { alert("파일을 읽지 못했어요: " + e.message); });
    };
  }
  window.WX_SIGNIN = signIn;
})();
