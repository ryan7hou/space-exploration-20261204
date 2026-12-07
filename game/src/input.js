// Voidlight Prospector — keyboard and mouse input.
// One job: turn raw key and mouse events into the plain booleans the
// simulation reads, plus a click-to-scan helper for mouse pilots.
(function (global) {
  'use strict';

  function makeInput() {
    var keys = {};
    var input = {
      thrust: false, left: false, right: false, brake: false,
      scan: false, mine: false, pause: false, mute: false,
      mouseX: 0, mouseY: 0, mouseDown: false,
      // Edge-triggered actions, consumed by the game loop once.
      pressedPause: false, pressedMute: false, pressedStart: false
    };

    function keyName(e) {
      return (e.key || '').toLowerCase();
    }

    function update() {
      input.thrust = !!(keys['w'] || keys['arrowup']);
      input.left = !!(keys['a'] || keys['arrowleft']);
      input.right = !!(keys['d'] || keys['arrowright']);
      input.brake = !!keys['s'] || !!keys['arrowdown'];
      input.scan = !!keys['e'];
      input.mine = !!keys[' '];
    }

    function onKeyDown(e) {
      var k = keyName(e);
      if (k === ' ' || k.indexOf('arrow') === 0) e.preventDefault();
      if (!keys[k]) {
        if (k === 'p') input.pressedPause = true;
        if (k === 'm') input.pressedMute = true;
        if (k === 'enter') input.pressedStart = true;
      }
      keys[k] = true;
      update();
    }

    function onKeyUp(e) {
      keys[keyName(e)] = false;
      update();
    }

    function onMouseMove(e) {
      input.mouseX = e.clientX;
      input.mouseY = e.clientY;
    }

    function onMouseDown(e) {
      input.mouseDown = true;
      input.mouseX = e.clientX;
      input.mouseY = e.clientY;
    }

    function onMouseUp() { input.mouseDown = false; }

    function attach() {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mousedown', onMouseDown);
      window.addEventListener('mouseup', onMouseUp);
    }

    function consumeEdges() {
      var edges = {
        pause: input.pressedPause,
        mute: input.pressedMute,
        start: input.pressedStart
      };
      input.pressedPause = false;
      input.pressedMute = false;
      input.pressedStart = false;
      return edges;
    }

    attach();
    return { state: input, consumeEdges: consumeEdges };
  }

  global.VP_INPUT = { makeInput: makeInput };
})(window);
