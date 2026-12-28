// Fondo de la partida y de sus menús: el escenario del juego (foto grande con luces que se mueven). Cada ronda cruza un
// destello y, cuando alguien suma puntos, cae confeti. En la partida la foto está quieta (Elías, 27 dic 2026).
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { Publico } from "../juegos/general/texto";
import { Foro, type MandoForo } from "./Foro";
import { FOTO_PARTIDA, foroDePartida, type ParedPartida, type SeccionPartida } from "./partida";
import { ambiente, useAmbiente, useElegido } from "./ambiente";
import "./fondo-partida.css";

const CONFETI = ["#ffd21a", "#ff3f8e", "#2aa8ff", "#36b24a", "#ff8a2e", "#fff"];
const base = import.meta.env.BASE_URL;
/** Los que en los menús llevan pared de piezas, en la partida llevan su foto. De noche baja la luz. */
const FOTO_FIJA: Record<ParedPartida, string> = { nave: "nave", noche: "aldea", dia: "aldea" };

export function FondoPartida({ partida, v, escena, oscuro, paso = 0 }: { /** Id de la partida: de ahí salen el lugar, la hora y el clima al azar. */ partida?: string; /** Cada vez que cambia, cruza un destello (pasos del configurador). */ paso?: number; v?: Publico | null; /** Sin partida en curso (resultados). */ escena?: SeccionPartida; /** Pantallas con un secreto: el escenario baja la luz. */ oscuro?: boolean }) {
  useLayoutEffect(() => { if (partida) ambiente.partida(partida); }, [partida]);
  const foro = useRef<MandoForo>(null);
  const esc = escena ?? (v ? foroDePartida(v) : "podio"), ronda = v?.ronda ?? paso, alAzar = useElegido().elegido.lugar === "azar",
    /* Juegos de mesa: foto fija del juego (o el lugar escogido), sin hora ni clima (Elías, 27 dic 2026). */ fija = !!v && !escena && v.juegoId !== "copas",
    delJuego = useAmbiente(!escena && v ? esc : null), amb = fija ? null : delJuego, foto = (fija && alAzar ? null : delJuego?.lugar) ?? (esc in FOTO_PARTIDA ? FOTO_PARTIDA[esc as keyof typeof FOTO_PARTIDA] : !fija ? null : v?.motor === "tablero" ? "ciudad" : FOTO_FIJA[esc as ParedPartida]);
  const antes = useRef({ esc, ronda }), [destello, setDestello] = useState(0), [fiesta, setFiesta] = useState(0);
  useEffect(() => {
    const a = antes.current; antes.current = { esc, ronda };
    if (a.esc !== esc) { if (!foto) foro.current?.ir(esc as ParedPartida); } else if (a.ronda !== ronda) { foro.current?.ola(); setDestello(n => n + 1); }
  }, [esc, ronda]);
  // Suma de puntos de la mesa: si sube al revelar, fiesta. Lo que ya estaba al abrir (recargar) no se celebra.
  const total = v ? Object.values(v.puntos).reduce((s, n) => s + n, 0) : 0, llevaba = useRef(total);
  useEffect(() => { if (total > llevaba.current) { foro.current?.fiesta(); setFiesta(n => n + 1); } llevaba.current = total; }, [total]);
  if (!foto) return <div className={"fp" + (oscuro ? " oscuro" : "")} aria-hidden="true"><Foro ref={foro} partida={esc as ParedPartida} /></div>;
  return (
    <div className={"fp fp-set" + (fija ? " fija" : "") + (fija && esc === "noche" ? " de-noche" : "") + (oscuro ? " oscuro" : "")} aria-hidden="true">
      <div className="fp-lugar" data-hora={amb?.hora} data-clima={amb?.clima}>
      <img key={foto} className="fp-foto" alt="" decoding="async" src={`${base}arte/fondos/${foto}-1920.webp`} srcSet={`${base}arte/fondos/${foto}-1100.webp 1100w, ${base}arte/fondos/${foto}-1920.webp 1920w`} sizes="(max-width: 900px) 360px, 100vw" />{amb && <><i className="pp-luz" />{amb.clima && <i className="pp-cielo" />}</>}</div>
      <i className="fp-luz a" /><i className="fp-luz b" />
      {destello > 0 && <i key={`d${destello}`} className="fp-destello" />}
      {fiesta > 0 && <span key={`f${fiesta}`} className="fp-confeti">{Array.from({ length: 36 }, (_, i) => <i key={i} style={{ "--x": `${(i * 37) % 100}%`, "--r": `${(i * 53) % 40 - 20}vw`, "--t": `${(i % 9) * 70}ms`, "--g": `${(i * 97) % 720 + 180}deg`, background: CONFETI[i % CONFETI.length] } as CSSProperties} />)}</span>}
    </div>
  );
}
