"""Render an SVG to PNG with a coordinate grid over it, for reading off positions or looking closely at a detail.

usage: python3 tools/grid.py IN.svg OUT.png SCALE [GRID_STEP [X0 Y0 X1 Y1]]      (needs rsvg-convert)

The grid and the crop box are in the drawing's own units, the ones the props are written in.
"""
import sys, re, subprocess, tempfile, os

if len(sys.argv) < 4:
    raise SystemExit(__doc__)
src, out, scale = sys.argv[1], sys.argv[2], float(sys.argv[3])
step = float(sys.argv[4]) if len(sys.argv) > 4 else 0
crop = [float(v) for v in sys.argv[5:9]] if len(sys.argv) > 8 else None

txt = open(src, encoding='utf-8').read()
m = re.search(r'viewBox="([^"]+)"', txt)
vb = [float(v) for v in m.group(1).replace(',', ' ').split()]
x0, y0, w, h = vb
if crop:
    cx0, cy0, cx1, cy1 = crop
else:
    cx0, cy0, cx1, cy1 = x0, y0, x0 + w, y0 + h

grid = ''
if step:
    parts = ['<g id="dbg-grid" style="font-family:DejaVu Sans,sans-serif;font-size:%gpx">' % (step / 4.5)]
    import math
    gx = math.floor(cx0 / step) * step
    while gx <= cx1:
        major = abs(round(gx / step)) % 2 == 0
        parts.append('<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="#ff00aa" stroke-opacity="%s" stroke-width="%g"/>' % (gx, cy0, gx, cy1, '0.55' if major else '0.25', step / 60))
        if major:
            parts.append('<text x="%g" y="%g" fill="#c00080">%g</text>' % (gx + step / 30, cy0 + step / 4, gx))
        gx += step
    gy = math.floor(cy0 / step) * step
    while gy <= cy1:
        major = abs(round(gy / step)) % 2 == 0
        parts.append('<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="#ff00aa" stroke-opacity="%s" stroke-width="%g"/>' % (cx0, gy, cx1, gy, '0.55' if major else '0.25', step / 60))
        if major:
            parts.append('<text x="%g" y="%g" fill="#c00080">%g</text>' % (cx0 + step / 30, gy - step / 30, gy))
        gy += step
    parts.append('</g>')
    grid = '\n'.join(parts)

# rewrite root viewBox/width/height for the crop
cw, ch = cx1 - cx0, cy1 - cy0
head_end = txt.index('>', txt.index('<svg'))
head = txt[:head_end]
head = re.sub(r'viewBox="[^"]+"', 'viewBox="%g %g %g %g"' % (cx0, cy0, cw, ch), head, count=1)
head = re.sub(r'\swidth="[^"]+"', ' width="%g"' % (cw * scale), head, count=1)
head = re.sub(r'\sheight="[^"]+"', ' height="%g"' % (ch * scale), head, count=1)
body = txt[head_end:]
idx = body.rindex('</svg>')
body = body[:idx] + grid + body[idx:]
tmp = tempfile.NamedTemporaryFile('w', suffix='.svg', delete=False, encoding='utf-8')
tmp.write(head + body)
tmp.close()
subprocess.run(['rsvg-convert', '-b', 'white', tmp.name, '-o', out], check=True)
os.unlink(tmp.name)
print('wrote', out, 'viewBox', vb, 'crop', (cx0, cy0, cx1, cy1))
