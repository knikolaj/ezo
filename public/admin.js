// /admin: the courtyards of this server. The admin makes them and gives them a Keeper; what happens inside is up to the Keeper.
{
const $ = id => document.getElementById(id), { el, post, keeperLink } = EZO, key = () => $('key').value, day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
function yard(c) {
  const fresh = el('div'), ask = c.keeper ? `${c.keeper} loses the courtyard once the link is used. Make it?` : '', b = el('button', { type: 'button', textContent: 'New Keeper link' }); let sure = 0;
  b.onclick = async () => {
    if (ask && !sure) { sure = Date.now(); b.textContent = ask; setTimeout(() => { sure = 0; b.textContent = 'New Keeper link'; }, 5000); return; } if (ask && Date.now() - sure < 500) return;
    b.disabled = true; try { fresh.replaceChildren(keeperLink(await post('/api/admin', { key: key(), id: c.id }))); } catch (e) { fresh.replaceChildren(el('p', { textContent: e.message })); } finally { b.disabled = false; }
  };
  return el('section', { className: 'card' }, el('h2', { textContent: c.name }), el('p', { textContent: c.keeper ? 'Keeper: ' + c.keeper : 'No Keeper yet' }),
    el('p', { textContent: [many(c.residents, 'resident', 'residents'), c.now + ' here now', c.made && 'made ' + day(c.made)].filter(Boolean).join(' · ') }), ...(c.link ? [el('p', { textContent: 'An unused Keeper link works until ' + day(c.link) + '.' })] : []), b, fresh);
}
async function load() {
  const v = await post('/api/admin', { key: key() });
  $('yards').replaceChildren(...v.courtyards.map(yard), ...(v.stats ? [el('a', { href: '/stats', textContent: 'Visits' })] : [])); if (!v.courtyards.length) $('yards').prepend(el('p', { textContent: 'No courtyards yet.' }));
}
$('door').onsubmit = async e => { e.preventDefault(); $('no').textContent = ''; try { await load(); $('door').hidden = true; $('admin').hidden = false; } catch (x) { $('no').textContent = x.message; } };
addEventListener('ezo-made', () => load().catch(() => {}));
}
