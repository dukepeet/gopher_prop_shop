"""Extract the base gopher (egonelbre/gophers, vector/party/music.svg, CC0) into a compact JS data module.

usage: python3 extract_base.py PATH_TO_EGONELBRE_GOPHERS OUT_JS      (needs lxml and numpy)

Only what is needed to redraw the gopher is kept: path data, transforms and fill colours, grouped by the
original layers. The earphones ("player" layer), the hidden background and palette layers are left out.
Pieces the generator changes are stored separately:
  * the two hands, so they can be re-posed;
  * the pupils and their catch-lights, so the eyes can look somewhere; the eye whites and outlines stay
    in the face layer, and their shapes are kept as polygons for keeping the pupils inside;
  * the headphones from vector/computer/music.svg, fitted to this gopher's head by matching the eyes;
  * the gamepad from vector/computer/gamer.svg, for the console prop.
"""
import sys, json, re, math, os

REPO, OUT = sys.argv[1], sys.argv[2]
sys.path.insert(0, sys.argv[3] if len(sys.argv) > 3 else os.path.dirname(os.path.abspath(__file__)))
import lxml.etree as ET
import geom

SVG = '{http://www.w3.org/2000/svg}'
INK = '{http://www.inkscape.org/namespaces/inkscape}'
LAYER_T = (136.35428, 236.92931)


def load(rel):
    return ET.parse(os.path.join(REPO, rel)).getroot()


def layer(root, label):
    r = [g for g in root if g.tag == SVG + 'g' and g.get(INK + 'label') == label]
    assert len(r) == 1, label
    return r[0]


def sty(el):
    return dict(p.split(':', 1) for p in (el.get('style') or '').split(';') if ':' in p)


def chain(el):
    m = geom.IDENT
    lst = []
    while el is not None:
        lst.append(el)
        el = el.getparent()
    for e in reversed(lst):
        if isinstance(e.tag, str):
            m = geom.mat_mul(m, geom.parse_transform(e.get('transform')))
    return m


def mat(m):
    return 'matrix(%s)' % ','.join(('%.6f' % v).rstrip('0').rstrip('.') for v in m)


def num(v):
    return ('%.3f' % v).rstrip('0').rstrip('.')


def shape(el):
    """compact markup for one shape element: geometry, fill, and stroke where there is one"""
    tag = el.tag.replace(SVG, '')
    s = sty(el)
    a = ['fill="%s"' % s.get('fill', '#000000')]
    fo = s.get('fill-opacity')
    if fo and abs(float(fo) - 1) > 1e-6:
        a.append('fill-opacity="%s"' % num(float(fo)))
    if s.get('stroke', 'none') != 'none':
        a.append('stroke="%s"' % s['stroke'])
        a.append('stroke-width="%s"' % num(float(s.get('stroke-width', '1'))))
        if s.get('stroke-linecap'):
            a.append('stroke-linecap="%s"' % s['stroke-linecap'])
    if el.get('transform'):
        a.append('transform="%s"' % el.get('transform'))
    for k in ('cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'width', 'height', 'd'):
        if el.get(k) is not None:
            a.append('%s="%s"' % (k, re.sub(r'\s+', ' ', el.get(k).strip())))
    return '<%s %s/>' % (tag, ' '.join(a))


def markup(el, ids, skip=()):
    if el in skip:
        return ''
    tag = el.tag.replace(SVG, '')
    if tag == 'g':
        kids = ''.join(markup(c, ids, skip) for c in el if isinstance(c.tag, str))
        if not kids:
            return ''
        a = []
        if el.get('id') in ids:
            a.append('id="%s"' % ids[el.get('id')])
        if el.get('transform'):
            a.append('transform="%s"' % el.get('transform'))
        return '<g %s>%s</g>' % (' '.join(a), kids)
    return shape(el)


def points(el, n=24):
    tag = el.tag.replace(SVG, '')
    m = chain(el)
    if tag == 'path':
        return [p for poly in geom.sample(el.get('d'), m, n=n) for p in poly]
    cx, cy = float(el.get('cx', 0)), float(el.get('cy', 0))
    rx = float(el.get('r') or el.get('rx'))
    ry = float(el.get('r') or el.get('ry'))
    return [geom.apply(m, (cx + rx * math.cos(t / 48 * 2 * math.pi), cy + ry * math.sin(t / 48 * 2 * math.pi))) for t in range(48)]


def bbox(P):
    xs = [p[0] for p in P]
    ys = [p[1] for p in P]
    return [min(xs), min(ys), max(xs), max(ys)]


def find_eyes(face):
    """near and far eye of a standard face layer: outline, white, pupil, catch-light elements"""
    els = [e for e in face.iter() if isinstance(e.tag, str) and e.tag.replace(SVG, '') in ('path', 'circle', 'ellipse')]
    info = [(e, (sty(e).get('fill') or '').lower(), bbox(points(e))) for e in els]
    whites = [t for t in info if t[1] == '#ffffff' and t[2][2] - t[2][0] > 30]
    eyes = []
    for w in sorted(whites, key=lambda t: t[2][0]):
        x0, y0, x1, y1 = w[2]

        def inside(b):
            cx, cy = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
            return x0 < cx < x1 and y0 < cy < y1
        darks = [t for t in info if t[1] != '#ffffff' and inside(t[2])]
        outline = [t for t in info if t[1] != '#ffffff' and t[2][0] < x0 and t[2][2] > x1]
        pupil = max([t for t in darks if t[2][2] - t[2][0] < 0.7 * (x1 - x0)], key=lambda t: t[2][2] - t[2][0])
        pb = pupil[2]
        lights = [t for t in info if t[1] == '#ffffff' and t is not w and inside(t[2]) and t[2][2] - t[2][0] < (pb[2] - pb[0])]
        eyes.append({'white': w[0], 'outline': min(outline, key=lambda t: t[2][2] - t[2][0])[0], 'pupil': pupil[0], 'light': lights[0][0]})
    return eyes


def circle_of(el):
    P = points(el)
    b = bbox(P)
    return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (b[2] - b[0]) / 2]


IDS = {'g4640': 'gopher-foot-far', 'g4594': 'gopher-tail', 'g4404': 'gopher-ear-far', 'g4198': 'gopher-torso',
       'g4376': 'gopher-ear-near', 'g4634': 'gopher-foot-near'}

root = load('vector/party/music.svg')
body = layer(root, 'gopher-body')
far_hand = root.xpath('//*[@id="g4537"]')[0]
near_hand = root.xpath('//*[@id="g4533"]')[0]
body_items = [c for c in body if isinstance(c.tag, str) and c.get('id') != 'g4537']

data = {'layerT': list(LAYER_T), 'layers': {}}
data['layers']['body'] = ''.join(markup(c, IDS) for c in body_items)

# ---- face: whites and outlines stay as markup; pupils and catch-lights become data
face = layer(root, 'gopher-face')
eyes = find_eyes(face)
assert len(eyes) == 2
moving = set()
eye_data = []
for name, e in zip(('near', 'far'), eyes):
    moving.update([e['pupil'], e['light']])
    pc = circle_of(e['pupil'])
    lc = circle_of(e['light'])
    white = points(e['white'], n=12)
    ring = (bbox(points(e['outline']))[2] - bbox(white)[2])
    eye_data.append({
        'name': name,
        'white': [[round(p[0], 2), round(p[1], 2)] for p in white[::2]],
        'outline': {'d': re.sub(r'\s+', ' ', e['outline'].get('d').strip()), 'm': mat(chain(e['outline']))},
        'pupil': [round(v, 3) for v in pc],
        'light': [round(lc[0] - pc[0], 3), round(lc[1] - pc[1], 3), round(lc[2], 3)],
        'ring': round(ring, 2)})
data['eyes'] = eye_data
data['pupilFill'] = '#394455'
data['layers']['face'] = ''.join(markup(c, IDS, skip=moving) for c in face if isinstance(c.tag, str))
for key, label in (('shadow', 'gopher-shadow'), ('eyeShadow', 'gopher-eye-shadow'), ('mouth', 'gopher-mouth')):
    data['layers'][key] = ''.join(markup(c, IDS) for c in layer(root, label) if isinstance(c.tag, str))
data['layerOpacity'] = {'shadow': 0.06, 'eyeShadow': 0.06}
data['layerTransform'] = {k: (layer(root, l).get('transform') or '') for k, l in (
    ('body', 'gopher-body'), ('shadow', 'gopher-shadow'), ('face', 'gopher-face'),
    ('eyeShadow', 'gopher-eye-shadow'), ('mouth', 'gopher-mouth'))}
data['skin'] = '#96d6ff'

# torso fill path with its full transform chain, for clip paths
torso_fill = root.xpath('//*[@id="ellipse4190"]')[0]
data['torsoClip'] = {'d': re.sub(r'\s+', ' ', torso_fill.get('d').strip()), 'transform': mat(chain(torso_fill))}


# ---- hands: paddle paths, their local frame, and the rest pose in world coordinates
def paddle(group):
    fill = [p for p in group if 'fill:#e1d6b9' in p.get('style')][0]
    outline = [p for p in group if 'fill:#394655' in p.get('style')][0]
    x0, y0, x1, y1 = geom.bbox(geom.sample(fill.get('d'), n=60))
    m = geom.mat_mul((1, 0, 0, 1, -LAYER_T[0], -LAYER_T[1]), geom.parse_transform(group.get('transform')))
    return {'fill': re.sub(r'\s+', ' ', fill.get('d').strip()),
            'outline': re.sub(r'\s+', ' ', outline.get('d').strip()),
            'frame': {'bx': round(x1, 3), 'by': round((y0 + y1) / 2, 3), 'tx': round(x0, 3), 'w': round(y1 - y0, 3)},
            'rest': [round(v, 6) for v in m]}


data['paddles'] = {'near': paddle(near_hand), 'far': paddle(far_hand)}

# ---- silhouette edges of the torso fill, sampled every 4 units of y, for automatic hand placement
pts = geom.sample(torso_fill.get('d'), chain(torso_fill), n=400)[0]
edges = {}
for x, y in pts:
    k = round(y / 4) * 4
    lo, hi = edges.get(k, (1e9, -1e9))
    edges[k] = (min(lo, x), max(hi, x))
ys = sorted(edges)
data['edge'] = {'y': ys, 'left': [round(edges[y][0], 1) for y in ys], 'right': [round(edges[y][1], 1) for y in ys]}

# ---- bounding box of the base drawing without the hands (all shapes are filled, so geometry is exact)
allpts = []
for lab in ('gopher-body', 'gopher-face', 'gopher-mouth'):
    for el in layer(root, lab).iter():
        if not isinstance(el.tag, str) or el is far_hand or el.getparent() is far_hand:
            continue
        if el.tag.replace(SVG, '') in ('path', 'circle', 'ellipse'):
            allpts += points(el, n=30)
data['bbox'] = [round(v, 2) for v in bbox(allpts)]

# ---- headphones from vector/computer/music.svg, mapped onto this gopher by its two eye centres
src = load('vector/computer/music.svg')
src_eyes = find_eyes(layer(src, 'gopher-face'))


def white_centre(el):
    b = bbox(points(el))
    return ((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)


def torso_fill_of(r):
    lay = layer(r, 'gopher-body')
    cands = [e for e in lay.iter() if isinstance(e.tag, str) and e.tag.replace(SVG, '') == 'path' and (sty(e).get('fill') or '').lower() == '#96d6ff']
    return max(cands, key=lambda e: (lambda b: (b[2] - b[0]) * (b[3] - b[1]))(bbox(points(e, 8))))


def landmarks(r, eyes_):
    e0, e1 = white_centre(eyes_[0]['white']), white_centre(eyes_[1]['white'])
    P = points(torso_fill_of(r), 120)
    mx = (e0[0] + e1[0]) / 2
    top = min((p for p in P if abs(p[0] - mx) < 6 and p[1] < e0[1]), key=lambda p: p[1])
    left = min((p for p in P if abs(p[1] - e0[1]) < 6 and p[0] < e0[0]), key=lambda p: p[0])
    return [e0, e1, (mx, top[1]), (left[0], e0[1])]


def affine_fit(A, B):
    # least squares for x' = a x + c y + e, y' = b x + d y + f
    import numpy as np
    M = np.array([[p[0], p[1], 1] for p in A])
    sx = np.linalg.lstsq(M, np.array([q[0] for q in B]), rcond=None)[0]
    sy = np.linalg.lstsq(M, np.array([q[1] for q in B]), rcond=None)[0]
    return (sx[0], sy[0], sx[1], sy[1], sx[2], sy[2])


LA, LB = landmarks(src, src_eyes), landmarks(root, eyes)
fit = affine_fit(LA, LB)
q = complex(fit[0], fit[1])
print(' landmarks src', [tuple(round(v, 1) for v in p) for p in LA], 'base', [tuple(round(v, 1) for v in p) for p in LB])
print(' fit residuals', [round(math.hypot(geom.apply(fit, a)[0] - b[0], geom.apply(fit, a)[1] - b[1]), 2) for a, b in zip(LA, LB)])
keep = lambda el: (sty(el).get('fill') or '').lower() not in ('#f0f0f0', 'none')   # drop the keyboard's knobs and the cable
phones = {}
for key, label in (('back', 'earphones-back'), ('front', 'earphones')):
    lay = layer(src, label)
    skip = [e for e in lay.iter() if isinstance(e.tag, str) and e.tag.replace(SVG, '') != 'g' and not keep(e)]
    inner = ''.join(markup(c, {}, skip=skip) for c in lay if isinstance(c.tag, str))
    phones[key] = '<g transform="%s">%s</g>' % (mat(geom.mat_mul(fit, geom.parse_transform(lay.get('transform')))), inner)
    P = []
    for e in lay.iter():
        if isinstance(e.tag, str) and e.tag.replace(SVG, '') in ('path', 'circle', 'ellipse') and keep(e):
            P += [geom.apply(fit, p) for p in points(e)]
    phones[key + 'Box'] = [round(v, 2) for v in bbox(P)]
data['headphones'] = phones

# ---- the gamepad from vector/computer/gamer.svg, for the console prop. Its cable is left out: the prop draws its
# own, in the same colour and width, from the pad to the console.
gsrc = load('vector/computer/gamer.svg')
pad = layer(gsrc, 'gamepad')
cable = gsrc.xpath('//*[@id="path4775"]')[0]
pad_shapes = [e for e in pad.iter() if isinstance(e.tag, str) and e.tag.replace(SVG, '') in ('path', 'circle', 'ellipse') and e is not cable]
PB = bbox([p for e in pad_shapes for p in points(e)])
data['gamepad'] = {
    'markup': '<g transform="%s">%s</g>' % (pad.get('transform'), ''.join(markup(c, {}, skip=[cable]) for c in pad if isinstance(c.tag, str))),
    'bbox': [round(v, 2) for v in PB],
    'cable': {'colour': sty(cable).get('stroke', '#444444'), 'width': float(sty(cable).get('stroke-width', '4.6875'))}}

js = ('// Generated by extract_base.py from vector/party/music.svg (the gopher), vector/computer/music.svg (the\n'
      '// headphones) and vector/computer/gamer.svg (the gamepad) in github.com/egonelbre/gophers (CC0).\n'
      '// The Go gopher was designed by Renee French.\n'
      'var GOPHER_BASE = ' + json.dumps(data, separators=(',', ':')) + ';\n'
      "if (typeof module !== 'undefined') module.exports = GOPHER_BASE;\n")
open(OUT, 'w', encoding='utf-8').write(js)
print('wrote', OUT, len(js), 'bytes; bbox', data['bbox'])
for e in eye_data:
    print(' eye', e['name'], 'pupil', e['pupil'], 'light', e['light'], 'ring %.2f' % e['ring'], 'white pts', len(e['white']), 'white bbox', [round(v, 1) for v in bbox(e['white'])])
print(' headphones fit', [round(v, 3) for v in fit], 'back box', phones['backBox'], 'front box', phones['frontBox'])
