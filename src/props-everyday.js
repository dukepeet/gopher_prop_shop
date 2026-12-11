/* Everyday props for the gopher generator: laptop, gaming laptop, coffee mug, book, painting. */
(function (root) {
  'use strict';
  var A = root.GopherGen || require('./engine.js');
  var n = A.n, nums = A.nums, el = A.el, g = A.g, path = A.path, circle = A.circle, ellipse = A.ellipse, rect = A.rect;
  var SLATE = '#394655';

  // ---------------------------------------------------------------- laptop
  A.addProp({
    id: 'laptop', name: 'Laptop', group: 'Everyday', article: 'a',
    controls: [A.ctl.colour('Case colour', ['#d5dae0', '#6b7480', '#f3efe6', '#f2a7b5', '#35393f', '#e9c46a']),
               A.ctl.toggle('dark', 'Dark editor theme', true), A.ctl.toggle('headphones', 'Headphones', false), A.ctl.size(85, 112), A.ctl.tilt(6, -8, 12)],
    build: function (o) {
      var s = o.size / 100, F = A.frame(206, 352, -o.tilt, s), k = F.k;
      var c = o.colour, ink = A.inkOf(c), kids = [];
      // base: front lip, deck, keys, trackpad
      var deckD = 'M ' + k(-78, 4) + ' L ' + k(78, 4) + ' L ' + k(92, 36) + ' L ' + k(-92, 36) + ' Z';
      kids.push(path('M ' + k(-92, 36) + ' L ' + k(92, 36) + ' L ' + k(90, 41.5) + ' L ' + k(-90, 41.5) + ' Z',
        { fill: A.darken(c, 0.24), stroke: ink, 'stroke-width': 3.2, 'stroke-linejoin': 'round' }, { id: 'base-lip' }));
      kids.push(path(deckD, { fill: A.lighten(c, 0.1), stroke: ink, 'stroke-width': 3.2, 'stroke-linejoin': 'round' }, { id: 'deck' }));
      kids.push(path('M ' + k(-68, 8.5) + ' L ' + k(68, 8.5) + ' L ' + k(75, 24.5) + ' L ' + k(-75, 24.5) + ' Z', { fill: '#3b4350' }, { id: 'keys' }));
      var rows = [];
      [12.5, 16.5, 20.5].forEach(function (y) { var w = 68 + (y - 8.5) * 7 / 16; rows.push(path('M ' + k(-w, y) + ' H ' + k(w), null)); });
      for (var i = -6; i <= 6; i++) rows.push(path('M ' + k(i * 10.2, 8.5) + ' L ' + k(i * 11.25, 24.5), null));
      kids.push(g({ id: 'key-gaps', style: { fill: 'none', stroke: '#667080', 'stroke-width': 0.9 } }, rows));
      kids.push(path('M ' + k(-15, 27.5) + ' L ' + k(15, 27.5) + ' L ' + k(16.5, 33.5) + ' L ' + k(-16.5, 33.5) + ' Z',
        { fill: A.darken(c, 0.07), stroke: ink, 'stroke-width': 1, 'stroke-linejoin': 'round' }, { id: 'trackpad' }));
      // lid and screen
      var lid = rect(-76 * s, -92 * s, 152 * s, 96 * s, 6 * s, { fill: c, stroke: ink, 'stroke-width': 3.2 }, { id: 'lid' });
      kids.push(lid);
      kids.push(rect(-70.5 * s, -86.5 * s, 141 * s, 83 * s, 3.4 * s, { fill: '#2a3038' }, { id: 'bezel' }));
      var bg = o.dark ? '#27313d' : '#f7f9fb', plain = o.dark ? '#cdd5df' : '#9aa7b5';
      kids.push(rect(-66.5 * s, -82.5 * s, 133 * s, 75 * s, 1.6 * s, { fill: bg }, { id: 'screen' }));
      var col = { kw: '#8aa9ff', fn: '#f5a3bd', str: '#8fca82', plain: plain };
      var lines = [[0, [[15, 'kw'], [20, 'plain']]], null, [0, [[11, 'kw'], [16, 'fn'], [5, 'plain']]], [9, [[13, 'plain'], [18, 'fn'], [26, 'str']]],
                   [9, [[9, 'kw'], [22, 'plain'], [8, 'str']]], [9, [[19, 'plain'], [12, 'fn']]], [0, [[4, 'plain']]]];
      var code = [];
      lines.forEach(function (ln, r) {
        if (!ln) return;
        var x = -59 + ln[0], y = -76.5 + r * 8.6;
        ln[1].forEach(function (seg) {
          code.push(rect(x * s, y * s, seg[0] * s, 3.8 * s, 1.9 * s, { fill: col[seg[1]] }));
          x += seg[0] + 3.4;
        });
      });
      kids.push(g({ id: 'code' }, code));
      kids.push(rect(-66.5 * s, -13.5 * s, 133 * s, 6 * s, 0, { fill: '#96d6ff' }, { id: 'status-bar' }));
      kids.push(path('M ' + k(-62, -10.5) + ' H ' + k(-44), { fill: 'none', stroke: SLATE, 'stroke-width': 1.6, 'stroke-linecap': 'round' }, { id: 'status-text' }));
      kids.push(path('M ' + k(-76, -2) + ' H ' + k(76), { fill: 'none', stroke: ink, 'stroke-opacity': 0.5, 'stroke-width': 1.2 }, { id: 'hinge' }));

      var nearTip = F.W(-84, 24), farTip = F.W(84, 22);
      return {
        prop: [g({ id: 'laptop', transform: F.tf }, kids)],
        silhouette: [rect(-76 * s, -92 * s, 152 * s, 96 * s, 6 * s, { 'stroke-width': 3.2 }, { transform: F.tf }), path(deckD, { 'stroke-width': 3.2 }, { transform: F.tf })],
        hands: {
          near: { base: [nearTip[0] - 38, nearTip[1] - 9], tip: nearTip, width: 19.5 },
          far: { base: [farTip[0] + 35, farTip[1] - 7], tip: farTip, width: 18.5, flip: true }
        },
        look: F.W(0, 20), headphones: o.headphones
      };
    }
  });

  // ---------------------------------------------------------------- gaming laptop
  // chunky dark chassis, a light bar on the lid, backlit keys, and a little platform game on the screen
  function hsl(h, sat, l) {
    var a = sat * Math.min(l, 1 - l), f = function (n) {
      var k = (n + h / 30) % 12;
      return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
    };
    return '#' + [f(0), f(8), f(4)].map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  }
  /**
   * the little platform game on the gaming screens: a gopher jumping over a slime, bricks, coins, hearts and a
   * score. Drawn in a 148 x 80 box from (-74, -88), scaled by s; the caller clips it to its screen.
   */
  function gameScene(s) {
    var k = function () { return Array.prototype.map.call(arguments, function (v) { return n(v * s); }).join(' '); };
    var X0 = -74, Y0 = -88, W = 148, H = 80, i;
    var game = [];
    game.push(rect(X0 * s, Y0 * s, W * s, H * s, 0, { fill: '#4fb3f2' }));
    game.push(rect(X0 * s, (Y0 + 40) * s, W * s, 20 * s, 0, { fill: '#86cdf7' }));
    game.push(path('M ' + k(X0, -26) + ' Q ' + k(-50, -52, -22, -26) + ' Q ' + k(8, -46, 34, -26) + ' Q ' + k(56, -50, 76, -26) + ' Z', { fill: '#6cc47a' }));
    [[-48, -74, 1], [30, -70, 0.8]].forEach(function (c) {
      game.push(g({ style: { fill: '#ffffff' } }, [circle((c[0]) * s, c[1] * s, 4.6 * c[2] * s, null), circle((c[0] + 5 * c[2]) * s, (c[1] - 2.4 * c[2]) * s, 5.6 * c[2] * s, null),
        circle((c[0] + 11 * c[2]) * s, c[1] * s, 4.4 * c[2] * s, null), rect((c[0] - 2) * s, c[1] * s, 15 * c[2] * s, 4 * c[2] * s, 0, null)]));
    });
    // ground: grass strip over dirt blocks
    game.push(rect(X0 * s, -24 * s, W * s, 16 * s, 0, { fill: '#9b6a3e' }));
    game.push(rect(X0 * s, -26 * s, W * s, 4 * s, 0, { fill: '#3fae5a' }));
    var seams = [];
    for (i = 0; i < 10; i++) seams.push(path('M ' + k(X0 + 8 + i * 15, -22) + ' V ' + k(-9), null));
    seams.push(path('M ' + k(X0, -15.5) + ' H ' + k(X0 + W), null));
    game.push(g({ style: { fill: 'none', stroke: '#7a5030', 'stroke-width': 0.9 } }, seams));
    // a row of bricks to jump to
    var bricks = [];
    for (i = 0; i < 4; i++) bricks.push(rect((6 + i * 9) * s, -54 * s, 9 * s, 8 * s, 0, null));
    game.push(g({ style: { fill: '#d0733f', stroke: '#6b3418', 'stroke-width': 0.9 } }, bricks));
    game.push(path('M ' + k(6, -50) + ' H ' + k(42) + ' M ' + k(10.5, -54) + ' V ' + k(-50) + ' M ' + k(28.5, -54) + ' V ' + k(-50) + ' M ' + k(19.5, -50) + ' V ' + k(-46), { fill: 'none', stroke: '#6b3418', 'stroke-width': 0.7 }));
    [[15, -61], [33, -61], [56, -40]].forEach(function (c) {
      game.push(ellipse(c[0] * s, c[1] * s, 2.4 * s, 3.2 * s, { fill: '#ffd54a', stroke: '#a8761a', 'stroke-width': 0.8 }));
    });
    // the hero: a little gopher mid-jump, with a dotted arc behind it
    game.push(path('M ' + k(-50, -27) + ' Q ' + k(-40, -60, -27, -44), { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.7, 'stroke-width': 1, 'stroke-dasharray': '1.6 2', 'stroke-linecap': 'round' }));
    game.push(g({ id: 'hero' }, [
      ellipse(-24 * s, -42 * s, 6.2 * s, 7.4 * s, { fill: '#96d6ff', stroke: '#394655', 'stroke-width': 1.1 }),
      circle(-26.4 * s, -44.6 * s, 2.2 * s, { fill: '#ffffff', stroke: '#394655', 'stroke-width': 0.5 }), circle(-21.4 * s, -44.6 * s, 2.2 * s, { fill: '#ffffff', stroke: '#394655', 'stroke-width': 0.5 }),
      circle(-25.8 * s, -44.4 * s, 0.9 * s, { fill: '#1d2430' }), circle(-20.8 * s, -44.4 * s, 0.9 * s, { fill: '#1d2430' }),
      ellipse(-24 * s, -40.6 * s, 1.6 * s, 1 * s, { fill: '#e1d6b9' })]));
    // a slime, patrolling
    game.push(g({ id: 'slime' }, [
      path('M ' + k(38, -26) + ' Q ' + k(38, -36, 45, -36) + ' Q ' + k(52, -36, 52, -26) + ' Z', { fill: '#a855f7', stroke: '#4c1d95', 'stroke-width': 0.9 }),
      circle(43 * s, -31 * s, 1.3 * s, { fill: '#ffffff' }), circle(47.6 * s, -31 * s, 1.3 * s, { fill: '#ffffff' })]));
    // HUD: hearts on the left, a score on the right
    [0, 1, 2].forEach(function (h) {
      var x = -68 + h * 7, y = -82.5;
      game.push(path('M ' + k(x, y + 1.6) + ' C ' + k(x, y - 1, x + 2.8, y - 1, x + 2.8, y + 0.8) + ' C ' + k(x + 2.8, y - 1, x + 5.6, y - 1, x + 5.6, y + 1.6) +
        ' C ' + k(x + 5.6, y + 3.4, x + 2.8, y + 5, x + 2.8, y + 5.4) + ' C ' + k(x + 2.8, y + 5, x, y + 3.4, x, y + 1.6) + ' Z', { fill: h < 2 ? '#ff4d6d' : '#1d2430', 'fill-opacity': h < 2 ? 1 : 0.35 }));
    });
    var digits = [];
    for (i = 0; i < 5; i++) digits.push(rect((44 + i * 5) * s, -83 * s, 3.6 * s, 5.4 * s, 0.8 * s, null));
    game.push(g({ id: 'score', style: { fill: '#ffffff', 'fill-opacity': 0.9 } }, digits));
    return game;
  }
  gameScene.box = [-74, -88, 148, 80];

  /**
   * the gaming laptop, open, in its own units (scaled by s): hinge along y = 0, lid above, deck below. Returns the
   * drawing, the lid and deck outlines (for silhouettes) and the clip path its screen needs.
   */
  function gamingLaptop(o, s, clipId) {
    var k = function () { return Array.prototype.map.call(arguments, function (v) { return n(v * s); }).join(' '); };
    var body = '#272b33', ink = '#0f1115', glow = o.colour, kids = [], i, j;
    function poly(pts) { return 'M ' + pts.map(function (p) { return k(p[0], p[1]); }).join(' L ') + ' Z'; }

    // ---- base: front lip with glowing vents, deck, backlit keys, trackpad
    var deckD = poly([[-80, 4], [80, 4], [95, 38], [-95, 38]]);
    kids.push(path(poly([[-95, 38], [95, 38], [92, 45], [-92, 45]]), { fill: '#1b1e24', stroke: ink, 'stroke-width': 3.2, 'stroke-linejoin': 'round' }, { id: 'base-lip' }));
    var vents = [];
    for (i = 0; i < 5; i++) {
      vents.push(path('M ' + k(-84 + i * 4.2, 40) + ' L ' + k(-86 + i * 4.2, 43.4), null));
      vents.push(path('M ' + k(84 - i * 4.2, 40) + ' L ' + k(86 - i * 4.2, 43.4), null));
    }
    kids.push(g({ id: 'vents', style: { fill: 'none', stroke: glow, 'stroke-width': 1.6, 'stroke-linecap': 'round' } }, vents));
    kids.push(path(deckD, { fill: body, stroke: ink, 'stroke-width': 3.2, 'stroke-linejoin': 'round' }, { id: 'deck' }));
    kids.push(path(poly([[-72, 7.5], [72, 7.5], [80, 27.5], [-80, 27.5]]), { fill: glow, 'fill-opacity': 0.16 }, { id: 'key-glow' }));
    var keys = [], rows = 5, cols = 15, y0 = 8.4, y1 = 27;
    for (j = 0; j < rows; j++) {
      var ya = y0 + (y1 - y0) * j / rows + 0.45, yb = y0 + (y1 - y0) * (j + 1) / rows - 0.45;
      var wa = 71 + (ya - 7.5) * 0.4, wb = 71 + (yb - 7.5) * 0.4;
      for (i = 0; i < cols; i++) {
        var fa = -1 + 2 * i / cols, fb = -1 + 2 * (i + 1) / cols, gap = 0.9;
        var c = o.rainbow ? hsl(i / cols * 330, 0.85, 0.6) : glow;
        var wasd = (j === 2 && i >= 1 && i <= 3) || (j === 1 && i === 2);
        keys.push(path(poly([[fa * wa + gap, ya], [fb * wa - gap, ya], [fb * wb - gap, yb], [fa * wb + gap, yb]]),
          { fill: wasd ? c : A.mix(c, '#1b1e24', 0.45), stroke: wasd ? A.lighten(c, 0.5) : 'none', 'stroke-width': wasd ? 0.8 : 0 }));
      }
    }
    kids.push(g({ id: 'keys' }, keys));
    kids.push(path(poly([[-15, 29.6], [15, 29.6], [16.3, 35.6], [-16.3, 35.6]]), { fill: '#22252c', stroke: glow, 'stroke-opacity': 0.8, 'stroke-width': 1.1, 'stroke-linejoin': 'round' }, { id: 'trackpad' }));

    // ---- lid: angular top corners, a light bar, thin bezel
    var lidFrom = kids.length;
    var lidD = poly([[-74, -99], [74, -99], [83, -90], [83, 3], [-83, 3], [-83, -90]]);
    kids.push(path(lidD, { fill: body, stroke: ink, 'stroke-width': 3.2, 'stroke-linejoin': 'round' }, { id: 'lid' }));
    kids.push(path('M ' + k(-46, -95.4) + ' H ' + k(46), { fill: 'none', stroke: glow, 'stroke-opacity': 0.35, 'stroke-width': 5, 'stroke-linecap': 'round' }, { id: 'light-bar-glow' }));
    kids.push(path('M ' + k(-46, -95.4) + ' H ' + k(46), { fill: 'none', stroke: A.lighten(glow, 0.35), 'stroke-width': 1.8, 'stroke-linecap': 'round' }, { id: 'light-bar' }));
    kids.push(rect(-78 * s, -92 * s, 156 * s, 87 * s, 2.4 * s, { fill: '#121418' }, { id: 'bezel' }));
    var chin = [];
    for (i = 0; i < 9; i++) chin.push(path('M ' + k(-18 + i * 4.5, -3.2) + ' L ' + k(-20 + i * 4.5, 0.6), null));
    kids.push(g({ id: 'lid-vents', style: { fill: 'none', stroke: '#3a3f49', 'stroke-width': 1.4, 'stroke-linecap': 'round' } }, chin));

    // ---- the game
    var b = gameScene.box;
    var screenRect = el('rect', { x: n(b[0] * s), y: n(b[1] * s), width: n(b[2] * s), height: n(b[3] * s) });
    kids.push(g({ id: 'screen', 'clip-path': 'url(#' + clipId + ')' }, gameScene(s)));
    return { kids: kids, base: kids.slice(0, lidFrom), lid: kids.slice(lidFrom), lidD: lidD, deckD: deckD, defs: [el('clipPath', { id: clipId }, [screenRect])] };
  }
  A.gaming = { scene: gameScene, laptop: gamingLaptop, hsl: hsl };

  A.addProp({
    id: 'gaming-laptop', name: 'Gaming laptop', group: 'Gaming', article: 'a', face: { mood: 'focused' },
    controls: [A.ctl.colour('Light colour', ['#ff3b5c', '#22d3ee', '#3ddc84', '#a855f7', '#ff8a00', '#f4f4f5']),
               A.ctl.toggle('rainbow', 'Rainbow keys', true), A.ctl.toggle('headphones', 'Headset', true),
               A.ctl.size(85, 112), A.ctl.tilt(6, -8, 12)],
    build: function (o) {
      var s = o.size / 100, F = A.frame(206, 352, -o.tilt, s);
      var lap = gamingLaptop(o, s, 'clip-game-screen');
      var nearTip = F.W(-87, 26), farTip = F.W(87, 24);
      return {
        prop: [g({ id: 'gaming-laptop', transform: F.tf }, lap.kids)],
        defs: lap.defs,
        silhouette: [path(lap.lidD, { 'stroke-width': 3.2 }, { transform: F.tf }), path(lap.deckD, { 'stroke-width': 3.2 }, { transform: F.tf })],
        hands: {
          near: { base: [nearTip[0] - 38, nearTip[1] - 9], tip: nearTip, width: 19.5 },
          far: { base: [farTip[0] + 35, farTip[1] - 7], tip: farTip, width: 18.5, flip: true }
        },
        look: F.W(-40, 16), headphones: o.headphones
      };
    }
  });

  // ---------------------------------------------------------------- coffee mug
  A.addProp({
    id: 'coffee-mug', name: 'Coffee mug', group: 'Everyday', article: 'a',
    controls: [A.ctl.colour('Mug colour', ['#f3efe6', '#d9483b', '#f2c53d', '#3fa68c', '#46566b', '#f2a7b5']),
               A.ctl.toggle('steam', 'Steam', true), A.ctl.size(85, 115), A.ctl.tilt(0, -10, 10)],
    build: function (o) {
      var s = 1.16 * o.size / 100, F = A.frame(220, 338, -o.tilt, s);
      var mug = drawMug(o.colour, o.steam, F);
      var tip = F.W(-39, 3);
      return {
        prop: [g({ id: 'coffee-mug', transform: F.tf }, mug.kids)],
        silhouette: mug.silhouette,
        hands: { near: { base: [tip[0] - 35, tip[1] - 13], tip: tip, width: 19.5 }, far: 'rest' },
        look: F.W(0, -28)
      };
    }
  });

  /** a mug of coffee in frame F's units (handle on the left, where the hand holds it); also used by other props */
  function drawMug(c, steam, F) {
      var k = F.k, s = F.s, ink = A.inkOf(c), kids = [];
      var handleD = 'M ' + k(-23, -13) + ' C ' + k(-52, -18, -52, 20, -21, 15);
      kids.push(A.tube(handleD, c, 6.4, ink, 'handle'));
      var bodyD = 'M ' + k(-27, -26) + ' L ' + k(-22.5, 25) + ' Q ' + k(0, 34, 22.5, 25) + ' L ' + k(27, -26) + ' Z';
      kids.push(path(bodyD, { fill: c, stroke: ink, 'stroke-width': 3.2, 'stroke-linejoin': 'round' }, { id: 'body' }));
      kids.push(path('M ' + k(-27, -26) + ' L ' + k(-22.5, 25) + ' Q ' + k(-16, 28.2, -9, 29.4) + ' L ' + k(-12.5, -26) + ' Z', { fill: '#000000', 'fill-opacity': 0.1 }, { id: 'body-shade' }));
      kids.push(path('M ' + k(16, -15) + ' L ' + k(14.2, 19), { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.4, 'stroke-width': 3.2, 'stroke-linecap': 'round' }, { id: 'body-glint' }));
      kids.push(ellipse(0, -26 * s, 27 * s, 7.4 * s, { fill: A.lighten(c, 0.3), stroke: ink, 'stroke-width': 3.2 }, { id: 'rim' }));
      kids.push(ellipse(0, -25.2 * s, 21.4 * s, 4.7 * s, { fill: '#5b3a24' }, { id: 'coffee' }));
      kids.push(path('M ' + k(-13, -25.6) + ' Q ' + k(-4, -22.6, 8, -23.4), { fill: 'none', stroke: '#8a6142', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, { id: 'coffee-glint' }));
      if (steam) {
        kids.push(g({ id: 'steam', style: { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.85, 'stroke-width': 3.8, 'stroke-linecap': 'round' } }, [
          path('M ' + k(-8, -39) + ' C ' + k(-15, -47, -1, -52, -8, -62), null),
          path('M ' + k(8, -42) + ' C ' + k(1, -50, 15, -56, 8, -67), null)]));
      }
      return {
        kids: kids,
        silhouette: [path(bodyD, { 'stroke-width': 3.2 }, { transform: F.tf }), ellipse(0, -26 * s, 27 * s, 7.4 * s, { 'stroke-width': 3.2 }, { transform: F.tf }),
                     path(handleD, { fill: 'none', 'stroke-width': 9.2 }, { transform: F.tf })]
      };
  }
  A.mug = drawMug;

  // ---------------------------------------------------------------- book
  A.addProp({
    id: 'book', name: 'Book', group: 'Everyday', article: 'a',
    controls: [A.ctl.colour('Cover colour', ['#c8463c', '#3f7f5f', '#3b5b92', '#7a5aa6', '#e0a23a', '#35393f']), A.ctl.size(85, 115), A.ctl.tilt(4, -10, 12)],
    build: function (o) {
      var s = 1.1 * o.size / 100, F = A.frame(206, 344, -o.tilt, s), k = F.k;
      var c = o.colour, ink = A.inkOf(c), kids = [];
      function poly(pts) { return 'M ' + pts.map(function (p) { return k(p[0], p[1]); }).join(' L ') + ' Z'; }
      // page block peeking over the top of the covers
      var pg = { fill: '#fbf6e6', stroke: SLATE, 'stroke-width': 1.5, 'stroke-linejoin': 'round' };
      kids.push(path(poly([[-64, -40.5], [-3, -46.5], [-3, -52.5], [-61.5, -46.6]]), pg, { id: 'pages-left' }));
      kids.push(path(poly([[3, -46.5], [60, -41.5], [57.6, -47.6], [3, -52.5]]), pg, { id: 'pages-right' }));
      kids.push(path('M ' + k(-62, -43.6) + ' L ' + k(-3, -49.5) + ' M ' + k(3, -49.5) + ' L ' + k(58.6, -44.6), { fill: 'none', stroke: '#c9c1a8', 'stroke-width': 0.9 }, { id: 'page-lines' }));
      var leftD = poly([[-66, -38], [-2, -44], [-2, 40], [-66, 47]]), rightD = poly([[2, -44], [62, -39], [62, 46], [2, 40]]);
      kids.push(path(leftD, { fill: A.darken(c, 0.1), stroke: ink, 'stroke-width': 3.2, 'stroke-linejoin': 'round' }, { id: 'cover-back' }));
      kids.push(path(rightD, { fill: c, stroke: ink, 'stroke-width': 3.2, 'stroke-linejoin': 'round' }, { id: 'cover-front' }));
      kids.push(path(poly([[-4.2, -44.6], [4.2, -44.6], [4.2, 40.6], [-4.2, 40.6]]), { fill: A.darken(c, 0.22), stroke: ink, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, { id: 'spine' }));
      kids.push(path('M ' + k(-4.2, -31) + ' H ' + k(4.2) + ' M ' + k(-4.2, 27) + ' H ' + k(4.2), { fill: 'none', stroke: A.lighten(c, 0.45), 'stroke-width': 1.6 }, { id: 'spine-bands' }));
      // front cover: title plate with two lines standing in for text, and a small emblem
      kids.push(path(poly([[12, -29], [52, -25.6], [52, -5.6], [12, -8]]), { fill: '#f6efd9', stroke: ink, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, { id: 'title-plate' }));
      kids.push(path('M ' + k(18, -22) + ' L ' + k(46, -19.6) + ' M ' + k(18, -15) + ' L ' + k(37, -13.6), { fill: 'none', stroke: ink, 'stroke-width': 2.2, 'stroke-linecap': 'round' }, { id: 'title' }));
      kids.push(circle(32 * s, 19 * s, 7.5 * s, { fill: A.lighten(c, 0.32), stroke: ink, 'stroke-width': 1.5 }, { id: 'emblem' }));
      kids.push(path('M ' + k(8, -39) + ' L ' + k(56, -35) + ' M ' + k(8, 36) + ' L ' + k(56, 41), { fill: 'none', stroke: A.lighten(c, 0.3), 'stroke-width': 1.3 }, { id: 'cover-rules' }));
      // back cover: a few lines of blurb
      var blurb = [];
      [-22, -14, -6, 2].forEach(function (y, i) { blurb.push(path('M ' + k(-56, y + 1.6) + ' L ' + k(i === 3 ? -34 : -14, y - (i === 3 ? 0.4 : 2.3)), null)); });
      kids.push(g({ id: 'blurb', style: { fill: 'none', stroke: A.lighten(c, 0.28), 'stroke-width': 2, 'stroke-linecap': 'round' } }, blurb));

      var nearTip = F.W(-53, 12), farTip = F.W(51, 12);
      return {
        prop: [g({ id: 'book', transform: F.tf }, kids)],
        silhouette: [path(leftD, { 'stroke-width': 3.2 }, { transform: F.tf }), path(rightD, { 'stroke-width': 3.2 }, { transform: F.tf })],
        hands: {
          near: { base: [nearTip[0] - 37, nearTip[1] - 6], tip: nearTip, width: 19.5 },
          far: { base: [farTip[0] + 36, farTip[1] - 5], tip: farTip, width: 18.5, flip: true }
        },
        look: F.W(0, -6)
      };
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* Painting: a palette held on the thumb, a brush raised in the other hand, and a beret. */
(function (root) {
  'use strict';
  var A = root.GopherGen || require('./engine.js');
  var n = A.n, nums = A.nums, g = A.g, path = A.path, circle = A.circle, ellipse = A.ellipse;

  // top edge of the gopher's head fill, sampled every 10 units of x (from the base drawing's torso path)
  var HEAD_TOP = { 90: 65.2, 100: 59.6, 110: 54.8, 120: 50.8, 130: 47.7, 140: 45.8, 150: 44.4, 160: 44.1, 170: 44.1, 180: 44.2,
                   190: 44.5, 200: 44.9, 210: 45.6, 220: 46.4, 230: 47.7, 240: 49.4, 250: 51 };
  function headTop(x) {
    var a = Math.floor(x / 10) * 10, b = a + 10, ya = HEAD_TOP[a], yb = HEAD_TOP[b];
    return ya + (yb - ya) * (x - a) / 10;
  }
  A.headTop = headTop;     // the standing gopher's crown, x from 90 to 250, for hats
  /** a soft irregular blob of paint around (x, y) */
  function blob(x, y, r, seed) {
    var pts = [], m = 7;
    for (var i = 0; i < m; i++) {
      var a = i / m * Math.PI * 2, rr = r * (1 + 0.16 * Math.sin(seed * 3.1 + i * 2.3));
      pts.push([x + rr * Math.cos(a), y + rr * 0.8 * Math.sin(a)]);
    }
    var d = 'M ' + nums((pts[0][0] + pts[m - 1][0]) / 2, (pts[0][1] + pts[m - 1][1]) / 2);
    for (i = 0; i < m; i++) {
      var p = pts[i], q = pts[(i + 1) % m];
      d += ' Q ' + nums(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    return d + ' Z';
  }

  A.addProp({
    id: 'painting', name: 'Painting', titleName: 'paintbrush and palette', group: 'Everyday', article: 'a',
    controls: [A.ctl.colour('Paint colour', ['#3b82c4', '#d9483b', '#f2c53d', '#3fa68c', '#7a5aa6', '#f08a3c']),
               A.ctl.toggle('beret', 'Beret', true), A.ctl.toggle('smudge', 'Paint on the cheek', true), A.ctl.size(85, 115), A.ctl.tilt(8, -10, 24)],
    build: function (o) {
      var s = 1.12 * o.size / 100, F = A.frame(244, 356, -o.tilt, s), k = F.k, paint = o.colour;
      var WOOD = '#dcb07a', WOOD_INK = '#8a5f36';
      // ---- palette: kidney shape with a thumb hole; the hole is a second subpath cut out with evenodd
      var outer = 'M ' + k(-54, -4) + ' C ' + k(-56, -26, -34, -37, -6, -36) + ' C ' + k(22, -35, 48, -30, 56, -15) +
        ' C ' + k(60, -7, 56, -2, 50, -3) + ' C ' + k(43, -4, 41, 5, 47, 9) + ' C ' + k(56, 14, 57, 24, 47, 31) +
        ' C ' + k(34, 40, 6, 39, -16, 35) + ' C ' + k(-40, 31, -52, 16, -54, -4) + ' Z';
      var hx = 33, hy = 2, hr = 6.4;
      var hole = ' M ' + k(hx + hr, hy) + ' A ' + k(hr, hr * 0.86) + ' 0 1 0 ' + k(hx - hr, hy) + ' A ' + k(hr, hr * 0.86) + ' 0 1 0 ' + k(hx + hr, hy) + ' Z';
      var kids = [];
      kids.push(path(outer + hole, { fill: WOOD, stroke: WOOD_INK, 'stroke-width': 2.8, 'stroke-linejoin': 'round' }, { id: 'palette', 'fill-rule': 'evenodd' }));
      kids.push(path('M ' + k(-44, 14) + ' C ' + k(-30, 30, 8, 33, 30, 28) + ' C ' + k(10, 38, -36, 32, -44, 14) + ' Z', { fill: '#000000', 'fill-opacity': 0.08 }, { id: 'palette-shade' }));
      kids.push(g({ id: 'palette-grain', style: { fill: 'none', stroke: WOOD_INK, 'stroke-opacity': 0.22, 'stroke-width': 1.1, 'stroke-linecap': 'round' } }, [
        path('M ' + k(-40, -20) + ' C ' + k(-20, -27, 14, -27, 40, -20), null), path('M ' + k(-46, 2) + ' C ' + k(-26, -6, 0, -8, 20, -6), null),
        path('M ' + k(-36, 22) + ' C ' + k(-16, 26, 10, 27, 28, 22), null)]));
      // paint: one big dab in the chosen colour, the rest fixed
      var dabs = [['#d9483b', -38, -12, 7.5], ['#f2c53d', -20, -25, 7], ['#3fa68c', 2, -27, 6.8], ['#7a5aa6', 24, -21, 6.2],
                  ['#fbfaf5', -40, 12, 6.8], [paint, -16, 18, 10.5], ['#f08a3c', 10, 21, 6.6]];
      var dk = dabs.map(function (d, i) {
        return g(null, [path(blob(d[1] * s, d[2] * s, d[3] * s, i + 1), { fill: d[0], stroke: A.inkOf(d[0]), 'stroke-width': 1.3 }),
          ellipse((d[1] - d[3] * 0.3) * s, (d[2] - d[3] * 0.32) * s, d[3] * 0.28 * s, d[3] * 0.16 * s, { fill: '#ffffff', 'fill-opacity': 0.55 })]);
      });
      kids.push(g({ id: 'paint' }, dk));
      kids.push(path('M ' + k(-22, 14) + ' q ' + k(6, 6, 13, 2), { fill: 'none', stroke: A.lighten(paint, 0.45), 'stroke-width': 1.6, 'stroke-linecap': 'round' }, { id: 'paint-swirl' }));

      // ---- brush, in world coordinates: gripped at the near hand's tip, raised up and to the left
      var grip = [135, 284], dir = [-0.45, -0.893], L = 120 * s, back = 36 * s;
      var butt = [grip[0] - dir[0] * back, grip[1] - dir[1] * back];
      var deg = Math.atan2(dir[1], dir[0]) * 180 / Math.PI;
      var bk = function () { return Array.prototype.map.call(arguments, function (v) { return n(v * L / 118); }).join(' '); };
      var handleD = 'M ' + bk(0, -2.2) + ' Q ' + bk(-2.6, 0, 0, 2.2) + ' L ' + bk(66, 3.4) + ' L ' + bk(66, -3.4) + ' Z';
      var brush = g({ id: 'brush', transform: 'translate(' + n(butt[0]) + ',' + n(butt[1]) + ') rotate(' + n(deg) + ')' }, [
        path(handleD, { fill: '#a33a32', stroke: '#5b1f1b', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, { id: 'brush-handle' }),
        path('M ' + bk(6, -1) + ' L ' + bk(60, -2), { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.3, 'stroke-width': 1.2, 'stroke-linecap': 'round' }),
        path('M ' + bk(66, -3.6) + ' L ' + bk(84, -3) + ' L ' + bk(84, 3) + ' L ' + bk(66, 3.6) + ' Z', { fill: '#c4cbd2', stroke: '#5c6670', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, { id: 'brush-ferrule' }),
        path('M ' + bk(84, -3.1) + ' C ' + bk(96, -4.6, 106, -2.4, 112, 0) + ' C ' + bk(106, 2.4, 96, 4.6, 84, 3.1) + ' Z', { fill: '#5a4636', stroke: '#2e231b', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, { id: 'brush-bristles' }),
        path('M ' + bk(98, -3.1) + ' C ' + bk(104, -2.6, 109, -1.3, 112, 0) + ' C ' + bk(109, 1.3, 104, 2.6, 98, 3.1) + ' Q ' + bk(96, 0, 98, -3.1) + ' Z', { fill: paint, stroke: A.inkOf(paint), 'stroke-width': 1 }, { id: 'brush-paint' })]);

      // ---- beret: band hugging the head, a puffed crown leaning left, and a little stalk
      var top = [];
      if (o.beret) {
        var red = '#b83a33', ink = A.inkOf(red), x0 = 112, x1 = 232, pts = [], x;
        for (x = x1; x >= x0; x -= 8) pts.push([x, headTop(x) + 5]);
        var band = pts.map(function (p, i) { return (i ? 'L ' : '') + nums(p[0], p[1]); }).join(' ');
        var crown = 'M ' + band + ' C ' + nums(98, 52, 92, 24, 130, 15) + ' C ' + nums(164, 6, 214, 7, 236, 24) +
          ' C ' + nums(247, 33, 242, 47, 232, headTop(232) + 5) + ' Z';
        var bandLine = 'M ' + nums(x0 + 2, headTop(x0 + 2) + 2.5) + ' ' + pts.slice().reverse().map(function (p) { return 'L ' + nums(p[0], p[1] - 2.5); }).join(' ');
        top.push(g({ id: 'beret' }, [
          path(crown, { fill: red, stroke: ink, 'stroke-width': 3, 'stroke-linejoin': 'round' }),
          path('M ' + nums(104, 40) + ' C ' + nums(110, 24, 132, 18, 152, 20) + ' C ' + nums(128, 26, 116, 40, 114, 50) + ' Z', { fill: '#000000', 'fill-opacity': 0.12 }),
          path('M ' + nums(178, 15) + ' C ' + nums(196, 13, 214, 17, 224, 25), { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.35, 'stroke-width': 3, 'stroke-linecap': 'round' }),
          path(bandLine, { fill: 'none', stroke: A.darken(red, 0.3), 'stroke-width': 4.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
          path('M ' + nums(166, 11) + ' q ' + nums(1, -7, 6, -9), { fill: 'none', stroke: ink, 'stroke-width': 3.2, 'stroke-linecap': 'round' })]));
      }

      if (o.smudge) {        // a swipe of the brush's paint on the near cheek, under the eye
        top.unshift(g({ id: 'paint-smudge' }, [
          path('M ' + nums(198, 257) + ' C ' + nums(203, 249, 218, 247, 227, 251) + ' C ' + nums(232, 254, 230, 260, 224, 260) +
            ' C ' + nums(216, 260, 210, 258, 205, 261) + ' C ' + nums(199, 264, 195, 262, 198, 257) + ' Z', { fill: paint, 'fill-opacity': 0.8 }),
          circle(236, 256, 2.2, { fill: paint, 'fill-opacity': 0.8 })]));
      }
      var holeW = F.W(hx, hy);
      return {
        prop: [g({ id: 'palette-group', transform: F.tf }, kids), brush],
        top: top,
        silhouette: [path(outer + hole, { 'stroke-width': 2.8 }, { transform: F.tf, 'fill-rule': 'evenodd' }),
                     path(handleD, { 'stroke-width': 1.6 }, { transform: 'translate(' + n(butt[0]) + ',' + n(butt[1]) + ') rotate(' + n(deg) + ')' })],
        hands: {
          near: { base: [167, 302], tip: [grip[0] - 1.5, grip[1] - 1], width: 19 },
          far: { base: [holeW[0] + 36, holeW[1] + 3], tip: [holeW[0] - 1, holeW[1]], width: 18.5, flip: true }
        },
        look: [butt[0] + dir[0] * 104 * L / 118, butt[1] + dir[1] * 104 * L / 118]
      };
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
