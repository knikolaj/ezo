// The lofi spot, an easter egg: in one far window of every town a girl in headphones sits over her papers, a cat sleeps before her.
// A click opens the live radio of Lofi Girl on YouTube in a new tab. The page only holds the link and loads nothing from there.
{
const cv = document.getElementById('cv'), tag = document.createElement('a'); let spot = null, away = 0, down = null;
Object.assign(tag, { id: 'lofi', href: 'https://www.youtube.com/@LofiGirl/live', target: '_blank', rel: 'noopener noreferrer', hidden: true, textContent: 'Lofi spot', title: 'Lofi Girl on YouTube' }); document.body.append(tag);
/* at(): where the pane is now, [left, top, right, bottom] in the page's pixels; covered(e): a nearer house stands before it. A small pane gets a margin, a larger one for fingers */
const over = e => {
  const r = e.target === cv && !document.querySelector('#join:not([hidden])') && spot?.at(); if (!r) return null;
  const m = Math.max(4, ((e.pointerType === 'touch' ? 40 : 24) - (r[2] - r[0])) / 2);
  return e.clientX > r[0] - m && e.clientX < r[2] + m && e.clientY > r[1] - m && e.clientY < r[3] + m && (!tag.hidden || !spot.covered(e)) ? r : null; // while the tag is shown, the edge of a chimney does not take the click away
};
const stay = () => { clearTimeout(away); away = 0; }, hide = () => { stay(); tag.hidden = true; };
/* the same paper tag as under the friends' windows (label() in the scenes), and it follows its window; unit(): the page's pixels in one unit of the town */
const put = () => {
  if (tag.hidden) return; const r = spot.at(); if (!r) return hide(); const u = spot.unit(); tag.style.setProperty('--u', u + 'px');
  tag.style.left = Math.max(6, Math.min(innerWidth - tag.offsetWidth - 6, (r[0] + r[2] - tag.offsetWidth) / 2)) + 'px'; tag.style.top = r[3] + 8 * u + 'px'; requestAnimationFrame(put);
};
const show = () => { stay(); if (tag.hidden) { tag.hidden = false; put(); } };
addEventListener('pointermove', e => { if (e.pointerType === 'touch' || e.buttons) return; if (e.target === tag) return stay(); const r = over(e); if (r) show(); else if (!tag.hidden && !away) away = setTimeout(hide, 450); });
addEventListener('pointerdown', e => { down = over(e) ? [e.clientX, e.clientY] : null; if (!down && e.target !== tag) hide(); });
// a mouse goes straight to the music; a finger cannot hover, so it sees the tag first
addEventListener('pointerup', e => { const r = down && over(e), still = r && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6; down = null; if (!still) return; if (e.pointerType === 'touch' && tag.hidden) show(); else if (e.button === 0) tag.click(); });
tag.addEventListener('click', () => { spot?.leave?.(); setTimeout(hide, 300); });
addEventListener('keydown', e => { if (e.key === 'Escape') hide(); }); addEventListener('resize', hide);

/* ---------- the room for the towns that are drawn (the castle has its own figures from Blender) ---------- */
const TAU = Math.PI * 2, INK = '#3b2d3d';
/* c: origin in the upper left corner of the pane, w x h: its size in units, 72 is a wide window. o: where they are and how large; t: seconds of the town */
const room = (c, w, h, t, o) => {
  const oval = (x, y, a, b, f, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fillStyle = f; c.fill(); }, box = (x, y, a, b, f) => { c.fillStyle = f; c.fillRect(x, y, a, b); };
  const path = (d, f, s, l) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } if (s) { c.strokeStyle = s; c.lineWidth = l; c.lineCap = c.lineJoin = 'round'; c.stroke(p); } };
  const soft = (x, y, r, col, a) => { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); c.fillStyle = q; c.fillRect(0, 0, w, h); };
  const at = (x, y, k, f) => { c.save(); c.translate(x, y); c.scale(k, k); f(); c.restore(); }, desk = h - 4 * o.k, gk = o.gk || o.k, br = Math.sin(t * 1.5) * .7, u = t % 37, up = u > 30 && u < 34;
  box(0, 0, w, h, o.wall); o.back?.(box, path, oval);
  soft(o.lamp + 3, desk - 10, 34 * o.k, '255,176,92', .5);
  /* the girl: the same build as the friends in the front windows, turned to the left and bent over her papers */
  at(o.girl, desk, gk, () => {
    const hx = up ? -3 : -5, hy = (up ? -31.5 : -29.5) + br + Math.sin(t * 2.6) * .35, hair = o.hair, skin = '#dda27c', top = '#3f7f5a';
    path(`M${hx + 6} ${hy - 4}Q${hx + 15} ${hy - 3} ${hx + 13} ${hy + 14}Q${hx + 9} ${hy + 8} ${hx + 5} ${hy + 3}Z`, hair); // the tail
    path(`M${hx + 4} ${hy + 9}Q17 -17 18 9H-14Q-13 -14 ${hx - 1} ${hy + 10}Z`, top); path(`M${hx + 4} ${hy + 9}Q17 -17 18 9H9Q9 -12 ${hx + 2} ${hy + 10}Z`, '#2f6448');
    box(hx - 2, hy + 5, 5.5, 6, '#c58a68'); oval(hx, hy, 7.2, 8.4, skin); oval(hx - 3.6, hy + 2.8, 2.4, 1.6, '#d58468');
    path(`M${hx - 7.4} ${hy - 1.5}Q${hx - 6.5} ${hy - 10.5} ${hx + 1} ${hy - 10}Q${hx + 9} ${hy - 9} ${hx + 8.4} ${hy + 2}Q${hx + 7} ${hy + 7} ${hx + 4} ${hy + 6}Q${hx + 4.5} ${hy - 2} ${hx + 1} ${hy - 5}Q${hx - 3} ${hy - 2.2} ${hx - 7.4} ${hy - 1.5}Z`, hair);
    path(`M${hx + 3} ${hy}Q${hx + 4.5} ${hy - 11.5} ${hx - 1.5} ${hy - 11}`, null, '#f0dfc0', 2.2); oval(hx + 3.2, hy + 1, 3.5, 4.5, '#f0dfc0'); oval(hx + 3.2, hy + 1, 1.8, 2.5, '#c9623c');
    const shut = t % 4.3 < .13; if (up) for (const x of [-5.6, -1.8]) box(hx + x, hy + (shut ? .6 : 0), 1.3, shut ? .7 : 1.7, INK); else for (const x of [-6, -2.4]) path(`M${hx + x} ${hy + 1.4}q1 .9 2 0`, null, INK, .8);
  });
  /* desk, papers, the busy hand */
  box(0, desk, w, h - desk, '#5e3d34'); box(0, desk, w, 1.2 * o.k, '#a06c48');
  at(o.girl, desk, gk, () => {
    path('M-20 1.5 -24 -14H-40L-36 1.5Z', '#6d6a7c'); path('M-21 1 -24.8 -13.4', null, '#cfe0ea', 1.4); // the lid of a laptop under the lamp
    path('M-27 3.5 -24 .4H-9L-10 3.5Z', '#f3e4c4'); const x = -15 + (up ? 0 : Math.sin(t * 7) * .8 + (t % 6) * .4), y = up ? 0 : Math.sin(t * 11) * .4;
    path(`M9 -11Q8 -1 ${x + 5} ${y - .5}`, null, '#356f50', 5); oval(x + 2.5, y - .6, 2.2, 1.9, '#dda27c'); path(`M${x} ${y + 1.2}L${x + 4} ${y - 6}`, null, '#e8b84e', 1);
    path(`M-10 -13Q-15 -4 -10 -.5`, null, '#3f7f5a', 4.5); oval(-9.5, -.6, 2.2, 1.8, '#dda27c');
  });
  /* the lamp hangs over the page */
  at(o.lamp, o.lampY, o.k, () => { path('M-14 40Q-20 8 -6 -3L0 1', null, '#3f2c34', 1.6); path('M-3 -3 4 -2 10 9 -8 9Z', o.shade); oval(1, 9, 9, 1.9, '#fff0c4'); });
  { const y = o.lampY + 9 * o.k, q = c.createLinearGradient(0, y, 0, desk); q.addColorStop(0, 'rgba(255,214,140,.34)'); q.addColorStop(1, 'rgba(255,190,110,.1)'); c.beginPath(); c.moveTo(o.lamp - 8 * o.k, y); c.lineTo(o.lamp + 10 * o.k, y); c.lineTo(o.lamp + 22 * o.k, desk + 3 * o.k); c.lineTo(o.lamp - 16 * o.k, desk + 3 * o.k); c.closePath(); c.fillStyle = q; c.fill(); }
  /* dusk in the corners */
  { const q = c.createRadialGradient(o.lamp + 6 * o.k, desk - 12 * o.k, 12 * o.k, o.lamp + 8 * o.k, desk - 12 * o.k, 58 * o.k); q.addColorStop(0, 'rgba(34,20,50,0)'); q.addColorStop(1, 'rgba(24,16,46,.82)'); c.fillStyle = q; c.fillRect(0, 0, w, h); }
  /* the cat on the sill, nearer to us than the desk: it breathes, and now and then the tip of the tail moves */
  at(o.cat, h, o.ck || o.k, () => { const [f, d] = o.fur, b = Math.sin(t * 1.1) * .5, tail = Math.max(0, Math.sin(t * .9)) * Math.max(0, Math.sin(t * .23)) * 4; path(`M-12 0Q-13 ${-9 - b} -2 ${-9.5 - b}Q9 ${-9 - b} 10 0Z`, f); oval(9, -5.2, 4.8, 4.2, f); path('M5.5 -7.5 6 -12 9 -9ZM9.5 -9 12.5 -11.5 13 -6.5Z', f); for (const x of [-6, -2, 2]) path(`M${x} ${-9 - b}q1.2 2 .5 4`, null, d, 1.1); path(`M-11 -1.2Q-3 0 1 -1.2T5 ${-2.2 - tail}`, null, d, 2.2); path('M6.5 -4.6q1 .8 2 0M10 -4.6q1 .8 2 0', null, INK, .6); });
};
/* The pane is painted on a small canvas of its own, some twelve times a second, and stamped: gradients and clips drawn straight on the big canvas in every frame make Firefox give up the graphics card for the whole scene.
   k: canvas points in a unit of the page, key: whatever else changes the picture, fn(c) paints in the page's units */
let own = null, seen = 0, was = '';
const pane = (g, x, y, w, h, k, t, key, fn) => {
  const cw = Math.max(1, Math.ceil(w * k)), ch = Math.max(1, Math.ceil(h * k)), now = [cw, ch, key].join();
  if (now !== was || Math.abs(t - seen) > .08) {
    own ||= document.createElement('canvas'); if (own.width !== cw || own.height !== ch) { own.width = cw; own.height = ch; }
    was = now; seen = t; const c = own.getContext('2d', { willReadFrequently: true }); c.setTransform(cw / w, 0, 0, ch / h, -x * cw / w, -y * ch / h); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.save(); fn(c); c.restore();
  }
  g.drawImage(own, x, y, w, h);
};
/* place({ at, covered, unit, leave }): called once by the scene; leave: what it does when somebody goes to the music */
window.LOFI = { room, pane, over: e => !!over(e), at: () => spot?.at(), place: o => { spot = o; } };
}
