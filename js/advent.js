/* CALENDRIER DE L'AVENT « Où est le numéro ? »
 * Un parent choisit une photo et y cache les numéros 1 à 24.
 * Chaque jour de décembre, l'enfant cherche le numéro du jour dans la photo (on peut zoomer)
 * et le touche pour ouvrir son bon : une idée sympa à avoir ou à faire. */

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
};

const LEVELS = {
  facile:    { name: "Facile",    size: 0.075, rot: 0,  cls: "lv-facile" },
  moyen:     { name: "Moyen",     size: 0.055, rot: 25, cls: "lv-moyen" },
  difficile: { name: "Difficile", size: 0.04,  rot: 45, cls: "lv-difficile" },
};

export function initAdvent(ctx) {
  const { $, h, show, toast, confirmBox, audio, vibrate, confetti, db, processImageFull } = ctx;
  let cal = null;            // calendrier en cours (joué ou modifié)
  let photoUrl = null;
  let isNew = false;

  const setPhotoUrl = (blob) => {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = blob ? URL.createObjectURL(blob) : null;
  };

  /* ---------- Dates ---------- */
  function unlockedUpTo(c) {
    if (c.test) return 24;
    const d = new Date(), m = d.getMonth();
    if (m === 11) return Math.min(24, d.getDate());
    if (m === 0) return 24;                       // en janvier on peut tout revoir
    return 0;
  }
  function todayText(c) {
    const d = new Date(), m = d.getMonth(), day = d.getDate();
    if (c.test) return "Mode test : toutes les cases sont ouvertes 🔓";
    if (m === 11 && day <= 24) {
      return c.opened[day - 1] ? `Bravo ! Le ${day} est ouvert. À demain 🎄` : `Aujourd'hui, trouve le ${day} ! 🔍`;
    }
    if (m === 11 || m === 0) return "Joyeux Noël ! Toutes les cases sont ouvertes 🎅";
    return "Rendez-vous le 1er décembre 🎄";
  }

  /* ---------- Placement automatique des numéros ---------- */
  function randomPositions(c) {
    const ratio = c.w / c.h, pos = [];
    const minD = 0.09;
    for (let n = 0; n < 24; n++) {
      let best = null, bestD = -1;
      for (let t = 0; t < 200; t++) {
        const p = { x: 0.06 + Math.random() * 0.88, y: 0.05 + Math.random() * 0.9 };
        const d = Math.min(1, ...pos.map((q) => Math.hypot((p.x - q.x) * ratio, p.y - q.y)));
        if (d > bestD) { best = p; bestD = d; }
        if (d >= minD) break;
      }
      best.r = (Math.random() * 2 - 1);            // rotation (multipliée selon la difficulté)
      pos.push(best);
    }
    return pos;
  }

  /* ---------- Dessin des numéros sur une photo ---------- */
  function drawNumbers(stage, c, { editing = false } = {}) {
    stage.querySelectorAll(".adv-num").forEach((e) => e.remove());
    const lv = LEVELS[c.level] || LEVELS.moyen;
    stage.className = `adv-stage ${lv.cls}${editing ? " editing" : ""}`;
    c.pos.forEach((p, i) => {
      const n = i + 1;
      const el = h("button", {
        class: "adv-num" + (c.opened[i] ? " open" : ""), "data-n": n, "aria-label": `Numéro ${n}`,
        style: { left: `${p.x * 100}%`, top: `${p.y * 100}%`, "--rot": `${editing ? 0 : p.r * lv.rot}deg` },
      }, String(n));
      stage.append(el);
    });
  }
  function sizeStage(stage, w, c) {
    const lv = LEVELS[c.level] || LEVELS.moyen;
    stage.style.width = `${w}px`;
    stage.style.height = `${(w * c.h) / c.w}px`;
    stage.style.setProperty("--fs", `${Math.max(12, w * lv.size)}px`);
  }

  /* =====================================================
     ÉCRAN ENFANT : chercher le numéro
     ===================================================== */
  const view = $("adv-view"), stage = $("adv-stage");
  const z = { s: 1, x: 0, y: 0, bw: 0, bh: 0 };

  async function open(id) {
    cal = await db.getCalendar(id);
    if (!cal) { toast("Calendrier introuvable"); ctx.goHome(); return; }
    setPhotoUrl(cal.photo);
    $("adv-img").src = photoUrl;
    $("adv-name").textContent = `Calendrier de ${cal.child}`;
    refreshPlay();
    show("advent");
    requestAnimationFrame(() => fit(true));
  }
  function refreshPlay() {
    $("adv-today").textContent = todayText(cal);
    $("adv-count").textContent = `${cal.opened.filter(Boolean).length} / 24 ⭐`;
    drawNumbers(stage, cal);
  }

  /** fill = true : la photo remplit tout l'écran (on la fait glisser pour explorer).
   *  fill = false : on voit toute la photo. */
  function fit(fill = true) {
    if (!cal) return;
    const vw = view.clientWidth, vh = view.clientHeight;
    const r = cal.w / cal.h;
    let w = vw, hh = vw / r;
    if (hh > vh) { hh = vh; w = vh * r; }
    z.bw = w; z.bh = hh;
    sizeStage(stage, w, cal);
    z.s = 1; z.x = (vw - w) / 2; z.y = (vh - hh) / 2;
    apply();
    if (fill === true) {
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
    if (e.isPrimary) { pts.clear(); pinch = null; }   // nouveau geste : on oublie les anciens doigts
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
    el.classList.add("open", "found");
    audio.sfx.win(); vibrate([40, 50, 80]);
    confetti();
    refreshPlay();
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

  function showBon(n, fresh) {
    $("bon-num").textContent = n;
    $("bon-for").textContent = `Pour ${cal.child}`;
    $("bon-text").textContent = cal.bons[n - 1] || DEFAULT_BONS[n - 1];
    $("bon-title").textContent = fresh ? "Bravo, tu l'as trouvé ! 🎉" : `Ton bon du ${n} décembre`;
    $("overlay-bon").hidden = false;
  }
  $("bon-close").addEventListener("click", () => { $("overlay-bon").hidden = true; });

  $("adv-back").addEventListener("click", () => ctx.goHome());
  $("adv-edit").addEventListener("click", async () => {
    if (!(await confirmBox("Réglages réservés aux parents (les bons sont visibles). Continuer ?", "Continuer"))) return;
    edit(cal.id);
  });

  /* =====================================================
     ÉCRAN PARENTS : créer / modifier
     ===================================================== */
  const pv = $("adv-pv");

  /** Met la photo de Noël avec les cachettes choisies à la main. */
  async function useNoelPhoto() {
    try {
      const blob = await fetch(NOEL.url).then((r) => { if (!r.ok) throw new Error(); return r.blob(); });
      cal.photo = blob; cal.w = NOEL.w; cal.h = NOEL.h;
      cal.pos = NOEL.pos.map(([x, y]) => ({ x, y, r: Math.random() * 2 - 1 }));
      setPhotoUrl(blob);
    } catch (_) { toast("Photo de Noël indisponible"); }
  }

  async function create() {
    isNew = true;
    cal = {
      id: db.newId(), created: Date.now(), child: "", photo: null, w: 3, h: 4, level: "moyen",
      pos: [], bons: DEFAULT_BONS.slice(), opened: new Array(24).fill(false), test: false,
    };
    setPhotoUrl(null);
    await useNoelPhoto();
    renderEdit();
    show("advent-edit");
    requestAnimationFrame(renderPreview);   // taille réelle connue seulement une fois l'écran affiché
    setTimeout(() => $("adv-child").focus(), 60);
  }
  async function edit(id) {
    isNew = false;
    cal = await db.getCalendar(id);
    setPhotoUrl(cal.photo);
    renderEdit();
    show("advent-edit");
    requestAnimationFrame(renderPreview);
  }

  function renderEdit() {
    $("adv-edit-title").textContent = isNew ? "Nouveau calendrier" : "Réglages du calendrier";
    $("adv-child").value = cal.child;
    $("adv-del").hidden = isNew;
    $("adv-level").replaceChildren(...Object.entries(LEVELS).map(([id, lv]) => h("button", {
      class: "seg-btn" + (cal.level === id ? " on" : ""), role: "radio", "aria-checked": String(cal.level === id),
      onclick: () => { cal.level = id; renderEdit(); },
    }, lv.name)));
    $("adv-test").setAttribute("aria-checked", String(!!cal.test));
    $("adv-photo-btn").textContent = cal.photo ? "📷 Changer la photo" : "📷 Choisir la photo";
    $("adv-shuffle").hidden = !cal.photo;
    renderPreview();
    if (!$("adv-bons").childElementCount) {
      $("adv-bons").replaceChildren(...DEFAULT_BONS.map((_, i) => h("label", { class: "bon-row" },
        h("span", { class: "bon-n" }, String(i + 1)),
        h("textarea", { class: "input bon-in", rows: "2", maxlength: "140", "data-i": i }))));
    }
    $("adv-bons").querySelectorAll(".bon-in").forEach((t) => { t.value = cal.bons[+t.dataset.i] || ""; });
  }

  function renderPreview() {
    const box = $("adv-preview");
    if (!cal.photo) { box.classList.add("empty"); pv.replaceChildren(); return; }
    box.classList.remove("empty");
    pv.replaceChildren(h("img", { src: photoUrl, alt: "", draggable: "false" }));
    if (!box.clientWidth) return;                 // écran pas encore affiché
    const w = Math.min(box.clientWidth, 440);
    sizeStage(pv, w, cal);
    drawNumbers(pv, cal, { editing: true });
  }

  // Déplacer un numéro du bout du doigt
  pv.addEventListener("pointerdown", (e) => {
    const el = e.target.closest(".adv-num");
    if (!el) return;
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
    el.classList.add("dragging");
    const i = +el.dataset.n - 1;
    const move = (ev) => {
      const r = pv.getBoundingClientRect();
      const x = Math.max(0.04, Math.min(0.96, (ev.clientX - r.left) / r.width));
      const y = Math.max(0.05, Math.min(0.95, (ev.clientY - r.top) / r.height));
      cal.pos[i] = { ...cal.pos[i], x, y };
      el.style.left = `${x * 100}%`; el.style.top = `${y * 100}%`;
    };
    const stop = () => {
      el.classList.remove("dragging");
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", stop);
      el.removeEventListener("pointercancel", stop);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", stop);
    el.addEventListener("pointercancel", stop);
  });

  $("adv-file").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    $("overlay-busy").hidden = false;
    $("busy-text").textContent = "Préparation de la photo…";
    try {
      const img = await processImageFull(f);
      cal.photo = img.blob; cal.w = img.w; cal.h = img.h;
      cal.pos = randomPositions(cal);
      setPhotoUrl(img.blob);
      db.askPersistence && db.askPersistence();
    } catch (_) { toast("Cette photo n'a pas pu être lue"); }
    $("overlay-busy").hidden = true;
    renderEdit();
  });
  $("adv-shuffle").addEventListener("click", () => { cal.pos = randomPositions(cal); renderPreview(); });
  $("adv-noel").addEventListener("click", async () => { await useNoelPhoto(); renderEdit(); toast("Photo de Noël et cachettes remises 🎄"); });
  $("adv-test").addEventListener("click", () => { cal.test = !cal.test; $("adv-test").setAttribute("aria-checked", String(cal.test)); });
  $("adv-reset").addEventListener("click", async () => {
    if (!(await confirmBox("Refermer toutes les cases ? L'enfant pourra les rouvrir.", "Refermer"))) return;
    cal.opened = new Array(24).fill(false);
    toast("Toutes les cases sont refermées");
  });

  function collect() {
    cal.child = $("adv-child").value.trim();
    $("adv-bons").querySelectorAll(".bon-in").forEach((t) => { cal.bons[+t.dataset.i] = t.value.trim() || DEFAULT_BONS[+t.dataset.i]; });
  }
  async function saveAndPlay() {
    collect();
    if (!cal.child) { toast("Écris le prénom de l'enfant ✏️"); $("adv-child").focus(); return; }
    if (!cal.photo) { toast("Choisis d'abord une photo 📷"); return; }
    await db.saveCalendar(cal);
    isNew = false;
    open(cal.id);
  }
  $("adv-save").addEventListener("click", saveAndPlay);
  $("adv-edit-back").addEventListener("click", async () => {
    collect();
    if (!isNew && cal.photo && cal.child) await db.saveCalendar(cal);
    ctx.goHome();
  });
  $("adv-del").addEventListener("click", async () => {
    if (!(await confirmBox(`Supprimer le calendrier de ${cal.child || "cet enfant"} ? (La photo reste dans ta galerie.)`))) return;
    await db.deleteCalendar(cal.id);
    toast("Calendrier supprimé");
    ctx.goHome();
  });

  /* ---------- Liste pour l'accueil ---------- */
  async function tiles() {
    const list = await db.listCalendars().catch(() => []);
    return [
      ...list.map((c) => h("button", { class: "level advent-tile", onclick: () => open(c.id) },
        h("strong", {}, `🎄 ${c.child}`),
        h("small", {}, `${c.opened.filter(Boolean).length} / 24 cases ouvertes`),
        h("span", { class: "best" }, todayText(c).replace(/ [^ ]+$/u, "")))),
      h("button", { class: "level advent-new", onclick: create },
        h("strong", {}, "＋ Nouveau calendrier"), h("small", {}, "Une photo, 24 numéros cachés")),
    ];
  }

  return {
    tiles, create, open,
    layout() {
      if ($("screen-advent").classList.contains("active")) fit(true);
      if ($("screen-advent-edit").classList.contains("active") && cal) renderPreview();
    },
    stop() { cal = null; },
  };
}
