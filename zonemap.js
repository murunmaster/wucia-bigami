/* ═════════ 구역도 — 강호도에서 지역·문파를 고르면 지도 아래에 그 구역도를 그립니다. 자료는 zones.js ═════════ */
(function () {
  var ZD = window.ZONES, GEO = window.WX_GEO, MAPD = window.WX_MAP;
  if (!ZD || !GEO || !MAPD) return;
  
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function byId(list, id) { return (list || []).filter(function (x) { return x.id === id; })[0]; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function sectName(id) { var s = byId(MAPD.sects, id); return s ? s.name : id; }
  function mapForSect(id) { return ZD.maps.filter(function (m) { return (m.sects || []).indexOf(id) >= 0; })[0]; }
  function mapForPlace(id) { return ZD.maps.filter(function (m) { return (m.places || []).indexOf(id) >= 0; })[0]; }

/*ART*/
  var ART = {"lm-akyang":[366,287,179,239],"lm-anyang":[362,290,178,244],"lm-aomen":[365,296,179,248],"lm-baekseong":[305,269,149,235],"lm-beijing":[372,302,185,256],"lm-bugwon":[362,291,178,245],"lm-bukhae":[367,273,178,229],"lm-chengxia":[345,313,170,270],"lm-chenzhou":[362,232,178,198],"lm-cheonchuk":[384,305,190,259],"lm-cheongaeng":[341,227,167,185],"lm-cheonsan":[388,318,194,276],"lm-dali":[388,279,194,233],"lm-dixia":[358,306,176,276],"lm-dongpyeong":[362,240,178,194],"lm-dongyeong":[364,243,179,195],"lm-emei":[387,300,193,262],"lm-gaebong":[364,215,179,169],"lm-gonryun":[387,289,193,251],"lm-haedong":[371,278,184,232],"lm-hangzhou":[379,290,193,238],"lm-hapbi":[362,304,178,258],"lm-hengbei":[362,287,178,249],"lm-hengnan":[383,297,189,259],"lm-huangshan":[364,355,182,306],"lm-huoyan":[384,310,190,269],"lm-hwasan":[364,296,178,256],"lm-hyeopgaekdo":[355,275,174,223],"lm-jinjeong":[362,275,178,229],"lm-jiuhua":[385,242,191,204],"lm-kuqa":[362,295,178,249],"lm-lhasa":[388,274,194,228],"lm-linan":[335,286,165,240],"lm-longhu":[365,282,178,236],"lm-longmen":[378,256,184,212],"lm-luoyang":[362,247,178,201],"lm-maiji":[365,277,178,239],"lm-menggui":[364,279,178,238],"lm-mogao":[362,260,178,224],"lm-moyong":[362,278,178,232],"lm-mudang":[363,277,178,239],"lm-nanjing":[364,283,179,235],"lm-noegong":[378,287,185,241],"lm-penglai":[363,272,179,224],"lm-putuo":[370,266,182,220],"lm-qingcheng":[376,270,183,238],"lm-qinghua":[362,263,178,217],"lm-qiyun":[362,272,178,234],"lm-sanxia":[370,292,182,244],"lm-seoan":[362,281,178,235],"lm-seongdo":[388,225,194,179],"lm-seoyeok":[372,270,178,224],"lm-shaguo":[370,297,181,260],"lm-shanhai":[381,255,194,207],"lm-sungsan":[376,241,184,195],"lm-suzhou":[376,186,192,140],"lm-taishan":[388,288,194,256],"lm-taoyuan":[381,288,187,248],"lm-tomur":[388,274,194,237],"lm-wutai":[388,282,194,242],"lm-wuyi":[362,292,178,240],"lm-xingxing":[381,263,187,217],"lm-yeosan":[345,258,171,221],"lm-yuegang":[373,233,179,183],"lm-yungang":[362,265,178,230],"lm-yungjung":[372,218,178,172],"m-lm-akyang":[362,284,177,237],"m-lm-anyang":[361,286,178,242],"m-lm-aomen":[362,294,177,247],"m-lm-baekseong":[352,276,157,234],"m-lm-beijing":[369,298,183,254],"m-lm-bugwon":[372,287,177,243],"m-lm-bukhae":[368,271,181,228],"m-lm-chengxia":[347,310,174,268],"m-lm-chenzhou":[360,255,177,213],"m-lm-cheonchuk":[385,302,188,258],"m-lm-cheongaeng":[350,255,165,213],"m-lm-cheonsan":[403,318,197,276],"m-lm-dali":[391,276,193,232],"m-lm-dixia":[360,318,175,276],"m-lm-dongpyeong":[370,257,177,213],"m-lm-dongyeong":[362,269,177,222],"m-lm-emei":[394,303,191,261],"m-lm-gaebong":[368,259,177,214],"m-lm-gonryun":[392,292,191,250],"m-lm-haedong":[375,274,183,230],"m-lm-hangzhou":[378,287,192,236],"m-lm-hapbi":[360,300,177,256],"m-lm-hengbei":[369,289,177,247],"m-lm-hengnan":[388,300,188,258],"m-lm-huangshan":[360,353,180,306],"m-lm-huoyan":[388,310,189,268],"m-lm-hwasan":[360,297,176,255],"m-lm-hyeopgaekdo":[364,273,172,222],"m-lm-jinjeong":[366,272,177,228],"m-lm-jiuhua":[392,254,190,212],"m-lm-kuqa":[368,292,177,248],"m-lm-lhasa":[407,271,198,227],"m-lm-linan":[344,284,175,239],"m-lm-longhu":[366,279,177,235],"m-lm-longmen":[376,256,183,213],"m-lm-luoyang":[368,257,177,213],"m-lm-maiji":[363,280,178,238],"m-lm-menggui":[371,279,177,237],"m-lm-mogao":[369,264,177,222],"m-lm-moyong":[363,275,177,231],"m-lm-mudang":[364,280,180,238],"m-lm-nanjing":[360,280,177,233],"m-lm-noegong":[377,283,184,239],"m-lm-penglai":[369,271,177,224],"m-lm-putuo":[369,263,180,218],"m-lm-qingcheng":[372,279,181,237],"m-lm-qinghua":[372,260,177,216],"m-lm-qiyun":[369,274,177,232],"m-lm-sanxia":[368,289,181,242],"m-lm-seoan":[360,277,177,233],"m-lm-seongdo":[404,258,197,214],"m-lm-seoyeok":[374,266,177,222],"m-lm-shaguo":[368,300,180,258],"m-lm-shanhai":[386,260,192,213],"m-lm-sungsan":[376,258,183,214],"m-lm-suzhou":[383,257,190,213],"m-lm-taishan":[398,297,193,255],"m-lm-taoyuan":[378,288,185,246],"m-lm-tomur":[398,277,195,235],"m-lm-wutai":[394,282,193,240],"m-lm-wuyi":[368,294,176,238],"m-lm-xingxing":[378,260,185,216],"m-lm-yeosan":[349,273,176,231],"m-lm-yuegang":[372,271,178,222],"m-lm-yungang":[363,271,176,229],"m-lm-yungjung":[385,257,177,213],"m-s-aomen-bd":[172,134,90,111],"m-s-aomen-dp":[171,128,78,106],"m-s-aomen-gm":[172,128,78,106],"m-s-aomen-jd":[176,136,78,114],"m-s-aomen-pd":[169,142,87,116],"m-s-aomen-sw":[165,151,88,130],"m-s-baekseong-dj":[172,137,78,116],"m-s-baekseong-gl":[172,146,90,125],"m-s-baekseong-gm":[169,128,90,106],"m-s-baekseong-jr":[174,136,78,114],"m-s-baekseong-js":[168,131,88,110],"m-s-baekseong-oj":[164,136,86,116],"m-s-baekseong-so":[174,134,78,114],"m-s-baekseong-yh":[170,127,90,106],"m-s-chengxia-y1":[164,128,86,106],"m-s-chengxia-y2":[171,128,78,106],"m-s-chengxia-y3":[172,128,78,106],"m-s-chengxia-y4":[172,128,78,106],"m-s-chengxia-y5":[173,128,78,106],"m-s-chenzhou-bd":[176,128,78,106],"m-s-chenzhou-ds":[174,128,78,106],"m-s-chenzhou-en":[164,136,88,115],"m-s-chenzhou-gm":[172,136,90,114],"m-s-chenzhou-jj":[172,128,78,106],"m-s-chenzhou-nr":[169,139,90,112],"m-s-cheonchuk-as":[181,131,87,106],"m-s-cheonchuk-bg":[180,141,82,116],"m-s-cheonchuk-dh":[166,146,90,124],"m-s-cheonchuk-kd":[180,136,82,114],"m-s-cheonchuk-vn":[170,128,90,106],"m-s-cheongaeng-aj":[172,135,90,112],"m-s-cheongaeng-gg":[190,135,92,110],"m-s-cheongaeng-gr":[166,133,89,112],"m-s-cheongaeng-hs":[166,130,88,106],"m-s-cheongaeng-jg":[176,134,78,112],"m-s-cheongaeng-sw":[164,128,87,106],"m-s-cheongaeng-yg":[168,134,88,110],"m-s-dixia-bs":[168,127,88,106],"m-s-dixia-cg":[174,136,78,115],"m-s-dixia-gr":[174,134,78,114],"m-s-dixia-gt":[169,127,88,106],"m-s-dixia-hd":[165,136,88,116],"m-s-dixia-jj":[168,127,88,106],"m-s-dongpyeong-sa":[175,136,78,110],"m-s-dongyeong-he":[167,128,86,106],"m-s-dongyeong-kt":[172,129,78,106],"m-s-dongyeong-sk":[169,131,88,106],"m-s-hyeopgaekdo-ga":[171,154,89,127],"m-s-hyeopgaekdo-hg":[168,127,90,106],"m-s-hyeopgaekdo-jd":[176,136,80,110],"m-s-hyeopgaekdo-nc":[166,128,86,106],"m-s-hyeopgaekdo-sb":[172,128,78,106],"m-s-hyeopgaekdo-tg":[168,128,88,106],"m-s-hyeopgaekdo-th":[170,127,88,106],"m-s-hyeopgaekdo-yb":[174,128,78,106],"m-s-hyeopgaekdo-ys":[169,130,89,108],"m-s-linan-dj":[171,132,78,108],"m-s-linan-gp":[171,128,78,106],"m-s-linan-gs":[166,128,88,106],"m-s-linan-hw":[164,131,87,106],"m-s-linan-ig":[174,128,78,106],"m-s-linan-ji":[167,130,88,109],"m-s-linan-jj":[169,136,90,114],"m-s-menggui-bb":[176,128,78,106],"m-s-menggui-bg":[176,130,78,108],"m-s-menggui-hj":[171,136,78,114],"m-s-menggui-jt":[164,128,86,106],"m-s-menggui-mm":[166,128,87,106],"m-s-moyong-aw":[174,135,78,114],"m-s-moyong-dm":[169,128,88,106],"m-s-moyong-hw":[176,132,78,108],"m-s-moyong-jb":[172,129,78,108],"m-s-moyong-sd":[167,138,86,116],"m-s-moyong-ym":[170,133,88,106],"m-s-penglai-bd":[179,130,82,106],"m-s-penglai-dm":[168,136,87,113],"m-s-penglai-hd":[170,138,90,115],"m-s-penglai-sc":[170,137,90,114],"m-s-penglai-ug":[166,134,86,112],"m-s-qinghua-bb":[168,132,88,110],"m-s-qinghua-dm":[176,132,78,110],"m-s-qinghua-dr":[167,128,90,106],"m-s-qinghua-hl":[173,132,78,112],"m-s-qinghua-jt":[166,128,88,106],"m-s-qinghua-mg":[168,128,90,106],"m-s-r-fujian-sy":[170,145,90,124],"m-s-r-hase-st":[182,138,89,116],"m-s-r-namjikrye-hx":[174,158,78,133],"m-s-r-nurgan-hy":[170,130,87,108],"m-s-r-shanxi-sy":[176,128,78,107],"m-s-r-yunnan-ch":[178,133,83,112],"m-s-r-yunnan-sy":[172,128,78,107],"m-s-seoyeok-bh":[170,136,90,110],"m-s-seoyeok-fg":[176,133,82,106],"m-s-seoyeok-sm":[165,129,87,108],"m-s-shaguo-jj":[172,130,78,106],"m-s-shaguo-mg":[173,131,78,108],"m-s-shaguo-sg":[176,134,78,113],"m-s-shaguo-tp":[166,134,89,110],"m-s-shaguo-wg":[172,144,78,120],"m-s-taoyuan-hd":[186,138,90,116],"m-s-taoyuan-ml":[184,133,89,112],"m-s-taoyuan-nb":[166,132,88,106],"m-s-taoyuan-sd":[186,128,92,106],"m-s-taoyuan-tt":[176,136,89,116],"m-s-taoyuan-ug":[175,128,87,106],"m-s-yeosan-cj":[174,128,78,106],"m-s-yeosan-dj":[172,134,90,113],"m-s-yeosan-gw":[175,128,78,106],"m-s-yeosan-sg":[164,128,87,106],"m-s-yeosan-sy":[173,134,78,114],"m-s-yeosan-tb":[171,128,78,106],"m-s-yuegang-db":[171,132,90,108],"m-s-yuegang-ds":[176,133,79,106],"m-s-yuegang-gt":[172,138,78,114],"m-s-yuegang-pg":[168,128,87,106],"m-s-yuegang-sc":[176,131,78,106],"m-s-yuegang-sj":[175,129,78,108],"m-t-autumn":[137,114,67,104],"m-t-bamboo1":[141,116,68,108],"m-t-blossom1":[153,120,76,108],"m-t-blossom2":[124,129,60,118],"m-t-caravan":[170,66,72,54],"m-t-cloud1":[132,50,72,52],"m-t-cloud2":[155,43,78,44],"m-t-cranes":[123,83,58,72],"m-t-danxia":[130,111,64,100],"m-t-dead":[68,100,34,86],"m-t-dune1":[180,63,88,51],"m-t-dune2":[156,63,76,52],"m-t-fishers":[100,54,48,36],"m-t-ger1":[133,63,64,50],"m-t-grass":[144,41,67,38],"m-t-hamlet":[146,68,58,60],"m-t-horses":[148,61,67,50],"m-t-junk":[130,122,62,104],"m-t-junk2":[114,110,55,92],"m-t-karst1":[148,133,72,121],"m-t-karst2":[108,113,53,102],"m-t-loess1":[152,70,74,60],"m-t-mtg1":[180,116,88,104],"m-t-mtg2":[162,104,78,92],"m-t-mtr":[173,106,84,94],"m-t-mts1":[186,123,92,111],"m-t-mts2":[166,114,78,102],"m-t-paddy":[144,90,70,74],"m-t-palm1":[121,110,58,100],"m-t-pine1":[120,116,59,106],"m-t-pine2":[98,106,50,97],"m-t-poplar1":[102,114,50,104],"m-t-rocks":[128,50,55,38],"m-t-serpent":[166,82,94,66],"m-t-snowpine":[120,117,60,106],"m-t-tree1":[148,128,72,118],"m-t-tree2":[131,116,64,106],"m-t-tree3":[110,124,52,113],"m-t-whale":[170,96,78,83],"m-t-willow1":[112,114,52,102],"m-z-academy":[171,135,86,108],"m-z-bridge":[170,112,84,89],"m-z-capital":[156,130,78,108],"m-z-cave":[154,126,77,106],"m-z-cliffz":[166,159,78,138],"m-z-dao":[172,135,84,114],"m-z-desert":[179,128,86,105],"m-z-dock":[160,138,80,115],"m-z-dojo":[160,140,80,115],"m-z-falls":[165,136,80,115],"m-z-farm":[162,121,78,96],"m-z-forest":[163,122,78,97],"m-z-fort":[158,132,80,110],"m-z-garden":[166,113,84,92],"m-z-gate":[166,130,78,108],"m-z-gorge":[164,140,78,118],"m-z-grotto":[157,130,80,108],"m-z-herb":[166,115,78,92],"m-z-hills":[162,112,78,92],"m-z-hq":[166,117,78,96],"m-z-inn":[162,128,78,106],"m-z-isle":[166,132,80,108],"m-z-jail":[164,114,78,93],"m-z-kiln":[156,126,78,104],"m-z-lake":[165,140,78,115],"m-z-manor":[167,115,78,94],"m-z-market":[156,115,78,94],"m-z-mount":[184,128,88,107],"m-z-office":[155,134,78,112],"m-z-palace":[156,132,80,110],"m-z-pass":[186,132,90,110],"m-z-pavilion":[171,130,82,110],"m-z-peakz":[166,149,78,128],"m-z-plank":[165,142,78,120],"m-z-port":[161,112,80,88],"m-z-post":[163,124,78,103],"m-z-revel":[182,126,89,104],"m-z-road":[164,121,78,95],"m-z-ruin":[163,126,78,105],"m-z-sacred":[163,127,78,106],"m-z-shore":[164,118,80,94],"m-z-shrine":[178,130,86,108],"m-z-snow":[176,132,85,110],"m-z-spring":[174,122,84,99],"m-z-stairs":[166,148,78,128],"m-z-steppe":[164,121,78,98],"m-z-summit":[158,148,80,128],"m-z-temple":[166,124,80,103],"m-z-tomb":[166,128,80,108],"m-z-tower":[164,154,78,132],"m-z-town":[176,116,86,94],"m-z-under":[158,125,81,104],"m-z-village":[164,130,78,109],"m-z-waste":[162,130,78,105],"m-z-water":[165,126,78,104],"s-aomen-bd":[162,92,80,68],"s-aomen-dp":[151,102,74,80],"s-aomen-gm":[151,88,74,66],"s-aomen-jd":[151,114,74,92],"s-aomen-pd":[162,108,80,81],"s-aomen-sw":[151,152,74,130],"s-baekseong-dj":[132,122,64,102],"s-baekseong-gl":[151,148,74,126],"s-baekseong-gm":[151,120,74,98],"s-baekseong-jr":[146,120,72,102],"s-baekseong-js":[134,126,66,110],"s-baekseong-oj":[146,120,72,102],"s-baekseong-so":[152,120,74,104],"s-baekseong-yh":[146,120,72,102],"s-chengxia-y1":[152,120,74,104],"s-chengxia-y2":[152,120,74,104],"s-chengxia-y3":[152,120,74,104],"s-chengxia-y4":[152,120,74,104],"s-chengxia-y5":[152,120,74,104],"s-chenzhou-bd":[152,95,74,73],"s-chenzhou-ds":[152,123,74,106],"s-chenzhou-en":[151,119,74,97],"s-chenzhou-gm":[152,116,74,99],"s-chenzhou-jj":[151,96,74,74],"s-chenzhou-nr":[158,116,77,88],"s-cheonchuk-as":[182,124,87,98],"s-cheonchuk-bg":[164,142,83,117],"s-cheonchuk-dh":[151,148,74,126],"s-cheonchuk-kd":[171,120,83,98],"s-cheonchuk-vn":[150,119,73,96],"s-cheongaeng-aj":[160,130,77,106],"s-cheongaeng-gg":[190,112,92,88],"s-cheongaeng-gr":[151,96,74,74],"s-cheongaeng-hs":[152,114,74,90],"s-cheongaeng-jg":[152,120,74,104],"s-cheongaeng-sw":[152,120,74,104],"s-cheongaeng-yg":[154,89,76,64],"s-dixia-bs":[152,120,74,104],"s-dixia-cg":[152,121,74,104],"s-dixia-gr":[152,120,74,104],"s-dixia-gt":[152,120,74,104],"s-dixia-hd":[152,120,74,104],"s-dixia-jj":[152,120,74,104],"s-dongpyeong-sa":[162,110,79,84],"s-dongyeong-he":[152,122,74,104],"s-dongyeong-kt":[162,124,74,100],"s-dongyeong-sk":[162,130,80,105],"s-hyeopgaekdo-ga":[162,156,80,128],"s-hyeopgaekdo-hg":[152,120,74,104],"s-hyeopgaekdo-jd":[164,126,82,100],"s-hyeopgaekdo-nc":[151,129,74,107],"s-hyeopgaekdo-sb":[152,120,74,104],"s-hyeopgaekdo-tg":[152,120,74,104],"s-hyeopgaekdo-th":[152,121,74,104],"s-hyeopgaekdo-yb":[152,120,74,104],"s-hyeopgaekdo-ys":[152,120,74,104],"s-linan-dj":[152,121,74,97],"s-linan-gp":[151,94,74,72],"s-linan-gs":[151,120,74,98],"s-linan-hw":[152,116,74,92],"s-linan-ig":[151,116,74,94],"s-linan-ji":[151,114,74,92],"s-linan-jj":[146,126,71,115],"s-menggui-bb":[154,110,75,88],"s-menggui-bg":[154,101,75,78],"s-menggui-hj":[154,114,75,92],"s-menggui-jt":[154,102,75,79],"s-menggui-mm":[154,126,75,104],"s-moyong-aw":[151,110,74,88],"s-moyong-dm":[156,105,78,83],"s-moyong-hw":[152,134,74,109],"s-moyong-jb":[151,110,74,88],"s-moyong-sd":[151,118,74,96],"s-moyong-ym":[162,90,80,62],"s-penglai-bd":[168,120,82,96],"s-penglai-dm":[162,120,82,96],"s-penglai-hd":[162,139,82,116],"s-penglai-sc":[162,120,82,96],"s-penglai-ug":[162,128,82,105],"s-qinghua-bb":[146,108,72,86],"s-qinghua-dm":[149,118,72,96],"s-qinghua-dr":[148,87,74,65],"s-qinghua-hl":[138,130,68,112],"s-qinghua-jt":[146,79,72,57],"s-qinghua-mg":[146,101,72,79],"s-r-fujian-sy":[156,138,76,125],"s-r-hase-st":[183,130,90,117],"s-r-namjikrye-hx":[152,158,74,134],"s-r-nurgan-hy":[161,93,78,71],"s-r-shanxi-sy":[152,122,74,108],"s-r-yunnan-ch":[171,118,84,106],"s-r-yunnan-sy":[152,125,74,108],"s-seoyeok-bh":[151,118,74,92],"s-seoyeok-fg":[169,100,83,73],"s-seoyeok-sm":[151,130,74,108],"s-shaguo-jj":[152,80,74,56],"s-shaguo-mg":[152,93,74,69],"s-shaguo-sg":[151,110,74,88],"s-shaguo-tp":[152,135,74,111],"s-shaguo-wg":[152,145,74,121],"s-taoyuan-hd":[188,95,92,73],"s-taoyuan-ml":[186,100,90,78],"s-taoyuan-nb":[152,114,74,88],"s-taoyuan-sd":[176,107,93,85],"s-taoyuan-tt":[173,133,86,116],"s-taoyuan-ug":[174,110,85,88],"s-yeosan-cj":[152,120,74,104],"s-yeosan-dj":[152,120,74,104],"s-yeosan-gw":[152,120,74,104],"s-yeosan-sg":[152,120,74,104],"s-yeosan-sy":[152,120,74,104],"s-yeosan-tb":[152,120,74,104],"s-yuegang-db":[152,90,74,64],"s-yuegang-ds":[162,78,80,51],"s-yuegang-gt":[152,82,74,56],"s-yuegang-pg":[151,98,74,76],"s-yuegang-sc":[162,98,80,72],"s-yuegang-sj":[151,120,74,98],"t-autumn":[139,116,68,104],"t-bamboo1":[142,118,69,109],"t-blossom1":[155,122,77,110],"t-blossom2":[126,130,62,118],"t-caravan":[172,68,72,54],"t-cloud1":[132,50,72,52],"t-cloud2":[155,43,78,44],"t-cranes":[124,84,59,72],"t-danxia":[130,112,64,100],"t-dead":[68,102,34,88],"t-dune1":[181,64,89,52],"t-dune2":[156,64,76,53],"t-fishers":[102,56,49,37],"t-ger1":[134,65,64,50],"t-grass":[144,41,67,38],"t-hamlet":[148,70,59,61],"t-horses":[150,62,68,51],"t-junk":[131,124,63,105],"t-junk2":[116,112,56,93],"t-karst1":[149,134,73,122],"t-karst2":[110,114,54,102],"t-loess1":[154,72,74,60],"t-mtg1":[182,116,89,104],"t-mtg2":[163,106,78,93],"t-mtr":[174,107,84,94],"t-mts1":[188,124,92,112],"t-mts2":[168,114,79,102],"t-paddy":[146,91,71,74],"t-palm1":[122,111,59,100],"t-pine1":[122,117,60,106],"t-pine2":[100,107,50,98],"t-poplar1":[104,116,50,104],"t-rocks":[129,52,56,40],"t-serpent":[167,84,94,68],"t-snowpine":[122,118,62,106],"t-tree1":[149,130,73,118],"t-tree2":[132,118,64,106],"t-tree3":[112,126,54,114],"t-whale":[172,98,79,84],"t-willow1":[113,115,52,103],"z-academy":[170,94,86,67],"z-bridge":[171,94,84,70],"z-capital":[152,131,74,109],"z-cave":[152,124,74,106],"z-cliffz":[154,156,74,139],"z-dao":[173,108,84,86],"z-desert":[180,128,87,104],"z-dock":[157,81,77,57],"z-dojo":[158,96,77,72],"z-falls":[164,136,78,116],"z-farm":[152,100,74,74],"z-forest":[161,122,79,98],"z-fort":[151,122,74,100],"z-garden":[167,88,84,66],"z-gate":[151,128,74,106],"z-gorge":[151,138,74,120],"z-grotto":[152,118,74,101],"z-herb":[152,80,74,56],"z-hills":[152,82,74,64],"z-hq":[151,114,74,92],"z-inn":[155,104,74,82],"z-isle":[165,99,81,74],"z-jail":[151,114,74,92],"z-kiln":[151,127,74,105],"z-lake":[162,101,80,76],"z-manor":[156,114,74,92],"z-market":[151,96,74,74],"z-mount":[186,122,89,105],"z-office":[151,92,74,70],"z-palace":[151,131,74,109],"z-pass":[186,117,90,94],"z-pavilion":[172,126,82,110],"z-peakz":[152,146,74,128],"z-plank":[152,138,74,121],"z-port":[162,106,80,82],"z-post":[151,87,74,65],"z-revel":[184,113,90,91],"z-road":[131,90,64,63],"z-ruin":[158,102,74,80],"z-sacred":[151,113,74,91],"z-shore":[165,102,81,78],"z-shrine":[180,89,88,67],"z-snow":[178,130,86,112],"z-spring":[176,90,84,66],"z-stairs":[151,144,74,128],"z-steppe":[154,112,74,88],"z-summit":[152,145,74,128],"z-temple":[164,112,80,90],"z-tomb":[165,87,80,67],"z-tower":[156,155,80,133],"z-town":[178,90,86,68],"z-under":[152,120,74,102],"z-village":[158,90,74,68],"z-waste":[155,110,74,84],"z-water":[162,100,80,78]};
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
/*ART끝*/
  /* 지역 공통 틀에 그 지역의 성도·명승·특별 지역 입구를 채운다 */
  function regionMap(P) {
    var own0 = byId(ZD.maps, "r-" + P.id); if (own0) return own0;
    var specials = ZD.maps.filter(function (m) { return m.prov === P.id; });
    var own = specials.filter(function (m) { return m.slot === "outer"; })[0];
    if (own) return own;
    var tpl = clone(byId(ZD.maps, P.outer ? "tpl-outer" : "tpl-province"));
    var Z = {}; tpl.zones.forEach(function (z) { Z[z.id] = z; });
    var reg = ZD.regions.filter(function (r) { return r[0] === P.name; })[0];
    if (!P.outer) {
      Z.sd.n = P.cap; Z.sd.t = "성도";
      var ms = reg && reg[3] !== "—" ? reg[3].split(/,\s*/) : [];
      Z.ms.home = 0; Z.ms.n = ms.length ? ms[0] + (ms.length > 1 ? " 외" : "") : "명승";
      Z.ms.t = "명승"; Z.ms.e = ms.length ? "명승 구역: " + ms.join(", ") + "." : "아직 정하지 않은 명승 칸.";
    } else { Z.sj.home = 0; }
    specials.forEach(function (m) {
      var z = Z[m.slot]; if (!z) return;
      var names = (m.sects || []).map(sectName).join("·");
      if (m.slot === "sd") z.n = m.name;
      z.t = "입구 · " + names; z.home = 1; z.go = "s:" + m.sects[0];
      z.e = (z.e ? z.e + " " : "") + names + "의 구역도(" + m.name + ")로 들어간다.";
    });
    tpl.name = P.name; tpl.han = P.han; tpl.region = true;
    tpl.where = P.outer ? "세외" : "명나라 지역";
    tpl.attach = "—";
    tpl.note = P.outer ? "세외 공통 틀. 관문은 중원 쪽 지역의 객잔과 이어진다." : "모든 지역이 같은 틀을 쓴다. 붉은 칸을 누르면 그 특별 지역 구역도로 들어간다.";
    return tpl;
  }

  /* ── 지율(地律): 땅마다 다른 이치. 자료는 zones5.js의 WX_JIYUL ── */
  function yulOf(id) { return byId(window.WX_JIYUL || [], id); }
  function yulsOfMap(m) {
    var seen = {}, out = [];
    m.zones.forEach(function (z) { (z.jy || []).forEach(function (q) { if (!seen[q]) { seen[q] = 1; var y = yulOf(q); if (y) out.push(y); } }); });
    return out;
  }
  function provMap(id) { return byId(ZD.maps, "r-" + id) || ZD.maps.filter(function (x) { return x.prov === id && x.slot === "outer"; })[0] || null; }
  /* 한 성의 지율: 성 지도에 걸린 것에, 그 성에 속한 명승·문파 지도에만 걸린 것을 더한다 */
  function yulsOfProv(id) {
    var m = provMap(id), l = m ? yulsOfMap(m) : [], seen = {};
    l.forEach(function (y) { seen[y.id] = 1; });
    return l.concat((window.WX_JIYUL || []).filter(function (y) { return y.prov === id && !seen[y.id]; }));
  }
  /* ── 땅의 얼굴 ── 기본은 마도천하(m- 그림). 율이 풀리면 그 땅이, 한 성의 율이 다 풀리면 온 성이 본디 얼굴로 돌아온다.
     풀린 율은 모두가 읽는 문서 하나(site/notices/items/wx-world)에 적힌다: { yul: { 율id: { t, a(풀린 뒤 한 줄) } } } */
  var WORLD = { yul: {}, view: "" };
  try { if (localStorage.getItem("wx-face") === "old") WORLD.view = "old"; } catch (x) { }
  var KEPT = { sungsan: 1, mudang: 1 };   /* 불이 꺼지지 않은 두 산 */
  var OUTER = { haedong: 1, dongyeong: 1, seoyeok: 1, cheonchuk: 1, shaguo: 1 };   /* 제 별이 지켜 주는 땅 */
  function bound(y) { return !!y && y.w !== "없음"; }
  function freed(id) { return !!WORLD.yul[id]; }
  function held(y) { return bound(y) && !freed(y.id); }
  function provDark(pid) {
    if (WORLD.view === "old" || OUTER[pid]) return false;
    var l = (window.WX_JIYUL || []).filter(function (y) { return y.prov === pid && bound(y); });
    return !l.length || l.some(held);
  }
  function provKey(m) { return m.id === "bukhae" ? "bukhae" : m.id === "bugwon" ? "monggol" : m.prov || ""; }
  function mapDark(m) {
    if (!m || WORLD.view === "old" || KEPT[m.id] || OUTER[m.id]) return false;
    var l = m.region || /^r-/.test(m.id) ? [] : yulsOfMap(m).filter(bound);
    return l.length ? l.some(held) : provDark(provKey(m));
  }
  function zoneDark(m, z) {
    if (WORLD.view === "old" || KEPT[m.id]) return false;
    var to = z.go && z.go.slice(0, 2) !== "p:" ? pick(z.go.slice(0, 1), z.go.slice(2)) : null; if (to && KEPT[to.id]) return false;
    var l = (z.jy || []).map(yulOf).filter(bound); if (l.length) return l.some(held);
    if (z.go) { var g = z.go.split(":"); if (g[0] === "p") return provDark(g[1]); var t = pick(g[0], g[1]); if (t && t !== m) return mapDark(t); }
    return mapDark(m);
  }
  function placeDark(id) { var m = mapForPlace(id) || pick("x", id), p = byId(MAPD.places, id); return m ? mapDark(m) : provDark(p && p.prov || ""); }
  function sectDark(id) { var m = mapForSect(id), s = byId(MAPD.sects, id); return m ? mapDark(m) : s && s.place ? placeDark(s.place) : provDark(s && s.prov || ""); }
  function face(k, dark) { return dark && ART["m-" + k] ? "m-" + k : k; }
  /* 그림 주소. 파일 수에 한도가 있는 Claude 사이트는 작은 그림을 묶음(artpack.js) 하나에 담는다 */
  function url(k) { var d = window.WX_ART_DATA; return d && d[k] ? "data:image/webp;base64," + d[k] : "art/" + k + ".webp"; }
  function kindOfArt(k) { return k.replace(/^m-/, "").charAt(0); }

  /* 푸는 길의 갈래 */
  var YWAY = { "임자": "임자가 있다", "물건": "물건에 깃들었다", "기보": "기보에 매였다", "심처": "깊은 데에 있다", "시련": "시험을 낸다", "사연": "사연이 있다", "없음": "본디 그런 땅이다" };
  function yulState(y) {
    var d = WORLD.yul[y.id];
    return '<p class="yst">' + (y.w ? '<span class="yway">' + esc(YWAY[y.w] || y.w) + "</span>" : "") + (d ? '<span class="yfree">풀렸다</span>' + (d.a ? " " + esc(d.a) : "") : "") + "</p>";
  }
  /* 주인장에게만: 꾸러미(WX_YULGM)에 든 본래의 뜻과 푸는 길, 얼굴을 바꾸는 단추 */
  function yulGm(y) {
    var g = (window.WX_YULGM || {})[y.id]; if (!g) return "";
    var row = function (n, t) { return t ? "<p><b>" + n + "</b> " + esc(t) + "</p>" : ""; }, on = freed(y.id);
    return '<details class="ygm"' + (on ? "" : " open") + '><summary>GM · 푸는 길</summary>' + row("푸는 길", g.p) + row("본래의 뜻 → 지금", g.m) + row("까닭", g.w) + row("실은", g.t) + row("풀린 뒤", g.a) + row("따온 것", g.f) + "</details>" +
      (bound(y) ? '<div class="mlinks"><button type="button" class="btn small' + (on ? "" : " primary") + '" data-yfree="' + y.id + '">' + (on ? "도로 마도천하로" : "풀림으로 바꾸기") + "</button></div>" : "");
  }
  function yulLine(id) {
    var y = yulOf(id); if (!y) return ""; var d = WORLD.yul[id];
    return '<p class="zyul' + (d ? " free" : "") + '" style="--jy:' + y.c + '"><b><a href="#map-y-' + y.id + '">지율 · ' + esc(y.n) + "</a></b> " + (d ? '<span class="yfree">풀렸다</span> ' + esc(d.a || "") : esc(y.r)) + "</p>";
  }
  /* 뿌리: 무엇이 깨어나 이 율이 되었는가 */
  var YKIND = { "무인": "무인의 의념", "장수": "장수의 한", "신화": "옛 신화", "민담": "민담", "괴력난신": "괴력난신", "성현": "성현의 글", "왕조": "망한 왕조", "문파": "문파", "천마": "천마", "별": "북두의 별", "사람": "사람의 약조", "미상": "뿌리를 모른다" };
  function yulRoot(y) {
    return y.k ? '<p class="yk"><span class="ykind">' + esc(YKIND[y.k] || y.k) + "</span>" + esc(y.o || "") + "</p>" : "";
  }
  function yulCard(y) {
    return '<article class="ycard' + (freed(y.id) ? " free" : "") + '" style="--jy:' + y.c + '"><h4><a href="#map-y-' + y.id + '">' + esc(y.n) + '</a><span class="han">' + esc(y.h) + '</span></h4><p class="ys">' + esc(y.s) + "</p>" + yulState(y) + yulRoot(y) + (y.l ? '<p class="yl">' + esc(y.l) + "</p>" : "") + '<p class="yb">' + esc(y.b) + '</p><p class="yr"><b>율</b> ' + esc(y.r) + "</p></article>";
  }
  function yulCards(m) {
    var l = m.region && m.prov ? yulsOfProv(m.prov) : yulsOfMap(m); if (!l.length) return "";
    return '<div class="yset"><div class="lbl">이 땅의 지율 地律</div><div class="ygrid">' + l.map(yulCard).join("") + "</div></div>";
  }
  function bars(ids, x, y, w, h) {
    var l = (ids || []).map(yulOf).filter(Boolean), n = l.length; if (!n) return "";
    return l.map(function (v, i) { return '<rect class="jyb" x="' + (x + w * i / n).toFixed(1) + '" y="' + y + '" width="' + (w / n).toFixed(1) + '" height="' + h + '" rx="1" style="--jy:' + v.c + '"/>'; }).join("");
  }

  /* 그림 한 장: 바닥 가운데가 (x, y)에 오게 세운다. w는 화면 너비 기준 */
  function pic(k, x, y, w, cls) {
    var a = ART[k]; if (!a) return "";
    var c = kindOfArt(k), s = w / (c === "l" ? 366 : c === "t" ? 180 : 147);
    return '<image class="' + (cls || "art") + '" href="' + url(k) + '" x="' + (x - a[2] * s).toFixed(1) + '" y="' + (y - a[3] * s).toFixed(1) + '" width="' + (a[0] * s).toFixed(1) + '" height="' + (a[1] * s).toFixed(1) + '"/>';
  }
  function picH(k, w) { var a = ART[k]; return a ? a[3] * w / (kindOfArt(k) === "l" ? 366 : 147) : 0; }
  function textW(t, f) { var n = 0; String(t).split("").forEach(function (c) { n += /[\u1100-\uffff]/.test(c) ? .96 : c === " " ? .32 : .56; }); return n * f; }
  /* 리본 이름표 */
  function ribbon(t, y, f, o) {
    o = o || {}; f = f || 12; var h = f + 5.5, w = textW(t, f) + (o.dot ? 25 : 14), a = w / 2, tl = 6;
    return '<g class="rb' + (o.cls ? " " + o.cls : "") + '"><path class="rt" d="M' + (-a - tl) + " " + (y + 3) + "H" + (-a + 5) + "V" + (y + h + 3) + "H" + (-a - tl) + "l4 " + (-h / 2) + "zM" + (a + tl) + " " + (y + 3) + "H" + (a - 5) + "V" + (y + h + 3) + "H" + (a + tl) + "l-4 " + (-h / 2) + 'z"/>' +
      '<path class="rm" d="M' + -a + " " + y + "Q0 " + (y + 2.6) + " " + a + " " + y + "V" + (y + h) + "Q0 " + (y + h + 2.6) + " " + -a + " " + (y + h) + 'z"/>' + (o.jy ? '<g transform="translate(0 1.5)">' + bars(o.jy, -a + 3, y + h - 3, w - 6, 2.2) + "</g>" : "") +
      (o.dot ? '<circle class="rd tone-' + o.dot + '" cx="' + (-a + 9) + '" cy="' + (y + h / 2 + 1) + '" r="3.6"/>' : "") +
      '<text x="' + (o.dot ? 5.5 : 0) + '" y="' + (y + h / 2 + 1.2 + f * .35) + '" font-size="' + f + '">' + esc(t) + "</text></g>";
  }
  /* 리본 없이 글씨만 */
  function plain(t, y, f) { return '<text class="pt" y="' + (y + f) + '" font-size="' + f + '">' + esc(t) + "</text>"; }
  /* 판의 결: 땅마다 다른 바탕 */
  var BOARD = {
    gonryun: "snow", bukhae: "snow", cheonsan: "snow", lhasa: "snow", hengbei: "stone", mogao: "sand", maiji: "loess", yungang: "loess", anyang: "loess", seoyeok: "sand", shaguo: "sand", seoan: "loess",
    putuo: "sea", penglai: "sea", yuegang: "sea", aomen: "sea", dongyeong: "sea", linan: "deep", sanxia: "sea", chengxia: "under", dixia: "under", yeosan: "under", menggui: "night", moyong: "night", noegong: "night", jiuhua: "night", qinghua: "porcelain", taoyuan: "peach", hwasan: "peach", bugwon: "steppe",
    hyeopgaekdo: "sea", baekseong: "night", cheongaeng: "grass", "r-hase": "sand", "r-shanxi": "loess", "r-shaanxi": "loess", "r-monggol": "steppe", "r-nurgan": "snow", "tpl-outer": "steppe"
  };
  var DRESS = {
    grass: ["tree1", "tree2", "tree3", "pine2", "hamlet", "rocks", "willow1", "bamboo1"], snow: ["snowpine", "mts1", "mts2", "snowpine", "rocks"], sand: ["dune1", "dune2", "poplar1", "caravan", "rocks", "dead"], loess: ["loess1", "poplar1", "tree2", "rocks", "autumn"], sea: ["junk", "junk2", "fishers", "junk"], deep: ["whale", "rocks"],
    under: ["rocks", "dead"], night: ["dead", "pine2", "rocks"], porcelain: ["cloud1", "cloud2"], peach: ["blossom1", "blossom2", "blossom1", "cranes", "pine2"], steppe: ["grass", "ger1", "horses", "grass", "rocks"], stone: ["pine2", "rocks", "mtg2"]
  };
  var LX = 150, LY = 126, LP = 26;
  function cen(z) { return [LP + LX / 2 + z.at[0] * LX, LP + 78 + z.at[1] * LY]; }
  function goOf(m, z) {
    if (z.go) return z.go;
    if (z.out && m.prov && m.slot !== "outer" && !m.region) return "p:" + m.prov;
    return "";
  }
  function hashOf(t) { var h = 7; String(t).split("").forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 99991; }); return h; }
  /* 손으로 그은 듯 살짝 휜 길 */
  function bend(a, b, k) { var dx = b[0] - a[0], dy = b[1] - a[1]; return "M" + a[0].toFixed(1) + " " + a[1].toFixed(1) + "Q" + ((a[0] + b[0]) / 2 - dy * k).toFixed(1) + " " + ((a[1] + b[1]) / 2 + dx * k).toFixed(1) + " " + b[0].toFixed(1) + " " + b[1].toFixed(1); }
  function cut(a, b, da, db) { var d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; return [[a[0] + u[0] * da, a[1] + u[1] * da], [b[0] - u[0] * db, b[1] - u[1] * db]]; }
  function svgFor(m) {
    var Z = {}, mc = 0, mr = 0, used = {};
    m.zones.forEach(function (z) { Z[z.id] = z; mc = Math.max(mc, z.at[0]); mr = Math.max(mr, z.at[1]); used[Math.round(z.at[0]) + "," + Math.round(z.at[1])] = 1; });
    var W = LP * 2 + (mc + 1) * LX, H = LP * 2 + (mr + 1) * LY + 4, mk = "zar-" + m.id, bd = BOARD[m.id] || "grass", dr = DRESS[bd], MD = mapDark(m);
    var lines = m.links.map(function (l) {
      var a = cen(Z[l[0]]), b = cen(Z[l[1]]), k = ((hashOf(l[0] + l[1]) % 7) - 3) * .022, c = l[2] === "one" ? cut(a, b, 0, 44) : [a, b], d = bend([c[0][0], c[0][1] - 6], [c[1][0], c[1][1] - 6], k);
      return '<g class="zlk"><title>' + esc(Z[l[0]].n + " — " + Z[l[1]].n + " · " + ZD.links[l[2]][0]) + '</title><path class="zl cs ' + l[2] + '" d="' + d + '"/><path class="zl ' + l[2] + '" d="' + d + '"' + (l[2] === "one" ? ' marker-end="url(#' + mk + ')"' : "") + "/></g>";
    }).join("");
    /* 빈칸에는 그 땅의 나무와 바위 */
    var deco = "", r0, c0;
    for (r0 = 0; r0 <= mr; r0++) for (c0 = 0; c0 <= mc; c0++) if (!used[c0 + "," + r0]) {
      var h = hashOf(m.id + c0 + "x" + r0), n = 1 + h % 2, q;
      for (q = 0; q < n; q++) { var h2 = hashOf(h + "d" + q); deco += pic(face("t-" + dr[h2 % dr.length], MD), LP + LX * (c0 + .3 + .42 * ((h2 >> 3) % 10) / 10), LP + LY * (r0 + .36 + .5 * q + .12 * ((h2 >> 5) % 5) / 5), 62 + h2 % 16, "deco"); }
    }
    var boxes = m.zones.slice().sort(function (a, b) { return a.at[1] - b.at[1]; }).map(function (z) {
      var c = cen(z), go = goOf(m, z), k = artOf(z, m), big = k.charAt(0) === "l", w = z.out ? 50 : big ? 102 : z.home ? 92 : 78, D = zoneDark(m, z); k = face(k, D);
      var cls = "zb" + (z.home ? " home" : "") + (z.out ? " out" : "") + (go ? " go" : "") + (z.dg ? " dg" : "") + (D ? " dk" : "");
      var attrs = z.out ? (go ? ' data-go="' + go + '" tabindex="0" role="link"' : "") : ' data-zm="' + esc(m.id) + '" data-zid="' + z.id + '" tabindex="0" role="button"';
      return '<g class="' + cls + (z.out ? "" : " pick") + '" transform="translate(' + c[0] + " " + c[1] + ')"' + attrs + "><title>" + esc(z.n + (z.e ? " — " + z.e : "")) + '</title><rect class="hit" x="-64" y="-74" width="128" height="' + (z.out ? 98 : 112) + '"/><ellipse class="ring" cx="0" cy="-4" rx="' + w * .5 + '" ry="' + w * .13 + '"/>' +
        pic(k, 0, 0, w) + ribbon(z.n, 3, 13, { jy: z.jy, cls: (z.home ? "home" : "") + (z.out ? " out" : "") + (z.dg ? " dg" : "") }) + (z.out ? "" : '<text class="t" y="34">' + esc(z.dg ? (z.id === "sd" ? "성도 · " : "") + "던전 · " + z.dg : z.t) + "</text>") + "</g>";
    }).join("");
    return '<svg class="zmap board-' + bd + (MD ? " dk" : "") + '" viewBox="0 0 ' + W + " " + H + '" style="max-width:' + W + 'px;min-width:' + Math.min(W, Math.max(520, (mc + 1) * 112)) + 'px" role="img" aria-label="' + esc(m.name + " 구역도") + '"><defs><marker id="' + mk + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="13" markerHeight="13" markerUnits="userSpaceOnUse" orient="auto"><path class="zah" d="M0 0L10 5L0 10L3 5z"/></marker></defs>' +
      '<image class="bg" href="art/b-' + bd + '.webp" x="0" y="0" width="' + W + '" height="' + H + '" preserveAspectRatio="xMidYMid slice"/><rect class="night" x="0" y="0" width="' + W + '" height="' + H + '"/>' +
      deco + lines + boxes + '<g class="zfr"><rect x="6" y="6" width="' + (W - 12) + '" height="' + (H - 12) + '" rx="3"/><rect x="11" y="11" width="' + (W - 22) + '" height="' + (H - 22) + '" rx="2"/></g></svg>';
  }
  function tableFor(m) {
    var Z = {}; m.zones.forEach(function (z) { Z[z.id] = z; });
    return '<table class="zt"><thead><tr><th>구역</th><th>성격</th><th>효과</th><th>연결</th></tr></thead><tbody>' +
      m.zones.filter(function (z) { return !z.out; }).map(function (z) {
        var con = m.links.filter(function (l) { return l[0] === z.id || l[1] === z.id; }).map(function (l) {
          var o = Z[l[0] === z.id ? l[1] : l[0]], k = ZD.links[l[2]][0];
          if (l[2] === "one") k = l[0] === z.id ? "일방, 나감" : "일방, 들어옴";
          return esc(o.n) + "(" + k + ")";
        }).join(", ");
        return '<tr><td class="nm' + (z.home ? " home" : "") + '">' + esc(z.n) + '</td><td class="tg">' + esc(z.t) + "</td><td>" + esc(z.e) + "</td><td class=\"cn\">" + con + "</td></tr>";
      }).join("") + "</tbody></table>";
  }
  function legend() {
    return '<ul class="zlegend">' + Object.keys(ZD.links).map(function (k) {
      return '<li title="' + esc(ZD.links[k][1]) + '"><svg width="30" height="10" viewBox="0 0 30 10" aria-hidden="true"><line class="zl ' + k + '" x1="1" y1="5" x2="29" y2="5"/></svg>' + ZD.links[k][0] + "</li>";
    }).join("") + '<li><span class="zsw home"></span>본거지·입구</li><li><span class="zsw out"></span>다른 지도</li><li><span class="zsw jy"></span>지율이 있는 곳</li></ul>';
  }

  function infoBlock(I) {
    if (!I) return "";
    var rows = [["역사", I.hist], ["자연지리", I.geo], ["특이 지형", I.terr], ["강호 설정", I.lore]].filter(function (r) { return r[1]; });
    return '<dl class="zinfo">' + rows.map(function (r) { return "<div><dt>" + r[0] + (r[0] === "강호 설정" ? ' <span class="hint">창작</span>' : "") + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") +
      (I.nb ? '<div><dt>이웃</dt><dd>' + esc(I.nb) + "</dd></div>" : "") + "</dl>";
  }
  function pick(kind, id) {
    if (kind === "s") return mapForSect(id);
    if (kind === "x") {
      var pm = mapForPlace(id); if (pm) return pm;
      var here = MAPD.sects.filter(function (s) { return s.place === id; });
      for (var i = 0; i < here.length; i++) { var m = mapForSect(here[i].id); if (m) return m; }
      return null;
    }
    if (kind === "p") { var P = byId(GEO.provinces, id); return P ? regionMap(P) : null; }
    return null;
  }

  function show(host, kind, id) {
    if (!host) return;
    var m = pick(kind, id);
    if (m) CACHE[m.id] = m;
    if (!m) { host.hidden = true; host.innerHTML = ""; return; }
    var names = (m.sects || []).map(sectName).join("·");
    host.innerHTML =
      '<div class="zhead"><div class="lbl">구역도 區域圖</div><h3>' + esc(m.name) + '<span class="han">' + esc(m.han) + "</span></h3>" +
      '<p class="zmeta">' + (names ? "<span>문파 <b>" + esc(names) + "</b></span>" : "") +
      (m.attach && m.attach !== "—" ? "<span>입구 <b>" + esc(m.attach) + "</b></span>" : "") +
      (m.shape && m.shape !== "공통" ? "<span>모양 <b>" + esc(m.shape) + "</b></span>" : "") + "</p>" +
      (m.mood ? '<p class="zmood">' + esc(m.mood) + "</p>" : "") + (m.note ? '<p class="hint">' + esc(m.note) + "</p>" : "") + infoBlock(m.info) + "</div>" + yulCards(m) +
      '<div class="zscroll">' + svgFor(m) + "</div>" + legend() +
      '<div class="zsel" aria-live="polite"><p class="hint">구역을 누르면 여기에 설명이 열립니다.</p></div>' +
      '<details class="zdetail"><summary>구역 효과와 연결 보기</summary><div class="zscroll">' + tableFor(m) + "</div></details>";
    host.hidden = false;
  }

  function bind(host) {
    if (!host || host.dataset.bound) return; host.dataset.bound = "1";
    function go(t) {
      var p = t.closest && t.closest("[data-zid]");
      if (p) {
        var box = host.querySelector(".zsel"); if (box) { box.innerHTML = card(p.dataset.zm, p.dataset.zid); }
        [].forEach.call(host.querySelectorAll(".zb.on"), function (x) { x.classList.remove("on"); }); p.classList.add("on");
        return true;
      }
      var g = t.closest && t.closest("[data-go]"); if (!g) return false; var v = g.dataset.go.split(":"); location.hash = "map-" + v[0] + "-" + v[1]; return true;
    }
    host.addEventListener("click", function (e) { go(e.target); });
    host.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && go(e.target)) e.preventDefault(); });
  }



  /* ── 구역 설명 카드 ── */
  var TAGDESC = {
    "객잔": "길손이 묵어 가고 소문이 오가는 관도변 객잔.", "시가": "사람과 물건이 몰리는 저잣거리.", "성도": "지역을 다스리는 관부가 있는 큰 고을.",
    "촌락": "논밭과 우물이 있는 작은 마을.", "수변": "배가 닿고 짐이 오르내리는 물가.", "산야": "인적 드문 산과 들. 길보다 짐승 길이 많다.",
    "관문": "길목을 막고 오가는 이를 살피는 관문.", "관청": "관리와 병졸이 지키는 관아.", "본거지": "문파의 본산. 소속이 아니면 오래 머물기 어렵다.",
    "사찰": "승려들이 머무는 절.", "도관": "도사들이 머무는 도관.", "사당": "옛 인물이나 신을 모신 사당.", "수상": "배를 타야 다닐 수 있는 물 위.",
    "석굴": "벼랑에 굴을 파고 불상을 새긴 곳.", "정상": "산꼭대기. 사방이 트여 있다.", "봉우리": "구름 위로 솟은 봉우리.", "협곡": "양쪽 벼랑 사이 좁은 골짜기.",
    "설산": "눈과 얼음이 덮인 높은 산.", "성채": "변경을 지키는 성.", "항구": "바닷배가 드나드는 항구.", "섬": "물로 둘러싸인 땅.", "동굴": "빛이 들지 않는 굴.",
    "폭포": "물이 쏟아져 내리는 벼랑.", "고개": "산을 넘는 고갯길.", "산악": "깊고 험한 산.", "도읍": "나라의 서울.", "도성": "나라의 서울.", "옛 도읍": "옛 왕조의 서울.",
    "성지": "신령하게 여겨지는 곳.", "사막": "물 없는 모래와 돌의 땅.", "잔도": "벼랑에 나무를 박아 건 길.", "벼랑길": "벼랑에 붙어 난 아슬아슬한 길.", "벼랑": "깎아지른 벼랑.",
    "연무장": "무공을 닦는 마당.", "누각": "경치를 내려다보는 높은 누각.", "명산": "이름난 산.", "고을": "관아가 있는 고을.", "산림": "하늘이 안 보일 만큼 짙은 숲.",
    "서원": "선비들이 글을 읽는 서원.", "감옥": "죄인을 가두는 옥.", "장원": "세가의 담장 두른 저택.", "산문": "산으로 드는 문.", "폐허": "무너진 옛 터.", "폐성": "버려진 성.",
    "황야": "끝없이 트인 거친 땅.", "옛 절": "버려진 지 오래된 절.", "탑": "높이 솟은 탑.", "능묘": "임금이나 귀인의 무덤.", "시장": "변경의 장터.", "운하": "사람이 판 물길.", "강": "배가 다니는 강."
  };
  function descOf(z) {
    if (z.d) return z.d;
    var t = String(z.t || "");
    if (t.indexOf("입구") === 0) return "다른 구역도로 들어가는 길목.";
    return TAGDESC[t] || TAGDESC[t.split("·")[0].trim()] || "";
  }
  var CACHE = {};
  /* GM 서고에서 이 구역에 둔 기보 (GM에게만 채워진다) */
  function gmNote(mapId, zid) {
    var f = window.WX_GM_AT; if (typeof f !== "function") return "";
    var list = f(mapId, zid) || []; if (!list.length) return "";
    return '<p class="zgm"><b>GM · 이곳의 기보</b> ' + list.map(esc).join(" · ") + "</p>";
  }
  function card(mapId, zid) {
    var m = CACHE[mapId] || byId(ZD.maps, mapId); if (!m) return "";
    var Z = {}; m.zones.forEach(function (z) { Z[z.id] = z; });
    var z = Z[zid]; if (!z) return "";
    var con = m.links.filter(function (l) { return l[0] === zid || l[1] === zid; }).map(function (l) {
      var o = Z[l[0] === zid ? l[1] : l[0]], k = ZD.links[l[2]][0];
      if (l[2] === "one") k = l[0] === zid ? "일방, 나감" : "일방, 들어옴";
      return esc(o.n) + ' <span class="hint">' + k + "</span>";
    });
    var ds = descOf(z), btn = "";
    var fs = window.WX_FIELD && !z.out ? WX_FIELD.setForZone(z.dg || z.t, z.n) || WX_FIELD.setForZone(z.t, z.n) : "";
    if (fs) btn = '<a class="btn small" href="#map-f-' + fs + '">전장도 · ' + esc(WX_FIELD.setOf(fs).n) + "</a>";
    if (z.go) { var v = z.go.split(":"); btn += '<a class="btn small" href="#map-' + v[0] + "-" + v[1] + '">' + (v[0] === "p" ? "그 지역으로" : "구역도 들어가기") + "</a>"; }
    var ak = face(artOf(z, m), zoneDark(m, z));
    return '<div class="zcard-in">' + (ART[ak] ? '<img class="zpic" src="' + url(ak) + '" alt="" decoding="async">' : "") + '<div class="lbl">구역 · ' + esc(m.name) + '</div><h4>' + esc(z.n) + (z.h ? '<span class="han">' + esc(z.h) + "</span>" : "") + (z.t ? ' <span class="zchip' + (z.home ? " home" : "") + '">' + esc(z.t) + "</span>" : "") + (z.dg ? ' <span class="zchip dg">던전 · ' + esc(z.dg) + "</span>" : "") + "</h4>" +
      (ds ? '<p class="zds">' + esc(ds) + "</p>" : "") + (z.e ? '<p class="zef"><b>효과</b> ' + esc(z.e) + "</p>" : "") + (z.jy || []).map(yulLine).join("") +
      (con.length ? '<p class="zcn"><b>이어진 곳</b> ' + con.join(" · ") + "</p>" : "") + gmNote(mapId, zid) + (btn ? '<div class="mlinks">' + btn + "</div>" : "") + "</div>";
  }
  /* ── 전도 위에 얹는 지역 구역도 ── */
  function proj(at) { return [(at[0] - GEO.lon0) * GEO.c * GEO.k, (GEO.lat1 - at[1]) * GEO.k]; }
  function provName(id) { var p = byId(GEO.provinces, id); return p ? p.name : id; }
  function hubOf(pid, kind) {
    var ZG = window.ZONE_GEO, G = ZG.at["r-" + pid];
    if (G) { var k = kind === "nr" ? "nr" : (G.gj ? "gj" : "gm"); return G[k] || null; }
    return kind === "nr" ? null : (ZG.gate[pid] || null);
  }
  /* 겹친 그림을 서로 밀어 떼어 놓는다(화면 픽셀 기준) */
  function spread(N, box, rounds) {
    var i, j, t, a, b, ox, oy, m;
    for (t = 0; t < (rounds || 260); t++) {
      var pull = t < 190 ? .03 : .004;
      for (i = 0; i < N.length; i++) { a = N[i]; a.x += (a.px - a.x) * pull; a.y += (a.py - a.y) * pull; }
      for (i = 0; i < N.length; i++) for (j = i + 1; j < N.length; j++) {
        a = N[i]; b = N[j]; ox = a.hw + b.hw - Math.abs(a.x - b.x); if (ox <= 0) continue;
        var at = a.y - a.up, ab = a.y + a.dn, bt = b.y - b.up, bb = b.y + b.dn; oy = Math.min(ab, bb) - Math.max(at, bt); if (oy <= 0) continue;
        var wa = a.g ? .75 : b.g ? .25 : .5, wb = 1 - wa;
        if (ox < oy * 1.15) { m = (a.x < b.x || (a.x === b.x && i < j) ? -1 : 1) * ox * .55; a.x += m * wa; b.x -= m * wb; } else { m = (a.y < b.y || (a.y === b.y && i < j) ? -1 : 1) * oy * .55; a.y += m * wa; b.y -= m * wb; }
      }
      if (box) for (i = 0; i < N.length; i++) { a = N[i]; a.x = Math.max(box[0] + a.hw, Math.min(box[2] - a.hw, a.x)); a.y = Math.max(box[1] + a.up, Math.min(box[3] - a.dn, a.y)); }
    }
  }
  function layer(pid, mm, fit) {
    var ZG = window.ZONE_GEO; if (!ZG) return null;
    var m = mm || byId(ZD.maps, "r-" + pid) || ZD.maps.filter(function (x) { return x.prov === pid && x.slot === "outer"; })[0];
    var G = m && ZG.at[m.id]; if (!G) return null;
    var hub = G.gj || G.gm || (ZG.hub && ZG.hub[m.id] && G[ZG.hub[m.id]]);
    var N = [], IX = {}, LK = [], has = {}, explicit = {};
    m.zones.forEach(function (z) { if (G[z.id]) { has[z.id] = 1; if (z.go && z.go.indexOf("p:") === 0) explicit[z.go.slice(2)] = 1; } });
    var pts = m.zones.filter(function (z) { return has[z.id]; }).map(function (z) { return proj(G[z.id]); });
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var bw = Math.max(x1 - x0, 60), bh = Math.max(y1 - y0, 40), box = { x: (x0 + x1) / 2 - bw * .68, y: (y0 + y1) / 2 - bh * .72, w: bw * 1.36, h: bh * 1.44 };
    var F = fit(box), u = F.ppu, small = F.sw < 560, cnt = pts.length, big = (small ? 44 : cnt > 15 ? 62 : cnt < 9 ? 78 : 70), mid = (small ? 30 : cnt > 15 ? 42 : cnt < 9 ? 54 : 48), fs = small ? 10 : 11.5;
    /* 들어가는 곳, 성도, 던전, 율이 있는 곳만 리본을 단다. 나머지는 글씨만 */
    function put(id, p, z, g, name, go) {
      var k = z ? artOf(z, m) : "z-road", w = g || (z && z.out) ? (small ? 24 : 32) : k.charAt(0) === "l" ? big : mid, rb = !z || z.out || z.home || z.go || z.dg || z.id === "sd" || (z.jy || []).length, tw = textW(name, fs) + (rb ? 24 : 6), D = z ? zoneDark(m, z) : provDark(String(go).slice(2));
      k = face(k, D);
      IX[id] = N.length; N.push({ id: id, z: z, k: k, w: w, n: name, go: go, g: !!g, rb: rb, dk: D, px: p[0] * u, py: p[1] * u, x: p[0] * u, y: p[1] * u, hw: Math.max(tw, w * .8) / 2 + (small ? 1 : 6), up: picH(k, w) * .84 + (small ? 0 : 4), dn: fs + (small ? 8 : rb ? 13 : 9) });
    }
    m.zones.forEach(function (z) { if (has[z.id]) put(z.id, proj(G[z.id]), z, false, z.n, z.go || ""); });
    m.links.forEach(function (l) { if (has[l[0]] && has[l[1]]) LK.push([l[0], l[1], l[2] === "one" ? "road" : l[2]]); });
    var P = pid && byId(GEO.provinces, pid);
    if (P) {
      var V = F.vb, cx = [V.x + V.w * .05, V.y + V.h * .08, V.x + V.w * .95, V.y + V.h * .95];
      var edgePoint = function (h, t) {
        var dx = t[0] - h[0], dy = t[1] - h[1], s = Infinity;
        if (dx > 0) s = Math.min(s, (cx[2] - h[0]) / dx); if (dx < 0) s = Math.min(s, (cx[0] - h[0]) / dx);
        if (dy > 0) s = Math.min(s, (cx[3] - h[1]) / dy); if (dy < 0) s = Math.min(s, (cx[1] - h[1]) / dy);
        if (!isFinite(s) || s > 1) s = 1; return [h[0] + dx * s, h[1] + dy * s];
      };
      var ghost = function (nb, fromAt, fid, type) {
        var NP = byId(GEO.provinces, nb); if (!NP) return;
        if (IX["g:" + nb] == null) put("g:" + nb, edgePoint(proj(hub || fromAt), [(NP.bbox[0] + NP.bbox[2]) / 2, (NP.bbox[1] + NP.bbox[3]) / 2]), null, true, provName(nb), "p:" + nb);
        LK.push([fid, "g:" + nb, type, 1]);
      };
      var hubId = G.gj ? "gj" : G.gm ? "gm" : ZG.hub && ZG.hub[m.id];
      (ZG.land[pid] || []).forEach(function (nb) { if (!explicit[nb] && hub) ghost(nb, hub, hubId, "road"); });
      ZG.water.forEach(function (w) {
        var nb = w[0] === pid ? w[1] : w[1] === pid ? w[0] : null;
        if (nb && G.nr && byId(ZD.maps, "r-" + nb) && (ZG.at["r-" + nb] || {}).nr) ghost(nb, G.nr, "nr", "water");
      });
    }
    var B = F.vb; spread(N, [B.x * u + 6, B.y * u + 8, (B.x + B.w) * u - 6, (B.y + B.h) * u - 6]);
    /* 화면 구석의 단추와 빵부스러기를 피한다 */
    N.forEach(function (a) { var rx = (B.x + B.w) * u - a.x, ty = a.y - a.up - B.y * u; if (rx - a.hw < 54 && ty < 122) a.x -= 54 - (rx - a.hw); });
    var lines = LK.map(function (l) {
      var a = N[IX[l[0]]], b = N[IX[l[1]]]; if (!a || !b) return "";
      var d = bend([a.x / u, (a.y - 5) / u], [b.x / u, (b.y - 5) / u], ((hashOf(l[0] + l[1]) % 7) - 3) * .024), c = l[2] + (l[3] ? " ghost" : "");
      return '<path class="zg cs ' + c + '" d="' + d + '"/><path class="zg ' + c + '" d="' + d + '"/>';
    }).join("");
    var nodes = N.slice().sort(function (a, b) { return a.y - b.y; }).map(function (a) {
      var z = a.z, attrs = !z || z.out ? (a.go ? ' data-go="' + a.go + '" tabindex="0" role="link"' : "") : ' data-zm="' + esc(m.id) + '" data-zid="' + z.id + '" tabindex="0" role="button"';
      var cls = z ? (z.home ? " home" : "") + (z.out ? " ghost" : "") + (z.id === "sd" ? " cap" : "") + (z.dg ? " dg" : "") : " ghost"; if (a.dk) cls += " dk";
      return '<g class="mk zn' + cls + '" data-x="' + (a.x / u).toFixed(2) + '" data-y="' + (a.y / u).toFixed(2) + '"' + attrs + "><title>" + esc(z ? z.n + (z.t ? " · " + z.t : "") + (z.e ? " — " + z.e : "") : a.n + " — 이웃 지역. 누르면 그 지역으로 간다.") + '</title><rect class="hit" x="' + -a.hw + '" y="' + -a.up + '" width="' + a.hw * 2 + '" height="' + (a.up + a.dn) + '"/><ellipse class="ring" cx="0" cy="-3" rx="' + a.w * .5 + '" ry="' + a.w * .13 + '"/><g class="spr">' + pic(a.k, 0, 0, a.w) + "</g>" + (a.rb ? ribbon : plain)(a.n, 1.5, fs, { jy: z && z.jy, cls: (z && z.home ? "home" : "") + (!z || z.out ? " out" : "") + (z && z.dg ? " dg" : "") }) + "</g>";
    }).join("");
    CACHE[m.id] = m;
    return { lines: lines, nodes: nodes, box: box, id: m.id };
  }
  /* 지역(p)은 그 지역 지도를, 문파(s)·장소(x)는 전도 위 자리가 정해진 세외 지도만 얹는다 */
  function layerFor(kind, id, fit) {
    if (kind === "p") return layer(id, null, function () { return fit(null); });
    var m = kind === "s" ? mapForSect(id) : kind === "x" ? mapForPlace(id) : null;
    if (!m || !window.ZONE_GEO || !window.ZONE_GEO.at[m.id]) return null;
    return layer(m.prov && byId(GEO.provinces, m.prov) && m.slot === "outer" ? m.prov : null, m, fit);
  }
  window.WXZ = {
    hasSect: function (id) { return !!mapForSect(id); },
    hasPlace: function (id) { return !!mapForPlace(id); },
    pic: pic, picH: picH, ribbon: ribbon, textW: textW, spread: spread, artPlace: function (id) { return face(lmOfPlace(id), placeDark(id)); }, artSect: function (id) { return face(lmOfSect(id), sectDark(id)); },
    provDark: provDark, placeDark: placeDark, sectDark: sectDark, freed: freed, bound: bound, yulState: yulState, yulGm: yulGm, yulWays: YWAY,
    world: function (d) { WORLD.yul = d || {}; }, worldOf: function () { return JSON.parse(JSON.stringify(WORLD.yul)); },
    view: function (v) { if (v != null) { WORLD.view = v; try { localStorage.setItem("wx-face", v); } catch (x) { } } return WORLD.view; },
    img: function (k, cls) { return ART[k] ? '<img class="' + (cls || "lmpic") + '" src="' + url(k) + '" alt="" loading="lazy" decoding="async">' : ""; },
    yul: yulOf,
    provMap: provMap,
    yulsOfProv: yulsOfProv,
    yulMaps: function (id) { return ZD.maps.filter(function (m) { return m.zones.some(function (z) { return (z.jy || []).indexOf(id) >= 0; }); }); },
    moodOf: function (id) { var m = provMap(id); return m && m.mood || ""; },
    yulCard: yulCard,
    yulRoot: yulRoot,
    yulKinds: YKIND,
    layerFor: layerFor,
    card: card,
    show: function (host, kind, id) { bind(host); show(host, kind, id); }
  };
})();
