/* Touchscreen support: a floating virtual thumbstick.

   The stick has no fixed home. Wherever the first finger lands becomes its
   origin, which matters on a phone because you can't see where your thumb
   is going to land. Drag past full tilt and the origin follows, so the
   stick never runs out of travel mid-turn.

   Pointer Events cover touch, pen and mouse in one path. Positions are kept
   in world units, but the stick's size is defined in CSS pixels and
   converted, so it stays thumb-sized whatever the canvas is scaled to. */
(function (CS) {
  'use strict';

  function Touch() {
    this.active = false;
    this.origin = { x: 0, y: 0 };
    this.knob = { x: 0, y: 0 };
    this.radius = CS.config.touch.radius; // world units, recomputed on use
    this._pointerId = null;
    this._canvas = null;
  }

  /* Canvas is CSS-scaled, so map client coords through its rendered size. */
  Touch.prototype._toWorld = function (e) {
    var rect = this._canvas.getBoundingClientRect();
    var sx = CS.config.world.width / Math.max(1, rect.width);
    var sy = CS.config.world.height / Math.max(1, rect.height);
    this.radius = CS.config.touch.radius * sx; // keep it thumb-sized on screen
    return {
      x: (e.clientX - rect.left) * sx,
      y: (e.clientY - rect.top) * sy
    };
  };

  Touch.prototype.attach = function (canvas) {
    var self = this;
    this._canvas = canvas;

    canvas.addEventListener('pointerdown', function (e) {
      if (self._pointerId !== null) return;  // ignore extra fingers
      self._pointerId = e.pointerId;
      self.active = true;
      self.origin = self._toWorld(e);
      self.knob = { x: self.origin.x, y: self.origin.y };
      // Capture keeps tracking a thumb that slides off the canvas. It
      // throws if the id isn't an active pointer, which must not take the
      // whole gesture down with it.
      try {
        if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      } catch (err) { /* tracking still works without capture */ }
      e.preventDefault();
    });

    canvas.addEventListener('pointermove', function (e) {
      if (e.pointerId !== self._pointerId) return;
      var p = self._toWorld(e);
      var dx = p.x - self.origin.x;
      var dy = p.y - self.origin.y;
      var dist = Math.sqrt(dx * dx + dy * dy);

      // Past full tilt, drag the origin along behind the finger.
      if (dist > self.radius) {
        var pull = (dist - self.radius) / dist;
        self.origin.x += dx * pull;
        self.origin.y += dy * pull;
      }
      self.knob = p;
      e.preventDefault();
    });

    function release(e) {
      if (e.pointerId !== self._pointerId) return;
      self._pointerId = null;
      self.active = false;
      e.preventDefault();
    }
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('lostpointercapture', release);

    return this;
  };

  /* Magnitude 0..1 so a small nudge gives gentle thrust, like an analog stick. */
  Touch.prototype.direction = function () {
    if (!this.active) return null;
    var dx = this.knob.x - this.origin.x;
    var dy = this.knob.y - this.origin.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var dead = this.radius * CS.config.touch.deadzone;
    if (dist <= dead) return null;

    var scaled = Math.min(1, (dist - dead) / (this.radius - dead));
    return { x: (dx / dist) * scaled, y: (dy / dist) * scaled };
  };

  CS.Touch = Touch;
})(window.CS = window.CS || {});
