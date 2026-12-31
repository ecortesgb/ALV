// La pantalla de turno en la TV (Elías, 27 dic 2026): los personajes son los protagonistas (FilaMesa.tsx los para donde va cada
// momento) y aquí va lo que se lee a 4 m: el reto o la palabra, el reloj, los comodines que sirven y el resultado.
// Recibe SOLO la vista pública. Se acomoda sobre toda la pantalla, en el espacio que dejan libre los personajes.
import { type CSSProperties } from "react";
import { arteComodin } from "../../app/portadas";
import { Ico } from "../../ds/Ico";
import { NIVELES_EJE } from "../../content/catalogo";
import { palabraSecreta, planoDe, reaccionesRonda } from "../../pantallas/mesaEstado";
import { BotonesTv } from "./BotonesTv";
import { etiquetasDe, selloDe } from "./CartaTurno";
import { quienContesta } from "./contestaMando";
import { RelojTurno } from "./RelojTurno";
import { desenlace, instruccion, nombreDe, type Publico } from "./texto";
import "./turnoTv.css";

/** El texto llena su carta: el tamaño (en % del alto) sale de su largo y de su palabra más larga. */
export const tamanoTexto = (t: string) => Math.min(13, Math.sqrt(4900 / Math.max(1, t.length)), 180 / Math.max(1, ...t.split(/\s+/).map(p => p.length)));

export function TurnoTv({ v }: { v: Publico }) {
  const vr = v.verdadReto, plano = planoDe(v, "pregunta"), hace = vr?.responde ?? v.turnoDe ?? "";
  const reloj = !v.reloj && <div className="tn-reloj"><RelojTurno v={v} size="14.4vh" /></div>;
  if (v.fase === "revelada") {
    const d = desenlace(v), gana = reaccionesRonda(v)[hace]?.delta ?? 0;
    return <div className="tn">
      {gana !== 0 && <span className={"tn-gana" + (gana < 0 ? " menos" : "")} key={v.ronda}>{gana > 0 ? "+" : "−"}{Math.abs(gana)}</span>}
      <p className="tn-titulo tn-abajo">{d.titular}{d.detalle && !(gana > 0 && /^\+\d+ puntos?$/.test(d.detalle)) && <small>{d.detalle}</small>}</p>
    </div>;
  }
  if (plano === "duelo") {
    const reto = vr!.eleccion === "reto";
    return <div className="tn">{reloj}<div className="tn-medio">
      <p className="tn-titulo">{vr!.etapa === "elegir" ? "¿Verdad o reto?" : reto ? "¿Quién pone el reto?" : "¿Quién pregunta?"}</p>
      <BotonesTv v={v} quien={quienContesta(v)} chicas />
    </div></div>;
  }
  if (plano === "reto") {
    const reto = vr?.eleccion === "reto", voz = vr?.fuente === "voz", et = voz ? null : etiquetasDe(v.carta?.id);
    const texto = voz ? `${nombreDe(v, vr?.pregunta)} lo dice en voz alta` : v.carta?.texto ?? "";
    const nivel = et?.eje ? NIVELES_EJE[et.eje][Math.min(3, Math.max(1, et.nivel)) as 1 | 2 | 3] : "";
    const s = selloDe(v), otro = vr ? undefined : (v.motor === "botella" ? v.seleccion?.pregunta : v.motor === "dados" ? v.seleccion?.a : undefined) as string | undefined;
    const caminos = v.efectos?.caminos, cartas = (v.sugeridos ?? []).map(id => arteComodin(id)).filter((x): x is string => !!x);
    return <div className="tn">{reloj}
      <article className={"tn-carta " + (vr ? (reto ? "reto" : "verdad") : s.tono)} key={`${v.ronda}-${v.carta?.id ?? "voz"}`}>
        <header><b>{vr ? (reto ? "Reto" : "Verdad") + (v.efectos ? "" : reto ? " · +2" : " · +1") : s.sello}</b>{otro && otro !== hace && <span>{v.motor === "botella" ? "Pregunta" : "Con"} {nombreDe(v, otro)}</span>}{nivel && <span>{nivel}</span>}{et?.trago && <span><Ico id="vaso" /> Cada quien elige qué tomar</span>}{et?.contacto && <span>Solo con consentimiento</span>}</header>
        <p style={{ "--f": tamanoTexto(texto).toFixed(2) } as CSSProperties}>{texto}</p>
      </article>
      <div className="tn-franja">
        {!!v.sugeridos?.length && !caminos && <div className="tn-sug">{cartas.map(x => <img key={x} src={x} alt="" decoding="async" />)}
          <p>{nombreDe(v, hace)} puede usar una táctica<small>La usa desde su celular</small></p></div>}
        <BotonesTv v={v} quien={quienContesta(v)} chicas />
      </div>
    </div>;
  }
  return <div className="tn">{reloj}<p className="tn-titulo tn-abajo">{palabraSecreta(v) ? (v.juegoId === "prohibida" ? "¿Qué está describiendo?" : "¿Qué está actuando?") : instruccion(v)}</p></div>;
}
