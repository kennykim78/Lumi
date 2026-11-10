# R3v2-설계 — 두 사람 방 「카드를 골랐다」 여부 1비트(13g) 계약 설계

> 산출 회차: R3v2-설계(Opus 1회) · 지시 = 판정 `0415` §5 행 1 · §5-1 입력 목록 + 판정 `0413` §4-3 ①~⑥ + `0415` §5-1 ⑦⑧
> 기준 HEAD = `1977f07` · 작성 2026-11-10 · ★이 문서는 **설계**다 — 코드 · 장 · `api/` · `sql/` · `web/poller.js` · `content/` 편집 0 · 시험 실행 0 · 브라우저 0
> 읽은 것(편집 0): `api/room.php`(1~653 전문) · `api/db.php:185~205` · `api/ratelimit.php` 머리 · `sql/schema.sql`(rooms · members · lumi_rate_limits) · `sql/migrate.sql:25~68` · `cron/cleanup.php` 머리 · `web/poller.js`(전문) · `web/roomClient.js:1~200` · `web/screens/v2-room.js:1~110` · `web/screens/v2-room-view.js:1~60 · 260~320` · `web/screens/v2-couple-steps.js:15~30 · 255~290 · 585~660 · 1140~1200` · `web/v2Room.test.js:1~60 · 530~550` · `web/flags.js:1~80` · `tools/mock-api.mjs`(전문) · `tools/room-pair-cols.test.mjs:1~165 · 243~253` · `.claude/hooks/deny-guard.mjs:70~127 · 166~215 · 305~319 · 770~850` · `tools/deny-guard.test.mjs:30~50 · 385~430` · spec-v2 10장 §3·§6 · 09장 §2-f(`:157~218`) · 15장 머리 · §1 · 16장 ★10 · 판정 0003(조건 셋) · 0038 §1 · 0041 #1 · 0413 · 0415 · K-035 준비 파일(`_workspace/0413/K035/proposed/content/ko/legal.json` — 현행과 diff) · 컴프 `RC26-P-pair-room.dc.html` 13g 주석 텍스트

---

## 0. 핵심 5줄

1. **계약 = 새 액션 `room.php?action=pick`(POST 몸 `{roomId, memberId}`) + `get` 의 `members[].picked:boolean`(두 사람 방 ∧ 칸 있는 서버만 · 없으면 키 자체 부재)** — DB = `members.picked TINYINT(1) NOT NULL DEFAULT 0` 한 칸 · 쓰기는 리터럴 `SET picked = 1` 하나뿐(되돌리는 길이 구조상 없다) · 시각 칸 · `ON UPDATE` · 레이트리밋 통 0.
2. **폴링 실제값 = 기본 2,500 ms(`poller.js:29` · `v2-room-view.js:36` · `db.php:185` · 목 `:21`) — 0038 인용과 같다. 단 서버 `nextPollMs` 가 매 성공 응답 덮어쓴다([1000, 60000] 클램프 `poller.js:30~31·82`) · 탭이 숨으면 멈춘다(`:101·129`) · 실패 시 ×1.5 백오프 상한 20 s(`:33~35`)** ⇒ 「어긋남 상한 = 한 주기」는 **보이는 탭 ∧ 성공 응답일 때만** 참이다.
3. ★**새로 본 것 둘** — ⓐ 지금 v2 두 사람 방은 걸음 화면에서 **폴링을 안 한다**(호스트는 두 사람이 서면 멈춘다 `v2-room-view.js:271~272` · 게스트는 처음부터 0 · 09장 §2-f) → 4-1b 의 「폴링 응답에서 처음 본 순간」은 **대기 상태 전용 폴러를 새로 세워야** 선다 ⓑ v2 방에는 **사용자가 카드를 고르는 행동이 없다** — 카드는 `pickTwo`(쌍 덱 앞 둘 · 결정론 · `v2-couple-steps.js:262~264`)가 걸음 진입 때 자동으로 정하고 두 기기에서 **같은 두 장**이다 → 비트를 세울 「고른 순간」 사건을 감독이 정해야 한다(§11 D1 · K 아님).
4. ⑦ **「고른 시각은 남지 않습니다」는 DB · 응용 층에서는 참으로 설계할 수 있지만, Cafe24 웹 서버 접근 로그가 켜져 있으면 어떤 설계로도 거짓이 될 수 있다** — 서버가 비트를 알려면 어떤 요청이든 와야 하고 그 요청 줄(시각 · IP · `?action=pick`)이 로그에 남는다. 접근 로그 존재 · 보존 기간은 **미확인**(§10 확인 방법) → K-035 문안을 **복사 전에** 다시 좁힐지 `[KENNY]` 후보(§11 K-a).
5. 플래그 `v2PairReveal`(기본 false · 국가 설정에 안 넣음) · 단계 = 목(옵트인 스위치) → 사람 손 서버 → 클라 · 새 시험 **28**(목 9 · 서버 정적 6 · 클라 13 — 서버 정적 6 은 한시 예외 커밋 뒤) + 의도된 갱신 **7 곳** · 불변 원칙과의 충돌 0(익명 · 무로그인 · 제3자 최소화 · 시드 무접촉 · `engine/` 무변경) — 남는 사람 자리는 고지(K-a)와 한시 예외 손 하나.

---

## 1. 판정 인용 ↔ 실제(대고 적은 것)

| # | 인용(판정) | 실제(파일:줄) | 설계에 미치는 것 |
|---|---|---|---|
| E1 | `0415` §5-1 「`web/v2Room.js` · `web/v2Room.test.js`」 | **`web/v2Room.js` 는 없다**(`git ls-files` 0 매치). 두 사람 방 코드는 `web/screens/v2-room.js`(순수 · DOM 0 · `ROOM_BODY_KEYS` `:25`) + `web/screens/v2-room-view.js`(화면 · 폴링) · 시험 `web/v2Room.test.js` · `web/v2RoomCodeJoin.test.js` | 설계의 파일 이름은 실제 이름으로 적는다 |
| E2 | `0413` 4-1b 「기본 2,500 ms(`0038` 인용 · 대고 적지 않음)」 | `poller.js:29` `DEFAULT_INTERVAL_MS = 2500` · `v2-room-view.js:36` `POLL_INTERVAL_MS = 2500` 를 `intervalMs` 로 넘김(`:288~289`) · 서버 `db.php:185` `ROOM_POLL_MS_DEFAULT = 2500` → `room.php:551` `nextPollMs` · 목 `mock-api:21` `NEXT_POLL_MS = 2500` | **수는 같다(2,500).** 그러나 실효 주기 = 서버 `nextPollMs`(매 성공 응답 `poller.js:109`) · 운영 `config.local.php` 의 `poll_ms` 값은 **미확인**(§13) |
| E3 | `0413` 4-1b 「각 기기가 방 폴링 응답에서 「두 사람 다 골랐다」를 처음 본 순간」 | 호스트 폴러는 두 사람이 서면 **멈춘다**(`v2-room-view.js:271~272` 「더 읽을 것이 없다」) · 게스트는 `mountGuestRoom` 에서 get **한 번**뿐(`:300~320` · 09장 §2-f 「게스트 폴링 0」) | 걸음 중에는 두 기기 다 폴링이 없다 → **대기 상태 ⓐ 에서만 도는 폴러**를 새로 세운다(§2-4) |
| E4 | `0413` E2 「v2 두 사람 방은 이미 걸음 ③ 에서 기기마다 쌍 덱 카드를 고른다」 | 「③」 = 09장 §2-f **이동 ③ 해금**(걸음 넷 전체)이다. 카드는 `setPicksOnce('couple', …, pickTwo(...))` 가 면 고르기 **전에 자동**으로 부른다(`v2-couple-steps.js:594~595`) · `pickTwo` = `deckOrder(pairDeckId(정렬), 날).slice(0,2)` · 두 기기 **같은 두 장**(09장 §2-f 「쌍 덱 앞 두 장도 맞바꿔 1000/1000 같다」) · 카드가 서는 자리 = 걸음 ② 긴장 · ③ 흐름(`:21`) | 「카드를 골랐다」에 해당하는 **사용자 행동이 지금 없다** · 컴프 13g 「내 카드는 앞면 · 상대 카드 자리 열렸어요」는 사람마다 다른 카드(옛 리추얼 13b)를 전제한다 → §11 D1 · D2 |
| E5 | `0413` 2-2 「요청 본문 키 집합이 「기존 + 비트 하나」」 | 지금 몸 키 정본 = `ROOM_BODY_KEYS`(`v2-room.js:25` · 10 키) · `PR2` 는 손질 뒤 호출이 `create|join|get` 셋 밖이면 빨강(`v2Room.test.js:544`) | 새 몸 키 = **`memberId` 하나**(비트의 값은 액션 이름이 든다 · 몸에 `picked` 값 0 — 「거짓」을 보낼 자리가 없게) · R4 · PR2 는 **의도된 갱신**(§6-4) · 꼴 확인 = §11 D3 |
| E6 | `0413` 4-1 ⓑ-3a 「한시 예외(`ROUND_ALLOW`)는 가드 파일이라 에이전트가 못 넣는다」 | 가드 `ROUND_ALLOW`(`:100~122`) 비어 있음(정상) · 항목 꼴 `{ re, why, since }`(커밋 `248e441` ④) · `ALLOW_MAX_AGE = 2`(가드 시험 `:384`) · `MUST_BLOCK` 표본 `migrate.sql`(가드 시험 `:42`)은 ④ 가 닫혀 있음에 기댄다(`:39~41`) | 예외를 `migrate.sql` 까지 열면 표본이 겹쳐 `MUST_BLOCK`·`G8` 이 운다 → 문안에 「표본 옮김」을 같이 적는다(§9) · 2 회차 안에 닫혀야 `G9` 가 안 운다 → **구현 회차 직전에** 연다 |
| E7 | `0413` §4-3 ② 「15장 §1 구성원 칸 한 줄」 | 15장 §1 은 **방 핀(`traces_json`)** 절이고 「1-2 지금 상태 — 핀 0」(구현 0)이다. 구성원 칸 표는 없다 | 한 줄은 §1-2 아래 「핀 밖 칸」 꼴로 단다(§3) · 핀과 무관함을 같은 줄에 적는다 |
| E8 | (판정에 없음) 레이트리밋 | `room_update`·`room_get` 은 `rate_limit` 0 · `create`(10/h)·`join`(30/h)·`resolve`(30/h)만(`room.php:269·328·632`) · 통 = `lumi_rate_limits(rl_key="ip:<ip>:<action>", window_start epoch)`(`schema.sql:153~156`) | 새 액션에 통을 달면 **IP + 시간 창**이 DB 에 남는다 = 「고른 시각」의 거친 칸 → **통 0**(§2-3) |
| E9 | (작업 중 실측) 이 문서를 쓰는 길 | 셸 쓰기 가드(`bash-write` · `editor-only`)는 명령 문자열 안의 **경로처럼 생긴 토큰 전부**를 쓰기 대상으로 센다(가드 `:184~192 · 309~319`) — 이 문서처럼 금지 경로를 **인용만** 해도 막힌다 | 이 회차는 자리표시자로 쓰고 node 로 되돌렸다(내용 손실 0) · 「말하는 것 ≠ 하는 것」 오탐 계열 — §12 S6 |

---

## 2. ① 방 응답 계약

### 2-1. 무엇이 · 어디에

| 층 | 이름 | 타입 · 기본 | 언제 있나 |
|---|---|---|---|
| DB | `members.picked` | `TINYINT(1) NOT NULL DEFAULT 0` | 칸 추가 뒤 모든 구성원 행(파티 방 행도 칸은 있다 · 값은 늘 0) |
| `get` 응답 | `members[].picked` | `boolean`(`(bool)` 정규화) | ★**`kind='pair'` ∧ `$hasPairCols`(day · hour · cal 칸 다 있음) ∧ `picked` 칸 있음** 셋 다일 때만. 하나라도 아니면 **키 자체가 없다**(`null` 도 아니다) |
| 새 액션 | `room.php?action=pick` | POST JSON `{roomId, memberId}` | 두 사람 방 · 그 기기 사람이 자기 id 로만(누가 · 언제 = §2-4) |
| `pick` 응답 | `{roomId, members:[{id, picked}]}` | 키 집합 정확히 이것 | 성공(200) 때만 — 생일 · 이름 · 시 · 음력 · 날 **0**(이미 `get` 으로 공개된 id 와 비트뿐) |

- `create` · `join` · `update` · `resolve` 응답과 몸: **무변경**(몸에 `picked` 를 실어 와도 서버는 안 읽는다 — 미리 참으로 들어오는 길 0 · 시험 MK9).
- 파티 방 `get`: **바이트 무변경**(`ttl` 제외 · `PC9` 꼴).

### 2-2. 한 방향 쓰기 · 하위 호환

- 쓰기 SQL 은 `UPDATE members SET picked = 1 WHERE id = ? AND room_id = ?` **하나**다. 값은 **리터럴 1**(바인딩 0) — 「0 으로 되돌리기」를 요청이 표현할 방법이 없다. ⛔다른 문장이 `picked` 를 쓰는 것 0(정적 시험 RP4).
- 멱등: 이미 1 이면 MySQL `rowCount()` 가 0 이다 → 존재 확인 `SELECT 1 FROM members WHERE id = ? AND room_id = ?` 로 「없음(404)」과 「이미 참(200)」을 가른다(`room_update` `:583~588` 와 같은 꼴).
- **옛 서버(칸 없음 · 액션 모름)**: `pick` → `400 unknown_action`(`room.php:50` 기존 문자열 그대로) · `get` → `picked` 키 부재. **클라 규칙: 나 · 상대 중 한 사람이라도 `picked` 키가 없으면 「서버가 비트를 모른다」(phase `unknown`)** → 13g 없이 **지금 동작 그대로**(대기 0 · 카운트 0 · `pick` 요청도 안 보낸다 — 키가 보인 서버에만 보낸다).
- **칸은 있는데 액션이 없는 서버**(배포 순서 사고): `pick` 400 → phase `unknown` 로 떨어진다(같은 길).
- **새 서버 · 옛 클라**: 모르는 키 `picked` 는 무시된다 — `roomShapeOf`(`v2-room.js:87~96`)는 `hour`·`cal`·`birth` 존재만 보고 여분 키를 거절하지 않는다(실측 읽음). v1 pair 클라(`web/join.js`)는 전수 읽기 안 함(§13).

### 2-3. 오류(기존 문자열 우선 · 새 문자열 1)

| 조건 | 응답 | 근거 |
|---|---|---|
| `roomId` 또는 `memberId` 없음 · 빈 문자열 · 비스칼라 | `400 {error:'missing_fields'}` | resolve 꼴(`room.php:627~630`) |
| 방 없음 | `404 {error:'room_not_found'}` | 기존 |
| 만료(SQL 시계 `expires_at < NOW()`) | `410 {error:'room_expired'}` + `cleanup_expired_rooms()` | join 꼴(`:341~351` · 시간대 사고 0126 — PHP `strtotime` 비교 금지) |
| 파티 방(`kind !== 'pair'`) | `400 {error:'not_pair'}` ★새 문자열 1 | 방어용(정상 클라는 파티에서 안 보낸다 · 시험 CL11) |
| 그 방에 그 memberId 없음 | `404 {error:'room_not_found'}` | 멤버 존재 여부를 따로 알려 주지 않는다(새 문자열 0) |
| 칸 없는 DB(42S22) | `400 {error:'unknown_action'}` | 옛 서버와 **같은 응답** — 클라 갈래 하나 |

- ⛔`rate_limit()` 호출 **0**(E8 — 통이 IP · 시간 창을 DB 에 남긴다). 남용 위험 = 같은 방 멱등 UPDATE 한 행(PK) · `get`·`update` 와 같은 처지(둘 다 통 0).
- ⛔`error_log` 에 roomId · memberId 를 넣는 줄 0(기존 `db_error` 꼴은 예외 메시지만).
- ★**몸에서만 읽는다** — `pick` 은 `raw_input` 의 POST 폼 · GET 쿼리 폴백을 **쓰지 않는다**(쿼리에 memberId 가 실리면 접근 로그 요청 줄에 남는다 · §10). 목도 같다(MK3).

### 2-4. 누가 · 언제 쓰고 읽나

| 행위자 | 언제 | 무엇 |
|---|---|---|
| 그 기기(호스트 · 게스트 각자) | **고른 순간 사건**(§11 D1) 한 번 · 플래그 켜짐 ∧ 최근 `get` 에 `picked` 키 있음 | `pick {roomId, memberId=나}` — 호스트의 나 = `room.hostId` · 게스트의 나 = join 응답 memberId(`recallMember` sessionStorage · 기존) |
| 그 기기 | `pick` 응답 · 대기 폴링 응답 | phase 산출(아래) · ⛔상대 비트 · 상대 카드 흔적을 localStorage · sessionStorage 에 저장 0 · 메모리만 |
| 서버 | `pick` 요청 | 그 행 `picked = 1` · TTL 6 h 로 방과 함께 CASCADE 삭제(`schema.sql:47` · `cleanup.php:21`) |

**phase(순수 함수 · 클라 `web/screens/v2-room.js` 에 둘 자리 · DOM 0)**

```
revealPhase(room, meId) →
  unknown  : room.kind ≠ pair ∨ 구성원 < 2 ∨ 두 구성원 중 하나라도 picked 키 없음
  notYet   : 나.picked = false
  waiting  : 나.picked = true ∧ 상대.picked = false        ← 13g ⓐ
  both     : 나.picked = true ∧ 상대.picked = true         ← 13g ⓑ 3·2·1 시작
```
- 상대만 true · 나 false = `notYet`(상대 비트는 내 카드 공개의 **조건이 아니다** — 헌법 `:115` · 10장 §3).
- ★**「혼자 먼저 열기」는 모든 phase 에서 선다**(`unknown` 포함 — 그때는 지금 동작 그대로가 곧 「혼자 연다」). 상대 비트가 무엇이든 내 카드가 막히는 상태 0(CL6).

**대기 폴러(새 · 기존 `startPolling` 재사용 · 폴러 파일 편집 0)**

- 시작 = phase 가 `waiting` 이 된 순간 · 함수 = `getRoom(roomId)`(기존 GET · 몸 0) · `intervalMs = POLL_INTERVAL_MS`(2,500 · 기존 상수) · 서버 `nextPollMs` 우선(폴러 기본 동작).
- 멈춤 = `both` 를 본 순간 · 「혼자 먼저 열기」 · 화면 이탈(stop 필수 · 누수 0) · 404 · 410(사라짐 화면 · 기존 `roomGoneView('gone')`) · phase `unknown` 으로 떨어짐(서버가 비트를 잃음 → 지금 동작).
- 망 실패 = 기존 `OFFLINE_FAIL_THRESHOLD`(3) 배너 · 「혼자 먼저 열기」 그대로.
- **상대 이탈**: 서버에 이탈 신호가 없다(16장 · `leave` 미구현) → 상대가 안 고르면 `waiting` 은 방 TTL 까지 갈 수 있다. 막다른 길 0 의 근거 = 「혼자 먼저 열기」 상시 + TTL 뒤 404 → 사라짐 화면. ⛔시간 문턱으로 대기를 끊는 규칙은 **짓지 않는다**(새 설계 값 · 필요하면 B8 에서 감독) — 지금 호스트 반쪽 대기 폴러도 같은 처지다.

**3·2·1 시작 기준(4-1b 그대로)** = 그 기기가 `both` 를 **처음 본 응답**(나중에 고른 쪽 = 자기 `pick` 응답 · 먼저 고른 쪽 = 다음 대기 폴링 응답). 서버 시각 · 픽 시각 사용 0. 어긋남 = 먼저 고른 쪽이 최대 **한 실효 주기**(보이는 탭 · 성공 응답 · 기본 2,500 ms + 왕복) 늦다 · ⚠️숨은 탭은 복귀까지 · 실패 백오프 중엔 최대 20 s(E2). 「같은 순간」 문구의 정직성 = B8 브리프(감독 · 0413 4-1b 그대로).

### 2-5. 불변 원칙 맞대기(0413 §2-2 재확인 · 새 충돌 0)

| 원칙 | 이 계약 | 잠금 |
|---|---|---|
| 익명 · 무로그인 | 새 식별자 0 — 기존 memberId(이미 `get` 공개) 위 | MK4 · CL2 |
| 제3자 최소화 · 결과 비공개 | 상대가 아는 것 = 참/거짓뿐 · 응답에 무엇을 · 언제 0 · 상대 기기 저장 0 | MK4 · MK7 · CL4 |
| 결정론(불변 3) · `engine/` 무변경 | 비트는 `roomInputs` · `judgePair` · 덱 · `pairId` · 캐시 키에 안 든다 | CL3(뮤턴트 대조) |
| 첫 선택 고정 | 서버 `0→1` 만 · 카드는 기기 키 그대로 | MK2 |
| 헌법 `:115` | 상대 비트가 내 공개의 조건 0 | CL6 |
| 파티 방 예외 0 | `not_pair` · 파티 get 바이트 무변 · 파티 몸 무변 | MK5 · CL11 · RP5 |
| GA4 0 | 비트 · phase · pick 을 분석 이벤트로 0 | CL12 |

⚠️**알려진 약점(새 결함 아님 · 기록)**: memberId 는 비밀이 아니다(`v2-room.js` 머리 「덧 8」) → roomId 를 아는 사람은 남의 비트를 참으로 만들 수 있다. 영향 = 상대 화면에 거짓 「골랐어요」 · 3·2·1 이 일찍 돈다 · 결과 · 판단 영향 0. `update`(closeFriends · 호스트 강제 없음)와 같은 등급 — 막으려면 기기 비밀 토큰(새 식별자)이 필요하고 그건 범위 밖(선택 §12 S1).

---

## 3. ② 15장 §1 한 줄(코드 트랙 소유 장 · 문안)

★이 회차는 **산출 한도가 이 문서 하나**라 장에 넣지 않았다(§11 D4). 자리 = 15장 「## 1-2. 지금 상태 — 핀 0」 표 **아래**, 「⚠️마이그레이션 주의」 줄 **위**.

> ★**핀 밖 칸 하나 — `members.picked`**(K-034 · 판정 `0413` · 설계 `_workspace/0413/R3v2-design.md`): `TINYINT(1) NOT NULL DEFAULT 0` · 두 사람 방(`kind='pair'`)에서만 읽고 쓴다 · 쓰기 = `pick` 액션의 `SET picked = 1` 하나(`0→1` 한 방향 · 되돌리는 길 0) · ⛔시각 칸 · `ON UPDATE` · `picked_at` 0 · 방 TTL 로 행째 지워진다(CASCADE) · ★**저장된 답이 아니다** — 트레이스 · `relation` · 보드 · 핀(`traces_json`)의 입력 0, 갈래 = 10장 §3 「골랐다 여부」(ⓒ 진행도) · `get` 에는 `$hasPairCols` ∧ 칸 있음일 때만 `members[].picked:boolean` 으로 실리고 그 밖은 키 부재(옛 서버 꼴).

---

## 4. ③ 목 API(`tools/mock-api.mjs`) 변경

**두 단계** — 진짜 `room.php` 가 사람 손 뒤에 오므로, 그 전까지 목이 키를 기본으로 내면 `PC4`(목 get 키 = room.php get 키 · `room-pair-cols.test:138~148`)가 **빨개진다**.

| 단계 | 목 동작 | 스위치 | 그 단계에서 `PC4`·`PC5`·`PC9` |
|---|---|---|---|
| **M**(웹 · 목 커밋 · 플래그 꺼짐) | `pick` 액션 + `members[].picked` — **옵트인** | `LUMI_MOCK_PICK=1` 일 때만 켜짐 · 기본은 지금과 바이트 같음 | 무변경 초록(기본 꺼짐) |
| **S**(한시 예외 뒤 · room.php 같은 웨이브 별 커밋) | 기본 켜짐 · ★옛 서버 흉내 = `LUMI_MOCK_NO_PICK=1`(키 부재 + `pick` 400 `unknown_action`) | `LUMI_MOCK_PICK` 는 지운다(이력 한 줄) | PC4 = 칸 있는 꼴에 `picked` 포함 · PC5(옛 DB) · PC9(파티)는 `picked` 도 뺀다 — **의도된 갱신** |

목 구현 규칙(목 = room.php 와 같은 키 · 같은 순서):
- 저장 = 구성원 객체에 `picked:false`(create · join 때) — ⛔`pickedAt` · `Date.now()` 저장 0.
- `roomPick(inp, res)`: 몸 키만 읽는다(`readInput` 은 쿼리를 섞으므로 `pick` 은 **몸 파싱 결과만** 따로 받는다) → 오류 표 §2-3 순서 그대로(missing_fields → 404 → 410 → not_pair → 멤버 없음 404) → `m.picked = true`(리터럴) → 응답 `{roomId, members}` 의 구성원 = `{id, picked: !!m.picked}` 둘만.
- `roomGet`: `cols ∧ pickOn` 일 때 멤버에 `picked: !!m.picked`.
- 라우터(목 `:373~380`)에 `pick` 한 줄 · `unknown_action` 문구는 room.php 와 같이(지금 문구는 `create|join|get|update` 로 resolve 도 빠져 있다 · 손 0 · §12 S3).
- ⛔목은 레이트리밋을 흉내 내지 않는다(기존 규약 `:217~218`) — 「통 0」 은 RP4(정적)가 든다.

---

## 5. ④ 플래그

- 이름 **`v2PairReveal`** · `web/flags.js` `DEFAULT_FLAGS` 에 `false` 한 키 · ⛔`locale/kr/config.json`·`locale/vn/config.json` 에 넣지 않는다(꺼진 채 커밋 = 설정 미로드 폴백도 false · 설정도 false).
- 켜는 손 = `lumi:flagOverrides`(브라우저 1대 · 기존 규약) · ⛔`?test=` 별칭 0(`TEST_ALIASES` 무변).
- 플래그가 가리는 것(전부): ⓐ `pick` 요청 ⓑ 대기 폴러 ⓒ `picked` 키 읽기(phase 산출 — 꺼지면 늘 `unknown`) ⓓ 13g 화면(B8 재임포트 뒤). 서버 · 목은 플래그를 모른다(키는 무해).
- 켜기 조건(0413 §4-4 그대로): K-035 파일 복사 · 서버 배포(K4) · Cafe24 먼저 → push. ★켜는 커밋은 전수 시험이 수락 칸이다(메모리 「플래그 켜기는 전수 시험이 수락 칸」 · 빈 메모리 조건 충족 때).
- 되돌리기 = 이 값 false 한 곳.

---

## 6. ⑤ 시험 목록(절대수 · 정의로 다시 계산 · 구현 베끼기 0)

### 6-1. 목 계약 — 새 `tools/room-pick.test.mjs`(노드 · 목 in-process `handleMockApi` · `room-pair-cols.test` 의 `call()` 꼴) — **9**

| # | 단언 | 정의(베끼지 않는 근거) | 뮤턴트(빨개져야 한다) |
|---|---|---|---|
| MK1 | 두 사람 방 create+join 뒤 A `pick` → get 에서 A true · B false | §2-1 표 | `roomPick` 이 `room.members[0]` 을 쓰면 B 가 호스트일 때 빨강 |
| MK2 | 한 방향 — `pick` 뒤 create · join · get · update · pick 을 몸 `{picked:false}` · `{picked:0}` 포함 12 변형으로 보내도 A 는 true · 두 번째 pick 200 | §2-2 「리터럴 1」 | `m.picked = !!inp.picked` 사본 → 빨강 |
| MK3 | 오류 표 §2-3 여섯 행 각각 상태 · `error` 문자열 · 실패 뒤 상태 불변 · ★쿼리 `?memberId=` 만 있으면 400 | §2-3 | 쿼리 폴백 허용 사본 → 빨강 |
| MK4 | `pick` 응답 키 집합 = `{roomId, members}` · 구성원 키 = `{id, picked}` 정확히 | §2-1 | 응답에 `birth` 한 키 얹은 사본 → 빨강 |
| MK5 | 두 사람 방 get 최상위 키 = 앞 판 그대로 · 구성원 키 = 앞 판 ∪ {`picked`} · 파티 방 get = 앞 판(`ttl` 제외) 바이트 같음 | §2-1 · PC9 | 파티에도 `picked` 를 싣는 사본 → 빨강 |
| MK6 | 옛 서버 흉내(단계 M: 스위치 꺼짐 · 단계 S: `LUMI_MOCK_NO_PICK=1`) — `picked` 키 0 · `pick` = 400 `unknown_action` | §2-2 | 스위치를 get 만 끄는 사본 → `pick` 쪽에서 빨강(0104 「응답 두 곳 다」 교훈) |
| MK7 | ★시각 0 — `_stores.rooms` 구성원 객체 키 집합 pick 전후 차 = `picked` 값 변화뿐 · 새 키 0 · 저장소 전체에서 pick 전후로 **새로 생긴 수 중 `Date.now()` ±1일 안의 값 0** | 10장 §3 「시각 칸 · 열 · 로그 필드 0」 | `m.pickedAt = Date.now()` 사본 → 빨강 |
| MK8 | 순서 둘 — A→B: B 의 `pick` 응답에서 둘 다 true(요청 1) · A 는 다음 get 1 회에서 둘 다 true / B→A 대칭 | 4-1b | `pick` 응답을 `{ok:true}` 로 줄인 사본 → 「나중 쪽 즉시」에서 빨강 |
| MK9 | create · join 몸에 `picked:true` → 새 구성원 false | §2-1 | join 이 `inp.picked` 를 읽는 사본 → 빨강 |

### 6-2. 서버 정적 — 같은 파일 RP 묶음(★단계 S 커밋에서만 들어온다 · PHP 실행 0 · 실측 원자료 = 기존 수동 하네스 `tools/room-pair-cols-harness.mjs` 꼴 확장) — **6**

| # | 단언 |
|---|---|
| RP1 | `migrate.sql` 에 `ALTER TABLE members ADD COLUMN IF NOT EXISTS picked TINYINT(1) NOT NULL DEFAULT 0;` 정확히 한 줄 · members 에 DATETIME · TIMESTAMP · `ON UPDATE` · `picked_at` 추가 0 |
| RP2 | `schema.sql` CREATE members 에 같은 칸 · 같은 타입 |
| RP3 | `PC4` 확장 — 목 get 키 = room.php get 키(`$e['picked'] =` 포함) · 옛 DB 꼴 · 파티 꼴 각각 |
| RP4 | `function room_pick(` 구간: `rate_limit(` 0 · `error_log(` 에 memberId · roomId 변수 0 · `SET picked = 1` 리터럴 1 · 파일 전체에서 `picked` 를 쓰는 SQL = 그 하나 · GET 쿼리 · 폼 읽기 0(몸 전용 분기만) |
| RP5 | `kind` 가 pair 아니면 `not_pair` · 만료 비교가 SQL 안(`expires_at < NOW()`) · `strtotime` 0 |
| RP6 | `room_get` 의 `picked` 싣기가 `$isPair` ∧ `$hasPairCols` 조건 안 · 칸 없음(42S22) 폴백이 `is_missing_column` 을 부른다(PC10 꼴) |

### 6-3. 클라 — 새 `web/v2RoomPick.test.js`(노드 · DOM 0 · 목 in-process 또는 fetch 대역) — **13**

| # | 단언 | 뮤턴트 |
|---|---|---|
| CL1 | 플래그 꺼짐 — 호스트 · 게스트 전 흐름 호출 목록(URL · 몸 키)이 지금과 같다 · `action=pick` 0 · 대기 폴러 0 | 플래그 무시 사본 → 빨강 |
| CL2 | 플래그 켜짐 — `pick` 몸 키 = `{roomId, memberId}` 정확히 · memberId = 그 기기의 나(호스트 = `hostId` · 게스트 = join memberId) | 상대 id 를 보내는 사본 → 빨강 |
| CL3 | ★결정론 — 쌍 표본 36(N3 과 같은 집합) × 비트 네 조합: `roomInputs` 깊은 같음 · `judgePair(나, 상대, 방의 날)` 트레이스 JSON **바이트 같음** · `pairDeckId` · 캐시 키 같음 | `picked` 를 사람 `id` 또는 ctx 에 꽂은 사본 → 빨강(「울릴 것 먼저」) |
| CL4 | 상대 비트 무저장 — 흐름 뒤 두 기기 localStorage · sessionStorage 키 집합 = 앞 판과 같음 · 값 덤프에 `picked` 0 | 상대 비트를 키에 적는 사본 → 빨강 |
| CL5 | `revealPhase` 표 — 키 부재 · 구성원 1 · 파티 · 2×2 = 정의(§2-4)대로 | `waiting` 과 `notYet` 을 뒤바꾼 사본 → 빨강 |
| CL6 | 「혼자 먼저 열기」 가 phase 다섯 전부에서 선다(뷰모델 `canOpenAlone(phase) === true`) | `waiting` 에서 false 인 사본 → 빨강 |
| CL7 | 대기 폴러 수명 — `waiting` 에서만 시작 · `both` · 혼자 열기 · 이탈 · 404 · 410 · `unknown` 각각에서 stop 1 · 타이머 잔여 0(주입한 `startPolling` 대역의 시작 · 멈춤 횟수) | stop 빠뜨린 사본 → 빨강 |
| CL8 | 4-1b 순서 둘 — 나중 쪽은 자기 `pick` 응답에서 `both`(추가 get 0) · 먼저 쪽은 대기 폴링 **틱 1 회** 안에 `both`(ms 가 아니라 틱 수로 잰다 · 날짜 · 시계 무관) | 나중 쪽이 get 을 한 번 더 기다리는 사본 → 빨강 |
| CL9 | 상대 안 옴 · 방 사라짐 — `waiting` + get 404 → `roomGoneView('gone')` · 망 실패 3 회 → 배너 + 혼자 열기 유지 | 404 를 대기 유지로 삼는 사본 → 빨강 |
| CL10 | 옛 서버 — 플래그 켜짐 + get 에 `picked` 부재 → phase `unknown` · `pick` 요청 0 · 화면 = 플래그 꺼짐과 같은 흐름 | 키 부재를 false 로 읽는 사본 → 빨강(대기 영원) |
| CL11 | 파티 방 — 플래그 켜짐에서도 파티 create · join · get 몸 · 호출 바이트 같음(N1 확장) · `pick` 0 | 파티에서 pick 을 보내는 사본 → 빨강 |
| CL12 | GA4 — 흐름 전체 `track` 대역 호출 인자에 `pick` · `picked` · `reveal` 0 | pick 때 이벤트 하나 쏘는 사본 → 빨강 |
| CL13 | i18n — 새 키 수 ko = vi(vi 값 `[VI-TODO]`) · ⚠️**수 N 은 B8 재임포트 뒤 확정**(지금 0 · 이 칸만 수가 비어 있다 — 짓지 않는다) | — |

### 6-4. 의도된 갱신(빨개지는 것이 맞다 · 같은 커밋에 적는다) — **7 곳**

1. `web/screens/v2-room.js:25` `ROOM_BODY_KEYS` + `'memberId'`(R4 · `v2Room.test.js:96~108`).
2. `web/v2Room.test.js:544` PR2 정규식 `(create|join|get)` → 플래그 켜진 판에서만 `|pick`(꺼진 판은 그대로 — CL1 이 든다).
3. `.claude/skills/lumi-qa/policy-notices.mjs:299` PR2 note 문구(편집 소유자 미확인 §13).
4. `tools/room-pair-cols.test.mjs` PC4 · PC5 · PC9(단계 S 만).
5. `web/flags.js` `DEFAULT_FLAGS` + 1 키(플래그 키 수를 세는 잠금이 있으면 그것 — 못 찾았다 §13).
6. 09장 §2-f R4 행 키 목록(`… code, roomId}` + `memberId` · 「`pick` 몸 = 두 사람 방 · 플래그 켜짐만」) — **감독 소유 장**이라 감독 손.
7. `tools/deny-guard.test.mjs:42` `MUST_BLOCK` 표본(§9 — 한시 예외를 넣는 손과 같은 커밋).

### 6-5. 이 목록이 **못 보는 것**(상위 조항)

- 실서버 PHP 실행 · 실 DB(RP 는 정적 · 원자료 = 수동 하네스) · Cafe24 접근 로그(§10) · 실기기 둘의 실제 어긋남 ms(CL8 은 틱 수 · 기기 시계 0) · 숨은 탭 · 백오프 중 어긋남(정의상 상한 없음 — 적어만 둔다) · 13g 화면 글자 · 배치(B8 뒤 브라우저 시험 · 지금 0) · reduced-motion.
- 수 28 · 7 은 **이 설계 목록의 개수**다 — 돌린 결과가 아니다.

---

## 7. 폴링 주기 실제값(대고 적은 것)

| 자리 | 값 | 파일:줄 |
|---|---|---|
| 폴러 기본 | 2,500 ms | `web/poller.js:29` |
| 클램프 | [1,000, 60,000] ms | `web/poller.js:30~31 · 82` |
| 서버 지시 우선 | 매 성공 응답 `nextPollMs` 채택 | `web/poller.js:78~86 · 109` |
| 실패 백오프 | 기본 × 1.5^(n−1) · 상한 20,000 ms | `web/poller.js:33~35 · 93~96` |
| 숨은 탭 | 틱 · 예약 멈춤 · 복귀 즉시 1 회 | `web/poller.js:101 · 129 · 144~151` |
| 두 사람 방 화면이 넘기는 값 | 2,500 ms | `web/screens/v2-room-view.js:36 · 289` |
| 서버 기본 | 2,500 ms · `config.local.php` 의 `poll_ms` 로 덮음 | `api/db.php:185~205` · `room.php:551` |
| 목 | 2,500 ms 고정 | `tools/mock-api.mjs:21 · 272` |
| 운영 실제 `poll_ms` | **미확인** | 서버 `~/lumi_config/config.local.php`(값을 찍지 않고 isset · 정수 여부만 `php -r` 로) |

⇒ `0038` 「기본 2,500 ms」 = **맞다**(전사 오류 아님). 「3 초 카운트다운 중 2.5 초를 놓칠 수 있다」도 보이는 탭 · 성공 응답 기준으로 맞다. 「최악 60 초」는 서버가 상한까지 감속했을 때다 · 실패 백오프(20 s)와 숨은 탭(무한)은 그 문장 밖이다.

---

## 8. `room.php` 응답 모양(지금 · 실제 읽음)

- `get` 성공(`:534~557`): `{id, code, hostId, kind, members:[{id, nickname, birth(, hour, cal)}], country, locale, createdAt(ms), ttl(s), closeFriends, openedAt(ms|null), nextPollMs(, day)}` — `hour` · `cal` · `day` 는 `$hasPairCols = $isPair ∧ $hasDay ∧ $hasMemberCols`(`:511`)일 때만 · 구성원 질의는 pair 면 `id, nickname, birth, hour, cal` 시도 → 42S22 면 옛 칸(`:489~508`).
- `get` 오류: `400 missing_roomId` · `404 room_not_found`(만료 방은 lazy cleanup 뒤 **404** — get 에는 410 이 없다 · `:437 · 480~482`).
- `update`(`:565~615`): `{roomId, closeFriends, openedAt}` · 레이트리밋 0 · 호스트 강제 0.
- `join` 만료 = SQL 안 비교 → 410(`:341~351`) · `resolve` 도 같음(`:634~641`).
- ⇒ 새 `pick` 의 만료 갈래는 join · resolve 꼴(410) · 대기 폴러가 받는 `get` 은 만료 뒤 **404** 라 클라는 `ROOM_GONE`(`v2-room-view.js:38` — 두 문자열 다 든다)으로 같이 처리한다.

---

## 9. ⑥⑧ 서버 파일 한시 예외 줄 문안(감독이 받아 K 로 올린다 · 넣는 손 = 사람)

**`.claude/hooks/deny-guard.mjs` 의 `ROUND_ALLOW` 에 들어갈 항목(문안 · 꼴 = `248e441` ④):**

```js
  // ⑤ R3v2 — 두 사람 방 「골랐다 여부」 한 비트(K-034 · 판정 0413 · 설계 _workspace/0413/R3v2-design.md) — 열림 <연 회차>.
  //    범위 = members.picked 한 칸 + room.php pick 액션 하나 + get 의 members[].picked 한 키. 표 밖은 그대로 DENY_PATHS.
  //    닫힘 = 단계 S 커밋 + qa 끝 → 감독이 지운다(ALLOW_MAX_AGE 2 · 안 지우면 G9 가 운다).
  { re: /(^|[\/])(api[\/]room\.php|sql[\/](schema|migrate)\.sql)$/,
    why: 'R3v2 두 사람 방 골랐다 여부 비트 한 칸(추가만) — room.php · schema.sql · migrate.sql 세 파일만',
    since: '<연 회차 4자리>' },
```

같은 손 · 같은 커밋에 따라와야 하는 것(안 하면 가드 시험이 운다 — E6):
- 가드 시험 `:42` 의 `MUST_BLOCK` 표본 `migrate.sql` → `apply-migrations.sh`(0364 ④ 때와 같은 옮김 · 수 33 그대로) — 닫힐 때 되돌림.
- `report.php` 표본(가드 시험 `:48`)은 그대로 예외 밖(확인만).
- 여는 시점 = **단계 S 를 실제로 칠 회차**(`since` 에서 2 회차 안에 닫혀야 한다) — R3v2-구현이 웨이브 끝(R5 뒤)이므로 **지금 열지 않는다.**

**사람에게 올릴 한 줄(K 문안 · 감독이 번호를 붙인다):**
> 「두 사람 방 카드 같이 열기(13g)를 위해, 서버 파일 셋(room.php · schema.sql · migrate.sql)에 '카드를 골랐는지 여부' 칸 하나와 그것을 쓰는 요청 하나만 더하도록 가드를 잠시 열어도 될까요? 시각 · 카드 내용은 저장하지 않고, 작업이 끝나면 감독이 바로 닫습니다.」

---

## 10. ⑦ 「고른 시각은 남지 않습니다」 — Cafe24 접근 로그까지 참인가

### 10-1. 층별 판정

| 층 | 이 설계에서 시각이 남나 | 근거 |
|---|---|---|
| DB 칸 | **남지 않는다** | `picked` 에 시각 0 · `members` 에 `ON UPDATE` 칸 0(`created_at` 은 `DEFAULT CURRENT_TIMESTAMP` 만 · `schema.sql:41`) · RP1 |
| 레이트리밋 표 | **남지 않는다(설계 조건)** | `pick` 에 `rate_limit` 0(§2-3) — 달면 `lumi_rate_limits` 에 `ip:<ip>:room_pick` + `window_start`(1 시간 창)가 남는다 = 거친 「고른 시각」 + IP |
| PHP `error_log` | 정상 경로 0 · DB 오류 때만 예외 메시지(id 0) | §2-3 |
| ★웹 서버 접근 로그(Apache) | **설계로 막을 수 없다 — 로그가 켜져 있으면 남는다** | 아래 10-2 |
| MariaDB binlog · general log(공유 DB) | **미확인** — 켜져 있으면 `UPDATE … SET picked = 1` 이벤트 시각이 남는다 | 공유 호스팅 DB 설정은 우리 손 밖 |

### 10-2. 접근 로그 — 왜 설계로 못 막나

- 브라우저가 Cafe24 로 **직접** 요청한다(Vercel 은 정적만 · `cors.php` 하이브리드 CORS) ⇒ 접근 로그의 클라 IP = 사용자 IP.
- 흔한 Apache 접근 로그 꼴(combined)은 요청마다 **IP · 초 단위 시각 · 요청 줄(경로 + 쿼리) · 상태 · 응답 바이트 · 리퍼러 · UA** 를 남긴다. POST 몸은 안 남는다. ⚠️Cafe24 가 이 꼴을 쓰는지는 미확인(10-3).
- 비트를 쓰는 길 셋을 견줬다:

| 길 | 로그에 남는 것 | 「고른 시각」 복원 |
|---|---|---|
| W1 따로 보내기(이 설계 · POST `room.php?action=pick`) | 그 요청 한 줄 · 같은 IP 의 앞뒤 GET `room.php?action=get&roomId=<id>` 줄 | **초 단위로 복원된다**(IP 로 방에 묶인다 — roomId 는 get 쿼리에 있다) |
| W3 기존 폴링 GET 에 싣기(`get&picked=1`) | 쿼리에 그대로 | 더 나쁘다(memberId · 값이 요청 줄에) — **기각** |
| W4 폴링을 POST 로 바꿔 몸에 싣고 주기 · 응답 길이를 고정 | 요청 줄은 매번 같다 | 그래도 **대기 폴링이 시작되는 시각**(먼저 고른 쪽) · **끝나는 시각**(둘 다)이 주기 정밀도로 보인다 · 폴러 계약 · 서버 부하 변경 → **기각**(이득 없이 비용만) |

⇒ **서버가 비트를 알려면 어떤 요청이든 고른 순간 근처에 와야 하므로, 접근 로그가 켜진 서버에서 「고른 시각이 어디에도 남지 않는다」는 어떤 설계로도 거짓이 될 수 있다.** 설계로 참을 보장할 수 있는 문장은 「**따로 저장하지 않는다**(DB · 응용)」까지다.
- ⚠️이건 13g 만의 문제가 아니다 — 지금 있는 create · join · 폴링 get 도 같은 처지인데 개인정보처리방침에 접속 기록 · IP 언급이 **0 회**다(`content/ko/legal.json` 에서 「IP」 0 · 「접속 기록」 0 · 「로그」 3 = 전부 「로그인」 · node 로 센 값) · 레이트리밋 표에 IP 가 창 2 개 길이(1 시간 창이면 ~2 시간)까지 남는 것(`ratelimit.php:13 · 249`)도 고지에 없다 → 0415 §2-5 고지 목록에 **N6** 후보로 올린다(§12 S5).

### 10-3. 확인 상태 = **미확인** · 확인 방법(전부 읽기 · 서버 쓰기 0)

1. 접근 로그가 있는지 · 꼴 — 등록 IP PC 에서 SSH 읽기로 홈 디렉터리와 `~/logs` · `~/log` 목록만 본다(제한 셸 · stat · wc 없음) · 로그 파일이 보이면 **내용 한 줄도 찍지 말고** 파일 이름 · 날짜만(보존 기간은 가장 오래된 파일 날짜로).
2. 보존 기간 · 수집 여부 — Cafe24 호스팅 관리 화면(웹로그 · 접속 통계 메뉴) 확인 또는 Cafe24 고객센터 문의: 「웹호스팅 Apache 접근 로그를 남기는가 · 꼴 · 보존 기간 · 사용자가 끄거나 줄일 수 있는가 · POST 몸은 남지 않는가」.
3. DB 로그 — mysql 에서 `SHOW VARIABLES LIKE 'log_bin'` · `'general_log'` · `'expire_logs_days'`(읽기 · 공유 DB 권한상 안 보일 수 있다 — 안 보이면 그것도 「미확인」으로 적는다).
4. 운영 `poll_ms` — `php -r` 로 isset · is_int 만(값 · 비밀 출력 0).
- 이 회차가 안 한 이유: 산출 한도(설계 문서 1) · 운영 서버 접속은 이번 지시 밖.

---

## 11. `[KENNY]` 후보 · 감독 질문

**`[KENNY]` 후보(감독이 번호를 붙여 올린다)**

- **K-a(K2 · 법무 · 비블로킹이지만 K-035 복사 앞)** — K-035 안 1 의 「어떤 카드를 골랐는지와 **고른 시각은 남지 않습니다**」는 §10 때문에 접근 로그가 켜진 서버에서 거짓이 될 수 있다. 준비 파일(`_workspace/0413/K035/proposed/content/ko/legal.json`)이 **아직 복사 전**이라 지금 좁히면 비용이 작다. 감독 · 설계가 정할 수 없다(법무 문언). 선택지(문안 확정은 감독 · 결정은 Kenny):
  ① 「고른 시각은 **따로 저장하지 않습니다**」로 좁힌다(DB · 응용 층에서 참 · 접근 로그는 말하지 않음)
  ② ① + 서비스 전반의 「서버 접속 기록(IP · 시각)」 한 문장을 §44 고지 한 장에 묶는다(접근 로그 보존 기간을 §10-3 으로 먼저 확인해야 쓸 수 있다 · N6 과 같이 닫힌다)
  ③ 안 1 그대로(접근 로그는 서비스가 「남기는」 것이 아니라고 본다)
  - 설계자 기울기 = ②(①은 지금 바로 참 · ②는 13g 밖의 기존 공백까지 한 번에 닫는다). 법무 판단이 아니다.
- **K-b(사람 손 · K-024 꼴)** — §9 한시 예외 한 줄. 묻는 때 = 단계 S 를 칠 회차 직전(ALLOW_MAX_AGE 2).
- 불변 원칙(익명 · 무로그인 · 제3자 최소화 · 결정론 시드 · `engine/` 무변경)과 부딪혀 Kenny 에게 갈 것: **0**.

**감독 질문(K 아님 · 판정 자리)**

- **D1 「고른 순간」 사건** — v2 방에는 카드를 고르는 사용자 행동이 없다(E4). 비트를 세울 사건 후보: ⓐ 해금 ③ 의 **면 고르기 확정**(「걸음 시작」 또는 「고르지 않는 길」 — `draw(face)` · 카드 뜻이 이 순간 렌즈로 정해진다 · 카드에 닿는 유일한 사용자 선택) ⓑ 카드가 처음 서는 **걸음 ② 에 닿은 순간** ⓒ B8 에서 새로 그리는 「카드 열기 전」 손(새 행동 = 09장 「걸음 추가 ⛔」 · 0413 S6 「새 카드 0」 과 부딪힐 수 있다). 계약(§2)은 사건과 무관하게 선다 — 사건은 **B8 브리프 앞**에 정하면 된다. 설계자 기울기 = ⓐ(새 행동 0 · 새 슬롯 0).
- **D2 13g 그림의 「내 카드 / 상대 카드 자리」** — v2 방에서 두 기기의 카드는 **같은 두 장**이다(정역만 보는 사람 생일로 다를 수 있다). 「상대 카드 앞면은 기기 밖으로 안 나간다」(컴프 주석)는 v2 에서 지킬 대상이 거의 없고, 「상대 카드 자리 열렸어요」는 같은 카드를 상대도 본다는 사실과 어긋날 수 있다 → B8 브리프가 다시 그릴 몫(0413 §6 「옛 판을 옮기는 것이 아니다」를 한 단 더 좁힌다).
- **D3 몸 키** — 0413 2-2 「기존 + 비트 하나」를 이 설계는 「`memberId` 하나 · 값은 액션 이름」으로 읽었다(몸에 `picked:true` 를 싣는 꼴은 「false 를 보낼 자리」를 만든다). 감독이 다른 꼴을 원하면 MK2 · CL2 · `ROOM_BODY_KEYS` 갱신이 같이 바뀐다.
- **D4 15장 한 줄을 넣는 손** — 0413 §4-3 은 「이 행(설계)이 넣는다」인데 이번 호출은 산출을 이 문서 하나로 묶었다 → R3v2-구현 첫 커밋으로 옮길지 감독이 정한다(문안은 §3).

---

## 12. 선택(부채 · 리스크 — 범위 밖 · 하지 않는다)

- S1 memberId 무인증 쓰기(§2-5 약점) — 막으려면 기기 비밀 토큰(join 응답에 1 회 · 새 식별자) · 익명 원칙과는 안 부딪히지만 새 칸 · 새 고지라 지금 안 한다.
- S2 대기 폴링 비용 — 상대가 안 오면 보이는 탭 하나가 TTL 까지 2.5 s 마다 get(최대 8,640 회/6 h). 지금 호스트 반쪽 대기와 같은 처지 · 서버 `poll_ms` 밸브가 있다.
- S3 `unknown_action` 문구가 `resolve` 를 빠뜨림(`room.php:50` · 목 `:379`) — 이력 · 손 0.
- S4 v1 pair 방(`day` 없음 · VN v1)에는 `$hasPairCols` 가 false 라 `picked` 가 안 실린다 — 의도(v2 전용) · MK5 가 v1 꼴 표본 하나를 더 들면 좋다.
- S5 N6(접속 기록 · 레이트리밋 IP 고지 공백) — 13g 와 무관하게 이미 있는 고지 공백(§10-2).
- S6 셸 쓰기 가드 오탐(E9) — 금지 경로를 **인용만** 하는 `_workspace/` 산출도 막힌다. 고치는 손은 가드 소유자(감독) · 지금 손 0.

---

## 13. 미확인

- Cafe24 Apache 접근 로그 존재 · 꼴 · 보존 기간 · MariaDB binlog · general log — **미확인**(§10-3 방법 넷).
- 운영 `config.local.php` 의 `poll_ms` 실제 값(기본 2,500 을 덮었는지) — 미확인.
- `web/join.js`(v1 pair) · `web/boardView.js` 가 응답 구성원 키를 열거해 여분 키에 반응하는 곳이 있는지 — `Object.keys(m…)` grep 0 매치까지만 · 전수 읽기 안 함.
- `web/flags.test.js` 에 플래그 키 개수 단언이 있는지 — grep 으로 못 찾았다(없다고 단정 안 함).
- `.claude/skills/lumi-qa/policy-notices.mjs` 의 편집 소유자 — 미확인.
- 라이브 컴프에 v2 판 13g 가 이미 있는지 — `RC26-P-pair-room.dc.html` 의 13g 주석 텍스트만 읽었다 · `render_preview` 0 · 커버리지 매트릭스 미실행.
- `tools/room-pair-cols-harness.mjs` 를 확장할 때 「칸은 있는데 액션이 없는 서버」 꼴을 하네스가 만들 수 있는지 — 미독.
- 판정 0003 · 0038 · 0041 은 grep 한 줄 · 해당 절만 읽었다(전문 아님).
- 시험 실행 0 — 위 줄 번호는 HEAD `1977f07` 에서 읽은 값이다.
