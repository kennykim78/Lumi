# 궁합 화면 문장 번갈아 고르기 — 새 문장 전후표 (2026-12-14 · design_1213b (f))

작성: Web Client Engineer 초안(agy 초안을 고쳐 씀). 상태: 기능은 승인됨, 문장은 적대 검수 1회(agy 검토 뒤 판별)를 거쳐 고침. 사람 검수는 전.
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
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.4` | 2 | 두 사람의 궁합을 함께 정리해봐요. | 두 사람의 궁합 내용을 한곳에 모아 살펴봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.5` | 1 | 이 친구와 함께하고 싶은 일을 떠올려봐요. | 이 친구와 같이 해 보고 싶은 것을 생각해 봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.5` | 2 | 이 친구와 함께하고 싶은 일을 떠올려봐요. | 이 친구와 만나면 무엇을 할지 생각해 봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.6` | 1 | 이 사람과 나누고 싶은 이야기를 떠올려봐요. | 이 사람에게 들려주고 싶은 말을 생각해 봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.6` | 2 | 이 사람과 나누고 싶은 이야기를 떠올려봐요. | 이 사람과 어떤 대화를 하고 싶은지 생각해 봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.7` | 1 | 이 사람과 함께할 일을 떠올려봐요. | 이 사람과 같이 맡을 수 있는 일을 생각해 봐요. |
| `step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.7` | 2 | 이 사람과 함께할 일을 떠올려봐요. | 이 사람과 둘이서 해 볼 수 있는 일을 생각해 봐요. |
| `step.attract-tension-flow_couple-understand-story.1` | 1 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 있어요. 함께 해보고 싶은 일을 하나 말해봐요. | 사주에서는 나무, 불, 흙, 금속, 물 가운데 나를 돕는 종류를 살펴요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 있어요. 함께 가고 싶은 곳을 하나 말해봐요. |
| `step.attract-tension-flow_couple-understand-story.1` | 2 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 있어요. 함께 해보고 싶은 일을 하나 말해봐요. | 나무, 불, 흙, 금속, 물 중에서 나를 돕는 종류를 사주 풀이로 알아봐요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 둘 다 있어요. 함께 즐길 취미를 하나 말해봐요. |
| `step.attract-tension-flow_couple-understand-story.1` | 3 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 있어요. 함께 해보고 싶은 일을 하나 말해봐요. | 사주를 볼 때는 나를 돕는 종류를 나무, 불, 흙, 금속, 물 중에서 찾아요. 상대 사주에는 주로 돕는 종류도 있고 추가로 돕는 종류도 있어요. 함께할 일정을 하나 정해봐요. |
| `step.attract-tension-flow_couple-understand-story.1` | 4 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 있어요. 함께 해보고 싶은 일을 하나 말해봐요. | 내 사주를 돕는 종류는 나무, 불, 흙, 금속, 물 가운데에서 살펴봐요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 들어 있어요. 함께 해보고 싶은 관심사를 하나 말해봐요. |
| `step.attract-tension-flow_couple-understand-story.1` | 5 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 있어요. 함께 해보고 싶은 일을 하나 말해봐요. | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중에서 나를 돕는 종류를 알아봐요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 둘 다 들어 있어요. 함께 도전하고 싶은 일을 하나 말해봐요. |
| `step.attract-tension-flow_couple-understand-story.1` | 6 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 있어요. 함께 해보고 싶은 일을 하나 말해봐요. | 나를 돕는 종류를 나무, 불, 흙, 금속, 물 중에서 확인해요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 있어요. 같이 해보고 싶은 계획을 하나 말해봐요. |
| `step.attract-tension-flow_couple-understand-story.2` | 1 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류가 있어요. 서로 부탁하고 싶은 일을 하나씩 말해봐요. | 사주에서는 나무, 불, 흙, 금속, 물 가운데 나를 돕는 종류를 살펴요. 상대 사주에는 주로 돕는 종류가 있어요. 서로 도움이 필요한 일을 편하게 말해봐요. |
| `step.attract-tension-flow_couple-understand-story.2` | 2 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류가 있어요. 서로 부탁하고 싶은 일을 하나씩 말해봐요. | 나무, 불, 흙, 금속, 물 중에서 나를 돕는 종류를 사주 풀이로 알아봐요. 상대 사주에는 주로 돕는 종류가 들어 있어요. 서로 맡을 일을 나누어 정해봐요. |
| `step.attract-tension-flow_couple-understand-story.2` | 3 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류가 있어요. 서로 부탁하고 싶은 일을 하나씩 말해봐요. | 사주를 볼 때는 나를 돕는 종류를 나무, 불, 흙, 금속, 물 중에서 찾아요. 상대 사주에는 주로 돕는 종류가 있어요. 서로에게 바라는 점을 하나씩 말해봐요. |
| `step.attract-tension-flow_couple-understand-story.2` | 4 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류가 있어요. 서로 부탁하고 싶은 일을 하나씩 말해봐요. | 내 사주를 돕는 종류는 나무, 불, 흙, 금속, 물 가운데에서 살펴봐요. 상대 사주에는 주로 돕는 종류가 있어요. 서로 부탁할 일이 있는지 물어봐요. |
| `step.attract-tension-flow_couple-understand-story.2` | 5 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류가 있어요. 서로 부탁하고 싶은 일을 하나씩 말해봐요. | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중에서 나를 돕는 종류를 알아봐요. 상대 사주에는 주로 돕는 종류가 들어 있어요. 함께 챙길 일을 하나 골라봐요. |
| `step.attract-tension-flow_couple-understand-story.2` | 6 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류가 있어요. 서로 부탁하고 싶은 일을 하나씩 말해봐요. | 나를 돕는 종류를 나무, 불, 흙, 금속, 물 중에서 확인해요. 상대 사주에는 주로 돕는 종류가 있어요. 서로 도울 수 있는 일을 하나씩 이야기해봐요. |
| `step.attract-tension-flow_couple-understand-story.3` | 1 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 추가로 돕는 종류가 있어요. 함께할 수 있는 작은 일을 찾아봐요. | 사주에서는 나무, 불, 흙, 금속, 물 가운데 나를 돕는 종류를 살펴요. 상대 사주에는 추가로 돕는 종류가 있어요. 간단히 함께할 일을 정해봐요. |
| `step.attract-tension-flow_couple-understand-story.3` | 2 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 추가로 돕는 종류가 있어요. 함께할 수 있는 작은 일을 찾아봐요. | 나무, 불, 흙, 금속, 물 중에서 나를 돕는 종류를 사주 풀이로 알아봐요. 상대 사주에는 추가로 돕는 종류가 들어 있어요. 함께할 작은 일을 하나 골라봐요. |
| `step.attract-tension-flow_couple-understand-story.3` | 3 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 추가로 돕는 종류가 있어요. 함께할 수 있는 작은 일을 찾아봐요. | 사주를 볼 때는 나를 돕는 종류를 나무, 불, 흙, 금속, 물 중에서 찾아요. 상대 사주에는 추가로 돕는 종류가 있어요. 평소에 해볼 만한 작은 일을 말해봐요. |
| `step.attract-tension-flow_couple-understand-story.3` | 4 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 추가로 돕는 종류가 있어요. 함께할 수 있는 작은 일을 찾아봐요. | 내 사주를 돕는 종류는 나무, 불, 흙, 금속, 물 가운데에서 살펴봐요. 상대 사주에는 추가로 돕는 종류가 있어요. 편하게 만날 수 있는 때를 물어봐요. |
| `step.attract-tension-flow_couple-understand-story.3` | 5 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 추가로 돕는 종류가 있어요. 함께할 수 있는 작은 일을 찾아봐요. | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중에서 나를 돕는 종류를 알아봐요. 상대 사주에는 추가로 돕는 종류가 들어 있어요. 부담 없는 계획을 함께 세워봐요. |
| `step.attract-tension-flow_couple-understand-story.3` | 6 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 추가로 돕는 종류가 있어요. 함께할 수 있는 작은 일을 찾아봐요. | 나를 돕는 종류를 나무, 불, 흙, 금속, 물 중에서 확인해요. 상대 사주에는 추가로 돕는 종류가 있어요. 함께할 수 있는 가벼운 일을 하나 정해봐요. |
| `step.attract-tension-flow_couple-understand-story.4` | 1 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 없어요. 서로 좋아하는 일을 대화로 알아봐요. | 사주에서는 나무, 불, 흙, 금속, 물 가운데 나를 돕는 종류를 살펴요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 없어요. 서로의 취향을 천천히 물어봐요. |
| `step.attract-tension-flow_couple-understand-story.4` | 2 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 없어요. 서로 좋아하는 일을 대화로 알아봐요. | 나무, 불, 흙, 금속, 물 중에서 나를 돕는 종류를 사주 풀이로 알아봐요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 둘 다 없어요. 평소에 즐기는 일을 이야기해봐요. |
| `step.attract-tension-flow_couple-understand-story.4` | 3 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 없어요. 서로 좋아하는 일을 대화로 알아봐요. | 사주를 볼 때는 나를 돕는 종류를 나무, 불, 흙, 금속, 물 중에서 찾아요. 상대 사주에는 주로 돕는 종류도 추가로 돕는 종류도 없어요. 편한 이야깃거리를 골라 대화해봐요. |
| `step.attract-tension-flow_couple-understand-story.4` | 4 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 없어요. 서로 좋아하는 일을 대화로 알아봐요. | 내 사주를 돕는 종류는 나무, 불, 흙, 금속, 물 가운데에서 살펴봐요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 없어요. 상대의 생각을 차분히 들어봐요. |
| `step.attract-tension-flow_couple-understand-story.4` | 5 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 없어요. 서로 좋아하는 일을 대화로 알아봐요. | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중에서 나를 돕는 종류를 알아봐요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 둘 다 없어요. 함께 좋아하는 것을 찾아봐요. |
| `step.attract-tension-flow_couple-understand-story.4` | 6 | 사주 풀이에서는 나무, 불, 흙, 금속, 물 중 나를 돕는 종류를 찾아요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 없어요. 서로 좋아하는 일을 대화로 알아봐요. | 나를 돕는 종류를 나무, 불, 흙, 금속, 물 중에서 확인해요. 상대 사주에는 주로 돕는 종류와 추가로 돕는 종류가 모두 없어요. 서로 편한 연락 방법을 알아봐요. |
| `step.attract-tension-flow_couple-understand-story.5` | 1 | 내 사주로 본 궁합은 매우 좋아요. | 내 사주로 보면 궁합이 매우 좋아요. |
| `step.attract-tension-flow_couple-understand-story.5` | 2 | 내 사주로 본 궁합은 매우 좋아요. | 내 사주를 바탕으로 본 궁합은 매우 좋게 나와요. |
| `step.attract-tension-flow_couple-understand-story.5` | 3 | 내 사주로 본 궁합은 매우 좋아요. | 내 사주에서는 상대와의 궁합이 매우 좋아요. |
| `step.attract-tension-flow_couple-understand-story.5` | 4 | 내 사주로 본 궁합은 매우 좋아요. | 내 사주로 확인한 궁합은 매우 좋아요. |
| `step.attract-tension-flow_couple-understand-story.5` | 5 | 내 사주로 본 궁합은 매우 좋아요. | 내 사주로 살펴본 궁합은 아주 좋은 쪽이에요. |
| `step.attract-tension-flow_couple-understand-story.5` | 6 | 내 사주로 본 궁합은 매우 좋아요. | 내 사주로 따져 보면 궁합이 매우 좋게 나와요. |
| `step.attract-tension-flow_couple-understand-story.6` | 1 | 내 사주로 본 궁합은 좋은 편이에요. | 내 사주로 보면 궁합이 좋은 편이에요. |
| `step.attract-tension-flow_couple-understand-story.6` | 2 | 내 사주로 본 궁합은 좋은 편이에요. | 내 사주를 바탕으로 본 궁합은 좋게 나오는 편이에요. |
| `step.attract-tension-flow_couple-understand-story.6` | 3 | 내 사주로 본 궁합은 좋은 편이에요. | 내 사주에서는 상대와의 궁합이 좋은 편이에요. |
| `step.attract-tension-flow_couple-understand-story.6` | 4 | 내 사주로 본 궁합은 좋은 편이에요. | 내 사주로 확인한 궁합은 좋은 편이에요. |
| `step.attract-tension-flow_couple-understand-story.6` | 5 | 내 사주로 본 궁합은 좋은 편이에요. | 내 사주로 살펴본 궁합은 좋은 쪽이에요. |
| `step.attract-tension-flow_couple-understand-story.6` | 6 | 내 사주로 본 궁합은 좋은 편이에요. | 내 사주로 따져 보면 궁합이 좋은 편이에요. |
| `step.attract-tension-flow_couple-understand-story.7` | 1 | 내 사주로 본 궁합은 보통이에요. | 내 사주로 보면 궁합이 보통이에요. |
| `step.attract-tension-flow_couple-understand-story.7` | 2 | 내 사주로 본 궁합은 보통이에요. | 내 사주를 바탕으로 본 궁합은 보통으로 나와요. |
| `step.attract-tension-flow_couple-understand-story.7` | 3 | 내 사주로 본 궁합은 보통이에요. | 내 사주에서는 상대와의 궁합이 보통이에요. |
| `step.attract-tension-flow_couple-understand-story.7` | 4 | 내 사주로 본 궁합은 보통이에요. | 내 사주로 확인한 궁합은 보통이에요. |
| `step.attract-tension-flow_couple-understand-story.7` | 5 | 내 사주로 본 궁합은 보통이에요. | 내 사주로 살펴본 궁합은 중간 정도예요. |
| `step.attract-tension-flow_couple-understand-story.7` | 6 | 내 사주로 본 궁합은 보통이에요. | 내 사주로 따져 보면 궁합이 보통이에요. |
| `step.attract-tension-flow_couple-understand-story.8` | 1 | 내 사주로 본 궁합은 주의가 필요한 편이에요. | 내 사주로 보면 궁합에 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.8` | 2 | 내 사주로 본 궁합은 주의가 필요한 편이에요. | 내 사주를 바탕으로 본 궁합은 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.8` | 3 | 내 사주로 본 궁합은 주의가 필요한 편이에요. | 내 사주에서는 상대와의 궁합에 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.8` | 4 | 내 사주로 본 궁합은 주의가 필요한 편이에요. | 내 사주로 확인한 궁합은 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.8` | 5 | 내 사주로 본 궁합은 주의가 필요한 편이에요. | 내 사주로 살펴보면 궁합에 조심할 점이 있는 편이에요. |
| `step.attract-tension-flow_couple-understand-story.8` | 6 | 내 사주로 본 궁합은 주의가 필요한 편이에요. | 내 사주로 따져 보면 궁합에 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.9` | 1 | 내 사주로 본 궁합은 더 주의가 필요한 편이에요. | 내 사주로 보면 궁합에 더 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.9` | 2 | 내 사주로 본 궁합은 더 주의가 필요한 편이에요. | 내 사주를 바탕으로 본 궁합은 더 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.9` | 3 | 내 사주로 본 궁합은 더 주의가 필요한 편이에요. | 내 사주에서는 상대와의 궁합에 더 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.9` | 4 | 내 사주로 본 궁합은 더 주의가 필요한 편이에요. | 내 사주로 확인한 궁합은 더 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.9` | 5 | 내 사주로 본 궁합은 더 주의가 필요한 편이에요. | 내 사주로 살펴보면 궁합에 조심할 점이 더 있는 편이에요. |
| `step.attract-tension-flow_couple-understand-story.9` | 6 | 내 사주로 본 궁합은 더 주의가 필요한 편이에요. | 내 사주로 따져 보면 궁합에 더 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.10` | 1 | 상대 사주로 본 이날 궁합은 매우 좋아요. | 이날 궁합을 상대 사주로 보면 매우 좋아요. |
| `step.attract-tension-flow_couple-understand-story.10` | 2 | 상대 사주로 본 이날 궁합은 매우 좋아요. | 상대 사주로 살펴본 이날 궁합은 매우 좋게 나와요. |
| `step.attract-tension-flow_couple-understand-story.10` | 3 | 상대 사주로 본 이날 궁합은 매우 좋아요. | 이날은 상대 사주에서 본 궁합이 매우 좋아요. |
| `step.attract-tension-flow_couple-understand-story.10` | 4 | 상대 사주로 본 이날 궁합은 매우 좋아요. | 상대 사주를 바탕으로 보면 이날 궁합이 매우 좋아요. |
| `step.attract-tension-flow_couple-understand-story.10` | 5 | 상대 사주로 본 이날 궁합은 매우 좋아요. | 상대 사주로 따져 보면 이날 궁합은 아주 좋은 쪽이에요. |
| `step.attract-tension-flow_couple-understand-story.10` | 6 | 상대 사주로 본 이날 궁합은 매우 좋아요. | 이날 상대 사주에서는 궁합이 매우 좋게 나와요. |
| `step.attract-tension-flow_couple-understand-story.11` | 1 | 상대 사주로 본 이날 궁합은 좋은 편이에요. | 이날 궁합을 상대 사주로 보면 좋은 편이에요. |
| `step.attract-tension-flow_couple-understand-story.11` | 2 | 상대 사주로 본 이날 궁합은 좋은 편이에요. | 상대 사주로 살펴본 이날 궁합은 좋게 나오는 편이에요. |
| `step.attract-tension-flow_couple-understand-story.11` | 3 | 상대 사주로 본 이날 궁합은 좋은 편이에요. | 이날은 상대 사주에서 본 궁합이 좋은 편이에요. |
| `step.attract-tension-flow_couple-understand-story.11` | 4 | 상대 사주로 본 이날 궁합은 좋은 편이에요. | 상대 사주를 바탕으로 보면 이날 궁합이 좋은 편이에요. |
| `step.attract-tension-flow_couple-understand-story.11` | 5 | 상대 사주로 본 이날 궁합은 좋은 편이에요. | 상대 사주로 따져 보면 이날 궁합은 좋은 쪽이에요. |
| `step.attract-tension-flow_couple-understand-story.11` | 6 | 상대 사주로 본 이날 궁합은 좋은 편이에요. | 이날 상대 사주에서는 궁합이 좋은 편으로 나와요. |
| `step.attract-tension-flow_couple-understand-story.12` | 1 | 상대 사주로 본 이날 궁합은 보통이에요. | 이날 궁합을 상대 사주로 보면 보통이에요. |
| `step.attract-tension-flow_couple-understand-story.12` | 2 | 상대 사주로 본 이날 궁합은 보통이에요. | 상대 사주로 살펴본 이날 궁합은 보통으로 나와요. |
| `step.attract-tension-flow_couple-understand-story.12` | 3 | 상대 사주로 본 이날 궁합은 보통이에요. | 이날은 상대 사주에서 본 궁합이 보통이에요. |
| `step.attract-tension-flow_couple-understand-story.12` | 4 | 상대 사주로 본 이날 궁합은 보통이에요. | 상대 사주를 바탕으로 보면 이날 궁합이 보통이에요. |
| `step.attract-tension-flow_couple-understand-story.12` | 5 | 상대 사주로 본 이날 궁합은 보통이에요. | 상대 사주로 따져 보면 이날 궁합은 중간 정도예요. |
| `step.attract-tension-flow_couple-understand-story.12` | 6 | 상대 사주로 본 이날 궁합은 보통이에요. | 이날 상대 사주에서는 궁합이 보통으로 나와요. |
| `step.attract-tension-flow_couple-understand-story.13` | 1 | 상대 사주로 본 이날 궁합은 주의가 필요한 편이에요. | 이날 궁합을 상대 사주로 보면 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.13` | 2 | 상대 사주로 본 이날 궁합은 주의가 필요한 편이에요. | 상대 사주로 살펴본 이날 궁합은 조심할 점이 있는 편이에요. |
| `step.attract-tension-flow_couple-understand-story.13` | 3 | 상대 사주로 본 이날 궁합은 주의가 필요한 편이에요. | 이날은 상대 사주에서 본 궁합에 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.13` | 4 | 상대 사주로 본 이날 궁합은 주의가 필요한 편이에요. | 상대 사주를 바탕으로 보면 이날 궁합은 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.13` | 5 | 상대 사주로 본 이날 궁합은 주의가 필요한 편이에요. | 상대 사주로 따져 보면 이날 궁합은 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.13` | 6 | 상대 사주로 본 이날 궁합은 주의가 필요한 편이에요. | 이날 상대 사주에서는 궁합에 주의가 필요한 편으로 나와요. |
| `step.attract-tension-flow_couple-understand-story.14` | 1 | 상대 사주로 본 이날 궁합은 더 주의가 필요한 편이에요. | 이날 궁합을 상대 사주로 보면 더 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.14` | 2 | 상대 사주로 본 이날 궁합은 더 주의가 필요한 편이에요. | 상대 사주로 살펴본 이날 궁합은 조심할 점이 더 있는 편이에요. |
| `step.attract-tension-flow_couple-understand-story.14` | 3 | 상대 사주로 본 이날 궁합은 더 주의가 필요한 편이에요. | 이날은 상대 사주에서 본 궁합에 더 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.14` | 4 | 상대 사주로 본 이날 궁합은 더 주의가 필요한 편이에요. | 상대 사주를 바탕으로 보면 이날 궁합은 더 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.14` | 5 | 상대 사주로 본 이날 궁합은 더 주의가 필요한 편이에요. | 상대 사주로 따져 보면 이날 궁합은 더 주의가 필요한 편이에요. |
| `step.attract-tension-flow_couple-understand-story.14` | 6 | 상대 사주로 본 이날 궁합은 더 주의가 필요한 편이에요. | 이날 상대 사주에서는 궁합에 더 주의가 필요한 편으로 나와요. |
| `step.attract-tension-flow_couple-understand-story.15` | 1 | 함께 새로 해보고 싶은 일이 있나요? | 두 사람이 함께 시작해보고 싶은 일이 있나요? |
| `step.attract-tension-flow_couple-understand-story.15` | 2 | 함께 새로 해보고 싶은 일이 있나요? | 상대와 새로 해보고 싶은 활동이 있나요? |
| `step.attract-tension-flow_couple-understand-story.15` | 3 | 함께 새로 해보고 싶은 일이 있나요? | 아직 같이 안 해본 일 중에 해보고 싶은 것이 있나요? |
| `step.attract-tension-flow_couple-understand-story.15` | 4 | 함께 새로 해보고 싶은 일이 있나요? | 상대와 같이 처음 가보고 싶은 곳이 있나요? |
| `step.attract-tension-flow_couple-understand-story.15` | 5 | 함께 새로 해보고 싶은 일이 있나요? | 상대와 함께 새로 배워보고 싶은 것이 있나요? |
| `step.attract-tension-flow_couple-understand-story.15` | 6 | 함께 새로 해보고 싶은 일이 있나요? | 둘이서 새로 계획해보고 싶은 일이 있나요? |
| `step.attract-tension-flow_couple-understand-story.16` | 1 | 최근에 즐겁게 나눈 이야기는 무엇인가요? | 요즘 상대와 즐겁게 이야기한 것은 무엇인가요? |
| `step.attract-tension-flow_couple-understand-story.16` | 2 | 최근에 즐겁게 나눈 이야기는 무엇인가요? | 얼마 전에 상대와 웃으며 나눈 이야기가 있나요? |
| `step.attract-tension-flow_couple-understand-story.16` | 3 | 최근에 즐겁게 나눈 이야기는 무엇인가요? | 최근에 상대와 나눈 반가운 소식은 무엇인가요? |
| `step.attract-tension-flow_couple-understand-story.16` | 4 | 최근에 즐겁게 나눈 이야기는 무엇인가요? | 상대와 이야기하다가 기분이 좋아진 때는 언제였나요? |
| `step.attract-tension-flow_couple-understand-story.16` | 5 | 최근에 즐겁게 나눈 이야기는 무엇인가요? | 요즘 상대와 재미있게 주고받은 말이 있나요? |
| `step.attract-tension-flow_couple-understand-story.16` | 6 | 최근에 즐겁게 나눈 이야기는 무엇인가요? | 최근 대화에서 즐거웠던 내용은 무엇인가요? |
| `step.attract-tension-flow_couple-understand-story.17` | 1 | 서로 바라는 것을 알고 있나요? | 상대가 나에게 무엇을 바라는지 알고 있나요? |
| `step.attract-tension-flow_couple-understand-story.17` | 2 | 서로 바라는 것을 알고 있나요? | 서로 기대하는 것이 무엇인지 알고 있나요? |
| `step.attract-tension-flow_couple-understand-story.17` | 3 | 서로 바라는 것을 알고 있나요? | 내가 바라는 것을 상대도 알고 있나요? |
| `step.attract-tension-flow_couple-understand-story.17` | 4 | 서로 바라는 것을 알고 있나요? | 상대가 가장 바라는 것을 알고 있나요? |
| `step.attract-tension-flow_couple-understand-story.17` | 5 | 서로 바라는 것을 알고 있나요? | 서로에게 바라는 점을 이야기해본 적이 있나요? |
| `step.attract-tension-flow_couple-understand-story.17` | 6 | 서로 바라는 것을 알고 있나요? | 상대가 원하는 것을 직접 물어본 적이 있나요? |
| `step.attract-tension-flow_couple-understand-story.18` | 1 | 의견이 다를 때 어떻게 이야기하고 싶나요? | 생각이 서로 다를 때 어떻게 말하고 싶나요? |
| `step.attract-tension-flow_couple-understand-story.18` | 2 | 의견이 다를 때 어떻게 이야기하고 싶나요? | 상대와 뜻이 다를 때 어떻게 대화하고 싶나요? |
| `step.attract-tension-flow_couple-understand-story.18` | 3 | 의견이 다를 때 어떻게 이야기하고 싶나요? | 의견이 맞지 않으면 무엇부터 말하고 싶나요? |
| `step.attract-tension-flow_couple-understand-story.18` | 4 | 의견이 다를 때 어떻게 이야기하고 싶나요? | 상대의 생각이 나와 다를 때 어떻게 말을 꺼내고 싶나요? |
| `step.attract-tension-flow_couple-understand-story.18` | 5 | 의견이 다를 때 어떻게 이야기하고 싶나요? | 의견 차이가 있을 때 어떻게 풀어 가고 싶나요? |
| `step.attract-tension-flow_couple-understand-story.18` | 6 | 의견이 다를 때 어떻게 이야기하고 싶나요? | 서로 생각이 다를 때 어떤 말투로 이야기하고 싶나요? |
| `step.attract-tension-flow_couple-understand-story.19` | 1 | 중요한 이야기를 언제 나누면 좋을까요? | 중요한 이야기를 나누기 좋은 때는 언제인가요? |
| `step.attract-tension-flow_couple-understand-story.19` | 2 | 중요한 이야기를 언제 나누면 좋을까요? | 진지한 이야기는 언제 꺼내면 좋을까요? |
| `step.attract-tension-flow_couple-understand-story.19` | 3 | 중요한 이야기를 언제 나누면 좋을까요? | 마음에 둔 말은 언제 전하면 좋을까요? |
| `step.attract-tension-flow_couple-understand-story.19` | 4 | 중요한 이야기를 언제 나누면 좋을까요? | 두 사람이 차분히 이야기할 수 있는 때는 언제인가요? |
| `step.attract-tension-flow_couple-understand-story.19` | 5 | 중요한 이야기를 언제 나누면 좋을까요? | 상대와 중요한 일을 의논하기에 편한 때는 언제인가요? |
| `step.attract-tension-flow_couple-understand-story.19` | 6 | 중요한 이야기를 언제 나누면 좋을까요? | 천천히 나눌 이야기는 언제 시작하면 좋을까요? |
| `step.attract-tension-flow_couple-understand-story.20` | 1 | 사주 궁합은 매우 좋은 편이에요. 함께할 일을 하나 제안해봐요. | 사주 궁합이 매우 좋아요. 같이 할 일을 하나 권해봐요. |
| `step.attract-tension-flow_couple-understand-story.20` | 2 | 사주 궁합은 매우 좋은 편이에요. 함께할 일을 하나 제안해봐요. | 사주로 본 궁합은 매우 좋아요. 함께할 계획을 세워봐요. |
| `step.attract-tension-flow_couple-understand-story.20` | 3 | 사주 궁합은 매우 좋은 편이에요. 함께할 일을 하나 제안해봐요. | 사주 궁합은 아주 좋은 편이에요. 새 약속을 하나 잡아봐요. |
| `step.attract-tension-flow_couple-understand-story.20` | 4 | 사주 궁합은 매우 좋은 편이에요. 함께할 일을 하나 제안해봐요. | 두 사람 사주 궁합이 매우 좋아요. 함께할 시간을 정해봐요. |
| `step.attract-tension-flow_couple-understand-story.20` | 5 | 사주 궁합은 매우 좋은 편이에요. 함께할 일을 하나 제안해봐요. | 사주로 보면 궁합이 매우 좋아요. 함께 해볼 일을 먼저 말해봐요. |
| `step.attract-tension-flow_couple-understand-story.20` | 6 | 사주 궁합은 매우 좋은 편이에요. 함께할 일을 하나 제안해봐요. | 사주 궁합이 아주 좋게 나와요. 같이 갈 곳을 골라봐요. |
| `step.attract-tension-flow_couple-understand-story.21` | 1 | 사주 궁합은 좋은 편이에요. 함께 즐긴 일이 있다면 다시 제안해봐요. | 사주 궁합이 좋은 편이에요. 즐거웠던 약속이 있다면 또 잡아봐요. |
| `step.attract-tension-flow_couple-understand-story.21` | 2 | 사주 궁합은 좋은 편이에요. 함께 즐긴 일이 있다면 다시 제안해봐요. | 사주로 본 궁합은 좋은 편이에요. 함께 좋았던 일이 있다면 다시 해봐요. |
| `step.attract-tension-flow_couple-understand-story.21` | 3 | 사주 궁합은 좋은 편이에요. 함께 즐긴 일이 있다면 다시 제안해봐요. | 사주 궁합이 좋게 나오는 편이에요. 함께 편했던 곳이 있다면 또 가봐요. |
| `step.attract-tension-flow_couple-understand-story.21` | 4 | 사주 궁합은 좋은 편이에요. 함께 즐긴 일이 있다면 다시 제안해봐요. | 두 사람 궁합은 좋은 편이에요. 함께 재미있던 일이 있다면 또 해봐요. |
| `step.attract-tension-flow_couple-understand-story.21` | 5 | 사주 궁합은 좋은 편이에요. 함께 즐긴 일이 있다면 다시 제안해봐요. | 사주 궁합이 좋은 편이에요. 함께 웃었던 일이 있다면 또 해봐요. |
| `step.attract-tension-flow_couple-understand-story.21` | 6 | 사주 궁합은 좋은 편이에요. 함께 즐긴 일이 있다면 다시 제안해봐요. | 사주 궁합은 좋은 쪽이에요. 같이 즐긴 일이 있다면 또 권해봐요. |
| `step.attract-tension-flow_couple-understand-story.22` | 1 | 사주 궁합은 보통이에요. 서로 원하는 것을 하나씩 말해봐요. | 사주 궁합이 보통이에요. 바라는 점을 하나씩 나눠봐요. |
| `step.attract-tension-flow_couple-understand-story.22` | 2 | 사주 궁합은 보통이에요. 서로 원하는 것을 하나씩 말해봐요. | 사주로 본 궁합은 보통이에요. 서로 원하는 것을 편하게 말해봐요. |
| `step.attract-tension-flow_couple-understand-story.22` | 3 | 사주 궁합은 보통이에요. 서로 원하는 것을 하나씩 말해봐요. | 사주 궁합은 중간 정도예요. 서로 원하는 것을 하나씩 들어봐요. |
| `step.attract-tension-flow_couple-understand-story.22` | 4 | 사주 궁합은 보통이에요. 서로 원하는 것을 하나씩 말해봐요. | 두 사람 궁합은 보통이에요. 각자 기대하는 것을 말해봐요. |
| `step.attract-tension-flow_couple-understand-story.22` | 5 | 사주 궁합은 보통이에요. 서로 원하는 것을 하나씩 말해봐요. | 사주로 보면 궁합이 보통이에요. 바라는 점을 번갈아 이야기해봐요. |
| `step.attract-tension-flow_couple-understand-story.22` | 6 | 사주 궁합은 보통이에요. 서로 원하는 것을 하나씩 말해봐요. | 사주 궁합이 보통으로 나와요. 하고 싶은 일을 서로 물어봐요. |
| `step.attract-tension-flow_couple-understand-story.23` | 1 | 사주 궁합은 주의가 필요한 편이에요. 서로 원하는 것이 같은지 물어봐요. | 사주 궁합은 주의가 필요한 편이에요. 서로의 생각이 같은지 확인해봐요. |
| `step.attract-tension-flow_couple-understand-story.23` | 2 | 사주 궁합은 주의가 필요한 편이에요. 서로 원하는 것이 같은지 물어봐요. | 사주로 보면 궁합은 주의가 필요한 편이에요. 서로의 뜻을 먼저 들어봐요. |
| `step.attract-tension-flow_couple-understand-story.23` | 3 | 사주 궁합은 주의가 필요한 편이에요. 서로 원하는 것이 같은지 물어봐요. | 사주 궁합에 조심할 점이 있는 편이에요. 바라는 점이 같은지 물어봐요. |
| `step.attract-tension-flow_couple-understand-story.23` | 4 | 사주 궁합은 주의가 필요한 편이에요. 서로 원하는 것이 같은지 물어봐요. | 두 사람 궁합은 주의가 필요한 편이에요. 기대하는 것이 같은지 알아봐요. |
| `step.attract-tension-flow_couple-understand-story.23` | 5 | 사주 궁합은 주의가 필요한 편이에요. 서로 원하는 것이 같은지 물어봐요. | 궁합 풀이는 주의가 필요한 편이에요. 원하는 것을 서로 맞춰봐요. |
| `step.attract-tension-flow_couple-understand-story.23` | 6 | 사주 궁합은 주의가 필요한 편이에요. 서로 원하는 것이 같은지 물어봐요. | 사주로 본 궁합은 주의가 필요한 편이에요. 같은 생각인지 살펴봐요. |
| `step.attract-tension-flow_couple-understand-story.24` | 1 | 사주 궁합은 더 주의가 필요한 편이에요. 중요한 답은 재촉하지 말아요. | 사주 궁합은 더 주의가 필요한 편이에요. 큰 결정은 서두르지 말아요. |
| `step.attract-tension-flow_couple-understand-story.24` | 2 | 사주 궁합은 더 주의가 필요한 편이에요. 중요한 답은 재촉하지 말아요. | 사주로 보면 궁합은 더 주의가 필요한 편이에요. 대답은 천천히 기다려요. |
| `step.attract-tension-flow_couple-understand-story.24` | 3 | 사주 궁합은 더 주의가 필요한 편이에요. 중요한 답은 재촉하지 말아요. | 사주 궁합에 조심할 점이 더 있는 편이에요. 답을 바로 재촉하지 말아요. |
| `step.attract-tension-flow_couple-understand-story.24` | 4 | 사주 궁합은 더 주의가 필요한 편이에요. 중요한 답은 재촉하지 말아요. | 두 사람 궁합은 더 주의가 필요한 편이에요. 중요한 일은 천천히 정해요. |
| `step.attract-tension-flow_couple-understand-story.24` | 5 | 사주 궁합은 더 주의가 필요한 편이에요. 중요한 답은 재촉하지 말아요. | 궁합 풀이는 더 주의가 필요한 편이에요. 결론을 빨리 내리지 말아요. |
| `step.attract-tension-flow_couple-understand-story.24` | 6 | 사주 궁합은 더 주의가 필요한 편이에요. 중요한 답은 재촉하지 말아요. | 사주로 본 궁합은 더 주의가 필요한 편이에요. 여유 있게 이야기해요. |
| `step.signal-interp.40` | 1 | 함께하고 싶은 일을 말한 뒤 상대의 생각도 들어봐요. | 같이 하고 싶은 것을 말하고 상대 의견도 들어봐요. |
| `step.signal-interp.40` | 2 | 함께하고 싶은 일을 말한 뒤 상대의 생각도 들어봐요. | 원하는 일을 함께하자고 말한 뒤 상대 뜻도 물어봐요. |
| `step.signal-interp.40` | 3 | 함께하고 싶은 일을 말한 뒤 상대의 생각도 들어봐요. | 함께 바라는 일을 먼저 이야기하고 상대 생각도 들어봐요. |
| `step.signal-interp.40` | 4 | 함께하고 싶은 일을 말한 뒤 상대의 생각도 들어봐요. | 같이할 계획을 먼저 말하고 상대 마음도 확인해봐요. |
| `step.signal-interp.40` | 5 | 함께하고 싶은 일을 말한 뒤 상대의 생각도 들어봐요. | 상대에게 같이할 일을 권하고 어떤지 물어봐요. |
| `step.signal-interp.40` | 6 | 함께하고 싶은 일을 말한 뒤 상대의 생각도 들어봐요. | 함께 해보고 싶은 일을 말하고 상대의 답도 들어봐요. |
| `step.signal-interp.41` | 1 | 상대가 무언가 제안하면 내가 원하는 점도 말해봐요. | 상대가 무언가 권하면 내가 바라는 점도 말해봐요. |
| `step.signal-interp.41` | 2 | 상대가 무언가 제안하면 내가 원하는 점도 말해봐요. | 상대가 먼저 의견을 내면 내 생각도 함께 말해봐요. |
| `step.signal-interp.41` | 3 | 상대가 무언가 제안하면 내가 원하는 점도 말해봐요. | 상대의 제안을 들을 때 내가 하고 싶은 것도 말해봐요. |
| `step.signal-interp.41` | 4 | 상대가 무언가 제안하면 내가 원하는 점도 말해봐요. | 상대가 계획을 말하면 내 뜻도 함께 전해봐요. |
| `step.signal-interp.41` | 5 | 상대가 무언가 제안하면 내가 원하는 점도 말해봐요. | 상대의 제안에 내가 원하는 방법도 덧붙여 말해봐요. |
| `step.signal-interp.41` | 6 | 상대가 무언가 제안하면 내가 원하는 점도 말해봐요. | 상대가 같이하자고 하면 내가 편한 방식도 말해봐요. |
| `step.signal-interp.42` | 1 | 함께 정할 일이 있다면 서로의 생각부터 물어봐요. | 같이 결정할 일은 서로의 의견부터 들어봐요. |
| `step.signal-interp.42` | 2 | 함께 정할 일이 있다면 서로의 생각부터 물어봐요. | 함께 고를 일이 생기면 상대 생각을 먼저 물어봐요. |
| `step.signal-interp.42` | 3 | 함께 정할 일이 있다면 서로의 생각부터 물어봐요. | 무언가 같이 정하기 전에 서로 어떻게 생각하는지 물어봐요. |
| `step.signal-interp.42` | 4 | 함께 정할 일이 있다면 서로의 생각부터 물어봐요. | 같이 고를 때는 각자 원하는 것부터 말해봐요. |
| `step.signal-interp.42` | 5 | 함께 정할 일이 있다면 서로의 생각부터 물어봐요. | 함께 결정할 일이 있으면 서로 바라는 점부터 나눠봐요. |
| `step.signal-interp.42` | 6 | 함께 정할 일이 있다면 서로의 생각부터 물어봐요. | 같이 정할 일은 상대와 생각부터 이야기해봐요. |
| `step.signal-interp.43` | 1 | 부탁을 받으면 내가 할 수 있는 범위를 먼저 말해봐요. | 부탁을 받으면 어디까지 할 수 있는지 먼저 말해봐요. |
| `step.signal-interp.43` | 2 | 부탁을 받으면 내가 할 수 있는 범위를 먼저 말해봐요. | 상대가 부탁할 때는 도울 수 있는 만큼을 먼저 말해봐요. |
| `step.signal-interp.43` | 3 | 부탁을 받으면 내가 할 수 있는 범위를 먼저 말해봐요. | 무언가 부탁받으면 가능한 부분을 먼저 이야기해봐요. |
| `step.signal-interp.43` | 4 | 부탁을 받으면 내가 할 수 있는 범위를 먼저 말해봐요. | 부탁이 들어오면 내가 맡을 수 있는 일을 먼저 말해봐요. |
| `step.signal-interp.43` | 5 | 부탁을 받으면 내가 할 수 있는 범위를 먼저 말해봐요. | 상대의 부탁에는 할 수 있는 범위부터 설명해봐요. |
| `step.signal-interp.43` | 6 | 부탁을 받으면 내가 할 수 있는 범위를 먼저 말해봐요. | 도와달라는 말을 들으면 가능한 정도를 먼저 말해봐요. |
| `step.signal-interp.44` | 1 | 불편한 일이 있다면 한 가지씩 구체적으로 말해봐요. | 불편한 점이 있으면 하나씩 분명하게 말해봐요. |
| `step.signal-interp.44` | 2 | 불편한 일이 있다면 한 가지씩 구체적으로 말해봐요. | 불편한 부분은 한 번에 하나씩 자세히 이야기해봐요. |
| `step.signal-interp.44` | 3 | 불편한 일이 있다면 한 가지씩 구체적으로 말해봐요. | 불편한 일이 있다면 차례대로 구체적으로 말해봐요. |
| `step.signal-interp.44` | 4 | 불편한 일이 있다면 한 가지씩 구체적으로 말해봐요. | 부담되는 일은 하나씩 나누어 설명해봐요. |
| `step.signal-interp.44` | 5 | 불편한 일이 있다면 한 가지씩 구체적으로 말해봐요. | 신경 쓰이는 일은 한 가지씩 알기 쉽게 말해봐요. |
| `step.signal-interp.44` | 6 | 불편한 일이 있다면 한 가지씩 구체적으로 말해봐요. | 불편한 점이 있으면 한 가지씩 차분히 말해봐요. |
| `step.signal-interp.45` | 1 | 함께할 일을 제안한 뒤 상대가 원하는 방식도 물어봐요. | 같이할 일을 권하고 상대가 바라는 방법도 물어봐요. |
| `step.signal-interp.45` | 2 | 함께할 일을 제안한 뒤 상대가 원하는 방식도 물어봐요. | 함께할 계획을 말한 뒤 상대가 편한 방식도 물어봐요. |
| `step.signal-interp.45` | 3 | 함께할 일을 제안한 뒤 상대가 원하는 방식도 물어봐요. | 같이할 일을 말하고 상대는 어떻게 하고 싶은지 물어봐요. |
| `step.signal-interp.45` | 4 | 함께할 일을 제안한 뒤 상대가 원하는 방식도 물어봐요. | 함께할 일정을 제안한 뒤 상대에게 맞는 방식도 확인해봐요. |
| `step.signal-interp.45` | 5 | 함께할 일을 제안한 뒤 상대가 원하는 방식도 물어봐요. | 같이하자고 말한 뒤 상대가 원하는 방향도 들어봐요. |
| `step.signal-interp.45` | 6 | 함께할 일을 제안한 뒤 상대가 원하는 방식도 물어봐요. | 함께할 일을 말하고 어떤 방법이 좋은지 들어봐요. |
| `step.signal-interp.46` | 1 | 먼저 연락하고 싶다면 짧은 안부부터 전해봐요. | 먼저 연락할 때는 짧은 인사부터 해봐요. |
| `step.signal-interp.46` | 2 | 먼저 연락하고 싶다면 짧은 안부부터 전해봐요. | 먼저 말을 걸고 싶으면 가벼운 인사부터 건네봐요. |
| `step.signal-interp.46` | 3 | 먼저 연락하고 싶다면 짧은 안부부터 전해봐요. | 먼저 연락할 때는 요즘 어떻게 지내는지 물어봐요. |
| `step.signal-interp.46` | 4 | 먼저 연락하고 싶다면 짧은 안부부터 전해봐요. | 연락하고 싶을 때는 잘 지내는지부터 물어봐요. |
| `step.signal-interp.46` | 5 | 먼저 연락하고 싶다면 짧은 안부부터 전해봐요. | 연락할 생각이 들면 짧은 안부 인사를 먼저 보내봐요. |
| `step.signal-interp.46` | 6 | 먼저 연락하고 싶다면 짧은 안부부터 전해봐요. | 먼저 소식을 전할 때는 짧은 안부로 시작해봐요. |
| `step.signal-interp.47` | 1 | 약속을 정하기 전에 서로 가능한 시간을 확인해봐요. | 만날 날을 잡기 전에 서로 되는 시간부터 알아봐요. |
| `step.signal-interp.47` | 2 | 약속을 정하기 전에 서로 가능한 시간을 확인해봐요. | 약속을 잡을 때는 서로 비는 시간을 먼저 물어봐요. |
| `step.signal-interp.47` | 3 | 약속을 정하기 전에 서로 가능한 시간을 확인해봐요. | 일정을 정하기 전에 서로 편한 시간을 확인해봐요. |
| `step.signal-interp.47` | 4 | 약속을 정하기 전에 서로 가능한 시간을 확인해봐요. | 약속 날짜를 고르기 전에 각자 되는 때를 물어봐요. |
| `step.signal-interp.47` | 5 | 약속을 정하기 전에 서로 가능한 시간을 확인해봐요. | 만나기로 하기 전에 서로 여유 있는 날을 이야기해봐요. |
| `step.signal-interp.47` | 6 | 약속을 정하기 전에 서로 가능한 시간을 확인해봐요. | 약속을 잡기 전에 각자 가능한 일정을 이야기해봐요. |
| `step.signal-interp.48` | 1 | 도움을 주기 전에 어떤 도움이 필요한지 물어봐요. | 상대를 돕기 전에 무엇이 필요한지 먼저 물어봐요. |
| `step.signal-interp.48` | 2 | 도움을 주기 전에 어떤 도움이 필요한지 물어봐요. | 도와주기 전에 상대가 원하는 도움을 확인해봐요. |
| `step.signal-interp.48` | 3 | 도움을 주기 전에 어떤 도움이 필요한지 물어봐요. | 도와줄 때는 어느 부분에 도움이 필요한지부터 알아봐요. |
| `step.signal-interp.48` | 4 | 도움을 주기 전에 어떤 도움이 필요한지 물어봐요. | 돕고 싶을 때는 어떻게 도우면 좋을지 물어봐요. |
| `step.signal-interp.48` | 5 | 도움을 주기 전에 어떤 도움이 필요한지 물어봐요. | 도움을 주기 전에 상대에게 필요한 것을 들어봐요. |
| `step.signal-interp.48` | 6 | 도움을 주기 전에 어떤 도움이 필요한지 물어봐요. | 상대 일을 거들기 전에 무엇을 도울지 물어봐요. |
| `step.signal-interp.49` | 1 | 답을 기다리는 일이 있다면 언제 답할 수 있는지 물어봐요. | 답이 필요한 일은 언제쯤 알려줄 수 있는지 물어봐요. |
| `step.signal-interp.49` | 2 | 답을 기다리는 일이 있다면 언제 답할 수 있는지 물어봐요. | 답장을 기다릴 때는 상대가 답하기 편한 때를 물어봐요. |
| `step.signal-interp.49` | 3 | 답을 기다리는 일이 있다면 언제 답할 수 있는지 물어봐요. | 상대의 대답을 기다린다면 언제 연락할 수 있는지 물어봐요. |
| `step.signal-interp.49` | 4 | 답을 기다리는 일이 있다면 언제 답할 수 있는지 물어봐요. | 결정을 기다리는 일이 있으면 언제 답할 수 있는지 미리 물어봐요. |
| `step.signal-interp.49` | 5 | 답을 기다리는 일이 있다면 언제 답할 수 있는지 물어봐요. | 상대에게 답을 받아야 하면 언제 답할 수 있는지 확인해봐요. |
| `step.signal-interp.49` | 6 | 답을 기다리는 일이 있다면 언제 답할 수 있는지 물어봐요. | 대답을 기다리는 중이라면 언제쯤 알 수 있는지 물어봐요. |
| `step.signal-interp.50` | 1 | 제안한 일은 서로 가능한 시간을 확인하며 정해봐요. | 먼저 제안한 일은 서로 되는 시간을 보면서 정해봐요. |
| `step.signal-interp.50` | 2 | 제안한 일은 서로 가능한 시간을 확인하며 정해봐요. | 나온 계획은 각자 편한 때를 살펴보며 정해봐요. |
| `step.signal-interp.50` | 3 | 제안한 일은 서로 가능한 시간을 확인하며 정해봐요. | 해보자고 한 일은 서로 비는 날을 알아보며 날짜를 맞춰봐요. |
| `step.signal-interp.50` | 4 | 제안한 일은 서로 가능한 시간을 확인하며 정해봐요. | 함께하자고 한 일은 각자 되는 날을 보며 날짜를 잡아봐요. |
| `step.signal-interp.50` | 5 | 제안한 일은 서로 가능한 시간을 확인하며 정해봐요. | 먼저 권해 본 일은 서로 여유 있는 때를 확인하고 정해봐요. |
| `step.signal-interp.50` | 6 | 제안한 일은 서로 가능한 시간을 확인하며 정해봐요. | 이야기한 일은 서로 괜찮은 날짜를 살펴보고 정해봐요. |
| `step.signal-interp.51` | 1 | 대화할 때는 상대가 말을 마칠 때까지 들어봐요. | 이야기할 때는 상대 말이 끝날 때까지 들어봐요. |
| `step.signal-interp.51` | 2 | 대화할 때는 상대가 말을 마칠 때까지 들어봐요. | 말을 나눌 때는 상대 이야기를 끝까지 들어봐요. |
| `step.signal-interp.51` | 3 | 대화할 때는 상대가 말을 마칠 때까지 들어봐요. | 대화 중에는 상대가 다 말할 때까지 기다려봐요. |
| `step.signal-interp.51` | 4 | 대화할 때는 상대가 말을 마칠 때까지 들어봐요. | 상대가 말을 끝낸 뒤에 내 이야기를 시작해봐요. |
| `step.signal-interp.51` | 5 | 대화할 때는 상대가 말을 마칠 때까지 들어봐요. | 상대가 말할 때는 중간에 끊지 말고 들어봐요. |
| `step.signal-interp.51` | 6 | 대화할 때는 상대가 말을 마칠 때까지 들어봐요. | 대화를 나눌 때는 상대가 다 말한 뒤에 답해봐요. |
| `step.signal-interp.52` | 1 | 서로 말한 내용에서 함께할 수 있는 일을 골라봐요. | 나눈 이야기 중에서 같이 해볼 일을 골라봐요. |
| `step.signal-interp.52` | 2 | 서로 말한 내용에서 함께할 수 있는 일을 골라봐요. | 서로 꺼낸 의견 가운데 함께할 일을 정해봐요. |
| `step.signal-interp.52` | 3 | 서로 말한 내용에서 함께할 수 있는 일을 골라봐요. | 주고받은 대화에서 같이할 만한 일을 찾아봐요. |
| `step.signal-interp.52` | 4 | 서로 말한 내용에서 함께할 수 있는 일을 골라봐요. | 각자 말한 것 가운데 함께 해볼 일을 골라봐요. |
| `step.signal-interp.52` | 5 | 서로 말한 내용에서 함께할 수 있는 일을 골라봐요. | 서로 나눈 생각에서 같이할 계획을 골라봐요. |
| `step.signal-interp.52` | 6 | 서로 말한 내용에서 함께할 수 있는 일을 골라봐요. | 이야기에서 나온 것 중 함께할 수 있는 일을 정해봐요. |
| `step.signal-interp.53` | 1 | 생각이 다르면 상대의 말을 어떻게 이해했는지 말해봐요. | 의견이 다를 때는 상대 말을 어떻게 들었는지 전해봐요. |
| `step.signal-interp.53` | 2 | 생각이 다르면 상대의 말을 어떻게 이해했는지 말해봐요. | 서로 뜻이 다르면 내가 상대의 말을 이렇게 이해했다고 말해봐요. |
| `step.signal-interp.53` | 3 | 생각이 다르면 상대의 말을 어떻게 이해했는지 말해봐요. | 생각이 다르면 상대의 뜻을 어떻게 받아들였는지 말해봐요. |
| `step.signal-interp.53` | 4 | 생각이 다르면 상대의 말을 어떻게 이해했는지 말해봐요. | 의견이 엇갈리면 상대 말을 내가 이해한 대로 말해봐요. |
| `step.signal-interp.53` | 5 | 생각이 다르면 상대의 말을 어떻게 이해했는지 말해봐요. | 판단이 다르면 상대의 이야기를 정리해서 다시 말해봐요. |
| `step.signal-interp.53` | 6 | 생각이 다르면 상대의 말을 어떻게 이해했는지 말해봐요. | 생각에 차이가 있으면 내가 들은 상대의 말이 맞는지 확인해봐요. |
| `step.signal-interp.54` | 1 | 중요한 이야기는 서로 편한 시간을 정해서 나눠봐요. | 중요한 이야기는 서로 여유 있는 때를 잡아 나눠봐요. |
| `step.signal-interp.54` | 2 | 중요한 이야기는 서로 편한 시간을 정해서 나눠봐요. | 중요한 대화는 각자 괜찮은 때를 맞춰서 해봐요. |
| `step.signal-interp.54` | 3 | 중요한 이야기는 서로 편한 시간을 정해서 나눠봐요. | 중요한 일은 서로 편한 날짜를 골라서 이야기해봐요. |
| `step.signal-interp.54` | 4 | 중요한 이야기는 서로 편한 시간을 정해서 나눠봐요. | 진지한 이야기는 서로 되는 시간을 정해서 나눠봐요. |
| `step.signal-interp.54` | 5 | 중요한 이야기는 서로 편한 시간을 정해서 나눠봐요. | 조심스러운 이야기는 서로 편한 때를 정해서 꺼내봐요. |
| `step.signal-interp.54` | 6 | 중요한 이야기는 서로 편한 시간을 정해서 나눠봐요. | 차분히 나눌 대화는 상대와 편한 날을 정해서 해봐요. |
