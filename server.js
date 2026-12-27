// Ezo server: invite links, windows, live statuses. No dependencies.
// State goes to browsers over Server-Sent Events; changes come back as small JSON POSTs.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
export const SEATS = 10;
const STATUSES = ['work', 'tea', 'away'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mp3': 'audio/mpeg' };
const secret = () => randomBytes(18).toString('base64url');
const sha = s => createHash('sha256').update(s).digest('hex');
const same = (a, b) => { const x = Buffer.from(sha(a)), y = Buffer.from(sha(b)); return timingSafeEqual(x, y); };
const text = (v, max) => typeof v === 'string' ? [...v.replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('') : '';
class Fail extends Error { constructor(code, message) { super(message); this.code = code; } }

export function createTown({ dataFile, hostKey = '', trustProxy = false, graceMs = 20000, pingMs = 25000 }) {
  /* ---------- storage: one small JSON file, replaced atomically ---------- */
  let rooms = fs.existsSync(dataFile) ? JSON.parse(fs.readFileSync(dataFile, 'utf8')).rooms : [];
  let timer = null;
  const flush = () => {
    clearTimeout(timer); timer = null;
    fs.mkdirSync(path.dirname(dataFile), { recursive: true });
    const tmp = dataFile + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify({ rooms }, null, 1), { mode: 0o600 });
    fs.renameSync(tmp, dataFile);
  };
  const save = () => { timer ??= setTimeout(flush, 200); };

  /* ---------- presence ---------- */
  const streams = new Map(); // room id -> Set of { res, member }
  const online = new Map(); // member id -> open streams
  const grace = new Map(); // member id -> timer
  const codes = new Map(); // one-time device code -> { room, member, until }
  const isOn = m => online.get(m.id) > 0 || grace.has(m.id);
  const view = (room, meId) => ({
    name: room.name, token: room.token, me: meId ?? null, host: !!meId && room.host === meId, seats: SEATS,
    members: room.members.map(m => ({ id: m.id, name: m.name, task: m.task, seat: m.seat, look: m.look, status: isOn(m) ? m.status : 'off' })),
  });
  // people who opened the link but have not joined never receive the current token back
  const send = (room, s) => {
    const joined = room.members.some(m => m.id === s.member);
    const v = view(room, joined ? s.member : null);
    if (!joined) delete v.token;
    s.res.write(`data: ${JSON.stringify(v)}\n\n`);
  };
  const broadcast = room => { for (const s of streams.get(room.id) ?? []) send(room, s); };
  const ping = setInterval(() => { for (const set of streams.values()) for (const s of set) s.res.write(': ping\n\n'); }, pingMs);
  ping.unref();

  /* ---------- rate limits: a counter per address and action ---------- */
  const hits = new Map();
  const sweep = setInterval(() => { const now = Date.now(); for (const [k, h] of hits) if (h.until < now) hits.delete(k); for (const [k, c] of codes) if (c.until < now) codes.delete(k); }, 60000);
  sweep.unref();
  const addr = req => (trustProxy && req.headers['x-real-ip']) || req.socket.remoteAddress || '';
  const limit = (req, what, max, ms) => {
    const k = what + addr(req), now = Date.now(); let h = hits.get(k);
    if (!h || h.until < now) hits.set(k, h = { n: 0, until: now + ms });
    if (++h.n > max) throw new Fail(429, 'Too many tries. Wait a minute.');
  };

  /* ---------- lookups ---------- */
  const cookies = req => Object.fromEntries((req.headers.cookie ?? '').split(';').map(c => c.trim().split('=')).filter(c => c.length === 2));
  const memberOf = (req, room) => { const key = cookies(req)['town_' + room.id]; const h = key && sha(key); return h ? room.members.find(m => m.keys.includes(h)) : undefined; };
  // a retired link still works for people who already have a window
  const findRoom = (req, token) => {
    const room = rooms.find(r => r.token === token);
    if (room) return room;
    const old = rooms.find(r => r.old.includes(token));
    if (old && memberOf(req, old)) return old;
    limit(req, 'miss', 30, 60000);
    throw new Fail(404, 'This invite link no longer works.');
  };
  const setKey = (req, res, room, key) => {
    const https = req.socket.encrypted || (trustProxy && req.headers['x-forwarded-proto'] === 'https');
    res.setHeader('Set-Cookie', `town_${room.id}=${key}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${https ? '; Secure' : ''}`);
  };
  const freeSeat = (room, want) => {
    const taken = new Set(room.members.map(m => m.seat));
    if (Number.isInteger(want) && want >= 0 && want < SEATS && !taken.has(want)) return want;
    const free = [...Array(SEATS).keys()].filter(i => !taken.has(i));
    return free.length ? free[Math.floor(Math.random() * free.length)] : -1;
  };
  const lookOf = (v, d) => Number.isInteger(v) && v >= 0 && v < SEATS ? v : d;

  const drop = (room, id) => {
    room.members = room.members.filter(m => m.id !== id);
    if (room.host === id) room.host = room.members[0]?.id ?? null;
    clearTimeout(grace.get(id)); grace.delete(id); online.delete(id);
    for (const [k, c] of codes) if (c.member === id) codes.delete(k);
    for (const s of streams.get(room.id) ?? []) if (s.member === id) s.member = null;
    save(); broadcast(room);
  };

  /* ---------- actions ---------- */
  const actions = {
    join(req, res, room, b) {
      if (memberOf(req, room)) throw new Fail(409, 'You already have a window here.');
      limit(req, 'join', 12, 60000);
      const name = text(b.name, 14); if (!name) throw new Fail(400, 'Please enter a name.');
      const seat = freeSeat(room, b.seat); if (seat < 0) throw new Fail(409, 'All ten windows are taken.');
      const key = secret(), m = { id: randomBytes(6).toString('hex'), keys: [sha(key)], name, task: text(b.task, 30), status: 'work', seat, look: lookOf(b.look, seat) };
      room.members.push(m); room.host ??= m.id;
      setKey(req, res, room, key); save(); broadcast(room);
    },
    me(req, res, room, b, m) {
      if ('name' in b) { const n = text(b.name, 14); if (!n) throw new Fail(400, 'Please enter a name.'); m.name = n; }
      if ('task' in b) m.task = text(b.task, 30);
      if ('status' in b) { if (!STATUSES.includes(b.status)) throw new Fail(400, 'Unknown status.'); m.status = b.status; }
      if ('look' in b) m.look = lookOf(b.look, m.look);
      if ('seat' in b && b.seat !== m.seat) { if (freeSeat(room, b.seat) !== b.seat) throw new Fail(409, 'That window is taken.'); m.seat = b.seat; }
      save(); broadcast(room);
    },
    leave(req, res, room, b, m) { setKey(req, res, room, ''); drop(room, m.id); },
    remove(req, res, room, b, m) {
      if (room.host !== m.id) throw new Fail(403, 'Only the host can do that.');
      if (b.id === m.id || !room.members.some(x => x.id === b.id)) throw new Fail(400, 'No such person.');
      drop(room, b.id);
    },
    // the host replaces the invite link; strangers with the old one are cut off
    renew(req, res, room, b, m) {
      if (room.host !== m.id) throw new Fail(403, 'Only the host can do that.');
      room.old = [room.token, ...room.old].slice(0, 20); room.token = secret(); save();
      for (const s of [...streams.get(room.id) ?? []]) if (!s.member) s.res.end();
      broadcast(room);
    },
    // one-time code: the same person on a second device, valid for ten minutes
    device(req, res, room, b, m) { const code = secret(); codes.set(code, { room: room.id, member: m.id, until: Date.now() + 600000 }); return { device: code }; },
  };
  const open = new Set(['join']);

  /* ---------- http ---------- */
  const body = req => new Promise((ok, no) => {
    if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) return no(new Fail(415, 'JSON only.'));
    let s = ''; req.setEncoding('utf8');
    req.on('data', d => { s += d; if (s.length > 4096) { no(new Fail(413, 'Too long.')); req.destroy(); } });
    req.on('end', () => { try { const v = JSON.parse(s || '{}'); v && typeof v === 'object' && !Array.isArray(v) ? ok(v) : no(new Fail(400, 'Bad request.')); } catch { no(new Fail(400, 'Bad request.')); } });
    req.on('error', no);
  });
  const file = (res, name, code = 200) => {
    const f = path.join(PUBLIC, name), type = TYPES[path.extname(f)];
    if (!f.startsWith(PUBLIC + path.sep) || !type || !fs.existsSync(f)) throw new Fail(404, 'Not found.');
    res.writeHead(code, { 'Content-Type': type, 'Cache-Control': type === TYPES['.mp3'] ? 'public, max-age=604800' : 'no-cache' }); fs.createReadStream(f).pipe(res);
  };
  const json = (res, v, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(v)); };

  async function handle(req, res) {
    const url = new URL(req.url, 'http://town'), p = url.pathname;
    if (req.method === 'GET') {
      if (p === '/healthz') return json(res, { ok: true });
      if (p === '/') return file(res, 'index.html');
      if (p === '/api/config') return json(res, { hostKey: !!hostKey });
      let m = p.match(/^\/t\/([\w-]{10,64})$/);
      if (m) { try { findRoom(req, m[1]); } catch (e) { if (e.code === 404) return file(res, 'gone.html', 404); throw e; } return file(res, 'town.html'); }
      m = p.match(/^\/api\/t\/([\w-]{10,64})\/events$/);
      if (m) {
        const room = findRoom(req, m[1]), s = { res, member: memberOf(req, room)?.id ?? null }, id = s.member;
        let set = streams.get(room.id); if (!set) streams.set(room.id, set = new Set());
        if (set.size >= 60) throw new Fail(429, 'Too many open pages.');
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
        res.write('retry: 3000\n\n'); set.add(s);
        const was = id && isOn({ id });
        if (id) { online.set(id, (online.get(id) ?? 0) + 1); clearTimeout(grace.get(id)); grace.delete(id); }
        if (id && !was) broadcast(room); else send(room, s);
        res.on('close', () => {
          set.delete(s); if (!set.size) streams.delete(room.id);
          if (!id || !online.has(id)) return;
          const n = online.get(id) - 1; if (n > 0) return void online.set(id, n);
          online.delete(id); // a reload should not make the window blink
          const t = setTimeout(() => { grace.delete(id); broadcast(room); }, graceMs); t.unref(); grace.set(id, t);
        });
        return;
      }
      return file(res, p.slice(1));
    }
    if (req.method !== 'POST') throw new Fail(405, 'Not allowed.');
    limit(req, 'post', 240, 60000);
    const b = await body(req);
    if (p === '/api/rooms') {
      limit(req, 'room', 10, 600000);
      if (hostKey && !same(String(b.key ?? ''), hostKey)) throw new Fail(403, 'That host key is not right.');
      const room = { id: randomBytes(6).toString('hex'), token: secret(), old: [], name: text(b.name, 30) || 'Ezo', host: null, members: [] };
      rooms.push(room); save(); return json(res, { token: room.token }, 201);
    }
    const m = p.match(/^\/api\/t\/([\w-]{10,64})\/(\w+)$/); if (!m) throw new Fail(404, 'Not found.');
    const room = findRoom(req, m[1]);
    if (m[2] === 'claim') {
      limit(req, 'claim', 10, 60000);
      const c = codes.get(b.code), who = c && c.room === room.id && c.until > Date.now() && room.members.find(x => x.id === c.member);
      if (!who) throw new Fail(410, 'This device link has expired. Make a new one.');
      codes.delete(b.code); const key = secret(); who.keys = [sha(key), ...who.keys].slice(0, 6); setKey(req, res, room, key); save(); return json(res, { ok: true });
    }
    const act = Object.hasOwn(actions, m[2]) && actions[m[2]]; if (!act) throw new Fail(404, 'Not found.');
    const me = memberOf(req, room); if (!me && !open.has(m[2])) throw new Fail(401, 'Join the town first.');
    json(res, act(req, res, room, b, me) ?? { ok: true });
  }

  const server = http.createServer((req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'no-referrer'); res.setHeader('X-Robots-Tag', 'noindex'); res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
    handle(req, res).catch(e => {
      if (!(e instanceof Fail)) console.error(e);
      if (res.headersSent) return res.destroy();
      json(res, { error: e instanceof Fail ? e.message : 'Something went wrong.' }, e instanceof Fail ? e.code : 500);
    });
  });
  const stop = () => new Promise(done => { clearInterval(ping); clearInterval(sweep); if (timer) flush(); for (const t of grace.values()) clearTimeout(t); server.close(done); server.closeAllConnections(); });
  return { server, stop };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const env = process.env, port = +(env.PORT || 4180), onRailway = !!env.RAILWAY_ENVIRONMENT;
  if (onRailway && !env.HOST_KEY) console.warn('HOST_KEY is not set: anyone who finds this address can create a town.');
  const town = createTown({ dataFile: path.join(env.DATA_DIR || path.join(ROOT, 'data'), 'town.json'), hostKey: env.HOST_KEY || '', trustProxy: onRailway || env.TRUST_PROXY === '1' });
  town.server.listen(port, env.HOST || (onRailway ? '0.0.0.0' : '127.0.0.1'), () => console.log(`Ezo: http://127.0.0.1:${port}`));
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => town.stop().then(() => process.exit(0)));
}
