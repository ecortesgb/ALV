# Cómo agregar un juego nuevo (lista de lugares)

Un juego nuevo con motor propio obliga a tocar estos sitios. TypeScript marca solo algunos (los `switch` de abajo): el resto hay que recordarlos.

**Los marca el compilador** (al agregar el id a `Motor` en `src/engine/types.ts`):
- `src/juegos/general/texto.ts`: `instruccion` y `desenlace` (un `case` por motor).
- `src/juegos/general/celular.tsx`: `HerramientaCelular` (el `switch` de la herramienta; si el juego tiene pantalla propia, `case` vacío y su componente en `src/juegos/<juego>/celular.tsx`).
- `src/engine/partida.ts`: `MECANICAS` (`preparar`, `quienes`, `valida`, `puntuar`; Aldeanos va aparte).

**No los marca el compilador (revisar a mano):**
- `src/engine/bot.ts`: cómo contesta un jugador de prueba (su `switch` tiene `default`, así que un motor nuevo cae en «cumplió o pasó» sin avisar).
- `src/juegos/general/tv.tsx`: la cadena de `if (v.motor === …)` que elige la pantalla de la TV.
- `src/pantallas/ConfigurarPartida.tsx`: pasos y opciones por motor (`j?.motor === …`; unas 20 comparaciones).
- `src/content/catalogo.ts` (entrada del juego y su mazo), `src/content/reglas.ts`, `src/content/arteJuegos.ts`, `src/content/configurar.ts`.
- `src/pantallas/Catalogo.tsx`: la fila donde aparece.
- Pruebas que cuentan juegos: `src/engine/nucleo.test.ts` (NUEVOS), `src/engine/red.test.ts` (JUGABLES), `src/content/ejes.test.ts`.
- Si da XP en línea: `terminar_partida_sala` en Supabase debe incluir el id (una migración nueva; conserva los ids anteriores).

Referencia: «La mejor respuesta» (commit `ff43c47`) toca justo estos sitios.
