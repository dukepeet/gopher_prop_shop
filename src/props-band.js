/* Band props for the gopher generator: snare drum with sticks, keyboard on a stand, handheld microphone. */
(function (root) {
  'use strict';
  var A = root.GopherGen || require('./engine.js');
  var n = A.n, nums = A.nums, g = A.g, path = A.path, circle = A.circle, ellipse = A.ellipse, rect = A.rect;

  var METAL = '#c4cbd2', METAL_INK = '#5c6670', DARK = '#3b4048', DARK_INK = '#1f2226', SLATE = '#394655';

  /** a music note, in the gopher's outline colour unless told otherwise: a quaver, or two beamed */
  function musicNote(x, y, sc, deg, beamed, colour) {
    var ink = colour || SLATE;
    var parts = [ellipse(0, 0, 6, 4.3, { fill: ink }, { transform: 'rotate(-22)' }),
                 path('M 5.2 -1.6 V -24', { fill: 'none', stroke: ink, 'stroke-width': 2.4, 'stroke-linecap': 'round' })];
    if (beamed) {
      parts.push(ellipse(16, -4, 6, 4.3, { fill: ink }, { transform: 'rotate(-22 16 -4)' }),
                 path('M 21.2 -5.6 V -28', { fill: 'none', stroke: ink, 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
                 path('M 5.2 -24 L 21.2 -28 L 21.2 -23 L 5.2 -19 Z', { fill: ink, stroke: ink, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }));
    } else {
      parts.push(path('M 5.2 -24 C 12 -20 14 -14 10 -8', { fill: 'none', stroke: ink, 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
    }
    return g({ transform: 'translate(' + n(x) + ',' + n(y) + ') rotate(' + n(deg) + ') scale(' + n(sc) + ')' }, parts);
  }
  A.musicNote = musicNote;

  // ---------------------------------------------------------------- snare drum
  function stick(id, butt, tip) {
    var dx = tip[0] - butt[0], dy = tip[1] - butt[1], L = Math.hypot(dx, dy), deg = Math.atan2(dy, dx) * 180 / Math.PI;
    var d = 'M 1.5 -2.7 L ' + nums(L * 0.78, -2.3) + ' L ' + nums(L * 0.93, -1.25) + ' L ' + nums(L * 0.93, 1.25) +
      ' L ' + nums(L * 0.78, 2.3) + ' L 1.5 2.7 Q -1.2 2.7 -1.2 0 Q -1.2 -2.7 1.5 -2.7 Z';
    return g({ id: id, transform: 'translate(' + n(butt[0]) + ',' + n(butt[1]) + ') rotate(' + n(deg) + ')' }, [
      path(d, { fill: '#edd3a1', stroke: '#6a4831', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
      ellipse(L * 0.955, 0, 4.4, 2.9, { fill: '#edd3a1', stroke: '#6a4831', 'stroke-width': 1.5 })]);
  }

  A.addProp({
    id: 'snare-drum', name: 'Snare drum', group: 'Band', article: 'a', face: { mood: 'focused' },
    controls: [A.ctl.colour('Shell colour', ['#d9483b', '#f2c53d', '#35393f', '#f3efe6', '#3fa68c', '#e58e3c']), A.ctl.size(85, 115)],
    build: function (o) {
      var s = o.size / 100, F = A.frame(214, 378, 0, s), k = F.k;
      var rx = 62, ry = 18, H = 44, shell = o.colour, ink = A.inkOf(shell);
      var kids = [];
      // stand: basket arms, post and tripod, all behind the drum
      kids.push(A.tube('M ' + k(-36, H + 6) + ' L ' + k(0, H + 30) + ' L ' + k(36, H + 6), METAL, 4.2, METAL_INK, 'stand-basket'));
      kids.push(A.tube('M ' + k(0, H + 24) + ' L ' + k(0, H + 76), METAL, 6, METAL_INK, 'stand-post'));
      kids.push(A.tube('M ' + k(-44, H + 104) + ' L ' + k(0, H + 70) + ' L ' + k(44, H + 102), METAL, 4.6, METAL_INK, 'stand-legs'));
      kids.push(A.tube('M ' + k(0, H + 70) + ' L ' + k(6, H + 110), METAL, 4.6, METAL_INK, 'stand-leg-front'));
      [[-44, H + 104], [44, H + 102], [6, H + 110]].forEach(function (p, i) {
        kids.push(ellipse(p[0] * s, (p[1] + 1.5) * s, 6.2 * s, 3.4 * s, { fill: DARK, stroke: DARK_INK, 'stroke-width': 1.4 }, { id: 'stand-foot-' + (i + 1) }));
      });
      // shell with a shaded left side and one glint
      var shellD = 'M ' + k(-rx, 0) + ' V ' + k(H) + ' A ' + k(rx, ry) + ' 0 0 0 ' + k(rx, H) + ' V 0 Z';
      kids.push(path(shellD, { fill: shell, stroke: ink, 'stroke-width': 3.4, 'stroke-linejoin': 'round' }, { id: 'shell' }));
      var xs = -0.42 * rx, ys = H + ry * Math.sqrt(1 - 0.42 * 0.42);
      kids.push(path('M ' + k(-rx, 0) + ' V ' + k(H) + ' A ' + k(rx, ry) + ' 0 0 0 ' + k(xs, ys) + ' V 0 Z', { fill: '#000000', 'fill-opacity': 0.1 }, { id: 'shell-shade' }));
      kids.push(path('M ' + k(0.56 * rx, 12) + ' V ' + k(H + 4), { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.32, 'stroke-width': 4.5, 'stroke-linecap': 'round' }, { id: 'shell-glint' }));
      // bottom hoop, tension rods, lugs
      kids.push(A.tube('M ' + k(-rx, H - 2.5) + ' A ' + k(rx, ry) + ' 0 0 0 ' + k(rx, H - 2.5), METAL, 4.2, METAL_INK, 'hoop-bottom'));
      var rods = [], lugs = [];
      [-64, -32, 0, 32, 64].forEach(function (a) {
        var x = rx * Math.sin(a * Math.PI / 180), c = ry * Math.cos(a * Math.PI / 180);
        rods.push(path('M ' + k(x, c + 3) + ' V ' + k(H + c - 4), null));
        lugs.push(rect((x - 3.3) * s, (H / 2 + c - 6.5) * s, 6.6 * s, 13 * s, 2 * s, null));
      });
      kids.push(g({ id: 'tension-rods', style: { fill: 'none', stroke: METAL_INK, 'stroke-width': 1.4 } }, rods));
      kids.push(g({ id: 'lugs', style: { fill: METAL, stroke: METAL_INK, 'stroke-width': 1.3 } }, lugs));
      // top hoop and batter head
      kids.push(ellipse(0, 0, (rx + 1.6) * s, (ry + 1.6) * s, { fill: METAL, stroke: METAL_INK, 'stroke-width': 1.8 }, { id: 'hoop-top' }));
      kids.push(ellipse(0, -0.5 * s, (rx - 3.6) * s, (ry - 2.6) * s, { fill: '#f6f1e4', stroke: '#b3ab9a', 'stroke-width': 1 }, { id: 'head' }));
      kids.push(ellipse(-2 * s, 0, 17 * s, 4.6 * s, { fill: '#000000', 'fill-opacity': 0.05 }, { id: 'head-wear' }));

      // sticks run from the hands to the head; they are drawn in world coordinates
      var nearGrip = [163, 317], farGrip = [293, 316];
      var nearTip = F.W(-11, -3), farTip = F.W(13, -1.5);
      function buttOf(grip, tip) { return [grip[0] + (grip[0] - tip[0]) * 0.42, grip[1] + (grip[1] - tip[1]) * 0.42]; }
      var sticks = [stick('stick-far', buttOf(farGrip, farTip), farTip), stick('stick-near', buttOf(nearGrip, nearTip), nearTip)];

      return {
        prop: [g({ id: 'snare-drum', transform: F.tf }, kids)].concat(sticks),
        silhouette: [
          path(shellD, { 'stroke-width': 3.4 }, { transform: F.tf }),
          ellipse(0, 0, (rx + 1.6) * s, (ry + 1.6) * s, { 'stroke-width': 1.8 }, { transform: F.tf })],
        hands: { near: 'rest', far: { base: [farGrip[0] + 33, farGrip[1] + 6], tip: [farGrip[0] - 6, farGrip[1] - 1], width: 18.5, flip: true } },
        look: F.W(0, -2)
      };
    }
  });

  // ---------------------------------------------------------------- keyboard on an X stand
  A.addProp({
    id: 'keyboard', name: 'Keyboard', group: 'Band', article: 'a',
    controls: [A.ctl.colour('Case colour', ['#d9483b', '#35393f', '#f3efe6', '#8a939c', '#f2c53d', '#3fa68c']), A.ctl.toggle('headphones', 'Headphones', true),
               A.ctl.size(85, 112), A.ctl.tilt(8, 0, 14)],
    build: function (o) {
      var s = o.size / 100, F = A.frame(212, 372, -o.tilt, s), k = F.k;
      var W = 114, Dp = 25, SK = 14, tk = Math.tan(SK * Math.PI / 180);
      var c = o.colour, ink = A.inkOf(c);
      var skewTf = F.tf + ' skewX(' + SK + ')';
      // skewed-face point -> world (for the hands)
      function SW(x, y) { return F.W(x + y * tk, y); }
      var kids = [];
      // stand, behind the case
      kids.push(A.tube('M ' + k(-60, 22) + ' L ' + k(58, 116), DARK, 6.2, DARK_INK, 'stand-leg-a'));
      kids.push(A.tube('M ' + k(70, 22) + ' L ' + k(-52, 118), DARK, 6.2, DARK_INK, 'stand-leg-b'));
      kids.push(A.tube('M ' + k(40, 116) + ' L ' + k(76, 116), DARK, 6.2, DARK_INK, 'stand-foot-a'));
      kids.push(A.tube('M ' + k(-70, 118) + ' L ' + k(-34, 118), DARK, 6.2, DARK_INK, 'stand-foot-b'));
      kids.push(circle(4.5 * s, 68.5 * s, 3.4 * s, { fill: METAL, stroke: DARK_INK, 'stroke-width': 1.4 }, { id: 'stand-pivot' }));
      // the face of the case towards us
      var nl = [-W + Dp * tk, Dp], nr = [W + Dp * tk, Dp];
      var frontD = 'M ' + k(nl[0], nl[1]) + ' L ' + k(nr[0], nr[1]) + ' L ' + k(nr[0], nr[1] + 9) + ' L ' + k(nl[0], nl[1] + 9) + ' Z';
      kids.push(path(frontD, { fill: A.darken(c, 0.2), stroke: ink, 'stroke-width': 3.2, 'stroke-linejoin': 'round' }, { id: 'case-front' }));
      // top face, drawn in a skewed frame so plain rectangles become the receding surface
      var top = [];
      var topD = 'M ' + k(-W, -Dp) + ' H ' + k(W) + ' V ' + k(Dp) + ' H ' + k(-W) + ' Z';
      top.push(path(topD, { fill: c, stroke: ink, 'stroke-width': 3.2, 'stroke-linejoin': 'round' }, { id: 'case-top' }));
      var kx0 = -108, kx1 = 108, ky0 = -22, ky1 = 10.5, nk = 22, kw = (kx1 - kx0) / nk;
      top.push(rect(kx0 * s, ky0 * s, (kx1 - kx0) * s, (ky1 - ky0) * s, 1.2 * s, { fill: '#fbfaf5', stroke: SLATE, 'stroke-width': 1.3 }, { id: 'white-keys' }));
      var seps = [], blacks = [];
      for (var j = 0; j < nk - 1; j++) {
        var x = kx1 - (j + 1) * kw;                      // low notes are on our right: the player faces us
        seps.push(path('M ' + k(x, ky0) + ' V ' + k(ky1), null));
        if ([0, 1, 3, 4, 5].indexOf(j % 7) >= 0) blacks.push(rect((x - 2.9) * s, (ky1 - 19.5) * s, 5.8 * s, 19.5 * s, 1 * s, null));
      }
      top.push(g({ id: 'key-gaps', style: { fill: 'none', stroke: '#a3abb5', 'stroke-width': 0.8 } }, seps));
      top.push(g({ id: 'black-keys', style: { fill: '#2f3238' } }, blacks));
      // control panel along the edge nearest us
      var panel = [];
      panel.push(rect(-14 * s, 14.2 * s, 34 * s, 7.6 * s, 1.4 * s, { fill: '#27313d', stroke: DARK_INK, 'stroke-width': 1 }));
      panel.push(path('M ' + k(-9, 18) + ' H ' + k(8), { fill: 'none', stroke: '#96d6ff', 'stroke-width': 1.4, 'stroke-linecap': 'round' }));
      [-78, -66, -54, -42].forEach(function (x) { panel.push(circle(x * s, 18 * s, 2.9 * s, { fill: '#2f3238', stroke: DARK_INK, 'stroke-width': 1 })); });
      [34, 45, 56, 67, 78].forEach(function (x, i) {
        panel.push(rect((x - 3.6) * s, 15.8 * s, 7.2 * s, 4.4 * s, 1 * s, { fill: i === 0 ? '#f2c53d' : '#eef0f2', stroke: DARK_INK, 'stroke-width': 0.9 }));
      });
      top.push(g({ id: 'panel' }, panel));
      top.push(path('M ' + k(-W + 2, -Dp + 2) + ' H ' + k(W - 2), { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.25, 'stroke-width': 1.6 }, { id: 'case-glint' }));

      var nearTip = SW(-60, -12), farTip = SW(42, -12);
      return {
        prop: [g({ id: 'keyboard', transform: F.tf }, kids), g({ id: 'keyboard-top', transform: skewTf }, top)],
        silhouette: [path(topD, { 'stroke-width': 3.2 }, { transform: skewTf }), path(frontD, { 'stroke-width': 3.2 }, { transform: F.tf })],
        hands: {
          near: { base: [nearTip[0] - 13, nearTip[1] - 41], tip: nearTip, width: 19 },
          far: { base: [farTip[0] + 21, farTip[1] - 37], tip: farTip, width: 18.5, flip: true }
        },
        look: SW(-8, -6), headphones: o.headphones
      };
    }
  });

  // ---------------------------------------------------------------- handheld microphone
  A.addProp({
    id: 'microphone', name: 'Microphone', group: 'Band', article: 'a', face: { mood: 'dreamy' },
    controls: [A.ctl.colour('Handle colour', ['#444b55', '#b8bec6', '#c9a227', '#d9483b', '#f3efe6', '#3fa68c']),
               A.ctl.toggle('cable', 'Cable', true), A.ctl.toggle('notes', 'Music notes', true), A.ctl.toggle('headphones', 'Headphones', false),
               A.ctl.size(85, 115), A.ctl.tilt(58, 44, 72, 'Angle')],
    build: function (o) {
      var s = o.size / 100, F = A.frame(282, 264, o.tilt, s), k = F.k;
      var c = o.colour, ink = A.inkOf(c), R = 14.5, kids = [], world = [];
      var a = o.tilt * Math.PI / 180, dir = [Math.cos(a), Math.sin(a)];
      if (o.cable) {
        var E = F.W(91, 0), Z = [E[0] + 96, 477];
        world.push(path('M ' + nums(E[0], E[1]) + ' C ' + nums(E[0] + dir[0] * 34, E[1] + dir[1] * 34, Z[0] - 62, Z[1] + 4, Z[0], Z[1]),
          { fill: 'none', stroke: DARK, 'stroke-width': 3.6, 'stroke-linecap': 'round' }, { id: 'microphone-cable' }));
      }
      var handleD = 'M ' + k(14, -7.6) + ' L ' + k(87, -5.7) + ' Q ' + k(92.5, -5.4, 92.5, 0) + ' Q ' + k(92.5, 5.4, 87, 5.7) + ' L ' + k(14, 7.6) + ' Z';
      kids.push(path(handleD, { fill: c, stroke: ink, 'stroke-width': 2.8, 'stroke-linejoin': 'round' }, { id: 'handle' }));
      kids.push(path('M ' + k(24, -4) + ' L ' + k(84, -2.8), { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.22, 'stroke-width': 1.8, 'stroke-linecap': 'round' }, { id: 'handle-glint' }));
      kids.push(rect(40 * s, -2.3 * s, 11 * s, 4.6 * s, 1.6 * s, { fill: A.lighten(c, 0.35), stroke: ink, 'stroke-width': 1 }, { id: 'switch' }));
      kids.push(rect(9 * s, -9.4 * s, 8.5 * s, 18.8 * s, 2.2 * s, { fill: METAL, stroke: METAL_INK, 'stroke-width': 1.8 }, { id: 'collar' }));
      // grille: lit ball, shaded lower-left, a few mesh lines
      kids.push(circle(0, 0, R * s, { fill: '#d6dbe1', stroke: METAL_INK, 'stroke-width': 2.8 }, { id: 'grille' }));
      // shade sits on the screen-lower-left of the ball whatever the mic's angle: screen direction (-0.55, 0.83) in local axes
      var la = Math.atan2(0.83 * Math.cos(a) + 0.55 * Math.sin(a), -0.55 * Math.cos(a) + 0.83 * Math.sin(a));
      var r1 = (R - 1.4) * s, p0 = [r1 * Math.cos(la - 1.25), r1 * Math.sin(la - 1.25)], p1 = [r1 * Math.cos(la + 1.25), r1 * Math.sin(la + 1.25)];
      kids.push(path('M ' + nums(p0[0], p0[1]) + ' A ' + nums(r1, r1) + ' 0 0 1 ' + nums(p1[0], p1[1]) + ' A ' + nums(r1 * 1.5, r1 * 1.5) + ' 0 0 0 ' + nums(p0[0], p0[1]) + ' Z',
        { fill: '#000000', 'fill-opacity': 0.13 }, { id: 'grille-shade' }));
      var mesh = [];
      [-8, -2.5, 3, 8.5].forEach(function (x) {
        var h = Math.sqrt(R * R - x * x) - 1.6;
        mesh.push(path('M ' + k(x, -h) + ' Q ' + k(x + 3.4, 0, x, h), null));
      });
      [-6.5, 0, 6.5].forEach(function (y) {
        var w = Math.sqrt(R * R - y * y) - 1.6;
        mesh.push(path('M ' + k(-w, y) + ' Q ' + k(0, y + (y === 0 ? 0 : (y > 0 ? 1.6 : -1.6)), w, y), null));
      });
      kids.push(g({ id: 'grille-mesh', style: { fill: 'none', stroke: METAL_INK, 'stroke-opacity': 0.5, 'stroke-width': 1 } }, mesh));
      kids.push(path('M ' + k(13.2, -8.4) + ' V ' + k(8.4), { fill: 'none', stroke: METAL_INK, 'stroke-opacity': 0.6, 'stroke-width': 1.1 }, { id: 'collar-band' }));

      // far hand wraps the handle from the gopher's right edge, at right angles to it
      if (o.notes) {        // two notes rising from the grille, in the gopher's outline colour
        var g0 = F.W(-8, -22);
        // they float off to the right, clear of the face
        world.push(g({ id: 'music-notes' }, [musicNote(g0[0] + 104, g0[1] + 18, 1.25, 12, false), musicNote(g0[0] + 128, g0[1] - 34, 1.15, -6, true)]));
      }
      var G = F.W(55, 0), nx = Math.sin(a), ny = -Math.cos(a);     // unit normal pointing screen upper-right
      return {
        prop: world.concat([g({ id: 'microphone', transform: F.tf }, kids)]),
        silhouette: [path(handleD, { 'stroke-width': 2.8 }, { transform: F.tf }), circle(0, 0, R * s, { 'stroke-width': 2.8 }, { transform: F.tf })],
        hands: { near: 'rest', far: { base: [G[0] + nx * 29, G[1] + ny * 29], tip: [G[0] - nx * 8.5, G[1] - ny * 8.5], width: 18.5, flip: true } },
        look: F.W(0, 0), headphones: o.headphones
      };
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* A patchable semi-modular synth on a stand: five modules of sliders, knobs and jacks, patch cables, optional LEDs. */
(function (root) {
  'use strict';
  var A = root.GopherGen || require('./engine.js');
  var n = A.n, nums = A.nums, g = A.g, path = A.path, circle = A.circle, ellipse = A.ellipse, rect = A.rect;
  var DARK = '#3b4048', DARK_INK = '#1f2226', METAL = '#c4cbd2', METAL_INK = '#5c6670';
  var CABLES = ['#d9483b', '#f2c53d', '#3b82c4', '#3fa68c'];

  A.addProp({
    id: 'patch-synth', name: 'Patch synth', titleName: 'patchable synth', group: 'Band', article: 'a', face: { mood: 'focused' },
    controls: [A.ctl.colour('Panel colour', ['#3a4150', '#d6dadf', '#efe7d6', '#26282c', '#4f6f9a', '#e58e3c']),
               A.ctl.toggle('cables', 'Patch cables', true), A.ctl.toggle('lights', 'Lights', true), A.ctl.toggle('headphones', 'Headphones', true),
               A.ctl.size(88, 108), A.ctl.tilt(0, -6, 6)],
    build: function (o) {
      var s = o.size / 100, F = A.frame(212, 352, -o.tilt, s), k = F.k;
      var panel = o.colour, pInk = A.inkOf(panel), dark = A.luma(panel) < 0.45;
      var label = dark ? '#e9edf2' : '#2b2f36', slot = dark ? '#15181c' : '#3a3f47', line = dark ? '#596273' : '#a9b0b9';
      var WOOD = '#9a6a43', WOOD_INK = '#573c28';
      var W = 104, H = 50, M = 5, mw = 2 * W / M;
      var kids = [], cablesUnder = [], cablesOver = [];

      // ---- stand, behind the case
      kids.push(A.tube('M ' + k(-70, 46) + ' L ' + k(62, 126), DARK, 6.2, DARK_INK, 'stand-leg-a'));
      kids.push(A.tube('M ' + k(70, 46) + ' L ' + k(-62, 126), DARK, 6.2, DARK_INK, 'stand-leg-b'));
      kids.push(A.tube('M ' + k(44, 126) + ' L ' + k(80, 126), DARK, 6.2, DARK_INK, 'stand-foot-a'));
      kids.push(A.tube('M ' + k(-80, 126) + ' L ' + k(-44, 126), DARK, 6.2, DARK_INK, 'stand-foot-b'));
      kids.push(circle(0, 86 * s, 3.4 * s, { fill: METAL, stroke: DARK_INK, 'stroke-width': 1.4 }, { id: 'stand-pivot' }));

      // ---- case: wooden end cheeks and the panel between them
      [-1, 1].forEach(function (side) {
        var x0 = side < 0 ? -W - 12 : W - 1;
        kids.push(rect(x0 * s, (-H - 4) * s, 13 * s, (2 * H + 8) * s, 4 * s, { fill: WOOD, stroke: WOOD_INK, 'stroke-width': 3, 'stroke-linejoin': 'round' }, { id: 'cheek-' + (side < 0 ? 'left' : 'right') }));
        kids.push(path('M ' + k(x0 + 4.5, -H + 2) + ' C ' + k(x0 + 7, -H + 30, x0 + 3, H - 30, x0 + 6, H), { fill: 'none', stroke: WOOD_INK, 'stroke-opacity': 0.35, 'stroke-width': 1.2 }));
      });
      var panelD = 'M ' + k(-W, -H) + ' H ' + k(W) + ' V ' + k(H) + ' H ' + k(-W) + ' Z';
      kids.push(path(panelD, { fill: panel, stroke: pInk, 'stroke-width': 3, 'stroke-linejoin': 'round' }, { id: 'panel' }));
      kids.push(path('M ' + k(-W + 2, -H + 2.5) + ' H ' + k(W - 2), { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.18, 'stroke-width': 2 }, { id: 'panel-glint' }));

      // ---- modules
      var jacks = [], mods = [];
      var layout = [   // per module: slider positions (0 low .. 1 high), knob count
        { sl: [0.62, 0.35, 0.8], kn: 1 }, { sl: [0.45, 0.7, 0.25], kn: 1 }, { sl: [0.55, 0.3], kn: 2 },
        { sl: [0.75, 0.4, 0.6], kn: 1 }, { sl: [0.2, 0.5, 0.85, 0.35], kn: 0 }];
      layout.forEach(function (mod, m) {
        var x0 = -W + m * mw, cx = x0 + mw / 2, parts = [];
        if (m) parts.push(path('M ' + k(x0, -H + 3) + ' V ' + k(H - 3), { fill: 'none', stroke: line, 'stroke-width': 1.2 }));
        // label: a bar standing in for the module's name, and tick marks for the scale
        parts.push(path('M ' + k(x0 + 6, -H + 6.5) + ' H ' + k(x0 + 6 + mw * 0.42), { fill: 'none', stroke: label, 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
        if (o.lights) {
          parts.push(circle((x0 + mw - 7) * s, (-H + 6.5) * s, 4.2 * s, { fill: '#ff6b57', 'fill-opacity': 0.3 }));
          parts.push(circle((x0 + mw - 7) * s, (-H + 6.5) * s, 2 * s, { fill: m === 2 ? '#7cf29a' : '#ff6b57', stroke: '#7a2018', 'stroke-width': 0.6 }));
        } else {
          parts.push(circle((x0 + mw - 7) * s, (-H + 6.5) * s, 2 * s, { fill: '#5a2a26', stroke: '#2a1513', 'stroke-width': 0.6 }));
        }
        var nsl = mod.sl.length, gap = (mw - 10) / nsl;
        mod.sl.forEach(function (v, j) {
          var x = x0 + 5 + gap * (j + 0.5), y0 = -H + 15, y1 = -4, y = y1 - (y1 - y0) * v;
          parts.push(path('M ' + k(x, y0) + ' V ' + k(y1), { fill: 'none', stroke: slot, 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
          [y0 + 3, (y0 + y1) / 2, y1 - 3].forEach(function (ty) {
            parts.push(path('M ' + k(x + 3.2, ty) + ' H ' + k(x + 5), { fill: 'none', stroke: label, 'stroke-opacity': 0.55, 'stroke-width': 0.9 }));
          });
          parts.push(rect((x - 3.8) * s, (y - 2.4) * s, 7.6 * s, 4.8 * s, 1.2 * s, { fill: '#f3f0e8', stroke: '#2b2f36', 'stroke-width': 1.1 }));
          parts.push(path('M ' + k(x - 3.8, y) + ' H ' + k(x + 3.8), { fill: 'none', stroke: '#2b2f36', 'stroke-width': 0.9 }));
          if (m === 3 && j === 1) mods.grab = [x, y];
          if (m === 0 && j === 1) mods.near = [x, y];
        });
        for (var q = 0; q < mod.kn; q++) {
          var kx = mod.kn === 1 ? cx : x0 + mw * (0.3 + 0.4 * q), ky = 11, ang = (m * 47 + q * 80) % 270 - 135;
          var a = (ang - 90) * Math.PI / 180;
          parts.push(circle(kx * s, ky * s, 5.4 * s, { fill: '#2b2f36', stroke: DARK_INK, 'stroke-width': 1.2 }));
          parts.push(circle(kx * s, ky * s, 3.6 * s, { fill: '#454b55' }));
          parts.push(path('M ' + k(kx, ky) + ' L ' + k(kx + 4.6 * Math.cos(a), ky + 4.6 * Math.sin(a)), { fill: 'none', stroke: '#f3f0e8', 'stroke-width': 1.3, 'stroke-linecap': 'round' }));
        }
        // jacks: two rows of three
        for (var r = 0; r < 2; r++) {
          for (var c = 0; c < 3; c++) {
            var jx = x0 + mw * (0.22 + 0.28 * c), jy = 26 + r * 12.5;
            jacks.push([jx, jy]);
            parts.push(circle(jx * s, jy * s, 3.5 * s, { fill: METAL, stroke: METAL_INK, 'stroke-width': 1 }));
            parts.push(circle(jx * s, jy * s, 1.6 * s, { fill: '#111214' }));
          }
        }
        kids.push(g({ id: 'module-' + (m + 1) }, parts));
      });
      function J(m, r, c) { return jacks[m * 6 + r * 3 + c]; }

      // ---- patch cables: each droops between two jacks; plugs at the ends
      function plug(p, col) {
        return g(null, [circle(p[0] * s, p[1] * s, 3.4 * s, { fill: col, stroke: A.inkOf(col), 'stroke-width': 1.2 }),
                        circle(p[0] * s, p[1] * s, 1.4 * s, { fill: A.darken(col, 0.4) })]);
      }
      if (o.cables) {
        [[J(0, 0, 2), J(2, 1, 0), 30, 0], [J(1, 1, 1), J(3, 0, 2), 24, 1], [J(3, 1, 0), J(4, 0, 1), 18, 2]].forEach(function (cb, i) {
          var a = cb[0], b = cb[1], col = CABLES[cb[3]];
          var d = 'M ' + k(a[0], a[1]) + ' C ' + k(a[0] + 4, a[1] + cb[2], b[0] - 4, b[1] + cb[2], b[0], b[1]);
          cablesOver.push(A.tube(d, col, 2.6, A.inkOf(col), 'cable-' + (i + 1)), plug(a, col), plug(b, col));
        });
      }
      kids.push(g({ id: 'patch-cables' }, cablesOver));

      // ---- the cable being patched: plugged in at one end, held in the near hand at the other (world coordinates)
      var held = [];
      var hand = [131, 286], from = F.W(J(1, 0, 0)[0], J(1, 0, 0)[1]);
      if (o.cables) {
        var col = CABLES[3];
        held.push(A.tube('M ' + nums(from[0], from[1]) + ' C ' + nums(from[0] + 6, from[1] + 28, hand[0] + 44, hand[1] + 44, hand[0] + 10, hand[1] + 5),
          col, 2.6, A.inkOf(col), 'cable-held'));
        held.push(g({ transform: 'translate(' + n(from[0]) + ',' + n(from[1]) + ') rotate(' + n(-o.tilt) + ')' }, [plug([0, 0], col)]));
        // the free plug pokes out of the fist, tip down and to the left
        held.push(g({ id: 'held-plug', transform: 'translate(' + n(hand[0] - 5) + ',' + n(hand[1] + 6) + ') rotate(-135)' }, [
          rect(-2.9, -1, 5.8, 14, 1.4, { fill: col, stroke: A.inkOf(col), 'stroke-width': 1.2 }),
          rect(-1.5, -9, 3, 8.5, 1, { fill: METAL, stroke: METAL_INK, 'stroke-width': 0.9 }),
          path('M -1.5 -5 H 1.5', { fill: 'none', stroke: METAL_INK, 'stroke-width': 0.8 })]));
      }

      var grab = F.W(mods.grab[0], mods.grab[1]), nearCap = F.W(mods.near[0], mods.near[1]);
      // with no cable to hold, the near hand reaches over the top and nudges a slider instead
      var nearPose = o.cables ? { base: [hand[0] + 34, hand[1] - 15], tip: [hand[0] - 2, hand[1] + 2], width: 19 }
                              : { base: [nearCap[0] - 16, nearCap[1] - 37], tip: [nearCap[0] - 1, nearCap[1] + 1], width: 19 };
      return {
        prop: [g({ id: 'patch-synth', transform: F.tf }, kids)].concat(held),
        silhouette: [path(panelD, { 'stroke-width': 3 }, { transform: F.tf }),
                     rect((-W - 12) * s, (-H - 4) * s, (2 * W + 24) * s, (2 * H + 8) * s, 4 * s, { 'stroke-width': 3 }, { transform: F.tf })],
        hands: {
          near: nearPose,
          far: { base: [grab[0] + 22, grab[1] - 36], tip: [grab[0] + 1, grab[1] + 1], width: 18.5, flip: true }
        },
        look: o.cables ? [hand[0] + 6, hand[1] + 30] : nearCap, headphones: o.headphones
      };
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
