// Makes public/looks.js: a tiny picture of each town in every light, wide and upright. The page shows it out of focus while the real town is being painted.
// Run after a visible change of a town:  node scripts/site.js && node scripts/looks.mjs /path/to/a/folder/with/playwright
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http';
const { chromium } = createRequire(path.resolve(process.argv[2] || '.') + '/')('playwright');
const root = new URL('../', import.meta.url), KEY = { alpine: 'cozy-town', tbilisi: 'cozy-tbilisi', castle: 'cozy-castle' }, looks = {}, b = await chromium.launch({ args: ['--no-sandbox'] });
const site = new URL('dist/site/', root), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = new URL('.' + (u === '/' ? '/index.html' : u), site); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'Content-Type': TYPES[path.extname(f.pathname)] ?? 'application/octet-stream' }).end(fs.readFileSync(f)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
// a town by its name in the command line, or all; the others stay as they are
const only = process.argv.slice(3), old = fs.readFileSync(new URL('public/looks.js', root), 'utf8'); if (only.length) Object.assign(looks, JSON.parse(old.slice(old.indexOf('{'), old.lastIndexOf(';')))); for (const t of only) looks[t] = {};
await Promise.all((only.length ? only : Object.keys(KEY)).map(async town => {
  for (const [side, width, height] of [['wide', 960, 540], ['tall', 540, 960]]) await Promise.all(['dusk', 'night', 'deep', 'day'].map(async time => {
    const c = await b.newContext({ viewport: { width, height } }), p = await c.newPage(); await p.route(/google/, r => r.abort());
    await p.addInitScript(([k, time]) => localStorage.setItem(k, JSON.stringify({ set: { time, snow: '0', cam: 'low', style: 'water', gpu: false } })), [KEY[town], time]);
    await p.goto(`http://127.0.0.1:${srv.address().port}/?town=${town}`); await p.waitForSelector('#veil', { state: 'detached', timeout: 90000 });
    const got = await p.evaluate(() => { let c = document.getElementById('cv'), w = c.width, h = c.height; const long = () => Math.max(w, h); while (long() > 64) { w = Math.max(1, Math.round(w / Math.min(2, long() / 64))); h = Math.max(1, Math.round(c.height * w / c.width)); const n = document.createElement('canvas'); n.width = w; n.height = h; const x = n.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, w, h); c = n; } return c.toDataURL('image/webp', .92).split(',')[1]; });
    (looks[town] ??= {})[time + '-' + side] = got; await c.close();
  }));
}));
await b.close(); srv.close();
const sorted = Object.fromEntries(Object.keys(KEY).map(t => [t, Object.fromEntries(Object.entries(looks[t]).sort())]));
fs.writeFileSync(new URL('public/looks.js', root), '// Made by scripts/looks.mjs: tiny pictures of the towns, shown out of focus while a town is being painted.\nwindow.LOOKS = ' + JSON.stringify(sorted, null, 1) + ';\n');
console.log(fs.statSync(new URL('public/looks.js', root)).size, 'bytes');
