// Landing page: creates a room and moves to its invite link.
const $ = id => document.getElementById(id);
fetch('/api/config').then(r => r.json()).then(c => { $('keyrow').hidden = !c.hostKey; });
$('new').onsubmit = async e => {
  e.preventDefault(); $('err').textContent = '';
  const r = await fetch('/api/rooms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: $('name').value, key: $('key').value }) }).catch(() => null);
  const v = await r?.json().catch(() => null);
  if (r?.ok) location.href = '/t/' + v.token; else $('err').textContent = v?.error || 'No connection. Try again.';
};
