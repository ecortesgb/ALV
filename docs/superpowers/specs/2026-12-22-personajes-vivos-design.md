# Personajes vivos: más grandes, los 8 con su personalidad y reacciones en la TV

Fecha: 2026-12-22 · Estado: borrador; la dirección la aprobó Elías («Las dos, como dices, adelante»), falta su visto del documento · Sin SQL ni cambios al motor de juegos.

## Por qué

Desde el 22 dic el máximo es 8 jugadores (commit 94212ec), «también para mejorar la individualidad, movimientos de cada
jugador» (Elías). Con 8 como tope sobra espacio para que cada quien reconozca «ese es el mío»: por su tamaño y porque se
mueve a su manera, en el lobby y durante los juegos.

## Lo que hay hoy (encontrado en el código)

- Cada personaje ya tiene personalidad (`src/app/perfiles.ts`, `perfilEfectivo`: la que eligió el jugador o la de su
  personaje) que decide cada cuánto se mueve y qué hace; la escena usa además clips propios del personaje (CHEER, CLAP,
  Shrug…; `momento` en `tools/minifig/escena.js`).
- Esa vida la decide **solo el aparato dueño de la figura** (`useVidaPropia` en `src/app/vidaPerfil.ts`, llamado en
  `Lobby.tsx` solo para `yo`) y viaja a los demás y a la TV por el canal `gestos-<sala>`. En Local (un celular para
  todos) solo se mueve el anfitrión; los otros 7 respiran quietos.
- En el lobby con 8 (TV 1280×720) cada figura mide ~1/8 del alto de la pantalla; sobra el espacio de arriba.
- Durante los juegos de mesa la TV (`src/pantallas/MesaJuego.tsx`, modo «tv») muestra **la cara** de cada quien en una
  ficha a los lados (`FichaJugador soloCara`), con reacciones de CSS (brilla en su turno, salta al contestar, festeja o
  se lamenta al revelar). No hay personajes 3D.
- ALV Físico ya tiene en la TV una fila de personajes 3D que festejan o se lamentan con los puntos
  (`src/juegos/fisico/escenaFisico.tsx`, `momentosFisico`), probada a 1280×720.
- El impostor (nave), Aldeanos (aldea), Tablero (ciudad) y Físico ya son 3D: no entran aquí.

## Qué se construye

### 1. Personajes más grandes (lobby del celular ancho y de la TV)

Con 8 o menos, cada figura del lobby ocupa cerca del doble de alto que hoy, aprovechando el espacio libre sobre las
cabinas, sin salirse de su cabina ni tapar el letrero de arriba ni los paneles de abajo. El celular angosto (carrusel de
una cabina) ya se ve grande y no cambia.

### 2. Los 8 se mueven con su personalidad, también en Local

El aparato que sostiene a un jugador decide su vida: en Local, el celular del anfitrión decide por todos los de la sala
(incluidos jugadores sin cuenta y de prueba); en línea, cada celular por su jugador y por los que sostenga en ese aparato
(«Ya tengo cuenta» / grupo fijo). Cada figura con **su** personalidad y su propio ritmo, nunca todos a la vez. La TV solo
reproduce lo que le llega, como hoy. Sin cambios de red: mismo canal `gestos-<sala>` y mismo formato de mensaje.

### 3. Reacciones en la TV durante los juegos de mesa

En la TV, durante los juegos que hoy usan la mesa con caras, los personajes 3D aparecen en una **fila abajo** (como en
Físico), cada uno con su color, nombre y puntos; la tarjeta y la herramienta del juego quedan arriba. Reaccionan a lo que
pasa, sacado solo de la vista pública (la TV no recibe nada nuevo):

| Pasa | Hace su personaje |
|---|---|
| Es su turno | da un paso al frente (más grande) mientras dure su turno |
| Contesta | un gesto corto (asiente o saluda) |
| Al revelar, sumó puntos | festeja (victoria) |
| Al revelar, podía sumar y no sumó | se lamenta (derrota) |
| Sin nada que hacer | su vida de siempre, con su personalidad (la decide la TV; ver abajo) |

Las reglas de «quién festeja / quién se lamenta / de quién es el turno» son las mismas que ya usa `MesaJuego`
(`turnoDe`, puntos al empezar la ronda contra los de después, en Verdad o reto solo quien respondió). El celular no
cambia: sigue con las caras (no cabe una fila 3D en 375×812).

### Decisiones de Claude tras la revisión del documento

- **Quién decide la vida durante los juegos:** la TV, solo para su propia fila 3D y sin mandar nada por la red (nadie
  más ve esa fila). Es la única excepción a «la TV solo reproduce». En el lobby todo sigue igual: decide el aparato
  dueño y la TV reproduce. La vida automática hoy está apagada a propósito durante la partida («no distraer»,
  `perfiles.ts`); se enciende solo para esa fila, más espaciada que en el lobby y nunca durante una reacción.
- **Juegos por equipos, parejas o bandos:** en la fila van juntos los de cada grupo (mismo orden que hoy usa `lados()`),
  con el nombre del grupo y sus puntos encima de sus columnas; cada persona conserva sus puntos debajo, como hoy.
- **Los avisos de la ficha se conservan** debajo de cada figura: ✓ ya contestó, 💭 pensando, ⭐ su turno, ✖ fuera,
  ⚡ comodines, ±puntos al revelar y el símbolo del gesto de la rueda. El gesto corto al contestar es además del ✓, no en
  su lugar.
- Físico conserva su propia fila (no salen dos).

## Metas, no metas y lo que lo haría fallar

- Meta: cada personaje se ve grande y se mueve distinto a los demás, en el lobby y en la TV durante los juegos.
- No es meta: animaciones nuevas, cambiar la personalidad de nadie, sonido, el celular durante los juegos.
- Falla aunque funcione si: los 8 se mueven al mismo tiempo (parece coreografía), una reacción tapa la tarjeta o el
  nombre, la TV se pone lenta con 8 figuras 3D, o algo se sale de 1280×720 o de 375×812 (pantallas sin bajar).

## Restricciones

- Sin SQL, sin cambiar el motor de juegos (`src/engine`) ni lo que manda la red.
- `tools/minifig/escena.js` se edita ahí y se copia a `public/minifig/escena.js`.
- «Reducir movimiento»: sin pasos al frente ni saltos; la vida automática ya respeta esa preferencia.
- Botones ≥ 44 px; todo cabe sin bajar a 1280×720 (TV) y 375×812 (celular).

## Caminos considerados

- **Fila 3D abajo (elegido, decisión de Claude):** misma pieza que Físico, cada figura con su espacio y probada a
  1280×720. Cuesta: la tarjeta del juego tiene menos alto en la TV.
- Figuras 3D a los lados (en lugar de las caras): conserva el acomodo de hoy, pero con 8 quedan 4 apiladas por lado,
  chicas y encimadas. Descartado.
- Dejar las caras y solo agrandarlas: no da movimiento propio. Descartado.

## Lo que queda para quien lo programe

- Cuánto crece exactamente la figura del lobby (cámara o escala de la escena en modo sala) y cómo se nota «un paso al
  frente» (escala, avance o foco), siempre medido a 1280×720.
- Qué juegos usan la mesa en la TV (los que pasan por `conMesa` en `Pantalla.tsx`) y cómo baja la tarjeta para dejar la
  fila; Físico ya resolvió algo parecido con su herramienta al lado.
- Cómo el celular del anfitrión en Local reparte la vida de varios jugadores sin que coincidan (un director por jugador,
  con desfase al azar).
