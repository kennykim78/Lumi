# `REASON-0210` — **옛 트레이스 픽스처**(하위호환 골든)

> 규약: spec-v2 **12장 §3**(`old≠new` 는 FAIL 이 아니다 · 추적 안 되는 변화가 FAIL 이다) · **§5**(보존은 태그)
> 보존 태그 **`golden-pre-0196`** → 커밋 `15955e9` · 이 회차 태그 `golden-pre-0210` → `2027210`
> 회차 `0210` 조건 1 · 2026-09-08

---

## 1. 왜 이 픽스처가 있나

15장 §0 v2 가 「핀은 **답**(트레이스 JSON)을 얼린다」로 갔다(`0197`). 그러면 **옛 트레이스를 오늘 엔진이
읽는 날**이 온다 — 리포트 재열람 · 방 핀 · 골든. 그때 **관계 값이 조용히 달라지면** 사용자가 산 것이
바뀌는 것과 같다(`0202` 의 「본 것이 조용히 달라진다」와 같은 병).

⇒ **옛 판본의 트레이스를 실제로 저장해 두고**, 오늘 엔진이 그것을 읽어 낸 값이
**오늘 엔진이 새로 만든 트레이스로 낸 값과 같은지**를 잰다.

## 2. 왜 하필 `golden-pre-0196` 인가

그 태그 뒤로 트레이스에 **필드가 둘 늘었다**:

| 필드 | 언제 | 옛 픽스처에 |
|---|---|---|
| `flow.daeun.current` · `flow.daeun.currentReason` | `0196` 조건 1 | **없다** |
| `tarot` · `final` | `0206` 조건 3 | **없다** |

★**「없는 것」이 이 픽스처의 값이다.** 오늘 엔진으로 만들면 오늘 구조가 나와서
**하위호환을 원리적으로 못 잰다** — 자기 코드로 자기를 재는 그 형태다.

## 3. 어떻게 만들었나 (재현 절차)

```
git worktree add --detach /c/tmp/lumi-pre-0196 golden-pre-0196
cp tools/measure/0210-trace-fixture-gen.mjs /c/tmp/lumi-pre-0196/tools/measure/
cd /c/tmp/lumi-pre-0196 && node tools/measure/0210-trace-fixture-gen.mjs --out=<임시>
cp <임시> tests/fixtures/derived/traces-golden-pre-0196.json
git worktree remove --force … ; rm -rf /c/tmp/lumi-pre-0196 .git/worktrees/lumi-pre-0196
node tools/measure/0208-worktree-residue.mjs        # ★잔여 0 확인(0208 절차)
```

사람 **200** — 순수 산술(시드·난수 0):
`birth = 1970-01-01 + (-3653 + i·37)일` · `hour = i%3===0 ? i%24 : 미지` ·
`gender = i%4===0 ? 'M' : i%4===1 ? 'F' : null` · `when = 2026-01-01 + (i%37)·11일`.

실측 갈래: 성별 **M 50 · F 50 · 미지 100** · 생시 **있음 67 · 미지 133** ·
용신 미정(밴드 `uncertain`) 쌍 **29 / 1,000**.
★갈래를 섞은 이유는 **어댑터가 3주·4주·성별 미지·용신 미정을 다 지나가게** 하기 위해서다.

파일: `tests/fixtures/derived/traces-golden-pre-0196.json` · **652,382 B** ·
sha256 `2940ccd511c4764f7ad1ffb0ec3a8e97483e9510418f291a6499691f5e273955` · 한 줄에 한 사람(JSONL).

## 4. 무엇을 잠갔나

`tests/trace-compat.test.mjs` C1~C8 · 자 `tools/measure/0210-trace-compat.mjs`.

- **C2** 쌍 **1,000** — `relation` + `pairScore` **JSON 바이트** 어긋남 **0**.
  ⚠️「용신 미정 29」는 **분모에서 뺀 것이 아니다** — `null === null` 도 비교다. 뺐다고 적으면 분모가 거짓이 된다.
- **C3** 어댑터가 읽는 자리는 **셋뿐**(`natal.elements.counts` · `calendar.pillars` · `judgment.yongshin`).
  `flow`·`today`·`input`·`tarot` 에 아무 값이나 써 넣어도 결과 불변 — ★**「없는 필드로 안 던진다」가
  예외 처리가 아니라 구조다**(안 보니까 못 던진다). 반대로 **읽는 것이 없으면 던진다**(폴백 금지).
- **C7** 옛 트레이스의 일지를 하나 옮기면 답이 **바뀐다** — 안 바뀌면 C2 가 아무것도 증명하지 않는다.
- **C8** `judgePair`(원국을 다시 계산)와 트레이스 경로가 **같은 값**.

## 5. 안 본 것 (관측 대상 명시)

- 관계 **값이 옳은지** — 07장이 봤다. 여기서는 「옛 것과 새 것이 같은가」만 잰다.
- 트레이스가 **옳은지** — 그 회차(`0195`)가 봤다.
- **문구** — 골든이 문구를 안 본다(12장 §6). 이 픽스처도 그렇다.
- `flow`·`today` 층의 하위호환 — **안 쟀다.** 이 회차가 잰 것은 **관계**뿐이다(`relation`·`pairScore`).
  ★`today.favor` 나 대운 칸이 옛 트레이스에서 어떻게 읽히는지는 **다음 자의 몫**이다.
