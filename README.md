# JustLift

A simple training log for gym, calisthenics and bouldering. It shows when you are stuck and what to change.

Live: https://just-lift.vercel.app

- No account. The log is saved only on the phone (browser storage), with a backup file to export and restore.
- Works offline and can be added to the home screen.
- Light and dark mode.

## What it does

- **Log:** 131 gym exercises, 57 calisthenics skills and 24 climb styles, each with a picture. You can also type your own.
- **How to do it:** a moving picture, 3 short steps and a YouTube search link. Hold a small picture, or point the mouse at it, to see it move.
- **Favourites** for all three sports, and saved workout lists.
- **Bouldering:** Camp5, Bump and BHub in the KL area with their own grades, and V grades for any other gym.
- **Progress:** which days you trained this week, and a chart for each exercise.
- **Tips:** shows what has not improved for 3 weeks and what to change.
- **Back:** the arrow or the phone's own back returns to the list.

## Screenshots

Example data.

<table>
<tr><td align="center" width="33%"><img src="docs/1-start.png" width="240" alt="First screen"><br>First screen</td><td align="center" width="33%"><img src="docs/2-gym-list.png" width="240" alt="Choose from pictures"><br>Choose from pictures</td><td align="center" width="33%"><img src="docs/3-how-to-do-it.png" width="240" alt="How to do it: moving picture and steps"><br>How to do it: moving picture and steps</td></tr>
<tr><td align="center" width="33%"><img src="docs/4-favourites.png" width="240" alt="Favourites first"><br>Favourites first</td><td align="center" width="33%"><img src="docs/5-calisthenics.png" width="240" alt="Calisthenics skills"><br>Calisthenics skills</td><td align="center" width="33%"><img src="docs/6-bouldering.png" width="240" alt="Bouldering with each gym's own grades"><br>Bouldering with each gym's own grades</td></tr>
<tr><td align="center" width="33%"><img src="docs/7-progress.png" width="240" alt="Week view and progress"><br>Week view and progress</td><td align="center" width="33%"><img src="docs/8-tips.png" width="240" alt="Tips when you are stuck"><br>Tips when you are stuck</td><td align="center" width="33%"><img src="docs/9-dark.png" width="240" alt="Dark mode"><br>Dark mode</td></tr>
</table>

Every exercise shows its movement:

![Six exercises moving from start to finish](docs/moving.gif)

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
| `docs/` | Screenshots for this page (not part of the live app) |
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
