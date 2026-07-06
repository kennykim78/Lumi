# Lumi 오프라인·에러 계약 (O5)

> 화면별로 "네트워크가 끊기거나 불안정할 때 무엇이 되고, 무엇이 안 되고, 어떻게 안내하는지"의
> 단일 진실원. **오프라인 퍼스트 재설계 아님** — 콘텐츠 팩 캐시 폴백 + 에러 계약이면 충분하다는
> 전제(작업지시서 v4 O5). 무빌드 Vanilla JS. `engine/`·`api/`·`sql/` 무변경.

## 원칙

1. **앱을 절대 백지화하지 않는다.** 콘텐츠 fetch 실패·매니페스트 404·localStorage 차단은 전부
   삼키고(graceful) 캐시/빈값으로 폴백한다. throw·콘솔 에러 0 (`web/contentClient.js` 규약).
2. **로컬 계산 화면은 오프라인 열람 가능.** 오늘·궁합·People 은 엔진(`engine/*.js`)이 **클라이언트에서
   계산**하고 텍스트만 콘텐츠 팩에서 온다. 팩이 한 번이라도 캐시됐으면 네트워크 없이 열린다.
3. **네트워크 필수 화면은 정직하게 안내한다.** 파티(케미 보드 멀티)는 호스트↔게스트 동기가 필수 →
   폴링 N회 연속 실패 시 통일 배너 + 재시도, 복구 시 자동 재개.
4. **모든 안내 문자열은 `t()` 키.** 하드코딩 0(불변 #2). 배너는 `aria-live` + 재시도 ≥48pt(접근성).

---

## 화면별 계약

### 오늘 (renderToday) — 오프라인 열람 **가능** (stale-while-revalidate)

- 계산: `generateDaily(user, date, pack, savedPeople, situation)` — **클라 계산**(`engine/fortune.js`).
- 팩: `loadFortunePack(locale)` → `web/contentClient.js`. 세션당 1회 `_versions.json` 매니페스트를
  확인해 **버전이 바뀐 도메인만** 리페치, 그 외는 localStorage(`lumi:pack:*`)에서 서빙.
- 오프라인 동작(`_resolvePack` `web/contentClient.js:251`):
  1. `ensureManifestChecked` — 매니페스트 fetch 실패 시 **null 로 graceful**(캐시 무효화 안 함 →
     기존 캐시 보존, 백지화 0. `_fetchManifest` `web/contentClient.js:161`).
  2. `readCachedPack` 히트 → **즉시 캐시 반환**(네트워크 미접촉).
  3. 캐시 미스 + 오프라인 → `_fetchPack` null → 엔진이 해당 도메인 skip(구조 출력 유지, 하위호환).
- 요약: **팩이 이전 세션에 캐시됐으면 완전 오프라인 열람.** 최초 방문(캐시 없음)에 완전 오프라인이면
  텍스트 팩이 비어 구조만 렌더(백지화는 아님).

### 궁합 (renderCouple 직접입력·curious) — 오프라인 열람 **가능**

- 계산: `generatePairwise(a, b, ctx, pack, situation)` + `relationAxes` — **클라 계산**(`engine/relationship.js`).
- 팩: `loadEnginePack`/`loadRelationAxesPack` 등, 위와 동일한 캐시 폴백.
- 방/서버 호출 0(2인 직접입력·일방향 curious 는 `api/room.php` 미호출) → 오프라인에서도 결과 산출.
- **소프트잠금(2인 무설치 멀티)만 예외**: 반쪽 결과는 즉시(오프라인 OK), 상대 합류 **해금**은 폴링 필요
  (아래 파티 계약 준용). 오프라인이면 반쪽 결과가 그대로 유지되고 해금만 지연(백지화 아님).

### People (저장된 사람 · renderPeople) — 오프라인 열람 **가능**

- 저장소: `web/savedPeople.js` = localStorage(`safeStorage` 폴백) 진실원. 서버 동기(`api/save.php`)는
  **best-effort** — 실패해도 로컬 유지·throw 0. 목록/궁합 파생은 전부 로컬.

### 파티 / 케미 보드 (mountHostRoom · join.js) — 네트워크 **필수** → 오프라인 안내+재시도+자동재개

- 동기: 호스트·게스트가 `getRoom` 을 2~3초 폴링(`web/poller.js`)해 로스터/보드 상태를 맞춘다.
  오프라인이면 `getRoom` 이 throw(`web/roomClient.js` — 네트워크 실패만 throw) → 폴러 `onError`.
- **폴러 백오프**(`web/poller.js`): 연속 실패마다 지연 ×1.5(base 2.5s → 상한 20s), 성공 시 base(또는
  서버 `nextPollMs`)로 리셋. 폴러는 실패해도 **멈추지 않고 계속 재시도**(자동 재개의 토대).
- **통일 배너**(`web/ui/ConnectionBanner.js`): `onError(err, failCount)` 의 `failCount ≥ 3` 이면
  `t('offline.partyUnstable')` "연결이 불안정해요" 배너 + `t('offline.retry')` 재시도 버튼 노출.
  - 재시도 버튼 → `handle.poke()`(대기 타이머 취소 후 즉시 1회 폴링).
  - **복구**: 다음 폴링 성공 시 `onUpdate` 최상단에서 `connBanner.hide()` → 배너 제거 + 로스터/보드
    갱신 재개(자동 재개). 배너는 `role=status`·`aria-live=polite`·재시도 `.tap`(≥48pt).
  - 배선: 호스트 `web/app.js`(mountHostRoom 폴링), 게스트 `web/join.js`(guest 폴링) **양쪽**.

### 공유 (공유카드 캡처) — 오프라인 **가능**

- `web/capture.js`(html2canvas류 클라 렌더) + `web/share.js` = 로컬 캔버스 합성. 네트워크 불요.
- 공유 시트(navigator.share)/다운로드는 로컬 동작. QR/딥링크 문자열도 로컬 생성(`web/qr.js`).

---

## VN(베트남) 저품질망

- 폴링 **백오프**(위)가 불안정망에서 재시도 폭주를 감쇠 → 서버 부하·배터리 보호.
- O1(런타임 설정/플래그)과 연동: 국가별 폴링 base 간격·임계값은 설정 seam 경유로 조정 가능
  (현재 base 2.5s·임계 3회, 코드 상수 `POLL_INTERVAL_MS`·`OFFLINE_FAIL_THRESHOLD`).
- 콘텐츠 팩은 `_versions.json` 버전 키로만 캐시 → 재접속 시 바뀐 도메인만 재다운로드(대역폭 절약).

---

## 관련 파일

| 관심사 | 파일 |
|--------|------|
| 폴링 백오프·poke·onError(failCount) | `web/poller.js` |
| 콘텐츠 팩 버전 캐시·오프라인 폴백 | `web/contentClient.js` |
| 연결 불안정 배너 컴포넌트 | `web/ui/ConnectionBanner.js` |
| 호스트 파티 배너 배선 | `web/app.js` (mountHostRoom) |
| 게스트 파티 배너 배선 | `web/join.js` |
| 정적 셸 캐시(SW) | `sw.js` (content/api/_versions 미개입) |
| 배너 문자열 | `i18n/{ko,vi}.json` `offline.*` |
| 배너 스타일 토큰 | `public/assets/base.css` `.conn-banner` |
