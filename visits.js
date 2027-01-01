// Counts people by the day and by the hour (STATS=1). No cookies, and nobody can be told from the numbers:
// an address with a browser's name becomes a fingerprint with a secret of the day, and at midnight the secret and the fingerprints are thrown away.
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes, createHmac } from 'node:crypto';

const DAYS = 400, CROWD = 5000; // days kept; people counted in one place in a day, more is somebody's joke
const two = n => String(n).padStart(2, '0');
export const dayOf = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; // by the clock of the server: set TZ to your own

export function createVisits(file, clock = () => new Date()) {
  let days = {}, today = { day: '', salt: '', places: {} }, dirty = false; // places: {id: {friends: Set, guests: Set, hours: {hour: Set}}}
  const fresh = () => ({ friends: new Set(), guests: new Set(), hours: {} });
  try {
    const v = JSON.parse(fs.readFileSync(file, 'utf8')); days = v.days ?? {};
    if (v.today?.day === dayOf(clock())) today = { ...v.today, places: Object.fromEntries(Object.entries(v.today.places).map(([k, p]) => [k, { friends: new Set(p.friends), guests: new Set(p.guests), hours: Object.fromEntries(Object.entries(p.hours).map(([h, l]) => [h, new Set(l)])) }])) };
  } catch (e) { if (e.code !== 'ENOENT') console.error('The visits could not be read, counting starts anew.', e.message); }
  const roll = () => {
    const day = dayOf(clock()); if (today.day === day) return;
    today = { day, salt: randomBytes(16).toString('hex'), places: {} }; dirty = true;
    for (const d of Object.keys(days).sort().slice(0, -DAYS)) delete days[d];
  };
  const print = s => createHmac('sha256', today.salt).update(s).digest('base64url').slice(0, 12);
  /* somebody is in the place now. from: address and browser, member: the id of a friend with a window here, if any */
  const mark = (place, from, member) => {
    roll(); const p = today.places[place] ??= fresh(), hour = p.hours[clock().getHours()] ??= new Set(), g = 'g' + print(from), k = member ? 'f' + print(member) : g, set = member ? p.friends : p.guests;
    if (hour.has(k) || (!set.has(k) && p.friends.size + p.guests.size >= CROWD)) return;
    set.add(k); hour.add(k);
    // a newcomer who takes a window is the same person as the guest a minute ago
    if (member && p.guests.delete(g)) for (const h of Object.values(p.hours)) if (h.delete(g)) h.add(k);
    (days[today.day] ??= {})[place] = { friends: p.friends.size, guests: p.guests.size, hours: Array.from({ length: 24 }, (_, h) => p.hours[h]?.size ?? 0) }; dirty = true;
  };
  const save = () => {
    roll(); if (!dirty) return;
    try {
      const places = Object.fromEntries(Object.entries(today.places).map(([k, p]) => [k, { friends: [...p.friends], guests: [...p.guests], hours: Object.fromEntries(Object.entries(p.hours).map(([h, s]) => [h, [...s]])) }]));
      fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file + '.tmp', JSON.stringify({ days, today: { ...today, places } }), { mode: 0o600 }); fs.renameSync(file + '.tmp', file); dirty = false;
    } catch (e) { console.error('The visits could not be saved.', e.message); }
  };
  return { mark, save, days: () => { roll(); return days; }, today: () => { roll(); return today.day; } };
}
