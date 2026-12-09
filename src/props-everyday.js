/* Everyday props for the gopher generator: laptop, coffee mug, book. */
(function (root) {
  'use strict';
  var A = root.GopherGen || require('./engine.js');
  var n = A.n, nums = A.nums, g = A.g, path = A.path, circle = A.circle, ellipse = A.ellipse, rect = A.rect;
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

  // ---------------------------------------------------------------- coffee mug
  A.addProp({
    id: 'coffee-mug', name: 'Coffee mug', group: 'Everyday', article: 'a',
    controls: [A.ctl.colour('Mug colour', ['#f3efe6', '#d9483b', '#f2c53d', '#3fa68c', '#46566b', '#f2a7b5']),
               A.ctl.toggle('steam', 'Steam', true), A.ctl.size(85, 115), A.ctl.tilt(0, -10, 10)],
    build: function (o) {
      var s = 1.16 * o.size / 100, F = A.frame(220, 338, -o.tilt, s), k = F.k;
      var c = o.colour, ink = A.inkOf(c), kids = [];
      var handleD = 'M ' + k(-23, -13) + ' C ' + k(-52, -18, -52, 20, -21, 15);
      kids.push(A.tube(handleD, c, 6.4, ink, 'handle'));
      var bodyD = 'M ' + k(-27, -26) + ' L ' + k(-22.5, 25) + ' Q ' + k(0, 34, 22.5, 25) + ' L ' + k(27, -26) + ' Z';
      kids.push(path(bodyD, { fill: c, stroke: ink, 'stroke-width': 3.2, 'stroke-linejoin': 'round' }, { id: 'body' }));
      kids.push(path('M ' + k(-27, -26) + ' L ' + k(-22.5, 25) + ' Q ' + k(-16, 28.2, -9, 29.4) + ' L ' + k(-12.5, -26) + ' Z', { fill: '#000000', 'fill-opacity': 0.1 }, { id: 'body-shade' }));
      kids.push(path('M ' + k(16, -15) + ' L ' + k(14.2, 19), { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.4, 'stroke-width': 3.2, 'stroke-linecap': 'round' }, { id: 'body-glint' }));
      kids.push(ellipse(0, -26 * s, 27 * s, 7.4 * s, { fill: A.lighten(c, 0.3), stroke: ink, 'stroke-width': 3.2 }, { id: 'rim' }));
      kids.push(ellipse(0, -25.2 * s, 21.4 * s, 4.7 * s, { fill: '#5b3a24' }, { id: 'coffee' }));
      kids.push(path('M ' + k(-13, -25.6) + ' Q ' + k(-4, -22.6, 8, -23.4), { fill: 'none', stroke: '#8a6142', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, { id: 'coffee-glint' }));
      if (o.steam) {
        kids.push(g({ id: 'steam', style: { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.85, 'stroke-width': 3.8, 'stroke-linecap': 'round' } }, [
          path('M ' + k(-8, -39) + ' C ' + k(-15, -47, -1, -52, -8, -62), null),
          path('M ' + k(8, -42) + ' C ' + k(1, -50, 15, -56, 8, -67), null)]));
      }
      var tip = F.W(-39, 3);
      return {
        prop: [g({ id: 'coffee-mug', transform: F.tf }, kids)],
        silhouette: [path(bodyD, { 'stroke-width': 3.2 }, { transform: F.tf }), ellipse(0, -26 * s, 27 * s, 7.4 * s, { 'stroke-width': 3.2 }, { transform: F.tf }),
                     path(handleD, { fill: 'none', 'stroke-width': 9.2 }, { transform: F.tf })],
        hands: { near: { base: [tip[0] - 35, tip[1] - 13], tip: tip, width: 19.5 }, far: 'rest' },
        look: F.W(0, -28)
      };
    }
  });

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
