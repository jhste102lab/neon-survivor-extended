# 노벨피아 서바이버 : 오늘도 연참! — prototype handoff

**Branch:** `feat/novelpia-survivor` · **base:** `b22e975` · **entry:** [serial-rush/index.html](../../serial-rush/index.html)

Continue in `serial-rush/`, not in the root game. This is a standalone playable prototype. The root `index.html`, `src/`, and Cloudflare backend still belong to NEON SURVIVOR. The prototype uses local assets and Web Audio, with no build, API keys, account, or leaderboard service required. A previously shared preview can be a separate snapshot; serve the checked-out branch to test changes.

## First action

From the repository root on this branch run `python3 -m http.server 8780 --bind 127.0.0.1 --directory serial-rush`. Open `http://127.0.0.1:8780/` locally and check the lineup before editing. The next unresolved question is whether the four characters and their attack tells read clearly on a real phone at 1× and 3×. No new gameplay change has been approved with this checkpoint.

## Keep these decisions

- The uploaded lineup is the visual reference. [art/cast.webp](../../serial-rush/art/cast.webp) is the ready-to-use atlas: columns 노벨쨩 (player), 메타쨩 (coins), 작가쨩 (manuscripts), 고라니 (charge). Rows: original standing poses, two running poses, attack, hit. The source photo is not required to run the game. Preserve the mapping in `art.js` and `main.css` together.
- One hard difficulty, dense fast waves, automatic firing and collection. Drag to move, tap dash, cycle 1×/2×/3×. Desktop: WASD/arrows, Space, 1–3, T, Esc. Keep the field uncluttered.
- `battle.js` owns combat and bosses at 1:00, 3:30, 7:00 and 10:00. `app.js` owns input, pacing, sound and screen changes. `shared.js` and `tree.js` own the 12 weapons, three branches and evolution rules. Keep quick choices and the connected icon map instead of a text-heavy list. The original game’s 24-weapon system is not this build.

## Verification scope

Browser checks on the mascot build covered portrait and desktop combat, the title and enemy previews, and five distinct rendered poses per character. The boss check advanced the clock and reduced boss HP to exercise the four identities and victory in sequence; it was not a full difficulty playthrough. Physical-device controls, sustained frame rate and late-run balance remain unverified.

After edits run `for f in serial-rush/*.js serial-rush/audio/*.js; do node --check "$f" || exit 1; done` and exercise the changed interaction in the browser. Root `npm run verify` targets the original game, not this prototype. Keep this branch separate from `main` until integration is requested.
