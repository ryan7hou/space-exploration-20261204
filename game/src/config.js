// Voidlight Prospector — tuning constants and the Veridia system definition.
// One job: every number the game balances on lives here, so tuning never
// means hunting through the simulation code.
(function (global) {
  'use strict';

  var CONFIG = {
    worldWidth: 6400,
    worldHeight: 4200,
    missionSeconds: 720,          // 12:00 on the clock
    shipMaxFuel: 100,
    shipMaxHull: 100,
    shipThrust: 260,              // px/s^2 while burning
    shipTurn: 3.4,                // rad/s
    shipDrag: 0.35,               // velocity damping per second
    shipRadius: 14,
    cargoMax: 120,
    fuelBurnPerSecond: 2.2,
    fuelRefillPerSecond: 30,      // docked at Kepler Station
    scanRange: 240,
    scanSeconds: 1.2,
    mineRange: 200,
    mineOrePerSecond: 6,
    mineFuelPerSecond: 4,         // mining ice also tops up fuel
    asteroidHitDamage: 12,
    flareDamagePerSecond: 6,
    sunRadius: 260,
    sunX: 3200,
    sunY: 2100,
    beaconBonus: 150,
    surveyReward: 60,
    relicBonus: 90,
    orePrice: 2,                  // credits per unit of ore sold at the Beacon
    seed: 20261204
  };

  // The five worlds of the Veridia system. Fixed positions keep the map
  // readable and the mission route a real decision: the far worlds pay
  // more, but the fuel and the clock both fight the trip.
  var PLANETS = [
    { id: 'vireo',   name: 'Vireo',    kind: 'rocky',  x: 1250, y: 1500, r: 74,
      color: '#c98a4b', resource: 'ore',   stock: 70,  reward: 60,
      blurb: 'Iron-rich highlands, easy pickings close to home.' },
    { id: 'tethys',  name: 'Tethys-9', kind: 'ice',    x: 2450, y: 820,  r: 62,
      color: '#8fd4e8', resource: 'ice',   stock: 60,  reward: 70,
      blurb: 'Frozen seas. Ice here refines straight into fuel.' },
    { id: 'karst',   name: 'Karst',    kind: 'desert', x: 3650, y: 2500, r: 82,
      color: '#d8b25e', resource: 'relic', stock: 3,   reward: 90,
      blurb: 'Buried ruins hum under the dunes. Something old is here.' },
    { id: 'nimbus',  name: 'Nimbus',   kind: 'gas',    x: 4900, y: 1150, r: 110,
      color: '#9a7fd0', resource: 'ice',   stock: 90,  reward: 80,
      blurb: 'A banded giant. Skim its moons for rich ice.' },
    { id: 'farlight',name: 'Farlight', kind: 'frozen', x: 5750, y: 3350, r: 58,
      color: '#7fb8d8', resource: 'relic', stock: 2,   reward: 120,
      blurb: 'The edge of the chart. The Beacon waits in its shadow.' }
  ];

  var STATION = { name: 'Kepler Station', x: 320, y: 2100, r: 46 };

  global.VP_CONFIG = CONFIG;
  global.VP_PLANETS = PLANETS;
  global.VP_STATION = STATION;
})(window);
