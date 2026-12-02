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

Write every situation with **you on the right**. Wrap side words in braces, as in `on the {left}`, so they
flip when the player picks the left side. If a situation only makes sense from one side, add
`fixedSide: 'left'` (or `'right'`), and it won't be mirrored. For a shot played from the forehand side,
use `handedSide: true` with `authoredSide` set to the side a right-hander plays it from.

Handedness tools: a choice step can use `optionsBy: { you, partner, both, neither }` (keyed by whose
forehand is in the middle) instead of `options`, an aim step can use `hitter: 'taker'`, and text can
include `{hands}` ("You are both right-handed.") and `{taker_volleys}`.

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

### Phase 2b: your side and phones ✅
- Choose your side (left/revés or right/drive) on the home screen. Situations are mirrored: positions,
  target zones and left/right wording all flip. "Down the middle" and "The víbora" depend on
  handedness, so they always play from one side (marked "Right side only" / "Left side only")
- Compact phone layout: the court stays fixed at the top, and only the question panel scrolls

### Phase 2c: handedness and double walls ✅
- "Your game" settings: your side, your hand and your partner's hand
- "Down the middle" picks the right answer from who has their forehand in the middle (you, your partner,
  both or neither, with the cross-court player as the tie-breaker)
- "The víbora" is played from your forehand side (left for right-handers, right for left-handers)
- Two double-wall situations, back glass then side glass and side glass then back glass, with animated
  rebounds off both walls (22 situations in total)

### Phase 3: game feel ✅
- Timed mode (home screen setting): 11–12 s for a choice, 9 s for a tap. Running out scores 0 and
  shows the best answer
- Best-answer streak, shown in the top bar and the feedback, with the longest streak recorded
- Daily challenge: the same five situations for everyone each day (seeded by date, from all levels).
  Only the first run counts. Includes a day streak and a "Copy result" button that copies a coloured-square summary
- Sound effects synthesised with Web Audio (hits, bounces, glass, right/wrong, fanfare), with an on/off setting
- 15 achievements, with a pop-up when you earn one
- Stats: streak tiles, and points won by skill (hit or leave, shot choice, aiming, positioning,
  teamwork and rules) with the weakest flagged. "Practise weak spots" replays the five situations with the lowest best score
- A step's skill is worked out from its type and label. Override it with `skill: 'reading' | 'shots' | 'aim' | 'move' | 'teamwork'`

### Phase 4: online (proposed)
- Deploy to a public URL; optional accounts and cloud-saved progress
- Leaderboards; a scenario editor so coaches can build and share situations
