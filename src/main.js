/* Bootstrap, responsive arena, and the fixed-timestep game loop. */
(function (CS) {
  'use strict';

  var Engine = Matter.Engine,
      Composite = Matter.Composite,
      Bodies = Matter.Bodies,
      Body = Matter.Body;

  var STEP_MS = 1000 / 60;
  var MAX_STEPS_PER_FRAME = 5; // after a background tab, don't try to catch up forever
  var HUD_GAP = 12;
  var CANVAS_BORDER = 2;  // 1px each side, see style.css

  function buildWalls() {
    var w = CS.config.world.width,
        h = CS.config.world.height,
        t = CS.config.world.wallThickness,
        opts = { isStatic: true, restitution: 0.4, friction: 0.05, label: 'wall' };

    // Walls sit mostly outside the arena so only their inner face shows.
    return [
      Bodies.rectangle(w / 2, -t / 2, w + t * 2, t, opts),      // top
      Bodies.rectangle(w / 2, h + t / 2, w + t * 2, t, opts),   // bottom
      Bodies.rectangle(-t / 2, h / 2, t, h + t * 2, opts),      // left
      Bodies.rectangle(w + t / 2, h / 2, t, h + t * 2, opts)    // right
    ];
  }

  /* Space the canvas may occupy. Measured from the viewport rather than
     from the canvas's own box, so resizing the canvas can't feed back into
     the next measurement and oscillate. */
  function available(header) {
    var style = getComputedStyle(document.body);
    var padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
    var padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    // visualViewport tracks mobile browser chrome as it hides and shows.
    var vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
    var vw = (window.visualViewport && window.visualViewport.width) || window.innerWidth;

    return {
      width: Math.min(vw - padX, 1000) - CANVAS_BORDER,
      height: vh - padY - header.offsetHeight - HUD_GAP - CANVAS_BORDER
    };
  }

  /* Shows the commit stamp in the page corner. Because the page, its
     scripts and this stamp are all cached together, a stale stamp means a
     stale page -- which is exactly the thing it exists to reveal. */
  function showVersion() {
    var el = document.getElementById('version');
    if (!el) return;

    var iso = CS.version && CS.version.committed;
    var when = iso ? new Date(iso) : null;
    if (!when || isNaN(when.getTime())) {
      el.textContent = 'dev build';
      el.hidden = false;
      return;
    }

    var local;
    try {
      local = new Intl.DateTimeFormat(undefined, {
        year: 'numeric', month: 'short', day: '2-digit',
        hour: '2-digit', minute: '2-digit'
      }).format(when);
    } catch (err) {
      local = when.toISOString().slice(0, 16).replace('T', ' ');
    }

    el.textContent = 'build ' + local;
    el.title = 'Latest commit: ' + iso + ' (UTC)';
    el.setAttribute('datetime', iso);
    el.hidden = false;
  }

  function start() {
    showVersion();
    var canvas = document.getElementById('game');
    var header = document.querySelector('.hud');
    var padLabel = document.getElementById('pad-status');
    var debugBtn = document.getElementById('debug-toggle');

    var engine = Engine.create();
    engine.gravity.x = 0;
    engine.gravity.y = 0;        // top-down: no gravity, all directions equal
    engine.positionIterations = 8;
    engine.constraintIterations = 4;

    var controls = new CS.Controls(canvas);
    var renderer = new CS.Renderer(canvas);
    var walls = [];

    function layout() {
      var space = available(header);
      renderer.resize(space.width, space.height);

      // The arena changed shape, so the walls have to be rebuilt around it.
      if (walls.length) Composite.remove(engine.world, walls);
      walls = buildWalls();
      Composite.add(engine.world, walls);
      return walls;
    }

    layout();

    var snake = new CS.Snake(CS.config.world.width / 2, CS.config.world.height / 2);
    Composite.add(engine.world, snake.composite);

    /* Keep the snake inside a shrunken arena. Every segment moves by the
       same delta, so the body keeps its shape instead of being squashed. */
    function containSnake() {
      var w = CS.config.world.width, h = CS.config.world.height;
      var head = snake.head;
      var r = head.circleRadius;
      var tx = Math.min(w - r, Math.max(r, head.position.x)) - head.position.x;
      var ty = Math.min(h - r, Math.max(r, head.position.y)) - head.position.y;
      if (tx === 0 && ty === 0) return;
      snake.segments.forEach(function (body) {
        Body.setPosition(body, { x: body.position.x + tx, y: body.position.y + ty });
      });
    }

    var resizeTimer = null;
    function onResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        layout();
        containSnake();
      }, 80);
    }
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);

    // HUD wiring.
    if (debugBtn) {
      debugBtn.addEventListener('click', function () {
        debugBtn.setAttribute('aria-pressed', String(controls.toggleDebug()));
      });
    }
    controls.onGamepadChange = function (connected, name) {
      if (!padLabel) return;
      padLabel.hidden = !connected;
      padLabel.textContent = connected
        ? 'Gamepad: ' + (name || 'connected').split('(')[0].trim()
        : '';
    };

    var last = performance.now();
    var accumulator = 0;

    function frame(now) {
      accumulator += now - last;
      last = now;

      var steps = 0;
      while (accumulator >= STEP_MS && steps < MAX_STEPS_PER_FRAME) {
        snake.applyInput(controls.direction());
        Engine.update(engine, STEP_MS);
        snake.postStep();
        accumulator -= STEP_MS;
        steps++;
      }
      if (steps === MAX_STEPS_PER_FRAME) accumulator = 0;

      if (debugBtn) debugBtn.setAttribute('aria-pressed', String(controls.debug));
      renderer.draw(snake, walls, controls);
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);

    // Handy for tinkering from the devtools console.
    CS.game = { engine: engine, snake: snake, controls: controls, renderer: renderer };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})(window.CS = window.CS || {});
