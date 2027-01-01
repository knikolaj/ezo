// Once a day: takes the numbers of /stats from a running Ezo (STATS=1) and puts them as charts into a folder of notes, for example an Obsidian vault.
// ADMIN_KEY=… EZO_URL=https://… ACTIVITY_OUT=/path/to/folder [ACTIVITY_LANG=ru] node scripts/activity.js
// It writes "Ezo Activity.md" once and later changes only its two dates, so the text of the page is yours. Days stay in _Ezo-data/ezo-daily.csv, also after the server forgets them.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';

const PAGE = 'Ezo Activity.md', CHARTS = '_Ezo-charts', DATA = '_Ezo-data', FILE = 'ezo-daily.csv';
const HEAD = ['day', 'place', 'open', 'friends', 'guests', ...Array.from({ length: 24 }, (_, h) => 'h' + String(h).padStart(2, '0'))];
const INK = '#8A8F98', BLUE = '#4F86E6', AMBER = '#D28E05';
const TEXT = {
  en: {
    months: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec', comma: '.', empty: 'No visits yet', demo: 'open town', towns: 'friends’ towns', friends: 'friends', guests: 'guests', source: 'Source: /stats of the Ezo server, taken ',
    demoDaily: 'People in the open town by day', townsDaily: 'People in friends’ towns by day', weekly: 'People a day on average, by week', hours: 'People by hour, on average', week: 'week of ',
    page: ['People a day on average', 'Last 12 weeks. Nobody can be recognised the next day, so there is no number of different people in a week.', 'Last 30 days', 'The open town (/demo)', 'Friends’ towns', 'Friends have a window in the town, guests only look. Somebody who visits two towns counts twice.', 'When people come', 'People in each hour, on average over the last 30 days; by the clock of the server', 'One person is one address with one browser in one day.'],
  },
  ru: {
    months: 'янв фев мар апр мая июн июл авг сен окт ноя дек', comma: ',', empty: 'Заходов пока нет', demo: 'демо', towns: 'дворики', friends: 'друзья', guests: 'гости', source: 'Источник: /stats сервера Ezo, выгрузка ',
    demoDaily: 'Люди в демо по дням', townsDaily: 'Люди во двориках по дням', weekly: 'Людей в день в среднем, по неделям', hours: 'Люди по часам, в среднем', week: 'неделя с ',
    page: ['Людей в день в среднем', 'За последние 12 недель. На следующий день человека узнать нельзя, поэтому числа разных людей за неделю нет', 'За последние 30 дней', 'Демо', 'Дворики', 'У друзей есть своё окно, гости только смотрят. Кто зашёл в два дворика, посчитан дважды', 'Когда заходят', 'Сколько людей бывает в каждый час, в среднем за 30 дней; часы — по времени сервера', 'Один человек — это один адрес с одним браузером за один день.'],
  },
};
const DAY = 86400000, shift = (day, n) => new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10), monday = day => shift(day, -((new Date(day).getUTCDay() + 6) % 7));
const sum = l => l.reduce((a, b) => a + b, 0), esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

/* rows: {"day place": {day, place, open, friends, guests, hours}} */
export function readDays(text) {
  const rows = {}, [head, ...lines] = text.trim().split(/\r?\n/);
  if (head !== HEAD.join()) throw new Error(`${FILE} has other columns than expected, nothing was written`);
  for (const line of lines) {
    const c = line.split(','), n = c.slice(2).map(Number);
    if (c.length !== HEAD.length || !/^\d{4}-\d\d-\d\d$/.test(c[0]) || n.some(v => !Number.isInteger(v) || v < 0)) throw new Error(`${FILE} is damaged, nothing was written: ${line.slice(0, 60)}`);
    rows[c[0] + ' ' + c[1]] = { day: c[0], place: c[1], open: n[0], friends: n[1], guests: n[2], hours: n.slice(3) };
  }
  return rows;
}
export const daysText = rows => [HEAD.join(), ...Object.keys(rows).sort().map(k => { const r = rows[k]; return [r.day, r.place, r.open, r.friends, r.guests, ...r.hours].join(); })].join('\n') + '\n';

/* the server knows better, unless it lost a day it had counted */
export function merge(rows, answer) {
  const out = { ...rows }, open = new Set(answer.places.filter(p => p.open).map(p => p.id));
  for (const [day, places] of Object.entries(answer.days)) for (const [place, v] of Object.entries(places)) {
    const k = day + ' ' + place, old = out[k]; if (old && old.friends + old.guests > v.friends + v.guests) continue;
    out[k] = { day, place, open: old?.open || +open.has(place), friends: v.friends, guests: v.guests, hours: v.hours };
  }
  return out;
}

/* stacked bars; bars: [{name, tip, v: [value of each series]}] */
function chart(title, series, bars, t, every = 2) {
  const W = 900, H = 300, L = 50, R = 10, T = 46, B = 30, out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Inter, Segoe UI, sans-serif" font-size="12" role="img" aria-label="${esc(title)}">`, `<title>${esc(title)}</title>`];
  const most = Math.max(0, ...bars.map(b => sum(b.v))), num = v => String(+v.toFixed(v < 10 ? 1 : 0)).replace('.', t.comma), text = (x, y, s, more = '') => `<text x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" fill="${INK}" ${more}>${s}</text>`;
  if (!most) return [...out, text(W / 2, H / 2, esc(t.empty), 'text-anchor="middle" font-size="14"'), '</svg>'].join('\n') + '\n';
  const unit = 10 ** Math.floor(Math.log10(most / 4)), tick = Math.max(1, [1, 2, 2.5, 5, 10].map(k => k * unit).find(k => k * 4 >= most && (k >= 10 || k % 1 === 0)) ?? 10 * unit), y = v => H - B - (H - T - B) * v / (tick * 4), step = (W - L - R) / bars.length, w = step * .74;
  if (series.length > 1) { let x = L; for (const [name, colour] of series) { out.push(`<rect x="${x}" y="10" width="10" height="10" rx="2" fill="${colour}"/>`, text(x + 14, 19, esc(name))); x += 26 + 7.2 * name.length; } }
  for (let i = 0; i < 5; i++) out.push(`<line x1="${L}" x2="${W - R}" y1="${y(tick * i).toFixed(1)}" y2="${y(tick * i).toFixed(1)}" stroke="${INK}" stroke-opacity="${i ? .2 : .6}"/>`, text(L - 8, y(tick * i) + 4, num(tick * i), 'text-anchor="end"'));
  bars.forEach((b, i) => {
    const x = L + i * step + (step - w) / 2, all = sum(b.v), tip = `${b.tip ?? b.name} · ${series.map(([name], s) => `${name}: ${num(b.v[s])}`).join(' · ')}`; let from = 0;
    b.v.forEach((v, s) => { if (v <= 0) return; out.push(`<rect x="${x.toFixed(1)}" y="${y(from + v).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(.5, y(from) - y(from + v) - (from ? 2 : 0)).toFixed(1)}" fill="${series[s][1]}"><title>${esc(tip)}</title></rect>`); from += v; });
    if (all > 0) out.push(text(x + w / 2, y(all) - 4, num(all), 'text-anchor="middle" font-size="11"'));
    if ((bars.length - 1 - i) % every === 0) out.push(text(x + w / 2, H - 10, esc(b.name), 'text-anchor="middle"'));
  });
  return [...out, '</svg>'].join('\n') + '\n';
}

export function charts(rows, today, t) {
  const list = Object.values(rows), first = list.reduce((a, r) => r.day < a ? r.day : a, today), name = day => `${+day.slice(8)} ${t.months.split(' ')[+day.slice(5, 7) - 1]}`;
  const of = (day, open, what) => sum(list.filter(r => r.day === day && !!r.open === open).map(what)), people = r => r.friends + r.guests;
  const month = Array.from({ length: 30 }, (_, i) => shift(today, i - 29)).filter(d => d >= first);
  // today is not over yet: it takes part in an average only when there is nothing else
  const whole = days => { const d = days.filter(d => d >= first && d < today); return d.length ? d : days.filter(d => d === today); }, mean = (days, open, what) => sum(days.map(d => of(d, open, what))) / (days.length || 1);
  const weeks = Array.from({ length: 12 }, (_, i) => shift(monday(today), (i - 11) * 7)).filter(d => d >= monday(first)), both = [[t.demo, BLUE], [t.towns, AMBER]], past = whole(month);
  return {
    'ezo-weekly.svg': chart(t.weekly, both, weeks.map(d => { const days = whole(Array.from({ length: 7 }, (_, i) => shift(d, i))); return { name: name(d), tip: t.week + name(d), v: [mean(days, true, people), mean(days, false, people)] }; }), t, 1),
    'ezo-daily-demo.svg': chart(t.demoDaily, [[t.demo, BLUE]], month.map(d => ({ name: name(d), v: [of(d, true, people)] })), t, month.length > 12 ? 3 : 1),
    'ezo-daily-towns.svg': chart(t.townsDaily, [[t.friends, BLUE], [t.guests, AMBER]], month.map(d => ({ name: name(d), v: [of(d, false, r => r.friends), of(d, false, r => r.guests)] })), t, month.length > 12 ? 3 : 1),
    'ezo-hours.svg': chart(t.hours, both, Array.from({ length: 24 }, (_, h) => ({ name: String(h), tip: `${h}:00–${h}:59`, v: [mean(past, true, r => r.hours[h]), mean(past, false, r => r.hours[h])] })), t, 1),
  };
}

const page = (t, day, when) => { const [week, weekNote, month, demo, towns, townsNote, hours, hoursNote, who] = t.page; return `---\nupdated: ${day}\n---\n# ${week}\n${weekNote}\n\n![[ezo-weekly.svg]]\n\n# ${month}\n\n### ${demo}\n\n![[ezo-daily-demo.svg]]\n\n### ${towns}\n${townsNote}\n\n![[ezo-daily-towns.svg]]\n\n### ${hours}\n${hoursNote}\n\n![[ezo-hours.svg]]\n\n\n${who}\n\n${t.source}${when}.\n`; };
const dates = (text, t, day, when) => text.replace(/^---\r?\n[\s\S]*?\r?\n---/, m => m.replace(/^updated: [\d-]+/m, 'updated: ' + day)).replace(new RegExp(`^(${t.source.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')})[\\d-]+ [\\d:]+`, 'm'), (_, a) => a + when);

/* beside the file, then over it; a folder that is being synced may refuse the swap. seen: leave a page alone that changed meanwhile */
function put(file, text, seen) {
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text) return 0;
  const tmp = path.join(path.dirname(file), `.ezo-${process.pid}.tmp`);
  try {
    fs.writeFileSync(tmp, text); if (seen !== undefined && fs.statSync(file).mtimeMs !== seen) return 0;
    try { fs.renameSync(tmp, file); } catch (e) { if (seen !== undefined || !['EACCES', 'EPERM', 'EBUSY'].includes(e.code)) throw e; fs.copyFileSync(tmp, file); }
  } finally { fs.rmSync(tmp, { force: true }); }
  return 1;
}

export function build(out, answer, lang = 'en', now = new Date()) {
  const t = TEXT[lang] ?? TEXT.en, data = path.join(out, DATA, FILE), two = n => String(n).padStart(2, '0'), day = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`, when = `${day} ${two(now.getHours())}:${two(now.getMinutes())}`;
  const rows = merge(fs.existsSync(data) ? readDays(fs.readFileSync(data, 'utf8')) : {}, answer); // a damaged file stops us before anything is written
  const pictures = charts(rows, answer.today, t); let n = 0;
  for (const d of [DATA, CHARTS]) fs.mkdirSync(path.join(out, d), { recursive: true });
  n += put(data, daysText(rows)); for (const [f, svg] of Object.entries(pictures)) n += put(path.join(out, CHARTS, f), svg);
  const file = path.join(out, PAGE);
  if (!fs.existsSync(file)) return n + put(file, page(t, day, when));
  const seen = fs.statSync(file).mtimeMs; return n + put(file, dates(fs.readFileSync(file, 'utf8'), t, day, when), seen);
}

async function main({ EZO_URL, HOST_KEY, ADMIN_KEY, ACTIVITY_OUT, ACTIVITY_LANG }) {
  ADMIN_KEY ||= HOST_KEY; // its old name
  if (!EZO_URL || !ADMIN_KEY || !ACTIVITY_OUT) throw new Error('set EZO_URL, ADMIN_KEY and ACTIVITY_OUT');
  const url = new URL('/api/stats', EZO_URL); if (url.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(url.hostname)) throw new Error('EZO_URL must begin with https://, the admin key travels there');
  if (!fs.statSync(ACTIVITY_OUT, { throwIfNoEntry: false })?.isDirectory()) throw new Error('there is no folder ' + ACTIVITY_OUT);
  const r = await fetch(url, { method: 'POST', redirect: 'error', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: ADMIN_KEY }), signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`the server answered ${r.status}${r.status === 403 ? ': the admin key is not right' : r.status === 404 ? ': is STATS=1 set there?' : ''}`);
  console.log(`${build(ACTIVITY_OUT, await r.json(), ACTIVITY_LANG)} files written in ${ACTIVITY_OUT}`);
}
if (import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1] ?? '.')).href) main(process.env).catch(e => { console.error('activity:', e.message, e.cause?.code ?? ''); process.exitCode = 1; });
