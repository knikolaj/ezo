// The control bar: small menus that open upwards, icon states, focus. Shared by all towns.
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
  const p = document.getElementById(b.getAttribute('aria-controls')), r = bar.getBoundingClientRect(); p.hidden = false;
  p.style.left = Math.max(12 - r.left, Math.min(b.offsetLeft, innerWidth - 12 - r.left - p.offsetWidth)) + 'px'; rest();
};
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
