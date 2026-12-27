/* Bootstrap and fixed-timestep game loop. */
(function (CS) {
  'use strict';

  var Engine = Matter.Engine,
      Composite = Matter.Composite,
      Bodies = Matter.Bodies;

  var STEP_MS = 1000 / 60;
  var MAX_STEPS_PER_FRAME = 5; // after a background tab, don't try to catch up forever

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

  function start() {
    var canvas = document.getElementById('game');

    var engine = Engine.create();
    engine.gravity.x = 0;
    engine.gravity.y = 0;        // top-down: no gravity, all directions equal
    engine.positionIterations = 8;
    engine.constraintIterations = 4;

    var walls = buildWalls();
    Composite.add(engine.world, walls);

    var snake = new CS.Snake(CS.config.world.width / 2, CS.config.world.height / 2);
    Composite.add(engine.world, snake.composite);

    var input = new CS.Input().attach(window);
    var renderer = new CS.Renderer(canvas, engine.world);

    window.addEventListener('resize', function () { renderer.resize(); });

    var last = performance.now();
    var accumulator = 0;

    function frame(now) {
      accumulator += now - last;
      last = now;

      var steps = 0;
      while (accumulator >= STEP_MS && steps < MAX_STEPS_PER_FRAME) {
        snake.applyInput(input.direction());
        Engine.update(engine, STEP_MS);
        snake.postStep();
        accumulator -= STEP_MS;
        steps++;
      }
      if (steps === MAX_STEPS_PER_FRAME) accumulator = 0;

      renderer.draw(snake, walls, input.debug);
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);

    // Handy for tinkering from the devtools console.
    CS.game = { engine: engine, snake: snake, input: input, renderer: renderer };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})(window.CS = window.CS || {});
