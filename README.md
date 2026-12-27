# Crafty Snake

A small 2D physics game. You steer a snake built from five circular segments
joined by physics constraints — you push the head, and the rest of the body
whips along behind it. Plays with a keyboard, a gamepad, or a thumb.

**Controls**

| Input | Move | Debug overlay |
| --- | --- | --- |
| Keyboard | `W` `A` `S` `D` or arrow keys (diagonals work) | `` ` `` |
| Gamepad | Left stick (analog) or d-pad | `Start` |
| Touch | Drag anywhere on the arena | `Debug` button |

All three are live at once — there's no mode to switch. When more than one is
pushing, the strongest wins, so a half-tilted stick won't override a key.
The left stick and the thumbstick are both analog: a small push gives gentle
thrust, which makes fine positioning much easier than digital input does.

## Running it

It's a static site with no build step. Any of these work:

```bash
# any static server
npx serve .          # or: npm start
python3 -m http.server 8080
```

Then open `http://localhost:8080`. Opening `index.html` directly from disk
works too, since the scripts are classic scripts rather than ES modules.

## Build stamp

The page shows the date of the commit it was built from, very faintly in the
bottom-left corner. Hover it for the exact UTC timestamp.

It exists to answer "am I looking at the latest deploy, or a cached copy?".
The stamp is cached alongside the page and its scripts, so a stale page
necessarily shows a stale stamp — which is the thing worth knowing. Compare
it against `git log -1 --format=%cI` on `main`.

A commit cannot contain its own hash, but it *can* contain its own
timestamp. `scripts/commit.sh` writes the stamp and then pins the commit's
author and committer dates to that same value, so the two always agree:

```bash
scripts/commit.sh -m "your message"
```

Committing with plain `git commit` just leaves the previous stamp in place,
which under-reports rather than misleads. To restamp without committing,
run `node scripts/stamp.js`.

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
- **Responsive arena** — one world unit is one CSS pixel, so the snake is the
  same physical size on every screen and a phone gets a smaller arena rather
  than the same arena shrunk to illegibility. Rotating the device reshapes the
  world, rebuilds the walls around it, and translates the snake back inside if
  the ground it was standing on just disappeared.
- **Floating thumbstick** — the stick has no fixed home; wherever your thumb
  lands becomes its origin, which matters when you can't see where it's going
  to land. Drag past full tilt and the origin follows, so it never runs out of
  travel mid-turn.
- **Gamepads are polled, not evented** — the Gamepad API has no events for
  stick movement, and `navigator.getGamepads()` returns a snapshot rather than
  live objects, so it is re-read every frame. Browsers also hide pads until a
  button is pressed, so connection is detected lazily instead of at load.

All the tuning values live in [`src/config.js`](src/config.js).

## Layout

```
index.html        page + script tags
style.css
vendor/           Matter.js build (MIT, license included)
src/config.js     all tuning constants
src/layout.js     fits the arena to the viewport
src/keyboard.js   key state
src/gamepad.js    Gamepad API polling, deadzone, d-pad fallback
src/touch.js      floating virtual thumbstick
src/controls.js   merges the three inputs into one direction
src/snake.js      the segmented body and its joints
src/render.js     canvas drawing, thumbstick, debug overlay
src/main.js       bootstrap, responsive layout, game loop
src/version.js    generated build stamp (see scripts/stamp.js)
scripts/stamp.js  writes src/version.js
scripts/commit.sh commit helper that keeps stamp and commit date in sync
```
