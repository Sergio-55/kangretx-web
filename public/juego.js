/* Triples del Cangrejo · minijuego del Kangretx Old Stars
   Mantén pulsado para cargar la fuerza y suelta para tirar cuando la canasta pase encima del balón.
   Variables: fuerza, posición de tiro, defensor, reloj de posesión, rachas, cuartos y balón dorado. */
(function () {
  const API = "/api/ranking";
  const W = 360, H = 480;
  const BALL_Y = 400, HOOP_Y = 118, DEF_Y = 262;
  const FLIGHT = 0.6, AFTER = 0.5, CLOCK = 8, POR_CUARTO = 6;
  let G = null;
  const IMG = {};
  function cargarImg(src) { const im = new Image(); im.onload = () => { if (G) G.bg = null; }; im.src = src; return im; }
  const listo = (im) => im && im.complete && im.naturalWidth > 0;

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "#A3241B";
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function nuevoEstado() {
    return {
      phase: "start", pts: 0, vidas: 3, cestas: 0, tiros: 0, racha: 0, mejorRacha: 0, cuarto: 1,
      hoopPh: Math.random() * 6.28, speed: 1.4, dir: 1, amp: 115, flipIn: 2.5,
      bx: W / 2, oro: false, clock: CLOCK,
      charging: false, pow: 0, powT: 0,
      def: { x: W / 2 + 60, dir: 1, v: 70 },
      ball: null, msgs: [], best: +(ls.get("kg_juego_best") || 0),
    };
  }
  const mult = (s) => (s.racha >= 6 ? 3 : s.racha >= 3 ? 2 : 1);
  const ventana = (s) => { const w = s.cuarto >= 3 ? 0.13 : 0.18; return [0.7 - w / 2, 0.7 + w / 2]; };

  function mount(root) {
    unmount();
    root.innerHTML = `
    <section class="juego" id="juego-root">
      <div><h2>Triples del Cangrejo</h2>
        <p class="note">Mantén pulsado para cargar la fuerza y suelta en la zona verde cuando la canasta pase encima del balón. Tienes 8 segundos por tiro y 3 vidas.</p></div>
      <div class="jg-stage" id="jg-stage">
        <canvas id="jg-canvas" width="${W}" height="${H}" aria-label="Minijuego: mantén pulsado y suelta para tirar a canasta"></canvas>
        <div class="jg-hud">
          <span class="jg-l"><span><b id="jg-pts">0</b> pts</span><span class="jg-mult" id="jg-mult" hidden></span></span>
          <span class="jg-c"><span id="jg-cuarto">1º C</span><span class="jg-clock" id="jg-clock">8</span></span>
          <span id="jg-vidas" aria-label="Vidas">●●●</span>
        </div>
        <div class="jg-ov" id="jg-ov"></div>
      </div>
      <details class="card jg-reglas"><summary>Cómo se juega</summary>
        <ul>
          <li><b>Fuerza:</b> mantén pulsado y suelta con la barra en la zona verde. Corto es fallo; largo va al tablero y solo entra si estás bien alineado.</li>
          <li><b>Puntería:</b> suelta cuando la canasta pase encima del balón. Limpia vale 3; tocando aro o con tablero, 2.</li>
          <li><b>Posición:</b> después de cada canasta el balón cambia de sitio.</li>
          <li><b>Racha:</b> 3 seguidas = ×2; 6 seguidas = ×3. Un fallo la corta.</li>
          <li><b>Cuartos:</b> cada ${POR_CUARTO} canastas empieza un cuarto nuevo. En el 2º sale un defensor que tapona, en el 3º la zona verde se estrecha y en el 4º la canasta cambia de sentido sin avisar.</li>
          <li><b>Reloj:</b> 8 segundos por tiro. Si se acaba, cuenta como fallo.</li>
          <li><b>Balón dorado</b> (Japanese Head Spa): si lo metes, +5 puntos y recuperas una vida.</li>
        </ul>
      </details>
      <section class="card"><div class="row-between"><h2>Top 10</h2><span class="pill" id="jg-best"></span></div><ol class="jg-top" id="jg-top"><li class="note">Cargando ranking…</li></ol></section>
    </section>`;
    const cv = root.querySelector("#jg-canvas");
    if (!IMG.logo) { IMG.logo = cargarImg("logo.png"); IMG.spa = cargarImg("patrocinador.png"); }
    G = { root, cv, ctx: cv.getContext("2d"), s: nuevoEstado(), raf: 0, last: 0, top: [], mine: null };
    escalar();
    G.onResize = () => escalar();
    addEventListener("resize", G.onResize);
    G.onVis = () => { if (document.hidden) { G.last = 0; if (G.s.charging) soltar(); } };
    document.addEventListener("visibilitychange", G.onVis);
    const stage = root.querySelector("#jg-stage");
    stage.addEventListener("pointerdown", (e) => {
      if (G.s.phase !== "play") return;
      e.preventDefault(); cargar();
    });
    G.onUp = () => { if (G && G.s.charging) soltar(); };
    addEventListener("pointerup", G.onUp);
    addEventListener("pointercancel", G.onUp);
    stage.addEventListener("contextmenu", (e) => e.preventDefault());
    G.onKey = (e) => {
      if (e.code !== "Space" || G.s.phase !== "play" || e.target.closest("input,button,summary")) return;
      e.preventDefault();
      if (e.type === "keydown" && !e.repeat) cargar();
      if (e.type === "keyup") soltar();
    };
    addEventListener("keydown", G.onKey);
    addEventListener("keyup", G.onKey);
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
    removeEventListener("keyup", G.onKey);
    removeEventListener("pointerup", G.onUp);
    removeEventListener("pointercancel", G.onUp);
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

  function cargar() {
    const s = G.s;
    if (s.phase !== "play" || s.ball || s.charging) return;
    s.charging = true; s.powT = 0; s.pow = 0;
  }

  function soltar() {
    const s = G.s;
    if (!s.charging) return;
    s.charging = false;
    s.tiros++;
    s.ball = { t: 0, stage: "up", pow: s.pow, res: null, checkedDef: false, blocked: false };
  }

  const hoopX = (s) => W / 2 + s.amp * Math.sin(s.hoopPh);
  const msg = (s, txt, bad, big) => s.msgs.push({ txt, t: 0, bad, big });

  function fallo(s, txt) {
    s.vidas--; s.racha = 0;
    msg(s, txt, true);
  }

  function nuevaPosesion(s) {
    s.clock = CLOCK;
    s.oro = Math.random() < 0.12 && s.cestas > 0;
  }

  function update(dt) {
    const s = G.s;
    // canasta
    s.hoopPh += s.speed * s.dir * dt;
    if (s.cuarto >= 4) { s.flipIn -= dt; if (s.flipIn <= 0) { s.dir *= -1; s.flipIn = 1.2 + Math.random() * 2; } }
    // defensor
    if (s.cuarto >= 2) {
      const d = s.def; d.x += d.dir * d.v * dt;
      if (d.x < 40) { d.x = 40; d.dir = 1; } else if (d.x > W - 40) { d.x = W - 40; d.dir = -1; }
    }
    // barra de fuerza (sube y baja)
    if (s.charging) { s.powT += dt; const ph = (s.powT / 0.9) % 2; s.pow = ph < 1 ? ph : 2 - ph; }
    // reloj de posesión
    if (!s.ball) {
      s.clock -= dt;
      if (s.clock <= 0) {
        s.charging = false; fallo(s, "¡Fin de posesión!");
        hud(); nuevaPosesion(s);
        if (s.vidas <= 0) terminar();
      }
    }
    s.msgs = s.msgs.filter((m) => (m.t += dt) < (m.big ? 1.4 : 0.9));

    const b = s.ball;
    if (!b) return;
    b.t += dt;
    if (b.stage === "up") {
      // tapón: el balón cruza la altura del defensor
      const k = b.t / FLIGHT;
      if (s.cuarto >= 2 && !b.checkedDef && k > 0.42) {
        b.checkedDef = true;
        if (Math.abs(s.bx - s.def.x) < 26) {
          b.blocked = true; b.stage = "down"; b.t = 0; b.res = 0; b.hx = hoopX(s); b.side = s.bx < s.def.x ? -1 : 1;
          fallo(s, "¡TAPÓN!"); hud(); return;
        }
      }
      if (b.t >= FLIGHT) resolver(s, b);
    } else if (b.stage === "down" && b.t >= AFTER) {
      s.ball = null;
      if (s.vidas <= 0) terminar(); else nuevaPosesion(s);
    }
  }

  function resolver(s, b) {
    const [lo, hi] = ventana(s);
    const dx = Math.abs(s.bx - hoopX(s));
    let base = 0, txt = "", tipo = "";
    if (b.pow < lo) { tipo = "corto"; }
    else if (b.pow > hi) { tipo = "largo"; if (dx < 15) { base = 2; txt = "¡Con tablero! +2"; } }
    else if (dx < 9) { base = 3; txt = "¡LIMPIA! +3"; }
    else if (dx < 25) { base = 2; txt = "¡Dentro! +2"; }
    b.tipo = tipo; b.res = base; b.hx = hoopX(s); b.stage = "down"; b.t = 0;
    if (base) {
      s.racha++; s.mejorRacha = Math.max(s.mejorRacha, s.racha);
      const m = mult(s), ganados = base * m + (s.oro ? 5 : 0);
      s.pts += ganados; s.cestas++;
      msg(s, m > 1 ? `${txt.replace(/\+\d/, "")} +${base}×${m}` : txt);
      if (s.racha === 3) msg(s, "¡EN RACHA! ×2", false, true);
      if (s.racha === 6) msg(s, "¡ON FIRE! ×3", false, true);
      if (s.oro) { s.vidas = Math.min(3, s.vidas + 1); msg(s, "Balón dorado: +5 y +1 vida", false, true); }
      const q = Math.min(4, 1 + Math.floor(s.cestas / POR_CUARTO));
      if (q > s.cuarto) {
        s.cuarto = q;
        msg(s, ["", "", "2º CUARTO · ¡Cuidado con el defensor!", "3º CUARTO · Zona verde más estrecha", "4º CUARTO · La canasta cambia de sentido"][q], false, true);
        if (q >= 3) s.def.v = 105;
      }
      s.speed = Math.min(1.4 + s.cestas * 0.1, 4.6);
      if (Math.random() < 0.35) s.dir *= -1;
      s.amp = 92 + Math.random() * 40;
      s.bx = clamp(W / 2 + (Math.random() * 2 - 1) * 105, 60, W - 60);
    } else {
      fallo(s, tipo === "corto" ? "¡Corto! Air ball" : tipo === "largo" ? "¡Largo! Rebota en el tablero" : ["¡Fuera!", "Ladrillo", "¡Al aro y fuera!"][Math.floor(Math.random() * 3)]);
    }
    hud();
  }

  function terminar() {
    const s = G.s;
    s.phase = "over"; s.charging = false;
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
    if (G.s.phase === "play") reloj();
    G.raf = requestAnimationFrame(loop);
  }

  function reloj() {
    const el = G.root.querySelector("#jg-clock"); if (!el) return;
    const v = Math.max(0, Math.ceil(G.s.clock));
    if (el.textContent !== String(v)) el.textContent = v;
    el.classList.toggle("warn", G.s.clock <= 3 && !G.s.ball);
  }

  function draw() {
    const c = G.ctx, s = G.s, brick = css("--brick");
    if (!G.bg) G.bg = arena();
    c.drawImage(G.bg, 0, 0, W, H);

    const b = s.ball;
    const hx = b && b.stage === "down" ? b.hx : hoopX(s);
    // tablero
    c.fillStyle = "rgba(255,255,255,.92)"; c.strokeStyle = "#333"; c.lineWidth = 2;
    rr(c, hx - 52, HOOP_Y - 78, 104, 66, 6); c.fill(); c.stroke();
    c.strokeStyle = brick; c.lineWidth = 3; c.strokeRect(hx - 20, HOOP_Y - 48, 40, 30);
    // red
    c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 1.5;
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(hx + i * 7.5, HOOP_Y); c.lineTo(hx + i * 4.5, HOOP_Y + 34); c.stroke(); }
    c.beginPath(); c.moveTo(hx - 18, HOOP_Y + 14); c.lineTo(hx + 18, HOOP_Y + 14); c.moveTo(hx - 14, HOOP_Y + 28); c.lineTo(hx + 14, HOOP_Y + 28); c.stroke();

    // defensor (desde el 2º cuarto)
    if (s.cuarto >= 2 && s.phase !== "start") cangrejo(c, s.def.x, DEF_Y, b && b.blocked && b.stage === "down");

    // trayectoria del balón
    let bx = s.bx, by = BALL_Y, br = 22, front = true;
    if (b && b.stage === "up") {
      const k = b.t / FLIGHT;
      const [lo, hi] = ventana(s);
      const topY = b.pow < lo ? HOOP_Y + 70 + (lo - b.pow) * 260 : b.pow > hi ? HOOP_Y - 44 : HOOP_Y - 14;
      const e = 1 - Math.pow(1 - k, 2.2);
      by = BALL_Y + (topY - BALL_Y) * e - Math.sin(k * Math.PI) * 30;
      br = 22 - 9 * e; front = false;
    } else if (b && b.stage === "down") {
      const k = b.t / AFTER; br = 13; front = false;
      if (b.blocked) { bx = s.bx + b.side * 90 * k; by = DEF_Y - 10 + 160 * k * k - 60 * k; br = 16; }
      else if (b.res) { bx = s.bx; by = HOOP_Y - 6 + 70 * k * k; }
      else if (b.tipo === "corto") { bx = s.bx; by = HOOP_Y + 70 + 200 * k * k; br = 15; }
      else { const side = s.bx < b.hx ? -1 : 1; bx = s.bx + side * 60 * k; by = HOOP_Y - 14 + 120 * k * k - 40 * k; }
    }
    // aro trasero
    c.strokeStyle = brick; c.lineWidth = 4;
    c.beginPath(); c.ellipse(hx, HOOP_Y, 25, 6, 0, Math.PI, 2 * Math.PI); c.stroke();
    if (!front) bola(c, bx, by, br, s.oro, mult(s) > 1);
    c.beginPath(); c.ellipse(hx, HOOP_Y, 25, 6, 0, 0, Math.PI); c.stroke();
    if (front) {
      c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(s.bx, BALL_Y + 24, 20, 5, 0, 0, 2 * Math.PI); c.fill();
      bola(c, bx, by, br, s.oro, mult(s) > 1);
    }
    // guía de tiro
    if (s.phase === "play" && !b) {
      c.setLineDash([4, 6]); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(s.bx, BALL_Y - 30); c.lineTo(s.bx, HOOP_Y + 40); c.stroke(); c.setLineDash([]);
    }
    // barra de fuerza
    if (s.phase === "play" && !b) barra(c, s);
    // mensajes
    let fila = 0;
    for (const m of s.msgs) {
      const life = m.big ? 1.4 : 0.9;
      c.globalAlpha = 1 - m.t / life;
      c.font = `700 ${m.big ? 21 : 26}px Oswald, 'Arial Narrow', sans-serif`; c.textAlign = "center";
      const y = (m.big ? 300 : 225) - m.t * 30 + fila * 4;
      c.lineWidth = 5; c.strokeStyle = "rgba(0,0,0,.4)"; c.strokeText(m.txt, W / 2, y);
      c.fillStyle = m.bad ? "#fff" : m.big ? "#FFD25E" : "#FFE08A"; c.fillText(m.txt, W / 2, y);
      c.globalAlpha = 1; fila++;
    }
  }

  function barra(c, s) {
    const [lo, hi] = ventana(s), x = 32, y = 440, w = W - 64, h = 12;
    c.fillStyle = "rgba(20,10,8,.55)"; rr(c, x - 3, y - 3, w + 6, h + 6, 8); c.fill();
    c.fillStyle = "rgba(255,255,255,.25)"; c.fillRect(x, y, w, h);
    c.fillStyle = "rgba(90,200,120,.9)"; c.fillRect(x + w * lo, y, w * (hi - lo), h);
    c.fillStyle = "rgba(255,140,90,.55)"; c.fillRect(x + w * hi, y, w * (1 - hi), h);
    c.font = "600 10px Oswald, 'Arial Narrow', sans-serif"; c.fillStyle = "#fff"; c.textAlign = "left";
    c.fillText(s.charging ? "SUELTA EN LA ZONA VERDE" : "MANTÉN PULSADO PARA CARGAR", x, y - 7);
    if (s.charging) {
      const px = x + w * s.pow;
      c.fillStyle = "#fff"; c.strokeStyle = "#1b0f0d"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(px, y - 4); c.lineTo(px - 6, y - 11); c.lineTo(px + 6, y - 11); c.closePath(); c.fill(); c.stroke();
      c.fillRect(px - 1.5, y - 2, 3, h + 4);
    }
  }

  function cangrejo(c, x, y, celebra) {
    const rojo = "#C93B2C", oscuro = "#7E2A1F";
    c.save(); c.translate(x, y);
    c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(0, 20, 26, 6, 0, 0, 2 * Math.PI); c.fill();
    c.strokeStyle = oscuro; c.lineWidth = 3; c.lineCap = "round";
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(sd * 12, 6 + i * 4); c.lineTo(sd * 24, 12 + i * 4); c.lineTo(sd * 28, 20 + i * 2); c.stroke(); }
    // brazos arriba para taponar
    for (const sd of [-1, 1]) {
      c.beginPath(); c.moveTo(sd * 14, -2); c.lineTo(sd * 24, celebra ? -30 : -20); c.stroke();
      c.fillStyle = rojo; c.beginPath(); c.ellipse(sd * 26, celebra ? -36 : -27, 8, 10, sd * 0.4, 0, 2 * Math.PI); c.fill();
      c.strokeStyle = oscuro; c.lineWidth = 2; c.beginPath(); c.moveTo(sd * 26, celebra ? -44 : -35); c.lineTo(sd * 26, celebra ? -34 : -25); c.stroke(); c.lineWidth = 3;
    }
    c.fillStyle = rojo; c.beginPath(); c.ellipse(0, 4, 18, 13, 0, 0, 2 * Math.PI); c.fill();
    c.strokeStyle = oscuro; c.lineWidth = 2; c.stroke();
    for (const sd of [-1, 1]) {
      c.strokeStyle = oscuro; c.beginPath(); c.moveTo(sd * 6, -6); c.lineTo(sd * 7, -14); c.stroke();
      c.fillStyle = "#fff"; c.beginPath(); c.arc(sd * 7, -16, 4, 0, 2 * Math.PI); c.fill();
      c.fillStyle = "#111"; c.beginPath(); c.arc(sd * 7 + 1, -16, 2, 0, 2 * Math.PI); c.fill();
    }
    c.fillStyle = "#F6EBDD"; c.font = "700 8px Oswald, 'Arial Narrow', sans-serif"; c.textAlign = "center"; c.fillText("DEF", 0, 8);
    c.restore();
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
    [[100, 48, "AÚPA KANGRETX"], [262, 48, "OLD STARS 4EVER"]].forEach(([x, y, t]) => {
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

  function bola(c, x, y, r, oro, fuego) {
    if (fuego) {
      const gl = c.createRadialGradient(x, y, r * 0.6, x, y + r * 0.6, r * 2.4);
      gl.addColorStop(0, "rgba(255,170,40,.75)"); gl.addColorStop(1, "rgba(255,60,0,0)");
      c.fillStyle = gl; c.beginPath(); c.arc(x, y + r * 0.6, r * 2.4, 0, 2 * Math.PI); c.fill();
    }
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.2, x, y, r);
    if (oro) { g.addColorStop(0, "#FFF2B0"); g.addColorStop(1, "#C9961E"); }
    else { g.addColorStop(0, "#F7A25A"); g.addColorStop(1, "#C8551B"); }
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill();
    c.strokeStyle = oro ? "rgba(90,60,5,.85)" : "rgba(40,15,5,.85)"; c.lineWidth = Math.max(1.2, r / 10);
    c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.stroke();
    c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke();
    c.beginPath(); c.arc(x - r * 1.25, y, r * 0.95, -0.75, 0.75); c.stroke();
    c.beginPath(); c.arc(x + r * 1.25, y, r * 0.95, Math.PI - 0.75, Math.PI + 0.75); c.stroke();
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }


  /* ---------- interfaz ---------- */
  function hud() {
    if (!G) return;
    const s = G.s, m = mult(s);
    G.root.querySelector("#jg-pts").textContent = s.pts;
    G.root.querySelector("#jg-vidas").textContent = "●".repeat(Math.max(0, s.vidas)) + "○".repeat(3 - Math.max(0, s.vidas));
    G.root.querySelector("#jg-cuarto").textContent = `${s.cuarto}º C`;
    const me = G.root.querySelector("#jg-mult");
    me.hidden = m < 2; me.textContent = `×${m}`;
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
      ov.innerHTML = `<div class="jg-card"><strong>Kangretx Arena</strong>
        <p><b>Mantén pulsado</b> para cargar la fuerza y <b>suelta en verde</b> cuando la canasta pase encima del balón.</p>
        <p>Rachas, defensor, reloj de 8 s y balón dorado. Más abajo tienes todas las reglas.</p>
        <button class="btn" type="button" data-jg="play">Jugar</button></div>`;
    } else {
      const nombre = ls.get("kg_juego_nombre") || "";
      const pct = s.tiros ? Math.round((s.cestas / s.tiros) * 100) : 0;
      ov.innerHTML = `<div class="jg-card">
        <strong>${s.pts} puntos</strong>
        <p>${s.cestas} canastas de ${s.tiros} tiros (${pct}%) · mejor racha ${s.mejorRacha} · llegaste al ${s.cuarto}º cuarto${s.pts && s.pts >= s.best ? "<br>¡Nuevo récord personal!" : ""}</p>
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
