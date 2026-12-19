// Rankings de los minijuegos (Cloudflare D1, binding DB).
// «Triples del Cangrejo» usa la tabla ranking; el «Trivial Kangretx» (?juego=trivial), ranking_trivial.
// Guarda la mejor puntuación de cada nombre y devuelve el top 10.
import { json } from "./asistencia.js";

const JUEGOS = {
  triples: { tabla: "ranking", max: 9999 },
  trivial: { tabla: "ranking_trivial", max: 2500 },
};
const juegoDe = (request, body) =>
  JUEGOS[body?.juego] || JUEGOS[new URL(request.url).searchParams.get("juego")] || JUEGOS.triples;

async function tabla(db, j) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS ${j.tabla} (clave TEXT PRIMARY KEY, nombre TEXT NOT NULL, puntos INTEGER NOT NULL, fecha TEXT NOT NULL)`,
    )
    .run();
}

async function top(db, j) {
  const { results } = await db
    .prepare(`SELECT nombre, puntos, fecha FROM ${j.tabla} ORDER BY puntos DESC, fecha ASC LIMIT 10`)
    .all();
  return results || [];
}

function limpiarNombre(n) {
  if (typeof n !== "string") return "";
  return n.normalize("NFC").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 20);
}

// GET /api/ranking[?juego=trivial] → top 10
export async function verRanking({ request, env }) {
  if (!env.DB) return json({ ok: false, error: "Falta la base de datos" }, 500);
  const j = juegoDe(request);
  await tabla(env.DB, j);
  return json({ ok: true, top: await top(env.DB, j) });
}

// POST /api/ranking {nombre, puntos, juego?} → guarda si es su mejor marca y devuelve el top 10
export async function guardarPuntuacion({ request, env }) {
  if (!env.DB) return json({ ok: false, error: "Falta la base de datos" }, 500);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "Petición no válida" }, 400);
  }
  const nombre = limpiarNombre(body?.nombre);
  const puntos = body?.puntos;
  if (!nombre) return json({ ok: false, error: "Escribe un nombre." }, 400);
  const j = juegoDe(request, body);
  if (!Number.isInteger(puntos) || puntos < 0 || puntos > j.max) {
    return json({ ok: false, error: "Puntuación no válida." }, 400);
  }
  await tabla(env.DB, j);
  const clave = nombre.toLowerCase();
  await env.DB.prepare(
    `INSERT INTO ${j.tabla} (clave, nombre, puntos, fecha) VALUES (?, ?, ?, ?) ON CONFLICT (clave) DO UPDATE SET nombre = excluded.nombre, puntos = excluded.puntos, fecha = excluded.fecha WHERE excluded.puntos > ${j.tabla}.puntos`,
  )
    .bind(clave, nombre, puntos, new Date().toISOString())
    .run();
  const mejor = await env.DB.prepare(`SELECT puntos FROM ${j.tabla} WHERE clave = ?`).bind(clave).first();
  return json({ ok: true, top: await top(env.DB, j), mejor: mejor?.puntos ?? puntos });
}
