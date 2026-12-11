# Spline Game Center and Jolly integration

## Scope
- Keep the existing gift-box protocol and all current game behavior unchanged.
- Add two independently typed iframe adapters and React components, with exact-origin/source message checks, monotonically increasing Game Center sequence numbers, defensive Jolly event handling, WebGL and timeout fallbacks, retry, offscreen unmounting, and effects/reduced-motion support.
- Add `spline_game_center` and `spline_jolly`, both off. Only the development `/design` lab forces the new scenes on.
- Extend `/design` with all three scenes, every documented Game Center command and animation, numeric inputs, Jolly actions, and timestamped sent/received raw-message logs.
- On the White Elephant TV only, show Jolly behind its flag and react to server snapshot changes (join, open, steal, lock, finish). Reactions remain asynchronous and cannot affect game state; failure preserves the existing screen.
- Verify that Dashboard Games already links to White Elephant; change it only if verification shows otherwise.
- Do not build game modes, database changes, or later phases.

## Technical notes
- Shared iframe lifecycle helpers where useful; scene protocols remain separate adapters.
- Game Center `hello` omits `seq`; every other command uses a lifetime-unique increasing `seq` and a generated lab-only identifier. A show waits for its matching `animationDone` before reporting framed.
- Jolly accepts only exact origin and iframe source, then recognizes documented event names defensively without assuming a payload shape.
- Lab results are display-only test inputs, never official game results.

## Verification
- Unit-test protocol validation, sequence behavior, command payloads, flags, and event-to-Jolly mapping.
- Exercise the lab at phone size, collect actual raw messages for all three scenes, and report ready/not-ready honestly.
- Verify Jolly fallback does not alter the TV layout; inspect dashboard Games navigation.
- Update SPLINE_LIBRARY, DEVELOPMENT_STATUS, CHANGELOG, TESTING_REPORT, NEXT_SESSION and roadmap with observed results.
