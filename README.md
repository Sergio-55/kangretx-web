# Kangretx Old Stars · Web del equipo

Web: https://kangretx.oldstars.workers.dev (Cloudflare Worker `kangretx`, configuración en `wrangler.jsonc`)

- `public/` — la web. `public/datos.js` tiene calendario, resultados del grupo, clasificación, estadísticas, plantilla y noticias.
- `worker/index.js` + `lib/asistencia.js` — sirve la web y la asistencia (email + contraseña del equipo), guardada en Cloudflare D1.

Configuración en Cloudflare:
- Secretos del Worker: `CLAVE_EQUIPO`, `JUGADORES_EMAILS`, `ADMIN_EMAILS`
- Base de datos D1 `kangretx` (enlazada como `DB` en `wrangler.jsonc`)

Para actualizar resultados o estadísticas: edita `public/datos.js` y haz commit; Cloudflare publica solo.

## Estilo de las noticias y crónicas (`noticias` en `datos.js`)
- Escritas por un reportero externo al equipo, en tercera persona ("el Kangretx", "los jugadores"), nunca "nosotros/ganamos/nos". Puede escribir a favor del Kangretx y con humor, pero desde fuera.
- No cerrar con "¡Aúpa Kangretx!". Cerrar con uno de estos gritos (ir alternando): "¡Viejas estreeeeellas!", "¡Gora Kangretx!" o "¡Nananananananana Kaangretx!".
- Magoo (Armentia) es quien encarga las crónicas: se le puede mencionar y destacar, pero de forma humilde (sus números y poco más). Nada de "tiró del carro", "hombre del partido" ni elogios grandilocuentes.

## Trivial Kangretx (pestaña Juego → Trivial)
- Las preguntas están en `public/trivial-preguntas.js`. Formato: `{ c: "nba" | "euroliga" | "acb" | "kangretx", p: "pregunta", r: ["CORRECTA", "incorrecta", "incorrecta", "incorrecta"], d: "dato que se enseña después" }`. La correcta va siempre la primera; el juego baraja las opciones.
- `public/trivial-datos.js` tiene tablas (finales NBA y Euroliga, premios, drafts, Liga ACB, Copa, nacionalidades, apodos, pabellones…) con las que `trivial.js` genera cientos de preguntas automáticamente. Para ampliar, añade filas.
- Cada partida: 3 NBA, 3 Euroliga, 2 ACB y Selección, 2 Kangretx. Las preguntas de máximo anotador, triplista, posición y último resultado se generan solas con `datos.js`.
- Ranking propio en D1 (tabla `ranking_trivial`, `/api/ranking?juego=trivial`).
