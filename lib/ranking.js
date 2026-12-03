// Ranking del minijuego «Triples del Cangrejo» (Cloudflare D1, binding DB).
// Guarda la mejor puntuación de cada nombre y devuelve el top 10.
import { json } from "./asistencia.js";

const MAX_PUNTOS = 9999;

async function tabla(db) {
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS ranking (clave TEXT PRIMARY KEY, nombre TEXT NOT NULL, puntos INTEGER NOT NULL, fecha TEXT NOT NULL)",
    )
    .run();
}

async function top(db) {
  const { results } = await db
    .prepare("SELECT nombre, puntos, fecha FROM ranking ORDER BY puntos DESC, fecha ASC LIMIT 10")
    .all();
  return results || [];
}

function limpiarNombre(n) {
  if (typeof n !== "string") return "";
  return n.normalize("NFC").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 20);
}

// GET /api/ranking → top 10
export async function verRanking({ env }) {
  if (!env.DB) return json({ ok: false, error: "Falta la base de datos" }, 500);
  await tabla(env.DB);
  return json({ ok: true, top: await top(env.DB) });
}

// POST /api/ranking {nombre, puntos} → guarda si es su mejor marca y devuelve el top 10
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
  if (!Number.isInteger(puntos) || puntos < 0 || puntos > MAX_PUNTOS) {
    return json({ ok: false, error: "Puntuación no válida." }, 400);
  }
  await tabla(env.DB);
  const clave = nombre.toLowerCase();
  await env.DB.prepare(
    "INSERT INTO ranking (clave, nombre, puntos, fecha) VALUES (?, ?, ?, ?) ON CONFLICT (clave) DO UPDATE SET nombre = excluded.nombre, puntos = excluded.puntos, fecha = excluded.fecha WHERE excluded.puntos > ranking.puntos",
  )
    .bind(clave, nombre, puntos, new Date().toISOString())
    .run();
  const mejor = await env.DB.prepare("SELECT puntos FROM ranking WHERE clave = ?").bind(clave).first();
  return json({ ok: true, top: await top(env.DB), mejor: mejor?.puntos ?? puntos });
}
