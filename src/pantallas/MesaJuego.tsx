// La mesa de la partida (Elías, 24 nov): la tarjeta y la herramienta al centro, los personajes a los lados en sus fichas.
// Por equipos, parejas o bandos, cada grupo va de un lado con su nombre y sus puntos. Las fichas reaccionan con lo que
// pasa en la ronda (solo con la vista pública): brillan cuando es su turno, piensan mientras faltan, saltan al contestar,
// festejan si sumaron al revelar y se lamentan si no. La usan el celular (modo celulares) y la TV.
import { Ico } from "../ds/Ico";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { colorDe } from "../app/colorJugador";
import type { FiguraV2 } from "../content/personaje";
import type { Publico } from "../juegos/general/texto";
import { BotonesTv } from "../juegos/general/BotonesTv";
import { quienContesta } from "../juegos/general/contestaMando";
import { FichaJugador } from "./lobby/Ficha";
import { RuedaFigura, type MandoRueda } from "./gestos/RuedaFigura";
import { conTurnoTv, estadoDe, reaccionesRonda, turnoDe } from "./mesaEstado";
import { GestoFicha } from "./GestoFicha";
import { CentroAjustado, FilaMesa, INSIGNIA, usePaso } from "./FilaMesa";
import "./mesa.css";

export { turnoDe };
export interface MiembroMesa { id: string; figura?: FiguraV2 | null }

/** Reparte a los jugadores en dos lados: por grupo (pares a la izquierda, nones a la derecha) o alternando. */
export function lados(v: Publico): { izq: { titulo?: string; puntos?: number; ids: string[] }[]; der: { titulo?: string; puntos?: number; ids: string[] }[] } {
  const ids = v.jugadores.map(j => j.id);
  if (v.grupos?.length) {
    const gs = [...v.grupos].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })).map(g => ({ titulo: g.nombre, puntos: g.puntos, ids: g.jugadores }));
    return { izq: gs.filter((_, i) => i % 2 === 0), der: gs.filter((_, i) => i % 2 === 1) };
  }
  return { izq: [{ ids: ids.filter((_, i) => i % 2 === 0) }], der: [{ ids: ids.filter((_, i) => i % 2 === 1) }] };
}

/** Mientras gira la herramienta o la cámara enfoca a alguien no hay nada encima de los personajes. */
function MesaTv({ v, miembros, children }: { v: Publico; miembros: MiembroMesa[]; children: ReactNode }) {
  const p = usePaso(v);
  // La pantalla de turno (TurnoTv.tsx) se acomoda sola alrededor de los personajes.
  if (conTurnoTv(v)) return (
    <div className={`ms ms-tv ms-fila ${p.paso}`}>
      <FilaMesa v={v} miembros={miembros} {...p} />
      {p.paso === "gira" ? <p className="tn-titulo tn-arriba">¿A quién le toca?</p> : p.paso !== "foco" && children}
    </div>
  );
  return (
    <div className={`ms ms-tv ms-fila ${p.paso}`}>
      <FilaMesa v={v} miembros={miembros} {...p} />
      {p.paso !== "gira" && p.paso !== "foco" && <><CentroAjustado key={`c${v.ronda}`}>{children}</CentroAjustado>
        {/* Abajo al centro, sobre la mesa: las caras quedan libres. Lo que ya va enorme en medio no se repite. */}
        {!["votacion", "trivia"].includes(v.motor) && !["elegir", "fuente"].includes(v.verdadReto?.etapa ?? "") && <BotonesTv v={v} quien={v.motor === "confesion" ? v.esperados.find(j => !v.contestaron.includes(j)) : quienContesta(v)} chicas />}</>}
    </div>
  );
}

export function MesaJuego({ v, miembros, yo, modo, children }: { v: Publico; miembros: MiembroMesa[]; yo?: string; modo: "tv" | "celular"; children: ReactNode }) {
  const rueda = useRef<MandoRueda>(null);
  const ids = v.jugadores.map(j => j.id);
  const reac = reaccionesRonda(v);
  const anchaPantalla = typeof matchMedia !== "undefined" && matchMedia("(min-width: 900px)").matches;
  const t = modo === "tv" ? (v.jugadores.length > 6 ? 84 : 104) : anchaPantalla ? (v.jugadores.length > 6 ? 56 : 66) : v.jugadores.length > 6 ? 44 : 52;

  const ficha = (id: string) => {
    const nombre = v.jugadores.find(j => j.id === id)?.nombre ?? "";
    const r = reac[id];
    const estado = estadoDe(v, id, reac);
    const insignia = INSIGNIA[estado];
    return (
      <li key={id} className={"ms-ficha" + (estado ? " " + estado : "") + (id === yo ? " yo" : "")} style={{ "--ms-t": `${t}px` } as CSSProperties} aria-label={`${nombre}: ${v.puntos[id] ?? 0} puntos`}>
        <span className="ms-cuerpo" key={`${id}-${estado}-${v.ronda}`}>
          {modo === "celular" && id === yo && <button type="button" className="ms-toca" data-gestos="" aria-label="Gestos de tu figura" onClick={e => rueda.current?.abrir(e.clientX, e.clientY)} />}
          <FichaJugador id={id} figura={miembros.find(m => m.id === id)?.figura} nombre={nombre} color={colorDe(id, ids)} tamano={t} soloCara />
          {insignia && <span className="ms-insignia" aria-hidden="true"><Ico id={insignia} color /></span>}
          <GestoFicha id={id} />
          {r && r.delta !== 0 && <span className={"ms-delta" + (r.delta < 0 ? " menos" : "")} aria-hidden="true">{r.delta > 0 ? "+" : "−"}{Math.abs(r.delta)}</span>}
        </span>
        <span className="ms-nom">{nombre}</span>
        <b className="ms-pts">{v.puntos[id] ?? 0}{(v.cartasEnMano[id] ?? 0) > 0 && <small className="ms-cartas" title="Comodines"><Ico id="rayo" />{v.cartasEnMano[id]}</small>}</b>
      </li>
    );
  };
  const lado = (gs: ReturnType<typeof lados>["izq"], cual: "izq" | "der") => (
    <aside className={"ms-lado " + cual}>
      {gs.map((g, i) => (
        <section key={i} className={"ms-grupo" + (g.titulo ? " titulado" : "")}>
          {g.titulo && <header className="ms-grupo-cab"><b>{g.titulo}</b><span>{g.puntos ?? 0}</span></header>}
          <ul>{g.ids.map(ficha)}</ul>
        </section>
      ))}
    </aside>
  );
  // TV (Personajes vivos, 22 dic): el juego arriba y la fila de personajes 3D abajo, en lugar de las caras de los lados.
  // Físico trae su propia fila.
  if (modo === "tv" && v.motor === "fisico") return <>{children}</>;
  if (modo === "tv") return <MesaTv v={v} miembros={miembros}>{children}</MesaTv>;
  // Pantalla de turno en el celular: todos en una fila arriba, con quien juega marcado, y la carta a todo lo ancho.
  if (conTurnoTv(v)) return (
    <div className="ms-turno">
      <ul className={"ms-tira" + (ids.length > 7 ? " muchos" : "")} aria-label="Jugadores">{ids.map(id => {
        const nombre = v.jugadores.find(j => j.id === id)?.nombre ?? "", est = estadoDe(v, id, reac);
        return <li key={id} className={(turnoDe(v).includes(id) ? "turno" : "") + (id === yo ? " yo" : "")} aria-label={`${nombre}: ${v.puntos[id] ?? 0} puntos`}>
          <FichaJugador id={id} figura={miembros.find(m => m.id === id)?.figura} nombre={nombre} color={colorDe(id, ids)} tamano={ids.length > 7 ? 34 : 46} soloCara />
          {est === "listo" && <span className="ms-insignia" aria-hidden="true"><Ico id="si" color /></span>}
          <span className="ms-nom">{nombre}</span><b className="ms-pts">{v.puntos[id] ?? 0}</b>
        </li>;
      })}</ul>
      {children}
    </div>
  );
  const l = lados(v);
  return (
    <div className={`ms ms-${modo}`}>
      {lado(l.izq, "izq")}
      <div className="ms-centro" key={`c${v.ronda}`}>{children}</div>
      {modo === "celular" && yo && miembros.some(m => m.id === yo) && <RuedaFigura ref={rueda} jugador={yo} figura={miembros.find(m => m.id === yo)?.figura} />}
      {lado(l.der, "der")}
    </div>
  );
}
