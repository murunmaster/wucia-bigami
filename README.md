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

## 강호도 그림
`art/`의 그림은 모두 이 사이트를 위해 새로 그린 것이다. 땅의 음영과 강줄기는 Natural Earth의 퍼블릭 도메인 자료를 밑바탕으로 썼다.

| 이름 | 무엇 |
|---|---|
| `lm-…` | 명산·도시·문파·특별 지역의 명소 |
| `s-지도-구역` | 특별 지역과 세외의 구역마다 하나뿐인 그림 |
| `z-…` | 구역 종류(객잔, 나루, 동굴…) |
| `t-…` | 나무·바위·배 같은 지형 장식 |
| `b-…` | 구역도 판의 바탕 |
| `g0`, `g1-열-행` | 전도 바탕과 확대했을 때의 자세한 땅 |

어느 구역에 어느 그림이 서는지는 `zonemap.js`의 `ART`와 그 아래 고르는 규칙이 정한다.
