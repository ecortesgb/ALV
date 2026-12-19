# ALV Tablero — documento de diseño

Fecha: 2026-12-18 · Estado: PROPUESTA completa, espera aprobación de Elías · Autor: Claude (con las decisiones de Elías en la conversación del 18 dic)

## 1. Para qué

Elías pidió una auditoría de jugabilidad y «más juegos estilo fiesta de tablero». Lo que encontró la auditoría: la noche de ALV es una lista de juegos sueltos; lo único que la une son las copas del final. Lo que hace adictivos a los juegos de tablero de fiesta es la estructura que corre por debajo: monedas que se juntan, eventos de suerte, alguien que va arriba y puede perder el lugar al final.

**ALV Tablero** da esa estructura: una partida larga sobre un mapa de la ciudad de ALV, en la que se tira el dado, se cae en casillas, salen retos y verdades de Desmadre y cada ronda cierra con un minijuego de ALV Party. Gana quien junte más coronas.

Debe ser **original**: nombre, mapa, casillas, objetos y reglas propios del mundo de ALV. No se copia ningún juego comercial (ni nombres, personajes, tableros, objetos ni su aspecto).

## 2. Decidido por Elías (18 dic 2026)

| Tema | Decisión |
|---|---|
| Lugar en la noche | **Plato fuerte**: una partida de 45–60 min que reemplaza ir eligiendo juego por juego. Se entra desde Modos, junto a Desmadre, Físico y Party |
| Contenido | **Mezclado**: algunas casillas sacan verdad, reto o castigo de Desmadre con la Temperatura y el Voltaje que elija el anfitrión; interruptor «Sin lo social» que las vuelve casillas de monedas. Mismas reglas de seguridad |
| Jugadores | **De 2 a 8** (los minijuegos hoy llegan a 6: hay que adaptarlos a 8) |
| Mapa en la TV | **A, la ciudad desde arriba**: circuito por calles y azoteas, todo el mapa a la vista, personajes 3D caminando, la cámara se acerca a quien tira (boceto en `juegos-fiesta/.superpowers/brainstorm/180388-1797645900/content/tablero-tv.html`) |
| Cómo se construye | **Camino 1**: juego nuevo dentro del motor de ALV (estado en la sala, relevo del anfitrión, cartas y filtros de Desmadre); los minijuegos de Party se usan como están y su resultado regresa al tablero |

## 3. Metas, no-metas y anti-metas

**Metas**
- Una partida que se sienta como videojuego de fiesta: mapa 3D, personajes propios, remontadas.
- Que una noche de 6–8 amigos pueda girar entera alrededor del tablero.
- Que nada se pierda si se cae un aparato (la partida vive en la sala, como las demás).
- Reusar lo que ya existe: minijuegos, cartas, filtros, comodines, copas, jugadores de prueba.

**No-metas (por ahora)**
- Minijuegos nuevos de equipos o de 1 contra 3 (fase posterior; ver §10).
- Más de un mapa.
- Jugar en línea a distancia sin TV compartida (el tablero se piensa para la misma sala con una TV).

**Anti-metas (sería un fracaso aunque funcione)**
- Que se parezca a un juego comercial concreto.
- Que una partida se trabe o se pierda a media hora por un minijuego que no regresó.
- Que lo social se salte las reglas de seguridad (lugar, contacto, tragos).
- Que con 8 jugadores la espera entre turnos aburra (meta: nadie espera más de ~3 min sin hacer algo).

## 4. Restricciones (no negociables)

- Repo público: ninguna llave, contraseña ni dato personal en el código.
- XP, monedas de la cuenta y resultados solo los escribe el servidor. **El tablero necesita agregar `'tablero'` a `terminar_partida_sala`** (migración 071): se escribe, se prueba en transacción deshecha y se aplica **solo con el «sí» de Elías**. Sin la 071, el tablero se juega pero no da XP (igual que pasó con Trivia antes de la 064).
- Las monedas y coronas del tablero son **de la partida**, no las monedas de la cuenta (no tocan la economía de la tienda).
- Casillas sociales: los filtros de lugar no se saltan; pasar solo con comodín; sin comodín se cumple o se responde; las cartas de trago nunca exigen alcohol y tomar no da nada; ningún reto de contacto sin el «sí» de quien lo recibe (mismo flujo que el castigo de contacto de Físico).
- Motor puro en `src/engine` (sin pantallas); la TV solo recibe la vista pública.
- `tools/minifig/escena.js` se edita y se copia a `public/minifig/escena.js` (una prueba exige que sean iguales).
- Nada se publica sin el «Publica» de Elías.

## 5. Cómo se juega (propuesta de reglas; los números son de Claude y se ajustan probando)

### 5.1 Antes de empezar (configurador)
- Jugadores de 2 a 8 (con jugadores de prueba para completar).
- **Largo**: Corta / Normal / Larga. El configurador muestra el tiempo estimado según cuántos juegan (meta 45–60 min en Normal). Propuesta: rondas = 12 con 2–4 jugadores, 10 con 5–6, 8 con 7–8 en Normal; Corta = ×⅔, Larga = ×1.33.
- Temperatura, Voltaje y lugar (como Desmadre) o el interruptor **«Sin lo social»**.
- Qué minijuegos entran (todos los adaptados al número de jugadores, por omisión).

### 5.2 El mapa
- Un circuito cerrado de ~32 casillas por la ciudad de la Azotea, con **2 desvíos**: en esa casilla el jugador elige por dónde seguir desde su celular (un camino corto con más casillas rojas, uno largo con más tiendas).
- Un **puesto de corona** está en una casilla; cuando alguien compra la corona, el puesto se mueve a otra casilla al azar (lejos de todos).

### 5.3 Un turno
1. Le toca al jugador; su celular muestra «¡Tira el dado!» y sus objetos; los demás ven «Esperando a X».
2. Antes de tirar puede usar **un** objeto.
3. Tira (dado de 1 a 6). Su personaje camina en la TV.
4. Si pasa por el puesto de corona y tiene **20 monedas**, el celular le pregunta si la compra (no tiene que detenerse).
5. Si pasa por una tienda, puede comprar un objeto.
6. Al llegar, se resuelve la casilla (§5.4).

### 5.4 Casillas
| Casilla | Qué hace |
|---|---|
| Azul | +3 monedas |
| Roja | −3 monedas (nunca baja de 0) |
| Social | Sale una verdad, un reto o un castigo según Temperatura/Voltaje/lugar; si lo cumple (el anfitrión confirma), +5 monedas; puede pasar con comodín (sin monedas). Con «Sin lo social», es azul |
| Duelo | Elige a un rival; ambos apuestan 5 monedas en un duelo rápido de celular (el más rápido en tocar cuando la TV dice ¡YA!, reusa la lógica de ¡Desenfunda!) |
| Evento | Ruleta de suerte en la TV: lluvia de monedas para todos, todos ceden 2 al último lugar, cambio de lugar con alguien al azar, el puesto de corona se mueve, etc. (8–10 eventos propios) |
| Tienda | Comprar un objeto (máximo 3 objetos en la mano) |

### 5.5 Objetos (nombres propios, por definir con arte)
- **Dado doble** (8 monedas): tira dos dados.
- **Intercambio** (12): cambia de casilla con un jugador que elijas.
- **Comodín ALV** (5): pasa una casilla social sin cumplirla (es el comodín de siempre, comprado con monedas de la partida).
- (Lista corta a propósito; se agregan con las pruebas.)

### 5.6 Cierre de la ronda: minijuego
- Cuando todos tiraron, se juega un minijuego de Party (al azar entre los permitidos, sin repetir hasta agotar).
- Todos contra todos. Monedas por lugar: 1.º +10, 2.º +6, 3.º +4, los demás +2.
- Si el minijuego no regresa (se cayó la TV, alguien cerró), el anfitrión puede **poner los lugares a mano** o **«Saltar minijuego»** (todos +2). La partida nunca se traba esperando un minijuego.

### 5.7 Final
- Tras la última ronda, la TV entrega **2 premios sorpresa** (+1 corona cada uno): «el que más ganó en minijuegos» y «el que más casillas sociales cumplió» (con «Sin lo social»: «el que más monedas juntó en total»). Empates: ambos la reciben.
- Gana quien tenga más coronas; desempata quien tenga más monedas; si siguen iguales, comparten lugar.
- Pantalla final y podio como el de los demás juegos; alimenta las copas de la noche y, con la 071, da XP.

## 6. Pantallas

**TV (vista pública)**
- La ciudad 3D desde arriba (modo nuevo de la escena 3D), los personajes de cada jugador sobre su casilla, la cámara sigue a quien camina.
- Arriba: «Ronda N / M». Izquierda: lugar, coronas y monedas de cada jugador (compacto con 7–8). Abajo derecha: de quién es el turno.
- La carta social, el evento o el duelo se muestran en grande al centro.

**Celular**
- Mi turno: dado, objetos, «¡Tira el dado!»; elegir desvío; comprar corona u objeto; elegir rival.
- Fuera de turno: «Esperando a X», mis monedas y coronas, cuánto me falta para una corona.
- Anfitrión: además, confirmar «lo cumplió», poner lugares a mano o saltar minijuego.
- Durante el minijuego: el celular se vuelve el control de Party, como hoy.

**Un solo aparato (Local)**
- El tablero se juega pasando el teléfono, como los demás juegos.
- Los minijuegos necesitan un control por persona: con controles o teclado conectados (los «mandos locales» que ya existen) se juegan; si no hay, en lugar del minijuego cada quien hace por turnos un reto de celular («Para el reloj»: parar el cronómetro en el tiempo exacto) y se ordena por cercanía. *(Aprobado por Elías el 18 dic: «Sí, Para el reloj».)*

## 7. Cómo se construye (lo decidido y lo que queda al constructor)

**Decidido**
- **Motor `tablero`** en `src/engine/tablero.ts`, puro, conectado como `aldeanos` (tiene etapas propias que no caben en «todos contestan, se revela»: turno, caminar, casilla, tienda, minijuego, final). Estado en la sala como cualquier partida: el relevo del anfitrión y la recuperación al recargar funcionan sin trabajo extra.
- Las acciones de los jugadores (tirar, elegir desvío, comprar, usar objeto, elegir rival) llegan como las respuestas de hoy y el motor las valida (que sea su turno, que tenga monedas, que el objeto exista).
- **Azar con semilla** (el `azar.ts` del motor): el dado lo tira el motor, no el celular.
- **Cartas sociales**: las mismas de Desmadre con los filtros de siempre (`filtros.ts`), sin repetir en la partida.
- **Puente con los minijuegos**: al cerrar la ronda el motor entra en la etapa «minijuego» con el elegido; el celular del anfitrión avisa como hoy (`avisarParty`) y la TV abre el minijuego; cuando termina, el podio llega al celular del anfitrión (hoy ya llega, en `tools/personajes/minijuegos/control.js`, para la XP) y este lo manda al motor como una acción del anfitrión. El motor solo acepta jugadores de la partida y lugares válidos.
- **Escena 3D**: modo nuevo `ciudad` en `tools/minifig/escena.js` (copiado a `public/`), con el circuito, las casillas de color, el puesto de corona y la cámara que sigue al que camina. Las figuras son las de siempre.
- **Jugadores de prueba** juegan el tablero (tiran, compran, eligen) para las pruebas automáticas y la demostración.
- **Migración 071**: agrega `'tablero'` a `terminar_partida_sala`, con su reversión; lugares por coronas y monedas.

**Queda al constructor**
- Forma exacta del mapa (posiciones de las 32 casillas y los desvíos) dentro del estilo A.
- Lista final de eventos y su peso.
- Cómo se ve cada casilla y animación, siempre con el Design System de ALV.
- Ajustar los números (§5) con partidas de prueba completas con jugadores de prueba.

## 7.1 Decisiones de Claude tras la revisión del constructor (Elías puede cambiarlas)

- **Comodines**: en el tablero solo existe el «Comodín ALV» comprado con monedas de la partida. No se usan los comodines de Desmadre (`comodines.ts`) ni el inventario de la cuenta: no se toca la economía.
- **XP de los minijuegos**: dentro del tablero el celular del anfitrión NO reporta la partida `mj-*` (se marca en el aviso de Party que viene del tablero); la única XP es la de `'tablero'` al final, con `rondas` = rondas jugadas y `retos` = casillas sociales cumplidas por cada quien. Así no se cuenta doble ni se agotan los topes del día.
- **Casilla social**: sale de los mazos de Verdad o reto (verdad o reto, al azar o a elección del jugador) y de los castigos, con los mismos filtros de Temperatura, Voltaje, lugar y Drunk que haya elegido el anfitrión; cartas de trago sí, siempre con «lo que tú elijas» y sin premio por tomar. Flujo simple: la carta sale en la TV y en su celular; el anfitrión toca «Lo cumplió» (+5) o el jugador usa un comodín. Si la carta es de contacto, la persona que lo recibiría responde «Sí, va» / «No, otro sin contacto» como en Físico; las +5 son de quien cayó en la casilla.
- **Jugador que no responde**: tras 60 s sin actuar en su turno, el anfitrión ve «Tirar por él»: el motor tira, mueve y resuelve la casilla (una social se salta sin monedas; tienda y desvío toman la opción por omisión). Nadie entra con la partida empezada (como en los demás juegos); quien sale queda fuera del resto de los turnos y conserva su lugar en el final.

## 8. Orden de trabajo propuesto

1. **Prueba del puente** (lo más riesgoso primero): una partida mínima que abre un minijuego de Party y recibe su podio en el motor. Si no se puede de forma confiable, se para y se avisa antes de seguir.
2. **Motor `tablero`** con pruebas: turnos, casillas, tienda, objetos, coronas, rondas, final, premios sorpresa, jugadores de prueba; una partida entera solo con falsos.
3. **Escena 3D de la ciudad** y la TV.
4. **Celular**: turno, desvíos, tienda, objetos, anfitrión.
5. **Configurador y entrada en Modos**.
6. **Minijuegos a 8** (uno por uno, medido en la TV a 1280×720). Decisión de Elías (18 dic, «Primero adaptarlos»): los 6 minijuegos se adaptan a 8 ANTES de entregar el tablero; no hay respaldo para 7–8. El tablero no se publica hasta que los 6 funcionen con 8.
7. **Migración 071** (solo con permiso de Elías).
8. **Arte** con Gemini: portada, iconos de casillas y objetos, puesto de corona.

Cada paso se ve en `alv-hub-demo` (TV 1280×720 y celular 375×812) antes de darlo por hecho.

## 9. Riesgos

- **Puente con Party**: son páginas aparte con otra conexión; el regreso del podio es lo menos probado. Mitigación: paso 1 y la salida manual del anfitrión.
- **Rendimiento de la TV** con la ciudad 3D y 8 personajes. Mitigación: ciudad de piezas simples; medir en el panel; la TV real de Elías no se ha probado.
- **Duración real** con 8 personas: se mide con partidas de prueba y se ajustan rondas.
- **Minijuegos a 8**: cada uno tiene su encuadre; alguno puede no caber y quedarse en 6.
- **Nada de esto se ha probado con aparatos reales** (igual que Party hoy).

## 10. Después (no en esta entrega)

- Minijuegos nuevos de 2 contra 2 y 1 contra 3, y armar equipos por el color de la casilla donde cayó cada quien.
- Más mapas.
- Guardar una partida a medias para seguirla otro día.
