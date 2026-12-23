# Mirror Rival

A 2D fighting game where your reflection studies how you fight. To beat it, stop
being predictable.

**Play it:** https://yyahyas.github.io/mirror-rival/

How the learning works, in simple words: [HOW_IT_LEARNS.md](HOW_IT_LEARNS.md).

## Play

| Action | Keyboard | Touch |
|---|---|---|
| Move | A / D or ← / → | Left thumb |
| Jump | W, ↑ or Space | Jump |
| Punch (also in the air) | J | Punch |
| Block | K | Block |
| Pause | Esc | Pause button, top right |

Best of 3 rounds, 60 seconds each. Blocking drains your guard meter, and an empty
meter breaks your guard, usually after two or three punches. A missed or blocked
punch leaves you open.

- The first time you press Fight, a short tutorial plays. Press Enter or tap Skip to
  leave it. "How to play" on the title opens it again.
- The card at the top is the shadow's sealed guess, and the number is how sure it is.
  A red frame means it read you. Blue cracks mean you fooled it.
- Turn on **X-Ray** in the pause menu to see its five chances live.
- The pause menu also has the volume and "Reduce shake and flashes".

## Install it on a phone

It then opens full screen and works with no internet.

- **iPhone:** open the link in Safari, tap Share, then "Add to Home Screen".
- **Android:** open the link in Chrome, tap the menu, then "Add to Home screen" or
  "Install app".

A new version downloads quietly and takes over on the title screen, never during a
match.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```
npm install
npm run dev
```

Open the address it prints. A phone on the same Wi-Fi can open the "Network" address.

## Presentation-day backup, with no internet

Do this once while online:

```
npm install
npm run build
```

Then, with no internet, run this and open http://localhost:4173 :

```
npm run preview
```

A laptop or phone that has opened the public link before can also open it again with
no internet, because the whole game is saved on the first visit. Try both the day
before.

## Build and publish

- `npm run build` puts the finished game in `dist`. It stops with an error if any file
  is missing from the offline copy.
- Every push to `main` tests, builds and publishes to GitHub Pages
  (`.github/workflows/deploy.yml`). In a copy of this repository, first choose
  Settings → Pages → Source: GitHub Actions.
- Backup host: `dist` works from any address, so it can be dragged onto
  [Netlify Drop](https://app.netlify.com/drop). Use it only if GitHub Pages is down.

## Test

- `npm test` runs the rule, input, scaling, accuracy, no-cheating, tutorial and
  end-screen tests.
- `npm run simulate` plays hundreds of full matches against pretend players and
  prints who won and how well the shadow predicted them.

## How the picture and sound are made

No image or sound files are used, apart from two free fonts and the app icons.

- **Picture:** at start-up the game paints body parts, glass and light into two
  textures. Each fighter is 13 jointed parts placed by a small skeleton that works out
  how the arms and legs must bend to reach the pose. The enemy uses exactly the same
  body and animations as the player, and gets sharper as its confidence grows. If a
  device cannot keep up, the game lowers sharpness and effects by itself.
- **Sound:** every effect is built from tones and noise (`src/audio/sounds.js`). The
  music is a set of rules (`src/audio/score.js`). You have a tune, and the shadow has
  the same tune upside down. In round 1 you play alone, in round 2 it answers after
  you, and in round 3 it plays first.

## Where things are

| Folder | What it holds |
|---|---|
| `src/config` | Every balance number (`balance.js`) and colour (`theme.js`) |
| `src/game` | Fight rules, with no drawing or input code |
| `src/mind` | The enemy's mind, which only sees what is visible on screen, and the end screen's facts (`matchLog.js`, `matchReport.js`) |
| `src/tutorial` | The five tutorial tasks |
| `src/input` | Keyboard and touch |
| `src/render` | Everything drawn with Phaser: `skeleton.js` and `poses.js` animate the fighters, `mirrorWorld.js` is the stage, `effects.js` the sparks and shake |
| `src/audio` | Sound effects, instruments and music |
| `src/ui` | Health bars, Shadow Mind panel, X-Ray, menus, end screen and touch buttons |
| `tests` | Automated tests and the pretend players they use |

Everything used to make the game is free. Sources and licences: [CREDITS.md](CREDITS.md).
