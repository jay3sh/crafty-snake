/* Canvas renderer. Matter's built-in Render is a debug tool, so the game
   draws its own scene and keeps the wireframe view as an overlay. */
(function (CS) {
  'use strict';

  function Renderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
  }

  /* Reshapes the world to the space available and sizes the canvas to
     match. Returns the new world dimensions so the caller can rebuild the
     walls around them. */
  Renderer.prototype.resize = function (availW, availH) {
    var fit = CS.layout.measure(availW, availH);

    CS.config.world.width = fit.width;
    CS.config.world.height = fit.height;

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(fit.width * this.dpr);
    this.canvas.height = Math.round(fit.height * this.dpr);
    this.canvas.style.width = fit.cssWidth + 'px';
    this.canvas.style.height = fit.cssHeight + 'px';
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    return fit;
  };

  Renderer.prototype.draw = function (snake, walls, controls) {
    var ctx = this.ctx,
        c = CS.config.render,
        w = CS.config.world.width,
        h = CS.config.world.height;

    ctx.fillStyle = c.background;
    ctx.fillRect(0, 0, w, h);
    this._grid(w, h);
    this._walls(walls);
    this._snake(snake);
    if (controls.touch.active) this._stick(controls.touch);
    if (controls.debug) this._debug(snake, walls);
  };

  Renderer.prototype._grid = function (w, h) {
    var ctx = this.ctx, c = CS.config.render, step = c.gridSize, i;
    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (i = step; i < w; i += step) { ctx.moveTo(i + 0.5, 0); ctx.lineTo(i + 0.5, h); }
    for (i = step; i < h; i += step) { ctx.moveTo(0, i + 0.5); ctx.lineTo(w, i + 0.5); }
    ctx.stroke();
  };

  Renderer.prototype._walls = function (walls) {
    var ctx = this.ctx, c = CS.config.render;
    ctx.fillStyle = c.wall;
    walls.forEach(function (wall) {
      var v = wall.vertices, i;
      ctx.beginPath();
      ctx.moveTo(v[0].x, v[0].y);
      for (i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
      ctx.closePath();
      ctx.fill();
    });
    // Inner edge of the arena.
    ctx.strokeStyle = c.wallEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, CS.config.world.width - 2, CS.config.world.height - 2);
  };

  Renderer.prototype._snake = function (snake) {
    var ctx = this.ctx, c = CS.config.render;
    var segments = snake.segments;

    // Tail first so the head ends up drawn on top.
    for (var i = segments.length - 1; i >= 0; i--) {
      var body = segments[i];
      var r = body.circleRadius;
      var p = body.position;
      var isHead = i === 0;

      var grad = ctx.createRadialGradient(
        p.x - r * 0.35, p.y - r * 0.4, r * 0.1,
        p.x, p.y, r
      );
      grad.addColorStop(0, isHead ? c.headLight : c.bodyLight);
      grad.addColorStop(1, isHead ? c.headDark : c.bodyDark);

      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.outline;
      ctx.stroke();
    }

    this._eyes(snake);
  };

  Renderer.prototype._eyes = function (snake) {
    var ctx = this.ctx, c = CS.config.render;
    var head = snake.head;
    var r = head.circleRadius;
    var f = snake.facing;
    var side = { x: -f.y, y: f.x };       // perpendicular to facing
    var offset = r * 0.42;
    var forward = r * 0.42;
    var eyeR = Math.max(2.4, r * 0.17);

    [1, -1].forEach(function (sign) {
      var ex = head.position.x + f.x * forward + side.x * offset * sign;
      var ey = head.position.y + f.y * forward + side.y * offset * sign;
      ctx.beginPath();
      ctx.arc(ex, ey, eyeR, 0, Math.PI * 2);
      ctx.fillStyle = '#f4fff2';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + f.x * eyeR * 0.35, ey + f.y * eyeR * 0.35, eyeR * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = c.eye;
      ctx.fill();
    });
  };

  /* The floating thumbstick: a ring where the finger landed, and a knob
     showing how far it has been pushed. */
  Renderer.prototype._stick = function (touch) {
    var ctx = this.ctx, c = CS.config.render, t = CS.config.touch;
    var r = touch.radius;

    var dx = touch.knob.x - touch.origin.x;
    var dy = touch.knob.y - touch.origin.y;
    var dist = Math.sqrt(dx * dx + dy * dy) || 1;
    var clamped = Math.min(dist, r);
    var kx = touch.origin.x + (dx / dist) * clamped;
    var ky = touch.origin.y + (dy / dist) * clamped;

    ctx.save();
    ctx.globalAlpha = t.baseAlpha;
    ctx.fillStyle = c.stick;
    ctx.beginPath();
    ctx.arc(touch.origin.x, touch.origin.y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = t.baseAlpha * 2;
    ctx.strokeStyle = c.stick;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(touch.origin.x, touch.origin.y, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = t.knobAlpha;
    ctx.beginPath();
    ctx.arc(kx, ky, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  Renderer.prototype._debug = function (snake, walls) {
    var ctx = this.ctx, c = CS.config.render;
    ctx.save();
    ctx.strokeStyle = c.debug;
    ctx.lineWidth = 1;

    snake.links.forEach(function (link) {
      ctx.beginPath();
      ctx.setLineDash(link.label === 'skip' ? [4, 4] : []);
      ctx.moveTo(link.bodyA.position.x, link.bodyA.position.y);
      ctx.lineTo(link.bodyB.position.x, link.bodyB.position.y);
      ctx.stroke();
    });

    ctx.setLineDash([]);
    snake.segments.forEach(function (body) {
      ctx.beginPath();
      ctx.arc(body.position.x, body.position.y, body.circleRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(body.position.x, body.position.y, 1.5, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Top-left: the bottom-left corner belongs to the build stamp.
    ctx.fillStyle = c.debug;
    ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'top';
    ctx.fillText('speed ' + snake.speed().toFixed(2) +
                 '   segments ' + snake.segments.length +
                 '   links ' + snake.links.length +
                 '   world ' + CS.config.world.width + 'x' + CS.config.world.height,
                 12, 12);
    ctx.restore();
  };

  CS.Renderer = Renderer;
})(window.CS = window.CS || {});
