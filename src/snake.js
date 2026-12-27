/* The character: a chain of circle bodies joined by distance constraints. */
(function (CS) {
  'use strict';

  var Bodies = Matter.Bodies,
      Body = Matter.Body,
      Composite = Matter.Composite,
      Constraint = Matter.Constraint,
      Vector = Matter.Vector;

  function Snake(x, y) {
    var cfg = CS.config.snake;

    this.segments = [];
    this.links = [];
    this.composite = Composite.create({ label: 'snake' });

    // Shared negative group id: segments never collide with each other.
    // Without this, overlapping neighbours fight their own constraints and
    // the whole chain buzzes itself apart.
    var group = Body.nextGroup(true);

    var radius = cfg.headRadius;
    var i;

    for (i = 0; i < cfg.segments; i++) {
      var body = Bodies.circle(x, y + i * radius * 1.5, radius, {
        label: 'segment-' + i,
        collisionFilter: { group: group },
        frictionAir: cfg.frictionAir * Math.pow(cfg.frictionAirTaper, i),
        friction: cfg.friction,
        restitution: cfg.restitution,
        density: cfg.density,
        slop: 0.02
      });
      body.circleRadius = radius;           // kept for the renderer
      this.segments.push(body);
      Composite.add(this.composite, body);
      radius *= cfg.radiusTaper;
    }

    // Neighbour links hold the body together.
    for (i = 0; i < this.segments.length - 1; i++) {
      var a = this.segments[i], b = this.segments[i + 1];
      var link = Constraint.create({
        bodyA: a,
        bodyB: b,
        length: (a.circleRadius + b.circleRadius) * cfg.linkLengthFactor,
        stiffness: cfg.linkStiffness,
        damping: 0.1,
        label: 'link'
      });
      this.links.push(link);
      Composite.add(this.composite, link);
    }

    // Soft every-other-segment links keep the snake from folding flat back
    // onto itself while still allowing it to curve and whip.
    for (i = 0; i < this.segments.length - 2; i++) {
      var p = this.segments[i], q = this.segments[i + 2];
      var skip = Constraint.create({
        bodyA: p,
        bodyB: q,
        length: (p.circleRadius + q.circleRadius) * cfg.linkLengthFactor * 2,
        stiffness: cfg.skipStiffness,
        damping: 0.08,
        label: 'skip'
      });
      this.links.push(skip);
      Composite.add(this.composite, skip);
    }

    this.head = this.segments[0];
    this.facing = { x: 0, y: -1 }; // used to aim the eyes while standing still
  }

  /* Force goes on the head only, before the physics step -- the other four
     segments are dragged along by the joints, which is what produces the
     slithering follow-through for free.

     `direction` may have a magnitude below 1 (analog stick, part-tilted
     thumbstick), which scales the thrust proportionally. */
  Snake.prototype.applyInput = function (direction) {
    if (!direction) return;

    var mag = Vector.magnitude(direction);
    if (mag < 1e-4) return;
    if (mag > 1) {                       // never thrust harder than full tilt
      direction = Vector.mult(direction, 1 / mag);
      mag = 1;
    }

    var accel = CS.config.control.accel;
    var head = this.head;
    Body.applyForce(head, head.position, {
      x: direction.x * accel * head.mass,
      y: direction.y * accel * head.mass
    });
    this.facing = Vector.mult(direction, 1 / mag); // eyes want a unit vector
  };

  /* Runs after the physics step, so the speed cap applies to the velocity
     Matter actually integrated rather than the pre-step value. */
  Snake.prototype.postStep = function () {
    var max = CS.config.control.maxSpeed;
    var head = this.head;
    var speed = Vector.magnitude(head.velocity);

    if (speed > max) {
      Body.setVelocity(head, Vector.mult(head.velocity, max / speed));
      speed = max;
    }
    // Above a small threshold, let actual motion aim the eyes.
    if (speed > 0.35) this.facing = Vector.normalise(head.velocity);
  };

  Snake.prototype.speed = function () {
    return Vector.magnitude(this.head.velocity);
  };

  CS.Snake = Snake;
})(window.CS = window.CS || {});
