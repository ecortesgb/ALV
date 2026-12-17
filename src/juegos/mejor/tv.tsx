// La mejor respuesta en la TV: la pregunta grande, luego las respuestas sin decir de quién son y, al revelar, quién ganó.
import type { ReactNode } from "react";
import type { Publico } from "../general/texto";
import { Dato, opcionesVerdadera, OpcionesVotar } from "../verdadera/comun";
import { reveladoMejor, RevelacionMejor, temaMejor } from "./comun";

export function TvMejor({ v, espera }: { v: Publico; /** Quién falta por contestar. */ espera: ReactNode }) {
  const opciones = opcionesVerdadera(v), r = reveladoMejor(v), tema = temaMejor(v);
  return (
    <div className="a-tv-escena vd-tv">
      <div className="vd-arriba"><span className="dsp ol">{tema ? `${tema.emoji} ${tema.nombre}` : "La mejor respuesta"} · Pregunta {v.ronda} de {v.totalRondas}</span></div>
      <Dato v={v} />
      {r ? <RevelacionMejor v={v} r={r} />
        : opciones ? <><p className="dsp ol vd-aviso">¿Cuál es la mejor? Voten en su celular</p><OpcionesVotar opciones={opciones} />{espera}</>
          : <><p className="dsp ol vd-aviso">Escriban su respuesta en su celular</p>{espera}</>}
    </div>
  );
}
