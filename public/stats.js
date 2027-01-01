// Visits: the numbers of /api/stats as a page. One picture for each place: the hours of the chosen day, and a table of the last thirty days.
const $ = id => document.getElementById(id), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const people = n => n === 1 ? '1 person' : n + ' people', NONE = { friends: 0, guests: 0, hours: Array(24).fill(0) };
const dayName = (d, today) => d === today ? 'Today' : new Date(d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
function place(p, v) {
  const dates = Array.from({ length: 30 }, (_, i) => { const d = new Date(v.today + 'T12:00'); d.setDate(d.getDate() - i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  const of = d => v.days[d]?.[p.id] ?? NONE, all = d => of(d).friends + of(d).guests, first = dates.findLastIndex(d => v.days[d]?.[p.id]), shown = dates.slice(0, Math.max(1, first + 1));
  const facts = el('div', { className: 'facts' }), bars = el('div', { className: 'bars' }), say = el('p', { className: 'say' }), body = el('tbody');
  const fact = (n, s) => facts.append(el('div', {}, el('b', { textContent: n }), el('span', { textContent: s })));
  fact(p.now, 'here now'); fact(all(v.today), 'people today'); if (shown.length > 1) fact(all(shown[1]), 'yesterday');
  const pick = day => {
    const h = of(day).hours, top = Math.max(4, ...h), best = Math.max(...h), rest = `${dayName(day, v.today)}: ${people(all(day))}` + (best ? `, most of them at ${h.indexOf(best)}:00 (${best})` : ''); say.textContent = rest;
    bars.replaceChildren(...h.map((n, i) => { const bar = el('i'); bar.style.height = n / top * 100 + '%'; const d = el('div', { tabIndex: 0, ariaLabel: `${i}:00, ${people(n)}` }, bar); d.setAttribute('role', 'img'); d.onpointerenter = d.onfocus = () => { say.textContent = `${dayName(day, v.today)}, ${i}:00–${i + 1}:00: ${people(n)}`; }; d.onpointerleave = d.onblur = () => { say.textContent = rest; }; return d; }));
    for (const b of body.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.day === day);
  };
  for (const d of shown) { const b = el('button', { type: 'button', textContent: dayName(d, v.today), onclick: () => pick(d) }); b.dataset.day = d; body.append(el('tr', {}, el('td', {}, b), ...(p.open ? [all(d)] : [all(d), of(d).friends, of(d).guests]).map(n => el('td', { textContent: n })))); }
  const heads = p.open ? ['Day', 'People'] : ['Day', 'People', 'Residents', 'Guests'];
  const s = el('section', {}, el('h2', { textContent: p.open ? 'The open town, /demo' : p.name }), facts, bars, el('div', { className: 'hours' }, ...Array.from({ length: 24 }, (_, i) => el('span', { textContent: i % 3 ? '' : i }))), say, el('table', {}, el('caption', { textContent: 'Choose a day to see its hours' }), el('thead', {}, el('tr', {}, ...heads.map(h => el('th', { scope: 'col', textContent: h })))), body));
  pick(v.today); return s;
}
$('door').onsubmit = async e => {
  e.preventDefault(); $('err').textContent = '';
  const r = await fetch('/api/stats', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: $('key').value }) }).catch(() => null), v = await r?.json().catch(() => null);
  if (!r?.ok) { $('err').textContent = v?.error || 'No connection. Try again.'; return; }
  $('door').hidden = true; $('stats').hidden = false;
  $('stats').replaceChildren(...v.places.map(p => place(p, v)), el('p', { className: 'note', textContent: `An hour shows how many different people had the page open then; a day counts everybody once. The clock is ${v.zone}. No cookies: whoever changes the network or the browser counts again.` }));
};
