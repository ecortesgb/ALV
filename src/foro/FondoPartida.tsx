// Fondo de la partida (celular y TV): el foro de piezas con la pared del juego o del lugar elegido. Cada ronda las piezas
// se voltean en onda y, cuando alguien suma puntos, llueven. Vive en el mismo lugar del árbol en todas las etapas de la
// partida para que no se vuelva a armar en cada cambio.
import { useEffect, useRef } from "react";
import type { Publico } from "../juegos/general/texto";
import { Foro, type MandoForo } from "./Foro";
import { foroDePartida, type SeccionPartida } from "./partida";

export function FondoPartida({ v, escena, oscuro, paso = 0 }: { /** Cada vez que cambia, las piezas se voltean (pasos del configurador). */ paso?: number; v?: Publico | null; /** Sin partida en curso (resultados). */ escena?: SeccionPartida; /** Pantallas con un secreto: la pared baja la luz. */ oscuro?: boolean }) {
  const foro = useRef<MandoForo>(null);
  const esc = escena ?? (v ? foroDePartida(v) : "podio"), ronda = v?.ronda ?? paso;
  const antes = useRef({ esc, ronda });
  useEffect(() => {
    const a = antes.current; antes.current = { esc, ronda };
    if (a.esc !== esc) foro.current?.ir(esc); else if (a.ronda !== ronda) foro.current?.ola();
  }, [esc, ronda]);
  // Suma de puntos de la mesa: si sube al revelar, fiesta. Lo que ya estaba al abrir (recargar) no se celebra.
  const total = v ? Object.values(v.puntos).reduce((s, n) => s + n, 0) : 0, llevaba = useRef(total);
  useEffect(() => { if (total > llevaba.current) foro.current?.fiesta(); llevaba.current = total; }, [total]);
  return <div className={"fp" + (oscuro ? " oscuro" : "")} aria-hidden="true"><Foro ref={foro} partida={esc} /></div>;
}
