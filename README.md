# Crafty Snake

A small 2D physics game. You steer a snake built from five circular segments
joined by physics constraints — you push the head, and the rest of the body
whips along behind it.

**Controls**

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` or arrow keys | Move (diagonals work) |
| `` ` `` | Toggle the physics debug overlay |

## Running it

It's a static site with no build step. Any of these work:

```bash
# any static server
npx serve .          # or: npm start
python3 -m http.server 8080
```

Then open `http://localhost:8080`. Opening `index.html` directly from disk
works too, since the scripts are classic scripts rather than ES modules.

## How it works

- **Engine** — [Matter.js](https://brm.io/matter-js/) 0.20.0, vendored into
  `vendor/` so there is nothing to install and no CDN to depend on.
- **Top-down, zero gravity** — `engine.gravity` is `{x: 0, y: 0}`, so all four
  directions behave identically and the arena is bounded by four static walls.
- **The body** — five `Bodies.circle` with radii tapering toward the tail,
  joined head-to-tail by distance `Constraint`s shorter than the sum of their
  radii, so neighbours overlap and read as one creature. A second set of very
  soft "skip" constraints links every *other* segment, which stops the body
  folding flat back on itself without making it rigid.
- **No self-collision** — all five segments share a negative
  `collisionFilter.group`. This matters: without it, the deliberately
  overlapping neighbours fight their own constraints and the chain buzzes
  itself apart.
- **Movement** — force is applied to the head only, before each physics step;
  the other four segments are dragged along by the joints, which is what
  produces the follow-through for free. Speed is clamped *after* the step, so
  the cap applies to the velocity Matter actually integrated.
- **Drag taper** — each segment is draggier than the one before it
  (`frictionAirTaper`), so the tail lags during a turn and the body curves
  instead of tracking rigidly.
- **Fixed timestep** — the loop accumulates real time and steps the engine at
  a fixed 60 Hz, capped at 5 steps per frame so a backgrounded tab doesn't
  try to catch up forever.

All the tuning values live in [`src/config.js`](src/config.js).

## Layout

```
index.html        page + script tags
style.css
vendor/           Matter.js build (MIT, license included)
src/config.js     all tuning constants
src/input.js      keyboard state
src/snake.js      the segmented body and its joints
src/render.js     canvas drawing + debug overlay
src/main.js       bootstrap and game loop
```
