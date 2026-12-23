# JustLift

A simple training log for gym, calisthenics and bouldering. It shows when you are stuck and what to change.

Live: https://just-lift.vercel.app

- No account. The log is saved only on the phone (browser storage), with a backup file to export and restore.
- Works offline and can be added to the home screen.
- Light and dark mode.

## Files

| File | What it does |
|---|---|
| `index.html`, `style.css` | The page and its look |
| `app.js` | Logging, progress, tips, backup |
| `exercises.js` | All exercises, skills and climb styles, with their pictures |
| `moves.js` | The second pose of each exercise, and the code that moves the picture between them |
| `steps.js` | The "How to do it" steps |
| `gyms.js` | Bouldering gyms: branches and each gym's own grades |
| `merge.js` | Checks entries and combines a backup with the log |
| `sw.js` | Makes the app work offline |
| `scripts/icons.mjs` | Draws the app icons |
| `scripts/release.mjs` | Run before every push: marks the new version for phones |

There is no build step and nothing to install.

## Run it on your computer

```bash
python3 -m http.server 5179
```

Then open http://localhost:5179

## Publish

Push to `main`. Vercel updates the live app by itself, usually within a minute. Other branches get their own preview link.

## Rules to keep saved logs safe

- Never change the storage key `pb:v1` in `app.js`.
- Never rename or remove an exercise, skill key or climb style in `exercises.js`, or a gym, branch or grade in `gyms.js`. Saved logs point to them.
- Before every push, run `node scripts/release.mjs`. Without it, phones don't take the update.
