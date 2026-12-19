// ALV Tablero: «Opciones del juego» del configurador. Mismo estilo que Aldeanos y la nave (`opcionesNave.css`):
// a la izquierda el largo con su tiempo estimado; a la derecha lo social y los minijuegos que pueden salir.
import type { CSSProperties } from "react";
import { MINIS_TABLERO } from "../../engine/tablero/enPartida";
import { minutosTablero, rondasTablero, type IdMiniTablero, type OpcionesTablero as Opciones } from "../../engine/tablero/tablero";
import { arteNave } from "../impostor/nave";
import { nombreMini } from "./logica";
import "../impostor/opcionesNave.css";
import "./tablero.css";
import { IcoTb } from "./Icono";

export const NOMBRE_LARGO: Record<Opciones["largo"], string> = { corta: "Corta", normal: "Normal", larga: "Larga" };

export interface OpcionesTableroProps {
  jugadores: number;
  largo: Opciones["largo"]; alLargo: (v: Opciones["largo"]) => void;
  social: boolean; alSocial: (v: boolean) => void;
  minijuegos: IdMiniTablero[]; alMinijuegos: (v: IdMiniTablero[]) => void;
  /** Local en un solo celular: no hay mandos, así que el minijuego siempre es «Para el reloj». */
  local?: boolean;
}

export function OpcionesTablero(p: OpcionesTableroProps) {
  const n = Math.max(2, p.jugadores);
  const cambiar = (m: IdMiniTablero) => {
    const si = p.minijuegos.includes(m);
    if (si && p.minijuegos.length === 1) return; // al menos uno
    p.alMinijuegos(si ? p.minijuegos.filter(x => x !== m) : MINIS_TABLERO.filter(x => x === m || p.minijuegos.includes(x)));
  };
  return (
    <div className="onv otb" style={{ "--espacio": arteNave("espacio") } as CSSProperties}>
      <section className="on-bloque" aria-labelledby="otb-largo">
        <header className="on-cab"><span id="otb-largo" className="on-bt dsp">¿Qué tan larga?</span>
          <span className="on-elegida">~{minutosTablero(n, p.largo)} min</span></header>
        <div className="otb-largos" role="radiogroup" aria-labelledby="otb-largo">
          {(["corta", "normal", "larga"] as const).map(l => (
            <button key={l} type="button" role="radio" aria-checked={p.largo === l} className={"otb-largo" + (p.largo === l ? " si" : "")} onClick={() => p.alLargo(l)}>
              <b className="dsp">{NOMBRE_LARGO[l]}</b><small>{rondasTablero(n, l)} rondas · ~{minutosTablero(n, l)} min</small>
            </button>
          ))}
        </div>
        <p className="otb-nota">Con {n} jugadores. Gana quien junte más coronas.</p>
      </section>

      <section className="on-bloque on-reglas-b" aria-labelledby="otb-reglas">
        <header className="on-cab"><span id="otb-reglas" className="on-bt dsp">Reglas</span></header>
        <button type="button" role="switch" aria-checked={!p.social} className={"on-regla" + (!p.social ? " si" : "")} onClick={() => p.alSocial(!p.social)}>
          <span className="on-regla-ico" aria-hidden="true"><IcoTb n={p.social ? "social" : "moneda"} /></span>
          <span className="on-regla-txt"><b className="dsp">Sin lo social</b>
            <small>{p.social ? "Hay casillas de verdad o reto con la Temperatura y el Voltaje que elijas" : "Las casillas sociales dan monedas; sin verdades ni retos"}</small></span>
          <span className="on-sw" aria-hidden="true"><i /></span>
        </button>
        <span className="otb-sub dsp">Minijuegos al cerrar cada ronda</span>
        {p.local
          ? <p className="otb-nota">En un solo celular se juega «Para el reloj» por turnos.</p>
          : <><div className="otb-minis">{MINIS_TABLERO.map(m => {
            const unico = p.minijuegos.length === 1 && p.minijuegos.includes(m);
            return <button key={m} type="button" aria-pressed={p.minijuegos.includes(m)} aria-disabled={unico || undefined} className={"otb-mini" + (p.minijuegos.includes(m) ? " si" : "")} onClick={() => cambiar(m)}>{nombreMini(m)}</button>;
          })}</div>
          {p.minijuegos.length === 1 && <p className="otb-nota">Tiene que quedar al menos un minijuego.</p>}</>}
      </section>
    </div>
  );
}
