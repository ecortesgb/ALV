// La mejor respuesta en el celular: primero se escribe la respuesta y luego se vota la mejor (la propia no se puede votar).
import { useEffect, useState } from "react";
import { Panel } from "../../ds";
import { MAX_PISTA } from "../../engine/partida";
import type { MiVista } from "../general/celular";
import { BotonAccion } from "../general/CartaTurno";
import type { Publico } from "../general/texto";
import { Dato, faltanVerdadera, opcionesVerdadera, OpcionesVotar } from "../verdadera/comun";
import { reveladoMejor, RevelacionMejor, temaMejor } from "./comun";

type Mandar = (tipo: "contestar" | "carta" | "pista", datos: Record<string, unknown>) => Promise<boolean>;

export function CelularMejor({ v, mi, mandar }: { v: Publico; mi: MiVista; mandar: Mandar }) {
  const opciones = opcionesVerdadera(v), r = reveladoMejor(v), tema = temaMejor(v);
  // Cada etapa y cada jugador (en Local el teléfono pasa de mano) empiezan limpios.
  const clave = `${v.ronda}-${v.carta?.id ?? ""}-${opciones ? "votar" : "escribir"}-${mi.yo}`;
  const [texto, setTexto] = useState("");
  const [tocada, setTocada] = useState<{ clave: string; i: number } | null>(null);
  useEffect(() => { setTexto(""); setTocada(null); }, [clave]);
  const juega = v.esperados.includes(mi.yo);
  const recibido = v.contestaron.includes(mi.yo);
  const propia = (mi.mio as { propia?: number } | null | undefined)?.propia;
  const mia = tocada?.clave === clave ? tocada.i : typeof mi.miRespuesta === "number" ? mi.miRespuesta : recibido ? -1 : null;
  const faltan = faltanVerdadera(v);

  const escribir = async () => { const t = texto.trim(); if (t && !recibido) await mandar("contestar", { valor: t }); };
  const votar = async (i: number) => { if (mia != null) return; setTocada({ clave, i }); if (!(await mandar("contestar", { valor: i }))) setTocada(null); };

  if (v.pausada && !r) return <Panel className="a-herr"><span className="dsp ol a-t1">En pausa</span><p className="a-suave">El anfitrión detuvo la partida un momento.</p></Panel>;
  return (
    <section className="a-herr cr-zona vd-celular" aria-label="La mejor respuesta">
      <span className="a-kick">{tema ? `${tema.emoji} ${tema.nombre}` : "La mejor respuesta"} · {v.ronda} de {v.totalRondas}</span>
      <Dato v={v} />
      {r ? <RevelacionMejor v={v} r={r} />
        : !opciones ? (
          !juega ? <p className="a-suave">Mira la pantalla.</p>
            : recibido ? <p className="cr-estado" role="status">✓ Tu respuesta está lista · faltan {faltan}</p>
              : <form className="cr-zona" onSubmit={e => { e.preventDefault(); void escribir(); }}>
                <span className="a-kick">Escribe tu mejor respuesta</span>
                <input className="a-input" value={texto} maxLength={MAX_PISTA} onChange={e => setTexto(e.target.value)} placeholder="Tu respuesta" aria-label="Tu respuesta" autoComplete="off" />
                <div className="cr-acciones uno"><BotonAccion tipo="submit" icono="✍️" texto="Enviar" desactivado={!texto.trim()} /></div>
              </form>
        ) : <>
          <span className="a-kick">¿Cuál es la mejor?</span>
          <OpcionesVotar opciones={opciones} propia={propia} mia={mia} alElegir={!juega ? undefined : i => void votar(i)} />
          {mia != null && <p className="cr-estado" role="status">{recibido ? `✓ Voto recibido · faltan ${faltan}` : "Enviado…"}</p>}
        </>}
    </section>
  );
}
