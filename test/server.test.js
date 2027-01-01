import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createTown, SEATS } from '../server.js';
import { createVisits } from '../visits.js';

async function up(t, opts = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'town-')), dataFile = path.join(dir, 'town.json');
  const town = createTown({ dataFile, graceMs: 60, ...opts });
  await new Promise(r => town.server.listen(0, '127.0.0.1', r));
  t.after(async () => { await town.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${town.server.address().port}`;
  const post = async (p, data = {}, cookie = '') => {
    const r = await fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(data) });
    return { ...await r.json(), http: r.status, set: r.headers.get('set-cookie'), cookie: r.headers.get('set-cookie')?.split(';')[0] };
  };
  return { town, base, post, dataFile };
}
// opens the event stream; next(ok) resolves with the first state that satisfies ok
async function listen(base, token, cookie = '') {
  const ac = new AbortController(), r = await fetch(`${base}/api/t/${token}/events`, { headers: { cookie }, signal: ac.signal });
  let buf = '', all = '', last = null; const waits = new Set();
  const ended = (async () => { try { for await (const d of r.body.pipeThrough(new TextDecoderStream())) { buf += d; all += d; let i; while ((i = buf.indexOf('\n\n')) >= 0) { const m = buf.slice(0, i).match(/^data: (.*)$/m); buf = buf.slice(i + 2); if (m) { last = JSON.parse(m[1]); for (const w of [...waits]) if (w.ok(last)) { waits.delete(w); w.go(last); } } } } } catch { /* closed */ } })();
  return { http: r.status, ended: () => Promise.race([ended, new Promise((_, no) => setTimeout(() => no(new Error('the stream stayed open')), 2000).unref())]), all: () => all, close: () => ac.abort(), next: (ok = () => true) => last && ok(last) ? Promise.resolve(last) : new Promise((go, no) => { const w = { ok, go }; waits.add(w); setTimeout(() => { waits.delete(w); no(new Error('no matching state, last: ' + JSON.stringify(last))); }, 2000).unref(); }) };
}
const by = (s, name) => s.members.find(m => m.name === name);

test('friends join by link and see each other live', async t => {
  const { base, post } = await up(t), { token, keeper: code } = await post('/api/rooms', { name: 'Us' });
  const a = await post(`/api/t/${token}/keep`, { code, name: 'Ann', seat: 3 }); assert.equal(a.http, 200); assert.match(a.set, /HttpOnly; SameSite=Lax/);
  const ea = await listen(base, token, a.cookie); let s = await ea.next(s => by(s, 'Ann').status === 'work'); assert.equal(s.keeper, s.me); assert.equal(by(s, 'Ann').seat, 3);
  const b = await post(`/api/t/${token}/join`, { name: 'Bob', seat: 3 }); s = await ea.next(s => by(s, 'Bob')); assert.notEqual(by(s, 'Bob').seat, 3); assert.equal(by(s, 'Bob').status, 'off');
  const eb = await listen(base, token, b.cookie); await ea.next(s => by(s, 'Bob').status === 'work');
  await post(`/api/t/${token}/me`, { status: 'tea', task: 'maps' }, b.cookie); s = await ea.next(s => by(s, 'Bob').status === 'tea'); assert.equal(by(s, 'Bob').task, 'maps');
  eb.close(); await ea.next(s => by(s, 'Bob').status === 'off'); ea.close();
});
test('café recordings are served as audio', async t => {
  const { base } = await up(t), r = await fetch(base + '/sounds/cup1.mp3'); assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'audio/mpeg'); assert.ok((await r.arrayBuffer()).byteLength > 10000);
  assert.equal((await fetch(base + '/sounds/none.mp3')).status, 404);
});
test('an invite link has a preview with a picture, and a strange Host never gets into the page', async t => {
  const { base, post } = await up(t, { trustProxy: true }), { token } = await post('/api/rooms');
  const get = (p, headers) => new Promise((ok, no) => http.get(base + p, { headers }, r => { let s = ''; r.on('data', d => s += d).on('end', () => ok({ s, r })); }).on('error', no));
  for (const p of ['/', '/t/' + token]) {
    const { s } = await get(p, { host: 'ezo.example', 'x-forwarded-proto': 'https' }); assert.match(s, /property="og:image" content="https:\/\/ezo\.example\/card\.jpg"/); assert.match(s, /property="og:title"/); assert.ok(!s.includes(token));
  }
  const { s } = await get('/', { host: 'x"><script>' }); assert.ok(!s.includes('x">')); assert.match(s, /content="\/card\.jpg"/);
  const { r } = await get('/card.jpg', {}); assert.equal(r.headers['content-type'], 'image/jpeg'); assert.ok(+r.headers['content-length'] < 300000); // WhatsApp skips heavy pictures
});
test('a part of a long recording can be asked for, and pictures of a town stay in the browser', async t => {
  const { base } = await up(t), u = base + '/radio/frost_waltz.mp3', whole = Buffer.from(await (await fetch(u)).arrayBuffer());
  const r = await fetch(u, { headers: { range: 'bytes=100-199' } }); assert.equal(r.status, 206); assert.equal(r.headers.get('content-range'), `bytes 100-199/${whole.length}`); assert.deepEqual(Buffer.from(await r.arrayBuffer()), whole.subarray(100, 200));
  const end = await fetch(u, { headers: { range: `bytes=${whole.length - 5}-` } }); assert.equal((await end.arrayBuffer()).byteLength, 5); assert.equal((await fetch(u, { headers: { range: `bytes=${whole.length}-` } })).status, 416);
  const p = await fetch(base + '/scenes/castle/moon.webp?v=1'); assert.equal(p.headers.get('content-type'), 'image/webp'); assert.match(p.headers.get('cache-control'), /max-age=2592000/);
});
test('a window left for long is free again, and its owner gets one on return', async t => {
  const { base, post, dataFile } = await up(t, { graceMs: 20, keepMs: 200 }), { token, keeper: code } = await post('/api/rooms'), a = await post(`/api/t/${token}/keep`, { code, name: 'Ann', seat: 2 }), b = await post(`/api/t/${token}/join`, { name: 'Bob', seat: 5 });
  const eb = await listen(base, token, b.cookie); let s = await eb.next(s => !by(s, 'Ann')); assert.equal(s.members.length, 1); assert.equal(by(s, 'Bob').seat, 5); // Bob is here and keeps his
  let ea = await listen(base, token, a.cookie); s = await ea.next(s => by(s, 'Ann')); assert.equal(by(s, 'Ann').seat, 2); assert.equal(s.keeper, s.me); assert.equal(s.token, token); await eb.next(s => by(s, 'Ann')?.status === 'work'); ea.close();
  await eb.next(s => !by(s, 'Ann')); const c = await post(`/api/t/${token}/join`, { name: 'Cat', seat: 2 }), ec = await listen(base, token, c.cookie); await eb.next(s => by(s, 'Cat')?.seat === 2);
  const es = [ec]; for (let i = 0; i < SEATS - 3; i++) { const p = await post(`/api/t/${token}/join`, { name: 'P' + i }); assert.equal(p.http, 200); es.push(await listen(base, token, p.cookie)); }
  ea = await listen(base, token, a.cookie); s = await ea.next(s => by(s, 'Ann')); assert.notEqual(by(s, 'Ann').seat, 2); await eb.next(s => by(s, 'Ann')); ea.close(); await eb.next(s => !by(s, 'Ann'));
  const last = await post(`/api/t/${token}/join`, { name: 'Last' }), el = await listen(base, token, last.cookie); await eb.next(s => by(s, 'Last')); // now it is full
  ea = await listen(base, token, a.cookie); s = await ea.next(); assert.ok(!by(s, 'Ann')); assert.equal(s.keeper, s.me); assert.equal(s.token, token); /* no window left, and still the Keeper */ assert.equal((await post(`/api/t/${token}/join`, { name: 'Ann' }, a.cookie)).http, 409);
  await post(`/api/t/${token}/leave`, {}, last.cookie); await ea.next(s => !by(s, 'Last')); const j = await post(`/api/t/${token}/join`, { name: 'Anna' }, a.cookie); assert.equal(j.http, 200); assert.equal(j.set, null);
  ea.close(); ea = await listen(base, token, a.cookie); s = await ea.next(s => by(s, 'Anna')); assert.equal(s.keeper, s.me); assert.equal(JSON.parse(fs.readFileSync(dataFile, 'utf8')).rooms[0].members.filter(m => m.name.startsWith('Ann')).length, 1);
  for (const e of [ea, eb, el, ...es]) e.close();
});
test('a restart does not start the count of an empty window anew', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'town-')), dataFile = path.join(dir, 'town.json'), start = async keepMs => { const town = createTown({ dataFile, graceMs: 20, keepMs }); await new Promise(r => town.server.listen(0, '127.0.0.1', r)); return { town, base: `http://127.0.0.1:${town.server.address().port}` }; };
  const file = () => JSON.parse(fs.readFileSync(dataFile, 'utf8')).rooms[0].members, until = async ok => { for (let i = 0; i < 100; i++) { if (ok()) return; await new Promise(r => setTimeout(r, 20)); } assert.fail('nothing happened'); };
  const send = async (base, p, data, cookie = '') => { const r = await fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(data) }); return { ...await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0] }; };
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  let { town, base } = await start(400); const { token } = await send(base, '/api/rooms', {}), a = await send(base, `/api/t/${token}/join`, { name: 'Ann' }), b = await send(base, `/api/t/${token}/join`, { name: 'Bob' });
  const eb = await listen(base, token, b.cookie); await until(() => file()[0].left); assert.equal(file()[1].left, undefined); eb.close(); await town.stop();
  const was = file()[0].left; ({ town, base } = await start(3600000)); await new Promise(r => setTimeout(r, 100)); assert.equal(file()[0].left, was); // the same moment as before the restart
  const ea = await listen(base, token, a.cookie); await ea.next(); assert.equal(file()[0].left, undefined); ea.close(); await town.stop(); // back: the mark is gone at once
  const old = JSON.parse(fs.readFileSync(dataFile, 'utf8')); old.rooms[0].members[0].left = Date.now() - 5000; fs.writeFileSync(dataFile, JSON.stringify(old));
  ({ town, base } = await start(1000)); await until(() => file()[0].seat === null); assert.notEqual(file()[1].seat, null); await town.stop();
});
test('scripts travel compressed when the browser can read that', async t => {
  const { base } = await up(t), a = await fetch(base + '/net.js'), b = await fetch(base + '/net.js', { headers: { 'accept-encoding': 'identity' } });
  assert.equal(a.headers.get('content-encoding'), 'gzip'); assert.equal(b.headers.get('content-encoding'), null); assert.equal(await a.text(), await b.text());
});
test('a quick reload does not switch the light off', async t => {
  const { base, post } = await up(t, { graceMs: 400 }), { token } = await post('/api/rooms'), a = await post(`/api/t/${token}/join`, { name: 'Ann' }), b = await post(`/api/t/${token}/join`, { name: 'Bob' });
  const ea = await listen(base, token, a.cookie), seen = []; let eb = await listen(base, token, b.cookie); await ea.next(s => by(s, 'Bob').status === 'work');
  ea.next(s => { seen.push(by(s, 'Bob').status); return false; }).catch(() => {}); eb.close(); await new Promise(r => setTimeout(r, 100)); eb = await listen(base, token, b.cookie); await new Promise(r => setTimeout(r, 600));
  assert.ok(!seen.includes('off')); ea.close(); eb.close();
});
test('strangers cannot change anything, visitors only look', async t => {
  const { base, post } = await up(t), { token, keeper: code } = await post('/api/rooms'), a = await post(`/api/t/${token}/keep`, { code, name: 'Ann' }), b = await post(`/api/t/${token}/join`, { name: 'Bob' });
  assert.equal((await post(`/api/t/${token}/me`, { status: 'tea' })).http, 401); assert.equal((await post('/api/t/AAAAAAAAAAAAAAAAAAAA/join', { name: 'X' })).http, 404);
  const v = await listen(base, token), s = await v.next(); assert.equal(s.me, null); assert.equal(s.token, undefined); assert.ok(!JSON.stringify(s).includes('keys')); v.close();
  assert.equal((await post(`/api/t/${token}/remove`, { id: by(s, 'Ann').id }, b.cookie)).http, 403); assert.equal((await post(`/api/t/${token}/remove`, { id: by(s, 'Bob').id }, a.cookie)).http, 200);
  assert.equal((await post(`/api/t/${token}/me`, { status: 'tea' }, b.cookie)).http, 404); assert.equal((await post(`/api/t/${token}/constructor`, {}, a.cookie)).http, 404);
});
test('replacing the link cuts off strangers but not members', async t => {
  const { base, post } = await up(t), { token, keeper: code } = await post('/api/rooms'), a = await post(`/api/t/${token}/keep`, { code, name: 'Ann' });
  const e = await listen(base, token, a.cookie); await e.next(); await post(`/api/t/${token}/renew`, {}, a.cookie); const s = await e.next(s => s.token !== token);
  assert.equal((await post(`/api/t/${token}/join`, { name: 'X' })).http, 404); assert.equal((await fetch(`${base}/t/${token}`)).status, 404);
  assert.equal((await fetch(`${base}/t/${token}`, { headers: { cookie: a.cookie } })).status, 200); assert.equal((await post(`/api/t/${s.token}/join`, { name: 'Bob' })).http, 200); e.close();
});
test('second device: the code works once', async t => {
  const { post } = await up(t), { token } = await post('/api/rooms'), a = await post(`/api/t/${token}/join`, { name: 'Ann' });
  const { device } = await post(`/api/t/${token}/device`, {}, a.cookie), c = await post(`/api/t/${token}/claim`, { code: device });
  assert.equal(c.http, 200); assert.notEqual(c.cookie, a.cookie); assert.equal((await post(`/api/t/${token}/me`, { task: 'x' }, c.cookie)).http, 200); assert.equal((await post(`/api/t/${token}/claim`, { code: device })).http, 410);
});
test('all windows taken, clean input, admin key', async t => {
  const { post, base } = await up(t, { adminKey: 'k1' }); assert.equal((await post('/api/rooms', { key: 'no' })).http, 403);
  const { token } = await post('/api/rooms', { key: 'k1' }); assert.equal((await post(`/api/t/${token}/join`, { name: ' \u0000 ' })).http, 400);
  for (let i = 0; i < SEATS; i++) assert.equal((await post(`/api/t/${token}/join`, { name: 'P' + i + 'x'.repeat(50) })).http, 200);
  assert.equal((await post(`/api/t/${token}/join`, { name: 'Late' })).http, 409); const e = await listen(base, token), s = await e.next(); assert.equal(new Set(s.members.map(m => m.seat)).size, SEATS); assert.ok(s.members.every(m => m.name.length <= 14)); e.close();
  assert.equal((await fetch(base + '/api/rooms', { method: 'POST', body: '{}' })).status, 415); assert.equal((await fetch(base + '/..%2fserver.js')).status, 404); assert.equal((await fetch(base + '/%2e%2e/server.js')).status, 404);
});
test('the room survives a restart', async t => {
  const one = await up(t), { token } = await one.post('/api/rooms'), a = await one.post(`/api/t/${token}/join`, { name: 'Ann' }); await one.town.stop();
  const two = createTown({ dataFile: one.dataFile }); await new Promise(r => two.server.listen(0, '127.0.0.1', r)); t.after(() => two.stop());
  const e = await listen(`http://127.0.0.1:${two.server.address().port}`, token, a.cookie), s = await e.next(s => by(s, 'Ann').status === 'work'); assert.ok(s.me); e.close();
  assert.ok(!fs.readFileSync(one.dataFile, 'utf8').includes(a.cookie.split('=')[1]));
});
test('removing a friend closes the old link at once', async t => {
  const { base, post } = await up(t), { token, keeper: code } = await post('/api/rooms'), a = await post(`/api/t/${token}/keep`, { code, name: 'Ann' }), b = await post(`/api/t/${token}/join`, { name: 'Bob' });
  const ea = await listen(base, token, a.cookie), eb = await listen(base, token, b.cookie); const s = await ea.next(s => by(s, 'Bob').status === 'work');
  const gone = await post(`/api/t/${token}/remove`, { id: by(s, 'Bob').id }, a.cookie); assert.equal(gone.http, 200);
  const n = await ea.next(s => !by(s, 'Bob')); assert.notEqual(n.token, token); assert.equal(gone.token, n.token);
  for (let i = 0; i < 40; i++) assert.equal((await fetch(`${base}/t/${token}`)).status, 404); await eb.ended(); assert.ok(!eb.all().includes(n.token));
  assert.equal((await post(`/api/t/${token}/join`, { name: 'Bob' }, b.cookie)).http, 404); assert.equal((await post(`/api/t/${n.token}/join`, { name: 'Cat' })).http, 200); ea.close();
});
test('a device link never replaces another person\'s window', async t => {
  const { post } = await up(t), { token } = await post('/api/rooms'), a = await post(`/api/t/${token}/join`, { name: 'Ann' }), b = await post(`/api/t/${token}/join`, { name: 'Bob' });
  const { device } = await post(`/api/t/${token}/device`, {}, b.cookie), c = await post(`/api/t/${token}/claim`, { code: device }, a.cookie); assert.equal(c.http, 409); assert.equal(c.set, null);
  assert.equal((await post(`/api/t/${token}/claim`, { code: device })).http, 200); // the code was not used up
});
test('a forgotten device is cut off', async t => {
  const { base, post } = await up(t), { token } = await post('/api/rooms'), a = await post(`/api/t/${token}/join`, { name: 'Ann' }), e = await listen(base, token, a.cookie); await e.next();
  for (let i = 0, cookie = a.cookie; i < 6; i++) { const { device } = await post(`/api/t/${token}/device`, {}, cookie); cookie = (await post(`/api/t/${token}/claim`, { code: device })).cookie; }
  await e.ended(); assert.equal((await post(`/api/t/${token}/me`, { task: 'x' }, a.cookie)).http, 401);
});
test('visitors cannot take the places of members', async t => {
  const { base, post } = await up(t), { token } = await post('/api/rooms'), a = await post(`/api/t/${token}/join`, { name: 'Ann' }), v = [];
  for (let i = 0; i < 31; i++) v.push(await listen(base, token)); assert.equal(v[29].http, 200); assert.equal(v[30].http, 429);
  const e = await listen(base, token, a.cookie); assert.equal(e.http, 200); for (const x of [...v, e]) x.close();
});
test('a bad change leaves everything as it was, a long one is refused politely', async t => {
  const { base, post } = await up(t), { token } = await post('/api/rooms'), a = await post(`/api/t/${token}/join`, { name: 'Ann' });
  assert.equal((await post(`/api/t/${token}/me`, { name: 'Mia', status: 'nonsense' }, a.cookie)).http, 400); const e = await listen(base, token, a.cookie); assert.ok(by(await e.next(), 'Ann')); e.close();
  assert.equal((await post(`/api/t/${token}/me`, { task: 'ж'.repeat(3000) }, a.cookie)).http, 413);
});
test('an answer means the change is on disk; a full disk is reported', async t => {
  const { post, dataFile } = await up(t), { token } = await post('/api/rooms'), a = await post(`/api/t/${token}/join`, { name: 'Ann' });
  await post(`/api/t/${token}/me`, { task: 'maps' }, a.cookie); assert.equal(JSON.parse(fs.readFileSync(dataFile, 'utf8')).rooms[0].members[0].task, 'maps');
  fs.mkdirSync(dataFile + '.tmp'); t.mock.method(console, 'error', () => {}); assert.equal((await post(`/api/t/${token}/me`, { task: 'x' }, a.cookie)).http, 503);
  const failed = await post(`/api/t/${token}/join`, { name: 'Bob' }); assert.equal(failed.http, 503); assert.equal(failed.set, null); assert.equal((await post('/api/rooms')).http, 503);
  fs.rmdirSync(dataFile + '.tmp'); assert.equal((await post(`/api/t/${token}/me`, { look: 2 }, a.cookie)).http, 200);
  const all = JSON.parse(fs.readFileSync(dataFile, 'utf8')).rooms; assert.equal(all.length, 1); assert.deepEqual(all[0].members.map(m => [m.name, m.task]), [['Ann', 'maps']]);
});
test('without an admin key a public server creates no courtyards', async t => { const { post } = await up(t, { closed: true }); assert.equal((await post('/api/rooms')).http, 403); });
test('giving up a window closes its pages, not the door for others', async t => {
  const { base, post } = await up(t), { token } = await post('/api/rooms'), a = await post(`/api/t/${token}/join`, { name: 'Ann' }), e = await listen(base, token, a.cookie); await e.next();
  assert.equal((await post(`/api/t/${token}/leave`, {}, a.cookie)).http, 200); await e.ended(); const v = await listen(base, token); assert.equal((await v.next()).members.length, 0); v.close();
});
test('friends see how much is left of a focus timer', async t => {
  const { base, post, dataFile } = await up(t), { token } = await post('/api/rooms'), a = await post(`/api/t/${token}/join`, { name: 'Ann' }), b = await post(`/api/t/${token}/join`, { name: 'Bob' });
  const ea = await listen(base, token, a.cookie), eb = await listen(base, token, b.cookie); assert.equal(by(await eb.next(s => by(s, 'Ann').status === 'work'), 'Ann').focus, 0);
  assert.equal((await post(`/api/t/${token}/me`, { focus: 1500000 }, a.cookie)).http, 200); let s = await eb.next(s => by(s, 'Ann').focus); assert.ok(by(s, 'Ann').focus > 1490000 && by(s, 'Ann').focus <= 1500000); assert.equal(by(s, 'Bob').focus, 0);
  assert.ok(!fs.readFileSync(dataFile, 'utf8').includes('focus')); // only in memory
  for (const focus of [-1, 1e12, 'x', null]) assert.equal((await post(`/api/t/${token}/me`, { focus }, a.cookie)).http, 400);
  await post(`/api/t/${token}/me`, { focus: 0 }, a.cookie); await eb.next(s => !by(s, 'Ann').focus);
  await post(`/api/t/${token}/me`, { focus: 60000 }, a.cookie); await eb.next(s => by(s, 'Ann').focus); ea.close(); s = await eb.next(s => by(s, 'Ann').status === 'off'); assert.equal(by(s, 'Ann').focus, 0); eb.close();
});
test('the open town lends windows for a while and lets nobody write', async t => {
  const { base, post, dataFile } = await up(t, { demo: true, demoMs: 1200 }), T = '/api/t/open-house', r = await fetch(base + '/demo?town=castle', { redirect: 'manual' });
  assert.equal(r.status, 302); assert.equal(r.headers.get('location'), '/t/open-house?town=castle'); assert.equal((await fetch(base + '/t/open-house')).status, 200);
  const v = await listen(base, 'open-house'); let s = await v.next(); assert.equal(s.members.length, 5); assert.ok(s.demo.tasks.length); const made = s.members[0].seat;
  const a = await post(T + '/join', { name: 'Rude', task: 'rude words', seat: made }), ea = await listen(base, 'open-house', a.cookie); s = await ea.next(s => s.me);
  const me = () => s.members.find(m => m.id === s.me); assert.notEqual(me().name, 'Rude'); assert.ok(me().name); assert.equal(me().task, ''); assert.notEqual(me().seat, made); assert.equal(s.keeper, null); assert.ok(s.demo.left > 0 && s.demo.left <= 1200);
  await post(T + '/me', { name: 'Rude', task: s.demo.tasks[1], status: 'tea' }, a.cookie); s = await ea.next(s => s.members.find(m => m.id === s.me)?.status === 'tea'); assert.notEqual(me().name, 'Rude'); assert.equal(me().task, s.demo.tasks[1]);
  await post(T + '/me', { task: 'rude words' }, a.cookie); assert.equal((await post(T + '/renew', {}, a.cookie)).http, 403); assert.equal((await post(T + '/remove', { id: 'n0' }, a.cookie)).http, 403);
  await ea.ended(); s = await v.next(s => s.members.length === 5); assert.equal((await post(T + '/me', { status: 'work' }, a.cookie)).http, 401); assert.ok(!fs.existsSync(dataFile)); v.close();
});
test('one address cannot take the whole open town, and without DEMO there is none', async t => {
  const { post } = await up(t, { demo: true }), got = []; for (let i = 0; i < 8; i++) got.push((await post('/api/t/open-house/join')).http); assert.deepEqual(got, [200, 200, 200, 200, 200, 200, 429, 429]);
  const plain = await up(t); assert.equal((await fetch(plain.base + '/demo')).status, 404); assert.equal((await fetch(plain.base + '/t/open-house')).status, 404);
});
test('no page asks another host for anything, letters come from here', async t => {
  const { base, post } = await up(t), { token } = await post('/api/rooms');
  for (const p of ['/', '/t/' + token, '/t/aaaaaaaaaaaa']) { const r = await fetch(base + p), s = await r.text(); assert.ok(!/<(?:link|script|img|iframe)[^>]*(?:src|href)="(?:https?:)?\/\//.test(s), p); assert.ok(!/https?:/.test(r.headers.get('content-security-policy'))); }
  const css = await (await fetch(base + '/fonts/fonts.css')).text(), files = [...css.matchAll(/url\((.*?)\)/g)].map(m => m[1]); assert.ok(files.length > 5);
  for (const f of files) { const r = await fetch(base + '/fonts/' + f); assert.equal(r.headers.get('content-type'), 'font/woff2'); assert.match(r.headers.get('cache-control'), /2592000/); assert.equal(Buffer.from(await r.arrayBuffer()).subarray(0, 4).toString(), 'wOF2'); }
});
test('visits are counted by the day and the hour, once for each person, and only the admin sees them', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'visits-')), file = path.join(dir, 'visits.json'); t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  let now = new Date(2027, 0, 1, 14, 5); const v = createVisits(file, () => now);
  v.mark('a', '1.1.1.1 fox', null); v.mark('a', '1.1.1.1 fox', null); v.mark('a', '2.2.2.2 fox', null); now = new Date(2027, 0, 1, 15, 0); v.mark('a', '2.2.2.2 fox', null);
  let d = v.days()['2027-01-01'].a; assert.deepEqual([d.friends, d.guests, d.hours[14], d.hours[15]], [0, 2, 2, 1]);
  v.mark('a', '2.2.2.2 fox', 'bob'); d = v.days()['2027-01-01'].a; assert.deepEqual([d.friends, d.guests, d.hours[14], d.hours[15]], [1, 1, 2, 1]); // the guest took a window
  v.save(); assert.ok(!/1\.1\.1\.1|fox|bob/.test(fs.readFileSync(file, 'utf8')));
  const again = createVisits(file, () => now); again.mark('a', '1.1.1.1 fox', null); assert.equal(again.days()['2027-01-01'].a.guests, 1); // a restart does not count anybody twice
  const { salt } = JSON.parse(fs.readFileSync(file, 'utf8')).today; now = new Date(2027, 0, 2, 0, 1); again.save(); const s = JSON.parse(fs.readFileSync(file, 'utf8')); assert.notEqual(s.today.salt, salt); assert.deepEqual(s.today.places, {}); assert.equal(s.days['2027-01-01'].a.friends, 1);
  const { base, post } = await up(t, { demo: true, stats: true, adminKey: 'k' }), { token } = await post('/api/rooms', { key: 'k', name: 'Us' }), e1 = await listen(base, token), e2 = await listen(base, 'open-house'); await e1.next(); await e2.next();
  assert.equal((await post('/api/stats', { key: 'x' })).http, 403); const r = await post('/api/stats', { key: 'k' }); assert.equal(r.places.length, 2); for (const p of r.places) { assert.equal(p.now, 1); assert.equal(r.days[r.today][p.id].guests, 1); }
  assert.equal((await fetch(base + '/stats')).status, 200); e1.close(); e2.close();
  const off = await up(t); assert.equal((await fetch(off.base + '/stats')).status, 404); assert.equal((await off.post('/api/stats')).http, 404); assert.ok(!fs.existsSync(path.join(path.dirname(off.dataFile), 'visits.json')));
});
test('a Keeper link works once, and only when somebody accepts', async t => {
  const { base, post, dataFile } = await up(t), { token, keeper: code } = await post('/api/rooms'), T = `/api/t/${token}`, b = await post(T + '/join', { name: 'Bob' }), eb = await listen(base, token, b.cookie);
  let s = await eb.next(s => s.me); assert.equal(s.keeper, null); assert.equal((await post(T + '/renew', {}, b.cookie)).http, 403); // the first to come is a resident like all others
  assert.equal((await fetch(`${base}/t/${token}`)).status, 200); assert.ok(!fs.readFileSync(dataFile, 'utf8').includes(code));
  assert.equal((await post(T + '/keep', { code: 'wrong', name: 'X' })).http, 410); assert.equal((await post(T + '/keep', { code })).http, 400); // no name: the link is not used up
  const a = await post(T + '/keep', { code, name: 'Ann' }); assert.equal(a.http, 200); assert.ok(a.cookie); s = await eb.next(s => s.keeper); assert.equal(s.keeper, by(s, 'Ann').id);
  assert.equal((await post(T + '/keep', { code, name: 'Eve' })).http, 410); assert.equal((await post(T + '/keep', { code }, b.cookie)).http, 410);
  const g = await listen(base, token); s = await g.next(); assert.ok(!('keeper' in s)); g.close(); eb.close(); // guests are not told
});
test('the courtyard is handed over only with a yes', async t => {
  const { base, post } = await up(t), { token, keeper: code } = await post('/api/rooms'), T = `/api/t/${token}`, a = await post(T + '/keep', { code, name: 'Ann' }), b = await post(T + '/join', { name: 'Bob' }), c = await post(T + '/join', { name: 'Cat' });
  const ea = await listen(base, token, a.cookie), eb = await listen(base, token, b.cookie), ec = await listen(base, token, c.cookie), id = by(await ea.next(s => by(s, 'Cat')), 'Bob').id;
  assert.equal((await post(T + '/offer', { id }, c.cookie)).http, 403); assert.equal((await post(T + '/offer', { id: 'nobody' }, a.cookie)).http, 400);
  await post(T + '/offer', { id }, a.cookie); assert.equal((await ea.next(s => s.offer)).offer, id); const first = (await eb.next(s => s.offer)).offerId, next = async () => (await eb.next(s => s.offerId && s.offerId !== first)).offerId; assert.ok(!('offerId' in await ea.next())); assert.equal((await ec.next()).offer, undefined);
  assert.equal((await post(T + '/rename', { name: 'Mine' }, b.cookie)).http, 403); assert.equal((await post(T + '/answer', { yes: true }, c.cookie)).http, 410);
  await post(T + '/offer', {}, a.cookie); assert.equal((await post(T + '/answer', { yes: true, offer: first }, b.cookie)).http, 410); // taken back
  await post(T + '/offer', { id }, a.cookie); assert.equal((await post(T + '/answer', { yes: true, offer: first }, b.cookie)).http, 410); await post(T + '/answer', { yes: false, offer: await next() }, b.cookie); // a late yes is to the old offer only
  await eb.next(s => !s.offer); assert.equal((await post(T + '/rename', { name: 'Ours' }, a.cookie)).http, 200); assert.equal((await ec.next(s => s.name === 'Ours')).offer, undefined);
  await post(T + '/offer', { id }, a.cookie); assert.equal((await post(T + '/answer', { yes: true, offer: await next() }, b.cookie)).http, 200); assert.equal((await ec.next(s => s.keeper === id)).keeper, id);
  assert.equal((await post(T + '/renew', {}, a.cookie)).http, 403); assert.equal((await post(T + '/me', { task: 'free' }, a.cookie)).http, 200); for (const e of [ea, eb, ec]) e.close();
});
test('the Keeper gives up a window and keeps the courtyard', async t => {
  const { base, post } = await up(t), { token, keeper: code } = await post('/api/rooms'), T = `/api/t/${token}`, a = await post(T + '/keep', { code, name: 'Ann' }); assert.equal((await post(T + '/leave', {}, a.cookie)).set, null);
  let e = await listen(base, token, a.cookie), s = await e.next(); assert.equal(s.members.length, 0); assert.equal(s.keeper, s.me); assert.equal((await post(T + '/rename', { name: 'Still mine' }, a.cookie)).http, 200); // given up on purpose: no window by itself
  assert.equal((await post(T + '/join', { name: 'Ann' }, a.cookie)).http, 200); await e.next(s => by(s, 'Ann')); e.close();
  const two = await post('/api/rooms'); for (let i = 0; i < SEATS; i++) await post(`/api/t/${two.token}/join`, { name: 'P' + i }); // a full courtyard gets a Keeper too
  const k = await post(`/api/t/${two.token}/keep`, { code: two.keeper, name: 'Kim' }); assert.equal(k.http, 200); e = await listen(base, two.token, k.cookie); s = await e.next(); assert.equal(s.keeper, s.me); assert.equal(s.members.length, SEATS); assert.equal((await post(`/api/t/${two.token}/remove`, { id: by(s, 'P0').id }, k.cookie)).http, 200); e.close();
});
test('the admin sees the courtyards and can give one a new Keeper', async t => {
  const { post, base } = await up(t, { adminKey: 'k' }), made = await post('/api/rooms', { key: 'k', name: 'Us' }), T = `/api/t/${made.token}`, a = await post(T + '/keep', { code: made.keeper, name: 'Ann' });
  assert.equal((await fetch(base + '/admin')).status, 200); assert.equal((await post('/api/admin', { key: 'x' })).http, 403); const [c] = (await post('/api/admin', { key: 'k' })).courtyards; assert.deepEqual([c.name, c.keeper, c.residents, c.link], ['Us', 'Ann', 1, null]); assert.ok(!JSON.stringify(c).includes(made.token));
  await post('/api/admin', { key: 'k', id: c.id }); const { token: now } = await post(T + '/renew', {}, a.cookie); assert.equal((await post('/api/admin', { key: 'k' })).courtyards[0].link, null); assert.notEqual(now, made.token); // the address of that link is gone
  const N = `/api/t/${now}`, one = await post('/api/admin', { key: 'k', id: c.id }), two = await post('/api/admin', { key: 'k', id: c.id }); assert.equal((await post(T + '/rename', { name: 'We' }, a.cookie)).http, 200); // Ann keeps it until the link is used
  assert.equal((await post(N + '/keep', { code: one.keeper, name: 'Bob' })).http, 410); assert.equal((await post(N + '/keep', { code: two.keeper, name: 'Bob' })).http, 200); assert.equal((await post(T + '/rename', { name: 'Us' }, a.cookie)).http, 403);
});
test('only this browser stays signed in', async t => {
  const { base, post } = await up(t), { token } = await post('/api/rooms'), T = `/api/t/${token}`, a = await post(T + '/join', { name: 'Ann' }), { device } = await post(T + '/device', {}, a.cookie), c = await post(T + '/claim', { code: device }), left = await post(T + '/device', {}, a.cookie);
  const e = await listen(base, token, c.cookie); assert.equal((await e.next()).devices, 2); assert.equal((await post(T + '/only', {}, a.cookie)).http, 200); await e.ended();
  assert.equal((await post(T + '/me', { task: 'x' }, c.cookie)).http, 401); assert.equal((await post(T + '/me', { task: 'x' }, a.cookie)).http, 200); assert.equal((await post(T + '/claim', { code: left.device })).http, 410);
});
test('a file of the version before keeps its host as the Keeper, and links run out', async t => {
  const one = await up(t), { token, keeper: code } = await one.post('/api/rooms'), T = `/api/t/${token}`, a = await one.post(T + '/keep', { code, name: 'Ann' }); const late = await one.post('/api/rooms'); await one.town.stop();
  const old = JSON.parse(fs.readFileSync(one.dataFile, 'utf8')); for (const k of ['bid', 'offer', 'at']) delete old.rooms[0][k]; old.rooms[1].bid.until = Date.now() - 1; fs.writeFileSync(one.dataFile, JSON.stringify(old));
  const two = createTown({ dataFile: one.dataFile }); await new Promise(r => two.server.listen(0, '127.0.0.1', r)); t.after(() => two.stop()); const base = `http://127.0.0.1:${two.server.address().port}`, post = (p, data, cookie = '') => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(data) });
  assert.equal((await post(T + '/rename', { name: 'Us' }, a.cookie)).status, 200); assert.equal((await post(`/api/t/${late.token}/keep`, { code: late.keeper, name: 'Bob' })).status, 410);
});
