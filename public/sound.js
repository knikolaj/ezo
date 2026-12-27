// Town sounds, synthesised in the browser: no audio files. A scene tells what is happening; this file knows how it sounds.
// townSound(ctx) works on any audio context, so tests can render it offline.
window.townSound = ctx => {
  const rate = ctx.sampleRate, gain = (v, to) => { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
  const filter = (type, f, q, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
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
  const master = gain(0, limit), air = gain(1, master), streetTone = filter('lowpass', 9000, .3, master), street = gain(1, streetTone);
  const echo = ctx.createConvolver(); { const n = Math.floor(rate * 2.4), b = ctx.createBuffer(2, n, rate); for (const ch of [0, 1]) { const d = b.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { l += (Math.random() * 2 - 1 - l) * .35; d[i] = l * Math.pow(1 - i / n, 3.2); } } echo.buffer = b; }
  const far = gain(.5, master); echo.connect(far);
  const loop = (buf, type, f, q, to) => { const p = panner(0, to), g = gain(0, p), fl = filter(type, f, q, g), s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.loopEnd = buf.end; s.connect(fl); s.start(0, Math.random() * 1.5); return { g: g.gain, f: fl.frequency, p: p.pan }; };
  const wind = loop(brown, 'bandpass', 380, .6, air), gust = loop(pink, 'bandpass', 820, 2.4, air), hush = loop(pink, 'lowpass', 1500, .2, air);
  const road = loop(brown, 'lowpass', 420, .4, street), wet = loop(pink, 'bandpass', 1500, .6, street), rails = loop(brown, 'bandpass', 170, .9, street);
  const hum = ctx.createOscillator(), humG = gain(0, panner(0, street)), humF = filter('lowpass', 420, .5, humG); hum.type = 'triangle'; hum.frequency.value = 90; hum.connect(humF); hum.start();
  const ease = (p, v, k = .25) => p.setTargetAtTime(v, ctx.currentTime, k);

  /* ---------- single sounds ---------- */
  const env = (g, t, peak, up, down) => { g.setValueAtTime(0, t); g.linearRampToValueAtTime(peak, t + up); g.exponentialRampToValueAtTime(Math.max(peak * .001, 1e-6), t + up + down); };
  const tone = (t, f, peak, down, to, type = 'sine', up = .004) => { const o = ctx.createOscillator(), g = gain(0, to); o.type = type; o.frequency.value = f; env(g.gain, t, peak, up, down); o.connect(g); o.start(t); o.stop(t + up + down + .05); return o; };
  const burst = (t, type, f, q, peak, up, down, to) => { const s = ctx.createBufferSource(), g = gain(0, to), fl = filter(type, f, q, g); s.buffer = white; env(g.gain, t, peak, up, down); s.connect(fl); s.start(t, Math.random() * 1.2, up + down + .05); };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const HIT = {
    /* a boot in dry snow: a low press and a few grains of crunch */
    step(t, v, to) { const k = rnd(.85, 1.15); burst(t, 'lowpass', 260 * k, .5, v * .8, .012, .09, to); for (let i = 0; i < 5; i++) burst(t + .008 + i * rnd(.012, .022), 'bandpass', rnd(1500, 3300) * k, 1.2, v * rnd(.35, .8), .002, .028, to); },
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
  const AWAY = { church: 1, whistle: 1, chuff: .7, jingle: .8, shop: .2 }; // how much of it comes back from the hills
  return {
    ctx, master,
    /* cubed: an even step on the slider is an even step to the ear */
    volume(v, k = .12) { ease(master.gain, 1.1 * v ** 3, k); },
    /* one sound; pan -1..1, v is loudness 0..1, t a time on the audio clock */
    hit(name, pan = 0, v = 1, t = ctx.currentTime + .005) { const high = AWAY[name] > .5, p = panner(Math.max(-1, Math.min(1, pan)), high ? air : street); if (AWAY[name]) { const s = gain(AWAY[name], echo); p.connect(s); } HIT[name](t, v * LOUD[name], p); },
    /* slow state of the town, a few times a second */
    state({ wind: w = 0, snow = 0, high = 0, road: [r, rp] = [0, 0], tram: [tr, tp, sp] = [0, 0, 0] }) {
      ease(wind.g, .14 + .2 * w + .1 * high, .8); ease(wind.f, 300 + 260 * w, 1.2); ease(gust.g, .01 + .1 * w * w, .9); ease(gust.f, 620 + 520 * w, 1.5); ease(hush.g, .014 + .026 * snow, 1);
      ease(streetTone.frequency, 9000 - 6800 * high, .4); ease(street.gain, 1 - .55 * high, .4);
      ease(road.g, .13 * r); ease(road.p, rp); ease(wet.g, .03 * r); ease(wet.p, rp); ease(rails.g, .24 * tr); ease(rails.p, tp); ease(humG.gain, .012 * tr); ease(hum.frequency, 62 + 74 * sp, .3);
    },
  };
};
const LOUD = { step: .2, crackle: .11, joint: .2, doors: .035, shop: .028, chuff: .14, whistle: .028, church: .055, jingle: .022, snowball: .16 };
