import * as db from "./db.js";
import { processImage } from "./images.js";
import * as audio from "./audio.js";
import { qrSvg } from "./qr.js";

/* Numéro de version affiché dans les Paramètres (à changer avec VERSION dans sw.js). */
const APP_VERSION = "1.3";
/* Adresse publique du jeu (utilisée pour le QR code quand on teste sur le PC). */
const PUBLIC_URL = "https://nad25300.github.io/nadmemorio/";

/* ===================== Réglages ===================== */
const MIN_PHOTOS = 12;
const MAX_PHOTOS = 48;
const LEVELS = [
  { id: "facile",    name: "Facile",    pairs: 6,  cols: 3 },
  { id: "moyen",     name: "Moyen",     pairs: 8,  cols: 4 },
  { id: "difficile", name: "Difficile", pairs: 10, cols: 4 },
  { id: "expert",    name: "Expert",    pairs: 12, cols: 4 },
  { id: "maxi",      name: "Maxi",      pairs: 15, cols: 5 },
];
const PLAYER_COLORS = ["#60a5fa", "#c084fc", "#f472b6", "#34d399"];
const DEMO = {
  id: "demo",
  name: "Démo émojis",
  emojis: ["🌴", "🦁", "🎸", "🌞", "🍍", "🦜", "🥥", "🌺", "🐢", "🎶", "🌈", "🦋",
           "🐬", "🍉", "🛹", "🔥", "🌊", "🍋", "🐙", "⚡", "🌙", "🎧", "🦩", "🍀"],
};
const MISMATCH_DELAY = 950;

/* ===================== Sauvegarde locale ===================== */
const KEY = "nadmemorio.settings.v1";
const settings = Object.assign(
  { music: true, sfx: true, vibrate: true, players: 1, names: ["Joueur 1", "Joueur 2", "Joueur 3", "Joueur 4"], albumId: "demo", best: {} },
  (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } })()
);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (_) {} };
audio.setSfx(settings.sfx);

/* ===================== Outils ===================== */
const $ = (id) => document.getElementById(id);
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") el.className = v;
    else if (k === "style") Object.assign(el.style, v);
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, "");
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  children.flat().forEach((c) => c != null && el.append(c));
  return el;
}
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const vibrate = (p) => { try { if (settings.vibrate && navigator.vibrate) navigator.vibrate(p); } catch (_) {} };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Gestion des URL temporaires d'images (libérées à chaque nouvel affichage). */
function urlBag() {
  let list = [];
  return {
    make(blob) { const u = URL.createObjectURL(blob); list.push(u); return u; },
    clear() { list.forEach((u) => URL.revokeObjectURL(u)); list = []; },
  };
}
const bags = { home: urlBag(), albums: urlBag(), editor: urlBag(), game: urlBag() };

let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}
function confirmBox(text, yes = "Supprimer") {
  return new Promise((res) => {
    $("confirm-text").textContent = text;
    $("confirm-yes").textContent = yes;
    $("overlay-confirm").hidden = false;
    const close = (v) => { $("overlay-confirm").hidden = true; $("confirm-yes").onclick = $("confirm-no").onclick = null; res(v); };
    $("confirm-yes").onclick = () => close(true);
    $("confirm-no").onclick = () => close(false);
  });
}

/* ===================== Navigation ===================== */
const screens = ["home", "albums", "editor", "game", "settings"];
function show(name) {
  screens.forEach((s) => $(`screen-${s}`).classList.toggle("active", s === name));
  $(`screen-${name}`).scrollTop = 0;
}
document.querySelectorAll("[data-back]").forEach((b) => b.addEventListener("click", () => goHome()));

/* ===================== Albums ===================== */
async function currentAlbum() {
  if (settings.albumId !== "demo") {
    const albums = await db.listAlbums();
    const a = albums.find((x) => x.id === settings.albumId);
    if (a) return a;
    settings.albumId = "demo"; save();
  }
  return { ...DEMO, count: DEMO.emojis.length, cover: null };
}

/* ===================== ACCUEIL ===================== */
async function renderHome() {
  bags.home.clear();
  const albums = await db.listAlbums().catch(() => []);
  const album = await currentAlbum();

  $("cta-create").hidden = albums.length > 0;

  // Album choisi
  const cover = $("album-chip-cover");
  cover.replaceChildren(album.cover ? h("img", { src: bags.home.make(album.cover), alt: "" }) : (album.emojis ? album.emojis[0] : "📁"));
  $("album-chip-name").textContent = album.name;
  $("album-chip-count").textContent = album.emojis ? "24 images · pour tester" : `${album.count} photo${album.count > 1 ? "s" : ""}`;

  // Joueurs
  const seg = $("players-seg");
  seg.replaceChildren(...[1, 2, 3, 4].map((n) => h("button", {
    class: "seg-btn" + (settings.players === n ? " on" : ""),
    role: "radio", "aria-checked": String(settings.players === n),
    onclick: () => { settings.players = n; save(); renderHome(); },
  }, n === 1 ? "Solo" : `${n}`)));

  const names = $("names");
  names.replaceChildren();
  if (settings.players > 1) {
    for (let i = 0; i < settings.players; i++) {
      names.append(h("label", { class: "name-field", style: { "--c": PLAYER_COLORS[i] } },
        h("span", { class: "dot" }),
        h("input", {
          class: "input small", maxlength: "14", value: settings.names[i], "aria-label": `Nom du joueur ${i + 1}`,
          oninput: (e) => { settings.names[i] = e.target.value; save(); },
          onblur: (e) => { if (!e.target.value.trim()) { settings.names[i] = `Joueur ${i + 1}`; e.target.value = settings.names[i]; save(); } },
        })));
    }
  }

  // Niveaux
  const count = album.count;
  const tooFew = count < MIN_PHOTOS;
  $("levels").replaceChildren(...LEVELS.map((lvl) => {
    const locked = tooFew || count < lvl.pairs;
    const best = settings.best[`${album.id}:${lvl.id}`];
    return h("button", {
      class: "level", disabled: locked,
      onclick: () => startGame(album, lvl),
    },
      h("strong", {}, lvl.name),
      h("small", {}, `${lvl.pairs * 2} cartes`),
      h("span", { class: "best" }, locked ? `🔒 ${Math.max(lvl.pairs, MIN_PHOTOS)} photos` : best && settings.players === 1 ? `🏆 ${best.moves} coups` : ""));
  }));
  const hint = $("levels-hint");
  hint.hidden = !tooFew;
  if (tooFew) hint.textContent = `Ajoute encore ${MIN_PHOTOS - count} photo(s) à cet album pour jouer.`;

  renderToggles();
}

function renderToggles() {
  const m = settings.music ? "🎵 Musique ON" : "🎵 Musique OFF";
  const s = settings.sfx ? "🔊 Sons ON" : "🔇 Sons OFF";
  ["btn-music", "btn-music-2"].forEach((id) => { $(id).textContent = m; $(id).setAttribute("aria-pressed", String(settings.music)); $(id).classList.toggle("off", !settings.music); });
  $("btn-sfx-2").textContent = s; $("btn-sfx-2").classList.toggle("off", !settings.sfx);
  $("sw-music").setAttribute("aria-checked", String(settings.music));
  $("sw-sfx").setAttribute("aria-checked", String(settings.sfx));
  $("sw-vibrate").setAttribute("aria-checked", String(settings.vibrate));
}
function toggleMusic() {
  settings.music = !settings.music; save();
  settings.music ? audio.startMusic() : audio.stopMusic();
  renderToggles();
}
function toggleSfx() {
  settings.sfx = !settings.sfx; save();
  audio.setSfx(settings.sfx);
  renderToggles();
}
["btn-music", "btn-music-2", "sw-music"].forEach((id) => $(id).addEventListener("click", toggleMusic));
["btn-sfx-2", "sw-sfx"].forEach((id) => $(id).addEventListener("click", toggleSfx));
$("sw-vibrate").addEventListener("click", () => {
  settings.vibrate = !settings.vibrate; save();
  renderToggles();
  vibrate(40);
});

$("album-chip").addEventListener("click", () => openAlbums());
$("cta-create").addEventListener("click", () => newAlbum());

function goHome() {
  if (pendingReload) { location.reload(); return; }   // une mise à jour attendait la fin de la partie
  stopTimer();
  game.active = false;
  bags.game.clear();
  renderHome();
  show("home");
}

/* ===================== LISTE DES ALBUMS ===================== */
async function openAlbums() {
  bags.albums.clear();
  const albums = await db.listAlbums();
  const all = [{ ...DEMO, count: DEMO.emojis.length, cover: null }, ...albums];
  $("album-list").replaceChildren(...all.map((a) => {
    const isDemo = a.id === "demo";
    const selected = a.id === settings.albumId;
    return h("div", { class: "album-row glass" + (selected ? " selected" : "") },
      h("button", {
        class: "album-pick",
        onclick: () => { settings.albumId = a.id; save(); goHome(); },
      },
        h("span", { class: "album-cover big" }, a.cover ? h("img", { src: bags.albums.make(a.cover), alt: "" }) : (isDemo ? "🌴" : "📁")),
        h("span", { class: "album-meta" },
          h("strong", {}, a.name),
          h("small", {}, isDemo ? "Pour tester le jeu" : `${a.count} / ${MAX_PHOTOS} photos${a.count < MIN_PHOTOS ? " · incomplet" : ""}`)),
        selected ? h("span", { class: "check" }, "✓") : null),
      isDemo ? null : h("button", { class: "round small", "aria-label": `Modifier ${a.name}`, onclick: () => openEditor(a.id) }, "✎"));
  }));
  show("albums");
}
$("btn-new-album").addEventListener("click", () => newAlbum());

async function newAlbum() {
  const albums = await db.listAlbums();
  const a = await db.createAlbum(`Mon album ${albums.length + 1}`);
  await openEditor(a.id, true);
}

/* ===================== ÉDITION D'UN ALBUM ===================== */
let editingId = null;

async function openEditor(id, isNew = false) {
  editingId = id;
  const album = await db.getAlbum(id);
  $("album-name").value = album.name;
  await renderThumbs();
  show("editor");
  if (isNew) setTimeout(() => { $("album-name").select(); }, 50);
}

async function renderThumbs() {
  bags.editor.clear();
  const photos = await db.getPhotos(editingId);
  const n = photos.length;
  $("photo-count").textContent = `${n} / ${MAX_PHOTOS} photos`;
  $("photo-need").textContent = n < MIN_PHOTOS ? `Encore ${MIN_PHOTOS - n} pour jouer` : "✓ Prêt à jouer";
  $("photo-need").classList.toggle("ok", n >= MIN_PHOTOS);
  $("photo-progress").style.width = `${(n / MAX_PHOTOS) * 100}%`;
  $("btn-play-album").disabled = n < MIN_PHOTOS;
  $("file-input").disabled = n >= MAX_PHOTOS;
  document.querySelector('label[for="file-input"]').classList.toggle("disabled", n >= MAX_PHOTOS);

  $("thumbs").replaceChildren(
    ...photos.map((p) => h("div", { class: "thumb" },
      h("img", { src: bags.editor.make(p.blob), alt: "" }),
      h("button", {
        class: "thumb-del", "aria-label": "Retirer cette photo",
        onclick: async () => { await db.deletePhoto(p.id); renderThumbs(); },
      }, "✕"))),
    ...Array.from({ length: Math.max(0, MIN_PHOTOS - n) }, () => h("label", { class: "thumb empty", for: "file-input" }, "+")));
}

$("album-name").addEventListener("change", async (e) => {
  const name = e.target.value.trim() || "Mon album";
  e.target.value = name;
  await db.renameAlbum(editingId, name);
});

$("file-input").addEventListener("change", async (e) => {
  const files = [...e.target.files];
  e.target.value = "";
  if (!files.length) return;
  const existing = (await db.getPhotos(editingId)).length;
  const room = MAX_PHOTOS - existing;
  const todo = files.slice(0, room);
  $("overlay-busy").hidden = false;
  let ok = 0, failed = 0;
  for (let i = 0; i < todo.length; i++) {
    $("busy-text").textContent = `Préparation des photos… ${i + 1} / ${todo.length}`;
    try { await db.addPhoto(editingId, await processImage(todo[i])); ok++; }
    catch (_) { failed++; }
  }
  $("overlay-busy").hidden = true;
  db.askPersistence();
  await renderThumbs();
  const msgs = [`${ok} photo(s) ajoutée(s)`];
  if (files.length > room) msgs.push(`${files.length - room} ignorée(s) : maximum ${MAX_PHOTOS}`);
  if (failed) msgs.push(`${failed} illisible(s)`);
  toast(msgs.join(" · "));
});

$("editor-back").addEventListener("click", async () => {
  $("album-name").blur();
  const n = (await db.getPhotos(editingId)).length;
  if (n >= MIN_PHOTOS) { settings.albumId = editingId; save(); }
  openAlbums();
});
$("btn-play-album").addEventListener("click", () => { settings.albumId = editingId; save(); goHome(); });
$("btn-del-album").addEventListener("click", async () => {
  const name = $("album-name").value;
  if (!(await confirmBox(`Supprimer l'album « ${name} » et ses photos ? (Les photos restent dans ta galerie.)`))) return;
  await db.deleteAlbum(editingId);
  if (settings.albumId === editingId) { settings.albumId = "demo"; save(); }
  toast("Album supprimé");
  openAlbums();
});

/* ===================== PARTIE ===================== */
const game = {
  active: false, album: null, level: null, players: [], current: 0,
  first: null, lock: false, moves: 0, found: 0, seconds: 0, timer: null, started: false, paused: false,
};

function preload(srcs) {
  return Promise.all(srcs.map((src) => new Promise((res) => {
    const img = new Image(); img.onload = img.onerror = res; img.src = src;
  })));
}

async function startGame(album, level) {
  stopTimer();
  bags.game.clear();
  const n = settings.players;
  Object.assign(game, {
    active: true, album, level, current: 0, first: null, lock: false,
    moves: 0, found: 0, seconds: 0, started: false, paused: false,
    players: Array.from({ length: n }, (_, i) => ({ name: (settings.names[i] || "").trim() || `Joueur ${i + 1}`, color: PLAYER_COLORS[i], score: 0 })),
  });

  let faces;
  if (album.emojis) {
    faces = shuffle(album.emojis).slice(0, level.pairs).map((e) => ({ emoji: e }));
  } else {
    const photos = shuffle(await db.getPhotos(album.id)).slice(0, level.pairs);
    faces = photos.map((p) => ({ src: bags.game.make(p.blob) }));
    await preload(faces.map((f) => f.src));
  }
  const deck = shuffle(faces.flatMap((f, i) => [{ ...f, key: i }, { ...f, key: i }]));

  const board = $("board");
  board.replaceChildren(...deck.map((c, i) => makeCard(c, i)));
  board.style.setProperty("--cols", level.cols);

  renderHud();
  show("game");
  layoutBoard();
  if (n > 1) announce(`${game.players[0].name} commence !`, game.players[0].color);
}

function makeCard(c, i) {
  const card = h("button", { class: "card", "data-key": c.key, "aria-label": `Carte ${i + 1}`, style: { animationDelay: `${i * 22}ms` } },
    h("span", { class: "face back" }, h("img", { class: "back-logo", src: "img/logo-bynad.png", alt: "", draggable: "false" })),
    h("span", { class: "face front" }, c.src ? h("img", { src: c.src, alt: "", draggable: "false" }) : h("span", { class: "emoji" }, c.emoji)));
  card.addEventListener("click", () => onTap(card));
  return card;
}

function onTap(card) {
  if (game.lock || game.paused || card === game.first || card.classList.contains("matched")) return;
  if (!game.started) { game.started = true; startTimer(); }

  card.classList.add("flipped");
  audio.sfx.flip();

  if (!game.first) { game.first = card; return; }

  const a = game.first, b = card;
  game.first = null;
  game.moves++;
  if (a.dataset.key === b.dataset.key) onMatch(a, b);
  else onMismatch(a, b);
  renderHud();
}

function onMatch(a, b) {
  const p = game.players[game.current];
  [a, b].forEach((c) => {
    c.classList.add("matched");
    if (game.players.length > 1) c.style.setProperty("--owner", p.color);
  });
  game.found++;
  p.score++;
  audio.sfx.match();
  vibrate(35);
  if (game.found === game.level.pairs) setTimeout(onWin, 750);
  else if (game.players.length > 1) announce(`+1 ${p.name} · rejoue !`, p.color, 900);
}

function onMismatch(a, b) {
  game.lock = true;
  setTimeout(() => { a.classList.add("wrong"); b.classList.add("wrong"); audio.sfx.wrong(); }, 380);
  setTimeout(() => {
    a.classList.remove("flipped", "wrong"); b.classList.remove("flipped", "wrong");
    game.lock = false;
    if (game.players.length > 1) {
      game.current = (game.current + 1) % game.players.length;
      const p = game.players[game.current];
      renderHud();
      announce(`À toi, ${p.name} !`, p.color);
      audio.sfx.turn();
      vibrate(15);
    }
  }, MISMATCH_DELAY);
}

let bannerTimer;
function announce(text, color, ms = 1300) {
  const b = $("turn-banner");
  b.textContent = text;
  b.style.setProperty("--c", color);
  b.classList.remove("show"); void b.offsetWidth; b.classList.add("show");
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => b.classList.remove("show"), ms);
}

function renderHud() {
  const multi = game.players.length > 1;
  const stat = (label, value) => h("div", { class: "stat" }, h("small", {}, label), h("strong", {}, value));
  $("hud-stats").replaceChildren(
    ...(multi ? [] : [stat("Coups", String(game.moves))]),
    stat("Paires", `${game.found}/${game.level.pairs}`),
    stat("Temps", fmtTime(game.seconds)));
  const hp = $("hud-players");
  hp.hidden = !multi;
  if (multi) {
    hp.style.setProperty("--n", game.players.length);
    hp.replaceChildren(...game.players.map((p, i) => h("div", {
      class: "player" + (i === game.current ? " active" : ""), style: { "--c": p.color },
    }, h("span", { class: "pname" }, p.name), h("strong", {}, String(p.score)))));
  }
}

function startTimer() {
  stopTimer();
  game.timer = setInterval(() => {
    game.seconds++;
    const t = $("hud-stats").lastElementChild;
    if (t) t.lastElementChild.textContent = fmtTime(game.seconds);
  }, 1000);
}
function stopTimer() { clearInterval(game.timer); game.timer = null; }

function pause() {
  if (!game.active || game.paused || game.found === game.level.pairs) return;
  game.paused = true;
  stopTimer();
  renderToggles();
  $("overlay-pause").hidden = false;
}
function resume() {
  game.paused = false;
  $("overlay-pause").hidden = true;
  if (game.started) startTimer();
}

function onWin() {
  stopTimer();
  game.active = false;
  const { level, moves, seconds, players, album } = game;
  const multi = players.length > 1;
  const rank = $("win-ranking");
  rank.replaceChildren();
  $("win-record").hidden = true;

  if (!multi) {
    const key = `${album.id}:${level.id}`;
    const prev = settings.best[key];
    const isRecord = !prev || moves < prev.moves || (moves === prev.moves && seconds < prev.seconds);
    if (isRecord) { settings.best[key] = { moves, seconds }; save(); }
    const ratio = moves / level.pairs;
    const stars = ratio <= 1.5 ? 3 : ratio <= 2.2 ? 2 : 1;
    $("win-stars").replaceChildren(...[1, 2, 3].map((n) => h("span", { class: n <= stars ? "" : "off" }, "★")));
    $("win-title").textContent = ["", "Pas mal !", "Bien joué !", "Incroyable !"][stars];
    $("win-text").textContent = `${level.pairs} paires · ${moves} coups · ${fmtTime(seconds)}`;
    $("win-record").hidden = !isRecord;
  } else {
    const sorted = players.slice().sort((a, b) => b.score - a.score);
    const top = sorted[0].score;
    const winners = sorted.filter((p) => p.score === top);
    $("win-stars").replaceChildren(h("span", {}, winners.length > 1 ? "🤝" : "👑"));
    $("win-title").textContent = winners.length > 1 ? "Égalité !" : `${winners[0].name} gagne !`;
    $("win-text").textContent = `${level.pairs} paires en ${fmtTime(seconds)}`;
    let place = 0, last = null;
    sorted.forEach((p, i) => {
      if (p.score !== last) { place = i + 1; last = p.score; }
      rank.append(h("li", { style: { "--c": p.color } },
        h("span", { class: "medal" }, ["🥇", "🥈", "🥉", "4"][place - 1]),
        h("span", { class: "pname" }, p.name),
        h("strong", {}, `${p.score} paire${p.score > 1 ? "s" : ""}`)));
    });
  }
  $("overlay-win").hidden = false;
  audio.sfx.win();
  vibrate([40, 60, 40, 60, 80]);
  confetti();
}

function layoutBoard() {
  if (!game.level) return;
  const cols = game.level.cols;
  const rows = Math.ceil((game.level.pairs * 2) / cols);
  const wrap = $("board-wrap");
  const gap = Math.round(Math.max(6, Math.min(12, innerWidth / 50)));
  const byW = (wrap.clientWidth - gap * (cols - 1)) / cols;
  const byH = ((wrap.clientHeight - gap * (rows - 1)) / rows) * 3 / 4;
  const w = Math.floor(Math.max(40, Math.min(byW, byH, 170)));
  document.documentElement.style.setProperty("--card-w", `${w}px`);
  document.documentElement.style.setProperty("--gap", `${gap}px`);
}

/* Boutons de la partie */
$("btn-menu").addEventListener("click", () => (game.started ? pause() : goHome()));
$("btn-restart").addEventListener("click", () => startGame(game.album, game.level));
$("btn-resume").addEventListener("click", resume);
$("btn-quit").addEventListener("click", () => { $("overlay-pause").hidden = true; goHome(); });
$("btn-again").addEventListener("click", () => { $("overlay-win").hidden = true; startGame(game.album, game.level); });
$("btn-home").addEventListener("click", () => { $("overlay-win").hidden = true; goHome(); });

/* ===================== Confettis ===================== */
function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv = $("confetti"), ctx = cv.getContext("2d"), dpr = devicePixelRatio || 1;
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const colors = ["#60a5fa", "#818cf8", "#c084fc", "#f472b6", "#ffffff", "#facc15", "#34d399"];
  const parts = Array.from({ length: 160 }, () => ({
    x: innerWidth / 2, y: innerHeight / 3,
    vx: (Math.random() - 0.5) * 13, vy: Math.random() * -13 - 4,
    s: Math.random() * 6 + 4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
    c: colors[(Math.random() * colors.length) | 0],
  }));
  const t0 = performance.now();
  (function frame(t) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts.forEach((p) => {
      p.vy += 0.33; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vx *= 0.99;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
      ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
    });
    if (t - t0 < 3200) requestAnimationFrame(frame); else ctx.clearRect(0, 0, innerWidth, innerHeight);
  })(t0);
}

/* ===================== Système ===================== */
addEventListener("resize", layoutBoard);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { audio.suspend(); if (game.started) pause(); }
  else audio.resume();
});
// Le son ne peut démarrer qu'après un premier toucher (règle des navigateurs)
addEventListener("pointerdown", function first() {
  audio.unlock();
  if (settings.music) audio.startMusic();
  removeEventListener("pointerdown", first);
}, { once: true });

/* ===================== PARAMÈTRES ===================== */
const shareUrl = () =>
  /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? PUBLIC_URL : location.origin + location.pathname.replace(/index\.html$/, "");

function openSettings() {
  renderToggles();
  renderInstall();
  const url = shareUrl();
  try { $("qr").innerHTML = qrSvg(url); } catch (_) { $("qr").textContent = "QR code indisponible"; }
  $("share-url").textContent = url.replace(/^https?:\/\//, "");
  $("version").textContent = `Nadmémorio ${APP_VERSION} · se met à jour tout seul · tes albums restent dans ce téléphone`;
  show("settings");
}
$("btn-settings").addEventListener("click", openSettings);

$("btn-share").addEventListener("click", async () => {
  const url = shareUrl();
  if (navigator.share) {
    try { await navigator.share({ title: "Nadmémorio", text: "Viens jouer à Nadmémorio, le memory avec tes propres photos !", url }); } catch (_) {}
  } else copyLink();
});
$("btn-copy").addEventListener("click", copyLink);
async function copyLink() {
  try { await navigator.clipboard.writeText(shareUrl()); toast("Lien copié 🔗"); }
  catch (_) { toast(shareUrl()); }
}

/* ===================== Installation (raccourci écran d'accueil) ===================== */
let installEvent = null;
const isInstalled = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

function renderInstall() {
  const installed = isInstalled();
  $("btn-install").hidden = installed || !installEvent;
  $("install-status").textContent = installed
    ? "✓ Installée sur ce téléphone"
    : installEvent ? "Prête à être installée" : "Pas encore installée";
  $("btn-install-2").hidden = installed;
  $("install-help").hidden = installed || !!installEvent;
}
async function promptInstall() {
  if (!installEvent) { $("install-help").hidden = false; openSettings(); return; }
  installEvent.prompt();
  await installEvent.userChoice.catch(() => {});
  installEvent = null;
  renderInstall();
}
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvent = e; renderInstall(); });
$("btn-install").addEventListener("click", promptInstall);
$("btn-install-2").addEventListener("click", promptInstall);
addEventListener("appinstalled", () => { installEvent = null; renderInstall(); toast("Nadmémorio est sur ton écran d'accueil 🎉"); });

/* ===================== Mise à jour automatique =====================
 * À chaque ouverture (et au retour dans l'appli), le jeu vérifie s'il existe une nouvelle version.
 * Si oui, il se recharge tout seul dès qu'aucune partie n'est en cours.
 * Les albums (IndexedDB) et les réglages (localStorage) ne sont jamais effacés. */
let pendingReload = false;
function reloadIfIdle() {
  if (game.active) { pendingReload = true; return; }
  location.reload();
}
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController) reloadIfIdle(); });
  addEventListener("load", async () => {
    try {
      const reg = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
      document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
    } catch (_) {}
  });
}

if (settings.music) audio.preloadMusic();
renderHome();
