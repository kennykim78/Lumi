# Conversation packs

| Pack | Consumer | Scope |
| --- | --- | --- |
| `today-talk.json` | `web/screens/v2-today-talk.js` | Existing today conversation. |
| `friend-talk.json` | `web/friendTalk.js`, `web/screens/v2-friend-talk.js` | F1/F2 only. Korean solo friend face behind `v2FriendTalk`, false in code and both country configs. |
| `group-talk.json` | `web/groupTalk.js`, `web/screens/v2-group-talk.js` | G1/G2 only. Korean host board with at least three births; `v2GroupTalk` false in code and every country config. |
| `group-talk.json` (`pair.*`) | `web/groupPair.js`, `web/screens/v2-group-talk.js` | P1/P2 only. `v2GroupPair` defaults to false; no locale enablement or Vietnamese pair copy. |
| `work-days.json` | `web/v2Pack.js`, `web/ui/workResultBlocks.js` | Lines of the other days on the decision, focus and collaboration results (page 1 mock 2026-12-24 11:30, items 11-15), and the saju greetings `hello.*` of the same three chats (page 1b mock 2026-12-24 11:43, items 13-35). Korean only. |
| `p1-tools.json` | `web/p1Tools.js` | The five P1 today tools (page `2026-12-24-p1-today-tools.html`), behind `v2P1Tools` (off). `almanac.*` also needs `v2Almanac` (off). Korean only. |

`v2friendtalk` is registered in both i18n files. The Vietnamese subtree is an
intentional Korean placeholder pending **V1**; Vietnamese screens cannot enter
the friend conversation. `loadFriendTalkPack('vi')` uses the Korean pack until V1.
All new Korean leaves are classified as sentences in `tools/copy-plain.baseline.json`.

Pack groups: `question`, `kind`, `talk`, `guess`, `guessReply`, `face`, `faceWhy`,
`talkLine`, `meaning`, `scoreNote`, `scoreUnknown`, `disagree`, `msg`, `nudge`.
`guess` uses all five directional bands. A missing numeric score retains the
understand row's weaker band, mapping good/smooth to good, neutral to mid and
caution/hard to caution for the meaning sentence. With neither direction the
meaning explicitly says the information is insufficient.

Messages address the name followed by a comma, so no particle is attached to an
arbitrary name. The score slot is followed by the unit 점. Names enter text nodes
and the clipboard only. Storage uses the existing couple scene key and contains
only answer IDs/indexes. Dice use the new `friendDice:` namespace.

The supplied Claude Design mock's kind, slider, guess, two dice and result order
are retained. Production uses app color tokens, keyboard focus, 44px controls,
plain polite sentences, no unsupported astrology axis, and an explicit missing
score state. Mood choices belong to G1/G2 and are outside F1/F2.

G1/G2 retain the supplied Claude Design group mock's mood choices, recommended
game, question card, countdown, side-by-side answers and repeat/change actions.
Coworkers choose the unfamiliar mood and see the same-answer game first. That
game counts raised hands without displaying or selecting any member names.
This improves the mock's name-based hand selection to meet the no-naming rule.
Member names appear only as standalone text in the other games, avoiding Korean
particle errors and sentences addressing an anonymous placeholder. Controls have
a 44px minimum target, scoped token colors and keyboard focus after transitions.

The group state is held only by the current mount and resets on exit/reload.
Missing births remain selectable but cannot be a saju answer. A whole eligible
roster cycle precedes repeats; ties use question element order then roster order.
All ten question texts have exact positive/neutral review entries in
`web/groupTalk.test.js`; changes require manual review rather than a broad regex.
All group copy is classified as strict sentences; element orders and guess
indexes are non-display schema metadata. `v2grouptalk` is registered in ko/vi;
the vi copy and `loadGroupTalkPack('vi')` intentionally use Korean until V1.
The next-game notice returns to the board. G3 enablement and V1 translation
remain outside this slice. Browser fidelity is separate from DOM test coverage.

P1/P2 add the planned two-volunteer conversation to the result's next-game button.
The existing friend chat's two dice and pip dimensions are reused with app tokens.
Compared with that existing mock/implementation, the new flow adds explicit name
selection, one roll per person, a fixed one-minute timer and an early-stop action.
Selected names have pressed states, dice wait for their turn, and controls remain
at least 44px high. At widths up to 280px, pair grids become a single column.
These are implementation comparisons; Chromium screenshots and visual fidelity
at 240px and 360px remain unverified in this sandbox.

`pairDice([idA, idB], when)` sorts the ids and uses only `groupDice:`; faces are 0..5.
Their sum modulo six selects one of six reviewed topics. Closing copy uses the
existing element relation and has no score or missing-birth fallback. All pair
keys are required, so an incomplete pack (including vi) keeps the old next notice.
No pair state is persisted or requested; dispose clears the timer and selections.
`web/groupPair.test.js` reviews every topic/closing, and `web/v2GroupTalk.test.js`
covers the complete flow and flag-off serialized DOM equivalence through next.
The module is reached through the existing dynamic group screen import; the
preload generator excludes this lazy graph, so it adds no eager preload row.

## Drawer and pair chats (stage 6, mock 2026-12-23 22:03)

Flags, all default false, Korean only: `v2CollabTalk` (company drawer), `v2ClassTalk`,
`v2ProjectTalk`, `v2SchoolmateTalk` (school drawers, mock 2026-12-23 23:55) and
`v2CoworkerTalk` (work pair screen). A school drawer is listed only while its flag is on.
With one listed, the exam drawer takes the exam title and the school tab its own help line.
