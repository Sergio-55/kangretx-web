/* Triples del Cangrejo · minijuego del Kangretx Old Stars
   La canasta se mueve; toca para tirar cuando pase por encima del balón.
   Canasta limpia = 3 puntos, tocando aro = 2. Tres fallos y se acaba. */
(function () {
  const API = "/api/ranking";
  const W = 360, H = 480;
  const BALL_X = W / 2, BALL_Y = 405, HOOP_Y = 118;
  const FLIGHT = 0.55, AFTER = 0.45;
  let G = null;
  const IMG = {};
  function cargarImg(src) { const im = new Image(); im.onload = () => { if (G) G.bg = null; }; im.src = src; return im; }
  const listo = (im) => im && im.complete && im.naturalWidth > 0;

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "#A3241B";
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

  function nuevoEstado() {
    return { phase: "start", pts: 0, vidas: 3, cestas: 0, t: 0, hoopPh: Math.random() * 6.28, speed: 1.5, dir: 1, amp: 118,
      ball: null, msgs: [], best: +(ls.get("kg_juego_best") || 0) };
  }

  function mount(root) {
    unmount();
    root.innerHTML = `
    <section class="juego" id="juego-root">
      <div><h2>Triples del Cangrejo</h2>
        <p class="note">Toca la pista para tirar cuando la canasta pase justo encima del balón. Canasta limpia: 3 puntos. Tocando aro: 2. Al tercer fallo se acaba la partida.</p></div>
      <div class="jg-stage" id="jg-stage">
        <canvas id="jg-canvas" width="${W}" height="${H}" aria-label="Minijuego: toca para tirar a canasta"></canvas>
        <div class="jg-hud"><span><b id="jg-pts">0</b> pts</span><span id="jg-vidas" aria-label="Vidas">●●●</span></div>
        <div class="jg-ov" id="jg-ov"></div>
      </div>
      <section class="card"><div class="row-between"><h2>Top 10</h2><span class="pill" id="jg-best"></span></div><ol class="jg-top" id="jg-top"><li class="note">Cargando ranking…</li></ol></section>
    </section>`;
    const cv = root.querySelector("#jg-canvas");
    if (!IMG.logo) { IMG.logo = cargarImg("logo.png"); IMG.spa = cargarImg("patrocinador.png"); }
    G = { root, cv, ctx: cv.getContext("2d"), s: nuevoEstado(), raf: 0, last: 0, top: [], mine: null };
    escalar();
    G.onResize = () => escalar();
    addEventListener("resize", G.onResize);
    G.onVis = () => { if (document.hidden) G.last = 0; };
    document.addEventListener("visibilitychange", G.onVis);
    root.querySelector("#jg-stage").addEventListener("pointerdown", (e) => {
      if (e.target.closest(".jg-ov") && G.s.phase !== "play") return;
      e.preventDefault(); tirar();
    });
    G.onKey = (e) => { if ((e.code === "Space" || e.key === " ") && G.s.phase === "play" && !e.target.closest("input")) { e.preventDefault(); tirar(); } };
    addEventListener("keydown", G.onKey);
    overlay();
    pintarBest();
    cargarTop();
    G.raf = requestAnimationFrame(loop);
  }

  function unmount() {
    if (!G) return;
    cancelAnimationFrame(G.raf);
    removeEventListener("resize", G.onResize);
    removeEventListener("keydown", G.onKey);
    document.removeEventListener("visibilitychange", G.onVis);
    G = null;
  }

  function escalar() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    G.cv.width = W * dpr; G.cv.height = H * dpr;
    G.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    G.dpr = dpr; G.bg = null;
  }

  /* ---------- lógica ---------- */
  function empezar() {
    const best = G.s.best;
    G.s = nuevoEstado(); G.s.best = best; G.s.phase = "play";
    overlay(); hud();
  }

  function tirar() {
    const s = G.s;
    if (s.phase !== "play" || s.ball) return;
    s.ball = { t: 0, stage: "up", res: null };
  }

  function hoopX(s) { return W / 2 + s.amp * Math.sin(s.hoopPh); }

  function update(dt) {
    const s = G.s;
    s.t += dt;
    s.hoopPh += s.speed * s.dir * dt;
    s.msgs = s.msgs.filter((m) => (m.t += dt) < 0.9);
    const b = s.ball;
    if (!b) return;
    b.t += dt;
    if (b.stage === "up" && b.t >= FLIGHT) {
      const dx = Math.abs(BALL_X - hoopX(s));
      if (dx < 9) { b.res = 3; s.msgs.push({ txt: "¡LIMPIA! +3", t: 0 }); }
      else if (dx < 25) { b.res = 2; s.msgs.push({ txt: "¡Dentro! +2", t: 0 }); }
      else { b.res = 0; s.vidas--; s.msgs.push({ txt: ["¡Al aire!", "¡Air ball!", "Ladrillo", "¡Fuera!"][Math.floor(Math.random() * 4)], t: 0, bad: true }); }
      if (b.res) {
        s.pts += b.res; s.cestas++;
        s.speed = Math.min(1.5 + s.cestas * 0.14, 5.2);
        if (Math.random() < 0.35) s.dir *= -1;
        s.amp = 92 + Math.random() * 40;
      }
      b.hx = hoopX(s); b.stage = "down"; b.t = 0; hud();
    } else if (b.stage === "down" && b.t >= AFTER) {
      s.ball = null;
      if (s.vidas <= 0) terminar();
    }
  }

  function terminar() {
    const s = G.s;
    s.phase = "over";
    if (s.pts > s.best) { s.best = s.pts; ls.set("kg_juego_best", String(s.pts)); pintarBest(); }
    overlay();
  }

  /* ---------- dibujo ---------- */
  function loop(ts) {
    if (!G) return;
    const dt = G.last ? Math.min((ts - G.last) / 1000, 0.05) : 0;
    G.last = ts;
    if (G.s.phase === "play") update(dt); else G.s.hoopPh += 0.9 * dt;
    draw();
    G.raf = requestAnimationFrame(loop);
  }

  function draw() {
    const c = G.ctx, s = G.s, brick = css("--brick");
    if (!G.bg) G.bg = arena();
    c.drawImage(G.bg, 0, 0, W, H);

    const hx = s.ball && s.ball.stage === "down" ? s.ball.hx : hoopX(s);
    // tablero
    c.fillStyle = "rgba(255,255,255,.92)"; c.strokeStyle = "#333"; c.lineWidth = 2;
    rr(c, hx - 52, HOOP_Y - 78, 104, 66, 6); c.fill(); c.stroke();
    c.strokeStyle = brick; c.lineWidth = 3; c.strokeRect(hx - 20, HOOP_Y - 48, 40, 30);
    // red (detrás)
    c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 1.5;
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(hx + i * 7.5, HOOP_Y); c.lineTo(hx + i * 4.5, HOOP_Y + 34); c.stroke(); }
    c.beginPath(); c.moveTo(hx - 18, HOOP_Y + 14); c.lineTo(hx + 18, HOOP_Y + 14); c.moveTo(hx - 14, HOOP_Y + 28); c.lineTo(hx + 14, HOOP_Y + 28); c.stroke();

    // balón
    const b = s.ball;
    let bx = BALL_X, by = BALL_Y, br = 22, front = true;
    if (b && b.stage === "up") {
      const k = b.t / FLIGHT, e = 1 - Math.pow(1 - k, 2.2);
      by = BALL_Y + (HOOP_Y - 14 - BALL_Y) * e - Math.sin(k * Math.PI) * 30;
      br = 22 - 9 * e; front = false;
    } else if (b && b.stage === "down") {
      const k = b.t / AFTER; br = 13; front = false;
      if (b.res) { bx = BALL_X; by = HOOP_Y - 6 + 70 * k * k; }
      else { const side = BALL_X < b.hx ? -1 : 1; bx = BALL_X + side * 60 * k; by = HOOP_Y - 14 + 120 * k * k - 40 * k; }
    }
    // aro trasero
    c.strokeStyle = brick; c.lineWidth = 4;
    c.beginPath(); c.ellipse(hx, HOOP_Y, 25, 6, 0, Math.PI, 2 * Math.PI); c.stroke();
    if (!front) bola(c, bx, by, br);
    // aro delantero
    c.beginPath(); c.ellipse(hx, HOOP_Y, 25, 6, 0, 0, Math.PI); c.stroke();
    if (front) {
      c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(BALL_X, BALL_Y + 24, 20, 5, 0, 0, 2 * Math.PI); c.fill();
      bola(c, bx, by, br);
    }
    // guía de tiro
    if (s.phase === "play" && !b) {
      c.setLineDash([4, 6]); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(BALL_X, BALL_Y - 30); c.lineTo(BALL_X, HOOP_Y + 40); c.stroke(); c.setLineDash([]);
    }
    // mensajes
    for (const m of s.msgs) {
      c.globalAlpha = 1 - m.t / 0.9;
      c.font = "700 26px Oswald, 'Arial Narrow', sans-serif"; c.textAlign = "center";
      c.lineWidth = 5; c.strokeStyle = "rgba(0,0,0,.35)"; c.strokeText(m.txt, W / 2, 230 - m.t * 40);
      c.fillStyle = m.bad ? "#fff" : "#FFE08A"; c.fillText(m.txt, W / 2, 230 - m.t * 40);
      c.globalAlpha = 1;
    }
  }

  /* Kangretx Arena: grada, marcador LED, parqué con la zona pintada y el escudo en el círculo central.
     Se dibuja una vez en un lienzo aparte y se reutiliza en cada fotograma. */
  function arena() {
    const dpr = G.dpr || 1, off = document.createElement("canvas");
    off.width = W * dpr; off.height = H * dpr;
    const c = off.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const brick = css("--brick"), cream = "#F6EBDD";
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

    // grada con público
    const STANDS = 62;
    const gs = c.createLinearGradient(0, 0, 0, STANDS);
    gs.addColorStop(0, "#1b0f0d"); gs.addColorStop(1, "#3a1714");
    c.fillStyle = gs; c.fillRect(0, 0, W, STANDS);
    const ropa = ["#A3241B", "#F6EBDD", "#7E2A1F", "#D8C3A0", "#2B1612", "#C93B2C", "#5b3a32"];
    for (let fila = 0; fila < 4; fila++) {
      const y = 12 + fila * 13;
      for (let x = 4 + (fila % 2) * 6; x < W; x += 12) {
        if (rnd() < 0.12) continue;
        c.fillStyle = ropa[Math.floor(rnd() * ropa.length)];
        c.beginPath(); c.arc(x, y + 6, 5, Math.PI, 0); c.fill();
        c.fillStyle = ["#e8b98f", "#c98d63", "#8d5a3b", "#f2cfae"][Math.floor(rnd() * 4)];
        c.beginPath(); c.arc(x, y, 3.2, 0, 2 * Math.PI); c.fill();
      }
    }
    // pancartas en la grada
    c.save(); c.font = "700 9px Oswald, 'Arial Narrow', sans-serif"; c.textAlign = "center";
    [[132, 33, "AÚPA KANGRETX"], [236, 20, "OLD STARS 4EVER"]].forEach(([x, y, t]) => {
      c.fillStyle = cream; c.fillRect(x - 36, y - 8, 72, 13);
      c.fillStyle = brick; c.fillText(t, x, y + 2);
    });
    c.restore();

    // marcador LED
    c.fillStyle = "#0e0807"; c.fillRect(0, STANDS, W, 18);
    c.fillStyle = brick; c.fillRect(0, STANDS, W, 2); c.fillRect(0, STANDS + 16, W, 2);
    c.save(); c.font = "600 10px Oswald, 'Arial Narrow', sans-serif"; c.textBaseline = "middle";
    const led = "KANGRETX ARENA  ·  JAPANESE HEAD SPA  ·  OLD STARS  ·  ";
    let x = -20; c.fillStyle = "#FFB37A";
    while (x < W) { c.fillText(led, x, STANDS + 9); x += c.measureText(led).width; }
    c.restore();

    // parqué
    const FL = STANDS + 18;
    const tablas = ["#d6a067", "#cf9860", "#dba66d", "#c99159", "#d39c63"];
    for (let px = 0, i = 0; px < W; px += 20, i++) {
      c.fillStyle = tablas[i % tablas.length]; c.fillRect(px, FL, 20, H - FL);
      c.fillStyle = "rgba(90,45,15,.10)";
      for (let py = FL + (i * 37) % 90; py < H; py += 90) c.fillRect(px, py, 20, 1);
    }
    c.fillStyle = "rgba(90,45,15,.16)";
    for (let px = 20; px < W; px += 20) c.fillRect(px, FL, 1, H - FL);
    // focos
    [[70, FL], [W - 70, FL], [W / 2, FL + 40]].forEach(([fx, fy]) => {
      const gl = c.createRadialGradient(fx, fy, 0, fx, fy, 220);
      gl.addColorStop(0, "rgba(255,240,210,.28)"); gl.addColorStop(1, "rgba(255,240,210,0)");
      c.fillStyle = gl; c.fillRect(0, FL, W, H - FL);
    });

    // zona pintada y líneas
    c.fillStyle = "rgba(163,36,27,.82)"; c.fillRect(W / 2 - 70, FL, 140, 300 - FL);
    c.beginPath(); c.arc(W / 2, 300, 70, 0, Math.PI); c.fillStyle = "rgba(163,36,27,.25)"; c.fill();
    c.strokeStyle = cream; c.lineWidth = 3;
    c.strokeRect(W / 2 - 70, FL, 140, 300 - FL);
    c.beginPath(); c.arc(W / 2, 300, 70, 0, Math.PI); c.stroke();
    c.setLineDash([9, 8]); c.beginPath(); c.arc(W / 2, 300, 70, Math.PI, 2 * Math.PI); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.moveTo(0, FL + 1.5); c.lineTo(W, FL + 1.5); c.stroke();
    c.beginPath(); c.arc(W / 2, FL, 205, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
    // texto en la zona
    c.save(); c.translate(W / 2, 255); c.fillStyle = "rgba(246,235,221,.85)";
    c.font = "700 15px Oswald, 'Arial Narrow', sans-serif"; c.textAlign = "center"; c.fillText("KANGRETX", 0, 0);
    c.restore();

    // círculo central con el escudo
    const CY = H + 30;
    c.beginPath(); c.arc(W / 2, CY, 96, Math.PI, 2 * Math.PI); c.fillStyle = "rgba(163,36,27,.16)"; c.fill();
    c.strokeStyle = cream; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.arc(W / 2, CY, 30, Math.PI, 2 * Math.PI); c.stroke();
    if (listo(IMG.logo)) {
      c.save(); c.globalAlpha = 0.22;
      const lw = 150, lh = lw * IMG.logo.naturalHeight / IMG.logo.naturalWidth;
      c.beginPath(); c.arc(W / 2, CY, 94, Math.PI, 2 * Math.PI); c.clip();
      c.drawImage(IMG.logo, W / 2 - lw / 2, CY - lh + 4, lw, lh); c.restore();
    }
    // rótulo del pabellón en la banda
    c.save(); c.translate(16, (FL + H) / 2 + 20); c.rotate(-Math.PI / 2);
    c.font = "700 13px Oswald, 'Arial Narrow', sans-serif"; c.textAlign = "center"; c.fillStyle = "rgba(126,42,31,.55)";
    c.fillText("KANGRETX ARENA", 0, 0); c.restore();
    c.save(); c.translate(W - 16, (FL + H) / 2 + 20); c.rotate(Math.PI / 2);
    c.font = "700 13px Oswald, 'Arial Narrow', sans-serif"; c.textAlign = "center"; c.fillStyle = "rgba(126,42,31,.55)";
    c.fillText("KANGRETX ARENA", 0, 0); c.restore();
    // patrocinador en el parqué
    if (listo(IMG.spa)) {
      c.save(); c.globalAlpha = 0.5;
      const sw = 70, sh = sw * IMG.spa.naturalHeight / IMG.spa.naturalWidth;
      c.drawImage(IMG.spa, W - sw - 26, H - sh - 18, sw, sh);
      c.drawImage(IMG.spa, 26, H - sh - 18, sw, sh); c.restore();
    }
    return off;
  }

  function bola(c, x, y, r) {
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.2, x, y, r);
    g.addColorStop(0, "#F7A25A"); g.addColorStop(1, "#C8551B");
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill();
    c.strokeStyle = "rgba(40,15,5,.85)"; c.lineWidth = Math.max(1.2, r / 10);
    c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.stroke();
    c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke();
    c.beginPath(); c.arc(x - r * 1.25, y, r * 0.95, -0.75, 0.75); c.stroke();
    c.beginPath(); c.arc(x + r * 1.25, y, r * 0.95, Math.PI - 0.75, Math.PI + 0.75); c.stroke();
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  /* ---------- interfaz ---------- */
  function hud() {
    if (!G) return;
    G.root.querySelector("#jg-pts").textContent = G.s.pts;
    G.root.querySelector("#jg-vidas").textContent = "●".repeat(Math.max(0, G.s.vidas)) + "○".repeat(3 - Math.max(0, G.s.vidas));
  }
  function pintarBest() {
    const el = G?.root.querySelector("#jg-best");
    if (el) el.textContent = G.s.best ? `Tu récord: ${G.s.best}` : "Sin récord todavía";
  }

  function overlay() {
    const ov = G.root.querySelector("#jg-ov"), s = G.s;
    if (s.phase === "play") { ov.hidden = true; ov.innerHTML = ""; return; }
    ov.hidden = false;
    if (s.phase === "start") {
      ov.innerHTML = `<div class="jg-card"><strong>¿Cuántos triples metes?</strong><p>La canasta se mueve. Toca la pista para tirar.</p><button class="btn" type="button" data-jg="play">Jugar</button></div>`;
    } else {
      const nombre = ls.get("kg_juego_nombre") || "";
      ov.innerHTML = `<div class="jg-card">
        <strong>${s.pts} puntos</strong><p>${s.cestas} canastas${s.pts && s.pts >= s.best ? " · ¡nuevo récord personal!" : ""}</p>
        ${s.pts > 0 ? `<form class="jg-form" id="jg-form">
          <label>Tu nombre para el ranking<input id="jg-nombre" maxlength="20" autocomplete="nickname" value="${esc(nombre)}" placeholder="Ej.: Magoo" required></label>
          <button class="btn" type="submit">Guardar en el ranking</button>
        </form>` : ""}
        <button class="btn ghost" type="button" data-jg="play">Jugar otra vez</button>
      </div>`;
      const f = ov.querySelector("#jg-form");
      if (f) f.addEventListener("submit", (e) => { e.preventDefault(); guardar(f); });
    }
    ov.querySelectorAll('[data-jg="play"]').forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); empezar(); }));
  }

  async function cargarTop() {
    try {
      const r = await fetch(API, { cache: "no-store" });
      const d = await r.json();
      if (!d.ok) throw 0;
      G && (G.top = d.top, pintarTop());
    } catch { const el = G?.root.querySelector("#jg-top"); if (el) el.innerHTML = `<li class="note">No se ha podido cargar el ranking.</li>`; }
  }

  async function guardar(f) {
    const nombre = f.querySelector("#jg-nombre").value.trim();
    if (!nombre) return;
    const btn = f.querySelector("button"); btn.disabled = true; btn.textContent = "Guardando…";
    ls.set("kg_juego_nombre", nombre);
    try {
      const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nombre, puntos: G.s.pts }) });
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || "Error");
      G.top = d.top; G.mine = nombre.toLowerCase(); pintarTop();
      const pos = d.top.findIndex((x) => x.nombre.toLowerCase() === G.mine);
      f.outerHTML = `<p class="jg-saved">${pos >= 0 ? `¡Estás en el top 10! Puesto ${pos + 1}.` : `Guardado. Tu mejor marca es ${d.mejor}; aún no entra en el top 10.`}</p>`;
    } catch (e) {
      btn.disabled = false; btn.textContent = "Guardar en el ranking";
      const p = f.querySelector(".jg-err") || f.appendChild(Object.assign(document.createElement("p"), { className: "jg-err" }));
      p.textContent = e.message && e.message !== "Error" ? e.message : "No se ha podido guardar. Inténtalo de nuevo.";
    }
  }

  function pintarTop() {
    const el = G?.root.querySelector("#jg-top"); if (!el) return;
    const mine = G.mine || (ls.get("kg_juego_nombre") || "").toLowerCase();
    el.innerHTML = G.top.length
      ? G.top.map((x, i) => `<li class="${x.nombre.toLowerCase() === mine ? "me" : ""}"><span class="pos">${i + 1}</span><span class="nm">${esc(x.nombre)}</span><span class="pt">${x.puntos}</span></li>`).join("")
      : `<li class="note">Nadie ha puntuado todavía. ¡Estrena el ranking!</li>`;
  }

  window.KJuego = { mount, unmount, mounted: () => !!G };
})();
