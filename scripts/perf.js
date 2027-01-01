// How heavy is a frame now, compared with the version people already have? Both are drawn in turns in the same run, so a tired computer slows both alike.
// npm run perf [-- [commit, default origin/main] [--all] [--town=castle] [--browser=firefox]]     Once before: npm i --no-save playwright && npx playwright install chromium-headless-shell firefox
// Pictures are drawn by the processor, without the graphics card: look at the change, not at the milliseconds. Exit code 1: some frame became slower than LIMIT.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import { execFileSync, spawn, spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';

const LIMIT = .1, PAIRS = 30, WARM = 12, COUNT = 24, WORKERS = Math.max(1, Math.min(5, os.cpus().length >> 2));
const ROOT = fileURLToPath(new URL('../', import.meta.url)), args = process.argv.slice(2), flag = n => args.find(a => a.startsWith(`--${n}=`))?.split('=')[1], ref = args.find(a => !a.startsWith('--')) ?? 'origin/main';
const KEY = { alpine: 'cozy-town', tbilisi: 'cozy-tbilisi', castle: 'cozy-castle' }, TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const WIDE = [960, 540], TALL = [540, 960], HEAVY = '2.6';
let pw; try { pw = await import('playwright'); } catch { console.error('Playwright is missing. Once: npm i --no-save playwright && npx playwright install chromium-headless-shell firefox'); process.exit(2); }

/* runs in the page before the town: frames are ours to call, the clock and chance are the same for both versions */
const puppet = ([key, set]) => {
  localStorage.setItem(key, JSON.stringify({ set }));
  const real = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), Real = Date, start = Real.parse('2027-01-12T19:07:00'); let clock = null, next = null, seed = 1;
  performance.now = () => clock ?? real(); Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(start + performance.now()); } static now() { return start + performance.now(); } };
  window.requestAnimationFrame = f => f.name === 'loop' ? (next = f, 0) : raf(f);
  let eye;
  const step = () => { if (!next) throw new Error('the town has no loop() to call'); clock += 1000 / 30; const f = next; next = null; f(clock); };
  const seen = () => { eye ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }); eye.drawImage(document.getElementById('cv'), 0, 0, 1, 1, 0, 0, 1, 1); return eye.getImageData(0, 0, 1, 1).data[0]; }; // makes the browser finish the picture
  window.PERF = {
    begin() { clock = 1e6; seed = 7; },
    run(n) { const t = real(); for (let i = 0; i < n; i++) { step(); seen(); } return (real() - t) / n; },
    /* calls that cost, for each frame: the same on every computer */
    count(n) {
      const got = { gradients: 0, clips: 0, shapes: 0, pictures: 0, pixels: 0 }, P = CanvasRenderingContext2D.prototype, back = [], wrap = (o, name, f) => { const was = o[name]; if (!was) return; o[name] = function (...a) { f(this, a); return was.apply(this, a); }; back.push(() => o[name] = was); };
      const area = (c, w, h) => { const m = c.getTransform(); got.pixels += Math.min(Math.abs(w * h * (m.a * m.d - m.b * m.c)), c.canvas.width * c.canvas.height); };
      for (const k of ['createLinearGradient', 'createRadialGradient']) wrap(P, k, () => got.gradients++); wrap(P, 'clip', () => got.clips++); for (const k of ['fill', 'stroke', 'fillText']) wrap(P, k, () => got.shapes++);
      wrap(P, 'drawImage', (c, a) => { got.pictures++; a.length > 5 ? area(c, a[7], a[8]) : area(c, a[3] ?? a[0].width, a[4] ?? a[0].height); }); wrap(P, 'fillRect', (c, a) => area(c, a[2], a[3]));
      if (window.WebGL2RenderingContext) for (const k of ['texImage2D', 'texSubImage2D']) wrap(WebGL2RenderingContext.prototype, k, (c, a) => { const s = a[a.length - 1]; got.pictures++; got.pixels += (s?.width ?? 0) * (s?.height ?? 0); });
      for (let i = 0; i < n; i++) step(); for (const f of back) f();
      for (const k in got) got[k] /= n; got.pixels /= 1e6; return got;
    },
  };
};

const serve = async dir => {
  const srv = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x'), m = u.pathname.match(/^\/town\/(\w+)$/), f = path.join(dir, m ? 'town.html' : path.normalize(u.pathname)); if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return r.writeHead(404).end();
    let b = fs.readFileSync(f); if (m) { const town = m[1]; b = b.toString().replace('<script src="/net.js"></script>', `<script src="/scenes/${town}.js"></script>`).replace('<body>', `<body data-town="${town}">`); if (!b.includes(`data-town="${town}"`) || !b.includes(`/scenes/${town}.js`)) return r.writeHead(500).end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] ?? 'application/octet-stream' }).end(b);
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); return { srv, url: `http://127.0.0.1:${srv.address().port}` };
};

const median = l => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
/* one picture in both versions */
async function measure(c, urls, core) {
  const browser = await pw[c.browser].launch();
  try {
    const pages = await Promise.all(urls.map(async url => {
      const p = await (await browser.newContext({ viewport: { width: c.size[0], height: c.size[1] } })).newPage(), errors = [], open = new Set(); p.on('pageerror', e => errors.push(e.message)); p.on('request', r => open.add(r)); for (const e of ['requestfinished', 'requestfailed']) p.on(e, r => open.delete(r));
      await p.addInitScript(puppet, [KEY[c.town], { time: c.time, snow: HEAVY, names: false, cam: 'low', fps: 30, style: 'water', gpu: !!c.gpu }]);
      await p.goto(`${url}/town/${c.town}`); await p.waitForSelector('#veil', { state: 'detached', timeout: 120000 }); await p.waitForTimeout(2000); for (let i = 0; open.size; i++) { if (i > 80) throw new Error(`${c.town} does not finish loading`); await p.waitForTimeout(250); } // the castle fetches its other pictures a little later
      return { p, errors };
    }));
    if (pinned) pin(core); await Promise.all(pages.map(x => x.p.evaluate(n => { PERF.begin(); PERF.run(n); }, WARM)));
    const [a, b] = pages, was = [], now = [], one = async (x, l) => l.push(await x.p.evaluate(() => PERF.run(1)));
    for (let i = 0; i < PAIRS; i++) { if (i % 2) { await one(b, now); await one(a, was); } else { await one(a, was); await one(b, now); } }
    const [ca, cb] = await Promise.all(pages.map(x => x.p.evaluate(n => PERF.count(n), COUNT)));
    if (process.env.RAW) fs.appendFileSync(process.env.RAW, JSON.stringify([was, now]) + '\n');
    return { ...c, was: median(was), now: median(now), change: median(now.map((v, i) => v / was[i])) - 1, ca, cb, errors: b.errors };
  } finally { await browser.close(); }
}
/* Every picture has a browser of its own, held on one core while it is timed: both versions share it, so a fast and a slow core of a laptop cannot take sides. Without taskset (Mac, Windows) pictures go one by one. */
const pinned = spawnSync('taskset', ['-V']).status === 0;
const pin = core => { const kids = pid => fs.readdirSync(`/proc/${pid}/task`).flatMap(t => { try { return fs.readFileSync(`/proc/${pid}/task/${t}/children`, 'utf8').trim().split(' ').filter(Boolean); } catch { return []; } }).flatMap(k => { try { return [k, ...kids(k)]; } catch { return []; } }); for (const k of kids(process.pid)) spawnSync('taskset', ['-acp', String(core), k]); };
const apart = (c, urls, worker) => new Promise((ok, no) => {
  const k = spawn(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, EZO_PERF: JSON.stringify([c, urls, 2 + worker * 4]) } }); let out = '', err = '';
  k.stdout.on('data', d => out += d); k.stderr.on('data', d => err += d); k.on('error', no); k.on('close', code => { try { if (code) throw 0; ok(JSON.parse(out)); } catch { no(new Error(`${c.browser} ${c.town} ${c.time}: ${err.trim().split('\n').find(l => /Error/.test(l)) ?? 'stopped with ' + code}`)); } });
});

async function main() {
  const old = fs.mkdtempSync(path.join(os.tmpdir(), 'ezo-perf-')), servers = []; let bad = false;
  try {
    const commit = execFileSync('git', ['rev-parse', '--short', '--verify', ref + '^{commit}'], { cwd: ROOT, encoding: 'utf8' }).trim();
    execFileSync('tar', ['-x', '-C', old], { input: execFileSync('git', ['archive', commit, 'public'], { cwd: ROOT, maxBuffer: 1 << 29 }) });
    for (const d of [path.join(old, 'public'), path.join(ROOT, 'public')]) servers.push(await serve(d));
    const cases = [], all = args.includes('--all');
    for (const time of all ? ['day', 'night'] : ['night']) cases.push({ browser: 'chromium', town: 'tbilisi', time, size: WIDE, gpu: true }); // the same town through WebGL
    for (const browser of ['chromium', 'firefox']) for (const town of Object.keys(KEY)) for (const [time, size] of all ? [['day', WIDE], ['day', TALL], ['night', WIDE], ['night', TALL]] : [['day', WIDE], ['night', TALL]]) cases.push({ browser, town, time, size });
    const todo = cases.filter(c => (!flag('town') || c.town === flag('town')) && (!flag('browser') || c.browser === flag('browser'))), urls = servers.map(s => s.url); if (!todo.length) throw new Error('nothing to measure: check --town and --browser');
    console.log(`This folder against ${commit} (${ref}), heavy snow, ${todo.length} pictures…\n`);
    const done = [], queue = [...todo]; await Promise.all(Array.from({ length: pinned ? WORKERS : 1 }, async (_, w) => { for (let c; c = queue.shift();) done[todo.indexOf(c)] = await apart(c, urls, w); }));
    const pct = v => (v >= 0 ? '+' : '−') + Math.abs(v * 100).toFixed(0) + '%', cell = (s, n) => String(s).padStart(n);
    console.log('browser   town     light  screen      was ms   now ms  change   what is drawn more or less in a frame');
    for (const d of done) {
      const slow = d.change > LIMIT; bad ||= slow || d.errors.length > 0;
      const more = Object.keys(d.ca).filter(k => Math.abs(d.cb[k] - d.ca[k]) > Math.max(d.ca[k] * .1, k === 'pixels' ? .05 : 1)).map(k => `${k} ${d.ca[k].toFixed(1)}→${d.cb[k].toFixed(1)}${k === 'pixels' ? ' million' : ''}`).join(', ');
      console.log(d.browser.padEnd(9), (d.town + (d.gpu ? '*' : '')).padEnd(8), d.time.padEnd(6), d.size.join('×').padEnd(9), cell(d.was.toFixed(1), 8), cell(d.now.toFixed(1), 8), cell(pct(d.change), 7), slow ? ' SLOWER ' : '        ', more, d.errors.length ? 'ERROR: ' + d.errors[0] : '');
    }
    console.log(`\n* through WebGL.  ${bad ? `Something is more than ${LIMIT * 100}% slower or broken. Run it once more to be sure, then look at what is drawn.` : `No frame is more than ${LIMIT * 100}% slower.`}`); if (bad) process.exitCode = 1;
  } catch (e) { console.error('perf:', e.message); process.exitCode = 2; } finally { for (const { srv } of servers) { srv.closeAllConnections(); srv.close(); } fs.rmSync(old, { recursive: true, force: true }); }
}
if (process.env.EZO_PERF) console.log(JSON.stringify(await measure(...JSON.parse(process.env.EZO_PERF)))); else await main();
