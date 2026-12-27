/* Keyboard state. Handlers only record which keys are down; the game loop
   reads that state each step, so movement is frame-rate independent and
   diagonals work. */
(function (CS) {
  'use strict';

  var DIRECTIONS = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right'
  };

  function Input() {
    this.down = Object.create(null);
    this.debug = false;
    this._listeners = [];
  }

  Input.prototype.attach = function (target) {
    var self = this;

    function onKeyDown(e) {
      var dir = DIRECTIONS[e.code];
      if (dir) {
        self.down[dir] = true;
        e.preventDefault(); // stop arrow keys scrolling the page
      }
      if (e.code === 'Backquote') {
        self.debug = !self.debug;
        e.preventDefault();
      }
    }

    function onKeyUp(e) {
      var dir = DIRECTIONS[e.code];
      if (dir) {
        self.down[dir] = false;
        e.preventDefault();
      }
    }

    // Keys held when the window loses focus would otherwise stick down.
    function onBlur() { self.down = Object.create(null); }

    target.addEventListener('keydown', onKeyDown);
    target.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    this._listeners.push(
      [target, 'keydown', onKeyDown],
      [target, 'keyup', onKeyUp],
      [window, 'blur', onBlur]
    );
    return this;
  };

  /* Unit vector of the currently requested direction, or null when idle.
     Normalising keeps diagonal travel the same speed as axis-aligned. */
  Input.prototype.direction = function () {
    var x = (this.down.right ? 1 : 0) - (this.down.left ? 1 : 0);
    var y = (this.down.down ? 1 : 0) - (this.down.up ? 1 : 0);
    if (x === 0 && y === 0) return null;
    var len = Math.sqrt(x * x + y * y);
    return { x: x / len, y: y / len };
  };

  CS.Input = Input;
})(window.CS = window.CS || {});
