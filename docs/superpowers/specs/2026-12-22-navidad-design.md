# Temporada navideña y «Navidad en familia» — diseño

Fecha: 22 dic 2026 · Aprobado por Elías («Sí, para el 24») sobre la propuesta del chat.

## Para qué

Jugar ALV en familia en Nochebuena (24 dic) y Año Nuevo: niños, papás y abuelos, muchos sin celular, con la TV como centro.
Que la app se sienta navideña y que haya juegos navideños de mesa y físicos. Éxito: una noche entera de juegos el 24 sin
nada para adultos y sin que nadie necesite instalar ni entender nada más que la TV y el celular del anfitrión.

## Metas

1. **Temporada**: del 1 de diciembre al 6 de enero (fecha del aparato), nieve suave y una guirnalda de luces en el HUB,
   el lobby y la TV. Interruptor en Configuración («Temporada navideña»: automática / apagada), guardado en el aparato.
2. **Categoría «Navidad en familia»** en el configurador, visible solo en temporada, con:
   - **Robo de regalos** (motor nuevo `regalos`).
   - **Jeopardy navideño** (motor nuevo `jeopardy`).
   - **5 juegos físicos navideños** sobre el motor `fisico` de siempre (contenido nuevo en `risa.ts` + `packs/risa.json`).
3. Todo apto para niños: sin tragos, sin Temperatura ni Voltaje, sin contacto sin permiso.

## No metas

- Arte nuevo con Gemini (portadas, adornos ilustrados): después del 24 si hay tiempo. Hasta entonces, emoji de portada y
  adornos dibujados en SVG/CSS (sin marcas ni personajes de terceros).
- Gorros de Santa en las figuras 3D, música navideña.
- XP en línea de los juegos nuevos el 24: pide migración (agregar `regalos` y `jeopardy` a `terminar_partida_sala`);
  se escribe la 073 y se aplica solo con el «aplícala» de Elías. Sin ella, en línea la partida termina igual (el error
  solo se registra) y en Local no importa.

## Anti-metas

- Que la nieve tape botones o texto, se coma la batería del celular o maree (va con poca densidad, no recibe toques,
  se detiene en pestaña oculta y no sale con «reducir movimiento»).
- Que algo de los juegos de adultos se cuele (tragos, cartas `adulto`, castigos de bebida).

## Caminos considerados

1. **Motores propios para Robo y Jeopardy con el molde de ALV Tablero** (estado público en `EstadoPartida`, controles del
   anfitrión como filas `control` «regalos-…» / «jeopardy-…»). Elegido: el anfitrión lleva todo, los demás no necesitan
   celular, y es el camino ya probado del Tablero (red, relevo, TV, reconstrucción).
2. Hacerlos variantes de `fisico` (anfitrión da puntos a mano). Descartado: no llevaría quién tiene qué regalo ni el
   tablero de casillas; el anfitrión tendría que acordarse de todo.
3. Página aparte fuera del motor. Descartado: sin TV sincronizada ni relevo.

## Robo de regalos (motor `regalos`)

Cada quien trae un regalo envuelto. 3 a 8 jugadores, individual.

- Al arrancar se sortea el orden (semilla de la partida). Hay tantos regalos como jugadores.
- En su turno, quien está **activo** elige (el anfitrión toca por él):
  - **Abrir uno nuevo**: el anfitrión escribe qué salió (1–40 letras, se recorta; texto de jugadores, nunca como HTML).
    Ese regalo es suyo y el turno pasa al siguiente del orden.
  - **Robar** uno ya abierto de otra persona, si no está **congelado** y no es el que le acaban de quitar a él. El regalo
    suma un robo; con 3 robos queda congelado (su dueño ya no lo pierde). La persona robada queda activa y elige igual.
- Cuando todos tienen regalo: si la opción «El primero cambia al final» está prendida (por omisión sí), el primero del
  orden puede robar uno no congelado (intercambian) o quedarse; luego termina.
- **Deshacer**: el anfitrión puede deshacer el último paso (por si tocó mal). Hasta 20 pasos.
- No hay puntos ni lugares: al final todos comparten el 1.er lugar y la TV muestra quién se quedó con qué.
- TV: el orden con el activo al frente, cada persona con su regalo (o «🎁 sin abrir»), los robos con candados (🔒 al 3).

## Jeopardy navideño (motor `jeopardy`)

2 a 8 jugadores; individual o por equipos (los equipos de siempre del configurador). Lo lleva el anfitrión; nadie más
necesita celular.

- Tablero de 5 categorías × 5 valores (100–500). Categorías y preguntas salen de `packs/jeopardy.json`; cada casilla toma
  al azar una de las preguntas de su categoría y valor (hay 2 por casilla para que cambie entre partidas).
- Participantes: los equipos si hay; si no, cada jugador. Empieza el primero.
- **Elegir**: el anfitrión toca la casilla que pide quien tiene el turno. La TV muestra la pregunta; la respuesta solo la
  ve el anfitrión (dato privado, `privado[control]`).
- **Contestan en voz alta**. El anfitrión toca al participante que acertó (+valor; elige la siguiente) o **«Nadie»**
  (se muestra la respuesta, 0 puntos, el turno pasa al siguiente). Sin puntos negativos (hay niños).
- Al usarse las 25 casillas (o «Terminar»), gana quien tenga más puntos; empates comparten lugar.

## Juegos físicos navideños (motor `fisico`)

En `RISA` con mazo propio, en la categoría navideña de los dos modos (normal y Físico), sin bebida en los castigos:

| id | Nombre | Muestra | Idea |
|---|---|---|---|
| `mimica-navidad` | Mímica navideña | tapada | Actúa sin hablar lo que sale (película, canción, personaje, tradición). |
| `tararea` | Tararea el villancico | tapada | Tararea sin letra; los demás adivinan. |
| `congelados` | Congelados navideños | publica | Música: al pararla, todos se congelan en la pose de la pantalla. |
| `momia-navidena` | Momia navideña | publica | Cada equipo envuelve en papel de baño a quien se ofrezca. |
| `galleta-frente` | Galleta a la boca | publica | Galleta de la frente a la boca sin manos. |

Cartas: 20–30 por juego, todas `adulto: false`, `drunk: false`.

## Restricciones

- Reglas del repo (`app/CLAUDE.md`): motor puro, la TV solo ve la vista pública, texto del navegador validado en el motor.
- Pantallas sin desplazarse a 1280×720 (TV) y 375×812 (celular); botones ≥ 44 px.
- Nada de push sin «Publica»; nada de SQL sin «aplícala».

## Decisiones de Claude (corregibles)

- Temporada por fecha del aparato, no del servidor.
- Nieve en canvas de 2D (no en la escena 3D): 40 copos en celular, 90 en pantalla ancha.
- Al ser «Nadie», el turno pasa al siguiente participante en orden (no se queda en quien eligió).
- Jeopardy sin «casilla doble» ni apuesta final en esta versión.
