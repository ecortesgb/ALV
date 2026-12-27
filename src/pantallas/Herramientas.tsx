// Panel de L1 en la pantalla: cambiar a media partida qué elige a quién le toca (Elías, 26 dic 2026). Vuelve a sortear la
// ronda si nadie ha contestado; si no, vale desde la siguiente.
import type { CSSProperties, ReactNode } from "react";
import { BotonAtras } from "./azotea/Mando";
import { asientos } from "./mesaEstado";
import { ArteCfg } from "./TarjetasConfig";
import { ambiente, OPCIONES, useElegido } from "../foro/ambiente";
import type { VistaPublica } from "../engine/vistas";
import "../juegos/fisico/escenario.css";

const HERR = [["ruleta", "Botella", "herr-ruleta"], ["dados", "Dados", "herr-dados"], ["poker", "Cartas", "herr-poker"], ["reloj", "Reloj", "herr-tiempo"], ["orden", "En orden", "herr-orden"]] as const;

export const ElegirHerramienta = ({ v, alElegir, alMover }: { v: Pick<VistaPublica, "herramienta" | "grupos">; alElegir: (h: string) => void; /** Ya se revolvieron los asientos. */ alMover: () => void }) => (
  <div className="ff-tools" data-mando="">
    {HERR.map(([id, nombre, arte]) => <button key={id} type="button" className={v.herramienta === id ? "on" : ""} aria-pressed={v.herramienta === id} onClick={() => alElegir(id)}><ArteCfg nombre={arte} /><b>{nombre}</b></button>)}
    {!v.grupos?.length && <button type="button" onClick={() => { asientos.mover(); alMover(); }}><ArteCfg nombre="herr-orden" /><b>Mover asientos</b></button>}
  </div>
);

const QUES = [["lugar", "Escenario"], ["hora", "Hora"], ["clima", "Clima"], ["camara", "Cámara"]] as const;
/** Lo que se ve de fondo: solo adorno, así que se cambia en este aparato y no toca la partida. */
export function ElegirAmbiente() {
  const { elegido } = useElegido();
  return <div className="ff-amb" data-mando="">{QUES.map(([q, nombre]) => <button key={q} type="button" onClick={() => ambiente.mover(q, 1)}><small>{nombre}</small><b aria-live="polite">{OPCIONES[q].find(o => o.id === elegido[q])!.nombre}</b></button>)}</div>;
}

export const Caja = ({ titulo, color, alCerrar, children }: { titulo: string; color?: CSSProperties; alCerrar: () => void; children: ReactNode }) => (
  <div className="ff-velo" onClick={e => { if (e.target === e.currentTarget) alCerrar(); }}>
    <div className="ff-caja" role="dialog" aria-modal="true" aria-label={titulo} style={color}>
      <header><h2>{titulo}</h2><BotonAtras onClick={alCerrar}>Cerrar</BotonAtras></header>{children}
    </div>
  </div>
);
