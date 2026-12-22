# Círculos de los personajes — plan de trabajo

> **Para quien ejecuta:** usa superpowers:subagent-driven-development o superpowers:executing-plans, tarea por tarea. Los pasos llevan casillas (`- [ ]`).

**Goal:** Un medallón nuevo para los círculos medianos y grandes de los personajes: foto v3 de frente, fondo amarillo o celeste, nombre en arco, aro de rango o de saga, medalla redonda con el nivel dibujado y efectos en el nivel 100. Se suman los aros de saga en la tienda y el tope de nivel 100.

**Architecture:** La parte pura vive en `src/app/medallon.ts`: rango por nivel, qué aro se ve, tamaños de los dígitos y fondo según el color de la foto. El medallón nuevo (`src/pantallas/medallon/MedallonNivel.tsx`) monta capas de imágenes con CSS sobre una foto «retrato» que toma la escena 3D. El servidor guarda la compra y la elección de aros y da el nivel de cada jugador de la sala (migración 072, que se escribe pero solo se aplica con el permiso de Elías). El cliente funciona sin la 072: los demás salen sin medalla.

**Tech Stack:** React + TypeScript, Vite, vitest (solo corre `src/**/*.test.ts`), three.js r128 en un iframe (`tools/minifig/escena.js`), Supabase (SQL plpgsql; pruebas locales con PGlite).

**Spec:** `docs/superpowers/specs/2026-12-22-circulos-personajes-design.md`

## Global Constraints

- Solo personajes v3 se reencuadran. A una figura v2 se le pone su foto «busto» de hoy dentro del medallón nuevo.
- Encuadre del retrato: `tronco = y(cabeza) − y(cadera)`, `alto = 1.85·tronco`, `ojos = y(cabeza) + 0.25·tronco`, fov 24, pose de unión (`skeleton.pose()`), `rotation.y = 0`. Si `(techo − ojos)/(0.46 + 0.06) > alto`, entonces `alto` toma ese valor y `ojos += 0.06·alto`.
- Fondos: amarillo `#fff7c2 → #f7dc55 → #f3a93d`; celeste `#f2feff → #a8ecf7 → #52c9e6`. Las figuras de tono cálido van sobre celeste.
- Rangos: base `blanco` · 1–9 `comun` · 10 `rara` · 20 `epica` · 30 `legendaria` · 40 `maestro` · 50 `gran-maestro` · 60 `diamante` · 70 `campeon` · 80 `mitico` · 90 `inmortal` · 100 `leyenda`.
- Sagas: `saga-magia`, `saga-heroes`, `saga-noche`, `saga-galaxia`, `saga-cuento`, `saga-caricatura`. Precio 250 monedas, sin nivel mínimo. En los sobres salen como carta épica.
- Geometría:
  - Aro = `tamaño/0.64`. Los de saga, al 120 %.
  - Medalla: 26 % del aro (30 % en el 100), con su centro al 13.5 % de alto.
  - Cara de la medalla: 54 % de la medalla.
  - Dígitos: 62 %, 56 % o 42 % de la cara para 1, 2 o 3 cifras. Ancho = `anchos[d]/120·alto`, margen `−0.04·alto`.
  - En inmortal el número baja un 9 %.
- `NIVEL_MAX = 100`, también en el servidor (`nivel_por_xp`).
- El medallón nuevo va solo en: `CabeceraJugador` (HUB), `Sala.tsx` (ficha propia L427 y «Pásale el teléfono» L497), `ConfigurarPartida.tsx` L621, `papel.tsx` de Aldeanos, `papelNave.tsx` y `PersonajeLocal.tsx`. `FichaJugador` en mesa, copas, tablero, TV y ArmarEquipos se queda con el medallón viejo.
- En **ningún** círculo se vuelve a ver el número J1–J8.
- Halo del color del jugador: solo en partida (sala, configurador, papeles). Late con `resaltar`. Fuera de partida (HUB, `PersonajeLocal`) no hay halo.
- Con `prefers-reduced-motion: reduce`, todo queda quieto.
- Sin SQL aplicado sin el «aplícala» de Elías. Antes de aplicar: prueba en una transacción deshecha en producción y revisión del asesor.
- Repo público: el arte es el de Gemini (sin marcas). La copia temporal `public/__niv/` se **borra** antes del primer commit.
- Comandos:
  - `npm run typecheck` (nunca `npx tsc -b`);
  - `npx vitest run <archivo>`;
  - `npm run build`.
- Si se edita `tools/minifig/escena.js`, se copia igual a `public/minifig/escena.js` (lo revisa `src/app/animaciones.test.ts`).
- Lo que se vea en pantalla se comprueba en el panel (`alv-hub-demo`, 4183, que necesita `personajes-privados` en 4193) a 375×812 y a 1280×720. Botones de 44 px o más y sin scroll.

## Review Focus

1. **Sin la 072 aplicada.** La app publicada no puede romperse. `niveles_sala` y `estado_aros` fallan y el medallón queda sin medalla de los demás, con aro base. La propia medalla sale de `useRecursos`. Prueba: `aros.test.ts`, «sin servidor devuelve mapa vacío».
2. **Figura v2 o sin figura.** Se ve el retrato de respaldo, sin errores. Prueba: `medallon.test.ts`, `retratoDe` con v2 pide «busto».
3. **Nivel fuera de rango** (0, negativo, 150, NaN). Rango `comun`, 100 → `leyenda`, más de 100 → 100. Pruebas en `medallon.test.ts`.
4. **Aro de saga elegido pero ya no comprado** (respaldo o reversión). El servidor lo rechaza al elegirlo y `niveles_sala` devuelve el aro de rango. Prueba PGlite.
5. **Compra repetida o con precio viejo** (dos toques, red lenta). Con el mismo `p_pedido` no cobra dos veces, y si el precio difiere se rechaza. Prueba PGlite.

---

### Task 1: Reglas puras del medallón y tope de nivel

**Files:**
- Create: `src/app/medallon.ts`, `src/app/medallon.test.ts`
- Modify: `src/engine/economia.ts`, `src/engine/economia.test.ts` (si no existe, crearlo)

**Interfaces:**
- Produces:
  - `type Rango = "comun"|"rara"|"epica"|"legendaria"|"maestro"|"gran-maestro"|"diamante"|"campeon"|"mitico"|"inmortal"|"leyenda"`
  - `type Saga = "saga-magia"|"saga-heroes"|"saga-noche"|"saga-galaxia"|"saga-cuento"|"saga-caricatura"`
  - `type Aro = Rango | Saga | "blanco"`
  - `SAGAS: readonly Saga[]`, `PRECIO_ARO = 250`
  - `rangoDeNivel(n: number): Rango`
  - `aroVisible(nivel: number | null, elegido: Saga | null): Aro` (sin nivel → `"blanco"`)
  - `esSaga(a: string): a is Saga`
  - `ANCHOS_DIGITO: Record<string, number>` (los de `anchos.json`)
  - `digitosDe(n: number, cara: number): { d: string; alto: number; ancho: number; margen: number }[]`
  - `tonoDePixeles(rgba: Uint8ClampedArray): "amarillo"|"celeste"`
  - `FONDOS: Record<"amarillo"|"celeste", readonly [string, string, string]>`
  - En `economia.ts`: `NIVEL_MAX = 100`, y `nivelPorXp` topa en 100.

- [ ] **Paso 1: Escribir las pruebas que fallan** en `medallon.test.ts`:
  - `rangoDeNivel`: 1→comun, 9→comun, 10→rara, 29→epica, 30→legendaria, 99→inmortal, 100→leyenda, 150→leyenda, 0→comun, −3→comun, NaN→comun.
  - `aroVisible`: (35, null)→legendaria, (35, "saga-noche")→saga-noche, (null, null)→blanco.
  - `digitosDe(7, 100)`: un dígito de alto 62. `digitosDe(42, 100)`: dos, de alto 56, y el ancho de «4» = 87/120·56. `digitosDe(100, 100)`: tres, de alto 42. Margen = 0.04·alto. Más de 100 se dibuja como 100.
  - `tonoDePixeles`: pixeles rojos opacos → celeste; azules → amarillo; todos transparentes → amarillo.
  - En `economia.test.ts`: `nivelPorXp(10_000_000) === 100`, `nivelPorXp(106_920) === 100`, `nivelPorXp(106_919) === 99`.
- [ ] **Paso 2:** `npx vitest run src/app/medallon.test.ts src/engine/economia.test.ts` → FALLA (no existe el módulo, y el tope da más de 100).
- [ ] **Paso 3:** Implementar. `tonoDePixeles` usa el mismo cálculo que el boceto:
  - solo cuenta pixeles opacos (alfa ≥ 200) y saturados (max − min ≥ 40);
  - un matiz < 75° o > 330° suma su saturación a «cálido»;
  - un matiz entre 150° y 300° suma a «frío»; el resto suma 0.4 a «frío»;
  - si gana «cálido» → celeste; si no → amarillo.
- [ ] **Paso 4:** El mismo comando → PASA. `npm run typecheck` → sin errores.
- [ ] **Paso 5:** Commit `Medallón: reglas puras (rango, aro, dígitos, fondo) y nivel máximo 100`.

### Task 2: Arte en `public/arte/niveles/`

**Files:**
- Create: `public/arte/niveles/aros/aro-<aro>.webp` (12 de rango + `aro-inmortal-frente.webp` + 6 de saga), `public/arte/niveles/medallas/medalla-<aro>.webp` (12 + `medalla-inmortal-frente.webp` + 6), `public/arte/niveles/digitos/0.webp…9.webp`
- Modify: `src/app/medallon.ts` (agregar `urlAro(a: Aro, frente?: boolean)`, `urlMedalla(a: Aro, frente?: boolean)` y `urlDigito(d: string)` con `urlArte()`), `src/app/medallon.test.ts`

**Interfaces:**
- Consumes: `Aro` (Task 1).
- Produces: `urlAro`, `urlMedalla` y `urlDigito`.

- [ ] **Paso 1:** Prueba que falla: para todo `Aro`, el archivo de `urlAro(a)` y el de `urlMedalla(a)` existen en `public/` (con `fs.existsSync`, como `ICONOS_TABLERO` en `src/juegos/tablero/logica.test.ts`). También `aro-inmortal-frente` y `medalla-inmortal-frente`, y los 10 dígitos.
- [ ] **Paso 2:** Correrla → FALLA (no hay archivos).
- [ ] **Paso 3:** Copiar desde `..\arte-niveles\`:
  - `delgados\aro-*.webp` → `aros\`. Los de saga salen de `delgados\aro-saga-*.webp`, en el lienzo de 480.
  - `medallas\medalla-*.webp` → `medallas\`.
  - `digitos\*.webp` → `digitos\`.
  - NO copiar `aros\` (los gruesos), `igualadas\` ni `placas\`.
- [ ] **Paso 4:** Correrla → PASA. Revisar el peso total con `du -sh public/arte/niveles` (esperado: < 1.5 MB).
- [ ] **Paso 5:** **Borrar `public/__niv/`** (la copia temporal del boceto) y comprobar que `git status` no la muestra. Commit `Arte de aros, medallas y dígitos de nivel`.

### Task 3: Foto «retrato» para personajes v3

**Files:**
- Modify: `tools/minifig/escena.js` (y copia idéntica en `public/minifig/escena.js`), `src/app/figura3d.tsx`, `src/app/figura3d.test.ts`

**Interfaces:**
- Produces:
  - `Encuadre = "cuerpo" | "busto" | "retrato"`.
  - `useFoto(figura, semilla, "retrato")` devuelve la foto retrato de una v3. Para una v2, o si la v3 falla, devuelve la «busto» de siempre.
  - Pid de la foto retrato: prefijo `V3R:`. El mensaje a la escena lleva `zona: "retrato"`, a 320×320.

- [ ] **Paso 1:** Prueba que falla en `figura3d.test.ts`, con la función pura que arma el pedido (extraerla si hace falta, p. ej. `pedidoFoto(figura, encuadre, plano3?)`):
  - con `"retrato"` y `plano3`, devuelve `zona: "retrato"`, 320×320 y pid con prefijo `V3R:`;
  - con `"retrato"` y sin `plano3` (v2), devuelve el pedido «busto» de hoy.
- [ ] **Paso 2:** `npx vitest run src/app/figura3d.test.ts` → FALLA.
- [ ] **Paso 3:** En `escena.js`:
  - `atender` acepta `zona === "retrato"` solo con `plano3`;
  - en `fotoV3`, para «retrato»: en lugar de `tocar("reposo")` usa `o.traverse(m => m.isSkinnedMesh && m.skeleton.pose())`, `rotation.y = 0`, y aplica la fórmula de Global Constraints con `inst.hueso("cabeza")`, `inst.hueso("cadera")` (con el mismo respaldo de hips/pelvis que `encuadreBusto`) y `techo = Box3(o).max.y`;
  - la cámara va en `(x_cabeza, ojos, z_cabeza + dist)`, con `dist = (alto/2)/tan(fov/2)`, y mira a `(x_cabeza, ojos, z_cabeza)`;
  - «busto» y «cuerpo» quedan iguales.

  En `figura3d.tsx`:
  - `esV3` reconoce también `V3R:`;
  - la caché en memoria es igual a la de `V3B:`;
  - `FOTOS_CLAVE` no cambia (las v2 no cambian).

  Copiar `escena.js` a `public/minifig/`.
- [ ] **Paso 4:** `npx vitest run src/app/figura3d.test.ts src/app/animaciones.test.ts` → PASA. `npm run typecheck` → sin errores.
- [ ] **Paso 5: Verificación a la vista:** en `alv-hub-demo`, pedir retratos por `postMessage` de `harry-potter`, `batman`, `superman`, `darth-vader` y `hermione-granger`. Comprobar:
  - ojos en la línea del centro;
  - figura centrada;
  - Batman con el casco completo;
  - igual a las fotos del boceto que Elías aprobó.
- [ ] **Paso 6:** Commit `Escena: foto retrato de frente para el medallón (personajes v3)`.

### Task 4: Componente `MedallonNivel`

**Files:**
- Create: `src/pantallas/medallon/MedallonNivel.tsx`, `src/pantallas/medallon/medallon.css`, `src/app/tonoFoto.ts` (lee la foto en un canvas y llama a `tonoDePixeles`; memoria por url)

**Interfaces:**
- Consumes:
  - `useFoto(…, "retrato")` (Task 3);
  - `aroVisible`, `digitosDe`, `FONDOS`, `urlAro`, `urlMedalla` y `urlDigito` (Tasks 1–2);
  - `varsColor` y `ColorJugador` de `src/app/colorJugador`.
- Produces:
  - `MedallonNivel(props: { id: string; figura: FiguraV2 | null | undefined; nombre?: string; nivel?: number | null; aro?: Saga | null; color?: ColorJugador | null; resaltar?: boolean; tamano?: number | string; className?: string })`.
    - Sin `nivel`, no hay medalla.
    - Sin `color`, no hay halo.
    - `nombre` se dibuja en arco solo si el tamaño calculado es ≥ 70 px.
  - `usarTonoFoto(url: string | null): "amarillo" | "celeste"` (amarillo mientras mide).

- [ ] **Paso 1:** Capas, de atrás hacia adelante:
  1. halo (`box-shadow` o anillo del color `--pj`, solo con `color`; con `resaltar`, anima `late` 1.4 s);
  2. rayos y aura (solo en el nivel 100);
  3. círculo de fondo con degradado + trama;
  4. foto;
  5. nombre en SVG `textPath` (arco `M 21 79 A 41 41 0 0 1 21 21`, Nunito 900, mayúsculas, contorno blanco);
  6. aro (`inset` 0; los de saga a `inset:-10%`);
  7. frente de inmortal;
  8. destello del 100 (mascarado con el aro);
  9. medalla con dígitos (en inmortal, más su frente sobre los dígitos);
  10. chispas del 100.

  El CSS sale del boceto (clases `nv`, `rayos`, `aura`, `brillo`, `chispa`, `med`, `digs`, keyframes `gira`, `late`, `barre`, `titila`, `resplandor`), con prefijo `mdn-`, y cierra con `@media (prefers-reduced-motion: reduce) { .mdn * { animation: none !important } }`. Todo se mide en unidades del tamaño (`--t`), para que escale de 58 a 180 px.
- [ ] **Paso 2:** `npm run typecheck` → sin errores.
- [ ] **Paso 3: Verificación a la vista:** una página de prueba solo de desarrollo, `tools/medallon.html`, que monte `MedallonNivel` con niveles 5, 12, 25, 33, 41, 56, 64, 77, 85, 93 y 100 y con las 6 sagas, a 58, 110 y 150 px, sobre fondo oscuro y claro. Comprobar en el panel:
  - se ve igual que el boceto aprobado;
  - el número de inmortal queda bajo su órbita;
  - el 100 tiene sus efectos y se queda quieto con reducir movimiento (emularlo con `matchMedia` en DevTools o en el CSS de prueba).
- [ ] **Paso 4:** Commit `Medallón nuevo con aro, medalla de nivel y efectos del 100`.

### Task 5: Migración 072 (escrita y probada en local, SIN aplicar)

**Files:**
- Create: `supabase/migrations/072_aros_nivel.sql`, `supabase/pendientes/072_aros_nivel_REVERTIR.sql`, `supabase/pruebas/072_local_pglite.mjs`, `supabase/pruebas/072_remota_prueba.sql`

**Interfaces:**
- Produces (RPC para `authenticated`, todas `security definer`, `search_path` fijo, anon sin acceso):
  - `estado_aros() returns jsonb`: `{ precio: 250, sagas: text[], mios: text[], elegido: text|null }`.
  - `comprar_aro(p_aro text, p_precio int, p_pedido uuid) returns jsonb`: mismo patrón que `comprar_accesorio` de la 058 (candado `hashtext('monedas:'||uid)`, pedido idempotente, precio igual al vigente o rechazo «precio», saldo o rechazo «saldo», ya lo tienes → `{ok:true, ya:true}` sin cobrar).
  - `elegir_aro(p_aro text) returns void`: `null` = el de rango; una saga solo si es tuya (si no, excepción «no es tuyo»).
  - `niveles_sala(p_evento uuid) returns table(jugador uuid, nivel int, aro text)`: solo si quien llama es miembro del evento (si no, 0 filas). `aro` es la saga elegida si todavía es suya; si no, `null`.
  - `nivel_por_xp(p_xp int)` redefinida con tope `least(100, …)`, con la misma firma y los mismos permisos. Con eso `mis_saldos`, `ranking_conocidos` y `reclamar_premios_nivel` (que llegan hasta `v_nivel`) se topan solos.
  - Tablas privadas, con RLS y sin políticas: `privado.aros_jugador(jugador, aro, origen in ('compra','sobre','regalo'), pk(jugador, aro))`, `privado.aro_elegido(jugador pk, aro)` y `privado.pedidos_aros`.
  - Sobres: `abrir_sobre_alv` también puede dar un aro. Se rehace desde su cuerpo vivo con reemplazo exacto y guarda de md5 (patrón de la 070). En ranuras «accesorio» y «cualquiera», un aro de saga que no tengas entra al sorteo con peso de carta épica; si ya los tienes todos, no sale. El resultado lo marca como `{tipo:"aro", id}`.

- [ ] **Paso 1:** Escribir `072_local_pglite.mjs` (patrón de `071_local_pglite.mjs`, con `--sin-072`). Casos:
  - comprar con saldo descuenta 250 y queda en `mios`;
  - repetir el mismo pedido no cobra otra vez;
  - un precio distinto se rechaza;
  - sin saldo se rechaza;
  - elegir una saga ajena falla;
  - elegir `null` vuelve al rango;
  - `niveles_sala` devuelve el nivel de cada miembro y 0 filas a quien no es miembro;
  - quitar la compra hace que `niveles_sala` dé `aro null`;
  - `nivel_por_xp(10000000) = 100` y `nivel_por_xp(106919) = 99`;
  - el premio por nivel no pasa del 100;
  - anon no ejecuta ninguna función nueva;
  - abrir sobres hasta tener las 6 sagas nunca repite una saga.
- [ ] **Paso 2:** Correrla con `--sin-072` → FALLAN los casos nuevos.
- [ ] **Paso 3:** Escribir la 072 y su reversión. La reversión vuelve `nivel_por_xp` al cuerpo de la 001, `abrir_sobre_alv` al cuerpo vivo previo y borra lo nuevo.
- [ ] **Paso 4:** Correrla con la 072 → todos PASAN.
- [ ] **Paso 5:** Leer en producción, **sin escribir**, el md5 del cuerpo vivo de `abrir_sobre_alv` y `nivel_por_xp`, y comprobar que cada texto a reemplazar aparece una vez. Escribir `072_remota_prueba.sql` (`begin … rollback`).
- [ ] **Paso 6:** Commit `Migración 072: aros de saga, nivel en la sala y tope 100 (sin aplicar)`. **Parar aquí con la 072:** pedirle a Elías el «aplícala». Las tareas 6–7 siguen y funcionan sin ella.

### Task 6: Servicio de aros y niveles en la sala

**Files:**
- Create: `src/servicios/aros.ts`, `src/servicios/aros.test.ts`

**Interfaces:**
- Consumes: las RPC de la Task 5 y `Saga`/`esSaga` (Task 1).
- Produces:
  - `estadoAros(): Promise<{ precio: number; sagas: Saga[]; mios: Saga[]; elegido: Saga | null } | null>` (`null` si no hay nube o falla).
  - `comprarAro(a: Saga): Promise<{ ok: true } | { ok: false; motivo: "saldo" | "precio" | "red" }>`.
  - `elegirAro(a: Saga | null): Promise<boolean>`.
  - `nivelesSala(evento: string): Promise<Map<string, { nivel: number; aro: Saga | null }>>` (vacío si falla).
  - `useNivelesSala(evento: string | null, ids: string[]): Map<…>` (recarga cuando cambian los ids).
  - En modo demo o Local sin nube: `estadoAros` y `comprarAro` usan localStorage, como `comprarAccesorio` en demo, y `nivelesSala` devuelve vacío.

- [ ] **Paso 1:** Pruebas que fallan en `aros.test.ts`, con un cliente falso:
  - `nivelesSala` arma el mapa y descarta los aros que no son saga;
  - con un error de RPC devuelve un mapa vacío («sin servidor devuelve mapa vacío»);
  - `comprarAro` traduce los rechazos «saldo» y «precio».
- [ ] **Paso 2:** `npx vitest run src/servicios/aros.test.ts` → FALLA.
- [ ] **Paso 3:** Implementar (pedido con `crypto.randomUUID()` y un reintento por red, como `comprarAccesorio` en `tienda.ts` L342).
- [ ] **Paso 4:** El mismo comando → PASA. `npm run typecheck` → sin errores.
- [ ] **Paso 5:** Commit `Servicio de aros y niveles de la sala`.

### Task 7: Conectar el medallón y quitar J1–J8

**Files:**
- Modify: `src/pantallas/azotea/Cabecera.tsx` (`CabeceraJugador`, y `MedallonJugador` sin `estrella`), `src/pantallas/lobby/Ficha.tsx`, `src/pantallas/Sala.tsx`, `src/pantallas/ConfigurarPartida.tsx`, `src/juegos/aldeanos/papel.tsx`, `src/juegos/impostor/papelNave.tsx`, `src/pantallas/lobby/PersonajeLocal.tsx` y sus CSS

**Interfaces:**
- Consumes: `MedallonNivel` (Task 4), `useNivelesSala` y `estadoAros` (Task 6), `useRecursos().nivel`.
- Produces:
  - `MedallonJugador` pierde la prop `estrella` y el `.azc-nivel` (en el viejo ya no sale ningún número).
  - `FichaJugador` deja de pasar `estrella`.

- [ ] **Paso 1:** Sustituir y quitar:
  - **HUB:** en `CabeceraJugador`, el bloque `.azc-medallon` se cambia por `<MedallonNivel id nombre={apodo} figura nivel={nivel} aro={elegido} tamano=…/>`, sin color. `elegido` sale de `estadoAros()`, guardado una vez en `HubAzotea`.
  - **Sala:** la ficha propia (L427) y «Pásale el teléfono» (L497) usan `MedallonNivel` con `color` y `resaltar` (siempre en «Pásale el teléfono»), y con nivel y aro de `useNivelesSala`. Si no está ahí y soy yo, el nivel sale de `useRecursos`.
  - **Configurador (L621) y papeles** de la nave y de Aldeanos: `MedallonNivel` con `color`. En los papeles, `resaltar` va en el medallón de «yo».
  - **`PersonajeLocal`:** `MedallonNivel` sin nivel ni color.
  - Quitar `estrella` en todos lados.
- [ ] **Paso 2:** `npm run typecheck` y `npx vitest run` → sin errores y todas las pruebas pasan.
- [ ] **Paso 3: Verificación a la vista** en `alv-hub-demo`, a 375×812 y 1280×720:
  - HUB con el medallón nuevo y su nivel;
  - Local con Ana + 4 falsos en El impostor (papeles: halo del color, el de Ana late, falsos sin medalla), «Pásale el teléfono» y el configurador «¡Todo listo!»;
  - mesa y copas con el medallón viejo sin J1–J8;
  - nada se encima, sin scroll y 0 avisos en la consola.
- [ ] **Paso 4:** Commit `Medallón nuevo en HUB, sala, configurador y papeles; sin J1–J8`.

### Task 8: Tienda «Aros» y elegir aro en el Perfil

**Files:**
- Modify: `src/pantallas/Tienda.tsx`, `src/pantallas/tienda.css`, `src/pantallas/perfil/Perfil.tsx`, `src/pantallas/perfil/perfil.css`; también donde se muestra lo que sale de un sobre (`abrirAlv` en `src/servicios/tienda.ts` y su pantalla de apertura), para la carta `{tipo:"aro"}`.

**Interfaces:**
- Consumes: `estadoAros`, `comprarAro`, `elegirAro` (Task 6); `MedallonNivel` (Task 4).

- [ ] **Paso 1:** En la Tienda, una sección «Aros»:
  - las 6 sagas, cada una dentro de un `MedallonNivel` de muestra con tu figura y tu nivel;
  - debajo, el precio y «Comprar» (o «Tuyo»);
  - mismo estilo que las tarjetas de la tienda y botones de 44 px o más.

  En el Perfil, «Tu aro»: el de rango («Según tu nivel») más las sagas tuyas. Tocar uno llama a `elegirAro`. Una carta de aro salida de un sobre se muestra con su medallón.
- [ ] **Paso 2:** `npm run typecheck` y `npx vitest run` → sin errores y todas las pruebas pasan.
- [ ] **Paso 3: Verificación a la vista** en `alv-hub-demo` (modo demo con monedas de demostración), a 375×812 y 1280×720:
  - comprar «Galaxia» descuenta 250;
  - elegirlo en el Perfil cambia el medallón del HUB;
  - volver a «Según tu nivel» lo regresa;
  - sin scroll.
- [ ] **Paso 4:** Commit `Tienda de aros de saga y elegir aro en el Perfil`.

### Cierre

- [ ] Documento Maestro:
  - nueva entrada en §12.2 Nivel: nivel máximo 100 y rangos cada 10 niveles con sus aros;
  - en §13.1 Tienda: aros de saga a 250 y en sobres;
  - nueva versión en su historial.

  Commit `Maestro: nivel máximo 100, rangos y aros de saga`.
- [ ] Antes de cerrar, correr: `npm run typecheck`, `npx vitest run`, `npm run build` (el candado revisa la configuración) y `git status` (sin `public/__niv/` ni archivos sueltos).
- [ ] Revisión final de todo el trabajo con un revisor aparte.
- [ ] Anotar en el CLAUDE.md del proyecto. Nada de push sin el «Publica» de Elías. La 072 solo con su «aplícala»: antes, la prueba remota en una transacción deshecha y el asesor de seguridad.
