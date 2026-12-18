# Físico: personajes 3D en la TV y permiso de contacto — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** En la TV de Físico se ven los personajes 3D de cada jugador, que reaccionan a los puntos. Los castigos de contacto piden permiso a quien los recibe.

**Architecture:** El motor `fisico` (`src/engine/partida.ts`) agrega dos cosas a su selección pública: un evento de puntos (`ultimo`) y un castigo (`castigo`) con su estado de permiso. La TV pinta una fila de `Escena3D modo="sala"` con momentos derivados de esos datos. El celular de la persona castigada contesta Sí o No. En un solo teléfono, `manoRisa` le pasa el teléfono.

**Tech Stack:** React + TS, vitest, motor puro en `src/engine`.

**Spec:** `docs/superpowers/specs/2026-12-18-fisico-personajes-consentimiento-design.md`

## Global Constraints

- Sin SQL ni migración. El castigo no da ni quita puntos.
- Los puntos siguen de −5 a +5 (`MAX_DELTA_FISICO`).
- Solo la persona castigada puede aceptar. El anfitrión solo puede cambiar el castigo a uno sin contacto.
- La marca de contacto aplica solo al castigo de exterior (`LUGARES_MOJADOS`). El de interior nunca tiene contacto.
- Textos de pantalla en español sencillo, como el resto de Físico.
- Si se cambia un import sin extensión en `src/engine`, también va en el `deno.json` de `supabase/functions/partida-prueba`.

## Review Focus

- Castigo a quien ya tiene uno pendiente, o a un jugador inexistente: se ignora (`castigo` no cambia).
- Alguien que no es la persona castigada manda `{ consiento: true }`: se ignora.
- Un castigo pendiente al cerrar la ronda («listo»): la ronda se cierra igual y el castigo se limpia en la siguiente (`preparar` arranca sin `castigo`).
- Castigo en lugar de interior: nunca pregunta (estado `"puesto"` directo).
- Puntos dados dos veces seguidas al mismo jugador con el mismo signo: la figura reacciona las dos veces (`ultimo.n` crece).

---

### Task 1: Motor — evento de puntos, castigo y permiso

**Files:**
- Modify: `src/content/risa.ts` (`castigo.contacto?: boolean` en `JuegoRisa` y la marca en cada juego)
- Modify: `src/engine/partida.ts` (`SeleccionFisico`, `jugadaFisico`)
- Test: `src/engine/fisicoCastigo.test.ts`

**Interfaces:**
- Produces, en `SeleccionFisico`:
  - `ultimo?: { jugador: string; delta: number; n: number }`, con `n` que sube en cada entrega de puntos.
  - `castigo?: { jugador: string; texto: string; contacto: boolean; estado: "pregunta" | "puesto" | "cambiado"; n: number }`.
- Produces jugadas:
  - Del anfitrión: `{ castigo: jugadorId }` y `{ castigo: jugadorId, sinContacto: true }`. La segunda cambia uno en `"pregunta"` a `"cambiado"` con el texto de interior.
  - De la persona castigada: `{ consiento: boolean }`. `true` → `"puesto"`. `false` → `"cambiado"` con el texto de interior.
- Produces: `contactoRisa(j: JuegoRisa, lugar: LugarId): boolean` en `risa.ts` (`!!j.castigo.contacto && LUGARES_MOJADOS.includes(lugar)`).

Marca `contacto: true` (otra persona actúa sobre ti) en: pinzas y los juegos de las líneas de `castigo` con globo reventado por otro, harina en la cabeza o espuma en la palma. **No** la llevan los que se hace uno mismo: cara en harina (61), dibujo en la espalda (160), imitar la figura (182) y echarse su vaso (204).

- [ ] **Step 1: Pruebas que fallan** en `fisicoCastigo.test.ts`. Juego `no-te-rias` (castigo exterior con globo) en lugar `alberca` y en `interior`, 3 jugadores, anfitrión = primero:
  - El anfitrión castiga a B en alberca → `castigo` = `{ jugador: B, contacto: true, estado: "pregunta" }` y el texto es el de exterior.
  - B manda `{ consiento: true }` → `"puesto"`.
  - Otra vez, con B mandando `{ consiento: false }` → `"cambiado"` y el texto es `RISA["no-te-rias"].castigo.interior`.
  - C manda `{ consiento: true }` sobre el castigo de B → sin cambio.
  - El anfitrión manda `{ consiento: true }` sobre el castigo de B → sin cambio. Con `{ castigo: B, sinContacto: true }` → `"cambiado"`.
  - En interior → `contacto: false`, `estado: "puesto"`.
  - Un castigo a un id que no existe → sin cambio.
  - Dar +2 a B dos veces → `ultimo.n` pasa de 1 a 2 y `ultimo.delta` vale 2.
  - La siguiente ronda (`preparar`) arranca sin `castigo` ni `ultimo`.
- [ ] **Step 2:** `npx vitest run src/engine/fisicoCastigo.test.ts` → FAIL.
- [ ] **Step 3: Implementar** en `jugadaFisico`. Las ramas de castigo y consentimiento van antes de la regla «solo el anfitrión», porque la persona castigada no es anfitriona. El castigo solo existe en juegos de risa (`risaDe(e)`). El lugar es `e.cfg.lugar`. Cada cambio deja su línea en la bitácora: `registrar(e, "castigo", …)`.
- [ ] **Step 4:** Correr la prueba → PASS. Después, `npx vitest run src/engine` sin fallas.
- [ ] **Step 5:** Commit.

### Task 2: TV — fila de personajes que reaccionan y aviso del castigo

**Files:**
- Create: `src/juegos/fisico/escenaFisico.tsx`
- Modify: `src/juegos/fisico/tv.tsx`, `src/juegos/fisico/risa.tsx` (`TvRisa`), `src/juegos/fisico/fisico.css`
- Test: `src/juegos/fisico/escenaFisico.test.ts`

**Interfaces:**
- Consumes: `selFisico(v).ultimo` y `selFisico(v).castigo` (Task 1).
- Produces:
  - `momentosFisico(v: Publico): { id: string; cual: Momento; n: number }[]`, función pura en `escenaFisico.tsx`.
  - `<EscenaFisico v miembros />`: fila `Escena3D modo="sala"`, con nombre y puntos de cada jugador debajo, igual que la TV de El impostor.
  - `<AvisoCastigo v />`: «Castigo para Beto: …» y, en `"pregunta"`, «Esperando que Beto acepte».

Reglas de `momentosFisico`:
- Durante la ronda, solo `ultimo.jugador`: `victoria` si `delta > 0` y `derrota` si `delta < 0`, con `n = ronda * 1000 + ultimo.n`.
- Revelada: cada jugador con delta ≠ 0 en `revelado.deltas`, `victoria` o `derrota` según el signo, con `n = ronda * 1000 + 999`.

- [ ] **Step 1: Pruebas que fallan:**
  - +3 a B → `[{ id: B, cual: "victoria" }]`.
  - −2 a C → `derrota`.
  - Dos +1 seguidos dan `n` distintos.
  - Revelada con deltas `{ A: 2, B: -1, C: 0 }` → A `victoria`, B `derrota`, C sin momento.
- [ ] **Step 2:** FAIL. **Step 3:** Implementar. Poner `EscenaFisico` abajo y `AvisoCastigo` en `TvFisico` y `TvRisa`, sin quitar lo que ya muestran. Con más de 5 jugadores se usa la misma clase `muchos` que la TV de El impostor. **Step 4:** PASS.
- [ ] **Step 5:** Verlo en `alv-hub-demo` a 1280×720 (Local, 4 jugadores falsos, No te rías): dar y quitar puntos y ver reaccionar a la figura, revelar y lanzar un castigo. Commit.

### Task 3: Celular — botón de castigo, pregunta de permiso y teléfono compartido

**Files:**
- Modify: `src/juegos/fisico/celular.tsx`, `src/juegos/fisico/manoRisa.ts`, `src/juegos/fisico/fisico.css`
- Test: `src/juegos/fisico/manoRisa.test.ts` (crear si no existe)

**Interfaces:**
- Consumes: jugadas y `castigo` de Task 1.
- Produces: `manoRisa` devuelve `castigo.jugador` cuando `castigo.estado === "pregunta"` y esa persona está en el aparato. Esto tiene prioridad sobre el turno y el reloj.

- [ ] **Step 1: Prueba que falla:** castigo en `"pregunta"` para B, con B en el aparato → `manoRisa` = B; en `"puesto"` → como antes.
- [ ] **Step 2:** FAIL. **Step 3:** Implementar:
  - En la fila de cada jugador del panel del anfitrión (juegos de risa), un botón «Castigo».
  - Si hay una pregunta pendiente, el anfitrión ve «Esperando a Beto» y el botón «Cambiar a uno sin contacto».
  - El celular de la persona castigada muestra el texto, «¿Aceptas?» y los botones «Sí, va» y «No, otro sin contacto».
  - Todos ven el castigo vigente.
- [ ] **Step 4:** PASS. Después, `npm run typecheck` y `npx vitest run` completo.
- [ ] **Step 5:** Verlo en `alv-hub-demo` a 375×812: el anfitrión castiga a un falso en alberca. Probar el flujo «No». En Local, la pantalla de pasar el teléfono a la persona castigada. Commit.
