"""Extract the seated gopher (egonelbre/gophers, vector/arts/upright.svg, CC0) into a compact JS data module.

usage: python3 extract_seated.py PATH_TO_EGONELBRE_GOPHERS OUT_JS      (needs lxml)

The drawing shows the gopher from behind, on a piano stool, reaching for the keys. The gopher and the stool
become the second base figure; the piano layers become a prop of their own (kept here as markup, recoloured by
the piano prop). As with the standing gopher, the pieces the generator changes are stored separately:
  * the near hand, so it can be re-posed (the far one is hidden behind the body in the source; posed, it uses the
    near hand's shape);
  * the pupil of the one visible eye, so it can look somewhere; its white is kept as a polygon;
  * a headset seen from behind, drawn here because the source drawings only have one from the front.
"""
import sys, json, re, math, os

REPO, OUT = sys.argv[1], sys.argv[2]
sys.path.insert(0, sys.argv[3] if len(sys.argv) > 3 else os.path.dirname(os.path.abspath(__file__)))
import lxml.etree as ET
import geom

SVG = '{http://www.w3.org/2000/svg}'
INK = '{http://www.inkscape.org/namespaces/inkscape}'
LAYER_T = (44.872813, 196.66606)
LAYER_TF = 'translate(-44.872813,-196.66606)'

root = ET.parse(os.path.join(REPO, 'vector/arts/upright.svg')).getroot()


def layer(label):
    r = [g for g in root if g.tag == SVG + 'g' and g.get(INK + 'label') == label]
    assert len(r) == 1, label
    return r[0]


def byid(i):
    return root.xpath('//*[@id="%s"]' % i)[0]


def sty(el):
    return dict(p.split(':', 1) for p in (el.get('style') or '').split(';') if ':' in p)


def chain(el):
    lst = []
    while el is not None:
        lst.append(el)
        el = el.getparent()
    m = geom.IDENT
    for e in reversed(lst):
        if isinstance(e.tag, str):
            m = geom.mat_mul(m, geom.parse_transform(e.get('transform')))
    return m


def mat(m):
    return 'matrix(%s)' % ','.join(('%.6f' % v).rstrip('0').rstrip('.') for v in m)


def num(v):
    return ('%.3f' % v).rstrip('0').rstrip('.')


def shape(el):
    tag = el.tag.replace(SVG, '')
    s = sty(el)
    a = ['fill="%s"' % s.get('fill', '#000000')]
    if s.get('stroke', 'none') != 'none':
        a.append('stroke="%s"' % s['stroke'])
        a.append('stroke-width="%s"' % num(float(re.sub('px$', '', s.get('stroke-width', '1')))))
        if s.get('stroke-linecap'):
            a.append('stroke-linecap="%s"' % s['stroke-linecap'])
        if s.get('stroke-linejoin'):
            a.append('stroke-linejoin="%s"' % s['stroke-linejoin'])
    if el.get('transform'):
        a.append('transform="%s"' % el.get('transform'))
    for k in ('cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'width', 'height', 'd'):
        if el.get(k) is not None:
            a.append('%s="%s"' % (k, re.sub(r'\s+', ' ', el.get(k).strip())))
    return '<%s %s/>' % (tag, ' '.join(a))


def markup(el, skip=(), ids=None):
    if el in skip or not isinstance(el.tag, str):
        return ''
    tag = el.tag.replace(SVG, '')
    if tag == 'g':
        kids = ''.join(markup(c, skip, ids) for c in el)
        if not kids:
            return ''
        a = []
        if ids and el.get('id') in ids:
            a.append('id="%s"' % ids[el.get('id')])
        if el.get('transform'):
            a.append('transform="%s"' % el.get('transform'))
        return '<g %s>%s</g>' % (' '.join(a), kids)
    if sty(el).get('display') == 'none':
        return ''
    return shape(el)


def wrap(items, skip=(), ids=None, gid=None):
    """the items in world coordinates: wrapped in the layer translation they were drawn under"""
    inner = ''.join(markup(i, skip, ids) for i in items)
    return '<g %stransform="%s">%s</g>' % ('id="%s" ' % gid if gid else '', LAYER_TF, inner)


def points(el, n=24):
    tag = el.tag.replace(SVG, '')
    m = chain(el)
    if tag == 'path':
        return [p for poly in geom.sample(el.get('d'), m, n=n) for p in poly]
    if tag in ('circle', 'ellipse'):
        cx, cy = float(el.get('cx', 0)), float(el.get('cy', 0))
        rx = float(el.get('r') or el.get('rx'))
        ry = float(el.get('r') or el.get('ry'))
        return [geom.apply(m, (cx + rx * math.cos(t / 48 * 2 * math.pi), cy + ry * math.sin(t / 48 * 2 * math.pi))) for t in range(48)]
    return []


def all_points(el):
    return [p for e in el.iter() if isinstance(e.tag, str) for p in points(e)]


def bbox(P):
    xs = [p[0] for p in P]
    ys = [p[1] for p in P]
    return [min(xs), min(ys), max(xs), max(ys)]


IDS = {'g4310': 'gopher-foot-far', 'g4404': 'gopher-ear-far', 'g4344': 'gopher-snout', 'g4376': 'gopher-ear-near',
       'g4634': 'gopher-foot-near', 'g4340': 'gopher-tail'}

far_foot, far_ear = byid('g4310'), byid('g4404')
snout, body_line, body_fill = byid('g4344'), byid('path4295'), byid('path4302')
eye_g, eye_line, eye_white, pupil = byid('g4818'), byid('path4812'), byid('ellipse4814'), byid('path4828')
near_ear, near_foot = byid('g4376'), byid('g4634')
near_hand, tail = byid('g4533'), byid('g4340')   # the gopher faces right, so its back, and its tail, are on the left

data = {'kind': 'seated', 'source': 'vector/arts/upright.svg', 'layers': {}}
L = data['layers']
L['back'] = wrap([far_foot, far_ear], ids=IDS)
L['stool'] = wrap([c for c in layer('piano-stool')], gid='gopher-stool')
L['body'] = wrap([snout, body_line, body_fill], ids=IDS)
L['eye'] = wrap([eye_g], skip={pupil})
L['ear'] = wrap([near_ear], ids=IDS)
L['front'] = wrap([near_foot, tail], ids=IDS)

# ---- the eye: white as a polygon, the pupil as an ellipse that can be moved
white = points(eye_white, n=12)
pm = chain(pupil)
pcx, pcy = float(pupil.get('cx')), float(pupil.get('cy'))
prx, pry = float(pupil.get('rx')), float(pupil.get('ry'))
centre = geom.apply(pm, (pcx, pcy))
# linear part that takes the unit circle to the pupil as drawn
q = (pm[0] * prx, pm[1] * prx, pm[2] * pry, pm[3] * pry)
ob, wb = bbox(points(eye_line)), bbox(white)
ring = max(wb[0] - ob[0], wb[1] - ob[1], ob[2] - wb[2], ob[3] - wb[3])   # the thickest side of the outline
data['eyes'] = [{
    'name': 'near',
    'white': [[round(p[0], 2), round(p[1], 2)] for p in white[::2]],
    'outline': {'d': re.sub(r'\s+', ' ', eye_line.get('d').strip()), 'm': mat(chain(eye_line))},
    'pupil': [round(centre[0], 3), round(centre[1], 3), round(max(math.hypot(q[0], q[1]), math.hypot(q[2], q[3])), 3)],
    'pupilShape': [round(v, 5) for v in q],
    'light': [0, 0, 0],
    'ring': round(ring, 2)}]
data['pupilFill'] = sty(pupil).get('fill', '#394655')
data['skin'] = '#96d6ff'
data['torsoClip'] = {'d': re.sub(r'\s+', ' ', body_fill.get('d').strip()), 'transform': mat(chain(body_fill))}


# ---- hands
def paddle(group):
    fill = [p for p in group if 'fill:#e1d6b9' in p.get('style')][0]
    outline = [p for p in group if 'fill:#394655' in p.get('style')][0]
    x0, y0, x1, y1 = geom.bbox(geom.sample(fill.get('d'), n=60))
    m = geom.mat_mul((1, 0, 0, 1, -LAYER_T[0], -LAYER_T[1]), geom.parse_transform(group.get('transform')))
    return {'fill': re.sub(r'\s+', ' ', fill.get('d').strip()),
            'outline': re.sub(r'\s+', ' ', outline.get('d').strip()),
            'frame': {'bx': round(x1, 3), 'by': round((y0 + y1) / 2, 3), 'tx': round(x0, 3), 'w': round(y1 - y0, 3)},
            'rest': [round(v, 6) for v in m]}


data['paddles'] = {'near': paddle(near_hand)}
data['paddles']['far'] = dict(data['paddles']['near'], rest=None)   # no far hand to be seen at rest

# ---- silhouette edges of the body, every 4 units of y
pts = geom.sample(body_fill.get('d'), chain(body_fill), n=400)[0]
edges = {}
for x, y in pts:
    k = round(y / 4) * 4
    lo, hi = edges.get(k, (1e9, -1e9))
    edges[k] = (min(lo, x), max(hi, x))
ys = sorted(edges)
data['edge'] = {'y': ys, 'left': [round(edges[y][0], 1) for y in ys], 'right': [round(edges[y][1], 1) for y in ys]}

# ---- bounding box without the hands
P = []
for el in (far_foot, far_ear, snout, body_line, eye_g, near_ear, near_foot, tail):
    P += all_points(el)
P += all_points(layer('piano-stool'))
data['bbox'] = [round(v, 2) for v in bbox(P)]


# ---- a headset seen from behind: the band over the crown, the left cup half hidden behind the head, the right
# cup on the near side of the face, just behind the eye. Colours are the source headphones' greys.
def edge_at(side, y):
    i = min(range(len(ys)), key=lambda j: abs(ys[j] - y))
    return edges[ys[i]][0 if side == 'left' else 1]


top_y = min(p[1] for p in pts if 70 < p[0] < 150)
lx = edge_at('left', 228)
SHELL, RIM, LIGHT, INNER = '#494949', '#868686', '#b4b4b4', '#2b2b2b'


def cup(cx, cy, rx, ry, rot, outer):
    t = 'translate(%s,%s) rotate(%s)' % (num(cx), num(cy), num(rot))
    parts = ['<ellipse cx="0" cy="0" rx="%s" ry="%s" fill="%s" stroke="#262626" stroke-width="3"/>' % (num(rx), num(ry), SHELL)]
    if outer:
        parts.append('<ellipse cx="%s" cy="0" rx="%s" ry="%s" fill="%s"/>' % (num(rx * 0.12), num(rx * 0.62), num(ry * 0.7), RIM))
        parts.append('<ellipse cx="%s" cy="%s" rx="%s" ry="%s" fill="%s"/>' % (num(rx * 0.02), num(-ry * 0.2), num(rx * 0.26), num(ry * 0.28), LIGHT))
    else:
        parts.append('<path d="M %s %s A %s %s 0 0 1 %s %s" fill="none" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % (
            num(-rx * 0.5), num(-ry * 0.75), num(rx * 0.7), num(ry * 0.85), num(-rx * 0.5), num(ry * 0.75), RIM))
    return '<g transform="%s">%s</g>' % (t, ''.join(parts))


lcx, lcy = lx - 1, 232
rcx, rcy = 196, 238
# the band rises from the left cup in front of the far ear's root, crosses the crown and comes down in front of the
# near ear's root to the right cup, as the band does over the near ear in vector/computer/music.svg
band = 'M %s %s C %s %s %s %s %s %s C %s %s %s %s %s %s' % tuple(num(v) for v in (
    lcx + 4, lcy - 26, lcx + 9, top_y + 21, 60, top_y + 1, 108, top_y - 7,
    150, top_y - 13, rcx - 2, top_y + 11, rcx + 3, rcy - 26))
band_g = ('<path d="%s" fill="none" stroke="#262626" stroke-width="13" stroke-linecap="round"/>'
          '<path d="%s" fill="none" stroke="%s" stroke-width="8.6" stroke-linecap="round"/>'
          '<path d="%s" fill="none" stroke="%s" stroke-width="2.2" stroke-linecap="round" transform="translate(0,-2)"/>') % (band, band, SHELL, band, RIM)
data['headphones'] = {
    'back': '<g id="headphones-far-cup">%s</g>' % cup(lcx, lcy, 14, 26, 4, False),
    'front': '<g id="headphones-band">%s</g><g id="headphones-near-cup">%s</g>' % (band_g, cup(rcx, rcy, 18, 27, -6, True)),
    'backBox': [round(lcx - 16, 2), round(lcy - 29, 2), round(lcx + 16, 2), round(lcy + 29, 2)],
    'frontBox': [round(lcx - 10, 2), round(top_y - 30, 2), round(rcx + 24, 2), round(rcy + 31, 2)]}

# ---- the piano, for the piano prop: its three layers as markup, each in world coordinates
data['piano'] = {k: wrap([c for c in layer(lab)]) for k, lab in (('hood', 'piano hood'), ('body', 'piano'), ('decor', 'piano-decorations'))}
PP = []
for lab in ('piano hood', 'piano', 'piano-decorations'):
    PP += all_points(layer(lab))
data['piano']['bbox'] = [round(v, 2) for v in bbox(PP)]

js = ('// Generated by extract_seated.py from vector/arts/upright.svg in github.com/egonelbre/gophers (CC0); the headset\n'
      '// seen from behind is drawn by the script. The Go gopher was designed by Renee French.\n'
      'var GOPHER_BASE_SEATED = ' + json.dumps(data, separators=(',', ':')) + ';\n'
      "if (typeof module !== 'undefined') module.exports = GOPHER_BASE_SEATED;\n")
open(OUT, 'w', encoding='utf-8').write(js)
print('wrote', OUT, len(js), 'bytes; bbox', data['bbox'], 'piano bbox', data['piano']['bbox'])
e = data['eyes'][0]
print(' eye pupil', e['pupil'], 'shape', e['pupilShape'], 'ring', e['ring'], 'white bbox', [round(v, 1) for v in bbox(e['white'])])
print(' paddles', {k: v['frame'] for k, v in data['paddles'].items()})
print(' head top', round(top_y, 1), 'left edge at cup', round(lx, 1))
