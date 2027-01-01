// Invite page: connects the scene to the room and draws the few panels around it.
{
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let token = location.pathname.split('/').pop(), state = null, look = Math.floor(Math.random() * 15), wantSeat = null, first = true;
/* one-time secrets come after #, which never travels to the server with the address; older device links had theirs in the query */
const hash = new URLSearchParams(location.hash.slice(1)), code = hash.get('device') ?? new URLSearchParams(location.search).get('device'); let crown = hash.get('keeper');
const STATUS = { work: 'Working', tea: 'Tea break', away: 'Away', off: 'Offline' };

async function post(action, data = {}) {
  const r = await fetch(`/api/t/${token}/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(v.error || 'Something went wrong.'), { code: r.status });
  return v;
}
const act = (...a) => post(...a).catch(e => { say(e.message); throw e; });
const quiet = p => p.catch(() => {});

/* ---------- small message line ---------- */
const note = el('p', { id: 'note', hidden: true, role: 'status' }); let noteT;
const say = (s, stay) => { note.textContent = s; note.hidden = false; clearTimeout(noteT); if (stay !== true) noteT = setTimeout(() => { note.hidden = true; }, stay || 4000); };
async function copy(link, done) {
  try { await navigator.clipboard.writeText(link); say(done); }
  catch { linkBox.value = link; linkCard.hidden = false; linkBox.select(); }
}
const linkBox = el('input', { id: 'linkbox', readOnly: true });
const linkCard = el('section', { className: 'card hold', hidden: true }, el('label', {}, 'Copy this link', linkBox), el('button', { type: 'button', className: 'main', textContent: 'Done', onclick: () => { linkCard.hidden = true; } }));

/* ---------- joining: the free windows glow in the town, a click on one chooses it ---------- */
const jName = el('input', { id: 'jname', maxLength: 14, autocomplete: 'nickname', required: true, oninput: () => show() }), jTask = el('input', { id: 'jtask', maxLength: 30, autocomplete: 'off', oninput: () => show() });
const jPick = el('p', { id: 'jpick', role: 'status' }), jGo = el('button', { className: 'main' });
const jNamed = el('label', {}, 'Your name', jName), jDoing = el('label', {}, 'Working on (optional)', jTask), jForm = el('div', { className: 'fields' }, jNamed, jDoing, jGo);
/* the open town (/demo): nobody writes anything there, the name is lent and the task is chosen from the list of the server */
const tasks = (value, onchange) => { const s = el('select', { onchange }, el('option', { value: '', textContent: '…' }), ...state.demo.tasks.map(t => el('option', { value: t, textContent: t }))); s.value = value; return s; };
let jList = null, over = 0;
function openTown() {
  if (!jList) {
    jList = tasks('', () => show()); jTask.replaceWith(jList); jNamed.hidden = true; jName.required = false;
    $('jhint').textContent = `Everyone is welcome here. Take a window for ${state.demo.minutes} minutes; the town lends you a name. Some of the neighbours are made up.`;
    $('bar').prepend(el('a', { id: 'own', href: 'https://github.com/knikolaj/ezo#run-ezo', textContent: 'Make your own courtyard', title: 'Run Ezo yourself and invite your friends' }));
  }
  if (mineNow()) over = Date.now() + state.demo.left; else if (over) { if (Date.now() > over - 6000) say('Your time at this window is over. Take another one, or make a courtyard of your own.', 15000); over = 0; }
}
const join = el('form', { id: 'join', className: 'card hold', hidden: true },
  el('h1', { id: 'jtitle' }), el('p', { id: 'jhint', textContent: 'Your light goes on for everyone here while this page is open.' }), jPick, jForm,
  el('button', { type: 'button', textContent: 'Just look', onclick: () => { wantSeat = null; ask(false); } }));
let joining = false;
join.onsubmit = async e => { e.preventDefault(); if (joining) return; joining = true; try { await act('join', { name: jName.value, task: (jList ?? jTask).value, look, seat: wantSeat }); wantSeat = null; ask(false); connect(); } catch { /* shown in the message line */ } finally { joining = false; } };
const joinBtn = el('button', { type: 'button', textContent: 'Take a window', hidden: true, onclick: () => ask(true) });
// on a touch screen the keyboard would cover the windows, so there it waits for a tap
function ask(on) { if (!keep.hidden) on = false; join.hidden = !on; joinBtn.hidden = on || !!mineNow(); if (on && matchMedia('(any-pointer: fine)').matches) jName.focus(); show(); }
const mineNow = () => state?.members.find(m => m.id === state.me);
// what the town shows: the friends, and for somebody who is choosing also the free windows and their own figure in the chosen one
function show() {
  if (!state) return; const picking = !join.hidden && !mineNow(), list = [...state.members], full = list.length >= state.seats;
  if (wantSeat !== null && !joining && list.some(m => m.seat === wantSeat)) { wantSeat = null; if (picking) say('Somebody has just taken that window. Choose another one.'); }
  jForm.hidden = full;
  jPick.textContent = full ? 'All the windows are taken for now, but you are welcome to look around.' : wantSeat === null ? 'Click a glowing window to choose it, or we will find one for you.' : 'This window will be yours. Click another one to change.';
  jGo.textContent = wantSeat === null ? 'Take any window' : 'Take this window';
  if (picking && wantSeat !== null) list.push({ seat: wantSeat, name: jName.value.trim() || 'You', task: (jList ?? jTask).value.trim(), status: 'work', look });
  const scene = window.ROOM.scene; scene?.set(list); scene?.choose(picking, wantSeat);
}

/* ---------- the Keeper: a one-time link or an offer makes one, and a small card keeps the courtyard ---------- */
const keep = el('form', { id: 'keep', className: 'card hold', hidden: true }), yard = el('section', { id: 'yard', className: 'card hold', hidden: true }), iKeep = () => !!state?.me && state.keeper === state.me;
const DUTIES = 'The Keeper names the courtyard, replaces the invite link and can remove people.'; let asked = ''; const gone = id => { if (state.offerId === id) delete state.offer; }; // a newer offer may have come meanwhile
function crowning() {
  const offered = state.offer === 'me'; if (crown && iKeep()) { crown = null; say('You are already the Keeper here.'); }
  if (!crown && !offered) { if (!keep.hidden) { keep.hidden = true; if (!mineNow()) joinBtn.hidden = false; } return; }
  const why = [crown ?? state.offerId, state.name, state.me].join(); if (!keep.hidden && asked === why) return; asked = why; join.hidden = true; close(); yard.hidden = true;
  const from = state.members.find(m => m.id === state.keeper)?.name, name = el('input', { id: 'kname', maxLength: 14, autocomplete: 'nickname', required: true }), go = el('button', { className: 'main', textContent: 'Become the Keeper' }), viaLink = !!crown, offer = state.offerId;
  keep.replaceChildren(el('h1', { textContent: state.name }), el('p', { textContent: (viaLink ? 'You are asked to be the Keeper of this courtyard. ' : `${from ?? 'The Keeper'} asks you to be the Keeper from now on. `) + DUTIES }),
    ...(viaLink && !state.me ? [el('label', {}, 'Your name', name)] : []), go,
    el('button', { type: 'button', textContent: viaLink ? 'Not now' : 'No, thanks', onclick: async () => { if (viaLink) { crown = null; say('The link still works for whoever opens it next.'); } else { try { await act('answer', { yes: false, offer }); } catch (x) { if (x.code !== 410) return; } gone(offer); } crowning(); if (!mineNow()) ask(true); } }));
  keep.onsubmit = async e => {
    e.preventDefault(); if (go.disabled) return; go.disabled = true;
    try { if (viaLink) { await act('keep', { code: crown, name: name.value, look }); crown = null; } else await act('answer', { yes: true, offer }); keep.hidden = true; connect(); say('You are the Keeper now. The key in the bar opens your courtyard.', 8000); }
    catch (x) { go.disabled = false; if (x.code !== 410) return; if (viaLink) crown = null; else gone(offer); crowning(); if (!mineNow()) ask(true); } // it is over: nothing to press any more
  };
  keep.hidden = false; joinBtn.hidden = true;
}
const keyBtn = el('button', { type: 'button', id: 'keeper', className: 'icon', ariaLabel: 'Manage the courtyard', title: 'Manage the courtyard', hidden: true, onclick: () => { if (yard.hidden) { close(); manage(); } else yard.hidden = true; } });
let managed = '', role = ''; const sign = () => [state.name, state.offer, state.devices, !!mineNow()].join();
const alone = () => state.devices > 1 ? [sure('Sign out my other devices', 'Keep only this one?', async () => { await act('only'); say('Only this browser is signed in now.'); close(); })] : [];
function manage() {
  managed = sign();
  const n = el('input', { id: 'yname', maxLength: 30, value: state.name, autocomplete: 'off' }), to = state.offer && state.members.find(m => m.id === state.offer);
  n.onchange = () => quiet(act('rename', { name: n.value }).then(() => say('Renamed for everyone.'))); n.onkeydown = e => { if (e.key === 'Enter') n.blur(); };
  yard.replaceChildren(el('h2', { textContent: 'Your courtyard' }), el('label', {}, 'Name', n), el('button', { type: 'button', textContent: 'Copy invite link', onclick: () => copy(`${location.origin}/t/${token}`, 'Invite link copied.') }),
    sure('Replace invite link', 'Old link stops working. Replace?', async () => { moved(await act('renew')); say('New invite link is ready.'); }),
    ...(state.offer ? [el('p', { textContent: `Waiting for ${to?.name ?? 'a resident'} to become the Keeper. Until then it is you.` }), el('button', { type: 'button', textContent: 'Take the offer back', onclick: () => quiet(act('offer')) })] : [el('p', { textContent: 'To hand the courtyard over, or to remove somebody, click their window.' })]),
    ...(mineNow() ? [] : alone()), el('button', { type: 'button', textContent: 'Close', onclick: () => { yard.hidden = true; } }));
  yard.hidden = false;
}

/* ---------- in the bar: my status first, the town at the top of the atmosphere menu, sharing next to full screen ---------- */
const icon = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); for (const q of d) { const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', q); s.append(p); } return s; };
const up = icon(['m7 14 5-5 5 5']); up.setAttribute('class', 'up');
const dot = s => el('span', { className: 'dot ' + s });
const mine = el('button', { type: 'button', id: 'mystate', hidden: true, ariaExpanded: 'false' }), states = el('div', { id: 'states', className: 'panel hold', hidden: true });
mine.setAttribute('aria-controls', 'states'); states.dataset.pick = '';
for (const s of ['work', 'tea', 'away']) states.append(el('button', { type: 'button', id: 'my-' + s, onclick: () => quiet(act('me', { status: s })) }, dot(s), STATUS[s]));
const invite = el('button', { type: 'button', id: 'invite', className: 'icon', ariaLabel: 'Copy invite link', title: 'Copy invite link', hidden: true, onclick: () => copy(`${location.origin}/t/${token}`, 'Invite link copied.') }, icon(['M20.5 5.5a2.8 2.8 0 1 1-5.6 0 2.8 2.8 0 0 1 5.6 0', 'M9 12a2.8 2.8 0 1 1-5.6 0A2.8 2.8 0 0 1 9 12', 'M20.5 18.5a2.8 2.8 0 1 1-5.6 0 2.8 2.8 0 0 1 5.6 0', 'm8.7 10.7 6.5-3.8', 'm8.7 13.3 6.5 3.8']));
const place = el('select', { id: 'scene' }, ...SCENES().map(([v, t]) => el('option', { value: v, textContent: t })));
function SCENES() { return [['alpine', 'Alpine town'], ['tbilisi', 'Old Tbilisi'], ...(window.OPEN ? [] : [['castle', 'Winter castle']])]; }

/* ---------- a click on a window ---------- */
const card = el('section', { id: 'who', className: 'card hold', hidden: true });
const close = () => { card.hidden = true; };
let shown = null;
/* the focus timer of the person on the card: a blinking light and the time left, in the corner while it runs */
const clock = el('span', { className: 'num' }), lamp = el('p', { className: 'running', title: 'Focus timer' }, el('span', { className: 'light' }), clock); let ticking;
// work until the same moment as the friend on the card; from then on it is my own timer
const together = el('button', { type: 'button', className: 'main', textContent: 'Focus together', title: 'Your timer starts and ends together with this one', onclick: () => { const ms = (state?.members.find(m => m.id === shown)?.until ?? 0) - Date.now(); if (ms > 1000) window.joinTimer(ms); close(); } });
function tick() {
  clearTimeout(ticking); if (card.hidden) return; const ms = Math.max(0, (state?.members.find(m => m.id === shown)?.until ?? 0) - Date.now()), s = Math.ceil(ms / 1000);
  lamp.hidden = !ms; together.hidden = !ms || Math.abs(window.townTimer() - ms) < 3000; if (!ms) return;
  clock.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); ticking = setTimeout(tick, ms % 1000 + 15);
}
/* my own timer is told to the town when it starts, stops or is paused, and again after every new connection. A device without a timer says nothing: it may run on another one */
let told = 0;
function tell(again) {
  const me = mineNow(), ms = Math.round(window.townTimer()), end = ms && Date.now() + ms; if (!me || Math.abs(end - told) < 1500 && !again) return;
  if (!ms && (again || me.until < Date.now() + 1500)) { told = 0; return; }
  told = end; quiet(post('me', { focus: ms }));
}
addEventListener('town-timer', () => tell());
function click(i, x, y) {
  if (!state) return; const m = state.members.find(m => m.seat === i), me = state.members.find(m => m.id === state.me);
  if (!m && !me) { wantSeat = i; close(); ask(true); return; }
  shown = m?.id ?? null; card.replaceChildren(); const btn = (t, f, c = '') => el('button', { type: 'button', textContent: t, className: c, onclick: f });
  if (m && m === me) {
    const n = el('input', { id: 'mname', maxLength: 14, value: m.name }), t = el('input', { id: 'mtask', maxLength: 30, value: m.task });
    n.onchange = () => quiet(act('me', { name: n.value })); t.onchange = () => quiet(act('me', { task: t.value }));
    for (const f of [n, t]) f.onkeydown = e => { if (e.key === 'Enter') { f.blur(); close(); } };
    card.append(...(state.demo ? [el('h2', { textContent: m.name }), el('label', {}, 'Working on', tasks(m.task, e => quiet(act('me', { task: e.target.value }))))] : [el('label', {}, 'Name', n), el('label', {}, 'Working on', t)]),
      btn('Change look', () => { const cur = state.members.find(q => q.id === state.me); quiet(act('me', { look: (cur.look + 1) % window.ROOM.scene.looks })); }),
      ...(state.demo ? [] : [btn('Use on another device', async () => { try { const { device } = await act('device'); copy(`${location.origin}/t/${token}#device=${device}`, 'Personal link copied. It works once, for 10 minutes.'); } catch { /* shown */ } })]),
      ...alone(),
      sure('Give up my window', iKeep() ? 'Leave it? You stay the Keeper.' : 'Really leave?', async () => { await act('leave'); over = 0; close(); connect(); }));
    if (iKeep()) card.prepend(el('p', { className: 'role', textContent: 'Keeper' }));
  } else if (m) {
    card.append(el('h2', { textContent: m.name }), ...(state.keeper === m.id ? [el('p', { className: 'role', textContent: 'Keeper' })] : []), el('p', { textContent: STATUS[m.status] + (m.task && m.status !== 'off' ? ': ' + m.task : '') }), ...(me ? [together] : []));
    if (iKeep()) card.append(...(state.offer === m.id ? [el('p', { textContent: 'Asked to become the Keeper.' })] : [sure('Make Keeper', `Hand the courtyard to ${m.name}?`, async () => { await act('offer', { id: m.id }); say(`${m.name} will be asked. Until they agree, you stay the Keeper.`, 7000); close(); })]),
      sure('Remove from courtyard', `Remove ${m.name} and replace the link?`, async () => { moved(await act('remove', { id: m.id })); say('Removed. The old invite link no longer works.'); close(); }));
  } else {
    card.append(el('p', { textContent: 'This window is free.' }), btn('Move here', async () => { try { await act('me', { seat: i }); close(); } catch { /* shown */ } }, 'main'));
  }
  card.append(btn('Close', close)); if (m) card.append(lamp); card.hidden = false; tick();
  const w = card.offsetWidth, h = card.offsetHeight;
  // beside the window, so that the person in it stays in sight; on a narrow screen there is no room for that
  const [l, , r] = window.ROOM.scene?.where?.(i) ?? [x, y, x], gap = 26, left = r + gap + w <= innerWidth - 12 ? r + gap : l - gap - w >= 12 ? l - gap - w : x + 18;
  card.style.left = Math.max(12, Math.min(innerWidth - w - 12, left)) + 'px'; card.style.top = Math.max(12, Math.min(innerHeight - h - 12, y - 60)) + 'px';
}
// a button that asks once more before doing something hard to undo
function sure(label, ask, run) { const b = el('button', { type: 'button', textContent: label }); let armed = 0, busy = false; b.onclick = async () => { if (!armed) { armed = Date.now(); b.textContent = ask; setTimeout(() => { armed = 0; b.textContent = label; }, 4000); return; } if (Date.now() - armed < 500) return; /* a double click is one click */ if (busy) return; busy = true; try { await run(); } catch { /* shown */ } finally { busy = false; } }; return b; }

/* ---------- live state ---------- */
let es;
// the invite link was replaced: go on under the new one
function moved(v) { if (v.token === token) return; token = v.token; history.replaceState(null, '', '/t/' + token); connect(); }
function apply() {
  if (!state) return; const me = state.members.find(m => m.id === state.me);
  document.title = state.name; $('jtitle').textContent = state.name;
  mine.hidden = invite.hidden = !me; keyBtn.hidden = !iKeep(); keyBtn.classList.toggle('asked', !!state.offer && iKeep());
  if (!iKeep()) yard.hidden = true; else if (!yard.hidden && managed !== sign() && !yard.contains(document.activeElement?.closest('input'))) manage();
  if (role !== (role = state.me + ' ' + state.keeper)) close(); // the card shows what I may do
  if (me) { joinBtn.hidden = join.hidden = true; for (const s of ['work', 'tea', 'away']) $('my-' + s).setAttribute('aria-pressed', me.status === s); mine.replaceChildren(dot(me.status), STATUS[me.status], up); mine.ariaLabel = 'My status: ' + STATUS[me.status]; }
  if (shown && !state.members.some(m => m.id === shown)) { close(); shown = null; }
  if (state.token) moved(state);
  if (state.demo) openTown();
  tick(); if (greet && me) { greet = false; tell(true); }
  crowning();
  if (first) { first = false; if (!me) ask(true); }
  else if (!me && join.hidden && keep.hidden) joinBtn.hidden = false;
  show();
}
let fails = 0, again, greet = true;
function connect() {
  clearTimeout(again);
  greet = true; es?.close(); const my = es = new EventSource(`/api/t/${token}/events`);
  es.onmessage = e => { if (fails) note.hidden = true; fails = 0; state = JSON.parse(e.data); for (const m of state.members) m.until = m.focus ? Date.now() + m.focus : 0; apply(); };
  es.onopen = () => { if (my === es) greet = true; }; // also when the browser connects again by itself
  es.onerror = async () => {
    if (my !== es) return; const refused = es.readyState === EventSource.CLOSED; if (++fails < 2 && !refused) return; say('Connection lost. Reconnecting…', true);
    if (refused) { // the server refused, so the browser gave up: find out why
      const r = await fetch(location.pathname).catch(() => null); if (my !== es) return; // connected anew meanwhile
      if (r?.status === 404) location.reload(); else { clearTimeout(again); again = setTimeout(connect, 5000); }
    }
  };
}

window.ROOM = { click, scene: null };
let scene = document.body.dataset.town; // chosen in bar.js
if (!SCENES().some(s => s[0] === scene)) scene = 'alpine';
document.body.dataset.town = place.value = scene; place.onchange = () => { window.leaveTown(); try { localStorage.setItem('town-scene', place.value); } catch { /* private mode */ } location.reload(); };
$('bar').prepend(mine, states, joinBtn); keyBtn.append(icon(['M12 15.5a4.2 4.2 0 1 1-8.4 0 4.2 4.2 0 0 1 8.4 0', 'M10.9 12.5 19.5 4M16 7.5l2.8 2.8M13.6 9.9l2 2'])); $('full').before(invite, keyBtn); $('moods').prepend(el('label', { className: 'row' }, el('span', { textContent: 'Town' }), place)); document.body.append(join, keep, yard, card, linkCard, note);
addEventListener('keydown', e => { if (e.key === 'Escape') { close(); linkCard.hidden = yard.hidden = true; } });
$('cv').addEventListener('pointerdown', () => { close(); yard.hidden = true; });
// the server is away for some seconds while a new version starts: ask for the picture again before giving up
function paint(tries) {
  const s = el('script', { src: `/scenes/${scene}.js` });
  s.onload = () => { if (tries) note.hidden = true; apply(); };
  s.onerror = () => { s.remove(); if (tries >= 12) return say('This town could not be loaded. Reload the page to try again.', true); say('The town is waking up…', true); setTimeout(paint, 3000, tries + 1); };
  document.body.append(s);
}
paint(0);
(async () => {
  if (code || crown) history.replaceState(null, '', location.pathname);
  if (code) { try { await post('claim', { code }); say('This device now shows your window.'); } catch (e) { say(e.message); } }
  connect();
})();
}
