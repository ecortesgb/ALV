// El celular en los juegos de mesa (lámina aprobada por Elías, 27 dic 2026): el resultado propio en grande y la espera mientras
// la tele gira la herramienta. El estilo de todo lo demás está en mano.css, dentro de la clase «mz» que pone Sala.tsx.
import type { ReactNode } from "react";
import { usePaso } from "../../pantallas/FilaMesa";
import { reaccionesRonda } from "../../pantallas/mesaEstado";
import { desenlace, marcador, type Publico } from "./texto";
import "./mano.css";

const LUGAR = ["", "primer", "segundo", "tercer", "cuarto", "quinto", "sexto", "séptimo", "octavo", "noveno", "décimo"];
const GIRAN: Record<string, string> = { ruleta: "Gira la botella", reloj: "Gira el reloj", dados: "Ruedan los dados", poker: "Salen las cartas" };

/** Lo que ganaste, qué pasó y en qué lugar vas. */
export function ResultadoMano({ v, yo, children }: { v: Publico; yo: string; children?: ReactNode }) {
  const d = desenlace(v), gane = reaccionesRonda(v)[yo]?.delta ?? 0, m = marcador(v).find(j => j.id === yo);
  // Lo tuyo se dice de tú; el «+2» ya va en grande.
  const mio = gane > 0 && v.verdadReto?.responde === yo;
  return <section className="mz-res a-entra" role="status">
    {gane !== 0 && <b className={"mz-mas" + (gane < 0 ? " menos" : "")}>{gane > 0 ? "+" : "−"}{Math.abs(gane)}</b>}
    <span className="mz-tit">{mio ? (v.verdadReto!.eleccion === "reto" ? "¡Lo cumpliste!" : "¡Respondiste!") : d.titular}</span>
    {d.detalle && !mio && <p>{d.detalle}</p>}
    {m && <p>Vas en {LUGAR[m.lugar] ? `${LUGAR[m.lugar]} lugar` : `el lugar ${m.lugar}`} · {m.puntos} {Math.abs(m.puntos) === 1 ? "punto" : "puntos"}</p>}
    {children}
  </section>;
}

/** Con tele, el celular no adelanta a quién le toca: espera a que la herramienta se detenga allá. */
export function EsperaGiro({ v, children }: { v: Publico; children: ReactNode }) {
  const { paso, turno } = usePaso(v);
  if (paso !== "gira") return <>{children}</>;
  return <section className="mz-gira" role="status"><b className="mz-tit">{GIRAN[turno?.herramienta ?? ""] ?? "¿A quién le toca?"}</b><p>Mira la pantalla</p></section>;
}
