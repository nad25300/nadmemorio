/* Sons du jeu + musique reggae générée en direct (aucun fichier audio, libre de droits).
 * Rythme « one drop » : grosse caisse + rimshot sur le 3e temps, skank de guitare
 * sur les temps 2 et 4, basse ronde, écho dub. */
let ctx, master, musicBus, sfxBus, delayIn, noiseBuf;
let musicOn = false, timer = null, step = 0, nextTime = 0;

const BPM = 76;
const STEP = 60 / BPM / 4;                     // une double-croche
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
// Grille d'accords : Am – G – F – G (2 tours avec variante)
const PROG = [
  { root: 57, third: 3 }, { root: 55, third: 4 }, { root: 53, third: 4 }, { root: 55, third: 4 },
  { root: 57, third: 3 }, { root: 55, third: 4 }, { root: 53, third: 4 }, { root: 52, third: 4 },
];
// Basse : [pas, intervalle, durée en pas]
const BASS = [[0, 0, 3], [3, 0, 1], [6, 7, 2], [8, 12, 2], [11, 7, 1], [12, "t", 2], [14, 7, 2]];

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(comp);
    musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(master);

    // Écho dub (delay + filtre dans la boucle)
    delayIn = ctx.createGain(); delayIn.gain.value = 0.35;
    const delay = ctx.createDelay(1); delay.delayTime.value = STEP * 3;
    const fb = ctx.createGain(); fb.gain.value = 0.38;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2200;
    delayIn.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(musicBus);

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

/* ---------- Instruments ---------- */
function env(g, t, peak, attack, decay) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}
function noise(t, dur, filterType, freq, q, vol, out) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); env(g, t, vol, 0.002, dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  return g;
}
function kick(t) {
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
  env(g, t, 0.9, 0.003, 0.35);
  o.connect(g).connect(musicBus); o.start(t); o.stop(t + 0.4);
}
function rim(t, vol = 0.35) {
  const g = noise(t, 0.07, "bandpass", 1900, 3, vol, musicBus);
  g.connect(delayIn);
  const o = ctx.createOscillator(); const og = ctx.createGain();
  o.type = "triangle"; o.frequency.value = 430; env(og, t, vol * 0.6, 0.001, 0.04);
  o.connect(og).connect(musicBus); o.start(t); o.stop(t + 0.08);
}
function hat(t, vol) { noise(t, 0.035, "highpass", 7500, 0.7, vol, musicBus); }
function skank(t, chord, vol = 0.1) {
  const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1500; f.Q.value = 0.8;
  const g = ctx.createGain(); env(g, t, vol, 0.004, 0.11);
  f.connect(g); g.connect(musicBus); g.connect(delayIn);
  [0, chord.third, 7, 12].forEach((iv, i) => {
    const o = ctx.createOscillator(); o.type = "sawtooth";
    o.frequency.value = midi(chord.root + 12 + iv); o.detune.value = (i - 1.5) * 6;
    o.connect(f); o.start(t); o.stop(t + 0.16);
  });
}
function organ(t, chord) {
  const g = ctx.createGain(); env(g, t, 0.035, 0.01, 0.12); g.connect(musicBus);
  [0, chord.third, 7].forEach((iv) => {
    const o = ctx.createOscillator(); o.type = "square"; o.frequency.value = midi(chord.root + iv);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1200;
    o.connect(lp).connect(g); o.start(t); o.stop(t + 0.16);
  });
}
function bass(t, note, dur) {
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 520; lp.Q.value = 2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.5, t + 0.015);
  g.gain.setValueAtTime(0.42, t + dur * 0.8);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.06);
  lp.connect(g).connect(musicBus);
  ["sine", "triangle"].forEach((type) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = midi(note);
    o.connect(lp); o.start(t); o.stop(t + dur + 0.1);
  });
}

/* ---------- Séquenceur ---------- */
function playStep(s, t) {
  const bar = Math.floor(s / 16) % PROG.length;
  const pos = s % 16;
  const chord = PROG[bar];

  if (pos % 2 === 0) hat(t, pos % 4 === 2 ? 0.07 : 0.035);
  if (pos === 8) { kick(t); rim(t); }
  if (bar === PROG.length - 1 && (pos === 13 || pos === 15)) rim(t, 0.18);   // petite relance
  if (pos === 4 || pos === 12) skank(t, chord);
  if (pos === 13) skank(t, chord, 0.04);
  if (pos === 6 || pos === 14) organ(t, chord);
  BASS.forEach(([p, iv, len]) => {
    if (p === pos) bass(t, chord.root - 12 + (iv === "t" ? chord.third : iv), len * STEP);
  });
}
function scheduler() {
  while (nextTime < ctx.currentTime + 0.15) {
    const swing = step % 2 ? STEP * 0.16 : 0;            // léger shuffle reggae
    playStep(step, nextTime + swing);
    nextTime += STEP;
    step = (step + 1) % (16 * PROG.length);
  }
}

export function startMusic() {
  if (!ensure() || musicOn) return;
  musicOn = true;
  step = 0; nextTime = ctx.currentTime + 0.1;
  musicBus.gain.cancelScheduledValues(ctx.currentTime);
  musicBus.gain.setValueAtTime(musicBus.gain.value, ctx.currentTime);
  musicBus.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 1.5);
  timer = setInterval(scheduler, 25);
}
export function stopMusic() {
  if (!ctx || !musicOn) return;
  musicOn = false;
  clearInterval(timer); timer = null;
  musicBus.gain.cancelScheduledValues(ctx.currentTime);
  musicBus.gain.setValueAtTime(musicBus.gain.value, ctx.currentTime);
  musicBus.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
}
/** Baisse la musique pendant un jingle (victoire). */
export function duckMusic(seconds = 2.5) {
  if (!ctx || !musicOn) return;
  const t = ctx.currentTime;
  musicBus.gain.cancelScheduledValues(t);
  musicBus.gain.setValueAtTime(musicBus.gain.value, t);
  musicBus.gain.linearRampToValueAtTime(0.15, t + 0.2);
  musicBus.gain.linearRampToValueAtTime(0.55, t + seconds);
}
export function suspend() { if (ctx && ctx.state === "running") ctx.suspend(); }
export function resume() { if (ctx && ctx.state === "suspended") ctx.resume(); }
export function unlock() { ensure(); }

/* ---------- Effets sonores ---------- */
let sfxOn = true;
export function setSfx(on) { sfxOn = on; }
function tone(freq, dur, type = "sine", when = 0, vol = 0.2) {
  if (!sfxOn || !ensure()) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type; o.frequency.value = freq; env(g, t, vol, 0.005, dur);
  o.connect(g).connect(sfxBus); o.start(t); o.stop(t + dur + 0.05);
}
export const sfx = {
  flip:  () => tone(700, 0.05, "triangle", 0, 0.1),
  match: () => { tone(660, 0.12, "sine", 0, 0.22); tone(990, 0.2, "sine", 0.09, 0.22); },
  wrong: () => tone(180, 0.14, "triangle", 0, 0.18),
  turn:  () => { tone(520, 0.08, "sine", 0, 0.12); tone(780, 0.1, "sine", 0.07, 0.12); },
  win:   () => { duckMusic(3); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, "sine", i * 0.11, 0.2)); },
};
