"""Use the built page in headless Chromium, the way a visitor would, and report what goes wrong.

usage: python3 tools/check_page.py [INDEX_HTML] [--shots DIR]      (needs playwright with Chromium)

INDEX_HTML defaults to index.html in this repo. The check picks every prop and works every control, shuffles, copies
the SVG, downloads the SVG and the PNG, loads a prop file of its own (then a saved web page, a broken file, a reload
and Remove), and looks for sideways scrolling on a desktop and a phone. --shots saves a screenshot of each size.
Exits 1 if anything is wrong.
"""
import sys, pathlib, tempfile
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
args = sys.argv[1:]
shots = None
if '--shots' in args:
    i = args.index('--shots')
    if i + 1 >= len(args):
        raise SystemExit(__doc__)
    shots = pathlib.Path(args[i + 1])
    del args[i:i + 2]
    shots.mkdir(parents=True, exist_ok=True)
page_file = pathlib.Path(args[0]).resolve() if args else ROOT / 'index.html'

problems = []


def expect(ok, text):
    if not ok:
        problems.append(text)


OWN = """GopherGen.addProp({ id: 'check-ball', name: 'Check ball', group: 'Check', controls: [],
  build: function () { return { prop: [GopherGen.circle(220, 340, 30, { fill: '#d9483b' })], look: [220, 340] }; } });"""

with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    tmp = pathlib.Path(tmp)
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={'width': 1280, 'height': 900}, accept_downloads=True)
    pg = ctx.new_page()
    where = ['start']
    pg.on('pageerror', lambda e: problems.append('script error at %s: %s' % (where[0], e)))
    pg.goto(page_file.as_uri())
    pg.wait_for_selector('.prop')
    pg.wait_for_timeout(600)

    ids = pg.eval_on_selector_all('.prop', 'els => els.map(e => e.id)')
    loaded = pg.eval_on_selector_all('.prop img', 'els => els.filter(i => i.complete && i.naturalWidth > 0).length')
    expect(ids, 'no props in the picker')
    expect(loaded == len(ids), '%d of %d thumbnails loaded' % (loaded, len(ids)))

    # every prop, every control: sliders to both ends, each choice, each toggle, the last swatch
    for pid in ids:
        where[0] = pid
        pg.click('#' + pid)
        drawn = pg.evaluate("""() => {
          const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));
          const box = document.getElementById('controls');
          box.querySelectorAll('input[type=range]').forEach(r => ['min', 'max'].forEach(k => { r.value = r[k]; fire(r, 'input'); }));
          box.querySelectorAll('.choices button').forEach(b => b.click());
          box.querySelectorAll('input[type=checkbox]').forEach(c => { c.click(); c.click(); });
          box.querySelectorAll('.swatches').forEach(s => { const b = s.querySelectorAll('button.swatch'); if (b.length) b[b.length - 1].click(); });
          return true;
        }""")
        pg.wait_for_timeout(40)
        art = pg.evaluate("() => [document.querySelectorAll('#art > *').length, /NaN|undefined/.test(document.getElementById('art').innerHTML)]")
        expect(drawn and art[0] > 3, '%s: nothing drawn' % pid)
        expect(not art[1], '%s: NaN or undefined in the drawing' % pid)
        pg.click('#reset')

    where[0] = 'shuffle'
    for _ in range(12):
        pg.click('#shuffle')
        pg.wait_for_timeout(15)

    where[0] = 'downloads'
    pg.click('#copy-svg')
    pg.wait_for_timeout(150)
    for button, end, magic in (('#dl-svg', '.svg', b'<!--'), ('#dl-png', '.png', b'\x89PNG')):
        with pg.expect_download(timeout=10000) as dl:
            pg.click(button)
        data = pathlib.Path(dl.value.path()).read_bytes()
        expect(dl.value.suggested_filename.endswith(end), '%s downloaded as %s' % (button, dl.value.suggested_filename))
        expect(data.startswith(magic) and len(data) > 2000, '%s: the file is not a proper %s' % (button, end))

    # a visitor's own prop file
    where[0] = 'own props'
    status = lambda: pg.text_content('#own-status') or ''
    count = lambda: pg.locator('.prop').count()

    def give(name, text):
        f = tmp / name
        f.write_text(text, encoding='utf-8')
        pg.set_input_files('#own-file', str(f))
        pg.wait_for_timeout(250)

    give('mine.js', OWN)
    expect(count() == len(ids) + 1, 'own prop file: not added (%s)' % status())
    give('mine.js', OWN)
    expect(count() == len(ids) + 1, 'own prop file: loading it twice did not replace it')
    give('mine.js', '<!DOCTYPE html><html></html>')
    expect('saved web page' in status() and count() == len(ids) + 1, 'own prop file: a saved web page is not explained (%s)' % status())
    give('broken.js', 'GopherGen.addProp({')
    expect('Could not load' in status(), 'own prop file: a broken file is not reported (%s)' % status())
    pg.reload()
    pg.wait_for_selector('.prop')
    pg.wait_for_timeout(300)
    expect(count() == len(ids) + 1, 'own prop file: gone after a reload')
    pg.click('#own-list button')
    pg.wait_for_timeout(150)
    expect(count() == len(ids), 'own prop file: Remove left it there')

    side = '() => document.documentElement.scrollWidth - document.documentElement.clientWidth'
    expect(pg.evaluate(side) <= 0, 'the page scrolls sideways on a desktop')
    if shots:
        pg.screenshot(path=str(shots / 'desktop.png'), full_page=True)

    where[0] = 'phone'
    phone = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, color_scheme='dark').new_page()
    phone.on('pageerror', lambda e: problems.append('script error on a phone: %s' % e))
    phone.goto(page_file.as_uri())
    phone.wait_for_timeout(600)
    expect(phone.evaluate(side) <= 0, 'the page scrolls sideways on a phone')
    if shots:
        phone.screenshot(path=str(shots / 'phone.png'), full_page=True)
    browser.close()

for t in problems:
    print('PROBLEM ', t)
print('%s: %d props, %s' % (page_file.name, len(ids), '%d problems' % len(problems) if problems else 'no problems'))
sys.exit(1 if problems else 0)
