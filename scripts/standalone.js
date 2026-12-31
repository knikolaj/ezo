// Builds one-file demo pages (no server, made-up friends) into dist/<scene>.html
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
// page title, search text and picture description of scenes other than the default one
const HEAD = { tbilisi: {"head": "<title>Old Tbilisi with friends</title>\n<meta name=\"claude:search\" content=\"A living painting for a second screen or projector: snowy Old Tbilisi with carved balconies, brick bath domes, a hilltop fortress and a cable car. The picture slowly drifts from watercolour into swirling thick brushwork and back. Fifteen windows belong to friends and show who is working, having tea or away. Change the style, time of day, snow, and each name and status. Cozy ambience, lo-fi coworking.\">", "label": "Snowy Old Tbilisi: friends work behind the windows while a yellow minibus passes"} };
const TBILISI = new Set(['bath', 'oven', 'choir1', 'choir2', 'feast', 'clink', 'pour', 'mraval', 'netavi', 'shen']), SHARED = new Set(['nave', 'cafe', 'fire', 'violin1', 'violin2', 'piano1', 'piano2', 'shovel', 'robin', 'winding']);
const out = new URL('../dist/', import.meta.url); fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(new URL('../public/scenes/', import.meta.url)).filter(f => f.endsWith('.js') && f !== 'castle.js')) { // the castle is made of pictures: npm run site shows it
  const put = (s, a, b) => { if (!s.includes(a)) throw new Error('missing in town.html: ' + a); return s.replace(a, () => b); };
  let s = put(read('town.html'), '<link rel="stylesheet" href="/town.css">', `<style>\n${read('town.css')}</style>`);
  s = put(s, '<link rel="stylesheet" href="/fonts/fonts.css">', `<style>\n${read('fonts/fonts.css').replace(/url\((.*?)\)/g, (_, n) => `url(data:font/woff2;base64,${fs.readFileSync(new URL('../public/fonts/' + n, import.meta.url)).toString('base64')})`)}</style>`);
  s = put(s, s.match(/<link rel="icon".*\n<link rel="apple-touch-icon".*\n/)[0], ''); // no server, no icon files
  s = put(s, s.match(/<meta name="description"[\s\S]*?<meta name="twitter:card".*\n/)[0], ''); // no address, no link preview
  s = put(s, '<script src="/looks.js"></script>', `<script>\n${read('looks.js')}</script>`);
  s = put(s, '<script src="/bar.js"></script>', `<script>\n${read('bar.js')}</script>`);
  s = put(s, '<script src="/sound.js"></script>', `<script>\n${read('sound.js')}</script>`);
  s = put(s, '<script src="/lofi.js"></script>', `<script>\n${read('lofi.js')}</script>`);
  // recordings travel inside the page, only those this town plays
  s = put(s, '<script>\n// Town sounds.', `<script>window.TAPES=${JSON.stringify(Object.fromEntries(fs.readdirSync(new URL('../public/sounds/', import.meta.url)).filter(n => n.endsWith('.mp3') && (SHARED.has(n.slice(0, -4)) || TBILISI.has(n.slice(0, -4)) === (f === 'tbilisi.js'))).map(n => [n.slice(0, -4), fs.readFileSync(new URL('../public/sounds/' + n, import.meta.url)).toString('base64')])))}</script>\n<script>\n// Town sounds.`);
  s = put(s, '<script src="/net.js"></script>', `<script>\n${read('scenes/' + f)}</script>`);
  s = put(s, '<body>', `<body data-town="${f.slice(0, -3)}">`);
  const own = HEAD[f.replace(/\.js$/, '')];
  if (own) { s = put(s, s.match(/<title>.*?<\/title>\n<meta name="claude:search".*?>/s)[0], own.head); s = put(s, s.match(/aria-label="([^"]*friends work[^"]*)"/)[1], own.label); }
  fs.writeFileSync(new URL(f.replace(/\.js$/, '.html'), out), s); console.log('dist/' + f.replace(/\.js$/, '.html'));
}
