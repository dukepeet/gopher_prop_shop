/* Stringed instruments for the gopher generator.
 *
 * One builder draws them all from a spec. Everything is laid out in design units along the instrument's
 * own axis: u runs from the butt of the body towards the headstock, v across (bass strings at negative v).
 * Fret positions follow equal temperament, so the spacing is the real thing.
 *
 * Other prop files can add instruments with GopherGen.strings (the builder and its parts, exposed at the end).
 */
(function (root) {
  'use strict';
  var A = root.GopherGen || require('./engine.js');
  var n = A.n, el = A.el, g = A.g, path = A.path, circle = A.circle, ellipse = A.ellipse, rect = A.rect;

  var WOOD_INK = '#573c28';     // outline of the wooden parts (from the piano in vector/arts/upright.svg)
  var ROSEWOOD = '#6a4831';
  var MAHOGANY = '#855a3e';
  var MAPLE = '#e9c98e';
  var BONE = '#f2f2ce';
  var STRING = '#f6f1e7';
  var METAL = '#c4cbd2';
  var CHROME = '#d9dee3';
  var METAL_INK = '#5c6670';
  var FRET = '#cfc8bb';

  function fretAt(scaleLen, i) { return scaleLen * (1 - Math.pow(2, -i / 12)); }
  function clamp(x, a, b) { return Math.min(b, Math.max(a, x)); }
  /** deterministic wobble, so a guitar looks the same every time it is drawn */
  function wob(i, j) { var x = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return x - Math.floor(x) - 0.5; }

  function stringed(spec, o) {
    var S = spec.scale * o.size / 100;
    var th = o.tilt * Math.PI / 180, ct = Math.cos(th), st = Math.sin(th);
    var C = spec.centre, LB = spec.LB;
    var P0 = [C[0] - LB / 2 * S * ct, C[1] + LB / 2 * S * st];
    function P(u, v) { return [P0[0] + (u * ct + v * st) * S, P0[1] + (-u * st + v * ct) * S]; }
    function k() { return Array.prototype.map.call(arguments, function (x) { return n(x * S); }).join(' '); }
    function D(segs) { return segs.map(function (s) { return s[0] + (s.length > 1 ? ' ' + k.apply(null, s.slice(1)) : ''); }).join(' '); }
    var tf = 'translate(' + n(P0[0]) + ',' + n(P0[1]) + ') rotate(' + n(-o.tilt) + ')';

    var body = o.colour, ink = A.inkOf(body);
    var nk = spec.neck, uNut = nk.uNut, L = nk.scaleLen, uSaddle = uNut - L;
    var uFbEnd = uNut - fretAt(L, nk.frets) - 2.8;
    function hw(u) { return nk.hwNut + (nk.hwEnd - nk.hwNut) * (uNut - u) / (uNut - uFbEnd); }
    var W_BODY = 4.2, W_NECK = 3.2, W_SMALL = 1.6;
    var sp = spec.strings, ns = sp.nut.length, half = ns / 2;
    var kids = [], defs = [], i;
    var bodyD = D(spec.body);
    var env = { S: S, k: k, D: D, P: P, body: body, ink: ink, uSaddle: uSaddle, uNut: uNut, uFbEnd: uFbEnd, sp: sp, o: o,
                W_SMALL: W_SMALL, W_BODY: W_BODY, bodyD: bodyD, defs: defs, anchorOf: anchorOf, vAt: vAt };
    function anchorOf(i) { return sp.anchor - (sp.stagger && i % 2 ? sp.stagger : 0); }
    function vAt(i, u) { return sp.bridge[i] + (sp.nut[i] - sp.bridge[i]) * (u - uSaddle) / (uNut - uSaddle); }

    // ---- headstock geometry
    var hd = spec.head, e = uNut + hd.len, h0 = nk.hwNut, h1 = hd.hw;
    var inline = hd.end === 'inline', taper = hd.end === 'taper';
    function headHw(u) { return taper ? h1 + (hd.hwTip - h1) * clamp((u - uNut - 10) / (hd.len - 15), 0, 1) : h1; }
    function postV(u) { return taper ? hd.postV + (hd.postVTip - hd.postV) * (u - uNut) / hd.len : hd.postV; }
    var headSegs = [['M', uNut - 2, -h0]];
    if (inline) {
      headSegs.push(['C', uNut + 3, -h0, uNut + 5, -h1 + 1, uNut + 11, -h1],
        ['L', e - 7, -h1 - 0.8], ['C', e - 1, -h1 - 1.2, e + 2, -h1 + 4, e + 2, -h1 + 9],
        ['C', e + 2, -h1 + 17, e - 1, h0 + 2.5, e - 7, h0 + 2.5],
        ['C', e - 14, h0 + 2.5, e - 20, h0 + 0.6, e - 27, h0 + 0.6], ['L', uNut - 2, h0], ['Z']);
    } else {
      headSegs.push(['C', uNut + 3, -h0, uNut + 4.5, -h1 + 1, uNut + 10, -h1 + 0.4]);
      if (taper) {
        var ht = hd.hwTip;
        headSegs.push(['L', e - 5, -ht], ['C', e - 1, -ht, e + 1.6, -ht + 2.5, e + 1.6, -ht + 5],
          ['L', e + 1.6, ht - 5], ['C', e + 1.6, ht - 2.5, e - 1, ht, e - 5, ht]);
      } else if (hd.end === 'crown') {
        headSegs.push(['L', e - 7, -h1 - 1.2],
          ['C', e - 2.5, -h1 - 1.6, e + 0.6, -h1 + 2, e + 1, -h1 + 5.5],
          ['C', e + 1.6, -h1 + 9.5, e + 5.6, -4.5, e + 6, 0],
          ['C', e + 5.6, 4.5, e + 1.6, h1 - 9.5, e + 1, h1 - 5.5],
          ['C', e + 0.6, h1 - 2, e - 2.5, h1 + 1.6, e - 7, h1 + 1.2]);
      } else if (hd.end === 'point') {
        headSegs.push(['L', e - 13, -h1 - 1.4],
          ['C', e - 7, -h1 - 1.8, e + 0.5, -h1 + 3.5, e + 4.5, -5.5],
          ['C', e + 6.6, -2.2, e + 6.6, 2.2, e + 4.5, 5.5],
          ['C', e + 0.5, h1 - 3.5, e - 7, h1 + 1.8, e - 13, h1 + 1.4]);
      } else {
        headSegs.push(['L', e - 7, -h1 - 1.2],
          ['C', e - 2.5, -h1 - 1.6, e + 1, -h1 + 2, e + 1.6, -h1 + 7],
          ['C', e + 1.96, -h1 + 10, e + 1.96, h1 - 10, e + 1.6, h1 - 7],
          ['C', e + 1, h1 - 2, e - 2.5, h1 + 1.6, e - 7, h1 + 1.2]);
      }
      headSegs.push(['L', uNut + 10, h1 - 0.4], ['C', uNut + 4.5, h1 - 1, uNut + 3, h0, uNut - 2, h0], ['Z']);
    }
    var headD = D(headSegs);
    var postU = hd.posts.map(function (f) { return uNut + f * hd.len; });
    // string i (0 = lowest) goes to: in-line, the i-th post from the nut; otherwise bass strings to the
    // bass side, nearest post first, and treble strings to the treble side with the highest nearest the nut
    var posts = [];
    for (i = 0; i < ns; i++) {
      if (inline) posts.push([postU[i], -postV(postU[i])]);
      else if (i < half) posts.push([postU[i], -postV(postU[i])]);
      else posts.push([postU[ns - 1 - i], postV(postU[ns - 1 - i])]);
    }

    // ---- tuners first, so their shafts tuck under the headstock
    var tun = [];
    (inline ? [-1] : [-1, 1]).forEach(function (side) {
      postU.forEach(function (u, j) {
        var tag = (side < 0 ? 'b' : 't') + (j + 1), w = headHw(u);
        tun.push(path('M ' + k(u, side * (w - 2)) + ' V ' + k(side * (w + 5)),
          { fill: 'none', stroke: WOOD_INK, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, { id: 'tuner-shaft-' + tag }));
        tun.push(ellipse(u * S, side * (w + 5 + hd.tunerRy * 0.63) * S, hd.tunerRx * S, hd.tunerRy * S,
          { fill: hd.tunerFill || BONE, stroke: hd.tunerFill ? METAL_INK : WOOD_INK, 'stroke-width': W_SMALL }, { id: 'tuner-' + tag }));
      });
    });
    kids.push(g({ id: 'tuners' }, tun));
    var headFill = hd.fill === 'body' ? body : (hd.fill || MAHOGANY);
    kids.push(path(headD, { fill: headFill, stroke: hd.fill === 'body' ? ink : WOOD_INK, 'stroke-width': W_NECK, 'stroke-linejoin': 'round' }, { id: 'headstock' }));

    // ---- body: the finish (shaded fill, burst or figure), then the outline on top
    kids.push(circle(-2.6 * S, (spec.buttV || 0) * S, 3 * S, { fill: METAL, stroke: WOOD_INK, 'stroke-width': W_SMALL }, { id: 'strap-button' }));
    defs.push(el('clipPath', { id: 'clip-prop-body' }, [el('path', { d: bodyD })]));
    if (spec.finish) spec.finish(env, kids);
    else {
      var lx = 5.5, ly = -6.5;                                 // towards the light, in world units
      kids.push(path(bodyD, { fill: A.darken(body, 0.1) }, { id: 'body-shade' }));
      kids.push(g({ 'clip-path': 'url(#clip-prop-body)' }, [
        path(bodyD, { fill: body }, { id: 'body-lit', transform: 'translate(' + n(lx * ct - ly * st) + ',' + n(lx * st + ly * ct) + ')' })]));
    }
    kids.push(path(bodyD, { fill: 'none', stroke: ink, 'stroke-width': W_BODY, 'stroke-linejoin': 'round' }, { id: 'body-outline' }));

    var det = spec.details(env);
    (det.under || []).forEach(function (x) { kids.push(x); });

    // ---- fretboard, frets, markers, nut
    var he = hw(uFbEnd);
    kids.push(path('M ' + k(uNut, -nk.hwNut) + ' L ' + k(uFbEnd + 2, -he) + ' Q ' + k(uFbEnd, -he, uFbEnd, -he + 2) +
      ' L ' + k(uFbEnd, he - 2) + ' Q ' + k(uFbEnd, he, uFbEnd + 2, he) + ' L ' + k(uNut, nk.hwNut) + ' Z',
      { fill: nk.fill || ROSEWOOD, stroke: WOOD_INK, 'stroke-width': W_NECK, 'stroke-linejoin': 'round' }, { id: 'fretboard' }));
    var frets = [];
    for (i = 1; i <= nk.frets; i++) {
      var uf = uNut - fretAt(L, i), hf = hw(uf) - W_NECK / (2 * S) + 0.2;
      frets.push(path('M ' + k(uf, -hf) + ' V ' + k(hf), null, { id: 'fret-' + i }));
    }
    kids.push(g({ id: 'frets', style: { fill: 'none', stroke: nk.fretColour || FRET, 'stroke-width': 1.15 } }, frets));
    var dots = [];
    nk.dots.forEach(function (f) {
      var ud = uNut - (fretAt(L, f) + fretAt(L, f - 1)) / 2, gap = fretAt(L, f) - fretAt(L, f - 1);
      var r = Math.min(1.9, gap * 0.3);
      if (nk.double && nk.double.indexOf(f) >= 0) {
        var dv = hw(ud) * 0.42;
        dots.push(circle(ud * S, -dv * S, r * 0.9 * S, null), circle(ud * S, dv * S, r * 0.9 * S, null));
      } else dots.push(circle(ud * S, 0, r * S, null));
    });
    kids.push(g({ id: 'fret-markers', style: { fill: nk.dotFill || BONE } }, dots));
    kids.push(path('M ' + k(uNut, -nk.hwNut + 0.6) + ' V ' + k(nk.hwNut - 0.6),
      { fill: 'none', stroke: BONE, 'stroke-width': 2.6 }, { id: 'nut' }));

    // ---- strings: a faint dark line under each so they read on a pale body
    var sh = [], str = [];
    for (i = 0; i < ns; i++) {
      sh.push(path('M ' + k(uSaddle + 1.5, vAt(i, uSaddle + 1.5) + 0.9) + ' L ' + k(uFbEnd, vAt(i, uFbEnd) + 0.9),
        { 'stroke-width': sp.w[i] * 0.9 }, { id: 'string-shadow-' + (ns - i) }));
      var ua = anchorOf(i);
      str.push(path('M ' + k(ua, vAt(i, ua)) + ' L ' + k(uNut, sp.nut[i]) + ' L ' + k(posts[i][0], posts[i][1]),
        { 'stroke-width': sp.w[i] }, { id: 'string-' + (ns - i) }));
    }
    kids.push(g({ id: 'string-shadows', style: { fill: 'none', stroke: A.mix(A.darken(body, 0.55), '#23201e', 0.6), 'stroke-opacity': 0.34 } }, sh));
    kids.push(g({ id: 'strings', style: { fill: 'none', stroke: sp.colour || STRING, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } }, str));
    (det.over || []).forEach(function (x) { kids.push(x); });
    if (hd.tree) {      // string tree holding the two highest strings down on an in-line head
      var tu = uNut + hd.tree, tv = (vAt(ns - 1, uNut) + vAt(ns - 2, uNut)) / 2 - 1.2;
      kids.push(rect((tu - 1.6) * S, (tv - 2.8) * S, 3.2 * S, 5.6 * S, 1.2 * S, { fill: CHROME, stroke: METAL_INK, 'stroke-width': 0.8 }, { id: 'string-tree' }));
    }
    kids.push(g({ id: 'string-posts', style: { fill: METAL, stroke: WOOD_INK, 'stroke-width': 0.9 } },
      posts.map(function (p) { return circle(p[0] * S, p[1] * S, (hd.postR || 1.95) * S, null); })));

    // ---- silhouette: what casts a shadow on the belly and catches the hands' shadows
    var neckD = 'M ' + k(uNut, -nk.hwNut) + ' L ' + k(uFbEnd, -he) + ' L ' + k(uFbEnd, he) + ' L ' + k(uNut, nk.hwNut) + ' Z';
    var sil = [
      path(bodyD, { 'stroke-width': W_BODY }, { transform: tf }),
      path(neckD, { 'stroke-width': W_NECK }, { transform: tf }),
      path(headD, { 'stroke-width': W_NECK }, { transform: tf })];

    // ---- hands
    // strumming hand: starts on the belly just above the body's upper edge, tip on the strings
    var su = spec.strum;
    var nb = P(su.u - 6, -su.edge), nt = P(su.u + 1, -su.vTip);
    nb = [nb[0] - 12.5 * st, nb[1] - 12.5 * ct];             // 12.5 further out, across the axis
    var len = Math.hypot(nt[0] - nb[0], nt[1] - nb[1]), maxArm = 56;
    if (len > maxArm) nt = [nb[0] + (nt[0] - nb[0]) * maxArm / len, nb[1] + (nt[1] - nb[1]) * maxArm / len];
    // fretting hand: across the neck, its base just inside the gopher's right edge
    function farPose(u) {
      var c = P(u, 0);
      return { base: [c[0] + 28 * st - 1.5 * ct, c[1] + 28 * ct + 1.5 * st],
               tip: [c[0] - 7 * st + 1 * ct, c[1] - 7 * ct - 1 * st], width: 18.5, flip: true };
    }
    var lo = uFbEnd + 30, hi = uNut - 15, f = function (u) { var b = farPose(u).base; return b[0] - (A.edgeX('right', b[1]) - 12); };
    var ug;
    if (f(hi) <= 0) ug = hi; else if (f(lo) >= 0) ug = lo;
    else { for (i = 0; i < 30; i++) { ug = (lo + hi) / 2; if (f(ug) > 0) hi = ug; else lo = ug; } }

    return {
      prop: [g({ id: spec.id, transform: tf }, kids)], defs: defs, silhouette: sil,
      hands: { near: { base: nb, tip: nt, width: 19.5 }, far: farPose(ug) },
      look: farPose(ug).tip
    };
  }

  // ---------------------------------------------------------------- shared detail pieces
  function soundHole(env, u, r, rings, ringColour) {
    var S = env.S, out = [];
    rings.forEach(function (rg, j) {
      out.push(circle(u * S, 0, (r + rg[0]) * S, { fill: 'none', stroke: rg[2] || ringColour || A.mix(env.body, '#5a3312', 0.42), 'stroke-width': rg[1] }, { id: 'rosette-' + (j + 1) }));
    });
    out.push(circle(u * S, 0, r * S, { fill: '#2e2018', stroke: WOOD_INK, 'stroke-width': env.W_SMALL }, { id: 'soundhole' }));
    // the far inner wall of the hole catches a little light
    var rr = (r - 0.9) * S, a0 = 200 * Math.PI / 180, a1 = 330 * Math.PI / 180, r2 = rr * 1.22;
    var x0 = u * S + rr * Math.cos(a0), y0 = rr * Math.sin(a0), x1 = u * S + rr * Math.cos(a1), y1 = rr * Math.sin(a1);
    out.push(path('M ' + A.nums(x0, y0) + ' A ' + A.nums(rr, rr) + ' 0 0 1 ' + A.nums(x1, y1) + ' A ' + A.nums(r2, r2) + ' 0 0 0 ' + A.nums(x0, y0) + ' Z',
      { fill: A.mix(env.body, '#3d2a1c', 0.55) }, { id: 'soundhole-wall' }));
    return out;
  }
  function pins(env, r, fill) {
    var S = env.S, sp = env.sp;
    return g({ id: 'bridge-pins', style: { fill: fill || BONE, stroke: WOOD_INK, 'stroke-width': 0.6 } },
      sp.bridge.map(function (v, i) { return circle(env.anchorOf(i) * S, v * S, r * S, null); }));
  }
  function saddleLine(env, extra) {
    var sp = env.sp, k = env.k;
    return path('M ' + k(env.uSaddle, sp.bridge[0] - extra) + ' V ' + k(sp.bridge[sp.bridge.length - 1] + extra),
      { fill: 'none', stroke: BONE, 'stroke-width': 2, 'stroke-linecap': 'round' }, { id: 'saddle' });
  }
  function beltBridge(env, fill, bw, b0, b1) {
    var k = env.k;
    return path('M ' + k(b0 + 2.5, -bw) + ' C ' + k(b0 + 6, -bw, b1 - 1.5, -bw + 7, b1, -bw + 12) + ' L ' + k(b1, bw - 12) +
      ' C ' + k(b1 - 1.5, bw - 7, b0 + 6, bw, b0 + 2.5, bw) + ' C ' + k(b0 + 0.5, bw, b0, bw - 1.5, b0, bw - 3.5) + ' L ' + k(b0, -bw + 3.5) +
      ' C ' + k(b0, -bw + 1.5, b0 + 0.5, -bw, b0 + 2.5, -bw) + ' Z',
      { fill: fill, stroke: WOOD_INK, 'stroke-width': env.W_SMALL, 'stroke-linejoin': 'round' }, { id: 'bridge' });
  }
  function pickup(env, id, u, len, hh, cover) {
    var S = env.S, sp = env.sp, kids = [];
    kids.push(rect((u - len / 2) * S, -hh * S, len * S, 2 * hh * S, 2.4 * S, { fill: cover, stroke: A.inkOf(cover), 'stroke-width': 1.4 }));
    var cols = len > 9 ? [-len * 0.22, len * 0.22] : [0];
    cols.forEach(function (du) {
      sp.bridge.forEach(function (v, i) { kids.push(circle((u + du) * S, env.vAt(i, u) * S, 1.15 * S, { fill: METAL })); });
    });
    return g({ id: id }, kids);
  }
  function humbucker(env, id, u, ring) {
    var S = env.S, sp = env.sp, kids = [];
    kids.push(rect((u - 7.6) * S, -16.5 * S, 15.2 * S, 33 * S, 2.6 * S, { fill: ring, stroke: A.inkOf(ring), 'stroke-width': 1.3 }));
    kids.push(rect((u - 5.6) * S, -13.6 * S, 11.2 * S, 27.2 * S, 1.6 * S, { fill: '#26282c' }));
    kids.push(path('M ' + env.k(u, -13.6) + ' V ' + env.k(13.6), { fill: 'none', stroke: '#3c4047', 'stroke-width': 0.9 }));
    [-2.8, 2.8].forEach(function (du) {
      sp.bridge.forEach(function (v, i) { kids.push(circle((u + du) * S, env.vAt(i, u) * S, 1.05 * S, { fill: '#9aa2ab' })); });
    });
    return g({ id: id }, kids);
  }
  function knob(env, id, u, v, r) {
    var S = env.S;
    return g({ id: id }, [
      circle(u * S, v * S, r * S, { fill: '#3b3f46', stroke: '#1f2226', 'stroke-width': 1.4 }),
      circle(u * S, v * S, r * 0.52 * S, { fill: '#5a606a' }),
      path('M ' + env.k(u, v) + ' L ' + env.k(u + r * 0.2, v - r * 0.78), { fill: 'none', stroke: BONE, 'stroke-width': 1.2, 'stroke-linecap': 'round' })]);
  }
  function domeKnob(env, id, u, v, r) {
    var S = env.S;
    return g({ id: id }, [
      circle(u * S, v * S, r * S, { fill: CHROME, stroke: METAL_INK, 'stroke-width': 1.3 }),
      circle(u * S, v * S, r * 0.72 * S, { fill: 'none', stroke: '#9aa3ad', 'stroke-width': 1.1, 'stroke-dasharray': '1.2 1.1' }),
      circle((u - r * 0.25) * S, (v - r * 0.3) * S, r * 0.3 * S, { fill: '#ffffff', 'fill-opacity': 0.75 })]);
  }
  function plateBridge(env, u0, u1, hh) {
    var S = env.S, sp = env.sp, kids = [];
    kids.push(rect(u0 * S, -hh * S, (u1 - u0) * S, 2 * hh * S, 2.2 * S, { fill: METAL, stroke: METAL_INK, 'stroke-width': 1.4 }));
    sp.bridge.forEach(function (v) {
      kids.push(rect((env.uSaddle - 2.6) * S, (v - 1.5) * S, 5.2 * S, 3 * S, 1 * S, { fill: '#8a939c', stroke: METAL_INK, 'stroke-width': 0.7 }));
    });
    return g({ id: 'bridge' }, kids);
  }
  /** a finish whose colour darkens towards the edges, with an optional thin binding just inside the outline */
  function burstFinish(opts) {
    return function (env, kids) {
      var S = env.S, c = env.body, id = 'burst-' + env.o.__id;
      var cx = opts.cx * S, r = opts.r * S;
      env.defs.push(el('radialGradient', { id: id, gradientUnits: 'userSpaceOnUse', cx: n(cx), cy: 0, r: n(r),
        gradientTransform: 'translate(' + n(cx) + ',0) scale(1,' + opts.squash + ') translate(' + n(-cx) + ',0)' }, [
        el('stop', { offset: 0, 'stop-color': A.lighten(c, opts.lift || 0) }),
        el('stop', { offset: opts.hold, 'stop-color': c }),
        el('stop', { offset: 1, 'stop-color': opts.edge(c) })]));
      kids.push(path(env.bodyD, { fill: 'url(#' + id + ')' }, { id: 'body-finish' }));
      var clip = [];
      if (opts.figure) clip = clip.concat(opts.figure(env));
      if (opts.binding) clip.push(path(env.bodyD, { fill: 'none', stroke: opts.binding, 'stroke-width': opts.bindingW || 6 }, { id: 'binding' }));
      clip.push(ellipse(opts.cx * 0.95 * S, -opts.r * 0.3 * S, opts.r * 0.55 * S, opts.r * 0.12 * S,
        { fill: '#ffffff', 'fill-opacity': opts.gloss || 0.08 }, { id: 'gloss' }));
      kids.push(g({ 'clip-path': 'url(#clip-prop-body)' }, clip));
    };
  }

  var SIZE = { key: 'size', label: 'Size', type: 'range', min: 85, max: 115, step: 1, def: 100, unit: '%' };
  function tilt(def, lo, hi) { return { key: 'tilt', label: 'Tilt', type: 'range', min: lo, max: hi, step: 1, def: def, unit: '°' }; }

  // ---------------------------------------------------------------- generic: acoustic guitar
  var ACOUSTIC = {
    id: 'acoustic-guitar', LB: 170, centre: [188, 360], scale: 1,
    body: [['M', 0, 0], ['C', 0, -34, 21, -62, 50, -62], ['C', 76, -62, 92, -38, 108, -38], ['C', 122, -38, 128, -46, 142, -46],
           ['C', 158, -46, 170, -34, 170, -12], ['L', 170, 12], ['C', 170, 34, 158, 46, 142, 46], ['C', 128, 46, 122, 38, 108, 38],
           ['C', 92, 38, 76, 62, 50, 62], ['C', 21, 62, 0, 34, 0, 0], ['Z']],
    neck: { uNut: 306, scaleLen: 136 / (1 - Math.pow(2, -14 / 12)), frets: 19, hwNut: 8.8, hwEnd: 11.8, dots: [3, 5, 7, 9, 12], double: [12] },
    strings: { nut: [-6.25, -3.75, -1.25, 1.25, 3.75, 6.25], bridge: [-10, -6, -2, 2, 6, 10], w: [1.3, 1.15, 1, 0.85, 0.72, 0.62], anchor: 0 },
    head: { len: 50, hw: 14.2, end: 'flat', posts: [0.25, 0.51, 0.77], postV: 9, tunerRx: 5, tunerRy: 3.5 },
    strum: { u: 89, edge: 47.5, vTip: 8.5 },
    details: function (env) {
      return { under: soundHole(env, 118, 17, [[6.6, 0.9], [3.6, 2.2]]).concat([beltBridge(env, ROSEWOOD, 25, env.uSaddle - 8, env.uSaddle + 4.2), saddleLine(env, 3.2)]), over: [pins(env, 1.45)] };
    }
  };
  ACOUSTIC.strings.anchor = ACOUSTIC.neck.uNut - ACOUSTIC.neck.scaleLen - 4.6;

  // ---------------------------------------------------------------- generic: ukulele
  var UKE = {
    id: 'ukulele', LB: 120, centre: [200, 356], scale: 1,
    body: [['M', 0, 0], ['C', 0, -26, 15, -45, 38, -45], ['C', 56, -45, 62, -31, 75, -31], ['C', 85, -31, 88, -36, 97, -36],
           ['C', 109, -36, 120, -27, 120, -10], ['L', 120, 10], ['C', 120, 27, 109, 36, 97, 36], ['C', 88, 36, 85, 31, 75, 31],
           ['C', 62, 31, 56, 45, 38, 45], ['C', 15, 45, 0, 26, 0, 0], ['Z']],
    neck: { uNut: 208, scaleLen: 176, frets: 15, hwNut: 8.4, hwEnd: 10.4, dots: [5, 7, 10, 12] },
    strings: { nut: [-5.4, -1.8, 1.8, 5.4], bridge: [-7.2, -2.4, 2.4, 7.2], w: [1.15, 1.15, 1.15, 1.15], anchor: 28.5 },
    head: { len: 40, hw: 13, end: 'crown', posts: [0.34, 0.7], postV: 7.6, tunerRx: 4.2, tunerRy: 3 },
    strum: { u: 57, edge: 39.5, vTip: 6 },
    details: function (env) {
      var S = env.S, u = env.uSaddle;
      var bridge = rect((u - 6.5) * S, -19 * S, 11 * S, 38 * S, 2.6 * S, { fill: ROSEWOOD, stroke: WOOD_INK, 'stroke-width': env.W_SMALL }, { id: 'bridge' });
      return { under: soundHole(env, 84, 12.5, [[3.4, 1.8]]).concat([bridge, saddleLine(env, 2.6)]), over: [pins(env, 1.25)] };
    }
  };

  // ---------------------------------------------------------------- generic: electric guitar and bass (solid bodies)
  function solidDetails(bridgeAt, neckAt, len, hh, plate) {
    return function (env) {
      var cover = A.luma(env.body) < 0.3 ? '#efe9d8' : '#2f3238';
      return {
        under: [pickup(env, 'pickup-bridge', bridgeAt, len, hh, cover), pickup(env, 'pickup-neck', neckAt, len, hh, cover), plateBridge(env, plate[0], plate[1], plate[2]),
                knob(env, 'knob-volume', bridgeAt - 4, 36.5, 5.2), knob(env, 'knob-tone', bridgeAt - 21, 41, 5.2)]
      };
    };
  }
  var ELECTRIC = {
    id: 'electric-guitar', LB: 140, centre: [190, 362], scale: 1, buttV: 1,
    body: [['M', 0, 1], ['C', 0, -30, 16, -54, 40, -54], ['C', 60, -54, 66, -40, 80, -39], ['C', 94, -38, 100, -47, 112, -47],
           ['C', 127, -47, 143, -46, 150, -37], ['C', 155, -30, 152, -24, 146, -24], ['C', 138, -24, 128, -22, 124, -12.5],
           ['L', 124, 12.5], ['C', 126, 21, 131, 23, 137, 26], ['C', 146, 30, 146, 42, 135, 43], ['C', 123, 44, 114, 46, 104, 46],
           ['C', 94, 46, 86, 40, 76, 40], ['C', 64, 40, 56, 56, 38, 56], ['C', 16, 56, 0, 34, 0, 1], ['Z']],
    neck: { uNut: 264, scaleLen: 228, frets: 21, hwNut: 8.2, hwEnd: 11, dots: [3, 5, 7, 9, 12, 15, 17, 19, 21], double: [12] },
    strings: { nut: [-5.9, -3.54, -1.18, 1.18, 3.54, 5.9], bridge: [-9, -5.4, -1.8, 1.8, 5.4, 9], w: [1.2, 1.05, 0.9, 0.78, 0.66, 0.58], anchor: 31, colour: '#eef0f2' },
    head: { len: 52, hw: 13.6, end: 'point', posts: [0.22, 0.47, 0.72], postV: 8.6, tunerRx: 4.6, tunerRy: 3.2, tunerFill: METAL },
    strum: { u: 72, edge: 40, vTip: 8 },
    details: function (env) {
      var cover = A.luma(env.body) < 0.3 ? '#efe9d8' : '#2f3238';
      return {
        under: [pickup(env, 'pickup-bridge', 54, 12, 14.5, cover), pickup(env, 'pickup-neck', 88, 12, 14.5, cover), plateBridge(env, 27, 43, 15.5),
                knob(env, 'knob-volume', 50, 37, 5.2), knob(env, 'knob-tone', 33, 41.5, 5.2)]
      };
    }
  };
  var BASS = {
    id: 'bass-guitar', LB: 152, centre: [186, 366], scale: 0.96, buttV: 1,
    body: [['M', 0, 1], ['C', 0, -30, 17, -53, 42, -53], ['C', 63, -53, 70, -39, 86, -38], ['C', 101, -37, 108, -46, 121, -46],
           ['C', 138, -46, 158, -46, 166, -37], ['C', 171, -30, 168, -24, 161, -24], ['C', 151, -24, 140, -22, 135, -12.5],
           ['L', 135, 12.5], ['C', 137, 21, 142, 23, 148, 26], ['C', 157, 30, 157, 42, 146, 43], ['C', 133, 44, 123, 45, 112, 45],
           ['C', 101, 45, 92, 39, 82, 39], ['C', 69, 39, 60, 55, 40, 55], ['C', 17, 55, 0, 34, 0, 1], ['Z']],
    neck: { uNut: 322, scaleLen: 290, frets: 20, hwNut: 7.8, hwEnd: 11.6, dots: [3, 5, 7, 9, 12, 15, 17, 19], double: [12] },
    strings: { nut: [-5.1, -1.7, 1.7, 5.1], bridge: [-8.4, -2.8, 2.8, 8.4], w: [2.1, 1.8, 1.5, 1.25], anchor: 27, colour: '#e3e6ea' },
    head: { len: 60, hw: 14.5, end: 'point', posts: [0.3, 0.64], postV: 8.4, tunerRx: 6.2, tunerRy: 4.4, tunerFill: METAL },
    strum: { u: 74, edge: 39.5, vTip: 9 },
    details: function (env) {
      var cover = A.luma(env.body) < 0.3 ? '#efe9d8' : '#2f3238';
      return {
        under: [pickup(env, 'pickup-bridge', 56, 9, 13.5, cover), pickup(env, 'pickup-neck', 90, 9, 13.5, cover), plateBridge(env, 23, 41, 14),
                knob(env, 'knob-volume', 52, 36.5, 5.2), knob(env, 'knob-tone', 35, 41, 5.2)]
      };
    }
  };

  // ---------------------------------------------------------------- registration
  function reg(spec, o) {
    A.addProp({
      id: spec.id, name: o.name, titleName: o.titleName, group: o.group, article: o.article || 'a',
      controls: [{ key: 'colour', label: o.colourLabel || 'Body colour', type: 'colour', def: o.colours[0], swatches: o.colours }]
        .concat(o.extra || []).concat([SIZE, tilt(o.tilt, 8, 30)]),
      build: function (opts) { opts.__id = spec.id; return stringed(spec, opts); }
    });
  }
  reg(ACOUSTIC, { name: 'Acoustic guitar', group: 'Guitars', article: 'an', tilt: 20, colours: ['#dfaa6b', '#f0d6a0', '#e58e3c', '#a8623a', '#5b4a44', '#f3efe6'] });
  reg(ELECTRIC, { name: 'Electric guitar', group: 'Guitars', article: 'an', tilt: 20, colours: ['#d9483b', '#f2c53d', '#f3efe6', '#35393f', '#3fa68c', '#e58e3c'] });
  reg(BASS, { name: 'Bass guitar', group: 'Guitars', tilt: 18, colours: ['#f2c53d', '#d9483b', '#35393f', '#f3efe6', '#3fa68c', '#a8623a'] });
  reg(UKE, { name: 'Ukulele', group: 'Guitars', tilt: 24, colours: ['#c98a4b', '#f0d6a0', '#f2a7b5', '#f2c53d', '#7fc8a9', '#8b5a3c'] });


  // the builder and its parts, for prop files that add more stringed instruments
  A.strings = {
    stringed: stringed, reg: reg, fretAt: fretAt, wob: wob,
    soundHole: soundHole, pins: pins, saddleLine: saddleLine, beltBridge: beltBridge, pickup: pickup, humbucker: humbucker,
    knob: knob, domeKnob: domeKnob, plateBridge: plateBridge, burstFinish: burstFinish,
    colours: { WOOD_INK: WOOD_INK, ROSEWOOD: ROSEWOOD, MAHOGANY: MAHOGANY, MAPLE: MAPLE, BONE: BONE, STRING: STRING, METAL: METAL, CHROME: CHROME, METAL_INK: METAL_INK, FRET: FRET }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
