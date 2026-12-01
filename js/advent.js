/* CALENDRIER DE L'AVENT « Où est le numéro ? »
 * Les 24 numéros sont cachés dans la photo de Noël (cachettes choisies à la main).
 * Leur couleur reprend celle du fond juste en dessous : plus c'est difficile, plus ils se fondent.
 * On donne son prénom : même prénom = on reprend son calendrier, sinon on en crée un nouveau.
 * Chaque jour de décembre, on cherche le numéro du jour et on ouvre son bon. */

export const DEFAULT_BONS = [
  "Un bon chocolat chaud avec plein de chantilly 🍫",
  "Fabriquer une décoration pour le sapin 🎄",
  "Choisir le film du soir en famille 🎬",
  "Une soirée pyjama dans une cabane en couvertures ⛺",
  "Préparer des biscuits de Noël ensemble 🍪",
  "Saint Nicolas est passé : un petit cadeau surprise ! 🎁",
  "Écrire ou dessiner ta lettre au Père Noël ✉️",
  "Une bataille de chatouilles géante 🤣",
  "C'est toi qui choisis le repas de ce soir 🍕",
  "Une balade pour admirer les illuminations de Noël ✨",
  "30 minutes de jeu ou d'écran en bonus 🎮",
  "Une partie de jeu de société avec toute la famille 🎲",
  "Le droit de te coucher 15 minutes plus tard 🌙",
  "Faire un bonhomme de neige… ou en pâte à modeler ⛄",
  "Un bain moussant avec plein de bulles 🛁",
  "Fabriquer une carte de Noël pour quelqu'un que tu aimes 💌",
  "Le dessert de ton choix 🍨",
  "Une boum dans le salon avec ta musique préférée 🕺",
  "Un câlin géant et une histoire au lit 📖",
  "Une sortie au parc ou à la patinoire ⛸️",
  "Décorer ta chambre avec des guirlandes 🌟",
  "Un petit-déjeuner au lit 🥐",
  "Préparer une surprise pour papi et mamie 👵👴",
  "C'est le grand soir ! Un câlin magique avant l'arrivée du Père Noël 🎅",
];

/* Jours spéciaux, toujours les mêmes */
const SPECIAL = { 6: DEFAULT_BONS[5], 24: DEFAULT_BONS[23] };

/* Réserve d'idées : chaque nouveau calendrier en tire une liste différente. */
const IDEAS = [
  ...DEFAULT_BONS.filter((_, i) => i !== 5 && i !== 23),
  "Une chasse au trésor dans la maison 🗺️",
  "Fabriquer des décorations en pâte à sel 🎨",
  "Un pique-nique dans le salon 🧺",
  "Un appel en visio avec quelqu'un que tu aimes 📞",
  "Choisir la musique dans la voiture toute la journée 🎶",
  "Une séance photo de Noël déguisé(e) 📸",
  "Faire des crêpes ou des gaufres ensemble 🥞",
  "Apprendre un tour de magie ensemble 🎩",
  "Construire une cabane géante avec les coussins 🏰",
  "Une soirée karaoké de chansons de Noël 🎤",
  "Fabriquer une couronne de Noël pour la porte 🚪",
  "Un petit livre ou un petit jouet surprise 📚",
  "Lire un conte de Noël à la lampe torche 🔦",
  "Découper des flocons en papier pour les fenêtres ❄️",
  "Un dîner aux chandelles comme au restaurant 🕯️",
  "Une soirée jeux vidéo en famille 🕹️",
  "Un coloriage de Noël avec papa ou maman 🖍️",
  "Un goûter avec quelques bonbons 🍬",
  "Une visite au marché de Noël 🎪",
  "Choisir un jouet à donner pour faire plaisir à un autre enfant 💝",
  "Faire des pizzas maison avec ta garniture préférée 🍕",
  "Une matinée pyjama sans se presser 🛌",
  "Un concours de dessins en famille 🏆",
  "Planter une graine et la regarder pousser 🌱",
  "Écrire un mot gentil pour chaque personne de la maison 💬",
  "Une course aux bisous 😘",
  "Un spectacle de marionnettes ou de doudous 🧸",
  "Une bataille de coussins (ou de boules de neige !) ☃️",
];

const shuffled = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Liste de 24 bons pour un nouveau calendrier : on prend d'abord les idées les moins utilisées
 *  par les autres calendriers, pour que chaque enfant ait une liste différente. */
function makeBons(others) {
  const used = new Map();
  others.forEach((c) => (c.bons || []).forEach((b) => used.set(b, (used.get(b) || 0) + 1)));
  const pick = shuffled(IDEAS).sort((a, b) => (used.get(a) || 0) - (used.get(b) || 0)).slice(0, 22);
  const list = shuffled(pick);
  list.splice(5, 0, SPECIAL[6]);
  list.splice(23, 0, SPECIAL[24]);
  return list;
}

/** 24 nouvelles cachettes au hasard (bien espacées, pas collées aux bords). */
function randomPositions() {
  const ratio = 1536 / 1024, pos = [];
  for (let n = 0; n < 24; n++) {
    let best = null, bestD = -1;
    for (let t = 0; t < 300; t++) {
      const p = { x: 0.05 + Math.random() * 0.9, y: 0.07 + Math.random() * 0.86 };
      const d = pos.length ? Math.min(...pos.map((q) => Math.hypot((p.x - q.x) * ratio, p.y - q.y))) : 1;
      if (d > bestD) { best = p; bestD = d; }
      if (d >= 0.11) break;
    }
    best.r = Math.random() * 2 - 1;
    pos.push(best);
  }
  return pos;
}

/* Photo de Noël fournie par Nad, avec 24 cachettes choisies à la main (x, y en fraction de la photo). */
export const NOEL = {
  url: "img/advent-noel.webp", w: 1536, h: 1024,
  pos: [
    [0.319, 0.055], // 1  boule rouge en haut du sapin
    [0.078, 0.900], // 2  gros cadeau rouge en bas à gauche
    [0.072, 0.504], // 3  pompon du bonnet du bonhomme de neige
    [0.772, 0.060], // 4  cheminée du chalet
    [0.639, 0.316], // 5  couronne sur la porte
    [0.450, 0.720], // 6  vitre de la lanterne
    [0.678, 0.605], // 7  flocon à gauche du panneau
    [0.315, 0.736], // 8  bouton du bonhomme de neige
    [0.228, 0.127], // 9  nœud rouge du sapin
    [0.302, 0.875], // 10 pomme de pin
    [0.814, 0.332], // 11 fenêtre de droite du chalet
    [0.930, 0.950], // 12 neige en bas à droite
    [0.367, 0.402], // 13 boule rouge du milieu
    [0.937, 0.850], // 14 baies de houx
    [0.456, 0.137], // 15 sapins du fond
    [0.195, 0.720], // 16 écharpe du bonhomme de neige
    [0.625, 0.790], // 17 cadeau derrière la lanterne
    [0.586, 0.918], // 18 neige au milieu
    [0.940, 0.576], // 19 flocon à droite du panneau
    [0.885, 0.273], // 20 guirlande lumineuse du toit
    [0.970, 0.156], // 21 sapin tout à droite
    [0.241, 0.908], // 22 petit cadeau doré
    [0.569, 0.332], // 23 fenêtre à gauche de la porte
    [0.814, 0.434], // 24 nœud rouge du panneau
  ],
  // petite rotation fixe de chaque numéro (multipliée selon la difficulté)
  rot: [-0.6, 0.4, 0.9, -0.3, 0.7, -0.8, 0.2, -0.5, 0.6, -0.9, 0.3, 0.8, -0.2, 0.5, -0.7, 0.9, -0.4, 0.1, 0.6, -0.6, 0.4, -0.3, 0.7, -0.8],
};

/* k = part de la couleur « qui ressort » mélangée à la couleur du fond (1 = bien visible, 0 = invisible). */
const LEVELS = {
  facile:    { name: "Facile",    size: 0.065, rot: 0,  k: 0.95, shadow: 0.9 },
  moyen:     { name: "Moyen",     size: 0.050, rot: 25, k: 0.55, shadow: 0.35 },
  difficile: { name: "Difficile", size: 0.040, rot: 45, k: 0.30, shadow: 0 },
};

const normalize = (s) => s.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export function initAdvent(ctx) {
  const { $, h, show, toast, confirmBox, audio, vibrate, confetti, db } = ctx;
  let cal = null;
  let bgColors = null;            // couleur du fond sous chaque numéro [[r,g,b], …]
  let pendingLevel = "moyen";

  /* ---------- Couleur du fond sous chaque cachette ---------- */
  let pix = null;   // petite copie de la photo pour lire ses couleurs
  function sampleColors(img, positions) {
    const W = 480, H = Math.round((W * NOEL.h) / NOEL.w);
    if (!pix) {
      const c = document.createElement("canvas"); c.width = W; c.height = H;
      pix = c.getContext("2d", { willReadFrequently: true });
      pix.drawImage(img, 0, 0, W, H);
    }
    const g = pix;
    const R = 9;
    bgColors = positions.map(({ x, y }) => {
      const cx = Math.round(x * W), cy = Math.round(y * H);
      const x0 = Math.max(0, cx - R), y0 = Math.max(0, cy - R);
      const d = g.getImageData(x0, y0, Math.min(W - x0, R * 2), Math.min(H - y0, R * 2)).data;
      let r = 0, gg = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
      return [r / n, gg / n, b / n];
    });
    return bgColors;
  }
  function numberStyle(i, lv) {
    const [r, g, b] = bgColors ? bgColors[i] : [128, 128, 128];
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const target = lum > 0.55 ? [25, 20, 35] : [255, 255, 255];        // foncé sur fond clair, clair sur fond foncé
    const mix = (a, t) => Math.round(a + (t - a) * lv.k);
    const color = `rgb(${mix(r, target[0])}, ${mix(g, target[1])}, ${mix(b, target[2])})`;
    const sh = lum > 0.55 ? "255,255,255" : "0,0,0";
    const shadow = lv.shadow ? `0 0 3px rgba(${sh},${lv.shadow}), 0 0 8px rgba(${sh},${lv.shadow * 0.6})` : "none";
    return { color, textShadow: shadow };
  }

  /* ---------- Dates ---------- */
  function unlockedUpTo(c) {
    if (c.test) return 24;
    const d = new Date(), m = d.getMonth();
    if (m === 11) return Math.min(24, d.getDate());
    if (m === 0) return 24;
    return 0;
  }
  function todayText(c) {
    const d = new Date(), m = d.getMonth(), day = d.getDate();
    if (c.test) return "Mode test : toutes les cases sont ouvertes 🔓";
    if (m === 11 && day <= 24) return c.opened[day - 1] ? `Bravo ! Le ${day} est ouvert. À demain 🎄` : `Aujourd'hui, trouve le ${day} ! 🔍`;
    if (m === 11 || m === 0) return "Joyeux Noël ! Toutes les cases sont ouvertes 🎅";
    return "Rendez-vous le 1er décembre 🎄";
  }

  /* =====================================================
     Prénom : reprendre ou créer
     ===================================================== */
  function askName() {
    pendingLevel = "moyen";
    $("adv-name-input").value = "";
    renderLevelSeg($("adv-name-level"), pendingLevel, (id) => { pendingLevel = id; });
    $("overlay-adv-name").hidden = false;
    setTimeout(() => $("adv-name-input").focus(), 80);
  }
  async function confirmName() {
    const name = $("adv-name-input").value.trim();
    if (!name) { toast("Écris ton prénom ✏️"); $("adv-name-input").focus(); return; }
    const list = await db.listCalendars();
    const found = list.find((c) => normalize(c.child) === normalize(name));
    $("overlay-adv-name").hidden = true;
    if (found) {
      toast(`Re-bonjour ${found.child} ! On reprend ton calendrier 🎄`);
      open(found.id);
      return;
    }
    const c = {
      id: db.newId(), created: Date.now(), child: name, level: pendingLevel, test: false,
      pos: randomPositions(),                   // nouvelles cachettes pour chaque calendrier
      bons: makeBons(list),                     // liste d'idées différente des autres calendriers
      opened: new Array(24).fill(false),
      used: new Array(24).fill(false),          // bons déjà validés
    };
    await db.saveCalendar(c);
    db.askPersistence && db.askPersistence();
    open(c.id);
  }
  $("adv-name-ok").addEventListener("click", confirmName);
  $("adv-name-input").addEventListener("keydown", (e) => { if (e.key === "Enter") confirmName(); });
  $("adv-name-cancel").addEventListener("click", () => { $("overlay-adv-name").hidden = true; });

  function renderLevelSeg(box, current, onPick) {
    box.replaceChildren(...Object.entries(LEVELS).map(([id, lv]) => h("button", {
      class: "seg-btn" + (current === id ? " on" : ""), role: "radio", "aria-checked": String(current === id),
      onclick: () => { onPick(id); renderLevelSeg(box, id, onPick); },
    }, lv.name)));
  }

  /* =====================================================
     Jeu : chercher le numéro
     ===================================================== */
  const view = $("adv-view"), stage = $("adv-stage"), img = $("adv-img");
  const z = { s: 1, x: 0, y: 0, bw: 0, bh: 0 };

  async function open(id) {
    cal = await db.getCalendar(id);
    if (!cal) { toast("Calendrier introuvable"); ctx.goHome(); return; }
    // calendriers créés avec une ancienne version : on complète ce qui manque
    if (!Array.isArray(cal.opened) || cal.opened.length !== 24) cal.opened = new Array(24).fill(false);
    if (!Array.isArray(cal.used) || cal.used.length !== 24) cal.used = new Array(24).fill(false);
    if (!Array.isArray(cal.pos) || cal.pos.length !== 24 || cal.photo) cal.pos = NOEL.pos.map(([x, y], i) => ({ x, y, r: NOEL.rot[i] }));
    if (!Array.isArray(cal.bons) || cal.bons.length !== 24) cal.bons = DEFAULT_BONS.slice();
    delete cal.photo;
    if (!LEVELS[cal.level]) cal.level = "moyen";
    $("adv-name").textContent = `Calendrier de ${cal.child}`;
    if (img.getAttribute("src") !== NOEL.url) img.src = NOEL.url;
    show("advent");
    try { await img.decode(); } catch (_) {}
    sampleColors(img, cal.pos);
    refresh();
    requestAnimationFrame(() => fit(true));
  }

  function refresh() {
    $("adv-today").textContent = todayText(cal);
    $("adv-count").textContent = `${cal.opened.filter(Boolean).length} / 24 ⭐`;
    drawNumbers();
  }
  function drawNumbers() {
    stage.querySelectorAll(".adv-num").forEach((e) => e.remove());
    const lv = LEVELS[cal.level];
    cal.pos.forEach(({ x, y, r }, i) => {
      const st = numberStyle(i, lv);
      stage.append(h("button", {
        class: "adv-num" + (cal.opened[i] ? " open" : ""), "data-n": i + 1, "aria-label": `Numéro ${i + 1}`,
        style: { left: `${x * 100}%`, top: `${y * 100}%`, "--rot": `${r * lv.rot}deg`, color: st.color, textShadow: st.textShadow },
      }, String(i + 1)));
    });
    renderBons();
    stage.style.setProperty("--fs", `${Math.max(11, z.bw * lv.size)}px`);
  }

  /** fill = true : la photo remplit l'écran (on la fait glisser) ; false : on voit toute la photo. */
  function fit(fill = true) {
    if (!cal) return;
    const vw = view.clientWidth, vh = view.clientHeight;
    const r = NOEL.w / NOEL.h;
    let w = vw, hh = vw / r;
    if (hh > vh) { hh = vh; w = vh * r; }
    z.bw = w; z.bh = hh;
    stage.style.width = `${w}px`; stage.style.height = `${hh}px`;
    stage.style.setProperty("--fs", `${Math.max(11, w * LEVELS[cal.level].size)}px`);
    z.s = 1; z.x = (vw - w) / 2; z.y = (vh - hh) / 2;
    apply();
    if (fill) {
      const cover = Math.min(2.5, Math.max(vw / w, vh / hh));
      if (cover > 1.05) zoomAt(vw / 2, vh / 2, cover);
    }
  }
  function apply() {
    const vw = view.clientWidth, vh = view.clientHeight;
    const W = z.bw * z.s, H = z.bh * z.s;
    z.x = W <= vw ? (vw - W) / 2 : Math.min(0, Math.max(vw - W, z.x));
    z.y = H <= vh ? (vh - H) / 2 : Math.min(0, Math.max(vh - H, z.y));
    stage.style.transform = `translate(${z.x}px, ${z.y}px) scale(${z.s})`;
  }
  function zoomAt(px, py, ns) {
    ns = Math.max(1, Math.min(6, ns));
    const k = ns / z.s;
    z.x = px - (px - z.x) * k; z.y = py - (py - z.y) * k; z.s = ns;
    apply();
  }

  // Glisser pour se déplacer, pincer pour zoomer
  const pts = new Map();
  let drag = null, pinch = null, moved = false;
  const local = (e) => { const r = view.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  view.addEventListener("pointerdown", (e) => {
    if (e.isPrimary) { pts.clear(); pinch = null; }
    pts.set(e.pointerId, local(e));
    if (pts.size === 1) { moved = false; drag = { ...local(e), zx: z.x, zy: z.y }; }
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: z.s };
      moved = true;
    }
  });
  view.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, local(e));
    if (pts.size === 2 && pinch) {
      const [a, b] = [...pts.values()];
      zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, pinch.s * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.d));
    } else if (pts.size === 1 && drag) {
      const p = local(e), dx = p.x - drag.x, dy = p.y - drag.y;
      if (Math.hypot(dx, dy) > 8) moved = true;
      if (moved) { z.x = drag.zx + dx; z.y = drag.zy + dy; apply(); }
    }
  });
  const up = (e) => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (pts.size === 1) { const p = [...pts.values()][0]; drag = { ...p, zx: z.x, zy: z.y }; }
    if (pts.size === 0) drag = null;
  };
  ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => view.addEventListener(ev, up));
  view.addEventListener("wheel", (e) => { e.preventDefault(); const p = local(e); zoomAt(p.x, p.y, z.s * (e.deltaY < 0 ? 1.2 : 1 / 1.2)); }, { passive: false });
  view.addEventListener("dblclick", (e) => { const p = local(e); zoomAt(p.x, p.y, z.s < 2.5 ? z.s * 2 : 1); });

  const zoomCenter = (k) => zoomAt(view.clientWidth / 2, view.clientHeight / 2, z.s * k);
  $("adv-zoom-in").addEventListener("click", () => zoomCenter(1.6));
  $("adv-zoom-out").addEventListener("click", () => zoomCenter(1 / 1.6));
  $("adv-zoom-reset").addEventListener("click", () => fit(false));

  // Toucher un numéro
  stage.addEventListener("click", async (e) => {
    const el = e.target.closest(".adv-num");
    if (!el || moved || !cal) return;
    const n = +el.dataset.n;
    if (cal.opened[n - 1]) { showBon(n, false); return; }
    if (n > unlockedUpTo(cal)) {
      el.classList.remove("nope"); void el.offsetWidth; el.classList.add("nope");
      audio.sfx.wrong(); vibrate(20);
      toast(`Patience ! Le ${n} s'ouvrira le ${n} décembre ⏳`);
      return;
    }
    cal.opened[n - 1] = true;
    await db.saveCalendar(cal);
    audio.sfx.win(); vibrate([40, 50, 80]);
    confetti();
    refresh();
    const now = stage.querySelector(`.adv-num[data-n="${n}"]`);
    if (now) now.classList.add("found");
    setTimeout(() => showBon(n, true), 450);
  });

  // Indice : fait briller le numéro à chercher
  $("adv-hint").addEventListener("click", () => {
    const max = unlockedUpTo(cal);
    let n = 0;
    for (let i = 1; i <= max; i++) if (!cal.opened[i - 1]) { n = i; break; }
    if (!n) { toast(max ? "Tout est déjà trouvé ! 🌟" : "Rien à chercher pour l'instant 🎄"); return; }
    const el = stage.querySelector(`.adv-num[data-n="${n}"]`);
    el.classList.remove("hint"); void el.offsetWidth; el.classList.add("hint");
    audio.sfx.turn();
  });

  /* ---------- Bon cadeau ---------- */
  let bonShown = 0;
  function showBon(n, fresh) {
    bonShown = n;
    $("bon-num").textContent = n;
    $("bon-for").textContent = `Pour ${cal.child}`;
    $("bon-text").textContent = cal.bons[n - 1];
    $("bon-title").textContent = fresh ? "Bravo, tu l'as trouvé ! 🎉" : `Ton bon du ${n} décembre`;
    renderBonState();
    $("overlay-bon").hidden = false;
  }
  function renderBonState() {
    const used = cal.used[bonShown - 1];
    $("bon-ticket").classList.toggle("used", used);
    $("bon-stamp").hidden = !used;
    $("bon-use").textContent = used ? "↺ Annuler la validation" : "✓ Valider ce bon";
    $("bon-use").className = used ? "btn" : "btn good";
    $("bon-close").textContent = used ? "Fermer" : "Je le garde pour plus tard";
  }
  async function toggleUsed(n) {
    cal.used[n - 1] = !cal.used[n - 1];
    await db.saveCalendar(cal);
    if (cal.used[n - 1]) { audio.sfx.match(); vibrate(30); }
    renderBons();
  }
  $("bon-use").addEventListener("click", async () => { await toggleUsed(bonShown); renderBonState(); });
  $("bon-close").addEventListener("click", () => { $("overlay-bon").hidden = true; });

  /* ---------- Mes bons (sous le calendrier) ---------- */
  function renderBons() {
    const box = $("adv-bons-list");
    const got = cal.opened.map((o, i) => (o ? i + 1 : 0)).filter(Boolean);
    const left = got.filter((n) => !cal.used[n - 1]).length;
    $("adv-bons-count").textContent = got.length ? `${left} à utiliser · ${got.length - left} validé${got.length - left > 1 ? "s" : ""}` : "";
    if (!got.length) {
      box.replaceChildren(h("p", { class: "adv-bons-empty" }, "Trouve ton premier numéro pour gagner un bon ! 🎁"));
      return;
    }
    // les bons à utiliser d'abord, puis ceux déjà validés
    got.sort((a, b) => (cal.used[a - 1] - cal.used[b - 1]) || a - b);
    box.replaceChildren(...got.map((n) => {
      const used = cal.used[n - 1];
      return h("div", { class: "adv-bon-item" + (used ? " used" : "") },
        h("button", { class: "adv-bon-open", onclick: () => showBon(n, false), "aria-label": `Voir le bon ${n}` },
          h("span", { class: "adv-bon-n" }, String(n)),
          h("span", { class: "adv-bon-txt" }, cal.bons[n - 1])),
        h("button", {
          class: "adv-bon-check", role: "checkbox", "aria-checked": String(used), "aria-label": `Bon ${n} validé`,
          onclick: () => toggleUsed(n),
        }, h("i", {}, used ? "✓" : ""), h("small", {}, used ? "Validé" : "Valider")));
    }));
  }
  $("adv-back").addEventListener("click", () => ctx.goHome());

  /* =====================================================
     Réglages (⚙) : difficulté, test, refermer, supprimer
     ===================================================== */
  $("adv-edit").addEventListener("click", () => {
    $("adv-set-title").textContent = `Calendrier de ${cal.child}`;
    renderLevelSeg($("adv-set-level"), cal.level, async (id) => { cal.level = id; await db.saveCalendar(cal); refresh(); fit(true); });
    $("adv-test").setAttribute("aria-checked", String(!!cal.test));
    $("overlay-adv-set").hidden = false;
  });
  $("adv-set-close").addEventListener("click", () => { $("overlay-adv-set").hidden = true; });
  $("adv-test").addEventListener("click", async () => {
    cal.test = !cal.test;
    $("adv-test").setAttribute("aria-checked", String(cal.test));
    await db.saveCalendar(cal); refresh();
  });
  $("adv-reset").addEventListener("click", async () => {
    $("overlay-adv-set").hidden = true;
    if (!(await confirmBox(`Refermer toutes les cases de ${cal.child} ?`, "Refermer"))) return;
    cal.opened = new Array(24).fill(false);
    await db.saveCalendar(cal); refresh();
    toast("Toutes les cases sont refermées");
  });
  $("adv-del").addEventListener("click", async () => {
    $("overlay-adv-set").hidden = true;
    if (!(await confirmBox(`Supprimer le calendrier de ${cal.child} ?`))) return;
    await db.deleteCalendar(cal.id);
    toast("Calendrier supprimé");
    ctx.goHome();
  });

  /* ---------- Accueil : « Calendrier de Soso » ou « Nouveau » ---------- */
  async function tiles() {
    const list = await db.listCalendars().catch(() => []);
    return [
      ...list.map((c) => h("button", { class: "level advent-tile", onclick: () => open(c.id) },
        h("strong", {}, `🎄 Calendrier de ${c.child}`),
        h("small", {}, `${(c.opened || []).filter(Boolean).length} / 24 cases ouvertes`))),
      h("button", { class: "level advent-new", onclick: askName },
        h("strong", {}, "＋ Nouveau calendrier"), h("small", {}, "Il te demandera ton prénom")),
    ];
  }
  async function count() { return (await db.listCalendars().catch(() => [])).length; }

  return {
    tiles, count, askName, open,
    layout() { if ($("screen-advent").classList.contains("active")) fit(true); },
    stop() {},
  };
}
