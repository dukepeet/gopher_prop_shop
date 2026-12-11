/* DevOps props for the gopher generator: a ship's wheel with containers stacked behind, a server rack being
 * patched, and a pipeline dashboard. The nods to Kubernetes, Helm and Docker are generic: no logos. */
(function (root) {
  'use strict';
  var A = root.GopherGen || require('./engine.js');
  var nums = A.nums, g = A.g, path = A.path, circle = A.circle, ellipse = A.ellipse, rect = A.rect;
  var S = A.screens, poly = S.poly, lerp = S.lerp;

  /** a polyline (or polygon, closed) through world points */
  function pl(pts, closed) { return 'M ' + pts.map(function (p) { return nums(p[0], p[1]); }).join(' L ') + (closed ? ' Z' : ''); }
  function rot(p, c, deg) {
    var a = deg * Math.PI / 180, x = p[0] - c[0], y = p[1] - c[1];
    return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)];
  }
  /** a cable: dark outline under the colour, round ends */
  function cable(d, colour, w, id) {
    return g(id ? { id: id } : null, [
      path(d, { fill: 'none', stroke: A.inkOf(colour), 'stroke-width': w + 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      path(d, { fill: 'none', stroke: colour, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })]);
  }

  /**
   * a word in simple monoline lowercase, drawn as strokes so it looks the same everywhere (no fonts). Letters are
   * 10 units tall from ascender to baseline; (x, y) is the left end of the baseline. Only the letters needed so far.
   */
  var GLYPHS = {
    h: [5, 'M 0 0 V 10 M 0 6.4 C 0 4.6 1.2 4 2.5 4 C 3.9 4 5 4.6 5 6.4 V 10'],
    e: [5, 'M 0.3 7.1 H 5 C 5 5.2 4 4 2.6 4 C 1.1 4 0 5.4 0 7 C 0 8.8 1.2 10 2.8 10 C 3.8 10 4.5 9.6 4.9 9'],
    l: [1, 'M 0.5 0 V 10'],
    m: [7.4, 'M 0 4.2 V 10 M 0 6.2 C 0 4.6 0.9 4 2 4 C 3.1 4 3.7 4.7 3.7 6 V 10 M 3.7 6 C 3.7 4.7 4.4 4 5.5 4 C 6.7 4 7.4 4.6 7.4 6.2 V 10']
  };
  function wordWidth(word) { return word.split('').reduce(function (w, ch, i) { return w + GLYPHS[ch][0] + (i ? 1.8 : 0); }, 0); }
  function lettering(word, x, y, size, attrs) {
    var k = size / 10, cx = 0, parts = [];
    word.split('').forEach(function (ch) {
      parts.push(path(GLYPHS[ch][1], null, { transform: 'translate(' + nums(cx, 0).replace(' ', ',') + ')' }));
      cx += GLYPHS[ch][0] + 1.8;
    });
    return g(Object.assign({ transform: 'translate(' + nums(x, y - size).replace(' ', ',') + ') scale(' + nums(k) + ')',
      style: Object.assign({ fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, attrs) }), parts);
  }

  // ---------------------------------------------------------------- ship's wheel
  // Eight spokes with turned handles on a wooden pedestal; the hands take the handles nearest to each side, so they
  // follow the wheel as it turns. Behind, a stack of shipping containers, and on the head a captain's hat.
  var CONTAINERS = [['#c0392b', 372, 396], ['#2e6da4', 388, 306], ['#e08a1e', 360, 216]];
  function container(colour, x, y, id) {
    var w = 228, h = 90, ink = A.darken(colour, 0.45), kids = [];
    var end = [[x + w, y], [x + w + 32, y - 12], [x + w + 32, y + h - 10], [x + w, y + h]];
    // the roof, seen from a little above, with shallow ribs across it; a container stacked on top hides most of it
    var roof = [[x, y], [x + w, y], [x + w + 32, y - 12], [x + 32, y - 12]], ribsTop = [];
    kids.push(path(pl(roof, true), { fill: A.lighten(colour, 0.12), stroke: ink, 'stroke-width': 3, 'stroke-linejoin': 'round' }, { id: id + '-roof' }));
    for (var r = 1; r < 16; r++) {
      var a0 = lerp(roof[0], roof[1], r / 16), a1 = lerp(roof[3], roof[2], r / 16);
      ribsTop.push(path(pl([[a0[0] + 2, a0[1] - 1.5], [a1[0] - 2, a1[1] + 1.5]]), null));
    }
    kids.push(g({ style: { fill: 'none', stroke: A.darken(colour, 0.06), 'stroke-width': 1.6, 'stroke-linecap': 'round' } }, ribsTop));
    kids.push(path(pl(end, true), { fill: A.darken(colour, 0.18), stroke: ink, 'stroke-width': 3, 'stroke-linejoin': 'round' }, { id: id + '-doors' }));
    // the doors' locking bars, receding with the end
    var bars = [];
    [0.2, 0.4, 0.62, 0.82].forEach(function (t) {
      var a = lerp(end[0], end[1], t), b = lerp(end[3], end[2], t);
      bars.push(path(pl([[a[0], a[1] + 6], [b[0], b[1] - 6]]), null));
    });
    var mid0 = lerp(end[0], end[1], 0.51), mid1 = lerp(end[3], end[2], 0.51);
    bars.push(path(pl([mid0, mid1]), { 'stroke-width': 2 }));
    kids.push(g({ style: { fill: 'none', stroke: ink, 'stroke-width': 1.6, 'stroke-linecap': 'round' } }, bars));
    kids.push(rect(x, y, w, h, 0, { fill: colour, stroke: ink, 'stroke-width': 3, 'stroke-linejoin': 'round' }, { id: id + '-side' }));
    var ribs = [];
    for (var i = 0; i < 24; i++) ribs.push(path('M ' + nums(x + 9 + i * 9.1, y + 7) + ' V ' + nums(y + h - 7), null));
    kids.push(g({ style: { fill: 'none', stroke: A.darken(colour, 0.16), 'stroke-width': 2.2 } }, ribs));
    kids.push(path('M ' + nums(x + 4, y + 5) + ' H ' + nums(x + w - 4), { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.25, 'stroke-width': 2 }));
    // corner castings
    kids.push(g({ style: { fill: A.darken(colour, 0.5) } }, [rect(x + 1.5, y + 1.5, 10, 8, 1, null), rect(x + w - 11.5, y + 1.5, 10, 8, 1, null),
      rect(x + 1.5, y + h - 9.5, 10, 8, 1, null), rect(x + w - 11.5, y + h - 9.5, 10, 8, 1, null)]));
    // a plain panel where a number would go
    kids.push(rect(x + 18, y + 18, 46, 13, 1.5, { fill: '#ffffff', 'fill-opacity': 0.85 }));
    kids.push(g({ style: { fill: ink } }, [rect(x + 22, y + 22, 6, 5, 0.6, null), rect(x + 30, y + 22, 6, 5, 0.6, null), rect(x + 38, y + 22, 6, 5, 0.6, null),
      rect(x + 48, y + 22, 4, 5, 0.6, null), rect(x + 54, y + 22, 6, 5, 0.6, null)]));
    return g({ id: id }, kids);
  }

  function captainsHat() {
    var ht = A.headTop, x0 = 106, x1 = 238, band = [], x;
    for (x = x1; x >= x0; x -= 6) band.push([x, ht(x) + 4]);
    var bandUp = band.map(function (p) { return [p[0], p[1] - 11]; });
    var crown = pl(band) + ' C ' + nums(92, ht(x0) - 8, 86, 14, 158, 6) + ' C ' + nums(232, -2, 266, 18, x1 + 4, ht(x1) - 7) + ' Z';
    var ink = '#394655';
    var peak = 'M ' + nums(128, ht(128) + 4) + ' C ' + nums(150, ht(150) + 24, 220, ht(220) + 24, 246, ht(240) + 1) +
      ' C ' + nums(222, ht(220) + 12, 152, ht(150) + 12, 128, ht(128) + 4) + ' Z';
    var badgeC = [184, ht(184) - 4], spokes = [];
    for (var i = 0; i < 4; i++) {
      var a = rot([badgeC[0] + 9.4, badgeC[1]], badgeC, i * 45), b = rot([badgeC[0] - 9.4, badgeC[1]], badgeC, i * 45);
      spokes.push(path(pl([a, b]), null));
    }
    return g({ id: 'captains-hat' }, [
      path(crown, { fill: '#f6f6f2', stroke: ink, 'stroke-width': 3, 'stroke-linejoin': 'round' }, { id: 'hat-crown' }),
      path('M ' + nums(150, 12) + ' C ' + nums(186, 6, 222, 8, 244, 20), { fill: 'none', stroke: '#ffffff', 'stroke-width': 3, 'stroke-linecap': 'round' }),
      path(pl(band) + ' L ' + bandUp.slice().reverse().map(function (p) { return nums(p[0], p[1]); }).join(' L ') + ' Z',
        { fill: '#1d2430', stroke: ink, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, { id: 'hat-band' }),
      path(pl(band.filter(function (p) { return p[0] > 124 && p[0] < 236; }).map(function (p) { return [p[0], p[1] - 3]; })),
        { fill: 'none', stroke: '#d4a937', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, { id: 'hat-braid' }),
      path(peak, { fill: '#14181f', stroke: '#0b0e13', 'stroke-width': 2.6, 'stroke-linejoin': 'round' }, { id: 'hat-peak' }),
      path('M ' + nums(156, ht(150) + 13) + ' C ' + nums(180, ht(180) + 19, 206, ht(206) + 18, 226, ht(226) + 10), { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.3, 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
      g({ id: 'hat-badge' }, [circle(badgeC[0], badgeC[1], 9.4, { fill: '#d4a937', stroke: '#7a5a12', 'stroke-width': 1.6 }),
        g({ style: { fill: 'none', stroke: '#7a5a12', 'stroke-width': 1.4, 'stroke-linecap': 'round' } }, spokes),
        circle(badgeC[0], badgeC[1], 3.2, { fill: '#f2d675', stroke: '#7a5a12', 'stroke-width': 1.2 })])]);
  }

  A.addProp({
    id: 'helm', name: "Ship's wheel", group: 'DevOps', title: 'Gopher at the helm',
    controls: [A.ctl.colour('Wood', ['#a0703f', '#7a3e24', '#c9a227', '#2f343c']),
               { key: 'turn', label: 'Turn', type: 'range', min: -30, max: 30, step: 1, def: 8, unit: '°' },
               A.ctl.toggle('label', 'Nameplate', true), A.ctl.toggle('containers', 'Containers', true), A.ctl.toggle('hat', "Captain's hat", true)],
    build: function (o) {
      var wood = o.colour, ink = A.inkOf(wood), C = [230, 322], R = 72, ring = 11, kids = [], back = [], top = [];
      var sw = { stroke: ink, 'stroke-width': 2.6, 'stroke-linejoin': 'round' };
      if (o.containers) CONTAINERS.forEach(function (c, i) { back.push(container(c[0], c[1], c[2], 'container-' + (i + 1))); });

      // pedestal: a column from behind the hub to the deck
      kids.push(g({ id: 'pedestal' }, [
        path(pl([[C[0] - 15, C[1]], [C[0] + 15, C[1]], [C[0] + 24, 470], [C[0] - 24, 470]], true), Object.assign({ fill: A.darken(wood, 0.14) }, sw)),
        path('M ' + nums(C[0] - 5, C[1] + 70) + ' L ' + nums(C[0] - 8, 462), { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.22, 'stroke-width': 3, 'stroke-linecap': 'round' }),
        rect(C[0] - 38, 466, 76, 16, 3, Object.assign({ fill: A.darken(wood, 0.24) }, sw))]));
      // a brass nameplate on the pedestal, so the wheel says what it is: a helm
      if (o.label) {
        var pw = 62, ph = 25, px = C[0] - pw / 2, py = 424, tw = wordWidth('helm') * 1.5;
        kids.push(g({ id: 'nameplate' }, [
          rect(px, py, pw, ph, 3, { fill: '#d4a937', stroke: '#7a5a12', 'stroke-width': 2 }),
          rect(px + 2.6, py + 2.6, pw - 5.2, ph - 5.2, 1.6, { fill: 'none', stroke: '#f2d675', 'stroke-width': 1 }),
          circle(px + 4.6, py + ph / 2, 1.3, { fill: '#7a5a12' }), circle(px + pw - 4.6, py + ph / 2, 1.3, { fill: '#7a5a12' }),
          lettering('helm', C[0] - tw / 2, py + 19.6, 15, { stroke: '#4a3510', 'stroke-width': 1.6 })]));
      }

      // spokes: tapered from the hub out past the rim, ending in turned handles
      function spoke(deg) {
        var prof = [[14, 4.6], [R - 2, 3.4], [R + 4, 3.4], [R + 8, 3], [R + 13, 6.4], [R + 18, 6.8], [R + 23, 3.6], [R + 27, 3.6], [R + 31, 5.8], [R + 35, 5], [R + 37, 2.5]];
        var up = prof.map(function (p) { return rot([C[0] + p[0], C[1] - p[1]], C, deg); });
        var dn = prof.slice().reverse().map(function (p) { return rot([C[0] + p[0], C[1] + p[1]], C, deg); });
        return path(pl(up.concat(dn), true), Object.assign({ fill: wood }, sw));
      }
      var angles = [], i;
      for (i = 0; i < 8; i++) angles.push(o.turn + i * 45);
      kids.push(g({ id: 'spokes' }, angles.map(spoke)));
      var rimD = 'M ' + nums(C[0] + R, C[1]) + ' A ' + nums(R, R) + ' 0 1 0 ' + nums(C[0] - R, C[1]) + ' A ' + nums(R, R) + ' 0 1 0 ' + nums(C[0] + R, C[1]) +
        ' M ' + nums(C[0] + R - ring, C[1]) + ' A ' + nums(R - ring, R - ring) + ' 0 1 1 ' + nums(C[0] - R + ring, C[1]) + ' A ' + nums(R - ring, R - ring) + ' 0 1 1 ' + nums(C[0] + R - ring, C[1]) + ' Z';
      kids.push(path(rimD, Object.assign({ fill: wood, 'fill-rule': 'evenodd' }, sw), { id: 'rim' }));
      kids.push(path('M ' + nums(C[0] - R + 5, C[1] - 6) + ' A ' + nums(R - 5, R - 5) + ' 0 0 1 ' + nums(C[0] + 6, C[1] - R + 5), { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.3, 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
      kids.push(circle(C[0], C[1], R - ring / 2, { fill: 'none', stroke: '#d4a937', 'stroke-width': 1.6, 'stroke-opacity': 0.9 }, { id: 'rim-brass' }));
      kids.push(circle(C[0], C[1], 17, Object.assign({ fill: A.darken(wood, 0.12) }, sw), { id: 'hub' }));
      kids.push(circle(C[0], C[1], 8, { fill: '#d4a937', stroke: '#7a5a12', 'stroke-width': 2 }, { id: 'hub-cap' }));
      kids.push(circle(C[0] - 2.4, C[1] - 2.6, 2.4, { fill: '#f2d675' }));

      // hands on the handles nearest to each side
      function nearest(target) {
        var best = null;
        angles.forEach(function (a) { var d = Math.abs(((a - target) % 360 + 540) % 360 - 180); if (!best || d < best.d) best = { a: a, d: d }; });
        return best.a;
      }
      var tl = rot([C[0] + R + 17, C[1]], C, nearest(180)), tr = rot([C[0] + R + 17, C[1]], C, nearest(0));
      if (o.hat) top.push(captainsHat());
      return {
        back: back, prop: kids, top: top,
        silhouette: [path(rimD, { 'fill-rule': 'evenodd', 'stroke-width': 2.6 }), circle(C[0], C[1], 17, null)],
        hands: {
          near: { base: [tl[0] - 34, tl[1] - 12], tip: tl, width: 19.5 },
          far: { base: [tr[0] + 32, tr[1] - 11], tip: tr, width: 18.5, flip: true }
        },
        look: [560, 170]
      };
    }
  });

  // ---------------------------------------------------------------- server rack
  // A rack to the gopher's right: servers, a patch panel looped neatly to the switch, storage and a UPS. The far
  // hand pushes a plug into the switch's free port; the near hand holds the rest of the cable, coiled.
  A.addProp({
    id: 'server-rack', name: 'Server rack', group: 'DevOps', article: 'a', face: { mood: 'focused' },
    controls: [A.ctl.colour('Cable', ['#f2c53d', '#3a6fd8', '#d9483b', '#3fa68c', '#a855f7', '#f4f4f5']),
               A.ctl.colour('LEDs', ['#3ddc84', '#22d3ee', '#ff8a00'], 'leds'),
               A.ctl.toggle('loom', 'Cable loom', true)],
    build: function (o) {
      var led = o.leds, back = [], kids = [], U = 21;
      var X0 = 370, X1 = 538, Y0 = 140, Y1 = 486, ox0 = 382, ox1 = 526, ux0 = 391, ux1 = 517;
      var frame = '#262a31', ink = '#0d0f12';
      // side panel, receding right: its top edge falls towards our eye line and its foot rises
      back.push(path(pl([[X1, Y0], [X1 + 24, Y0 + 12], [X1 + 24, Y1 - 9], [X1, Y1]], true), { fill: '#1b1e23', stroke: ink, 'stroke-width': 3, 'stroke-linejoin': 'round' }, { id: 'rack-side' }));
      back.push(rect(X0, Y0, X1 - X0, Y1 - Y0, 3, { fill: frame, stroke: ink, 'stroke-width': 3.2 }, { id: 'rack' }));
      back.push(rect(ox0, Y0 + 12, ox1 - ox0, Y1 - Y0 - 26, 1, { fill: '#121418' }, { id: 'rack-inside' }));
      var holes = [];
      for (var y = Y0 + 18; y < Y1 - 16; y += 7) { holes.push(rect(ox0 + 3.5, y, 2.6, 2.6, 0.4, null), rect(ox1 - 6, y, 2.6, 2.6, 0.4, null)); }
      back.push(g({ id: 'rails', style: { fill: '#3a3f48' } }, holes));
      back.push(rect(X0 + 10, Y1 - 2, 18, 8, 2, { fill: ink }), rect(X1 - 28, Y1 - 2, 18, 8, 2, { fill: ink }));

      var y0 = 156, units = [];
      function unit(n, id, draw) { var u = { y: y0, h: n * U, id: id }; y0 += n * U; units.push(g({ id: id }, draw(u.y, u.h))); return u; }
      function face(y, h, fill) { return rect(ux0, y + 0.8, ux1 - ux0, h - 1.6, 1.5, { fill: fill || '#2c3139', stroke: '#0d0f12', 'stroke-width': 1.6 }); }
      function vent(y, h, x0, x1) {
        var v = [];
        for (var x = x0; x < x1; x += 4.4) v.push(rect(x, y + h * 0.3, 2.2, h * 0.4, 0.8, null));
        return g({ style: { fill: '#1a1d22' } }, v);
      }
      unit(1, 'vent-panel', function (y, h) { return [face(y, h), vent(y, h, ux0 + 8, ux1 - 8)]; });
      function server(y, h) {
        var k = [face(y, h, '#333944')], bays = [];
        for (var i = 0; i < 8; i++) {
          bays.push(rect(ux0 + 6 + i * 9.5, y + 5, 8, h - 10, 1, { fill: '#22262d', stroke: '#0d0f12', 'stroke-width': 1 }));
          bays.push(rect(ux0 + 8.4 + i * 9.5, y + 8, 3.2, 2.2, 0.6, { fill: i === 5 ? '#ff8a00' : led }));
        }
        k.push(g(null, bays), vent(y, h, ux0 + 86, ux1 - 18));
        k.push(circle(ux1 - 9, y + h / 2, 3.4, { fill: '#1a1d22', stroke: led, 'stroke-width': 1.4 }));
        return k;
      }
      unit(2, 'server-1', server);
      unit(2, 'server-2', server);
      var patch = unit(1, 'patch-panel', function (y, h) {
        var k = [face(y, h, '#1f2329')], p = [];
        for (var i = 0; i < 12; i++) p.push(rect(ux0 + 12 + i * 9.4, y + 6, 6, 7, 0.8, { fill: '#0b0d10' }));
        k.push(g(null, p));
        return k;
      });
      var sw = unit(1, 'switch', function (y, h) {
        var k = [face(y, h, '#3a404a')], p = [];
        for (var i = 0; i < 12; i++) {
          p.push(rect(ux0 + 12 + i * 9.4, y + 8, 6, 7, 0.8, { fill: '#0b0d10' }));
          if (i > 0) p.push(rect(ux0 + 13.2 + i * 9.4, y + 4.2, 3.6, 2, 0.5, { fill: i % 5 === 3 ? '#ff8a00' : led }));
        }
        k.push(g(null, p), rect(ux1 - 10, y + 6, 4, 9, 1, { fill: '#0b0d10' }));
        return k;
      });
      unit(1, 'cable-manager', function (y, h) { return [face(y, h, '#1f2329'), rect(ux0 + 8, y + h / 2 - 2.5, ux1 - ux0 - 16, 5, 2.5, { fill: '#0b0d10' })]; });
      unit(2, 'storage', function (y, h) {
        var k = [face(y, h, '#2f343d')], t = [];
        for (var i = 0; i < 4; i++) {
          t.push(rect(ux0 + 6 + i * 29, y + 5, 26, h - 10, 2, { fill: '#3d434e', stroke: '#0d0f12', 'stroke-width': 1.2 }));
          t.push(path('M ' + nums(ux0 + 10 + i * 29, y + h - 12) + ' H ' + nums(ux0 + 26 + i * 29), { fill: 'none', stroke: '#22262d', 'stroke-width': 3, 'stroke-linecap': 'round' }));
          t.push(rect(ux0 + 25 + i * 29, y + 9, 3, 3, 0.8, { fill: led }));
        }
        return k.concat(t);
      });
      unit(1, 'blank', function (y, h) { return [face(y, h, '#262a31')]; });
      unit(3, 'ups', function (y, h) {
        var k = [face(y, h, '#30353e')];
        k.push(rect(ux0 + 12, y + 12, 38, 20, 2, { fill: '#0f1a14', stroke: '#0b0d10', 'stroke-width': 1.4 }));
        k.push(g({ style: { fill: led } }, [rect(ux0 + 16, y + 17, 5, 9, 0.6, null), rect(ux0 + 23, y + 17, 5, 9, 0.6, null), rect(ux0 + 32, y + 17, 5, 9, 0.6, null), rect(ux0 + 39, y + 17, 5, 9, 0.6, null)]));
        k.push(vent(y, h, ux0 + 60, ux1 - 10));
        k.push(circle(ux0 + 22, y + h - 13, 4, { fill: '#1a1d22', stroke: led, 'stroke-width': 1.4 }));
        return k;
      });
      back.push(g({ id: 'units' }, units));

      // patch cables from the panel to the switch, looping out a little, in four colours; then a bundle down the right rail
      var portX = function (i) { return ux0 + 15 + i * 9.4; };
      var loom = [], cols = ['#3a6fd8', '#f2c53d', '#3fa68c', '#c4cbd2'];
      if (o.loom) {
        for (var i = 1; i < 12; i++) {
          var xa = portX(i), ya = patch.y + 12, yb = sw.y + 13;
          loom.push(cable('M ' + nums(xa, ya) + ' C ' + nums(xa - 7, ya + 10, xa - 7, yb - 4, xa, yb), cols[i % 4], 2.2));
        }
        var bundle = [];
        [0, 1, 2, 3].forEach(function (j) {
          var x = ux1 - 4 + j * 2.6;
          bundle.push(cable('M ' + nums(portX(11) + 2, sw.y + 12) + ' C ' + nums(x - 2, sw.y + 14, x, sw.y + 20, x, sw.y + 34) + ' L ' + nums(x, 458), cols[j], 1.8));
        });
        loom.push(g({ id: 'rail-bundle' }, bundle));
        [sw.y + 60, sw.y + 110, sw.y + 152].forEach(function (y) { loom.push(rect(ux1 - 7, y, 14, 4.4, 1.5, { fill: '#111317' })); });
      }
      back.push(g({ id: 'cable-loom' }, loom));

      // ---- the gopher's own cable: plug in the free port, a loop down over the belly to a coil in the near hand
      var port = [portX(0), sw.y + 11.5], c = o.colour;
      var plugBack = [port[0] - 15, port[1] + 1];
      var coil = [190, 345];
      kids.push(cable('M ' + nums(plugBack[0], plugBack[1]) + ' C ' + nums(plugBack[0] - 26, plugBack[1] + 8, 372, 392, 320, 398) +
        ' C ' + nums(272, 402, 236, 384, coil[0] + 20, coil[1] + 8), c, 4.2, 'patch-cable'));
      var loops = [];
      [[0, 0, 26, 17], [4, 3, 24, 16], [-3, 4, 25, 15.5]].forEach(function (l) {
        loops.push(path('M ' + nums(coil[0] + l[0] - l[2], coil[1] + l[1]) + ' a ' + nums(l[2], l[3]) + ' 0 1 0 ' + nums(2 * l[2], 0) + ' a ' + nums(l[2], l[3]) + ' 0 1 0 ' + nums(-2 * l[2], 0), null));
      });
      kids.push(g({ id: 'coil' }, [g({ style: { fill: 'none', stroke: A.inkOf(c), 'stroke-width': 6.6 } }, loops), g({ style: { fill: 'none', stroke: c, 'stroke-width': 4.2 } }, loops)]));
      // the plug: clear body with its latch, the cable's boot behind it
      kids.push(g({ id: 'plug' }, [
        path(pl([[port[0] - 9, port[1] - 4], [port[0] + 3, port[1] - 4], [port[0] + 3, port[1] + 4], [port[0] - 9, port[1] + 4]], true), { fill: '#e8eef3', 'fill-opacity': 0.9, stroke: '#5c6670', 'stroke-width': 1.4 }),
        path(pl([[port[0] - 16, port[1] - 3.4], [port[0] - 9, port[1] - 4], [port[0] - 9, port[1] + 4], [port[0] - 16, port[1] + 3.4]], true), { fill: c, stroke: A.inkOf(c), 'stroke-width': 1.4 })]));
      var farTip = [port[0] - 13, port[1] + 2];
      return {
        back: back, prop: kids,
        silhouette: [path(pl([[coil[0] - 30, coil[1] - 14], [coil[0] + 30, coil[1] - 14], [coil[0] + 30, coil[1] + 22], [coil[0] - 30, coil[1] + 22]], true), null)],
        hands: {
          near: { base: [coil[0] - 66, coil[1] - 14], tip: [coil[0] - 28, coil[1] - 2], width: 19.5 },
          far: { base: [350, farTip[1] + 11], tip: farTip, width: 18.5 }
        },
        look: port
      };
    }
  });

  // ---------------------------------------------------------------- pipeline dashboard
  // A big screen on a stand, turned towards the gopher: the pipeline's stages, a latency chart and a success
  // gauge. The far hand points at the stage that matters; the near hand has coffee.
  var THEMES = {
    dark: { bg: '#12161c', panel: '#1c222b', line: '#2b3340', text: '#566173', textHi: '#9aa6b8' },
    light: { bg: '#eef1f5', panel: '#ffffff', line: '#d9dee6', text: '#a7b0bd', textHi: '#5b6677' }
  };
  var GREEN = '#3ddc84', AMBER = '#f2c53d', RED = '#ff4d6d', BLUE = '#4fb3f2', GREY = '#7b8594';
  function dashboard(o) {
    var T = THEMES[o.theme], st = o.status, k = [];
    var states = st === 'green' ? ['ok', 'ok', 'ok', 'ok', 'ok'] : st === 'deploying' ? ['ok', 'ok', 'ok', 'ok', 'run'] : ['ok', 'ok', 'fail', 'wait', 'wait'];
    var tone = { ok: GREEN, run: AMBER, fail: RED, wait: GREY };
    k.push(rect(-30, -30, 280, 200, 0, { fill: T.bg }));
    // header: a title, and a pill with the overall state
    k.push(rect(8, 7, 46, 5, 2.5, { fill: T.textHi }), rect(58, 7, 22, 5, 2.5, { fill: T.text }));
    var pill = st === 'green' ? GREEN : st === 'deploying' ? AMBER : RED;
    k.push(rect(174, 5, 38, 9, 4.5, { fill: pill, 'fill-opacity': 0.2, stroke: pill, 'stroke-width': 1 }), circle(181, 9.5, 2, { fill: pill }), rect(186, 8, 20, 3, 1.5, { fill: pill }));
    // stages
    var centres = [];
    for (var i = 0; i < 5; i++) {
      var x = 8 + i * 42, y = 22, c = tone[states[i]];
      if (i) k.push(path('M ' + nums(x - 8, y + 11) + ' H ' + nums(x), { fill: 'none', stroke: states[i] === 'wait' ? T.line : c, 'stroke-width': 1.6 }));
      k.push(rect(x, y, 34, 22, 3, { fill: T.panel, stroke: c, 'stroke-width': 1.6 }));
      var cx = x + 10, cy = y + 11;
      if (states[i] === 'ok') k.push(path('M ' + nums(cx - 4, cy) + ' L ' + nums(cx - 1, cy + 3) + ' L ' + nums(cx + 4.5, cy - 3.5), { fill: 'none', stroke: c, 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      if (states[i] === 'fail') k.push(path('M ' + nums(cx - 3.5, cy - 3.5) + ' L ' + nums(cx + 3.5, cy + 3.5) + ' M ' + nums(cx + 3.5, cy - 3.5) + ' L ' + nums(cx - 3.5, cy + 3.5), { fill: 'none', stroke: c, 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
      if (states[i] === 'run') k.push(circle(cx, cy, 4.2, { fill: 'none', stroke: T.line, 'stroke-width': 1.6 }), path('M ' + nums(cx, cy - 4.2) + ' A 4.2 4.2 0 0 1 ' + nums(cx + 4.2, cy), { fill: 'none', stroke: c, 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
      if (states[i] === 'wait') k.push(circle(cx, cy, 2, { fill: c }));
      k.push(rect(x + 18, y + 7, 12, 3, 1.5, { fill: T.textHi }), rect(x + 18, y + 12.5, 8, 2.6, 1.3, { fill: T.text }));
      centres.push([x + 17, y + 11]);
    }
    // latency chart, with a spike at the end when something failed
    k.push(rect(8, 52, 124, 80, 3, { fill: T.panel }));
    k.push(rect(14, 57, 30, 3.4, 1.7, { fill: T.textHi }));
    var grid = [];
    for (var gy = 76; gy <= 124; gy += 16) grid.push(path('M ' + nums(14, gy) + ' H ' + nums(126), null));
    k.push(g({ style: { fill: 'none', stroke: T.line, 'stroke-width': 0.8 } }, grid));
    var vals = [18, 22, 19, 24, 20, 23, 21, 26, 22, 20, 24, 23, 21, 25];
    if (st === 'failed') vals = vals.slice(0, 11).concat([30, 41, 48]);
    var pts = vals.map(function (v, j) { return [14 + j * (112 / 13), 124 - v * 1.2]; });
    k.push(path(pl(pts.concat([[126, 126], [14, 126]]), true), { fill: BLUE, 'fill-opacity': 0.14 }));
    k.push(path(pl(pts), { fill: 'none', stroke: BLUE, 'stroke-width': 1.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    if (st === 'failed') k.push(path(pl(pts.slice(10)), { fill: 'none', stroke: RED, 'stroke-width': 1.8, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }), circle(pts[13][0], pts[13][1], 2.2, { fill: RED }));
    // success gauge and deploys per day
    k.push(rect(140, 52, 72, 80, 3, { fill: T.panel }));
    var share = st === 'failed' ? 0.86 : 0.99, gc = [176, 82], gr = 17;
    var end = [gc[0] + gr * Math.sin(share * 2 * Math.PI), gc[1] - gr * Math.cos(share * 2 * Math.PI)];
    k.push(circle(gc[0], gc[1], gr, { fill: 'none', stroke: T.line, 'stroke-width': 5 }));
    k.push(path('M ' + nums(gc[0], gc[1] - gr) + ' A ' + nums(gr, gr) + ' 0 1 1 ' + nums(end[0], end[1]), { fill: 'none', stroke: st === 'failed' ? AMBER : GREEN, 'stroke-width': 5, 'stroke-linecap': 'round' }));
    k.push(g({ style: { fill: T.textHi } }, [rect(167, 79, 4, 7, 0.8, null), rect(173, 79, 4, 7, 0.8, null), rect(180, 84, 1.6, 2, 0.4, null), rect(183, 79, 4, 7, 0.8, null)]));
    var bars = [9, 12, 7, 14, 11, 16, 13];
    bars.forEach(function (b, j) { k.push(rect(148 + j * 8.6, 126 - b, 5.4, b, 1, { fill: j === 6 ? pill : BLUE, 'fill-opacity': j === 6 ? 1 : 0.7 })); });
    var target = st === 'failed' ? centres[2] : centres[4];
    return { nodes: k, target: target };
  }

  A.addProp({
    id: 'pipeline', name: 'Pipeline dashboard', group: 'DevOps', title: 'Gopher watching the pipeline', face: { mood: 'focused' },
    controls: [{ key: 'status', label: 'Status', type: 'choice', def: 'green', choices: [{ value: 'green', label: 'All green' }, { value: 'deploying', label: 'Deploying' }, { value: 'failed', label: 'Failed' }] },
               { key: 'theme', label: 'Screen', type: 'choice', def: 'dark', choices: [{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }] },
               A.ctl.colour('Mug', ['#f3efe6', '#d9483b', '#f2c53d', '#3fa68c', '#46566b']),
               A.ctl.toggle('coffee', 'Coffee', true), A.ctl.toggle('pointer', 'Pointer', true)],
    build: function (o) {
      var back = [], kids = [], defs = [], sil = [];
      var F = [[442, 112], [662, 90], [662, 300], [442, 286]];
      var Q = [S.add(F[0], [8, 8]), S.add(F[1], [-8, 8]), S.add(F[2], [-8, -9]), S.add(F[3], [8, -8])];
      // floor stand: a pole and a pair of feet
      back.push(g({ id: 'stand' }, [
        path(pl([[546, 290], [560, 290], [561, 476], [545, 476]], true), { fill: '#2a2e35', stroke: '#0f1115', 'stroke-width': 2.6, 'stroke-linejoin': 'round' }),
        path(pl([[500, 476], [606, 476], [612, 486], [494, 486]], true), { fill: '#22252c', stroke: '#0f1115', 'stroke-width': 2.6, 'stroke-linejoin': 'round' })]));
      back.push(path(pl(F, true), { fill: '#1b1e24', stroke: '#0b0d10', 'stroke-width': 3.2, 'stroke-linejoin': 'round' }, { id: 'display' }));
      var D = dashboard(o);
      var scr = S.onQuad(Q, 'clip-dashboard', [0, 0, 220, 140], D.nodes);
      defs.push(scr.def);
      back.push(scr.node);
      var aim = A.apply(scr.matrix, D.target);
      var hands = { near: 'rest', far: 'rest' };
      if (o.pointer) {
        var hold = [390, 262];
        var dir = [aim[0] - hold[0], aim[1] - hold[1]], L = Math.hypot(dir[0], dir[1]), u = [dir[0] / L, dir[1] / L];
        var butt = [hold[0] - u[0] * 18, hold[1] - u[1] * 18], nrm = [-u[1], u[0]];
        kids.push(g({ id: 'pointer' }, [
          path(pl([[butt[0] + nrm[0] * 2.6, butt[1] + nrm[1] * 2.6], [aim[0] + nrm[0] * 0.9, aim[1] + nrm[1] * 0.9], [aim[0] - nrm[0] * 0.9, aim[1] - nrm[1] * 0.9], [butt[0] - nrm[0] * 2.6, butt[1] - nrm[1] * 2.6]], true),
            { fill: '#c4cbd2', stroke: '#3c4048', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }),
          path(pl([[butt[0] + nrm[0] * 3.4, butt[1] + nrm[1] * 3.4], [hold[0] + u[0] * 12 + nrm[0] * 3, hold[1] + u[1] * 12 + nrm[1] * 3], [hold[0] + u[0] * 12 - nrm[0] * 3, hold[1] + u[1] * 12 - nrm[1] * 3], [butt[0] - nrm[0] * 3.4, butt[1] - nrm[1] * 3.4]], true),
            { fill: '#1d2430', stroke: '#0b0e13', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }),
          circle(aim[0], aim[1], 2.6, { fill: '#3c4048' })]));
        hands.far = { base: [350, hold[1] + 14], tip: [hold[0] + 2, hold[1] + 1], width: 18.5 };
      }
      if (o.coffee) {
        var MF = A.frame(206, 340, 0, 0.92), mug = A.mug(o.colour, true, MF), tip = MF.W(-39, 3);
        kids.push(g({ id: 'coffee-mug', transform: MF.tf }, mug.kids));
        sil = sil.concat(mug.silhouette);
        hands.near = { base: [tip[0] - 35, tip[1] - 13], tip: tip, width: 19.5 };
      }
      return { back: back, prop: kids, defs: defs, silhouette: sil, hands: hands, look: aim };
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
