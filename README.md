# Mirror Rival

A 2D fighting game where your reflection studies how you fight. To beat it, stop
being predictable.

**Play it:** https://yyahyas.github.io/mirror-rival/

> Work in progress. Stage 1 of 4 is done: the full fight with simple shapes and a
> basic enemy that does not learn yet.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Move | A / D or ← / → | Left thumb |
| Jump | W, ↑ or Space | Jump |
| Punch (also in the air) | J | Punch |
| Block | K | Block |
| Pause | Esc | Pause button, top middle |

Best of 3 rounds, 60 seconds each. Blocking drains your guard meter, and an empty
meter breaks your guard. A missed or blocked punch leaves you open.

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

- `npm test` runs the rule, input, scaling and fairness tests.
- Every push to `main` tests, builds and publishes to GitHub Pages
  (`.github/workflows/deploy.yml`).

## Where things are

| Folder | What it holds |
|---|---|
| `src/config` | Every balance number (`balance.js`) and colour (`theme.js`) |
| `src/game` | Fight rules, with no drawing or input code |
| `src/mind` | The enemy. It only sees what is visible on screen, slightly late |
| `src/input` | Keyboard and touch |
| `src/render` | Drawing with Phaser |
| `src/ui` | Health bars, menus and touch buttons |
