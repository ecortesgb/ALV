# Círculos de los personajes, aros y nivel — diseño

**Fecha:** 22 dic 2026 · **Estado:** borrador para aprobación de Elías · **Sin código todavía**

## 1. Para qué

Elías: los círculos de hoy «se pierden en colores de fondo, no resaltan los rostros». Hay que rehacer el círculo del personaje (el medallón) para que:

- la cara sea lo primero que se vea, siempre del mismo tamaño y a la misma altura;
- el aro alrededor diga algo del jugador: su rango por nivel o una saga que compró;
- el nivel se vea como en un videojuego: una medalla redonda, chica y elegante, arriba al centro;
- llegar al nivel 100 valga la pena.

Lo que se decidió viendo bocetos en el navegador queda abajo como **DECISIÓN (Elías)**. Lo que propone Claude para que se pueda construir queda como **Llamada de Claude**.

## 2. Metas, no metas y lo que lo haría fracasar

**Metas**
- Un solo medallón nuevo. Hoy `MedallonJugador` lo usan la ficha del lobby (`Ficha.tsx`), `Sala.tsx`, el configurador, `PersonajeLocal.tsx` y los papeles de la nave y de Aldeanos. El HUB arma el suyo en `CabeceraJugador`. La mesa, Ranking, Perfil y `Vivo` usan `Retrato`/`FotoFigura` de `comun.tsx`, de 44 px o menos. Hasta dónde llega el medallón nuevo: ver §8.
- La foto, el fondo, el aro, la medalla de nivel y el nombre deben verse igual en grande (HUB, 180 px) y en chico (~58 px, la burbuja del configurador).
- Que funcione con las 8 personas de una sala.

**No metas**
- Las figuras viejas (v2, Blender o Minifig Studio) no se reencuadran: solo se usan los personajes nuevos v3. Una figura v2 sigue con su foto de hoy dentro del medallón nuevo.
- Por ahora no hay aros que se ganan por racha ni por logros (queda como idea en §9).
- No cambian la XP ni la fórmula de niveles.

**Fracasa si**
- El aro o la medalla tapan la cara.
- En la mesa, con 8 jugadores, no se distingue quién es quién.
- Alguien puede mostrar un aro de saga sin haberlo comprado.
- Las imágenes nuevas hacen notablemente más lenta la carga del celular.

## 3. Lo decidido

### 3.1 La foto — DECISIÓN (Elías: «Sí, ya cuadra»)
- **Personajes nuevos (v3) de frente y derechos**, en la pose de unión (`skeleton.pose()`), no en el reposo, que los ladea. La figura queda centrada a lo ancho.
- **Encuadre:**
  - `tronco` = altura de la cabeza (hueso `cabeza`) menos altura de la cadera (hueso `cadera`).
  - Alto del cuadro = `1.85 × tronco`.
  - Los ojos van en la línea del centro: `ojos = cabeza + 0.25 × tronco`.
  - Cámara de 24° de campo de visión.
- **Si el casco no cabe (Batman):** se aleja la cámara lo justo para que quepa. Fórmula: `alto = max(alto, (techo − ojos) / (0.46 + 0.06))`, y los ojos bajan `0.06 × alto`. `techo` es lo más alto de la figura.
- Como el encuadre cambia, se sube `FOTOS_CLAVE` en `src/app/figura3d.tsx` (de `alv-fotos-v6` a `-v7`) para que nadie vea fotos guardadas con el encuadre viejo.

### 3.2 Fondo y nombre — DECISIÓN (Elías)
- **Fondo amarillo o celeste, el que contraste con la figura.** Se mide el color dominante de la foto: tonos cálidos (rojo, naranja, café) van sobre celeste; tonos fríos van sobre amarillo. Lleva un degradado radial y una trama de puntitos suave.
  - Amarillo: `#fff7c2 → #f7dc55 → #f3a93d`.
  - Celeste: `#f2feff → #a8ecf7 → #52c9e6`.
- **Nombre en negro dentro del círculo**, siguiendo el borde del lado izquierdo a media altura.
  - Usa Nunito 900, en mayúsculas, con un contorno blanco fino.
  - Es el apodo del personaje o, si no tiene, el nombre del jugador.
  - En tamaño chico (menos de ~70 px) el nombre se oculta, porque ya sale debajo de la ficha.

### 3.3 Aros de rango — DECISIÓN (Elías: «sí me gustan así»)
- Son 12 aros **delgados**, hechos con Gemini, y cada uno lleva una **placa vacía arriba al centro**.
- Hay un rango cada 10 niveles:

| Niveles | Rango | Aro (archivo) |
|---|---|---|
| — | Base (blanco liso) | `aro-blanco` |
| 1–9 | Común | `aro-comun` |
| 10–19 | Rara | `aro-rara` |
| 20–29 | Épica | `aro-epica` |
| 30–39 | Legendaria | `aro-legendaria` |
| 40–49 | Maestro | `aro-maestro` |
| 50–59 | Gran maestro | `aro-gran-maestro` |
| 60–69 | Diamante | `aro-diamante` |
| 70–79 | Campeón | `aro-campeon` |
| 80–89 | Mítico | `aro-mitico` |
| 90–99 | Inmortal | `aro-inmortal` + `aro-inmortal-frente` |
| 100 | Leyenda ALV | `aro-leyenda` |

- **Inmortal es en 3D:** su órbita pasa por delante de la figura. Por eso son dos capas: el aro va detrás de la foto y la órbita va delante.
- Todos los aros miden igual: el hueco de cada uno ocupa el 64 % de su imagen de 400 px, centrado.

### 3.4 Medalla de nivel — DECISIÓN (Elías: «sí me gusta»)
- Es redonda y chica, y va **arriba al centro, encima de la placa del aro**.
  - Mide el 26 % del aro (30 % en el nivel 100).
  - Su centro queda al 13.5 % de la altura del aro.
- Hay una medalla por material, que cambia con el aro: `medalla-<rango>`. Son 12 de rango y 6 de saga.
- **El número se arma con dígitos dibujados por Gemini** (`digitos/0–9.webp`, en metal blanco a dorado con contorno oscuro), no con letra de computadora.
  - La altura de los dígitos es el 62 %, 56 % o 42 % de la cara de la medalla, según el número tenga 1, 2 o 3 cifras.
  - Los anchos están en `anchos.json`.
- La medalla de inmortal también es de dos capas: su órbita pasa por encima del número, y el número baja un 9 %.

### 3.5 Nivel 100 — DECISIÓN (Elías: «debe sentirse más especial»)
- Lleva el aro y la medalla de **Leyenda ALV**, con la medalla un poco más grande.
- Tiene estos efectos animados:
  - rayos de luz que giran detrás del aro;
  - un aura que late;
  - un destello que barre el aro;
  - chispas que titilan;
  - un número que brilla.
- Con «reducir movimiento» del sistema, todo queda quieto.

### 3.6 Nivel máximo 100 — DECISIÓN (Elías: «hasta nivel 100 que sería el máximo de momento»)
- Hoy `nivelPorXp` no tiene tope. Llegar al 100 cuesta 106 920 XP en total.
- Se agrega `NIVEL_MAX = 100`: la XP se sigue sumando, pero el nivel no pasa de 100.
- Este cambio pide una entrada en el Documento Maestro (§12.2 Nivel). Se escribe con el visto de Elías.

### 3.7 Aros de saga — DECISIÓN (Elías: «primero sagas», «Sí, escribe el diseño»)
- Son 6 aros y 6 medallas con el estilo de cada saga, **sin logos, letras ni marcas**.
- El repositorio es público, así que solo evocan la saga con materiales y adornos chicos:

| Id | Se ve como | Evoca |
|---|---|---|
| `saga-magia` | cuero viejo y latón, sombrero de mago y varita | Harry Potter |
| `saga-heroes` | armadura roja y dorada | Marvel |
| `saga-noche` | metal oscuro, alitas de murciélago | Batman / DC |
| `saga-galaxia` | metal blanco y negro de nave, dos espadas de luz | Star Wars |
| `saga-cuento` | azul real y dorado, torres de castillo | cuentos |
| `saga-caricatura` | rojo y naranja brillante, estrellas | caricatura |

- **Se compran en la tienda (Elías: «directa y en sobres»):** sueltos por 250 monedas, sin nivel mínimo (precio: Llamada de Claude, entre accesorio 90–180 y personaje 260–520), y también pueden salir en los sobres como carta (Llamada de Claude: rareza épica, en la ranura de accesorio y en «cualquiera»; si ya tienes todos, no sale). Lo decide el servidor, como los sobres de hoy. Cuando alguien usa un aro de saga, su medalla toma el estilo de esa saga, pero el número sigue siendo su nivel.
- Sus imágenes van en un lienzo de 480 px, para que el sombrero y las espadas no se corten. El hueco mide lo mismo que en los de rango, así que en pantalla el aro de saga se dibuja al 120 % del tamaño del aro de rango.

### 3.8 El color del jugador en partida — DECISIÓN (Elías: «se ilumina cuando sea necesario» y «Sí, halo del color»)
- Fuera de partida no se ve el color del jugador.
- En partida (lobby, mesa, TV), un halo fino del color del jugador rodea el aro por fuera. Así se distingue a las 8 personas aunque dos tengan el mismo aro.
- El halo late cuando es el turno de esa persona o cuando le pasa algo (le toca un reto, la votan, gana o pierde).
- **Se quita el número J1–J8 de los círculos** (Elías: «Se quita»): la medalla muestra el nivel; el halo de color y el nombre distinguen a cada quien. Donde hoy `estrella` recibe el número de jugador (`Ficha.tsx`, `Sala.tsx`, configurador, papeles de la nave y Aldeanos), pasa a recibir el nivel.

## 4. Caminos que se consideraron

| Camino | Ventaja | En contra | Elegido |
|---|---|---|---|
| **A. Capas en pantalla:** la foto sola desde la escena 3D, y encima el aro, la medalla y los dígitos como imágenes con CSS | La foto se guarda una sola vez por figura; cambiar de aro o subir de nivel no vuelve a tomar la foto; los efectos del 100 son CSS | Hay que cargar más imágenes (aros, medallas y dígitos, ~20–40 KB cada aro) | **Sí** (es lo que se probó y aprobó en los bocetos) |
| B. Hornear el aro y el nivel dentro de la foto en la escena 3D | Una sola imagen | Cada cambio de nivel o de aro rehace la foto; no se puede animar el 100; las capas de inmortal se complican | No |
| C. Aros dibujados en SVG o CSS | No hay que cargar imágenes | No se parece a lo que eligió Elías (metal hecho con Gemini) | No |

## 5. Piezas que hay que construir (lo decidido sobre el cómo)

1. **Foto (escena):** un encuadre nuevo en `tools/minifig/escena.js` con la pose de unión y la fórmula de §3.1. Se copia a `public/minifig/escena.js`.
   - Solo cambia el encuadre `busto` de las figuras v3; las v2 se quedan como están.
   - Se sube `FOTOS_CLAVE`.
2. **Arte:** se copian las imágenes ya hechas de `juegos-fiesta\arte-niveles\` a `public/arte/niveles/`:
   - `aros/`: los 12 de rango, el frente de inmortal y los 6 de saga;
   - `medallas/`: 12 + el frente de inmortal + 6;
   - `digitos/`: los 10 dígitos y `anchos.json`.
   - Antes de cualquier commit se **borra** la copia temporal `public/__niv/`.
3. **Reglas puras** en `src/app/medallon.ts`, con pruebas en `medallon.test.ts`:
   - `rangoDeNivel(n)`;
   - `aroDe(nivel, aroElegido)`;
   - `digitosDe(n)` (tamaños y anchos);
   - `fondoDeFoto(colores)` (amarillo o celeste).
4. **Componente:** `MedallonJugador` (en `src/pantallas/azotea/Cabecera.tsx`) se rehace con las capas en este orden: halo, aro de atrás, fondo, foto, nombre, órbita de adelante, medalla con dígitos y efectos del 100. Recibe `nivel`, `aro` y `color`/`resaltar`, y deja de recibir `estrella` como número de jugador.
5. **Tope de nivel:** `NIVEL_MAX = 100` en `src/engine/economia.ts`, con su prueba.
6. **Datos de los demás jugadores:** hoy el `Miembro` de la sala (`src/servicios/enlace.ts`) no trae nivel ni aro, así que hay que hacerlos llegar. Ver §7.
7. **Tienda y elegir aro:**
   - una sección «Aros» en la tienda;
   - en Perfil o en «Mi personaje», un lugar para elegir el aro: el de tu rango o uno de saga comprado.
   - La compra la valida el servidor (migración nueva, **solo con el permiso de Elías**).

## 6. Restricciones

- Repositorio público: nada extraído de juegos en `app\`. Los aros son originales hechos con Gemini, sin marcas.
- Las compras y la XP solo las escribe el servidor. Mostrar un aro de saga exige que el servidor sepa que lo compraste.
- Ningún SQL ni migración sin el permiso expreso de Elías. Antes de aplicar: prueba en una transacción deshecha y revisión del asesor de seguridad.
- La TV solo recibe la vista pública: nivel y aro son públicos, no hay problema.
- Sin scroll y con botones de al menos 44 px en lo que se toque (elegir aro).
- Rendimiento:
  - los aros en WebP de 400–480 px;
  - en tamaño chico se usa la misma imagen y la escala el navegador;
  - los dígitos se cargan una sola vez.

## 7. Lo que se deja al constructor (con la llamada de Claude)

- **Cómo viajan el nivel y el aro de cada jugador a la sala.** Llamada de Claude: se guardan del lado del servidor (perfil) y la sala los lee con el resto del miembro. No van dentro de la figura, porque ahí cualquiera podría poner un aro de saga que no compró. Si eso pide migración, se presenta antes a Elías.
- **Medición del fondo (amarillo o celeste):** se calcula una vez por foto, en el mismo momento en que se toma, y se guarda junto a ella.
- **Las figuras v2** siguen con su foto actual dentro del aro nuevo; su fondo se mide igual.
- **Jugadores de prueba y Local sin cuenta:** usan el aro base blanco y nivel 1.
- **Nivel de cada jugador en la sala:** `perfiles` no guarda XP. Hace falta una función del servidor que devuelva el nivel junto con el aro elegido; va en la misma migración que la compra de aros.
- **Arte aprobado:** el de `arte-niveles\delgados\` y `medallas\`. No el de `aros\`, que son los gruesos descartados.
- **`FOTOS_CLAVE`:** subirla solo afecta las fotos v2 guardadas; las v3 viven en memoria.
- **El tope de nivel 100 también va en el servidor** (Llamada de Claude): `nivel_por_xp` (001) y `reclamar_premios_nivel` (052) también se topan en 100, en la misma migración, para que el Ranking y los premios no pasen de 100.

## 8. Preguntas para Elías antes de construir

Respondidas el 22 dic 2026 tras la revisión del lector aparte:

1. **Hasta dónde llega el medallón nuevo** — Elías: «Grandes y medianos». Va en el HUB (`CabeceraJugador`), lobby (`Ficha.tsx`), `Sala.tsx`, configurador, `PersonajeLocal.tsx` y los papeles de la nave y Aldeanos. Las caritas de 44 px o menos (`Retrato`/`FotoFigura` en mesa, Ranking, Perfil, `Vivo`, TV, copas, tablero) se quedan como están.
2. **Venta de aros de saga** — Elías: «Directa y en sobres» (ver §3.7).
3. **Halo del color en partida** — Elías: «Sí, halo del color» (ver §3.8).
4. **Número J1–J8** — Elías: «Se quita» (ver §3.8).

## 9. Ideas para después (PROPUESTA, no se construyen ahora)

- Aros que se ganan por racha o por logros.
- Más sagas: Señor de los Anillos, futbolistas, piratas.
- Una tarjeta de «¡Subiste de rango!» cuando cambias de aro por nivel.
