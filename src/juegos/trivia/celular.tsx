// Trivia ALV en el celular: la pregunta con sus cuatro respuestas, para jugar también sin TV.
import { useEffect, useState } from "react";
import { Panel } from "../../ds";
import type { MiVista } from "../general/celular";
import { RelojTurno } from "../general/RelojTurno";
import type { Publico } from "../general/texto";
import { Aciertos, Castigos, Opciones, opcionesTrivia, reveladoTrivia, temaTrivia } from "./comun";

type Mandar = (tipo: "contestar" | "carta" | "pista", datos: Record<string, unknown>) => Promise<boolean>;

export function CelularTrivia({ v, mi, mandar }: { v: Publico; mi: MiVista; mandar: Mandar }) {
  const clave = `${v.ronda}-${v.carta?.id ?? ""}-${mi.yo}`;
  const [enviado, setEnviado] = useState<{ clave: string; i: number } | null>(null);
  useEffect(() => { setEnviado(null); }, [clave]);
  const r = reveladoTrivia(v), tema = temaTrivia(v);
  const juego = v.esperados.includes(mi.yo);
  const recibido = v.contestaron.includes(mi.yo);
  const tocada = enviado?.clave === clave ? enviado.i : null;
  const mia = tocada ?? (typeof mi.miRespuesta === "number" ? mi.miRespuesta : recibido ? -1 : null);
  const elegir = async (i: number) => { if (mia != null) return; setEnviado({ clave, i }); if (!(await mandar("contestar", { valor: i }))) setEnviado(null); };

  if (v.pausada && !r) return <Panel className="a-herr"><span className="dsp ol a-t1">En pausa</span><p className="a-suave">El anfitrión detuvo la partida un momento.</p></Panel>;
  return (
    <section className="a-herr cr-zona tr-celular" aria-label="Trivia">
      <div className="tr-arriba"><span className="a-kick">{tema ? `${tema.emoji} ${tema.nombre}` : "Trivia"} · {v.ronda} de {v.totalRondas}</span><RelojTurno v={v} size="2.6em" /></div>
      {/* Con castigos (última pregunta) la pregunta se quita para que quepan. */}
      {!r?.castigos && <p className="tr-pregunta">{v.carta?.texto ?? "Sin preguntas para estos temas"}</p>}
      {/* Al revelar solo queda la correcta: así el resultado y las reacciones caben sin bajar. */}
      {r ? <div className="tr-opciones"><div className={"tr-op n" + r.correcta + " bien"}><i aria-hidden="true">✓</i><span>{r.texto}</span></div></div>
        : <Opciones opciones={opcionesTrivia(v)} mia={mia} alElegir={!juego ? undefined : i => void elegir(i)} />}
      {r ? <><Aciertos v={v} r={r} /><Castigos v={v} r={r} /></>
        : mia != null && <p className="cr-estado" role="status">{recibido ? "✓ Respuesta recibida" : "Enviado…"}</p>}
    </section>
  );
}
