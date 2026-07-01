---
name: lumi-contract
description: Cross-check Lumi's content/i18n contracts — t() key coverage (used-but-undefined vs i18n/), ko↔vi locale key parity, and content-pack JSON schema (fortune Fragment, chemistry ChemCard with {A}{B} substitution, actions, lucky; relationship/party/push valid-JSON). ONE command, compact diff. Token-efficient. Use when asked to verify i18n/content coverage, find missing translation keys, or after changing a screen, an i18n file, or a content pack.
---

# Lumi Content/i18n Contract (token-efficient)

깨지기 쉬운 **경계면** 두 가지를 추출·대조한다 — (1) `web/`·`public/`가 부르는 `t('key')` ↔ `i18n/{locale}.json` 정의, (2) `content/{locale}/*.json`의 **스키마·커버리지** ↔ 엔진 기대. 모든 화면·콘텐츠 JSON을 손으로 읽지 않는다. (불변 #2 — UI 하드코딩 0 — 자동 안전망.)

## Run it
```bash
node .claude/skills/lumi-contract/contract.mjs
node .claude/skills/lumi-contract/contract.mjs --json
```
`t()` 사용 키가 기본 로케일(ko)에 없으면 exit 비0(런타임 missing-key 위험).

## Output
- **✗ used-but-undefined** — 화면이 `t('x.y')` 부르는데 `i18n/ko.json`에 없음(런타임 노출/누락).
- **✗ content-pack schema** — `content/{locale}/fortune.json`(`Fragment{id,domain,band,persona,text}`) 위반·general 풀 갭(엔진 폴백), `chemistry.json`(`ChemCard{kind,tone,template}`)의 **`{A}` 치환 토큰 누락**, `actions`/`lucky` 위반, `relationship`/`party`/`push` JSON 파스 에러.
- **· locale parity** — ko↔vi 키 차이(베트남 확장 전 채울 목록).
- **· unused** — 정의됐지만 `t()` 미사용 키(죽은 키/오타 후보).

## How to use
1. `web/`·`public/`·`i18n/*.json`·`content/**` 변경 후 실행.
2. used-but-undefined는 그 키만 `ko.json`(+`vi.json`)에 추가하거나 화면 오타 수정.
3. content 위반은 해당 JSON만 보강(엔진은 최소 풀 확보 시 반복 회피 — lumi-plan-v2 §3).
4. 베트남 전 locale parity의 vi 누락을 네이티브 집필로(번역 ❌).

## Limits
- 휴리스틱: 동적 키(`t(\`a.${x}\`)`)·변수 키 추적 못 함 → false positive 가능, 실제 사용처 확인.
- `t()`는 `web/`·`public/`에서만 스캔. 기본 로케일 `ko`(없으면 첫 파일).
- 그린필드: `i18n/`·`content/`가 없으면 "대상 없음".
