# Lobby que se arma y presentación de concursantes — diseño

Fecha: 2026-12-21. Pedido de Elías tras el estudio de LEGO Party (`juegos-fiesta\ALV_ESTUDIO_LEGO_PARTY.md`, §2.3 y §2.4): «que al ingresar te dé dinámicamente la elección de personaje y se arme o desarme al cambiarlo, que lo presenten al entrar a la sala». Elías eligió: la presentación es **al arrancar la partida**, una vez, con todos juntos («Al arrancar la partida, como dices, adelante»).

## Para qué
Que llegar a una noche de ALV se sienta como entrar a un programa de TV: tu personaje se arma frente a todos y, cuando empieza el juego, la TV presenta a cada concursante. Es lo primero que ve la gente: tiene que lucir. Es una **mecánica del género**: el arte, la música y el aspecto de LEGO Party no se copian.

## Metas
1. **Armado y desarmado en el lobby.** Al cambiar de personaje, el anterior se desarma (sus partes saltan y salen de cuadro, ~0.4 s) y el nuevo se arma pieza por pieza (piernas → torso → brazos → cabeza, ~1.2 s, con un pequeño rebote al encajar cada pieza) y al final saluda. Se ve igual en el celular y en la TV, porque los dos usan la misma escena 3D (`escena.html?modo=sala`).
2. **Llegada al lobby.** Cuando alguien se une, su figura se arma desde cero en su cabina (misma animación, sin desarmado). Reemplaza al «teletransporte» de hoy (crecer desde los pies) **solo en el lobby**.
3. **Presentación de concursantes al arrancar la partida.** Antes de las tarjetas de «cómo jugar», la pantalla principal (la TV; en Local sin TV, el celular de la mesa) presenta a cada jugador ~1.5 s: su figura se arma en el centro bajo un reflector, su nombre entra en grande con su color, y hace su saludo. Al final posan todos juntos (~2 s). Con 9 o más jugadores: ~0.8 s cada uno.
4. **Una vez por noche.** La presentación sale la primera vez que esa sala arranca un juego. En los siguientes juegos de la misma sala solo se presenta a quien llegó después (si nadie nuevo, no hay presentación).
5. **Se puede saltar.** El anfitrión puede saltarla; en ese caso pasa directo a las tarjetas de siempre.

## Fuera de alcance
- Que la figura **camine** hasta el centro (pediría las animaciones de caminar de los modelos «juego», ~3 MB por personaje: demasiado peso para esto).
- El Locutor ALV, la cuenta atrás del lobby, elegir escenarios: van aparte.
- Cambiar el HUB (azotea) o el editor «Mi personaje»: conservan sus propias llegadas.
- Cambiar el motor de los juegos o la base de datos. **Sin SQL.**

## Lo que lo haría un fracaso aunque «funcione»
- Que retrase el inicio: la presentación nunca debe trabar el «¡Iniciar!» más de lo que dura, ni quedarse colgada si algo falla al cargar una figura.
- Que la TV y los celulares se vean distintos o desfasados de forma notoria.
- Que en un celular viejo se trabe la escena o tarde en aparecer la figura más que hoy.
- Que con 16 jugadores dure una eternidad (tope total ~20 s).

## Restricciones
- El repo es público: nada del juego de Netflix. El fondo del escenario es **arte propio** que Elías genera con su Gemini (azotea de noche con reflectores y telón); mientras no exista, se usa el fondo de mesa/cuarto que ya hay.
- Respetar «reducir movimiento»: con esa preferencia, cambio simple (como hoy) y presentación con tarjetas quietas (nombre y figura, sin armado).
- Todo cabe en una pantalla, sin bajar (`alv-pantallas-sin-scroll`).
- Editar siempre `tools/minifig/escena.js` y copiar a `public/minifig/escena.js` (hay una prueba que exige que sean iguales).
- Personajes del sistema nuevo (v3, GLB por partes con `extras.slot`) y viejos (v2, piezas LDraw) deben armarse los dos. Si una figura no se puede despiezar, se usa el teletransporte de hoy, sin error.

## Cómo funciona hoy (lo que se toca)
- Lobby: `Pedestales` en `src/pantallas/SalaEspera.tsx` dibuja **una** `Escena3D modo="sala"` por página de 8 lugares; la TV usa la misma (`src/roles/pantalla/Pantalla.tsx`, rama `LOBBY_NUEVO`). Al cambiar la figura, `ponerFiguras` en `escena.js` llama `quitar(id)` (borra de golpe) y arma la nueva, que en `SALA` «crece desde los pies» (`e.tele`). Además, `.lb-tele` (CSS) dibuja un haz de luz.
- Arranque: `tocaExplicar(v)` en `src/juegos/general/ComoJugar.tsx` decide si sale la pantalla de carga. La TV la muestra en `src/juegos/general/tv.tsx`; el anfitrión en `src/pantallas/Sala.tsx` (Local o con sala de espera de la nave) y los demás celulares en `src/juegos/general/celular.tsx`. En el celular, «¡Iniciar!» se activa a los 2.6 s y al tocarlo el anfitrión manda `comenzar`. La TV quita la carga cuando la partida arranca.

## Caminos considerados
1. **Todo en la escena 3D y en la pantalla, sin tocar el motor (elegido).** El armado vive en `escena.js` (modo `sala`). La presentación es una pantalla previa dentro de la carga: la TV la dibuja y el celular del anfitrión sabe cuánto dura (misma lista de jugadores, misma regla), así que su «¡Iniciar!» espera ese tiempo, con «Saltar». No hace falta un mensaje nuevo entre aparatos: si el anfitrión inicia antes, la TV corta porque la partida ya arrancó (`tocaExplicar` pasa a falso). Ventaja: no toca el motor ni la base; riesgo: TV y celular cuentan el tiempo cada uno por su lado (desfase de 1–2 s, aceptable).
2. **Una fase nueva «presentación» en el motor**, con su control «saltar». Sincronía exacta, pero toca el motor de todos los juegos, `vistas.ts`, bots y pruebas de partidas completas: mucho riesgo para algo de pura pantalla.
3. **Presentar en el lobby, antes del configurador.** No coincide con lo que pidió Elías (al arrancar la partida) y en el lobby todavía puede entrar y salir gente.

## Diseño
### A. Armado en la escena (`tools/minifig/escena.js`, modo `sala`)
- Al cambiar la huella de una figura (`ponerFiguras`): en vez de `quitar(id)` inmediato, la figura vieja pasa a una lista de «desarmando»: cada parte (cabeza, torso, brazos, piernas/cadera) recibe un impulso hacia arriba y a un lado con giro, cae con gravedad y desaparece a los ~0.4 s; luego se libera (`dispose` / `v3.quitar()`).
- La figura nueva arranca con sus partes arriba y fuera de lugar y bajan en orden piernas → torso → brazos → cabeza, ~0.25 s cada una con rebote corto; al terminar, saludo (el gesto «saludar» que ya existe).
- Partes: en v3, las mallas por `userData.slot` (las mismas ranuras que usa `ponerPiezas` en `tools/personajes/motor-personajes.js`); en v2, las piezas del plano armado. Si no se distinguen partes, se usa el teletransporte actual.
- Una figura recién llegada al lobby (sin figura anterior) se arma igual, sin desarmado.
- Con `reducir movimiento` (llega por parámetro de la escena), sin armado: aparece como hoy.
- Sonido: si el aparato ya tiene sonidos de interfaz, un «clic» corto por pieza; si no, sin sonido (no es requisito).

### B. Presentación (`src/juegos/general/`)
- Componente nuevo «Presentacion» que sale **antes** de `PantallaCarga` cuando `tocaExplicar(v)` y hay alguien por presentar.
- Pantalla: fondo de escenario (arte propio; mientras, el fondo actual), una `Escena3D modo="sala"` con **una** figura al centro (se arma con la animación de A), nombre grande con el color del jugador (`colorJugador`), y debajo «1 de 5». Al final, todos juntos (la misma escena con la fila completa) con «¡Estos son los concursantes!».
- Quién se presenta: la lista de jugadores de la partida menos los ya presentados en esa sala (`localStorage`, clave por sala). Se marca como presentado al terminar o al saltar.
- Duración: 1.5 s por jugador (0.8 s con 9+) + 2 s de foto final; tope 20 s.
- TV: dibuja la presentación y luego las tarjetas de siempre; si la partida arranca antes, se quita.
- Celular del anfitrión: mientras dura, ve «Presentando a los concursantes…» con «Saltar ▶▶»; al terminar (o al saltar) siguen las tarjetas con «¡Iniciar!» como hoy. En Local sin TV, el celular muestra la presentación completa en lugar del aviso.
- Celulares de los demás: sin cambio (sus tarjetas de siempre).

## Decisiones de Claude tras la revisión (Elías puede cambiarlas)
1. **«Saltar» también llega a la TV.** El celular del anfitrión manda un aviso ligero por el canal de la sala que ya existe (`pantalla-<sala>`, el mismo que usa el relevo de pantalla), y la TV pasa a las tarjetas de siempre. Si el aviso se pierde, la TV termina su presentación sola y luego enseña las tarjetas, así que no se rompe nada.
2. **Cada aparato lleva su lista de presentados.** La TV y el celular del anfitrión pueden desfasarse 1–2 s, o diferir si la TV se conectó tarde (en ese caso la TV presenta a todos). Se acepta: el celular solo retrasa su «¡Iniciar!» por la duración que él calcula, y la TV nunca traba nada.
3. **El armado de llegada es solo para llegadas de verdad.** Se arma desde cero quien entra a la sala mientras el lobby está abierto, y quien cambia de personaje. Al volver de un juego, al recargar y al pasar de página en la TV (9–16), las figuras aparecen como hoy. Pedestales lleva la cuenta de quién ya estaba (por sala, en `sessionStorage`) y le pasa a la escena una marca «arma» solo para los nuevos.
4. **Qué juegos la llevan:** todos los que pasan por la carga de «cómo jugar» (`ComoJugar`): juegos de mesa, El impostor, Aldeanos y ALV Tablero. ALV Party (minijuegos en páginas aparte con `CargaParty`) queda fuera por ahora.
5. **Foto final con 9 a 16:** todos en una sola foto, en dos filas con figuras más chicas. Si la escena no lo permite, la foto va por páginas de 8 (2 s cada una), sin pasar del tope de 20 s.

## Lo que queda al constructor
- Curvas exactas, tiempos finos, cámara y luz del reflector.
- Cómo pasar «reducir movimiento» a la escena (parámetro de URL o mensaje).
- Cómo detectar partes en v2 (por pieza del plano o por altura).
- Clave exacta de `localStorage` y su limpieza.

## Cómo se prueba
- Pruebas puras (vitest, `*.test.ts`): quién se presenta (primera vez todos, luego solo los nuevos, nadie si no hay nuevos), duración con 3, 8 y 16 jugadores (tope), orden de las partes.
- `escena.js` = `public/minifig/escena.js` (la prueba de copias).
- A la vista en `alv-hub-demo` (Local, Ana + falsos): cambiar figura en el lobby (celular 375×812 y TV 1280×720 en otra pestaña), unir un falso, arrancar un juego y ver la presentación en la TV y el aviso con «Saltar» en el celular, segundo juego sin presentación, tercer juego con un nuevo, «reducir movimiento». Typecheck, suite completa y build.
