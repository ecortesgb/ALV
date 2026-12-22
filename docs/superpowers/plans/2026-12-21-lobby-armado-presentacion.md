# Lobby que se arma y presentación de concursantes — plan de trabajo

> **Para agentes:** SUB-SKILL REQUERIDA: superpowers:subagent-driven-development o superpowers:executing-plans, tarea por tarea. Los pasos usan casillas (`- [ ]`).

**Meta:** que en el lobby la figura se desarme y se arme pieza por pieza al cambiar de personaje o al llegar, y que al arrancar una partida la pantalla principal presente a cada concursante.

**Arquitectura:** el armado vive en la escena 3D (`tools/minifig/escena.js`, modo `sala`), que ya usan el celular y la TV. La presentación es una pantalla previa a las tarjetas de «cómo jugar» (`ComoJugar`), con su lógica pura en `src/app/presentacion.ts`. «Saltar» viaja por un canal de difusión de la sala. No se toca el motor de los juegos ni la base.

**Tecnología:** React 18 + Vite, three.js r128 dentro del iframe `escena.html`, vitest (solo `*.test.ts`).

**Diseño:** `docs/superpowers/specs/2026-12-21-lobby-armado-presentacion-design.md` (aprobado por Elías el 2026-12-21).

## Reglas generales
- Sin SQL, sin migraciones, sin push. Commits locales, cada uno solo con sus archivos (`git commit -- <rutas>`).
- `tools/minifig/escena.js` se edita y se copia idéntico a `public/minifig/escena.js` (lo exige una prueba).
- Nada de LEGO Party ni Netflix en el repo (es público).
- Con «reducir movimiento» (`QUIETO`, línea ~454 de `escena.js`; en React `matchMedia("(prefers-reduced-motion: reduce)")`): sin armado ni desarmado, y la presentación muestra nombre y figura quietos.
- Todo cabe sin bajar a 375×812 y a 1280×720.
- Nunca `npx tsc -b`: usar `npm run typecheck`.
- Tiempos (del diseño): desarmado ~0.4 s; armado piernas → torso → brazos → cabeza, ~0.25 s por parte con rebote; presentación 1.5 s por jugador (0.8 s con 9 o más) + 2 s de foto final por cada página de 8; tope 20 s.

## Lo que más puede fallar (cada uno tiene su prueba en la tarea indicada)
1. **La figura nueva (v3) llega tarde:** el GLB carga después; el armado debe empezar cuando aparece la figura de verdad, no animar un grupo vacío (Tarea 2).
2. **Cambiar de figura dos veces seguidas:** el armado anterior se corta y nunca quedan dos figuras en el mismo lugar (Tarea 2).
3. **Pasar de página en la TV con 9–16, volver de un juego o recargar:** las figuras aparecen como hoy, sin armarse (Tareas 1 y 3).
4. **Alguien sale de la sala a media presentación:** se salta a esa persona sin trabarse (Tarea 4).
5. **El aviso de «Saltar» se pierde o la TV se recarga:** la TV termina sola y pasa a las tarjetas; nunca se queda en la presentación (Tarea 5).

---

### Tarea 1: Lógica pura de la presentación y de las llegadas

**Archivos:**
- Crear: `src/app/presentacion.ts`
- Prueba: `src/app/presentacion.test.ts`

**Interfaces que produce:**
- `porPresentar(jugadores: readonly string[], ya: readonly string[]): string[]` — los de la partida que no se han presentado, en el orden de `jugadores`.
- `duracionPresentacion(n: number): number` — milisegundos. `0` si `n === 0`; si no, `n * (n >= 9 ? 800 : 1500) + 2000 * Math.ceil(n / 8)`, con un máximo de `20000`.
- `leerPresentados(sala: string): string[]` y `marcarPresentados(sala: string, ids: readonly string[]): void` — `localStorage`, clave `alv-presentados-<sala>`; si falla el almacenamiento, `leer` da `[]` y `marcar` no hace nada.
- `llegadasNuevas(sala: string, ids: readonly string[]): Set<string>` — `sessionStorage`, clave `alv-lobby-vistos-<sala>`. La primera vez que se llama para una sala devuelve un conjunto vacío y guarda `ids` (los que ya estaban no se arman). Después devuelve los `ids` que no estaban guardados y los agrega.

- [ ] **Paso 1: Escribir las pruebas que fallan**

```ts
describe("presentación", () => {
  it("la primera vez presenta a todos y luego solo a los nuevos", () => {
    expect(porPresentar(["a", "b", "c"], [])).toEqual(["a", "b", "c"]);
    expect(porPresentar(["a", "b", "c", "d"], ["a", "b", "c"])).toEqual(["d"]);
    expect(porPresentar(["a", "b"], ["a", "b"])).toEqual([]);
  });
  it("duración con 0, 3, 8, 9 y 16", () => {
    expect(duracionPresentacion(0)).toBe(0);
    expect(duracionPresentacion(3)).toBe(6500);
    expect(duracionPresentacion(8)).toBe(14000);
    expect(duracionPresentacion(9)).toBe(11200);
    expect(duracionPresentacion(16)).toBe(16800);
    expect(duracionPresentacion(40)).toBe(20000);
  });
  it("marca y lee por sala", () => { marcarPresentados("S1", ["a"]); expect(leerPresentados("S1")).toEqual(["a"]); expect(leerPresentados("S2")).toEqual([]); });
  it("llegadas: los que ya estaban no se arman; los que entran después sí; recargar no los vuelve a armar", () => {
    expect([...llegadasNuevas("L1", ["a", "b"])]).toEqual([]);
    expect([...llegadasNuevas("L1", ["a", "b", "c"])]).toEqual(["c"]);
    expect([...llegadasNuevas("L1", ["a", "b", "c"])]).toEqual([]);
  });
});
```
(Limpiar `localStorage` y `sessionStorage` en `beforeEach`; si el entorno de vitest no los tiene, simularlos como en otras pruebas de `src/app`.)

- [ ] **Paso 2:** `npx vitest run src/app/presentacion.test.ts` → falla porque no existe el módulo.
- [ ] **Paso 3:** implementar las cinco funciones en `src/app/presentacion.ts`.
- [ ] **Paso 4:** misma orden → pasa.
- [ ] **Paso 5:** commit «Presentación: lógica de quién se presenta y cuánto dura».

### Tarea 2: Armado y desarmado en la escena (modo `sala`)

**Archivos:**
- Modificar: `tools/minifig/escena.js` (`ponerFiguras`, `quitar`, `iniciarV3`, `respaldoV3`, el bucle de animación donde hoy está `e.tele`)
- Copiar a: `public/minifig/escena.js`

**Interfaces:**
- Consume: cada elemento de la lista `figuras` puede traer `arma: true` (Tarea 3).
- Produce: en modo `sala`, una figura se **arma** si (a) ya existía con ese id y cambió su figura v2 (`huellaDe(fx)` distinta; que solo aparezca el plano v3 de la misma figura no cuenta) o (b) es nueva y trae `arma: true`. Si no, aparece como hoy (`e.tele`).

- [ ] **Paso 1: Partes de una figura** — `partesDe(e)` devuelve `[{ obj: THREE.Object3D, grupo: "piernas" | "torso" | "brazos" | "cabeza" }]`. v2: articulaciones de `e.obj.userData.j` (`legL`, `legR`/`legsG` → piernas; `torso`; `armL`, `armR` → brazos; `head` → cabeza). v3: mallas con `userData.slot` agrupadas por su ranura (revisar las ranuras reales del GLB en `tools/personajes/motor-personajes.js`). Si no hay al menos 3 grupos, devuelve `[]` y se usa el teletransporte de hoy. **Ojo con v3:** son mallas con esqueleto (`SkinnedMesh`, `bindMode` «attached»): mover su `position` no las mueve. Mientras dure la animación, ponerlas en `bindMode = "detached"` (y regresarlas al terminar) o mover los huesos raíz de cada parte. Comprobarlo primero con Iron Man (v3) antes de seguir.
- [ ] **Paso 2: Desarmado** — al cambiar la figura de un id en `sala` y sin `QUIETO`: la figura vieja no se quita al instante; pasa a una lista `desarmando` con su hora de inicio. Cada parte recibe una velocidad hacia arriba y a un lado, con giro y gravedad. A los 0.45 s se libera con el `quitar` de hoy (incluye `v3.quitar()`). Un segundo cambio del mismo id durante el desarmado libera de inmediato al anterior.
- [ ] **Paso 3: Armado** — la figura nueva guarda `e.arma = { t0, partes }` y empieza con sus partes desplazadas hacia arriba e invisibles. Bajan en el orden piernas → torso → brazos → cabeza, 0.25 s cada una, con rebote. Al terminar, cada parte regresa a su lugar exacto y la figura saluda (el momento «saludo» que ya existe). Si la figura es v3 y todavía no carga (grupo vacío con `sinRespaldo`), el armado espera: arranca en `iniciarV3` al cambiar el grupo, o en `respaldoV3` si falla.
- [ ] **Paso 4: Copiar** — `cp tools/minifig/escena.js public/minifig/escena.js`.
- [ ] **Paso 5: Prueba de copias** — `npx vitest run` con la prueba que compara las dos escenas → pasa.
- [ ] **Paso 6: A la vista** — `alv-hub-demo` (4183, `?yo=Ana`, «Jugar en este aparato»), lobby a 375×812 y TV (`#/tv/<código>`) a 1280×720: cambiar la figura de Ana (desarma y arma en los dos), cambiarla dos veces rápido (nunca dos figuras), probar una v2 y una v3, emular «reducir movimiento» (cambio simple). Capturas en `juegos-fiesta\auditoria-diseno\lobby-armado-*.png`.
- [ ] **Paso 7:** commit «Lobby: la figura se desarma y se arma pieza por pieza».

### Tarea 3: Marca «arma» solo para llegadas de verdad

**Archivos:**
- Modificar: `src/app/figura3d.tsx` (`EnEscena` gana `arma?: boolean`; revisar que `conAnim` y `paraEscena` lo dejen pasar)
- Modificar: `src/pantallas/SalaEspera.tsx` (`Pedestales`)

**Interfaces:**
- Consume: `llegadasNuevas(sala, ids)` de la Tarea 1.
- Produce: `Pedestales` recibe un prop nuevo `sala?: string` (código de la sala). Con él, a cada figura cuyo id viene en `llegadasNuevas(sala, ids)` le pone `arma: true` mientras esté en pantalla. Sin `sala`, nunca hay `arma`. Pasar `sala` desde el lobby del celular (`src/pantallas/lobby/Lobby.tsx`) y desde el de la TV (`src/roles/pantalla/Pantalla.tsx`, rama `LOBBY_NUEVO`).

- [ ] **Paso 1:** agregar `arma` a `EnEscena` y comprobar que llega a la escena (en la `firma` no hace falta: solo importa al crear la figura).
- [ ] **Paso 2:** calcular las llegadas en `Pedestales` con `useMemo` sobre los ids (la función ya guarda en `sessionStorage`; llamarla una sola vez por cambio de lista).
- [ ] **Paso 3:** pasar `sala` desde los dos lobbies.
- [ ] **Paso 4:** `npm run typecheck` → sin errores.
- [ ] **Paso 5: A la vista** — en `alv-hub-demo` con el lobby y la TV abiertos: agregar un «Jugador de prueba» (se arma en su cabina en los dos), recargar (nadie se arma), y con 9 o más pasar de página en la TV (nadie se arma).
- [ ] **Paso 6:** commit «Lobby: se arma quien llega, no al recargar ni al cambiar de página».

### Tarea 4: Pantalla de presentación

**Archivos:**
- Crear: `src/juegos/general/Presentacion.tsx`, `src/juegos/general/presentacion.css`
- Modificar: `src/juegos/general/ComoJugar.tsx` (prop nuevo), `src/juegos/general/tv.tsx`

**Interfaces:**
- Consume: `porPresentar`, `duracionPresentacion`, `leerPresentados`, `marcarPresentados` (Tarea 1); `arma` en `EnEscena` (Tarea 3); `colorDe` y `varsColor` como en `SalaEspera.tsx`.
- Produce:
  - `Presentacion({ ids, miembros, alTerminar }: { ids: string[]; miembros: readonly Miembro[]; alTerminar: () => void })`: se dibuja con portal en la raíz `.D`, igual que `PantallaCarga`. Tiene una sola `Escena3D modo="sala" columnas={1}`: cada turno cambia la figura (id nuevo con `arma: true`). Encima, el nombre grande con el color del jugador y «2 de 5». Al final viene la foto con todos (`columnas` = cuántos haya, en páginas de 8, 2 s cada una) y «¡Estos son los concursantes!». Quien ya no esté en `miembros` se salta. Al terminar llama `alTerminar` una sola vez. Con reducir movimiento: la misma secuencia, sin animaciones CSS.
  - `ComoJugar` gana `presentar?: { sala: string; miembros: readonly Miembro[] }`. Con él calcula `ids = porPresentar(v.jugadores.map(j => j.id), leerPresentados(sala))` una vez al montar. Si hay ids, primero muestra `Presentacion` y, al terminar, `marcarPresentados(sala, ids)` y sigue con `PantallaCarga`.
  - Fondo: el de las tarjetas (`cg-fondo`, oscuro) con un reflector en CSS. El arte propio lo genera Elías después (texto para Gemini en el reporte final).
- `tv.tsx` le pasa `presentar={{ sala, miembros }}` (sacar el código de la sala de donde la TV ya lo tiene).

- [ ] **Paso 1:** `Presentacion.tsx` y su CSS. Cabe a 1280×720 y a 375×812, y el nombre no se corta con 16 caracteres.
- [ ] **Paso 2:** conectarla en `ComoJugar` y `tv.tsx`.
- [ ] **Paso 3:** `npm run typecheck` → sin errores.
- [ ] **Paso 4: A la vista** — TV a 1280×720 con Ana + 4 falsos, arrancando ¿Qué prefieres?: los 5 se presentan uno por uno y luego sale la foto de todos. Arrancar otro juego en la misma sala: ya no hay presentación. Agregar un falso y arrancar otro juego: solo se presenta él. Con Ana + 15 falsos: dura ≤ 17 s y la foto va en 2 páginas. Capturas `presentacion-*.png`.
- [ ] **Paso 5:** commit «Presentación de concursantes en la TV al arrancar la partida».

### Tarea 5: Celular del anfitrión y «Saltar»

**Archivos:**
- Modificar: `src/app/presentacion.ts` (canal), `src/pantallas/Sala.tsx` (carga en Local), `src/juegos/general/celular.tsx` (carga del anfitrión en línea, cuando hay `alComenzar`), `src/juegos/general/ComoJugar.tsx`, `src/juegos/general/Presentacion.tsx`
- Prueba: `src/app/presentacion.test.ts`

**Interfaces:**
- Produce en `presentacion.ts`:
  - `avisarSalto(sala: string): void` — abre `abrirDifusion("presentacion-" + sala)` (de `src/servicios/difusion.ts`), envía el evento `"saltar"` y cierra a los 2 s. Es un canal propio: no se mezcla con los latidos de `pantalla-<sala>`. Esto es una decisión del plan: el diseño decía usar ese canal y aquí se usa uno separado.
  - `alSaltar(sala: string, f: () => void): () => void` — escucha ese canal y devuelve la función para cerrarlo.
- `ComoJugar` gana `aviso?: boolean`. Con `presentar` y `aviso`, en lugar de la presentación muestra «Presentando a los concursantes…», los nombres en fila y un botón «Saltar ▶▶» de al menos 44 px. «¡Iniciar!» de `PantallaCarga` no sale hasta que pasa `duracionPresentacion(ids.length)` o se toca «Saltar». «Saltar» llama `avisarSalto(sala)` y marca a todos como presentados.
- `Presentacion` (en la TV) escucha `alSaltar(sala, …)`: al recibirlo, termina ya (marca y sigue a las tarjetas).
- Dónde se usa: celular del anfitrión con TV → `presentar` + `aviso`. Local sin TV (`compartido && !conPantalla` en `Sala.tsx`) → `presentar` sin `aviso`: la presentación completa en el celular, con su propio «Saltar». Los demás celulares quedan igual.

- [ ] **Paso 1: Prueba que falla** — `alSaltar` recibe lo que manda `avisarSalto` (sin nube, usa BroadcastChannel; si vitest no lo tiene, simularlo como las demás pruebas de difusión), y la función que devuelve deja de recibir:
```ts
it("saltar llega y se puede dejar de escuchar", () => {
  const f = vi.fn(); const cerrar = alSaltar("S9", f);
  avisarSalto("S9"); /* esperar el mensaje */ expect(f).toHaveBeenCalledTimes(1);
  cerrar(); avisarSalto("S9"); expect(f).toHaveBeenCalledTimes(1);
});
```
- [ ] **Paso 2:** implementar las dos funciones → pasa.
- [ ] **Paso 3:** el aviso y la espera de «¡Iniciar!» en `ComoJugar`; conectarlo en `celular.tsx` (solo con `alComenzar`) y en `Sala.tsx` (Local).
- [ ] **Paso 4:** `npm run typecheck` y `npx vitest run` (toda la suite) → todo pasa.
- [ ] **Paso 5: A la vista** — celular 375×812 + TV 1280×720 (otra pestaña, `#/tv/<código>`): el celular muestra el aviso y la TV la presentación. Tocar «Saltar»: la TV pasa a las tarjetas en ≤ 1 s. Si no se toca, «¡Iniciar!» aparece al terminar. Local sin TV: la presentación completa en el celular. Recargar la TV a media presentación: no se traba.
- [ ] **Paso 6:** `npm run build` → sin errores.
- [ ] **Paso 7:** commit «Presentación: aviso y Saltar en el celular del anfitrión».

### Cierre
- Revisión final del conjunto por un revisor aparte (diff contra `bf4ff9a`).
- Actualizar el Estado de `juegos-fiesta\CLAUDE.md` (con la herramienta Edit) con los commits, lo probado y lo que falta (aparatos reales; arte del escenario).
- Para Elías: el texto para pedirle a Gemini el fondo del escenario (azotea de noche, reflectores, telón, sin marcas ni personajes).
