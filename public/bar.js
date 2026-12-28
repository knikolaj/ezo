// The control bar: small menus that open upwards, icon states, focus. Shared by all towns.
/* what is seen while a town is being painted (#veil in town.css). It starts here, before the scene has even arrived, in the light and the weather chosen last time.
   look(canvas): the first quick painting is ready, so show it evenly out of focus: shrunk to a hundred or so points and stretched back by doubling, which leaves no thin line sharp.
   off(): the town is there, let the veil melt away */
{
const veil = document.getElementById('veil'), soft = document.getElementById('soft'), page = document.body, read = k => { try { return localStorage.getItem(k); } catch { return null; } };
page.dataset.town ||= read('town-scene') || 'alpine';
let set = {}; try { set = JSON.parse(read(page.dataset.town === 'tbilisi' ? 'cozy-tbilisi' : 'cozy-town'))?.set || {}; } catch { /* damaged settings: the scene starts afresh too */ }
const h = new Date().getHours(), time = set.time === 'clock' ? h >= 9 && h < 16 ? 'day' : h === 8 || h === 16 ? 'dusk' : h >= 6 && h < 23 ? 'night' : 'deep' : set.time || 'dusk';
page.dataset.time = time; page.dataset.snow = set.snow ?? '1';
window.townVeil = {
  look(cv) {
    const copy = (from, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, w, h); return c; };
    const f = 112 / Math.max(cv.width, cv.height), W = Math.max(1, Math.round(cv.width * f)), H = Math.max(1, Math.round(cv.height * f));
    let k = 1; while (W * k * 2 < cv.width) k *= 2;
    let c = cv; for (; k >= 1; k /= 2) c = copy(c, W * k, H * k);
    for (k = 2; k <= 4; k *= 2) c = copy(c, W * k, H * k);
    soft.width = c.width; soft.height = c.height; soft.getContext('2d').drawImage(c, 0, 0); soft.classList.add('on');
  },
  off() { page.classList.add('painted'); veil.classList.add('off'); setTimeout(() => veil.remove(), 1700); },
};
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
   keep: where the choice is stored, {kind: [slider 0..150, off]}; tell(levels, kind) passes it on */
const KINDS = { steps: 'Footsteps', wind: 'Wind and snow', road: 'Cars', tram: 'Tram', train: 'Train', clock: 'Church clock', homes: 'Music at home', birds: 'Birds', bells: 'Shops and sleigh', fires: 'Street fires', work: 'Shovel, snowballs', place: 'Café, church…' };
window.townMixer = (names, keep, tell) => {
  const box = document.getElementById('kinds'), rows = {}, at = k => { const v = keep[k]; return Array.isArray(v) && v[0] >= 0 && v[0] <= 150 ? v : [100, 0]; };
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
