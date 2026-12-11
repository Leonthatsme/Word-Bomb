# Word Bomb

A quick, browser-based word game for a school open day. Enter a word containing the displayed letter combo before the timer ends. Play solo or pass the screen between two players.

## Run it

Open `index.html` in a modern browser. No installation, build step, or account is required. The game has no external runtime dependencies and works offline.

## Customize it

Use **Settings** to choose a turn length, set a different time allowance for Player 2 in pass-and-play, and adjust the minimum word length. Optional effects can flip or wobble the combo, mirror typed text, reverse the timer bar, add a normal celebration or unleash a confetti overload, and choose a preset picture for the challenge panel. Effects respect the system's reduced-motion preference.

Use **Customize** to choose from 12 color themes and eight system-font styles. The handbill-style headings use the locally bundled Bangers font; its SIL Open Font License is included in `assets/fonts/OFL-Bangers.txt`. **Surprise me** picks a new combination, and **Reset to default** restores Midnight with the System font. Settings and appearance preferences are saved in the current browser.

The visual refresh takes cues from cut-and-paste zines and printed event flyers, using locally generated paper texture and the existing user-provided image presets. Its design references include the [Library of Congress zine guide](https://blogs.loc.gov/thesignal/2026/10/the-zine-atlas/), [Museum of Design Atlanta collage and zine workshop](https://www.museumofdesign.org/moda-events/fragments-into-form-a-collage-zine-workshop), and the [Punk Zine design notes](https://designmd.app/library/punk-zine). For legibility, the [W3C WCAG 2.2 contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum) informed the text and control colors. The font comes from [Google Fonts' Bangers project](https://github.com/google/fonts/tree/main/ofl/bangers) and is bundled locally, so the game still works offline.

## Rules

- Each player starts with two lives.
- Submit a 3–32 letter word in the built-in English dictionary that contains the displayed combo before time runs out. The minimum length and starting turn time can be changed in Settings; the default minimum is three letters and default starting time is 12 seconds.
- Every three accepted words reduce the turn time by one second, down to a six-second minimum. This counts across all players and resets at the start of each game.
- In pass-and-play, Player 2 can receive a different turn length; the adjustment is added to the starting time before difficulty reductions, and the turn never drops below six seconds.
- A word can only be used once in a game.
- Score one point per letter, plus two for each less-common letter (J, K, Q, V, W, X, Y, Z). Words of eight letters or more earn three extra points.
- In pass-and-play mode, players take turns. The last player with a life wins.
- High scores are saved in the current browser's local storage; they are not shared online.

The game checks answers against a bundled offline English word list with over 100,000 entries. No word list contains every valid word or spelling variant, and this one includes some proper names. See [WORDLIST-LICENSE.md](./WORDLIST-LICENSE.md) for dictionary source and licensing.
