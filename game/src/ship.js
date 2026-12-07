// Voidlight Prospector — the survey ship Kestrel.
// One job: the ship's state and its motion. Thrust, drift, braking and
// docking live here; the game loop only tells it what the pilot asked for.
(function (global) {
  'use strict';

  var CFG = global.VP_CONFIG;

  function newShip() {
    return {
      x: global.VP_STATION.x + 90,
      y: global.VP_STATION.y,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,   // nose up, away from the station
      fuel: CFG.shipMaxFuel,
      hull: CFG.shipMaxHull,
      cargo: 0,               // units of ore aboard
      ore: 0,
      ice: 0,
      relics: 0,
      credits: 0,
      thrusting: false,
      docked: false,
      scanTarget: null,       // planet currently being scanned
      scanProgress: 0,
      mineTarget: null,
      trail: []               // engine exhaust particles
    };
  }

  // dt in seconds. input: { thrust, left, right, brake } booleans.
  function stepShip(ship, input, dt) {
    ship.thrusting = false;
    if (input.left) ship.angle -= CFG.shipTurn * dt;
    if (input.right) ship.angle += CFG.shipTurn * dt;

    if (input.thrust && ship.fuel > 0) {
      ship.vx += Math.cos(ship.angle) * CFG.shipThrust * dt;
      ship.vy += Math.sin(ship.angle) * CFG.shipThrust * dt;
      ship.fuel = Math.max(0, ship.fuel - CFG.fuelBurnPerSecond * dt);
      ship.thrusting = true;
    }
    if (input.brake) {
      ship.vx *= Math.pow(0.12, dt);
      ship.vy *= Math.pow(0.12, dt);
    }
    // Gentle drag keeps drift honest without killing momentum.
    var drag = Math.pow(1 - CFG.shipDrag * 0.25, dt * 60);
    ship.vx *= drag;
    ship.vy *= drag;

    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;

    // The chart ends at the system edge; bounce softly off it.
    if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > CFG.worldWidth - 20) { ship.x = CFG.worldWidth - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > CFG.worldHeight - 20) { ship.y = CFG.worldHeight - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }

    // Exhaust trail: two particles a frame while burning.
    if (ship.thrusting) {
      var back = ship.angle + Math.PI;
      ship.trail.push({
        x: ship.x + Math.cos(back) * 16, y: ship.y + Math.sin(back) * 16,
        vx: Math.cos(back) * 60 + (Math.random() - 0.5) * 40,
        vy: Math.sin(back) * 60 + (Math.random() - 0.5) * 40,
        life: 0.5, max: 0.5
      });
    }
    var i;
    for (i = ship.trail.length - 1; i >= 0; i--) {
      var p = ship.trail[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) ship.trail.splice(i, 1);
    }
    if (ship.trail.length > 90) ship.trail.splice(0, ship.trail.length - 90);
  }

  function dockedAtStation(ship, world) {
    return global.VP_WORLD.dist(ship.x, ship.y, world.station.x, world.station.y)
      < world.station.r + 60;
  }

  global.VP_SHIP = {
    newShip: newShip,
    stepShip: stepShip,
    dockedAtStation: dockedAtStation
  };
})(window);
