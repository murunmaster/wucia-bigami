# 무협비가미

무협 TRPG 「무협비가미」의 룰북·무공록·인물지·명부·GM 서고 사이트.

- 정적 파일: GitHub Pages로 그대로 서비스한다.
- 저장소: Firebase(Firestore + 구글 로그인). 설정은 `fb-config.js`, 보안 규칙은 `firestore.rules`.

## 처음 한 번
1. Firebase 콘솔 → Authentication → 로그인 방법 → Google 사용.
2. Authentication → 설정 → 승인된 도메인에 `murunmaster.github.io` 추가.
3. Firestore Database → 규칙 탭에 `firestore.rules` 내용을 붙여 넣고 게시.
4. `fb-config.js`의 `WX_FB_CONFIG`에 웹 앱 설정값을 넣는다.
5. 주인장 계정으로 로그인 → 오른쪽 아래 '자료 가져오기'로 옛 사이트 자료(JSON)를 올린다.

## 권한
| 저장소 | 읽기 | 쓰기 |
|---|---|---|
| 공지 `site/notices/items` | 누구나 | 주인장 |
| 명부 `pcs/{uid}`, 방명록 `guestbook/{uid}` | 누구나 | 본인·주인장 |
| 오의 `pcog/{uid}` | 본인·주인장 | 본인·주인장 |
| GM 서고 `gm…` (GM 꾸러미 `gmpack` 포함) | 주인장 | 주인장 |

주인장 = `fb-config.js`의 `WX_OWNER_EMAIL` 계정(규칙 파일의 이메일과 같아야 한다).

## GM 꾸러미
던전 속, 에너미 목록, 세계관의 GM 글, 서고에 넣을 NPC·기보는 이 저장소에 두지 않는다. 저장소가 공개라 누구나 읽을 수 있기 때문이다.
주인장이 로그인한 뒤 '자료 가져오기'로 꾸러미 파일(`gmpack-import.json`)을 넣으면 Firestore `gmpack`에 들어가고, 주인장에게만 보인다. 꾸러미를 고치면 새 파일을 다시 넣는다.

NPC와 에너미의 그림(초상·전신·토큰)도 같은 까닭으로 저장소에 두지 않는다. 그림 파일(`gmart-import.json`)을 같은 단추로 넣으면 Firestore `gmart`에 들어간다. 서고에서 직접 바꾼 그림은 `gmart/u-…`에 따로 남고, 그림 파일을 다시 넣어도 지워지지 않는다.
전투판의 말 그림은 `rooms/<방>-im` 문서에 그 판에 올린 것만 들어간다.

## 강호도 그림
`art/`의 그림은 모두 이 사이트를 위해 새로 그린 것이다. 땅의 음영과 강줄기는 Natural Earth의 퍼블릭 도메인 자료를 밑바탕으로 썼다.

| 이름 | 무엇 |
|---|---|
| `lm-…` | 명산·도시·문파·특별 지역의 명소 |
| `s-지도-구역` | 특별 지역과 세외의 구역마다 하나뿐인 그림 |
| `z-…` | 구역 종류(객잔, 나루, 동굴…) |
| `t-…` | 나무·바위·배 같은 지형 장식 |
| `b-…` | 구역도 판의 바탕 |
| `m-…` | 위의 그림마다 하나씩 있는 마도천하의 얼굴. 보랏빛으로 물들고 연기가 오른다 |
| `g0`, `g1-열-행` | 전도 바탕과 확대했을 때의 자세한 땅 |

Claude 사이트는 한 판에 파일을 512개까지만 담는다. 그래서 작은 그림은 `artpack.js` 하나로 묶어 거기에만 둔다.

어느 구역에 어느 그림이 서는지는 `zonemap.js`의 `ART`와 그 아래 고르는 규칙이 정한다.

### 땅의 두 얼굴
지도는 처음에 마도천하의 얼굴(`m-…`)로 보인다. 숭산과 무당산, 해동·동영·서역·천축만 본디 모습이다.

- 주인장이 지율 쪽에서 **풀림으로 바꾸기**를 누르면 그 율이 있는 땅이 본디 모습으로 돌아온다. 한 성의 율이 다 풀리면 온 성이 밝아진다. 모두의 지도가 함께 바뀐다.
- 풀린 율은 `site/notices/items/wx-world` 문서 하나에 적는다. 규칙은 따로 고칠 것이 없다(누구나 읽고 주인장만 쓴다).
- 지도 왼쪽 아래 **본디 모습**은 보는 사람의 화면만 바꾼다.

## 그림 그리는 도구 (`tools/art/`)
그림은 모두 코드로 그린다. Node와 Python(Pillow, numpy, scipy, playwright)이 있으면 된다.

| 파일 | 무엇 |
|---|---|
| `kit.js` | 붓과 물감. 나무, 지붕, 성벽, 등, 배 같은 조각 |
| `lm1.js`, `lm2.js` | 명소 |
| `zi.js` | 구역 종류 |
| `zx.js`, `zy.js` | 구역마다 하나뿐인 그림 |
| `tr.js` | 지형 장식 |
| `set.js` | 위의 것을 `set.json`으로 묶는다 |
| `render.py` | 찍어서 종이 결과 테두리를 입힌다. 끝에 `dark`를 붙이면 마도천하의 얼굴을 찍는다 |
| `sheet.py` | 여러 장을 한눈에 늘어놓는다 |
| `ground.py`, `geo.json` | 전도 바탕. Natural Earth 자료를 `tools/art/src/`에 받아 두어야 한다 |
| `boards.py` | 구역도 판의 바탕 |
| `pick.js`, `deploy.py` | 그림을 `art/`로 옮기고 `zonemap.js`에 크기표와 고르는 규칙을 넣는다 |

```
cd tools/art
node set.js
python3 render.py set.json out                  # 본디 모습
python3 render.py set.json out "" dark          # 마도천하
python3 render.py set.json out lm-beijing,z-inn # 몇 장만
python3 deploy.py                               # out/ 에 g0·g1·b- 그림까지 다 있어야 한다
```

`deploy.py`는 `art/`를 비우고 `out/`의 것으로 채운다. 몇 장만 고칠 때는 `art/`에 있는 나머지를 먼저 `out/`으로 옮겨 둔다.
