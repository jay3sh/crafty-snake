/* Picks an arena shape that matches the viewport.

   One world unit is one CSS pixel. That keeps the snake the same physical
   size on every display -- a phone simply gets a smaller arena rather than
   the same arena shrunk down, which would leave the character too small to
   see or steer with a thumb. */
(function (CS) {
  'use strict';

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  CS.layout = {
    /* availW/availH are CSS pixels the canvas may occupy. */
    measure: function (availW, availH) {
      var cfg = CS.config.world;
      var width = Math.round(clamp(availW, cfg.minSize, cfg.maxWidth));
      var height = Math.round(clamp(availH, cfg.minSize, cfg.maxHeight));

      return {
        width: width,
        height: height,
        cssWidth: width,
        cssHeight: height
      };
    }
  };
})(window.CS = window.CS || {});
