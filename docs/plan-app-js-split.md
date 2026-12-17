# Plan: split web/app.js into modules (document only, no code change)

Measured 2026-12-18.

## Current state
- web/app.js: 9058 lines, 483 KB, 126 import lines.
- Largest functions (approximate, start of one to start of the next): renderToday 470, renderCouple 391, mountHostRoom 292, renderCoupleEntry 222, settingsBuildEditor 210.
- 17 module-level `let` variables (_activeParty, _activeCleanup, _situation, _shareContext, _resultOpen, and others).
- About 100 test or tool files mention app.js. 8 numbered measure modules (excluding tests) name web/app.js. Many tests read app.js as text and match on source, so moving a function breaks them even when behavior is unchanged.

## What makes this expensive
The code move is easy. The cost is the tests that lock source text and bytes. Each move needs either a test that reads the new file, or a revert layer that rebuilds the old app.js bytes.

## Step 0 (before any move)
1. List every test that reads app.js as text and which functions each one matches.
2. Add one test helper `appSource()` that returns app.js plus the split files joined. Switch text-matching tests to it. No product code changes, so this step is safe alone.
3. Decide how to treat byte locks: freeze them as of the last commit before the split (record it in the change history) instead of stacking more revert layers. This needs the director's approval.

## Order of moves (one module per commit, smallest coupling first)
| # | New file | Contents | Shared state |
|---|---|---|---|
| 1 | web/screens/legal-route.js | privacy policy screen | none expected |
| 2 | web/screens/history-route.js | past meetings, report archive | none expected |
| 3 | web/sections/today-sections.js | saju, numerology, biorhythm, star sign, zodiac, tarot sections | read only |
| 4 | web/screens/people.js | people list, person detail, add form | low |
| 5 | web/screens/settings.js | settings editors, delete all data | _onboardingAfterDelete |
| 6 | web/screens/onboarding.js | splash, profile | _joinSelfPrefill |
| 7 | web/screens/party.js | create, host room, board entry | _activeParty, _partyLiveRoom, _activeCleanup |
| 8 | web/screens/couple.js | entry, reveal, result | _situation, _resultOpen, _shareContext |
| 9 | web/screens/today.js | today screen and context | _todayEmphasis, _todayRendered |

app.js keeps boot, routing (`resolve`), tab bar and state. Target: under 1500 lines.

## Rules for each move
- Shared state goes into web/appState.js with get/set functions. A screen module must not import app.js (no cycles).
- Run `node tools/preload-gen.mjs` (the modulepreload list comes from the import graph).
- Move code as is. No renaming or cleanup in the same commit.
- Check: full suite and E2E, plus the mock-server walk for the moved screen.

## Recommendation
Do steps 0 and moves 1 to 3 first, then decide on the rest from the measured test breakage. No size estimate for the whole job until step 0 has produced the list.
