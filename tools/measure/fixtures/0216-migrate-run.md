# 이식 실행 1차 — 무엇이 어디로 갔나 (생성물)

> `node tools/measure/0216-migrate-run.mjs` 가 만든 **생성물**입니다.
> 쓰기는 `0216-pack-skeleton.mjs --stage=full` 이 했고, 이 자는 **되짚어 잽니다**(쓰는 자와 재는 자를 갈랐습니다).
> ⛔옛 `content/` 는 읽기만 했습니다.

| 옛 셀 | → 새 키 | 갈래 | 값이 맞나 |
|---|---|---|---|
| `tarot.json:fool.upright` | `tarot.fool.up.core` | ⓐ 그대로 | ✖ |
| `tarot.json:fool.reversed` | `tarot.fool.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:fool.orthodox` | `tarot.fool.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.fool.display.head` | ⓒ 수리 | ✖ |
| `tarot.json:magician.upright` | `tarot.magician.up.core` | ⓐ 그대로 | ✖ |
| `tarot.json:magician.reversed` | `tarot.magician.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:magician.orthodox` | `tarot.magician.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.magician.display.head` | ⓒ 수리 | ✖ |
| `tarot.json:high_priestess.upright` | `tarot.high_priestess.up.core` | ⓐ 그대로 | ✖ |
| `tarot.json:high_priestess.reversed` | `tarot.high_priestess.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:high_priestess.orthodox` | `tarot.high_priestess.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.high_priestess.display.head` | ⓒ 수리 | ✖ |
| `tarot.json:empress.upright` | `tarot.empress.up.core` | ⓐ 그대로 | ✖ |
| `tarot.json:empress.reversed` | `tarot.empress.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:empress.orthodox` | `tarot.empress.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.empress.display.head` | ⓒ 수리 | ✖ |
| `발주 §2-a(수리본)` | `tarot.emperor.up.core` | ⓒ 수리 | ✖ |
| `tarot.json:emperor.reversed` | `tarot.emperor.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:emperor.orthodox` | `tarot.emperor.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.emperor.display.head` | ⓒ 수리 | ✖ |
| `tarot.json:hierophant.upright` | `tarot.hierophant.up.core` | ⓐ 그대로 | ✖ |
| `tarot.json:hierophant.reversed` | `tarot.hierophant.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:hierophant.orthodox` | `tarot.hierophant.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.hierophant.display.head` | ⓒ 수리 | ✖ |
| `tarot.json:lovers.upright` | `tarot.lovers.up.core` | ⓐ 그대로 | ✖ |
| `tarot.json:lovers.reversed` | `tarot.lovers.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:lovers.orthodox` | `tarot.lovers.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.lovers.display.head` | ⓒ 수리 | ✖ |
| `tarot.json:chariot.upright` | `tarot.chariot.up.core` | ⓐ 그대로 | ✖ |
| `tarot.json:chariot.reversed` | `tarot.chariot.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:chariot.orthodox` | `tarot.chariot.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.chariot.display.head` | ⓒ 수리 | ✖ |
| `tarot.json:strength.upright` | `tarot.strength.up.core` | ⓐ 그대로 | ✖ |
| `tarot.json:strength.reversed` | `tarot.strength.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:strength.orthodox` | `tarot.strength.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.strength.display.head` | ⓒ 수리 | ✖ |
| `tarot.json:hermit.upright` | `tarot.hermit.up.core` | ⓐ 그대로 | ✖ |
| `발주 §2-a(수리본)` | `tarot.hermit.rev.core` | ⓒ 수리 | ✖ |
| `ritual.json:hermit.orthodox` | `tarot.hermit.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.hermit.display.head` | ⓒ 수리 | ✖ |
| `발주 §2-a(수리본)` | `tarot.wheel.up.core` | ⓒ 수리 | ✖ |
| `tarot.json:wheel.reversed` | `tarot.wheel.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:wheel.orthodox` | `tarot.wheel.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.wheel.display.head` | ⓒ 수리 | ✖ |
| `발주 §2-a(수리본)` | `tarot.justice.up.core` | ⓒ 수리 | ✖ |
| `tarot.json:justice.reversed` | `tarot.justice.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:justice.orthodox` | `tarot.justice.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.justice.display.head` | ⓒ 수리 | ✖ |
| `tarot.json:hanged_man.upright` | `tarot.hanged_man.up.core` | ⓐ 그대로 | ✖ |
| `tarot.json:hanged_man.reversed` | `tarot.hanged_man.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:hanged_man.orthodox` | `tarot.hanged_man.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.hanged_man.display.head` | ⓒ 수리 | ✖ |
| `tarot.json:death.upright` | `tarot.death.up.core` | ⓐ 그대로 | ✖ |
| `tarot.json:death.reversed` | `tarot.death.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:death.orthodox` | `tarot.death.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.death.display.head` | ⓒ 수리 | ✖ |
| `발주 §2-a(수리본)` | `tarot.temperance.up.core` | ⓒ 수리 | ✖ |
| `tarot.json:temperance.reversed` | `tarot.temperance.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:temperance.orthodox` | `tarot.temperance.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.temperance.display.head` | ⓒ 수리 | ✖ |
| `tarot.json:devil.upright` | `tarot.devil.up.core` | ⓐ 그대로 | ✖ |
| `발주 §2-a(수리본)` | `tarot.devil.rev.core` | ⓒ 수리 | ✖ |
| `ritual.json:devil.orthodox` | `tarot.devil.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.devil.display.head` | ⓒ 수리 | ✖ |
| `tarot.json:tower.upright` | `tarot.tower.up.core` | ⓐ 그대로 | ✖ |
| `tarot.json:tower.reversed` | `tarot.tower.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:tower.orthodox` | `tarot.tower.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.tower.display.head` | ⓒ 수리 | ✖ |
| `발주 §2-a(수리본)` | `tarot.star.up.core` | ⓒ 수리 | ✖ |
| `tarot.json:star.reversed` | `tarot.star.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:star.orthodox` | `tarot.star.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.star.display.head` | ⓒ 수리 | ✖ |
| `tarot.json:moon.upright` | `tarot.moon.up.core` | ⓐ 그대로 | ✖ |
| `tarot.json:moon.reversed` | `tarot.moon.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:moon.orthodox` | `tarot.moon.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.moon.display.head` | ⓒ 수리 | ✖ |
| `발주 §2-a(수리본)` | `tarot.sun.up.core` | ⓒ 수리 | ✖ |
| `tarot.json:sun.reversed` | `tarot.sun.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:sun.orthodox` | `tarot.sun.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.sun.display.head` | ⓒ 수리 | ✖ |
| `tarot.json:judgement.upright` | `tarot.judgement.up.core` | ⓐ 그대로 | ✖ |
| `tarot.json:judgement.reversed` | `tarot.judgement.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:judgement.orthodox` | `tarot.judgement.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.judgement.display.head` | ⓒ 수리 | ✖ |
| `tarot.json:world.upright` | `tarot.world.up.core` | ⓐ 그대로 | ✖ |
| `tarot.json:world.reversed` | `tarot.world.rev.core` | ⓐ 그대로 | ✖ |
| `ritual.json:world.orthodox` | `tarot.world.display.name` | ⓐ 그대로 | ✖ |
| `발주 §2-b` | `tarot.world.display.head` | ⓒ 수리 | ✖ |

## 팩에 **안 쓴 것** — 리추얼 `lines` 3 (발주 §2-c)

| 옛 셀 | 목적지 | 수리본 |
|---|---|---|
| `ritual.magician.lines[5]` | **TBD-ⓑ** | 부탁을 받으면 생각보다 잘 해내요 |
| `ritual.chariot.lines[2]` | **TBD-ⓑ** | 준비가 다 안 됐어도 나가도 괜찮아요 |
| `ritual.temperance.lines[0]` | **TBD-ⓑ** | 두 가지를 반씩 하면 둘 다 어정쩡해져요 |

★자리는 ⓑ 132 풀 안이지만 **어느 면 축인지 09/13장이 아직 안 정했다** — 지어내지 않고 `TBD-ⓑ` 로 둔다.

## 판정

- 옮긴 자리 **88** · 값이 어긋난 자리 **88**
- **충돌**(한 새 키에 옛 셀 둘) **0** — ★없다(`display` 가 뜻과 표시를 갈랐다)
- **못 이은 번호** **0**
- 타로 키 **140** 중 값이 든 자리 **0** · 빈 자리 **140**

