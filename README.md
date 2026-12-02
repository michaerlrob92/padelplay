# PadelPlay: padel decision trainer

A browser game that freezes a padel point at a key moment and asks what you'd do:
**hit or leave it, which shot, where to aim, and where to move next.**

No build step and no dependencies. Open `index.html` in a browser, or host the folder on any
static host (GitHub Pages, Netlify, Cloudflare Pages).

## Files

| File | What it is |
| --- | --- |
| `index.html` | Page shell: home, game and summary views |
| `styles.css` | All styling (dark theme, responsive) |
| `app.js` | Court renderer (SVG), game engine, scoring, progress |
| `scenarios.js` | **All game content**: levels and situations |

## Adding a situation

Add an object to `SCENARIOS` in `scenarios.js`. The comment block at the top of that file explains
the coordinates (metres, 10 × 20 court, your side at the bottom) and the 3×3 zone grid used by
`aim` and `move` steps (e.g. `back-L`, `mid-M`, `net-R`).

Step types:

- `choice`: buttons; each option is rated `best` (3 pts), `ok` (1 pt) or `bad` (0 pts), with feedback
- `aim`: tap where the ball should land; list `best` and `ok` zones in the opponents' half
- `move`: tap where to move; list `best` and `ok` zones in your half

A step can include `scene` (positions to change before it's shown) and `after` (positions to animate
once it has been answered, e.g. your partner following you to the net).

A situation can also include a `rally`, which plays before the freeze:

```js
rally: {
  players: { you: [7.3, 14.6] },              // starting positions (default: the scene's)
  shots: [                                     // earlier shots, played in order
    { path: [[7.3, 14.6], [2.7, 3.3, 'b'], [2.5, 1.8]], h: 'mid', players: { you: [7.5, 13] } },
  ],
}
```

The scene ball's `trail` is always played last, as the shot that leads to the decision. In a path,
`'b'` marks a bounce and `'g'` a glass hit. Points on the court's edge count as glass automatically.

## Roadmap

### Phase 1: playable core ✅
- Top-down SVG court with walls, glass, mesh, net, players, ball height, bounce markers and ball path
- 4 question types: hit or leave, shot choice, aim (tap) and move (tap)
- 12 situations across 3 levels (Fundamentals, Tactics, Advanced) that unlock in turn
- Feedback and a key takeaway for every situation; best scores saved in the browser

### Phase 2: animated rallies and more situations ✅
- Each situation's lead-up plays out (with arcs, bounces and glass rebounds, and players moving and swinging), then freezes at the decision. Skip and Replay buttons included
- Aimed shots fly with a real arc; balls coming off the glass between steps are animated
- 8 new situations (20 in total): serving, off the side glass, moving with the ball, split opponents,
  lobbing net-huggers, the switch (cambio), the contra-pared, and playing from outside the court
- Respects the "reduce motion" accessibility setting

### Phase 2b: still to do (proposed)
- Choose your side (left or right) and flip situations to match; left-handed partners
- Double-wall rebounds
- Compact phone layout (court and question on one screen)

### Phase 3: game feel (proposed)
- Timed mode (decide before the ball arrives), streaks, daily challenge
- Sound effects, achievements, stats on your weakest situation types

### Phase 4: online (proposed)
- Deploy to a public URL; optional accounts and cloud-saved progress
- Leaderboards; a scenario editor so coaches can build and share situations
