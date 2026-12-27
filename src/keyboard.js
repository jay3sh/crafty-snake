/* Keyboard. Handlers only record which keys are down; the game loop reads
   that state each step, so movement is frame-rate independent and
   diagonals work. */
(function (CS) {
  'use strict';

  var DIRECTIONS = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right'
  };

  function Keyboard() {
    this.down = Object.create(null);
    this.onToggleDebug = null;
  }

  Keyboard.prototype.attach = function (target) {
    var self = this;

    target.addEventListener('keydown', function (e) {
      var dir = DIRECTIONS[e.code];
      if (dir) {
        self.down[dir] = true;
        e.preventDefault(); // stop arrow keys scrolling the page
      } else if (e.code === 'Backquote') {
        if (self.onToggleDebug) self.onToggleDebug();
        e.preventDefault();
      }
    });

    target.addEventListener('keyup', function (e) {
      var dir = DIRECTIONS[e.code];
      if (dir) {
        self.down[dir] = false;
        e.preventDefault();
      }
    });

    // Keys held when the window loses focus would otherwise stick down.
    window.addEventListener('blur', function () {
      self.down = Object.create(null);
    });

    return this;
  };

  /* Unit vector of the requested direction, or null when idle. Normalising
     keeps diagonal travel the same speed as axis-aligned. */
  Keyboard.prototype.direction = function () {
    var x = (this.down.right ? 1 : 0) - (this.down.left ? 1 : 0);
    var y = (this.down.down ? 1 : 0) - (this.down.up ? 1 : 0);
    if (x === 0 && y === 0) return null;
    var len = Math.sqrt(x * x + y * y);
    return { x: x / len, y: y / len };
  };

  CS.Keyboard = Keyboard;
})(window.CS = window.CS || {});
