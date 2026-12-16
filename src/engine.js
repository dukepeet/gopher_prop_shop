/* Gopher generator engine.
 *
 * Builds a layered SVG of the Go gopher with a prop. Pure string work, no DOM, so the same file runs
 * in a page and in Node. There are two base figures: the standing gopher, facing you (GOPHER_BASE, see
 * base-data.js), and the seated gopher, seen from behind (GOPHER_BASE_SEATED, see base-seated.js). Props
 * register themselves with GopherGen.addProp and say which figure they go with (props-*.js).
 */
(function (root) {
  'use strict';

  var BASES = { standing: root.GOPHER_BASE || (typeof require !== 'undefined' ? require('./base-data.js') : null) };
  var seated = root.GOPHER_BASE_SEATED;
  if (!seated && typeof require !== 'undefined') { try { seated = require('./base-seated.js'); } catch (e) { seated = null; } }
  if (seated) BASES.seated = seated;
  var BASE = BASES.standing;         // the figure being drawn: build() switches it for each prop
  var MARGIN = 17.72;                // canvas margin used by the base drawing
  var PROP_SHADOW = [-4, 6];         // offset of the prop's cast shadow on the belly
  var HAND_SHADOW = [-2.6, 3.4];     // offset of the shadow under a hand

  // ---------------------------------------------------------------- numbers, colours
  function n(x) {
    var s = (Math.round(x * 100) / 100).toString();
    return s === '-0' ? '0' : s;
  }
  function nums() {
    return Array.prototype.map.call(arguments, n).join(' ');
  }
  function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }

  function isHex(c) { return typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c); }
  function rgb(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function hex(v) {
    return '#' + v.map(function (x) { return ('0' + clamp(Math.round(x), 0, 255).toString(16)).slice(-2); }).join('');
  }
  /** blend colour a towards colour b by t (0..1) */
  function mix(a, b, t) {
    var A = rgb(a), B = rgb(b);
    return hex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
  }
  function darken(c, t) { return mix(c, '#000000', t); }
  function lighten(c, t) { return mix(c, '#ffffff', t); }
  /** the outline that goes with a fill: a much darker shade of the same hue, as in the base drawings */
  function inkOf(c) { return mix(darken(c, 0.6), '#394655', 0.12); }
  function luma(c) { var v = rgb(c); return (0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2]) / 255; }

  // ---------------------------------------------------------------- matrices
  var IDENT = [1, 0, 0, 1, 0, 0];
  function mul(a, b) {       // a after b
    return [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1],
            a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
            a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  }
  function apply(m, p) { return [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]]; }
  function translate(x, y) { return [1, 0, 0, 1, x, y]; }
  function rotate(deg) {
    var a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return [c, s, -s, c, 0, 0];
  }
  function scale(sx, sy) { return [sx, 0, 0, sy === undefined ? sx : sy, 0, 0]; }
  function skewX(deg) { return [1, 0, Math.tan(deg * Math.PI / 180), 1, 0, 0]; }
  function matStr(m) {
    return 'matrix(' + m.map(function (v) { return (Math.round(v * 1e5) / 1e5).toString(); }).join(',') + ')';
  }
  function parseTransform(s) {
    var m = IDENT, re = /(\w+)\s*\(([^)]*)\)/g, t;
    while ((t = re.exec(s || ''))) {
      var v = t[2].split(/[\s,]+/).filter(Boolean).map(Number), k;
      if (t[1] === 'matrix') k = v;
      else if (t[1] === 'translate') k = translate(v[0], v[1] || 0);
      else if (t[1] === 'scale') k = scale(v[0], v.length > 1 ? v[1] : v[0]);
      else if (t[1] === 'rotate') {
        k = rotate(v[0]);
        if (v.length === 3) k = mul(mul(translate(v[1], v[2]), k), translate(-v[1], -v[2]));
      } else if (t[1] === 'skewX') k = skewX(v[0]);
      else throw new Error('unsupported transform ' + t[1]);
      m = mul(m, k);
    }
    return m;
  }

  // ---------------------------------------------------------------- path sampling (for bounding boxes)
  var TOK = /([MmLlHhVvCcSsQqTtAaZz])|(-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/g;
  function arcPoints(p0, rx, ry, rotDeg, large, sweep, p1, steps) {
    // SVG endpoint arc -> points (implementation notes F.6.5 of the SVG spec)
    if (!rx || !ry) return [p1];
    var phi = rotDeg * Math.PI / 180, c = Math.cos(phi), s = Math.sin(phi);
    var dx = (p0[0] - p1[0]) / 2, dy = (p0[1] - p1[1]) / 2;
    var x1 = c * dx + s * dy, y1 = -s * dx + c * dy;
    rx = Math.abs(rx); ry = Math.abs(ry);
    var lam = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
    if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
    var num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1;
    var den = rx * rx * y1 * y1 + ry * ry * x1 * x1;
    var co = Math.sqrt(Math.max(0, num / den)) * (large === sweep ? -1 : 1);
    var cx1 = co * rx * y1 / ry, cy1 = -co * ry * x1 / rx;
    var cx = c * cx1 - s * cy1 + (p0[0] + p1[0]) / 2, cy = s * cx1 + c * cy1 + (p0[1] + p1[1]) / 2;
    var ang = function (ux, uy, vx, vy) {
      var a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
      return a;
    };
    var th1 = ang(1, 0, (x1 - cx1) / rx, (y1 - cy1) / ry);
    var dth = ang((x1 - cx1) / rx, (y1 - cy1) / ry, (-x1 - cx1) / rx, (-y1 - cy1) / ry);
    if (!sweep && dth > 0) dth -= 2 * Math.PI;
    if (sweep && dth < 0) dth += 2 * Math.PI;
    var out = [];
    for (var i = 1; i <= steps; i++) {
      var t = th1 + dth * i / steps;
      out.push([cx + rx * Math.cos(t) * c - ry * Math.sin(t) * s, cy + rx * Math.cos(t) * s + ry * Math.sin(t) * c]);
    }
    return out;
  }
  /** points along a path, in the path's own coordinates */
  function samplePath(d, steps) {
    steps = steps || 10;
    var toks = [], t;
    TOK.lastIndex = 0;
    while ((t = TOK.exec(d))) toks.push(t[1] ? t[1] : parseFloat(t[2]));
    var i = 0, cmd = null, cur = [0, 0], start = [0, 0], lastC = null, lastQ = null, out = [];
    function num() { return toks[i++]; }
    function cubic(p0, p1, p2, p3) {
      for (var k = 1; k <= steps; k++) {
        var u = k / steps, m = 1 - u;
        out.push([m * m * m * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u * u * u * p3[0],
                  m * m * m * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u * u * u * p3[1]]);
      }
    }
    while (i < toks.length) {
      if (typeof toks[i] === 'string') {
        cmd = toks[i++];
        if (cmd === 'Z' || cmd === 'z') { cur = start; out.push(cur); lastC = lastQ = null; continue; }
      }
      var rel = cmd === cmd.toLowerCase(), c = cmd.toUpperCase(), ox = rel ? cur[0] : 0, oy = rel ? cur[1] : 0, p, a, b, q;
      if (c === 'M') {
        cur = start = [num() + ox, num() + oy]; out.push(cur); cmd = rel ? 'l' : 'L'; lastC = lastQ = null;
      } else if (c === 'L') {
        cur = [num() + ox, num() + oy]; out.push(cur); lastC = lastQ = null;
      } else if (c === 'H') {
        cur = [num() + ox, cur[1]]; out.push(cur); lastC = lastQ = null;
      } else if (c === 'V') {
        cur = [cur[0], num() + oy]; out.push(cur); lastC = lastQ = null;
      } else if (c === 'C') {
        a = [num() + ox, num() + oy]; b = [num() + ox, num() + oy]; p = [num() + ox, num() + oy];
        cubic(cur, a, b, p); lastC = b; lastQ = null; cur = p;
      } else if (c === 'S') {
        a = lastC ? [2 * cur[0] - lastC[0], 2 * cur[1] - lastC[1]] : cur;
        b = [num() + ox, num() + oy]; p = [num() + ox, num() + oy];
        cubic(cur, a, b, p); lastC = b; lastQ = null; cur = p;
      } else if (c === 'Q' || c === 'T') {
        q = c === 'Q' ? [num() + ox, num() + oy] : (lastQ ? [2 * cur[0] - lastQ[0], 2 * cur[1] - lastQ[1]] : cur);
        p = [num() + ox, num() + oy];
        cubic(cur, [cur[0] + 2 * (q[0] - cur[0]) / 3, cur[1] + 2 * (q[1] - cur[1]) / 3],
              [p[0] + 2 * (q[0] - p[0]) / 3, p[1] + 2 * (q[1] - p[1]) / 3], p);
        lastQ = q; lastC = null; cur = p;
      } else if (c === 'A') {
        var rx = num(), ry = num(), rot = num(), large = num(), sweep = num();
        p = [num() + ox, num() + oy];
        out.push.apply(out, arcPoints(cur, rx, ry, rot, !!large, !!sweep, p, steps * 2));
        cur = p; lastC = lastQ = null;
      } else {
        throw new Error('unsupported path command ' + cmd);
      }
    }
    return out;
  }

  // ---------------------------------------------------------------- a tiny SVG tree
  /** element node; `style` may be an object. Extra flags: noBBox (leave out of the canvas fit) */
  function el(tag, attrs, kids) {
    return { tag: tag, attrs: attrs || {}, kids: kids ? [].concat(kids).filter(Boolean) : [] };
  }
  function g(attrs, kids) { return el('g', attrs, kids); }
  function path(d, style, attrs) { return el('path', Object.assign({ d: d, style: style }, attrs || {})); }
  function circle(cx, cy, r, style, attrs) {
    return el('circle', Object.assign({ cx: n(cx), cy: n(cy), r: n(r), style: style }, attrs || {}));
  }
  function ellipse(cx, cy, rx, ry, style, attrs) {
    return el('ellipse', Object.assign({ cx: n(cx), cy: n(cy), rx: n(rx), ry: n(ry), style: style }, attrs || {}));
  }
  function rect(x, y, w, h, r, style, attrs) {
    var a = { x: n(x), y: n(y), width: n(w), height: n(h), style: style };
    if (r) a.rx = n(r);
    return el('rect', Object.assign(a, attrs || {}));
  }
  function line(x1, y1, x2, y2, style, attrs) {
    return path('M ' + nums(x1, y1) + ' L ' + nums(x2, y2), style, attrs);
  }
  function raw(markup) { return { raw: markup }; }

  function styleStr(s) {
    if (typeof s === 'string') return s;
    return Object.keys(s).filter(function (k) { return s[k] !== undefined && s[k] !== null; }).map(function (k) {
      return k + ':' + (typeof s[k] === 'number' ? n(s[k]) : s[k]);
    }).join(';');
  }
  function esc(v) { return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  var FLAGS = { noBBox: 1, text: 1 };
  function serialise(node, depth, out) {
    var pad = new Array(depth + 1).join('  ');
    if (node.raw !== undefined) { out.push(pad + node.raw); return; }
    var a = node.attrs, s = '<' + node.tag;
    if (a.id) s += ' id="' + esc(a.id) + '"';
    Object.keys(a).forEach(function (k) {
      if (k === 'id' || FLAGS[k] || a[k] === undefined || a[k] === null) return;
      s += ' ' + k + '="' + esc(k === 'style' ? styleStr(a[k]) : a[k]) + '"';
    });
    if (a.text !== undefined) { out.push(pad + s + '>' + esc(a.text) + '</' + node.tag + '>'); return; }
    if (!node.kids.length) { out.push(pad + s + '/>'); return; }
    out.push(pad + s + '>');
    node.kids.forEach(function (k) { serialise(k, depth + 1, out); });
    out.push(pad + '</' + node.tag + '>');
  }

  // ---------------------------------------------------------------- bounding boxes
  function Box() { this.x0 = Infinity; this.y0 = Infinity; this.x1 = -Infinity; this.y1 = -Infinity; }
  Box.prototype.add = function (p, pad) {
    pad = pad || 0;
    if (p[0] - pad < this.x0) this.x0 = p[0] - pad;
    if (p[1] - pad < this.y0) this.y0 = p[1] - pad;
    if (p[0] + pad > this.x1) this.x1 = p[0] + pad;
    if (p[1] + pad > this.y1) this.y1 = p[1] + pad;
  };
  function styleObj(s) {
    if (!s) return {};
    if (typeof s !== 'string') return s;
    var o = {};
    s.split(';').forEach(function (kv) { var i = kv.indexOf(':'); if (i > 0) o[kv.slice(0, i).trim()] = kv.slice(i + 1).trim(); });
    return o;
  }
  function measure(node, m, inh, box) {
    if (node.raw !== undefined || node.attrs.noBBox) return;
    var a = node.attrs, st = styleObj(a.style);
    if (st.display === 'none') return;
    if (a.transform) m = mul(m, parseTransform(a.transform));
    var stroke = st.stroke !== undefined ? st.stroke : inh.stroke;
    var sw = st['stroke-width'] !== undefined ? parseFloat(st['stroke-width']) : inh.sw;
    if (node.tag === 'g') {
      node.kids.forEach(function (k) { measure(k, m, { stroke: stroke, sw: sw }, box); });
      return;
    }
    var pad = stroke && stroke !== 'none' ? (sw || 1) / 2 * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) : 0;
    var pts = [], i, t;
    if (node.tag === 'path') pts = samplePath(a.d);
    else if (node.tag === 'circle' || node.tag === 'ellipse') {
      var rx = parseFloat(a.r !== undefined ? a.r : a.rx), ry = parseFloat(a.r !== undefined ? a.r : a.ry);
      for (i = 0; i < 24; i++) { t = i / 12 * Math.PI; pts.push([parseFloat(a.cx) + rx * Math.cos(t), parseFloat(a.cy) + ry * Math.sin(t)]); }
    } else if (node.tag === 'rect') {
      var x = parseFloat(a.x), y = parseFloat(a.y), w = parseFloat(a.width), h = parseFloat(a.height);
      pts = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    }
    pts.forEach(function (p) { box.add(apply(m, p), pad); });
  }

  // ---------------------------------------------------------------- hands
  /** matrix that lays a paddle from `base` to `tip` (world coordinates) with the given fill width */
  function poseMatrix(which, pose) {
    var fr = BASE.paddles[which].frame, len = fr.bx - fr.tx;
    var dx = pose.tip[0] - pose.base[0], dy = pose.tip[1] - pose.base[1], L = Math.hypot(dx, dy);
    var e1 = [dx / len, dy / len];
    var nx = -dy / L, ny = dx / L;
    if (pose.flip) { nx = -nx; ny = -ny; }
    var k = (pose.width || 19) / fr.w;
    var a = -e1[0], b = -e1[1], c = nx * k, d = ny * k;
    return [a, b, c, d, pose.base[0] - a * fr.bx - c * fr.by, pose.base[1] - b * fr.bx - d * fr.by];
  }
  function handGroup(which, m, id) {
    var p = BASE.paddles[which];
    return g({ id: id, transform: matStr(m) }, [
      path(p.fill, { fill: '#e1d6b9' }), path(p.outline, { fill: '#394655' })]);
  }
  function handShadow(which, m, id) {
    var p = BASE.paddles[which];
    var ms = m.slice(); ms[4] += HAND_SHADOW[0]; ms[5] += HAND_SHADOW[1];
    return g({ id: id, transform: matStr(ms) }, [path(p.fill, null), path(p.outline, null)]);
  }

  /** x of the torso's left or right edge at height y (fill edge, inside the outline) */
  function edgeX(side, y) {
    var e = BASE.edge, ys = e.y, v = e[side];
    if (y <= ys[0]) return v[0];
    if (y >= ys[ys.length - 1]) return v[v.length - 1];
    var i = Math.floor((y - ys[0]) / (ys[1] - ys[0])), t = (y - ys[i]) / (ys[i + 1] - ys[i]);
    return v[i] + (v[i + 1] - v[i]) * t;
  }

  // ---------------------------------------------------------------- eyes
  function centroid(P) {
    var x = 0, y = 0;
    P.forEach(function (p) { x += p[0]; y += p[1]; });
    return [x / P.length, y / P.length];
  }
  /** distance from p to the polygon's edge, negative when p lies outside */
  function clearance(P, p) {
    var inside = false, best = Infinity;
    for (var i = 0, j = P.length - 1; i < P.length; j = i++) {
      var a = P[j], b = P[i];
      if ((b[1] > p[1]) !== (a[1] > p[1]) && p[0] < (a[0] - b[0]) * (p[1] - b[1]) / (a[1] - b[1]) + b[0]) inside = !inside;
      var dx = b[0] - a[0], dy = b[1] - a[1], t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1);
      t = clamp(t, 0, 1);
      best = Math.min(best, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy));
    }
    return inside ? best : -best;
  }
  /**
   * where a pupil sits when the gopher looks at `target` (world point), or its drawn position when target is null.
   * The pupil starts from a point between the eye's middle and its drawn position (the 3/4 view keeps the far
   * pupil towards the outer edge, as the source drawings do) and moves towards the target, staying inside the white.
   */
  function aimPupil(eye, target, amount) {
    var p0 = [eye.pupil[0], eye.pupil[1]], r = eye.pupil[2];
    if (!target) return p0;
    // an elliptical pupil (an eye seen from the side) is worked out where it is a unit circle, then mapped back
    var q = eye.pupilShape, toU = function (p) { return p; }, fromU = toU, white = eye.white, need = r + 2, hi = 120;
    if (q) {
      var det = q[0] * q[3] - q[1] * q[2];
      toU = function (p) { return [(q[3] * p[0] - q[2] * p[1]) / det, (-q[1] * p[0] + q[0] * p[1]) / det]; };
      fromU = function (p) { return [q[0] * p[0] + q[2] * p[1], q[1] * p[0] + q[3] * p[1]]; };
      white = eye.white.map(toU); p0 = toU(p0); target = toU(target); need = 1.2; hi = 60;
    }
    var C = centroid(white), A = [C[0] + 0.6 * (p0[0] - C[0]), C[1] + 0.6 * (p0[1] - C[1])];
    var dx = target[0] - A[0], dy = target[1] - A[1], L = Math.hypot(dx, dy) || 1, u = [dx / L, dy / L];
    var lo = 0;
    if (clearance(white, A) < need) return fromU(p0);
    for (var i = 0; i < 24; i++) {
      var mid = (lo + hi) / 2;
      if (clearance(white, [A[0] + u[0] * mid, A[1] + u[1] * mid]) >= need) lo = mid; else hi = mid;
    }
    var t = lo * (amount === undefined ? 0.85 : amount);
    return fromU([A[0] + u[0] * t, A[1] + u[1] * t]);
  }
  /**
   * eyelids, as in the source's worried gopher (vector/science/mistake.svg): the top of each eye is cut off along a
   * lid line, which becomes the eye's new top outline. Above the line the eye is simply not drawn, so the head
   * and its outline show through, including where the far eye bulges past the head.
   * Returns the clip that keeps the eyes below their lids, and the lid lines.
   */
  var LIDS = { focused: { outer: 0.3, inner: 0.4 }, dreamy: { outer: 0.53, inner: 0.47 } };
  function eyelids(mood, defs) {
    var lid = LIDS[mood];
    if (!lid) return null;
    var below = [], lines = [];
    BASE.eyes.forEach(function (eye, i) {
      var xs = eye.white.map(function (p) { return p[0]; }), ys = eye.white.map(function (p) { return p[1]; });
      var x0 = Math.min.apply(null, xs) - 20, x1 = Math.max.apply(null, xs) + 20, y0 = Math.min.apply(null, ys), h = Math.max.apply(null, ys) - y0;
      // the inner corner is the one towards the snout: right for the near eye, left for the far eye
      var yl = y0 + h * (i === 0 ? lid.outer : lid.inner), yr = y0 + h * (i === 0 ? lid.inner : lid.outer);
      below.push(el('path', { d: 'M ' + nums(x0, yl) + ' L ' + nums(x1, yr) + ' L ' + nums(x1, y0 + h + 40) + ' L ' + nums(x0, y0 + h + 40) + ' Z' }));
      defs.push(el('clipPath', { id: 'clip-eye-' + eye.name }, [el('path', { d: eye.outline.d, transform: eye.outline.m })]));
      lines.push(g({ id: 'eyelid-' + eye.name, 'clip-path': 'url(#clip-eye-' + eye.name + ')' }, [
        path('M ' + nums(x0, yl) + ' L ' + nums(x1, yr), { fill: 'none', stroke: '#394655', 'stroke-width': n(eye.ring * 1.6), 'stroke-linecap': 'round' })]));
    });
    defs.push(el('clipPath', { id: 'clip-below-lids' }, below));
    return { clip: 'url(#clip-below-lids)', lines: lines };
  }
  function pupils(target) {
    return BASE.eyes.map(function (eye) {
      var p = aimPupil(eye, target), r = eye.pupil[2], l = eye.light, q = eye.pupilShape;
      if (q) {
        return g({ id: 'pupil-' + eye.name }, [
          el('ellipse', { cx: '0', cy: '0', rx: '1', ry: '1', transform: matStr([q[0], q[1], q[2], q[3], p[0], p[1]]), style: { fill: BASE.pupilFill } })]);
      }
      return g({ id: 'pupil-' + eye.name }, [
        circle(p[0], p[1], r, { fill: BASE.pupilFill }),
        circle(p[0] + l[0], p[1] + l[1], l[2], { fill: '#ffffff' })]);
    });
  }

  // ---------------------------------------------------------------- props registry
  var props = [], byId = {};
  /**
   * def: { id, name, group, article, controls: [...], build(o, api), base }
   * base is 'standing' (the default: the gopher faces you and holds the prop) or 'seated' (seen from behind,
   * on a stool, at whatever the prop is: the prop is drawn behind the gopher).
   * build returns { prop: [nodes], back: [nodes], top: [nodes], silhouette: [shape nodes], defs: [nodes],
   *                 hands: { near: pose | 'rest', far: pose | 'rest' } }
   * A pose is { base: [x, y], tip: [x, y], width, flip, behind }. 'rest' keeps the base drawing's pose: standing,
   * the near hand on the belly and the far hand peeking out from behind the body; seated, the near hand reaching
   * forward and the far hand out of sight behind the body. 'hidden' leaves a hand out.
   * behind: true draws the hand behind the body.
   */
  var FACE = [
    { key: 'look', label: 'Eyes', type: 'choice', def: 'prop', choices: [{ value: 'prop', label: 'On the prop' }, { value: 'you', label: 'At you' }] },
    { key: 'mood', label: 'Eyelids', type: 'choice', def: 'open', choices: [{ value: 'open', label: 'Open' }, { value: 'focused', label: 'Focused' }, { value: 'dreamy', label: 'Dreamy' }] }];
  function addProp(def) {
    var face = FACE.map(function (c) { return Object.assign({}, c, { def: (def.face && def.face[c.key]) || c.def }); });
    def.controls = def.controls.concat(face);
    // a prop with an id that is already taken replaces the earlier one, in its place
    if (byId[def.id]) props.splice(props.indexOf(byId[def.id]), 1, def); else props.push(def);
    byId[def.id] = def;
  }
  function removeProp(id) {
    if (!byId[id]) return;
    props.splice(props.indexOf(byId[id]), 1);
    delete byId[id];
  }

  function defaults(id) {
    var o = {};
    byId[id].controls.forEach(function (c) { o[c.key] = c.def; });
    return o;
  }
  /** keep only known keys, coerce and clamp every value: options may come from a link or saved state */
  function sanitise(id, opts) {
    var o = defaults(id);
    opts = opts || {};
    byId[id].controls.forEach(function (c) {
      var v = opts[c.key];
      if (v === undefined || v === null) return;
      if (c.type === 'range') { v = Number(v); if (isFinite(v)) o[c.key] = clamp(v, c.min, c.max); }
      else if (c.type === 'colour') { if (isHex(v)) o[c.key] = v.toLowerCase(); }
      else if (c.type === 'toggle') o[c.key] = !!v;
      else if (c.type === 'choice') { if (c.choices.some(function (ch) { return ch.value === v; })) o[c.key] = v; }
    });
    return o;
  }

  // ---------------------------------------------------------------- compose
  function layer(id, label, extra, kids) {
    return g(Object.assign({ id: id, 'inkscape:groupmode': 'layer', 'inkscape:label': label }, extra || {}), kids);
  }
  function blacken(node, offset) {
    // copy of a silhouette shape for use as a shadow: black fill and stroke, same geometry
    var a = Object.assign({}, node.attrs), st = styleObj(a.style);
    a.style = { fill: '#000000', stroke: st['stroke-width'] ? '#000000' : undefined, 'stroke-width': st['stroke-width'], 'stroke-linejoin': st['stroke-width'] ? 'round' : undefined };
    delete a.id;
    return el(node.tag, a);
  }
  function bare(node) {
    var a = Object.assign({}, node.attrs);
    delete a.style; delete a.id;
    return el(node.tag, a);
  }

  function build(id, opts) {
    var def = byId[id];
    if (!def) throw new Error('unknown prop ' + id);
    var o = sanitise(id, opts), prev = BASE, fig = def.base || 'standing';
    if (!BASES[fig]) throw new Error('prop ' + id + ' needs the ' + fig + ' gopher, which is not loaded');
    BASE = BASES[fig];
    try { return compose(def, o); } finally { BASE = prev; }
  }

  function handMatrix(which, pose) {
    if (pose === 'hidden') return null;
    return pose === 'rest' ? BASE.paddles[which].rest || null : poseMatrix(which, pose);   // no rest pose: not drawn
  }

  function compose(def, o) {
    var res = def.build(o, api);
    var hands = res.hands || {};
    var near = hands.near || 'rest', far = hands.far || 'rest';
    var nearM = handMatrix('near', near), farM = handMatrix('far', far);
    var sil = res.silhouette || [];
    var seatedFig = BASE.kind === 'seated';

    var torso = el('path', { d: BASE.torsoClip.d, transform: BASE.torsoClip.transform });
    var defs = [el('clipPath', { id: 'clip-torso' }, [torso])];
    // hand shadows fall on the belly and the prop (standing), or only on the prop (seated: the prop is behind)
    defs.push(el('clipPath', { id: 'clip-surfaces' }, (seatedFig ? [] : [el('path', torso.attrs)]).concat(sil.map(bare))));
    (res.defs || []).forEach(function (d) { defs.push(d); });

    var look = o.look === 'you' ? null : (res.look || null);
    var lids = eyelids(o.mood, defs);
    var phones = !!res.headphones;
    var nearG = nearM && handGroup('near', nearM, 'gopher-hand-near');
    var farG = farM && handGroup('far', farM, 'gopher-hand-far');
    var shadows = [];
    if (farM && (seatedFig ? far !== 'rest' && !far.behind : far !== 'rest')) shadows.push(handShadow('far', farM, 'gopher-hand-far-shadow'));
    if (nearM && !(near.behind)) shadows.push(handShadow('near', nearM, 'gopher-hand-near-shadow'));
    var shadowG = shadows.length && (!seatedFig || sil.length)
      ? g({ id: 'gopher-hand-shadows', style: { opacity: 0.1, fill: '#000000' }, 'clip-path': 'url(#clip-surfaces)' }, shadows) : null;
    var layers = seatedFig ? seatedLayers(def, o, res, { near: near, far: far, nearG: nearG, farG: farG, shadowG: shadowG, look: look, lids: lids, phones: phones })
      : standingLayers(def, o, res, { near: near, far: far, nearG: nearG, farG: farG, shadowG: shadowG, look: look, lids: lids, phones: phones });

    // fit the canvas: base drawing, both hands, and everything the prop drew
    var box = new Box();
    box.add([BASE.bbox[0], BASE.bbox[1]]); box.add([BASE.bbox[2], BASE.bbox[3]]);
    if (phones) ['backBox', 'frontBox'].forEach(function (k) { var b = BASE.headphones[k]; box.add([b[0], b[1]]); box.add([b[2], b[3]]); });
    if (nearG) measure(nearG, IDENT, {}, box);
    if (farG) measure(farG, IDENT, {}, box);
    [res.back, res.prop, res.top].forEach(function (list) {
      (list || []).forEach(function (nd) { measure(nd, IDENT, {}, box); });
    });
    (res.bbox || []).forEach(function (b) { box.add([b[0], b[1]]); box.add([b[2], b[3]]); });
    var vb = [box.x0 - MARGIN, box.y0 - MARGIN, box.x1 - box.x0 + 2 * MARGIN, box.y1 - box.y0 + 2 * MARGIN];

    var title = def.title || 'Gopher with ' + (def.article || 'a') + ' ' + (def.titleName || def.name.toLowerCase());
    var svg = el('svg', {
      xmlns: 'http://www.w3.org/2000/svg', 'xmlns:inkscape': 'http://www.inkscape.org/namespaces/inkscape',
      viewBox: nums.apply(null, vb), width: n(vb[2]), height: n(vb[3])
    }, [el('title', { text: title }), el('defs', null, defs)].concat(layers));
    // the comment delimiters are assembled so this file can sit inside an inline script element
    var out = ['<' + '!-- ' + title + '. Made with Gopher Prop Shop. Gopher artwork from github.com/egonelbre/gophers',
               '     (' + (BASE.source || 'vector/party/music.svg') + ', CC0); the Go gopher was designed by Renee French. --' + '>'];
    serialise(svg, 0, out);
    // the same drawing without its root element, for embedding in a larger SVG
    var inner = [];
    [el('defs', null, defs)].concat(layers).forEach(function (nd) { serialise(nd, 0, inner); });
    return { svg: out.join('\n') + '\n', inner: inner.join('\n'), viewBox: vb, title: title, options: o, id: def.id, layers: layers.length };
  }

  /** the standing gopher, facing you, holding the prop in front of its belly */
  function standingLayers(def, o, res, h) {
    var T = BASE.layerTransform, L = BASE.layers, sil = res.silhouette || [], lids = h.lids;
    var farBehind = h.far === 'rest' || !!(h.far && h.far.behind);
    var layers = [];
    if (h.phones) layers.push(layer('layer-headphones-back', 'headphones-back', null, [raw(BASE.headphones.back)]));
    if (res.back && res.back.length) layers.push(layer('layer-prop-back', def.id + '-back', null, res.back));
    // the far hand at rest sits behind everything in the body layer; un-translate it there
    var bodyKids = [];
    if (farBehind && h.farG) {
      bodyKids.push(g({ transform: 'translate(' + BASE.layerT[0] + ',' + BASE.layerT[1] + ')' }, [h.farG]));
    }
    bodyKids.push(raw(L.body));
    layers.push(layer('layer-gopher-body', 'gopher-body', { transform: T.body }, bodyKids));
    layers.push(layer('layer-gopher-shadow', 'gopher-shadow', { transform: T.shadow, style: { opacity: BASE.layerOpacity.shadow } }, [raw(L.shadow)]));
    if (sil.length) {
      layers.push(layer('layer-prop-shadow', def.id + '-shadow', { style: { opacity: 0.07 }, 'clip-path': 'url(#clip-torso)' }, [
        g({ transform: 'translate(' + nums(PROP_SHADOW[0], PROP_SHADOW[1]).replace(' ', ',') + ')' }, sil.map(blacken))]));
    }
    var eyes = [g({ transform: T.face }, [raw(L.face)])].concat(pupils(h.look));
    layers.push(layer('layer-gopher-face', 'gopher-face', null, lids ? [g({ 'clip-path': lids.clip }, eyes)] : eyes));
    var eyeShadow = [g({ transform: T.eyeShadow || undefined }, [raw(L.eyeShadow)])];
    layers.push(layer('layer-gopher-eye-shadow', 'gopher-eye-shadow', { style: { opacity: BASE.layerOpacity.eyeShadow } },
      lids ? [g({ 'clip-path': lids.clip }, eyeShadow)] : eyeShadow));
    if (lids) layers.push(layer('layer-gopher-eyelids', 'gopher-eyelids', null, lids.lines));
    layers.push(layer('layer-gopher-mouth', 'gopher-mouth', { transform: T.mouth }, [raw(L.mouth)]));
    layers.push(layer('layer-prop', def.id, null, res.prop || []));
    var handKids = [];
    if (h.shadowG) handKids.push(h.shadowG);
    if (!farBehind && h.farG) handKids.push(h.farG);
    if (h.nearG) handKids.push(h.nearG);
    layers.push(layer('layer-gopher-hands', 'gopher-hands', null, handKids));
    if (res.top && res.top.length) layers.push(layer('layer-prop-top', def.id + '-top', null, res.top));
    if (h.phones) layers.push(layer('layer-headphones', 'headphones', null, [raw(BASE.headphones.front)]));
    return layers;
  }

  /** the seated gopher, seen from behind: the prop stands in front of it, so it is drawn first */
  function seatedLayers(def, o, res, h) {
    var L = BASE.layers, lids = h.lids, layers = [];
    if (res.back && res.back.length) layers.push(layer('layer-prop-back', def.id + '-back', null, res.back));
    layers.push(layer('layer-prop', def.id, null, res.prop || []));
    if (h.shadowG) layers.push(layer('layer-gopher-hand-shadows', 'gopher-hand-shadows', null, [h.shadowG]));
    if (h.phones) layers.push(layer('layer-headphones-back', 'headphones-back', null, [raw(BASE.headphones.back)]));
    var backKids = [];
    if (h.farG && h.far !== 'rest' && h.far.behind) backKids.push(h.farG);
    if (h.nearG && h.near !== 'rest' && h.near.behind) backKids.push(h.nearG);
    backKids.push(raw(L.back));
    layers.push(layer('layer-gopher-back', 'gopher-back', null, backKids));
    if (res.stool !== false) layers.push(layer('layer-stool', 'stool', null, res.stool ? res.stool : [raw(L.stool)]));
    layers.push(layer('layer-gopher-body', 'gopher-body', null, [raw(L.body)]));
    var eye = [raw(L.eye)].concat(pupils(h.look));
    layers.push(layer('layer-gopher-face', 'gopher-face', null, lids ? [g({ 'clip-path': lids.clip }, eye)] : eye));
    if (lids) layers.push(layer('layer-gopher-eyelids', 'gopher-eyelids', null, lids.lines));
    layers.push(layer('layer-gopher-ear', 'gopher-ear', null, [raw(L.ear)]));
    var front = [raw(L.front)];
    if (h.farG && !(h.far !== 'rest' && h.far.behind)) front.push(h.farG);
    if (h.nearG && !(h.near !== 'rest' && h.near.behind)) front.push(h.nearG);
    layers.push(layer('layer-gopher-hands', 'gopher-hands', null, front));
    if (res.top && res.top.length) layers.push(layer('layer-prop-top', def.id + '-top', null, res.top));
    if (h.phones) layers.push(layer('layer-headphones', 'headphones', null, [raw(BASE.headphones.front)]));
    return layers;
  }

  /** the box that holds every canvas this prop can produce, across the ends of its sliders */
  function extent(id) {
    var combos = [{}];
    byId[id].controls.forEach(function (c) {
      if (c.type !== 'range' && c.type !== 'toggle') return;
      var next = [];
      combos.forEach(function (o) {
        (c.type === 'range' ? [c.min, c.max] : [false, true]).forEach(function (v) { var p = Object.assign({}, o); p[c.key] = v; next.push(p); });
      });
      combos = next;
    });
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    combos.forEach(function (o) {
      var vb = build(id, o).viewBox;
      x0 = Math.min(x0, vb[0]); y0 = Math.min(y0, vb[1]); x1 = Math.max(x1, vb[0] + vb[2]); y1 = Math.max(y1, vb[1] + vb[3]);
    });
    return [x0, y0, x1 - x0, y1 - y0];
  }

  /** a local drawing frame: origin at (cx, cy) in world units, rotated by deg, coordinates scaled by s */
  function frame(cx, cy, deg, s) {
    var a = deg * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
    return {
      s: s,
      tf: 'translate(' + n(cx) + ',' + n(cy) + ')' + (deg ? ' rotate(' + n(deg) + ')' : ''),
      /** local design point -> world */
      W: function (x, y) { return [cx + s * (x * c - y * sn), cy + s * (x * sn + y * c)]; },
      /** scaled numbers for path data */
      k: function () { return Array.prototype.map.call(arguments, function (v) { return n(v * s); }).join(' '); }
    };
  }
  /** a round bar: dark outline stroke with the colour stroke on top */
  function tube(d, colour, w, ink, id) {
    return g(id ? { id: id } : null, [
      path(d, { fill: 'none', stroke: ink || inkOf(colour), 'stroke-width': w + 2.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      path(d, { fill: 'none', stroke: colour, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })]);
  }
  var ctl = {
    size: function (lo, hi) { return { key: 'size', label: 'Size', type: 'range', min: lo || 85, max: hi || 115, step: 1, def: 100, unit: '%' }; },
    tilt: function (def, lo, hi, label) { return { key: 'tilt', label: label || 'Tilt', type: 'range', min: lo, max: hi, step: 1, def: def, unit: '\u00b0' }; },
    colour: function (label, swatches, key) { return { key: key || 'colour', label: label, type: 'colour', def: swatches[0], swatches: swatches }; },
    toggle: function (key, label, def) { return { key: key, label: label, type: 'toggle', def: def }; }
  };

  var api = {
    MARGIN: MARGIN, bases: BASES,
    n: n, nums: nums, clamp: clamp, mix: mix, darken: darken, lighten: lighten, inkOf: inkOf, luma: luma, isHex: isHex,
    mul: mul, apply: apply, translate: translate, rotate: rotate, scale: scale, skewX: skewX, matStr: matStr,
    el: el, g: g, path: path, circle: circle, ellipse: ellipse, rect: rect, line: line, raw: raw,
    edgeX: edgeX, samplePath: samplePath, frame: frame, tube: tube, ctl: ctl, aimPupil: aimPupil,
    addProp: addProp, removeProp: removeProp, props: props, get: function (id) { return byId[id]; },
    defaults: defaults, sanitise: sanitise, build: build, extent: extent
  };
  // the figure being drawn, while a prop's build() runs (the standing gopher otherwise)
  Object.defineProperty(api, 'BASE', { get: function () { return BASE; }, enumerable: true });
  root.GopherGen = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
