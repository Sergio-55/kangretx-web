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
