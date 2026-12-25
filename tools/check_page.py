"""Use the built page in headless Chromium, the way a visitor would, and report what goes wrong.

usage: python3 tools/check_page.py [INDEX_HTML] [--shots DIR]      (needs playwright with Chromium)

INDEX_HTML defaults to index.html in this repo. The check picks every prop and works every control, shuffles, copies
the SVG, downloads the SVG and the PNG, loads a prop file of its own (then a saved web page, a broken file, a reload
and Remove), loads others from addresses (GitHub is played by this script, so no network is needed), reloads each kind,
and looks for sideways scrolling on a desktop and a phone. --shots saves a screenshot of each size.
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
    give('mine.js', 'GopherGen.addProp({')
    expect(count() == len(ids) + 1, 'own prop file: a broken new version took the working one with it')
    pg.reload()
    pg.wait_for_selector('.prop')
    pg.wait_for_timeout(300)
    expect(count() == len(ids) + 1, 'own prop file: gone after a reload')
    pg.click('#own-list [aria-label^="Remove"]')
    pg.wait_for_timeout(150)
    expect(count() == len(ids), 'own prop file: Remove left it there')

    # the same from an address. This stands in for raw.githubusercontent.com: one public file, one private one that needs
    # a token, and a page that is no script
    where[0] = 'own props from an address'

    served = [OWN]

    def github(route):
        url = route.request.url
        head = {'access-control-allow-origin': '*', 'content-type': 'text/plain; charset=utf-8'}
        if url == RAW + 'open/main/props/ball.js' or url == RAW + 'closed/main/ball.js?token=GOOD':
            route.fulfill(status=200, headers=head, body=served[0])
        elif url.endswith('/page.js'):
            route.fulfill(status=200, headers=head, body='<!DOCTYPE html>')
        else:
            route.fulfill(status=404, headers=head, body='404: Not Found')

    RAW, HUB = 'https://raw.githubusercontent.com/me/', 'https://github.com/me/'
    ctx.route('https://raw.githubusercontent.com/**', github)
    ctx.route('https://elsewhere.example/**', lambda r: r.abort())

    def paste(address):
        pg.fill('#own-url', address)
        pg.press('#own-url', 'Enter')
        pg.wait_for_function("() => !document.getElementById('own-url-go').disabled")
        pg.wait_for_timeout(100)

    for address in (HUB + 'open/blob/main/props/ball.js', 'github.com/me/open/blob/main/props/ball.js?plain=1#L3', HUB + 'open/raw/main/props/ball.js', RAW + 'open/main/props/ball.js'):
        paste(address)
        expect(count() == len(ids) + 1, 'address %s: not added (%s)' % (address, status()))
        expect(pg.input_value('#own-url') == '', 'address: the box still holds it after loading')
        pg.click('#own-list [aria-label^="Remove"]')
        pg.wait_for_timeout(100)
    paste(HUB + 'closed/blob/main/ball.js')
    expect('private' in status() and count() == len(ids), 'address of a private file: not explained (%s)' % status())
    link = pg.get_attribute('#own-status a', 'href') if pg.locator('#own-status a').count() else None
    expect(link == HUB + 'closed/raw/main/ball.js', 'address of a private file: the link goes to %s' % link)
    paste(RAW + 'closed/main/ball.js?token=OLD')
    expect('run out' in status(), 'address with an old token: not explained (%s)' % status())
    paste(RAW + 'closed/main/ball.js?token=GOOD')
    expect(count() == len(ids) + 1, 'address with a token: not added (%s)' % status())
    expect('GOOD' not in pg.evaluate('() => JSON.stringify(localStorage)'), 'address with a token: the token was kept')
    pg.click('#own-list [aria-label^="Remove"]')
    for address, words in ((RAW + 'open/main/page.js', 'web page'), (HUB + 'open', 'not a file'), ('ball.js', 'not a web address'), ('http://a.example/b.js', 'https'),
                           ('javascript:alert(1)', 'https'), ('https://elsewhere.example/ball.js', 'Could not fetch')):
        paste(address)
        expect(words in status() and count() == len(ids), 'address %s: answered with "%s"' % (address, status()))

    # Reload: from an address, for a private file, and for a picked one
    where[0] = 'reload'

    def reload():
        pg.click('#own-list [aria-label^="Reload"]')
        pg.wait_for_function("() => !document.getElementById('own-url-go').disabled")
        pg.wait_for_timeout(100)

    shown = lambda: pg.text_content('#art-title')
    kept = lambda: pg.evaluate('() => JSON.stringify(localStorage)')
    NEWER = OWN.replace('controls: []', "controls: [GopherGen.ctl.toggle('shiny', 'Shiny', true)]")
    TWO = NEWER + OWN.replace('check-ball', 'check-cube').replace('Check ball', 'Check cube')
    paste(HUB + 'open/blob/main/props/ball.js')
    reload()
    expect('has not changed' in status(), 'reload: an unchanged file is not reported (%s)' % status())
    served[0] = NEWER
    reload()
    expect('Updated' in status() and pg.locator('#ctl-shiny').is_checked(), 'reload: the new version is not shown (%s)' % status())
    served[0] = TWO
    reload()
    expect(count() == len(ids) + 2 and '1 new' in status() and 'cube' in shown(), 'reload: a prop added to the file is missing (%s, %s)' % (status(), shown()))
    pg.click('#prop-coffee-mug')
    served[0] = NEWER
    reload()
    expect(count() == len(ids) + 1 and 'coffee' in shown(), 'reload: a prop dropped from the file stayed, or the choice of prop was lost (%s)' % shown())
    served[0] = TWO + ' throw new Error("oops");'
    reload()
    expect(count() == len(ids) + 1 and 'still here' in status(), 'reload: a broken version did not leave the old one alone (%s)' % status())
    pg.reload()
    pg.wait_for_selector('.prop')
    pg.wait_for_timeout(300)
    served[0] = TWO
    reload()
    expect(count() == len(ids) + 2, 'reload: the address was forgotten when the page was opened again (%s)' % status())
    pg.click('#own-list [aria-label^="Remove"]')

    served[0] = OWN
    paste(RAW + 'closed/main/ball.js?token=GOOD')
    expect('closed/blob/main/ball.js' in kept() and 'token' not in kept(), 'private file: its address is not kept, or its token is')
    reload()
    link = pg.get_attribute('#own-status a', 'href') if pg.locator('#own-status a').count() else None
    expect('private repo' in status() and link == HUB + 'closed/raw/main/ball.js' and count() == len(ids) + 1, 'reload of a private file: not explained (%s)' % status())
    served[0] = NEWER
    paste(RAW + 'closed/main/ball.js?token=GOOD')
    expect('Updated' in status() and pg.locator('#own-list li').count() == 1, 'private file: a new address did not update it (%s)' % status())
    pg.click('#own-list [aria-label^="Remove"]')

    give('mine.js', OWN)
    (tmp / 'mine (1).js').write_text(TWO, encoding='utf-8')
    with pg.expect_file_chooser() as fc:
        pg.click('#own-list [aria-label^="Reload"]')
    fc.value.set_files(str(tmp / 'mine (1).js'))
    pg.wait_for_timeout(250)
    expect(count() == len(ids) + 2 and pg.locator('#own-list li').count() == 1, 'reload of a picked file: not replaced (%s)' % status())
    pg.click('#own-list [aria-label^="Remove"]')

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
