// Soft chiptune synth. No audio files.
// Everything goes through a master gain + low-pass filter so nothing sounds harsh,
// every note has a short attack (no clicks), and each sound is rate-limited so
// rapid calls (painting, many reactions) don't machine-gun.
let ac = null;
let master = null;
const KEY = 'elementa.muted';
let muted = false;
try { muted = localStorage.getItem(KEY) === '1'; } catch (_) { /* storage unavailable */ }
const last = new Map();

function audio() {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return null; }
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 3200; lp.Q.value = 0.3;
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.55;
    master.connect(lp).connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

// returns false if this sound was played less than `ms` ago
function gate(key, ms) {
  if (muted) return false;
  const now = performance.now();
  if (now - (last.get(key) || 0) < ms) return false;
  last.set(key, now);
  return true;
}

function tone(freq, { dur = 0.08, type = 'triangle', vol = 0.05, when = 0, slideTo = null, attack = 0.006 } = {}) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + when;
  const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.03);
}

function noise({ dur = 0.25, vol = 0.04, when = 0, freq = 1200, q = 0.7, type = 'bandpass' } = {}) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + when;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate); const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master); src.start(t); src.stop(t + dur + 0.03);
}

const jitter = (f, amt = 0.04) => f * (1 + (Math.random() * 2 - 1) * amt);

export const sfx = {
  get muted() { return muted; },
  setMuted(m) {
    muted = m; if (master) master.gain.value = m ? 0 : 0.55;
    try { localStorage.setItem(KEY, m ? '1' : '0'); } catch (_) { /* storage unavailable */ }
  },

  blip(freq = 660) { if (gate('blip', 50)) tone(freq, { dur: 0.07, type: 'square', vol: 0.025 }); },
  click() { if (gate('click', 40)) tone(1100, { dur: 0.035, type: 'sine', vol: 0.04 }); },
  place() { if (gate('place', 90)) tone(jitter(420), { dur: 0.045, type: 'sine', vol: 0.045, slideTo: 300 }); },
  fizz() { if (gate('fizz', 450)) noise({ dur: 0.4, vol: 0.035, freq: 4200, q: 0.9 }); },
  pour() {
    if (!gate('pour', 600)) return;
    noise({ dur: 0.7, vol: 0.03, freq: 500, q: 0.6, type: 'lowpass' });
    tone(160, { dur: 0.6, vol: 0.03, slideTo: 90 });
  },
  boom() {
    if (!gate('boom', 350)) return;
    noise({ dur: 0.6, vol: 0.09, freq: 260, q: 0.5, type: 'lowpass' });
    tone(110, { dur: 0.45, type: 'sine', vol: 0.08, slideTo: 38, attack: 0.004 });
  },
  miss() {
    if (!gate('miss', 300)) return;
    tone(392, { dur: 0.14, vol: 0.05 });
    tone(294, { dur: 0.26, vol: 0.05, when: 0.13 });
  },
  unlock() {
    if (!gate('unlock', 800)) return;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, { dur: 0.16, type: 'square', vol: 0.03, when: i * 0.09 }));
    [523, 659, 784, 1047].forEach((f, i) => tone(f / 2, { dur: 0.16, vol: 0.035, when: i * 0.09 }));
    tone(1319, { dur: 0.5, vol: 0.04, when: 0.38 });
    tone(659, { dur: 0.5, vol: 0.035, when: 0.38 });
  },
  /** A steady tone that follows set(pitch in Hz, 0..1). Used to listen to waves. */
  voice() {
    const a = audio(); if (!a) return { set() {}, stop() {} };
    const o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; g.gain.value = 0; o.connect(g).connect(master); o.start();
    return { set(f, l) { const t = a.currentTime; if (f) o.frequency.setTargetAtTime(f, t, 0.05); g.gain.setTargetAtTime(Math.min(1, l) * 0.09, t, 0.05); }, stop() { g.gain.setTargetAtTime(0, a.currentTime, 0.04); o.stop(a.currentTime + 0.3); } };
  },
  hum() {
    const none = { setLevel() {}, stop() {} };
    if (muted) return none;
    const a = audio(); if (!a) return none;
    const o = a.createOscillator(); const o2 = a.createOscillator();
    const f = a.createBiquadFilter(); const g = a.createGain();
    o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = 70; o2.frequency.value = 105;
    f.type = 'lowpass'; f.frequency.value = 600;
    g.gain.value = 0.0001;
    o.connect(f); o2.connect(f); f.connect(g).connect(master); o.start(); o2.start();
    return {
      setLevel(l) {
        const t = a.currentTime;
        o.frequency.linearRampToValueAtTime(70 + l * 380, t + 0.1);
        o2.frequency.linearRampToValueAtTime(105 + l * 570, t + 0.1);
        f.frequency.linearRampToValueAtTime(600 + l * 1800, t + 0.1);
        g.gain.linearRampToValueAtTime(0.02 + l * 0.04, t + 0.1);
      },
      stop() { const t = a.currentTime; g.gain.linearRampToValueAtTime(0.0001, t + 0.2); o.stop(t + 0.25); o2.stop(t + 0.25); },
    };
  },
};
