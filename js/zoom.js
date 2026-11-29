/* Jeu ZOOM MYSTÈRE : une photo de l'album apparaît très zoomée puis se dézoome peu à peu.
 * Le premier qui devine appuie sur son bouton. Plus on trouve tôt, plus on gagne de points (3, 2 ou 1). */
export function initZoom(ctx) {
  const { $, h, show, audio, vibrate, shuffle } = ctx;
  const MAX_ROUNDS = 10;
  const st = {
    active: false, album: null, level: null, srcs: [], round: 0, rounds: 0, players: [],
    phase: "", p: 0, raf: 0, last: 0, buzzer: -1, paused: false,
  };
  const img = () => $("zm-img");

  /* ---------- Mise en page ---------- */
  function layout() {
    if (!st.active) return;
    const wrap = $("zm-wrap");
    const W = Math.floor(Math.min(wrap.clientWidth, (wrap.clientHeight * 3) / 4, 520));
    Object.assign($("zm-frame").style, { width: `${W}px`, height: `${Math.floor((W * 4) / 3)}px` });
  }

  /* ---------- Partie ---------- */
  function start(album, level, srcs, players) {
    stop();
    Object.assign(st, {
      active: true, album, level, srcs: shuffle(srcs).slice(0, Math.min(MAX_ROUNDS, srcs.length)),
      round: 0, players: players.map((p) => ({ ...p, score: 0, locked: false })), paused: false,
    });
    st.rounds = st.srcs.length;
    show("zoom");
    ctx.setBusy(true);
    ctx.setReplay(() => start(album, level, srcs, players));
    requestAnimationFrame(() => { layout(); nextRound(); });
  }

  function nextRound() {
    if (!st.active) return;
    if (st.round >= st.rounds) { finish(); return; }
    const src = st.srcs[st.round++];
    st.p = 0; st.buzzer = -1;
    st.players.forEach((p) => { p.locked = false; });
    const im = img();
    im.style.transition = "none";
    im.style.transformOrigin = `${20 + Math.random() * 60}% ${20 + Math.random() * 60}%`;
    st.phase = "load";
    applyScale();
    im.src = src;
    setMsg(st.players.length > 1 ? "Qui trouve en premier ?" : "Qu'est-ce que c'est ?");
    renderHud(); renderActions();
    const go = () => { if (!st.active) return; st.phase = "zoom"; st.last = performance.now(); renderActions(); loop(); };
    (im.decode ? im.decode() : Promise.resolve()).then(go, go);
  }

  const scaleNow = () => Math.pow(st.level.zoom, 1 - st.p);
  function applyScale() {
    img().style.transform = `scale(${scaleNow()})`;
    $("zm-bar").style.width = `${(1 - st.p) * 100}%`;
  }
  function loop() {
    cancelAnimationFrame(st.raf);
    const tick = (t) => {
      if (!st.active || st.phase !== "zoom") return;
      const dt = Math.min(0.1, (t - st.last) / 1000);
      st.last = t;
      if (!st.paused) {
        st.p = Math.min(1, st.p + dt / st.level.dur);
        applyScale();
        if (st.p >= 1) { timeout(); return; }
      }
      st.raf = requestAnimationFrame(tick);
    };
    st.raf = requestAnimationFrame(tick);
  }
  function reveal() {
    const im = img();
    im.style.transition = "transform .7s cubic-bezier(.2,.8,.2,1)";
    im.style.transform = "scale(1)";
    $("zm-bar").style.width = "0%";
  }

  function buzz(i) {
    if (st.phase !== "zoom" || st.players[i].locked) return;
    cancelAnimationFrame(st.raf);
    st.phase = "judge"; st.buzzer = i;
    audio.sfx.turn(); vibrate(30);
    reveal();
    const p = st.players[i];
    setMsg(st.players.length > 1 ? `${p.name} a trouvé ?` : "Tu avais trouvé ?", p.color);
    renderHud(); renderActions();
  }

  function judge(ok) {
    const p = st.players[st.buzzer];
    const multi = st.players.length > 1;
    if (ok) {
      const pts = st.p < 1 / 3 ? 3 : st.p < 2 / 3 ? 2 : 1;
      p.score += pts;
      audio.sfx.match(); vibrate(40);
      ctx.announce(multi ? `+${pts} ${p.name}` : `+${pts} point${pts > 1 ? "s" : ""}`, p.color, 1100);
      st.phase = "reveal";
      setMsg(`Bravo${multi ? " " + p.name : ""} ! +${pts} point${pts > 1 ? "s" : ""}`, p.color);
    } else {
      p.locked = true;
      audio.sfx.wrong(); vibrate(15);
      if (st.players.every((x) => x.locked)) {
        st.phase = "reveal";
        setMsg(multi ? "Personne n'a trouvé 😅" : "Raté 😅");
      } else {                                      // on reprend le dézoom là où il en était
        const im = img();
        im.style.transition = "none";
        applyScale();
        st.phase = "zoom"; st.last = performance.now();
        setMsg(`Raté ! ${p.name} passe son tour`, p.color);
        loop();
      }
    }
    renderHud(); renderActions();
  }

  function timeout() {
    st.phase = "reveal";
    reveal();
    audio.sfx.wrong();
    setMsg("Temps écoulé ⏱");
    renderActions();
  }

  function finish() {
    cancelAnimationFrame(st.raf);
    st.phase = "end";
    ctx.setBusy(false);
    const max = st.rounds * 3;
    if (st.players.length > 1) {
      ctx.showWin({ ranking: st.players, unit: "point", text: `${st.rounds} photos · ${max} points en jeu` });
    } else {
      const score = st.players[0].score;
      const key = `zm:${st.album.id}:${st.level.id}`;
      const prev = ctx.settings.best[key];
      const record = !prev || score > prev.score;
      if (record) { ctx.settings.best[key] = { score }; ctx.save(); }
      const r = score / max;
      const stars = r >= 0.67 ? 3 : r >= 0.4 ? 2 : 1;
      ctx.showWin({
        stars,
        title: ["", "Pas mal !", "Bel œil !", "Œil de lynx !"][stars],
        text: `${score} points sur ${max}`,
        record: record && score > 0,
      });
    }
  }

  /* ---------- Affichage ---------- */
  function setMsg(text, color) {
    const m = $("zm-msg");
    m.textContent = text;
    m.style.setProperty("--c", color || "#a5b4fc");
  }

  function renderHud() {
    const stat = (label, value) => h("div", { class: "stat" }, h("small", {}, label), h("strong", {}, value));
    const multi = st.players.length > 1;
    $("zm-stats").replaceChildren(
      stat("Photo", `${st.round}/${st.rounds}`),
      ...(multi ? [] : [stat("Points", String(st.players[0].score))]));
    const hp = $("zm-players");
    hp.hidden = !multi;
    if (multi) {
      hp.style.setProperty("--n", st.players.length);
      hp.classList.toggle("many", st.players.length >= 3);
      hp.replaceChildren(...st.players.map((p, i) => h("div", {
        class: "player" + (i === st.buzzer ? " active" : "") + (p.locked ? " locked" : ""), style: { "--c": p.color },
      }, h("span", { class: "pname" }, p.name), h("strong", {}, String(p.score)))));
    }
  }

  function renderActions() {
    const box = $("zm-actions");
    const multi = st.players.length > 1;
    if (st.phase === "zoom" || st.phase === "load") {
      if (!multi) {
        box.className = "zm-actions one";
        box.replaceChildren(h("button", { class: "btn primary buzz", onclick: () => buzz(0) }, "✋ Je sais !"));
      } else {
        box.className = "zm-actions grid";
        box.style.setProperty("--n", st.players.length);
        box.replaceChildren(...st.players.map((p, i) => h("button", {
          class: "buzz-player", style: { "--c": p.color }, disabled: p.locked,
          onclick: () => buzz(i),
        }, p.locked ? "🔒" : "✋", h("span", {}, p.name))));
      }
    } else if (st.phase === "judge") {
      box.className = "zm-actions two";
      box.replaceChildren(
        h("button", { class: "btn bad", onclick: () => judge(false) }, "✗ Raté"),
        h("button", { class: "btn good", onclick: () => judge(true) }, "✓ Trouvé !"));
    } else if (st.phase === "reveal") {
      box.className = "zm-actions one";
      const last = st.round >= st.rounds;
      box.replaceChildren(h("button", { class: "btn primary", onclick: nextRound }, last ? "🏆 Voir les résultats" : "Photo suivante ▶"));
    } else box.replaceChildren();
  }

  function stop() { cancelAnimationFrame(st.raf); st.active = false; st.phase = ""; }

  $("zm-quit").addEventListener("click", async () => {
    st.paused = true;
    const quit = st.phase === "end" || (await ctx.confirmBox("Quitter le Zoom mystère ?", "Quitter"));
    st.paused = false; st.last = performance.now();
    if (quit) ctx.goHome();
  });

  return {
    start, stop, layout,
    onHidden() { st.paused = true; },
    onVisible() { st.paused = false; st.last = performance.now(); },
  };
}
