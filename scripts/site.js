// Builds the demo site for GitHub Pages into dist/site: the same page and scenes, no server, made-up friends.
// Recordings stay separate files and are fetched only when somebody listens.
import fs from 'node:fs';
const from = new URL('../public/', import.meta.url), out = new URL('../dist/site/', import.meta.url);
const SITE = (process.env.SITE_URL || 'https://knikolaj.github.io/ezo').replace(/\/$/, '');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
for (const f of ['town.css', 'looks.js', 'bar.js', 'sound.js', 'lofi.js', 'icon.svg', 'icon.png', 'card.jpg', 'scenes', 'sounds', 'radio', 'fonts']) fs.cpSync(new URL(f, from), new URL(f, out), { recursive: true });
fs.copyFileSync(new URL('demo.js', import.meta.url), new URL('demo.js', out));
const put = (s, a, b) => { if (!s.includes(a)) throw new Error('missing in town.html: ' + a); return s.replaceAll(a, () => b); };
let s = fs.readFileSync(new URL('town.html', from), 'utf8');
s = put(s, '/net.js', '/demo.js');
s = put(s, '<script src="/looks.js"></script>', '<script>{ const t = new URLSearchParams(location.search).get("town"); if (/^(alpine|tbilisi|castle)$/.test(t)) document.body.dataset.town = t; }</script>\n<script src="/looks.js"></script>'); // the picture out of focus is of the town in the address
s = put(s, '{{origin}}', SITE);
s = put(s, 'Your window in our town is waiting', 'Ezo, a cozy town with friends');
s = put(s, "Your friends' windows light up while they work. Open the link and pick a window of your own.", "A painted town for your second screen: your friends' windows light up while they work.");
s = s.replace(/(href|src)="\/(?!\/)/g, '$1="'); // the demo lives in a folder of the site
fs.writeFileSync(new URL('index.html', out), s); console.log('dist/site/index.html');
