/* Musique (« Tropical Sunset Dub », en boucle) + effets sonores générés. */

/* ===================== Musique ===================== */
const MUSIC_URL = "audio/tropical-sunset-dub.mp3";
const MUSIC_VOL = 0.55;
let musicEl = null, loading = null, wantMusic = false, fadeTimer = null, duckTimer = null;

/** Charge le morceau en entier (il est ensuite gardé pour jouer hors-ligne). */
function loadMusic() {
  if (!loading) {
    loading = fetch(MUSIC_URL)
      .then((r) => { if (!r.ok) throw new Error("musique introuvable"); return r.blob(); })
      .then((blob) => {
        musicEl = new Audio(URL.createObjectURL(blob));
        musicEl.loop = true;
        musicEl.volume = 0;
        return musicEl;
      })
      .catch(() => { loading = null; return null; });
  }
  return loading;
}

function fadeTo(target, ms, done) {
  if (!musicEl) return;
  clearInterval(fadeTimer);
  const el = musicEl, from = el.volume, t0 = performance.now();
  fadeTimer = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    el.volume = Math.max(0, Math.min(1, from + (target - from) * k));
    if (k >= 1) { clearInterval(fadeTimer); fadeTimer = null; if (done) done(); }
  }, 30);
}

export async function startMusic() {
  wantMusic = true;
  const el = await loadMusic();
  if (!el || !wantMusic) return;
  try { await el.play(); } catch (_) { return; }   // bloqué tant qu'on n'a pas touché l'écran
  fadeTo(MUSIC_VOL, 1500);
}
export function stopMusic() {
  wantMusic = false;
  clearTimeout(duckTimer);
  if (musicEl) fadeTo(0, 300, () => musicEl.pause());
}
/** Baisse la musique pendant le jingle de victoire. */
export function duckMusic(seconds = 2.5) {
  if (!musicEl || !wantMusic) return;
  fadeTo(MUSIC_VOL * 0.25, 200);
  clearTimeout(duckTimer);
  duckTimer = setTimeout(() => { if (wantMusic) fadeTo(MUSIC_VOL, 900); }, seconds * 1000);
}
export function preloadMusic() { loadMusic(); }

/* ===================== Effets sonores ===================== */
let ctx, sfxBus, sfxOn = true;
function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
export function setSfx(on) { sfxOn = on; }
export function unlock() { ensure(); }

/** Appli en arrière-plan : on coupe tout ; au retour, on relance. */
export function suspend() {
  if (ctx && ctx.state === "running") ctx.suspend();
  if (musicEl && !musicEl.paused) musicEl.pause();
}
export function resume() {
  if (ctx && ctx.state === "suspended") ctx.resume();
  if (musicEl && wantMusic) musicEl.play().catch(() => {});
}

function tone(freq, dur, type = "sine", when = 0, vol = 0.2) {
  if (!sfxOn || !ensure()) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.005 + dur);
  o.connect(g).connect(sfxBus); o.start(t); o.stop(t + dur + 0.05);
}
export const sfx = {
  flip:  () => tone(700, 0.05, "triangle", 0, 0.1),
  match: () => { tone(660, 0.12, "sine", 0, 0.22); tone(990, 0.2, "sine", 0.09, 0.22); },
  wrong: () => tone(180, 0.14, "triangle", 0, 0.18),
  turn:  () => { tone(520, 0.08, "sine", 0, 0.12); tone(780, 0.1, "sine", 0.07, 0.12); },
  win:   () => { duckMusic(3); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, "sine", i * 0.11, 0.2)); },
};
