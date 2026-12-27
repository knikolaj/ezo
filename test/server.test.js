import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createTown, SEATS } from '../server.js';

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
  let buf = '', last = null; const waits = new Set();
  (async () => { try { for await (const d of r.body.pipeThrough(new TextDecoderStream())) { buf += d; let i; while ((i = buf.indexOf('\n\n')) >= 0) { const m = buf.slice(0, i).match(/^data: (.*)$/m); buf = buf.slice(i + 2); if (m) { last = JSON.parse(m[1]); for (const w of [...waits]) if (w.ok(last)) { waits.delete(w); w.go(last); } } } } } catch { /* closed */ } })();
  return { http: r.status, close: () => ac.abort(), next: (ok = () => true) => last && ok(last) ? Promise.resolve(last) : new Promise((go, no) => { const w = { ok, go }; waits.add(w); setTimeout(() => { waits.delete(w); no(new Error('no matching state, last: ' + JSON.stringify(last))); }, 2000).unref(); }) };
}
const by = (s, name) => s.members.find(m => m.name === name);

test('friends join by link and see each other live', async t => {
  const { base, post } = await up(t), { token } = await post('/api/rooms', { name: 'Us' });
  const a = await post(`/api/t/${token}/join`, { name: 'Ann', seat: 3 }); assert.equal(a.http, 200); assert.match(a.set, /HttpOnly; SameSite=Lax/);
  const ea = await listen(base, token, a.cookie); let s = await ea.next(s => by(s, 'Ann').status === 'work'); assert.equal(s.host, true); assert.equal(by(s, 'Ann').seat, 3);
  const b = await post(`/api/t/${token}/join`, { name: 'Bob', seat: 3 }); s = await ea.next(s => by(s, 'Bob')); assert.notEqual(by(s, 'Bob').seat, 3); assert.equal(by(s, 'Bob').status, 'off');
  const eb = await listen(base, token, b.cookie); await ea.next(s => by(s, 'Bob').status === 'work');
  await post(`/api/t/${token}/me`, { status: 'tea', task: 'maps' }, b.cookie); s = await ea.next(s => by(s, 'Bob').status === 'tea'); assert.equal(by(s, 'Bob').task, 'maps');
  eb.close(); await ea.next(s => by(s, 'Bob').status === 'off'); ea.close();
});
test('café recordings are served as audio', async t => {
  const { base } = await up(t), r = await fetch(base + '/sounds/cup1.mp3'); assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'audio/mpeg'); assert.ok((await r.arrayBuffer()).byteLength > 10000);
  assert.equal((await fetch(base + '/sounds/none.mp3')).status, 404);
});
test('a quick reload does not switch the light off', async t => {
  const { base, post } = await up(t, { graceMs: 400 }), { token } = await post('/api/rooms'), a = await post(`/api/t/${token}/join`, { name: 'Ann' }), b = await post(`/api/t/${token}/join`, { name: 'Bob' });
  const ea = await listen(base, token, a.cookie), seen = []; let eb = await listen(base, token, b.cookie); await ea.next(s => by(s, 'Bob').status === 'work');
  ea.next(s => { seen.push(by(s, 'Bob').status); return false; }).catch(() => {}); eb.close(); await new Promise(r => setTimeout(r, 100)); eb = await listen(base, token, b.cookie); await new Promise(r => setTimeout(r, 600));
  assert.ok(!seen.includes('off')); ea.close(); eb.close();
});
test('strangers cannot change anything, visitors only look', async t => {
  const { base, post } = await up(t), { token } = await post('/api/rooms'), a = await post(`/api/t/${token}/join`, { name: 'Ann' }), b = await post(`/api/t/${token}/join`, { name: 'Bob' });
  assert.equal((await post(`/api/t/${token}/me`, { status: 'tea' })).http, 401); assert.equal((await post('/api/t/AAAAAAAAAAAAAAAAAAAA/join', { name: 'X' })).http, 404);
  const v = await listen(base, token), s = await v.next(); assert.equal(s.me, null); assert.equal(s.token, undefined); assert.ok(!JSON.stringify(s).includes('keys')); v.close();
  assert.equal((await post(`/api/t/${token}/remove`, { id: by(s, 'Ann').id }, b.cookie)).http, 403); assert.equal((await post(`/api/t/${token}/remove`, { id: by(s, 'Bob').id }, a.cookie)).http, 200);
  assert.equal((await post(`/api/t/${token}/me`, { status: 'tea' }, b.cookie)).http, 401); assert.equal((await post(`/api/t/${token}/constructor`, {}, a.cookie)).http, 404);
});
test('replacing the link cuts off strangers but not members', async t => {
  const { base, post } = await up(t), { token } = await post('/api/rooms'), a = await post(`/api/t/${token}/join`, { name: 'Ann' });
  const e = await listen(base, token, a.cookie); await e.next(); await post(`/api/t/${token}/renew`, {}, a.cookie); const s = await e.next(s => s.token !== token);
  assert.equal((await post(`/api/t/${token}/join`, { name: 'X' })).http, 404); assert.equal((await fetch(`${base}/t/${token}`)).status, 404);
  assert.equal((await fetch(`${base}/t/${token}`, { headers: { cookie: a.cookie } })).status, 200); assert.equal((await post(`/api/t/${s.token}/join`, { name: 'Bob' })).http, 200); e.close();
});
test('second device: the code works once', async t => {
  const { post } = await up(t), { token } = await post('/api/rooms'), a = await post(`/api/t/${token}/join`, { name: 'Ann' });
  const { device } = await post(`/api/t/${token}/device`, {}, a.cookie), c = await post(`/api/t/${token}/claim`, { code: device });
  assert.equal(c.http, 200); assert.notEqual(c.cookie, a.cookie); assert.equal((await post(`/api/t/${token}/me`, { task: 'x' }, c.cookie)).http, 200); assert.equal((await post(`/api/t/${token}/claim`, { code: device })).http, 410);
});
test('ten windows, clean input, host key', async t => {
  const { post, base } = await up(t, { hostKey: 'k1' }); assert.equal((await post('/api/rooms', { key: 'no' })).http, 403);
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
