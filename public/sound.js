// Town sounds. The street is synthesised in the browser; the café and the fireplace use real recordings (sounds/SOURCES.md), loaded at the first visit. A scene tells what is happening; this file knows how it sounds.
// townSound(ctx) works on any audio context, so tests can render it offline.
window.townSound = (ctx, load = name => fetch(`${window.BASE ?? '/'}sounds/${name}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })) => {
  const rate = ctx.sampleRate, gain = (v, to) => { const n = (to?.context ?? ctx).createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
  const filter = (type, f, q, to) => { const n = to.context.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const panner = (p, to) => { const n = ctx.createStereoPanner(); n.pan.value = p; n.connect(to); return n; };
  /* noise loops, long enough not to be heard as loops */
  const noise = (sec, kind) => {
    const n = Math.floor(sec * rate), b = ctx.createBuffer(1, n, rate), d = b.getChannelData(0); let lo = 0, a = 0, c = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (kind === 'brown') { lo = (lo + .02 * w) / 1.02; d[i] = lo * 3.2; } else if (kind === 'pink') { a = .99 * a + .06 * w; c = .9 * c + .12 * w; d[i] = (a + c + w * .12) * .8; } else d[i] = w; }
    const k = Math.floor(rate * .25); for (let i = 0; i < k; i++) { const t = i / k; d[i] = d[i] * Math.sqrt(t) + d[n - k + i] * Math.sqrt(1 - t); }
    b.end = (n - k) / rate; return b;
  };
  const white = noise(2, 'white'), pink = noise(7.3, 'pink'), brown = noise(9.1, 'brown');
  /* output: master volume, then a soft limiter */
  const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 6; limit.connect(ctx.destination);
  const master = gain(0, limit);
  /* everything outdoors goes through a window pane when we listen from a room */
  const pane = filter('lowpass', 15000, .3, master), outside = gain(1, pane);
  const air = gain(1, outside), streetTone = filter('lowpass', 9000, .3, outside), street = gain(1, streetTone);
  const space = (sec, dull) => { const e = ctx.createConvolver(), n = Math.floor(rate * sec), b = ctx.createBuffer(2, n, rate); for (const ch of [0, 1]) { const d = b.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { l += (Math.random() * 2 - 1 - l) * dull; d[i] = l * Math.pow(1 - i / n, 3.2); } } e.buffer = b; return e; };
  const echo = space(2.4, .35), far = gain(.5, outside); echo.connect(far);
  const tower = gain(1, air), towerFar = gain(1, echo), indoors = gain(0, master); // the church clock and its organ: the window glass takes a little less of them than of the street
  const loop = (buf, type, f, q, to) => { const p = panner(0, to), g = gain(0, p), fl = filter(type, f, q, g), s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.loopEnd = buf.end; s.connect(fl); s.start(0, Math.random() * 1.5); return { g: g.gain, f: fl.frequency, p: p.pan }; };
  const wind = loop(brown, 'bandpass', 380, .6, air), gust = loop(pink, 'bandpass', 820, 2.4, air), hush = loop(pink, 'lowpass', 1500, .2, air);
  const road = loop(brown, 'lowpass', 420, .4, street), wet = loop(pink, 'bandpass', 1500, .6, street), rails = loop(brown, 'bandpass', 170, .9, street);
  const hum = ctx.createOscillator(), humG = gain(0, panner(0, street)), humF = filter('lowpass', 420, .5, humG); hum.type = 'triangle'; hum.frequency.value = 90; hum.connect(humF); hum.start();
  let due = 0; // when state() speaks of a moment a little ahead, its changes land there
  /* a level that stays the same is not sent again (only every five seconds, to be safe): each call leaves an event behind.
     Back from a hidden tab, what was planned ahead is dropped */
  const sent = new Map();
  const ease = (p, v, k = .25) => {
    const t = Math.max(due, ctx.currentTime), o = sent.get(p);
    if (o && t < o.t) p.cancelScheduledValues(t); else if (o && t - o.t < 5 && Math.abs(v - o.v) <= Math.abs(o.v) * .004 + 1e-5) return;
    sent.set(p, { v, t }); p.setTargetAtTime(v, t, k);
  };

  /* ---------- single sounds ---------- */
  const env = (g, t, peak, up, down) => { g.setValueAtTime(0, t); g.linearRampToValueAtTime(peak, t + up); g.exponentialRampToValueAtTime(Math.max(peak * .001, 1e-6), t + up + down); };
  const tone = (t, f, peak, down, to, type = 'sine', up = .004) => { const o = ctx.createOscillator(), g = gain(0, to); o.type = type; o.frequency.value = f; env(g.gain, t, peak, up, down); o.connect(g); o.start(t); o.stop(t + up + down + .05); return o; };
  const burst = (t, type, f, q, peak, up, down, to) => { const s = to.context.createBufferSource(), g = gain(0, to), fl = filter(type, f, q, g); s.buffer = white; s.loop = true; env(g.gain, t, peak, up, down); s.connect(fl); s.start(t, Math.random() * 1.2, up + down + .05); };
  const hold = (g, t, peak, up, len, down) => { g.setValueAtTime(0, t); g.linearRampToValueAtTime(peak, t + up); g.setValueAtTime(peak, t + len); g.linearRampToValueAtTime(0, t + len + down); };
  const rnd = (a, b) => a + Math.random() * (b - a);
  /* a boot in dry snow: a low press and a few grains of crunch. Two dozen steps a second would build hundreds of audio nodes,
     so sixteen different ones are worked out once and played from the recording */
  const crunch = (t, v, to) => { const k = rnd(.85, 1.15); burst(t, 'lowpass', 260 * k, .5, v * .8, .012, .09, to); for (let i = 0; i < 5; i++) burst(t + .008 + i * rnd(.012, .022), 'bandpass', rnd(1500, 3300) * k, 1.2, v * rnd(.35, .8), .002, .028, to); };
  const BOOTS = 16; let boots = null;
  { const o = new OfflineAudioContext(1, Math.ceil(BOOTS * .3 * rate), rate); for (let i = 0; i < BOOTS; i++) crunch(i * .3 + .001, 1, o.destination); o.startRendering().then(b => { boots = b; }).catch(() => {}); }
  /* the listener's own mixer: how loud each kind of sound is, 1 = as painted. The names are those of KINDS in bar.js */
  const level = {}, lv = k => level[k] ?? 1, OF = { step: 'steps', joint: 'tram', doors: 'tram', chuff: 'train', whistle: 'train', shop: 'bells', jingle: 'bells', robin: 'birds', crackle: 'fires', shovel: 'work', snowball: 'work' };
  const HIT = {
    step(t, v, to) {
      if (!boots) return crunch(t, v, to);
      const s = ctx.createBufferSource(); s.buffer = boots; s.playbackRate.value = rnd(.94, 1.07); s.connect(gain(v, to)); s.start(t, Math.floor(Math.random() * BOOTS) * .3, .29);
    },
    crackle(t, v, to) { burst(t, 'bandpass', rnd(1100, 3600), 2.5, v * rnd(.3, 1), .001, rnd(.006, .03), to); },
    joint(t, v, to) { for (const d of [0, .11]) { burst(t + d, 'bandpass', 240, 1.4, v, .003, .07, to); burst(t + d, 'bandpass', 1150, 3, v * .25, .001, .03, to); } },
    doors(t, v, to) { burst(t, 'highpass', 2600, .4, v, .05, .5, to); burst(t + .55, 'lowpass', 300, .6, v * .9, .005, .1, to); },
    shop(t, v, to) { for (const [d, f] of [[0, 2093], [.13, 2637]]) { tone(t + d, f, v, .7, to); tone(t + d, f * 2.76, v * .22, .25, to); } },
    chuff(t, v, to) { burst(t, 'bandpass', 520, .7, v, .03, .17, to); },
    whistle(t, v, to) { for (const f of [523, 659, 784]) { const o = tone(t, f, v, 1.5, to, 'triangle', .12); o.frequency.setValueAtTime(f * .97, t); o.frequency.linearRampToValueAtTime(f, t + .16); o.frequency.linearRampToValueAtTime(f * .95, t + 1.5); } burst(t, 'bandpass', 1400, 1, v * .3, .1, 1.1, to); },
    church(t, v, to) { for (const [m, a, l] of [[.5, .5, 5], [1, 1, 3.8], [1.19, .55, 2.8], [1.5, .35, 2.2], [2, .5, 1.9], [2.74, .2, 1]]) tone(t, 294 * m, v * a, l, to, 'sine', .006); },
    jingle(t, v, to) { for (let i = 0; i < 3; i++) tone(t + rnd(0, .05), rnd(4200, 6800), v * rnd(.4, 1), rnd(.06, .16), to); },
    snowball(t, v, to) { burst(t, 'lowpass', 700, .5, v, .004, .12, to); },
  };
  /* ---------- rooms: recordings ---------- */
  const TAPE = {}, ROOM = { cafe: { tapes: ['cafe', 'grinder', 'brew', 'steam', 'cup1', 'cup2', 'cup3'], street: .3 }, fire: { tapes: ['fire'], street: .3 },
    /* open: outdoors, so the street stays clear. pieces play one after another, each fetched when its turn comes and forgotten afterwards */
    square: { tapes: ['square'], open: true },
    /* the inn on the plain */
    tavern: { tapes: ['castle/tavern'] },
    /* the pines above the lake of the castle, a stream under the ice; the village is far behind the trees */
    forest: { tapes: ['castle/pines', 'castle/creek', 'castle/owl'], open: true, street: .12 },
    church: { tapes: ['nave'], pieces: ['bach1', 'bach2', 'bach3'], gap: [7, 14], loud: 'organ' },
    music: { tapes: ['winding'], pieces: ['danube', 'barcarolle', 'ohio'], gap: [5, 9], loud: 'music' },
    /* Old Tbilisi */
    baths: { tapes: ['bath'] }, bakery: { tapes: ['oven', 'fire'], street: .3 },
    choir: { tapes: ['nave'], pieces: ['choir1', 'choir2'], gap: [9, 18], loud: 'choir' },
    wine: { tapes: ['cafe', 'clink', 'pour'], pieces: ['feast'], gap: [25, 50], loud: 'feast', street: .2 },
    yard: { tapes: ['winding'], pieces: ['mraval', 'netavi', 'shen'], gap: [6, 12], loud: 'folk', open: true } };
  for (const r of Object.values(ROOM)) Object.assign(r, { out: gain(0, master), loops: [], left: 0, opened: null, ready: false, retryAt: 0 });
  let nextCup = 0, nextCoffee = 0, nextToast = 0, nextBird = 0;
  const play = (b, t, v, to, { from = 0, sec = b.duration - from, up = .02, down = .3, speed = 1 } = {}) => { const s = ctx.createBufferSource(), g = gain(0, to); s.buffer = b; s.playbackRate.value = speed; const len = sec / speed; hold(g.gain, t, v, up, Math.max(up, len - down), down); s.connect(g); s.start(t, from, sec); };
  /* recordings of the street, fetched when they are first wanted */
  const asked = {}, tape = n => asked[n] ??= load(n).then(d => ctx.decodeAudioData(d)).then(b => (TAPE[n] = b)).catch(e => { setTimeout(() => delete asked[n], 15000); throw e; });
  const cut = (n, starts, sec) => (t, v, to) => { if (!TAPE[n]) return void tape(n).catch(() => {}); play(TAPE[n], t, v, to, { from: starts[Math.floor(Math.random() * starts.length)], sec, up: .01, down: .1, speed: rnd(.95, 1.04) }); };
  HIT.shovel = cut('shovel', [0, 1.3, 2.55, 3.8], 1.1);
  HIT.robin = cut('robin', [0, 2.75, 8.25, 11.2, 13.95, 16.7, 19.45, 22.4], 2.6);
  /* somebody plays behind a window: heard through the glass, from second `from` of the piece */
  const homes = gain(1, air); let homesTill = 0;
  const tune = async (name, pan, from = 0, most = Infinity) => { const t0 = ctx.currentTime, b = TAPE[name] ?? await tape(name), t = ctx.currentTime + .05; from += t - t0; if (from > b.duration - 2) return; const sec = Math.min(most, b.duration - from); play(b, t, name.startsWith('violin') ? LOUD.violin : LOUD.tune, filter('lowpass', 1900, .3, panner(Math.max(-1, Math.min(1, pan)), homes)), { from, sec, up: from > .3 ? .8 : .05, down: .8 }); homesTill = t + sec; };
  /* the end of a recording fades into its beginning. An mp3 has a little silence at both ends, and not every browser cuts it off */
  const ring = b => {
    const c = b.getChannelData(0), quiet = i => Math.abs(c[i]) < 1e-4; let from = 0, to = b.length; while (from < to && quiet(from)) from++; while (to > from && quiet(to - 1)) to--;
    const n = to - from, k = Math.floor(b.sampleRate * 3), loop = ctx.createBuffer(2, n - k, b.sampleRate);
    for (const ch of [0, 1]) { const d = b.getChannelData(ch % b.numberOfChannels).subarray(from, to), o = loop.getChannelData(ch); o.set(d.subarray(0, n - k)); for (let i = 0; i < k; i++) { const t = i / k; o[i] = d[i] * Math.sqrt(t) + d[n - k + i] * Math.sqrt(1 - t); } }
    return loop;
  };
  /* loops of a room stop some seconds after we have left it and go on from the same place when we return */
  let entered = null;
  const spin = q => { const s = q.s = ctx.createBufferSource(); s.buffer = q.loop; s.loop = true; s.playbackRate.value = q.speed; s.connect(q.to); s.start(0, q.pos); q.since = ctx.currentTime; };
  const halt = q => { q.pos = (q.pos + (ctx.currentTime - q.since) * q.speed) % q.loop.duration; q.s.stop(); q.s.disconnect(); q.s = null; };
  const turn = (loop, to, speed, at) => { const q = { loop, to, speed, pos: loop.duration * at }; entered.loops.push(q); spin(q); };
  ROOM.cafe.enter = () => {
    /* the same room twice, far apart in time, sides swapped and a little lower: a fuller hall whose words cannot be followed */
    const loop = ring(TAPE.cafe), tone = filter('lowpass', 5200, .3, ROOM.cafe.out), swap = ctx.createChannelMerger(2), split = ctx.createChannelSplitter(2); split.connect(swap, 0, 1); split.connect(swap, 1, 0); swap.connect(gain(LOUD.room * .7, tone));
    turn(loop, gain(LOUD.room, tone), 1, .1); turn(loop, split, .93, .55); nextCoffee = ctx.currentTime + rnd(5, 10);
  };
  /* a log may snap forty times louder than the fire burns: round such peaks off, so nobody jumps */
  const soften = (b, top) => { for (const ch of [0, 1]) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = top * Math.tanh(d[i] / top); } return b; };
  /* the same fire twice, half a round apart and a little slower: when one of them falls silent for a second the other still crackles, and the round is not heard */
  ROOM.fire.enter = () => { const loop = soften(ring(TAPE.fire), .1), to = gain(LOUD.fire * .71, ROOM.fire.out), at = Math.random() * .45; turn(loop, to, 1, at); turn(loop, to, .92, at + .5); };
  ROOM.tavern.enter = () => turn(ring(TAPE['castle/tavern']), gain(LOUD.tavern, ROOM.tavern.out), 1, Math.random() * .9);
  ROOM.forest.enter = () => { turn(ring(TAPE['castle/pines']), gain(LOUD.pines, ROOM.forest.out), 1, Math.random() * .9); turn(ring(TAPE['castle/creek']), gain(LOUD.creek, ROOM.forest.out), 1, Math.random() * .9); nextBird = ctx.currentTime + rnd(6, 14); };
  ROOM.square.enter = () => turn(ring(TAPE.square), gain(LOUD.square, ROOM.square.out), 1, Math.random() * .9);
  /* the hush of the nave after the music has stopped goes on under everything */
  for (const r of [ROOM.church, ROOM.choir]) r.enter = () => turn(ring(TAPE.nave), gain(LOUD.nave, r.out), 1, 0);
  ROOM.baths.enter = () => { turn(ring(TAPE.bath), gain(LOUD.bath, ROOM.baths.out), 1, Math.random() * .9); delete TAPE.bath; };
  ROOM.bakery.enter = () => { turn(ring(TAPE.oven), gain(LOUD.oven, ROOM.bakery.out), 1, Math.random() * .9); turn(soften(ring(TAPE.fire), .1), gain(LOUD.fire * .6, ROOM.bakery.out), .9, Math.random() * .9); delete TAPE.oven; };
  /* low voices under the vault, too dull to make out a word */
  ROOM.wine.enter = () => turn(ring(TAPE.cafe), filter('lowpass', 900, .3, gain(LOUD.vault, ROOM.wine.out)), .9, Math.random() * .9);
  ROOM.music.enter = () => turn(ring(TAPE.winding), gain(LOUD.winding, ROOM.music.out), 1, 0);
  ROOM.yard.enter = () => turn(ring(TAPE.winding), gain(LOUD.winding * .6, ROOM.yard.out), 1, 0);
  /* starts the next piece of a room; if it cannot be fetched, tries again a little later */
  const perform = r => {
    const piece = r.pieces[r.turn = ((r.turn ?? -1) + 1) % r.pieces.length]; r.next = Infinity;
    return load(piece).then(d => ctx.decodeAudioData(d)).then(b => { const t = ctx.currentTime + .6; play(b, t, LOUD[r.loud], r.out, { up: .05, down: .2 }); r.next = t + b.duration + rnd(...r.gap); r.now = { piece, until: t + b.duration }; }).catch(() => { r.turn--; r.next = ctx.currentTime + 15; });
  };
  /* resolves when the room can be heard; after a failure the next visit tries again */
  const open = name => { const r = ROOM[name]; return r.opened ??= Promise.all(r.tapes.map(n => load(n).then(d => ctx.decodeAudioData(d)).then(b => { TAPE[n] = b; }))).then(() => { entered = r; r.enter(); r.ready = true; }).catch(e => { r.opened = null; r.retryAt = ctx.currentTime + 15; throw e; }); };
  /* single sounds of the café and of the wine cellar */
  const TABLE = { clink: 'wine', pour: 'wine' }, INSIDE = {
    clink(t, v, to) { play(TAPE.clink, t, v, to, { up: .002, speed: rnd(.92, 1.08) }); },
    pour(t, v, to) { play(TAPE.pour, t, v, to, { up: .1, down: .4, speed: rnd(.95, 1.05) }); },
    cup(t, v, to) { play(TAPE['cup' + (1 + Math.floor(Math.random() * 3))], t, v, to, { up: .003, speed: rnd(.92, 1.1) }); },
    grinder(t, v, to) { const from = rnd(0, 1); play(TAPE.grinder, t, v, to, { from, sec: rnd(3, 3.8), up: .06, down: .15 }); },
    brew(t, v, to) { play(TAPE.brew, t, v, to, { up: .4, down: 1 }); },
    steam(t, v, to) { play(TAPE.steam, t, v, to, { up: .03, down: .25, speed: rnd(.94, 1.04) }); },
  };
  const coffee = t => { hit('grinder', .3, 1, t); hit('cup', .3, .8, t + 4.6); hit('brew', .35, 1, t + 6); if (Math.random() < .7) hit('steam', .35, 1, t + 23); hit('cup', .35, 1, t + 28); };
  /* one sound; pan -1..1, v is loudness 0..1, t a time on the audio clock */
  const hit = (name, pan = 0, v = 1, t = ctx.currentTime + .005) => {
    const high = AWAY[name] > .5, inside = name in INSIDE, room = ROOM[TABLE[name] ?? 'cafe'], p = panner(Math.max(-1, Math.min(1, pan)), inside ? room.out : name === 'church' ? tower : high ? air : street);
    if (inside) { if (room.ready) INSIDE[name](t, v * LOUD[name], p); return; }
    if (OF[name]) { v *= lv(OF[name]); if (v < .001) return; }
    if (AWAY[name]) { const s = gain(AWAY[name], name === 'church' ? towerFar : echo); p.connect(s); }
    HIT[name](t, v * LOUD[name], p);
  };
  /* the church clock: a line of a hymn first, if wanted, then the strokes of the hour; it begins in `wait` seconds */
  let hymn = null;
  const clock = async (strokes, tune, pan = 0, v = 1, wait = 0) => {
    const start = ctx.currentTime + wait + .1; let t = start;
    if (tune) try {
      hymn ??= await ctx.decodeAudioData(await load('hymn')); t = Math.max(start, ctx.currentTime + .1);
      const p = panner(Math.max(-1, Math.min(1, pan)), tower), dull = filter('lowpass', 3200, .3, p); p.connect(gain(.6, towerFar)); dull.connect(indoors); play(hymn, t, v * LOUD.hymn, dull, { up: .05, down: .6 }); t += hymn.duration + .4;
    } catch { /* the bell strikes without it */ }
    for (let i = 0; i < strokes; i++) hit('church', pan, v, t + i * 2.6);
  };
  /* a taste of one kind of sound, for the mixer: many of them are rare. Wind, traffic and places are heard all the time and need none */
  const several = (name, n, gap, v = .75, from = .05) => { for (let i = 0; i < n; i++) hit(name, 0, v, ctx.currentTime + from + i * gap); };
  const TASTE = {
    steps: () => several('step', 5, .5, .6), tram: () => { several('joint', 2, .7); several('doors', 1, 0, 1, 1.5); }, train: () => { several('whistle', 1, 0, .9); several('chuff', 6, .26, .8, 1.6); },
    clock: () => several('church', 1, 0, .96), bells: () => { several('shop', 1, 0, 1); several('jingle', 8, .12, .5, 1); }, fires: () => several('crackle', 9, .13, 1),
    birds: () => tape('robin').then(() => several('robin', 1, 0, .8)), work: () => tape('shovel').then(() => { several('shovel', 1, 0, 1); several('snowball', 1, 0, .7, 1.5); }),
    homes: () => { if (ctx.currentTime > homesTill) return tune('piano1', 0, 2, 6); },
  };
  let tasted = 0;
  const taste = k => { if (!TASTE[k] || lv(k) < .001 || ctx.currentTime < tasted) return; tasted = ctx.currentTime + 1.2; Promise.resolve(TASTE[k]()).catch(() => {}); };
  const AWAY = { robin: .35, church: 1, whistle: 1, chuff: .7, jingle: .8, shop: .2 }; // how much of it comes back from the hills
  return {
    ctx, master,
    /* cubed: an even step on the slider is an even step to the ear */
    volume(v, k = .12) { ease(master.gain, 1.1 * v ** 3, k); },
    hit, coffee, open, clock, tune, taste,
    /* {kind: loudness}; long sounds follow at the next state() */
    mix(o) { Object.assign(level, o); },
    /* the name of the piece that plays now, if any */
    playing(name) { const p = ROOM[name]?.now; return p && ctx.currentTime < p.until ? p.piece : null; },
    /* slow state of the town, a few times a second */
    state({ wind: w = 0, snow = 0, high = 0, road: [r, rp] = [0, 0], tram: [tr, tp, sp] = [0, 0, 0], place = 'town', dark = true, at = 0 }) {
      const now = Math.max(at, ctx.currentTime); due = now;
      const here = ROOM[place], seated = !!here?.ready; // without its recordings a room is not there: stay on the street
      if (here && !here.opened && now >= here.retryAt) open(place).catch(() => {});
      if (seated && place === 'cafe') {
        if (now > nextCup) { if (nextCup) hit('cup', rnd(-.8, .8), rnd(.3, 1)); nextCup = now + rnd(5, 20); }
        if (now > nextCoffee) { coffee(now + .05); nextCoffee = now + rnd(50, 100); }
      }
      /* a glass is filled now and then, and soon after they drink to something */
      if (seated && place === 'wine' && now > nextToast) { if (nextToast) { const x = rnd(-.6, .6); if (Math.random() < .5) hit('pour', x, rnd(.6, 1), now); hit('clink', x, rnd(.5, 1), now + rnd(5, 9)); } nextToast = now + rnd(14, 34); }
      /* an owl when it is dark, a robin by day */
      if (seated && place === 'forest' && now > nextBird) { if (dark) { const [from, sec] = [[0, 2], [2, 2.4], [4.4, 3]][Math.floor(Math.random() * 3)]; play(TAPE['castle/owl'], now, rnd(.2, .45), panner(rnd(-.7, .7), ROOM.forest.out), { from, sec }); } else tape('robin').then(() => play(TAPE.robin, ctx.currentTime, rnd(.15, .35), panner(rnd(-.7, .7), ROOM.forest.out), { from: [0, 2.75, 8.25, 11.2][Math.floor(Math.random() * 4)], sec: 2.6 })).catch(() => {}); nextBird = now + rnd(16, 45); }
      if (seated && here.pieces && now >= (here.next ?? 0)) perform(here);
      for (const r of Object.values(ROOM)) {
        const on = r === here && seated; ease(r.out.gain, on ? lv('place') : 0, .4);
        if (on) { r.left = 0; for (const q of r.loops) if (!q.s) spin(q); } else if (r.loops.length) { r.left ||= now; if (now - r.left > 8) for (const q of r.loops) if (q.s) halt(q); }
      }
      const shut = seated && !here.open; ease(outside.gain, shut ? here.street ?? .12 : seated ? here.street ?? .7 : 1, .5); ease(pane.frequency, shut ? 520 : 15000, .4);
      for (const g of [tower, towerFar]) ease(g.gain, (shut ? 1.2 : 1) * lv('clock'), .3);
      ease(homes.gain, lv('homes'), .2); ease(indoors.gain, shut ? .2 * lv('clock') : 0, .5); // the window pane would swallow the melody of the organ, so in a closed room some of it comes in directly
      const W = lv('wind'), R = lv('road'), Q = lv('tram');
      ease(wind.g, W * (.14 + .2 * w + .1 * high), .8); ease(wind.f, 300 + 260 * w, 1.2); ease(gust.g, W * (.01 + .1 * w * w), .9); ease(gust.f, 620 + 520 * w, 1.5); ease(hush.g, W * (.014 + .026 * snow), 1);
      ease(streetTone.frequency, 9000 - 6800 * high, .4); ease(street.gain, 1 - .55 * high, .4);
      ease(road.g, R * .13 * r); ease(road.p, rp); ease(wet.g, R * .03 * r); ease(wet.p, rp); ease(rails.g, Q * .24 * tr); ease(rails.p, tp); ease(humG.gain, Q * .012 * tr); ease(hum.frequency, 62 + 74 * sp, .3); due = 0;
    },
  };
};
const LOUD = { tune: .3, violin: .2, shovel: .24, robin: .5, step: .2, crackle: .11, joint: .2, doors: .035, shop: .028, chuff: .14, whistle: .028, jingle: .022, snowball: .16, room: .35, fire: 3.4, cup: .3, grinder: .3, brew: .4, steam: .4, square: 1, tavern: .4, pines: .5, creek: .16, church: .19, hymn: .7, nave: .8, organ: 1, music: 1, winding: .5, bath: .5, oven: .55, choir: .9, feast: .7, folk: .9, vault: 1, clink: .6, pour: .9 };
