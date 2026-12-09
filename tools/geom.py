"""Small SVG geometry helpers: path parsing/sampling and affine transforms (no third-party deps)."""
import re, math

def mat_mul(a, b):
    # matrices as (a,b,c,d,e,f) meaning [[a,c,e],[b,d,f],[0,0,1]]; returns a∘b (apply b first)
    a1, b1, c1, d1, e1, f1 = a
    a2, b2, c2, d2, e2, f2 = b
    return (a1 * a2 + c1 * b2, b1 * a2 + d1 * b2,
            a1 * c2 + c1 * d2, b1 * c2 + d1 * d2,
            a1 * e2 + c1 * f2 + e1, b1 * e2 + d1 * f2 + f1)

IDENT = (1.0, 0.0, 0.0, 1.0, 0.0, 0.0)

def parse_transform(s):
    m = IDENT
    if not s:
        return m
    for name, args in re.findall(r'(\w+)\s*\(([^)]*)\)', s):
        v = [float(x) for x in re.split(r'[\s,]+', args.strip()) if x]
        if name == 'matrix':
            t = tuple(v)
        elif name == 'translate':
            t = (1, 0, 0, 1, v[0], v[1] if len(v) > 1 else 0)
        elif name == 'scale':
            t = (v[0], 0, 0, v[1] if len(v) > 1 else v[0], 0, 0)
        elif name == 'rotate':
            a = math.radians(v[0])
            c, s_ = math.cos(a), math.sin(a)
            t = (c, s_, -s_, c, 0, 0)
            if len(v) == 3:
                cx, cy = v[1], v[2]
                t = mat_mul(mat_mul((1, 0, 0, 1, cx, cy), t), (1, 0, 0, 1, -cx, -cy))
        else:
            raise ValueError('unsupported transform ' + name)
        m = mat_mul(m, t)
    return m

def apply(m, p):
    a, b, c, d, e, f = m
    x, y = p
    return (a * x + c * y + e, b * x + d * y + f)

TOK = re.compile(r'([MmLlHhVvCcSsQqTtAaZz])|(-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)')

def parse_path(d):
    """Return list of subpaths; each subpath is a list of cubic segments (p0,p1,p2,p3) in absolute coords, plus closed flag."""
    toks = TOK.findall(d)
    i = 0
    cmd = None
    cur = (0.0, 0.0)
    start = (0.0, 0.0)
    subs = []
    segs = None
    last_c2 = None
    def num():
        nonlocal i
        while toks[i][0]:
            raise ValueError('expected number')
        v = float(toks[i][1]); i += 1
        return v
    def line(p, q):
        return (p, (p[0] + (q[0] - p[0]) / 3, p[1] + (q[1] - p[1]) / 3), (p[0] + 2 * (q[0] - p[0]) / 3, p[1] + 2 * (q[1] - p[1]) / 3), q)
    while i < len(toks):
        if toks[i][0]:
            cmd = toks[i][0]; i += 1
            if cmd in 'Zz':
                if segs is not None:
                    if cur != start:
                        segs.append(line(cur, start))
                    subs.append((segs, True))
                    segs = None
                cur = start
                last_c2 = None
                continue
        rel = cmd.islower()
        c = cmd.upper()
        if c == 'M':
            x, y = num(), num()
            if rel: x += cur[0]; y += cur[1]
            if segs:
                subs.append((segs, False))
            segs = []
            cur = start = (x, y)
            cmd = 'l' if rel else 'L'
            last_c2 = None
        elif c == 'L':
            x, y = num(), num()
            if rel: x += cur[0]; y += cur[1]
            if segs is None: segs = []; start = cur
            segs.append(line(cur, (x, y))); cur = (x, y); last_c2 = None
        elif c == 'H':
            x = num()
            if rel: x += cur[0]
            if segs is None: segs = []; start = cur
            segs.append(line(cur, (x, cur[1]))); cur = (x, cur[1]); last_c2 = None
        elif c == 'V':
            y = num()
            if rel: y += cur[1]
            if segs is None: segs = []; start = cur
            segs.append(line(cur, (cur[0], y))); cur = (cur[0], y); last_c2 = None
        elif c == 'C':
            v = [num() for _ in range(6)]
            if rel:
                v = [v[0] + cur[0], v[1] + cur[1], v[2] + cur[0], v[3] + cur[1], v[4] + cur[0], v[5] + cur[1]]
            if segs is None: segs = []; start = cur
            segs.append((cur, (v[0], v[1]), (v[2], v[3]), (v[4], v[5])))
            last_c2 = (v[2], v[3]); cur = (v[4], v[5])
        elif c == 'S':
            v = [num() for _ in range(4)]
            if rel:
                v = [v[0] + cur[0], v[1] + cur[1], v[2] + cur[0], v[3] + cur[1]]
            c1 = (2 * cur[0] - last_c2[0], 2 * cur[1] - last_c2[1]) if last_c2 else cur
            if segs is None: segs = []; start = cur
            segs.append((cur, c1, (v[0], v[1]), (v[2], v[3])))
            last_c2 = (v[0], v[1]); cur = (v[2], v[3])
        elif c == 'Q':
            v = [num() for _ in range(4)]
            if rel:
                v = [v[0] + cur[0], v[1] + cur[1], v[2] + cur[0], v[3] + cur[1]]
            q = (v[0], v[1]); e = (v[2], v[3])
            c1 = (cur[0] + 2 * (q[0] - cur[0]) / 3, cur[1] + 2 * (q[1] - cur[1]) / 3)
            c2 = (e[0] + 2 * (q[0] - e[0]) / 3, e[1] + 2 * (q[1] - e[1]) / 3)
            if segs is None: segs = []; start = cur
            segs.append((cur, c1, c2, e)); cur = e; last_c2 = None
        elif c == 'A':
            rx, ry, rot, large, sweep, x, y = [num() for _ in range(7)]
            if rel: x += cur[0]; y += cur[1]
            if segs is None: segs = []; start = cur
            for q in arc_points(cur, rx, ry, rot, large, sweep, (x, y), 8):
                segs.append(line(cur, q)); cur = q
            cur = (x, y); last_c2 = None
        elif c == 'T':
            x, y = num(), num()
            if rel: x += cur[0]; y += cur[1]
            if segs is None: segs = []; start = cur
            segs.append(line(cur, (x, y))); cur = (x, y); last_c2 = None
        else:
            raise ValueError('unsupported path command ' + cmd)
    if segs:
        subs.append((segs, False))
    return subs

def bez(seg, t):
    p0, p1, p2, p3 = seg
    mt = 1 - t
    a, b, c, d = mt ** 3, 3 * mt * mt * t, 3 * mt * t * t, t ** 3
    return (a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1])

def sample(d, m=IDENT, n=24):
    """Return list of polylines (one per subpath) in transformed coordinates."""
    out = []
    for segs, closed in parse_path(d):
        pts = []
        for s in segs:
            for k in range(n):
                pts.append(apply(m, bez(s, k / n)))
        if segs:
            pts.append(apply(m, segs[-1][3]))
        out.append(pts)
    return out

def bbox(polys):
    xs = [p[0] for pl in polys for p in pl]
    ys = [p[1] for pl in polys for p in pl]
    return (min(xs), min(ys), max(xs), max(ys))


def arc_points(p0, rx, ry, rot, large, sweep, p1, steps):
    if not rx or not ry:
        return [p1]
    phi = math.radians(rot); c, s_ = math.cos(phi), math.sin(phi)
    dx, dy = (p0[0] - p1[0]) / 2, (p0[1] - p1[1]) / 2
    x1, y1 = c * dx + s_ * dy, -s_ * dx + c * dy
    rx, ry = abs(rx), abs(ry)
    lam = x1 * x1 / (rx * rx) + y1 * y1 / (ry * ry)
    if lam > 1:
        rx *= math.sqrt(lam); ry *= math.sqrt(lam)
    num_ = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1
    den = rx * rx * y1 * y1 + ry * ry * x1 * x1
    co = math.sqrt(max(0, num_ / den)) * (-1 if bool(large) == bool(sweep) else 1)
    cx1, cy1 = co * rx * y1 / ry, -co * ry * x1 / rx
    cx = c * cx1 - s_ * cy1 + (p0[0] + p1[0]) / 2
    cy = s_ * cx1 + c * cy1 + (p0[1] + p1[1]) / 2
    ang = lambda ux, uy, vx, vy: math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)
    th1 = ang(1, 0, (x1 - cx1) / rx, (y1 - cy1) / ry)
    dth = ang((x1 - cx1) / rx, (y1 - cy1) / ry, (-x1 - cx1) / rx, (-y1 - cy1) / ry)
    if not sweep and dth > 0: dth -= 2 * math.pi
    if sweep and dth < 0: dth += 2 * math.pi
    out = []
    for i in range(1, steps + 1):
        t = th1 + dth * i / steps
        out.append((cx + rx * math.cos(t) * c - ry * math.sin(t) * s_, cy + rx * math.cos(t) * s_ + ry * math.sin(t) * c))
    return out
