/* Gamepad support via the Gamepad API.

   There are no events for stick movement, so the pad must be polled fresh
   every frame -- navigator.getGamepads() returns a snapshot, not live
   objects. Browsers also hide pads until the user presses something, so
   connection is detected lazily rather than assumed at load. */
(function (CS) {
  'use strict';

  var DPAD = { up: 12, down: 13, left: 14, right: 15 };

  function Gamepads() {
    this.connected = false;
    this.name = null;
    this.onToggleDebug = null;
    this.onConnect = null;
    this._debugWasDown = false;
  }

  Gamepads.prototype.attach = function () {
    var self = this;
    window.addEventListener('gamepadconnected', function (e) {
      self.connected = true;
      self.name = e.gamepad.id;
      if (self.onConnect) self.onConnect(true, e.gamepad.id);
    });
    window.addEventListener('gamepaddisconnected', function () {
      if (!self._anyPad()) {
        self.connected = false;
        self.name = null;
        if (self.onConnect) self.onConnect(false, null);
      }
    });
    return this;
  };

  Gamepads.prototype._anyPad = function () {
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (var i = 0; i < pads.length; i++) if (pads[i]) return pads[i];
    return null;
  };

  function pressed(pad, index) {
    var b = pad.buttons[index];
    if (!b) return false;
    return typeof b === 'object' ? b.pressed || b.value > 0.5 : b > 0.5;
  }

  /* Returns a vector whose magnitude is 0..1, so an analog stick gives
     proportional thrust. Null when nothing is being pushed. */
  Gamepads.prototype.direction = function () {
    var pad = this._anyPad();
    if (!pad) return null;

    if (!this.connected) {           // pad woke up without firing an event
      this.connected = true;
      this.name = pad.id;
      if (this.onConnect) this.onConnect(true, pad.id);
    }

    // Start button toggles the debug overlay, on the press edge only.
    var dbg = pressed(pad, CS.config.gamepad.debugButton);
    if (dbg && !this._debugWasDown && this.onToggleDebug) this.onToggleDebug();
    this._debugWasDown = dbg;

    var x = pad.axes[0] || 0;
    var y = pad.axes[1] || 0;
    var dz = CS.config.gamepad.deadzone;
    var mag = Math.sqrt(x * x + y * y);

    if (mag > dz) {
      // Rescale past the deadzone so there's no jump as the stick leaves it.
      var scaled = Math.min(1, (mag - dz) / (1 - dz));
      return { x: (x / mag) * scaled, y: (y / mag) * scaled };
    }

    // Fall back to the d-pad, which is digital and so always full tilt.
    var dx = (pressed(pad, DPAD.right) ? 1 : 0) - (pressed(pad, DPAD.left) ? 1 : 0);
    var dy = (pressed(pad, DPAD.down) ? 1 : 0) - (pressed(pad, DPAD.up) ? 1 : 0);
    if (dx === 0 && dy === 0) return null;
    var len = Math.sqrt(dx * dx + dy * dy);
    return { x: dx / len, y: dy / len };
  };

  CS.Gamepads = Gamepads;
})(window.CS = window.CS || {});
