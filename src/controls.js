/* Combines keyboard, gamepad and touch into one direction each step.

   All three stay live at once -- there's no "input mode" to switch. When
   more than one is being used, the strongest push wins, so an analog stick
   at half tilt doesn't override a fully-pressed key. */
(function (CS) {
  'use strict';

  function Controls(canvas) {
    var self = this;

    this.debug = false;
    this.keyboard = new CS.Keyboard().attach(window);
    this.gamepads = new CS.Gamepads().attach();
    this.touch = new CS.Touch().attach(canvas);
    this.onGamepadChange = null;

    function toggle() { self.debug = !self.debug; }
    this.keyboard.onToggleDebug = toggle;
    this.gamepads.onToggleDebug = toggle;

    this.gamepads.onConnect = function (connected, name) {
      if (self.onGamepadChange) self.onGamepadChange(connected, name);
    };
  }

  function magnitude(v) {
    return v ? Math.sqrt(v.x * v.x + v.y * v.y) : 0;
  }

  Controls.prototype.direction = function () {
    var candidates = [
      this.keyboard.direction(),
      this.gamepads.direction(),
      this.touch.direction()
    ];
    var best = null, bestMag = 0;
    for (var i = 0; i < candidates.length; i++) {
      var m = magnitude(candidates[i]);
      if (m > bestMag) { bestMag = m; best = candidates[i]; }
    }
    return best;
  };

  Controls.prototype.toggleDebug = function () {
    this.debug = !this.debug;
    return this.debug;
  };

  CS.Controls = Controls;
})(window.CS = window.CS || {});
