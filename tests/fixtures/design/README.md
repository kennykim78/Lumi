# `tests/fixtures/design/` — 시험이 읽는 디자인 정본

추적되는 시험이 직접 읽는 아트보드만 둔다(`_workspace/` 는 git 이 무시해 CI 에 없다).
파일 내용은 고치지 않는다. 폴더 깊이는 시안의 상대 경로(`../../../../public/…`)가 저장소 루트에 닿도록 유지한다.

| 파일 | 읽는 곳 |
|---|---|
| `RC39/RC39-B4-birth-roster.dc.html` | `tools/comp-block-manifest.mjs` · `tools/comp-mirror-diff.test.mjs` · `web/rc39B4.test.js` |
| `RC39/RC39-room-states.dc.html` | `web/rc39RoomState.test.js` |
| `RC39/RC39-couple.dc.html` | `web/v2CoupleFacePicker.test.js` · `web/rc39Couple7eR2.test.js` |
| `RC40/RC40-graph.dc.html` | `web/rc40Graph.test.js` |

`_workspace/design/RC39/src/RC39-boot-states.dc.html` 은 `_workspace/` 에서 이미 추적 중이라 옮기지 않았다.
