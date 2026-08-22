# 미러 ↔ 컴프 아트보드 매핑표 (기계 산출)

> **이 표가 단일 출처다.** 미러 헤더의 `SOURCE(... L37-65 ...)` 라인 범위 주석은 쓰지 마라 —
> 라이브가 커질 때마다 썩는다(262KB→423KB 로 자라 기존 범위는 이미 딴 곳을 가리킨다).
> 갱신: `node tools/comp-mirror-diff.mjs --map --write` (라이브 재임포트 직후 반드시 재생성).
> ⚠️ 이 파일은 **생성물**이다 — 손으로 쓴 내용을 여기 적으면 다음 생성 때 지워진다(실제로 한 번 지웠다).
> 사고·판정 기록은 `.Lumi_doc/lumi-comp-extraction-incidents.md` 에.

> **방향이 반대인 표가 하나 더 있다** — `lumi-comp-coverage-matrix.md`(아트보드 → 구현).
> 이 표는 행이 **미러**라 코드가 없으면 행 자체가 없다 — 라이브에 도착한 미구현 아트보드는
> 여기서 **원리적으로 안 보인다**(2026-08-05 사고). 미구현 개수는 저쪽 표에서 본다.

**파선 주석 블록 20개**(div 14개 · 그 외 태그 6개) · 아트보드 73개.
> ★이 수는 **재생성 시점의 라이브 기준**이다(현 임포트 412KB). 근거 시점 없는 수는 낡는다 —
> 실제로 헤더의 `68` 이 재생성 전 값이라 신규 아트보드 2개가 안 보였다(2026-08-06 정정).
> 주석 블록은 요청(RC3·RC4·RC5…)을 보낼 때마다 는다. **이 수가 늘면 위험군도 는다** —
> 추출기가 주석 블록을 아트보드로 오인하지 않는다는 것은 `tools/comp-mirror-diff.test.mjs` 가 잠근다
> (전 블록을 프레임 바로 앞으로 옮겨 보는 뮤테이션).

점수 = 선언 집합 Jaccard 0.6 + 한글 텍스트 집합 Jaccard 0.4.
**마진**(2위와의 격차)이 핵심이다. 0.2 미만이면 짐작으로 고르면 틀린다 —
실제로 `room-create` 는 스타일만으로 6a 0.688 / 8a 0.621(마진 0.067)이라 6a 로 짚었고, 정본은 8a 였다.

| 미러 | 아트보드 | 점수 | 2위 | 마진 | 플래그 |
|---|---|---|---|---|---|
| `curious-result.static.js` | **6f** | 1.000 | 4d | 0.777 | — |
| `dating.static.js` | **3c** | 1.000 | 6d | 0.664 | — |
| `friend.static.js` | **3a** | 1.000 | 3c | 0.719 | — |
| `onboarding-info.static.js` | **4b** | 1.000 | 10b | 0.746 | — |
| `people-detail.static.js` | **4d** | 1.000 | 5c | 0.766 | — |
| `report-archive.static.js` | **6h** | 1.000 | 1e | 0.485 | — |
| `report-coach.static.js` | **1e** | 1.000 | 6h | 0.485 | — |
| `report-preview.static.js` | **6g** | 1.000 | 6d | 0.788 | — |
| `room-solo.static.js` | **6c** | 1.000 | 6b | 0.707 | — |
| `room-unlock.static.js` | **6d** | 1.000 | 3c | 0.664 | — |
| `room-waiting.static.js` | **6b** | 1.000 | 5b-2 | 0.662 | — |
| `settings.static.js` | **4e** | 1.000 | 4c | 0.665 | — |
| `work.static.js` | **3b** | 1.000 | 8e | 0.767 | — |
| `people-empty.static.js` | **7b** | 0.993 | 4c | 0.535 | — |
| `join-pair.static.js` | **6e** | 0.992 | 8d | 0.794 | — |
| `splash.static.js` | **4a** | 0.991 | 8b | 0.866 | — |
| `home-warm.static.js` | **2a** | 0.990 | 7a | 0.370 | — |
| `home-cold.static.js` | **7a** | 0.989 | 2a | 0.370 | — |
| `people-list.static.js` | **4c** | 0.986 | 7b | 0.525 | — |
| `history-detail.static.js` | **5c** | 0.985 | 4c | 0.651 | — |
| `daily-people-empty.static.js` | **7c** | 0.978 | 6c | 0.728 | — |
| `today.static.js` | **1d** | 0.956 | 3a | 0.711 | — |
| `loading-skeleton.static.js` | **7e** | 0.952 | 14b | 0.842 | — |
| `dating-entry.static.js` | **8d** | 0.910 | 8c | 0.473 | — |
| `connection-banner.static.js` | **7d** | 0.895 | 6a | 0.724 | — |
| `board.static.js` | **3d** | 0.875 | 5c | 0.643 | — |
| `today-entry.static.js` | **8b** | 0.828 | 8e | 0.400 | — |
| `join-waiting.static.js` | **5b-2** | 0.823 | 5b | 0.010 | 모호(2위와 근접 · 짐작 금지) |
| `room-create.static.js` | **8a** | 0.783 | 6a | 0.182 | 모호(2위와 근접 · 짐작 금지) |
| `work-entry.static.js` | **8e** | 0.761 | 8b | 0.338 | — |
| `friend-entry.static.js` | **8c** | 0.690 | 8c2 | 0.034 | 모호(2위와 근접 · 짐작 금지) |
| `join-form.static.js` | **5a** | 0.690 | 6a | 0.345 | — |
