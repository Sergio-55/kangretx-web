/* Trivial Kangretx · segundo minijuego del Kangretx Old Stars
   10 preguntas (NBA, Euroliga, ACB y Selección, Kangretx), 20 segundos por pregunta.
   Acierto: 100 puntos + 5 por cada segundo que sobre. Racha de 3 aciertos o más: +50 por pregunta.
   Las preguntas están en trivial-preguntas.js; algunas del Kangretx se generan con datos.js. */
(function () {
  const API = "/api/ranking?juego=trivial";
  const TIEMPO = 20;
  const REPARTO = { nba: 3, euroliga: 3, acb: 2, kangretx: 2 };
  const CAT = { nba: "NBA", euroliga: "Euroliga", acb: "ACB y Selección", kangretx: "Kangretx" };
  let T = null;

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const barajar = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const tc = (s) => String(s || "").toLowerCase().replace(/(^|[\s\-.])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());

  // Preguntas del Kangretx que salen de datos.js (siempre al día)
  function dinamicas() {
    const D = window.DATOS; if (!D) return [];
    const out = [];
    const nom = (id) => (D.jugadores || []).find((j) => j.id === id)?.nombre || id;
    const tot = {};
    for (const g of Object.values(D.stats || {})) for (const [id, l] of Object.entries(g)) {
      const t = tot[id] || (tot[id] = { pts: 0, t3: 0 });
      t.pts += 2 * (+l.t2 || 0) + 3 * (+l.t3 || 0) + (+l.tl || 0); t.t3 += +l.t3 || 0;
    }
    for (const [k, txt] of [["pts", "puntos"], ["t3", "triples"]]) {
      const r = Object.entries(tot).sort((a, b) => b[1][k] - a[1][k]);
      if (r.length >= 4 && r[0][1][k] > r[1][1][k]) {
        out.push({ c: "kangretx", p: k === "pts" ? "¿Quién es el máximo anotador del Kangretx esta temporada?" : "¿Quién ha metido más triples en el Kangretx esta temporada?",
          r: [nom(r[0][0]), ...r.slice(1, 4).map((x) => nom(x[0]))], d: `${r[0][1][k]} ${txt} hasta la última jornada.` });
      }
    }
    const cl = D.clasi || [];
    const i = cl.findIndex((x) => /kangretx/i.test(x.equipo));
    if (i >= 0 && cl.length >= 4) {
      const pos = i + 1, ops = new Set([pos]);
      for (const d of [1, -1, 2, -2, 3, -3]) { const v = pos + d; if (v >= 1 && v <= cl.length && ops.size < 4) ops.add(v); }
      out.push({ c: "kangretx", p: `¿En qué puesto va el Kangretx en la clasificación tras la jornada ${D.ajustes?.clasificacion_jornada || "más reciente"}?`,
        r: [...ops].map((v) => v + "º"), d: `${cl[i].pts} puntos: ${cl[i].g} victorias y ${cl[i].p} derrotas.` });
    }
    const jug = (D.partidos || []).filter((p) => p.nos != null && p.ellos != null && !p.descanso).sort((a, b) => b.fecha.localeCompare(a.fecha));
    if (jug.length) {
      const u = jug[0], ok = `${u.nos}–${u.ellos}`, ops = new Set([ok]);
      for (const [a, b] of [[u.ellos, u.nos], [u.nos + 4, u.ellos], [u.nos, u.ellos + 5], [u.nos - 3, u.ellos + 2]]) if (ops.size < 4) ops.add(`${a}–${b}`);
      out.push({ c: "kangretx", p: `¿Cómo acabó el último partido del Kangretx, contra ${tc(u.rival)}? (Kangretx primero)`, r: [...ops], d: u.nos > u.ellos ? "Victoria." : "Derrota." });
    }
    return out;
  }

  function preparar() {
    const pool = [...(window.TRIVIAL || []), ...dinamicas()].filter((q) => q && q.p && Array.isArray(q.r) && q.r.length >= 2);
    const vistas = new Set(JSON.parse(ls.get("kg_trivial_vistas") || "[]"));
    let sel = [];
    for (const [c, n] of Object.entries(REPARTO)) {
      const deCat = pool.filter((q) => q.c === c);
      const nuevas = barajar(deCat.filter((q) => !vistas.has(q.p))), viejas = barajar(deCat.filter((q) => vistas.has(q.p)));
      sel.push(...[...nuevas, ...viejas].slice(0, n));
    }
    if (sel.length < 10) sel.push(...barajar(pool.filter((q) => !sel.includes(q))).slice(0, 10 - sel.length));
    sel = barajar(sel);
    // recuerda las últimas preguntas vistas para no repetir enseguida
    const nv = [...vistas, ...sel.map((q) => q.p)].slice(-120);
    ls.set("kg_trivial_vistas", JSON.stringify(nv));
    return sel.map((q) => { const ops = barajar(q.r.map((t, i) => ({ t, ok: i === 0 }))); return { ...q, ops }; });
  }

  function mount(root) {
    unmount();
    root.insertAdjacentHTML("beforeend", `
    <section class="juego" id="tv-root">
      <div><h2>Trivial Kangretx</h2>
        <p class="note">10 preguntas de NBA, Euroliga, ACB y del propio Kangretx. 20 segundos por pregunta: cuanto antes aciertes, más puntos.</p></div>
      <div class="card tv-stage" id="tv-stage" aria-live="polite"></div>
      <details class="card jg-reglas"><summary>Cómo se juega</summary>
        <ul>
          <li><b>Partida:</b> 10 preguntas: 3 de NBA, 3 de Euroliga, 2 de ACB y Selección y 2 del Kangretx.</li>
          <li><b>Puntos:</b> cada acierto vale 100 puntos más 5 por cada segundo que te sobre.</li>
          <li><b>Racha:</b> a partir de 3 aciertos seguidos, cada acierto suma 50 puntos extra.</li>
          <li><b>Reloj:</b> si se acaban los 20 segundos, cuenta como fallo.</li>
        </ul>
      </details>
      <section class="card"><div class="row-between"><h2>Top 10 del Trivial</h2><span class="pill" id="tv-best"></span></div><ol class="jg-top" id="tv-top"><li class="note">Cargando ranking…</li></ol></section>
    </section>`);
    T = { root: root.querySelector("#tv-root"), top: [], mine: null, timer: null, s: null, best: +(ls.get("kg_trivial_best") || 0) };
    T.stage = T.root.querySelector("#tv-stage");
    T.onKey = (e) => {
      if (!T || !T.s || T.s.fase !== "pregunta") return;
      const n = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 }[e.key.toLowerCase()];
      if (n != null && T.s.qs[T.s.i].ops[n]) responder(n);
    };
    addEventListener("keydown", T.onKey);
    inicio(); pintarBest(); cargarTop();
  }

  function unmount() {
    if (!T) return;
    clearInterval(T.timer);
    removeEventListener("keydown", T.onKey);
    T = null;
  }

  function inicio() {
    T.s = null;
    T.stage.innerHTML = `<div class="tv-intro">
      <strong class="tv-big">¿Cuánto sabes de basket?</strong>
      <p class="note">De Kobe a la Décima, del Tau Cerámica al castellet de Rueda.</p>
      <button class="btn" type="button" data-tv="play">Empezar</button></div>`;
    T.stage.querySelector('[data-tv="play"]').addEventListener("click", empezar);
  }

  function empezar() {
    T.s = { qs: preparar(), i: 0, pts: 0, aciertos: 0, racha: 0, mejorRacha: 0, fase: "pregunta" };
    pregunta();
  }

  function enVista() {
    const h = document.querySelector("header")?.getBoundingClientRect().bottom || 0;
    if (T.stage.getBoundingClientRect().top < h) T.stage.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function pregunta() {
    const s = T.s, q = s.qs[s.i];
    s.fase = "pregunta"; s.left = TIEMPO; s.t0 = performance.now();
    T.stage.innerHTML = `
      <div class="tv-head"><span class="pill tv-cat tv-${esc(q.c)}">${esc(CAT[q.c] || q.c)}</span>
        <span class="tv-prog">${s.i + 1}/${s.qs.length}</span><span class="tv-pts"><b>${s.pts}</b> pts</span></div>
      <div class="tv-bar"><span id="tv-bar"></span></div>
      <p class="tv-q">${esc(q.p)}</p>
      <div class="tv-ops">${q.ops.map((o, k) => `<button type="button" class="tv-op" data-k="${k}"><span class="tv-l">${"ABCD"[k]}</span><span>${esc(o.t)}</span></button>`).join("")}</div>
      <div id="tv-fb"></div>`;
    T.stage.querySelectorAll(".tv-op").forEach((b) => b.addEventListener("click", () => responder(+b.dataset.k)));
    enVista();
    const bar = T.stage.querySelector("#tv-bar");
    clearInterval(T.timer);
    T.timer = setInterval(() => {
      if (!T || T.s !== s) return;
      const left = Math.max(0, TIEMPO - (performance.now() - s.t0) / 1000);
      s.left = left;
      bar.style.width = (left / TIEMPO) * 100 + "%";
      bar.classList.toggle("warn", left < 5);
      if (left <= 0) responder(-1);
    }, 100);
  }

  function responder(k) {
    const s = T.s; if (s.fase !== "pregunta") return;
    clearInterval(T.timer);
    s.fase = "respuesta";
    const q = s.qs[s.i], ok = k >= 0 && q.ops[k].ok;
    let gana = 0;
    if (ok) {
      s.aciertos++; s.racha++; s.mejorRacha = Math.max(s.mejorRacha, s.racha);
      gana = 100 + Math.ceil(s.left) * 5 + (s.racha >= 3 ? 50 : 0);
      s.pts += gana;
    } else s.racha = 0;
    T.stage.querySelectorAll(".tv-op").forEach((b, j) => {
      b.disabled = true;
      if (q.ops[j].ok) b.classList.add("ok"); else if (j === k) b.classList.add("ko");
    });
    T.stage.querySelector(".tv-pts b").textContent = s.pts;
    const fin = s.i + 1 >= s.qs.length;
    const fb = T.stage.querySelector("#tv-fb");
    fb.innerHTML = `<div class="tv-fb ${ok ? "si" : "no"}">
      <strong>${ok ? `¡Correcto! +${gana}${s.racha >= 3 ? ` · racha de ${s.racha}` : ""}` : k < 0 ? "¡Se acabó el tiempo!" : "¡Fallo!"}</strong>
      ${q.d ? `<p>${esc(q.d)}</p>` : ""}
      <button class="btn" type="button" id="tv-next">${fin ? "Ver resultado" : "Siguiente"}</button></div>`;
    const nx = fb.querySelector("#tv-next");
    nx.addEventListener("click", () => { if (fin) final(); else { s.i++; pregunta(); } });
    nx.focus({ preventScroll: true });
  }

  function final() {
    const s = T.s; s.fase = "fin";
    const record = s.pts > 0 && s.pts > T.best;
    if (record) { T.best = s.pts; ls.set("kg_trivial_best", String(s.pts)); pintarBest(); }
    const frase = s.aciertos >= 9 ? "Nivel Obradović." : s.aciertos >= 7 ? "Muy bien. El ojeador de Gran Canaria toma nota." : s.aciertos >= 5 ? "Aprobado raspado, como un 2 de 13 en libres que acaba en victoria." : "Toca repasar. Y desayunar antes del partido.";
    const nombre = ls.get("kg_juego_nombre") || "";
    T.stage.innerHTML = `<div class="tv-intro">
      <strong class="tv-big">${s.pts} puntos</strong>
      <p>${s.aciertos} de ${s.qs.length} aciertos · mejor racha ${s.mejorRacha}${record ? "<br>¡Nuevo récord personal!" : ""}</p>
      <p class="note">${frase}</p>
      ${s.pts > 0 ? `<form class="jg-form" id="tv-form">
        <label>Tu nombre para el ranking<input id="tv-nombre" maxlength="20" autocomplete="nickname" value="${esc(nombre)}" placeholder="Ej.: Magoo" required></label>
        <button class="btn" type="submit">Guardar en el ranking</button>
      </form>` : ""}
      <button class="btn ghost" type="button" data-tv="play">Jugar otra vez</button></div>`;
    const f = T.stage.querySelector("#tv-form");
    if (f) f.addEventListener("submit", (e) => { e.preventDefault(); guardar(f); });
    T.stage.querySelector('[data-tv="play"]').addEventListener("click", empezar);
    enVista();
  }

  function pintarBest() { const el = T?.root.querySelector("#tv-best"); if (el) el.textContent = T.best ? `Tu récord: ${T.best}` : "Sin récord todavía"; }

  async function cargarTop() {
    try {
      const r = await fetch(API, { cache: "no-store" });
      const d = await r.json();
      if (!d.ok) throw 0;
      if (T) { T.top = d.top; pintarTop(); }
    } catch { const el = T?.root.querySelector("#tv-top"); if (el) el.innerHTML = `<li class="note">No se ha podido cargar el ranking.</li>`; }
  }

  async function guardar(f) {
    const nombre = f.querySelector("#tv-nombre").value.trim();
    if (!nombre) return;
    const btn = f.querySelector("button"); btn.disabled = true; btn.textContent = "Guardando…";
    ls.set("kg_juego_nombre", nombre);
    try {
      const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nombre, puntos: T.s.pts, juego: "trivial" }) });
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || "Error");
      T.top = d.top; T.mine = nombre.toLowerCase(); pintarTop();
      const pos = d.top.findIndex((x) => x.nombre.toLowerCase() === T.mine);
      f.outerHTML = `<p class="jg-saved">${pos >= 0 ? `¡Estás en el top 10! Puesto ${pos + 1}.` : `Guardado. Tu mejor marca es ${d.mejor}; aún no entra en el top 10.`}</p>`;
    } catch (e) {
      btn.disabled = false; btn.textContent = "Guardar en el ranking";
      const p = f.querySelector(".jg-err") || f.appendChild(Object.assign(document.createElement("p"), { className: "jg-err" }));
      p.textContent = e.message && e.message !== "Error" ? e.message : "No se ha podido guardar. Inténtalo de nuevo.";
    }
  }

  function pintarTop() {
    const el = T?.root.querySelector("#tv-top"); if (!el) return;
    const mine = T.mine || (ls.get("kg_juego_nombre") || "").toLowerCase();
    el.innerHTML = T.top.length
      ? T.top.map((x, i) => `<li class="${x.nombre.toLowerCase() === mine ? "me" : ""}"><span class="pos">${i + 1}</span><span class="nm">${esc(x.nombre)}</span><span class="pt">${x.puntos}</span></li>`).join("")
      : `<li class="note">Nadie ha jugado todavía. ¡Estrena el ranking!</li>`;
  }

  window.KTrivial = { mount, unmount, mounted: () => !!T };
})();
