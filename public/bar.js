// The control bar: small menus that open upwards, icon states, focus. Shared by all towns.
{
const bar = document.getElementById('bar'), full = document.getElementById('full');
let open = null, idle;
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
addEventListener('keydown', e => { if (e.key === 'Escape') shut(bar.contains(document.activeElement)); });
document.addEventListener('fullscreenchange', () => { const on = !!document.fullscreenElement; full.classList.toggle('on', on); full.ariaLabel = full.title = on ? 'Exit full screen' : 'Full screen'; });
}
