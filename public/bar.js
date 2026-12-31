// The control bar: small menus that open upwards, icon states, focus. Shared by all towns.
/* what is seen while a town is being painted: its tiny picture from looks.js in the light chosen last time, stretched by doubling so that it is evenly out of focus.
   It is here before the scene has even arrived. off(): the town is ready, let the veil melt away */
{
const veil = document.getElementById('veil'), soft = document.getElementById('soft'), page = document.body, read = k => { try { return localStorage.getItem(k); } catch { return null; } };
// ?town=castle in a link chooses the town once; after that the choice in the menu counts
{ const u = new URL(location), t = u.searchParams.get('town'); if (!page.dataset.town && t && Object.hasOwn(window.LOOKS, t)) try { localStorage.setItem('town-scene', t); u.searchParams.delete('town'); history.replaceState(null, '', u); } catch { /* private mode */ } }
page.dataset.town ||= read('town-scene') || 'alpine';
// the open town for passers-by goes without the castle: its pictures and radio weigh too much for a short visit
window.OPEN = /\/open-house$/.test(location.pathname); if (window.OPEN && page.dataset.town === 'castle') page.dataset.town = 'alpine';
const looks = window.LOOKS[page.dataset.town] || window.LOOKS.alpine;
let set = {}; try { set = JSON.parse(read({ tbilisi: 'cozy-tbilisi', castle: 'cozy-castle' }[page.dataset.town] || 'cozy-town'))?.set || {}; } catch { /* damaged settings: the scene starts afresh too */ }
set.time ||= page.dataset.town === 'castle' ? 'night' : 'dusk';
const h = new Date().getHours(), time = set.time === 'clock' ? h >= 9 && h < 16 ? 'day' : h === 8 || h === 16 ? 'dusk' : h >= 6 && h < 23 ? 'night' : 'deep' : set.time;
const img = new Image(), side = innerWidth / innerHeight < .9 ? '-tall' : '-wide';
img.onload = () => {
  let c = img, w = img.width, h = img.height;
  for (let i = 0; i < 4; i++) { w *= 2; h *= 2; const n = document.createElement('canvas'); n.width = w; n.height = h; const x = n.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, w, h); c = n; }
  soft.width = w; soft.height = h; soft.getContext('2d').drawImage(c, 0, 0);
};
img.src = 'data:image/webp;base64,' + (looks[time + side] || looks['dusk' + side]);
window.townVeil = { off() { page.classList.add('painted'); veil.classList.add('off'); setTimeout(() => veil.remove(), 1700); } };
}
/* phones: a page there gets a few hundred megabytes for pictures, and a desktop-sized town would be closed by the browser.
   LIGHT limits the scale of the painted layers (s) and the longer side of the screen picture (side); after a crash the next try is smaller still */
{
const touch = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches, load = document.getElementById('load');
if (touch) {
  let tries = 0; try { tries = +sessionStorage.getItem('painting') || 0; sessionStorage.setItem('painting', tries + 1); } catch { /* private mode */ }
  window.LIGHT = [{ s: .8, side: 1700 }, { s: .6, side: 1280 }, { s: .45, side: 960 }][Math.min(tries, 2)];
  new MutationObserver((_, o) => { if (!load.hidden) return; o.disconnect(); setTimeout(() => { try { sessionStorage.removeItem('painting'); } catch { /* private mode */ } }, 6000); }).observe(load, { attributes: true });
}
/* a phone that feeds a projector must not fall asleep; the same in full screen anywhere */
let lock = null, asking = false;
const awake = async () => {
  const want = !document.hidden && (touch || !!document.fullscreenElement);
  if (!want) { lock?.release().catch(() => {}); lock = null; return; }
  if (asking || (lock && !lock.released) || !navigator.wakeLock) return;
  asking = true; try { lock = await navigator.wakeLock.request('screen'); } catch { /* low battery, or the browser wants a tap first */ } asking = false;
};
for (const k of ['visibilitychange', 'fullscreenchange', 'pointerup']) document.addEventListener(k, awake); awake();
}
/* every visit starts silent, but whoever goes from one town to another with the sound on hears the next one, too: the page is loaded anew, so the wish waits in the session.
   on: turns the sound on; wake: called at the first click or key, for browsers that keep a new page silent until then */
{
const KEY = 'ezo-sound';
window.leaveTown = () => { try { if (document.getElementById('sound').getAttribute('aria-pressed') === 'true') sessionStorage.setItem(KEY, '1'); } catch { /* private mode */ } };
window.arriveTown = (on, wake) => {
  try { if (!sessionStorage.getItem(KEY)) return; sessionStorage.removeItem(KEY); } catch { return; }
  on(); for (const k of ['pointerup', 'keydown']) addEventListener(k, wake, { once: true });
};
}
{
const bar = document.getElementById('bar'), full = document.getElementById('full');
let open = null, idle;
if (!document.documentElement.requestFullscreen) full.hidden = true; // iPhone: the Home Screen icon opens the page without the browser bars
const shut = back => { if (!open) return; const b = open; open = null; clearTimeout(idle); document.getElementById(b.getAttribute('aria-controls')).hidden = true; b.setAttribute('aria-expanded', 'false'); if (back) b.focus(); dispatchEvent(new PointerEvent('pointermove')); };
// a menu left open closes by itself, so it does not stay on a projector
const rest = () => { clearTimeout(idle); if (open) idle = setTimeout(shut, 20000); };
const show = b => {
  shut(); open = b; b.setAttribute('aria-expanded', 'true');
  document.getElementById(b.getAttribute('aria-controls')).hidden = false; lay(); rest();
};
/* over its button, inside the screen; on a phone the bar takes two rows and leaves less room above */
const lay = () => {
  if (!open) return; const b = open, p = document.getElementById(b.getAttribute('aria-controls')), r = bar.getBoundingClientRect();
  p.style.maxHeight = Math.max(120, r.top - 18) + 'px'; p.style.left = Math.max(12 - r.left, Math.min(b.offsetLeft, innerWidth - 12 - r.left - p.offsetWidth)) + 'px';
};
addEventListener('resize', lay);
bar.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.hasAttribute('aria-controls')) { if (open === b) shut(); else show(b); }
  else if (b.closest('[data-pick]')) shut();
  // a clicked button must not keep the focus: it would hold the bar open and take the next key
  if (e.detail) b.blur();
});
for (const k of ['input', 'pointermove', 'keydown']) bar.addEventListener(k, rest);
addEventListener('pointerdown', e => { if (!bar.contains(e.target)) shut(); });
/* a list opened with the mouse keeps the focus when the same line is picked again, and the arrow keys would then switch its lines instead of moving the camera.
   freeKeys gives them back to the town; whoever came to the list with the keyboard keeps them */
let mouse = false; addEventListener('pointerdown', () => { mouse = true; }, true); addEventListener('keydown', e => { if (e.key === 'Tab') mouse = false; }, true);
const unfolded = s => { try { return s.matches(':open'); } catch { return false; } };
window.freeKeys = e => { const s = e.target; if (!mouse || s.tagName !== 'SELECT' || !/^Arrow/.test(e.key) || unfolded(s)) return false; s.blur(); return true; };
addEventListener('keydown', e => { if (e.key === 'Escape') shut(bar.contains(document.activeElement)); });
document.addEventListener('fullscreenchange', () => { const on = !!document.fullscreenElement; full.classList.toggle('on', on); full.ariaLabel = full.title = on ? 'Exit full screen' : 'Full screen'; });
}
{
/* the mixer: every kind of sound of the town has its own loudness. The slider is squared, so an even step is an even step to the ear; a click on the name mutes it.
   keep: where the choice is stored, {kind: [slider 0..150, off]}; tell(levels, kind) passes it on; start: the same for kinds that are not simply on at first */
const KINDS = { steps: 'Footsteps', wind: 'Wind and snow', road: 'Cars', tram: 'Tram', train: 'Train', clock: 'Church clock', homes: 'Music at home', birds: 'Birds', bells: 'Shops and sleigh', fires: 'Street fires', work: 'Shovel, snowballs', place: 'Café, church…' };
window.townMixer = (names, keep, tell, start = {}) => {
  const box = document.getElementById('kinds'), rows = {}, at = k => { const v = keep[k]; return Array.isArray(v) && v[0] >= 0 && v[0] <= 150 ? v : start[k] ?? [100, 0]; };
  const levels = () => Object.fromEntries(Object.keys(rows).map(k => { const [v, off] = at(k); return [k, off ? 0 : (v / 100) ** 2]; }));
  const show = () => { for (const [k, { name, range }] of Object.entries(rows)) { const [v, off] = at(k); name.setAttribute('aria-pressed', !off); range.value = v; range.classList.toggle('off', !!off); } };
  const put = (k, v, off, done) => { keep[k] = [v, off ? 1 : 0]; show(); tell(levels(), done && !off && v ? k : null); };
  for (const [k, name] of Object.entries({ ...KINDS, ...names })) {
    if (!name) continue;
    const row = document.createElement('div'), b = document.createElement('button'), r = document.createElement('input');
    row.className = 'row'; b.className = 'kind'; b.textContent = name; b.title = 'Click to mute or bring back';
    Object.assign(r, { type: 'range', min: 0, max: 150, step: 5, ariaLabel: name }); row.append(b, r); box.append(row); rows[k] = { name: b, range: r };
    b.onclick = () => { const [v, off] = at(k); put(k, v || 100, !off, true); };
    r.oninput = () => put(k, +r.value, 0); r.onchange = () => { put(k, +r.value, 0, true); r.blur(); };
  }
  document.getElementById('hush').onclick = () => { for (const k in rows) keep[k] = [at(k)[0], 1]; show(); tell(levels()); };
  document.getElementById('even').onclick = () => { for (const k in rows) delete keep[k]; show(); tell(levels()); };
  show(); return levels;
};
}
{
/* the focus timer. It lives in localStorage, so it goes on after a reload or a change of town: end = the moment it runs out, left = what remained when it was paused (milliseconds), tucked = its window is put away until the clock in the bar is pressed or the time is up */
const $ = id => document.getElementById(id), KEY = 'ezo-timer', box = $('tick'), minutes = $('minutes');
const whole = v => Math.min(180, Math.max(1, Math.round(+v) || 25));
let t = { min: 25, end: 0, left: 0, done: false, tucked: false }, beat = 0, ctx = null, chime = null;
try { const v = JSON.parse(localStorage.getItem(KEY)); if (v) t = { min: whole(v.min), end: +v.end || 0, left: +v.left || 0, done: !!v.done, tucked: !!v.tucked }; } catch { /* damaged or private mode: the usual 25 minutes */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* private mode */ } dispatchEvent(new Event('town-timer')); };
window.joinTimer = ms => go(ms); // the same end as a friend's
window.townTimer = () => left() && t.end ? left() : 0; // for net.js: friends see on the card how much is left
const left = () => t.end ? Math.max(0, t.end - Date.now()) : t.left;
/* two soft low strokes, like a singing bowl touched with felt: they swell instead of striking, so nobody jumps.
   They are given to the audio clock beforehand, because a hidden tab is woken too rarely to ring in time */
const mute = () => { if (!chime) return; try { chime.out.disconnect(); } catch { /* already gone */ } chime = null; };
const ring = ms => {
  mute(); if (!ctx) return; const at = ctx.currentTime + ms / 1000 + .05, out = ctx.createGain(), dull = ctx.createBiquadFilter(); out.gain.value = .13; dull.type = 'lowpass'; dull.frequency.value = 1300; out.connect(dull).connect(ctx.destination);
  for (const [when, v] of [[0, 1], [2.2, .7]]) for (const [f, a, d] of [[349.23, 1, 3.6], [350.4, .5, 3.4], [523.25, .4, 2.8], [698.46, .08, 1.6]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), s = at + when; o.frequency.value = f;
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(a * v, s + .14); g.gain.exponentialRampToValueAtTime(.0006, s + d); o.connect(g).connect(out); o.start(s); o.stop(s + d + .05);
  }
  chime = { out, at };
};
// browsers allow sound only after a click or a key
const voice = () => { if (ctx) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx = new C(); ctx.resume?.(); if (t.end) ring(left()); };
const show = () => {
  const on = !!(t.end || t.left || t.done), s = Math.ceil(left() / 1000), h = Math.floor(s / 60);
  box.hidden = !on || t.tucked; box.classList.toggle('held', on && !t.end && !t.done); box.classList.toggle('done', t.done); $('timer').classList.toggle('going', !!t.end); $('timer').title = on && t.tucked ? 'Show the timer' : 'Focus timer';
  const name = t.done ? 'Time for a break' : t.end ? 'Focus session' : 'Paused', figures = h + ':' + String(s % 60).padStart(2, '0');
  if ($('tick-name').textContent !== name) $('tick-name').textContent = name; if ($('left').textContent !== figures) $('left').textContent = figures;
  $('hold').textContent = t.done ? 'Once more' : t.end ? 'Pause' : 'Resume'; $('reset').hidden = t.done; $('begin').textContent = on && !t.done ? 'Start anew' : 'Start';
};
const step = () => {
  clearTimeout(beat);
  if (t.end && !left()) { if (chime && ctx && chime.at - ctx.currentTime > .5) ring(0); chime = null; Object.assign(t, { end: 0, left: 0, done: true, tucked: false }); keep(); } // the computer slept: ring now
  show(); if (t.end) beat = setTimeout(step, left() % 1000 + 15);
};
const go = ms => { voice(); Object.assign(t, { end: Date.now() + ms, left: 0, done: false, tucked: false }); ring(ms); keep(); step(); };
const set = v => { t.min = whole(v); minutes.value = t.min; keep(); };
$('less').onclick = () => set(Math.max(5, (Math.ceil(t.min / 5) - 1) * 5)); $('more').onclick = () => set((Math.floor(t.min / 5) + 1) * 5);
minutes.onchange = () => set(minutes.value); minutes.onfocus = () => minutes.select();
$('timing').onsubmit = e => { e.preventDefault(); set(minutes.value); go(t.min * 60000); };
$('hold').onclick = () => { if (t.done) go(t.min * 60000); else if (t.end) { t.left = left(); t.end = 0; mute(); keep(); step(); } else go(t.left); };
$('reset').onclick = () => { if (t.end) go(t.min * 60000); else { t.left = t.min * 60000; keep(); step(); } };
$('tuck').onclick = () => { t.tucked = true; keep(); step(); };
// a window that was put away comes back at the first press; the next one opens the panel as usual
$('timer').addEventListener('click', e => { if (!t.tucked || !(t.end || t.left)) return; e.stopPropagation(); t.tucked = false; keep(); step(); if (e.detail) $('timer').blur(); });
$('end').onclick = () => { mute(); Object.assign(t, { end: 0, left: 0, done: false }); keep(); step(); };
box.addEventListener('click', e => { if (e.detail) e.target.closest('button')?.blur(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) step(); });
addEventListener('storage', e => { if (e.key !== KEY || !e.newValue) return; try { t = JSON.parse(e.newValue); } catch { return; } mute(); minutes.value = t.min; step(); }); // the same town in two tabs: one timer, and only the tab where it was started rings
if (t.end) for (const k of ['pointerup', 'keydown']) addEventListener(k, voice, { once: true });
minutes.value = t.min; step();
}
