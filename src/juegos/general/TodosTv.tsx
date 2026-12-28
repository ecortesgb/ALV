// La pantalla de la TV cuando contestan todos (Elías, 27 dic 2026): la pregunta enorme arriba y la gente completa abajo, con
// palomita quien ya contestó. Al revelar, si ganó una sola persona pasa al frente y el resultado va a su lado.
// Recibe SOLO la vista pública.
import type { CSSProperties, ReactNode } from "react";
import { CentroAjustado } from "../../pantallas/FilaMesa";
import { planoDe } from "../../pantallas/mesaEstado";
import { Ficha } from "../../pantallas/azotea/Mando";
import { Aciertos, Castigos, Opciones, opcionesTrivia, reveladoTrivia, temaTrivia } from "../trivia/comun";
import { opcionesVerdadera, OpcionesVotar, reveladoVerdadera, Revelacion, temaVerdadera } from "../verdadera/comun";
import { reveladoMejor, RevelacionMejor, temaMejor } from "../mejor/comun";
import { etiquetasDe, selloDe } from "./CartaTurno";
import { columnasVotos } from "./GraficaVotos";
import { RelojTurno } from "./RelojTurno";
import { tamanoTexto } from "./TurnoTv";
import { desenlace, instruccion, nombreDe, type Publico } from "./texto";
import "./todosTv.css";

const Texto = ({ t, k = 1 }: { t: string; k?: number }) => <p className="td-texto" style={{ "--f": (tamanoTexto(t) * k).toFixed(2) } as CSSProperties}>{t}</p>;

function contenido(v: Publico, lado: boolean): { sello: string; aviso?: string; cuerpo: ReactNode } {
  const rev = v.fase === "revelada", texto = v.carta?.texto ?? "Sin carta para este nivel", d = rev ? desenlace(v) : null;
  const fin = d && <><p className="td-fin">{d.titular}</p>{d.detalle && <p className="td-detalle">{d.detalle}</p>}</>;
  if ((v.revelado as { saltada?: boolean } | undefined)?.saltada && rev) return { sello: "Resultado", cuerpo: fin };
  switch (v.motor) {
    case "trivia": {
      const r = reveladoTrivia(v);
      return { sello: temaTrivia(v)?.nombre ?? "Trivia", cuerpo: <><Texto t={texto} k={.62} /><Opciones v={v} opciones={opcionesTrivia(v)} correcta={r?.correcta} elegidas={r?.elegidas} />{r && <><Aciertos v={v} r={r} /><Castigos v={v} r={r} /></>}</> };
    }
    case "verdadera": case "mejor": {
      const ver = v.motor === "verdadera", ops = opcionesVerdadera(v), r = ver ? reveladoVerdadera(v) : null, m = ver ? null : reveladoMejor(v);
      return { sello: (ver ? temaVerdadera(v) : temaMejor(v))?.nombre ?? "Pregunta",
        aviso: rev ? undefined : ops ? (ver ? "¿Cuál es la verdadera? Voten en su celular" : "¿Cuál es la mejor? Voten en su celular") : ver ? "Inventen una respuesta falsa en su celular" : "Escriban su respuesta en su celular",
        cuerpo: <><Texto t={texto} k={ops || r || m ? .55 : 1} />{r ? <Revelacion v={v} r={r} /> : m ? <RevelacionMejor v={v} r={m} /> : ops && <OpcionesVotar opciones={ops} />}</> };
    }
    case "votacion": {
      const c = (v.revelado as { cuenta?: { a: number; b: number }; mayoria?: string } | undefined);
      return { sello: "¿Qué prefieres?", aviso: rev ? undefined : "Elijan en secreto", cuerpo: <><div className="td-ab">{(["a", "b"] as const).map(x => {
        const t = (x === "a" ? v.carta?.texto : v.carta?.opcionB) ?? "";
        return <div key={x} className={x + (rev && c?.mayoria ? (c.mayoria === x ? " gana" : " pierde") : "")}><Ficha b={x === "a" ? "x" : "c"} /><Texto t={t} k={.72} />{rev && c?.cuenta && <b>{c.cuenta[x]}</b>}</div>;
      })}</div>{!c?.cuenta && d?.detalle && <p className="td-detalle">{d.detalle}</p>}</> };
    }
    case "senalar": {
      if (!rev) break;
      const cols = columnasVotos(v).filter(c => c.votos).sort((a, b) => b.votos - a.votos).slice(0, lado ? 5 : 3);
      return { sello: "La mesa señaló a", cuerpo: <><p className="td-fin">{d!.titular}</p><Texto t={texto} k={.4} />
        <ul className="td-votos">{cols.map(c => <li key={c.id} className={c.gana ? "gana" : ""} style={{ "--va": c.alto } as CSSProperties}><b>{c.nombre}</b>{!v.votoSecreto && <small>{c.quienes.join(", ")}</small>}<i>{c.votos}</i></li>)}</ul></> };
    }
    case "pareja": {
      const textos = (v.seleccion?.textos ?? {}) as Record<string, string>;
      if (!rev && v.pareja) return { sello: "¿Coinciden?", aviso: instruccion(v), cuerpo: <ul className="td-parejas">{v.pareja.parejas.map(p => <li key={p[0]}>{p.map(id => <span key={id}><small>{nombreDe(v, id)}</small>{String(textos[id] ?? "")}</span>)}</li>)}</ul> };
    }
  }
  if (rev) return { sello: "Resultado", cuerpo: <>{fin}{v.carta && <Texto t={texto} k={.4} />}</> };
  return { sello: selloDe(v).sello, aviso: v.motor === "confesion" ? "Contesten en secreto" : instruccion(v), cuerpo: <><Texto t={texto} />{v.motor === "competencia" && v.carta?.tipo && <p className="td-detalle">{v.carta.tipo}</p>}
    {v.motor === "confesion" && <div className="td-si-no"><span><Ficha b="x" />Sí lo he hecho</span><span><Ficha b="c" />Nunca</span></div>}</> };
}

export function TodosTv({ v }: { v: Publico }) {
  const lado = planoDe(v, "pregunta") === "reto", { sello, aviso, cuerpo } = contenido(v, lado), et = etiquetasDe(v.carta?.id);
  return <div className="tn">
    {!v.reloj && <div className="tn-reloj"><RelojTurno v={v} size="14.4vh" /></div>}
    <article className={`tn-carta td ${selloDe(v).tono} m-${v.motor}` + (lado ? " lado" : "")} key={`${v.ronda}-${v.fase}`}>
      <header><b>{sello}</b>{aviso && <span>{aviso}</span>}{et?.trago && <span>Cada quien elige qué tomar</span>}{et?.contacto && <span>Solo con consentimiento</span>}</header>
      <CentroAjustado key={`${v.ronda}-${v.fase}-${v.seleccion?.opciones ? 1 : 0}`}><div className="td-cuerpo">{cuerpo}</div></CentroAjustado>
    </article>
  </div>;
}
