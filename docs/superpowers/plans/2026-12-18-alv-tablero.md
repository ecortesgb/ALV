# ALV Tablero — plan de trabajo

> **Para quien ejecute:** usa superpowers:subagent-driven-development o superpowers:executing-plans, tarea por tarea. Los pasos usan casillas (`- [ ]`).

**Meta:** un juego nuevo «ALV Tablero» (motor `tablero`) que es el plato fuerte de la noche: dado, casillas en una ciudad 3D, casillas sociales de Desmadre, minijuegos de Party al cerrar cada ronda y coronas.

**Arquitectura:** motor puro `src/engine/tablero/` conectado a `aplicar` como un caso aparte (igual que `aldeanos`), con su estado en un campo propio `tablero` de `EstadoPartida`. Los jugadores mandan sus jugadas como `contestar` con un `valor` estructurado; el anfitrión manda filas `control` nuevas. El minijuego se abre con `avisarParty`; su podio regresa por el almacenamiento del navegador al celular del anfitrión, que lo envía al motor como control.

**Tecnología:** React + TypeScript + Vite, vitest (solo `*.test.ts`), Three.js r128 en `tools/minifig/escena.js`, Supabase.

**Diseño (léelo junto con este plan):** `docs/superpowers/specs/2026-12-18-alv-tablero-design.md` (aprobado por Elías el 18 dic 2026).

## Reglas globales

- Repo público: ninguna llave, contraseña ni dato personal en el código.
- `npm run typecheck` (nunca `npx tsc -b`). vitest no corre `.tsx`: toda pantalla tocada se ve en `alv-hub-demo` (4183) con TV a 1280×720 y celular a 375×812 antes de darla por hecha.
- Motor puro, sin pantallas. La TV solo recibe la vista pública.
- `tools/minifig/escena.js` se edita y se copia idéntico a `public/minifig/escena.js` (lo exige `src/app/animaciones.test.ts`).
- Todo import nuevo sin extensión dentro de `src/engine` va también a `supabase/functions/partida-prueba/deno.json`; `deno check supabase/functions/partida-prueba/index.ts` debe pasar.
- Monedas y coronas del tablero son de la partida; no se toca la economía de la cuenta ni los comodines de `comodines.ts`.
- Casilla social: filtros de lugar intactos; pasar solo con el Comodín ALV de la partida; cartas de trago siempre con «lo que tú elijas» y sin premio por tomar; contacto solo con el «Sí, va» de quien lo recibe.
- Números del diseño: corona 20 monedas; azul +3; roja −3 (mínimo 0); social cumplida +5; duelo apuesta 5; minijuego 1.º +10, 2.º +6, 3.º +4, demás +2; saltar minijuego todos +2; dado 1–6; ~32 casillas con 2 desvíos; objetos: Dado doble 8, Intercambio 12, Comodín ALV 5, máximo 3 en mano; «Tirar por él» a los 60 s; rondas Normal = 12 (2–4 jug.), 10 (5–6), 8 (7–8); Corta ×⅔ y Larga ×1.33 redondeado.
- Ninguna migración sin el «sí» de Elías; nada se publica sin su «Publica». Commits locales por ruta, con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Al terminar cada tarea: línea en Estado de `juegos-fiesta/CLAUDE.md`.

## Puntos de revisión (casos que ninguna prueba cubre solos y más pueden doler)

1. **Recargar o caerse a mitad de un turno** (después de tirar, antes de resolver la casilla): al reconstruir desde las filas la partida queda exactamente igual, sin volver a tirar. → prueba en Tarea 4.
2. **Podio que llega dos veces, tarde o de otra partida** (el anfitrión vuelve atrás, recarga la sala): solo cuenta el primero de esa ronda y esa partida; uno con ids que no son jugadores se ignora. → prueba en Tarea 7.
3. **Monedas que no alcanzan** (comprar corona con 19, objeto con la mano llena, perder en roja con 1): nunca negativas, nunca un cuarto objeto. → pruebas en Tareas 3 y 4.
4. **Un jugador sale a media partida**: su turno se salta, no bloquea el minijuego ni el final, conserva su lugar. → prueba en Tarea 4.
5. **Dos desvíos y el puesto de corona en la misma tirada** (pasa por el puesto y luego llega a un desvío): se pregunta en orden y se termina de mover con los pasos que quedaban. → prueba en Tarea 3.

---

### Tarea 1: Puente del minijuego (lo más riesgoso primero)

**Archivos:**
- Crear: `src/personajes/minijuegos/regresoTablero.ts` + `regresoTablero.test.ts`
- Modificar: `src/content/party.ts` (`AvisoParty` y `urlsParty` aceptan `tablero?: { partida: string; ronda: number; volver: string }`), `tools/personajes/minijuegos/control.js`, la TV de minijuegos (`tv-comun.js`) para el botón de volver.

**Interfaces:**
- Produce: `claveRegreso(partida: string): string` (= `alv-tablero-podio-<partida>`); `guardarRegreso(almacen: Storage, d: { partida: string; ronda: number; ranking: { id: string; lugar: number }[]; jugadores: { id: string; cuenta?: string; nombre?: string }[] }): void`; `leerRegreso(almacen: Storage, partida: string): RegresoTablero | null`; `podioAJugadores(r: RegresoTablero, jugadoresPartida: { id: string; cuenta?: string; nombre: string }[]): { jugador: string; lugar: number }[]` (empareja por cuenta, si no por nombre; descarta lo que no sea de la partida).
- En la URL del mando y la TV: `tablero=<partida>&ronda=<n>&volver=<ruta ALV codificada>`.

- [ ] **Paso 1:** pruebas de `regresoTablero.test.ts`: `guardarRegreso` + `leerRegreso` devuelve lo guardado; `leerRegreso` de otra partida → null; datos rotos → null; `podioAJugadores` empareja por cuenta, luego por nombre, ignora desconocidos y repetidos, y lugares fuera de 1..n.
- [ ] **Paso 2:** correr `npx vitest run src/personajes/minijuegos/regresoTablero.test.ts` → falla (no existe).
- [ ] **Paso 3:** implementar las 4 funciones.
- [ ] **Paso 4:** misma prueba → pasa.
- [ ] **Paso 5:** `control.js`: si la URL trae `tablero`, NO llama `darXp`; al llegar `estado` con `fase === "fin"` y `ranking`, el anfitrión llama `guardarRegreso(localStorage, …)` y ve el botón «Volver al tablero» que hace `location.assign(volver)`; los demás mandos y la TV ven «Volver al tablero» que regresa a su ruta de ALV (`#/sala/<código>` o `#/tv/<código>`). Sin `tablero` todo queda como hoy.
- [ ] **Paso 6 (prueba a la vista, decide si se sigue):** en `alv-hub-demo`, desde una sala Local de prueba con un botón provisional del anfitrión, abrir Esquiva la bala con `tablero=…`, jugarla con `?bots=2`, volver y comprobar en la consola que `leerRegreso` devuelve el podio en el celular del anfitrión. Repetir con una sala en línea de demostración. **Si no regresa de forma confiable en alguno de los dos, parar y avisar a Elías antes de la Tarea 2.**
- [ ] **Paso 7:** quitar el botón provisional; `npm run typecheck`; `npx vitest run` completo; commit.

### Tarea 2: Mapa de la ciudad

**Archivos:** Crear `src/engine/tablero/mapa.ts` + `src/engine/tablero/mapa.test.ts`.

**Interfaces:**
- Produce: `type TipoCasilla = "azul" | "roja" | "social" | "duelo" | "evento" | "tienda" | "desvio"`; `interface Casilla { id: number; tipo: TipoCasilla; siguiente: number[]; pos: [number, number] }` (`siguiente` tiene 2 salidas solo en desvíos; `pos` en metros del plano, la usa la escena 3D); `MAPA_CIUDAD: Casilla[]`; `CASILLA_SALIDA: number`; `casillasPosiblesCorona(mapa, ocupadas: number[]): number[]`; `paso(mapa, desde: number, eleccion?: 0 | 1): number | "elige"`.

- [ ] **Paso 1:** pruebas: el mapa es un circuito cerrado (desde la salida se vuelve a ella por cualquier rama); exactamente 2 desvíos con 2 salidas; entre 30 y 34 casillas; la rama corta tiene más rojas que la larga y la larga más tiendas; hay al menos 4 sociales, 2 duelos, 3 eventos, 3 tiendas; `paso` en un desvío sin elección → `"elige"`; `casillasPosiblesCorona` excluye ocupadas, desvíos y la salida.
- [ ] **Paso 2:** correr → falla. **Paso 3:** escribir el mapa y las funciones. **Paso 4:** correr → pasa. **Paso 5:** commit.

### Tarea 3: Estado del tablero, turno, movimiento y compras

**Archivos:** Crear `src/engine/tablero/tablero.ts` + `tablero.test.ts`; modificar `src/engine/types.ts` (`Motor` suma `"tablero"`; `Configuracion` suma `tablero?: OpcionesTablero`) y `src/engine/partida.ts` (campo `tablero?: EstadoTablero` en `EstadoPartida`).

**Interfaces:**
- Produce:
  - `interface OpcionesTablero { largo: "corta" | "normal" | "larga"; social: boolean; minijuegos: IdMini[] }`
  - `interface JugadorTablero { casilla: number; monedas: number; coronas: number; objetos: Objeto[]; sociales: number; ganadoMj: number; fuera?: boolean }`
  - `type Objeto = "dado-doble" | "intercambio" | "comodin"`; `PRECIOS: Record<Objeto, number>`; `PRECIO_CORONA = 20`.
  - `type EtapaTablero = { e: "tirar" } | { e: "moviendo"; quedan: number; pregunta?: "desvio" | "corona" | "tienda" } | { e: "casilla"; tipo: TipoCasilla; carta?: string; rival?: string; evento?: string; consentimiento?: "pendiente" | "si" | "no" } | { e: "minijuego"; mini: IdMini | "reloj" } | { e: "final" }`
  - `interface EstadoTablero { jugadores: Record<string, JugadorTablero>; orden: string[]; turno: number; etapa: EtapaTablero; corona: number; dado?: number[]; ronda: number; totalRondas: number; miniUsados: IdMini[]; desdeTurno: number }`
  - `type JugadaTablero = { que: "tirar"; objeto?: "dado-doble" | "intercambio"; a?: string } | { que: "desvio"; i: 0 | 1 } | { que: "corona"; si: boolean } | { que: "tienda"; objeto?: Objeto } | { que: "rival"; a: string } | { que: "comodin" } | { que: "consiente"; si: boolean } | { que: "reloj"; ms: number } | { que: "duelo"; ms: number }` (en el duelo cada uno manda cuánto tardó en tocar desde el ¡YA! que da el motor; gana el menor, empate reparte)
  - `rondasTablero(n: number, largo): number`; `crearTablero(ids: string[], op: OpcionesTablero, azar): EstadoTablero`; `validaJugada(t: EstadoTablero, jugador: string, v: unknown): v is JugadaTablero`; `aplicarJugada(t, jugador, v, azar, c?: Contenido): EstadoTablero`.
  - Azar: el motor tira con `azarDeRonda`-like semilla (`crearAzar` de `azar.ts`); el dado nunca viene del celular.
- [ ] **Paso 1:** pruebas: `rondasTablero` da 12/10/8 en Normal según jugadores y ×⅔/×1.33 redondeado; solo el jugador en turno puede `tirar`; el dado está entre 1 y 6 y con la misma semilla sale igual; azul +3, roja −3 sin bajar de 0; pasar por el puesto de corona con ≥20 pregunta y con <20 no; comprar corona resta 20, suma 1 y mueve el puesto a una casilla de `casillasPosiblesCorona`; tienda con la mano llena no deja comprar; desvío pregunta y sigue con los pasos que quedaban (caso de los Puntos de revisión 5: corona y luego desvío en la misma tirada); Dado doble tira 2 dados; Intercambio cambia de casilla con el elegido y se gasta; al acabar la casilla el turno pasa al siguiente que no esté `fuera`.
- [ ] **Pasos 2–5:** correr → falla; implementar; correr → pasa; commit.

### Tarea 4: Casilla social, duelo, eventos y tiempo de espera

**Archivos:** Modificar `src/engine/tablero/tablero.ts` + `tablero.test.ts`; crear `src/engine/tablero/eventos.ts` (+ prueba).

**Interfaces:**
- Consume: `filtros.ts` y el mazo de Verdad o reto y de castigos de `Contenido` (mismo filtrado que Desmadre con `cfg.ejes`/lugar/Drunk), `azar.ts`.
- Produce: `EVENTOS: { id: string; texto: string; peso: number; aplicar(t, quien, azar): EstadoTablero }[]` (8–10 propios del mundo ALV); acciones del anfitrión en el motor: `controlTablero(t, que: "cumplio" | "tirar-por" | "salio", datos, azar, c): EstadoTablero` (`salio` con `{ jugador }`).
- [ ] **Paso 1:** pruebas: con `social: true` la casilla social saca una carta que respeta lugar/Temperatura/Voltaje (reusar los casos de `ejes.test.ts` con lugar alberca) y no se repite en la partida; con `social: false` la social paga +3 como azul; «cumplio» del anfitrión da +5 y suma `sociales`; «comodin» del jugador con comodín en mano lo gasta y no paga; sin comodín no se puede pasar; carta de contacto deja `consentimiento: "pendiente"` y solo la persona que lo recibiría puede `consiente`; «no» cambia a una carta sin contacto; duelo: elegir rival, cada uno apuesta 5 (o lo que tenga), el ganador del toque se lleva el bote; cada evento cambia el estado como dice su texto y nunca deja monedas negativas; `tirar-por` solo vale si pasaron 60 s (`desdeTurno` con el reloj lógico) y resuelve la casilla con la opción por omisión (social sin monedas); `salio` marca `fuera`, salta sus turnos y no bloquea (Puntos de revisión 4); reconstruir desde las filas a mitad de turno da el mismo estado (Puntos de revisión 1, usar `reconstruir` de `nucleo.ts`).
- [ ] **Pasos 2–5:** correr → falla; implementar; correr → pasa; commit.

### Tarea 5: Cierre de ronda, minijuego, «Para el reloj» y final

**Archivos:** Modificar `src/engine/tablero/tablero.ts` + `tablero.test.ts`.

**Interfaces:**
- Produce: `elegirMinijuego(t, permitidos: IdMini[], azar): IdMini` (sin repetir hasta agotar); `controlTablero(..., "mj-podio", { ronda, podio: { jugador, lugar }[] })`, `"mj-saltar"`, `"mj-manual"` (mismos datos que podio); jugada `{ que: "reloj", ms }` para Local sin controles; `premiosFinales(t): { mas_mj: string[]; mas_sociales: string[] }` (con `social: false`, el segundo es «más monedas»); `ordenFinal(t): { jugador: string; lugar: number }[]` (coronas, luego monedas, empates comparten lugar).
- [ ] **Paso 1:** pruebas: cuando todos tiraron entra `{ e: "minijuego" }`; con controles el mini sale de los permitidos y no se repite hasta agotarlos; `mj-podio` paga 10/6/4/2 y suma `ganadoMj`; un podio de otra ronda o con ids ajenos se ignora y uno repetido no paga dos veces (Puntos de revisión 2); `mj-saltar` da +2 a todos; `mj-manual` paga como el podio; en modo `"reloj"` cada jugador manda `ms` y se ordena por cercanía a 5000 ms; tras la última ronda entra `final`, se dan los 2 premios (+1 corona, empates ambos) y `ordenFinal` desempata por monedas.
- [ ] **Pasos 2–5:** correr → falla; implementar; correr → pasa; commit.

### Tarea 6: Conectar al motor de ALV, vistas, falsos y catálogo

**Archivos:**
- Modificar: `src/engine/partida.ts` (`crearPartida` y `aplicar` con caso `motor === "tablero"`: `contestar` → `aplicarJugada`; nuevas acciones `{ tipo: "tablero"; que; datos }` → `controlTablero`), `src/engine/nucleo.ts` (`aAccion` traduce filas `control` con `que` empezando por `tablero-` solo si vienen de quien controla; `armarArranque` acepta `op.tablero` y calcula rondas con `rondasTablero`), `src/engine/vistas.ts` (`tablero?: VistaTablero` en la vista pública: todo es público salvo nada secreto; en la del jugador, sus objetos), `src/engine/bot.ts` (`respuestaBot` para tablero: tira, elige desvío 0, compra corona si puede, no compra objetos, rival al azar, `ms` 4000–6000), `src/content/catalogo.ts` (`{ id: "tablero", seccion: …, nombre: "ALV Tablero", motor: "tablero", minJugadores: 2, maxJugadores: 8, lugares: [], intensidadMin: 1, intensidadMax: 3 }`), `src/content/configurar.ts` (`MODALIDADES_JUEGO.tablero = ["individual"]`), `supabase/functions/partida-prueba/deno.json`.
- Test: `src/engine/tablero/integracion.test.ts`; agregar «tablero» a `src/engine/partidasCompletas.test.ts`.
- [ ] **Paso 1:** pruebas: una partida entera solo con falsos de 2, 5 y 8 jugadores llega a `final` en menos de 2000 pasos, con el podio del minijuego simulado por el anfitrión; la vista pública no trae nada del `privado`; una fila `control` `tablero-mj-podio` de alguien que no controla se ignora.
- [ ] **Pasos 2–5:** correr → falla; implementar; correr → pasa (más `npm run typecheck` y `deno check`); commit.

### Tarea 7: Escena 3D «ciudad»

**Archivos:** Modificar `tools/minifig/escena.js` (copiar a `public/minifig/escena.js`) y `src/app/figura3d.tsx` (`modo` suma `"ciudad"`; props `casillas?: { id, tipo, pos }[]`, `posiciones?: Record<string, number>`, `corona?: number`, `sigue?: string`).

**Interfaces:**
- Mensajes nuevos a la escena (con `origen: "alv"`): `{ tipo: "ciudad", casillas, corona }` (arma el plano una vez), `{ tipo: "mover", id, camino: number[] }` (la figura camina casilla por casilla), `{ tipo: "sigue", id | null }` (cámara cerca del jugador o vista completa).
- [ ] **Paso 1:** armar `modo=ciudad`: piso de calles, edificios simples de bloques (pocas mallas), casillas como discos del color de su tipo, puesto de corona, cámara de arriba con encuadre de todo el circuito; figuras de pie sobre su casilla (varias en la misma casilla se acomodan en círculo).
- [ ] **Paso 2:** copiar a `public/`; `npx vitest run src/app/animaciones.test.ts` → pasa.
- [ ] **Paso 3 (a la vista):** `alv-hub-demo` `/minifig/escena.html?modo=ciudad` con 8 figuras por `postMessage`: todo el circuito cabe a 1280×720; `mover` camina sin atravesar edificios; `sigue` acerca y regresa; medir cuadros por segundo con el panel visible (meta ≥ 30) y anotarlo.
- [ ] **Paso 4:** commit.

### Tarea 8: TV del tablero

**Archivos:** Crear `src/juegos/tablero/tv.tsx`, `tablero.css`, `logica.ts` (+ `logica.test.ts` para textos y orden del marcador); modificar `src/juegos/general/tv.tsx` (rama `motor === "tablero"`), `src/roles/pantalla/Pantalla.tsx` (sin barra de puntos ni mesa para el tablero).

- [ ] **Paso 1:** pruebas de `logica.ts`: orden del marcador (coronas, monedas), texto del turno, texto de cada etapa.
- [ ] **Paso 2:** correr → falla; implementar; correr → pasa.
- [ ] **Paso 3:** TV: escena `ciudad`, «Ronda N / M», marcador a la izquierda (compacto con 7–8), turno abajo a la derecha, carta social/evento/duelo en grande al centro, aviso «¡Minijuego!» y pantalla final con premios sorpresa y podio (reusar `Copas`/`PodioJuego`).
- [ ] **Paso 4 (a la vista):** sala Local con Ana + 7 falsos en `alv-hub-demo`, TV en `#/tv/<código>` a 1280×720: cabe sin desplazamiento en cada etapa; capturas.
- [ ] **Paso 5:** commit.

### Tarea 9: Celular y anfitrión

**Archivos:** Crear `src/juegos/tablero/celular.tsx`; modificar `src/juegos/general/celular.tsx` (rama tablero) y `src/pantallas/Sala.tsx` (controles del anfitrión: «Lo cumplió», «Tirar por él» a los 60 s, «Saltar minijuego», «Poner lugares», abrir el minijuego con `avisarParty` + `tablero=…`, y al montar leer `leerRegreso` y enviar `tablero-mj-podio` una sola vez con `enlace.enviar`).

- [ ] **Paso 1:** pantallas: mi turno (dado, objetos, «¡Tira el dado!»), elegir desvío, comprar corona/objeto, elegir rival, consentimiento, `Para el reloj` en Local sin controles (reusar el cronómetro de `para-el-reloj`); fuera de turno «Esperando a X» y cuánto falta para una corona.
- [ ] **Paso 2 (a la vista):** `alv-hub-demo` 375×812: partida Local de Ana + 3 falsos de principio a fin, incluido un minijuego que regresa (Tarea 1) y uno saltado; todo cabe sin bajar; botones de 44 px.
- [ ] **Paso 3:** commit.

### Tarea 10: Configurador, Modos, reglas y textos

**Archivos:** Modificar `src/pantallas/modos/ModosJuego.tsx` (modo nuevo `tablero` con arte provisional y destino al configurador con el juego elegido), `src/pantallas/ConfigurarPartida.tsx` (opciones: Largo con tiempo estimado, «Sin lo social», minijuegos permitidos; Temperatura/Voltaje/lugar solo con lo social), `src/content/reglas.ts`, `src/content/comoJugar.ts` (pantalla de carga propia), `src/juegos/general/Copas.tsx` (el tablero cuenta para las copas).

- [ ] **Paso 1:** pruebas en `src/content/` (`reglasJuegos.test.ts` y `comoJugar.test.ts` ya recorren el catálogo: deben pasar con el juego nuevo; agregar el tiempo estimado `minutosTablero(n, largo)` con su prueba: Normal entre 45 y 60 para 4, 6 y 8 jugadores).
- [ ] **Paso 2:** correr → falla; implementar; correr → pasa.
- [ ] **Paso 3 (a la vista):** Modos → ALV Tablero → configurador → «¡Todo listo!» en celular y computadora.
- [ ] **Paso 4:** commit.

### Tarea 11: Minijuegos a 8 (requisito antes de entregar)

**Archivos:** `tools/personajes/minijuegos/tv-comun.js` (`MAX_JUGADORES = 8`, colores P7–P8 con `colorJugador`), `src/content/party.ts` (`MAX_JUGADORES_PARTY = 8`), cada `tv-*.js` (encuadre y tope de `?bots=` a 7), `src/content/party.test.ts`.

- [ ] **Paso 1:** prueba en `party.test.ts`: `urlsParty` acepta `jugadores` hasta 8 y rechaza 9; `leerAvisoParty` igual.
- [ ] **Paso 2:** correr → falla; cambiar los topes; correr → pasa.
- [ ] **Paso 3 (a la vista, uno por uno):** cada minijuego con `?bots=7` a 1280×720: nadie tapado del todo, etiquetas legibles, letreros dentro de su franja (como se midió en noviembre); anotar la medida de cada uno. Uno que no quepa se ajusta en su `tv-*.js` antes de pasar al siguiente.
- [ ] **Paso 4:** typecheck, suite completa, commit.

### Tarea 12: XP en la nube (migración 071) — solo con el «sí» de Elías

**Archivos:** Crear `supabase/migrations/071_tablero_xp.sql` (rehace `terminar_partida_sala` desde su cuerpo vivo con reemplazo exacto y guarda md5, como la 070, agregando `'tablero'` y conservando todos los ids actuales y los topes de 16), `supabase/pendientes/071_tablero_xp_REVERTIR.sql`, `supabase/pruebas/071_local_pglite.mjs`.

- [ ] **Paso 1:** prueba PGlite: con `'tablero'` termina y da filas; ids viejos siguen; anon sin permiso.
- [ ] **Paso 2:** pedir el «sí» de Elías; luego prueba en producción en transacción deshecha, asesor antes y después, `apply_migration`.
- [ ] **Paso 3:** al terminar la partida, `rondas` = rondas jugadas y `retos` = `sociales` de cada quien; lugar = `ordenFinal`.
- [ ] **Paso 4:** commit.

### Tarea 13: Arte

- [ ] Portada `public/arte/juegos/tablero.webp` y tarjeta de Modos con Gemini (método de `CLAUDE.md`: modo «Crear imagen», referencia de la ciudad de la Azotea); iconos de casillas y objetos en hoja verde recortada con `arte-insignias/recortar.py`; anotar en `ARTE_JUEGOS`; ver en `alv-hub-demo`; commit.

### Tarea 14: Prueba completa y entrega

- [ ] Partida Normal de 8 (Ana + 7 falsos) de principio a fin en `alv-hub-demo` con TV y celular, cronometrada; ajustar números si se sale de 45–60 min (anotar).
- [ ] `npm run typecheck`, suite completa, `deno check`, `npm run build`.
- [ ] Estado de `CLAUDE.md` y pedir a Elías «Publica» (los minijuegos a 8 ya deben estar).
