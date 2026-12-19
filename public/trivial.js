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

  const uniq = (a) => [...new Set(a.filter((x) => x != null && x !== ""))];
  // pregunta con 3 opciones falsas sacadas de un conjunto
  function mk(c, p, ok, pool, d) {
    ok = String(ok);
    const ds = barajar(uniq(pool.map(String)).filter((x) => x !== ok)).slice(0, 3);
    return ds.length < 3 ? null : { c, p, r: [ok, ...ds], d: d || "" };
  }
  // opciones numéricas cercanas (años, puntos…)
  function num(c, p, ok, paso, d, min = 0) {
    const s = new Set([ok]);
    for (const k of barajar([1, 2, 3, 4, -1, -2, -3, -4])) { const v = ok + k * paso; if (v >= min && s.size < 4) s.add(v); }
    return s.size < 4 ? null : { c, p, r: [...s].map(String), d: d || "" };
  }
  // marcadores parecidos al real
  function marcador(c, p, a, b, d) {
    const s = new Set([`${a}–${b}`]);
    for (const [x, y] of barajar([[b, a], [a + 4, b], [a, b + 5], [a - 3, b + 2], [a + 2, b - 6], [a - 7, b - 1]])) if (s.size < 4 && x >= 0 && y >= 0) s.add(`${x}–${y}`);
    return { c, p, r: [...s], d: d || "" };
  }
  const los = (eq) => "los " + (/Trail Blazers$/.test(eq) ? "Trail Blazers" : eq.split(" ").pop());
  const temp = (y) => `${y - 1}-${String(y).slice(2)}`;
  const NBA_EQUIPOS = ["Atlanta Hawks", "Boston Celtics", "Brooklyn Nets", "Charlotte Hornets", "Chicago Bulls", "Cleveland Cavaliers", "Dallas Mavericks", "Denver Nuggets", "Detroit Pistons", "Golden State Warriors", "Houston Rockets", "Indiana Pacers", "Los Angeles Clippers", "Los Angeles Lakers", "Memphis Grizzlies", "Miami Heat", "Milwaukee Bucks", "Minnesota Timberwolves", "New Orleans Pelicans", "New York Knicks", "Oklahoma City Thunder", "Orlando Magic", "Philadelphia 76ers", "Phoenix Suns", "Portland Trail Blazers", "Sacramento Kings", "San Antonio Spurs", "Toronto Raptors", "Utah Jazz", "Washington Wizards"];

  // Preguntas generadas con las tablas de trivial-datos.js
  function generadas() {
    const T = window.TRIVIAL_DATOS; if (!T) return [];
    const out = [];
    const F = T.nbaFinales || [];
    const premios = [...Object.values(T.nbaMVP || {}), ...F.map((f) => f[3]), ...Object.values(T.nbaAnotador || {})];
    const parUnico = (rows, i, j) => (r) => rows.filter((x) => x[i] === r[i] && x[j] === r[j]).length === 1;
    const unicoF = parUnico(F, 1, 2);
    for (const [y, ch, ru, mvp, coach] of F) {
      const d = `${ch} ganó a ${ru}. MVP de las Finales: ${mvp}.`;
      out.push(mk("nba", `¿Qué equipo ganó el anillo de la NBA en ${y}?`, ch, F.map((f) => f[1]).concat(F.map((f) => f[2])), d));
      out.push(mk("nba", `Finales de la NBA de ${y}: ganaron ${los(ch)}. ¿Contra quién?`, ru, F.map((f) => f[2]).concat(NBA_EQUIPOS), d));
      out.push(mk("nba", `¿Quién fue el MVP de las Finales de la NBA de ${y}?`, mvp, premios, d));
      out.push(mk("nba", `¿Qué entrenador ganó el anillo de ${y} con ${los(ch)}?`, coach, F.map((f) => f[4]).concat(["Mike D'Antoni", "Tom Thibodeau", "Jerry Sloan", "George Karl", "Rick Adelman"]), d));
      if (unicoF([y, ch, ru])) out.push(num("nba", `¿En qué año ganaron ${los(ch)} el anillo contra ${los(ru)}?`, y, 1, d, 2000));
    }
    const premio = (obj, f, extra) => Object.entries(obj || {}).forEach(([y, j]) => out.push(mk("nba", f(+y), j, [...Object.values(obj), ...extra])));
    premio(T.nbaMVP, (y) => `¿Quién ganó el MVP de la temporada regular ${temp(y)} de la NBA?`, premios);
    premio(T.nbaRookie, (y) => `¿Quién fue el Rookie del Año de la NBA en la temporada ${temp(y)}?`, []);
    premio(T.nbaDefensor, (y) => `¿Quién fue elegido Mejor Defensor de la NBA en la temporada ${temp(y)}?`, []);
    premio(T.nbaAnotador, (y) => `¿Quién fue el máximo anotador (puntos por partido) de la NBA en la temporada ${temp(y)}?`, premios);
    premio(T.nbaMates, (y) => `¿Quién ganó el concurso de mates del All-Star de ${y}?`, []);
    premio(T.nbaAllStarMVP, (y) => `¿Quién fue el MVP del All-Star Game de ${y}?`, premios);
    premio(T.nbaTriples, (y) => `¿Quién ganó el concurso de triples del All-Star de ${y}?`, []);
    premio(T.nbaSexto, (y) => `¿Quién fue elegido Mejor Sexto Hombre de la NBA en la temporada ${temp(y)}?`, []);
    premio(T.nbaMejorado, (y) => `¿Quién fue elegido Jugador Más Mejorado de la NBA en la temporada ${temp(y)}?`, []);
    // ¿con qué equipo ganó X el premio?
    const conEquipo = (premioT, eqT, txt) => Object.entries(eqT || {}).forEach(([y, eq]) => { const j = (premioT || {})[y]; if (j) out.push(mk("nba", `¿Con qué equipo ganó ${j} ${txt} de la temporada ${temp(+y)}?`, eq, NBA_EQUIPOS.concat(Object.values(eqT)))); });
    conEquipo(T.nbaMVP, T.nbaMVPEquipo, "el MVP");
    conEquipo(T.nbaRookie, T.nbaRookieEquipo, "el Rookie del Año");
    conEquipo(T.nbaAnotador, T.nbaAnotadorEquipo, "el título de máximo anotador");
    conEquipo(T.nbaDefensor, T.nbaDefensorEquipo, "el premio al Mejor Defensor");
    // ¿en qué temporada ganó X el premio? (solo si lo ganó una vez)
    const cuando = (obj, txt, temporada = true) => {
      const n = {}; for (const j of Object.values(obj || {})) n[j] = (n[j] || 0) + 1;
      for (const [y, j] of Object.entries(obj || {})) if (n[j] === 1) {
        const q = num("nba", "", +y, 1, "", 2000); if (!q) continue;
        q.p = `¿En qué ${temporada ? "temporada" : "año"} ganó ${j} ${txt}?`; if (temporada) q.r = q.r.map((v) => temp(+v)); out.push(q);
      }
    };
    cuando(T.nbaRookie, "el Rookie del Año");
    cuando(T.nbaMates, "el concurso de mates", false);
    cuando(T.nbaSexto, "el premio al Mejor Sexto Hombre");
    cuando(T.nbaMejorado, "el premio al Jugador Más Mejorado");
    cuando(Object.fromEntries(Object.entries(T.nbaMVP || {}).filter(([y]) => +y <= 2023)), "su único MVP");
    for (const [y, j, eq] of T.nbaDraft || []) { const q = num("nba", `¿En qué año fue ${j} el número 1 del draft?`, y, 1, `Lo eligieron los ${eq}.`, 2000); if (q) out.push(q); }
    for (const [y, j, eq] of T.nbaDraft || []) {
      out.push(mk("nba", `¿A quién eligieron con el número 1 del draft de la NBA de ${y}?`, j, (T.nbaDraft || []).map((x) => x[1])));
      out.push(mk("nba", `¿Qué equipo eligió a ${j} con el número 1 del draft de ${y}?`, eq, NBA_EQUIPOS.concat(["New Jersey Nets", "New Orleans Hornets"])));
    }

    const E = T.euroFinales || [];
    const unicoE = parUnico(E, 1, 2);
    const eqE = E.map((e) => e[1]).concat(E.map((e) => e[2]), ["Žalgiris", "Partizan", "Unicaja", "Baskonia", "Olimpia Milán", "Virtus Bolonia"]);
    for (const [y, ch, ru, ciudad, mvp, coach] of E) {
      const d = `${ch} ganó a ${ru} en ${ciudad}. MVP de la Final Four: ${mvp}.`;
      out.push(mk("euroliga", `¿Qué equipo ganó la Euroliga de ${y}?`, ch, eqE, d));
      out.push(mk("euroliga", `Euroliga ${y}: la ganó ${ch}. ¿A quién ganó en la final?`, ru, eqE, d));
      out.push(mk("euroliga", `¿En qué ciudad se jugó la Final Four de la Euroliga de ${y}?`, ciudad, E.map((e) => e[3]).concat(["Vitoria", "Moscú", "Atenas", "Kaunas", "Belgrado", "Estambul", "Milán"]), d));
      out.push(mk("euroliga", `¿Quién fue el MVP de la Final Four de la Euroliga de ${y}?`, mvp, E.map((e) => e[4]), d));
      out.push(mk("euroliga", `¿Qué entrenador ganó la Euroliga de ${y} con ${ch}?`, coach, E.map((e) => e[5]).concat(["Pedro Martínez", "Dusko Ivanović", "Aíto García Reneses"]), d));
      out.push(mk("euroliga", `¿En qué equipo jugaba ${mvp} cuando fue MVP de la Final Four de ${y}?`, ch, eqE, d));
      if (unicoE([y, ch, ru])) out.push(num("euroliga", `¿En qué año ganó ${ch} la final de la Euroliga a ${ru}?`, y, 1, d, 2000));
    }

    const L = Object.entries(T.acbLiga || {});
    const eqA = uniq(L.flatMap(([, v]) => v).concat(["Joventut", "Estudiantes", "Gran Canaria", "Unicaja", "Valencia Basket"]));
    for (const [y, [ch, ru]] of L) {
      const d = ru ? `${ch} ganó la final a ${ru}.` : "";
      out.push(mk("acb", `¿Quién ganó la Liga ACB de la temporada ${temp(+y)}?`, ch, eqA, d));
      if (ru) out.push(mk("acb", `Liga ACB ${temp(+y)}: la ganó ${ch}. ¿A quién ganó en la final?`, ru, eqA, d));
    }
    for (const [y, ch] of Object.entries(T.acbCopa || {})) out.push(mk("acb", `¿Quién ganó la Copa del Rey de ${y}?`, ch, eqA));

    const P = [...(T.paises || []), ...(T.paises2 || [])];
    const paises = P.map((x) => x[1]).concat(["España", "Estados Unidos", "Brasil", "Polonia", "Georgia"]);
    for (const [j, pais, c] of P) out.push(mk(c, `¿De qué país es ${j}?`, pais, paises));
    for (const [a, j, c] of T.apodos || []) out.push(mk(c, `¿A qué jugador llaman «${a}»?`, j, (T.apodos || []).filter((x) => x[2] === c).map((x) => x[1])));
    for (const [club, ciudad, c] of T.ciudades || []) out.push(mk(c, `¿De qué ciudad es el ${club}?`, ciudad, (T.ciudades || []).map((x) => x[1])));
    for (const [club, pab, c] of T.pabellones || []) out.push(mk(c, `¿Cómo se llama el pabellón del ${club}?`, pab, (T.pabellones || []).map((x) => x[1])));
    for (const [j, eq] of T.espanolesNBA || []) out.push(mk("acb", `¿En qué equipo debutó ${j} en la NBA?`, eq, NBA_EQUIPOS));
    return out.filter(Boolean);
  }

  // Preguntas del Kangretx que salen de datos.js (siempre al día)
  function dinamicas() {
    const D = window.DATOS; if (!D) return [];
    const out = [], K = "kangretx";
    const nom = (id) => (D.jugadores || []).find((j) => j.id === id)?.nombre || id;
    const todos = (D.jugadores || []).map((j) => j.nombre);
    const pts = (l) => 2 * (+l.t2 || 0) + 3 * (+l.t3 || 0) + (+l.tl || 0);
    const lider = (ent) => { const r = [...ent].sort((a, b) => b[1] - a[1]); return r.length > 1 && r[0][1] > r[1][1] ? r[0] : null; };
    const partidos = (D.partidos || []).filter((p) => !p.descanso && p.nos != null && p.ellos != null);
    for (const p of partidos) {
      const riv = tc(p.rival), j = p.jornada, st = (D.stats || {})[p.id];
      out.push(marcador(K, `¿Cómo acabó el partido de la jornada ${j} contra ${riv}? (Kangretx primero)`, p.nos, p.ellos, p.nos > p.ellos ? "Victoria del Kangretx." : "Derrota del Kangretx."));
      if (!st) continue;
      const e = Object.entries(st).map(([id, l]) => [id, pts(l)]);
      const top = lider(e);
      if (top) out.push(mk(K, `¿Quién fue el máximo anotador del Kangretx contra ${riv} (jornada ${j})?`, nom(top[0]), todos, `${top[1]} puntos.`));
      const tri = lider(Object.entries(st).map(([id, l]) => [id, +l.t3 || 0]));
      if (tri && tri[1] >= 2) out.push(mk(K, `¿Quién metió más triples del Kangretx contra ${riv} (jornada ${j})?`, nom(tri[0]), todos, `${tri[1]} triples.`));
      for (const [id, v] of e) if (v >= 4) out.push(num(K, `¿Cuántos puntos metió ${nom(id)} contra ${riv} en la jornada ${j}?`, v, 2, "", 0));
      for (const [id, l] of Object.entries(st)) {
        if (+l.t3 >= 1) out.push(num(K, `¿Cuántos triples metió ${nom(id)} contra ${riv} en la jornada ${j}?`, +l.t3, 1, "", 0));
        if (+l.tli >= 2) out.push(num(K, `¿Cuántos tiros libres metió ${nom(id)} contra ${riv} (jornada ${j}), de ${l.tli} intentos?`, +l.tl, 1, "", 0));
        if (+l.f >= 3) out.push(num(K, `¿Cuántas faltas hizo ${nom(id)} contra ${riv} en la jornada ${j}?`, +l.f, 1, "", 0));
      }
    }
    const tot = {};
    for (const g of Object.values(D.stats || {})) for (const [id, l] of Object.entries(g)) {
      const t = tot[id] || (tot[id] = { pts: 0, t3: 0, tl: 0, f: 0 });
      t.pts += pts(l); t.t3 += +l.t3 || 0; t.tl += +l.tl || 0; t.f += +l.f || 0;
    }
    const T = Object.entries(tot);
    for (const [k, txt, pr] of [["pts", "puntos", "¿Quién es el máximo anotador del Kangretx esta temporada?"], ["t3", "triples", "¿Quién ha metido más triples en el Kangretx esta temporada?"], ["tl", "tiros libres anotados", "¿Quién ha metido más tiros libres en el Kangretx esta temporada?"], ["f", "faltas", "¿Qué jugador del Kangretx ha hecho más faltas esta temporada?"]]) {
      const l = lider(T.map(([id, t]) => [id, t[k]]));
      if (l) out.push(mk(K, pr, nom(l[0]), todos, `${l[1]} ${txt} hasta la última jornada.`));
    }
    for (const [id, t] of T.sort((a, b) => b[1].pts - a[1].pts).slice(0, 8)) out.push(num(K, `¿Cuántos puntos lleva ${nom(id)} esta temporada?`, t.pts, 4, "", 0));
    for (const [id, t] of T) if (t.t3 >= 2) out.push(num(K, `¿Cuántos triples lleva ${nom(id)} esta temporada?`, t.t3, 1, "", 0));
    for (const j of D.jugadores || []) if (j.dorsal) out.push(mk(K, `¿Qué dorsal lleva ${j.nombre}?`, j.dorsal, (D.jugadores || []).map((x) => x.dorsal).concat(["0", "10", "23", "33"])));
    const cl = D.clasi || [];
    const i = cl.findIndex((x) => /kangretx/i.test(x.equipo));
    if (i >= 0 && cl.length >= 4) {
      const ops = new Set([i + 1]);
      for (const d of [1, -1, 2, -2, 3, -3]) { const v = i + 1 + d; if (v >= 1 && v <= cl.length && ops.size < 4) ops.add(v); }
      out.push({ c: K, p: `¿En qué puesto va el Kangretx en la clasificación tras la jornada ${D.ajustes?.clasificacion_jornada || "más reciente"}?`, r: [...ops].map((v) => v + "º"), d: `${cl[i].pts} puntos: ${cl[i].g} victorias y ${cl[i].p} derrotas.` });
      out.push(mk(K, `¿Qué equipo lidera el grupo del Kangretx tras la jornada ${D.ajustes?.clasificacion_jornada || "más reciente"}?`, tc(cl[0].equipo), cl.map((x) => tc(x.equipo))));
    }
    const equipos = uniq((D.grupo || []).flatMap((g) => g.partidos.flatMap((m) => [m.local, m.visitante]))).map(tc);
    for (const g of D.grupo || []) {
      const jugada = g.partidos.some((m) => m.pl != null);
      if (!jugada) continue;
      if (g.descansa) out.push(mk(K, `¿Qué equipo descansó en la jornada ${g.jornada} del grupo del Kangretx?`, tc(g.descansa), equipos));
      for (const m of g.partidos) if (m.pl != null && !/kangretx/i.test(m.local + m.visitante))
        out.push(marcador(K, `Grupo del Kangretx, jornada ${g.jornada}: ${tc(m.local)} – ${tc(m.visitante)}. ¿Cómo acabó?`, m.pl, m.pv));
    }
    const jug = partidos.sort((a, b) => b.fecha.localeCompare(a.fecha));
    if (jug.length) { const u = jug[0]; out.push(marcador(K, `¿Cómo acabó el último partido del Kangretx, contra ${tc(u.rival)}? (Kangretx primero)`, u.nos, u.ellos)); }
    const prox = (D.partidos || []).filter((p) => !p.descanso && p.nos == null).sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
    if (prox) out.push(mk(K, `¿Contra quién juega el Kangretx su próximo partido (jornada ${prox.jornada})?`, tc(prox.rival), equipos.filter((x) => !/kangretx/i.test(x))));
    return out.filter(Boolean);
  }

  function preparar() {
    const vistoP = new Set();
    const pool = [...(window.TRIVIAL || []), ...generadas(), ...dinamicas()].filter((q) => q && q.p && Array.isArray(q.r) && q.r.length >= 2 && !vistoP.has(q.p) && vistoP.add(q.p));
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
    const nv = [...vistas, ...sel.map((q) => q.p)].slice(-600);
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
