// Build every prop across its options and look for broken drawings.
// usage: node tools/check_props.js [--against GIT_REF] [prop-id ...]      (no ids: every prop)
//
// For each prop it builds the defaults, every pair of option values, and each of those with the eyes on the prop and
// at you. It reports drawings with NaN or undefined in them, canvases that aren't finite, ids used twice, references
// to ids that don't exist, and pupils that stick out of the eye. With --against it also builds the same options from
// that commit (such as HEAD or origin/main) and lists the props whose drawing changed, so a change meant for one prop
// can be shown to leave the others alone. Exits 1 if something is broken; changed props alone don't fail it.
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
let ref = null;
const at = args.indexOf('--against');
if (at >= 0) { ref = args[at + 1]; args.splice(at, 2); if (!ref) { console.error('--against needs a commit'); process.exit(2); } }

function load(src) {
  delete globalThis.GopherGen;
  globalThis.GOPHER_BASE = require(path.join(src, 'base-data.js'));
  const seated = path.join(src, 'base-seated.js');
  globalThis.GOPHER_BASE_SEATED = fs.existsSync(seated) ? require(seated) : undefined;
  const G = require(path.join(src, 'engine.js'));
  const list = path.join(src, 'props.json');
  // commits from before props.json named the prop files in render.js
  const files = fs.existsSync(list) ? JSON.parse(fs.readFileSync(list, 'utf8'))
    : [...new Set(fs.readFileSync(path.join(src, 'render.js'), 'utf8').match(/props-[\w-]+\.js/g))];
  files.forEach(f => require(path.join(src, f)));
  return G;
}

function values(c) {
  if (c.type === 'toggle') return [false, true];
  if (c.type === 'choice') return c.choices.map(x => x.value);
  if (c.type === 'range') return [c.min, c.def, c.max];
  if (c.type === 'colour') return [c.swatches[0], c.swatches[c.swatches.length - 1]];
  return [c.def];
}

function combos(prop) {
  const cs = prop.controls.filter(c => c.key !== 'look'), out = new Map();
  const add = o => ['prop', 'you'].forEach(look => { const x = Object.assign({ look }, o); out.set(JSON.stringify(x), x); });
  add({});
  cs.forEach((a, i) => values(a).forEach(va => {
    add({ [a.key]: va });
    cs.slice(i + 1).forEach(b => values(b).forEach(vb => add({ [a.key]: va, [b.key]: vb })));
  }));
  return [...out.values()];
}

function inside(poly, p) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j], b = poly[i];
    if ((b[1] > p[1]) !== (a[1] > p[1]) && p[0] < (a[0] - b[0]) * (p[1] - b[1]) / (a[1] - b[1]) + b[0]) c = !c;
  }
  return c;
}

/** the names of the eyes whose pupil leaves the white, for a gaze at `look` */
function strayPupils(G, prop, look) {
  return G.bases[prop.base || 'standing'].eyes.filter(e => {
    const c = G.aimPupil(e, look), q = e.pupilShape || [e.pupil[2], 0, 0, e.pupil[2]];
    for (let t = 0; t < 32; t++) {
      const x = Math.cos(t / 16 * Math.PI), y = Math.sin(t / 16 * Math.PI);
      if (!inside(e.white, [c[0] + q[0] * x + q[2] * y, c[1] + q[1] * x + q[3] * y])) return true;
    }
    return false;
  }).map(e => e.name);
}

function problems(G, prop, o) {
  let look = null;
  const build = prop.build, found = [];
  prop.build = function () { const r = build.apply(this, arguments); look = r.look; return r; };
  let r;
  try { r = G.build(prop.id, o); } catch (e) { return ['throws: ' + e.message]; } finally { prop.build = build; }
  if (/\bNaN\b|\bundefined\b|\bInfinity\b/.test(r.svg)) found.push('NaN, undefined or Infinity in the SVG');
  if (r.viewBox.some(v => !isFinite(v))) found.push('canvas is not finite');
  const ids = [...r.svg.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]), seen = new Set(), twice = new Set();
  ids.forEach(id => { if (seen.has(id)) twice.add(id); seen.add(id); });
  if (twice.size) found.push('id used twice: ' + [...twice].join(', '));
  const lost = [...r.svg.matchAll(/url\(#([^)]+)\)/g)].map(m => m[1]).filter(id => !seen.has(id));
  if (lost.length) found.push('no such id: ' + [...new Set(lost)].join(', '));
  if (look && o.look !== 'you') strayPupils(G, prop, look).forEach(n => found.push('the ' + n + ' pupil leaves the eye'));
  return found;
}

const G = load(path.join(ROOT, 'src'));
const ids = args.length ? args : G.props.map(p => p.id);
const unknown = ids.filter(id => !G.get(id));
if (unknown.length) { console.error('unknown prop: ' + unknown.join(', ')); process.exit(2); }

let built = 0, broken = 0;
ids.forEach(id => {
  const seen = new Map();
  combos(G.get(id)).forEach(o => {
    built++;
    problems(G, G.get(id), o).forEach(p => { if (!seen.has(p)) seen.set(p, { o, n: 0 }); seen.get(p).n++; });
  });
  seen.forEach((v, p) => { broken++; console.log('BROKEN  ' + id + ': ' + p + ' (' + v.n + ' times, first with ' + JSON.stringify(v.o) + ')'); });
});
console.log(ids.length + ' props, ' + built + ' drawings, ' + (broken ? broken + ' problems' : 'no problems'));

if (ref) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gopher-ref-'));
  try {
    const git = a => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 28 });
    git(['ls-tree', '--name-only', ref, 'src/']).toString().trim().split('\n')
      .forEach(f => fs.writeFileSync(path.join(tmp, path.basename(f)), git(['show', ref + ':' + f])));
    const now = {};
    ids.forEach(id => { now[id] = combos(G.get(id)).map(o => [o, G.build(id, o).svg]); });
    const R = load(tmp);
    const added = ids.filter(id => !R.get(id)), changed = [];
    ids.filter(id => R.get(id)).forEach(id => {
      const n = now[id].filter(([o, svg]) => { try { return R.build(id, o).svg !== svg; } catch (e) { return true; } }).length;
      if (n) changed.push(id + ' (' + n + ' of ' + now[id].length + ')');
    });
    const gone = args.length ? [] : R.props.map(p => p.id).filter(id => !G.get(id));
    console.log('against ' + ref + ': changed ' + (changed.join(', ') || 'none') + '; added ' + (added.join(', ') || 'none') + '; removed ' + (gone.join(', ') || 'none'));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
process.exit(broken ? 1 : 0);
