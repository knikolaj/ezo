// Creates a courtyard and shows its two links. Used by the landing page and by /admin.
{
const $ = id => document.getElementById(id), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const url = (v, more = '') => `${location.origin}/t/${v.token}${more}`;
function link(label, hint, value) {
  const box = el('input', { readOnly: true, value, onfocus: () => box.select() }), b = el('button', { type: 'button', textContent: 'Copy' });
  b.onclick = async () => { try { await navigator.clipboard.writeText(value); b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 2000); } catch { box.select(); } };
  return el('div', { className: 'link' }, el('label', {}, label, box), b, el('p', { textContent: hint }));
}
const keeperLink = v => link('Keeper link', 'For one person: whoever uses it first keeps the courtyard. Works once, for 7 days, and cannot be shown again.', url(v, '#keeper=' + v.keeper));
window.EZO = {
  post: async (path, data) => { const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).catch(() => null), v = await r?.json().catch(() => null); if (!r?.ok) throw new Error(v?.error || 'No connection. Try again.'); return v; },
  el, keeperLink,
  links: v => [el('h1', { textContent: v.name }), el('p', { textContent: 'The courtyard is ready.' }), el('a', { className: 'go main', href: url(v, '#keeper=' + v.keeper), textContent: 'Keep it myself' }), el('p', { textContent: 'Or make it for somebody else and send them the Keeper link.' }), keeperLink(v), link('Invite link', 'For everyone who should have a window there.', url(v))],
};
fetch('/api/config').then(r => r.json()).then(c => { if ($('keyrow')) $('keyrow').hidden = !c.adminKey; });
$('new').onsubmit = async e => {
  e.preventDefault(); $('err').textContent = ''; const go = e.submitter ?? $('new').querySelector('.main'); if (go.disabled) return; go.disabled = true;
  try { const v = await EZO.post('/api/rooms', { name: $('name').value, key: $('key').value }); $('made').replaceChildren(...EZO.links(v)); $('made').hidden = false; $('name').value = ''; if (!document.body.dataset.admin) $('new').hidden = true; else dispatchEvent(new Event('ezo-made')); }
  catch (x) { $('err').textContent = x.message; } finally { go.disabled = false; }
};
}
