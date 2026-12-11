/* Props the gopher plays: a games console with a TV (standing), and, on the seated gopher seen from behind, a
 * gaming desk and the upright piano from the source drawing. */
(function (root) {
  'use strict';
  var A = root.GopherGen || require('./engine.js');
  var nums = A.nums, el = A.el, g = A.g, path = A.path, circle = A.circle, ellipse = A.ellipse, rect = A.rect, raw = A.raw;

  // ---------------------------------------------------------------- piano (seated)
  // The piano is the one in vector/arts/upright.svg, kept as it was drawn; only its wood can be recoloured.
  var WALNUT = '#956645';
  function pianoColours(c) {
    if (c === WALNUT) return null;
    return { '#956645': c, '#855a3e': A.darken(c, 0.11), '#6a4831': A.darken(c, 0.3), '#573c28': '#2b2622', '#4b3323': '#16120f' };
  }
  function recolour(markup, map) {
    if (!map) return markup;
    return markup.replace(/#[0-9a-f]{6}/gi, function (c) { return map[c.toLowerCase()] || c; });
  }
  A.addProp({
    id: 'piano', name: 'Piano', group: 'Band', base: 'seated', title: 'Gopher at the piano',
    controls: [A.ctl.colour('Wood', [WALNUT, '#2f2f35', '#f1ede4', '#b8483e', '#3f8f8a', '#e9c46a']),
               A.ctl.toggle('both', 'Both hands on the keys', false), A.ctl.toggle('notes', 'Music notes', true)],
    build: function (o) {
      var P = A.BASE.piano, map = pianoColours(o.colour);
      var kids = [raw(recolour(P.hood, map)), raw(recolour(P.body, map)), raw(recolour(P.decor, map))];
      var top = [];
      // notes in the gopher's outline colour, or pale on a dark piano
      var ink = A.luma(o.colour) < 0.35 ? '#f1ede4' : undefined;
      if (o.notes) top.push(g({ id: 'music-notes' }, [A.musicNote(292, 168, 1.25, 10, false, ink), A.musicNote(330, 118, 1.15, -8, true, ink)]));
      return {
        prop: [g({ id: 'piano' }, kids)], top: top, bbox: [P.bbox],
        hands: { near: 'rest', far: o.both ? 'hidden' : 'rest' },
        look: [330, 352]
      };
    }
  });

  // ---------------------------------------------------------------- shared bits for the gaming props
  function poly(pts) { return 'M ' + pts.map(function (p) { return nums(p[0], p[1]); }).join(' L ') + ' Z'; }
  function add(p, q, t) { t = t === undefined ? 1 : t; return [p[0] + q[0] * t, p[1] + q[1] * t]; }
  function lerp(p, q, t) { return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }
  /** matrix that lays box [x, y, w, h] on the parallelogram from p0 along ex (its top edge) and ey (its left edge) */
  function boxMatrix(b, p0, ex, ey) {
    var a = ex[0] / b[2], bb = ex[1] / b[2], c = ey[0] / b[3], d = ey[1] / b[3];
    return [a, bb, c, d, p0[0] - a * b[0] - c * b[1], p0[1] - bb * b[0] - d * b[1]];
  }
  function gameMatrix(p0, ex, ey) { return boxMatrix(A.gaming.scene.box, p0, ex, ey); }
  /**
   * a picture on a screen seen at an angle: quad is the screen's corners (top-left, top-right, bottom-right,
   * bottom-left), and nodes are drawn in box [x, y, w, h]. The picture is laid on the parallelogram through the
   * middle of the quad and clipped to the quad, so nodes should run past the box (a background, say) to leave no
   * gap at the corners. Returns the screen node, its clip path and the matrix used.
   */
  function onQuad(quad, clipId, box, nodes) {
    var lm = lerp(quad[0], quad[3], 0.5), rm = lerp(quad[1], quad[2], 0.5);
    var h = (quad[3][1] - quad[0][1] + quad[2][1] - quad[1][1]) / 2;
    var m = boxMatrix(box, [lm[0], lm[1] - h / 2], [rm[0] - lm[0], rm[1] - lm[1]], [0, h]);
    return {
      node: g({ id: 'screen', 'clip-path': 'url(#' + clipId + ')' }, [g({ transform: A.matStr(m) }, nodes)]),
      def: el('clipPath', { id: clipId }, [path(poly(quad), null)]),
      matrix: m
    };
  }
  /** the game on a screen seen at an angle, with sky above and earth below it so the clip never shows a gap */
  function gameOnQuad(quad, clipId) {
    var b = A.gaming.scene.box;
    var bleed = [rect(b[0], b[1] - 40, b[2], 60, 0, { fill: '#4fb3f2' }), rect(b[0], b[1] + b[3] - 20, b[2], 60, 0, { fill: '#9b6a3e' })];
    return onQuad(quad, clipId, b, bleed.concat(A.gaming.scene(1)));
  }
  A.screens = { onQuad: onQuad, boxMatrix: boxMatrix, poly: poly, lerp: lerp, add: add };
  var LIGHTS = ['#ff3b5c', '#22d3ee', '#3ddc84', '#a855f7', '#ff8a00', '#f4f4f5'];

  // ---------------------------------------------------------------- gaming desk (seated)
  // The desk stands where the piano stood in the source drawing, its long side towards the gopher: we see that
  // side and the right end. Its top is at the gopher's paddle height, about eye level for the viewer, so we only
  // see a sliver of it, as with the piano's keys.
  var DESKS = { black: ['#2a2d34', '#15171b'], oak: ['#b9895b', '#6e4b2c'], white: ['#eceef1', '#8a929c'] };
  A.addProp({
    id: 'gaming-desk', name: 'Gaming desk', group: 'Gaming', base: 'seated', title: 'Gopher at a gaming desk',
    face: { mood: 'focused' },
    controls: [A.ctl.colour('Light colour', LIGHTS),
               { key: 'setup', label: 'Setup', type: 'choice', def: 'monitor', choices: [{ value: 'monitor', label: 'Monitor' }, { value: 'laptop', label: 'Laptop' }] },
               { key: 'desk', label: 'Desk', type: 'choice', def: 'black', choices: [{ value: 'black', label: 'Black' }, { value: 'oak', label: 'Oak' }, { value: 'white', label: 'White' }] },
               A.ctl.toggle('rainbow', 'Rainbow keys', true), A.ctl.toggle('drink', 'Drink', true), A.ctl.toggle('headphones', 'Headset', true)],
    build: function (o) {
      var glow = o.colour, wood = DESKS[o.desk][0], ink = DESKS[o.desk][1], kids = [], defs = [], top = [];
      var sw = { 'stroke-width': 3, stroke: ink, 'stroke-linejoin': 'round' };
      function fill(c, extra) { return Object.assign({ fill: c }, sw, extra || {}); }

      // ---- the desk: the top's corners (near side from A to B, back side from D to C), then its faces and legs
      var A0 = [118, 360], B0 = [520, 372], C0 = [606, 353], D0 = [204, 342], T = 15, floorNear = 578, floorFar = 552;
      var legW = 13;
      kids.push(rect(D0[0] + 6, D0[1] + 8, legW - 2, floorFar - 10 - D0[1], 0, fill(A.darken(wood, 0.22)), { id: 'leg-back-left' }));
      kids.push(rect(C0[0] - legW - 2, C0[1] + 8, legW - 2, floorFar - C0[1] - 8, 0, fill(A.darken(wood, 0.22)), { id: 'leg-back-right' }));
      // under-desk light: the strip's glow fading out below the desk
      defs.push(el('linearGradient', { id: 'desk-glow', x1: '0', y1: '0', x2: '0', y2: '1' }, [
        el('stop', { offset: '0', 'stop-color': glow, 'stop-opacity': '0.3' }), el('stop', { offset: '1', 'stop-color': glow, 'stop-opacity': '0' })]));
      kids.push(path(poly([[A0[0] + 14, A0[1] + T], [B0[0] - 8, B0[1] + T], [B0[0] - 8, B0[1] + T + 62], [A0[0] + 14, A0[1] + T + 62]]),
        { fill: 'url(#desk-glow)' }, { id: 'under-glow' }));
      kids.push(rect(B0[0] - legW - 4, B0[1] + T, legW, floorNear + 6 - B0[1] - T, 0, fill(A.darken(wood, 0.12)), { id: 'leg-front-right' }));
      kids.push(path(poly([B0, C0, [C0[0], C0[1] + T - 1], [B0[0], B0[1] + T]]), fill(A.darken(wood, 0.18)), { id: 'desk-end' }));
      kids.push(path(poly([A0, B0, [B0[0], B0[1] + T], [A0[0], A0[1] + T]]), fill(A.darken(wood, 0.08)), { id: 'desk-front' }));
      kids.push(path('M ' + nums(A0[0] + 4, A0[1] + T - 3) + ' L ' + nums(B0[0] - 4, B0[1] + T - 3), { fill: 'none', stroke: glow, 'stroke-width': 3, 'stroke-linecap': 'round' }, { id: 'light-strip' }));
      kids.push(path('M ' + nums(A0[0] + 4, A0[1] + T - 3) + ' L ' + nums(B0[0] - 4, B0[1] + T - 3), { fill: 'none', stroke: glow, 'stroke-opacity': 0.25, 'stroke-width': 9, 'stroke-linecap': 'round' }, { id: 'light-strip-glow' }));
      var deskTop = path(poly([A0, B0, C0, D0]), fill(wood), { id: 'desk-top' });

      // ---- what stands on the desk
      var look, sil = [path(poly([A0, B0, C0, D0]), { 'stroke-width': 3 })];
      if (o.setup === 'monitor') {
        var Q = [[300, 160], [490, 140], [490, 302], [300, 300]];         // the screen, its right edge nearer to us
        var F = [[291, 149], [500, 127], [500, 314], [291, 310]];          // the frame round it
        // a halo of the light colour on the wall behind the monitor
        defs.push(el('radialGradient', { id: 'monitor-glow' }, [
          el('stop', { offset: '0.55', 'stop-color': glow, 'stop-opacity': '0.28' }), el('stop', { offset: '1', 'stop-color': glow, 'stop-opacity': '0' })]));
        kids.push(ellipse(396, 222, 150, 125, { fill: 'url(#monitor-glow)' }, { id: 'monitor-halo', noBBox: true }));
        kids.push(deskTop);
        // stand: a neck down to a flat foot on the desk
        kids.push(ellipse(398, 352, 40, 6.5, fill('#22252c'), { id: 'stand-foot' }));
        kids.push(path(poly([[388, 300], [408, 299], [410, 350], [386, 350]]), fill('#272b33'), { id: 'stand-neck' }));
        kids.push(path(poly(F), { fill: '#272b33', stroke: '#0f1115', 'stroke-width': 3.2, 'stroke-linejoin': 'round' }, { id: 'monitor' }));
        kids.push(path(poly([lerp(F[3], F[2], 0.3), lerp(F[3], F[2], 0.7)]).replace(' Z', ''), { fill: 'none', stroke: glow, 'stroke-width': 2.2, 'stroke-linecap': 'round' }, { id: 'monitor-light' }));
        kids.push(path(poly(Q), { fill: '#121418' }, { id: 'bezel' }));
        var sq = [add(Q[0], [5, 5]), add(Q[1], [-5, 4]), add(Q[2], [-5, -5]), add(Q[3], [5, -5])];
        var game = gameOnQuad(sq, 'clip-desk-screen');
        defs.push(game.def);
        kids.push(game.node);
        look = [395, 222];
        sil.push(path(poly(F), { 'stroke-width': 3.2 }));
      } else {
        // the gaming laptop, lid towards the gopher, hinge at the back of the desk; its deck is all but edge-on
        kids.push(deskTop);
        var lap = A.gaming.laptop(o, 1, 'clip-game-screen');
        var hinge = [394, 343], sc = 1.22, rise = -0.1;
        var mLid = [sc * 1.04, sc * rise, 0, sc, hinge[0], hinge[1]];
        var mDeck = [sc * 1.04, sc * rise, -sc * 0.35, sc * 0.3, hinge[0], hinge[1]];
        kids.push(g({ id: 'laptop-deck', transform: A.matStr(mDeck) }, lap.base));
        kids.push(g({ id: 'laptop-lid', transform: A.matStr(mLid) }, lap.lid));
        // the screen's clip is in the lid's own units, as the clip is used inside the lid
        defs = defs.concat(lap.defs);
        look = A.apply(mLid, [-20, -48]);
        sil.push(path(lap.lidD, { 'stroke-width': 3.2 }, { transform: A.matStr(mLid) }));
      }

      // ---- keyboard and mouse at the near edge: the keyboard runs behind the gopher, so only its end shows
      var kb = [[150, 352], [268, 358], [276, 351], [160, 345]];
      kids.push(path(poly([kb[0], kb[1], add(kb[1], [0, 5]), add(kb[0], [0, 5])]), fill('#1b1e24', { 'stroke-width': 2 }), { id: 'keyboard-edge' }));
      kids.push(path(poly(kb), fill('#22252c', { 'stroke-width': 2 }), { id: 'keyboard' }));
      var keys = [];
      for (var i = 0; i < 14; i++) {
        var t0 = 0.04 + i * 0.066, t1 = t0 + 0.052;
        var c = o.rainbow ? A.gaming.hsl(i / 14 * 330, 0.85, 0.6) : glow;
        keys.push(path(poly([lerp(lerp(kb[0], kb[3], 0.25), lerp(kb[1], kb[2], 0.25), t0), lerp(lerp(kb[0], kb[3], 0.25), lerp(kb[1], kb[2], 0.25), t1),
          lerp(lerp(kb[0], kb[3], 0.75), lerp(kb[1], kb[2], 0.75), t1), lerp(lerp(kb[0], kb[3], 0.75), lerp(kb[1], kb[2], 0.75), t0)]), { fill: c }));
      }
      kids.push(g({ id: 'keys' }, keys));
      var pad = [[256, 365], [336, 370], [348, 359], [268, 355]];
      kids.push(path(poly(pad), { fill: '#1b1e24', stroke: glow, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, { id: 'mouse-pad' }));
      kids.push(g({ id: 'mouse' }, [
        ellipse(284, 359, 12, 6.2, fill('#2b2f37', { 'stroke-width': 2, stroke: '#0f1115' })),
        path('M ' + nums(276, 357) + ' Q ' + nums(284, 353.5, 292, 357), { fill: 'none', stroke: glow, 'stroke-width': 1.3, 'stroke-linecap': 'round' })]));
      sil.push(path(poly(pad), null));

      // ---- a can of something fizzy at the far end of the desk
      if (o.drink) {
        var cx = 552, cy = 352;
        top.push(g({ id: 'drink' }, [
          path('M ' + nums(cx - 8.5, cy - 30) + ' L ' + nums(cx - 8.5, cy) + ' A 8.5 2.8 0 0 0 ' + nums(cx + 8.5, cy) + ' L ' + nums(cx + 8.5, cy - 30) + ' Z',
            { fill: '#1d2430', stroke: '#0b0e13', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }),
          path('M ' + nums(cx - 8.5, cy - 19) + ' L ' + nums(cx - 3, cy - 25) + ' L ' + nums(cx + 1, cy - 19) + ' L ' + nums(cx + 8.5, cy - 25), { fill: 'none', stroke: glow, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }),
          ellipse(cx, cy - 30, 8.5, 2.8, { fill: '#c4cbd2', stroke: '#0b0e13', 'stroke-width': 1.6 }),
          path('M ' + nums(cx - 5, cy - 27) + ' V ' + nums(cy - 4), { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.25, 'stroke-width': 2, 'stroke-linecap': 'round' })]));
      }

      var nearTip = [277, 352];
      return {
        prop: [g({ id: 'gaming-desk' }, kids)], top: top, defs: defs, silhouette: sil,
        hands: { near: { base: [233, 337], tip: nearTip, width: 13.5 }, far: 'hidden' },
        look: look, headphones: o.headphones
      };
    }
  });

  // ---------------------------------------------------------------- console and TV (standing)
  // The gamepad is the one from vector/computer/gamer.svg, levelled a little and recoloured; the TV stands to the
  // gopher's right on a low cabinet, turned towards it, so its right edge is nearer to us.
  var PAD = ['#dee3e8', '#2b2f37', '#d9483b', '#3a6fd8', '#a855f7', '#3ddc84'];
  function padColours(markup, c) {
    if (c === PAD[0]) return markup;
    var map = { '#dee3e8': c, '#c4cbd2': A.darken(c, 0.12), '#ffffff': A.mix(c, '#ffffff', A.luma(c) > 0.5 ? 0.7 : 0.28) };
    return markup.replace(/#[0-9a-f]{6}/gi, function (x) { return map[x.toLowerCase()] || x; });
  }
  A.addProp({
    id: 'console', name: 'Console', group: 'Gaming', article: 'a', title: 'Gopher playing on a console', face: { mood: 'focused' },
    controls: [A.ctl.colour('Gamepad', PAD),
               { key: 'tv', label: 'TV', type: 'choice', def: 'flat', choices: [{ value: 'flat', label: 'Flat screen' }, { value: 'retro', label: 'Retro' }] },
               A.ctl.colour('Light colour', LIGHTS, 'light'),
               A.ctl.toggle('cable', 'Cable', true), A.ctl.toggle('headphones', 'Headset', false)],
    build: function (o) {
      var GP = A.BASE.gamepad, sb = GP.bbox, sc = [(sb[0] + sb[2]) / 2, (sb[1] + sb[3]) / 2];
      var at = [236, 352], rot = 9, k = 0.92;
      var M = A.mul(A.mul(A.translate(at[0], at[1]), A.mul(A.rotate(rot), A.scale(k))), A.translate(-sc[0], -sc[1]));
      var S = function (x, y) { return A.apply(M, [x, y]); };      // a point of the source drawing, where it is now
      var glow = o.light, back = [], kids = [], defs = [];
      var retro = o.tv === 'retro';

      // ---- cabinet: front, top and right end; an open shelf with the console in it
      var cab = retro ? ['#a0703f', '#5a3a1c'] : ['#30353d', '#15181c'], ci = cab[1];
      var cf = [[430, 394], [650, 394], [650, 488], [430, 488]], dep = [13, -11];
      var cs = { stroke: ci, 'stroke-width': 3, 'stroke-linejoin': 'round' };
      back.push(path(poly([cf[1], add(cf[1], dep), add(cf[2], dep), cf[2]]), Object.assign({ fill: A.darken(cab[0], 0.2) }, cs), { id: 'cabinet-end' }));
      back.push(path(poly([cf[0], cf[1], add(cf[1], dep), add(cf[0], dep)]), Object.assign({ fill: A.lighten(cab[0], 0.08) }, cs), { id: 'cabinet-top' }));
      back.push(path(poly(cf), Object.assign({ fill: cab[0] }, cs), { id: 'cabinet' }));
      back.push(rect(448, 410, 184, 60, 3, { fill: A.darken(cab[0], 0.45), stroke: ci, 'stroke-width': 2.4 }, { id: 'shelf' }));
      if (retro) {
        // a grey console with a cartridge in it and two controller ports
        back.push(g({ id: 'games-console' }, [
          rect(462, 436, 104, 32, 4, { fill: '#b9bcc2', stroke: '#3c4048', 'stroke-width': 2.4 }),
          rect(462, 436, 104, 10, 4, { fill: '#9a9ea6', stroke: '#3c4048', 'stroke-width': 2.4 }),
          rect(495, 428, 38, 10, 1.5, { fill: '#5b5f68', stroke: '#2a2d33', 'stroke-width': 2 }),
          rect(470, 452, 10, 8, 1.5, { fill: '#3c4048' }), rect(484, 452, 10, 8, 1.5, { fill: '#3c4048' }),
          rect(538, 452, 18, 5, 2, { fill: glow })]));
      } else {
        back.push(g({ id: 'games-console' }, [
          rect(460, 444, 116, 24, 5, { fill: '#1f2329', stroke: '#0b0d10', 'stroke-width': 2.4 }),
          path('M ' + nums(468, 452) + ' H ' + nums(568), { fill: 'none', stroke: glow, 'stroke-width': 2, 'stroke-linecap': 'round' }),
          path('M ' + nums(470, 460) + ' H ' + nums(510), { fill: 'none', stroke: '#3a3f48', 'stroke-width': 2.2, 'stroke-linecap': 'round' })]));
      }
      back.push(rect(596, 428, 22, 32, 2, { fill: retro ? '#d9b26a' : '#262a31', stroke: ci, 'stroke-width': 2 }, { id: 'game-case' }));

      // ---- the TV, turned towards the gopher, with the game on
      var look, game;
      if (!retro) {
        var F = [[446, 168], [652, 148], [652, 348], [446, 334]];
        var Q = [add(F[0], [7, 7]), add(F[1], [-7, 7]), add(F[2], [-7, -8]), add(F[3], [7, -7])];
        back.push(ellipse(552, 396, 56, 5, { fill: '#22252c', stroke: '#0f1115', 'stroke-width': 2.4 }, { id: 'tv-foot' }));
        back.push(path(poly([[540, 338], [562, 338], [564, 395], [538, 395]]), { fill: '#2a2e35', stroke: '#0f1115', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, { id: 'tv-neck' }));
        back.push(path(poly(F), { fill: '#1b1e24', stroke: '#0b0d10', 'stroke-width': 3.2, 'stroke-linejoin': 'round' }, { id: 'tv' }));
        back.push(path(poly(Q), { fill: '#0f1115' }, { id: 'tv-bezel' }));
        game = gameOnQuad([add(Q[0], [2, 2]), add(Q[1], [-2, 2]), add(Q[2], [-2, -2]), add(Q[3], [2, -2])], 'clip-tv-screen');
        back.push(game.node);
        back.push(circle(lerp(F[3], F[2], 0.5)[0], lerp(F[3], F[2], 0.5)[1] - 3.4, 1.6, { fill: glow }, { id: 'tv-light' }));
        look = [548, 246];
      } else {
        // a boxy CRT in a wooden case, deep enough that its right side shows (its top is above our eye line, so it
        // is hidden); knobs beside the screen, rabbit ears
        var o0 = [448, 214], ex = [176, -10], ey = [0, 166], d = [30, 14];
        var P = function (u, v) { return [o0[0] + ex[0] * u + ey[0] * v, o0[1] + ex[1] * u + ey[1] * v]; };
        var wood = '#9a6234', woodInk = '#4a2c14';
        back.push(g({ id: 'antenna' }, [
          path('M ' + nums(560, 214) + ' L ' + nums(518, 128), { fill: 'none', stroke: '#5b5f68', 'stroke-width': 2.6, 'stroke-linecap': 'round' }),
          path('M ' + nums(566, 214) + ' L ' + nums(624, 140), { fill: 'none', stroke: '#5b5f68', 'stroke-width': 2.6, 'stroke-linecap': 'round' }),
          circle(518, 128, 3.4, { fill: '#5b5f68' }), circle(624, 140, 3.4, { fill: '#5b5f68' }),
          ellipse(563, 212, 16, 6, { fill: '#3c4048', stroke: '#1d2026', 'stroke-width': 2 })]));
        back.push(path(poly([P(1, 0), add(P(1, 0), d), add(P(1, 1), [d[0], d[1] - 30]), P(1, 1)]), { fill: A.darken(wood, 0.22), stroke: woodInk, 'stroke-width': 3, 'stroke-linejoin': 'round' }, { id: 'crt-side' }));
        back.push(path(poly([P(0, 0), P(1, 0), P(1, 1), P(0, 1)]), { fill: wood, stroke: woodInk, 'stroke-width': 3, 'stroke-linejoin': 'round' }, { id: 'crt' }));
        // screen: a rounded rectangle on the left three quarters of the front, in the front's own units
        var sx0 = 0.06, sy0 = 0.09, sx1 = 0.74, sy1 = 0.88;
        var rr = function (x0, y0, x1, y1, rx, ry) {
          return 'M ' + nums(x0 + rx, y0) + ' L ' + nums(x1 - rx, y0) + ' Q ' + nums(x1, y0, x1, y0 + ry) + ' L ' + nums(x1, y1 - ry) + ' Q ' + nums(x1, y1, x1 - rx, y1) +
            ' L ' + nums(x0 + rx, y1) + ' Q ' + nums(x0, y1, x0, y1 - ry) + ' L ' + nums(x0, y0 + ry) + ' Q ' + nums(x0, y0, x0 + rx, y0) + ' Z';
        };
        // path data in 0..1 units would lose its precision to rounding: work in hundredths
        var H = function (v) { return v * 100; };
        var Mh = [ex[0] / 100, ex[1] / 100, ey[0] / 100, ey[1] / 100, o0[0], o0[1]], tfH = A.matStr(Mh);
        back.push(path(rr(H(sx0) - 3, H(sy0) - 3, H(sx1) + 3, H(sy1) + 3, 9, 10), { fill: '#2a2d33' }, { transform: tfH, id: 'crt-bezel' }));
        defs.push(el('clipPath', { id: 'clip-tv-screen' }, [path(rr(H(sx0), H(sy0), H(sx1), H(sy1), 7, 8), null, { transform: tfH })]));
        var pw = H(sx1 - sx0), ph = H(sy1 - sy0);
        var gm = A.mul(Mh, gameMatrix([H(sx0), H(sy0)], [pw, 0], [0, ph]));
        back.push(g({ id: 'screen', 'clip-path': 'url(#clip-tv-screen)' }, [g({ transform: A.matStr(gm) }, A.gaming.scene(1))]));
        back.push(path(rr(H(sx0) + 4, H(sy0) + 4, H(sx0) + 22, H(sy0) + 14, 4, 4), { fill: '#ffffff', 'fill-opacity': 0.18 }, { transform: tfH, id: 'crt-glare' }));
        // knobs and a speaker grille
        var kn = [];
        [[0.87, 0.24], [0.87, 0.46]].forEach(function (c) { var p = P(c[0], c[1]); kn.push(circle(p[0], p[1], 9, { fill: '#e8dcc4', stroke: woodInk, 'stroke-width': 2.2 }), path('M ' + nums(p[0], p[1] - 7) + ' V ' + nums(p[1] - 2), { fill: 'none', stroke: woodInk, 'stroke-width': 2, 'stroke-linecap': 'round' })); });
        for (var i = 0; i < 4; i++) { var q0 = P(0.8, 0.62 + i * 0.06), q1 = P(0.94, 0.62 + i * 0.06); kn.push(path('M ' + nums(q0[0], q0[1]) + ' L ' + nums(q1[0], q1[1]), { fill: 'none', stroke: woodInk, 'stroke-width': 2, 'stroke-linecap': 'round' })); }
        back.push(g({ id: 'crt-controls' }, kn));
        back.push(path(poly([P(0.12, 1), P(0.2, 1), add(P(0.2, 1), [0, 14]), add(P(0.12, 1), [0, 14])]), { fill: woodInk }, { id: 'crt-leg-left' }));
        back.push(path(poly([P(0.82, 1), P(0.9, 1), add(P(0.9, 1), [0, 14]), add(P(0.82, 1), [0, 14])]), { fill: woodInk }, { id: 'crt-leg-right' }));
        look = P(0.4, 0.48);
      }
      if (game) defs.push(game.def);

      // ---- the gamepad, and its cable to the console
      kids.push(g({ id: 'gamepad', transform: A.matStr(M) }, [raw(padColours(GP.markup, o.colour))]));
      var cw = GP.cable.width * k, cc = GP.cable.colour;
      if (o.cable) {
        var c0 = S(334, 296);
        var cable = 'M ' + nums(c0[0], c0[1]) + ' C ' + nums(c0[0] + 2, c0[1] - 10, c0[0] + 12, c0[1] - 8, c0[0] + 13, c0[1] + 6) +
          ' C ' + nums(c0[0] + 16, c0[1] + 60, c0[0] + 22, 444, c0[0] + 38, 470) + ' C ' + nums(c0[0] + 52, 492, 400, 494, 434, 494) +
          ' C ' + nums(452, 494, 452, 480, 458, 470) + ' L ' + nums(468, 460);
        kids.push(path(cable, { fill: 'none', stroke: cc, 'stroke-width': cw, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, { id: 'cable' }));
      }
      // the pad's main shape, for its shadow on the belly and the hands' shadows on it
      var m = /^<g transform="([^"]+)"><path fill="#dee3e8"[^>]* d="([^"]+)"/.exec(GP.markup);
      var padShape = m && path(m[2], null, { transform: A.matStr(M) + ' ' + m[1] });
      // hands on the grips: the near one from the left, the far one from the right
      var gl = S(266, 356), gr = S(382, 318);
      return {
        back: back, prop: kids, defs: defs, silhouette: padShape ? [padShape] : [],
        hands: {
          near: { base: [gl[0] - 40, gl[1] - 10], tip: gl, width: 19.5 },
          far: { base: [gr[0] + 36, gr[1] - 9], tip: gr, width: 18.5, flip: true }
        },
        look: look, headphones: o.headphones
      };
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
