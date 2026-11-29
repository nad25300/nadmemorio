/* Jeu PUZZLE : une photo de l'album est découpée en pièces mélangées.
 * On touche deux pièces pour les échanger, jusqu'à reconstituer la photo. */
export function initPuzzle(ctx) {
  const { $, h, show, audio, vibrate, fmtTime, shuffle } = ctx;
  const st = {
    active: false, done: false, album: null, level: null, src: "", n: 3,
    pieces: [], sel: null, moves: 0, seconds: 0, timer: null, started: false, W: 0, H: 0,
  };

  /* ---------- Mise en page ---------- */
  function layout() {
    if (!st.active) return;
    const wrap = $("pz-wrap");
    const W = Math.floor(Math.min(wrap.clientWidth, (wrap.clientHeight * 3) / 4, 520));
    const H = Math.floor((W * 4) / 3);
    st.W = W; st.H = H;
    const board = $("pz-board");
    board.style.width = `${W}px`; board.style.height = `${H}px`;
    const pw = W / st.n, ph = H / st.n;
    st.pieces.forEach((p) => {
      Object.assign(p.el.style, {
        width: `${pw}px`, height: `${ph}px`,
        backgroundSize: `${W}px ${H}px`,
        backgroundPosition: `${-(p.k % st.n) * pw}px ${-Math.floor(p.k / st.n) * ph}px`,
      });
      place(p);
    });
  }
  function place(p) {
    const pw = st.W / st.n, ph = st.H / st.n;
    p.el.style.transform = `translate(${(p.slot % st.n) * pw}px, ${Math.floor(p.slot / st.n) * ph}px)`;
  }

  /* ---------- Partie ---------- */
  function start(album, level, src) {
    stop();
    Object.assign(st, { active: true, done: false, album, level, src, n: level.n, sel: null, moves: 0, seconds: 0, started: false });
    const N = st.n * st.n;
    let order;   // order[case] = numéro de la pièce posée dans cette case
    do { order = shuffle([...Array(N).keys()]); } while (order.filter((k, i) => k === i).length > Math.floor(N / 8));

    st.pieces = order.map((k, slot) => {
      const el = h("button", { class: "pz-piece", "aria-label": `Pièce ${slot + 1}` });
      el.style.backgroundImage = `url("${src}")`;
      const p = { k, slot, el };
      el.addEventListener("click", () => tap(p));
      return p;
    });
    const board = $("pz-board");
    board.classList.remove("solved", "peek");
    board.replaceChildren(...st.pieces.map((p) => p.el), h("img", { class: "pz-model", src, alt: "" }));
    renderStats();
    show("puzzle");
    ctx.setBusy(true);
    ctx.setReplay(() => start(album, level, src));
    requestAnimationFrame(layout);
  }

  function tap(p) {
    if (!st.active || st.done) return;
    if (!st.started) { st.started = true; startTimer(); }
    if (!st.sel) { st.sel = p; p.el.classList.add("sel"); audio.sfx.flip(); return; }
    if (st.sel === p) { p.el.classList.remove("sel"); st.sel = null; return; }

    const a = st.sel;
    a.el.classList.remove("sel");
    st.sel = null;
    [a.slot, p.slot] = [p.slot, a.slot];
    a.el.style.zIndex = p.el.style.zIndex = "3";
    place(a); place(p);
    setTimeout(() => { a.el.style.zIndex = p.el.style.zIndex = ""; }, 320);
    st.moves++;

    const good = [a, p].filter((x) => x.k === x.slot);
    if (good.length) {
      audio.sfx.match(); vibrate(20);
      good.forEach((x) => { x.el.classList.remove("good"); void x.el.offsetWidth; x.el.classList.add("good"); });
    } else audio.sfx.flip();
    renderStats();
    if (st.pieces.every((x) => x.k === x.slot)) win();
  }

  function win() {
    st.done = true;
    stopTimer();
    $("pz-board").classList.add("solved");
    const { album, level, moves, seconds } = st;
    const N = st.n * st.n;
    setTimeout(() => {
      if (!st.active) return;
      const key = `pz:${album.id}:${level.id}`;
      const prev = ctx.settings.best[key];
      const record = !prev || moves < prev.moves || (moves === prev.moves && seconds < prev.seconds);
      if (record) { ctx.settings.best[key] = { moves, seconds }; ctx.save(); }
      const stars = moves <= N ? 3 : moves <= N * 1.6 ? 2 : 1;
      ctx.setBusy(false);
      ctx.showWin({
        stars,
        title: ["", "Photo reconstituée !", "Bien joué !", "Parfait !"][stars],
        text: `${N} pièces · ${moves} coups · ${fmtTime(seconds)}`,
        record,
      });
    }, 1100);
  }

  function renderStats() {
    const stat = (label, value) => h("div", { class: "stat" }, h("small", {}, label), h("strong", {}, value));
    const ok = st.pieces.filter((x) => x.k === x.slot).length;
    $("pz-stats").replaceChildren(
      stat("Coups", String(st.moves)),
      stat("Placées", `${ok}/${st.n * st.n}`),
      stat("Temps", fmtTime(st.seconds)));
  }

  function startTimer() {
    stopTimer();
    st.timer = setInterval(() => {
      st.seconds++;
      const t = $("pz-stats").lastElementChild;
      if (t) t.lastElementChild.textContent = fmtTime(st.seconds);
    }, 1000);
  }
  function stopTimer() { clearInterval(st.timer); st.timer = null; }

  function stop() { stopTimer(); st.active = false; }

  /* ---------- Boutons ---------- */
  const peek = $("pz-peek");
  const board = () => $("pz-board");
  peek.addEventListener("pointerdown", (e) => { e.preventDefault(); board().classList.add("peek"); });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => peek.addEventListener(ev, () => board().classList.remove("peek")));
  peek.addEventListener("contextmenu", (e) => e.preventDefault());

  $("pz-quit").addEventListener("click", async () => {
    if (st.started && !st.done && !(await ctx.confirmBox("Quitter le puzzle ?", "Quitter"))) return;
    ctx.goHome();
  });

  return {
    start, stop, layout,
    onHidden() { if (st.active && st.started && !st.done) stopTimer(); },
    onVisible() { if (st.active && st.started && !st.done && !st.timer) startTimer(); },
  };
}
