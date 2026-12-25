"""Assemble the single-file page: page.html with the base data, engine and prop scripts inlined.

usage: python3 build_page.py SRC_DIR OUT_HTML [EXTRA_PROPS.js ...]

SRC_DIR holds page.html, the two base figures (base-data.js, base-seated.js), engine.js and the built-in prop files,
which props.json lists in loading order. Extra prop files are added after the first of them, props-strings.js, so they
can use GopherGen.strings; the groups appear in the picker in that order.
"""
import sys, os, re, json

if len(sys.argv) < 3:
    raise SystemExit(__doc__)
src, out, extra = sys.argv[1], sys.argv[2], sys.argv[3:]


def read(path):
    return open(path, encoding='utf-8').read()


own = [os.path.join(src, f) for f in json.loads(read(os.path.join(src, 'props.json')))]
props = own[:1] + extra + own[1:]
page = read(os.path.join(src, 'page.html'))
parts = {
    '/*__BASE__*/': read(os.path.join(src, 'base-data.js')) + '\n' + read(os.path.join(src, 'base-seated.js')),
    '/*__ENGINE__*/': read(os.path.join(src, 'engine.js')),
    '/*__PROPS__*/': '\n'.join(read(f) for f in props),
}
for key, js in parts.items():
    for bad in ('</script', '<!--', '<script'):
        if bad in js.lower():
            raise SystemExit('%s contains %r, which is unsafe inside an inline script' % (key, bad))
    assert page.count(key) == 1, key
    page = page.replace(key, js.strip())
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
open(out, 'w', encoding='utf-8', newline='\n').write(page)
m = re.search(r'<meta name="claude:search" content="([^"]*)"', page)
print('wrote', out, len(page.encode()), 'bytes;', len(props), 'prop files')
