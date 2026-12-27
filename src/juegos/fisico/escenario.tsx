// Juegos físicos en la pantalla que todos ven: lo de la ronda enorme al centro, el cronómetro o la herramienta a su lado, los
// personajes abajo con sus puntos y los botones del mando a la vista (flujo.ts). Sin `enviar` (una TV que solo mira) no hay botones.
import { useEffect, useRef, useState } from "react";
import { usePantallaMando } from "../../app/pantallaMando";
import { colorDe, varsColor } from "../../app/colorJugador";
import type { HerramientaFisico } from "../../engine/partida";
import { BotonMando, PistaMando } from "../../pantallas/azotea/Mando";
import { Caja, ElegirAmbiente, ElegirHerramienta } from "../../pantallas/Herramientas";
import { CentroAjustado, FilaMesa, usePaso } from "../../pantallas/FilaMesa";
import { ArteCfg } from "../../pantallas/TarjetasConfig";
import type { Miembro } from "../../servicios/enlace";
import { esFinalDeJuego } from "../general/Copas";
import { desenlace, nombreDe, type Publico } from "../general/texto";
import { AvisoCastigo } from "./AvisoCastigo";
import { flujoFisico, segundoVista } from "./flujo";
import { HERR_FISICO, ResultadoHerramienta, quedaCrono, selFisico } from "./herramientas";
import { CartaRisa, RelojCiego, TablaReloj, risaDeVista } from "./risa";
import "./escenario.css";

type Ventana = { que: "herramientas" } | { que: "jugador"; id: string } | null;
/** Cuánto se ve el resultado antes de pasar solo a la siguiente ronda. */
const PASA_SOLO = 4500;

/** Los botones de este momento (flujo.ts) y cómo mandarlos, uno a la vez. Los usan la pantalla y el celular de quien conduce. */
export function useFlujo(v: Publico, enviar?: (valor: unknown) => Promise<boolean>) {
  const [, tic] = useState(0), ocupado = useRef(false), corre = selFisico(v).herr?.tipo === "cronometro" && v.fase === "contestando" && !v.pausada;
  useEffect(() => { if (!corre) return; const t = setInterval(() => tic(n => n + 1), 400); return () => clearInterval(t); }, [corre]);
  const manda = async (l: unknown[]) => { if (!enviar || ocupado.current) return; ocupado.current = true; try { for (const x of l) if (!(await enviar(x))) break; } finally { ocupado.current = false; } };
  return { pasos: enviar && !v.pausada ? flujoFisico(v, quedaCrono(v)) : [], manda };
}

export function EscenarioFisico({ v, miembros, yo, mio, enviar, siguiente, cambiar }: {
  v: Publico; miembros: Miembro[]; yo?: string; mio?: { secreto?: string; respuesta?: string };
  enviar?: (valor: unknown) => Promise<boolean>; siguiente?: () => void; /** Otra herramienta para elegir a quién le toca. */ cambiar?: (h: string) => void;
}) {
  const s = selFisico(v), r = risaDeVista(v), jugando = v.fase === "contestando" && !v.pausada, ids = v.jugadores.map(j => j.id);
  const [ventana, setVentana] = useState<Ventana>(null), celulares = usePantallaMando().celulares, { pasos, manda } = useFlujo(v, enviar);
  useEffect(() => setVentana(null), [v.ronda, v.fase, v.pausada]);
  const pasa = !!siguiente && v.fase === "revelada" && !v.pausada && !s.castigo && !esFinalDeJuego(v), pasar = useRef(siguiente); pasar.current = siguiente;
  useEffect(() => { if (!pasa) return; const t = setTimeout(() => pasar.current?.(), PASA_SOLO); return () => clearTimeout(t); }, [pasa, v.ronda]);
  const y = (...l: unknown[]) => () => { setVentana(null); void manda(l); };

  // Después de presentar a quien le toca, todos quedan a la vista: a cualquiera se le dan puntos.
  const p = usePaso(v), paso = p.paso === "pregunta" ? "todos" : p.paso, solo = paso !== "todos";
  const turno = r?.turno ? v.turnoDe : undefined, otro = r?.turno?.segundo ? segundoVista(v) : undefined, d = v.fase === "revelada" ? desenlace(v) : null;
  const cas = s.castigo?.estado === "pregunta" ? s.castigo : null;
  const chip = (id: string, rol: string) => <span key={id} className="ff-chip" style={varsColor(colorDe(id, ids))}><small>{rol}</small><b>{nombreDe(v, id)}</b></span>;
  return (
    <div className={`ms ms-tv ms-fila ff ${paso}`}>
      <div className="ff-quien">
        {turno ? <>{chip(turno, r!.turno!.rol)}{otro && chip(otro, r!.turno!.segundo!)}</> : <span className="ff-chip"><b>Juegan todos</b></span>}
        {r?.puntos[0] && <span className="ff-gana">{r.puntos[0]}</span>}
      </div>
      <AvisoCastigo v={v} />
      {!solo && <CentroAjustado key={`c${v.ronda}`}>
        <div className={"ff-centro" + (r?.muestra === "reloj" ? " de-reloj" : "") + (s.herr ? " con-herr" : "") + (d ? " res" : "")}>
          {d ? <div className="ff-res" key="res"><b>{d.titular}</b>{d.detalle && <p>{d.detalle}</p>}</div>
            : r ? <CartaRisa v={v} r={r} mio={mio} grande /> : <div className="fi-reto grande" key={v.carta?.id ?? "sin"}><span className="fi-kick">Reto</span><b className="fi-reto-t">{v.carta?.texto ?? "Inventen el reto de esta ronda"}</b>{v.carta?.tipo && <p>{v.carta.tipo}</p>}</div>}
          {r?.muestra === "reloj" && <TablaReloj v={v} grande />}
          {r?.muestra === "reloj" && jugando && enviar && yo && !celulares.includes(yo) && <RelojCiego v={v} yo={yo} mandar={(_, x) => enviar(x.valor)} />}
          {!d && <ResultadoHerramienta v={v} miembros={miembros} grande />}
        </div>
      </CentroAjustado>}
      {enviar && jugando && !solo && <div className="ff-ctrl" role="group" aria-label="Controles de la ronda">
        {cas ? cas.jugador === yo
          ? <><BotonMando b="x" grande onClick={y({ consiento: true })}>Acepto el castigo</BotonMando><BotonMando b="o" onClick={y({ consiento: false })}>Otro sin contacto</BotonMando></>
          : <BotonMando b="c" onClick={y({ castigo: cas.jugador, sinContacto: true })}>Cambiar a uno sin contacto</BotonMando>
          : pasos.map(p => <BotonMando key={p.b} b={p.b} grande={p.b === "x"} onClick={() => void manda(p.manda)}>{p.texto}</BotonMando>)}
        {!cas && <PistaMando b="l1" onClick={() => setVentana({ que: "herramientas" })}>Herramientas</PistaMando>}
      </div>}
      <FilaMesa v={v} miembros={miembros} paso={paso} turno={p.turno} alElegir={enviar && jugando && !cas ? id => setVentana({ que: "jugador", id }) : undefined} />
      {ventana?.que === "herramientas" && <Caja titulo="Herramientas" alCerrar={() => setVentana(null)}>
        {cambiar && v.herramienta && <><h3 className="ff-sub">A quién le toca</h3><ElegirHerramienta v={v} alMover={() => setVentana(null)} alElegir={h => { setVentana(null); cambiar(h); }} /><h3 className="ff-sub">Para el reto</h3></>}
        <div className="ff-tools">
          {(["ruleta", "dados", "carta", "orden", "palabra", "pregunta"] as HerramientaFisico[]).map(t => <button key={t} type="button" onClick={y({ herramienta: t })}><ArteCfg nombre={HERR_FISICO[t].icono} /><b>{HERR_FISICO[t].nombre}</b></button>)}
          {[...new Set([r ? Math.max(5, r.segundos) : 30, 30, 60, 120])].slice(0, 3).map(t => <button key={t} type="button" onClick={y({ herramienta: "cronometro", segundos: t })}><ArteCfg nombre="herr-tiempo" /><b>{t < 60 ? `${t} s` : `${t / 60} min`}</b></button>)}
        </div>
        <h3 className="ff-sub">El fondo</h3><ElegirAmbiente />
      </Caja>}
      {ventana?.que === "jugador" && <Caja titulo={nombreDe(v, ventana.id)} color={varsColor(colorDe(ventana.id, ids))} alCerrar={() => setVentana(null)}>
        <div className="ff-pts">
          <BotonMando b="x" grande onClick={y({ puntos: { jugador: ventana.id, delta: 1 } })}>+1 punto</BotonMando>
          <BotonMando b="c" onClick={y({ puntos: { jugador: ventana.id, delta: 2 } })}>+2 puntos</BotonMando>
          {r && <BotonMando b="t" onClick={y({ castigo: ventana.id })}>Castigo</BotonMando>}
          <button type="button" className="mn-b" onClick={y({ puntos: { jugador: ventana.id, delta: 3 } })}><b>+3 puntos</b></button>
          <button type="button" className="mn-b" onClick={y({ puntos: { jugador: ventana.id, delta: -1 } })}><b>−1 punto</b></button>
          {(() => { const g = v.grupos?.find(x => x.jugadores.includes(ventana.id)); return g && g.jugadores.length > 1 ? <button type="button" className="mn-b" onClick={y(...g.jugadores.map(jugador => ({ puntos: { jugador, delta: 1 } })))}><b>+1 a todo {g.nombre}</b></button> : null; })()}
        </div>
      </Caja>}
    </div>
  );
}
