/* 그림 목록을 하나의 json으로 묶는다 */
const fs = require("fs"), K = require("./kit.js"), out = [];
function add(file, prefix, opt, part) { if (!fs.existsSync(__dirname + "/" + file)) return; let M = require("./" + file); if (part) M = M[part]; Object.keys(M).forEach(id => { K.srand(prefix + id); let v = M[id](), o = {}; if (typeof v !== "string") { o = v; v = o.svg; } out.push(Object.assign({ id: prefix + id, svg: v, defs: K.DEFS }, opt, o, { svg: v })); }); }
add("lm1.js", "lm-", {}); add("lm2.js", "lm-", {}); add("zi.js", "z-", { s: .5 }); add("zx.js", "s-", { s: .5 }); add("tr.js", "t-", { s: 1 });
add("zy.js", "lm-", {}, "LM"); add("zy.js", "s-", { s: .5 }, "Z");
fs.writeFileSync(__dirname + "/set.json", JSON.stringify(out)); console.log(out.length);
