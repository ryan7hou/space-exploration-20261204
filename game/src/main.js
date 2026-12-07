// Voidlight Prospector — bootstrap.
// One job: wire the pieces together and start the loop. Nothing about
// the simulation lives here; it only builds the game and hands it a stage.
(function (global) {
  'use strict';

  function boot() {
    var canvas = document.getElementById('view');
    var minimap = document.getElementById('minimap');
    var input = global.VP_INPUT.makeInput();
    var audio = global.VP_AUDIO.makeAudio();
    var game = global.VP_GAME.makeGame(canvas, minimap, input, audio);

    // ?shot=start|play|discover|end stages a state for the maker's
    // screenshots. No parameter means the normal title screen.
    var params = new URLSearchParams(window.location.search);
    var shot = params.get('shot');
    game.start(shot || undefined);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
