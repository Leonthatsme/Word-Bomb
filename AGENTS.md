# Word Bomb

## Project context

Word Bomb is a word game for showing off the study course at a school open day. The repository description says players make a word before time runs out, can play solo or multiplayer, and earn points based on how unique each word is. Players have two lives, can enter a username, and can record a high score on a leaderboard.

The repository was empty when this file was created; there was no source code or README to preserve. The game description above comes from the GitHub repository metadata.

## Current implementation

- `index.html` contains the setup, game, results, leaderboard, rules, settings, appearance dialogs, and preset challenge-panel images.
- `styles.css` provides the responsive zine-inspired design, 12 color themes, eight system-font styles, and optional visual effects. The locally bundled Bangers display font and its license are in `assets/fonts/`.
- `game.js` owns the timer, turn rotation, lives, score calculation, and browser-local leaderboard, appearance, and game settings.
- `assets/` contains the nine user-provided, locally bundled challenge-panel image presets.
- `dictionary.js` bundles the offline English word list used to validate answers; its source and license are documented in `WORDLIST-LICENSE.md`.
- `README.md` explains how to run the game and summarizes its rules.
- Open `index.html` directly in a modern browser; there is no build step or runtime dependency.

The current multiplayer option is local pass-and-play, not online multiplayer. The default starting turn allows 12 seconds, configurable from 6 to 30 seconds; every three correctly submitted words reduce the time by one second, down to a six-second minimum. The count is shared across players and resets for each game. Player 2 can receive a -3 to +3 second adjustment. Answers default to 3–32 letters, match the bundled dictionary, include the shown combo, and must not repeat during that game; the minimum length can be raised to eight letters. The score is one point per letter, two extra points per J/K/Q/V/W/X/Y/Z, and three extra points for words with at least eight letters. The offline dictionary has over 100,000 entries, is not exhaustive, and includes some proper names. Leaderboard, appearance, and game settings are stored only in the current browser.

## Product and implementation guidance

- Prefer a browser-based game that visitors can open and play without installing Python or Pygame.
- Keep the main activity quick to understand and playable with a keyboard as well as on-screen controls.
- Make the timed word challenge, two-life limit, username, score, and leaderboard visible parts of the experience.
- Explain the rules in the interface. Do not imply that online multiplayer or a shared online leaderboard exists unless a backend is implemented.
- Keep the game usable on desktop and mobile-sized screens, with readable contrast and clear feedback for valid and invalid answers.
- Avoid external runtime services for core gameplay so the open-day demo works locally.

## Working conventions

- Inspect the existing project before changing it; preserve established tools and patterns if they are added later.
- Keep changes focused on the Word Bomb experience.
- Update this document when the project architecture or verified game rules change.
- Run the smallest relevant checks after implementation and report limitations accurately.
