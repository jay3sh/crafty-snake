/* Central tuning. Everything you'd want to tweak lives here. */
(function (CS) {
  'use strict';

  CS.config = {
    world: {
      // Recomputed at runtime to fill the viewport (see src/layout.js);
      // one world unit is one CSS pixel. These are just the defaults used
      // before the first measurement.
      width: 960,
      height: 600,
      minSize: 280,
      maxWidth: 1000,
      maxHeight: 900,
      wallThickness: 80   // thick walls stop fast bodies tunnelling through
    },

    snake: {
      segments: 5,
      headRadius: 20,
      radiusTaper: 0.87,      // each segment is this fraction of the one before it
      linkLengthFactor: 0.78, // < 1 so neighbours overlap and read as one body
      linkStiffness: 0.9,     // neighbours hold their spacing firmly
      skipStiffness: 0.015,   // very soft every-other link: stops hard kinks only
      frictionAir: 0.045,     // natural deceleration when keys are released
      frictionAirTaper: 1.5,  // > 1 makes each segment draggier, so the tail trails
      friction: 0.02,
      restitution: 0.25,
      density: 0.0012
    },

    control: {
      accel: 0.0075,  // force per unit mass applied to the head each step
      maxSpeed: 8.5
    },

    gamepad: {
      deadzone: 0.22,   // radial; below this the stick reads as centred
      debugButton: 9    // Start, toggles the physics overlay
    },

    touch: {
      radius: 48,       // px from the stick's origin that means full tilt
      deadzone: 0.14,   // fraction of radius ignored, stops jitter at rest
      baseAlpha: 0.13,
      knobAlpha: 0.38
    },

    render: {
      background: '#0d1b20',
      grid: 'rgba(255, 255, 255, 0.035)',
      gridSize: 40,
      wall: '#1d333b',
      wallEdge: '#2e5361',
      bodyLight: '#7ddf86',
      bodyDark: '#2f7f4f',
      headLight: '#b7f5a4',
      headDark: '#3f9e5c',
      outline: 'rgba(5, 20, 14, 0.55)',
      eye: '#0d1b20',
      stick: '#9fe8c4',
      debug: '#ff5ea8'
    }
  };
})(window.CS = window.CS || {});
