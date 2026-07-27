# The Chamber

The Chamber is a frontend-only, same-device, two-player card game inspired directly by **Buckshot Roulette**. It is a private, fan-made project and is not affiliated with or endorsed by the original game’s creators or publisher.

No official Buckshot Roulette artwork, logos, audio, source code, or other official assets are included.

## What is included

- React, Vite, and strict TypeScript
- A reducer-driven local multiplayer game
- Random 2-8 card chambers containing at least one Bullet and one Blank Round, with no more than a two-card difference between their counts
- All eight item effects: Loupe, Cigarettes, Beer, Cutter, Handcuffs, Burner Phone, Expired Medicine, and Adrenaline
- A full-screen device-passing curtain with press-and-hold confirmation
- Private Loupe and Burner Phone reveals
- Hidden opponent hands and an opaque Adrenaline selection flow
- Automatic local match restoration with validation
- Menu, victory, and alternating in-match music with a persistent mute control
- Mobile-first responsive styling for phones, tablets, and desktops
- Vitest coverage for the main rules and persistence

This project has no backend, database, accounts, online multiplayer, WebSockets, external APIs, AI, bots, or computer-controlled opponents.

## Run locally

Requirements:

- Node.js 18 or newer
- npm

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Vite prints the local address to open in your browser.

## Tests and production build

Run the game-logic test suite:

```bash
npm test
```

Run the strict TypeScript check and create the production bundle:

```bash
npm run build
```

Preview the built bundle locally:

```bash
npm run preview
```

## Card artwork

The centralized asset map is in `src/components/cardCatalog.ts`.

Place PNG files at these exact paths:

```text
public/cards/bullet.png
public/cards/blank-round.png
public/cards/loupe.png
public/cards/cigarettes.png
public/cards/beer.png
public/cards/cutter.png
public/cards/handcuffs.png
public/cards/burner-phone.png
public/cards/expired-medicine.png
public/cards/adrenaline.png
public/cards/card-back.png
```

The supplied artwork is already mapped to the first ten paths. A `card-back.png` is optional: when it or any other image is missing or fails to load, the UI displays a cream, red, and charcoal CSS fallback card. Missing images never break a match.

Artwork is rendered with `object-fit: contain`, so differently proportioned cards are not cropped.

## Music

The three supplied tracks are loaded directly from `public/cards`:

```text
public/cards/Opener.mp3
public/cards/Game.mp3
public/cards/Game2.mp3
```

`Opener.mp3` loops on the title, setup, and game-over screens. Once a match begins,
`Game.mp3` and `Game2.mp3` alternate for as long as the match is active. Music is
enabled by default, and the mute setting is remembered in this browser with
`localStorage`.

Browsers can block audio until the first click, tap, or key press. The game
automatically resumes the correct track on that first interaction.

## Change game balance

All adjustable rules live in:

```text
src/game/gameConfig.ts
```

That file controls values such as:

- Maximum and starting health
- Minimum and maximum chamber size
- Items dealt on each reload
- Maximum hand size
- Quantities of every item in the item deck
- Device-handoff hold duration

Game logic is kept in `src/game` rather than scattered through the screen components.

## Saved matches

An unfinished match is automatically stored in the browser’s `localStorage` after meaningful stable state changes.

- Temporary private modal visibility is not saved.
- Restored matches always resume behind the active player’s privacy curtain.
- Invalid, outdated, or malformed data is ignored safely.
- Finished matches are removed from storage.
- The Settings panel can delete the saved match.

Saving is device-local. Nothing is transmitted anywhere.

## Privacy model

When control changes players, the game board is replaced by an opaque full-screen curtain. The next player must press and hold to reveal their turn.

During play:

- Only the active player’s item identities are rendered face up.
- The opponent is represented by card backs and an item count.
- Loupe and Burner Phone results appear in an opaque private screen and are never added to the public log.
- Adrenaline reveals eligible opponent items only inside its required, non-cancellable resolution flow.
- A self-targeted Blank Round and a Handcuffs skip keep the same player in control, so no unnecessary curtain appears.

## Static deployment

The project is a standard Vite single-page application and does not require server functions or a database.

For Vercel, import the repository and use:

- Build command: `npm run build`
- Output directory: `dist`

Vercel usually detects these values automatically for Vite projects.

## Project structure

```text
src/
  components/    Reusable cards, panels, logs, modals, and hold controls
  game/          Config, types, reducer, rules, deck logic, and persistence
  screens/       Title, setup, reload, privacy, game, and game-over screens
  styles/        Responsive visual system
  tests/         Vitest game-logic tests
```

## Future improvement ideas

- Add original, licensed card-back artwork
- Add optional local sound effects alongside the existing music service
- Add a match-history summary stored locally
- Add configurable rule presets and accessibility themes
- Add a guided first-match tutorial
- Add installable PWA/offline support
- Add more original item cards after balance testing
- Add localization without changing the private-information model
