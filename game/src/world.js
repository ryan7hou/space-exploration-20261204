// Voidlight Prospector — the Veridia system itself.
// One job: build the world the ship flies in (stars, asteroid belts,
// drifting derelicts with salvage) and answer "what is near this point?"
(function (global) {
  'use strict';

  var CFG = global.VP_CONFIG;

  function buildWorld() {
    var rng = global.VP_RNG.makeRng(CFG.seed);
    var stars = [];
    var i, layer;
    // Three parallax star layers, denser and dimmer the further back.
    for (layer = 0; layer < 3; layer++) {
      var count = [260, 170, 110][layer];
      for (i = 0; i < count; i++) {
        stars.push({
          x: rng.range(0, CFG.worldWidth),
          y: rng.range(0, CFG.worldHeight),
          depth: 0.25 + layer * 0.25,
          size: rng.range(0.6, 1.4 + layer * 0.5),
          twinkle: rng.range(0, Math.PI * 2),
          tint: rng.pick(['#ffffff', '#cfe0ff', '#ffe9c4', '#ffb3a0'])
        });
      }
    }

    // Two asteroid belts: one between Vireo and Tethys, one guarding Farlight.
    var asteroids = [];
    function belt(cx, cy, rx, ry, n, sizeLo, sizeHi) {
      var k;
      for (k = 0; k < n; k++) {
        var a = rng.range(0, Math.PI * 2);
        var d = rng.range(0.75, 1.05);
        asteroids.push({
          x: cx + Math.cos(a) * rx * d,
          y: cy + Math.sin(a) * ry * d,
          r: rng.range(sizeLo, sizeHi),
          spin: rng.range(-0.6, 0.6),
          angle: rng.range(0, Math.PI * 2),
          shade: rng.range(0.55, 0.95)
        });
      }
    }
    belt(1850, 1150, 520, 300, 46, 10, 26);
    belt(5200, 2400, 620, 420, 58, 12, 30);

    // Drifting derelicts: fly close and hold E to salvage fuel and scrap.
    var derelicts = [
      { x: 2050, y: 2050, fuel: 35, scrap: 25, taken: false, name: 'Derelict freighter "Marrow"' },
      { x: 4300, y: 1950, fuel: 30, scrap: 30, taken: false, name: 'Derelict probe "Longshot"' },
      { x: 5450, y: 1450, fuel: 40, scrap: 20, taken: false, name: 'Derelict hauler "Giltspur"' }
    ];

    // Planets are fixed by config; the world just owns live copies.
    var planets = global.VP_PLANETS.map(function (p) {
      return {
        id: p.id, name: p.name, kind: p.kind, x: p.x, y: p.y, r: p.r,
        color: p.color, resource: p.resource, stock: p.stock,
        reward: p.reward, blurb: p.blurb, surveyed: false,
        angle: rng.range(0, Math.PI * 2)
      };
    });

    return {
      stars: stars,
      asteroids: asteroids,
      derelicts: derelicts,
      planets: planets,
      station: { x: global.VP_STATION.x, y: global.VP_STATION.y,
                 r: global.VP_STATION.r, name: global.VP_STATION.name },
      sun: { x: CFG.sunX, y: CFG.sunY, r: CFG.sunRadius },
      beacon: { x: 5750, y: 3350, r: 34, reached: false }
    };
  }

  function dist(ax, ay, bx, by) {
    var dx = ax - bx, dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function nearestPlanet(world, x, y) {
    var best = null, bestD = Infinity, i, d;
    for (i = 0; i < world.planets.length; i++) {
      d = dist(x, y, world.planets[i].x, world.planets[i].y) - world.planets[i].r;
      if (d < bestD) { bestD = d; best = world.planets[i]; }
    }
    return { planet: best, gap: bestD };
  }

  function nearestDerelict(world, x, y) {
    var best = null, bestD = Infinity, i, d;
    for (i = 0; i < world.derelicts.length; i++) {
      if (world.derelicts[i].taken) continue;
      d = dist(x, y, world.derelicts[i].x, world.derelicts[i].y);
      if (d < bestD) { bestD = d; best = world.derelicts[i]; }
    }
    return { derelict: best, gap: bestD };
  }

  global.VP_WORLD = {
    buildWorld: buildWorld,
    dist: dist,
    nearestPlanet: nearestPlanet,
    nearestDerelict: nearestDerelict
  };
})(window);
