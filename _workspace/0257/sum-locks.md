# 상수 ⑨ 전수 — 합이 닫는 **통마다** 갈래를 무는가 (생성물 · `0257 §6-b`)

> ⛔첫 판은 **파일 단위**로 세어 ⑨ 를 어겼다 — 「같은 파일의 다른 시험이 물면 통과」.

> ★이 자의 기준은 **통 집합**이다. 같은 파일인지도, 같은 시험인지도 기준이 아니다.

## 던질 것 (`0257 §6-b`)

| 축 | 수 |
|---|---|
| 훑은 잠금 파일 | **241** |
| 합 단언을 든 파일 · 합 단언 | **30** · **53** |
| ★**통마다 닫는 것** | **30** |
| ★**합만 닫는 것** | **23** |
| — 그중 ⓒ 이름만 안 맞음(갈래 단언이 **실재**) | 4 |
| — 그중 ⓑ 합이 통을 **결정**(다른 통이 못 박힘) | 6 |
| — 그중 ★**ⓐ 진짜 위반 · 등재(안 고침)** | **13** |
| ★**고친 수** | **2** |
| 못 가름(사람이 읽을 자리) | 0 |
| 읽어서 뺀 것(통이 아님) | 2 |
| ⚠️**처분을 안 적은 자리** | 0 |

## ★ⓐ 진짜 위반 — **빨간 채로 등재한다**(⛔면제가 아니다)

| 자리 | 합 식 | ⛔안 물린 통 |
|---|---|---|
| `tools/measure/0220-copy.test.mjs:199` | `m.seen.size + m.unmet.length` | **seen** |
| `tools/measure/0224-tarot.test.mjs:42` | `r.met.length + r.structural.length + r.sampleOnly.length` | **sampleOnly** |
| `tools/measure/0224-tarot.test.mjs:99` | `g1.length + g2.length + g3.length` | **g1 · g2** |
| `tools/measure/0226-guard.test.mjs:69` | `s.bWithNote.length + s.bNoNote.length` | **bWithNote · bNoNote** |
| `tools/measure/0226-pack.test.mjs:59` | `Object.keys(report).length + core.length + display.lengt` | **report** |
| `tools/measure/0238-seat.test.mjs:40` | `r.today.length + r.layer.length` | **today · layer** |
| `tools/measure/0238-seat.test.mjs:110` | `v.known.length + v.fresh.length` | **known · fresh** |
| `tools/measure/0240-seat.test.mjs:139` | `v.known.length + v.fresh.length` | **known** |
| `tools/measure/0242-wiring.test.mjs:62` | `c.keys + c.free` | **free** |
| `tools/measure/0246-tarot-identity.test.mjs:37` | `aCoreKeys().length + CONFIRMED_C.length` | **aCoreKeys · CONFIRMED_C** |
| `tools/measure/0255-budget-units.test.mjs:26` | `M.u.stepSeat + M.u.reportSeat + M.u.seatTarot` | **stepSeat · reportSeat · seatTarot** |
| `tools/mitigation-audit.test.mjs:32` | `a.differs.length + a.expiryCandidates.length + a.retired` | **expiryCandidates · unmeasurable** |
| `tools/request-probe.test.mjs:348` | `all.checked + all.grandfathered` | **checked** |

## ★고친 것 — ⛔「울었다」를 뮤테이션으로 본 것만 적는다

| 자리 | 통 | 어떻게 닫았나 | 비고 |
|---|---|---|---|
| tools/measure/0252-natal-attract.test.mjs 「M.present + M.nullish」 | present · nullish | 축별 분포 합 = `present` — `dist` 는 `checkShape` 참인 판에서만 차므로 null 이 새면 어긋난다 | ★앞 회차 전수가 「T2·T3 가 문다」로 적은 자리다 — **그 판정이 틀렸다**(둘은 다른 축) |
| tools/measure/0253-comp-binding.test.mjs 「M.stepPresent.length + M.stepMissing.length」 | stepPresent · stepMissing | `stepMissing` 은 **이름으로**(`deepEqual([])`) · `stepPresent` 는 **수로**(44) 각각 닫는다 | 같은 병이 `CB3` 에서 795 셀을 숨겼다(상수 ⑨ 가 선 근거) |

## ⓒ 이름만 안 맞는다 — 갈래를 무는 줄을 적는다

| 자리 | 무는 줄 | 무엇으로 무나 |
|---|---|---|
| tools/comp-reimport.test.mjs 「a + off + ret」 | `activePredictions` 근처 | `activePredictions`·`offCanonPredictions` 를 **합성 입력**으로 정본 둘에 대해 `deepEqual` — 어느 통으로 가는지를 물고, 은퇴는 세 술어가 배타·전수라 담길 데가 없다 |
| tools/measure/0218-crosscheck.test.mjs 「r.outside.length + rows.filter((x) => !NOT_A_CHAPTER.includes(x.ch)).length」 | 바로 다음 줄 | `for (const x of r.outside) assert.ok(NOT_A_CHAPTER.includes(x.ch))` — **루프 머리**에서 통을 풀어 내용을 문다 |
| tools/measure/0218-report.test.mjs 「m.seen.size + m.unmet.length」 | 세 줄 뒤 | `for (const k of m.seen.keys()) assert.ok(k in PACK)` — 닿은 통의 내용이 팩 키인지 문다(자가 키를 만들지 않았다) |
| tools/measure/0226-guard.test.mjs 「s.split2Big.length + s.split2Small.length」 | A9 | `ghosts`·`mine` 이라는 **다른 이름**으로 `split2Big`·`split2Small` 의 내용을 `deepEqual` 로 문다 |

## ⓑ 합이 통을 결정한다 — ⚠️못 박은 쪽이 느슨해지면 **이 면제는 그날 거짓이 된다**

| 자리 | 못 박은 줄 | 왜 뒤바뀔 수 없나 |
|---|---|---|
| tools/measure/0244-denominator.test.mjs 「ov.single + ov.multi + ov.none」 | `ov.none === 0` · `ov.multi > 0` | `none` 이 0 으로 못 박혀 `single = cells − multi` 로 정해진다 |
| tools/measure/0250-first-bucket-bands.test.mjs 「M.btoa.bNoHour + M.btoa.bHour」 | `bNoHour` 갈래 셋 | `bNoHour` 쪽이 세 단언으로 물려 `bHour = pairs − bNoHour` 로 정해진다 |
| tools/measure/0226-pack.test.mjs 「liveMeaningKeys().length + removed.length」 | `removed` = `deadMeaningKeys()` | 뺀 집합이 **집합으로** 못 박혀 `liveMeaningKeys = shape − removed` 로 정해진다 |
| tools/release-gate.test.mjs 「a.reachable + a.unreachable」 | `unreachable === 1` · 그 키 목록 | 못 닿는 쪽이 수와 이름으로 못 박혀 `reachable` 이 정해진다 |
| tools/release-gate.test.mjs 「o.blocking + o.notBlocking」 | 칸 이름 전수 | `blocking` 이 다른 단언에 물리고 칸 이름이 전수 확인되어 `notBlocking` 이 정해진다 |
| tools/request-probe.test.mjs 「c.discriminated + c.undecided.length」 | `trulyUndecided`·`outside` 목록 · 3분할 | `undecided` 를 이룬 둘이 **목록으로** 못 박히고 3분할 합까지 따로 닫는다 |

## 읽어서 뺀 것 — 통이 아니다

| 자리 | 사유 |
|---|---|
| tools/measure/0236-seat.test.mjs 「SEAT.filled + (SEAT.keys - SEAT.filled)」 | ★**항등식**이다 — `SEAT.filled + (SEAT.keys - SEAT.filled)` 는 두 통의 합이 아니라 **언제나 참인 산술**이다. 통이 없으니 ⑨ 대상이 아니다 |
| engine/strength.test.js 「50 + (50 * 0) / SCALE.withHour」 | ★**기대값 산술**이다 — `50 + (50 * 0) / SCALE.withHour` 는 손으로 다시 센 기대값이지 **통의 합이 아니다** |

### ⚠️★이 자의 한계 — 한 줄로

> ★**「합만 닫는 것이 없다」가 아니라 「이 잣대로 본 통은 이렇다」**이다 — 통 이름을 **꼬리 식별자**로만 보고, **정적 텍스트**만 읽으며, 「다른 단언에 나온다」는 **이름 일치까지**다.

- 통 이름을 **꼬리 식별자**로만 본다 — `x.a + y.a` 처럼 꼬리가 같은 **다른 통**은 한 통으로 뭉친다.
- **정적 텍스트**만 본다 — `sum(parts)` 처럼 함수가 더한 뒤 단언하는 꼴, `assert.ok(a+b > 0)` 같은 느슨한 합은 **애초에 합으로 안 잡힌다**.
- 「다른 단언에 나온다」는 **이름 일치까지**다 — 그 단언이 그 통을 **제대로** 무는지는 안 본다(사람이 읽을 자리).
- 문자열은 **줄 단위**로 지운다 — 여러 줄에 걸친 템플릿 리터럴 안의 `+` 는 잘못 잡힐 수 있다.
- 정규식 리터럴 판별은 **직전 글자 휴리스틱**이다(`stripStrings` 는 정규식을 안 지운다) — 나눗셈이 이어진 병적인 줄에서는 틀릴 수 있다.
- **항등식**(`a + (전체 - a)`)과 **기대값 산술**(`50 + 50*0/배율`)도 합 꼴이라 걸린다 — 통이 아니므로 `READ_OUT` 에 사유를 적고 뺀다.
