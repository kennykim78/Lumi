---
name: lumi-impact
description: Compute the blast radius of a code change in Lumi — which files transitively import the changed file(s), across engine/ and web/ JS modules — as ONE command that prints a compact dependents list. Token-efficient regression-prevention. Use before/after editing a shared engine module or web module, or when asked "what does this change affect / what could break".
---

# Lumi Impact (regression-prevention, token-efficient)

스크립트가 `engine/`·`web/`의 ESM import 역(reverse) 그래프를 걸어주므로, import를 손으로 추적하지 않는다. 한 명령 → 의존자 목록 → 그것만 재테스트.

## Run it
```bash
node .claude/skills/lumi-impact/impact.mjs                          # targets = current git diff
node .claude/skills/lumi-impact/impact.mjs engine/seed.js           # explicit target(s)
node .claude/skills/lumi-impact/impact.mjs --json
```

## Output
변경 파일마다 **direct importers** · **transitive dependents**(전체) · `risk`(LOW/MED/HIGH). Lumi 고위험:
- `engine/types.d.ts` — 전 레이어가 향하는 단일 데이터 계약(타입). 바꾸면 거의 전부 재검증.
- `engine/seed.js` — 결정론 코어. 변경 시 엔진 유닛테스트(§3.4) 전부 재실행.
- `engine/{element,fortune,relationship,board}.js` — 웹 클라(`web/`)와 (나중에)RN이 공유 → 폭발반경 큼.

## How to use
1. 리팩터 전: 바꿀 파일로 실행 → 깨질 수 있는 것 파악.
2. 편집 후: 인자 없이(`git diff`) → 재테스트 의존자 집합.
3. 그 집합을 `lumi-qa`/`lumi-test`/`qa-verifier`로.
4. 보고서가 지목한 파일만 연다.

## Limits
- **상대(relative)** ESM import만 해석; 패키지·별칭 무시. `php`(api/) import는 그래프 밖 — PHP 변경은 backend-engineer/security-auditor로.
- 정적 그래프: 동적 `import()` 추적 안 됨 → 런타임은 `qa-verifier`.
- 그린필드: `engine/`·`web/`가 없으면 깔끔히 "대상 없음".
