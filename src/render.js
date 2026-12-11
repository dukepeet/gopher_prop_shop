// Render gophers to SVG files from the command line.
// usage: node render.js OUTDIR [id[:key=value,...] ...]      (no ids: every prop with its defaults)
// Extra prop files (loaded after the built-in ones) can be listed in GOPHER_EXTRA_PROPS, separated by commas.
const fs = require('fs');
const path = require('path');
globalThis.GOPHER_BASE = require('./base-data.js');
globalThis.GOPHER_BASE_SEATED = require('./base-seated.js');
const G = require('./engine.js');
for (const f of ['props-strings.js', 'props-band.js', 'props-everyday.js', 'props-play.js', 'props-devops.js']) require('./' + f);
for (const f of (process.env.GOPHER_EXTRA_PROPS || '').split(',').filter(Boolean)) require(path.resolve(f));
const out = process.argv[2];
if (!out) { console.error('usage: node render.js OUTDIR [id[:key=value,...] ...]'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
let jobs = process.argv.slice(3);
if (!jobs.length) jobs = G.props.map(p => p.id);
for (const job of jobs) {
  const [id, rest] = job.split(':');
  if (!G.get(id)) { console.error('unknown prop ' + id + '; known: ' + G.props.map(p => p.id).join(', ')); process.exit(2); }
  const opts = {};
  let tag = '';
  if (rest) for (const kv of rest.split(',')) {
    const [k, v] = kv.split('=');
    opts[k] = v === 'true' ? true : v === 'false' ? false : (/^-?[\d.]+$/.test(v) ? Number(v) : v);
    tag += '_' + k + '-' + String(v).replace('#', '');
  }
  const r = G.build(id, opts);
  const file = path.join(out, id + tag + '.svg');
  fs.writeFileSync(file, r.svg);
  console.log(file, 'viewBox', r.viewBox.map(v => Math.round(v * 10) / 10).join(' '), 'bytes', r.svg.length);
}
