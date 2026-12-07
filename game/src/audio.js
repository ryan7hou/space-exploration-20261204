// Voidlight Prospector — synthesized sound, no audio files.
// One job: every beep and whoosh the game makes, built from oscillators
// so the entry ships zero media and stays fully offline.
(function (global) {
  'use strict';

  function makeAudio() {
    var ctx = null;
    var muted = false;
    var master = null;

    function ensure() {
      if (!ctx) {
        try {
          var AC = window.AudioContext || window.webkitAudioContext;
          ctx = new AC();
          master = ctx.createGain();
          master.gain.value = 0.16;
          master.connect(ctx.destination);
        } catch (e) { ctx = null; }
      }
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return ctx;
    }

    function tone(freq, dur, type, slideTo) {
      if (muted || !ensure()) return;
      var t0 = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0.9, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    function noiseBurst(dur) {
      if (muted || !ensure()) return;
      var t0 = ctx.currentTime;
      var len = Math.floor(ctx.sampleRate * dur);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      var i;
      for (i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(0.5, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(gain);
      gain.connect(master);
      src.start(t0);
    }

    return {
      unlock: ensure,
      toggleMute: function () { muted = !muted; return muted; },
      isMuted: function () { return muted; },
      thrust: function () { tone(70, 0.12, 'sawtooth', 110); },
      scanTick: function () { tone(880, 0.06, 'sine'); },
      scanDone: function () { tone(660, 0.1, 'sine'); tone(990, 0.16, 'sine'); },
      mineClink: function () { tone(1400, 0.05, 'triangle', 900); },
      pickup: function () { tone(520, 0.09, 'sine', 780); },
      alarm: function () { tone(220, 0.25, 'square', 180); },
      thud: function () { noiseBurst(0.18); tone(90, 0.2, 'sine', 55); },
      win: function () {
        var notes = [523, 659, 784, 1047];
        var i;
        for (i = 0; i < notes.length; i++) {
          (function (f, delay) {
            setTimeout(function () { tone(f, 0.22, 'sine'); }, delay);
          })(notes[i], i * 130);
        }
      }
    };
  }

  global.VP_AUDIO = { makeAudio: makeAudio };
})(window);
