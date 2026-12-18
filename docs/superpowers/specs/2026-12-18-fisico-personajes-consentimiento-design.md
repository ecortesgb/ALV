# Físico: personajes 3D en la TV y permiso para castigos de contacto

Aprobado por Elías el 2026-12-18 («Sí, así»).

## Intención

En la fiesta, la TV de «ALV Físico» muestra solo texto. Elías quiere ver a sus amigos como personajes 3D que reaccionan a los puntos. Además, los Términos piden que ningún castigo de contacto se haga sin el permiso de quien lo recibe, y Físico no lo pedía.

## Qué cambia

1. **TV de cualquier juego de Físico** (los 20): abajo, todos los jugadores con su personaje 3D en fila (`Escena3D modo="sala"`, como la TV de El impostor) con su nombre y puntos. Arriba sigue la carta o el reto de siempre.
   - Cuando el anfitrión da puntos, ese personaje festeja (`victoria`) si suma o se queja (`derrota`) si resta.
   - Al revelar la ronda: festeja quien terminó arriba, se queja quien terminó abajo.
2. **Castigo con permiso** (solo en juegos de risa):
   - El anfitrión toca «Castigo» y elige a quién. El texto sale del juego según el lugar (`castigoRisa`).
   - Si el castigo es de contacto (otra persona le revienta un globo, le echa harina o espuma), el celular de esa persona pregunta «¿Aceptas?». «Sí» → se hace. «No» → se cambia por el castigo de interior del mismo juego, que no tiene contacto.
   - Sin contacto, el castigo queda puesto sin preguntar.
   - La TV muestra a quién le tocó, el texto y si está esperando su respuesta.
   - En un solo teléfono, el teléfono se le pasa a esa persona para que conteste (`manoRisa`).

## Decisiones

- **No toca la base de datos:** los puntos siguen igual y el castigo no da ni quita puntos.
- **Rango de puntos:** se queda en −5…+5, como ya está.
- **Árbitro que no compite y servidor WebSocket del prototipo:** no se traen.
- **Marca de contacto:** va en el contenido (`castigo.contacto` en `risa.ts`) y solo aplica al castigo de exterior. Los de interior no tienen contacto.
- **Quién contesta:** solo la persona castigada responde «Sí». El anfitrión puede cambiarlo a uno sin contacto, pero nunca aceptar por ella.

## Enfoques considerados

- **A (elegido):** reacciones con los «momentos» que ya existen (`victoria`, `derrota`) en la escena de sala. Es poco código y ya está probado en El impostor.
- **B:** portar la escena del prototipo (`tv-fisico.js`, motor v3 aparte). Descartado: es otro motor y otro servidor.
