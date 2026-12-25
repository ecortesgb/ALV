// Trivia ALV en el celular: cuatro botones enormes de color y, al revelar, si acertaste. La pregunta va para jugar sin TV.
import { useEffect, useState } from "react";
import { Panel } from "../../ds";
import { Ico } from "../../ds/Ico";
import { Ficha } from "../../pantallas/azotea/Mando";
import { Botonera, FICHAS } from "../general/Botonera";
import type { MiVista } from "../general/celular";
import { RelojTurno } from "../general/RelojTurno";
import { nombreDe, type Publico } from "../general/texto";
import { Castigos, Cuenta, opcionesTrivia, reveladoTrivia, temaTrivia, type ReveladoTrivia } from "./comun";

type Mandar = (tipo: "contestar" | "carta" | "pista", datos: Record<string, unknown>) => Promise<boolean>;

export function CelularTrivia({ v, mi, mandar }: { v: Publico; mi: MiVista; mandar: Mandar }) {
  const clave = `${v.ronda}-${v.carta?.id ?? ""}-${mi.yo}`;
  const [enviado, setEnviado] = useState<{ clave: string; i: number } | null>(null);
  useEffect(() => { setEnviado(null); }, [clave]);
  const r = reveladoTrivia(v), tema = temaTrivia(v), opciones = opcionesTrivia(v);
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
      {r ? <><Resultado v={v} r={r} yo={mi.yo} mia={mia} opciones={opciones} /><Castigos v={v} r={r} /></> : <>
        {juego || mia != null ? <Botonera opciones={opciones} mia={mia} fija alElegir={i => void elegir(i)} /> : <p className="cr-estado">Mira la pantalla: juegas en la siguiente.</p>}
        {/* Un solo renglón: con dos, el conteo quedaba debajo de Herramientas. */}
        {mia != null && !recibido ? <p className="cr-estado" role="status">Enviando…</p> : <Cuenta v={v} />}
      </>}
    </section>
  );
}

/** Tu resultado: si acertaste, cuánto ganaste y cuál era. */
function Resultado({ v, r, yo, mia, opciones }: { v: Publico; r: ReveladoTrivia; yo: string; mia: number | null; opciones: string[] }) {
  const elegi = r.elegidas?.[yo] ?? (mia != null && mia >= 0 ? mia : undefined), bien = r.aciertos.includes(yo), otros = r.aciertos.filter(j => j !== yo).map(j => nombreDe(v, j));
  return (
    <div className={"tr-res " + (bien ? "bien" : "mal")} role="status">
      <strong>{bien ? "¡Acertaste!" : elegi === undefined ? "Sin respuesta" : "Fallaste"}</strong>
      {bien && <b>+{yo === r.primero ? 3 : 2}{yo === r.primero && <small><Ico id="rayo" /> El más rápido</small>}</b>}
      <div className={`tr-op bt4-color ${FICHAS[r.correcta] ?? "x"} bien`}><Ficha b={FICHAS[r.correcta] ?? "x"} /><span>{r.texto}</span><i aria-hidden="true"><Ico id="si" /></i></div>
      {!bien && elegi !== undefined && opciones[elegi] && <p>Elegiste: {opciones[elegi]}</p>}
      <p>{otros.length ? `${bien ? "También acertaron" : "Acertaron"}: ${otros.length > 5 ? `${otros.slice(0, 4).join(", ")} y ${otros.length - 4} más` : otros.join(", ")}` : bien ? "Nadie más acertó" : "Nadie acertó esta vez"}</p>
    </div>
  );
}
