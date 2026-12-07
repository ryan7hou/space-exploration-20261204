// Voidlight Prospector — the game itself.
// One job: the state machine and the rules. It steps the ship, resolves
// scanning, mining, salvage, docking, collisions and the mission clock,
// and keeps the HUD and the ship's log telling the truth.
(function (global) {
  'use strict';

  var CFG = global.VP_CONFIG;
  var W = global.VP_WORLD;

  function makeGame(canvas, minimap, input, audio) {
    var renderer = global.VP_RENDER.makeRenderer(canvas, minimap);
    var world = W.buildWorld();
    var ship = global.VP_SHIP.newShip();
    var state = 'title';           // title | playing | paused | won | lost
    var timeLeft = CFG.missionSeconds;
    var elapsed = 0;
    var lastTs = 0;
    var logLines = [];
    var endReason = '';
    var endStats = null;
    var mineTick = 0;
    var scanTick = 0;

    var el = {
      clock: document.getElementById('clock'),
      credits: document.getElementById('credits'),
      cargo: document.getElementById('cargo'),
      surveyed: document.getElementById('surveyed'),
      objective: document.getElementById('objective'),
      fueltext: document.getElementById('fueltext'),
      hulltext: document.getElementById('hulltext'),
      fuelbar: document.getElementById('fuelbar'),
      hullbar: document.getElementById('hullbar'),
      loglines: document.getElementById('loglines'),
      overlay: document.getElementById('overlay'),
      card: document.getElementById('card')
    };

    function log(text, kind) {
      logLines.push({ text: text, kind: kind || '' });
      if (logLines.length > 6) logLines.shift();
      el.loglines.innerHTML = logLines.map(function (l) {
        return '<div class="entry ' + l.kind + '">' + l.text + '</div>';
      }).join('');
    }

    function fmtClock(s) {
      s = Math.max(0, Math.ceil(s));
      var m = Math.floor(s / 60), r = s % 60;
      return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
    }

    function surveyedCount() {
      var n = 0, i;
      for (i = 0; i < world.planets.length; i++) if (world.planets[i].surveyed) n++;
      return n;
    }

    function updateHud() {
      el.clock.textContent = fmtClock(timeLeft);
      el.credits.textContent = ship.credits;
      el.cargo.textContent = ship.cargo + ' / ' + CFG.cargoMax;
      el.surveyed.textContent = surveyedCount() + ' / ' + world.planets.length;
      el.fueltext.textContent = Math.round(ship.fuel);
      el.hulltext.textContent = Math.round(ship.hull);
      el.fuelbar.style.width = Math.max(0, ship.fuel) + '%';
      el.hullbar.style.width = Math.max(0, ship.hull) + '%';
      el.hullbar.style.background = ship.hull > 50 ? '#4fd18b' : (ship.hull > 25 ? '#ffb02e' : '#ff5a4e');
      el.objective.textContent = state === 'won' ? 'Mission complete!'
        : surveyedCount() < world.planets.length
          ? 'Survey all planets, reach the Beacon'
          : 'All surveyed — fly to the Beacon!';
    }

    function showCard(html) {
      el.card.innerHTML = html;
      el.overlay.classList.remove('hidden');
    }

    function hideCard() {
      el.overlay.classList.add('hidden');
    }

    function titleCard() {
      showCard(
        '<h1>VOIDLIGHT PROSPECTOR</h1>' +
        '<h2>CHART THE VERIDIA SYSTEM</h2>' +
        '<p>You fly the survey ship <b>Kestrel</b>. Scan all five worlds, ' +
        'harvest what they hold, and reach the Beacon before the clock runs out.</p>' +
        '<p>Fuel is life: thrust burns it, ice refines into it, Kepler Station refills it. ' +
        'Asteroids hurt. The sun burns. The far worlds pay best.</p>' +
        '<button id="startbtn">LAUNCH THE KESTREL</button>' +
        '<p class="fine">W thrust · A D steer · S brake · E scan / salvage · SPACE mine · P pause</p>'
      );
      document.getElementById('startbtn').addEventListener('click', startGame);
    }

    function endCard(won, reason, stats) {
      var head = won ? 'MISSION COMPLETE' : 'MISSION FAILED';
      var sub = won ? 'The Veridia system is charted. The Beacon sings your name.'
                    : reason;
      showCard(
        '<h1>' + head + '</h1><h2>' + sub + '</h2>' +
        '<p class="big">' + stats.credits + ' credits</p>' +
        '<p>Planets surveyed: ' + stats.surveyed + ' / 5 &nbsp;·&nbsp; ' +
        'Ore hauled: ' + stats.ore + ' &nbsp;·&nbsp; Relics: ' + stats.relics + '</p>' +
        '<p>Time remaining: ' + fmtClock(stats.timeLeft) + '</p>' +
        '<button id="againbtn">FLY AGAIN</button>' +
        '<p class="fine">Press Enter to fly again</p>'
      );
      document.getElementById('againbtn').addEventListener('click', resetGame);
    }

    function startGame() {
      audio.unlock();
      state = 'playing';
      hideCard();
      log('Kestrel away from Kepler Station. Survey the five worlds.', 'good');
      log('Tip: hold E near a planet to scan it. SPACE mines a surveyed world.');
    }

    function resetGame() {
      world = W.buildWorld();
      ship = global.VP_SHIP.newShip();
      timeLeft = CFG.missionSeconds;
      elapsed = 0;
      logLines = [];
      el.loglines.innerHTML = '';
      endReason = '';
      endStats = null;
      state = 'playing';
      hideCard();
      log('Kestrel away from Kepler Station. Survey the five worlds.', 'good');
    }

    function finish(won, reason) {
      state = won ? 'won' : 'lost';
      endReason = reason;
      endStats = {
        credits: ship.credits,
        surveyed: surveyedCount(),
        ore: ship.ore,
        relics: ship.relics,
        timeLeft: timeLeft
      };
      if (won) audio.win(); else audio.alarm();
      endCard(won, reason, endStats);
    }

    function surveyPlanet(p, dt) {
      ship.scanTarget = p;
      ship.scanProgress += dt / CFG.scanSeconds;
      scanTick += dt;
      if (scanTick > 0.25) { scanTick = 0; audio.scanTick(); }
      p.scanFlash = Math.min(1, ship.scanProgress);
      if (ship.scanProgress >= 1) {
        p.surveyed = true;
        p.scanFlash = 0;
        ship.scanTarget = null;
        ship.scanProgress = 0;
        ship.credits += p.reward;
        audio.scanDone();
        log('Surveyed ' + p.name + ': ' + p.blurb + ' +' + p.reward + ' cr.', 'good');
        if (p.resource === 'relic') {
          ship.relics += 1;
          ship.credits += CFG.relicBonus;
          log('Relic recovered on ' + p.name + '! +' + CFG.relicBonus + ' cr.', 'good');
        }
        if (surveyedCount() === world.planets.length) {
          log('All five worlds surveyed. The Beacon awaits — fly to it!', 'good');
        }
      }
    }

    function minePlanet(p, dt) {
      ship.mineTarget = p;
      if (p.stock <= 0) { ship.mineTarget = null; return; }
      if (ship.cargo >= CFG.cargoMax) { ship.mineTarget = null; return; }
      mineTick += dt;
      var rate = CFG.mineOrePerSecond * dt;
      var take = Math.min(rate, p.stock, CFG.cargoMax - ship.cargo);
      p.stock -= take;
      ship.cargo += take;
      if (p.resource === 'ore') ship.ore += take;
      if (p.resource === 'ice') {
        ship.ice += take;
        ship.fuel = Math.min(CFG.shipMaxFuel, ship.fuel + CFG.mineFuelPerSecond * dt);
      }
      if (mineTick > 0.3) { mineTick = 0; audio.mineClink(); }
      if (p.stock <= 0) log(p.name + ' is tapped out. Move on.', 'warn');
    }

    function salvage(d, dt) {
      ship.scanTarget = d;
      ship.scanProgress += dt / CFG.scanSeconds;
      if (ship.scanProgress >= 1) {
        d.taken = true;
        ship.scanTarget = null;
        ship.scanProgress = 0;
        ship.fuel = Math.min(CFG.shipMaxFuel, ship.fuel + d.fuel);
        ship.credits += d.scrap;
        audio.pickup();
        log('Salvaged ' + d.name + ': +' + d.fuel + ' fuel, +' + d.scrap + ' cr.', 'good');
      }
    }

    function step(dt, edges) {
      if (state !== 'playing') return;
      elapsed += dt;
      timeLeft -= dt;

      if (edges.pause) {
        state = 'paused';
        showCard('<h1>PAUSED</h1><h2>THE KESTREL HOLDS POSITION</h2>' +
          '<button id="resumebtn">RESUME</button>' +
          '<p class="fine">Press P to resume</p>');
        document.getElementById('resumebtn').addEventListener('click', function () {
          state = 'playing'; hideCard();
        });
        return;
      }
      if (edges.mute) {
        var m = audio.toggleMute();
        log(m ? 'Sound muted.' : 'Sound on.');
      }

      global.VP_SHIP.stepShip(ship, input.state, dt);

      // Docking refuels.
      ship.docked = global.VP_SHIP.dockedAtStation(ship, world);
      if (ship.docked && ship.fuel < CFG.shipMaxFuel) {
        ship.fuel = Math.min(CFG.shipMaxFuel, ship.fuel + CFG.fuelRefillPerSecond * dt);
      }

      // Sun flare ring burns the hull.
      var sunD = W.dist(ship.x, ship.y, world.sun.x, world.sun.y);
      if (sunD < world.sun.r + 90) {
        ship.hull -= CFG.flareDamagePerSecond * dt;
        if (Math.random() < dt * 2) log('Warning: solar flare cooking the hull!', 'warn');
      }

      // Asteroid impacts.
      var i, a, d;
      for (i = 0; i < world.asteroids.length; i++) {
        a = world.asteroids[i];
        d = W.dist(ship.x, ship.y, a.x, a.y);
        if (d < a.r + CFG.shipRadius) {
          ship.hull -= CFG.asteroidHitDamage;
          audio.thud();
          // Bounce off, shove the rock aside a little.
          var nx = (ship.x - a.x) / (d || 1), ny = (ship.y - a.y) / (d || 1);
          ship.vx = nx * 140; ship.vy = ny * 140;
          ship.x = a.x + nx * (a.r + CFG.shipRadius + 2);
          ship.y = a.y + ny * (a.r + CFG.shipRadius + 2);
          a.x -= nx * 6; a.y -= ny * 6;
          log('Hull strike! Asteroid impact, -' + CFG.asteroidHitDamage + ' hull.', 'warn');
          if (ship.hull > 0) audio.alarm();
          break;
        }
      }

      // Scanning / mining / salvage.
      var near = W.nearestPlanet(world, ship.x, ship.y);
      var nearD = W.nearestDerelict(world, ship.x, ship.y);
      var acted = false;
      if (input.state.scan) {
        if (near.gap < CFG.scanRange && !near.planet.surveyed) {
          surveyPlanet(near.planet, dt);
          acted = true;
        } else if (nearD.derelict && nearD.gap < CFG.scanRange + 40) {
          salvage(nearD.derelict, dt);
          acted = true;
        }
      }
      if (!acted) {
        ship.scanTarget = null;
        ship.scanProgress = 0;
        if (near.planet) near.planet.scanFlash = Math.max(0, (near.planet.scanFlash || 0) - dt * 2);
      }
      if (input.state.mine && near.gap < CFG.mineRange && near.planet.surveyed) {
        minePlanet(near.planet, dt);
      } else {
        ship.mineTarget = null;
      }

      // Beacon: the finish line, once the chart is complete.
      var beaconD = W.dist(ship.x, ship.y, world.beacon.x, world.beacon.y);
      if (beaconD < world.beacon.r + 70 && surveyedCount() === world.planets.length && !world.beacon.reached) {
        world.beacon.reached = true;
        ship.credits += CFG.beaconBonus + Math.round(ship.ore * CFG.orePrice);
        finish(true, '');
        return;
      }

      // Out of fuel and adrift: a slow, honest death.
      if (ship.fuel <= 0 && Math.abs(ship.vx) < 4 && Math.abs(ship.vy) < 4) {
        finish(false, 'Out of fuel, adrift between the stars.');
        return;
      }
      if (ship.hull <= 0) {
        finish(false, 'The Kestrel broke apart. The chart stays unfinished.');
        return;
      }
      if (timeLeft <= 0) {
        finish(false, 'The mission window closed with worlds still uncharted.');
        return;
      }

      if (ship.thrusting && Math.random() < dt * 6) audio.thrust();
      updateHud();
    }

    function frame(ts) {
      // Clamp the step and never let it go negative: a tab that was hidden
      // (or a clock that jumps backwards) must not rewind the mission.
      var raw = (ts - lastTs) / 1000;
      var dt = (isFinite(raw) && raw > 0) ? Math.min(0.05, raw) : 0.016;
      lastTs = ts;
      // Edges are consumed exactly once per frame here and handed to step;
      // the title screen starts from its button or the Enter key.
      var edges = input.consumeEdges();
      if (state === 'title' && edges.start) startGame();
      if (state === 'paused' && edges.pause) {
        state = 'playing'; hideCard();
      }
      if ((state === 'won' || state === 'lost') && edges.start) resetGame();
      step(dt, edges);
      renderer.render(world, ship, ts / 1000);
      if (state === 'playing' || state === 'paused') updateHud();
      requestAnimationFrame(frame);
    }

    // Staged states for the maker's screenshots: the same code path,
    // just a preset position and progress. ?shot=start|play|discover|end
    function applyShotPreset(preset) {
      if (!preset) return;
      if (preset === 'play' || preset === 'discover' || preset === 'end') {
        state = 'playing';
        hideCard();
      }
      if (preset === 'play') {
        ship.x = 1500; ship.y = 1250; ship.vx = 40; ship.vy = -20;
        ship.angle = -0.6; ship.fuel = 78; ship.credits = 130;
        ship.cargo = 34; ship.ore = 34;
        world.planets[0].surveyed = true; world.planets[0].stock = 40;
        log('Surveyed Vireo: Iron-rich highlands, easy pickings close to home. +60 cr.', 'good');
        log('Mined 34 ore on Vireo. Cargo 34 / 120.', '');
        log('Tethys-9 ahead: frozen seas, ice refines into fuel.', '');
      }
      if (preset === 'discover') {
        ship.x = 3520; ship.y = 2280; ship.vx = 0; ship.vy = 0;
        ship.angle = 0.5; ship.fuel = 54; ship.credits = 130;
        ship.cargo = 41; ship.ore = 41; ship.ice = 0; ship.relics = 0;
        world.planets[0].surveyed = true;
        world.planets[1].surveyed = true;
        // Karst itself is still unsurveyed: the scan beam is mid-sweep.
        ship.scanTarget = world.planets[2];
        ship.scanProgress = 0.8;
        world.planets[2].scanFlash = 0.8;
        log('Surveyed Vireo: +60 cr.', 'good');
        log('Surveyed Tethys-9: frozen seas. +70 cr.', 'good');
        log('Scanning Karst ruins… something old is here.', '');
      }
      if (preset === 'end') {
        state = 'won';
        timeLeft = 214;
        ship.credits = 742;
        ship.cargo = 96; ship.ore = 96; ship.relics = 3;
        world.planets.forEach(function (p) { p.surveyed = true; });
        endStats = { credits: 742, surveyed: 5, ore: 96, relics: 3, timeLeft: 214 };
        endCard(true, '', endStats);
        log('Surveyed Farlight: the edge of the chart. +120 cr.', 'good');
        log('Beacon reached! Ore sold: +192 cr. Mission complete.', 'good');
      }
      updateHud();
    }

    function start(preset) {
      log('Kestrel ready at Kepler Station.', '');
      if (preset === 'start') {
        state = 'title';
        titleCard();
      } else if (preset) {
        applyShotPreset(preset);
      } else {
        titleCard();
      }
      updateHud();
      requestAnimationFrame(frame);
    }

    return { start: start, getState: function () { return state; } };
  }

  global.VP_GAME = { makeGame: makeGame };
})(window);
