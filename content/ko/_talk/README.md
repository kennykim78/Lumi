# Conversation packs

| Pack | Consumer | Scope |
| --- | --- | --- |
| `today-talk.json` | `web/screens/v2-today-talk.js` | Existing today conversation. |
| `friend-talk.json` | `web/friendTalk.js`, `web/screens/v2-friend-talk.js` | F1/F2 only. Korean solo friend face behind `v2FriendTalk`, false in code and both country configs. |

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
