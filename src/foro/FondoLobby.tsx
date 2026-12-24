// Fondo del lobby (celular y TV): pared, piso y podios de piezas con el color de cada jugador. Le dice a la pantalla dónde
// van los pies de las figuras (--pie) y cuánto miden (--alto), que es lo que acomoda la escena de figuras (lobby.css).
import { useEffect, useRef, type CSSProperties } from "react";
import { Foro, type MandoForo } from "./Foro";
import type { ForoLobby } from "./lobby";

export function FondoLobby({ foro, fiesta }: { foro: ForoLobby; /** Todos listos: llueven piezas. */ fiesta?: boolean }) {
  const caja = useRef<HTMLDivElement>(null), mando = useRef<MandoForo>(null);
  useEffect(() => mando.current?.alPodio(p => {
    const d = caja.current?.closest<HTMLElement>(".D"); if (!d) return;
    d.style.setProperty("--pie", `${p.y.toFixed(1)}px`); d.style.setProperty("--alto", `${p.alto.toFixed(1)}px`);
  }), []);
  useEffect(() => { if (fiesta) mando.current?.fiesta(); }, [fiesta]);
  const n = foro.lugares.length;
  // Mientras carga el 3D (o si el aparato no puede) se ven las franjas de color.
  const franjas = foro.lugares.map((l, i) => `color-mix(in srgb, ${l.color} ${l.estado === "listo" ? 85 : l.estado === "espera" ? 55 : 22}%, #0b0d20) ${i / n * 100}% ${(i + 1) / n * 100}%`).join(", ");
  return <div ref={caja} className="fp fp-lobby" style={{ "--franjas": `linear-gradient(90deg, ${franjas})` } as CSSProperties} aria-hidden="true"><Foro ref={mando} lobby={foro} /></div>;
}
