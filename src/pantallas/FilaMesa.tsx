// Fila de personajes 3D de la TV durante los juegos de mesa (Personajes vivos, 22 dic 2026): cada quien con su color,
// nombre y puntos; da un paso al frente en su turno, saluda al contestar y festeja o se lamenta al revelar. Todo sale de
// la vista pública. La vida de cada figura la decide la TV para esta fila y no sale a la red.
import { Ico } from "../ds/Ico";
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { colorDe, varsColor } from "../app/colorJugador";
import { Escena3D, enEscena, type EnEscena } from "../app/figura3d";
import { emitirVidaEscena } from "../app/vidaPerfil";
import { useVidaVarios } from "../app/vidaVarios";
import type { FiguraV2 } from "../content/personaje";
import type { Publico } from "../juegos/general/texto";
import { momentosFisico } from "../juegos/fisico/escenaFisicoDatos";
import { selFisico } from "../juegos/fisico/herramientas";
import { NombreJugador } from "./comun";
import { GestoFicha } from "./GestoFicha";
import { escalaAjuste, estadoDe, momentosMesa, ordenFila, reaccionesRonda, turnoDe } from "./mesaEstado";

export interface MiembroFila { id: string; figura?: FiguraV2 | null }

const INSIGNIA = { festeja: "confeti", lamenta: "triste", turno: "estrella", listo: "si", pensando: "pensar", fuera: "no", "": "" } as const;

export function FilaMesa({ v, miembros, alElegir }: { v: Publico; miembros: MiembroFila[]; /** Cada personaje es un botón (dar puntos en los juegos físicos). */ alElegir?: (id: string) => void }) {
  const todos = v.jugadores.map(j => j.id);
  const { ids, grupos } = ordenFila(v);
  const figuraDe = (id: string) => miembros.find(m => m.id === id)?.figura ?? null;
  // En los físicos los puntos llegan a media ronda: se festejan al momento.
  const fisico = v.motor === "fisico", reac = reaccionesRonda(v);
  if (fisico && v.fase === "contestando") for (const [id, delta] of Object.entries(selFisico(v).deltas)) if (delta) reac[id] = { tipo: delta > 0 ? "festeja" : "lamenta", delta };
  const figuras: EnEscena[] = ids.map((id, i) => ({ ...enEscena(id, figuraDe(id)), color: colorDe(id, todos)?.base, columna: i }));
  // Lo que ya había pasado cuando se abrió la TV (recargar a media ronda) no se vuelve a festejar ni a saludar.
  const mom = fisico ? momentosFisico(v) : momentosMesa(v, reac);
  const viejos = useRef<Set<string> | null>(null);
  if (viejos.current === null) viejos.current = new Set(mom.map(m => `${m.id}:${m.cual}:${m.n}`));
  const momentos = mom.filter(m => !viejos.current!.has(`${m.id}:${m.cual}:${m.n}`));
  useVidaVarios({ activo: true, contexto: "mesa", jugadores: ids.map(id => ({ id, figura: figuraDe(id) })), emitir: emitirVidaEscena });
  return (
    <section className={"mf" + (ids.length > 5 ? " muchos" : "") + (grupos.length ? " con-grupos" : "")} style={{ "--lugares": ids.length } as CSSProperties} aria-label="Jugadores">
      {grupos.length > 0 && (
        <div className="mf-grupos">
          {grupos.map(g => (
            <header key={g.titulo + g.desde} className="mf-grupo" style={{ gridColumn: `${g.desde + 1} / ${g.hasta + 2}` }}>
              <b>{g.titulo}</b><span>{g.puntos}</span>
            </header>
          ))}
        </div>
      )}
      <div className="mf-esc">
        <div className="mf-cols" aria-hidden="true">
          {ids.map(id => <div key={id} className="mf-col" style={varsColor(colorDe(id, todos))} />)}
        </div>
        <Escena3D modo="sala" figuras={figuras} columnas={ids.length} momentos={momentos} frente={turnoDe(v)} vida="mesa" className="mf-3d" />
        <ul className="mf-rot">
          {ids.map(id => {
            const estado = estadoDe(v, id, reac), r = reac[id];
            const nombre = v.jugadores.find(j => j.id === id)?.nombre ?? "";
            return (
              <li key={id} className={"mf-j" + (estado ? " " + estado : "")} style={varsColor(colorDe(id, todos))} aria-label={`${nombre}: ${v.puntos[id] ?? 0} puntos`}>
                {alElegir && <button type="button" className="mf-toca" aria-label={`Puntos de ${nombre}`} onClick={() => alElegir(id)} />}
                <span className="mf-arriba">
                  {INSIGNIA[estado] !== "" && <span key={estado + v.ronda} className="ms-insignia" aria-hidden="true"><Ico id={INSIGNIA[estado]} color /></span>}
                  {r && r.delta !== 0 && <span className={"ms-delta" + (r.delta < 0 ? " menos" : "")} aria-hidden="true">{r.delta > 0 ? "+" : "−"}{Math.abs(r.delta)}</span>}
                  <GestoFicha id={id} />
                </span>
                <span className="mf-nom"><NombreJugador nombre={nombre} figura={figuraDe(id)} /></span>
                <b className="mf-pts">{v.puntos[id] ?? 0}{(v.cartasEnMano[id] ?? 0) > 0 && <small title="Comodines"><Ico id="rayo" />{v.cartasEnMano[id]}</small>}</b>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** Lo del juego, arriba de la fila: si no cabe (mucho texto, 8 opciones), se encoge lo justo en vez de bajar sobre los
 *  nombres. Se mide con lo que ocupa sin encoger, así que encoger no vuelve a disparar la medida. */
export function CentroAjustado({ children }: { children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null), dentro = useRef<HTMLDivElement>(null);
  const [esc, setEsc] = useState(1);
  useLayoutEffect(() => {
    const c = caja.current, d = dentro.current;
    if (!c || !d || typeof ResizeObserver === "undefined") return;
    const medir = () => setEsc(escalaAjuste(c.clientHeight, d.scrollHeight));
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(c); ro.observe(d);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="ms-centro" ref={caja}>
      <div className="ms-ajuste" ref={dentro} style={esc < 1 ? { transform: `scale(${esc.toFixed(3)})` } : undefined}>{children}</div>
    </div>
  );
}
