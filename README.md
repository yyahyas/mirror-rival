# Mirror Rival

A 2D fighting game where your reflection studies how you fight. To beat it, stop
being predictable.

**Play it:** https://yyahyas.github.io/mirror-rival/

> Work in progress. Stages 1 and 2 of 4 are done: the full fight and an enemy that
> learns your habits, drawn with simple shapes for now.

How the learning works, in simple words: [HOW_IT_LEARNS.md](HOW_IT_LEARNS.md).

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Move | A / D or ← / → | Left thumb |
| Jump | W, ↑ or Space | Jump |
| Punch (also in the air) | J | Punch |
| Block | K | Block |
| Pause | Esc | Pause button, top middle |

Best of 3 rounds, 60 seconds each. Blocking drains your guard meter, and an empty
meter breaks your guard, usually after two or three punches. A missed or blocked punch leaves you open.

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

## Test and publish

- `npm test` runs the rule, input, scaling, accuracy and no-cheating tests.
- `npm run simulate` plays hundreds of full matches against pretend players and
  prints who won and how well the shadow predicted them.
- Every push to `main` tests, builds and publishes to GitHub Pages
  (`.github/workflows/deploy.yml`).

## Where things are

| Folder | What it holds |
|---|---|
| `src/config` | Every balance number (`balance.js`) and colour (`theme.js`) |
| `src/game` | Fight rules, with no drawing or input code |
| `src/mind` | The enemy's mind. It only sees what is visible on screen |
| `src/input` | Keyboard and touch |
| `src/render` | Drawing with Phaser |
| `src/ui` | Health bars, Shadow Mind panel, X-Ray, menus and touch buttons |
| `tests` | Automated tests and the pretend players they use |
