  /* ── 그림: 명소(lm-)와 구역 종류(z-). 파일은 art/. 이름 앞에 m-가 붙으면 마도천하의 얼굴 ── */
  var PLM = { huashan: "hwasan", songshan: "sungsan", wudang: "mudang", xian: "seoan", kaifeng: "gaebong", kunlun: "gonryun", bogda: "cheonsan", leigong: "noegong", longzhong: "yungjung", yueyang: "akyang", potala: "lhasa", hefei: "hapbi", chengdu: "seongdo", zhending: "jinjeong", dongping: "dongpyeong", karakorum: "bugwon", baikal: "bukhae" };
  var BYNAME = [[/화염산/, "lm-huoyan"], [/성성협/, "lm-xingxing"], [/쿠처/, "lm-kuqa"], [/보거다봉|교주궁/, "lm-cheonsan"], [/혈곡/, "lm-tomur"], [/키질 석굴/, "lm-mogao"], [/용문석굴/, "lm-longmen"]];
  var BYWORD = [
    [/객잔|주막|밥집|주루|여각/, "inn"], [/온천|샘|우물|오아시스/, "spring"], [/폭포/, "falls"], [/가마|도요/, "kiln"], [/약원|약초|차밭|배추/, "herb"], [/논|다락밭|밭$|들판|누에/, "farm"],
    [/마방|역참|파발|마시/, "post"], [/다리|홍교|구곡교|석교/, "bridge"], [/무덤|왕릉|능묘|묘역|고분|빈 관|구리 관|탑림/, "tomb"], [/감옥|옥사|뇌옥|수감/, "jail"], [/서고|서각|장경|학당|서원|책의 방|강학/, "academy"],
    [/대숲|죽림|숲|삼림|갈대/, "forest"], [/사막|모래/, "desert"], [/초원|게르|천막/, "steppe"], [/빙하|설산|얼음|빙벽|만년설/, "snow"], [/섬$|^섬|^군산$|해남|협객도|쓰시마|열도|탐라/, "isle"], [/계단|천 층/, "stairs"], [/봉수|보루|요새|군영|병영|진채/, "fort"]
  ];
  var BYTYPE = [
    [/객잔|객관/, "inn"], [/유흥가/, "revel"], [/땅굴|지하/, "under"], [/성도|도읍|도성/, "capital"], [/궁/, "palace"], [/시가|시장|상점|야간/, "market"], [/항구|해구|강어귀/, "port"], [/나루|수변|운하|수리|제방|강변/, "dock"], [/호수/, "lake"], [/해안|파도/, "shore"], [/수상|강$/, "water"],
    [/절터|폐허|폐성|옛 성터|옛 도읍 터|옛 절/, "ruin"], [/석굴/, "grotto"], [/벼랑 절/, "plank"], [/사찰|승원|절 마을/, "temple"], [/도관/, "dao"], [/사당|탑전/, "shrine"], [/탑/, "tower"], [/묘역|능묘|무덤|비석/, "tomb"], [/감옥|봉인/, "jail"], [/동굴|굴/, "cave"],
    [/본거지|산채/, "hq"], [/저택|장원/, "manor"], [/원림|정자/, "garden"], [/누각/, "pavilion"], [/관청|병영/, "office"], [/관문|장성/, "gate"], [/성채|적진/, "fort"], [/연무장|진법/, "dojo"], [/서원|서각|학당/, "academy"], [/산문|돌계단/, "stairs"],
    [/폭포/, "falls"], [/협곡|계곡/, "gorge"], [/설산|빙판/, "snow"], [/정상|명산|성산/, "summit"], [/봉우리|능선|돌숲/, "peakz"], [/잔도|벼랑길|험로/, "plank"], [/벼랑|바위|벽/, "cliffz"], [/고개|산길|숲길|관도/, "pass"], [/산악/, "mount"], [/성지/, "sacred"], [/사막/, "desert"], [/초원/, "steppe"], [/황야|야외|언덕/, "waste"], [/산림/, "forest"], [/섬/, "isle"], [/샘|온천/, "spring"], [/다리/, "bridge"], [/역참/, "post"], [/차밭|약원/, "herb"], [/가마/, "kiln"], [/고을/, "town"], [/촌락/, "village"], [/별실/, "palace"], [/산야/, "hills"], [/명승/, "pavilion"]
  ];
  function lmOfMap(m) { return m && !m.region && ART["lm-" + m.id] ? "lm-" + m.id : ""; }
  function lmOfPlace(id) { var k = "lm-" + (PLM[id] || id); return ART[k] ? k : ""; }
  function lmOfSect(id) { var s = byId(MAPD.sects, id); return s ? (s.place && lmOfPlace(s.place)) || lmOfPlace(id) : ""; }
  function artOf(z, m) {
    var n = String(z.n || ""), t = String(z.t || ""), i, g = z.go ? z.go.split(":") : null;
    if (z.out) return "z-road";
    if (ART["s-" + m.id + "-" + z.id]) return "s-" + m.id + "-" + z.id;
    if (z.i && ART[z.i]) return z.i;   /* zones5.js의 그림표 */
    if (g && g[0] !== "p") { var a = g[0] === "s" ? lmOfSect(g[1]) : lmOfPlace(g[1]); if (a) return a; }
    for (i = 0; i < BYNAME.length; i++) if (BYNAME[i][0].test(n)) return BYNAME[i][1];
    if (z.home && /본거지/.test(t) && lmOfMap(m)) return lmOfMap(m);
    if (t === "성도") return "z-capital";
    for (i = 0; i < BYWORD.length; i++) if (BYWORD[i][0].test(n)) return "z-" + BYWORD[i][1];
    if (/수상/.test(t) && /호$|이해|백양정/.test(n)) return "z-lake";
    for (i = 0; i < BYTYPE.length; i++) if (BYTYPE[i][0].test(t)) return "z-" + BYTYPE[i][1];
    return "z-hills";
  }
