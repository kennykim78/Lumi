# 궁합 화면 문장 번갈아 고르기 — 새 문장 전후표 (2026-12-14 · design_1213b (f))

작성: Web Client Engineer 초안(agy 초안을 고쳐 씀). 상태: 기능은 승인됨, 문장 하나하나의 검수는 전.
원래 문장은 후보 0번으로 남고, 아래 새 문장이 날마다 번갈아 섭니다. 팩 = `content/ko/_v2/couplealt.json`.
`tools/measure/0218-pack-source.test.mjs` 는 이 표의 마지막 칸을 couplealt 팩의 출처로 봅니다.

| 걸음 팩 키 | n | 원래 문장 | 새 문장 |
|---|---|---|---|
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.1` | 1 | 이 사람과 어떤 관계를 원하는지 떠올려봐요. | 상대와 어떻게 지내고 싶은지 생각해 봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.1` | 2 | 이 사람과 어떤 관계를 원하는지 떠올려봐요. | 앞으로 상대와 어떤 관계가 되고 싶은지 생각해 봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.2` | 1 | 이 관계에서 궁금한 점을 하나 떠올려봐요. | 상대에 대해 알고 싶은 것을 하나 골라 봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.2` | 2 | 이 관계에서 궁금한 점을 하나 떠올려봐요. | 서로에 대해 더 알고 싶은 것을 하나 생각해 봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.3` | 1 | 상대에게 어떻게 다가갈지 살펴봐요. | 상대에게 어떤 말부터 건넬지 생각해 봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.3` | 2 | 상대에게 어떻게 다가갈지 살펴봐요. | 상대와 어떻게 이야기를 시작할지 살펴봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.4` | 1 | 두 사람의 궁합을 함께 정리해봐요. | 두 사람이 서로 잘 맞는지 차근차근 살펴봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.4` | 2 | 두 사람의 궁합을 함께 정리해봐요. | 지금까지 본 궁합 내용을 모아서 살펴봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.5` | 1 | 이 친구와 함께하고 싶은 일을 떠올려봐요. | 이 친구와 같이 해 보고 싶은 것을 생각해 봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.5` | 2 | 이 친구와 함께하고 싶은 일을 떠올려봐요. | 이 친구와 만나면 무엇을 할지 생각해 봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.6` | 1 | 이 사람과 나누고 싶은 이야기를 떠올려봐요. | 이 사람에게 들려주고 싶은 말을 생각해 봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.6` | 2 | 이 사람과 나누고 싶은 이야기를 떠올려봐요. | 이 사람과 어떤 대화를 하고 싶은지 생각해 봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.7` | 1 | 이 사람과 함께할 일을 떠올려봐요. | 이 사람과 같이 맡을 수 있는 일을 생각해 봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.7` | 2 | 이 사람과 함께할 일을 떠올려봐요. | 이 사람과 나눠서 할 수 있는 일을 생각해 봐요. |
