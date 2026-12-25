/* Space props for the gopher generator: a space suit, worn. A chunky, toy-like design of its own: no agency's or
 * game's suit, badge or flag. */
(function (root) {
  'use strict';
  var A = root.GopherGen || require('./engine.js');
  var nums = A.nums, el = A.el, g = A.g, path = A.path, circle = A.circle, ellipse = A.ellipse, rect = A.rect;
  var INK = '#394655', METAL = '#c4cbd2', DARK = '#3b4350', GLOVE = '#5b6675';

  // The suit follows the standing gopher's outline a few units out, from the neck ring down.
  var RING = { cx: 212, cy: 262, rx: 176, ry: 23, band: 19 };
  var DOME = { rx: 234, ry: 178, cy: 146 };
  var BODY = 'M 61 262 C 63 294 51 316 51 350 C 51 394 66 424 104 448 C 132 465 162 472 192 472 C 238 472 280 452 308 424' +
    ' C 342 390 355 350 361 316 C 366 290 368 274 368 262 Q 212 306 61 262 Z';

  function ink(d, w, attrs) { return path(d, { fill: 'none', stroke: INK, 'stroke-width': w || 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, attrs); }
  function shape(d, fill, w, attrs) { return path(d, { fill: fill, stroke: INK, 'stroke-width': w || 4, 'stroke-linejoin': 'round' }, attrs); }
  function shine(d, w, o) { return path(d, { fill: 'none', stroke: '#ffffff', 'stroke-opacity': o || 0.6, 'stroke-width': w || 3, 'stroke-linecap': 'round' }); }

  /** a padded sleeve along d, with anything in kids (its cuff) on top */
  function sleeve(d, colour, w, id, kids) {
    var line = function (c, sw) { return path(d, { fill: 'none', stroke: c, 'stroke-width': sw, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); };
    return g({ id: id }, [line(INK, w + 8), line(colour, w)].concat(kids || []));
  }
  /** a ring round a sleeve at p, across the direction deg */
  function cuff(p, deg, w, colour) {
    return rect(-5.5, -w / 2 - 3, 11, w + 6, 4, { fill: colour, stroke: INK, 'stroke-width': 3.4 }, { transform: at(p, deg) });
  }
  function at(p, deg, s) { return 'translate(' + nums(p[0], p[1]).replace(' ', ',') + ') rotate(' + nums(deg || 0) + ')' + (s ? ' scale(' + s + ')' : ''); }

  // gloves, drawn with the wrist at (0, 0) and the hand towards +x
  var GLOVES = {
    // a fist with the thumb up
    thumb: function () {
      return [shape('M 12 -13 C 9 -24 9 -33 15 -37 C 21 -40 27 -35 26 -27 L 25 -12 Z', GLOVE, 3.6),
        shape('M 1 -13 C 10 -18 27 -18 34 -13 C 40 -8 40 9 34 14 C 26 19 9 18 1 13 Z', GLOVE, 3.6),
        ink('M 36 -5 H 25 M 37.5 3 H 25', 2.2), shine('M 15.5 -31 C 17 -33 19 -33 20.5 -32', 2.4, 0.35)];
    },
    // a fist round a pole that runs across it
    grip: function () {
      return [shape('M 1 -13 C 9 -20 27 -21 34 -15 C 40 -9 40 10 34 16 C 26 21 9 19 1 13 Z', GLOVE, 3.6),
        ink('M 38 -7 H 24 M 38.6 1 H 24 M 37.6 9 H 24', 2.2), shine('M 9 -11 C 13 -13.5 18 -14 22 -13.5', 2.4, 0.35)];
    },
    // an open mitten
    open: function () {
      return [shape('M 9 -11 C 8 -22 13 -30 19 -29 C 26 -28 26 -19 24 -11 Z', GLOVE, 3.6),
        shape('M 1 -12 C 12 -18 32 -17 40 -9 C 46 -3 45 8 37 12 C 26 17 10 16 1 12 Z', GLOVE, 3.6),
        shine('M 12 -10 C 20 -12.5 28 -11.5 33 -8', 2.4, 0.35)];
    }
  };
  function glove(kind, p, deg, mirror) {
    return g({ transform: at(p, deg) + (mirror ? ' scale(1,-1)' : '') }, GLOVES[kind]());
  }

  function boot(cx, y, w, suit, trim, id) {
    var h = w / 2, d = 'M ' + nums(cx - h * 0.66, y - 66) + ' L ' + nums(cx - h * 0.72, y - 22) + ' C ' + nums(cx - h * 1.05, y - 18, cx - h * 1.1, y - 4, cx - h, y) +
      ' H ' + nums(cx + h * 1.12) + ' C ' + nums(cx + h * 1.24, y - 12, cx + h * 1.02, y - 21, cx + h * 0.72, y - 23) + ' L ' + nums(cx + h * 0.66, y - 66) + ' Z';
    return g({ id: id }, [shape(d, suit, 4),
      path('M ' + nums(cx - h * 0.72, y - 24) + ' H ' + nums(cx + h * 0.72), { fill: 'none', stroke: trim, 'stroke-width': 7 }),
      ink('M ' + nums(cx - h * 0.72, y - 28) + ' H ' + nums(cx + h * 0.72) + ' M ' + nums(cx - h * 0.74, y - 20) + ' H ' + nums(cx + h * 0.74), 2),
      rect(cx - h * 1.12, y - 3, w * 1.18, 9, 4, { fill: DARK, stroke: INK, 'stroke-width': 3 })]);
  }

  /** the life-support pack behind the gopher: one box, so both ends that show share its edges and nozzles.
   * A little more of it shows on the left, as the gopher is turned to the right. */
  function pack(suit, flying) {
    var kids = [], shell = A.mix(suit, '#8f9aa6', 0.45);
    function nozzle(x, y, w) {
      if (flying) {
        kids.push(path('M ' + nums(x - w * 0.8, y + 12) + ' C ' + nums(x - w * 1.5, y + 44, x - w * 0.5, y + 66, x, y + 100) + ' C ' + nums(x + w * 0.5, y + 66, x + w * 1.5, y + 44, x + w * 0.8, y + 12) + ' Z',
          { fill: '#ffb02e', stroke: '#e0641c', 'stroke-width': 3, 'stroke-linejoin': 'round' }));
        kids.push(path('M ' + nums(x - w * 0.45, y + 12) + ' C ' + nums(x - w * 0.8, y + 36, x - w * 0.25, y + 48, x, y + 70) + ' C ' + nums(x + w * 0.25, y + 48, x + w * 0.8, y + 36, x + w * 0.45, y + 12) + ' Z', { fill: '#fff3b8' }));
      }
      kids.push(shape('M ' + nums(x - w * 0.55, y - 6) + ' L ' + nums(x + w * 0.55, y - 6) + ' L ' + nums(x + w, y + 14) + ' L ' + nums(x - w, y + 14) + ' Z', '#6c7683', 3.4));
    }
    var x0 = -2, x1 = 404, y0 = 278, y1 = 426;
    nozzle(x0 + 27, y1 + 4, 14);
    nozzle(x1 - 23, y1 + 4, 14);
    // small attitude thrusters, the same pair on each side
    [y0 + 34, y1 - 50].forEach(function (y) {
      [[x0, -1], [x1, 1]].forEach(function (e) {
        kids.push(shape('M ' + nums(e[0], y - 5) + ' L ' + nums(e[0] + e[1] * 12, y - 9) + ' V ' + nums(y + 9) + ' L ' + nums(e[0], y + 5) + ' Z', '#6c7683', 3));
      });
    });
    kids.push(rect(x0, y0, x1 - x0, y1 - y0, 20, { fill: shell, stroke: INK, 'stroke-width': 4 }, { id: 'pack' }));
    // a darker base, in the shell's own colour: a stripe in the trim colour reads as a piece of the belt
    var seam = y1 - 32, c = 18;
    kids.push(path('M ' + nums(x0 + 2, seam) + ' H ' + nums(x1 - 2) + ' V ' + nums(y1 - 2 - c) + ' Q ' + nums(x1 - 2, y1 - 2, x1 - 2 - c, y1 - 2) + ' H ' + nums(x0 + 2 + c) + ' Q ' + nums(x0 + 2, y1 - 2, x0 + 2, y1 - 2 - c) + ' Z',
      { fill: A.darken(shell, 0.2) }), ink('M ' + nums(x0 + 2, seam) + ' H ' + nums(x1 - 2), 2.4));
    kids.push(shine('M 14 290 H 34', 4, 0.7));
    return g({ id: 'life-support' }, kids);
  }

  /** a ringed planet, for the flag */
  function planet(cx, cy, r, colour, line) {
    var ring = function (sweep) { return 'M ' + nums(-r * 1.75, 0) + ' A ' + nums(r * 1.75, r * 0.5) + ' 0 0 ' + sweep + ' ' + nums(r * 1.75, 0); };
    var st = { fill: 'none', stroke: line, 'stroke-width': Math.max(1.4, r * 0.24), 'stroke-linecap': 'round' };
    return g({ transform: at([cx, cy], -18) }, [path(ring(1), st), circle(0, 0, r, { fill: colour }), path(ring(0), st)]);
  }

  function moon() {
    var kids = [shape('M -34 536 C -46 526 -40 514 -20 508 C 40 488 110 490 170 482 C 250 472 330 482 400 480 C 480 478 560 494 606 508 C 630 516 634 530 616 540 C 540 562 420 566 296 566 C 160 566 30 562 -34 536 Z', '#c9ccd1', 4)];
    [[48, 524, 32, 8], [372, 508, 26, 6], [232, 542, 24, 5.5], [548, 522, 24, 6], [446, 544, 16, 4]].forEach(function (c) {
      kids.push(ellipse(c[0], c[1], c[2], c[3], { fill: '#aeb3ba' }));
      kids.push(path('M ' + nums(c[0] - c[2], c[1]) + ' A ' + nums(c[2], c[3]) + ' 0 0 0 ' + nums(c[0] + c[2], c[1]), { fill: 'none', stroke: '#eef0f2', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
    });
    return g({ id: 'moon' }, kids);
  }

  A.addProp({
    id: 'space-suit', name: 'Space suit', group: 'Space', title: 'Gopher in a space suit',
    controls: [A.ctl.colour('Suit', ['#f3f4f1', '#f28c28', '#f2c53d', '#8fa3b8', '#e58fa8']),
               A.ctl.colour('Trim', ['#f28c28', '#d9483b', '#3a6fd8', '#3fa68c', '#f3f4f1'], 'trim'),
               { key: 'scene', label: 'Scene', type: 'choice', def: 'moon', choices: [{ value: 'moon', label: 'Moon' }, { value: 'flying', label: 'Flying' }, { value: 'plain', label: 'Just the suit' }] },
               A.ctl.toggle('helmet', 'Helmet', true), A.ctl.toggle('pack', 'Backpack', true)],
    build: function (o) {
      var suit = o.colour, trim = o.trim, R = RING, back = [], prop = [], top = [], defs = [], look = [560, 90];
      var x0 = R.cx - R.rx, x1 = R.cx + R.rx;
      var flying = o.scene === 'flying', onMoon = o.scene === 'moon';

      // ---- behind the gopher: ground, pack, the inside of the helmet and of the neck ring
      if (onMoon) back.push(moon());
      if (o.pack) back.push(pack(suit, flying));
      var dome = 'M ' + nums(x0, R.cy) + ' A ' + nums(DOME.rx, DOME.ry) + ' 0 1 1 ' + nums(x1, R.cy);
      if (o.helmet) back.push(path(dome + ' Z', { fill: '#dcebf5' }, { id: 'helmet-back' }));
      back.push(ellipse(R.cx, R.cy, R.rx, R.ry, { fill: DARK, stroke: INK, 'stroke-width': 4 }, { id: 'neck-ring-back' }));

      // ---- boots, tail sleeve and the suit itself
      prop.push(boot(138, 502, 76, suit, trim, 'boot-near'), boot(278, 494, 66, suit, trim, 'boot-far'));
      prop.push(sleeve('M 66 322 L 44 315', suit, 17, 'tail-sleeve'));
      prop.push(shape(BODY, suit, 4.6, { id: 'suit-body' }));
      defs.push(el('clipPath', { id: 'clip-suit' }, [path(BODY, null)]));
      var cloth = [path('M 40 250 H 110 C 134 300 124 350 126 384 C 130 424 160 452 206 476 H 40 Z', { fill: '#000000', 'fill-opacity': 0.08 }, { id: 'suit-shade' })];
      // a belt that follows the belly
      cloth.push(path('M 40 392 Q 200 440 372 384', { fill: 'none', stroke: INK, 'stroke-width': 23 }), path('M 40 392 Q 200 440 372 384', { fill: 'none', stroke: trim, 'stroke-width': 17 }));
      prop.push(g({ id: 'suit-details', 'clip-path': 'url(#clip-suit)' }, cloth));
      prop.push(rect(212, 402, 34, 24, 5, { fill: METAL, stroke: INK, 'stroke-width': 3.4 }, { id: 'buckle' }));

      // chest unit, with a hose up to the neck ring on each side
      ['M 206 344 C 176 340 170 318 176 292', 'M 294 340 C 318 334 316 312 308 288'].forEach(function (d) {
        prop.push(path(d, { fill: 'none', stroke: INK, 'stroke-width': 13, 'stroke-linecap': 'round' }), path(d, { fill: 'none', stroke: '#8d98a5', 'stroke-width': 7.5, 'stroke-linecap': 'round' }),
          path(d, { fill: 'none', stroke: INK, 'stroke-opacity': 0.45, 'stroke-width': 7.5, 'stroke-dasharray': '1.8 4.4' }));
      });
      prop.push(g({ id: 'chest-unit' }, [
        rect(204, 312, 92, 62, 10, { fill: METAL, stroke: INK, 'stroke-width': 4 }),
        circle(226, 334, 11, { fill: '#ffffff', stroke: INK, 'stroke-width': 3 }), ink('M 226 334 L 232 327', 2.4),
        rect(246, 324, 40, 18, 4, { fill: '#22303f', stroke: INK, 'stroke-width': 3 }),
        path('M 250 336 L 257 336 L 261 329 L 266 339 L 270 333 L 282 333', { fill: 'none', stroke: '#7be495', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
        circle(222, 359, 5.4, { fill: '#d9483b', stroke: INK, 'stroke-width': 2.6 }), circle(240, 359, 5.4, { fill: '#f2c53d', stroke: INK, 'stroke-width': 2.6 }),
        circle(258, 359, 5.4, { fill: '#3fa68c', stroke: INK, 'stroke-width': 2.6 }), ink('M 272 355 H 286 M 272 363 H 286', 2.4)]));

      // ---- helmet glass; the arms go over it, and the ring over both, so the shoulders come out from under it
      if (o.helmet) {
        top.push(g({ id: 'helmet' }, [
          path(dome + ' A ' + nums(R.rx, R.ry) + ' 0 0 1 ' + nums(x0, R.cy) + ' Z', { fill: '#bfe0f5', 'fill-opacity': 0.07, stroke: INK, 'stroke-width': 5, 'stroke-linejoin': 'round' }, { id: 'helmet-glass' }),
          path('M 4 196 C -10 120 26 38 104 4', { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.85, 'stroke-width': 9, 'stroke-linecap': 'round' }),
          path('M 128 -5 C 134 -7 140 -8.5 146 -10', { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.85, 'stroke-width': 9, 'stroke-linecap': 'round' }),
          shine('M 392 226 C 412 206 424 184 428 158', 5, 0.6)]));
      }
      // ---- arms: what they do depends on the scene
      var W = 27;
      if (onMoon) {
        var pole = [468, 96], foot = [462, 506];
        top.push(g({ id: 'flag' }, [
          path('M ' + nums(pole[0], pole[1]) + ' L ' + nums(foot[0], foot[1]), { fill: 'none', stroke: INK, 'stroke-width': 10, 'stroke-linecap': 'round' }),
          path('M ' + nums(pole[0], pole[1]) + ' L ' + nums(foot[0], foot[1]), { fill: 'none', stroke: METAL, 'stroke-width': 4.6, 'stroke-linecap': 'round' }),
          shape('M 470 104 C 502 94 526 118 556 108 C 572 103 586 102 600 106 L 598 192 C 584 188 570 189 554 194 C 524 204 500 180 468 190 Z', trim, 4),
          planet(534, 149, 19, A.luma(trim) > 0.85 ? '#3a6fd8' : '#ffffff', A.luma(trim) > 0.85 ? INK : '#ffffff'),
          circle(pole[0], pole[1] - 3, 6, { fill: '#f2c53d', stroke: INK, 'stroke-width': 3 })]));
        look = [534, 149];
        top.push(sleeve('M 342 292 C 352 344 392 356 424 340', suit, W, 'arm-far', [cuff([428, 338], -18, W, trim)]), glove('grip', [432, 336], -14));
        top.push(sleeve('M 86 292 C 72 352 92 394 134 376', suit, W, 'arm-near', [cuff([139, 373], -28, W, trim)]), glove('thumb', [143, 371], -12));
      } else if (flying) {
        top.push(sleeve('M 342 292 C 362 336 408 330 426 292', suit, W, 'arm-far', [cuff([428, 287], -66, W, trim)]), glove('open', [430, 282], -66));
        top.push(sleeve('M 86 292 C 66 346 20 346 -2 314', suit, W, 'arm-near', [cuff([-4, 310], 226, W, trim)]), glove('open', [-7, 306], 226, true));
        look = [600, 330];
      } else {
        top.push(sleeve('M 342 292 C 372 324 386 352 386 384', suit, W, 'arm-far', [cuff([385, 389], 84, W, trim)]), glove('open', [386, 394], 84, true));
        top.push(sleeve('M 86 292 C 72 352 92 394 134 376', suit, W, 'arm-near', [cuff([139, 373], -28, W, trim)]), glove('thumb', [143, 371], -12));
      }
      // ---- the neck ring, clasping the glass
      var h = R.band / 2, xa = x0 - 8, xb = x1 + 8;
      var ringD = 'M ' + nums(xa, R.cy - 2) + ' C ' + nums(xa, R.cy - h - 3, xa + 9, R.cy - h - 2, xa + 14, R.cy - h + 3) + ' A ' + nums(R.rx + 4, R.ry - 3) + ' 0 0 0 ' + nums(xb - 14, R.cy - h + 3) +
        ' C ' + nums(xb - 9, R.cy - h - 2, xb, R.cy - h - 3, xb, R.cy - 2) + ' C ' + nums(xb, R.cy + 8, xb - 4, R.cy + 12, xb - 14, R.cy + 15) +
        ' A ' + nums(R.rx, R.ry - 5) + ' 0 0 1 ' + nums(xa + 14, R.cy + 15) + ' C ' + nums(xa + 4, R.cy + 12, xa, R.cy + 8, xa, R.cy - 2) + ' Z';
      top.push(g({ id: 'neck-ring' }, [shape(ringD, trim, 4.4), shine('M 60 266 C 92 271 128 274 164 275', 3.4, 0.55),
        circle(98, 277, 2.8, { fill: INK }), circle(212, 281, 2.8, { fill: INK }), circle(326, 275, 2.8, { fill: INK })]));
      return { back: back, prop: prop, top: top, defs: defs, hands: { near: 'hidden', far: 'hidden' }, look: look };
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
