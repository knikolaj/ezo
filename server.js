// Ezo server: courtyards with invite links, windows, live statuses. No dependencies.
// State goes to browsers over Server-Sent Events; changes come back as small JSON POSTs.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createVisits } from './visits.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
export const SEATS = 15;
const STATUSES = ['work', 'tea', 'away'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const secret = () => randomBytes(18).toString('base64url');
const sha = s => createHash('sha256').update(s).digest('hex');
const same = (a, b) => { const x = Buffer.from(sha(a)), y = Buffer.from(sha(b)); return timingSafeEqual(x, y); };
const text = (v, max) => typeof v === 'string' ? [...v.replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('') : '';
class Fail extends Error { constructor(code, message) { super(message); this.code = code; } }

/* open pages per town: visitors have their own share, so they can never keep members out */
const VISITORS = 30, PAGES = 8, ROOMS = 100;

/* the open town (DEMO=1): anybody may try a window for some minutes. Strangers see each other here, so nobody writes anything: the town lends a name, and the task comes from a list.
   Some neighbours are made up, so that it is never empty */
const HOUSE = 'open-house', CROWD = 200;
const LENT = ['Nino', 'Otto', 'Mira', 'Leo', 'Ida', 'Luka', 'Vera', 'Jonas', 'Elene', 'Hugo', 'Salome', 'Emil', 'Tekla', 'Oscar', 'Greta', 'Sandro', 'Alma', 'Theo', 'Keti', 'Milo'];
const TASKS = ['an essay', 'a thesis chapter', 'sketches', 'code', 'emails', 'a translation', 'a good book', 'taxes'];
const NEIGHBOURS = [['Anna', 'an essay', 0, 0], ['Sonya', 'sketches', 2, 2], ['Tim', 'code', 5, 4], ['Mike', 'a translation', 9, 1], ['Emma', 'a good book', 12, 6]].map(([name, task, seat, look], i) => ({ id: 'n' + i, name, task, seat, look }));
// each works for 25 minutes and has tea for five, in turn
const neighbours = now => NEIGHBOURS.map((n, i) => { const at = (now / 60000 + i * 7) % 30; return { ...n, status: at < 25 ? 'work' : 'tea', focus: at < 25 ? Math.round((25 - at) * 60000) : 0 }; });

const KEEP_MS = 7 * 86400000; // a Keeper link, or an offer to a resident, waits this long

export function createTown({ dataFile, adminKey = '', closed = false, trustProxy = false, demo = false, demoMs = 600000, graceMs = 20000, keepMs = 2 * 3600000, pingMs = 25000, stats = false }) {
  /* ---------- storage: one small JSON file, replaced atomically ---------- */
  let rooms = fs.existsSync(dataFile) ? JSON.parse(fs.readFileSync(dataFile, 'utf8')).rooms : [];
  /* a room is a courtyard. host: the member who is its Keeper (the old name stays, so that an older server can read the file).
     bid: { sha, until }, a one-time Keeper link nobody has used yet; offer: { id, to, until }, the Keeper asks a resident to take over; at: when it was made */
  for (const r of rooms) { r.bid ??= null; r.offer ??= null; r.at ??= null; }
  let saved = JSON.stringify(rooms); // what the file holds
  const house = demo ? { id: 'house', token: HOUSE, old: [], name: 'The open town', host: null, members: [] } : null; // not one of the rooms: it never gets into the file
  const flush = () => {
    const dir = path.dirname(dataFile), tmp = dataFile + '.tmp'; fs.mkdirSync(dir, { recursive: true });
    const fd = fs.openSync(tmp, 'w', 0o600);
    try { fs.writeFileSync(fd, JSON.stringify({ rooms }, null, 1)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    fs.renameSync(tmp, dataFile);
    try { const d = fs.openSync(dir, 'r'); try { fs.fsyncSync(d); } finally { fs.closeSync(d); } } catch { /* not every system can sync a folder */ }
  };
  // a change is on disk before anybody hears that it worked; if it cannot be written, it is undone.
  // so: change rooms, save(), and only then touch streams, codes and cookies
  const save = () => {
    const now = JSON.stringify(rooms); if (now === saved) return;
    try { flush(); saved = now; } catch (e) {
      console.error(e); const old = JSON.parse(saved);
      rooms = rooms.filter(r => old.some(o => o.id === r.id)); for (const r of rooms) Object.assign(r, old.find(o => o.id === r.id));
      throw new Fail(503, 'This could not be saved. Try again in a minute.');
    }
  };

  /* ---------- presence ---------- */
  const streams = new Map(); // room id -> Set of { res, member, key }
  const online = new Map(); // member id -> open streams
  const grace = new Map(); // member id -> timer
  const focus = new Map(); // member id -> when the focus timer runs out, by this clock; not worth a place in the file: the page tells it again after a restart
  const codes = new Map(); // one-time device code -> { room, member, until }
  const seated = m => m.seat !== null;
  const alive = x => !!x && x.until > Date.now();
  const isOn = m => online.get(m.id) > 0 || grace.has(m.id);
  const focusLeft = m => isOn(m) ? Math.max(0, (focus.get(m.id) ?? 0) - Date.now()) : 0; // what is left, not when: clocks of friends differ
  const view = (room, meId) => ({
    ...room === house && { demo: { minutes: Math.round(demoMs / 60000), tasks: TASKS, left: Math.max(0, (room.members.find(m => m.id === meId)?.at ?? 0) + demoMs - Date.now()) } },
    name: room.name, token: room.token, me: meId ?? null, seats: SEATS,
    // residents know who the Keeper is, guests do not need to
    ...meId && { keeper: room.host, devices: room.members.find(m => m.id === meId)?.keys.length, ...alive(room.offer) && { ...room.host === meId ? { offer: room.offer.to } : room.offer.to === meId ? { offer: 'me', offerId: room.offer.id } : {} } },
    members: room.members.filter(seated).map(m => ({ id: m.id, name: m.name, task: m.task, seat: m.seat, look: m.look, status: isOn(m) ? m.status : 'off', focus: focusLeft(m) })).concat(room === house ? neighbours(Date.now()) : []),
  });
  // a page that stopped reading must not pile up states in memory; if it is alive, it connects again
  const write = (s, d) => { if (s.res.writableEnded) return; if (s.res.writableLength > 200000) s.res.destroy(); else s.res.write(d); };
  const cut = (room, bad) => { for (const s of [...streams.get(room.id) ?? []]) if (bad(s)) { streams.get(room.id).delete(s); s.res.end(); } };
  // people who opened the link but have not joined never receive the current token back
  const send = (room, s) => {
    const joined = room.members.some(m => m.id === s.member && (seated(m) || room.host === m.id || alive(room.offer) && room.offer.to === m.id)); // the Keeper manages the courtyard without a window too, and an offer finds its resident
    const v = view(room, joined ? s.member : null);
    if (!joined) delete v.token;
    write(s, `data: ${JSON.stringify(v)}\n\n`);
  };
  const broadcast = room => { for (const s of streams.get(room.id) ?? []) send(room, s); };
  const ping = setInterval(() => { for (const set of streams.values()) for (const s of set) { const waiting = s.res.writableLength > 0; if (waiting && s.slow) s.res.destroy(); else { s.slow = waiting; write(s, ': ping\n\n'); } } }, pingMs);
  ping.unref();

  /* ---------- rate limits: a counter per address and action ---------- */
  const hits = new Map();
  const sweep = setInterval(() => { const now = Date.now(); for (const [k, h] of hits) if (h.until < now) hits.delete(k); for (const [k, c] of codes) if (c.until < now) codes.delete(k); }, 60000);
  sweep.unref();
  const addr = req => (trustProxy && req.headers['x-real-ip']) || req.socket.remoteAddress || '';
  const limit = (req, what, max, ms) => {
    const k = what + addr(req), now = Date.now(); let h = hits.get(k);
    if (!h || h.until < now) hits.set(k, h = { n: 0, until: now + ms });
    if (++h.n > max) throw new Fail(429, 'Too many tries. Wait a little.');
  };

  /* ---------- visits: who is here is counted when a page connects and once a minute after that ---------- */
  const visits = stats ? createVisits(path.join(path.dirname(dataFile), 'visits.json')) : null;
  const count = (id, s) => visits?.mark(id, s.from, id === house?.id ? null : s.member); // a lent name in the open town is no friend
  const counting = visits && setInterval(() => { for (const [id, set] of streams) for (const s of set) count(id, s); visits.save(); }, 60000);
  counting?.unref();

  /* ---------- lookups ---------- */
  const cookies = req => Object.fromEntries((req.headers.cookie ?? '').split(';').map(c => c.trim().split('=')).filter(c => c.length === 2));
  const keyOf = (req, room) => { const key = cookies(req)['town_' + room.id]; return key ? sha(key) : null; };
  const memberOf = (req, room) => { const h = keyOf(req, room); return h ? room.members.find(m => m.keys.includes(h)) : undefined; };
  // a retired link still works for people who already have a window
  const findRoom = (req, token) => {
    const room = house && token === HOUSE ? house : rooms.find(r => r.token === token);
    if (room) return room;
    const old = rooms.find(r => r.old.includes(token));
    if (old && memberOf(req, old)) return old;
    if (!old) limit(req, 'miss', 30, 60000); // guessing is limited, coming back by a retired link is not
    throw new Fail(404, 'This invite link no longer works.');
  };
  const secure = req => req.socket.encrypted || (trustProxy && req.headers['x-forwarded-proto'] === 'https');
  // the Host header comes from outside and ends up in the page: only a plain name with a port passes
  const origin = req => /^[a-z\d.-]+(:\d+)?$/i.test(req.headers.host ?? '') ? `http${secure(req) ? 's' : ''}://${req.headers.host}` : '';
  const setKey = (req, res, room, key) => {
    res.setHeader('Set-Cookie', `town_${room.id}=${key}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure(req) ? '; Secure' : ''}`);
  };
  const freeSeat = (room, want) => {
    const taken = new Set([...room.members, ...room === house ? NEIGHBOURS : []].map(m => m.seat));
    if (Number.isInteger(want) && want >= 0 && want < SEATS && !taken.has(want)) return want;
    const free = [...Array(SEATS).keys()].filter(i => !taken.has(i));
    return free.length ? free[Math.floor(Math.random() * free.length)] : -1;
  };
  const lookOf = (v, d) => Number.isInteger(v) && v >= 0 && v < SEATS ? v : d;

  /* a window whose owner has been away for keepMs is free again; m.left, the time they went, is in the file, so a restart does not start the count anew. The person stays known by the cookie (name, look, Keeper or not) and gets a window when they return, unless they gave it up themselves (m.free) */
  const release = () => {
    const now = Date.now();
    for (const room of [...rooms]) {
      const gone = []; let news = false;
      for (const m of room.members) if (seated(m)) { if (isOn(m)) { if (m.left) { delete m.left; news = true; } } else if (!m.left) { m.left = now; news = true; } else if (now - m.left >= keepMs) gone.push(m.id); }
      if (!gone.length) { if (news) try { save(); } catch { /* tried again at the next round */ } continue; }
      for (const m of room.members) if (gone.includes(m.id)) { m.was = m.seat; m.seat = null; m.since = now; delete m.left; }
      // people without a window are remembered too, but not without end: the latest forty, and always the Keeper and who may become one
      const out = room.members.filter(m => !seated(m) && m.id !== room.host && m.id !== room.offer?.to).sort((a, b) => b.since - a.since).slice(40).map(m => m.id);
      room.members = room.members.filter(m => !out.includes(m.id));
      try { save(); } catch { continue; } // tried again at the next round
      broadcast(room);
    }
  };
  const tidy = setInterval(release, Math.min(60000, keepMs / 2)); tidy.unref();
  const comeBack = (room, m) => { const seat = freeSeat(room, m.was); if (seat < 0) return; m.seat = seat; delete m.was; delete m.since; try { save(); } catch { /* undone: a visitor for now */ } };

  // the open town: a window is lent for demoMs, and is free at once when its page is closed
  let mood = '';
  const round = () => {
    const now = Date.now(), over = house.members.filter(m => now - m.at >= demoMs || !isOn(m) && now - m.at > Math.min(30000, demoMs / 4)), is = neighbours(now).map(n => n.status).join();
    for (const m of over) drop(house, m.id); if (over.length || is !== mood) broadcast(house); mood = is;
  };
  const rounds = house && setInterval(round, Math.min(5000, demoMs / 4)); rounds?.unref();

  const newLink = room => { room.old = [room.token, ...room.old].slice(0, 20); room.token = secret(); room.bid = null; }; // a waiting Keeper link stood on the old address: /admin shows that it is gone
  const drop = (room, id) => {
    room.members = room.members.filter(m => m.id !== id);
    if (room.host === id) room.host = null; // never the next one by chance: the admin makes a new Keeper link
    if (room.offer?.to === id) room.offer = null;
    save();
    clearTimeout(grace.get(id)); grace.delete(id); online.delete(id); focus.delete(id);
    for (const [k, c] of codes) if (c.member === id) codes.delete(k);
    cut(room, s => s.member === id); // their pages connect again, as visitors
  };

  const newMember = (b, name, seat) => { const key = secret(); return { key, m: { id: randomBytes(6).toString('hex'), keys: [sha(key)], name, task: text(b.task, 30), status: 'work', seat, look: lookOf(b.look, seat ?? 0) } }; };
  const keeper = (room, m) => { if (room.host !== m.id) throw new Fail(403, 'Only the Keeper can do that.'); };
  const crown = (room, id) => { room.host = id; room.bid = room.offer = null; }; // whatever else was on its way is over
  const keeperLink = room => { const code = secret(); room.bid = { sha: sha(code), until: Date.now() + KEEP_MS }; return code; };

  /* ---------- actions ---------- */
  const actions = {
    join(req, res, room, b) {
      const known = memberOf(req, room); if (known && seated(known)) throw new Fail(409, 'You already have a window here.');
      limit(req, 'join' + room.id, 40, 60000); // a whole party may sit behind one address
      if (room === house) { limit(req, 'house', 6, demoMs); const used = new Set(room.members.map(m => m.name)), free = LENT.filter(n => !used.has(n)); b = { ...b, name: free[Math.floor(Math.random() * free.length)], task: TASKS.includes(b.task) ? b.task : '' }; }
      const name = text(b.name, 14); if (!name) throw new Fail(400, 'Please enter a name.');
      const seat = freeSeat(room, b.seat); if (seat < 0) throw new Fail(409, 'All the windows are taken.');
      // somebody whose window was given away, and the town was full when they came back
      if (known) { Object.assign(known, { name, task: text(b.task, 30), status: 'work', seat, look: lookOf(b.look, known.look) }); delete known.was; delete known.since; delete known.free; save(); broadcast(room); return; }
      const { key, m } = newMember(b, name, seat);
      if (room === house) m.at = Date.now();
      room.members.push(m);
      save(); setKey(req, res, room, key); broadcast(room);
    },
    me(req, res, room, b, m) {
      const to = {}; // all of it or nothing
      if (room === house) { b = { ...b }; delete b.name; if (b.task !== '' && !TASKS.includes(b.task)) delete b.task; }
      if ('name' in b) { to.name = text(b.name, 14); if (!to.name) throw new Fail(400, 'Please enter a name.'); }
      if ('task' in b) to.task = text(b.task, 30);
      if ('status' in b) { if (!STATUSES.includes(b.status)) throw new Fail(400, 'Unknown status.'); to.status = b.status; }
      if ('look' in b) to.look = lookOf(b.look, m.look);
      if ('seat' in b && b.seat !== m.seat) { if (freeSeat(room, b.seat) !== b.seat) throw new Fail(409, 'That window is taken.'); to.seat = b.seat; }
      if ('focus' in b) { // milliseconds left, 0: no timer or a pause
        if (!Number.isFinite(b.focus) || b.focus < 0 || b.focus > 181 * 60000) throw new Fail(400, 'Wrong time.');
      }
      if (Object.keys(to).length) { Object.assign(m, to); if ('seat' in to) for (const k of ['free', 'was', 'since']) delete m[k]; save(); }
      if (b.focus) focus.set(m.id, Date.now() + b.focus); else if (b.focus === 0) focus.delete(m.id);
      broadcast(room);
    },
    leave(req, res, room, b, m) {
      // the Keeper gives up the window, not the courtyard: that is handed over
      if (room.host === m.id) { if (seated(m)) { m.was = m.seat; m.seat = null; m.since = Date.now(); m.free = true; delete m.left; save(); focus.delete(m.id); broadcast(room); } return { keeper: true }; }
      drop(room, m.id); setKey(req, res, room, ''); broadcast(room);
    },
    remove(req, res, room, b, m) {
      keeper(room, m);
      if (b.id === m.id || !room.members.some(x => x.id === b.id)) throw new Fail(400, 'No such person.');
      // the removed person still knows the link, so it is replaced in the same step
      newLink(room); drop(room, b.id); cut(room, s => !s.member); broadcast(room); return { token: room.token };
    },
    // the Keeper replaces the invite link; strangers with the old one are cut off
    renew(req, res, room, b, m) {
      keeper(room, m);
      newLink(room); save(); cut(room, s => !s.member); broadcast(room); return { token: room.token };
    },
    rename(req, res, room, b, m) { keeper(room, m); const name = text(b.name, 30); if (!name) throw new Fail(400, 'Please enter a name.'); room.name = name; save(); broadcast(room); },
    /* the one-time Keeper link: whoever presses the button first is the Keeper, as the resident they are or as a new one; opening the link alone changes nothing */
    keep(req, res, room, b, m) {
      limit(req, 'keep', 10, 60000);
      if (!alive(room.bid) || !same(sha(String(b.code ?? '')), room.bid.sha)) throw new Fail(410, 'This Keeper link has been used or has expired. Ask for a new one.');
      if (m) { crown(room, m.id); save(); broadcast(room); return; }
      const name = text(b.name, 14); if (!name) throw new Fail(400, 'Please enter a name.');
      const seat = freeSeat(room, b.seat), n = newMember(b, name, seat < 0 ? null : seat); if (seat < 0) n.m.since = Date.now(); // a full courtyard can have a new Keeper too
      room.members.push(n.m); crown(room, n.m.id); save(); setKey(req, res, room, n.key); broadcast(room);
    },
    /* handing over: nothing changes until the resident says yes; without an id the offer is taken back */
    offer(req, res, room, b, m) {
      keeper(room, m); if (b.id === undefined) room.offer = null;
      else { if (b.id === m.id || !room.members.some(x => x.id === b.id)) throw new Fail(400, 'No such person.'); room.offer = { id: randomBytes(6).toString('hex'), to: b.id, until: Date.now() + KEEP_MS }; }
      save(); broadcast(room);
    },
    answer(req, res, room, b, m) {
      if (!alive(room.offer) || room.offer.to !== m.id || room.offer.id !== b.offer) throw new Fail(410, 'This offer is over.');
      if (b.yes === true) crown(room, m.id); else room.offer = null; save(); broadcast(room);
    },
    // a lost or shared device: only this browser stays signed in
    only(req, res, room, b, m) {
      const key = keyOf(req, room); m.keys = [key]; save();
      for (const [k, c] of codes) if (c.member === m.id) codes.delete(k);
      cut(room, s => s.member === m.id && s.key !== key); broadcast(room);
    },
    // one-time code: the same person on a second device, valid for ten minutes
    device(req, res, room, b, m) { for (const [k, c] of codes) if (c.member === m.id) codes.delete(k); const code = secret(); codes.set(code, { room: room.id, member: m.id, until: Date.now() + 600000 }); return { device: code }; },
  };
  const open = new Set(['join', 'keep']);

  /* ---------- http ---------- */
  const body = req => new Promise((ok, no) => {
    if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) return no(new Fail(415, 'JSON only.'));
    const parts = []; let n = 0;
    req.on('data', d => { n += d.length; if (n > 4096) { req.pause(); no(new Fail(413, 'Too long.')); } else parts.push(d); });
    req.on('end', () => { try { const v = JSON.parse(Buffer.concat(parts).toString() || '{}'); v && typeof v === 'object' && !Array.isArray(v) ? ok(v) : no(new Fail(400, 'Bad request.')); } catch { no(new Fail(400, 'Bad request.')); } });
    req.on('error', no);
  });
  const small = new Map(); // text files, compressed once per version
  const file = (req, res, name, code = 200) => {
    const f = path.join(PUBLIC, name), type = TYPES[path.extname(f)];
    if (!f.startsWith(PUBLIC + path.sep) || !type || !fs.existsSync(f)) throw new Fail(404, 'Not found.');
    const audio = type === TYPES['.mp3'], head = { 'Content-Type': type, 'Cache-Control': audio ? 'public, max-age=604800' : 'no-cache' };
    if (audio || type === TYPES['.jpg'] || type === TYPES['.webp'] || type === TYPES['.woff2']) {
      const size = fs.statSync(f).size; let part = null;
      if (type === TYPES['.webp'] || type === TYPES['.woff2']) head['Cache-Control'] = 'public, max-age=2592000'; // a scene asks for its pictures with a version (castle.js), a font has it in the name
      if (type === TYPES['.jpg']) head['Cache-Control'] = 'public, max-age=86400';
      // Safari plays a long recording only from a server that can send a part of it
      if (audio) { head['Accept-Ranges'] = 'bytes'; const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? ''); if (m) { const start = +m[1], end = Math.min(m[2] ? +m[2] : size - 1, size - 1); if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); return void res.end(); } part = { start, end }; head['Content-Range'] = `bytes ${start}-${end}/${size}`; code = 206; } }
      res.writeHead(code, { ...head, 'Content-Length': part ? part.end - part.start + 1 : size }); const s = fs.createReadStream(f, part ?? {}); res.on('close', () => s.destroy()); return void s.pipe(res);
    }
    if (type === TYPES['.html']) { // link previews in messengers want the full address of the picture
      const page = Buffer.from(fs.readFileSync(f, 'utf8').replaceAll('{{origin}}', origin(req))), zip = /\bgzip\b/.test(req.headers['accept-encoding'] ?? '');
      res.writeHead(code, { ...head, Vary: 'Accept-Encoding', ...zip && { 'Content-Encoding': 'gzip' } }); return void res.end(zip ? gzipSync(page) : page);
    }
    head.Vary = 'Accept-Encoding';
    if (!/\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) { res.writeHead(code, head); return void fs.createReadStream(f).pipe(res); }
    const at = fs.statSync(f).mtimeMs; let z = small.get(f); if (z?.at !== at) small.set(f, z = { at, data: gzipSync(fs.readFileSync(f)) });
    res.writeHead(code, { ...head, 'Content-Encoding': 'gzip', 'Content-Length': z.data.length }); res.end(z.data);
  };
  const json = (res, v, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(v)); };

  const admin = b => { if (closed) throw new Fail(403, 'ADMIN_KEY is not set on this server.'); if (adminKey && !same(String(b.key ?? ''), adminKey)) throw new Fail(403, 'That admin key is not right.'); };
  const here = id => new Set([...streams.get(id) ?? []].map(s => id !== house?.id && s.member || s.from || s)).size; // people with the page open now

  async function handle(req, res) {
    const url = new URL(req.url, 'http://town'), p = url.pathname;
    if (req.method === 'GET') {
      if (p === '/healthz') return json(res, { ok: true });
      if (p === '/') return file(req, res, 'index.html');
      if (p === '/demo' && house) { res.writeHead(302, { Location: '/t/' + HOUSE + url.search }); return void res.end(); }
      if (p === '/stats' && visits) return file(req, res, 'stats.html');
      if (p === '/admin') return file(req, res, 'admin.html');
      if (p === '/api/config') return json(res, { adminKey: !!adminKey });
      let m = p.match(/^\/t\/([\w-]{10,64})$/);
      if (m) { try { findRoom(req, m[1]); } catch (e) { if (e.code === 404) return file(req, res, 'gone.html', 404); throw e; } return file(req, res, 'town.html'); }
      m = p.match(/^\/api\/t\/([\w-]{10,64})\/events$/);
      if (m) {
        const room = findRoom(req, m[1]), back = memberOf(req, room), away = back && !seated(back) && !back.free; if (away) comeBack(room, back);
        if (back?.left) { delete back.left; try { save(); } catch { /* the next round clears it */ } }
        const s = { res, member: memberOf(req, room)?.id ?? null, key: keyOf(req, room), from: visits ? addr(req) + ' ' + (req.headers['user-agent'] ?? '') : '' }, id = s.member;
        const set = streams.get(room.id) ?? new Set();
        if ([...set].filter(x => x.member === id).length >= (id ? PAGES : room === house ? CROWD : VISITORS)) throw new Fail(429, 'Too many open pages.');
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
        res.write('retry: 3000\n\n'); set.add(s); streams.set(room.id, set); count(room.id, s);
        const was = id && isOn({ id });
        if (id) { online.set(id, (online.get(id) ?? 0) + 1); clearTimeout(grace.get(id)); grace.delete(id); }
        if (id && (!was || away)) broadcast(room); else send(room, s);
        res.on('close', () => {
          set.delete(s); if (!set.size && streams.get(room.id) === set) streams.delete(room.id);
          if (!id || !online.has(id)) return;
          const n = online.get(id) - 1; if (n > 0) return void online.set(id, n);
          online.delete(id); // a reload should not make the window blink
          const t = setTimeout(() => { grace.delete(id); broadcast(room); }, graceMs); t.unref(); grace.set(id, t);
        });
        return;
      }
      return file(req, res, p.slice(1));
    }
    if (req.method !== 'POST') throw new Fail(405, 'Not allowed.');
    limit(req, 'post', 240, 60000);
    const b = await body(req);
    if (p === '/api/rooms') {
      limit(req, 'room', 10, 600000);
      admin(b);
      if (rooms.length >= ROOMS) throw new Fail(409, 'There is no room for another courtyard.');
      const room = { id: randomBytes(6).toString('hex'), token: secret(), old: [], name: text(b.name, 30) || 'Ezo', host: null, bid: null, offer: null, at: Date.now(), members: [] }, code = keeperLink(room);
      rooms.push(room); save(); return json(res, { name: room.name, token: room.token, keeper: code }, 201);
    }
    if (p === '/api/admin') {
      limit(req, 'admin', 30, 600000); admin(b);
      // a new Keeper link for a courtyard that lost its Keeper, or never had one; the one before stops working, the Keeper stays until somebody uses it
      if (b.id !== undefined) { const room = rooms.find(r => r.id === b.id); if (!room) throw new Fail(404, 'No such courtyard.'); const code = keeperLink(room); save(); return json(res, { name: room.name, token: room.token, keeper: code }); }
      return json(res, { stats: !!visits, courtyards: rooms.map(r => ({ id: r.id, name: r.name, made: r.at, residents: r.members.length, now: here(r.id), keeper: r.members.find(m => m.id === r.host)?.name ?? null, link: alive(r.bid) ? r.bid.until : null })) });
    }
    if (p === '/api/stats') { // for the admin of the server only
      if (!visits) throw new Fail(404, 'Not found.');
      limit(req, 'stats', 20, 600000); admin(b);
      return json(res, { today: visits.today(), hour: new Date().getHours(), zone: Intl.DateTimeFormat().resolvedOptions().timeZone, days: visits.days(), places: [...house ? [house] : [], ...rooms].map(r => ({ id: r.id, name: r.name, open: r === house, now: here(r.id) })) });
    }
    const m = p.match(/^\/api\/t\/([\w-]{10,64})\/(\w+)$/); if (!m) throw new Fail(404, 'Not found.');
    const room = findRoom(req, m[1]);
    if (m[2] === 'claim') {
      limit(req, 'claim', 10, 60000);
      const c = codes.get(b.code), who = c && c.room === room.id && c.until > Date.now() && room.members.find(x => x.id === c.member);
      if (!who) throw new Fail(410, 'This device link has expired. Make a new one.');
      const mine = memberOf(req, room);
      // opening somebody else's device link must not cost you your own window; the code stays good for the right device
      if (mine && mine !== who) throw new Fail(409, 'This browser already has its own window here. Open the link on the other device.');
      if (mine) { codes.delete(b.code); return json(res, { ok: true }); }
      const key = secret(); who.keys = [sha(key), ...who.keys].slice(0, 6); save(); codes.delete(b.code); setKey(req, res, room, key);
      cut(room, s => s.member === who.id && !who.keys.includes(s.key)); broadcast(room); return json(res, { ok: true });
    }
    const act = Object.hasOwn(actions, m[2]) && actions[m[2]]; if (!act) throw new Fail(404, 'Not found.');
    const me = memberOf(req, room); if (!me && !open.has(m[2])) throw new Fail(401, 'Take a window first.');
    json(res, act(req, res, room, b, me) ?? { ok: true });
  }

  const server = http.createServer({ connectionsCheckingInterval: 5000 }, (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'no-referrer'); res.setHeader('X-Robots-Tag', 'noindex'); res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; media-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
    handle(req, res).catch(e => {
      if (!(e instanceof Fail)) console.error(e);
      if (res.headersSent) return res.destroy();
      if (e.code === 413) { res.setHeader('Connection', 'close'); res.on('finish', () => setTimeout(() => req.destroy(), 200).unref()); }
      json(res, { error: e instanceof Fail ? e.message : 'Something went wrong.' }, e instanceof Fail ? e.code : 500);
    });
  });
  server.headersTimeout = 10000; server.requestTimeout = 15000; // half-sent requests do not hold a connection
  const stop = () => new Promise(done => { visits?.save(); clearInterval(counting); clearInterval(ping); clearInterval(sweep); clearInterval(tidy); clearInterval(rounds); for (const t of grace.values()) clearTimeout(t); server.close(done); server.closeAllConnections(); });
  return { server, stop };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const env = process.env, port = +(env.PORT || 4180), onRailway = !!env.RAILWAY_ENVIRONMENT, host = env.HOST || (onRailway ? '0.0.0.0' : '127.0.0.1');
  const trustProxy = onRailway || env.TRUST_PROXY === '1', adminKey = env.ADMIN_KEY || env.HOST_KEY || ''; // HOST_KEY is its old name
  const closed = !adminKey && (trustProxy || !['127.0.0.1', 'localhost', '::1'].includes(host)); // behind a proxy 127.0.0.1 is open to everybody
  if (closed) console.warn('ADMIN_KEY is not set: new courtyards cannot be created.');
  const town = createTown({ dataFile: path.join(env.DATA_DIR || path.join(ROOT, 'data'), 'town.json'), adminKey, closed, trustProxy, demo: env.DEMO === '1', stats: env.STATS === '1' });
  town.server.listen(port, host, () => console.log(`Ezo: http://127.0.0.1:${port}`));
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => town.stop().then(() => process.exit(0)));
}
