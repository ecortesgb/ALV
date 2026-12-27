// ALV Tablero: «Opciones del juego» del configurador. Mismo estilo que Aldeanos y la nave (`opcionesNave.css`):
// a la izquierda el largo con su tiempo estimado; a la derecha lo social y los juegos que pueden salir.
import { JUEGOS } from "../../content/catalogo";
import { JUEGOS_TABLERO, TODOS_TABLERO } from "../../engine/tablero/enPartida";
import { minutosTablero, rondasTablero, type OpcionesTablero as Opciones } from "../../engine/tablero/tablero";
import { nombreMini } from "./logica";
import { itemConCpu } from "../../pantallas/formas/rapido";
import "../impostor/opcionesNave.css";
import "./tablero.css";
import { IcoTb } from "./Icono";

export const NOMBRE_LARGO: Record<Opciones["largo"], string> = { corta: "Corta", normal: "Normal", larga: "Larga" };

export interface OpcionesTableroProps {
  jugadores: number;
  largo: Opciones["largo"]; alLargo: (v: Opciones["largo"]) => void;
  social: boolean; alSocial: (v: boolean) => void;
  /** «juego:<id>» y «mini:<id>» que pueden salir al cerrar cada ronda (al menos uno). */
  juegos: string[]; alJuegos: (v: string[]) => void;
  /** Local en un solo celular: no hay mandos, así que solo salen juegos que se juegan pasando el teléfono. */
  local?: boolean;
  /** Todos los demás son del CPU: no salen los que piden gente presente. */ soloCpu?: boolean;
}

export function OpcionesTablero(p: OpcionesTableroProps) {
  const n = Math.max(2, p.jugadores);
  const visibles = TODOS_TABLERO.filter(x => (!p.local || !x.startsWith("mini:")) && (!p.soloCpu || itemConCpu(x)));
  const marcados = p.juegos.filter(x => visibles.includes(x));
  const cambiar = (x: string) => {
    const si = p.juegos.includes(x);
    if (si && marcados.length === 1) return; // al menos uno
    p.alJuegos(si ? p.juegos.filter(o => o !== x) : TODOS_TABLERO.filter(o => o === x || p.juegos.includes(o)));
  };
  const minimo = (x: string) => (x.startsWith("juego:") ? JUEGOS_TABLERO[x.slice(6)]?.min ?? 2 : 2);
  const nombre = (x: string) => (x.startsWith("mini:") ? nombreMini(x.slice(5)) : JUEGOS.find(j => j.id === x.slice(6))?.nombre ?? x);
  const grupos = [...new Set(visibles.map(x => (x.startsWith("mini:") ? "Minijuegos" : JUEGOS_TABLERO[x.slice(6)]!.grupo)))]
    .map(g => ({ titulo: g, ids: visibles.filter(x => (x.startsWith("mini:") ? "Minijuegos" : JUEGOS_TABLERO[x.slice(6)]!.grupo) === g) }));
  return (
    <div className="onv otb">
      <section className="on-bloque" aria-labelledby="otb-largo">
        <header className="on-cab"><span id="otb-largo" className="on-bt dsp">¿Qué tan larga?</span>
          <span className="on-elegida">~{minutosTablero(n, p.largo)} min</span></header>
        <div className="otb-largos" role="radiogroup" data-una="" aria-labelledby="otb-largo">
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
        <div className="otb-cab-juegos">
          <span className="otb-sub dsp">Juegos que pueden salir</span>
          <button type="button" className="otb-mini" onClick={() => p.alJuegos(TODOS_TABLERO)}>Todos</button>
          {/* «Ninguno» deja uno: al cerrar la ronda algo tiene que salir. */}
          <button type="button" className="otb-mini" onClick={() => p.alJuegos(visibles.filter(x => n >= minimo(x)).slice(0, 1))}>Ninguno</button>
        </div>
        <div className="otb-grupos">{grupos.map(g => <div key={g.titulo} className="otb-grupo" role="group" aria-label={g.titulo}>
          <b>{g.titulo}</b>
          <div className="otb-minis">{g.ids.map(x => {
            const pocos = n < minimo(x), si = p.juegos.includes(x) && !pocos, unico = si && marcados.length === 1;
            return <button key={x} type="button" aria-pressed={si} disabled={pocos} aria-disabled={unico || undefined} className={"otb-mini" + (si ? " si" : "")} onClick={() => cambiar(x)}>{nombre(x)}{pocos && <small> · mín. {minimo(x)}</small>}</button>;
          })}</div>
        </div>)}</div>
        {marcados.length === 1 && <p className="otb-nota">Tiene que quedar al menos un juego.</p>}
      </section>
    </div>
  );
}
