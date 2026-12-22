# Personajes vivos — plan de trabajo

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Personajes del lobby más grandes, los 8 con su personalidad también en Local, y en la TV durante los juegos de mesa una fila de personajes 3D que reaccionan.

**Architecture:** Lógica pura nueva en `src/pantallas/mesaEstado.ts` (estado de cada jugador en la ronda, reacciones, orden de la fila) y en `src/app/vidaVarios.ts` (varios directores de vida con desfase). La escena 3D (`tools/minifig/escena.js`, modo sala) gana dos perillas: ancho por figura (lobby) y «al frente». `FilaMesa.tsx` arma la fila de la TV con `Escena3D`; `MesaJuego` la usa en modo «tv».

**Tech Stack:** React + TypeScript, Vite, vitest (solo corre `*.test.ts`), three.js r128 dentro de un iframe.

**Spec:** `docs/superpowers/specs/2026-12-22-personajes-vivos-design.md`

## Global Constraints

- Sin SQL, sin cambiar `src/engine` ni lo que viaja por la red (mismo canal `gestos-<sala>`, mismo `EventoVida`).
- `tools/minifig/escena.js` se edita ahí y se copia idéntico a `public/minifig/escena.js` (una prueba lo compara).
- «Reducir movimiento» (`MENOS_MOVIMIENTO` en la escena): sin paso al frente ni saltos.
- Botones ≥ 44 px; todo cabe sin bajar a 1280×720 (TV) y 375×812 (celular).
- El celular durante los juegos no cambia (sigue con las caras).
- Físico (`v.motor === "fisico"`) conserva su fila propia; la nueva no aparece ahí.
- Commits locales en `main` (regla del proyecto: «main avanza directo»), sin push.
- Nunca `npx tsc -b`; usar `npm run typecheck`.

## Review Focus

1. Juego por equipos con un equipo de 1 y otro de 4 (Trivia): la fila agrupa y los encabezados no se enciman.
2. Jugador que sale a media partida (ya no está en `miembros`): la fila no deja hueco ni truena (`figura` null).
3. Recargar la TV a media ronda: no repite festejos viejos ni «contesta» de quienes ya contestaron.
4. Verdad o reto: el turno son dos personas (pregunta y responde); las dos dan el paso al frente.
5. Pestaña oculta de la TV: la vida no se acumula ni dispara todo junto al volver.

---

### Task 1: Estado de la ronda y orden de la fila (lógica pura)

**Files:**
- Create: `src/pantallas/mesaEstado.ts`
- Modify: `src/pantallas/MesaJuego.tsx` (usa el módulo; comportamiento igual)
- Test: `src/pantallas/mesaEstado.test.ts`

**Interfaces:**
- Produces:
  - `type EstadoFicha = "festeja" | "lamenta" | "turno" | "listo" | "pensando" | "fuera" | ""`
  - `reaccionesRonda(v: Publico): Record<string, { tipo: "festeja" | "lamenta"; delta: number }>` — mueve aquí el mapa `ANTES` y su cálculo de `MesaJuego` tal cual.
  - `estadoDe(v: Publico, id: string, reac: ReturnType<typeof reaccionesRonda>): EstadoFicha` — misma prioridad que hoy (fuera > reacción > turno > listo > pensando).
  - `momentosMesa(v: Publico, reac): { id: string; cual: "saludar" | "victoria" | "derrota"; n: number }[]` — contestó (fase «contestando», en `v.contestaron`): `saludar`, `n = v.ronda * 1000 + índice en v.contestaron`; al revelar: festeja → `victoria`, lamenta → `derrota`, `n = v.ronda * 1000 + 999`.
  - `ordenFila(v: Publico): { ids: string[]; grupos: { titulo: string; puntos: number; desde: number; hasta: number }[] }` — sin grupos: `v.jugadores` en su orden y `grupos: []`; con grupos: grupos ordenados por id (como `lados()`), sus jugadores seguidos, `desde`/`hasta` índices de columna (inclusive).
  - `turnoDe` y `lados` se quedan exportados desde `MesaJuego.tsx` (la prueba vieja los importa de ahí); `turnoDe` se mueve a `mesaEstado.ts` y `MesaJuego` lo reexporta.

- [ ] **Step 1: Pruebas que fallan** en `mesaEstado.test.ts`:
  - `estadoDe`: eliminado → `"fuera"` aunque tenga turno; en «contestando» con `esperados.length > 1`, quien no contestó → `"pensando"`, quien contestó → `"listo"`; turno → `"turno"`.
  - `reaccionesRonda`: ronda con puntos 0→2 para A y B esperado sin sumar → A `festeja` delta 2, B `lamenta`; en Verdad o reto solo `responde` se lamenta, nunca `pregunta`.
  - `momentosMesa`: A y C contestaron en ese orden en ronda 3 → `[{A,"saludar",3000},{C,"saludar",3001}]`; al revelar → `victoria`/`derrota` con `n` 3999; misma vista llamada dos veces → mismo resultado (sin repetir al recargar).
  - `ordenFila`: 3 sin grupos → ids en orden y `grupos: []`; grupos g2 = [D] y g1 = [A,B,C] → `ids = [A,B,C,D]`, `grupos = [{titulo g1, desde 0, hasta 2}, {titulo g2, desde 3, hasta 3}]`.
- [ ] **Step 2:** `npx vitest run src/pantallas/mesaEstado.test.ts` → FAIL (módulo no existe).
- [ ] **Step 3:** Crear `mesaEstado.ts`; `MesaJuego.tsx` usa `reaccionesRonda` y `estadoDe` en lugar de su código interno.
- [ ] **Step 4:** `npx vitest run src/pantallas` → PASS (incluye `MesaJuego.test.ts` sin cambios).
- [ ] **Step 5:** Commit `Mesa: estado de la ronda y orden de la fila en un módulo puro`.

### Task 2: Vida de varios jugadores con desfase

**Files:**
- Create: `src/app/vidaVarios.ts`
- Modify: `src/app/vidaPerfil.ts` (nueva `emitirVidaEscena`), `src/app/perfiles.ts` (contexto «mesa»), `src/pantallas/lobby/Lobby.tsx`
- Test: `src/app/vidaVarios.test.ts`

**Interfaces:**
- Consumes: `crearDirector`, `perfilEfectivo`, `ESPACIADO`, `Accion` (`perfiles.ts`); `emitirVidaPropia` (`vidaPerfil.ts`).
- Produces:
  - `Contexto` suma `"mesa"`; `CON_VIDA` la incluye; `ESPACIADO.mesa = 2.2`.
  - `emitirVidaEscena(jugador: string, a: Accion, ahora?: number): EventoVida | null` — igual que `emitirVidaPropia` pero SOLO a las escenas de este aparato (no a `alVidaPropia`).
  - `crearVidaVarios(o: { jugadores: { id: string; figura: FiguraV2 | null | undefined }[]; contexto: Contexto; emitir: (id: string, a: Accion) => void; azar?: () => number; oculto?: () => boolean; separacionMs?: number }): () => void` — un director por jugador con perfil; primera espera = `dir.espera() * azar()` (desfase); entre dos emisiones de jugadores distintos al menos `separacionMs` (por omisión 900): si toca antes, ese turno se pospone a lo que falte; con `oculto()` no emite; devuelve la función para parar.
  - `useVidaVarios(o: { activo: boolean; jugadores: …; contexto: Contexto; emitir? })` — envoltura en hook; por omisión `emitir = emitirVidaPropia`. Se rehace cuando cambia la lista de ids o sus perfiles (clave de ids + perfiles).

- [ ] **Step 1: Pruebas que fallan** (`vi.useFakeTimers()`):
  - dos jugadores con el mismo perfil y `azar` fijo distinto por llamada: sus primeras emisiones caen en instantes distintos.
  - con `separacionMs: 900`, nunca hay dos emisiones a menos de 900 ms (avanzar 60 s y revisar los tiempos registrados).
  - jugador sin perfil (`figura` null y personaje sin perfil) no emite.
  - `oculto: () => true` → cero emisiones en 60 s.
  - la función devuelta para todo: después de llamarla, cero emisiones.
  - `emitirVidaEscena` llama a los oyentes de `alVida` y NO a los de `alVidaPropia`.
- [ ] **Step 2:** `npx vitest run src/app/vidaVarios.test.ts` → FAIL.
- [ ] **Step 3:** Implementar; en `Lobby.tsx` reemplazar `useVidaPropia(...)` por `useVidaVarios({ activo: true, contexto: "lobby", jugadores })` con `jugadores` = todos los `miembros` si `esLocal(sala.id)`, si no `yo` + `sostenidos.de(sala.id)` que estén en `miembros`.
- [ ] **Step 4:** `npx vitest run src/app` y `npm run typecheck` → PASS.
- [ ] **Step 5:** Commit `Vida: los jugadores de este aparato se mueven con su personalidad, con desfase`.

### Task 3: Escena en modo sala: figuras más grandes y «al frente»

**Files:**
- Modify: `tools/minifig/escena.js` (+ copia a `public/minifig/escena.js`), `src/app/figura3d.tsx`, `src/pantallas/SalaEspera.tsx`

**Interfaces:**
- Produces:
  - Parámetro de la escena `af` (ancho por figura en unidades; hoy fijo 1.9 en `minimo = n * 1.9 + 0.3` de `encuadrar()`); sin `af` todo igual que hoy (Físico, presentación, El impostor no cambian).
  - Mensaje `{ tipo: "frente", ids: string[] }` en modo sala: esas figuras crecen a 1.15 y avanzan hacia la cámara en ~0.35 s, y vuelven al quitarlas; con `MENOS_MOVIMIENTO` no hace nada.
  - `Escena3D` props `anchoFigura?: number` (va como `&af=`) y `frente?: string[]` (se manda al cambiar y al avisar «listo»).
- [ ] **Step 1:** Medir hoy en `alv-hub-demo` (Local, Ana + 7 de prueba, 1280×720): alto en px de cada figura y ancho de cada cabina (anotar en el ledger).
- [ ] **Step 2:** Implementar `af` y elegir el valor en `SalaEspera` midiendo: la figura más ancha (con objeto) no pasa del borde de su cabina y crece al menos 1.4 veces; los pies siguen sobre su pedestal (ajustar `centro` solo cuando hay `af`). Anotar valor y medidas en el ledger.
- [ ] **Step 3:** Implementar «frente» y `frente` en `Escena3D`; probar en el lobby mandando el mensaje a mano: crece y vuelve; con `?quieto=1` no se mueve.
- [ ] **Step 4:** Copiar la escena a `public/`, `npx vitest run src/app` (prueba de copia) y `npm run typecheck` → PASS. Ver el lobby a 1280×720 y 375×812 (el celular no cambia).
- [ ] **Step 5:** Commit `Lobby: personajes más grandes; escena con paso al frente`.

### Task 4: Fila de personajes en la TV durante los juegos

**Files:**
- Create: `src/pantallas/FilaMesa.tsx`, estilos en `src/pantallas/mesa.css`
- Modify: `src/pantallas/MesaJuego.tsx` (modo «tv»)

**Interfaces:**
- Consumes: `ordenFila`, `estadoDe`, `reaccionesRonda`, `momentosMesa`, `turnoDe` (Task 1); `crearVidaVarios`/`useVidaVarios`, `emitirVidaEscena` (Task 2); `Escena3D` con `frente` (Task 3).
- Produces: `FilaMesa({ v, miembros }: { v: Publico; miembros: MiembroMesa[] })`.
- [ ] **Step 1:** `FilaMesa`: `Escena3D modo="sala"` con las figuras en el orden de `ordenFila` (`columna` = índice, color `colorDe`), `columnas = ids.length`, `momentos = momentosMesa(...)`, `frente = turnoDe(v)`, `vida="mesa"`; `useVidaVarios({ activo: true, contexto: "mesa", jugadores, emitir: emitirVidaEscena })`. Debajo, una columna por jugador con nombre, puntos, comodines ⚡, insignia del estado (los mismos símbolos de hoy), `±delta` al revelar y `GestoFicha`. Encima, encabezado por grupo (nombre y puntos) abarcando `desde`–`hasta`.
- [ ] **Step 2:** `MesaJuego` en modo «tv» y `v.motor !== "fisico"`: contenido del juego arriba y `FilaMesa` abajo (sin las caras de los lados). Físico y el celular, igual que hoy.
- [ ] **Step 3:** `npm run typecheck` y `npx vitest run src/pantallas` → PASS.
- [ ] **Step 4:** Ver en `alv-hub-demo` con la TV en otra pestaña (recargarla) a 1280×720: ¿Qué prefieres? con Ana + 7 (contestan, revelación con festejo y lamento, nada se sale ni se encima), Verdad o reto (dos al frente), Trivia por equipos desiguales (encabezados), Físico (una sola fila). Capturas en `juegos-fiesta\auditoria-diseno\personajes-vivos-*.png`.
- [ ] **Step 5:** Commit `TV: fila de personajes 3D que reaccionan durante los juegos`.

### Cierre

- [ ] `npm run typecheck`, `npx vitest run` (todas) y `npm run build` → sin errores.
- [ ] Revisión final de toda la rama por un revisor aparte.
- [ ] Actualizar Estado en `juegos-fiesta\CLAUDE.md`. Sin push hasta «Publica».
