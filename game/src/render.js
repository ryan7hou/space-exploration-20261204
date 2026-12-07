// Voidlight Prospector — everything the eye sees.
// One job: draw the world, the ship and the minimap on canvas. No game
// logic lives here; it only reads state and paints it.
(function (global) {
  'use strict';

  var CFG = global.VP_CONFIG;

  function makeRenderer(canvas, minimap) {
    var ctx = canvas.getContext('2d');
    var mctx = minimap.getContext('2d');
    var view = { w: 1280, h: 720, camX: 0, camY: 0 };

    function resize() {
      view.w = window.innerWidth;
      view.h = window.innerHeight;
      canvas.width = view.w;
      canvas.height = view.h;
    }
    window.addEventListener('resize', resize);
    resize();

    function camera(ship) {
      view.camX = Math.max(0, Math.min(CFG.worldWidth - view.w, ship.x - view.w / 2));
      view.camY = Math.max(0, Math.min(CFG.worldHeight - view.h, ship.y - view.h / 2));
    }

    function toScreen(x, y) {
      return { x: x - view.camX, y: y - view.camY };
    }

    function drawBackground(t) {
      var g = ctx.createLinearGradient(0, 0, 0, view.h);
      g.addColorStop(0, '#070b18');
      g.addColorStop(0.55, '#05070d');
      g.addColorStop(1, '#0a0616');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, view.w, view.h);
    }

    function drawStars(world, t) {
      var i, s, p;
      for (i = 0; i < world.stars.length; i++) {
        s = world.stars[i];
        p = toScreen(s.x * s.depth + view.camX * (1 - s.depth), s.y * s.depth + view.camY * (1 - s.depth));
        // Wrap the parallax layer so stars never run out at the edges.
        p.x = ((p.x % view.w) + view.w) % view.w;
        p.y = ((p.y % view.h) + view.h) % view.h;
        var a = 0.45 + 0.4 * Math.abs(Math.sin(t * 0.7 + s.twinkle));
        ctx.globalAlpha = a;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(p.x, p.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function drawSun(world) {
      var p = toScreen(world.sun.x, world.sun.y);
      var r = world.sun.r;
      var g = ctx.createRadialGradient(p.x, p.y, r * 0.2, p.x, p.y, r * 2.1);
      g.addColorStop(0, 'rgba(255, 214, 110, 0.85)');
      g.addColorStop(0.35, 'rgba(255, 150, 60, 0.28)');
      g.addColorStop(1, 'rgba(255, 120, 40, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 2.1, 0, Math.PI * 2);
      ctx.fill();
      var core = ctx.createRadialGradient(p.x - r * 0.25, p.y - r * 0.25, 4, p.x, p.y, r);
      core.addColorStop(0, '#fff3c4');
      core.addColorStop(1, '#ff9a3c');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      // Flare ring: the danger zone around the sun.
      ctx.strokeStyle = 'rgba(255, 120, 50, 0.35)';
      ctx.setLineDash([10, 14]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 90, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 180, 110, 0.8)';
      ctx.font = '12px "Segoe UI", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SOLAR FLARE ZONE', p.x, p.y - r - 100);
    }

    function planetSurface(p, t) {
      var i;
      var rng = global.VP_RNG.makeRng(p.id.length * 977 + 13);
      var g = ctx.createRadialGradient(-p.r * 0.3, -p.r * 0.3, p.r * 0.1, 0, 0, p.r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.18, p.color);
      g.addColorStop(1, '#1a1426');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();
      // Bands and craters give each world a face of its own.
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.clip();
      if (p.kind === 'gas') {
        for (i = 0; i < 7; i++) {
          ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(20,10,40,0.16)';
          ctx.fillRect(-p.r, -p.r + i * p.r * 2 / 7, p.r * 2, p.r * 2 / 7);
        }
      } else {
        for (i = 0; i < 9; i++) {
          var cx = (rng.next() - 0.5) * p.r * 1.5;
          var cy = (rng.next() - 0.5) * p.r * 1.5;
          var cr = 3 + rng.next() * p.r * 0.16;
          ctx.fillStyle = 'rgba(15,10,25,0.28)';
          ctx.beginPath();
          ctx.arc(cx, cy, cr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      // Thin atmosphere.
      ctx.strokeStyle = p.kind === 'ice' || p.kind === 'frozen'
        ? 'rgba(160, 220, 255, 0.5)' : 'rgba(255, 210, 140, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    function drawPlanets(world, t) {
      var i, p, s;
      ctx.textAlign = 'center';
      for (i = 0; i < world.planets.length; i++) {
        p = world.planets[i];
        s = toScreen(p.x, p.y);
        ctx.save();
        ctx.translate(s.x, s.y);
        planetSurface(p, t);
        ctx.restore();
        // Scan ring while a scan is running.
        if (p.scanFlash && p.scanFlash > 0) {
          ctx.strokeStyle = 'rgba(120, 230, 170, ' + p.scanFlash + ')';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(s.x, s.y, p.r + 14 + (1 - p.scanFlash) * 26, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#e8f0ff';
        ctx.font = 'bold 14px "Segoe UI", Verdana, sans-serif';
        ctx.fillText(p.name.toUpperCase(), s.x, s.y + p.r + 22);
        ctx.font = '12px "Segoe UI", Verdana, sans-serif';
        ctx.fillStyle = p.surveyed ? '#8fe6b0' : '#ffd76a';
        var label = p.surveyed
          ? 'SURVEYED · ' + p.resource.toUpperCase() + ' ' + Math.max(0, p.stock)
          : 'UNSURVEYED — hold E to scan';
        ctx.fillText(label, s.x, s.y + p.r + 40);
      }
    }

    function drawStation(world) {
      var s = toScreen(world.station.x, world.station.y);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.fillStyle = '#b8c8e8';
      ctx.strokeStyle = '#5a76a8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, world.station.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0a1226';
      ctx.beginPath();
      ctx.arc(0, 0, world.station.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.font = 'bold 11px "Segoe UI", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('KEPLER', 0, -4);
      ctx.fillText('STATION', 0, 10);
      ctx.restore();
      ctx.fillStyle = '#9db6e8';
      ctx.font = '12px "Segoe UI", Verdana, sans-serif';
      ctx.fillText('KEPLER STATION — dock to refuel', s.x, s.y + world.station.r + 20);
    }

    function drawBeacon(world, t) {
      var s = toScreen(world.beacon.x, world.beacon.y);
      var pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
      ctx.strokeStyle = 'rgba(255, 215, 106, ' + (0.4 + 0.5 * pulse) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, world.beacon.r + 8 + pulse * 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - 26);
      ctx.lineTo(s.x + 18, s.y + 14);
      ctx.lineTo(s.x - 18, s.y + 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 13px "Segoe UI", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('THE BEACON', s.x, s.y + world.beacon.r + 24);
    }

    function drawAsteroids(world) {
      var i, a, s;
      for (i = 0; i < world.asteroids.length; i++) {
        a = world.asteroids[i];
        s = toScreen(a.x, a.y);
        if (s.x < -60 || s.x > view.w + 60 || s.y < -60 || s.y > view.h + 60) continue;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(a.angle);
        ctx.fillStyle = 'rgb(' + Math.floor(120 * a.shade) + ',' + Math.floor(105 * a.shade) + ',' + Math.floor(90 * a.shade) + ')';
        ctx.beginPath();
        var k, n = 8;
        for (k = 0; k <= n; k++) {
          var ang = k / n * Math.PI * 2;
          var rr = a.r * (0.75 + 0.25 * Math.sin(ang * 3 + a.r));
          if (k === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
          else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    function drawDerelicts(world, t) {
      var i, d, s;
      ctx.textAlign = 'center';
      for (i = 0; i < world.derelicts.length; i++) {
        d = world.derelicts[i];
        if (d.taken) continue;
        s = toScreen(d.x, d.y);
        var bob = Math.sin(t * 1.2 + i * 2) * 4;
        ctx.save();
        ctx.translate(s.x, s.y + bob);
        ctx.rotate(0.4);
        ctx.fillStyle = '#7a8698';
        ctx.fillRect(-22, -7, 44, 14);
        ctx.fillStyle = '#55627a';
        ctx.fillRect(14, -4, 12, 8);
        ctx.fillStyle = '#ffb02e';
        ctx.beginPath();
        ctx.arc(0, 0, 3 + Math.sin(t * 3) * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#cfe0ff';
        ctx.font = '12px "Segoe UI", Verdana, sans-serif';
        ctx.fillText('DERELICT — hold E to salvage', s.x, s.y + 30);
      }
    }

    function drawShip(ship) {
      var s = toScreen(ship.x, ship.y);
      var i, p;
      // Exhaust.
      for (i = 0; i < ship.trail.length; i++) {
        p = ship.trail[i];
        var sp = toScreen(p.x, p.y);
        ctx.globalAlpha = Math.max(0, p.life / p.max) * 0.8;
        ctx.fillStyle = '#ffb02e';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 2 + (1 - p.life / p.max) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(ship.angle + Math.PI / 2);
      // The Kestrel: a dart hull with twin wings, gold on slate.
      ctx.fillStyle = '#dfe8ff';
      ctx.strokeStyle = '#5a76a8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(10, 10);
      ctx.lineTo(4, 6);
      ctx.lineTo(-4, 6);
      ctx.lineTo(-10, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.arc(0, -4, 3.5, 0, Math.PI * 2);
      ctx.fill();
      // Flame while burning.
      if (ship.thrusting) {
        ctx.fillStyle = 'rgba(255, 176, 46, 0.9)';
        ctx.beginPath();
        ctx.moveTo(-5, 10);
        ctx.lineTo(0, 22 + Math.random() * 8);
        ctx.lineTo(5, 10);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      // Scan / mine beam to the active target.
      if (ship.scanTarget || ship.mineTarget) {
        var tgt = ship.scanTarget || ship.mineTarget;
        var tp = toScreen(tgt.x, tgt.y);
        ctx.strokeStyle = ship.scanTarget ? 'rgba(120, 230, 170, 0.7)' : 'rgba(255, 215, 106, 0.7)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(tp.x, tp.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    function drawMinimap(world, ship) {
      var mw = minimap.width, mh = minimap.height;
      var sx = mw / CFG.worldWidth, sy = mh / CFG.worldHeight;
      mctx.fillStyle = '#070c18';
      mctx.fillRect(0, 0, mw, mh);
      // Sun.
      mctx.fillStyle = '#ff9a3c';
      mctx.beginPath();
      mctx.arc(world.sun.x * sx, world.sun.y * sy, 5, 0, Math.PI * 2);
      mctx.fill();
      // Planets.
      var i, p;
      for (i = 0; i < world.planets.length; i++) {
        p = world.planets[i];
        mctx.fillStyle = p.surveyed ? '#8fe6b0' : p.color;
        mctx.beginPath();
        mctx.arc(p.x * sx, p.y * sy, p.surveyed ? 4 : 3, 0, Math.PI * 2);
        mctx.fill();
      }
      // Station, beacon.
      mctx.fillStyle = '#b8c8e8';
      mctx.fillRect(world.station.x * sx - 3, world.station.y * sy - 3, 6, 6);
      mctx.fillStyle = '#ffd76a';
      mctx.beginPath();
      mctx.arc(world.beacon.x * sx, world.beacon.y * sy, 4, 0, Math.PI * 2);
      mctx.fill();
      // View rectangle.
      mctx.strokeStyle = 'rgba(223, 232, 255, 0.5)';
      mctx.lineWidth = 1;
      mctx.strokeRect(view.camX * sx, view.camY * sy, view.w * sx, view.h * sy);
      // Ship.
      mctx.fillStyle = '#ffffff';
      mctx.beginPath();
      mctx.arc(ship.x * sx, ship.y * sy, 3.5, 0, Math.PI * 2);
      mctx.fill();
    }

    function render(world, ship, t) {
      camera(ship);
      drawBackground(t);
      drawStars(world, t);
      drawSun(world);
      drawPlanets(world, t);
      drawStation(world);
      drawBeacon(world, t);
      drawAsteroids(world);
      drawDerelicts(world, t);
      drawShip(ship);
      drawMinimap(world, ship);
    }

    return { render: render, view: view };
  }

  global.VP_RENDER = { makeRenderer: makeRenderer };
})(window);
